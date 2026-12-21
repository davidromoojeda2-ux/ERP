// Datos de ejemplo de web-leads.html (RF-MKT-08 a 11 y 18 a 20). Hoy = 08/03/2027 10:20, America/Lima.
// Productos, precios y stock salen de catalogo-datos.js; las campañas son las de web-campanas.html. Personas y teléfonos inventados.
const AHORA = 10 * 60 + 20;
const hora = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const CANALES = {
  wsp: ['WhatsApp', '<path d="M8 40L11 31A16 16 0 1 1 17 37Z"/><path d="M18 18C18 25 23 30 30 30"/>'],
  msg: ['Messenger', '<path d="M11 41V34A17 16 0 1 1 18 38Z"/><path d="M15 27L21 20L27 25L33 18"/>'],
  ig: ['Instagram', '<rect x="8" y="8" width="32" height="32" rx="9"/><circle cx="24" cy="24" r="8"/><path d="M33 15V15.1"/>'],
  form: ['Formulario Meta', '<rect x="11" y="6" width="26" height="36" rx="3"/><path d="M17 15H31M17 23H31M17 31H25"/>'],
  tik: ['TikTok', '<path d="M27 8V32A7 7 0 1 1 20 25M27 8C28 14 32 17 37 17"/>'],
};
const CAMPANAS = { VERANO27: 'Liquidación de verano', CLASES27: 'Vuelta a clases 2027', 'IPHONE16-CUOTAS': 'iPhone 16 en cuotas' };
const INTERES = { pri: 'Ya separó', cal: 'Caliente', tib: 'Tibio', fri: 'Frío' };
// Estados de RN-35 con palabras de la tienda
const ESTADOS = { NUEVO: 'Nuevo', EN_CONVERSACION: 'Con el bot', ASIGNADO: 'Por responder', EN_ATENCION: 'En atención', SEPARADO: 'Separó', GANADO: 'Compró', PERDIDO: 'No compró', DESCARTADO: 'Spam' };
const CERRADOS = ['GANADO', 'PERDIDO', 'DESCARTADO'];
const CON_BOT = ['NUEVO', 'EN_CONVERSACION'];
const MOTIVOS = ['Le pareció caro', 'No había stock', 'Compró en otro lugar', 'Dejó de responder', 'Otro motivo'];
// Solo quienes pueden atender leads en esa sucursal y tienen el turno abierto
const VENDEDORES = { CEN: ['Diego Ramos', 'Andrea Quispe', 'Lucía Vargas'], MIR: ['Valeria Soto', 'Renzo Paz', 'Mateo Cruz'], SIS: ['Camila Ríos', 'Bruno Lazo'] };

// Minutos para la primera respuesta por sucursal: [cliente que escribe, cliente que ya separó] (RF-MKT-10, RF-MKT-20)
const TIEMPOS = { CEN: [15, 5], MIR: [15, 5], SIS: [15, 5] };
const HIST_TIEMPOS = [['01/03 09:12', 'De 20 a 15 min en todas las tiendas', 'Carla Mendoza. Los clientes se enfriaban'], ['08/02 17:30', 'De 10 a 5 min para quien ya separó', 'Elena Paredes']];
// Dibujos de los datos del lead, en la misma línea que los de catalogo-dibujos.js
const DIB = {
  cuando: '<rect x="7" y="10" width="34" height="31" rx="3"/><path d="M7 20H41M16 5V13M32 5V13M17 30L22 35L32 26"/>',
  paga: '<path d="M8 14H37V22M8 14V38H40V22H32A5 5 0 0 0 32 32H40M8 14L30 7V14"/>',
  tienda: '<path d="M9 22V41H39V22M6 20L10 8H38L42 20ZM19 41V29H29V41"/>',
  pres: '<circle cx="24" cy="24" r="17"/><path d="M29 18C27 15 19 15 19 20S29 23 29 28S21 33 18 30M24 12V16M24 32V36"/>',
  bot: '<rect x="9" y="16" width="30" height="23" rx="6"/><path d="M24 16V8M18 33H30M5 25V31M43 25V31"/><circle cx="24" cy="6" r="2"/><path d="M18 25V26M30 25V26"/>',
  chat: '<path d="M7 9H41V33H22L13 41V33H7Z"/><path d="M15 18H33M15 25H27"/>',
  separo: '<path d="M6 24L22 8H41V27L25 43Z"/><circle cx="33" cy="16" r="3"/>',
};

