// Comportamiento de app-mis-leads.html. Usa admin.js, catalogo-datos.js, catalogo-dibujos.js, leads-datos.js, leads-piezas.js y base.js.
const VISTAS = {
  'aviso': { pane: 'aviso', id: 'luis', titulo: 'Aviso en el celular' },
  'aviso-responder': { pane: 'aviso', id: 'luis', abierto: true, titulo: 'Responder desde el aviso' },
  'aviso-recojo': { pane: 'aviso', id: 'rosa', recojo: true, titulo: 'Aviso de recojo' },
  'inicio': { pane: 'inicio', titulo: 'Quién te espera' },
  'inicio-te-escribio': { pane: 'inicio', sinEspera: true, titulo: 'Cliente que ya atiendes' },
  'inicio-al-dia': { pane: 'inicio', sinEspera: true, alDia: true, titulo: 'Nadie te espera' },
  'inicio-sin-internet': { pane: 'inicio', sinRed: true, titulo: 'Sin internet' },
  'inicio-paso-a-otro': { pane: 'inicio', perdio: 'luis', titulo: 'Se acabó el tiempo' },
  'inicio-equipo-nuevo': { pane: 'inicio', nuevo: true, titulo: 'Entraron desde un equipo nuevo' },
  'lead': { pane: 'lead', id: 'luis', titulo: 'Primera respuesta' },
  'lead-deshacer': { pane: 'lead', id: 'luis', envia: 'espero', titulo: 'Respuesta lista enviada' },
  'lead-separo': { pane: 'lead', id: 'rosa', titulo: 'Cliente que ya separó' },
  'lead-responder': { pane: 'lead', id: 'julia', titulo: 'Conversación' },
  'lead-enviar': { pane: 'lead', id: 'julia', dlg: 'enviar', titulo: 'Enviar foto o separar' },
  'lead-foto': { pane: 'lead', id: 'julia', dlg: 'foto', titulo: 'Enviar foto' },
  'lead-separar': { pane: 'lead', id: 'julia', dlg: 'separar', titulo: 'Separar el equipo' },
  'lead-separar-espera': { pane: 'lead', id: 'julia', separa: true, titulo: 'Esperando su adelanto' },
  'lead-sin-internet': { pane: 'lead', id: 'julia', sinRed: true, texto: 'Sí, viene con su cable HDMI.', titulo: 'Responder sin internet' },
  'lead-24h': { pane: 'lead', id: 'bruno', titulo: 'Pasaron 24 horas' },
  'lead-24h-sin-permiso': { pane: 'lead', id: 'ines', titulo: 'Pasaron 24 horas, sin permiso' },
  'lead-datos': { pane: 'lead', id: 'julia', dlg: 'datos', titulo: 'Datos del cliente' },
  'lead-devolver': { pane: 'lead', id: 'julia', dlg: 'devolver', titulo: 'Devolver al bot' },
  'lead-no-compro': { pane: 'lead', id: 'julia', dlg: 'cerrar', titulo: 'No compró' },
  'cobro': { pane: 'cobro', id: 'julia', titulo: 'Vender desde el chat' },
  'cobro-saldo': { pane: 'cobro', id: 'rosa', titulo: 'Cobrar lo que falta' },
  'cobro-reconocido': { pane: 'cobro', id: 'julia', modo: 'reconocido', titulo: 'Cliente reconocido' },
  'cobro-duda': { pane: 'cobro', id: 'julia', modo: 'duda', titulo: 'La app no está segura' },
  'cobro-listo': { pane: 'listo', id: 'julia', titulo: 'Venta lista' },
};
const cfg = abrirVista(VISTAS, 'inicio');
const url = new URLSearchParams(location.search);          // desde otra vista: ?vista=lead&lead=<id>
if (cfg.id && LEAD[url.get('lead')]) cfg.id = url.get('lead');
const YO = 'Diego Ramos';
const pantalla = $('.screen');
const mios = () => LEADS.filter((l) => l.vend === YO && !l.fin);
const porContestar = (l) => !!l.espera || (l.est === 'EN_ATENCION' && !l.fuera && !l.contestado);   // el último mensaje es del cliente
const saldo = (l) => l.v.pub - adelanto(l);
const total = (l) => l.sep ? saldo(l) : l.v.pub;
const entero = (t) => t.replace(/S\/ [\d ]+\.\d\d/g, (m) => m.replace(/ /g, ' ')).replace(/SEP-(\d+)-/g, 'SEP‑$1‑');   // un precio o un código no se parte en dos líneas

