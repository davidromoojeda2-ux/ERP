// Datos inventados del panel de marketing (RF-MKT-02 y RF-MKT-15). Hoy = lunes 08/03/2027, como en leads-datos.js. Montos en céntimos.
// Usa admin.js, catalogo-dibujos.js, leads-datos.js, base.js y taller.js. Las campañas son las de web-campanas.html.
const HOY_MKT = '2027-03-08', AYER_MKT = '2027-03-07';
const isoDe = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
// can = personas por día en cada canal; conv = de cada 100 que escriben, cuántas compran; vale = compra típica en soles
const CAMP_MKT = [
  { id: 'VERANO27', n: CAMPANAS.VERANO27, ico: ICONOS.sol, q: '--placa-cobre', de: '2027-01-15', a: '2027-03-15', can: { wsp: 2.2, msg: .8, ig: 1.3 }, t: ['CEN', 'MIR', 'SIS'], conv: 13, vale: 480 },
  { id: 'IPHONE16-CUOTAS', n: CAMPANAS['IPHONE16-CUOTAS'], ico: TRAZOS.cel, q: '--grafito', de: '2027-02-01', a: '2027-04-30', can: { form: 2.1, wsp: 1.3 }, t: ['MIR'], conv: 9, vale: 3900 },
  { id: 'CLASES27', n: CAMPANAS.CLASES27, ico: TRAZOS.lap, q: '--placa-petroleo', de: '2027-03-01', a: '2027-03-31', can: { wsp: 3.4, ig: 1.6, tik: 2.3 }, t: ['MIR', 'SIS'], conv: 10, vale: 2400 },
  { id: 'SANVALENTIN27', n: 'San Valentín 2027', ico: ICONOS.corazon, q: '--canal-ig', de: '2027-02-01', a: '2027-02-14', can: { ig: 2.8, wsp: 1.7 }, t: ['MIR', 'SIS'], conv: 20, vale: 390 },
  { id: 'GAMER-MAR27', n: 'Mes gamer', ico: TRAZOS.dif, q: '--placa-violeta', de: '2027-03-05', a: '2027-03-07', pausa: true, can: { tik: 2.2, ig: 1.4 }, t: ['CEN'], conv: 9, vale: 520 },
  { id: '', n: 'Sin campaña', ico: ICONOS.persona, q: '--tinta-suave', de: '2027-01-01', a: HOY_MKT, can: { wsp: 1.8, msg: .6, ig: .6 }, t: ['CEN', 'MIR', 'SIS'], conv: 15, vale: 900 },
];
// Gasto anotado: [campaña, canal, desde, hasta, céntimos]. Al Mes gamer todavía le falta.
const GASTOS = [
  ['VERANO27', 'wsp', '2027-01-15', '2027-01-31', 34000], ['VERANO27', 'wsp', '2027-02-01', '2027-02-28', 56000], ['VERANO27', 'wsp', '2027-03-01', '2027-03-07', 14000],
  ['VERANO27', 'msg', '2027-01-15', '2027-01-31', 12000], ['VERANO27', 'msg', '2027-02-01', '2027-02-28', 21000], ['VERANO27', 'msg', '2027-03-01', '2027-03-07', 5200],
  ['VERANO27', 'ig', '2027-01-15', '2027-01-31', 26000], ['VERANO27', 'ig', '2027-02-01', '2027-02-28', 43000], ['VERANO27', 'ig', '2027-03-01', '2027-03-07', 10800],
  ['IPHONE16-CUOTAS', 'form', '2027-02-01', '2027-02-28', 98000], ['IPHONE16-CUOTAS', 'form', '2027-03-01', '2027-03-07', 24500],
  ['IPHONE16-CUOTAS', 'wsp', '2027-02-01', '2027-02-28', 52000], ['IPHONE16-CUOTAS', 'wsp', '2027-03-01', '2027-03-07', 13000],
  ['CLASES27', 'wsp', '2027-03-01', '2027-03-07', 31000], ['CLASES27', 'ig', '2027-03-01', '2027-03-07', 18500], ['CLASES27', 'tik', '2027-03-01', '2027-03-07', 16000],
  ['SANVALENTIN27', 'ig', '2027-02-01', '2027-02-14', 42000], ['SANVALENTIN27', 'wsp', '2027-02-01', '2027-02-14', 26000],
];
// Una persona que escribió: { d día, c campaña, k canal, t tienda, paso 0 a 4, est, monto, bot segundos, vend minutos, dev venta devuelta }
// Pasos: escribió, dijo qué busca, pasó con un vendedor, le respondieron, compró. Siempre salen iguales: el azar parte de un número fijo.
const PERSONAS_MKT = (() => {
  let s = 20270308;
  const azar = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const DEMORA = { CEN: 8, MIR: 11, SIS: 23 }, xs = [], hoy = dia(HOY_MKT);
  CAMP_MKT.forEach((c) => { for (let d = dia(c.de); d <= Math.min(dia(c.a), hoy); d += 1) Object.entries(c.can).forEach(([k, porDia]) => {
    const parte = d === hoy ? .4 : 1;                                   // hoy recién va la mañana
    for (let n = Math.floor(porDia * parte + azar()); n > 0; n -= 1) {
      const tienda = c.t[Math.floor(azar() * c.t.length)], p = azar(), compra = c.conv / 58, ya = hoy - d;
      let paso = p > .8 ? 0 : p > .61 ? 1 : p > .58 ? 2 : 3;
      if (paso === 3 && azar() < compra * (ya < 2 ? .4 : 1)) paso = 4;
      const spam = paso === 0 && azar() < .12, abierto = ya < 4 ? azar() < .85 : ya < 12 && azar() < .3;
      const x = { d, c: c.id, k, t: paso ? tienda : azar() < .5 ? tienda : '', paso, bot: 3 + Math.round(azar() * 6), vend: 0, monto: 0, dev: false };
      if (paso > 2) x.vend = Math.max(1, Math.round(DEMORA[tienda] * (.4 + azar() * 1.2)));
      if (paso === 4) { x.monto = (Math.round(c.vale * (.7 + azar() * .6) / 10) * 10 - 1) * 100; x.dev = azar() < .04; }
      x.est = spam ? 'DESCARTADO' : paso === 4 ? 'GANADO' : abierto ? (paso === 3 && azar() < .2 ? 'SEPARADO' : 'ABIERTO') : 'PERDIDO';
      xs.push(x);
    }
  }); });
  return xs;
})();
