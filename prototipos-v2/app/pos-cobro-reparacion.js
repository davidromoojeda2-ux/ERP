// Cobro de una reparación (RF-SRV-07, CU-14). Montos en céntimos. Hoy = jueves 10/06/2027, caja 2 de Centro. Usa admin.js, catalogo-datos.js, base.js, taller.js y pos-dibujos.js.
{
  const EL_DIA = HOY, TOPE = 70000;                                   // hasta S/ 700.00 la boleta va sin nombre
  const prod = (id) => PRODUCTOS.find((p) => p.id === id);
  // hizo = lo que se reparó; rep = repuestos con su precio; mano = mano de obra; hace = días desde que está listo (o en el taller); no = por qué no se cobra
  const orden = (cod, cli, tel, n, cat, hizo, rep, mano, hace, tec, deja, mas = {}) => ({ cod: `OS-2027-${cod}`, cli, tel, n, cat, hizo, rep, mano, hace, tec, deja, ...mas });
  const ORDENES = [
    orden('0395', 'Hugo Prado', '919 554 370', 'Motorola G84', 'cel', 'Se cambió la pantalla', [['Pantalla', 12000]], 6000, 0, 'Kevin', ['cargador', 'funda']),
    orden('0391', 'Vanessa Ríos', '935 208 641', 'MacBook Pro 14"', 'lap', 'Se cambió la pantalla', [['Pantalla', 62000]], 18000, 0, 'Diego', ['cargador']),
    orden('0388', 'Nora Castro', '947 316 058', 'iPhone 12 64 GB', 'cel', 'Se cambió la batería', [['Batería', 11000]], 5000, 1, 'Diego', []),
    orden('0387', 'Estudio Andes S.A.C.', '913 556 240', 'Laptop Dell Latitude', 'lap', 'Se cambió el teclado', [['Teclado', 32000]], 10000, 2, 'Kevin', ['cargador']),
    orden('0383', 'Elías Cueva', '968 740 125', 'Redmi Note 12', 'cel', 'Se cambió el puerto de carga', [['Puerto de carga', 18000]], 8000, 9, 'Kevin', ['cable']),
    orden('0382', 'Renato Silva', '952 087 316', 'Tablet Lenovo M10', 'cel', 'Se cambió la batería', [['Batería', 11000]], 6000, 1, 'Kevin', ['funda'], { no: 'traer' }),
    orden('0381', 'Tomás Ibarra', '958 390 217', 'Parlante JBL Flip 5', 'par', 'En reparación', [['Batería', 7000]], 4000, 2, 'Kevin', [], { no: 'reparando' }),
    orden('0397', 'Elena Cruz', '949 803 512', 'Galaxy A14', 'cel', 'Falta que acepte el precio', [['Puerto de carga', 18000]], 8000, 4, 'Kevin', [], { no: 'respuesta' }),
    orden('0384', 'Karina Flores', '937 461 085', 'Galaxy Buds2 Pro', 'dif', 'Se cambió por una unidad nueva', [], 0, 3, 'Diego', [], { no: 'garantia' }),
    orden('0379', 'Mateo Arce', '926 153 804', 'Galaxy A34', 'cel', 'Se cambió la pantalla', [['Pantalla', 17000]], 6000, 1, 'Diego', [], { no: 'cobrada' }),
  ];
  const COBRA = { sel: 0, paso: 'cobrar' }, JUSTO = [['efe', 18000, 18000]], ANDES = { t: 'RUC', n: '20999000127', nombre: 'Estudio Andes S.A.C.' };
  const VISTAS = {
    'lista': { titulo: 'Reparaciones por cobrar' },
    'lista-taller': { tab: 'taller', titulo: 'Las que siguen en el taller' },
    'buscar': { q: '9195', titulo: 'Buscar por celular' },
    'buscar-nada': { q: '900000000', titulo: 'No tiene reparación' },
    'vacio': { vacio: true, titulo: 'Nada por cobrar' },
    'cobrar': { ...COBRA, titulo: 'Cobrar en efectivo' },
    'efectivo-otro': { ...COBRA, parte: true, teclas: '250', titulo: 'Efectivo, otro monto' },
    'tarjeta': { ...COBRA, medio: 'tar', titulo: 'Tarjeta' },
    'yape': { ...COBRA, medio: 'qr', titulo: 'Yape o Plin' },
    'transferencia': { ...COBRA, medio: 'tra', titulo: 'Transferencia' },
    'una-parte': { ...COBRA, medio: 'qr', parte: true, teclas: '100', titulo: 'Paga solo una parte' },
    'una-parte-falta': { ...COBRA, medio: 'qr', parte: true, tocar: true, titulo: 'Falta el monto' },
    'dos-medios': { ...COBRA, pagos: [['qr', 10000, 10000]], titulo: 'Dos formas de pago' },
    'dni': { sel: 1, paso: 'doc', teclas: '4587', titulo: 'Más de S/ 700, pide el DNI' },
    'dni-cobrar': { sel: 1, paso: 'cobrar', doc: { t: 'DNI', n: '45871236' }, titulo: 'Cobrar con su DNI' },
    'factura': { sel: 3, paso: 'doc', fac: true, titulo: 'Con factura, pide el RUC' },
    'factura-mal': { sel: 3, paso: 'doc', fac: true, teclas: '20999000128', titulo: 'RUC mal escrito' },
    'factura-nueva': { sel: 0, paso: 'empresa', fac: true, teclas: '20999000208', titulo: 'Empresa nueva' },
    'factura-nueva-falta': { sel: 0, paso: 'empresa', fac: true, teclas: '20999000208', tocar: true, titulo: 'Empresa nueva, faltan datos' },
    'factura-cobrar': { sel: 3, paso: 'cobrar', medio: 'tra', doc: ANDES, titulo: 'Cobrar con factura' },
    'agregar': { ...COBRA, dlg: 'agregar', marca: ['cable'], titulo: 'Agregar un producto' },
    'agregar-falta': { ...COBRA, dlg: 'agregar', tocar: true, titulo: 'Falta elegir el producto' },
    'agregado': { ...COBRA, extra: ['cable'], titulo: 'Reparación y producto' },
    'vendedor': { sel: 0, paso: 'vendedor', extra: ['cable'], quien: 'Andrea Quispe', pagos: [['qr', 0, 0]], todo: true, titulo: 'PIN de quien vendió el producto' },
    'vendedor-falta': { sel: 0, paso: 'vendedor', extra: ['cable'], pagos: [['qr', 0, 0]], todo: true, sinQuien: true, titulo: 'Falta elegir quién vendió' },
    'vendedor-mal': { sel: 0, paso: 'vendedor', extra: ['cable'], quien: 'Andrea Quispe', fallos: 1, pagos: [['qr', 0, 0]], todo: true, titulo: 'PIN incorrecto' },
    'listo': { sel: 0, paso: 'listo', pagos: [['efe', 18000, 20000]], titulo: 'Entregar, con vuelto' },
    'listo-solo': { sel: 2, paso: 'listo', pagos: [['tar', 16000, 16000]], titulo: 'Entregar, sin vuelto' },
    'listo-producto': { sel: 0, paso: 'listo', extra: ['cable'], pagos: [['qr', 0, 0]], todo: true, titulo: 'Entregar, con el producto' },
    'listo-factura': { sel: 3, paso: 'listo', doc: ANDES, pagos: [['tra', 42000, 42000]], titulo: 'Entregar con factura' },
    'falta-traer': { sel: 5, titulo: 'Está listo, pero sigue en el taller' },
    'en-reparacion': { sel: 6, titulo: 'Aún no está listo' },
    'espera-respuesta': { sel: 7, titulo: 'Falta que acepte el precio' },
    'en-garantia': { sel: 8, titulo: 'No paga, lo cubre su garantía' },
    'ya-cobrada': { sel: 9, titulo: 'Ya se pagó' },
    'sin-internet': { sinRed: true, titulo: 'Sin internet' },
    'sin-internet-cobrar': { ...COBRA, medio: 'qr', sinRed: true, titulo: 'Cobrar sin internet' },
    'sin-internet-listo': { sel: 0, paso: 'listo', pagos: JUSTO, sinRed: true, titulo: 'Entregar sin internet' },
  };
  const cfg = abrirVista(VISTAS, 'lista'), pantalla = $('.screen');
  const nombre = (n) => n.split(' ')[0], nbsp = (t) => t.replace(/ /g, '\u00a0'), S = (c) => nbsp(soles(c));
  // pagos = [medio, lo que cubre, lo que entregó]; doc = documento del comprobante, si hace falta
  const E = { paso: '', q: '', sel: -1, tab: 'cobrar', medio: 'efe', parte: false, teclas: '', pagos: [], extra: [], marca: [], doc: null, fac: false, emp: { n: '', dir: '' }, quien: '', sinQuien: false, dlg: '', pin: '', fallos: 0, marcas: false, enviada: false, ...cfg };
  E.pagos = E.pagos.map((x) => [...x]); E.extra = [...E.extra]; E.marca = [...E.marca];
  const X = () => ORDENES[E.sel];
  if (!E.paso) E.paso = E.sel >= 0 ? 'mirar' : 'lista';

  // ---------- Cuentas ----------
  const precio = (x) => x.rep.reduce((s, [, c]) => s + c, 0) + x.mano, extras = () => E.extra.map(prod);
  const todo = () => precio(X()) + extras().reduce((s, p) => s + p.v[0].pub, 0), falta = () => todo() - E.pagos.reduce((s, [, c]) => s + c, 0);
  if (E.todo) E.pagos = [[E.pagos[0][0], todo(), todo()]];
  const vuelto = () => E.pagos.reduce((s, [, c, dio]) => s + dio - c, 0), cobrado = () => E.pagos.some(([m]) => m !== 'efe');     // lo que no es efectivo ya entró y no se borra
  const mas = (n) => fechaCorta(new Date((dia(EL_DIA) + n) * 864e5).toISOString().slice(0, 10)), GARANTIA = mas(90);          // garantía de reparación (RF-WAR-09)
  const esFactura = () => E.doc?.t === 'RUC', papel = () => esFactura() ? 'Factura' : 'Boleta', pideDoc = () => !E.doc && todo() > TOPE;
  const esEmpresa = (x) => /S\.A|S\.R|E\.I/.test(x.cli), suyo = (x) => esEmpresa(x) ? x.cli : nombre(x.cli);
  const rucValido = (r) => /^(10|15|17|20)\d{9}$/.test(r) && (11 - [...r.slice(0, 10)].reduce((s, d, i) => s + d * [5, 4, 3, 2, 7, 6, 5, 4, 3, 2][i], 0) % 11) % 10 === Number(r[10]);
  const VENDEN = USUARIOS.filter((x) => CARAS[x.n] && !x.bloqueado && permsDe(x).has('ventas.atribucion') && x.asig.some(([, s]) => s.includes('CEN')));

  // ---------- Piezas ----------
  const boton = (t, acc, clase = 'btn--sec') => `<button class="btn ${clase}" type="button" data-acc="${acc}">${t}</button>`;
  const sigue = (t, acc, color = 'cobra') => boton(t, acc, `btn--${color} sigue`), acts = (izq, der = '') => `<div class="acts">${izq}${der}</div>`;
  const teclado = () => `<div class="tecl" role="group" aria-label="Teclado">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-tecla="${n}">${n}</button>`).join('')}<span></span><button type="button" data-tecla="0">0</button><button type="button" data-tecla="b" aria-label="Borrar">${linea(ICONOS.borrar)}</button></div>`;
  const puntos = (n, mal) => `<div class="ptos${mal ? ' ptos--mal' : ''}" role="img" aria-label="${plural(n, 'número escrito', 'números escritos')}">${Array.from({ length: 6 }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</div>`;
  const cabecera = () => E.sinRed ? '<header class="cab cab--no" role="status"><p><b>Sin internet</b>Caja 2, Lucía Vargas</p></header>' : '<header class="cab"><p><b>Caja 2, Centro</b>Lucía Vargas</p><span class="red" role="status"><i></i>En línea</span></header>';
  const conIco = (i, t) => `${linea(ICONOS[i])}${t}`;
  const medioDe = (m) => `<span class="mini" style="--c:var(--${MEDIOS[m][1]})">${dibujoMedio(m)}</span>`, redondo = (i) => `<span class="mini mini--i">${linea(ICONOS[i])}</span>`;
  const hechos = (xs) => `<ul class="hechos">${xs.filter(Boolean).map(([d, t, b, acc = '']) => `<li>${d}<p><b>${t}</b>${b ? `<small>${b}</small>` : ''}</p>${acc}</li>`).join('')}</ul>`;
  const wsp = (t) => E.enviada ? `<span class="hecho" role="status">${conIco('listo', 'Enviado')}</span>` : boton(`${sello('wsp')}${t}`, 'enviar', 'btn--wsp');
  // Los números caen dentro del dibujo del DNI o de la ficha del RUC, como en la venta
  const documento = (f, t) => `<div class="dni${f ? ' dni--ruc' : ''}"><b>${f ? 'RUC' : 'DNI'}</b><div class="dni__f">${linea(ICONOS[f ? 'tienda' : 'persona'])}<i></i><i></i><i></i></div><div class="casi" role="img" aria-label="${plural(t.length, 'número escrito', 'números escritos')}">${Array.from({ length: f ? 11 : 8 }, (_, i) => `<i${i === t.length ? ' class="ahora"' : ''}>${t[i] || ''}</i>`).join('')}</div></div>`;

  // ---------- La lista ----------
  const TABS = [['cobrar', 'Por cobrar', (x) => !x.no], ['taller', 'En el taller', (x) => x.no && x.no !== 'cobrada']];
  const enTab = (k) => E.vacio ? [] : ORDENES.filter(TABS.find(([t]) => t === k)[2]).sort((a, b) => a.hace - b.hace);
  const halladas = () => { const q = limpio(E.q); return q ? ORDENES.filter((x) => limpio(`${x.cod} ${x.cli} ${x.tel} ${x.n}`).includes(q)) : enTab(E.tab); };
  const cuando = (x) => ({ cobrada: 'Ya se pagó', garantia: 'Listo', traer: 'Listo', reparando: 'En reparación', respuesta: 'Por aceptar' })[x.no] || ['Hoy', 'Ayer'][x.hace] || `Hace ${x.hace} días`;
  const fila = (x) => `<li data-orden="${ORDENES.indexOf(x)}">${ico(x.cat)}<p><b>${x.cli}</b><small>${nbsp(x.tel)}</small></p><p>${x.n}<small>${x.no === 'reparando' || x.no === 'respuesta' ? `${x.hace} días en el taller` : x.hizo}</small></p><p class="num"><b>${precio(x) ? S(precio(x)) : 'No paga'}</b><small>${precio(x) ? '' : 'Garantía'}</small></p><p><span class="plazo">${cuando(x)}</span></p><button class="btn btn--${x.no ? 'ver' : 'cobra'}" type="button" aria-label="${x.no ? 'Ver' : 'Cobrar'}, ${x.cli}">${x.no ? 'Ver' : 'Cobrar'}</button></li>`;
  const lista2 = () => { const xs = halladas(), t = !E.q && E.tab === 'taller';
    return `${E.q ? '' : `<div class="tabs" role="tablist" aria-label="Reparaciones">${TABS.map(([k, n]) => `<button type="button" role="tab" aria-selected="${k === E.tab}" data-tab="${k}">${n}<b>${enTab(k).length}</b></button>`).join('')}</div>`}${xs.length ? `<div class="seps"><div class="seps__h" aria-hidden="true"><span></span><span>Cliente</span><span>Equipo</span><span class="num">Precio</span><span>${E.q || t ? 'Cómo va' : 'Listo desde'}</span><span></span></div><ul>${xs.map(fila).join('')}</ul></div>`
      : E.q ? `<div class="vacio"><span class="bola bola--suave">${linea(ICONOS.buscar)}</span><h2>No tiene nada en reparación</h2><p class="baja">Prueba con su celular, su nombre o el número de su orden.</p></div>`
        : `<div class="vacio"><span class="bola bola--suave">${linea(ICONOS.listo)}</span><h2>Nada por cobrar</h2><p class="baja">Las reparaciones que entrega el taller salen en esta lista.</p></div>`}`; };

  // ---------- La hoja, siempre a la izquierda ----------
  function hoja() {
    const x = X(), k = x.no, f = E.paso === 'listo', pagado = f || k === 'cobrada' || !falta();
    const dato = (a, b, c = '') => `<div${c ? ` class="${c}"` : ''}><dt>${a}</dt><dd>${b}</dd></div>`;
    const abajo = k === 'garantia' ? ['Por pagar', 0] : pagado ? ['Pagó en total', todo()] : [k ? 'Va a pagar' : 'Por pagar', falta()];
    const papelito = f ? `${papel()} ${esFactura() ? 'F001-00002291' : 'B001-00013162'}` : k === 'cobrada' ? 'Boleta B001-00013148' : x.cod;
    return `<section class="hoy" aria-label="Reparación de ${x.cli}"><h2>${E.doc?.nombre || x.cli}</h2><p class="deq"><b>${papelito}</b>${E.doc ? `<br>${E.doc.t} ${E.doc.n}` : ''}<br>Celular ${nbsp(x.tel)}</p>
      <ul class="llevas"><li>${ico(x.cat)}<span>${x.n}<small>${x.hizo}</small></span></li>${[...x.rep, ...(x.mano ? [['Mano de obra', x.mano]] : [])].map(([n, c]) => `<li class="parte"><span>${n}</span><b>${cifra(c)}</b></li>`).join('')}${extras().map((p) => `<li>${ico(p.cat)}<span>${p.n}</span><b>${cifra(p.v[0].pub)}</b>${E.paso === 'cobrar' && !E.pagos.length ? `<button type="button" class="saca1" data-saca="${p.id}" aria-label="Quitar ${p.n}">${linea(ICONOS.cerrar)}</button>` : ''}</li>`).join('')}</ul>
      <dl class="sumas">${E.pagos.map(([m, c]) => dato(MEDIOS[m][0], `${pagado ? '' : '−'}${cifra(c)}`, 'ya')).join('')}</dl>
      ${x.deja.length && !f && !k ? `<p class="vence">Dejó su ${lista(x.deja)}</p>` : ''}<p class="pago1"><span>${abajo[0]}</span><b data-abajo>${S(abajo[1])}</b></p></section>`;
  }

  // ---------- Pantallas ----------
  const volver = () => acts(boton('Volver', 'a-lista'));
  const MIRAR = {
    traer: (x) => `<h1>Está listo, pero sigue en el taller</h1>${hechos([[redondo('servicio'), `Pídeselo a ${x.tec}`, 'Cuando lo entregue, sale en «Por cobrar»'], [redondo('recibo'), `Va a pagar ${S(precio(x))}`, 'Con repuestos y mano de obra']])}${volver()}`,
    reparando: (x) => `<h1>Aún no está listo</h1>${hechos([[redondo('servicio'), `${x.tec} lo está reparando`, `Lleva ${x.hace} días en el taller`], [redondo('persona'), `Le avisaremos a ${suyo(x)}`, `Por WhatsApp, al ${nbsp(x.tel)}`]])}${volver()}`,
    respuesta: (x) => `<h1>Falta que acepte el precio</h1>${hechos([[redondo('recibo'), `Son ${S(precio(x))}`, `Se lo enviaron por WhatsApp al ${nbsp(x.tel)}`], [redondo('servicio'), 'Que responda en el taller', `${x.tec} empieza cuando acepte`]])}${volver()}`,
    garantia: (x) => `<h1>${suyo(x)} no paga nada</h1>${hechos([[redondo('garantias'), 'Lo cubre su garantía', x.hizo], [redondo('servicio'), 'Se lo entregan en el taller', 'No pasa por la caja']])}${volver()}`,
    cobrada: (x) => `<h1>Ya se pagó</h1>${hechos([[redondo('listo'), 'Se lo llevó ayer, 09/06', `${S(precio(x))}, con tarjeta`], [redondo('recibo'), 'Boleta B001-00013148', nbsp(x.tel), boton('Imprimir', 'imprimir')], [redondo('garantias'), 'Garantía hasta el 07/09/2027', 'Por esta reparación']])}${volver()}`,
  };
  const DONDE = {
    mirar: () => MIRAR[X().no](X()),
    // El documento va antes de cobrar y pasa solo al completarse
    doc: () => { const f = E.fac, mal = f && E.teclas.length === 11 && !rucValido(E.teclas);
      return `<h1>${f ? '¿Cuál es el RUC?' : '¿Cuál es su DNI?'}</h1>${f ? '' : `<p class="baja">La boleta lleva DNI cuando pasa de ${S(TOPE)}.</p>`}<div class="dosc"><div class="docu">${documento(f, E.teclas)}<p class="pide" role="alert">${mal ? 'Ese RUC está mal escrito.' : ''}</p></div>${teclado()}</div>${acts(boton('Volver', f ? 'a-cobrar' : 'a-lista') + (f ? '' : boton('Con factura', 'factura')))}`; },
    empresa: () => { const campo = (t, id) => `<label class="campo"><span class="campo__label">${t}</span><input type="text" data-campo="${id}" data-emp="${id}" value="${esc(E.emp[id])}" autocomplete="off" aria-describedby="falta-${id}">${aviso(id)}</label>`;
      return `<h1>¿Cómo se llama la empresa?</h1><p class="baja">Es su primera factura, con RUC ${E.teclas}.</p><form class="datos-c">${campo('Razón social', 'n')}${campo('Dirección', 'dir')}</form>${acts(boton('Volver', 'factura'), sigue('Guardar y cobrar', 'guarda-empresa'))}`; },
    // Todo el cobro en una pantalla: a la izquierda cómo paga y al lado lo que hay que hacer
    cobrar: () => { const x = X(), ya = E.pagos.length, m = E.medio, c = Number(E.teclas) * 100, t = falta(), efe = m === 'efe';
      const montos = [...new Set([1000, 5000, 10000, 20000].map((k) => Math.ceil(t / k) * k))].filter((v) => v > t).slice(0, 2);
      const panel = E.parte === true ? `<div class="monto" data-campo="monto" tabindex="-1" aria-describedby="falta-monto"><b>${nbsp(`S/ ${monto(Number(E.teclas) || 0)}`)}</b><span role="status">${!c ? '¿Cuánto paga?' : c < t ? `Faltarían ${S(t - c)}` : c === t || !efe ? '' : `Vuelto ${S(c - t)}`}</span>${aviso('monto')}</div>${teclado()}`
        : efe ? `<h2>¿Con cuánto paga?</h2><ul class="montos">${[t, ...montos].map((v, i) => `<li><button type="button" data-da="${v}"><b>${i ? nbsp(`S/ ${monto(v / 100)}`) : 'Justo'}</b><span>${i ? `Vuelto ${S(v - t)}` : S(t)}</span></button></li>`).join('')}<li><button type="button" data-acc="parte"><b>Otro monto</b></button></li></ul>`
          : `<h2>${{ tar: 'Que pase su tarjeta', qr: 'Que escanee este QR', tra: 'Que transfiera aquí' }[m]}</h2>${E.sinRed && m !== 'tar' ? '<p class="baja">Mira el pago en el celular del cliente.</p>' : ''}<div class="hace">${m === 'tar' ? dibujoTerminal(S(c || t)) : m === 'qr' ? `${dibujoQr()}<strong>${S(c || t)}</strong>` : `<dl class="cta"><dt>BCP, soles</dt><dd>000-0000000-0-00</dd><dt>Desde otro banco</dt><dd>002-000-000000000000-00</dd><dt>A nombre de</dt><dd>Tech Solutions</dd></dl><strong>${S(c || t)}</strong>`}</div>${c ? '' : boton('Paga solo una parte', 'parte')}`;
      return `<h1>${ya ? 'Faltan' : 'Cobra'} ${S(t)}</h1>${ya ? '' : `<p class="baja">Pregúntale su celular: termina en <b>${x.tel.slice(-3)}</b>.</p>`}<div class="cobro"><ul class="medl" aria-label="Cómo paga">${Object.entries(MEDIOS).map(([k, [n]]) => `<li><button type="button" data-medio="${k}" aria-pressed="${k === m}">${medioDe(k)}<span>${n}${E.sinRed && ['qr', 'tra'].includes(k) ? '<small>Se revisa después</small>' : ''}</span></button></li>`).join('')}</ul><section class="panel" aria-label="${MEDIOS[m][0]}">${panel}</section></div>
        ${acts((E.parte === true ? boton('Volver', 'sin-parte') : ya ? cobrado() ? '' : boton('Empezar otra vez', 'sin-pagos') : boton('Volver', 'a-lista')) + (E.parte === true || ya ? '' : boton(conIco('mas', E.extra.length ? 'Otro producto' : 'Agregar producto'), 'agregar', 'btn--ver') + (esFactura() ? boton('Mejor boleta', 'boleta') : boton('Con factura', 'factura'))), E.parte === true ? sigue(efe ? 'Recibir' : 'Cobrar', 'recibir') : efe ? '' : sigue(m === 'tar' ? 'Ya pasó' : 'Ya pagó', 'entro'))}`; },
    // Solo si lleva un producto: la reparación no la vendió nadie (RF-SEC-13)
    vendedor: () => `<h1>${E.quien ? `${nombre(E.quien)}, pon tu PIN` : '¿Quién vendió el producto?'}</h1><p class="baja">${lista(extras().map((p) => p.n))}. La reparación cuenta para ${X().tec}.</p><div class="dosc"><div class="solo"><div class="quienes" role="radiogroup" aria-label="Quién vendió">${VENDEN.map((x) => `<button type="button" role="radio" aria-checked="${x.n === E.quien}" data-quien="${x.n}">${fotocheck(x.n)}</button>`).join('')}</div>${puntos(E.pin.length, E.fallos && !E.pin)}<p class="pide" role="alert">${E.sinQuien ? 'Primero toca quién vendió.' : E.fallos && !E.pin ? `PIN incorrecto. ${E.fallos === 4 ? 'Queda 1 intento' : `Quedan ${5 - E.fallos} intentos`}.` : ''}</p></div>${teclado()}</div>${cobrado() ? '' : acts(boton('Volver al pago', 'sin-pagos'))}`,
    listo: () => { const x = X(), v = vuelto(), doc = papel(), nuevo = extras().map((p) => p.n);
      return `<div class="entregado">${v ? dibujoVuelto() : dibujoBolsa()}<h1>Entrega el equipo${v ? ' y su vuelto' : ''}</h1>${v ? `<p class="entrega"><b data-vuelto>${S(v)}</b></p>` : ''}</div>${hechos([x.deja.length || nuevo.length ? [redondo('inventario'), `Entrega también ${x.deja.length ? `su ${lista(x.deja)}` : lista(nuevo)}`, !x.deja.length ? 'Lo compró ahora' : nuevo.length ? `Y lo que compró: ${lista(nuevo)}` : 'Lo dejó al traer su equipo'] : null, [redondo('garantias'), `Garantía hasta el ${GARANTIA}`, 'Por esta reparación, 90 días'], E.sinRed ? [redondo('sinRed'), `La ${doc.toLowerCase()} se enviará sola`, 'Cuando vuelva internet'] : [redondo('recibo'), `${doc} por WhatsApp`, nbsp(x.tel), wsp('Enviar')]])}${acts(boton('Imprimir', 'imprimir'), sigue('Terminar', 'termina', 'pri'))}`; },
  };

  // ---------- Agregar un producto ----------
  const agregarDlg = () => `<div class="scrim"><div class="dialog dialog--mas" role="dialog" aria-modal="true" aria-labelledby="t-dlg"><h2 id="t-dlg" tabindex="-1">Agregar un producto</h2><p>Va en el mismo cobro que la reparación.</p>
      <ul class="mases" data-campo="extra" aria-describedby="falta-extra">${['cable', 'x33', 'nano', 'magsafe', 'mica'].map((id) => { const p = prod(id), on = E.marca.includes(id), q = p.v[0].st[0]; return `<li><button type="button" data-mas="${id}" aria-pressed="${on}"><i class="marca">${on ? linea(ICONOS.listo) : ''}</i>${ico(p.cat)}<span>${p.n}<small>${q === 1 ? 'Queda 1' : `Quedan ${q}`}</small></span><b>${S(p.v[0].pub)}</b></button></li>`; }).join('')}</ul>${aviso('extra')}<div class="dialog__acts">${boton('Cancelar', 'cerrar-dlg')}${boton(conIco('escanear', 'Escanear'), 'lee-mas')}${boton('Agregar', 'agregado', 'btn--ver sigue')}</div></div></div>`;

  function pintar(enfocar) {
    pantalla.innerHTML = `${cabecera()}<div class="cuerpo"${E.dlg ? ' inert' : ''}><main class="esc2">${E.paso === 'lista' ? `<div class="arriba"><h1>Reparaciones</h1><div class="busca">${linea(ICONOS.buscar)}<label><span class="sr">Celular, nombre o número de orden</span><input type="text" id="q" value="${esc(E.q)}" placeholder="Celular, nombre o número de orden" autocomplete="off"></label></div>${boton(conIco('escanear', 'Escanear orden'), 'escanea', 'btn--ver')}${boton('Volver a vender', 'vender')}</div><div id="lis" class="pista" style="flex:1" aria-live="polite">${lista2()}</div>` : `<div class="mia">${hoja()}<div class="mueve">${DONDE[E.paso]()}</div></div>`}</main></div>${E.dlg ? agregarDlg() : ''}`;
    if (E.marcas) faltan().forEach(([id, t]) => senalar(id, t));
    const x = enfocar === true ? $(E.dlg ? '.dialog h2' : 'h1', pantalla) : enfocar && $(enfocar);
    if (x) { if (enfocar === true) x.tabIndex = -1; x.focus({ focusVisible: false }); }
  }
  // Lo que falta en lo que está abierto (RNF-29)
  const faltan = () => E.dlg ? [['extra', E.marca.length ? '' : 'Elige un producto o escanéalo.']]
    : E.paso === 'empresa' ? [['n', E.emp.n.trim() ? '' : 'Escribe la razón social.'], ['dir', E.emp.dir.trim() ? '' : 'Escribe la dirección.']]
      : E.paso !== 'cobrar' || E.parte !== true ? [] : [['monto', !Number(E.teclas) ? 'Escribe cuánto paga.' : E.medio !== 'efe' && Number(E.teclas) * 100 > falta() ? `Solo falta pagar ${S(falta())}.` : '']];
  const completo = () => { E.marcas = true; const xs = faltan(); xs.forEach(([id, t]) => senalar(id, t)); const mal = xs.find(([, t]) => t); if (mal) { const c = $(`[data-campo="${mal[0]}"]`); ($('button', c) || c).focus(); } return !mal; };
  const irA = (paso, cambia = {}) => { Object.assign(E, { paso, dlg: '', marcas: false, pin: '', fallos: 0, sinQuien: false }, cambia); pintar(true); };
  const cobrar = (cambia = {}) => { Object.assign(E, { teclas: '', parte: false, fac: false }, cambia); irA(pideDoc() ? 'doc' : 'cobrar'); };
  const deCero = () => ({ pagos: [], medio: 'efe', parte: false, teclas: '', extra: [], marca: [], doc: null, fac: false, emp: { n: '', dir: '' }, quien: '', enviada: false });     // listas nuevas en cada cliente
  const ver = (i) => { Object.assign(E, deCero(), { sel: i }); if (X().no) irA('mirar'); else cobrar(); };
  const paga = (m, dio) => { E.pagos.push([m, Math.min(dio, falta()), dio]); irA(falta() ? 'cobrar' : E.extra.length ? 'vendedor' : 'listo', { teclas: '', parte: false, medio: 'efe' }); };
  const ACC = {
    vender: () => { location.href = 'pos-venta.html'; }, imprimir: () => {}, escanea: () => ver(0), 'a-lista': () => irA('lista', { ...deCero(), sel: -1, q: '' }),
    termina: () => { X().no = 'cobrada'; ACC['a-lista'](); },
    'a-cobrar': () => cobrar(), factura: () => irA('doc', { fac: true, teclas: '' }), boleta: () => cobrar({ doc: null }),
    'guarda-empresa': () => { if (completo()) cobrar({ doc: { t: 'RUC', n: E.teclas, nombre: esc(E.emp.n.trim()) } }); },
    'sin-pagos': () => irA('cobrar', { pagos: [], quien: '' }), parte: () => irA('cobrar', { parte: true, teclas: '' }), 'sin-parte': () => irA('cobrar', { parte: false, teclas: '' }),
    recibir: () => { if (!completo()) return; if (E.medio === 'efe') paga('efe', Number(E.teclas) * 100); else irA('cobrar', { parte: false }); },
    entro: () => paga(E.medio, Number(E.teclas) * 100 || falta()),
    agregar: () => irA(E.paso, { dlg: 'agregar', marca: [...E.extra] }), 'lee-mas': () => { if (!E.marca.includes('cable')) E.marca.push('cable'); pintar('[data-mas="cable"]'); },
    agregado: () => { if (completo()) cobrar({ extra: [...E.marca] }); }, enviar: () => { E.enviada = true; pintar('.sigue'); }, 'cerrar-dlg': () => irA(E.paso),
  };
  function tecla(t) {
    const foco = `[data-tecla="${t}"]`;
    if (E.dlg) return;
    if (E.paso === 'cobrar' && E.parte === true) { E.teclas = t === 'b' ? E.teclas.slice(0, -1) : (E.teclas + t).replace(/^0+/, '').slice(0, 5); pintar(foco); return; }
    if (E.paso === 'doc') {
      const n = E.fac ? 11 : 8;
      E.teclas = t === 'b' ? E.teclas.slice(0, -1) : (E.teclas + t).slice(0, n);
      if (E.teclas.length === n && t !== 'b') {
        if (!E.fac) { cobrar({ doc: { t: 'DNI', n: E.teclas } }); return; }
        if (E.teclas === ANDES.n) { cobrar({ doc: ANDES }); return; }
        if (rucValido(E.teclas)) { irA('empresa'); return; }
      }
      pintar(foco); return;
    }
    if (E.paso !== 'vendedor') return;
    if (!E.quien) { E.sinQuien = true; pintar(foco); return; }
    E.pin = t === 'b' ? E.pin.slice(0, -1) : E.pin + t;
    if (E.pin.length === 6) { if (E.pin === '000000') { E.pin = ''; E.fallos = Math.min(4, E.fallos + 1); } else { irA('listo'); return; } }
    pintar(foco);
  }
  pantalla.addEventListener('click', (ev) => {
    const b = ev.target.closest('button, [data-orden]');
    if (!b) return;
    const filaDe = b.closest('[data-orden]');
    if (filaDe) { ver(Number(filaDe.dataset.orden)); return; }
    const d = b.dataset;
    if (d.acc) ACC[d.acc]();
    else if (d.tecla) tecla(d.tecla);
    else if (d.tab) { E.tab = d.tab; pintar(`[data-tab="${d.tab}"]`); }
    else if (d.medio) { Object.assign(E, { medio: d.medio, teclas: '', parte: false, marcas: false }); pintar(`[data-medio="${d.medio}"]`); }
    else if (d.mas) { E.marca = E.marca.includes(d.mas) ? E.marca.filter((x) => x !== d.mas) : [...E.marca, d.mas]; pintar(`[data-mas="${d.mas}"]`); }
    else if (d.saca) cobrar({ extra: E.extra.filter((x) => x !== d.saca) });
    else if (d.da) paga('efe', Number(d.da));
    else if (d.quien) { Object.assign(E, { quien: d.quien, pin: '', fallos: 0, sinQuien: false }); pintar(`[data-quien="${d.quien}"]`); }
  });
  pantalla.addEventListener('submit', (ev) => { ev.preventDefault(); ACC['guarda-empresa'](); });
  pantalla.addEventListener('input', (ev) => { const t = ev.target;
    if (t.id === 'q') { E.q = t.value; $('#lis').innerHTML = lista2(); }
    else if (t.dataset.emp) { E.emp[t.dataset.emp] = t.value; if (E.marcas) faltan().forEach(([id, x]) => senalar(id, x)); } });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && E.dlg) ACC['cerrar-dlg']();
    else if (ev.target.matches?.('input')) { if (ev.key === 'Enter' && E.paso === 'empresa') { ev.preventDefault(); ACC['guarda-empresa'](); } }
    else if (/^\d$/.test(ev.key)) tecla(ev.key);
    else if (ev.key === 'Backspace') tecla('b');
  });
  pintar();
  if (cfg.tocar) $(E.dlg ? '.dialog .sigue' : '.sigue').click();
}
