// Comportamiento de web-leads.html. Usa admin.js (utilidades y permisos), catalogo-datos.js, catalogo-dibujos.js y leads-datos.js.
const VISTAS = {
  'lista': { pane: 'lista', titulo: 'Por responder' },
  'lista-vendedor': { pane: 'lista', yo: 'dramos', titulo: 'Lo que ve un vendedor' },
  'lista-supervisora': { pane: 'lista', yo: 'atorres', titulo: 'Lo que ve la supervisora' },
  'lista-bot': { pane: 'lista', tab: 'bot', titulo: 'Con el bot' },
  'lista-atencion': { pane: 'lista', tab: 'atencion', titulo: 'En atención' },
  'lista-separados': { pane: 'lista', tab: 'separados', titulo: 'Separados' },
  'lista-cerrados': { pane: 'lista', tab: 'cerrados', titulo: 'Cerrados' },
  'lista-filtros': { pane: 'lista', dlg: 'filtros', titulo: 'Filtrar' },
  'lista-sin-resultados': { pane: 'lista', q: 'galaxy s30', titulo: 'Sin resultados' },
  'lista-al-dia': { pane: 'lista', yo: 'dramos', alDia: true, titulo: 'Nadie espera respuesta' },
  'lista-error': { pane: 'lista', error: true, titulo: 'No cargó' },
  'exportar': { pane: 'lista', dlg: 'exportar', titulo: 'Exportar' },
  'lead': { pane: 'lead', yo: 'dramos', id: 'luis', titulo: 'Lead por tomar' },
  'lead-prioritario': { pane: 'lead', yo: 'dramos', id: 'rosa', titulo: 'Cliente que ya separó' },
  'lead-atencion': { pane: 'lead', yo: 'dramos', id: 'julia', titulo: 'Responder' },
  'lead-24h': { pane: 'lead', yo: 'dramos', id: 'bruno', titulo: 'Pasaron 24 horas' },
  'lead-24h-sin-permiso': { pane: 'lead', yo: 'dramos', id: 'ines', titulo: 'Pasaron 24 horas, sin permiso' },
  'lead-devolver': { pane: 'lead', yo: 'dramos', id: 'julia', dlg: 'devolver', titulo: 'Devolver al bot' },
  'lead-no-compro': { pane: 'lead', yo: 'dramos', id: 'julia', dlg: 'cerrar', titulo: 'Cerrar, no compró' },
  'lead-reasignado': { pane: 'lista', yo: 'dramos', perdio: 'luis', titulo: 'Se acabó el tiempo' },
  'lead-supervisora': { pane: 'lead', yo: 'atorres', id: 'paolo', titulo: 'Conversación para la supervisora' },
  'lead-repartir': { pane: 'lead', yo: 'atorres', id: 'paolo', dlg: 'repartir', titulo: 'Pasar a otro vendedor' },
  'lead-bot': { pane: 'lead', yo: 'atorres', id: 'tania', titulo: 'Conversación del bot' },
  'lead-historial': { pane: 'lead', yo: 'atorres', id: 'paolo', dlg: 'historial', titulo: 'Historial' },
  'lead-consulta': { pane: 'lead', id: 'luis', titulo: 'Solo consulta' },
  'lead-compro': { pane: 'lead', id: 'elsa', titulo: 'Lead que compró' },
  'adelantos': { pane: 'lista', yo: 'lvargas', tab: 'adelantos', sel: 'nadia', titulo: 'Adelantos por confirmar' },
  'adelanto-cuenta': { pane: 'lista', yo: 'lvargas', tab: 'adelantos', sel: 'nadia', paso: 2, titulo: 'Última pregunta' },
  'adelanto-listo': { pane: 'lista', yo: 'lvargas', tab: 'adelantos', sel: 'nadia', paso: 3, titulo: 'Todo coincide' },
  'adelanto-tarde': { pane: 'lista', yo: 'lvargas', tab: 'adelantos', sel: 'nadia', tarde: true, titulo: 'Pasaron las 2 horas' },
  'adelanto-tarde-aviso': { pane: 'lead', yo: 'atorres', id: 'hugo', titulo: 'Pago sin confirmar, para la supervisora' },
  'adelanto-no-coincide': { pane: 'lista', yo: 'lvargas', tab: 'adelantos', sel: 'pamela', dlg: 'rechazar', titulo: 'El pago no coincide' },
  'adelanto-propio': { pane: 'lista', yo: 'lvargas', tab: 'adelantos', sel: 'omar', titulo: 'Adelanto de tu propio lead' },
  'adelantos-al-dia': { pane: 'lista', yo: 'lvargas', tab: 'adelantos', alDia: true, titulo: 'Sin adelantos por confirmar' },
  'tiempos': { pane: 'tiempos', titulo: 'Minutos para responder' },
  'tiempos-tiendas': { pane: 'tiempos', porTienda: true, titulo: 'Minutos por tienda' },
  'tiempos-error': { pane: 'tiempos', mins: [90, 5], titulo: 'Minutos fuera de rango' },
  'tiempos-guardado': { pane: 'tiempos', guardado: true, titulo: 'Minutos guardados' },
};
const cfg = abrirVista(VISTAS, 'lista');
if (cfg.tarde) Object.assign(LEAD.nadia.adel, { a: '08:31', hasta: '10:10', min: -10 });
const url = new URLSearchParams(location.search);          // desde la lista: ?vista=lead&lead=<id>&yo=<usuario>
if (cfg.pane === 'lead' && LEAD[url.get('lead')]) cfg.id = url.get('lead');

