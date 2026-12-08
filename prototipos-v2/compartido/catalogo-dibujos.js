// Dibujos de web-catalogo.html. Misma línea que la placa del ingreso: trazo blanco sobre un color de placa.
// Cada categoría principal tiene su color (styles.css, --placa-*); el color siempre va con dibujo y nombre.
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

// Ilustración grande. tipo: 'vacia' (equipos por llenar), 'nada' (búsqueda), 'hoja' (Excel) o 'listo'
function placa(tipo) {
  const equipo = (cat, x, y) => `<g transform="translate(${x} ${y})">${tipo === 'vacia' ? '<rect width="120" height="120" rx="6" class="hueco"/>' : `<rect width="120" height="120" rx="6" class="pieza pieza--${raizDe(cat)}"/><g transform="translate(16 16) scale(1.83)" class="trazo">${TRAZOS[cat]}</g>`}</g>`;
  const papel = '<rect x="185" y="240" width="150" height="210" rx="3" fill="#FFFFFF"/>';
  const etq = `${papel}<circle cx="260" cy="262" r="8" fill="#1E4D3B"/>`;
  const codigo = '<path d="M206 404V432M212 404V432M222 404V432M228 404V432M240 404V432M250 404V432M256 404V432M268 404V432M278 404V432M284 404V432M296 404V432M306 404V432M312 404V432" stroke="#1A2421" stroke-width="4" fill="none"/>';
  const centro = {
    vacia: `${etq}<path d="M206 300H314M206 322H270M206 366H314M206 418H314" class="guion"/>`,
    nada: `${etq}<path d="M206 418H314" class="guion"/><circle cx="252" cy="334" r="34" class="lupa"/><path d="M277 359L306 388" class="lupa"/>`,
    hoja: `${papel}<rect x="185" y="240" width="150" height="34" rx="3" fill="#DCEBE2"/><path d="M185 274H335M185 309H335M185 344H335M185 379H335M185 414H335M225 240V450M285 240V450" stroke="#1E4D3B" stroke-width="2" fill="none"/>`,
    listo: `${etq}${codigo}<path d="M222 336L250 364L302 308" stroke="#1E4D3B" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  }[tipo];
  return `<svg class="placa" viewBox="0 0 520 700" preserveAspectRatio="xMinYMid meet" aria-hidden="true">
    <g class="pista"><path d="M215 240V140L195 120H160M305 240V140L325 120H360M215 450V560L195 580H160M305 450V560L325 580H360M240 240V77M280 240V107M240 450V613M280 450V583M335 330H430L460 360V423M335 355H415L430 370V393M185 375H110L80 405V443M185 400H130L110 420V433"/>
    <circle cx="240" cy="70" r="7"/><circle cx="280" cy="100" r="7"/><circle cx="240" cy="620" r="7"/><circle cx="280" cy="590" r="7"/><circle cx="460" cy="430" r="7"/><circle cx="430" cy="400" r="7"/><circle cx="80" cy="450" r="7"/><circle cx="110" cy="440" r="7"/></g>
    <path class="viva" d="M185 345H90L50 305H0"/>${equipo('cel', 40, 60)}${equipo('lap', 360, 60)}${equipo('car', 40, 520)}${equipo('dif', 360, 520)}${centro}</svg>`;
}
