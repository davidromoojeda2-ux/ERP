// Comportamiento de pos-venta.html. Usa admin.js, catalogo-datos.js, catalogo-dibujos.js, leads-datos.js y leads-piezas.js.
// Montos en céntimos. Hoy = lunes 08/03/2027, 10:20, caja 2 de Centro.
const VISTAS = {
  'inicio': { titulo: 'Empezar una venta' },
  'categoria': { sub: 'lista', cat: 'acc', titulo: 'Elegir sin escanear' },
  'buscar': { sub: 'lista', q: 'cargador', titulo: 'Buscar' },
  'sin-resultados': { sub: 'lista', q: 'cargador 65 w', titulo: 'No hay resultados' },
  'pide-imei': { sub: 'imei', pide: 'ip15', titulo: 'Escanear el IMEI' },
  'imei-otra-tienda': { sub: 'imei', pide: 'ip15', mal: true, titulo: 'Equipo de otra tienda' },
  'producto': { lleva: ['ip15'], titulo: 'Equipo agregado' },
  'producto-cantidad': { lleva: ['ip15', 'magsafe'], titulo: 'Accesorio agregado' },
  'descuento': { lleva: ['ip15', 'magsafe'], foco: 0, sub: 'descuento', titulo: 'Dar descuento' },
  'descuento-supervisor': { lleva: ['ip15', 'magsafe'], foco: 0, sub: 'supervisor', pct: 10, titulo: 'Descuento con supervisor' },
  'descuento-listo': { lleva: ['ip15', 'magsafe'], foco: 0, pct: 10, aprobo: 'Patricia León', titulo: 'Descuento aprobado' },
  'voz': { lleva: ['ip15', 'magsafe', 'cable*2'], voz: 'agrega dos cables', titulo: 'Agregar hablando' },
  'voz-opciones': { lleva: ['ip15', 'magsafe'], sub: 'lista', q: 'cargador', voz: 'agrega un cargador', titulo: 'Hablando, varias opciones' },
  'voz-no-entendio': { lleva: ['ip15'], voz: '', titulo: 'Hablando, no entendió' },
  'reserva-vencida': { lleva: ['magsafe'], solto: 'ip15', titulo: 'Pasaron 15 minutos' },
  'borrar-venta': { lleva: ['ip15', 'magsafe'], dlg: 'borrar', titulo: 'Borrar la venta' },
  'cliente': { lleva: ['ip15', 'magsafe'], paso: 'cliente', titulo: 'Leer el DNI' },
  'cliente-nuevo': { lleva: ['ip15', 'magsafe'], paso: 'cliente', sub: 'nuevo', doc: '70214583', titulo: 'Cliente nuevo' },
  'cliente-sin-dni': { lleva: ['ip15', 'magsafe'], paso: 'cliente', sub: 'ce', titulo: 'Cliente sin DNI' },
  'factura': { lleva: ['ip15', 'magsafe'], paso: 'cliente', comp: 'Factura', doc: '209990', titulo: 'Factura' },
  'factura-ruc-mal': { lleva: ['ip15', 'magsafe'], paso: 'cliente', comp: 'Factura', doc: '20999000128', titulo: 'RUC mal escrito' },
  'factura-nueva': { lleva: ['ip15', 'magsafe'], paso: 'cliente', comp: 'Factura', sub: 'nuevo', doc: '20999000348', titulo: 'Empresa nueva' },
  'pago': { lleva: ['ip15', 'magsafe'], cli: 'maria', paso: 'pago', titulo: 'Elegir cómo paga' },
  'pago-efectivo': { lleva: ['ip15', 'magsafe'], cli: 'maria', paso: 'pago', sub: 'efe', titulo: 'Efectivo' },
  'pago-tarjeta': { lleva: ['ip15', 'magsafe'], cli: 'maria', paso: 'pago', sub: 'tar', titulo: 'Tarjeta' },
  'pago-no-paso': { lleva: ['ip15', 'magsafe'], cli: 'maria', paso: 'pago', aviso: 'La tarjeta no pasó. Elige otra forma de pago.', titulo: 'La tarjeta no pasó' },
  'pago-yape': { lleva: ['ip15', 'magsafe'], cli: 'maria', paso: 'pago', sub: 'qr', titulo: 'Yape o Plin' },
  'pago-transferencia': { lleva: ['ip15', 'magsafe'], cli: 'maria', paso: 'pago', sub: 'tra', titulo: 'Transferencia' },
  'pago-dos-medios': { lleva: ['ip15', 'magsafe'], cli: 'maria', paso: 'pago', pagos: [['efe', 100000]], titulo: 'Dos formas de pago' },
  'pago-ya-cobrado': { lleva: ['ip15', 'magsafe'], cli: 'maria', paso: 'vendedor', pagos: [['tar', 368800]], dlg: 'cobrado', titulo: 'Cambiar una venta pagada' },
  'vendedor': { lleva: ['ip15', 'magsafe'], cli: 'maria', paso: 'vendedor', pagos: [['efe', 370000]], titulo: '¿Quién vendió?' },
  'vendedor-pin': { lleva: ['ip15', 'magsafe'], cli: 'maria', paso: 'vendedor', pagos: [['efe', 370000]], sub: 'pin', quien: 'dramos', doc: '1234', titulo: 'PIN del vendedor' },
  'vendedor-pin-mal': { lleva: ['ip15', 'magsafe'], cli: 'maria', paso: 'vendedor', pagos: [['efe', 370000]], sub: 'pin', quien: 'dramos', fallos: 1, titulo: 'PIN incorrecto' },
  'vendedor-bloqueado': { lleva: ['ip15', 'magsafe'], cli: 'maria', paso: 'vendedor', pagos: [['efe', 370000]], sub: 'pin', quien: 'mhuaman', titulo: 'Vendedor bloqueado' },
  'vendedor-desbloquear': { lleva: ['ip15', 'magsafe'], cli: 'maria', paso: 'vendedor', pagos: [['efe', 370000]], sub: 'soltar', quien: 'mhuaman', titulo: 'Desbloquear a un vendedor' },
  'vendedor-listo': { lleva: ['ip15', 'magsafe'], cli: 'maria', paso: 'vendedor', pagos: [['efe', 370000]], vend: ['dramos'], titulo: 'Vendedor confirmado' },
  'vendedor-dos': { lleva: ['ip15', 'magsafe'], cli: 'maria', paso: 'vendedor', pagos: [['efe', 370000]], vend: ['dramos', 'aquispe'], titulo: 'Vendieron dos' },
  'vendedor-cambio-venta': { lleva: ['ip15', 'magsafe', 'mica'], cli: 'maria', paso: 'vendedor', pagos: [['efe', 372300]], sub: 'pin', quien: 'dramos', cambio: true, titulo: 'Cambió la venta' },
  'vendedor-lead': { lleva: ['lg24'], paso: 'vendedor', pagos: [['efe', 55000]], vend: ['dramos'], sub: 'lead', titulo: '¿Viene de un lead?' },
  'listo': { lleva: ['ip15', 'magsafe'], cli: 'maria', paso: 'listo', pagos: [['efe', 370000]], vend: ['dramos'], titulo: 'Venta lista con vuelto' },
  'listo-tarjeta': { lleva: ['ip15', 'magsafe'], cli: 'maria', paso: 'listo', pagos: [['tar', 368800]], vend: ['dramos', 'aquispe'], titulo: 'Venta lista sin vuelto' },
  'listo-enviar': { lleva: ['ip15', 'magsafe'], cli: 'maria', paso: 'listo', pagos: [['efe', 370000]], vend: ['dramos'], dlg: 'enviar', titulo: 'Enviar por WhatsApp' },
  'listo-sin-papel': { lleva: ['ip15', 'magsafe'], cli: 'maria', paso: 'listo', pagos: [['tar', 368800]], vend: ['dramos'], papel: true, titulo: 'Impresora sin papel' },
  'listo-sunat': { lleva: ['ip15', 'magsafe'], cli: 'maria', paso: 'listo', pagos: [['tar', 368800]], vend: ['dramos'], sunat: true, titulo: 'SUNAT no responde' },
};
const cfg = abrirVista(VISTAS, 'inicio');
const pantalla = $('.screen');