// prod = [producto, variante]; espera = [minutos para responder, minutos que van]; d = días desde que llegó
const lead = (id, n, tel, prod, canal, camp, suc, vend, est, int, mas = {}) => {
  const p = PRODUCTOS.find((x) => x.id === prod[0]), v = p.v[prod[1] || 0];
  return { id, n, tel, p, v, canal, camp, suc, vend, est, int, d: 0, acepta: true, ult: '', cuando: 'Esta semana', paga: 'Sin decidir', pres: 'No lo dijo', porque: '', ...mas };
};
const adelanto = (l) => Math.round(l.v.pub * 20 / 100);      // RN-36: 20 % del precio de lista; lo calcula el ERP
const LEADS = [
  lead('rosa', 'Rosa Medina', '987 120 455', ['ip15'], 'wsp', 'VERANO27', 'CEN', 'Diego Ramos', 'SEPARADO', 'pri', { d: 1, espera: [5, 3], cuando: 'Hoy', paga: 'Yape', pres: 'Hasta S/ 3 600.00', porque: 'Ya pagó su adelanto.', ult: '¿Puedo pasar hoy a las 6?', sep: { cod: 'SEP-2027-000118', hasta: '10/03', dias: 2 } }),
  lead('luis', 'Luis Alvarado', '986 304 118', ['ip15', 2], 'wsp', 'VERANO27', 'CEN', 'Diego Ramos', 'ASIGNADO', 'cal', { espera: [15, 6], cuando: 'Hoy', paga: 'Efectivo', pres: 'Hasta S/ 4 200.00', porque: 'Quiere comprar hoy y paga en efectivo.', ult: 'Para hoy, en efectivo. ¿Me das un descuento?' }),
  lead('jose', 'José Mamani', '955 410 762', ['lg24'], 'msg', '', 'CEN', 'Andrea Quispe', 'ASIGNADO', 'tib', { espera: [15, 8], paga: 'Transferencia', porque: 'Compara precios para esta semana.', ult: 'Quiero hablar con una persona' }),
  lead('paolo', 'Paolo Reyna', '944 871 203', ['slim5'], 'wsp', 'CLASES27', 'MIR', 'Valeria Soto', 'ASIGNADO', 'cal', { espera: [15, 12], antes: 'Renzo Paz', cuando: 'Hoy', paga: 'Transferencia', pres: 'Hasta S/ 3 000.00', porque: 'La necesita hoy para la universidad.', ult: '¿Hay alguien?' }),
  lead('carmen', 'Carmen Loayza', '933 528 940', ['a55'], 'msg', 'VERANO27', 'MIR', 'Renzo Paz', 'ASIGNADO', 'tib', { espera: [15, 4], paga: 'Plin', porque: 'Compra cuando cobre, el viernes.', cuando: 'El viernes', ult: '¿Lo puedo ver en la tienda?' }),
  lead('alicia', 'Alicia Román', '922 645 017', ['k380'], 'tik', 'CLASES27', 'MIR', 'Valeria Soto', 'ASIGNADO', 'fri', { espera: [15, 1], cuando: 'No sabe', porque: 'Solo pregunta por ahora.', ult: 'Dejó sus datos en el formulario' }),
  lead('diana', 'Diana Castro', '911 753 286', ['a55'], 'ig', 'VERANO27', 'SIS', 'Camila Ríos', 'ASIGNADO', 'tib', { espera: [15, 2], paga: 'Yape', porque: 'Compara dos modelos para esta semana.', ult: '¿Cuál tiene mejor cámara?' }),
  lead('tania', 'Tania Vega', '976 214 539', ['rn13'], 'wsp', 'VERANO27', 'MIR', '', 'EN_CONVERSACION', 'tib', { porque: 'Le gusta, pero no tiene apuro.', ult: '¿Tiene carga rápida?', hace: 1 }),
  lead('gabriel', 'Gabriel Ochoa', '965 082 374', ['slim5'], 'wsp', 'CLASES27', 'MIR', '', 'EN_CONVERSACION', 'fri', { acepta: false, cuando: 'No sabe', porque: 'Solo pregunta por ahora.', ult: 'Gracias, lo voy a pensar', hace: 14 }),
  lead('ivan', 'Iván Pinto', '954 937 160', ['m185'], 'wsp', '', 'SIS', '', 'NUEVO', '', { acepta: false, cuando: 'No lo dijo', ult: 'Hola', hace: 0 }),
  lead('julia', 'Julia Ccori', '943 160 825', ['lg24'], 'msg', '', 'CEN', 'Diego Ramos', 'EN_ATENCION', 'tib', { paga: 'Transferencia', pres: 'Hasta S/ 600.00', porque: 'Lo necesita para su oficina esta semana.', ult: '¿Y viene con el cable?', hace: 4 }),
  lead('nadia', 'Nadia Flores', '932 478 651', ['ip15', 2], 'wsp', 'VERANO27', 'CEN', 'Andrea Quispe', 'EN_ATENCION', 'cal', { cuando: 'Hoy', paga: 'Yape', porque: 'Pidió separar el equipo.', ult: 'Ya pagué, te mando la captura', hace: 14, adel: { medio: 'Yape', de: 'Nadia Flores', a: '10:06', op: '04829137', hasta: '11:48', min: 88 } }),
  lead('omar', 'Omar Tello', '921 806 347', ['go4'], 'ig', 'VERANO27', 'CEN', 'Lucía Vargas', 'EN_ATENCION', 'cal', { cuando: 'Hoy', paga: 'Plin', porque: 'Pidió separar el equipo.', ult: 'Listo, ahí va el comprobante', hace: 9, adel: { medio: 'Plin', de: 'Omar Tello', a: '10:11', op: '77120568', hasta: '12:02', min: 102 } }),
  lead('pamela', 'Pamela Ortiz', '910 239 874', ['lg24'], 'wsp', '', 'CEN', 'Andrea Quispe', 'EN_ATENCION', 'cal', { cuando: 'Mañana', paga: 'Transferencia', porque: 'Pidió separar el equipo.', ult: 'Te envío el pago', hace: 6, adel: { medio: 'Transferencia', de: 'Pamela Ortiz', a: '10:14', op: '90316642', hasta: '12:08', min: 108, pago: 10000 } }),
  lead('hugo', 'Hugo Salas', '990 462 718', ['rn13'], 'wsp', 'VERANO27', 'MIR', 'Renzo Paz', 'EN_ATENCION', 'cal', { cuando: 'Hoy', paga: 'Plin', porque: 'Pidió separar el equipo.', ult: 'Ya pagué, ¿me confirmas?', hace: 128, adel: { medio: 'Plin', de: 'Hugo Salas', a: '08:12', op: '66031974', hasta: '09:55', min: -25 } }),
  lead('bruno', 'Bruno Salcedo', '989 571 402', ['go4', 1], 'wsp', 'VERANO27', 'CEN', 'Diego Ramos', 'EN_ATENCION', 'tib', { d: 2, fuera: true, porque: 'Lo quiere para un cumpleaños.', ult: 'Lo consulto y te aviso', desde: '06/03 18:40' }),
  lead('ines', 'Inés Rojas', '978 643 015', ['lg24'], 'wsp', '', 'CEN', 'Diego Ramos', 'EN_ATENCION', 'fri', { d: 3, fuera: true, acepta: false, cuando: 'No sabe', porque: 'Solo pregunta por ahora.', ult: 'Ok, gracias', desde: '05/03 12:15' }),
  lead('marta', 'Marta Solís', '967 318 290', ['a55'], 'ig', 'CLASES27', 'SIS', 'Bruno Lazo', 'EN_ATENCION', 'cal', { cuando: 'Hoy', paga: 'Efectivo', porque: 'Va a la tienda esta tarde.', ult: 'Voy saliendo', hace: 7 }),
  lead('sofia', 'Sofía Guerra', '956 704 183', ['mba'], 'wsp', 'CLASES27', 'MIR', 'Valeria Soto', 'SEPARADO', 'pri', { d: 2, cuando: 'Mañana', paga: 'Transferencia', porque: 'Ya pagó su adelanto.', ult: 'Perfecto, gracias', sep: { cod: 'SEP-2027-000112', hasta: '09/03', dias: 1 } }),
  lead('elsa', 'Elsa Bravo', '945 092 736', ['lg24'], 'wsp', 'VERANO27', 'CEN', 'Diego Ramos', 'GANADO', 'cal', { d: 4, porque: 'Quería comprar esa semana.', ult: 'Gracias por la atención', fin: ['05/03', 'Boleta B001-00013052'] }),
  lead('katia', 'Katia Meza', '934 586 071', ['slim5'], 'tik', 'CLASES27', 'MIR', 'Renzo Paz', 'GANADO', 'cal', { d: 5, porque: 'La necesitaba para clases.', ult: 'Ya la tengo, gracias', fin: ['04/03', 'Boleta B002-00008417'] }),
  lead('percy', 'Percy Luna', '923 170 468', ['ip15'], 'msg', '', 'CEN', 'Diego Ramos', 'PERDIDO', 'tib', { d: 6, porque: 'Buscaba un precio menor.', ult: 'Lo encontré más barato', fin: ['04/03', MOTIVOS[0]] }),
  lead('spam', 'Sin nombre', '912 865 309', ['m185'], 'wsp', '', 'MIR', '', 'DESCARTADO', '', { d: 3, acepta: false, ult: 'Gana dinero desde casa', fin: ['05/03', 'Lo cerró el bot'] }),
];
const LEAD = Object.fromEntries(LEADS.map((l) => [l.id, l]));
const stockDe = (l) => l.v.st[Object.keys(SUCURSALES).indexOf(l.suc)];

