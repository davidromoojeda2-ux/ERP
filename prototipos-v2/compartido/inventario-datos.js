// Datos de ejemplo de Inventario (RF-INV-01 a 10). Usa admin.js, catalogo-datos.js, catalogo-dibujos.js y base.js. Hoy = 22/02/2027.
// Las existencias salen de PRODUCTOS (catalogo-datos.js). IMEI inventados, con su dígito de control (RF-INV-03).
Object.assign(ICONOS, {
  escanear: '<path d="M6 15V7H14M34 7H42V15M42 33V41H34M14 41H6V33M15 16V32M21 16V32M27 16V32M33 16V32"/>',
  traslado: '<path d="M4 12H28V34H4ZM28 20H37L44 27V34H28Z"/><circle cx="13" cy="36" r="4" fill="var(--papel)"/><circle cx="35" cy="36" r="4" fill="var(--papel)"/>',
  contar: '<rect x="9" y="8" width="30" height="35" rx="4"/><path d="M18 8V5H30V8M16 20L19 23L24 17M30 20H33M16 32L19 35L24 29M30 32H33"/>',
  recibir: '<path d="M24 6V28M14 19L24 29L34 19M7 31V41H41V31"/>',
  menos: '<path d="M10 24H38"/>',
  todo: '<rect x="7" y="7" width="14" height="14" rx="3"/><rect x="27" y="7" width="14" height="14" rx="3"/><rect x="7" y="27" width="14" height="14" rx="3"/><rect x="27" y="27" width="14" height="14" rx="3"/>',
});
const luhn = (d) => String((10 - [...d].reverse().reduce((s, x, i) => { const n = x * (i % 2 ? 1 : 2); return s + (n > 9 ? n - 9 : n); }, 0) % 10) % 10);
const imei = (d) => { const x = d + luhn(d); return `${x.slice(0, 6)} ${x.slice(6, 8)} ${x.slice(8, 14)} ${x[14]}`; };
const VARIANTES = PRODUCTOS.filter((p) => p.activo).flatMap((p) => p.v.map((v) => ({ p, v, sku: v.sku, n: nombreV(p, v), cat: p.cat, st: v.st, serie: p.serie !== 'no' })));
// Nombre para mostrar: «USB-C» y «256 GB» no se parten entre dos líneas
const nom = (x) => esc(x.n).replace(/(\d) (GB|W|m)\b/g, '$1&nbsp;$2').replace(/USB-C/g, '<span style="white-space:nowrap">USB-C</span>');
const VAR = Object.fromEntries(VARIANTES.map((x) => [x.sku, x]));
const TIENDAS = Object.keys(SUCURSALES);
const hay = (x, t) => x.st[TIENDAS.indexOf(t)];
const total = (x) => x.st.reduce((a, b) => a + b, 0);
const enDeposito = (n) => Math.floor(n / 3);                 // ejemplo: un tercio en el depósito y el resto en la tienda

// Traslados (RF-INV-06). lineas: [código, enviados, recibidos]
const TRASLADOS = [
  { id: 'TR-0043', de: 'MIR', a: 'CEN', est: 'SOLICITADA', q: 'Raúl Díaz', f: 'Hoy 09:50', lineas: [['EP-TA800', 2, 0], ['SM-A556-256', 1, 0]] },
  { id: 'TR-0042', de: 'SIS', a: 'CEN', est: 'SOLICITADA', q: 'Raúl Díaz', f: 'Hoy 09:15', lineas: [['FND-S21-SIL', 2, 0]] },
  { id: 'TR-0041', de: 'CEN', a: 'MIR', est: 'EN_TRANSITO', q: 'Raúl Díaz', f: 'Hoy 08:40', lineas: [['IP15-256-NG', 1, 0], ['LG-24MR400', 1, 0], ['FND-MGS-TR', 2, 0]] },
  { id: 'TR-0040', de: 'MIR', a: 'SIS', est: 'EN_TRANSITO', q: 'Pedro Huamán', f: 'Sáb 17:20', lineas: [['LOG-M185', 3, 2]] },
  { id: 'TR-0039', de: 'SIS', a: 'MIR', est: 'RECIBIDA', q: 'Nora Vega', f: 'Sáb 11:05', lineas: [['SM-A556-256', 2, 2]] },
  { id: 'TR-0038', de: 'CEN', a: 'SIS', est: 'RECIBIDA', q: 'Raúl Díaz', f: 'Vie 16:30', lineas: [['JBL-GO4-NG', 1, 1], ['MIC-IP15', 4, 4]] },
];
const TR = Object.fromEntries(TRASLADOS.map((t) => [t.id, t]));
const suma = (t, i) => t.lineas.reduce((s, l) => s + l[i], 0);
const enCamino = (sku) => TRASLADOS.filter((t) => t.est === 'EN_TRANSITO').reduce((s, t) => s + t.lineas.filter((l) => l[0] === sku).reduce((a, l) => a + l[1] - l[2], 0), 0);

