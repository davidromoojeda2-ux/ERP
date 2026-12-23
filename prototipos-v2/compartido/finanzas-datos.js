// Finanzas de julio de 2027 (RF-FIN-01 a 03). Datos inventados; hoy = 30/07/2027. Montos en céntimos y con IGV. Va después de comisiones-datos.js.
// Las ventas y las devoluciones salen de VENTAS, así las dos pantallas cuentan lo mismo. Lo que se debe viene de Compras; lo que nos deben, de las ventas al crédito.
Object.assign(ICONOS, {
  luz: '<path d="M17 34C17 29 11 26 11 18A13 13 0 0 1 37 18C37 26 31 29 31 34ZM18 41H30"/>', internet: '<path d="M6 19C16 9 32 9 42 19M13 27C19 21 29 21 35 27M24 36V36.1" />',
  movilidad: '<path d="M6 32V23L12 12H33L42 23V32ZM6 23H42"/><circle cx="14" cy="34" r="4.500"/><circle cx="34" cy="34" r="4.500"/>',
  tarjeta: '<rect x="5" y="10" width="38" height="28" rx="5"/><path d="M5 19H43M12 30H20"/>', celular: '<rect x="14" y="5" width="20" height="38" rx="5"/><path d="M21 37H27"/>',
  billete: '<rect x="4" y="12" width="40" height="24" rx="4"/><circle cx="24" cy="24" r="5.500"/><path d="M11 24V24.100M37 24V24.100" stroke-width="5"/>', devuelta: '<path d="M8 18H31A10 10 0 0 1 31 38H16M16 9L7 18L16 27"/>',
});
// Líneas de lo que entra y lo que sale. En «Entró y salió» se juntan las chicas: luz, agua e internet, y movilidad con otros
const JUNTA = { luz: 'servicios', internet: 'servicios', movilidad: 'otro' };
const ENTRA = { tarjeta: ['Tarjeta', 'tarjeta'], yape: ['Yape y Plin', 'celular'], efectivo: ['Efectivo', 'billete'], empresas: ['Cobros a empresas', 'clientes'] };
const SALE = { compra: ['Mercadería', 'compras'], sueldos: ['Sueldos y comisiones', 'personal'], alquiler: ['Alquiler', 'tienda'], publicidad: ['Publicidad', 'campanas'], luz: ['Luz y agua', 'luz'], internet: ['Internet', 'internet'], movilidad: ['Movilidad', 'movilidad'], otro: ['Otros gastos', 'recibo'], devuelta: ['Devoluciones', 'devuelta'] };
const conIgvDe = (c) => Math.round(c * 1.18);
const totalVenta = (v) => v.lin.reduce((s, x) => s + (x.pub ? Math.round(x.pub * x.cant * (100 - x.desc) / 100) : conIgvDe(x.base)), 0);

// ---------- Lo que falta pagar y lo que falta cobrar. pagos = [fecha, monto, cómo] ----------
const porPagar = (quien, doc, tipo, t, f, vence, soles, oc = '', pagos = []) => ({ lado: 'pagar', quien, doc, tipo, t, f, vence, total: Math.round(soles * 100), oc, pagos });
const CUENTAS = [
  porPagar('Deltron', 'F032-0048817', 'compra', 'CEN', '2027-07-12', '2027-07-27', 8496, 'OC-0142'),
  porPagar('Luz del Centro', 'S001-1180452', 'luz', 'CEN', '2027-07-15', '2027-07-30', 684.2),
  porPagar('Intcomex', 'F014-0011874', 'compra', 'CEN', '2027-07-01', '2027-07-31', 24780, 'OC-0137', [['2027-07-19', 1000000, 'Transferencia']]),
  porPagar('Inmobiliaria San Martín', 'E001-0000318', 'alquiler', 'MIR', '2027-07-26', '2027-08-05', 5200),
  porPagar('Audio Norte', 'F003-0002291', 'compra', 'SIS', '2027-07-10', '2027-08-09', 6372, 'OC-0140'),
  porPagar('Conecta Perú', 'S014-0099217', 'internet', 'MIR', '2027-07-20', '2027-08-10', 159.9),
  porPagar('Deltron', 'F032-0049102', 'compra', 'MIR', '2027-07-27', '2027-08-11', 12390, 'OC-0149'),
  porPagar('Intcomex', 'F014-0012050', 'compra', 'CEN', '2027-07-20', '2027-08-19', 31860, 'OC-0145'),
  porPagar('Intcomex', 'F014-0012133', 'compra', 'SIS', '2027-07-28', '2027-08-27', 18290, 'OC-0150'),
  ...VENTAS.filter((v) => v.est === 'credito').map((v) => ({ lado: 'cobrar', quien: v.cli, doc: v.doc, tipo: 'empresas', t: v.t, f: v.f, vence: v.vence, total: totalVenta(v), venta: v, pagos: v.doc === 'F002-000109' ? [['2027-07-20', 300000, 'Transferencia']] : [] })),
].map((c, i) => ({ ...c, id: i }));
const pagadoDe = (c) => c.pagos.reduce((s, p) => s + p[1], 0), faltaDe = (c) => c.total - pagadoDe(c), enDias = (c) => dia(c.vence) - dia(EL_DIA);

