// Auditoría (RF-SEC-10, RNF-10). Hoy = jueves 10/06/2027, 16:40. Usa admin.js, base.js y taller.js.
{
  const AREAS = { ventas: ['Ventas y caja', 'cajas'], productos: ['Productos y stock', 'inventario'], usuarios: ['Usuarios y permisos', 'perfiles'], sueldos: ['Sueldos y compras', 'finanzas'], marketing: ['Marketing', 'campanas'] };
  const CARGO = { eparedes: 'Administradora', bluna: 'Administradora', rbenavides: 'Gerente', scampos: 'Contadora', cmendoza: 'Marketing', atorres: 'Supervisora', jramos: 'Comprador', phuaman: 'Almacenero', hsalas: 'Jefe de tienda', pleon: 'Jefa de tienda', lvargas: 'Cajera', dramos: 'Vendedor', mhuaman: 'Vendedor', ktorres: 'Técnico' };
  const OFI = 'Computadora de la oficina', C1 = 'Tablet de la caja 1', C2 = 'Tablet de la caja 2', TDA = 'Computadora de la tienda', DEP = 'Lector del depósito';
  // [día, hora, quién ('' = el sistema), área, tienda ('' = todas), qué hizo, sobre qué, equipo, { v: [qué, antes, ahora, y otros nombres para antes y ahora], m: motivo, aut: quién autorizó, no: por qué no se permitió, tarde: hora en que llegó, oculto }]
  const REG = [
    ['2027-06-10', '16:12', 'lvargas', 'ventas', 'CEN', 'Dio un descuento de 12 %', 'Boleta B001-00013155', C2, { v: ['Precio', 'S/ 899.00', 'S/ 791.12'], m: 'Cliente frecuente', aut: 'pleon' }],
    ['2027-06-10', '15:47', 'pleon', 'ventas', 'CEN', 'Anuló una venta', 'Boleta B001-00013151', C2, { v: ['Venta', 'Cobrada, S/ 259.00', 'Anulada'], m: 'El cliente pagó dos veces' }],
    ['2027-06-10', '12:20', 'mhuaman', 'usuarios', 'CEN', 'Falló su PIN 5 veces', 'PIN de Marco Huamán', C1, { no: 'Su PIN quedó bloqueado en esa caja.' }],
    ['2027-06-10', '11:05', 'eparedes', 'productos', '', 'Cambió un precio', 'Galaxy A55 128 GB', OFI, { v: ['Precio', 'S/ 1 499.00', 'S/ 1 399.00'], m: 'Igualar la campaña de la marca' }],
    ['2027-06-10', '09:30', 'eparedes', 'usuarios', '', 'Cambió un límite', 'Perfil Cajero', OFI, { v: ['Descuento máximo', '10 %', '5 %'], m: 'Hubo muchos descuentos seguidos' }],
    ['2027-06-09', '21:10', 'pleon', 'ventas', 'CEN', 'Cerró la caja con S/ 20.00 menos', 'Caja 2 del 09/06', C2, { v: ['Efectivo', 'S/ 1 840.00', 'S/ 1 820.00', 'Debía', 'Había'], m: 'Se dio mal un vuelto' }],
    ['2027-06-09', '18:33', 'rbenavides', 'productos', 'MIR', 'Aprobó un ajuste de stock', 'Funda MagSafe transparente', OFI, { v: ['Stock', '14', '12'], m: 'Dos llegaron dañadas' }],
    ['2027-06-09', '17:20', 'phuaman', 'productos', 'MIR', 'Quiso aprobar un ajuste', 'Funda MagSafe transparente', DEP, { no: 'No tiene permiso para aprobar.' }],
    ['2027-06-09', '12:08', 'atorres', 'usuarios', 'MIR', 'Dio un perfil', 'Usuario Pedro Huamán', TDA, { v: ['Perfiles', 'Almacenero', 'Almacenero y Caja de apoyo Miraflores'], m: 'Cubre el cierre del viernes' }],
    ['2027-06-09', '11:26', 'eparedes', 'sueldos', 'CEN', 'Cambió un sueldo', 'Sueldo de Diego Ramos', OFI, { oculto: true, m: 'Cumplió un año' }],
    ['2027-06-09', '10:15', 'scampos', 'sueldos', '', 'Vio los sueldos de mayo', 'Pago de mayo', OFI, {}],
    ['2027-06-08', '19:40', '', 'marketing', '', 'Terminó una campaña', 'Campaña Vuelta al cole', '', { v: ['Campaña', 'En marcha', 'Terminada'], m: 'Llegó su último día' }],
    ['2027-06-08', '16:05', 'cmendoza', 'marketing', '', 'Descargó 312 contactos', 'Lista de contactos', OFI, {}],
    ['2027-06-08', '15:18', 'cmendoza', 'marketing', '', 'Cambió la inversión', 'Campaña Día del Padre', OFI, { v: ['Inversión', 'S/ 800.00', 'S/ 1 200.00'], m: 'Se está vendiendo bien' }],
    ['2027-06-08', '13:02', 'hsalas', 'ventas', 'SIS', 'Devolvió el dinero de una venta', 'Boleta B003-00004418', C1, { v: ['Venta', 'Cobrada, S/ 1 299.00', 'Devuelta'], m: 'No encendió al abrirlo' }],
    ['2027-06-07', '14:36', 'lvargas', 'ventas', 'CEN', 'Dio un descuento de 8 %', 'Boleta B001-00013098', C2, { v: ['Precio', 'S/ 350.00', 'S/ 322.00'], m: 'Caja golpeada', aut: 'pleon', tarde: '15:20' }],
    ['2027-06-07', '12:15', 'jramos', 'productos', 'MIR', 'Cambió el stock mínimo', 'Cargador Xiaomi 33 W', TDA, { v: ['Stock mínimo', '4', '8'], m: 'Usó la sugerencia del sistema' }],
    ['2027-06-07', '10:02', 'bluna', 'usuarios', 'CEN', 'Quitó un equipo', 'Celular de Renzo Paz', OFI, { v: ['Equipo', 'Permitido', 'Quitado'], m: 'Ya no trabaja aquí' }],
    ['2027-06-07', '10:00', 'bluna', 'usuarios', 'CEN', 'Dio de baja a un usuario', 'Usuario Renzo Paz', OFI, { v: ['Usuario', 'Activo', 'De baja'], m: 'Ya no trabaja aquí' }],
    ['2027-06-05', '17:44', 'rbenavides', 'sueldos', '', 'Aprobó una compra', 'Compra OC-2027-0088', OFI, { v: ['Compra de S/ 18 500.00', 'Por aprobar', 'Aprobada'] }],
    ['2027-06-04', '20:12', 'rbenavides', 'ventas', 'CEN', 'Cambió quién vendió', 'Boleta B001-00013040', OFI, { v: ['Vendedor', 'Diego Ramos', 'Andrea Quispe'], m: 'Andrea atendió al cliente' }],
    ['2027-06-04', '09:03', 'dramos', 'usuarios', 'CEN', 'Quiso entrar desde otro celular', 'Celular sin registrar', 'Celular sin registrar', { no: 'Ese celular no está permitido.' }],
    ['2027-06-02', '16:50', 'bluna', 'usuarios', 'CEN', 'Dio una contraseña nueva', 'Usuario Marco Huamán', OFI, { m: 'La olvidó' }],
    ['2027-06-01', '08:40', 'eparedes', 'productos', '', 'Cambió un precio', 'Galaxy A55 128 GB', OFI, { v: ['Precio', 'S/ 1 549.00', 'S/ 1 499.00'], m: 'Llegó más barato' }],
    ['2027-05-12', '11:32', 'jramos', 'productos', '', 'Creó un producto', 'Galaxy A55 128 GB', TDA, { v: ['Precio', 'Sin precio', 'S/ 1 549.00'] }],
  ].map(([f, h, u, a, t, que, de, eq, mas], i) => ({ id: i, f, h, u, a, t, que, de, eq, ...mas }));
  const V = (que) => REG.findIndex((r) => r.que === que);
  const VISTAS = {
    'inicio': { titulo: 'Últimos 7 días' },
    'segunda-pagina': { pag: 1, titulo: 'Segunda página' },
    'hoy': { dia: 'hoy', titulo: 'Solo hoy' },
    'ventas': { a: 'ventas', titulo: 'Ventas y caja' },
    'productos': { a: 'productos', titulo: 'Productos y stock' },
    'usuarios': { a: 'usuarios', titulo: 'Usuarios y permisos' },
    'sueldos': { a: 'sueldos', titulo: 'Sueldos y compras' },
    'marketing': { a: 'marketing', titulo: 'Marketing' },
    'una-tienda': { t: 'MIR', titulo: 'Solo Miraflores' },
    'no-se-permitio': { no: true, titulo: 'Lo que no se permitió' },
    'no-se-permitio-nada': { no: true, a: 'marketing', titulo: 'No se rechazó nada' },
    'buscar': { q: 'B001', titulo: 'Buscar una boleta' },
    'buscar-nada': { q: 'B001-99999', titulo: 'Buscar, no aparece' },
    'descuento': { sel: V('Dio un descuento de 12 %'), titulo: 'Con autorización' },
    'caja': { sel: V('Cerró la caja con S/ 20.00 menos'), titulo: 'Caja que no cuadró' },
    'sueldo': { a: 'sueldos', sel: V('Cambió un sueldo'), titulo: 'Sueldo, sin el monto' },
    'solo-miro': { a: 'sueldos', sel: V('Vio los sueldos de mayo'), titulo: 'Alguien miró sueldos' },
    'sin-internet': { a: 'ventas', sel: V('Dio un descuento de 8 %'), titulo: 'Se hizo sin internet' },
    'el-sistema': { a: 'marketing', sel: V('Terminó una campaña'), titulo: 'Lo hizo el sistema' },
    'una-persona': { quien: 'eparedes', titulo: 'Todo lo de una persona' },
    'historia': { cosa: 'Galaxy A55 128 GB', dia: 'todo', titulo: 'Historia de un producto' },
    'fechas': { dlg: true, titulo: 'Elegir fechas' },
    'fechas-falta': { dlg: true, pon: ['', ''], tocar: true, titulo: 'Fechas, falta elegir' },
    'fechas-mal': { dlg: true, pon: ['2027-06-08', '2027-06-02'], tocar: true, titulo: 'Fechas al revés' },
    'fechas-elegidas': { dlg: true, pon: ['2027-06-01', '2027-06-05'], tocar: true, titulo: 'Fechas elegidas' },
    'sin-registros': { dlg: true, pon: ['2027-06-06', '2027-06-06'], tocar: true, titulo: 'Un día sin nada' },
    'descargado': { a: 'ventas', baja: true, titulo: 'Descargado' },
    'no-cuadra': { roto: true, titulo: 'Un registro fue cambiado' },
    'no-cargo': { error: true, titulo: 'No cargó' },
    'solo-mirar': { mira: true, titulo: 'Sin permiso para descargar' },
  };
  const cfg = abrirVista(VISTAS, 'inicio');
  const YO = { u: 'nsalcedo', n: 'Nuria Salcedo', asig: [['auditor', '*']], mfa: true };
  if (cfg.mira) PERFIL.auditor.perms.delete('auditoria.exportar');
  const PUEDE = (a) => permsDe(YO).has(`auditoria.${a}`);
  $('#riel').innerHTML = riel(YO, PERFIL.auditor.n, 'auditoria');

  const AHORA = HOY, resta = (n) => new Date((dia(AHORA) - n) * 864e5).toISOString().slice(0, 10);
  const DIAS = { hoy: ['Hoy', AHORA, AHORA], ayer: ['Ayer', resta(1), resta(1)], semana: ['Últimos 7 días', resta(6), AHORA], mes: ['Este mes', '2027-06-01', AHORA], todo: ['Cualquier día', '2022-06-10', AHORA] };
  let A = cfg.a || '', T = cfg.t || '', D = cfg.dia || (cfg.q || cfg.quien ? 'todo' : 'semana'), RANGO = null, NO = !!cfg.no, Q = cfg.q || '', QUIEN = cfg.quien || '', COSA = cfg.cosa || '', SEL = cfg.sel ?? -1, PAG = cfg.pag ?? -1, HECHO = '', ROTO = !!cfg.roto, ERROR = !!cfg.error;

  // ---------- Textos ----------
  const persona = (u) => u ? USUARIOS.find((x) => x.u === u).n : 'El sistema', cargo = (u) => u ? CARGO[u] : 'Automático', nombre = (u) => persona(u).split(' ')[0];
  const SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const diaDe = (f) => { const [, m, d] = f.split('-').map(Number), n = dia(AHORA) - dia(f), s = SEMANA[new Date(dia(f) * 864e5).getUTCDay()]; return n === 0 ? `Hoy, ${s} ${d}` : n === 1 ? `Ayer, ${s} ${d}` : `${s[0].toUpperCase()}${s.slice(1)} ${d} ${n > 6 ? `de ${['mayo', 'junio'][m - 5]}` : ''}`.trim(); };
  const nbsp = (t) => esc(t).replace(/S\/ /g, 'S/\u00a0').replace(/(\d) (?=\d{3}|%)/g, '$1\u00a0');
  const rango = () => RANGO || DIAS[D].slice(1), tienda = (t) => t ? SUCURSALES[t] : 'Todas las tiendas';
  const sello = (a, clase = '') => `<span class="au-ico au-ico--${a} ${clase}">${linea(ICONOS[AREAS[a][1]])}</span>`;
  const elige = (id, dice, xs, v) => `<span class="sel"><select id="${id}" aria-label="${dice}">${xs.map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${n}</option>`).join('')}</select></span>`;

  // ---------- Qué se ve ----------
  const cuales = () => { const [de, a] = rango(), q = limpio(Q);
    return REG.filter((r) => r.f >= de && r.f <= a && (!A || r.a === A) && (!T || r.t === T) && (!NO || r.no) && (!QUIEN || r.u === QUIEN) && (!COSA || r.de === COSA) && (!q || limpio(`${persona(r.u)} ${r.que} ${r.de}`).includes(q))); };
  const fila = (r) => `<div class="table__row fila${r.id === SEL ? ' table__row--sel' : ''}" data-r="${r.id}" role="button" tabindex="0" aria-pressed="${r.id === SEL}">${sello(r.a)}<div><div class="cell-main">${nbsp(r.que)}</div><div class="cell-sub">${COSA && r.v ? nbsp(`${r.v[1]} a ${r.v[2]}`) : esc(r.de)}</div></div>
      ${r.no ? '<span class="au-no">No se permitió</span>' : '<span></span>'}<div><div class="cell">${persona(r.u)}</div><div class="cell-sub">${r.t ? SUCURSALES[r.t] : cargo(r.u)}</div></div><time class="cell">${r.h}</time></div>`;

  // La ficha: qué cambió, por qué, quién y desde dónde
  function ficha(r) {
    const cosa = REG.filter((x) => x.de === r.de).length > 1, suyos = REG.filter((x) => x.u === r.u).length > 1;
    const cambio = r.no ? `<div class="au-nega" role="note">${linea(ICONOS.candado)}<p><b>No se permitió</b>${r.no}</p></div>`
      : r.oculto ? `<div class="au-oculto">${linea(ICONOS.candado)}<p>El monto solo lo ve quien tiene permiso en Personal.</p></div>`
        : r.v ? `<div class="au-cambio"><h3>${nbsp(r.v[0])}</h3><p><span>${r.v[3] || 'Antes'}</span>${nbsp(r.v[1])}</p><p class="au-ahora"><span>${r.v[4] || 'Ahora'}</span><b>${nbsp(r.v[2])}</b></p></div>` : '';
    return `<div class="au-titulo">${sello(r.a, 'au-ico--g')}<div><h2>${nbsp(r.que)}</h2><small>${esc(r.de)}</small></div></div>${cambio}${r.m ? `<p class="au-motivo"><span>Motivo</span>${esc(r.m)}</p>` : ''}
      <dl class="datos">${dato('persona', 'Quién', persona(r.u), cargo(r.u))}${r.aut ? dato('perfiles', 'Autorizó', persona(r.aut), 'Con su PIN') : ''}${dato('hora', 'Cuándo', `${fechaLarga(r.f).slice(0, -5)}, ${r.h}`, r.tarde ? `Sin internet, llegó a las ${r.tarde}` : '')}${r.eq ? dato('dispositivos', 'Desde', r.eq, r.t && r.eq !== OFI ? SUCURSALES[r.t] : '') : ''}</dl>
      <div class="side__acts au-sigue">${cosa && COSA !== r.de ? '<button class="btn btn--ver" type="button" data-historia>Ver toda su historia</button>' : ''}${r.u && suyos && QUIEN !== r.u ? `<button class="btn btn--sec" type="button" data-persona>Todo lo que hizo ${nombre(r.u)}</button>` : ''}</div>`;
  }
  const DE_COSA = (c) => `Historia de ${esc(c)}`;
  function cuerpo() {
    if (ERROR) return `<section class="panel">${vacio('sinRed', 'No pudimos cargar los registros', 'Revisa la conexión y vuelve a intentar.', '<button class="btn btn--pri" type="button" data-reintentar>Volver a intentar</button>')}</section>`;
    const xs = cuales(), TAM = ROTO || HECHO ? 7 : 8;      // con un aviso arriba cabe una fila menos
    if (!xs.length) return `<section class="panel">${NO && !Q ? vacio('listo', 'No se rechazó nada', 'Aquí sale lo que alguien quiso hacer y no pudo.', '<button class="btn btn--pri" type="button" data-todo>Ver todo</button>') : vacio('buscar', Q ? `No hay nada con «${esc(Q)}»` : 'No pasó nada en esos días', Q ? 'Revisa cómo está escrito o quita los filtros.' : 'Prueba con otras fechas u otra tienda.', '<button class="btn btn--pri" type="button" data-todo>Ver todo</button>')}</section>`;
    if (!xs.some((r) => r.id === SEL)) SEL = xs[Math.min(Math.max(0, PAG) * TAM, xs.length - 1)].id;
    if (PAG < 0) PAG = Math.floor(xs.findIndex((r) => r.id === SEL) / TAM);
    const { filas, pie } = pagina(xs, PAG, TAM);
    return `<div class="body"><div class="izq"><section class="table au-lista" aria-label="Lo que pasó">${filas.map((r, i) => `${i && filas[i - 1].f === r.f ? '' : `<h2 class="au-dia">${diaDe(r.f)}</h2>`}${fila(r)}`).join('')}${pie ? `<div class="foot"><span>${PAG * TAM + 1} a ${Math.min(xs.length, (PAG + 1) * TAM)} de ${xs.length}</span>${pie}</div>` : ''}</section></div><aside class="side au-ficha" aria-label="Qué pasó">${ficha(REG[SEL])}</aside></div>`;
  }
  const arriba = () => ROTO ? `<div class="au-roto" role="alert">${linea(ICONOS.garantias)}<p><b>Alguien cambió un registro del 8 de junio</b>Avisa hoy mismo a gerencia. La copia guardada sigue completa.</p><button class="btn btn--papel" type="button" data-roto>Ver ese día</button></div>` : HECHO ? `<p class="hecho" role="status">${linea(ICONOS.listo)}<span>${HECHO}</span></p>` : '';
  const sigue = () => QUIEN || COSA ? `<button class="au-solo" type="button" data-soltar aria-label="Quitar, ${QUIEN ? persona(QUIEN) : esc(COSA)}">${QUIEN ? `Solo ${persona(QUIEN)}` : DE_COSA(COSA)}${linea(ICONOS.cerrar)}</button>` : `<nav class="segmentos" aria-label="Qué ver"><button type="button" data-a=""${A ? '' : ' aria-current="true"'}>Todo</button>${Object.entries(AREAS).map(([k, [n]]) => `<button type="button" data-a="${k}"${k === A ? ' aria-current="true"' : ''}>${n}</button>`).join('')}</nav>`;
  const barra = () => `${sigue()}<label class="au-tog"><span>Solo lo que no se permitió</span><input class="tog" type="checkbox" role="switch" id="no"${NO ? ' checked' : ''}></label>`;
  const corta = (f) => fechaLarga(f).slice(0, -5);
  function pintar(enfocar) {
    if (!$('#q')) $('#main').innerHTML = `<header class="head"><h1>Auditoría</h1><label class="search">${linea(ICONOS.buscar)}<span class="sr">Buscar</span><input id="q" type="search" placeholder="Escribe persona, producto o número de boleta" autocomplete="off" value="${esc(Q)}"></label><div class="head__acts" id="acts"></div></header><div class="au-barra" id="barra"></div><div id="arriba"></div><div class="au-zona" id="zona" aria-live="polite"></div>`;
    const dias = [...Object.entries(DIAS).map(([k, [n]]) => [k, n]), ['otro', RANGO ? `${corta(RANGO[0])} a ${corta(RANGO[1])}` : 'Elegir fechas']];
    $('#acts').innerHTML = `${elige('dia', 'Qué días', RANGO ? [...dias, ['nuevo', 'Elegir otras fechas']] : dias, RANGO ? 'otro' : D)}${elige('tie', 'Tienda', [['', 'Todas las tiendas'], ...Object.entries(SUCURSALES)], T)}${PUEDE('exportar') ? '<button class="btn btn--papel" type="button" data-baja>Descargar</button>' : ''}`;
    $('#barra').innerHTML = barra(); $('#arriba').innerHTML = arriba(); $('#zona').innerHTML = cuerpo();
    if (enfocar && $(enfocar)) $(enfocar).focus();
  }
  const cambia = (f, enfocar) => { f(); PAG = SEL = -1; HECHO = ''; pintar(enfocar); };
  const todo = () => { A = T = Q = QUIEN = COSA = ''; NO = false; D = 'semana'; RANGO = null; $('#q').value = ''; };

  // ---------- Elegir fechas ----------
  const campoFecha = (id, texto, v) => `<label class="campo"><span class="campo__label">${texto}</span><input type="date" id="${id}" data-campo="${id}" min="2022-06-10" max="${AHORA}" value="${v}" aria-describedby="falta-${id}">${aviso(id)}</label>`;
  function fechas() {
    const [de, a] = rango(); let on = false;
    const mal = () => { const x = $('#desde').value, y = $('#hasta').value; return [['desde', !x ? 'Elige desde qué día.' : x > AHORA ? 'Ese día todavía no llega.' : ''], ['hasta', !y ? 'Elige hasta qué día.' : y > AHORA ? 'Ese día todavía no llega.' : x && y < x ? 'Es antes del primer día.' : '']]; };
    mostrarDialogo(caja('Elegir fechas', `<div class="au-dos">${campoFecha('desde', 'Desde', D === 'todo' && !RANGO ? '' : de)}${campoFecha('hasta', 'Hasta', a)}</div>${actos('Ver esos días')}`), () => { const x = [$('#desde').value, $('#hasta').value]; cambia(() => { RANGO = x; }, '#dia'); }, () => { on = true; return sinFaltas(mal()); });
    $('#dlg .dialog').addEventListener('input', () => { if (on) mal().forEach(([id, t]) => senalar(id, t)); });
    $('#dlg [data-cerrar]').addEventListener('click', () => pintar('#dia')); $('#desde').focus();
  }

  document.addEventListener('click', (e) => {
    const f = e.target.closest('[data-r]'), b = e.target.closest('button');
    if (f) { SEL = Number(f.dataset.r); HECHO = ''; pintar(`[data-r="${SEL}"]`); return; }
    if (!b || b.closest('#dlg')) return;
    const d = b.dataset, r = REG[SEL];
    if ('pag' in d) { PAG += Number(d.pag); SEL = -1; HECHO = ''; pintar(`[data-pag="${d.pag}"]`); }
    else if ('a' in d) cambia(() => { A = d.a; }, `[data-a="${d.a}"]`);
    // Seguir una pista deja el mismo registro elegido y busca en todos los días
    else if ('historia' in d || 'persona' in d) { A = T = Q = QUIEN = COSA = ''; NO = false; $('#q').value = ''; if ('historia' in d) COSA = r.de; else QUIEN = r.u; D = 'todo'; RANGO = null; PAG = -1; HECHO = ''; pintar('[data-soltar]'); }
    else if ('soltar' in d) { QUIEN = COSA = ''; D = r.f >= DIAS.semana[1] ? 'semana' : 'todo'; PAG = -1; HECHO = ''; pintar('[data-a=""]'); }
    else if ('todo' in d) cambia(todo, '#q');
    else if ('reintentar' in d) { ERROR = false; pintar('#q'); }
    else if ('roto' in d) cambia(() => { todo(); RANGO = ['2027-06-08', '2027-06-08']; }, '#dia');
    else if ('baja' in d) { HECHO = `Se descargó auditoria-10-06-2027.xlsx con ${plural(cuales().length, 'registro', 'registros')}. Tu descarga también quedó anotada.`; pintar('[data-baja]'); }
  });
  document.addEventListener('input', (e) => { if (e.target.id === 'q') { const antes = Q; Q = e.target.value.trim(); if (!RANGO && !QUIEN && !COSA && !antes !== !Q) D = Q ? 'todo' : 'semana'; PAG = SEL = -1; HECHO = ''; pintar(); } });
  document.addEventListener('change', (e) => { const t = e.target;
    if (t.id === 'no') cambia(() => { NO = t.checked; }, '#no'); else if (t.id === 'tie') cambia(() => { T = t.value; }, '#tie');
    else if (t.id === 'dia') { if (t.value === 'nuevo' || (t.value === 'otro' && !RANGO)) fechas(); else if (t.value !== 'otro') cambia(() => { D = t.value; RANGO = null; }, '#dia'); } });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#dlg').hidden) { $('#dlg').hidden = true; pintar('#dia'); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-r]')) { e.preventDefault(); e.target.click(); }
  });

  pintar();
  if (cfg.dlg) fechas();
  if (cfg.pon) { $('#desde').value = cfg.pon[0]; $('#hasta').value = cfg.pon[1]; }
  if (cfg.tocar) $('#dlg [data-ok]').click();
  if (cfg.baja) $('[data-baja]').click();
}
