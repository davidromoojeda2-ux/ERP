// Comportamiento de web-perfiles.html (CU-19). Usa los datos y utilidades de admin.js.
const EJEMPLO = { id: 'jefe', mod: 'ventas', mas: ['compras.ver', 'reportes.exportar'], menos: ['clientes.eliminar'], lim: [20] };
const VISTAS = {
  'lista': { pane: 'lista', titulo: 'Lista de perfiles' },
  'lista-designada': { pane: 'lista', yo: 'atorres', aviso: true, titulo: 'Primer ingreso como designada' },
  'nuevo': { pane: 'lista', dlg: 'nuevo', titulo: 'Crear perfil' },
  'editar': { pane: 'editar', ...EJEMPLO, titulo: 'Editar, con cambios sin guardar' },
  'editar-separacion': { pane: 'editar', id: 'jefe', mod: 'compras', mas: ['compras.ver', 'compras.crear', 'compras.aprobar'], titulo: 'Crea y aprueba a la vez' },
  'editar-sensible': { pane: 'editar', id: 'jefe', mod: 'finanzas', mas: ['finanzas.ver'], titulo: 'Módulo que pide código' },
  'editar-perdonar': { pane: 'editar', id: 'jefe', mod: 'asistencia', mas: ['asistencia.perdonar'], titulo: 'Encender perdonar, con su tope' },
  'editar-soles': { pane: 'editar', id: 'jefe', mod: 'asistencia', mas: ['asistencia.perdonar', 'asistencia.soles'], titulo: 'Encender el ajuste en soles' },
  'editar-sin-tope': { pane: 'editar', id: 'rrhh', mod: 'asistencia', titulo: 'Quien aprueba no lleva tope' },
  'editar-conflicto': { pane: 'editar', id: 'jefe', mod: 'reportes', mas: ['reportes.exportar'], conflicto: true, titulo: 'Otra persona lo cambió' },
  'editar-rechazo': { pane: 'editar', id: 'admin', mod: 'perfiles', menos: todas(MOD.perfiles).map((a) => `perfiles.${a}`), rechazo: true, titulo: 'Rechazo: sin administradores' },
  'editar-designada': { pane: 'editar', id: 'cajamir', mod: 'ventas', yo: 'atorres', mas: ['ventas.imprimir'], titulo: 'Editar como designada' },
  'editar-solo-ver': { pane: 'editar', id: 'jefe', mod: 'ventas', yo: 'atorres', titulo: 'Perfil que la designada solo mira' },
  'resumen': { pane: 'editar', ...EJEMPLO, dlg: 'resumen', titulo: 'Resumen antes de guardar' },
  'ver-como': { pane: 'editar', ...EJEMPLO, mod: 'clientes', como: true, titulo: 'Ver como este perfil' },
  'desactivar': { pane: 'lista', id: 'jefe', dlg: 'desactivar', titulo: 'Desactivar un perfil con usuarios' },
  'comparar': { pane: 'comparar', titulo: 'Comparar dos perfiles' },
  'designados': { pane: 'designados', titulo: 'Designados' },
  'designar': { pane: 'designados', dlg: 'designar', titulo: 'Designar a alguien' },
  'historial': { pane: 'historial', titulo: 'Historial de cambios' },
};
const cfg = abrirVista(VISTAS, 'lista');
// Lo guardado sigue al pasar de una sección a otra con un clic. Al recargar o abrir la página de nuevo se empieza de cero
const DESIGNADOS = [{ n: 'Ana Torres', s: 'Miraflores', puede: 'Crear, editar y asignar perfiles', d: '16/02/2027', on: true }];
const MEMORIA = 'perfiles-guardados';
document.addEventListener('click', () => sessionStorage.setItem('perfiles-clic', Date.now()), true);
document.addEventListener('keydown', () => sessionStorage.setItem('perfiles-clic', Date.now()), true);
function recordar() {
  sessionStorage.setItem(MEMORIA, JSON.stringify({ perfiles: PERFILES.map((p) => ({ ...p, def: undefined, perms: [...p.perms], lim: p.lim.map((v) => v === Infinity ? 'sin tope' : v) })), historial: HISTORIAL, designados: DESIGNADOS }));
}
(() => {
  const pasando = performance.getEntriesByType('navigation')[0]?.type !== 'reload' && Date.now() - sessionStorage.getItem('perfiles-clic') < 4000;
  const m = pasando && JSON.parse(sessionStorage.getItem(MEMORIA));
  if (!m) { sessionStorage.removeItem(MEMORIA); return; }
  m.perfiles.forEach((x) => {
    const p = Object.assign(PERFIL[x.id] || {}, x, { perms: new Set(x.perms), lim: x.lim.map((v) => v === 'sin tope' ? Infinity : v) });
    if (!PERFIL[x.id]) { PERFIL[x.id] = p; PERFILES.push(p); }
  });
  HISTORIAL.splice(0, HISTORIAL.length, ...m.historial); DESIGNADOS.splice(0, DESIGNADOS.length, ...m.designados);
})();
// Desde la lista se abre el perfil elegido, sin cambios: ?vista=editar&perfil=<id>
const elegido = new URLSearchParams(location.search).get('perfil');
if (PERFIL[elegido] && cfg.pane === 'editar') Object.assign(cfg, { id: elegido, mod: (modulosDe(PERFIL[elegido].perms)[0] || MODULOS[0]).id, mas: [], menos: [], lim: [] });
const YO = USUARIOS.find((x) => x.u === (cfg.yo || 'eparedes'));
const MIOS = permsDe(YO), esAdmin = YO.u === 'eparedes';
// El Administrador otorga cualquier permiso, salvo designar, que es solo del perfil Administrador.
// Una persona designada da solo los suyos y ninguno de Perfiles: eso sería designar a otra (RN-28).
const puedoDar = (k) => soloMira() ? false : esAdmin ? (k !== 'perfiles.designar' || base.id === 'admin') : MIOS.has(k) && !k.startsWith('perfiles.');
// Por qué una persona designada solo puede mirar un perfil (RN-28, FR-032 y FR-033)
const soloMira = () => esAdmin ? '' : superaA(YO, base) ? 'tiene permisos que tú no tienes' : YO.asig.some(([p]) => p === base.id) ? 'tú usas este perfil'
  : usuariosDe(base.id).some((x) => x.asig.some(([p, s]) => p === base.id && s !== YO.designada)) ? 'también lo usan en otra sucursal' : '';