// ---------- Lo ya pagado en julio y en junio: [día, a quién, documento, tipo, tienda, soles] ----------
const PAGADO = [
  [1, 'Inmobiliaria San Martín', 'E001-0000301', 'alquiler', 'CEN', 6500], [1, 'Inmobiliaria San Martín', 'E001-0000302', 'alquiler', 'MIR', 5200], [1, 'Teresa Lazo', 'E001-0000077', 'alquiler', 'SIS', 4100],
  [6, 'Intcomex', 'F014-0011402', 'compra', 'CEN', 72400], [6, 'Intcomex', 'F014-0011403', 'compra', 'MIR', 41200], [7, 'Intcomex', 'F014-0011404', 'compra', 'SIS', 24600],
  [9, 'Andes Accesorios', 'F002-0004410', 'compra', 'CEN', 6450], [9, 'Andes Accesorios', 'F002-0004411', 'compra', 'SIS', 2900], [13, 'Conecta Perú', 'S014-0098811', 'internet', 'CEN', 189.9], [13, 'Conecta Perú', 'S014-0098812', 'internet', 'SIS', 159.9],
  [14, 'Deltron', 'F032-0048120', 'compra', 'CEN', 36850], [14, 'Deltron', 'F032-0048121', 'compra', 'MIR', 21600], [15, 'Deltron', 'F032-0048122', 'compra', 'SIS', 9800],
  [16, 'Meta', 'FB-2210458', 'publicidad', 'CEN', 1800], [16, 'Meta', 'FB-2210459', 'publicidad', 'MIR', 1200], [16, 'Meta', 'FB-2210460', 'publicidad', 'SIS', 600],
  [20, 'Audio Norte', 'F003-0002188', 'compra', 'CEN', 9300], [20, 'Audio Norte', 'F003-0002189', 'compra', 'MIR', 7900], [21, 'Luz del Centro', 'S001-1179004', 'luz', 'MIR', 540.6], [21, 'Luz del Centro', 'S001-1179005', 'luz', 'SIS', 412.3],
  [23, 'Taxi a Miraflores', '', 'movilidad', 'CEN', 38], [27, 'Pintura del local', 'B004-0008123', 'otro', 'MIR', 320],
];
// Todo lo que se movió en un mes: { f, linea, quien, t, monto, sale }
const MEDIOS_V = ['tarjeta', 'tarjeta', 'yape', 'efectivo', 'tarjeta', 'yape'];
function movimientos(mes) {
  const xs = VENTAS.filter((v) => v.f.startsWith(mes) && !v.est).map((v) => ({ f: v.f, linea: MEDIOS_V[v.id % 6], quien: v.doc, t: v.t, monto: totalVenta(v) }));
  VENTAS.filter((v) => v.f.startsWith(mes) && v.est === 'dev').forEach((v) => xs.push({ f: v.f, linea: 'devuelta', quien: v.doc, t: v.t, monto: totalVenta(v), sale: true }));
  CUENTAS.forEach((c) => c.pagos.filter((p) => p[0].startsWith(mes)).forEach((p) => xs.push({ f: p[0], linea: c.tipo, quien: c.quien, t: c.t, monto: p[1], sale: c.lado === 'pagar' })));
  if (mes > '2027-07') return xs;
  PAGADO.forEach(([d, quien, , linea, t, s]) => xs.push({ f: `${mes}-${String(d).padStart(2, '0')}`, linea, quien, t, monto: Math.round(s * (mes === '2027-06' && linea === 'compra' ? 94 : 100)), sale: true }));
  const antes = mes === '2027-07' ? '2027-06' : '2027-05';                 // los sueldos se pagan al empezar el mes siguiente
  Object.entries(FIJOS).forEach(([t, fijo]) => xs.push({ f: `${mes}-02`, linea: 'sueldos', quien: `Sueldos y comisiones de ${antes === '2027-06' ? 'junio' : 'mayo'}`, t, monto: fijo + VENDEDORES.filter((q) => q.t === t).reduce((s, q) => s + cuentas(q.id, '2027-06').gano, 0), sale: true }));
  return xs;
}
const sumaDe = (xs) => xs.reduce((s, m) => s + m.monto, 0);
