// Panel de marketing (CU-22). Usa admin.js, catalogo-datos.js, leads-datos.js, leads-piezas.js, base.js, taller.js y marketing-datos.js.
{
  const VISTAS = {
    'resultados': { titulo: 'Resultados' },
    'siete-dias': { per: '7', titulo: 'Últimos 7 días' },
    'este-mes': { per: 'mes', titulo: 'Este mes' },
    'una-tienda': { t: 'SIS', titulo: 'Una tienda que demora' },
    'una-campana': { c: 'IPHONE16-CUOTAS', titulo: 'Una campaña' },
    'por-canal': { tab: 'k', titulo: 'Por canal' },
    'campana-por-canal': { c: 'VERANO27', tab: 'k', titulo: 'Una campaña, por canal' },
    'por-tienda': { tab: 't', titulo: 'Por tienda' },
    'otras-fechas': { dlg: 'fechas', titulo: 'Elegir otras fechas' },
    'otras-fechas-mal': { dlg: 'fechas', pon: { de: '2027-03-10', a: '2027-02-01' }, tocar: true, titulo: 'Otras fechas, al revés' },
    'febrero': { de: '2027-02-01', a: '2027-02-28', titulo: 'Todo febrero' },
    'anotar-gasto': { dlg: 'gasto', camp: 'GAMER-MAR27', titulo: 'Anotar gasto' },
    'anotar-gasto-falta': { dlg: 'gasto', camp: 'GAMER-MAR27', tocar: true, titulo: 'Anotar gasto, faltan montos' },
    'anotar-gasto-repetido': { dlg: 'gasto', camp: 'CLASES27', pon: { wsp: '320.00', ig: '190.00', tik: '160.00', de: '2027-03-05', a: '2027-03-08' }, tocar: true, titulo: 'Anotar gasto, fechas ya anotadas' },
    'gasto-anotado': { dlg: 'gasto', camp: 'GAMER-MAR27', pon: { tik: '96.00', ig: '54.00' }, tocar: true, titulo: 'Gasto anotado' },
    'corregir-gasto': { dlg: 'gasto', camp: 'CLASES27', corrige: 0, titulo: 'Corregir un gasto' },
    'gerente': { yo: 'rbenavides', titulo: 'Solo mirar (gerente)' },
    'sin-personas': { c: 'GAMER-MAR27', de: '2027-02-20', a: '2027-02-28', titulo: 'Nadie escribió en esas fechas' },
    'vacio': { vacio: true, titulo: 'Sin campañas todavía' },
    'error': { error: true, titulo: 'No cargó' },
    'primera-version': { simple: true, titulo: 'Primera versión (piloto)' },
    'primera-version-campana': { simple: true, c: 'VERANO27', titulo: 'Primera versión, una campaña' },
    'primera-version-tienda': { simple: true, tab: 't', titulo: 'Primera versión, por tienda' },
  };
  const cfg = abrirVista(VISTAS, 'resultados'), SIMPLE = !!cfg.simple;
  const YO = USUARIOS.find((x) => x.u === (cfg.yo || 'cmendoza')), MIS = permsDe(YO), PUEDE = (a) => MIS.has(`marketing.${a}`);

  // Menú: Campañas y Leads solo para quien los ve; Resultados se llama aparte porque el gerente entra únicamente aquí
  $('#riel').innerHTML = riel(YO, PERFIL[YO.asig[0][0]].n, 'marketing', new Set([...menuDe(YO), 'marketing.ver']));
  $('#riel .on').outerHTML = `${PUEDE('ver') ? piezaRiel('campanas', 'Campañas', 'web-campanas.html') + piezaRiel('leads', 'Leads', 'web-leads.html') : ''}${piezaRiel('meta', 'Resultados', 'web-panel-marketing.html', true)}`;

  // ---------- Filtros: todo lo de la pantalla usa los mismos ----------
  const HOY_N = dia(HOY_MKT), PERIODOS = [['7', '7 días'], ['30', '30 días'], ['mes', 'Este mes'], ['otro', 'Otras fechas']];
  let PER = cfg.de ? 'otro' : cfg.per || '30', OTRAS = cfg.de ? [dia(cfg.de), dia(cfg.a)] : null, TAB = cfg.tab || 'c';
  const F = { c: cfg.c === undefined ? null : cfg.c, k: null, t: cfg.t || null };      // null = todos; '' en campaña = sin campaña
  const rango = () => PER === 'otro' ? OTRAS : [PER === 'mes' ? dia('2027-03-01') : HOY_N - Number(PER) + 1, HOY_N];
  const TABS = { c: ['Por campaña', 'Campaña'], k: ['Por canal', 'Canal'], t: ['Por tienda', 'Tienda'] };
  const camp = (id) => CAMP_MKT.find((c) => c.id === id);
  const corta = (n) => fechaLarga(isoDe(n)).replace(/ \d{4}$/, ''), delAl = ([a, b]) => a === b ? `El ${corta(a)}` : `Del ${corta(a)} al ${corta(b)}`;
  const personas = ([a, b], sin = '') => PERSONAS_MKT.filter((x) => x.d >= a && x.d <= b && x.est !== 'DESCARTADO' && ['c', 'k', 't'].every((q) => q === sin || F[q] === null || x[q] === F[q]));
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
  // Con una tienda elegida, el gasto se reparte según cuántas personas le escribieron a cada una
  const parteTienda = (id, k, r, t) => { if (!t) return 1; const xs = PERSONAS_MKT.filter((x) => x.c === id && x.k === k && x.t && x.d >= r[0] && x.d <= r[1] && x.est !== 'DESCARTADO'); return xs.length ? xs.filter((x) => x.t === t).length / xs.length : 0; };
  function cuentas(xs, r, f = F) {                         // f = filtros que valen para esta fila
    const cs = CAMP_MKT.filter((c) => c.id && (f.c === null || c.id === f.c) && xs.some((x) => x.c === c.id)), faltan = cs.filter((c) => faltaGasto(c, r, f.k)), ok = cs.filter((c) => !faltan.includes(c));
    const gasto = suma(ok, (c) => suma(Object.keys(c.can).filter((k) => f.k === null || k === f.k), (k) => anotado(c.id, k, r) * parteTienda(c.id, k, r, f.t)));
    const con = xs.filter((x) => ok.some((c) => c.id === x.c)), ventas = con.filter(compro).length;
    return { gasto, faltan, hay: ok.length > 0, porPersona: con.length ? gasto / con.length : 0, porVenta: ventas ? gasto / ventas : 0, ventas, gente: con.length };
  }

  // ---------- Piezas ----------
  const dib = (d, q) => `<span class="mk-ico" style="--q:var(${q})">${linea(d)}</span>`;
  const btn = (t, d, k = 'sec') => `<button class="btn btn--${k}" type="button" data-${d}>${t}</button>`;
  const ORDEN = ['wsp', 'msg', 'ig', 'tik', 'form'];       // orden fijo: así se distinguen también con daltonismo
  const porCanal = (xs) => ORDEN.map((k) => [k, xs.filter((x) => x.k === k).length]).filter(([, n]) => n);
  const barraCanales = (xs, max) => `<span class="mk-tira" style="width:${xs.length / max * 100}%" aria-hidden="true">${porCanal(xs).map(([k, n]) => `<i style="flex:${n};--q:var(--canal-${k})"></i>`).join('')}</span>`;
  const globo = (xs) => `<span class="mk-globo" aria-hidden="true">${porCanal(xs).map(([k, n]) => `<span>${sello(k)}<b>${n}</b>${CANALES[k][0]}</span>`).join('')}</span>`;

  // ---------- Camino hasta la venta ----------
  const PASOS = [['leads', 'Escribieron'], ['buscar', 'Dijeron qué buscan'], ['persona', 'Pasaron a un vendedor'], ['enviar', 'Les respondieron'], ['vender', 'Compraron']];
  function camino(xs, antes) {
    const n = PASOS.map((_, i) => xs.filter((x) => i === 4 ? compro(x) : x.paso >= i).length), pct = de100(n[4], n[0]), pa = de100(antes.filter(compro).length, antes.length);
    const siguen = xs.filter((x) => x.est === 'ABIERTO').length, sep = xs.filter((x) => x.est === 'SEPARADO').length, no = xs.filter((x) => x.est === 'PERDIDO').length, dev = xs.filter((x) => x.dev).length;
    return `<section class="mk-caja mk-camino" aria-labelledby="t-camino"><h2 id="t-camino">De ${plural(n[0], 'persona', 'personas')}, ${n[4]} ${n[4] === 1 ? 'compró' : 'compraron'}</h2>
      <p class="mk-sub">${pct} de cada 100.${antes.length > 9 ? ` ${pct === pa ? 'Igual que' : `Eran ${pa} en`} los ${rango()[1] - rango()[0] + 1} días de antes.` : ''}</p>
      <ol class="mk-pasos">${PASOS.map(([i, t], q) => `<li>${linea(ICONOS[i])}<span>${t}</span><span class="mk-riel"><i style="width:${n[q] / n[0] * 100}%"></i></span><b>${n[q]}</b></li>`).join('')}</ol>
      <p class="mk-pie">${lista([siguen && `${siguen} siguen conversando`, sep && `${sep} ${sep === 1 ? 'separó' : 'separaron'}`, no && `${no} no ${no === 1 ? 'compró' : 'compraron'}`, dev && `${dev} ${dev === 1 ? 'devolvió' : 'devolvieron'} su compra`].filter(Boolean))}.</p></section>`;
  }

  // ---------- Gasto y venta ----------
  function plata(xs, r) {
    const q = cuentas(xs, r), soloSin = F.c === '';
    const fila = (i, t, v) => `<div>${linea(ICONOS[i])}<dt>${t}</dt><dd>${v}</dd></div>`;
    return `<section class="mk-caja mk-plata" aria-labelledby="t-plata"><h2 id="t-plata">Vendiste ${enteros(suma(xs.filter(compro), (x) => x.monto))}</h2>
      <p class="mk-sub">A quienes escribieron en estas fechas.</p>
      ${soloSin ? '<p class="nota">Llegaron por su cuenta, sin gasto en anuncios.</p>' : q.hay ? `<dl class="datos">${fila('finanzas', 'Gastaste en anuncios', enteros(q.gasto))}${fila('leads', `${plural(q.gente, 'persona', 'personas')}, cada una a`, S(q.porPersona))}${q.ventas ? fila('vender', `${plural(q.ventas, 'venta', 'ventas')}, cada una a`, S(q.porVenta)) : fila('vender', 'Ventas', 'Ninguna')}</dl>` : ''}
      ${q.faltan.length ? `<div class="mk-falta"><p>${q.hay ? 'No cuenta' : 'Falta el gasto de'} ${lista(q.faltan.map((c) => c.n))}${q.hay ? ': falta su gasto' : ''}.</p>${PUEDE('editar') ? btn('Anotar', `gasto="${q.faltan[0].id}"`, 'ate') : ''}</div>` : F.t && q.hay ? '<p class="mk-pie">El gasto se reparte según cuántas personas escribieron a cada tienda.</p>' : ''}</section>`;
  }

  // ---------- Primera respuesta: el bot en segundos y cada tienda contra su plazo ----------
  const prom = (xs, q) => xs.length ? Math.round(suma(xs, (x) => x[q]) / xs.length) : 0;
  function tiempos(xs) {
    const ts = Object.keys(SUCURSALES).filter((t) => F.t === null || t === F.t).map((t) => [t, prom(xs.filter((x) => x.t === t && x.vend), 'vend'), TIEMPOS[t][0]]).filter(([, m]) => m);
    const max = Math.max(24, ...ts.map(([, m]) => m)) * 1.08, lentas = ts.filter(([, m, tope]) => m > tope);
    return `<section class="mk-caja mk-tiempos" aria-labelledby="t-tiempos"><h2 id="t-tiempos">${!ts.length ? 'Ningún vendedor respondió todavía' : lentas.length ? `${lista(lentas.map(([t]) => SUCURSALES[t]))} ${lentas.length > 1 ? 'demoran' : 'demora'}` : ts.length > 1 ? 'Todas responden a tiempo' : 'Responde a tiempo'}</h2>
      <p class="mk-sub">Cuánto espera la primera respuesta.</p>
      <ul class="mk-esperas"><li><span>El bot</span><b>${prom(xs, 'bot')} segundos</b></li>${ts.map(([t, m, tope]) => `<li${m > tope ? ' class="tarde"' : ''}><span>${SUCURSALES[t]}</span><b>${m} min</b><span class="mk-riel"><i style="width:${m / max * 100}%"></i><u style="left:${tope / max * 100}%"></u></span></li>`).join('')}${ts.length ? `<li class="mk-tope"><span style="padding-left:${ts[0][2] / max * 100}%">Plazo, ${ts[0][2]} min</span></li>` : ''}</ul>
      <div class="mk-abajo"><p>El bot pasó a un vendedor a ${de100(xs.filter((x) => x.paso > 1).length, xs.length)} de cada 100.</p>${lentas.length && PUEDE('repartir') ? '<a class="btn btn--azul" href="web-leads.html">Repartir sus leads</a>' : ''}</div></section>`;
  }

  // ---------- Lista: tocar una fila deja toda la pantalla con lo suyo ----------
  function grupos(r) {
    const xs = personas(r, TAB), g = (id, n, d) => ({ id, n, d, xs: xs.filter((x) => x[TAB] === id) });
    const hs = TAB === 'c' ? CAMP_MKT.map((c) => g(c.id, c.n, dib(c.ico, c.q))) : TAB === 'k' ? ORDEN.map((k) => g(k, CANALES[k][0], sello(k, 'mk-sello'))) : [...Object.keys(SUCURSALES).map((t) => g(t, SUCURSALES[t], dib(ICONOS.tienda, '--placa-petroleo'))), g('', 'Sin tienda todavía', dib(ICONOS.lugar, '--tinta-suave'))];
    return hs.filter((h) => h.xs.length || h.id === F[TAB]).sort((a, b) => (a.id === '') - (b.id === '') || b.xs.length - a.xs.length);
  }
  const subDe = (h) => TAB !== 'c' ? '' : !h.id ? 'Escribieron sin ver un anuncio' : camp(h.id).pausa ? `En pausa desde el ${corta(dia(camp(h.id).a) + 1)}` : dia(camp(h.id).a) < HOY_N ? `Terminó el ${corta(dia(camp(h.id).a))}` : `Hasta el ${corta(dia(camp(h.id).a))}`;
  function listaDe(r) {
    const hs = grupos(r), max = Math.max(1, ...hs.map((h) => h.xs.length)), qs = hs.map((h) => cuentas(h.xs, r, { ...F, [TAB]: h.id || null }));
    // La venta más barata, solo entre filas con al menos 3 ventas: con menos, sería casualidad
    const buenas = qs.filter((q, i) => hs[i].id && q.hay && !q.faltan.length && q.ventas > 2), mejor = buenas.length > 1 ? buenas.reduce((a, b) => b.porVenta < a.porVenta ? b : a) : null;
    const costos = (h, q) => TAB === 'c' && !h.id ? '<span class="mk-nada" role="cell">Sin gasto en anuncios</span>' : TAB === 't' && !h.id ? '<span class="mk-nada" role="cell"></span>'
      : q.faltan.length ? `<span class="mk-nada mk-pide" role="cell">${TAB === 'c' ? `Falta su gasto${PUEDE('editar') ? btn('Anotar', `gasto="${h.id}"`, 'ate') : ''}` : `Falta el gasto de ${lista(q.faltan.map((c) => c.n))}`}</span>`
      : !q.hay ? '<span class="mk-nada" role="cell">Sin gasto en anuncios</span>'
      : `<span class="num" role="cell">${enteros(q.gasto)}</span><span class="num" role="cell">${S(q.porPersona)}</span><span class="num" role="cell">${q === mejor ? '<em>La más barata</em>' : ''}${q.ventas ? S(q.porVenta) : 'Sin ventas'}</span>`;
    const fila = (h, i) => { const c = h.xs.filter(compro);
      return `<div class="mk-fila${F[TAB] === h.id ? ' mk-fila--sel' : ''}" role="row">${h.d}<span class="mk-nom" role="cell">${TAB === 't' && !h.id ? `<b>${h.n}</b>` : `<button type="button" data-fila="${h.id}" aria-pressed="${F[TAB] === h.id}">${h.n}</button>`}${subDe(h) ? `<small>${subDe(h)}</small>` : ''}</span>
        <span class="mk-cant" role="cell"><b>${h.xs.length}</b>${barraCanales(h.xs, max)}<span class="sr">${porCanal(h.xs).map(([k, n]) => `${CANALES[k][0]} ${n}`).join(', ')}</span>${TAB === 'k' ? '' : globo(h.xs)}</span>
        ${SIMPLE ? '' : `<span class="num" role="cell">${c.length}<small>${de100(c.length, h.xs.length)} de cada 100</small></span><span class="num" role="cell">${enteros(suma(c, (x) => x.monto))}</span>${costos(h, qs[i])}`}</div>`; };
    const usa = porCanal(hs.flatMap((h) => h.xs)).map(([k]) => k);
    return `<section class="panel mk-lista${SIMPLE ? ' mk-lista--simple' : ''}" aria-label="Resultados ${TABS[TAB][0].toLowerCase()}">
      <div class="mk-cab"><div class="mk-tabs" role="group" aria-label="Ver la lista">${(SIMPLE ? ['c', 't'] : ['c', 'k', 't']).map((k) => `<button type="button" data-tab="${k}" aria-pressed="${k === TAB}">${TABS[k][0]}</button>`).join('')}</div>
        ${TAB === 'k' || SIMPLE ? '' : `<p class="mk-ley" aria-label="Colores de los canales">${usa.map((k) => `<span>${sello(k)}${CANALES[k][0]}</span>`).join('')}</p>`}</div>
      <div class="mk-tabla" role="table" aria-label="${TABS[TAB][0]}"><div class="mk-fila mk-fila--cab" role="row"><span role="columnheader" class="mk-dos">${TABS[TAB][1]}</span><span role="columnheader">Escribieron</span>${SIMPLE ? '' : '<span class="num" role="columnheader">Compraron</span><span class="num" role="columnheader">Vendiste</span><span class="num" role="columnheader">Gastaste</span><span class="num" role="columnheader">Cada persona</span><span class="num" role="columnheader">Cada venta</span>'}</div>
      ${hs.map(fila).join('')}</div></section>`;
  }

  // ---------- Primera versión (piloto): cuántas personas, por dónde y por qué campaña ----------
  function canales(r, antes) {
    const xs = personas(r), porK = personas(r, 'k'), hs = ORDEN.map((k) => [k, porK.filter((x) => x.k === k).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]), max = hs.length ? hs[0][1] : 1;
    return `<section class="mk-caja mk-canales" aria-labelledby="t-can"><h2 id="t-can"><b>${xs.length}</b>${xs.length === 1 ? 'persona escribió' : 'personas escribieron'}</h2>
      <p class="mk-sub">${antes.length > 9 ? `Fueron ${antes.length} en los ${r[1] - r[0] + 1} días de antes.` : 'Toca un canal para ver solo el suyo.'}</p>
      <div class="mk-can">${hs.map(([k, n]) => `<button type="button" data-canal="${k}" aria-pressed="${F.k === k}">${sello(k, 'mk-sello')}<span>${CANALES[k][0]}</span><b>${n}</b><span class="mk-riel"><i style="width:${n / max * 100}%;--q:var(--canal-${k})"></i></span></button>`).join('')}</div></section>`;
  }

  // ---------- Pantalla ----------
  const elegido = () => [F.c !== null && camp(F.c).n, F.k && CANALES[F.k][0]].filter(Boolean);
  const BAJAR = '<path d="M24 7V29M14 20L24 30L34 20M8 32V41H40V32"/>';
  function pintar(enfocar) {
    const r = rango(), xs = personas(r), largo = r[1] - r[0] + 1, antes = personas([r[0] - largo, r[0] - 1]);
    const cab = `<header class="head"><div><h1>Resultados</h1>${cfg.error || cfg.vacio ? '' : `<p class="mk-fechas" id="fechas">${delAl(r)}</p>`}</div>${cfg.error || cfg.vacio ? '' : `<div class="segmentos" role="group" aria-label="Fechas">${PERIODOS.map(([k, n]) => `<button type="button" data-per="${k}"${k === PER ? ' aria-current="true"' : ''}>${n}</button>`).join('')}</div>
      <span class="sel mk-tie"><select id="tie" aria-label="Tienda"><option value="">Todas las tiendas</option>${Object.entries(SUCURSALES).map(([k, n]) => `<option value="${k}"${k === F.t ? ' selected' : ''}>${n}</option>`).join('')}</select></span>
      ${elegido().length ? `<button class="mk-solo" type="button" data-quitar aria-label="Quitar ${lista(elegido())}" title="${elegido().join(', ')}">${F.k ? sello(F.k).replace('role="img"', 'aria-hidden="true"') : ''}<span>${elegido()[0]}</span>${linea(ICONOS.cerrar)}</button>` : ''}
      <div class="head__acts"><button class="bola mk-baja" type="button" aria-label="Descargar en Excel" title="Descargar en Excel" data-bajar>${linea(BAJAR)}</button>${PUEDE('editar') && !SIMPLE ? btn('Anotar gasto', 'gasto', 'pri') : ''}</div>`}</header>`;
    const nadie = vacio('leads', 'Nadie escribió en estas fechas', 'Prueba con más días o quita lo que elegiste.', btn('Ver los últimos 30 días', 'limpiar', 'pri'));
    $('#main').innerHTML = cab + (cfg.error ? `<section class="panel">${vacio('sinRed', 'No pudimos cargar los resultados', 'Revisa la conexión y vuelve a intentar.', btn('Volver a intentar', 'reintentar', 'pri'))}</section>`
      : cfg.vacio ? `<section class="panel">${vacio('campanas', 'Todavía no hay resultados', 'Crea una campaña y usa su enlace en tus anuncios.', '<a class="btn btn--pri" href="web-campanas.html?vista=nueva">Nueva campaña</a>')}</section>`
      : !xs.length ? `<section class="panel">${nadie}</section>`
      : SIMPLE ? `<div class="mk-simple">${canales(r, antes)}${listaDe(r)}</div>` : `<div class="mk-arriba">${camino(xs, antes)}${plata(xs, r)}${tiempos(xs)}</div>${listaDe(r)}`);
    if (enfocar) { const el = $(enfocar); if (el) el.focus(); }
  }
  let reloj = 0;
  const avisar = (t) => { const a = $('#aviso'); a.innerHTML = `${linea(ICONOS.listo)}${t}`; a.hidden = false; clearTimeout(reloj); if (!cfg.tocar) reloj = setTimeout(() => { a.hidden = true; }, 5000); };

  // ---------- Ventanas ----------
  let D = null, VOLVER = '';
  const campo = (id, t, dentro) => `<label class="campo"><span class="campo__label">${t}</span>${dentro}${aviso(id)}</label>`;
  const fecha = (id, t, v) => campo(id, t, `<input type="date" id="${id}" data-campo="${id}" aria-describedby="falta-${id}" value="${v}" max="${HOY_MKT}">`);
  const cerrar = () => { $('#dlg').hidden = true; $('#main').inert = $('#riel').inert = false; D = null; const el = VOLVER && $(VOLVER); if (el) el.focus(); };
  function mostrar(html, foco) { $('#dlg').innerHTML = html; $('#dlg').hidden = false; $('#main').inert = $('#riel').inert = true; const el = $(foco, $('#dlg')); if (el) el.focus(); }
  const malaFecha = (a, b) => [['de', !a ? 'Pon desde qué día.' : dia(a) > HOY_N ? 'Ese día todavía no llega.' : ''], ['a', !b ? 'Pon hasta qué día.' : dia(b) > HOY_N ? 'Ese día todavía no llega.' : a && dia(b) < dia(a) ? 'Tiene que ser después del primer día.' : '']];

  function verFechas(pon = {}) {
    const [a, b] = rango(); D = { que: 'fechas' }; VOLVER = '[data-per="otro"]';
    mostrar(caja('¿Qué fechas quieres ver?', `<div class="dos">${fecha('de', 'Desde', pon.de || isoDe(a))}${fecha('a', 'Hasta', pon.a || isoDe(b))}</div>${actos('Ver resultados')}`), '#de');
  }
  const guardarFechas = () => { const a = $('#de').value, b = $('#a').value; if (!sinFaltas(malaFecha(a, b))) return; OTRAS = [dia(a), dia(b)]; PER = 'otro'; cerrar(); pintar('[data-per="otro"]'); };

  // Un gasto se guarda junto para todos los canales de la campaña; g = fila que se corrige
  const conAnuncio = () => CAMP_MKT.filter((c) => c.id), todo = [0, HOY_N];
  const anotados = (id) => { const m = new Map(); GASTOS.filter((g) => g[0] === id).forEach((g) => { const k = `${g[2]} ${g[3]}`; m.set(k, [...(m.get(k) || []), g]); }); return [...m.values()].sort((a, b) => b[0][2].localeCompare(a[0][2])); };
  function abrirGasto(id, pon = {}, corrige = null) {
    const c = camp(id || (conAnuncio().find((x) => faltaGasto(x, todo)) || conAnuncio()[0]).id), g = corrige === null ? null : anotados(c.id)[corrige], f = faltaGasto(c, todo);
    D = { que: 'gasto', c, g, de: pon.de || (g ? g[0][2] : f ? isoDe(f[0]) : ''), a: pon.a || (g ? g[0][3] : f ? isoDe(f[1]) : ''), m: Object.fromEntries(Object.keys(c.can).map((k) => [k, pon[k] || (g ? ((g.find((x) => x[1] === k) || [])[4] / 100 || 0).toFixed(2) : '')])) };
    verGasto(g || f ? `#g-${Object.keys(c.can)[0]}` : '#de');
  }
  function verGasto(foco) {
    const { c, g } = D, ya = anotados(c.id);
    mostrar(caja(g ? 'Corregir gasto' : 'Anotar gasto', `<div class="mk-gasto">
      ${g ? `<p class="mk-de">${dib(c.ico, c.q)}<b>${c.n}</b></p>` : `<label class="campo"><span class="campo__label">Campaña</span><span class="sel"><select id="g-camp">${conAnuncio().map((x) => `<option value="${x.id}"${x === c ? ' selected' : ''}>${x.n}</option>`).join('')}</select></span></label>`}
      <div class="dos">${fecha('de', 'Desde', D.de)}${fecha('a', 'Hasta', D.a)}</div>
      <fieldset><legend>¿Cuánto gastaste en cada canal?</legend>${Object.keys(c.can).map((k) => `<div class="mk-monto">${sello(k, 'mk-sello')}<label for="g-${k}">${CANALES[k][0]}</label><span class="plata"><i aria-hidden="true">S/</i><input type="text" inputmode="decimal" maxlength="10" autocomplete="off" id="g-${k}" data-campo="g-${k}" aria-describedby="falta-g-${k}" value="${D.m[k]}"></span>${aviso(`g-${k}`)}</div>`).join('')}<p class="mk-suma">Total <b id="g-suma"></b></p></fieldset>
      ${!g && ya.length ? `<div class="mk-ya"><h3>Ya anotado</h3>${ya.slice(0, 2).map((x, i) => `<div><span>${delAl([dia(x[0][2]), dia(x[0][3])])}</span><b>${S(suma(x, (y) => y[4]))}</b>${bola('editar', `Corregir ${delAl([dia(x[0][2]), dia(x[0][3])]).toLowerCase()}`, `data-corrige="${i}"`)}</div>`).join('')}</div>` : ''}
      </div>${actos(g ? 'Guardar cambio' : 'Guardar gasto')}`, 'mk-dialogo'), foco);
    sumar();
  }
  const sumar = () => { $('#g-suma').textContent = S(suma(Object.keys(D.m), (k) => aCentimos(D.m[k]) || 0)); };
  function guardarGasto() {
    const { c, g } = D, fs = malaFecha(D.de, D.a), bien = fs.every(([, t]) => !t);
    if (bien && dia(D.de) < dia(c.de)) fs[0][1] = `La campaña empezó el ${corta(dia(c.de))}.`;
    if (bien && dia(D.a) > dia(c.a)) fs[1][1] = `La campaña ${c.pausa ? 'corrió' : 'va'} hasta el ${corta(dia(c.a))}.`;
    const choca = bien && anotados(c.id).find((x) => !(g && x[0] === g[0]) && x[0][2] <= D.a && x[0][3] >= D.de);
    if (choca && !fs[0][1] && !fs[1][1]) fs[0][1] = `${delAl([dia(choca[0][2]), dia(choca[0][3])])} ya está anotado.`;
    const ms = Object.keys(D.m).map((k) => [`g-${k}`, !D.m[k].trim() ? 'Pon el monto. Si no gastaste, pon 0.' : aCentimos(D.m[k]) === null ? 'Escribe solo el monto, como 120.50.' : '']);
    if (!sinFaltas([...fs, ...ms])) return;
    if (g) g.forEach((x) => GASTOS.splice(GASTOS.indexOf(x), 1));
    Object.keys(D.m).forEach((k) => GASTOS.push([c.id, k, D.de, D.a, aCentimos(D.m[k])]));
    const total = S(suma(Object.keys(D.m), (k) => aCentimos(D.m[k])));
    cerrar(); pintar('.head [data-gasto]'); avisar(`${g ? 'Gasto corregido' : 'Gasto anotado'}: ${total} en ${c.n}.`);
  }

  // ---------- Acciones ----------
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'), d = b && b.dataset;
    if (e.target.id === 'dlg') return cerrar();
    if (!d) return undefined;
    if ('ok' in d) return D.que === 'fechas' ? guardarFechas() : guardarGasto();
    if ('cerrar' in d) return cerrar();
    if ('corrige' in d) return abrirGasto(D.c.id, {}, Number(d.corrige));
    if ('per' in d) { if (d.per === 'otro') return verFechas(); PER = d.per; return pintar(`[data-per="${PER}"]`); }
    if ('tab' in d) { TAB = d.tab; return pintar(`[data-tab="${TAB}"]`); }
    if ('fila' in d) { F[TAB] = F[TAB] === d.fila ? null : d.fila; return pintar(`[data-fila="${d.fila}"]`); }
    if ('canal' in d) { F.k = F.k === d.canal ? null : d.canal; return pintar(`[data-canal="${d.canal}"]`); }
    if ('quitar' in d) { F.c = F.k = null; return pintar(`[data-tab="${TAB}"]`); }
    if ('gasto' in d) { VOLVER = '.head [data-gasto]'; return abrirGasto(d.gasto); }
    if ('bajar' in d) return avisar(`Descargaste los resultados ${delAl(rango()).toLowerCase()}. No lleva nombres ni teléfonos.`);
    if ('limpiar' in d) { PER = '30'; F.c = F.k = F.t = null; return pintar('[data-per="30"]'); }
    if ('reintentar' in d) location.search = '?vista=resultados';
    return undefined;
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'tie') { F.t = e.target.value || null; pintar('#tie'); }
    if (e.target.id === 'g-camp') { abrirGasto(e.target.value); $('#g-camp').focus(); }
  });
  document.addEventListener('input', (e) => { const id = e.target.id; if (!D || D.que !== 'gasto') return;
    if (id === 'de' || id === 'a') D[id] = e.target.value; else if (id.startsWith('g-') && id !== 'g-camp') { D.m[id.slice(2)] = e.target.value; sumar(); } });
  document.addEventListener('keydown', (e) => { if (!D) return; if (e.key === 'Escape') cerrar(); if (e.key === 'Enter' && e.target.matches('#dlg input')) $('#dlg [data-ok]').click(); });

  pintar();
  if (cfg.dlg === 'fechas') verFechas(cfg.pon);
  if (cfg.dlg === 'gasto') { VOLVER = '.head [data-gasto]'; abrirGasto(cfg.camp, cfg.pon, cfg.corrige); }
  if (cfg.tocar) $('#dlg [data-ok]').click();
}
