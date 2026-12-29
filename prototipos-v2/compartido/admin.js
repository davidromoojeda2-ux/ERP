// Datos y utilidades compartidas por las pantallas de acceso y administración (CU-08, CU-09, CU-19).
// Hoy = 22/02/2027 10:20, America/Lima. Los permisos siguen docs/02 §3.2 (perfiles iniciales).
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const lista = (xs) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`;

const SUCURSALES = { CEN: 'Centro', MIR: 'Miraflores', SIS: 'San Isidro' };
const ACCIONES = { ver: 'Ver', crear: 'Crear', editar: 'Editar', eliminar: 'Eliminar', anular: 'Anular', aprobar: 'Aprobar', exportar: 'Exportar', imprimir: 'Imprimir' };

// a = acciones estándar que el módulo declara; p = acciones propias; mfa = 'todo' o la lista de acciones sensibles (RF-SEC-18)
const MODULOS = [
  { id: 'catalogo', n: 'Catálogo', a: 'ver crear editar eliminar exportar', p: { precios: 'Cambiar precios', costos: 'Ver costo y ganancia', garantias: 'Cambiar garantías' } },
  { id: 'inventario', n: 'Inventario', a: 'ver crear editar aprobar exportar imprimir', p: { transferir: 'Transferir entre almacenes', contar: 'Hacer conteos', minimo: 'Fijar el stock mínimo', avisos: 'Recibir avisos de stock bajo' } },
  { id: 'compras', n: 'Compras', a: 'ver crear editar anular aprobar exportar imprimir', p: { recibir: 'Recibir mercadería' } },
  { id: 'ventas', n: 'Ventas', a: 'ver crear anular exportar imprimir', p: { descuento: 'Dar descuentos', autorizar: 'Autorizar descuentos', atribucion: 'Figurar como vendedor', vendedor: 'Cambiar el vendedor de una venta', separar: 'Confirmar separaciones', desbloquear: 'Desbloquear el PIN de otros', conflictos: 'Revisar ventas sin internet', comisiones: 'Ver comisiones de la sucursal' } },
  { id: 'cajas', n: 'Cajas', a: 'ver exportar imprimir', p: { abrir: 'Abrir caja', cerrar: 'Cerrar caja' } },
  { id: 'clientes', n: 'Clientes', a: 'ver crear editar eliminar exportar', p: {} },
  { id: 'garantias', n: 'Garantías', a: 'ver imprimir', p: { reclamo: 'Registrar reclamo', rma: 'Devolver al proveedor' } },
  { id: 'servicio', n: 'Servicio técnico', a: 'ver crear editar anular imprimir', p: {} },
  { id: 'marketing', n: 'Marketing', a: 'ver crear editar eliminar exportar', mfa: ['exportar', 'bot', 'remarketing', 'audiencias'], p: { atender: 'Atender leads', repartir: 'Repartir leads', tiempos: 'Cambiar minutos de respuesta', bot: 'Configurar el bot', remarketing: 'Enviar remarketing', audiencias: 'Enviar listas a Meta y TikTok' } },
  { id: 'reportes', n: 'Reportes', a: 'ver exportar imprimir', p: { proyecciones: 'Ver proyecciones' } },
  { id: 'finanzas', n: 'Finanzas', a: 'ver crear editar anular aprobar exportar imprimir', mfa: 'todo', p: {} },
  { id: 'personal', n: 'Personal y remuneraciones', a: 'ver crear editar aprobar exportar imprimir', mfa: 'todo', p: { preparar: 'Preparar la liquidación' } },
  { id: 'auditoria', n: 'Auditoría', a: 'ver exportar', mfa: 'todo', p: {} },
  { id: 'usuarios', n: 'Usuarios', grupo: 'Administración', a: 'ver crear editar', mfa: 'todo', p: { baja: 'Dar de baja', sesiones: 'Cerrar sesiones' } },
  { id: 'perfiles', n: 'Perfiles y permisos', grupo: 'Administración', a: 'ver crear editar', mfa: 'todo', p: { desactivar: 'Desactivar perfiles', asignar: 'Asignar perfiles', designar: 'Designar a otros' } },
  { id: 'dispositivos', n: 'Dispositivos', grupo: 'Administración', a: 'ver crear aprobar', mfa: 'todo', p: { revocar: 'Quitar equipos' } },
  { id: 'configuracion', n: 'Configuración', grupo: 'Administración', a: 'ver editar', mfa: 'todo', p: {} },
].map((m) => ({ ...m, a: m.a.split(' ') }));
const MOD = Object.fromEntries(MODULOS.map((m) => [m.id, m]));
const todas = (m) => [...m.a, ...Object.keys(m.p)];
const textoAccion = (m, a) => ACCIONES[a] || m.p[a];
const sensible = (m, a) => m.mfa === 'todo' || (m.mfa || []).includes(a);

// Un perfil es un conjunto de "modulo.accion"
const permisos = (def) => new Set(Object.entries(def).flatMap(([id, t]) => (t === '*' ? todas(MOD[id]) : t.split(' ')).map((a) => `${id}.${a}`)));
const SUPERVISOR = { inventario: 'ver avisos', ventas: 'ver anular imprimir autorizar desbloquear conflictos comisiones', cajas: 'ver imprimir abrir cerrar', clientes: 'ver', garantias: 'ver', marketing: 'ver repartir' };
const PERFILES = [
  { id: 'admin', n: 'Administrador', d: 'Usuarios, perfiles, equipos, ajustes y catálogo', def: { catalogo: '*', usuarios: '*', perfiles: '*', dispositivos: '*', configuracion: '*' } },
  { id: 'gerente', n: 'Gerente', d: 'Aprueba y ve los números de la empresa', lim: [30, 20000, 20000, 50000], def: { inventario: 'ver aprobar', compras: 'ver aprobar', ventas: 'ver autorizar vendedor comisiones', reportes: '*', personal: 'ver aprobar' } },
  { id: 'supervisor', n: 'Supervisor', d: 'Abre y cierra cajas, anula y autoriza', lim: [15, 3000, 3000, 0], def: SUPERVISOR },
  { id: 'cajero', n: 'Cajero', d: 'Vende y cobra en el POS', lim: [5, 0, 0, 0], def: { ventas: 'ver crear imprimir descuento separar', clientes: 'ver crear', garantias: 'ver' } },
  { id: 'vendedor', n: 'Vendedor', d: 'Vende y atiende leads', def: { ventas: 'ver atribucion', marketing: 'ver atender' } },
  { id: 'almacenero', n: 'Almacenero', d: 'Recibe, cuenta y transfiere', def: { inventario: 'ver crear transferir contar avisos', compras: 'ver recibir' } },
  { id: 'tecnico', n: 'Técnico', d: 'Órdenes de servicio y reclamos', def: { servicio: '*', garantias: '*' } },
  { id: 'comprador', n: 'Comprador', d: 'Proveedores, compras, productos y stock mínimo', lim: [0, 0, 0, 5000], def: { catalogo: 'ver crear editar exportar', compras: 'ver crear editar aprobar', inventario: 'ver minimo avisos' } },
  { id: 'contador', n: 'Contador', d: 'Finanzas y exportación contable', def: { finanzas: '*', reportes: 'ver exportar', personal: 'ver exportar' } },
  { id: 'rrhh', n: 'Recursos humanos', d: 'Colaboradores, esquemas y liquidación', def: { personal: 'ver crear editar exportar preparar' } },
  { id: 'auditor', n: 'Auditor', d: 'Consulta la auditoría y los reportes', def: { auditoria: '*', reportes: 'ver' } },
  { id: 'marketing', n: 'Marketing', d: 'Campañas, leads y remarketing', def: { marketing: 'ver crear editar eliminar exportar repartir tiempos bot remarketing audiencias' } },
  { id: 'jefe', n: 'Jefe de tienda', d: 'Supervisor que además registra ajustes', propio: 'Elena Paredes', lim: [15, 5000, 5000, 0], def: { ...SUPERVISOR, clientes: 'ver crear editar eliminar', inventario: 'ver crear avisos', reportes: 'ver' } },
  { id: 'cajamir', n: 'Caja de apoyo Miraflores', d: 'Cierra caja al final del turno', propio: 'Ana Torres', def: { ventas: 'ver', cajas: 'ver cerrar' } },
  { id: 'practicante', n: 'Practicante de ventas', d: 'Solo consulta, campaña de verano', propio: 'Elena Paredes', inactivo: true, def: { ventas: 'ver', clientes: 'ver' } },
].map((p) => ({ lim: [0, 0, 0, 0], ...p, perms: permisos(p.def) }));
const PERFIL = Object.fromEntries(PERFILES.map((p) => [p.id, p]));
const LIMITES = [['Descuento máximo', '%'], ['Anulación hasta', 'S/'], ['Devolución hasta', 'S/'], ['Aprobar órdenes hasta', 'S/']];
const LIMITES_DE = { ventas: [0, 1, 2], compras: [3] };   // en qué módulo se fija cada límite
const monto = (v) => String(v).replace(/\B(?=(\d{3})+$)/g, ' ');
const limite = (v, u) => v === 0 ? 'No puede' : u === 'min' ? v === Infinity ? 'Sin tope' : `${monto(v)} min` : u === '%' ? `${v} %` : `S/ ${monto(v)}.00`;
const exigeMfa = (perms) => [...perms].some((k) => { const [m, a] = k.split('.'); return sensible(MOD[m], a); });

// asig = [perfil, sucursales]; '*' = todas las sucursales
const USUARIOS = [
  { u: 'eparedes', n: 'Elena Paredes', asig: [['admin', '*']], mfa: true, ult: '22/02 08:55', ses: ['Chrome en Windows, oficina central'] },
  { u: 'bluna', n: 'Beatriz Luna', asig: [['admin', '*']], mfa: true, ult: '21/02 18:20', ses: [] },
  { u: 'rbenavides', n: 'Raúl Benavides', asig: [['gerente', '*']], mfa: true, ult: '22/02 09:10', ses: ['Edge en Windows, oficina central'] },
  { u: 'scampos', n: 'Silvia Campos', asig: [['contador', '*']], mfa: false, ult: '19/02 17:32', ses: [] },
  { u: 'cmendoza', n: 'Carla Mendoza', asig: [['marketing', '*']], mfa: true, ult: '22/02 09:02', ses: ['Chrome en macOS, oficina central'] },
  { u: 'atorres', n: 'Ana Torres', asig: [['supervisor', 'MIR']], mfa: true, designada: 'MIR', ult: '22/02 09:48', ses: ['Chrome en Windows, tienda Miraflores', 'Edge en Windows, oficina central'] },
  { u: 'ltorres', n: 'Lucía Torres', asig: [['supervisor', 'MIR']], mfa: false, ult: '21/02 21:06', ses: [] },
  { u: 'jramos', n: 'Jorge Ramos', asig: [['comprador', 'MIR SIS']], mfa: false, ult: '22/02 09:31', ses: ['Chrome en Windows, depósito Miraflores', 'App en Samsung A54 de Jorge'] },
  { u: 'phuaman', n: 'Pedro Huamán', asig: [['almacenero', 'MIR']], mfa: false, ult: '22/02 08:12', ses: ['App en Zebra TC22, depósito Miraflores'] },
  { u: 'hsalas', n: 'Hugo Salas', asig: [['jefe', 'SIS']], mfa: false, ult: '22/02 09:58', ses: ['Chrome en Windows, tienda San Isidro'] },
  { u: 'pleon', n: 'Patricia León', asig: [['jefe', 'CEN']], mfa: false, ult: '22/02 08:40', ses: ['Chrome en Windows, tienda Centro'] },
  { u: 'lvargas', n: 'Lucía Vargas', asig: [['cajero', 'CEN'], ['vendedor', 'CEN']], mfa: false, ult: '21/02 14:01', ses: [] },
  { u: 'dramos', n: 'Diego Ramos', asig: [['vendedor', 'CEN']], mfa: false, ult: '22/02 09:05', ses: ['App en Motorola G84 de Diego'] },
  { u: 'aquispe', n: 'Andrea Quispe', asig: [['vendedor', 'CEN']], mfa: false, ult: '21/02 20:44', ses: [] },
  { u: 'mhuaman', n: 'Marco Huamán', asig: [['vendedor', 'CEN']], mfa: false, bloqueado: '10:12', ult: '20/02 18:20', ses: [] },
  { u: 'ktorres', n: 'Kevin Torres', asig: [['tecnico', 'CEN'], ['vendedor', 'CEN']], mfa: false, ult: '22/02 09:15', ses: ['Chrome en Windows, taller Centro'] },
];
const usuariosDe = (id) => USUARIOS.filter((x) => x.asig.some(([p]) => p === id));
const enSucursales = (s) => s === '*' ? 'todas las sucursales' : lista(s.split(' ').map((k) => SUCURSALES[k]));
const permsDe = (x) => new Set([...x.asig.flatMap(([p]) => [...PERFIL[p].perms]),
  ...(x.designada ? ['ver', 'crear', 'editar', 'asignar'].map((a) => `perfiles.${a}`) : [])]);
// Quien asigna perfiles por designación también abre Usuarios, pero no puede dar ese permiso (CU-19, FR-034)
const menuDe = (x) => { const s = permsDe(x); if (x.designada) s.add('usuarios.ver'); return s; };
// Por qué una persona designada no puede dar este perfil: solo da lo que tiene, con límites iguales o menores (RN-28)
const superaA = (x, p) => { const mios = permsDe(x), tope = LIMITES.map((_, i) => Math.max(...x.asig.map(([k]) => PERFIL[k].lim[i])));
  return [...p.perms].some((k) => !mios.has(k) || k.startsWith('perfiles.')) || p.lim.some((v, i) => v > tope[i]); };

// Nivel de un módulo dentro de un perfil
const NIVELES = { nada: 'Sin acceso', ver: 'Solo ver', todo: 'Todo', medida: 'A medida' };
const nivel = (perms, m) => { const n = todas(m).filter((x) => perms.has(`${m.id}.${x}`)).length; return n === 0 ? 'nada' : n === todas(m).length ? 'todo' : n === 1 ? 'ver' : 'medida'; };
const modulosDe = (perms) => MODULOS.filter((m) => perms.has(`${m.id}.ver`));
const CORTO = { personal: 'Personal', perfiles: 'Perfiles' };
const nombresDe = (perms) => modulosDe(perms).map((m) => CORTO[m.id] || m.n);

// Historial: o = perfil o usuario, c = qué cambió, m = motivo
const HISTORIAL = [
  { f: '19/02 16:20', q: 'Elena Paredes', o: 'Jefe de tienda', c: 'Agregó Crear en Inventario', m: 'Los jefes registran sus ajustes' },
  { f: '17/02 11:08', q: 'Ana Torres', o: 'Caja de apoyo Miraflores', c: 'Creó el perfil', m: 'Apoyo en la campaña escolar' },
  { f: '16/02 09:30', q: 'Elena Paredes', o: 'Ana Torres', c: 'La designó para los perfiles de Miraflores', m: 'Organiza los turnos de campaña' },
  { f: '15/02 18:02', q: 'Beatriz Luna', o: 'Jefe de tienda', c: 'Anulación: de S/ 3 000.00 a S/ 5 000.00', m: 'Equipos de mayor precio' },
  { f: '15/02 17:58', q: 'Beatriz Luna', o: 'Jorge Ramos', c: 'Agregó San Isidro a Comprador', m: 'Compra para las dos tiendas' },
  { f: '11/02 10:15', q: 'Elena Paredes', o: 'Jefe de tienda', c: 'Agregó Ver en Reportes', m: 'Revisan las ventas del día' },
  { f: '10/02 12:40', q: 'Elena Paredes', o: 'Practicante de ventas', c: 'Desactivó el perfil', m: 'Terminó la campaña de verano' },
  { f: '09/02 15:33', q: 'Elena Paredes', o: 'Jefe de tienda', c: 'Creó el perfil desde Supervisor', m: 'Encargados de Centro y San Isidro' },
  { f: '08/02 09:12', q: 'Elena Paredes', o: 'Jorge Ramos', c: 'Creó el usuario con Comprador en Miraflores', m: 'Ingreso a la empresa' },
];

// Riel: solo los módulos con permiso (RN-23). Los dibujos y las piezas están en base.js
const DESTINOS = { catalogo: 'web-catalogo.html', inventario: 'web-inventario.html', garantias: 'web-garantias.html', servicio: 'web-servicio.html', marketing: 'web-leads.html', usuarios: 'web-usuarios.html', perfiles: 'web-perfiles.html', dispositivos: 'web-usuarios.html?vista=dispositivos' };
const DIBUJOS = { ventas: 'vender', marketing: 'leads' };   // los demás se llaman como su módulo
const itemsRiel = (perms, activo, conEnlace = true) => {
  const item = (m) => { const i = DIBUJOS[m.id] || m.id, on = m.id === activo; return conEnlace ? piezaRiel(i, m.n, DESTINOS[m.id], on) : `<button type="button" data-mod="${m.id}" aria-label="${m.n}" data-nombre="${m.n}"${on ? ' class="on" aria-current="true"' : ''}>${linea(ICONOS[i])}</button>`; };
  const ms = modulosDe(perms), adm = ms.filter((m) => m.grupo);
  return `${piezaRiel('inicio', 'Inicio')}${ms.filter((m) => !m.grupo).map(item).join('')}${adm.length ? `<span class="riel__corte" role="separator" aria-label="Administración"></span>${adm.map(item).join('')}` : ''}`;
};
const dondeTrabaja = (x) => { const s = x.asig[0][1]; return s === '*' ? 'Todas las sucursales' : s.includes(' ') ? enSucursales(s) : `Sucursal ${SUCURSALES[s]}`; };
const riel = (x, cargo, activo, perms = menuDe(x)) => `${marcaRiel(dondeTrabaja(x))}${itemsRiel(perms, activo)}${yoRiel(`${x.n}, ${cargo}`, `web-mi-cuenta.html?usuario=${x.u}`)}`;

// Piezas de diálogo
const motivo = (ej, v = '') => `<label class="campo"><span class="campo__label">Motivo</span><textarea rows="2" maxlength="300" data-motivo data-pide="Escribe el motivo." placeholder="${ej}">${v}</textarea></label>`;
const actos = (ok, clase = 'btn--pri') => `<div class="dialog__acts"><button class="btn ${clase}" type="button" data-ok>${ok}</button><button class="btn btn--sec" type="button" data-cerrar>Cancelar</button></div>`;
const caja = (t, html, clase = '') => `<div class="dialog ${clase}" role="dialog" aria-modal="true" aria-label="${t}"><h2>${t}</h2>${html}</div>`;
const tog = (texto, on, extra = '', sub = '') => `<label class="perm"><span>${texto}${sub ? `<small>${sub}</small>` : ''}</span><input class="tog" type="checkbox" role="switch"${on ? ' checked' : ''} ${extra}></label>`;
const togSucursales = (on) => `<div class="campo"><span class="campo__label">Sucursales</span><div class="togs" role="group" aria-label="Sucursales" data-pide="Elige al menos una sucursal.">${Object.entries(SUCURSALES).map(([k, t]) => tog(t, on.includes(k), `data-suc="${k}"`)).join('')}</div></div>`;
const sucursalesElegidas = () => $$('#dlg [data-suc]:checked').map((x) => x.dataset.suc).join(' ');
const opcionesPerfil = (v, cuales = () => true) => PERFILES.filter((p) => !p.inactivo && cuales(p)).map((p) => `<option value="${p.id}"${p.id === v ? ' selected' : ''}>${p.n}</option>`).join('');
const historial = (xs) => `<ul class="hist">${xs.map((h) => `<li><time>${h.f}</time><div>${h.c}<small>${h.q}. ${h.m}.</small></div></li>`).join('')}</ul>`;
// Motivo con un toque; «Otro» abre dónde escribirlo
const motivos = (xs) => `<div class="campo"><span class="campo__label" id="mo-t">Motivo</span><div class="motivos" role="radiogroup" aria-labelledby="mo-t" data-pide="Elige un motivo.">${[...xs, 'Otro'].map((t) => `<label><input type="radio" name="motivo" value="${t}">${t}</label>`).join('')}</div><textarea id="mo-otro" rows="2" maxlength="300" aria-label="Escribe el motivo" data-pide="Escribe el motivo." hidden></textarea></div>`;
// El botón sigue apagado hasta que todo esté completo y bien escrito (vigilar, base.js).
// validar: la ventana revisa y marca por su cuenta, y devuelve si se puede guardar. reglas: [[campo, frase]] de lo que depende de otros datos
function mostrarDialogo(html, alAceptar, validar, reglas) {
  const d = $('#dlg'); d.innerHTML = html; d.hidden = false;
  const ok = $('[data-ok]', d);
  if (ok) { ok.addEventListener('click', () => { if (validar && !validar()) return; d.hidden = true; if (alAceptar) alAceptar(); }); vigilar($('.dialog', d), ok, reglas); }
  $$('[data-cerrar]', d).forEach((b) => b.addEventListener('click', () => { d.hidden = true; }));
  $$('[name="motivo"]', d).forEach((r) => r.addEventListener('input', () => { const o = $('#mo-otro'); o.hidden = r.value !== 'Otro'; marcarCampo(o, ''); if (!o.hidden) o.focus(); }));
}
// Páginas de una tabla: devuelve la página y pinta los botones
const pagina = (xs, n, tam) => ({ filas: xs.slice(n * tam, (n + 1) * tam), pie: xs.length > tam ? `<span class="pag">${bola('atras', 'Página anterior', `data-pag="-1"${n ? '' : ' disabled'}`)}${bola('atras', 'Página siguiente', `data-pag="1"${(n + 1) * tam < xs.length ? '' : ' disabled'}`, 'bola--sig')}</span>` : '' });

// Regla de tiempo: total de marcas, transcurrido y cada cuántas va una larga
const reglaTiempo = (total, van, larga, fin = false) => `<div class="tiempo${fin ? ' tiempo--fin' : ''}" data-marcas="${total}"><span class="tiempo__track"></span><span class="tiempo__fill" style="width:${van / total * 100}%"></span>${
  Array.from({ length: total + 1 }, (_, i) => `<span class="tiempo__tick${i % larga === 0 ? ' tiempo__tick--q' : ''}" style="left:${Math.min(i / total * 100, 99.8)}%"></span>`).join('')}<span class="tiempo__aguja" style="left:${Math.min(van / total * 100, 99.6)}%"></span></div>`;

// Aviso de resultado (docs/04, regla 9): uno a la vez, en la sección que se ve
function avisar(texto) {
  $('#aviso-hecho')?.remove();
  const p = document.createElement('p'); p.id = 'aviso-hecho'; p.className = 'hecho'; p.setAttribute('role', 'status');
  p.innerHTML = `${linea(ICONOS.listo)}<span>${texto}</span>`;
  ($$('.pane').find((x) => x.offsetParent) || $('.screen')).append(p);
}

// Vistas del prototipo: ?vista=<nombre>
function abrirVista(vistas, porDefecto) {
  const pedida = new URLSearchParams(location.search).get('vista');
  const vista = vistas[pedida] ? pedida : porDefecto;
  const cfg = vistas[vista];
  Object.assign($('.screen').dataset, { pane: cfg.pane || '', vista });
  $('#proto-links').innerHTML = Object.entries(vistas).map(([k, v]) => `<a href="?vista=${k}"${k === vista ? ' aria-current="page"' : ''}>${v.titulo}</a>`).join('');
  document.addEventListener('click', (e) => { const el = e.target.closest('[data-ir]'); if (el && !el.disabled) location.search = `?vista=${el.dataset.ir}`; });
  return cfg;
}