const TOPE = esAdmin ? [100, ...LIMITES.slice(1).map(() => Infinity)] : PERFIL[YO.asig[0][0]].lim;
const pintarRiel = () => { $('#riel').innerHTML = riel(YO, esAdmin ? 'Administradora' : 'Supervisora', 'perfiles'); };
pintarRiel();
$$('.tabs').forEach((t) => { t.innerHTML = [['lista', 'Perfiles'], ['comparar', 'Comparar'], ['designados', 'Designados'], ['historial', 'Historial']].filter(([v]) => esAdmin || v !== 'designados').map(([v, n]) => `<a href="?vista=${v}"${v === cfg.pane ? ' aria-current="page"' : ''}>${n}</a>`).join(''); });

// ---------- Lista ----------
let pag = 0;
function pintarLista() {
  const q = norm($('#q').value);
  const xs = PERFILES.filter((p) => norm(`${p.n} ${nombresDe(p.perms).join(' ')}`).includes(q)), { filas, pie } = pagina(xs, pag, $('#nuevo-encargo .banner') ? 10 : 12);
  $('#filas').innerHTML = filas.map((p) => `<div class="table__row fila${p.inactivo ? ' fila--off' : ''}" data-perfil="${p.id}"><a class="cell-main" href="?vista=editar&amp;perfil=${p.id}">${p.n}</a><div class="cell">${lista(nombresDe(p.perms))}</div><div class="num-r">${usuariosDe(p.id).length}</div>
    <input class="tog" type="checkbox" role="switch" data-activo="${p.id}" aria-label="${p.n} activo"${p.inactivo ? '' : ' checked'}${p.id === 'admin' || !MIOS.has('perfiles.desactivar') ? ' disabled' : ''}></div>`).join('')
    || '<div class="table__row"><span class="cell" style="grid-column:1/-1">Ningún perfil coincide.</span></div>';
  $('#pie').innerHTML = `${plural(xs.length, 'perfil', 'perfiles')}${pie}`;
}
if (cfg.aviso) {
  $('#nuevo-encargo').innerHTML = `<div class="banner banner--info" role="status"><p>Ahora administras los perfiles de ${SUCURSALES[YO.designada]}.</p><button class="btn btn--sec btn--sm" type="button">Entendido</button></div>`;
  $('#nuevo-encargo button').addEventListener('click', () => { $('#nuevo-encargo').replaceChildren(); pag = 0; pintarLista(); });
}

