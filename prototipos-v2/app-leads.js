// Comportamiento de app-mis-leads.html. Usa admin.js, catalogo-datos.js, catalogo-dibujos.js, leads-datos.js y leads-piezas.js.
const VISTAS = {
  'aviso': { pane: 'aviso', titulo: 'Aviso en el celular' },
  'aviso-recojo': { pane: 'aviso', recojo: true, titulo: 'Aviso de recojo' },
  'lista': { pane: 'lista', titulo: 'Mis leads' },
  'lista-al-dia': { pane: 'lista', alDia: true, titulo: 'Nadie te espera' },
  'lista-sin-internet': { pane: 'lista', sinRed: true, titulo: 'Sin internet' },
  'lista-paso-a-otro': { pane: 'lista', perdio: 'luis', titulo: 'Se acabó el tiempo' },
  'lead': { pane: 'lead', id: 'luis', titulo: 'Lead por tomar' },
  'lead-separo': { pane: 'lead', id: 'rosa', titulo: 'Cliente que ya separó' },
  'lead-responder': { pane: 'lead', id: 'julia', titulo: 'Responder' },
  'lead-sin-internet': { pane: 'lead', id: 'julia', sinRed: true, texto: 'Sí, viene con su cable HDMI.', titulo: 'Responder sin internet' },
  'lead-24h': { pane: 'lead', id: 'bruno', titulo: 'Pasaron 24 horas' },
  'lead-24h-sin-permiso': { pane: 'lead', id: 'ines', titulo: 'Pasaron 24 horas, sin permiso' },
  'lead-datos': { pane: 'lead', id: 'julia', dlg: 'datos', titulo: 'Datos del cliente' },
  'lead-devolver': { pane: 'lead', id: 'julia', dlg: 'devolver', titulo: 'Devolver al bot' },
  'lead-no-compro': { pane: 'lead', id: 'julia', dlg: 'cerrar', titulo: 'No compró' },
  'cobro-lead': { pane: 'cobro', titulo: '¿Viene de un lead?' },
  'cobro-lead-elegido': { pane: 'cobro', id: 'julia', titulo: 'Cliente elegido' },
  'cobro-listo': { pane: 'listo', id: 'julia', titulo: 'Venta lista' },
};
const cfg = abrirVista(VISTAS, 'lista');
const url = new URLSearchParams(location.search);          // desde la lista: ?vista=lead&lead=<id>
if (cfg.pane === 'lead' && LEAD[url.get('lead')]) cfg.id = url.get('lead');
const YO = 'Diego Ramos';
const pantalla = $('.screen');
const mios = () => LEADS.filter((l) => l.vend === YO && !l.fin);

