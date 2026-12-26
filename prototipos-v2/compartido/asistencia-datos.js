// Asistencia de cada persona (RF-ASI-01, 03 y 05 a 08, provisionales en docs/levantamiento/03-asistencia-adelantos/diseno.md). Datos inventados; hoy = lunes 22/02/2027, 16:20, igual que en «Marcar».
// Usa admin.js, base.js, taller.js, pos-dibujos.js, reloj.js y personal-datos.js.
// Módulo propio: el supervisor ve minutos y días, nunca sueldos (RNF-20). Solo «soles» muestra montos, y por eso es lo único que pide el código del celular (diseno.md §4.4)
MODULOS.splice(MODULOS.findIndex((m) => m.id === 'personal'), 0, { id: 'asistencia', n: 'Asistencia', a: ['ver', 'exportar'], mfa: ['soles'],
  p: { resolver: 'Resolver días, horas extra y permisos', perdonar: 'Perdonar tardanzas y faltas', tope: 'Aprobar lo que pasa del tope', soles: 'Cambiar el descuento', horarios: 'Cambiar horarios y feriados', importar: 'Traer las marcas de un reloj' } });
MOD.asistencia = MODULOS.find((m) => m.id === 'asistencia');
Object.entries({ supervisor: 'ver resolver', jefe: 'ver resolver', gerente: 'ver resolver exportar perdonar tope', rrhh: 'ver resolver exportar perdonar tope soles horarios importar' }).forEach(([p, xs]) => xs.split(' ').forEach((a) => PERFIL[p].perms.add(`asistencia.${a}`)));
// Tope de tiempo del perfil: minutos perdonados por persona y mes (diseno.md §5.5). Quien aprueba no lleva tope; los demás empiezan sin poder perdonar
LIMITES.push(['Perdonar al mes, por persona', 'min']); LIMITES_DE.asistencia = [4];
PERFILES.forEach((p) => p.lim.push(p.perms.has('asistencia.tope') ? Infinity : 0));
DESTINOS.asistencia = 'web-asistencia.html'; DESTINOS.personal = 'web-personal.html';

