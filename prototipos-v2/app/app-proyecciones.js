// Reportes y proyecciones en la app (RF-REP-02 y 03, CU-13). Usa admin.js, catalogo-datos.js, catalogo-dibujos.js, base.js, taller.js, comisiones-datos.js y reportes-datos.js.
{
  const VISTAS = {
    'hoy': { titulo: 'Hoy, cada tienda' },
    'hoy-vendedores': { ve: 'gente', titulo: 'Hoy, quién vendió más' },
    'hoy-pagos': { ve: 'pagos', titulo: 'Hoy, cómo pagaron' },
    'hoy-productos': { ve: 'top', titulo: 'Hoy, lo más vendido' },
    'hoy-una-tienda': { t: 'CEN', titulo: 'Hoy, una tienda' },
    'sin-ver-ganancia': { sinCosto: true, titulo: 'Sin permiso para ver la ganancia' },
    'mes': { p: 'mes', titulo: 'Este mes, cada tienda' },
    'mes-semanas': { p: 'mes', ve: 'semanas', titulo: 'Este mes, semana por semana' },
    'mes-una-tienda': { p: 'mes', t: 'MIR', titulo: 'Este mes, una tienda' },
    'pasa-la-meta': { p: 'mes', t: 'MIR', meta: 90000, titulo: 'Pasaría la meta' },
    'reponer': { p: 'mes', ve: 'reponer', titulo: 'Qué reponer' },
    'compra-creada': { p: 'mes', ve: 'reponer', crea: true, titulo: 'Compra en borrador' },
    'compra-nada': { p: 'mes', ve: 'reponer', ninguno: true, crea: true, titulo: 'Compra sin productos' },
    'nada-que-reponer': { p: 'mes', ve: 'reponer', lleno: true, titulo: 'Nada que reponer' },
    'no-se-vende': { p: 'mes', ve: 'quieto', titulo: 'Lo que no se vende' },
    'sin-internet': { sinRed: true, titulo: 'Sin internet' },
    'compra-sin-internet': { p: 'mes', ve: 'reponer', sinRed: true, crea: true, titulo: 'Compra sin internet' },
    'error': { error: true, titulo: 'No cargó' },
  };
  const cfg = abrirVista(VISTAS, 'hoy');
  // El gerente puede dejar la compra en borrador desde la sugerencia (CU-13, postcondición)
  PERFIL.gerente.perms.add('compras.crear');
  if (cfg.sinCosto) PERFIL.gerente.perms.delete('reportes.ganancia');
  const YO = USUARIOS.find((x) => x.u === 'rbenavides'), COMPRA = permsDe(YO).has('compras.crear'), COSTOS = permsDe(YO).has('reportes.ganancia'), S0 = (c) => enteros(c / 100);
  if (cfg.lleno) SKU.forEach((x) => { x.hay = [40, 40, 40]; });
  if (cfg.sinRed) $('#senal').textContent = 'Sin señal 64 %';
  let PARTE = cfg.p || 'hoy', TIE = cfg.t || '', VE = { hoy: 'tiendas', mes: 'tiendas' }, LISTO = '', FALTA = '';
  if (cfg.ve) VE[PARTE] = cfg.ve;
  const clave = (x) => `${x.sku}-${x.t}`, NO = new Set(cfg.ninguno ? reponer().map(clave) : []), PEDIDO = new Set(), ultimos = [];
  const faltan = () => reponer(TIE).filter((x) => !PEDIDO.has(clave(x)));
  const nota = (icono, t, mas = '', clase = '') => `<p class="rp-nota ${clase}" role="status">${linea(ICONOS[icono])}<span>${t}</span>${mas}</p>`;

  // ---------- Un solo bloque debajo del total: se ve una lista a la vez ----------
  const VER = { hoy: { tiendas: 'Tiendas', gente: 'Vendedores', pagos: 'Pagos', top: 'Productos' }, mes: { tiendas: 'Tiendas', semanas: 'Semanas', reponer: 'Reponer', quieto: 'Sin vender' } };
  const opciones = () => Object.entries(VER[PARTE]).filter(([k]) => !TIE || k !== 'tiendas'), ve = () => opciones().some(([k]) => k === VE[PARTE]) ? VE[PARTE] : opciones()[0][0];
  const bloque = (dentro) => `<nav class="rp-ver" aria-label="Qué ver">${opciones().map(([k, n]) => `<button type="button" data-ve="${k}"${k === ve() ? ' aria-current="true"' : ''}>${n}</button>`).join('')}</nav><section class="rp-bloque" aria-label="${VER[PARTE][ve()]}">${dentro}</section>`;
  const dib = (icono, color) => `<span class="ico rp-ico--${color}">${linea(ICONOS[icono])}</span>`, sub = (t) => `<p class="sub">${t}</p>`;
  ICONOS.rpTarjeta = '<rect x="6" y="11" width="36" height="26" rx="5"/><path d="M6 20H42M13 30H21"/>'; ICONOS.rpBilletes = '<rect x="5" y="13" width="38" height="22" rx="4"/><circle cx="24" cy="24" r="5"/><path d="M12 19V20M36 28V29"/>'; ICONOS.rpCelular = '<rect x="14" y="5" width="20" height="38" rx="5"/><path d="M20 24L23 27L29 20M22 37H26"/>';
  // Cada fila: su dibujo, su nombre, el monto y una barra que compara con la más alta
  const fila = (dibujo, n, s, v, tope) => `<li class="rp-fila">${dibujo}<span><b>${n}</b><small>${s}</small></span><em>${S0(v)}</em><i class="rp-barra"><i style="width:${(Math.max(0, v) / tope * 100).toFixed(1)}%"></i></i></li>`;
  const lista = (xs) => `<ul class="rp-filas">${xs.join('')}</ul>`, tope = (xs) => Math.max(...xs, 1);

  function hoy() {
    const xs = delDia(TIE, DIA_R), va = vendidoDe(xs), n = cuantasDe(xs), dif = va - vendidoDe(delDia(TIE, AYER_R, HORA_R)), cual = ve();
    let dentro = '';
    if (cual === 'tiendas') { const ts = Object.keys(SUCURSALES).map((k) => [k, delDia(k, DIA_R)]), m = tope(ts.map(([, y]) => vendidoDe(y))); dentro = lista(ts.map(([k, y]) => fila(dib('tienda', 'cobalto'), SUCURSALES[k], cuantasDe(y) ? plural(cuantasDe(y), 'venta', 'ventas') : 'Sin ventas', vendidoDe(y), m))); }
    if (cual === 'gente') { const gs = vendieron(xs), m = tope(gs.map((g) => g.v)); dentro = lista(gs.map((g) => fila(`<span class="cara">${retrato(g.q.n)}</span>`, g.q.n, plural(g.n, g.q.taller ? 'arreglo' : 'venta', g.q.taller ? 'arreglos' : 'ventas'), g.v, m))); }
    if (cual === 'pagos') { const ps = pagaron(xs), m = tope(ps.map((p) => p.v)), D = { tarjeta: ['rpTarjeta', 'cobalto', 'Tarjeta'], yape: ['rpCelular', 'violeta', 'Yape y Plin'], efectivo: ['rpBilletes', 'verde', 'Efectivo'] }; dentro = lista(ps.map((p) => fila(dib(D[p.k][0], D[p.k][1]), D[p.k][2], plural(p.n, 'pago', 'pagos'), p.v, m))) + sub('Aquí va con IGV: es lo que pagó el cliente.'); }
    if (cual === 'top') { const g = {}; xs.forEach((v) => v.lin.filter((x) => !x.taller).forEach((x) => { const y = g[x.n] = g[x.n] || { x, v: 0, c: 0 }; y.v += signoDe(v) * x.base; y.c += signoDe(v) * x.cant; })); const ys = Object.values(g).filter((y) => y.v > 0).sort((a, b) => b.v - a.v).slice(0, 5), m = tope(ys.map((y) => y.v)); dentro = lista(ys.map((y) => fila(ico(y.x.cat), y.x.n, plural(y.c, 'unidad', 'unidades'), y.v, m))); }
    return `<section class="rp-gano" aria-label="Lo vendido hoy"><p>Hoy vendimos</p><b class="grande">${S0(va)}</b><p class="rp-ayer${dif < 0 ? ' rp-ayer--baja' : ''}">${linea(dif < 0 ? '<path d="M10 14L38 34M38 18V34H22"/>' : '<path d="M10 34L38 14M22 14H38V30"/>')}<span><b>${S0(Math.abs(dif))} ${dif < 0 ? 'menos' : 'más'}</b> que ayer a esta hora</span></p>
      <dl>${COSTOS ? `<div><dt>Ganancia</dt><dd>${S0(ganadoDe(xs))}</dd></div>` : ''}<div><dt>Ventas</dt><dd>${n}</dd></div><div><dt>Cada venta</dt><dd>${S0(n ? va / n : 0)}</dd></div></dl></section>${bloque(dentro)}`;
  }

  // La barra hacia la meta: lo sólido ya se vendió, lo rayado es lo que falta vender al ritmo de ahora
  function camino(p, meta, chico) {
    const ancho = Math.max(p.cierra, meta), pct = (v) => (v / ancho * 100).toFixed(1);
    return `<div class="camino${chico ? ' camino--s' : ''}" role="img" aria-label="Van ${S0(p.va)}, cerraría en ${S0(p.cierra)}. La meta es ${S0(meta)}"><i class="va" style="width:${pct(p.va)}%"></i><i class="fal" style="width:${pct(p.falta)}%"></i><u style="left:${pct(meta)}%"></u></div>`;
  }
  function reponerPronto() {
    const xs = faltan(), van = xs.filter((x) => !NO.has(clave(x)));
    if (!xs.length) return LISTO || `<p class="sub sub--bien">${linea(ICONOS.listo)}Todo alcanza para más de 14 días.</p>`;
    return `${LISTO}${sub('Se acaba en menos de 14 días.')}<div class="rp-lista">${xs.map((x) => { const k = clave(x), si = !NO.has(k), dice = !cuantoHay(x, x.t) ? 'Se acabó' : x.dias ? `En ${plural(x.dias, 'día', 'días')}` : 'Hoy'; return `<label class="uno">${ico(x.cat)}<span><b>${x.n}</b><small>${x.dias < 7 ? `${TIE ? '' : `${SUCURSALES[x.t]} `}<mark>${dice}</mark>` : TIE ? dice : `${SUCURSALES[x.t]}, ${dice.toLowerCase()}`}</small></span>${COMPRA ? `<em class="${si ? '' : 'no'}">Pedir ${x.pedir}</em><input class="tog" type="checkbox" role="switch" data-k="${k}" aria-label="Pedir ${x.pedir} de ${x.n}, ${SUCURSALES[x.t]}"${si ? ' checked' : ''}>` : `<em>Pedir ${x.pedir}</em>`}</label>`; }).join('')}</div>
      ${COMPRA ? `<div class="rp-pide">${FALTA ? `<p class="rp-falta" role="alert">${FALTA}</p>` : COSTOS ? `<p>Costaría cerca de<b>${S0(costoDe(van))}</b></p>` : ''}<button class="btn btn--pri btn--block" type="button" data-crear>${van.length ? `Preparar compra de ${plural(van.length, 'producto', 'productos')}` : 'Preparar compra'}</button></div>` : ''}`;
  }
  function mes() {
    const p = proyeccion(TIE), meta = cfg.meta ? cfg.meta * 100 : p.meta, dif = p.cierra - meta, d = porDia(TIE, meta), cual = ve();
    let dentro = '';
    if (cual === 'tiendas') dentro = `<ul class="rp-filas">${Object.keys(SUCURSALES).map((k) => { const t = proyeccion(k), f = t.cierra - t.meta; return `<li class="rp-fila rp-fila--meta${f >= 0 ? ' rp-fila--si' : ''}">${dib('tienda', f >= 0 ? 'verde' : 'cobalto')}<span><b>${SUCURSALES[k]}</b><small>${f >= 0 ? `Pasaría su meta por ${S0(f)}` : `Le faltarían ${S0(-f)}`}</small></span><em>${S0(t.cierra)}</em>${camino(t, t.meta, true)}</li>`; }).join('')}</ul><p class="clave"><i class="va"></i>Vendido<i class="fal"></i>Lo que falta vender<u></u>Meta</p>`;
    if (cual === 'semanas') { const alto = Math.max(...p.semanas.map((s) => s.va + s.falta)); dentro = `<div class="semanas"><div class="barras">${p.semanas.map((s) => { const t = s.va + s.falta; return `<div${s.b < 20 || s.a > 20 ? '' : ' class="esta"'}><b>${Math.round(t / 100000)}</b><span style="height:calc((100% - 50px) * ${(t / alto).toFixed(4)})">${s.falta ? `<i class="fal" style="flex:${s.falta}"></i>` : ''}${s.va ? `<i class="va" style="flex:${s.va}"></i>` : ''}</span><small>${s.a} a ${s.b}</small></div>`; }).join('')}</div><p class="clave"><i class="va"></i>Vendido<i class="fal"></i>Lo que falta<em>En miles de soles</em></p></div>`; }
    if (cual === 'reponer') dentro = reponerPronto();
    if (cual === 'quieto') { const qs = parado(TIE); dentro = `${sub(`${COSTOS ? `Hay <b>${S0(qs.reduce((s, q) => s + q.vale, 0))}</b> en productos que nadie compra` : 'Productos que nadie compra'} hace más de 90 días.`)}<ul class="rp-filas">${qs.map((q) => `<li class="rp-fila">${ico(q.x.cat)}<span><b>${q.x.n}</b><small>Última venta, ${fechaLarga(q.x.ultima).slice(0, -5)}</small></span><em>Hay ${q.hay}</em></li>`).join('')}</ul>`; }
    return `<section class="rp-gano${dif >= 0 ? ' rp-gano--si' : ''}" aria-label="Cómo cerraría julio"><p>Julio cerraría en</p><b class="grande">${S0(p.cierra)}</b>${camino(p, meta)}<p class="meta"><b>${dif >= 0 ? `Pasaría la meta por ${S0(dif)}` : `Faltarían ${S0(-dif)} para la meta`}</b></p>
      <dl><div><dt>Hay que vender al día</dt><dd>${S0(d.hace)}</dd></div><div><dt>Ahora se vende</dt><dd>${S0(d.va)}</dd></div></dl></section>${bloque(dentro)}`;
  }

  function pantalla() {
    return `<header class="titulo"><h1>Reportes</h1><span class="sel"><select id="tie" aria-label="Tienda"><option value="">Todas</option>${Object.entries(SUCURSALES).map(([k, n]) => `<option value="${k}"${k === TIE ? ' selected' : ''}>${n}</option>`).join('')}</select></span></header>
      <nav class="segmentos rp-partes" aria-label="Reportes">${[['hoy', 'Hoy'], ['mes', 'Este mes']].map(([k, n]) => `<button type="button" data-p="${k}"${k === PARTE ? ' aria-current="page"' : ''}>${n}</button>`).join('')}</nav>
      <main class="cuerpo cuerpo--lista" tabindex="0" aria-label="Reportes">${cfg.error ? vacio('sinRed', 'No pudimos cargar el reporte', 'Revisa la conexión y vuelve a intentar.', '<button class="btn btn--pri" type="button" data-reintentar>Volver a intentar</button>') : `${cfg.sinRed ? nota('sinRed', 'Sin internet. Así estaba hoy a las 13:20.', '', 'rp-nota--red') : ''}${PARTE === 'hoy' ? hoy() : mes()}${ve() === 'pagos' && PARTE === 'hoy' || ve() === 'reponer' && PARTE === 'mes' ? '' : '<p class="pie">Montos sin IGV</p>'}`}</main>${menuApp('reportes', [['inicio', 'Inicio'], ...MODULOS_APP.filter(([m]) => ['vender', 'inventario'].includes(m)), ['reportes', 'Reportes', 'app-proyecciones.html']])}`;
  }
  const pintar = (enfocar) => { const y = $('.cuerpo') ? $('.cuerpo').scrollTop : 0; $('#app').innerHTML = pantalla(); $('.cuerpo').scrollTop = y; if (enfocar && $(enfocar)) $(enfocar).focus(); };
  const aReponer = () => { const c = $('.cuerpo'); c.scrollTop = $('.rp-ver').offsetTop - 8; };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#app button'); if (!b) return;
    const d = b.dataset;
    if ('p' in d) { PARTE = d.p; LISTO = FALTA = ''; pintar(`[data-p="${PARTE}"]`); $('.cuerpo').scrollTop = 0; } else if ('ve' in d) { VE[PARTE] = d.ve; LISTO = FALTA = ''; pintar(`[data-ve="${d.ve}"]`); } else if ('reintentar' in d) { cfg.error = false; pintar(); }
    else if ('crear' in d) {
      const van = faltan().filter((x) => !NO.has(clave(x))); LISTO = '';
      FALTA = !van.length ? 'Prende al menos un producto.' : cfg.sinRed ? 'Necesitas internet para preparar la compra.' : '';
      if (FALTA) { pintar('[data-crear]'); return; }
      const provs = [...new Set(van.map((x) => x.prov))]; ultimos.splice(0, ultimos.length, ...van.map(clave)); ultimos.forEach((k) => PEDIDO.add(k));
      LISTO = nota('listo', `<b>${provs.length > 1 ? `${provs.length} compras en borrador` : 'Compra en borrador'}</b>${provs.length > 1 ? `Una por proveedor: ${provs.slice(0, -1).join(', ')} y ${provs[provs.length - 1]}.` : `Para ${provs[0]}.`} Compras la${provs.length > 1 ? 's' : ''} revisa antes de pedir.`, '<button class="btn btn--sec" type="button" data-deshacer>Deshacer</button>', 'rp-nota--bien'); pintar('[data-deshacer]'); aReponer();
    } else if ('deshacer' in d) { ultimos.forEach((k) => PEDIDO.delete(k)); LISTO = ''; pintar('[data-crear]'); aReponer(); }
  });
  document.addEventListener('change', (e) => { const t = e.target; if (t.id === 'tie') { TIE = t.value; LISTO = FALTA = ''; pintar('#tie'); $('.cuerpo').scrollTop = 0; } else if (t.dataset.k) { if (t.checked) NO.delete(t.dataset.k); else NO.add(t.dataset.k); FALTA = ''; pintar(`[data-k="${t.dataset.k}"]`); } });
  pintar();
  if (cfg.crea) $('[data-crear]').click();
  if (cfg.ve === 'reponer') aReponer();
}
