// Traer las marcas de un reloj marcador (RF-ASI-04, diseno.md §4.2). Usa admin.js, base.js, taller.js, pos-dibujos.js, reloj.js, personal-datos.js, asistencia-datos.js, asistencia-dias.js, asistencia-piezas.js y marcar-datos.js.
{
  const { hora } = RELOJ, { iso, mayus, fechaDe, cara, nombre } = ASI;
  const VISTAS = {
    'elegir': { titulo: 'Elegir el archivo' },
    'archivo-malo': { malo: true, titulo: 'Ese archivo no sirve' },
    'revisar': { paso: 'revisar', titulo: 'Lo que trae, marcas nuevas' },
    'revisar-ya-estaban': { paso: 'revisar', ver: 'ya', titulo: 'Las que ya estaban' },
    'revisar-sin-persona': { paso: 'revisar', ver: 'sin', titulo: 'Un código sin persona' },
    'revisar-con-persona': { paso: 'revisar', ver: 'sin', une: 'rsalazar', titulo: 'Código con su persona' },
    'revisar-errores': { paso: 'revisar', ver: 'mal', titulo: 'Filas con error' },
    'guardado': { paso: 'guardado', titulo: 'Marcas guardadas' },
    'repetido': { paso: 'revisar', repetido: true, ver: 'ya', titulo: 'Todo el archivo ya estaba' },
    'sin-reloj': { sinReloj: true, titulo: 'Ninguna tienda tiene reloj' },
  };
  const cfg = abrirVista(VISTAS, 'elegir'), YO = USUARIOS.find((x) => x.u === 'rmedina');
  $('#riel').innerHTML = riel(YO, PERFIL[YO.asig[0][0]].n, 'asistencia');
  if (cfg.sinReloj) MARCAN.MIR.reloj.on = false;
  const T = Object.keys(MARCAN).find((k) => MARCAN[k].reloj.on), R = T && MARCAN[T].reloj;

  // Lo que viene en el archivo: del 13 al 20 de febrero, un código y una hora por fila. El 13 ya se había traído
  const leer = DIAS.lector(EL_DIA, 980), de = (u) => COLABORADORES.find((c) => c.id === u), DE = '2027-02-13', A = '2027-02-20', FILAS = [];
  for (let n = dia(DE); n <= dia(A); n += 1) [[7, 'jramos'], [12, 'phuaman'], [15, 'rsalazar']].forEach(([cod, u]) => {
    const d = leer(de(u), iso(n)), dos = u === 'phuaman' && d.f === '2027-02-18' ? [476, 1028] : [d.e0, d.s0]; if (d.est !== 'fuera' && dos[0] != null) FILAS.push({ cod, f: d.f, e: dos[0], s: dos[1] }); });
  const ERRORES = [[31, 'La hora dice 26:10']];

  let PASO = cfg.paso || 'elegir', VER = cfg.ver || 'nuevas', UNE = cfg.une || '', MALO = cfg.malo;
  const personaDe = (cod) => CODIGOS[T][cod] || (cod === 15 ? UNE : ''), ya = (x) => cfg.repetido || x.f <= DE;
  const LISTA = { nuevas: () => FILAS.filter((x) => !ya(x) && personaDe(x.cod)), ya: () => FILAS.filter((x) => ya(x) && personaDe(x.cod)), sin: () => FILAS.filter((x) => !personaDe(x.cod)), mal: () => cfg.repetido ? [] : ERRORES };
  if (cfg.repetido) CODIGOS[T][15] = 'rsalazar';
  const cuantas = (k) => k === 'mal' ? LISTA.mal().length : LISTA[k]().length * 2, diaCorto = (f) => { const t = mayus(fechaDe(f)); return t.replace(' de febrero', ''); };
  const GRUPOS = { nuevas: ['Marcas nuevas', 'Se van a guardar', 'placa-verde-suave'], ya: ['Ya estaban', 'No se repiten', 'grafito-suave'], sin: ['Sin persona', 'Falta decir de quién son', 'etiqueta'], mal: ['Con error', 'No se guardan', 'falla-suave'] };
  const tabla = (xs, con = true) => `<table class="mr"><thead><tr>${con ? '<th scope="col">Persona</th>' : ''}<th scope="col">Día</th><th scope="col">Primera marca</th><th scope="col">Última marca</th></tr></thead><tbody>${xs.map((x) => `<tr>${con ? `<th scope="row"><span>${cara(de(personaDe(x.cod)).n)}${de(personaDe(x.cod)).n}</span></th>` : ''}<td>${diaCorto(x.f)}</td><td>${hora(x.e)}</td><td>${hora(x.s)}</td></tr>`).join('')}</tbody></table>`;
  const ordena = (xs) => [...xs].sort((a, b) => a.cod - b.cod || a.f.localeCompare(b.f));
  // Por persona, una abierta a la vez: un archivo puede traer cientos de marcas
  const porPersona = (xs) => [...new Set(xs.map((x) => x.cod))].map((cod, i) => { const p = de(personaDe(cod)), suyas = xs.filter((x) => x.cod === cod);
    return `<details class="de" name="persona"${i ? '' : ' open'}><summary>${cara(p.n)}<b>${p.n}</b><span>${suyas.length * 2} marcas</span>${linea('<path d="M18 10L32 24L18 38"/>')}</summary>${tabla(suyas, false)}</details>`; }).join('');
  const VERLO = {
    nuevas: () => { const xs = ordena(LISTA.nuevas()); return `<h2>Marcas nuevas</h2>${xs.length ? porPersona(xs) : '<p>Este archivo no trae ninguna.</p>'}`; },
    ya: () => `<h2>Ya estaban</h2><p>${cfg.repetido ? 'Todo este archivo ya se había traído. No hay nada que guardar.' : 'Las trajiste con otro archivo. No se guardan dos veces.'}</p>${porPersona(ordena(LISTA.ya()))}`,
    sin: () => { const xs = FILAS.filter((x) => x.cod === 15), libres = COLABORADORES.filter((c) => c.t === T && !c.salio && !Object.values(CODIGOS[T]).includes(c.id));
      return cfg.repetido ? '<h2>Sin persona</h2><p>Todos los códigos tienen su persona.</p>' : `<h2 id="t-cod">¿De quién es el código 15?</h2><p>${UNE ? 'La próxima vez ya lo sabremos.' : 'Si todavía no lo sabes, puedes guardar las demás y traer estas después.'}</p>
        <div class="quien" role="radiogroup" aria-labelledby="t-cod">${libres.map((c) => `<label><input type="radio" name="une" value="${c.id}"${UNE === c.id ? ' checked' : ''}>${cara(c.n)}${c.n}</label>`).join('')}<label><input type="radio" name="une" value=""${UNE ? '' : ' checked'}>Todavía no lo sé</label></div>${tabla(xs, false)}`; },
    mal: () => `<h2>Con error</h2>${LISTA.mal().length ? `<p>Estas filas no se entienden y no se guardan. Si hace falta, corrige ese día en Asistencia.</p><table class="mr"><thead><tr><th scope="col">Fila del archivo</th><th scope="col">Qué pasó</th></tr></thead><tbody>${ERRORES.map(([n, t]) => `<tr><th scope="row">${n}</th><td>${t}</td></tr>`).join('')}</tbody></table>` : '<p>Todas las filas se entienden.</p>'}`,
  };
  const cabeza = (acts = '') => `<header class="head"><a class="bola bola--lisa" href="web-asistencia.html?vista=recursos-humanos" aria-label="Volver a Asistencia">${linea(ICONOS.atras)}</a><h1 tabindex="-1">Traer marcas de un reloj</h1>${acts ? `<div class="head__acts">${acts}</div>` : ''}</header>`;
  const PASOS = {
    elegir: () => T ? `${cabeza()}<section class="panel trae"><div class="trae__r">${dibujoForma('reloj')}<h2>${R.n}, ${SUCURSALES[T]}</h2><p>Ya tienes sus marcas hasta ${R.ult}.</p></div>
        <div class="suelta${MALO ? ' suelta--mal' : ''}"><span class="bola bola--suave">${linea(ICONOS.recibo)}</span><h2>Suelta aquí el archivo del reloj</h2><p${MALO ? ' class="mal" role="alert"' : ''}>${MALO ? 'No pudimos leer «fotos-tienda.zip». Tiene que ser la lista de marcas que descarga el reloj, en Excel o en texto.' : 'Es la lista de marcas que descarga el reloj, en Excel o en texto. Primero verás qué trae; todavía no se guarda nada.'}</p><button class="btn btn--pri" type="button" data-archivo>Elegir archivo</button></div></section>`
      : `${cabeza()}<section class="panel">${vacio('hora', 'Ninguna tienda tiene un reloj marcador', 'El administrador lo enciende en Dispositivos, en la parte «Para marcar asistencia».', '<a class="btn btn--sec" href="web-asistencia.html?vista=recursos-humanos">Volver a Asistencia</a>')}</section>`,
    revisar: () => { const n = cuantas('nuevas'); return `${cabeza(`<button class="btn btn--sec btn--papel" type="button" data-otro>Elegir otro archivo</button>${n ? `<button class="btn btn--pri" type="button" data-guardar>Guardar ${n} marcas</button>` : ''}`)}
        <div class="body"><nav class="grupos" aria-label="Lo que trae el archivo">${Object.entries(GRUPOS).map(([k, [t, q, c]]) => `<button type="button" data-g="${k}" aria-pressed="${k === VER}"><b style="--f:var(--${cuantas(k) ? c : 'grafito-suave'})">${cuantas(k)}</b><span>${t}<small>${cuantas(k) ? q : 'Ninguna'}</small></span></button>`).join('')}</nav><section class="det" aria-label="Detalle">${VERLO[VER]()}</section></div>
        <footer class="foot archivo">${R.n}, ${SUCURSALES[T]}. Archivo «marcas-deposito.xlsx», del 13 al 20 de febrero.</footer>`; },
    guardado: () => { const n = cuantas('nuevas'), faltan = cuantas('sin'); return `${cabeza()}<section class="panel">${vacio('listo', `${n} marcas guardadas`, `Pedro ya no tiene por resolver el jueves 18.${faltan ? ` Quedaron ${faltan} sin guardar, porque falta decir de quién es el código 15.` : ''}`, '<a class="btn btn--pri" href="web-asistencia.html?vista=reloj-traido">Ver la asistencia</a>')}</section>`; },
  };
  function pintar(enfocar) { $('#main').innerHTML = PASOS[PASO](); const x = enfocar && $(enfocar); if (x) x.focus(); }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.closest('.proto')) return;
    const d = b.dataset;
    if ('archivo' in d) { PASO = 'revisar'; MALO = false; VER = 'nuevas'; pintar('h1'); }
    else if ('otro' in d) { PASO = 'elegir'; pintar('h1'); }
    else if ('g' in d) { VER = d.g; pintar(`[data-g="${VER}"]`); }
    else if ('guardar' in d) { PASO = 'guardado'; pintar('h1'); }
  });
  document.addEventListener('change', (e) => { if (e.target.name === 'une') { UNE = e.target.value; pintar(`[name="une"][value="${UNE}"]`); } });
  pintar();
}
