// Tiendas y almacenes (RF-INV-01). Usa admin.js, catalogo-datos.js, base.js, taller.js, inventario-datos.js y tiendas-datos.js.
{
  const NUEVA = { n: 'Los Olivos', dir: 'Av. Alfredo Mendiola 3698, Los Olivos', tel: '986412740' };
  const VISTAS = {
    'tiendas': { sel: 'MIR', titulo: 'Tiendas' },
    'con-taller': { sel: 'CEN', titulo: 'Con taller y mermas' },
    'sin-uso': { sel: 'SIS', titulo: 'Con un almacén sin uso' },
    'cerrada': { sel: 'SUR', titulo: 'Tienda cerrada' },
    'solo-mirar': { yo: 'rbenavides', sel: 'MIR', titulo: 'Solo mirar' },
    'vacio': { vacio: true, titulo: 'Sin tiendas' },
    'error': { error: true, titulo: 'No cargó' },
    'nueva': { edita: '', titulo: 'Tienda nueva' },
    'nueva-llena': { edita: '', pon: NUEVA, titulo: 'Nueva, llena' },
    'nueva-falta': { edita: '', tocar: true, titulo: 'Nueva, faltan datos' },
    'nueva-repetida': { edita: '', pon: { ...NUEVA, n: 'Surquillo' }, tocar: true, titulo: 'Nueva, nombre repetido' },
    'nueva-guardada': { edita: '', pon: NUEVA, tocar: true, titulo: 'Nueva, guardada' },
    'cambiar': { edita: 'MIR', titulo: 'Cambiar datos' },
    'cambiar-falta': { edita: 'MIR', pon: { tel: '98641', hor: [['10:00', '21:00'], ['10:00', '09:00'], null] }, tocar: true, titulo: 'Cambiar, datos mal' },
    'cambiar-guardado': { edita: 'MIR', pon: { hor: [['10:00', '21:00'], ['10:00', '21:00'], ['10:00', '21:00']] }, tocar: true, titulo: 'Cambios guardados' },
    'almacen-nuevo': { sel: 'SIS', dlg: ['agregar'], titulo: 'Agregar almacén' },
    'almacen-falta': { sel: 'SIS', dlg: ['agregar'], tocar: true, titulo: 'Almacén, falta elegir' },
    'almacen-repetido': { sel: 'SIS', dlg: ['agregar', 'DEPOSITO', 'Depósito'], tocar: true, titulo: 'Almacén, nombre repetido' },
    'almacen-guardado': { sel: 'SIS', dlg: ['agregar', 'SERVICIO_TECNICO'], tocar: true, titulo: 'Almacén agregado' },
    'almacen-cambiar': { sel: 'MIR', dlg: ['almacen', 'mir-d'], titulo: 'Cambiar almacén con productos' },
    'almacen-vacio': { sel: 'CEN', cero: 'cen-m', dlg: ['almacen', 'cen-m'], titulo: 'Cambiar almacén vacío' },
    'almacen-tienda': { sel: 'MIR', dlg: ['almacen', 'mir-t'], titulo: 'Cambiar el almacén Tienda' },
    'almacen-quitado': { sel: 'CEN', cero: 'cen-m', dlg: ['almacen', 'cen-m'], quitar: true, titulo: 'Almacén sin uso' },
    'cerrar-pendiente': { sel: 'MIR', dlg: ['cerrar'], titulo: 'Cerrar, falta terminar' },
    'cerrar': { sel: 'SIS', cero: 'SIS', dlg: ['cerrar'], titulo: 'Cerrar una tienda' },
    'cerrar-falta': { sel: 'SIS', cero: 'SIS', dlg: ['cerrar'], tocar: true, titulo: 'Cerrar, falta el motivo' },
    'cerrar-hecho': { sel: 'SIS', cero: 'SIS', dlg: ['cerrar', 'Se muda'], tocar: true, titulo: 'Tienda cerrada hoy' },
    'abierta-otra-vez': { sel: 'SUR', abre: true, titulo: 'Abierta otra vez' },
  };
  const cfg = abrirVista(VISTAS, 'tiendas');
  if (cfg.vacio) LOCALES.length = 0;
  if (cfg.yo) PERFIL.gerente.perms.add('configuracion.ver');            // ejemplo: el Administrador le dio «ver» en Configuración
  const YO = USUARIOS.find((x) => x.u === (cfg.yo || 'eparedes')), PUEDE = (a) => permsDe(YO).has(`configuracion.${a}`);
  DESTINOS.configuracion = 'web-tiendas.html';
  $('#riel').innerHTML = riel(YO, PERFIL[YO.asig[0][0]].n, 'configuracion');

  // E = la tienda que se está llenando
  let SEL = cfg.sel || 'CEN', E = null, HECHO = '', MARCAS = false;
  const de = (id) => LOCALES.find((t) => t.id === id), vivos = (t) => t.alm.filter((a) => !a.sin), total2 = (t) => t.alm.reduce((s, a) => s + a.u, 0);
  const COLA = [];                                                       // traslados que ya no cuentan (vista de una tienda vacía)
  const caminos = (t) => COLA.includes(t.id) ? 0 : enCamino2(t.id);
  if (cfg.cero) LOCALES.forEach((t) => { if (t.id === cfg.cero) { t.alm.forEach((a) => { a.u = 0; }); COLA.push(t.id); } t.alm.forEach((a) => { if (a.id === cfg.cero) a.u = 0; }); });
  const abiertas = () => LOCALES.filter((t) => !t.cerro), orden = () => [...abiertas(), ...LOCALES.filter((t) => t.cerro)];
  const telefono = (s) => s.length === 9 && s[0] === '9' ? s.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3') : s.replace(/^(01)?(\d{3})(\d{4})$/, (_, a, b, c) => `(01) ${b} ${c}`);
  const horas = (h) => h ? `${h[0]} a ${h[1]}` : 'no abre';
  // Los días con la misma hora van en una sola línea
  function horario([lv, s, d]) {
    const [a, b, c] = [lv, s, d].map(horas);
    if (a === b && b === c) return [`Todos los días, ${a}`];
    return a === b ? [`Lunes a sábado, ${a}`, `Domingo, ${c}`] : b === c ? [`Lunes a viernes, ${a}`, `Sábado y domingo, ${b}`] : [`Lunes a viernes, ${a}`, `Sábado, ${b}`, `Domingo, ${c}`];
  }
  const cuadro = (tipo) => `<span class="alm" style="--c:var(--${TIPOS_ALM[tipo][3]})">${linea(ICONOS[TIPOS_ALM[tipo][2]])}</span>`;
  const btn = (t, d, k = 'sec', extra = '') => `<button class="btn btn--${k}" type="button" data-${d} ${extra}>${t}</button>`;

  // ---------- Lista y tienda elegida ----------
  const local = (t) => `<button class="local" type="button" data-g="${t.id}" aria-pressed="${t.id === SEL}">${fachada(t)}<span><b>${esc(t.n)}</b><small>${t.cerro ? `Cerrada desde el ${fechaLarga(t.cerro)}` : plural(vivos(t).length, 'almacén', 'almacenes')}</small></span></button>`;
  const almacen = (a, t) => `<li${a.sin ? ' class="sin"' : ''}>${cuadro(a.tipo)}<div><b>${esc(a.n)}</b><small>${a.sin ? `Sin uso desde el ${fechaLarga(a.sin)}` : TIPOS_ALM[a.tipo][1]}</small></div><div class="num">${a.sin ? '' : `<b>${a.u}</b>${a.u === 1 ? 'unidad' : 'unidades'}`}</div>
    ${PUEDE('editar') && !t.cerro ? a.sin ? btn('Usar otra vez', `usar="${a.id}"`, 'sec', `aria-label="Usar otra vez ${esc(a.n)}"`) : btn('Cambiar', `almacen="${a.id}"`, 'sec', `aria-label="Cambiar ${esc(a.n)}"`) : ''}</li>`;
  function ficha(t) {
    const n = trabajan(t.id).length, uno = (i, k, v) => `<div>${linea(ICONOS[i])}<dt>${k}</dt><dd>${v}</dd></div>`;
    return `<div class="quien">${fachada(t, true)}<div><h2>${esc(t.n)}</h2><p>${esc(t.dir)}</p></div>${PUEDE('editar') && !t.cerro ? btn('Cambiar datos', 'editar') : ''}</div>
      ${t.cerro ? `<p class="nota" role="note" style="margin-top:22px">Cerrada desde el ${fechaLarga(t.cerro)}. ${t.porque}. Sus ventas y garantías se siguen viendo.</p>` : `<dl class="tres">${uno('llamar', 'Teléfono', telefono(t.tel))}${uno('hora', 'Horario', horario(t.hor).map((x) => `<span>${x}</span>`).join(''))}${uno('clientes', 'Trabajan aquí', n ? plural(n, 'persona', 'personas') : 'Nadie todavía')}</dl>
      <div class="tit"><h3>Almacenes</h3>${PUEDE('editar') ? btn('Agregar almacén', 'agregar') : ''}</div><ul class="alms${PUEDE('editar') ? '' : ' alms--mira'}">${[...vivos(t), ...t.alm.filter((a) => a.sin)].map((a) => almacen(a, t)).join('')}</ul>`}
      ${PUEDE('editar') ? `<div class="pie">${t.cerro ? btn('Abrir otra vez', 'abrir') : btn('Cerrar esta tienda', 'cerrar-tienda')}</div>` : ''}`;
  }
  function pintarLista() {
    const nueva = PUEDE('editar') ? btn('Nueva tienda', 'nueva', 'pri') : '';
    $('#main').innerHTML = `<header class="head"><h1>Tiendas</h1>${LOCALES.length && !cfg.error ? `<div class="head__acts">${nueva}</div>` : ''}</header>
      ${HECHO ? `<div class="hecho" role="status">${linea(ICONOS.listo)}${HECHO}</div>` : ''}
      ${cfg.error ? `<section class="panel">${vacio('sinRed', 'No pudimos cargar las tiendas', 'Revisa la conexión y vuelve a intentar.', btn('Volver a intentar', 'reintentar', 'pri'))}</section>`
        : !LOCALES.length ? `<section class="panel">${vacio('tienda', 'Todavía no hay tiendas', 'Agrega la primera para guardar productos y empezar a vender.', nueva)}</section>`
        : `<div class="body"><nav class="locales" aria-label="Tiendas">${orden().map(local).join('')}</nav><section class="det" aria-label="Tienda elegida">${ficha(de(SEL))}</section></div>`}`;
  }

  // ---------- Tienda nueva o cambiar datos ----------
  const campo = (id, t, v, extra = '') => `<label class="campo"><span class="campo__label">${t}</span><input type="text" autocomplete="off" id="${id}" data-campo="${id}" aria-describedby="falta-${id}" value="${esc(v)}" ${extra}>${aviso(id)}</label>`;
  const HORAS = Array.from({ length: 35 }, (_, i) => `${String(6 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
  const hora = (i, k, v) => `<span class="sel"><select data-hora="${i}-${k}" aria-label="${DIAS[i]}, ${k ? 'cierra' : 'abre'}"${k ? ` data-campo="hor${i}" aria-describedby="falta-hor${i}"` : ''}>${HORAS.map((h) => `<option${h === v ? ' selected' : ''}>${h}</option>`).join('')}</select></span>`;
  const diaDe = (i) => `<div class="dia">${tog(DIAS[i], !!E.hor[i], `data-dia="${i}"`)}${E.hor[i] ? `<div class="horas">de ${hora(i, 0, E.hor[i][0])} a ${hora(i, 1, E.hor[i][1])}</div>${aviso(`hor${i}`)}` : '<p>No abre</p>'}</div>`;
  function abrir(id, pon = {}) {
    const t = de(id);
    E = { id, n: '', dir: '', tel: '', color: 'placa-verde', con: ['DEPOSITO'], ...t, hor: (t ? t.hor : [['10:00', '21:00'], ['10:00', '21:00'], null]).map((h) => h && [...h]), ...pon };
    MARCAS = false;
  }
  function pintarForm(enfocar) {
    const t = de(E.id);
    $('#main').innerHTML = `<header class="head">${bola('atras', 'Volver a las tiendas', 'data-salir')}<h1 tabindex="-1">${t ? `Datos de ${esc(t.n)}` : 'Nueva tienda'}</h1><button class="btn btn--pri guardar" type="button" data-guardar>${t ? 'Guardar cambios' : 'Guardar tienda'}</button></header>
      <div class="body"><section class="det det--datos" aria-label="Sus datos"><div id="letrero">${fachada(E, true)}</div>${campo('nom', 'Nombre', E.n, 'maxlength="40" placeholder="El distrito o la calle"')}${campo('dir', 'Dirección', E.dir, 'maxlength="120"')}${campo('tel', 'Teléfono', E.tel, 'inputmode="numeric" maxlength="11"')}</section>
      <section class="det det--mas" aria-label="Horario y almacenes"><div class="bloque"><h2>Horario</h2><div id="dias">${DIAS.map((_, i) => diaDe(i)).join('')}</div>${aviso('hor').replace('<span', '<span data-campo="hor"')}</div>
        ${t ? '' : `<div class="bloque"><h2>¿Qué va a tener?</h2><div class="elige-alm"><div class="perm siempre">${cuadro('TIENDA')}<span class="texto">Tienda<small>${TIPOS_ALM.TIENDA[1]}</small></span><em>Siempre</em></div>${['DEPOSITO', 'SERVICIO_TECNICO', 'MERMAS'].map((k) => `<label class="perm">${cuadro(k)}<span class="texto">${TIPOS_ALM[k][0]}<small>${TIPOS_ALM[k][1]}</small></span><input class="tog" type="checkbox" role="switch" data-con="${k}"${E.con.includes(k) ? ' checked' : ''}></label>`).join('')}</div></div>`}
        <p class="nota" role="note">El bot y los vendedores les dan esta dirección y este horario a los clientes.</p></section></div>`;
    if (MARCAS) marcar();
    if (enfocar) $(enfocar).focus();
  }
  const numeros = (s) => s.replace(/[\s()-]/g, '');
  function faltan() {
    const n = norm(E.n.trim()), otra = LOCALES.find((t) => norm(t.n) === n && t.id !== E.id);
    return [['nom', !n ? 'Escribe el nombre de la tienda.' : otra ? otra.cerro ? `${esc(otra.n)} ya existe, pero está cerrada.` : `Ya hay una tienda ${otra.n}.` : ''],
      ['dir', E.dir.trim().length > 5 ? '' : 'Escribe la calle y el número.'], ['tel', /^(9\d{8}|(01)?\d{7})$/.test(numeros(E.tel)) ? '' : 'Escribe 9 números si es celular, o 7 si es fijo.'],
      ...E.hor.map((h, i) => [`hor${i}`, h && h[1] <= h[0] ? 'Tiene que cerrar después de abrir.' : '']), ['hor', E.hor.some(Boolean) ? '' : 'Elige al menos un día.']].filter(([id]) => $(`#falta-${id}`));
  }
  const marcar = () => faltan().forEach(([id, t]) => senalar(id, t));
  // «Elige al menos un día» no es de un campo: el cursor va al primer interruptor
  const guardable = () => { const xs = faltan(), mal = xs.filter(([, t]) => t); xs.forEach(([id, t]) => senalar(id, t)); if (!mal.length) return true; $(mal[0][0] === 'hor' ? '[data-dia="0"]' : `[data-campo="${mal[0][0]}"]`).focus(); return false; };
  function guardar() {
    MARCAS = true; if (!guardable()) return;
    const es = de(E.id), datos = { n: E.n.trim(), dir: E.dir.trim(), tel: numeros(E.tel), hor: E.hor };
    if (es) { Object.assign(es, datos); HECHO = 'Cambios guardados.'; }
    else {
      SEL = `T${LOCALES.length}`;
      LOCALES.push({ id: SEL, ...datos, color: E.color, pend: [0, 0, 0], alm: ['TIENDA', ...E.con].map((k) => ({ id: `${SEL}-${k}`, tipo: k, n: TIPOS_ALM[k][0], u: 0 })) });
      HECHO = `${esc(datos.n)} ya está lista. Falta elegir quién trabaja ahí.${permsDe(YO).has('usuarios.editar') ? '<a class="btn btn--sec" href="web-usuarios.html">Elegir personas</a>' : ''}`;
    }
    E = null; pintar(`[data-g="${SEL}"]`);
  }

  // ---------- Ventanas ----------
  // Cada ventana dice qué falta debajo del campo; desde el primer intento, se corrige al escribir
  function ventana(titulo, html, ok, mal, alGuardar, clase) {
    let marcas = false;
    mostrarDialogo(caja(titulo, `${html}${actos(ok, clase)}`), alGuardar, () => { marcas = true; return sinFaltas(mal()); });
    $('#dlg').oninput = () => { if (marcas) mal().forEach(([id, t]) => senalar(id, t)); };
  }
  const nombreMal = (t, v, menos) => { const o = t.alm.find((a) => a.id !== menos && norm(a.n) === norm(v.trim())); return !v.trim() ? 'Escribe un nombre.' : o ? `Ya hay un almacén ${esc(o.n)} en esta tienda.` : ''; };
  const VENTANAS = {
    agregar: (tipo, nombre) => { const t = de(SEL); let tocado = !!nombre;
      const elegido = () => ($('[name="tipo"]:checked') || {}).value;
      const libre = (k) => { let n = TIPOS_ALM[k][0], i = 2; while (nombreMal(t, n)) { n = `${TIPOS_ALM[k][0]} ${i}`; i += 1; } return n; };
      ventana(`Agregar almacén en ${esc(t.n)}`, `<div class="campo"><span class="campo__label" id="t-tipo">¿Para qué es?</span><div class="clases" role="radiogroup" aria-labelledby="t-tipo" aria-describedby="falta-tipo" data-campo="tipo">${['DEPOSITO', 'SERVICIO_TECNICO', 'MERMAS'].map((k) => `<label><input type="radio" name="tipo" value="${k}">${cuadro(k)}${TIPOS_ALM[k][0]}</label>`).join('')}</div>${aviso('tipo')}</div><p class="que-es" id="que-es" hidden></p>${campo('alm', 'Nombre', '', 'maxlength="40"')}`, 'Agregar almacén',
        () => [['tipo', elegido() ? '' : 'Elige uno.'], ['alm', nombreMal(t, $('#alm').value)]],
        () => { const a = { id: `${t.id}-n${t.alm.length}`, tipo: elegido(), n: $('#alm').value.trim(), u: 0 }; t.alm.push(a); HECHO = `${esc(a.n)} ya se puede usar en ${esc(t.n)}.`; pintar(`[data-almacen="${a.id}"]`); });
      const elige = () => { const k = elegido(), q = $('#que-es'); q.textContent = `${TIPOS_ALM[k][1]}.`; q.hidden = false; if (!tocado) $('#alm').value = libre(k); };
      $$('[name="tipo"]').forEach((r) => r.addEventListener('change', elige)); $('#alm').addEventListener('input', () => { tocado = true; });
      if (tipo) { $(`[name="tipo"][value="${tipo}"]`).checked = true; if (nombre) $('#alm').value = nombre; elige(); }
      $('[name="tipo"]').focus(); },
    almacen: (id) => { const t = de(SEL), a = t.alm.find((x) => x.id === id), fijo = a.tipo === 'TIENDA';
      ventana(`Cambiar almacén ${esc(a.n)}`, `${campo('alm', 'Nombre', a.n, 'maxlength="40"')}<div class="quita"><p>${fijo ? 'Toda tienda tiene este almacén. No se puede quitar.' : a.u ? `Todavía tiene ${plural(a.u, 'unidad', 'unidades')}. Para dejar de usarlo, primero pásalas a otro almacén.` : 'Está vacío. Puedes dejar de usarlo y volver cuando quieras.'}</p>${fijo || a.u ? '' : btn('Dejar de usar', 'quitar')}</div>`, 'Guardar nombre',
        () => [['alm', nombreMal(t, $('#alm').value, a.id)]], () => { a.n = $('#alm').value.trim(); HECHO = 'Nombre guardado.'; pintar(`[data-almacen="${a.id}"]`); });
      const q = $('[data-quitar]'); if (q) q.addEventListener('click', () => { a.sin = EL_DIA; $('#dlg').hidden = true; HECHO = `${esc(a.n)} quedó sin uso.`; pintar(`[data-usar="${a.id}"]`); });
      $('#alm').focus(); },
    'cerrar-tienda': (porque) => { const t = de(SEL), n = trabajan(t.id).length, [cajas, sep, rep] = t.pend, falta = [['inventario', 'Productos en sus almacenes', total2(t)], ['traslado', 'Traslados sin terminar', caminos(t)], ['cajas', 'Cajas abiertas', cajas], ['fecha', 'Separaciones por recoger', sep], ['servicio', 'Reparaciones por entregar', rep]].filter(([, , x]) => x);
      if (abiertas().length === 1) { mostrarDialogo(caja(`${esc(t.n)} es la única tienda abierta`, `<p>Agrega otra antes de cerrarla.</p><div class="dialog__acts">${btn('Entendido', 'cerrar', 'pri')}</div>`)); $('#dlg [data-cerrar]').focus(); return; }
      if (falta.length) { mostrarDialogo(caja(`Todavía no se puede cerrar ${esc(t.n)}`, `<p>Primero hay que terminar esto:</p><ul class="queda">${falta.map(([i, q, x]) => `<li>${linea(ICONOS[i])}${q}<b>${x}</b></li>`).join('')}</ul><div class="dialog__acts">${btn('Entendido', 'cerrar', 'pri')}</div>`)); $('#dlg [data-cerrar]').focus(); return; }
      ventana(`Cerrar ${esc(t.n)}`, `<p>Ya no se podrá vender ni guardar productos ahí. ${n ? `${n === 1 ? 'La persona que trabaja' : `Las ${n} personas que trabajan`} en esta tienda ya no ${n === 1 ? 'podrá' : 'podrán'} entrar a ella.` : ''}</p>${grupo('motivo', '¿Por qué se cierra?', ['Se muda', 'Terminó el contrato', 'Otro motivo'], porque)}<div id="otro"></div>`, 'Cerrar tienda',
        () => { const m = ($('[name="motivo"]:checked') || {}).value; return [['motivo', m ? '' : 'Elige uno.'], ...($('#cual') ? [['cual', $('#cual').value.trim() ? '' : 'Escribe el motivo.']] : [])]; },
        () => { const m = $('[name="motivo"]:checked').value; t.cerro = EL_DIA; t.porque = $('#cual') ? esc($('#cual').value.trim()) : m; HECHO = `${esc(t.n)} quedó cerrada.`; pintar(`[data-g="${t.id}"]`); }, 'btn--falla');
      $$('[name="motivo"]').forEach((r) => r.addEventListener('change', () => { $('#otro').innerHTML = r.value === 'Otro motivo' ? campo('cual', '¿Cuál?', '', 'maxlength="120"') : ''; if ($('#cual')) $('#cual').focus(); }));
      $('[name="motivo"]:checked, [name="motivo"]').focus(); },
  };
  // Al cerrar sin guardar, el cursor vuelve al botón que abrió la ventana
  let abrio = '';
  const abrirDlg = (k, ...xs) => { abrio = k === 'almacen' ? `[data-almacen="${xs[0]}"]` : `[data-${k}]`; VENTANAS[k](...xs); };
  const cerrarDlg = () => { $('#dlg').hidden = true; const b = $(abrio); if (b) b.focus(); };
  function volverAAbrir() { const t = de(SEL); delete t.cerro; delete t.porque; HECHO = `${esc(t.n)} está abierta otra vez. Revisa quién trabaja ahí.${permsDe(YO).has('usuarios.editar') ? '<a class="btn btn--sec" href="web-usuarios.html">Elegir personas</a>' : ''}`; pintar(`[data-g="${t.id}"]`); }

  // ---------- Eventos ----------
  const pintar = (enfocar) => { if (E) { pintarForm(enfocar); return; } pintarLista(); const x = enfocar && $(enfocar); if (x) x.focus(); };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if ('cerrar' in d) { cerrarDlg(); return; }
    if (b.closest('#dlg') || b.closest('.proto')) return;
    HECHO = '';
    if ('g' in d) { SEL = d.g; pintar(`[data-g="${SEL}"]`); }
    else if ('reintentar' in d) { cfg.error = false; pintar(); }
    else if ('nueva' in d) { abrir(''); pintar('#nom'); }
    else if ('editar' in d) { abrir(SEL); pintar('#nom'); }
    else if ('salir' in d) { E = null; pintar(`[data-g="${SEL}"]`); }
    else if ('guardar' in d) guardar();
    else if ('agregar' in d) abrirDlg('agregar');
    else if ('almacen' in d) abrirDlg('almacen', d.almacen);
    else if ('cerrarTienda' in d) abrirDlg('cerrar-tienda');
    else if ('abrir' in d) volverAAbrir();
    else if ('usar' in d) { const a = de(SEL).alm.find((x) => x.id === d.usar); delete a.sin; HECHO = `${esc(a.n)} ya se puede usar otra vez.`; pintar(`[data-almacen="${a.id}"]`); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#dlg').hidden) cerrarDlg(); });
  document.addEventListener('input', (e) => {
    const t = e.target, v = t.value;
    if (!E || t.closest('#dlg')) return;
    if (t.id === 'nom') { E.n = v; $('#letrero').innerHTML = fachada(E, true); }
    else if (t.id === 'dir') E.dir = v; else if (t.id === 'tel') E.tel = v;
    else if ('dia' in t.dataset) { const i = Number(t.dataset.dia); E.hor[i] = t.checked ? [...(E.hor.find(Boolean) || ['10:00', '21:00'])] : null; $('#dias').innerHTML = DIAS.map((_, k) => diaDe(k)).join(''); $(`[data-dia="${i}"]`).focus(); }
    else if ('hora' in t.dataset) { const [i, k] = t.dataset.hora.split('-'); E.hor[i][k] = v; }
    else if ('con' in t.dataset) E.con = Object.keys(TIPOS_ALM).filter((k) => k === t.dataset.con ? t.checked : E.con.includes(k));
    if (MARCAS) marcar();
  });
  if ('edita' in cfg) { SEL = cfg.edita || SEL; abrir(cfg.edita, cfg.pon); }
  pintar();
  if (cfg.dlg) abrirDlg(cfg.dlg[0] === 'cerrar' ? 'cerrar-tienda' : cfg.dlg[0], ...cfg.dlg.slice(1));
  if (cfg.abre) volverAAbrir();
  if (cfg.quitar) $('[data-quitar]').click();
  if (cfg.tocar) $(cfg.dlg ? '#dlg [data-ok]' : '[data-guardar]').click();
}
