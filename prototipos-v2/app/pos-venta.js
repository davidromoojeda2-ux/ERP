// Comportamiento de pos-venta.html. Usa admin.js, catalogo-datos.js, catalogo-dibujos.js, leads-datos.js, leads-piezas.js, base.js y pos-dibujos.js.
// Montos en céntimos. Hoy = lunes 08/03/2027, 10:20, caja 2 de Centro.
const DOS = ['ip15', 'magsafe'], PAGANDO = { lleva: DOS, cli: 'maria', paso: 'pago' }, VENDIO = { lleva: DOS, cli: 'maria', paso: 'vendedor', pagos: [['efe', 370000]] };
const FIN = { ...VENDIO, paso: 'listo', vend: ['dramos'] }, FIN_TAR = { ...FIN, pagos: [['tar', 368800]] };
const VISTAS = {
  'inicio': { titulo: 'Empezar una venta' },
  'buscar-abrir': { sub: 'busca', titulo: 'Buscar sin escanear' },
  'categoria': { sub: 'lista', cat: 'acc', titulo: 'Elegir por categoría' },
  'buscar': { sub: 'lista', q: 'cargador', titulo: 'Buscar' },
  'sin-resultados': { sub: 'lista', q: 'cargador 65 w', titulo: 'No hay resultados' },
  'pide-imei': { sub: 'imei', pide: 'ip15', titulo: 'Escanear el IMEI' },
  'imei-otra-tienda': { sub: 'imei', pide: 'ip15', mal: true, titulo: 'Equipo de otra tienda' },
  'producto': { lleva: ['ip15'], titulo: 'Equipo agregado' },
  'producto-cantidad': { lleva: DOS, titulo: 'Accesorio agregado' },
  'producto-muchos': { lleva: ['ip15', 'magsafe', 'mica', 'cable*2', 'x33', 'nano', 'lg24'], titulo: 'Muchos productos' },
  'boleta': { lleva: DOS, ver: true, titulo: 'Ver la boleta' },
  'descuento': { lleva: DOS, foco: 0, sub: 'descuento', pct: 5, titulo: 'Dar descuento' },
  'descuento-pide': { lleva: DOS, foco: 0, sub: 'descuento', pct: 12, titulo: 'Descuento que pide aprobación' },
  'descuento-supervisor': { lleva: DOS, foco: 0, sub: 'supervisor', pct: 12, doc: '1234', titulo: 'Aprobar con PIN' },
  'descuento-pin-mal': { lleva: DOS, foco: 0, sub: 'supervisor', pct: 12, fallos: 1, titulo: 'PIN del supervisor incorrecto' },
  'descuento-gerente': { lleva: DOS, foco: 0, sub: 'supervisor', pct: 20, titulo: 'Solo aprueba el gerente' },
  'descuento-listo': { lleva: DOS, foco: 0, dio: 12, aprobo: 'Patricia León', titulo: 'Descuento aprobado' },
  'voz': { lleva: [...DOS, 'cable*2'], voz: 'agrega dos cables', titulo: 'Agregar hablando' },
  'voz-opciones': { lleva: DOS, sub: 'lista', q: 'cargador', voz: 'agrega un cargador', titulo: 'Hablando, varias opciones' },
  'voz-no-entendio': { lleva: ['ip15'], voz: '', titulo: 'Hablando, no entendió' },
  'reserva-vencida': { lleva: ['magsafe'], solto: 'ip15', titulo: 'Pasaron 15 minutos' },
  'borrar-venta': { lleva: DOS, dlg: 'borrar', titulo: 'Borrar la venta' },
  'cliente': { lleva: DOS, paso: 'cliente', titulo: 'Escribir el DNI' },
  'cliente-camara': { lleva: DOS, paso: 'cliente', sub: 'camara', titulo: 'Leer el DNI con la cámara' },
  'cliente-nuevo': { lleva: DOS, paso: 'cliente', sub: 'nuevo', doc: '70214583', titulo: 'Cliente nuevo' },
  'cliente-sin-dni': { lleva: DOS, paso: 'cliente', sub: 'ce', titulo: 'Cliente sin DNI' },
  'factura': { lleva: DOS, paso: 'cliente', comp: 'Factura', doc: '209990', titulo: 'Factura' },
  'factura-ruc-mal': { lleva: DOS, paso: 'cliente', comp: 'Factura', doc: '20999000128', titulo: 'RUC mal escrito' },
  'factura-nueva': { lleva: DOS, paso: 'cliente', comp: 'Factura', sub: 'nuevo', doc: '20999000348', titulo: 'Empresa nueva' },
  'pago': { ...PAGANDO, titulo: 'Elegir cómo paga' },
  'pago-efectivo': { ...PAGANDO, sub: 'efe', titulo: 'Efectivo' },
  'pago-efectivo-otro': { ...PAGANDO, sub: 'otrom', doc: '1000', titulo: 'Efectivo, otro monto' },
  'pago-tarjeta': { ...PAGANDO, sub: 'tar', titulo: 'Tarjeta' },
  'pago-no-paso': { ...PAGANDO, aviso: 'La tarjeta no pasó. Elige otra forma de pago.', titulo: 'La tarjeta no pasó' },
  'pago-yape': { ...PAGANDO, sub: 'qr', titulo: 'Yape o Plin' },
  'pago-transferencia': { ...PAGANDO, sub: 'tra', titulo: 'Transferencia' },
  'pago-dos-medios': { ...PAGANDO, pagos: [['efe', 100000]], titulo: 'Dos formas de pago' },
  'pago-ya-cobrado': { ...VENDIO, pagos: [['tar', 368800]], dlg: 'cobrado', titulo: 'Cambiar una venta pagada' },
  'vendedor': { ...VENDIO, titulo: '¿Quién vendió?' },
  'vendedor-pin': { ...VENDIO, sub: 'pin', quien: 'dramos', doc: '1234', titulo: 'PIN del vendedor' },
  'vendedor-pin-mal': { ...VENDIO, sub: 'pin', quien: 'dramos', fallos: 1, titulo: 'PIN incorrecto' },
  'vendedor-bloqueado': { ...VENDIO, sub: 'pin', quien: 'mhuaman', titulo: 'Vendedor bloqueado' },
  'vendedor-desbloquear': { ...VENDIO, sub: 'soltar', quien: 'mhuaman', titulo: 'Desbloquear a un vendedor' },
  'vendedor-listo': { ...VENDIO, vend: ['dramos'], titulo: 'Vendedor confirmado' },
  'vendedor-dos': { ...VENDIO, vend: ['dramos', 'aquispe'], titulo: 'Vendieron dos' },
  'vendedor-cambio-venta': { ...VENDIO, lleva: [...DOS, 'mica'], pagos: [['efe', 372300]], sub: 'pin', quien: 'dramos', cambio: true, titulo: 'Cambió la venta' },
  'vendedor-lead': { lleva: ['lg24'], paso: 'vendedor', pagos: [['efe', 55000]], vend: ['dramos'], sub: 'lead', titulo: '¿Viene de un lead?' },
  'listo': { ...FIN, titulo: 'Venta lista con vuelto' },
  'listo-tarjeta': { ...FIN_TAR, vend: ['dramos', 'aquispe'], titulo: 'Venta lista sin vuelto' },
  'listo-enviar': { ...FIN, dlg: 'enviar', titulo: 'Enviar por WhatsApp' },
  'listo-boleta': { ...FIN, ver: true, titulo: 'Boleta completa' },
  'listo-sin-papel': { ...FIN_TAR, papel: true, titulo: 'Impresora sin papel' },
  'listo-sunat': { ...FIN_TAR, sunat: true, titulo: 'SUNAT no responde' },
  // Sin internet (CU-02, Sprint 12)
  'mas': { mas: true, titulo: 'Más, ir a otra parte de la caja' },
  'sin-internet': { red: 'no', titulo: 'Sin internet' },
  'sin-internet-por-enviar': { red: 'no', cola: true, titulo: 'Sin internet, ventas por enviar' },
  'sin-internet-descuento': { red: 'no', lleva: DOS, foco: 0, sub: 'supervisor', pct: 12, titulo: 'Sin internet, aprobar un descuento' },
  'sin-internet-pago': { ...PAGANDO, red: 'no', titulo: 'Sin internet, formas de pago' },
  'sin-internet-yape': { ...PAGANDO, red: 'no', sub: 'qr', titulo: 'Sin internet, Yape o Plin' },
  'sin-internet-pin': { ...VENDIO, red: 'no', sub: 'pin', quien: 'dramos', cayo: true, titulo: 'Se fue internet al confirmar' },
  'sin-internet-listo': { ...FIN, red: 'no', titulo: 'Sin internet, venta lista' },
  'sin-internet-sin-boletas': { red: 'no', agotada: true, titulo: 'Sin internet y sin boletas' },
  'volvio-internet': { red: 'vuelve', titulo: 'Volvió internet' },
};
const cfg = abrirVista(VISTAS, 'inicio');
const pantalla = $('.screen');

