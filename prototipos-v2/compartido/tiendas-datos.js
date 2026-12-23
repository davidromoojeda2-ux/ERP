// Datos de ejemplo de Tiendas y almacenes (RF-INV-01). Usa admin.js, catalogo-datos.js, base.js e inventario-datos.js. Hoy = 22/02/2027.
// Lo que hay en la tienda y en el depósito sale de Inventario; quién trabaja en cada una, de Usuarios. Lo demás es inventado.
const EL_DIA = '2027-02-22';
Object.assign(ICONOS, {
  mermas: '<path d="M24 44L6 34V15L15 10M24 44L42 34V15L33 10M24 44V27L6 15M24 27L42 15M24 5L20 12L27 15L23 21"/>',
  horario: ICONOS.hora,
});
// Tipo de almacén (warehouse.kind): nombre, para qué sirve, dibujo y color
const TIPOS_ALM = {
  TIENDA: ['Tienda', 'A la vista, listo para vender', 'tienda', 'placa-verde'],
  DEPOSITO: ['Depósito', 'Guardado, también se vende', 'inventario', 'placa-petroleo'],
  SERVICIO_TECNICO: ['Servicio técnico', 'Repuestos para las reparaciones', 'servicio', 'placa-violeta'],
  MERMAS: ['Mermas', 'Dañado o perdido, no se vende', 'mermas', 'placa-cobre'],
};
// Días que se atienden igual: [nombre, abre, cierra]; sin hora, ese día no abre
const DIAS = ['Lunes a viernes', 'Sábado', 'Domingo'];
const cuantoHay = (k) => VARIANTES.reduce(([t, d], x) => { const n = hay(x, k), dep = enDeposito(n); return [t + n - dep, d + dep]; }, [0, 0]);
const [CEN_T, CEN_D] = cuantoHay('CEN'), [MIR_T, MIR_D] = cuantoHay('MIR'), [SIS_T, SIS_D] = cuantoHay('SIS');
// alm: { id, tipo, n, u = unidades, sin = desde cuándo no se usa }. pend: cajas abiertas, separaciones por recoger y reparaciones por entregar
const LOCALES = [
  { id: 'CEN', n: 'Centro', dir: 'Av. Garcilaso de la Vega 1251, Lima', tel: '014331850', color: 'placa-cobre', hor: [['10:00', '20:00'], ['10:00', '20:00'], null], pend: [1, 1, 4],
    alm: [{ id: 'cen-t', tipo: 'TIENDA', n: 'Tienda', u: CEN_T }, { id: 'cen-d', tipo: 'DEPOSITO', n: 'Depósito', u: CEN_D }, { id: 'cen-s', tipo: 'SERVICIO_TECNICO', n: 'Servicio técnico', u: 26 }, { id: 'cen-m', tipo: 'MERMAS', n: 'Mermas', u: 3 }] },
  { id: 'MIR', n: 'Miraflores', dir: 'Av. José Larco 812, Miraflores', tel: '986412705', color: 'placa-petroleo', hor: [['10:00', '21:00'], ['10:00', '21:00'], ['11:00', '20:00']], pend: [1, 2, 3],
    alm: [{ id: 'mir-t', tipo: 'TIENDA', n: 'Tienda', u: MIR_T }, { id: 'mir-d', tipo: 'DEPOSITO', n: 'Depósito', u: MIR_D }, { id: 'mir-s', tipo: 'SERVICIO_TECNICO', n: 'Servicio técnico', u: 9 }] },
  { id: 'SIS', n: 'San Isidro', dir: 'Calle Las Begonias 475, San Isidro', tel: '986412718', color: 'placa-violeta', hor: [['10:00', '21:00'], ['10:00', '21:00'], ['10:00', '21:00']], pend: [0, 0, 0],
    alm: [{ id: 'sis-t', tipo: 'TIENDA', n: 'Tienda', u: SIS_T }, { id: 'sis-d', tipo: 'DEPOSITO', n: 'Depósito', u: SIS_D }, { id: 'sis-c', tipo: 'DEPOSITO', n: 'Depósito de la cochera', u: 0, sin: '2026-11-30' }] },
  { id: 'SUR', n: 'Surquillo', dir: 'Av. Angamos Este 1420, Surquillo', tel: '986412733', color: 'placa-verde', hor: [['10:00', '20:00'], ['10:00', '20:00'], null], pend: [0, 0, 0], cerro: '2027-01-31', porque: 'Terminó el contrato',
    alm: [{ id: 'sur-t', tipo: 'TIENDA', n: 'Tienda', u: 0 }, { id: 'sur-d', tipo: 'DEPOSITO', n: 'Depósito', u: 0 }] },
];
// Quién tiene una tienda asignada (el Administrador entra a todas y no cuenta)
const trabajan = (k) => USUARIOS.filter((x) => x.asig.some(([, s]) => s.split(' ').includes(k)));
// Traslados que salen de la tienda o que llegan a ella y todavía no se recibieron
const enCamino2 = (k) => TRASLADOS.filter((t) => t.est !== 'RECIBIDA' && (t.de === k || t.a === k)).length;

