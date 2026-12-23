// Reportes (RF-REP-01 y 02). Usa admin.js, catalogo-datos.js, catalogo-dibujos.js, base.js, taller.js, pos-dibujos.js, comisiones-datos.js y reportes-datos.js.
{
  const VISTAS = {
    'hoy': { titulo: 'El día' },
    'otro-dia': { dia: '2027-07-16', titulo: 'Otro día' },
    'dia-este-mes': { top: 'mes', titulo: 'Lo más vendido del mes' },
    'dia-de-una-tienda': { t: 'MIR', titulo: 'El día de una tienda' },
    'dia-sin-ventas': { dia: '2027-07-18', t: 'SIS', titulo: 'Un día sin ventas' },
    'ventas': { tab: 'ventas', titulo: 'Ventas del mes' },
    'ventas-por-marca': { tab: 'ventas', por: 'marca', titulo: 'Ventas por marca' },
    'ventas-por-producto': { tab: 'ventas', por: 'prod', titulo: 'Ventas por producto' },
    'ventas-por-tienda': { tab: 'ventas', por: 'tienda', titulo: 'Ventas por tienda' },
    'ventas-de-una-tienda': { tab: 'ventas', t: 'CEN', titulo: 'Ventas de una tienda' },
    'mes-anterior': { tab: 'ventas', mes: '2027-06', titulo: 'Junio' },
    'mes-sin-ventas': { tab: 'ventas', mes: '2027-08', titulo: 'Mes sin ventas' },
    'mercaderia': { tab: 'merca', titulo: 'Mercadería' },
    'se-acaba': { tab: 'merca', f: 'pronto', titulo: 'Se acaba pronto' },
    'no-se-vende': { tab: 'merca', f: 'quieto', titulo: 'No se vende' },
    'producto': { tab: 'merca', sel: 'MBA-M3-13', titulo: 'Entradas y salidas' },
    'mercaderia-de-una-tienda': { tab: 'merca', t: 'MIR', titulo: 'Mercadería de una tienda' },
    'nada-se-acaba': { tab: 'merca', f: 'pronto', lleno: true, titulo: 'Nada se acaba pronto' },
    'descargado': { tab: 'ventas', baja: true, titulo: 'Reporte descargado' },
    'jefe-de-tienda': { yo: 'hsalas', titulo: 'Jefe de tienda' },
    'jefe-de-tienda-ventas': { yo: 'hsalas', tab: 'ventas', titulo: 'Jefe de tienda, ventas' },
    'jefe-de-tienda-mercaderia': { yo: 'hsalas', tab: 'merca', titulo: 'Jefe de tienda, mercadería' },
    'contador': { yo: 'scampos', tab: 'merca', titulo: 'Contador' },
    'error': { error: true, titulo: 'No cargó' },
  };
  const cfg = abrirVista(VISTAS, 'hoy'), YO = USUARIOS.find((x) => x.u === (cfg.yo || 'rbenavides')), PUEDE = (a) => permsDe(YO).has(`reportes.${a}`), GANA = PUEDE('ganancia');
  DESTINOS.reportes = 'web-reportes.html'; DESTINOS.personal = 'web-sueldos.html'; DESTINOS.finanzas = 'web-finanzas.html'; DESTINOS.ventas = 'web-comisiones.html';
  $('#riel').innerHTML = riel(YO, PERFIL[YO.asig[0][0]].n, 'reportes');
  const MIAS = YO.asig[0][1] === '*' ? Object.keys(SUCURSALES) : YO.asig[0][1].split(' ');
  if (cfg.lleno) SKU.forEach((x) => { x.hay = [40, 40, 40]; });

  let TAB = cfg.tab || 'dia', TIE = cfg.t || (MIAS.length > 1 ? '' : MIAS[0]), DIA = cfg.dia || DIA_R, TOP = cfg.top || 'dia', MES = cfg.mes || MES_R, POR = cfg.por || 'cat', F = cfg.f || '', SEL = cfg.sel || '', PAG = -1, PAGK = 0, HECHO = '';
  const TABS = { dia: 'El día', ventas: 'Ventas', merca: 'Mercadería' }, S0 = (c) => enteros(c / 100), mayus = (t) => t[0].toUpperCase() + t.slice(1);
  const elige = (id, dice, xs, v) => `<span class="sel"><select id="${id}" aria-label="${dice}">${xs.map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${n}</option>`).join('')}</select></span>`;
  const hecho = () => HECHO ? `<p class="hecho" role="status">${linea(ICONOS.listo)}<span>${HECHO}</span></p>` : '';
  const xsT = () => enTienda(HECHAS, TIE), corta = (iso) => fechaLarga(iso).slice(0, -5);
  const SEMANA = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], isoDe = (n) => new Date(n * 864e5).toISOString().slice(0, 10), nomDia = (iso) => SEMANA[new Date(dia(iso) * 864e5).getUTCDay()];
  const cual = (iso) => iso === DIA_R ? 'Hoy' : iso === '2027-07-19' ? 'Ayer' : `El ${corta(iso)}`;
  const cabeza = (mas = '') => `<header class="head"><h1>Reportes</h1><nav class="segmentos" aria-label="Reportes">${Object.entries(TABS).map(([k, n]) => `<button type="button" data-tab="${k}"${k === TAB ? ' aria-current="page"' : ''}>${n}</button>`).join('')}</nav><span class="re-igv">Montos sin IGV</span><div class="head__acts">${mas}${MIAS.length > 1 ? elige('tie', 'Tienda', [['', 'Todas las tiendas'], ...MIAS.map((k) => [k, SUCURSALES[k]])], TIE) : ''}${PUEDE('exportar') ? '<button class="btn btn--papel" type="button" data-bajar>Descargar Excel</button>' : ''}</div></header>`;
  const numero = (k, n, sub = '', clase = '') => `<div class="${clase}"><dt>${k}</dt><dd>${n}</dd>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const comoVa = (a, b, contra) => { const p = Math.round((a / b - 1) * 100); return !b ? '' : `${p === 0 ? 'Igual' : `${Math.abs(p)} % ${p > 0 ? 'más' : 'menos'}`} que ${contra}`; };

  // ---------- Junta lo vendido por categoría, marca, producto o tienda ----------
  const POR_QUE = { cat: 'Categoría', marca: 'Marca', prod: 'Producto', tienda: 'Tienda' };
  function juntar(xs, por) {
    const m = {};
    xs.forEach((v) => v.lin.forEach((x) => { const k = por === 'tienda' ? v.t : x.taller ? 'taller' : por === 'cat' ? x.cat : por === 'marca' ? x.marca : x.n, s = signoDe(v), g = m[k] = m[k] || { k, n: k === 'taller' ? 'Arreglos' : por === 'tienda' ? SUCURSALES[k] : por === 'cat' ? CAT[k].n : k, x, vende: 0, gana: 0, cant: 0 }; g.vende += s * x.base; g.gana += s * (x.base - (x.costo || 0)); g.cant += s * (x.cant || 1); }));
    return Object.values(m).filter((g) => g.vende > 0).sort((a, b) => b.vende - a.vende);
  }
  const dibujoG = (g, por) => por === 'tienda' ? `<span class="ico re-tienda">${linea(ICONOS.tienda)}</span>` : por === 'marca' && g.k !== 'taller' ? `<span class="ico re-marca">${esc(g.n[0])}</span>` : g.x.taller ? `<span class="ico re-marca">${linea(ICONOS.servicio)}</span>` : ico(g.x.cat);

  // ---------- El día: cuánto se vendió, cada tienda y lo más vendido. Tocar otro día lo muestra ahí mismo ----------
  function pintarDia() {
    const de = (iso) => xsT().filter((v) => v.f === iso), xs = de(DIA), siete = Array.from({ length: 7 }, (_, i) => isoDe(dia(DIA_R) - 6 + i)), tope = Math.max(...siete.map((d) => vendidoDe(de(d))), 1), n = cuantasDe(xs), vend = vendidoDe(xs);
    const tiendas = MIAS.length > 1 ? MIAS.map((k) => [k, vendidoDe(enTienda(HECHAS, k).filter((v) => v.f === DIA)), cuantasDe(enTienda(HECHAS, k).filter((v) => v.f === DIA))]) : [], topeT = Math.max(...tiendas.map(([, v]) => v), 1);
    const top = juntar(TOP === 'dia' ? xs : xsT().filter((v) => v.f.startsWith(MES_R)), 'prod').filter((g) => !g.x.taller).slice(0, 8);
    $('#main').innerHTML = `${cabeza()}<div class="body"><div class="izq"><section class="table re-panel" aria-label="Lo vendido">${hecho()}<dl class="re-num">${numero(`${cual(DIA)} vendimos`, S0(vend), '', 're-num__g')}${numero('Ventas', n)}${numero('Promedio por venta', S0(n ? vend / n : 0))}</dl>
        <h2 class="re-t">Los últimos 7 días</h2><div class="re-siete">${siete.map((d) => { const v = vendidoDe(de(d)); return `<button type="button" data-dia="${d}" aria-pressed="${d === DIA}" aria-label="${mayus(cual(d))}, ${S0(v)}"><b>${S0(v)}</b><i style="height:calc((100% - 66px) * ${Math.max(0, v / tope).toFixed(4)})"></i><span>${d === DIA_R ? 'Hoy' : `${nomDia(d)} ${Number(d.slice(8))}`}</span></button>`; }).join('')}</div>
        ${tiendas.length ? `<h2 class="re-t">Cada tienda, ${cual(DIA).toLowerCase()}</h2><div class="re-tiendas">${tiendas.map(([k, v, c]) => `<div class="${TIE && TIE !== k ? 're-otra' : ''}">${linea(ICONOS.tienda)}<span>${SUCURSALES[k]}<small>${c ? plural(c, 'venta', 'ventas') : 'Sin ventas'}</small></span><i><i style="width:${Math.max(0, v / topeT * 100).toFixed(1)}%"></i></i><b>${S0(v)}</b></div>`).join('')}</div>` : ''}</section></div>
      <aside class="side re-side" aria-label="Lo más vendido"><h2>Lo más vendido</h2><div class="segmentos re-seg" role="group" aria-label="De cuándo">${[['dia', cual(DIA)], ['mes', 'Este mes']].map(([k, t]) => `<button type="button" data-top="${k}"${k === TOP ? ' aria-current="true"' : ''}>${t}</button>`).join('')}</div>
        ${top.length ? `<ol class="re-top">${top.map((g) => `<li>${ico(g.x.cat)}<span><b>${g.n}</b><small>${plural(g.cant, 'unidad', 'unidades')}</small></span><em>${S0(g.vende)}</em></li>`).join('')}</ol>` : `<p class="nota">${DIA === DIA_R ? 'Todavía no hay ventas hoy.' : 'Ese día no hubo ventas.'}</p>`}</aside></div>`;
  }

  // ---------- Ventas del mes: día por día, y de dónde salieron ----------
  function pintarVentas() {
    const hoyMes = MES === MES_R, dias = MES === '2027-06' ? 30 : 31, xs = xsT().filter((v) => v.f.startsWith(MES)), va = vendidoDe(xs), g = ganadoDe(xs), hasta = hoyMes ? 20 : dias;
    const antes = vendidoDe(xsT().filter((v) => v.f.startsWith('2027-06') && Number(v.f.slice(8)) <= hasta)), porDia = Array.from({ length: dias }, (_, i) => vendidoDe(xs.filter((v) => Number(v.f.slice(8)) === i + 1))), alto = Math.max(...porDia, 1), paso = [100000, 200000, 500000, 1000000, 2000000].find((p) => alto / p <= 4) || 5000000, techo = Math.ceil(alto / paso) * paso;
    const gs = juntar(xs, POR).slice(0, 9), tope = gs.length ? gs[0].vende : 1;
    $('#main').innerHTML = `${cabeza(elige('mes', 'Mes', Object.entries(NOMBRE_MES).map(([k, n]) => [k, mayus(n)]), MES))}${!xs.length ? `<section class="panel">${vacio('reportes', `Todavía no hay ventas en ${NOMBRE_MES[MES]}`, 'El reporte se llena solo con cada venta.', '<button class="btn btn--pri" type="button" data-julio>Ver julio</button>')}</section>`
      : `<div class="body"><div class="izq"><section class="table re-panel" aria-label="Ventas de ${NOMBRE_MES[MES]}">${hecho()}<dl class="re-num">${numero(`Vendimos en ${NOMBRE_MES[MES]}`, S0(va), hoyMes ? comoVa(va, antes, 'en junio a esta fecha') : 'Mes completo', 're-num__g')}${GANA ? numero('Ganancia', S0(g), `S/ ${Math.round(g / va * 100)} de cada S/ 100`) : ''}</dl>
          <h2 class="re-t">Día por día</h2><div class="re-mes" style="--n:${dias}">${Array.from({ length: Math.round(techo / paso) + 1 }, (_, i) => `<span class="re-eje" style="bottom:calc(30px + (100% - 30px) * ${(i * paso / techo).toFixed(4)})"><em>${i ? monto(i * paso / 100) : ''}</em></span>`).join('')}
            <div class="re-cols">${porDia.map((v, i) => { const d = `${MES}-${String(i + 1).padStart(2, '0')}`, futuro = hoyMes && i + 1 > 20; return `<button type="button" data-col="${d}"${futuro ? ' disabled' : ''} aria-label="${corta(d)}, ${futuro ? 'todavía no llega' : S0(v)}"><i style="height:${Math.max(0, v / techo * 100).toFixed(2)}%"></i><span class="${(i + 1) % 5 && i ? 're-chico' : ''}">${(i + 1) % 5 && i ? '' : i + 1}</span></button>`; }).join('')}</div><p class="re-dice" id="dice" role="status" hidden></p></div></section></div>
        <aside class="side re-side" aria-label="De dónde salió"><h2>De dónde salió</h2><div class="segmentos re-seg" role="group" aria-label="Ver por">${Object.entries(POR_QUE).filter(([k]) => k !== 'tienda' || (MIAS.length > 1 && !TIE)).map(([k, t]) => `<button type="button" data-por="${k}"${k === POR ? ' aria-current="true"' : ''}>${t}</button>`).join('')}</div>
          <ul class="re-de">${gs.map((x) => `<li>${dibujoG(x, POR)}<div><p><b>${x.n}</b><em>${S0(x.vende)}</em></p><p class="re-dos"><span class="re-b" style="width:${(x.vende / tope * 100).toFixed(1)}%"></span></p>${GANA ? `<small>Ganancia ${S0(x.gana)}</small>` : ''}</div></li>`).join('')}</ul></aside></div>`}`;
  }

  // ---------- Mercadería: cuánto vale, para cuántos días alcanza y qué entró y salió ----------
  const FM = { '': ['Todo', () => true], pronto: ['Se acaba pronto', (x) => alcanza(x, TIE) < 14], quieto: ['No se vende', quieto] };
  const queda = (x) => { const d = alcanza(x, TIE), h = cuantoHay(x, TIE); return quieto(x) ? `Hace ${dia(DIA_R) - dia(x.ultima)} días que no se vende` : !h ? 'Se acabó' : d === Infinity ? 'Sin ventas recientes' : d === 0 ? 'Se acaba hoy' : d > 90 ? 'Alcanza más de 3 meses' : `Alcanza ${plural(d, 'día', 'días')}`; };
  function fichaP(x) {
    const ks = kardexDe(x, TIE), { filas, pie } = pagina(ks, PAGK, 6), alMes = Math.round(ritmo(x, TIE) * 30);
    return `<div class="re-prod">${ico(x.cat)}<div><h2>${x.n}</h2><small>${x.marca}</small></div></div>${MIAS.length > 1 ? `<dl class="re-hay">${MIAS.map((k) => `<div class="${TIE && TIE !== k ? 're-otra' : ''}"><dt>${SUCURSALES[k]}</dt><dd>${cuantoHay(x, k)}</dd></div>`).join('')}</dl>` : ''}
      <dl class="datos">${dato('vender', 'Se venden al mes', alMes || 'Ninguna')}${dato('fecha', quieto(x) ? 'Última venta' : 'Lo que hay', quieto(x) ? fechaLarga(x.ultima) : queda(x))}${GANA ? dato('finanzas', 'Cuesta cada una', S(x.costo)) : ''}</dl>
      ${ks.length ? `<h3 class="re-t">Entró y salió</h3><ul class="re-kar">${filas.map((m) => `<li><time>${corta(m.f)}</time><span>${m.que}<small>${TIE ? '' : `${SUCURSALES[m.t]}, `}${m.doc}</small></span><b class="${m.c > 0 ? 're-mas' : ''}">${m.c > 0 ? '+' : '−'}${Math.abs(m.c)}</b><em>Quedan ${m.queda}</em></li>`).join('')}</ul>${pie ? `<div class="foot"><span>${PAGK * 6 + 1} a ${Math.min(ks.length, (PAGK + 1) * 6)} de ${ks.length}</span>${pie.replace(/data-pag/g, 'data-pagk')}</div>` : ''}` : quieto(x) ? '<p class="nota">Conviene rematarlo o dejar de pedirlo.</p>' : ''}`;
  }
  function pintarMerca() {
    const valor = (x) => cuantoHay(x, TIE) * x.costo, todo = SKU.slice(), xs = todo.filter(FM[F][1]).sort((a, b) => F === 'pronto' ? alcanza(a, TIE) - alcanza(b, TIE) : GANA ? valor(b) - valor(a) : cuantoHay(b, TIE) - cuantoHay(a, TIE)), suma = (ys) => ys.reduce((s, x) => s + valor(x), 0), quietos = todo.filter(quieto);
    if (!xs.some((x) => x.sku === SEL)) { SEL = xs.length ? xs[0].sku : ''; PAGK = 0; } if (PAG < 0) PAG = Math.max(0, Math.floor(xs.findIndex((x) => x.sku === SEL) / 8));
    const { filas, pie } = pagina(xs, PAG, 8);
    $('#main').innerHTML = `${cabeza()}<div class="body"><div class="izq"><section class="table re-panel re-merca" aria-label="Mercadería">${hecho()}<div class="re-arriba">${GANA ? `<dl class="re-num">${numero('Tenemos en mercadería', S0(suma(todo)), '', 're-num__g')}${numero('No se vende', S0(suma(quietos)))}</dl>` : ''}<div class="re-filtros" role="group" aria-label="Ver">${Object.entries(FM).map(([k, [n, si]]) => `<button class="filtro" type="button" data-f="${k}" aria-pressed="${k === F}">${n}<b>${todo.filter(si).length}</b></button>`).join('')}</div></div>
        ${!xs.length ? vacio('listo', 'Nada se acaba pronto', 'Todo alcanza para más de 14 días.', '<button class="btn btn--pri" type="button" data-f="">Ver todo</button>') : `<div class="table__row table__row--head"><span>Producto</span><span class="num">Hay</span>${GANA ? '<span class="num">Vale</span>' : ''}</div>
        ${filas.map((x) => { const d = alcanza(x, TIE), ya = !quieto(x) && d < 7; return `<div class="table__row fila${x.sku === SEL ? ' table__row--sel' : ''}" data-p="${x.sku}" role="button" tabindex="0" aria-pressed="${x.sku === SEL}">${ico(x.cat)}<div><div class="cell-main">${x.n}</div></div><span class="${ya ? 'pildora pildora--ya' : 'cell-sub'}">${queda(x)}</span><b class="num">${cuantoHay(x, TIE)}</b>${GANA ? `<b class="num">${S0(valor(x))}</b>` : ''}</div>`; }).join('')}${pie ? `<div class="foot"><span>${PAG * 8 + 1} a ${Math.min(xs.length, (PAG + 1) * 8)} de ${xs.length} productos</span>${pie}</div>` : ''}`}</section></div>
      <aside class="side re-side" aria-label="Producto">${xs.length ? fichaP(SKU.find((x) => x.sku === SEL)) : ''}</aside></div>`;
    if (!xs.length) $('.re-side').remove();
  }

  const pintar = (enfocar) => {
    if (cfg.error) $('#main').innerHTML = `${cabeza()}<section class="panel">${vacio('sinRed', 'No pudimos cargar el reporte', 'Revisa la conexión y vuelve a intentar.', '<button class="btn btn--pri" type="button" data-reintentar>Volver a intentar</button>')}</section>`;
    else ({ dia: pintarDia, ventas: pintarVentas, merca: pintarMerca })[TAB]();
    if (enfocar && $(enfocar)) $(enfocar).focus();
  };
  document.addEventListener('click', (e) => {
    const p = e.target.closest('[data-p]'), b = e.target.closest('#main button');
    if (p) { HECHO = ''; SEL = p.dataset.p; PAGK = 0; pintar(`[data-p="${SEL}"]`); return; }
    if (!b) return;
    const d = b.dataset; HECHO = '';
    const otraPag = (k, n) => { pintar(); const x = $(`[data-${k}="${n}"]:not(:disabled)`) || $(`[data-${k}]:not(:disabled)`); if (x) x.focus(); };
    if ('tab' in d) { TAB = d.tab; PAG = -1; pintar(`[data-tab="${TAB}"]`); } else if ('dia' in d) { DIA = d.dia; TOP = 'dia'; pintar(`[data-dia="${DIA}"]`); } else if ('col' in d) { TAB = 'dia'; DIA = d.col; TOP = 'dia'; pintar('[data-tab="dia"]'); }
    else if ('top' in d) { TOP = d.top; pintar(`[data-top="${TOP}"]`); } else if ('por' in d) { POR = d.por; pintar(`[data-por="${POR}"]`); } else if ('f' in d) { F = d.f; PAG = 0; SEL = ''; pintar(`[data-f="${F}"]`); } else if ('pag' in d) { PAG += Number(d.pag); otraPag('pag', d.pag); }
    else if ('pagk' in d) { PAGK += Number(d.pagk); otraPag('pagk', d.pagk); } else if ('bajar' in d) { HECHO = `Se descargó ${{ dia: `ventas-${DIA}`, ventas: `ventas-${NOMBRE_MES[MES]}-2027`, merca: 'mercaderia-20-julio-2027' }[TAB]}.xlsx.`; pintar('[data-bajar]'); } else if ('reintentar' in d) { cfg.error = false; pintar(); } else if ('julio' in d) { MES = MES_R; pintar('#mes'); }
  });
  document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-p]')) { e.preventDefault(); e.target.click(); } });
  document.addEventListener('change', (e) => { const t = e.target; if (t.id !== 'mes' && t.id !== 'tie') return; HECHO = ''; PAG = -1; if (t.id === 'mes') MES = t.value; else { TIE = t.value; if (TIE && POR === 'tienda') POR = 'cat'; } pintar(`#${t.id}`); });
  // Al pasar por un día, dice cuánto se vendió. También con el teclado
  const dice = (e) => { const c = e.target.closest && e.target.closest('[data-col]'), p = $('#dice'); if (!p) return; p.hidden = !c || c.disabled; if (p.hidden) return; p.innerHTML = `${mayus(nomDia(c.dataset.col))} ${corta(c.dataset.col)}<b>${c.getAttribute('aria-label').split(', ').pop()}</b>`; const w = c.offsetLeft + c.offsetWidth / 2 + c.parentElement.offsetLeft; p.style.left = `${Math.min(Math.max(w, 80), c.parentElement.parentElement.offsetWidth - 80)}px`; };
  document.addEventListener('mouseover', dice); document.addEventListener('focusin', dice);
  pintar();
  if (cfg.baja) $('[data-bajar]').click();
}
