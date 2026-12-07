// Comportamiento de web-catalogo.html. Usa admin.js (utilidades) y catalogo-datos.js (datos y cálculos).
const VISTAS = {
  'lista': { pane: 'lista', titulo: 'Productos' },
  'lista-sin-resultados': { pane: 'lista', q: 'galaxy s30', titulo: 'Sin resultados' },
  'lista-vacia': { pane: 'lista', vacia: true, titulo: 'Catálogo vacío' },
  'lista-consulta': { pane: 'lista', consulta: true, titulo: 'Solo consulta' },
  'desactivar': { pane: 'lista', dlg: 'desactivar', titulo: 'Desactivar un producto' },
  'nuevo': { pane: 'editar', nuevo: true, parte: 'datos', titulo: 'Crear producto' },
  'editar': { pane: 'editar', id: 'ip15', parte: 'datos', titulo: 'Producto, datos' },
  'editar-variantes': { pane: 'editar', id: 'ip15', parte: 'variantes', mas: ['color', 'Rosado'], titulo: 'Producto, variantes' },
  'editar-errores': { pane: 'editar', id: 'ip15', parte: 'variantes', mal: true, titulo: 'Códigos con error' },
  'editar-precios': { pane: 'editar', id: 'ip15', parte: 'precios', sube: 349900, titulo: 'Producto, precios' },
  'editar-garantia': { pane: 'editar', id: 'ip15', parte: 'garantia', titulo: 'Producto, garantía' },
  'editar-fotos': { pane: 'editar', id: 'ip15', parte: 'fotos', titulo: 'Producto, fotos' },
  'editar-conflicto': { pane: 'editar', id: 'ip15', parte: 'datos', conflicto: true, titulo: 'Otra persona lo cambió' },
  'eliminar': { pane: 'editar', id: 's24', parte: 'datos', dlg: 'eliminar', titulo: 'Eliminar un producto sin uso' },
  'precios': { pane: 'precios', titulo: 'Precios' },
  'precios-cambio': { pane: 'precios', dlg: 'cambio', titulo: 'Tipo de cambio' },
  'precios-sin-cambio': { pane: 'precios', sinCambio: true, titulo: 'Falta el tipo de cambio' },
  'precios-lista': { pane: 'precios', dlg: 'lista', arg: 'may', titulo: 'Ajustar una lista' },
  'categorias': { pane: 'categorias', titulo: 'Categorías' },
  'categoria-nueva': { pane: 'categorias', dlg: 'categoria', titulo: 'Crear categoría' },
  'marcas': { pane: 'marcas', titulo: 'Marcas' },
  'garantias': { pane: 'garantias', titulo: 'Garantías' },
  'garantia-editar': { pane: 'garantias', dlg: 'garantia', arg: 'g2', titulo: 'Cambiar una garantía' },
  'importar': { pane: 'importar', paso: 1, titulo: 'Importar, elegir archivo' },
  'importar-revision': { pane: 'importar', paso: 2, titulo: 'Importar, revisar' },
  'importar-listo': { pane: 'importar', paso: 3, titulo: 'Importar, listo' },
};
const cfg = abrirVista(VISTAS, 'lista');
const pedido = new URLSearchParams(location.search).get('producto');      // desde la lista: ?vista=editar&producto=<id>
if (cfg.pane === 'editar' && PRODUCTOS.some((p) => p.id === pedido)) cfg.id = pedido;

// Perfil: Jorge Ramos (Comprador) lleva el catálogo; en «Solo consulta», Ana Torres lo ve sin editar
const YO = USUARIOS.find((x) => x.u === (cfg.consulta ? 'atorres' : 'jramos')), PUEDE = !cfg.consulta;
const PS = new Set([...permsDe(YO), ...(PUEDE ? todas(MOD.catalogo) : ['ver']).map((a) => `catalogo.${a}`)]);
$('#riel').innerHTML = riel(YO, PUEDE ? 'Comprador' : 'Supervisora', 'catalogo', PS);
if (!PUEDE) $$('[data-editar]').forEach((b) => b.remove());
const TABS = [['lista', 'Productos'], ['precios', 'Precios'], ['categorias', 'Categorías'], ['marcas', 'Marcas'], ['garantias', 'Garantías']].slice(0, PUEDE ? 5 : 1);
$$('.tabs').forEach((t) => t.insertAdjacentHTML('afterbegin', TABS.map(([v, n]) => `<a href="?vista=${v}"${v === cfg.pane ? ' aria-current="page"' : ''}>${n}</a>`).join('')));

