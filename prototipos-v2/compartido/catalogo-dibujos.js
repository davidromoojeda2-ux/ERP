// Dibujos de los productos. En una fila, línea oscura sobre gris claro (base.css, .ico).
// Cada categoría principal tiene su color (styles.css, --placa-*), solo para las piezas grandes y siempre con dibujo y nombre.
const TRAZOS = {
  cel: '<rect x="14" y="5" width="20" height="38" rx="4"/><rect x="18" y="9" width="8" height="8" rx="2"/>',
  lap: '<rect x="10" y="11" width="28" height="20" rx="2"/><path d="M5 35H43L40 39H8Z"/>',
  mon: '<rect x="6" y="9" width="36" height="23" rx="2"/><path d="M24 32V40M16 40H32"/>',
  car: '<rect x="13" y="15" width="22" height="20" rx="4"/><path d="M19 15V7M29 15V7M24 35V43"/>',
  fun: '<rect x="12" y="5" width="24" height="38" rx="6"/><circle cx="24" cy="23" r="6"/><path d="M24 33V37"/>',
  mou: '<rect x="14" y="6" width="20" height="36" rx="10"/><path d="M24 6V19M14 19H34"/>',
  dif: '<path d="M10 28V24A14 14 0 0 1 38 24V28"/><rect x="6" y="27" width="8" height="13" rx="3"/><rect x="34" y="27" width="8" height="13" rx="3"/>',
  par: '<rect x="12" y="5" width="24" height="38" rx="5"/><circle cx="24" cy="29" r="7"/><circle cx="24" cy="14" r="2.5"/>',
};
Object.assign(TRAZOS, { comp: TRAZOS.lap, acc: TRAZOS.car, aud: TRAZOS.dif });
const raizDe = (cat) => CAT[cat].padre || cat;
const dibujo = (cat) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[cat]}</svg>`;
const ico = (cat, clase = '') => `<span class="ico ico--${raizDe(cat)} ${clase}">${dibujo(cat)}</span>`;
