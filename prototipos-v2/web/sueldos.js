// Pago de sueldos (CU-16, RF-REM-08 a 10), con su asistencia y sus adelantos (RF-REM-15 a 19). Usa admin.js, catalogo-datos.js, catalogo-dibujos.js, base.js, taller.js, pos-dibujos.js, comisiones-datos.js y sueldos-datos.js.
{
  const COMENTARIO = 'Perdónale a Pedro la tardanza del 13: ese día fue al banco por la tienda.';
  const VISTAS = {
    'julio': { titulo: 'Julio, por revisar' },
    'llego-a-la-meta': { sel: 'aquispe', titulo: 'Llegó a su meta' },
    'entro-a-mitad': { sel: 'raguilar', titulo: 'Empezó a mitad de mes' },
    'sueldo-fijo': { sel: 'pleon', titulo: 'Solo sueldo fijo' },
    'con-ajuste': { sel: 'ktorres', titulo: 'Con movilidad' },
    'con-descuentos': { sel: 'phuaman', titulo: 'Con falta, tardanzas y adelanto' },
    'tardanzas': { sel: 'phuaman', ver: 'tarde', titulo: 'Sus tardanzas' },
    'falta': { sel: 'phuaman', ver: 'faltas', titulo: 'Su falta' },
    'horas-extra': { sel: 'rdiaz', ver: 'extra', titulo: 'Sus horas extra' },
    'feriado': { sel: 'jramos', ver: 'feriado', titulo: 'Trabajó un feriado' },
    'de-junio': { sel: 'nvega', titulo: 'Horas extra que faltó pagar en junio' },
    'perdonar': { sel: 'phuaman', ver: 'tarde', dlg: 'perdonar', titulo: 'Perdonar tardanzas' },
    'perdonar-minutos': { sel: 'phuaman', ver: 'tarde', dlg: 'perdonar', cuanto: 'Algunos minutos', pon: { 'p-n': '20' }, titulo: 'Perdonar algunos minutos' },
    'perdonar-falta': { sel: 'phuaman', ver: 'tarde', dlg: 'perdonar', cuanto: 'Algunos minutos', pon: { 'p-n': '60' }, tocar: true, titulo: 'Perdonar, faltan datos' },
    'perdonado': { sel: 'phuaman', ver: 'tarde', dlg: 'perdonar', cuanto: 'Algunos minutos', pon: { 'p-n': '20' }, mot: 'Fue por la tienda', tocar: true, titulo: 'Tardanza perdonada' },
    'falta-perdonada': { sel: 'phuaman', ver: 'faltas', dlg: 'perdonar', mot: 'Avisó a tiempo', tocar: true, titulo: 'Falta perdonada' },
    'sin-monto': { sinMonto: true, sel: 'mhuaman', ver: 'extra', titulo: 'Solo comisión, falta el monto' },
    'poner-monto': { sinMonto: true, sel: 'mhuaman', ver: 'extra', dlg: 'monto', titulo: 'Poner el monto' },
    'poner-monto-falta': { sinMonto: true, sel: 'mhuaman', ver: 'extra', dlg: 'monto', tocar: true, titulo: 'Poner el monto, faltan datos' },
    'falta-revisar': { sinMonto: true, falta: true, titulo: 'Falta revisar una tienda' },
    'no-se-puede-enviar': { sinMonto: true, falta: true, dlg: 'pendiente', titulo: 'Todavía no se puede enviar' },
    'sus-ventas': { sel: 'dramos', ver: 'ventas', titulo: 'De dónde salen sus comisiones' },
    'una-venta': { sel: 'dramos', ver: 'ventas', doc: 'B001-004512', titulo: 'Una de sus ventas' },
    'sus-devoluciones': { sel: 'dramos', ver: 'dev', titulo: 'Sus devoluciones' },
    'una-tienda': { t: 'SIS', titulo: 'Solo una tienda' },
    'sumar': { sel: 'ktorres', dlg: 'ajuste', titulo: 'Sumar a un sueldo' },
    'descontar': { sel: 'lvargas', dlg: 'ajuste', signo: 'Descontar', pon: { 'a-monto': '50' }, mot: 'Se le pagó de más', titulo: 'Descontar de un sueldo' },
    'ajuste-falta': { sel: 'ktorres', dlg: 'ajuste', tocar: true, titulo: 'Sumar, faltan datos' },
    'descontar-de-mas': { sel: 'lvargas', dlg: 'ajuste', signo: 'Descontar', pon: { 'a-monto': '5000' }, mot: 'Se le pagó de más', tocar: true, titulo: 'Descontar más de lo que gana' },
    'ajuste-guardado': { sel: 'ktorres', dlg: 'ajuste', pon: { 'a-monto': '150' }, mot: 'Bono', tocar: true, titulo: 'Ajuste guardado' },
    'enviar': { dlg: 'enviar', titulo: 'Enviar con ventas que faltan' },
    'enviado': { dlg: 'enviar', tocar: true, titulo: 'Enviado a gerencia' },
    'gerente': { yo: 'rbenavides', est: 'gerencia', titulo: 'Gerente, por aprobar' },
    'devolver': { yo: 'rbenavides', est: 'gerencia', dlg: 'devolver', titulo: 'Gerente, devolver' },
    'devolver-falta': { yo: 'rbenavides', est: 'gerencia', dlg: 'devolver', tocar: true, titulo: 'Devolver, falta decir qué' },
    'devuelto-gerente': { yo: 'rbenavides', est: 'gerencia', dlg: 'devolver', pon: { 'd-que': COMENTARIO }, tocar: true, titulo: 'Gerente, ya lo devolvió' },
    'aprobado-gerente': { yo: 'rbenavides', est: 'gerencia', aprueba: true, titulo: 'Gerente, aprobado' },
    'gerente-perdonado': { yo: 'rbenavides', est: 'gerencia', sel: 'phuaman', ver: 'tarde', perdona: true, titulo: 'Gerente, ve lo perdonado' },
    'devuelto': { com: COMENTARIO, sel: 'phuaman', titulo: 'Gerencia lo devolvió' },
    'aprobado': { est: 'aprobado', titulo: 'Aprobado, falta cerrar' },
    'cerrar': { est: 'aprobado', dlg: 'cerrar', titulo: 'Cerrar el mes' },
    'cerrado': { est: 'aprobado', dlg: 'cerrar', tocar: true, titulo: 'Mes cerrado' },
    'contador': { yo: 'scampos', est: 'cerrado', titulo: 'Contador' },
    'mes-anterior': { mes: '2027-06', titulo: 'Junio, ya cerrado' },
    'mes-siguiente': { mes: '2027-08', titulo: 'Agosto, recién empieza' },
    'administrador': { yo: 'eparedes', titulo: 'Administrador, solo mira' },
    'a-mano': { mano: true, sel: 'rdiaz', titulo: 'Hasta setiembre, todo a mano' },
    'a-mano-descontar': { mano: true, sel: 'phuaman', dlg: 'ajuste', signo: 'Descontar', pon: { 'a-monto': '200' }, mot: 'Adelanto', titulo: 'Hasta setiembre, descontar a mano' },
    'quincena': { mes: '2027-08', quincena: true, titulo: 'Quincena por pagar' },
    'quincena-sin-alguien': { mes: '2027-08', quincena: true, sinQ: 'dramos', titulo: 'Alguien no la recibe' },
    'quincena-pagada': { mes: '2027-08', quincena: true, pagaQ: true, titulo: 'Quincena pagada' },
    'con-quincena': { sel: 'phuaman', quincena: true, titulo: 'Fin de mes con quincena' },
    'error': { error: true, titulo: 'No cargó' },
  };
  const cfg = abrirVista(VISTAS, 'julio'), YO = USUARIOS.find((x) => x.u === (cfg.yo || 'rmedina')), PUEDE = (a) => permsDe(YO).has(`personal.${a}`);
  DESTINOS.personal = 'web-personal.html'; DESTINOS.reportes = 'web-reportes.html'; DESTINOS.finanzas = 'web-finanzas.html';
  $('#riel').innerHTML = riel(YO, PERFIL[YO.asig[0][0]].n, 'personal');

  const PREPARA = 'Rosa Medina', APRUEBA = 'Raúl Benavides';
  // abierto → gerencia → aprobado → cerrado (docs/02 §6.4). Lo cerrado no se cambia
  const EST = { '2027-06': 'cerrado', '2027-07': cfg.est || 'abierto' };
  // Hasta que empiece el descuento automático (cierre de octubre), estos motivos se anotan a mano; después se retiran para no descontar dos veces
  if (cfg.mano) { ASISTENCIA['2027-07'] = {}; CUOTAS['2027-07'] = {}; AJUSTES['2027-07'].rdiaz = [[8000, 'Horas extra']]; }
  // La quincena es opcional: se enciende en Reglas y cada persona puede preferir todo a fin de mes
  if (cfg.quincena) { REGLAS_ASI[0].quincena = 40; QUINCENAS['2027-07'] = Object.fromEntries(PAGOS.map((q) => [q.id, quincenaDe(q, '2027-07')])); }
  if (cfg.sinQ) SIN_QUINCENA.add(cfg.sinQ);
  if (cfg.sinMonto) ASISTENCIA['2027-07'].mhuaman = { extra: [[16, 120, '20:00']] };
  if (cfg.perdona) PERDONES['2027-07'].phuaman = { tarde: { min: 20, mot: 'Fue por la tienda', quien: 'Rosa Medina', f: '2027-08-02' } };
  // Tiendas que no dieron su mes por revisado: con una sola no se envía (diseno.md §5.4)
  const SIN_REVISAR = cfg.falta ? { SIS: ['Hugo Salas', 'Nora Vega no marcó su salida el 22'] } : {}, AVISADOS = new Set();
  let MES = cfg.mes || '2027-07', TIE = cfg.t || '', SEL = cfg.sel || '', PAG = -1, VER = cfg.ver || '', PAGV = 0, VENTA = cfg.doc ? VENTAS.find((v) => v.doc === cfg.doc) : null, HECHO = '', VOLVER = null, COMENTO = cfg.com || '';
  const cara = (n) => `<span class="cara">${retrato(n)}</span>`, mes = () => NOMBRE_MES[MES], est = () => EST[MES], sigue = () => NOMBRE_MES[MES === '2027-06' ? '2027-07' : '2027-08'];
  const edita = () => est() === 'abierto' && PUEDE('preparar'), fechaDe = (v) => `${fechaLarga(v.f).slice(0, -5)} ${v.h}`, sumaPago = (xs) => xs.reduce((s, q) => s + q.pago, 0);
  const elige = (id, dice, xs, v) => `<span class="sel"><select id="${id}" aria-label="${dice}">${xs.map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${n}</option>`).join('')}</select></span>`;

  // ---------- Quién ya lo vio: tres pasos, siempre en este orden ----------
  function pasos() {
    const e = est(), va = { abierto: 0, gerencia: 1, aprobado: 2, cerrado: 3 }[e];
    const uno = (i, dibujo, dice) => `<li class="su-paso${i < va ? ' su-paso--ya' : i === va ? ' su-paso--va' : ''}"${i === va ? ' aria-current="step"' : ''}><span>${dibujo}${i < va ? `<i>${linea(ICONOS.listo)}</i>` : ''}</span>${dice}</li>`;
    return `<ol class="su-pasos" aria-label="Cómo va el pago de ${mes()}">${uno(0, cara(PREPARA), va > 0 ? 'Rosa revisó' : 'Rosa revisa')}${uno(1, cara(APRUEBA), va > 1 ? 'Raúl aprobó' : 'Raúl aprueba')}${uno(2, `<b class="su-candado">${linea(ICONOS.candado)}</b>`, va > 2 ? 'Cerrado' : 'Se cierra')}</ol>`;
  }
  function boton(xs) {
    const e = est();
    if (e === 'abierto' && PUEDE('preparar')) return '<button class="btn btn--pri" type="button" data-enviar>Enviar a gerencia</button>';
    if (e === 'gerencia' && PUEDE('aprobar')) return `<button class="btn btn--papel" type="button" data-devolver>Devolver</button><button class="btn btn--pri" type="button" data-aprobar>Aprobar ${enteros(xs / 100)}</button>`;
    if (e === 'aprobado' && PUEDE('preparar')) return `<button class="btn btn--pri" type="button" data-cerrar-mes>Cerrar ${mes()}</button>`;
    return e === 'cerrado' && PUEDE('exportar') ? '<button class="btn btn--pri" type="button" data-bajar>Descargar Excel</button>' : '';
  }
  // Una sola línea bajo el total: lo que acaba de pasar, lo que pide gerencia o lo que falta llegar
  function aviso1(todos) {
    if (HECHO) return `<p class="hecho" role="status">${linea(ICONOS.listo)}<span>${HECHO}</span>${VOLVER ? '<button class="btn btn--sec" type="button" data-deshacer>Deshacer</button>' : ''}</p>`;
    if (est() === 'abierto' && pendientes(todos).length && !COMENTO) return `<p class="su-aviso su-aviso--ya" role="note">${linea(ICONOS.fecha)}<span>${pendientes(todos).map((x) => x.corto).join(' ')}</span></p>`;
    if (COMENTO && est() === 'abierto') return `<p class="su-aviso su-aviso--pide" role="note">${cara(APRUEBA)}<span><b>Raúl pide revisar</b>${esc(COMENTO)}</span></p>`;
    const n = todos.reduce((s, q) => s + q.faltan.length, 0);
    return n && est() !== 'cerrado' ? `<p class="su-aviso" role="note">${linea(ICONOS.sinRed)}<span>${plural(n, 'venta hecha', 'ventas hechas')} sin internet todavía no ${n === 1 ? 'llega' : 'llegan'}.</span></p>` : '';
  }

  // Lo que no deja enviar: tiendas sin revisar y horas extra sin monto
  const pendientes = (todos) => [...Object.entries(SIN_REVISAR).map(([t, [quien, que]]) => ({ t, quien, que, corto: `Falta revisar la asistencia de ${SUCURSALES[t]}.` })), ...todos.filter((q) => q.asi.some((x) => x.sinMonto)).map((q) => ({ q, corto: `Falta el monto de las horas extra de ${nombre1(q)}.` }))];

  // ---------- La lista: primero quien tuvo algo distinto este mes. El largo de la barra es lo que se le paga ----------
  const linDe = (q, k) => q.asi.find((x) => x.k === k), horas = (n) => plural(n, 'hora', 'horas'), PERDON = { tarde: 'Tardanza perdonada', faltas: 'Falta perdonada' };
  function asiste(q) {
    const p = q.asi.find((x) => x.p), f = linDe(q, 'faltas'), m = linDe(q, 'tarde'), e = linDe(q, 'extra'), a = linDe(q, 'antes');
    if (p) return PERDON[p.k];
    if (f || m) return [f && plural(f.dias.length, 'falta', 'faltas'), m && `${m.min} min tarde`].filter(Boolean).join(' y ');
    return e ? e.sinMonto ? 'Falta el monto de sus horas extra' : `${horas(e.horas)} extra` : linDe(q, 'feriado') ? 'Trabajó un feriado' : a ? `Horas extra de ${NOMBRE_MES[a.de]}` : '';
  }
  const distinto = (q) => q.dias < q.total ? `Trabajó ${q.dias} días` : asiste(q) ? asiste(q) : q.cuota ? 'Cuota de su adelanto' : q.aj.length ? q.aj[0][1] : q.faltan.length ? est() === 'cerrado' ? `Una venta pasó a ${sigue()}` : `${plural(q.faltan.length, 'venta', 'ventas')} sin internet` : '';
  const GRUPOS = [['Algo distinto este mes', (q) => !!distinto(q)], ['Los demás', (q) => !distinto(q)]], grupoDe = (q) => distinto(q) ? 0 : 1;
  const fila = (q, tope) => { const d = distinto(q), f = Math.max(0, Math.min(q.fijo - q.quincena, q.pago)), v = Math.max(0, q.pago - f), pct = (x) => (x / tope * 100).toFixed(2); return `<div class="table__row fila${q.id === SEL ? ' table__row--sel' : ''}" data-g="${q.id}" data-pago="${q.pago}" role="button" tabindex="0" aria-pressed="${q.id === SEL}" aria-label="${q.n}, ${S(q.pago)}${d ? `. ${d}` : ''}">
      ${cara(q.n)}<div><div class="cell-main">${q.n}</div><div class="cell-sub">${d || `${q.cargo}, ${SUCURSALES[q.t]}`}</div></div>
      <span class="su-barra" title="Sueldo fijo ${S(q.fijo)}, comisiones y otros ${S(q.mas)}, descuentos ${S(q.menos)}">${f ? `<i class="su-fijo" style="width:${pct(f)}%"></i>` : ''}${v ? `<i class="su-com" style="width:${pct(v)}%"></i>` : ''}${q.menos ? `<i class="su-men" style="width:${pct(-q.menos)}%"></i>` : ''}</span><b class="num su-monto">${S(q.pago)}</b></div>`; };

  // ---------- La ficha: de dónde sale cada sol. Tocar las comisiones muestra las ventas ahí mismo ----------
  // La asistencia: qué días, cuánto vale su hora y, si se perdonó algo, lo calculado, lo perdonado y lo que queda
  const DIA_S = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], hoja = (d) => `<time class="su-dia" datetime="${MES}-${String(d).padStart(2, '0')}"><small>${DIA_S[new Date(Date.UTC(Number(MES.slice(0, 4)), Number(MES.slice(5)) - 1, d)).getUTCDay()]}</small><b>${d}</b></time>`;
  function dias(q) {
    const x = linDe(q, VER), D = divisor(reglaAsi(MES), MES), R = reglaAsi(MES), hora = VALE.tarde(q.fijo, D, 60), p = x.p;
    const fila2 = { tarde: ([d, m, h]) => [d, `Llegó a las ${h}`, `${m} min`], faltas: ([d, que]) => [d, que, 'Falta'], extra: ([d, m, h]) => [d, `Salió a las ${h}`, horas(m / 60)], feriado: ([d, que]) => [d, que, 'Feriado'] }[VER];
    const dice = { tarde: `Su hora vale ${S(hora)}: ${S(q.fijo)} entre ${D} días de ${HORAS_DIA} horas.`, faltas: `Pierde el día y ${S(x.descanso)} de su descanso semanal.`, extra: q.fijo ? `Su hora vale ${S(hora)}. Las 2 primeras del día se pagan con ${R.h2} % más.` : 'Gana solo comisión: el monto se pone a mano.', feriado: `Se le paga el día y otro más, ${S(VALE.falta(q.fijo, D, 1))} cada uno.` }[VER];
    const cuantos = { tarde: `${x.min} minutos`, faltas: plural(x.dias.length, 'día', 'días'), extra: horas(x.horas), feriado: plural(x.dias.length, 'día', 'días') }[VER], puede = edita() && PUEDE('perdonar');
    return `<div class="cr-abierta">${cabezaVer(x.n, cuantos, x.queda, 'Volver a su pago', x.sinMonto ? 'Sin monto' : '')}<ul class="su-dias">${x.dias.map((y) => { const [d, a, b] = fila2(y); return `<li>${hoja(d)}<span>${a}</span><b>${b}</b></li>`; }).join('')}</ul>
      ${p ? `<dl class="su-perdon"><div><dt>Se calculó</dt><dd>${S(x.sin)}</dd></div><div><dt>${p.min ? `Se perdonaron ${p.min} minutos` : p.todo ? 'Se perdonó todo' : 'Se bajó el monto'}<small>${esc(p.mot)}. ${p.quien}, ${fechaLarga(p.f).slice(0, -5)}.</small></dt><dd class="su-mas">+${S(x.queda - x.sin)}</dd></div><div><dt>Se le descuenta</dt><dd>${S(x.queda)}</dd></div></dl>` : `<p class="nota" role="note">${x.motivo ? esc(x.motivo) : dice}</p>`}</div>
      ${puede && ['tarde', 'faltas'].includes(VER) ? `<div class="side__acts">${p ? '<button class="btn btn--sec btn--block" type="button" data-noperdonar>Quitar el perdón</button>' : '<button class="btn btn--sec btn--block" type="button" data-perdonar>Perdonar</button>'}</div>` : puede && x.sinMonto ? '<div class="side__acts"><button class="btn btn--sec btn--block" type="button" data-monto>Poner el monto</button></div>' : ''}`;
  }
  const TAMV = 6, suyas = (q) => q.c.xs.filter((v) => VER === 'dev' ? v.est === 'dev' : !v.est);
  const venta = (v, q) => { const con = v.con.find(([k]) => k !== q.id); return `<button class="cr-venta" type="button" data-v="${v.id}">${dibujoDe(v.lin[0])}<span><b class="cell-main">${titulo(v)}</b><small>${fechaDe(v)}${con ? `, con ${nombre1(VENDE[con[0]])}` : ''}</small></span><em class="cr-gano${v.est === 'dev' ? ' cr-gano--dev' : ''}">${S(ganaVenta(v, q.id))}</em></button>`; };
  const cabezaVer = (dice, sub, total, donde, en = '') => `<header>${bola('atras', donde, 'data-salir')}<h3>${dice}<small>${sub}</small></h3><b class="cr-gano${total < 0 ? ' cr-gano--dev' : ''}">${en || S(total)}</b></header>`;
  function ventas(q) {
    if (VENTA) {
      const v = VENTA, R = reglaDe(v.de ? v.de[1] : v.f), otro = v.con.find(([k]) => k !== q.id);
      return `<div class="cr-abierta">${cabezaVer(v.doc, fechaDe(v), ganaVenta(v, q.id), 'Volver a sus ventas')}${v.de ? `<p class="nota" role="note">La vendió el ${fechaLarga(v.de[1])} y la devolvieron. Por eso se le descuenta.</p>` : ''}
        <ul class="cr-lin">${v.lin.map((x) => `<li>${dibujoDe(x)}<span><b>${x.n}</b><small>${porQue(x, R, q)}</small></span><em>${S(Math.round(ganaLinea(x, R, q)))}</em></li>`).join('')}</ul>${otro ? `<p class="cr-parte">${cara(VENDE[otro[0]].n)}<span>La vendió con ${VENDE[otro[0]].n}. Le toca ${parteDe(v, q.id) === 50 ? 'la mitad' : `${parteDe(v, q.id)} %`}.</span></p>` : ''}</div>`;
    }
    const xs = suyas(q), { filas, pie } = pagina(xs, PAGV, TAMV);
    return `<div class="cr-abierta">${cabezaVer(VER === 'dev' ? 'Devoluciones' : 'Comisiones', plural(xs.length, q.taller ? 'arreglo' : 'venta', q.taller ? 'arreglos' : 'ventas'), VER === 'dev' ? q.dev : q.comision, 'Volver a su pago')}<div role="group" aria-label="Sus ventas">${filas.map((v) => venta(v, q)).join('')}</div></div>${pie ? `<div class="foot"><span>${PAGV * TAMV + 1} a ${Math.min(xs.length, (PAGV + 1) * TAMV)} de ${xs.length}</span>${pie.replace(/data-pag/g, 'data-pagv')}</div>` : ''}`;
  }
  function ficha(q) {
    const cab = `<div class="su-yo">${cara(q.n)}<div><h2>${q.n}</h2><small>${q.cargo}, ${SUCURSALES[q.t]}</small></div></div>`;
    if (VER && linDe(q, VER)) return cab + dias(q);
    if (['ventas', 'dev'].includes(VER) && q.c) return cab + ventas(q);
    VER = '';
    const li = (clase, dice, sub, n, ver = '') => ver ? `<li><button type="button" data-ver="${ver}" class="${clase}"><span>${dice}<small>${sub}</small></span><b>${n === null ? 'Sin monto' : S(n)}</b></button></li>` : `<li class="${clase}"><span>${dice}${sub ? `<small>${sub}</small>` : ''}</span><b>${S(n)}</b></li>`;
    const nv = q.c ? q.c.cuantas : 0, espera = q.faltan.reduce((s, v) => s + ganaVenta(v, q.id), 0);
    return `${cab}<div class="su-total"><span>${est() === 'cerrado' ? `En ${mes()} fueron` : `Se le paga por ${mes()}, antes de AFP u ONP`}</span><b>${S(q.pago)}</b></div>
      <ul class="su-boleta">${q.fijo ? li('su-l--fijo', 'Sueldo fijo', q.dias < q.total ? `${q.dias} días, empezó el ${Number(q.entro.slice(8))}` : 'Mes completo', q.fijo) : ''}${q.c ? li('su-l--com', 'Comisiones', plural(nv, q.taller ? 'arreglo' : 'venta', q.taller ? 'arreglos' : 'ventas'), q.comision, 'ventas') : ''}
        ${q.premio ? li('su-l--com', 'Premio por llegar a su meta', `${q.c.sube} % más`, q.premio) : ''}${q.dev ? li('su-l--dev', 'Devoluciones', plural(q.c.xs.filter((v) => v.est === 'dev').length, 'venta devuelta', 'ventas devueltas'), q.dev, 'dev') : ''}
        ${q.asi.map((x) => x.k === 'antes' ? li('su-l--aj', x.n, `Faltó pagarlas en ${NOMBRE_MES[x.de]}`, x.queda) : li(x.queda < 0 || x.p ? 'su-l--dev' : 'su-l--aj', x.n, { tarde: `${x.min} minutos${x.p && x.p.min ? `, se perdonaron ${x.p.min}` : x.p ? ', con perdón' : ''}`, faltas: x.p ? 'Con perdón' : `${plural(x.dias.length, 'día', 'días')} y parte de su descanso`, extra: horas(x.horas), feriado: plural(x.dias.length, 'día', 'días') }[x.k], x.sinMonto ? null : x.queda, x.k)).join('')}
        ${q.aj.map(([m, mot], i) => `<li class="su-l--aj${m < 0 ? ' su-l--dev' : ''}"><span>${esc(mot)}<small>${m < 0 ? 'Se descuenta' : 'Se suma'}</small></span><b>${S(m)}</b>${edita() ? `<button class="bola bola--lisa su-quita" type="button" data-quita="${i}" aria-label="Quitar ${esc(mot)}">${linea(ICONOS.cerrar)}</button>` : ''}</li>`).join('')}
        ${q.quincena ? li('su-l--dev', 'Quincena', `Ya se le pagó el ${DIA_QUINCENA} de ${mes()}`, -q.quincena) : ''}${q.cu ? li('su-l--dev', 'Adelanto de sueldo', q.cuota < q.cu.monto ? `${S(q.cu.monto - q.cuota)} pasan a ${sigue()}` : `Cuota ${q.cu.n} de ${q.cu.de}${q.cu.n < q.cu.de ? `, quedan ${S(q.cu.total - q.cu.monto * q.cu.n)}` : ', la última'}`, -q.cuota) : ''}</ul>
      ${q.faltan.length && est() !== 'cerrado' ? `<p class="nota" role="note">Falta que llegue 1 venta sin internet. Si no llega, sus ${S(espera)} se pagan en ${sigue()}.</p>` : ''}
      ${edita() ? '<div class="side__acts"><button class="btn btn--sec btn--block" type="button" data-ajuste>Sumar o descontar</button></div>' : ''}`;
  }

  // ---------- La quincena del mes que empieza: cuánto recibe cada quien y quién no la quiere ----------
  const TAMQ = 9; let PAGQ = 0;
  function quincena() {
    const xs = PAGOS.filter((q) => q.fijo && (!TIE || q.t === TIE)), pagada = QUINCENAS[MES], monto = (q) => pagada ? pagada[q.id] || 0 : quincenaDe(q, MES), { filas, pie } = pagina(xs, PAGQ, TAMQ), van = xs.filter(monto).length;
    return `<div class="body"><section class="table su-lista su-quin" aria-label="Quincena de ${mes()}"><div class="su-cab"><div class="su-suma resalta"><span>${pagada ? 'Quincena pagada' : 'Quincena por pagar'}, ${DIA_QUINCENA} de ${mes()}</span><b>${S(xs.reduce((s, q) => s + monto(q), 0))}</b></div><p>${reglaAsi(MES).quincena} % del sueldo fijo de ${plural(van, 'persona', 'personas')}. Lo demás se paga a fin de mes.</p></div>${HECHO ? `<p class="hecho" role="status">${linea(ICONOS.listo)}<span>${HECHO}</span>${VOLVER ? '<button class="btn btn--sec" type="button" data-deshacer>Deshacer</button>' : ''}</p>` : ''}
      ${filas.map((q) => `<div class="table__row">${cara(q.n)}<div><div class="cell-main">${q.n}</div><div class="cell-sub">${q.cargo}, ${SUCURSALES[q.t]}</div></div><span class="su-q-dice">${monto(q) ? '' : 'Todo a fin de mes'}</span><b class="num su-monto">${S(monto(q))}</b>${!pagada && PUEDE('preparar') ? `<input class="tog" type="checkbox" role="switch" data-q="${q.id}" aria-label="${q.n} recibe quincena"${SIN_QUINCENA.has(q.id) ? '' : ' checked'}>` : '<span></span>'}</div>`).join('')}${pie ? `<div class="foot"><span>${PAGQ * TAMQ + 1} a ${Math.min(xs.length, (PAGQ + 1) * TAMQ)} de ${xs.length} personas</span>${pie.replace(/data-pag/g, 'data-pagq')}</div>` : ''}</section></div>`;
  }

  function pintar(enfocar) {
    const futuro = MES > '2027-07', todos = futuro ? [] : pagosDe(MES), xs = todos.filter((q) => !TIE || q.t === TIE).sort((a, b) => grupoDe(a) - grupoDe(b) || b.asi.some((x) => x.sinMonto) - a.asi.some((x) => x.sinMonto) || (grupoDe(a) ? 0 : a.menos - b.menos) || b.pago - a.pago);
    if (!xs.some((q) => q.id === SEL)) { SEL = xs.length ? xs[0].id : ''; VER = ''; VENTA = null; }
    const tope = Math.max(...todos.map((q) => q.pago - q.menos), 1), av = futuro ? '' : aviso1(todos), tam = av ? 8 : 9; if (PAG < 0) PAG = Math.max(0, Math.floor(xs.findIndex((q) => q.id === SEL) / tam));
    const { filas, pie } = pagina(xs, PAG, tam), fijo = xs.reduce((s, q) => s + q.fijo - q.quincena, 0), mas = xs.reduce((s, q) => s + q.mas, 0), menos = xs.reduce((s, q) => s + q.menos, 0);
    $('#main').innerHTML = `<header class="head"><h1>Sueldos</h1><nav class="segmentos" aria-label="Personal"><a href="web-personal.html">Colaboradores</a><a href="web-comisiones.html">Comisiones</a><a href="web-comisiones.html?vista=reglas">Reglas</a><a href="web-sueldos.html" aria-current="page">Sueldos</a><a href="web-adelantos.html">Adelantos</a></nav>
      <div class="head__acts">${elige('mes', 'Mes', Object.entries(NOMBRE_MES).map(([k, n]) => [k, `${n[0].toUpperCase()}${n.slice(1)}`]), MES)}${elige('tie', 'Tienda', [['', 'Todas las tiendas'], ...Object.entries(SUCURSALES)], TIE)}${cfg.error ? '' : !futuro ? boton(sumaPago(todos)) : reglaAsi(MES).quincena && !QUINCENAS[MES] && PUEDE('preparar') ? '<button class="btn btn--pri" type="button" data-pagarq>Ya se pagó</button>' : ''}</div></header>
      ${cfg.error ? `<section class="panel">${vacio('sinRed', 'No pudimos cargar los sueldos', 'Revisa la conexión y vuelve a intentar.', '<button class="btn btn--pri" type="button" data-reintentar>Volver a intentar</button>')}</section>`
        : futuro && reglaAsi(MES).quincena ? quincena() : futuro ? `<section class="panel">${vacio('fecha', 'Agosto recién empieza', 'Los sueldos se calculan solos y podrás revisarlos el 31 de agosto.', '<button class="btn btn--pri" type="button" data-julio>Ver julio</button>')}</section>`
          : `<div class="body"><div class="izq"><section class="table su-lista" aria-label="Sueldos de ${mes()}"><div class="su-cab"><div class="su-suma resalta"><span>${est() === 'cerrado' ? `Sueldos de ${mes()}` : `Por pagar de ${mes()}${QUINCENAS[MES] ? ', sin la quincena' : ''}`}</span><b>${S(sumaPago(xs))}</b><dl><div><dt><i class="su-fijo"></i>Sueldo fijo</dt><dd>${enteros(fijo / 100)}</dd></div><div><dt><i class="su-com"></i>Comisiones y otros</dt><dd>${enteros(mas / 100)}</dd></div>${menos ? `<div><dt><i class="su-men"></i>Descuentos</dt><dd>${enteros(-menos / 100)}</dd></div>` : ''}</dl></div>${pasos()}</div>${av}
            ${filas.map((q, i) => `${i && grupoDe(filas[i - 1]) === grupoDe(q) || !xs.some((x) => distinto(x)) ? '' : `<h2 class="su-grupo">${GRUPOS[grupoDe(q)][0]}</h2>`}${fila(q, tope)}`).join('')}${pie ? `<div class="foot"><span>${PAG * tam + 1} a ${Math.min(xs.length, (PAG + 1) * tam)} de ${xs.length} personas</span>${pie}</div>` : ''}</section></div>
            <aside class="side su-ficha" aria-label="Su pago">${ficha(xs.find((q) => q.id === SEL))}</aside></div>`}`;
    if (enfocar && $(enfocar)) $(enfocar).focus();
  }
  // Cambia de estado; se puede deshacer mientras nadie haya seguido
  const pasar = (a, dice, volver) => { const antes = EST[MES], m = MES; EST[m] = a; HECHO = dice; VOLVER = volver === false ? null : () => { EST[m] = antes; HECHO = ''; }; pintar(); const b = $('[data-deshacer]') || $('[data-bajar]'); if (b) b.focus(); };

  // ---------- Ventanas ----------
  const plata = (t) => { const x = String(t).trim().replace(/\s|,(?=\d{3})/g, '').replace(',', '.'); return /^\d{1,6}(\.\d{1,2})?$/.test(x) ? Math.round(Number(x) * 100) : 0; };
  const elegido = (n) => ($(`#dlg [name="${n}"]:checked`) || {}).value;
  const vivas = (mal) => { let on = false; $('#dlg .dialog').addEventListener('input', () => { if (on) mal().forEach(([id, t]) => senalar(id, t)); }); return () => { on = true; return sinFaltas(mal()); }; };
  const MOTIVOS = cfg.mano ? { Sumar: ['Horas extra', 'Movilidad', 'Bono', 'Otro'], Descontar: ['Adelanto', 'Faltas', 'Tardanzas', 'Otro'] } : { Sumar: ['Movilidad', 'Bono', 'Faltó pagarle', 'Otro'], Descontar: ['Se le pagó de más', 'Otro'] };
  const POR_QUE = { tarde: ['Avisó a tiempo', 'Fue por la tienda', 'Otro'], faltas: ['Avisó a tiempo', 'Problema familiar', 'Otro'] };
  const cual = (id) => `<label class="campo"><span class="campo__label">¿Cuál?</span><input type="text" id="${id}" data-campo="${id}" maxlength="60" autocomplete="off" aria-describedby="falta-${id}">${aviso(id)}</label>`;
  const VENTANAS = {
    ajuste: () => {
      const q = pagoDe(PAGOS.find((x) => x.id === SEL), MES); let revisa = null;
      const signo = () => elegido('a-signo') === 'Descontar' ? -1 : 1, m = () => plata($('#a-monto').value);
      const mal = () => [['a-monto', !m() ? 'Escribe el monto, por ejemplo 150.' : q.pago + signo() * m() < 0 ? `Es más de lo que gana: ${S(q.pago)}.` : ''], ['a-mot', elegido('a-mot') ? '' : 'Elige el motivo.'], ...($('#a-otro') ? [['a-otro', $('#a-otro').value.trim() ? '' : 'Escribe el motivo.']] : [])];
      mostrarDialogo(caja(`Sumar o descontar a ${nombre1(q)}`, `${grupo('a-signo', '¿Qué hacemos?', ['Sumar', 'Descontar'], cfg.signo || 'Sumar')}<div class="campo"><label class="campo__label" for="a-monto">¿Cuánto?</label><span class="plata"><i aria-hidden="true">S/</i><input type="text" inputmode="decimal" maxlength="9" autocomplete="off" id="a-monto" data-campo="a-monto" aria-describedby="falta-a-monto"></span>${aviso('a-monto')}</div><div id="a-m"></div><div id="a-o"></div>
        <p class="su-queda" role="status">Se le pagará<b id="a-queda"></b></p>${actos('Guardar')}`, 'su-dlg'), () => {
        const mot = elegido('a-mot') === 'Otro' ? $('#a-otro').value.trim() : elegido('a-mot'), xs = AJUSTES[MES], a = [signo() * m(), mot]; (xs[SEL] = xs[SEL] || []).push(a);
        const quien = SEL; HECHO = `${a[0] < 0 ? 'Se descuentan' : 'Se suman'} ${S(Math.abs(a[0]))} a ${nombre1(q)}.`; VOLVER = () => { xs[quien].splice(xs[quien].indexOf(a), 1); HECHO = ''; }; PAG = -1; pintar('[data-ajuste]');
      }, () => revisa());
      const motivos = () => { $('#a-m').innerHTML = grupo('a-mot', 'Motivo', MOTIVOS[elegido('a-signo')], ''); $('#a-o').innerHTML = ''; }, queda = () => { $('#a-queda').textContent = S(Math.max(0, q.pago + signo() * m())); };
      motivos(); queda(); revisa = vivas(mal);
      $('#dlg .dialog').addEventListener('input', (e) => { if (e.target.name === 'a-signo') motivos(); if (e.target.name === 'a-mot') { $('#a-o').innerHTML = e.target.value === 'Otro' ? cual('a-otro') : ''; if (e.target.value === 'Otro') $('#a-otro').focus(); } queda(); });
      $('#a-monto').focus(); },
    perdonar: () => {
      const q = pagoDe(PAGOS.find((x) => x.id === SEL), MES), x = linDe(q, VER), k = VER, quien = SEL, sin = -x.sin; let revisa = null;
      const modo = () => elegido('p-cu'), n = () => modo() === 'Algunos minutos' ? Number(($('#p-n').value.match(/^\s*(\d{1,4})\s*$/) || [])[1] || 0) : plata($('#p-n') ? $('#p-n').value : '');
      // el tope de minutos por persona es del encargado; recursos humanos no lleva tope (diseno.md §5.5)
      const p = () => modo() === 'Todo' ? { todo: true } : modo() === 'Algunos minutos' ? { min: n() } : { monto: n() }, bien = () => modo() === 'Todo' || (modo() === 'Algunos minutos' ? n() >= 1 && n() < x.min : n() >= 1 && n() < sin);
      const queda = () => { const P = PERDONES[MES], antes = P[quien]; let r = x.sin; if (bien()) { P[quien] = { ...antes, [k]: p() }; r = linDe(pagoDe(PAGOS.find((y) => y.id === quien), MES), k).queda; if (antes) P[quien] = antes; else delete P[quien]; } return r; };
      const mal = () => [...(modo() === 'Todo' ? [] : [['p-n', bien() ? '' : modo() === 'Algunos minutos' ? `Escribe de 1 a ${x.min - 1} minutos.` : `Escribe menos de ${S(sin)}.`]]), ['p-mot', elegido('p-mot') ? '' : 'Elige el motivo.'], ...($('#p-otro') ? [['p-otro', $('#p-otro').value.trim() ? '' : 'Escribe el motivo.']] : [])];
      mostrarDialogo(caja(`Perdonar ${k === 'tarde' ? 'tardanzas' : 'la falta'} a ${nombre1(q)}`, `${grupo('p-cu', '¿Cuánto?', k === 'tarde' ? ['Todo', 'Algunos minutos', 'Bajar el monto'] : ['Todo', 'Bajar el monto'], cfg.cuanto || 'Todo')}<div id="p-c"></div>${grupo('p-mot', 'Motivo', POR_QUE[k], '')}<div id="p-o"></div>
        <p class="su-queda" role="status"><span>Se le descuenta<small>Eran ${S(sin)}</small></span><b id="p-queda"></b></p>${actos('Perdonar')}`, 'su-dlg'), () => {
        const P = PERDONES[MES][quien] = PERDONES[MES][quien] || {}, m = elegido('p-mot') === 'Otro' ? $('#p-otro').value.trim() : elegido('p-mot'); P[k] = { ...p(), mot: m, quien: YO.n, f: DIA_PAGO };
        HECHO = `Se le perdonó a ${nombre1(q)}${P[k].min ? ` ${P[k].min} minutos` : k === 'tarde' ? ' la tardanza' : ' la falta'}.`; VOLVER = () => { delete P[k]; HECHO = ''; }; pintar('[data-noperdonar]');
      }, () => revisa());
      const campo = () => { const m = modo(); $('#p-c').innerHTML = m === 'Todo' ? '' : `<div class="campo"><label class="campo__label" for="p-n">${m === 'Algunos minutos' ? `Minutos, de ${x.min}` : '¿Cuánto se le descuenta?'}</label><span class="plata${m === 'Algunos minutos' ? ' plata--min' : ''}"><i aria-hidden="true">${m === 'Algunos minutos' ? 'min' : 'S/'}</i><input type="text" inputmode="decimal" maxlength="8" autocomplete="off" id="p-n" data-campo="p-n" aria-describedby="falta-p-n"></span>${aviso('p-n')}</div>`; }, pinta = () => { $('#p-queda').textContent = S(Math.abs(queda())); };
      campo(); pinta(); revisa = vivas(mal);
      $('#dlg .dialog').addEventListener('input', (e) => { if (e.target.name === 'p-cu') { campo(); if ($('#p-n')) $('#p-n').focus(); } if (e.target.name === 'p-mot') { $('#p-o').innerHTML = e.target.value === 'Otro' ? cual('p-otro') : ''; if (e.target.value === 'Otro') $('#p-otro').focus(); } pinta(); });
      ($('#p-n') || $('#dlg [name="p-cu"]:checked')).focus(); },
    monto: () => {
      const q = pagoDe(PAGOS.find((x) => x.id === SEL), MES), x = linDe(q, 'extra'), a = ASISTENCIA[MES][SEL]; let revisa = null;
      mostrarDialogo(caja(`Horas extra de ${nombre1(q)}`, `<p>Trabajó ${horas(x.horas)} de más y gana solo comisión.</p><div class="campo"><label class="campo__label" for="m-n">¿Cuánto se le paga?</label><span class="plata"><i aria-hidden="true">S/</i><input type="text" inputmode="decimal" maxlength="9" autocomplete="off" id="m-n" data-campo="m-n" aria-describedby="falta-m-n"></span>${aviso('m-n')}</div>
        <label class="campo"><span class="campo__label">¿Cómo se calculó?</span><input type="text" id="m-por" data-campo="m-por" maxlength="80" autocomplete="off" aria-describedby="falta-m-por">${aviso('m-por')}</label>${actos('Guardar')}`, 'su-dlg'),
      () => { a.monto = plata($('#m-n').value); a.motivo = $('#m-por').value.trim(); HECHO = `Se suman ${S(a.monto)} a ${nombre1(q)}.`; VOLVER = () => { delete a.monto; delete a.motivo; HECHO = ''; }; pintar('[data-deshacer]'); }, () => revisa());
      revisa = vivas(() => [['m-n', plata($('#m-n').value) ? '' : 'Escribe el monto, por ejemplo 25.'], ['m-por', $('#m-por').value.trim() ? '' : 'Escribe cómo se calculó.']]); $('#m-n').focus(); },
    pendiente: () => {
      const xs = pendientes(pagosDe(MES)), ya = () => $('#dlg [data-avisar], #dlg [data-ir], #dlg [data-cerrar]');
      mostrarDialogo(caja('Todavía no se puede enviar', `<ul class="su-faltan">${xs.map((x) => x.q ? `<li>${cara(x.q.n)}<span>${x.q.n}<small>Falta el monto de sus horas extra</small></span><button class="btn btn--sec" type="button" data-ir="${x.q.id}">Poner el monto</button></li>`
        : `<li>${cara(x.quien)}<span>Asistencia de ${SUCURSALES[x.t]}<small>${x.que}</small></span>${AVISADOS.has(x.t) ? `<em class="su-avisado">${linea(ICONOS.listo)}Avisado</em>` : `<button class="btn btn--sec" type="button" data-avisar="${x.t}">Avisar a ${x.quien.split(' ')[0]}</button>`}</li>`).join('')}</ul><div class="dialog__acts"><button class="btn btn--pri" type="button" data-cerrar>Entendido</button></div>`, 'su-dlg')); ya().focus(); },
    enviar: () => {
      const xs = pagosDe(MES).filter((q) => q.faltan.length);
      mostrarDialogo(caja('Faltan ventas hechas sin internet', `<p>Si envías ahora, estas comisiones se pagan en ${sigue()}.</p><ul class="su-faltan">${xs.map((q) => `<li>${cara(q.n)}<span>${q.n}<small>${SUCURSALES[q.t]}, ${q.faltan.map((v) => titulo(v)).join(', ')}</small></span><b>${S(q.faltan.reduce((s, v) => s + ganaVenta(v, q.id), 0))}</b></li>`).join('')}</ul>${actos('Enviar sin esperar').replace('Cancelar', 'Esperar')}`, 'su-dlg'), enviar); $('#dlg [data-ok]').focus(); },
    devolver: () => { let revisa = null;
      mostrarDialogo(caja('Devolver a Rosa', `<label class="campo"><span class="campo__label">¿Qué debe revisar?</span><textarea id="d-que" data-campo="d-que" rows="3" maxlength="300" aria-describedby="falta-d-que"></textarea>${aviso('d-que')}</label>${actos('Devolver')}`, 'su-dlg'), () => { COMENTO = $('#d-que').value.trim(); pasar('abierto', 'Devuelto a Rosa. Te avisamos cuando lo corrija.'); }, () => revisa());
      revisa = vivas(() => [['d-que', $('#d-que').value.trim() ? '' : 'Escribe qué debe revisar.']]); $('#d-que').focus(); },
    cerrar: () => {
      const xs = pagosDe(MES);
      mostrarDialogo(caja(`Cerrar ${mes()}`, `<p>Son ${S(sumaPago(xs))} para ${xs.length} personas. Después ya no se cambia: lo que falte se arregla en ${sigue()}.</p><p>Las cuotas de adelantos van en su propia columna.</p>${grupo('c-tipo', 'Se descarga para la planilla', ['Excel', 'CSV'], 'Excel')}${actos('Cerrar y descargar')}`, 'su-dlg'), () => { const csv = elegido('c-tipo') === 'CSV'; pasar('cerrado', `${mes()[0].toUpperCase()}${mes().slice(1)} quedó cerrado y se descargó sueldos-${mes()}-2027.${csv ? 'csv' : 'xlsx'}.`, false); }); $('#dlg [data-ok]').focus(); },
  };
  const enviar = () => { COMENTO = ''; pasar('gerencia', 'Enviado a Raúl. Te avisamos cuando lo apruebe.'); };
  let abrio = '';
  const abrirDlg = (k, de) => { abrio = de; VENTANAS[k](); }, cerrarDlg = () => { $('#dlg').hidden = true; const b = $(abrio); if (b) b.focus(); };

  document.addEventListener('click', (e) => {
    const f = e.target.closest('[data-g]'), b = e.target.closest('button');
    if (f) { HECHO = ''; VOLVER = null; SEL = f.dataset.g; VER = ''; VENTA = null; PAGV = 0; pintar(`[data-g="${SEL}"]`); return; }
    if (b && 'cerrar' in b.dataset) { cerrarDlg(); return; }
    if (b && 'avisar' in b.dataset) { AVISADOS.add(b.dataset.avisar); VENTANAS.pendiente(); return; }
    if (b && 'ir' in b.dataset) { $('#dlg').hidden = true; SEL = b.dataset.ir; VER = 'extra'; PAG = -1; pintar(); abrirDlg('monto', '[data-monto]'); return; }
    if (!b || b.closest('#dlg')) return;
    const d = b.dataset, vuelve = VOLVER; HECHO = ''; VOLVER = null;
    if ('pag' in d) { PAG += Number(d.pag); const n = Number(d.pag); pintar(); const x = $(`[data-pag="${n}"]:not(:disabled)`) || $('[data-pag]:not(:disabled)'); if (x) x.focus(); } else if ('pagv' in d) { PAGV += Number(d.pagv); pintar(); const x = $(`[data-pagv="${d.pagv}"]:not(:disabled)`) || $('[data-pagv]:not(:disabled)'); if (x) x.focus(); }
    else if ('pagq' in d) { PAGQ += Number(d.pagq); pintar(); const x = $(`[data-pagq="${d.pagq}"]:not(:disabled)`) || $('[data-pagq]:not(:disabled)'); if (x) x.focus(); }
    else if ('pagarq' in d) { const m = MES; QUINCENAS[m] = Object.fromEntries(PAGOS.map((q) => [q.id, quincenaDe(q, m)])); HECHO = 'Quincena anotada. Se resta sola a fin de mes.'; VOLVER = () => { delete QUINCENAS[m]; HECHO = ''; }; pintar('[data-deshacer]'); }
    else if ('ver' in d) { VER = d.ver; PAGV = 0; VENTA = null; pintar('[data-salir]'); } else if ('v' in d) { VENTA = VENTAS[Number(d.v)]; pintar('[data-salir]'); } else if ('salir' in d) { if (VENTA) { const v = VENTA.id; VENTA = null; pintar(`[data-v="${v}"]`); } else { const k = VER; VER = ''; pintar(`[data-ver="${k}"]`); } }
    else if ('deshacer' in d) { vuelve(); PAG = -1; pintar(`[data-g="${SEL}"]`); } else if ('quita' in d) { const xs = AJUSTES[MES][SEL], i = Number(d.quita), [a] = xs.splice(i, 1); HECHO = `Se quitó «${esc(a[1])}».`; VOLVER = () => { xs.splice(i, 0, a); HECHO = ''; }; PAG = -1; pintar('[data-deshacer]'); }
    else if ('perdonar' in d) { cfg.cuanto = ''; abrirDlg('perdonar', '[data-perdonar]'); } else if ('monto' in d) abrirDlg('monto', '[data-monto]');
    else if ('noperdonar' in d) { const P = PERDONES[MES][SEL], k = VER, a = P[k]; delete P[k]; HECHO = 'Se quitó el perdón.'; VOLVER = () => { P[k] = a; HECHO = ''; }; pintar('[data-perdonar]'); }
    else if ('enviar' in d) { if (pendientes(pagosDe(MES)).length) abrirDlg('pendiente', '[data-enviar]'); else if (pagosDe(MES).some((q) => q.faltan.length)) abrirDlg('enviar', '[data-enviar]'); else enviar(); } else if ('aprobar' in d) pasar('aprobado', 'Aprobado. Rosa ya puede cerrar julio.'); else if ('devolver' in d) abrirDlg('devolver', '[data-devolver]'); else if ('cerrarMes' in d) abrirDlg('cerrar', '[data-cerrar-mes]');
    else if ('ajuste' in d) { cfg.signo = ''; abrirDlg('ajuste', '[data-ajuste]'); } else if ('bajar' in d) { HECHO = `Se descargó sueldos-${mes()}-2027.xlsx.`; pintar('[data-bajar]'); } else if ('reintentar' in d) { cfg.error = false; pintar(); } else if ('julio' in d) { MES = '2027-07'; PAG = -1; pintar('#mes'); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#dlg').hidden) cerrarDlg();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-g]')) { e.preventDefault(); e.target.click(); }
  });
  document.addEventListener('change', (e) => { const t = e.target; if (t.dataset.q) { if (t.checked) SIN_QUINCENA.delete(t.dataset.q); else SIN_QUINCENA.add(t.dataset.q); pintar(`[data-q="${t.dataset.q}"]`); return; } if (t.id !== 'mes' && t.id !== 'tie') return; HECHO = ''; VOLVER = null; PAG = -1; PAGQ = 0; VER = ''; VENTA = null; if (t.id === 'mes') MES = t.value; else TIE = t.value; pintar(`#${t.id}`); });

  pintar();
  if (cfg.pagaQ) $('[data-pagarq]').click();
  if (cfg.aprueba) $('[data-aprobar]').click();
  if (cfg.dlg) abrirDlg(cfg.dlg, `[data-${{ cerrar: 'cerrar-mes', pendiente: 'enviar' }[cfg.dlg] || cfg.dlg}]`);
  const toca = (n, v) => { const o = $(`#dlg [name="${n}"][value="${v}"]`); o.checked = true; o.dispatchEvent(new Event('input', { bubbles: true })); };
  if (cfg.mot) toca(cfg.dlg === 'perdonar' ? 'p-mot' : 'a-mot', cfg.mot);
  Object.entries(cfg.pon || {}).forEach(([k, v]) => { const c = $(`#${k}`); c.value = v; c.dispatchEvent(new Event('input', { bubbles: true })); });
  if (cfg.tocar) $('#dlg [data-ok]').click();
}