// Conteos y ajustes por aprobar (RF-INV-04 y 07). dif: [código, sistema, contado]
const REVISIONES = [
  { id: 'CO-0018', tipo: 'contar', n: 'Celulares', t: 'MIR', q: 'Pedro Huamán', f: 'Hoy 10:05', est: 'POR_APROBAR', dif: [['IP15-128-AZ', 1, 0], ['MOTO-G84-256', 5, 6]] },
  { id: 'AJ-0007', tipo: 'editar', n: 'Funda dañada', t: 'CEN', q: 'Patricia León', f: 'Hoy 09:30', est: 'POR_APROBAR', dif: [['FND-MGS-TR', 4, 3]] },
  { id: 'CO-0017', tipo: 'contar', n: 'Accesorios', t: 'SIS', q: 'Nora Vega', f: 'Hoy 09:10', est: 'EN_CURSO', dif: [] },
  { id: 'CO-0016', tipo: 'contar', n: 'Toda la tienda', t: 'CEN', q: 'Raúl Díaz', f: 'Sáb 19:00', est: 'LISTO', dif: [] },
  { id: 'CO-0015', tipo: 'contar', n: 'Audio', t: 'MIR', q: 'Pedro Huamán', f: '15 feb', est: 'LISTO', dif: [['JBL-GO4-AZ', 2, 1]] },
];

// Kárdex del cargador en la tienda de Miraflores (RF-INV-05): [fecha, qué pasó, documento, cantidad, costo de entrada en céntimos]
const KARDEX = [
  ['01 feb', 'Compra', 'F014-0009870', 8, 5000], ['06 feb', 'Venta', 'B001-00017911', -3], ['11 feb', 'Compra', 'F014-0010022', 5, 5400],
  ['15 feb', 'Venta', 'B001-00018102', -2], ['18 feb', 'Dañado', 'AJ-0005', -1], ['20 feb', 'Venta', 'B001-00018466', -2],
];
// Costo promedio ponderado: cambia con cada entrada y las salidas lo usan
function kardex() {
  let n = 0, valor = 0;
  return KARDEX.map(([f, q, doc, c, costo]) => {
    valor += c > 0 ? c * costo : Math.round(valor / n * c);
    n += c;
    return { f, q, doc, c, n, valor, prom: Math.round(valor / n) };
  });
}

// Historial de una unidad (RF-INV-10), de lo último a lo primero
const UNIDAD = {
  sku: 'IP15-128-NG', imeis: [imei('35684521330417'), imei('35684521330425')], est: 'Vendido',
  pasos: [
    ['garantias', 'Garantía hasta el 18 feb 2028', 'Rosa Medina'],
    ['vender', 'Vendido en Miraflores', '18 feb 2027, B001-00018342'],
    ['traslado', 'Llegó a Miraflores desde Centro', '10 feb 2027, TR-0031'],
    ['recibir', 'Comprado a Intcomex', '3 feb 2027, F014-0009921'],
  ],
};
