// Garantías en el ERP web. Usa admin.js, catalogo-dibujos.js y base.js.
const HOY = '2027-06-10';
const dia = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fechaLarga = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MES[m - 1]} ${y}`; };
const fechaCorta = (iso) => iso.split('-').reverse().join('/');
const limpio = (s) => norm(s).replace(/[^0-9a-z]/g, '');

// t = pestaña; ext = días sumados por reparación; h = historial, lo más nuevo primero
const GARANTIAS = [
  { id: 'a55', t: 'clientes', n: 'Galaxy A55 256 GB', cat: 'cel', serie: 'IMEI 352104 11 870990 2', cli: 'María Huamán', doc: '45120987', tel: '987 210 334', boleta: 'B001-00012874', ini: '2026-06-28', fin: '2027-06-28', prov: ['Intcomex', '2027-09-15'], h: [] },
  { id: 'lenovo', t: 'clientes', n: 'Lenovo IdeaPad Slim 5 i5', cat: 'lap', serie: 'Serie PF4X8K2M', cli: 'Inversiones Andinas SAC', doc: '20601234567', tel: '999 410 256', boleta: 'F001-00003310', ini: '2026-07-02', fin: '2027-07-02', prov: ['Deltron', '2027-08-01'], h: [] },
  { id: 'redmi', t: 'clientes', n: 'Redmi Note 13 Pro', cat: 'cel', serie: 'IMEI 359871 02 554003 5', cli: 'Luis Quispe', doc: '70881245', tel: '956 118 402', boleta: 'B001-00013902', ini: '2027-01-15', fin: '2028-01-15', prov: ['Intcomex', '2028-02-20'], orden: 'OS-2027-0405', h: [['08/06/2027', 'Reclamo en el taller', 'Se reinicia solo. Orden OS-2027-0405.']] },
  { id: 'x13t', t: 'clientes', n: 'Xiaomi 13T 256 GB', cat: 'cel', serie: 'IMEI 861204 06 330871 4', cli: 'Carmen Solís', doc: '41907765', tel: '944 703 118', boleta: 'B001-00013120', ini: '2026-08-14', fin: '2027-08-20', ext: 6, prov: ['Intcomex', '2027-09-30'], h: [['22/04/2027', 'Reparado en garantía', 'Cambio de cámara. Sumó 6 días. Orden OS-2027-0301.'], ['12/11/2026', 'Reclamo rechazado', 'Pantalla rota por golpe, con 2 fotos. Orden OS-2026-0874.']] },
  { id: 'airpods', t: 'clientes', n: 'AirPods Pro (2.ª gen.)', cat: 'par', serie: 'Serie GX7QH2K9', cli: 'Paola Medina', doc: '46330912', tel: '913 552 870', boleta: 'B001-00013344', ini: '2026-09-03', fin: '2027-09-03', prov: ['Intcomex', '2027-10-10'], h: [['18/01/2027', 'Cambio por otra unidad', 'Reemplazó a la serie GX7QF8L1 y conserva la fecha de fin.']] },
  { id: 'iphone', t: 'clientes', n: 'iPhone 15 128 GB negro', cat: 'cel', serie: 'IMEI 356938 07 423441 7', cli: 'Carlos Rojas', doc: '43218876', tel: '987 654 021', boleta: 'B001-00014388', ini: '2027-03-12', fin: '2028-03-12', prov: ['Intcomex', '2028-04-02'], h: [] },
  { id: 'hp', t: 'clientes', n: 'Laptop HP 15 Ryzen 5', cat: 'lap', serie: 'Serie 5CD3417QX2', cli: 'Ana Quispe', doc: '40765521', tel: '922 670 145', boleta: 'B001-00011052', ini: '2026-05-22', fin: '2027-05-22', prov: ['Deltron', '2027-06-30'], h: [] },
  { id: 'g84', t: 'clientes', n: 'Motorola G84', cat: 'cel', serie: 'IMEI 351234 98 117781 1', cli: 'Jorge Salas', doc: '44092318', tel: '971 330 642', boleta: 'B001-00014102', ini: '2027-02-18', fin: '2028-02-18', anulada: '2027-02-24', prov: ['Deltron', '2028-03-01'], h: [['24/02/2027', 'Venta devuelta', 'La garantía quedó anulada.']] },

  { id: 'p-lg', t: 'proveedores', n: 'Monitor LG 27" 4K', cat: 'mon', serie: 'Serie 7HX2LQ19', cli: 'Deltron', donde: 'En servicio', det: 'OS-2027-0401', ini: '2026-06-10', fin: '2027-06-10', taller: 'OS-2027-0401' },
  { id: 'p-hp', t: 'proveedores', n: 'HP Pavilion 14', cat: 'lap', serie: 'Serie 5CD3502KM8', cli: 'Deltron', donde: 'En stock', det: 'Depósito', ini: '2026-06-24', fin: '2027-06-24' },
  { id: 'p-ip', t: 'proveedores', n: 'iPhone 14 128 GB azul', cat: 'cel', serie: 'IMEI 353012 44 908127 6', cli: 'Intcomex', donde: 'En stock', det: 'Vitrina', ini: '2026-07-01', fin: '2027-07-01' },
  { id: 'p-ssd', t: 'proveedores', n: 'Disco SSD Kingston 1 TB', cat: 'dif', serie: 'Serie 50026B7785', cli: 'Deltron', donde: 'Con el proveedor', det: 'Desde el 21/05/2027', ini: '2026-10-05', fin: '2027-10-05', orden: 'OS-2027-0371' },
  { id: 'p-len', t: 'proveedores', n: 'Lenovo IdeaPad Slim 5', cat: 'lap', serie: 'Serie PF4W1T7C', cli: 'Intcomex', donde: 'Con el proveedor', det: 'Desde el 24/05/2027', ini: '2026-11-20', fin: '2027-11-20', orden: 'OS-2027-0377' },
  { id: 'p-a55', t: 'proveedores', n: 'Galaxy A55 256 GB', cat: 'cel', serie: 'IMEI 352104 11 870990 2', cli: 'Intcomex', donde: 'Vendida', det: 'El 28/06/2026', ini: '2026-09-15', fin: '2027-09-15' },
  { id: 'p-mou', t: 'proveedores', n: 'Mouse Logitech G502', cat: 'mou', serie: 'Serie 2218LZX0QK', cli: 'Deltron', donde: 'En stock', det: 'Depósito', ini: '2027-01-18', fin: '2028-01-18' },
  { id: 'p-jbl', t: 'proveedores', n: 'Parlante JBL Charge 5', cat: 'par', serie: 'Serie TL0744-HP21', cli: 'Intcomex', donde: 'En stock', det: 'Vitrina', ini: '2026-06-02', fin: '2027-06-02' },

  { id: 'r-a32', t: 'reparaciones', n: 'Galaxy A32', cat: 'cel', serie: 'IMEI 350661 90 217745 3', cli: 'Julio Rivas', doc: '42556013', tel: '965 041 278', trabajo: 'Cambio de pantalla', de: 'OS-2027-0236', tec: 'Diego R.', ini: '2027-03-25', fin: '2027-06-23', h: [] },
  { id: 'r-mac', t: 'reparaciones', n: 'MacBook Air M3 13"', cat: 'lap', serie: 'Serie C02ZK1LMD6', cli: 'Rosa Paredes', doc: '45873320', tel: '980 226 714', trabajo: 'Cambio de teclado', de: 'OS-2027-0288', tec: 'Kevin T.', ini: '2027-04-20', fin: '2027-07-19', h: [] },
  { id: 'r-red', t: 'reparaciones', n: 'Redmi 12 128 GB', cat: 'cel', serie: 'IMEI 862771 05 114096 8', cli: 'Elsa Torres', doc: '47120668', tel: '931 875 402', trabajo: 'Puerto de carga', de: 'OS-2027-0309', tec: 'Diego R.', ini: '2027-04-28', fin: '2027-07-27', orden: 'OS-2027-0407', h: [['09/06/2027', 'Reclamo en el taller', 'Volvió a fallar la carga. Orden OS-2027-0407.']] },
  { id: 'r-hp', t: 'reparaciones', n: 'Laptop HP 14', cat: 'lap', serie: 'Serie 5CD2290PLT', cli: 'Raúl Ccori', doc: '09881264', tel: '955 300 917', trabajo: 'Cambio de disco', de: 'OS-2027-0352', tec: 'Kevin T.', ini: '2027-05-30', fin: '2027-08-28', h: [] },
  { id: 'r-i12', t: 'reparaciones', n: 'iPhone 12 64 GB', cat: 'cel', serie: 'IMEI 356720 11 640218 9', cli: 'Diana León', doc: '71204459', tel: '946 582 030', trabajo: 'Cambio de batería', de: 'OS-2027-0190', tec: 'Diego R.', ini: '2027-03-05', fin: '2027-06-03', h: [] },
];
// Totales de la tienda; la lista del prototipo trae solo algunas de cada estado
const TOTALES = { clientes: [1186, 77, 14, 31], proveedores: [642, 9, 2, 5], reparaciones: [58, 12, 1, 6] };
// [nombre, color, clase del estado, nombre en el filtro]
const ESTADOS = {
  VIGENTE: ['Vigente', '--grafito', 'vigente', 'vigentes'], POR_VENCER: ['Por vencer', '--etiqueta', 'porvencer', 'por vencer'],
  EN_RECLAMO: ['En reclamo', '--cobalto', 'reclamo', 'en reclamo'], VENCIDA: ['Vencida', '--falla', 'vencida', 'vencidas este mes'], ANULADA: ['Anulada', '--contorno', 'anulada'],
};
const FILTROS = ['VIGENTE', 'POR_VENCER', 'EN_RECLAMO', 'VENCIDA'];
// docs/02 §5.2
const quedan = (g) => dia(g.fin) - dia(HOY);
const estadoDe = (g) => g.anulada ? 'ANULADA' : g.orden ? 'EN_RECLAMO' : quedan(g) < 0 ? 'VENCIDA' : quedan(g) <= 30 ? 'POR_VENCER' : 'VIGENTE';
const parte = (g) => g.anulada ? 0 : Math.max(0, quedan(g)) / (dia(g.fin) - dia(g.ini));
const enDias = (n) => n === 0 ? 'vence hoy' : n < 0 ? `venció hace ${plural(-n, 'día', 'días')}` : plural(n, 'día', 'días');
const ORDEN = { POR_VENCER: 0, EN_RECLAMO: 1, VIGENTE: 2, VENCIDA: 3, ANULADA: 4 };

const LLENO = { falla: 'No carga', detalle: 'Se calienta al enchufarlo.', fotos: 1, golpes: false, deja: ['Cargador'], quiere: '' };
const VISTAS = {
  'clientes': { t: 'clientes', sel: 'a55', titulo: 'De clientes' },
  'por-vencer': { t: 'clientes', sel: 'a55', f: 'POR_VENCER', titulo: 'Solo por vencer' },
  'en-reclamo': { t: 'clientes', sel: 'redmi', titulo: 'En reclamo' },
  'vencida': { t: 'clientes', sel: 'hp', titulo: 'Vencida' },
  'anulada': { t: 'clientes', sel: 'g84', titulo: 'Anulada' },
  'historial': { t: 'clientes', sel: 'x13t', dlg: 'historial', titulo: 'Historial de la unidad' },
  'buscar-telefono': { t: 'clientes', sel: 'x13t', q: '944 703 118', titulo: 'Buscar por teléfono' },
  'sin-resultados': { t: 'clientes', sel: 'a55', q: '900 000 000', titulo: 'Sin resultados' },
  'solo-ver': { t: 'clientes', sel: 'a55', yo: 'pleon', titulo: 'Quien solo consulta' },
  'error': { t: 'clientes', sel: 'a55', error: true, titulo: 'No cargó' },
  'proveedores': { t: 'proveedores', sel: 'p-lg', titulo: 'De proveedores' },
  'proveedores-en-stock': { t: 'proveedores', sel: 'p-hp', donde: 'En stock', titulo: 'De proveedores, en stock' },
  'reparaciones': { t: 'reparaciones', sel: 'r-a32', titulo: 'De reparaciones' },
  'reclamo': { t: 'clientes', sel: 'a55', reclamo: true, titulo: 'Reclamo, vacío' },
  'reclamo-falta': { t: 'clientes', sel: 'a55', reclamo: true, tocar: true, titulo: 'Reclamo, falta un dato' },
  'reclamo-cubierto': { t: 'clientes', sel: 'a55', reclamo: true, r: LLENO, titulo: 'Reclamo cubierto' },
  'reclamo-mal-uso': { t: 'clientes', sel: 'a55', reclamo: true, r: { ...LLENO, falla: 'Pantalla', detalle: 'Se cayó de la mesa.', fotos: 2, golpes: true }, titulo: 'Reclamo por mal uso' },
  'reclamo-vencida': { t: 'clientes', sel: 'hp', reclamo: true, r: { ...LLENO, falla: 'No enciende', detalle: '' }, titulo: 'Reparar con garantía vencida' },
  'reclamo-listo': { t: 'clientes', sel: 'a55', reclamo: true, tocar: true, r: LLENO, titulo: 'Reclamo registrado' },
};
const cfg = abrirVista(VISTAS, 'clientes');
const YO = USUARIOS.find((x) => x.u === (cfg.yo || 'ktorres')), PUEDE = (a) => permsDe(YO).has(`garantias.${a}`);
$('#riel').outerHTML = `<nav class="riel" id="riel" aria-label="Módulos">${riel(YO, cfg.yo ? 'Jefa de tienda' : 'Técnico', 'garantias')}</nav>`;

let T = cfg.t, SEL = cfg.sel, F = cfg.f || '', Q = cfg.q || '', PROV = '', DONDE = cfg.donde || '', RECLAMO = !!cfg.reclamo, HECHO = '';
const NUEVO = () => ({ falla: '', detalle: '', fotos: 0, golpes: false, deja: [], quiere: '' });
let R = { ...NUEVO(), ...cfg.r };
const actual = () => GARANTIAS.find((g) => g.id === SEL);
const chapa = (g) => { const [n, , c] = ESTADOS[estadoDe(g)]; return `<span class="estado estado--${c}">${n}</span>`; };

// ---------- Lista ----------
function visibles() {
  const q = limpio(Q);
  return GARANTIAS.filter((g) => g.t === T && (!F || estadoDe(g) === F) && (!PROV || g.cli === PROV) && (!DONDE || g.donde === DONDE)
    && (!q || [g.n, g.serie, g.cli, g.doc, g.tel, g.boleta, g.de].some((v) => v && limpio(v).includes(q))))
    .sort((a, b) => ORDEN[estadoDe(a)] - ORDEN[estadoDe(b)] || dia(a.fin) - dia(b.fin));
}
const celda = (a, b = '', clase = '') => `<div><div class="cell">${a}</div>${b ? `<div class="cell-sub ${clase}">${b}</div>` : ''}</div>`;
function fila(g) {
  const e = estadoDe(g), n = quedan(g);
  const color = e === 'VENCIDA' ? 'mal' : e === 'POR_VENCER' ? 'urge' : '';
  const vence = celda(fechaCorta(g.fin), enDias(n), color);
  const medio = { clientes: () => `${celda(g.cli, g.tel)}${celda(g.boleta, fechaCorta(g.ini))}<div class="queda-c"><div class="cell ${color}">${g.anulada ? 'Venta devuelta' : n < 0 ? `Hace ${plural(-n, 'día', 'días')}` : n === 0 ? 'Vence hoy' : enDias(n)}</div><div class="ruler ruler--${ESTADOS[e][2]}" aria-hidden="true">${regla(parte(g))}</div></div>`,
    proveedores: () => `${celda(g.cli)}${celda(g.donde, g.det)}${vence}`, reparaciones: () => `${celda(g.cli, g.tel)}${celda(g.trabajo, g.tec)}${vence}` }[T]();
  return `<div class="table__row fila${g.id === SEL ? ' table__row--sel' : ''}" data-g="${g.id}" role="button" tabindex="0" aria-pressed="${g.id === SEL}"><div><div class="cell-main">${g.n}</div><div class="cell-sub">${g.serie}</div></div>${medio}<div>${chapa(g)}</div></div>`;
}
// Regla de 12 meses: pintado lo que queda
const regla = (queda) => `<div class="ruler__track"></div>${queda ? `<div class="ruler__fill" style="width:${(queda * 100).toFixed(1)}%"></div>` : ''}${Array.from({ length: 13 }, (_, m) => `<div class="ruler__tick" style="left:${(m / 12 * 100).toFixed(2)}%"></div>`).join('')}`;
const COLUMNAS = { clientes: ['Unidad', 'Cliente', 'Comprobante', 'Queda', 'Estado'], proveedores: ['Unidad', 'Proveedor', 'Dónde está', 'Vence', 'Estado'], reparaciones: ['Unidad', 'Cliente', 'Trabajo', 'Vence', 'Estado'] };
const vacio = (i, t, p, b) => `<div class="vacio"><span class="bola bola--suave">${linea(ICONOS[i])}</span><h2>${t}</h2><p>${p}</p>${b}</div>`;

function ficha(g) {
  const e = estadoDe(g), n = quedan(g), [palabra, color, clase] = ESTADOS[e];
  const dato = (i, k, v, mas = '') => `<div>${linea(ICONOS[i])}<dt>${k}</dt><dd>${v}${mas && `<small>${mas}</small>`}</dd></div>`;
  const reclamos = (g.h || []).filter(([, q]) => /^Re(clamo|parado)/.test(q)).length;
  const cliente = g.doc ? dato('persona', 'Cliente', g.cli, `${g.doc.length > 8 ? 'RUC' : 'DNI'} ${g.doc}`) + dato('llamar', 'Teléfono', g.tel) : '';
  const datos = { clientes: () => cliente + dato('recibo', g.boleta[0] === 'F' ? 'Factura' : 'Boleta', g.boleta, fechaLarga(g.ini)) + dato('inventario', 'Proveedor', g.prov[0], `Hasta el ${fechaLarga(g.prov[1])}`) + dato('servicio', 'Reclamos', reclamos || 'Ninguno', g.ext ? `Sumó ${plural(g.ext, 'día', 'días')}` : ''),
    proveedores: () => dato('persona', 'Proveedor', g.cli) + dato('compras', 'Recibido', fechaLarga(g.ini)) + dato('lugar', 'Dónde está', g.donde, g.det) + (g.orden ? dato('servicio', 'Orden', g.orden) : ''),
    reparaciones: () => cliente + dato('servicio', 'Trabajo', g.trabajo, `Lo hizo ${g.tec}`) + dato('fecha', 'Entregado', fechaLarga(g.ini), g.de) }[T]();
  const orden = g.orden || g.taller, abierta = e === 'VIGENTE' || e === 'POR_VENCER';
  const principal = orden ? '<a class="btn btn--pri" href="web-servicio.html">Ver orden de servicio</a>'
    : T !== 'proveedores' && PUEDE('reclamo') && e !== 'ANULADA' ? `<button class="btn btn--pri" type="button" data-reclamo>${abierta ? 'Registrar reclamo' : 'Hacer presupuesto'}</button>` : '';
  const otros = [T !== 'proveedores' && g.h.length ? '<button class="btn btn--sec" type="button" data-historial>Ver historial</button>' : '', T !== 'proveedores' && abierta && PUEDE('imprimir') ? '<button class="btn btn--sec" type="button" data-constancia>Enviar constancia</button>' : ''].filter(Boolean);
  return `<h2>${g.n}</h2><small>${g.serie}</small>${anilloMeses(g.cat, T === 'reparaciones' ? 3 : 12, parte(g))}
    <p class="dias">${e === 'ANULADA' ? 'Anulada' : n === 0 ? 'Vence hoy' : `${n < 0 ? 'Hace ' : ''}${plural(Math.abs(n), 'día', 'días')}`}</p>
    <p class="fin"><span class="estado estado--${clase}">${palabra}</span>${g.anulada ? `Desde el ${fechaLarga(g.anulada)}` : `${n < 0 ? 'Venció el' : 'Hasta el'} ${fechaLarga(g.fin)}`}</p>
    <dl class="datos">${datos}</dl>${principal || otros.length ? `<div class="side__acts">${principal}${otros.length ? `<div class="acts2">${otros.join('')}</div>` : ''}</div>` : ''}`;
}

function pintarLista() {
  const xs = visibles(), tot = TOTALES[T], elegir = (id, nombre, todos, ops, v) => `<label class="sel"><span class="sr">${nombre}</span><select id="${id}"><option value="">${todos}</option>${ops.map((o) => `<option${o === v ? ' selected' : ''}>${o}</option>`).join('')}</select></label>`;
  if (!xs.some((g) => g.id === SEL)) SEL = xs.length ? xs[0].id : '';
  $('#main').innerHTML = `<header class="head"><h1>Garantías</h1><nav class="segmentos" aria-label="Garantías de">${[['clientes', 'Clientes'], ['proveedores', 'Proveedores'], ['reparaciones', 'Reparaciones']].map(([k, n]) => `<button type="button" data-t="${k}"${k === T ? ' aria-current="page"' : ''}>${n}</button>`).join('')}</nav>
      <label class="search">${linea(ICONOS.escanear)}<span class="sr">Buscar una garantía</span><input id="q" type="search" placeholder="${T === 'proveedores' ? 'Escanea o escribe IMEI, serie o proveedor' : T === 'clientes' ? 'Escanea o escribe IMEI, boleta, DNI o teléfono' : 'Escanea o escribe IMEI, orden, DNI o teléfono'}" autocomplete="off" value="${esc(Q)}"><span class="lector">Lector listo</span></label></header>
    ${cfg.error ? `<section class="panel">${vacio('sinRed', 'No pudimos cargar las garantías', 'Revisa la conexión y vuelve a intentar.', '<button class="btn btn--pri" type="button" data-reintentar>Volver a intentar</button>')}</section>` : `<div class="body"><div class="izq">
      ${HECHO ? `<p class="hecho" role="status">${linea(ICONOS.listo)}${HECHO}</p>` : `<section class="resumen" aria-label="Resumen"><p><b>${tot[1]}</b>vencen en los próximos 30&nbsp;días.</p><div class="reparto"><div class="reparto__b" aria-hidden="true">${FILTROS.map((f, i) => `<span style="flex:${tot[i]};background:var(${ESTADOS[f][1]})"></span>`).join('')}</div>
        <div class="reparto__l" role="group" aria-label="Ver solo">${FILTROS.map((f, i) => `<button type="button" data-f="${f}" aria-pressed="${f === F}"><i style="background:var(${ESTADOS[f][1]})"></i><b>${monto(tot[i])}</b>${ESTADOS[f][3]}</button>`).join('')}</div></div></section>`}
      ${T === 'proveedores' ? `<div class="filtros">${elegir('f-prov', 'Proveedor', 'Todos los proveedores', ['Deltron', 'Intcomex'], PROV)}${elegir('f-donde', 'Dónde está', 'En cualquier lugar', ['En stock', 'En servicio', 'Con el proveedor', 'Vendida'], DONDE)}</div>` : ''}
      <section class="table t-${T}" aria-label="Garantías">${xs.length ? `<div class="table__row table__row--head">${COLUMNAS[T].map((c) => `<span>${c}</span>`).join('')}</div>${xs.map(fila).join('')}` : vacio('buscar', 'No encontramos esa garantía', T === 'clientes' ? 'Prueba con la boleta, el DNI o el teléfono.' : 'Prueba con otro dato o quita los filtros.', '<button class="btn btn--sec" type="button" data-limpiar>Ver todas</button>')}</section></div>
      ${SEL ? `<aside class="side" aria-label="Unidad seleccionada" data-estado="${estadoDe(actual())}" style="--q:var(${ESTADOS[estadoDe(actual())][1]})">${ficha(actual())}</aside>` : ''}</div>`}`;
}

// ---------- Reclamo: todo en una pantalla y, al lado, quién paga ----------
const FALLAS = ['No enciende', 'No carga', 'Pantalla', 'Batería', 'Cámara', 'Sonido', 'Otra'], DEJA = ['Cargador', 'Cable', 'Caja', 'Funda'];
const cubierta = (g) => quedan(g) >= 0;
const rechaza = () => cubierta(actual()) && R.golpes;
const aviso = (id) => `<span class="falta" id="falta-${id}" role="alert" hidden></span>`;
const grupo = (nombre, texto, xs, v) => `<div class="campo"><span class="campo__label" id="t-${nombre}">${texto}</span><div class="chips" role="radiogroup" aria-labelledby="t-${nombre}" aria-describedby="falta-${nombre}" data-campo="${nombre}">${xs.map((x) => `<label><input type="radio" name="${nombre}" value="${x}"${x === v ? ' checked' : ''}>${x}</label>`).join('')}</div>${aviso(nombre)}</div>`;
function cobertura(g) {
  const [no, b, t] = !cubierta(g) ? [1, 'Lo paga el cliente', `Venció el ${fechaLarga(g.fin)}. La orden lleva presupuesto.`]
    : R.golpes ? [1, 'La garantía no lo cubre', 'Llega con golpes o líquido.'] : [0, 'Lo cubre la garantía', `Vale hasta el ${fechaLarga(g.fin)}.`];
  return `<div class="cubre${no ? ' cubre--no' : ''}" role="status">${linea(ICONOS[no ? 'cerrar' : 'garantias'])}<p><b>${b}</b>${t}</p></div>`;
}
const accionFinal = () => !cubierta(actual()) ? 'Crear orden con presupuesto' : R.golpes ? 'Rechazar reclamo' : 'Registrar reclamo';
function pintarReclamo(enfocar) {
  const g = actual();
  $('#main').innerHTML = `<header class="head">${bola('atras', 'Volver a garantías', 'data-salir')}<h1 tabindex="-1">${cubierta(g) ? 'Registrar reclamo' : 'Reparar con garantía vencida'}</h1></header>
    <div class="body"><section class="det" aria-label="Datos del reclamo">
      ${grupo('falla', '¿Qué le pasa?', FALLAS, R.falla)}
      <label class="campo"><span class="campo__label" id="t-detalle">Lo que cuenta el cliente${R.falla === 'Otra' ? '' : ' (opcional)'}</span><textarea id="detalle" rows="2" maxlength="300" aria-describedby="falta-detalle" data-campo="detalle">${esc(R.detalle)}</textarea>${aviso('detalle')}</label>
      <div class="campo"><span class="campo__label" id="t-fotos">Fotos del equipo${rechaza() ? '' : ' (opcional)'}</span><div class="fotos" role="group" aria-labelledby="t-fotos" aria-describedby="falta-fotos" data-campo="fotos">${Array.from({ length: R.fotos }, (_, i) => `<div class="fotos__una" role="img" aria-label="Foto ${i + 1}">${foto(g.cat)}<button type="button" data-quitar-foto aria-label="Quitar foto ${i + 1}">${linea(ICONOS.cerrar)}</button></div>`).join('')}${R.fotos < 5 ? `<button class="fotos__mas" type="button" data-foto>${linea(ICONOS.camara)}Agregar</button>` : ''}</div>${aviso('fotos')}</div>
      <div class="solo">${tog('Tiene golpes o líquido', R.golpes, 'id="golpes"')}</div>
      ${rechaza() ? grupo('quiere', '¿Qué prefiere el cliente?', ['Pagar la reparación', 'Llevárselo sin reparar'], R.quiere) : ''}
      ${rechaza() && R.quiere === 'Llevárselo sin reparar' ? '' : `<div class="campo"><span class="campo__label">Deja también</span><div class="togs">${DEJA.map((x) => tog(x, R.deja.includes(x), `data-deja="${x}"`)).join('')}</div></div>`}</section>
    <aside class="side" aria-label="Unidad del reclamo" style="--q:var(${ESTADOS[estadoDe(g)][1]})">${ficha(g).replace(/<p class="dias">.*<\/p>\s*(?=<dl)/s, cobertura(g)).replace(/<div class="side__acts">.*$/s, '')}
      <div class="side__acts"><button class="btn ${rechaza() ? 'btn--falla' : 'btn--pri'}" type="button" data-guardar>${accionFinal()}</button><button class="btn btn--sec" type="button" data-salir>Cancelar</button></div></aside></div>`;
  if (enfocar) $('h1').focus();
}
// Lo que falta: cada campo lo dice debajo y el cursor va al primero (RNF-29)
const faltan = () => [['falla', R.falla ? '' : 'Elige la falla.'], ['detalle', R.falla === 'Otra' && !R.detalle.trim() ? 'Escribe qué le pasa.' : ''],
  ['fotos', rechaza() && !R.fotos ? 'Agrega una foto del golpe o del líquido.' : ''], ['quiere', rechaza() && !R.quiere ? 'Elige qué prefiere el cliente.' : '']];
let MARCAS = false;   // ya tocó guardar: lo que siga faltando se mantiene en rojo al repintar
function senalar(id, texto) {
  const a = $(`#falta-${id}`), c = $(`[data-campo="${id}"]`);
  if (!a) return;
  a.textContent = texto; a.hidden = !texto;
  if (texto) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid');
}
function guardarReclamo() {
  const mal = faltan().find(([, t]) => t), g = actual();
  MARCAS = true; faltan().forEach(([id, t]) => senalar(id, t));
  if (mal) { const c = $(`[data-campo="${mal[0]}"]`); (c.matches('textarea') ? c : $('.fotos__mas, input', c)).focus(); return; }
  const rechazo = rechaza(), seLoLleva = R.quiere === 'Llevárselo sin reparar';
  g.h = [[fechaCorta(HOY), rechazo ? 'Reclamo rechazado' : cubierta(g) ? 'Reclamo en el taller' : 'Reparación pagada', `${R.falla}${rechazo ? `, con ${plural(R.fotos, 'foto', 'fotos')}` : ''}.${seLoLleva ? '' : ' Orden OS-2027-0413.'}`], ...g.h];
  if (cubierta(g) && !rechazo) g.orden = 'OS-2027-0413';
  HECHO = seLoLleva ? 'Reclamo rechazado. Devuelve el equipo al cliente.' : rechazo ? 'Reclamo rechazado. La orden OS-2027-0413 espera el presupuesto.' : cubierta(g) ? 'Orden OS-2027-0413 creada. Lleva el equipo al taller.' : 'Orden OS-2027-0413 creada. Falta el presupuesto.';
  RECLAMO = false; pintar(); $(`[data-g="${SEL}"]`).focus();
}