// Respuestas listas: precio y stock salen del sistema; dirección y horario, de las respuestas fijas que publica marketing (RF-MKT-16)
const LISTAS_R = {
  precio: ['Precio', DIB.pres, (l) => `Está a ${soles(l.v.pub)} y ${stockDe(l) > 1 ? `me quedan ${stockDe(l)}` : stockDe(l) ? 'me queda 1' : 'por ahora no me queda'} en ${SUCURSALES[l.suc]}.`],
  saldo: ['Saldo', DIB.pres, (l) => `Ya dejaste ${soles(adelanto(l))}. Te falta pagar ${soles(saldo(l))}.`],
  lugar: ['Dirección', ICONOS.lugar, () => 'Estamos en Av. Garcilaso 1250, Cercado de Lima.'],
  horario: ['Horario', ICONOS.hora, () => 'Hoy atendemos de 9:00 a 21:00.'],
  espero: ['Te espero', DIB.tienda, (l) => `Te espero en la tienda ${SUCURSALES[l.suc]}. Pregunta por ${YO.split(' ')[0]}.`],
};
const listasDe = (l) => [l.sep ? 'saldo' : 'precio', 'lugar', 'horario', 'espero'];
const botonesListas = (xs) => `<div class="listas" role="group" aria-label="Respuestas listas">${xs.map((k) => `<button type="button" data-lista="${k}"${cfg.sinRed ? ' disabled' : ''}><span class="bola bola--suave">${linea(LISTAS_R[k][1])}</span>${LISTAS_R[k][0]}</button>`).join('')}</div>`;

// ---------- Piezas ----------
const estado = (h) => `<div class="status"><span>${h}</span><span>${cfg.sinRed ? 'Sin internet&emsp;' : 'Wi-Fi '}82 %</span></div>`;
const queda = (l) => `<span class="pildora${faltan(l) <= 5 ? ' pildora--ya' : ''}">${linea(ICONOS.hora)}${faltan(l)} min<span class="sr"> para responder</span></span>`;
const franja = (t, clase = 'banner--ate') => `<div class="banner ${clase}" role="status"><p>${t}</p></div>`;
const puedeLlamar = (l) => !l.fin && !CON_BOT.includes(l.est) && !(l.fuera && !l.acepta);   // RN-33: sin permiso tampoco se llama
// Dibujo del producto; mientras el cliente espera, su borde se gasta con los minutos
const plazo = (l) => `<span class="plazo${l.espera && faltan(l) <= 5 ? ' plazo--ya' : ''}">${l.espera ? `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="2" y="2" width="60" height="60" rx="21"/><rect class="va" x="2" y="2" width="60" height="60" rx="21" pathLength="100" stroke-dasharray="${faltan(l) / l.espera[0] * 100} 100"/></svg>` : ''}${ico(l.p.cat)}${sello(l.canal)}</span>`;

