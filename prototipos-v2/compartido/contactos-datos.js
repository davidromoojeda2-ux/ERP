// Datos inventados de Contactos y grupos (CU-24, RF-MKT-21 a 24). Hoy = lunes 08/03/2027, como en leads-datos.js. Montos en céntimos.
// Usa catalogo-datos.js, leads-datos.js, taller.js y marketing-datos.js. Los primeros contactos son las personas de web-leads.html.
const HOY_C = dia(HOY_MKT);
// Recurrencia (RN-40), con palabras de la tienda: [una persona, varias]
const TIPOS = { NUEVO: ['Nuevo', 'Nuevos'], RECURRENTE: ['Volvió a escribir', 'Volvieron a escribir'], CLIENTE: ['Cliente', 'Clientes'], CLIENTE_FRECUENTE: ['Frecuente', 'Frecuentes'], INACTIVO: ['Ausente', 'Ausentes'] };
// En qué quedó (RF-MKT-22)
const ETAPAS = { abierto: 'Conversando', separo: 'Separó', vencio: 'No recogió', compro: 'Compró', cerro: 'No compró' };
const GUSTOS = { cel: 'Celulares', lap: 'Laptops', mon: 'Monitores', acc: 'Accesorios', aud: 'Audio' };
const gustoDe = (p) => GUSTOS[p.cat] ? p.cat : raizDe(p.cat);
const TOPE_SEMANA = 2, MIN_ANUNCIO = 100;                  // RN-39 y mínimo de Meta y TikTok

