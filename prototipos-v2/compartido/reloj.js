// El reloj de una persona y sus horas (RF-ASI-02 a 06). Lo usan marcar.js y asistencia.js. Usa admin.js y pos-dibujos.js. Las horas van en minutos desde las 0:00.
const RELOJ = (() => {
  const h = (t) => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };
  const hora = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  const dura = (m) => { const a = Math.floor(m / 60), b = m % 60; return [a && plural(a, 'hora', 'horas'), b && plural(b, 'minuto', 'minutos')].filter(Boolean).join(' y ').replace(/ /g, '\u00a0').replace('\u00a0y', ' y'); };
  const punto = (m, r) => { const a = (m % 720) / 720 * 2 * Math.PI; return [(Math.sin(a) * r).toFixed(1), (-Math.cos(a) * r).toFixed(1)]; };
  const arco = (clase, de, a) => `<circle class="${clase}" r="168" pathLength="720" stroke-dasharray="${a - de} ${720 - (a - de)}" transform="rotate(${(de % 720) / 2 - 90})"/>`;
  // n = nombre, va = su horario [entra, sale] o null, e y s = lo que marcó, hasta = hasta dónde se pinta
  function persona(n, va, e, s, hasta = s) {
    const letra = (m) => { const [a, b] = punto(m, 214); return `<text x="${a}" y="${b}">${hora(m)}</text>`; }, bolita = (m) => { const [a, b] = punto(m, 168); return `<circle class="yo__p" cx="${a}" cy="${b}" r="15"/>`; };
    const dice = [va && `Horario de ${hora(va[0])} a ${hora(va[1])}`, e != null && `entrada a las ${hora(e)}`, s != null && `salida a las ${hora(s)}`].filter(Boolean).join(', ');
    return `<div class="yo" role="img" aria-label="${dice ? `${dice[0].toUpperCase()}${dice.slice(1)}` : 'Sin horario'}."><svg viewBox="-246 -236 492 472"><circle class="yo__f" r="168"/>${va ? arco('yo__h', va[0], va[1]) : ''}${e != null && hasta > e ? arco('yo__t', e, hasta) : ''}${e != null ? bolita(e) : ''}${s != null ? bolita(s) : ''}${va ? letra(va[0]) + letra(va[1]) : ''}</svg><span class="yo__c">${retrato(n)}</span></div>`;
  }
  return { h, hora, dura, punto, persona };
})();
