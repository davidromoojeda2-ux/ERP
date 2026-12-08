// Piezas de app-garantia, app-comisiones, app-proyecciones y app-pin. Cada perfil ve solo sus módulos (RN-23).
const ICOM = {
  vender: ['Vender', 'app-mis-leads.html?vista=cobro-duda', '<path d="M4 7h16l-1.5 12h-13z"/><path d="M9 7a3 3 0 0 1 6 0"/>'],
  leads: ['Leads', 'app-mis-leads.html', '<path d="M3 4H21V17H11L6 21V17H3Z"/>'],
  inventario: ['Inventario', '', '<path d="M3 8l9-5 9 5v10l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v10"/>'],
  garantias: ['Garantías', 'app-garantia.html', '<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>'],
  comisiones: ['Comisiones', 'app-comisiones.html', '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.6-.6-3-1.6M12 6v2M12 16v2"/>'],
  proyecciones: ['Proyecciones', 'app-proyecciones.html', '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],
  cuenta: ['Mi cuenta', 'app-acceso.html?vista=mi-cuenta', '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'],
};
const menuApp = (ms, on) => `<nav class="nav" aria-label="Módulos">${ms.split(' ').map((k) => { const [t, h, d] = ICOM[k], x = `<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${d}</svg>${t}`; return h ? `<a href="${h}"${k === on ? ' class="on" aria-current="page"' : ''}>${x}</a>` : `<span>${x}</span>`; }).join('')}</nav>`;
const barraTel = (h, sinRed) => `<div class="status"><span>${h}</span><span>${sinRed ? 'Sin internet&emsp;' : 'Wi-Fi '}82 %</span></div>`;
const avisoTel = (t) => `<div class="banner banner--ate" role="status"><p>${t}</p></div>`;
const atras = (v, t) => `<div class="atras"><a class="icob" href="?vista=${v}" aria-label="Volver">${trazo('<path d="M30 10L16 24L30 38"/>')}</a>${t}</div>`;
const btn = (t, v, clase = 'pri', extra = '') => `<button class="btn btn--${clase}" type="button"${v ? ` data-ir="${v}"` : ''} ${extra}>${t}</button>`;
const credencial = (n, clase = '', extra = '') => { const t = extra ? 'button' : 'span'; return `<${t} class="fotoc ${clase}" ${extra}>${retrato(n)}<b>${n.split(' ')[0]}</b></${t}>`; };
