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
  xs.forEach(([id, t]) => senalar(id, t));
  const mal = xs.find(([, t]) => t);
  if (!mal) return true;
  const c = $(`[data-campo="${mal[0]}"]`);
  (c.matches('input, textarea, select') ? c : $('.fotos__mas, input, select, button', c)).focus();
  return false;
}
