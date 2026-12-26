// Auditoría (RF-SEC-10, RNF-10). Hoy = jueves 10/06/2027, 16:40. Usa admin.js, base.js y taller.js.
{
  const AREAS = { ventas: ['Ventas y caja', 'cajas'], productos: ['Productos y stock', 'inventario'], usuarios: ['Usuarios y permisos', 'perfiles'], sueldos: ['Sueldos y compras', 'finanzas'], marketing: ['Marketing', 'campanas'] };
  // Qué hizo: grupo, nombre y cómo se reconoce
  const HIZO = { ventas: [['Descuentos', /descuento/], ['Anulaciones y devoluciones', /Anuló|Devolvió/], ['Cierres de caja', /Cerró/], ['Cambios de vendedor', /quién vendió/]], productos: [['Precios', /un precio/], ['Stock', /stock|ajuste/], ['Productos nuevos', /Creó un producto/]], usuarios: [['Perfiles y límites', /perfil|límite/], ['PIN y contraseñas', /PIN|contraseña/], ['Altas y bajas', /baja/], ['Equipos', /equipo|celular/], ['Descargas de auditoría', /auditoría/]], sueldos: [['Sueldos', /sueldo/], ['Compras', /compra/]], marketing: [['Campañas', /campaña|inversión/], ['Contactos', /contactos/]] };
  const ACCION = Object.fromEntries(Object.entries(HIZO).flatMap(([a, xs]) => xs.map(([n, re]) => [n, [a, re]])));
  const CARGO = { eparedes: 'Administradora', bluna: 'Administradora', rbenavides: 'Gerente', scampos: 'Contadora', cmendoza: 'Marketing', atorres: 'Supervisora', jramos: 'Comprador', phuaman: 'Almacenero', hsalas: 'Jefe de tienda', pleon: 'Jefa de tienda', lvargas: 'Cajera', dramos: 'Vendedor', mhuaman: 'Vendedor', ktorres: 'Técnico', nsalcedo: 'Auditora', omedina: 'Auditor' };
  const AUDITORES = { nsalcedo: 'Nuria Salcedo', omedina: 'Óscar Medina' };
  // Caras de quienes no atienden la caja; en el sistema va la foto del colaborador
  Object.assign(CARAS, { 'Elena Paredes': ['#D9A57E', 'media', '#5A3A26', 'cobalto-suave'], 'Beatriz Luna': ['#C98F66', 'largo', '#2A1D17', 'placa-verde-suave', true], 'Silvia Campos': ['#E0B08A', 'mono', '#6B4A33', 'etiqueta-suave', true], 'Carla Mendoza': ['#B57C55', 'rulos', '#3A241A', 'falla-suave'], 'Ana Torres': ['#D39B72', 'largo', '#1F1613', 'cobalto-suave'], 'Jorge Ramos': ['#C0875E', 'corto', '#3A2A20', 'placa-verde-suave', true], 'Pedro Huamán': ['#A87049', 'corto', '#1F1613', 'etiqueta-suave'], 'Hugo Salas': ['#D9A57E', 'corto', '#6E6A66', 'grafito-suave'], 'Nuria Salcedo': ['#DFAC86', 'media', '#1F1613', 'placa-verde-suave'], 'Óscar Medina': ['#B98058', 'corto', '#2A1D17', 'cobalto-suave', true] });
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
    ['2027-06-02', '09:15', 'nsalcedo', 'usuarios', '', 'Descargó la auditoría', 'Mayo, PDF, 312 registros', OFI, {}],
    ['2027-06-01', '08:40', 'eparedes', 'productos', '', 'Cambió un precio', 'Galaxy A55 128 GB', OFI, { v: ['Precio', 'S/ 1 549.00', 'S/ 1 499.00'], m: 'Llegó más barato' }],
    ['2027-05-28', '16:20', 'omedina', 'usuarios', '', 'Descargó la auditoría', 'Caja de Centro, Excel, 41 registros', OFI, {}],
    ['2027-05-12', '11:32', 'jramos', 'productos', 'MIR', 'Creó un producto', 'Galaxy A55 128 GB', TDA, { v: ['Precio', 'Sin precio', 'S/ 1 549.00'] }],
    ['2027-05-03', '10:05', 'nsalcedo', 'usuarios', '', 'Descargó la auditoría', 'Abril, PDF, 287 registros', OFI, {}],
  ].map(([f, h, u, a, t, que, de, eq, mas], i) => ({ id: i, f, h, u, a, t, que, de, eq, ...mas }));
  const V = (que) => REG.findIndex((r) => r.que === que);
  const VISTAS = {
    'inicio': { titulo: 'Últimos 7 días' },
    'segunda-pagina': { pag: 1, titulo: 'Segunda página' },
    'hoy': { dia: 'hoy', titulo: 'Solo hoy' },
    'menu-dias': { menu: 'dia', titulo: 'Elegir los días' },
    'menu-persona': { menu: 'quien', titulo: 'Elegir una persona' },
    'menu-que-hizo': { menu: 'hizo', titulo: 'Elegir qué hizo' },
    'menu-tienda': { menu: 'tie', titulo: 'Elegir una tienda' },
    'menu-equipo': { menu: 'eq', titulo: 'Elegir un equipo' },
    'descuentos': { hizo: 'Descuentos', titulo: 'Solo descuentos' },
    'ventas': { hizo: 'ventas', titulo: 'Todo Ventas y caja' },
    'una-tienda': { t: 'MIR', titulo: 'Solo Miraflores' },
    'un-equipo': { eq: 'Tablet de la caja 2, Centro', titulo: 'Solo la caja 2 de Centro' },
    'varios-filtros': { t: 'CEN', hizo: 'ventas', quien: 'pleon', dia: 'semana', titulo: 'Varios filtros a la vez' },
    'no-se-permitio': { no: true, titulo: 'Lo que no se permitió' },
    'no-se-permitio-nada': { no: true, hizo: 'marketing', titulo: 'No se rechazó nada' },
    'buscar': { q: 'B001', titulo: 'Buscar una boleta' },
    'buscar-nada': { q: 'B001-99999', titulo: 'Buscar, no aparece' },
    'descuento': { sel: V('Dio un descuento de 12 %'), titulo: 'Con autorización' },
    'caja': { sel: V('Cerró la caja con S/ 20.00 menos'), titulo: 'Caja que no cuadró' },
    'sueldo': { hizo: 'sueldos', sel: V('Cambió un sueldo'), titulo: 'Sueldo, sin el monto' },
    'solo-miro': { hizo: 'sueldos', sel: V('Vio los sueldos de mayo'), titulo: 'Alguien miró sueldos' },
    'sin-internet': { hizo: 'ventas', sel: V('Dio un descuento de 8 %'), titulo: 'Se hizo sin internet' },
    'el-sistema': { hizo: 'marketing', sel: V('Terminó una campaña'), titulo: 'Lo hizo el sistema' },
    'una-persona': { quien: 'eparedes', titulo: 'Todo lo de una persona' },
    'historia': { cosa: 'Galaxy A55 128 GB', dia: 'todo', titulo: 'Historia de un producto' },
    'fechas': { dlg: true, titulo: 'Elegir fechas' },
    'fechas-falta': { dlg: true, pon: ['', ''], tocar: true, titulo: 'Fechas, falta elegir' },
    'fechas-mal': { dlg: true, pon: ['2027-06-08', '2027-06-02'], tocar: true, titulo: 'Fechas al revés' },
    'fechas-elegidas': { dlg: true, pon: ['2027-06-01', '2027-06-05'], tocar: true, titulo: 'Fechas elegidas' },
    'sin-registros': { dlg: true, pon: ['2027-06-06', '2027-06-06'], tocar: true, titulo: 'Un día sin nada' },
    'descargar': { baja: true, titulo: 'Descargar' },
    'descargar-filtrado': { baja: true, t: 'CEN', hizo: 'ventas', titulo: 'Descargar con filtros' },
    'descargar-nada': { baja: true, no: true, hizo: 'marketing', tocar: true, titulo: 'Nada para descargar' },
    'descargado': { baja: true, hizo: 'ventas', tocar: true, titulo: 'Descargado' },
    'no-cuadra': { roto: true, titulo: 'Un registro fue cambiado' },
    'registro-cambiado': { roto: true, sel: V('Cambió la inversión'), titulo: 'El registro cambiado' },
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
  let F = { quien: cfg.quien ?? null, hizo: cfg.hizo || null, tie: cfg.t || null, eq: cfg.eq || null };
  let D = cfg.dia || (cfg.q || (cfg.quien && !cfg.hizo) ? 'todo' : 'semana'), RANGO = null, NO = !!cfg.no, Q = cfg.q || '', COSA = cfg.cosa || '', SEL = cfg.sel ?? -1, PAG = cfg.pag ?? -1, MENU = cfg.menu || '', HECHO = '', ROTO = !!cfg.roto, ERROR = !!cfg.error;
  const MAL = { id: V('Cambió la inversión'), dice: 'S/ 900.00' };      // el registro que ya no coincide con la copia guardada

  // ---------- Textos ----------
  const persona = (u) => !u ? 'El sistema' : AUDITORES[u] || USUARIOS.find((x) => x.u === u).n, cargo = (u) => u ? CARGO[u] : 'Automático', nombre = (u) => persona(u).split(' ')[0];
  const SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const diaDe = (f) => { const [, m, d] = f.split('-').map(Number), n = dia(AHORA) - dia(f), s = SEMANA[new Date(dia(f) * 864e5).getUTCDay()]; return n === 0 ? `Hoy, ${s} ${d}` : n === 1 ? `Ayer, ${s} ${d}` : `${s[0].toUpperCase()}${s.slice(1)} ${d} ${n > 6 ? `de ${['mayo', 'junio'][m - 5]}` : ''}`.trim(); };
  const nbsp = (t) => esc(t).replace(/S\/ /g, 'S/\u00a0').replace(/(\d) (?=\d{3}|%)/g, '$1\u00a0');
  const rango = () => RANGO || DIAS[D].slice(1), corta = (f) => fechaLarga(f).slice(0, -5);
  const equipo = (r) => r.eq && r.t && r.eq !== OFI && r.eq !== 'Celular sin registrar' ? `${r.eq}, ${SUCURSALES[r.t]}` : r.eq;
  const sello = (a, clase = '') => `<span class="ico au-ico au-ico--${a} ${clase}">${linea(ICONOS[AREAS[a][1]])}</span>`;
  const cara = (u) => CARAS[persona(u)] ? `<span class="cara">${retrato(persona(u))}</span>` : `<span class="cara cara--sin">${linea(ICONOS[u ? 'persona' : 'configuracion'])}</span>`;

  // ---------- Qué se ve ----------
  const PASA = { quien: (r, v) => r.u === v, hizo: (r, v) => AREAS[v] ? r.a === v : r.a === ACCION[v][0] && ACCION[v][1].test(r.que), tie: (r, v) => r.t === v, eq: (r, v) => equipo(r) === v };
  // sin = el filtro que no cuenta: así cada menú dice cuántos hay de cada uno con los demás puestos
  const cuales = (sin = '', [de, a] = rango()) => { const q = limpio(Q);
    return REG.filter((r) => r.f >= de && r.f <= a && Object.entries(F).every(([k, v]) => v === null || k === sin || PASA[k](r, v)) && (!NO || r.no) && (!COSA || r.de === COSA) && (!q || limpio(`${persona(r.u)} ${r.que} ${r.de}`).includes(q))).sort((x, y) => `${y.f}${y.h}`.localeCompare(`${x.f}${x.h}`)); };
  const fila = (r) => `<div class="table__row fila${r.id === SEL ? ' table__row--sel' : ''}" data-r="${r.id}" role="button" tabindex="0" aria-pressed="${r.id === SEL}">${sello(r.a)}<div><div class="cell-main">${nbsp(r.que)}</div><div class="cell-sub">${COSA && r.v ? nbsp(`${r.v[1]} a ${r.v[2]}`) : esc(r.de)}</div></div>
      ${ROTO && r.id === MAL.id ? '<span class="au-no">Fue cambiado</span>' : r.no ? '<span class="au-no">No se permitió</span>' : '<span></span>'}<div><div class="cell">${persona(r.u)}</div><div class="cell-sub">${r.t ? SUCURSALES[r.t] : cargo(r.u)}</div></div><time class="cell">${r.h}</time></div>`;

  // La ficha: qué cambió, por qué, quién y desde dónde
  function ficha(r) {
    const cosa = REG.filter((x) => x.de === r.de).length > 1, suyos = REG.filter((x) => x.u === r.u).length > 1;
    const cambio = r.no ? `<div class="au-nega" role="note">${linea(ICONOS.candado)}<p><b>No se permitió</b>${r.no}</p></div>`
      : r.oculto ? `<div class="au-oculto">${linea(ICONOS.candado)}<p>El monto solo lo ve quien tiene permiso en Personal.</p></div>`
        : r.v ? `<div class="au-cambio"><h3>${nbsp(r.v[0])}</h3><p><span>${r.v[3] || 'Antes'}</span>${nbsp(r.v[1])}</p><p class="au-ahora"><span>${r.v[4] || 'Ahora'}</span><b>${nbsp(r.v[2])}</b></p>${ROTO && r.id === MAL.id ? `<p class="au-mal"><span>Hoy dice</span><b>${nbsp(MAL.dice)}</b></p>` : ''}</div>` : '';
    return `<div class="au-titulo">${sello(r.a, 'au-ico--g')}<div><h2>${nbsp(r.que)}</h2><small>${esc(r.de)}</small></div></div>${cambio}${r.m ? `<p class="au-motivo"><span>Motivo</span>${esc(r.m)}</p>` : ''}
      <dl class="datos">${dato('persona', 'Quién', persona(r.u), cargo(r.u))}${r.aut ? dato('perfiles', 'Autorizó', persona(r.aut), 'Con su PIN') : ''}${dato('hora', 'Cuándo', `${fechaLarga(r.f).slice(0, -5)}, ${r.h}`, r.tarde ? `Sin internet, llegó a las ${r.tarde}` : '')}${r.eq ? dato('dispositivos', 'Desde', r.eq, r.t && r.eq !== OFI ? SUCURSALES[r.t] : '') : ''}</dl>
      <div class="side__acts au-sigue">${cosa && COSA !== r.de ? '<button class="btn btn--ver" type="button" data-historia>Ver toda su historia</button>' : ''}${r.u && suyos && F.quien !== r.u ? `<button class="btn btn--sec" type="button" data-persona>Todo lo que hizo ${nombre(r.u)}</button>` : ''}</div>`;
  }
  function cuerpo() {
    if (ERROR) return `<section class="panel">${vacio('sinRed', 'No pudimos cargar los registros', 'Revisa la conexión y vuelve a intentar.', '<button class="btn btn--pri" type="button" data-reintentar>Volver a intentar</button>')}</section>`;
    const xs = cuales(), n = xs.length;
    if (!xs.length) return `<section class="panel">${NO && !Q ? vacio('listo', 'No se rechazó nada', 'Aquí sale lo que alguien quiso hacer y no pudo.', '<button class="btn btn--pri" type="button" data-todo>Ver todo</button>') : vacio('buscar', Q ? `No hay nada con «${esc(Q)}»` : 'No pasó nada en esos días', Q ? 'Revisa cómo está escrito o quita los filtros.' : 'Prueba con otras fechas u otra tienda.', '<button class="btn btn--pri" type="button" data-todo>Ver todo</button>')}</section>`;
    // Cada página se llena según el alto: una fila mide 62 y el título de un día, 42; un aviso arriba quita sitio
    const cabe = ROTO ? 528 : HECHO ? 548 : 630, hojas = [[]];
    let usa = 0;
    xs.forEach((r) => { const h = hojas.at(-1), alto = 62 + (h.length && h.at(-1).f === r.f ? 0 : 42); if (h.length && usa + alto > cabe) { hojas.push([r]); usa = 104; } else { h.push(r); usa += alto; } });
    if (PAG < 0) PAG = Math.max(0, hojas.findIndex((h) => h.some((r) => r.id === SEL)));
    PAG = Math.min(PAG, hojas.length - 1);
    const filas = hojas[PAG], va = xs.indexOf(filas[0]) + 1;
    if (!filas.some((r) => r.id === SEL)) SEL = filas[0].id;
    const pie = hojas.length > 1 ? `<span class="pag">${bola('atras', 'Página anterior', `data-pag="-1"${PAG ? '' : ' disabled'}`)}${bola('atras', 'Página siguiente', `data-pag="1"${PAG < hojas.length - 1 ? '' : ' disabled'}`, 'bola--sig')}</span>` : '';
    return `<div class="body"><div class="izq"><section class="table au-lista" aria-label="Lo que pasó">${filas.map((r, i) => `${i && filas[i - 1].f === r.f ? '' : `<h2 class="au-dia">${diaDe(r.f)}</h2>`}${fila(r)}`).join('')}<div class="foot"><span>${pie ? `${va} a ${va + filas.length - 1} de ${n}` : plural(n, 'registro', 'registros')}</span>${ROTO ? '' : `<span class="au-bien">${linea(ICONOS.listo)}Nada fue cambiado. Revisado hoy a las 02:00</span>`}${pie}</div></section></div><aside class="side au-ficha" aria-label="Qué pasó">${ficha(REG[SEL])}</aside></div>`;
  }
  const arriba = () => { const m = REG[MAL.id];
    return ROTO ? `<div class="au-roto" role="alert">${linea(ICONOS.garantias)}<p><b>Alguien cambió un registro</b>${m.v[0]}, ${esc(m.de).replace('C', 'c')}. Avisa a gerencia.</p><dl><div><dt>Decía</dt><dd>${nbsp(m.v[2])}</dd></div><div><dt>Ahora dice</dt><dd>${nbsp(MAL.dice)}</dd></div></dl>${SEL === MAL.id ? '' : '<button class="btn btn--papel" type="button" data-roto>Ver el registro</button>'}</div>` : HECHO ? `<p class="hecho" role="status">${linea(ICONOS.listo)}<span>${HECHO}</span></p>` : ''; };

  // ---------- Filtros: un menú por pregunta, con cuántos hay de cada uno ----------
  const cuenta = (k, xs, de) => xs.reduce((o, r) => { const v = de(r); if (v !== '' || k === 'quien') o.set(v, (o.get(v) || 0) + 1); return o; }, new Map());
  const op = (k, v, html, n, on = F[k] === v, clase = '') => `<button class="au-op ${clase}" type="button" data-k="${k}" data-v="${esc(v)}" aria-pressed="${on}">${html}<b>${n}<span class="sr"> ${n === 1 ? 'registro' : 'registros'}</span></b></button>`;
  const lista = (k, de, html) => { const m = cuenta(k, cuales(k), de); if (F[k] !== null && !m.has(F[k])) m.set(F[k], 0); return [...m].sort((x, y) => y[1] - x[1]).map(([v, n]) => op(k, v, html(v), n)).join(''); };
  const MENUS = {
    dia: ['Días', 'fecha', () => RANGO ? `${corta(RANGO[0])} a ${corta(RANGO[1])}` : DIAS[D][0], () => `${Object.entries(DIAS).map(([v, [n, de, a]]) => op('dia', v, `<span>${n}</span>`, cuales('', [de, a]).length, !RANGO && D === v)).join('')}<button class="au-op au-op--otro" type="button" data-k="dia" data-v="otro">${linea(ICONOS.fecha)}<span>Elegir fechas</span></button>`],
    quien: ['Persona', 'persona', () => persona(F.quien), () => lista('quien', (r) => r.u, (u) => `${cara(u)}<span>${persona(u)}<small>${cargo(u)}</small></span>`)],
    hizo: ['Qué hizo', 'auditoria', () => AREAS[F.hizo] ? AREAS[F.hizo][0] : F.hizo, () => { const xs = cuales('hizo');
      return Object.entries(AREAS).map(([a, [n]]) => { const de = xs.filter((r) => r.a === a); return de.length || F.hizo === a ? `<div class="au-area">${op('hizo', a, `${sello(a)}<span>${n}</span>`, de.length, F.hizo === a, 'au-op--area')}${HIZO[a].map(([h, re]) => [h, de.filter((r) => re.test(r.que)).length]).filter(([h, c]) => c || F.hizo === h).map(([h, c]) => op('hizo', h, `<span>${h}</span>`, c)).join('')}</div>` : ''; }).join(''); }],
    tie: ['Tienda', 'tienda', () => SUCURSALES[F.tie], () => lista('tie', (r) => r.t, (t) => `<span>${SUCURSALES[t]}</span>`)],
    eq: ['Equipo', 'dispositivos', () => F.eq.replace('Tablet de la c', 'C'), () => lista('eq', equipo, (e) => { const [n, t] = e.split(', '); return `${linea(ICONOS[/Tablet/.test(n) ? 'cajas' : /Lector/.test(n) ? 'escanear' : 'dispositivos'])}<span>${n}${t ? `<small>${t}</small>` : ''}</span>`; })],
  };
  const filtro = (k) => { const [n, i, dice, dentro] = MENUS[k], on = k !== 'dia' && F[k] !== null, abre = MENU === k, x = abre ? dentro() : '';
    return `<div class="au-f au-f--${k}${on ? ' au-f--on' : ''}"><button class="au-f__abre" type="button" data-menu="${k}" aria-expanded="${abre}" title="${on || k === 'dia' ? esc(dice()) : n}">${linea(ICONOS[i])}<span>${on ? `<span class="sr">${n}: </span>` : ''}${on || k === 'dia' ? esc(dice()) : n}</span></button>${on ? `<button class="au-f__quita" type="button" data-quita="${k}" aria-label="Quitar ${esc(dice())}">${linea(ICONOS.cerrar)}</button>` : ''}${abre ? `<div class="au-menu" role="group" aria-label="${n}">${x || '<p>No hay nada para elegir con los otros filtros.</p>'}</div>` : ''}</div>`; };
  const barra = () => { const n = (() => { const antes = NO; NO = true; const x = cuales().length; NO = antes; return x; })();
    return `${COSA ? `<button class="au-solo" type="button" data-soltar aria-label="Quitar ${esc(COSA)}">Historia de ${esc(COSA)}${linea(ICONOS.cerrar)}</button>` : `<div class="au-filtros" role="group" aria-label="Filtros">${['quien', 'hizo', 'tie', 'eq'].map(filtro).join('')}</div>`}<label class="au-tog"><span>No se permitió</span><b>${n}</b><input class="tog" type="checkbox" role="switch" id="no" aria-label="Ver solo lo que no se permitió, ${n}"${NO ? ' checked' : ''}></label>`; };
  function pintar(enfocar) {
    if (!$('#q')) $('#main').innerHTML = `<header class="head"><h1>Auditoría</h1><label class="search">${linea(ICONOS.buscar)}<span class="sr">Buscar</span><input id="q" type="search" placeholder="Escribe persona, producto o número de boleta" autocomplete="off" value="${esc(Q)}"></label><div class="head__acts" id="acts"></div></header><div class="au-barra" id="barra"></div><div id="arriba"></div><div class="au-zona" id="zona" aria-live="polite"></div>`;
    const zona = cuerpo();                                      // primero la lista: decide cuál queda elegido
    $('#acts').innerHTML = `${filtro('dia')}${PUEDE('exportar') && !ERROR ? '<button class="btn btn--papel" type="button" data-baja>Descargar</button>' : ''}`;
    $('#barra').innerHTML = barra(); $('#arriba').innerHTML = arriba(); $('#zona').innerHTML = zona;
    if (enfocar && $(enfocar)) $(enfocar).focus();
  }
  const cambia = (f, enfocar) => { f(); PAG = SEL = -1; MENU = HECHO = ''; pintar(enfocar); };
  const limpia = () => { F = { quien: null, hizo: null, tie: null, eq: null }; Q = COSA = ''; NO = false; $('#q').value = ''; };
  const todo = () => { limpia(); D = 'semana'; RANGO = null; };

  // ---------- Elegir fechas ----------
  const campoFecha = (id, texto, v) => `<label class="campo"><span class="campo__label">${texto}</span><input type="date" id="${id}" data-campo="${id}" min="2022-06-10" max="${AHORA}" value="${v}" aria-describedby="falta-${id}">${aviso(id)}</label>`;
  function fechas() {
    const [de, a] = rango(); let on = false;
    const mal = () => { const x = $('#desde').value, y = $('#hasta').value; return [['desde', !x ? 'Elige desde qué día.' : x > AHORA ? 'Ese día todavía no llega.' : ''], ['hasta', !y ? 'Elige hasta qué día.' : y > AHORA ? 'Ese día todavía no llega.' : x && y < x ? 'Es antes del primer día.' : '']]; };
    mostrarDialogo(caja('Elegir fechas', `<div class="au-dos">${campoFecha('desde', 'Desde', D === 'todo' && !RANGO ? '' : de)}${campoFecha('hasta', 'Hasta', a)}</div>${actos('Ver esos días')}`), () => { const x = [$('#desde').value, $('#hasta').value]; cambia(() => { RANGO = x; }, '[data-menu="dia"]'); }, () => { on = true; return sinFaltas(mal()); });
    $('#dlg .dialog').addEventListener('input', () => { if (on) mal().forEach(([id, t]) => senalar(id, t)); });
    $('#dlg [data-cerrar]').addEventListener('click', () => pintar('[data-menu="dia"]')); $('#desde').focus();
  }

  // ---------- Descargar lo que se está viendo ----------
  const FORMATOS = { Excel: ['<rect x="7" y="9" width="34" height="30" rx="4"/><path d="M7 19H41M7 29H41M19 9V39"/>', 'Para ordenar y sumar', 'xlsx'], PDF: ['<path d="M11 5H29L38 14V43H11ZM29 5V14H38"/><path d="M18 24H31M18 33H31"/>', 'Para imprimir o enviar', 'pdf'] };
  function descargar() {
    const n = cuales().length, dias = MENUS.dia[2](), con = [COSA ? `Historia de ${COSA}` : '', ...['quien', 'hizo', 'tie', 'eq'].map((k) => F[k] !== null ? MENUS[k][2]() : ''), !F.tie && !COSA ? 'todas las tiendas' : '', NO ? 'no se permitió' : '', Q ? `«${Q}»` : ''].filter(Boolean);
    const antes = REG.filter((r) => r.que === 'Descargó la auditoría').sort((x, y) => `${y.f}${y.h}`.localeCompare(`${x.f}${x.h}`)).slice(0, 3);
    mostrarDialogo(caja('Descargar', `<div class="au-lleva"><b>${n}</b><p>${n === 1 ? 'registro' : 'registros'}<small>${esc([dias, ...con].join(', '))}</small></p></div>${aviso('bajar')}
      <fieldset class="au-formatos" data-campo="bajar" aria-describedby="falta-bajar"><legend class="sr">Archivo</legend>${Object.entries(FORMATOS).map(([k, [i, t]], j) => `<label><input type="radio" name="formato" value="${k}"${j ? '' : ' checked'}>${linea(i)}<span>${k}<small>${t}</small></span></label>`).join('')}</fieldset>
      <h3>Últimas descargas</h3><ul class="au-antes">${antes.map((r) => `<li>${cara(r.u)}<span>${persona(r.u)}<small>${esc(r.de)}</small></span><time>${corta(r.f)}, ${r.h}</time></li>`).join('')}</ul>${actos('Descargar')}`, 'au-baja'), () => { const k = $('[name="formato"]:checked').value;
      REG.push({ id: REG.length, f: AHORA, h: '16:40', u: YO.u, a: 'usuarios', t: '', que: 'Descargó la auditoría', de: `${[dias, ...con].join(', ')}, ${k}, ${plural(n, 'registro', 'registros')}`, eq: OFI });
      HECHO = `Se descargó auditoria-10-06-2027.${FORMATOS[k][2]} con ${plural(n, 'registro', 'registros')}. Quedó anotado a tu nombre.`; PAG = -1; pintar('[data-baja]'); }, () => sinFaltas([['bajar', n ? '' : 'No hay registros. Elige otros días o quita un filtro.']]));
    $('#dlg [data-cerrar]').addEventListener('click', () => $('[data-baja]').focus()); $('[name="formato"]').focus();
  }

  document.addEventListener('click', (e) => {
    const f = e.target.closest('[data-r]'), b = e.target.closest('button');
    if (e.target.closest('#dlg')) return;
    if (MENU && !e.target.closest('.au-menu, [data-menu]')) { MENU = ''; if (!f && !b) { pintar(); return; } }
    if (f) { SEL = Number(f.dataset.r); HECHO = ''; pintar(`[data-r="${SEL}"]`); return; }
    if (!b) return;
    const d = b.dataset, r = REG[SEL];
    if ('menu' in d) { MENU = MENU === d.menu ? '' : d.menu; pintar(MENU ? '.au-menu [aria-pressed="true"], .au-menu button' : `[data-menu="${d.menu}"]`); }
    else if ('k' in d) { if (d.v === 'otro' && d.k === 'dia') { MENU = ''; pintar(); fechas(); } else cambia(() => { if (d.k === 'dia') { D = d.v; RANGO = null; } else F[d.k] = d.v; }, `[data-menu="${d.k}"]`); }
    else if ('quita' in d) cambia(() => { F[d.quita] = null; }, `[data-menu="${d.quita}"]`);
    else if ('pag' in d) { PAG += Number(d.pag); SEL = -1; HECHO = ''; pintar(`[data-pag="${d.pag}"]`); }
    // Seguir una pista deja el mismo registro elegido y busca en todos los días
    else if ('historia' in d || 'persona' in d) { limpia(); if ('historia' in d) COSA = r.de; else F.quien = r.u; D = 'todo'; RANGO = null; PAG = -1; HECHO = ''; pintar('historia' in d ? '[data-soltar]' : '[data-menu="quien"]'); }
    else if ('soltar' in d) { COSA = ''; D = r.f >= DIAS.semana[1] ? 'semana' : 'todo'; PAG = -1; HECHO = ''; pintar('[data-menu="quien"]'); }
    else if ('todo' in d) cambia(todo, '#q');
    else if ('reintentar' in d) { ERROR = false; pintar('#q'); }
    else if ('roto' in d) { todo(); SEL = MAL.id; PAG = -1; MENU = ''; pintar(`[data-r="${SEL}"]`); }
    else if ('baja' in d) { MENU = ''; pintar(); descargar(); }
  });
  document.addEventListener('input', (e) => { if (e.target.id !== 'q') return; const antes = Q; Q = e.target.value.trim(); if (!RANGO && !COSA && !antes !== !Q) D = Q ? 'todo' : 'semana'; PAG = SEL = -1; MENU = HECHO = ''; pintar(); });   // al empezar a escribir busca en todos los días
  document.addEventListener('change', (e) => { if (e.target.id === 'no') { const v = e.target.checked; cambia(() => { NO = v; }, '#no'); } });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#dlg').hidden) $('#dlg [data-cerrar]').click();
    else if (e.key === 'Escape' && MENU) { const k = MENU; MENU = ''; pintar(`[data-menu="${k}"]`); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-r]')) { e.preventDefault(); e.target.click(); }
  });

  pintar();
  if (cfg.dlg) fechas();
  if (cfg.baja) descargar();
  if (cfg.pon) { $('#desde').value = cfg.pon[0]; $('#hasta').value = cfg.pon[1]; }
  if (cfg.tocar) $('#dlg [data-ok]').click();
}
