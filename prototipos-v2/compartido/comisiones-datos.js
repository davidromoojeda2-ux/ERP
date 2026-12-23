// Comisiones de julio de 2027 (RF-REM-04 a 07, 11, 12 y 14). Datos inventados. Hoy = 30/07/2027 15:43. Montos en céntimos.
// Los usan la web y la app: Diego Ramos ve en su teléfono lo mismo que la tienda ve en la web. Usa admin.js, catalogo-datos.js, taller.js y pos-dibujos.js.
const EL_DIA = '2027-07-30';
// Acciones propias del módulo: cambiar reglas (solo el administrador, como los sueldos) y poner metas (administrador y gerente, las de todas; supervisor, las de su tienda)
Object.assign(MOD.personal.p, { sueldos: 'Cambiar sueldos y comisiones', metas: 'Poner las metas de venta' });
['ver', 'crear', 'editar', 'sueldos', 'metas'].forEach((a) => PERFIL.admin.perms.add(`personal.${a}`));
PERFIL.gerente.perms.add('personal.metas');
MOD.ventas.p.metas = 'Poner las metas de su tienda'; PERFIL.supervisor.perms.add('ventas.metas');
USUARIOS.push({ u: 'rmedina', n: 'Rosa Medina', asig: [['rrhh', '*']], mfa: true, ult: '30/07 08:50', ses: [] });
Object.assign(CARAS, {
  'Rocío Salazar': ['#D59E75', 'media', '#5A3220', 'falla-suave'], 'Daniela Rojas': ['#DFAC86', 'largo', '#5A3220', 'cobalto-suave'],
  'Bruno Salcedo': ['#C08960', 'rulos', '#3A241A', 'etiqueta-suave', 1], 'Renzo Aguilar': ['#C88E64', 'corto', '#4A2E20', 'cobalto-suave'],
});
// pct = su porcentaje, de lo que vende o de su mano de obra; vende = lo que lleva en el mes, sin IGV y en soles
const VENDEDORES = [
  { id: 'aquispe', n: 'Andrea Quispe', t: 'CEN', pct: 4, vende: [66500, 61000] }, { id: 'dramos', n: 'Diego Ramos', t: 'CEN', pct: 2, vende: [42000, 51000] },
  { id: 'ktorres', n: 'Kevin Torres', t: 'CEN', pct: 10, taller: true, vende: [4900, 5300] }, { id: 'lvargas', n: 'Lucía Vargas', t: 'CEN', pct: 1.5, vende: [20500, 22000] },
  { id: 'mhuaman', n: 'Marco Huamán', t: 'CEN', pct: 4, vende: [17000, 24000] }, { id: 'rsalazar', n: 'Rocío Salazar', t: 'MIR', pct: 2, vende: [52000, 40000] },
  { id: 'drojas', n: 'Daniela Rojas', t: 'MIR', pct: 2, vende: [36500, 47000] }, { id: 'bsalcedo', n: 'Bruno Salcedo', t: 'SIS', pct: 2, vende: [28500, 38000] },
  { id: 'raguilar', n: 'Renzo Aguilar', t: 'SIS', pct: 2, entro: '2027-07-19', vende: [9000, 0] },
];
const VENDE = Object.fromEntries(VENDEDORES.map((x) => [x.id, x]));
const METAS = {
  '2027-06': { aquispe: 60000, dramos: 60000, ktorres: 5000, lvargas: 25000, mhuaman: 30000, rsalazar: 45000, drojas: 45000, bsalcedo: 45000 },
  '2027-07': { aquispe: 65000, dramos: 60000, ktorres: 6000, lvargas: 25000, mhuaman: 40000, rsalazar: 50000, drojas: 50000, bsalcedo: 45000 },
};
// Sueldos fijos del mes de toda la tienda, no solo de quien vende: para saber cuánto cuesta el personal por lo vendido
const FIJOS = { CEN: 780000, MIR: 630000, SIS: 410000 };

