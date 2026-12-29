// Piezas de las formas suaves (base.css). Usa catalogo-dibujos.js.
const ICONOS = {
  atras: '<path d="M41 24H8M20 12L8 24L20 36"/>',
  mas: '<path d="M24 10V38M10 24H38"/>',
  menos: '<path d="M10 24H38"/>',
  hablar: '<rect x="17" y="5" width="14" height="24" rx="7"/><path d="M9 22A15 15 0 0 0 39 22M24 37V44"/>',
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
  inicio: '<path d="M7 22L24 7L41 22M12 18V41H36V18"/><path d="M20 41V29H28V41"/>',
  servicio: '<path d="M30 7A11 11 0 0 0 19 21L7 33A5.500 5.500 0 0 0 15 41L27 29A11 11 0 0 0 41 18L34 24L24 14Z"/>',
  campanas: '<path d="M7 19V29H14L34 39V9L14 19ZM14 29L17 41H23L21 32M40 19V29"/>',
  reportes: '<path d="M8 41V27M19 41V17M30 41V23M41 41V8"/>',
  persona: '<circle cx="24" cy="15" r="8"/><path d="M9 41C9 31 16 28 24 28S39 31 39 41"/>',
  buscar: '<circle cx="21" cy="21" r="13"/><path d="M31 31L41 41"/>',
  filtrar: '<path d="M7 12H41M13 24H35M20 36H28"/>',
  sol: '<circle cx="24" cy="24" r="8"/><path d="M24 5V9M24 39V43M5 24H9M39 24H43M11 11L14 14M34 34L37 37M37 11L34 14M14 34L11 37"/>',
  corazon: '<path d="M24 41L9 26A9.500 9.500 0 0 1 24 14A9.500 9.500 0 0 1 39 26Z"/>',
  pausar: '<path d="M17 10V38M31 10V38" stroke-width="5"/>',
  activar: '<path d="M15 8L38 24L15 40Z"/>',
  editar: '<path d="M8 40L10 31L32 9L39 16L17 38ZM27 14L34 21"/>',
  cerrar: '<circle cx="24" cy="24" r="17"/><path d="M18 18L30 30M30 18L18 30"/>',
  eliminar: '<path d="M8 13H40M18 13V7H30V13M12 13L14 41H34L36 13M21 21V33M27 21V33"/>',
  candado: '<rect x="10" y="21" width="28" height="21" rx="4"/><path d="M16 21V14A8 8 0 0 1 32 14V21"/>',
  fecha: '<rect x="7" y="10" width="34" height="31" rx="4"/><path d="M7 20H41M16 5V13M32 5V13"/>',
  meta: '<circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="8"/><path d="M24 24V24.1" stroke-width="5"/>',
  tienda: '<path d="M9 22V41H39V22M6 20L10 8H38L42 20ZM19 41V29H29V41"/>',
  escanear: '<path d="M6 15V7H14M34 7H42V15M42 33V41H34M14 41H6V33M15 16V32M21 16V32M27 16V32M33 16V32"/>',
  recibo: '<path d="M11 6H37V42L30.500 37L24 42L17.500 37L11 42Z"/><path d="M18 16H30M18 25H30"/>',
  catalogo: '<path d="M7 7H23L41 25A4 4 0 0 1 41 30L30 41A4 4 0 0 1 25 41L7 23Z"/><path d="M16.500 16.500V16.600" stroke-width="6"/>',
  compras: '<path d="M9 35H4V12H29V35H19M29 19H37L44 27V35H41"/><circle cx="14" cy="36" r="4.500"/><circle cx="36" cy="36" r="4.500"/>',
  cajas: '<path d="M8 22H40L43 41H5ZM12 22V8H29V22M18 15H23M14 30H34"/>',
  clientes: '<circle cx="17" cy="16" r="7"/><path d="M4 40C4 31 10 28 17 28S30 31 30 40M31 9.500A7 7 0 0 1 31 22.500M36 29C41 30.500 44 34 44 40"/>',
  finanzas: '<path d="M37 14V8H11A5 5 0 0 0 6 13V35A5 5 0 0 0 11 40H42V14H10"/><path d="M33 27V27.100" stroke-width="6"/>',
  personal: '<rect x="8" y="11" width="32" height="31" rx="5"/><path d="M19 11V5H29V11M15 36C15 32 19 31 24 31S33 32 33 36"/><circle cx="24" cy="23" r="4.500"/>',
  auditoria: '<path d="M20 42H10V6H28L37 15V19"/><path d="M17 17H25M17 25H20"/><circle cx="31" cy="31" r="7"/><path d="M36 36L42 42"/>',
  usuarios: '<circle cx="20" cy="15" r="8"/><path d="M5 41C5 31 12 28 20 28C24 28 27 29 30 31M37 29V41M31 35H43"/>',
  perfiles: '<circle cx="16" cy="32" r="9"/><path d="M22.500 25.500L41 7M33 15L39 21M27 21L31 25"/>',
  dispositivos: '<path d="M22 38H9A4 4 0 0 1 5 34V12A4 4 0 0 1 9 8H35A4 4 0 0 1 39 12V13"/><rect x="28" y="19" width="15" height="23" rx="3.500"/>',
  configuracion: '<path d="M6 14H21M35 14H42M6 34H13M27 34H42"/><circle cx="28" cy="14" r="6"/><circle cx="20" cy="34" r="6"/>',
  borrar: '<path d="M17 10H42V38H17L5 24Z"/><path d="M24 19L34 29M34 19L24 29"/>',
  sinRed: '<path d="M5 19C16 9 32 9 43 19M12 27C19 21 29 21 36 27M24 36V36.1M8 8L40 42"/>',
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
// Regla de garantía en redondo: un arco por mes; lo que queda (de 0 a 1) se pinta desde arriba con el color --q
const anilloMeses = (cat, meses, queda) => {
  const hueco = 1.1, parte = 100 / meses;
  const arco = (clase, desde, largo) => `<circle class="${clase}" cx="112" cy="112" r="97" pathLength="100" stroke-dasharray="${largo.toFixed(2)} 100" transform="rotate(${(desde * 3.6 - 90).toFixed(2)} 112 112)"/>`;
  let s = '';
  for (let m = 0; m < meses; m += 1) {
    const a = m * parte + hueco / 2, largo = parte - hueco, va = Math.min(largo, queda * 100 - m * parte);
    s += arco('mes', a, largo) + (va > 0 ? arco('queda', a, va) : '');
  }
  return `<div class="anillo"><svg viewBox="0 0 224 224" aria-hidden="true">${s}</svg><span class="retrato">${foto(cat)}</span></div>`;
};

// Cada quien ve solo los módulos que tiene asignados (RN-23)
const MODULOS_APP = [['vender', 'Vender', 'app-mis-leads.html?vista=cobro-duda'], ['leads', 'Leads', 'app-mis-leads.html?vista=inicio'], ['inventario', 'Inventario', 'app-inventario.html'], ['garantias', 'Garantías', 'app-garantia.html'], ['comisiones', 'Comisiones', 'app-comisiones.html'], ['asistencia', 'Asistencia', 'app-mi-asistencia.html']];
ICONOS.asistencia = ICONOS.hora;
const menuApp = (activo, modulos = MODULOS_APP) => `<nav class="menu" aria-label="Módulos">${modulos.map(([i, n, href]) => i === activo ? `<a class="on" href="${href}" aria-current="page">${n}</a>` : href ? `<a href="${href}" aria-label="${n}">${linea(ICONOS[i])}</a>` : `<span role="img" aria-label="${n}">${linea(ICONOS[i])}</span>`).join('')}</nav>`;
// Teclado del PIN. otro: lo que va a la izquierda del cero
const teclasPin = (otro) => `${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button class="key" type="button" data-n="${n}">${n}</button>`).join('')}<button class="key key--otro" type="button" data-otro-pin>${otro}</button><button class="key" type="button" data-n="0">0</button><button class="key key--otro" type="button" data-n="b" aria-label="Borrar">${linea(ICONOS.borrar)}</button>`;
// PIN de 6 números: con las teclas o con el teclado. alCompletar(pin) decide; si deja los puntos en rojo (.dots--falla), siguen así hasta la próxima tecla
const facil = (v) => /^(\d)\1+$/.test(v) || '01234567890'.includes(v) || '09876543210'.includes(v);
function usarPin(puntos, teclas, alCompletar, alOtro) {
  let v = '', espera = false;
  const pintar = () => { [...puntos.children].forEach((i, k) => i.classList.toggle('on', k < v.length)); puntos.setAttribute('role', 'img'); puntos.setAttribute('aria-label', `${v.length} de 6 números escritos`); };
  const poner = (n) => {
    if (espera || !teclas.offsetParent) return;
    puntos.classList.remove('dots--falla');
    v = n === 'b' ? v.slice(0, -1) : v + n; pintar();
    if (v.length < 6) return;
    espera = true;                                         // se alcanza a ver el último punto
    setTimeout(() => { const pin = v; v = ''; espera = false; alCompletar(pin); if (!puntos.classList.contains('dots--falla')) pintar(); }, 180);
  };
  teclas.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if ('otroPin' in b.dataset) alOtro(); else poner(b.dataset.n); });
  document.addEventListener('keydown', (e) => { if (e.ctrlKey || e.altKey || e.metaKey || e.target.matches('input')) return; if (/^\d$/.test(e.key)) poner(e.key); else if (e.key === 'Backspace') poner('b'); });
}
// Código en casillas: avanza solo, regresa al borrar y acepta pegar
function ponerCasillas(c, n, sobra, cada, atributos = '') {
  c.innerHTML = Array.from({ length: n }, (_, i) => `<input type="text" maxlength="1" autocomplete="${i ? 'off' : 'one-time-code'}" aria-label="${cada} ${i + 1} de ${n}" ${atributos}>`).join('');
  const xs = [...c.querySelectorAll('input')], limpio = (t) => t.replace(sobra, '').toUpperCase();
  c.addEventListener('input', (e) => { e.target.value = limpio(e.target.value); if (e.target.value) xs[xs.indexOf(e.target) + 1]?.focus(); });
  c.addEventListener('keydown', (e) => { if (e.key === 'Backspace' && !e.target.value) xs[xs.indexOf(e.target) - 1]?.focus(); });
  c.addEventListener('paste', (e) => { e.preventDefault(); const t = [...limpio(e.clipboardData.getData('text'))].slice(0, n); t.forEach((d, i) => { xs[i].value = d; }); if (t.length) xs[t.length - 1].dispatchEvent(new Event('input', { bubbles: true })); });
}
// Los módulos con pantalla llevan enlace
const MODULOS_WEB = [['inicio', 'Inicio'], ['inventario', 'Inventario', 'web-inventario.html'], ['vender', 'Ventas y caja'], ['garantias', 'Garantías', 'web-garantias.html'], ['servicio', 'Servicio técnico', 'web-servicio.html'], ['reportes', 'Reportes']];
// Riel del ERP web. El módulo sin pantalla en el prototipo va sin enlace
const piezaRiel = (i, n, href, on) => href ? `<a href="${href}" aria-label="${n}" data-nombre="${n}"${on ? ' class="on" aria-current="page"' : ''}>${linea(ICONOS[i])}</a>` : `<span role="img" aria-label="${n}" data-nombre="${n}"${on ? ' class="on"' : ''}>${linea(ICONOS[i])}</span>`;
const marcaRiel = (donde = '') => `<span class="riel__marca" role="img" aria-label="Tech Solutions${donde && `, ${donde}`}"${donde && ` data-nombre="${donde}"`}><svg viewBox="0 0 200 200" width="30" height="30" aria-hidden="true"><g transform="translate(-7 -4)"><rect x="70" y="20" width="88" height="176" rx="22" fill="currentColor"/><rect x="56" y="12" width="88" height="176" rx="22" fill="currentColor" stroke="var(--grafito-suave)" stroke-width="8" paint-order="stroke"/><rect x="65" y="21" width="70" height="158" rx="13" fill="var(--etiqueta)"/><rect x="90" y="29" width="20" height="7" rx="3.5" fill="currentColor"/><rect x="84" y="166" width="32" height="6" rx="3" fill="currentColor"/></g></svg></span>`;
const yoRiel = (yo, href) => piezaRiel('persona', yo, href).replace(/^<(a|span)/, '<$1 class="riel__yo"');
// modulos: [icono, nombre, enlace]
const rielWeb = (activo, modulos, yo, donde) => `<nav class="riel" aria-label="Módulos">${marcaRiel(donde)}${modulos.map(([i, n, href]) => piezaRiel(i, n, href, i === activo)).join('')}${yoRiel(yo)}</nav>`;

// ---------- Campos en rojo y botón apagado (docs/04, «Formas suaves», regla 8) ----------
// data-pide="Escribe el motivo." en un campo (o en su grupo de opciones): lo que se dice si queda vacío.
// data-formato="correo": la regla que debe cumplir lo escrito. Un campo opcional solo lleva la suya.
// El botón que guarda sigue apagado mientras algo falte o esté mal. Lo que falla sale en rojo al dejar el campo; si tocan el botón apagado, todo lo que falta.
const FORMA_CAMPO = {                                      // cada una devuelve la frase, o '' si está bien
  nombre: (t) => /[^\p{L}\s'’.-]/u.test(t) ? 'Usa solo letras.' : t.split(/\s+/).length < 2 ? 'Escribe el nombre y el apellido.' : '',
  titulo: (t) => /\p{L}/u.test(t) ? '' : 'Escribe un nombre con letras.',
  usuario: (t) => /[^A-Za-z0-9.-]/.test(t) ? 'Usa letras sin tilde, números, punto o guion, sin espacios.' : t.length < 3 ? 'Usa 3 letras o más.' : t.length > 30 ? 'Usa 30 letras como máximo.' : '',
  correo: (t) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t) ? 'Escribe el correo completo, como ana@ejemplo.pe.' : t.length > 254 ? 'Ese correo es muy largo.' : '',
  celular: (t) => /^9\d{8}$/.test(t.replace(/\s/g, '')) ? '' : 'El celular tiene 9 números y empieza con 9.',
  dni: (t) => /^\d{8}$/.test(t) ? '' : 'El DNI tiene 8 números.',
  documento: (t) => /^[A-Za-z0-9]{6,12}$/.test(t) ? '' : 'Usa de 6 a 12 letras o números, sin espacios.',
  direccion: (t) => t.length > 5 ? '' : 'Escribe la calle y el número.',
};
const AVISOS = new WeakMap();
let nAviso = 0;
function marcarCampo(c, texto) {
  const pie = c.matches('.dialog__acts');                  // aviso de toda la ventana, sin campo que marcar
  let a = AVISOS.get(c);
  if (!a && texto) {
    a = document.createElement('span'); a.className = 'aviso-campo'; a.id = `aviso-${nAviso += 1}`; a.setAttribute('role', 'alert');
    const fila = pie ? c : c.closest('.escribe, .turno__f'), campo = c.closest('.campo');
    if (fila) fila.before(a); else if (campo) campo.append(a); else c.after(a);
    AVISOS.set(c, a);
    if (!pie) c.setAttribute('aria-describedby', `${c.getAttribute('aria-describedby') || ''} ${a.id}`.trim());
  }
  if (a) { if (a.textContent !== texto) a.textContent = texto; a.hidden = !texto; }
  if (pie) return;
  if (texto) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid');
}
const deEscribir = (c) => c.matches('input, select, textarea, [data-codigo]');
const vacioCampo = (c) => c.matches('input, select, textarea') ? !c.value.trim()
  : c.matches('[data-codigo]') ? [...c.querySelectorAll('input')].some((i) => !i.value)
    : !c.querySelector(':checked');
function problemaCampo(c) {
  if (!c.offsetParent) return '';
  if (vacioCampo(c)) return c.dataset.pide || '';
  return c.dataset.formato ? FORMA_CAMPO[c.dataset.formato](c.value.trim()) : '';
}
// mas: [[campo, frase o '']] con las reglas que dependen de otros datos, o una frase para toda la ventana
function problemasDe(raiz, mas = []) {
  const general = typeof mas === 'string' ? mas : '', xs = new Map([...raiz.querySelectorAll('[data-pide], [data-formato]')].map((c) => [c, general ? '' : problemaCampo(c)]));
  if (!general) mas.forEach(([s, t]) => { const c = typeof s === 'string' ? raiz.querySelector(s) : s; if (c && !xs.get(c)) xs.set(c, t); });
  return { general, xs, hay: !!general || [...xs.values()].some(Boolean) };
}
// Marca todo lo que falta y lleva el cursor al primero. Devuelve si se puede guardar
function revisarCampos(raiz, mas) {
  const { general, xs, hay } = problemasDe(raiz, mas), pie = raiz.querySelector('.dialog__acts');
  xs.forEach((t, c) => marcarCampo(c, t));
  if (pie) marcarCampo(pie, general);
  const [mal] = [...xs].filter(([, t]) => t).map(([c]) => c).sort((a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
  if (mal) (mal.matches('input, select, textarea') ? mal : mal.matches('[data-codigo]') ? [...mal.querySelectorAll('input')].find((i) => !i.value) : mal.querySelector(':checked') || mal.querySelector('input') || mal.querySelector('button'))?.focus();
  return !hay;
}
// Botón apagado que todavía se puede tocar: así dice qué falta
const apagar = (b, si) => { if (si) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); };
const GUARDIAS = new Set(), EDITADOS = new WeakSet(), DEJADOS = new WeakSet();
const ponerBoton = (g) => { if (g.boton.offsetParent) apagar(g.boton, problemasDe(g.raiz, g.mas()).hay); };
const ponerBotones = () => GUARDIAS.forEach((g) => { if (g.boton.isConnected) ponerBoton(g); else GUARDIAS.delete(g); });
// Desde aquí el botón depende de los campos de raiz y de las reglas de mas()
function vigilar(raiz, boton, mas = () => []) {
  GUARDIAS.forEach((g) => { if (g.boton === boton || !g.boton.isConnected) GUARDIAS.delete(g); });
  const g = { raiz, boton, mas }; GUARDIAS.add(g); ponerBoton(g);
}
const guardiaDe = (el) => [...GUARDIAS].find((g) => g.raiz.isConnected && g.raiz.contains(el));
const campoDe = (el, xs) => [...xs.keys()].find((c) => c.contains(el));
document.addEventListener('input', (e) => {
  const g = guardiaDe(e.target);
  if (g) {
    const { xs } = problemasDe(g.raiz, g.mas()), c = campoDe(e.target, xs), pie = g.raiz.querySelector('.dialog__acts');
    if (c) { EDITADOS.add(c); if (!deEscribir(c)) marcarCampo(c, xs.get(c)); }
    xs.forEach((t, x) => { if (x.getAttribute('aria-invalid') === 'true' || (x !== c && DEJADOS.has(x))) marcarCampo(x, t); });      // al corregir, el rojo se quita o dice lo que todavía falta
    if (pie && AVISOS.has(pie)) marcarCampo(pie, '');
  }
  setTimeout(ponerBotones);                                // después de lo que cambie la página
});
['change', 'click'].forEach((t) => document.addEventListener(t, () => setTimeout(ponerBotones)));
// Al dejar un campo que se llenó mal sale su frase. Si lo dejó por tocar un botón, espera al toque: la ventana no se mueve bajo el dedo
let tocando = false;
document.addEventListener('pointerdown', () => { tocando = true; }, true);
['pointerup', 'pointercancel'].forEach((t) => document.addEventListener(t, () => setTimeout(() => { tocando = false; }), true));
const trasToque = (fn) => { if (tocando) setTimeout(() => trasToque(fn), 30); else fn(); };
document.addEventListener('focusout', (e) => {
  const g = guardiaDe(e.target); if (!g) return;
  const c = campoDe(e.target, problemasDe(g.raiz, g.mas()).xs);
  if (!c || !EDITADOS.has(c) || c.contains(e.relatedTarget)) return;
  DEJADOS.add(c);
  trasToque(() => { if (c.isConnected && c.offsetParent) marcarCampo(c, problemasDe(g.raiz, g.mas()).xs.get(c) || ''); });
});
document.addEventListener('click', (e) => {
  const g = [...GUARDIAS].find((x) => x.boton.contains(e.target));
  if (g && !revisarCampos(g.raiz, g.mas())) { e.preventDefault(); e.stopImmediatePropagation(); ponerBoton(g); }
}, true);
// data-revisa: botón que depende solo de los campos de su formulario
document.addEventListener('DOMContentLoaded', () => { document.querySelectorAll('[data-revisa]').forEach((b) => vigilar(b.closest('.dialog, form, section'), b)); ponerBotones(); });
