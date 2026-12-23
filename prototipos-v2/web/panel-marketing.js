// Panel de marketing (CU-22). Usa admin.js, catalogo-datos.js, leads-datos.js, leads-piezas.js, base.js, taller.js y marketing-datos.js.
{
  const VISTAS = {
    'resultados': { titulo: 'Resultados' },
    'siete-dias': { per: '7', titulo: 'Últimos 7 días' },
    'este-mes': { per: 'mes', titulo: 'Este mes' },
    'por-canal': { tab: 'k', titulo: 'Por canal' },
    'por-sucursal': { tab: 't', titulo: 'Por sucursal' },
    'filtrar': { filtro: true, titulo: 'Filtrar' },
    'filtrar-mal': { filtro: true, pon: ['10/03/2027', '01/02/2027'], titulo: 'Filtrar, fechas al revés' },
    'febrero': { de: '2027-02-01', a: '2027-02-28', titulo: 'Todo febrero' },
    'una-sucursal': { t: 'SIS', titulo: 'Solo San Isidro' },
    'detalle': { ver: ['', ''], titulo: 'Detalle de todo' },
    'detalle-campana': { ver: ['c', 'VERANO27'], titulo: 'Detalle de una campaña' },
    'detalle-falta-gasto': { ver: ['c', 'GAMER-MAR27'], titulo: 'Detalle, falta su gasto' },
    'detalle-sin-campana': { ver: ['c', ''], titulo: 'Detalle, sin campaña' },
    'detalle-canal': { tab: 'k', ver: ['k', 'wsp'], titulo: 'Detalle de un canal' },
    'detalle-sucursal': { tab: 't', ver: ['t', 'SIS'], titulo: 'Detalle de una sucursal que demora' },
    'anotar-gasto': { dlg: true, camp: 'GAMER-MAR27', titulo: 'Anotar gasto' },
    'anotar-gasto-falta': { dlg: true, camp: 'GAMER-MAR27', tocar: true, titulo: 'Anotar gasto, faltan montos' },
    'anotar-gasto-repetido': { dlg: true, camp: 'CLASES27', pon: { wsp: '320.00', ig: '190.00', tik: '160.00', de: '05/03/2027', a: '08/03/2027' }, tocar: true, titulo: 'Anotar gasto, fechas ya anotadas' },
    'gasto-anotado': { dlg: true, camp: 'GAMER-MAR27', pon: { tik: '96.00', ig: '54.00' }, tocar: true, titulo: 'Gasto anotado' },
    'corregir-gasto': { dlg: true, camp: 'CLASES27', corrige: 0, titulo: 'Corregir un gasto' },
    'gerente': { yo: 'rbenavides', titulo: 'Solo mirar (gerente)' },
    'sin-personas': { k: 'tik', de: '2027-02-01', a: '2027-02-28', titulo: 'Sin resultados' },
    'vacio': { vacio: true, titulo: 'Sin campañas todavía' },
    'error': { error: true, titulo: 'No cargó' },
    'primera-version': { simple: true, titulo: 'Primera versión (piloto)' },
    'primera-version-sucursal': { simple: true, tab: 't', titulo: 'Primera versión, por sucursal' },
    'primera-version-detalle': { simple: true, ver: ['c', 'VERANO27'], titulo: 'Primera versión, una campaña' },
  };
  const cfg = abrirVista(VISTAS, 'resultados'), SIMPLE = !!cfg.simple;
  const YO = USUARIOS.find((x) => x.u === (cfg.yo || 'cmendoza')), MIS = permsDe(YO), PUEDE = (a) => MIS.has(`marketing.${a}`);

  // Menú: Campañas y Leads solo para quien los ve; Resultados se llama aparte porque el gerente entra únicamente aquí
  $('#riel').innerHTML = riel(YO, PERFIL[YO.asig[0][0]].n, 'marketing', new Set([...menuDe(YO), 'marketing.ver']));
  $('#riel .on').outerHTML = `${PUEDE('ver') ? piezaRiel('campanas', 'Campañas', 'web-campanas.html') + piezaRiel('leads', 'Leads', 'web-leads.html') : ''}${piezaRiel('meta', 'Resultados', 'web-panel-marketing.html', true)}`;

  // ---------- Filtros: valen para la lista y para el detalle ----------
  const HOY_N = dia(HOY_MKT), PERIODOS = [['7', '7 días'], ['30', '30 días'], ['mes', 'Este mes']], ORDEN = ['wsp', 'msg', 'ig', 'tik', 'form'];
  let PER = cfg.de ? 'otro' : cfg.per || '30', OTRAS = cfg.de ? [dia(cfg.de), dia(cfg.a)] : null, TAB = cfg.tab || 'c', VER = cfg.ver || null;    // VER = [c, k, t o '' (todo), id]
  const F = { c: null, k: cfg.k || null, t: cfg.t || null };                 // null = todos; '' en campaña = sin campaña
  const con = (q, id) => q ? { ...F, [q]: id } : F, actual = () => VER ? con(...VER) : F;
  const rango = () => PER === 'otro' ? OTRAS : [PER === 'mes' ? dia('2027-03-01') : HOY_N - Number(PER) + 1, HOY_N], previo = ([a, b]) => [a - (b - a + 1), a - 1];
  const TABS = { c: 'Campañas', k: 'Canales', t: 'Sucursales' };
  const camp = (id) => CAMP_MKT.find((c) => c.id === id);
  const corta = (n) => fechaLarga(isoDe(n)).replace(/ \d{4}$/, ''), delAl = ([a, b]) => a === b ? corta(a) : `${isoDe(a).slice(0, 7) === isoDe(b).slice(0, 7) ? corta(a).split(' ')[0] : corta(a)} al ${corta(b)}`;
  const personas = ([a, b], f = F) => PERSONAS_MKT.filter((x) => x.d >= a && x.d <= b && x.est !== 'DESCARTADO' && ['c', 'k', 't'].every((q) => f[q] === null || x[q] === f[q]));
  const nb = (s) => s.replace(/ /g, '\u00a0'), S = (c) => nb(soles(c)), enteros = (c) => `S/\u00a0${nb(monto(Math.round(c / 100)))}`;
  const compro = (x) => x.paso === 4 && !x.dev, suma = (xs, f) => xs.reduce((a, x) => a + f(x), 0), de100 = (n, t) => t ? Math.round(n / t * 100) : 0;

  // ---------- Gasto. Un costo solo sale si la campaña tiene anotados todos los días que ya pasaron ----------
  const diasDe = (c, [a, b]) => [Math.max(a, dia(c.de)), Math.min(b, dia(c.a), dia(AYER_MKT))];
  const cubre = (id, k, d) => GASTOS.some((g) => g[0] === id && g[1] === k && dia(g[2]) <= d && dia(g[3]) >= d);
  function faltaGasto(c, r, k = null) {                    // [primer día, último día] sin anotar, o null
    const [a, b] = diasDe(c, r); let x = null;
    if (c.id) for (let d = a; d <= b; d += 1) if (Object.keys(c.can).some((q) => (k === null || q === k) && !cubre(c.id, q, d))) x = [x ? x[0] : d, d];
    return x;
  }
  const anotado = (id, k, [a, b]) => suma(GASTOS.filter((g) => g[0] === id && (k === null || g[1] === k)), (g) => {
    const g0 = dia(g[2]), g1 = dia(g[3]), dias = Math.min(b, g1) - Math.max(a, g0) + 1; return dias > 0 ? g[4] * dias / (g1 - g0 + 1) : 0; });
  // Con una sucursal elegida, el gasto se reparte según cuántas personas le escribieron a cada una
  const parteTienda = (id, k, r, t) => { if (!t) return 1; const xs = PERSONAS_MKT.filter((x) => x.c === id && x.k === k && x.t && x.d >= r[0] && x.d <= r[1] && x.est !== 'DESCARTADO'); return xs.length ? xs.filter((x) => x.t === t).length / xs.length : 0; };
  function cuentas(xs, r, f) {                             // f = filtros que valen para esta fila
    const cs = CAMP_MKT.filter((c) => c.id && (f.c === null || c.id === f.c) && xs.some((x) => x.c === c.id)), faltan = cs.filter((c) => faltaGasto(c, r, f.k)), ok = cs.filter((c) => !faltan.includes(c));
    const gasto = suma(ok, (c) => suma(Object.keys(c.can).filter((k) => f.k === null || k === f.k), (k) => anotado(c.id, k, r) * parteTienda(c.id, k, r, f.t)));
    const gente = xs.filter((x) => ok.some((c) => c.id === x.c)), ventas = gente.filter(compro).length;
    return { gasto, faltan, hay: ok.length > 0, porPersona: gente.length ? gasto / gente.length : 0, porVenta: ventas ? gasto / ventas : 0, ventas, gente: gente.length };
  }
  const prom = (xs, q) => xs.length ? Math.round(suma(xs, (x) => x[q]) / xs.length) : 0;
  const esperas = (xs) => Object.keys(SUCURSALES).map((t) => ({ t, min: prom(xs.filter((x) => x.t === t && x.vend), 'vend'), tope: TIEMPOS[t][0] })).filter((e) => e.min).map((e) => ({ ...e, tarde: e.min > e.tope }));

  // ---------- Piezas de Campañas (campanas.css) ----------
  const btn = (t, d, k = 'sec', mas = '') => `<button class="btn btn--${k}${mas}" type="button" data-${d}>${t}</button>`;
  const dib = (d, q) => `<span class="crono__i" style="--q:var(${q})">${linea(d)}</span>`;
  const sellos = (ks) => `<span class="sellos">${ks.map((k) => sello(k)).join('')}</span>`, usados = (xs) => ORDEN.filter((k) => xs.some((x) => x.k === k));
  const tiendas = (ids) => ids.length > 2 ? `${ids.length} tiendas` : ids.map((t) => SUCURSALES[t]).join(', ');
  const minutos = (e) => e.tarde ? `<span class="pildora pildora--ya">${e.min} min</span>` : `${e.min} min`;
  const estadoDe = (c) => c.pausa ? ['pausada', 'Pausada'] : dia(c.a) < HOY_N ? ['cerrada', 'Cerrada'] : ['activa', 'Activa'];
  const dat = (i, k, v) => `<div>${i.startsWith('<') ? i : `<span data-ico>${linea(ICONOS[i])}</span>`}<dt>${k}</dt><dd>${v}</dd></div>`;
  const heroe = (n, t, nota, boton = '') => `<div class="codigo heroe"><div class="codigo__fila"><h2 class="codigo__label">${n} ${t}</h2>${boton}</div><p class="codigo__nota">${nota}</p></div>`;

  // Lo de una fila o una ficha: dibujo, nombre y las líneas de debajo
  function quien(q, id, xs) {
    if (!q) return { n: 'Todos los resultados', q: '--placa-petroleo' };
    if (q === 'k') { const cs = CAMP_MKT.filter((c) => c.id && xs.some((x) => x.c === c.id)); return { n: CANALES[id][0], q: `--canal-${id}`, dib: sello(id, 'mk-sello'), sub: `<small>${cs.length ? plural(cs.length, 'campaña', 'campañas') : 'Sin campañas'}</small>` }; }
    if (q === 't') { const e = esperas(xs.filter((x) => x.t === id))[0]; return id ? { n: SUCURSALES[id], q: '--placa-petroleo', dib: dib(ICONOS.tienda, '--placa-petroleo'), sub: SIMPLE ? sellos(usados(xs)) : e ? `<small class="mk-resp">Responde en ${minutos(e)}</small>` : '<small>Sin respuestas todavía</small>' } : { n: 'Sin sucursal todavía', q: '--tinta-suave', dib: dib(ICONOS.lugar, '--tinta-suave'), sub: '<small>No dijeron adónde irán</small>' }; }
    const c = camp(id);
    return { n: c.n, q: c.q, dib: dib(c.ico, c.q), sub: `<span class="crono__cod"><small>${c.id || 'Sin ver un anuncio'}</small>${sellos(usados(xs))}</span><small>${c.id ? tiendas(c.t) : `${c.t.length} tiendas`}</small>` };
  }

  // ---------- Resumen de arriba: igual que en la ficha de Campañas ----------
  function resumen(xs, r, f, enLista) {
    const n = xs.length, v = xs.filter(compro), antes = personas(previo(r), f), dias = r[1] - r[0] + 1, q = cuentas(xs, r, f), es = esperas(xs), peor = es.filter((e) => e.tarde).sort((a, b) => b.min - a.min)[0];
    const abre = enLista ? btn('Ver detalle', 'abre=""', 'sec', ' btn--sm') : '';
    if (SIMPLE) return `<section class="ident" aria-label="Resumen">${heroe(n, n === 1 ? 'persona' : 'personas', enLista && antes.length > 9 ? `Escribieron en ${plural(dias, 'día', 'días')}. Antes, ${antes.length}.` : `Escribieron en ${plural(dias, 'día', 'días')}.`, abre)}
      <dl class="datos">${enLista ? usados(xs).map((k) => dat(sello(k), CANALES[k][0], xs.filter((x) => x.k === k).length)).join('') : `${dat('fecha', 'Fechas', delAl(r))}${dat('leads', 'Por día', n < dias ? 'Menos de una' : `Unas ${Math.round(n / dias)}`)}${dat('reportes', `Los ${dias} días de antes`, plural(antes.length, 'persona', 'personas'))}`}</dl></section>`;
    const pct = de100(v.length, n), pa = de100(antes.filter(compro).length, antes.length), sin = f.c === '';
    const gasto = (x) => sin || !q.hay ? (q.faltan.length ? 'Falta anotar' : 'Sin anuncios') : x;
    return `<section class="ident" aria-label="Resumen">${heroe(v.length, v.length === 1 ? 'venta' : 'ventas', `De ${plural(n, 'persona', 'personas')}. ${pct} de cada 100${antes.length > 9 ? `, antes ${pa}` : ''}.`, abre)}
      <dl class="datos">${dat('vender', 'Vendiste', enteros(suma(v, (x) => x.monto)))}${dat('finanzas', q.hay && q.faltan.length ? `Gastaste, sin ${q.faltan.length > 1 ? plural(q.faltan.length, 'campaña', 'campañas') : q.faltan[0].n}` : f.t ? 'Gastaste, su parte' : 'Gastaste', gasto(enteros(q.gasto)))}${dat('leads', q.hay && !sin ? `Cada una de ${plural(q.gente, 'persona', 'personas')}` : 'Cada persona', gasto(S(q.porPersona)))}
      ${dat('hora', peor ? `Demora ${SUCURSALES[peor.t]}` : 'Primera respuesta', peor ? minutos(peor) : es.length ? 'A tiempo' : 'Nadie todavía')}${dat('enviar', 'El bot responde en', `${prom(xs, 'bot')} segundos`)}${dat('comisiones', q.hay && !sin && q.ventas ? `Cada una de ${plural(q.ventas, 'venta', 'ventas')}` : 'Cada venta', gasto(q.ventas ? S(q.porVenta) : 'Sin ventas'))}</dl></section>`;
  }

  // ---------- Lista: la barra es cuántas personas escribieron; lo pintado, las que compraron ----------
  function grupos(r) {
    const xs = personas(r), g = (id) => ({ id, xs: xs.filter((x) => x[TAB] === id) });
    return (TAB === 'c' ? CAMP_MKT.map((c) => g(c.id)) : TAB === 'k' ? ORDEN.map(g) : [...Object.keys(SUCURSALES), ''].map(g)).filter((h) => h.xs.length).sort((a, b) => (a.id === '') - (b.id === '') || b.xs.length - a.xs.length);
  }
  const ZONAS = SIMPLE ? [892] : [512, 120, 120, 140], NOMBRES = ['', 'Vendiste', 'Gastaste', 'Cada venta'];
  function barra(xs, max, color) {
    const v = xs.filter(compro).length, px = xs.length / max * (ZONAS[0] - 16), dentro = px >= 236;
    const t = `<b>${plural(xs.length, 'persona', 'personas')}</b>${SIMPLE ? '' : `<small>${v ? `${v} ${v === 1 ? 'compró' : 'compraron'}, ${de100(v, xs.length)} de cada 100` : 'Nadie compró todavía'}</small>`}`;
    return `<div class="barra" style="--q:var(${color});--va:${SIMPLE ? 100 : v / xs.length * 100}%;left:0;width:${px.toFixed(0)}px">${dentro ? `<span>${t}</span>` : ''}</div>${dentro ? '' : `<div class="fuera" style="left:${(px + 12).toFixed(0)}px">${t}</div>`}`;
  }
  function listaDe(r) {
    const hs = grupos(r), max = Math.max(...hs.map((h) => h.xs.length)), qs = hs.map((h) => cuentas(h.xs, r, con(TAB, h.id)));
    // La venta más barata, solo entre filas con al menos 3 ventas: con menos, sería casualidad
    const buenas = qs.filter((q, i) => hs[i].id && q.hay && !q.faltan.length && q.ventas > 2), mejor = buenas.length > 1 ? buenas.reduce((a, b) => b.porVenta < a.porVenta ? b : a) : null;
    const costos = (h, q) => q.faltan.length ? `<div class="mk-n mk-n--dos">${TAB === 'c' ? (PUEDE('editar') ? `<button class="pildora pildora--ya" type="button" data-gasto="${h.id}">Anotar gasto<span class="sr"> de ${camp(h.id).n}</span></button>` : '<small>Falta su gasto</small>') : `<small>Falta el gasto de ${lista(q.faltan.map((c) => c.n))}</small>`}</div>`
      : !h.id || !q.hay ? `<div class="mk-n mk-n--dos"><small>${TAB === 't' ? '' : 'Sin anuncios'}</small></div>`
      : `<div class="mk-n"><b><span class="sr">Gastaste </span>${enteros(q.gasto)}</b></div><div class="mk-n"><b><span class="sr">Cada venta </span>${q.ventas ? S(q.porVenta) : 'Sin ventas'}</b>${q === mejor ? '<small>La más barata</small>' : ''}</div>`;
    let x = 0;
    const fondo = ZONAS.map((w, i) => { const s = `<span class="crono__mes" style="left:${x}px;width:${w}px">${i ? NOMBRES[i] : `Escribieron del ${delAl(r)}`}</span>`; x += w; return s; }).join('');
    return `<section class="crono mk-crono" aria-label="Resultados por ${TABS[TAB].toLowerCase()}"><div class="crono__fondo" aria-hidden="true">${fondo}</div>
      <div class="segmentos mk-tabs" role="group" aria-label="Ver por">${(SIMPLE ? ['c', 't'] : ['c', 'k', 't']).map((k) => `<button type="button" data-tab="${k}"${k === TAB ? ' aria-current="true"' : ''}>${TABS[k]}</button>`).join('')}</div>
      <ul id="filas">${hs.map((h, i) => { const p = quien(TAB, h.id, h.xs), v = h.xs.filter(compro), nombre = TAB === 't' && !h.id ? p.n : `<button type="button" data-abre="${TAB}" data-id="${h.id}">${p.n}</button>`;
        return `<li class="crono__f" data-fila="${h.id}"><div class="crono__q">${p.dib}<div><b>${nombre}</b>${p.sub}</div></div><div class="crono__b mk-b">${barra(h.xs, max, p.q)}${SIMPLE ? '' : `<div class="mk-n mk-n--uno"><b><span class="sr">Vendiste </span>${enteros(suma(v, (y) => y.monto))}</b></div>${costos(h, qs[i])}`}</div></li>`; }).join('')}</ul></section>`;
  }

  // ---------- Detalle: a la izquierda el camino hasta la venta; a la derecha, de dónde vinieron y cuánto esperaron ----------
  const PASOS = [['leads', 'Escribieron'], ['buscar', 'Dijeron qué buscan'], ['persona', 'Pasaron a un vendedor'], ['enviar', 'Les respondieron'], ['vender', 'Compraron']];
  function camino(xs, color) {
    const n = PASOS.map((_, i) => xs.filter((x) => i === 4 ? compro(x) : x.paso >= i).length), hay = (e) => xs.filter((x) => x.est === e).length;
    const siguen = hay('ABIERTO'), sep = hay('SEPARADO'), no = hay('PERDIDO'), dev = xs.filter((x) => x.dev).length;
    return `<section class="bloque" aria-labelledby="t-camino"><h2 id="t-camino">Hasta la venta</h2><ol class="mk-pasos">${PASOS.map(([i, t], q) => `<li>${linea(ICONOS[i])}<span>${t}</span><span class="barra mk-barra" style="--q:var(${color});--va:${n[q] / n[0] * 100}%"></span><b>${n[q]}</b><small>${q ? `${de100(n[q], n[0])} de cada 100` : ''}</small></li>`).join('')}</ol>
      ${siguen + sep + no + dev ? `<p class="mk-pie">${lista([siguen && `${siguen} ${siguen === 1 ? 'sigue' : 'siguen'} conversando`, sep && `${sep} ${sep === 1 ? 'separó' : 'separaron'}`, no && `${no} no ${no === 1 ? 'compró' : 'compraron'}`, dev && `${dev} ${dev === 1 ? 'devolvió' : 'devolvieron'} su compra`].filter(Boolean))}.</p>` : ''}</section>`;
  }
  // d = 'k', 'c' o 't': tabla con las piezas de Parámetros UTM
  function tabla(d, xs, r, f) {
    const ids = (d === 'k' ? ORDEN : d === 'c' ? CAMP_MKT.map((c) => c.id) : [...Object.keys(SUCURSALES), '']).map((id) => [id, xs.filter((x) => x[d] === id)]).filter(([, ys]) => ys.length).sort((a, b) => (a[0] === '') - (b[0] === '') || b[1].length - a[1].length);
    const nombre = (id) => d === 'k' ? `${sello(id)}${CANALES[id][0]}` : d === 'c' ? camp(id).n : id ? SUCURSALES[id] : 'Sin sucursal todavía';
    return `<h2>Por ${{ k: 'canal', c: 'campaña', t: 'sucursal' }[d]}</h2><div class="mk-tabla${SIMPLE ? ' mk-tabla--simple' : ''}" role="table" aria-label="Por ${{ k: 'canal', c: 'campaña', t: 'sucursal' }[d]}"><div class="utm__row utm__row--head" role="row">${['', 'Escribieron', ...(SIMPLE ? [] : ['Compraron', 'Gastaste', 'Cada venta'])].map((t) => `<span role="columnheader">${t}</span>`).join('')}</div>
      ${ids.map(([id, ys]) => { const q = cuentas(ys, r, { ...f, [d]: id }), v = ys.filter(compro).length; return `<div class="utm__row" role="row"><b role="cell">${nombre(id)}</b><span role="cell">${ys.length}</span>${SIMPLE ? '' : `<span role="cell">${v}</span>${q.faltan.length ? '<span class="mk-dos" role="cell">Falta anotar</span>' : q.hay ? `<span role="cell">${enteros(q.gasto)}</span><span role="cell">${q.ventas ? S(q.porVenta) : 'Sin ventas'}</span>` : '<span class="mk-dos" role="cell">Sin anuncios</span>'}`}</div>`; }).join('')}</div>`;
  }
  // La barra llena es el plazo de la sucursal, como «Le quedan» en Leads
  function espera(xs) {
    const es = esperas(xs);
    return `<h2 class="mk-h2">Primera respuesta${es.length ? `<small>Plazo, ${es[0].tope} min</small>` : ''}</h2><ul class="mk-esperas">${es.length ? es.map((e) => `<li${e.tarde ? ' class="tarde"' : ''}><span>${SUCURSALES[e.t]}</span><i><u style="width:${Math.min(100, e.min / e.tope * 100)}%"></u></i><b>${minutos(e)}</b></li>`).join('') : '<li class="mk-nadie">Ningún vendedor respondió todavía.</li>'}</ul>`;
  }
  function detalle(xs, r) {
    const f = actual(), [q, id] = VER, p = quien(q, id, xs), c = q === 'c' && id ? camp(id) : null, est = c && estadoDe(c), tarde = q === 't' && esperas(xs).some((e) => e.tarde);
    const acts = SIMPLE ? '' : c && PUEDE('editar') ? btn('Anotar gasto', `gasto="${id}"`, faltaGasto(c, r, F.k) ? 'pri' : 'sec') : tarde && PUEDE('repartir') ? '<a class="btn btn--pri" href="web-leads.html">Repartir sus leads</a>' : '';
    const que = [`${delAl(r)}`, q !== 'k' && F.k && CANALES[F.k][0], q !== 't' && F.t && SUCURSALES[F.t]].filter(Boolean).join(', ');
    return `<header class="head"><button class="bola bola--lisa" type="button" data-volver aria-label="Volver a Resultados">${linea(ICONOS.atras)}</button><h1 id="titulo">${p.n}</h1>${est ? `<span class="estado estado--${est[0]}">${est[1]}</span>` : ''}<p class="mk-que">${que}</p><div class="head__acts">${acts}</div></header>
      <div class="panel mk-ficha">${resumen(xs, r, f, false)}<div class="dbody">${SIMPLE ? `<section class="bloque">${tabla('k', xs, r, f)}</section><section class="bloque">${tabla(q === 't' ? 'c' : 't', xs, r, f)}</section>`
        : `${camino(xs, p.q)}<section class="bloque">${tabla(q === 'k' ? 'c' : 'k', xs, r, f)}${espera(xs)}${q === 't' ? '<p class="mk-pie">El gasto se reparte según cuántas personas escribieron a cada sucursal.</p>' : ''}</section>`}</div></div>`;
  }

  // ---------- Pantalla ----------
  const campo = (id, t, dentro) => `<label class="campo"><span class="campo__label">${t}</span>${dentro}${aviso(id)}</label>`;
  const fecha = (id, t, v) => campo(id, t, `<input type="text" inputmode="numeric" placeholder="dd/mm/aaaa" maxlength="10" autocomplete="off" id="${id}" data-campo="${id}" aria-describedby="falta-${id}" value="${v}">`);
  const elige = (id, t, todos, xs, v) => `<label class="campo"><span class="campo__label">${t}</span><span class="sel"><select id="${id}"><option value="">${todos}</option>${xs.map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${n}</option>`).join('')}</select></span></label>`;
  function filtro(r) {
    return `<details class="filtro${F.k || F.t || PER === 'otro' ? ' filtro--con' : ''}" id="filtro"><summary class="bola" aria-label="Filtrar">${linea(ICONOS.filtrar)}</summary><div class="flota" role="search" aria-label="Filtros de resultados">
      ${elige('f-canal', 'Canal', 'Todos', ORDEN.map((k) => [k, CANALES[k][0]]), F.k)}${elige('f-suc', 'Sucursal', 'Todas', Object.entries(SUCURSALES), F.t)}
      <div class="dos">${fecha('f-de', 'Desde', fechaCorta(isoDe(r[0])))}${fecha('f-a', 'Hasta', fechaCorta(isoDe(r[1])))}</div>
      ${btn('Ver resultados', 'filtrar', 'pri')}${btn('Limpiar filtros', 'limpiar')}</div></details>`;
  }
  function pintar(enfocar) {
    const r = rango(), xs = personas(r, actual()), nada = cfg.error || cfg.vacio;
    if (VER && xs.length) $('#main').innerHTML = detalle(xs, r);
    else {
      const elegido = [F.k && CANALES[F.k][0], F.t && SUCURSALES[F.t]].filter(Boolean).join(', ');
      $('#main').innerHTML = `<header class="head"><h1>Resultados</h1>${nada ? '' : `<div class="segmentos" role="group" aria-label="Fechas">${PERIODOS.map(([k, n]) => `<button type="button" data-per="${k}"${k === PER ? ' aria-current="true"' : ''}>${n}</button>`).join('')}${PER === 'otro' ? `<button type="button" data-otro aria-current="true">${delAl(r)}</button>` : ''}</div>
        ${elegido ? `<p class="mk-que">Solo ${elegido}</p>` : ''}<div class="head__acts">${btn('Exportar', 'exportar')}${filtro(r)}${PUEDE('editar') && !SIMPLE ? btn('Anotar gasto', 'gasto', 'pri') : ''}</div>`}</header>`
        + (cfg.error ? `<section class="panel" role="alert">${vacio('sinRed', 'No se pudieron cargar los resultados', 'Revisa la conexión y vuelve a intentarlo.', btn('Reintentar', 'reintentar', 'pri')).replace('bola--suave', 'bola--falla')}</section>`
          : cfg.vacio ? `<section class="panel">${vacio('campanas', 'Todavía no hay resultados', 'Crea la primera campaña y copia su enlace en tus anuncios.', '<a class="btn btn--pri" href="web-campanas.html?vista=nueva">Nueva campaña</a>')}</section>`
          : !xs.length ? `<section class="panel">${vacio('buscar', 'Nadie escribió en estas fechas', 'Prueba con otro filtro.', btn('Limpiar filtros', 'limpiar', 'pri'))}</section>`
          : `<div class="panel mk-panel">${resumen(xs, r, F, true)}${listaDe(r)}</div>`);
    }
    if (enfocar) { const el = $(enfocar); if (el) el.focus(); }
  }
  let reloj = 0;
  const avisar = (t) => { const a = $('#aviso'); a.innerHTML = `${linea(ICONOS.listo)}${t}`; a.hidden = false; clearTimeout(reloj); if (!cfg.tocar) reloj = setTimeout(() => { a.hidden = true; }, 5000); };

  // ---------- Fechas escritas como en Campañas: dd/mm/aaaa ----------
  const isoDmy = (s) => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s.trim()); if (!m) return null; const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`, t = new Date(`${iso}T00:00:00Z`); return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === iso ? iso : null; };
  const malaFecha = (de, a, x, y) => { const [i, f] = [isoDmy(x), isoDmy(y)], una = (v, iso, t) => !v.trim() ? t : !iso ? 'Escríbela así: 07/03/2027.' : dia(iso) > HOY_N ? 'Ese día todavía no llega.' : '';
    return [[de, una(x, i, 'Pon desde qué día.')], [a, una(y, f, 'Pon hasta qué día.') || (i && dia(f) < dia(i) ? 'Tiene que ser después del primer día.' : '')]]; };
  function filtrar() {
    const x = $('#f-de').value, y = $('#f-a').value; if (!sinFaltas(malaFecha('f-de', 'f-a', x, y))) return;
    const n = [dia(isoDmy(x)), dia(isoDmy(y))], r = rango(); if (n[0] !== r[0] || n[1] !== r[1]) { OTRAS = n; PER = 'otro'; }
    F.k = $('#f-canal').value || null; F.t = $('#f-suc').value || null; pintar('#filtro summary');
  }

  // ---------- Ventana del gasto: se guarda junto para todos los canales de la campaña; g = fila que se corrige ----------
  let D = null, VOLVER = '';
  const cerrar = () => { $('#dlg').hidden = true; $('#main').inert = $('#riel').inert = false; D = null; const el = VOLVER && $(VOLVER); if (el) el.focus(); };
  function mostrar(html, foco) { $('#dlg').innerHTML = html; $('#dlg').hidden = false; $('#main').inert = $('#riel').inert = true; const el = $(foco, $('#dlg')); if (el) el.focus(); }
  const conAnuncio = () => CAMP_MKT.filter((c) => c.id), todo = [0, HOY_N];
  const anotados = (id) => { const m = new Map(); GASTOS.filter((g) => g[0] === id).forEach((g) => { const k = `${g[2]} ${g[3]}`; m.set(k, [...(m.get(k) || []), g]); }); return [...m.values()].sort((a, b) => b[0][2].localeCompare(a[0][2])); };
  function abrirGasto(id, pon = {}, corrige = null) {
    const c = camp(id || (conAnuncio().find((x) => faltaGasto(x, todo)) || conAnuncio()[0]).id), g = corrige === null ? null : anotados(c.id)[corrige], f = faltaGasto(c, todo);
    D = { c, g, de: pon.de || (g ? fechaCorta(g[0][2]) : f ? fechaCorta(isoDe(f[0])) : ''), a: pon.a || (g ? fechaCorta(g[0][3]) : f ? fechaCorta(isoDe(f[1])) : ''), m: Object.fromEntries(Object.keys(c.can).map((k) => [k, pon[k] || (g ? ((g.find((x) => x[1] === k) || [])[4] / 100 || 0).toFixed(2) : '')])) };
    verGasto(g || f ? `#g-${Object.keys(c.can)[0]}` : '#de');
  }
  function verGasto(foco) {
    const { c, g } = D, ya = anotados(c.id);
    mostrar(caja(g ? 'Corregir gasto' : 'Anotar gasto', `<div class="mk-gasto">
      ${g ? `<p class="mk-de">${dib(c.ico, c.q)}<b>${c.n}</b></p>` : `<label class="campo"><span class="campo__label">Campaña</span><span class="sel"><select id="g-camp">${conAnuncio().map((x) => `<option value="${x.id}"${x === c ? ' selected' : ''}>${x.n}</option>`).join('')}</select></span></label>`}
      <div class="dos">${fecha('de', 'Desde', D.de)}${fecha('a', 'Hasta', D.a)}</div>
      <fieldset><legend class="campo__label">Gasto en cada canal</legend>${Object.keys(c.can).map((k) => `<div class="mk-monto">${sello(k)}<label for="g-${k}">${CANALES[k][0]}</label><span class="monto"><span aria-hidden="true">S/</span><input type="text" inputmode="decimal" maxlength="10" autocomplete="off" id="g-${k}" data-campo="g-${k}" aria-describedby="falta-g-${k}" value="${D.m[k]}"></span>${aviso(`g-${k}`)}</div>`).join('')}<p class="mk-suma">Total <b id="g-suma"></b></p></fieldset>
      ${!g && ya.length ? `<div><p class="campo__label">Ya anotado</p>${ya.slice(0, 2).map((x, i) => { const t = delAl([dia(x[0][2]), dia(x[0][3])]); return `<div class="mk-ya"><span>${t}</span><b>${S(suma(x, (y) => y[4]))}</b><button class="btn btn--sec btn--sm" type="button" data-corrige="${i}" aria-label="Corregir ${t}">Corregir</button></div>`; }).join('')}</div>` : ''}
      </div>${actos(g ? 'Guardar cambio' : 'Guardar gasto')}`), foco);
    sumar();
  }
  const sumar = () => { $('#g-suma').textContent = S(suma(Object.keys(D.m), (k) => aCentimos(D.m[k]) || 0)); };
  function guardarGasto() {
    const { c, g } = D, fs = malaFecha('de', 'a', D.de, D.a), bien = fs.every(([, t]) => !t), de = isoDmy(D.de), a = isoDmy(D.a);
    if (bien && dia(de) < dia(c.de)) fs[0][1] = `La campaña empezó el ${corta(dia(c.de))}.`;
    if (bien && dia(a) > dia(c.a)) fs[1][1] = `La campaña ${c.pausa ? 'corrió' : 'va'} hasta el ${corta(dia(c.a))}.`;
    const choca = bien && anotados(c.id).find((x) => !(g && x[0] === g[0]) && x[0][2] <= a && x[0][3] >= de);
    if (choca && !fs[0][1] && !fs[1][1]) fs[0][1] = `Ya está anotado del ${delAl([dia(choca[0][2]), dia(choca[0][3])])}.`;
    const ms = Object.keys(D.m).map((k) => [`g-${k}`, !D.m[k].trim() ? 'Pon el monto. Si no gastaste, pon 0.' : aCentimos(D.m[k]) === null ? 'Escribe solo el monto, como 120.50.' : '']);
    if (!sinFaltas([...fs, ...ms])) return;
    if (g) g.forEach((x) => GASTOS.splice(GASTOS.indexOf(x), 1));
    Object.keys(D.m).forEach((k) => GASTOS.push([c.id, k, de, a, aCentimos(D.m[k])]));
    const total = S(suma(Object.keys(D.m), (k) => aCentimos(D.m[k])));
    cerrar(); pintar('.head [data-gasto]'); avisar(`${g ? 'Gasto corregido' : 'Gasto anotado'}: ${total} en ${c.n}.`);
  }

  // ---------- Acciones ----------
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'), d = b && b.dataset, f = $('#filtro');
    if (e.target.id === 'dlg') return cerrar();
    if (f && f.open && !f.contains(e.target)) f.open = false;
    if (!d) return undefined;
    if ('ok' in d) return guardarGasto();
    if ('cerrar' in d) return cerrar();
    if ('corrige' in d) return abrirGasto(D.c.id, {}, Number(d.corrige));
    if ('per' in d) { PER = d.per; return pintar(`[data-per="${PER}"]`); }
    if ('otro' in d) { f.open = true; return $('#f-de').focus(); }
    if ('tab' in d) { TAB = d.tab; return pintar(`[data-tab="${TAB}"]`); }
    if ('abre' in d) { VER = [d.abre, d.id || '']; return pintar('[data-volver]'); }
    if ('volver' in d) { const [q, id] = VER; VER = null; return pintar(q ? `[data-abre="${q}"][data-id="${id}"]` : '[data-abre=""]'); }
    if ('filtrar' in d) return filtrar();
    if ('limpiar' in d) { PER = '30'; F.k = F.t = null; return pintar('[data-per="30"]'); }
    if ('gasto' in d) { VOLVER = '.head [data-gasto]'; return abrirGasto(d.gasto); }
    if ('exportar' in d) return avisar('Archivo listo, sin nombres ni teléfonos.');
    if ('reintentar' in d) location.search = '?vista=resultados';
    return undefined;
  });
  document.addEventListener('change', (e) => { if (e.target.id === 'g-camp') { abrirGasto(e.target.value); $('#g-camp').focus(); } });
  document.addEventListener('input', (e) => { const id = e.target.id; if (!D) return;
    if (id === 'de' || id === 'a') D[id] = e.target.value; else if (id.startsWith('g-') && id !== 'g-camp') { D.m[id.slice(2)] = e.target.value; sumar(); } });
  document.addEventListener('keydown', (e) => {
    const f = $('#filtro');
    if (e.key === 'Escape') { if (D) cerrar(); else if (f && f.open) { f.open = false; $('summary', f).focus(); } }
    if (e.key === 'Enter' && e.target.matches('#dlg input')) $('#dlg [data-ok]').click();
    if (e.key === 'Enter' && e.target.matches('#filtro input')) filtrar();
  });

  pintar();
  if (cfg.filtro) { $('#filtro').open = true; if (cfg.pon) { [$('#f-de').value, $('#f-a').value] = cfg.pon; filtrar(); } }
  if (cfg.dlg) { VOLVER = '.head [data-gasto]'; abrirGasto(cfg.camp, cfg.pon, cfg.corrige); if (cfg.tocar) $('#dlg [data-ok]').click(); }
}