// ---------- Aviso: bloqueado no muestra el mensaje; para responder se desbloquea el celular ----------
let enviado = '';
function pintarAviso() {
  const l = LEAD[cfg.id], n = primero(l);
  const cuerpo = cfg.recojo ? `<b>${n} recoge su ${l.p.n} hasta mañana</b>`
    : enviado ? `<b>Enviado a ${n}</b><p>${esc(entero(enviado))}</p>`
      : cfg.abierto ? `<b>${n}</b><p>${esc(l.ult)}</p>` : `<b>${n} quiere un ${l.p.n}</b><p>Tienes ${l.espera[0]} min</p>`;
  const pie = enviado ? '<button class="btn btn--sec" type="button" id="a-deshacer">Deshacer</button>'
    : cfg.abierto ? `${botonesListas(['precio', 'lugar', 'espero'])}<div class="escribe"><label><span class="sr">Mensaje para ${l.n}</span><textarea id="a-texto" rows="1" maxlength="1000" data-pide="Escribe un mensaje." placeholder="Escribe a ${n}"></textarea></label>${bola('enviar', 'Enviar', 'id="a-enviar"', 'bola--pri')}</div>`
      : `<a class="btn btn--pri" href="?vista=${cfg.recojo ? 'lead&lead=rosa&tomado=1' : 'aviso-responder'}">${cfg.recojo ? 'Escribirle' : 'Responder'}</a>`;
  pantalla.innerHTML = `<div class="bloq${cfg.abierto ? ' bloq--abierto' : ''}">
    <div class="bloq__h">${cfg.recojo ? '10:00' : '10:14'}</div><div class="bloq__f">${cfg.recojo ? 'Martes 9 de marzo' : 'Lunes 8 de marzo'}</div>
    <section class="not" aria-label="Aviso de Tech Solutions"><div class="not__t">${icoLead(l, 'ico--l')}<div><small>Tech Solutions</small>${cuerpo}</div></div>${pie}</section></div>`;
  if ($('#a-texto')) vigilar($('.escribe'), $('#a-enviar'));
}

// ---------- Inicio: un cliente a la vez; los demás esperan abajo ----------
let foco = null;
// Sale arriba en todas las pantallas principales de la app hasta que lo revise (CU-08-E59, FR-038)
const EQUIPO_NUEVO = '<div class="banner banner--ate banner--rev" role="status"><p>Entraron a tu cuenta desde un equipo nuevo.</p><a class="btn btn--sec btn--sm" href="app-acceso.html?vista=equipo-nuevo">Revisar</a></div>';
function pintarInicio() {
  const orden = (a, b) => !!b.espera - !!a.espera || (b.int === 'pri') - (a.int === 'pri') || (a.espera ? faltan(a) - faltan(b) : porContestar(b) - porContestar(a));
  const xs = mios().sort(orden), l = foco ? LEAD[foco] : xs.find(porContestar), otros = xs.filter((x) => x !== l);
  const aviso = cfg.sinRed ? 'Sin internet. Puedes leer, pero no responder.' : cfg.perdio ? `Se acabó el tiempo: ${primero(LEAD[cfg.perdio])} pasó a ${LEAD[cfg.perdio].vend}.` : '';
  const conversacion = `?vista=${cfg.sinRed ? 'lead-sin-internet' : 'lead'}&lead=${l && l.id}`;
  const cliente = () => `<div class="uno__q"><span class="retrato">${foto(l.p.cat)}${sello(l.canal)}</span><div><h2>${primero(l)}</h2><p class="uno__h">${nombreV(l.p, l.v)}</p>${l.int === 'pri' ? `<span class="niv">${linea(DIB.separo)}Ya separó</span>` : interes(l)}${l.espera ? queda(l) : `<p class="uno__h">${l.sep ? `Recoge hasta el ${l.sep.hasta}` : l.fuera ? `El ${l.desde.slice(0, 5)}` : hace(l.hace)}</p>`}</div></div>
    <p class="uno__m">${esc(l.ult)}</p>
    <div class="uno__b"><a class="btn btn--pri" href="${conversacion}${l.sep && !l.espera ? '&tomado=1' : ''}">${porContestar(l) && !cfg.sinRed ? 'Responder' : 'Ver conversación'}</a>${puedeLlamar(l) ? bolaA('llamar', `Llamar a ${l.n}`, `${conversacion}&llama=1`, 'bola--lisa') : ''}</div>`;
  const fila = (x) => `<button type="button" data-foco="${x.id}">${plazo(x)}<span class="txt"><b>${primero(x)}</b><small>${esc(x.ult)}</small></span>${x.espera ? `<em>${faltan(x)} min</em>` : porContestar(x) ? '<span class="punto" role="img" aria-label="Te escribió"></span>' : x.sep ? `<em class="separo">${linea(DIB.separo)}${ESTADOS.SEPARADO}</em>` : ''}</button>`;
  pantalla.innerHTML = `${estado('10:20')}<h1 class="titulo">Leads</h1>${aviso ? franja(aviso, cfg.sinRed ? 'sin-red' : 'banner--nota') : ''}${cfg.nuevo ? EQUIPO_NUEVO : ''}<main class="uno heroe" data-cliente="${l ? l.id : ''}">${l ? cliente() : `<div class="aldia"><span class="bola bola--pri">${linea(ICONOS.listo)}</span><h2>Nadie te espera</h2><p>Te avisamos cuando te toque un lead.</p></div>`}</main>
    <section class="siguen" aria-label="Tus otros clientes"><div class="filas">${otros.map(fila).join('')}</div></section>${menuApp('leads')}`;
}

