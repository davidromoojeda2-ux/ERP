// Comisiones (RF-REM-04 a 07 y 12). Usa admin.js, catalogo-datos.js, catalogo-dibujos.js, base.js, taller.js, pos-dibujos.js y comisiones-datos.js.
{
  const VISTAS = {
    'comisiones': { sel: 'dramos', titulo: 'Comisiones' },
    'llego-a-la-meta': { sel: 'aquispe', titulo: 'Llegó a la meta' },
    'sin-meta': { sel: 'raguilar', titulo: 'Sin meta' },
    'tecnico': { sel: 'ktorres', titulo: 'Técnico' },
    'una-tienda': { t: 'SIS', titulo: 'Solo una tienda' },
    'mes-anterior': { mes: '2027-06', sel: 'aquispe', titulo: 'Junio, ya pagado' },
    'supervisor': { yo: 'atorres', titulo: 'Supervisor' },
    'recursos-humanos': { yo: 'rmedina', sel: 'dramos', titulo: 'Recursos humanos' },
    'gerente': { yo: 'rbenavides', sel: 'dramos', titulo: 'Gerente' },
    'vacio': { mes: '2027-08', titulo: 'Mes sin ventas' },
    'error': { error: true, titulo: 'No cargó' },
    'mas-ventas': { sel: 'dramos', pag: 1, titulo: 'Más ventas suyas' },
    'solo-por-confirmar': { sel: 'aquispe', f: 'espera', titulo: 'Solo por confirmar' },
    'solo-devoluciones': { sel: 'dramos', f: 'dev', titulo: 'Solo devoluciones' },
    'venta': { sel: 'dramos', doc: 'B001-004512', titulo: 'Una venta, entre dos' },
    'venta-devuelta': { sel: 'dramos', doc: 'BC01-000031', titulo: 'Venta devuelta' },
    'venta-sin-internet': { sel: 'dramos', doc: 'C901-000188', titulo: 'Venta por confirmar' },
    'venta-al-credito': { sel: 'aquispe', doc: 'F001-000231', titulo: 'Venta al crédito' },
    'venta-con-descuento': { sel: 'dramos', toca: (v) => v.lin.some((x) => x.desc > 10 && x.id !== 'go4'), titulo: 'Venta con mucho descuento' },
    'arreglo-en-garantia': { sel: 'ktorres', toca: (v) => v.lin[0].gar, titulo: 'Arreglo en garantía' },
    'metas': { dlg: 'metas', titulo: 'Poner las metas' },
    'metas-mas': { dlg: 'metas', sube: 10, titulo: 'Metas, 10 % más' },
    'metas-supervisor': { yo: 'atorres', dlg: 'metas', titulo: 'Metas de su tienda' },
    'metas-mal': { dlg: 'metas', pon: { dramos: '60 mil' }, tocar: true, titulo: 'Metas, un número mal puesto' },
    'metas-guardadas': { dlg: 'metas', pon: { raguilar: '35000' }, tocar: true, titulo: 'Metas guardadas' },
    'reglas': { reglas: true, titulo: 'Reglas' },
    'reglas-cambiadas': { reglas: true, cambia: { pct: '2', tope: '3000' }, titulo: 'Reglas, cambiando' },
    'reglas-ganancia': { reglas: true, cambia: { base: 'ganancia' }, titulo: 'Reglas, sobre la ganancia' },
    'reglas-falta': { reglas: true, cambia: { tope: '', pct: '' }, tocar: true, titulo: 'Reglas, faltan datos' },
    'reglas-agregar': { reglas: true, dlg: 'otro', titulo: 'Agregar un porcentaje' },
    'reglas-agregar-falta': { reglas: true, dlg: 'otro', tocar: true, titulo: 'Agregar, faltan datos' },
    'reglas-guardar': { reglas: true, cambia: { pct: '2' }, tocar: true, titulo: 'Guardar reglas' },
    'reglas-guardar-fecha-mal': { reglas: true, cambia: { pct: '2' }, tocar: true, fecha: '2027-07-15', titulo: 'Guardar, fecha que ya pasó' },
    'reglas-guardadas': { reglas: true, cambia: { pct: '2' }, tocar: true, fecha: '', titulo: 'Reglas guardadas' },
    'reglas-anteriores': { reglas: true, dlg: 'antes', titulo: 'Reglas anteriores' },
    'reglas-solo-mirar': { yo: 'rbenavides', reglas: true, titulo: 'Reglas, solo mirar' },
  };
  const cfg = abrirVista(VISTAS, 'comisiones');
  const YO = USUARIOS.find((x) => x.u === (cfg.yo || 'eparedes')), PUEDE = (a) => permsDe(YO).has(`personal.${a}`), TODO = PUEDE('ver'), METE = PUEDE('metas') || permsDe(YO).has('ventas.metas');
  const MIAS = YO.asig[0][1] === '*' ? Object.keys(SUCURSALES) : YO.asig[0][1].split(' ');
  // Quien no tiene Personal llega desde Ventas y ve solo su tienda (commission:read:branch)
  DESTINOS.personal = 'web-personal.html'; DESTINOS.ventas = 'web-comisiones.html';
  $('#riel').innerHTML = riel(YO, PERFIL[YO.asig[0][0]].n, TODO ? 'personal' : 'ventas');

  let MES = cfg.mes || '2027-07', TIE = cfg.t || (MIAS.length > 1 ? '' : MIAS[0]), SEL = cfg.sel || '', F = cfg.f || '', PAG = cfg.pag || 0, VENTA = null, HECHO = '', E = null, ENROJO = false;
  const cara = (n) => `<span class="cara">${CARAS[n] ? retrato(n) : linea(ICONOS.persona)}</span>`;
  const cerrado = () => MES < '2027-07', mes = () => NOMBRE_MES[MES];
  const pestanas = (yo) => TODO ? `<nav class="segmentos" aria-label="Personal"><a href="web-personal.html">Colaboradores</a>${[['', 'Comisiones'], ['1', 'Reglas']].map(([k, n]) => `<button type="button" data-pes="${k}"${!!k === !!yo ? ' aria-current="page"' : ''}>${n}</button>`).join('')}<a href="web-sueldos.html">Sueldos</a><a href="web-adelantos.html">Adelantos</a></nav>` : '';
  const elige = (id, dice, xs, v) => `<span class="sel"><select id="${id}" data-campo="${id}" aria-label="${dice}" aria-describedby="falta-${id}">${xs.map(([k, n]) => `<option value="${k}"${String(k) === String(v) ? ' selected' : ''}>${n}</option>`).join('')}</select></span>`;

  // ---------- La carrera hacia la meta ----------
  const gente = () => VENDEDORES.filter((q) => (TIE ? q.t === TIE : MIAS.includes(q.t)) && (!q.entro || q.entro.slice(0, 7) <= MES)).map((q) => ({ ...q, ...cuentas(q.id, MES) })).filter((q) => q.xs.length || q.meta).sort((a, b) => !a.meta - !b.meta || b.va - a.va);
  const carril = (q) => `<span class="cr-carril${q.va >= 1 ? ' cr-carril--si' : ''}" style="--p:${(q.meta ? Math.min(q.va / LARGO, 1) : 0).toFixed(4)}">${q.meta ? '<i></i>' : ''}${cara(q.n)}</span>`;
  const fila = (q) => `<div class="table__row fila${q.id === SEL ? ' table__row--sel' : ''}" data-g="${q.id}" data-va="${Math.floor(q.va * 100)}" role="button" tabindex="0" aria-pressed="${q.id === SEL}" aria-label="${q.n}, ${q.meta ? `${Math.floor(q.va * 100)} % de su meta` : 'sin meta'}, ganó ${S(q.gano)}">
      <div><div class="cell-main">${q.n}</div><div class="cell-sub">${q.taller ? 'Taller, ' : ''}${SUCURSALES[q.t]}</div></div>${carril(q)}<div class="num cr-gano">${S(q.gano)}</div></div>`;
  function resumen(xs) {
    const v = xs.reduce((s, q) => s + (q.taller ? 0 : q.vendio), 0), todo = xs.reduce((s, q) => s + q.vendio, 0), g = xs.reduce((s, q) => s + q.gano + (cerrado() ? q.premio : 0), 0), si = xs.filter((q) => q.va >= 1).length;
    const fijo = Object.entries(FIJOS).filter(([k]) => !TIE || k === TIE).reduce((s, [, m]) => s + m, 0);
    const uno = (i, k, n, c) => `<div class="cr-res__${c}"><span class="ico">${linea(ICONOS[i])}</span><dt>${k}</dt><dd>${n}</dd></div>`;
    return `<dl class="cr-res">${uno('vender', 'Vendieron sin IGV', enteros(v / 100), 'a')}${uno('comisiones', 'Ganaron', S(g), 'b')}${TODO ? uno('personal', 'Sueldos de cada S/ 100', S(Math.round((fijo + g) / todo * 10000)), 'c') : uno('meta', 'Llegaron a su meta', `${si} de ${xs.filter((q) => q.meta).length}`, 'c')}</dl>`;
  }
  ICONOS.devuelta = '<path d="M8 18H31A10 10 0 0 1 31 38H16M16 9L7 18L16 27"/>'; ICONOS.bandera = '<path d="M12 43V6M12 8H38L31 17L38 26H12"/>';
  const hecho = () => HECHO ? `<p class="hecho" role="status">${linea(ICONOS.listo)}${HECHO}</p>` : '';

  // ---------- La ficha: cuánto ganó, su meta y sus ventas. Tocar una venta la abre ahí mismo ----------
  const TAM = 5, FV = { '': () => true, espera: POR_CONFIRMAR, dev: (v) => v.est === 'dev' };
  const suyas = () => cuentas(SEL, MES).xs.filter(FV[F]);
  function metaDe(q) {
    const falta = enteros(q.meta - q.vendio / 100), t = reglaDe(`${MES}-28`).tramos[0];
    if (!q.meta) return '<p class="cr-meta cr-meta--no">No tiene meta este mes.</p>';
    if (q.va >= 1) return `<p class="cr-meta cr-meta--si"><b>¡Llegó a su meta!</b>${q.premio ? `${cerrado() ? 'Ganó' : 'Gana'} ${S(q.premio)} más${cerrado() ? '' : ' al cerrar el mes'}.` : `Era de ${enteros(q.meta)}.`}</p>`;
    return `<p class="cr-meta"><b>${cerrado() ? 'Le faltó' : 'Le falta'} ${q.taller ? 'cobrar' : 'vender'} ${falta}</b>${t && !cerrado() ? `Si llega a su meta, gana ${t[1]} % más.` : `Su meta era ${enteros(q.meta)}.`}</p>`;
  }
  const venta = (v, q) => { const con = v.con.find(([k]) => k !== q.id); return `<button class="cr-venta" type="button" data-v="${v.id}">${dibujoDe(v.lin[0])}<span><b class="cell-main">${titulo(v)}</b><small>${v.est ? ESTADOS[v.est] : `${cuando(v)}${con ? `, con ${nombre1(VENDE[con[0]])}` : ''}`}</small></span><em class="cr-gano${v.est ? ` cr-gano--${v.est}` : ''}">${S(ganaVenta(v, q.id))}</em></button>`; };
  function abierta(v, q) {
    const R = reglaDe(v.de ? v.de[1] : v.f), g = ganaVenta(v, q.id), parte = parteDe(v, q.id), otro = v.con.find(([k]) => k !== q.id);
    return `<div class="cr-abierta"><header>${bola('atras', 'Volver a sus ventas', 'data-salir')}<h3>${v.doc}<small>${cuando(v)}</small></h3><b class="cr-gano${g < 0 ? ' cr-gano--dev' : ''}">${S(g)}</b></header>
      ${v.est ? `<p class="nota" role="note">${v.est === 'dev' ? `La vendió el ${fechaLarga(v.de[1])} y la devolvieron. Por eso se le descuenta.` : v.est === 'credito' ? `Lo gana cuando ${v.cli} pague. Tiene hasta el ${fechaLarga(v.vence)}.` : 'Se vendió sin internet. Lo gana cuando la caja se conecte.'}</p>` : ''}
      <ul class="cr-lin">${v.lin.map((x) => `<li>${dibujoDe(x)}<span><b>${x.n}</b><small>${porQue(x, R, q)}</small></span><em>${S(Math.round(ganaLinea(x, R, q)))}</em></li>`).join('')}</ul>
      ${otro ? `<p class="cr-parte">${cara(VENDE[otro[0]].n)}<span>La vendió con ${VENDE[otro[0]].n}. Le toca ${parte === 50 ? 'la mitad' : `${parte} %`}.</span></p>` : ''}</div>`;
  }
  function ficha(q) {
    if (cfg.doc || cfg.toca) { VENTA = q.xs.find(cfg.toca || ((v) => v.doc === cfg.doc)); cfg.doc = cfg.toca = null; }
    const xs = q.xs.filter(FV[F]), { filas, pie } = pagina(xs, PAG, TAM), filtro = (k, n, c) => c ? `<button class="filtro" type="button" data-f="${k}" aria-pressed="${k === F}">${n}<b>${S(c)}</b></button>` : '';
    return `<div class="cr-yo${q.va >= 1 ? ' cr-yo--si' : ''}"><span class="cr-aro" style="--p:${Math.min(q.va, 1).toFixed(3)}">${cara(q.n)}</span><div><h2>${q.n}</h2><small>${q.taller ? 'Cobró' : 'Vendió'} ${enteros(q.vendio / 100)}</small><p>Ganó en ${mes()}<b>${S(q.gano)}</b></p></div></div>${metaDe(q)}
      ${VENTA ? abierta(VENTA, q) : `${q.espera || q.dev ? `<div class="cr-filtros" role="group" aria-label="Ver solo">${filtro('espera', 'Por confirmar', q.espera)}${filtro('dev', 'Devoluciones', q.dev)}</div>` : ''}
      <div class="cr-suyas" role="group" aria-label="${q.taller ? 'Sus arreglos' : 'Sus ventas'}">${filas.map((v) => venta(v, q)).join('')}</div>${pie ? `<div class="foot"><span>${PAG * TAM + 1} a ${Math.min(xs.length, (PAG + 1) * TAM)} de ${xs.length} ${q.taller ? 'arreglos' : 'ventas'}</span>${pie}</div>` : ''}`}`;
  }
  function pintarLista() {
    const xs = gente().filter((q) => q.xs.length); if (!xs.some((q) => q.id === SEL)) { SEL = xs.length ? xs[0].id : ''; VENTA = null; }
    const tiendas = MIAS.length > 1 ? elige('tie', 'Tienda', [['', 'Todas las tiendas'], ...MIAS.map((k) => [k, SUCURSALES[k]])], TIE) : '';
    $('#main').innerHTML = `<header class="head"><h1>Comisiones</h1>${pestanas()}<div class="head__acts">${elige('mes', 'Mes', Object.entries(NOMBRE_MES).map(([k, n]) => [k, `${n[0].toUpperCase()}${n.slice(1)} 2027`]), MES)}${tiendas}${METE ? '<button class="btn btn--papel" type="button" data-metas>Metas de agosto</button>' : ''}</div></header>
      ${cfg.error ? `<section class="panel">${vacio('sinRed', 'No pudimos cargar las comisiones', 'Revisa la conexión y vuelve a intentar.', '<button class="btn btn--pri" type="button" data-reintentar>Volver a intentar</button>')}</section>`
        : !xs.length ? `<section class="panel">${vacio('comisiones', `Todavía no hay ventas en ${mes()}`, 'Las comisiones salen solas con cada venta.', '<button class="btn btn--pri" type="button" data-julio>Ver julio</button>')}</section>`
          : `<div class="body"><div class="izq"><section class="table cr-lista" aria-label="Vendedores">${hecho() || resumen(xs)}<div class="table__row table__row--head"><span>Vendedor</span><span class="cr-linea"><b>${linea(ICONOS.bandera)}Meta</b></span><span class="num">Ganó</span></div>${xs.map(fila).join('')}</section></div>
            <aside class="side cr-side" aria-label="Vendedor">${ficha(xs.find((q) => q.id === SEL))}</aside></div>`}`;
  }

  // ---------- Reglas ----------
  const viene = () => REGLAS.find((r) => r.desde > EL_DIA);
  const numero = (t) => /^\d{1,6}([.,]\d{1,2})?$/.test(String(t).trim()) ? Number(String(t).trim().replace(',', '.')) : null;
  const TIPO_D = { cat: 'Categoría', marca: 'Marca', prod: 'Producto' };
  const dibujoD = ([t, k]) => t === 'cat' ? ico(k) : t === 'prod' ? ico(PRODUCTOS.find((p) => p.id === k).cat) : `<span class="ico ico--marca">${esc(k[0])}</span>`;
  // E = lo que se está cambiando, con los números tal como se escriben. prueba = el ejemplo de abajo
  function abrirReglas() {
    const r = viene() || reglaDe(EL_DIA);
    E = { base: r.base, distintos: r.distintos.map((d) => [d[0], d[1], String(d[2])]), hayDesc: !!r.descuento, desde: String(r.descuento ? r.descuento[0] : 10), parte: r.descuento ? r.descuento[1] : 50, hayTramo: !!r.tramos.length, tramos: r.tramos.length ? r.tramos.map((t) => t.map(String)) : [['100', '25']],
      hayTope: r.tope !== null, tope: r.tope ? String(r.tope / 100) : '', credito: r.credito, hayGar: r.garantia !== null, gar: r.garantia ? String(r.garantia / 100) : '', avisa: r.avisa, prueba: { x: OFERTA.findIndex((o) => o.id === 'ip15'), desc: 0, q: 'dramos' } };
    ENROJO = false;
  }
  const escrita = () => ({ desde: '', quien: YO.n, base: E.base, distintos: E.distintos.map(([t, k, p]) => [t, k, numero(p) || 0]), descuento: E.hayDesc ? [numero(E.desde), Number(E.parte)] : null, tramos: E.hayTramo ? E.tramos.map(([a, b]) => [numero(a), numero(b)]) : [],
    tope: E.hayTope ? Math.round(numero(E.tope) * 100) : null, credito: E.credito, garantia: E.hayGar ? Math.round(numero(E.gar) * 100) : null, avisa: E.avisa });
  // Qué cambia de una versión a otra, dicho en una frase cada cosa
  function cambios(a, b) {
    const de = (r, d) => r.distintos.find((x) => x[0] === d[0] && x[1] === d[1]), p = (n) => n ? pctTxt(n) : 'no paga', xs = [];
    if (a.base !== b.base) xs.push(b.base === 'ganancia' ? 'Se calcula sobre la ganancia' : 'Se calcula sobre la venta');
    b.distintos.forEach((d) => { const x = de(a, d); if (!x) xs.push(`${nombreDistinto(d)}: ${p(d[2])}`); else if (x[2] !== d[2]) xs.push(`${nombreDistinto(d)}: de ${p(x[2])} a ${p(d[2])}`); });
    a.distintos.filter((d) => !de(b, d)).forEach((d) => xs.push(`${nombreDistinto(d)}: el porcentaje de cada uno`));
    const dif = (k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]);
    if (dif('descuento')) xs.push(b.descuento ? `Con más de ${b.descuento[0]} % de descuento, gana ${b.descuento[1] === 50 ? 'la mitad' : b.descuento[1] ? `el ${b.descuento[1]} %` : 'nada'}` : 'El descuento ya no baja la comisión');
    if (dif('tramos')) xs.push(b.tramos.length ? b.tramos.map(([m, g]) => `Al ${m} % de la meta, ${g} % más`).join('. ') : 'La meta ya no da premio');
    if (dif('tope')) xs.push(b.tope ? `Tope de ${S(b.tope)} al mes` : 'Sin tope al mes');
    if (dif('credito')) xs.push(b.credito ? 'Al crédito, gana cuando el cliente paga' : 'Al crédito, gana al vender');
    if (dif('garantia')) xs.push(b.garantia === null ? 'Los arreglos en garantía no pagan' : `Arreglo en garantía: ${S(b.garantia)}`);
    if (dif('avisa')) xs.push(b.avisa ? 'La caja avisa cuánto ganó' : 'La caja no avisa cuánto ganó');
    return xs;
  }
  const vigente = () => viene() || reglaDe(EL_DIA), hayCambios = () => faltanR().every(([, t]) => !t) && cambios(vigente(), escrita()).length > 0;
  const cajita = (id, v, unidad, dice, antes = false) => `<span class="cr-caj${antes ? ' cr-caj--s' : ''}">${antes ? `<i aria-hidden="true">${unidad}</i>` : ''}<input type="text" inputmode="decimal" maxlength="7" autocomplete="off" id="${id}" data-campo="${id}" aria-label="${dice}" aria-describedby="falta-${id}" value="${esc(v)}">${antes ? '' : `<i aria-hidden="true">${unidad}</i>`}</span>`;
  const PARTES = [[75, 'tres cuartos'], [50, 'la mitad'], [25, 'la cuarta parte'], [0, 'nada']];
  function regla(id, texto, on, dentro = '', sub = '', junto = '') {
    if (!PUEDE('sueldos')) return `<div class="cr-regla"><div class="cr-regla__t"><span>${texto}</span><b>${on ? 'Sí' : 'No'}</b></div>${on && sub ? `<p>${sub}</p>` : ''}</div>`;
    return `<div class="cr-regla"><div class="cr-regla__t"><label for="${id}">${texto}</label>${on ? junto : ''}<input class="tog" type="checkbox" role="switch" id="${id}"${on ? ' checked' : ''}></div>${on && dentro ? `<div class="cr-regla__d">${dentro}</div>` : ''}</div>`;
  }
  function pintarReglas(enfocar) {
    const edita = PUEDE('sueldos'), r = vigente(), v = viene();
    const lista1 = E.distintos.map((d, i) => `<li>${dibujoD(d)}<span><b>${esc(nombreDistinto(d))}</b><small>${TIPO_D[d[0]]}${edita && numero(d[2]) === 0 ? ', no paga comisión' : ''}</small></span>${edita ? `${cajita(`d${i}`, d[2], '%', `Porcentaje de ${nombreDistinto(d)}`)}${bola('eliminar', `Quitar ${nombreDistinto(d)}`, `data-quitar="${i}"`, 'bola--lisa cr-quita')}${aviso(`d${i}`)}` : `<em>${Number(d[2]) ? pctTxt(Number(d[2])) : 'No paga'}</em>`}</li>`).join('');
    const tramos = E.tramos.map(([a, b], i) => `<div>Al ${cajita(`ta${i}`, a, '%', 'Porcentaje de la meta')} de la meta, ${cajita(`tb${i}`, b, '%', 'Cuánto más gana')} más${i ? bola('eliminar', 'Quitar este premio', `data-quitatramo="${i}"`, 'bola--lisa cr-quita') : E.tramos.length < 3 ? '<button class="link" type="button" data-tramo>Agregar otro</button>' : ''}</div>${aviso(`ta${i}`)}${aviso(`tb${i}`)}`).join('');
    $('#main').innerHTML = `<header class="head"><h1 tabindex="-1">Comisiones</h1>${pestanas(true)}<div class="head__acts"><button class="btn btn--papel" type="button" data-antes>Reglas anteriores</button>${edita ? '<button class="btn btn--pri" type="button" data-guardar>Guardar reglas</button>' : ''}</div></header>
      ${hecho()}<div class="body cr-reglas"><section class="det" aria-label="Pagan distinto"><nav class="segmentos cr-cual" aria-label="Qué reglas"><a href="web-comisiones.html?vista=reglas" aria-current="page">Comisiones</a><a href="web-sueldos-reglas.html">Asistencia</a></nav><div class="cr-h"><h2>Cuánto se paga</h2>${edita ? '<button class="btn btn--sec" type="button" data-otro>Agregar</button>' : ''}</div>
        ${v ? `<p class="nota" role="note">Estas reglas empiezan el ${fechaLarga(v.desde)}.</p>` : ''}<ul class="cr-dist">${lista1}<li class="cr-resto"><span class="ico">${linea(ICONOS.persona)}</span><span><b>Todo lo demás</b><small>El porcentaje de cada persona</small></span></li></ul>
        ${edita ? `<div class="campo"><span class="campo__label" id="t-base">¿Sobre qué se calcula?</span><div class="chips" role="radiogroup" aria-labelledby="t-base">${[['venta', 'Lo vendido, sin IGV'], ['ganancia', 'La ganancia']].map(([k, n]) => `<label><input type="radio" name="base" value="${k}"${k === E.base ? ' checked' : ''}>${n}</label>`).join('')}</div></div>` : `<p class="nota">Se calcula sobre ${r.base === 'venta' ? 'lo vendido, sin IGV' : 'la ganancia'}.</p>`}</section>
      <section class="det" aria-label="Premios y límites"><div class="cr-reg">
        ${regla('r-tramo', 'Al llegar a la meta, gana más', E.hayTramo, tramos, E.tramos.map(([a, b]) => `Al ${a} % de la meta, ${b} % más`).join('. '))}
        ${regla('r-desc', 'Con mucho descuento, gana menos', E.hayDesc, `<div>Si pasa de ${cajita('desde', E.desde, '%', 'Descuento')} gana ${elige('parte', 'Cuánto gana', PARTES, E.parte)}</div>${aviso('desde')}`, `Si pasa de ${E.desde} %, gana ${(PARTES.find(([k]) => k === Number(E.parte)) || [])[1]}`)}
        ${regla('r-tope', 'Tope de comisión al mes', E.hayTope, aviso('tope'), `Hasta S/ ${E.tope}`, cajita('tope', E.tope, 'S/', 'Tope al mes', true))}
        ${regla('r-gar', 'Pago por cada arreglo en garantía', E.hayGar, aviso('gar'), `S/ ${E.gar} por cada uno`, cajita('gar', E.gar, 'S/', 'Pago por cada arreglo', true))}
        ${regla('r-cred', 'Al crédito, gana cuando el cliente paga', E.credito)}
        ${regla('r-avisa', 'Avisar en la caja cuánto ganó', E.avisa)}</div>
        <div class="cr-prueba" id="prueba"></div></section></div>`;
    pintarPrueba(true); if (ENROJO) faltanR().forEach(([id, t]) => senalar(id, t));
    if (enfocar && $(enfocar)) $(enfocar).focus();
  }
  // El ejemplo: qué le deja una venta a una persona con lo que está escrito
  function pintarPrueba(todo) {
    const p = $('#prueba'), P = E.prueba, x = OFERTA[P.x], q = VENDE[P.q];
    if (todo) p.innerHTML = `<div class="cr-prueba__q">${elige('p-q', 'Quién vende', VENDEDORES.filter((y) => !y.taller).map((y) => [y.id, y.n]), P.q)}<span>vende</span>${elige('p-x', 'Qué vende', OFERTA.map((o, i) => [i, o.n]), P.x)}</div><div class="cr-prueba__r" id="p-r"></div><div class="cr-prueba__d"><label for="p-d"><span class="sr">Descuento </span><b id="p-dt"></b></label><input class="barra" type="range" id="p-d" min="0" max="30" step="1" value="${P.desc}"></div>`;
    const lin = renglon(x.n, x, 1, P.desc), malo = faltanR().some(([, t]) => t), n = malo ? null : escrita(), v = vigente(), g = n && Math.round(ganaLinea(lin, n, q)), a = Math.round(ganaLinea(lin, v, q)), dif = g - a, t = n && tasaDe(n, lin, q);
    $('#p-dt').textContent = P.desc ? `Con ${P.desc} % de descuento` : 'Sin descuento'; $('#p-d').style.setProperty('--p', `${P.desc / 30 * 100}%`);
    $('#p-r').innerHTML = malo ? '<p>Completa lo que falta para ver el ejemplo.</p>' : `<span>${cara(q.n)}</span><div><span>Gana</span><b data-gana aria-live="polite">${S(g)}</b></div><p>${t.pct ? `${pctTxt(t.pct)} de ${S(baseDe(lin, n))}` : 'No paga comisión'}${t.menos && t.pct ? '<br>Gana menos por el descuento' : ''}${dif ? `<br><b>${S(Math.abs(dif))} ${dif > 0 ? 'más' : 'menos'} que ahora</b>` : ''}</p>`;
  }
  function faltanR() {
    const pct = (t, max) => numero(t) === null || numero(t) > max, xs = E.distintos.map((d, i) => [`d${i}`, pct(d[2], 50) ? 'Escribe un número de 0 a 50.' : '']);
    if (E.hayTramo) E.tramos.forEach(([a, b], i) => { xs.push([`ta${i}`, !numero(a) || numero(a) > 300 ? 'Escribe a qué parte de la meta, por ejemplo 100.' : i && numero(a) <= numero(E.tramos[i - 1][0]) ? `Tiene que pasar de ${E.tramos[i - 1][0]} %.` : '']); xs.push([`tb${i}`, !numero(b) || numero(b) > 200 ? 'Escribe cuánto más gana, por ejemplo 25.' : '']); });
    if (E.hayDesc) xs.push(['desde', numero(E.desde) === null || numero(E.desde) > 90 ? 'Escribe el descuento, por ejemplo 10.' : '']);
    if (E.hayTope) xs.push(['tope', numero(E.tope) ? '' : 'Escribe el tope, por ejemplo 3000.']);
    if (E.hayGar) xs.push(['gar', numero(E.gar) ? '' : 'Escribe cuánto se paga, por ejemplo 15.']);
    return xs;
  }

  // ---------- Ventanas ----------
  const fecha = (id, t, v) => `<label class="campo"><span class="campo__label">${t}</span><input type="date" id="${id}" data-campo="${id}" aria-describedby="falta-${id}" value="${v}">${aviso(id)}</label>`;
  const OTRO = 'Otro día', AGO = '2027-08-01';
  const VENTANAS = {
    metas: () => {                                                 // empiezan con las del mes pasado; un toque las sube todas y la barra compara con lo que vendió
      const xs = VENDEDORES.filter((q) => MIAS.includes(q.t)).map((q) => [q, (METAS['2027-08'] || METAS['2027-07'])[q.id] || 0, cuentas(q.id, '2027-07').vendio / 100]), lee = (q) => numero($(`#m-${q.id}`).value.trim().replace(/[\s,]/g, '')); let marcas = false;
      const mal = () => xs.map(([q]) => [`m-${q.id}`, $(`#m-${q.id}`).value.trim() && !(lee(q) > 0) ? 'Escribe solo números, por ejemplo 60000.' : '']);
      const barras = () => xs.forEach(([q, , v]) => { const m = lee(q), b = $(`#b-${q.id}`); b.style.setProperty('--p', m ? Math.min(v / m, 1).toFixed(3) : 0); b.className = `cr-mini${m && v >= m ? ' cr-mini--si' : ''}`; });
      const subir = (n) => xs.forEach(([q, v]) => { $(`#m-${q.id}`).value = v ? Math.round(v * (100 + n) / 50000) * 500 : ''; });
      mostrarDialogo(caja(`Metas de agosto${MIAS.length > 1 ? '' : `, ${SUCURSALES[MIAS[0]]}`}`, `<div class="chips" role="radiogroup" aria-label="Cambiar todas">${[[0, 'Igual que julio'], [5, '5 % más'], [10, '10 % más']].map(([n, t]) => `<label><input type="radio" name="m-t" value="${n}"${n === (cfg.sube || 0) ? ' checked' : ''}>${t}</label>`).join('')}</div>
        <ul class="cr-metas">${xs.map(([q, , v]) => `<li>${cara(q.n)}<span><b>${q.n}</b><small>En julio ${q.taller ? 'cobró' : 'vendió'} ${enteros(v)}</small><i class="cr-mini" id="b-${q.id}"></i></span><span class="cr-caj cr-caj--s"><i aria-hidden="true">S/</i><input type="text" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="Sin meta" id="m-${q.id}" data-campo="m-${q.id}" aria-label="Meta de ${q.n}" aria-describedby="falta-m-${q.id}"></span>${aviso(`m-${q.id}`)}</li>`).join('')}</ul>${actos('Guardar metas')}`, `dialog--ancho cr-dlg${xs.length < 4 ? ' cr-dlg--corta' : ''}`),
        () => { METAS['2027-08'] = { ...METAS['2027-08'], ...Object.fromEntries(xs.map(([q]) => [q.id, lee(q) || 0])) }; HECHO = 'Metas de agosto guardadas.'; pintar(); $('[data-metas]').focus(); }, () => { marcas = true; return sinFaltas(mal()); });
      subir(cfg.sube || 0); Object.entries(cfg.pon || {}).forEach(([k, v]) => { $(`#m-${k}`).value = v; }); barras();
      $('#dlg .dialog').addEventListener('input', (e) => { if (e.target.name === 'm-t') subir(Number(e.target.value)); barras(); if (marcas) mal().forEach(([id, t]) => senalar(id, t)); }); $('[name="m-t"]:checked').focus(); },
    otro: () => {
      let t = 'cat', marcas = false; const ya = (k) => E.distintos.some((d) => d[0] === t && d[1] === k);
      const opciones = () => (t === 'cat' ? CATEGORIAS.map((c) => [c.id, c.n]) : t === 'marca' ? MARCAS.map((m) => [m.n, m.n]) : PRODUCTOS.filter((p) => p.activo).map((p) => [p.id, p.n])).filter(([k]) => !ya(k));
      const lista2 = () => { $('#o-cual').innerHTML = `<option value="">Elige</option>${opciones().map(([k, n]) => `<option value="${esc(k)}">${esc(n)}</option>`).join('')}`; };
      const mal = () => [['o-cual', $('#o-cual').value ? '' : `Elige ${{ cat: 'la categoría', marca: 'la marca', prod: 'el producto' }[t]}.`], ['o-pct', numero($('#o-pct').value) === null || numero($('#o-pct').value) > 50 ? 'Escribe un número de 0 a 50. Con 0, no paga.' : '']];
      mostrarDialogo(caja('Agregar un porcentaje', `<div class="chips" role="radiogroup" aria-label="Para qué">${Object.entries(TIPO_D).map(([k, n]) => `<label><input type="radio" name="o-t" value="${k}"${k === t ? ' checked' : ''}>${n}</label>`).join('')}</div>
        <div class="cr-dos"><div class="campo"><label class="campo__label" for="o-cual">¿Cuál?</label><span class="sel"><select id="o-cual" data-campo="o-cual" aria-describedby="falta-o-cual"></select></span>${aviso('o-cual')}</div><div class="campo"><label class="campo__label" for="o-pct">Comisión</label>${cajita('o-pct', '', '%', 'Comisión')}${aviso('o-pct')}</div></div>${actos('Agregar')}`),
      () => { E.distintos.push([t, $('#o-cual').value, String(numero($('#o-pct').value))]); pintarReglas('[data-guardar]'); }, () => { marcas = true; return sinFaltas(mal()); });
      lista2(); $('#dlg .dialog').addEventListener('input', (e) => { if (e.target.name === 'o-t') { t = e.target.value; lista2(); } if (marcas) mal().forEach(([id, x]) => senalar(id, x)); }); $('#o-cual').focus(); },
    guardar: () => {
      const n = escrita(), xs = cambios(vigente(), n); let c = `Desde el ${fechaLarga(AGO)}`, marcas = false;
      const pinta = () => { $('#g-f').innerHTML = c === OTRO ? fecha('g-dia', 'Fecha', '') : ''; }, mal = () => c !== OTRO ? [] : [['g-dia', !$('#g-dia').value ? 'Elige la fecha.' : $('#g-dia').value <= EL_DIA ? 'Ya hay ventas de ese día. Elige desde mañana.' : '']];
      mostrarDialogo(caja('Guardar reglas', `<ul class="cr-camb">${xs.map((x) => `<li>${linea(ICONOS.listo)}${esc(x)}</li>`).join('')}</ul>${grupo('g-cuando', '¿Desde cuándo?', [c, OTRO], c)}<div id="g-f"></div><p>Lo vendido antes se queda como está.</p>${actos('Guardar reglas')}`),
        () => { const f = c === OTRO ? $('#g-dia').value : AGO, hab = viene(); if (hab) REGLAS.pop(); REGLAS.push({ ...n, desde: f }); HECHO = `Guardado. Las reglas nuevas empiezan el ${fechaLarga(f)}.`; abrirReglas(); pintar(); $('[data-guardar]').focus(); }, () => { marcas = true; return sinFaltas(mal()); });
      $('#dlg .dialog').addEventListener('input', (e) => { if (e.target.name === 'g-cuando') { c = e.target.value; pinta(); if (c === OTRO) $('#g-dia').focus(); } else if (marcas) mal().forEach(([id, t]) => senalar(id, t)); }); $('[name="g-cuando"]:checked').focus(); },
    antes: () => {
      const xs = [...REGLAS].reverse();
      mostrarDialogo(caja('Reglas anteriores', `<ul class="cr-antes">${xs.map((r, i) => { const a = xs[i + 1]; return `<li><b>${r.desde > EL_DIA ? 'Empiezan' : i && xs[i - 1].desde <= EL_DIA ? 'Desde' : 'Las de ahora, desde'} el ${fechaLarga(r.desde)}</b><small>${r.quien}</small><p>${a ? cambios(a, r).map(esc).join('<br>') : cambios({ base: 'venta', distintos: [], descuento: null, tramos: [], tope: null, credito: false, garantia: null, avisa: true }, r).map(esc).join('<br>')}</p></li>`; }).join('')}</ul><div class="dialog__acts"><button class="btn btn--sec" type="button" data-cerrar>Cerrar</button></div>`)); $('#dlg [data-cerrar]').focus(); },
  };
  let abrio = '';
  const abrirDlg = (k, de = k) => { abrio = `[data-${de}]`; VENTANAS[k](); };
  const cerrarDlg = () => { $('#dlg').hidden = true; const b = $(abrio); if (b) b.focus(); };
  function guardarReglas() { ENROJO = true; if (!sinFaltas(faltanR())) { pintarPrueba(); return; } if (hayCambios()) abrirDlg('guardar'); else { HECHO = 'No cambiaste nada. Siguen las reglas de ahora.'; pintarReglas('[data-guardar]'); HECHO = ''; } }

  // ---------- Eventos ----------
  const pintar = (enfocar) => { if (E) pintarReglas(enfocar); else pintarLista(); if (enfocar && $(enfocar)) $(enfocar).focus(); };
  document.addEventListener('click', (e) => {
    const f = e.target.closest('[data-g], [data-v]'), b = e.target.closest('button');
    if (f) { HECHO = ''; if (f.dataset.g) { if (SEL !== f.dataset.g) { SEL = f.dataset.g; F = ''; PAG = 0; } VENTA = null; pintar(`[data-g="${SEL}"]`); } else { VENTA = VENTAS[Number(f.dataset.v)]; pintar('[data-salir]'); } return; }
    if (b && 'cerrar' in b.dataset) { cerrarDlg(); return; }
    if (!b || b.closest('#dlg')) return;
    const d = b.dataset; HECHO = '';
    if ('pes' in d) { VENTA = null; if (d.pes) abrirReglas(); else E = null; pintar(`[data-pes="${d.pes}"]`); }
    else if ('salir' in d) { const v = VENTA.id; VENTA = null; PAG = Math.max(0, Math.floor(suyas().findIndex((y) => y.id === v) / TAM)); pintar(`[data-v="${v}"]`); }
    else if ('f' in d) { F = F === d.f ? '' : d.f; PAG = 0; pintar(`[data-f="${d.f}"]`); }                    // tocarlo otra vez muestra todas
    else if ('pag' in d) { PAG += Number(d.pag); pintar(`[data-pag="${d.pag}"]:not(:disabled)`); if (document.activeElement === document.body) $('.foot button:not(:disabled)').focus(); }
    else if ('reintentar' in d) { cfg.error = false; pintar(); } else if ('julio' in d) { MES = '2027-07'; pintar('#mes'); }
    else if ('metas' in d) abrirDlg('metas'); else if ('otro' in d) abrirDlg('otro'); else if ('antes' in d) abrirDlg('antes'); else if ('guardar' in d) guardarReglas();
    else if ('quitar' in d) { E.distintos.splice(Number(d.quitar), 1); pintarReglas('[data-otro]'); }
    else if ('tramo' in d) { E.tramos.push(['', '']); pintarReglas(`#ta${E.tramos.length - 1}`); } else if ('quitatramo' in d) { E.tramos.splice(Number(d.quitatramo), 1); pintarReglas('#ta0'); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#dlg').hidden) cerrarDlg();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-g]')) { e.preventDefault(); e.target.click(); }
  });
  const TOGS = { 'r-tramo': 'hayTramo', 'r-desc': 'hayDesc', 'r-tope': 'hayTope', 'r-gar': 'hayGar', 'r-cred': 'credito', 'r-avisa': 'avisa' }, PRIMERO = { 'r-tramo': '#ta0', 'r-desc': '#desde', 'r-tope': '#tope', 'r-gar': '#gar' };
  document.addEventListener('input', (e) => {
    const t = e.target, v = t.value; let m;
    if (t.closest('#dlg')) return;
    if (t.id === 'mes') { MES = v; HECHO = ''; PAG = 0; F = ''; VENTA = null; pintar('#mes'); return; }
    if (t.id === 'tie') { TIE = v; HECHO = ''; PAG = 0; F = ''; VENTA = null; pintar('#tie'); return; }
    if (!E) return;
    if (TOGS[t.id]) { E[TOGS[t.id]] = t.checked; pintarReglas(t.checked && PRIMERO[t.id] || `#${t.id}`); return; }
    if (t.name === 'base') { E.base = v; pintarPrueba(); return; }
    if (t.id === 'p-q') E.prueba.q = v; else if (t.id === 'p-x') E.prueba.x = Number(v); else if (t.id === 'p-d') E.prueba.desc = Number(v);
    else if ((m = t.id.match(/^d(\d+)$/))) { E.distintos[m[1]][2] = v; const x = t.closest('li').querySelector('small'); x.textContent = `${TIPO_D[E.distintos[m[1]][0]]}${numero(v) === 0 ? ', no paga comisión' : ''}`; } else if ((m = t.id.match(/^t([ab])(\d)$/))) E.tramos[m[2]][m[1] === 'a' ? 0 : 1] = v;
    else if (['desde', 'parte', 'tope', 'gar'].includes(t.id)) E[t.id] = v;
    pintarPrueba(); if (ENROJO) faltanR().forEach(([id, x]) => senalar(id, x));
  });

  if (cfg.reglas) { abrirReglas(); const c = cfg.cambia || {}; if ('pct' in c) E.distintos[0][2] = c.pct; if ('tope' in c) { E.hayTope = true; E.tope = c.tope; } if (c.base) E.base = c.base; }
  pintar();
  if (cfg.dlg) abrirDlg(cfg.dlg);
  if (cfg.tocar) $(cfg.dlg ? '#dlg [data-ok]' : '[data-guardar]').click();
  if ('fecha' in cfg) { if (cfg.fecha) { const o = $('[name="g-cuando"][value="Otro día"]'); o.checked = true; o.dispatchEvent(new Event('input', { bubbles: true })); $('#g-dia').value = cfg.fecha; } $('#dlg [data-ok]').click(); }
}