// Fachada: el letrero lleva el nombre de la tienda; cerrada, con la cortina abajo
function fachada(t, conNombre = false) {
  const c = `var(--${t.cerro ? 'contorno' : t.color})`, n = (t.n || '').trim(), toldo = Array.from({ length: 8 }, (_, i) => `<path d="M${16 + i * 26} 56H${42 + i * 26}V74A13 13 0 0 1 ${16 + i * 26} 74Z" fill="${i % 2 ? 'var(--papel)' : c}"/>`).join('');
  const local = t.cerro ? `<rect x="28" y="70" width="184" height="80" fill="var(--anulada)"/>${[84, 98, 112, 126, 140].map((y) => `<path d="M28 ${y}H212" stroke="var(--borde)" stroke-width="3"/>`).join('')}<rect x="108" y="138" width="24" height="7" rx="3.5" fill="var(--contorno)"/>`
    : `<rect x="28" y="70" width="118" height="68" fill="var(--etiqueta-suave)"/><path d="M28 122H146" stroke="${c}" stroke-width="4"/><g fill="var(--grafito)"><rect x="42" y="92" width="16" height="30" rx="3"/><rect x="64" y="98" width="14" height="24" rx="3"/><rect x="92" y="96" width="38" height="24" rx="3"/><rect x="86" y="118" width="50" height="4" rx="2"/></g><g fill="var(--papel)"><rect x="45" y="95" width="10" height="22"/><rect x="67" y="101" width="8" height="17"/><rect x="95" y="99" width="32" height="17"/></g>
      <rect x="158" y="80" width="46" height="70" fill="${c}"/><rect x="164" y="86" width="34" height="50" fill="var(--etiqueta-suave)"/><circle cx="168" cy="118" r="3" fill="var(--tinta)"/>`;
  // Las letras se achican para que el nombre quepa en el letrero
  const letra = Math.min(24, 330 / Math.max(n.length, 1));
  return `<svg class="fachada" viewBox="0 0 240 160" aria-hidden="true"><rect x="16" y="14" width="208" height="136" rx="6" fill="var(--papel)" stroke="var(--borde)" stroke-width="2"/>${local}<rect x="16" y="14" width="208" height="42" rx="6" fill="${c}"/><rect x="16" y="46" width="208" height="10" fill="${c}"/>${conNombre ? `<text x="120" y="${35 + letra * .35}" text-anchor="middle" font-size="${letra.toFixed(1)}" font-weight="600" fill="var(--papel)">${esc(n || 'Tu tienda')}</text>` : '<path d="M64 35H176" stroke="var(--papel)" stroke-width="9" stroke-linecap="round"/>'}${t.cerro ? '' : toldo}<path d="M4 151H236" stroke="var(--contorno)" stroke-width="3" stroke-linecap="round"/></svg>`;
}
