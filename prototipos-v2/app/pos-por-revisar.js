// Ventas sin internet que chocan al enviarse (CU-02 4a y 4b, CU-12). Montos en céntimos. Hoy = lunes 08/03/2027, 10:32, caja 2 de Centro. Usa admin.js, catalogo-datos.js, base.js, taller.js, leads-piezas.js y pos-dibujos.js.
{
  const prod = (id) => PRODUCTOS.find((p) => p.id === id);
  const nombre = (n) => n.split(' ')[0], nbsp = (t) => t.replace(/ /g, '\u00a0'), S = (c) => nbsp(soles(c));
  const fin4 = (s) => limpio(s).toUpperCase().slice(-4);

  // ---------- Datos ----------
  // venta: caja, hora, cliente, celular, medio, boleta, vendedor, cantidad
  const venta = (caja, h, cli, tel, medio, bol, vend, n = 1) => ({ caja, h, cli, tel, medio, bol, vend, n });
  const CASOS = [
    { id: 'imei', tipo: 'mismo', p: prod('ip15'), v: 2, serie: '356938 07 425163 9', quedan: ['356938 07 425187 8', '356938 07 425204 1'],
      ventas: [venta(1, '09:52', 'Rosa Medina', '987 120 455', 'tar', 'B101-00000417', 'Andrea Quispe'), venta(3, '10:08', 'Marco Salas', '961 402 778', 'tar', 'B103-00000233', 'Diego Ramos')] },
    { id: 'doble', tipo: 'mismo', p: prod('go4'), v: 0, serie: 'JBLGO4K4275', quedan: ['JBLGO4K4302'],
      ventas: [venta(1, '09:58', 'Bruno Salas', '958 017 462', 'qr', 'B101-00000418', 'Andrea Quispe'), venta(3, '10:03', 'Bruno Salas', '958 017 462', 'qr', 'B103-00000231', 'Kevin Torres')] },
    { id: 'menos', tipo: 'stock', p: prod('nano'), v: 0, habia: 1,
      ventas: [venta(1, '09:45', 'Sin nombre', '', 'efe', 'B101-00000415', 'Andrea Quispe'), venta(2, '09:58', 'Sin nombre', '', 'efe', 'B102-00000098', 'Diego Ramos')] },
    { id: 'separado', tipo: 'separado', p: prod('lg24'), v: 0, serie: '403NTLE2K802', otro: '403NTLE2K815',
      ventas: [venta(2, '10:16', 'Elsa Rojas', '933 581 207', 'tar', 'B102-00000101', 'Diego Ramos')], sep: { cod: 'SEP-2027-000124', cli: 'Hugo Ferrer', tel: '942 615 083', ade: 10980, h: '10:11', hasta: '11/03' } },
    { id: 'separado-lejos', tipo: 'separado', p: prod('a55'), v: 0, serie: '352104 11 870411 7',
      ventas: [venta(3, '10:21', 'Iván Soto', '917 304 662', 'efe', 'B103-00000236', 'Kevin Torres')], sep: { cod: 'SEP-2027-000125', cli: 'Nora Quiroz', tel: '955 870 146', ade: 35980, h: '10:14', hasta: '11/03' } },
    { id: 'quien', tipo: 'quien', p: prod('cable'), v: 0,
      ventas: [venta(1, '10:19', 'Sin nombre', '', 'efe', 'B101-00000421', 'Marco Huamán')] },
  ];
  const pre = (c) => c.p.v[c.v].pub, nom1 = (c) => nombreV(c.p, c.p.v[c.v]);
  // Lo que esta caja vendió sin internet: es la misma cola de pos-venta.html
  const COLA = [['10:16', 'lg24', 1, 'separado'], ['10:09', 'magsafe', 1], ['09:58', 'nano', 1, 'menos'], ['09:51', 'cable', 2], ['09:40', 'x33', 1]];

  // ---------- Vistas ----------
  const HECHOS = {
    imei: { fin: 'corregido', falta: 0, de: 1 }, doble: { fin: 'anulada', anula: 1 }, menos: { fin: 'contado', n: '0' }, separado: { fin: 'guardado' }, 'separado-lejos': { fin: 'traslado' },
  };
  const abrir = (id, paso, mas = {}) => ({ sel: id, paso, firmo: true, ...mas });
  const listoDe = (id, mas = {}) => abrir(id, 'listo', { res: { [id]: HECHOS[id] }, ...mas });
  const VISTAS = {
    'enviando': { paso: 'envio', van: 2, titulo: 'Volvió internet, enviando' },
    'enviadas': { paso: 'envio', van: 5, bien: true, titulo: 'Todas enviadas' },
    'enviadas-revisar': { paso: 'envio', van: 5, titulo: 'Enviadas, dos por revisar' },
    'lista': { titulo: 'Ventas por revisar' },
    'lista-gerencia': { tab: 'gerencia', titulo: 'Espera a gerencia' },
    'lista-resueltas': { tab: 'hechas', firmo: true, res: { imei: HECHOS.imei, menos: HECHOS.menos, 'separado-lejos': HECHOS['separado-lejos'] }, titulo: 'Resueltas' },
    'vacio': { vacio: true, titulo: 'Nada por revisar' },
    'sin-internet': { sinRed: true, titulo: 'Todavía sin internet' },
    'pin': { dlg: 'pin', va: 'imei', titulo: 'PIN de quien revisa' },
    'pin-mal': { dlg: 'pin', va: 'imei', fallos: 1, titulo: 'PIN incorrecto' },
    'mismo-imei': { ...abrir('imei', 'caso'), titulo: 'Mismo IMEI en dos ventas' },
    'imei-corregir': { ...abrir('imei', 'corregir', { falta: 0 }), titulo: 'Falta uno: corregir el IMEI' },
    'imei-del-otro': { ...abrir('imei', 'corregir', { falta: 0, de: 0 }), titulo: 'Se lo llevó el otro cliente' },
    'imei-listo': { ...listoDe('imei'), titulo: 'IMEI corregido' },
    'cobro-doble': { ...abrir('doble', 'caso'), titulo: 'Misma serie, mismo cliente' },
    'doble-anular': { ...abrir('doble', 'anular'), titulo: 'No falta ninguno: anular una' },
    'doble-devolver': { ...abrir('doble', 'devolver'), titulo: 'Devolver por Yape' },
    'doble-listo': { ...listoDe('doble'), titulo: 'Venta repetida anulada' },
    'tarjeta-devolver': { ...abrir('imei', 'devolver'), titulo: 'Devolver a la tarjeta' },
    'vendio-de-mas': { ...abrir('menos', 'caso'), titulo: 'Se vendió más de lo que había' },
    'contar': { ...abrir('menos', 'caso', { n: '2' }), titulo: 'Contar lo que queda' },
    'contar-falta': { ...abrir('menos', 'caso'), tocar: true, titulo: 'Falta contar' },
    'contar-listo': { ...listoDe('menos'), titulo: 'Conteo guardado' },
    'separado': { ...abrir('separado', 'caso'), titulo: 'Se vendió lo separado, hay otro' },
    'separado-guardado': { ...listoDe('separado'), titulo: 'Otro equipo guardado' },
    'separado-lejos': { ...abrir('separado-lejos', 'caso'), titulo: 'Se vendió lo separado, no hay otro' },
    'separado-traslado': { ...listoDe('separado-lejos'), titulo: 'Traslado pedido' },
    'separado-devolver': { ...abrir('separado-lejos', 'devolver'), titulo: 'Devolver el adelanto' },
    'separado-devuelto': { ...listoDe('separado-lejos', { res: { 'separado-lejos': { fin: 'devuelto' } } }), titulo: 'Adelanto devuelto' },
    'vendedor': { ...abrir('quien', 'caso'), titulo: 'Lo decide gerencia' },
    'terminado': { ...abrir('separado-lejos', 'listo', { res: HECHOS }), titulo: 'Última resuelta' },
  };
  const cfg = abrirVista(VISTAS, 'lista'), pantalla = $('.screen');
  // res = lo ya decidido, por caso; firmo = ya puso su PIN; va = a qué caso entra después del PIN; de = venta a la que se le corrige el IMEI
  const E = { paso: 'lista', tab: 'revisar', sel: '', firmo: false, va: '', falta: 0, de: 1, anula: 1, n: '', via: '', enviada: false, dlg: '', pin: '', fallos: 0, marcas: false, ...cfg };
  E.res = { ...E.res };
  const X = () => CASOS.find((c) => c.id === E.sel);
  const hoyTocan = () => E.vacio ? [] : CASOS;
  const enTab = (k) => hoyTocan().filter((c) => k === 'gerencia' ? c.tipo === 'quien' : c.tipo !== 'quien' && !E.res[c.id] === (k === 'revisar'));
  // Firma la primera persona de esta tienda con el permiso. Nunca se compara el nombre del perfil
  const puede = (perm) => USUARIOS.filter((x) => CARAS[x.n] && !x.bloqueado && permsDe(x).has(perm) && x.asig.some(([, s]) => s === '*' || s.includes('CEN')));
  const FIRMA = puede('ventas.conflictos')[0], GERENCIA = puede('ventas.vendedor')[0], APRUEBA = puede('inventario.aprobar')[0];

  // ---------- Piezas ----------
  const boton = (t, acc, clase = 'btn--sec') => `<button class="btn ${clase}" type="button" data-acc="${acc}">${t}</button>`;
  // Verde deja resuelto, azul mira o pide, cobre devuelve dinero y gris vuelve o termina
  const sigue = (t, acc, color = 'cobra') => boton(t, acc, `btn--${color} sigue`), acts = (izq, der = '') => `<div class="acts">${izq}${der}</div>`;
  const conIco = (i, t) => `${linea(ICONOS[i])}${t}`;
  const teclado = () => `<div class="tecl" role="group" aria-label="Teclado">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-tecla="${n}">${n}</button>`).join('')}<span></span><button type="button" data-tecla="0">0</button><button type="button" data-tecla="b" aria-label="Borrar">${linea(ICONOS.borrar)}</button></div>`;
  const puntos = (n, mal) => `<div class="ptos${mal ? ' ptos--mal' : ''}" role="img" aria-label="${plural(n, 'número escrito', 'números escritos')}">${Array.from({ length: 6 }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</div>`;
  const pideMal = () => `<p class="pide" role="alert">${E.fallos && !E.pin ? `PIN incorrecto. ${E.fallos === 4 ? 'Queda 1 intento' : `Quedan ${5 - E.fallos} intentos`}.` : ''}</p>`;
  const cabecera = () => E.sinRed ? '<header class="cab cab--no" role="status"><p><b>Sin internet</b>Caja 2, Lucía Vargas</p></header>' : `<header class="cab"><p><b>Caja 2, Centro</b>${E.firmo ? `Revisa ${FIRMA.n}` : 'Lucía Vargas'}</p><span class="red" role="status"><i></i>En línea</span></header>`;
  const medioDe = (m) => `<span class="mini" style="--c:var(--${MEDIOS[m][1]})">${dibujoMedio(m)}</span>`;
  const redondo = (i) => `<span class="mini mini--i">${linea(ICONOS[i])}</span>`;
  const hechos = (xs) => `<ul class="hechos">${xs.filter(Boolean).map(([d, t, b, acc = '']) => `<li>${d}<p><b>${t}</b>${b ? `<small>${b}</small>` : ''}</p>${acc}</li>`).join('')}</ul>`;
  const wsp = (t) => E.enviada ? `<span class="hecho" role="status">${conIco('listo', 'Enviado')}</span>` : boton(`${sello('wsp')}${t}`, 'enviar', 'btn--wsp');
  const queSerie = (c) => c.p.serie === 'serie' ? 'serie' : 'IMEI', Serie = (c) => c.p.serie === 'serie' ? 'Serie' : 'IMEI';
  const garantia = (c) => ({ 3: '08/06/2027', 6: '08/09/2027', 12: '08/03/2028' })[garantiaDe(c.p).tienda];

  // ---------- El envío, cuando vuelve internet ----------
  const envio = () => {
    const ya = E.van === COLA.length, mal = E.bien ? [] : COLA.filter(([, , , caso]) => caso), n = mal.length;
    const estado = (i, caso) => i >= E.van ? '<span class="va">Enviando</span>' : caso && !E.bien ? '<span class="va va--rev">Por revisar</span>' : `<span class="va va--si">${conIco('listo', 'Enviada')}</span>`;
    const filas = COLA.map((x, i) => [x, COLA.length - 1 - i]);      // se envían en orden: primero la más antigua
    return `<div class="envio"><h1>${!ya ? 'Volvió internet, enviando tus ventas' : n ? `${n} ventas necesitan revisión` : 'Tus 5 ventas ya se enviaron'}</h1><p class="baja" role="status">${!ya ? `Van ${E.van} de ${COLA.length}. Puedes seguir vendiendo.` : n ? `Las 5 ya están guardadas. ${nombre(FIRMA.n)} decide qué hacer con estas ${n}.` : 'No queda nada pendiente en esta caja.'}</p>
      <ul class="cola">${filas.map(([[h, id, cuantos, caso], i]) => { const p = prod(id); return `<li>${ico(p.cat)}<time>${h}</time><p><b>${nombreV(p, p.v[0])}</b>${cuantos > 1 ? `<small>${cuantos} unidades</small>` : ''}</p><b class="num">${S(p.v[0].pub * cuantos)}</b>${estado(i, caso)}</li>`; }).join('')}</ul>
      ${acts(ya && !n ? '' : boton(ya ? 'Volver a vender' : 'Seguir vendiendo', 'vender'), !ya ? '' : n ? sigue('Revisar ventas', 'a-lista', 'ver') : sigue('Volver a vender', 'vender', 'pri'))}</div>`;
  };

  // ---------- La lista ----------
  const TABS = [['revisar', 'Por revisar'], ['gerencia', 'Espera a gerencia'], ['hechas', 'Resueltas']];
  const QUE = { mismo: (c) => `${c.p.serie === 'serie' ? 'La misma serie' : 'El mismo IMEI'} en dos ventas`, stock: () => 'Se vendió más de lo que había', separado: (c) => `Estaba separado para ${nombre(c.sep.cli)}`, quien: () => 'Falta confirmar quién vendió' };
  const FUE = { corregido: (c) => `Se corrigió el ${queSerie(c)}`, anulada: () => 'Se anuló la repetida', contado: () => 'Se contó de nuevo', guardado: () => 'Se guardó otro', traslado: () => 'Se pidió a Miraflores', devuelto: () => 'Se devolvió el adelanto' };
  const cajas = (c) => c.ventas.length > 1 ? `Cajas ${c.ventas.map((x) => x.caja).join(' y ')}` : `Caja ${c.ventas[0].caja}`;
  const fila = (c) => { const r = E.res[c.id], g = c.tipo === 'quien';
    return `<li data-caso="${c.id}">${ico(c.p.cat)}<p><b>${nom1(c)}</b><small>${c.serie ? `${Serie(c)} termina en ${fin4(c.serie)}` : 'Sin serie'}</small></p><p>${r ? FUE[r.fin](c) : QUE[c.tipo](c)}<small>${r ? `${nombre(FIRMA.n)}, hoy` : g ? `Lo decide ${nombre(GERENCIA.n)}` : c.ventas.map((x) => x.h).join(' y ')}</small></p><p><span class="plazo">${cajas(c)}</span></p><button class="btn btn--${r || g ? 'sec' : 'ver'}" type="button" aria-label="${r || g ? 'Ver' : 'Revisar'}, ${nom1(c)}">${r || g ? 'Ver' : 'Revisar'}</button></li>`; };
  const NADA = { revisar: ['No hay nada por revisar', 'Todas las ventas sin internet cuadraron.'], gerencia: ['Nada espera a gerencia', ''], hechas: ['Todavía no hay resueltas', 'Aquí verás lo que se decidió y quién lo decidió.'] };
  const lista2 = () => { const xs = enTab(E.tab);
    return `<div class="arriba"><h1>Ventas por revisar</h1>${boton('Volver a vender', 'vender')}</div>${E.sinRed ? `<div class="vacio"><span class="bola bola--suave">${linea(ICONOS.sinRed)}</span><h2>Espera a que vuelva internet</h2><p class="baja">Tus ventas están guardadas en esta caja y se envían solas.</p></div>` : `<div class="pista" style="flex:1"><div class="tabs" role="tablist" aria-label="Ventas por revisar">${TABS.map(([k, t]) => `<button type="button" role="tab" aria-selected="${k === E.tab}" data-tab="${k}">${t}<b>${enTab(k).length}</b></button>`).join('')}</div>
      ${xs.length ? `<div class="seps revs"><div class="seps__h" aria-hidden="true"><span></span><span>Producto</span><span>${E.tab === 'hechas' ? 'Qué se hizo' : 'Qué pasó'}</span><span>Dónde</span><span></span></div><ul>${xs.map(fila).join('')}</ul></div>` : `<div class="vacio"><span class="bola bola--suave">${linea(ICONOS.listo)}</span><h2>${NADA[E.tab][0]}</h2><p class="baja">${NADA[E.tab][1]}</p></div>`}</div>`}`; };

  // ---------- A la izquierda, siempre lo que choca: dos papeles y en medio el motivo ----------
  const vale = (x, c, tachado) => `<article class="vale${tachado ? ' vale--no' : ''}"><p class="vale__h"><b>Caja ${x.caja}</b><time>${x.h}</time></p><p class="vale__c"><b>${x.cli}</b><b>${S(pre(c) * x.n)}</b></p><small>${tachado ? 'Anulada' : `Pagó con ${MEDIOS[x.medio][0].toLowerCase().replace('yape o plin', 'Yape o Plin')}`}. Vendió ${nombre(x.vend)}</small></article>`;
  const valeSep = (c, no) => `<article class="vale vale--sep${no ? ' vale--no' : ''}"><p class="vale__h"><b>Separado</b><time>${c.sep.h}</time></p><p class="vale__c"><b>${c.sep.cli}</b><b>${S(c.sep.ade)}</b></p><small>${no ? 'Cancelada' : `Dejó de adelanto. Recoge hasta el ${c.sep.hasta}`}</small></article>`;
  const MOTIVO = { mismo: (c) => `${c.p.serie === 'serie' ? 'Misma serie' : 'Mismo IMEI'}, termina en ${fin4(c.serie)}`, stock: (c) => `Solo ${c.habia === 1 ? 'había 1' : `habían ${c.habia}`}`, separado: () => 'Es el mismo equipo', quien: (c) => `${nombre(c.ventas[0].vend)} tenía el PIN bloqueado` };
  const hoja = () => { const c = X(), r = E.paso === 'listo' ? E.res[c.id] : null, ok = r && r.fin;
    const motivo = { corregido: () => `Cada venta con su ${queSerie(c)}`, anulada: () => 'Queda una sola venta', contado: () => 'Las dos ventas quedan', guardado: () => 'Cada uno con su equipo', traslado: () => 'Viene otro de Miraflores', devuelto: () => 'Queda la venta' }[ok];
    return `<section class="hoy choque" aria-label="Lo que no cuadra"><div class="choque__p">${ico(c.p.cat)}<h2>${nom1(c)}</h2></div>${vale(c.ventas[0], c, ok === 'anulada' && r.anula === 0)}<p class="choca${ok ? ' choca--ya' : ''}">${ok ? linea(ICONOS.listo) : ''}${motivo ? motivo() : MOTIVO[c.tipo](c)}</p>${c.sep ? valeSep(c, ok === 'devuelto') : c.ventas[1] ? vale(c.ventas[1], c, ok === 'anulada' && r.anula === 1) : ''}</section>`; };

  // ---------- A la derecha, lo que hay que hacer ----------
  const otra = () => 1 - E.de, clienteDe = (i) => X().ventas[i].cli, distintos = () => clienteDe(0) !== clienteDe(1);
  const CASO = {
    mismo: () => { const c = X(), solo = c.quedan.length === 1; return `<h1>${solo ? '¿Este otro sigue en la tienda?' : '¿Cuál de estos falta en la tienda?'}</h1><p class="baja">${solo ? 'Búscalo en la vitrina y en el depósito.' : 'Búscalos en la vitrina y en el depósito, y toca el que no está.'}</p><ul class="cuales">${c.quedan.map((s, i) => `<li><button type="button" data-falta="${i}">${ico(c.p.cat)}<span>${solo ? `<b>No está</b><small>${Serie(c)} termina en ${fin4(s)}</small>` : `${Serie(c)} termina en <b>${fin4(s)}</b>`}</span></button></li>`).join('')}<li><button type="button" data-falta="no"><i class="marca marca--si">${linea(ICONOS.listo)}</i><span><b>${solo ? 'Sí está' : 'Están todos'}</b></span></button></li></ul>${acts(boton('Volver', 'a-lista'))}`; },
    stock: () => { const n = E.n; return `<h1>¿Cuántos quedan en la tienda?</h1><p class="baja">Cuéntalos en la vitrina y en el depósito.</p><div class="dosc conteo"><div class="monto" data-campo="n" tabindex="-1" aria-describedby="falta-n"><b>${n === '' ? '–' : n}</b><span role="status">${n === '' ? '' : n === '1' ? 'cargador' : 'cargadores'}</span>${aviso('n')}</div>${teclado()}</div>${acts(boton('Volver', 'a-lista'), sigue('Guardar conteo', 'contado'))}`; },
    separado: () => { const c = X(), q = nombre(c.sep.cli); return `<h1>Falta un equipo para ${q}</h1><p class="baja">${nombre(c.ventas[0].cli)} ya se llevó el suyo. ${q} mantiene su precio.</p>${hechos([c.otro ? [redondo('inventario'), 'Aquí hay otro igual', `Serie termina en ${fin4(c.otro)}`, boton('Guardar ese', 'guardar', 'btn--cobra')] : [redondo('lugar'), 'Hay en Miraflores', 'Llega mañana, 09/03', boton('Pedir traslado', 'trasladar', 'btn--ver')], [medioDe('qr'), `${q} ya no lo quiere`, `Se le devuelven ${S(c.sep.ade)}`, boton('Devolver', 'devolver', 'btn--devuelve')]])}${acts(boton('Volver', 'a-lista'))}`; },
    quien: () => { const c = X(), v = nombre(c.ventas[0].vend); return `<h1>${nombre(GERENCIA.n)} decide quién vendió</h1>${hechos([[redondo('candado'), `${v} tenía el PIN bloqueado`, 'La caja no lo sabía porque estaba sin internet'], [redondo('recibo'), 'La venta ya está guardada', `Boleta ${c.ventas[0].bol}`], [redondo('comisiones'), 'Todavía no hay comisión', `Se suma cuando ${nombre(GERENCIA.n)} confirme`]])}${acts('', sigue('Volver a la lista', 'a-lista', 'pri'))}`; },
  };
  const devuelve = () => { const c = X(), x = c.sep || c.ventas[E.anula]; return { cli: x.cli, tel: x.tel, m: E.via || (c.sep ? 'qr' : x.medio), c: c.sep ? c.sep.ade : pre(c) }; };
  const DONDE = {
    caso: () => CASO[X().tipo](),
    corregir: () => { const c = X(), q = nombre(clienteDe(E.de)); return `<h1>${q} se llevó el ${fin4(c.quedan[E.falta])}</h1><p class="baja">En su venta se escaneó otro ${queSerie(c)}. Se corrige y las dos ventas quedan.</p>${hechos([[redondo('garantias'), `Su garantía pasa al ${queSerie(c)} correcto`, nbsp(c.quedan[E.falta])], distintos() && [redondo('camara'), `¿No sabes si fue ${q}?`, 'Pídele una foto de su caja', wsp('Pedir foto')], distintos() && [redondo('persona'), `¿Se lo llevó ${nombre(clienteDe(otra()))}?`, `Venta de la caja ${c.ventas[otra()].caja}, ${c.ventas[otra()].h}`, boton(`Fue ${nombre(clienteDe(otra()))}`, 'cambiar', 'btn--ver')]])}${acts(boton('Volver', 'al-caso'), sigue(`Corregir ${queSerie(c)}`, 'corregido'))}`; },
    anular: () => { const c = X(); return `<h1>Se cobró dos veces</h1><p class="baja">Salió un solo equipo. Elige la venta que se anula.</p><ul class="cuales" role="radiogroup" aria-label="Venta que se anula">${c.ventas.map((x, i) => `<li><button type="button" role="radio" aria-checked="${E.anula === i}" data-anula="${i}"><i class="marca">${E.anula === i ? linea(ICONOS.listo) : ''}</i>${medioDe(x.medio)}<span>Caja ${x.caja}, ${x.h}<small>${x.cli}</small></span><b>${S(pre(c))}</b></button></li>`).join('')}</ul>${acts(boton('Volver', 'al-caso'), sigue(`Anular y devolver ${S(pre(c))}`, 'devolver', 'devuelve'))}`; },
    devolver: () => { const d = devuelve(), q = nombre(d.cli), c = X();
      const COMO = { qr: [`Envíalo por Yape o Plin al ${nbsp(d.tel)}`, 'Es el número con el que pagó', boton('Usar transferencia', 'transferir')], tra: ['Haz una transferencia', `Pídele a ${q} su número de cuenta`, wsp('Pedir cuenta')], tar: ['Anula el cobro en el terminal', 'El dinero vuelve a su tarjeta'], efe: ['Dáselo en efectivo', `Avísale a ${q} que venga por su dinero`, wsp('Avisar')] }[d.m];
      return `<h1>Devuelve ${S(d.c)} a ${q}</h1>${hechos([[medioDe(d.m), ...COMO], !c.sep && [redondo('recibo'), 'Sale una nota de crédito', `Anula la boleta ${c.ventas[E.anula].bol}`]])}${acts(boton('Volver', c.sep ? 'al-caso' : 'a-anular'), sigue({ tar: 'Ya lo anulé', efe: 'Ya se lo di' }[d.m] || 'Ya lo envié', 'devuelto', 'devuelve'))}`; },
    listo: () => { const c = X(), r = E.res[c.id], quedan = enTab('revisar').length, s = c.sep, q = s ? nombre(s.cli) : '';
      const avisa = (x, t, i = 'recibo', b = 'Enviar') => [redondo(i), t, nbsp(x.tel), wsp(b)];
      const [t, xs] = {
        corregido: () => { const x = c.ventas[r.de]; return [`${Serie(c)} corregido`.replace('Serie corregido', 'Serie corregida'), [[redondo('garantias'), `${nombre(x.cli)} tiene garantía hasta el ${garantia(c)}`, `${Serie(c)} ${nbsp(c.quedan[r.falta])}`], avisa(x, `Envíale su garantía a ${nombre(x.cli)}`)]]; },
        anulada: () => { const x = c.ventas[r.anula]; return ['Venta repetida anulada', [[medioDe(r.via || x.medio), `Devolviste ${S(pre(c))}`, MEDIOS[r.via || x.medio][0]], [redondo('inventario'), 'El stock ya cuadra', 'Salió un solo equipo'], avisa(x, `Envíale la nota de crédito a ${nombre(x.cli)}`)]]; },
        contado: () => ['Conteo guardado', [[redondo('inventario'), Number(r.n) ? `Quedan ${r.n}` : 'No queda ninguno', 'Contados en vitrina y depósito'], [redondo('persona'), `${nombre(APRUEBA.n)} aprueba el cambio`, 'Le llega a Inventario']]],
        guardado: () => [`Guarda otro para ${q}`, [[redondo('inventario'), 'Ponle su nombre a la caja', `Serie termina en ${fin4(c.otro || '')}`], [redondo('recibo'), 'Su separación sigue igual', `Mismo precio, recoge hasta el ${s.hasta}`]]],
        traslado: () => ['Traslado pedido a Miraflores', [[redondo('enviar'), 'Llega mañana, 09/03', `Queda separado para ${q}`], [redondo('fecha'), `${q} recoge hasta el ${s.hasta}`, 'Mantiene su precio'], avisa(s, `Avísale a ${q}`, 'llamar', 'Avisar')]],
        devuelto: () => ['Adelanto devuelto', [[medioDe(r.via || 'qr'), `Devolviste ${S(s.ade)}`, MEDIOS[r.via || 'qr'][0]], avisa(s, `Envíale la nota de crédito a ${q}`)]],
      }[r.fin]();
      return `<h1>${t}</h1>${hechos(xs)}${quedan ? '' : '<p class="baja">Ya no queda nada por revisar.</p>'}${acts(boton('Volver a la lista', 'a-lista'), quedan ? sigue(`Siguiente, ${quedan === 1 ? 'queda 1' : `quedan ${quedan}`}`, 'siguiente', 'ver') : sigue('Volver a vender', 'vender', 'pri'))}`; },
  };

  // ---------- Ventana del PIN: una vez, hasta volver a vender ----------
  const ventana = (t, dentro, botones, clase = '') => `<div class="scrim"><div class="dialog${clase}" role="dialog" aria-modal="true" aria-labelledby="t-dlg"><h2 id="t-dlg" tabindex="-1">${t}</h2>${dentro}<div class="dialog__acts">${botones}</div></div></div>`;
  const DIALOGOS = {
    pin: () => ventana(`${nombre(FIRMA.n)}, pon tu PIN`, `<p>Vale para revisar todas las ventas, hasta volver a vender.</p><div class="dosc"><div class="solo">${fotocheck(FIRMA.n, '', 'foto--xl')}${puntos(E.pin.length, E.fallos && !E.pin)}${pideMal()}</div>${teclado()}</div>`, boton('Volver', 'cerrar-dlg') + boton(conIco('escanear', 'Escanear fotocheck'), 'firmado'), ' dialog--ancha'),
  };

  function pintar(enfocar) {
    pantalla.innerHTML = `${cabecera()}<div class="cuerpo"${E.dlg ? ' inert' : ''}><main class="esc2">${E.paso === 'lista' ? lista2() : E.paso === 'envio' ? envio() : `<div class="mia">${hoja()}<div class="mueve">${DONDE[E.paso]()}</div></div>`}</main></div>${E.dlg ? DIALOGOS[E.dlg]() : ''}`;
    if (E.marcas) faltan().forEach(([id, t]) => senalar(id, t));
    const x = enfocar === true ? $(E.dlg ? '.dialog h2' : 'h1', pantalla) : enfocar && $(enfocar);
    if (x) { if (enfocar === true) x.tabIndex = -1; x.focus({ focusVisible: false }); }
  }
  // Lo que falta en lo que está abierto (RNF-29)
  const contando = () => E.paso === 'caso' && X().tipo === 'stock' && !E.dlg;
  const faltan = () => contando() ? [['n', E.n === '' ? 'Escribe cuántos quedan. Si no hay, pon 0.' : '']] : [];
  const completo = () => { E.marcas = true; const xs = faltan(); xs.forEach(([id, t]) => senalar(id, t)); const mal = xs.find(([, t]) => t); if (mal) $(`[data-campo="${mal[0]}"]`).focus(); return !mal; };
  const irA = (paso, mas = {}) => { Object.assign(E, { paso, dlg: '', marcas: false, pin: '', fallos: 0, enviada: false }, mas); pintar(true); };
  // Cada caso empieza limpio. Lo que decide gerencia y lo ya resuelto se mira sin PIN
  const entra = (id) => { const c = CASOS.find((x) => x.id === id), r = E.res[id];
    if (r) irA('listo', { sel: id }); else if (c.tipo !== 'quien' && !E.firmo) irA('lista', { dlg: 'pin', va: id }); else irA('caso', { sel: id, falta: 0, de: 1, anula: 1, n: '', via: '' }); };
  const resuelve = (r) => { E.res = { ...E.res, [E.sel]: r }; irA('listo'); };
  const ACC = {
    vender: () => { location.href = 'pos-venta.html'; }, 'a-lista': () => irA('lista', { sel: '' }), 'al-caso': () => irA('caso'), 'a-anular': () => irA('anular', { via: '' }), siguiente: () => { E.tab = 'revisar'; entra(enTab('revisar')[0].id); },
    enviar: () => { E.enviada = true; pintar('.sigue'); }, firmado: () => { E.firmo = true; entra(E.va); }, 'cerrar-dlg': () => irA(E.paso),
    cambiar: () => irA('corregir', { de: otra() }), corregido: () => resuelve({ fin: 'corregido', falta: E.falta, de: E.de }),
    contado: () => { if (completo()) resuelve({ fin: 'contado', n: E.n }); },
    guardar: () => resuelve({ fin: 'guardado' }), trasladar: () => resuelve({ fin: 'traslado' }),
    devolver: () => irA('devolver'), transferir: () => irA('devolver', { via: 'tra' }), devuelto: () => resuelve(X().sep ? { fin: 'devuelto', via: E.via } : { fin: 'anulada', anula: E.anula, via: E.via }),
  };
  function tecla(t) {
    if (contando()) { E.n = t === 'b' ? E.n.slice(0, -1) : (E.n === '0' ? t : E.n + t).slice(0, 3); pintar(`[data-tecla="${t}"]`); return; }
    if (E.dlg !== 'pin') return;
    E.pin = t === 'b' ? E.pin.slice(0, -1) : E.pin + t;
    if (E.pin.length === 6) { if (E.pin === '000000') { E.pin = ''; E.fallos = Math.min(4, E.fallos + 1); } else { ACC.firmado(); return; } }
    pintar(`.dialog [data-tecla="${t}"]`);
  }
  pantalla.addEventListener('click', (ev) => {
    const b = ev.target.closest('button, [data-caso]');
    if (!b) return;
    const filaDe = b.closest('[data-caso]');
    if (filaDe) { entra(filaDe.dataset.caso); return; }
    const d = b.dataset;
    if (d.acc) ACC[d.acc]();
    else if (d.tecla) tecla(d.tecla);
    else if (d.tab) { E.tab = d.tab; pintar(`[data-tab="${d.tab}"]`); }
    else if (d.falta) { if (d.falta === 'no') irA('anular'); else irA('corregir', { falta: Number(d.falta), de: 1 }); }
    else if (d.anula) { E.anula = Number(d.anula); pintar(`[data-anula="${d.anula}"]`); }
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && E.dlg) ACC['cerrar-dlg']();
    else if (/^\d$/.test(ev.key)) tecla(ev.key);
    else if (ev.key === 'Backspace') tecla('b');
  });
  pintar();
  if (cfg.tocar) $('.sigue').click();
}