// hist = [días atrás, qué, producto, más]. qué: 'lead' escribió, 'sep' separó, 'compra' compró. sep.hasta = días que faltan (negativo: venció)
// sep.adel = adelanto (20 % del precio, RN-36). vend = quién atendió la última vez ('' = el bot); doc = DNI o RUC y mail, si los dejó
// promo y anun = día en que aceptó (null = no aceptó); deja = día en que pidió no recibir más; semana = promociones recibidas en 7 días
const CONTACTOS = (() => {
  let s = 20270309;
  const azar = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const de = (xs) => xs[Math.floor(azar() * xs.length)], entre = (a, b) => a + Math.floor(azar() * (b - a + 1));
  const prod = (id) => PRODUCTOS.find((p) => p.id === id), xs = [];
  // Personas de Leads, con lo que hicieron antes
  const ANTES = {
    rosa: [[34, 'compra', 'magsafe'], [35, 'lead', 'magsafe'], [118, 'compra', 'go4'], [120, 'lead', 'go4']], luis: [[41, 'lead', 'ip15']], jose: [[210, 'compra', 'm185'], [212, 'lead', 'm185']],
    carmen: [[26, 'lead', 'a55']], julia: [[88, 'compra', 'k380'], [90, 'lead', 'k380']], omar: [[52, 'lead', 'go4']],
  };
  LEADS.filter((l) => l.est !== 'DESCARTADO').forEach((l) => {
    const h = [[l.d, 'lead', l.p.id, { canal: l.canal, camp: l.camp }], ...(ANTES[l.id] || [])];
    if (l.sep) h.unshift([l.d, 'sep', l.p.id, { hasta: l.id === 'rosa' ? 2 : 1, adel: adelanto(l) }]);
    if (l.est === 'GANADO') h.unshift([l.d - 1, 'compra', l.p.id]);
    xs.push({ id: l.id, n: l.n, tel: l.tel, canal: l.canal, suc: l.suc, vend: l.vend, abierto: !CERRADOS.includes(l.est), h, promo: l.acepta ? h[h.length - 1][0] : null, anun: l.acepta && !['luis', 'tania', 'percy'].includes(l.id) ? h[h.length - 1][0] : null, deja: null, semana: 0 });
  });
  const NOMBRES = 'Adriana Alberto Alonso Ángela Beatriz Brenda César Claudia Cristian Daniela Edgar Elena Erick Fabiola Fernando Gina Gonzalo Héctor Irene Jaime Javier Jimena Karina Leonardo Lorena Lucas Mariela Martín Milagros Noelia Óscar Paola Ricardo Rocío Sergio Vanessa Víctor Yolanda Abel Ana Aurora Blanca Bryan Carlos Cecilia Dante Dora Eduardo Emilia Fátima Flor Gloria Iván Joel Jorge Laura Liz Manuel Mónica Nancy Pedro Raquel Rubén Silvia Teresa Walter'.split(' ');
  const APELLIDOS = 'Aguilar Arias Benites Bravo Cáceres Calderón Campos Cárdenas Chávez Cornejo Delgado Espinoza Farfán Gallardo Gutiérrez Herrera Huerta Ibáñez Jara León Llanos Maldonado Mejía Navarro Núñez Palomino Paredes Quiroz Ramírez Rengifo Salazar Sánchez Tapia Ugarte Valdivia Vílchez Yupanqui Zavala Acosta Alva Barrios Bazán Carrillo Castillo Cruz Dávila Escobar Flores Guevara Inga Lozano Luna Mendoza Montoya Ochoa Ortega Pacheco Peña Prado Ríos Robles Rosales Soto Torres Vargas Vera'.split(' ');
  const VENDE = 'a55 a55 g84 rn13 rn13 ip15 ip15 mba slim5 slim5 slim5 lg24 lg24 ta800 nano magsafe m185 k380 t520 t520 go4'.split(' ');
  const N = 3000, total = NOMBRES.length * APELLIDOS.length;
  for (let i = 0; i < N; i += 1) {
    const j = (i * 1237 + 41) % total, n = `${NOMBRES[Math.floor(j / APELLIDOS.length)]} ${APELLIDOS[j % APELLIDOS.length]}`, q = azar();
    const canal = de(['wsp', 'wsp', 'wsp', 'msg', 'ig', 'ig', 'tik', 'form']), p = de(VENDE), h = [], camp = (d) => d < 8 ? de(['CLASES27', 'VERANO27', '']) : d < 50 ? de(['VERANO27', '']) : '';
    const escribe = (d, x = p) => h.push([d, 'lead', x, { canal, camp: camp(d) }]), compra = (d, x = p) => { h.push([d, 'compra', x]); escribe(d + entre(0, 3), x); };
    if (q < .34) escribe(entre(0, 150));
    else if (q < .58) { const d = entre(0, 45), a = azar(); if (a < .03) { h.push([1, 'sep', p, { hasta: 2 }]); escribe(1); } else if (a < .3) { const v = entre(d + 3, d + 12); h.push([v, 'sep', p, { hasta: 3 - v < 0 ? 3 - v : -1 }]); escribe(v); } else escribe(d); escribe(entre(d + 10, 88)); }
    else if (q < .76) { compra(entre(2, 170)); if (azar() < .35) escribe(entre(0, 40), de(VENDE)); }
    else if (q < .87) { const d = entre(4, 150); compra(d); compra(entre(d + 20, 340), de(VENDE)); if (azar() < .4) compra(entre(d + 60, 360), de(VENDE)); }
    else { const d = entre(185, 640); if (azar() < .5) compra(d); else escribe(d); }
    h.sort((a, b) => a[0] - b[0]);
    const primera = h[h.length - 1][0], promo = azar() < .66 ? primera : null, anun = promo !== null && azar() < .78 ? primera : null, deja = promo === null && primera > 20 && azar() < .2 ? entre(1, primera - 1) : null;
    xs.push({ id: `p${i}`, n, tel: `9${entre(10, 99)} ${entre(100, 999)} ${entre(100, 999)}`, canal, suc: de(['CEN', 'MIR', 'MIR', 'SIS']), abierto: h[0][1] === 'lead' && h[0][0] < 6, h, promo, anun, deja, semana: 0 });
  }
  const AUX = new Set();
  xs.forEach((x) => { while (AUX.has(x.tel)) x.tel = `9${entre(10, 99)} ${entre(100, 999)} ${entre(100, 999)}`; AUX.add(x.tel);
    x.h = x.h.map(([d, que, p, mas = {}]) => { const a = prod(p); return { d, que, p: a, monto: que === 'compra' ? a.v[0].pub : 0, adel: que === 'sep' ? Math.round(a.v[0].pub * 20 / 100) : 0, canal: x.canal, camp: '', ...mas }; }); });
  // Con otro azar, para no mover lo anterior. Quien compró por S/ 700 o más dejó su documento
  s = 270308;
  xs.forEach((x) => { const compras = x.h.filter((e) => e.que === 'compra'), d = entre(10000000, 79999999), conDoc = azar() < .7, conMail = azar() < .35, ruc = azar() < .08, v = azar();
    if (x.vend === undefined) x.vend = VENDEDORES[x.suc][Math.floor(v * VENDEDORES[x.suc].length)];
    x.doc = compras.some((e) => e.monto >= 70000) || (compras.length && conDoc) ? (ruc ? `10${d}${d % 9}` : String(d)) : '';
    x.mail = x.canal === 'form' || conMail ? `${norm(x.n).replace(/ /g, '.')}@correo.pe` : ''; });
  Object.assign(xs.find((x) => x.id === 'rosa'), { doc: '45218903', mail: 'rosa.medina@correo.pe' });
  return xs;
})();
const CONTACTO = Object.fromEntries(CONTACTOS.map((x) => [x.id, x]));

