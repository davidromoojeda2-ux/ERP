// Asistencia de cada persona (RF-ASI-01, 03 y 05 a 08, provisionales en docs/levantamiento/03-asistencia-adelantos/diseno.md). Datos inventados; hoy = lunes 22/02/2027, 16:20, igual que en «Marcar».
// Usa admin.js, base.js, taller.js, pos-dibujos.js, reloj.js y personal-datos.js.
// Módulo propio: el supervisor ve minutos y días, nunca sueldos (RNF-20). No pide el código del celular porque no muestra montos (diseno.md §4.4)
MODULOS.splice(MODULOS.findIndex((m) => m.id === 'personal'), 0, { id: 'asistencia', n: 'Asistencia', a: ['ver', 'exportar'], p: { resolver: 'Resolver días y horas extra' } });
MOD.asistencia = MODULOS.find((m) => m.id === 'asistencia');
Object.entries({ supervisor: 'ver resolver', jefe: 'ver resolver', gerente: 'ver resolver exportar', rrhh: 'ver resolver exportar' }).forEach(([p, xs]) => xs.split(' ').forEach((a) => PERFIL[p].perms.add(`asistencia.${a}`)));
ICONOS.asistencia = ICONOS.hora;
DESTINOS.asistencia = 'web-asistencia.html'; DESTINOS.personal = 'web-personal.html';

// Horario de cada semana: entra y sale, minutos de refrigerio y días libres (0 = domingo)
const HORARIO = {
  aquispe: ['9:00', '18:00', 60, [0]], dramos: ['9:00', '18:00', 60, [0]], ktorres: ['10:00', '19:00', 60, [0, 1]], lvargas: ['13:00', '22:00', 60, [0]], mhuaman: ['16:00', '20:00', 0, [0]], pleon: ['9:00', '18:00', 60, [0]],
  jramos: ['9:00', '18:00', 60, [0, 6]], phuaman: ['8:00', '17:00', 60, [0]], rsalazar: ['10:00', '19:00', 60, [2]],
};
const FERIADOS = { '2027-01-01': 'Año Nuevo' };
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
