// Comportamiento de app-mis-leads.html. Usa admin.js, catalogo-datos.js, catalogo-dibujos.js, leads-datos.js y leads-piezas.js.
const VISTAS = {
  'aviso': { pane: 'aviso', id: 'luis', titulo: 'Aviso en el celular' },
  'aviso-responder': { pane: 'aviso', id: 'luis', abierto: true, titulo: 'Responder desde el aviso' },
  'aviso-recojo': { pane: 'aviso', id: 'rosa', recojo: true, titulo: 'Aviso de recojo' },
  'inicio': { pane: 'inicio', titulo: 'Quién te espera' },
  'inicio-te-escribio': { pane: 'inicio', sinEspera: true, titulo: 'Cliente que ya atiendes' },
  'inicio-al-dia': { pane: 'inicio', sinEspera: true, alDia: true, titulo: 'Nadie te espera' },
  'inicio-sin-internet': { pane: 'inicio', sinRed: true, titulo: 'Sin internet' },
  'inicio-paso-a-otro': { pane: 'inicio', perdio: 'luis', titulo: 'Se acabó el tiempo' },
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
  lugar: ['Dirección', '<path d="M24 43C14 31 10 25 10 19A14 14 0 0 1 38 19C38 25 34 31 24 43Z"/><circle cx="24" cy="19" r="5"/>', () => 'Estamos en Av. Garcilaso 1250, Cercado de Lima.'],
  horario: ['Horario', '<circle cx="24" cy="24" r="17"/><path d="M24 13V24L32 29"/>', () => 'Hoy atendemos de 9:00 a 21:00.'],
  espero: ['Te espero', DIB.tienda, (l) => `Te espero en la tienda ${SUCURSALES[l.suc]}. Pregunta por ${YO.split(' ')[0]}.`],
};
const listasDe = (l) => [l.sep ? 'saldo' : 'precio', 'lugar', 'horario', 'espero'];
const botonesListas = (xs) => `<div class="listas" role="group" aria-label="Respuestas listas">${xs.map((k) => `<button type="button" data-lista="${k}"${cfg.sinRed ? ' disabled' : ''}>${trazo(LISTAS_R[k][1])}${LISTAS_R[k][0]}</button>`).join('')}</div>`;