// ---------- Piezas ----------
const estado = (h) => `<div class="status"><span>${h}</span><span>${cfg.sinRed ? 'Sin internet&emsp;' : 'Wi-Fi '}82 %</span></div>`;
const queda = (l) => `<div class="queda"><strong>${faltan(l)}<small>min</small></strong>${regla(l)}</div>`;
const volver = (v, t) => `<a class="cab__v" href="?vista=${v}" aria-label="${t}">${trazo('<path d="M30 10L16 24L30 38"/>')}</a>`;
const entero = (t) => t.replace(/S\/ [\d ]+\.\d\d/g, (m) => m.replace(/ /g, '\u00a0')).replace(/SEP-(\d+)-/g, 'SEP\u2011$1\u2011');   // un precio o un código no se parte en dos líneas
const icoMenu = (d) => `<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${d}</svg>`;
const menu = () => {
  const n = mios().filter((l) => l.espera).length;
  return `<nav class="nav" aria-label="Módulos"><a href="?vista=cobro-lead">${icoMenu('<path d="M4 7h16l-1.5 12h-13z"/><path d="M9 7a3 3 0 0 1 6 0"/>')}Vender</a>
    <a class="on" href="?vista=lista" aria-current="page">${icoMenu('<path d="M3 4H21V17H11L6 21V17H3Z"/>')}Leads${n ? `<i aria-label="${plural(n, 'cliente espera', 'clientes esperan')}">${n}</i>` : ''}</a>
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

// ---------- Aviso en la pantalla bloqueada ----------
function pintarAviso() {
  const nota = (l, cuando, t, p) => `<a class="not" href="?vista=lead&lead=${l.id}">${icoLead(l, 'ico--m')}<div><small><span>TechStore</span><span>${cuando}</span></small><b>${t}</b><p>${p}</p></div></a>`;
  const r = LEAD.rosa, l = LEAD.luis, hasta = (x) => `Tienes hasta las ${hora(AHORA + faltan(x))}`;
  pantalla.innerHTML = `<div class="bloq"><svg viewBox="0 0 412 330" aria-hidden="true"><path d="M40 330V230L90 180V90M90 330V260L150 200V130M206 330V170M322 330V260L262 200V130M372 330V230L322 180V90"/><circle cx="90" cy="80" r="9"/><circle cx="150" cy="120" r="9"/><circle cx="206" cy="160" r="9"/><circle cx="262" cy="120" r="9"/><circle cx="322" cy="80" r="9"/></svg>
    <div class="bloq__h">${cfg.recojo ? '10:00' : '10:17'}</div><div class="bloq__f">${cfg.recojo ? 'Martes 9 de marzo' : 'Lunes 8 de marzo'}</div>
    ${cfg.recojo ? nota(r, 'Ahora', `${primero(r)} recoge su ${r.p.n} hasta mañana`, 'Escríbele para coordinar.')
    : nota(r, 'Ahora', `${primero(r)} ya separó y te escribió`, `Respóndele antes de las ${hora(AHORA + faltan(r))}.`) + nota(l, 'Hace 3 min', `${primero(l)} quiere un ${l.p.n} para hoy`, `${INTERES[l.int]}. ${hasta(l)}.`)}</div>`;
}

// ---------- Lista ----------
function pintarLista() {
  const orden = (a, b) => (b.int === 'pri') - (a.int === 'pri') || (a.espera && b.espera ? faltan(a) - faltan(b) : 0);
  const xs = mios().sort(orden), esperan = xs.filter((l) => l.espera), otros = xs.filter((l) => !l.espera);
  const tarjetaE = (l) => `<a class="esp${faltan(l) <= 5 ? ' esp--ya' : ''}" href="?vista=lead&lead=${l.id}" data-lead="${l.id}"><div class="con-ico">${icoLead(l, 'ico--m')}<div><b>${l.n}</b><span class="sub">${nombreV(l.p, l.v)}</span></div>${interes(l)}</div><p class="dice">${esc(l.ult)}</p>${queda(l)}</a>`;
  const fila = (l) => `<a class="fil" href="?vista=lead&lead=${l.id}" data-lead="${l.id}">${icoLead(l, 'ico--m')}<div><b>${l.n}</b><span class="sub">${l.sep ? `Recoge hasta el ${l.sep.hasta}` : esc(l.ult)}</span></div>${l.sep ? interes(l) : `<time>${l.fuera ? l.desde.slice(0, 5) : hace(l.hace)}</time>`}</a>`;
  const aviso = cfg.sinRed ? 'Sin internet. Puedes leer, pero no responder.' : cfg.perdio ? `Se acabó el tiempo: ${LEAD[cfg.perdio].n} pasó a ${LEAD[cfg.perdio].vend}.` : '';
  pantalla.innerHTML = `${estado('10:20')}<main class="lis"><h1>Mis leads</h1>${aviso ? `<div class="banner banner--ate" role="status"><p>${aviso}</p></div>` : ''}
    ${esperan.length ? `<h2>${plural(esperan.length, 'cliente te espera', 'clientes te esperan')}</h2>${esperan.map(tarjetaE).join('')}` : `<div class="aldia">${dibujoLeads()}<h2>Nadie te espera</h2><p>Cuando te toque un lead, te avisamos.</p></div>`}
    ${otros.length ? `<h2>Conversando</h2>${otros.map(fila).join('')}` : ''}</main>${menu()}`;
}

// ---------- Conversación ----------
let L = cfg.pane === 'lead' ? LEAD[cfg.id] : null, MS = L ? charlaDe(L) : [], plantilla = 0, ini = MS.length - 1, borrador = cfg.texto || '';
function turno() {                                          // qué puede hacer el vendedor, según estado y ventana de 24 horas
  const no = cfg.sinRed ? ' disabled' : '', red = (t) => cfg.sinRed ? `<div class="banner banner--ate" role="status"><p>${t}</p></div>` : '';
  if (L.fin) return `<h2>${ESTADOS[L.est]}</h2><p>${L.fin[1]}. Si vuelve a escribir, será un lead nuevo.</p>`;
  if (CON_BOT.includes(L.est)) return `<h2>Responde el bot</h2><p>${primero(L)} ya no está en tus leads.</p><a class="btn btn--sec" href="?vista=lista">Volver a Mis leads</a>`;
  if (L.espera) return `${red('Sin internet. Aún no puedes responder.')}<h2>Respóndele antes de las ${hora(AHORA + faltan(L))}</h2>${queda(L)}<button class="btn btn--pri" type="button" id="tomar"${no}>Tomar conversación</button>`;
  if (L.fuera && !L.acepta) return `<h2>Espera a que te escriba</h2><p>Pasaron 24 horas y no aceptó más mensajes.</p><button class="btn btn--sec" type="button" data-abre="cerrar">No compró</button>`;
  if (L.fuera) return `${red('Sin internet. Aún no puedes responder.')}<h2>Elige un mensaje</h2><p>Ya pasaron 24 horas desde su mensaje.</p><div class="mens" role="radiogroup" aria-label="Mensaje">${PLANTILLAS.map(([, f], i) => `<button type="button" role="radio" aria-checked="${i === plantilla}" data-plantilla="${i}">${esc(entero(f(L)))}</button>`).join('')}</div><button class="btn btn--pri" type="button" id="enviar"${no}>Enviar</button>`;
  return `${red('Sin internet. Tu mensaje sigue aquí.')}<div class="turno__t"><label><span class="sr">Mensaje para ${L.n}</span><textarea id="texto" rows="2" maxlength="1000" placeholder="Escribe a ${primero(L)}">${esc(borrador)}</textarea></label><button class="btn btn--pri" type="button" id="enviar"${cfg.sinRed || !borrador.trim() ? ' disabled' : ''}>Enviar</button></div>`;
}
function pintarLead() {
  const quedan = stockDe(L);
  pantalla.innerHTML = `${estado('10:20')}<header class="cab">${volver('lista', 'Volver a Mis leads')}${sello(L.canal)}<div><h1>${L.n}</h1><span>${CANALES[L.canal][0]}</span></div><button class="btn btn--sec" type="button" data-abre="datos">Datos</button></header>
    ${tarjeta(L, L.sep || L.fin ? '' : `${quedan === 1 ? 'Queda 1' : `Quedan ${quedan}`} en ${SUCURSALES[L.suc]}`)}
    ${L.sep ? `<div class="sep"><i></i><span>Falta pagar<b data-saldo>${soles(L.v.pub - adelanto(L))}</b></span><span>Recoge hasta<b>${L.sep.hasta}, 23:59</b></span></div>` : L.espera ? `<div class="porque">${interes(L)}<p>${L.porque}</p></div>` : ''}
    <section class="charla" id="charla" tabindex="0" aria-label="Mensajes" aria-live="polite"></section>
    <section class="turno${L.espera ? ' turno--ya' : ''}" id="turno" aria-label="Tu respuesta">${turno()}</section><div class="scrim" id="dlg" hidden></div>`;
  if (ini) {                                                // al abrir, los últimos mensajes que entran completos
    ini = MS.length;
    do pintarCharla(--ini); while (ini && $('#charla').scrollHeight <= $('#charla').clientHeight);
    if ($('#charla').scrollHeight > $('#charla').clientHeight && ini < MS.length - 1) ini += 1;
  }
  pintarCharla(ini);
}
function pintarCharla(i) {
  const fecha = i && MS[0][0] === 'e' ? burbuja(MS[0]) : '';
  $('#charla').innerHTML = `${i ? '<button class="link" type="button" id="todo">Ver toda la conversación</button>' : ''}${fecha}${MS.slice(i).map(([q, t, ...m], k, xs) => burbuja([q, entero(t), ...m], xs[k + 1])).join('')}`;
  $('#charla').scrollTop = 1e6;
}
const DIALOGOS = {
  datos() {
    const atiendo = L.est === 'EN_ATENCION', abierto = !L.fin && !L.sep && !CON_BOT.includes(L.est);
    mostrarDialogo(caja(L.n, `<p class="tel">${L.tel}</p>${datos([['cuando', 'Para cuándo', L.cuando], ['paga', 'Paga con', L.paga], ['pres', 'Presupuesto', L.pres.replace('Hasta ', '')], L.sep ? ['separo', 'Código', L.sep.cod] : ['tienda', 'Tienda', SUCURSALES[L.suc]]])}
      <div class="dialog__acts">${atiendo ? '<button class="btn btn--sec" type="button" data-abre="devolver">Devolver al bot</button>' : ''}${abierto ? '<button class="btn btn--sec" type="button" data-abre="cerrar">No compró</button>' : ''}<button class="btn btn--sut" type="button" data-cerrar>Cerrar</button></div>`));
  },
  devolver() { mostrarDialogo(caja('¿Devolver al bot?', `<p>El bot volverá a responderle a ${primero(L)}.</p>${actos('Devolver al bot')}`), () => { suceso(`${YO} devolvió la conversación al bot`); L.est = 'EN_CONVERSACION'; L.vend = ''; pintarLead(); }); },
  cerrar() {
    mostrarDialogo(caja(`¿Por qué no compró ${primero(L)}?`, `${opciones('mot', MOTIVOS.map((m) => [m, m]))}<label class="campo" id="otro" hidden><span class="campo__label">Cuéntanos cuál</span><input type="text" maxlength="300" id="otro-t"></label>${actos('Cerrar lead')}`),
      () => { const m = elegido('mot'); L.est = 'PERDIDO'; L.espera = null; L.fin = ['08/03', m === 'Otro motivo' ? esc($('#otro-t').value.trim()) : m]; suceso(`${YO} cerró el lead`); pintarLead(); });
    const listo = () => { const m = elegido('mot'); $('#otro').hidden = m !== 'Otro motivo'; $('#dlg [data-ok]').disabled = !m || (m === 'Otro motivo' && !$('#otro-t').value.trim()); };
    $('#dlg .dialog').addEventListener('input', listo); listo();
  },
};

// ---------- ¿Viene de un lead? (RF-MKT-12, RN-34): la venta de ejemplo es un monitor ----------
const VENTA = LEAD.julia;                                   // mismo producto y precio que pidió Julia
let quien = cfg.pane === 'cobro' ? cfg.id : null;
function pintarCobro() {
  const igual = (l) => l.p.id === VENTA.p.id, orden = (a, b) => igual(b) - igual(a) || !!a.fuera - !!b.fuera;
  const xs = mios().filter((l) => !l.sep).sort(orden);
  pantalla.innerHTML = `${estado('10:20')}<header class="cab">${volver('lista', 'Volver')}<div><h1>Cobrar</h1></div></header>${tarjeta(VENTA, '')}
    <main class="cob"><h2>¿Viene de un lead?</h2><p>Elige al cliente que te escribió.</p><div role="radiogroup" aria-label="Cliente">${xs.map((l) => `<button class="fil" type="button" role="radio" aria-checked="${l.id === quien}" data-quien="${l.id}">${icoLead(l, 'ico--m')}<div><b>${l.n}</b><span class="sub">${igual(l) ? 'Pidió este producto' : l.p.n}</span></div><span class="pun"></span></button>`).join('')}</div>
    <div class="cob__pie">${quien ? `<button class="btn btn--pri" type="button" id="vincular">Sí, es ${primero(LEAD[quien])}</button>` : ''}<button class="btn btn--sec" type="button" id="sin-lead">No viene de un lead</button></div></main>`;
}
function dibujoVenta(l) {                                   // de dónde vino la venta: canal, cliente y producto en la misma pista
  const caja = (x, color, t) => `<rect x="${x}" y="66" width="108" height="108" rx="6" fill="var(--${color})"/><g transform="translate(${x + 18} 84) scale(1.5)" class="trazo">${t}</g>`;
  const color = { cel: 'mascara', comp: 'placa-petroleo', acc: 'placa-cobre', aud: 'placa-violeta' }[raizDe(VENTA.p.cat)];
  return `<svg class="dib" viewBox="0 0 412 240" aria-hidden="true"><path class="viva" d="M${l ? 0 : 206} 120H412"/>${l ? `${caja(20, `canal-${l.canal}`, CANALES[l.canal][1])}<circle cx="206" cy="120" r="50" fill="var(--cobalto)"/><text x="206" y="135" text-anchor="middle" class="ini">${iniciales(l.n)}</text>` : ''}
    ${caja(l ? 284 : 152, color, TRAZOS[VENTA.p.cat])}<circle cx="${l ? 384 : 252}" cy="170" r="20" fill="var(--papel)" stroke="var(--mascara)" stroke-width="4"/><path d="M${l ? 375 : 243} 170L${l ? 382 : 250} 177L${l ? 394 : 262} 163" fill="none" stroke="var(--mascara)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function pintarListo(l) {
  pantalla.innerHTML = `${estado('10:24')}<main class="cob cob--listo">${dibujoVenta(l)}<h1>Venta lista</h1><p>${l ? `${primero(l)} ya figura como «${ESTADOS.GANADO}».` : 'La boleta ya salió.'}</p>
    <dl class="kv"><div><dt>Total</dt><dd>${soles(VENTA.v.pub)}</dd></div><div><dt>Boleta</dt><dd>B001-00013094</dd></div></dl><div class="cob__pie"><a class="btn btn--pri" href="?vista=lista">Volver a Mis leads</a></div></main>`;
}

