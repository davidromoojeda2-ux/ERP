// Garantías y taller: datos de ejemplo y reglas que comparten web-garantias, web-servicio y app-garantia. Usa admin.js, catalogo-datos.js, catalogo-dibujos.js y leads-piezas.js.
// Hoy = 22/02/2027. El estado se calcula al leer, en el orden de ADR-010: anulada, en reclamo, vencida, por vencer (RN-05, 30 días) y vigente.
const DIA = 86400000;
const dia = (a, m, d) => Date.UTC(a, m - 1, d);
const HOY = dia(2027, 2, 22);
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
const corta = (t) => { const f = new Date(t); return `${f.getUTCDate()} ${MES[f.getUTCMonth()]}`; };
const larga = (t) => `${corta(t)} ${new Date(t).getUTCFullYear()}`;
const masMeses = (t, n) => { const f = new Date(t), d = f.getUTCDate(); f.setUTCDate(1); f.setUTCMonth(f.getUTCMonth() + n); const fin = new Date(Date.UTC(f.getUTCFullYear(), f.getUTCMonth() + 1, 0)).getUTCDate(); return dia(f.getUTCFullYear(), f.getUTCMonth() + 1, Math.min(d, fin)); };
const dias = (n) => plural(n, 'día', 'días');
const luhn = (d) => (10 - [...d].reduce((s, x, i) => { const y = x * (i % 2 ? 2 : 1); return s + (y > 9 ? y - 9 : y); }, 0) % 10) % 10;   // último dígito de un IMEI
const imei = (d) => { const x = d + luhn(d); return `${x.slice(0, 6)} ${x.slice(6, 8)} ${x.slice(8, 14)} ${x.slice(14)}`; };

