// Adelantos de sueldo (RF-REM-17). Usa lo mismo que sueldos.js y, además, adelantos-datos.js.
{
  const VISTAS = {
    'adelantos': { titulo: 'Por aprobar' },
    'por-entregar': { sel: 'a2', titulo: 'Aprobado, falta entregar' },
    'en-la-caja': { sel: 'a3', titulo: 'Esperando en la caja' },
    'se-descuenta': { sel: 'a4', titulo: 'Se está descontando' },
    'entregado-en-caja': { sel: 'a5', titulo: 'Se entregó en la caja' },
    'no-entro-toda': { sel: 'a4', corta: true, titulo: 'La cuota no entró completa' },
    'ya-no-trabaja': { sel: 'a5', ceso: 'lvargas', titulo: 'Se fue y todavía debe' },
    'terminados': { fin: true, titulo: 'Terminados' },
    'no-aprobado': { fin: true, sel: 'a8', titulo: 'No se aprobó' },
    'una-tienda': { t: 'MIR', titulo: 'Solo una tienda' },
    'nuevo': { dlg: 'nuevo', titulo: 'Nuevo: para quién' },
    'nuevo-buscar': { dlg: 'nuevo', busca: 'huam', titulo: 'Nuevo: buscar' },
    'nuevo-quien-falta': { dlg: 'nuevo', tocar: true, titulo: 'Nuevo: falta elegir' },
    'nuevo-cuanto': { dlg: 'nuevo', n: { paso: 2, q: 'ktorres', monto: '500', cuotas: 2 }, titulo: 'Nuevo: cuánto' },
    'nuevo-cuanto-falta': { dlg: 'nuevo', n: { paso: 2, q: 'ktorres' }, tocar: true, titulo: 'Nuevo: faltan datos' },
    'nuevo-pasa-el-tope': { dlg: 'nuevo', n: { paso: 2, q: 'phuaman', monto: '1500', cuotas: 2 }, tocar: true, titulo: 'Nuevo: la cuota es muy alta' },
    'nuevo-firma': { dlg: 'nuevo', n: { paso: 3, q: 'ktorres', monto: '500', cuotas: 2 }, titulo: 'Nuevo: autorización' },
    'nuevo-firma-falta': { dlg: 'nuevo', n: { paso: 3, q: 'ktorres', monto: '500', cuotas: 2 }, tocar: true, titulo: 'Nuevo: falta la autorización' },
    'nuevo-guardado': { dlg: 'nuevo', n: { paso: 3, q: 'ktorres', monto: '500', cuotas: 2, foto: true }, tocar: true, titulo: 'Nuevo: guardado' },
    'gerente': { yo: 'rbenavides', titulo: 'Gerente, por aprobar' },
    'aprobado': { yo: 'rbenavides', hace: '[data-si]', titulo: 'Gerente, aprobado' },
    'no-aprobar': { yo: 'rbenavides', dlg: 'no', titulo: 'Gerente, no aprobar' },
    'no-aprobar-falta': { yo: 'rbenavides', dlg: 'no', tocar: true, titulo: 'No aprobar, falta el motivo' },
    'entregar': { sel: 'a2', dlg: 'entregar', titulo: 'Entregar por transferencia' },
    'entregar-falta': { sel: 'a2', dlg: 'entregar', tocar: true, titulo: 'Entregar, falta el número' },
    'entregar-caja': { sel: 'a2', dlg: 'entregar', como: 'En la caja', titulo: 'Entregar en la caja' },
    'mandado-a-caja': { sel: 'a2', dlg: 'entregar', como: 'En la caja', tocar: true, titulo: 'Mandado a la caja' },
    'entregado': { sel: 'a2', dlg: 'entregar', op: '00429107', tocar: true, titulo: 'Entregado por transferencia' },
    'anular': { sel: 'a2', dlg: 'anular', titulo: 'Anular' },
    'autorizacion': { sel: 'a4', dlg: 'papel', titulo: 'Ver la autorización' },
    'contador': { yo: 'scampos', sel: 'a4', titulo: 'Contador, solo mira' },
    'vacio': { nada: true, titulo: 'Todavía no hay adelantos' },
    'error': { error: true, titulo: 'No cargó' },
  };
  const cfg = abrirVista(VISTAS, 'adelantos'), YO = USUARIOS.find((x) => x.u === (cfg.yo || 'rmedina')), PUEDE = (a) => permsDe(YO).has(`personal.${a}`);
  DESTINOS.personal = 'web-personal.html'; DESTINOS.reportes = 'web-reportes.html'; DESTINOS.finanzas = 'web-finanzas.html';
  $('#riel').innerHTML = riel(YO, PERFIL[YO.asig[0][0]].n, 'personal');
  if (cfg.nada) ADELANTOS.length = 0;
  // Pedro faltó casi todo julio: su cuota no entra completa en la mitad de lo que ganó
  if (cfg.corta) ASISTENCIA['2027-07'].phuaman = { faltas: Array.from({ length: 23 }, (_, i) => [i + 1, 'No vino ni avisó']) };
  let FIN = !!cfg.fin, TIE = cfg.t || '', SEL = cfg.sel || '', HECHO = '', VOLVER = null;
  const persona = (a) => PAGOS.find((q) => q.id === a.q), nom = (n) => n.split(' ')[0], cara = (n) => `<span class="cara">${retrato(n)}</span>`, corta = (f) => fechaLarga(f).slice(0, -5), de = (id) => ADELANTOS.find((a) => a.id === id);
  const MESN = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'], mesN = (m) => MESN[Number(m.slice(5)) - 1];
  const elige = (id, dice, xs, v) => `<span class="sel"><select id="${id}" aria-label="${dice}">${xs.map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${n}</option>`).join('')}</select></span>`;
  const GRUPOS = [['aprobar', 'Por aprobar'], ['entregar caja', 'Por entregar'], ['descuenta', 'Se están descontando'], ['pagado', 'Ya devolvieron todo'], ['no anulado', 'No se entregaron']], grupoDe = (a) => GRUPOS.findIndex(([k]) => k.split(' ').includes(a.est)), fin = (a) => grupoDe(a) > 2;
  const DICE = { aprobar: (a) => `Lo pidió el ${corta(a.reg[1])}`, entregar: () => 'Falta entregarlo', caja: (a) => `En la caja de ${SUCURSALES[a.t]}`, descuenta: (a) => cfg.ceso === a.q ? 'Ya no trabaja aquí' : SUCURSALES[persona(a).t], pagado: () => 'Ya no debe nada', no: () => 'No se aprobó', anulado: () => 'Se anuló' };

  // ---------- Lista: los cupones dicen cuánto falta ----------
  const tira = (a) => { const xs = talonario(a); return `<span class="ad-tiras${['no', 'anulado'].includes(a.est) ? ' ad-tiras--no' : ''}" role="img" aria-label="${plural(xs.length, 'cuota', 'cuotas')}, ${xs.filter((x) => x.e === 'ya').length} descontadas">${xs.map((x) => `<i class="ad-tira ad-tira--${x.e}" style="font-style:normal">${x.e === 'ya' ? linea(ICONOS.listo) : ''}${mesN(x.mes).slice(0, 3)}</i>`).join('')}</span>`; };
  const cuanto = (a) => a.est === 'descuenta' ? debeDe(a) : a.monto;
  const fila = (a) => { const q = persona(a); return `<div class="table__row fila${a.id === SEL ? ' table__row--sel' : ''}" data-a="${a.id}" role="button" tabindex="0" aria-pressed="${a.id === SEL}" aria-label="${q.n}, ${S(cuanto(a))}. ${DICE[a.est](a)}">${cara(q.n)}<div><div class="cell-main">${q.n}</div><div class="cell-sub">${DICE[a.est](a)}</div></div>${tira(a)}<b class="num su-monto">${S(cuanto(a))}</b></div>`; };

  // ---------- Ficha ----------
  const talon = (xs) => `<ol class="ad-talon" aria-label="Sus cuotas">${xs.map((x) => `<li class="ad-c--${x.e}"><time datetime="${x.mes}">${mesN(x.mes)}</time><b>${S(x.monto)}</b><small>${x.e === 'ya' ? 'Descontada' : x.e === 'va' ? 'Con su sueldo' : x.viene ? 'Con lo que faltó' : ''}</small></li>`).join('')}</ol>`;
  const TOTAL = { aprobar: 'Pide', entregar: 'Falta entregarle', caja: 'Falta entregarle', descuenta: 'Le falta devolver', pagado: 'Ya devolvió', no: 'Pidió', anulado: 'Pidió' };
  function historia(a) {
    const paso = (n, dice, sub) => `<li>${cara(n)}<span>${dice}<small>${sub}</small></span></li>`;
    return `<ul class="ad-pasos">${paso(a.reg[0], `${nom(a.reg[0])} lo registró`, corta(a.reg[1]))}${a.si ? paso(a.si[0], `${nom(a.si[0])} lo aprobó`, corta(a.si[1])) : ''}${a.no ? paso(a.no[0], `${nom(a.no[0])} no lo aprobó`, esc(a.no[2])) : ''}${a.dio ? paso(a.dio[0], a.como === 'caja' ? `${nom(a.dio[0])} lo entregó en la caja` : `${nom(a.dio[0])} lo transfirió`, `${corta(a.dio[1])}${a.op ? `, operación ${esc(a.op)}` : ''}`) : ''}${a.baja ? paso(a.baja[0], `${nom(a.baja[0])} lo anuló`, esc(a.baja[2])) : ''}</ul>`;
  }
  function acciones(a) {
    const propio = a.q === YO.u || a.reg[0] === YO.n;
    if (a.est === 'aprobar' && PUEDE('aprobarAdelanto') && !propio) return '<button class="btn btn--sec" type="button" data-no>No aprobar</button><button class="btn btn--pri" type="button" data-si>Aprobar</button>';
    if (!PUEDE('adelantos')) return '';
    const anula = '<button class="btn btn--sec" type="button" data-anular>Anular</button>';
    return { aprobar: anula, entregar: `${anula}<button class="btn btn--paga" type="button" data-entregar>Entregar</button>`, caja: `${anula}<button class="btn btn--sec" type="button" data-sacar>Quitar de la caja</button>` }[a.est] || '';
  }
  function nota(a) {
    const n = nom(persona(a).n), va = talonario(a).find((x) => x.pasa);
    if (cfg.ceso === a.q && a.est === 'descuenta') return `Ya no trabaja aquí. El contador decide cómo se cobra lo que falta.`;
    if (va) return `En julio solo entraron ${S(va.monto)}. Los otros ${S(va.pasa)} pasan a ${mesN(mesMas(va.mes, 1))}.`;
    if (a.est === 'caja') return `${n} lo recoge en la caja de ${SUCURSALES[a.t]} y firma con su PIN.`;
    return a.est === 'aprobar' && !PUEDE('aprobarAdelanto') ? 'Falta que Raúl lo apruebe.' : '';
  }
  function ficha(a) {
    const q = persona(a), n = nota(a), b = acciones(a);
    return `<div class="su-yo">${cara(q.n)}<div><h2>${q.n}</h2><small>${q.cargo}, ${SUCURSALES[q.t]}</small></div></div>
      <div class="su-total"><span>${TOTAL[a.est]}</span><b>${S(cuanto(a))}</b>${a.est === 'descuenta' && debeDe(a) < a.monto ? `<span>de ${S(a.monto)}</span>` : ''}</div>${['no', 'anulado'].includes(a.est) ? '' : talon(talonario(a))}
      ${historia(a)}<button class="ad-papel" type="button" data-papel>${linea(ICONOS.recibo)}Autorización firmada</button>${n ? `<p class="nota" role="note">${n}</p>` : ''}${b ? `<div class="side__acts acts2">${b}</div>` : ''}`;
  }

  const pestanas = '<nav class="segmentos" aria-label="Personal"><a href="web-personal.html">Colaboradores</a><a href="web-comisiones.html">Comisiones</a><a href="web-comisiones.html?vista=reglas">Reglas</a><a href="web-sueldos.html">Sueldos</a><a href="web-adelantos.html" aria-current="page">Adelantos</a></nav>';
  const nuevo = () => PUEDE('adelantos') ? '<button class="btn btn--pri" type="button" data-nuevo>Nuevo adelanto</button>' : '';
  function pintar(enfocar) {
    const xs = ADELANTOS.filter((a) => fin(a) === FIN && (!TIE || persona(a).t === TIE)).sort((a, b) => grupoDe(a) - grupoDe(b)), todos = ADELANTOS.filter((a) => !TIE || persona(a).t === TIE);
    if (!xs.some((a) => a.id === SEL)) SEL = xs.length ? xs[0].id : '';
    const aviso1 = HECHO ? `<p class="hecho" role="status">${linea(ICONOS.listo)}<span>${HECHO}</span>${VOLVER ? '<button class="btn btn--sec" type="button" data-deshacer>Deshacer</button>' : ''}</p>` : '';
    $('#main').innerHTML = `<header class="head"><h1>Adelantos</h1>${pestanas}<div class="head__acts">${cfg.error || !ADELANTOS.length ? '' : nuevo()}</div></header>
      ${cfg.error ? `<section class="panel">${vacio('sinRed', 'No pudimos cargar los adelantos', 'Revisa la conexión y vuelve a intentar.', '<button class="btn btn--pri" type="button" data-reintentar>Volver a intentar</button>')}</section>`
        : !ADELANTOS.length ? `<section class="panel">${vacio('finanzas', 'Todavía no hay adelantos', 'Cuando alguien pida uno, regístralo aquí con su autorización firmada.', nuevo())}</section>`
          : `<div class="body"><div class="izq"><section class="table su-lista ad-lista" aria-label="Adelantos de sueldo"><div class="ad-cab"><div class="su-suma resalta"><span>Falta que devuelvan</span><b>${S(todos.reduce((s, a) => s + debeDe(a), 0))}</b></div><div class="ad-filtros"><div class="segmentos" role="group" aria-label="Cuáles ver"><button type="button" data-fin="" aria-pressed="${!FIN}">Vigentes</button><button type="button" data-fin="1" aria-pressed="${FIN}">Terminados</button></div>${elige('tie', 'Tienda', [['', 'Todas las tiendas'], ...Object.entries(SUCURSALES)], TIE)}</div></div>${aviso1}
            ${xs.length ? xs.map((a, i) => `${i && grupoDe(xs[i - 1]) === grupoDe(a) ? '' : `<h2 class="su-grupo">${GRUPOS[grupoDe(a)][1]}</h2>`}${fila(a)}`).join('') : vacio('finanzas', FIN ? 'Ninguno terminó todavía' : 'Nadie debe un adelanto', 'Prueba con otra tienda.', '')}</section></div>
            ${SEL ? `<aside class="side su-ficha" aria-label="Su adelanto">${ficha(de(SEL))}</aside>` : ''}</div>`}`;
    if (enfocar && $(enfocar)) $(enfocar).focus();
  }

  // ---------- Ventanas ----------
  const plata = (t) => { const x = String(t).trim().replace(/\s|,(?=\d{3})/g, '').replace(',', '.'); return /^\d{1,6}(\.\d{1,2})?$/.test(x) ? Math.round(Number(x) * 100) : 0; };
  const elegido = (n) => ($(`#dlg [name="${n}"]:checked`) || {}).value;
  // Lo que falta, con el aviso que ya tiene cada campo: el botón sigue apagado hasta completar (docs/04, regla 8; vigilar en base.js)
  const reglas = (mal) => () => mal().map(([id, t]) => { const c = $(`#dlg [data-campo="${id}"]`); if (c && !AVISOS.has(c)) AVISOS.set(c, $(`#falta-${id}`)); return [c, t]; }).filter(([c]) => c);
  // Cambia el adelanto elegido y deja deshacer
  const cambia = (mas, dice) => { const a = de(SEL), antes = { ...a }; Object.assign(a, mas); HECHO = dice; VOLVER = () => { Object.keys(a).forEach((k) => delete a[k]); Object.assign(a, antes); FIN = fin(a); }; FIN = fin(a); pintar('[data-deshacer]'); };
  const conMotivo = (id, titulo, xs, boton, listo) => {
    mostrarDialogo(caja(titulo, `${grupo(id, 'Motivo', xs, '')}<div id="${id}-o"></div>${actos(boton)}`, 'su-dlg'), () => listo(elegido(id) === 'Otro' ? $(`#${id}-otro`).value.trim() : elegido(id)), null, reglas(() => [[id, elegido(id) ? '' : 'Elige el motivo.'], ...($(`#${id}-otro`) ? [[`${id}-otro`, $(`#${id}-otro`).value.trim() ? '' : 'Escribe el motivo.']] : [])]));
    $('#dlg .dialog').addEventListener('input', (e) => { if (e.target.name !== id) return; const o = e.target.value === 'Otro'; $(`#${id}-o`).innerHTML = o ? `<label class="campo"><span class="campo__label">¿Cuál?</span><input type="text" id="${id}-otro" data-campo="${id}-otro" maxlength="60" autocomplete="off" aria-describedby="falta-${id}-otro">${aviso(`${id}-otro`)}</label>` : ''; if (o) $(`#${id}-otro`).focus(); });
    $(`#dlg [name="${id}"]`).focus(); };
  let N = null;
  const CUOTAS_N = [1, 2, 3, 4, 5, 6], INICIA = ['2027-08', '2027-09'];
  // Qué falta en cada paso. El tope se mira mes por mes, con lo que ya debe
  const malN = { 1: () => [['n-q', N.q ? '' : 'Elige para quién es.']],
    2: () => { const m = plata(N.monto), cu = m && N.cuotas ? partir(m, N.cuotas) : [], pasa = cu.some((c, i) => c > topeDe(N.q, mesMas(N.desde, i))); return [['n-monto', m ? '' : 'Escribe el monto, por ejemplo 300.'], ['n-cuotas', !N.cuotas ? 'Elige en cuántas cuotas.' : pasa ? `Cada cuota puede ser hasta ${S(Math.min(...cu.map((c, i) => topeDe(N.q, mesMas(N.desde, i)))))}.` : '']]; },
    3: () => [['n-foto', N.foto ? '' : 'Falta la foto de la autorización firmada.']] };
  function pasoNuevo(enfocar) {
    const q = PAGOS.find((x) => x.id === N.q), m = plata(N.monto), T = { 1: '¿Para quién es?', 2: `¿Cuánto necesita ${q ? nombre1(q) : ''}?`, 3: 'Autorización firmada' };
    const PASO = {
      1: () => { const xs = PAGOS.filter((x) => norm(x.n).includes(norm(N.busca))); return `<label class="search">${linea(ICONOS.buscar)}<span class="sr">Buscar</span><input id="n-busca" type="search" placeholder="Buscar por nombre" autocomplete="off" value="${esc(N.busca)}"></label><div class="campo"><div class="ad-gente" role="radiogroup" aria-label="Colaboradores" data-campo="n-q" aria-describedby="falta-n-q">${xs.map((x) => { const debe = ADELANTOS.filter((a) => a.q === x.id).reduce((s, a) => s + debeDe(a), 0); return `<label><input type="radio" name="n-q" value="${x.id}"${x.id === N.q ? ' checked' : ''}>${cara(x.n)}<span>${x.n}<small>${debe ? `Debe ${S(debe)}` : SUCURSALES[x.t]}</small></span></label>`; }).join('') || '<p>No encontramos a nadie con ese nombre.</p>'}</div>${aviso('n-q')}</div>`; },
      2: () => `<div class="ad-dos"><div class="campo"><label class="campo__label" for="n-monto">Monto</label><span class="plata"><i aria-hidden="true">S/</i><input type="text" inputmode="decimal" maxlength="9" autocomplete="off" id="n-monto" data-campo="n-monto" aria-describedby="falta-n-monto" value="${esc(N.monto)}"></span>${aviso('n-monto')}</div>${grupo('n-cuotas', '¿En cuántas cuotas?', CUOTAS_N, N.cuotas)}</div>${grupo('n-desde', '¿Desde qué sueldo se descuenta?', INICIA.map((x) => mesN(x)[0].toUpperCase() + mesN(x).slice(1)), mesN(N.desde)[0].toUpperCase() + mesN(N.desde).slice(1))}<div id="n-talon"></div><p class="ad-tope">Por lo que ganó en julio, se le puede descontar hasta ${S(topeDe(N.q, N.desde))} al mes.</p>`,
      3: () => `<div class="ad-resumen">${cara(q.n)}<span><b>${S(m)} para ${nombre1(q)}</b>${N.cuotas === 1 ? `En una cuota, en ${mesN(N.desde)}` : `En ${N.cuotas} cuotas desde ${mesN(N.desde)}`}</span></div><div class="campo"><div class="ad-hoja"><button type="button" data-imprimir>${linea(ICONOS.recibo)}${N.impresa ? 'Imprimir otra vez' : 'Imprimir la hoja'}<small>Para que ${nombre1(q)} la firme</small></button><span class="ad-foto" data-campo="n-foto"><button type="button" data-foto aria-describedby="falta-n-foto"${N.foto ? ' class="ad-ya"' : ''}>${linea(ICONOS[N.foto ? 'listo' : 'camara'])}${N.foto ? 'Foto lista' : 'Subir la foto'}<small>${N.foto ? 'Tócala para cambiarla' : 'De la hoja ya firmada'}</small></button></span></div>${aviso('n-foto')}</div>`,
    };
    mostrarDialogo(`<div class="dialog ad-dlg" role="dialog" aria-modal="true" aria-labelledby="n-t"><div><p class="ad-paso">Nuevo adelanto, paso ${N.paso} de 3</p><h2 id="n-t" tabindex="-1">${T[N.paso]}</h2></div>${PASO[N.paso]()}<div class="dialog__acts"><button class="btn btn--pri" type="button" data-sigue>${N.paso === 3 ? 'Mandar a aprobar' : 'Seguir'}</button>${N.paso > 1 ? '<button class="btn btn--sec" type="button" data-antes>Atrás</button>' : ''}<button class="btn btn--sec" type="button" data-cerrar>Cancelar</button></div></div>`);
    if (N.paso === 2) talonN();
    vigilar($('#dlg .dialog'), $('#dlg [data-sigue]'), reglas(malN[N.paso]));
    const f = $(enfocar || { 1: '#n-busca', 2: '#n-monto', 3: '[data-imprimir]' }[N.paso]); if (f) f.focus();
  }
  const talonN = () => { const m = plata(N.monto); $('#n-talon').innerHTML = m && N.cuotas ? talon(partir(m, N.cuotas).map((x, i) => ({ mes: mesMas(N.desde, i), monto: x, e: 'falta' }))) : ''; };
  function sigueNuevo() {
    if (N.paso < 3) { N.paso += 1; pasoNuevo(); return; }
    const a = { id: `n${ADELANTOS.length + 1}`, q: N.q, monto: plata(N.monto), n: N.cuotas, desde: N.desde, reg: [YO.n, DIA_PAGO], est: 'aprobar' }; ADELANTOS.unshift(a); SEL = a.id; FIN = false; TIE = ''; HECHO = 'Guardado. Le avisamos a Raúl para que lo apruebe.'; VOLVER = null; $('#dlg').hidden = true; pintar(`[data-a="${a.id}"]`);
  }
  const VENTANAS = {
    nuevo: () => { N = { paso: 1, q: '', busca: cfg.busca || '', monto: '', cuotas: 0, desde: '2027-08', foto: false, ...cfg.n }; cfg.n = null; cfg.busca = ''; pasoNuevo(); },
    no: () => conMotivo('no-mot', `No aprobar el de ${nombre1(persona(de(SEL)))}`, ['Es mucho dinero', 'Todavía debe otro', 'Otro'], 'No aprobar', (m) => cambia({ est: 'no', no: [YO.n, DIA_PAGO, m] }, 'No se aprobó. Le avisamos a Rosa.')),
    anular: () => conMotivo('an-mot', `Anular el de ${nombre1(persona(de(SEL)))}`, ['Ya no lo necesita', 'Se registró mal', 'Otro'], 'Anular adelanto', (m) => cambia({ est: 'anulado', baja: [YO.n, DIA_PAGO, m] }, 'Se anuló. No se le descuenta nada.')),
    entregar: () => { const a = de(SEL), q = persona(a), enCaja = () => elegido('e-como') === 'En la caja';
      mostrarDialogo(caja(`Entregar ${S(a.monto)} a ${nombre1(q)}`, `${grupo('e-como', '¿Cómo se lo damos?', ['Transferencia', 'En la caja'], cfg.como || 'Transferencia')}<div id="e-c"></div>${actos('Guardar')}`, 'su-dlg'), () => {
        if (enCaja()) { const t = $('#e-t').value; cambia({ est: 'caja', t }, `Avisamos a la caja de ${SUCURSALES[t]}.`); } else cambia({ est: 'descuenta', como: 'tra', op: $('#e-op').value.trim(), dio: [YO.n, DIA_PAGO] }, `Entregado. Se descuenta desde ${mesN(a.desde)}.`);
      }, null, reglas(() => enCaja() || !$('#e-op') ? [] : [['e-op', /\d{4,}/.test($('#e-op').value) ? '' : 'Escribe el número que sale en la constancia.']]));
      const campo = () => { $('#e-c').innerHTML = enCaja() ? `<div class="campo"><label class="campo__label" for="e-t">¿En qué tienda lo recoge?</label>${elige('e-t', 'Tienda', Object.entries(SUCURSALES), a.t || q.t)}</div><p style="padding-top:14px;font-size:18px">${nombre1(q)} firma con su PIN al recibirlo.</p>` : `<label class="campo"><span class="campo__label">Número de operación</span><input type="text" id="e-op" data-campo="e-op" inputmode="numeric" maxlength="20" autocomplete="off" aria-describedby="falta-e-op">${aviso('e-op')}</label>`; $('#dlg [data-ok]').textContent = enCaja() ? 'Mandar a la caja' : 'Ya lo transferí'; };
      campo(); ponerBotones();
      $('#dlg .dialog').addEventListener('input', (e) => { if (e.target.name === 'e-como') campo(); }); $('#dlg [name="e-como"]:checked').focus(); },
    papel: () => { const a = de(SEL), q = persona(a), xs = partir(a.monto, a.n);
      mostrarDialogo(caja('Autorización firmada', `<div class="ad-firmada"><p>Yo, ${q.n}, recibo de Tech Solutions un adelanto de mi sueldo de <b>${S(a.monto)}</b>.</p><p>Autorizo que me lo descuenten en ${plural(a.n, 'cuota', 'cuotas')} de ${S(xs[0])}, desde mi sueldo de ${mesN(a.desde)}.</p><svg viewBox="0 0 190 64" role="img" aria-label="Firma de ${q.n}"><path d="M8 44C24 4 34 8 30 34S22 56 40 38S58 14 60 34S66 50 82 34S96 20 100 34S120 44 138 28S160 26 182 22" fill="none" stroke="var(--cobalto)" stroke-width="3" stroke-linecap="round"/></svg><p>${q.n}, ${corta(a.reg[1])}</p></div><div class="dialog__acts"><button class="btn btn--pri" type="button" data-cerrar>Cerrar</button></div>`, 'su-dlg')); $('#dlg [data-cerrar]').focus(); },
  };
  let abrio = '';
  const abrirDlg = (k, desde) => { abrio = desde; VENTANAS[k](); }, cerrarDlg = () => { $('#dlg').hidden = true; const b = $(abrio); if (b) b.focus(); };

  document.addEventListener('click', (e) => {
    const f = e.target.closest('[data-a]'), b = e.target.closest('button');
    if (f) { HECHO = ''; VOLVER = null; SEL = f.dataset.a; pintar(`[data-a="${SEL}"]`); return; }
    if (!b) return; const d = b.dataset;
    if ('cerrar' in d) { cerrarDlg(); return; }
    if ('sigue' in d) { sigueNuevo(); return; } if ('antes' in d) { N.paso -= 1; pasoNuevo(); return; }
    if ('imprimir' in d) { N.impresa = true; pasoNuevo('[data-imprimir]'); return; } if ('foto' in d) { N.foto = true; pasoNuevo('[data-sigue]'); return; }
    if (b.closest('#dlg')) return;
    const vuelve = VOLVER; HECHO = ''; VOLVER = null;
    if ('fin' in d) { FIN = !!d.fin; pintar(`[data-fin="${d.fin}"]`); } else if ('deshacer' in d) { vuelve(); pintar(`[data-a="${SEL}"]`); } else if ('reintentar' in d) { cfg.error = false; pintar(); }
    else if ('si' in d) cambia({ est: 'entregar', si: [YO.n, DIA_PAGO] }, 'Aprobado. Rosa ya puede entregarlo.');
    else if ('sacar' in d) cambia({ est: 'entregar' }, 'Ya no está en la caja. Elige cómo entregarlo.');
    else ['nuevo', 'no', 'anular', 'entregar', 'papel'].forEach((k) => { if (k in d) { if (k === 'entregar') cfg.como = ''; abrirDlg(k, `[data-${k}]`); } });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#dlg').hidden) cerrarDlg();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-a]')) { e.preventDefault(); e.target.click(); }
  });
  document.addEventListener('input', (e) => {
    const t = e.target; if (!N || !t.closest('.ad-dlg')) return;
    if (t.id === 'n-busca') { N.busca = t.value; const c = t.selectionStart; pasoNuevo('#n-busca'); $('#n-busca').setSelectionRange(c, c); return; }
    if (t.name === 'n-q') N.q = t.value; else if (t.id === 'n-monto') N.monto = t.value; else if (t.name === 'n-cuotas') N.cuotas = Number(t.value); else if (t.name === 'n-desde') N.desde = INICIA.find((x) => mesN(x) === t.value.toLowerCase());
    if (N.paso === 2) talonN();
  }, true);                                                // antes que vigilar, que revisa con lo recién elegido
  document.addEventListener('change', (e) => { if (e.target.id !== 'tie') return; HECHO = ''; VOLVER = null; TIE = e.target.value; pintar('#tie'); });

  pintar();
  if (cfg.hace) $(cfg.hace).click();
  const como = cfg.como; if (cfg.dlg) abrirDlg(cfg.dlg, `[data-${cfg.dlg}]`); cfg.como = como && '';
  if (cfg.op) $('#e-op').value = cfg.op;
  if (cfg.tocar) ($('#dlg [data-ok]') || $('#dlg [data-sigue]')).click();
}