// ---------- Editor ----------
const base = PERFIL[cfg.id || 'jefe'];
const inicial = () => { const s = new Set(base.perms); (cfg.mas || []).forEach((k) => s.add(k)); (cfg.menos || []).forEach((k) => s.delete(k)); return s; };
let P = inicial(), LIM = base.lim.map((v, i) => (cfg.lim || [])[i] ?? v), SEL = cfg.mod || 'ventas', LIM_MAL = {};      // LIM_MAL = límites mal escritos, tal como se escribieron
const ganados = () => [...P].filter((k) => !base.perms.has(k));
const perdidos = () => [...base.perms].filter((k) => !P.has(k));
const limCambiados = () => LIM.map((v, i) => i).filter((i) => LIM[i] !== base.lim[i]);
const INCOMPATIBLES = [['compras.crear', 'compras.aprobar', 'crear y aprobar órdenes de compra'], ['inventario.crear', 'inventario.aprobar', 'registrar y aprobar ajustes'], ['personal.preparar', 'personal.aprobar', 'preparar y aprobar la liquidación']];
const choques = () => INCOMPATIBLES.filter(([a, b]) => P.has(a) && P.has(b));
const clavesDe = (m) => todas(m).map((a) => `${m.id}.${a}`);

// Perdonar propone 60 minutos por persona y mes; quien aprueba no lleva tope (RF-ASI-11, diseno.md §5.5)
function ponerTope() {
  if (P.has('asistencia.tope')) LIM[4] = Infinity; else if (!P.has('asistencia.perdonar')) LIM[4] = 0; else if (!LIM[4] || LIM[4] === Infinity) LIM[4] = base.lim[4] > 0 && base.lim[4] < Infinity ? base.lim[4] : 60; else return;
  delete LIM_MAL[4];
}
function marcar(k, on) {                                   // RN-24: sin "ver" no hay otra acción
  const [m, a] = k.split('.');
  if (on) { P.add(k); if (a !== 'ver') P.add(`${m}.ver`); }
  else if (a === 'ver') clavesDe(MOD[m]).forEach((x) => P.delete(x));
  else P.delete(k);
  if (k.startsWith('asistencia.')) ponerTope();
}
// Un nivel se puede elegir si la persona puede dar o quitar todo lo que cambia
const meta = (m, n) => new Set(n === 'nada' ? [] : n === 'ver' ? [`${m.id}.ver`] : clavesDe(m));
const puedeNivel = (m, n) => n === 'medida' ? nivel(P, m) === 'medida' : clavesDe(m).every((k) => P.has(k) === meta(m, n).has(k) || puedoDar(k));
const clase = (k) => P.has(k) === base.perms.has(k) ? '' : P.has(k) ? ' gana' : ' pierde';