// ---------- Reglas: cada una empieza en su fecha y no se corrige; al cambiarla se crea otra (RN-14) ----------
// distintos = lo que no usa el porcentaje de cada persona; pct 0 = no paga. Manda el producto, luego la marca y luego la categoría
const REGLAS = [
  { desde: '2027-05-03', quien: 'Elena Paredes', base: 'venta', distintos: [['cat', 'cel', 1], ['cat', 'acc', 4]], descuento: null, tramos: [], tope: null, credito: true, garantia: null, avisa: true },
  { desde: '2027-07-01', quien: 'Elena Paredes', base: 'venta', distintos: [['cat', 'cel', 1.5], ['cat', 'acc', 5], ['marca', 'Logitech', 6], ['prod', 'go4', 0]], descuento: [10, 50], tramos: [[100, 25]], tope: null, credito: true, garantia: 1500, avisa: true },
];
const reglaDe = (f) => REGLAS.filter((r) => r.desde <= f).pop();
const OFERTA = PRODUCTOS.flatMap((p) => p.v.filter((v) => v.pub).map((v) => ({ id: p.id, n: nombreV(p, v), cat: p.cat, marca: p.marca, pub: v.pub, costo: v.costo })));
const nombreDistinto = ([t, k]) => t === 'cat' ? CAT[k].n : t === 'marca' ? k : PRODUCTOS.find((p) => p.id === k).n;
// Qué porcentaje le toca a un producto y por qué
function tasaDe(R, x, quien) {
  const busca = (t, k) => R.distintos.find((d) => d[0] === t && d[1] === k), d = busca('prod', x.id) || busca('marca', x.marca) || busca('cat', x.cat) || busca('cat', CAT[x.cat] && CAT[x.cat].padre);
  const menos = R.descuento && (x.desc || 0) > R.descuento[0], pct = d ? d[2] : quien.pct;
  return { pct: menos ? pct * R.descuento[1] / 100 : pct, d, menos };
}
const baseDe = (x, R) => R.base === 'ganancia' ? Math.max(0, x.base - (x.costo || 0)) : x.base;
const ganaLinea = (x, R, quien) => x.gar ? R.garantia || 0 : baseDe(x, R) * tasaDe(R, x, quien).pct / 100;