// ---------- Piezas ----------
const ENVIAR = '<path d="M7 24L41 8L31 41L23 28Z"/><path d="M23 28L41 8"/>';
const TELEFONO = '<path d="M16 6L21 16L16 21C18 27 21 30 27 32L32 27L42 32V37C42 40 40 42 37 42C20 41 7 28 6 11C6 8 8 6 11 6Z"/>';
const estado = (h) => `<div class="status"><span>${h}</span><span>${cfg.sinRed ? 'Sin internet&emsp;' : 'Wi-Fi '}82 %</span></div>`;
const queda = (l) => `<div class="queda"><strong>${faltan(l)}<small>min</small></strong>${regla(l)}</div>`;
const icoB = (d, t, extra, clase = '') => `<button class="icob ${clase}" type="button" aria-label="${t}" ${extra}>${trazo(d)}</button>`;
const volver = (v, t) => `<a class="icob" href="${v}" aria-label="${t}">${trazo('<path d="M30 10L16 24L30 38"/>')}</a>`;
const franja = (t) => `<div class="banner banner--ate" role="status"><p>${t}</p></div>`;
const icoMenu = (d) => `<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${d}</svg>`;
const menu = () => {
  const n = mios().filter((l) => l.espera).length;
  return `<nav class="nav" aria-label="Módulos"><a href="?vista=cobro-duda">${icoMenu('<path d="M4 7h16l-1.5 12h-13z"/><path d="M9 7a3 3 0 0 1 6 0"/>')}Vender</a>
    <a class="on" href="?vista=inicio" aria-current="page">${icoMenu('<path d="M3 4H21V17H11L6 21V17H3Z"/>')}Leads${n ? `<i aria-label="${plural(n, 'cliente espera', 'clientes esperan')}">${n}</i>` : ''}</a>
    <span>${icoMenu('<path d="M3 8l9-5 9 5v10l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v10"/>')}Inventario</span><a href="app-garantia.html">${icoMenu('<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>')}Garantías</a>
    <a href="app-comisiones.html">${icoMenu('<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.6-.6-3-1.6M12 6v2M12 16v2"/>')}Comisiones</a></nav>`;
};
// El mismo dibujo de la bandeja web, apaisado y en claro
function dibujoLeads() {
  const pieza = (c, x, y) => `<g transform="translate(${x} ${y})"><rect width="72" height="72" rx="6" fill="var(--canal-${c})"/><g transform="translate(12 12)" class="trazo">${CANALES[c][1]}</g></g>`;
  return `<svg class="dib" viewBox="0 0 412 240" aria-hidden="true"><path class="pista" d="M96 52H128L146 70H160M96 188H128L146 170H160M316 52H284L266 70H252M316 188H284L266 170H252"/><path class="viva" d="M160 120H0"/>
    ${pieza('wsp', 24, 16)}${pieza('msg', 24, 152)}${pieza('ig', 316, 16)}${pieza('tik', 316, 152)}<rect x="156" y="20" width="100" height="200" rx="16" fill="#FFFFFF" stroke="var(--tinta)" stroke-width="4"/><path d="M192 34H220" stroke="var(--tinta)" stroke-width="4" stroke-linecap="round"/>
    <path d="M176 62H222M190 82H236M176 190H212" stroke="var(--borde)" stroke-width="10" stroke-linecap="round"/><path d="M180 134L200 154L234 114" stroke="var(--mascara)" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
// De dónde viene la venta: canal, cliente y producto en la misma pista. fin: 'si' (vendido), 'duda' (pista cortada) o nada
function dibujoVenta(p, l, fin) {
  const cuadro = (x, color, t) => `<rect x="${x}" y="46" width="108" height="108" rx="6" fill="var(--${color})"/><g transform="translate(${x + 18} 64) scale(1.5)" class="trazo">${t}</g>`;
  const color = { cel: 'mascara', comp: 'placa-petroleo', acc: 'placa-cobre', aud: 'placa-violeta' }[raizDe(p.cat)], x = l ? 384 : 252;
  return `<svg class="dib dib--v" viewBox="0 0 412 200" aria-hidden="true"><path class="viva${fin === 'duda' ? ' viva--duda' : ''}" d="M${l ? 0 : 206} 100H412"/>${l ? `${cuadro(20, `canal-${l.canal}`, CANALES[l.canal][1])}<circle cx="206" cy="100" r="50" fill="var(--cobalto)"/><text x="206" y="115" text-anchor="middle" class="ini">${iniciales(l.n)}</text>` : ''}
    ${cuadro(l ? 284 : 152, color, TRAZOS[p.cat])}${fin === 'si' ? `<circle cx="${x}" cy="150" r="20" fill="var(--papel)" stroke="var(--mascara)" stroke-width="4"/><path d="M${x - 9} 150L${x - 2} 157L${x + 10} 143" fill="none" stroke="var(--mascara)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` : ''}</svg>`;
}

// ---------- Aviso: bloqueado no muestra el mensaje; para responder se desbloquea el celular ----------
let enviado = '';
function pintarAviso() {
  const l = LEAD[cfg.id], n = primero(l);
  const cuerpo = cfg.recojo ? `<b>${n} recoge su ${l.p.n} hasta mañana</b>`
    : enviado ? `<b>Enviado a ${n}</b><p>${esc(entero(enviado))}</p>`
      : cfg.abierto ? `<b>${n}</b><p class="dice">${esc(l.ult)}</p>` : `<b>${n} quiere un ${l.p.n}</b><p>Tienes ${l.espera[0]} min</p>`;
  const pie = enviado ? '<button class="btn btn--sec" type="button" id="a-deshacer">Deshacer</button>'
    : cfg.abierto ? `${botonesListas(['precio', 'lugar', 'espero'])}<div class="escribe"><label><span class="sr">Mensaje para ${l.n}</span><textarea id="a-texto" rows="1" maxlength="1000" placeholder="Escribe a ${n}"></textarea></label>${icoB(ENVIAR, 'Enviar', 'id="a-enviar" disabled', 'icob--pri')}</div>`
      : `<a class="btn btn--pri" href="?vista=${cfg.recojo ? 'lead&lead=rosa&tomado=1' : 'aviso-responder'}">${cfg.recojo ? 'Escribirle' : 'Responder'}</a>`;
  pantalla.innerHTML = `<div class="bloq${cfg.abierto ? ' bloq--abierto' : ''}"><svg viewBox="0 0 412 330" aria-hidden="true"><path d="M40 330V230L90 180V90M90 330V260L150 200V130M206 330V170M322 330V260L262 200V130M372 330V230L322 180V90"/><circle cx="90" cy="80" r="9"/><circle cx="150" cy="120" r="9"/><circle cx="206" cy="160" r="9"/><circle cx="262" cy="120" r="9"/><circle cx="322" cy="80" r="9"/></svg>
    <div class="bloq__h">${cfg.recojo ? '10:00' : '10:14'}</div><div class="bloq__f">${cfg.recojo ? 'Martes 9 de marzo' : 'Lunes 8 de marzo'}</div>
    <section class="not" aria-label="Aviso de TechStore"><div class="not__t">${icoLead(l, 'ico--l')}<div><small>TechStore</small>${cuerpo}</div></div>${pie}</section></div>`;
}

// ---------- Inicio: un cliente a la vez; los demás esperan abajo ----------
let foco = null;
function pintarInicio() {
  const orden = (a, b) => !!b.espera - !!a.espera || (b.int === 'pri') - (a.int === 'pri') || (a.espera ? faltan(a) - faltan(b) : porContestar(b) - porContestar(a));
  const xs = mios().sort(orden), l = foco ? LEAD[foco] : xs.find(porContestar), otros = xs.filter((x) => x !== l);
  const aviso = cfg.sinRed ? 'Sin internet. Puedes leer, pero no responder.' : cfg.perdio ? `Se acabó el tiempo: ${primero(LEAD[cfg.perdio])} pasó a ${LEAD[cfg.perdio].vend}.` : '';
  const cliente = () => `<h1>${l.espera ? `Te espera ${primero(l)}` : porContestar(l) ? `Te escribió ${primero(l)}` : l.n}</h1>
    <div class="uno__p ico--${raizDe(l.p.cat)}">${l.int === 'pri' ? '<span class="uno__s">Ya separó</span>' : `<span class="uno__i">${interes(l)}</span>`}${dibujo(l.p.cat)}<b>${nombreV(l.p, l.v)}</b></div>
    <div class="uno__m">${sello(l.canal, 'sello--l')}<p class="dice">${esc(l.ult)}</p></div>
    ${l.espera ? queda(l) : `<p class="uno__h">${l.sep ? `Recoge hasta el ${l.sep.hasta}` : l.fuera ? `El ${l.desde.slice(0, 5)}` : hace(l.hace)}</p>`}<a class="btn btn--pri" href="?vista=${cfg.sinRed ? 'lead-sin-internet' : 'lead'}&lead=${l.id}${l.sep && !l.espera ? '&tomado=1' : ''}">${porContestar(l) && !cfg.sinRed ? 'Responder' : 'Ver conversación'}</a>`;
  const rostro = (x) => `<button type="button" data-foco="${x.id}"><span class="rostro">${iniciales(x.n)}${sello(x.canal)}</span>${primero(x)}${x.espera ? `<em>${faltan(x)} min</em>` : porContestar(x) ? '<em>Te escribió</em>' : x.sep ? '<em>Ya separó</em>' : ''}</button>`;
  pantalla.innerHTML = `${estado('10:20')}${aviso ? franja(aviso) : ''}<main class="uno" data-cliente="${l ? l.id : ''}">${l ? cliente() : `<div class="aldia">${dibujoLeads()}<h1>Nadie te espera</h1><p>Cuando te toque un lead, te avisamos.</p></div>`}</main>
    ${otros.length ? `<section class="siguen" aria-label="Tus otros clientes"><h2>${otros.some(porContestar) ? 'Siguen' : 'Conversando'}</h2><div>${otros.map(rostro).join('')}</div></section>` : ''}${menu()}`;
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
const FOTO = '[foto]';
const mensaje = ([q, t, ...m], sig) => {
  const h = burbuja([q, entero(t), ...m], sig);
  return t === FOTO ? h.replace(FOTO, `<span class="foto ico--${raizDe(L.p.cat)}" role="img" aria-label="Foto de ${esc(L.p.n)}">${dibujo(L.p.cat)}</span>`) : h;
};
function turno() {
  if (L.fin) return `<h2>${ESTADOS[L.est]}</h2><p>${L.fin[1]}. Si vuelve a escribir, será un lead nuevo.</p>`;
  if (CON_BOT.includes(L.est)) return `<h2>Responde el bot</h2><p>${primero(L)} ya no está en tus leads.</p><a class="btn btn--sec" href="?vista=inicio">Volver a Mis leads</a>`;
  if (L.fuera && !L.acepta) return '<h2>Espera a que te escriba</h2><p>Pasaron 24 horas y no aceptó más mensajes.</p><button class="btn btn--sec" type="button" data-abre="cerrar">No compró</button>';
  if (L.fuera && !L.contestado) return `${cfg.sinRed ? franja('Sin internet. Aún no puedes responder.') : ''}<h2>Toca un mensaje para enviarlo</h2><p>Ya pasaron 24 horas desde su mensaje.</p><div class="mens">${PLANTILLAS.map(([, f], i) => `<button type="button" data-plantilla="${i}"${cfg.sinRed ? ' disabled' : ''}>${esc(entero(f(L)))}</button>`).join('')}</div>`;
  if (L.fuera) return '<h2>Espera su respuesta</h2>';
  return `${cfg.sinRed ? franja(borrador ? 'Sin internet. Tu mensaje sigue aquí.' : 'Sin internet. Aún no puedes responder.') : ''}${L.espera ? queda(L) : ''}${botonesListas(listasDe(L))}
    <div class="escribe">${icoB('<path d="M24 10V38M10 24H38"/>', 'Enviar foto o separar', `data-abre="enviar"${cfg.sinRed ? ' disabled' : ''}`)}<label><span class="sr">Mensaje para ${L.n}</span><textarea id="texto" rows="1" maxlength="1000" placeholder="Escribe a ${primero(L)}">${esc(borrador)}</textarea></label>${icoB(ENVIAR, 'Enviar', `id="enviar"${cfg.sinRed || !borrador.trim() ? ' disabled' : ''}`, 'icob--pri')}</div>`;
}
function tira() {                                           // qué se vende y el botón para cobrarlo
  if (L.pide) return `<div class="tira tira--ate">${trazo(DIB.separo)}<div>Esperando su adelanto<b>Hasta las ${L.pide}</b></div></div>`;
  return `<div class="tira ${L.sep ? 'tira--ate' : `ico--${raizDe(L.p.cat)}`}">${L.sep ? trazo(DIB.separo) : dibujo(L.p.cat)}<div>${L.sep ? 'Falta pagar' : L.p.n}<b data-total>${soles(total(L))}</b></div>${L.fin || CON_BOT.includes(L.est) ? '' : `<a class="btn" href="?vista=cobro&lead=${L.id}">${L.sep ? 'Cobrar' : 'Vender'}</a>`}</div>`;
}
function pintarLead() {
  const i = desde(), puedeLlamar = !L.fin && !CON_BOT.includes(L.est) && !(L.fuera && !L.acepta);   // RN-33: sin permiso tampoco se llama
  pantalla.innerHTML = `${estado('10:20')}<header class="cab">${volver('?vista=inicio', 'Volver a Mis leads')}<div><h1>${L.n}</h1></div>${puedeLlamar ? icoB(TELEFONO, `Llamar a ${L.n}`, 'id="llamar"', 'icob--llama') : ''}${icoB('<path d="M24 11V11.1M24 24V24.1M24 37V37.1" stroke-width="7"/>', 'Datos y más opciones', 'data-abre="datos"')}</header>${tira()}
    <section class="charla" id="charla" tabindex="0" aria-label="Mensajes" aria-live="polite">${i ? '<button class="link" type="button" id="todo">Ver lo que habló con el bot</button>' : ''}${i && L.fuera ? burbuja(MS[0]) : ''}${MS.slice(i).filter(([q, t]) => todo || q !== 'e' || !t.startsWith('El bot pasó')).filter(([q, t]) => todo || q !== 'b').map((m, k, xs) => mensaje(m, xs[k + 1])).join('')}${sale ? '<button class="btn btn--sec deshace" type="button" id="deshacer">Deshacer</button>' : ''}</section>
    <section class="turno${L.espera ? ' turno--ya' : ''}" id="turno" aria-label="Tu respuesta">${turno()}</section><div class="scrim" id="dlg" hidden></div>`;
  $('#charla').scrollTop = todo ? 0 : 1e6;
}
const VENCE = '11/03';                                      // vigencia de la política de separación (RN-36)
function pedirSeparacion() {
  L.pide = hora(AHORA + 120);
  enviar(`Separa tu ${nombreV(L.p, L.v)} con ${soles(adelanto(L))}, de ${soles(L.v.pub)}, y recógelo hasta el ${VENCE}. Si no llegas, te devolvemos el adelanto. Paga con Yape, Plin o transferencia y mándame la captura.`);
}
const cancelar = '<button class="btn btn--sut" type="button" data-cerrar>Cancelar</button>';
const DIALOGOS = {
  enviar() {
    const op = (d, t, abre) => `<button type="button" data-abre="${abre}">${trazo(d)}${t}</button>`;
    mostrarDialogo(caja(`Enviar a ${primero(L)}`, `<div class="tres">${op('<rect x="6" y="9" width="36" height="30" rx="3"/><path d="M6 33L17 22L26 31L32 25L42 34"/><circle cx="32" cy="17" r="3"/>', 'Foto del producto', 'foto')}${op('<path d="M6 14H15L18 8H30L33 14H42V39H6Z"/><circle cx="24" cy="26" r="8"/>', 'Tomar foto', 'foto')}${L.sep || L.pide ? '' : op(DIB.separo, 'Separar equipo', 'separar')}</div>${cancelar}`));
  },
  foto() { mostrarDialogo(caja('¿Enviar esta foto?', `<span class="foto foto--l ico--${raizDe(L.p.cat)}" role="img" aria-label="Foto de ${esc(L.p.n)}">${dibujo(L.p.cat)}</span><div class="dialog__acts"><button class="btn btn--pri" type="button" data-ok>Enviar foto</button>${cancelar}</div>`), () => enviar(FOTO)); },
  separar() {                                               // CU-23 pedido por el vendedor: el ERP calcula el adelanto y otra persona confirma el pago (RN-37)
    mostrarDialogo(caja(`Separar para ${primero(L)}`, `<p class="monto"><span>Adelanto</span><b data-adelanto>${soles(adelanto(L))}</b></p><label class="campo"><span class="campo__label">DNI de ${primero(L)}</span><input type="text" inputmode="numeric" maxlength="8" id="dni"></label><p>Se lo guardamos 2 horas mientras paga.</p><div class="dialog__acts"><button class="btn btn--pri" type="button" data-ok disabled>Enviar datos de pago</button>${cancelar}</div>`), pedirSeparacion);
    $('#dni').addEventListener('input', (e) => { $('#dlg [data-ok]').disabled = !/^\d{8}$/.test(e.target.value); });
  },
  datos() {
    const atiendo = L.est === 'EN_ATENCION' && !L.pide, abierto = !L.fin && !L.sep && !L.pide && !CON_BOT.includes(L.est);
    mostrarDialogo(caja(L.n, `<div class="porque">${interes(L)}<p>${L.porque}</p></div>${datos([['cuando', 'Para cuándo', L.cuando], ['paga', 'Paga con', L.paga], ['pres', 'Presupuesto', L.pres.replace('Hasta ', '')], L.sep ? ['separo', 'Código', L.sep.cod] : ['tienda', `Quedan en ${SUCURSALES[L.suc]}`, stockDe(L)]])}
      <div class="dialog__acts">${atiendo ? '<button class="btn btn--sec" type="button" data-abre="devolver">Devolver al bot</button>' : ''}${abierto ? '<button class="btn btn--sec" type="button" data-abre="cerrar">No compró</button>' : ''}<button class="btn btn--sut" type="button" data-cerrar>Cerrar</button></div>`));
  },
  devolver() { mostrarDialogo(caja('¿Devolver al bot?', `<p>El bot volverá a responderle a ${primero(L)}.</p>${actos('Devolver al bot')}`), () => { L.est = 'EN_CONVERSACION'; L.antes = YO; L.vend = ''; sale = null; pintarLead(); }); },
  cerrar() {                                                // encuesta que el negocio dio por buena en la primera revisión
    mostrarDialogo(caja(`¿Por qué no compró ${primero(L)}?`, `${opciones('mot', MOTIVOS.map((m) => [m, m]))}<label class="campo" id="otro" hidden><span class="campo__label">Cuéntanos cuál</span><input type="text" maxlength="300" id="otro-t"></label>${actos('Cerrar lead')}`),
      () => { const m = elegido('mot'); L.est = 'PERDIDO'; L.espera = null; L.fin = ['08/03', m === 'Otro motivo' ? esc($('#otro-t').value.trim()) : m]; sale = null; pintarLead(); });
    const listo = () => { const m = elegido('mot'); $('#otro').hidden = m !== 'Otro motivo'; $('#dlg [data-ok]').disabled = !m || (m === 'Otro motivo' && !$('#otro-t').value.trim()); };
    $('#dlg .dialog').addEventListener('input', listo); listo();
  },
};

// ---------- Cobro (RF-MKT-12, RN-34): desde el chat ya sabe quién compra; en la caja lo reconoce y solo pregunta si duda ----------
const C = LEAD[['cobro', 'listo'].includes(cfg.pane) ? cfg.id : 'julia'];
function pintarCobro() {
  const n = primero(C), duda = cfg.modo === 'duda';
  pantalla.innerHTML = `${estado('10:20')}<header class="cab">${volver(cfg.modo ? '?vista=inicio' : `?vista=lead&lead=${C.id}`, 'Volver')}<div><h1>${duda ? 'Vender' : 'Cobrar'}</h1></div></header><main class="cob">${dibujoVenta(C.p, C, duda ? 'duda' : '')}
    ${duda ? `<h2>¿Es ${C.n}?</h2><p>Hoy te escribió por este producto.</p><div class="cob__pie sino"><button class="btn btn--pri" type="button" id="si">Sí</button><button class="btn btn--sec" type="button" id="no">No</button></div>`
    : `<h2>${n} paga</h2><p class="total" data-total>${soles(total(C))}</p><p>${C.sep ? `Ya dejó ${soles(adelanto(C))}.` : cfg.modo === 'reconocido' ? `Hoy te escribió por ${CANALES[C.canal][0]}.` : nombreV(C.p, C.v)}</p>
      <div class="cob__pie"><button class="btn btn--pri" type="button" id="pagar">Continuar al pago</button>${cfg.modo ? `<button class="btn btn--sec" type="button" id="no">No es ${n}</button>` : ''}</div>`}</main>`;
}
function pintarListo(l) {
  const t = l ? total(l) : C.v.pub;
  if (l) { l.est = 'GANADO'; l.espera = null; l.fin = ['08/03', 'Boleta B001-00013094']; }
  pantalla.innerHTML = `${estado('10:24')}<main class="cob cob--listo">${dibujoVenta(C.p, l, 'si')}<h1>Venta lista</h1><p class="total" data-total>${soles(t)}</p><p>Boleta B001-00013094</p><div class="cob__pie"><a class="btn btn--pri" href="?vista=inicio">Volver a Mis leads</a></div></main>`;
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
  else if (b('#llamar')) { if (!cfg.sinRed) tomar(); MS.push(['e', `Llamaste a ${primero(L)}, ${hora(AHORA)}`]); pintarLead(); }
  else if (b('#a-enviar')) { enviado = $('#a-texto').value.trim(); pintarAviso(); }
  else if (b('#a-deshacer')) { enviado = ''; pintarAviso(); }
  else if (b('#si')) { cfg.modo = ''; pintarCobro(); }
  else if (b('#no')) pintarListo(null);
  else if (b('#pagar')) pintarListo(C);
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'texto') { borrador = e.target.value; $('#enviar').disabled = cfg.sinRed || !borrador.trim(); }
  if (e.target.id === 'a-texto') $('#a-enviar').disabled = !e.target.value.trim();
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
