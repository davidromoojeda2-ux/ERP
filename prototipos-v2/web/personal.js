// Colaboradores y tipo de sueldo (CU-15). Usa admin.js, catalogo-datos.js, base.js, taller.js, pos-dibujos.js y personal-datos.js.
{
  const NUEVA = { n: 'Bruno Salcedo', doc: '74620931', t: 'SIS', cargo: 'Vendedor', entro: '2027-02-22', todo: true, vende: true, u: '' };
  const VISTAS = {
    'colaboradores': { sel: 'dramos', titulo: 'Colaboradores' },
    'solo-comision': { sel: 'aquispe', titulo: 'Gana solo comisión' },
    'cambio-programado': { sel: 'lvargas', titulo: 'Cambia de sueldo el otro mes' },
    'sin-sueldo': { sel: 'rsalazar', titulo: 'Falta su sueldo' },
    'no-puede-vender': { f: 'vender', sel: 'mhuaman', titulo: 'No puede vender' },
    'ya-no-trabaja': { f: 'fuera', titulo: 'Ya no trabaja' },
    'gerente': { yo: 'rbenavides', sel: 'dramos', titulo: 'Solo mirar (gerente)' },
    'historial': { sel: 'dramos', dlg: 'historial', titulo: 'Sueldos anteriores' },
    'sin-resultados': { q: 'Nokia', titulo: 'Sin resultados' },
    'vacio': { vacio: true, titulo: 'Sin colaboradores' },
    'error': { error: true, titulo: 'No cargó' },
    'sueldo': { sueldo: 'dramos', titulo: 'Cambiar sueldo' },
    'sueldo-fijo': { sueldo: 'phuaman', pon: { base: '1650.00' }, titulo: 'Sueldo fijo' },
    'sueldo-comision': { sueldo: 'dramos', pon: { tipo: 'COMISION', com: 'alta', ej: 0 }, titulo: 'No llega al mínimo' },
    'sueldo-primero': { sueldo: 'rsalazar', titulo: 'Primer sueldo, vacío' },
    'sueldo-falta': { sueldo: 'rsalazar', pon: { tipo: 'MIXTO' }, tocar: true, titulo: 'Sueldo, faltan datos' },
    'sueldo-mes-pagado': { sueldo: 'dramos', pon: { base: '1300.00', cuando: 'Otro día', fecha: '2027-01-15' }, tocar: true, titulo: 'Fecha de un mes pagado' },
    'sueldo-guardado': { sueldo: 'dramos', pon: { base: '1300.00' }, tocar: true, titulo: 'Sueldo guardado' },
    'nuevo': { datos: {}, titulo: 'Colaborador nuevo' },
    'nuevo-falta': { datos: { vende: true }, tocar: true, titulo: 'Nuevo, faltan datos' },
    'nuevo-lleno': { datos: NUEVA, titulo: 'Nuevo, lleno' },
    'nuevo-sueldo': { datos: NUEVA, tocar: true, titulo: 'Nuevo: su sueldo' },
    'cambiar-datos': { datos: 'dramos', titulo: 'Cambiar datos' },
    'salida': { sel: 'dramos', dlg: 'salida', titulo: 'Deja de trabajar' },
    'salida-falta': { sel: 'dramos', dlg: 'salida', tocar: true, titulo: 'Deja de trabajar, falta la fecha' },
  };
  const cfg = abrirVista(VISTAS, 'colaboradores');
  if (cfg.vacio) COLABORADORES.length = 0;
  const YO = USUARIOS.find((x) => x.u === (cfg.yo || 'rmedina')), PUEDE = (a) => permsDe(YO).has(`personal.${a}`);
  DESTINOS.personal = 'web-personal.html';
  $('#riel').innerHTML = riel(YO, PERFIL[YO.asig[0][0]].n, 'personal');

  // D = datos que se llenan; G = sueldo que se elige
  let F = cfg.f || '', Q = cfg.q || '', SEL = cfg.sel || '', D = null, G = null, HECHO = '', MARCAS = false;
  const de = (id) => COLABORADORES.find((c) => c.id === id);
  const iso = (n) => new Date(n * 864e5).toISOString().slice(0, 10), menosUno = (f) => iso(dia(f) - 1), S = (c) => soles(c).replace(/ /g, '\u00a0');
  const cara = (n) => CARAS[n] ? `<span class="cara">${retrato(n)}</span>` : `<span class="cara cara--sin">${linea(ICONOS.persona)}</span>`;

  // ---------- Sueldos ----------
  const vigente = (c) => c.s.filter(([d]) => d <= EL_DIA).pop(), viene = (c) => c.s.find(([d]) => d > EL_DIA);
  const parte = (k) => `${COMI[k].p} % de ${COMI[k].de === 'ventas' ? 'sus ventas' : 'la mano de obra'}`;
  const cuanto = ([, tipo, base, com]) => tipo === 'FIJO' ? S(base) : tipo === 'COMISION' ? `${COMI[com].p} %` : `${S(base)} y ${COMI[com].p} %`;
  const falta = (c) => c.salio || !c.vende ? '' : !c.u ? 'Falta su usuario' : c.falta ? `Falta ${c.falta}` : '';
  const FILTROS = [['sueldo', 'Falta el sueldo', (c) => !c.salio && !c.s.length], ['vender', 'No pueden vender', (c) => !!falta(c)], ['fuera', 'Ya no trabajan', (c) => !!c.salio]];

  // ---------- Lista y ficha ----------
  const visibles = () => { const q = limpio(Q); return COLABORADORES.filter((c) => (F ? FILTROS.find(([k]) => k === F)[2](c) : q || !c.salio) && (!q || [c.n, c.doc, c.cargo, SUCURSALES[c.t]].some((x) => limpio(x).includes(q)))); };
  const fila = (c) => { const s = vigente(c) || viene(c), f = falta(c);
    return `<div class="table__row fila${c.id === SEL ? ' table__row--sel' : ''}" data-g="${c.id}" role="button" tabindex="0" aria-pressed="${c.id === SEL}">${cara(c.n)}<div><div class="cell-main">${esc(c.n)}</div><div class="cell-sub">${c.cargo}</div></div><div class="cell">${SUCURSALES[c.t]}</div>
      ${s ? `<div class="pago">${dibujoTipo(s[1])}<div><div class="cell">${cuanto(s)}</div><div class="cell-sub">${TIPOS[s[1]][0]}</div></div></div>` : '<div><span class="estado estado--ate">Falta el sueldo</span></div>'}
      ${c.salio ? `<div><div class="cell">Salió</div><div class="cell-sub">${fechaLarga(c.salio)}</div></div>` : f ? `<div><div class="cell">No puede vender</div><div class="cell-sub">${f}</div></div>` : '<span></span>'}</div>`; };
  function ficha(c) {
    const s = vigente(c), v = viene(c), f = falta(c), puede = PUEDE('editar') && !c.salio;
    const btn = (t, d, k = 'sec') => `<button class="btn btn--${k}" type="button" data-${d}>${t}</button>`;
    return `${cara(c.n)}<h2>${esc(c.n)}</h2><small>${c.cargo}, ${SUCURSALES[c.t]}</small>
      ${s ? `<button class="gana" type="button" data-historial aria-label="${TIPOS[s[1]][0]}, ${cuanto(s)}. Ver sueldos anteriores">${dibujoTipo(s[1])}<span>${s[1] === 'COMISION' ? '' : `<b>${S(s[2])}</b>`}${s[3] ? (s[1] === 'COMISION' ? `<b>${COMI[s[3]].p} %</b>de ${COMI[s[3]].de === 'ventas' ? 'sus ventas' : 'la mano de obra'}` : `y ${parte(s[3])}`) : 'cada mes'}<small>${c.salio ? `Hasta el ${fechaLarga(c.salio)}` : `Desde el ${fechaLarga(s[0])}`}</small></span></button>` : ''}
      ${v ? `<p class="nota" role="note">Desde el ${fechaLarga(v[0])}: ${TIPOS[v[1]][0].toLowerCase()}, ${cuanto(v)}.</p>` : ''}
      <dl class="datos">${dato('personal', 'DNI', c.doc)}${dato('fecha', 'Entró', fechaLarga(c.entro))}${c.salio ? dato('fecha', 'Salió', fechaLarga(c.salio)) : dato('hora', 'Trabaja', c.todo ? 'Tiempo completo' : 'Medio tiempo')}${c.salio ? '' : dato('usuarios', 'Usuario', c.u || 'No tiene')}${c.vende && !c.salio ? dato('vender', 'Vende', f ? 'Todavía no' : 'Sí', f && (c.u ? `${f}: lo crea en su cuenta` : `${f}: lo crea el administrador`)) : ''}</dl>
      <div class="side__acts">${puede ? btn(s || v ? 'Cambiar sueldo' : 'Poner sueldo', 'sueldo', 'pri') + `<div class="acts2">${btn('Cambiar datos', 'editar')}${btn('Ya no trabaja', 'salida')}</div>` : s ? btn('Ver sueldos anteriores', 'historial') : ''}</div>`;
  }
  function pintarLista() {
    const xs = visibles();
    if (!xs.some((c) => c.id === SEL)) SEL = xs.length ? xs[0].id : '';
    const nuevo = (k) => PUEDE('crear') ? `<button class="btn btn--${k}" type="button" data-nuevo>Nuevo colaborador</button>` : '';
    $('#main').innerHTML = `<header class="head"><h1>Colaboradores</h1><label class="search">${linea(ICONOS.buscar)}<span class="sr">Buscar</span><input id="q" type="search" placeholder="Nombre, DNI, cargo o tienda" autocomplete="off" value="${esc(Q)}"></label>${COLABORADORES.length ? nuevo('papel') : ''}</header>
      ${cfg.error ? `<section class="panel">${vacio('sinRed', 'No pudimos cargar los colaboradores', 'Revisa la conexión y vuelve a intentar.', '<button class="btn btn--pri" type="button" data-reintentar>Volver a intentar</button>')}</section>` : `<div class="body"><div class="izq">
        ${HECHO ? `<p class="hecho" role="status">${linea(ICONOS.listo)}${HECHO}</p>` : COLABORADORES.length ? `<div class="filtros-c" role="group" aria-label="Ver solo">${FILTROS.map(([k, n, si]) => `<button class="filtro" type="button" data-f="${k}" aria-pressed="${k === F}"><b>${COLABORADORES.filter(si).length}</b>${n}</button>`).join('')}</div>` : ''}
        <section class="table t-personal" aria-label="Colaboradores">${xs.length ? `<div class="table__row table__row--head"><span>Colaborador</span><span>Tienda</span><span>Sueldo</span><span></span></div>${xs.map(fila).join('')}` : COLABORADORES.length ? vacio('buscar', 'No encontramos a esa persona', 'Prueba con su nombre o su DNI.', '<button class="btn btn--sec" type="button" data-limpiar>Ver a todos</button>') : vacio('personal', 'Todavía no hay colaboradores', 'Agrega al primero y ponle su sueldo.', nuevo('pri'))}</section></div>
        ${SEL ? `<aside class="side" aria-label="Colaborador">${ficha(de(SEL))}</aside>` : ''}</div>`}`;
  }

  // ---------- Datos del colaborador ----------
  const texto = (id, t, v, extra = '') => `<label class="campo"><span class="campo__label">${t}</span><input type="text" autocomplete="off" id="${id}" data-campo="${id}" aria-describedby="falta-${id}" value="${esc(v)}" ${extra}>${aviso(id)}</label>`;
  const fecha = (id, t, v, extra = '') => `<label class="campo"><span class="campo__label">${t}</span><input type="date" id="${id}" data-campo="${id}" aria-describedby="falta-${id}" value="${v}" ${extra}>${aviso(id)}</label>`;
  const elige = (id, t, xs, v, nada) => `<label class="campo"><span class="campo__label">${t}</span><span class="sel"><select id="${id}" data-campo="${id}" aria-describedby="falta-${id}"><option value="">${nada}</option>${xs.map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${n}</option>`).join('')}</select></span>${aviso(id)}</label>`;
  const libres = () => USUARIOS.filter((x) => x.u !== YO.u && !COLABORADORES.some((c) => c.u === x.u && c.id !== D.id)).map((x) => [x.u, `${x.n} (${x.u})`]);
  function pintarDatos(enfocar) {
    $('#main').innerHTML = `<header class="head">${bola('atras', 'Volver a colaboradores', 'data-salir')}<h1 tabindex="-1">${D.id ? `Datos de ${esc(de(D.id).n)}` : 'Nuevo colaborador'}</h1></header>
      <div class="body"><section class="det" aria-label="Datos"><div class="dos">
        ${texto('nom', 'Nombre y apellido', D.n, 'maxlength="80"')}${texto('doc', 'DNI', D.doc, 'inputmode="numeric" maxlength="8"')}
        ${grupo('tienda', '¿En qué tienda?', Object.values(SUCURSALES), SUCURSALES[D.t])}${elige('cargo', 'Cargo', CARGOS.map((x) => [x, x]), D.cargo, 'Elige uno')}
        ${fecha('entro', '¿Qué día entró?', D.entro)}${elige('usuario', 'Usuario del sistema (opcional)', libres(), D.u, 'Todavía no tiene')}
        ${tog('Trabaja tiempo completo', D.todo, 'id="todo"')}${tog('Va a vender', D.vende, 'id="vende"', 'Necesita usuario, PIN y fotocheck')}</div></section>
      <aside class="side" aria-label="Resumen">${cara(D.n)}<h2 id="r-n"></h2><small id="r-c"></small><div class="side__acts"><p class="nota" id="r-nota" role="status"></p><button class="btn btn--pri" type="button" data-guardar>${D.id ? 'Guardar cambios' : 'Seguir con su sueldo'}</button></div></aside></div>`;
    resumen(); if (MARCAS) marcar(); if (enfocar) $('#nom').focus();
  }
  function resumen() {
    $('#r-n').textContent = D.n || 'Sin nombre'; $('#r-c').textContent = [D.cargo, SUCURSALES[D.t]].filter(Boolean).join(', ');
    const n = $('#r-nota'); n.hidden = !(D.vende && !D.u); n.textContent = 'Podrá vender cuando el administrador cree su usuario.';
  }
  const faltanDatos = () => { const otro = COLABORADORES.find((c) => c.doc === D.doc && c.id !== D.id);
    return [['nom', D.n.trim().includes(' ') ? '' : D.n.trim() ? 'Escribe también el apellido.' : 'Escribe el nombre y el apellido.'], ['doc', !/^\d{8}$/.test(D.doc) ? 'Escribe los 8 números.' : otro ? `Ese DNI es de ${otro.n}.` : ''], ['tienda', D.t ? '' : 'Elige la tienda.'], ['cargo', D.cargo ? '' : 'Elige el cargo.'], ['entro', !D.entro ? 'Elige la fecha.' : D.id && de(D.id).s.length && D.entro > de(D.id).s[0][0] ? `Ya tenía sueldo el ${fechaLarga(de(D.id).s[0][0])}.` : '']]; };

  // ---------- Sueldo ----------
  const OTRO = 'Otro día', manana = '2027-03-01', LIBRE = iso(dia(PAGADO) + 1);      // LIBRE = primer día sin pagar
  const inicio = (c) => c.entro > PAGADO ? c.entro : LIBRE;
  const cuandos = (c) => c.s.length ? [`Desde el ${fechaLarga(manana)}`, 'Desde hoy', OTRO] : [c.entro > PAGADO ? `Desde que entró, ${fechaLarga(c.entro)}` : `Desde el ${fechaLarga(LIBRE)}`, OTRO];
  const desde = () => { const i = cuandos(G.c).indexOf(G.cuando); return G.cuando === OTRO ? G.fecha : !G.c.s.length ? inicio(G.c) : i === 0 ? manana : EL_DIA; };
  const conBase = () => G.tipo === 'FIJO' || G.tipo === 'MIXTO', conCom = () => G.tipo === 'COMISION' || G.tipo === 'MIXTO';
  function abrirSueldo(c, pon = {}) {
    const s = viene(c) || vigente(c) || ['', '', 0, ''];
    G = { c, tipo: s[1], base: s[2] ? (s[2] / 100).toFixed(2) : '', com: s[3], cuando: cuandos(c)[0], fecha: '', ej: 1, ...pon }; MARCAS = false;
  }
  const nombreCom = (k) => `${COMI[k].p} % de ${COMI[k].de === 'ventas' ? 'sus ventas' : 'la mano de obra'}`;
  function pintarSueldo(enfocar) {
    const c = G.c;
    $('#main').innerHTML = `<header class="head">${bola('atras', 'Volver a colaboradores', 'data-salir')}<h1 tabindex="-1">Sueldo de ${esc(c.n)}</h1></header>
      <div class="body"><section class="det" aria-label="Sueldo"><div class="campo"><span class="campo__label" id="t-tipo">¿Cómo gana?</span><div class="tipos" role="radiogroup" aria-labelledby="t-tipo" aria-describedby="falta-tipo" data-campo="tipo">${Object.entries(TIPOS).map(([k, [n, d]]) => `<label><input type="radio" name="tipo" value="${k}"${k === G.tipo ? ' checked' : ''}>${dibujoTipo(k)}${n}<small>${d}</small></label>`).join('')}</div>${aviso('tipo')}</div>
        ${G.tipo ? `<div class="dos">${conBase() ? `<label class="campo"><span class="campo__label">Sueldo de cada mes</span><span class="plata"><i aria-hidden="true">S/</i><input type="text" inputmode="decimal" maxlength="10" autocomplete="off" id="base" data-campo="base" aria-describedby="falta-base" value="${esc(G.base)}"></span>${aviso('base')}</label>` : ''}${conCom() ? grupo('com', 'Comisión', COMISIONES.map((x) => nombreCom(x.id)), G.com && nombreCom(G.com)) : ''}</div>
        <div class="campo">${grupo('cuando', '¿Desde cuándo?', cuandos(c), G.cuando)}${G.cuando === OTRO ? `<div class="otro">${fecha('fecha', 'Fecha', G.fecha)}</div>` : ''}</div>` : ''}</section>
      <aside class="side ejemplo" aria-label="Cuánto ganaría"><div id="ej"></div></aside></div>`;
    pintarEjemplo(); if (MARCAS) marcar(); if (enfocar) { const x = $(enfocar === true ? 'h1' : enfocar); if (x) x.focus({ focusVisible: false }); }
  }
  // Lo que ganaría en un mes completo con las ventas de ejemplo
  function pintarEjemplo() {
    const b = conBase() ? aCentimos(G.base) || 0 : 0, k = conCom() && G.com ? COMI[G.com] : null, v = k ? k.ej[G.ej] : 0, com = k ? Math.round(v * k.p) : 0, gana = b + com;
    const listo = G.tipo && (!conBase() || b) && (!conCom() || k), pone = listo && G.c.todo && gana < MINIMO ? MINIMO - gana : 0, total = gana + pone;
    const partes = [['Sueldo', b, 'placa-verde'], [k ? `${k.p} % de ${S(v * 100)}` : 'Comisión', com, 'placa-violeta'], ['Completa la tienda', pone, 'contorno']].filter(([, m]) => m);
    const s = vigente(G.c), d = desde();
    const nota = s && listo && [G.tipo, b * 1, conCom() ? G.com : ''].every((x, i) => x === s[i + 1]) ? 'Es el sueldo que ya tiene.' : s && d > EL_DIA ? `Hasta el ${fechaLarga(menosUno(d))} sigue con ${cuanto(s)}.` : '';
    $('#ej').outerHTML = `<div id="ej" style="display:contents"><h2>Así ganaría en un mes</h2>${listo ? `${k ? `<div class="campo"><span class="campo__label" id="t-ej">${k.de === 'ventas' ? 'Si vende, sin IGV' : 'Si cobra de mano de obra, sin IGV'}</span><div class="chips" role="radiogroup" aria-labelledby="t-ej">${k.ej.map((x, i) => `<label><input type="radio" name="ej" value="${i}"${i === G.ej ? ' checked' : ''}>S/\u00a0${monto(x).replace(/ /g, '\u00a0')}</label>`).join('')}</div></div>` : ''}
      <p class="total" aria-live="polite">Ganaría<b data-total>${S(total)}</b></p><div class="barra" aria-hidden="true">${partes.map(([, m, col]) => `<i style="--c:var(--${col});flex-basis:${m / total * 100}%;flex-shrink:1"></i>`).join('')}</div>
      <dl class="leyenda">${partes.map(([n, m, col]) => `<div style="--c:var(--${col})"><dt>${n}</dt><dd>${S(m)}</dd></div>`).join('')}</dl>${pone ? `<p class="nota" role="note">El mínimo por tiempo completo es ${S(MINIMO)}. La tienda pone lo que falta.</p>` : ''}` : `<p style="color:var(--tinta-suave)">${G.tipo ? 'Completa los datos para ver cuánto ganaría.' : 'Elige cómo gana para ver un ejemplo.'}</p>`}
      <div class="side__acts">${nota ? `<p class="nota" role="note">${nota}</p>` : ''}<button class="btn btn--pri" type="button" data-guardar>Guardar sueldo</button>${G.nuevo ? '<button class="btn btn--sec" type="button" data-despues>Ponerlo después</button>' : ''}</div></div>`;
  }
  function faltanSueldo() {
    if (!G.tipo) return [['tipo', 'Elige cómo gana.']];
    const c = G.c, d = desde(), s = vigente(c);
    return [['tipo', ''], ['base', conBase() && !aCentimos(G.base) ? 'Escribe el sueldo, por ejemplo 1200.00.' : ''], ['com', conCom() && !G.com ? 'Elige la comisión.' : ''],
      ['fecha', G.cuando !== OTRO ? '' : !d ? 'Elige la fecha.' : d < c.entro ? `Entró el ${fechaLarga(c.entro)}.` : d <= PAGADO ? `Enero ya se pagó. Elige desde el ${fechaLarga(LIBRE)}.` : s && d <= s[0] ? `Su sueldo de ahora empezó el ${fechaLarga(s[0])}.` : '']];
  }
  const marcar = () => (G ? faltanSueldo() : faltanDatos()).forEach(([id, t]) => senalar(id, t));

  // ---------- Guardar ----------
  const volver = (id, dice) => { HECHO = dice; D = G = null; F = Q = ''; SEL = id; pintar(); const f = $(`[data-g="${id}"]`); if (f) f.focus(); };
  function guardar() {
    MARCAS = true;
    const xs = (G ? faltanSueldo() : faltanDatos()).filter(([id]) => $(`#falta-${id}`));
    if (!sinFaltas(xs)) return;
    if (G) { const c = G.c, d = desde(), v = vigente(c), nuevo = [d, G.tipo, conBase() ? aCentimos(G.base) : 0, conCom() ? G.com : '', YO.n];
      if (v && [1, 2, 3].every((i) => v[i] === nuevo[i])) {      // volver al sueldo de ahora quita el cambio programado
        const habia = viene(c); c.s = c.s.filter(([x]) => x <= EL_DIA);
        volver(c.id, habia ? `Quitamos el cambio. ${esc(c.n)} sigue con su sueldo de ahora.` : `${esc(c.n)} sigue con el mismo sueldo.`); return; }
      if (!COLABORADORES.includes(c)) COLABORADORES.unshift(c);
      c.s = [...c.s.filter(([x]) => x < d && x <= EL_DIA), nuevo];
      volver(c.id, `Sueldo de ${esc(c.n)} guardado.`); return; }
    const x = { n: D.n.trim(), doc: D.doc, t: D.t, cargo: D.cargo, entro: D.entro, todo: D.todo, vende: D.vende, u: D.u };
    if (D.id) { Object.assign(de(D.id), x); volver(D.id, 'Cambios guardados.'); return; }
    D = null; abrirSueldo({ id: `c${COLABORADORES.length}`, falta: x.u ? 'el PIN' : '', s: [], ...x }, { nuevo: true }); pintar(true);
  }

  // ---------- Ventanas ----------
  const VENTANAS = {
    historial: () => { const c = de(SEL), xs = [...c.s].reverse();
      mostrarDialogo(caja(`Sueldos de ${esc(c.n)}`, `<ul class="pasado">${xs.map((s, i) => `<li>${dibujoTipo(s[1])}<span><b>${cuanto(s)}</b>${TIPOS[s[1]][0]}, ${i === 0 && !c.salio ? `desde el ${fechaLarga(s[0])}` : `del ${fechaLarga(s[0])} al ${fechaLarga(i ? menosUno(xs[i - 1][0]) : c.salio)}`}<br><small>Lo puso ${s[4]}</small></span></li>`).join('')}</ul><div class="dialog__acts"><button class="btn btn--sec" type="button" data-cerrar>Cerrar</button></div>`));
      $('#dlg [data-cerrar]').focus(); },
    salida: () => { const c = de(SEL); let marcas = false;
      const faltan = () => { const d = $('#sale').value; return [['sale', !d ? 'Elige la fecha.' : d < c.entro ? `Entró el ${fechaLarga(c.entro)}.` : d <= PAGADO ? 'Enero ya se pagó. Elige un día de febrero o después.' : '']]; };
      mostrarDialogo(caja(`${esc(c.n)} ya no trabaja aquí`, `<p>Se le paga hasta su último día. Sus ventas y sueldos anteriores se conservan.</p>${fecha('sale', '¿Cuál es su último día?', '')}${c.u ? '<p class="nota">Pide al administrador que le quite el usuario.</p>' : ''}${actos('Guardar salida')}`),
        () => { c.salio = $('#sale').value; F = 'fuera'; HECHO = `Salida de ${esc(c.n)} guardada.`; pintar(); $(`[data-g="${c.id}"]`).focus(); }, () => { marcas = true; return sinFaltas(faltan()); });
      $('#sale').addEventListener('input', () => { if (marcas) faltan().forEach(([id, t]) => senalar(id, t)); }); $('#sale').focus(); },
  };
  // Al cerrar sin guardar, el cursor vuelve al botón que abrió la ventana
  let abrio = '';
  const abrirDlg = (k) => { abrio = `[data-${k}]`; VENTANAS[k](); };
  const cerrarDlg = () => { $('#dlg').hidden = true; const b = $(abrio); if (b) b.focus(); };

  const pintar = (enfocar) => G ? pintarSueldo(enfocar) : D ? pintarDatos(enfocar) : pintarLista();
  const abrirDatos = (c) => { D = { id: '', n: '', doc: '', t: '', cargo: '', entro: '', todo: true, vende: false, u: '', ...c }; MARCAS = false; };
  document.addEventListener('click', (e) => {
    const f = e.target.closest('[data-g]'), b = e.target.closest('button');
    if (f) { SEL = f.dataset.g; HECHO = ''; pintar(); $(`[data-g="${SEL}"]`).focus(); return; }
    if (b && 'cerrar' in b.dataset) { cerrarDlg(); return; }
    if (!b || b.closest('#dlg')) return;
    const d = b.dataset; HECHO = '';
    if (d.f) { F = F === d.f ? '' : d.f; pintar(); $(`[data-f="${d.f}"]`).focus(); }
    else if ('limpiar' in d) { F = Q = ''; pintar(); $('#q').focus(); }
    else if ('reintentar' in d) { cfg.error = false; pintar(); }
    else if ('nuevo' in d) { abrirDatos(); pintar(true); }
    else if ('editar' in d) { abrirDatos(de(SEL)); pintar(true); }
    else if ('sueldo' in d) { abrirSueldo(de(SEL)); pintar(true); }
    else if ('salir' in d) { D = G = null; pintar(); ($(`[data-g="${SEL}"]`) || $('#q')).focus(); }
    else if ('guardar' in d) guardar();
    else if ('despues' in d) { COLABORADORES.unshift(G.c); volver(G.c.id, `${esc(G.c.n)} ya está en la lista. Falta su sueldo.`); }
    else if ('historial' in d) abrirDlg('historial');
    else if ('salida' in d) abrirDlg('salida');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#dlg').hidden) cerrarDlg();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-g]')) { e.preventDefault(); e.target.click(); }
  });
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.closest('#dlg')) return;
    if (t.id === 'q') { Q = t.value; const p = t.selectionStart; pintar(); $('#q').focus(); $('#q').setSelectionRange(p, p); return; }
    if (G) {
      if (t.name === 'tipo') { G.tipo = t.value; pintar(`[name="tipo"][value="${t.value}"]`); return; }
      if (t.name === 'cuando') { G.cuando = t.value; pintar(t.value === OTRO ? '#fecha' : '[name="cuando"]:checked'); return; }
      if (t.name === 'ej') { G.ej = Number(t.value); pintarEjemplo(); $('[name="ej"]:checked').focus(); return; }
      if (t.name === 'com') G.com = COMISIONES.find((x) => nombreCom(x.id) === t.value).id;
      else if (t.id === 'base') G.base = t.value;
      else if (t.id === 'fecha') G.fecha = t.value;
      pintarEjemplo();
    } else if (D) {
      if (t.id === 'nom') D.n = t.value; else if (t.id === 'doc') D.doc = t.value.trim(); else if (t.id === 'cargo') { D.cargo = t.value; if (t.value === 'Vendedor') { D.vende = true; $('#vende').checked = true; } }
      else if (t.id === 'entro') D.entro = t.value; else if (t.id === 'usuario') D.u = t.value; else if (t.id === 'todo') D.todo = t.checked; else if (t.id === 'vende') D.vende = t.checked;
      else if (t.name === 'tienda') D.t = Object.keys(SUCURSALES).find((k) => SUCURSALES[k] === t.value);
      resumen();
    }
    if (MARCAS) marcar();
  });
  if (cfg.sueldo) { SEL = cfg.sueldo; abrirSueldo(de(cfg.sueldo), cfg.pon); }
  if (cfg.datos) { SEL = typeof cfg.datos === 'string' ? cfg.datos : ''; abrirDatos(SEL ? de(SEL) : cfg.datos); }
  pintar();
  if (cfg.dlg) abrirDlg(cfg.dlg);
  if (cfg.tocar) $(cfg.dlg ? '#dlg [data-ok]' : '[data-guardar]').click();
}
