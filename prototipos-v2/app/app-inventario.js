// Inventario en la app. Cada lectura se simula tocando el visor.
{
  const AQUI = 'MIR';
  const VISTAS = {
    'inicio': { pane: 'inicio', titulo: 'Inicio' },
    'producto': { pane: 'producto', sku: 'SM-A556-256', titulo: 'Stock de un producto' },
    'unidad': { pane: 'unidad', titulo: 'Historial de un equipo' },
    'no-encontrado': { pane: 'nada', titulo: 'No encontrado' },
    'contar-que': { pane: 'contarQue', titulo: 'Contar: elegir' },
    'contar': { pane: 'contar', leidos: 23, titulo: 'Contar equipos' },
    'contar-cantidad': { pane: 'cantidad', sku: 'EP-TA800', n: 6, cat: 'acc', titulo: 'Contar por cantidad' },
    'contar-duda': { pane: 'contar', leidos: 23, hoja: 'duda', titulo: 'Equipo de otra tienda' },
    'contar-sin-internet': { pane: 'contar', leidos: 23, sinRed: true, titulo: 'Contar sin internet' },
    'contar-fin': { pane: 'contarFin', leidos: 23, titulo: 'Diferencias' },
    'contar-cuadra': { pane: 'contarFin', cat: 'aud', leidos: 2, titulo: 'Todo cuadra' },
    'contar-listo': { pane: 'listo', t: 'Conteo enviado', d: 'Otra persona lo aprueba.', titulo: 'Conteo enviado' },
    'enviar-a': { pane: 'enviarA', titulo: 'Enviar: elegir tienda' },
    'enviar': { pane: 'enviar', leidos: 0, titulo: 'Enviar lo que piden' },
    'enviar-libre': { pane: 'enviar', a: 'SIS', leidos: 2, titulo: 'Enviar: escanear' },
    'enviar-listo': { pane: 'listo', t: 'En camino a Centro', d: '3 productos', titulo: 'Enviado' },
    'recibir': { pane: 'recibir', leidos: 0, titulo: 'Recibir' },
    'recibir-mitad': { pane: 'recibir', leidos: 2, titulo: 'Recibir, a la mitad' },
    'recibir-falta': { pane: 'recibir', leidos: 3, hoja: 'falta', titulo: 'Recibir con faltante' },
    'recibir-listo': { pane: 'listo', t: 'Ya está en tu stock', d: '4 productos de Centro', titulo: 'Recibido' },
  };
  const pedida = new URLSearchParams(location.search).get('vista');
  const VISTA = VISTAS[pedida] ? pedida : 'inicio';
  const S = { hoja: '', cat: 'cel', extra: [], cuenta: {}, ...VISTAS[VISTA] };
  const pantalla = $('.screen');
  pantalla.dataset.vista = VISTA;
  const ir = (v) => { location.search = `?vista=${v}`; };

  const productos = (n) => plural(n, 'producto', 'productos');
  const barra = (t, atras) => `<header class="barra">${bolaA('atras', 'Volver', `?vista=${atras}`)}<h1>${t}</h1></header>`;
  const visor = `<button class="visor" type="button" data-leer aria-label="Leer código"><svg class="esquinas" viewBox="0 0 268 136" aria-hidden="true"><path d="M2 34V18A16 16 0 0 1 18 2H34M234 2H250A16 16 0 0 1 266 18V34M266 102V118A16 16 0 0 1 250 134H234M34 134H18A16 16 0 0 1 2 118V102"/></svg>${barras(VAR['SM-A556-256'].v.ean)}<i></i></button>`;
  const fila = (x, extra = '', sub = x.sku) => `<div data-sku="${x.sku}">${ico(x.cat)}<span class="txt"><b>${nom(x)}</b><small>${sub}</small></span>${extra}</div>`;
  const marca = (van, son) => van >= son ? `<span class="marca marca--si" role="img" aria-label="Listo">${linea(ICONOS.listo)}</span>` : `<span class="marca" role="img" aria-label="${van} de ${son}">${son > 1 ? `${van}/${son}` : ''}</span>`;
  const leido = (x, d) => `<div class="leido" role="status">${ico(x.cat)}<div><b>${nom(x)}</b><small>${d}</small></div>${linea(ICONOS.listo)}</div>`;
  const accion = (i, t, d, v) => `<a href="?vista=${v}"><span class="bola bola--suave">${linea(ICONOS[i])}</span><span class="txt"><b>${t}</b>${d ? `<small>${d}</small>` : ''}</span></a>`;

  // Un traslado se lee de uno en uno
  const cola = (t) => t.lineas.flatMap(([sku, n]) => Array(n).fill(sku));
  const LLEGA = TR['TR-0041'], PIDE = TR['TR-0043'];
  const LIBRE = ['MOTO-G84-256', 'LOG-M185', 'LOG-M185', 'SM-A556-256', 'CBL-CC-1M'];
  const filasDe = (t, van) => `<div class="filas">${t.lineas.map(([sku, n]) => fila(VAR[sku], marca(van.filter((x) => x === sku).length, n))).join('')}</div>`;
  // Lo que se lee al contar. En celulares falta un iPhone azul y sobra un G84, para que haya diferencias
  const delGrupo = (c) => VARIANTES.filter((x) => c === 'todo' || raizDe(x.cat) === c);
  const real = (x) => hay(x, AQUI) + (x.sku === 'MOTO-G84-256' ? 1 : x.sku === 'IP15-128-AZ' ? -1 : 0);
  const lecturas = () => delGrupo(S.cat).flatMap((x) => Array(real(x)).fill(x.sku));
  const contadas = () => [...lecturas().slice(0, S.leidos), ...S.extra];
  const contado = (x) => S.cat === 'acc' ? S.cuenta[x.sku] || 0 : contadas().filter((s) => s === x.sku).length;
  const diferencias = () => delGrupo(S.cat).map((x) => [x, hay(x, AQUI), contado(x)]).filter(([, s, c]) => s !== c);
  const nombreGrupo = () => S.cat === 'todo' ? 'Toda la tienda' : CAT[S.cat].n;
  const accesorios = VARIANTES.filter((x) => raizDe(x.cat) === 'acc' && hay(x, AQUI));

  const PANES = {
    inicio: () => `<h1 class="titulo">Inventario</h1>
      <form class="busca" role="search"><label class="search">${linea(ICONOS.buscar)}<span class="sr">Buscar producto, serie o IMEI</span><input id="q" type="search" autocomplete="off" placeholder="Producto o IMEI"></label><a class="bola bola--suave" href="?vista=unidad" aria-label="Escanear">${linea(ICONOS.escanear)}</a></form>
      <section class="espera heroe"><div class="espera__q"><span class="bola bola--lisa">${linea(ICONOS.traslado)}</span><div><h2>Llegan ${suma(LLEGA, 1)} de ${SUCURSALES[LLEGA.de]}</h2><p>Salieron a las ${LLEGA.f.slice(-5)}</p></div></div><a class="btn btn--pri" href="?vista=recibir">Recibir</a></section>
      <main class="cuerpo"><div class="filas">${accion('vender', `${SUCURSALES[PIDE.a]} te pide ${suma(PIDE, 1)}`, '2 cargadores y 1 celular', 'enviar')}${accion('recibir', 'Recibir una compra', 'Intcomex llega hoy', '').replace('?vista=', 'app-recepcion.html')}${accion('traslado', 'Enviar a otra tienda', '', 'enviar-a')}${accion('contar', 'Contar', 'Último: 15 de febrero', 'contar-que')}</div></main>${menuApp('inventario')}`,
    producto: () => {
      const x = VAR[S.sku], cam = enCamino(x.sku);
      return `${barra('Stock', 'inicio')}<main class="cuerpo ficha"><span class="retrato">${foto(x.cat)}</span><h2>${nom(x)}</h2><p class="sub">${x.sku}</p>
        <div class="cifra"><b>${hay(x, AQUI)}</b><span>en ${SUCURSALES[AQUI]}</span></div>
        <dl class="leyenda">${TIENDAS.filter((t) => t !== AQUI).map((t) => `<div${hay(x, t) ? '' : ' class="resto"'}><dt>${SUCURSALES[t]}</dt><dd>${hay(x, t)}</dd></div>`).join('')}${cam ? `<div class="resto"><dt>En camino</dt><dd>${cam}</dd></div>` : ''}</dl>
        ${hay(x, AQUI) ? '<div class="pie"><a class="btn btn--pri" href="?vista=enviar-a">Enviar a otra tienda</a></div>' : ''}</main>`;
    },
    unidad: () => `${barra('Historial', 'inicio')}<main class="cuerpo ficha"><span class="retrato">${foto('cel')}</span><h2>${nom(VAR[UNIDAD.sku])}</h2><p class="sub">${UNIDAD.imeis[0]}</p><span class="pildora">${UNIDAD.est}</span>
      <ol class="historia" style="margin-top:30px">${UNIDAD.pasos.map(([i, t, d]) => `<li><span class="bola bola--suave">${linea(ICONOS[i])}</span><div><b>${t}</b><small>${d}</small></div></li>`).join('')}</ol></main>`,
    nada: () => `${barra('Buscar', 'inicio')}<main class="cuerpo listo"><span class="bola bola--suave">${linea(ICONOS.buscar)}</span><h1>No encontramos ese código</h1><p>Prueba con el nombre del producto.</p></main>`,
    contarQue: () => `${barra('¿Qué vas a contar?', 'inicio')}<main class="cuerpo"><div class="elige">${['cel', 'comp', 'acc', 'aud'].map((c) => `<button type="button" data-cat="${c}">${ico(c)}${CAT[c].n}</button>`).join('')}<button class="ancho" type="button" data-cat="todo"><span class="bola">${linea(ICONOS.todo)}</span>Toda la tienda</button></div></main>`,
    contar: () => `${barra(nombreGrupo(), 'contar-que')}${S.sinRed ? '<div class="banner sin-red" role="status"><p>Sin internet. Sigue contando.</p></div>' : ''}
      <main class="cuerpo">${visor}${contadas().length ? leido(VAR[contadas().at(-1)], VAR[contadas().at(-1)].cat === 'cel' ? imei(`352104118${70000 + contadas().length * 137}`) : contadas().at(-1)) : '<p class="guia">Escanea el primero</p>'}<div class="cifra"><b data-contados>${contadas().length}</b><span>contados</span></div><div class="pie"><button class="btn btn--pri" type="button" data-pane="contarFin"${contadas().length ? '' : ' disabled'}>Terminar</button></div></main>`,
    cantidad: () => `${barra('Accesorios', 'contar-que')}<main class="cuerpo">${visor}${leido(VAR[S.sku], S.sku)}<p class="pregunta" style="padding-top:16px">¿Cuántos hay?</p><div class="cuantos">${bola('menos', 'Quitar uno', 'data-n="-1"')}<b data-cantidad role="status">${S.n}</b>${bola('mas', 'Agregar uno', 'data-n="1"')}</div><div class="pie"><button class="btn btn--pri" type="button" data-leer>Siguiente producto</button><button class="btn btn--sut" type="button" data-pane="contarFin">Terminar</button></div></main>`,
    contarFin: () => {
      const d = diferencias();
      if (!d.length) return `${barra(nombreGrupo(), 'contar-que')}<main class="cuerpo listo"><span class="bola bola--suave">${linea(ICONOS.listo)}</span><h1>Todo cuadra</h1><p>Contaste ${contadas().length}.</p><div class="pie"><button class="btn btn--pri" type="button" data-listo="Conteo guardado" data-d="${nombreGrupo()}">Guardar conteo</button></div></main>`;
      return `${barra(`Hay ${plural(d.length, 'diferencia', 'diferencias')}`, 'contar-que')}<main class="cuerpo"><div class="filas">${d.map(([x, s, c]) => fila(x, `<em>${c < s ? `Falta ${s - c}` : `Sobra ${c - s}`}</em>`, `Contaste ${c}, debe haber ${s}`)).join('')}</div>
        <div class="pie"><button class="btn btn--pri" type="button" data-listo="${S.sinRed ? 'Conteo guardado' : 'Conteo enviado'}" data-d="${S.sinRed ? 'Se enviará cuando vuelva el internet.' : 'Otra persona lo aprueba.'}">Enviar para aprobar</button><button class="btn btn--sut" type="button" data-cat="${S.cat}">Contar de nuevo</button></div></main>`;
    },
    enviarA: () => `${barra('¿A qué tienda?', 'inicio')}<main class="cuerpo"><div class="elige elige--uno">${TIENDAS.filter((t) => t !== AQUI).map((t) => `<button type="button" data-a="${t}"><span class="bola">${linea(ICONOS.tienda)}</span>${SUCURSALES[t]}</button>`).join('')}</div></main>`,
    enviar: () => {
      if (S.a) {
        const van = LIBRE.slice(0, S.leidos), skus = [...new Set(van)];
        return `${barra(`Enviar a ${SUCURSALES[S.a]}`, 'enviar-a')}<main class="cuerpo">${visor}${van.length ? `<div class="filas">${skus.map((s) => fila(VAR[s], `<em>${van.filter((x) => x === s).length}</em>`)).join('')}</div>` : '<p class="guia">Escanea lo que vas a enviar</p>'}<div class="pie"><button class="btn btn--pri" type="button" data-listo="En camino a ${SUCURSALES[S.a]}" data-d="${productos(van.length)}"${van.length ? '' : ' disabled'}>Enviar${van.length ? ` ${productos(van.length)}` : ''}</button></div></main>`;
      }
      const n = cola(PIDE).length, van = cola(PIDE).slice(0, S.leidos), falta = n - van.length;
      return `${barra(`Enviar a ${SUCURSALES[PIDE.a]}`, 'inicio')}<main class="cuerpo">${visor}${filasDe(PIDE, van)}<div class="pie"><button class="btn btn--pri" type="button" data-ir="enviar-listo"${falta ? ' disabled' : ''}>${!van.length ? `Escanea ${productos(n)}` : falta ? `Escanea ${falta} más` : `Enviar ${productos(n)}`}</button></div></main>`;
    },
    recibir: () => {
      const n = cola(LLEGA).length, van = cola(LLEGA).slice(0, S.leidos), falta = n - van.length;
      return `${barra(`Recibir de ${SUCURSALES[LLEGA.de]}`, 'inicio')}<main class="cuerpo">${visor}${filasDe(LLEGA, van)}<div class="pie"><button class="btn btn--pri" type="button" ${!van.length ? 'disabled' : falta ? 'data-hoja="falta"' : 'data-ir="recibir-listo"'}>${!van.length ? `Escanea ${productos(n)}` : falta ? `Recibir ${van.length} de ${n}` : `Recibir ${productos(n)}`}</button></div></main>`;
    },
    listo: () => `<main class="cuerpo listo"><span class="bola bola--pri">${linea(ICONOS.listo)}</span><h1>${S.t}</h1><p>${S.d}</p><div class="pie"><button class="btn btn--sec" type="button" data-ir="inicio">Volver a Inventario</button></div></main>`,
  };
  const HOJAS = {
    duda: () => '<h2>Este Galaxy A55 figura en San Isidro</h2><p>¿Está aquí contigo?</p><button class="btn btn--pri" type="button" data-contar>Sí, contarlo aquí</button><button class="btn btn--sut" type="button" data-cerrar>No contarlo</button>',
    falta: () => { const f = cola(LLEGA).length - S.leidos; return `<h2>${f === 1 ? 'Falta 1 producto' : `Faltan ${f} productos`}</h2><p>${f === 1 ? 'Seguirá en camino hasta que llegue.' : 'Seguirán en camino hasta que lleguen.'}</p><button class="btn btn--pri" type="button" data-listo="${S.leidos === 1 ? 'Recibiste 1 producto' : `Recibiste ${S.leidos} productos`}" data-d="${f === 1 ? 'Falta 1, sigue en camino.' : `Faltan ${f}, siguen en camino.`}">Recibir ${S.leidos}</button><button class="btn btn--sut" type="button" data-cerrar>Seguir escaneando</button>`; },
  };
  function pintar() {
    pantalla.innerHTML = `<div class="status"><span>10:20</span><span>${S.sinRed ? 'Sin internet&emsp;' : 'Wi-Fi '}82 %</span></div>${PANES[S.pane]()}${S.hoja ? `<div class="scrim"><div class="dialog" role="dialog" aria-modal="true" aria-label="Confirmar">${HOJAS[S.hoja]()}</div></div>` : ''}`;
    if (S.hoja) $('.dialog .btn').focus({ focusVisible: false });
  }
  const tope = () => ({ contar: lecturas().length, enviar: S.a ? LIBRE.length : cola(PIDE).length, recibir: cola(LLEGA).length }[S.pane]);
  pantalla.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b || b.type === 'submit') return;
    if (b.dataset.ir) { ir(b.dataset.ir); return; }
    if (b.dataset.cat) Object.assign(S, { cat: b.dataset.cat, leidos: 0, extra: [], cuenta: {}, sku: accesorios[0].sku, n: 1, pane: b.dataset.cat === 'acc' ? 'cantidad' : 'contar' });
    if (b.dataset.a) Object.assign(S, { pane: 'enviar', a: b.dataset.a, leidos: 0 });
    if (b.dataset.listo) Object.assign(S, { pane: 'listo', t: b.dataset.listo, d: b.dataset.d, hoja: '' });
    if (S.pane === 'cantidad' && ('leer' in b.dataset || b.dataset.pane)) S.cuenta[S.sku] = S.n;
    if (b.dataset.pane) S.pane = b.dataset.pane;
    if ('leer' in b.dataset) {
      if (S.pane === 'cantidad') Object.assign(S, { sku: accesorios[(accesorios.findIndex((x) => x.sku === S.sku) + 1) % accesorios.length].sku, n: 1 });
      else S.leidos = Math.min(tope(), S.leidos + 1);
    }
    if (b.dataset.n) S.n = Math.max(0, S.n + Number(b.dataset.n));
    if (b.dataset.hoja) S.hoja = b.dataset.hoja;
    if ('contar' in b.dataset) { S.extra.push('SM-A556-256'); S.hoja = ''; }
    if ('cerrar' in b.dataset) S.hoja = '';
    pintar();
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && S.hoja) { S.hoja = ''; pintar(); } });
  pantalla.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const t = norm($('#q').value.trim()), d = t.replace(/\D/g, '');
    if (!t) return;
    const x = VARIANTES.find((v) => norm(v.n).includes(t) || norm(v.sku) === t);
    if (UNIDAD.imeis.some((i) => i.replace(/\D/g, '') === d)) ir('unidad');
    else if (x) { Object.assign(S, { pane: 'producto', sku: x.sku }); pintar(); } else ir('no-encontrado');
  });
  pintar();
  $('#proto-links').innerHTML = Object.entries(VISTAS).map(([k, v]) => `<a href="?vista=${k}"${k === VISTA ? ' aria-current="page"' : ''}>${v.titulo}</a>`).join('');
}