// ---------- Datos de la caja ----------
const CEN = 0, TOPE = 70000;                                // hasta S/ 700.00 la boleta va sin nombre
const IMEIS = { ip15: ['356938 07 423441 1', '356938 07 423588 9', '356938 07 423612 7'], lg24: ['403NTLE2K817', '403NTLE2K902'], go4: ['GG0817-CK0044213', 'GG0817-CK0044390'] };
const CLIENTES = { maria: { n: 'María Huamán Rojas', t: 'DNI', doc: '45871236', tel: '987 410 236' }, andes: { n: 'Estudio Andes S.A.C.', t: 'RUC', doc: '20999000127', dir: 'Jr. Carabaya 450, Lima' } };
const PASOS = {
  productos: ['Productos', ICONOS.vender],
  cliente: ['Cliente', ICONOS.persona],
  pago: ['Pago', '<rect x="5" y="13" width="38" height="22" rx="2"/><circle cx="24" cy="24" r="6"/>'],
  vendedor: ['Vendedor', '<rect x="11" y="13" width="26" height="30" rx="3"/><path d="M24 4V13"/><circle cx="24" cy="24" r="4.5"/><path d="M17 37C17 32 31 32 31 37"/>'],
  listo: ['Entrega', '<path d="M6 16L24 7L42 16V34L24 43L6 34Z"/><path d="M6 16L24 25L42 16M24 25V43"/>'],
};
const ORDEN = Object.keys(PASOS);
const VENDEN = ['dramos', 'aquispe', 'ktorres', 'lvargas', 'mhuaman'].map((u) => USUARIOS.find((x) => x.u === u));
const JEFES = [['Patricia León', PERFIL.jefe.lim[0]], ['Raúl Benavides', PERFIL.gerente.lim[0]]];
const MIO = PERFIL.cajero.lim[0], MAXIMO = PERFIL.gerente.lim[0];
// Ventas hechas sin internet que esperan en la caja (RF-OFF-06)
const COLA = [['10:16', 'Monitor LG 24" Full HD', 54900], ['10:09', 'Funda MagSafe transparente', 8900], ['09:58', 'Cargador Anker Nano 30 W', 9900], ['09:51', '2 cables USB-C', 7800], ['09:40', 'Cargador Xiaomi 33 W', 6900]];
let quedanSinRed = 412;                                     // boletas de contingencia que le quedan a la caja
const prod = (id) => PRODUCTOS.find((p) => p.id === id);
const nombre = (n) => n.split(' ')[0];
const quienEs = (u) => VENDEN.find((x) => x.u === u);
const nbsp = (t) => t.replace(/ /g, ' ');
const S = (c) => nbsp(soles(c));
const serieDe = (i) => `${i.p.serie === 'serie' ? 'Serie' : 'IMEI'} ${nbsp(i.serie)}`;

// ---------- Estado de la venta ----------
let V;
const RED = { no: cfg.red === 'no', vuelve: cfg.red === 'vuelve', cola: cfg.cola, agotada: cfg.agotada, mas: cfg.mas };   // la conexión es de la caja, no de la venta
const nueva = () => ({ paso: 'productos', sub: '', foco: 0, items: [], cli: null, comp: 'Boleta', pagos: [], vend: [], parte: 50, teclas: '', quien: '', fallos: 0, aviso: '', jefe: 0, pct: 0 });
const item = (id, k = 0, q = 1) => { const p = prod(id); return { p, v: p.v[k], q, pct: 0, serie: p.serie === 'no' ? '' : (IMEIS[id] || ['S/N 8F2204417'])[V.items.filter((x) => x.p.id === id).length] }; };
const conPct = (i, pct) => pct ? Math.round(i.v.pub * i.q * (100 - pct) / 10000) * 100 : i.v.pub * i.q;   // con descuento, al sol más cercano: sin céntimos sueltos
const neto = (i) => conPct(i, i.pct);
const total = () => V.items.reduce((s, i) => s + neto(i), 0);
const recibido = () => V.pagos.reduce((s, [, m]) => s + m, 0);
const falta = () => Math.max(0, total() - recibido());
const vuelto = () => Math.max(0, recibido() - total());
const sinPagos = () => { V.pagos = []; };
const exigeNombre = () => V.comp === 'Factura' || total() > TOPE;
const yaEntro = () => V.pagos.filter(([m]) => m !== 'efe');    // tarjeta, billetera o transferencia: no se deshace solo
const cambioVenta = () => { if (V.vend.length) V.cambio = true; V.vend = []; sinPagos(); };
const aprueba = (n) => JEFES.findIndex(([, l]) => n <= l);    // primer supervisor al que le alcanza
function ir(paso, sub = '', mas = {}) { Object.assign(V, { paso, sub, teclas: '', rojo: '', aviso: '', voz: undefined, solto: '', ver: false, ...mas }); pintar(); }
function agregar(id, k = 0, q = 1) {
  const ya = V.items.findIndex((i) => i.p.id === id && i.v === i.p.v[k] && i.p.serie === 'no');
  if (ya >= 0) V.items[ya].q += q; else V.items.push(item(id, k, q));
  cambioVenta(); ir('productos', '', { foco: ya >= 0 ? ya : V.items.length - 1 });
}
// El lector de la muestra lee un producto distinto en cada venta: con serie y sin serie
const LECTOR = ['ip15', 'magsafe', 'lg24', 'nano', 'go4'];
let leidos = 0;
const elegir = (id, k = 0) => prod(id).serie === 'no' ? agregar(id, k) : ir('productos', 'imei', { pide: id, k });
function cobrar() { if (exigeNombre() && !V.cli) ir('cliente'); else ir(falta() ? 'pago' : 'vendedor'); }
function pagar(m, monto) { V.pagos.push([m, monto]); ir(falta() ? 'pago' : 'vendedor'); }

V = nueva();
(cfg.lleva || []).forEach((t) => { const [id, q] = t.split('*'); V.items.push(item(id, 0, Number(q) || 1)); });
Object.assign(V, { foco: cfg.foco ?? Math.max(0, V.items.length - 1), paso: cfg.paso || 'productos', sub: cfg.sub || '', cli: CLIENTES[cfg.cli] || null, comp: cfg.comp || 'Boleta', pagos: cfg.pagos || [], vend: cfg.vend || [], quien: cfg.quien || '', fallos: cfg.fallos || 0, aviso: cfg.aviso || '', pide: cfg.pide, k: 0, mal: cfg.mal, cat: cfg.cat, q: cfg.q || '', voz: cfg.voz, solto: cfg.solto, pct: cfg.pct || 0, jefe: aprueba(cfg.pct || 0), cambio: cfg.cambio, cayo: cfg.cayo, teclas: cfg.doc || '', ver: cfg.ver, papel: cfg.papel, sunat: cfg.sunat });
if (cfg.dio) Object.assign(V.items[0], { pct: cfg.dio, aprobo: cfg.aprobo });

