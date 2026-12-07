// Datos de ejemplo y cálculos de web-catalogo.html (RF-CAT-01 a 09). Montos en céntimos; tipo de cambio en milésimas.
// Los códigos de barras usan el rango 200, reservado para uso interno de una tienda: son inventados.
// Atributo = [nombre, valores, ejemplo al agregar otro]. Cada categoría pide hasta tres (FR-003).
const ATRIBUTOS = {
  alm: ['Almacenamiento', ['128 GB', '256 GB', '512 GB'], '1 TB'],
  color: ['Color', ['Negro', 'Azul', 'Rosado', 'Verde'], 'Blanco'],
  ram: ['Memoria', ['8 GB', '12 GB', '16 GB'], '24 GB'],
  pantalla: ['Pantalla', ['13"', '15"', '24"'], '27"'],
  potencia: ['Potencia', ['25 W', '30 W', '33 W'], '65 W'],
  modelo: ['Para qué equipo', ['iPhone 15', 'Galaxy S21'], 'iPhone 16'],
  conexion: ['Conexión', ['Cable', 'Bluetooth'], 'USB-C'],
};
const CATEGORIAS = [
  { id: 'cel', n: 'Celulares', at: ['alm', 'color', 'ram'] },
  { id: 'comp', n: 'Computadoras', at: ['ram', 'pantalla'] },
  { id: 'lap', n: 'Laptops', padre: 'comp', at: ['ram', 'alm', 'pantalla'] },
  { id: 'mon', n: 'Monitores', padre: 'comp', at: ['pantalla'] },
  { id: 'acc', n: 'Accesorios', at: ['color'] },
  { id: 'car', n: 'Cargadores y cables', padre: 'acc', at: ['potencia'] },
  { id: 'fun', n: 'Fundas y micas', padre: 'acc', at: ['modelo', 'color'] },
  { id: 'mou', n: 'Mouse y teclados', padre: 'acc', at: ['conexion', 'color'] },
  { id: 'aud', n: 'Audio', at: ['conexion', 'color'] },
  { id: 'dif', n: 'Audífonos', padre: 'aud', at: ['conexion', 'color'] },
  { id: 'par', n: 'Parlantes', padre: 'aud', at: ['color'] },
];
const CAT = Object.fromEntries(CATEGORIAS.map((c) => [c.id, c]));
const MARCAS = ['Anker', 'Apple', 'JBL', 'Lenovo', 'LG', 'Logitech', 'Motorola', 'Samsung', 'TechStore', 'Xiaomi'].map((n) => ({ n, activa: true }));

// Código de barras EAN-13
const digitoEan = (d) => String((10 - [...d].reduce((s, x, i) => s + x * (i % 2 ? 3 : 1), 0) % 10) % 10);
const eanValido = (e) => /^\d{13}$/.test(e) && digitoEan(e.slice(0, 12)) === e[12];
function barras(e) {
  const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
  const PAR = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'][e[0]];
  const R = (d) => L[d].replace(/./g, (b) => 1 - b), G = (d) => [...R(d)].reverse().join('');
  const bits = `101${[...e.slice(1, 7)].map((d, i) => PAR[i] === 'L' ? L[d] : G(d)).join('')}01010${[...e.slice(7)].map(R).join('')}101`;
  return `<svg class="barras" viewBox="0 0 95 30" preserveAspectRatio="none" role="img" aria-label="Código de barras ${e}"><path fill="#1A2421" d="${[...bits].map((b, i) => b === '1' ? `M${i} 0h1v30h-1z` : '').join('')}"/></svg>`;
}