function pintarEditor() {
  $('#mods').innerHTML = MODULOS.map((m) => {
    const n = nivel(P, m), c = clavesDe(m).some((k) => clase(k)) || (LIMITES_DE[m.id] || []).some((i) => LIM[i] !== base.lim[i]);
    return `<button type="button" data-sel="${m.id}" class="${n === 'nada' ? '' : 'si'}${c ? ' cambio' : ''}"${m.id === SEL ? ' aria-current="true"' : ''}>${m.n}<span>${NIVELES[n]}</span></button>`;
  }).join('');
  const m = MOD[SEL], n = nivel(P, m);
  const accion = (a) => {
    const k = `${m.id}.${a}`, codigo = m.mfa && m.mfa !== 'todo' && sensible(m, a) ? ' <span class="estado estado--codigo">Pide código</span>' : '';
    return `<label class="perm${clase(k)}"><span>${textoAccion(m, a)}${codigo}</span><input class="tog" type="checkbox" role="switch" data-k="${k}"${P.has(k) ? ' checked' : ''}${puedoDar(k) ? '' : ' disabled'}></label>`;
  };
  const campo = (i) => LIMITES[i][1] === 'min' && LIM[i] === Infinity ? '<p class="lim lim--sin">Perdonar al mes, por persona<b>Sin tope</b></p>' : LIMITES[i][1] === 'min' && !P.has('asistencia.perdonar') ? '' : `<label class="lim${LIM[i] !== base.lim[i] ? ' lim--cambio' : ''}">${LIMITES[i][0]}<span>${LIMITES[i][1] === 'S/' ? 'S/' : ''}<input type="text" inputmode="numeric" data-lim="${i}" value="${LIM_MAL[i] === undefined ? monto(LIM[i]) : esc(LIM_MAL[i])}"${LIM_MAL[i] === undefined ? '' : ` aria-invalid="true" aria-describedby="lim-${i}"`}${TOPE[i] && !soloMira() ? '' : ' disabled'}>${LIMITES[i][1] === 'S/' ? '' : LIMITES[i][1]}</span>${LIM_MAL[i] === undefined ? '' : `<span class="aviso-campo" id="lim-${i}" role="alert">${LIMITES[i][1] === 'min' ? 'Escribe los minutos solo con números.' : TOPE[i] === Infinity ? 'Escribe el monto solo con números.' : `Escribe un número de 0 a ${monto(TOPE[i])}.`}</span>`}</label>`;
  $('#det').innerHTML = `<h2>${m.n}${m.mfa === 'todo' ? '<span class="estado estado--codigo">Pide código del celular</span>' : ''}</h2>
    <div class="niveles" role="radiogroup" aria-label="Nivel de acceso a ${m.n}">${Object.entries(NIVELES).map(([k, t]) => `<button type="button" role="radio" data-nivel="${k}" aria-checked="${k === n}"${puedeNivel(m, k) ? '' : ' disabled'}>${t}</button>`).join('')}</div>
    <div class="togs">${todas(m).map(accion).join('')}</div>${LIMITES_DE[m.id] ? `<div class="lims">${LIMITES_DE[m.id].map(campo).join('')}</div>` : ''}`;

  const c = ganados().length + perdidos().length + limCambiados().length;
  $('#cambios').textContent = c ? `${plural(c, 'cambio', 'cambios')} sin guardar` : 'Sin cambios';
  $('#descartar').disabled = c === 0; $('#revisar').disabled = (c === 0 && !Object.keys(LIM_MAL).length) || !!cfg.rechazo || !!cfg.conflicto; apagar($('#revisar'), Object.keys(LIM_MAL).length > 0);
  const nuevosMfa = ganados().some((k) => { const [a, b] = k.split('.'); return sensible(MOD[a], b); }), sinMfa = usuariosDe(base.id).filter((x) => !x.mfa);
  $('#avisos').innerHTML = [
    cfg.yo && `<div class="banner banner--info" data-designada><p>${soloMira() ? `Solo puedes mirarlo: ${soloMira()}.` : 'Solo puedes dar los permisos que tú tienes.'}</p></div>`,
    cfg.conflicto && '<div class="banner banner--falla" role="alert"><p>Beatriz Luna cambió este perfil a las 10:18.</p><button class="btn btn--sec btn--sm" type="button">Cargar su versión</button></div>',
    cfg.rechazo && '<div class="banner banner--falla" role="alert"><p>No se guardó: nadie podría administrar los perfiles.</p><button class="btn btn--sec btn--sm" type="button" id="restaurar">Deshacer</button></div>',
    ...choques().map(([, , t]) => `<div class="banner banner--ate" data-choque><p>Cuidado: la misma persona podrá ${t}.</p></div>`),
    P.has('asistencia.soles') && !base.perms.has('asistencia.soles') && '<div class="banner banner--ate" data-soles><p>Cuidado: con esto podrá calcular cuánto gana su gente.</p></div>',
    nuevosMfa && sinMfa.length && `<div class="banner banner--info" data-mfa><p>${lista(sinMfa.map((x) => x.n))} ${sinMfa.length === 1 ? 'necesitará' : 'necesitarán'} un código del celular para entrar.</p></div>`,
  ].filter(Boolean).join('');
}
const deshacer = () => { LIM_MAL = {}; P = new Set(base.perms); LIM = [...base.lim]; cfg.rechazo = cfg.conflicto = false; };
function iniciarEditor() {
  if (SEL === 'asistencia') ponerTope();
  $('#ed-n').textContent = base.n;
  if (!esAdmin && superaA(YO, base)) $('.pane--editar [data-abrir="nuevo"]').hidden = true;   // duplicarlo también daría esos permisos
  $('#ed-act').innerHTML = `<label class="perm"><input class="tog" type="checkbox" role="switch" data-activo="${base.id}"${base.inactivo ? '' : ' checked'}${base.id === 'admin' || !MIOS.has('perfiles.desactivar') || soloMira() ? ' disabled' : ''}><span>Activo, ${plural(usuariosDe(base.id).length, 'usuario', 'usuarios')}</span></label>`;
  document.addEventListener('change', (e) => {
    const { k, lim } = e.target.dataset;
    if (k) marcar(k, e.target.checked);
    else if (lim) { const t = e.target.value.replace(/\s/g, ''); if (/^\d+$/.test(t) && Number(t) <= TOPE[lim]) { LIM[lim] = Number(t); delete LIM_MAL[lim]; } else LIM_MAL[lim] = e.target.value; }
    else return;
    pintarEditor();
    if (k) $(`[data-k="${k}"]`).focus();
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.sel) SEL = b.dataset.sel;
    else if (b.dataset.nivel) { const m = MOD[SEL], n = b.dataset.nivel; if (n !== 'medida') clavesDe(m).forEach((k) => { if (meta(m, n).has(k)) P.add(k); else P.delete(k); }); ponerTope(); }
    else if (b.id === 'descartar' || b.id === 'restaurar') deshacer();
    else if (b.id === 'ed-hist') { location.search = `?vista=historial&perfil=${base.id}`; return; }
    else if (b.id === 'revisar') {
      const [mal] = Object.keys(LIM_MAL); if (!mal) { abrir('resumen'); return; }
      SEL = Object.keys(LIMITES_DE).find((m) => LIMITES_DE[m].includes(Number(mal))); pintarEditor(); $(`[data-lim="${mal}"]`).focus(); return;
    }
    else if (b.id === 'vercomo') { verComo(); return; }
    else if (b.id === 'vc-salir') { $('.screen').dataset.pane = 'editar'; pintarRiel(); return; }
    else if (b.dataset.mod) { verComo(b.dataset.mod); return; }
    else return;
    pintarEditor();
  });
  pintarEditor();
}