// ---------- Permisos: el vendedor ve lo suyo; la supervisora, su sucursal; marketing, todo, sin responder ----------
const YO = USUARIOS.find((x) => x.u === (url.get('yo') || cfg.yo)) || USUARIOS.find((x) => x.u === 'cmendoza');
const PS = permsDe(YO);
const puede = (a) => PS.has(a.includes('.') ? a : `marketing.${a}`);
const SUCS = YO.asig[0][1] === '*' ? Object.keys(SUCURSALES) : YO.asig[0][1].split(' ');
const SOLO_MIOS = puede('atender') && !puede('repartir');
const mio = (l) => l.vend === YO.n;
const visible = (l) => SUCS.includes(l.suc) && (!SOLO_MIOS || mio(l));
const enlace = (l) => `?vista=lead&lead=${l.id}&yo=${YO.u}`;
const lista0 = `?vista=lista&yo=${YO.u}`;
const CARGO = { cmendoza: 'Responsable de marketing', atorres: 'Supervisora', dramos: 'Vendedor', lvargas: 'Cajera y vendedora' }[YO.u];
$('#riel').innerHTML = riel(YO, CARGO, 'marketing');
$('#riel .rail__item--on').outerHTML = `<div class="rail__group">Marketing</div>${SOLO_MIOS ? '' : '<a class="rail__item rail__item--sub" href="web-campanas.html">Campañas</a>'}<a class="rail__item rail__item--sub rail__item--on" href="${lista0}" aria-current="page">Leads</a>`;