// ---------- Piezas ----------
const boton = (t, acc, clase = 'btn--sec', extra = '') => `<button class="btn ${clase}" type="button" data-acc="${acc}" ${extra}>${t}</button>`;
const aviso = (t, clase = 'falla') => t ? `<div class="banner banner--${clase} avisa" role="status"><p>${t}</p></div>` : '';
// El teclado sale siempre en el mismo lugar: DNI, RUC, efectivo y PIN. También sirve el teclado físico
const teclado = () => `<div class="tecl" role="group" aria-label="Teclado">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-tecla="${n}">${n}</button>`).join('')}<span></span><button type="button" data-tecla="0">0</button><button type="button" data-tecla="b" aria-label="Borrar">${linea(ICONOS.borrar)}</button></div>`;
const puntos = (n, mal) => `<div class="ptos${mal ? ' ptos--mal' : ''}" role="img" aria-label="${plural(n, 'número escrito', 'números escritos')}">${Array.from({ length: 6 }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</div>`;
const regla12 = `<div class="ruler ruler--vigente" role="img" aria-label="Quedan los 12 meses"><div class="ruler__track"></div><div class="ruler__fill" style="width:100%"></div>${Array.from({ length: 13 }, (_, m) => `<div class="ruler__tick" style="left:${(m / 12 * 100).toFixed(2)}%"></div>`).join('')}</div>`;
const conGarantia = () => V.items.find((i) => i.serie && garantiaDe(i.p).tienda === 12);
const comisionDe = (i) => { const g = Math.round(Math.round(total() / 1.18) * 2 / 100); return V.vend.length > 1 ? Math.round(g * (i ? 100 - V.parte : V.parte) / 100) : g; };   // 2 % de ejemplo

// ---------- Cabecera: la caja y su conexión. Sin internet se pone amarilla entera (RF-OFF-01) ----------
function cabecera() {
  const q = (b, s) => `<p><b>${b}</b>${s}</p>`;
  const mas = V.items.length ? '' : boton(`${linea(ICONOS.opciones)}Más`, 'otras', 'btn--sec cab__m', 'aria-haspopup="dialog"');   // con una venta empezada no se ofrece salir
  if (RED.no) return `<header class="cab cab--no" role="status">${q(RED.agotada ? 'Sin internet' : 'Sin internet, puedes seguir vendiendo', 'Caja 2, Lucía Vargas')}<span class="cab__d">${boton(`${COLA.length} ventas por enviar`, 'cola')}${mas}</span></header>`;
  return `<header class="cab">${q('Caja 2, Centro', 'Lucía Vargas')}<span class="cab__d"><span class="red" role="status"><i></i>${RED.vuelve ? `Volvió internet, enviando ${COLA.length} ventas` : 'En línea'}</span>${mas}</span></header>`;
}

// ---------- Camino: la boleta a la izquierda. Arriba lo hecho, el paso actual en verde suave y debajo lo que falta ----------
function camino() {
  const va = ORDEN.indexOf(V.paso), fin = V.paso === 'listo', enProd = V.paso === 'productos', caben = enProd ? 5 : 3;
  const xs = V.items.map((i, n) => [i, n]), ve = xs.length > caben ? xs.slice(1 - caben) : xs, mas = xs.length - ve.length;
  const otros = `Y ${plural(mas, 'producto más', 'productos más')}`;
  const renglon = (i) => `<span>${i.q > 1 ? `${i.q} ` : ''}${nombreV(i.p, i.v)}</span><em>${cifra(neto(i))}</em>`;
  const gana = fin && !V.callado;                           // RF-REM-14: discreto y se cierra solo; sin internet es un estimado
  const parte = (p, txt) => `<button class="pap__p" type="button" data-paso="${p}"${fin ? ' disabled' : ''}>${linea(ICONOS.listo)}<span>${fin ? '' : `<span class="sr">Cambiar ${PASOS[p][0].toLowerCase()}: </span>`}${txt}</span></button>`;
  const fila = (a, b) => `<span class="pap__l"><span>${a}</span><em>${b}</em></span>`;
  const impreso = {
    productos: !xs.length ? '' : enProd ? `<div class="pap__x">${mas ? `<button class="pap__m" type="button" data-acc="ver">${otros}</button>` : ''}${ve.map(([i, n]) => `<button class="pap__l" type="button" data-foco="${n}"${n === V.foco ? ' aria-current="true"' : ''}>${renglon(i)}</button>`).join('')}</div>` : parte('productos', (mas ? `<span class="pap__m">${otros}</span>` : '') + ve.map(([i]) => `<span class="pap__l">${renglon(i)}</span>`).join('')),
    cliente: V.cli ? parte('cliente', `${V.cli.n}<small>${V.cli.t} ${V.cli.doc}</small>`) : va > 1 ? parte('cliente', 'Sin nombre') : '',
    pago: V.pagos.length ? parte('pago', V.pagos.map(([m, c]) => fila(MEDIOS[m][0], cifra(c))).join('') + (vuelto() ? fila('Vuelto', cifra(vuelto())) : '')) : '',
    vendedor: V.vend.length ? parte('vendedor', gana ? `<span class="gano" role="status">${V.vend.map((u, i) => `${nombre(quienEs(u).n)} ${RED.no ? 'ganaría' : 'ganó'} ${S(comisionDe(i))}`).join('<br>')}</span>` : `Vendió ${lista(V.vend.map((u) => nombre(quienEs(u).n)))}`.replace(/^Vendió (.* y )/, 'Vendieron $1')) : '',
    listo: fin && conGarantia() ? `<div class="pap__g"><p>Garantía hasta el <b>08/03/2028</b></p>${regla12}</div>` : '',
  };
  const hay = ORDEN.map((p) => impreso[p]).join('');
  const siguen = ORDEN.filter((p, i) => i === va || i > va && !(p === 'cliente' && V.cli));
  return `<nav class="cami${fin ? ' cami--fin' : ''}" aria-label="Boleta y pasos de la venta"><div class="pap">${hay}</div>
    <ol>${siguen.map((p) => { const t = trazo(PASOS[p][1]), n = PASOS[p][0]; return p === V.paso ? `<li class="ahora" aria-current="step">${t}<b>${n}</b></li>` : `<li>${p === 'cliente' && enProd && !V.sub && xs.length ? `<button type="button" data-paso="cliente">${t}${n}</button>` : `<span>${t}${n}</span>`}</li>`; }).join('')}</ol>
    ${xs.length ? `<button class="tot" type="button" data-acc="ver" aria-label="Ver la boleta, total ${soles(total())}"><span>Total</span><b data-total><small>S/</small>${cifra(total())}</b></button>` : ''}</nav>`;
}

// ---------- Boleta completa: se abre al tocar el total ----------
const numero = () => RED.no ? 'B901-00000089' : V.comp === 'Factura' ? 'F001-00002218' : 'B001-00013095';
function boleta() {
  const t = total(), listo = V.paso === 'listo';
  const filas = V.items.map((i, n) => `<button class="fila-b" type="button" data-foco="${n}"${listo ? ' disabled' : ''}>${ico(i.p.cat)}<span><b>${nombreV(i.p, i.v)}</b>${i.serie ? `<small>${serieDe(i)}</small>` : i.q > 1 ? `<small>${i.q} a ${S(i.v.pub)}</small>` : ''}${i.pct ? `<small class="menos">${i.pct} % menos</small>` : ''}</span><em data-linea>${cifra(neto(i))}</em></button>`).join('');
  const quien = V.cli ? `${V.cli.n}<small>${V.cli.t} ${V.cli.doc}</small>` : exigeNombre() ? 'Falta el cliente' : 'Sin nombre';
  return `<div class="hoja" id="hoja"${V.ver ? '' : ' hidden'}><section role="dialog" aria-modal="true" aria-label="${V.comp}"><div class="bol"><div class="bol__h"><b>${V.comp}</b>${listo ? `<span>${numero()}</span>` : ''}</div><div class="bol__c">${quien}</div><div class="bol__l">${filas}</div>
    <div class="bol__t"><span>Total<small>IGV <i data-igv>${cifra(t - Math.round(t / 1.18))}</i></small></span><b>${S(t)}</b></div></div><div class="hoja__a">${listo ? '' : boton('Borrar venta', 'borrar', 'btn--sut btn--quita')}${boton('Cerrar', 'cerrar', 'btn--pri')}</div></section></div>`;
}
const porEnviar = () => !RED.no ? '' : `<div class="hoja hoja--d" id="cola"${RED.cola ? '' : ' hidden'}><section role="dialog" aria-modal="true" aria-label="Ventas por enviar"><div class="bol"><div class="bol__h"><b>${COLA.length} ventas por enviar</b></div><div class="bol__c">Se envían solas cuando vuelva internet.</div><div class="bol__l">${COLA.map(([h, q, m]) => `<div class="fila-b"><time>${h}</time><span><b>${q}</b></span><em>${cifra(m)}</em></div>`).join('')}</div><p class="bol__n">Puedes hacer ${quedanSinRed} ventas más sin internet.</p></div><div class="hoja__a">${boton('Cerrar', 'cerrar', 'btn--pri')}</div></section></div>`;

// ---------- Más: lo que se hace en esta caja y no es una venta nueva. Desde cada una se vuelve con «Volver a vender» ----------
const OTRAS = [
  ['pos-cobro-separacion.html', 'Separaciones', 'Entregar lo que separó un cliente', ICONOS.fecha],
  ['pos-cobro-reparacion.html', 'Reparaciones', 'Cobrar y entregar un equipo reparado', ICONOS.servicio],
  ['pos-devolucion.html', 'Devoluciones', 'Cambiar un producto o devolver el dinero', '<path d="M17 8L7 18L17 28"/><path d="M8 18H30A11 11 0 0 1 30 40H16"/>'],
  ['pos-por-revisar.html', 'Ventas por revisar', 'Las que se hicieron sin internet y no cuadran', ICONOS.recibo],
  ['pos-caja.html', 'Mi caja', 'Sacar o poner dinero, y cerrar la caja', ICONOS.cajas, 'mi-caja'],
];
const otras = () => V.items.length ? '' : `<div class="hoja hoja--d" id="otras"${RED.mas ? '' : ' hidden'}><section role="dialog" aria-modal="true" aria-labelledby="t-otras"><nav class="otras" aria-labelledby="t-otras"><h2 id="t-otras">¿A dónde vas?</h2>${OTRAS.map(([href, n, que, d, vista]) => {
  const v = RED.no ? 'sin-internet' : vista;
  return `<a href="${href}${v ? `?vista=${v}` : ''}"><i>${linea(d)}</i><span><b>${n}</b><small>${que}</small></span></a>`; }).join('')}</nav><div class="hoja__a">${boton('Seguir vendiendo', 'cerrar', 'btn--pri')}</div></section></div>`;

// ---------- Botones de abajo: a la izquierda lo opcional, a la derecha lo que sigue. Si no hay nada que confirmar, no hay botón verde ----------
const textoPct = () => V.pct > MIO ? 'Pedir aprobación' : V.pct ? `Dar ${V.pct} %` : 'Dar descuento';
const parteBien = () => { const n = Number(V.teclas) * 100; return n > 0 && n < falta(); };
function acts(otros = '') {
  const b = (txt, acc, falta) => `<button class="btn ${['cobrar', 'recibir', 'entro', 'confirmar'].includes(acc) ? 'btn--paga' : 'btn--pri'} sigue" type="button" data-acc="${acc}"${falta ? ' aria-disabled="true"' : ''}>${txt}</button>`;      // falta: apagado hasta escribir bien el dato
  const sigue = {
    productos: () => V.sub === 'descuento' ? b(textoPct(), 'dar-pct', !V.pct) : V.sub ? '' : b('Cobrar', 'cobrar'),
    cliente: () => ['nuevo', 'ce'].includes(V.sub) ? b('Seguir', 'guardar-cliente') : V.sub ? '' : V.cli ? b(`Seguir con ${nombre(V.cli.n)}`, 'cobrar') : exigeNombre() ? '' : b('Seguir sin nombre', 'sin-nombre'),
    pago: () => V.sub === 'otrom' ? b('Recibir', 'recibir', !Number(V.teclas)) : V.sub === 'parte' ? b('Seguir', 'parte-ok', !parteBien()) : V.sub === 'tar' ? b('Ya pasó', 'entro') : ['qr', 'tra'].includes(V.sub) ? b(RED.no ? 'Ya pagó' : 'Ya llegó el pago', 'entro') : '',
    vendedor: () => V.vend.length && !V.sub ? b('Confirmar venta', 'confirmar') : '',
    listo: () => b('Nueva venta', 'nueva'),
  }[V.paso]();
  return `<div class="acts">${otros}${sigue}</div>`;
}

// ---------- Piezas de las pantallas ----------
const quedan = (n) => n === 1 ? 'Queda 1' : n ? `Quedan ${n}` : 'No queda';
const enOtras = (v) => { const xs = [[1, 'Miraflores'], [2, 'San Isidro']].filter(([k]) => v.st[k]).map(([k, t]) => `${v.st[k]} en ${t}`); return xs.length ? `Hay ${lista(xs)}` : 'No queda en ninguna tienda'; };
const ficha = (p, v) => { const n = v.st[CEN]; return `<button class="opc" type="button" data-elige="${p.id}" data-k="${p.v.indexOf(v)}"${n ? '' : ' disabled'}>${ico(p.cat, 'ico--l')}<span><b>${nombreV(p, v)}</b><small>${n ? quedan(n) : enOtras(v)}</small></span><em>${S(v.pub)}</em></button>`; };
const buscador = () => `<div class="busca">${linea(ICONOS.buscar)}<label><span class="sr">Buscar producto</span><input type="text" id="q" value="${esc(V.sub === 'lista' && V.voz === undefined ? V.q : '')}" placeholder="Escribe el producto" autocomplete="off"></label></div>`;
const sinLector = () => boton(`${linea(ICONOS.buscar)}Buscar`, 'a-busca') + boton(`${linea(ICONOS.hablar)}Hablar`, 'hablar', 'btn--sec', 'aria-label="Hablar, mantén presionado"');
const oido = () => `<div class="oido" role="status">${linea(ICONOS.hablar)}<p>${V.voz ? `«${V.voz[0].toUpperCase()}${V.voz.slice(1)}»` : 'No te entendí. Mantén «Hablar» y repite.'}</p>${!V.voz ? boton('Hablar', 'hablar') : V.sub === 'lista' ? '' : boton('Deshacer', 'deshacer')}</div>`;
const cifras = (dice, n, mal) => `<div class="monto${mal ? ' monto--mal' : ''}"><b>${n}</b><span role="status">${dice}</span></div>`;
// Una persona a la vez pone su PIN: vendedor, o supervisor para un descuento o un bloqueo
const intentos = () => { const q = 5 - V.fallos; return V.fallos ? `PIN incorrecto, te ${q === 1 ? 'queda 1 intento' : `quedan ${q} intentos`}` : ''; };
const pidePin = (n, baja, quien, botones, otra = '') => `<h1>${nombre(n)}, pon tu PIN${otra}</h1>${baja ? `<p class="baja">${baja}</p>` : ''}<div class="dosc"><div class="solo">${quien}${puntos(V.teclas.length, V.fallos && !V.teclas)}<p class="pide" role="alert">${intentos()}</p></div>${teclado()}</div>${acts(botones)}`;
// Supervisor: se elige por su fotocheck, que dice hasta cuánto aprueba. Aprueba con su PIN o escaneando su fotocheck (RF-SEC-06)
const pinJefe = (baja, salir, pct = 0, mas = '') => pidePin(JEFES[V.jefe][0], baja, `<div class="jefes" role="radiogroup" aria-label="Quién aprueba">${JEFES.map(([n, l], k) => `<button type="button" role="radio" aria-checked="${k === V.jefe}" data-jefe="${k}"${pct > l ? ' disabled' : ''}>${fotocheck(n, pct ? `${pct > l ? 'Solo hasta' : 'Hasta'} ${l} %` : '', pct > l ? 'foto--no' : '')}</button>`).join('')}</div>`, `${boton('Cancelar', salir)}${mas}${boton(`${linea(ICONOS.escanear)}Escanear fotocheck`, 'fotocheck-jefe')}`);
const campo = (t, k, pide, formato, largo) => `<label class="campo"><span class="campo__label">${t}</span><input type="text" data-campo="${k}" autocomplete="off" maxlength="${largo}" data-pide="${pide}" data-formato="${formato}"></label>`;
const persona = (x) => `<button type="button" data-quien="${x.u}">${fotocheck(x.n, x.bloqueado ? 'Bloqueado' : '', x.bloqueado ? 'foto--no' : '', x.bloqueado ? 'no' : '')}</button>`;
const rucValido = (r) => /^(10|15|17|20)\d{9}$/.test(r) && (11 - [...r.slice(0, 10)].reduce((s, d, i) => s + d * [5, 4, 3, 2, 7, 6, 5, 4, 3, 2][i], 0) % 11) % 10 === Number(r[10]);
// Documento del cliente: los números caen dentro del dibujo del DNI o de la ficha del RUC
const documento = (f, t) => `<div class="dni${f ? ' dni--ruc' : ''}"><b>${f ? 'RUC' : 'DNI'}</b><div class="dni__f">${trazo(f ? '<path d="M8 42V12L24 5L40 12V42Z"/><path d="M16 18H20M28 18H32M16 26H20M28 26H32M20 42V34H28V42"/>' : PASOS.cliente[1])}<i></i><i></i><i></i></div><div class="casi" role="img" aria-label="${plural(t.length, 'número escrito', 'números escritos')}">${Array.from({ length: f ? 11 : 8 }, (_, i) => `<i${i === t.length ? ' class="ahora"' : ''}>${t[i] || ''}</i>`).join('')}</div></div>`;
const abono = () => `<div class="abono" role="img" aria-label="Pagado ${soles(recibido())} de ${soles(total())}">${V.pagos.map(([m, c]) => `<i style="width:${c / total() * 100}%;background:var(--${MEDIOS[m][1]})">${MEDIOS[m][0]} ${S(c)}</i>`).join('')}</div>`;
const cobroFuera = (t, dib, no) => `<h1>${t}</h1>${RED.no && V.sub !== 'tar' ? '<p class="baja">Mira el pago en el celular del cliente.</p>' : ''}<div class="fuera">${dib}${V.sub === 'tar' ? '' : `<strong>${S(V.parcial || falta())}</strong>`}</div>${acts(`${boton('Volver', 'a-pago')}${V.parcial ? '' : boton('Paga solo una parte', 'parte')}${no}`)}`;
const quienAprueba = () => !V.pct ? 'Mueve la regla o toca un límite.' : V.pct <= MIO ? 'Lo puedes dar tú.' : `Lo aprueba ${JEFES.slice(aprueba(V.pct)).map(([n]) => nombre(n)).join(' o ')}.`;

// ---------- Pantallas: una pregunta en cada una ----------
const PANTALLAS = {
  productos() {
    const i = V.items[V.foco];
    if (RED.agotada) return `<div class="vacio"><span class="bola bola--suave">${linea(ICONOS.candado)}</span><h1>Espera a que vuelva internet</h1><p class="baja">Esta caja ya usó todas sus boletas sin internet.</p></div>`;
    if (!i) return `${V.voz === undefined ? '' : oido()}<h1>Escanea el producto</h1><button class="lee" type="button" data-acc="lee" aria-label="Simular el lector">${dibujoLector()}</button><div class="acts">${sinLector()}</div>`;
    const menos = i.pct ? `${i.pct} % menos${i.aprobo ? `, aprobó ${i.aprobo}` : ''}` : i.q > 1 ? `${i.q} a ${S(i.v.pub)}` : '';
    return `${V.aviso ? aviso(V.aviso) : V.solto ? aviso(`Pasaron 15 minutos y el ${prod(V.solto).n} salió de la venta. Escanéalo otra vez.`, 'ate') : V.voz !== undefined ? oido() : `<div class="arriba"><h1>¿Algo más?</h1>${sinLector()}</div>`}
      <section class="empaque ico--${raizDe(i.p.cat)}" data-producto="${i.p.id}">${dibujo(i.p.cat)}<div class="pega"><h2>${nombreV(i.p, i.v)}</h2><strong>${S(neto(i))}</strong>${menos ? `<p class="pega__m">${menos}</p>` : ''}${barras(i.v.ean)}<p>${i.serie ? serieDe(i) : i.v.ean}</p></div></section>
      ${acts(`${i.p.serie === 'no' ? `<div class="cant" role="group" aria-label="Cantidad"><button type="button" data-acc="menos" aria-label="Uno menos"${i.q < 2 ? ' disabled' : ''}>${linea(ICONOS.menos)}</button><b data-cant>${i.q}</b><button type="button" data-acc="mas" aria-label="Uno más"${i.q >= i.v.st[CEN] ? ' disabled' : ''}>${linea(ICONOS.mas)}</button></div>` : ''}${boton('Descuento', 'descuento')}${boton('Quitar', 'quitar')}`)}`;
  },
  busca() { return `<h1>¿Qué lleva?</h1>${buscador()}<div class="cats">${['cel', 'comp', 'acc', 'aud'].map((x) => `<button class="ico--${x}" type="button" data-cat="${x}">${dibujo(x)}${CAT[x].n}</button>`).join('')}</div>${acts(boton('Volver', 'volver'))}`; },
  lista() {
    const q = norm(V.q).split(' ').filter(Boolean), todosP = PRODUCTOS.filter((p) => p.activo).flatMap((p) => p.v.filter((v) => v.pub).map((v) => [p, v]));
    const xs = todosP.filter(([p, v]) => V.q ? q.every((t) => norm(`${nombreV(p, v)} ${v.sku} ${v.ean}`).includes(t)) : raizDe(p.cat) === V.cat).sort((a, b) => !!b[1].st[CEN] - !!a[1].st[CEN]).slice(0, 8);
    return `${V.voz ? oido() : V.q ? buscador() : ''}${xs.length ? `<h1>${V.voz ? '¿Cuál?' : V.q ? plural(xs.length, 'producto', 'productos') : CAT[V.cat].n}</h1><div class="opcs">${xs.map(([p, v]) => ficha(p, v)).join('')}</div>` : `<div class="vacio"><span class="bola bola--suave">${linea(ICONOS.buscar)}</span><h1>No hay «${esc(V.q)}»</h1><p class="baja">Prueba con la marca o escanea la caja.</p></div>`}${acts(boton('Volver', V.voz ? 'volver' : 'a-busca'))}`;
  },
  imei() {
    const p = prod(V.pide), que = p.serie === 'serie' ? 'Serie' : 'IMEI', otro = (IMEIS[p.id] || ['0000'])[0];
    return `${V.mal ? `<h1>Ese ${p.n} es de Miraflores</h1><p class="baja">Usa el de esta tienda: su ${que} termina en <b>${otro.replace(/ /g, '').slice(-4)}</b>.</p>` : `<h1>Ahora escanea su ${que === 'IMEI' ? 'IMEI' : 'serie'}</h1><p class="baja">Está en la caja del ${p.n}.</p>`}<button class="lee" type="button" data-acc="lee-imei" aria-label="Simular el lector">${dibujoLector(p.cat, que)}</button>${acts(boton('Cancelar', 'volver'))}`;
  },
  // La regla del descuento: las marcas son los límites de cada persona (RF-SEC-05)
  descuento() {
    const i = V.items[V.foco], marcas = [['Tú', MIO], ...JEFES.map(([n, l]) => [nombre(n), l])];
    return `<h1>¿Cuánto descuento?</h1><div class="queda">${ico(i.p.cat, 'ico--l')}<p>${nombreV(i.p, i.v)}<s id="antes"${V.pct ? '' : ' hidden'}>${S(i.v.pub * i.q)}</s></p><strong id="queda">${S(conPct(i, V.pct))}</strong></div>
      <div class="dcto"><button type="button" data-mueve="-1" aria-label="Uno por ciento menos">${linea(ICONOS.menos)}</button><div class="reg${V.pct > MIO ? ' reg--pide' : ''}" style="--p:${V.pct / MAXIMO}"><output id="pct">${V.pct} %</output><div class="reg__t" aria-hidden="true">${Array.from({ length: MAXIMO + 1 }, (_, n) => `<i${marcas.some(([, l]) => l === n) ? ' class="lim"' : ''}></i>`).join('')}</div><input type="range" id="regla" min="0" max="${MAXIMO}" value="${V.pct}" aria-label="Descuento" aria-valuetext="${V.pct} %">${marcas.map(([n, l]) => `<button type="button" data-pct="${l}" style="--x:${l / MAXIMO}"><b>${l} %</b>${n}</button>`).join('')}</div><button type="button" data-mueve="1" aria-label="Uno por ciento más">${linea(ICONOS.mas)}</button></div>
      <p class="quien" id="aprueba" role="status">${quienAprueba()}</p>${acts(`${boton('Volver', 'volver')}${i.pct ? boton('Quitar descuento', 'sin-pct') : ''}`)}`;
  },
  supervisor() { const i = V.items[V.foco], l = JEFES[0][1]; return pinJefe(`Para dar ${V.pct} % y dejar el ${i.p.n} en ${S(conPct(i, V.pct))}.`, 'descuento', V.pct, V.pct > l ? boton(`Bajar a ${l} %`, 'bajar') : ''); },

  // ---------- Cliente ----------
  cliente() {
    const f = V.comp === 'Factura', mal = f && V.teclas.length === 11 && !rucValido(V.teclas);
    return `<h1>${f ? '¿Cuál es el RUC?' : '¿Cuál es el DNI?'}</h1><div class="dosc"><div class="docu">${documento(f, V.teclas)}${f ? `<p class="pide" role="alert">${mal ? 'Ese RUC está mal escrito' : ''}</p>` : boton(`${linea(ICONOS.camara)}Usar la cámara`, 'camara')}</div>${teclado()}</div>
      ${acts(f ? boton('Es boleta', '', 'btn--sec', 'data-comp="Boleta"') : boton('Es factura', '', 'btn--sec', 'data-comp="Factura"') + boton('No tiene DNI', 'sin-dni'))}`;
  },
  camara() { return `<h1>Pon el DNI frente a la cámara</h1><button class="visor" type="button" data-acc="lee-dni" aria-label="Simular la cámara">${documento(false, '')}</button>${acts(boton('Escribir el DNI', 'a-cliente'))}`; },
  nuevo() {
    const f = V.comp === 'Factura';
    return `<h1>${f ? '¿Cómo se llama la empresa?' : '¿Cómo se llama?'}</h1><p class="baja">Es su primera compra, con ${f ? 'RUC' : 'DNI'} ${V.teclas}.</p><form class="datos-c">${f ? campo('Razón social', 'n', 'Escribe la razón social.', 'titulo', 120) + campo('Dirección', 'dir', 'Escribe la dirección.', 'direccion', 160) : campo('Nombre completo', 'n', 'Escribe el nombre completo.', 'nombre', 80)}</form>${acts(boton('Volver', 'a-cliente'))}`;
  },
  ce() { return `<h1>¿Qué documento tiene?</h1><form class="datos-c"><div class="cual" role="radiogroup" aria-label="Documento">${['Carné de extranjería', 'Pasaporte'].map((x, i) => `<button type="button" role="radio" aria-checked="${!i}" data-docu="${x}">${x}</button>`).join('')}</div>${campo('Número', 'doc', 'Escribe el número del documento.', 'documento', 12)}${campo('Nombre completo', 'n', 'Escribe el nombre completo.', 'nombre', 80)}</form>${acts(boton('Volver', 'a-cliente'))}`; },

  // ---------- Pago ----------
  pago() {
    const ya = V.pagos.length;
    return `${aviso(V.aviso)}<h1>${ya ? `Faltan ${S(falta())}` : '¿Cómo paga?'}</h1>${ya ? abono() : ''}<div class="medios">${Object.entries(MEDIOS).map(([k, [n, c]]) => `<button type="button" data-medio="${k}" style="background:var(--${c})">${dibujoMedio(k)}<span>${n}${RED.no && ['qr', 'tra'].includes(k) ? '<small>Se revisa después</small>' : ''}</span></button>`).join('')}</div>${ya && !yaEntro().length ? acts(boton('Empezar el pago otra vez', 'sin-pagos')) : ''}`;
  },
  efe() {
    const t = falta(), redondo = [...new Set([1000, 5000, 10000, 20000].map((b) => Math.ceil(t / b) * b))].filter((x) => x > t).slice(0, 3);
    return `<h1>¿Con cuánto paga?</h1><div class="billes">${[t, ...redondo].map((x, i) => `<button type="button" data-da="${x}"><b>${i ? nbsp(`S/ ${monto(x / 100)}`) : 'Justo'}</b><span>${i ? `Vuelto ${S(x - t)}` : S(t)}</span></button>`).join('')}</div>${acts(`${boton('Volver', 'a-pago')}${boton('Otro monto', 'otro-monto')}`)}`;
  },
  otrom() {
    const t = falta(), da = Number(V.teclas) * 100;
    return `<h1>¿Con cuánto paga?</h1><div class="dosc">${cifras(V.rojo ? V.rojo : !da ? '' : da < t ? `Faltarían ${S(t - da)}` : `Vuelto ${S(da - t)}`, nbsp(`S/ ${monto(Number(V.teclas) || 0)}`), V.rojo)}${teclado()}</div>${acts(boton('Volver', 'a-efectivo'))}`;
  },
  tar() { return cobroFuera('Pasa la tarjeta', dibujoTerminal(S(V.parcial || falta())), boton('No pasó', 'no-paso')); },
  qr() { return cobroFuera('Que escanee este QR', dibujoQr(), ''); },
  tra() { return cobroFuera('Que transfiera a esta cuenta', '<dl class="cta"><dt>BCP, soles</dt><dd>000-0000000-0-00</dd><dt>Desde otro banco</dt><dd>002-000-000000000000-00</dd><dt>A nombre de</dt><dd>Tech Solutions</dd></dl>', ''); },
  parte() {
    const n = Number(V.teclas) * 100, mal = n >= falta();
    return `<h1>¿Cuánto paga con ${MEDIOS[V.con][0]}?</h1><div class="dosc">${cifras(V.rojo || mal ? V.rojo || 'Pon menos que el total' : n ? `Faltarían ${S(falta() - n)}` : '', nbsp(`S/ ${monto(Number(V.teclas) || 0)}`), V.rojo || mal)}${teclado()}</div>${acts(boton('Volver', 'a-pago'))}`;
  },

  // ---------- Vendedor ----------
  vendedor() {
    if (!V.vend.length) return `${aviso(V.aviso)}<h1>¿Quién vendió?</h1><p class="baja">Toca tu foto o escanea tu fotocheck.</p><div class="gente">${VENDEN.map(persona).join('')}</div>`;
    const dos = V.vend.length > 1;
    return `<h1>${dos ? 'Vendieron dos' : `Vendió ${nombre(quienEs(V.vend[0]).n)}`}</h1><div class="vendio">${V.vend.map((u, i) => `<div>${fotocheck(quienEs(u).n, '', dos ? '' : 'foto--xl', 'ok')}${dos ? `<p><strong data-parte>${i ? 100 - V.parte : V.parte} %</strong><button class="link" type="button" data-fuera="${u}">Quitar</button></p>` : ''}</div>`).join('')}</div>
      ${dos ? `<label class="repa"><span>Mueve para repartir la comisión</span><input type="range" min="10" max="90" step="10" value="${V.parte}" id="parte"></label>` : ''}${acts(dos ? '' : boton('Vendió alguien más', 'otro'))}`;
  },
  otro() { return `<h1>¿Quién más vendió?</h1><p class="baja">Toca tu foto o escanea tu fotocheck.</p><div class="gente">${VENDEN.filter((x) => !V.vend.includes(x.u)).map(persona).join('')}</div>${acts(boton('Volver', 'a-vendedor'))}`; },
  pin() {
    const x = quienEs(V.quien);
    if (x.bloqueado) return `<h1>${nombre(x.n)} no puede poner su PIN</h1><p class="baja">Falló 5 veces. Un supervisor puede desbloquear su PIN.</p><div class="vendio"><div>${fotocheck(x.n, '', 'foto--xl foto--no', 'no')}</div></div>${acts(`${boton('Volver', 'a-vendedor')}${boton('Llamar a un supervisor', 'a-soltar', 'btn--pri sigue')}`)}`;
    return pidePin(x.n, V.cayo ? 'Se fue internet.' : V.cambio ? 'Cambió la venta.' : '', fotocheck(x.n, '', 'foto--xl'), boton('No soy yo', 'a-vendedor'), V.cayo || V.cambio ? ' otra vez' : '');
  },
  soltar() { return pinJefe(`Para desbloquear a ${nombre(quienEs(V.quien).n)}.`, 'a-vendedor'); },   // RF-SEC-14: cada supervisor con su propio PIN
  lead() { const l = LEAD.julia; return `<h1>¿El cliente es ${l.n}?</h1><p class="baja">Hoy le escribió a Diego por ${CANALES[l.canal][0]} por este monitor.</p><div class="escribio">${sello(l.canal, 'sello--l')}${tarjeta(l)}</div>${acts(`${boton('No es', 'lead-no')}${boton(`Sí, es ${primero(l)}`, 'lead-si', 'btn--pri sigue')}`)}`; },

  // ---------- Entrega ----------
  listo() {
    const doc = V.comp.toLowerCase();
    return `${V.papel ? `<div class="banner banner--ate avisa" role="alert"><p>La impresora no tiene papel.</p>${boton('Imprimir otra vez', 'imprimir')}</div>` : V.sunat ? aviso(`SUNAT no responde. La ${doc} se enviará sola más tarde.`, 'info') : ''}
      <div class="final"><div>${vuelto() ? `<h1>Entrega el vuelto</h1><strong class="gran" data-vuelto>${S(vuelto())}</strong>` : '<h1 class="gran">Venta lista</h1>'}</div>${vuelto() ? dibujoVuelto() : dibujoBolsa()}</div>
      <h2>${RED.no ? `La ${doc} se enviará sola cuando vuelva internet` : V.enviada ? `Enviada a ${V.enviada}` : `¿Enviar la ${doc}?`}</h2>${acts(`${RED.no ? '' : boton(`${sello('wsp')}WhatsApp`, 'enviar') + boton('Correo', 'correo')}${V.papel ? '' : boton('Reimprimir', 'imprimir')}`)}`;
  },
};

// ---------- Diálogos ----------
const DIALOGOS = {
  borrar: () => mostrarDialogo(caja('¿Borrar esta venta?', `<p>${V.items.length > 1 ? `Se quitan los ${V.items.length} productos.` : 'Se quita el producto.'}</p><div class="dialog__acts"><button class="btn btn--falla" type="button" data-ok>Borrar venta</button><button class="btn btn--sec" type="button" data-cerrar>Seguir vendiendo</button></div>`), () => { V = nueva(); pintar(); }),
  cobrado: () => { const c = yaEntro().reduce((s, [, m]) => s + m, 0); mostrarDialogo(caja(`Ya se cobraron ${S(c)}`, `<p>Para cambiar la venta, primero devuelve ese pago al cliente.</p><div class="dialog__acts"><button class="btn btn--pri" type="button" data-cerrar>Dejar la venta igual</button><button class="btn btn--sec" type="button" data-ok>Ya lo devolví</button></div>`), () => { V.vend = []; sinPagos(); ir('productos'); }); },
  enviar: (correo) => mostrarDialogo(caja(`Enviar la ${V.comp.toLowerCase()} por ${correo ? 'correo' : 'WhatsApp'}`, `<label class="campo"><span class="campo__label">${correo ? 'Correo del cliente' : 'Celular'}</span><input type="text" inputmode="${correo ? 'email' : 'numeric'}" id="destino" data-pide="${correo ? 'Escribe el correo.' : 'Escribe el celular.'}" data-formato="${correo ? 'correo' : 'celular'}" value="${!correo && V.cli && V.cli.tel || ''}"></label><div class="dialog__acts"><button class="btn btn--pri" type="button" data-ok>Enviar</button><button class="btn btn--sec" type="button" data-cerrar>Cancelar</button></div>`), () => { V.enviada = esc($('#destino').value.trim()); pintar(); }),
};

// ---------- Pintar y tocar ----------
let antes = '';
function pintar() {
  const p = PANTALLAS[V.sub] || PANTALLAS[V.paso], donde = `${V.paso},${V.sub},${V.quien}`, otra = antes && antes !== donde;
  const foco = pantalla.contains(document.activeElement) ? document.activeElement.dataset : {};
  Object.assign(pantalla.dataset, { paso: V.paso, sub: V.sub });
  pantalla.innerHTML = `${cabecera()}<div class="cuerpo${otra && antes.split(',')[0] !== V.paso ? ' imprime' : ''}">${camino()}<main class="esc2">${p()}</main></div>${boleta()}${porEnviar()}${otras()}<div class="scrim" id="dlg" hidden></div>`;
  const h = $('.esc2 h1'); if (h) h.tabIndex = -1;
  if (otra && h) h.focus({ preventScroll: true });          // pantalla nueva: el lector de pantalla empieza por la pregunta
  else if (foco.tecla || foco.acc) { const el = $(foco.tecla ? `[data-tecla="${foco.tecla}"]` : `.acts [data-acc="${foco.acc}"]`); if (el) el.focus({ preventScroll: true }); }
  antes = donde;
  if ($('.datos-c')) vigilar($('.datos-c'), $('.sigue'));
  if (V.paso === 'listo' && !V.reloj) { const esta = V; V.reloj = setTimeout(() => { esta.callado = true; if (V === esta) $('.cami').outerHTML = camino(); }, 8000); }
}
function jefeAprueba() {
  if (V.sub === 'soltar') { quienEs(V.quien).bloqueado = ''; return ir('vendedor', 'pin', { fallos: 0 }); }
  Object.assign(V.items[V.foco], { pct: V.pct, aprobo: JEFES[V.jefe][0] }); cambioVenta(); ir('productos', '', { fallos: 0 });
}
function alCompletar() {                                    // el teclado avanza solo cuando el número está completo
  const t = V.teclas;
  if (V.paso === 'cliente' && !V.sub) {
    const c = V.comp === 'Boleta' ? t.length === 8 && CLIENTES.maria : t.length === 11 && rucValido(t) && CLIENTES.andes;
    if (!c) return false;
    if (t === c.doc) { V.cli = c; cobrar(); } else ir('cliente', 'nuevo', { teclas: t });
    return true;
  }
  if (t.length < 6 || !['pin', 'supervisor', 'soltar'].includes(V.sub)) return false;
  if (t === '000000') {                                     // PIN incorrecto de prueba
    V.fallos += 1; V.teclas = '';
    if (V.fallos < 5) return false;
    if (V.sub === 'pin') { quienEs(V.quien).bloqueado = '10:20'; return false; }
    return ir(V.paso, '', { fallos: 0, aviso: `${nombre(JEFES[V.jefe][0])} falló 5 veces. Llama a otro supervisor.` }), true;
  }
  if (V.sub !== 'pin') return jefeAprueba(), true;
  V.vend.push(V.quien); Object.assign(V, { parte: 50, cambio: false, cayo: false });
  const pregunta = V.vend[0] === 'dramos' && V.vend.length === 1 && !V.cli && !V.preguntado && V.items.some((i) => i.p.id === 'lg24');
  if (pregunta) V.preguntado = true;
  return ir('vendedor', pregunta ? 'lead' : '', { fallos: 0 }), true;
}
function darPct(n) {
  if (n > MIO) return ir('productos', 'supervisor', { pct: n, jefe: aprueba(n), fallos: 0 });
  Object.assign(V.items[V.foco], { pct: n, aprobo: '' }); cambioVenta(); ir('productos');
}
function moverRegla(n) {                                    // sin volver a pintar: no se corta el arrastre
  V.pct = Math.min(MAXIMO, Math.max(0, n));
  const i = V.items[V.foco], r = $('#regla'), b = $('.sigue');
  r.value = V.pct; r.setAttribute('aria-valuetext', `${V.pct} %`);
  $('.reg').style.setProperty('--p', V.pct / MAXIMO); $('.reg').classList.toggle('reg--pide', V.pct > MIO);
  $('#pct').textContent = `${V.pct} %`; $('#queda').textContent = S(conPct(i, V.pct)); $('#antes').hidden = !V.pct; $('#aprueba').textContent = quienAprueba();
  b.textContent = textoPct(); apagar(b, !V.pct); $('#aprueba').classList.remove('quien--mal'); r.removeAttribute('aria-invalid');
}
const pideDescuento = () => { $('#aprueba').textContent = 'Elige cuánto descuento dar.'; $('#aprueba').classList.add('quien--mal'); $('#regla').setAttribute('aria-invalid', 'true'); $('#regla').focus(); };
// Con el teclado de la caja no hay campo donde escribir: el monto sale en rojo con su frase
const enRojo = (t) => { V.rojo = t; pintar(); };
const cerrarHojas = () => { const b = { hoja: '.tot', cola: '[data-acc="cola"]', otras: '[data-acc="otras"]' }[($('.hoja:not([hidden])') || {}).id], de = b && $(b); V.ver = false; RED.cola = false; RED.mas = false; $$('.hoja').forEach((x) => { x.hidden = true; }); if (de) de.focus(); };
const abrirHoja = (id) => { $(id).hidden = false; $(`${id} [data-acc="cerrar"]`).focus(); };
const ACCIONES_V = {
  cobrar, borrar: () => yaEntro().length ? DIALOGOS.cobrado() : DIALOGOS.borrar(), nueva: () => { V = nueva(); pintar(); },
  lee: () => { const id = LECTOR[leidos % LECTOR.length]; leidos += 1; V.mal = false; elegir(id); },
  'lee-imei': () => V.mal ? ir('productos', 'imei', { mal: false }) : agregar(V.pide, V.k),
  volver: () => ir('productos', '', { q: '' }), 'a-cliente': () => ir('cliente'), 'a-pago': () => ir('pago', '', { parcial: 0 }), 'a-vendedor': () => ir('vendedor', '', { fallos: 0 }),
  mas: () => { V.items[V.foco].q += 1; cambioVenta(); pintar(); }, menos: () => { V.items[V.foco].q -= 1; cambioVenta(); pintar(); },
  quitar: () => { V.items.splice(V.foco, 1); cambioVenta(); ir('productos', '', { foco: Math.max(0, V.items.length - 1) }); },
  deshacer: () => { V.items.pop(); cambioVenta(); ir('productos', '', { foco: Math.max(0, V.items.length - 1) }); },
  descuento: () => ir('productos', 'descuento', { pct: V.sub === 'supervisor' ? V.pct : V.items[V.foco].pct, fallos: 0 }), 'sin-pct': () => darPct(0), 'dar-pct': () => V.pct ? darPct(V.pct) : pideDescuento(), bajar: () => darPct(JEFES[0][1]), 'fotocheck-jefe': jefeAprueba,
  ver: () => { V.ver = true; abrirHoja('#hoja'); }, cola: () => { RED.cola = true; abrirHoja('#cola'); }, otras: () => { RED.mas = true; abrirHoja('#otras'); }, cerrar: cerrarHojas,
  'a-busca': () => ir('productos', 'busca', { q: '' }), camara: () => ir('cliente', 'camara'), 'otro-monto': () => ir('pago', 'otrom'), 'a-efectivo': () => ir('pago', 'efe'),
  hablar: () => { agregar('cable', 0, 2); V.voz = 'agrega dos cables'; pintar(); },
  'lee-dni': () => { V.cli = CLIENTES.maria; cobrar(); }, 'sin-dni': () => ir('cliente', 'ce'), 'sin-nombre': () => { V.cli = null; ir(falta() ? 'pago' : 'vendedor'); },
  'guardar-cliente': () => { const d = (k) => { const el = $(`[data-campo="${k}"]`); return el ? el.value.trim() : ''; }; V.cli = { n: esc(d('n')), t: V.comp === 'Factura' ? 'RUC' : V.sub === 'ce' ? $('[data-docu][aria-checked="true"]').dataset.docu : 'DNI', doc: esc(d('doc') || V.teclas) }; cobrar(); },
  recibir: () => Number(V.teclas) ? pagar('efe', Number(V.teclas) * 100) : enRojo('Escribe con cuánto paga'), entro: () => { const m = V.parcial || falta(), k = V.sub; V.parcial = 0; pagar(k, m); },
  'no-paso': () => ir('pago', '', { parcial: 0, aviso: 'La tarjeta no pasó. Elige otra forma de pago.' }),
  parte: () => ir('pago', 'parte', { con: V.sub }), 'parte-ok': () => { const n = Number(V.teclas) * 100; if (parteBien()) ir('pago', V.con, { parcial: n }); else enRojo(n ? 'Pon menos que el total' : 'Escribe cuánto paga'); }, 'sin-pagos': () => { sinPagos(); ir('pago'); },
  otro: () => ir('vendedor', 'otro'), 'a-soltar': () => ir('vendedor', 'soltar', { jefe: 0, fallos: 0 }), 'lead-si': () => { V.lead = 'julia'; ir('vendedor'); }, 'lead-no': () => ir('vendedor'),
  confirmar: () => {
    if (RED.no) { COLA.unshift(['10:20', V.items.length > 1 ? `${nombreV(V.items[0].p, V.items[0].v)} y ${V.items.length - 1} más` : nombreV(V.items[0].p, V.items[0].v), total()]); quedanSinRed -= 1; }
    ir('listo');
  }, enviar: () => DIALOGOS.enviar(), correo: () => DIALOGOS.enviar(true), imprimir: () => { V.papel = false; pintar(); },
};
function teclear(k) {
  const tope = ['pin', 'supervisor', 'soltar'].includes(V.sub) ? 6 : V.paso === 'cliente' ? (V.comp === 'Factura' ? 11 : 8) : 5;
  V.teclas = k === 'b' ? V.teclas.slice(0, -1) : V.teclas.length < tope ? V.teclas + k : V.teclas;
  V.rojo = '';
  if (!alCompletar()) pintar();
}
pantalla.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled || b.closest('#dlg')) return;
  const d = b.dataset;
  if (d.tecla) teclear(d.tecla);
  else if (d.paso) {
    if (d.paso === V.paso && !V.sub) return;
    if (d.paso !== 'vendedor' && yaEntro().length) return DIALOGOS.cobrado();
    if (d.paso !== 'vendedor') V.vend = [];                 // CU-17-E30: al volver, el PIN se pide de nuevo
    if (d.paso === 'pago') sinPagos();
    ir(d.paso);
  } else if (d.foco) { if (yaEntro().length) return DIALOGOS.cobrado(); V.vend = []; ir('productos', '', { foco: Number(d.foco) }); }
  else if (d.elige) elegir(d.elige, Number(d.k));
  else if (d.cat) ir('productos', 'lista', { cat: d.cat, q: '' });
  else if (d.pct) moverRegla(Number(d.pct));
  else if (d.mueve) moverRegla(V.pct + Number(d.mueve));
  else if (d.jefe) { Object.assign(V, { jefe: Number(d.jefe), teclas: '', fallos: 0 }); pintar(); }
  else if (d.comp) ir('cliente', '', { comp: d.comp, cli: null });
  else if (d.docu) $$('[data-docu]').forEach((x) => x.setAttribute('aria-checked', x === b));
  else if (d.medio) ir('pago', d.medio, { parcial: 0 });
  else if (d.da) pagar('efe', Number(d.da));
  else if (d.quien) ir('vendedor', 'pin', { quien: d.quien, fallos: 0 });
  else if (d.fuera) { V.vend = V.vend.filter((u) => u !== d.fuera); pintar(); }
  else if (d.acc && ACCIONES_V[d.acc]) ACCIONES_V[d.acc]();
});
document.addEventListener('keydown', (e) => {
  const hoja = $('.hoja:not([hidden])');
  if (hoja) { if (e.key === 'Escape') cerrarHojas(); return; }
  if (!$('.tecl') || !$('#dlg').hidden || e.target.matches('input') || e.ctrlKey || e.altKey || e.metaKey) return;
  if (/^\d$/.test(e.key)) teclear(e.key); else if (e.key === 'Backspace') teclear('b');
});
pantalla.addEventListener('input', (e) => {
  if (e.target.id === 'parte') { V.parte = Number(e.target.value); $$('[data-parte]').forEach((x, i) => { x.textContent = `${i ? 100 - V.parte : V.parte} %`; }); }
  if (e.target.id === 'regla') moverRegla(Number(e.target.value));
  if (e.target.id === 'q') {                                // busca mientras se escribe
    const q = e.target.value; V.voz = undefined; V.solto = '';
    Object.assign(V, { q, sub: q.trim() ? 'lista' : 'busca' }); pintar(); const i = $('#q'); i.value = q; i.focus(); i.setSelectionRange(q.length, q.length);
  }
});
pantalla.addEventListener('submit', (e) => e.preventDefault());
pintar();
if (cfg.dlg) DIALOGOS[cfg.dlg]();