// ---------- Ver como este perfil: usa también los cambios sin guardar ----------
function verComo(id = P.has(`${SEL}.ver`) ? SEL : (modulosDe(P)[0] || {}).id) {
  $('.screen').dataset.pane = 'vercomo';
  const m = MOD[id], u = usuariosDe(base.id)[0];
  $('#vc-t').textContent = `Así ve el sistema ${base.n}`;
  $('#riel').innerHTML = `${marcaRiel(`Sucursal ${(u && SUCURSALES[u.asig[0][1]]) || 'Centro'}`)}${itemsRiel(P, id, false)}${yoRiel(`${base.n}, vista de prueba`)}`;
  if (!m) { $('#vc').innerHTML = '<h1>Sin módulos</h1>'; return; }
  const si = todas(m).filter((a) => a !== 'ver' && P.has(`${m.id}.${a}`)), no = todas(m).filter((a) => !P.has(`${m.id}.${a}`));
  $('#vc').innerHTML = `<h1>${m.n}</h1><h2>${si.length ? 'Puede' : 'Solo puede mirar'}</h2>${si.length ? `<div class="vista__btns">${si.map((a) => `<button class="btn btn--sec" type="button" data-boton>${textoAccion(m, a)}</button>`).join('')}</div>` : ''}${no.length ? `<h2>No verá</h2><p>${no.map((a) => textoAccion(m, a)).join(', ')}</p>` : ''}`;
}