// ---------- Piezas ----------
const trazo = (d) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const sello = (c, clase = '') => `<span class="sello sello--${c} ${clase}" role="img" aria-label="${CANALES[c][0]}">${trazo(CANALES[c][1])}</span>`;
const termo = (n) => `<svg class="termo termo--${n}" viewBox="0 0 18 36" aria-hidden="true"><path class="termo__v" d="M5 21V6A4 4 0 0 1 13 6V21A7 7 0 1 1 5 21Z"/><circle cx="9" cy="27" r="4.5"/><path class="termo__n" d="M9 27V${{ fri: 20, tib: 13, cal: 6 }[n]}"/></svg>`;
const interes = (l) => l.int === 'pri' ? `<span class="niv niv--pri">${INTERES.pri}</span>` : l.int ? `<span class="niv">${termo(l.int)}${INTERES[l.int]}</span>` : '<span class="niv muted">No se sabe</span>';
const sabe = (l) => l.est !== 'NUEVO' && l.est !== 'DESCARTADO';   // ya dijo qué producto quiere
const icoLead = (l, c = '') => `<span class="con-sello">${sabe(l) ? ico(l.p.cat, c) : `<span class="ico ico--nada ${c}">?</span>`}${sello(l.canal)}</span>`;
const quiere = (l) => sabe(l) ? l.p.n : 'Aún no lo dijo';
const tarjeta = (l, sub) => sabe(l) ? `<div class="prod ico--${raizDe(l.p.cat)}"><div><b>${nombreV(l.p, l.v)}</b><span class="pide__p">${soles(l.v.pub)}</span>${sub ? `<small>${sub}</small>` : ''}</div>${dibujo(l.p.cat)}</div>` : '<div class="prod prod--nada"><b>Aún no dijo qué quiere</b></div>';
const datos = (xs) => `<dl class="datos">${xs.map(([d, k, v]) => `<div>${trazo(DIB[d])}<dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const iniciales = (n) => n.split(' ').map((x) => x[0]).slice(0, 2).join('');
const faltan = (l) => l.espera[0] - l.espera[1];
const regla = (l) => reglaTiempo(l.espera[0], l.espera[1], 5, faltan(l) <= 5);
const colorEst = (l) => l.est === 'GANADO' || l.est === 'EN_ATENCION' ? 'activo' : l.espera || l.est === 'SEPARADO' ? 'ate' : CERRADOS.includes(l.est) ? 'off' : 'codigo';
const duracion = (m) => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
const hace = (m) => m ? `Hace ${duracion(m)}` : 'Ahora';
function toca(l) {                                         // última columna: qué sigue con este lead
  if (l.espera) return `<div class="toca"><b${faltan(l) <= 5 ? ' class="ya"' : ''}>${faltan(l)} min</b>${regla(l)}</div>`;
  if (l.fin) return `<div>${ESTADOS[l.est]}<span class="sub">${l.est === 'GANADO' ? soles(l.v.pub) : l.fin[1]}</span></div>`;
  if (l.adel) return `<div>Pagó<span class="sub">Por confirmar</span></div>`;
  if (l.sep) return `<div>Recoge hasta<span class="sub">${l.sep.hasta}, 23:59</span></div>`;
  return `<div>${CON_BOT.includes(l.est) ? 'Con el bot' : l.fuera ? 'Sin respuesta' : 'Conversando'}<span class="sub">${l.fuera ? `Desde el ${l.desde.slice(0, 5)}` : hace(l.hace)}</span></div>`;
}
const kv = (xs) => `<dl class="kv">${xs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const primero = (l) => l.n.split(' ')[0];

// Ilustración: un celular que recibe mensajes de los cuatro canales. tipo: 'listo', 'nada' o 'error'
function placaLeads(tipo) {
  const pieza = (c, x, y) => `<g transform="translate(${x} ${y})"><rect width="120" height="120" rx="6" class="pieza" style="fill:var(--canal-${c})"/><g transform="translate(16 16) scale(1.83)" class="trazo">${CANALES[c][1]}</g></g>`;
  const centro = { listo: '<path d="M222 350L250 378L302 322" stroke="#1E4D3B" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    nada: '<circle cx="252" cy="340" r="32" class="lupa"/><path d="M276 364L302 390" class="lupa"/>', error: '<path d="M232 322L288 378M288 322L232 378" stroke="#B83A2B" stroke-width="12" stroke-linecap="round"/>',
    reloj: '<circle cx="260" cy="352" r="46" fill="none" stroke="#1E4D3B" stroke-width="9"/><path d="M260 352V322M260 352L282 364" stroke="#1E4D3B" stroke-width="9" stroke-linecap="round"/>' }[tipo];
  return `<svg class="placa" viewBox="0 0 520 700" preserveAspectRatio="xMinYMid meet" aria-hidden="true"><g class="pista"><path d="M215 220V140L195 120H160M305 220V140L325 120H360M215 470V560L195 580H160M305 470V560L325 580H360M240 220V77M280 220V107M240 470V613M280 470V583"/>
    <circle cx="240" cy="70" r="7"/><circle cx="280" cy="100" r="7"/><circle cx="240" cy="620" r="7"/><circle cx="280" cy="590" r="7"/></g><path class="viva" d="M185 345H90L50 305H0"/>${pieza('wsp', 40, 60)}${pieza('ig', 360, 60)}${pieza('msg', 40, 520)}${pieza('tik', 360, 520)}
    <rect x="185" y="220" width="150" height="250" rx="18" fill="#FFFFFF"/><path d="M242 236H278" stroke="#1A2421" stroke-width="5" stroke-linecap="round"/><path d="M205 266H275M245 292H315M205 430H265" stroke="#C9D1CC" stroke-width="12" stroke-linecap="round"/>${centro}</svg>`;
}

// ---------- Lista ----------
const GRUPOS = {
  responder: ['Por responder', (l) => !!l.espera], bot: ['Con el bot', (l) => CON_BOT.includes(l.est)], atencion: ['En atención', (l) => l.est === 'EN_ATENCION'],
  separados: ['Separados', (l) => l.est === 'SEPARADO'], cerrados: ['Cerrados', (l) => CERRADOS.includes(l.est)],
};
let tab = cfg.tab || 'responder', sel = cfg.sel, F = {};
const porConfirmar = () => cfg.alDia ? [] : LEADS.filter((l) => l.adel && SUCS.includes(l.suc)).sort((a, b) => a.adel.min - b.adel.min);
const FILTROS = {
  canal: ['Llegó por', () => Object.entries(CANALES).map(([k, v]) => [k, v[0], sello(k)]), (l, v) => v.includes(l.canal)],
  camp: ['Campaña', () => [...Object.entries(CAMPANAS), ['-', 'Sin campaña']], (l, v) => (l.camp || '-') === v],
  int: ['Interés', () => Object.entries(INTERES).map(([k, v]) => [k, v, k === 'pri' ? trazo(DIB.separo) : termo(k)]), (l, v) => v.includes(l.int)],
  vend: ['Vendedor', () => SUCS.flatMap((s) => VENDEDORES[s]).map((n) => [n, n]), (l, v) => l.vend === v],
  dias: ['Fecha', () => [['0', 'Hoy'], ['1', 'Desde ayer'], ['7', 'Últimos 7 días']], (l, v) => l.d <= Number(v)],
};
function filtrados() {
  const q = norm($('#q').value.trim()), num = q.replace(/\s/g, ''), suc = $('#f-suc').value;
  return LEADS.filter((l) => visible(l) && (!cfg.alDia || !l.espera) && (!suc || l.suc === suc) && Object.entries(F).every(([k, v]) => !v.length || FILTROS[k][2](l, v))
    && (!q || norm(`${l.n} ${quiere(l)}`).includes(q) || (/^\d{3,}$/.test(num) && l.tel.replace(/\s/g, '').includes(num))));
}
function pintarFicha(l) {
  $('#ficha').innerHTML = `<div class="quien"><div><h2>${l.n}</h2><span class="side__n">${l.tel}</span></div>${sello(l.canal, 'sello--l')}</div>
    <p class="dice">${esc(l.ult)}</p>${tarjeta(l)}${l.porque ? `<div class="porque">${interes(l)}<p>${l.porque}</p></div>` : ''}
    ${l.fin ? `<p class="side__n">${l.fin[1]}</p>` : datos([['cuando', 'Para cuándo', l.cuando], ['paga', 'Paga con', l.paga]])}
    <div class="side__acts"><a class="btn btn--pri btn--block" href="${enlace(l)}">${l.espera && mio(l) ? 'Responder' : 'Ver conversación'}</a>${puede('repartir') && !l.fin ? `<button class="btn btn--sec btn--block" type="button" data-abre="repartir">${l.vend ? 'Pasar a otro vendedor' : 'Pasar a un vendedor'}</button>` : ''}</div>`;
}
function vacio(t, p, boton, tipo) {
  $('#l-nada').innerHTML = `<h2>${t}</h2>${p ? `<p>${p}</p>` : ''}${boton}${placaLeads(tipo)}`;
}
function pintarLista() {
  const todos = filtrados(), buscando = !!$('#q').value.trim(), adel = porConfirmar(), enAdel = tab === 'adelantos' && !buscando;
  const orden = (a, b) => (b.espera ? 1 : 0) - (a.espera ? 1 : 0) || (b.int === 'pri') - (a.int === 'pri') || (a.espera ? faltan(a) - faltan(b) : 0);
  const xs = (buscando ? todos : enAdel ? [] : todos.filter(GRUPOS[tab][1])).sort(orden), n = Object.values(F).filter((v) => v.length).length;
  const boton = (k, t, c) => `<button class="tab${c && !cfg.error && (k === 'responder' || k === 'adelantos') ? ' tab--ate' : ''}" type="button" data-tab="${k}"${k === tab && !buscando ? ' aria-current="true"' : ''}>${t}${cfg.error ? '' : `<b>${c}</b>`}</button>`;
  $('#tabs').innerHTML = Object.entries(GRUPOS).filter(([k]) => !(SOLO_MIOS && k === 'bot')).map(([k, [t, f]]) => boton(k, t, todos.filter(f).length)).join('') + (puede('ventas.separar') ? boton('adelantos', 'Adelantos', adel.length) : '');
  $('#filtrar').textContent = n ? plural(n, 'filtro', 'filtros') : 'Filtrar';
  $('#filtrar').className = `btn btn--sm ${n ? 'btn--ate' : 'btn--sec'}`;
  $('#filtrar').hidden = enAdel || cfg.error;
  const hay = !cfg.error && (enAdel ? adel.length : xs.length) > 0;
  $('#l-cuerpo').hidden = !hay || enAdel; $('#a-cuerpo').hidden = !hay || !enAdel; $('#l-nada').hidden = hay;
  $('#pie').hidden = !hay;
  if (cfg.error) return vacio('No pudimos cargar los leads', 'Revisa tu internet y vuelve a intentar.', '<button class="btn btn--pri" type="button" data-ir="lista">Intentar de nuevo</button>', 'error');
  if (!hay) return buscando || n || $('#f-suc').value ? vacio('Ningún lead coincide', '', '<button class="btn btn--sec" type="button" id="limpiar">Ver todos</button>', 'nada')
    : enAdel ? vacio('No hay adelantos por confirmar', 'Cuando un cliente envíe su pago, saldrá aquí.', '', 'listo')
      : vacio(tab === 'responder' ? 'Nadie espera respuesta' : 'No hay leads aquí', tab === 'responder' ? 'Cuando te toque un lead, saldrá aquí.' : '', tab === 'responder' && todos.some(GRUPOS.atencion[1]) ? '<button class="btn btn--pri" type="button" data-tab="atencion">Ver en atención</button>' : '', 'listo');
  if (enAdel) return pintarAdelantos(adel);
  const l = xs.find((x) => x.id === sel) || xs[0]; sel = l.id;
  $('.t-lead').classList.toggle('t-lead--mia', SOLO_MIOS);
  $('#cab').innerHTML = `<span>Cliente</span><span>Interés</span><span>Último mensaje</span>${SOLO_MIOS ? '' : '<span>Vendedor</span>'}<span>${tab === 'responder' && !buscando ? 'Le quedan' : 'Estado'}</span>`;
  $('#filas').innerHTML = xs.map((x) => `<div class="table__row fila${x === l ? ' table__row--sel' : ''}" data-lead="${x.id}" tabindex="0">
    <div class="con-ico">${icoLead(x, 'ico--m')}<div><div class="cell-main">${x.n}</div><span class="sub">${quiere(x)}</span></div></div><div>${interes(x)}</div>
    <div class="dijo">${esc(x.ult)}</div>${SOLO_MIOS ? '' : `<div class="cell">${x.vend || 'Sin vendedor'}<span class="sub">${SUCURSALES[x.suc]}</span></div>`}${toca(x)}</div>`).join('');
  pintarFicha(l);
  $('#pie').textContent = tab === 'responder' && !buscando ? `${plural(xs.length, 'cliente espera', 'clientes esperan')} respuesta` : plural(xs.length, 'lead', 'leads');
}

// ---------- Adelantos (CU-23): la captura del cliente y una pregunta a la vez ----------
let paso = cfg.paso || 0;
const PREGUNTAS = [
  [(l) => `¿Pagó ${soles(adelanto(l))}?`, 'Mira el monto en la captura.', 'El monto'],
  [(l) => `¿Lo envió ${l.n}?`, 'Mira el nombre en la captura.', 'El nombre'],
  [() => '¿Ya entró a la cuenta hoy?', 'Míralo en la cuenta de la tienda, no en la captura.', 'No entró a la cuenta'],
];
function revisar(l) {
  if (mio(l)) return '<div class="pregunta"><h3>Este cliente es tuyo</h3><p>Otra persona debe confirmar su pago.</p></div>';
  const avance = `<ol class="avance" aria-label="Pregunta ${Math.min(paso + 1, 3)} de 3">${PREGUNTAS.map((_, i) => `<li${i < paso ? ' class="si"' : i === paso ? ' class="va"' : ''}></li>`).join('')}</ol>`;
  const atras = paso ? '<button class="link" type="button" data-paso="-1">Volver a la pregunta anterior</button>' : '';
  if (paso === 3) return `<div class="pregunta">${avance}<h3>Todo coincide</h3><p>El equipo quedará guardado hasta el 11/03.</p><button class="btn btn--pri btn--xl btn--block" type="button" id="confirmar">Confirmar adelanto</button>${atras}</div>`;
  return `<div class="pregunta">${avance}<h3>${PREGUNTAS[paso][0](l)}</h3><p>${PREGUNTAS[paso][1]}</p><div class="sino"><button class="btn btn--pri btn--xl" type="button" data-paso="1">Sí</button><button class="btn btn--sec btn--xl" type="button" data-abre="rechazar">No</button></div>${atras}</div>`;
}
function pintarAdelantos(xs) {
  const l = xs.find((x) => x.id === sel) || xs[0], a = l.adel, tarde = a.min < 0; sel = l.id;
  $('#a-filas').innerHTML = xs.map((x) => `<div class="table__row fila${x === l ? ' table__row--sel' : ''}" data-lead="${x.id}" tabindex="0"><div class="con-ico">${icoLead(x, 'ico--m')}<div><div class="cell-main">${x.n}</div><span class="sub">${x.adel.min < 0 ? 'Pasaron las 2 horas' : `Quedan ${duracion(x.adel.min)}`}</span></div></div><div class="num-r">${soles(adelanto(x))}</div></div>`).join('');
  $('#a-captura').innerHTML = `<div class="captura captura--${a.medio.toLowerCase()}" role="img" aria-label="Captura del pago que envió el cliente"><header>${a.medio}</header><span class="captura__ok">${trazo('<path d="M12 25L21 34L37 15"/>')}</span><span>Pago enviado</span><b>${soles(a.pago || adelanto(l))}</b><dl><div><dt>De</dt><dd>${a.de}</dd></div><div><dt>Para</dt><dd>TechStore</dd></div><div><dt>Fecha</dt><dd>08/03 ${a.a}</dd></div><div><dt>Operación</dt><dd>${a.op}</dd></div></dl></div>`;
  $('#a-ficha').innerHTML = `${tarjeta(l, `Adelanto del 20 %, ${soles(adelanto(l))}`)}
    <div class="guarda${tarde ? ' guarda--ya' : ''}"><b>${tarde ? 'Pasaron las 2 horas' : `Se guarda hasta las ${a.hasta}`}</b>${tarde ? '<span>Sigue guardado y la supervisora ya lo sabe.</span>' : reglaTiempo(12, 12 - a.min / 10, 6, a.min <= 30)}</div>
    ${revisar(l)}<p class="side__acts muted">Lo atiende ${l.vend}</p>`;
  $('#pie').textContent = `${plural(xs.length, 'adelanto', 'adelantos')} por confirmar`;
}
function aviso(t, clase = 'info') { $('#avisos').innerHTML = `<div class="banner banner--${clase}" role="status"><p>${t}</p></div>`; }

// ---------- Conversación ----------
let L = cfg.pane === 'lead' ? LEAD[cfg.id] : null, MS = L ? charlaDe(L) : [], plantilla = 0;
const cara = (q) => q === 'b' ? `<span class="cara cara--b">${trazo(DIB.bot)}</span>` : `<span class="cara cara--${q}" aria-hidden="true">${iniciales(q === 'v' ? L.vend : L.n)}</span>`;
const burbuja = ([q, t, h, dato], sig) => q === 'e' ? `<p class="m m--e">${t}</p>` : `<div class="linea linea--${q}${sig && sig[0] === q ? ' linea--sigue' : ''}">${cara(q)}<div class="m m--${q}">${esc(t)}<small>${q === 'b' ? `Bot, ${dato ? dato[0].toLowerCase() + dato.slice(1) : h}` : q === 'v' ? `${L.vend.split(' ')[0]}, ${h}` : h}</small></div></div>`;
function turno() {                                          // qué puede hacer quien mira, según estado, dueño y ventana de 24 horas
  const t = (h, p = '', x = '') => `${h ? `<h2>${h}</h2>` : ''}${p ? `<p>${p}</p>` : ''}${x}`;
  if (L.fin) return t(L.est === 'GANADO' ? `Compró el ${L.fin[0]}` : ESTADOS[L.est], `${L.fin[1]}. Si vuelve a escribir, será un lead nuevo.`);
  if (L.espera) {
    const p = !mio(L) ? '' : L.sep ? 'Ya separó, por eso va primero.' : 'Cuando la tomes, el bot deja de responder.';
    return `<div class="turno__f"><p class="cuenta"><b>${faltan(L)}</b>min</p><div class="turno__m"><h2>${mio(L) ? 'Respóndele' : `${L.vend} debe responder`} antes de las ${hora(AHORA + faltan(L))}</h2>${p ? `<p>${p}</p>` : ''}${regla(L)}</div>${mio(L) ? '<button class="btn btn--pri btn--xl" type="button" id="tomar">Tomar conversación</button>' : ''}</div>`;
  }
  if (CON_BOT.includes(L.est)) return t('Responde el bot', puede('repartir') ? 'Si pasas el lead a un vendedor, el bot deja de responder.' : '');
  if (L.adel && L.adel.min < 0 && !mio(L)) return t('Nadie confirmó su pago en 2 horas', `${L.p.n} sigue guardado. Pide a caja que lo confirme.`);
  if (!mio(L) || !puede('atender')) return t(`Lo atiende ${L.vend}`);
  if (L.fuera && !L.acepta) return t('Ahora no puedes escribirle', `Pasaron más de 24 horas y ${primero(L)} no aceptó recibir mensajes.`);
  if (L.fuera) return t('Elige un mensaje aprobado', 'Pasaron más de 24 horas desde su último mensaje.', `<div class="niveles" role="radiogroup" aria-label="Mensaje">${PLANTILLAS.map(([n], i) => `<button type="button" role="radio" aria-checked="${i === plantilla}" data-plantilla="${i}">${n}</button>`).join('')}</div>
    <div class="turno__f"><p class="dice" data-texto>${esc(PLANTILLAS[plantilla][1](L))}</p><button class="btn btn--pri btn--xl" type="button" id="enviar">Enviar</button></div>`);
  return `<div class="turno__f"><label><span class="sr">Mensaje para ${L.n}</span><textarea id="texto" rows="2" maxlength="1000" placeholder="Escribe a ${primero(L)} por ${CANALES[L.canal][0]}"></textarea></label><button class="btn btn--pri btn--xl" type="button" id="enviar" disabled>Enviar</button></div>`;
}
function pintarLead() {
  const abierto = !L.fin, atiendo = mio(L) && L.est === 'EN_ATENCION' && puede('atender');
  $('#volver').href = lista0; $('#miga').textContent = L.n; $('#c-n').textContent = L.n;
  $('#c-est').innerHTML = `<span class="estado estado--${colorEst(L)}">${ESTADOS[L.est]}</span>`;
  $('#c-acc').innerHTML = `${atiendo ? '<button class="btn btn--sec" type="button" data-abre="devolver">Devolver al bot</button>' : ''}${mio(L) && abierto && !L.sep && puede('atender') ? '<button class="btn btn--sec" type="button" data-abre="cerrar">No compró</button>' : ''}${puede('repartir') && abierto ? `<button class="btn btn--sec" type="button" data-abre="repartir">${L.vend ? 'Pasar a otro vendedor' : 'Pasar a un vendedor'}</button>` : ''}`;
  $('#charla').innerHTML = MS.map((m, i) => burbuja(m, MS[i + 1])).join('');
  $('#turno').innerHTML = turno();
  $('#turno').classList.toggle('turno--ya', !!L.espera || !!(L.adel && L.adel.min < 0));
  const saldo = L.v.pub - adelanto(L);
  $('#c-ficha').innerHTML = `<div class="quien"><div><span class="side__n">${CANALES[L.canal][0]}</span><h2>${L.tel}</h2></div>${sello(L.canal, 'sello--l')}</div>${tarjeta(L, L.fin || L.sep ? '' : `${stockDe(L) === 1 ? 'Queda 1' : `Quedan ${stockDe(L)}`} en ${SUCURSALES[L.suc]}`)}
    ${L.sep ? `<div class="tag tag--sep"><div class="tag__head"><i class="tag__hole"></i><span class="tag__name">${L.sep.cod}</span></div><p class="tag__due">Recoge hasta el ${L.sep.hasta}, 23:59</p>${reglaTiempo(3, 3 - L.sep.dias, 1)}<div class="tag__kv"><span>Adelanto</span><b data-adelanto>${soles(adelanto(L))}</b></div><div class="tag__kv"><span>Falta pagar</span><b data-saldo>${soles(saldo)}</b></div></div>` : ''}
    ${L.porque && !L.sep ? `<div class="porque">${interes(L)}<p>${L.porque}</p></div>` : ''}
    ${datos([['cuando', 'Para cuándo', L.cuando], ['paga', 'Paga con', L.paga], ['pres', 'Presupuesto', L.pres.replace('Hasta ', '')], ['tienda', 'Tienda', SUCURSALES[L.suc]]])}
    <div class="side__acts"><button class="btn btn--sec btn--block" type="button" data-abre="historial">Ver datos e historial</button></div>`;
  $('#charla').scrollTop = 1e6;
}
const suceso = (t) => MS.push(['e', `${t}, ${hora(AHORA)}`]);

// ---------- Diálogos ----------
const opciones = (nombre, xs, marcado) => `<div class="ops" role="radiogroup">${xs.map(([v, t, s]) => `<label><input type="radio" name="${nombre}" value="${v}"${v === marcado ? ' checked' : ''}>${t}${s ? `<small>${s}</small>` : ''}</label>`).join('')}</div>`;
const elegido = (n) => ($(`#dlg input[name="${n}"]:checked`) || {}).value;
const abiertos = (n) => LEADS.filter((l) => l.vend === n && !l.fin).length;
const hist = (xs) => `<ul class="hist">${xs.map(([f, t, q]) => `<li><time>${f}</time><div>${t}<small>${q}.</small></div></li>`).join('')}</ul><div class="dialog__acts"><button class="btn btn--sec" type="button" data-cerrar>Cerrar</button></div>`;
const DIALOGOS = {
  filtros() {
    const campo = (k) => `<label class="campo"><span class="campo__label">${FILTROS[k][0]}</span><span class="sel"><select data-filtro="${k}"><option value="">Todos</option>${FILTROS[k][1]().map(([v, t]) => `<option value="${v}"${F[k] === v ? ' selected' : ''}>${t}</option>`).join('')}</select></span></label>`;
    const fichas = (k) => `<div class="campo"><span class="campo__label">${FILTROS[k][0]}</span><div class="fichas">${FILTROS[k][1]().map(([v, t, d]) => `<button type="button" data-ficha="${k}" value="${v}" aria-pressed="${(F[k] || []).includes(v)}">${d}${t}</button>`).join('')}</div></div>`;
    mostrarDialogo(caja('Filtrar leads', `${fichas('canal')}${fichas('int')}<div class="dos dos--fila">${['camp', 'vend', 'dias'].filter((k) => !(SOLO_MIOS && k === 'vend')).map(campo).join('')}</div><div class="dialog__acts"><button class="btn btn--pri" type="button" data-ok>Ver leads</button><button class="btn btn--sec" type="button" id="sin-filtros">Quitar filtros</button></div>`, 'dialog--filtros'),
      () => { F = { ...Object.fromEntries($$('#dlg [data-filtro]').map((s) => [s.dataset.filtro, s.value])), ...Object.fromEntries(['canal', 'int'].map((k) => [k, $$(`#dlg [data-ficha="${k}"][aria-pressed="true"]`).map((b) => b.value)])) }; pintarLista(); });
    $('#sin-filtros').addEventListener('click', () => { F = {}; $('#dlg').hidden = true; pintarLista(); });
  },
  exportar() { mostrarDialogo(caja('Exportar leads', `<p>El archivo lleva el nombre y el teléfono de ${plural(filtrados().length, 'persona', 'personas')}.</p>${motivo('Reporte de la campaña de verano')}${actos('Exportar')}`), () => aviso('Archivo listo. Quedó anotado quién lo exportó y por qué.')); },
  repartir() {
    const l = L || LEAD[sel], otros = VENDEDORES[l.suc].filter((n) => n !== l.vend).sort((a, b) => abiertos(a) - abiertos(b));
    mostrarDialogo(caja(`¿Quién atiende a ${primero(l)}?`, `${opciones('vend', otros.map((n) => [n, n, plural(abiertos(n), 'lead abierto', 'leads abiertos')]), otros[0])}<label class="campo"><span class="campo__label">Motivo (opcional)</span><input type="text" maxlength="300"></label>${actos('Pasar lead')}`), () => {
      l.vend = elegido('vend');
      if (!l.sep || l.espera) l.espera = [TIEMPOS[l.suc][l.sep ? 1 : 0], 0];
      if (!l.sep) l.est = 'ASIGNADO';
      if (L) { suceso(`${YO.n} pasó el lead a ${l.vend}`); pintarLead(); } else { aviso(`${l.n} pasó a ${l.vend}.`); pintarLista(); }
    });
  },
  devolver() { mostrarDialogo(caja('¿Devolver al bot?', `<p>El bot volverá a responderle a ${primero(L)}.</p>${actos('Devolver al bot')}`), () => { suceso(`${YO.n} devolvió la conversación al bot`); L.est = 'EN_CONVERSACION'; L.vend = ''; pintarLead(); }); },
  cerrar() {
    mostrarDialogo(caja(`¿Por qué no compró ${primero(L)}?`, `${opciones('mot', MOTIVOS.map((m) => [m, m]))}<label class="campo" id="otro" hidden><span class="campo__label">Cuéntanos cuál</span><input type="text" maxlength="300" id="otro-t"></label>${actos('Cerrar lead')}`),
      () => { const m = elegido('mot'); L.est = 'PERDIDO'; L.espera = null; L.fin = ['08/03', m === 'Otro motivo' ? esc($('#otro-t').value.trim()) : m]; suceso(`${YO.n} cerró el lead`); pintarLead(); });
    const listo = () => { const m = elegido('mot'); $('#otro').hidden = m !== 'Otro motivo'; $('#dlg [data-ok]').disabled = !m || (m === 'Otro motivo' && !$('#otro-t').value.trim()); };
    $('#dlg .dialog').addEventListener('input', listo); listo();
  },
  historial() { mostrarDialogo(caja(L.n, `${kv([['Campaña', CAMPANAS[L.camp] || 'Sin campaña'], ['Acepta novedades', L.acepta ? 'Sí' : 'No']])}${hist(histDe(L))}`)); },
  minutos() { mostrarDialogo(caja('Cambios anteriores', hist(HIST_TIEMPOS))); },
  rechazar() {
    const l = LEAD[sel], tarde = l.adel.min < 0;
    mostrarDialogo(caja('¿Qué no coincide?', `${opciones('mal', [['El monto', 'El monto'], ['El nombre', 'El nombre'], ['La fecha', 'La fecha'], ['No entró a la cuenta', 'No entró a la cuenta']], PREGUNTAS[Math.min(paso, 2)][2])}<p>${tarde ? 'Ya pasaron las 2 horas, así que el equipo vuelve a la venta.' : `El bot le pedirá a ${primero(l)} que revise su pago.`}</p>${actos('Rechazar pago', 'btn--falla')}`, 'dialog--falla'), () => { l.adel = null; paso = 0; aviso(`Pago rechazado. El bot ya le escribió a ${primero(l)}.`); pintarLista(); });
    const listo = () => { $('#dlg [data-ok]').disabled = !elegido('mal'); };
    $('#dlg .dialog').addEventListener('input', listo); listo();
  },
};