// ---------- Eventos ----------
document.addEventListener('click', (e) => {
  const b = (s) => e.target.closest(s);
  if (b('[data-abre]')) DIALOGOS[b('[data-abre]').dataset.abre]();
  else if (b('#todo')) { ini = 0; pintarCharla(0); $('#charla').scrollTop = 0; }
  else if (b('#tomar')) { L.espera = null; if (!L.sep) L.est = 'EN_ATENCION'; suceso(`${YO} tomó la conversación`); pintarLead(); if ($('#texto')) $('#texto').focus(); }
  else if (b('[data-plantilla]')) { plantilla = Number(b('[data-plantilla]').dataset.plantilla); pintarLead(); }
  else if (b('#enviar')) { MS.push(['v', L.fuera ? PLANTILLAS[plantilla][1](L) : borrador.trim(), hora(AHORA)]); borrador = ''; pintarLead(); }
  else if (b('[data-quien]')) { quien = b('[data-quien]').dataset.quien; pintarCobro(); }
  else if (b('#vincular')) { const l = LEAD[quien]; l.est = 'GANADO'; l.espera = null; l.fin = ['08/03', 'Boleta B001-00013094']; pintarListo(l); }
  else if (b('#sin-lead')) pintarListo(null);
});
document.addEventListener('input', (e) => { if (e.target.id === 'texto') { borrador = e.target.value; $('#enviar').disabled = cfg.sinRed || !borrador.trim(); } });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#dlg')) $('#dlg').hidden = true; });

// ---------- Inicio ----------
if (cfg.alDia) { LEAD.rosa.espera = null; LEAD.luis.vend = 'Andrea Quispe'; }
if (cfg.perdio) LEAD[cfg.perdio].vend = 'Andrea Quispe';
({ aviso: pintarAviso, lista: pintarLista, lead: pintarLead, cobro: pintarCobro, listo: () => pintarListo(LEAD[cfg.id]) })[cfg.pane]();
if (cfg.dlg) DIALOGOS[cfg.dlg]();
