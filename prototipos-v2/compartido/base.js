// Piezas de las formas suaves (base.css). Usa catalogo-dibujos.js.
const ICONOS = {
  atras: '<path d="M41 24H8M20 12L8 24L20 36"/>',
  mas: '<path d="M24 10V38M10 24H38"/>',
  opciones: '<path d="M24 11V11.1M24 24V24.1M24 37V37.1" stroke-width="7"/>',
  listo: '<path d="M11 25L20 34L38 15"/>',
  enviar: '<path d="M7 24L41 8L31 41L23 28Z"/><path d="M23 28L41 8"/>',
  llamar: '<path d="M16 6L21 16L16 21C18 27 21 30 27 32L32 27L42 32V37C42 40 40 42 37 42C20 41 7 28 6 11C6 8 8 6 11 6Z"/>',
  hora: '<circle cx="24" cy="24" r="17"/><path d="M24 13V24L32 29"/>',
  lugar: '<path d="M24 43C14 31 10 25 10 19A14 14 0 0 1 38 19C38 25 34 31 24 43Z"/><circle cx="24" cy="19" r="5"/>',
  imagen: '<rect x="6" y="9" width="36" height="30" rx="5"/><path d="M6 33L17 22L26 31L32 25L42 34"/><circle cx="32" cy="17" r="3"/>',
  camara: '<path d="M6 14H15L18 8H30L33 14H42V39H6Z"/><circle cx="24" cy="26" r="8"/>',
  vender: '<path d="M8 14H40L37 40H11Z"/><path d="M17 14A7 7 0 0 1 31 14"/>',
  leads: '<path d="M7 9H41V33H22L13 41V33H7Z"/>',
  inventario: '<path d="M6 15L24 5L42 15V34L24 44L6 34ZM6 15L24 25L42 15M24 25V44"/>',
  garantias: '<path d="M24 5L40 11V24C40 33 33 40 24 43C15 40 8 33 8 24V11Z"/><path d="M17 24L22 29L32 19"/>',
  comisiones: '<circle cx="24" cy="24" r="17"/><path d="M29 18C27 15 19 15 19 20S29 23 29 28S21 33 18 30M24 12V16M24 32V36"/>',
};
const linea = (d) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
// Botón redondo: solo dibujo, siempre con nombre para el lector de pantalla
const bola = (i, nombre, extra = '', clase = '') => `<button class="bola ${clase}" type="button" aria-label="${nombre}" ${extra}>${linea(ICONOS[i])}</button>`;
const bolaA = (i, nombre, href, clase = '') => `<a class="bola ${clase}" href="${href}" aria-label="${nombre}">${linea(ICONOS[i])}</a>`;

// Foto del producto: en el prototipo, una ilustración; sin foto, el dibujo de su categoría
const FOTOS = {
  cel: ['#4A5153', '#17191A', (f) => `<ellipse cx="43" cy="95" rx="26" ry="4" opacity=".14"/><rect x="20" y="4" width="46" height="90" rx="9" fill="${f}" stroke="#6B7274" stroke-width="1.5"/><rect x="24" y="8" width="23" height="23" rx="7" fill="#33393B"/><circle cx="30.5" cy="14.5" r="5" fill="#0B0D0E" stroke="#70787A"/><circle cx="40.5" cy="24.5" r="5" fill="#0B0D0E" stroke="#70787A"/><circle cx="40.5" cy="14" r="1.7" fill="#EEE"/><circle cx="43" cy="52" r="4" fill="#5C6466"/>`],
  mon: ['#5FA9B3', '#123F4C', (f) => `<ellipse cx="42" cy="86" rx="24" ry="3" opacity=".14"/><path d="M37 66H47L49 82H35Z" fill="#3A4143"/><rect x="26" y="81" width="32" height="4" rx="2" fill="#22282A"/><rect x="1" y="16" width="82" height="52" rx="4" fill="#1B2022"/><rect x="4" y="19" width="76" height="44" rx="1.5" fill="${f}"/><path d="M4 52C22 36 36 60 54 44S76 36 80 34V63H4Z" fill="#FFF" opacity=".16"/>`],
  par: ['#4B82D8', '#1C3F80', (f) => `<ellipse cx="42" cy="92" rx="26" ry="4" opacity=".14"/><path d="M52 10C62 2 70 6 66 16" fill="none" stroke="#17305F" stroke-width="4" stroke-linecap="round"/><rect x="14" y="10" width="56" height="80" rx="15" fill="${f}"/><circle cx="42" cy="54" r="20" fill="#17305F"/><circle cx="42" cy="54" r="12" fill="#2B57A5"/><circle cx="42" cy="54" r="4" fill="#A9C3EE"/><rect x="33" y="20" width="18" height="6" rx="3" fill="#FFF" opacity=".85"/>`],
};
const foto = (cat) => {
  const f = FOTOS[cat];
  return f ? `<svg viewBox="0 0 84 100" aria-hidden="true"><defs><linearGradient id="foto-${cat}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${f[0]}"/><stop offset="1" stop-color="${f[1]}"/></linearGradient></defs>${f[2](`url(#foto-${cat})`)}</svg>` : dibujo(cat);
};
// Anillo con la foto al centro. parte: de 0 a 1
const anillo = (cat, parte, extra = '', clase = '') => `<div class="anillo ${clase}"><svg viewBox="0 0 224 224" aria-hidden="true"><circle class="anillo__fondo" cx="112" cy="112" r="95"/>${parte ? `<circle class="anillo__va" cx="112" cy="112" r="95" pathLength="100" stroke-dasharray="${parte * 100} 100" transform="rotate(-90 112 112)"/>` : ''}</svg><span class="retrato">${foto(cat)}</span>${extra}</div>`;

// Cada quien ve solo los módulos que tiene asignados (RN-23)
const MODULOS_APP = [['vender', 'Vender', 'app-mis-leads.html?vista=cobro-duda'], ['leads', 'Leads', 'app-mis-leads.html?vista=inicio'], ['inventario', 'Inventario'], ['garantias', 'Garantías', 'app-garantia.html'], ['comisiones', 'Comisiones', 'app-comisiones.html']];
const menuApp = (activo) => `<nav class="menu" aria-label="Módulos">${MODULOS_APP.map(([i, n, href]) => i === activo ? `<a class="on" href="${href}" aria-current="page">${n}</a>` : href ? `<a href="${href}" aria-label="${n}">${linea(ICONOS[i])}</a>` : `<span role="img" aria-label="${n}">${linea(ICONOS[i])}</span>`).join('')}</nav>`;
