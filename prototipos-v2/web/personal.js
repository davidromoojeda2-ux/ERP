// Colaboradores y tipo de sueldo (CU-15). Usa admin.js, catalogo-datos.js, base.js, taller.js, pos-dibujos.js y personal-datos.js.
{
  const NUEVA = { n: 'Bruno Salcedo', doc: '74620931', t: 'SIS', cargo: 'Vendedor', entro: '2027-02-22', vende: true };
  const VISTAS = {
    'colaboradores': { sel: 'dramos', titulo: 'Colaboradores' },
    'solo-comision': { sel: 'aquispe', titulo: 'Gana solo comisión' },
    'cambio-programado': { sel: 'lvargas', titulo: 'Cambia de sueldo el otro mes' },
    'sin-sueldo': { sel: 'rsalazar', titulo: 'Falta su sueldo' },
    'no-puede-vender': { f: 'vender', sel: 'mhuaman', titulo: 'No puede vender' },
    'ya-no-trabaja': { f: 'fuera', titulo: 'Ya no trabaja' },
    'una-tienda': { t: 'MIR', titulo: 'Solo una tienda' },
    'recursos-humanos': { yo: 'rmedina', sel: 'dramos', titulo: 'Recursos humanos' },
    'gerente': { yo: 'rbenavides', sel: 'dramos', titulo: 'Solo mirar (gerente)' },
    'historial': { sel: 'dramos', dlg: 'historial', titulo: 'Sueldos anteriores' },
    'sin-resultados': { q: 'Nokia', titulo: 'Sin resultados' },
    'vacio': { vacio: true, titulo: 'Sin colaboradores' },
    'error': { error: true, titulo: 'No cargó' },
    'cambiar': { edita: 'dramos', titulo: 'Cambiar sueldo o datos' },
    'cambiar-sueldo': { edita: 'dramos', pon: { base: '1300.00', pct: '2.5' }, titulo: 'Sueldo nuevo' },
    'sueldo-fijo': { edita: 'phuaman', pon: { base: '1650.00' }, titulo: 'Sueldo fijo' },
    'sueldo-comision': { edita: 'dramos', pon: { tipo: 'COMISION', pct: '4', ven: 60000 }, titulo: 'Solo comisión' },
    'vende-poco': { edita: 'aquispe', pon: { ven: 15000 }, titulo: 'Vende poco' },
    'sueldo-falta': { edita: 'rsalazar', pon: { tipo: 'MIXTO' }, tocar: true, titulo: 'Sueldo, faltan datos' },
    'mes-pagado': { edita: 'dramos', pon: { base: '1300.00', cuando: 'Otro día', fecha: '2027-01-15' }, tocar: true, titulo: 'Fecha de un mes pagado' },
    'guardado': { edita: 'dramos', pon: { base: '1300.00' }, tocar: true, titulo: 'Sueldo guardado' },
    'datos-recursos-humanos': { yo: 'rmedina', edita: 'dramos', titulo: 'Cambia datos, no el sueldo' },
    'nuevo': { edita: '', titulo: 'Colaborador nuevo' },
    'nuevo-falta': { edita: '', pon: { vende: true }, tocar: true, titulo: 'Nuevo, faltan datos' },
    'nuevo-lleno': { edita: '', pon: { ...NUEVA, tipo: 'MIXTO', base: '1200.00', pct: '2' }, titulo: 'Nuevo, lleno' },
    'nuevo-guardado': { edita: '', pon: NUEVA, tocar: true, titulo: 'Nuevo, sin sueldo todavía' },
    'salida': { sel: 'dramos', dlg: 'salida', titulo: 'Deja de trabajar' },
    'salida-falta': { sel: 'dramos', dlg: 'salida', tocar: true, titulo: 'Deja de trabajar, falta la fecha' },
  };
  const cfg = abrirVista(VISTAS, 'colaboradores');
  if (cfg.vacio) COLABORADORES.length = 0;
  const YO = USUARIOS.find((x) => x.u === (cfg.yo || 'eparedes')), PUEDE = (a) => permsDe(YO).has(`personal.${a}`);
  DESTINOS.personal = 'web-personal.html';
  $('#riel').innerHTML = riel(YO, PERFIL[YO.asig[0][0]].n, 'personal');

  // E = lo que se está llenando: datos y sueldo juntos, con lo escrito tal cual
  let F = cfg.f || '', TIE = cfg.t || '', Q = cfg.q || '', SEL = cfg.sel || '', E = null, HECHO = '', MARCAS = false;
  const de = (id) => COLABORADORES.find((c) => c.id === id);
  const iso = (n) => new Date(n * 864e5).toISOString().slice(0, 10), menosUno = (f) => iso(dia(f) - 1), S = (c) => soles(c).replace(/ /g, '\u00a0'), enteros = (n) => `S/\u00a0${monto(n).replace(/ /g, '\u00a0')}`;
  const cara = (n) => CARAS[n] ? `<span class="cara">${retrato(n)}</span>` : `<span class="cara cara--sin">${linea(ICONOS.persona)}</span>`;

  // ---------- Sueldos ----------
  const vigente = (c) => c.s.filter(([d]) => d <= EL_DIA).pop(), viene = (c) => c.s.find(([d]) => d > EL_DIA);
  const cuanto = ([, tipo, base, pct, que]) => tipo === 'FIJO' ? S(base) : tipo === 'COMISION' ? `${pct} % de ${DE_QUE[que][0]}` : `${S(base)} más ${pct} %`;
  const comision = (s, ven) => Math.round(ven * s[3]), ganaCon = (s, ven) => s[2] + comision(s, ven);          // ven en soles; el resultado, en céntimos
  const falta = (c) => c.salio || !c.vende ? '' : !c.u ? 'Falta su usuario' : c.falta ? `Falta ${c.falta}` : '';
  const FILTROS = [['', 'Todos', (c) => !c.salio], ['sueldo', 'Falta el sueldo', (c) => !c.salio && !c.s.length], ['vender', 'No pueden vender', (c) => !!falta(c)], ['fuera', 'Ya no trabajan', (c) => !!c.salio]];

  // ---------- Lista y ficha ----------
  const deTienda = () => COLABORADORES.filter((c) => !TIE || c.t === TIE);
  // Primero a quien le falta algo; después, por nombre
  const orden = (c) => c.salio ? 3 : !c.s.length ? 0 : falta(c) ? 1 : 2;
  const visibles = () => { const q = limpio(Q); return deTienda().filter((c) => FILTROS.find(([k]) => k === F)[2](c) && (!q || [c.n, c.doc, c.cargo].some((x) => limpio(x).includes(q)))).sort((a, b) => orden(a) - orden(b) || a.n.localeCompare(b.n, 'es')); };
  const celda = (a, b, clase = '') => `<div class="${clase}"><div class="cell">${a}</div>${b ? `<div class="cell-sub">${b}</div>` : ''}</div>`;
  const fila = (c) => { const s = vigente(c) || viene(c), f = falta(c);
    return `<div class="table__row fila${c.id === SEL ? ' table__row--sel' : ''}" data-g="${c.id}" role="button" tabindex="0" aria-pressed="${c.id === SEL}">${cara(c.n)}<div><div class="cell-main">${esc(c.n)}</div><div class="cell-sub">${c.cargo}</div></div><div class="cell">${SUCURSALES[c.t]}</div>
      ${s ? `<div class="pago">${dibujoTipo(s[1])}${celda(cuanto(s), TIPOS[s[1]][0])}</div>` : '<div><span class="estado estado--ate">Falta el sueldo</span></div>'}
      ${c.salio ? celda('Salió', fechaLarga(c.salio), 'num') : f ? celda('No puede vender', f, 'num') : c.vende ? celda(enteros(c.v || 0), s && s[4] === 'taller' ? 'de mano de obra' : '', 'num') : '<span></span>'}</div>`; };
  const tarjeta = (s, pie) => `<div class="gana">${dibujoTipo(s[1])}<span><b>${s[1] === 'COMISION' ? `${s[3]} %` : S(s[2])}</b>${s[1] === 'FIJO' ? 'cada mes' : `${s[1] === 'MIXTO' ? `más ${s[3]} % ` : ''}de ${DE_QUE[s[4]][0]}`}<small>${pie}</small></span></div>`;
  function ficha(c) {
    const s = vigente(c), v = viene(c), f = falta(c), btn = (t, d, k = 'sec') => `<button class="btn btn--${k}" type="button" data-${d}>${t}</button>`;
    const mes = c.salio || !c.vende || f ? '' : `${dato('vender', s && s[4] === 'taller' ? 'Mano de obra del mes' : 'Vendió este mes', enteros(c.v || 0))}${s && s[3] ? dato('comisiones', 'Su comisión', S(comision(s, c.v))) : ''}`;
    return `<div class="quien">${cara(c.n)}<div><h2>${esc(c.n)}</h2><small>${c.cargo}, ${SUCURSALES[c.t]}</small></div></div>
      ${s ? tarjeta(s, c.salio ? `Hasta el ${fechaLarga(c.salio)}` : `Desde el ${fechaLarga(s[0])}`) : `<p class="nota" role="note" style="margin-top:18px">${PUEDE('sueldos') ? 'Todavía no tiene sueldo.' : 'Falta su sueldo. Lo pone el administrador.'}</p>`}
      ${v ? `<p class="nota" role="note">Desde el ${fechaLarga(v[0])} ganará ${cuanto(v)}.</p>` : ''}
      <dl class="datos">${mes}${f ? dato('vender', 'Vende', 'Todavía no', c.u ? 'Falta su PIN: lo crea en su cuenta' : 'Falta su usuario: lo crea el administrador') : ''}${dato('personal', 'DNI', c.doc)}${dato('fecha', 'Entró', fechaLarga(c.entro))}${c.salio ? dato('fecha', 'Salió', fechaLarga(c.salio)) : dato('hora', 'Trabaja', c.todo ? 'Tiempo completo' : 'Medio tiempo')}${c.u ? dato('usuarios', 'Usuario', c.u) : ''}</dl>
      <div class="side__acts">${PUEDE('editar') && !c.salio ? btn(!PUEDE('sueldos') ? 'Cambiar datos' : s || v ? 'Cambiar sueldo o datos' : 'Poner su sueldo', 'editar', 'pri') : ''}${s ? `<div class="${PUEDE('editar') && !c.salio ? 'acts2' : 'side__acts'}">${btn('Sueldos anteriores', 'historial')}${PUEDE('editar') && !c.salio ? btn('Ya no trabaja', 'salida') : ''}</div>` : PUEDE('editar') ? btn('Ya no trabaja', 'salida') : ''}</div>`;
  }
  const elige = (id, t, xs, v, nada) => `<span class="sel"><select id="${id}" data-campo="${id}" aria-describedby="falta-${id}"${t ? ` aria-label="${t}"` : ''}>${nada ? `<option value="">${nada}</option>` : ''}${xs.map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${n}</option>`).join('')}</select></span>`;
  function pintarLista() {
    const xs = visibles();
    if (!xs.some((c) => c.id === SEL)) SEL = xs.length ? xs[0].id : '';
    const nuevo = (k) => PUEDE('crear') ? `<button class="btn btn--${k}" type="button" data-nuevo>Nuevo colaborador</button>` : '';
    $('#main').innerHTML = `<header class="head"><h1>Colaboradores</h1><nav class="segmentos" aria-label="Personal"><a href="web-personal.html" aria-current="page">Colaboradores</a><a href="web-comisiones.html">Comisiones</a><a href="web-comisiones.html?vista=reglas">Reglas</a><a href="web-sueldos.html">Sueldos</a><a href="web-adelantos.html">Adelantos</a></nav>${COLABORADORES.length ? `<label class="search">${linea(ICONOS.buscar)}<span class="sr">Buscar</span><input id="q" type="search" placeholder="Nombre, DNI o cargo" autocomplete="off" value="${esc(Q)}"></label>${nuevo('papel')}` : ''}</header>
      ${cfg.error ? `<section class="panel">${vacio('sinRed', 'No pudimos cargar los colaboradores', 'Revisa la conexión y vuelve a intentar.', '<button class="btn btn--pri" type="button" data-reintentar>Volver a intentar</button>')}</section>` : `<div class="body"><div class="izq">
        ${HECHO ? `<p class="hecho" role="status">${linea(ICONOS.listo)}${HECHO}</p>` : COLABORADORES.length ? `<div class="filtros-c" role="group" aria-label="Ver solo">${FILTROS.map(([k, n, si]) => `<button class="filtro" type="button" data-f="${k}" aria-pressed="${k === F}">${n}<b>${deTienda().filter(si).length}</b></button>`).join('')}${elige('tie', 'Tienda', Object.entries(SUCURSALES), TIE, 'Todas las tiendas')}</div>` : ''}
        <section class="table t-personal" aria-label="Colaboradores">${xs.length ? `<div class="table__row table__row--head"><span>Colaborador</span><span>Tienda</span><span>Cómo gana</span><span class="num">Vendió este mes</span></div>${xs.map(fila).join('')}` : COLABORADORES.length ? vacio('buscar', 'No encontramos a nadie', 'Prueba con su nombre o su DNI.', '<button class="btn btn--sec" type="button" data-limpiar>Ver a todos</button>') : vacio('personal', 'Todavía no hay colaboradores', 'Agrega al primero y ponle su sueldo.', nuevo('pri'))}</section></div>
        ${SEL ? `<aside class="side" aria-label="Colaborador">${ficha(de(SEL))}</aside>` : ''}</div>`}`;
  }

  // ---------- Una sola pantalla: datos y sueldo ----------
  const campo = (id, t, dentro) => `<label class="campo"><span class="campo__label">${t}</span>${dentro}${aviso(id)}</label>`;
  const texto = (id, t, v, extra = '') => campo(id, t, `<input type="text" autocomplete="off" id="${id}" data-campo="${id}" aria-describedby="falta-${id}" value="${esc(v)}" ${extra}>`);
  const fecha = (id, t, v) => campo(id, t, `<input type="date" id="${id}" data-campo="${id}" aria-describedby="falta-${id}" value="${v}">`);
  const libres = () => USUARIOS.filter((x) => x.u !== YO.u && !COLABORADORES.some((c) => c.u === x.u && c.id !== E.id)).map((x) => [x.u, x.n]);
  const OTRO = 'Otro día', manana = '2027-03-01', LIBRE = iso(dia(PAGADO) + 1);          // LIBRE = primer día sin pagar
  const yo = () => de(E.id) || { s: [], entro: E.entro };                                  // la persona guardada; vacía si es nueva
  const inicio = () => E.entro > PAGADO ? E.entro : LIBRE;
  const cuandos = () => yo().s.length ? [`Desde el ${fechaLarga(manana)}`, 'Desde hoy', OTRO] : [E.entro > PAGADO ? 'Desde que entró' : `Desde el ${fechaLarga(LIBRE)}`, OTRO];
  const desde = () => E.cuando === OTRO ? E.fecha : !yo().s.length ? inicio() : E.cuando === 'Desde hoy' ? EL_DIA : manana;
  const conBase = () => E.tipo === 'FIJO' || E.tipo === 'MIXTO', conCom = () => E.tipo === 'COMISION' || E.tipo === 'MIXTO';
  const pctDe = (t) => /^\d{1,2}([.,]\d{1,2})?$/.test(t.trim()) ? Number(t.trim().replace(',', '.')) : 0;
  const escrito = () => [desde(), E.tipo, conBase() ? aCentimos(E.base) || 0 : 0, conCom() ? pctDe(E.pct) : 0, conCom() ? E.que : '', YO.n];
  const igual = (a, b) => [1, 2, 3, 4].every((i) => a[i] === b[i]);
  const cambia = () => { const v = vigente(yo()); return !!E.tipo && (!v || !igual(v, escrito())); };
  function abrir(id, pon = {}) {
    const c = de(id), s = c && (viene(c) || vigente(c)) || ['', '', 0, 0, 'ventas'];
    E = { id: '', n: '', doc: '', t: '', cargo: '', entro: EL_DIA, todo: true, vende: false, u: '', ...c, tipo: s[1], base: s[2] ? (s[2] / 100).toFixed(2) : '', pct: s[3] ? String(s[3]) : '', que: s[4] || (c && c.cargo === 'Técnico' ? 'taller' : 'ventas'), cuando: '', fecha: '', ven: c && c.v || 0, ...pon };
    E.ven = E.ven || DE_QUE[E.que][2] * .4; E.cuando = E.cuando || cuandos()[0]; MARCAS = false;
  }
  const barra = (id, dice, v, max, paso, color) => `<input class="barra" type="range" id="${id}" aria-label="${dice}" min="0" max="${max}" step="${paso}" value="${v}" style="--p:${Math.min(100, v / max * 100)}%;${color ? `--c:var(--${color})` : ''}">`;
  const TOPE_BASE = 5000, TOPE_PCT = 20;
  function pintarForm(enfocar) {
    const c = de(E.id), s = c && vigente(c);
    const sueldo = PUEDE('sueldos') ? `<div class="campo"><span class="campo__label" id="t-tipo">¿Cómo gana?</span><div class="tipos" role="radiogroup" aria-labelledby="t-tipo">${Object.entries(TIPOS).map(([k, [n]]) => `<label><input type="radio" name="tipo" value="${k}"${k === E.tipo ? ' checked' : ''}>${dibujoTipo(k)}${n}</label>`).join('')}</div></div>
      ${E.tipo ? `<div class="dos">${conBase() ? `<div>${campo('base', 'Sueldo de cada mes', `<span class="plata"><i aria-hidden="true">S/</i><input type="text" inputmode="decimal" maxlength="10" autocomplete="off" id="base" data-campo="base" aria-describedby="falta-base" value="${esc(E.base)}"></span>`)}${barra('b-base', 'Mover el sueldo', (aCentimos(E.base) || 0) / 100, TOPE_BASE, 50, 'placa-verde')}</div>` : ''}
        ${conCom() ? `<div><div class="campo"><label class="campo__label" for="pct">Comisión</label><div class="cifra"><span class="plata plata--p"><input type="text" inputmode="decimal" maxlength="5" autocomplete="off" id="pct" data-campo="pct" aria-describedby="falta-pct" value="${esc(E.pct)}"><i aria-hidden="true">%</i></span>${elige('que', 'De qué se saca la comisión', Object.entries(DE_QUE).map(([k, [n]]) => [k, `de ${n}`]), E.que)}</div>${aviso('pct')}</div>${barra('b-pct', 'Mover la comisión', pctDe(E.pct), TOPE_PCT, .5, 'placa-violeta')}</div>` : ''}</div>` : ''}`
      : `${s ? tarjeta(s, `Desde el ${fechaLarga(s[0])}`) : ''}<p class="nota" role="note">${s ? 'El sueldo lo cambia el administrador.' : 'El administrador le pondrá su sueldo.'}</p>`;
    $('#main').innerHTML = `<header class="head">${bola('atras', 'Volver a colaboradores', 'data-salir')}${c ? cara(c.n) : ''}<h1 tabindex="-1">${c ? esc(c.n) : 'Nuevo colaborador'}</h1><button class="btn btn--pri guardar" type="button" data-guardar>${c ? 'Guardar cambios' : 'Guardar colaborador'}</button></header>
      <div class="body"><section class="det det--datos" aria-label="Sus datos">${texto('nom', 'Nombre y apellido', E.n, 'maxlength="80"')}
        <div class="dos">${texto('doc', 'DNI', E.doc, 'inputmode="numeric" maxlength="8"')}${fecha('entro', '¿Qué día entró?', E.entro)}</div>
        ${campo('cargo', 'Cargo', elige('cargo', '', CARGOS.map((x) => [x, x]), E.cargo, 'Elige uno'))}${grupo('tienda', '¿En qué tienda?', Object.values(SUCURSALES), SUCURSALES[E.t])}
        ${tog('Trabaja tiempo completo', E.todo, 'id="todo"')}${tog('Va a vender', E.vende, 'id="vende"')}
        ${campo('usuario', 'Usuario del sistema', elige('usuario', '', libres(), E.u, 'Todavía no tiene'))}</section>
      <section class="det" aria-label="Su sueldo">${sueldo}<div class="proy" id="proy"></div><div class="desde" id="desde"></div></section></div>`;
    pintarProy(true); pintarDesde(); if (MARCAS) marcar();
    if (enfocar) { const x = $(enfocar); if (x) x.focus(); }
  }

  // Cuánto ganaría según lo que venda. La barra es el eje: al moverla, se mueve el punto
  const ANCHO = 440, ALTO = 168, X0 = 52, X1 = 432;
  function pintarProy(todo) {
    const s = escrito(), a = vigente(yo()), listo = E.tipo && (!conBase() || s[2]) && (!conCom() || s[3]), p = $('#proy');
    if (!listo) { p.innerHTML = `<p style="margin:0;font-size:18px">${!PUEDE('sueldos') ? 'Todavía no hay un sueldo para calcular.' : E.tipo ? 'Completa el sueldo para ver cuánto ganaría.' : 'Elige cómo gana para ver cuánto ganaría. También puedes hacerlo después.'}</p>`; return; }
    const compara = a && !igual(a, s) && (!a[3] || !s[3] || a[4] === s[4]), ven = E.ven, total = ganaCon(s, ven), dif = compara ? total - ganaCon(a, ven) : 0;
    const dice = !compara ? '' : !dif ? 'Igual que ahora' : `${S(Math.abs(dif))} ${dif > 0 ? 'más' : 'menos'} que ahora`;
    const numero = `<span>Ganaría al mes</span><b class="total" data-total aria-live="polite">${S(total)}</b>`;
    if (!s[3] && !(compara && a[3])) {
      const tope = Math.max(s[2], compara ? a[2] : 0);
      p.innerHTML = `<div class="proy__n">${numero}${dice ? `<p>${dice}</p>` : ''}</div><div class="compara">${[...(compara ? [['Ahora', a[2], 'contorno']] : []), [compara ? 'Nuevo' : 'Fijo', s[2], 'placa-verde']].map(([n, m, c]) => `<div>${n}<i style="--w:${m / tope * 100}%;--c:var(--${c})"></i></div>`).join('')}</div>`; return; }
    const [, pide, max] = DE_QUE[s[3] ? s[4] : a[4]], mayor = Math.max(ganaCon(s, max), compara ? ganaCon(a, max) : 0) / 100, techo = [1000, 2000, 3000, 4000, 6000, 8000, 10000, 15000, 20000, 30000].find((n) => n >= mayor) || Math.ceil(mayor / 10000) * 10000;
    const x = (v) => X0 + v / max * (X1 - X0), y = (c) => ALTO - 6 - c / 100 / techo * (ALTO - 24), pol = (xs) => xs.map(([m, n]) => `${m.toFixed(1)},${n.toFixed(1)}`).join(' ');
    const dibujo = `<svg viewBox="0 0 ${ANCHO} ${ALTO}" role="img" aria-label="Lo que ganaría según lo que venda">${[0, techo / 2, techo].map((n) => `<path d="M${X0} ${y(n * 100)}H${X1}" stroke="var(--borde)"/><text x="${X0 - 8}" y="${y(n * 100) + 5}" text-anchor="end">${monto(n)}</text>`).join('')}
      ${s[2] ? `<polygon points="${pol([[X0, y(0)], [X0, y(s[2])], [X1, y(s[2])], [X1, y(0)]])}" fill="var(--placa-verde)"/>` : ''}${s[3] ? `<polygon points="${pol([[X0, y(s[2]) - (s[2] ? 2 : 0)], [X1, y(ganaCon(s, max))], [X1, y(s[2]) - (s[2] ? 2 : 0)]])}" fill="var(--placa-violeta)"/>` : ''}
      ${compara ? `<path d="M${X0} ${y(a[2])}L${X1} ${y(ganaCon(a, max))}" stroke="var(--papel)" stroke-width="5"/><path d="M${X0} ${y(a[2])}L${X1} ${y(ganaCon(a, max))}" stroke="var(--tinta)" stroke-width="2" stroke-dasharray="6 4"/>` : ''}
      <path d="M${x(ven)} ${y(total)}V${ALTO}" stroke="var(--papel)" stroke-width="5"/><path d="M${x(ven)} ${y(total)}V${ALTO}" stroke="var(--tinta)" stroke-width="2"/><circle cx="${x(ven)}" cy="${y(total)}" r="8" fill="var(--etiqueta)" stroke="var(--tinta)" stroke-width="3"/></svg>`;
    const n = `<span>${pide}</span><b data-ven>${enteros(ven)}</b>${numero}<dl class="leyenda">${s[2] ? `<div style="--c:var(--placa-verde)"><dt>Sueldo</dt><dd>${S(s[2])}</dd></div>` : ''}${s[3] ? `<div style="--c:var(--placa-violeta)"><dt>Comisión</dt><dd>${S(comision(s, ven))}</dd></div>` : ''}${compara ? `<div class="antes"><dt>Con el de ahora</dt><dd>${S(ganaCon(a, ven))}</dd></div>` : ''}</dl>${dice ? `<p>${dice}</p>` : ''}`;
    if (todo || !$('#b-ven')) p.innerHTML = `<div class="proy__n"></div><div class="proy__g"><div id="dib"></div>${barra('b-ven', pide, ven, max, max / 1000, '')}<div class="topes"><span>S/ 0</span><span>${enteros(max / 2)}</span><span>${enteros(max)}</span></div></div>`;
    $('.proy__n').innerHTML = n; $('#dib').innerHTML = dibujo; $('#b-ven').setAttribute('aria-valuetext', `${enteros(ven)}, ganaría ${S(total)}`);
  }
  // La fecha solo se pregunta si el sueldo cambió
  function pintarDesde() {
    const s = vigente(yo()), d = $('#desde');
    d.innerHTML = !PUEDE('sueldos') || !cambia() ? '' : `${grupo('cuando', '¿Desde cuándo?', cuandos(), E.cuando)}${E.cuando === OTRO ? fecha('fecha', 'Fecha', E.fecha) : ''}`;
    d.hidden = !d.innerHTML;
  }
  function faltan() {
    const c = yo(), otro = COLABORADORES.find((x) => x.doc === E.doc && x.id !== E.id), d = desde(), s = vigente(c), primero = c.s[0];
    return [['nom', E.n.trim().includes(' ') ? '' : E.n.trim() ? 'Escribe también el apellido.' : 'Escribe el nombre y el apellido.'], ['doc', !/^\d{8}$/.test(E.doc) ? 'Escribe 8 números.' : otro ? `Es de ${otro.n}.` : ''], ['entro', !E.entro ? 'Elige la fecha.' : primero && E.entro > primero[0] ? 'Ya tenía sueldo.' : ''], ['cargo', E.cargo ? '' : 'Elige el cargo.'], ['tienda', E.t ? '' : 'Elige la tienda.'],
      ['base', conBase() && !aCentimos(E.base) ? 'Escribe el sueldo, por ejemplo 1200.00.' : ''], ['pct', conCom() && !pctDe(E.pct) ? 'Escribe el porcentaje, por ejemplo 2.' : ''],
      ['fecha', E.cuando !== OTRO ? '' : !d ? 'Elige la fecha.' : d < E.entro ? `Entró el ${fechaLarga(E.entro)}.` : d <= PAGADO ? `Enero ya se pagó. Elige otro día.` : s && d <= s[0] ? `Su sueldo de ahora empezó el ${fechaLarga(s[0])}.` : '']].filter(([id]) => $(`#falta-${id}`));
  }
  const marcar = () => faltan().forEach(([id, t]) => senalar(id, t));
  function guardar() {
    MARCAS = true; if (!sinFaltas(faltan())) return;
    const es = de(E.id), c = es || { id: `c${COLABORADORES.length}`, s: [] }, habia = viene(c), nuevo = escrito(), cambio = PUEDE('sueldos') && cambia();
    if (E.u !== (c.u || '')) c.falta = E.u ? 'el PIN' : '';
    Object.assign(c, { n: E.n.trim(), doc: E.doc, t: E.t, cargo: E.cargo, entro: E.entro, todo: E.todo, vende: E.vende, u: E.u });
    if (cambio) c.s = [...c.s.filter(([x]) => x < nuevo[0] && x <= EL_DIA), nuevo];
    else if (PUEDE('sueldos') && habia) c.s = c.s.filter(([x]) => x <= EL_DIA);          // volver al sueldo de ahora quita el cambio programado
    if (!es) COLABORADORES.unshift(c);
    HECHO = !es ? `${esc(c.n)} ya está en la lista.${c.s.length ? '' : ' Falta su sueldo.'}` : cambio && nuevo[0] > EL_DIA ? `Guardado. El sueldo nuevo empieza el ${fechaLarga(nuevo[0])}.` : !cambio && habia && PUEDE('sueldos') ? 'Guardado. Se queda con su sueldo de ahora.' : 'Cambios guardados.';
    E = null; F = Q = TIE = ''; SEL = c.id; pintar(); $(`[data-g="${c.id}"]`).focus();
  }

  // ---------- Ventanas ----------
  const VENTANAS = {
    historial: () => { const c = de(SEL), xs = [...c.s].reverse();
      mostrarDialogo(caja(`Sueldos de ${esc(c.n)}`, `<ul class="pasado">${xs.map((s, i) => `<li>${dibujoTipo(s[1])}<span><b>${cuanto(s)}</b>${i === 0 && !c.salio ? `Desde el ${fechaLarga(s[0])}` : `Del ${fechaLarga(s[0])} al ${fechaLarga(i ? menosUno(xs[i - 1][0]) : c.salio)}`}<br><small>Lo puso ${s[5]}</small></span></li>`).join('')}</ul><div class="dialog__acts"><button class="btn btn--sec" type="button" data-cerrar>Cerrar</button></div>`));
      $('#dlg [data-cerrar]').focus(); },
    salida: () => { const c = de(SEL); let marcas = false;
      const mal = () => { const d = $('#sale').value; return [['sale', !d ? 'Elige la fecha.' : d < c.entro ? `Entró el ${fechaLarga(c.entro)}.` : d <= PAGADO ? 'Enero ya se pagó. Elige un día de febrero o después.' : '']]; };
      mostrarDialogo(caja(`${esc(c.n)} ya no trabaja aquí`, `<p>Se le paga hasta su último día.</p>${fecha('sale', '¿Cuál es su último día?', '')}${actos('Guardar salida')}`),
        () => { c.salio = $('#sale').value; F = 'fuera'; TIE = Q = ''; HECHO = `Salida de ${esc(c.n)} guardada.`; pintar(); $(`[data-g="${c.id}"]`).focus(); }, () => { marcas = true; return sinFaltas(mal()); });
      $('#sale').addEventListener('input', () => { if (marcas) mal().forEach(([id, t]) => senalar(id, t)); }); $('#sale').focus(); },
  };
  // Al cerrar sin guardar, el cursor vuelve al botón que abrió la ventana
  let abrio = '';
  const abrirDlg = (k) => { abrio = `[data-${k}]`; VENTANAS[k](); };
  const cerrarDlg = () => { $('#dlg').hidden = true; const b = $(abrio); if (b) b.focus(); };

  // ---------- Eventos ----------
  const pintar = (enfocar) => E ? pintarForm(enfocar) : pintarLista();
  document.addEventListener('click', (e) => {
    const f = e.target.closest('[data-g]'), b = e.target.closest('button');
    if (f) { SEL = f.dataset.g; HECHO = ''; pintar(); $(`[data-g="${SEL}"]`).focus(); return; }
    if (b && 'cerrar' in b.dataset) { cerrarDlg(); return; }
    if (!b || b.closest('#dlg')) return;
    const d = b.dataset; HECHO = '';
    if ('f' in d) { F = d.f; pintar(); $(`[data-f="${d.f}"]`).focus(); }
    else if ('limpiar' in d) { F = Q = TIE = ''; pintar(); $('#q').focus(); }
    else if ('reintentar' in d) { cfg.error = false; pintar(); }
    else if ('nuevo' in d) { abrir(''); pintar('#nom'); }
    else if ('editar' in d) { abrir(SEL); pintar(PUEDE('sueldos') ? (E.tipo ? '[name="tipo"]:checked' : '[name="tipo"]') : '#nom'); }
    else if ('salir' in d) { E = null; pintar(); ($(`[data-g="${SEL}"]`) || $('#q')).focus(); }
    else if ('guardar' in d) guardar();
    else if ('historial' in d) abrirDlg('historial');
    else if ('salida' in d) abrirDlg('salida');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#dlg').hidden) cerrarDlg();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-g]')) { e.preventDefault(); e.target.click(); }
  });
  const llenar = (id, v) => { const b = $(id); b.value = v; b.style.setProperty('--p', `${Math.min(100, v / b.max * 100)}%`); };
  document.addEventListener('input', (e) => {
    const t = e.target, v = t.value;
    if (t.closest('#dlg')) return;
    if (t.id === 'q') { Q = v; HECHO = ''; const p = t.selectionStart; pintar(); $('#q').focus(); $('#q').setSelectionRange(p, p); return; }
    if (t.id === 'tie') { TIE = v; pintar(); $('#tie').focus(); return; }
    if (!E) return;
    if (t.name === 'tipo') { E.tipo = v; pintar(`[name="tipo"][value="${v}"]`); return; }
    if (t.id === 'que') { E.que = v; E.ven = DE_QUE[v][2] * .4; pintar('#que'); return; }
    if (t.name === 'cuando') { E.cuando = v; pintarDesde(); $(v === OTRO ? '#fecha' : '[name="cuando"]:checked').focus(); if (MARCAS) marcar(); return; }
    if (t.id === 'b-ven') { E.ven = Number(v); llenar('#b-ven', E.ven); pintarProy(); return; }
    if (t.id === 'base') { E.base = v; llenar('#b-base', (aCentimos(v) || 0) / 100); }
    else if (t.id === 'b-base') { E.base = Number(v).toFixed(2); $('#base').value = E.base; llenar('#b-base', v); }
    else if (t.id === 'pct') { E.pct = v; llenar('#b-pct', pctDe(v)); }
    else if (t.id === 'b-pct') { E.pct = String(Number(v)); $('#pct').value = E.pct; llenar('#b-pct', v); }
    else if (t.id === 'nom') E.n = v; else if (t.id === 'doc') E.doc = v.trim(); else if (t.id === 'usuario') E.u = v; else if (t.id === 'fecha') E.fecha = v;
    else if (t.id === 'cargo') { E.cargo = v; if (v === 'Vendedor') { E.vende = true; $('#vende').checked = true; } if (v === 'Técnico' && !E.tipo) E.que = 'taller'; }
    else if (t.id === 'entro') { const i = cuandos().indexOf(E.cuando); E.entro = v; E.cuando = cuandos()[i]; pintarDesde(); }
    else if (t.id === 'todo') E.todo = t.checked; else if (t.id === 'vende') E.vende = t.checked;
    else if (t.name === 'tienda') E.t = Object.keys(SUCURSALES).find((k) => SUCURSALES[k] === v);
    if (/base|pct/.test(t.id)) { pintarProy(); pintarDesde(); }
    if (MARCAS) marcar();
  });
  if ('edita' in cfg) { SEL = cfg.edita; abrir(cfg.edita, cfg.pon); }
  pintar();
  if (cfg.dlg) abrirDlg(cfg.dlg);
  if (cfg.tocar) $(cfg.dlg ? '#dlg [data-ok]' : '[data-guardar]').click();
}