// ---------- Comparar ----------
function pintarComparar() {
  const a = PERFIL[$('#c-a').value], b = PERFIL[$('#c-b').value], solo = $('#c-dif').checked;
  $('#c-ha').textContent = a.n; $('#c-hb').textContent = b.n;
  const sn = (v) => `<span class="sn${v ? '' : ' sn--no'}">${v ? 'Sí' : 'No'}</span>`;
  const filas = MODULOS.flatMap((m) => todas(m).map((x) => [m, x, a.perms.has(`${m.id}.${x}`), b.perms.has(`${m.id}.${x}`)])).filter(([, , x, y]) => x !== y || (!solo && x)).map(([m, x, va, vb]) => [m.n, textoAccion(m, x), sn(va), sn(vb), va !== vb]);
  LIMITES.forEach(([t, u], i) => { if (a.lim[i] !== b.lim[i] || (!solo && a.lim[i])) filas.push(['Límites', t, limite(a.lim[i], u), limite(b.lim[i], u), a.lim[i] !== b.lim[i]]); });
  $('#c-filas').innerHTML = filas.map(([m, x, va, vb]) => `<div class="table__row"><div class="cell-main">${m}</div><div class="cell">${x}</div><div class="cell">${va}</div><div class="cell">${vb}</div></div>`).join('');
  const d = filas.filter((f) => f[4]).length;
  $('#c-res').textContent = d ? plural(d, 'diferencia', 'diferencias') : 'Son iguales';
}

// ---------- Historial ----------
function pintarHistorial() {
  const p = PERFIL[$('#h-perfil').value], xs = HISTORIAL.filter((h) => !p || h.o === p.n);
  $('#h-filas').innerHTML = xs.map((h) => `<div class="table__row" data-h><div class="cell">${h.f}</div><div class="cell">${h.q}</div><div class="cell-main">${h.o}</div><div class="cell">${h.c}</div><div class="cell">${h.m}</div></div>`).join('') || '<div class="table__row"><span class="cell" style="grid-column:1/-1">Este perfil no ha cambiado.</span></div>';
  $('#h-pie').textContent = plural(xs.length, 'cambio', 'cambios');
}