// Horario de cada semana: entra y sale, minutos de refrigerio y días libres (0 = domingo)
const HORARIO = {
  aquispe: ['9:00', '18:00', 60, [0]], dramos: ['9:00', '18:00', 60, [0]], ktorres: ['10:00', '19:00', 60, [0, 1]], lvargas: ['13:00', '22:00', 60, [0]], mhuaman: ['16:00', '20:00', 0, [0]], pleon: ['9:00', '18:00', 60, [0]],
  jramos: ['9:00', '18:00', 60, [0, 6]], phuaman: ['8:00', '17:00', 60, [0]], rsalazar: ['10:00', '19:00', 60, [2]],
};
// Feriados de todo el país: los de fecha fija y Semana Santa, que se mueve cada año. Los confirma el contador
const FIJOS = { '01-01': 'Año Nuevo', '05-01': 'Día del Trabajo', '06-07': 'Batalla de Arica', '06-29': 'San Pedro y San Pablo', '07-23': 'Día de la Fuerza Aérea', '07-28': 'Fiestas Patrias', '07-29': 'Fiestas Patrias', '08-06': 'Batalla de Junín', '08-30': 'Santa Rosa de Lima', '10-08': 'Combate de Angamos', '11-01': 'Todos los Santos', '12-08': 'Inmaculada Concepción', '12-09': 'Batalla de Ayacucho', '12-25': 'Navidad' };
function feriadosDe(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  const pascua = Date.UTC(y, Math.floor(n / 31) - 1, n % 31 + 1), menos = (d) => new Date(pascua - d * 864e5).toISOString().slice(0, 10);
  return { ...Object.fromEntries(Object.entries(FIJOS).map(([k, v]) => [`${y}-${k}`, v])), [menos(3)]: 'Jueves Santo', [menos(2)]: 'Viernes Santo' };
}
const FERIADOS = feriadosDe(2027);
// Cada jefe resuelve los días de su tienda, pero nadie resuelve los suyos: esos los ve recursos humanos
const PAT = 'Patricia León', ANA = 'Ana Torres';
// Lo que salió distinto. e y s = lo que marcó ('' = no marcó). por = lo que espera respuesta. fijo = lo que ya se resolvió: { que, e, s, mot, quien, f }
// venta = su última venta de ese día, para recordar a qué hora se fue. cree = la hora corregida cuando el equipo estaba mal
const DISTINTO = {
  dramos: { '2027-02-20': { e: '8:57', s: '', por: 'salida', venta: '17:48' }, '2027-02-09': { e: '9:11' }, '2027-02-03': { s: '', fijo: { que: 'vino', s: '18:05', mot: 'Se olvidó', quien: PAT, f: '2027-02-04' } }, '2027-01-14': { e: '9:16' } },
  aquispe: { '2027-02-19': { e: '', s: '', por: 'dia' }, '2027-02-12': { e: '9:18' }, '2027-02-05': { e: '', s: '', fijo: { que: 'permiso', pago: true, quien: PAT, f: '2027-02-04' } }, '2027-01-22': { e: '9:09' } },
  lvargas: { '2027-02-19': { s: '22:45', por: 'demas' }, '2027-02-06': { s: '23:00', fijo: { que: 'demas', si: true, quien: PAT, f: '2027-02-08' } }, '2027-02-10': { e: '', s: '', fijo: { que: 'medico', quien: PAT, f: '2027-02-10' } }, '2027-02-11': { e: '', s: '', fijo: { que: 'medico', quien: PAT, f: '2027-02-10' } } },
  ktorres: { '2027-02-15': { e: '10:06', s: '16:10', por: 'libre' }, '2027-02-13': { s: '19:32', fijo: { que: 'demas', si: false, mot: 'Se quedó por su cuenta', quien: PAT, f: '2027-02-15' } } },
  mhuaman: { '2027-02-04': { e: '', s: '', fijo: { que: 'falta', quien: PAT, f: '2027-02-05' } }, '2027-02-17': { e: '16:09' } },
  pleon: { '2027-02-17': { e: '8:52', s: '', por: 'salida' } },
  phuaman: { '2027-02-18': { e: '', s: '', por: 'dia' }, '2027-02-11': { e: '8:13' } },
  rsalazar: { '2027-02-20': { e: '10:14' } }, jramos: {},
};
// Las entradas de hoy, las mismas que en «Marcar». Marco entraba a las 16:00 y todavía no marca: no tiene PIN
const HOY_MARCO = { aquispe: '8:51', dramos: '8:58', pleon: '8:40', jramos: '8:55', phuaman: '7:52', rsalazar: '9:57', lvargas: '12:55' };
// Permisos de varios días (RF-ASI-07). de = primer día, a = último. pago solo se pregunta en «permiso»: las vacaciones y el descanso médico siempre se pagan
const PERMISOS = [
  { id: 1, u: 'aquispe', que: 'permiso', de: '2027-02-05', a: '2027-02-05', pago: true, mot: 'Trámite personal', quien: PAT, f: '2027-02-04' },
  { id: 2, u: 'lvargas', que: 'medico', de: '2027-02-10', a: '2027-02-11', pago: true, quien: PAT, f: '2027-02-10' },
  { id: 3, u: 'ktorres', que: 'permiso', de: '2027-02-25', a: '2027-02-26', pago: false, mot: 'Estudios', quien: PAT, f: '2027-02-18' },
  { id: 4, u: 'jramos', que: 'vacaciones', de: '2027-03-01', a: '2027-03-15', pago: true, quien: 'Rosa Medina', f: '2027-02-08' },
  { id: 5, u: 'dramos', que: 'vacaciones', de: '2027-03-15', a: '2027-03-29', pago: true, quien: PAT, f: '2027-02-12' },
  { id: 6, u: 'pleon', que: 'permiso', de: '2027-03-05', a: '2027-03-05', pago: true, mot: 'Motivo familiar', quien: 'Rosa Medina', f: '2027-02-19' },
];
// Tiempo perdonado (RF-ASI-11): min = minutos; todo = la falta entera. La marca y la tardanza quedan como estaban.
// est: sin él, ya vale; 'pide' = espera que lo aprueben; 'cambio' = el día se corrigió después y hay que revisarlo; 'no' = no se aprobó (resp dice por qué); 'quitado'
const PERDONES = {
  'dramos 2027-01-14': { min: 16, mot: 'Paro de transporte', quien: 'Rosa Medina', f: '2027-01-15' },
  'aquispe 2027-02-12': { min: 10, mot: 'Paro de transporte', quien: 'Rosa Medina', f: '2027-02-15' },
};