// ---------- Conversación: enviar, llamar o mandar una foto ya toma el lead (RN-32) ----------
let L = cfg.pane === 'lead' ? LEAD[cfg.id] : null, MS = L ? charlaDe(L) : [], todo = false, borrador = !url.get('lead') && cfg.texto || '', sale = null, reloj;
if (L && url.get('tomado')) L.espera = null;
function desde() {                                          // lo hablado con el bot queda guardado detrás de un enlace
  if (todo) return 0;
  const corte = MS.reduce((i, [q, t], k) => q === 'e' && /^(El bot pasó|Hoy)/.test(t) ? k + 1 : i, 0), antes = corte || MS.length;
  return MS[corte] && MS[corte][0] === 'c' || corte && MS.slice(corte).some(([q]) => q === 'c') ? corte : MS.reduce((i, [q], k) => q === 'c' && k < antes ? k : i, 0);
}
function tomar() { if (L.espera) { L.espera = null; if (!L.sep) L.est = 'EN_ATENCION'; } L.contestado = true; }
function enviar(m, conDeshacer) {
  clearTimeout(reloj);
  sale = conDeshacer ? { espera: L.espera, est: L.est, contestado: L.contestado } : null;
  MS.push(['v', m, hora(AHORA)]); tomar(); pintarLead();
  if (sale && !cfg.envia) reloj = setTimeout(() => { sale = null; pintarLead(); }, 5000);
}
function llamar() { if (!cfg.sinRed) tomar(); MS.push(['e', `Llamaste a ${primero(L)}, ${hora(AHORA)}`]); pintarLead(); }
const FOTO = '[foto]';
const mensaje = ([q, t, ...m], sig) => {
  const h = burbuja([q, entero(t), ...m], sig);
  return t === FOTO ? h.replace(FOTO, `<span class="foto" role="img" aria-label="Foto de ${esc(L.p.n)}">${foto(L.p.cat)}</span>`) : h;
};
function turno() {
  if (L.fin) return `<h2>${ESTADOS[L.est]}</h2><p>${L.fin[1]}. Si vuelve a escribir, será un lead nuevo.</p>`;
  if (CON_BOT.includes(L.est)) return `<h2>Responde el bot</h2><p>${primero(L)} ya no está en tus leads.</p><a class="btn btn--sec" href="?vista=inicio">Volver a Mis leads</a>`;
  if (L.fuera && !L.acepta) return '<h2>Espera a que te escriba</h2><p>Pasaron 24 horas y no aceptó más mensajes.</p><button class="btn btn--sec" type="button" data-abre="cerrar">No compró</button>';
  if (L.fuera && !L.contestado) return `${cfg.sinRed ? franja('Sin internet. Aún no puedes responder.') : ''}<h2>Toca un mensaje para enviarlo</h2><p>Ya pasaron 24 horas desde su mensaje.</p><div class="mens">${PLANTILLAS.map(([, f], i) => `<button type="button" data-plantilla="${i}"${cfg.sinRed ? ' disabled' : ''}>${esc(entero(f(L)))}</button>`).join('')}</div>`;
  if (L.fuera) return '<h2>Espera su respuesta</h2>';
  return `${cfg.sinRed ? franja(borrador ? 'Sin internet. Tu mensaje sigue aquí.' : 'Sin internet. Aún no puedes responder.') : ''}${L.espera ? queda(L) : ''}${botonesListas(listasDe(L))}
    <div class="escribe">${bola('mas', L.sep || L.pide ? 'Enviar foto' : 'Enviar foto o separar', `data-abre="enviar"${cfg.sinRed ? ' disabled' : ''}`, 'bola--suave')}<label><span class="sr">Mensaje para ${L.n}</span><textarea id="texto" rows="1" maxlength="1000" data-pide="Escribe un mensaje." placeholder="Escribe a ${primero(L)}">${esc(borrador)}</textarea></label>${bola('enviar', 'Enviar', `id="enviar"${cfg.sinRed ? ' disabled' : ''}`, 'bola--pri')}</div>`;
}
function tira() {                                           // qué se vende y el botón para cobrarlo
  const pieza = (dib, clase, texto, monto, boton = '') => `<div class="tira"><div><span class="bola ${clase}">${linea(dib)}</span><p>${monto}${texto}</p>${boton}</div></div>`;
  const modelo = `<span data-modelo>${nombreV(L.p, L.v)}</span>`;   // siempre a la vista: el dibujo de dos variantes es el mismo
  if (L.pide) return pieza(DIB.separo, 'bola--ya', `Esperando su adelanto<br>${modelo}`, `<b>Hasta las ${L.pide}</b>`);
  return pieza(L.sep ? DIB.separo : TRAZOS[L.p.cat], 'bola--suave', L.sep ? `Falta pagar<br>${modelo}` : modelo, `<b data-total>${soles(total(L))}</b>`, L.fin || CON_BOT.includes(L.est) ? '' : `<a class="btn btn--${L.sep ? 'paga' : 'pri'}" href="?vista=cobro&lead=${L.id}">${L.sep ? 'Cobrar' : 'Vender'}</a>`);
}
function pintarLead() {
  const i = desde();
  pantalla.innerHTML = `${estado('10:20')}<header class="cab">${bolaA('atras', 'Volver a Mis leads', '?vista=inicio')}<div><h1>${L.n}</h1></div>${puedeLlamar(L) ? bola('llamar', `Llamar a ${L.n}`, 'id="llamar"') : ''}${bola('opciones', 'Datos y más opciones', 'data-abre="datos"')}</header>${tira()}
    <section class="charla" id="charla" tabindex="0" aria-label="Mensajes" aria-live="polite">${i ? '<button class="link" type="button" id="todo">Ver lo que habló con el bot</button>' : ''}${i && L.fuera ? burbuja(MS[0]) : ''}${MS.slice(i).filter(([q, t]) => todo || q !== 'e' || !t.startsWith('El bot pasó')).filter(([q, t]) => todo || q !== 'b').map((m, k, xs) => mensaje(m, xs[k + 1])).join('')}${sale ? '<button class="btn btn--sec deshace" type="button" id="deshacer">Deshacer</button>' : ''}</section>
    <section class="turno" id="turno" aria-label="Tu respuesta">${turno()}</section><div class="scrim" id="dlg" hidden></div>`;
  $('#charla').scrollTop = todo ? 0 : 1e6;
  if ($('#texto')) vigilar($('.escribe'), $('#enviar'));
}
const VENCE = '11/03';                                      // vigencia de la política de separación (RN-36)
function pedirSeparacion() {
  L.pide = hora(AHORA + 120);
  enviar(`Separa tu ${nombreV(L.p, L.v)} con ${soles(adelanto(L))}, de ${soles(L.v.pub)}, y recógelo hasta el ${VENCE}. Si no llegas, te devolvemos el adelanto. Paga con Yape, Plin o transferencia y mándame la captura.`);
}
const cancelar = '<button class="btn btn--sut" type="button" data-cerrar>Cancelar</button>';
const DIALOGOS = {
  enviar() {
    const op = (d, t, abre) => `<button type="button" data-abre="${abre}"><span class="bola bola--suave">${linea(d)}</span>${t}</button>`;
    mostrarDialogo(caja(`Enviar a ${primero(L)}`, `<div class="tres">${op(ICONOS.imagen, 'Foto del producto', 'foto')}${op(ICONOS.camara, 'Tomar foto', 'foto')}${L.sep || L.pide ? '' : op(DIB.separo, 'Separar equipo', 'separar')}</div>${cancelar}`));
  },
  foto() { mostrarDialogo(caja('¿Enviar esta foto?', `<span class="foto foto--l" role="img" aria-label="Foto de ${esc(L.p.n)}">${foto(L.p.cat)}</span><div class="dialog__acts"><button class="btn btn--pri" type="button" data-ok>Enviar foto</button>${cancelar}</div>`), () => enviar(FOTO)); },
  separar() {                                               // CU-23 pedido por el vendedor: el ERP calcula el adelanto y otra persona confirma el pago (RN-37)
    mostrarDialogo(caja(`Separar para ${primero(L)}`, `<p class="monto"><span>Adelanto</span><b data-adelanto>${soles(adelanto(L))}</b></p><label class="campo"><span class="campo__label">DNI de ${primero(L)}</span><input type="text" inputmode="numeric" maxlength="8" id="dni" data-pide="Escribe el DNI." data-formato="dni"></label><p>Se lo guardamos 2 horas mientras paga.</p><div class="dialog__acts"><button class="btn btn--pri" type="button" data-ok>Enviar datos de pago</button>${cancelar}</div>`), pedirSeparacion);
  },
  datos() {
    const atiendo = L.est === 'EN_ATENCION' && !L.pide, abierto = !L.fin && !L.sep && !L.pide && !CON_BOT.includes(L.est);
    mostrarDialogo(caja(L.n, `<div class="porque">${interes(L)}<p>${L.porque}</p></div>${datos([['cuando', 'Para cuándo', L.cuando], ['paga', 'Paga con', L.paga], ['pres', 'Presupuesto', L.pres.replace('Hasta ', '')], L.sep ? ['separo', 'Código', L.sep.cod] : ['tienda', `Quedan en ${SUCURSALES[L.suc]}`, stockDe(L)]])}
      <div class="dialog__acts">${atiendo ? '<button class="btn btn--sec" type="button" data-abre="devolver">Devolver al bot</button>' : ''}${abierto ? '<button class="btn btn--sec" type="button" data-abre="cerrar">No compró</button>' : ''}<button class="btn btn--sut" type="button" data-cerrar>Cerrar</button></div>`));
  },
  devolver() { mostrarDialogo(caja('¿Devolver al bot?', `<p>El bot volverá a responderle a ${primero(L)}.</p>${actos('Devolver al bot')}`), () => { L.est = 'EN_CONVERSACION'; L.antes = YO; L.vend = ''; sale = null; pintarLead(); }); },
  cerrar() {                                                // encuesta que el negocio dio por buena en la primera revisión
    mostrarDialogo(caja(`¿Por qué no compró ${primero(L)}?`, `${motivosLead()}${actos('Cerrar lead')}`),
      () => { const m = elegido('mot'); L.est = 'PERDIDO'; L.espera = null; L.fin = ['08/03', m === 'Otro motivo' ? esc($('#otro-t').value.trim()) : m]; sale = null; pintarLead(); });
    alElegirMotivo();
  },
};