// ---------- Ventas: se arman con los productos del catálogo; siempre salen las mismas ----------
const azar = (s) => () => (s = s * 48271 % 2147483647) / 2147483647;
const sinIgvDe = (c) => Math.round(c * 100 / 118);
const renglon = (n, x, cant = 1, desc = 0) => ({ ...x, n, cant, desc, costo: (x.costo || 0) * cant, base: sinIgvDe(Math.round(x.pub * cant * (100 - desc) / 100)) });
const oferta = (n) => OFERTA.find((x) => x.n.startsWith(n));
const ARREGLOS = [['Cambio de pantalla', 18000], ['Cambio de batería', 9000], ['Limpieza y pasta térmica', 12000], ['Puerto de carga', 10000], ['Instalar disco y sistema', 15000]];
// est: '' ganada; 'espera' sin internet; 'credito' el cliente todavía no paga; 'dev' devuelta. con = [[quién, su parte]]
const VENTAS = [];
[['2027-07', 0, 30], ['2027-06', 1, 30]].forEach(([mes, k, dias]) => VENDEDORES.forEach((q, i) => {
  const r = azar(9173 * (i + 3) + k * 77 + 5), elige = (xs) => xs[Math.floor(r() * xs.length)], caros = OFERTA.filter((x) => x.pub > 50000), chicos = OFERTA.filter((x) => x.pub <= 20000);
  const lleva = () => VENTAS.filter((v) => v.f.startsWith(mes)).reduce((s, v) => s + (v.con.find(([c]) => c === q.id) || [0, 0])[1] / 100 * v.lin.reduce((t, x) => t + x.base, 0), 0);
  while (lleva() < q.vende[k] * 100) {
    const d = Math.max(q.entro && !k ? Number(q.entro.slice(8)) : 1, Math.ceil(r() * dias)), hoy = !k && d === 30, h = 10 + Math.floor(r() * (hoy ? 5 : 11)), v = { f: `${mes}-${String(d).padStart(2, '0')}`, h: `${h}:${String(Math.floor(r() * (hoy && h === 14 ? 50 : 60))).padStart(2, '0')}`, t: q.t, est: '', con: [[q.id, 100]] };
    if (q.taller) { const [n, c] = elige(ARREGLOS), gar = r() < .12; v.lin = [{ n, base: gar ? 0 : c, gar, taller: true }]; }
    else {
      const desc = r() < .8 ? 0 : r() < .7 ? 5 : 15, p = r() < .55 ? elige(caros) : elige(chicos);
      v.lin = [renglon(p.n, p, 1, desc)];
      if (p.pub > 50000 && r() < .5) { const a = elige(chicos); v.lin.push(renglon(a.n, a)); }
      const otro = VENDEDORES.filter((x) => x.t === q.t && x !== q && !x.taller && !x.entro);
      if (r() < .08 && otro.length) v.con = [[q.id, 50], [elige(otro).id, 50]];
    }
    VENTAS.push(v);
  }
}));
VENTAS.push(
  { f: '2027-07-30', h: '15:42', t: 'CEN', est: '', con: [['dramos', 50], ['lvargas', 50]], lin: [renglon('iPhone 15 128 GB negro', oferta('iPhone 15 128')), renglon('Cargador Samsung 25 W USB-C', oferta('Cargador Samsung'), 2), renglon('Funda MagSafe transparente', oferta('Funda MagSafe'))] },
  { f: '2027-07-30', h: '13:05', t: 'CEN', est: 'espera', doc: 'C901-000188', con: [['dramos', 100]], lin: [renglon('Samsung Galaxy A35 5G 128 GB', { id: 'a35', cat: 'cel', marca: 'Samsung', pub: 119900, costo: 78000 })] },
  { f: '2027-07-29', h: '18:20', t: 'CEN', est: '', con: [['dramos', 100]], lin: [renglon('Xiaomi Redmi Note 13 256 GB', { id: 'rn13b', cat: 'cel', marca: 'Xiaomi', pub: 109900, costo: 71000 })] },
  { f: '2027-07-28', h: '11:15', t: 'CEN', est: 'dev', doc: 'BC01-000031', de: ['B001-004371', '2027-07-03'], con: [['dramos', 100]], lin: [renglon('Samsung Galaxy Watch6 44 mm', { id: 'w6', cat: 'cel', marca: 'Samsung', pub: 174800, costo: 112000 })] },
  { f: '2027-07-22', h: '16:40', t: 'CEN', est: 'dev', doc: 'BC01-000029', de: ['B001-004446', '2027-07-17'], con: [['aquispe', 100]], lin: [renglon('Audífonos JBL Tune 520BT', oferta('Audífonos'))] },
  { f: '2027-07-21', h: '12:10', t: 'CEN', est: 'credito', doc: 'F001-000231', cli: 'Estudio Ríos SAC', vence: '2027-08-20', con: [['aquispe', 100]], lin: [renglon('Lenovo IdeaPad Slim 5 i5', oferta('Lenovo'), 2)] },
  { f: '2027-07-15', h: '11:20', t: 'MIR', est: 'credito', doc: 'F002-000118', cli: 'Colegio Santa Clara', vence: '2027-08-14', con: [['rsalazar', 100]], lin: [renglon('Monitor LG 24" Full HD', oferta('Monitor LG'), 6)] },
  { f: '2027-07-08', h: '17:05', t: 'SIS', est: 'credito', doc: 'F003-000064', cli: 'Clínica Dental Sol', vence: '2027-07-23', con: [['bsalcedo', 100]], lin: [renglon('Lenovo IdeaPad Slim 5 i5', oferta('Lenovo'))] },
  { f: '2027-06-25', h: '10:40', t: 'MIR', est: 'credito', doc: 'F002-000109', cli: 'Constructora Vega SAC', vence: '2027-07-25', con: [['drojas', 100]], lin: [renglon('Lenovo IdeaPad Slim 5 i5', oferta('Lenovo'), 2)] },
  { f: '2027-07-30', h: '12:31', t: 'SIS', est: 'espera', doc: 'C903-000057', con: [['bsalcedo', 100]], lin: [renglon('Motorola G84 256 GB', oferta('Motorola G84'))] },
);
VENTAS.sort((a, b) => `${b.f}${b.h}`.localeCompare(`${a.f}${a.h}`));
const SERIES = { CEN: ['B001', 4512], MIR: ['B002', 3187], SIS: ['B003', 2064], taller: ['OS', 742] };
VENTAS.forEach((v, i) => { const s = SERIES[v.lin[0].taller ? 'taller' : v.t]; v.id = i; if (!v.doc) { v.doc = `${s[0]}-${String(s[1]).padStart(6, '0')}`; s[1] -= 1; } });

