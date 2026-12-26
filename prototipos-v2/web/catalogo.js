// Comportamiento de web-catalogo.html. Usa admin.js (utilidades), catalogo-datos.js (datos y cálculos) y catalogo-dibujos.js.
const NUEVO = { pane: 'editar', nuevo: true, ejemplo: true };
const IP15 = { pane: 'editar', id: 'ip15' };
const VISTAS = {
  'lista': { pane: 'lista', titulo: 'Productos' },
  'lista-sin-resultados': { pane: 'lista', q: 'galaxy s30', titulo: 'Sin resultados' },
  'lista-vacia': { pane: 'lista', vacia: true, titulo: 'Catálogo vacío' },
  'lista-comprador': { pane: 'lista', yo: 'jramos', titulo: 'Lo que ve el Comprador' },
  'lista-consulta': { pane: 'lista', yo: 'atorres', titulo: 'Solo consulta' },
  'lista-eliminados': { pane: 'lista', cat: 'cel', inactivos: true, titulo: 'Recuperar un eliminado' },
  'desactivar': { pane: 'lista', dlg: 'desactivar', titulo: 'Desactivar un producto' },
  'nuevo': { pane: 'editar', nuevo: true, paso: 'categoria', titulo: 'Crear, 1 categoría' },
  'nuevo-datos': { ...NUEVO, paso: 'datos', titulo: 'Crear, 2 datos' },
  'nuevo-variantes': { ...NUEVO, paso: 'variantes', titulo: 'Crear, 3 variantes' },
  'nuevo-valor': { ...NUEVO, paso: 'variantes', yo: 'jramos', dlg: 'opciones', pon: ['color', [['alm', '1 TB']], 'Blanco'], titulo: 'Agregar opciones que faltan' },
  'nuevo-precios': { ...NUEVO, paso: 'precios', titulo: 'Crear, 4 precios' },
  'nuevo-fotos': { ...NUEVO, paso: 'fotos', titulo: 'Crear, 5 fotos y garantía' },
  'nuevo-listo': { pane: 'listo', titulo: 'Producto creado' },
  'nuevo-sin-precio': { pane: 'listo', yo: 'jramos', titulo: 'Creado por el Comprador' },
  'editar': { ...IP15, parte: 'datos', titulo: 'Producto, datos' },
  'editar-variantes': { ...IP15, parte: 'variantes', mas: ['color', 'Rosado'], titulo: 'Producto, variantes' },
  'editar-dato-nuevo': { ...IP15, parte: 'variantes', mas: ['ram', '8 GB'], titulo: 'Agregar un dato con stock' },
  'editar-errores': { ...IP15, parte: 'variantes', mal: true, titulo: 'Códigos con error' },
  'editar-precios': { ...IP15, parte: 'precios', sube: 349900, titulo: 'Producto, precios' },
  'editar-ganancia': { ...IP15, parte: 'precios', sube: 309900, gana: true, titulo: 'Producto, costo y ganancia' },
  'editar-stock': { ...IP15, parte: 'stock', titulo: 'Producto, stock' },
  'editar-garantia': { ...IP15, parte: 'garantia', propia: true, titulo: 'Producto, garantía' },
  'editar-fotos': { ...IP15, parte: 'fotos', titulo: 'Producto, fotos' },
  'editar-cambios': { ...IP15, parte: 'cambios', titulo: 'Producto, historial' },
  'editar-comprador': { ...IP15, parte: 'precios', yo: 'jramos', titulo: 'Precios para el Comprador' },
  'editar-conflicto': { ...IP15, parte: 'datos', conflicto: true, titulo: 'Otra persona lo cambió' },
  'eliminar': { pane: 'editar', id: 's24', parte: 'datos', dlg: 'eliminar', titulo: 'Eliminar un producto sin uso' },
  'precios': { pane: 'precios', titulo: 'Precios' },
  'precios-ganancia': { pane: 'precios', gana: true, titulo: 'Costo y ganancia' },
  'precios-porcentaje': { pane: 'precios', dlg: 'porcentaje', titulo: 'Cambiar por porcentaje' },
  'precios-aplicado': { pane: 'precios', gana: true, aplica: ['pub', -150, 'cel', ''], titulo: 'Porcentaje sin guardar' },
  'precios-cambio': { pane: 'precios', dlg: 'cambio', titulo: 'Tipo de cambio' },
  'precios-sin-cambio': { pane: 'precios', sinCambio: true, titulo: 'Falta el tipo de cambio' },
  'precios-lista': { pane: 'precios', dlg: 'lista', arg: 'may', titulo: 'Ajustar una lista' },
  'categorias': { pane: 'categorias', titulo: 'Categorías' },
  'categoria-nueva': { pane: 'categorias', dlg: 'categoria', titulo: 'Crear categoría' },
  'categoria-dato': { pane: 'categorias', cat: 'mon', dlg: 'dato', arg: 'Resolución', titulo: 'Agregar un dato a la categoría' },
  'marcas': { pane: 'marcas', titulo: 'Marcas' },
  'garantias': { pane: 'garantias', titulo: 'Garantías' },
  'garantia-editar': { pane: 'garantias', dlg: 'garantia', arg: 'g2', titulo: 'Cambiar una garantía' },
  'importar': { pane: 'importar', paso: 1, titulo: 'Importar, elegir archivo' },
  'importar-revision': { pane: 'importar', paso: 2, titulo: 'Importar, revisar' },
  'importar-listo': { pane: 'importar', paso: 3, titulo: 'Importar, listo' },
  'importar-comprador': { pane: 'importar', paso: 2, yo: 'jramos', titulo: 'Importar sin cargar precios' },
  'importar-comprador-listo': { pane: 'importar', paso: 3, yo: 'jramos', titulo: 'Importado sin precios' },
};
const cfg = abrirVista(VISTAS, 'lista');
const pedido = new URLSearchParams(location.search).get('producto');      // desde la lista: ?vista=editar&producto=<id>
if (cfg.pane === 'editar' && PRODUCTOS.some((p) => p.id === pedido)) cfg.id = pedido;

// ---------- Permisos: el Administrador tiene todo y le da al Comprador cada facultad en Perfiles ----------
const YO = USUARIOS.find((x) => x.u === (cfg.yo || 'eparedes'));
const CARGO = { eparedes: 'Administradora', jramos: 'Comprador', atorres: 'Supervisora' }[YO.u];
const PS = new Set([...permsDe(YO), 'catalogo.ver']);
const puede = (a) => PS.has(a.includes('.') ? a : `catalogo.${a}`);
const MIS_SUC = YO.asig[0][1] === '*' ? Object.keys(SUCURSALES) : YO.asig[0][1].split(' ');
let GANA = !!cfg.gana && puede('costos');                  // ver costo y ganancia bajo cada precio
$('#riel').innerHTML = riel(YO, CARGO, 'catalogo', PS);
$$('[data-ico]').forEach((el) => { const s = linea(ICONOS[el.dataset.ico]); if (el.matches('.bola')) el.innerHTML = s; else el.outerHTML = s; });
$$('[data-pide]').forEach((b) => { if (!puede(b.dataset.pide)) b.remove(); });
const TABS = [['lista', 'Productos', 'ver'], ['precios', 'Precios', 'precios'], ['categorias', 'Categorías', 'editar'], ['marcas', 'Marcas', 'editar'], ['garantias', 'Garantías', 'garantias']].filter(([, , a]) => puede(a));
$$('.tabs').forEach((t) => t.insertAdjacentHTML('afterbegin', TABS.map(([v, n]) => `<a href="?vista=${v}"${v === cfg.pane ? ' aria-current="page"' : ''}>${n}</a>`).join('')));

