// Asistencia del día y del mes (RF-ASI-05 a 08). Usa admin.js, base.js, taller.js, pos-dibujos.js, reloj.js, personal-datos.js y asistencia-datos.js.
{
  const { h, hora, dura, persona } = RELOJ;
  const TOLERA = 5, MAS = 15;                                              // minutos: tolerancia y desde cuándo cuenta el tiempo de más (diseno.md §5)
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
    'recursos-humanos': { yo: 'rmedina', titulo: 'Recursos humanos, todas las tiendas' },
    'recursos-humanos-mes': { yo: 'rmedina', mes: '2027-02', titulo: 'Recursos humanos, el mes' },
    'solo-mirar': { yo: 'rbenavides', mira: true, titulo: 'Solo mirar' },
    'error': { error: true, titulo: 'No cargó' },
  };
  const cfg = abrirVista(VISTAS, 'hoy');
  if (cfg.mira) PERFIL.gerente.perms.delete('asistencia.resolver');         // ejemplo: el Administrador le dejó solo «ver»
  const YO = USUARIOS.find((x) => x.u === (cfg.yo || 'pleon')), PUEDE = (a) => permsDe(YO).has(`asistencia.${a}`), TODAS = YO.asig[0][1] === '*';
  $('#riel').innerHTML = riel(YO, PERFIL[YO.asig[0][0]].n, 'asistencia');

  const HOYES = cfg.hoy || EL_DIA, SON = h(cfg.son || '16:20');
  let TIE = TODAS ? '' : YO.asig[0][1], DIA = cfg.d || HOYES, MES = cfg.mes || '', HECHO = '', VUELVE = '';
  const REV = { 'CEN 2027-01': [PAT, '2027-02-01'], 'MIR 2027-01': [ANA, '2027-02-01'] };
  const iso = (n) => new Date(n * 864e5).toISOString().slice(0, 10), semana = (f) => new Date(dia(f) * 864e5).getUTCDay(), nombre = (c) => c.n.split(' ')[0];
  const DIASEM = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
  const delMes = (m) => MESES[Number(m.slice(5, 7)) - 1], mayus = (s) => s[0].toUpperCase() + s.slice(1), fechaDe = (f) => `${DIASEM[semana(f)]} ${Number(f.slice(8))} de ${delMes(f)}`;
  const gente = () => COLABORADORES.filter((c) => HORARIO[c.id] && (!TIE || c.t === TIE)), de = (u) => COLABORADORES.find((c) => c.id === u);
  const cara = (n) => `<span class="cara">${retrato(n)}</span>`;
  if (cfg.desfase) DISTINTO.mhuaman['2027-02-18'] = { e: '16:07', por: 'equipo', cree: '15:58' };
  if (cfg.vendio) DISTINTO.lvargas[EL_DIA] = { e: '', por: 'vendio', venta: '15:42' };
  if (cfg.son) DISTINTO.mhuaman[EL_DIA] = { e: '', fijo: { que: 'vino', e: '16:05', mot: 'No pudo con su PIN', quien: PAT, f: EL_DIA } };
  if (cfg.limpio) {
    PUESTAS.forEach(([u, f, x]) => { const d = DISTINTO[u][f]; delete d.por; d.fijo = { ...x, ...(x.s ? { s: hora(x.s) } : {}), quien: PAT, f: EL_DIA }; });
    delete DISTINTO.pleon['2027-02-17'].por; DISTINTO.pleon['2027-02-17'].fijo = { que: 'vino', s: '18:03', mot: 'Se olvidó', quien: 'Rosa Medina', f: '2027-02-18' };
  }

  // ---------- Un día de una persona ----------
  // Lo que marcó más lo que se corrigió: la marca queda como estaba (RF-ASI-06)
  const azar = (u, f, n) => [...`${u}${f}`].reduce((s, x) => (s * 31 + x.charCodeAt(0)) % 9973, 7) % n;
  function diaDe(c, f) {
    const [a, b, ref, libres] = HORARIO[c.id], x = (DISTINTO[c.id] || {})[f] || {}, fx = x.fijo || {}, hoy = f === HOYES, va = [h(a), h(b)], libre = libres.includes(semana(f));
    const marca = (k) => { if (k in x) return x[k] ? h(x[k]) : null; if (libre || FERIADOS[f] || f > HOYES) return null;
      if (hoy) { const t = k === 'e' ? HOY_MARCO[c.id] ? h(HOY_MARCO[c.id]) : va[0] - 3 : va[1] + 3; return t <= SON && !(k === 'e' && c.id === 'mhuaman') ? t : null; }
      return k === 'e' ? va[0] - 2 - azar(c.id, f, 11) : va[1] + azar(f, c.id, 10); };
    const puso = (k) => fx.que === 'vino' && fx[k] ? h(fx[k]) : null, e0 = marca('e'), s0 = marca('s'), e = puso('e') ?? e0, s = puso('s') ?? s0;
    const d = { c, f, va: libre || FERIADOS[f] ? null : va, ref, e, s, e0, s0, por: x.por || '', x, fx, hoy, tarde: 0, mas: 0, antes: 0 };
    if (f < c.entro || (c.salio && f > c.salio)) return { ...d, va: null, est: 'fuera' };
    if (d.va && e != null) { const t = e - va[0]; d.tarde = t > TOLERA ? t : 0; }
    if (d.va && s != null) { d.antes = Math.max(0, va[1] - s); d.mas = s - va[1] >= MAS ? s - va[1] : 0; }
    const est = d.por ? 'por' : ['falta', 'permiso', 'medico'].includes(fx.que) ? fx.que : FERIADOS[f] ? 'feriado' : libre && e == null ? 'libre' : f > HOYES ? 'viene' : hoy && e == null ? SON < va[0] ? 'viene' : 'espera' : hoy && s == null ? 'esta' : 'vino';
    return { ...d, est };
  }
  const pasados = (m) => { const xs = []; for (let n = dia(`${m}-01`); iso(n).startsWith(m); n += 1) xs.push(iso(n)); return xs; };
  // Lo que espera respuesta, lo más reciente primero. Lo de uno mismo lo resuelve otra persona
  const mio = (c) => c.n === YO.n;
  const pendientes = (m, conMio) => pasados(m).reverse().flatMap((f) => gente().map((c) => diaDe(c, f))).filter((d) => d.por && (conMio || !mio(d.c)));
  const DICE = { salida: 'No marcó su salida', dia: 'No marcó en todo el día', demas: (d) => `Se quedó ${dura(d.mas)} más`, libre: 'Vino en su día libre', equipo: 'El equipo tenía mal la hora', vendio: 'Vendió y no marcó su entrada' };
  const dice = (d) => typeof DICE[d.por] === 'function' ? DICE[d.por](d) : DICE[d.por];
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

  // ---------- El mes: una casilla por día ----------
  const suma = (ds, k) => ds.reduce((s, d) => s + (k === 'mas' ? d.fx.que === 'demas' && d.fx.si ? d.mas : 0 : d[k]), 0);
  const corto = (m) => m ? m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ''}` : '';
  function casilla(d) {
    const n = Number(d.f.slice(8)), k = d.est === 'por' ? 'por' : ['falta', 'permiso', 'medico', 'libre', 'feriado', 'fuera', 'viene', 'espera'].includes(d.est) ? d.est : d.tarde ? 'tarde' : d.fx.que === 'demas' && d.fx.si ? 'mas' : d.va ? 'ok' : d.fx.si ? 'suyo' : 'libre';
    if (['libre', 'feriado', 'fuera', 'viene'].includes(k)) return `<td class="ca ca--${k}"><span class="sr">${{ libre: 'Descansa', feriado: 'Feriado', fuera: 'No trabaja', viene: '' }[k]}</span></td>`;
    const v = { por: '?', falta: linea('<path d="M14 14L34 34M34 14L14 34"/>'), permiso: 'P', medico: 'M', tarde: d.tarde, mas: linea(ICONOS.mas), suyo: 'L', ok: '', espera: '' }[k];
    return `<td class="ca ca--${k}"><button type="button" ${abreDia(d)} aria-label="${nombre(d.c)}, ${n} de ${delMes(d.f)}: ${como(d)}"><i>${v}</i></button></td>`;
  }
  function mes() {
    const fs = pasados(MES), ts = TIE ? [TIE] : [...new Set(gente().map((c) => c.t))], r = TIE && REV[`${TIE} ${MES}`], abierto = MES === HOYES.slice(0, 7);
    const filaDe = (c) => { const ds = fs.map((f) => diaDe(c, f)); return `<tr><th scope="row">${cara(c.n)}${nombre(c)}</th>${ds.map(casilla).join('')}<td class="to">${corto(suma(ds, 'tarde'))}</td><td class="to">${ds.filter((d) => d.est === 'falta').length || ''}</td><td class="to">${corto(suma(ds, 'mas'))}</td></tr>`; };
    const estado = r ? `<p class="mes__e">${linea(ICONOS.listo)}Lo revisó ${r[0].split(' ')[0]} el ${Number(r[1].slice(8))} de ${delMes(r[1])}</p>` : abierto && TIE ? `<p class="mes__e">Se da por revisado desde el 1 de ${MESES[Number(MES.slice(5)) % 12]}</p>` : '';
    return `<section class="mes" aria-label="El mes"><header class="dia-t__c">${bola('atras', 'Mes anterior', `data-mes="-1"${MES === '2027-01' ? ' disabled' : ''}`, 'bola--lisa')}<h2>${mayus(delMes(MES))} de ${MES.slice(0, 4)}</h2>${bola('atras', 'Mes siguiente', `data-mes="1"${abierto ? ' disabled' : ''}`, 'bola--lisa bola--sig')}${estado}</header>
      <div class="mes__t"><table style="--n:${fs.length}"><thead><tr><th scope="col"><span class="sr">Persona</span></th>${fs.map((f) => `<th scope="col"${f === HOYES ? ' class="hoy"' : ''}><small>${DIASEM[semana(f)][0].toUpperCase()}</small>${Number(f.slice(8))}</th>`).join('')}<th scope="col" class="to">Tarde</th><th scope="col" class="to">Faltas</th><th scope="col" class="to">Extra</th></tr></thead>
      <tbody>${ts.map((t) => `${ts.length > 1 ? `<tr class="mes__s"><th scope="rowgroup" colspan="${fs.length + 4}">${SUCURSALES[t]}</th></tr>` : ''}${gente().filter((c) => c.t === t).map(filaDe).join('')}`).join('')}</tbody></table></div>
      <ul class="clave" aria-label="Qué significa cada casilla"><li class="ca ca--por"><i>?</i>Por resolver</li><li class="ca ca--ok"><i></i>A su hora</li><li class="ca ca--tarde"><i>12</i>Minutos tarde</li><li class="ca ca--falta"><i>${linea('<path d="M14 14L34 34M34 14L14 34"/>')}</i>Faltó</li><li class="ca ca--permiso"><i>P</i>Permiso</li><li class="ca ca--medico"><i>M</i>Descanso médico</li><li class="ca ca--mas"><i>${linea(ICONOS.mas)}</i>Horas extra</li><li class="ca ca--suyo"><i>L</i>Trabajó en su día libre</li></ul></section>`;
  }

  function pintar(enfocar) {
    const lado = MES ? 'mes' : 'dia', cierra = MES && TIE && MES < HOYES.slice(0, 7) && !REV[`${TIE} ${MES}`] && PUEDE('resolver');
    $('#main').innerHTML = `<header class="head"><h1>Asistencia${TODAS ? '' : ` de ${SUCURSALES[TIE]}`}</h1><nav class="segmentos" aria-label="Qué ver"><button type="button" data-ver="dia"${lado === 'dia' ? ' aria-current="page"' : ''}>Día</button><button type="button" data-ver="mes"${lado === 'mes' ? ' aria-current="page"' : ''}>Mes</button></nav>
        <div class="head__acts">${TODAS ? `<span class="sel"><select id="tie" aria-label="Tienda"><option value="">Todas las tiendas</option>${['CEN', 'MIR'].map((k) => `<option value="${k}"${k === TIE ? ' selected' : ''}>${SUCURSALES[k]}</option>`).join('')}</select></span>` : ''}${MES && PUEDE('exportar') ? '<button class="btn btn--sec btn--papel" type="button" data-bajar>Descargar Excel</button>' : ''}${cierra ? `<button class="btn btn--pri" type="button" data-revisar>Dar ${delMes(MES)} por revisado</button>` : ''}</div></header>
      ${HECHO ? `<p class="hecho" role="status">${linea(ICONOS.listo)}${HECHO}</p>` : ''}
      ${cfg.error ? `<section class="panel">${vacio('sinRed', 'No pudimos cargar la asistencia', 'Revisa la conexión y vuelve a intentar.', '<button class="btn btn--pri" type="button" data-reintentar>Volver a intentar</button>')}</section>` : MES ? mes() : `<div class="body">${PUEDE('resolver') ? cola() : ''}${linea1()}</div>`}`;
    const x = enfocar && $(enfocar); if (x) x.focus();
  }

  // ---------- La ventana de un día: su reloj a la izquierda y una sola pregunta a la derecha ----------
  // E = lo que se está respondiendo: { que, hora, e, s, mot, otro, pago, si, libre }
  let D = null, E = {}, MARCAS = false;
  const OTRO = 'Otro motivo', HORA = /^([01]?\d|2[0-3]):[0-5]\d$/, lee = (t) => HORA.test((t || '').trim()) ? h(t.trim()) : null;
  const opciones = (id, xs, clase = '') => `<div class="ops-g ${clase}" role="radiogroup" aria-labelledby="t-${id}" aria-describedby="falta-${id}" data-campo="${id}">${xs.map(([k, t, i]) => `<label><input type="radio" name="${id}" value="${k}"${E[id] === k ? ' checked' : ''}>${i ? linea(ICONOS[i]) : ''}${t}</label>`).join('')}</div>${aviso(id)}`;
  const pide = (id, t, xs, clase) => `<div class="campo"><span class="campo__label" id="t-${id}">${t}</span>${opciones(id, xs, clase)}</div>`;
  const campoHora = (id, t) => `<label class="campo campo--h"><span class="campo__label">${t}</span><input type="text" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="${hora(D.va ? D.va[id === 'e' ? 0 : 1] : id === 'e' ? 600 : 1140)}" data-campo="${id}" aria-describedby="falta-${id}" value="${esc(E[id] || '')}">${aviso(id)}</label>`;
  const MOTIVOS = ['Se olvidó', 'Falló el equipo', 'No pudo con su PIN', OTRO];
  const pideMotivo = (t, xs = MOTIVOS) => `${pide('mot', t, xs.map((x) => [x, x]), 'ops-g--dos')}${E.mot === OTRO ? `<label class="campo"><span class="campo__label">¿Cuál?</span><input type="text" autocomplete="off" maxlength="120" data-campo="otro" aria-describedby="falta-otro" value="${esc(E.otro || '')}">${aviso('otro')}</label>` : ''}`;
  const faltaMotivo = () => [['mot', E.mot ? '' : 'Elige uno.'], ...(E.mot === OTRO ? [['otro', (E.otro || '').trim() ? '' : 'Escribe el motivo.']] : [])];
  const porque = () => E.mot === OTRO ? (E.otro || '').trim() : E.mot;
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
      html: `${pide('si', 'Después de su hora', [['Sí, trabajó', 'Sí, trabajó'], ['No', 'No']])}${E.si === 'No' ? pideMotivo('¿Por qué se quedó?', ['Se quedó por su cuenta', 'Marcó tarde al irse', OTRO]) : E.si ? '<p class="nota">Contarán como horas extra.</p>' : ''}`,
      falta: () => [['si', E.si ? '' : 'Elige una.'], ...(E.si === 'No' ? faltaMotivo() : [])], ok: 'Guardar respuesta',
      fijo: () => ({ que: 'demas', si: E.si !== 'No', mot: E.si === 'No' ? porque() : '' }), hecho: E.si === 'No' ? `Guardado: ${nombre(D.c)} no tiene horas extra ese día. Ya le avisamos.` : `Horas extra de ${nombre(D.c)} guardadas. Ya le avisamos.` }),
    libre: () => ({ q: `¿${nombre(D.c)} trabajó en su día libre?`, sabe: `Marcó de ${hora(D.e)} a ${hora(D.s)}.`,
      html: `${pide('si', 'Ese día', [['Sí, trabajó', 'Sí, trabajó'], ['No', 'No']])}${E.si === 'No' ? pideMotivo('¿Por qué vino?', ['Vino a otra cosa', 'Marcó por error', OTRO]) : E.si ? pide('libre', '¿Le darán otro día libre?', [['Sí', 'Sí'], ['No', 'No, se le paga']]) : ''}`,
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
  const caso = () => CASOS[E.corrige || ['dia', 'vendio'].includes(D.por) || D.est === 'espera' || (D.est === 'viene' && E.corrige) ? 'dia' : D.por]();
  // Un día que no espera nada: lo que marcó y, si se corrigió, quién y por qué
  function hechos() {
    const f = D.fx, u = (i, k, v, mas = '') => dato(i, k, v, mas), quien = f.quien ? `${f.quien.split(' ')[0]} el ${Number(f.f.slice(8))} de ${delMes(f.f)}` : '';
    const lado = (k, m0, m, extra) => m == null ? 'No marcó' : `${hora(m)}${extra}`, nota = (m0, m) => m0 !== m ? `${m0 == null ? 'No marcó' : `Marcó ${hora(m0)}`}: ${f.mot[0].toLowerCase()}${f.mot.slice(1)}. Lo puso ${quien}` : '';
    const vino = D.e != null, otra = { falta: 'Faltó', permiso: `Permiso, ${f.pago ? 'se le paga' : 'no se le paga'}`, medico: 'Descanso médico' }[f.que];
    return `<dl class="datos">${D.va ? u('fecha', 'Horario', `${hora(D.va[0])} a ${hora(D.va[1])}`) : u('fecha', 'Horario', FERIADOS[D.f] ? 'Feriado' : 'Día libre')}
      ${otra ? u('personal', 'Ese día', otra, `Lo puso ${quien}`) : `${vino || D.f <= HOYES ? u('sol', 'Entrada', lado('e', D.e0, D.e, ''), [D.tarde ? `${dura(D.tarde)} tarde` : '', nota(D.e0, D.e)].filter(Boolean).join('. ')) : ''}${vino && !(D.hoy && D.s == null) ? u('puerta', 'Salida', lado('s', D.s0, D.s, ''), [D.antes && D.s != null ? `${dura(D.antes)} antes` : '', nota(D.s0, D.s)].filter(Boolean).join('. ')) : ''}
        ${vino && D.s != null ? u('hora', 'Trabajó', dura(D.s - D.e - (D.va && D.s - D.e > 300 ? D.ref : 0)), D.va && D.ref && D.s - D.e > 300 ? 'Sin contar el refrigerio' : '') : ''}
        ${f.que === 'demas' ? u('mas', 'Horas extra', f.si ? dura(D.mas) : 'No', `${f.mot ? `${f.mot}. ` : ''}Lo puso ${quien}`) : ''}${f.que === 'libre' ? u('mas', 'Otro día libre', f.otro ? 'Sí' : 'No, se le paga', `Lo puso ${quien}`) : ''}`}</dl>`;
  }
  const puedeTocar = () => PUEDE('resolver') && !mio(D.c);
  function ventana(foco) {
    const abierto = puedeTocar() && (E.corrige || D.por || D.est === 'espera'), k = abierto ? caso() : null, r = abierto ? enReloj() : D, tono = r.s != null ? 'sale' : 'entra', titulo = k ? k.q : `${nombre(D.c)}, ${fechaDe(D.f)}`;
    $('#dlg').innerHTML = `<div class="dialog as-v as-v--${tono}" role="dialog" aria-modal="true" aria-label="${titulo}"><div class="as-v__r">${persona(D.c.n, D.va, r.e, r.s, r.s ?? (D.hoy && r.e != null ? SON : 0))}</div><div class="as-v__d"><h2 tabindex="-1">${titulo}</h2>
      ${k ? `<p class="as-v__s"><b>${mayus(D.hoy ? 'hoy' : fechaDe(D.f))}.</b> ${k.sabe}</p>${k.html}${enQue() ? `<p class="nota" role="note">${enQue()}</p>` : ''}<div class="dialog__acts"><button class="btn btn--pri" type="button" data-guardar>${k.ok}</button><button class="btn btn--sec" type="button" data-cerrar>Cancelar</button></div>`
        : `${hechos()}${mio(D.c) && PUEDE('resolver') ? '<p class="nota" role="note">Tus días los revisa recursos humanos.</p>' : ''}<div class="dialog__acts"><button class="btn btn--pri" type="button" data-cerrar>Cerrar</button>${puedeTocar() ? `<button class="btn btn--sec" type="button" data-corregir>${D.est === 'viene' ? 'Anotar un permiso' : 'Corregir'}</button>` : ''}</div>`}</div></div>`;
    $('#dlg').hidden = false; $('#main').inert = $('#riel').inert = true;
    if (k && MARCAS) k.falta().forEach(([id, t]) => senalar(id, t));
    const el = $(foco || 'h2', $('#dlg')); if (el) el.focus();
  }
  function abrir(u, f, corrige) { D = diaDe(de(u), f); VUELVE = `[data-abre="${u} ${f}"]`; MARCAS = false; E = {}; ventana(); if (corrige) corregir(); }
  function corregir() { E = { corrige: true, ...(D.e != null ? { que: 'vino', e: hora(D.e), s: D.s == null ? '' : hora(D.s) } : ['falta', 'permiso', 'medico'].includes(D.fx.que) ? { que: D.fx.que } : {}) }; ventana(); }
  const cerrar = () => { $('#dlg').hidden = true; $('#main').inert = $('#riel').inert = false; D = null; const b = $(VUELVE); if (b) b.focus(); };
  function guardar() {
    const k = caso(); MARCAS = true; if (!sinFaltas(k.falta())) return;
    const x = (DISTINTO[D.c.id] || (DISTINTO[D.c.id] = {})), f = D.f, marca = { ...(x[f] || {}) };
    if (D.e0 == null) marca.e = ''; if (D.s0 == null && !D.hoy) marca.s = '';
    delete marca.por; marca.fijo = { ...(k.fijo().que === 'vino' && D.fx.que === 'vino' ? D.fx : {}), ...k.fijo(), quien: YO.n, f: HOYES }; x[f] = marca;
    // Corregida la salida, todavía puede quedar tiempo de más por responder
    const d = diaDe(D.c, f); if (d.mas && k.fijo().que === 'vino' && !D.hoy) marca.por = 'demas';
    const kk = `${D.c.t} ${f.slice(0, 7)}`, otra = REV[kk] && !pagado(); if (otra) delete REV[kk];
    HECHO = `${k.hecho}${otra ? ` ${mayus(delMes(f))} queda otra vez por revisar.` : ''}`; const v = VUELVE; cerrar(); pintar(v); if (!$(v)) { const s = $('.cola button, .li'); if (s) s.focus(); }
  }

  // ---------- Dar el mes por revisado ----------
  const abrirCaja = (html) => { VUELVE = '[data-revisar]'; $('#dlg').innerHTML = html; $('#dlg').hidden = false; $('#main').inert = $('#riel').inert = true; const b = $('#dlg .btn--pri, #dlg button'); if (b) b.focus(); };
  function revisar() {
    const faltan = pendientes(MES, true);
    if (faltan.length) return abrirCaja(caja(`Falta resolver ${plural(faltan.length, 'día', 'días')}`, `<p>Después podrás dar ${delMes(MES)} por revisado.</p><div class="cola__l">${faltan.map((d) => mio(d.c) ? `<div>${cara(d.c.n)}<span><b>${nombre(d.c)}</b>${dice(d)}<small>${cuando(d.f)}. Lo revisa recursos humanos</small></span></div>` : `<button type="button" ${abreDia(d)}>${cara(d.c.n)}<span><b>${nombre(d.c)}</b>${dice(d)}<small>${cuando(d.f)}</small></span></button>`).join('')}</div><div class="dialog__acts"><button class="btn btn--sec" type="button" data-cerrar>Cerrar</button></div>`));
    const ds = gente().flatMap((c) => pasados(MES).map((f) => diaDe(c, f))), uno = (n, t) => `<li><b>${n || '0'}</b>${t}</li>`;
    abrirCaja(caja(`¿Dar ${delMes(MES)} por revisado?`, `<ul class="res">${uno(ds.filter((d) => d.tarde).length, 'tardanzas')}${uno(ds.filter((d) => d.est === 'falta').length, 'faltas')}${uno(corto(suma(ds, 'mas')), 'de horas extra')}</ul><p>Recursos humanos usará estos datos para los sueldos. Si corriges un día, tendrás que revisarlo otra vez.</p><div class="dialog__acts"><button class="btn btn--pri" type="button" data-si>Dar por revisado</button><button class="btn btn--sec" type="button" data-cerrar>Cancelar</button></div>`));
  }

  // ---------- Eventos ----------
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.closest('.proto')) return;
    const d = b.dataset;
    if ('cerrar' in d) return cerrar();
    if ('guardar' in d) return guardar();
    if ('corregir' in d) return corregir();
    if ('si' in d) { REV[`${TIE} ${MES}`] = [YO.n, HOYES]; HECHO = `${mayus(delMes(MES))} quedó revisado. Ya le avisamos a recursos humanos.`; cerrar(); return pintar(); }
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
    if (!D) return;
    if (t.type === 'radio') { E[t.name] = t.value; ventana(`[name="${t.name}"]:checked`); return; }
    E[t.dataset.campo] = t.value;
    const r = enReloj(), v = $('.as-v'); $('.as-v__r').innerHTML = persona(D.c.n, D.va, r.e, r.s, r.s ?? (D.hoy && r.e != null ? SON : 0)); v.classList.toggle('as-v--sale', r.s != null); v.classList.toggle('as-v--entra', r.s == null);
    if (MARCAS) caso().falta().forEach(([id, x]) => senalar(id, x));
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#dlg').hidden) cerrar(); });
  ICONOS.puerta = '<path d="M27 8H10V40H27M20 24H42M33 15L42 24L33 33"/>';
  pintar();
  if (cfg.abre) abrir(...cfg.abre, cfg.corrige);
  if (cfg.pon) { Object.assign(E, cfg.pon); ventana(); }
  if (cfg.revisa) revisar();
  if (cfg.tocar) $('#dlg [data-guardar], #dlg [data-si]').click();
}
