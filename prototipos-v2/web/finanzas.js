// Finanzas (RF-FIN-01 a 03). Usa admin.js, catalogo-datos.js, catalogo-dibujos.js, base.js, taller.js, pos-dibujos.js, comisiones-datos.js y finanzas-datos.js.
{
  const DE = (doc) => CUENTAS.find((c) => c.doc === doc);
  const VISTAS = {
    'debemos': { titulo: 'Debemos' },
    'pagada-en-parte': { sel: 'F014-0011874', titulo: 'Pagada en parte' },
    'una-tienda': { t: 'MIR', titulo: 'Solo una tienda' },
    'pagado': { directo: true, titulo: 'Pagado de un toque' },
    'pago-deshecho': { directo: true, deshace: true, titulo: 'Pago deshecho' },
    'otro-monto': { dlg: 'pago', titulo: 'Otro monto o fecha' },
    'pago-de-mas': { dlg: 'pago', pon: { 'p-monto': '9000' }, tocar: true, titulo: 'Pago, monto de más' },
    'pago-fecha-mal': { dlg: 'pago', otro: '2027-08-02', tocar: true, titulo: 'Pago, fecha que no llega' },
    'pago-en-parte-guardado': { dlg: 'pago', pon: { 'p-monto': '4000' }, tocar: true, titulo: 'Pago en parte, guardado' },
    'todo-pagado': { alDia: 'pagar', titulo: 'No debemos nada' },
    'nos-deben': { tab: 'cobrar', titulo: 'Nos deben' },
    'nos-deben-a-tiempo': { tab: 'cobrar', sel: 'F001-000231', titulo: 'Nos deben, a tiempo' },
    'cobrado': { tab: 'cobrar', sel: 'F001-000231', directo: true, titulo: 'Cobrado de un toque' },
    'todo-cobrado': { tab: 'cobrar', alDia: 'cobrar', titulo: 'Nadie nos debe' },
    'entro-y-salio': { tab: 'flujo', titulo: 'Entró y salió' },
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
  // El gerente mira sin cambiar nada (decisión del negocio del 2026-12-23)
  PERFIL.gerente.perms.add('finanzas.ver');
  const cfg = abrirVista(VISTAS, 'debemos'), YO = USUARIOS.find((x) => x.u === (cfg.yo || 'scampos')), PUEDE = (a) => permsDe(YO).has(`finanzas.${a}`);
  DESTINOS.finanzas = 'web-finanzas.html'; DESTINOS.personal = 'web-comisiones.html';
  $('#riel').innerHTML = riel(YO, PERFIL[YO.asig[0][0]].n, 'finanzas');
  if (cfg.alDia) CUENTAS.filter((c) => c.lado === cfg.alDia).forEach((c) => c.pagos.push(['2027-07-29', faltaDe(c), 'Transferencia']));

  let TAB = cfg.tab || 'pagar', TIE = cfg.t || '', SEL = cfg.sel ? DE(cfg.sel).id : -1, MES = cfg.mes || '2027-07', ST = cfg.st || '', HECHO = '', PAG = -1, COMO = 'Transferencia', VOLVER = null;
  const TABS = { pagar: 'Debemos', cobrar: 'Nos deben', flujo: 'Entró y salió' }, MEDIOS = ['Transferencia', 'Efectivo', 'Yape o Plin'];
  const DICE = { pagar: { boton: 'Pagado', falta: 'Falta pagar', ya: 'Ya pagamos', hecho: 'Pago', total: 'Debemos en total', como: '¿Cómo se pagó?' }, cobrar: { boton: 'Cobrado', falta: 'Nos falta cobrar', ya: 'Ya pagó', hecho: 'Cobro', total: 'Nos deben en total', como: '¿Cómo pagó?' } };
  const elige = (id, dice, xs, v) => `<span class="sel"><select id="${id}" data-campo="${id}" aria-label="${dice}" aria-describedby="falta-${id}">${xs.map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${n}</option>`).join('')}</select></span>`;
  const TIENDAS = [['', 'Todas las tiendas'], ...Object.keys(FIJOS).map((k) => [k, SUCURSALES[k]])], enLa = (t) => SUCURSALES[t];
  const sello = (c, clase = '') => c.lado === 'cobrar' ? `<span class="fi-ico fi-ico--letra ${clase}">${esc(c.quien[0])}</span>` : `<span class="fi-ico fi-ico--${c.tipo} ${clase}">${linea(ICONOS[SALE[c.tipo][1]])}</span>`;
  const vence = (c) => { const d = enDias(c); return d < -1 ? `Venció hace ${-d} días` : d === -1 ? 'Venció ayer' : d === 0 ? 'Vence hoy' : d === 1 ? 'Mañana' : `En ${d} días`; };
  const PLAZOS = [['Ya venció', (c) => enDias(c) < 0], ['Próximos 7 días', (c) => enDias(c) >= 0 && enDias(c) <= 7], ['Más adelante', (c) => enDias(c) > 7]], plazo = (c) => PLAZOS.findIndex(([, si]) => si(c));
  const corta = (iso) => fechaLarga(iso).slice(0, -5);
  const hecho = () => HECHO ? `<p class="hecho" role="status">${linea(ICONOS.listo)}<span>${HECHO}</span>${VOLVER ? '<button class="btn btn--sec" type="button" data-deshacer>Deshacer</button>' : ''}</p>` : '';
  const cabeza = (acts) => `<header class="head"><h1>Finanzas</h1><nav class="segmentos" aria-label="Finanzas">${Object.entries(TABS).map(([k, n]) => `<button type="button" data-tab="${k}"${k === TAB ? ' aria-current="page"' : ''}>${n}</button>`).join('')}</nav><div class="head__acts">${acts}${PUEDE('exportar') ? '<button class="btn btn--papel" type="button" data-archivo>Archivo para el contador</button>' : ''}${PUEDE('crear') ? '<button class="btn btn--papel" type="button" data-gasto>Anotar gasto</button>' : ''}</div></header>`;

  // ---------- Debemos y nos deben: por plazo, lo que vence primero arriba. Anotar el total es un toque, y se puede deshacer ----------
  const fila = (c) => `<div class="table__row fila${c.id === SEL ? ' table__row--sel' : ''}" data-c="${c.id}" role="button" tabindex="0" aria-pressed="${c.id === SEL}">${sello(c)}<div><div class="cell-main">${esc(c.quien)}</div><div class="cell-sub">${c.lado === 'pagar' ? `${SALE[c.tipo][0]}, ` : ''}${enLa(c.t)}</div></div>
      ${enDias(c) <= 0 ? `<span><span class="pildora pildora--${enDias(c) < 0 ? 'mal' : 'ya'}">${vence(c)}</span></span>` : `<span class="cell">${vence(c)}</span>`}<b class="num fi-monto">${S(faltaDe(c))}</b></div>`;
  function ficha(c) {
    const d = DICE[c.lado], v = c.venta, q = v && VENDE[v.con[0][0]], ya = pagadoDe(c);
    return `<div class="fi-quien">${sello(c, 'fi-ico--g')}<div><h2>${esc(c.quien)}</h2><small>${c.lado === 'pagar' ? SALE[c.tipo][0] : 'Compró al crédito'}</small></div></div>
      <div class="fi-total"><span>${d.falta}</span><b>${S(faltaDe(c))}</b>${ya ? `<div class="fi-va" role="img" aria-label="${d.ya} ${Math.round(ya / c.total * 100)} %"><i style="width:${ya / c.total * 100}%"></i></div><small>${d.ya} ${S(ya)} de ${S(c.total)}</small>` : ''}</div>
      <dl class="datos">${dato('fecha', enDias(c) < 0 ? 'Venció' : 'Vence', corta(c.vence))}${dato('tienda', 'Tienda', enLa(c.t))}${c.doc ? dato('recibo', c.tipo === 'compra' || v ? 'Factura' : 'Recibo', c.doc) : ''}${q ? dato('persona', 'La vendió', q.n) : ''}</dl>
      ${q ? `<p class="nota">Cuando termine de pagar, ${nombre1(q)} gana ${S(ganaVenta(v, q.id))}.</p>` : ''}
      ${PUEDE('crear') ? `<div class="side__acts fi-pagar">${grupo('f-como', d.como, MEDIOS, COMO)}<button class="btn btn--paga" type="button" data-directo>${d.boton} hoy, ${S(faltaDe(c))}</button><button class="btn btn--sec" type="button" data-pago>Otro monto o fecha</button></div>` : ''}`;
  }
  function pintarCuentas() {
    const xs = CUENTAS.filter((c) => c.lado === TAB && faltaDe(c) > 0 && (!TIE || c.t === TIE)).sort((a, b) => a.vence.localeCompare(b.vence)), suma = (ys) => ys.reduce((s, c) => s + faltaDe(c), 0);
    if (!xs.some((c) => c.id === SEL)) SEL = xs.length ? xs[0].id : -1;
    const tam = xs.length > 9 ? 8 : 9; if (PAG < 0) PAG = Math.max(0, Math.floor(xs.findIndex((c) => c.id === SEL) / tam));   // la página donde está la elegida
    const { filas, pie } = pagina(xs, PAG, tam);
    $('#main').innerHTML = `${cabeza(elige('tie', 'Tienda', TIENDAS, TIE))}${cfg.error ? `<section class="panel">${vacio('sinRed', 'No pudimos cargar las cuentas', 'Revisa la conexión y vuelve a intentar.', '<button class="btn btn--pri" type="button" data-reintentar>Volver a intentar</button>')}</section>`
      : !xs.length ? `${hecho()}<section class="panel">${vacio('listo', TAB === 'pagar' ? 'No debemos nada' : 'Nadie nos debe', TAB === 'pagar' ? 'Las facturas de compras aparecen aquí solas.' : 'Las ventas al crédito aparecen aquí solas.', '<button class="btn btn--pri" type="button" data-tab="flujo">Ver lo que entró y salió</button>')}</section>`
        : `<div class="body"><div class="izq"><section class="table fi-lista" aria-label="${TABS[TAB]}">${hecho() || `<p class="fi-suma resalta">${DICE[TAB].total}<b>${S(suma(xs))}</b></p>`}
          ${filas.map((c, i) => `${i && plazo(filas[i - 1]) === plazo(c) ? '' : `<h2 class="fi-plazo${plazo(c) ? '' : ' fi-plazo--ya'}">${PLAZOS[plazo(c)][0]}<b>${S(suma(xs.filter(PLAZOS[plazo(c)][1])))}</b></h2>`}${fila(c)}`).join('')}${pie ? `<div class="foot"><span>${PAG * tam + 1} a ${Math.min(xs.length, (PAG + 1) * tam)} de ${xs.length}</span>${pie}</div>` : ''}</section></div>
          <aside class="side fi-ficha" aria-label="Cuenta">${ficha(CUENTAS[SEL])}</aside></div>`}`;
  }
  function anotar(c, m, f, como) {
    const v = c.venta, est = v && v.est, p = [f, m, como]; c.pagos.push(p);
    const queda = faltaDe(c); if (v && !queda) v.est = '';
    VOLVER = () => { c.pagos.splice(c.pagos.indexOf(p), 1); if (v) v.est = est; SEL = c.id; HECHO = `Listo, ${c.lado === 'pagar' ? 'ese pago' : 'ese cobro'} ya no cuenta.`; };
    HECHO = `${d1(c)} de ${S(m)} a ${esc(c.quien)}.`.replace(' a ', c.lado === 'pagar' ? ' a ' : ' de ') + (queda ? ` Faltan ${S(queda)}.` : v ? ` ${nombre1(VENDE[v.con[0][0]])} ya ganó ${S(ganaVenta(v, v.con[0][0]))}.` : '');
    PAG = -1; pintar(); const b = $('[data-deshacer]'); if (b) b.focus();
  }
  const d1 = (c) => DICE[c.lado].hecho;

  // ---------- Entró y salió ----------
  const { luz, internet, movilidad, otro, ...GRANDES } = SALE, SALE_J = { ...GRANDES, servicios: ['Luz, agua e internet', 'luz'], otro: ['Otros gastos', 'recibo'] };
  function pintarFlujo() {
    const ms = movimientos(MES).map((m) => ({ ...m, linea: JUNTA[m.linea] || m.linea })), de = (t, sale) => sumaDe(ms.filter((m) => (!t || m.t === t) && !!m.sale === sale)), tope = Math.max(...Object.keys(FIJOS).flatMap((t) => [de(t, false), de(t, true)]), 1);
    const barra = (n, clase, v) => `<div class="fi-barra fi-barra--${clase}" title="${n} ${S(v)}"><span>${n}</span><i style="width:calc((100% - 176px) * ${(v / tope).toFixed(4)})"></i><em>${enteros(v / 100)}</em></div>`;
    const quedo = (t) => { const n = de(t, false) - de(t, true); return `<div class="fi-quedo"><span>${n < 0 ? 'Faltó' : 'Quedó'}</span><b>${enteros(Math.abs(n) / 100)}</b></div>`; };
    const lineas = (xs, sale) => Object.entries(xs).map(([k, [n, i]]) => [k, n, i, sumaDe(ms.filter((m) => m.linea === k && !!m.sale === sale && (!ST || m.t === ST)))]).filter(([, , , v]) => v).sort((a, b) => b[3] - a[3]);
    const caja2 = (titulo, clase, sale, xs) => { const ls = lineas(xs, sale), max = ls.length ? ls[0][3] : 1; return `<div class="fi-lin fi-lin--${clase}"><h3>${titulo}<b>${enteros(de(ST, sale) / 100)}</b></h3>${ls.map(([k, n, i, v]) => `<button type="button" data-linea="${k}" aria-label="${n}, ${S(v)}. Ver movimientos">${linea(ICONOS[i])}<span>${n}<i style="width:${Math.max(1.5, v / max * 100).toFixed(1)}%"></i></span><em>${enteros(v / 100)}</em></button>`).join('')}</div>`; };
    $('#main').innerHTML = `${cabeza(elige('mes', 'Mes', Object.entries(NOMBRE_MES).map(([k, n]) => [k, `${n[0].toUpperCase()}${n.slice(1)} 2027`]), MES))}${!ms.length ? `<section class="panel">${vacio('finanzas', `Todavía no hay movimientos en ${NOMBRE_MES[MES]}`, 'Las ventas y los pagos aparecen aquí solos.', '<button class="btn btn--pri" type="button" data-julio>Ver julio</button>')}</section>`
      : `<div class="body"><div class="izq">${hecho()}<section class="table fi-flujo" aria-label="Por tienda">${Object.entries(FIJOS).map(([t]) => `<div class="fila fi-tienda${t === ST ? ' table__row--sel' : ''}" data-st="${t}" role="button" tabindex="0" aria-pressed="${t === ST}" aria-label="${enLa(t)}"><h2>${linea(ICONOS.tienda)}${enLa(t)}</h2>${quedo(t)}<div class="fi-barras">${barra('Entró', 'entra', de(t, false))}${barra('Salió', 'sale', de(t, true))}</div></div>`).join('')}
        <div class="fila fi-tienda fi-tienda--todas${ST ? '' : ' table__row--sel'}" data-st="" role="button" tabindex="0" aria-pressed="${!ST}" aria-label="Todas las tiendas"><h2>Todas las tiendas</h2>${quedo('')}</div></section></div>
        <aside class="side fi-side" aria-label="De dónde entró y a dónde salió"><h2>${ST ? enLa(ST) : 'Todas las tiendas'}</h2>${caja2('Entró', 'entra', false, ENTRA)}${caja2('Salió', 'sale', true, SALE_J)}</aside></div>`}`;
  }

  // ---------- Ventanas ----------
  const OTRO = 'Otro día';
  const plata = (t) => { const x = String(t).trim().replace(/\s|,(?=\d{3})/g, '').replace(',', '.'); return /^\d{1,7}(\.\d{1,2})?$/.test(x) ? Math.round(Number(x) * 100) : 0; };
  const campoPlata = (id, texto, v) => `<div class="campo"><label class="campo__label" for="${id}">${texto}</label><span class="plata"><i aria-hidden="true">S/</i><input type="text" inputmode="decimal" maxlength="12" autocomplete="off" id="${id}" data-campo="${id}" aria-describedby="falta-${id}" value="${v}"></span>${aviso(id)}</div>`;
  const campoFecha = (id, texto) => `<label class="campo"><span class="campo__label">${texto}</span><input type="date" id="${id}" data-campo="${id}" aria-describedby="falta-${id}">${aviso(id)}</label>`;
  const elegido = (n) => ($(`[name="${n}"]:checked`) || {}).value, vivas = (mal) => { let on = false; $('#dlg .dialog').addEventListener('input', () => { if (on) mal().forEach(([id, t]) => senalar(id, t)); }); return () => { on = true; return sinFaltas(mal()); }; };
  const VENTANAS = {
    pago: () => {
      const c = CUENTAS[SEL], d = DICE[c.lado], falta = faltaDe(c);
      const mal = () => { const m = plata($('#p-monto').value), f = $('#p-dia'); return [['p-monto', !m ? 'Escribe el monto, por ejemplo 500.' : m > falta ? `Es más de lo que falta: ${S(falta)}.` : ''], ...(f ? [['p-dia', !f.value ? 'Elige la fecha.' : f.value > EL_DIA ? 'Ese día todavía no llega.' : '']] : [])]; };
      let revisa = null;
      mostrarDialogo(caja(`${d.hecho} ${c.lado === 'pagar' ? 'a' : 'de'} ${esc(c.quien)}`, `${campoPlata('p-monto', c.lado === 'pagar' ? '¿Cuánto se pagó?' : '¿Cuánto pagó?', (falta / 100).toFixed(2))}${grupo('p-como', d.como, MEDIOS, COMO)}${grupo('p-cuando', '¿Cuándo?', ['Hoy', 'Ayer', OTRO], 'Hoy')}<div id="p-f"></div>${actos(`Guardar ${d.hecho.toLowerCase()}`)}`), () => {
        const cu = elegido('p-cuando'); anotar(c, plata($('#p-monto').value), cu === 'Hoy' ? EL_DIA : cu === 'Ayer' ? '2027-07-29' : $('#p-dia').value, elegido('p-como'));
      }, () => revisa());
      revisa = vivas(mal);
      $('#dlg .dialog').addEventListener('input', (e) => { if (e.target.name === 'p-cuando') { $('#p-f').innerHTML = e.target.value === OTRO ? campoFecha('p-dia', 'Fecha') : ''; if (e.target.value === OTRO) $('#p-dia').focus(); } }); $('#p-monto').focus(); $('#p-monto').select(); },
    gasto: () => {
      const QUE = ['alquiler', 'luz', 'internet', 'movilidad', 'otro']; const NO = 'Todavía no'; let revisa = null;
      const mal = () => { const f = $('#g-dia'); return [['g-que', elegido('g-que') ? '' : 'Elige qué fue.'], ['g-tie', elegido('g-tie') ? '' : 'Elige la tienda.'], ['g-quien', $('#g-quien').value.trim() ? '' : 'Escribe a quién.'], ['g-monto', plata($('#g-monto').value) ? '' : 'Escribe el monto, por ejemplo 80.'], ...(f ? [['g-dia', !f.value ? 'Elige hasta cuándo.' : f.value < EL_DIA ? 'Esa fecha ya pasó.' : '']] : [])]; };
      mostrarDialogo(caja('Anotar gasto', `<div class="campo"><span class="campo__label" id="t-g-que">¿Qué fue?</span><div class="fi-ques" role="radiogroup" aria-labelledby="t-g-que" aria-describedby="falta-g-que" data-campo="g-que">${QUE.map((k) => `<label><input type="radio" name="g-que" value="${k}">${linea(ICONOS[SALE[k][1]])}${k === 'otro' ? 'Otro' : SALE[k][0]}</label>`).join('')}</div>${aviso('g-que')}</div>
        <div class="fi-dos"><label class="campo"><span class="campo__label">¿A quién?</span><input type="text" id="g-quien" data-campo="g-quien" maxlength="60" autocomplete="off" aria-describedby="falta-g-quien">${aviso('g-quien')}</label>${campoPlata('g-monto', '¿Cuánto?', '')}
        ${grupo('g-tie', '¿De qué tienda?', Object.keys(FIJOS).map(enLa), TIE ? enLa(TIE) : '')}<label class="campo"><span class="campo__label">Recibo o factura (opcional)</span><input type="text" id="g-doc" maxlength="20" autocomplete="off"></label>
        ${grupo('g-como', '¿Cómo se pagó?', [...MEDIOS, NO], cfg.falta ? NO : MEDIOS[0])}<div id="g-f"></div></div>${actos('Guardar gasto')}`, 'dialog--ancho fi-dlg'), () => {
        const como = elegido('g-como'), ya = como !== NO, m = plata($('#g-monto').value), c = { ...porPagar($('#g-quien').value.trim(), $('#g-doc').value.trim(), elegido('g-que'), Object.keys(FIJOS).find((k) => enLa(k) === elegido('g-tie')), EL_DIA, ya ? EL_DIA : $('#g-dia').value, m / 100), id: CUENTAS.length };
        if (ya) c.pagos.push([EL_DIA, m, como]); CUENTAS.push(c); VOLVER = null;
        HECHO = `Gasto de ${S(m)} guardado.${ya ? '' : ` Vence el ${corta(c.vence)}.`}`; if (!ya) { TAB = 'pagar'; TIE = ''; SEL = c.id; PAG = -1; } pintar(); $('[data-gasto]').focus();
      }, () => revisa());
      const cola = () => { $('#g-f').innerHTML = elegido('g-como') === NO ? campoFecha('g-dia', '¿Hasta cuándo hay que pagarlo?') : ''; };
      // Al elegir qué fue, propone a quién se le pagó la última vez
      const suele = (k) => { const x = PAGADO.filter((p) => p[3] === k && k !== 'otro' && k !== 'movilidad').pop(); return x ? x[1] : ''; }; let puso = '';
      cola(); revisa = vivas(mal); $('#dlg .dialog').addEventListener('input', (e) => { if (e.target.name === 'g-como') cola(); if (e.target.name === 'g-que' && $('#g-quien').value === puso) { puso = suele(e.target.value); $('#g-quien').value = puso; } }); $('[name="g-que"]').focus(); },
    archivo: () => {
      const LLEVA = [['ventas', 'Ventas', (m) => VENTAS.filter((v) => v.f.startsWith(m) && v.est !== 'espera').length], ['compras', 'Compras', (m) => PAGADO.filter((p) => p[3] === 'compra').length + CUENTAS.filter((c) => c.tipo === 'compra' && c.f.startsWith(m)).length], ['gastos', 'Gastos', (m) => PAGADO.filter((p) => p[3] !== 'compra').length + CUENTAS.filter((c) => c.lado === 'pagar' && c.tipo !== 'compra' && c.f.startsWith(m)).length], ['pagos', 'Pagos y cobros', (m) => movimientos(m).filter((x) => x.linea !== 'devuelta' && (x.sale || x.linea === 'empresas')).length]];
      const mes = () => elegido('a-mes') === 'Junio' ? '2027-06' : '2027-07', van = () => $$('[data-lleva]').filter((x) => x.checked).length, esperan = () => VENTAS.filter((v) => v.est === 'espera').length; let revisa = null, csv = false;
      mostrarDialogo(caja('Archivo para el contador', `${grupo('a-mes', '¿De qué mes?', ['Junio', 'Julio'], cfg.nada ? 'Julio' : 'Junio')}<div class="campo"><span class="campo__label">¿Qué lleva?</span><div class="fi-lleva" role="group" aria-describedby="falta-a-que" data-campo="a-que" id="a-que"></div>${aviso('a-que')}</div><div id="a-nota"></div>${actos('Descargar Excel').replace('<button class="btn btn--sec"', '<button class="btn btn--papel fi-csv" type="button" data-csv>Descargar CSV</button>$&')}`),
        () => { HECHO = `Se descargó finanzas-${NOMBRE_MES[mes()]}-2027.${csv ? 'csv' : 'xlsx'}.`; VOLVER = null; pintar(); $('[data-archivo]').focus(); }, () => revisa());
      const pinta = () => { const on = $$('[data-lleva]').map((x) => x.checked); $('#a-que').innerHTML = LLEVA.map(([k, n, c], i) => tog(n, on.length ? on[i] : !cfg.nada, `data-lleva="${k}"`, `${c(mes())} filas`)).join(''); $('#a-nota').innerHTML = mes() === '2027-07' ? `<p class="nota" role="note">Julio todavía no termina. Faltan ${esperan()} ventas hechas sin internet.</p>` : ''; };
      pinta(); revisa = vivas(() => [['a-que', van() ? '' : 'Elige al menos uno.']]); $('#dlg .dialog').addEventListener('input', (e) => { if (e.target.name === 'a-mes') pinta(); }); $('#dlg [data-csv]').addEventListener('click', () => { csv = true; $('#dlg [data-ok]').click(); csv = false; }); $('[name="a-mes"]:checked').focus(); },
    movs: (k) => {
      const [n] = SALE_J[k] || ENTRA[k], ms = movimientos(MES).filter((m) => (JUNTA[m.linea] || m.linea) === k && (!ST || m.t === ST)), dias = {}, venta = !SALE_J[k] && k !== 'empresas';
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
    if (f) { HECHO = ''; VOLVER = null; if ('c' in f.dataset) { SEL = Number(f.dataset.c); pintar(`[data-c="${SEL}"]`); } else { ST = f.dataset.st; pintar(`[data-st="${ST}"]`); } return; }
    if (b && 'cerrar' in b.dataset) { cerrarDlg(); return; }
    if (!b || b.closest('#dlg')) return;
    const d = b.dataset, vuelve = VOLVER; HECHO = ''; VOLVER = null;
    if ('pag' in d) { PAG += Number(d.pag); pintar(`[data-pag="${d.pag}"]`); } else if ('tab' in d) { TAB = d.tab; SEL = PAG = -1; pintar(`.segmentos [data-tab="${TAB}"]`); } else if ('directo' in d) { const c = CUENTAS[SEL]; anotar(c, faltaDe(c), EL_DIA, COMO); } else if ('deshacer' in d) { vuelve(); PAG = -1; pintar(`[data-c="${SEL}"]`); }
    else if ('pago' in d) abrirDlg('pago'); else if ('gasto' in d) { cfg.falta = false; abrirDlg('gasto'); } else if ('archivo' in d) { cfg.nada = false; abrirDlg('archivo'); } else if ('linea' in d) abrirDlg('movs', `[data-linea="${d.linea}"]`, d.linea);
    else if ('reintentar' in d) { cfg.error = false; pintar(); } else if ('julio' in d) { MES = '2027-07'; pintar('#mes'); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#dlg').hidden) cerrarDlg();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-c], [data-st]')) { e.preventDefault(); e.target.click(); }
  });
  document.addEventListener('change', (e) => { const t = e.target; if (t.name === 'f-como') COMO = t.value; VOLVER = t.name === 'f-como' ? VOLVER : null; if (t.id === 'tie') { TIE = t.value; PAG = -1; HECHO = ''; pintar('#tie'); } else if (t.id === 'mes') { MES = t.value; HECHO = ''; pintar('#mes'); } });

  pintar();
  if (cfg.dlg) abrirDlg(cfg.dlg, cfg.linea ? `[data-linea="${cfg.linea}"]` : undefined, cfg.linea);
  if (cfg.otro) { const o = $('[name="p-cuando"][value="Otro día"]'); o.checked = true; o.dispatchEvent(new Event('input', { bubbles: true })); $('#p-dia').value = cfg.otro; }
  if (cfg.pon && cfg.dlg === 'gasto') { $('[name="g-que"][value="luz"]').click(); $('[name="g-tie"][value="Miraflores"]').checked = true; }
  if (cfg.directo) $('[data-directo]').click();
  if (cfg.deshace) $('[data-deshacer]').click();
  Object.entries(cfg.pon || {}).forEach(([k, v]) => { $(`#${k}`).value = v; });
  if (cfg.tocar) $('#dlg [data-ok]').click();
}