// Conversaciones. c = cliente, b = bot, v = vendedor, e = suceso. dato = de dónde salió la cifra y a qué hora (RN-30)
const SALUDO = 'Hola, soy el asistente automático de Tech Solutions. Uso tus datos solo para atenderte. Si prefieres una persona, dímelo.';
const precioBot = (l, h) => ['b', `${nombreV(l.p, l.v)} cuesta ${soles(l.v.pub)}. ${stockDe(l) === 1 ? 'Queda 1' : `Quedan ${stockDe(l)}`} en ${SUCURSALES[l.suc]}.`, h, `Precio y stock del sistema, ${h}`];
const CHARLAS = {
  luis: (l) => [['c', 'Hola, vi el anuncio del iPhone 15 de 256', '10:02'], ['b', SALUDO, '10:02'], precioBot(l, '10:03'), ['b', '¿Para cuándo lo necesitas y cómo quieres pagar?', '10:03'],
    ['c', l.ult, '10:13'], ['b', 'Eso lo ve un vendedor. Ya le avisé a Diego.', '10:14'], ['e', 'El bot pasó el lead a Diego Ramos, 10:14']],
  rosa: (l) => [['e', 'Ayer, 07/03'], ['c', 'Quiero asegurar el iPhone 15 negro', '16:02'],
    ['b', `Cuesta ${soles(l.v.pub)}. Lo separas con ${soles(adelanto(l))} y lo recoges hasta el 10/03. Si no llegas, te devolvemos el adelanto.`, '16:03', 'Montos del sistema, 16:03'],
    ['x', 'Número de tarjeta oculto', '16:05'], ['b', 'Por aquí no recibo tarjetas. Puedes pagar con Yape, Plin o transferencia.', '16:05'], ['e', 'Lucía Vargas confirmó el adelanto, 16:40'],
    ['b', 'Listo, Rosa. Tu código es SEP-2027-000118.', '16:40'], ['e', 'Hoy, 08/03'], ['c', l.ult, '10:17']],
  julia: (l) => [['c', 'Buenas, busco un monitor para mi oficina', '09:40'], ['b', SALUDO, '09:40'], precioBot(l, '09:41'), ['c', '¿Me puede atender alguien?', '09:48'], ['e', 'El bot pasó el lead a Diego Ramos, 09:48'],
    ['v', 'Hola Julia, soy Diego. ¿Lo usarás con laptop o con PC?', '09:52'], ['c', 'Con laptop', '10:15'], ['c', l.ult, '10:16']],
  hugo: (l) => [['c', 'Quiero separar el Redmi Note 13 Pro', '07:54'], ['b', SALUDO, '07:54'], ['b', `Lo separas con ${soles(adelanto(l))}. Te lo guardo hasta las 09:55 mientras pagas.`, '07:55', 'Montos del sistema, 07:55'],
    ['c', l.ult, '08:12'], ['e', 'Envió la captura de su pago, 08:12'], ['e', 'Pasaron las 2 horas y sigue guardado, 09:55']],
  tania: (l) => [['c', 'Hola, ¿cuánto está el Redmi Note 13 Pro?', '10:12'], ['b', SALUDO, '10:12'], precioBot(l, '10:13'), ['c', 'Ya, me gusta el morado', '10:16'], ['b', '¿Lo quieres para hoy o para más adelante?', '10:16'], ['c', 'Sin apuro', '10:18'], ['c', l.ult, '10:19']],
  paolo: (l) => [['c', 'Necesito la laptop del anuncio para hoy', '09:50'], ['b', SALUDO, '09:50'], precioBot(l, '09:51'), ['c', 'Pago por transferencia, ¿quién me atiende?', '09:53'], ['e', 'El bot pasó el lead a Renzo Paz, 09:53'],
    ['e', 'Renzo Paz no respondió en 15 min. Pasó a Valeria Soto, 10:08'], ['c', l.ult, '10:12']],
  bruno: (l) => [['e', 'Sábado 06/03'], ['c', '¿Tienen el parlante JBL azul?', '18:20'], ['b', SALUDO, '18:20'], precioBot(l, '18:21'), ['c', 'Quiero hablar con alguien', '18:24'], ['e', 'El bot pasó el lead a Diego Ramos, 18:24'], ['v', 'Hola Bruno, soy Diego. Te lo puedo tener listo para hoy.', '18:31'], ['c', l.ult, '18:40']],
  ines: (l) => [['e', 'Viernes 05/03'], ['c', '¿Cuánto cuesta el monitor LG?', '11:58'], ['b', SALUDO, '11:58'], precioBot(l, '11:59'), ['c', 'Pásame con un vendedor', '12:02'], ['e', 'El bot pasó el lead a Diego Ramos, 12:02'], ['v', 'Hola Inés, soy Diego. Lo tenemos en la tienda Centro.', '12:06'], ['c', l.ult, '12:15']],
  elsa: (l) => [['e', 'Jueves 04/03'], ['c', 'Quiero el monitor LG', '15:10'], ['b', SALUDO, '15:10'], precioBot(l, '15:11'), ['e', 'Diego Ramos tomó la conversación, 15:20'], ['v', 'Hola Elsa, te espero mañana en Centro.', '15:21'], ['c', l.ult, '15:30'], ['e', 'Compró con la boleta B001-00013052, 05/03 12:08']],
};
const charlaDe = (l) => (CHARLAS[l.id] || ((x) => [['c', `Hola, ¿tienen ${x.p.n}?`, '10:00'], ['b', SALUDO, '10:00'], ...(x.est === 'NUEVO' || x.est === 'DESCARTADO' ? [] : [precioBot(x, '10:01')]), ['c', x.ult, '10:06'], ...(x.vend ? [['e', `Lo atiende ${x.vend}`]] : [])]))(l);

