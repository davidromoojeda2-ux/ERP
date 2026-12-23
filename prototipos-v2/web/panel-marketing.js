// Panel de marketing (CU-22). Usa admin.js, catalogo-datos.js, leads-datos.js, leads-piezas.js, base.js, taller.js, marketing-datos.js, contactos-datos.js y envios-datos.js.
{
  const VISTAS = {
    'resultados': { titulo: 'Resultados' },
    'siete-dias': { per: '7', titulo: 'Últimos 7 días' },
    'este-mes': { per: 'mes', titulo: 'Este mes' },
    'por-canal': { tab: 'k', titulo: 'Por canal' },
    'por-sucursal': { tab: 't', titulo: 'Por sucursal' },
    'filtrar': { filtro: true, titulo: 'Filtrar' },
    'filtrar-mal': { filtro: true, pon: ['10/03/2027', '01/02/2027'], titulo: 'Filtrar, fechas mal puestas' },
    'febrero': { de: '2027-02-01', a: '2027-02-28', titulo: 'Todo febrero' },
    'una-sucursal': { t: 'SIS', titulo: 'Solo San Isidro' },
    'detalle': { ver: ['', ''], titulo: 'Detalle de todo' },
    'detalle-campana': { ver: ['c', 'VERANO27'], titulo: 'Detalle de una campaña' },
    'detalle-falta-gasto': { ver: ['c', 'GAMER-MAR27'], titulo: 'Detalle, falta su gasto' },
    'detalle-sin-campana': { ver: ['c', ''], titulo: 'Detalle, sin campaña' },
    'envios': { ver: ['c', ENVIOS], titulo: 'Envíos a grupos' },
    'envio': { ver: ['c', ENVIOS], sel: 'envio-4', titulo: 'Envíos a grupos, otro mensaje' },
    'envio-anuncios': { ver: ['c', ENVIOS], sel: 'envio-1', titulo: 'Envíos a grupos, unos anuncios' },
    'detalle-canal': { tab: 'k', ver: ['k', 'wsp'], titulo: 'Detalle de un canal' },
    'detalle-sucursal': { tab: 't', ver: ['t', 'SIS'], titulo: 'Detalle de una sucursal que demora' },
    'anotar-gasto': { dlg: true, camp: 'GAMER-MAR27', titulo: 'Anotar gasto' },
    'anotar-gasto-otras-fechas': { dlg: true, camp: 'CLASES27', pon: { de: '', a: '' }, titulo: 'Anotar gasto, otras fechas' },
    'anotar-gasto-falta': { dlg: true, camp: 'GAMER-MAR27', tocar: true, titulo: 'Anotar gasto, faltan montos' },
    'anotar-gasto-repetido': { dlg: true, camp: 'CLASES27', pon: { wsp: '320.00', ig: '190.00', tik: '160.00', de: '05/03/2027', a: '08/03/2027' }, tocar: true, titulo: 'Anotar gasto, fechas ya anotadas' },
    'gasto-anotado': { dlg: true, camp: 'GAMER-MAR27', pon: { tik: '96.00', ig: '54.00' }, tocar: true, titulo: 'Gasto anotado' },
    'corregir-gasto': { dlg: true, camp: 'CLASES27', corrige: '0', titulo: 'Corregir un gasto' },
    'gerente': { yo: 'rbenavides', titulo: 'Solo mirar (gerente)' },
    'sin-personas': { k: 'tik', de: '2027-02-01', a: '2027-02-20', titulo: 'Sin resultados' },
    'vacio': { vacio: true, titulo: 'Sin campañas todavía' },
    'error': { error: true, titulo: 'No cargó' },
    'primera-version': { simple: true, titulo: 'Primera versión (piloto)' },
    'primera-version-sucursal': { simple: true, tab: 't', titulo: 'Primera versión, por sucursal' },
    'primera-version-canal': { simple: true, tab: 'k', titulo: 'Primera versión, por canal' },
  };
  const cfg = abrirVista(VISTAS, 'resultados'), SIMPLE = !!cfg.simple;
  const YO = USUARIOS.find((x) => x.u === (cfg.yo || 'cmendoza')), MIS = permsDe(YO), PUEDE = (a) => MIS.has(`marketing.${a}`);

  // Menú: Campañas, Leads y Contactos solo para quien los ve; Resultados se llama aparte porque el gerente entra únicamente aquí
  $('#riel').innerHTML = riel(YO, PERFIL[YO.asig[0][0]].n, 'marketing', new Set([...menuDe(YO), 'marketing.ver']));
  $('#riel .on').outerHTML = `${PUEDE('ver') ? piezaRiel('campanas', 'Campañas', 'web-campanas.html') + piezaRiel('leads', 'Leads', 'web-leads.html') + piezaRiel('clientes', 'Contactos', 'web-contactos-segmentos.html') : ''}${piezaRiel('meta', 'Resultados', 'web-panel-marketing.html', true)}`;

  // ---------- Filtros: valen para la lista y para el detalle ----------
  const HOY_N = dia(HOY_MKT), PERIODOS = [['7', '7 días'], ['30', '30 días'], ['mes', 'Este mes']], ORDEN = ['wsp', 'msg', 'ig', 'tik', 'form'];
  let PER = cfg.de ? 'otro' : cfg.per || '30', OTRAS = cfg.de ? [dia(cfg.de), dia(cfg.a)] : null, TAB = cfg.tab || 'c', VER = cfg.ver || null, SEL = cfg.sel || '';    // VER = [c, k, t o '' (todo), id]; SEL = envío que se mira
  const F = { c: null, k: cfg.k || null, t: cfg.t || null };                 // null = todos; '' en campaña = sin campaña
  const con = (q, id) => q ? { ...F, [q]: id } : F, actual = () => VER ? con(...VER) : F;
  const rango = () => PER === 'otro' ? OTRAS : [PER === 'mes' ? dia('2027-03-01') : HOY_N - Number(PER) + 1, HOY_N], previo = ([a, b]) => [a - (b - a + 1), a - 1];
  const TABS = { c: 'Campañas', k: 'Canales', t: 'Sucursales' };
  // Los envíos a grupos son campañas, pero se muestran juntos en una fila (JUNTOS) para no llenar la lista
  const JUNTOS = { id: ENVIOS, n: 'Envíos a grupos', ico: ICONOS.enviar, q: '--placa-verde' }, MIAS = CAMP_MKT.filter((c) => !c.envio), CAMPS = SIMPLE ? MIAS : [...MIAS, JUNTOS];
  const camp = (id) => id === ENVIOS ? JUNTOS : CAMP_MKT.find((c) => c.id === id), envioDe = (id) => (camp(id) || {}).envio;
  const es = (x, q, id) => q === 'c' && id === ENVIOS ? !!envioDe(x.c) : x[q] === id;
  const corta = (n) => fechaLarga(isoDe(n)).replace(/ \d{4}$/, ''), delAl = ([a, b]) => a === b ? corta(a) : `${isoDe(a).slice(0, 7) === isoDe(b).slice(0, 7) ? corta(a).split(' ')[0] : corta(a)} al ${corta(b)}`;
  const personas = ([a, b], f = F) => PERSONAS_MKT.filter((x) => x.d >= a && x.d <= b && x.est !== 'DESCARTADO' && !(SIMPLE && envioDe(x.c)) && ['c', 'k', 't'].every((q) => f[q] === null || es(x, q, f[q])));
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
    const cs = CAMP_MKT.filter((c) => c.id && (f.c === null || c.id === f.c || (f.c === ENVIOS && c.envio)) && xs.some((x) => x.c === c.id)), faltan = cs.filter((c) => faltaGasto(c, r, f.k)), ok = cs.filter((c) => !faltan.includes(c));
    const gasto = suma(ok, (c) => suma(Object.keys(c.can).filter((k) => f.k === null || k === f.k), (k) => anotado(c.id, k, r) * parteTienda(c.id, k, r, f.t)));
    const gente = xs.filter((x) => ok.some((c) => c.id === x.c)), ventas = gente.filter(compro).length;
    return { gasto, faltan, hay: ok.length > 0, porVenta: ventas ? gasto / ventas : 0, ventas };
  }
  const prom = (xs, q) => xs.length ? Math.round(suma(xs, (x) => x[q]) / xs.length) : 0;
  const esperas = (xs) => Object.keys(SUCURSALES).map((t) => ({ t, min: prom(xs.filter((x) => x.t === t && x.vend), 'vend'), tope: TIEMPOS[t][0] })).filter((e) => e.min).map((e) => ({ ...e, tarde: e.min > e.tope }));

  // ---------- Piezas de Campañas (campanas.css) ----------
  const btn = (t, d, k = 'sec', mas = '') => `<button class="btn btn--${k}${mas}" type="button" data-${d}>${t}</button>`;
  const dib = (d, q) => `<span class="crono__i" style="--q:var(${q})">${linea(d)}</span>`;
  const sellos = (ks) => `<span class="sellos">${ks.map((k) => sello(k)).join('')}</span>`, usados = (xs) => ORDEN.filter((k) => xs.some((x) => x.k === k));
  const minutos = (e) => e.tarde ? `<span class="pildora pildora--ya">${e.min} min</span>` : `${e.min} min`;
  const estadoDe = (c) => c.pausa ? ['pausada', 'Pausada'] : dia(c.a) < HOY_N ? ['cerrada', 'Cerrada'] : ['activa', 'Activa'];
  const dat = (i, k, v) => `<div>${i.startsWith('<') ? i : `<span data-ico>${linea(ICONOS[i])}</span>`}<dt>${k}</dt><dd>${v}</dd></div>`;
  const heroe = (n, t, nota, boton = '') => `<div class="codigo heroe"><div class="codigo__fila"><h2 class="codigo__label">${n} ${t}</h2>${boton}</div><p class="codigo__nota">${nota}</p></div>`;

  // Lo de una fila o una ficha: dibujo, nombre y una sola línea debajo
  function quien(q, id, xs) {
    if (!q) return { n: 'Todos los resultados', q: '--placa-petroleo' };
    if (q === 'k') return { n: CANALES[id][0], q: `--canal-${id}`, dib: sello(id, 'mk-sello'), sub: '' };
    if (q === 't') { const e = esperas(xs.filter((x) => x.t === id))[0]; return id ? { n: SUCURSALES[id], q: '--placa-petroleo', dib: dib(ICONOS.tienda, '--placa-petroleo'), sub: !SIMPLE && e ? `<small class="mk-resp">Responde en ${minutos(e)}</small>` : '' } : { n: 'Sin sucursal todavía', q: '--tinta-suave', dib: dib(ICONOS.lugar, '--tinta-suave'), sub: '' }; }
    const c = camp(id);
    return { n: c.n, q: c.q, dib: dib(c.ico, c.q), sub: sellos(usados(xs)) };
  }

  // ---------- Resumen: cuántas ventas y tres datos, nada más ----------
  function resumen(xs, r, f, enLista) {
    const n = xs.length, v = xs.filter(compro), q = cuentas(xs, r, f), dias = r[1] - r[0] + 1, vendiste = dat('vender', 'Vendiste', enteros(suma(v, (x) => x.monto)));
    const caja = (h, ds) => `<section class="ident" aria-label="Resumen">${h}<dl class="datos">${ds.filter(Boolean).join('')}</dl></section>`;
    if (SIMPLE) { const antes = personas(previo(r), f).length; return caja(heroe(n, n === 1 ? 'persona' : 'personas', `Escribieron en ${plural(dias, 'día', 'días')}.`), [dat('fecha', 'Por día', n < dias ? 'Menos de una' : `Unas ${Math.round(n / dias)}`), antes > 9 && dat('reportes', `Los ${dias} días de antes`, plural(antes, 'persona', 'personas'))]); }
    const h = heroe(v.length, v.length === 1 ? 'venta' : 'ventas', f.c === '' ? `De ${plural(n, 'persona', 'personas')} que llegaron sin anuncio.` : `De ${plural(n, 'persona', 'personas')} que escribieron.`, enLista ? btn('Ver detalle', 'abre=""', 'sec', ' btn--sm') : '');
    const una = !enLista && VER[0] === 't' && esperas(xs)[0];
    if (f.c === '') return caja(h, [vendiste]);
    const gasto = dat('finanzas', f.t ? 'Su parte del gasto' : q.hay && q.faltan.length ? `Gastaste, sin ${q.faltan.length > 1 ? plural(q.faltan.length, 'campaña', 'campañas') : q.faltan[0].envio ? 'unos anuncios' : q.faltan[0].n}` : 'Gastaste', q.hay ? enteros(q.gasto) : q.faltan.length ? 'Falta anotar' : 'Nada');
    return caja(h, [vendiste, gasto, una ? dat('hora', 'Responde en', minutos(una)) : q.hay && q.ventas && dat('comisiones', 'Costó cada venta', S(q.porVenta))]);
  }

  // ---------- Lista: la barra es cuántas personas escribieron; lo pintado, las que compraron ----------
  function grupos(r) {
    const xs = personas(r), g = (id) => ({ id, xs: xs.filter((x) => es(x, TAB, id)) });
    return (TAB === 'c' ? CAMPS.map((c) => g(c.id)) : TAB === 'k' ? ORDEN.map(g) : [...Object.keys(SUCURSALES), ''].map(g)).filter((h) => h.xs.length).sort((a, b) => (a.id === '') - (b.id === '') || b.xs.length - a.xs.length);
  }
  const ZONAS = SIMPLE ? [892] : [580, 140, 172], NOMBRES = ['', 'Vendiste', 'Costó cada venta'];
  function barra(xs, max, color) {
    const v = xs.filter(compro).length, px = xs.length / max * (ZONAS[0] - 16), dentro = px >= 150;
    const t = `<b>${plural(xs.length, 'persona', 'personas')}</b>${SIMPLE ? '' : `<small>${v ? `${v} ${v === 1 ? 'compró' : 'compraron'}` : 'Nadie compró'}</small>`}`;
    return `<div class="barra" style="--q:var(${color});--va:${SIMPLE ? 100 : v / xs.length * 100}%;left:0;width:${px.toFixed(0)}px">${dentro ? `<span>${t}</span>` : ''}</div>${dentro ? '' : `<div class="fuera" style="left:${(px + 12).toFixed(0)}px">${t}</div>`}`;
  }
  function listaDe(r) {
    const hs = grupos(r), max = Math.max(...hs.map((h) => h.xs.length)), tarde = !SIMPLE && esperas(personas(r)).some((e) => e.tarde);
    const costo = (h) => { const q = cuentas(h.xs, r, con(TAB, h.id));
      if (q.faltan.length) return TAB === 'c' && PUEDE('editar') ? `<button class="pildora pildora--ya" type="button" data-gasto="${q.faltan[0].id}">Anotar gasto<span class="sr"> de ${camp(h.id).n}</span></button>` : '<small>Falta gasto</small>';
      return !h.id ? '' : !q.hay ? '<small>Sin anuncios</small>' : q.ventas ? `<b><span class="sr">Costó cada venta </span>${S(q.porVenta)}</b>` : '<small>Sin ventas</small>'; };
    let x = 0;
    const fondo = ZONAS.map((w, i) => { const t = `<span class="crono__mes" style="left:${x}px;width:${w}px">${i ? NOMBRES[i] : `Escribieron del ${delAl(r)}`}</span>`; x += w; return t; }).join('');
    return `<section class="crono mk-crono" aria-label="Resultados por ${TABS[TAB].toLowerCase()}"><div class="crono__fondo" aria-hidden="true">${fondo}</div>
      <div class="segmentos mk-tabs" role="group" aria-label="Ver por">${Object.keys(TABS).map((k) => `<button type="button" data-tab="${k}"${k === TAB ? ' aria-current="true"' : ''}>${TABS[k]}${k === 't' && tarde ? '<i class="mk-ojo" role="img" aria-label="Una demora" title="Una demora">!</i>' : ''}</button>`).join('')}</div>
      <ul id="filas">${hs.map((h) => { const p = quien(TAB, h.id, h.xs), nombre = SIMPLE || (TAB === 't' && !h.id) ? p.n : `<button type="button" data-abre="${TAB}" data-id="${h.id}">${p.n}</button>`;
        return `<li class="crono__f" data-fila="${h.id}"><div class="crono__q">${p.dib}<div><b>${nombre}</b>${p.sub}</div></div><div class="crono__b mk-b">${barra(h.xs, max, p.q)}${SIMPLE ? '' : `<div class="mk-n mk-n--uno"><b><span class="sr">Vendiste </span>${enteros(suma(h.xs.filter(compro), (y) => y.monto))}</b></div><div class="mk-n">${costo(h)}</div>`}</div></li>`; }).join('')}</ul></section>`;
  }

  // ---------- Ficha: a la izquierda, el camino hasta la venta; a la derecha, una sola tabla según lo que se mira ----------
  function camino(xs, color) {
    const n = xs.length, pasos = [['Escribieron', n], ['Hablaron con un vendedor', xs.filter((x) => x.paso > 2).length], ['Compraron', xs.filter(compro).length]];
    const siguen = xs.filter((x) => x.est === 'ABIERTO').length, sep = xs.filter((x) => x.est === 'SEPARADO').length;
    return `<section class="bloque" aria-labelledby="t-camino"><h2 id="t-camino">Hasta la venta</h2><ol class="mk-pasos">${pasos.map(([t, m], i) => `<li><span>${t}${i ? `<small>${de100(m, n)} de cada 100</small>` : ''}</span><b>${m}</b><span class="barra mk-barra" style="--q:var(${color});--va:${m / n * 100}%"></span></li>`).join('')}</ol>
      ${siguen + sep ? `<p class="mk-pie">${lista([siguen && `${siguen} ${siguen === 1 ? 'sigue' : 'siguen'} conversando`, sep && `${sep} ${sep === 1 ? 'separó' : 'separaron'} su equipo`].filter(Boolean))}.</p>` : ''}</section>`;
  }
  function tabla(d, xs) {
    const ids = (d === 'k' ? ORDEN : CAMPS.map((c) => c.id)).map((id) => [id, xs.filter((x) => es(x, d, id))]).filter(([, ys]) => ys.length).sort((a, b) => (a[0] === '') - (b[0] === '') || b[1].length - a[1].length);
    const t = d === 'k' ? 'Por dónde escribieron' : 'Por qué campaña';
    return `<section class="bloque" aria-labelledby="t-tabla"><h2 id="t-tabla">${t}</h2><div class="mk-tabla" role="table" aria-labelledby="t-tabla"><div class="utm__row utm__row--head" role="row"><span role="columnheader"></span><span role="columnheader">Escribieron</span><span role="columnheader">Compraron</span></div>
      ${ids.map(([id, ys]) => `<div class="utm__row" role="row"><b role="cell">${d === 'k' ? `${sello(id)}${CANALES[id][0]}` : camp(id).n}</b><span role="cell">${ys.length}</span><span role="cell">${ys.filter(compro).length}</span></div>`).join('')}</div></section>`;
  }
  // ---------- Envíos a grupos: a la izquierda todos, con una barra para comparar cuánto vendieron; a la derecha, el que se toca ----------
  const desde = (u) => corta(HOY_N - u.d), LOGO = $('#riel .riel__marca svg').outerHTML;
  const dibEnvio = (c) => `<span class="mk-gi">${dib(c.ico, c.q)}${c.envio.tipo === 'wsp' ? sello('wsp') : `<i class="mk-red">${linea(ICONOS.imagen)}</i>`}</span>`;
  const queEs = (u) => u.tipo === 'wsp' ? `«${u.n}», ${desde(u)}` : `Anuncios desde el ${desde(u)}`;
  function unEnvio(c, xs, r) {
    const u = c.envio, wsp = u.tipo === 'wsp', q = cuentas(xs, r, con('c', c.id)), v = xs.filter(compro), m = wsp && MENSAJES.find((x) => x.n === u.n);
    const pasos = [[wsp ? 'Recibieron el mensaje' : 'Personas del grupo', u.personas], ['Escribieron', xs.length], ['Compraron', v.length]];
    const acts = `${PUEDE('ver') ? `<a class="btn btn--sec btn--sm" href="web-contactos-segmentos.html?vista=grupo&grupo=${u.g}">Ver el grupo</a>` : ''}${!wsp && PUEDE('editar') && !q.faltan.length ? btn('Corregir gasto', `gasto="${c.id}"`, 'sec', ' btn--sm') : ''}`;
    const redes = Object.keys(c.can).map((k) => [k, xs.filter((x) => x.k === k)]).filter(([, ys]) => ys.length);
    const muestra = wsp ? `<div class="mk-wsp"><p class="mk-wsp__de"><span>${LOGO}</span>Tech Solutions</p><div class="mk-wsp__chat"><time>${desde(u)}</time><p class="globo">${m.t.replace('{n}', 'Rosa')} ${SALIDA}</p></div></div>`
      : `<ul class="mk-redes">${redes.map(([k, ys]) => `<li>${sello(k)}<span><b>${CANALES[k][0]}</b>${plural(ys.length, 'persona escribió', 'personas escribieron')}</span></li>`).join('')}</ul>`;
    const falta = q.faltan.length > 0;
    return `<section class="bloque mk-det" aria-labelledby="t-det" style="--q:var(${c.q})"><div class="mk-det__t"><div><h2 id="t-det">${c.n}</h2><p>${wsp ? `Mensaje «${u.n}», enviado el ${desde(u)}` : `${u.n} desde el ${desde(u)}`}</p></div><div class="mk-det__a">${acts}</div></div>
      <div class="mk-det__c"><div><h3>${wsp ? 'El mensaje' : 'Los anuncios'}</h3>${muestra}</div>
      <div><h3>Hasta la venta</h3><ol class="mk-pasos">${pasos.map(([t, n]) => `<li><span>${t}</span><b>${n}</b><span class="barra mk-barra" style="--va:${n / u.personas * 100}%"></span></li>`).join('')}</ol></div></div>
      <dl class="mk-plata"><div><dt>Vendiste</dt><dd>${enteros(suma(v, (x) => x.monto))}</dd></div><div><dt>${F.t ? 'Su parte del gasto' : 'Gastaste'}</dt><dd>${falta ? 'Falta anotar' : enteros(q.gasto)}</dd></div>${falta || !v.length ? '' : `<div><dt>Costó cada venta</dt><dd>${S(q.porVenta)}</dd></div>`}</dl></section>`;
  }
  function envios(xs, r) {
    const us = CAMP_MKT.filter((c) => c.envio).map((c) => ({ c, xs: xs.filter((x) => x.c === c.id) })).filter((e) => e.xs.length).sort((a, b) => a.c.envio.d - b.c.envio.d);
    const el = us.find((e) => e.c.id === SEL) || us[0], n = (e) => e.xs.filter(compro).length, max = Math.max(1, ...us.map(n)); SEL = el.c.id;
    return `<div class="dbody mk-dos"><section class="bloque" aria-label="Envíos"><ul class="mk-envios">${us.map((e) => `<li style="--q:var(${e.c.q})"><button type="button" data-sel="${e.c.id}"${e === el ? ' aria-current="true"' : ''}>${dibEnvio(e.c)}<span class="mk-envios__n"><b>${e.c.n}</b><small>${queEs(e.c.envio)}</small></span><span class="mk-envios__v"><b>${plural(n(e), 'venta', 'ventas')}</b><i><u style="width:${n(e) / max * 100}%"></u></i></span></button></li>`).join('')}</ul></section>${unEnvio(el.c, el.xs, r)}</div>`;
  }
  // La barra llena es el plazo de la sucursal, como «Le quedan» en Leads
  function espera(xs) {
    const es = esperas(xs);
    return `<section class="bloque" aria-labelledby="t-espera"><h2 id="t-espera" class="mk-h2">Primera respuesta${es.length ? `<small>Plazo, ${es[0].tope} min</small>` : ''}</h2><ul class="mk-esperas"><li><span>El bot</span><b>${prom(xs, 'bot')} segundos</b></li>${es.map((e) => `<li${e.tarde ? ' class="tarde"' : ''}><span>${SUCURSALES[e.t]}</span><i><u style="width:${Math.min(100, e.min / e.tope * 100)}%"></u></i><b>${minutos(e)}</b></li>`).join('')}</ul></section>`;
  }
  function detalle(xs, r) {
    const f = actual(), [q, id] = VER, p = quien(q, id, xs), c = q === 'c' && id && id !== ENVIOS ? camp(id) : null, est = c && estadoDe(c), tarde = q === 't' && esperas(xs).some((e) => e.tarde), sinGasto = id === ENVIOS && PUEDE('editar') && cuentas(xs, r, f).faltan[0];
    const falta = c && faltaGasto(c, r, F.k), acts = !q ? btn('Exportar', 'exportar') : sinGasto ? btn('Anotar gasto', `gasto="${sinGasto.id}"`, 'pri') : c && PUEDE('editar') ? btn(falta ? 'Anotar gasto' : 'Corregir gasto', `gasto="${id}"`, falta ? 'pri' : 'sec') : tarde && PUEDE('repartir') ? '<a class="btn btn--pri" href="web-leads.html">Repartir sus leads</a>' : '';
    const que = [delAl(r), q !== 'k' && F.k && CANALES[F.k][0], q !== 't' && F.t && SUCURSALES[F.t]].filter(Boolean).join(', ');
    return `<header class="head"><button class="bola bola--lisa" type="button" data-volver aria-label="Volver a Resultados">${linea(ICONOS.atras)}</button><h1 id="titulo">${p.n}</h1>${est && est[0] !== 'activa' ? `<span class="estado estado--${est[0]}">${est[1]}</span>` : ''}<p class="mk-que">${que}</p><div class="head__acts">${acts}</div></header>
      <div class="panel mk-ficha">${resumen(xs, r, f, false)}${id === ENVIOS ? envios(xs, r) : `<div class="dbody">${camino(xs, p.q)}${!q ? espera(xs) : tabla(q === 'k' ? 'c' : 'k', xs)}</div>`}</div>`;
  }

  // ---------- Pantalla ----------
  const campo = (id, t, dentro) => `<label class="campo"><span class="campo__label">${t}</span>${dentro}${aviso(id)}</label>`;
  const fecha = (id, t, v) => campo(id, t, `<input type="text" inputmode="numeric" placeholder="dd/mm/aaaa" maxlength="10" autocomplete="off" id="${id}" data-campo="${id}" aria-describedby="falta-${id}" value="${v}">`);
  const elige = (id, t, todos, xs, v) => `<label class="campo"><span class="campo__label">${t}</span><span class="sel"><select id="${id}"><option value="">${todos}</option>${xs.map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${n}</option>`).join('')}</select></span></label>`;
  const filtrado = () => !!(F.k || F.t || PER === 'otro');
  function filtro(r) {
    return `<details class="filtro${filtrado() ? ' filtro--con' : ''}" id="filtro"><summary class="bola" aria-label="Filtrar">${linea(ICONOS.filtrar)}</summary><div class="flota" role="search" aria-label="Filtros de resultados">
      ${elige('f-canal', 'Canal', 'Todos', ORDEN.map((k) => [k, CANALES[k][0]]), F.k)}${elige('f-suc', 'Sucursal', 'Todas', Object.entries(SUCURSALES), F.t)}
      <div class="dos">${fecha('f-de', 'Desde', fechaCorta(isoDe(r[0])))}${fecha('f-a', 'Hasta', fechaCorta(isoDe(r[1])))}</div>
      <button class="btn btn--sec" type="button" data-limpiar id="f-limpiar"${filtrado() ? '' : ' hidden'}>Limpiar filtros</button></div></details>`;
  }
  const periodos = (r) => PERIODOS.map(([k, n]) => `<button type="button" data-per="${k}"${k === PER ? ' aria-current="true"' : ''}>${n}</button>`).join('') + (PER === 'otro' ? `<button type="button" data-otro aria-current="true">${delAl(r)}</button>` : '');
  const elegido = () => { const xs = [F.k && CANALES[F.k][0], F.t && SUCURSALES[F.t]].filter(Boolean); return xs.length ? `Solo ${xs.join(', ')}` : ''; };
  const cuerpo = (r, xs) => cfg.error ? `<section class="panel" role="alert">${vacio('sinRed', 'No se pudieron cargar los resultados', 'Revisa la conexión y vuelve a intentarlo.', btn('Reintentar', 'reintentar', 'pri')).replace('bola--suave', 'bola--falla')}</section>`
    : cfg.vacio ? `<section class="panel">${vacio('campanas', 'Todavía no hay resultados', 'Crea la primera campaña y copia su enlace en tus anuncios.', '<a class="btn btn--pri" href="web-campanas.html?vista=nueva">Nueva campaña</a>')}</section>`
    : !xs.length ? `<section class="panel">${vacio('buscar', 'Nadie escribió en estas fechas', 'Prueba con otro filtro.', btn('Limpiar filtros', 'limpiar', 'pri'))}</section>`
    : `<div class="panel mk-panel">${resumen(xs, r, F, true)}${listaDe(r)}</div>`;
  function pintar(enfocar) {
    const r = rango(), xs = personas(r, actual());
    $('#main').innerHTML = VER && xs.length ? detalle(xs, r) : `<header class="head"><h1>Resultados</h1>${cfg.error || cfg.vacio ? '' : `<div class="segmentos" role="group" aria-label="Fechas" id="periodos">${periodos(r)}</div>
      <p class="mk-que" id="elegido">${elegido()}</p><div class="head__acts">${filtro(r)}${SIMPLE ? btn('Exportar', 'exportar') : PUEDE('editar') ? btn('Anotar gasto', 'gasto', 'pri') : ''}</div>`}</header><div id="cuerpo">${cuerpo(r, xs)}</div>`;
    if (enfocar) { const el = $(enfocar); if (el) el.focus(); }
  }
  // Al mover un filtro cambia todo menos el propio filtro: así no se cierra ni se pierde el cursor
  function alFiltrar() {
    const r = rango(); $('#cuerpo').innerHTML = cuerpo(r, personas(r)); $('#periodos').innerHTML = periodos(r); $('#elegido').textContent = elegido();
    $('#filtro').classList.toggle('filtro--con', filtrado()); $('#f-limpiar').hidden = !filtrado();
  }
  let reloj = 0;
  const avisar = (t) => { const a = $('#aviso'); a.innerHTML = `${linea(ICONOS.listo)}${t}`; a.hidden = false; clearTimeout(reloj); if (!cfg.tocar) reloj = setTimeout(() => { a.hidden = true; }, 5000); };

  // ---------- Fechas escritas como en Campañas: dd/mm/aaaa ----------
  const isoDmy = (s) => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s.trim()); if (!m) return null; const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`, t = new Date(`${iso}T00:00:00Z`); return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === iso ? iso : null; };
  const malaFecha = (de, a, x, y) => { const [i, f] = [isoDmy(x), isoDmy(y)], una = (v, iso, t) => !v.trim() ? t : !iso ? 'Escríbela así: 07/03/2027.' : dia(iso) > HOY_N ? 'Ese día todavía no llega.' : '';
    return [[de, una(x, i, 'Pon desde qué día.')], [a, una(y, f, 'Pon hasta qué día.') || (i && dia(f) < dia(i) ? 'Tiene que ser después del primer día.' : '')]]; };
  function filtrar() {
    F.k = $('#f-canal').value || null; F.t = $('#f-suc').value || null;
    const x = $('#f-de').value, y = $('#f-a').value, fs = malaFecha('f-de', 'f-a', x, y); fs.forEach(([id, t]) => senalar(id, t));
    if (fs.every(([, t]) => !t)) { const n = [dia(isoDmy(x)), dia(isoDmy(y))], r = rango(); if (n[0] !== r[0] || n[1] !== r[1]) { OTRAS = n; PER = 'otro'; } }
    alFiltrar();
  }

  // ---------- Ventana del gasto: se guarda junto para todos los canales de la campaña; g = fila que se corrige ----------
  let D = null, VOLVER = '';
  const cerrar = () => { $('#dlg').hidden = true; $('#main').inert = $('#riel').inert = false; D = null; const el = VOLVER && $(VOLVER); if (el) el.focus(); };
  function mostrar(html, foco) { $('#dlg').innerHTML = html; $('#dlg').hidden = false; $('#main').inert = $('#riel').inert = true; const el = $(foco, $('#dlg')); if (el) el.focus(); }
  const conAnuncio = () => CAMP_MKT.filter((c) => c.id && !(c.envio && c.envio.tipo === 'wsp')), nombreDe = (c) => c.envio ? `Anuncios, ${c.n}` : c.n, todo = [0, HOY_N];
  const anotados = (id) => { const m = new Map(); GASTOS.filter((g) => g[0] === id).forEach((g) => { const k = `${g[2]} ${g[3]}`; m.set(k, [...(m.get(k) || []), g]); }); return [...m.values()].sort((a, b) => b[0][2].localeCompare(a[0][2])); };
  // Días seguidos sin anotar: es lo que se propone al abrir
  function hueco(c) { const [a, b] = diasDe(c, todo), libre = (d) => Object.keys(c.can).some((k) => !cubre(c.id, k, d)); let i = a; while (i <= b && !libre(i)) i += 1; if (i > b) return null; let f = i; while (f < b && libre(f + 1)) f += 1; return [i, f]; }
  // op = qué fechas: 'falta', el número de un gasto ya anotado o 'otras'
  function abrirGasto(id, pon = null, op = null, foco = '') {
    const c = camp(id || (conAnuncio().find((x) => hueco(x)) || conAnuncio()[0]).id), h = hueco(c), ya = anotados(c.id), que = op || (pon && 'de' in pon ? 'otras' : h ? 'falta' : ya.length ? '0' : 'otras'), g = /^\d/.test(que) ? ya[que] : null, p = pon || {};
    D = { c, g, que, h, ya, de: p.de || (g ? fechaCorta(g[0][2]) : que === 'falta' ? fechaCorta(isoDe(h[0])) : ''), a: p.a || (g ? fechaCorta(g[0][3]) : que === 'falta' ? fechaCorta(isoDe(h[1])) : ''), m: Object.fromEntries(Object.keys(c.can).map((k) => [k, p[k] || (g ? ((g.find((x) => x[1] === k) || [])[4] / 100 || 0).toFixed(2) : '')])) };
    verGasto(foco || (que === 'otras' ? '#de' : `#g-${Object.keys(c.can)[0]}`));
  }
  function verGasto(foco) {
    const { c, g, que, h, ya } = D, op = (v, t) => `<option value="${v}"${v === que ? ' selected' : ''}>${t}</option>`;
    mostrar(caja(g ? 'Corregir gasto' : 'Anotar gasto', `<div class="mk-gasto">
      <label class="campo"><span class="campo__label">Campaña</span><span class="sel"><select id="g-camp">${conAnuncio().map((x) => `<option value="${x.id}"${x === c ? ' selected' : ''}>${nombreDe(x)}</option>`).join('')}</select></span></label>
      <label class="campo"><span class="campo__label">Fechas</span><span class="sel"><select id="g-que">${h ? op('falta', `${delAl(h)}, falta anotar`) : ''}${ya.map((x, i) => op(String(i), `${delAl([dia(x[0][2]), dia(x[0][3])])}, ya anotado`)).join('')}${op('otras', 'Otras fechas')}</select></span></label>
      ${que === 'otras' ? `<div class="dos">${fecha('de', 'Desde', D.de)}${fecha('a', 'Hasta', D.a)}</div>` : ''}
      <fieldset><legend class="campo__label">Gasto en cada canal</legend>${Object.keys(c.can).map((k) => `<div class="mk-monto">${sello(k)}<label for="g-${k}">${CANALES[k][0]}</label><span class="monto"><span aria-hidden="true">S/</span><input type="text" inputmode="decimal" maxlength="10" autocomplete="off" id="g-${k}" data-campo="g-${k}" aria-describedby="falta-g-${k}" value="${D.m[k]}"></span>${aviso(`g-${k}`)}</div>`).join('')}<p class="mk-suma">Total <b id="g-suma"></b></p></fieldset>
      </div>${actos('Guardar')}`), foco);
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
    cerrar(); pintar(VOLVER); if (document.activeElement === document.body) $('.mk-det [data-gasto], [data-volver], .head [data-gasto]').focus(); avisar(`${g ? 'Gasto corregido' : 'Gasto anotado'}: ${total}.`);
  }

  // ---------- Acciones ----------
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'), d = b && b.dataset, f = $('#filtro');
    if (e.target.id === 'dlg') return cerrar();
    if (f && f.open && !f.contains(e.target)) f.open = false;
    if (!d) return undefined;
    if ('ok' in d) return guardarGasto();
    if ('cerrar' in d) return cerrar();
    if ('per' in d) { PER = d.per; return pintar(`[data-per="${PER}"]`); }
    if ('otro' in d) { f.open = true; return $('#f-de').focus(); }
    if ('tab' in d) { TAB = d.tab; return pintar(`[data-tab="${TAB}"]`); }
    if ('abre' in d) { VER = [d.abre, d.id || '']; return pintar('[data-volver]'); }
    if ('volver' in d) { const [q, id] = VER; VER = null; SEL = ''; return pintar(q ? `[data-abre="${q}"][data-id="${id}"]` : '[data-abre=""]'); }
    if ('limpiar' in d) { PER = '30'; F.k = F.t = null; return pintar('[data-per="30"]'); }
    if ('sel' in d) { SEL = d.sel; return pintar(`[data-sel="${SEL}"]`); }
    if ('gasto' in d) { VOLVER = b.closest('.mk-det') ? '.mk-det [data-gasto]' : '.head [data-gasto]'; return abrirGasto(d.gasto); }
    if ('exportar' in d) return avisar('Archivo listo, sin nombres ni teléfonos.');
    if ('reintentar' in d) location.search = '?vista=resultados';
    return undefined;
  });
  document.addEventListener('change', (e) => { const el = e.target;
    if (el.id === 'g-camp') abrirGasto(el.value, null, null, '#g-camp');
    if (el.id === 'g-que') abrirGasto(D.c.id, D.g || /^\d/.test(el.value) ? null : { ...D.m }, el.value, el.value === 'otras' ? '' : '#g-que');
    if (el.closest('#filtro')) filtrar(); });
  document.addEventListener('input', (e) => { const id = e.target.id; if (!D) return;
    if (id === 'de' || id === 'a') D[id] = e.target.value; else if (id.startsWith('g-') && e.target.dataset.campo) { D.m[id.slice(2)] = e.target.value; sumar(); } });
  document.addEventListener('keydown', (e) => {
    const f = $('#filtro');
    if (e.key === 'Escape') { if (D) cerrar(); else if (f && f.open) { f.open = false; $('summary', f).focus(); } }
    if (e.key === 'Enter' && e.target.matches('#dlg input')) $('#dlg [data-ok]').click();
  });

  pintar();
  if (cfg.filtro) { $('#filtro').open = true; if (cfg.pon) { [$('#f-de').value, $('#f-a').value] = cfg.pon; filtrar(); } }
  if (cfg.dlg) { VOLVER = '.head [data-gasto]'; abrirGasto(cfg.camp, cfg.pon, cfg.corrige); if (cfg.tocar) $('#dlg [data-ok]').click(); }
}
