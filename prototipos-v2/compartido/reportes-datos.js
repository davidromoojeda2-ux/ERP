// Reportes y proyecciones (RF-REP-01 a 03, RF-INV-11, CU-13). Datos inventados. Hoy = 20/07/2027 15:43. Montos en céntimos y sin IGV, como las metas y los costos.
// Todo sale de las mismas ventas de Comisiones y Finanzas. Lo usan la web y la app. Va después de comisiones-datos.js.
const DIA_R = '2027-07-20', HORA_R = '15:43', MES_R = '2027-07';
['ver', 'exportar', 'proyecciones'].forEach((a) => PERFIL.gerente.perms.add(`reportes.${a}`));
MOD.reportes.p.ganancia = 'Ver costos y ganancia';
['gerente', 'contador'].forEach((k) => PERFIL[k].perms.add('reportes.ganancia'));
const HECHAS = VENTAS.filter((v) => v.est !== 'espera' && (v.f < DIA_R || (v.f === DIA_R && v.h <= HORA_R)));
const signoDe = (v) => v.est === 'dev' ? -1 : 1, ventaDe = (v) => signoDe(v) * v.lin.reduce((s, x) => s + x.base, 0);
const gananciaDe = (v) => signoDe(v) * v.lin.reduce((s, x) => s + x.base - (x.costo || 0), 0);
const vendidoDe = (xs) => xs.reduce((s, v) => s + ventaDe(v), 0), ganadoDe = (xs) => xs.reduce((s, v) => s + gananciaDe(v), 0), cuantasDe = (xs) => xs.filter((v) => v.est !== 'dev').length;
const enTienda = (xs, t) => t ? xs.filter((v) => v.t === t) : xs;

// ---------- Mercadería: lo que hay hoy en cada tienda. [Centro, Miraflores, San Isidro]. Lo que ya no se pide (sale) se vende hasta que se acaba ----------
const HAY = {
  'IP15-128-NG': [6, 4, 3], 'IP15-128-AZ': [2, 5, 1], 'IP15-256-NG': [4, 2, 2], 'IP15-256-AZ': [0, 3, 1], 'SM-A556-256': [2, 5, 4], 'SM-S721-256': [2, 1, 2], 'MOTO-G84-256': [1, 3, 2], 'RN13P-256': [5, 6, 2], 'MBA-M3-13': [2, 3, 1], 'LNV-SLIM5-I5': [1, 2, 0], 'LG-24MR400': [9, 7, 6],
  'EP-TA800': [2, 1, 1], 'MDY-11-EZ': [14, 9, 11], A2147: [11, 8, 6], 'CBL-CC-1M': [22, 16, 18], 'FND-MGS-TR': [3, 2, 4], 'FND-S21-SIL': [8, 6, 5], 'MIC-IP15': [4, 9, 6], 'LOG-M185': [10, 12, 7], 'LOG-K380': [6, 4, 5], 'JBL-T520BT': [3, 2, 1], 'JBL-GO4-NG': [5, 6, 4], 'JBL-GO4-AZ': [7, 5, 4],
};
const SKU = PRODUCTOS.flatMap((p) => p.v.filter((v) => v.pub && (p.activo || HAY[v.sku])).map((v) => ({ sku: v.sku, sale: !p.activo, n: nombreV(p, v), cat: p.cat, marca: p.marca, costo: v.costo, hay: HAY[v.sku] || [0, 0, 0] })));
// Lo que lleva más de 90 días sin venderse: [nombre, categoría, marca, costo, existencias, última venta]
[['Huawei Watch Fit 3', 'cel', 'Huawei', 31000, [2, 3, 1], '2027-04-02'], ['Teclado Logitech MX Keys', 'mou', 'Logitech', 34500, [1, 2, 2], '2027-04-11'], ['Funda iPhone 13 silicona', 'fun', 'Tech Solutions', 1400, [9, 12, 7], '2027-03-18']].forEach(([n, cat, marca, costo, hay, ultima], i) => SKU.push({ sku: `VIEJO-${i}`, n, cat, marca, costo, hay, ultima }));
const cuantoHay = (x, t = '') => t ? x.hay[Object.keys(SUCURSALES).indexOf(t)] : x.hay.reduce((a, b) => a + b, 0);
// Ritmo: unidades por día según las ventas de los últimos 90 días (docs/02 §14.4). Los datos de ejemplo empiezan el 1 de junio: se divide entre los días que hay
const DIAS_R = dia(DIA_R) - dia('2027-06-01') + 1;
const salidas = (x, t = '') => enTienda(HECHAS, t).flatMap((v) => v.lin.filter((l) => l.n === x.n).map((l) => ({ v, cant: signoDe(v) * l.cant })));
const ritmo = (x, t = '') => Math.max(0, salidas(x, t).reduce((s, l) => s + l.cant, 0)) / DIAS_R;
const alcanza = (x, t = '') => { const r = ritmo(x, t); return r ? Math.floor(cuantoHay(x, t) / r) : Infinity; };
const quieto = (x) => !!x.ultima && dia(DIA_R) - dia(x.ultima) > 90;

