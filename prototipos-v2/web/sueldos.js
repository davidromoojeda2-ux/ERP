// Pago de sueldos (CU-16, RF-REM-08 a 10). Usa admin.js, catalogo-datos.js, catalogo-dibujos.js, base.js, taller.js, pos-dibujos.js, comisiones-datos.js y sueldos-datos.js.
{
  const COMENTARIO = 'Las horas extra de Raúl Díaz fueron 4 y no 8.';
  const VISTAS = {
    'julio': { titulo: 'Julio, por revisar' },
    'llego-a-la-meta': { sel: 'aquispe', titulo: 'Llegó a su meta' },
    'entro-a-mitad': { sel: 'raguilar', titulo: 'Empezó a mitad de mes' },
    'sueldo-fijo': { sel: 'pleon', titulo: 'Solo sueldo fijo' },
    'con-ajuste': { sel: 'rdiaz', titulo: 'Con horas extra' },
    'sus-ventas': { sel: 'dramos', ver: 'ventas', titulo: 'De dónde salen sus comisiones' },
    'una-venta': { sel: 'dramos', ver: 'ventas', doc: 'B001-004512', titulo: 'Una de sus ventas' },
    'sus-devoluciones': { sel: 'dramos', ver: 'dev', titulo: 'Sus devoluciones' },
    'una-tienda': { t: 'SIS', titulo: 'Solo una tienda' },
    'sumar': { sel: 'ktorres', dlg: 'ajuste', titulo: 'Sumar a un sueldo' },
    'descontar': { sel: 'lvargas', dlg: 'ajuste', signo: 'Descontar', pon: { 'a-monto': '200' }, mot: 'Adelanto', titulo: 'Descontar de un sueldo' },
    'ajuste-falta': { sel: 'ktorres', dlg: 'ajuste', tocar: true, titulo: 'Sumar, faltan datos' },
    'descontar-de-mas': { sel: 'lvargas', dlg: 'ajuste', signo: 'Descontar', pon: { 'a-monto': '5000' }, mot: 'Adelanto', tocar: true, titulo: 'Descontar más de lo que gana' },
    'ajuste-guardado': { sel: 'ktorres', dlg: 'ajuste', pon: { 'a-monto': '150' }, mot: 'Horas extra', tocar: true, titulo: 'Ajuste guardado' },
    'enviar': { dlg: 'enviar', titulo: 'Enviar con ventas que faltan' },
    'enviado': { dlg: 'enviar', tocar: true, titulo: 'Enviado a gerencia' },
    'gerente': { yo: 'rbenavides', est: 'gerencia', titulo: 'Gerente, por aprobar' },
    'devolver': { yo: 'rbenavides', est: 'gerencia', dlg: 'devolver', titulo: 'Gerente, devolver' },
    'devolver-falta': { yo: 'rbenavides', est: 'gerencia', dlg: 'devolver', tocar: true, titulo: 'Devolver, falta decir qué' },
    'devuelto-gerente': { yo: 'rbenavides', est: 'gerencia', dlg: 'devolver', pon: { 'd-que': COMENTARIO }, tocar: true, titulo: 'Gerente, ya lo devolvió' },
    'aprobado-gerente': { yo: 'rbenavides', est: 'gerencia', aprueba: true, titulo: 'Gerente, aprobado' },
    'devuelto': { com: COMENTARIO, sel: 'rdiaz', titulo: 'Gerencia lo devolvió' },
    'aprobado': { est: 'aprobado', titulo: 'Aprobado, falta cerrar' },
    'cerrar': { est: 'aprobado', dlg: 'cerrar', titulo: 'Cerrar el mes' },
    'cerrado': { est: 'aprobado', dlg: 'cerrar', tocar: true, titulo: 'Mes cerrado' },
    'contador': { yo: 'scampos', est: 'cerrado', titulo: 'Contador' },
    'mes-anterior': { mes: '2027-06', titulo: 'Junio, ya cerrado' },
    'mes-siguiente': { mes: '2027-08', titulo: 'Agosto, recién empieza' },
    'administrador': { yo: 'eparedes', titulo: 'Administrador, solo mira' },
    'error': { error: true, titulo: 'No cargó' },
  };
  const cfg = abrirVista(VISTAS, 'julio'), YO = USUARIOS.find((x) => x.u === (cfg.yo || 'rmedina')), PUEDE = (a) => permsDe(YO).has(`personal.${a}`);
  DESTINOS.personal = 'web-personal.html'; DESTINOS.reportes = 'web-reportes.html'; DESTINOS.finanzas = 'web-finanzas.html';
  $('#riel').innerHTML = riel(YO, PERFIL[YO.asig[0][0]].n, 'personal');

  const PREPARA = 'Rosa Medina', APRUEBA = 'Raúl Benavides';
  // abierto → gerencia → aprobado → cerrado (docs/02 §6.4). Lo cerrado no se cambia
  const EST = { '2027-06': 'cerrado', '2027-07': cfg.est || 'abierto' };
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
    if (COMENTO && est() === 'abierto') return `<p class="su-aviso su-aviso--pide" role="note">${cara(APRUEBA)}<span><b>Raúl pide revisar</b>${esc(COMENTO)}</span></p>`;
    const n = todos.reduce((s, q) => s + q.faltan.length, 0);
    return n && est() !== 'cerrado' ? `<p class="su-aviso" role="note">${linea(ICONOS.sinRed)}<span>${plural(n, 'venta hecha', 'ventas hechas')} sin internet todavía no ${n === 1 ? 'llega' : 'llegan'}.</span></p>` : '';
  }

  // ---------- La lista: primero quien tuvo algo distinto este mes. El largo de la barra es lo que se le paga ----------
  const distinto = (q) => q.dias < q.total ? `Trabajó ${q.dias} días` : q.aj.length ? q.aj[0][1] : q.faltan.length ? est() === 'cerrado' ? `Una venta pasó a ${sigue()}` : `${plural(q.faltan.length, 'venta', 'ventas')} sin internet` : '';
  const GRUPOS = [['Algo distinto este mes', (q) => !!distinto(q)], ['Los demás', (q) => !distinto(q)]], grupoDe = (q) => distinto(q) ? 0 : 1;
  const fila = (q, tope) => { const d = distinto(q), f = Math.max(0, q.fijo), v = Math.max(0, q.pago - f), pct = (x) => (Math.min(x, q.pago) / tope * 100).toFixed(2); return `<div class="table__row fila${q.id === SEL ? ' table__row--sel' : ''}" data-g="${q.id}" data-pago="${q.pago}" role="button" tabindex="0" aria-pressed="${q.id === SEL}" aria-label="${q.n}, ${S(q.pago)}${d ? `. ${d}` : ''}">
      ${cara(q.n)}<div><div class="cell-main">${q.n}</div><div class="cell-sub">${d || `${q.cargo}, ${SUCURSALES[q.t]}`}</div></div>
      <span class="su-barra" title="Sueldo fijo ${S(q.fijo)}, comisiones ${S(q.variable)}">${f ? `<i class="su-fijo" style="width:${pct(f)}%"></i>` : ''}${v ? `<i class="su-com" style="width:${pct(v)}%"></i>` : ''}</span><b class="num su-monto">${S(q.pago)}</b></div>`; };

  // ---------- La ficha: de dónde sale cada sol. Tocar las comisiones muestra las ventas ahí mismo ----------
  const TAMV = 6, suyas = (q) => q.c.xs.filter((v) => VER === 'dev' ? v.est === 'dev' : !v.est);
  const venta = (v, q) => { const con = v.con.find(([k]) => k !== q.id); return `<button class="cr-venta" type="button" data-v="${v.id}">${dibujoDe(v.lin[0])}<span><b class="cell-main">${titulo(v)}</b><small>${fechaDe(v)}${con ? `, con ${nombre1(VENDE[con[0]])}` : ''}</small></span><em class="cr-gano${v.est === 'dev' ? ' cr-gano--dev' : ''}">${S(ganaVenta(v, q.id))}</em></button>`; };
  const cabezaVer = (dice, sub, total, donde) => `<header>${bola('atras', donde, 'data-salir')}<h3>${dice}<small>${sub}</small></h3><b class="cr-gano${total < 0 ? ' cr-gano--dev' : ''}">${S(total)}</b></header>`;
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
    if (VER && q.c) return cab + ventas(q);
    const li = (clase, dice, sub, n, ver = '') => ver ? `<li><button type="button" data-ver="${ver}" class="${clase}"><span>${dice}<small>${sub}</small></span><b>${S(n)}</b></button></li>` : `<li class="${clase}"><span>${dice}${sub ? `<small>${sub}</small>` : ''}</span><b>${S(n)}</b></li>`;
    const nv = q.c ? q.c.cuantas : 0, espera = q.faltan.reduce((s, v) => s + ganaVenta(v, q.id), 0);
    return `${cab}<div class="su-total"><span>${est() === 'cerrado' ? `En ${mes()} fueron` : `Se le paga por ${mes()}`}</span><b>${S(q.pago)}</b></div>
      <ul class="su-boleta">${q.fijo ? li('su-l--fijo', 'Sueldo fijo', q.dias < q.total ? `${q.dias} de ${q.total} días, empezó el ${Number(q.entro.slice(8))}` : 'Mes completo', q.fijo) : ''}${q.c ? li('su-l--com', 'Comisiones', plural(nv, q.taller ? 'arreglo' : 'venta', q.taller ? 'arreglos' : 'ventas'), q.comision, 'ventas') : ''}
        ${q.premio ? li('su-l--com', 'Premio por llegar a su meta', `${q.c.sube} % más`, q.premio) : ''}${q.dev ? li('su-l--dev', 'Devoluciones', plural(q.c.xs.filter((v) => v.est === 'dev').length, 'venta devuelta', 'ventas devueltas'), q.dev, 'dev') : ''}
        ${q.aj.map(([m, mot], i) => `<li class="su-l--aj${m < 0 ? ' su-l--dev' : ''}"><span>${esc(mot)}<small>${m < 0 ? 'Se descuenta' : 'Se suma'}</small></span><b>${S(m)}</b>${edita() ? `<button class="bola bola--lisa su-quita" type="button" data-quita="${i}" aria-label="Quitar ${esc(mot)}">${linea(ICONOS.cerrar)}</button>` : ''}</li>`).join('')}</ul>
      ${q.faltan.length && est() !== 'cerrado' ? `<p class="nota" role="note">Falta que llegue 1 venta sin internet. Si no llega, sus ${S(espera)} se pagan en ${sigue()}.</p>` : ''}
      ${edita() ? '<div class="side__acts"><button class="btn btn--sec btn--block" type="button" data-ajuste>Sumar o descontar</button></div>' : ''}`;
  }

  function pintar(enfocar) {
    const futuro = MES > '2027-07', todos = futuro ? [] : pagosDe(MES), xs = todos.filter((q) => !TIE || q.t === TIE).sort((a, b) => grupoDe(a) - grupoDe(b) || b.pago - a.pago);
    if (!xs.some((q) => q.id === SEL)) { SEL = xs.length ? xs[0].id : ''; VER = ''; VENTA = null; }
    const tope = Math.max(...todos.map((q) => q.pago), 1), av = futuro ? '' : aviso1(todos), tam = av ? 8 : 9; if (PAG < 0) PAG = Math.max(0, Math.floor(xs.findIndex((q) => q.id === SEL) / tam));
    const { filas, pie } = pagina(xs, PAG, tam), fijo = xs.reduce((s, q) => s + q.fijo, 0), var_ = sumaPago(xs) - fijo;
    $('#main').innerHTML = `<header class="head"><h1>Sueldos</h1><nav class="segmentos" aria-label="Personal"><a href="web-personal.html">Colaboradores</a><a href="web-comisiones.html">Comisiones</a><a href="web-comisiones.html?vista=reglas">Reglas</a><a href="web-sueldos.html" aria-current="page">Sueldos</a></nav>
      <div class="head__acts">${elige('mes', 'Mes', Object.entries(NOMBRE_MES).map(([k, n]) => [k, `${n[0].toUpperCase()}${n.slice(1)}`]), MES)}${elige('tie', 'Tienda', [['', 'Todas las tiendas'], ...Object.entries(SUCURSALES)], TIE)}${futuro || cfg.error ? '' : boton(sumaPago(todos))}</div></header>
      ${cfg.error ? `<section class="panel">${vacio('sinRed', 'No pudimos cargar los sueldos', 'Revisa la conexión y vuelve a intentar.', '<button class="btn btn--pri" type="button" data-reintentar>Volver a intentar</button>')}</section>`
        : futuro ? `<section class="panel">${vacio('fecha', 'Agosto recién empieza', 'Los sueldos se calculan solos y podrás revisarlos el 31 de agosto.', '<button class="btn btn--pri" type="button" data-julio>Ver julio</button>')}</section>`
          : `<div class="body"><div class="izq"><section class="table su-lista" aria-label="Sueldos de ${mes()}"><div class="su-cab"><div class="su-suma"><span>${est() === 'cerrado' ? `Sueldos de ${mes()}` : `Por pagar de ${mes()}`}</span><b>${S(sumaPago(xs))}</b><p><i class="su-fijo"></i>Sueldo fijo <b>${enteros(fijo / 100)}</b><i class="su-com"></i>Comisiones y otros <b>${enteros(var_ / 100)}</b></p></div>${pasos()}</div>${av}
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
  const MOTIVOS = { Sumar: ['Horas extra', 'Movilidad', 'Bono', 'Otro'], Descontar: ['Adelanto', 'Faltas', 'Tardanzas', 'Otro'] };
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
      $('#dlg .dialog').addEventListener('input', (e) => { if (e.target.name === 'a-signo') motivos(); if (e.target.name === 'a-mot') { $('#a-o').innerHTML = e.target.value === 'Otro' ? `<label class="campo"><span class="campo__label">¿Cuál?</span><input type="text" id="a-otro" data-campo="a-otro" maxlength="60" autocomplete="off" aria-describedby="falta-a-otro">${aviso('a-otro')}</label>` : ''; if (e.target.value === 'Otro') $('#a-otro').focus(); } queda(); });
      $('#a-monto').focus(); },
    enviar: () => {
      const xs = pagosDe(MES).filter((q) => q.faltan.length);
      mostrarDialogo(caja('Faltan ventas hechas sin internet', `<p>Si envías ahora, estas comisiones se pagan en ${sigue()}.</p><ul class="su-faltan">${xs.map((q) => `<li>${cara(q.n)}<span>${q.n}<small>${SUCURSALES[q.t]}, ${q.faltan.map((v) => titulo(v)).join(', ')}</small></span><b>${S(q.faltan.reduce((s, v) => s + ganaVenta(v, q.id), 0))}</b></li>`).join('')}</ul>${actos('Enviar sin esperar').replace('Cancelar', 'Esperar')}`, 'su-dlg'), enviar); $('#dlg [data-ok]').focus(); },
    devolver: () => { let revisa = null;
      mostrarDialogo(caja('Devolver a Rosa', `<label class="campo"><span class="campo__label">¿Qué debe revisar?</span><textarea id="d-que" data-campo="d-que" rows="3" maxlength="300" aria-describedby="falta-d-que"></textarea>${aviso('d-que')}</label>${actos('Devolver')}`, 'su-dlg'), () => { COMENTO = $('#d-que').value.trim(); pasar('abierto', 'Devuelto a Rosa. Te avisamos cuando lo corrija.'); }, () => revisa());
      revisa = vivas(() => [['d-que', $('#d-que').value.trim() ? '' : 'Escribe qué debe revisar.']]); $('#d-que').focus(); },
    cerrar: () => {
      const xs = pagosDe(MES);
      mostrarDialogo(caja(`Cerrar ${mes()}`, `<p>Son ${S(sumaPago(xs))} para ${xs.length} personas. Después ya no se cambia: lo que falte se arregla en ${sigue()}.</p>${grupo('c-tipo', 'Se descarga para la planilla', ['Excel', 'CSV'], 'Excel')}${actos('Cerrar y descargar')}`, 'su-dlg'), () => { const csv = elegido('c-tipo') === 'CSV'; pasar('cerrado', `${mes()[0].toUpperCase()}${mes().slice(1)} quedó cerrado y se descargó sueldos-${mes()}-2027.${csv ? 'csv' : 'xlsx'}.`, false); }); $('#dlg [data-ok]').focus(); },
  };
  const enviar = () => { COMENTO = ''; pasar('gerencia', 'Enviado a Raúl. Te avisamos cuando lo apruebe.'); };
  let abrio = '';
  const abrirDlg = (k, de) => { abrio = de; VENTANAS[k](); }, cerrarDlg = () => { $('#dlg').hidden = true; const b = $(abrio); if (b) b.focus(); };

  document.addEventListener('click', (e) => {
    const f = e.target.closest('[data-g]'), b = e.target.closest('button');
    if (f) { HECHO = ''; VOLVER = null; SEL = f.dataset.g; VER = ''; VENTA = null; PAGV = 0; pintar(`[data-g="${SEL}"]`); return; }
    if (b && 'cerrar' in b.dataset) { cerrarDlg(); return; }
    if (!b || b.closest('#dlg')) return;
    const d = b.dataset, vuelve = VOLVER; HECHO = ''; VOLVER = null;
    if ('pag' in d) { PAG += Number(d.pag); const n = Number(d.pag); pintar(); const x = $(`[data-pag="${n}"]:not(:disabled)`) || $('[data-pag]:not(:disabled)'); if (x) x.focus(); } else if ('pagv' in d) { PAGV += Number(d.pagv); pintar(); const x = $(`[data-pagv="${d.pagv}"]:not(:disabled)`) || $('[data-pagv]:not(:disabled)'); if (x) x.focus(); }
    else if ('ver' in d) { VER = d.ver; PAGV = 0; VENTA = null; pintar('[data-salir]'); } else if ('v' in d) { VENTA = VENTAS[Number(d.v)]; pintar('[data-salir]'); } else if ('salir' in d) { if (VENTA) { const v = VENTA.id; VENTA = null; pintar(`[data-v="${v}"]`); } else { const k = VER; VER = ''; pintar(`[data-ver="${k}"]`); } }
    else if ('deshacer' in d) { vuelve(); PAG = -1; pintar(`[data-g="${SEL}"]`); } else if ('quita' in d) { const xs = AJUSTES[MES][SEL], i = Number(d.quita), [a] = xs.splice(i, 1); HECHO = `Se quitó «${esc(a[1])}».`; VOLVER = () => { xs.splice(i, 0, a); HECHO = ''; }; PAG = -1; pintar('[data-deshacer]'); }
    else if ('enviar' in d) { if (pagosDe(MES).some((q) => q.faltan.length)) abrirDlg('enviar', '[data-enviar]'); else enviar(); } else if ('aprobar' in d) pasar('aprobado', 'Aprobado. Rosa ya puede cerrar julio.'); else if ('devolver' in d) abrirDlg('devolver', '[data-devolver]'); else if ('cerrarMes' in d) abrirDlg('cerrar', '[data-cerrar-mes]');
    else if ('ajuste' in d) { cfg.signo = ''; abrirDlg('ajuste', '[data-ajuste]'); } else if ('bajar' in d) { HECHO = `Se descargó sueldos-${mes()}-2027.xlsx.`; pintar('[data-bajar]'); } else if ('reintentar' in d) { cfg.error = false; pintar(); } else if ('julio' in d) { MES = '2027-07'; PAG = -1; pintar('#mes'); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#dlg').hidden) cerrarDlg();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-g]')) { e.preventDefault(); e.target.click(); }
  });
  document.addEventListener('change', (e) => { const t = e.target; if (t.id !== 'mes' && t.id !== 'tie') return; HECHO = ''; VOLVER = null; PAG = -1; VER = ''; VENTA = null; if (t.id === 'mes') MES = t.value; else TIE = t.value; pintar(`#${t.id}`); });

  pintar();
  if (cfg.aprueba) $('[data-aprobar]').click();
  if (cfg.dlg) abrirDlg(cfg.dlg, `[data-${cfg.dlg === 'cerrar' ? 'cerrar-mes' : cfg.dlg}]`);
  const toca = (n, v) => { const o = $(`#dlg [name="${n}"][value="${v}"]`); o.checked = true; o.dispatchEvent(new Event('input', { bubbles: true })); };
  if (cfg.mot) toca('a-mot', cfg.mot);
  Object.entries(cfg.pon || {}).forEach(([k, v]) => { const c = $(`#${k}`); c.value = v; c.dispatchEvent(new Event('input', { bubbles: true })); });
  if (cfg.tocar) $('#dlg [data-ok]').click();
}