// ---------- Cobro (RF-MKT-12, RN-34): desde el chat ya sabe quién compra; en la caja lo reconoce y solo pregunta si duda ----------
const C = LEAD[['cobro', 'listo'].includes(cfg.pane) ? cfg.id : 'julia'];
const modeloC = `<p class="cob__m" data-modelo>${nombreV(C.p, C.v)}</p>`;
function pintarCobro() {
  const n = primero(C), duda = cfg.modo === 'duda';
  pantalla.innerHTML = `${estado('10:20')}<header class="cab">${bolaA('atras', 'Volver', cfg.modo ? '?vista=inicio' : `?vista=lead&lead=${C.id}`)}<div><h1>${duda ? 'Vender' : 'Cobrar'}</h1></div></header><main class="cob">${anillo(C.p.cat, C.sep ? adelanto(C) / C.v.pub : 0, sello(C.canal, 'sello--l'), duda ? 'anillo--duda' : '')}
    ${duda ? `<h2>¿Es ${C.n}?</h2><p>Hoy te escribió por este producto.</p>${modeloC}<div class="cob__pie sino"><button class="btn btn--pri" type="button" id="si">Sí</button><button class="btn btn--sec" type="button" id="no">No</button></div>`
    : `<h2>${n} paga</h2><p class="total" data-total>${soles(total(C))}</p>${modeloC}${C.sep ? `<dl class="leyenda"><div><dt>Adelanto</dt><dd>${soles(adelanto(C))}</dd></div><div class="resto"><dt>Falta</dt><dd>${soles(saldo(C))}</dd></div></dl>` : cfg.modo === 'reconocido' ? `<p>Hoy te escribió por ${CANALES[C.canal][0]}.</p>` : ''}
      <div class="cob__pie"><button class="btn btn--pri" type="button" id="pagar">Continuar al pago</button>${cfg.modo ? `<button class="btn btn--sec" type="button" id="no">No es ${n}</button>` : ''}</div>`}</main>`;
}
function pintarListo(l) {
  const t = l ? total(l) : C.v.pub;
  if (l) { l.est = 'GANADO'; l.espera = null; l.fin = ['08/03', 'Boleta B001-00013094']; }
  pantalla.innerHTML = `${estado('10:24')}<main class="cob cob--listo">${anillo(C.p.cat, 1, `<span class="bola bola--pri">${linea(ICONOS.listo)}</span>`)}<h1>Venta lista</h1><p class="total" data-total>${soles(t)}</p>${modeloC}<p>Boleta B001-00013094</p><div class="cob__pie"><a class="btn btn--pri" href="?vista=inicio">Volver a Mis leads</a></div></main>`;
}