// ---------- Eventos ----------
const pintar = (enfocar) => { if (!RECLAMO) return pintarLista(); pintarReclamo(enfocar); if (MARCAS) faltan().forEach(([id, t]) => senalar(id, t)); };
const verHistorial = () => { const g = actual(); mostrarDialogo(caja(`Historial de ${g.n}`, `<ul class="hist">${g.h.map(([f, q, d]) => `<li><time>${f}</time><div>${q}<small>${d.replace(/OS-[\d-]+/, '<span class="junto">$&</span>')}</small></div></li>`).join('')}</ul><div class="dialog__acts"><button class="btn btn--sec" type="button" data-cerrar>Cerrar</button></div>`)); $('#dlg [data-cerrar]').focus(); };
const verConstancia = () => { const g = actual(); mostrarDialogo(caja('Enviar constancia', `<p>${g.cli} recibirá en su teléfono hasta cuándo vale su garantía.</p><dl class="kv"><div><dt>Teléfono</dt><dd>${g.tel}</dd></div><div><dt>Vale hasta el</dt><dd>${fechaLarga(g.fin)}</dd></div></dl>${actos('Enviar constancia')}`)); $('#dlg [data-ok]').focus(); };
document.addEventListener('click', (e) => {
  const f = e.target.closest('[data-g]'), b = e.target.closest('button');
  if (f) { SEL = f.dataset.g; HECHO = ''; pintar(); $(`[data-g="${SEL}"]`).focus(); return; }
  if (!b || b.closest('#dlg')) return;
  const d = b.dataset;
  if (!('historial' in d)) HECHO = '';
  if (d.t) { T = d.t; F = Q = PROV = DONDE = ''; pintar(); $(`[data-t="${T}"]`).focus(); }
  else if (d.f) { F = F === d.f ? '' : d.f; pintar(); $(`[data-f="${d.f}"]`).focus(); }
  else if ('limpiar' in d) { F = Q = PROV = DONDE = ''; pintar(); $('#q').focus(); }
  else if ('reintentar' in d) { cfg.error = false; pintar(); }
  else if ('historial' in d) verHistorial();
  else if ('constancia' in d) verConstancia();
  else if ('reclamo' in d) { R = NUEVO(); MARCAS = false; RECLAMO = true; pintar(true); }
  else if ('salir' in d) { RECLAMO = false; pintar(); const x = $(`[data-g="${SEL}"]`); if (x) x.focus(); }
  else if ('guardar' in d) guardarReclamo();
  else if ('foto' in d) { R.fotos += 1; pintar(); ($('.fotos__mas') || $('[data-quitar-foto]')).focus(); }
  else if ('quitarFoto' in d) { R.fotos -= 1; pintar(); $('.fotos__mas').focus(); }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('#dlg').hidden) $('#dlg').hidden = true;
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-g]')) { e.preventDefault(); e.target.click(); }
});
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'q') { Q = t.value; const p = t.selectionStart; pintar(); $('#q').focus(); $('#q').setSelectionRange(p, p); }
  else if (t.id === 'f-prov' || t.id === 'f-donde') { if (t.id === 'f-prov') PROV = t.value; else DONDE = t.value; pintar(); $(`#${t.id}`).focus(); }
  else if (t.id === 'detalle') { R.detalle = t.value; if (MARCAS) senalar('detalle', faltan()[1][1]); }
  else if (t.name === 'falla' || t.name === 'quiere') { R[t.name] = t.value; pintar(); $(`[name="${t.name}"]:checked`).focus(); }
  else if (t.id === 'golpes') { R.golpes = t.checked; R.quiere = ''; pintar(); $('#golpes').focus(); }
  else if (t.dataset.deja) R.deja = $$('[data-deja]:checked').map((x) => x.dataset.deja);
});
pintar();
if (cfg.dlg === 'historial') verHistorial();
if (cfg.tocar) guardarReclamo();
