// Servicio técnico en el ERP web. Usa admin.js, catalogo-dibujos.js, base.js y taller.js.
// e = estado; paga = tienda, proveedor o cliente; hace = días en el taller; prov = garantía del proveedor (nombre y hasta cuándo)
const X = (id, e, hace, n, cat, serie, cli, tel, falla, paga, mas = {}) => ({ id: `OS-2027-${id}`, e, hace, n, cat, serie, cli, tel, falla, paga, tec: '', deja: [], fotos: 0, rep: [], mano: 0, ...mas });
// Dibujo de un equipo sin foto propia: consola, impresora, PC o disco
TRAZOS.eq = '<rect x="8" y="14" width="32" height="20" rx="4"/><path d="M14 28H24"/><circle cx="33" cy="24" r="2.5"/>';
const DIEGO = 'Diego R.', KEVIN = 'Kevin T.';
const ORDENES = [
  X('0409', 'RECIBIDO', 1, 'HP Pavilion 15', 'lap', 'Serie 5CD1187JQ0', 'Rubén Díaz', '981 204 557', 'Mantenimiento y limpieza', 'cliente', { deja: ['Cargador'] }),
  X('0408', 'RECIBIDO', 1, 'Xbox Series S', 'eq', 'Serie 0432187655', 'Iván Soto', '963 118 204', 'No da video', 'cliente', { deja: ['Cable'] }),
  X('0411', 'RECIBIDO', 0, 'Galaxy A55 256 GB', 'cel', 'IMEI 352104 11 871204 1', 'Pedro Rojas', '954 710 336', 'No carga, se calienta', 'tienda', { hasta: '2028-02-12', prov: ['Intcomex', '2028-03-20'], deja: ['Cargador', 'Cable'], fotos: 1 }),
  X('0412', 'RECIBIDO', 0, 'iPhone 13 Pro', 'cel', 'IMEI 353890 11 402773 8', 'Lucero Ramos', '992 046 173', 'Pantalla rota', 'cliente', { fotos: 2 }),
  X('0399', 'DIAGNOSTICO', 4, 'Impresora Epson L3250', 'eq', 'Serie X8JQ004512', 'Colegio San Martín', '917 330 812', 'Atasca el papel', 'tienda', { tec: KEVIN, hasta: '2027-11-02', prov: ['Deltron', '2027-12-01'], deja: ['Cable'] }),
  X('0401', 'DIAGNOSTICO', 3, 'Monitor LG 27" 4K', 'mon', 'Serie 7HX2LQ19', 'Tienda Centro', 'Es de la tienda', 'Líneas en la pantalla', 'proveedor', { tec: KEVIN, prov: ['Deltron', '2027-06-10'], deja: ['Cable', 'Caja'], fotos: 1 }),
  X('0403', 'DIAGNOSTICO', 3, 'iPhone 14 128 GB', 'cel', 'IMEI 353012 44 771930 2', 'Mónica Vera', '940 552 781', 'No reconoce el rostro', 'tienda', { tec: DIEGO, hasta: '2027-09-30' }),
  X('0402', 'DIAGNOSTICO', 3, 'Tablet Lenovo M10', 'cel', 'Serie HA1K7PQ2', 'Sandra Ríos', '935 667 120', 'Se apaga con 30 % de batería', 'cliente', { tec: KEVIN, deja: ['Funda'], fotos: 1 }),
  X('0405', 'DIAGNOSTICO', 2, 'Redmi Note 13 Pro', 'cel', 'IMEI 359871 02 554003 5', 'Luis Quispe', '956 118 402', 'Se reinicia solo', 'tienda', { tec: DIEGO, hasta: '2028-01-15', prov: ['Intcomex', '2028-02-20'], deja: ['Cargador'], fotos: 1 }),
  X('0394', 'PRESUPUESTO', 5, 'Laptop Acer Aspire 3', 'lap', 'Serie NXHS5AL01', 'Óscar Luna', '928 401 665', 'Lenta, pide limpieza', 'cliente', { tec: KEVIN, diag: 'Disco con poco espacio y programas dañados.', mano: 95, deja: ['Cargador'] }),
  X('0398', 'PRESUPUESTO', 4, 'MacBook Air M1', 'lap', 'Serie C02FQ7Y1Q6', 'Gabriela Soto', '986 215 094', 'Teclado mojado', 'cliente', { tec: DIEGO, diag: 'El líquido dañó el teclado.', rep: [['teclado', 1]], mano: 100, fotos: 2 }),
  X('0397', 'PRESUPUESTO', 4, 'Galaxy A14', 'cel', 'IMEI 350744 28 660197 4', 'Elena Cruz', '949 803 512', 'No carga', 'cliente', { tec: KEVIN, diag: 'El puerto de carga está roto.', rep: [['puerto', 1]], mano: 80, nota: 'Llamar hoy', fotos: 1 }),
  X('0389', 'EN_REPARACION', 8, 'Galaxy S23 128 GB', 'cel', 'IMEI 351122 73 908834 6', 'Martín Paz', '975 124 608', 'Cámara borrosa', 'tienda', { tec: DIEGO, hasta: '2027-10-18', diag: 'La cámara trasera no enfoca.', rep: [['camara', 1]], falta: true }),
  X('0390', 'EN_REPARACION', 7, 'iPad 10.ª gen.', 'cel', 'Serie DMQK2XW0', 'Rocío Meza', '961 700 325', 'Batería hinchada', 'tienda', { tec: DIEGO, hasta: '2027-12-05', diag: 'La batería se hinchó.', rep: [['bateria', 1]] }),
  X('0393', 'EN_REPARACION', 5, 'iPhone 15 128 GB', 'cel', 'IMEI 356938 07 118204 9', 'Julia Campos', '990 318 447', 'La batería dura poco', 'tienda', { tec: KEVIN, hasta: '2027-08-22', prov: ['Intcomex', '2027-09-15'], diag: 'La batería perdió capacidad.', rep: [['bateria', 1]], deja: ['Cable'], fotos: 1 }),
  X('0392', 'EN_REPARACION', 5, 'Xiaomi 13T', 'cel', 'IMEI 861204 06 551290 7', 'Raúl Ponce', '943 006 218', 'La cámara no abre', 'tienda', { tec: DIEGO, hasta: '2027-11-14', diag: 'Falló el módulo de cámara.', rep: [['camara', 1]] }),
  X('0400', 'EN_REPARACION', 3, 'PC gamer Ryzen 7', 'eq', 'Sin serie', 'Bruno Salas', '914 227 903', 'Armado y prueba', 'cliente', { tec: KEVIN, diag: 'Armar y probar el equipo.', mano: 150 }),
  X('0396', 'EN_REPARACION', 2, 'Nintendo Switch', 'eq', 'Serie XKJ70012553', 'Fiorella Gil', '958 390 146', 'Las palancas se mueven solas', 'cliente', { tec: KEVIN, diag: 'Las palancas están gastadas.', rep: [['palanca', 2]], mano: 40 }),
  X('0371', 'EN_RMA', 14, 'Disco SSD Kingston 1 TB', 'eq', 'Serie 50026B7785', 'Tienda Centro', 'Es de la tienda', 'La PC no lo reconoce', 'proveedor', { tec: KEVIN, prov: ['Deltron', '2027-10-05'], desde: '2027-05-28', diag: 'El disco no responde.' }),
  X('0377', 'EN_RMA', 12, 'Lenovo IdeaPad Slim 5', 'lap', 'Serie PF4W1T7C', 'Tienda Centro', 'Es de la tienda', 'No enciende', 'proveedor', { tec: DIEGO, prov: ['Intcomex', '2027-11-20'], desde: '2027-05-31', diag: 'Falló la placa principal.', deja: ['Cargador'] }),
  X('0384', 'LISTO', 8, 'Galaxy Buds2 Pro', 'dif', 'Serie RFAT90C1KZN', 'Karina Flores', '937 461 085', 'Un audífono no suena', 'tienda', { tec: DIEGO, hasta: '2027-12-19', diag: 'Se cambió por una unidad nueva.', avisado: 3 }),
  X('0386', 'LISTO', 6, 'AirPods Pro (2.ª gen.)', 'dif', 'Serie GX7QK3M1', 'Andrés Vela', '966 082 739', 'El derecho no suena', 'tienda', { tec: KEVIN, hasta: '2027-09-14', diag: 'Se cambió el auricular derecho.', avisado: 1, deja: ['Caja'] }),
  X('0395', 'LISTO', 4, 'Motorola G84', 'cel', 'IMEI 351234 98 220416 3', 'Hugo Prado', '919 554 370', 'Pantalla rota', 'cliente', { tec: KEVIN, diag: 'Se cambió la pantalla.', rep: [['pantalla', 1]], mano: 60, deja: ['Cargador', 'Funda'] }),
];
// Almacén del taller: nombre, precio con IGV y cuántos quedan
const REPUESTOS = { bateria: ['Batería', 110, 6], camara: ['Cámara trasera', 160, 0], palanca: ['Palanca de mando', 35, 8], pantalla: ['Pantalla', 120, 2], puerto: ['Puerto de carga', 180, 3], teclado: ['Teclado', 320, 1] };
// Unidades vendidas en la tienda, para saber si las cubre la garantía
const VENDIDAS = [
  { n: 'Galaxy A55 256 GB', cat: 'cel', serie: 'IMEI 352104 11 870990 2', cli: 'María Huamán', tel: '987 210 334', hasta: '2027-06-28', prov: ['Intcomex', '2027-09-15'] },
  { n: 'Laptop HP 15 Ryzen 5', cat: 'lap', serie: 'Serie 5CD3417QX2', cli: 'Ana Quispe', tel: '922 670 145', hasta: '2027-05-22', prov: ['Deltron', '2027-06-30'] },
];
// Un carril por estado (RF-SRV-02). Aprobado y rechazado duran un instante: pasan solos a reparación o a listo
const ESTADOS = { RECIBIDO: ['Recibido', 'activo'], DIAGNOSTICO: ['En diagnóstico', 'activo'], PRESUPUESTO: ['Espera respuesta', 'activo'], EN_REPARACION: ['En reparación', 'activo'], EN_RMA: ['En el proveedor', 'reclamo'], LISTO: ['Listo para entregar', 'activo'] };
const PAGA = { tienda: 'Garantía', proveedor: 'Proveedor', cliente: 'Paga el cliente' };
const TARDE = 7;

