// Piezas comunes de Asistencia (web): fechas en palabras, opciones para tocar, motivos y las partes del módulo. Las usan asistencia.js y horarios.js.
// Usa admin.js, base.js, taller.js, pos-dibujos.js y reloj.js.
const ASI = (() => {
  const DIASEM = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
  const iso = (n) => new Date(n * 864e5).toISOString().slice(0, 10), semana = (f) => new Date(dia(f) * 864e5).getUTCDay();
  const delMes = (m) => MESES[Number(m.slice(5, 7)) - 1], mayus = (s) => s[0].toUpperCase() + s.slice(1), diaMes = (f) => `${Number(f.slice(8))} de ${delMes(f)}`, fechaDe = (f) => `${DIASEM[semana(f)]} ${diaMes(f)}`;
  const nombre = (c) => c.n.split(' ')[0], cara = (n) => `<span class="cara">${retrato(n)}</span>`;
  const HORA = /^([01]?\d|2[0-3]):[0-5]\d$/, lee = (t) => HORA.test((t || '').trim()) ? RELOJ.h(t.trim()) : null;
  // xs = [[valor, texto, dibujo]]; v = lo elegido
  const opciones = (id, xs, v, clase = '') => `<div class="ops-g ${clase}" role="radiogroup" aria-labelledby="t-${id}" aria-describedby="falta-${id}" data-campo="${id}">${xs.map(([k, t, i]) => `<label><input type="radio" name="${id}" value="${k}"${v === k ? ' checked' : ''}>${i ? linea(ICONOS[i]) : ''}${t}</label>`).join('')}</div>${aviso(id)}`;
  const pide = (id, t, xs, v, clase) => `<div class="campo"><span class="campo__label" id="t-${id}">${t}</span>${opciones(id, xs, v, clase)}</div>`;
  // Motivos para tocar, con «Otro motivo» para escribirlo. E = { mot, otro }
  const OTRO = 'Otro motivo';
  const pideMotivo = (E, t, xs) => `${pide('mot', t, [...xs, OTRO].map((x) => [x, x]), E.mot, 'ops-g--dos')}${E.mot === OTRO ? `<label class="campo"><span class="campo__label">¿Cuál?</span><input type="text" autocomplete="off" maxlength="120" data-campo="otro" aria-describedby="falta-otro" value="${esc(E.otro || '')}">${aviso('otro')}</label>` : ''}`;
  const faltaMotivo = (E) => [['mot', E.mot ? '' : 'Elige uno.'], ...(E.mot === OTRO ? [['otro', (E.otro || '').trim() ? '' : 'Escribe el motivo.']] : [])];
  const porque = (E) => E.mot === OTRO ? (E.otro || '').trim() : E.mot;
  // Las cinco partes del módulo. aqui = las que cambian sin salir de la página; de = quién mira, para que los enlaces del prototipo sigan con la misma persona
  const PARTES = [['dia', 'Día'], ['mes', 'Mes'], ['horarios', 'Horarios'], ['permisos', 'Permisos'], ['feriados', 'Feriados']];
  const IR = { dia: ['hoy', 'recursos-humanos'], mes: ['mes', 'recursos-humanos-mes'], horarios: ['jefa-horarios', 'horarios'], permisos: ['jefa-permisos', 'permisos'], feriados: ['jefa-feriados', 'feriados'] };
  const partes = (activa, aqui, de) => `<nav class="segmentos" aria-label="Partes de Asistencia">${PARTES.map(([k, t]) => { const on = k === activa ? ' aria-current="page"' : '';
    return aqui.includes(k) ? `<button type="button" data-ver="${k}"${on}>${t}</button>` : `<a href="web-${k === 'dia' || k === 'mes' ? 'asistencia' : 'horarios'}.html?vista=${IR[k][de === 'pleon' ? 0 : 1]}">${t}</a>`; }).join('')}</nav>`;
  return { DIASEM, MESES, iso, semana, delMes, mayus, diaMes, fechaDe, nombre, cara, lee, opciones, pide, OTRO, pideMotivo, faltaMotivo, porque, partes };
})();
