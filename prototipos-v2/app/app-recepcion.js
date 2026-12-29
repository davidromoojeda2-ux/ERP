// Recibir una compra en la app (CU-04). Cada lectura se simula tocando el visor.
{
  const AQUI = 'MIR';
  // van = lo leído o contado; mal = dañados [código, qué tiene]; mas = de más, por aprobar
  const MITAD = { 'SM-A556-256': 2 }, CASI = { 'SM-A556-256': 4, 'MOTO-G84-256': 1, 'EP-TA800': 10 }, TODO = { 'SM-A556-256': 4, 'MOTO-G84-256': 2, 'EP-TA800': 10 };
  const VISTAS = {
    'compras': { pane: 'compras', titulo: 'Compras que llegan' },
    'nada-llega': { pane: 'compras', vacio: true, titulo: 'Nada por llegar' },
    'compra': { pane: 'compra', van: MITAD, titulo: 'Una compra' },
    'escanear': { pane: 'equipo', titulo: 'Escanear, primero' },
    'escanear-varios': { pane: 'equipo', van: MITAD, titulo: 'Escanear IMEI' },
    'repetido': { pane: 'equipo', van: MITAD, hoja: 'repetido', titulo: 'IMEI repetido' },
    'ya-en-stock': { pane: 'equipo', van: MITAD, hoja: 'existe', titulo: 'Ya está en el stock' },
    'no-es-imei': { pane: 'equipo', van: MITAD, hoja: 'otro', titulo: 'No es un IMEI' },
    'de-mas': { pane: 'equipo', van: { 'SM-A556-256': 4 }, hoja: 'sobra', titulo: 'Llegó de más' },
    'escribir': { pane: 'escribir', van: MITAD, titulo: 'Escribir el IMEI' },
    'escribir-mal': { pane: 'escribir', van: MITAD, imei: '35210411870009', tocar: true, titulo: 'IMEI mal escrito' },
    'danado': { pane: 'danado', van: MITAD, titulo: 'Llegó dañado' },
    'danado-falta': { pane: 'danado', van: MITAD, tocar: true, titulo: 'Dañado, faltan datos' },
    'contar': { pane: 'contar', sku: 'EP-TA800', van: MITAD, n: 10, titulo: 'Contar accesorios' },
    'sin-internet': { pane: 'compra', van: MITAD, sinRed: true, titulo: 'Sin internet' },
    'revisar': { pane: 'revisar', van: CASI, mal: [['SM-A556-256', 'Caja rota']], mas: { 'EP-TA800': 2 }, titulo: 'Revisar diferencias' },
    'revisar-completo': { pane: 'revisar', van: TODO, titulo: 'Llegó todo' },
    'listo': { pane: 'listo', van: TODO, titulo: 'Recibida' },
    'listo-falta': { pane: 'listo', van: CASI, titulo: 'Recibida en parte' },
    'listo-sin-internet': { pane: 'listo', van: TODO, sinRed: true, titulo: 'Recibida sin internet' },
  };
  const pedida = new URLSearchParams(location.search).get('vista');
  const VISTA = VISTAS[pedida] ? pedida : 'compras';
  const cfg = VISTAS[VISTA], pantalla = $('.screen');
  const VACIO = () => ({ van: {}, cod: {}, mal: [], mas: {}, hoja: '', n: 0, imei: '', r: { fotos: 0, que: '' } });
  const S = { oc: 'OC-0058', sku: 'SM-A556-256', ...VACIO(), ...cfg };
  S.van = { ...S.van }; S.mas = { ...S.mas }; S.mal = [...S.mal];
  pantalla.dataset.vista = VISTA;

  const llegan = () => cfg.vacio ? [] : COMPRAS.filter((c) => (c.est === 'PEDIDA' || c.est === 'PARCIAL') && c.t === AQUI);
  const oc = () => COMPRAS.find((c) => c.id === S.oc);
  const lineas = () => oc().lin.map(([sku, pide, llego]) => ({ x: VAR[sku], sku, son: pide - llego })).filter((l) => l.son);
  const linea1 = () => lineas().find((l) => l.sku === S.sku);
  const vanDe = (sku) => S.van[sku] || 0;
  const unidades1 = (n) => plural(n, 'unidad', 'unidades');
  const cuantos = () => lineas().reduce((s, l) => s + vanDe(l.sku), 0), son = () => lineas().reduce((s, l) => s + l.son, 0);
  const esImei = (x) => x.p.serie.startsWith('imei'), nombreSerie = (x) => esImei(x) ? 'IMEI' : 'serie';
  const pelado = (t) => t.replace(/\W/g, '').toUpperCase();
  // Código inventado de la unidad n de un producto; el último número del IMEI es de control
  const codigo = (x, n) => esImei(x) ? imei(`352104118${70000 + n * 137}`) : `${x.sku.replace(/\W/g, '').slice(0, 5)}${4021 + n}`;

  // cod = lo leído o escrito de cada producto, en orden. Lo que la vista ya trae leído usa códigos inventados
  const inventar = (x) => { let n = 1; while (yaLeido(codigo(x, n))) n += 1; return codigo(x, n); };
  const yaLeido = (c) => Object.values(S.cod).flat().some((y) => pelado(y) === pelado(c));
  const ultimo = (sku) => (S.cod[sku] || []).at(-1) || '';
  const enGrupos = (x, t) => { const c = pelado(t); return esImei(x) ? `${c.slice(0, 6)} ${c.slice(6, 8)} ${c.slice(8, 14)} ${c[14]}` : c; };

  const barra = (t, dato) => `<header class="barra">${bola('atras', 'Volver', dato)}<h1 tabindex="-1">${t}</h1></header>`;
  const sinRed = () => S.sinRed ? '<div class="banner sin-red" role="status"><p>Sin internet. Sigue recibiendo.</p></div>' : '';
  const visor = () => `<button class="visor" type="button" data-leer aria-label="Leer código"><svg class="esquinas" viewBox="0 0 268 136" aria-hidden="true"><path d="M2 34V18A16 16 0 0 1 18 2H34M234 2H250A16 16 0 0 1 266 18V34M266 102V118A16 16 0 0 1 250 134H234M34 134H18A16 16 0 0 1 2 118V102"/></svg>${barras(VAR[S.sku].v.ean)}<i></i></button>`;
  const marca = (van, tot) => van >= tot ? `<span class="marca marca--si" role="img" aria-label="Listo">${linea(ICONOS.listo)}</span>` : `<em aria-label="${van} de ${tot}">${van ? `${van} de ${tot}` : tot}</em>`;
  const pie = (html) => `<div class="pie">${html}</div>`;
  const pri = (t, d) => `<button class="btn btn--pri" type="button" ${d}>${t}</button>`;
  const DANOS = ['Caja rota', 'Golpeado', 'No enciende', 'Otro'];

  const PANES = {
    compras: () => `<header class="barra">${bolaA('atras', 'Volver a Inventario', 'app-inventario.html')}<h1>Recibir una compra</h1></header><main class="cuerpo${llegan().length ? '' : ' listo'}">${llegan().length ? `<div class="filas">${llegan().map((c) => { const f = c.lin.reduce((s, l) => s + l[1] - l[2], 0); return `<button type="button" data-oc="${c.id}"><span class="bola bola--suave">${linea(ICONOS.recibir)}</span><span class="txt"><b>${PROV[c.prov].n}</b><small>${c.est === 'PARCIAL' ? `Faltan ${unidades1(f)}` : `${unidades1(f)}`}</small></span><em>${c.llega === AHORA ? 'Hoy' : fechaLarga(c.llega).slice(0, -5)}</em></button>`; }).join('')}</div>` : `<span class="bola bola--suave">${linea(ICONOS.recibir)}</span><h1>No esperas compras</h1><p>Aquí verás las que vienen a ${SUCURSALES[AQUI]}.</p>`}</main>`,
    compra: () => `${barra(PROV[oc().prov].n, 'data-pane="compras"')}${sinRed()}<main class="cuerpo"><div class="filas">${lineas().map((l) => `<button type="button" data-sku="${l.sku}">${ico(l.x.cat)}<span class="txt"><b>${nom(l.x)}</b><small>${l.x.serie ? `Escanea su ${nombreSerie(l.x)}` : 'Cuenta cuántos hay'}</small></span>${marca(vanDe(l.sku), l.son)}</button>`).join('')}</div>
        ${pie(pri(cuantos() ? 'Revisar y terminar' : 'Escanea para empezar', cuantos() ? 'data-pane="revisar"' : `data-sku="${lineas()[0].sku}"`))}</main>`,
    equipo: () => {
      const l = linea1(), n = vanDe(l.sku), danado = S.mal.filter(([s]) => s === l.sku).length;
      return `${barra(nom(l.x), 'data-pane="compra"')}${sinRed()}<main class="cuerpo">${visor()}
        ${n ? `<div class="leido" role="status">${ico(l.x.cat)}<div><b>${esc(ultimo(l.sku))}</b><small>${danado ? plural(danado, 'dañado', 'dañados') : l.x.p.serie === 'imei2' ? 'Leídos sus dos IMEI' : 'Leído'}</small></div>${linea(ICONOS.listo)}</div>` : `<p class="guia">Escanea el ${nombreSerie(l.x) === 'IMEI' ? 'IMEI de la primera caja' : 'código de serie de la primera caja'}</p>`}
        <p class="van"><b data-van>${n}</b><span> de ${l.son}</span></p>
        ${pie(`${n < l.son ? `<div class="dos-btn">${n ? '<button class="btn btn--sec" type="button" data-pane="danado">Llegó dañado</button>' : ''}<button class="btn btn--sec" type="button" data-pane="escribir"${n ? '' : ' style="grid-column:1/-1"'}>Escribir ${nombreSerie(l.x)}</button></div>` : '<button class="btn btn--sec" type="button" data-pane="danado">Llegó dañado</button>'}${pri(n < l.son ? 'Volver a la compra' : 'Seguir', 'data-pane="compra"')}`)}</main>`;
    },
    escribir: () => `${barra(`Escribir ${nombreSerie(VAR[S.sku])}`, 'data-pane="equipo"')}<main class="cuerpo anota"><label class="campo"><span class="campo__label">${esImei(VAR[S.sku]) ? 'Los 15 números de la caja' : 'La serie de la caja'}</span><input type="text" id="imei" data-campo="imei" aria-describedby="falta-imei" autocomplete="off" maxlength="20"${esImei(VAR[S.sku]) ? ' inputmode="numeric"' : ''} value="${esc(S.imei)}">${aviso('imei')}</label>${pie(pri('Agregar', 'data-agregar'))}</main>`,
    danado: () => { const x = VAR[S.sku]; return `${barra('Llegó dañado', 'data-pane="equipo"')}<main class="cuerpo anota"><div class="producto">${ico(x.cat)}<div><b>${nom(x)}</b><small>${esc(ultimo(S.sku))}</small></div></div>${grupo('que', '¿Qué tiene?', DANOS, S.r.que)}${campoFotos({ fotos: S.r.fotos }, x.cat, true)}${pie(pri('Guardar', 'data-guardar-dano'))}</main>`; },
    contar: () => { const l = linea1(); return `${barra(nom(l.x), 'data-pane="compra"')}${sinRed()}<main class="cuerpo"><p class="pregunta" style="padding-top:60px">¿Cuántos llegaron?</p><div class="cuantos">${bola('menos', 'Quitar uno', `data-n="-1"${S.n ? '' : ' disabled'}`)}<b data-cantidad role="status">${S.n}</b>${bola('mas', 'Agregar uno', 'data-n="1"')}</div><p class="guia">${S.n < l.son ? `Faltan ${l.son - S.n}` : S.n > l.son ? `Sobran ${S.n - l.son}` : 'Llegaron todos'}</p>${pie(pri('Guardar', 'data-guardar-n'))}</main>`; },
    revisar: () => {
      const xs = lineas(), filas = xs.flatMap((l) => {
        const f = l.son - vanDe(l.sku), m = S.mal.filter(([s]) => s === l.sku), s = S.mas[l.sku] || 0;
        const fila = (t, d, mal) => `<div>${ico(l.x.cat)}<span class="txt"><b>${nom(l.x)}</b><small${mal ? ' class="mal"' : ''}>${d}</small></span><em>${t}</em></div>`;
        return [f ? fila(f === 1 ? 'Falta 1' : `Faltan ${f}`, 'Se seguirá esperando') : '', m.length ? fila(plural(m.length, 'dañado', 'dañados'), m.map(([, q]) => q).join(', '), true) : '', s ? fila(s === 1 ? 'Sobra 1' : `Sobran ${s}`, 'Otra persona lo decide') : ''].filter(Boolean);
      });
      return `${barra(filas.length ? plural(filas.length, 'diferencia', 'diferencias') : 'Llegó todo', 'data-pane="compra"')}${sinRed()}<main class="cuerpo${filas.length ? '' : ' listo'}">${filas.length ? `<div class="filas">${filas.join('')}</div>` : `<span class="bola bola--suave">${linea(ICONOS.listo)}</span><h1>${unidades1(cuantos())}</h1><p>Todo coincide con la compra.</p>`}${pie(pri(`Recibir ${unidades1(cuantos())}`, 'data-pane="listo"'))}</main>`;
    },
    listo: () => { const f = son() - cuantos(), buenos = cuantos() - S.mal.length; return `<main class="cuerpo listo"><span class="bola bola--pri">${linea(ICONOS.listo)}</span><h1>${S.sinRed ? 'Recepción guardada' : 'Ya está en tu stock'}</h1><p>${S.sinRed ? 'Se enviará cuando vuelva el internet.' : f ? `Entraron ${unidades1(buenos)}. ${f === 1 ? 'Falta 1.' : `Faltan ${f}.`}` : `Entraron ${unidades1(buenos)}. La garantía de ${PROV[oc().prov].n} empieza hoy.`}</p>${pie('<button class="btn btn--sec" type="button" data-pane="compras">Ver otras compras</button>')}</main>`; },
  };
  const seguir = '<button class="btn btn--pri" type="button" data-cerrar>Seguir escaneando</button>';
  const HOJAS = {
    repetido: () => `<h2>Ya leíste este equipo</h2><p>Pasa a la siguiente caja.</p>${seguir}`,
    existe: () => `<h2>Este IMEI ya está en tu stock</h2><p>Separa la caja y avisa a ${oc().q}.</p>${seguir}`,
    otro: () => `<h2>Ese código no es un IMEI</h2><p>Busca en la caja el que dice IMEI.</p>${seguir}`,
    sobra: () => `<h2>Ya leíste los ${linea1().son} de esta compra</h2><p>¿Llegó uno de más?</p>${pri('Sí, llegó de más', 'data-sobra')}<button class="btn btn--sut" type="button" data-cerrar>No, seguir</button>`,
  };
  function pintar(alTitulo) {
    pantalla.innerHTML = `<div class="status"><span>10:20</span><span>${S.sinRed ? 'Sin internet&emsp;' : 'Wi-Fi '}82 %</span></div>${PANES[S.pane]()}${S.hoja ? `<div class="scrim"><div class="dialog" role="dialog" aria-modal="true" aria-label="Aviso">${HOJAS[S.hoja]()}</div></div>` : ''}`;
    if (!S.hoja) esperar($('[data-agregar], [data-guardar-dano]', pantalla), faltan, S.llena);
    if (S.hoja) $('.dialog .btn').focus({ focusVisible: false });
    else if (alTitulo) { const h = $('h1', pantalla); h.tabIndex = -1; h.focus({ focusVisible: false }); }
  }
  const faltaImei = () => {
    const t = $('#imei').value.replace(/\W/g, '');
    if (!esImei(VAR[S.sku])) return t ? '' : 'Escribe la serie.';
    return !/^\d{15}$/.test(t) ? `Son 15 números, ${t.length ? `escribiste ${t.length}` : 'búscalos en la caja'}.` : luhn(t.slice(0, 14)) !== t[14] ? 'Revisa los números, hay uno mal.' : '';
  };
  const faltanDano = () => [['que', S.r.que ? '' : 'Elige qué tiene.'], ['fotos', S.r.fotos ? '' : 'Toma al menos una foto.']];
  const faltan = () => S.pane === 'escribir' ? [['imei', faltaImei()]] : faltanDano();
  const leer = (escrito) => {
    const x = VAR[S.sku], c = escrito ? enGrupos(x, escrito) : inventar(x);
    if (yaLeido(c)) S.hoja = 'repetido';
    else if (vanDe(S.sku) >= linea1().son) S.hoja = 'sobra';
    else { S.van[S.sku] = vanDe(S.sku) + 1; (S.cod[S.sku] ||= []).push(c); }
  };
  Object.entries(S.van).forEach(([sku, n]) => { if (VAR[sku].serie) S.cod[sku] = Array.from({ length: n }, (_, i) => codigo(VAR[sku], i + 1)); });
  const irA = (p) => { S.pane = p; S.hoja = ''; S.llena = {}; pintar(true); };

  pantalla.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.oc) { Object.assign(S, VACIO(), { oc: d.oc }); irA('compra'); }
    else if (d.sku) { S.sku = d.sku; S.n = vanDe(d.sku) + (S.mas[d.sku] || 0) || linea1().son; irA(VAR[d.sku].serie ? 'equipo' : 'contar'); }
    else if (d.pane) { if (d.pane === 'danado') S.r = { fotos: 0, que: '' }; if (d.pane === 'escribir') S.imei = ''; irA(d.pane); }
    else if ('leer' in d) { leer(); pintar(); if (!S.hoja) $('.visor').focus({ focusVisible: false }); }
    else if ('cerrar' in d) { S.hoja = ''; pintar(); $('.visor').focus({ focusVisible: false }); }
    else if ('sobra' in d) { S.mas[S.sku] = (S.mas[S.sku] || 0) + 1; irA('compra'); }
    else if (d.n) { S.n = Math.max(0, S.n + Number(d.n)); pintar(); $(`[data-n="${d.n}"]`).focus({ focusVisible: false }); }
    else if ('guardarN' in d) { const l = linea1(); S.van[l.sku] = Math.min(S.n, l.son); S.mas[l.sku] = Math.max(0, S.n - l.son); irA('compra'); }
    else if ('agregar' in d) { if (sinFaltas(faltan())) { leer(S.imei); const h = S.hoja; irA('equipo'); if (h) { S.hoja = h; pintar(); } } }
    else if ('foto' in d || b.classList.contains('fotos__mas')) { S.r.fotos += 1; pintar(); $('.fotos__mas, .fotos button').focus(); }
    else if ('quitarFoto' in d) { S.r.fotos -= 1; pintar(); $('.fotos__mas').focus(); }
    else if ('guardarDano' in d) { if (sinFaltas(faltan())) { S.mal.push([S.sku, S.r.que]); irA('equipo'); } }
  });
  pantalla.addEventListener('input', (ev) => {
    if (ev.target.id === 'imei') S.imei = ev.target.value;
    if (ev.target.name === 'que') S.r.que = ev.target.value;
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && S.hoja) { S.hoja = ''; pintar(); } });
  pintar();
  if (cfg.tocar) $('.btn--pri').click();
  $('#proto-links').innerHTML = Object.entries(VISTAS).map(([k, v]) => `<a href="?vista=${k}"${k === VISTA ? ' aria-current="page"' : ''}>${v.titulo}</a>`).join('');
}