// ---------- Eventos ----------
document.addEventListener('click', (e) => {
  const b = (s) => e.target.closest(s);
  if (b('[data-abre]')) DIALOGOS[b('[data-abre]').dataset.abre]();
  else if (b('[data-foco]')) { foco = b('[data-foco]').dataset.foco; pintarInicio(); }
  else if (b('#todo')) { todo = true; pintarLead(); }
  else if (b('[data-lista]')) { const f = LISTAS_R[b('[data-lista]').dataset.lista][2]; if (L) enviar(f(L), true); else { enviado = f(LEAD[cfg.id]); pintarAviso(); } }
  else if (b('[data-plantilla]')) enviar(PLANTILLAS[b('[data-plantilla]').dataset.plantilla][1](L), true);
  else if (b('#deshacer')) { clearTimeout(reloj); MS.pop(); Object.assign(L, sale); sale = null; pintarLead(); }
  else if (b('#enviar')) { const t = borrador.trim(); borrador = ''; enviar(t); }
  else if (b('#llamar')) llamar();
  else if (b('#a-enviar')) { enviado = $('#a-texto').value.trim(); pintarAviso(); }
  else if (b('#a-deshacer')) { enviado = ''; pintarAviso(); }
  else if (b('#si')) { cfg.modo = ''; pintarCobro(); }
  else if (b('#no')) pintarListo(null);
  else if (b('#pagar')) pintarListo(C);
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'texto') borrador = e.target.value;
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#dlg')) $('#dlg').hidden = true; });

// ---------- Arranque ----------
if (cfg.sinEspera) { LEAD.rosa.espera = null; LEAD.luis.vend = 'Andrea Quispe'; }
if (cfg.alDia) LEAD.julia.contestado = true;
if (cfg.perdio) LEAD[cfg.perdio].vend = 'Andrea Quispe';
({ aviso: pintarAviso, inicio: pintarInicio, lead: pintarLead, cobro: pintarCobro, listo: () => pintarListo(C) })[cfg.pane]();
if (cfg.envia) enviar(LISTAS_R[cfg.envia][2](L), true);
if (cfg.separa) pedirSeparacion();
if (cfg.dlg) DIALOGOS[cfg.dlg]();
if (L && url.get('llama') && puedeLlamar(L)) llamar();
