// Pago de sueldos de julio de 2027 (CU-16, RF-REM-08 a 10). Datos inventados. Hoy = 02/08/2027 09:10. Montos en céntimos. Va después de comisiones-datos.js.
// Las comisiones salen de las mismas ventas que ven Comisiones y la app de cada vendedor. El pago de junio suma lo mismo que Finanzas anota el 2 de julio.
const DIA_PAGO = '2027-08-02';
MOD.personal.p.preparar = 'Preparar el pago de sueldos';
['personal.aprobar'].forEach((a) => PERFIL.gerente.perms.add(a));
Object.assign(CARAS, {
  'Raúl Díaz': ['#B57C55', 'corto', '#1F1613', 'etiqueta-suave'], 'Pedro Huamán': ['#A87049', 'corto', '#1F1613', 'cobalto-suave'], 'Jorge Ramos': ['#C88E64', 'rulos', '#3A241A', 'etiqueta-suave', 1],
  'Hugo Salas': ['#C08960', 'corto', '#3A241A', 'falla-suave', 1], 'Nora Vega': ['#D59E75', 'mono', '#2A1D17', 'grafito-suave'], 'Rosa Medina': ['#DFAC86', 'media', '#4A2E20', 'cobalto-suave'],
});
// fijo = su sueldo de un mes completo; 0 si gana solo comisión. entro = si empezó este mes, se le paga por los días que trabajó (RN-18)
const PAGOS = [
  { id: 'aquispe', cargo: 'Vendedora', fijo: 0 }, { id: 'dramos', cargo: 'Vendedor', fijo: 120000 }, { id: 'ktorres', cargo: 'Técnico', fijo: 130000 }, { id: 'lvargas', cargo: 'Cajera', fijo: 125000 },
  { id: 'mhuaman', cargo: 'Vendedor', fijo: 0 }, { id: 'pleon', n: 'Patricia León', t: 'CEN', cargo: 'Jefa de tienda', fijo: 280000 }, { id: 'rdiaz', n: 'Raúl Díaz', t: 'CEN', cargo: 'Almacenero', fijo: 125000 },
  { id: 'rsalazar', cargo: 'Vendedora', fijo: 120000 }, { id: 'drojas', cargo: 'Vendedora', fijo: 120000 }, { id: 'phuaman', n: 'Pedro Huamán', t: 'MIR', cargo: 'Almacenero', fijo: 150000 }, { id: 'jramos', n: 'Jorge Ramos', t: 'MIR', cargo: 'Comprador', fijo: 240000 },
  { id: 'bsalcedo', cargo: 'Vendedor', fijo: 120000 }, { id: 'raguilar', cargo: 'Vendedor', fijo: 113000 }, { id: 'hsalas', n: 'Hugo Salas', t: 'SIS', cargo: 'Jefe de tienda', fijo: 170000 }, { id: 'nvega', n: 'Nora Vega', t: 'SIS', cargo: 'Almacenera', fijo: 120000 },
].map((q) => ({ ...(VENDE[q.id] || {}), ...q }));
// Lo que se suma o se descuenta a mano, siempre con su motivo: [monto, motivo]
const AJUSTES = { '2027-07': { rdiaz: [[8000, 'Horas extra por el inventario']] }, '2027-06': {} };
const diasDe = (mes) => new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5)), 0)).getUTCDate();
// bruto = fijo por días + comisiones + premio de la meta − devoluciones + ajustes. La tienda no agrega nada para llegar al sueldo mínimo (RN-19)
function pagoDe(q, mes) {
  const total = diasDe(mes), dias = q.entro && q.entro.startsWith(mes) ? total - Number(q.entro.slice(8)) + 1 : total, c = VENDE[q.id] ? cuentas(q.id, mes) : null;
  const fijo = Math.round(q.fijo * dias / total), dev = c ? c.dev : 0, comision = c ? c.gano - c.dev : 0, premio = c ? c.premio : 0, aj = AJUSTES[mes][q.id] || [];
  const faltan = c ? c.xs.filter((v) => v.est === 'espera') : [];
  return { ...q, c, dias, total, fijo, dev, comision, premio, aj, faltan, variable: comision + premio + dev, pago: fijo + comision + premio + dev + aj.reduce((s, [m]) => s + m, 0) };
}
const pagosDe = (mes, t = '') => PAGOS.filter((q) => (!t || q.t === t) && (!q.entro || q.entro.slice(0, 7) <= mes)).map((q) => pagoDe(q, mes));