// ---------- Diálogos ----------
const DLG = {
  nuevo: () => caja('Crear perfil', `<label class="campo"><span class="campo__label">Nombre</span><input type="text" value="${cfg.pane === 'editar' ? `Copia de ${base.n}` : 'Cajero de campaña'}" maxlength="60" autocomplete="off" id="p-nombre" data-pide="Escribe el nombre del perfil." data-formato="titulo"></label>
    <label class="campo"><span class="campo__label">Copiar permisos de</span><span class="sel"><select id="p-de"><option value="">Ninguno, empezar vacío</option>${opcionesPerfil(cfg.pane === 'editar' ? base.id : 'cajero', (p) => esAdmin || !superaA(YO, p))}</select></span></label>${actos('Crear perfil')}`),
  resumen: () => {
    const li = (k) => { const [m, a] = k.split('.'); return `<li data-cambio>${textoAccion(MOD[m], a)} <span>en ${MOD[m].n}</span></li>`; }, us = usuariosDe(base.id);
    return caja(`Cambios de ${base.n}`, `<div class="rev"><div><h3><i style="background:var(--grafito)"></i>Se gana</h3><ul>${ganados().map(li).join('') || '<li><span>Nada</span></li>'}</ul></div>
      <div><h3><i style="background:var(--falla)"></i>Se pierde</h3><ul>${perdidos().map(li).join('') || '<li><span>Nada</span></li>'}</ul>
        ${limCambiados().length ? `<h3 style="margin-top:18px">Límites</h3><ul>${limCambiados().map((i) => `<li data-cambio>${LIMITES[i][0]}: ${limite(LIM[i], LIMITES[i][1])} <span>(antes ${limite(base.lim[i], LIMITES[i][1])})</span></li>`).join('')}</ul>` : ''}</div>
      <div><h3>Su menú</h3><div class="mini"><span>Inicio</span>${modulosDe(P).map((m) => `<span${base.perms.has(`${m.id}.ver`) ? '' : ' class="nuevo"'}>${m.n}</span>`).join('')}</div></div></div>
    <p>${us.length ? `Cambia para ${plural(us.length, 'usuario', 'usuarios')}: ${lista(us.map((x) => x.n))}.` : 'Nadie usa este perfil todavía.'}</p>${motivo('Por ejemplo, revisan las compras de su tienda', cfg.dlg ? 'Revisan las compras de su tienda' : '')}${actos('Guardar perfil')}`, 'dialog--ancho');
  },
  desactivar: (p = base) => { const us = usuariosDe(p.id); return caja(`Desactivar ${p.n}`, `<p>${us.length ? `${lista(us.map((x) => x.n))} ${us.length === 1 ? 'perderá' : 'perderán'} estos permisos.` : 'Nadie usa este perfil.'}</p>${motivo('Por ejemplo, ya no se usa')}${actos('Desactivar perfil', 'btn--falla')}`); },
  retirar: (x) => caja(`Quitar designación de ${x.n}`, `<p>Ya no podrá crear ni asignar perfiles.</p>${motivo('Por ejemplo, terminó la campaña')}${actos('Quitar designación', 'btn--falla')}`),
  designar: () => caja('Designar a alguien', `<label class="campo"><span class="campo__label">Usuario</span><span class="sel"><select id="d-quien">${USUARIOS.filter((x) => x.asig[0][0] !== 'admin' && !DESIGNADOS.some((y) => y.n === x.n)).map((x) => `<option${x.u === 'hsalas' ? ' selected' : ''}>${x.n}</option>`).join('')}</select></span></label>
    <div class="campo"><span class="campo__label">Con los perfiles podrá</span><div class="togs" role="group" aria-label="Con los perfiles podrá" data-pide="Enciende al menos una opción.">${[['Crear', 0], ['Editar', 1], ['Desactivar', 0], ['Asignar', 1]].map(([t, c]) => tog(t, c, `data-puede="${t}"`)).join('')}</div></div>${togSucursales(['SIS'])}${motivo('Por ejemplo, organiza los turnos')}${actos('Designar')}`),
};
const REGLAS_DLG = {
  nuevo: () => { const x = PERFILES.find((p) => norm(p.n) === norm($('#p-nombre').value.trim())); return [['#p-nombre', x ? `Ya existe el perfil ${x.n}.` : '']]; },
};
const elMotivo = () => $('#dlg [data-motivo]').value.trim();
const anotar = (o, c, m) => HISTORIAL.unshift({ f: '22/02 10:20', q: YO.n, o, c, m });
const AL_ACEPTAR = {
  resumen: () => {
    const m = elMotivo(), dice = (k) => { const [a, b] = k.split('.'); return `${textoAccion(MOD[a], b)} en ${MOD[a].n}`; };
    limCambiados().forEach((i) => anotar(base.n, `${LIMITES[i][0]}: de ${limite(base.lim[i], LIMITES[i][1])} a ${limite(LIM[i], LIMITES[i][1])}`, m));
    perdidos().forEach((k) => anotar(base.n, `Quitó ${dice(k)}`, m)); ganados().forEach((k) => anotar(base.n, `Agregó ${dice(k)}`, m));
    base.perms = new Set(P); base.lim = [...LIM]; recordar(); pintarEditor(); avisar('Perfil guardado.');
  },
  nuevo: () => {
    const n = $('#p-nombre').value.trim().replace(/\s+/g, ' '), de = PERFIL[$('#p-de').value], id = `p${PERFILES.length + 1}`;
    PERFILES.push({ id, n, d: '', propio: YO.n, perms: new Set(de ? de.perms : []), lim: de ? [...de.lim] : LIMITES.map(() => 0) });
    PERFIL[id] = PERFILES.at(-1); anotar(n, `Creó el perfil${de ? ` desde ${de.n}` : ''}`, 'Perfil nuevo'); recordar();
    location.search = `?vista=editar&perfil=${id}`;
  },
  desactivar: () => { base.inactivo = true; anotar(base.n, 'Desactivó el perfil', elMotivo()); recordar(); if (cfg.pane === 'lista') pintarLista(); avisar(`${base.n} quedó desactivado.`); },
  designar: () => {
    const n = $('#d-quien').value, puede = $$('#dlg [data-puede]:checked').map((x) => x.dataset.puede.toLowerCase()), s = enSucursales(sucursalesElegidas()), t = lista(puede);
    DESIGNADOS.push({ n, s, puede: `${t[0].toUpperCase()}${t.slice(1)} perfiles`, d: '22/02/2027', on: true });
    anotar(n, `Le dio los perfiles de ${s}`, elMotivo()); recordar(); pintarDesignados(); avisar(`${n} ya puede administrar perfiles.`);
  },
};
function pintarDesignados() {
  $('#d-filas').innerHTML = DESIGNADOS.map((x, i) => `<div class="table__row"><div class="cell-main">${x.n}</div><div class="cell">${x.s}</div><div class="cell">${x.puede}</div><div class="cell">${x.d}</div><input class="tog" type="checkbox" role="switch" aria-label="Designación de ${x.n}" data-designada="${i}"${x.on ? ' checked' : ''}></div>`).join('');
}
const abrir = (id) => mostrarDialogo(DLG[id](), AL_ACEPTAR[id], null, REGLAS_DLG[id]);
document.addEventListener('click', (e) => { const b = e.target.closest('[data-abrir]'); if (b) abrir(b.dataset.abrir); });
// Apagar un perfil pide motivo; el interruptor no cambia hasta guardar
document.addEventListener('change', (e) => {
  const p = PERFIL[e.target.dataset.activo], t = e.target, fin = (v) => () => { p.inactivo = v; t.checked = !v; anotar(p.n, v ? 'Desactivó el perfil' : 'Activó el perfil', v ? elMotivo() : 'Se vuelve a usar'); recordar(); if (cfg.pane === 'lista') pintarLista(); };
  if (p && t.checked) fin(false)();
  else if (p) { t.checked = true; mostrarDialogo(DLG.desactivar(p), fin(true)); }
  else if ('designada' in t.dataset) {
    const x = DESIGNADOS[t.dataset.designada], poner = (on) => () => { x.on = on; t.checked = on; anotar(x.n, on ? 'La designación volvió a estar activa' : 'Se quitó la designación', on ? 'Se vuelve a usar' : elMotivo()); recordar(); };
    if (t.checked) poner(true)(); else { t.checked = true; mostrarDialogo(DLG.retirar(x), poner(false)); }
  }
});

