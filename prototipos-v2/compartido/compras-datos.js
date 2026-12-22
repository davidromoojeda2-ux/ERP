// Datos de ejemplo de Compras (RF-PUR-01 a 08), comunes a la web y la app. Va después de inventario-datos.js. Hoy = 22/02/2027.
// Los RUC, nombres y teléfonos son inventados. pago = días para pagar (0 = al contado); gar = meses de garantía del proveedor.
const AHORA = '2027-02-22';
const PROVEEDORES = [
  { id: 'intcomex', n: 'Intcomex', ruc: '20999000111', c: 'Mariela Ríos', tel: '981 440 207', pago: 30, gar: 12 },
  { id: 'deltron', n: 'Deltron', ruc: '20999000222', c: 'Óscar Peña', tel: '972 316 058', pago: 15, gar: 12 },
  { id: 'andes', n: 'Andes Accesorios', ruc: '20999000333', c: 'Rosa Tello', tel: '955 802 641', pago: 0, gar: 3 },
  { id: 'audio', n: 'Audio Norte', ruc: '20999000444', c: 'Julio Salas', tel: '964 173 920', pago: 30, gar: 6 },
];
// lin = [código, pedidos, recibidos, costo sin IGV en céntimos]; q = quién la hizo; fac = [número, hasta cuándo se paga]
const L = (sku, pide, llego = 0, costo = VAR[sku].v.costo) => [sku, pide, llego, costo];
const COMPRAS = [
  { id: 'OC-0061', est: 'BORRADOR', prov: 'intcomex', t: 'MIR', f: '2027-02-22', llega: '2027-03-02', q: 'Jorge Ramos', lin: [L('MBA-M3-13', 2), L('IP15-128-NG', 3)] },
  { id: 'OC-0060', est: 'POR_APROBAR', prov: 'deltron', t: 'MIR', f: '2027-02-22', llega: '2027-02-26', q: 'Jorge Ramos', lin: [L('LNV-SLIM5-I5', 3), L('LG-24MR400', 4)] },
  { id: 'OC-0059', est: 'POR_APROBAR', prov: 'audio', t: 'SIS', f: '2027-02-21', llega: '2027-02-27', q: 'Beatriz Luna', lin: [L('JBL-T520BT', 20), L('JBL-GO4-NG', 16)] },
  { id: 'OC-0058', est: 'PEDIDA', prov: 'intcomex', t: 'MIR', f: '2027-02-18', llega: '2027-02-22', q: 'Jorge Ramos', lin: [L('SM-A556-256', 4), L('MOTO-G84-256', 2), L('EP-TA800', 10)] },
  { id: 'OC-0057', est: 'PEDIDA', prov: 'deltron', t: 'SIS', f: '2027-02-12', llega: '2027-02-19', q: 'Jorge Ramos', lin: [L('LOG-M185', 12), L('LOG-K380', 5)] },
  { id: 'OC-0056', est: 'PARCIAL', prov: 'andes', t: 'MIR', f: '2027-02-15', llega: '2027-02-24', q: 'Jorge Ramos', lin: [L('FND-MGS-TR', 10, 6), L('MIC-IP15', 20, 20)] },
  { id: 'OC-0055', est: 'RECIBIDA', prov: 'intcomex', t: 'MIR', f: '2027-02-09', llega: '2027-02-17', q: 'Jorge Ramos', lin: [L('IP15-256-AZ', 2, 2)] },
  { id: 'OC-0053', est: 'RECIBIDA', prov: 'intcomex', t: 'MIR', f: '2027-02-05', llega: '2027-02-11', q: 'Jorge Ramos', lin: [L('EP-TA800', 5, 5, 5400)], fac: ['F014-0010022', '2027-03-13'] },
  { id: 'OC-0052', est: 'ANULADA', prov: 'andes', t: 'SIS', f: '2027-02-03', llega: '2027-02-09', q: 'Jorge Ramos', lin: [L('FND-S21-SIL', 15)] },
];
const PROV = Object.fromEntries(PROVEEDORES.map((p) => [p.id, p]));
const conIgv = (c) => Math.round(c * 118 / 100);
const costoDe = (lin, i = 1) => lin.reduce((s, l) => s + l[i] * l[3], 0);     // i = 1 lo pedido, 2 lo recibido; sin IGV
const cuantosDe = (lin, i = 1) => lin.reduce((s, l) => s + l[i], 0);
