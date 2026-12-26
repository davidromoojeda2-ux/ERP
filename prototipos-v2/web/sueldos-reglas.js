// Reglas de asistencia (RF-REM-15 a 17, diseno.md §5.1). Usa lo mismo que sueldos.js: el ejemplo se calcula con las fórmulas de sueldos-datos.js.
{
  const VISTAS = {
    'reglas': { titulo: 'Mes de 30 días' },
    'dias-del-mes': { pon: { dias: 'mes' }, titulo: 'Los días de cada mes' },
    'febrero': { pon: { dias: 'mes' }, mes: '2027-02', titulo: 'Los días de cada mes, en febrero' },
    'mas-tolerancia': { pon: { tolera: '10', descanso: 6 }, titulo: 'Cambiando otras reglas' },
    'quincena': { pon: { quin: true }, titulo: 'Pagar quincena' },
    'quincena-falta': { pon: { quin: true, pct: '' }, tocar: true, titulo: 'Quincena, falta cuánto' },
    'quincena-guardada': { pon: { quin: true }, tocar: true, listo: true, titulo: 'Quincena encendida' },
    'falta': { pon: { tolera: '', extra: '', h2: '10', cuota: '80' }, tocar: true, titulo: 'Faltan datos' },
    'guardar': { pon: { dias: 'mes' }, tocar: true, titulo: 'Guardar, desde qué mes' },
    'guardado': { pon: { dias: 'mes' }, tocar: true, listo: true, titulo: 'Reglas guardadas' },
    'julio-enviado': { pon: { dias: 'mes' }, tocar: true, enviado: true, titulo: 'Guardar con julio ya enviado' },
    'sin-cambios': { tocar: true, titulo: 'Guardar sin cambiar nada' },
    'solo-mirar': { yo: 'rmedina', titulo: 'Recursos humanos, solo mira' },
    'error': { error: true, titulo: 'No cargó' },
  };
  const cfg = abrirVista(VISTAS, 'reglas'), YO = USUARIOS.find((x) => x.u === (cfg.yo || 'eparedes')), EDITA = permsDe(YO).has('personal.asistencia');
  DESTINOS.personal = 'web-personal.html'; DESTINOS.reportes = 'web-reportes.html'; DESTINOS.finanzas = 'web-finanzas.html';
  $('#riel').innerHTML = riel(YO, PERFIL[YO.asig[0][0]].n, 'personal');
  // El ejemplo del diseño: S/ 1 500, 40 minutos tarde, 1 falta y 3 horas extra en tres días
  const EJ = { fijo: 150000, tarde: [12, 20, 8], faltas: 1, extra: [60, 60, 60] };
  const MESES_EJ = [['2027-07', 'Julio, 31 días'], ['2027-02', 'Febrero, 28 días'], ['2027-09', 'Setiembre, 30 días']];
  let ULTIMA = REGLAS_ASI[REGLAS_ASI.length - 1], HECHO = '', ROJO = false, MES_EJ = cfg.mes || '2027-07', VOLVER = null;
  const lee = (r) => ({ dias: r.dias, tolera: String(r.tolera), extra: String(r.extra), h2: String(r.h2), hmas: String(r.hmas), descanso: r.descanso, cuota: String(r.cuota), quin: r.quincena > 0, pct: String(r.quincena || 40) });
  let E = { ...lee(ULTIMA), ...(cfg.pon || {}) };
  const ent = (t) => /^\s*\d{1,3}\s*$/.test(t) ? Number(t) : null, mira = (k, a, b) => ent(E[k]) === null || ent(E[k]) < a || ent(E[k]) > b;
  // Menos del 25 % y del 35 % no se puede: es el mínimo que pide la norma
  const mal = () => [['tolera', mira('tolera', 0, 60) ? 'Escribe de 0 a 60 minutos.' : ''], ['extra', mira('extra', 1, 120) ? 'Escribe de 1 a 120 minutos.' : ''], ['h2', mira('h2', 25, 200) ? 'Tiene que ser 25 % o más.' : ''], ['hmas', mira('hmas', 35, 200) ? 'Tiene que ser 35 % o más.' : ''], ['cuota', mira('cuota', 1, 50) ? 'Escribe de 1 a 50 %.' : ''], ...(E.quin ? [['pct', mira('pct', 1, 50) ? 'Escribe de 1 a 50 %.' : '']] : [])];
  const escrita = () => ({ dias: E.dias, tolera: ent(E.tolera), extra: ent(E.extra), h2: ent(E.h2), hmas: ent(E.hmas), descanso: Number(E.descanso), cuota: ent(E.cuota), quincena: E.quin ? ent(E.pct) : 0 });
  const PARTE = { 30: '1/30 del día', 6: '1/6 del día' };
  function cambios(a, b) {
    const xs = [], dif = (k, t) => { if (a[k] !== b[k]) xs.push(t); };
    dif('dias', `El sueldo se divide ${b.dias === 30 ? 'siempre entre 30' : 'entre los días de cada mes'}`); dif('tolera', `Tolerancia de ${b.tolera} minutos`); dif('extra', `Horas extra desde ${b.extra} minutos`); dif('h2', `Las 2 primeras horas extra, ${b.h2} % más`); dif('hmas', `Las demás horas extra, ${b.hmas} % más`);
    dif('descanso', `Por cada falta pierde ${PARTE[b.descanso]} de su descanso`); dif('cuota', `Cuotas de adelantos, hasta ${b.cuota} %`); dif('quincena', b.quincena ? `Quincena el ${DIA_QUINCENA}, ${b.quincena} % del sueldo fijo` : 'Ya no se paga quincena'); return xs;
  }
  // ---------- El ejemplo: las dos formas de dividir, una al lado de la otra ----------
  function ejemplo(R, D) {
    const min = EJ.tarde.filter((m) => m > R.tolera).reduce((s, m) => s + m, 0), t = -VALE.tarde(EJ.fijo, D, min), f = -VALE.falta(EJ.fijo, D, EJ.faltas) - VALE.descanso(EJ.fijo, D, EJ.faltas, R), x = VALE.extra(EJ.fijo, D, EJ.extra.filter((m) => m >= R.extra), R);
    return { t, f, x, queda: EJ.fijo + t + f + x };
  }
  function prueba() {
    const c = $('#prueba'), malo = mal().some(([, t]) => t); if (malo) { c.innerHTML = '<p>Completa lo que falta para ver el ejemplo.</p>'; return; }
    const R = escrita(), A = ejemplo(R, 30), B = ejemplo(R, diasDe(MES_EJ)), on = (k) => k === E.dias ? ' class="su-on"' : '', dif = B.queda - A.queda;
    const fila = (n, a, b) => `<tr><th scope="row">${n}</th><td${on(30)}>${S(a)}</td><td${on('mes')}>${S(b)}</td></tr>`;
    c.innerHTML = `<table><thead><tr><td></td><th scope="col"${on(30)}>Entre 30</th><th scope="col"${on('mes')}>Entre ${diasDe(MES_EJ)}</th></tr></thead><tbody>${fila('Sueldo fijo', EJ.fijo, EJ.fijo)}${fila('40 minutos tarde', A.t, B.t)}${fila('1 falta', A.f, B.f)}${fila('3 horas extra', A.x, B.x)}</tbody><tfoot>${fila('Gana', A.queda, B.queda)}</tfoot></table>
      <p role="status">${dif ? `En ${NOMBRE_LARGO[MES_EJ]} ganaría <b>${S(Math.abs(dif))} ${dif > 0 ? 'más' : 'menos'}</b> si se divide entre ${diasDe(MES_EJ)}.` : 'En este mes da igual: tiene 30 días.'}</p>`;
  }
  const NOMBRE_LARGO = { '2027-07': 'julio', '2027-02': 'febrero', '2027-09': 'setiembre' };
  const caj = (k, unidad, dice) => EDITA ? `<span class="cr-caj su-caj"><input type="text" inputmode="numeric" maxlength="3" autocomplete="off" id="r-${k}" data-campo="${k}" data-r="${k}" aria-label="${dice}" aria-describedby="falta-${k}" value="${esc(E[k])}"><i aria-hidden="true">${unidad}</i></span>` : `<b>${E[k]} ${unidad}</b>`;
  const regla = (dibujo, n, sub, control, id) => `<li><span class="ico su-ico-${dibujo}">${linea(ICONOS[dibujo])}</span><span><b>${n}</b><small>${sub}</small></span>${control}${id ? aviso(id) : ''}</li>`;
  function pintar(enfocar) {
    const carta = (v, dibujo, n, sub) => `<label class="su-carta"><input type="radio" name="dias" value="${v}"${E.dias === v ? ' checked' : ''}${EDITA ? '' : ' disabled'}><span class="su-hojas" aria-hidden="true">${dibujo}</span><b>${n}</b><small>${sub}</small></label>`;
    ICONOS.reloj = '<circle cx="24" cy="24" r="18"/><path d="M24 13V24L32 29"/>'; ICONOS.luna = '<path d="M38 29A16 16 0 1 1 20 9A13 13 0 0 0 38 29Z"/>'; ICONOS.masHoras = '<circle cx="21" cy="26" r="15"/><path d="M21 17V26L27 30M36 6V16M31 11H41"/>';
    $('#main').innerHTML = `<header class="head"><h1 tabindex="-1">Sueldos</h1><nav class="segmentos" aria-label="Personal"><a href="web-personal.html">Colaboradores</a><a href="web-comisiones.html">Comisiones</a><a href="web-comisiones.html?vista=reglas" aria-current="page">Reglas</a><a href="web-sueldos.html">Sueldos</a><a href="web-adelantos.html">Adelantos</a></nav><div class="head__acts">${EDITA && !cfg.error ? '<button class="btn btn--pri" type="button" data-guardar>Guardar reglas</button>' : ''}</div></header>
      ${cfg.error ? `<section class="panel">${vacio('sinRed', 'No pudimos cargar las reglas', 'Revisa la conexión y vuelve a intentar.', '<button class="btn btn--pri" type="button" data-reintentar>Volver a intentar</button>')}</section>` : `${HECHO ? `<p class="hecho su-hecho" role="status">${linea(ICONOS.listo)}<span>${HECHO}</span>${VOLVER ? '<button class="btn btn--sec" type="button" data-deshacer>Deshacer</button>' : ''}</p>` : ''}
      <div class="body su-reglas"><section class="det" aria-label="Cómo se divide el sueldo"><nav class="segmentos cr-cual" aria-label="Qué reglas"><a href="web-comisiones.html?vista=reglas">Comisiones</a><a href="web-sueldos-reglas.html" aria-current="page">Asistencia</a></nav>
        <h2 id="t-dias">¿Entre cuántos días se divide el sueldo?</h2><div class="su-cartas" role="radiogroup" aria-labelledby="t-dias">${carta(30, '<i>30</i>', 'Siempre 30', 'Un día vale igual todo el año')}${carta('mes', '<i>28</i><i>30</i><i>31</i>', 'Los días de cada mes', 'En febrero, un día vale más')}</div>
        <div class="su-ejemplo"><div class="su-ejemplo__q"><h3>Con un sueldo de ${enteros(EJ.fijo / 100)}</h3><span class="sel"><select id="ej" aria-label="Mes del ejemplo">${MESES_EJ.map(([k, n]) => `<option value="${k}"${k === MES_EJ ? ' selected' : ''}>${n}</option>`).join('')}</select></span></div><div id="prueba"></div></div></section>
      <section class="det" aria-label="Las demás reglas"><h2>Qué se cuenta</h2><ul class="su-regs">
        ${regla('reloj', 'Tolerancia al llegar', 'Si se pasa, cuenta desde su hora', caj('tolera', 'min', 'Minutos de tolerancia'), 'tolera')}
        ${regla('luna', 'Por cada falta', 'También pierde de su descanso', EDITA ? `<span class="sel"><select id="r-descanso" data-r="descanso" aria-label="Cuánto pierde de su descanso">${[30, 6].map((k) => `<option value="${k}"${Number(E.descanso) === k ? ' selected' : ''}>${PARTE[k]}</option>`).join('')}</select></span>` : `<b>${PARTE[E.descanso]}</b>`)}
        ${regla('masHoras', 'Horas extra desde', 'Menos tiempo no se cuenta', caj('extra', 'min', 'Minutos para contar horas extra'), 'extra')}
        ${regla('masHoras', 'Las 2 primeras horas', 'Cuánto más se pagan', caj('h2', '%', 'Cuánto más se pagan las 2 primeras'), 'h2')}
        ${regla('masHoras', 'Las demás horas', 'Cuánto más se pagan', caj('hmas', '%', 'Cuánto más se pagan las demás'), 'hmas')}
        ${regla('finanzas', 'Cuotas de adelantos', 'Lo más que se descuenta al mes', caj('cuota', '%', 'Tope de las cuotas'), 'cuota')}
        ${regla('fecha', 'Pagar quincena', E.quin ? `El ${DIA_QUINCENA}, del sueldo fijo` : 'Todo se paga a fin de mes', EDITA ? `<span class="su-prende">${E.quin ? caj('pct', '%', 'Qué parte del sueldo fijo') : ''}<input class="tog" type="checkbox" role="switch" id="r-quin" aria-label="Pagar quincena"${E.quin ? ' checked' : ''}></span>` : `<b>${E.quin ? `${E.pct} %` : 'No'}</b>`, E.quin ? 'pct' : '')}</ul></section></div>`}`;
    if (!cfg.error) { prueba(); if (ROJO) mal().forEach(([k, t]) => senalar(k, t)); }
    if (enfocar && $(enfocar)) $(enfocar).focus();
  }
  // ---------- Guardar ----------
  const cerrarDlg = () => { $('#dlg').hidden = true; $('[data-guardar]').focus(); };
  function guardar() {
    ROJO = true; if (!sinFaltas(mal())) { prueba(); return; }
    const n = escrita(), xs = cambios(ULTIMA, n); HECHO = ''; VOLVER = null;
    if (!xs.length) { HECHO = 'No cambiaste nada. Siguen las reglas de ahora.'; pintar('[data-guardar]'); return; }
    const op = cfg.enviado ? ['Agosto', 'Setiembre'] : ['Julio, que sigue abierto', 'Agosto'], de = { 'Julio, que sigue abierto': '2027-07', Agosto: '2027-08', Setiembre: '2027-09' };
    mostrarDialogo(caja('Guardar reglas', `<ul class="cr-camb">${xs.map((x) => `<li>${linea(ICONOS.listo)}${x}</li>`).join('')}</ul>${grupo('g-mes', '¿Desde qué mes?', op, 'Agosto')}<p>${cfg.enviado ? 'Julio ya se envió a gerencia y no cambia.' : 'Los meses ya cerrados no cambian.'}</p>${actos('Guardar reglas')}`, 'su-dlg'), () => {
      const m = $('#dlg [name="g-mes"]:checked').value, antes = ULTIMA, r = { ...n, desde: de[m] }; REGLAS_ASI.push(r); ULTIMA = r; HECHO = `Guardado. Empieza en ${m.split(',')[0].toLowerCase()}.`; VOLVER = () => { REGLAS_ASI.pop(); ULTIMA = antes; E = lee(antes); HECHO = ''; }; pintar('[data-deshacer]');
    }); $('#dlg [name="g-mes"]:checked').focus();
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('cerrar' in d) cerrarDlg(); else if (b.closest('#dlg')) return; else if ('guardar' in d) guardar(); else if ('deshacer' in d) { VOLVER(); VOLVER = null; pintar('[data-guardar]'); } else if ('reintentar' in d) { cfg.error = false; pintar(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#dlg').hidden) cerrarDlg(); });
  document.addEventListener('input', (e) => {
    const t = e.target; if (t.closest('#dlg')) return;
    if (t.id === 'r-quin') { E.quin = t.checked; pintar('#r-quin'); return; }
    if (t.id === 'ej') MES_EJ = t.value; else if (t.name === 'dias') E.dias = t.value === '30' ? 30 : 'mes'; else if (t.dataset.r) E[t.dataset.r] = t.value; else return;
    prueba(); if (ROJO) mal().forEach(([k, x]) => senalar(k, x));
  });
  pintar();
  if (cfg.tocar) $('[data-guardar]').click();
  if (cfg.listo) $('#dlg [data-ok]').click();
}