const LLENO = { falla: 'No carga', detalle: 'Se calienta al enchufarlo.', fotos: 1, golpes: false, deja: ['Cargador'] };
const VISTAS = {
  'tablero': { titulo: 'Tablero' },
  'mis-ordenes': { mias: true, titulo: 'Solo mis órdenes' },
  'atrasadas': { tarde: true, titulo: 'Más de 7 días' },
  'buscar': { q: '949 803 512', titulo: 'Buscar por teléfono' },
  'sin-resultados': { q: '900 000 000', titulo: 'Sin resultados' },
  'error': { error: true, titulo: 'No cargó' },
  'recibir': { recibir: {}, titulo: 'Recibir, vacío' },
  'recibir-falta': { recibir: {}, tocar: true, titulo: 'Recibir, faltan datos' },
  'recibir-cubierto': { recibir: { ...LLENO, busca: '352104118709902' }, titulo: 'Recibir, lo cubre la garantía' },
  'recibir-vencida': { recibir: { ...LLENO, falla: 'No enciende', detalle: '', busca: '5CD3417QX2' }, titulo: 'Recibir, garantía vencida' },
  'recibir-ajeno': { recibir: { ...LLENO, busca: '358240051111110', falla: 'Pantalla', detalle: '', equipo: 'Galaxy S21', cli: 'Nadia Bravo', tel: '951 300 482' }, titulo: 'Recibir, no es de la tienda' },
  'recibir-listo': { recibir: { ...LLENO, busca: '352104118709902' }, tocar: true, titulo: 'Equipo recibido' },
  'recibido': { sel: '0411', titulo: 'Orden recibida' },
  'diagnostico': { sel: '0405', titulo: 'Diagnóstico en garantía' },
  'diagnostico-proveedor': { sel: '0401', a: { diag: 'El panel tiene líneas de fábrica.', como: 'Enviar al proveedor' }, titulo: 'Enviar al proveedor' },
  'presupuesto': { sel: '0402', a: { diag: 'La batería perdió capacidad.', rep: [['bateria', 1]], mano: '60' }, titulo: 'Diagnóstico y presupuesto' },
  'presupuesto-falta': { sel: '0402', tocar: true, titulo: 'Presupuesto, faltan datos' },
  'respuesta': { sel: '0397', titulo: 'Espera respuesta' },
  'respuesta-firma': { sel: '0397', a: { resp: 'Acepta', via: 'Firma aquí', firma: true }, titulo: 'Acepta con su firma' },
  'respuesta-no': { sel: '0397', a: { resp: 'No acepta' }, titulo: 'No acepta' },
  'reparacion': { sel: '0393', titulo: 'En reparación' },
  'falta-repuesto': { sel: '0389', tocar: true, titulo: 'Falta un repuesto' },
  'en-proveedor': { sel: '0377', titulo: 'En el proveedor' },
  'proveedor-cambio': { sel: '0377', a: { hizo: 'Lo cambió por otro' }, tocar: true, titulo: 'El proveedor dio otro' },
  'entregar': { sel: '0386', titulo: 'Entregar en garantía' },
  'entregar-cobrar': { sel: '0395', titulo: 'Entregar y cobrar' },
};
const cfg = abrirVista(VISTAS, 'tablero');
const YO = USUARIOS.find((x) => x.u === 'ktorres'), PUEDE = (a) => permsDe(YO).has(`servicio.${a}`);
$('#riel').innerHTML = riel(YO, 'Técnico', 'servicio');

