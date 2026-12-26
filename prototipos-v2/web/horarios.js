// Horarios de la semana, permisos de varios días y feriados (RF-ASI-01 y 07). Usa admin.js, base.js, taller.js, pos-dibujos.js, reloj.js, personal-datos.js, asistencia-datos.js y asistencia-piezas.js.
{
  const { h, hora } = RELOJ, { DIASEM, MESES, iso, semana, delMes, mayus, diaMes, fechaDe, nombre, cara, lee, pide } = ASI;
  const NUEVA = 'nmendoza', SEM = { esta: '2027-02-22', prox: '2027-03-01', santa: '2027-03-22' };
  const VISTAS = {
    'horarios': { titulo: 'Horarios de esta semana' },
    'horarios-proxima': { lun: SEM.prox, titulo: 'La próxima semana' },
    'horarios-feriado': { lun: SEM.santa, titulo: 'Una semana con feriados' },
    'horarios-pasada': { lun: '2027-02-15', titulo: 'Una semana que ya pasó' },
    'horario': { h: 'aquispe', titulo: 'Cambiar un horario' },
    'horario-un-dia': { h: 'aquispe', sel: [5], pon: { s: '14:00', ref: 0 }, titulo: 'Un día con otra hora' },
    'horario-otra-tienda': { h: 'dramos', sel: [4, 5], pon: { t: 'MIR' }, titulo: 'Dos días en otra tienda' },
    'horario-solo-semana': { h: 'lvargas', lun: SEM.santa, pon: { e: '9:00', s: '18:00' }, vale: 'solo', titulo: 'Solo por una semana' },
    'horario-esta-semana': { h: 'aquispe', vale: 'solo', titulo: 'Solo esta semana, ya empezada' },
    'horario-muchas-horas': { h: 'aquispe', pon: { s: '20:00' }, titulo: 'Más de 48 horas' },
    'horario-mal': { h: 'aquispe', sel: [5], pon: { s: '8:00' }, tocar: true, titulo: 'La salida está mal' },
    'horario-guardado': { h: 'aquispe', sel: [5], pon: { s: '14:00', ref: 0 }, vale: 'siempre', tocar: true, titulo: 'Horario guardado' },
    'horario-nuevo': { h: NUEVA, lun: SEM.prox, titulo: 'Primer horario' },
    'horario-nuevo-falta': { h: NUEVA, lun: SEM.prox, tocar: true, titulo: 'Primer horario, faltan datos' },
    'horario-no-marca': { h: NUEVA, lun: SEM.prox, no: true, titulo: 'No marca asistencia' },
    'horario-anteriores': { h: 'aquispe', antes: true, titulo: 'Horarios anteriores' },
    'permisos': { ver: 'permisos', titulo: 'Permisos de estas semanas' },
    'permisos-antes': { ver: 'permisos', lun: '2027-01-18', titulo: 'Permisos que ya pasaron' },
    'permisos-vacio': { ver: 'permisos', lun: '2027-03-29', limpio: true, titulo: 'Nadie tiene permiso' },
    'permiso-nuevo': { p: {}, titulo: 'Nuevo permiso' },
    'permiso-falta': { p: {}, tocar: true, titulo: 'Nuevo permiso, faltan datos' },
    'permiso-vacaciones': { p: { u: 'aquispe', que: 'vacaciones', de: '2027-04-05', a: '2027-04-19' }, titulo: 'Vacaciones' },
    'permiso-medico': { p: { u: 'phuaman', que: 'medico', de: '2027-02-18', a: '2027-02-18' }, titulo: 'Descanso médico' },
    'permiso-sin-pago': { p: { u: 'rsalazar', que: 'permiso', de: '2027-03-03', a: '2027-03-04', pago: 'No', mot: 'Estudios' }, titulo: 'Permiso sin pago' },
    'permiso-se-cruza': { p: { u: 'aquispe', que: 'vacaciones', de: '2027-03-08', a: '2027-03-22' }, titulo: 'Falta otra persona esos días' },
    'permiso-ya-tiene': { p: { u: 'dramos', que: 'permiso', de: '2027-03-18', a: '2027-03-18', pago: 'Sí', mot: 'Trámite personal' }, tocar: true, titulo: 'Ya tenía permiso esos días' },
    'permiso-vino': { p: { u: 'aquispe', que: 'medico', de: '2027-02-22', a: '2027-02-24' }, tocar: true, titulo: 'Vino uno de esos días' },
    'permiso-guardado': { p: { u: 'aquispe', que: 'vacaciones', de: '2027-03-08', a: '2027-03-14' }, tocar: true, titulo: 'Permiso guardado' },
    'permiso': { abre: 4, titulo: 'Ver un permiso' },
    'permiso-cambiar': { abre: 5, cambia: true, titulo: 'Cambiar las fechas' },
    'permiso-anular': { abre: 3, anula: true, titulo: 'Anular un permiso' },
    'permiso-anulado': { abre: 3, anula: true, pon: { mot: 'Ya no lo necesita' }, tocar: true, titulo: 'Permiso anulado' },
    'permiso-mes-pagado': { p: { u: 'phuaman', que: 'medico', de: '2027-01-28', a: '2027-01-29' }, falto: true, titulo: 'De un mes ya pagado' },
    'feriados': { ver: 'feriados', titulo: 'Feriados del año' },
    'feriados-siguiente': { ver: 'feriados', anio: 2028, titulo: 'Feriados del año siguiente' },
    'feriado-nuevo': { fer: { f: '2027-04-23', n: 'Feriado por elecciones' }, titulo: 'Agregar un feriado' },
    'feriado-falta': { fer: {}, tocar: true, titulo: 'Agregar un feriado, faltan datos' },
    'feriado-guardado': { fer: { f: '2027-04-23', n: 'Feriado por elecciones' }, tocar: true, titulo: 'Feriado agregado' },
    'feriado-quitar': { quita: '2027-06-07', titulo: 'Quitar un feriado' },
    'jefa-horarios': { yo: 'pleon', titulo: 'Jefa de tienda, horarios' },
    'jefa-horario': { yo: 'pleon', h: 'aquispe', titulo: 'Jefa de tienda, un horario' },
    'jefa-permisos': { yo: 'pleon', ver: 'permisos', titulo: 'Jefa de tienda, permisos' },
    'jefa-permiso-nuevo': { yo: 'pleon', p: {}, titulo: 'Jefa de tienda, nuevo permiso' },
    'jefa-mi-permiso': { yo: 'pleon', abre: 6, titulo: 'Jefa de tienda, mi propio permiso' },
    'jefa-feriados': { yo: 'pleon', ver: 'feriados', titulo: 'Jefa de tienda, feriados' },
    'error': { error: true, titulo: 'No cargó' },
  };
  const cfg = abrirVista(VISTAS, 'horarios');
  const YO = USUARIOS.find((x) => x.u === (cfg.yo || 'rmedina')), PUEDE = (a) => permsDe(YO).has(`asistencia.${a}`), TODAS = YO.asig[0][1] === '*';
  $('#riel').innerHTML = riel(YO, PERFIL[YO.asig[0][0]].n, 'asistencia');
  // Entra el lunes y todavía no tiene horario
  CARAS['Nadia Mendoza'] = ['#C28A62', 'largo', '#2A1D17', 'placa-verde-suave'];
  COLABORADORES.push({ id: NUEVA, n: 'Nadia Mendoza', t: 'MIR', cargo: 'Vendedor', todo: true, entro: SEM.prox, vende: true, u: '', s: [] });

  const HOY1 = EL_DIA, MANANA = iso(dia(HOY1) + 1), lunesDe = (f) => iso(dia(f) - (semana(f) + 6) % 7), mas = (f, n) => iso(dia(f) + n), ix = (f) => (semana(f) + 6) % 7;
  const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'], REFRI = [[0, 'No tiene'], [45, '45 min'], [60, '1 hora']];
  const MAX = 48;                                                          // horas a la semana sin horas extra; lo confirma el contador
  let VER = cfg.ver || (cfg.p || cfg.abre ? 'permisos' : cfg.fer || cfg.quita ? 'feriados' : 'horarios'), TIE = TODAS ? '' : YO.asig[0][1], LUN = cfg.lun || SEM.esta, ANIO = cfg.anio || 2027, HECHO = '', VUELVE = '';
  const FERS = { 2027: { ...FERIADOS }, 2028: feriadosDe(2028) }, feriado = (f) => (FERS[f.slice(0, 4)] || {})[f];
  if (cfg.limpio) PERMISOS.length = 0;
  const de = (u) => COLABORADORES.find((c) => c.id === u), mio = (c) => c.n === YO.n, gente = () => COLABORADORES.filter((c) => !c.salio && (!TIE || c.t === TIE)), tiendas = () => TIE ? [TIE] : [...new Set(gente().map((c) => c.t))];

  // ---------- Horario con fecha de inicio: el anterior queda guardado (RF-ASI-01) ----------
  // Cada uno: { desde, solo, d } con d = 7 días de lunes a domingo, { e, s, ref, t } o null si descansa. solo = vale solo esa semana
  const semanaDe = (e, s, ref, libres, t) => DIAS.map((_, i) => libres.includes((i + 1) % 7) ? null : { e: h(e), s: h(s), ref, t });
  const HOR = Object.fromEntries(Object.entries(HORARIO).map(([u, [a, b, r, l]]) => [u, [{ desde: de(u).entro, d: semanaDe(a, b, r, l, de(u).t), quien: 'Rosa Medina' }]]));
  HOR.aquispe = [{ desde: '2026-08-03', d: semanaDe('13:00', '22:00', 60, [0], 'CEN'), quien: 'Rosa Medina' }, { desde: '2027-01-04', d: semanaDe('9:00', '18:00', 60, [0], 'CEN'), quien: 'Rosa Medina' }];
  HOR.lvargas.push({ desde: SEM.prox, solo: true, d: semanaDe('10:00', '19:00', 60, [0], 'CEN'), quien: 'Rosa Medina' });
  const NOMARCA = {};
  const rige = (u, f) => { const xs = (HOR[u] || []).filter((x) => x.desde <= f); return xs.filter((x) => x.solo && lunesDe(x.desde) === lunesDe(f)).pop() || xs.filter((x) => !x.solo).pop(); };
  const permisoDe = (u, f, menos) => PERMISOS.find((p) => p.u === u && p.id !== menos && p.de <= f && f <= p.a);
  const trabaja = (u, f) => { const r = rige(u, f); return r && !feriado(f) ? r.d[ix(f)] : null; };
  const QUE = { vacaciones: ['Vacaciones', 'sol'], medico: ['Descanso médico', 'corazon'], permiso: ['Permiso', 'fecha'] };
  const de_a = (x) => `${hora(x.e)} a ${hora(x.s)}`, REFT = (r) => r ? r === 60 ? '1 hora' : `${r} minutos` : 'No tiene';

  // ---------- La semana ----------
  const nav = (t, k, d1, d2, fin = '') => `<header class="dia-t__c">${bola('atras', d1, `data-${k}="-1"`, 'bola--lisa')}<h2>${t}</h2>${bola('atras', d2, `data-${k}="1"`, 'bola--lisa bola--sig')}${fin}</header>`;
  const entre = (a, b) => `${Number(a.slice(8))}${a.slice(0, 7) === b.slice(0, 7) ? '' : ` de ${delMes(a)}`} al ${diaMes(b)}`;
  function filaSem(c) {
    const fs = DIAS.map((_, i) => mas(LUN, i)), xs = [];
    const una = (f) => { if (f < c.entro) return ['antes', '']; if (NOMARCA[c.id]) return ['no', 'No marca asistencia'];
      const p = permisoDe(c.id, f), r = rige(c.id, f); if (p) return ['per', QUE[p.que][0], QUE[p.que][1]]; if (!r) return ['falta', 'Falta su horario']; if (feriado(f)) return ['fer', 'Feriado'];
      const x = r.d[ix(f)]; return x ? [r.solo ? 'solo' : 'va', de_a(x), '', x.t !== c.t ? SUCURSALES[x.t] : ''] : ['libre', 'Descansa']; };
    fs.forEach((f) => { const u = una(f), ant = xs[xs.length - 1]; if (ant && ant.u.join() === u.join()) ant.n += 1; else xs.push({ u, n: 1 }); });
    const dibuja = ({ u: [k, t, i, tienda], n }) => k === 'antes' ? `<td colspan="${n}"></td>` : `<td colspan="${n}"><span class="tra tra--${k}">${i ? linea(ICONOS[i]) : ''}${tienda ? linea(ICONOS.tienda) : ''}<b>${n === 1 && t === QUE.medico[0] ? 'Médico' : t}</b>${tienda ? n > 1 ? ` en ${tienda}` : `<span class="sr">en ${tienda}</span>` : ''}${k === 'solo' && n > 2 ? ' solo esta semana' : ''}</span></td>`;
    return `<tr><th scope="row"><button type="button" data-h="${c.id}" aria-label="Horario de ${c.n}">${cara(c.n)}${nombre(c)}</button></th>${xs.map(dibuja).join('')}</tr>`;
  }
  const sinHorario = () => PUEDE('horarios') ? gente().filter((c) => !HOR[c.id] && !NOMARCA[c.id]) : [];
  const verHorarios = () => {
    const fs = DIAS.map((_, i) => mas(LUN, i)), xs = sinHorario(), hay = gente().filter((c) => c.entro <= fs[6]);
    return `${xs.length && !HECHO ? xs.map((c) => `<div class="falta-h" role="note">${cara(c.n)}<span><b>${c.n}</b> entra el ${fechaDe(c.entro)} y no tiene horario.</span><button class="btn btn--pri" type="button" data-poner="${c.id}">Poner horario</button></div>`).join('') : ''}
      <section class="hoja" aria-label="La semana">${nav(LUN === SEM.esta ? `Esta semana, ${entre(LUN, fs[6])}` : `Semana del ${entre(LUN, fs[6])}`, 'sem', 'Semana anterior', 'Semana siguiente', LUN === SEM.esta ? '' : '<button class="btn btn--sec" type="button" data-esta>Ir a esta semana</button>')}
      <div class="sem"><table><thead><tr><th scope="col"><span class="sr">Persona</span></th>${fs.map((f, i) => `<th scope="col"${f === HOY1 ? ' class="hoy"' : ''}><b>${DIAS[i]} ${Number(f.slice(8))}</b>${f === HOY1 ? 'Hoy' : feriado(f) || ''}</th>`).join('')}</tr></thead>
      <tbody>${tiendas().map((t) => `${tiendas().length > 1 ? `<tr class="sem__s"><th scope="rowgroup" colspan="8">${SUCURSALES[t]}</th></tr>` : ''}${hay.filter((c) => c.t === t).map(filaSem).join('')}`).join('')}</tbody></table></div></section>`;
  }

  // ---------- Permisos: cinco semanas y cada persona en su línea ----------
  const N = 35, px = (n) => `${(n / N * 100).toFixed(3)}%`;
  const cuantos = (p) => dia(p.a) - dia(p.de) + 1, dias = (n) => plural(n, 'día', 'días');
  function barraP(p) {
    const i = Math.max(0, dia(p.de) - dia(LUN)), j = Math.min(N, dia(p.a) - dia(LUN) + 1), n = j - i, [t, ic] = QUE[p.que], corto = n < 8;
    return `<button class="pb${dia(p.de) < dia(LUN) ? ' pb--viene' : ''}${dia(p.a) >= dia(LUN) + N ? ' pb--sigue' : ''}${corto ? ` pb--corto${i > N - 12 ? ' pb--fin' : ''}` : ''}" type="button" data-p="${p.id}" style="left:${px(i)};width:${px(n)}" aria-label="${t} de ${de(p.u).n}, ${rango(p)}">${linea(ICONOS[ic])}<span><b>${t}</b>, ${dias(cuantos(p))}</span></button>`;
  }
  const rango = (p) => p.de === p.a ? fechaDe(p.de) : `del ${entre(p.de, p.a)}`;
  const verPermisos = () => {
    const fin = mas(LUN, N - 1), van = PERMISOS.filter((p) => p.de <= fin && p.a >= LUN && gente().includes(de(p.u))), quienes = gente().filter((c) => van.some((p) => p.u === c.id)), hoy = dia(HOY1) - dia(LUN);
    return `<section class="hoja" aria-label="Permisos">${nav(`Del ${entre(LUN, fin)}`, 'cinco', 'Semanas anteriores', 'Semanas siguientes', LUN === SEM.esta ? '' : '<button class="btn btn--sec" type="button" data-esta>Ir a esta semana</button>')}
      ${van.length ? `<div class="pl"><div class="pl__r" aria-hidden="true">${hoy >= 0 && hoy < N ? `<em style="left:${px(hoy)};width:${px(1)}"></em>` : ''}${[0, 7, 14, 21, 28].map((n) => `<i style="left:${px(n)}"></i>`).join('')}</div><div class="pl__e" aria-hidden="true">${[0, 7, 14, 21, 28].map((n) => `<span style="left:${px(n)}">${n === hoy ? 'Hoy' : `Lunes ${Number(mas(LUN, n).slice(8))}`}</span>`).join('')}</div>
        ${tiendas().filter((t) => quienes.some((c) => c.t === t)).map((t) => `${TODAS && !TIE ? `<h3>${SUCURSALES[t]}</h3>` : ''}${quienes.filter((c) => c.t === t).map((c) => `<div class="pl__f">${cara(c.n)}${nombre(c)}<div class="pl__b">${van.filter((p) => p.u === c.id).map(barraP).join('')}</div></div>`).join('')}`).join('')}</div>`
        : `<div class="vacio"><span class="bola bola--suave">${linea(ICONOS.fecha)}</span><h2>Nadie tiene permiso en estas semanas</h2><p>Las vacaciones y los descansos médicos también se anotan aquí.</p></div>`}</section>`;
  }

  // ---------- Feriados ----------
  const verFeriados = () => {
    const xs = Object.entries(FERS[ANIO]).sort(([a], [b]) => a < b ? -1 : 1), puede = PUEDE('horarios');
    const uno = ([f, n]) => { const ya = f <= HOY1, t = `<span class="hojita">${Number(f.slice(8))}</span><span>${n}<small>${mayus(DIASEM[semana(f)])}</small></span>`; return puede && !ya ? `<button class="fd" type="button" data-f="${f}">${t}</button>` : `<div class="fd${ya ? ' fd--ya' : ''}">${t}</div>`; };
    return `<section class="hoja" aria-label="Feriados del año"><header class="dia-t__c">${bola('atras', 'Año anterior', `data-anio="-1"${ANIO === 2027 ? ' disabled' : ''}`, 'bola--lisa')}<h2>${ANIO}</h2>${bola('atras', 'Año siguiente', `data-anio="1"${ANIO === 2028 ? ' disabled' : ''}`, 'bola--lisa bola--sig')}</header>
      <div class="anio">${MESES.map((m, i) => { const ms = xs.filter(([f]) => Number(f.slice(5, 7)) === i + 1); return `<section><h3>${mayus(m)}</h3>${ms.length ? ms.map(uno).join('') : '<p>Sin feriados</p>'}</section>`; }).join('')}</div></section>`;
  }

  function pintar(enfocar) {
    const b = { horarios: '', permisos: PUEDE('resolver') ? '<button class="btn btn--pri" type="button" data-nuevo>Nuevo permiso</button>' : '', feriados: PUEDE('horarios') ? '<button class="btn btn--pri" type="button" data-feriado>Agregar feriado</button>' : '' }[VER];
    $('#main').innerHTML = `<header class="head"><h1>Asistencia${TODAS ? '' : ` de ${SUCURSALES[TIE]}`}</h1>${ASI.partes(VER, ['horarios', 'permisos', 'feriados'], YO.u)}<div class="head__acts">${TODAS && VER !== 'feriados' ? `<span class="sel"><select id="tie" aria-label="Tienda"><option value="">Todas las tiendas</option>${['CEN', 'MIR'].map((k) => `<option value="${k}"${k === TIE ? ' selected' : ''}>${SUCURSALES[k]}</option>`).join('')}</select></span>` : ''}${b}</div></header>
      ${HECHO ? `<p class="hecho" role="status">${linea(ICONOS.listo)}${HECHO}</p>` : ''}
      ${cfg.error ? `<section class="panel">${vacio('sinRed', 'No pudimos cargar los horarios', 'Revisa la conexión y vuelve a intentar.', '<button class="btn btn--pri" type="button" data-reintentar>Volver a intentar</button>')}</section>` : { horarios: verHorarios, permisos: verPermisos, feriados: verFeriados }[VER]()}`;
    const x = enfocar && $(enfocar); if (x) x.focus();
  }
  const abrirDlg = (html, foco) => { $('#dlg').innerHTML = html; $('#dlg').hidden = false; $('#main').inert = $('#riel').inert = true; const el = $(foco || 'h2', $('#dlg')); if (el) { if (el.matches('h2')) el.tabIndex = -1; el.focus(); } };
  const cerrar = () => { $('#dlg').hidden = true; $('#main').inert = $('#riel').inert = false; E = null; const b = $(VUELVE); if (b) b.focus(); };
  const listo = (t) => { HECHO = t; const v = VUELVE; cerrar(); pintar(v); if (!$(v)) { const b = $('#main .hoja button'); if (b) b.focus(); } };
  const acciones = (ok, otra = '') => `<div class="dialog__acts"><button class="btn btn--pri" type="button" data-guardar>${ok}</button><button class="btn btn--sec" type="button" data-cerrar>Cancelar</button>${otra}</div>`;

  // ---------- Cambiar un horario ----------
  // E = { tipo: 'hor', c, d: 7 días con el texto como se escribe, sel: null (toda la semana) o los días tocados, vale, marca, mot, otro }
  let E = null;
  // Una semana que ya pasó no se cambia: el cambio empieza mañana
  const desdeDe = (c) => [LUN > HOY1 ? LUN : MANANA, c.entro].sort()[1], horasDe = (d) => d.reduce((s, x) => { const a = x.va && lee(x.e), b = x.va && lee(x.s); return x.va && a != null && b != null && b > a ? s + b - a - x.ref : s; }, 0) / 60;
  function abrirHor(u) {
    const c = de(u), r = rige(u, desdeDe(c) > HOY1 ? desdeDe(c) : HOY1); VUELVE = `[data-h="${u}"]`;
    if (!PUEDE('horarios')) return verHor(c);
    E = { tipo: 'hor', c, nuevo: !HOR[u], marca: !NOMARCA[u], mot: '', otro: '', vale: HOR[u] ? '' : 'siempre', sel: null, d: DIAS.map((_, i) => { const x = r && r.d[i]; return x ? { va: true, e: hora(x.e), s: hora(x.s), ref: x.ref, t: x.t } : { va: !r && i < 6, e: '', s: '', ref: 60, t: c.t }; }) };
    ventHor();
  }
  const tocados = () => E.sel ? E.sel : DIAS.map((_, i) => i).filter((i) => E.d[i].va && !pasado(i)), sem1 = () => LUN < SEM.esta ? SEM.esta : LUN, pasado = (i) => E.vale === 'solo' && mas(sem1(), i) < desdeDe(E.c);
  const comun = (k) => { const xs = [...new Set(tocados().map((i) => E.d[i]).filter((x) => x.va).map((x) => x[k]))]; return xs.length === 1 ? xs[0] : null; };
  const malDia = (x) => { if (!x.va) return ['', '']; const a = lee(x.e), b = lee(x.s); return [a == null ? 'Escríbela así: 9:00.' : '', b == null ? 'Escríbela así: 18:00.' : a != null && b <= a ? `Entra a las ${hora(a)}. La salida va después.` : '']; };
  const MOTNO = ['Trabaja fuera de la tienda', 'No tiene horario fijo'];
  const diaMalo = () => E.d.findIndex((x, i) => !pasado(i) && malDia(x).some(Boolean));
  function faltaHor() {
    if (!E.marca) return ASI.faltaMotivo(E);
    const i = diaMalo();
    return [['e', i < 0 ? '' : malDia(E.d[i])[0]], ['s', i < 0 ? '' : malDia(E.d[i])[1]], ['dias', E.d.some((x) => x.va) ? '' : 'Elige al menos un día de trabajo.'], ['vale', E.vale ? '' : 'Elige una.']];
  }
  // Si la hora mala es de otro día, su frase no sale aquí: ese día queda marcado en la semana
  function marcaHor(xs) {
    const i = E.marca ? diaMalo() : -1, otro = i >= 0 && E.sel && !E.sel.includes(i);
    marcarFaltas(xs.map(([id, t]) => [id, otro && (id === 'e' || id === 's') ? '' : t]));
    if (xs.some(([id]) => id === 'e' || id === 's')) $$('#dlg [data-t]').forEach((b) => { const x = Number(b.dataset.t); b.classList.toggle('mal', !pasado(x) && malDia(E.d[x]).some(Boolean)); });
  }
  const totalHor = () => { const n = horasDe(E.d), l = E.d.filter((x) => !x.va).length; return n ? n > MAX ? `<p class="nota total" role="note"><b>${String(n).replace('.', ',')} horas a la semana.</b> Pasa de ${MAX}: lo demás se paga como horas extra.</p>` : `<p class="total"><b>${String(n).replace('.', ',')} horas a la semana</b>, sin contar el refrigerio.${l ? '' : ' No tiene día de descanso.'}</p>` : ''; };
  const tile = (i) => { const x = E.d[i], on = E.sel && E.sel.includes(i); return `<button type="button" data-t="${i}" class="${x.va ? '' : 'libre'}" aria-pressed="${!!on}"${pasado(i) ? ' disabled' : ''}><b>${DIAS[i]}</b>${x.va ? `${x.e || 'Falta'}<span>${x.s ? `a ${x.s}` : ''}</span>${x.t !== E.c.t ? `<small>${SUCURSALES[x.t]}</small>` : ''}` : 'Descansa'}</button>`; };
  function ventHor(foco) {
    const { c } = E, xs = tocados(), va = E.sel ? xs.some((i) => E.d[i].va) : true, desde = desdeDe(c), t = E.nuevo ? `Horario de ${nombre(c)}` : `Cambiar el horario de ${nombre(c)}`, v = (k) => esc(comun(k) ?? '');
    const campo = (id, txt, ej) => `<label class="campo campo--h"><span class="campo__label">${txt}</span><input type="text" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="${comun(id) === null && xs.length ? 'Varía' : ej}" data-campo="${id}" aria-describedby="falta-${id}" value="${v(id)}">${aviso(id)}</label>`;
    abrirDlg(`<div class="dialog hv" role="dialog" aria-modal="true" aria-label="${t}"><div class="hv__c">${cara(c.n)}<div><h2>${t}</h2><p>${desde === MANANA ? 'Empieza mañana, ' : 'Empieza el '}${fechaDe(desde)}.</p></div>${E.nuevo ? '' : '<button class="btn btn--sec" type="button" data-antes>Horarios anteriores</button>'}</div>
      ${E.nuevo ? tog('Marca su asistencia', E.marca, 'data-marca') : ''}
      ${E.marca ? `<div class="campo"><div class="dias" role="group" aria-label="Días que quieres cambiar" data-campo="dias" aria-describedby="falta-dias"><button type="button" class="toda" data-toda aria-pressed="${!E.sel}"><b>Toda la semana</b></button>${DIAS.map((_, i) => tile(i)).join('')}</div>${aviso('dias')}</div>
        <div class="hv__f">${E.sel ? pide('va', xs.length === 1 ? `El ${DIAS[xs[0]].toLowerCase()}` : 'Esos días', [['Sí', 'Trabaja'], ['No', 'Descansa']], va ? 'Sí' : 'No') : ''}${va ? `${campo('e', 'Entra', '9:00')}${campo('s', 'Sale', '18:00')}${E.sel ? '<i class="corta"></i>' : ''}${pide('ref', 'Refrigerio', REFRI.map(([k, x]) => [String(k), x]), String(comun('ref')))}<label class="campo"><span class="campo__label">Tienda</span><span class="sel"><select data-campo="t">${comun('t') ? '' : '<option value="">Varía</option>'}${Object.entries(SUCURSALES).filter(([k]) => k !== 'SIS').map(([k, x]) => `<option value="${k}"${k === comun('t') ? ' selected' : ''}>${x}</option>`).join('')}</select></span></label>` : ''}</div>
        <div data-total>${totalHor()}</div>
        ${E.nuevo ? '' : pide('vale', '¿Hasta cuándo?', [['siempre', 'De ahí en adelante'], ['solo', `Solo ${sem1() === SEM.esta ? 'esta' : 'esa'} semana`]], E.vale)}` : ASI.pideMotivo(E, '¿Por qué no marca?', MOTNO)}
      ${acciones('Guardar horario')}</div>`, foco);
    esperar($('#dlg [data-guardar]'), faltaHor, E, marcaHor);
  }
  function guardaHor() {
    const f = faltaHor(), i = E.marca ? diaMalo() : -1; if (i >= 0 && E.sel && !E.sel.includes(i)) { E.sel = null; ventHor(); }      // el error está en otro día: se muestra toda la semana
    if (f.some(([, x]) => x)) { sinFaltas(f); marcaHor(f); return; }
    const { c } = E; if (!E.marca) { NOMARCA[c.id] = ASI.porque(E); return listo(`Guardado: ${nombre(c)} no marca asistencia.`); }
    delete NOMARCA[c.id]; const desde = desdeDe(c);
    (HOR[c.id] = HOR[c.id] || []).push({ desde, solo: E.vale === 'solo', quien: YO.n, d: E.d.map((x) => x.va ? { e: lee(x.e), s: lee(x.s), ref: x.ref, t: x.t } : null) });
    HOR[c.id].sort((a, b) => a.desde < b.desde ? -1 : 1); listo(`Horario de ${nombre(c)} guardado${E.vale === 'solo' ? ' solo por esa semana' : `. Vale desde el ${fechaDe(desde)}`}. Ya le avisamos.`);
  }
  // En palabras: «Lunes a sábado, 9:00 a 18:00»
  function enPalabras(d) {
    const xs = []; d.forEach((x, i) => { const k = x ? `${de_a(x)}${x.t}` : '', a = xs[xs.length - 1]; if (a && a.k === k) a.b = i; else xs.push({ k, x, a: i, b: i }); });
    return xs.filter((y) => y.x).map((y) => `${DIAS[y.a]}${y.a === y.b ? '' : ` ${y.b - y.a === 1 ? 'y' : 'a'} ${DIAS[y.b].toLowerCase()}`}, ${de_a(y.x)}`).join('<br>');
  }
  const listaHor = (c) => `<ul class="antes">${[...HOR[c.id]].reverse().map((x) => { const sig = HOR[c.id].filter((y) => !y.solo && y.desde > x.desde)[0]; return `<li><b>${x.solo ? `Solo la semana del ${entre(lunesDe(x.desde), mas(lunesDe(x.desde), 6))}` : x === rige(c.id, HOY1) ? `Desde el ${diaMes(x.desde)} de ${x.desde.slice(0, 4)}, el de ahora` : `Del ${diaMes(x.desde)}${sig ? ` de ${x.desde.slice(0, 4)} al ${diaMes(mas(sig.desde, -1))} de ${mas(sig.desde, -1).slice(0, 4)}` : ` de ${x.desde.slice(0, 4)} en adelante`}`}</b>${enPalabras(x.d)}</li>`; }).join('')}</ul>`;
  function verHor(c) {
    const r = rige(c.id, HOY1), l = DIAS.filter((_, i) => !r.d[i]).map((x) => x.toLowerCase()), x = r.d.find(Boolean);
    abrirDlg(caja(`Horario de ${nombre(c)}`, `<dl class="datos">${dato('hora', 'Trabaja', enPalabras(r.d))}${dato('sol', 'Descansa', mayus(lista(l)))}${dato('pausar', 'Refrigerio', REFT(x.ref))}${dato('fecha', 'Desde', `${diaMes(r.desde)} de ${r.desde.slice(0, 4)}`)}</dl><p class="nota" role="note">Los horarios los cambia recursos humanos.</p><div class="dialog__acts"><button class="btn btn--pri" type="button" data-cerrar>Cerrar</button></div>`));
  }

  // ---------- Calendario para tocar ----------
  function calendario(m, a, b, no = () => false) {
    const p = `${m}-01`, n = dia(mas(p, 32).slice(0, 8) + '01') - dia(p), hueco = ix(p);
    return `<div class="cal__c">${bola('atras', 'Mes anterior', 'data-cal="-1"', 'bola--lisa')}<b aria-live="polite">${mayus(delMes(p))} de ${m.slice(0, 4)}</b>${bola('atras', 'Mes siguiente', 'data-cal="1"', 'bola--lisa bola--sig')}</div>
      <div class="cal" role="group" aria-label="Días" data-campo="dias" aria-describedby="falta-dias">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x) => `<span aria-hidden="true">${x}</span>`).join('')}${Array.from({ length: n }, (_, i) => { const f = mas(p, i), en = a && a <= f && f <= b; return `<button type="button" data-c="${f}" aria-label="${fechaDe(f)}${feriado(f) ? `, ${feriado(f)}` : ''}" aria-pressed="${!!en}" class="${[en && 'en', f === a && 'pri', f === b && 'ult', feriado(f) && 'fer'].filter(Boolean).join(' ')}"${i ? '' : ` style="grid-column:${hueco + 1}"`}${no(f) ? ' disabled' : ''}>${i + 1}</button>`; }).join('')}</div>`;
  }
  const giraCal = (n) => { E.m = mas(`${E.m}-01`, n > 0 ? 32 : -1).slice(0, 7); vent(`[data-cal="${n}"]`); };

  // ---------- Un permiso ----------
  // E = { tipo: 'per', id, u, que, de, a, medio (falta tocar el último día), pago, mot, otro, m }
  const MOTPER = ['Trámite personal', 'Motivo familiar', 'Estudios'], MOTANULA = ['Ya no lo necesita', 'Se anotó por error'];
  const puedeDar = () => gente().filter((c) => !mio(c) && HOR[c.id]);
  // ¿Vino ese día? Hoy, lo que ya marcó; antes, todo día de trabajo sin otra cosa anotada
  const vino = (u, f) => { if (f > HOY1) return false; const x = (DISTINTO[u] || {})[f] || {}; if (f === HOY1) return !!HOY_MARCO[u]; return !!trabaja(u, f) && x.e !== '' && f >= de(u).entro; };
  const enDias = () => { const xs = []; for (let f = E.de; f && f <= E.a; f = mas(f, 1)) xs.push(f); return xs; };
  const vuelve = () => { let f = mas(E.a, 1), n = 0; while (!trabaja(E.u, f) && n < 14) { f = mas(f, 1); n += 1; } return f; };
  function abrirPer(x, foco) { E = { tipo: 'per', u: '', que: '', de: '', a: '', pago: '', mot: '', otro: '', ...x }; E.m = (E.de || HOY1).slice(0, 7); vent(foco); }
  function faltaPer() {
    const ya = E.u && E.de && enDias().map((f) => permisoDe(E.u, f, E.id)).find(Boolean), v = E.u && enDias().find((f) => vino(E.u, f)), c = E.u && de(E.u);
    return [['quien', E.u ? '' : 'Elige a la persona.'], ['dias', !E.de ? 'Toca los días en el calendario.' : ya ? `${nombre(c)} ya tiene ${QUE[ya.que][0].toLowerCase()} ${rango(ya)}.` : v ? `${nombre(c)} vino el ${fechaDe(v)}. Ese día no puede ir.` : ''], ['que', E.que ? '' : 'Elige una.'],
      ...(E.que === 'permiso' ? [['pago', E.pago ? '' : 'Elige una.'], ...ASI.faltaMotivo(E)] : [])];
  }
  const bajoCal = () => E.medio ? 'Si es más de un día, toca también el último.' : !E.de ? 'Toca el primer día y después el último.' : `<b>${mayus(dias(cuantos(E)))}</b>, ${rango(E)}.${E.u ? ` Vuelve el ${fechaDe(vuelve())}.` : ''}`;
  // Una sola frase, la que más importa: mes pagado, u otra persona de la tienda que falta esos días
  function avisoPer() {
    if (!E.de || !E.u) return ''; if (E.de <= PAGADO) return `${mayus(delMes(E.de))} ya se pagó: el cambio irá en el pago de ${delMes(HOY1)}.`;
    const o = PERMISOS.filter((p) => p.u !== E.u && p.id !== E.id && de(p.u).t === de(E.u).t && p.de <= E.a && p.a >= E.de)[0]; if (!o) return '';
    const a = [o.de, E.de].sort()[1], b = [o.a, E.a].sort()[0]; return `${mayus(rango({ de: a, a: b }))} también falta ${nombre(de(o.u))}.`;
  }
  function vent(foco) {
    if (E.tipo === 'fer') return ventFer(foco); const t = E.id ? 'Cambiar permiso' : 'Nuevo permiso', av = avisoPer();
    abrirDlg(`<div class="dialog pv" role="dialog" aria-modal="true" aria-label="${t}"><div class="pv__c">${calendario(E.m, E.de, E.a)}<p class="pv__t">${bajoCal()}</p><p class="pv__t falta" id="falta-dias" role="alert" hidden></p></div><div class="pv__d"><h2>${t}</h2>
      ${E.id ? `<p class="pv__q">${cara(de(E.u).n)}${de(E.u).n}</p>` : `<label class="campo"><span class="campo__label">¿Para quién?</span><span class="sel"><select data-campo="quien" aria-describedby="falta-quien"><option value="">Elige a la persona</option>${tiendas().map((k) => `<optgroup label="${SUCURSALES[k]}">${puedeDar().filter((c) => c.t === k).map((c) => `<option value="${c.id}"${c.id === E.u ? ' selected' : ''}>${c.n}</option>`).join('')}</optgroup>`).join('')}</select></span>${aviso('quien')}</label>`}${pide('que', '¿Qué es?', Object.entries(QUE).map(([k, [x, i]]) => [k, x, i]), E.que)}
      ${E.que === 'permiso' ? `${pide('pago', '¿Se le paga?', [['Sí', 'Sí'], ['No', 'No']], E.pago)}${ASI.pideMotivo(E, '¿Por qué?', MOTPER)}` : ''}
      ${av ? `<p class="nota" role="note">${av}</p>` : ''}${acciones(E.id ? 'Guardar cambios' : 'Guardar permiso')}</div></div>`, foco);
    esperar($('#dlg [data-guardar]'), faltaPer, E, marcaCal); ocultaBajo();
  }
  // El aviso del calendario ocupa el lugar de la frase de los días
  const ocultaBajo = () => { const f = $('#falta-dias'), p = $('.pv__t:not(.falta)'); if (p && f && f.matches('.pv__t')) p.hidden = !f.hidden; };
  const marcaCal = (xs) => { marcarFaltas(xs); ocultaBajo(); };
  function guardaPer() {
    const f = faltaPer(), ok = sinFaltas(f), mal = f.find(([, x]) => x); ocultaBajo(); if (!ok) { const b = mal[0] === 'dias' && E.de && $(`[data-c="${E.de}"]`); if (b) b.focus(); return; }
    const c = de(E.u), x = { u: E.u, que: E.que, de: E.de, a: E.a, pago: E.que !== 'permiso' || E.pago === 'Sí', mot: E.que === 'permiso' ? ASI.porque(E) : '', quien: YO.n, f: HOY1 };
    if (E.id) Object.assign(PERMISOS.find((p) => p.id === E.id), x); else PERMISOS.push({ id: Math.max(0, ...PERMISOS.map((p) => p.id)) + 1, ...x });
    if (E.a < LUN || E.de > mas(LUN, N - 1)) LUN = lunesDe(E.de); listo(`${QUE[E.que][0]} de ${nombre(c)} ${E.que === 'vacaciones' ? 'guardadas' : 'guardado'}, ${rango(E)}. Ya le avisamos.`);
  }
  function verPer(id) {
    const p = PERMISOS.find((x) => x.id === id), c = de(p.u), puede = PUEDE('resolver') && !mio(c), t = `${QUE[p.que][0]} de ${nombre(c)}`; E = { tipo: 'ver', id, ...p, m: p.de.slice(0, 7) }; VUELVE = `[data-p="${id}"]`;
    abrirDlg(`<div class="dialog pv" role="dialog" aria-modal="true" aria-label="${t}"><div class="pv__c">${calendario(E.m, p.de, p.a, () => true).replace(/<button class="bola[^>]*>.*?<\/button>/g, '')}</div><div class="pv__d"><h2>${t}</h2><dl class="datos">${dato('fecha', 'Días', mayus(rango(p)), dias(cuantos(p)))}${dato('tienda', 'Vuelve', mayus(fechaDe(vuelve())))}${dato('recibo', 'Se le paga', p.pago ? 'Sí' : 'No')}${p.mot ? dato('leads', 'Motivo', p.mot) : ''}${dato('persona', 'Lo anotó', p.quien, diaMes(p.f))}</dl>
      ${mio(c) ? '<p class="nota" role="note">Tus permisos los ve recursos humanos.</p>' : ''}<div class="dialog__acts"><button class="btn btn--pri" type="button" data-cerrar>Cerrar</button>${puede ? '<button class="btn btn--sec" type="button" data-cambiar>Cambiar</button><button class="btn btn--sec" type="button" data-anular>Anular</button>' : ''}</div></div></div>`);
  }
  function anular(foco) {
    const p = PERMISOS.find((x) => x.id === E.id), c = de(p.u); if (E.tipo !== 'anula') { E = { tipo: 'anula', id: p.id, mot: '', otro: '' }; }
    abrirDlg(caja(`¿Anular ${{ vacaciones: 'las vacaciones', medico: 'el descanso médico', permiso: 'el permiso' }[p.que]} de ${nombre(c)}?`, `<p>${mayus(rango(p))}, ${nombre(c)} trabajará en su horario de siempre.</p>${ASI.pideMotivo(E, '¿Por qué?', MOTANULA)}${acciones('Anular permiso')}`), foco);
    esperar($('#dlg [data-guardar]'), () => ASI.faltaMotivo(E), E);
  }

  // ---------- Un feriado ----------
  function ventFer(foco) {
    const t = 'Agregar feriado';
    abrirDlg(`<div class="dialog pv pv--fer" role="dialog" aria-modal="true" aria-label="${t}"><div class="pv__c">${calendario(E.m, E.f, E.f, (f) => f <= HOY1 || !!feriado(f))}<p class="pv__t">${E.f ? `<b>${mayus(fechaDe(E.f))}</b> de ${E.f.slice(0, 4)}` : 'Toca el día. Los que ya son feriado tienen un punto.'}</p><p class="pv__t falta" id="falta-dias" role="alert" hidden></p></div><div class="pv__d"><h2>${t}</h2>
      <label class="campo"><span class="campo__label">Nombre</span><input type="text" autocomplete="off" maxlength="60" data-campo="nom" aria-describedby="falta-nom" value="${esc(E.n || '')}">${aviso('nom')}</label><p class="nota" role="note">Vale para todas las tiendas. Quien trabaje ese día tendrá un pago mayor.</p>${acciones('Agregar feriado')}</div></div>`, foco);
    esperar($('#dlg [data-guardar]'), faltaFer, E, marcaCal); ocultaBajo();
  }
  const faltaFer = () => [['dias', E.f ? '' : 'Toca el día en el calendario.'], ['nom', (E.n || '').trim() ? '' : 'Escribe el nombre.']];
  function quitar(f) { E = { tipo: 'quita', f }; VUELVE = `[data-f="${f}"]`;
    abrirDlg(caja(`¿Quitar el feriado del ${diaMes(f)}?`, `<p>${feriado(f)}. Ese día quedará como un ${DIASEM[semana(f)]} normal para todas las tiendas.</p><div class="dialog__acts"><button class="btn btn--pri" type="button" data-guardar>Quitar feriado</button><button class="btn btn--sec" type="button" data-cerrar>Dejarlo</button></div>`)); }

  function guardar() {
    if (E.tipo === 'hor') return guardaHor(); if (E.tipo === 'per') return guardaPer();
    if (E.tipo === 'anula') { if (!sinFaltas(ASI.faltaMotivo(E))) return; const i = PERMISOS.findIndex((p) => p.id === E.id), [p] = PERMISOS.splice(i, 1); return listo(`${QUE[p.que][0]} de ${nombre(de(p.u))} ${p.que === 'vacaciones' ? 'anuladas' : 'anulado'}. Ya le avisamos.`); }
    if (E.tipo === 'fer') { const ok = sinFaltas(faltaFer()); ocultaBajo(); if (!ok) return; FERS[E.f.slice(0, 4)][E.f] = E.n.trim(); ANIO = Number(E.f.slice(0, 4)); VUELVE = `[data-f="${E.f}"]`; return listo(`Feriado del ${diaMes(E.f)} agregado.`); }
    if (E.tipo === 'quita') { const f = E.f; delete FERS[f.slice(0, 4)][f]; return listo(`El ${diaMes(f)} ya no es feriado.`); }
  }

  // ---------- Eventos ----------
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.closest('.proto')) return; const d = b.dataset;
    if ('cerrar' in d) return cerrar();
    if ('guardar' in d) return guardar();
    if ('t' in d) { const i = Number(d.t); E.sel = E.sel ? E.sel.includes(i) ? E.sel.filter((x) => x !== i) : [...E.sel, i].sort() : [i]; if (!E.sel.length) E.sel = null; return ventHor(`[data-t="${i}"]`); }
    if ('toda' in d) { E.sel = null; return ventHor('[data-toda]'); }
    if ('antes' in d) { const { c } = E; return abrirDlg(caja(`Horarios de ${nombre(c)}`, `${listaHor(c)}<div class="dialog__acts"><button class="btn btn--pri" type="button" data-volver>Volver</button></div>`)); }
    if ('volver' in d) return ventHor('[data-antes]');
    if ('cal' in d) return giraCal(Number(d.cal));
    if ('c' in d) { const f = d.c; if (E.tipo === 'fer') { E.f = f; } else if (E.medio && f > E.de) { E.a = f; E.medio = false; } else { E.medio = !(E.medio && f === E.de); E.de = E.a = f; } return vent(`[data-c="${f}"]`); }
    if ('cambiar' in d) { const p = PERMISOS.find((x) => x.id === E.id); return abrirPer({ ...p, pago: p.pago ? 'Sí' : 'No', ...(p.mot && !MOTPER.includes(p.mot) ? { mot: ASI.OTRO, otro: p.mot } : {}) }); }
    if ('anular' in d) return anular();
    const abre = 'h' in d || 'poner' in d || 'p' in d || 'nuevo' in d || 'feriado' in d || 'f' in d; if (HECHO) { HECHO = ''; if (abre) pintar(); }
    if ('h' in d) return abrirHor(d.h);
    if ('poner' in d) { LUN = lunesDe(de(d.poner).entro); pintar(); return abrirHor(d.poner); }
    if ('p' in d) return verPer(Number(d.p));
    if ('nuevo' in d) { VUELVE = '[data-nuevo]'; return abrirPer({}); }
    if ('feriado' in d) { VUELVE = '[data-feriado]'; E = { tipo: 'fer', m: `${ANIO}-${ANIO === 2027 ? '02' : '01'}` }; return ventFer(); }
    if ('f' in d) return quitar(d.f);
    if ('sem' in d) { LUN = mas(LUN, 7 * Number(d.sem)); pintar(`[data-sem="${d.sem}"]`); }
    else if ('cinco' in d) { LUN = mas(LUN, 28 * Number(d.cinco)); pintar(`[data-cinco="${d.cinco}"]`); }
    else if ('esta' in d) { LUN = SEM.esta; pintar('.hoja .bola'); }
    else if ('anio' in d) { ANIO += Number(d.anio); pintar('[data-anio]:not(:disabled)'); }
    else if ('ver' in d) { VER = d.ver; LUN = SEM.esta; pintar(`[data-ver="${d.ver}"]`); }
    else if ('reintentar' in d) { cfg.error = false; pintar(); }
  });
  document.addEventListener('input', (e) => {
    const x = e.target, k = x.dataset.campo; if (!E || !k) return;
    if (E.tipo === 'hor' && (k === 'e' || k === 's')) { tocados().forEach((i) => { E.d[i][k] = x.value.trim(); }); DIAS.forEach((_, i) => { $(`[data-t="${i}"]`).outerHTML = tile(i); }); $('[data-total]').innerHTML = totalHor(); }
    else if (k === 'otro') E.otro = x.value;
    else if (k === 'nom') E.n = x.value;
  });
  document.addEventListener('change', (e) => {
    const x = e.target; if (x.id === 'tie') { TIE = x.value; HECHO = ''; return pintar('#tie'); } if (!E) return;
    if ('marca' in x.dataset) { E.marca = x.checked; return ventHor('[data-marca]'); }
    if (x.dataset.campo === 't') { if (x.value) tocados().forEach((i) => { E.d[i].t = x.value; }); return ventHor('[data-campo="t"]'); }
    if (x.dataset.campo === 'quien') { E.u = x.value; return vent('[data-campo="quien"]'); }
    if (x.type !== 'radio') return; const foco = `[name="${x.name}"]:checked`;
    if (E.tipo === 'hor') { if (x.name === 'va') tocados().forEach((i) => { E.d[i].va = x.value === 'Sí'; if (E.d[i].va && !E.d[i].e) { const o = E.d.find((y) => y.va && y.e); if (o) Object.assign(E.d[i], { e: o.e, s: o.s, ref: o.ref }); } }); else if (x.name === 'ref') tocados().forEach((i) => { E.d[i].ref = Number(x.value); }); else E[x.name] = x.value;
      if (x.name === 'vale' && E.sel) { E.sel = E.sel.filter((i) => !pasado(i)); if (!E.sel.length) E.sel = null; } return ventHor(foco); }
    E[x.name] = x.value; if (E.tipo === 'anula') anular(foco); else vent(foco);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#dlg').hidden) cerrar(); });

  if (cfg.falto) DISTINTO.phuaman = { ...DISTINTO.phuaman, '2027-01-28': { e: '', s: '' }, '2027-01-29': { e: '', s: '' } };
  pintar();
  if (cfg.h) { abrirHor(cfg.h); if (E) { if (cfg.sel) E.sel = cfg.sel; if (cfg.pon) tocados().forEach((i) => Object.assign(E.d[i], cfg.pon)); if (cfg.vale) E.vale = cfg.vale; if (cfg.no) E.marca = false; ventHor(); if (cfg.antes) $('[data-antes]').click(); } }
  if (cfg.p) { VUELVE = '[data-nuevo]'; abrirPer(cfg.p); }
  if (cfg.abre) { verPer(cfg.abre); if (cfg.cambia) $('[data-cambiar]').click(); if (cfg.anula) { $('[data-anular]').click(); if (cfg.pon) { Object.assign(E, cfg.pon); anular(); } } }
  if (cfg.fer) { VUELVE = '[data-feriado]'; E = { tipo: 'fer', m: (cfg.fer.f || HOY1).slice(0, 7), ...cfg.fer }; ventFer(); }
  if (cfg.quita) quitar(cfg.quita);
  if (cfg.tocar) guardar();
}
