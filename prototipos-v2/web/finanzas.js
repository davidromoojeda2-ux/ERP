// Finanzas (RF-FIN-01 a 03). Usa admin.js, catalogo-datos.js, catalogo-dibujos.js, base.js, taller.js, pos-dibujos.js, comisiones-datos.js y finanzas-datos.js.
{
  const DE = (doc) => CUENTAS.find((c) => c.doc === doc);
  const VISTAS = {
    'por-pagar': { titulo: 'Por pagar' },
    'pagada-en-parte': { sel: 'F014-0011874', titulo: 'Pagada en parte' },
    'ya-vencio': { plazo: 'ya', titulo: 'Solo lo que ya venció' },
    'una-tienda': { t: 'MIR', titulo: 'Solo una tienda' },
    'pago': { dlg: 'pago', titulo: 'Anotar pago' },
    'pago-de-mas': { dlg: 'pago', pon: { 'p-monto': '9000' }, tocar: true, titulo: 'Pago, monto de más' },
    'pago-fecha-mal': { dlg: 'pago', otro: '2027-08-02', tocar: true, titulo: 'Pago, fecha que no llega' },
    'pago-guardado': { dlg: 'pago', tocar: true, titulo: 'Pago guardado' },
    'pago-en-parte-guardado': { dlg: 'pago', pon: { 'p-monto': '4000' }, tocar: true, titulo: 'Pago en parte, guardado' },
    'todo-pagado': { alDia: 'pagar', titulo: 'Nada por pagar' },
    'por-cobrar': { tab: 'cobrar', titulo: 'Por cobrar' },
    'por-cobrar-a-tiempo': { tab: 'cobrar', sel: 'F001-000231', titulo: 'Por cobrar, a tiempo' },
    'cobro': { tab: 'cobrar', sel: 'F001-000231', dlg: 'pago', titulo: 'Anotar cobro' },
    'cobro-guardado': { tab: 'cobrar', sel: 'F001-000231', dlg: 'pago', tocar: true, titulo: 'Cobro guardado' },
    'todo-cobrado': { tab: 'cobrar', alDia: 'cobrar', titulo: 'Nadie debe' },
    'entradas-y-salidas': { tab: 'flujo', titulo: 'Entradas y salidas' },
    'flujo-de-una-tienda': { tab: 'flujo', st: 'SIS', titulo: 'Una tienda donde salió más' },
    'mes-anterior': { tab: 'flujo', mes: '2027-06', titulo: 'Junio' },
    'movimientos': { tab: 'flujo', st: 'CEN', dlg: 'movs', linea: 'compra', titulo: 'Movimientos de una línea' },
    'mes-sin-datos': { tab: 'flujo', mes: '2027-08', titulo: 'Mes sin movimientos' },
    'gasto': { dlg: 'gasto', titulo: 'Anotar gasto' },
    'gasto-por-pagar': { dlg: 'gasto', falta: true, titulo: 'Gasto que falta pagar' },
    'gasto-falta': { dlg: 'gasto', tocar: true, titulo: 'Gasto, faltan datos' },
    'gasto-guardado': { dlg: 'gasto', falta: true, pon: { 'g-quien': 'Agua de Lima', 'g-monto': '96.40', 'g-dia': '2027-08-06' }, tocar: true, titulo: 'Gasto guardado' },
    'archivo': { dlg: 'archivo', titulo: 'Archivo para el contador' },
    'archivo-nada': { dlg: 'archivo', nada: true, tocar: true, titulo: 'Archivo, sin elegir nada' },
    'archivo-listo': { dlg: 'archivo', tocar: true, titulo: 'Archivo descargado' },
    'error': { error: true, titulo: 'No cargó' },
    'solo-mirar': { yo: 'rbenavides', titulo: 'Gerente, solo mira' },
  };
  // El gerente mira sin cambiar nada: por confirmar con el negocio (hoy docs/02 §3.2 solo da Finanzas al contador)
  PERFIL.gerente.perms.add('finanzas.ver');
  const cfg = abrirVista(VISTAS, 'por-pagar'), YO = USUARIOS.find((x) => x.u === (cfg.yo || 'scampos')), PUEDE = (a) => permsDe(YO).has(`finanzas.${a}`);
  DESTINOS.finanzas = 'web-finanzas.html'; DESTINOS.personal = 'web-comisiones.html';
  $('#riel').innerHTML = riel(YO, PERFIL[YO.asig[0][0]].n, 'finanzas');
  if (cfg.alDia) CUENTAS.filter((c) => c.lado === cfg.alDia).forEach((c) => c.pagos.push(['2027-07-29', faltaDe(c), 'Transferencia']));

  let TAB = cfg.tab || 'pagar', TIE = cfg.t || '', PLAZO = cfg.plazo || '', SEL = cfg.sel ? DE(cfg.sel).id : -1, MES = cfg.mes || '2027-07', ST = cfg.st || '', HECHO = '', PAG = -1;
  const TABS = { pagar: 'Por pagar', cobrar: 'Por cobrar', flujo: 'Entradas y salidas' };
  const DICE = { pagar: { boton: 'Anotar pago', falta: 'Falta pagar', ya: 'Pagado', hecho: 'Pago' }, cobrar: { boton: 'Anotar cobro', falta: 'Falta cobrar', ya: 'Ya pagó', hecho: 'Cobro' } };
  const elige = (id, dice, xs, v) => `<span class="sel"><select id="${id}" data-campo="${id}" aria-label="${dice}" aria-describedby="falta-${id}">${xs.map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${n}</option>`).join('')}</select></span>`;
  const TIENDAS = [['', 'Todas las tiendas'], ...Object.keys(FIJOS).map((k) => [k, SUCURSALES[k]])], enLa = (t) => SUCURSALES[t];
  const sello = (c, clase = '') => c.lado === 'cobrar' ? `<span class="fi-ico fi-ico--letra ${clase}">${esc(c.quien[0])}</span>` : `<span class="fi-ico fi-ico--${c.tipo} ${clase}">${linea(ICONOS[SALE[c.tipo][1]])}</span>`;
  const vence = (c) => { const d = enDias(c); return d < -1 ? `Venció hace ${-d} días` : d === -1 ? 'Venció ayer' : d === 0 ? 'Vence hoy' : d === 1 ? 'Vence mañana' : `En ${d} días`; };
  const PLAZOS = [['', 'Todo', () => true], ['ya', 'Ya venció', (c) => enDias(c) < 0], ['semana', 'Próximos 7 días', (c) => enDias(c) >= 0 && enDias(c) <= 7], ['luego', 'Más adelante', (c) => enDias(c) > 7]];
  const corta = (iso) => fechaLarga(iso).slice(0, -5);
  const hecho = () => HECHO ? `<p class="hecho" role="status">${linea(ICONOS.listo)}<span>${HECHO}</span></p>` : '';
  const cabeza = (acts) => `<header class="head"><h1>Finanzas</h1><nav class="segmentos" aria-label="Finanzas">${Object.entries(TABS).map(([k, n]) => `<button type="button" data-tab="${k}"${k === TAB ? ' aria-current="page"' : ''}>${n}</button>`).join('')}</nav><div class="head__acts">${acts}${PUEDE('exportar') ? '<button class="btn btn--papel" type="button" data-archivo>Archivo del contador</button>' : ''}${PUEDE('crear') ? '<button class="btn btn--papel" type="button" data-gasto>Anotar gasto</button>' : ''}</div></header>`;

  // ---------- Por pagar y por cobrar ----------
  const fila = (c) => `<div class="table__row fila${c.id === SEL ? ' table__row--sel' : ''}" data-c="${c.id}" role="button" tabindex="0" aria-pressed="${c.id === SEL}">${sello(c)}<div><div class="cell-main">${esc(c.quien)}</div><div class="cell-sub">${c.lado === 'pagar' && c.tipo !== 'compra' ? SALE[c.tipo][0] : c.doc}</div></div>
      <div>${enDias(c) <= 0 ? `<span class="pildora pildora--ya">${vence(c)}</span>` : `<div class="cell">${vence(c)}</div><div class="cell-sub">${corta(c.vence)}</div>`}</div><div class="cell">${enLa(c.t)}</div><div class="num"><b class="fi-monto">${S(faltaDe(c))}</b>${c.pagos.length ? `<div class="cell-sub">de ${S(c.total)}</div>` : ''}</div></div>`;
  function ficha(c) {
    const d = DICE[c.lado], v = c.venta, q = v && VENDE[v.con[0][0]], ya = pagadoDe(c);
    return `<div class="fi-quien">${sello(c, 'fi-ico--g')}<div><h2>${esc(c.quien)}</h2><small>${c.doc || SALE[c.tipo][0]}</small></div></div>
      <div class="fi-total"><span>${d.falta}</span><b>${S(faltaDe(c))}</b>${ya ? `<div class="fi-va" role="img" aria-label="${d.ya} ${Math.round(ya / c.total * 100)} %"><i style="width:${ya / c.total * 100}%"></i></div>` : ''}</div>
      <dl class="datos">${dato('fecha', enDias(c) < 0 ? 'Venció' : 'Vence', corta(c.vence), enDias(c) === 0 ? 'hoy' : '')}${ya ? dato('listo', d.ya, S(ya), corta(c.pagos[c.pagos.length - 1][0])) : ''}${dato('tienda', 'Tienda', enLa(c.t))}${c.oc ? dato('compras', 'Compra', c.oc) : ''}${q ? dato('persona', 'La vendió', q.n) : ''}</dl>
      ${q ? `<p class="nota">Cuando termine de pagar, ${q.n.split(' ')[0]} gana ${S(ganaVenta(v, q.id))}.</p>` : ''}
      ${PUEDE('crear') ? `<div class="side__acts"><button class="btn btn--pri" type="button" data-pago>${d.boton}</button></div>` : ''}`;
  }
  function pintarCuentas() {
    const todo = CUENTAS.filter((c) => c.lado === TAB && faltaDe(c) > 0 && (!TIE || c.t === TIE)).sort((a, b) => a.vence.localeCompare(b.vence)), xs = todo.filter(PLAZOS.find(([k]) => k === PLAZO)[2]);
    if (!xs.some((c) => c.id === SEL)) SEL = xs.length ? xs[0].id : -1;
    const tam = xs.length > 9 ? 8 : 9; if (PAG < 0) PAG = Math.max(0, Math.floor(xs.findIndex((c) => c.id === SEL) / tam));   // la página donde está la elegida
    const { filas, pie } = pagina(xs, PAG, tam);
    $('#main').innerHTML = `${cabeza(elige('tie', 'Tienda', TIENDAS, TIE))}${cfg.error ? `<section class="panel">${vacio('sinRed', 'No pudimos cargar las cuentas', 'Revisa la conexión y vuelve a intentar.', '<button class="btn btn--pri" type="button" data-reintentar>Volver a intentar</button>')}</section>`
      : !todo.length ? `${hecho()}<section class="panel">${vacio('listo', TAB === 'pagar' ? 'No debes nada' : 'Nadie te debe', TAB === 'pagar' ? 'Las facturas de compras aparecen aquí solas.' : 'Las ventas al crédito aparecen aquí solas.', '<button class="btn btn--pri" type="button" data-tab="flujo">Ver entradas y salidas</button>')}</section>`
        : `<div class="body"><div class="izq"><section class="table fi-lista" aria-label="${TABS[TAB]}">${hecho() || `<div class="fi-plazos" role="group" aria-label="Ver solo">${PLAZOS.map(([k, n, si]) => { const ys = todo.filter(si); return `<button type="button" data-plazo="${k}" aria-pressed="${k === PLAZO}"${ys.length ? '' : ' class="fi-cero"'}><span>${n}</span><b>${enteros(ys.reduce((s, c) => s + faltaDe(c), 0) / 100)}</b></button>`; }).join('')}</div>`}
          <div class="table__row table__row--head"><span>${TAB === 'pagar' ? 'A quién' : 'Quién debe'}</span><span>Cuándo</span><span>Tienda</span><span class="num">${DICE[TAB].falta}</span></div>${filas.map(fila).join('') || '<p class="fi-nada">Nada en este plazo.</p>'}${pie ? `<div class="foot"><span>${PAG * tam + 1} a ${Math.min(xs.length, (PAG + 1) * tam)} de ${xs.length}</span>${pie}</div>` : ''}</section></div>
          <aside class="side" aria-label="Cuenta">${SEL >= 0 ? ficha(CUENTAS[SEL]) : ''}</aside></div>`}`;
  }

  // ---------- Entradas y salidas ----------
  function pintarFlujo() {
    const ms = movimientos(MES), de = (t, sale) => sumaDe(ms.filter((m) => (!t || m.t === t) && !!m.sale === sale)), tope = Math.max(...Object.keys(FIJOS).flatMap((t) => [de(t, false), de(t, true)]), 1);
    const barra = (n, clase, v) => `<div class="fi-barra fi-barra--${clase}" title="${n} ${S(v)}"><span>${n}</span><i style="width:calc((100% - 176px) * ${(v / tope).toFixed(4)})"></i><em>${enteros(v / 100)}</em></div>`;
    const quedo = (t) => { const n = de(t, false) - de(t, true); return `<div class="fi-quedo"><span>${n < 0 ? 'Salió de más' : 'Quedó'}</span><b>${enteros(Math.abs(n) / 100)}</b></div>`; };
    const lineas = (xs, sale) => Object.entries(xs).map(([k, [n, i]]) => [k, n, i, sumaDe(ms.filter((m) => m.linea === k && !!m.sale === sale && (!ST || m.t === ST)))]).filter(([, , , v]) => v).sort((a, b) => b[3] - a[3]);
    const caja2 = (titulo, clase, sale, xs) => `<div class="fi-lin fi-lin--${clase}"><h3>${titulo}<b>${enteros(de(ST, sale) / 100)}</b></h3>${lineas(xs, sale).map(([k, n, i, v]) => `<button type="button" data-linea="${k}" aria-label="${n}, ${S(v)}. Ver movimientos">${linea(ICONOS[i])}<span>${n}</span><em>${enteros(v / 100)}</em></button>`).join('')}</div>`;
    $('#main').innerHTML = `${cabeza(elige('mes', 'Mes', Object.entries(NOMBRE_MES).map(([k, n]) => [k, `${n[0].toUpperCase()}${n.slice(1)} 2027`]), MES))}${!ms.length ? `<section class="panel">${vacio('finanzas', `Todavía no hay movimientos en ${NOMBRE_MES[MES]}`, 'Las ventas y los pagos aparecen aquí solos.', '<button class="btn btn--pri" type="button" data-julio>Ver julio</button>')}</section>`
      : `<div class="body"><div class="izq">${hecho()}<section class="table fi-flujo" aria-label="Por tienda">${Object.entries(FIJOS).map(([t]) => `<div class="fila fi-tienda${t === ST ? ' table__row--sel' : ''}" data-st="${t}" role="button" tabindex="0" aria-pressed="${t === ST}" aria-label="${enLa(t)}"><h2>${enLa(t)}</h2>${quedo(t)}<div class="fi-barras">${barra('Entró', 'entra', de(t, false))}${barra('Salió', 'sale', de(t, true))}</div></div>`).join('')}
        <div class="fila fi-tienda fi-tienda--todas${ST ? '' : ' table__row--sel'}" data-st="" role="button" tabindex="0" aria-pressed="${!ST}" aria-label="Todas las tiendas"><h2>Todas las tiendas</h2>${quedo('')}</div></section></div>
        <aside class="side fi-side" aria-label="De dónde entró y a dónde salió"><h2>${ST ? enLa(ST) : 'Todas las tiendas'}</h2>${caja2('Entró', 'entra', false, ENTRA)}${caja2('Salió', 'sale', true, SALE)}</aside></div>`}`;
  }

  // ---------- Ventanas ----------
  const MEDIOS = ['Transferencia', 'Efectivo', 'Yape o Plin'], OTRO = 'Otro día';
  const plata = (t) => { const x = String(t).trim().replace(/\s|,(?=\d{3})/g, '').replace(',', '.'); return /^\d{1,7}(\.\d{1,2})?$/.test(x) ? Math.round(Number(x) * 100) : 0; };
  const campoPlata = (id, texto, v) => `<div class="campo"><label class="campo__label" for="${id}">${texto}</label><span class="plata"><i aria-hidden="true">S/</i><input type="text" inputmode="decimal" maxlength="12" autocomplete="off" id="${id}" data-campo="${id}" aria-describedby="falta-${id}" value="${v}"></span>${aviso(id)}</div>`;
  const campoFecha = (id, texto) => `<label class="campo"><span class="campo__label">${texto}</span><input type="date" id="${id}" data-campo="${id}" aria-describedby="falta-${id}">${aviso(id)}</label>`;
  const elegido = (n) => ($(`[name="${n}"]:checked`) || {}).value, vivas = (mal) => { let on = false; $('#dlg .dialog').addEventListener('input', () => { if (on) mal().forEach(([id, t]) => senalar(id, t)); }); return () => { on = true; return sinFaltas(mal()); }; };
  const VENTANAS = {
    pago: () => {
      const c = CUENTAS[SEL], d = DICE[c.lado], falta = faltaDe(c);
      const mal = () => { const m = plata($('#p-monto').value), f = $('#p-dia'); return [['p-monto', !m ? 'Escribe el monto, por ejemplo 500.' : m > falta ? `Es más de lo que falta: ${S(falta)}.` : ''], ...(f ? [['p-dia', !f.value ? 'Elige la fecha.' : f.value > EL_DIA ? 'Ese día todavía no llega.' : '']] : [])]; };
      let revisa = null;
      mostrarDialogo(caja(d.boton, `<p>${esc(c.quien)}${c.doc ? `, ${c.doc}` : ''}</p>${campoPlata('p-monto', c.lado === 'pagar' ? '¿Cuánto se pagó?' : '¿Cuánto pagó?', (falta / 100).toFixed(2))}${grupo('p-como', '¿Cómo?', MEDIOS, MEDIOS[0])}${grupo('p-cuando', '¿Cuándo?', ['Hoy', 'Ayer', OTRO], 'Hoy')}<div id="p-f"></div>${actos(d.boton)}`), () => {
        const m = plata($('#p-monto').value), cu = elegido('p-cuando'), v = c.venta;
        c.pagos.push([cu === 'Hoy' ? EL_DIA : cu === 'Ayer' ? '2027-07-29' : $('#p-dia').value, m, elegido('p-como')]);
        const queda = faltaDe(c); if (v && !queda) v.est = '';
        HECHO = `${d.hecho} de ${S(m)} guardado. ${queda ? `Faltan ${S(queda)}.` : v ? `${VENDE[v.con[0][0]].n} ya ganó su comisión de ${S(ganaVenta(v, v.con[0][0]))}.` : `No le debes más por ${c.doc || 'este gasto'}.`}`;
        PAG = -1; pintar(); const b = $('[data-pago]'); if (b) b.focus();
      }, () => revisa());
      revisa = vivas(mal);
      $('#dlg .dialog').addEventListener('input', (e) => { if (e.target.name === 'p-cuando') { $('#p-f').innerHTML = e.target.value === OTRO ? campoFecha('p-dia', 'Fecha') : ''; if (e.target.value === OTRO) $('#p-dia').focus(); } }); $('#p-monto').focus(); $('#p-monto').select(); },
    gasto: () => {
      const QUE = ['alquiler', 'luz', 'internet', 'movilidad', 'otro']; let revisa = null;
      const mal = () => { const f = $('#g-dia'); return [['g-que', elegido('g-que') ? '' : 'Elige qué fue.'], ['g-tie', $('#g-tie').value ? '' : 'Elige la tienda.'], ['g-quien', $('#g-quien').value.trim() ? '' : 'Escribe a quién.'], ['g-monto', plata($('#g-monto').value) ? '' : 'Escribe el monto, por ejemplo 80.'], ...(f ? [['g-dia', !f.value ? 'Elige hasta cuándo.' : f.value < EL_DIA ? 'Esa fecha ya pasó.' : '']] : [])]; };
      mostrarDialogo(caja('Anotar gasto', `<div class="campo"><span class="campo__label" id="t-g-que">¿Qué fue?</span><div class="fi-ques" role="radiogroup" aria-labelledby="t-g-que" aria-describedby="falta-g-que" data-campo="g-que">${QUE.map((k) => `<label><input type="radio" name="g-que" value="${k}">${linea(ICONOS[SALE[k][1]])}${k === 'otro' ? 'Otro' : SALE[k][0]}</label>`).join('')}</div>${aviso('g-que')}</div>
        <div class="fi-dos"><label class="campo"><span class="campo__label">¿A quién?</span><input type="text" id="g-quien" data-campo="g-quien" maxlength="60" autocomplete="off" aria-describedby="falta-g-quien">${aviso('g-quien')}</label>${campoPlata('g-monto', '¿Cuánto?', '')}
        <div class="campo"><span class="campo__label">¿De qué tienda?</span>${elige('g-tie', 'Tienda', [['', 'Elige'], ...TIENDAS.slice(1)], '')}${aviso('g-tie')}</div><label class="campo"><span class="campo__label">Recibo o factura (opcional)</span><input type="text" id="g-doc" maxlength="20" autocomplete="off"></label>
        ${grupo('g-ya', '¿Ya se pagó?', ['Sí', 'Todavía no'], cfg.falta ? 'Todavía no' : 'Sí')}<div id="g-f"></div></div>${actos('Anotar gasto')}`, 'dialog--ancho fi-dlg'), () => {
        const ya = elegido('g-ya') === 'Sí', m = plata($('#g-monto').value), c = { ...porPagar($('#g-quien').value.trim(), $('#g-doc').value.trim(), elegido('g-que'), $('#g-tie').value, EL_DIA, ya ? EL_DIA : $('#g-dia').value, m / 100), id: CUENTAS.length };
        if (ya) c.pagos.push([EL_DIA, m, $('#g-como').value]); CUENTAS.push(c);
        HECHO = `Gasto de ${S(m)} guardado.${ya ? '' : ` Vence el ${corta(c.vence)}.`}`; if (!ya) { TAB = 'pagar'; TIE = PLAZO = ''; SEL = c.id; PAG = -1; } pintar(); $('[data-gasto]').focus();
      }, () => revisa());
      const cola = () => { $('#g-f').innerHTML = elegido('g-ya') === 'Sí' ? `<div class="campo"><span class="campo__label">¿Cómo?</span>${elige('g-como', 'Cómo se pagó', MEDIOS.map((x) => [x, x]), MEDIOS[0])}</div>` : campoFecha('g-dia', '¿Hasta cuándo?'); };
      cola(); revisa = vivas(mal); $('#dlg .dialog').addEventListener('input', (e) => { if (e.target.name === 'g-ya') cola(); }); $('[name="g-que"]').focus(); },
    archivo: () => {
      const LLEVA = [['ventas', 'Ventas', (m) => VENTAS.filter((v) => v.f.startsWith(m) && v.est !== 'espera').length], ['compras', 'Compras', (m) => PAGADO.filter((p) => p[3] === 'compra').length + CUENTAS.filter((c) => c.tipo === 'compra' && c.f.startsWith(m)).length], ['gastos', 'Gastos', (m) => PAGADO.filter((p) => p[3] !== 'compra').length + CUENTAS.filter((c) => c.lado === 'pagar' && c.tipo !== 'compra' && c.f.startsWith(m)).length], ['pagos', 'Pagos y cobros', (m) => movimientos(m).filter((x) => x.linea !== 'devuelta' && (x.sale || x.linea === 'empresas')).length]];
      const mes = () => elegido('a-mes') === 'Junio' ? '2027-06' : '2027-07', van = () => $$('[data-lleva]').filter((x) => x.checked).length, esperan = () => VENTAS.filter((v) => v.est === 'espera').length; let revisa = null;
      mostrarDialogo(caja('Archivo del contador', `${grupo('a-mes', '¿De qué mes?', ['Junio', 'Julio'], cfg.nada ? 'Julio' : 'Junio')}<div class="campo"><span class="campo__label">¿Qué lleva?</span><div class="fi-lleva" role="group" aria-describedby="falta-a-que" data-campo="a-que" id="a-que"></div>${aviso('a-que')}</div>${grupo('a-tipo', '¿Cómo lo quiere?', ['Excel', 'CSV'], 'Excel')}<div id="a-nota"></div>${actos('Descargar')}`),
        () => { HECHO = `Se descargó finanzas-${NOMBRE_MES[mes()]}-2027.${elegido('a-tipo') === 'Excel' ? 'xlsx' : 'csv'}.`; pintar(); $('[data-archivo]').focus(); }, () => revisa());
      const pinta = () => { const on = $$('[data-lleva]').map((x) => x.checked); $('#a-que').innerHTML = LLEVA.map(([k, n, c], i) => tog(n, on.length ? on[i] : !cfg.nada, `data-lleva="${k}"`, `${c(mes())} filas`)).join(''); $('#a-nota').innerHTML = mes() === '2027-07' ? `<p class="nota" role="note">Julio todavía no termina. Faltan ${esperan()} ventas hechas sin internet.</p>` : ''; };
      pinta(); revisa = vivas(() => [['a-que', van() ? '' : 'Elige al menos uno.']]); $('#dlg .dialog').addEventListener('input', (e) => { if (e.target.name === 'a-mes') pinta(); }); $('[name="a-mes"]:checked').focus(); },
    movs: (k) => {
      const [n] = SALE[k] || ENTRA[k], ms = movimientos(MES).filter((m) => m.linea === k && (!ST || m.t === ST)), dias = {}, venta = !SALE[k] && k !== 'empresas';
      if (venta) ms.forEach((m) => { (dias[m.f] = dias[m.f] || { f: m.f, n: 0, monto: 0 }).n += 1; dias[m.f].monto += m.monto; });
      const xs = (venta ? Object.values(dias).map((x) => ({ ...x, quien: plural(x.n, 'venta', 'ventas') })) : ms).sort((a, b) => b.f.localeCompare(a.f));
      mostrarDialogo(caja(`${n}, ${NOMBRE_MES[MES]}`, `<p>${ST ? enLa(ST) : 'Todas las tiendas'}, ${S(sumaDe(ms))}</p><ul class="fi-movs" tabindex="0" aria-label="Movimientos">${xs.map((m) => `<li><time>${corta(m.f)}</time><span>${esc(m.quien)}${!ST && m.t ? `<small>${enLa(m.t)}</small>` : ''}</span><b>${S(m.monto)}</b></li>`).join('')}</ul><div class="dialog__acts"><button class="btn btn--sec" type="button" data-cerrar>Cerrar</button></div>`)); $('#dlg [data-cerrar]').focus(); },
  };
  let abrio = '';
  const abrirDlg = (k, de = `[data-${k}]`, x = '') => { abrio = de; VENTANAS[k](x); };
  const cerrarDlg = () => { $('#dlg').hidden = true; const b = $(abrio); if (b) b.focus(); };
  const pintar = (enfocar) => { if (TAB === 'flujo') pintarFlujo(); else pintarCuentas(); if (enfocar && $(enfocar)) $(enfocar).focus(); };

  document.addEventListener('click', (e) => {
    const f = e.target.closest('[data-c], [data-st]'), b = e.target.closest('button');
    if (f) { HECHO = ''; if ('c' in f.dataset) { SEL = Number(f.dataset.c); pintar(`[data-c="${SEL}"]`); } else { ST = f.dataset.st; pintar(`[data-st="${ST}"]`); } return; }
    if (b && 'cerrar' in b.dataset) { cerrarDlg(); return; }
    if (!b || b.closest('#dlg')) return;
    const d = b.dataset; HECHO = '';
    if ('pag' in d) { PAG += Number(d.pag); pintar(`[data-pag="${d.pag}"]`); } else if ('tab' in d) { TAB = d.tab; PLAZO = ''; SEL = PAG = -1; pintar(`.segmentos [data-tab="${TAB}"]`); } else if ('plazo' in d) { PLAZO = d.plazo; PAG = -1; pintar(`[data-plazo="${PLAZO}"]`); }
    else if ('pago' in d) abrirDlg('pago'); else if ('gasto' in d) { cfg.falta = false; abrirDlg('gasto'); } else if ('archivo' in d) { cfg.nada = false; abrirDlg('archivo'); } else if ('linea' in d) abrirDlg('movs', `[data-linea="${d.linea}"]`, d.linea);
    else if ('reintentar' in d) { cfg.error = false; pintar(); } else if ('julio' in d) { MES = '2027-07'; pintar('#mes'); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#dlg').hidden) cerrarDlg();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-c], [data-st]')) { e.preventDefault(); e.target.click(); }
  });
  document.addEventListener('change', (e) => { const t = e.target; if (t.id === 'tie') { TIE = t.value; PAG = -1; HECHO = ''; pintar('#tie'); } else if (t.id === 'mes') { MES = t.value; HECHO = ''; pintar('#mes'); } });

  pintar();
  if (cfg.dlg) abrirDlg(cfg.dlg, cfg.linea ? `[data-linea="${cfg.linea}"]` : undefined, cfg.linea);
  if (cfg.otro) { const o = $('[name="p-cuando"][value="Otro día"]'); o.checked = true; o.dispatchEvent(new Event('input', { bubbles: true })); $('#p-dia').value = cfg.otro; }
  if (cfg.pon && cfg.dlg === 'gasto') { $('[name="g-que"][value="luz"]').checked = true; $('#g-tie').value = 'MIR'; }
  Object.entries(cfg.pon || {}).forEach(([k, v]) => { $(`#${k}`).value = v; });
  if (cfg.tocar) $('#dlg [data-ok]').click();
}