// ---------- Proyección del mes: lo vendido más lo que falta, al ritmo de los últimos 28 días ----------
const METAS_R = (t = '') => VENDEDORES.filter((q) => !t || q.t === t).reduce((s, q) => s + (METAS[MES_R][q.id] || 0), 0) * 100;
function proyeccion(t = '') {
  const xs = enTienda(HECHAS, t), va = vendidoDe(xs.filter((v) => v.f.startsWith(MES_R))), d0 = dia(DIA_R), por = vendidoDe(xs.filter((v) => dia(v.f) >= d0 - 28 && dia(v.f) < d0)) / 28;
  const hoy = vendidoDe(xs.filter((v) => v.f === DIA_R)), falta = Math.round(por * 11 + Math.max(0, por - hoy)), meta = METAS_R(t);
  // semanas de lunes a domingo; la primera y la última van cortadas
  const semanas = [[1, 4], [5, 11], [12, 18], [19, 25], [26, 31]].map(([a, b]) => ({ a, b, va: vendidoDe(xs.filter((v) => v.f.startsWith(MES_R) && Number(v.f.slice(8)) >= a && Number(v.f.slice(8)) <= b)), falta: Math.round(b <= 20 ? 0 : a > 20 ? por * (b - a + 1) : por * 5 + Math.max(0, por - hoy)) }));
  return { va, falta, cierra: va + falta, meta, semanas };
}
// Qué reponer: lo que alcanza para menos de 14 días, hasta tener para 30 (docs/02 §14.4). Cada marca se le compra a su proveedor
const PROVEE = { Apple: 'Intcomex', Samsung: 'Intcomex', Motorola: 'Intcomex', Xiaomi: 'Intcomex', Lenovo: 'Deltron', LG: 'Deltron', Logitech: 'Deltron', JBL: 'Audio Norte' };
const reponer = (t = '') => (t ? [t] : Object.keys(SUCURSALES)).flatMap((k) => SKU.map((x) => ({ ...x, t: k, dias: alcanza(x, k), pedir: Math.ceil(ritmo(x, k) * 30) - cuantoHay(x, k), prov: PROVEE[x.marca] || 'Andes Accesorios' }))).filter((x) => !x.sale && x.dias < 14 && x.pedir > 1).sort((a, b) => a.dias - b.dias || b.pedir - a.pedir);

// ---------- Lo que entró y salió de un producto (RF-INV-05), de lo último a lo primero, con lo que quedaba después ----------
function kardexDe(x, t = '') {
  const llegan = [['2027-07-14', 'OC-0147'], ['2027-06-28', 'OC-0138'], ['2027-06-10', 'OC-0129']], mueve = salidas(x, t).map(({ v, cant }) => ({ f: v.f, h: v.h, que: cant < 0 ? 'Devolución' : 'Venta', doc: v.doc, t: v.t, c: -cant }));
  llegan.forEach(([f, doc], i) => { if (!x.ultima) mueve.push({ f, h: '09:30', que: 'Compra', doc, t: t || ['CEN', 'MIR', 'SIS'][i], c: Math.max(3, Math.ceil(ritmo(x, t) * 16)) }); });
  mueve.sort((a, b) => `${b.f}${b.h}`.localeCompare(`${a.f}${a.h}`));
  let queda = cuantoHay(x, t);
  const xs = []; for (const m of mueve) { if (queda < 0 || queda - m.c < 0) break; xs.push({ ...m, queda }); queda -= m.c; }
  return xs;
}

// ---------- El día y el mes desde el teléfono: ayer a esta hora, quién vendió, cómo pagaron y cuánto falta por día ----------
const AYER_R = '2027-07-19', delDia = (t, f, h = '24') => enTienda(HECHAS, t).filter((v) => v.f === f && v.h <= h);
// Cada vendedor cuenta su parte cuando la venta se hizo entre dos
const vendieron = (xs) => VENDEDORES.map((q) => { const ys = xs.filter((v) => v.con.some(([k]) => k === q.id)); return { q, v: ys.reduce((s, v) => s + Math.round(ventaDe(v) * v.con.find(([k]) => k === q.id)[1] / 100), 0), n: cuantasDe(ys) }; }).filter((x) => x.n).sort((a, b) => b.v - a.v);
// Lo que entró es lo que pagó el cliente, con IGV; el medio es el mismo que ve Finanzas. Lo que se vendió al crédito todavía no entra
const MEDIO_R = ['tarjeta', 'tarjeta', 'yape', 'efectivo', 'tarjeta', 'yape'], conIgvR = (v) => signoDe(v) * v.lin.reduce((s, x) => s + (x.pub ? Math.round(x.pub * x.cant * (100 - x.desc) / 100) : Math.round(x.base * 1.18)), 0);
const pagaron = (xs) => ['tarjeta', 'yape', 'efectivo'].map((k) => { const ys = xs.filter((v) => v.est !== 'credito' && MEDIO_R[v.id % 6] === k); return { k, v: ys.reduce((s, v) => s + conIgvR(v), 0), n: ys.length }; }).filter((x) => x.n).sort((a, b) => b.v - a.v);
// Desde mañana hasta fin de mes: lo que hay que vender cada día para llegar a la meta, y lo que se vende ahora (últimos 28 días)
const porDia = (t = '', meta = METAS_R(t)) => { const p = proyeccion(t); return { hace: Math.max(0, Math.ceil((meta - p.va) / (diasMesR - 20))), va: Math.round(vendidoDe(enTienda(HECHAS, t).filter((v) => dia(v.f) >= dia(DIA_R) - 28 && dia(v.f) < dia(DIA_R))) / 28) }; };
const diasMesR = 31, costoDe = (xs) => xs.reduce((s, x) => s + x.costo * x.pedir, 0), parado = (t = '') => SKU.filter((x) => quieto(x) && cuantoHay(x, t)).map((x) => ({ x, hay: cuantoHay(x, t), vale: x.costo * cuantoHay(x, t) })).sort((a, b) => b.vale - a.vale);
