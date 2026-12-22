// Colaboradores y sus sueldos (RF-REM-01 y 02). Datos inventados. Hoy = 22/02/2027. Montos en céntimos. Usa admin.js y pos-dibujos.js.
const EL_DIA = '2027-02-22', PAGADO = '2027-01-31';          // enero ya se pagó: nada cambia hasta ese día (CU-15, 4a)
const MINIMO = 113000;                                       // sueldo mínimo legal: parámetro, lo confirma el contador (RN-19)
USUARIOS.push({ u: 'rmedina', n: 'Rosa Medina', asig: [['rrhh', '*']], mfa: true, ult: '22/02 08:50', ses: ['Chrome en Windows, oficina central'] });
Object.assign(CARAS, {
  'Pedro Huamán': ['#A87049', 'corto', '#1F1613', 'cobalto-suave'], 'Jorge Ramos': ['#C88E64', 'rulos', '#3A241A', 'etiqueta-suave', 1],
  'Rocío Salazar': ['#D59E75', 'media', '#5A3220', 'falla-suave'], 'Iván Castro': ['#B57C55', 'corto', '#4A2E20', 'grafito-suave'],
});
const CARGOS = ['Vendedor', 'Cajero', 'Técnico', 'Almacenero', 'Comprador', 'Jefe de tienda', 'Oficina'];
// Comisiones ya creadas: nombre, porcentaje, de qué se saca y montos de ejemplo. Crearlas va en «Comisiones y finanzas»
const COMISIONES = [
  { id: 'tienda', n: 'Ventas', p: 2, de: 'ventas', ej: [20000, 40000, 60000] },
  { id: 'alta', n: 'Ventas', p: 4, de: 'ventas', ej: [20000, 40000, 60000] },
  { id: 'taller', n: 'Reparaciones', p: 10, de: 'mano de obra', ej: [3000, 6000, 9000] },
];
const COMI = Object.fromEntries(COMISIONES.map((c) => [c.id, c]));
// s = sueldos, del más antiguo al más nuevo: [desde, tipo, monto fijo, comisión, quién lo puso]. falta = lo que le falta para vender
const COLABORADORES = [
  { id: 'aquispe', n: 'Andrea Quispe', doc: '71834420', t: 'CEN', cargo: 'Vendedor', todo: true, entro: '2026-08-03', vende: true, u: 'aquispe', s: [['2026-08-03', 'COMISION', 0, 'alta', 'Rosa Medina']] },
  { id: 'dramos', n: 'Diego Ramos', doc: '46120957', t: 'CEN', cargo: 'Vendedor', todo: true, entro: '2025-03-10', vende: true, u: 'dramos', s: [['2025-03-10', 'FIJO', 115000, '', 'Rosa Medina'], ['2026-01-01', 'MIXTO', 113000, 'tienda', 'Rosa Medina'], ['2026-10-01', 'MIXTO', 120000, 'tienda', 'Rosa Medina']] },
  { id: 'jramos', n: 'Jorge Ramos', doc: '40987316', t: 'MIR', cargo: 'Comprador', todo: true, entro: '2024-05-02', u: 'jramos', s: [['2024-05-02', 'FIJO', 240000, '', 'Rosa Medina']] },
  { id: 'ktorres', n: 'Kevin Torres', doc: '73550218', t: 'CEN', cargo: 'Técnico', todo: true, entro: '2025-11-17', vende: true, u: 'ktorres', s: [['2025-11-17', 'MIXTO', 130000, 'taller', 'Rosa Medina']] },
  { id: 'lvargas', n: 'Lucía Vargas', doc: '70416683', t: 'CEN', cargo: 'Cajero', todo: true, entro: '2025-06-02', vende: true, u: 'lvargas', s: [['2025-06-02', 'FIJO', 130000, '', 'Rosa Medina'], ['2027-03-01', 'MIXTO', 125000, 'tienda', 'Rosa Medina']] },
  { id: 'mhuaman', n: 'Marco Huamán', doc: '75208164', t: 'CEN', cargo: 'Vendedor', todo: false, entro: '2026-12-01', vende: true, u: 'mhuaman', falta: 'el PIN', s: [['2026-12-01', 'COMISION', 0, 'alta', 'Rosa Medina']] },
  { id: 'pleon', n: 'Patricia León', doc: '42671590', t: 'CEN', cargo: 'Jefe de tienda', todo: true, entro: '2023-09-04', u: 'pleon', s: [['2023-09-04', 'FIJO', 280000, '', 'Rosa Medina']] },
  { id: 'phuaman', n: 'Pedro Huamán', doc: '44319072', t: 'MIR', cargo: 'Almacenero', todo: true, entro: '2024-02-12', u: 'phuaman', s: [['2024-02-12', 'FIJO', 150000, '', 'Rosa Medina']] },
  { id: 'rsalazar', n: 'Rocío Salazar', doc: '76093345', t: 'MIR', cargo: 'Vendedor', todo: true, entro: '2027-02-15', vende: true, u: '', s: [] },
  { id: 'icastro', n: 'Iván Castro', doc: '48855103', t: 'SIS', cargo: 'Vendedor', todo: true, entro: '2025-04-01', salio: '2027-02-10', vende: true, u: '', s: [['2025-04-01', 'MIXTO', 113000, 'tienda', 'Rosa Medina']] },
];

// ---------- Tipos de sueldo: cada uno con su dibujo ----------
const BILLETE = (x, y, g) => `<g transform="translate(${x} ${y}) rotate(${g})"><rect width="76" height="42" rx="6" fill="var(--placa-verde)"/><rect x="5" y="5" width="66" height="32" rx="3" fill="none" stroke="var(--placa-verde-suave)" stroke-width="2"/><circle cx="38" cy="21" r="9" fill="var(--placa-verde-suave)"/></g>`;
const PARTE = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--placa-violeta)"/><g transform="translate(${x} ${y}) scale(${r / 30})" fill="none" stroke="var(--papel)" stroke-width="5" stroke-linecap="round"><path d="M10 -13L-10 13"/><circle cx="-10" cy="-9" r="5.500"/><circle cx="10" cy="9" r="5.500"/></g>`;
const TIPOS = {
  FIJO: ['Sueldo fijo', 'Lo mismo cada mes', `<rect x="22" y="14" width="66" height="66" rx="10" fill="var(--papel)" stroke="var(--grafito)" stroke-width="5"/><path d="M22 34H88" stroke="var(--grafito)" stroke-width="5"/><path d="M40 7V20M70 7V20" stroke="var(--grafito)" stroke-width="5" stroke-linecap="round"/><path d="M36 47H46M50 47H60M64 47H74M36 61H46" stroke="var(--borde)" stroke-width="6" stroke-linecap="round"/>${BILLETE(66, 50, -8)}`],
  COMISION: ['Solo comisión', 'Una parte de lo que vende', `<path d="M40 30H112L106 86H46Z" fill="var(--cobalto)"/><path d="M58 38V26A18 18 0 0 1 94 26V38" fill="none" stroke="var(--cobalto)" stroke-width="6" stroke-linecap="round"/>${PARTE(110, 62, 24)}`],
  MIXTO: ['Fijo más comisión', 'Sueldo y parte de lo que vende', `${BILLETE(0, 34, -8)}<path d="M96 43V59M88 51H104" stroke="var(--grafito)" stroke-width="6" stroke-linecap="round"/>${PARTE(135, 51, 24)}`],
};
const dibujoTipo = (k) => `<svg viewBox="0 0 160 96" aria-hidden="true">${TIPOS[k][2]}</svg>`;
