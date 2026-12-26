// Con qué se marca en cada tienda (RF-ASI-04, diseno.md §4.1 y §4.2). Usa admin.js, base.js, taller.js, pos-dibujos.js, personal-datos.js y marcar-datos.js.
{
  const VISTAS = {
    'miraflores': { titulo: 'Miraflores, tarjetas y reloj' },
    'centro': { sel: 'CEN', titulo: 'Centro, lector de códigos' },
    'san-isidro': { sel: 'SIS', titulo: 'San Isidro, solo el equipo' },
    'encendido': { sel: 'SIS', toca: 'codigos', titulo: 'Lector recién encendido' },
    'apagado': { sel: 'CEN', toca: 'codigos', titulo: 'Lector apagado' },
    'sin-responder': { sel: 'CEN', falla: true, titulo: 'Un lector no responde' },
    'tarjetas': { dlg: ['tarjetas'], titulo: 'Tarjetas de cada persona' },
    'tarjeta-acercar': { dlg: ['acerca', 'rsalazar'], titulo: 'Registrar una tarjeta' },
    'tarjeta-de-otra-persona': { dlg: ['acerca', 'rsalazar', 'phuaman'], titulo: 'Esa tarjeta ya es de alguien' },
    'tarjeta-lista': { dlg: ['acerca', 'rsalazar'], lee: true, titulo: 'Tarjeta registrada' },
    'huella': { dlg: ['huella'], titulo: 'Antes de usar huella o rostro' },
    'huella-falta': { dlg: ['huella'], si: 2, tocar: true, titulo: 'Huella, falta confirmar' },
    'huella-encendida': { dlg: ['huella'], si: 3, tocar: true, titulo: 'Huella encendida' },
    'error': { error: true, titulo: 'No cargó' },
  };
  const cfg = abrirVista(VISTAS, 'miraflores');
  // El mismo permiso que cambia las reglas de asistencia (attendance_rule:edit, solo el Administrador)
  MOD.personal.p.asistencia = 'Cambiar las reglas de asistencia'; PERFIL.admin.perms.add('personal.asistencia');
  const YO = USUARIOS.find((x) => x.u === 'eparedes'), PUEDE = permsDe(YO).has('personal.asistencia');
  $('#riel').innerHTML = riel(YO, PERFIL[YO.asig[0][0]].n, 'dispositivos');
  if (cfg.falla) MARCAN.CEN.codigos.falla = 'hoy a las 9:12';

  let SEL = cfg.sel || 'MIR', HECHO = '', VOLVER = null, VUELVE = '';
  const COLOR = { CEN: 'placa-cobre', MIR: 'placa-petroleo', SIS: 'placa-violeta' }, nombre = (c) => c.n.split(' ')[0], cara = (n) => `<span class="cara">${retrato(n)}</span>`;
  const gente = () => COLABORADORES.filter((c) => c.t === SEL && !c.salio), de = (u) => COLABORADORES.find((c) => c.id === u), M = () => MARCAN[SEL];
  const btn = (t, d, k = 'sec', extra = '') => `<button class="btn btn--${k}" type="button" ${d} ${extra}>${t}</button>`;
  const cuantas = (k) => ['codigos', 'tarjetas', 'reloj'].filter((f) => MARCAN[k][f].on).length;

  function mas(k) {
    const f = M()[k]; if (!f.on) return '';
    if (f.falla) return `<div class="fm__mal" role="alert">${linea(ICONOS.sinRed)}<span>No responde desde ${f.falla}. Mientras tanto, se marca en el equipo de la tienda.</span></div>`;
    if (k === 'tarjetas') { const n = gente().filter((c) => f.de[c.id]).length, t = gente().length; return `<div class="fm__mas"><span>${n === t ? 'Todos tienen su tarjeta' : `${n} de ${t} personas tienen su tarjeta`}</span>${PUEDE ? btn('Ver tarjetas', 'data-tarjetas') : ''}</div>`; }
    if (k === 'reloj') return `${f.ult ? `<div class="fm__mas"><span>Sus marcas están guardadas hasta ${f.ult}</span></div>` : ''}<div class="fm__mas">${tog('Usa huella o rostro', f.huella, 'data-huella', f.huella ? 'Aquí solo llegan el código y la hora' : 'Apagado: cada persona marca con su código')}</div>`;
    return f.ult ? `<div class="fm__mas"><span>Última marca ${f.ult}</span></div>` : '';
  }
  const forma = (k) => { const on = k === 'equipo' || M()[k].on; return `<li class="fm${on ? ' fm--on' : ''}">${dibujoForma(k)}<div><h3 id="f-${k}">${FORMAS[k][0]}</h3><p>${FORMAS[k][1]}</p></div>${k === 'equipo' ? '<em>Siempre encendido</em>' : `<input class="tog" type="checkbox" role="switch" data-forma="${k}" aria-labelledby="f-${k}"${on ? ' checked' : ''}${PUEDE ? '' : ' disabled'}>`}${k === 'equipo' ? '' : mas(k)}</li>`; };
  function pintar(enfocar) {
    $('#main').innerHTML = `<header class="head"><h1>Dispositivos</h1><nav class="segmentos" aria-label="Partes de Dispositivos"><a href="web-usuarios.html?vista=dispositivos">Equipos</a><a href="?vista=miraflores" aria-current="page">Para marcar asistencia</a></nav></header>
      ${HECHO ? `<div class="hecho" role="status">${linea(ICONOS.listo)}${HECHO}${VOLVER ? btn('Deshacer', 'data-volver') : ''}</div>` : ''}
      ${cfg.error ? `<section class="panel">${vacio('sinRed', 'No pudimos cargar las tiendas', 'Revisa la conexión y vuelve a intentar.', btn('Volver a intentar', 'data-reintentar', 'pri'))}</section>`
        : `<div class="body"><nav class="sitios" aria-label="Tiendas">${Object.keys(MARCAN).map((k) => `<button type="button" data-t="${k}" aria-pressed="${k === SEL}"><i style="--c:var(--${COLOR[k]})">${linea(ICONOS.tienda)}</i><span><b>${SUCURSALES[k]}</b>${Object.values(MARCAN[k]).some((f) => f.on && f.falla) ? '<small class="mal">Un lector no responde</small>' : `<small>${cuantas(k) ? `Equipo y ${cuantas(k)} más` : 'Solo el equipo'}</small>`}</span></button>`).join('')}</nav>
          <section class="det" aria-label="Con qué se marca"><h2>Con qué se marca en ${SUCURSALES[SEL]}</h2><ul class="fms">${Object.keys(FORMAS).map(forma).join('')}</ul></section></div>`}`;
    const x = enfocar && $(enfocar); if (x) x.focus();
  }

  // ---------- Encender y apagar ----------
  function cambiar(k) {
    const f = M()[k], t = SEL, n = FORMAS[k][0].toLowerCase(), era = f.on;
    f.on = !era; if (k === 'reloj' && f.on && !f.n) f.n = 'Reloj';
    HECHO = f.on ? `En ${SUCURSALES[t]} ya se puede usar el ${n}.` : `En ${SUCURSALES[t]} ya no se usa el ${n}. Lo que se marcó ahí se conserva.`;
    VOLVER = () => { MARCAN[t][k].on = era; }; pintar(`[data-forma="${k}"]`);
  }

  // ---------- Ventanas ----------
  const tapar = (si) => { $('#main').inert = $('#riel').inert = si; };
  const cerrar = () => { $('#dlg').hidden = true; tapar(false); pintar(VUELVE); };
  const abrirCaja = (html, vuelve) => { VUELVE = vuelve; $('#dlg').innerHTML = html; $('#dlg').hidden = false; tapar(true); };
  const DLG = {
    tarjetas: (dicho = '') => {
      const f = M().tarjetas;
      abrirCaja(caja(`Tarjetas de ${SUCURSALES[SEL]}`, `${dicho ? `<p class="nota" role="status">${dicho}</p>` : '<p>Cada persona marca con su tarjeta y su PIN.</p>'}<ul class="tjs">${gente().map((c) => `<li>${cara(c.n)}<div><b>${c.n}</b><small>${f.de[c.id] ? `Tarjeta terminada en ${f.de[c.id]}` : 'Todavía no tiene tarjeta'}</small></div>${f.de[c.id] ? btn('Quitar', `data-quita="${c.id}"`, 'sec', `aria-label="Quitar la tarjeta de ${nombre(c)}"`) : btn('Registrar', `data-registra="${c.id}"`, 'sec', `aria-label="Registrar la tarjeta de ${nombre(c)}"`)}</li>`).join('')}</ul><div class="dialog__acts">${btn('Listo', 'data-cerrar', 'pri')}</div>`), '[data-tarjetas]');
      $('#dlg [data-cerrar]').focus(); },
    // otra = de quién ya es la tarjeta que acercaron
    acerca: (u, otra) => {
      abrirCaja(caja(`Acerca la tarjeta de ${nombre(de(u))}`, `<button class="acerca" type="button" data-leyo="${u}" aria-label="Lector: acerca la tarjeta"><svg viewBox="0 0 120 90" aria-hidden="true">${FORMAS.tarjetas[3]}</svg></button><p role="status"${otra ? ' class="mal"' : ''}>${otra ? `Esa tarjeta ya es de ${de(otra).n}. Prueba con otra.` : 'Ponla sobre el lector de la tienda. También sirve un llavero.'}</p><div class="dialog__acts">${btn('Cancelar', 'data-lista')}</div>`), '[data-tarjetas]');
      $('.acerca').focus(); },
    huella: () => {
      abrirCaja(caja('Antes de usar huella o rostro', `<p>Aquí nunca se guardan huellas ni rostros: solo llegan el código y la hora. Confirma estas tres cosas:</p><div class="confirma">${[['Hay un documento que explica por qué hace falta', 0], ['Se le informó al personal', 1], ['Quien no quiera puede marcar de otra forma', 2]].map(([t, i]) => tog(t, (cfg.si || 0) > i, 'data-confirma')).join('')}</div>${actos('Usar huella o rostro')}`), '[data-huella]');
      const ok = $('#dlg [data-ok]'); vigilar($('#dlg .dialog'), ok, () => $$('[data-confirma]').every((x) => x.checked) ? [] : 'Confirma las tres para encenderlo.');
      ok.addEventListener('click', () => { const f = M().reloj; f.huella = true; HECHO = `El reloj de ${SUCURSALES[SEL]} ya puede usar huella o rostro.`; VOLVER = () => { f.huella = false; }; cerrar(); });
      $('[data-confirma]').focus(); },
  };

  // ---------- Eventos ----------
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.closest('.proto')) return;
    const d = b.dataset, f = M().tarjetas;
    if ('cerrar' in d) cerrar();
    else if ('lista' in d) DLG.tarjetas();
    else if ('registra' in d) DLG.acerca(d.registra);
    else if ('leyo' in d) { f.de[d.leyo] = '5512'; DLG.tarjetas(`${nombre(de(d.leyo))} ya puede marcar con su tarjeta.`); }
    else if ('quita' in d) { delete f.de[d.quita]; DLG.tarjetas(`La tarjeta de ${nombre(de(d.quita))} ya no sirve para marcar.`); }
    else if (b.closest('#dlg')) return;
    else if ('volver' in d) { VOLVER(); HECHO = ''; VOLVER = null; pintar('[aria-pressed="true"]'); }
    else if ('t' in d) { SEL = d.t; HECHO = ''; VOLVER = null; pintar(`[data-t="${SEL}"]`); }
    else if ('tarjetas' in d) DLG.tarjetas();
    else if ('reintentar' in d) { cfg.error = false; pintar(); }
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if ('forma' in t.dataset) cambiar(t.dataset.forma);
    else if ('huella' in t.dataset) { if (t.checked) { t.checked = false; DLG.huella(); } else { const f = M().reloj; f.huella = false; HECHO = `El reloj de ${SUCURSALES[SEL]} ya no usa huella ni rostro.`; VOLVER = () => { f.huella = true; }; pintar('[data-huella]'); } }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#dlg').hidden) cerrar(); });
  pintar();
  if (cfg.toca) cambiar(cfg.toca);
  if (cfg.dlg) DLG[cfg.dlg[0]](...cfg.dlg.slice(1));
  if (cfg.lee) $('[data-leyo]').click();
  if (cfg.tocar) $('#dlg [data-ok]').click();
}