// ---------- Cuentas ----------
const ESTADOS = { '': '', espera: 'Se vendió sin internet', credito: 'El cliente todavía no paga', dev: 'Devolución' };
const parteDe = (v, id) => v.con.find(([k]) => k === id)[1];
// Lo que una venta le deja a una persona. Una devolución resta en el mes en que ocurre (RN-16)
function ganaVenta(v, id, R = reglaDe(v.de ? v.de[1] : v.f)) { const p = parteDe(v, id) / 100, s = v.est === 'dev' ? -1 : 1; return s * Math.round(v.lin.reduce((t, x) => t + ganaLinea(x, R, VENDE[id]), 0) * p); }
const vendeVenta = (v, id) => (v.est === 'dev' ? -1 : 1) * Math.round(v.lin.reduce((t, x) => t + x.base, 0) * parteDe(v, id) / 100);
function cuentas(id, mes) {
  const xs = VENTAS.filter((v) => v.f.startsWith(mes) && v.con.some(([k]) => k === id)), listo = xs.filter((v) => !v.est || v.est === 'dev'), suma = (ys, f) => ys.reduce((t, v) => t + f(v, id), 0);
  const meta = (METAS[mes] || {})[id] || 0, vendio = suma(listo, vendeVenta), gano = suma(listo, ganaVenta), va = meta ? vendio / meta / 100 : 0, R = reglaDe(`${mes}-28`), tramo = R.tramos.filter(([d]) => va * 100 >= d).pop();
  return { xs, cuantas: xs.filter((v) => !v.est).length, vendio, gano, espera: suma(xs.filter((v) => v.est === 'espera' || v.est === 'credito'), ganaVenta), dev: suma(xs.filter((v) => v.est === 'dev'), ganaVenta), meta, va, premio: tramo ? Math.round(gano * tramo[1] / 100) : 0, sube: tramo ? tramo[1] : 0 };
}
const titulo = (v) => v.lin.length > 1 ? `${v.lin[0].n} y ${v.lin.length - 1} más` : v.lin[0].n;
const S = (c) => `${c < 0 ? '−' : ''}${soles(Math.abs(c))}`.replace(/ /g, '\u00a0'), enteros = (n) => `S/\u00a0${monto(Math.round(n)).replace(/ /g, '\u00a0')}`;
const cuando = (v) => `${v.f === EL_DIA ? 'Hoy' : v.f === '2027-07-29' ? 'Ayer' : fechaLarga(v.f).slice(0, -5)} ${v.h}`;
const pctTxt = (n) => `${Number(n.toFixed(2))} %`;
const NOMBRE_MES = { '2027-08': 'agosto', '2027-07': 'julio', '2027-06': 'junio' };
const nombre1 = (q) => q.n.split(' ')[0];
const POR_CONFIRMAR = (v) => v.est === 'espera' || v.est === 'credito';
const dibujoDe = (x) => x.taller ? `<span class="ico ico--taller">${linea(ICONOS.servicio)}</span>` : ico(x.cat);
function porQue(x, R, q) {                                    // de dónde sale lo que deja cada producto
  if (x.gar) return 'Arreglo en garantía, monto fijo';
  const { pct, d, menos } = tasaDe(R, x, q);
  if (d && !d[2]) return 'No paga comisión';
  return `${x.cant > 1 ? `${x.cant} unidades, ` : ''}${pctTxt(pct)} de ${S(baseDe(x, R))}${menos ? `, la mitad por el descuento de ${x.desc} %` : ''}`;
}
// La carrera hacia la meta: el largo es 125 % de la meta de cada uno, así la bandera queda siempre en el mismo sitio
const LARGO = 1.25;