// A = lo que se está llenando en la orden abierta; R = lo que se anota al recibir
let SEL = '', A = {}, R = null, Q = cfg.q || '', MIAS = !!cfg.mias, TARDES = !!cfg.tarde, HECHO = '', MARCAS = false;
const actual = () => ORDENES.find((o) => o.id === SEL);
const soles = (v) => `S/ ${monto(v)}.00`;
const sumaRep = (xs) => xs.reduce((s, [k, c]) => s + REPUESTOS[k][1] * c, 0);
const total = (o) => o.sinReparar ? 0 : sumaRep(o.rep) + o.mano;
const enTaller = (d) => d === 0 ? 'Hoy' : plural(d, 'día', 'días');
const iso = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
const provVale = (o) => o.prov && dia(o.prov[1]) >= dia(HOY);

// ---------- Tablero ----------
function visibles() {
  const q = limpio(Q);
  return ORDENES.filter((o) => (!MIAS || o.tec === KEVIN) && (!TARDES || o.hace > TARDE) && (!q || [o.id, o.n, o.serie, o.cli, o.tel].some((v) => limpio(v).includes(q))));
}
function tarjeta(o) {
  const nota = o.falta ? ['Falta un repuesto', ''] : o.nota ? [o.nota, ' order__nota--ya'] : null;
  return `<button class="order${o.id === SEL ? ' order--sel' : ''}" type="button" data-o="${o.id}"><span class="order__dev">${o.n}</span><span class="order__fail">${o.falla}</span><span class="order__pie"><span>${PAGA[o.paga]}</span><b${o.hace > TARDE ? ' class="mal"' : ''}>${enTaller(o.hace)}</b></span>${nota ? `<span class="order__nota${nota[1]}">${nota[0]}</span>` : ''}</button>`;
}
function pintarTablero() {
  const xs = visibles(), tardes = ORDENES.filter((o) => o.hace > TARDE).length;
  $('#main').innerHTML = `<header class="head"><h1>Servicio técnico</h1>
      <label class="search">${linea(ICONOS.escanear)}<span class="sr">Buscar una orden</span><input id="q" type="search" placeholder="Escanea o escribe orden, IMEI, cliente o teléfono" autocomplete="off" value="${esc(Q)}"><span class="lector">Lector listo</span></label>
      ${PUEDE('crear') ? '<button class="btn btn--pri" type="button" data-recibir>Recibir equipo</button>' : ''}</header>
    ${cfg.error ? `<section class="panel">${vacio('sinRed', 'No pudimos cargar las órdenes', 'Revisa la conexión y vuelve a intentar.', '<button class="btn btn--sec" type="button" data-reintentar>Volver a intentar</button>')}</section>`
    : `${HECHO ? `<p class="hecho" role="status">${linea(ICONOS.listo)}${HECHO}</p>` : `<section class="resumen" aria-label="Resumen"><b>${ORDENES.length}</b>órdenes abiertas<button class="filtro" type="button" data-tarde aria-pressed="${TARDES}">${tardes} con más de ${TARDE} días</button><div class="solo">${tog('Solo mis órdenes', MIAS, 'id="mias"')}</div></section>`}
    ${xs.length ? `<section class="board" aria-label="Órdenes por estado">${Object.entries(ESTADOS).map(([e, [n]]) => { const ys = xs.filter((o) => o.e === e).sort((a, b) => b.hace - a.hace); return `<div class="lane" data-e="${e}"><h2>${n}<span>${ys.length}</span></h2>${ys.map(tarjeta).join('') || '<p class="lane__nada">Ninguna</p>'}</div>`; }).join('')}</section>`
    : `<section class="panel">${vacio('buscar', 'No encontramos esa orden', 'Prueba con el IMEI, el cliente o el teléfono.', '<button class="btn btn--sec" type="button" data-limpiar>Ver todas</button>')}</section>`}`}`;
}