// ---------- Datos de la caja ----------
const CEN = 0, TOPE = 70000;                                // hasta S/ 700.00 la boleta va sin nombre
const IMEIS = { ip15: ['356938 07 423441 1', '356938 07 423588 9', '356938 07 423612 7'], lg24: ['403NTLE2K817', '403NTLE2K902'], go4: ['GG0817-CK0044213', 'GG0817-CK0044390'] };
const CLIENTES = { maria: { n: 'María Huamán Rojas', t: 'DNI', doc: '45871236', tel: '987 410 236' }, andes: { n: 'Estudio Andes S.A.C.', t: 'RUC', doc: '20999000127', dir: 'Jr. Carabaya 450, Lima' } };
const MEDIOS = {
  efe: ['Efectivo', 'mascara', '<rect x="5" y="13" width="38" height="22" rx="2"/><circle cx="24" cy="24" r="6"/><path d="M11 24H11.1M37 24H37.1" stroke-width="5"/>'],
  tar: ['Tarjeta', 'cobalto', '<rect x="5" y="11" width="38" height="27" rx="4"/><path d="M5 20H43M11 30H21"/>'],
  qr: ['Yape o Plin', 'placa-violeta', '<rect x="13" y="4" width="22" height="40" rx="4"/><path d="M18 13H22V17H18ZM26 13H30V17H26ZM18 21H22V25H18ZM26 23H30M18 31H30"/>'],
  tra: ['Transferencia', 'placa-petroleo', '<path d="M6 18L24 7L42 18V21H6ZM10 41H38M13 21V35M24 21V35M35 21V35M8 35H40"/>'],
};
const PASOS = {
  productos: ['Productos', '<path d="M9 16H39L36 41H12Z"/><path d="M17 16A7 7 0 0 1 31 16"/>'],
  cliente: ['Cliente', '<circle cx="24" cy="15" r="8"/><path d="M8 42C8 31 15 27 24 27S40 31 40 42"/>'],
  pago: ['Pago', MEDIOS.efe[2]],
  vendedor: ['Vendedor', '<rect x="11" y="13" width="26" height="30" rx="3"/><path d="M24 4V13"/><circle cx="24" cy="24" r="4.5"/><path d="M17 37C17 32 31 32 31 37"/>'],
};
const ORDEN = Object.keys(PASOS);
const JUNTO = { ip15: ['magsafe', 'mica', 'nano'], lg24: ['cable', 'x33', 'go4'], magsafe: ['mica', 'cable', 'nano'], otros: ['cable', 'x33', 'mica'] };
const VENDEN = ['dramos', 'aquispe', 'ktorres', 'lvargas', 'mhuaman'].map((u) => USUARIOS.find((x) => x.u === u));
const JEFES = [['Patricia León', 'Jefa de tienda', PERFIL.jefe.lim[0]], ['Raúl Benavides', 'Gerente', PERFIL.gerente.lim[0]]];
const MIO = PERFIL.cajero.lim[0], MAXIMO = PERFIL.gerente.lim[0];
const prod = (id) => PRODUCTOS.find((p) => p.id === id);
const nombre = (n) => n.split(' ')[0];
const quienEs = (u) => VENDEN.find((x) => x.u === u);
const nbsp = (t) => t.replace(/ /g, '\u00a0');
const S = (c) => nbsp(soles(c));

// ---------- Estado de la venta ----------
let V;
const nueva = () => ({ paso: 'productos', sub: '', foco: 0, items: [], cli: null, comp: 'Boleta', pagos: [], redondeo: 0, vend: [], parte: 50, teclas: '', quien: '', fallos: 0, aviso: '', jefe: 0 });
const item = (id, k = 0, q = 1) => { const p = prod(id); return { p, v: p.v[k], q, pct: 0, serie: p.serie === 'no' ? '' : (IMEIS[id] || ['S/N 8F2204417'])[V.items.filter((x) => x.p.id === id).length] }; };
const neto = (i) => i.v.pub * i.q - Math.round(i.v.pub * i.q * i.pct / 100);
const total = () => V.items.reduce((s, i) => s + neto(i), 0);
const recibido = () => V.pagos.reduce((s, [, m]) => s + m, 0);
const falta = () => Math.max(0, total() - recibido() - V.redondeo);
const vuelto = () => Math.max(0, recibido() + V.redondeo - total());
const enEfectivo = () => Math.floor(falta() / 10) * 10;         // las monedas de 1 y 5 céntimos ya no circulan: se redondea a favor del cliente (RNF-18)
const sinPagos = () => { V.pagos = []; V.redondeo = 0; };
const exigeNombre = () => V.comp === 'Factura' || total() > TOPE;
const yaEntro = () => V.pagos.filter(([m]) => m !== 'efe');    // tarjeta, billetera o transferencia: no se deshace solo
const cambioVenta = () => { if (V.vend.length) V.cambio = true; V.vend = []; sinPagos(); };
function ir(paso, sub = '', mas = {}) { Object.assign(V, { paso, sub, teclas: '', aviso: '', voz: undefined, solto: '', ...mas }); pintar(); }
function agregar(id, k = 0, q = 1) {
  const ya = V.items.findIndex((i) => i.p.id === id && i.v === i.p.v[k] && i.p.serie === 'no');
  if (ya >= 0) V.items[ya].q += q; else V.items.push(item(id, k, q));
  cambioVenta(); ir('productos', '', { foco: ya >= 0 ? ya : V.items.length - 1 });
}
const elegir = (id, k = 0) => prod(id).serie === 'no' ? agregar(id, k) : ir('productos', 'imei', { pide: id, k });
function cobrar() { if (exigeNombre() && !V.cli) ir('cliente'); else ir(falta() ? 'pago' : 'vendedor'); }
function pagar(m, monto) { if (m === 'efe' && monto >= enEfectivo()) V.redondeo = falta() % 10; V.pagos.push([m, monto]); ir(falta() ? 'pago' : 'vendedor'); }

V = nueva();
(cfg.lleva || []).forEach((t) => { const [id, q] = t.split('*'); V.items.push(item(id, 0, Number(q) || 1)); });
Object.assign(V, { foco: cfg.foco ?? Math.max(0, V.items.length - 1), paso: cfg.paso || 'productos', sub: cfg.sub || '', cli: CLIENTES[cfg.cli] || null, comp: cfg.comp || 'Boleta', pagos: cfg.pagos || [], vend: cfg.vend || [], quien: cfg.quien || '', fallos: cfg.fallos || 0, aviso: cfg.aviso || '', pide: cfg.pide, k: 0, mal: cfg.mal, cat: cfg.cat, q: cfg.q || '', voz: cfg.voz, solto: cfg.solto, pctPide: cfg.pct, cambio: cfg.cambio, teclas: cfg.doc || '', papel: cfg.papel, sunat: cfg.sunat });
if (cfg.aprobo) Object.assign(V.items[0], { pct: cfg.pct, aprobo: cfg.aprobo });

