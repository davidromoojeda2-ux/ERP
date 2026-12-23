// Marcar la asistencia en el dispositivo maestro (RF-ASI-02 y 03). Lo usan pos-marcar.html (tablet) y app-marcar.html (celular).
// Usa admin.js, base.js, pos-dibujos.js y personal-datos.js. Datos inventados: lunes 22/02/2027, tienda Centro. Las horas van en minutos desde las 0:00.
(() => {
  const h = (t) => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };
  const hora = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  const TOLERA = 5, REPETIDA = 2, MAS = 15;               // minutos: tolerancia, marca repetida y tiempo de más (diseno.md §4.3 y §5)
  const ANTES = 60;                                       // propuesta: si falta más de una hora para su salida, se pregunta antes de marcarla
  // Horario de hoy: entra, sale y refrigerio. donde = no le toca aquí
  const HOY = {
    aquispe: { va: ['9:00', '18:00'], ref: 60 }, dramos: { va: ['9:00', '18:00'], ref: 60 }, lvargas: { va: ['13:00', '22:00'], ref: 60 },
    mhuaman: { va: ['16:00', '20:00'], ref: 0 }, pleon: { va: ['9:00', '18:00'], ref: 60 },
    ktorres: { ref: 60, donde: 'Hoy descansa' }, rsalazar: { va: ['10:00', '19:00'], ref: 60, donde: 'Hoy en Miraflores' },
  };
  const gente = Object.keys(HOY).map((u) => { const c = COLABORADORES.find((x) => x.id === u); return { u, n: c.n, sinPin: c.falta === 'el PIN', ...HOY[u] }; });
  const quienEs = (u) => gente.find((x) => x.u === u), nombre = (x) => x.n.split(' ')[0];
  const JEFA = 'pleon', revisa = (u) => u === JEFA ? 'recursos humanos' : 'Patricia';     // nadie resuelve sus propios días
  const TEMPRANO = { pleon: ['8:40'], aquispe: ['8:51'] }, TARDE = { pleon: ['8:40'], aquispe: ['8:51'], dramos: ['8:58'], lvargas: ['12:55'] };

  const VISTAS = {
    'inicio': { titulo: 'Pantalla de espera' },
    'quien': { paso: 'quien', titulo: 'Quién eres' },
    'quien-tarde': { paso: 'quien', son: '18:04', ya: { ...TARDE, pleon: ['8:40', '18:01'] }, titulo: 'Quién eres, por la tarde' },
    'otros': { paso: 'otros', titulo: 'No veo mi foto' },
    'fotocheck': { paso: 'fotocheck', titulo: 'Mostrar el fotocheck' },
    'fotocheck-no': { paso: 'fotocheck', noLee: true, titulo: 'Fotocheck de otra tienda' },
    'pin': { paso: 'pin', yo: 'dramos', teclas: '1234', titulo: 'PIN' },
    'pin-mal': { paso: 'pin', yo: 'dramos', fallos: 1, titulo: 'PIN incorrecto' },
    'bloqueado': { paso: 'no', yo: 'dramos', fallos: 5, titulo: 'Falló 5 veces' },
    'sin-pin': { paso: 'no', yo: 'mhuaman', son: '15:56', ya: TARDE, titulo: 'Todavía no tiene PIN' },
    'entrada': { marca: 'dramos', titulo: 'Entrada' },
    'entrada-tarde': { marca: 'dramos', son: '9:12', titulo: 'Entrada, después de su hora' },
    'entrada-ayer': { marca: 'dramos', ayer: 'dramos', titulo: 'Entrada, ayer faltó su salida' },
    'entrada-descanso': { marca: 'ktorres', son: '10:03', titulo: 'Entrada en su descanso' },
    'entrada-otra-tienda': { marca: 'rsalazar', son: '9:57', titulo: 'Entrada, le tocaba otra tienda' },
    'repetida': { marca: 'dramos', son: '8:59', ya: { ...TEMPRANO, dramos: ['8:58'] }, titulo: 'Marcó dos veces' },
    'pregunta': { marca: 'dramos', son: '13:05', ya: TARDE, titulo: 'Marca antes de su salida' },
    'salida': { marca: 'dramos', son: '18:04', ya: TARDE, titulo: 'Salida' },
    'salida-antes': { marca: 'dramos', son: '15:30', ya: TARDE, seguro: true, titulo: 'Salida, antes de su hora' },
    'salida-de-mas': { marca: 'dramos', son: '18:40', ya: TARDE, titulo: 'Salida, tiempo de más' },
    'sin-internet': { paso: 'quien', sinRed: true, titulo: 'Sin internet' },
    'sin-internet-marcada': { marca: 'dramos', sinRed: true, titulo: 'Entrada sin internet' },
    'sin-internet-tope': { paso: 'tope', sinRed: true, titulo: 'Tres días sin internet' },
  };
  const cfg = abrirVista(VISTAS, 'inicio'), pantalla = $('.screen'), CHICO = pantalla.classList.contains('screen--phone');
  const E = { paso: 'inicio', yo: '', teclas: '', fallos: 0, noLee: false, sinRed: false, ayer: '', ya: {}, que: '', cierra: false, ...cfg, son: h(cfg.son || '8:58') };
  E.ya = Object.fromEntries(Object.entries(cfg.ya || TEMPRANO).map(([u, xs]) => [u, xs.map(h)]));
  let reloj;

  // ---------- Qué se está marcando: la primera del día es la entrada y la última, la salida ----------
  function marcar(u, seguro) {
    const x = quienEs(u), ya = E.ya[u] || (E.ya[u] = []), ultima = ya[ya.length - 1];
    E.yo = u; E.paso = 'listo';
    if (!ya.length) { ya.push(E.son); E.que = 'entrada'; }
    else if (E.son - ultima < REPETIDA) E.que = 'repetida';
    else if (!seguro && !x.donde && h(x.va[1]) - E.son > ANTES) E.paso = 'pregunta';
    else { ya[1] = E.son; E.que = 'salida'; }
  }
  const dura = (m) => { const a = Math.floor(m / 60), b = m % 60; return [a && plural(a, 'hora', 'horas'), b && plural(b, 'minuto', 'minutos')].filter(Boolean).join(' y ').replace(/ /g, '\u00a0').replace('\u00a0y', ' y'); };
  function frase(x) {                                      // una sola frase: lo más útil para esa persona
    const [e, s] = E.ya[x.u], r = revisa(x.u);
    if (E.que === 'repetida') return 'No hace falta marcar otra vez.';
    if (x.donde && E.que === 'entrada') return x.va ? 'Hoy te tocaba Miraflores: allá verán que marcaste aquí.' : `Hoy es tu descanso. ${r[0].toUpperCase()}${r.slice(1)} lo revisará.`;
    if (E.que === 'entrada') {
      if (E.ayer === x.u) return `Ayer faltó tu salida. Dile a ${r} a qué hora te fuiste.`;
      const tarde = e - h(x.va[0]);
      return tarde > TOLERA ? `Llegaste ${dura(tarde)} después de tu hora.` : `Tu salida es a las ${x.va[1]}.`;
    }
    const pasa = x.va ? s - h(x.va[1]) : 0;
    if (pasa >= MAS) return `Saliste ${dura(pasa)} después de tu hora. ${r[0].toUpperCase()}${r.slice(1)} lo revisará.`;
    if (pasa < 0) return `Saliste ${dura(-pasa)} antes de tu hora.`;
    return `Hoy trabajaste ${dura(s - e - x.ref)}, sin contar el refrigerio.`;
  }

  // ---------- El reloj ----------
  const punto = (m, r) => { const a = (m % 720) / 720 * 2 * Math.PI; return [(Math.sin(a) * r).toFixed(1), (-Math.cos(a) * r).toFixed(1)]; };
  const arco = (clase, de, a) => `<circle class="${clase}" r="168" pathLength="720" stroke-dasharray="${a - de} ${720 - (a - de)}" transform="rotate(${(de % 720) / 2 - 90})"/>`;
  const marcas = (r1, r2) => Array.from({ length: 12 }, (_, i) => { const [a, b] = punto(i * 60, r1), [c, d] = punto(i * 60, r2); return `<path d="M${a} ${b}L${c} ${d}"/>`; }).join('');
  function relojPared() {
    const aguja = (m, largo, ancho) => { const [x, y] = punto(m, largo); return `<path d="M0 0L${x} ${y}" stroke-width="${ancho}"/>`; };
    return `<svg class="reloj" viewBox="-200 -200 400 400" aria-hidden="true"><circle r="186" fill="var(--papel)" stroke="var(--grafito)" stroke-width="22"/><g stroke="var(--contorno)" stroke-width="7" stroke-linecap="round">${marcas(146, 158)}</g>
      <g class="reloj__n">${[[12, 0, -112], [3, 118, 0], [6, 0, 116], [9, -118, 0]].map(([n, x, y]) => `<text x="${x}" y="${y}">${n}</text>`).join('')}</g>
      <g stroke="var(--tinta)" stroke-linecap="round">${aguja(E.son, 78, 15)}${aguja(E.son % 60 * 12, 128, 9)}</g><circle r="13" fill="var(--etiqueta)" stroke="var(--tinta)" stroke-width="6"/></svg>`;
  }
  // El mismo reloj, de una persona: su horario alrededor de su cara y, encima, desde que entró
  function relojDe(x) {
    const [e, s] = E.ya[x.u] || [], hasta = s ?? (E.paso === 'pregunta' ? E.son : 0), v = x.va && !(x.donde) ? x.va.map(h) : null;
    const letra = (m) => { const [a, b] = punto(m, 214); return `<text x="${a}" y="${b}">${hora(m)}</text>`; }, bolita = (m) => { const [a, b] = punto(m, 168); return `<circle class="yo__p" cx="${a}" cy="${b}" r="15"/>`; };
    const dice = v ? `Tu horario es de ${x.va[0]} a ${x.va[1]}. ` : '';
    return `<div class="yo" role="img" aria-label="${dice}Entraste a las ${hora(e)}${s ? ` y saliste a las ${hora(s)}` : ''}."><svg viewBox="-246 -236 492 472"><circle class="yo__f" r="168"/>${v ? arco('yo__h', v[0], v[1]) : ''}${hasta > e ? arco('yo__t', e, hasta) : ''}${bolita(e)}${s ? bolita(s) : ''}${v ? letra(v[0]) + letra(v[1]) : ''}</svg><span class="yo__c">${retrato(x.n)}</span></div>`;
  }

  // ---------- Piezas ----------
  const boton = (t, acc, clase = 'btn--sec') => `<button class="btn ${clase}" type="button" data-acc="${acc}">${t}</button>`;
  const cabeza = (atras) => `<header class="mc__cab${E.sinRed ? ' mc__cab--no' : ''}">${bola('atras', 'Volver', `data-acc="${atras}"`, 'bola--lisa')}<p>${E.sinRed ? `${linea(ICONOS.sinRed)}Sin internet, marca igual` : 'Tienda Centro'}</p><time>${hora(E.son)}</time></header>`;
  function persona(x) {
    const ya = (E.ya[x.u] || []).length, dice = x.donde || ['', 'Ya entró', 'Ya salió'][ya];
    return `<button type="button" data-yo="${x.u}">${fotocheck(x.n, dice, ya > 1 ? 'foto--sale' : '', !x.donde && ya ? 'ok' : '')}</button>`;
  }
  const puntos = () => `<div class="ptos${E.fallos && !E.teclas ? ' ptos--mal' : ''}" role="img" aria-label="${plural(E.teclas.length, 'número escrito', 'números escritos')}">${Array.from({ length: 6 }, (_, i) => `<i${i < E.teclas.length ? ' class="on"' : ''}></i>`).join('')}</div>`;
  const teclado = () => `<div class="tecl" role="group" aria-label="Teclado">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-tecla="${n}">${n}</button>`).join('')}<span></span><button type="button" data-tecla="0">0</button><button type="button" data-tecla="b" aria-label="Borrar">${linea(ICONOS.borrar)}</button></div>`;
  const QR = [[0, 0, 18], [32, 0, 18], [0, 32, 18]].map(([x, y, s]) => `<path d="M${x + 3} ${y + 3}h${s - 6}v${s - 6}h-${s - 6}z" fill="none" stroke="var(--tinta)" stroke-width="5"/><rect x="${x + 7}" y="${y + 7}" width="4" height="4"/>`).join('') + '<path d="M24 0h5v9h-5zM24 14h5v8h-5zM0 23h9v5h-9zM14 24h8v5h-8zM26 27h7v7h-7zM38 24h12v5h-12zM24 39h6v11h-6zM35 36h5v5h-5zM44 34h6v7h-6zM36 45h14v5h-14z"/>';
  const camara = () => `<button class="cam${E.noLee ? ' cam--no' : ''}" type="button" data-acc="leyo" aria-label="Cámara: lee el fotocheck"><svg viewBox="140 46 280 342" aria-hidden="true"><path d="M212 -300L272 104M348 -300L288 104" stroke="var(--placa-petroleo)" stroke-width="16"/><g transform="translate(192 96)"><rect width="176" height="250" rx="18" fill="var(--papel)"/><rect x="66" y="12" width="44" height="10" rx="5" fill="var(--borde)"/><svg x="48" y="34" width="80" height="86">${retrato('Diego Ramos')}</svg><g transform="translate(44 136) scale(1.76)">${QR}</g></g><g class="cam__m" fill="none" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M152 104V64H192M368 64H408V104M408 330V370H368M192 370H152V330"/></g></svg></button>`;

  // ---------- Pantallas ----------
  const P = {
    inicio: () => `<div class="esp">${relojPared()}<div class="esp__d"><p class="esp__t"><img src="../compartido/marca/icono.svg" alt="">Tech Solutions, Centro</p><time class="esp__h">${hora(E.son)}</time><p class="esp__f">Lunes 22 de febrero</p>
      ${boton('Marcar asistencia', 'quien', 'btn--pri')}<a class="btn btn--sec" href="${CHICO ? 'app-pin.html' : 'pos-caja.html'}">${CHICO ? 'Vender' : 'Ir a la caja'}</a></div></div>`,
    quien: () => `${cabeza('inicio')}<h1 tabindex="-1">¿Quién eres?</h1><div class="gente" data-lista>${gente.filter((x) => !x.donde).map(persona).join('')}</div><div class="acts">${boton(`${linea(ICONOS.escanear)}Usar mi fotocheck`, 'fotocheck')}${boton('No veo mi foto', 'otros', 'btn--sut')}</div>`,
    otros: () => `${cabeza('quien')}<h1 tabindex="-1">¿Quién eres?</h1><p class="baja">Hoy no les toca en esta tienda, pero pueden marcar.</p><div class="gente gente--pocos">${gente.filter((x) => x.donde).map(persona).join('')}</div><p class="mc__pie">¿Tampoco estás aquí? Avísale a Patricia.</p>`,
    fotocheck: () => `${cabeza('quien')}<h1 tabindex="-1">Muestra tu fotocheck</h1>${E.noLee ? '<p class="mc__mal" role="alert">Ese fotocheck no es de esta tienda.</p>' : '<p class="baja">Con el código hacia la cámara.</p>'}${camara()}<div class="acts">${boton('Buscar mi foto', 'quien')}</div>`,
    pin() {
      const x = quienEs(E.yo), q = 5 - E.fallos;
      return `${cabeza('quien')}<div class="mc__pin"><div class="solo"><span class="mc__cara">${retrato(x.n)}</span><h1 tabindex="-1">${nombre(x)}, pon tu PIN</h1>${puntos()}<p class="pide" role="alert">${E.fallos ? `PIN incorrecto, te ${q === 1 ? 'queda 1 intento' : `quedan ${q} intentos`}` : ''}</p></div>${teclado()}</div>`;
    },
    no() {
      const x = quienEs(E.yo), que = (E.ya[x.u] || []).length ? 'salida' : 'entrada', r = revisa(x.u);
      return `${cabeza('quien')}<div class="mc__no"><span class="mc__cara mc__cara--no">${retrato(x.n)}<i>${linea(ICONOS.candado)}</i></span><h1 tabindex="-1">${x.sinPin ? `${nombre(x)}, todavía no tienes PIN` : `${nombre(x)}, no puedes marcar`}</h1><p>${x.sinPin ? '' : 'Fallaste 5 veces, pero sí puedes vender. '}Pídele a ${r} que anote tu ${que}.</p>${boton('Entendido', 'inicio', 'btn--pri')}</div>`;
    },
    tope: () => `${cabeza('inicio').replace('Sin internet, marca igual', 'Sin internet desde el viernes')}<div class="mc__no"><span class="mc__cara mc__cara--ico">${linea(ICONOS.sinRed)}</span><h1 tabindex="-1">Falta internet para marcar</h1><p>Este equipo lleva 3 días sin conexión. Lo que ya marcaron está guardado; hoy, Patricia anota las horas.</p>${boton('Probar otra vez', 'red', 'btn--pri')}</div>`,
    pregunta() {
      const x = quienEs(E.yo);
      return `<div class="fin fin--ask">${relojDe(x)}<div class="fin__d"><h1 tabindex="-1">${nombre(x)}, ¿ya te vas?</h1><p>Tu salida es a las ${x.va[1]}. El refrigerio no se marca.</p><div class="fin__b">${boton('Marcar mi salida', 'salgo', 'btn--pri')}${boton('Todavía no', 'inicio')}</div></div></div>`;
    },
    listo() {
      const x = quienEs(E.yo), ya = E.ya[x.u], sale = E.que === 'salida' || (E.que === 'repetida' && ya.length > 1);
      return `<div class="fin fin--${sale ? 'sale' : 'entra'}">${relojDe(x)}<div class="fin__d" role="status"><h1 tabindex="-1">${E.que === 'repetida' ? `${nombre(x)}, ya marcaste` : sale ? `Hasta luego, ${nombre(x)}` : `Hola, ${nombre(x)}`}</h1><p class="fin__q">${linea(sale ? ICONOS.puerta : ICONOS.sol)}${sale ? 'Salida' : 'Entrada'}</p><strong>${hora(sale ? ya[1] : ya[0])}</strong><p class="fin__f">${frase(x)}</p>
        ${E.sinRed ? `<p class="fin__s">${linea(ICONOS.sinRed)}Guardada. Se envía sola cuando vuelva internet.</p>` : ''}${boton('Listo', 'inicio', 'btn--pri')}<span class="fin__c${E.cierra ? ' fin__c--va' : ''}" aria-hidden="true"></span></div></div>`;
    },
  };
  ICONOS.puerta = '<path d="M27 8H10V40H27M20 24H42M33 15L42 24L33 33"/>';

  function pintar(foco = true) {
    clearTimeout(reloj);
    pantalla.innerHTML = `<main class="mc mc--${E.paso}">${P[E.paso]()}</main>`;
    pantalla.dataset.paso = E.paso;
    const t = $('h1', pantalla); if (foco && t) t.focus({ preventScroll: true });
    if (E.paso === 'listo' && E.cierra) reloj = setTimeout(() => ir('inicio'), 6000);   // se cierra sola para la siguiente persona
  }
  function ir(paso, mas = {}) { Object.assign(E, { paso, teclas: '', noLee: false, ...mas }); pintar(); }
  const elegir = (u) => ir(quienEs(u).sinPin ? 'no' : 'pin', { yo: u, fallos: 0 });
  function teclear(k) {
    E.teclas = k === 'b' ? E.teclas.slice(0, -1) : E.teclas.length < 6 ? E.teclas + k : E.teclas;
    if (E.teclas.length === 6) {
      if (E.teclas !== '000000') { E.cierra = true; marcar(E.yo); E.teclas = ''; return pintar(); }
      E.fallos += 1; E.teclas = '';
      if (E.fallos === 5) return ir('no');
    }
    pintar(false);
    const b = $(`[data-tecla="${k}"]`); if (b) b.focus({ preventScroll: true });
  }
  const ACC = {
    inicio: () => ir('inicio'), quien: () => ir('quien'), otros: () => ir('otros'), fotocheck: () => ir('fotocheck'), leyo: () => elegir('dramos'),
    salgo: () => { marcar(E.yo, true); E.cierra = true; pintar(); }, red: () => ir('quien', { sinRed: false }),
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-acc], [data-yo], [data-tecla]'); if (!b) return;
    if (b.dataset.acc) ACC[b.dataset.acc](); else if (b.dataset.yo) elegir(b.dataset.yo); else teclear(b.dataset.tecla);
  });
  document.addEventListener('keydown', (e) => {
    if (E.paso !== 'pin' || e.ctrlKey || e.altKey || e.metaKey) return;
    if (/^\d$/.test(e.key)) teclear(e.key); else if (e.key === 'Backspace') teclear('b');
  });
  if (cfg.marca) marcar(cfg.marca, cfg.seguro);
  pintar(false);
})();
