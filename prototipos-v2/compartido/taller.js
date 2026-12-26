// Piezas del taller, comunes a garantías y servicio técnico. Usa admin.js, catalogo-dibujos.js y base.js.
const HOY = '2027-06-10';
const dia = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fechaLarga = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MES[m - 1]} ${y}`; };
const fechaCorta = (iso) => iso.split('-').reverse().join('/');
const limpio = (s) => norm(s).replace(/[^0-9a-z]/g, '');

const vacio = (i, t, p, b) => `<div class="vacio"><span class="bola bola--suave">${linea(ICONOS[i])}</span><h2>${t}</h2><p>${p}</p>${b}</div>`;
const dato = (i, k, v, mas = '') => `<div>${linea(ICONOS[i])}<dt>${k}</dt><dd>${v}${mas && `<small>${mas}</small>`}</dd></div>`;
const quienPaga = (rechazo, titulo, texto, icono = rechazo ? 'cerrar' : 'garantias') => `<div class="cubre${rechazo ? ' cubre--no' : ''}" role="status">${linea(ICONOS[icono])}<p><b>${titulo}</b>${texto}</p></div>`;

// ---------- Lo que se anota al recibir un equipo. r = { falla, detalle, fotos, golpes, deja } ----------
const FALLAS = ['No enciende', 'No carga', 'Pantalla', 'Batería', 'Cámara', 'Sonido', 'Otra'], DEJA = ['Cargador', 'Cable', 'Caja', 'Funda'];
const aviso = (id) => `<span class="falta" id="falta-${id}" role="alert" hidden></span>`;
const grupo = (nombre, texto, xs, v) => `<div class="campo"><span class="campo__label" id="t-${nombre}">${texto}</span><div class="chips" role="radiogroup" aria-labelledby="t-${nombre}" aria-describedby="falta-${nombre}" data-campo="${nombre}">${xs.map((x) => `<label><input type="radio" name="${nombre}" value="${x}"${x === v ? ' checked' : ''}>${x}</label>`).join('')}</div>${aviso(nombre)}</div>`;
const campoDetalle = (r) => `<label class="campo"><span class="campo__label">Lo que cuenta el cliente${r.falla === 'Otra' ? '' : ' (opcional)'}</span><textarea id="detalle" rows="2" maxlength="300" aria-describedby="falta-detalle" data-campo="detalle">${esc(r.detalle)}</textarea>${aviso('detalle')}</label>`;
const campoFotos = (r, cat, pide) => `<div class="campo"><span class="campo__label" id="t-fotos">Fotos del equipo${pide ? '' : ' (opcional)'}</span><div class="fotos" role="group" aria-labelledby="t-fotos" aria-describedby="falta-fotos" data-campo="fotos">${Array.from({ length: r.fotos }, (_, i) => `<div class="fotos__una" role="img" aria-label="Foto ${i + 1}">${foto(cat)}<button type="button" data-quitar-foto aria-label="Quitar foto ${i + 1}">${linea(ICONOS.cerrar)}</button></div>`).join('')}${r.fotos < 5 ? `<button class="fotos__mas" type="button" data-foto>${linea(ICONOS.camara)}Agregar</button>` : ''}</div>${aviso('fotos')}</div>`;
const campoDeja = (r) => `<div class="campo"><span class="campo__label">Deja también</span><div class="togs">${DEJA.map((x) => tog(x, r.deja.includes(x), `data-deja="${x}"`)).join('')}</div></div>`;

// ---------- Lo que falta: cada campo lo dice debajo y el cursor va al primero (RNF-29) ----------
function senalar(id, texto) {
  const a = $(`#falta-${id}`), c = $(`[data-campo="${id}"]`);
  if (!a) return;
  a.textContent = texto; a.hidden = !texto;
  if (texto) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid');
}
// xs = [[campo, frase o '']]. Devuelve si se puede guardar
function sinFaltas(xs) {
  dejarTodo(xs);
  xs.forEach(([id, t]) => senalar(id, t));
  const mal = xs.find(([, t]) => t);
  if (!mal) return true;
  const c = $(`[data-campo="${mal[0]}"]`);
  (c.matches('input, textarea, select') ? c : $('.fotos__mas, input, select, button', c)).focus();
  return false;
}

