// Adelantos de sueldo (RF-REM-17, provisional en docs/levantamiento/03-asistencia-adelantos/diseno.md §5.6). Datos inventados. Hoy = 02/08/2027. Montos en céntimos. Va después de sueldos-datos.js.
// Permisos: salary_advance:create (registrar, entregar, anular) y salary_advance:approve. Quien solo tiene «ver» no mueve nada
Object.assign(MOD.personal.p, { adelantos: 'Registrar y entregar adelantos de sueldo', aprobarAdelanto: 'Aprobar adelantos de sueldo' });
PERFIL.rrhh.perms.add('personal.adelantos'); PERFIL.gerente.perms.add('personal.aprobarAdelanto');
// est: aprobar → entregar → (caja) → descuenta → pagado; no = no se aprobó; anulado. caja = aprobado y esperando en la caja de una tienda
// como: 'tra' con su número de operación, o 'caja' con la tienda y quién lo entregó
const ADELANTOS = [
  { id: 'a1', q: 'rsalazar', monto: 60000, n: 3, desde: '2027-08', reg: ['Rosa Medina', '2027-08-02'], est: 'aprobar' },
  { id: 'a2', q: 'dramos', monto: 30000, n: 2, desde: '2027-08', reg: ['Rosa Medina', '2027-07-30'], si: ['Raúl Benavides', '2027-07-31'], est: 'entregar' },
  { id: 'a3', q: 'drojas', monto: 25000, n: 1, desde: '2027-08', reg: ['Rosa Medina', '2027-07-30'], si: ['Raúl Benavides', '2027-07-31'], est: 'caja', t: 'MIR' },
  { id: 'a4', q: 'phuaman', monto: 40000, n: 2, desde: '2027-07', reg: ['Rosa Medina', '2027-07-09'], si: ['Raúl Benavides', '2027-07-09'], dio: ['Rosa Medina', '2027-07-12'], como: 'tra', op: '00418823', est: 'descuenta' },
  { id: 'a5', q: 'lvargas', monto: 45000, n: 3, desde: '2027-07', reg: ['Rosa Medina', '2027-07-02'], si: ['Raúl Benavides', '2027-07-03'], dio: ['Patricia León', '2027-07-05'], como: 'caja', t: 'CEN', est: 'descuenta' },
  { id: 'a6', q: 'jramos', monto: 100000, n: 4, desde: '2027-02', reg: ['Rosa Medina', '2027-02-04'], si: ['Raúl Benavides', '2027-02-04'], dio: ['Rosa Medina', '2027-02-05'], como: 'tra', op: '00376510', est: 'pagado' },
  { id: 'a7', q: 'nvega', monto: 20000, n: 1, desde: '2027-05', reg: ['Rosa Medina', '2027-05-11'], si: ['Raúl Benavides', '2027-05-11'], dio: ['Hugo Salas', '2027-05-12'], como: 'caja', t: 'SIS', est: 'pagado' },
  { id: 'a8', q: 'bsalcedo', monto: 90000, n: 2, desde: '2027-06', reg: ['Rosa Medina', '2027-06-08'], no: ['Raúl Benavides', '2027-06-08', 'Es mucho para dos meses'], est: 'no' },
];
const mesMas = (m, k) => { const n = Number(m.slice(0, 4)) * 12 + Number(m.slice(5)) - 1 + k; return `${Math.floor(n / 12)}-${String(n % 12 + 1).padStart(2, '0')}`; };
// Cuotas iguales; los céntimos que sobran van en la última
const partir = (monto, n) => Array.from({ length: n }, (_, i) => i < n - 1 ? Math.floor(monto / n) : monto - Math.floor(monto / n) * (n - 1));
// Su talonario: [{ mes, monto, e }] con e = 'ya' (mes cerrado), 'va' (mes abierto) o 'falta'. Lo que no entró en el mes abierto pasa al siguiente
const MES_ABIERTO = '2027-07';
function talonario(a) {
  const xs = partir(a.monto, a.n).map((m, i) => ({ mes: mesMas(a.desde, i), monto: m })), viva = ['descuenta', 'pagado'].includes(a.est);
  xs.forEach((x) => { x.e = viva && x.mes < MES_ABIERTO ? 'ya' : viva && x.mes === MES_ABIERTO ? 'va' : 'falta'; });
  const i = xs.findIndex((x) => x.e === 'va');
  if (i >= 0) { const entra = Math.min(xs[i].monto, pagoDe(PAGOS.find((q) => q.id === a.q), MES_ABIERTO).cuota), pasa = xs[i].monto - entra; if (pasa) { xs[i].monto = entra; xs[i].pasa = pasa; if (xs[i + 1]) { xs[i + 1].monto += pasa; xs[i + 1].viene = pasa; } else xs.push({ mes: mesMas(xs[i].mes, 1), monto: pasa, viene: pasa, e: 'falta' }); } }
  return xs;
}
const debeDe = (a) => a.est === 'descuenta' ? talonario(a).filter((x) => x.e !== 'ya').reduce((s, x) => s + x.monto, 0) : 0;
// Lo más que se le puede descontar en un mes: la parte de lo que ganó en el último mes calculado, menos las cuotas que ya tiene ese mes
const cuotasDe = (id, mes) => ADELANTOS.filter((a) => a.q === id && ['entregar', 'caja', 'aprobar', 'descuenta'].includes(a.est)).reduce((s, a) => s + (talonario(a).find((x) => x.mes === mes) || { monto: 0 }).monto, 0);
const topeDe = (id, mes) => Math.max(0, Math.floor(pagoDe(PAGOS.find((q) => q.id === id), MES_ABIERTO).bruto * reglaAsi(mes).cuota / 100) - cuotasDe(id, mes));