// ---------- Orden: el paso que toca ----------
const area = (id, texto, v, filas = 2) => `<label class="campo"><span class="campo__label">${texto}</span><textarea rows="${filas}" maxlength="300" data-a="${id}" data-campo="${id}" aria-describedby="falta-${id}">${esc(v || '')}</textarea>${aviso(id)}</label>`;
const caja1 = (id, texto, v, clase = '', extra = '') => `<label class="campo ${clase}"><span class="campo__label">${texto}</span><input type="text" autocomplete="off" data-a="${id}" data-campo="${id}" aria-describedby="falta-${id}" value="${esc(v || '')}" ${extra}>${aviso(id)}</label>`;
const linea2 = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
// Repuestos del almacén del taller. Con garantía no se muestran precios
function repuestos(xs, conPrecio) {
  const libres = Object.keys(REPUESTOS).filter((k) => !xs.some(([x]) => x === k));
  return `<div class="campo"><span class="campo__label" id="t-rep">Repuestos</span><div class="repuestos" role="group" aria-labelledby="t-rep">${xs.map(([k, c]) => { const [n, p, hay] = REPUESTOS[k]; return `<div class="rep${conPrecio ? '' : ' rep--sin'}"><div>${n}<small>${hay ? hay === 1 ? 'Queda 1' : `Quedan ${hay}` : 'No queda, hay que pedirlo'}</small></div><div class="cant">${bola('menos', `Quitar uno de ${n}`, `data-menos="${k}"${c === 1 ? ' disabled' : ''}`)}<span>${c}</span>${bola('mas', `Agregar uno de ${n}`, `data-mas="${k}"`)}</div>${conPrecio ? `<b>${soles(p * c)}</b>` : ''}${bola('eliminar', `Quitar ${n}`, `data-sin="${k}"`, 'bola--lisa')}</div>`; }).join('')}</div>
    <label class="sel rep-mas"><span class="sr">Agregar un repuesto</span><select id="rep-mas"><option value="">Agregar un repuesto</option>${libres.map((k) => `<option value="${k}">${REPUESTOS[k][0]}</option>`).join('')}</select></label></div>`;
}
const cuenta = (o) => `<dl class="datos">${o.rep.map(([k, c]) => linea2(REPUESTOS[k][0], `${plural(c, 'unidad', 'unidades')}, ${soles(REPUESTOS[k][1] * c)}`)).join('')}${linea2('Mano de obra', soles(o.mano))}</dl>`;
const caudal = (t, sub, v) => `<div class="total resalta"><div>${t}<small>${sub}</small></div><b>${soles(v)}</b></div>`;
const FIRMA = '<svg viewBox="0 0 240 96" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M14 66C34 18 52 14 46 44S28 82 46 62S74 34 78 50S86 66 98 50S116 36 118 52S130 64 142 48S166 30 168 50S184 66 226 38"/></svg>';