// Productos. serie: 'no', 'serie', 'imei1' o 'imei2'. Variante = [nombre, código, precio público, mayorista en US$, unidades en Centro, Miraflores y San Isidro]
// costo = costo de ejemplo sin IGV en soles; en el sistema sale del inventario (RN-11)
let nEan = 0;
const producto = (id, n, marca, cat, serie, vs, mas = {}) => ({
  id, n, marca, cat, serie, imp: 'gravado', activo: true, fotos: 1, ejes: {}, ...mas,
  v: vs.map(([k, sku, pub, may, st = [0, 0, 0]]) => { const d = `20010${String(++nEan * 7919).padStart(7, '0')}`; return { k, sku, ean: d + digitoEan(d), pub, may, web: pub, activa: true, costo: Math.round(may * 0.0352) * 100, st }; }),
});
const PRODUCTOS = [
  producto('ip15', 'iPhone 15', 'Apple', 'cel', 'imei2', [['128 GB negro', 'IP15-128-NG', 359900, 76000, [1, 2, 1]], ['128 GB azul', 'IP15-128-AZ', 359900, 76000, [0, 1, 0]], ['256 GB negro', 'IP15-256-NG', 419900, 88500, [2, 0, 1]], ['256 GB azul', 'IP15-256-AZ', 419900, 88500, [0, 1, 0]]], { ejes: { alm: ['128 GB', '256 GB'], color: ['Negro', 'Azul'] }, fotos: 3 }),
  producto('a55', 'Samsung Galaxy A55 5G', 'Samsung', 'cel', 'imei2', [['256 GB', 'SM-A556-256', 179900, 38000, [0, 5, 10]]], { ejes: { alm: ['256 GB'] }, fotos: 2 }),
  producto('g84', 'Motorola G84', 'Motorola', 'cel', 'imei2', [['256 GB', 'MOTO-G84-256', 109900, 23200, [0, 5, 0]]], { ejes: { alm: ['256 GB'] } }),
  producto('rn13', 'Xiaomi Redmi Note 13 Pro', 'Xiaomi', 'cel', 'imei2', [['', 'RN13P-256', 129900, 27400, [0, 9, 0]]]),
  producto('edge50', 'Motorola Edge 50', 'Motorola', 'cel', 'imei2', [['256 GB', 'MOTO-E50-256', 0, 0]], { ejes: { alm: ['256 GB'] } }),
  producto('s24', 'Samsung Galaxy S24 FE', 'Samsung', 'cel', 'imei2', [['256 GB', 'SM-S721-256', 239900, 50500]], { ejes: { alm: ['256 GB'] }, activo: false }),
  producto('mba', 'MacBook Air M3 13"', 'Apple', 'lap', 'serie', [['', 'MBA-M3-13', 529900, 112000, [0, 1, 0]]], { fotos: 2 }),
  producto('slim5', 'Lenovo IdeaPad Slim 5 i5', 'Lenovo', 'lap', 'serie', [['', 'LNV-SLIM5-I5', 289900, 61200, [0, 3, 0]]]),
  producto('lg24', 'Monitor LG 24" Full HD', 'LG', 'mon', 'serie', [['', 'LG-24MR400', 54900, 11600, [2, 1, 1]]]),
  producto('ta800', 'Cargador Samsung 25 W USB-C', 'Samsung', 'car', 'no', [['', 'EP-TA800', 7900, 1450, [0, 7, 19]]]),
  producto('x33', 'Cargador Xiaomi 33 W USB-C', 'Xiaomi', 'car', 'no', [['', 'MDY-11-EZ', 6900, 1280, [2, 2, 2]]]),
  producto('nano', 'Cargador Anker Nano 30 W USB-C', 'Anker', 'car', 'no', [['', 'A2147', 9900, 1850, [1, 1, 0]]]),
  producto('cable', 'Cable USB-C a USB-C 1 m trenzado', 'TechStore', 'car', 'no', [['', 'CBL-CC-1M', 3900, 680, [9, 12, 10]]]),
  producto('magsafe', 'Funda MagSafe transparente', 'Apple', 'fun', 'no', [['', 'FND-MGS-TR', 8900, 1600, [4, 5, 3]]], { ejes: { modelo: ['iPhone 15'] } }),
  producto('fs21', 'Funda Galaxy S21 silicona', 'Samsung', 'fun', 'no', [['', 'FND-S21-SIL', 3900, 650, [0, 0, 5]]]),
  producto('mica', 'Mica de vidrio templado iPhone 15', 'TechStore', 'fun', 'no', [['', 'MIC-IP15', 3500, 550, [8, 8, 6]]]),
  producto('m185', 'Mouse Logitech M185', 'Logitech', 'mou', 'no', [['', 'LOG-M185', 4900, 990, [0, 14, 5]]]),
  producto('k380', 'Teclado Logitech K380', 'Logitech', 'mou', 'no', [['', 'LOG-K380', 15900, 3300, [0, 6, 0]]]),
  producto('t520', 'Audífonos JBL Tune 520BT', 'JBL', 'dif', 'serie', [['', 'JBL-T520BT', 19900, 4200]]),
  producto('go4', 'Parlante JBL Go 4', 'JBL', 'par', 'serie', [['negro', 'JBL-GO4-NG', 18900, 3950, [2, 1, 1]], ['azul', 'JBL-GO4-AZ', 18900, 3950, [1, 1, 1]]], { ejes: { color: ['Negro', 'Azul'] } }),
];
// Eliminados: nunca se vendieron ni tuvieron stock (RN-27). Se ven con «Ver inactivos» y al recuperarlos vuelven inactivos.
const ELIMINADOS = [producto('a35', 'Samsung Galaxy A35 5G', 'Samsung', 'cel', 'imei2', [['128 GB', 'SM-A356-128', 129900, 27500]], { ejes: { alm: ['128 GB'] }, activo: false, eliminado: '19/02' })];
const nombreV = (p, v) => v.k ? `${p.n} ${v.k}` : p.n;
const SERIE = { no: 'Sin serie', serie: 'Serie', imei1: 'Un IMEI', imei2: 'Dos IMEI' };
const IMPUESTO = { gravado: 'Con IGV', exonerado: 'Exonerado', inafecto: 'Inafecto' };