// Clasificación de un contacto. Todo sale de su historia, como en docs/02 §13.10. Quien compró hace más de 12 meses y volvió a escribir es RECURRENTE (RN-40)
function clasificar(x) {
  const compras = x.h.filter((e) => e.que === 'compra'), c12 = compras.filter((e) => e.d <= 365), leads90 = x.h.filter((e) => e.que === 'lead' && e.d <= 90).length, sep = x.h.find((e) => e.que === 'sep'), ult = Math.min(...x.h.map((e) => e.d));
  const despues = sep && compras.some((e) => e.d <= sep.d);
  const etapa = sep && !despues ? (sep.hasta >= 0 ? 'separo' : 'vencio') : x.abierto ? 'abierto' : compras.length ? 'compro' : 'cerro';
  const gustos = [...new Map(x.h.map((e) => [e.p.id, e])).keys()].map((id) => x.h.find((e) => e.p.id === id));      // lo último primero
  return { ult, etapa, sep, gustos, n12: c12.length, monto: c12.reduce((a, e) => a + e.monto, 0), compra: compras.length ? compras[0].d : null, escribio: (x.h.find((e) => e.que === 'lead') || { d: 9999 }).d,
    tipo: ult > 180 ? 'INACTIVO' : c12.length > 1 ? 'CLIENTE_FRECUENTE' : c12.length ? 'CLIENTE' : leads90 > 1 || compras.length ? 'RECURRENTE' : 'NUEVO' };
}
CONTACTOS.forEach((x) => Object.assign(x, clasificar(x)));

// Condiciones de un grupo que se llena solo. Dentro de una condición basta con una opción; entre condiciones se cumplen todas
const ESCRIBIO = { 30: ['En los últimos 30 días', (x) => x.escribio <= 30], 60: ['Hace más de 60 días', (x) => x.escribio > 60], 90: ['Hace más de 90 días', (x) => x.escribio > 90] };
const COMPRO = { nunca: ['Nunca compró', (x) => x.compra === null], s60: ['No compra hace 60 días', (x) => x.compra === null || x.compra > 60], dos: ['Compró 2 veces o más', (x) => x.n12 > 1], mucho: ['Gastó más de S/ 2 000', (x) => x.monto > 200000] };
const MARCAS_C = ['Apple', 'JBL', 'Lenovo', 'LG', 'Logitech', 'Motorola', 'Samsung', 'Xiaomi'];
const cumple = (r, x) => (!r.tipo.length || r.tipo.includes(x.tipo)) && (!r.gusto.length || x.gustos.some((e) => r.gusto.includes(gustoDe(e.p)))) && (!r.etapa.length || r.etapa.includes(x.etapa))
  && (!r.marca || x.gustos.some((e) => e.p.marca === r.marca)) && (!r.escribio || ESCRIBIO[r.escribio][1](x)) && (!r.compro || COMPRO[r.compro][1](x)) && (!r.suc || x.suc === r.suc);