// ---------- Minutos para responder (RF-MKT-10, RF-MKT-20): iguales en todas las tiendas o por tienda ----------
const GUARDADO = '<div class="banner banner--info" role="status"><p>Minutos guardados.</p></div>';
let MIN = JSON.parse(JSON.stringify(TIEMPOS)), MIN0 = JSON.stringify(MIN), igual = !cfg.porTienda;
if (cfg.mins) Object.keys(MIN).forEach((s) => { MIN[s] = [...cfg.mins]; });
if (cfg.porTienda) MIN.CEN = [10, 5];
const tope = (s, i) => i ? [1, Math.min(60, Math.max(5, MIN[s][0]))] : [5, 60];      // quien ya separó nunca espera más que los demás
const malo = (s, i) => { const [lo, hi] = tope(s, i); return MIN[s][i] >= lo && MIN[s][i] <= hi ? '' : `Escribe entre ${lo} y ${hi}`; };
const CLIENTES = [['chat', 'Cliente que escribe', 'Si nadie responde, pasa a otro vendedor.'], ['separo', 'Cliente que ya separó', 'Siempre va primero.']];
const minutos = (s, i) => {
  const de = `${CLIENTES[i][1]}${igual ? '' : `, ${SUCURSALES[s]}`}`, e = malo(s, i), b = (d, t, p) => `<button type="button" data-mas="${s} ${i} ${d}" aria-label="${t} minutos, ${de}">${trazo(`<path d="${p}"/>`)}</button>`;
  return `<div class="cuantos-caja"><div class="cuantos">${b(-1, 'Menos', 'M12 24H36')}<label><span class="sr">${de}</span><input type="text" inputmode="numeric" maxlength="2" data-min="${s} ${i}" value="${MIN[s][i] || ''}"${e ? ' aria-invalid="true"' : ''}><span>min</span></label>${b(1, 'Más', 'M12 24H36M24 12V36')}</div>${e ? `<span class="mal" role="alert">${e}</span>` : ''}</div>`;
};
function pintarTiempos(foco) {
  $('#t-cuerpo').innerHTML = `${tog('Igual en todas las tiendas', igual, 'id="igual"')}${igual
    ? CLIENTES.map(([d, n, p], i) => `<div class="mins"><span class="mins__d mins__d--${d}">${trazo(DIB[d])}</span><div><h2>${n}</h2><p>${p}</p></div>${minutos('CEN', i)}</div>`).join('')
    : `<div class="mins-t"><span></span>${CLIENTES.map(([d, n]) => `<b><span class="mins__d mins__d--${d}">${trazo(DIB[d])}</span>${n}</b>`).join('')}${Object.keys(MIN).map((s) => `<h2>${SUCURSALES[s]}</h2>${minutos(s, 0)}${minutos(s, 1)}`).join('')}</div>`}
    <p>El cambio vale para los clientes que lleguen desde ahora.</p><button class="link" type="button" data-abre="minutos">Ver cambios anteriores</button>${placaLeads('reloj')}`;
  const cambio = JSON.stringify(MIN) !== MIN0, mal = Object.keys(MIN).some((s) => malo(s, 0) || malo(s, 1));
  $('#t-estado').textContent = mal ? 'Revisa los minutos en rojo' : cambio ? 'Cambios sin guardar' : 'Sin cambios';
  $('#t-guardar').disabled = !cambio || mal; $('#t-descartar').disabled = !cambio;
  if (foco) { const x = $(foco); x.focus(); if (x.type === 'text') x.setSelectionRange(9, 9); }
}
function ponMin(s, i, v) { (igual ? Object.keys(MIN) : [s]).forEach((k) => { MIN[k][i] = v; }); $('#t-avisos').innerHTML = ''; }

