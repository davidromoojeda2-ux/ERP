// Mi asistencia en la app (RF-ASI-09). Usa admin.js, base.js, taller.js, pos-dibujos.js, reloj.js, personal-datos.js, asistencia-datos.js, asistencia-dias.js y asistencia-piezas.js.
{
  const { h, hora, dura, persona } = RELOJ, { DIASEM, iso, semana, delMes, mayus, diaMes, fechaDe } = ASI, { tipo } = DIAS;
  const VISTAS = {
    'hoy': { titulo: 'Hoy, ya entró' },
    'hoy-antes': { son: '8:30', titulo: 'Hoy, antes de entrar' },
    'hoy-tarde': { llego: '9:14', titulo: 'Hoy, llegó tarde' },
    'hoy-sin-marca': { yo: 'mhuaman', titulo: 'Hoy, todavía no marca' },
    'hoy-equipo-sin-internet': { yo: 'mhuaman', equipo: true, titulo: 'Hoy, el equipo de la tienda sin internet' },
    'hoy-salio': { son: '18:20', titulo: 'Hoy, ya salió' },
    'hoy-descansa': { yo: 'ktorres', titulo: 'Hoy descansa' },
    'hoy-vacaciones': { hoy: '2027-03-17', titulo: 'Hoy, de vacaciones' },
    'todo-bien': { yo: 'jramos', titulo: 'Un mes sin nada distinto' },
    'mes-anterior': { mes: '2027-01', titulo: 'Un mes ya pagado' },
    'dia-normal': { abre: '2027-02-18', titulo: 'Un día a su hora' },
    'dia-tarde': { abre: '2027-02-09', titulo: 'Un día que llegó tarde' },
    'dia-perdonado': { yo: 'aquispe', abre: '2027-02-12', titulo: 'Minutos perdonados' },
    'dia-perdonado-todo': { mes: '2027-01', abre: '2027-01-14', titulo: 'Tardanza perdonada entera' },
    'dia-sin-salida': { abre: '2027-02-20', titulo: 'No marcó su salida' },
    'dia-sin-marcas': { yo: 'aquispe', abre: '2027-02-19', titulo: 'No marcó en todo el día' },
    'dia-corregido': { abre: '2027-02-03', titulo: 'Un día corregido' },
    'dia-extra-espera': { yo: 'lvargas', abre: '2027-02-19', titulo: 'Tiempo de más, en revisión' },
    'dia-extra-si': { yo: 'lvargas', abre: '2027-02-06', titulo: 'Horas extra' },
    'dia-extra-no': { yo: 'ktorres', abre: '2027-02-13', titulo: 'Tiempo de más que no cuenta' },
    'dia-libre-trabajado': { yo: 'ktorres', abre: '2027-02-15', titulo: 'Vino en su día libre' },
    'dia-falta': { yo: 'mhuaman', abre: '2027-02-04', titulo: 'Una falta' },
    'dia-falta-perdonada': { yo: 'mhuaman', perdona: true, abre: '2027-02-04', titulo: 'Una falta perdonada' },
    'dia-permiso': { yo: 'aquispe', abre: '2027-02-05', titulo: 'Un permiso' },
    'dia-permiso-sin-pago': { yo: 'ktorres', abre: '2027-02-25', titulo: 'Un permiso sin pago que viene' },
    'dia-medico': { yo: 'lvargas', abre: '2027-02-10', titulo: 'Descanso médico' },
    'dia-que-viene': { abre: '2027-02-24', titulo: 'Un día que viene' },
    'dia-libre': { abre: '2027-02-21', titulo: 'Su día libre' },
    'jefa': { yo: 'pleon', abre: '2027-02-17', titulo: 'La jefa de tienda' },
    'sin-internet': { sinRed: true, titulo: 'Sin internet' },
    'no-marca': { yo: 'jramos', noMarca: true, titulo: 'No marca asistencia' },
    'error': { error: true, titulo: 'No cargó' },
  };
  const cfg = abrirVista(VISTAS, 'hoy'), YO = COLABORADORES.find((c) => c.id === (cfg.yo || 'dramos')), HOYES = cfg.hoy || EL_DIA, ESTE = HOYES.slice(0, 7), SON = h(cfg.son || '16:20');
  if (cfg.llego) HOY_MARCO[YO.id] = cfg.llego;
  if (cfg.perdona) PERDONES['mhuaman 2027-02-04'] = { todo: true, mot: 'Emergencia familiar', quien: 'Rosa Medina', f: '2027-02-08' };
  $('#son').textContent = hora(SON); if (cfg.sinRed) $('#senal').textContent = 'Sin señal 64 %';
  // Quién revisa lo suyo: su jefe de tienda; lo del jefe, recursos humanos (nadie resuelve lo propio)
  const JEFE = YO.t === 'CEN' ? PAT : ANA, REVISA = YO.n === JEFE ? 'Recursos humanos' : JEFE.split(' ')[0], revisa = REVISA === 'Recursos humanos' ? 'recursos humanos' : REVISA;
  let MES = cfg.mes || ESTE, D = null, VUELVE = '';

  // ---------- Un día: lo mismo que ve la web, más el permiso que viene y lo que se perdonó ----------
  const leer = DIAS.lector(HOYES, SON);
  function diaDe(f) {
    const d = leer(YO, f), pm = PERMISOS.find((p) => p.u === YO.id && f >= p.de && f <= p.a && (d.va || p.que === 'vacaciones')), p = PERDONES[`${YO.id} ${f}`];
    const k = pm ? pm.que : tipo(d), menos = p ? p.todo ? 0 : Math.min(p.min, d.tarde) : 0;
    return { ...d, ...(pm ? { e: null, s: null, tarde: 0, antes: 0, mas: 0 } : {}), pm, p, k, menos, cuenta: pm ? 0 : d.tarde - menos };
  }
  const delMesDias = (m) => { const xs = []; for (let n = dia(`${m}-01`); iso(n).startsWith(m); n += 1) xs.push(diaDe(iso(n))); return xs; };
  const quien = (x) => `${x.quien.split(' ')[0]} el ${diaMes(x.f)}`, dijo = (m) => `«${m}»`;
  const corregido = (d) => d.fx.que === 'vino' && (d.e0 !== d.e || d.s0 !== d.s);

  // Qué pasó, en una frase y una línea de apoyo. Sin frase, fue un día como cualquiera
  function paso(d) {
    const fx = d.fx, esta = `${REVISA} lo está revisando`;
    if (d.pm) { const varios = d.pm.de !== d.pm.a, t = { vacaciones: 'Vacaciones', medico: 'Descanso médico', permiso: `Permiso ${d.pm.pago ? 'con' : 'sin'} pago` }[d.pm.que]; return [t, varios ? `Del ${Number(d.pm.de.slice(8))} al ${diaMes(d.pm.a)}` : d.pm.mot || '']; }
    if (d.por) return { salida: ['No marcaste tu salida', esta], dia: ['No marcaste en todo el día', esta], demas: [`Te quedaste ${dura(d.mas)} más`, `${REVISA} dirá si son horas extra`], libre: ['Viniste en tu día libre', `${REVISA} dirá si cuenta`] }[d.por];
    if (d.est === 'falta') return ['Faltaste', d.p ? 'Te perdonaron la falta' : 'Cuenta como falta'];
    if (fx.que === 'demas') return fx.si ? [`${mayus(dura(d.mas))} extra`, `Lo aprobó ${quien(fx)}`] : [`Te quedaste ${dura(d.mas)} más`, 'No cuentan como horas extra'];
    if (d.tarde) return [`Llegaste ${dura(d.tarde)} tarde`, d.menos ? d.cuenta ? `Te perdonaron ${d.menos}, cuentan ${d.cuenta}` : 'Te los perdonaron' : ''];
    if (corregido(d)) return [`${fx.quien.split(' ')[0]} puso tu ${d.s0 !== d.s ? `salida: ${hora(d.s)}` : `entrada: ${hora(d.e)}`}`, 'No la habías marcado'];
    if (d.antes && !d.hoy) return [`Saliste ${dura(d.antes)} antes`, ''];
    return null;
  }
  const DIB = { falta: '<path d="M14 14L34 34M34 14L14 34"/>', tarde: ICONOS.hora, permiso: ICONOS.fecha, medico: ICONOS.corazon, vacaciones: ICONOS.sol, mas: ICONOS.mas, suyo: ICONOS.listo };
  const clase = (d) => `dd dd--${d.k}${d.hoy ? ' dd--hoy' : ''}`, dentro = (d) => `${Number(d.f.slice(8))}${d.k === 'por' ? '<i>?</i>' : DIB[d.k] ? `<i>${linea(DIB[d.k])}</i>` : d.k === 'ok' ? corregido(d) ? `<i class="dd__c">${linea(ICONOS.editar)}</i>` : '<i></i>' : ''}`;
  const enCorto = (d) => { const p = paso(d); return p ? p[0] : d.hoy ? 'Hoy' : { libre: 'Tu día libre', feriado: FERIADOS[d.f], viene: d.va ? `Entras a las ${hora(d.va[0])}` : 'Tu día libre', fuera: 'Todavía no trabajabas aquí' }[d.k] || 'A tu hora'; };

  // ---------- Hoy ----------
  function hoy() {
    const d = diaDe(HOYES), reloj = (e, s) => persona(YO.n, d.va, e, s, s ?? (e != null ? SON : 0)), caja1 = (c, r, html) => `<section class="hoy hoy--${c}" aria-label="Hoy">${r}<div>${html}</div></section>`;
    const manana = () => { let n = dia(HOYES) + 1; while (!diaDe(iso(n)).va || diaDe(iso(n)).pm) n += 1; const x = diaDe(iso(n)); const van = n - dia(HOYES); return `Vuelves ${van === 1 ? 'mañana' : `el ${van < 7 ? DIASEM[semana(x.f)] : diaMes(x.f)}`} a las ${hora(x.va[0])}.`; };
    const grande = (t) => `<b class="hoy__t">${t}</b>`, num = (t) => `<b class="hoy__h">${t}</b>`;
    if (d.pm) return caja1('nada', persona(YO.n, null, null, null), `${grande({ vacaciones: 'Estás de vacaciones', medico: 'Descanso médico', permiso: 'Hoy tienes permiso' }[d.pm.que])}<p>${manana()}</p>`);
    if (!d.va && d.e == null) return caja1('nada', persona(YO.n, null, null, null), `${grande(FERIADOS[HOYES] ? `Hoy es feriado` : 'Hoy descansas')}<p>${manana()}</p>`);
    if (d.e == null && SON < d.va[0]) return caja1('nada', reloj(null, null), `<p>Hoy entras a las</p>${num(hora(d.va[0]))}<p>Sales a las ${hora(d.va[1])}.</p>`);
    if (d.e == null) return caja1('falta', reloj(null, null), cfg.equipo ? `${grande('No nos llega tu marca')}<p>El equipo de la tienda está sin internet. Si ya marcaste, llegará sola.</p>` : `${grande('Todavía no marcas')}<p>Tu entrada era a las ${hora(d.va[0])}. Marca en el equipo de la tienda.</p>`);
    if (d.s != null) return caja1('sale', reloj(d.e, d.s), `<p>Hoy saliste a las</p>${num(hora(d.s))}<p>Entraste a las ${hora(d.e)}.</p>`);
    return caja1('entra', reloj(d.e, null), `<p>Hoy entraste a las</p>${num(hora(d.e))}<p>${d.tarde ? `${mayus(dura(d.tarde))} tarde. ` : ''}Sales a las ${hora(d.va[1])}.</p>`);
  }

  // ---------- El mes ----------
  function cuentas1(ds) {
    const n = ds.filter((d) => d.e != null && !d.hoy && d.f <= HOYES).length, tarde = ds.reduce((s, d) => s + d.cuenta, 0), menos = ds.reduce((s, d) => s + d.menos, 0), faltas = ds.filter((d) => d.est === 'falta' && !d.p).length, mas = ds.reduce((s, d) => s + (d.fx.que === 'demas' && d.fx.si ? d.mas : 0), 0);
    const xs = [tarde ? `${dura(tarde)} tarde${menos ? `, sin los ${menos} que te perdonaron` : ''}` : menos ? `te perdonaron ${dura(menos)}` : '', faltas ? plural(faltas, 'falta', 'faltas') : 'sin faltas', mas ? `${dura(mas)} extra` : ''].filter(Boolean);
    return `<p class="van"><b>${plural(n, 'día trabajado', 'días trabajados')}</b><br>${mayus(xs.join('. ').replace(/\. (.)/g, (_, c) => `. ${c.toUpperCase()}`))}.</p>`;
  }
  function calendario(ds) {
    const hueco = (semana(ds[0].f) + 6) % 7, xs = [...Array(hueco).fill(null), ...ds], filas = [];
    for (let i = 0; i < xs.length; i += 7) filas.push(xs.slice(i, i + 7));
    return `<table class="cal" aria-label="${mayus(delMes(MES))}"><thead><tr>${[1, 2, 3, 4, 5, 6, 0].map((i) => `<th scope="col" abbr="${DIASEM[i]}">${DIASEM[i][0].toUpperCase()}</th>`).join('')}</tr></thead><tbody>${filas.map((w) => `<tr>${w.map((d) => `<td>${d ? `<button class="${clase(d)}" type="button" data-abre="${d.f}" aria-label="${mayus(fechaDe(d.f))}: ${enCorto(d)}"${d.hoy ? ' aria-current="date"' : ''}>${dentro(d)}</button>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  const fila = (d) => { const [t, s] = paso(d); return `<li><button type="button" data-abre="${d.f}"><span class="${clase(d)}" aria-hidden="true">${dentro(d)}</span><span><b>${t}</b><small>${[mayus(DIASEM[semana(d.f)]), s].filter(Boolean).join('. ')}</small></span></button></li>`; };
  function listas(ds) {
    // Un permiso de varios días va una sola vez. Lo que se está revisando va primero
    const unaVez = (d) => !d.pm || d.f === d.pm.de || d.f === ds[0].f, xs = ds.filter((d) => d.f < HOYES && paso(d) && unaVez(d)).reverse().sort((a, b) => !!b.por - !!a.por);
    const vienen = MES === ESTE ? PERMISOS.filter((p) => p.u === YO.id && p.de > HOYES).sort((a, b) => a.de < b.de ? -1 : 1) : [], cuando = (p) => p.de === p.a ? `El ${fechaDe(p.de)}` : `Del ${p.de.slice(5, 7) === p.a.slice(5, 7) ? Number(p.de.slice(8)) : diaMes(p.de)} al ${diaMes(p.a)}`;
    return `${xs.length ? `<h2>Lo que salió distinto</h2><ul class="dias">${xs.map(fila).join('')}</ul>` : `<p class="bien">${linea(ICONOS.listo)}${MES === ESTE ? 'Vas' : 'Fuiste'} siempre a tu hora</p>`}
      ${vienen.length ? `<h2>Tus permisos que vienen</h2><ul class="dias">${vienen.map((p) => `<li><button type="button" data-abre="${p.de}"><span class="dd dd--${p.que}" aria-hidden="true">${Number(p.de.slice(8))}<i>${linea(DIB[p.que])}</i></span><span><b>${paso({ pm: p, fx: {} })[0]}</b><small>${cuando(p)}</small></span></button></li>`).join('')}</ul>` : ''}`;
  }
  // Un mes que ya pasó: en lugar de hoy, quién lo revisó
  const cerrado = () => `<section class="hoy hoy--nada" aria-label="El mes">${persona(YO.n, null, null, null)}<div><b class="hoy__t">${mayus(delMes(MES))} ya se pagó</b><p>${REVISA} lo revisó el 1 de ${delMes(ESTE)}.</p></div></section>`;

  // Solo los módulos de su perfil; vender y comisiones, a quien vende
  const PIDE = { leads: 'marketing.ver', inventario: 'inventario.ver', garantias: 'garantias.ver' }, SUYO = permsDe(USUARIOS.find((x) => x.u === YO.id));
  const MENU = MODULOS_APP.filter(([i]) => i === 'asistencia' || (PIDE[i] ? SUYO.has(PIDE[i]) : YO.vende));
  function pintar(enfocar) {
    const y = $('.cuerpo') ? $('.cuerpo').scrollTop : 0, meses = ['2027-01', '2027-02', '2027-03'].filter((m) => m <= ESTE), ds = delMesDias(MES), nada = cfg.error || cfg.noMarca;
    $('#app').innerHTML = `<header class="titulo"><h1>Mi asistencia</h1>${nada ? '' : `<span class="sel"><select id="mes" aria-label="Mes">${meses.map((m) => `<option value="${m}"${m === MES ? ' selected' : ''}>${mayus(delMes(m))}</option>`).join('')}</select></span>`}</header>
      <main class="cuerpo cuerpo--lista" tabindex="0" aria-label="Mi asistencia">${cfg.error ? vacio('sinRed', 'No pudimos cargar tu asistencia', 'Revisa la conexión y vuelve a intentar.', '<button class="btn btn--pri" type="button" data-reintentar>Volver a intentar</button>')
        : cfg.noMarca ? vacio('asistencia', 'Tú no marcas asistencia', 'Si crees que es un error, avisa a recursos humanos.', '')
          : `${cfg.sinRed ? `<p class="red" role="status">${linea(ICONOS.sinRed)}<span>Sin internet. Así estaba hoy a las 13:20.</span></p>` : ''}${MES === ESTE ? hoy() : MES <= PAGADO.slice(0, 7) ? cerrado() : ''}${cuentas1(ds)}${calendario(ds)}${listas(ds)}`}</main>${menuApp('asistencia', MENU)}`;
    $('.cuerpo').scrollTop = y; const x = enfocar && $(enfocar); if (x) x.focus();
  }

  // ---------- La ventana de un día: solo para leer ----------
  function abrir(f, desde) {
    D = diaDe(f); VUELVE = desde || `[data-abre="${f}"]`;
    const d = D, fx = d.fx, p = paso(d), vino = d.e != null, hubo = vino || d.por === 'dia', fut = d.f > HOYES, yaPago = d.f <= PAGADO;
    const u = (i, k, v, mas = '') => dato(i, k, v, mas), puso = (m0, m) => m0 !== m && !d.pm ? `${m0 == null ? 'No la marcaste' : `Marcaste ${hora(m0)}`}. La puso ${quien(fx)}: ${dijo(fx.mot)}` : '';
    const nota = d.por === 'salida' ? [`${d.x.venta ? `Tu última venta fue a las ${d.x.venta}. ` : ''}Si recuerdas a qué hora saliste, avísale a ${revisa}.`, 1] : d.por === 'dia' ? [`Si viniste ese día, avísale a ${revisa}.`, 1] : d.por ? ['Todavía no cuenta. Aquí verás la respuesta.', 1] : fut || d.hoy || !(vino || d.est === 'falta') ? null : [`¿Algo está mal? Avísale a ${revisa}.${yaPago ? ` ${mayus(delMes(d.f))} ya se pagó: el cambio irá en el pago siguiente.` : ''}`, 0];
    const libre = FERIADOS[d.f] || 'Día libre';
    const datos = [
      d.k === 'fuera' ? '' : u('fecha', 'Horario', d.va ? `${hora(d.va[0])} a ${hora(d.va[1])}` : libre),
      vino ? u('sol', 'Entrada', hora(d.e), [d.tarde ? `${dura(d.tarde)} tarde` : '', puso(d.e0, d.e)].filter(Boolean).join('. ')) : hubo ? u('sol', 'Entrada', 'No marcaste') : '',
      hubo && !(d.hoy && d.s == null) ? u('puerta', 'Salida', d.s == null ? 'No marcaste' : hora(d.s), [d.antes && d.s != null ? `${dura(d.antes)} antes` : '', d.s != null ? puso(d.s0, d.s) : ''].filter(Boolean).join('. ')) : '',
      vino && d.s != null ? u('hora', 'Trabajaste', dura(d.s - d.e - (d.va && d.s - d.e > 300 ? d.ref : 0)), d.va && d.ref && d.s - d.e > 300 ? 'Sin contar el refrigerio' : '') : '',
      fx.que === 'demas' ? u('mas', 'Horas extra', fx.si ? dura(d.mas) : 'No cuentan', fx.si ? `Lo aprobó ${quien(fx)}` : `Lo revisó ${quien(fx)}: ${dijo(fx.mot)}`) : '',
      d.p ? u('corazon', 'Te perdonaron', d.p.todo ? 'La falta' : dura(d.menos), `${d.p.quien.split(' ')[0]} el ${diaMes(d.p.f)}: ${dijo(d.p.mot)}`) + (d.p.todo ? '' : u('listo', 'Cuentan', d.cuenta ? dura(d.cuenta) : 'Ninguno')) : '',
      d.est === 'falta' ? u('personal', 'Lo anotó', fx.quien.split(' ')[0], `El ${diaMes(fx.f)}`) : '',
      d.pm ? `${d.pm.mot ? u('editar', 'Motivo', d.pm.mot) : ''}${u('listo', 'Tu pago', d.pm.pago ? 'Se te paga' : 'No se te paga')}${u('personal', 'Lo anotó', d.pm.quien.split(' ')[0], `El ${diaMes(d.pm.f)}`)}` : '',
    ].join('');
    const frase = p ? p[0] : fut ? d.va ? 'Te toca trabajar' : 'No trabajas' : d.k === 'fuera' ? 'Todavía no trabajabas aquí' : !d.va && !vino ? 'No trabajaste' : d.hoy ? vino ? d.s != null ? 'Ya saliste' : 'Estás en la tienda' : 'Todavía no marcas' : 'Llegaste a tu hora';
    $('#dlg').innerHTML = `<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dia-t"><div class="dia${d.s != null ? ' dia--sale' : ''}">${vino ? persona(YO.n, d.va, d.e, d.s, d.s ?? (d.hoy ? SON : 0)) : `<span class="${clase(d)}" aria-hidden="true">${dentro(d)}</span>`}<div><h2 id="dia-t" tabindex="-1">${mayus(fechaDe(d.f))}</h2><p>${frase}${p && d.pm && d.pm.de !== d.pm.a ? `, ${p[1][0].toLowerCase()}${p[1].slice(1)}` : ''}</p></div></div>
      ${nota && nota[1] ? `<p class="nota nota--ya" role="note">${nota[0]}</p>` : ''}${datos ? `<dl class="datos">${datos}</dl>` : ''}${nota && !nota[1] ? `<p class="nota" role="note">${nota[0]}</p>` : ''}<button class="btn btn--pri" type="button" data-cerrar>Cerrar</button></div>`;
    $('#dlg').hidden = false; $('#app').inert = true; $('#dia-t').focus();
  }
  function cerrar() { $('#dlg').hidden = true; $('#app').inert = false; D = null; const b = $(VUELVE); if (b) b.focus(); }

  document.addEventListener('click', (e) => {
    if (e.target.id === 'dlg') return cerrar();
    const b = e.target.closest('.screen button'); if (!b) return;
    if ('cerrar' in b.dataset) cerrar();
    else if ('abre' in b.dataset) abrir(b.dataset.abre, `${b.closest('.cal') ? '.cal' : '.dias'} [data-abre="${b.dataset.abre}"]`);
    else if ('reintentar' in b.dataset) { cfg.error = false; pintar('#mes'); }
  });
  document.addEventListener('change', (e) => { if (e.target.id === 'mes') { MES = e.target.value; pintar('#mes'); $('.cuerpo').scrollTop = 0; } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && D) cerrar(); });
  ICONOS.puerta = '<path d="M27 8H10V40H27M20 24H42M33 15L42 24L33 33"/>';
  pintar();
  if (cfg.abre) abrir(cfg.abre);
}