// Cada estado: qué se muestra, qué falta para seguir, el botón y qué pasa al tocarlo
const PASO = {
  RECIBIDO: {
    html: (o) => `<h2>Lo que recibimos</h2><dl class="datos">${linea2('Falla', o.falla)}${linea2('Dejó también', lista(o.deja.map((x, i) => i ? x.toLowerCase() : x)) || 'Nada')}</dl>${o.fotos ? `<div class="campo"><span class="campo__label">Fotos del equipo</span><div class="fotos">${Array.from({ length: o.fotos }, (_, i) => `<div class="fotos__una" role="img" aria-label="Foto ${i + 1}">${foto(o.cat)}</div>`).join('')}</div></div>` : ''}`,
    boton: () => 'Empezar diagnóstico',
    hacer: (o) => { o.e = 'DIAGNOSTICO'; o.tec = KEVIN; return ''; },
  },
  DIAGNOSTICO: {
    html: (o) => { const paga = o.paga === 'cliente';
      return `${area('diag', '¿Qué encontraste?', A.diag)}${!paga && provVale(o) ? grupo('como', '¿Cómo se arregla?', ['Reparar aquí', 'Enviar al proveedor'], A.como) : ''}
        ${A.como === 'Enviar al proveedor' ? '' : `${repuestos(A.rep, paga)}${paga ? `${caja1('mano', 'Mano de obra, en soles', A.mano, 'mano', 'inputmode="numeric" maxlength="5"')}${caudal('Presupuesto', 'Con IGV', sumaRep(A.rep) + (Number(A.mano) || 0))}` : ''}`}`; },
    faltan: (o) => [['diag', A.diag.trim() ? '' : 'Escribe qué encontraste.'], ['como', $('[data-campo="como"]') && !A.como ? 'Elige cómo se arregla.' : ''],
      ['mano', $('[data-campo="mano"]') && !/^\d+$/.test(A.mano.trim()) ? 'Escribe el precio con números.' : '']],
    boton: (o) => o.paga === 'cliente' ? 'Enviar presupuesto' : A.como === 'Enviar al proveedor' ? 'Enviar al proveedor' : 'Empezar reparación',
    hacer: (o) => { o.diag = A.diag; 
      if (o.paga === 'cliente') { o.rep = A.rep; o.mano = Number(A.mano); o.e = 'PRESUPUESTO'; return `Presupuesto de ${soles(total(o))} enviado a ${o.cli}.`; }
      if (A.como === 'Enviar al proveedor') { o.e = 'EN_RMA'; o.desde = HOY; return `${o.n} sale para ${o.prov[0]}.`; }
      o.rep = A.rep; o.falta = o.rep.some(([k]) => !REPUESTOS[k][2]); o.e = 'EN_REPARACION'; return ''; },
  },
  PRESUPUESTO: {
    html: (o) => `<h2>${o.diag}</h2>${cuenta(o)}${caudal('Presupuesto', `Enviado al ${o.tel}`, total(o))}${grupo('resp', '¿Qué respondió el cliente?', ['Acepta', 'No acepta'], A.resp)}
      ${A.resp === 'Acepta' ? grupo('via', '¿Cómo aceptó?', ['Firma aquí', 'Por mensaje'], A.via) : ''}${A.resp === 'Acepta' && A.via === 'Firma aquí' ? `<div class="campo"><button class="firma" type="button" data-firma data-campo="firma" aria-describedby="falta-firma" aria-label="${A.firma ? 'Firmado. Toca para borrar' : 'Firma del cliente'}">${A.firma ? FIRMA : 'El cliente firma aquí'}</button>${aviso('firma')}</div>` : ''}`,
    faltan: () => [['resp', A.resp ? '' : 'Elige qué respondió.'], ['via', A.resp === 'Acepta' && !A.via ? 'Elige cómo aceptó.' : ''], ['firma', A.via === 'Firma aquí' && A.resp === 'Acepta' && !A.firma ? 'Falta la firma del cliente.' : '']],
    boton: () => A.resp === 'No acepta' ? 'Devolver sin reparar' : 'Empezar reparación',
    hacer: (o) => { o.nota = ''; if (A.resp === 'No acepta') { o.sinReparar = true; o.e = 'LISTO'; return `${o.n} queda listo para devolver, sin cobro.`; } o.falta = o.rep.some(([k]) => !REPUESTOS[k][2]); o.e = 'EN_REPARACION'; return ''; },
  },
  EN_REPARACION: {
    html: (o) => `<h2>${o.diag}</h2><div class="solo">${tog('Falta un repuesto', o.falta, 'id="sin-rep" data-campo="rep" aria-describedby="falta-rep"')}</div><span class="falta" id="falta-rep" role="alert" hidden></span>${repuestos(o.rep, false)}`,
    faltan: (o) => [['rep', o.falta ? 'Apaga «Falta un repuesto» cuando llegue.' : '']],
    boton: () => 'Marcar como listo',
    hacer: (o) => { o.e = 'LISTO'; return `${o.n} está listo. Avisamos a ${o.cli}.`; },
  },
  EN_RMA: {
    html: (o) => `<h2>${o.diag}</h2><dl class="datos">${linea2('Proveedor', o.prov[0])}${linea2('Lo tiene desde', `${fechaLarga(o.desde)}, ${plural(dia(HOY) - dia(o.desde), 'día', 'días')}`)}</dl>${grupo('hizo', '¿Qué hizo el proveedor?', ['Lo reparó', 'Lo cambió por otro'], A.hizo)}
      ${A.hizo === 'Lo cambió por otro' ? caja1('serie', 'IMEI o serie de la unidad nueva', A.serie) : ''}`,
    faltan: () => [['hizo', A.hizo ? '' : 'Elige qué hizo el proveedor.'], ['serie', A.hizo === 'Lo cambió por otro' && !A.serie.trim() ? 'Escanea o escribe el IMEI o la serie.' : '']],
    boton: () => 'Recibir del proveedor',
    hacer: (o) => { if (A.serie.trim()) o.serie = `Serie ${A.serie.trim()}`; o.e = 'LISTO'; return `${o.n} volvió del proveedor y está listo.`; },
  },
  LISTO: {
    html: (o) => `<h2>${o.sinReparar ? 'Se devuelve sin reparar' : o.diag}</h2>${total(o) ? `${cuenta(o)}${caudal('Falta cobrar', 'Con IGV', total(o))}` : ''}
      ${o.deja.length ? `<div class="campo"><span class="campo__label" id="t-dev">Devuelve también</span><div class="togs" role="group" aria-labelledby="t-dev" aria-describedby="falta-dev" data-campo="dev">${o.deja.map((x) => tog(x, A.dev.includes(x), `data-dev="${x}"`)).join('')}</div>${aviso('dev')}</div>` : ''}
      <dl class="datos">${o.sinReparar ? '' : total(o) ? linea2('Garantía del trabajo', `90 días, hasta el ${fechaLarga(iso(dia(HOY) + 90))}`) : o.hasta ? linea2('Su garantía suma', `${plural(o.hace, 'día', 'días')}, hasta el ${fechaLarga(iso(dia(o.hasta) + o.hace))}`) : ''}${o.avisado ? linea2('Cliente avisado', `Hace ${plural(o.avisado, 'día', 'días')}`) : ''}</dl>`,
    faltan: (o) => [['dev', o.deja.length && A.dev.length < o.deja.length ? 'Marca todo lo que dejó el cliente.' : '']],
    boton: (o) => total(o) ? 'Cobrar en caja y entregar' : o.sinReparar ? 'Devolver equipo' : 'Entregar equipo',
    hacer: (o) => { ORDENES.splice(ORDENES.indexOf(o), 1); return total(o) ? `${soles(total(o))} por cobrar en caja. ${o.n} sale del taller.` : `${o.n} entregado a ${o.cli}.`; },
  },
};
const pagaCliente = (porque) => quienPaga(false, 'Paga el cliente', porque, 'recibo');
const quienDe = (o) => o.paga === 'cliente' ? pagaCliente(o.sinReparar ? 'No aceptó el presupuesto.' : 'La garantía no lo cubre.')
  : o.paga === 'proveedor' ? quienPaga(0, 'Lo cubre el proveedor', `${o.prov[0]}, hasta el ${fechaLarga(o.prov[1])}.`) : quienPaga(0, 'Lo cubre la garantía', `Vale hasta el ${fechaLarga(o.hasta)}.`);