// Unidad vendida: la garantía dura lo que decía la política ese día (RN-03) más los días que estuvo en el taller (RN-04)
const unidad = (id, pid, serie, cliente, venta, doc, mas = {}) => {
  const p = PRODUCTOS.find((x) => x.id === pid), g = garantiaDe(p), tot = mas.meses || g.tienda, extra = mas.extra || 0, fin = masMeses(venta, tot) + extra * DIA;
  const quedan = Math.round((fin - HOY) / DIA);
  const est = mas.devuelta ? 'anulada' : mas.taller ? 'taller' : quedan < 0 ? 'vencida' : quedan <= 30 ? 'pronto' : 'vigente';
  return { id, p, n: mas.n || nombreV(p, p.v[0]), serie, cliente, venta, doc, meses: tot, extra, fin, quedan, est, prov: g.fab ? masMeses(venta, g.fab) - 45 * DIA : 0, ...mas };
};
const UNIDADES = [
  unidad('a55', 'a55', `IMEI ${imei('35210411870990')}`, 'María Huamán', dia(2026, 3, 12), 'B001-00010874'),
  unidad('slim5', 'slim5', 'Serie PF4X8K2M', 'Inversiones Andinas SAC', dia(2026, 3, 16), 'F001-00001902'),
  unidad('go4', 'go4', 'Serie JB4N0817', 'Bruno Salas', dia(2026, 9, 1), 'B001-00011960'),
  unidad('mica', 'magsafe', 'Sin serie', 'María Huamán', dia(2026, 12, 18), 'B001-00012507', { n: 'Funda MagSafe transparente', meses: 3 }),
  unidad('lg24', 'lg24', 'Serie 7HX2LQ19', 'Nora Pacheco', dia(2026, 3, 20), 'B001-00010921'),
  unidad('mba2', 'mba', 'Serie C02ZK9PPD6', 'Clínica Santa Elena', dia(2026, 3, 21), 'F001-00001911'),
  unidad('g84b', 'g84', `IMEI ${imei('35123498220417')}`, 'Teresa Huanca', dia(2026, 3, 23), 'B001-00010950'),
  unidad('ip15b', 'ip15', `IMEI ${imei('35693807511820')}`, 'Lorena Díaz', dia(2026, 6, 14), 'B001-00011377'),
  unidad('slim5c', 'slim5', 'Serie PF6R20LA', 'Mario Cueva', dia(2026, 12, 23), 'B001-00012655'),
  unidad('a55b', 'a55', `IMEI ${imei('35210411903378')}`, 'Silvia Arana', dia(2027, 1, 30), 'B001-00012944'),
  unidad('ip15', 'ip15', `IMEI ${imei('35693807423441')}`, 'Carlos Rojas', dia(2026, 11, 22), 'B001-00012318'),
  unidad('mba', 'mba', 'Serie C02ZK1LMD6', 'Rosa Paredes', dia(2026, 8, 5), 'B001-00011702', { extra: 8 }),
  unidad('t520', 't520', 'Serie GX7QH2K9', 'Paola Medina', dia(2026, 12, 3), 'B001-00012430'),
  unidad('k380', 'k380', 'Serie 2211LZ0K', 'Iris Campos', dia(2027, 2, 6), 'B001-00012980'),
  unidad('rn13', 'rn13', `IMEI ${imei('35987102554003')}`, 'Luis Quispe', dia(2026, 9, 15), 'B001-00012011', { taller: 5, orden: 'OS-2027-0138' }),
  unidad('go4t', 'go4', 'Serie JB4N0420', 'Tomás Gil', dia(2026, 11, 8), 'B001-00012266', { taller: 1, orden: 'OS-2027-0145' }),
  unidad('lg24t', 'lg24', 'Serie 7HX1QA03', 'Félix Arce', dia(2026, 5, 30), 'B001-00011290', { taller: 3, orden: 'OS-2027-0143' }),
  unidad('ip15t', 'ip15', `IMEI ${imei('35693807600412')}`, 'Mía Torres', dia(2026, 8, 25), 'B001-00011856', { taller: 5, orden: 'OS-2027-0137' }),
  unidad('t520t', 't520', 'Serie GX7QK114', 'Abel Ponce', dia(2026, 10, 20), 'B001-00012199', { taller: 6, orden: 'OS-2027-0134' }),
  unidad('s23', 's24', `IMEI ${imei('35480211006275')}`, 'Ada Luna', dia(2026, 4, 11), 'B001-00011058', { taller: 10, orden: 'OS-2027-0121', n: 'Samsung Galaxy S23' }),
  unidad('slim5b', 'slim5', 'Serie PF51T9QD', 'Estudio Rivas EIRL', dia(2026, 7, 2), 'F001-00001988', { taller: 12, orden: 'OS-2027-0117' }),
  unidad('mon', 'lg24', 'Serie 7HX0MM42', 'Óscar Ibáñez', dia(2026, 2, 12), 'B001-00010633'),
  unidad('ta800', 'ta800', 'Sin serie', 'Julia Cano', dia(2026, 8, 19), 'B001-00011815'),
  unidad('ip15v', 'ip15', `IMEI ${imei('35693806114930')}`, 'Gino Farfán', dia(2026, 2, 17), 'B001-00010671'),
  unidad('go4v', 'go4', 'Serie JB4M9102', 'Rita Alva', dia(2026, 8, 8), 'B001-00011744'),
  unidad('mbav', 'mba', 'Serie C02YK3LMD6', 'Notaría Paz', dia(2026, 2, 5), 'F001-00001874'),
  unidad('fs21v', 'fs21', 'Sin serie', 'Joel Tito', dia(2026, 11, 2), 'B001-00012237'),
  unidad('rn13v', 'rn13', `IMEI ${imei('35987101884270')}`, 'Elmer Chávez', dia(2026, 1, 28), 'B001-00010522'),
  unidad('g84', 'g84', `IMEI ${imei('35123498117781')}`, 'Jorge Salas', dia(2026, 10, 9), 'B001-00012140', { devuelta: dia(2026, 10, 14) }),
];
const UNI = Object.fromEntries(UNIDADES.map((u) => [u.id, u]));
const pasado = (u) => Math.max(0, Math.min(1, (HOY - u.venta) / (u.fin - u.venta)));
// Cómo se responde en el mostrador: la respuesta, el color y la fecha
const RESPUESTA = {
  vigente: (u) => ['Sí tiene garantía', `Hasta el ${larga(u.fin)}`],
  pronto: (u) => ['Sí, pero vence pronto', `Hasta el ${larga(u.fin)}`],
  taller: (u) => ['Está en el taller', `Hace ${dias(u.taller)}`],
  vencida: (u) => ['Ya no tiene garantía', `Venció el ${larga(u.fin)}`],
  anulada: (u) => ['No tiene garantía', `Devolvieron la compra el ${larga(u.devuelta)}`],
};
const ESTADO_G = { vigente: 'Vigente', pronto: 'Vence pronto', taller: 'En el taller', vencida: 'Vencida', anulada: 'Devuelta' };

// ---------- Recibir un equipo (RF-SRV-01): qué le pasa y qué deja ----------
const FALLAS = {
  enciende: ['No enciende', '<path d="M24 6V22M14 12A16 16 0 1 0 34 12"/>'],
  pantalla: ['Pantalla', '<rect x="12" y="5" width="24" height="38" rx="4"/><path d="M36 12L25 20L30 26L18 33"/>'],
  carga: ['Carga o batería', '<rect x="5" y="15" width="34" height="18" rx="3"/><path d="M43 21V27M24 17L18 25H25L20 31"/>'],
  sonido: ['Sonido', '<path d="M8 19H16L26 10V38L16 29H8ZM33 18L42 30M42 18L33 30"/>'],
  camara: ['Cámara', '<path d="M6 14H15L19 8H29L33 14H42V39H6Z"/><circle cx="24" cy="26" r="7"/>'],
  otra: ['Otra cosa', '<path d="M7 9H41V33H22L13 41V33H7ZM16 21V21.100M24 21V21.100M32 21V21.100"/>'],
};
const DEJA = ['Cargador', 'Caja', 'Funda', 'Chip'];