// ---------- Piezas ----------
const opciones = (xs, v) => xs.map(([k, t]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(t)}</option>`).join('');
const CATS = CATEGORIAS.map((c) => [c.id, c.n]), MARS = MARCAS.map((m) => [m.n, m.n]);
const campo = (t, html, e = '') => `<label class="campo"><span class="campo__label">${t}</span>${html}${e ? `<span class="error" data-e="${e}"></span>` : ''}</label>`;
const elegir = (t, ops, v, dato) => `<div class="campo"><span class="campo__label">${t}</span><div class="niveles" role="radiogroup" aria-label="${t}">${Object.entries(ops).map(([k, n]) => `<button type="button" role="radio" data-${dato}="${k}" aria-checked="${k === v}">${n}</button>`).join('')}</div></div>`;
const desde = (p) => { const xs = p.v.filter((v) => v.activa).map((v) => v.pub || 0), m = Math.min(...xs); return { m, varios: xs.some((x) => x !== m) }; };
const etiqueta = (p, v, g) => { const [e, d] = cifra(v.pub || 0).split('.'); return `<div class="etq" data-etiqueta><div class="etq__n">${esc(nombreV(p, v)) || 'Producto nuevo'}</div><div class="etq__p"><small>S/</small>${e}.${d}</div><div class="etq__g">${g.tienda ? `${meses(g.tienda)} de garantía` : 'Sin garantía de tienda'}</div>
  ${eanValido(v.ean) ? barras(v.ean) : '<div class="etq__falta">Falta el código de barras</div>'}<div class="etq__c"><span>${esc(v.sku)}</span><span>${eanValido(v.ean) ? v.ean : ''}</span></div></div>`; };

// ---------- Lista ----------
let SEL = 'ip15', pag = 0;
const halla = (p, q) => { const ts = norm(q).split(/\s+/).filter(Boolean), ok = (t) => ts.every((x) => norm(t).includes(x)); const base = `${p.n} ${p.marca} ${CAT[p.cat].n}`; return { p, v: q && !ok(base) ? p.v.find((v) => ok(`${base} ${v.k} ${v.sku} ${v.ean}`)) : null, si: !q || ok(base) || p.v.some((v) => ok(`${base} ${v.k} ${v.sku} ${v.ean}`)) }; };
function pintarLista() {
  const c = $('#f-cat').value, m = $('#f-mar').value, ina = $('#f-ina').checked;
  const xs = PRODUCTOS.map((p) => halla(p, $('#q').value)).filter(({ p, si }) => si && (ina || p.activo) && (!c || p.cat === c || CAT[p.cat].padre === c) && (!m || p.marca === m));
  const { filas, pie } = pagina(xs, pag, 10);
  if (filas.length && !filas.some(({ p }) => p.id === SEL)) SEL = filas[0].p.id;
  $('#filas').innerHTML = filas.map(({ p, v }) => { const d = desde(p); return `<div class="table__row fila${p.id === SEL ? ' table__row--sel' : ''}${p.activo ? '' : ' fila--off'}" data-p="${p.id}" tabindex="0"><div><div class="cell-main">${esc(p.n)}</div><span class="sub">${v ? `${v.k ? `${v.k}, ` : ''}${v.sku}` : p.v.length > 1 ? `${p.marca}, ${p.v.length} variantes` : `${p.marca}, ${p.v[0].sku}`}</span></div><div class="cell">${CAT[p.cat].n}</div><div class="num-r">${cifra(v ? v.pub : d.m)}${d.varios && !v ? '<span class="sub">o más</span>' : ''}</div>
    ${PUEDE ? `<input class="tog" type="checkbox" role="switch" data-activo="${p.id}" aria-label="${esc(p.n)} activo"${p.activo ? ' checked' : ''}>` : `<span class="cell">${p.activo ? 'Sí' : 'No'}</span>`}</div>`; }).join('') || '<div class="nada" style="border:0"><h2>Ningún producto coincide</h2><button class="btn btn--sec" type="button" id="limpiar">Ver todos</button></div>';
  $('#pie').innerHTML = cfg.vacia ? '0 productos' : `${plural(xs.length, 'producto', 'productos')}${pie}`;
  const p = PRODUCTOS.find((y) => y.id === SEL), g = garantiaDe(p), hallado = xs.find((x) => x.p === p), v = (hallado && hallado.v) || p.v[0];
  $('#ficha').hidden = !filas.length;
  $('#ficha').innerHTML = `${etiqueta(p, v, g)}<dl class="kv"><div><dt>Control</dt><dd>${SERIE[p.serie]}</dd></div><div><dt>Fabricante</dt><dd>${meses(g.fab)}</dd></div><div><dt>Impuesto</dt><dd>${IMPUESTO[p.imp]}</dd></div></dl>
    ${p.v.length > 1 ? `<div><h3>Variantes</h3><dl class="kv" style="margin-top:6px">${p.v.map((x) => `<div><dt>${x.k}</dt><dd>${soles(x.pub)}</dd></div>`).join('')}</dl></div>` : ''}${PUEDE ? `<div class="side__acts"><button class="btn btn--pri" type="button" data-ficha="${p.id}">Editar producto</button></div>` : ''}`;
}

// ---------- Ficha del producto ----------
const vacio = () => ({ id: 'nuevo', n: '', marca: 'Xiaomi', cat: 'cel', serie: 'imei2', imp: 'gravado', activo: true, stock: 0, fotos: 0, ejes: {}, v: [{ k: '', sku: '', ean: '', pub: 0, may: 0, web: 0, activa: true }] });
const ORIG = cfg.nuevo ? vacio() : PRODUCTOS.find((p) => p.id === (cfg.id || 'ip15'));
let D = structuredClone(ORIG), PARTE = cfg.parte || 'datos', VER = 0, PROPIA = null;       // PROPIA = garantía solo de este producto
const ORIG_G = cfg.nuevo ? null : busca('Producto', ORIG.id) || null;
if (ORIG_G) PROPIA = { ...ORIG_G };
const garantiaD = () => PROPIA || garantiaGeneral(D);
const distintos = (a, b) => Object.keys(b).filter((k) => JSON.stringify(a?.[k]) !== JSON.stringify(b[k])).length;
const cambios = () => distintos({ ...ORIG, v: 0, ejes: 0 }, { ...D, v: 0, ejes: 0 }) + D.v.reduce((s, v) => { const o = ORIG.v.find((x) => x.k === v.k); return s + (o ? distintos(o, v) : 1); }, 0) + (JSON.stringify(PROPIA) === JSON.stringify(ORIG_G) ? 0 : 1);

function errores() {                                       // una frase por campo; el servidor revisa lo mismo (RNF-29)
  const e = {}, otros = PRODUCTOS.filter((p) => p.id !== D.id).flatMap((p) => p.v.map((v) => ({ ...v, n: nombreV(p, v) })));
  if (!D.n.trim()) e.n = 'Escribe el nombre.';
  D.v.forEach((v, i) => {
    const mismo = (k) => otros.find((o) => o[k] === v[k]) || D.v.map((o, j) => ({ ...o, n: nombreV(D, o), j })).find((o) => o.j < i && o[k] && o[k] === v[k]);
    if (!v.sku) e[`sku${i}`] = 'Falta el código.'; else if (mismo('sku')) e[`sku${i}`] = `Ya es de ${mismo('sku').n}.`;
    if (v.ean && !eanValido(v.ean)) e[`ean${i}`] = 'Revisa los números.'; else if (v.ean && mismo('ean')) e[`ean${i}`] = `Ya es de ${mismo('ean').n}.`;
    ['pub', 'may', 'web'].forEach((l) => { if (v[l] === null) e[`${l}${i}`] = 'Solo números.'; });
    if (v.pub === 0) e[`pub${i}`] = 'Falta el precio.';
  });
  return e;
}
const PARTES = {
  datos: ['Datos', () => CAT[D.cat].n, /^n$/],
  variantes: ['Variantes', () => D.v.length > 1 ? `${D.v.filter((v) => v.activa).length} activas` : 'Una sola', /^(sku|ean)/],
  precios: ['Precios', () => { const d = desde(D); return `${soles(d.m)}${d.varios ? ' o más' : ''}`; }, /^(pub|may|web)/],
  garantia: ['Garantía', () => `${meses(garantiaD().tienda)} de tienda`, /^$/],
  fotos: ['Fotos', () => D.fotos ? plural(D.fotos, 'foto', 'fotos') : 'Ninguna', /^$/],
};
const DIBUJO = '<svg viewBox="0 0 60 110" fill="none" stroke="#1E4D3B" stroke-width="2.5" aria-hidden="true">';
const FOTO = [`${DIBUJO}<rect x="4" y="4" width="52" height="102" rx="9"/><rect x="10" y="10" width="22" height="22" rx="6"/><circle cx="17" cy="17" r="3.5"/><circle cx="25" cy="25" r="3.5"/></svg>`, `${DIBUJO}<rect x="4" y="4" width="52" height="102" rx="9"/><path d="M23 12h14M22 98h16"/></svg>`, `${DIBUJO}<rect x="24" y="4" width="12" height="102" rx="4"/><path d="M24 30h-3v14h3"/></svg>`];
const CUERPO = {
  datos: () => `${campo('Nombre', `<input type="text" data-f="n" value="${esc(D.n)}" maxlength="120">`, 'n')}<div class="dos">${campo('Marca', `<span class="sel"><select data-f="marca">${opciones(MARS, D.marca)}</select></span>`)}${campo('Categoría', `<span class="sel"><select data-f="cat">${opciones(CATS, D.cat)}</select></span>`)}</div>
    ${elegir('Cómo se controla cada unidad', SERIE, D.serie, 'serie')}${elegir('Impuesto', IMPUESTO, D.imp, 'imp')}`,
  variantes: () => `${CAT[D.cat].at.slice(0, 2).map((a) => `<div><h3>${ATRIBUTOS[a][0]}</h3><div class="valores">${ATRIBUTOS[a][1].map((x) => tog(x, (D.ejes[a] || []).includes(x), `data-eje="${a}" data-val="${esc(x)}"`)).join('')}</div></div>`).join('')}
    <div class="grid grid--var"><div class="grid__h"><span>Variante</span><span>Código</span><span>Código de barras</span><span>Activa</span></div>${D.v.map((v, i) => `<div class="${!cfg.nuevo && !ORIG.v.some((o) => o.k === v.k) ? 'nueva' : ''}" data-var><b>${v.k || 'Única'}</b><span><input class="in" type="text" data-v="${i}.sku" value="${esc(v.sku)}" aria-label="Código de ${v.k || 'el producto'}"><span class="error" data-e="sku${i}"></span></span><span><input class="in" type="text" inputmode="numeric" data-v="${i}.ean" value="${v.ean}" placeholder="Escanea la caja" aria-label="Código de barras de ${v.k || 'el producto'}"><span class="error" data-e="ean${i}"></span></span><input class="tog" type="checkbox" role="switch" data-va="${i}" aria-label="${v.k || 'Variante'} activa"${v.activa ? ' checked' : ''}></div>`).join('')}</div>`,
  precios: () => `<div class="grid grid--pre"><div class="grid__h"><span>Variante</span>${Object.values(LISTAS).map((l) => `<span class="num-in">${l.n}, ${l.mon === 'USD' ? 'US$' : 'S/'}</span>`).join('')}</div>${D.v.map((v, i) => `<div><b>${v.k || 'Única'}</b>${Object.entries(LISTAS).map(([k, l]) => `<span><input class="in num-in" type="text" inputmode="decimal" data-v="${i}.${k}" value="${cifra(v[k] || 0)}" aria-label="${l.n}, ${v.k || 'producto'}"><span class="eq" data-eq="${i}.${k}"></span><span class="error" data-e="${k}${i}"></span></span>`).join('')}</div>`).join('')}</div>${D.id === 'ip15' ? `<div><h3>Cambios anteriores</h3>${historial(PRECIOS_ANTES)}</div>` : ''}`,
  garantia: () => { const g = garantiaGeneral(D); return `${tog(`Usar la garantía de ${nombreG(g)}`, !PROPIA, 'data-hereda', `${meses(g.tienda)} de tienda y ${g.fab ? `${g.fab} del fabricante` : 'ninguno del fabricante'}`)}${PROPIA ? `<div class="dos">${campo('Meses de tienda', `<input type="text" inputmode="numeric" data-g="tienda" value="${PROPIA.tienda}">`)}${campo('Meses del fabricante', `<input type="text" inputmode="numeric" data-g="fab" value="${PROPIA.fab}">`)}</div>${tog('Se alarga si se repara', PROPIA.alarga, 'data-g="alarga"')}` : ''}<p class="campo__ayuda">El cambio vale solo para ventas nuevas.</p>`; },
  fotos: () => `<div class="fotos">${Array.from({ length: D.fotos }, (_, i) => `<div class="foto">${FOTO[i % 3]}${i ? '<button class="link" type="button" data-foto="-1">Quitar</button>' : 'Principal'}</div>`).join('')}<button class="foto" type="button" data-foto="1">Agregar foto</button></div>`,
};
function pintarAviso() {                                   // lo que cambia al escribir, sin tocar el campo activo
  const e = errores(), n = cambios(), tocado = n > 0;
  $$('#det [data-e]').forEach((s) => { const t = cfg.nuevo && !tocado ? '' : e[s.dataset.e] || ''; s.textContent = t; const i = s.parentElement.querySelector('input'); if (i) i.setAttribute('aria-invalid', String(!!t)); });
  $$('#det [data-eq]').forEach((s) => { const [i, k] = s.dataset.eq.split('.'), l = LISTAS[k]; s.textContent = l.mon === 'USD' || !l.igv ? soles(enSoles(D.v[i][k] || 0, l, D.imp)) : ''; });
  $$('#det [data-v]').forEach((i) => { const [j, k] = i.dataset.v.split('.'), o = ORIG.v.find((x) => x.k === D.v[j].k); i.classList.toggle('in--cambio', !!LISTAS[k] && !!o && o[k] !== D.v[j][k]); });
  $('#partes').innerHTML = Object.entries(PARTES).map(([k, [t, r, mal]]) => { const falla = tocado && Object.keys(e).some((x) => mal.test(x)); return `<a role="button" tabindex="0" data-parte="${k}" class="${falla ? 'mal' : ''}"${k === PARTE ? ' aria-current="true"' : ''}>${t}<span>${falla ? 'Por corregir' : r()}</span></a>`; }).join('');
  $('#lado').innerHTML = `${etiqueta(D, D.v[VER] || D.v[0], garantiaD())}${D.v.length > 1 ? `<label class="sel"><span class="sr">Variante de la etiqueta</span><select id="ver">${D.v.map((v, i) => `<option value="${i}"${i === VER ? ' selected' : ''}>${v.k}</option>`).join('')}</select></label>` : ''}`;
  $('#cambios').textContent = n ? `${plural(n, 'cambio', 'cambios')} sin guardar` : 'Sin cambios';
  $('#descartar').disabled = !n; $('#guardar').disabled = !n || Object.keys(e).length > 0 || !!cfg.conflicto;
}
function pintarFicha() {
  $('#ed-n').textContent = ORIG.n || 'Producto nuevo'; $('#miga').textContent = ORIG.n || 'Crear';
  $('#ed-act').innerHTML = cfg.nuevo ? '' : `<label class="perm"><input class="tog" type="checkbox" role="switch" data-activo="${ORIG.id}"${ORIG.activo ? ' checked' : ''}><span>${ORIG.activo ? 'Activo' : 'Inactivo'}</span></label>`;
  $('#ed-acc').innerHTML = !cfg.nuevo && !ORIG.stock && !ORIG.activo ? '<button class="btn btn--sec btn--sm" type="button" data-abrir="eliminar">Eliminar</button>' : '';
  $('#avisos').innerHTML = cfg.conflicto ? '<div class="banner banner--falla" role="alert"><p>Raúl Benavides cambió este producto a las 10:18.</p><button class="btn btn--sec btn--sm" type="button" id="recargar">Cargar su versión</button></div>' : '';
  $('#det').innerHTML = `<h2>${PARTES[PARTE][0]}</h2>${CUERPO[PARTE]()}`;
  pintarAviso();
}
const FUERA = new Set(), COLOR = { negro: 'NG', azul: 'AZ', rosado: 'RS', verde: 'VD' };
function eje(a, val, on) {                                 // combina los valores encendidos; lo que ya existía conserva sus códigos
  const xs = new Set(D.ejes[a] || []); if (on) xs.add(val); else xs.delete(val);
  D.ejes[a] = ATRIBUTOS[a][1].filter((x) => xs.has(x));
  const at = CAT[D.cat].at.filter((x) => (D.ejes[x] || []).length);
  const ks = at.reduce((ac, x) => ac.flatMap((p) => D.ejes[x].map((y) => `${p} ${x === 'color' ? y.toLowerCase() : y}`.trim())), ['']);
  const antes = D.v, base = ORIG.v[0], raiz = (base.sku || 'COD').split('-')[0];
  D.v = ks.map((k) => (!FUERA.has(k) && antes.find((v) => v.k === k)) || structuredClone(ORIG.v.find((v) => v.k === k)) || (() => { const par = antes.find((v) => v.k && k.startsWith(v.k.split(' ').slice(0, 2).join(' '))) || antes[0]; return { k, sku: [raiz, ...k.replace(' GB', '').split(' ').filter(Boolean).map((x) => COLOR[x] || x.slice(0, 3).toUpperCase())].join('-'), ean: '', pub: par.pub, may: par.may, web: par.web, activa: true }; })());
  FUERA.clear(); ORIG.v.forEach((o) => { if (!D.v.some((v) => v.k === o.k)) { FUERA.add(o.k); D.v.push({ ...o, activa: false }); } });      // lo ya usado se apaga, no se borra (RN-27)
  VER = 0;
}

// ---------- Precios ----------
const TODAS = PRODUCTOS.filter((p) => p.activo).flatMap((p) => p.v.map((v) => ({ p, v, o: { ...v } })));
function pintarPrecios() {
  $('#cambio').innerHTML = cfg.sinCambio ? '' : `<span>Hoy</span><b>US$ 1 = S/ ${cambioTxt(CAMBIO)}</b><button class="btn btn--sec btn--sm" type="button" data-abrir="cambio">Cambiar</button>`;
  $('#p-avisos').innerHTML = cfg.sinCambio ? '<div class="banner banner--ate" role="alert"><p>Falta el tipo de cambio de hoy para vender en dólares.</p><button class="btn btn--sec btn--sm" type="button" data-abrir="cambio">Registrar</button></div>' : '';
  $('#p-avisos').hidden = !cfg.sinCambio;
  $('#p-cab').innerHTML = `<span>Producto</span>${Object.entries(LISTAS).map(([k, l]) => `<span class="lis">${l.n}<button class="link" type="button" data-abrir="lista" data-arg="${k}">${l.mon === 'USD' ? 'Dólares' : 'Soles'}, ${l.igv ? 'con' : 'sin'} IGV</button></span>`).join('')}`;
  const { filas, pie } = pagina(TODAS, pag, cfg.sinCambio ? 7 : 8);
  $('#p-filas').innerHTML = filas.map(({ p, v }, j) => `<div class="table__row"><div><div class="cell-main">${esc(nombreV(p, v))}</div><span class="sub">${v.sku}</span></div>${Object.keys(LISTAS).map((k) => `<span><input class="in num-in" type="text" inputmode="decimal" data-pre="${TODAS.indexOf(filas[j])}.${k}" value="${cifra(v[k] || 0)}" aria-label="${LISTAS[k].n}, ${esc(nombreV(p, v))}"><span class="eq"></span></span>`).join('')}</div>`).join('');
  $('#p-pag').innerHTML = pie; avisoPrecios();
}
function avisoPrecios() {
  let mal = false;
  $$('[data-pre]').forEach((i) => {
    const [j, k] = i.dataset.pre.split('.'), { p, v, o } = TODAS[j], l = LISTAS[k];
    i.classList.toggle('in--cambio', v[k] !== o[k]); i.setAttribute('aria-invalid', String(!v[k])); mal = mal || !v[k];
    i.nextElementSibling.textContent = !v[k] ? 'Escribe un precio' : l.mon === 'PEN' && l.igv ? '' : l.mon === 'USD' && cfg.sinCambio ? 'Falta el tipo de cambio' : `${soles(enSoles(v[k], l, p.imp))} con IGV`;
  });
  const n = TODAS.reduce((s, { v, o }) => s + Object.keys(LISTAS).filter((k) => v[k] !== o[k]).length, 0);
  $('#p-cambios').textContent = n ? `${plural(n, 'precio cambiado', 'precios cambiados')}, sin guardar` : `${TODAS.length} variantes de ${new Set(TODAS.map((t) => t.p)).size} productos`;
  $('#p-guardar').disabled = !n || mal;
}

// ---------- Categorías, marcas y garantías ----------
let CSEL = 'cel';
const cuantos = (c) => PRODUCTOS.filter((p) => p.cat === c.id || CAT[p.cat].padre === c.id).length;
function pintarCategorias() {
  $('#arbol').innerHTML = CATEGORIAS.map((c) => `<button type="button" data-cat="${c.id}" class="${c.padre ? 'hija' : ''}"${c.id === CSEL ? ' aria-current="true"' : ''}>${c.n}<span>${cuantos(c)}</span></button>`).join('');
  const c = CAT[CSEL], g = busca('Categoría', c.id) || busca('Categoría', c.padre);
  $('#c-det').innerHTML = `<h2>${c.n}</h2><div class="dos">${campo('Nombre', `<input type="text" value="${c.n}">`)}${campo('Está dentro de', `<span class="sel"><select><option value="">Ninguna</option>${opciones(CATS.filter(([k]) => !CAT[k].padre && k !== c.id), c.padre)}</select></span>`)}</div>
    <div><h3>Al crear un producto se pide</h3><div class="togs">${Object.entries(ATRIBUTOS).map(([k, [t]]) => tog(t, c.at.includes(k), `data-atr="${k}"`)).join('')}</div></div><div><h3>Garantía</h3><p style="font-size:17px">${meses(g.tienda)} de tienda y ${g.fab ? `${g.fab} del fabricante` : 'ninguno del fabricante'}${g.de === c.id ? '' : `, como ${nombreG(g)}`}.</p></div><div><button class="btn btn--pri" type="button" id="c-guardar" disabled>Guardar categoría</button></div>`;
}
function pintarMarcas() {
  $('#m-filas').innerHTML = MARCAS.map((m, i) => { const g = busca('Marca', m.n); return `<div class="table__row${m.activa ? '' : ' fila--off'}"><div class="cell-main">${m.n}</div><div class="cell">${g ? meses(g.tienda) : 'La de cada categoría'}</div><div class="num-r">${PRODUCTOS.filter((p) => p.marca === m.n).length}</div><input class="tog" type="checkbox" role="switch" data-marca="${i}" aria-label="${m.n} activa"${m.activa ? ' checked' : ''}></div>`; }).join('');
  $('#m-pie').textContent = plural(MARCAS.length, 'marca', 'marcas');
}
function pintarGarantias() {
  $('#g-filas').innerHTML = GARANTIAS.map((g) => `<div class="table__row fila" data-gar="${g.id}" tabindex="0"><div><div class="cell-main">${esc(nombreG(g))}</div><span class="sub">${g.tipo}</span></div>${reglaTiempo(24, g.tienda, 6)}<div class="cell">${meses(g.tienda)}</div><div class="cell">${meses(g.fab)}</div><input class="tog" type="checkbox" role="switch" data-alarga="${g.id}" aria-label="Se alarga si se repara, ${esc(nombreG(g))}"${g.alarga ? ' checked' : ''}></div>`).join('');
}

// ---------- Importar ----------
const TOTAL = 248, LISTOS = TOTAL - FILAS_MAL.length;
const IMPORTAR = [null,
  () => '<div class="caida"><span>Suelta aquí tu archivo de Excel</span><button class="btn btn--pri" type="button" data-ir="importar-revision">Elegir archivo</button></div><button class="link" type="button">Descargar la plantilla</button>',
  () => `<h2>${LISTOS} listos y ${FILAS_MAL.length} por corregir</h2><div class="rep" aria-hidden="true"><i style="flex:${LISTOS}"></i><i class="mal" style="flex:${FILAS_MAL.length}"></i></div><section class="table t-imp" aria-label="Filas por corregir"><div class="table__row table__row--head"><span>Fila</span><span>Producto</span><span>Problema</span></div>${FILAS_MAL.map(([f, n, p]) => `<div class="table__row" data-mal><div class="cell">${f}</div><div class="cell-main">${n}</div><div class="cell">${p}</div></div>`).join('')}</section>${tog('Actualizar los productos que ya existen', true)}<div><button class="btn btn--pri" type="button" data-ir="importar-listo">Importar ${LISTOS} productos</button><button class="btn btn--sec" type="button" data-ir="importar">Cambiar archivo</button></div>`,
  () => `<h2>Se importaron ${LISTOS} productos</h2><p>Corrige las ${FILAS_MAL.length} filas que faltan y súbelas otra vez.</p><div><button class="btn btn--pri" type="button" data-ir="lista">Ver productos</button><button class="btn btn--sec" type="button">Descargar las ${FILAS_MAL.length} filas</button></div>`];

// ---------- Diálogos ----------
const DLG = {
  desactivar: (id = 'ip15') => { const p = PRODUCTOS.find((x) => x.id === id); return [caja(`Desactivar ${esc(p.n)}`, `<p>${p.stock ? `Quedan ${p.stock} unidades y ya no se podrán vender.` : 'Ya no aparecerá en las ventas.'}</p>${actos('Desactivar producto', 'btn--falla')}`, 'dialog--falla'), () => { p.activo = false; repintar(); }]; },
  eliminar: () => [caja(`Eliminar ${esc(ORIG.n)}`, `<p>Nunca se vendió ni tuvo stock, así que se puede eliminar.</p>${actos('Eliminar producto', 'btn--falla')}`, 'dialog--falla'), () => { location.search = '?vista=lista'; }],
  cambio: () => [caja('Tipo de cambio de hoy', `${campo('Soles por un dólar', `<input type="text" inputmode="decimal" id="tc" value="${cfg.sinCambio ? '' : cambioTxt(CAMBIO)}">`)}<dl class="kv"><div><dt>Ayer</dt><dd>3.738</dd></div><div><dt>20/02</dt><dd>3.745</dd></div></dl>${actos('Guardar tipo de cambio')}`), () => { const t = $('#tc').value; if (/^\d(\.\d{1,3})?$/.test(t)) { CAMBIO = Math.round(t * 1000); cfg.sinCambio = false; pintarPrecios(); } }],
  lista: (k = 'may') => { const l = LISTAS[k]; return [caja(`Lista ${l.n}`, `${elegir('Moneda', { PEN: 'Soles', USD: 'Dólares' }, l.mon, 'mon')}${tog('Los precios incluyen IGV', l.igv, 'id="l-igv"')}<p>Los montos no se convierten: revísalos después de guardar.</p>${actos('Guardar lista')}`), () => { l.mon = $('#dlg [data-mon][aria-checked="true"]').dataset.mon; l.igv = $('#l-igv').checked; pintarPrecios(); }]; },
  categoria: () => [caja('Crear categoría', `${campo('Nombre', '<input type="text" value="Relojes">')}${campo('Está dentro de', `<span class="sel"><select><option>Ninguna</option>${opciones(CATS.filter(([k]) => !CAT[k].padre))}</select></span>`)}${actos('Crear categoría')}`)],
  marca: () => [caja('Crear marca', `${campo('Nombre', '<input type="text">')}${actos('Crear marca')}`)],
  garantia: (id) => { const g = GARANTIAS.find((x) => x.id === id) || { tienda: 12, fab: 12, alarga: true }; return [caja(id ? `Garantía de ${esc(nombreG(g))}` : 'Crear garantía', `${id ? '' : `${elegir('Para', { Producto: 'Producto', Marca: 'Marca', Categoría: 'Categoría' }, 'Marca', 'para')}${campo('Cuál', `<span class="sel"><select id="g-cual"></select></span>`)}`}<div class="dos">${campo('Meses de tienda', `<input type="text" inputmode="numeric" id="g-t" value="${g.tienda}">`)}${campo('Meses del fabricante', `<input type="text" inputmode="numeric" id="g-f" value="${g.fab}">`)}</div>${campo('Marcar por vencer cuando falten (días)', `<input type="text" inputmode="numeric" id="g-d" value="${g.dias || 30}">`)}${tog('Se alarga si se repara', g.alarga, 'id="g-a"')}<p>El cambio vale solo para ventas nuevas.</p>${actos('Guardar garantía')}`), () => { if (id) { Object.assign(g, { tienda: Math.min(Number($('#g-t').value) || 0, 60), fab: Math.min(Number($('#g-f').value) || 0, 60), dias: Math.min(Number($('#g-d').value) || 30, 365), alarga: $('#g-a').checked }); pintarGarantias(); } }]; },
};
const cuales = (tipo) => { if ($('#g-cual')) $('#g-cual').innerHTML = opciones(tipo === 'Marca' ? MARS : tipo === 'Producto' ? PRODUCTOS.map((p) => [p.id, p.n]) : CATS); };
const abrir = (id, arg) => { mostrarDialogo(...DLG[id](arg)); cuales('Marca'); };
const repintar = () => { D.activo = ORIG.activo; if (cfg.pane === 'lista') pintarLista(); if (cfg.pane === 'editar') pintarFicha(); };

// ---------- Eventos ----------
document.addEventListener('click', (e) => {
  const b = e.target.closest('button, [role="button"]'), f = e.target.closest('.fila');
  if (f && !e.target.closest('.tog')) { if (f.dataset.p) { SEL = f.dataset.p; pintarLista(); } else if (f.dataset.gar) abrir('garantia', f.dataset.gar); }
  if (!b) return;
  const d = b.dataset;
  if (b.getAttribute('role') === 'radio') $$('button', b.parentElement).forEach((x) => x.setAttribute('aria-checked', String(x === b)));
  if (d.abrir) abrir(d.abrir, d.arg);
  else if (d.ficha) location.search = `?vista=editar&producto=${d.ficha}`;
  else if (d.pag) { pag += Number(d.pag); if (cfg.pane === 'lista') pintarLista(); else pintarPrecios(); }
  else if (b.id === 'limpiar') { $('#q').value = ''; $('#f-cat').value = ''; $('#f-mar').value = ''; pintarLista(); $('#q').focus(); }
  else if (d.parte) { PARTE = d.parte; pintarFicha(); $(`[data-parte="${PARTE}"]`).focus(); }
  else if (d.serie || d.imp) { if (d.serie) D.serie = d.serie; else D.imp = d.imp; pintarAviso(); }
  else if (d.para) cuales(d.para);
  else if (d.foto) { D.fotos += Number(d.foto); pintarFicha(); }
  else if (b.id === 'descartar' || b.id === 'recargar') { D = structuredClone(ORIG); PROPIA = ORIG_G && { ...ORIG_G }; FUERA.clear(); VER = 0; cfg.conflicto = false; pintarFicha(); }
  else if (b.id === 'guardar') location.search = '?vista=lista';
  else if (b.id === 'p-guardar') { TODAS.forEach((t) => { t.o = { ...t.v }; }); pintarPrecios(); }
  else if (d.cat) { CSEL = d.cat; pintarCategorias(); }
  else if (b.id === 'c-guardar') b.disabled = true;
});
document.addEventListener('input', (e) => {
  const t = e.target, d = t.dataset;
  if (t.closest('#c-det')) $('#c-guardar').disabled = false;
  if (d.f) { D[d.f] = t.value; pintarAviso(); }
  else if (d.v) { const [i, k] = d.v.split('.'); D.v[i][k] = LISTAS[k] ? aCentimos(t.value) : t.value.trim(); pintarAviso(); }
  else if (d.pre) { const [i, k] = d.pre.split('.'); TODAS[i].v[k] = aCentimos(t.value); avisoPrecios(); }
  else if (d.g && t.type === 'text') { PROPIA[d.g] = Math.min(Number(t.value.replace(/\D/g, '')) || 0, 60); pintarAviso(); }
});
document.addEventListener('change', (e) => {
  const t = e.target, d = t.dataset;
  if (d.activo) { const p = PRODUCTOS.find((x) => x.id === d.activo); if (t.checked) { p.activo = true; repintar(); } else { t.checked = true; abrir('desactivar', d.activo); } }
  else if (d.eje) { eje(d.eje, d.val, t.checked); pintarFicha(); $(`[data-eje="${d.eje}"][data-val="${CSS.escape(d.val)}"]`)?.focus(); }
  else if (d.va) { D.v[d.va].activa = t.checked; pintarAviso(); }
  else if ('hereda' in d) { PROPIA = t.checked ? null : { tipo: 'Producto', de: D.id, ...(({ tienda, fab, alarga }) => ({ tienda, fab, alarga }))(garantiaGeneral(D)) }; pintarFicha(); }
  else if (d.g === 'alarga') { PROPIA.alarga = t.checked; pintarAviso(); }
  else if (d.alarga) GARANTIAS.find((g) => g.id === d.alarga).alarga = t.checked;
  else if (d.marca) { MARCAS[d.marca].activa = t.checked; pintarMarcas(); }
  else if (t.id === 'ver') { VER = Number(t.value); pintarAviso(); }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('.fila, [data-parte]')) { const s = e.target.dataset.p; e.target.click(); if (s) $(`[data-p="${s}"]`).focus(); } });

// ---------- Inicio ----------
if (cfg.pane === 'lista') {
  $('#f-cat').innerHTML = `<option value="">Todas las categorías</option>${opciones(CATS)}`; $('#f-mar').innerHTML = `<option value="">Todas las marcas</option>${opciones(MARS)}`;
  $('#q').value = cfg.q || ''; $('#l-vacio').hidden = !cfg.vacia; $('#l-cuerpo').hidden = !!cfg.vacia; $('.tabs__f').hidden = !!cfg.vacia;
  ['#q', '#f-cat', '#f-mar', '#f-ina'].forEach((s) => $(s).addEventListener('input', () => { pag = 0; pintarLista(); }));
  pintarLista();
}
if (cfg.pane === 'editar') {
  if (cfg.mas) eje(...cfg.mas, true);
  if (cfg.mal) { D.v[1].ean = PRODUCTOS[1].v[0].ean; D.v[2].ean = `${D.v[2].ean.slice(0, 12)}${(Number(D.v[2].ean[12]) + 1) % 10}`; D.v[3].sku = 'IP15-256-NG'; }
  if (cfg.sube) { D.v[0].pub = D.v[1].pub = cfg.sube; }
  if (cfg.conflicto) D.n = 'iPhone 15 (caja sellada)';
  pintarFicha();
}
({ precios: pintarPrecios, categorias: pintarCategorias, marcas: pintarMarcas, garantias: pintarGarantias, importar: () => { $('#imp').innerHTML = IMPORTAR[cfg.paso](); } }[cfg.pane] || (() => {}))();
if (cfg.dlg) abrir(cfg.dlg, cfg.arg);
