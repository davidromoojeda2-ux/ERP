// Reportes y proyecciones en la app (RF-REP-02 y 03, CU-13). Usa admin.js, catalogo-datos.js, catalogo-dibujos.js, base.js, taller.js, comisiones-datos.js y reportes-datos.js.
{
  const VISTAS = {
    'hoy': { titulo: 'Hoy' },
    'hoy-una-tienda': { t: 'CEN', titulo: 'Hoy, una tienda' },
    'mes': { p: 'mes', titulo: 'Este mes' },
    'mes-una-tienda': { p: 'mes', t: 'MIR', titulo: 'Este mes, una tienda' },
    'pasa-la-meta': { p: 'mes', t: 'MIR', meta: 90000, titulo: 'Pasaría la meta' },
    'reponer': { p: 'mes', baja: true, titulo: 'Qué reponer' },
    'compra-creada': { p: 'mes', crea: true, titulo: 'Compra en borrador' },
    'compra-nada': { p: 'mes', ninguno: true, crea: true, titulo: 'Compra sin productos' },
    'nada-que-reponer': { p: 'mes', lleno: true, baja: true, titulo: 'Nada que reponer' },
    'sin-internet': { sinRed: true, titulo: 'Sin internet' },
    'compra-sin-internet': { p: 'mes', sinRed: true, crea: true, titulo: 'Compra sin internet' },
    'error': { error: true, titulo: 'No cargó' },
  };
  const cfg = abrirVista(VISTAS, 'hoy');
  // El gerente puede dejar la compra en borrador desde la sugerencia (CU-13, postcondición)
  PERFIL.gerente.perms.add('compras.crear');
  const YO = USUARIOS.find((x) => x.u === 'rbenavides'), COMPRA = permsDe(YO).has('compras.crear'), S0 = (c) => enteros(c / 100);
  if (cfg.lleno) SKU.forEach((x) => { x.hay = [40, 40, 40]; });
  if (cfg.sinRed) $('#senal').textContent = 'Sin señal 64 %';
  let PARTE = cfg.p || 'hoy', TIE = cfg.t || '', LISTO = '', FALTA = '';
  const clave = (x) => `${x.sku}-${x.t}`, NO = new Set(cfg.ninguno ? reponer().map(clave) : []), PEDIDO = new Set(), ultimos = [];
  const faltan = () => reponer(TIE).filter((x) => !PEDIDO.has(clave(x)));
  const nota = (icono, t, mas = '', clase = '') => `<p class="rp-nota ${clase}" role="status">${linea(ICONOS[icono])}<span>${t}</span>${mas}</p>`;

  function hoy() {
    const de = (t) => enTienda(HECHAS, t).filter((v) => v.f === DIA_R), xs = de(TIE), va = vendidoDe(xs), n = cuantasDe(xs), tiendas = Object.keys(SUCURSALES).map((k) => [k, vendidoDe(de(k)), cuantasDe(de(k))]), tope = Math.max(...tiendas.map(([, v]) => v), 1), m = {};
    xs.forEach((v) => v.lin.filter((x) => !x.taller).forEach((x) => { const g = m[x.n] = m[x.n] || { x, vende: 0, cant: 0 }; g.vende += signoDe(v) * x.base; g.cant += signoDe(v) * x.cant; }));
    return `<section class="rp-gano" aria-label="Lo vendido hoy"><p>Hoy vendimos</p><b class="grande">${S0(va)}</b><dl><div><dt>Ventas</dt><dd>${n}</dd></div><div><dt>Promedio por venta</dt><dd>${S0(n ? va / n : 0)}</dd></div></dl></section>
      ${TIE ? '' : `<h2>Cada tienda</h2>${tiendas.map(([k, v, c]) => `<div class="tie"><span>${SUCURSALES[k]}<small>${c ? plural(c, 'venta', 'ventas') : 'Sin ventas'}</small></span><b>${S0(v)}</b><i><i style="width:${(Math.max(0, v) / tope * 100).toFixed(1)}%"></i></i></div>`).join('')}`}
      <h2>Lo más vendido</h2><ul class="top">${Object.values(m).filter((g) => g.vende > 0).sort((a, b) => b.vende - a.vende).slice(0, 5).map((g) => `<li>${ico(g.x.cat)}<span><b>${g.x.n}</b><small>${plural(g.cant, 'unidad', 'unidades')}</small></span><em>${S0(g.vende)}</em></li>`).join('')}</ul>`;
  }

  function mes() {
    const p = proyeccion(TIE), meta = cfg.meta ? cfg.meta * 100 : p.meta, dif = p.cierra - meta, ancho = Math.max(p.cierra, meta), pct = (v) => (v / ancho * 100).toFixed(1), alto = Math.max(...p.semanas.map((s) => s.va + s.falta)), xs = faltan(), van = xs.filter((x) => !NO.has(clave(x)));
    return `<section class="rp-gano${dif >= 0 ? ' rp-gano--si' : ''}" aria-label="Cómo cerraría julio"><p>Julio cerraría en</p><b class="grande">${S0(p.cierra)}</b>
        <div class="camino" role="img" aria-label="Van ${S0(p.va)}, faltarían vender ${S0(p.falta)}. La meta es ${S0(meta)}"><i class="va" style="width:${pct(p.va)}%"></i><i class="fal" style="width:${pct(p.falta)}%"></i><u style="left:${pct(meta)}%"></u></div>
        <p class="meta"><b>${dif >= 0 ? `Pasaría la meta por ${S0(dif)}` : `Faltarían ${S0(-dif)} para la meta`}</b>Van ${S0(p.va)} y la meta es ${S0(meta)}.</p></section>
      <h2>Semana por semana</h2><div class="semanas"><div class="barras">${p.semanas.map((s) => { const t = s.va + s.falta; return `<div${s.b < 20 || s.a > 20 ? '' : ' class="esta"'}><b>${Math.round(t / 100000)}</b><span style="height:calc((100% - 50px) * ${(t / alto).toFixed(4)})">${s.falta ? `<i class="fal" style="flex:${s.falta}"></i>` : ''}${s.va ? `<i class="va" style="flex:${s.va}"></i>` : ''}</span><small>${s.a} a ${s.b}</small></div>`; }).join('')}</div><p class="clave"><i class="va"></i>Vendido<i class="fal"></i>Lo que vendería<em>En miles de soles</em></p></div>
      <h2 id="reponer">Reponer pronto</h2>${LISTO}
      ${xs.length ? `<p class="sub">Lo que alcanza para menos de 14 días.</p><div class="rp-lista">${xs.map((x) => { const k = clave(x), si = !NO.has(k), ya = x.dias < 7; return `<label class="uno">${ico(x.cat)}<span><b>${x.n}</b><small>${TIE ? '' : `${SUCURSALES[x.t]}. `}${ya ? `<mark>${cuantoHay(x, x.t) ? x.dias ? `Alcanza ${plural(x.dias, 'día', 'días')}` : 'Se acaba hoy' : 'Se acabó'}</mark>` : `Alcanza ${x.dias} días`}</small></span>${COMPRA ? `<em class="${si ? '' : 'no'}">Pedir ${x.pedir}</em><input class="tog" type="checkbox" role="switch" data-k="${k}" aria-label="Pedir ${x.pedir} de ${x.n}, ${SUCURSALES[x.t]}"${si ? ' checked' : ''}>` : `<em>Pedir ${x.pedir}</em>`}</label>`; }).join('')}</div>
        ${COMPRA ? `${FALTA ? `<p class="rp-falta" role="alert">${FALTA}</p>` : ''}<button class="btn btn--pri btn--block" type="button" data-crear>${van.length ? `Preparar compra de ${plural(van.length, 'producto', 'productos')}` : 'Preparar compra'}</button>` : ''}` : LISTO ? '' : `<p class="sub sub--bien">${linea(ICONOS.listo)}Todo alcanza para más de 14 días.</p>`}`;
  }

  function pantalla() {
    return `<header class="titulo"><h1>Reportes</h1><span class="sel"><select id="tie" aria-label="Tienda"><option value="">Todas</option>${Object.entries(SUCURSALES).map(([k, n]) => `<option value="${k}"${k === TIE ? ' selected' : ''}>${n}</option>`).join('')}</select></span></header>
      <nav class="segmentos rp-partes" aria-label="Reportes">${[['hoy', 'Hoy'], ['mes', 'Este mes']].map(([k, n]) => `<button type="button" data-p="${k}"${k === PARTE ? ' aria-current="page"' : ''}>${n}</button>`).join('')}</nav>
      <main class="cuerpo cuerpo--lista" tabindex="0" aria-label="Reportes">${cfg.error ? vacio('sinRed', 'No pudimos cargar el reporte', 'Revisa la conexión y vuelve a intentar.', '<button class="btn btn--pri" type="button" data-reintentar>Volver a intentar</button>') : `${cfg.sinRed ? nota('sinRed', 'Sin internet. Así estaba hoy a las 13:20.', '', 'rp-nota--red') : ''}${PARTE === 'hoy' ? hoy() : mes()}<p class="pie">Montos sin IGV</p>`}</main>${menuApp('reportes', [['inicio', 'Inicio'], ...MODULOS_APP.filter(([m]) => ['vender', 'inventario'].includes(m)), ['reportes', 'Reportes', 'app-proyecciones.html']])}`;
  }
  const pintar = (enfocar) => { const y = $('.cuerpo') ? $('.cuerpo').scrollTop : 0; $('#app').innerHTML = pantalla(); $('.cuerpo').scrollTop = y; if (enfocar && $(enfocar)) $(enfocar).focus(); };
  const aReponer = () => { const c = $('.cuerpo'); c.scrollTop = $('#reponer').offsetTop - 8; };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#app button'); if (!b) return;
    const d = b.dataset;
    if ('p' in d) { PARTE = d.p; LISTO = FALTA = ''; pintar(`[data-p="${PARTE}"]`); $('.cuerpo').scrollTop = 0; } else if ('reintentar' in d) { cfg.error = false; pintar(); }
    else if ('crear' in d) {
      const van = faltan().filter((x) => !NO.has(clave(x))); LISTO = '';
      FALTA = !van.length ? 'Prende al menos un producto.' : cfg.sinRed ? 'Necesitas internet para preparar la compra.' : '';
      if (FALTA) { pintar('[data-crear]'); $('[data-crear]').scrollIntoView({ block: 'nearest' }); return; }
      const provs = [...new Set(van.map((x) => x.prov))]; ultimos.splice(0, ultimos.length, ...van.map(clave)); ultimos.forEach((k) => PEDIDO.add(k));
      LISTO = nota('listo', `<b>${provs.length > 1 ? `${provs.length} compras en borrador` : 'Compra en borrador'}</b>${provs.length > 1 ? `Una por proveedor: ${provs.slice(0, -1).join(', ')} y ${provs[provs.length - 1]}.` : `Para ${provs[0]}.`} Compras la${provs.length > 1 ? 's' : ''} revisa antes de pedir.`, '<button class="btn btn--sec" type="button" data-deshacer>Deshacer</button>', 'rp-nota--bien'); pintar('[data-deshacer]'); aReponer();
    } else if ('deshacer' in d) { ultimos.forEach((k) => PEDIDO.delete(k)); LISTO = ''; pintar('[data-crear]'); aReponer(); }
  });
  document.addEventListener('change', (e) => { const t = e.target; if (t.id === 'tie') { TIE = t.value; LISTO = FALTA = ''; pintar('#tie'); $('.cuerpo').scrollTop = 0; } else if (t.dataset.k) { if (t.checked) NO.delete(t.dataset.k); else NO.add(t.dataset.k); FALTA = ''; pintar(`[data-k="${t.dataset.k}"]`); } });
  pintar();
  if (cfg.crea) $('[data-crear]').click();
  if (cfg.baja) aReponer();
}
