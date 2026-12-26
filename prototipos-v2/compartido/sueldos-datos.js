// Pago de sueldos de julio de 2027 (CU-16, RF-REM-08 a 10) con su asistencia y sus adelantos (RF-REM-15 a 19, RF-ASI-11, provisionales en docs/levantamiento/03-asistencia-adelantos/diseno.md). Datos inventados. Hoy = 02/08/2027 09:10. Montos en céntimos. Va después de comisiones-datos.js.
// Las comisiones salen de las mismas ventas que ven Comisiones y la app de cada vendedor. El pago de junio suma lo mismo que Finanzas anota el 2 de julio.
const DIA_PAGO = '2027-08-02';
MOD.personal.p.preparar = 'Preparar el pago de sueldos';
// Sensibles: perdonar toca el sueldo (attendance:adjust y attendance_pay:adjust); las reglas las cambia el administrador (pay_rule:edit y attendance_rule:edit)
Object.assign(MOD.personal.p, { perdonar: 'Perdonar faltas y tardanzas', asistencia: 'Cambiar las reglas de asistencia' });
PERFIL.rrhh.perms.add('personal.perdonar'); PERFIL.admin.perms.add('personal.asistencia');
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
// ---------- Reglas de asistencia: cada una empieza en un mes y no toca los que ya se enviaron o se cerraron (diseno.md §5.1) ----------
// dias = 30 o 'mes' (los días reales). descanso = qué parte de su descanso semanal pierde por cada falta. cuota = tope de cuotas de adelantos, de lo que gana en el mes. quincena = qué parte del sueldo fijo se paga el 15; 0 = no se paga quincena (H-23)
const REGLAS_ASI = [{ desde: '2027-07', dias: 30, tolera: 5, extra: 15, h2: 25, hmas: 35, descanso: 30, cuota: 50, quincena: 0 }];
const reglaAsi = (mes) => [...REGLAS_ASI].reverse().find((r) => r.desde <= mes) || REGLAS_ASI[0];
const diasDe = (mes) => new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5)), 0)).getUTCDate();
const divisor = (R, mes) => R.dias === 30 ? 30 : diasDe(mes), HORAS_DIA = 8;
// Cuánto vale cada cosa, en céntimos. Cada línea se redondea una sola vez, mitad hacia arriba (RNF-18)
const VALE = {
  tarde: (fijo, D, min) => Math.round(fijo * min / (D * HORAS_DIA * 60)), falta: (fijo, D, n) => Math.round(fijo * n / D), descanso: (fijo, D, n, R) => Math.round(fijo * n / (D * R.descanso)),
  extra: (fijo, D, dias, R) => Math.round(fijo / (D * HORAS_DIA) * dias.reduce((s, m) => s + Math.min(m, 120) / 60 * (1 + R.h2 / 100) + Math.max(0, m - 120) / 60 * (1 + R.hmas / 100), 0)),
  feriado: (fijo, D, n) => Math.round(fijo * 2 * n / D),
};
// Lo que marcó cada persona, ya revisado por su tienda. tarde y extra = [día, minutos, hora que marcó]; faltas y feriado = [día, qué pasó]; antes = lo que faltó pagar de un mes cerrado
const ASISTENCIA = { '2027-06': {}, '2027-07': {
  phuaman: { tarde: [[6, 12, '9:12'], [13, 20, '9:20'], [22, 8, '9:08']], faltas: [[19, 'No vino ni avisó']], extra: [[9, 60, '19:00'], [14, 60, '19:00'], [24, 60, '19:00']] },
  rdiaz: { extra: [[7, 120, '20:00'], [8, 120, '20:00'], [14, 120, '20:00'], [15, 120, '20:00']] },
  drojas: { tarde: [[10, 14, '10:14'], [17, 9, '10:09']] },
  jramos: { feriado: [[28, 'Fiestas Patrias']] },
  nvega: { antes: [['2027-06', [120], 'Horas extra del 29 de junio']] },
} };
// Cuotas de adelantos de sueldo (RF-REM-17): qué cuota toca, de cuántas, cuánto y de qué adelanto
const CUOTAS = { '2027-06': {}, '2027-07': { phuaman: { n: 1, de: 2, monto: 20000, total: 40000, dado: '2027-07-12' }, lvargas: { n: 1, de: 3, monto: 15000, total: 45000, dado: '2027-07-05' } } };
// Quincenas ya pagadas: { mes: { persona: monto } }. Solo se descuenta de fin de mes lo que se marcó como pagado. SIN_QUINCENA = quien prefiere todo a fin de mes
const DIA_QUINCENA = 15, QUINCENAS = {}, SIN_QUINCENA = new Set();
// Parte del fijo; no la lleva quien gana solo comisión ni quien entró después del 15
const quincenaDe = (q, mes) => !q.fijo || SIN_QUINCENA.has(q.id) || (q.entro && q.entro > `${mes}-${DIA_QUINCENA}`) ? 0 : Math.round(q.fijo * reglaAsi(mes).quincena / 100);
// Lo perdonado o cambiado, unido a su línea: nada se borra. { min } perdona minutos, { todo } todo y { monto } fija lo que se descuenta
const PERDONES = { '2027-06': {}, '2027-07': {} };
// Lo que se suma o se descuenta a mano, siempre con su motivo: [monto, motivo]
const AJUSTES = { '2027-07': { ktorres: [[8000, 'Movilidad']] }, '2027-06': {} };
// Las líneas que salen solas de la asistencia: [clave, nombre, calculado, queda, detalle]. Lo que se descuenta nunca pasa del sueldo fijo; quien gana solo comisión no tiene de qué descontar
function lineasDe(q, mes, fijo) {
  const a = ASISTENCIA[mes][q.id] || {}, R = reglaAsi(mes), D = divisor(R, mes), P = PERDONES[mes][q.id] || {}, xs = [];
  const pon = (k, n, sin, con, mas) => { const p = P[k]; xs.push({ k, n, sin, queda: !p ? sin : p.todo ? 0 : 'monto' in p ? -Math.min(p.monto, -sin) : con(p.min), p, ...mas }); };
  const tarde = (a.tarde || []).filter(([, m]) => m > R.tolera), ex = (a.extra || []).filter(([, m]) => m >= R.extra), min = tarde.reduce((s, [, m]) => s + m, 0), nf = (a.faltas || []).length, suelta = Math.min(1, fijo / (VALE.tarde(q.fijo, D, min) + VALE.falta(q.fijo, D, nf) + VALE.descanso(q.fijo, D, nf, R) || 1)), tope = (c) => -Math.floor(c * suelta);
  if (min && q.fijo) pon('tarde', 'Tardanzas', tope(VALE.tarde(q.fijo, D, min)), (p) => tope(VALE.tarde(q.fijo, D, Math.max(0, min - p))), { min, dias: tarde });
  if (nf && q.fijo) pon('faltas', nf > 1 ? 'Faltas' : 'Falta', tope(VALE.falta(q.fijo, D, nf) + VALE.descanso(q.fijo, D, nf, R)), null, { dias: a.faltas, descanso: VALE.descanso(q.fijo, D, nf, R) });
  // solo comisión: el contador todavía no define cómo se pagan sus horas extra, así que el monto se pone a mano
  if (ex.length) { pon('extra', 'Horas extra', q.fijo ? VALE.extra(q.fijo, D, ex.map(([, m]) => m), R) : 0, null, { horas: ex.reduce((s, [, m]) => s + m, 0) / 60, dias: ex, sinMonto: !q.fijo && !a.monto, motivo: a.motivo }); if (!q.fijo && a.monto) xs[xs.length - 1].queda = a.monto; }
  if (a.feriado) pon('feriado', 'Feriado trabajado', VALE.feriado(q.fijo, D, a.feriado.length), null, { dias: a.feriado });
  (a.antes || []).forEach(([m, dias, n]) => pon('antes', n, VALE.extra(q.fijo, divisor(R, m), dias, R), null, { de: m }));
  return xs;
}
// bruto = fijo por días + asistencia + comisiones + premio de la meta − devoluciones + ajustes; se paga el bruto menos la quincena ya pagada y la cuota del adelanto. La tienda no agrega nada para llegar al sueldo mínimo (RN-19)
function pagoDe(q, mes) {
  const total = diasDe(mes), D = divisor(reglaAsi(mes), mes), dias = q.entro && q.entro.startsWith(mes) ? total - Number(q.entro.slice(8)) + 1 : total, c = VENDE[q.id] ? cuentas(q.id, mes) : null;
  const fijo = dias < total ? Math.min(q.fijo, Math.round(q.fijo * dias / D)) : q.fijo, dev = c ? c.dev : 0, comision = c ? c.gano - c.dev : 0, premio = c ? c.premio : 0, aj = AJUSTES[mes][q.id] || [], asi = lineasDe(q, mes, fijo);
  const faltan = c ? c.xs.filter((v) => v.est === 'espera') : [], suma = (xs) => xs.reduce((s, n) => s + n, 0), bruto = fijo + comision + premio + dev + suma(asi.map((x) => x.queda)) + suma(aj.map(([m]) => m));
  const quincena = Math.min(Math.max(0, bruto), (QUINCENAS[mes] || {})[q.id] || 0), cu = CUOTAS[mes][q.id], cuota = cu ? Math.min(cu.monto, bruto - quincena, Math.max(0, Math.floor(bruto * reglaAsi(mes).cuota / 100))) : 0, partes = [comision, premio, dev, ...asi.map((x) => x.queda), ...aj.map(([m]) => m), -cuota];
  return { ...q, c, dias, total, fijo, dev, comision, premio, aj, asi, faltan, bruto, cu, cuota, quincena, mas: suma(partes.filter((n) => n > 0)), menos: suma(partes.filter((n) => n < 0)), pago: bruto - quincena - cuota };
}
const pagosDe = (mes, t = '') => PAGOS.filter((q) => (!t || q.t === t) && (!q.entro || q.entro.slice(0, 7) <= mes)).map((q) => pagoDe(q, mes));