// ---------- Eventos ----------
document.addEventListener('click', (e) => {
  const b = (s) => e.target.closest(s);
  if (b('[data-tab]')) { tab = b('[data-tab]').dataset.tab; $('#q').value = ''; sel = null; paso = 0; pintarLista(); }
  else if (b('[data-lead]')) { sel = b('[data-lead]').dataset.lead; paso = 0; pintarLista(); }
  else if (b('[data-paso]')) { paso += Number(b('[data-paso]').dataset.paso); pintarLista(); }
  else if (b('[data-ficha]')) b('[data-ficha]').setAttribute('aria-pressed', b('[data-ficha]').getAttribute('aria-pressed') !== 'true');
  else if (b('[data-mas]')) { const [s, i, d] = b('[data-mas]').dataset.mas.split(' ').map((x) => Number(x) || (x === '0' ? 0 : x)), [lo, hi] = tope(s, i); ponMin(s, i, Math.min(hi, Math.max(lo, MIN[s][i] + d * (i ? 1 : 5)))); pintarTiempos(`[data-mas="${s} ${i} ${d}"]`); }
  else if (b('#t-descartar')) { MIN = JSON.parse(MIN0); $('#t-motivo').value = ''; pintarTiempos(); }
  else if (b('#t-guardar')) { MIN0 = JSON.stringify(MIN); $('#t-motivo').value = ''; pintarTiempos(); $('#t-avisos').innerHTML = GUARDADO; }
  else if (b('[data-abre]')) DIALOGOS[b('[data-abre]').dataset.abre]();
  else if (b('#filtrar')) DIALOGOS.filtros();
  else if (b('#exportar')) DIALOGOS.exportar();
  else if (b('#limpiar')) { $('#q').value = ''; $('#f-suc').value = ''; F = {}; pintarLista(); }
  else if (b('#confirmar')) { const l = LEAD[sel]; l.adel = null; paso = 0; l.est = 'SEPARADO'; l.int = 'pri'; l.sep = { cod: 'SEP-2027-000121', hasta: '11/03', dias: 3 }; aviso(`Adelanto confirmado. El equipo de ${primero(l)} queda guardado hasta el 11/03.`); pintarLista(); }
  else if (b('#tomar')) { L.espera = null; if (!L.sep) L.est = 'EN_ATENCION'; suceso(`${YO.n} tomó la conversación`); pintarLead(); if ($('#texto')) $('#texto').focus(); }
  else if (b('[data-plantilla]')) { plantilla = Number(b('[data-plantilla]').dataset.plantilla); pintarLead(); }
  else if (b('#enviar')) { MS.push(['v', L.fuera ? PLANTILLAS[plantilla][1](L) : $('#texto').value.trim(), hora(AHORA)]); pintarLead(); }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-lead]')) e.target.click(); if (e.key === 'Escape') $('#dlg').hidden = true; });
document.addEventListener('input', (e) => {
  if (e.target.id === 'q' || e.target.id === 'f-suc') pintarLista();
  if (e.target.id === 'texto') $('#enviar').disabled = !e.target.value.trim();
  if (e.target.matches('[data-min]')) { const [s, i] = e.target.dataset.min.split(' '); ponMin(s, Number(i), Number(e.target.value.replace(/[^0-9]/g, ''))); pintarTiempos(`[data-min="${s} ${i}"]`); }
  if (e.target.id === 'igual') { igual = e.target.checked; if (igual) Object.keys(MIN).forEach((s) => { MIN[s] = [...MIN.CEN]; }); pintarTiempos('#igual'); }
});

// ---------- Inicio ----------
if (cfg.pane === 'tiempos') { $('#t-volver').href = lista0; pintarTiempos(); if (cfg.guardado) $('#t-avisos').innerHTML = GUARDADO; }
else if (L) pintarLead();
else {
  $('#l-titulo').textContent = SOLO_MIOS ? 'Mis leads' : 'Leads';
  $('#exportar').hidden = !puede('exportar') || cfg.error;
  $('#minutos').hidden = !puede('tiempos') || cfg.error; $('#minutos').href = `?vista=tiempos&yo=${YO.u}`;
  $('#suc').hidden = SUCS.length < 2 || cfg.error;
  $('#f-suc').innerHTML = `<option value="">Todas las sucursales</option>${SUCS.map((s) => `<option value="${s}">${SUCURSALES[s]}</option>`).join('')}`;
  $('#q').value = cfg.q || '';
  if (cfg.perdio) { LEAD[cfg.perdio].vend = 'Andrea Quispe'; aviso(`Se acabó el tiempo: ${LEAD[cfg.perdio].n} pasó a Andrea Quispe.`, 'ate'); }
  else if (puede('repartir') && SUCS.length === 1) { const l = LEADS.find((x) => x.antes && visible(x)); if (l) aviso(`${l.antes} no respondió a ${l.n} en ${l.espera[0]} minutos. Ahora le toca a ${l.vend}.`, 'ate');
    const s = LEADS.find((x) => x.adel && x.adel.min < 0 && visible(x));   // RN-36: pagó a tiempo y nadie lo confirmó
    if (s) $('#avisos').insertAdjacentHTML('beforeend', `<div class="banner banner--ate" role="status"><p>Nadie confirmó el pago de ${s.n} en 2 horas. Su equipo sigue guardado.</p><a class="link" href="${enlace(s)}">Ver</a></div>`); }
  pintarLista();
}
if (cfg.dlg) DIALOGOS[cfg.dlg]();
