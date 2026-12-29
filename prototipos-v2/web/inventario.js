// Inventario en el ERP web. Los botones salen de los permisos de la persona; el servidor decide.
{
  const PERSONAS = {
    almacenero: { n: 'Pedro Huamán', perfil: 'Almacenero', t: 'MIR', puede: ['trasladar', 'ajustar'] },
    gerente: { n: 'Raúl Benavides', perfil: 'Gerente', puede: ['aprobar', 'costo'] },
  };
  const VISTAS = {
    'stock': { pane: 'stock', titulo: 'Stock' },
    'stock-sin-resultados': { pane: 'stock', q: 'Nokia', titulo: 'Sin resultados' },
    'stock-vacio': { pane: 'stock', vacio: true, titulo: 'Stock vacío' },
    'stock-error': { pane: 'stock', error: true, titulo: 'Error al cargar' },
    'producto': { pane: 'producto', sku: 'EP-TA800', yo: 'gerente', titulo: 'Movimientos con costo' },
    'producto-sin-costo': { pane: 'producto', sku: 'EP-TA800', titulo: 'Movimientos sin costo' },
    'producto-equipos': { pane: 'producto', sku: 'SM-A556-256', ver: 'equipos', titulo: 'Equipos con IMEI' },
    'ajuste': { pane: 'producto', sku: 'EP-TA800', hoja: 'ajuste', titulo: 'Registrar ajuste' },
    'ajuste-equipo': { pane: 'producto', sku: 'SM-A556-256', ver: 'equipos', hoja: 'ajuste', titulo: 'Ajuste de un equipo' },
    'ajuste-imei-malo': { pane: 'producto', sku: 'SM-A556-256', ver: 'equipos', hoja: 'ajuste', motivo: 'Encontrado', serie: '35210411871000', mal: true, titulo: 'IMEI mal escrito' },
    'ajuste-enviado': { pane: 'producto', sku: 'EP-TA800', aviso: 'Ajuste enviado. El stock cambia cuando lo aprueben.', titulo: 'Ajuste enviado' },
    'equipo': { pane: 'equipo', titulo: 'Historial de un equipo' },
    'traslados': { pane: 'traslados', yo: 'gerente', titulo: 'Traslados' },
    'traslados-almacenero': { pane: 'traslados', titulo: 'Traslados de mi tienda' },
    'traslado': { pane: 'traslados', hoja: 'traslado', tr: 'TR-0040', titulo: 'Ver un traslado' },
    'traslado-pedir': { pane: 'traslados', hoja: 'pedir', sku: 'JBL-GO4-NG', titulo: 'Pedir traslado' },
    'conteos': { pane: 'conteos', yo: 'gerente', rev: 'CO-0018', titulo: 'Conteo por aprobar' },
    'conteos-ajuste': { pane: 'conteos', yo: 'gerente', rev: 'AJ-0007', titulo: 'Ajuste por aprobar' },
    'conteos-rechazar': { pane: 'conteos', yo: 'gerente', rev: 'CO-0018', hoja: 'rechazar', titulo: 'Pedir otro conteo' },
    'conteos-almacenero': { pane: 'conteos', rev: 'CO-0018', titulo: 'Conteos de mi tienda' },
    'conteos-cuadra': { pane: 'conteos', yo: 'gerente', rev: 'CO-0016', titulo: 'Conteo sin diferencias' },
  };
  const params = new URLSearchParams(location.search);
  const VISTA = VISTAS[params.get('vista')] ? params.get('vista') : 'stock';
  const S = { yo: 'almacenero', q: '', cat: '', hoja: '', aviso: '', ver: 'movimientos', pag: 0, n: 1, motivo: 'Dañado', ...VISTAS[VISTA] };
  if (PERSONAS[params.get('yo')]) S.yo = params.get('yo');
  const yo = PERSONAS[S.yo], puede = (p) => yo.puede.includes(p);
  if (VAR[params.get('sku')]) { S.sku = params.get('sku'); S.ver = params.get('ver') || (VAR[S.sku].serie ? 'equipos' : 'movimientos'); }
  const pantalla = $('.screen');
  pantalla.dataset.vista = VISTA;
  const url = (v, mas = '') => `?vista=${v}&yo=${S.yo}${mas}`;

  const deMiTienda = (...ts) => !yo.t || ts.includes(yo.t);
  const traslados = () => TRASLADOS.filter((t) => deMiTienda(t.de, t.a));
  const revisiones = () => REVISIONES.filter((r) => deMiTienda(r.t));
  const num = (n) => `<span class="num${n ? '' : ' num--0'}">${n}</span>`;
  const vacio = (i, t, d, b = '') => `<div class="vacio"><span class="bola bola--suave">${linea(ICONOS[i])}</span><h2>${t}</h2><p>${d}</p>${b}</div>`;
  const pend = () => revisiones().filter((r) => r.est === 'POR_APROBAR').length;
  const pestanas = () => `<nav class="segmentos" aria-label="Inventario">${[['stock', 'Stock'], [yo.t ? 'traslados-almacenero' : 'traslados', 'Traslados'], [yo.t ? 'conteos-almacenero' : 'conteos', 'Conteos y ajustes']].map(([v, n]) => `<a href="${url(v)}"${v.startsWith(S.pane) ? ' aria-current="page"' : ''}>${n}${n === 'Conteos y ajustes' && puede('aprobar') && pend() ? `<b aria-label="${pend()} por aprobar">${pend()}</b>` : ''}</a>`).join('')}</nav>`;
  const volver = (t) => `<header class="head">${bolaA('atras', 'Volver al stock', url('stock'), 'bola--lisa')}<h1>${t}</h1></header>`;
  const aviso = () => S.aviso ? `<div class="hecho" role="status">${linea(ICONOS.listo)}<p>${S.aviso}</p></div>` : '';

  // Movimientos de una tienda. El cargador trae el ejemplo completo; el resto, una compra y una venta
  const movimientos = (x, t) => {
    if (x.sku === 'EP-TA800' && t === 'MIR') return kardex().reverse();
    const n = hay(x, t) - enDeposito(hay(x, t)), c = x.v.costo;
    return n ? [{ f: '17 feb', q: 'Venta', doc: 'B001-00018290', c: -1, n, valor: n * c, prom: c }, { f: '08 feb', q: 'Compra', doc: 'F014-0009954', c: n + 1, n: n + 1, valor: (n + 1) * c, prom: c }] : [];
  };
  const ICONO_MOV = { Compra: 'recibir', Venta: 'vender', Dañado: 'editar' };
  // Equipos de ejemplo: uno por unidad en stock
  const equipos = (x, ts = TIENDAS) => TIENDAS.flatMap((t, i) => Array.from({ length: hay(x, t) }, (_, k) => ({ t, k, dep: k >= hay(x, t) - enDeposito(hay(x, t)), id: x.p.serie.startsWith('imei') ? imei(`35210411${String(870000 + i * 1000 + k * 137)}`) : `${x.sku}-${String(4100 + i * 100 + k * 7)}` }))).filter((e) => ts.includes(e.t));

  // Listas largas: por páginas
  const pagina = (xs, n) => { S.pag = Math.max(0, Math.min(S.pag, Math.ceil(xs.length / n) - 1)); return xs.slice(S.pag * n, (S.pag + 1) * n); };
  const pie = (tot, n) => tot <= n ? '' : `<footer class="pag"><span role="status">${S.pag * n + 1} a ${Math.min(tot, (S.pag + 1) * n)} de ${tot}</span>${bola('atras', 'Anteriores', `data-pag="-1"${S.pag ? '' : ' disabled'}`)}${bola('atras', 'Siguientes', `data-pag="1"${(S.pag + 1) * n < tot ? '' : ' disabled'}`, 'bola--sig')}</footer>`;
  const listaStock = () => {
    const t = norm(S.q.trim()), xs = VARIANTES.filter((x) => total(x) && (!t || norm(`${x.n} ${x.sku}`).includes(t)));
    if (!xs.length) return vacio('buscar', 'No encontramos ese producto', 'Prueba con otro nombre o con el IMEI.', '<button class="btn btn--sec" type="button" data-limpiar>Ver todo</button>');
    return `<div class="stock__f stock__f--t"><span style="text-align:left">Producto</span>${TIENDAS.map((k) => `<span>${SUCURSALES[k]}</span>`).join('')}<span>En camino</span><span>Total</span></div>
      <div class="stock__lista">${pagina(xs, 9).map((x) => `<a class="stock__f" data-sku="${x.sku}" href="${url('producto', `&sku=${x.sku}`)}"><div class="stock__q">${ico(x.cat)}<div><b>${nom(x)}</b><small>${x.sku}</small></div></div>${x.st.map((n) => `<span>${num(n)}</span>`).join('')}<span class="stock__cam">${enCamino(x.sku) || ''}</span><span class="stock__tot">${total(x)}</span></a>`).join('')}</div>${pie(xs.length, 9)}`;
  };
  const PANES = {
    stock: () => `<header class="head"><h1>Inventario</h1>${pestanas()}${S.vacio || S.error ? '' : `<form class="search" role="search">${linea(ICONOS.buscar)}<label class="sr" for="q">Buscar producto, serie o IMEI</label><input id="q" type="search" placeholder="Producto o IMEI" autocomplete="off" value="${esc(S.q)}"></form><a class="btn btn--sec" href="web-stock-minimo.html?vista=stock-bajo">Stock bajo</a>`}</header>
      <section class="panel stock" id="lista">${S.error ? vacio('sinRed', 'No pudimos cargar el stock', 'Revisa tu internet y vuelve a intentar.', `<a class="btn btn--pri" href="${url('stock')}">Reintentar</a>`) : S.vacio ? vacio('inventario', 'Todavía no hay stock', 'Aparecerá aquí cuando recibas tu primera compra.') : listaStock()}</section>`,
    producto: () => {
      const x = VAR[S.sku], tienda = S.tienda || yo.t || 'MIR', costo = puede('costo'), ms = movimientos(x, tienda);
      const f = `tabla__f ${costo ? 'tabla__f--costo' : 'tabla__f--mov'}`;
      const movs = ms.length ? `<div class="tabla"><div class="${f} tabla__f--t"><span></span><span></span><span class="n">Cambio</span><span class="n">Quedan</span>${costo ? '<span class="n">Costo</span><span class="n">Valor</span>' : ''}</div>
        ${ms.map((m) => `<div class="${f}" data-mov="${m.c}"><span class="bola bola--suave">${linea(ICONOS[ICONO_MOV[m.q]])}</span><div><b>${m.q}</b><small>${m.f}, ${m.doc}</small></div><span class="n n--g">${m.c > 0 ? '+' : '−'}${Math.abs(m.c)}</span><span class="n n--g" data-quedan>${m.n}</span>${costo ? `<span class="n" data-costo>${soles(m.prom)}</span><span class="n">${soles(m.valor)}</span>` : ''}</div>`).join('')}</div>` : vacio('inventario', 'Sin movimientos', `Este producto no está en ${SUCURSALES[tienda]}.`);
      const eqs = `<div class="tabla">${pagina(equipos(x), 8).map((e) => `<div class="tabla__f tabla__f--eq" data-equipo>${ico(x.cat)}<b>${e.id}</b><span>${SUCURSALES[e.t]}</span><span>${e.dep ? 'Depósito' : 'Tienda'}</span></div>`).join('')}</div>${pie(total(x), 8)}`;
      return `${volver('Producto')}${aviso()}<div class="dos-c"><section class="panel ficha"><span class="retrato">${foto(x.cat)}</span><h2>${nom(x)}</h2><p class="sub">${x.sku}</p><p class="total">${total(x)}</p><p class="sub">en stock</p>
        <dl class="leyenda">${TIENDAS.map((t) => `<div${hay(x, t) ? '' : ' class="resto"'}><dt>${SUCURSALES[t]}</dt>${enDeposito(hay(x, t)) ? `<small>${enDeposito(hay(x, t))} en depósito</small>` : ''}<dd>${hay(x, t)}</dd></div>`).join('')}</dl>
        ${puede('ajustar') && hay(x, yo.t) ? '<button class="btn btn--sec" type="button" data-hoja="ajuste">Registrar ajuste</button>' : ''}</section>
        <section class="panel"><header class="panel__t">${x.serie ? `<div class="segmentos" role="radiogroup" aria-label="Ver">${[['equipos', 'Equipos'], ['movimientos', 'Movimientos']].map(([k, n]) => `<label><input type="radio" name="ver" value="${k}"${S.ver === k ? ' checked' : ''}>${n}</label>`).join('')}</div>` : '<h2>Movimientos</h2>'}${S.ver === 'movimientos' ? `<label class="sel"><span class="sr">Tienda</span><select id="tienda">${TIENDAS.map((t) => `<option value="${t}"${t === tienda ? ' selected' : ''}>${SUCURSALES[t]}</option>`).join('')}</select></label>` : ''}</header>${S.ver === 'equipos' ? eqs : movs}</section></div>`;
    },
    equipo: () => `${volver('Historial')}<section class="panel equipo"><div class="equipo__q"><span class="retrato">${foto('cel')}</span><h2>${nom(VAR[UNIDAD.sku])}</h2><p>IMEI ${UNIDAD.imeis.join(' y ')}</p><span class="pildora">${UNIDAD.est}</span></div>
      <ol class="linea">${[...UNIDAD.pasos].reverse().map(([i, t, d]) => `<li><span class="bola bola--suave">${linea(ICONOS[i])}</span><b>${t}</b><small>${d}</small></li>`).join('')}</ol></section>`,
    traslados: () => `<header class="head"><h1>Inventario</h1>${pestanas()}${puede('trasladar') ? '<button class="btn btn--pri der" type="button" data-hoja="pedir">Pedir traslado</button>' : ''}</header>${aviso()}
      <div class="tres">${[['SOLICITADA', 'Pedidos', 'hora', 'Nadie pidió nada.'], ['EN_TRANSITO', 'En camino', 'traslado', 'No hay nada en camino.'], ['RECIBIDA', 'Recibidos', 'listo', 'No llegó nada esta semana.']].map(([e, n, i, nada]) => { const ts = traslados().filter((t) => t.est === e); return `<section class="col" data-est="${e}"><h2>${linea(ICONOS[i])}${n}</h2>${ts.map(tarjeta).join('') || `<p>${nada}</p>`}</section>`; }).join('')}</div>`,
    conteos: () => {
      const r = revisiones().find((x) => x.id === S.rev) || revisiones()[0], porAprobar = r.est === 'POR_APROBAR';
      const marca = { POR_APROBAR: 'Por aprobar', EN_CURSO: 'Contando', LISTO: 'Listo' };
      return `<header class="head"><h1>Inventario</h1>${pestanas()}</header>${aviso()}<div class="dos-c"><nav class="panel rev" aria-label="Conteos y ajustes">${revisiones().map((x) => `<a href="${url(VISTA.startsWith('conteos-almacenero') ? VISTA : 'conteos', `&rev=${x.id}`)}" data-rev="${x.id}"${x === r ? ' aria-current="true"' : ''}><span class="bola bola--suave">${linea(ICONOS[x.tipo])}</span><div><b>${x.n}</b><small>${SUCURSALES[x.t]}, ${marca[x.est].toLowerCase()}</small></div></a>`).join('')}</nav>
        <section class="panel"><header class="panel__t"><div><h2>${r.n}</h2><small style="font-size:17px;color:var(--tinta-suave)">${r.q}, ${SUCURSALES[r.t]}, ${r.f.toLowerCase()}</small></div></header>
        ${r.dif.length ? `<div class="difs">${r.dif.map(([sku, s, c]) => `<div class="dif" data-sku="${sku}">${ico(VAR[sku].cat)}<div><b>${nom(VAR[sku])}</b><small>${sku}</small></div><div class="c"><b>${s}</b><small>debe haber</small></div><div class="c"><b>${c}</b><small>hay</small></div><span class="pildora">${c < s ? `Falta ${s - c}` : `Sobra ${c - s}`}</span></div>`).join('')}</div>` : r.est === 'EN_CURSO' ? vacio('contar', 'Todavía está contando', 'Las diferencias salen cuando termine.') : vacio('listo', 'Todo cuadra', 'No hubo diferencias.')}
        ${porAprobar ? `<footer class="acts">${puede('aprobar') && r.q !== yo.n ? `<button class="btn btn--pri" type="button" data-aprobar="${r.id}">${r.tipo === 'contar' ? 'Corregir el stock' : 'Aprobar ajuste'}</button><button class="btn btn--sut" type="button" data-hoja="rechazar">${r.tipo === 'contar' ? 'Pedir otro conteo' : 'Rechazar'}</button>` : 'Falta que el gerente lo apruebe.'}</footer>` : r.dif.length ? '<footer class="acts">El stock ya se corrigió.</footer>' : ''}</section></div>`;
    },
  };
  function tarjeta(t) {
    const falta = suma(t, 1) - suma(t, 2);
    return `<button class="tras" type="button" data-tr="${t.id}"><span class="ruta">${SUCURSALES[t.de]}<i></i>${linea(ICONOS.traslado)}<i></i>${SUCURSALES[t.a]}</span>
      <span class="cosas">${t.lineas.map(([s, n]) => `<span>${ico(VAR[s].cat)}${n}</span>`).join('')}${t.est === 'EN_TRANSITO' && suma(t, 2) ? `<span class="pildora">Falta ${falta}</span>` : ''}</span><small>${t.f}, ${t.q}</small></button>`;
  }
  const cant = (max) => `<div class="cant" role="group" aria-label="Cantidad">${bola('menos', 'Quitar uno', `data-n="-1"${S.n > 1 ? '' : ' disabled'}`)}<b role="status">${S.n}</b>${bola('mas', 'Agregar uno', `data-n="1"${S.n < max ? '' : ' disabled'}`)}</div>`;
  const esImei = (x) => x.p.serie.startsWith('imei');
  // RF-INV-03: 15 números, dígito de control y sin repetir. Devuelve la frase, o '' si está bien
  const problema = (x, s) => { const d = s.replace(/\s/g, ''); return !d ? (esImei(x) ? 'Escribe el IMEI.' : 'Escribe la serie.') : equipos(x).some((e) => e.id.replace(/\s/g, '') === d) ? 'Ese equipo ya está en tu stock.' : !esImei(x) ? '' : /\D/.test(d) ? 'Usa solo números.' : d.length !== 15 ? 'El IMEI tiene 15 números.' : luhn(d.slice(0, 14)) !== d[14] ? 'Ese IMEI está mal escrito, revísalo.' : ''; };
  const HOJAS = {
    ajuste: () => {
      const x = VAR[S.sku], max = S.motivo === 'Encontrado' ? 99 : hay(x, yo.t);
      return `<h2>¿Qué pasó?</h2><p>${nom(x)}, ${SUCURSALES[yo.t]}</p><fieldset class="opc"><legend class="sr">Motivo</legend>${[['Dañado', 'servicio'], ['Perdido', 'buscar'], ['Encontrado', 'listo']].map(([m, i]) => `<label><input type="radio" name="motivo" value="${m}"${S.motivo === m ? ' checked' : ''}>${linea(ICONOS[i])}${m}</label>`).join('')}</fieldset>
        ${!x.serie ? cant(max) : S.motivo === 'Encontrado' ? `<label class="campo"><span class="campo__label">${esImei(x) ? 'IMEI' : 'Serie'}</span><input type="text" id="serie" autocomplete="off" value="${esc(S.serie || '')}" maxlength="40"></label>` : `<label class="campo"><span class="campo__label">¿Cuál equipo?</span><span class="sel"><select id="cual">${equipos(x, [yo.t]).map((e) => `<option>${e.id}</option>`).join('')}</select></span></label>`}
        <div class="dialog__acts"><button class="btn btn--pri" type="button" data-fin="Ajuste enviado. El stock cambia cuando lo aprueben.">Enviar para aprobar</button><button class="btn btn--sut" type="button" data-cerrar>Cancelar</button></div>`;
    },
    traslado: () => {
      const t = TR[S.tr], parte = t.est === 'EN_TRANSITO' && suma(t, 2);
      return `<h2>${SUCURSALES[t.de]} a ${SUCURSALES[t.a]}</h2><p>${t.id}, ${t.f.toLowerCase()}, ${t.q}</p><div class="filas">${t.lineas.map(([s, n, r]) => `<div style="min-height:76px">${ico(VAR[s].cat)}<span style="flex:1;min-width:0"><b>${nom(VAR[s])}</b><small>${parte ? `Llegaron ${r} de ${n}` : s}</small></span><b>${n}</b></div>`).join('')}</div><div class="dialog__acts"><button class="btn btn--sec" type="button" data-cerrar>Cerrar</button></div>`;
    },
    pedir: () => {
      const xs = VARIANTES.filter((x) => TIENDAS.some((t) => t !== yo.t && hay(x, t)));
      const x = VAR[S.sku] && xs.includes(VAR[S.sku]) ? VAR[S.sku] : xs[0];
      const de = TIENDAS.filter((t) => t !== yo.t && hay(x, t)); S.sku = x.sku; if (!de.includes(S.de)) S.de = de[0]; S.n = Math.min(S.n, hay(x, S.de));
      return `<h2>Pedir para ${SUCURSALES[yo.t]}</h2><label class="campo"><span class="campo__label">Producto</span><span class="sel"><select id="pido">${xs.map((v) => `<option value="${v.sku}"${v === x ? ' selected' : ''}>${esc(v.n)}</option>`).join('')}</select></span></label>
        <fieldset class="opc opc--2"><legend>¿De qué tienda?</legend>${de.map((t) => `<label><input type="radio" name="de" value="${t}"${S.de === t ? ' checked' : ''}>${linea(ICONOS.tienda)}<span>${SUCURSALES[t]}</span><small>Tiene ${hay(x, t)}</small></label>`).join('')}</fieldset>${cant(hay(x, S.de))}
        <div class="dialog__acts"><button class="btn btn--pri" type="button" data-pedir>Pedir ${S.n}</button><button class="btn btn--sut" type="button" data-cerrar>Cancelar</button></div>`;
    },
    rechazar: () => { const r = REVISIONES.find((x) => x.id === S.rev), c = r.tipo === 'contar'; return `<h2>${c ? '¿Pedir otro conteo?' : '¿Rechazar el ajuste?'}</h2><p>El stock no cambia. Le avisamos a ${r.q}.</p><label class="campo"><span class="campo__label">Motivo (opcional)</span><textarea id="porque" rows="2"></textarea></label><div class="dialog__acts"><button class="btn btn--pri" type="button" data-rechazar>${c ? 'Pedir otro conteo' : 'Rechazar ajuste'}</button><button class="btn btn--sut" type="button" data-cerrar>Cancelar</button></div>`; },
  };
  if (REVISIONES.some((r) => r.id === params.get('rev'))) S.rev = params.get('rev');

  function pintar(foco) {
    pantalla.innerHTML = `${rielWeb('inventario', MODULOS_WEB, `${yo.n}, ${yo.perfil}`)}<main class="main">${PANES[S.pane]()}</main>${S.hoja ? `<div class="scrim"><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="hoja-t">${HOJAS[S.hoja]().replace('<h2>', '<h2 id="hoja-t">')}</div></div>` : ''}`;
    const el = (foco && $(foco)) || (S.hoja && $('.dialog input:checked, .dialog select, .dialog textarea, .dialog .btn'));
    if (el) el.focus({ focusVisible: false });
    if ($('#serie')) vigilar($('.dialog'), $('[data-fin]'), () => [['#serie', problema(VAR[S.sku], $('#serie').value)]]);
    if ($('#serie') && S.mal) marcarCampo($('#serie'), problema(VAR[S.sku], $('#serie').value));      // vista «IMEI mal escrito»
  }
  const cerrar = (mas = {}) => { Object.assign(S, { hoja: '', n: 1 }, mas); pintar(); };
  pantalla.addEventListener('click', (ev) => {
    const otra = ev.target.closest('[data-rev]');              // se abre aquí mismo: así no se pierde lo que ya se aprobó
    if (otra && !ev.ctrlKey && !ev.metaKey) { ev.preventDefault(); Object.assign(S, { rev: otra.dataset.rev, aviso: '' }); pintar(`[data-rev="${S.rev}"]`); return; }
    const b = ev.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.hoja) { Object.assign(S, { hoja: d.hoja, n: 1, aviso: '' }); pintar(); }
    else if (d.tr) { Object.assign(S, { hoja: 'traslado', tr: d.tr }); pintar(); }
    else if (d.pag) { S.pag += Number(d.pag); pintar(`[data-pag="${d.pag}"]:not(:disabled)`); }
    else if (d.n) { S.n += Number(d.n); pintar(`[data-n="${d.n}"]:not(:disabled)`); }
    else if (d.fin) cerrar({ aviso: d.fin, serie: '' });
    else if ('pedir' in d) {
      TRASLADOS.unshift({ id: 'TR-0044', de: S.de, a: yo.t, est: 'SOLICITADA', q: yo.n, f: 'Hoy 10:20', lineas: [[S.sku, S.n, 0]] });
      TR['TR-0044'] = TRASLADOS[0];
      cerrar({ aviso: `Pedido enviado a ${SUCURSALES[S.de]}.` });
    } else if (d.aprobar) { const r = REVISIONES.find((x) => x.id === d.aprobar); r.est = 'LISTO'; S.rev = r.id; cerrar({ aviso: 'Listo, el stock ya está corregido.' }); }
    else if ('rechazar' in d) { const r = REVISIONES.find((x) => x.id === S.rev); REVISIONES.splice(REVISIONES.indexOf(r), 1); cerrar({ rev: '', aviso: r.tipo === 'contar' ? `${r.q} volverá a contar ${r.n.toLowerCase()}.` : 'Ajuste rechazado. El stock no cambió.' }); }
    else if ('limpiar' in d) { S.q = ''; pintar('#q'); }
    else if ('cerrar' in d) cerrar();
  });
  pantalla.addEventListener('change', (ev) => {
    const { name, id, value } = ev.target;
    if (name === 'motivo') { S.motivo = value; S.n = 1; pintar('[name="motivo"]:checked'); }
    if (name === 'de') { S.de = value; pintar('[name="de"]:checked'); }
    if (name === 'ver') { S.ver = value; pintar('[name="ver"]:checked'); }
    if (id === 'tienda') { S.tienda = value; pintar('#tienda'); }
    if (id === 'pido') { S.sku = value; S.n = 1; pintar('#pido'); }
  });
  pantalla.addEventListener('input', (ev) => { if (ev.target.id === 'q') { S.q = ev.target.value; S.pag = 0; $('#lista').innerHTML = listaStock(); } });
  pantalla.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const d = S.q.replace(/\D/g, '');
    if (UNIDAD.imeis.some((i) => i.replace(/\D/g, '') === d)) location.search = url('equipo');
  });
  document.addEventListener('keydown', (ev) => {
    if (!S.hoja) return;
    if (ev.key === 'Escape') cerrar();
    if (ev.key === 'Tab') {
      const xs = $$('.dialog button:not(:disabled), .dialog input, .dialog select, .dialog textarea'), i = ev.shiftKey ? 0 : xs.length - 1;
      if (document.activeElement === xs[i]) { ev.preventDefault(); xs[xs.length - 1 - i].focus(); }
    }
  });
  pintar();
  $('#proto-links').innerHTML = Object.entries(VISTAS).map(([k, v]) => `<a href="?vista=${k}"${k === VISTA ? ' aria-current="page"' : ''}>${v.titulo}</a>`).join('');
}