// Listas de precios y tipo de cambio (RF-CAT-05 y 06, RN-12)
const LISTAS = { pub: { n: 'Público', mon: 'PEN', igv: true }, may: { n: 'Mayorista', mon: 'USD', igv: false }, web: { n: 'Web', mon: 'PEN', igv: true } };
let CAMBIO = 3742;
const cifra = (c) => { const [e, d] = (c / 100).toFixed(2).split('.'); return `${monto(e)}.${d}`; };
const soles = (c) => `S/ ${cifra(c)}`;
const cambioTxt = (t) => (t / 1000).toFixed(3);
// Lo que paga el cliente en soles con IGV; en enteros para no perder céntimos
const enSoles = (c, l, imp = 'gravado') => Math.round(c * (l.mon === 'USD' ? CAMBIO : 1000) * (l.igv || imp !== 'gravado' ? 100 : 118) / 100000);
// Sin IGV, en soles: es lo que se compara con el costo
const sinIgv = (c, l, imp = 'gravado') => c * (l.mon === 'USD' ? CAMBIO : 1000) * 100 / (1000 * (l.igv && imp === 'gravado' ? 118 : 100));
const ganancia = (v, k, imp) => Math.round(sinIgv(v[k], LISTAS[k], imp)) - v.costo;
// Sube o baja un precio: pct en décimas de punto; a enteros si se pide
const ajustar = (c, pct, entero) => { const x = Math.round(c * (1000 + pct) / 1000); return entero ? Math.round(x / 100) * 100 : x; };
const unidades = (p, suc) => p.v.reduce((s, v) => s + suc.reduce((t, k) => t + v.st[Object.keys(SUCURSALES).indexOf(k)], 0), 0);
const aCentimos = (t) => /^\d+(\.\d{1,2})?$/.test(t.replace(/[\s,]/g, '')) ? Math.round(Number(t.replace(/[\s,]/g, '')) * 100) : null;

// Garantías: vale la del producto; si no hay, la de la marca; si no, la de la categoría o su categoría superior (propuesta)
const GARANTIAS = [
  { id: 'g1', tipo: 'Producto', de: 'ta800', tienda: 6, fab: 6, alarga: false },
  { id: 'g2', tipo: 'Marca', de: 'Apple', tienda: 12, fab: 12, alarga: true },
  { id: 'g3', tipo: 'Marca', de: 'Lenovo', tienda: 12, fab: 24, alarga: true },
  { id: 'g4', tipo: 'Categoría', de: 'cel', tienda: 12, fab: 12, alarga: true },
  { id: 'g5', tipo: 'Categoría', de: 'comp', tienda: 12, fab: 12, alarga: true },
  { id: 'g6', tipo: 'Categoría', de: 'acc', tienda: 3, fab: 0, alarga: false },
  { id: 'g7', tipo: 'Categoría', de: 'aud', tienda: 6, fab: 12, alarga: true },
];
const nombreG = (g) => g.tipo === 'Producto' ? PRODUCTOS.find((p) => p.id === g.de).n : g.tipo === 'Marca' ? g.de : CAT[g.de].n;
const busca = (tipo, de) => GARANTIAS.find((g) => g.tipo === tipo && g.de === de);
const garantiaGeneral = (p) => busca('Marca', p.marca) || busca('Categoría', p.cat) || busca('Categoría', CAT[p.cat].padre);
const garantiaDe = (p) => busca('Producto', p.id) || garantiaGeneral(p);
const meses = (n) => n ? plural(n, 'mes', 'meses') : 'No tiene';

const CAMBIOS = {
  ip15: [
    { f: '18/02 09:40', q: 'Elena Paredes', c: 'Público: de S/ 3 699.00 a S/ 3 599.00, 128 GB', m: 'Igualamos a la competencia' },
    { f: '16/02 17:05', q: 'Jorge Ramos', c: 'Agregó el color azul' },
    { f: '11/02 12:30', q: 'Elena Paredes', c: 'Volvió a activar el producto', m: 'Llegó el pedido' },
    { f: '04/02 10:12', q: 'Elena Paredes', c: 'Desactivó el producto', m: 'Sin stock hasta el nuevo pedido' },
    { f: '02/02 11:15', q: 'Elena Paredes', c: 'Mayorista: de US$ 775.00 a US$ 760.00, 128 GB' },
    { f: '01/02 09:00', q: 'Jorge Ramos', c: 'Creó el producto' },
  ],
};
const cambiosDe = (p) => (CAMBIOS[p.id] || [{ f: '01/02 09:00', q: 'Jorge Ramos', c: 'Creó el producto' }]).map((x) => ({ m: 'Sin motivo', ...x }));
// Fila, producto, problema y si el problema es del precio
const FILAS_MAL = [
  [14, 'Galaxy Buds FE', 'Falta el precio', true], [37, 'Cable Lightning 2 m', 'El código de barras ya es de otro producto'], [38, 'Cable Lightning 1 m', 'El código de barras no es válido'],
  [92, 'Redmi Watch 4', 'La categoría «Relojes» no existe'], [140, 'Moto G54 128 GB', 'Código repetido en la fila 139'], [201, 'Hub USB-C 7 en 1', 'El precio tiene letras', true],
];