// ---------- Taller (RF-SRV-02, CU-14). Los seis lugares de la repisa ----------
const LUGARES = {
  recibido: ['Por revisar', 'Empezar a revisar'], revision: ['En revisión', ''], cliente: ['Responde el cliente', ''],
  proveedor: ['Con el proveedor', 'Ya volvió'], reparacion: ['En reparación', 'Ya está listo'], listo: ['Para entregar', ''],
};
// orden, equipo, categoría, cliente, falla, lugar, días en el taller, técnico, quién paga (tienda, prov o cliente), monto en céntimos, nota
const orden = (num, n, cat, cliente, falla, lugar, d, tec, paga, monto = 0, nota = '') => ({ num: `OS-2027-${num}`, n, cat, cliente, falla, lugar, d, tec, paga, monto, nota, id: num });
const ORDENES = [
  orden('0148', 'iPhone 13 Pro', 'cel', 'Iván Meza', 'Pantalla rota, no responde al tocar', 'recibido', 0, '', 'cliente'),
  orden('0147', 'Galaxy A55 256 GB', 'cel', 'María Huamán', 'No carga y se calienta', 'recibido', 0, '', 'tienda'),
  orden('0146', 'HP Pavilion 15', 'lap', 'Sonia Ruiz', 'Se calienta y hace ruido', 'recibido', 1, '', 'cliente'),
  orden('0145', 'Parlante JBL Go 4', 'par', 'Tomás Gil', 'Suena entrecortado', 'recibido', 1, '', 'tienda'),
  orden('0138', 'Redmi Note 13 Pro', 'cel', 'Luis Quispe', 'Se reinicia solo', 'revision', 5, 'Kevin Torres', 'tienda'),
  orden('0143', 'Monitor LG 24"', 'mon', 'Félix Arce', 'Líneas verticales', 'revision', 3, 'Kevin Torres', 'tienda'),
  orden('0142', 'iPhone 14', 'cel', 'Daniel Soto', 'No reconoce el rostro', 'revision', 3, 'Kevin Torres', 'cliente'),
  orden('0141', 'Lenovo Tab M10', 'cel', 'Elsa Ríos', 'Se apaga con 30 % de batería', 'revision', 3, 'Kevin Torres', 'cliente'),
  orden('0130', 'MacBook Air M1', 'lap', 'Rosa Paredes', 'Se derramó café en el teclado', 'cliente', 7, 'Kevin Torres', 'cliente', 42000, 'Se le escribió ayer por WhatsApp'),
  orden('0132', 'Galaxy A14', 'cel', 'Hugo Vera', 'No entra el cargador', 'cliente', 6, 'Kevin Torres', 'cliente', 9000, 'Se le escribió hoy por WhatsApp'),
  orden('0135', 'Acer Aspire 3', 'lap', 'Lidia Cruz', 'Muy lenta', 'cliente', 5, 'Kevin Torres', 'cliente', 9500, 'Se le escribió ayer por WhatsApp'),
  orden('0117', 'Lenovo IdeaPad Slim 5', 'lap', 'Estudio Rivas EIRL', 'No enciende, falla la placa', 'proveedor', 12, 'Kevin Torres', 'prov', 0, 'Lo tiene Intcomex desde el 12 feb'),
  orden('0121', 'Galaxy S23', 'cel', 'Ada Luna', 'La cámara no enfoca', 'proveedor', 10, 'Kevin Torres', 'prov', 0, 'Lo tiene Samsung desde el 15 feb'),
  orden('0137', 'iPhone 15', 'cel', 'Mía Torres', 'La batería dura poco', 'reparacion', 5, 'Kevin Torres', 'tienda'),
  orden('0133', 'Xiaomi 13T', 'cel', 'Pilar Ñahui', 'Cámara rota', 'reparacion', 6, 'Kevin Torres', 'cliente', 32000),
  orden('0136', 'MacBook Pro 14"', 'lap', 'Marco Polo Tours', 'Ventilador ruidoso', 'reparacion', 5, 'Kevin Torres', 'cliente', 26000),
  orden('0134', 'Audífonos JBL Tune', 'dif', 'Abel Ponce', 'No suena el lado derecho', 'listo', 6, 'Kevin Torres', 'tienda', 0, 'Ya se le avisó hoy'),
  orden('0129', 'Motorola G84', 'cel', 'Raquel Tello', 'Pantalla rota', 'listo', 7, 'Kevin Torres', 'cliente', 18000, 'Ya se le avisó ayer'),
];
const TARDE = 7;                                            // más de 7 días en el taller: se marca
const PAGA = { tienda: 'Lo cubre la garantía', prov: 'Lo cubre el proveedor', cliente: 'Lo paga el cliente' };