function pintarOrden(enfocar) {
  const o = actual(), p = PASO[o.e], [estado, clase] = ESTADOS[o.e];
  $('#main').innerHTML = `<header class="head">${bola('atras', 'Volver al tablero', 'data-salir')}<h1 tabindex="-1">Orden ${o.id}</h1><span class="estado estado--${clase}">${estado}</span></header>
    <div class="body"><section class="det" aria-label="Paso de la orden" data-estado="${o.e}">${p.html(o)}</section>
      <aside class="side" aria-label="Equipo"><h2>${o.n}</h2><small>${o.serie}</small><span class="retrato">${foto(o.cat)}</span>${quienDe(o)}
        <dl class="datos">${dato('persona', 'Cliente', o.cli)}${o.tel[0] === '9' ? dato('llamar', 'Teléfono', o.tel) : ''}${o.e === 'RECIBIDO' ? '' : dato('servicio', 'Falla', o.falla)}${dato('fecha', 'Recibido', fechaLarga(iso(dia(HOY) - o.hace)), o.hace ? `Hace ${plural(o.hace, 'día', 'días')}` : 'Hoy')}${dato('personal', 'Técnico', o.tec || 'Sin asignar')}</dl>
        ${PUEDE('editar') ? `<div class="side__acts"><button class="btn btn--pri" type="button" data-sigue>${p.boton(o)}</button></div>` : ''}</aside></div>`;
  if (enfocar) $('h1').focus();
}
const abrir = (id) => { SEL = id; const o = actual(); MARCAS = false; A = { diag: o.diag || '', como: '', rep: o.rep.map((x) => [...x]), mano: o.mano ? String(o.mano) : '', resp: '', via: '', firma: false, hizo: '', serie: '', dev: [] }; };
function seguir() {
  const o = actual(), antes = o.e, p = PASO[o.e];
  MARCAS = true;
  if (p.faltan && !sinFaltas(p.faltan(o))) return;
  HECHO = p.hacer(o);
  if (HECHO) { const id = SEL; SEL = ''; pintar(); const t = $(`[data-o="${id}"]`); if (t) { t.classList.add('order--sel'); t.focus(); } else $('#q').focus(); } else if (o.e !== antes) { abrir(o.id); pintar(true); }
}