if (cfg.pane === 'lista') {
  $('#filas').addEventListener('click', (e) => { const f = e.target.closest('[data-perfil]'); if (f && !e.target.closest('.tog')) location.search = `?vista=editar&perfil=${f.dataset.perfil}`; });
  $('#pie').addEventListener('click', (e) => { const b = e.target.closest('[data-pag]'); if (b) { pag += Number(b.dataset.pag); pintarLista(); } });
  $('#q').addEventListener('input', () => { pag = 0; pintarLista(); }); pintarLista();
}
if (cfg.pane === 'editar') iniciarEditor();
if (cfg.pane === 'designados') pintarDesignados();
if (cfg.como) verComo();
if (cfg.pane === 'comparar') { $('#c-a').innerHTML = opcionesPerfil('supervisor'); $('#c-b').innerHTML = opcionesPerfil('jefe'); ['#c-a', '#c-b', '#c-dif'].forEach((s) => $(s).addEventListener('change', pintarComparar)); pintarComparar(); }
if (cfg.pane === 'historial') { $('#h-perfil').innerHTML = `<option value="">Todos los cambios</option>${PERFILES.map((p) => `<option value="${p.id}"${p.id === elegido ? ' selected' : ''}>${p.n}</option>`).join('')}`; $('#h-perfil').addEventListener('change', pintarHistorial); pintarHistorial(); }
if (cfg.dlg) abrir(cfg.dlg);
