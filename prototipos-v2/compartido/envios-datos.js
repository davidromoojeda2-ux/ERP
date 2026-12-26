// Lo que pasó con cada envío o anuncio a un grupo (CU-24, paso 6), para verlo en Resultados. Montos en céntimos.
// Usa marketing-datos.js y contactos-datos.js: cuántos lo recibieron, escribieron y compraron es lo mismo que se ve en Contactos.
// Cada uno es una campaña más. En Resultados van juntos en una sola fila, ENVIOS.
const ENVIOS = 'ENVIOS', PRECIO_MENSAJE = 26;               // lo que cobra WhatsApp por mensaje enviado; lo pone el sistema
(() => {
  const VALE = { laptops: 2300, iphone: 1700, frecuentes: 650, ausentes: 520, sorteo: 390 }, GASTO_RED = { ig: 21000, tik: 16500 };   // compra típica en soles; anuncios hasta ayer
  const DEMORA = { CEN: 8, MIR: 11, SIS: 23 }, hoy = dia(HOY_MKT), xs = [];
  let s = 240308;
  const azar = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  USOS.forEach((u) => {
    const g = GRUPOS.find((x) => x.id === u.g), gente = delGrupo(g), d0 = hoy - u.d, id = `envio-${u.id}`, wsp = u.tipo === 'wsp', can = wsp ? { wsp: 1 } : { ig: 1, tik: 1 };
    CAMP_MKT.push({ id, n: g.n, ico: g.ico, q: g.q, de: isoDe(d0), a: wsp ? isoDe(d0) : HOY_MKT, can, t: Object.keys(SUCURSALES), envio: u });
    if (wsp) GASTOS.push([id, 'wsp', isoDe(d0), isoDe(d0), u.personas * PRECIO_MENSAJE]);
    else Object.keys(can).forEach((k) => GASTOS.push([id, k, isoDe(d0), AYER_MKT, GASTO_RED[k]]));
    for (let i = 0; i < u.escribio; i += 1) {
      const compra = i < u.compro, p = azar(), paso = compra ? 4 : p > .62 ? 1 : p > .56 ? 2 : 3, t = gente[Math.floor(azar() * gente.length)].suc;
      // Un mensaje se contesta el mismo día o el siguiente; un anuncio trae gente mientras está activo
      const d = wsp ? d0 + (azar() < .7 ? 0 : 1) : d0 + Math.floor(azar() * (u.d + 1)), ya = hoy - d, abierto = !compra && ya < 5 && azar() < .7;
      xs.push({ d, c: id, k: wsp ? 'wsp' : azar() < .6 ? 'ig' : 'tik', t, paso, bot: 3 + Math.round(azar() * 6), vend: paso > 2 ? Math.max(1, Math.round(DEMORA[t] * (.4 + azar() * 1.2))) : 0,
        monto: compra ? (Math.round(VALE[u.g] * (.7 + azar() * .6) / 10) * 10 - 1) * 100 : 0, dev: false, est: compra ? 'GANADO' : abierto ? (paso === 3 && azar() < .2 ? 'SEPARADO' : 'ABIERTO') : 'PERDIDO' });
    }
  });
  PERSONAS_MKT.push(...xs);
})();