// ---------- Piezas ----------
const opciones = (xs, v) => xs.map(([k, t]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(t)}</option>`).join('');
const CATS = CATEGORIAS.map((c) => [c.id, c.n]), MARS = MARCAS.map((m) => [m.n, m.n]);
const TODAS_CAT = [['', 'Todas las categorías'], ...CATS], TODAS_MAR = [['', 'Todas las marcas'], ...MARS];
const campo = (t, html, e = '') => `<label class="campo"><span class="campo__label">${t}</span>${html}${e ? `<span class="error" data-e="${e}"></span>` : ''}</label>`;
const selector = (html) => `<span class="sel">${html}</span>`;
const porque = (ej) => campo('Motivo (opcional)', `<input type="text" maxlength="300" data-porque placeholder="${ej}">`);
const elegir = (t, ops, v, dato) => `<div class="campo"><span class="campo__label">${t}</span><div class="niveles" role="radiogroup" aria-label="${t}">${Object.entries(ops).map(([k, n]) => `<button type="button" role="radio" data-${dato}="${k}" aria-checked="${k === v}">${n}</button>`).join('')}</div></div>`;
const elegido = (dato) => $(`#dlg [data-${dato}][aria-checked="true"]`).dataset[dato];
const enFiltro = (p, c, m) => (!c || p.cat === c || CAT[p.cat].padre === c) && (!m || p.marca === m);
const desde = (p) => { const xs = p.v.filter((v) => v.activa).map((v) => v.pub || 0), m = Math.min(...xs); return { m, varios: xs.some((x) => x !== m) }; };
const etiqueta = (p, v, g) => { const [e, d] = cifra(v.pub || 0).split('.'); return `<div class="etq" data-etiqueta><div class="etq__n">${esc(nombreV(p, v)).replace(/(\d) (GB|TB)/g, '$1&nbsp;$2') || 'Producto nuevo'}</div><div class="etq__p">${v.pub ? `<small>S/</small>${e}.${d}` : 'Sin precio'}</div><div class="etq__g">${g.tienda ? `${meses(g.tienda)} de garantía` : 'Sin garantía de tienda'}</div>
  ${eanValido(v.ean) ? barras(v.ean) : '<div class="etq__falta">Falta el código de barras</div>'}<div class="etq__c"><span>${esc(v.sku)}</span><span>${eanValido(v.ean) ? v.ean : ''}</span></div></div>`; };
// Línea bajo cada precio: lo que paga el cliente en soles, o la ganancia si se pidió verla
function pintarSub(el, v, k, p, pct) {
  const l = LISTAS[k]; let t = '', mal = false;
  if (v[k] && l.mon === 'USD' && cfg.sinCambio) t = 'Falta el tipo de cambio';
  else if (v[k] && GANA) { const g = ganancia(v, k, p.imp); mal = !!v.costo && g < 0; t = !v.costo ? 'Sin costo aún' : `${mal ? 'Pierdes' : 'Ganas'} S/ ${cifra(Math.abs(g))}${pct ? ` (${Math.round(Math.abs(g) / sinIgv(v[k], l, p.imp) * 100)} %)` : ''}`; }
  else if (v[k] && (l.mon === 'USD' || !l.igv)) t = `${soles(enSoles(v[k], l, p.imp))}${pct ? ' con IGV' : ''}`;
  el.textContent = t; el.classList.toggle('eq--mal', mal);
}
const togGana = () => puede('costos') ? tog('Ver costo y ganancia', GANA, 'data-gana') : '';

// ---------- Lista ----------
let SEL = 'ip15', pag = 0;
const halla = (p, q) => { const ts = norm(q).split(/\s+/).filter(Boolean), ok = (t) => ts.every((x) => norm(t).includes(x)); const base = `${p.n} ${p.marca} ${CAT[p.cat].n}`; return { p, v: q && !ok(base) ? p.v.find((v) => ok(`${base} ${v.k} ${v.sku} ${v.ean}`)) : null, si: !q || ok(base) || p.v.some((v) => ok(`${base} ${v.k} ${v.sku} ${v.ean}`)) }; };
function pintarLista() {
  const ina = $('#f-ina').checked, xs = [...PRODUCTOS, ...(ina && puede('eliminar') ? ELIMINADOS : [])].map((p) => halla(p, $('#q').value)).filter(({ p, si }) => si && (ina || p.activo) && enFiltro(p, $('#f-cat').value, $('#f-mar').value));
  const { filas, pie } = pagina(xs, pag, 10), vivos = filas.filter(({ p }) => !p.eliminado), borrados = xs.filter(({ p }) => p.eliminado).length;
  if (vivos.length && !vivos.some(({ p }) => p.id === SEL)) SEL = vivos[0].p.id;
  $('#filas').innerHTML = filas.map(({ p, v }) => {
    if (p.eliminado) return `<div class="table__row fila--off" data-eliminado><div class="con-ico">${ico(p.cat)}<div><div class="cell-main">${esc(p.n)}</div><span class="sub">Eliminado el ${p.eliminado}</span></div></div><div class="cell">${CAT[p.cat].n}</div><button class="btn btn--sec btn--sm" type="button" data-recupera="${p.id}" aria-label="Recuperar ${esc(p.n)}">Recuperar</button></div>`;
    const d = desde(p), precio = v ? v.pub : d.m;
    return `<div class="table__row fila${p.id === SEL ? ' table__row--sel' : ''}${p.activo ? '' : ' fila--off'}" data-p="${p.id}" tabindex="0"><div class="con-ico">${ico(p.cat)}<div><div class="cell-main">${esc(p.n)}</div><span class="sub">${v ? `${v.k ? `${esc(v.k)}, ` : ''}${v.sku}` : p.v.length > 1 ? `${p.marca}, ${p.v.length} variantes` : `${p.marca}, ${p.v[0].sku}`}</span></div></div><div class="cell">${CAT[p.cat].n}</div><div class="num-r">${precio ? cifra(precio) : '<span class="falta">Sin precio</span>'}${d.varios && !v ? '<span class="sub">o más</span>' : ''}</div>
    ${puede('editar') ? `<input class="tog" type="checkbox" role="switch" data-activo="${p.id}" aria-label="${esc(p.n)} activo"${p.activo ? ' checked' : ''}>` : `<span class="cell">${p.activo ? 'Sí' : 'No'}</span>`}</div>`;
  }).join('');
  $('#l-nada').hidden = filas.length > 0 || !!cfg.vacia; $('#l-cuerpo').hidden = !filas.length || !!cfg.vacia;
  $('#pie').innerHTML = cfg.vacia ? '0 productos' : `${[borrados < xs.length || !borrados ? plural(xs.length - borrados, 'producto', 'productos') : '', borrados ? plural(borrados, 'eliminado', 'eliminados') : ''].filter(Boolean).join(' y ')}${pie}`;
  $('#ficha').hidden = !vivos.length;
  const p = PRODUCTOS.find((y) => y.id === SEL), g = garantiaDe(p), hallado = xs.find((x) => x.p === p), v = (hallado && hallado.v) || p.v[0];
  $('#ficha').innerHTML = `${etiqueta(p, v, g)}<dl class="kv"><div><dt>Quedan</dt><dd>${plural(unidades(p, MIS_SUC), 'unidad', 'unidades')}</dd></div><div><dt>Control</dt><dd>${SERIE[p.serie]}</dd></div><div><dt>Fabricante</dt><dd>${meses(g.fab)}</dd></div></dl>
    ${p.v.length > 1 ? `<div><h3>Variantes</h3><dl class="kv" style="margin-top:6px">${p.v.map((x) => `<div><dt>${esc(x.k)}</dt><dd>${soles(x.pub)}</dd></div>`).join('')}</dl></div>` : ''}${puede('editar') ? `<div class="side__acts"><button class="btn btn--pri" type="button" data-ficha="${p.id}">Editar producto</button></div>` : ''}`;
}

// ---------- Ficha del producto y creación paso a paso ----------
const vacio = () => ({ id: 'nuevo', n: '', marca: '', cat: 'cel', serie: 'imei2', imp: 'gravado', activo: true, fotos: 0, ejes: {}, v: [{ id: 'n ', val: {}, k: '', sku: '', ean: '', pub: 0, may: 0, web: 0, activa: true, costo: 0, st: [0, 0, 0] }] });
const ORIG = cfg.nuevo ? vacio() : PRODUCTOS.find((p) => p.id === (cfg.id || 'ip15'));
// Cada variante guardada lleva su id y sus valores, leídos del nombre
const decir = (a, x) => a === 'color' ? x.toLowerCase() : x;
if (!cfg.nuevo) ORIG.v.forEach((v, i) => { v.id = i; v.val = {}; CAT[ORIG.cat].at.forEach((a) => { const x = (ORIG.ejes[a] || []).find((y) => ` ${v.k} `.includes(` ${decir(a, y)} `)); if (x) v.val[a] = x; }); });
let D = structuredClone(ORIG), PARTE = cfg.paso || cfg.parte || 'datos', VER = 0, PROPIA = null, INTENTO = !!cfg.mal, G_MAL = {};       // PROPIA = garantía solo de este producto; G_MAL = sus meses mal escritos
const MESES_MAX = { tienda: 24, fab: 60 };                 // FR-017 de la especificación 004
const VISTOS = new Set();                                  // campos que ya se llenaron y se dejaron: si están mal, salen en rojo
const ORIG_G = cfg.nuevo ? null : busca('Producto', ORIG.id) || null;
if (ORIG_G) PROPIA = { ...ORIG_G };
const garantiaD = () => PROPIA || garantiaGeneral(D);
const distintos = (a, b) => Object.keys(b).filter((k) => JSON.stringify(a?.[k]) !== JSON.stringify(b[k])).length;
const origV = (v) => ORIG.v.find((x) => x.id === v.id);
const cambiaGarantia = () => JSON.stringify(PROPIA) !== JSON.stringify(ORIG_G);
const cambiaPrecio = () => D.v.some((v) => origV(v) && Object.keys(LISTAS).some((k) => origV(v)[k] !== v[k]));
const cambios = () => distintos({ ...ORIG, v: 0, ejes: 0 }, { ...D, v: 0, ejes: 0 }) + D.v.reduce((s, v) => s + (origV(v) ? distintos({ ...origV(v), val: 0 }, { ...v, val: 0 }) : 1), 0) + (cambiaGarantia() ? 1 : 0);

function errores() {                                       // una frase por campo; el servidor revisa lo mismo (RNF-29)
  const e = {}, otros = PRODUCTOS.filter((p) => p.id !== D.id).flatMap((p) => p.v.map((v) => ({ ...v, n: nombreV(p, v) })));
  if (!D.n.trim()) e.n = 'Escribe el nombre.';
  if (!D.marca) e.marca = 'Elige la marca.';
  D.v.forEach((v, i) => {
    const mismo = (k) => otros.find((o) => o[k] === v[k]) || D.v.map((o, j) => ({ ...o, n: nombreV(D, o), j })).find((o) => o.j < i && o[k] && o[k] === v[k]);
    if (!v.sku) e[`sku${i}`] = 'Falta el código.'; else if (!/^[A-Za-z0-9._/-]{1,40}$/.test(v.sku)) e[`sku${i}`] = 'Solo letras, números y guion.'; else if (mismo('sku')) e[`sku${i}`] = `Ya es de ${mismo('sku').n}.`;
    if (v.ean && !eanValido(v.ean)) e[`ean${i}`] = 'Revisa los números.'; else if (v.ean && mismo('ean')) e[`ean${i}`] = `Ya es de ${mismo('ean').n}.`;
    Object.keys(LISTAS).forEach((l) => { if (v[l] === null) e[`${l}${i}`] = 'Solo números.'; });
    if (v.pub === 0 && puede('precios') && (cfg.nuevo || origV(v)?.pub)) e[`pub${i}`] = 'Falta el precio.';     // sin esa facultad, el precio lo pone el Administrador
  });
  Object.keys(G_MAL).forEach((k) => { e[`g${k}`] = `Escribe de 0 a ${MESES_MAX[k]} meses.`; });
  return e;
}
const PARTES = {
  datos: ['Datos', () => CAT[D.cat].n, /^(n|marca)$/],
  variantes: ['Variantes', () => D.v.length > 1 ? `${D.v.filter((v) => v.activa).length} activas` : 'Una sola', /^(sku|ean)/],
  precios: ['Precios', () => { const d = desde(D); return d.m ? `${soles(d.m)}${d.varios ? ' o más' : ''}` : 'Sin precio'; }, /^(pub|may|web)/],
  stock: ['Stock', () => plural(unidades(D, MIS_SUC), 'unidad', 'unidades'), /^$/],
  garantia: ['Garantía', () => `${meses(garantiaD().tienda)} de tienda`, /^g(tienda|fab)$/],
  fotos: ['Fotos', () => D.fotos ? plural(D.fotos, 'foto', 'fotos') : 'Ninguna', cfg.nuevo ? /^g(tienda|fab)$/ : /^$/],
  cambios: ['Historial', () => `Último, ${cambiosDe(ORIG)[0].f.slice(0, 5)}`, /^$/],
};
// Pasos al crear: [parte, nombre corto, título]. Quien no puede cambiar precios se salta ese paso.
const PASOS = [['categoria', 'Categoría', '¿Qué vas a agregar?'], ['datos', 'Datos', '¿Cómo se llama?'], ['variantes', 'Variantes', '¿Qué variantes tiene?'], ['precios', 'Precios', '¿A cuánto se vende?'], ['fotos', 'Fotos y garantía', 'Fotos y garantía']].filter(([p]) => p !== 'precios' || puede('precios'));
const HOJAS = CATEGORIAS.filter((c) => !CATEGORIAS.some((h) => h.padre === c.id));
const textoG = (g) => `${meses(g.tienda)} de tienda y ${g.fab ? `${g.fab} del fabricante` : 'ninguno del fabricante'}`;
const CUERPO = {
  categoria: () => `<div class="fichas">${HOJAS.map((c) => `<button type="button" data-hoja="${c.id}" class="ficha ico--${raizDe(c.id)}">${dibujo(c.id)}<span>${c.n}</span></button>`).join('')}</div>`,
  datos: () => `${campo('Nombre', `<input type="text" data-f="n" value="${esc(D.n)}" maxlength="120">`, 'n')}<div class="dos">${campo('Marca', selector(`<select data-f="marca">${D.marca ? '' : '<option value="">Elige</option>'}${opciones(MARS, D.marca)}</select>`), 'marca')}${campo('Categoría', selector(`<select data-f="cat">${opciones(CATS, D.cat)}</select>`))}</div>
    ${elegir('Cómo se controla cada unidad', SERIE, D.serie, 'serie')}${elegir('Impuesto', IMPUESTO, D.imp, 'imp')}`,
  variantes: () => `<div class="ejes">${CAT[D.cat].at.map((a) => `<div><h3>${esc(ATRIBUTOS[a][0])}</h3><div class="valores">${ATRIBUTOS[a][1].map((x) => tog(esc(x), (D.ejes[a] || []).includes(x), `data-eje="${a}" data-val="${esc(x)}"`)).join('')}</div></div>`).join('')}</div>
    ${avisoDato()}<div class="grid grid--var"><div class="grid__h"><span>Variante</span><span>Código</span><span>Código de barras</span><span>Activa</span></div>${D.v.map((v, i) => `<div class="${!cfg.nuevo && !origV(v) ? 'nueva' : ''}" data-var><b>${esc(v.k) || 'Única'}</b><span><input class="in" type="text" data-v="${i}.sku" value="${esc(v.sku)}" aria-label="Código de ${esc(v.k) || 'el producto'}"><span class="error" data-e="sku${i}"></span></span><span><input class="in" type="text" inputmode="numeric" data-v="${i}.ean" value="${v.ean}" placeholder="Escanea la caja" aria-label="Código de barras de ${esc(v.k) || 'el producto'}"><span class="error" data-e="ean${i}"></span></span><input class="tog" type="checkbox" role="switch" data-va="${i}" aria-label="${esc(v.k) || 'Variante'} activa"${v.activa ? ' checked' : ''}></div>`).join('')}</div>`,
  precios: () => `${cfg.nuevo ? '' : togGana()}<div class="grid grid--pre"><div class="grid__h"><span>Variante</span>${Object.values(LISTAS).map((l) => `<span class="num-in">${l.n}, ${l.mon === 'USD' ? 'US$' : 'S/'}</span>`).join('')}</div>${D.v.map((v, i) => `<div><b>${esc(v.k) || 'Única'}${GANA && v.costo ? `<small>Costo S/ ${cifra(v.costo)}</small>` : ''}</b>${Object.entries(LISTAS).map(([k, l]) => `<span>${puede('precios') ? `<input class="in num-in" type="text" inputmode="decimal" data-v="${i}.${k}" value="${cifra(v[k] || 0)}" aria-label="${l.n}, ${esc(v.k) || 'producto'}">` : `<span class="fijo num-in">${cifra(v[k] || 0)}</span>`}<span class="eq" data-eq="${i}.${k}"></span><span class="error" data-e="${k}${i}"></span></span>`).join('')}</div>`).join('')}</div>${puede('precios') ? '' : '<p class="campo__ayuda">Los precios los cambia el Administrador.</p>'}`,
  stock: () => `<div class="grid grid--st" style="--n:${MIS_SUC.length + 1}"><div class="grid__h"><span>Variante</span>${MIS_SUC.map((s) => `<span class="num-in">${SUCURSALES[s]}</span>`).join('')}<span class="num-in">Total</span></div>${D.v.filter((v) => v.activa).map((v) => `<div data-st><b>${esc(v.k) || 'Única'}</b>${MIS_SUC.map((s) => { const n = v.st[Object.keys(SUCURSALES).indexOf(s)]; return `<span class="uni${n ? '' : ' uni--0'}">${n}</span>`; }).join('')}<span class="uni uni--t">${unidades({ v: [v] }, MIS_SUC)}</span></div>`).join('')}</div>`,
  garantia: () => { const g = garantiaGeneral(D); return !puede('garantias') ? `<p class="dato">${textoG(garantiaD())}</p>` : `${tog(`Usar la garantía de ${nombreG(g)}`, !PROPIA, 'data-hereda', textoG(g))}${PROPIA ? `<div class="dos">${campo('Meses de tienda', `<input type="text" inputmode="numeric" data-g="tienda" value="${esc(G_MAL.tienda ?? PROPIA.tienda)}">`, 'gtienda')}${campo('Meses del fabricante', `<input type="text" inputmode="numeric" data-g="fab" value="${esc(G_MAL.fab ?? PROPIA.fab)}">`, 'gfab')}</div>${tog('Se alarga si se repara', PROPIA.alarga, 'data-g="alarga"')}` : ''}${cfg.nuevo ? '' : '<p class="campo__ayuda">El cambio vale solo para ventas nuevas.</p>'}`; },
  fotos: () => `<div class="fotos">${Array.from({ length: D.fotos }, (_, i) => `<div class="foto ico--${raizDe(D.cat)}">${dibujo(D.cat)}${i ? '<button class="link" type="button" data-foto="-1">Quitar</button>' : 'Principal'}</div>`).join('')}<button class="foto" type="button" data-foto="1">Agregar foto</button></div>${cfg.nuevo ? `<div>${CUERPO.garantia()}</div>` : ''}`,
  cambios: () => historial(cambiosDe(ORIG)),
};
function pintarAviso() {                                   // lo que cambia al escribir, sin tocar el campo activo
  const e = errores(), n = cambios(), hay = Object.keys(e), avisar = (k) => INTENTO || VISTOS.has(k);
  $$('#det [data-e]').forEach((s) => { const t = avisar(s.dataset.e) ? e[s.dataset.e] || '' : ''; s.textContent = t; const i = s.parentElement.querySelector('input, select'); if (i) i.setAttribute('aria-invalid', String(!!t)); });
  $$('#det [data-eq]').forEach((s) => { const [i, k] = s.dataset.eq.split('.'); pintarSub(s, D.v[i], k, D); });
  $$('#det [data-v]').forEach((i) => { const [j, k] = i.dataset.v.split('.'), o = origV(D.v[j]); i.classList.toggle('in--cambio', !cfg.nuevo && !!LISTAS[k] && !!o && o[k] !== D.v[j][k]); });
  $('#lado').hidden = PARTE === 'categoria';
  $('#lado').innerHTML = `${etiqueta(D, D.v[VER] || D.v[0], garantiaD())}${D.v.length > 1 ? `<label class="sel"><span class="sr">Variante de la etiqueta</span><select id="ver">${D.v.map((v, i) => `<option value="${i}"${i === VER ? ' selected' : ''}>${esc(v.k)}</option>`).join('')}</select></label>` : ''}`;
  if (cfg.nuevo) { const b = $('#barra-ed [data-paso="1"]'); if (b) apagar(b, hay.some((k) => PARTES[PARTE][2].test(k))); return; }
  $('#partes').innerHTML = Object.entries(PARTES).map(([k, [t, r, mal]]) => { const falla = hay.some((x) => mal.test(x) && avisar(x)); return `<a role="button" tabindex="0" data-parte="${k}" class="${falla ? 'mal' : ''}"${k === PARTE ? ' aria-current="true"' : ''}>${t}<span>${falla ? 'Por corregir' : r()}</span></a>`; }).join('');
  $('#cambios').textContent = n ? `${plural(n, 'cambio', 'cambios')} sin guardar` : 'Sin cambios';
  $('#porque').hidden = !(cambiaPrecio() || cambiaGarantia());
  $('#descartar').disabled = !n; $('#guardar').disabled = (!n && !hay.length) || !!cfg.conflicto; apagar($('#guardar'), hay.length > 0);
}
function pintarFicha() {
  $('#ed-n').textContent = cfg.nuevo ? 'Crear producto' : ORIG.n;
  $('#ed-act').innerHTML = cfg.nuevo ? '' : `<label class="perm"><input class="tog" type="checkbox" role="switch" data-activo="${ORIG.id}"${ORIG.activo ? ' checked' : ''}><span>${ORIG.activo ? 'Activo' : 'Inactivo'}</span></label>`;
  $('#ed-acc').innerHTML = !cfg.nuevo && !ORIG.activo && !unidades(ORIG, Object.keys(SUCURSALES)) && puede('eliminar') ? '<button class="btn btn--sec btn--sm" type="button" data-abrir="eliminar">Eliminar</button>' : '';
  $('#avisos').innerHTML = cfg.conflicto ? '<div class="banner banner--falla" role="alert"><p>Jorge Ramos cambió este producto a las 10:18.</p><button class="btn btn--sec btn--sm" type="button" id="recargar">Cargar su versión</button></div>' : '';
  const i = PASOS.findIndex(([p]) => p === PARTE);
  $('#det').innerHTML = `<div class="det__t"><h2>${cfg.nuevo ? PASOS[i][2] : PARTES[PARTE][0]}</h2>${PARTE === 'variantes' && puede('editar') ? '<button class="btn btn--sec btn--sm" type="button" data-abrir="opciones">Agregar opciones</button>' : ''}</div>${CUERPO[PARTE]()}`;
  $('#partes').hidden = !!cfg.nuevo; $('#pasos').hidden = !cfg.nuevo;
  if (cfg.nuevo) {
    $('#pasos').innerHTML = PASOS.map(([, t], j) => `<li class="${j < i ? 'hecho' : ''}"${j === i ? ' aria-current="step"' : ''}><b>${j + 1}</b>${t}</li>`).join('');
    $('#barra-ed').innerHTML = `<p>Paso ${i + 1} de ${PASOS.length}</p>${i ? `<button class="btn btn--sec" type="button" data-paso="-1">Atrás</button><button class="btn btn--pri" type="button" data-paso="1">${i === PASOS.length - 1 ? 'Crear producto' : 'Siguiente'}</button>` : '<button class="btn btn--sec" type="button" data-ir="lista">Cancelar</button>'}`;
  }
  pintarAviso();
}
const SIN_SERIE = { cel: 'imei2', lap: 'serie', mon: 'serie', dif: 'serie', par: 'serie' };
const codigo = () => norm(D.n).split(/\s+/).filter((w) => w && w !== norm(D.marca)).map((w) => /\d/.test(w) ? w : w[0]).join('').toUpperCase().slice(0, 8);
function guardar() {                                       // con algo por corregir abre esa parte, lo marca y no guarda
  const e = Object.keys(errores()), mala = (k) => e.some((x) => PARTES[k][2].test(x));
  if (!e.length) { location.search = '?vista=lista'; return; }
  INTENTO = true; if (!mala(PARTE)) PARTE = Object.keys(PARTES).find(mala);
  pintarFicha(); $('#det [aria-invalid="true"]').focus();
}
function mover(n) {                                        // no deja avanzar con errores en el paso
  const i = PASOS.findIndex(([p]) => p === PARTE), mal = PARTES[PARTE] ? PARTES[PARTE][2] : /^$/;
  INTENTO = n > 0 && Object.keys(errores()).some((x) => mal.test(x));
  if (INTENTO) { pintarAviso(); $('#det [aria-invalid="true"]').focus(); return; }
  if (!PASOS[i + n]) { location.search = `?vista=${puede('precios') ? 'nuevo-listo' : 'nuevo-sin-precio'}`; return; }
  PARTE = PASOS[i + n][0];
  if (PARTE === 'variantes') D.v.forEach((v) => { if (!v.sku) v.sku = codigo(); });
  pintarFicha();
}
const FUERA = new Set(), COLOR = { Negro: 'NG', Azul: 'AZ', Rosado: 'RS', Verde: 'VD' };
const corto = (x) => COLOR[x] || x.replace(/ GB$/, '').replace(/[^\p{L}\d ]/gu, '').split(' ').map((w) => /\d/.test(w) ? w : norm(w).slice(0, 3)).join('').toUpperCase();      // «256 GB» da 256 y «1 TB» da 1TB
// Una variante guardada solo se apaga si se apaga uno de sus valores (RF-CAT-E15). Si el producto empieza a usar un dato, toma el
// primer valor encendido, y si deja de usarlo lo pierde: cambia su nombre y conserva códigos, precios y stock (RF-CAT-E59 y E60).
const primeros = () => Object.fromEntries(Object.entries(ORIG.ejes).map(([a, xs]) => [a, xs[0]]));
let TOMA = primeros();                                     // valor que toma una variante guardada a la que le falta el dato
const nombrar = (c) => [...new Set([...CAT[D.cat].at, ...Object.keys(c)])].filter((a) => c[a]).map((a) => decir(a, c[a])).join(' ');
function destino(s) {                                      // valores con los que queda una variante guardada
  const c = { ...s.val };
  CAT[D.cat].at.forEach((a) => {
    const usados = new Set(ORIG.v.filter((v) => v.activa && v.val[a]).map((v) => v.val[a]));
    if ((D.ejes[a] || []).length) c[a] = c[a] || TOMA[a]; else if (usados.size === 1 && usados.has(c[a])) delete c[a];
  });
  return { s, k: nombrar(c), fuera: CAT[D.cat].at.some((a) => c[a] && !(D.ejes[a] || []).includes(c[a])) };
}
function eje(a, val, on) {                                 // combina los valores encendidos
  const xs = new Set(D.ejes[a] || []); if (on) xs.add(val); else xs.delete(val);
  D.ejes[a] = ATRIBUTOS[a][1].filter((x) => xs.has(x));
  if (!xs.has(TOMA[a])) TOMA[a] = on ? val : D.ejes[a][0];
  const antes = D.v, raiz = cfg.nuevo ? codigo() : (ORIG.v[0].sku || 'COD').split('-')[0], puestas = new Set();
  const guardadas = cfg.nuevo ? [] : ORIG.v.map(destino), previa = (s) => (!FUERA.has(s.id) && antes.find((v) => v.id === s.id)) || structuredClone(s);
  const cs = CAT[D.cat].at.filter((x) => (D.ejes[x] || []).length).reduce((ac, x) => ac.flatMap((c) => D.ejes[x].map((y) => ({ ...c, [x]: y }))), [{}]);
  const sin = (c) => nombrar({ ...c, [a]: '' }), entero = cfg.nuevo && D.ejes[a].length === (on ? 1 : 0);       // al crear, el código de barras ya escaneado tampoco se pierde
  const nueva = (c, k) => { const par = antes.find((v) => v.k && k.startsWith(v.k.split(' ').slice(0, 2).join(' '))) || antes[0], misma = entero && antes.find((v) => sin(v.val) === sin(c)); return { id: `n ${k}`, val: c, k, sku: [raiz, ...Object.values(c).map(corto)].join('-'), ean: misma ? misma.ean : '', pub: par.pub, may: par.may, web: par.web, activa: true, costo: 0, st: [0, 0, 0] }; };
  D.v = cs.map((c) => {
    const k = nombrar(c), mias = guardadas.filter((g) => !g.fuera && g.k === k), g = mias.find(({ s }) => s.k === k) || mias[0];
    if (!g) return antes.find((v) => v.id === `n ${k}`) || nueva(c, k);
    puestas.add(g.s.id); return { ...previa(g.s), k, val: c };
  });
  const quedan = guardadas.filter(({ s }) => !puestas.has(s.id)).map(({ s, fuera }) => fuera ? { ...s, activa: false } : previa(s));
  FUERA.clear(); guardadas.forEach(({ s, fuera }) => { if (fuera) FUERA.add(s.id); }); D.v.push(...quedan);      // lo ya usado se apaga, no se borra (RN-27)
  VER = 0;
}
function avisoDato() {                                     // qué pasa con las variantes que ya existen
  if (cfg.nuevo) return '';
  const vs = D.v.filter((v) => origV(v) && v.activa), uno = vs.length === 1;
  const dif = (x, y) => [...new Set(vs.flatMap((v) => Object.keys(x(v)).filter((a) => !y(v)[a]).map((a) => decir(a, x(v)[a]))))];
  const gana = dif((v) => v.val, (v) => origV(v).val), pierde = dif((v) => origV(v).val, (v) => v.val);
  const que = [gana.length ? `${uno ? 'pasa' : 'pasan'} a ser ${lista(gana)}` : '', pierde.length ? `${uno ? 'deja' : 'dejan'} de ser ${lista(pierde)}` : ''].filter(Boolean);
  return que.length ? `<div class="banner banner--info" role="status" data-aviso-dato><p>${esc(`${uno ? 'Tu variante' : 'Tus variantes'} ${que.join(', ')} y ${uno ? 'conserva' : 'conservan'} su stock.`)}</p></div>` : '';
}

// ---------- Precios: primero los productos que esperan su precio ----------
const TODAS = PRODUCTOS.filter((p) => p.activo).flatMap((p) => p.v.map((v) => ({ p, v, o: { ...v } }))).sort((a, b) => !!a.v.pub - !!b.v.pub);
function pintarPrecios() {
  $('#cambio').innerHTML = cfg.sinCambio ? '' : `<b>US$ 1 = S/ ${cambioTxt(CAMBIO)}</b><button class="btn btn--sec btn--sm" type="button" data-abrir="cambio">Cambiar</button>`;
  $('#p-avisos').innerHTML = cfg.sinCambio ? '<div class="banner banner--ate" role="alert"><p>Falta el tipo de cambio de hoy para vender en dólares.</p><button class="btn btn--sec btn--sm" type="button" data-abrir="cambio">Registrar</button></div>' : '';
  $('#p-avisos').hidden = !cfg.sinCambio;
  $('#p-cab').innerHTML = `<span>Producto</span>${Object.entries(LISTAS).map(([k, l]) => `<span class="lis">${l.n}<button class="link" type="button" data-abrir="lista" data-arg="${k}">${l.mon === 'USD' ? 'Dólares' : 'Soles'}, ${l.igv ? 'con' : 'sin'} IGV</button></span>`).join('')}`;
  const xs = TODAS.filter(({ p }) => enFiltro(p, $('#p-cat').value, $('#p-mar').value)), { filas, pie } = pagina(xs, pag, cfg.sinCambio ? 7 : 8);
  $('#p-filas').innerHTML = filas.map((t) => `<div class="table__row"><div class="con-ico">${ico(t.p.cat)}<div><div class="cell-main">${esc(nombreV(t.p, t.v))}</div><span class="sub">${GANA ? (t.v.costo ? `Costo S/ ${cifra(t.v.costo)}` : 'Sin costo aún') : t.v.sku}</span></div></div>${Object.keys(LISTAS).map((k) => `<span><input class="in num-in" type="text" inputmode="decimal" data-pre="${TODAS.indexOf(t)}.${k}" value="${t.v[k] === null ? esc(t.escrito[k]) : cifra(t.v[k] || 0)}" aria-label="${LISTAS[k].n}, ${esc(nombreV(t.p, t.v))}"><span class="eq"></span></span>`).join('')}</div>`).join('');
  $('#p-pag').innerHTML = pie; $('#p-total').textContent = `${plural(xs.length, 'variante', 'variantes')} de ${plural(new Set(xs.map((t) => t.p)).size, 'producto', 'productos')}`; avisoPrecios();
}
let INTENTO_P = false;                                     // el rojo sale al dejar el precio o al tocar guardar, no al escribir
const VISTOS_P = new Set();
const malPrecio = ({ v, o }, k) => v[k] === null || (v[k] === 0 && o[k] !== 0);
function avisoPrecios() {
  $$('[data-pre]').forEach((i) => {
    const [j, k] = i.dataset.pre.split('.'), t = TODAS[j], malo = malPrecio(t, k), mal = malo && (INTENTO_P || VISTOS_P.has(i.dataset.pre)), falta = !malo && !t.v[k] && k === 'pub', sub = i.nextElementSibling;
    i.classList.toggle('in--cambio', t.v[k] !== t.o[k]); i.classList.toggle('in--falta', falta); i.setAttribute('aria-invalid', String(mal));
    if (malo || falta) { sub.textContent = mal ? (t.v[k] === null ? 'Solo números' : 'Escribe un precio') : falta ? 'Falta el precio' : ''; sub.classList.toggle('eq--mal', mal); } else pintarSub(sub, t.v, k, t.p, true);
  });
  const ks = Object.keys(LISTAS), n = TODAS.reduce((s, { v, o }) => s + ks.filter((k) => v[k] !== o[k]).length, 0);
  $('#p-cambios').textContent = n ? `${plural(n, 'precio cambiado', 'precios cambiados')}, sin guardar` : $('#p-total').textContent;
  $('#p-porque').hidden = !n; $('#p-guardar').disabled = !n; apagar($('#p-guardar'), TODAS.some((t) => ks.some((k) => malPrecio(t, k))));
}
function guardarPrecios() {
  const mal = (t) => Object.keys(LISTAS).some((k) => malPrecio(t, k)), malos = TODAS.filter(mal), i = TODAS.indexOf(malos[0]);
  INTENTO_P = malos.length > 0; VISTOS_P.clear();
  if (!INTENTO_P) { TODAS.forEach((t) => { t.o = { ...t.v }; }); $('#p-porque input').value = ''; pintarPrecios(); return; }
  if (!malos.some((t) => $(`[data-pre^="${TODAS.indexOf(t)}."]`))) { $('#p-cat').value = ''; $('#p-mar').value = ''; pag = Math.floor(i / (cfg.sinCambio ? 7 : 8)); pintarPrecios(); }
  avisoPrecios(); $('[data-pre][aria-invalid="true"]').focus();
}
// Cambio por porcentaje: pct en décimas (−150 = baja 15 %). Los productos sin precio no cambian.
const alcance = (k, c, m) => TODAS.filter(({ p }) => enFiltro(p, c, m)).flatMap((t) => (k === 'todas' ? Object.keys(LISTAS) : [k]).filter((l) => t.v[l]).map((l) => [t, l]));
function leerPorcentaje() {
  const t = $('#pc').value.replace(',', '.').trim(), ok = /^\d{1,2}(\.\d)?$/.test(t) && t > 0 && t <= 50;
  return { ok, k: elegido('lis'), pct: Math.round(t * 10) * (elegido('sen') === 'sube' ? 1 : -1), c: $('#pc-cat').value, m: $('#pc-mar').value, entero: $('#pc-ent').checked };
}
function verPorcentaje() {
  if (!$('#pc')) return;
  const { ok, k, pct, c, m, entero } = leerPorcentaje(), xs = ok ? alcance(k, c, m) : [], [t, l] = xs[0] || [];
  const bajo = puede('costos') ? xs.filter(([a, b]) => a.v.costo && ganancia({ ...a.v, [b]: ajustar(a.v[b], pct, entero) }, b, a.p.imp) < 0).length : 0;
  $('#pc-ver').innerHTML = !ok ? '' : !xs.length ? '<div>Ningún precio coincide.</div>' : `<div><dt>Precios que cambian</dt><dd>${xs.length}</dd></div><div><dt>${esc(nombreV(t.p, t.v))}</dt><dd>${cifra(t.v[l])} a ${cifra(ajustar(t.v[l], pct, entero))}</dd></div>${bajo ? `<div class="error"><dt>Quedan por debajo del costo</dt><dd>${bajo}</dd></div>` : ''}`;
}
function aplicar({ k, pct, c, m, entero }) { alcance(k, c, m).forEach(([t, l]) => { t.v[l] = ajustar(t.v[l], pct, entero); }); $('#p-cat').value = c; $('#p-mar').value = m; pag = 0; pintarPrecios(); }

// ---------- Categorías, marcas y garantías ----------
let CSEL = cfg.cat || 'cel', PIDE = new Set(CAT[CSEL].at);       // PIDE = datos encendidos, hasta tres
const pintarPide = () => { $('#c-pide').innerHTML = `<div class="mas"><h3>Al crear un producto se pide, hasta tres</h3>${puede('editar') ? '<button class="link" type="button" data-abrir="dato">Agregar otro</button>' : ''}</div><div class="togs">${Object.entries(ATRIBUTOS).map(([k, [t]]) => tog(esc(t), PIDE.has(k), `data-atr="${k}"${PIDE.size > 2 && !PIDE.has(k) ? ' disabled' : ''}`)).join('')}</div>`; };
const cuantos = (c) => PRODUCTOS.filter((p) => enFiltro(p, c.id)).length;
function pintarCategorias() {
  $('#arbol').innerHTML = CATEGORIAS.map((c) => `<button type="button" data-cat="${c.id}" class="${c.padre ? 'hija' : ''}"${c.id === CSEL ? ' aria-current="true"' : ''}>${ico(c.id, 'ico--s')}${c.n}<span class="cuenta">${cuantos(c)}</span></button>`).join('');
  const c = CAT[CSEL], g = busca('Categoría', c.id) || busca('Categoría', c.padre);
  $('#c-det').innerHTML = `<div class="con-ico">${ico(c.id, 'ico--l')}<h2>${c.n}</h2></div><div class="dos">${campo('Nombre', `<input type="text" id="c-nombre" value="${c.n}" maxlength="60" data-pide="Escribe el nombre." data-formato="titulo">`)}${campo('Está dentro de', selector(`<select><option value="">Ninguna</option>${opciones(CATS.filter(([k]) => !CAT[k].padre && k !== c.id), c.padre)}</select>`))}</div>
    <div id="c-pide"></div><div><h3>Garantía</h3><p class="dato">${textoG(g)}${g.de === c.id ? '' : `, como ${nombreG(g)}`}.</p></div><div><button class="btn btn--pri" type="button" id="c-guardar" disabled>Guardar categoría</button></div>`;
  pintarPide(); vigilar($('#c-det'), $('#c-guardar'), () => [['#c-nombre', repetida(CATEGORIAS, '#c-nombre', c)]]);
}
// Dos categorías o dos marcas no se llaman igual
const repetida = (xs, s, menos) => { const v = norm($(s).value.trim()), x = xs.find((y) => y !== menos && norm(y.n) === v); return x ? `Ya existe ${x.n}.` : ''; };
function pintarMarcas() {
  $('#m-filas').innerHTML = MARCAS.map((m, i) => { const g = busca('Marca', m.n); return `<div class="table__row${m.activa ? '' : ' fila--off'}"><div class="cell-main">${m.n}</div><div class="cell">${g ? meses(g.tienda) : 'La de cada categoría'}</div><div class="num-r">${PRODUCTOS.filter((p) => p.marca === m.n).length}</div><input class="tog" type="checkbox" role="switch" data-marca="${i}" aria-label="${m.n} activa"${m.activa ? ' checked' : ''}></div>`; }).join('');
  $('#m-pie').textContent = plural(MARCAS.length, 'marca', 'marcas');
}
const catG = (g) => g.tipo === 'Categoría' ? g.de : g.tipo === 'Producto' ? PRODUCTOS.find((p) => p.id === g.de).cat : '';
function pintarGarantias() {
  $('#g-filas').innerHTML = GARANTIAS.map((g) => `<div class="table__row fila" data-gar="${g.id}" tabindex="0"><div class="con-ico">${catG(g) ? ico(catG(g)) : `<span class="ico ico--marca">${g.de[0]}</span>`}<div><div class="cell-main">${esc(nombreG(g))}</div><span class="sub">${g.tipo}</span></div></div>${reglaTiempo(24, g.tienda, 6)}<div class="cell">${meses(g.tienda)}</div><div class="cell">${meses(g.fab)}</div><input class="tog" type="checkbox" role="switch" data-alarga="${g.id}" aria-label="Se alarga si se repara, ${esc(nombreG(g))}"${g.alarga ? ' checked' : ''}></div>`).join('');
}

// ---------- Importar ----------
// Sin la facultad de precios, las columnas de precio no se leen: tampoco cuentan sus errores (RF-CAT-E43)
const POR_CORREGIR = FILAS_MAL.filter(([, , , precio]) => puede('precios') || !precio);
const TOTAL = 248, LISTOS = TOTAL - POR_CORREGIR.length;
const IMPORTAR = [null,
  () => `<div class="vacio caida"><span class="bola bola--suave">${linea(ICONOS.recibo)}</span><h2>Sube tu lista de Excel</h2><p>Suelta aquí el archivo o búscalo en tu computadora.</p><button class="btn btn--pri" type="button" data-ir="importar-revision">Elegir archivo</button><button class="btn btn--sut" type="button">Descargar la plantilla</button></div>`,
  () => `<div class="rev-imp"><h2>${LISTOS} listos y ${POR_CORREGIR.length} por corregir</h2><div class="rep" aria-hidden="true"><i style="flex:${LISTOS}"></i><i class="mal" style="flex:${POR_CORREGIR.length}"></i></div>${puede('precios') ? '' : '<div class="banner banner--info" role="status"><p>Los precios del archivo no se cargarán: los pone el Administrador.</p></div>'}<section class="table t-imp" aria-label="Filas por corregir"><div class="table__row table__row--head"><span>Fila</span><span>Producto</span><span>Problema</span></div>${POR_CORREGIR.map(([f, n, p]) => `<div class="table__row" data-mal><div class="cell">${f}</div><div class="cell-main">${n}</div><div class="cell">${p}</div></div>`).join('')}</section>${puede('editar') ? tog('Actualizar los productos que ya existen', true) : ''}<div class="acts"><button class="btn btn--pri" type="button" data-ir="${puede('precios') ? 'importar-listo' : 'importar-comprador-listo'}">Importar ${LISTOS} productos</button><button class="btn btn--sec" type="button" data-ir="importar">Cambiar archivo</button></div></div>`,
  () => `<div class="vacio">${LISTO}<h2>Se importaron ${LISTOS} productos</h2>${puede('precios') ? '' : '<p>Los nuevos se podrán vender cuando el Administrador ponga el precio.</p>'}<p>Corrige las ${POR_CORREGIR.length} filas que faltan y súbelas otra vez.</p><div><button class="btn btn--pri" type="button" data-ir="lista">Ver productos</button><button class="btn btn--sec" type="button">Descargar las ${POR_CORREGIR.length} filas</button></div></div>`];

// ---------- Diálogos ----------
const DLG = {
  desactivar: (id = 'ip15') => { const p = PRODUCTOS.find((x) => x.id === id), n = unidades(p, Object.keys(SUCURSALES)); return [caja(`Desactivar ${esc(p.n)}`, `<p>${n ? (n === 1 ? 'Queda 1 unidad y ya no se podrá vender.' : `Quedan ${n} unidades y ya no se podrán vender.`) : 'Ya no aparecerá en las ventas.'}</p>${porque('Por ejemplo, ya no llega de fábrica')}${actos('Desactivar producto', 'btn--falla')}`), () => { p.activo = false; repintar(); }]; },
  eliminar: () => [caja(`Eliminar ${esc(ORIG.n)}`, `<p>Nunca se vendió ni tuvo stock, así que se puede eliminar.</p>${porque('Por ejemplo, se creó dos veces')}${actos('Eliminar producto', 'btn--falla')}`), () => { location.search = '?vista=lista'; }],
  porcentaje: () => [caja('Cambiar precios por porcentaje', `${elegir('Qué hacer', { sube: 'Subir', baja: 'Bajar' }, 'baja', 'sen')}<div class="dos">${campo('Porcentaje', '<input type="text" inputmode="decimal" id="pc" value="5" data-pide="Escribe un porcentaje de 1 a 50.">')}<div class="campo"><span class="campo__label">Redondeo</span>${tog('A enteros', true, 'id="pc-ent"')}</div></div>${elegir('Lista', { pub: 'Público', may: 'Mayorista', web: 'Web', todas: 'Todas' }, 'pub', 'lis')}
    <div class="dos">${campo('Categoría', selector(`<select id="pc-cat">${opciones(TODAS_CAT, 'cel')}</select>`))}${campo('Marca', selector(`<select id="pc-mar">${opciones(TODAS_MAR, '')}</select>`))}</div><dl class="kv" id="pc-ver" aria-live="polite"></dl>${actos('Ver en la tabla')}`), () => aplicar(leerPorcentaje()), null, () => { const { ok, k, c, m } = leerPorcentaje(); return !ok ? [['#pc', 'Escribe un porcentaje de 1 a 50.']] : alcance(k, c, m).length ? [] : 'Ningún precio coincide. Cambia la categoría, la marca o la lista.'; }],
  cambio: () => [caja('Tipo de cambio de hoy', `${campo('Soles por un dólar', `<input type="text" inputmode="decimal" id="tc" value="${cfg.sinCambio ? '' : cambioTxt(CAMBIO)}" data-pide="Escribe el tipo de cambio.">`)}<dl class="kv"><div><dt>Ayer</dt><dd>3.738</dd></div><div><dt>20/02</dt><dd>3.745</dd></div></dl>${actos('Guardar tipo de cambio')}`), () => { const t = $('#tc').value.trim(); if (/^\d(\.\d{1,3})?$/.test(t)) { CAMBIO = Math.round(t * 1000); cfg.sinCambio = false; pintarPrecios(); } }, null, () => [['#tc', /^[1-9](\.\d{1,3})?$/.test($('#tc').value.trim()) ? '' : 'Escribe un número como 3.742.']]],
  lista: (k = 'may') => { const l = LISTAS[k]; return [caja(`Lista ${l.n}`, `${elegir('Moneda', { PEN: 'Soles', USD: 'Dólares' }, l.mon, 'mon')}${tog('Los precios incluyen IGV', l.igv, 'id="l-igv"')}<p>Los montos no se convierten: revísalos después de guardar.</p>${porque('Por ejemplo, pedido de los mayoristas')}${actos('Guardar lista')}`), () => { l.mon = elegido('mon'); l.igv = $('#l-igv').checked; pintarPrecios(); }]; },
  dato: (v = '') => [caja('Agregar dato', `${campoMas('Nombre', 'talla', v, '', 'data-pide="Escribe el nombre." data-formato="titulo"')}<p>También servirá para las demás categorías.</p>${actos('Agregar')}`), agregarDato, null, () => [['#mas', Object.values(ATRIBUTOS).some(([n]) => norm(n) === norm(escrito())) ? 'Ya está en la lista.' : '']]],
  opciones: () => [caja('Agregar opciones', `<div class="opciones" id="op"></div><p>También servirán para los demás productos.</p>${actos('Agregar')}`), agregarOpciones, null, () => { if (!$('#mas')) return []; const t = escrito(); return [['#mas', yaEsta(t) ? `${yaEsta(t)} ya está encendido.` : t || PON.xs.length ? '' : 'Escribe el nombre.']]; }],
  categoria: () => [caja('Crear categoría', `${campo('Nombre', '<input type="text" id="n-cat" value="Relojes" maxlength="60" data-pide="Escribe el nombre." data-formato="titulo">')}${campo('Está dentro de', selector(`<select><option>Ninguna</option>${opciones(CATS.filter(([k]) => !CAT[k].padre))}</select>`))}${actos('Crear categoría')}`), null, null, () => [['#n-cat', repetida(CATEGORIAS, '#n-cat')]]],
  marca: () => [caja('Crear marca', `${campo('Nombre', '<input type="text" id="n-mar" maxlength="60" data-pide="Escribe el nombre.">')}${actos('Crear marca')}`), null, null, () => [['#n-mar', repetida(MARCAS, '#n-mar')]]],
  garantia: (id, alarga) => { const g = GARANTIAS.find((x) => x.id === id) || { tienda: 12, fab: 12, alarga: true }; return [caja(id ? `Garantía de ${esc(nombreG(g))}` : 'Crear garantía', `${id ? '' : `${elegir('Para', { Producto: 'Producto', Marca: 'Marca', Categoría: 'Categoría' }, 'Marca', 'para')}${campo('Cuál', selector('<select id="g-cual"></select>'))}`}<div class="dos">${campo('Meses de tienda', `<input type="text" inputmode="numeric" id="g-t" value="${g.tienda}">`)}${campo('Meses del fabricante', `<input type="text" inputmode="numeric" id="g-f" value="${g.fab}">`)}</div>${campo('Marcar por vencer cuando falten (días)', `<input type="text" inputmode="numeric" id="g-d" value="${g.dias || 30}">`)}${tog('Se alarga si se repara', alarga ?? g.alarga, 'id="g-a"')}${id ? porque('Por ejemplo, nuevo acuerdo con la marca') : ''}<p>El cambio vale solo para ventas nuevas.</p>${actos('Guardar garantía')}`), () => { if (id) { Object.assign(g, { tienda: Number($('#g-t').value), fab: Number($('#g-f').value), dias: Number($('#g-d').value), alarga: $('#g-a').checked }); pintarGarantias(); } }, null, () => [['#g-t', entre('#g-t', 0, 24) ? '' : 'Escribe de 0 a 24 meses.'], ['#g-f', entre('#g-f', 0, 60) ? '' : 'Escribe de 0 a 60 meses.'], ['#g-d', entre('#g-d', 1, 90) ? '' : 'Escribe de 1 a 90 días.']]]; },
};
const entre = (s, lo, hi) => { const v = $(s).value.trim(); return /^\d+$/.test(v) && v >= lo && v <= hi; };
const cuales = (tipo) => { if ($('#g-cual')) $('#g-cual').innerHTML = opciones(tipo === 'Marca' ? MARS : tipo === 'Producto' ? PRODUCTOS.map((p) => [p.id, p.n]) : CATS); };
function abrir(id, ...args) {
  mostrarDialogo(...DLG[id](...args)); cuales('Marca'); verPorcentaje();
  if (id === 'opciones') { PON = { a: CAT[D.cat].at[0], xs: [] }; pintarOpciones(); }
  if ($('#mas')) { $('#mas').focus(); $('#dlg [data-cerrar]').addEventListener('click', () => $(`[data-abrir="${id}"]`).focus()); }
}
const repintar = () => { D.activo = ORIG.activo; if (cfg.pane === 'lista') pintarLista(); if (cfg.pane === 'editar') pintarFicha(); };

// ---------- Agregar un dato a la categoría, u opciones al producto ----------
const campoMas = (t, ej, v = '', junto = '', extra = '') => `<div class="campo"><label class="campo__label" for="mas">${esc(t)}</label><div class="junto"><input type="text" id="mas" maxlength="40" value="${esc(v)}" placeholder="Por ejemplo, ${esc(ej)}" ${extra}>${junto}</div></div>`;
const escrito = () => $('#mas').value.trim().replace(/\s+/g, ' ');
const yaEsta = (t) => (D.ejes[PON.a] || []).find((x) => norm(x) === norm(t));      // opción que el producto ya tiene
const malMas = (m) => { marcarCampo($('#mas'), m); $('#mas').focus(); return false; };
function agregarDato() {
  const id = `n${Object.keys(ATRIBUTOS).length}`; ATRIBUTOS[id] = [escrito(), []];
  if (PIDE.size < 3) { PIDE.add(id); $('#c-guardar').disabled = false; }
  pintarPide(); $('[data-abrir="dato"]').focus();
}
// Un solo modal con una pestaña por dato. PON = pestaña abierta (a) y lo que se agregará (xs = [dato, opción])
let PON = { a: '', xs: [] };
function pintarOpciones(v) {
  const at = CAT[D.cat].at, [t, , ej] = ATRIBUTOS[PON.a], solo = at.length < 2;
  $('#op').innerHTML = `${solo ? '' : `<div class="niveles" role="tablist" aria-label="Qué agregar">${at.map((a) => `<button type="button" role="tab" data-op="${a}" aria-controls="op-campo" aria-selected="${a === PON.a}"${a === PON.a ? '' : ' tabindex="-1"'}>${esc(ATRIBUTOS[a][0])}</button>`).join('')}</div>`}
    <div id="op-campo"${solo ? '' : ` role="tabpanel" aria-label="${esc(t)}"`}>${campoMas(solo ? t : 'Nombre', ej || 'grande', v, bola('mas', 'Sumar a la lista', 'data-suma', 'bola--suave'))}</div>
    ${PON.xs.length ? `<ul class="puestas" aria-label="Se agregarán">${PON.xs.map(([a, x], i) => `<li><span>${esc(ATRIBUTOS[a][0])}</span> <b>${esc(x)}</b><button type="button" data-quita="${i}" aria-label="Quitar ${esc(x)}">${linea(ICONOS.cerrar)}</button></li>`).join('')}</ul>` : ''}`;
}
function sumar() {                                         // pasa lo escrito a la lista; si ya existía apagada, se enciende
  const t = escrito(), a = PON.a, igual = (x) => norm(x) === norm(t), ya = yaEsta(t);
  if (ya) return malMas(`${ya} ya está encendido.`);
  if (t && !PON.xs.some(([b, x]) => b === a && igual(x))) PON.xs.push([a, ATRIBUTOS[a][1].find(igual) || t]);
  pintarOpciones(); $('#mas').focus(); return true;
}
function abrirPestana(a) { if (sumar()) { PON.a = a; pintarOpciones(); $('#mas').focus(); } }      // lo escrito no se pierde al cambiar
function agregarOpciones() {
  if (!sumar()) return;
  PON.xs.forEach(([a, x]) => { if (!ATRIBUTOS[a][1].includes(x)) ATRIBUTOS[a][1].push(x); eje(a, x, true); });
  pintarFicha(); $('[data-abrir="opciones"]').focus();
}

// ---------- Eventos ----------
document.addEventListener('click', (e) => {
  const b = e.target.closest('button, [role="button"]'), f = e.target.closest('.fila');
  if (f && !e.target.closest('.tog')) { if (f.dataset.p) { SEL = f.dataset.p; pintarLista(); } else if (f.dataset.gar) abrir('garantia', f.dataset.gar); }
  if (!b) return;
  const d = b.dataset;
  if (b.getAttribute('role') === 'radio') { $$('button', b.parentElement).forEach((x) => x.setAttribute('aria-checked', String(x === b))); verPorcentaje(); }
  if (d.abrir) abrir(d.abrir, d.arg);
  else if (d.op) abrirPestana(d.op);
  else if ('suma' in d) { if (!escrito()) malMas('Escribe el nombre.'); else sumar(); }
  else if (d.quita) { PON.xs.splice(Number(d.quita), 1); pintarOpciones($('#mas').value); $('#mas').focus(); }
  else if (d.recupera) { const i = ELIMINADOS.findIndex((p) => p.id === d.recupera), [p] = ELIMINADOS.splice(i, 1); delete p.eliminado; PRODUCTOS.push(p); SEL = p.id; pintarLista(); $(`[data-p="${p.id}"]`)?.focus(); }
  else if (d.ficha) location.search = `?vista=editar&producto=${d.ficha}`;
  else if (d.pag) { pag += Number(d.pag); if (cfg.pane === 'lista') pintarLista(); else pintarPrecios(); }
  else if (b.id === 'limpiar') { $('#q').value = ''; $('#f-cat').value = ''; $('#f-mar').value = ''; pintarLista(); $('#q').focus(); }
  else if (d.hoja) { D.cat = d.hoja; D.serie = SIN_SERIE[d.hoja] || 'no'; mover(1); $('[data-f="n"]').focus(); }
  else if (d.paso) mover(Number(d.paso));
  else if (d.parte) { PARTE = d.parte; pintarFicha(); $(`[data-parte="${PARTE}"]`).focus(); }
  else if (d.serie || d.imp) { if (d.serie) D.serie = d.serie; else D.imp = d.imp; pintarAviso(); }
  else if (d.para) cuales(d.para);
  else if (d.foto) { D.fotos += Number(d.foto); pintarFicha(); }
  else if (b.id === 'descartar' || b.id === 'recargar') { D = structuredClone(ORIG); PROPIA = ORIG_G && { ...ORIG_G }; FUERA.clear(); TOMA = primeros(); VER = 0; cfg.conflicto = false; INTENTO = false; VISTOS.clear(); G_MAL = {}; pintarFicha(); }
  else if (b.id === 'guardar') guardar();
  else if (b.id === 'p-guardar') guardarPrecios();
  else if (d.cat) { CSEL = d.cat; PIDE = new Set(CAT[CSEL].at); pintarCategorias(); }
  else if (b.id === 'c-guardar') { CAT[CSEL].at = [...PIDE]; b.disabled = true; }
});
document.addEventListener('input', (e) => {
  const t = e.target, d = t.dataset;
  if (t.closest('#c-det')) $('#c-guardar').disabled = false;
  if (t.id.startsWith('pc')) verPorcentaje();
  if (d.f) { D[d.f] = t.value; pintarAviso(); }
  else if (d.v) {
    const [i, k] = d.v.split('.'), v = D.v[i], antes = v[k]; v[k] = LISTAS[k] ? aCentimos(t.value) : t.value.trim();
    if (cfg.nuevo && k === 'pub' && v.web === antes) { v.web = v.pub; $(`[data-v="${i}.web"]`).value = cifra(v.web || 0); }     // la web empieza con el mismo precio
    pintarAviso();
  } else if (d.pre) { const [i, k] = d.pre.split('.'); TODAS[i].v[k] = aCentimos(t.value); (TODAS[i].escrito ??= {})[k] = t.value; avisoPrecios(); }
  else if (d.g && t.type === 'text') { const v = t.value.trim(); if (/^\d+$/.test(v) && v <= MESES_MAX[d.g]) { PROPIA[d.g] = Number(v); delete G_MAL[d.g]; } else G_MAL[d.g] = t.value; pintarAviso(); }
  if (d.f || d.v || d.pre || d.g) t.dataset.tocado = '1';
});
// Al dejar un campo mal lleno, sale en rojo con su frase
document.addEventListener('focusout', (e) => {
  const d = e.target.dataset; if (!d.tocado) return;
  if (d.pre) trasToque(() => { VISTOS_P.add(d.pre); avisoPrecios(); });
  else { const s = e.target.closest('label, span:not(.sel)')?.querySelector('[data-e]'); if (s) trasToque(() => { VISTOS.add(s.dataset.e); pintarAviso(); }); }
});
document.addEventListener('change', (e) => {
  const t = e.target, d = t.dataset;
  if (d.activo) { const p = PRODUCTOS.find((x) => x.id === d.activo); if (t.checked) { p.activo = true; repintar(); } else { t.checked = true; abrir('desactivar', d.activo); } }
  else if ('gana' in d) { GANA = t.checked; if (cfg.pane === 'editar') pintarFicha(); else pintarPrecios(); $('[data-gana]').focus(); }
  else if (d.eje) { eje(d.eje, d.val, t.checked); pintarFicha(); $(`[data-eje="${d.eje}"][data-val="${CSS.escape(d.val)}"]`)?.focus(); }
  else if (d.atr) { if (t.checked) PIDE.add(d.atr); else PIDE.delete(d.atr); $$('[data-atr]').forEach((x) => { x.disabled = PIDE.size > 2 && !x.checked; }); }
  else if (d.va) { D.v[d.va].activa = t.checked; pintarAviso(); }
  else if ('hereda' in d) { heredar(t.checked); pintarFicha(); }
  else if (d.g === 'alarga') { PROPIA.alarga = t.checked; pintarAviso(); }
  else if (d.alarga) { t.checked = !t.checked; abrir('garantia', d.alarga, !t.checked); }
  else if (d.marca) { MARCAS[d.marca].activa = t.checked; pintarMarcas(); }
  else if (t.id === 'ver') { VER = Number(t.value); pintarAviso(); }
});
const heredar = (si) => { G_MAL = {}; const { tienda, fab, alarga } = garantiaGeneral(D); PROPIA = si ? null : { tipo: 'Producto', de: D.id, tienda, fab, alarga }; };
document.addEventListener('keydown', (e) => { if (e.target.id === 'mas' && e.key === 'Enter') { e.preventDefault(); ($('#op') && escrito() ? $('[data-suma]') : $('#dlg [data-ok]')).click(); } else if (e.target.dataset.op && /^Arrow(Left|Right)$/.test(e.key)) { const at = CAT[D.cat].at, a = at[(at.indexOf(PON.a) + (e.key === 'ArrowRight' ? 1 : at.length - 1)) % at.length]; abrirPestana(a); $(`[data-op="${PON.a}"]`).focus(); } else if (e.key === 'Escape' && !$('#dlg').hidden) $('#dlg [data-cerrar]').click(); else if (e.key === 'Enter' && e.target.matches('.fila, [data-parte]')) { const s = e.target.dataset.p; e.target.click(); if (s) $(`[data-p="${s}"]`).focus(); } });

// ---------- Inicio ----------
const LISTO = `<span class="bola bola--suave">${linea(ICONOS.listo)}</span>`;
const INICIO = {
  lista: () => {
    $('#f-cat').innerHTML = opciones(TODAS_CAT, cfg.cat || ''); $('#f-ina').checked = !!cfg.inactivos; $('#f-mar').innerHTML = opciones(TODAS_MAR, '');
    $('#q').value = cfg.q || ''; $('#l-vacio').hidden = !cfg.vacia; $('#l-filtros').hidden = !!cfg.vacia;
    ['#q', '#f-cat', '#f-mar', '#f-ina'].forEach((s) => $(s).addEventListener('input', () => { pag = 0; pintarLista(); }));
    pintarLista();
  },
  editar: () => {
    if (cfg.ejemplo) { Object.assign(D, { n: 'Samsung Galaxy A56 5G', marca: 'Samsung' }); if (PARTE !== 'datos') { eje('alm', '128 GB', true); eje('alm', '256 GB', true); eje('color', 'Negro', true); D.v[0].ean = '2001000871018'.slice(0, 12) + digitoEan('200100087101'); } if (PARTE === 'precios' || PARTE === 'fotos') [[169900, 36000], [189900, 40200]].forEach(([p, m], i) => Object.assign(D.v[i], { pub: p, web: p, may: m })); if (PARTE === 'fotos') D.fotos = 2; }
    if (cfg.mas) eje(...cfg.mas, true);
    if (cfg.mal) { D.v[1].ean = PRODUCTOS[1].v[0].ean; D.v[2].ean = `${D.v[2].ean.slice(0, 12)}${(Number(D.v[2].ean[12]) + 1) % 10}`; D.v[3].sku = 'IP15-256-NG'; }
    if (cfg.sube) D.v[0].pub = D.v[1].pub = cfg.sube;
    if (cfg.propia) { heredar(false); PROPIA.tienda = 18; }
    if (cfg.conflicto) D.n = 'iPhone 15 (caja sellada)';
    pintarFicha();
  },
  listo: () => { const si = puede('precios'); $('#listo').innerHTML = `${LISTO}<h2>Samsung Galaxy A56 5G ya está en el catálogo</h2><p>${si ? 'Ya se puede vender en todas las tiendas.' : 'Se podrá vender cuando el Administrador ponga el precio.'}</p><div><button class="btn btn--pri" type="button" data-ir="nuevo">Crear otro</button><button class="btn btn--sec" type="button" data-ir="lista">Ver productos</button></div>`; },
  precios: () => {
    $('#p-cat').innerHTML = opciones(TODAS_CAT, ''); $('#p-mar').innerHTML = opciones(TODAS_MAR, ''); $('#p-gana').innerHTML = togGana();
    ['#p-cat', '#p-mar'].forEach((s) => $(s).addEventListener('input', () => { pag = 0; pintarPrecios(); }));
    if (cfg.aplica) { const [k, pct, c, m] = cfg.aplica; aplicar({ k, pct, c, m, entero: true }); } else pintarPrecios();
  },
  categorias: pintarCategorias, marcas: pintarMarcas, garantias: pintarGarantias,
  importar: () => { $('#imp').innerHTML = IMPORTAR[cfg.paso](); },
};
INICIO[cfg.pane]();
if (cfg.dlg) abrir(cfg.dlg, cfg.arg);
if (cfg.pon) { PON = { a: cfg.pon[0], xs: cfg.pon[1] }; pintarOpciones(cfg.pon[2]); $('#mas').focus(); }
