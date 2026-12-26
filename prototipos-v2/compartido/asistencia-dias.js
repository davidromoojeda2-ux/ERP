// Cómo salió un día: lo que marcó, lo que se corrigió y cuánto cuenta (RF-ASI-05). Lo usan la web (asistencia.js) y la app (app-mi-asistencia.js), para que muestren lo mismo.
// Usa taller.js, reloj.js, personal-datos.js, asistencia-datos.js. HOYES y SON = el día y la hora de la pantalla.
const DIAS = (() => {
  const { h } = RELOJ, semana = (f) => new Date(dia(f) * 864e5).getUTCDay();
  const TOLERA = 5, MAS = 15;                                              // minutos: tolerancia y desde cuándo cuenta el tiempo de más (diseno.md §5)
  // Lo que marcó más lo que se corrigió: la marca queda como estaba (RF-ASI-06)
  const azar = (u, f, n) => [...`${u}${f}`].reduce((s, x) => (s * 31 + x.charCodeAt(0)) % 9973, 7) % n;
  const lector = (HOYES, SON) => function diaDe(c, f) {
    const [a, b, ref, libres] = HORARIO[c.id], x = (DISTINTO[c.id] || {})[f] || {}, fx = x.fijo || {}, hoy = f === HOYES, va = [h(a), h(b)], libre = libres.includes(semana(f));
    const marca = (k) => { if (k in x) return x[k] ? h(x[k]) : null; if (libre || FERIADOS[f] || f > HOYES) return null;
      if (hoy) { const t = k === 'e' ? HOY_MARCO[c.id] ? h(HOY_MARCO[c.id]) : va[0] - 3 : va[1] + 3; return t <= SON && !(k === 'e' && c.id === 'mhuaman') ? t : null; }
      return k === 'e' ? va[0] - 2 - azar(c.id, f, 11) : va[1] + azar(f, c.id, 10); };
    const puso = (k) => fx.que === 'vino' && fx[k] ? h(fx[k]) : null, e0 = marca('e'), s0 = marca('s'), e = puso('e') ?? e0, s = puso('s') ?? s0;
    const d = { c, f, va: libre || FERIADOS[f] ? null : va, ref, e, s, e0, s0, por: x.por || '', x, fx, hoy, tarde: 0, mas: 0, antes: 0 };
    if (f < c.entro || (c.salio && f > c.salio)) return { ...d, va: null, est: 'fuera' };
    if (d.va && e != null) { const t = e - va[0]; d.tarde = t > TOLERA ? t : 0; }
    if (d.va && s != null) { d.antes = Math.max(0, va[1] - s); d.mas = s - va[1] >= MAS ? s - va[1] : 0; }
    const est = d.por ? 'por' : ['falta', 'permiso', 'medico'].includes(fx.que) ? fx.que : FERIADOS[f] ? 'feriado' : libre && e == null ? 'libre' : f > HOYES ? 'viene' : hoy && e == null ? SON < va[0] ? 'viene' : 'espera' : hoy && s == null ? 'esta' : 'vino';
    return { ...d, est };
  };
  // Qué casilla le toca en el mes
  const tipo = (d) => d.est === 'por' ? 'por' : ['falta', 'permiso', 'medico', 'libre', 'feriado', 'fuera', 'viene', 'espera'].includes(d.est) ? d.est : d.tarde ? 'tarde' : d.fx.que === 'demas' && d.fx.si ? 'mas' : d.va ? 'ok' : d.fx.si ? 'suyo' : 'libre';
  return { lector, tipo };
})();