const regla0 = (mas = {}) => ({ tipo: [], gusto: [], etapa: [], marca: '', escribio: '', compro: '', suc: '', ...mas });
const GRUPOS = [
  { id: 'laptops', n: 'Volvieron por una laptop', q: '--placa-petroleo', ico: TRAZOS.lap, r: regla0({ tipo: ['RECURRENTE'], gusto: ['lap'], compro: 's60' }) },
  { id: 'iphone', n: 'Vieron Apple y no compraron', q: '--placa-verde', ico: TRAZOS.cel, r: regla0({ marca: 'Apple', compro: 'nunca' }) },
  { id: 'frecuentes', n: 'Clientes frecuentes', q: '--placa-cobre', ico: ICONOS.corazon, r: regla0({ tipo: ['CLIENTE_FRECUENTE'] }) },
  { id: 'ausentes', n: 'Hace tiempo no vienen', q: '--cobalto', ico: ICONOS.hora, r: regla0({ tipo: ['INACTIVO'] }) },
  { id: 'audio', n: 'Audífonos y parlantes', q: '--placa-violeta', ico: TRAZOS.dif, r: regla0({ gusto: ['aud'] }) },
  { id: 'sorteo', n: 'Sorteo de San Isidro', q: '--canal-ig', ico: ICONOS.lugar, ids: CONTACTOS.filter((x) => x.suc === 'SIS' && x.promo !== null && x.ult < 60).slice(0, 48).map((x) => x.id) },
];
// Ejemplos para empezar un grupo: traen nombre y condiciones. Los que ya tienen grupo con ese nombre no se ofrecen
const EJEMPLOS = [
  { n: 'No recogieron su separación', q: '--grafito', ico: ICONOS.catalogo, r: { etapa: ['vencio'] } },
  { n: 'Preguntaron y no compraron', q: '--placa-petroleo', ico: ICONOS.leads, r: { etapa: ['cerro'], compro: 'nunca' } },
  { n: 'Buscan un celular', q: '--placa-verde', ico: TRAZOS.cel, r: { gusto: ['cel'], compro: 'nunca' } },
  { n: 'Nuevos de este mes', q: '--cobalto', ico: ICONOS.persona, r: { tipo: ['NUEVO'], escribio: '30' } },
  { n: 'Clientes sin comprar hace 60 días', q: '--placa-cobre', ico: ICONOS.hora, r: { tipo: ['CLIENTE', 'CLIENTE_FRECUENTE'], compro: 's60' } },
  { n: 'Gastaron más de S/ 2 000', q: '--placa-violeta', ico: ICONOS.vender, r: { compro: 'mucho' } },
];
const delGrupo = (g) => g.ids ? CONTACTOS.filter((x) => g.ids.includes(x.id)) : CONTACTOS.filter((x) => cumple(g.r, x));

// Mensajes que WhatsApp ya revisó. {n} = primer nombre; m = motivo que le corresponde
const MENSAJES = [
  { id: 'especial', n: 'Precio especial', m: 'Promoción', t: 'Hola {n}, lo que buscabas tiene precio especial hasta el 15 de marzo. ¿Te lo separo?' },
  { id: 'llego', n: 'Ya llegó', m: 'Recordatorio', t: 'Hola {n}, ya llegó a tienda lo que estabas buscando. ¿Quieres venir a verlo?' },
  { id: 'extranamos', n: 'Te esperamos', m: 'Que vuelvan', t: 'Hola {n}, hace tiempo no nos visitas. Esta semana tienes envío gratis en tu compra.' },
  { id: 'doble', n: 'Doble descuento', m: 'Promoción', t: 'Hola {n}, lleva dos y paga uno solo por hoy.', mal: true },
];
const SALIDA = 'Responde NO y no te escribimos más.';
// Lo que ya se usó: por WhatsApp o como anuncio. personas = a cuántas llegó; escribio y compro = lo que pasó después
const USOS = [
  ['laptops', 'wsp', 'Precio especial', 6, .30, .07], ['iphone', 'red', ['Meta', 'TikTok'], 12, .16, .04], ['laptops', 'wsp', 'Ya llegó', 31, .24, .05],
  ['iphone', 'wsp', 'Ya llegó', 4, .28, .06], ['frecuentes', 'wsp', 'Precio especial', 18, .35, .14], ['ausentes', 'wsp', 'Te esperamos', 25, .12, .02], ['sorteo', 'wsp', 'Ya llegó', 9, .40, .10],
].map(([g, tipo, n, d, e, c], i) => { const xs = delGrupo(GRUPOS.find((x) => x.id === g)).filter((x) => tipo === 'wsp' ? x.promo !== null && x.promo >= d : x.anun !== null && x.anun >= d);
  if (tipo === 'wsp' && d < 7) xs.forEach((x) => { x.semana += 1; });
  return { id: i, g, tipo, n: tipo === 'wsp' ? n : `Anuncios en ${n.join(' y ')}`, redes: tipo === 'red' ? n : [], d, personas: xs.length, escribio: Math.round(xs.length * e), compro: Math.round(xs.length * c), activo: tipo === 'red' }; });
// Parte del grupo de Apple también recibió un segundo mensaje esta semana: ya llegó al tope
delGrupo(GRUPOS[1]).filter((x) => x.semana && x.gustos[0].p.cat === 'lap').forEach((x) => { x.semana = TOPE_SEMANA; });
