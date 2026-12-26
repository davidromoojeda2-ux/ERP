// Asistencia del día y del mes (RF-ASI-05 a 08). Usa admin.js, base.js, taller.js, pos-dibujos.js, reloj.js, personal-datos.js, asistencia-datos.js, asistencia-dias.js y asistencia-piezas.js.
{
  const { h, hora, dura, persona } = RELOJ, { DIASEM, MESES, iso, semana, delMes, mayus, fechaDe, nombre, cara, lee, faltaMotivo: faltaMot, porque: porQue } = ASI;
  const FIN = '2027-03-01', PUESTAS = [['dramos', '2027-02-20', { que: 'vino', s: 1080, mot: 'Se olvidó' }], ['aquispe', '2027-02-19', { que: 'falta' }], ['lvargas', '2027-02-19', { que: 'demas', si: true }], ['ktorres', '2027-02-15', { que: 'libre', si: true, otro: true }]];
  const VISTAS = {
    'hoy': { titulo: 'Hoy' },
    'hoy-tarde': { son: '19:10', titulo: 'Hoy, al final de la tarde' },
    'al-dia': { limpio: true, titulo: 'Nada por resolver' },
    'vendio-sin-marcar': { vendio: true, titulo: 'Vendió y no marcó' },
    'sin-internet': { sinRed: '15:10', titulo: 'El equipo de marcar está sin internet' },
    'dia-anterior': { d: '2027-02-19', titulo: 'Un día anterior' },
    'no-abre': { d: '2027-02-21', titulo: 'Domingo, nadie trabaja' },
    'salida': { abre: ['dramos', '2027-02-20'], titulo: 'Faltó su salida' },
    'salida-otra': { abre: ['dramos', '2027-02-20'], pon: { hora: 'otra', s: '17:50', mot: 'Falló el equipo' }, titulo: 'Faltó su salida, otra hora' },
    'salida-falta': { abre: ['dramos', '2027-02-20'], tocar: true, titulo: 'Faltó su salida, faltan datos' },
    'salida-mal': { abre: ['dramos', '2027-02-20'], pon: { hora: 'otra', s: '8:30', mot: 'Se olvidó' }, tocar: true, titulo: 'Faltó su salida, hora mal' },
    'salida-guardada': { abre: ['dramos', '2027-02-20'], pon: { hora: 'suya', mot: 'Se olvidó' }, tocar: true, titulo: 'Salida guardada' },
    'no-marco': { abre: ['aquispe', '2027-02-19'], titulo: 'No marcó en todo el día' },
    'no-marco-falto': { abre: ['aquispe', '2027-02-19'], pon: { que: 'falta' }, titulo: 'No marcó, faltó' },
    'no-marco-permiso': { abre: ['aquispe', '2027-02-19'], pon: { que: 'permiso' }, titulo: 'No marcó, tuvo permiso' },
    'no-marco-vino': { abre: ['aquispe', '2027-02-19'], pon: { que: 'vino', e: '9:00', s: '18:00', mot: 'Se olvidó' }, titulo: 'No marcó, sí vino' },
    'no-marco-falta': { abre: ['aquispe', '2027-02-19'], tocar: true, titulo: 'No marcó, falta elegir' },
    'no-marco-guardado': { abre: ['aquispe', '2027-02-19'], pon: { que: 'falta' }, tocar: true, titulo: 'Falta guardada' },
    'de-mas': { abre: ['lvargas', '2027-02-19'], titulo: 'Se quedó más tiempo' },
    'de-mas-no': { abre: ['lvargas', '2027-02-19'], pon: { si: 'No' }, titulo: 'Se quedó más tiempo, no trabajó' },
    'de-mas-guardado': { abre: ['lvargas', '2027-02-19'], pon: { si: 'Sí, trabajó' }, tocar: true, titulo: 'Horas extra guardadas' },
    'en-su-descanso': { abre: ['ktorres', '2027-02-15'], pon: { si: 'Sí, trabajó' }, titulo: 'Vino en su día libre' },
    'hora-del-equipo': { desfase: true, abre: ['mhuaman', '2027-02-18'], titulo: 'El equipo tenía mal la hora' },
    'todavia-no-llega': { abre: ['mhuaman', EL_DIA], titulo: 'Todavía no llega' },
    'ya-llego': { abre: ['mhuaman', EL_DIA], pon: { que: 'vino', e: '16:05', mot: 'No pudo con su PIN' }, titulo: 'Anotar que ya llegó' },
    'su-dia': { abre: ['dramos', '2027-02-09'], titulo: 'Un día con tardanza' },
    'su-dia-corregido': { abre: ['dramos', '2027-02-03'], titulo: 'Un día ya corregido' },
    'corregir': { abre: ['dramos', '2027-02-09'], corrige: true, titulo: 'Corregir un día' },
    'mi-dia': { abre: ['pleon', '2027-02-17'], titulo: 'Mi propio día' },
    'mes': { mes: '2027-02', titulo: 'El mes' },
    'mes-falta': { hoy: FIN, mes: '2027-02', revisa: true, titulo: 'Dar por revisado, falta resolver' },
    'mes-listo': { hoy: FIN, mes: '2027-02', limpio: true, revisa: true, titulo: 'Dar por revisado' },
    'mes-revisado': { hoy: FIN, mes: '2027-02', limpio: true, revisa: true, tocar: true, titulo: 'Mes revisado' },
    'mes-pagado': { mes: '2027-01', titulo: 'Un mes ya pagado' },
    'mes-pagado-corregir': { mes: '2027-01', abre: ['dramos', '2027-01-14'], corrige: true, titulo: 'Corregir un mes ya pagado' },
    'reloj-traido': { yo: 'rmedina', reloj: true, titulo: 'Después de traer las marcas del reloj' },
    'recursos-humanos': { yo: 'rmedina', titulo: 'Recursos humanos, todas las tiendas' },
    'recursos-humanos-mes': { yo: 'rmedina', mes: '2027-02', titulo: 'Recursos humanos, el mes' },
    'solo-mirar': { yo: 'rbenavides', mira: true, titulo: 'Solo mirar' },
    'error': { error: true, titulo: 'No cargó' },
  };
  // Perdonar (RF-ASI-11). encendido = el Administrador le encendió ese permiso al jefe de tienda, con 60 minutos de tope (diseno.md §5.5)
  const TARDE = ['dramos', '2027-02-09'], FALTA = ['mhuaman', '2027-02-04'], ANDREA = ['aquispe', '2027-02-12'], PIDE = { todo: true, mot: 'Emergencia familiar', quien: PAT, f: EL_DIA };
  Object.assign(VISTAS, {
    'perdonar': { encendido: true, abre: TARDE, perdona: true, titulo: 'Perdonar una tardanza' },
    'perdonar-parte': { encendido: true, abre: TARDE, perdona: true, pon: { cuanto: 'parte', min: '5', mot: 'Paro de transporte' }, titulo: 'Perdonar una parte' },
    'perdonar-faltan-datos': { encendido: true, abre: TARDE, perdona: true, tocar: true, titulo: 'Perdonar, faltan datos' },
    'perdonar-mal': { encendido: true, abre: TARDE, perdona: true, pon: { cuanto: 'parte', min: '30', mot: 'Avisó a tiempo' }, tocar: true, titulo: 'Perdonar más de lo que llegó tarde' },
    'perdonar-guardado': { encendido: true, abre: TARDE, perdona: true, pon: { cuanto: 'todo', mot: 'Paro de transporte' }, tocar: true, titulo: 'Tardanza perdonada' },
    'perdonar-pasa': { encendido: true, abre: FALTA, perdona: true, pon: { mot: 'Emergencia familiar' }, titulo: 'Perdonar una falta, pasa de su tope' },
    'perdonar-pedido': { encendido: true, abre: FALTA, perdona: true, pon: { mot: 'Emergencia familiar' }, tocar: true, titulo: 'Pedido a recursos humanos' },
    'perdon-por-aprobar': { yo: 'rmedina', perdones: { 'mhuaman 2027-02-04': PIDE }, titulo: 'Recursos humanos, un perdón por aprobar' },
    'perdon-aprobar': { yo: 'rmedina', perdones: { 'mhuaman 2027-02-04': PIDE }, abre: FALTA, titulo: 'Aprobar un perdón' },
    'perdon-no': { yo: 'rmedina', perdones: { 'mhuaman 2027-02-04': PIDE }, abre: FALTA, pon: { si: 'No' }, titulo: 'No aprobar un perdón' },
    'perdon-no-aprobado': { encendido: true, perdones: { 'mhuaman 2027-02-04': { ...PIDE, est: 'no', resp: { mot: 'No avisó', quien: 'Rosa Medina', f: EL_DIA } } }, abre: FALTA, titulo: 'La jefa ve que no se aprobó' },
    'perdon-por-revisar': { encendido: true, cambio: true, abre: ANDREA, titulo: 'El día cambió después de perdonar' },
    'dia-perdonado': { yo: 'rmedina', abre: ANDREA, titulo: 'Un día con perdón' },
  });
  // Cambiar el descuento (RF-REM-19). soles = el Administrador le encendió ver y cambiar en soles lo que sale de la asistencia (diseno.md §5.5)
  const enSoles = (x) => ({ mes: '2027-02', soles: true, ...x });
  Object.assign(VISTAS, {
    'soles-mes': enSoles({ titulo: 'El mes, con sus montos' }),
    'soles-persona': enSoles({ de: 'ktorres', titulo: 'Lo que sale de su asistencia' }),
    'soles-cambiar': enSoles({ de: 'ktorres', linea: 'falta', pon: { cuanto: 'parte', monto: '20', mot: 'Avisó a tiempo' }, titulo: 'Cambiar un descuento' }),
    'soles-mal': enSoles({ de: 'ktorres', linea: 'falta', pon: { cuanto: 'parte', monto: '60' }, tocar: true, titulo: 'Cambiar un descuento, faltan datos' }),
    'soles-guardado': enSoles({ de: 'ktorres', linea: 'falta', pon: { cuanto: 'parte', monto: '20', mot: 'Avisó a tiempo' }, tocar: true, titulo: 'Descuento cambiado' }),
    'soles-extra': enSoles({ de: 'lvargas', linea: 'extra', pon: { monto: '10', mot: 'Se acordó otro monto' }, titulo: 'Pagar más por sus horas extra' }),
    'soles-por-revisar': enSoles({ de: 'dramos', movio: true, titulo: 'Su asistencia cambió después' }),
  });
  Object.values(VISTAS).forEach((v) => { const p = (v.perdones || {})['mhuaman 2027-02-04']; if (p === PIDE) v.perdones['mhuaman 2027-02-04'] = { ...PIDE, est: 'pide' }; });
  const cfg = abrirVista(VISTAS, 'hoy');
  if (cfg.mira) ['resolver', 'perdonar', 'tope'].forEach((a) => PERFIL.gerente.perms.delete(`asistencia.${a}`));         // ejemplo: el Administrador le dejó solo «ver»
  const YO = USUARIOS.find((x) => x.u === (cfg.yo || 'pleon')), PUEDE = (a) => permsDe(YO).has(`asistencia.${a}`), TODAS = YO.asig[0][1] === '*';
  $('#riel').innerHTML = riel(YO, PERFIL[YO.asig[0][0]].n, 'asistencia');

  if (cfg.encendido) { PERFIL.jefe.perms.add('asistencia.perdonar'); PERFIL.jefe.lim[4] = 60; }
  if (cfg.soles) { PERFIL.jefe.perms.add('asistencia.soles'); DISTINTO.ktorres['2027-02-10'] = { e: '', s: '', fijo: { que: 'falta', quien: PAT, f: '2027-02-11' } }; }
  if (cfg.reloj) DISTINTO.phuaman['2027-02-18'] = { e: '7:56', s: '17:08' };   // lo que trajo web-marcas-reloj.html
  Object.assign(PERDONES, cfg.perdones);
  if (cfg.cambio) { DISTINTO.aquispe['2027-02-12'] = { e: '9:18', fijo: { que: 'vino', e: '9:12', mot: 'Falló el equipo', quien: PAT, f: EL_DIA } }; PERDONES['aquispe 2027-02-12'].est = 'cambio'; }

  const HOYES = cfg.hoy || EL_DIA, SON = h(cfg.son || '16:20');
  let TIE = TODAS ? '' : YO.asig[0][1], DIA = cfg.d || HOYES, MES = cfg.mes || '', HECHO = '', VUELVE = '';
  const REV = { 'CEN 2027-01': [PAT, '2027-02-01'], 'MIR 2027-01': [ANA, '2027-02-01'] };
  const gente = () => COLABORADORES.filter((c) => HORARIO[c.id] && (!TIE || c.t === TIE)), de = (u) => COLABORADORES.find((c) => c.id === u);
  if (cfg.desfase) DISTINTO.mhuaman['2027-02-18'] = { e: '16:07', por: 'equipo', cree: '15:58' };
  if (cfg.vendio) DISTINTO.lvargas[EL_DIA] = { e: '', por: 'vendio', venta: '15:42' };
  if (cfg.son) DISTINTO.mhuaman[EL_DIA] = { e: '', fijo: { que: 'vino', e: '16:05', mot: 'No pudo con su PIN', quien: PAT, f: EL_DIA } };
  if (cfg.limpio) {
    PUESTAS.forEach(([u, f, x]) => { const d = DISTINTO[u][f]; delete d.por; d.fijo = { ...x, ...(x.s ? { s: hora(x.s) } : {}), quien: PAT, f: EL_DIA }; });
    delete DISTINTO.pleon['2027-02-17'].por; DISTINTO.pleon['2027-02-17'].fijo = { que: 'vino', s: '18:03', mot: 'Se olvidó', quien: 'Rosa Medina', f: '2027-02-18' };
  }

  // ---------- Un día de una persona ----------
  const diaDe = DIAS.lector(HOYES, SON), { tipo } = DIAS;
  const pasados = (m) => { const xs = []; for (let n = dia(`${m}-01`); iso(n).startsWith(m); n += 1) xs.push(iso(n)); return xs; };
  // ---------- Perdonar (RF-ASI-11): el día queda como fue; cambia cuánto cuenta ----------
  const TOPE = PUEDE('tope') ? Infinity : Math.max(...YO.asig.map(([p]) => PERFIL[p].lim[4]));
  const perdon = (d) => { const p = PERDONES[`${d.c.id} ${d.f}`]; return p && p.est !== 'quitado' ? p : null; }, vale = (p) => !!p && !['pide', 'no'].includes(p.est);
  const esFalta = (d) => d.est === 'falta', horasDe = (d) => { const [a, b, ref] = HORARIO[d.c.id]; return h(b) - h(a) - ref; };       // una falta cuenta por las horas de ese día
  const minutosDe = (d, p) => p.todo ? esFalta(d) ? horasDe(d) : d.tarde : Math.min(p.min, esFalta(d) ? horasDe(d) : d.tarde);
  const cuentan = (d) => d.tarde - (d.tarde && vale(perdon(d)) ? minutosDe(d, perdon(d)) : 0), faltaDe = (d) => esFalta(d) && !vale(perdon(d));
  const puedePerdonar = (d) => PUEDE('perdonar') && !mio(d.c) && d.f > PAGADO && !d.por && (esFalta(d) || d.tarde > 0);
  // Un perdón que espera: lo pedido lo ve quien aprueba; lo que cambió, quien perdona
  const esperaPerdon = (d) => { const p = perdon(d); return !!p && !mio(d.c) && !d.por && (p.est === 'pide' ? PUEDE('tope') : p.est === 'cambio' && PUEDE('perdonar')); };
  const dicePerdon = (d) => { const p = perdon(d); return p.est === 'cambio' ? 'Su día cambió: revisa el perdón' : `${p.quien.split(' ')[0]} pide perdonar ${esFalta(d) ? 'su falta' : dura(minutosDe(d, p))}`; };
  // Lo que espera respuesta, lo más reciente primero. Lo de uno mismo lo resuelve otra persona
  const mio = (c) => c.n === YO.n;
  const pendientes = (m, conMio) => pasados(m).reverse().flatMap((f) => gente().map((c) => diaDe(c, f))).filter((d) => (d.por && (conMio || !mio(d.c))) || esperaPerdon(d));
  const DICE = { salida: 'No marcó su salida', dia: 'No marcó en todo el día', demas: (d) => `Se quedó ${dura(d.mas)} más`, libre: 'Vino en su día libre', equipo: 'El equipo tenía mal la hora', vendio: 'Vendió y no marcó su entrada' };
  const dice = (d) => !d.por ? dicePerdon(d) : typeof DICE[d.por] === 'function' ? DICE[d.por](d) : DICE[d.por];
  const cuando = (f) => f === HOYES ? 'Hoy' : `${mayus(DIASEM[semana(f)])} ${Number(f.slice(8))}`;

  // ---------- El día: cada persona en su línea de horas ----------
  const DE = 7 * 60, A = 24 * 60, x100 = (m) => `${((m - DE) / (A - DE) * 100).toFixed(2)}%`, ancho = (a, b) => `left:${x100(a)};width:${((b - a) / (A - DE) * 100).toFixed(2)}%`;
  function como(d) {
    if (d.est === 'por') return d.por === 'vendio' ? 'No marcó su entrada' : dice(d);
    if (d.est === 'espera') return `Todavía no llega`;
    if (d.est === 'viene') return `Entra a las ${hora(d.va[0])}`;
    if (d.est === 'esta') return d.tarde ? `Llegó ${dura(d.tarde)} tarde` : 'En la tienda';
    if (d.est === 'vino') return d.tarde ? `Llegó ${dura(d.tarde)} tarde` : d.antes ? `Se fue ${dura(d.antes)} antes` : d.fx.que === 'demas' ? d.fx.si ? `${dura(d.mas)} de horas extra` : 'Se quedó por su cuenta' : d.fx.que === 'libre' && !d.fx.si ? 'Vino, pero no trabajó' : d.va ? d.hoy ? 'Ya se fue' : 'A su hora' : 'Trabajó en su día libre';
    return { falta: 'Faltó', permiso: 'Con permiso', medico: 'Descanso médico', libre: d.hoy ? 'Hoy descansa' : 'Descansó', feriado: 'Feriado' }[d.est] || '';
  }
  function barra(d) {
    const hasta = d.s ?? (d.hoy && d.e != null ? SON : null), t = (m, clase) => `<b class="li__h ${clase}" style="left:${x100(m)}">${hora(m)}</b>`, xs = [];
    if (d.va) xs.push(`<i class="li__va li__va--${d.est}" style="${ancho(...d.va)}"></i>`);
    if (d.est === 'espera' || d.por === 'vendio') xs.push(`<i class="li__es" style="${ancho(d.va[0], SON)}"></i>`);
    if (d.e != null && hasta != null) { const corte = d.mas ? d.va[1] : hasta; xs.push(`<i class="li__t${d.hoy && d.s == null ? ' li__t--va' : ''}" style="${ancho(d.e, corte)}"></i>`); if (d.mas) xs.push(`<i class="li__m${d.por === 'demas' ? ' li__m--por' : d.fx.si ? '' : ' li__m--no'}" style="${ancho(corte, hasta)}"></i>`); }
    else if (d.e != null) xs.push(`<i class="li__t li__t--duda" style="${ancho(d.e, d.e + 30)}"></i>`);
    if (d.e != null) xs.push(t(d.e, 'li__h--e')); if (d.s != null) xs.push(t(d.s, d.mas || d.s - d.e < 180 ? 'li__h--s' : 'li__h--s li__h--in'));
    if (d.por === 'salida') xs.push(`<b class="li__h li__h--s li__h--q" style="left:${x100(d.va[1])}">?</b>`);
    return xs.join('');
  }
  const abreDia = (d) => `data-abre="${d.c.id} ${d.f}"`;
  const fila = (d) => `<button class="li li--${d.est}" type="button" ${abreDia(d)}>${cara(d.c.n)}<span class="li__n"><b>${nombre(d.c)}</b><small>${como(d)}</small></span><span class="li__b" aria-hidden="true">${barra(d)}</span></button>`;
  function linea1() {
    const ds = gente().map((c) => diaDe(c, DIA)).filter((d) => d.est !== 'fuera'), hoy = DIA === HOYES, tiendas = TIE ? [TIE] : [...new Set(ds.map((d) => d.c.t))];
    const horas = Array.from({ length: 8 }, (_, i) => 8 + i * 2), nadie = !ds.some((d) => d.va || d.e != null);
    return `<section class="dia-t" aria-label="El día"><header class="dia-t__c">${bola('atras', 'Día anterior', 'data-dia="-1"', 'bola--lisa')}<h2>${hoy ? 'Hoy, ' : ''}${hoy ? fechaDe(DIA) : mayus(fechaDe(DIA))}</h2>${bola('atras', 'Día siguiente', `data-dia="1"${hoy ? ' disabled' : ''}`, 'bola--lisa bola--sig')}${hoy ? '' : '<button class="btn btn--sec" type="button" data-hoy>Ir a hoy</button>'}</header>
      ${cfg.sinRed && hoy ? `<p class="as-aviso" role="note">${linea(ICONOS.sinRed)}El equipo de marcar está sin internet desde las ${cfg.sinRed}. Quizá falten marcas.</p>` : ''}
      ${nadie ? `<div class="vacio">${`<span class="bola bola--suave">${linea(ICONOS.sol)}</span>`}<h2>Nadie trabaja este día</h2><p>${FERIADOS[DIA] || 'Es el día libre de todos.'}</p></div>`
        : `<div class="lineas${ds.length > 7 ? ' lineas--muchas' : ''}"><div class="ejes" aria-hidden="true">${horas.filter((x) => !hoy || Math.abs(x * 60 - SON) > 75).map((x) => `<span style="left:${x100(x * 60)}">${x}:00</span>`).join('')}</div><div class="reja" aria-hidden="true">${horas.map((x) => `<i style="left:${x100(x * 60)}"></i>`).join('')}${hoy ? `<em style="left:${x100(SON)}"><b>${hora(SON)}</b></em>` : ''}</div>
          ${tiendas.map((t) => `${tiendas.length > 1 ? `<h3>${SUCURSALES[t]}</h3>` : ''}${ds.filter((d) => d.c.t === t).map(fila).join('')}`).join('')}</div>`}</section>`;
  }
  function cola() {
    const xs = pendientes(HOYES.slice(0, 7)), otra = HOYES === FIN ? pendientes('2027-02') : [], todo = [...xs, ...otra];
    return `<section class="cola" aria-label="Por resolver"><h2>Por resolver${todo.length ? `<b>${todo.length}</b>` : ''}</h2>${todo.length ? `<div class="cola__l">${todo.map((d) => `<button type="button" ${abreDia(d)}>${cara(d.c.n)}<span><b>${nombre(d.c)}</b>${dice(d)}<small>${cuando(d.f)}${TIE ? '' : `, ${SUCURSALES[d.c.t]}`}</small></span></button>`).join('')}</div>` : `<div class="cola__v"><span class="bola bola--suave">${linea(ICONOS.listo)}</span><p>Todo está resuelto.</p></div>`}</section>`;
  }

  // ---------- En soles (RF-REM-19): solo las líneas de asistencia, nunca el sueldo, las comisiones ni el total ----------
  // En el sistema real el servidor manda solo estos montos. Aquí se calculan con el sueldo de sueldos-datos.js (céntimos); 0 = gana solo comisión
  const FIJO = { aquispe: 0, dramos: 120000, ktorres: 130000, lvargas: 125000, mhuaman: 0, pleon: 280000, jramos: 180000, phuaman: 150000, rsalazar: 120000 };
  const CAMBIOS = cfg.movio ? { 'dramos 2027-02 tarde': { queda: 50, calc: 167, mot: 'Paro de transporte', quien: PAT, f: '2027-02-10' } } : {};
  const S = (n) => `${n < 0 ? '−' : ''}${soles(Math.abs(n))}`.replace(/ /g, '\u00a0');
  function lineasDe(c, m) {
    const ds = pasados(m).map((f) => diaDe(c, f)).filter((d) => !d.por), fijo = FIJO[c.id], tarde = ds.filter((d) => cuentan(d) > 0), falta = ds.filter(faltaDe), extra = ds.filter((d) => d.fx.que === 'demas' && d.fx.si), xs = [];
    const pon = (k, n, icono, calc, dias) => { const x = CAMBIOS[`${c.id} ${m} ${k}`], signo = k === 'extra' ? 1 : -1; xs.push({ k, n, icono, calc, dias, x, signo, movio: !!x && x.calc !== calc, queda: !x ? calc : signo > 0 ? Math.max(x.queda, calc) : Math.min(x.queda, calc) }); };
    if (tarde.length) pon('tarde', tarde.length > 1 ? 'Tardanzas' : 'Tardanza', 'hora', Math.round(fijo * suma(tarde, 'cuentan') / 14400), tarde);   // mes de 30 días de 8 horas
    if (falta.length) pon('falta', falta.length > 1 ? 'Faltas' : 'Falta', 'cerrar', Math.round(fijo * falta.length / 30) + Math.round(fijo * falta.length / 900), falta);      // el día y su parte del descanso semanal
    if (extra.length) pon('extra', 'Horas extra', 'mas', Math.round(fijo / 240 * extra.reduce((s, d) => s + Math.min(d.mas, 120) / 60 * 1.25 + Math.max(0, d.mas - 120) / 60 * 1.35, 0)), extra);
    return xs;
  }
  const totalDe = (xs) => xs.reduce((s, x) => s + x.signo * x.queda, 0);
  function enPago(c) {
    const xs = mio(c) ? [] : lineasDe(c, MES), mal = xs.some((x) => x.movio);
    return `<td class="to to--s">${xs.length ? `<button type="button" class="${mal ? 'por' : ''}" data-soles="${c.id}" aria-label="${nombre(c)}, ${S(totalDe(xs))} por su asistencia${mal ? ', por revisar' : ''}">${S(totalDe(xs))}</button>` : ''}</td>`;
  }

  // ---------- El mes: una casilla por día ----------
  const suma = (ds, k) => ds.reduce((s, d) => s + (k === 'mas' ? d.fx.que === 'demas' && d.fx.si ? d.mas : 0 : k === 'cuentan' ? cuentan(d) : d[k]), 0);
  const corto = (m) => m ? m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ''}` : '';
  function casilla(d) {
    const n = Number(d.f.slice(8)), k = tipo(d);
    if (['libre', 'feriado', 'fuera', 'viene'].includes(k)) return `<td class="ca ca--${k}"><span class="sr">${{ libre: 'Descansa', feriado: 'Feriado', fuera: 'No trabaja', viene: '' }[k]}</span></td>`;
    const v = { por: '?', falta: linea('<path d="M14 14L34 34M34 14L14 34"/>'), permiso: 'P', medico: 'M', tarde: d.tarde, mas: linea(ICONOS.mas), suyo: 'L', ok: '', espera: '' }[k];
    const per = vale(perdon(d));
    return `<td class="ca ca--${k}${per ? ' ca--per' : ''}"><button type="button" ${abreDia(d)} aria-label="${nombre(d.c)}, ${n} de ${delMes(d.f)}: ${como(d)}${per ? ', con perdón' : ''}"><i>${v}</i></button></td>`;
  }
  function mes() {
    const fs = pasados(MES), ts = TIE ? [TIE] : [...new Set(gente().map((c) => c.t))], r = TIE && REV[`${TIE} ${MES}`], abierto = MES === HOYES.slice(0, 7);
    const filaDe = (c) => { const ds = fs.map((f) => diaDe(c, f)); return `<tr><th scope="row">${cara(c.n)}${nombre(c)}</th>${ds.map(casilla).join('')}<td class="to">${corto(suma(ds, 'cuentan'))}</td><td class="to">${ds.filter(faltaDe).length || ''}</td><td class="to">${corto(suma(ds, 'mas'))}</td>${PUEDE('soles') ? enPago(c) : ''}</tr>`; };
    const estado = r ? `<p class="mes__e">${linea(ICONOS.listo)}Lo revisó ${r[0].split(' ')[0]} el ${Number(r[1].slice(8))} de ${delMes(r[1])}</p>` : abierto && TIE ? `<p class="mes__e">Se da por revisado desde el 1 de ${MESES[Number(MES.slice(5)) % 12]}</p>` : '';
    return `<section class="mes" aria-label="El mes"><header class="dia-t__c">${bola('atras', 'Mes anterior', `data-mes="-1"${MES === '2027-01' ? ' disabled' : ''}`, 'bola--lisa')}<h2>${mayus(delMes(MES))} de ${MES.slice(0, 4)}</h2>${bola('atras', 'Mes siguiente', `data-mes="1"${abierto ? ' disabled' : ''}`, 'bola--lisa bola--sig')}${estado}</header>
      <div class="mes__t"><table${PUEDE('soles') ? ' class="con-s"' : ''} style="--n:${fs.length}"><thead><tr><th scope="col"><span class="sr">Persona</span></th>${fs.map((f) => `<th scope="col"${f === HOYES ? ' class="hoy"' : ''}><small>${DIASEM[semana(f)][0].toUpperCase()}</small>${Number(f.slice(8))}</th>`).join('')}<th scope="col" class="to">Tarde</th><th scope="col" class="to">Faltas</th><th scope="col" class="to">Extra</th>${PUEDE('soles') ? '<th scope="col" class="to to--s">En su pago</th>' : ''}</tr></thead>
      <tbody>${ts.map((t) => `${ts.length > 1 ? `<tr class="mes__s"><th scope="rowgroup" colspan="${fs.length + (PUEDE('soles') ? 5 : 4)}">${SUCURSALES[t]}</th></tr>` : ''}${gente().filter((c) => c.t === t).map(filaDe).join('')}`).join('')}</tbody></table></div>
      <ul class="clave" aria-label="Qué significa cada casilla"><li class="ca ca--por"><i>?</i>Por resolver</li><li class="ca ca--ok"><i></i>A su hora</li><li class="ca ca--tarde"><i>12</i>Minutos tarde</li><li class="ca ca--falta"><i>${linea('<path d="M14 14L34 34M34 14L14 34"/>')}</i>Faltó</li><li class="ca ca--tarde ca--per"><i>12</i>Con perdón</li><li class="ca ca--permiso"><i>P</i>Permiso</li><li class="ca ca--medico"><i>M</i>Descanso médico</li><li class="ca ca--mas"><i>${linea(ICONOS.mas)}</i>Horas extra</li><li class="ca ca--suyo"><i>L</i>Trabajó en su día libre</li></ul></section>`;
  }

  function pintar(enfocar) {
    const lado = MES ? 'mes' : 'dia', cierra = MES && TIE && MES < HOYES.slice(0, 7) && !REV[`${TIE} ${MES}`] && PUEDE('resolver');
    $('#main').innerHTML = `<header class="head"><h1>Asistencia${TODAS ? '' : ` de ${SUCURSALES[TIE]}`}</h1>${ASI.partes(lado, ['dia', 'mes'], YO.u)}
        <div class="head__acts">${TODAS ? `<span class="sel"><select id="tie" aria-label="Tienda"><option value="">Todas las tiendas</option>${['CEN', 'MIR'].map((k) => `<option value="${k}"${k === TIE ? ' selected' : ''}>${SUCURSALES[k]}</option>`).join('')}</select></span>` : ''}${!MES && PUEDE('importar') ? '<a class="btn btn--sec btn--papel" href="web-marcas-reloj.html">Traer marcas de un reloj</a>' : ''}${MES && PUEDE('exportar') ? '<button class="btn btn--sec btn--papel" type="button" data-bajar>Descargar Excel</button>' : ''}${cierra ? `<button class="btn btn--pri" type="button" data-revisar>Dar ${delMes(MES)} por revisado</button>` : ''}</div></header>
      ${HECHO ? `<p class="hecho" role="status">${linea(ICONOS.listo)}${HECHO}</p>` : ''}
      ${cfg.error ? `<section class="panel">${vacio('sinRed', 'No pudimos cargar la asistencia', 'Revisa la conexión y vuelve a intentar.', '<button class="btn btn--pri" type="button" data-reintentar>Volver a intentar</button>')}</section>` : MES ? mes() : `<div class="body">${PUEDE('resolver') ? cola() : ''}${linea1()}</div>`}`;
    const x = enfocar && $(enfocar); if (x) x.focus();
  }

  // ---------- La ventana de un día: su reloj a la izquierda y una sola pregunta a la derecha ----------
  // E = lo que se está respondiendo: { que, hora, e, s, mot, otro, pago, si, libre }
  let D = null, E = {}, MARCAS = false;
  const pide = (id, t, xs, clase) => ASI.pide(id, t, xs, E[id], clase);
  const campoHora = (id, t) => `<label class="campo campo--h"><span class="campo__label">${t}</span><input type="text" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="${hora(D.va ? D.va[id === 'e' ? 0 : 1] : id === 'e' ? 600 : 1140)}" data-campo="${id}" aria-describedby="falta-${id}" value="${esc(E[id] || '')}">${aviso(id)}</label>`;
  const MOTIVOS = ['Se olvidó', 'Falló el equipo', 'No pudo con su PIN'];
  const pideMotivo = (t, xs = MOTIVOS) => ASI.pideMotivo(E, t, xs), faltaMotivo = () => faltaMot(E), porque = () => porQue(E);
  const pagado = () => D.f <= PAGADO, enQue = () => pagado() ? `${mayus(delMes(D.f))} ya se pagó: el cambio irá en el pago de ${delMes(HOYES)}.` : '';
  const malHora = (id) => { const v = lee(E[id]), e = id === 's' ? lee(E.e) ?? D.e : null; return v == null ? 'Escríbela así: 9:05.' : D.hoy && v > SON ? 'Esa hora todavía no llega.' : id === 's' && e != null && v <= e ? `Entró a las ${hora(e)}. La salida va después.` : ''; };
  // Lo que se ve en el reloj mientras se responde
  const enReloj = () => { const r = { e: D.e, s: D.s };
    if (D.por === 'salida' && !E.que) r.s = E.hora === 'suya' ? D.va[1] : E.hora === 'otra' ? lee(E.s) : null;
    if (D.por === 'equipo' && !E.que) r.e = E.hora === 'suya' ? h(D.x.cree) : E.hora === 'otra' ? lee(E.e) ?? D.e : D.e;
    if (E.que === 'vino') { r.e = lee(E.e) ?? D.e; r.s = lee(E.s) ?? (D.hoy ? null : D.s); } else if (E.que) r.e = r.s = null;
    if (r.s != null && r.e != null && r.s <= r.e) r.s = null; return r; };

  // Cada caso: pregunta, lo que se sabe, lo que se responde, qué falta y qué se guarda
  const CASOS = {
    salida: () => ({ q: `¿A qué hora se fue ${nombre(D.c)}?`, sabe: `Entró a las ${hora(D.e)} y no marcó su salida.${D.x.venta ? ` Su última venta fue a las ${D.x.venta}.` : ''}`,
      html: `${pide('hora', 'Su salida', [['suya', `A su hora, ${hora(D.va[1])}`], ['otra', 'A otra hora']])}${E.hora === 'otra' ? campoHora('s', '¿A qué hora?') : ''}${pideMotivo('¿Por qué no marcó?')}`,
      falta: () => [['hora', E.hora ? '' : 'Elige una.'], ...(E.hora === 'otra' ? [['s', malHora('s')]] : []), ...faltaMotivo()], ok: 'Guardar salida',
      fijo: () => ({ que: 'vino', s: E.hora === 'suya' ? hora(D.va[1]) : hora(lee(E.s)), mot: porque() }), hecho: `Salida de ${nombre(D.c)} guardada. Ya le avisamos.` }),
    equipo: () => ({ q: `¿A qué hora entró ${nombre(D.c)}?`, sabe: `Marcó a las ${hora(D.e0)}, pero el equipo estaba ${dura(D.e0 - h(D.x.cree))} adelantado.`,
      html: `${pide('hora', 'Su entrada', [['suya', `A las ${D.x.cree}, ya corregida`], ['otra', 'A otra hora']])}${E.hora === 'otra' ? campoHora('e', '¿A qué hora?') : ''}`,
      falta: () => [['hora', E.hora ? '' : 'Elige una.'], ...(E.hora === 'otra' ? [['e', malHora('e')]] : [])], ok: 'Guardar entrada',
      fijo: () => ({ que: 'vino', e: E.hora === 'suya' ? D.x.cree : hora(lee(E.e)), mot: 'El equipo tenía mal la hora' }), hecho: `Entrada de ${nombre(D.c)} guardada. Ya le avisamos.` }),
    demas: () => ({ q: `¿${nombre(D.c)} trabajó esos ${dura(D.mas)}?`, sabe: `Su salida era a las ${hora(D.va[1])} y marcó a las ${hora(D.s)}.`,
      html: `${pide('si', 'Después de su hora', [['Sí, trabajó', 'Sí, trabajó'], ['No', 'No']])}${E.si === 'No' ? pideMotivo('¿Por qué se quedó?', ['Se quedó por su cuenta', 'Marcó tarde al irse']) : E.si ? '<p class="nota">Contarán como horas extra.</p>' : ''}`,
      falta: () => [['si', E.si ? '' : 'Elige una.'], ...(E.si === 'No' ? faltaMotivo() : [])], ok: 'Guardar respuesta',
      fijo: () => ({ que: 'demas', si: E.si !== 'No', mot: E.si === 'No' ? porque() : '' }), hecho: E.si === 'No' ? `Guardado: ${nombre(D.c)} no tiene horas extra ese día. Ya le avisamos.` : `Horas extra de ${nombre(D.c)} guardadas. Ya le avisamos.` }),
    libre: () => ({ q: `¿${nombre(D.c)} trabajó en su día libre?`, sabe: `Marcó de ${hora(D.e)} a ${hora(D.s)}.`,
      html: `${pide('si', 'Ese día', [['Sí, trabajó', 'Sí, trabajó'], ['No', 'No']])}${E.si === 'No' ? pideMotivo('¿Por qué vino?', ['Vino a otra cosa', 'Marcó por error']) : E.si ? pide('libre', '¿Le darán otro día libre?', [['Sí', 'Sí'], ['No', 'No, se le paga']]) : ''}`,
      falta: () => [['si', E.si ? '' : 'Elige una.'], ...(E.si === 'No' ? faltaMotivo() : E.si ? [['libre', E.libre ? '' : 'Elige una.']] : [])], ok: 'Guardar respuesta',
      fijo: () => ({ que: 'libre', si: E.si !== 'No', otro: E.libre === 'Sí', mot: E.si === 'No' ? porque() : '' }), hecho: `Día de ${nombre(D.c)} guardado. Ya le avisamos.` }),
    // La misma pregunta sirve para un día sin marcas, para corregir y para avisar un permiso
    dia: () => { const hoy = D.hoy && D.e == null, vino = !(hoy && SON < D.va[0]);
      return { q: E.corrige && D.e != null && !D.por ? `Corregir el día de ${nombre(D.c)}` : `¿Qué pasó con ${nombre(D.c)}?`, sabe: D.por === 'vendio' ? `Vendió a las ${D.x.venta} y no marcó su entrada.` : hoy ? vino ? `Su entrada era a las ${hora(D.va[0])} y todavía no marca.` : `Entra a las ${hora(D.va[0])}.` : D.e == null ? 'No marcó en todo el día.' : `Marcó de ${hora(D.e)} a ${D.s == null ? '…' : hora(D.s)}.`,
        html: `${pide('que', hoy ? 'Hoy' : 'Ese día', [...(vino ? [['vino', hoy ? 'Ya llegó' : 'Sí vino', 'tienda']] : []), ...(hoy ? [] : [['falta', 'Faltó', 'cerrar']]), ['permiso', hoy ? 'Tiene permiso' : 'Tuvo permiso', 'fecha'], ['medico', 'Descanso médico', 'corazon']], 'ops-g--dos')}
          ${E.que === 'vino' ? `<div class="dos-h">${campoHora('e', 'Entró a las')}${hoy ? '' : campoHora('s', 'Salió a las')}</div>${pideMotivo(D.e == null ? '¿Por qué no marcó?' : '¿Por qué se corrige?')}` : E.que === 'permiso' ? pide('pago', '¿Se le paga ese día?', [['Sí', 'Sí'], ['No', 'No']]) : E.que === 'falta' ? '<p class="nota">Contará como falta en su pago.</p>' : ''}`,
        falta: () => [['que', E.que ? '' : 'Elige una.'], ...(E.que === 'vino' ? [['e', malHora('e')], ...(hoy ? [] : [['s', malHora('s')]]), ...faltaMotivo()] : E.que === 'permiso' ? [['pago', E.pago ? '' : 'Elige una.']] : [])], ok: 'Guardar',
        fijo: () => ({ que: E.que, ...(E.que === 'vino' ? { e: hora(lee(E.e)), ...(hoy ? {} : { s: hora(lee(E.s)) }), mot: porque() } : E.que === 'permiso' ? { pago: E.pago === 'Sí' } : {}) }),
        hecho: `${{ vino: hoy ? 'Entrada' : 'Día', falta: 'Falta', permiso: 'Permiso', medico: 'Descanso médico' }[E.que]} de ${nombre(D.c)} ${E.que === 'falta' || (E.que === 'vino' && hoy) ? 'guardada' : 'guardado'}. Ya le avisamos.` }; },
  };
  // Perdonar todo o una parte, y aprobar lo que otra persona pidió
  const usados = () => pasados(D.f.slice(0, 7)).filter((f) => f !== D.f).map((f) => diaDe(D.c, f)).reduce((s, d) => { const p = perdon(d); return s + (p && p.est !== 'no' && (esFalta(d) || d.tarde) ? minutosDe(d, p) : 0); }, 0);
  const estos = () => { const n = /^\d{1,3}$/.test((E.min || '').trim()) ? Number(E.min) : 0; return esFalta(D) ? horasDe(D) : E.cuanto === 'todo' ? D.tarde : E.cuanto === 'parte' && n < D.tarde ? n : 0; };
  const pasa = () => usados() + estos() > TOPE, okPerdon = () => pasa() ? 'Pedir aprobación' : 'Perdonar';
  // Su tope del mes con esta persona: lo que ya se perdonó, lo de ahora y lo que sobra
  function barraTope() {
    if (TOPE === Infinity) return '';
    const ya = usados(), hoy = estos(), todo = Math.max(TOPE, ya + hoy), w = (n) => `width:${(n / todo * 100).toFixed(1)}%`, sobra = Math.max(0, ya + hoy - TOPE);
    return `<div class="tope" role="img" aria-label="Van ${ya + hoy} de ${TOPE} minutos"><i class="tope__ya" style="${w(Math.min(ya, TOPE))}"></i><i class="tope__es" style="${w(Math.max(0, hoy - sobra))}"></i>${sobra ? `<i class="tope__mas" style="${w(Math.min(sobra, hoy))}"></i>` : ''}</div>
      <p>${sobra ? `Pasa de los ${TOPE} minutos que puedes perdonarle al mes. Lo aprobará recursos humanos.` : hoy ? `En ${delMes(D.f)} le habrás perdonado ${ya + hoy} de ${TOPE} minutos.` : `En ${delMes(D.f)} puedes perdonarle hasta ${TOPE} minutos.${ya ? ` Ya van ${ya}.` : ''}`}</p>`;
  }
  const PORQUES = ['Paro de transporte', 'Avisó a tiempo', 'Fue por la tienda'];
  const PERDONAR = {
    perdonar: () => { const f = esFalta(D), p = perdon(D), cambio = p && p.est === 'cambio', antes = p && (p.todo ? 'todo' : `${p.min} minutos`);
      return { q: f ? `¿Perdonas la falta de ${nombre(D.c)}?` : `¿Cuánto le perdonas a ${nombre(D.c)}?`, sabe: cambio ? `Se le ${antes === 'todo' || p.min === 1 ? 'perdonó' : 'perdonaron'} ${antes}, pero su día cambió: ${f ? 'ahora es una falta' : `ahora llegó ${dura(D.tarde)} tarde`}.` : f ? `No vino: eran ${dura(horasDe(D))}. Si la perdonas, no contará como falta.` : `Llegó ${dura(D.tarde)} tarde.`,
        html: `${f ? '' : `${pide('cuanto', 'De ese tiempo', [['todo', `Todo, ${dura(D.tarde)}`], ['parte', 'Una parte']])}${E.cuanto === 'parte' ? `<label class="campo campo--h"><span class="campo__label">¿Cuántos minutos?</span><input type="text" inputmode="numeric" autocomplete="off" maxlength="3" data-campo="min" aria-describedby="falta-min" value="${esc(E.min || '')}">${aviso('min')}</label>` : ''}`}${pideMotivo('¿Por qué?', f ? ['Emergencia familiar', ...PORQUES.slice(0, 2)] : PORQUES)}<div id="tope">${barraTope()}</div>`,
        falta: () => [...(f ? [] : [['cuanto', E.cuanto ? '' : 'Elige una.'], ...(E.cuanto === 'parte' ? [['min', estos() > 0 ? '' : `Escribe de 1 a ${D.tarde - 1}.`]] : [])]), ...faltaMotivo()], ok: okPerdon(), quitar: cambio,
        perdon: () => ({ ...(f || E.cuanto === 'todo' ? { todo: true } : { min: estos() }), mot: porque(), quien: YO.n, f: HOYES, ...(pasa() ? { est: 'pide' } : {}) }),
        hecho: pasa() ? `Le pedimos a recursos humanos que apruebe el perdón de ${nombre(D.c)}.` : `Se le ${f ? 'perdonó la falta' : `perdonaron ${dura(estos())}`} a ${nombre(D.c)}. Ya le avisamos.` }; },
    aprobar: () => { const f = esFalta(D), p = perdon(D), ya = usados();
      return { q: `¿Le perdonamos ${f ? 'la falta' : dura(minutosDe(D, p))} a ${nombre(D.c)}?`, sabe: `Lo pide ${p.quien.split(' ')[0]}. Motivo: ${p.mot[0].toLowerCase()}${p.mot.slice(1)}. ${ya ? `En ${delMes(D.f)} ya se le perdonaron ${dura(ya)}.` : `Es lo primero que se le perdona en ${delMes(D.f)}.`}`,
        html: `${pide('si', 'Tu respuesta', [['Sí', 'Sí, perdonar'], ['No', 'No']])}${E.si === 'No' ? pideMotivo('¿Por qué no?', ['No avisó', 'Ya se le perdonó antes']) : ''}`,
        falta: () => [['si', E.si ? '' : 'Elige una.'], ...(E.si === 'No' ? faltaMotivo() : [])], ok: 'Guardar respuesta',
        perdon: () => { const { est, ...x } = p; return E.si === 'No' ? { ...x, est: 'no', resp: { mot: porque(), quien: YO.n, f: HOYES } } : { ...x, quien: YO.n, f: HOYES, pidio: p.quien }; },
        hecho: E.si === 'No' ? `No se perdonó. Ya le avisamos a ${p.quien.split(' ')[0]}.` : `Se le perdonó ${f ? 'la falta' : 'el tiempo'} a ${nombre(D.c)}. Ya les avisamos.` }; },
  };
  const modoPerdon = () => E.corrige || D.por ? '' : E.perdona ? 'perdonar' : esperaPerdon(D) ? perdon(D).est === 'pide' ? 'aprobar' : 'perdonar' : '';
  const caso = () => modoPerdon() ? PERDONAR[modoPerdon()]() : CASOS[E.corrige || ['dia', 'vendio'].includes(D.por) || D.est === 'espera' || (D.est === 'viene' && E.corrige) ? 'dia' : D.por]();
  // Lo perdonado se lee debajo de lo que pasó: cuánto, por qué y quién
  function delPerdon(u) {
    const p = perdon(D); if (!p) return '';
    const en = (x) => `${x.mot}. ${x.quien.split(' ')[0]}, ${Number(x.f.slice(8))} de ${delMes(x.f)}`, cuanto = esFalta(D) ? 'La falta' : dura(minutosDe(D, p));
    if (p.est === 'no') return u('corazon', 'No se perdonó', cuanto, en(p.resp));
    if (p.est === 'pide') return u('corazon', 'Perdón pedido', cuanto, `${en(p)}. Falta que lo aprueben`);
    return u('corazon', 'Se le perdonó', cuanto, `${en(p)}${p.est ? '. Falta revisarlo' : ''}`) + (esFalta(D) ? '' : u('listo', 'Cuentan', cuentan(D) ? dura(cuentan(D)) : 'Ninguno'));
  }
  // Un día que no espera nada: lo que marcó y, si se corrigió, quién y por qué
  function hechos() {
    const f = D.fx, u = (i, k, v, mas = '') => dato(i, k, v, mas), quien = f.quien ? `${f.quien.split(' ')[0]} el ${Number(f.f.slice(8))} de ${delMes(f.f)}` : '';
    const lado = (k, m0, m, extra) => m == null ? 'No marcó' : `${hora(m)}${extra}`, nota = (m0, m) => m0 !== m ? `${m0 == null ? 'No marcó' : `Marcó ${hora(m0)}`}: ${f.mot[0].toLowerCase()}${f.mot.slice(1)}. Lo puso ${quien}` : '';
    const vino = D.e != null, otra = { falta: 'Faltó', permiso: `Permiso, ${f.pago ? 'se le paga' : 'no se le paga'}`, medico: 'Descanso médico' }[f.que];
    return `<dl class="datos">${D.va ? u('fecha', 'Horario', `${hora(D.va[0])} a ${hora(D.va[1])}`) : u('fecha', 'Horario', FERIADOS[D.f] ? 'Feriado' : 'Día libre')}
      ${otra ? u('personal', 'Ese día', otra, `Lo puso ${quien}`) + (esFalta(D) ? delPerdon(u) : '') : `${vino || D.f <= HOYES ? u('sol', 'Entrada', lado('e', D.e0, D.e, ''), [D.tarde ? `${dura(D.tarde)} tarde` : '', nota(D.e0, D.e)].filter(Boolean).join('. ')) : ''}${vino && !(D.hoy && D.s == null) ? u('puerta', 'Salida', lado('s', D.s0, D.s, ''), [D.antes && D.s != null ? `${dura(D.antes)} antes` : '', nota(D.s0, D.s)].filter(Boolean).join('. ')) : ''}
        ${vino && D.s != null ? u('hora', 'Trabajó', dura(D.s - D.e - (D.va && D.s - D.e > 300 ? D.ref : 0)), D.va && D.ref && D.s - D.e > 300 ? 'Sin contar el refrigerio' : '') : ''}
        ${D.tarde ? delPerdon(u) : ''}${f.que === 'demas' ? u('mas', 'Horas extra', f.si ? dura(D.mas) : 'No', `${f.mot ? `${f.mot}. ` : ''}Lo puso ${quien}`) : ''}${f.que === 'libre' ? u('mas', 'Otro día libre', f.otro ? 'Sí' : 'No, se le paga', `Lo puso ${quien}`) : ''}`}</dl>`;
  }
  const puedeTocar = () => PUEDE('resolver') && !mio(D.c);
  // El botón queda apagado mientras falte algo; si lo tocan, dice qué (docs/04, regla 8)
  const apagado = (k) => apagar($('#dlg [data-guardar]'), k.falta().some(([, t]) => t));
  function ventana(foco) {
    const abierto = (puedeTocar() && (E.corrige || D.por || D.est === 'espera')) || modoPerdon(), p = perdon(D), suyo = p && (PUEDE('tope') || p.quien === YO.n), k = abierto ? caso() : null, r = abierto ? enReloj() : D, tono = r.s != null ? 'sale' : 'entra', titulo = k ? k.q : `${nombre(D.c)}, ${fechaDe(D.f)}`;
    $('#dlg').innerHTML = `<div class="dialog as-v as-v--${tono}" role="dialog" aria-modal="true" aria-label="${titulo}"><div class="as-v__r">${persona(D.c.n, D.va, r.e, r.s, r.s ?? (D.hoy && r.e != null ? SON : 0))}</div><div class="as-v__d"><h2 tabindex="-1">${titulo}</h2>
      ${k ? `<p class="as-v__s"><b>${mayus(D.hoy ? 'hoy' : fechaDe(D.f))}.</b> ${k.sabe}</p>${k.html}${enQue() ? `<p class="nota" role="note">${enQue()}</p>` : ''}<div class="dialog__acts"><button class="btn btn--pri" type="button" data-guardar>${k.ok}</button>${k.quitar ? '<button class="btn btn--sec" type="button" data-quitar>Quitar el perdón</button>' : ''}<button class="btn btn--sec" type="button" data-cerrar>Cancelar</button></div>`
        : `${hechos()}${mio(D.c) && PUEDE('resolver') ? '<p class="nota" role="note">Tus días los revisa recursos humanos.</p>' : ''}<div class="dialog__acts"><button class="btn btn--pri" type="button" data-cerrar>Cerrar</button>${puedePerdonar(D) ? p && p.est !== 'no' ? suyo ? `<button class="btn btn--sec" type="button" data-quitar>${p.est === 'pide' ? 'Quitar el pedido' : 'Quitar el perdón'}</button>` : '' : '<button class="btn btn--sec" type="button" data-perdonar>Perdonar</button>' : ''}${puedeTocar() ? `<button class="btn btn--sec" type="button" data-corregir>${D.est === 'viene' ? 'Anotar un permiso' : 'Corregir'}</button>` : ''}</div>`}</div></div>`;
    $('#dlg').hidden = false; $('#main').inert = $('#riel').inert = true;
    if (k) apagado(k);
    if (k && MARCAS) k.falta().forEach(([id, t]) => senalar(id, t));
    const el = $(foco || 'h2', $('#dlg')); if (el) el.focus();
  }
  function abrir(u, f, corrige) { D = diaDe(de(u), f); VUELVE = `[data-abre="${u} ${f}"]`; MARCAS = false; E = {}; ventana(); if (corrige) corregir(); }
  function corregir() { E = { corrige: true, ...(D.e != null ? { que: 'vino', e: hora(D.e), s: D.s == null ? '' : hora(D.s) } : ['falta', 'permiso', 'medico'].includes(D.fx.que) ? { que: D.fx.que } : {}) }; ventana(); }
  function perdonar() { E = { perdona: true }; MARCAS = false; ventana(); }
  const cerrar = () => { $('#dlg').hidden = true; $('#main').inert = $('#riel').inert = false; D = M = null; const b = $(VUELVE); if (b) b.focus(); };
  function quitar() { const p = perdon(D), pide = p.est === 'pide', n = nombre(D.c), v = VUELVE; p.est = 'quitado'; HECHO = pide ? 'Se quitó el pedido.' : `Se quitó el perdón de ${n}. Ya le avisamos.`; cerrar(); pintar(v); }
  function guardar() {
    const k = caso(); MARCAS = true; if (!sinFaltas(k.falta())) return;
    if (k.perdon) { PERDONES[`${D.c.id} ${D.f}`] = k.perdon(); HECHO = k.hecho; const v = VUELVE; cerrar(); pintar(v); if (!$(v)) { const s = $('.cola button, .li'); if (s) s.focus(); } return; }
    const x = (DISTINTO[D.c.id] || (DISTINTO[D.c.id] = {})), f = D.f, marca = { ...(x[f] || {}) };
    if (D.e0 == null) marca.e = ''; if (D.s0 == null && !D.hoy) marca.s = '';
    delete marca.por; marca.fijo = { ...(k.fijo().que === 'vino' && D.fx.que === 'vino' ? D.fx : {}), ...k.fijo(), quien: YO.n, f: HOYES }; x[f] = marca;
    // Corregida la salida, todavía puede quedar tiempo de más por responder
    const d = diaDe(D.c, f); if (d.mas && k.fijo().que === 'vino' && !D.hoy) marca.por = 'demas';
    // Si lo que se perdonó cambió, el perdón se revisa; si ya no hay nada que perdonar, se quita solo
    const pd = perdon(d); if (pd && f > PAGADO) pd.est = d.tarde || esFalta(d) ? pd.est === 'pide' ? 'pide' : 'cambio' : 'quitado';
    const kk = `${D.c.t} ${f.slice(0, 7)}`, otra = REV[kk] && !pagado(); if (otra) delete REV[kk];
    HECHO = `${k.hecho}${otra ? ` ${mayus(delMes(f))} queda otra vez por revisar.` : ''}`; const v = VUELVE; cerrar(); pintar(v); if (!$(v)) { const s = $('.cola button, .li'); if (s) s.focus(); }
  }

  // ---------- Lo que sale de la asistencia de una persona, en soles, y cómo se cambia ----------
  // M = { c, k }: la persona y, si se está cambiando, la línea. Nunca se descuenta más de lo calculado ni se paga menos de las horas extra aprobadas
  let M = null;
  const diasDe = (x) => { const n = x.dias.map((d) => Number(d.f.slice(8))), v = n.length > 1 ? `${n.slice(0, -1).join(', ')} y ${n.at(-1)}` : n[0]; return x.dias.length > 1 ? `Los días ${v}` : `${mayus(DIASEM[semana(x.dias[0].f)])} ${v}`; };
  const cuantoDe = (x) => x.k === 'falta' ? '' : `, ${dura(x.k === 'tarde' ? suma(x.dias, 'cuentan') : suma(x.dias, 'mas'))}`;
  const escrito = () => /^\d{1,5}([.,]\d{1,2})?$/.test((E.monto || '').trim()) ? Math.round(Number(E.monto.trim().replace(',', '.')) * 100) : null;
  const quedaEn = (x) => x.signo < 0 && E.cuanto === 'nada' ? 0 : x.signo < 0 && E.cuanto !== 'parte' ? null : escrito();
  const malMonto = (x) => { const m = escrito(); return x.signo < 0 ? m > 0 && m < x.calc ? '' : `Escribe menos de ${S(x.calc)}.` : m > x.calc ? '' : `Escribe más de ${S(x.calc)}.`; };
  const faltaSoles = (x) => [...(x.signo < 0 ? [['cuanto', E.cuanto ? '' : 'Elige una.'], ...(E.cuanto === 'parte' ? [['monto', malMonto(x)]] : [])] : [['monto', malMonto(x)]]), ...faltaMotivo()];
  // Lo calculado y lo que queda, uno debajo del otro
  function barraSoles(x) {
    const q = quedaEn(x), vale = q != null && (x.signo < 0 ? q < x.calc : q > x.calc), todo = Math.max(x.calc, vale ? q : 0), b = (t, n, clase) => `<div class="cam__f"><span>${t}</span><i class="${clase}" style="--w:${(n / todo * 100).toFixed(1)}%"></i><b>${S(n)}</b></div>`;
    return `<div class="cam">${b('Se calculó', x.calc, 'cam__a')}${vale ? b('Quedará', q, 'cam__b') : ''}</div>`;
  }
  function ventanaSoles(foco) {
    const { c, k } = M, xs = lineasDe(c, MES), x = xs.find((y) => y.k === k), abierto = `${MES}-31` > PAGADO, n = nombre(c), otra = FIJO[c.id] === 0;
    const linea1 = (y) => `<li><span class="so__i so__i--${y.k}">${linea(ICONOS[y.icono])}</span><span class="so__t"><b>${y.n}</b><small>${diasDe(y)}${cuantoDe(y)}</small>${y.x ? `<small${y.movio ? ' class="so__m"' : ''}>${y.movio ? `Su asistencia cambió: antes se calculó ${S(y.signo * y.x.calc)} y ahora ${S(y.signo * y.calc)}` : `Se calculó ${S(y.signo * y.calc)}. ${esc(y.x.mot)}. ${y.x.quien.split(' ')[0]}, ${Number(y.x.f.slice(8))} de ${delMes(y.x.f)}`}</small>` : ''}</span><strong>${S(y.signo * y.queda)}</strong>${abierto && !otra ? `<button class="btn btn--sec" type="button" data-linea="${y.k}" aria-label="${y.movio ? 'Revisar' : 'Cambiar'} ${y.n.toLowerCase()}">${y.movio ? 'Revisar' : 'Cambiar'}</button>` : ''}</li>`;
    $('#dlg').innerHTML = x ? caja(x.signo < 0 ? `¿Cuánto se le descuenta a ${n}?` : `¿Cuánto se le paga a ${n}?`, `<p>${x.n} de ${delMes(MES)}: ${diasDe(x).toLowerCase()}${cuantoDe(x)}.</p><div id="cam">${barraSoles(x)}</div>
        ${x.signo < 0 ? pide('cuanto', 'Se le descuenta', [['nada', 'Nada'], ['parte', 'Una parte']]) : ''}${x.signo > 0 || E.cuanto === 'parte' ? `<label class="campo campo--h"><span class="campo__label">¿Cuántos soles?</span><input type="text" inputmode="decimal" autocomplete="off" maxlength="8" data-campo="monto" aria-describedby="falta-monto" value="${esc(E.monto || '')}">${aviso('monto')}</label>` : ''}
        ${pideMotivo('¿Por qué?', x.signo < 0 ? ['Avisó a tiempo', 'Emergencia familiar', 'Fue por la tienda'] : ['Se acordó otro monto', 'Trabajó en un día difícil'])}
        <div class="dialog__acts"><button class="btn btn--pri" type="button" data-guardar-soles>Guardar cambio</button>${x.x ? '<button class="btn btn--sec" type="button" data-quitar-soles>Quitar el cambio</button>' : ''}<button class="btn btn--sec" type="button" data-volver>Volver</button></div>`, 'so-v')
      : caja(`${n}, ${delMes(MES)}`, `<p>${otra ? `${n} gana solo comisión: no se le descuenta nada por su asistencia.` : 'Lo que su asistencia cambia en su pago, antes de AFP u ONP.'}</p><ul class="so">${xs.map(linea1).join('')}</ul><div class="dialog__acts"><button class="btn btn--pri" type="button" data-cerrar>Cerrar</button></div>`, 'so-v');
    $('#dlg').hidden = false; $('#main').inert = $('#riel').inert = true;
    if (x) { apagar($('#dlg [data-guardar-soles]'), faltaSoles(x).some(([, t]) => t)); if (MARCAS) faltaSoles(x).forEach(([id, t]) => senalar(id, t)); }
    $('#dlg h2').tabIndex = -1; const el = $(foco || 'h2', $('#dlg')); if (el) el.focus();
  }
  function cambiarLinea(k) { M.k = k; MARCAS = false; const y = lineasDe(M.c, MES).find((z) => z.k === k); E = y.x ? { cuanto: y.x.queda ? 'parte' : 'nada', monto: y.x.queda ? (y.x.queda / 100).toFixed(2) : '' } : {}; ventanaSoles(); }
  function guardarSoles(quita) {
    const { c, k } = M, x = lineasDe(c, MES).find((y) => y.k === k), id = `${c.id} ${MES} ${k}`, v = VUELVE;
    if (quita) { delete CAMBIOS[id]; HECHO = `Se quitó el cambio de ${nombre(c)}. Vuelve a ${S(x.calc)}.`; } else { MARCAS = true; if (!sinFaltas(faltaSoles(x))) return; const queda = quedaEn(x); CAMBIOS[id] = { queda, calc: x.calc, mot: porque(), quien: YO.n, f: HOYES }; HECHO = x.signo < 0 ? queda ? `A ${nombre(c)} se le descontarán ${S(queda)} en vez de ${S(x.calc)}.` : `A ${nombre(c)} no se le descontará nada por ${k === 'falta' ? 'su falta' : 'llegar tarde'}.` : `A ${nombre(c)} se le pagarán ${S(queda)} por sus horas extra.`; }
    cerrar(); pintar(v);
  }

  // ---------- Dar el mes por revisado ----------
  const abrirCaja = (html) => { VUELVE = '[data-revisar]'; $('#dlg').innerHTML = html; $('#dlg').hidden = false; $('#main').inert = $('#riel').inert = true; const b = $('#dlg .btn--pri, #dlg button'); if (b) b.focus(); };
  function revisar() {
    const faltan = pendientes(MES, true);
    if (faltan.length) return abrirCaja(caja(`Falta resolver ${plural(faltan.length, 'día', 'días')}`, `<p>Después podrás dar ${delMes(MES)} por revisado.</p><div class="cola__l">${faltan.map((d) => mio(d.c) ? `<div>${cara(d.c.n)}<span><b>${nombre(d.c)}</b>${dice(d)}<small>${cuando(d.f)}. Lo revisa recursos humanos</small></span></div>` : `<button type="button" ${abreDia(d)}>${cara(d.c.n)}<span><b>${nombre(d.c)}</b>${dice(d)}<small>${cuando(d.f)}</small></span></button>`).join('')}</div><div class="dialog__acts"><button class="btn btn--sec" type="button" data-cerrar>Cerrar</button></div>`));
    const ds = gente().flatMap((c) => pasados(MES).map((f) => diaDe(c, f))), uno = (n, t) => `<li><b>${n || '0'}</b>${t}</li>`;
    abrirCaja(caja(`¿Dar ${delMes(MES)} por revisado?`, `<ul class="res">${uno(ds.filter(cuentan).length, 'tardanzas')}${uno(ds.filter(faltaDe).length, 'faltas')}${uno(corto(suma(ds, 'mas')), 'de horas extra')}</ul><p>Recursos humanos usará estos datos para los sueldos. Si corriges un día, tendrás que revisarlo otra vez.</p><div class="dialog__acts"><button class="btn btn--pri" type="button" data-si>Dar por revisado</button><button class="btn btn--sec" type="button" data-cerrar>Cancelar</button></div>`));
  }

  // ---------- Eventos ----------
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.closest('.proto')) return;
    const d = b.dataset;
    if ('cerrar' in d) return cerrar();
    if ('guardar' in d) return guardar();
    if ('corregir' in d) return corregir();
    if ('perdonar' in d) return perdonar();
    if ('quitar' in d) return quitar();
    if ('si' in d) { REV[`${TIE} ${MES}`] = [YO.n, HOYES]; HECHO = `${mayus(delMes(MES))} quedó revisado. Ya le avisamos a recursos humanos.`; cerrar(); return pintar(); }
    if ('soles' in d) { if (HECHO) { HECHO = ''; pintar(); } M = { c: de(d.soles) }; E = {}; VUELVE = `[data-soles="${d.soles}"]`; return ventanaSoles(); }
    if ('linea' in d) return cambiarLinea(d.linea);
    if ('volver' in d) { const k = M.k; M.k = ''; return ventanaSoles(`[data-linea="${k}"]`); }
    if ('guardarSoles' in d) return guardarSoles();
    if ('quitarSoles' in d) return guardarSoles(true);
    if ('abre' in d) { const [u, f] = d.abre.split(' '); if (HECHO) { HECHO = ''; pintar(); } return abrir(u, f); }
    if ('revisar' in d) return revisar();
    HECHO = '';
    if ('dia' in d) { DIA = iso(dia(DIA) + Number(d.dia)); pintar(`[data-dia="${d.dia}"]:not(:disabled), [data-dia="-1"]`); }
    else if ('hoy' in d) { DIA = HOYES; pintar('[data-dia="-1"]'); }
    else if ('mes' in d) { MES = iso(dia(`${MES}-01`) + (d.mes === '1' ? 32 : -1)).slice(0, 7); pintar(`[data-mes="${d.mes}"]:not(:disabled), [data-mes]:not(:disabled)`); }
    else if ('ver' in d) { MES = d.ver === 'mes' ? HOYES.slice(0, 7) : ''; pintar(`[data-ver="${d.ver}"]`); }
    else if ('bajar' in d) { HECHO = `Se está descargando la asistencia de ${delMes(MES)}.`; pintar('[data-bajar]'); }
    else if ('reintentar' in d) { cfg.error = false; pintar(); }
  });
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'tie') { TIE = t.value; HECHO = ''; pintar('#tie'); return; }
    if (M && M.k) { if (t.type === 'radio') { E[t.name] = t.value; return ventanaSoles(`[name="${t.name}"]:checked`); } E[t.dataset.campo] = t.value; const x = lineasDe(M.c, MES).find((y) => y.k === M.k), xs = faltaSoles(x); $('#cam').innerHTML = barraSoles(x); apagar($('#dlg [data-guardar-soles]'), xs.some(([, m]) => m)); if (MARCAS) xs.forEach(([id, m]) => senalar(id, m)); return; }
    if (!D) return;
    if (t.type === 'radio') { E[t.name] = t.value; ventana(`[name="${t.name}"]:checked`); return; }
    E[t.dataset.campo] = t.value;
    const r = enReloj(), v = $('.as-v'); $('.as-v__r').innerHTML = persona(D.c.n, D.va, r.e, r.s, r.s ?? (D.hoy && r.e != null ? SON : 0)); v.classList.toggle('as-v--sale', r.s != null); v.classList.toggle('as-v--entra', r.s == null);
    if ($('#tope')) { $('#tope').innerHTML = barraTope(); $('#dlg [data-guardar]').textContent = okPerdon(); }
    apagado(caso());
    if (MARCAS) caso().falta().forEach(([id, x]) => senalar(id, x));
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#dlg').hidden) cerrar(); });
  ICONOS.puerta = '<path d="M27 8H10V40H27M20 24H42M33 15L42 24L33 33"/>';
  pintar();
  if (cfg.abre) abrir(...cfg.abre, cfg.corrige);
  if (cfg.perdona) perdonar();
  if (cfg.de) { M = { c: de(cfg.de) }; VUELVE = `[data-soles="${cfg.de}"]`; ventanaSoles(); if (cfg.linea) cambiarLinea(cfg.linea); }
  if (cfg.pon) { Object.assign(E, cfg.pon); if (M) ventanaSoles(); else ventana(); }
  if (cfg.revisa) revisar();
  if (cfg.tocar) $('#dlg [data-guardar], #dlg [data-si], #dlg [data-guardar-soles]').click();
}