// ---------- Botón apagado hasta completar todo (docs/04, regla 8) ----------
// Como vigilar (base.js), para las pantallas que dicen lo que falta con una lista [[campo, frase o '']].
// faltas() solo mira, no pinta. de = lo que se está llenando: así se sabe qué campo ya se dejó aunque la pantalla se dibuje otra vez.
// Lo mal escrito sale en rojo al dejar el campo; lo que ya está en rojo se corrige solo, y al tocar el botón apagado sale todo lo que falta.
const ESPERAS = new Map(), LLENADO = new WeakMap();
const marcarFaltas = (xs) => xs.forEach(([id, t]) => senalar(id, t));
function esperar(boton, faltas, de = boton, marca = marcarFaltas) {
  if (!boton) return;
  GUARDIAS.forEach((g) => { if (g.boton === boton) GUARDIAS.delete(g); });
  if (!LLENADO.has(de)) LLENADO.set(de, { tocados: new Set(), dejados: new Set(), rojos: new Set(), escribe: '', tecleado: '' });
  const g = { boton, faltas, marca, van: LLENADO.get(de) };
  ESPERAS.set(boton, g); repasar(g); setTimeout(repasarTodo);
}
function repasar({ boton, faltas, marca, van }) {
  const xs = faltas(), ver = xs.filter(([id]) => van.rojos.has(id) || (van.dejados.has(id) && id !== van.escribe));
  apagar(boton, xs.some(([, t]) => t));
  ver.forEach(([id, t]) => { if (t) van.rojos.add(id); else van.rojos.delete(id); });
  marca(ver);
}
const esperasVivas = () => [...ESPERAS.values()].filter((g) => { if (!g.boton.isConnected) ESPERAS.delete(g.boton); return g.boton.offsetParent; });
const repasarTodo = () => esperasVivas().forEach(repasar);
// Al tocar el botón, todo lo que pide queda revisado
function dejarTodo(xs) {
  esperasVivas().filter((g) => g.faltas().some(([id]) => xs.some(([x]) => x === id))).forEach(({ van }) => { van.escribe = ''; xs.forEach(([id, t]) => { van.dejados.add(id); if (t) van.rojos.add(id); }); });
}
// El campo de la lista al que pertenece lo que se tocó, por su data-campo o por la frase que comparte
const idsDe = (g) => g.faltas().map(([id]) => id);
function campoDeLista(ids, el) {
  const c = el.closest('[data-campo]');
  return !c ? '' : [c.dataset.campo, ...(c.getAttribute('aria-describedby') || '').split(' ').map((x) => x.replace('falta-', ''))].find((id) => ids.includes(id)) || '';
}
document.addEventListener('input', (e) => {
  if (!e.target.matches('[data-campo][type="checkbox"]')) esperasVivas().forEach((g) => { const id = campoDeLista(idsDe(g), e.target); if (id) { g.van.tocados.add(id); g.van.escribe = id; } });
}, true);                                                  // antes que la página, que puede dibujarse otra vez
document.addEventListener('focusout', (e) => {
  const xs = esperasVivas().map((g) => { const ids = idsDe(g); return [g.van, ids, campoDeLista(ids, e.target)]; }).filter(([van, , id]) => id && van.tocados.has(id));
  if (xs.length) trasToque(() => setTimeout(() => { xs.forEach(([van, ids, id]) => { if (campoDeLista(ids, document.activeElement) !== id) { van.dejados.add(id); if (van.escribe === id) van.escribe = ''; } }); repasarTodo(); }));
});
document.addEventListener('click', (e) => {
  esperasVivas().forEach((g) => {
    const { van } = g, xs = g.faltas(), id = campoDeLista(xs.map(([x]) => x), e.target);
    if (g.boton.contains(e.target)) { if (xs.some(([, t]) => t)) dejarTodo(xs); return; }
    if (e.target.closest('[data-tecla]')) { van.tecleado = xs.length ? xs[0][0] : ''; return; }          // el teclado de la caja escribe en el primer campo
    if (id && van.tecleado && id !== van.tecleado) { van.dejados.add(van.tecleado); van.tecleado = ''; }
    if (id && e.target.closest('button[aria-pressed]:not([data-foco])')) van.dejados.add(id);         // lo que se elige con un toque; data-foco solo dice qué billete se cuenta
  });
}, true);
['input', 'change', 'click'].forEach((t) => window.addEventListener(t, repasarTodo));   // en la ventana: justo después de lo que hizo la página
