// Compras en el ERP web. Usa admin.js, los datos de catálogo, inventario y compras, base.js y taller.js.
{
  // Estado de una compra: palabra, color y qué dice la ficha
  const ESTADOS = { BORRADOR: ['Borrador', 'off'], POR_APROBAR: ['Por aprobar', 'ate'], PEDIDA: ['En camino', 'activo'], PARCIAL: ['Falta una parte', 'reclamo'], RECIBIDA: ['Recibida', 'activo'], ANULADA: ['Anulada', 'off'] };
  const abierta = (c) => c.est === 'PEDIDA' || c.est === 'PARCIAL';
  const tarde = (c) => abierta(c) ? Math.max(0, dia(AHORA) - dia(c.llega)) : 0;
  const sinFactura = (c) => c.est === 'RECIBIDA' && !c.fac && !c.sobra;      // primero se decide lo que sobra (CU-04)
  const FILTROS = [['aprobar', 'Por aprobar', (c) => c.est === 'POR_APROBAR' || !!c.sobra], ['camino', 'En camino', abierta], ['tarde', 'Atrasadas', (c) => tarde(c) > 0], ['factura', 'Falta la factura', sinFactura]];
  const PAGOS = ['Al contado', '15 días', '30 días', '60 días'], MESES = ['3 meses', '6 meses', '12 meses'];
  const pagoDe = (p) => p.pago ? `${p.pago} días` : 'Al contado';

  const LLENA = { prov: 'intcomex', t: 'MIR', llega: '2027-03-01', lin: [['SM-A556-256', '5', '1338.00'], ['EP-TA800', '20', '51.00']] };
  const VISTAS = {
    'compras': { titulo: 'Compras' },
    'por-aprobar': { yo: 'rbenavides', sel: 'OC-0060', titulo: 'Aprobar (gerente)' },
    'por-aprobar-propia': { sel: 'OC-0060', titulo: 'No aprueba la suya' },
    'por-aprobar-limite': { sel: 'OC-0059', titulo: 'Sobre su límite' },
    'no-aprobar': { yo: 'rbenavides', sel: 'OC-0060', dlg: 'rechazar', titulo: 'No aprobar' },
    'no-aprobar-falta': { yo: 'rbenavides', sel: 'OC-0060', dlg: 'rechazar', tocar: true, titulo: 'No aprobar, falta el motivo' },
    'atrasadas': { f: 'tarde', titulo: 'Atrasadas' },
    'parcial': { sel: 'OC-0056', titulo: 'Falta una parte' },
    'sobra': { yo: 'rbenavides', sel: 'OC-0055', sobra: true, titulo: 'Llegó de más y dañado' },
    'sobra-propia': { sel: 'OC-0055', sobra: true, titulo: 'Llegó de más, no decide él' },
    'factura': { sel: 'OC-0055', dlg: 'factura', titulo: 'Registrar factura' },
    'factura-falta': { sel: 'OC-0055', dlg: 'factura', tocar: true, titulo: 'Factura, faltan datos' },
    'factura-distinta': { sel: 'OC-0055', dlg: 'factura', fac: ['F014-0010120', '2027-02-17', '7500.00'], titulo: 'Factura que no coincide' },
    'pagar': { sel: 'OC-0053', titulo: 'Con factura' },
    'anular': { yo: 'eparedes', sel: 'OC-0058', dlg: 'anular', titulo: 'Anular' },
    'sin-resultados': { q: 'Nokia', titulo: 'Sin resultados' },
    'vacio': { vacio: true, titulo: 'Sin compras' },
    'error': { error: true, titulo: 'No cargó' },
    'nueva': { nueva: {}, titulo: 'Compra nueva, vacía' },
    'nueva-falta': { nueva: {}, tocar: true, titulo: 'Compra nueva, faltan datos' },
    'nueva-llena': { nueva: LLENA, titulo: 'Compra nueva' },
    'nueva-enviada': { nueva: LLENA, tocar: true, titulo: 'Compra enviada' },
    'proveedores': { t: 'proveedores', titulo: 'Proveedores' },
    'proveedor-nuevo': { t: 'proveedores', dlg: 'proveedor', titulo: 'Proveedor nuevo' },
    'proveedor-falta': { t: 'proveedores', dlg: 'proveedor', tocar: true, titulo: 'Proveedor, faltan datos' },
  };
  const cfg = abrirVista(VISTAS, 'compras');
  if (cfg.vacio) COMPRAS.length = 0;
  if (cfg.sobra) Object.assign(COMPRAS.find((c) => c.id === cfg.sel), { sobra: ['IP15-256-AZ', 1], mal: [1, 'Caja rota'] });      // lo que anotó el almacenero en la app
  const YO = USUARIOS.find((x) => x.u === (cfg.yo || 'jramos')), PUEDE = (a) => permsDe(YO).has(`compras.${a}`);
  const TOPE = Math.max(...YO.asig.map(([p]) => PERFIL[p].lim[3])) * 100;          // hasta cuánto aprueba, en céntimos
  DESTINOS.compras = 'web-compras.html';
  $('#riel').innerHTML = riel(YO, PERFIL[YO.asig[0][0]].n, 'compras');

  // N = compra que se está llenando: { id, prov, t, llega, lin: [[código, cantidad, costo]] } con lo escrito tal cual
  let T = cfg.t || 'compras', F = cfg.f || '', Q = cfg.q || '', SEL = cfg.sel || '', N = null, HECHO = '';
  const VACIA = () => ({ id: '', prov: '', t: '', llega: '', lin: [] });
  const totalDe = (c) => conIgv(costoDe(c.lin));
  const actual = () => (T === 'compras' ? COMPRAS : PROVEEDORES).find((x) => x.id === SEL);
  const nuevoId = () => `OC-${String(1 + Math.max(0, ...COMPRAS.map((c) => Number(c.id.slice(3))))).padStart(4, '0')}`;
  const buscarEn = (xs) => { const q = limpio(Q); return !q || xs.some((x) => limpio(x).includes(q)); };

  // ---------- Listas ----------
  const visibles = () => T === 'compras'
    ? COMPRAS.filter((c) => (!F || FILTROS.find(([k]) => k === F)[2](c)) && buscarEn([c.id, PROV[c.prov].n, c.fac ? c.fac[0] : '', ...c.lin.map(([s]) => VAR[s].n)]))
    : PROVEEDORES.filter((p) => buscarEn([p.n, p.ruc, p.c, p.tel]));
  const celda = (a, b = '', mal = '') => `<div><div class="cell">${a}</div>${b ? `<div class="cell-sub ${mal}">${b}</div>` : ''}</div>`;
  const fila = (x) => {
    const abre = `<div class="table__row fila${x.id === SEL ? ' table__row--sel' : ''}" data-g="${x.id}" role="button" tabindex="0" aria-pressed="${x.id === SEL}">`;
    if (T === 'proveedores') { const n = COMPRAS.filter((c) => c.prov === x.id && abierta(c)).length;
      return `${abre}<div><div class="cell-main">${x.n}</div><div class="cell-sub">RUC ${x.ruc}</div></div>${celda(x.c, x.tel)}${celda(pagoDe(x))}${celda(`${x.gar} meses`)}${celda(n ? plural(n, 'compra', 'compras') : 'Nada')}</div>`; }
    const d = tarde(x), [p, k] = ESTADOS[x.est];
    return `${abre}<div><div class="cell-main">${PROV[x.prov].n}</div><div class="cell-sub">${x.id}, ${plural(cuantosDe(x.lin), 'unidad', 'unidades')}</div></div>${celda(SUCURSALES[x.t])}${celda(fechaLarga(x.llega).slice(0, -5), d ? `Tarde ${plural(d, 'día', 'días')}` : x.llega === AHORA && abierta(x) ? 'Hoy' : '', d ? 'mal' : '')}<div class="cell num-r">${soles(totalDe(x))}</div><div><span class="estado estado--${k}">${p}</span>${x.sobra ? `<div class="cell-sub">Sobra ${x.sobra[1]}</div>` : sinFactura(x) ? '<div class="cell-sub">Falta la factura</div>' : ''}</div></div>`;
  };
  const COLUMNAS = { compras: ['Proveedor', 'Tienda', 'Llega', 'Total', 'Estado'], proveedores: ['Proveedor', 'Contacto', 'Pago', 'Garantía', 'En camino'] };

  // Quién puede aprobar: no lo suyo (RN-26) ni más que su límite (RF-PUR-03)
  const porQueNo = (c) => c.q === YO.n ? 'La aprueba otra persona, porque tú la hiciste.' : totalDe(c) > TOPE ? `Apruebas hasta ${soles(TOPE)}. Esta la aprueba un gerente.` : '';
  function fichaCompra(c) {
    const p = PROV[c.prov], [palabra, clase] = ESTADOS[c.est], falta = cuantosDe(c.lin) - cuantosDe(c.lin, 2), llegando = abierta(c) || c.est === 'RECIBIDA';
    const btn = (t, d, k = 'pri') => `<button class="btn btn--${k}" type="button" data-${d}>${t}</button>`;
    const decide = c.sobra && PUEDE('aprobar') && c.q !== YO.n;
    const no = c.est === 'POR_APROBAR' && PUEDE('aprobar') ? porQueNo(c) : c.sobra ? `${c.sobra[1] === 1 ? 'Llegó 1' : `Llegaron ${c.sobra[1]}`} de más.${decide ? '' : ' Lo decide otra persona.'}` : '';
    const pri = decide ? btn(`Quedarnos con ${c.sobra[1]} más`, 'quedar') : c.est === 'BORRADOR' && PUEDE('editar') ? btn('Seguir con la compra', 'seguir') : c.est === 'POR_APROBAR' && PUEDE('aprobar') && !no ? btn('Aprobar compra', 'aprobar') : sinFactura(c) && PUEDE('editar') ? btn('Registrar factura', 'factura') : '';
    const sec = decide ? btn('Devolver', 'devolver', 'sec') : c.est === 'POR_APROBAR' && PUEDE('aprobar') && !no ? btn('No aprobar', 'rechazar', 'sec') : c.est === 'PEDIDA' && PUEDE('anular') ? btn('Anular compra', 'anular', 'sec') : c.est === 'PARCIAL' && PUEDE('editar') ? btn('Cerrar sin lo que falta', 'cerrar-oc', 'sec') : '';
    return `<h2>${p.n}</h2><small>${c.id}</small><p class="suma">${soles(totalDe(c))}</p><span class="estado estado--${clase}">${palabra}</span>
      <ul class="lineas" aria-label="Productos">${c.lin.map(([s, n, van]) => `<li>${ico(VAR[s].cat)}<span>${nom(VAR[s])}</span><b>${llegando && van < n ? `${van} de ${n}` : n}</b></li>`).join('')}</ul>
      <dl class="datos">${dato('tienda', 'Tienda', SUCURSALES[c.t])}${dato('fecha', c.est === 'RECIBIDA' ? 'Llegó' : 'Llega', fechaLarga(c.llega), tarde(c) ? `Tarde ${plural(tarde(c), 'día', 'días')}` : '')}${dato('persona', 'La hizo', c.q)}${c.mal ? dato('borrar', 'Dañados', c.mal[0], c.mal[1]) : ''}${c.fac ? dato('recibo', 'Factura', c.fac[0], `Se paga hasta el ${fechaLarga(c.fac[1])}`) : dato('recibo', 'Pago', pagoDe(p))}</dl>
      <div class="side__acts">${no ? `<p class="nota" role="note">${no}</p>` : c.est === 'PARCIAL' ? `<p class="nota" role="note">${falta === 1 ? 'Falta 1 unidad.' : `Faltan ${falta} unidades.`}</p>` : ''}${pri}${sec}</div>`;
  }
  const fichaProveedor = (p) => `<h2>${p.n}</h2><small>RUC ${p.ruc}</small><dl class="datos" style="margin-top:16px">${dato('persona', 'Contacto', p.c)}${dato('llamar', 'Teléfono', p.tel)}${dato('recibo', 'Pago', pagoDe(p))}${dato('garantias', 'Garantía', `${p.gar} meses`)}${dato('compras', 'En camino', COMPRAS.filter((c) => c.prov === p.id && abierta(c)).length || 'Nada')}</dl>
      <div class="side__acts">${PUEDE('crear') ? '<button class="btn btn--pri" type="button" data-comprar>Comprarle</button>' : ''}${PUEDE('editar') ? '<button class="btn btn--sec" type="button" data-proveedor="editar">Cambiar datos</button>' : ''}</div>`;

  function pintarLista() {
    const xs = visibles(), esC = T === 'compras';
    if (!xs.some((x) => x.id === SEL)) SEL = xs.length ? xs[0].id : '';
    const nada = cfg.vacio && esC && !Q ? vacio('compras', 'Todavía no hay compras', 'Haz la primera para reponer tu stock.', PUEDE('crear') ? '<button class="btn btn--pri" type="button" data-nueva>Nueva compra</button>' : '') : vacio('buscar', esC ? 'No encontramos esa compra' : 'No encontramos ese proveedor', esC ? 'Prueba con el proveedor, el producto o la factura.' : 'Prueba con el nombre o el RUC.', '<button class="btn btn--sec" type="button" data-limpiar>Ver todo</button>');
    $('#main').innerHTML = `<header class="head"><h1>Compras</h1><nav class="segmentos" aria-label="Ver">${[['compras', 'Compras'], ['proveedores', 'Proveedores']].map(([k, n]) => `<button type="button" data-t="${k}"${k === T ? ' aria-current="page"' : ''}>${n}</button>`).join('')}</nav>
        <label class="search">${linea(ICONOS.buscar)}<span class="sr">Buscar</span><input id="q" type="search" placeholder="${esC ? 'Proveedor, producto o factura' : 'Nombre o RUC'}" autocomplete="off" value="${esc(Q)}"></label>
        ${PUEDE('crear') && !(cfg.vacio && esC) ? `<button class="btn btn--papel" type="button" ${esC ? 'data-nueva>Nueva compra' : 'data-proveedor="nuevo">Nuevo proveedor'}</button>` : ''}</header>
      ${cfg.error ? `<section class="panel">${vacio('sinRed', 'No pudimos cargar las compras', 'Revisa la conexión y vuelve a intentar.', '<button class="btn btn--pri" type="button" data-reintentar>Volver a intentar</button>')}</section>` : `<div class="body"><div class="izq">
        ${HECHO ? `<p class="hecho" role="status">${linea(ICONOS.listo)}${HECHO}</p>` : ''}${esC && COMPRAS.length ? `<div class="filtros-c" role="group" aria-label="Ver solo">${FILTROS.map(([k, n, si]) => `<button class="filtro" type="button" data-f="${k}" aria-pressed="${k === F}"><b>${COMPRAS.filter(si).length}</b>${n}</button>`).join('')}</div>` : ''}
        <section class="table t-${T}" aria-label="${esC ? 'Compras' : 'Proveedores'}">${xs.length ? `<div class="table__row table__row--head">${COLUMNAS[T].map((k) => `<span${k === 'Total' ? ' class="num-r"' : ''}>${k}</span>`).join('')}</div>${xs.map(fila).join('')}` : nada}</section></div>
        ${SEL ? `<aside class="side" aria-label="${esC ? 'Compra' : 'Proveedor'}">${esC ? fichaCompra(actual()) : fichaProveedor(actual())}</aside>` : ''}</div>`}`;
  }

  // ---------- Compra nueva ----------
  const numero = (t) => /^\d{1,4}$/.test(t.trim()) && Number(t) > 0 ? Number(t) : 0;
  const lineasDe = () => N.lin.map(([s, c, k]) => [s, numero(c), 0, aCentimos(k) || 0]);
  const enTexto = (c) => (c / 100).toFixed(2);
  function pintarNueva(enfocar) {
    const libres = VARIANTES.filter((x) => x.v.costo && !N.lin.some(([s]) => s === x.sku)), neto = costoDe(lineasDe()), bruto = conIgv(neto), mias = TIENDAS.filter((t) => YO.asig.some(([, s]) => s === '*' || s.includes(t)));
    $('#main').innerHTML = `<header class="head">${bola('atras', 'Volver a compras', 'data-salir')}<h1 tabindex="-1">${N.id ? `Compra ${N.id}` : 'Nueva compra'}</h1></header>
      <div class="body"><section class="det" aria-label="Datos de la compra"><div class="tres">
          <label class="campo"><span class="campo__label">Proveedor</span><span class="sel"><select id="n-prov" data-campo="prov" aria-describedby="falta-prov"><option value="">Elige uno</option>${PROVEEDORES.map((p) => `<option value="${p.id}"${p.id === N.prov ? ' selected' : ''}>${p.n}</option>`).join('')}</select></span>${aviso('prov')}</label>
          ${grupo('tienda', '¿Para qué tienda?', mias.map((t) => SUCURSALES[t]), SUCURSALES[N.t])}
          <label class="campo"><span class="campo__label">¿Cuándo llega?</span><input type="date" id="n-llega" data-campo="llega" aria-describedby="falta-llega" min="${AHORA}" value="${N.llega}">${aviso('llega')}</label></div>
        <div class="campo"><span class="campo__label" id="t-lin">Productos</span><div role="group" aria-labelledby="t-lin">${N.lin.length ? `<div class="pide pide--head"><span></span><span class="der">Cantidad</span><span class="der">Costo sin IGV</span><span class="der">Suma</span></div>` : ''}${N.lin.map(([s, c, k], i) => `<div class="pide" data-lin="${s}"><div>${nom(VAR[s])}<small>${N.t ? `Hay ${hay(VAR[s], N.t)} en ${SUCURSALES[N.t]}` : s}</small></div><input id="c-${i}" data-i="${i}" data-j="1" data-campo="c${i}" inputmode="numeric" maxlength="4" aria-label="Cantidad de ${esc(VAR[s].n)}" aria-describedby="falta-lin" value="${esc(c)}"><input id="k-${i}" data-i="${i}" data-j="2" data-campo="k${i}" inputmode="decimal" maxlength="10" aria-label="Costo sin IGV de ${esc(VAR[s].n)}" aria-describedby="falta-lin" value="${esc(k)}"><b>${soles(numero(c) * (aCentimos(k) || 0))}</b>${bola('eliminar', `Quitar ${esc(VAR[s].n)}`, `data-sin="${i}"`, 'bola--lisa')}</div>`).join('')}</div>
          <label class="sel mas-prod"><span class="sr">Agregar un producto</span><select id="n-mas" data-campo="lin" aria-describedby="falta-lin"><option value="">Agregar un producto</option>${libres.map((x) => `<option value="${x.sku}">${esc(x.n)}</option>`).join('')}</select></label>${aviso('lin')}</div></section>
      <aside class="side" aria-label="Total"><h2>Total con IGV</h2><p class="suma">${soles(bruto)}</p><dl class="datos">${dato('inventario', 'Sin IGV', soles(neto))}${dato('recibo', 'IGV', soles(bruto - neto))}${N.prov ? dato('fecha', 'Pago', pagoDe(PROV[N.prov])) + dato('garantias', 'Garantía', `${PROV[N.prov].gar} meses`) : ''}</dl>
        <div class="side__acts"><p class="nota" role="note">${bruto > 500000 ? 'La aprueba un gerente.' : 'La aprueba otra persona.'}</p><button class="btn btn--pri" type="button" data-enviar>Enviar para aprobar</button><button class="btn btn--sec" type="button" data-borrador>Guardar borrador</button></div></aside></div>`;
    if (enfocar) $('#n-prov').focus();
    esperar($('[data-enviar]'), () => N ? faltanNueva() : [], N, marcarNueva);      // al guardar ya no hay compra a medias
  }
  // Cantidad y costo se marcan en su casilla; la frase va una sola vez, debajo de los productos
  function faltanNueva() {
    return [['prov', N.prov ? '' : 'Elige el proveedor.'], ['tienda', N.t ? '' : 'Elige la tienda.'], ['llega', !N.llega ? 'Elige la fecha.' : N.llega < AHORA ? 'Elige hoy u otro día.' : ''],
      ['lin', N.lin.length ? '' : 'Agrega al menos un producto.'], ...N.lin.flatMap((l, i) => [[`c${i}`, numero(l[1]) ? '' : 'Escribe cuántas unidades quieres.'], [`k${i}`, aCentimos(l[2]) ? '' : 'Escribe el costo, por ejemplo 51.00.']])];
  }
  function marcarNueva(xs) {
    const casilla = ([id]) => /^[ck]\d+$/.test(id), casillas = xs.filter(casilla), mal = casillas.filter(([, t]) => t).sort(([a], [b]) => a < b ? -1 : 1);
    marcarFaltas(xs.filter((x) => !casilla(x)));
    casillas.forEach(([id, t]) => { const x = $(`[data-campo="${id}"]`); if (t) x.setAttribute('aria-invalid', 'true'); else x.removeAttribute('aria-invalid'); });
    if (casillas.length) { const a = $('#falta-lin'); a.textContent = mal.length ? mal[0][1] : ''; a.hidden = !mal.length; }
  }
  function guardarNueva(est) {
    if (est === 'POR_APROBAR') { const xs = faltanNueva(); dejarTodo(xs); marcarNueva(xs); const mal = $('.det [aria-invalid="true"]'); if (mal) { (mal.matches('input, select') ? mal : $('input', mal)).focus(); return; } }
    else if (!N.prov) { senalar('prov', 'Elige el proveedor.'); $('#n-prov').focus(); return; }
    const c = { id: N.id || nuevoId(), est, prov: N.prov, t: N.t || 'MIR', f: AHORA, llega: N.llega || AHORA, q: YO.n, lin: lineasDe() }, i = COMPRAS.findIndex((x) => x.id === c.id);
    if (i >= 0) COMPRAS[i] = c; else COMPRAS.unshift(c);
    HECHO = est === 'BORRADOR' ? `Borrador ${c.id} guardado.` : `Compra ${c.id} enviada para aprobar.`;
    N = null; F = Q = ''; T = 'compras'; SEL = c.id; pintar(); $(`[data-g="${SEL}"]`).focus();
  }

  // ---------- Ventanas ----------
  const area = (id, texto) => `<label class="campo"><span class="campo__label">${texto}</span><textarea rows="2" maxlength="300" id="${id}" data-campo="${id}" aria-describedby="falta-${id}"></textarea>${aviso(id)}</label>`;
  const texto = (id, t, v = '', extra = '') => `<label class="campo"><span class="campo__label">${t}</span><input type="text" autocomplete="off" id="${id}" data-campo="${id}" aria-describedby="falta-${id}" value="${esc(v)}" ${extra}>${aviso(id)}</label>`;
  const val = (id) => $(`#${id}`).value.trim();
  // El botón espera apagado hasta que no falte nada
  function ventana(html, faltan, alGuardar, alCambiar = () => {}) {
    mostrarDialogo(html, alGuardar, () => sinFaltas(faltan()));
    const d = $('.dialog'); d.addEventListener('input', alCambiar);
    alCambiar(); esperar($('[data-ok]', d), faltan); ($('input:not([type="date"]), textarea', d) || $('[data-ok]', d)).focus();
  }
  const cerrarCon = (texto) => { HECHO = texto; const id = SEL; pintar(); const f = $(`[data-g="${id}"]`); if (f) f.focus(); };
  const VENTANAS = {
    rechazar: () => { const c = actual(); ventana(caja('No aprobar esta compra', `<p>${c.q} la verá como borrador para corregirla.</p>${area('motivo', '¿Por qué?')}${actos('No aprobar')}`), () => [['motivo', val('motivo') ? '' : 'Escribe el motivo.']], () => { c.est = 'BORRADOR'; cerrarCon(`Compra devuelta a ${c.q}.`); }); },
    anular: () => { const c = actual(); ventana(caja('Anular esta compra', `<p>Avisa a ${PROV[c.prov].n} para que no la envíe.</p>${area('motivo', '¿Por qué?')}${actos('Anular compra', 'btn--falla')}`), () => [['motivo', val('motivo') ? '' : 'Escribe el motivo.']], () => { c.est = 'ANULADA'; cerrarCon(`Compra ${c.id} anulada.`); }); },
    cerrar: () => { const c = actual(); ventana(caja('Cerrar sin lo que falta', `<p>Ya no esperarás ${plural(cuantosDe(c.lin) - cuantosDe(c.lin, 2), 'unidad', 'unidades')}. Pagas solo lo que llegó.</p>${area('motivo', '¿Por qué?')}${actos('Cerrar compra')}`), () => [['motivo', val('motivo') ? '' : 'Escribe el motivo.']], () => { c.est = 'RECIBIDA'; c.lin = c.lin.filter((l) => l[2]).map(([s, , n, k]) => [s, n, n, k]); cerrarCon('Compra cerrada. Falta la factura.'); }); },
    factura: () => {
      const c = actual(), p = PROV[c.prov], debe = conIgv(costoDe(c.lin, 2)), [n0, f0, t0] = cfg.fac || ['', '', ''];
      const vence = () => iso(dia(val('fac-f') || AHORA) + p.pago), dif = () => { const t = aCentimos(val('fac-t')); return t ? t - debe : 0; };
      ventana(caja('Registrar factura', `<div class="dos">${texto('fac-n', 'Número', n0, 'placeholder="F001-00001234" maxlength="13"')}<label class="campo"><span class="campo__label">Fecha</span><input type="date" id="fac-f" data-campo="fac-f" aria-describedby="falta-fac-f" max="${AHORA}" value="${f0}">${aviso('fac-f')}</label></div>
          ${texto('fac-t', 'Total con IGV, en soles', t0, 'inputmode="decimal" maxlength="12"')}<p class="nota" id="fac-nota" role="status"></p><div id="fac-dif" hidden>${area('fac-m', '¿Por qué no coincide?')}</div>${actos('Registrar factura')}`),
      () => [['fac-n', /^[FE][A-Z0-9]{3}-\d{1,8}$/i.test(val('fac-n')) ? '' : 'Escríbelo como F001-1234.'], ['fac-f', !val('fac-f') ? 'Elige la fecha.' : val('fac-f') > AHORA ? 'No puede ser después de hoy.' : ''], ['fac-t', aCentimos(val('fac-t')) ? '' : 'Escribe el total de la factura.'], ['fac-m', dif() && !val('fac-m') ? 'Escribe el motivo.' : '']],
      () => { c.fac = [val('fac-n').toUpperCase(), vence()]; cerrarCon(`Factura registrada. Se paga hasta el ${fechaLarga(c.fac[1])}.`); },
      () => { const x = dif(); $('#fac-dif').hidden = !x; $('#fac-nota').textContent = x ? `Lo que llegó suma ${soles(debe)}. La factura tiene ${soles(Math.abs(x))} de ${x > 0 ? 'más' : 'menos'}.` : `Lo que llegó suma ${soles(debe)}. ${p.pago ? `Se paga hasta el ${fechaLarga(vence())}.` : 'Se paga al contado.'}`; });
    },
    proveedor: (modo) => {
      const p = modo === 'editar' ? actual() : null, marcado = (k) => ($(`[name="${k}"]:checked`) || {}).value;
      ventana(caja(p ? `Cambiar datos de ${p.n}` : 'Nuevo proveedor', `<div class="dos">${texto('p-n', 'Nombre', p ? p.n : '', 'maxlength="80"')}${texto('p-ruc', 'RUC', p ? p.ruc : '', 'inputmode="numeric" maxlength="11"')}${texto('p-c', 'Contacto', p ? p.c : '', 'maxlength="80"')}${texto('p-tel', 'Celular', p ? p.tel : '', 'inputmode="tel" maxlength="11"')}</div>
          ${grupo('p-pago', '¿Cuándo le pagas?', PAGOS, p ? pagoDe(p) : '')}${grupo('p-gar', '¿Cuánta garantía da?', MESES, p ? `${p.gar} meses` : '')}${actos(p ? 'Guardar cambios' : 'Crear proveedor')}`, 'dialog--prov'),
      () => { const ruc = val('p-ruc'), otro = PROVEEDORES.find((x) => x.ruc === ruc && x !== p); return [['p-n', val('p-n') ? '' : 'Escribe el nombre.'], ['p-ruc', !/^(10|20)\d{9}$/.test(ruc) ? 'Escribe los 11 números.' : otro ? `Ese RUC es de ${otro.n}.` : ''], ['p-c', val('p-c') ? '' : 'Escribe con quién hablas.'], ['p-tel', /^9\d{8}$/.test(val('p-tel').replace(/\s/g, '')) ? '' : 'Escribe los 9 números.'], ['p-pago', marcado('p-pago') ? '' : 'Elige cuándo le pagas.'], ['p-gar', marcado('p-gar') ? '' : 'Elige la garantía.']]; },
      () => { const x = p || { id: `p${PROVEEDORES.length}` }; Object.assign(x, { n: esc(val('p-n')), ruc: val('p-ruc'), c: esc(val('p-c')), tel: val('p-tel'), pago: parseInt(marcado('p-pago'), 10) || 0, gar: parseInt(marcado('p-gar'), 10) }); if (!p) { PROVEEDORES.push(x); PROV[x.id] = x; } Q = ''; SEL = x.id; cerrarCon(p ? 'Cambios guardados.' : `${x.n} creado.`); });
    },
  };
  const iso = (n) => new Date(n * 864e5).toISOString().slice(0, 10);

  // ---------- Eventos ----------
  const pintar = (enfocar) => N ? pintarNueva(enfocar) : pintarLista();
  const abrirNueva = (base = {}) => { N = { ...VACIA(), ...base }; pintar(true); };
  document.addEventListener('click', (e) => {
    const f = e.target.closest('[data-g]'), b = e.target.closest('button');
    if (f) { SEL = f.dataset.g; HECHO = ''; pintar(); $(`[data-g="${SEL}"]`).focus(); return; }
    if (!b || b.closest('#dlg')) return;
    const d = b.dataset, c = actual();
    HECHO = '';
    if (d.t) { T = d.t; F = Q = SEL = ''; pintar(); $(`[data-t="${T}"]`).focus(); }
    else if (d.f) { F = F === d.f ? '' : d.f; pintar(); $(`[data-f="${d.f}"]`).focus(); }
    else if ('limpiar' in d) { F = Q = ''; pintar(); $('#q').focus(); }
    else if ('reintentar' in d) { cfg.error = false; pintar(); }
    else if ('nueva' in d) abrirNueva();
    else if ('comprar' in d) abrirNueva({ prov: SEL });
    else if ('seguir' in d) abrirNueva({ id: c.id, prov: c.prov, t: c.t, llega: c.llega, lin: c.lin.map(([s, n, , k]) => [s, String(n), enTexto(k)]) });
    else if ('salir' in d) { N = null; pintar(); ($(`[data-g="${SEL}"]`) || $('#q')).focus(); }
    else if ('enviar' in d) guardarNueva('POR_APROBAR');
    else if ('borrador' in d) guardarNueva('BORRADOR');
    else if (d.sin) { N.lin.splice(Number(d.sin), 1); pintar(); $('#n-mas').focus(); }
    else if ('aprobar' in d) { c.est = 'PEDIDA'; cerrarCon(`Compra aprobada. Avisamos a ${c.q}.`); }
    else if ('quedar' in d) { const l = c.lin.find(([s]) => s === c.sobra[0]); l[1] += c.sobra[1]; l[2] += c.sobra[1]; delete c.sobra; cerrarCon('Lo que sobró ya está en el stock.'); }
    else if ('devolver' in d) { delete c.sobra; cerrarCon(`Se devuelve a ${PROV[c.prov].n}.`); }
    else if ('rechazar' in d) VENTANAS.rechazar();
    else if ('anular' in d) VENTANAS.anular();
    else if ('cerrarOc' in d) VENTANAS.cerrar();
    else if ('factura' in d) VENTANAS.factura();
    else if (d.proveedor) VENTANAS.proveedor(d.proveedor);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#dlg').hidden) $('#dlg').hidden = true;
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-g]')) { e.preventDefault(); e.target.click(); }
  });
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.closest('#dlg')) return;
    const vuelve = () => { const p = t.selectionStart, id = t.id; pintar(); const x = $(`#${id}`); x.focus(); if (p != null) x.setSelectionRange(p, p); };
    if (t.id === 'q') { Q = t.value; vuelve(); }
    else if (t.id === 'n-prov') { N.prov = t.value; pintar(); $('#n-prov').focus(); }
    else if (t.id === 'n-llega') N.llega = t.value;
    else if (t.name === 'tienda') { N.t = TIENDAS.find((k) => SUCURSALES[k] === t.value); pintar(); $('[name="tienda"]:checked').focus(); }
    else if (t.id === 'n-mas') { N.lin.push([t.value, '1', enTexto(VAR[t.value].v.costo)]); pintar(); const x = $(`#c-${N.lin.length - 1}`); x.focus(); x.select(); }
    else if (t.dataset.i) { N.lin[t.dataset.i][t.dataset.j] = t.value; vuelve(); }
  });
  if (cfg.nueva) N = { ...VACIA(), ...cfg.nueva };
  pintar();
  if (cfg.dlg) VENTANAS[cfg.dlg]();
  if (cfg.tocar) $(cfg.nueva ? '[data-enviar]' : '#dlg [data-ok]').click();
}