// Mensajes aprobados por WhatsApp para escribir después de 24 horas (RN-33)
const PLANTILLAS = [
  ['Sigue disponible', (l) => `Hola ${l.n.split(' ')[0]}, ${nombreV(l.p, l.v)} sigue disponible en ${SUCURSALES[l.suc]} a ${soles(l.v.pub)}. ¿Te ayudo a comprarlo?`],
  ['¿Aún te interesa?', (l) => `Hola ${l.n.split(' ')[0]}, ¿aún te interesa ${nombreV(l.p, l.v)}? Respóndeme por aquí y lo vemos.`],
];
const HIST_LEAD = {
  luis: [['10:14', 'Pasó a Diego Ramos', 'Bot. Quiere comprar hoy'], ['10:13', 'De tibio a caliente', 'Bot. Paga hoy en efectivo'], ['10:03', 'De nuevo a con el bot', 'Bot'], ['10:02', 'Llegó por WhatsApp', 'Liquidación de verano']],
  paolo: [['10:08', 'De Renzo Paz a Valeria Soto', 'Sistema. Nadie respondió en 15 min'], ['09:53', 'Pasó a Renzo Paz', 'Bot. Quiere comprar hoy'], ['09:50', 'Llegó por WhatsApp', 'Vuelta a clases 2027']],
};
const histDe = (l) => HIST_LEAD[l.id] || [['10:06', ESTADOS[l.est], l.vend || 'Bot'], ['10:00', `Llegó por ${CANALES[l.canal][0]}`, CAMPANAS[l.camp] || 'Sin campaña']];