// ---------- Recibir un equipo: todo en una pantalla y, al lado, quién paga ----------
const NUEVO = () => ({ busca: '', equipo: '', cli: '', tel: '', falla: '', detalle: '', fotos: 0, golpes: false, deja: [] });
const hallada = () => limpio(R.busca).length > 5 && VENDIDAS.find((v) => limpio(v.serie).replace(/^(imei|serie)/, '') === limpio(R.busca));
const cubre = (v) => v && dia(v.hasta) >= dia(HOY) && !R.golpes;
function pintarRecibir(enfocar) {
  const v = hallada(), ajeno = !v && limpio(R.busca).length > 5;
  const quien = v ? (cubre(v) ? quienPaga(0, 'Lo cubre la garantía', `Vale hasta el ${fechaLarga(v.hasta)}.`) : pagaCliente(R.golpes ? 'Llega con golpes o líquido.' : `La garantía venció el ${fechaLarga(v.hasta)}.`)) : ajeno ? pagaCliente('No se vendió en la tienda.') : '';
  $('#main').innerHTML = `<header class="head">${bola('atras', 'Volver al tablero', 'data-salir')}<h1 tabindex="-1">Recibir equipo</h1></header>
    <div class="body"><section class="det" aria-label="Datos del equipo">
      ${caja1('busca', 'IMEI o serie del equipo', R.busca, '', 'placeholder="Escanéalo o escríbelo"')}
      ${ajeno ? `<div class="tres">${caja1('equipo', 'Equipo', R.equipo)}${caja1('cli', 'Cliente', R.cli)}${caja1('tel', 'Teléfono', R.tel, '', 'inputmode="tel"')}</div>` : ''}
      ${grupo('falla', '¿Qué le pasa?', FALLAS, R.falla)}${campoDetalle(R)}${campoFotos(R, v ? v.cat : 'cel', R.golpes)}<div class="solo">${tog('Tiene golpes o líquido', R.golpes, 'id="golpes"')}</div>${campoDeja(R)}</section>
    <aside class="side" aria-label="Equipo">${v || ajeno ? `<h2>${v ? v.n : esc(R.equipo) || 'Equipo de otra tienda'}</h2>${v ? `<small>${v.serie}</small>` : ''}<span class="retrato">${foto(v ? v.cat : 'cel')}</span>${quien}${v ? `<dl class="datos">${dato('persona', 'Cliente', v.cli)}${dato('llamar', 'Teléfono', v.tel)}${dato('inventario', 'Proveedor', v.prov[0], `Hasta el ${fechaLarga(v.prov[1])}`)}</dl>` : ''}` : `<div class="vacio"><span class="bola bola--suave">${linea(ICONOS.escanear)}</span><p>Escanea el equipo para saber si lo cubre la garantía.</p></div>`}
      <div class="side__acts"><button class="btn btn--pri" type="button" data-guardar>Recibir equipo</button><button class="btn btn--sec" type="button" data-salir>Cancelar</button></div></aside></div>`;
  if (enfocar) $('[data-a="busca"]').focus();
}
function faltanRecibir() {
  const ajeno = !!$('[data-campo="equipo"]'), corto = limpio(R.busca).length < 6;
  return [['busca', corto ? 'Escanea o escribe el IMEI o la serie.' : ''], ['equipo', ajeno && !R.equipo.trim() ? 'Escribe qué equipo es.' : ''], ['cli', ajeno && !R.cli.trim() ? 'Escribe el nombre.' : ''],
    ['tel', ajeno && !/^9\d{8}$/.test(R.tel.replace(/\s/g, '')) ? 'Escribe los 9 números del celular.' : ''], ['falla', R.falla ? '' : 'Elige la falla.'], ['detalle', R.falla === 'Otra' && !R.detalle.trim() ? 'Escribe qué le pasa.' : ''],
    ['fotos', R.golpes && !R.fotos ? 'Agrega una foto del golpe o del líquido.' : '']];
}
function recibir() {
  MARCAS = true;
  if (!sinFaltas(faltanRecibir())) return;
  const v = hallada(), base = v || { n: R.equipo.trim(), cat: 'cel', serie: `Serie ${R.busca}`, cli: R.cli.trim(), tel: R.tel };
  ORDENES.push(X('0413', 'RECIBIDO', 0, esc(base.n), base.cat, esc(base.serie), esc(base.cli), esc(base.tel), R.falla === 'Otra' ? esc(R.detalle) : R.falla, cubre(v) ? 'tienda' : 'cliente', { hasta: base.hasta, prov: base.prov, deja: R.deja, fotos: R.fotos }));
  HECHO = `Orden OS-2027-0413 creada para ${esc(base.cli)}.`; R = null; pintar();
  const t = $('[data-o="OS-2027-0413"]'); t.classList.add('order--sel'); t.focus();
}