// ---------- Piezas ----------
const boton = (t, acc, clase = 'btn--sec', extra = '') => `<button class="btn ${clase}" type="button" data-acc="${acc}" ${extra}>${t}</button>`;
const CHECK = '<path d="M11 25L20 34L38 14" stroke-width="5"/>';
const LECTOR = '<path d="M5 14V6H13M35 6H43V14M43 34V42H35M13 42H5V34M14 15V33M21 15V33M27 15V33M34 15V33"/>';
const MICRO = '<rect x="17" y="5" width="14" height="24" rx="7"/><path d="M9 22A15 15 0 0 0 39 22M24 37V44"/>';
const aviso = (t, clase = 'ate') => t ? `<div class="banner banner--${clase} avisa" role="status"><p>${t}</p></div>` : '';
// El teclado sale siempre en el mismo lugar: DNI, RUC, efectivo, descuento y PIN
const teclado = (listo = '') => `<div class="tecl" role="group" aria-label="Teclado">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-tecla="${n}">${n}</button>`).join('')}<span>${listo}</span><button type="button" data-tecla="0">0</button><button type="button" data-tecla="b" aria-label="Borrar">${trazo('<path d="M17 11H43V37H17L5 24Z"/><path d="M24 18L35 30M35 18L24 30"/>')}</button></div>`;
const casillas = (n, t, grupo = 0) => `<div class="casi casi--${n}" aria-label="Número">${Array.from({ length: n }, (_, i) => `<i class="${i === t.length ? 'ahora' : ''}${grupo && i === grupo - 1 ? ' corte' : ''}">${t[i] || ''}</i>`).join('')}</div>`;
const puntos = (n, mal) => `<div class="ptos${mal ? ' ptos--mal' : ''}" role="img" aria-label="${plural(n, 'número escrito', 'números escritos')}">${Array.from({ length: 6 }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</div>`;
const rostro = (n, clase = '') => `<span class="rost ${clase}" aria-hidden="true">${iniciales(n)}</span>`;

// Lector apuntando a la etiqueta de la caja. El haz amarillo marca qué código hay que leer
function dibujoLector(cat, pideSerie) {
  const color = cat ? { cel: 'mascara', comp: 'placa-petroleo', acc: 'placa-cobre', aud: 'placa-violeta' }[raizDe(cat)] : 'mascara';
  const codigo = (x, y, w, h, n) => Array.from({ length: n }, (_, i) => `<rect x="${x + i * w / n}" y="${y}" width="${[3, 6, 3, 8, 4][i % 5]}" height="${h}" fill="var(--tinta)"/>`).join('');
  const y = pideSerie ? 196 : 118;
  return `<svg class="lect" viewBox="0 0 832 320" aria-hidden="true"><path d="M284 148L520 ${y - 26}V${y + 26}L284 164Z" fill="var(--etiqueta)" opacity=".45"/>
    <g transform="translate(96 74)"><path d="M32 18H164Q188 18 188 42V94Q188 118 164 118H116L140 220H74L48 112Q8 100 8 62Q8 18 32 18Z" fill="var(--papel)" stroke="var(--tinta)" stroke-width="5" stroke-linejoin="round"/><path d="M164 34V102" stroke="var(--etiqueta)" stroke-width="12" stroke-linecap="round"/><path d="M96 122Q116 140 112 160" fill="none" stroke="var(--tinta)" stroke-width="5" stroke-linecap="round"/></g>
    <rect x="448" y="20" width="304" height="280" rx="6" fill="var(--${color})"/><rect x="500" y="66" width="212" height="188" rx="2" fill="var(--papel)"/>
    ${pideSerie ? `${codigo(520, 86, 172, 34, 26)}<text x="520" y="160" class="lect__t">${pideSerie}</text>${codigo(520, 172, 172, 48, 26)}` : `<g transform="translate(580 196) scale(1.1)" fill="none" stroke="var(--tinta)" stroke-width="3">${TRAZOS.cel}</g>${codigo(520, 88, 172, 62, 26)}`}
    <path d="M508 ${y}H704" stroke="var(--etiqueta)" stroke-width="7"/></svg>`;
}
const dibujoTerminal = (t) => `<svg class="apar" viewBox="0 0 300 360" aria-hidden="true"><rect x="50" y="10" width="200" height="340" rx="22" fill="var(--papel)" stroke="var(--tinta)" stroke-width="5"/><rect x="74" y="36" width="152" height="84" rx="4" fill="var(--cobalto)"/><text x="150" y="88" text-anchor="middle" class="apar__t">${t}</text>${[0, 1, 2, 3].map((f) => [0, 1, 2].map((c) => `<rect x="${80 + c * 50}" y="${142 + f * 40}" width="40" height="28" rx="5" fill="var(--${f === 3 ? ['falla', 'etiqueta', 'canal-wsp'][c] : 'anulada'})"/>`).join('')).join('')}<path d="M96 318H204" stroke="var(--tinta)" stroke-width="6" stroke-linecap="round"/></svg>`;
// QR de muestra: no lleva a ningún lado
const dibujoQr = () => { const n = 21, ojo = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#FFFFFF"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`, en = (x, y) => (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
  return `<svg class="qr" viewBox="-2 -2 25 25" role="img" aria-label="QR de la tienda">${ojo(0, 0)}${ojo(14, 0)}${ojo(0, 14)}${Array.from({ length: n * n }, (_, i) => [i % n, Math.floor(i / n)]).filter(([x, y]) => !en(x, y) && (x * 7 + y * 11 + x * y) % 5 < 2).map(([x, y]) => `<rect x="${x}" y="${y}" width="1" height="1"/>`).join('')}</svg>`; };
const dibujoDni = () => `<svg class="cam__d" viewBox="0 0 420 270" aria-hidden="true"><rect x="40" y="35" width="340" height="200" rx="14" fill="var(--papel)" stroke="var(--tinta)" stroke-width="5"/><path d="M40 78H380" stroke="var(--cobalto)" stroke-width="16"/><rect x="64" y="104" width="76" height="98" rx="4" fill="var(--cobalto-suave)"/><circle cx="102" cy="138" r="17" fill="var(--cobalto)"/><path d="M74 202C74 172 130 172 130 202Z" fill="var(--cobalto)"/><path d="M166 116H330M166 142H290M166 168H310" stroke="var(--borde)" stroke-width="12" stroke-linecap="round"/><path d="M166 198H350" stroke="var(--tinta)" stroke-width="14" stroke-dasharray="3 4 7 3"/><path d="M8 60V8H60M360 8H412V60M412 210V262H360M60 262H8V210" fill="none" stroke="var(--etiqueta)" stroke-width="10"/></svg>`;

// ---------- Cabecera: la pista lleva la corriente hasta la parte en que va la venta ----------
function cabecera() {
  const va = V.paso === 'listo' ? 4 : ORDEN.indexOf(V.paso);
  const hecho = (p, i) => V.paso === 'listo' || i < va || p === 'cliente' && V.cli;
  const dice = { productos: V.items.length ? plural(V.items.reduce((s, i) => s + i.q, 0), 'producto', 'productos') : 'Productos', cliente: V.cli ? (V.cli.t === 'RUC' ? 'Factura' : nombre(V.cli.n)) : va > 1 ? 'Sin nombre' : 'Cliente', pago: va > 2 ? 'Pagado' : 'Pago', vendedor: V.vend.length ? lista(V.vend.map((u) => nombre(quienEs(u).n))) : 'Vendedor' };
  return `<header class="cabe"><div class="cabe__q"><b>Caja 2</b><span>Lucía Vargas</span></div><ol class="via" aria-label="Partes de la venta">${ORDEN.map((p, i) => {
    const on = i === va, ok = !on && hecho(p, i);
    return `<li class="${on ? 'ahora' : ok ? 'hecho' : ''}${i <= va ? ' viva' : ''}"><button type="button" data-paso="${p}"${on ? ' aria-current="step"' : ''}${V.paso === 'listo' || !V.items.length || (i > va && !(p === 'cliente' && V.paso === 'productos' && !V.sub)) ? ' disabled' : ''}><i>${trazo(ok ? CHECK : PASOS[p][1])}</i>${dice[p]}</button></li>`;
  }).join('')}</ol><div class="cabe__f">${V.items.length && V.paso !== 'listo' ? '<button class="link" type="button" data-acc="borrar">Borrar venta</button>' : ''}</div></header>`;
}

// ---------- Boleta: lo que se va a imprimir ----------
function boleta() {
  const t = total(), listo = V.paso === 'listo', vacia = !V.items.length;
  const filas = V.items.map((i, n) => `<button class="fila-b${V.paso === 'productos' && !V.sub && n === V.foco ? ' fila-b--on' : ''}" type="button" data-foco="${n}"${listo ? ' disabled' : ''}>${ico(i.p.cat, 'ico--s')}<span><b>${nombreV(i.p, i.v)}</b>${i.serie ? `<small>${i.p.serie === 'serie' ? 'Serie' : 'IMEI'} ${nbsp(i.serie)}</small>` : i.q > 1 ? `<small>${i.q} a ${S(i.v.pub)}</small>` : ''}${i.pct ? `<small class="menos">${i.pct} % menos</small>` : ''}</span><em data-linea>${cifra(neto(i))}</em></button>`).join('');
  const pagos = V.pagos.map(([m, c]) => `<div><span>${MEDIOS[m][0]}</span><span>${cifra(c)}</span></div>`).join('') + (V.redondeo ? `<div><span>Redondeo</span><span>${cifra(V.redondeo)}</span></div>` : '') + (vuelto() ? `<div class="vto"><span>Vuelto</span><span>${cifra(vuelto())}</span></div>` : '');
  const quien = V.cli ? `${V.cli.n}<small>${V.cli.t} ${V.cli.doc}</small>` : vacia ? '' : exigeNombre() ? 'Falta el cliente' : 'Sin nombre';
  return `<div class="bol${listo ? ' bol--fin' : ''}"><div class="bol__h"><b>${V.comp}</b>${listo ? `<span>${V.comp === 'Factura' ? 'F001-00002218' : 'B001-00013095'}</span>` : ''}</div>${quien ? `<div class="bol__c">${quien}</div>` : ''}
    <div class="bol__l">${vacia ? '<p class="bol__v">Aquí verás lo que lleva el cliente.</p>' : filas}</div>${pagos ? `<div class="bol__p">${pagos}</div>` : ''}
    <div class="bol__t"><span>Total<small>IGV <i data-igv>${cifra(t - Math.round(t / 1.18))}</i></small></span><b data-total>${S(t)}</b></div></div>`;
}

// ---------- Botón que sigue: siempre en el mismo lugar ----------
function sigue() {
  const t = total(), b = (txt, acc, on = true) => `<button class="btn btn--pri sigue" type="button" data-acc="${acc}"${on ? '' : ' disabled'}>${txt}</button>`;
  if (V.paso === 'listo') return b('Nueva venta', 'nueva');
  if (V.paso === 'vendedor') return b('Confirmar venta', 'confirmar', V.vend.length > 0 && !V.sub);
  if (V.paso === 'cliente') return V.sub ? b('Seguir', 'guardar-cliente', false) : exigeNombre() ? b('Seguir', 'cobrar', !!V.cli) : b('Seguir sin nombre', 'sin-nombre');
  if (V.paso === 'pago') return V.sub === 'efe' ? b(Number(V.teclas) ? `Recibir ${S(Number(V.teclas) * 100)}` : 'Recibir', 'recibir', Number(V.teclas) > 0) : V.sub === 'parte' ? b('Seguir', 'parte-ok', Number(V.teclas) > 0 && Number(V.teclas) * 100 < falta()) : V.sub ? b(V.sub === 'tar' ? 'Ya pasó' : 'Ya llegó el pago', 'entro') : b('Seguir', '', false);
  return b(`Cobrar ${S(t)}`, 'cobrar', t > 0 && !['imei', 'descuento', 'supervisor'].includes(V.sub));
}

// ---------- Productos ----------
const quedan = (n) => n === 1 ? 'Queda 1' : n ? `Quedan ${n}` : 'No queda';
const enOtras = (v) => { const xs = [[1, 'Miraflores'], [2, 'San Isidro']].filter(([k]) => v.st[k]).map(([k, t]) => `${v.st[k]} en ${t}`); return xs.length ? `Hay ${lista(xs)}` : 'No queda en ninguna tienda'; };
const ficha = (p, v, corta) => { const n = v.st[CEN]; return `<button class="opc" type="button" data-elige="${p.id}" data-k="${p.v.indexOf(v)}"${n ? '' : ' disabled'}>${ico(p.cat, 'ico--l')}<span><b>${nombreV(p, v)}</b>${corta ? '' : `<small>${n ? quedan(n) : enOtras(v)}</small>`}</span><em>${S(v.pub)}</em></button>`; };
const buscador = () => `<div class="busca">${trazo(LECTOR)}<label><span class="sr">Buscar producto</span><input type="text" id="q" value="${esc(V.sub === 'lista' && V.voz === undefined ? V.q : '')}" placeholder="Escanea o escribe un producto" autocomplete="off"></label><button type="button" data-acc="hablar" aria-label="Mantén presionado para hablar">${trazo(MICRO)}</button></div>`;
const oido = () => V.voz === undefined ? '' : V.voz ? `<div class="oido" role="status">${trazo(MICRO)}<p>«${V.voz[0].toUpperCase()}${V.voz.slice(1)}»</p>${V.sub === 'lista' ? '' : boton('Deshacer', 'deshacer')}</div>` : `<div class="oido" role="status">${trazo(MICRO)}<p>No te entendí. Mantén el botón y repite.</p></div>`;
const PANTALLAS = {
  productos() {
    const i = V.items[V.foco];
    if (!i) return `${buscador()}${oido()}<button class="lee" type="button" data-acc="lee" aria-label="Simular el lector">${dibujoLector()}</button><h1>Escanea el primer producto</h1><div class="cats">${['cel', 'comp', 'acc', 'aud'].map((c) => `<button class="ico--${c}" type="button" data-cat="${c}">${dibujo(c)}${CAT[c].n}</button>`).join('')}</div>`;
    const g = garantiaDe(i.p), ya = V.items.map((x) => x.p.id), junto = (JUNTO[i.p.id] || JUNTO.otros).filter((x) => !ya.includes(x)).slice(0, 3);
    return `${buscador()}${V.solto ? aviso(`Pasaron 15 minutos y se soltó el ${prod(V.solto).n}. Escanéalo otra vez.`) : ''}${oido()}<section class="uni" data-producto="${i.p.id}"><div class="uni__c ico--${raizDe(i.p.cat)}"><div><h1>${nombreV(i.p, i.v)}</h1><strong>${S(neto(i))}</strong><p>${i.pct ? `${i.pct} % menos${i.aprobo ? `, aprobó ${i.aprobo}` : ''}` : `Garantía de ${meses(g.tienda)}`}</p></div>${dibujo(i.p.cat)}</div>
      <div class="uni__a">${i.p.serie === 'no' ? `<div class="cant" role="group" aria-label="Cantidad"><button type="button" data-acc="menos" aria-label="Uno menos"${i.q < 2 ? ' disabled' : ''}>${trazo('<path d="M10 24H38"/>')}</button><b data-cant>${i.q}</b><button type="button" data-acc="mas" aria-label="Uno más"${i.q >= i.v.st[CEN] ? ' disabled' : ''}>${trazo('<path d="M10 24H38M24 10V38"/>')}</button></div>` : `<p class="uni__s">${i.p.serie === 'serie' ? 'Serie' : 'IMEI'}<b>${nbsp(i.serie)}</b></p>`}${boton(i.pct ? 'Cambiar descuento' : 'Descuento', 'descuento')}${boton('Quitar', 'quitar')}</div></section>
      ${junto.length && V.voz === undefined && !V.solto ? `<h2>Suelen llevarlo con</h2><div class="junto">${junto.map((x) => ficha(prod(x), prod(x).v[0], true)).join('')}</div>` : ''}`;
  },
  lista() {
    const q = norm(V.q).split(' ').filter(Boolean), todosP = PRODUCTOS.filter((p) => p.activo).flatMap((p) => p.v.filter((v) => v.pub).map((v) => [p, v]));
    const xs = todosP.filter(([p, v]) => V.q ? q.every((t) => norm(`${nombreV(p, v)} ${v.sku} ${v.ean}`).includes(t)) : raizDe(p.cat) === V.cat).sort((a, b) => !!b[1].st[CEN] - !!a[1].st[CEN]).slice(0, 10);
    return `${buscador()}${oido()}${xs.length ? `<div class="arriba"><h1>${V.voz ? '¿Cuál?' : V.q ? plural(xs.length, 'producto', 'productos') : CAT[V.cat].n}</h1>${boton('Volver', 'volver', 'btn--sut')}</div><div class="opcs">${xs.map(([p, v]) => ficha(p, v)).join('')}</div>`
      : `<div class="vacio">${trazo('<circle cx="20" cy="20" r="13"/><path d="M30 30L42 42"/>')}<h1>No hay «${esc(V.q)}»</h1><p>Prueba con la marca o escanea la caja.</p>${boton('Volver', 'volver')}</div>`}`;
  },
  imei() {
    const p = prod(V.pide), que = p.serie === 'serie' ? 'Serie' : 'IMEI', otro = (IMEIS[p.id] || ['0000'])[0];
    return `${buscador()}<button class="lee" type="button" data-acc="lee-imei" aria-label="Simular el lector">${dibujoLector(p.cat, que)}</button>${V.mal ? `<h1>Ese ${p.n} es de Miraflores</h1><p class="baja">Usa el de esta tienda: su ${que} termina en <b>${otro.replace(/ /g, '').slice(-4)}</b>.</p>` : `<h1>Ahora escanea ${que === 'IMEI' ? 'el IMEI' : 'la serie'}</h1><p class="baja">${nombreV(p, p.v[V.k])}. Está en la etiqueta de la caja.</p>`}<div class="fila-a">${boton('Cancelar', 'volver')}</div>`;
  },
  descuento() {
    const i = V.items[V.foco], pct = Number(V.teclas) || 0, mal = pct > MAXIMO;
    return `<h1>Descuento</h1><p class="baja">${nombreV(i.p, i.v)}, ${S(i.v.pub * i.q)}</p><div class="dosc"><div class="cuad">${[3, 5, 10, 15].map((n) => `<button type="button" data-pct="${n}"><b>${n} %</b>${S(i.v.pub * i.q - Math.round(i.v.pub * i.q * n / 100))}${n > MIO ? '<small>Con supervisor</small>' : ''}</button>`).join('')}</div>
      <div class="tecla-z"><div class="monto${mal ? ' monto--mal' : ''}"><span>${mal ? `Hasta ${MAXIMO} %` : 'Otro'}</span><b>${pct} %</b></div>${teclado()}</div></div><div class="fila-a">${boton('Volver', 'volver')}${i.pct ? boton('Quitar descuento', 'sin-pct') : ''}${pct && !mal ? boton(`Dar ${pct} %`, 'dar-pct', 'btn--pri') : ''}</div>`;
  },
  supervisor() {
    const i = V.items[V.foco], j = JEFES[V.jefe];
    return `<h1>${V.pctPide} % necesita un supervisor</h1><p class="baja">Lucía puede dar hasta ${MIO} %.</p><div class="dosc"><div class="gente gente--1">${JEFES.map(([n, r, l], k) => `<button type="button" data-jefe="${k}" class="${k === V.jefe ? 'ahora' : ''}"${V.pctPide > l ? ' disabled' : ''}>${rostro(n)}<span><b>${n}</b>${r}, hasta ${l} %</span></button>`).join('')}<p class="precio-n">${nombreV(i.p, i.v)}<b>${S(i.v.pub * i.q - Math.round(i.v.pub * i.q * V.pctPide / 100))}</b></p></div>
      <div class="tecla-z"><p class="pide${V.fallos ? ' pide--mal' : ''}">${V.fallos ? 'PIN incorrecto' : `${nombre(j[0])}, pon tu PIN`}</p>${puntos(V.teclas.length, V.fallos && !V.teclas)}${teclado()}</div></div><div class="fila-a">${boton('Cancelar', 'volver')}</div>`;
  },

  // ---------- Cliente ----------
  cliente() {
    const f = V.comp === 'Factura', n = f ? 11 : 8, mal = f && V.teclas.length === 11 && !rucValido(V.teclas);
    return `<div class="arriba"><h1>¿A nombre de quién?</h1><div class="cual" role="radiogroup" aria-label="Comprobante">${['Boleta', 'Factura'].map((c) => `<button type="button" role="radio" aria-checked="${c === V.comp}" data-comp="${c}">${c}</button>`).join('')}</div></div>
      <div class="dosc">${f ? `<div class="ruc">${trazo('<path d="M8 42V12L24 5L40 12V42Z"/><path d="M16 18H20M28 18H32M16 26H20M28 26H32M20 42V34H28V42"/>')}<p>Pide el RUC de la empresa</p></div>` : `<button class="cam" type="button" data-acc="lee-dni" aria-label="Simular la cámara">${dibujoDni()}<span>Acerca el DNI a la cámara</span></button>`}
      <div class="tecla-z"><p class="pide${mal ? ' pide--mal' : ''}"${mal ? ' role="alert"' : ''}>${mal ? 'Ese RUC está mal escrito' : f ? 'Escribe el RUC' : 'O escribe el DNI'}</p>${casillas(n, V.teclas, f ? 2 : 0)}${teclado()}</div></div>
      <div class="fila-a">${boton('Volver', 'a-productos')}${f ? '' : boton('No tiene DNI', 'sin-dni')}</div>`;
  },
  nuevo() {
    const f = V.comp === 'Factura';
    return `<h1>${f ? 'Empresa nueva' : 'Cliente nuevo'}</h1><p class="baja">${f ? 'RUC' : 'DNI'} ${V.teclas}</p><form class="datos-c">${campo(f ? 'Razón social' : 'Nombre completo', 'n')}${f ? campo('Dirección', 'dir') : campo('Celular, si quiere su boleta por WhatsApp', 'tel', 'inputmode="numeric" data-opcional')}</form><div class="fila-a">${boton('Volver', 'a-cliente')}</div>`;
  },
  ce() { return `<h1>Cliente sin DNI</h1><form class="datos-c"><div class="cual" role="radiogroup" aria-label="Documento">${['Carné de extranjería', 'Pasaporte'].map((c, i) => `<button type="button" role="radio" aria-checked="${!i}" data-docu="${c}">${c}</button>`).join('')}</div>${campo('Número', 'doc')}${campo('Nombre completo', 'n')}</form><div class="fila-a">${boton('Volver', 'a-cliente')}</div>`; },

  // ---------- Pago ----------
  pago() {
    const ya = V.pagos.length;
    return `${aviso(V.aviso)}<h1>${ya ? `Faltan ${S(falta())}` : '¿Cómo paga?'}</h1>${ya ? barraPago() : ''}<div class="medios">${Object.entries(MEDIOS).map(([k, [n, c, d]]) => `<button type="button" data-medio="${k}" style="background:var(--${c})">${trazo(d)}${n}</button>`).join('')}</div>${ya ? `<div class="fila-a">${yaEntro().length ? '' : boton('Empezar el pago otra vez', 'sin-pagos')}</div>` : ''}`;
  },
  efe() {
    const t = enEfectivo(), da = Number(V.teclas) * 100, redondo = [...new Set([1000, 5000, 10000, 20000].map((b) => Math.ceil(t / b) * b))].filter((x) => x > t).slice(0, 3);
    return `<h1>¿Con cuánto paga?</h1><div class="dosc"><div class="cuad cuad--b">${[t, ...redondo].map((x, i) => `<button type="button" data-da="${x}"><b>${i ? nbsp(`S/ ${monto(x / 100)}`) : 'Justo'}</b>${i ? `Vuelto ${S(x - t)}` : S(t)}</button>`).join('')}</div>
      <div class="tecla-z"><div class="monto"><span>${!da ? 'Otro monto' : da < t ? `Faltarían ${S(t - da)}` : `Vuelto ${S(da - t)}`}</span><b>${nbsp(`S/ ${monto(Number(V.teclas) || 0)}`)}</b></div>${teclado()}</div></div><div class="fila-a">${boton('Volver', 'a-pago')}</div>`;
  },
  tar() { return cobroFuera('Pasa la tarjeta por el terminal', dibujoTerminal(S(V.parcial || falta())), boton('No pasó', 'no-paso')); },
  qr() { return cobroFuera('Que escanee el QR con Yape o Plin', dibujoQr(), ''); },
  tra() { return cobroFuera('Que transfiera a esta cuenta', `<dl class="cta"><dt>BCP, soles</dt><dd>000-0000000-0-00</dd><dt>Desde otro banco</dt><dd>002-000-000000000000-00</dd><dt>A nombre de</dt><dd>TechStore</dd></dl>`, ''); },
  parte() {
    const n = Number(V.teclas) * 100;
    return `<h1>¿Cuánto paga con ${MEDIOS[V.con][0]}?</h1><div class="dosc"><div class="cuanto"><span>Total por pagar</span><b>${S(falta())}</b><span>Faltarían</span><b>${S(Math.max(0, falta() - n))}</b></div><div class="tecla-z"><div class="monto"><span>${n >= falta() ? 'Pon menos que el total' : 'Monto'}</span><b>${nbsp(`S/ ${monto(Number(V.teclas) || 0)}`)}</b></div>${teclado()}</div></div><div class="fila-a">${boton('Volver', 'a-pago')}</div>`;
  },

  // ---------- Vendedor ----------
  vendedor() {
    if (!V.vend.length) return `<h1>¿Quién vendió?</h1><p class="baja">Toca tu nombre o pasa tu fotocheck por el lector.</p><div class="gente">${VENDEN.map(persona).join('')}</div>`;
    const dos = V.vend.length > 1;
    return `<h1>${dos ? 'Vendieron dos' : `Vendió ${nombre(quienEs(V.vend[0]).n)}`}</h1><div class="vendio">${V.vend.map((u, i) => `<div>${rostro(quienEs(u).n, 'rost--xl')}<i class="ok">${trazo(CHECK)}</i><b>${quienEs(u).n}</b>${dos ? `<strong data-parte>${i ? 100 - V.parte : V.parte} %</strong>` : ''}${dos ? `<button class="link" type="button" data-fuera="${u}">Quitar</button>` : ''}</div>`).join('')}</div>
      ${dos ? `<label class="repa"><span>Mueve para repartir la comisión</span><input type="range" min="10" max="90" step="10" value="${V.parte}" id="parte"></label>` : `<div class="fila-a">${boton('Vendió alguien más', 'otro')}</div>`}`;
  },
  otro() { return `<h1>¿Quién más vendió?</h1><div class="gente">${VENDEN.filter((x) => !V.vend.includes(x.u)).map(persona).join('')}</div><div class="fila-a">${boton('Volver', 'a-vendedor')}</div>`; },
  pin() {
    const x = quienEs(V.quien), n = nombre(x.n), quedanI = 5 - V.fallos;
    if (x.bloqueado) return `<h1>${n} está bloqueado</h1><p class="baja">Falló su PIN 5 veces. Un supervisor puede desbloquearlo.</p><div class="vendio"><div>${rostro(x.n, 'rost--xl rost--no')}<b>${x.n}</b></div></div><div class="fila-a">${boton('Volver', 'a-vendedor')}${boton('Llamar a un supervisor', 'a-soltar', 'btn--pri')}</div>`;
    return `${V.cambio ? aviso('Cambió la venta. Vuelve a poner tu PIN.') : ''}<h1>${n}, pon tu PIN</h1><div class="dosc"><div class="vendio vendio--1"><div>${rostro(x.n, 'rost--xl')}<b>${x.n}</b></div></div><div class="tecla-z"><p class="pide${V.fallos ? ' pide--mal' : ''}"${V.fallos ? ' role="alert"' : ''}>${V.fallos ? `PIN incorrecto, te ${quedanI === 1 ? 'queda 1 intento' : `quedan ${quedanI} intentos`}` : 'Solo tú debes verlo'}</p>${puntos(V.teclas.length, V.fallos && !V.teclas)}${teclado()}</div></div><div class="fila-a">${boton('No soy yo', 'a-vendedor')}</div>`;
  },
  soltar() {                                                // RF-SEC-14: lo desbloquea un supervisor con su propio PIN
    const n = nombre(quienEs(V.quien).n), j = JEFES[V.jefe];
    return `<h1>¿Quién desbloquea a ${n}?</h1><div class="dosc"><div class="gente gente--1">${JEFES.map(([x, r], k) => `<button type="button" data-jefe="${k}" class="${k === V.jefe ? 'ahora' : ''}">${rostro(x)}<span><b>${x}</b>${r}</span></button>`).join('')}</div><div class="tecla-z"><p class="pide${V.fallos ? ' pide--mal' : ''}">${V.fallos ? 'PIN incorrecto' : `${nombre(j[0])}, pon tu PIN`}</p>${puntos(V.teclas.length, V.fallos && !V.teclas)}${teclado()}</div></div><div class="fila-a">${boton('Cancelar', 'a-vendedor')}</div>`;
  },
  lead() { const l = LEAD.julia; return `<h1>¿El cliente es ${l.n}?</h1><p class="baja">Hoy le escribió a Diego por ${CANALES[l.canal][0]} por este monitor.</p><div class="vendio"><div><span class="con-sello">${rostro(l.n, 'rost--xl rost--cli')}${sello(l.canal, 'sello--l')}</span><b>${l.n}</b></div></div><div class="fila-a">${boton(`Sí, es ${primero(l)}`, 'lead-si', 'btn--pri')}${boton('No es', 'lead-no')}</div>`; },

  // ---------- Venta lista ----------
  listo() {
    const eq = V.items.filter((i) => i.serie && garantiaDe(i.p).tienda === 12), gan = Math.round(Math.round(total() / 1.18) * 2 / 100), parte = (u, i) => V.vend.length > 1 ? Math.round(gan * (i ? 100 - V.parte : V.parte) / 100) : gan;
    const regla12 = `<div class="ruler ruler--vigente" data-f="0"><div class="ruler__track"></div>${Array.from({ length: 13 }, (_, m) => `<div class="ruler__tick${m % 3 ? '' : ' ruler__tick--q'}" style="left:${m === 12 ? 'calc(100% - 1px)' : `${m / 12 * 100}%`}"></div>`).join('')}<div class="ruler__needle" style="left:0"></div></div>`;
    return `${V.papel ? `<div class="banner banner--ate avisa" role="alert"><p>La impresora no tiene papel.</p>${boton('Imprimir otra vez', 'imprimir')}</div>` : V.sunat ? aviso('SUNAT no responde. La boleta se enviará sola más tarde.', 'info') : ''}
      ${vuelto() ? `<h1>Entrega el vuelto</h1><strong class="gran" data-vuelto>${S(vuelto())}</strong>` : `<h1 class="gran gran--t">Venta lista</h1>`}
      ${eq.map((i) => `<div class="gar"><p>Garantía de ${nombreV(i.p, i.v)}<b>Hasta el 08/03/2028</b></p>${regla12}</div>`).join('')}
      <h2>${V.enviada ? `Enviada a ${V.enviada}` : `Enviar la ${V.comp.toLowerCase()}`}</h2><div class="fila-a fila-a--e">${boton(`${sello('wsp')}WhatsApp`, 'enviar')}${boton('Correo', 'correo')}${V.papel ? '' : boton('Imprimir otra vez', 'imprimir')}</div>
      <div class="gano" role="status">${V.callado ? '' : V.vend.map((u, i) => `<p>${rostro(quienEs(u).n)}${nombre(quienEs(u).n)} ganó ${S(parte(u, i))}</p>`).join('')}</div>`;
  },
};
const campo = (t, k, extra = '') => `<label class="campo"><span class="campo__label">${t}</span><input type="text" data-campo="${k}" autocomplete="off" ${extra}></label>`;
const persona = (x) => `<button type="button" data-quien="${x.u}" class="${x.bloqueado ? 'bloq' : ''}">${rostro(x.n)}<span><b>${x.n}</b>${x.bloqueado ? 'Bloqueado' : ''}</span></button>`;
const rucValido = (r) => /^(10|15|17|20)\d{9}$/.test(r) && (11 - [...r.slice(0, 10)].reduce((s, d, i) => s + d * [5, 4, 3, 2, 7, 6, 5, 4, 3, 2][i], 0) % 11) % 10 === Number(r[10]);
const barraPago = () => `<div class="barra" role="img" aria-label="Pagado ${soles(recibido())} de ${soles(total())}">${V.pagos.map(([m, c]) => `<i style="width:${c / total() * 100}%;background:var(--${MEDIOS[m][1]})">${MEDIOS[m][0]} ${S(c)}</i>`).join('')}</div>`;
const cobroFuera = (t, dib, no) => `<h1>${t}</h1><div class="fuera">${dib}<div><span>Cobra</span><strong>${S(V.parcial || falta())}</strong>${V.parcial ? '' : boton('Paga solo una parte', 'parte')}${no}</div></div><div class="fila-a">${boton('Volver', 'a-pago')}</div>`;

// ---------- Diálogos ----------
const DIALOGOS = {
  borrar: () => mostrarDialogo(caja('¿Borrar esta venta?', `<p>Se quitan ${plural(V.items.length, 'producto', 'productos')} y se sueltan los equipos.</p><div class="dialog__acts"><button class="btn btn--falla" type="button" data-ok>Borrar venta</button><button class="btn btn--sec" type="button" data-cerrar>Seguir vendiendo</button></div>`, 'dialog--falla'), () => { V = nueva(); pintar(); }),
  cobrado: () => { const c = yaEntro().reduce((s, [, m]) => s + m, 0); mostrarDialogo(caja(`Ya se cobraron ${S(c)}`, `<p>Para cambiar la venta, primero devuelve ese pago al cliente.</p><div class="dialog__acts"><button class="btn btn--pri" type="button" data-cerrar>Dejar la venta igual</button><button class="btn btn--sec" type="button" data-ok>Ya lo devolví</button></div>`), () => { V.vend = []; sinPagos(); ir('productos'); }); },
  enviar: (correo) => mostrarDialogo(caja(`Enviar la ${V.comp.toLowerCase()} por ${correo ? 'correo' : 'WhatsApp'}`, `<label class="campo"><span class="campo__label">${correo ? 'Correo del cliente' : 'Celular'}</span><input type="text" inputmode="${correo ? 'email' : 'numeric'}" id="destino" value="${!correo && V.cli && V.cli.tel || ''}"></label><div class="dialog__acts"><button class="btn btn--pri" type="button" data-ok${!correo && V.cli && V.cli.tel ? '' : ' disabled'}>Enviar</button><button class="btn btn--sec" type="button" data-cerrar>Cancelar</button></div>`), () => { V.enviada = esc($('#destino').value.trim()); pintar(); }),
};

// ---------- Pintar y tocar ----------
function pintar() {
  const p = PANTALLAS[V.sub] || PANTALLAS[V.paso];
  Object.assign(pantalla.dataset, { paso: V.paso, sub: V.sub });
  pantalla.innerHTML = `${cabecera()}<div class="caja2"><main class="esc2">${p()}</main><aside class="lado2">${boleta()}${sigue()}</aside></div><div class="scrim" id="dlg" hidden></div>`;
  const l = $('.bol__l'); l.scrollTop = 1e6;
  if (V.paso === 'listo' && !V.reloj) { const esta = V; V.reloj = setTimeout(() => { esta.callado = true; if (V === esta) $('.gano').replaceChildren(); }, 8000); }   // RF-REM-14: se cierra solo
}
function alCompletar() {                                    // el teclado avanza solo cuando el número está completo
  const t = V.teclas;
  if (V.paso === 'cliente' && !V.sub) {
    if (V.comp === 'Boleta' && t.length === 8) { if (t === CLIENTES.maria.doc) { V.cli = CLIENTES.maria; return cobrar(), true; } return ir('cliente', 'nuevo', { teclas: t }), true; }
    if (V.comp === 'Factura' && t.length === 11 && rucValido(t)) { if (t === CLIENTES.andes.doc) { V.cli = CLIENTES.andes; return cobrar(), true; } return ir('cliente', 'nuevo', { teclas: t }), true; }
  }
  if (V.sub === 'supervisor' && t.length === 6) { if (t === '000000') return Object.assign(V, { teclas: '', fallos: 1 }), false; Object.assign(V.items[V.foco], { pct: V.pctPide, aprobo: JEFES[V.jefe][0] }); cambioVenta(); return ir('productos', '', { fallos: 0 }), true; }
  if (V.sub === 'soltar' && t.length === 6) { if (t === '000000') return Object.assign(V, { teclas: '', fallos: 1 }), false; quienEs(V.quien).bloqueado = ''; return ir('vendedor', 'pin', { fallos: 0 }), true; }
  if (V.sub === 'pin' && t.length === 6) {
    if (t === '000000') { V.fallos += 1; V.teclas = ''; if (V.fallos >= 5) quienEs(V.quien).bloqueado = '10:20'; return false; }
    V.vend.push(V.quien); V.parte = 50; V.cambio = false;
    const pregunta = V.vend[0] === 'dramos' && V.vend.length === 1 && !V.cli && !V.preguntado && V.items.some((i) => i.p.id === 'lg24');
    if (pregunta) V.preguntado = true;
    return ir('vendedor', pregunta ? 'lead' : '', { fallos: 0 }), true;
  }
  return false;
}
function ponerPct(n) {
  if (n > MIO) return ir('productos', 'supervisor', { pctPide: n, jefe: JEFES.findIndex(([, , l]) => n <= l), fallos: 0 });
  Object.assign(V.items[V.foco], { pct: n, aprobo: '' }); cambioVenta(); ir('productos');
}
const ACCIONES_V = {
  cobrar, borrar: () => yaEntro().length ? DIALOGOS.cobrado() : DIALOGOS.borrar(), nueva: () => { V = nueva(); pintar(); },
  lee: () => ir('productos', 'imei', { pide: 'ip15', k: 0, mal: false }),
  'lee-imei': () => V.mal ? ir('productos', 'imei', { mal: false }) : agregar(V.pide, V.k),
  volver: () => ir('productos', '', { q: '' }), 'a-productos': () => ir('productos'), 'a-cliente': () => ir('cliente'), 'a-pago': () => ir('pago', '', { parcial: 0 }), 'a-vendedor': () => ir('vendedor', '', { fallos: 0 }),
  mas: () => { V.items[V.foco].q += 1; cambioVenta(); pintar(); }, menos: () => { V.items[V.foco].q -= 1; cambioVenta(); pintar(); },
  quitar: () => { V.items.splice(V.foco, 1); cambioVenta(); ir('productos', '', { foco: Math.max(0, V.items.length - 1) }); },
  deshacer: () => { V.items.pop(); cambioVenta(); ir('productos', '', { foco: Math.max(0, V.items.length - 1) }); },
  descuento: () => ir('productos', 'descuento'), 'sin-pct': () => ponerPct(0), 'dar-pct': () => ponerPct(Number(V.teclas)),
  hablar: () => { agregar('cable', 0, 2); V.voz = 'agrega dos cables'; pintar(); },
  'lee-dni': () => { V.cli = CLIENTES.maria; cobrar(); }, 'sin-dni': () => ir('cliente', 'ce'), 'sin-nombre': () => { V.cli = null; ir(falta() ? 'pago' : 'vendedor'); },
  'guardar-cliente': () => { const d = (k) => { const el = $(`[data-campo="${k}"]`); return el ? el.value.trim() : ''; }; V.cli = { n: esc(d('n')), t: V.comp === 'Factura' ? 'RUC' : V.sub === 'ce' ? $('[data-docu][aria-checked="true"]').dataset.docu : 'DNI', doc: esc(d('doc') || V.teclas), tel: esc(d('tel')) }; cobrar(); },
  recibir: () => pagar('efe', Number(V.teclas) * 100), entro: () => { const m = V.parcial || falta(), k = V.sub; V.parcial = 0; pagar(k, m); },
  'no-paso': () => ir('pago', '', { parcial: 0, aviso: 'La tarjeta no pasó. Elige otra forma de pago.' }),
  parte: () => ir('pago', 'parte', { con: V.sub }), 'parte-ok': () => ir('pago', V.con, { parcial: Number(V.teclas) * 100 }), 'sin-pagos': () => { sinPagos(); ir('pago'); },
  otro: () => ir('vendedor', 'otro'), 'a-soltar': () => ir('vendedor', 'soltar', { jefe: 0, fallos: 0 }), 'lead-si': () => { V.lead = 'julia'; ir('vendedor'); }, 'lead-no': () => ir('vendedor'),
  confirmar: () => ir('listo'), enviar: () => DIALOGOS.enviar(), correo: () => DIALOGOS.enviar(true), imprimir: () => { V.papel = false; pintar(); },
};
pantalla.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled || b.closest('#dlg')) return;
  const d = b.dataset;
  if (d.tecla) {
    const tope = ['pin', 'supervisor', 'soltar'].includes(V.sub) ? 6 : V.sub === 'descuento' ? 2 : V.paso === 'cliente' ? (V.comp === 'Factura' ? 11 : 8) : 5;
    V.teclas = d.tecla === 'b' ? V.teclas.slice(0, -1) : V.teclas.length < tope ? V.teclas + d.tecla : V.teclas;
    if (!alCompletar()) pintar();
  } else if (d.paso) {
    if (d.paso === V.paso && !V.sub) return;
    if (['productos', 'cliente'].includes(d.paso) && yaEntro().length) return DIALOGOS.cobrado();
    if (d.paso === 'pago' && yaEntro().length) return DIALOGOS.cobrado();
    if (d.paso !== 'vendedor') V.vend = [];                 // CU-17-E30: al volver, el PIN se pide de nuevo
    if (d.paso === 'pago') sinPagos();
    ir(d.paso);
  } else if (d.foco) { if (yaEntro().length) return DIALOGOS.cobrado(); V.vend = []; ir('productos', '', { foco: Number(d.foco) }); }
  else if (d.elige) elegir(d.elige, Number(d.k));
  else if (d.cat) ir('productos', 'lista', { cat: d.cat, q: '' });
  else if (d.pct) ponerPct(Number(d.pct));
  else if (d.jefe) { Object.assign(V, { jefe: Number(d.jefe), teclas: '', fallos: 0 }); pintar(); }
  else if (d.comp) ir('cliente', '', { comp: d.comp, cli: null });
  else if (d.docu) $$('[data-docu]').forEach((x) => x.setAttribute('aria-checked', x === b));
  else if (d.medio) ir('pago', d.medio, { parcial: 0 });
  else if (d.da) pagar('efe', Number(d.da));
  else if (d.quien) ir('vendedor', 'pin', { quien: d.quien, fallos: 0 });
  else if (d.fuera) { V.vend = V.vend.filter((u) => u !== d.fuera); pintar(); }
  else if (d.acc && ACCIONES_V[d.acc]) ACCIONES_V[d.acc]();
});
pantalla.addEventListener('input', (e) => {
  if (e.target.id === 'destino') $('#dlg [data-ok]').disabled = !(/^9\d{8}$/.test(e.target.value.replace(/\s/g, '')) && e.target.inputMode === 'numeric' || /^\S+@\S+\.\S+$/.test(e.target.value.trim()) && e.target.inputMode === 'email');
  if (e.target.id === 'parte') { V.parte = Number(e.target.value); $$('[data-parte]').forEach((x, i) => { x.textContent = `${i ? 100 - V.parte : V.parte} %`; }); }
  if (e.target.dataset.campo) $('.sigue').disabled = $$('[data-campo]:not([data-opcional])').some((x) => !x.value.trim());
  if (e.target.id === 'q') {                                // busca mientras se escribe
    const q = e.target.value; V.voz = undefined; V.solto = '';
    Object.assign(V, { q, sub: q.trim() ? 'lista' : '' }); pintar(); const i = $('#q'); i.value = q; i.focus(); i.setSelectionRange(q.length, q.length);
  }
});
pantalla.addEventListener('submit', (e) => e.preventDefault());
pintar();
if (cfg.dlg) DIALOGOS[cfg.dlg]();