// ---------- Eventos ----------
function pintar(enfocar) {
  if (R) pintarRecibir(enfocar); else if (SEL) pintarOrden(enfocar); else return pintarTablero();
  if (MARCAS) (R ? faltanRecibir() : PASO[actual().e].faltan ? PASO[actual().e].faltan(actual()) : []).forEach(([id, t]) => senalar(id, t));
}
const volver = () => { const id = SEL; SEL = ''; R = null; pintar(); ($(`[data-o="${id}"]`) || $('[data-recibir]')).focus(); };
const repsDe = () => actual().e === 'EN_REPARACION' ? actual().rep : A.rep;
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset, xs = SEL && !R ? repsDe() : [];
  HECHO = '';
  if (d.o) { abrir(d.o); pintar(true); }
  else if ('recibir' in d) { R = NUEVO(); MARCAS = false; pintar(true); }
  else if ('tarde' in d) { TARDES = !TARDES; pintar(); $('[data-tarde]').focus(); }
  else if ('limpiar' in d) { Q = ''; MIAS = TARDES = false; pintar(); $('#q').focus(); }
  else if ('reintentar' in d) { cfg.error = false; pintar(); }
  else if ('salir' in d) volver();
  else if ('sigue' in d) seguir();
  else if ('guardar' in d) recibir();
  else if ('foto' in d) { R.fotos += 1; pintar(); ($('.fotos__mas') || $('[data-quitar-foto]')).focus(); }
  else if ('quitarFoto' in d) { R.fotos -= 1; pintar(); $('.fotos__mas').focus(); }
  else if ('firma' in d) { A.firma = !A.firma; pintar(); $('[data-firma]').focus(); }
  else if (d.mas) { xs.find(([k]) => k === d.mas)[1] += 1; pintar(); $(`[data-mas="${d.mas}"]`).focus(); }
  else if (d.menos) { const x = xs.find(([k]) => k === d.menos); x[1] -= 1; pintar(); $(`[data-${x[1] === 1 ? 'mas' : 'menos'}="${d.menos}"]`).focus(); }
  else if (d.sin) { xs.splice(xs.findIndex(([k]) => k === d.sin), 1); pintar(); $('#rep-mas').focus(); }
});
document.addEventListener('input', (e) => {
  const t = e.target, d = t.dataset;
  const vuelve = (sel, p = t.selectionStart) => { pintar(); const x = $(sel); x.focus(); if (p != null && x.setSelectionRange) x.setSelectionRange(p, p); };
  if (t.id === 'q') { Q = t.value; vuelve('#q'); }
  else if (t.id === 'mias') { MIAS = t.checked; pintar(); $('#mias').focus(); }
  else if (t.id === 'rep-mas') { repsDe().push([t.value, 1]); if (actual().e === 'EN_REPARACION' && !REPUESTOS[t.value][2]) actual().falta = true; pintar(); $('#rep-mas').focus(); }
  else if (t.id === 'sin-rep') { actual().falta = t.checked; pintar(); $('#sin-rep').focus(); }
  else if (t.id === 'golpes') { R.golpes = t.checked; pintar(); $('#golpes').focus(); }
  else if (t.id === 'detalle') { R.detalle = t.value; vuelve('#detalle'); }
  else if (d.a) { (R || A)[d.a] = t.value; vuelve(`[data-a="${d.a}"]`); }
  else if (d.deja) R.deja = $$('[data-deja]:checked').map((x) => x.dataset.deja);
  else if (d.dev) { A.dev = $$('[data-dev]:checked').map((x) => x.dataset.dev); pintar(); $(`[data-dev="${d.dev}"]`).focus(); }
  else if (t.type === 'radio') { (R || A)[t.name] = t.value; pintar(); $(`[name="${t.name}"]:checked`).focus(); }
});

// La ficha de una garantía abre su orden con ?orden=
const pedida = new URLSearchParams(location.search).get('orden') || (cfg.sel && `OS-2027-${cfg.sel}`);
if (pedida && ORDENES.some((o) => o.id === pedida)) { abrir(pedida); Object.assign(A, cfg.a); }
if (cfg.recibir) R = { ...NUEVO(), ...cfg.recibir };
pintar();
if (cfg.tocar) (R ? recibir : seguir)();
