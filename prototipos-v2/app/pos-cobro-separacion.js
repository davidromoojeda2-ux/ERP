// Cobro de una separación (CU-23). Montos en céntimos. Hoy = lunes 08/03/2027, 10:20, caja 2 de Centro. Usa admin.js, catalogo-datos.js, base.js, taller.js y pos-dibujos.js.
{
  const EL_DIA = '2027-03-08';
  const prod = (id) => PRODUCTOS.find((p) => p.id === id);
  // f = día en que separó; hasta = último día para recoger; medio = por dónde entró el adelanto; favor = lo que aceptó: si no la recoge, el adelanto le queda a favor; aqui = serie de uno igual que hay en esta tienda; otra = tienda con uno igual cuando se cancela el traslado
  const sep = (cod, cli, doc, tel, id, serie, f, hasta, medio, vend, mas = {}) => { const p = prod(id), v = p.v[mas.v || 0]; return { cod: `SEP-2027-000${cod}`, cli, doc, tel, p, var: v, serie, f, hasta, medio, vend, pre: v.pub, ade: Math.round(v.pub * 20 / 100), ...mas }; };
  const SEPS = [
    sep(118, 'Rosa Medina', '72841903', '987 120 455', 'ip15', '356938 07 423488 2', '2027-03-07', '2027-03-10', 'qr', 'Diego Ramos'),
    sep(109, 'Julio Cárdenas', '41902276', '965 330 718', 'a55', '352099 11 640188 6', '2027-03-05', '2027-03-08', 'qr', 'Andrea Quispe'),
    sep(113, 'Pilar Ochoa', '09874415', '944 218 073', 'mba', 'C02XK3ANQ7P1', '2027-03-06', '2027-03-09', 'tra', 'Diego Ramos', { favor: true }),
    sep(114, 'Estudio Andes S.A.C.', '20999000127', '913 556 240', 'lg24', '403NTLE2K731', '2027-03-06', '2027-03-09', 'tra', 'Andrea Quispe', { favor: true }),
    sep(117, 'Bruno Salas', '70336158', '958 017 462', 'go4', 'GG0817-CK0044275', '2027-03-07', '2027-03-10', 'qr', 'Lucía Vargas'),
    sep(120, 'Carmen Loayza', '46120987', '931 684 205', 'ip15', '356938 07 425016 9', '2027-03-08', '2027-03-11', 'qr', 'Diego Ramos', { v: 2 }),
    sep(104, 'Óscar Rivas', '43670921', '949 702 316', 'a55', '352099 11 640203 3', '2027-03-03', '2027-03-06', 'qr', 'Andrea Quispe', { no: 'vencida' }),
    sep(112, 'Sofía Guerra', '71508834', '956 704 183', 'mba', 'C02XK3ANQ8R4', '2027-03-06', '2027-03-09', 'tra', 'Valeria Soto', { no: 'tienda' }),
    sep(115, 'Teresa Campos', '45530127', '974 806 231', 'ip15', '356938 07 425120 9', '2027-03-06', '2027-03-09', 'qr', 'Renzo Paz', { no: 'tienda', aqui: '356938 07 423502 0' }),
    sep(121, 'Nadia Flores', '48215570', '932 478 651', 'ip15', '356938 07 425044 1', '2027-03-08', '2027-03-11', 'qr', 'Andrea Quispe', { v: 2, no: 'confirmar' }),
    sep(101, 'Gloria Paz', '40233719', '922 615 840', 'go4', 'GG0817-CK0044198', '2027-03-03', '2027-03-06', 'qr', 'Lucía Vargas', { no: 'entregada' }),
    sep(110, 'Raúl Pinto', '44817203', '961 340 572', 'ip15', '356938 07 425188 6', '2027-03-06', '2027-03-09', 'qr', 'Diego Ramos', { no: 'cancelado', otra: 'San Isidro', favor: true }),
    sep(111, 'Inés Tello', '46730915', '928 517 064', 'mba', 'C02XK3ANQ9T2', '2027-03-06', '2027-03-09', 'tra', 'Andrea Quispe', { no: 'cancelado' }),
  ];
  const ROSA = { sel: 0 }, COBRA = { sel: 0, paso: 'cobrar' }, JUSTO = [['efe', 287920, 287920]], NO = { paso: 'listo', fin: 'cancelada' };
  const VISTAS = {
    'lista': { titulo: 'Separaciones por recoger' },
    'lista-otras': { tab: 'tienda', titulo: 'Guardadas en otra tienda' },
    'lista-confirmar': { tab: 'confirmar', titulo: 'Con el adelanto por confirmar' },
    'lista-vencidas': { tab: 'vencida', titulo: 'Vencidas' },
    'buscar': { q: '7284', titulo: 'Buscar por DNI' },
    'buscar-nada': { q: '45871236', titulo: 'No tiene separación' },
    'vacio': { vacio: true, titulo: 'Nada por recoger' },
    'equipo': { ...ROSA, titulo: 'Escanear el equipo guardado' },
    'equipo-otro': { ...ROSA, mal: true, titulo: 'Es otro equipo' },
    'vence-hoy': { sel: 1, titulo: 'Vence hoy' },
    'cobrar': { ...COBRA, titulo: 'Cobrar en efectivo' },
    'escanear-caja': { ...COBRA, dni: true, titulo: 'Escanear la caja y cobrar' },
    'efectivo-otro': { ...COBRA, parte: true, teclas: '3000', titulo: 'Efectivo, otro monto' },
    'tarjeta': { ...COBRA, medio: 'tar', titulo: 'Tarjeta' },
    'yape': { ...COBRA, medio: 'qr', titulo: 'Yape o Plin' },
    'transferencia': { ...COBRA, medio: 'tra', titulo: 'Transferencia' },
    'una-parte': { ...COBRA, medio: 'qr', parte: true, teclas: '500', titulo: 'Paga solo una parte' },
    'una-parte-falta': { ...COBRA, medio: 'qr', parte: true, tocar: true, titulo: 'Falta el monto' },
    'dos-medios': { ...COBRA, pagos: [['qr', 50000, 50000]], titulo: 'Dos formas de pago' },
    'agregar': { ...COBRA, dlg: 'agregar', marca: ['magsafe'], titulo: 'Agregar otro producto' },
    'agregar-falta': { ...COBRA, dlg: 'agregar', tocar: true, titulo: 'Falta elegir el producto' },
    'agregado': { ...COBRA, extra: ['magsafe', 'mica'], titulo: 'En el mismo cobro' },
    'agregado-aparte': { ...COBRA, extra: ['magsafe'], junto: false, titulo: 'En otra venta' },
    'vendedor': { sel: 0, paso: 'vendedor', pagos: JUSTO, titulo: 'PIN de quien atendió' },
    'vendedor-mal': { sel: 0, paso: 'vendedor', pagos: JUSTO, fallos: 1, titulo: 'PIN incorrecto' },
    'listo': { sel: 0, paso: 'listo', pagos: [['efe', 287920, 300000]], titulo: 'Entregar, con vuelto' },
    'listo-tarjeta': { sel: 0, paso: 'listo', extra: ['magsafe'], pagos: [['tar', 296820, 296820]], titulo: 'Entregar, con otro producto' },
    'listo-aparte': { sel: 0, paso: 'listo', extra: ['magsafe'], junto: false, pagos: JUSTO, titulo: 'Entregar y seguir con la otra venta' },
    'listo-factura': { sel: 3, paso: 'listo', pagos: [['tra', 43920, 43920]], titulo: 'Entregar con factura' },
    'ya-no': { ...ROSA, dlg: 'pin', titulo: 'Ya no la quiere' },
    'ya-no-mal': { ...ROSA, dlg: 'pin', fallos: 1, titulo: 'PIN incorrecto al cancelar' },
    'ya-no-favor': { sel: 2, dlg: 'pin', titulo: 'El adelanto le queda a favor' },
    'devolver': { ...ROSA, paso: 'devolver', titulo: 'Devolver el adelanto' },
    'cancelada': { ...ROSA, ...NO, titulo: 'Separación cancelada' },
    'cancelada-favor': { sel: 2, ...NO, titulo: 'Cancelada, con saldo a favor' },
    'vencida': { sel: 6, titulo: 'Se venció' },
    'otra-tienda': { sel: 7, titulo: 'Está en otra tienda' },
    'otra-tienda-hay': { sel: 8, titulo: 'Está en otra tienda y aquí hay uno igual' },
    'entregar-igual': { sel: 8, aqui: true, titulo: 'Entregar uno de aquí' },
    'traslado': { sel: 7, pedido: true, titulo: 'Traslado pedido' },
    'traslado-cancelado': { sel: 11, titulo: 'Se canceló el traslado, el cliente elige' },
    'traslado-otra-vez': { sel: 11, pedido: true, titulo: 'Se pidió otro igual' },
    'traslado-sin-otro': { sel: 12, titulo: 'Se canceló y no hay otro igual' },
    'por-confirmar': { sel: 9, titulo: 'Falta confirmar el adelanto' },
    'ya-entregada': { sel: 10, titulo: 'Ya se entregó' },
    'sin-internet': { ...ROSA, sinRed: true, titulo: 'Sin internet' },
    'sin-internet-cobrar': { ...COBRA, medio: 'qr', sinRed: true, titulo: 'Cobrar sin internet' },
    'sin-internet-listo': { sel: 0, paso: 'listo', pagos: JUSTO, sinRed: true, titulo: 'Entregar sin internet' },
  };
  const cfg = abrirVista(VISTAS, 'lista'), pantalla = $('.screen');
  const nombre = (n) => n.split(' ')[0], nbsp = (t) => t.replace(/ /g, '\u00a0'), S = (c) => nbsp(soles(c));
  // pagos = [medio, lo que cubre, lo que entregó]
  const E = { paso: '', q: '', sel: -1, mal: false, tab: 'recoger', medio: 'efe', parte: false, teclas: '', pagos: [], extra: [], junto: true, marca: [], modo: true, aqui: false, pedido: false, dni: false, quien: '', dlg: '', pin: '', fallos: 0, fin: '', marcas: false, enviada: false, via: '', ...cfg };
  E.pagos = [...E.pagos]; E.extra = [...E.extra]; E.marca = [...E.marca];
  const X = () => SEPS[E.sel];
  if (!E.paso) E.paso = E.sel >= 0 ? 'equipo' : 'lista';

  // ---------- Cuentas ----------
  const extras = () => E.extra.map(prod), suma = () => extras().reduce((s, p) => s + p.v[0].pub, 0), masJunto = () => E.junto ? suma() : 0;
  const cerro = () => X().no && !E.aqui ? X().no : '';               // por qué no se puede cobrar
  const aFavor = (x) => x.favor && x.no !== 'cancelado';            // si la tienda no pudo entregarlo, se devuelve todo aunque aceptó saldo a favor (RN-36)
  const devolverle = (x) => x.no === 'vencida' || (x.no === 'cancelado' && !x.otra);   // ya no hay equipo: solo queda su dinero
  const desde = (x) => x.no === 'cancelado' ? x.otra : 'Miraflores';   // de dónde viene el equipo
  const todo = () => X().pre + masJunto(), saldo = () => todo() - X().ade, falta = () => saldo() - E.pagos.reduce((s, [, c]) => s + c, 0);
  const vuelto = () => E.pagos.reduce((s, [, c, dio]) => s + dio - c, 0);
  const corta = (iso) => `${iso.slice(8)}/${iso.slice(5, 7)}`, quedan = (x) => dia(x.hasta) - dia(EL_DIA);
  // El traslado llega mañana: tiene al menos hasta el día siguiente a esa llegada; si su fecha es posterior, no cambia (RN-38)
  const LLEGA_MAS_UNO = '2027-03-10', conTraslado = (x) => x.hasta > LLEGA_MAS_UNO ? x.hasta : LLEGA_MAS_UNO;
  const hasta = (x) => ['Vence hoy', 'Hasta mañana'][quedan(x)] || `Hasta el ${corta(x.hasta)}`;
  const esEmpresa = (x) => x.doc.length === 11, papel = (x) => esEmpresa(x) ? 'Factura' : 'Boleta', suyo = (x) => esEmpresa(x) ? x.cli : nombre(x.cli);
  const queSerie = (p) => p.serie === 'serie' ? 'serie' : 'IMEI', laSerie = (x) => E.aqui ? x.aqui : x.serie, serieDe = (x) => `${x.p.serie === 'serie' ? 'Serie' : 'IMEI'} ${nbsp(laSerie(x))}`;
  const final = (x) => limpio(laSerie(x)).toUpperCase().slice(-4), hoyAtiende = () => VENDEN.some((v) => v.n === X().vend);
  const garantia = (p) => ({ 3: '08/06/2027', 6: '08/09/2027', 12: '08/03/2028' })[garantiaDe(p).tienda];
  const cobrado = () => E.pagos.some(([m]) => m !== 'efe');           // tarjeta, billetera o transferencia: ya entró y no se borra
  // Firma la primera persona de esta tienda a quien le alcanza su límite de devolución. Nunca se compara el nombre del perfil
  const limDe = (x) => Math.max(...x.asig.map(([p, s]) => s === '*' || s.includes('CEN') ? PERFIL[p].lim[2] : 0));
  const firma = () => USUARIOS.filter((x) => CARAS[x.n] && limDe(x) >= X().ade / 100).sort((a, b) => limDe(a) - limDe(b))[0];
  const VENDEN = USUARIOS.filter((x) => CARAS[x.n] && !x.bloqueado && permsDe(x).has('ventas.atribucion') && x.asig.some(([, s]) => s.includes('CEN')));
  const quienAtendio = () => VENDEN.some((v) => v.n === X().vend) ? X().vend : VENDEN[0].n;
  if (E.sel >= 0 && !E.quien) E.quien = quienAtendio();

  // ---------- Piezas ----------
  const boton = (t, acc, clase = 'btn--sec') => `<button class="btn ${clase}" type="button" data-acc="${acc}">${t}</button>`;
  const sigue = (t, acc, color = 'cobra') => boton(t, acc, `btn--${color} sigue`), acts = (izq, der = '') => `<div class="acts">${izq}${der}</div>`;
  const teclado = () => `<div class="tecl" role="group" aria-label="Teclado">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-tecla="${n}">${n}</button>`).join('')}<span></span><button type="button" data-tecla="0">0</button><button type="button" data-tecla="b" aria-label="Borrar">${linea(ICONOS.borrar)}</button></div>`;
  const puntos = (n, mal) => `<div class="ptos${mal ? ' ptos--mal' : ''}" role="img" aria-label="${plural(n, 'número escrito', 'números escritos')}">${Array.from({ length: 6 }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</div>`;
  const pideMal = () => `<p class="pide" role="alert">${E.fallos && !E.pin ? `PIN incorrecto. ${E.fallos === 4 ? 'Queda 1 intento' : `Quedan ${5 - E.fallos} intentos`}.` : ''}</p>`;
  const cabecera = () => E.sinRed ? '<header class="cab cab--no" role="status"><p><b>Sin internet</b>Caja 2, Lucía Vargas</p></header>' : '<header class="cab"><p><b>Caja 2, Centro</b>Lucía Vargas</p><span class="red" role="status"><i></i>En línea</span></header>';
  // Un color por acción: verde cobra o entrega, cobre devuelve dinero, azul busca o agrega, rojo cancela y gris vuelve o termina
  const conIco = (i, t) => `${linea(ICONOS[i])}${t}`;
  const medioDe = (m) => `<span class="mini" style="--c:var(--${MEDIOS[m][1]})">${dibujoMedio(m)}</span>`;
  const viaDe = (x) => E.via || x.medio;
  const redondo = (i) => `<span class="mini mini--i">${linea(ICONOS[i])}</span>`;
  // Una fila por dato: dibujo pequeño, lo que pasa, el detalle y, si toca, su botón
  const hechos = (xs) => `<ul class="hechos">${xs.filter(Boolean).map(([d, t, b, acc = '']) => `<li>${d}<p><b>${t}</b>${b ? `<small>${b}</small>` : ''}</p>${acc}</li>`).join('')}</ul>`;
  const A_DONDE = { qr: 'por Yape o Plin', tra: 'por transferencia' };

  // ---------- La lista ----------
  const TABS = [['recoger', 'Por recoger', (x) => !x.no], ['tienda', 'En otra tienda', (x) => x.no === 'tienda' || x.no === 'cancelado'], ['confirmar', 'Por confirmar', (x) => x.no === 'confirmar'], ['vencida', 'Vencidas', (x) => x.no === 'vencida']];
  const HACE = { recoger: ['Cobrar', 'cobra'], tienda: ['Ver opciones', 'ver'], cancelado: ['Ver opciones', 'ver'], confirmar: ['Revisar', 'ver'], vencida: ['Devolver', 'devuelve'], entregada: ['Ver', 'sec'] };
  const enTab = (k) => E.vacio ? [] : SEPS.filter(TABS.find(([t]) => t === k)[2]).sort((a, b) => (b.no === 'cancelado') - (a.no === 'cancelado') || a.hasta.localeCompare(b.hasta));
  const halladas = () => { const q = limpio(E.q); return q ? SEPS.filter((x) => limpio(`${x.cod} ${x.doc} ${x.cli} ${x.tel}`).includes(q)) : enTab(E.tab); };
  const cuando = (x) => x.no === 'vencida' ? `Venció el ${corta(x.hasta)}` : x.no === 'entregada' ? 'Entregada' : devolverle(x) ? 'No hay otro' : ['Vence hoy', 'Mañana'][quedan(x)] || corta(x.hasta);
  const fila = (x) => { const [t, color] = HACE[devolverle(x) ? 'vencida' : x.no || 'recoger'];
    return `<li data-sep="${SEPS.indexOf(x)}">${ico(x.p.cat)}<p><b>${x.cli}</b><small>${nbsp(x.tel)}</small></p><p>${nombreV(x.p, x.var)}<small>${x.no === 'tienda' ? 'En Miraflores' : x.no === 'cancelado' ? 'Se canceló su traslado' : `${x.p.serie === 'serie' ? 'Serie' : 'IMEI'} termina en ${limpio(x.serie).toUpperCase().slice(-4)}`}</small></p><p class="num"><b>${S(x.no === 'entregada' ? 0 : devolverle(x) ? x.ade : x.pre - x.ade)}</b><small>${devolverle(x) ? 'Por devolver' : `Dejó ${S(x.ade)}`}</small></p><p><span class="plazo${!x.no && !quedan(x) ? ' plazo--hoy' : ''}">${cuando(x)}</span></p><button class="btn btn--${color}" type="button" aria-label="${t}, ${x.cli}">${t}</button></li>`; };
  const lista2 = () => { const xs = halladas();
    return `${E.q ? '' : `<div class="tabs" role="tablist" aria-label="Separaciones">${TABS.map(([k, t]) => `<button type="button" role="tab" aria-selected="${k === E.tab}" data-tab="${k}">${t}<b>${enTab(k).length}</b></button>`).join('')}</div>`}${xs.length ? `<div class="seps"><div class="seps__h" aria-hidden="true"><span></span><span>Cliente</span><span>Equipo</span><span class="num">${!E.q && E.tab === 'vencida' ? 'Dejó' : 'Falta pagar'}</span><span>${!E.q && E.tab === 'vencida' ? '' : 'Recoge hasta'}</span><span></span></div><ul>${xs.map(fila).join('')}</ul></div>`
      : E.q ? `<div class="vacio"><span class="bola bola--suave">${linea(ICONOS.buscar)}</span><h2>No tiene nada separado</h2><p class="baja">Prueba con su DNI, su celular o el código que le llegó por el chat.</p></div>`
        : `<div class="vacio"><span class="bola bola--suave">${linea(ICONOS.listo)}</span><h2>Nada por aquí</h2><p class="baja">Las separaciones con adelanto salen en esta lista.</p></div>`}`; };

  // ---------- La hoja, siempre a la izquierda ----------
  function hoja() {
    const x = X(), no = E.fin === 'cancelada', f = E.paso === 'listo', k = cerro();
    const pagado = !no && (k === 'entregada' || (!k && !falta())), viva = !k && !f && !pagado && E.paso !== 'devolver', resta = (c) => `${no || pagado ? '' : '−'}${cifra(c)}`;     // mientras falta pagar se va restando; al final se suma
    const papelito = !f ? x.cod : no ? `Nota de crédito ${papel(x)[0]}C01-00000033` : `${papel(x)} ${esEmpresa(x) ? 'F001-00002214' : 'B001-00013095'}`;
    const dato = (a, b, c = '') => `<div${c ? ` class="${c}"` : ''}><dt>${a}</dt><dd>${b}</dd></div>`;
    const abajo = no ? [aFavor(x) ? 'Le queda a favor' : 'Se le devolvió', x.ade] : k === 'confirmar' ? ['Por confirmar', x.ade] : k === 'entregada' ? ['Pagó en total', x.pre] : (k && devolverle(x)) || E.paso === 'devolver' ? ['Dejó', x.ade] : pagado ? ['Pagó en total', todo()] : ['Falta pagar', k ? x.pre - x.ade : falta()];
    return `<section class="hoy" aria-label="Separación de ${x.cli}"><h2>${x.cli}</h2><p class="deq"><b>${papelito}</b><br>${esEmpresa(x) ? 'RUC' : 'DNI'} ${x.doc}<br>Celular ${nbsp(x.tel)}</p>
      <ul class="llevas"><li>${ico(x.p.cat)}<span>${nombreV(x.p, x.var)}<small>${k === 'tienda' || (k && E.pedido) ? `Está en ${desde(x)}` : k === 'cancelado' ? 'Se dañó en Miraflores' : E.aqui && E.paso === 'equipo' ? 'Uno de esta tienda' : `${x.p.serie === 'serie' ? 'Serie' : 'IMEI'} termina en ${final(x)}`}</small></span><b>${no ? '' : cifra(x.pre)}</b></li>${E.junto && !no ? extras().map((p) => `<li>${ico(p.cat)}<span>${p.n}</span><b>${cifra(p.v[0].pub)}</b>${E.paso === 'cobrar' && !E.pagos.length ? `<button type="button" class="saca1" data-saca="${p.id}" aria-label="Quitar ${p.n}">${linea(ICONOS.cerrar)}</button>` : ''}</li>`).join('') : ''}</ul>
      <dl class="sumas">${dato(`Adelanto<small>${MEDIOS[x.medio][0]}, ${corta(x.f)}</small>`, resta(x.ade), 'ya')}${k === 'entregada' ? dato('Efectivo<small>05/03</small>', resta(x.pre - x.ade), 'ya') : no ? '' : E.pagos.map(([m, c]) => dato(MEDIOS[m][0], resta(c), 'ya')).join('')}</dl>
      ${!E.junto && E.extra.length && !no ? `<p class="vence">Después, en otra venta: ${lista(extras().map((p) => p.n))}</p>` : viva ? `<p class="vence${quedan(x) ? '' : ' vence--hoy'}">${quedan(x) ? `Recoge hasta el ${corta(x.hasta)}, 23:59` : 'Vence hoy a las 23:59'}</p>` : ''}<p class="pago1"><span>${abajo[0]}</span><b data-abajo>${S(abajo[1])}</b></p></section>`;
  }

  // ---------- Lo que no se puede cobrar ----------
  const wsp = (t, acc = 'enviar') => E.enviada ? `<span class="hecho" role="status">${conIco('listo', 'Enviado')}</span>` : boton(`${sello('wsp')}${t}`, acc, 'btn--wsp');
  const cerrada = () => { const x = X(), n = suyo(x), volver = boton('Volver', 'a-lista');
    const dejo = [medioDe(x.medio), `Dejó ${S(x.ade)}`, `${MEDIOS[x.medio][0]}, el ${corta(x.f)}`];
    if (E.pedido) return `<h1>Traslado pedido a ${desde(x)}</h1>${hechos([[redondo('enviar'), 'Llega mañana, 09/03', `Saldrá en «Por recoger» cuando lo reciban aquí`], [redondo('fecha'), `${n} lo recoge hasta el ${corta(conTraslado(x))}`, conTraslado(x) === x.hasta ? 'A las 23:59 se vence' : 'Un día más desde que llega'], [redondo('persona'), `Avísale a ${n}`, nbsp(x.tel), wsp('Avisar')]])}${acts('', sigue('Terminar', 'a-lista', 'pri'))}`;
    return { vencida: () => `<h1>Se venció el ${corta(x.hasta)}</h1>${hechos([[redondo('inventario'), 'El equipo volvió a la venta', 'Ya no está guardado'], dejo, [redondo('recibo'), 'Se le devuelve todo', 'Así lo aceptó al separar']])}${E.sinRed ? '<p class="baja solo1">Se devuelve cuando vuelva internet.</p>' : ''}${acts(volver, E.sinRed ? '' : sigue(`Devolver ${S(x.ade)}`, 'devuelve', 'devuelve'))}`,
      tienda: () => `<h1>Su equipo está en Miraflores</h1>${hechos([x.aqui ? [redondo('listo'), 'Aquí hay uno igual', 'Entrégale ese y el de Miraflores vuelve a la venta', boton('Entregar uno de aquí', 'de-aqui', 'btn--cobra')] : [redondo('enviar'), 'Traerlo a esta tienda', `Llega mañana. Lo recoge hasta el ${corta(conTraslado(x))}`, boton('Pedir traslado', 'trasladar', 'btn--ver')], [redondo('tienda'), 'Lo recoge en Miraflores', `Hasta el ${corta(x.hasta)}, 23:59`, wsp('Enviar dirección')]])}${acts(volver)}`,
      // El traslado se canceló: el cliente elige otro igual, aquí o allá, o todo su adelanto (CU-23 9g)
      cancelado: () => x.otra ? `<h1>El traslado se canceló</h1><p class="baja">Su equipo se dañó en Miraflores. Pregúntale a ${n} qué prefiere.</p>${hechos([[redondo('enviar'), 'Traer otro igual', `Llega mañana de ${x.otra}. Lo recoge hasta el ${corta(conTraslado(x))}`, boton('Pedir traslado', 'trasladar', 'btn--ver')], [redondo('tienda'), `Recogerlo en ${x.otra}`, `Hasta el ${corta(x.hasta)}, 23:59`, wsp('Enviar dirección')], [medioDe(x.medio), 'Recibir su adelanto', `Los ${S(x.ade)} completos, ${A_DONDE[x.medio]}`, boton('Devolver', 'devuelve', 'btn--devuelve')]])}${acts(volver)}`
        : `<h1>El traslado se canceló</h1><p class="baja">Su equipo se dañó en Miraflores y no hay otro igual en ninguna tienda.</p>${hechos([[medioDe(x.medio), 'Se le devuelve todo', `${S(x.ade)}, ${A_DONDE[x.medio]}`], [redondo('persona'), `Avísale a ${n}`, nbsp(x.tel), wsp('Avisar')]])}${acts(volver, sigue(`Devolver ${S(x.ade)}`, 'devuelve', 'devuelve'))}`,
      confirmar: () => `<h1>Falta confirmar su adelanto</h1>${hechos([[medioDe(x.medio), `Dice que pagó ${S(x.ade)}`, 'Mandó la captura hoy a las 10:06'], [redondo('candado'), 'El equipo está guardado', 'Se cobra cuando alguien confirme el pago']])}${acts(volver, sigue('Revisar su pago', 'revisar', 'ver'))}`,
      entregada: () => `<h1>Ya se llevó su equipo</h1>${hechos([[redondo('listo'), 'Lo recogió el 05/03', `Lo atendió ${x.vend}`], [redondo('recibo'), 'Boleta B001-00013047', S(x.pre), boton('Imprimir', 'imprimir')], [redondo('garantias'), 'Garantía hasta el 05/09/2027', 'Seis meses']])}${acts(volver)}` }[x.no](); };

  // ---------- Pantallas ----------
  const DONDE = {
    equipo: () => { const x = X(); return cerro() ? cerrada() : `${E.mal ? `<h1 class="mal">Ese no es el equipo guardado</h1><p class="baja">El de ${suyo(x)} termina en <b>${final(x)}</b>.</p>` : E.aqui ? `<h1>Escanea el ${queSerie(x.p)} del que entregas</h1><p class="baja">Toma un ${nombreV(x.p, x.var)} de esta tienda.</p>` : `<h1>Escanea su ${queSerie(x.p)}</h1><p class="baja">Pídele su ${esEmpresa(x) ? 'RUC' : 'DNI'} y busca la caja que termina en <b>${final(x)}</b>.</p>`}<button class="lee" type="button" data-acc="lee" aria-label="Simular el lector">${dibujoLector(x.p.cat, x.p.serie === 'serie' ? 'Serie' : 'IMEI')}</button>${acts(boton('Volver', 'a-lista') + (E.sinRed ? '' : boton('Ya no la quiere', 'devuelve', 'btn--quita')))}`; },
    // Todo el cobro en una pantalla: a la izquierda cómo paga y al lado lo que hay que hacer
    cobrar: () => { const ya = E.pagos.length, m = E.medio, c = Number(E.teclas) * 100, t = falta(), efe = m === 'efe';
      const montos = [...new Set([10000, 20000].map((k) => Math.ceil(t / k) * k))].filter((x) => x > t);
      const panel = E.parte === true ? `<div class="monto" data-campo="monto" tabindex="-1" aria-describedby="falta-monto"><b>${nbsp(`S/ ${monto(Number(E.teclas) || 0)}`)}</b><span role="status">${!c ? '¿Cuánto paga?' : c < t ? `Faltarían ${S(t - c)}` : c === t || !efe ? '' : `Vuelto ${S(c - t)}`}</span>${aviso('monto')}</div>${teclado()}`
        : efe ? `<h2>¿Con cuánto paga?</h2><ul class="montos">${[t, ...montos].map((x, i) => `<li><button type="button" data-da="${x}"><b>${i ? nbsp(`S/ ${monto(x / 100)}`) : 'Justo'}</b><span>${i ? `Vuelto ${S(x - t)}` : S(t)}</span></button></li>`).join('')}<li><button type="button" data-acc="parte"><b>Otro monto</b></button></li></ul>`
          : `<h2>${{ tar: 'Que pase su tarjeta', qr: 'Que escanee este QR', tra: 'Que transfiera aquí' }[m]}</h2>${E.sinRed && m !== 'tar' ? '<p class="baja">Mira el pago en el celular del cliente.</p>' : ''}<div class="hace">${m === 'tar' ? dibujoTerminal(nbsp(soles(c || t))) : m === 'qr' ? `${dibujoQr()}<strong>${S(c || t)}</strong>` : `<dl class="cta"><dt>BCP, soles</dt><dd>000-0000000-0-00</dd><dt>Desde otro banco</dt><dd>002-000-000000000000-00</dd><dt>A nombre de</dt><dd>Tech Solutions</dd></dl><strong>${S(c || t)}</strong>`}</div>${c ? '' : boton('Paga solo una parte', 'parte')}`;
      return `<h1>${ya ? 'Faltan' : 'Cobra'} ${S(t)}</h1>${E.dni && !ya ? `<p class="baja">Pídele su ${esEmpresa(X()) ? 'RUC' : 'DNI'}: debe ser el ${X().doc}.</p>` : ''}<div class="cobro"><ul class="medl" aria-label="Cómo paga">${Object.entries(MEDIOS).map(([k, [n]]) => `<li><button type="button" data-medio="${k}" aria-pressed="${k === m}">${medioDe(k)}<span>${n}${E.sinRed && ['qr', 'tra'].includes(k) ? '<small>Se revisa después</small>' : ''}</span></button></li>`).join('')}</ul><section class="panel" aria-label="${MEDIOS[m][0]}">${panel}</section></div>
        ${acts((E.parte === true ? boton('Volver', 'sin-parte') : ya ? cobrado() ? '' : boton('Empezar otra vez', 'sin-pagos') : boton('Volver', 'a-lista')) + (E.parte === true || ya ? '' : boton(conIco('mas', E.extra.length ? 'Otro producto' : 'Agregar producto'), 'agregar', 'btn--ver') + (E.sinRed ? '' : boton('Ya no la quiere', 'devuelve', 'btn--quita'))), E.parte === true ? sigue(efe ? 'Recibir' : 'Cobrar', 'recibir') : efe ? '' : sigue(m === 'tar' ? 'Ya pasó' : 'Ya pagó', 'entro'))}`; },
    vendedor: () => `<h1>${nombre(E.quien)}, pon tu PIN</h1><p class="baja">${hoyAtiende() && E.quien === X().vend ? `Atendió a ${suyo(X())}. Si fue otra persona, tócala.` : `Pon tu PIN si atendiste a ${suyo(X())} hoy.`}</p><div class="dosc"><div class="solo"><div class="quienes" role="radiogroup" aria-label="Quién atendió">${VENDEN.map((x) => `<button type="button" role="radio" aria-checked="${x.n === E.quien}" data-quien="${x.n}">${fotocheck(x.n)}</button>`).join('')}</div>${puntos(E.pin.length, E.fallos && !E.pin)}${pideMal()}</div>${teclado()}</div>${cobrado() ? '' : acts(boton('Volver al pago', 'sin-pagos'))}`,
    devolver: () => { const x = X(), m = viaDe(x); return `<h1>Devuelve ${S(x.ade)}</h1>${hechos([[medioDe(m), m === 'qr' ? `Envíalo por Yape o Plin al ${nbsp(x.tel)}` : 'Haz una transferencia', m === 'qr' ? 'Es el número con el que pagó' : x.medio === m ? 'A la cuenta desde donde pagó' : 'Pídele su número de cuenta', m === 'qr' ? boton('Usar transferencia', 'transferir') : ''], !x.no && [redondo('inventario'), 'Quítale el nombre a la caja', 'El equipo vuelve a la venta']])}${acts('', sigue('Ya lo envié', 'devuelto', 'devuelve'))}`; },
    listo: () => { const x = X(), v = vuelto(), doc = papel(x), luego = !E.junto && E.extra.length;
      if (E.fin === 'cancelada') return `<h1>${x.no ? 'Adelanto devuelto' : 'Separación cancelada'}</h1>${hechos([[aFavor(x) ? redondo('recibo') : medioDe(viaDe(x)), aFavor(x) ? `Le quedan ${S(x.ade)} a favor` : `Le enviaste ${S(x.ade)}`, aFavor(x) ? `Con su ${esEmpresa(x) ? 'RUC' : 'DNI'}, en su próxima compra` : MEDIOS[viaDe(x)][0]], !x.no && [redondo('inventario'), aFavor(x) ? 'Quítale el nombre a la caja' : 'El equipo ya está a la venta', aFavor(x) ? 'El equipo vuelve a la venta' : ''], [redondo('recibo'), 'Nota de crédito', nbsp(x.tel), wsp('Enviar')]])}${acts(boton('Imprimir', 'imprimir'), sigue('Terminar', 'a-lista', 'pri'))}`;
      return `<div class="entregado">${v ? dibujoVuelto() : dibujoBolsa()}${v ? `<h1>Entrega el equipo y su vuelto</h1><p class="entrega"><b data-vuelto>${S(v)}</b></p>` : `<h1>Entrega ${E.junto && E.extra.length ? 'los productos' : 'el equipo'}</h1>`}</div>${hechos([[redondo('garantias'), `Garantía hasta el ${garantia(x.p)}`, serieDe(x)], E.sinRed ? [redondo('sinRed'), `La ${doc.toLowerCase()} se enviará sola`, 'Cuando vuelva internet'] : [redondo('recibo'), `${doc} por WhatsApp`, nbsp(x.tel), wsp('Enviar')], luego && [ico(extras()[0].cat), `Falta cobrar ${lista(extras().map((p) => p.n))}`, `${S(suma())}, en otra venta`]])}${acts(boton('Imprimir', 'imprimir'), luego ? sigue('Cobrar lo demás', 'vender') : sigue('Terminar', 'a-lista', 'pri'))}`; },
  };

  // ---------- Ventanas ----------
  const ventana = (t, dentro, botones, clase = '') => `<div class="scrim"><div class="dialog${clase}" role="dialog" aria-modal="true" aria-labelledby="t-dlg"><h2 id="t-dlg" tabindex="-1">${t}</h2>${dentro}<div class="dialog__acts">${botones}</div></div></div>`;
  const DIALOGOS = {
    agregar: () => ventana('Agregar otro producto', `<div class="cual" role="group" aria-label="Cómo se cobra">${[[true, 'En este cobro', 'Una sola boleta'], [false, 'En otra venta', 'Otra boleta, después']].map(([k, t, b]) => `<button type="button" data-modo="${k}" aria-pressed="${E.modo === k}"><span>${t}<small>${b}</small></span></button>`).join('')}</div>
      <ul class="mases" data-campo="extra" aria-describedby="falta-extra">${['magsafe', 'mica', 'cable', 'x33', 'nano'].map((id) => { const p = prod(id), on = E.marca.includes(id), q = p.v[0].st[0]; return `<li><button type="button" data-mas="${id}" aria-pressed="${on}"><i class="marca">${on ? linea(ICONOS.listo) : ''}</i>${ico(p.cat)}<span>${p.n}<small>${q === 1 ? 'Queda 1' : `Quedan ${q}`}</small></span><b>${S(p.v[0].pub)}</b></button></li>`; }).join('')}</ul>${aviso('extra')}`, boton('Cancelar', 'cerrar-dlg') + boton(conIco('escanear', 'Escanear'), 'lee-mas') + boton('Agregar', 'agregado', 'btn--ver sigue'), ' dialog--mas'),
    pin: () => { const x = X(), f = firma(); return ventana(`${nombre(f.n)}, pon tu PIN`, `<p>${aFavor(x) ? `Para cancelar la separación de ${suyo(x)} y dejarle ${S(x.ade)} a favor. Así lo aceptó al separar.` : `Para ${x.no && x.no !== 'cancelado' ? '' : 'cancelar la separación y '}devolver ${S(x.ade)} a ${suyo(x)} ${A_DONDE[x.medio]}. ${x.no === 'cancelado' ? 'Se devuelve todo porque la tienda no pudo entregarlo.' : 'Así lo aceptó al separar.'}`}</p><div class="dosc"><div class="solo">${fotocheck(f.n, `Hasta ${S(limDe(f) * 100)}`, 'foto--xl')}${puntos(E.pin.length, E.fallos && !E.pin)}${pideMal()}</div>${teclado()}</div>`, boton('Volver', 'cerrar-dlg') + boton(conIco('escanear', 'Escanear fotocheck'), 'firmado'), ' dialog--ancha'); },
  };

  function pintar(enfocar) {
    pantalla.innerHTML = `${cabecera()}<div class="cuerpo"${E.dlg ? ' inert' : ''}><main class="esc2">${E.paso === 'lista' ? `<div class="arriba"><h1>Separaciones</h1><div class="busca">${linea(ICONOS.buscar)}<label><span class="sr">DNI, nombre, celular o código</span><input type="text" id="q" value="${esc(E.q)}" placeholder="DNI, nombre, celular o código" autocomplete="off"></label></div>${boton(conIco('escanear', 'Escanear caja'), 'escanea', 'btn--ver')}${boton('Volver a vender', 'vender')}</div><div id="lis" class="pista" style="flex:1" aria-live="polite">${lista2()}</div>` : `<div class="mia">${hoja()}<div class="mueve">${DONDE[E.paso]()}</div></div>`}</main></div>${E.dlg ? DIALOGOS[E.dlg]() : ''}`;
    if (E.marcas) faltan().forEach(([id, t]) => senalar(id, t));
    const x = enfocar === true ? $(E.dlg ? '.dialog h2' : 'h1', pantalla) : enfocar && $(enfocar);
    if (x) { if (enfocar === true) x.tabIndex = -1; x.focus({ focusVisible: false }); }
  }
  // Lo que falta en lo que está abierto (RNF-29)
  const faltan = () => E.dlg === 'agregar' ? [['extra', E.marca.length ? '' : 'Elige un producto o escanéalo.']]
    : E.paso !== 'cobrar' || E.parte !== true ? [] : [['monto', !Number(E.teclas) ? 'Escribe cuánto paga.' : E.medio !== 'efe' && Number(E.teclas) * 100 > falta() ? `Solo falta pagar ${S(falta())}.` : '']];
  const completo = () => { E.marcas = true; const xs = faltan(); xs.forEach(([id, t]) => senalar(id, t)); const mal = xs.find(([, t]) => t); if (mal) { const c = $(`[data-campo="${mal[0]}"]`); ($('button', c) || c).focus(); } return !mal; };
  const irA = (paso, mas = {}) => { Object.assign(E, { paso, dlg: '', marcas: false, pin: '', fallos: 0, mal: false }, mas); pintar(true); };
  const abre = (dlg) => irA(E.paso, { dlg });
  const deCero = () => ({ pagos: [], medio: 'efe', parte: false, teclas: '', extra: [], junto: true, marca: [], modo: true, aqui: false, pedido: false, dni: false, fin: '', via: '', enviada: false });     // listas nuevas en cada cliente
  const ver = (i, paso = 'equipo') => { E.sel = i; irA(paso, { ...deCero(), quien: quienAtendio() }); };
  const paga = (m, dio) => { E.pagos.push([m, Math.min(dio, falta()), dio]); irA(falta() ? 'cobrar' : 'vendedor', { teclas: '', parte: false, medio: 'efe' }); };
  const ACC = {
    vender: () => { location.href = 'pos-venta.html'; }, revisar: () => { location.href = '../web/web-leads.html?vista=adelantos'; }, imprimir: () => {},
    escanea: () => { ver(0, 'cobrar'); E.dni = true; pintar('h1'); }, 'a-lista': () => irA('lista', { ...deCero(), sel: -1, q: '' }), lee: () => irA('cobrar'), 'sin-pagos': () => irA('cobrar', { pagos: [] }),
    parte: () => irA('cobrar', { parte: true, teclas: '' }), 'sin-parte': () => irA('cobrar', { parte: false, teclas: '' }),
    recibir: () => { if (!completo()) return; if (E.medio === 'efe') paga('efe', Number(E.teclas) * 100); else irA('cobrar', { parte: false }); },
    entro: () => paga(E.medio, Number(E.teclas) * 100 || falta()),
    agregar: () => irA(E.paso, { dlg: 'agregar', marca: [...E.extra], modo: E.junto }), 'lee-mas': () => { if (!E.marca.includes('magsafe')) E.marca.push('magsafe'); pintar('[data-mas="magsafe"]'); },
    agregado: () => { if (completo()) irA(E.paso, { extra: [...E.marca], junto: E.modo }); },
    enviar: () => { E.enviada = true; pintar('.sigue'); },
    'de-aqui': () => irA('equipo', { aqui: true, enviada: false }), trasladar: () => irA('equipo', { pedido: true, enviada: false }),
    devuelve: () => abre('pin'), firmado: () => irA(aFavor(X()) ? 'listo' : 'devolver', { fin: aFavor(X()) ? 'cancelada' : '', extra: [] }), transferir: () => irA('devolver', { via: 'tra' }), devuelto: () => irA('listo', { fin: 'cancelada' }),
    'cerrar-dlg': () => abre(''),
  };
  function tecla(t) {
    if (E.paso === 'cobrar' && E.parte === true && !E.dlg) { E.teclas = t === 'b' ? E.teclas.slice(0, -1) : (E.teclas + t).replace(/^0+/, '').slice(0, 5); pintar(`[data-tecla="${t}"]`); return; }
    if (E.dlg !== 'pin' && (E.dlg || E.paso !== 'vendedor')) return;
    E.pin = t === 'b' ? E.pin.slice(0, -1) : E.pin + t;
    if (E.pin.length === 6) {
      if (E.pin === '000000') { E.pin = ''; E.fallos = Math.min(4, E.fallos + 1); } else { if (E.dlg) ACC.firmado(); else irA('listo'); return; }
    }
    pintar(`${E.dlg ? '.dialog ' : ''}[data-tecla="${t}"]`);
  }
  pantalla.addEventListener('click', (ev) => {
    const b = ev.target.closest('button, [data-sep]');
    if (!b) return;
    const filaDe = b.closest('[data-sep]');
    if (filaDe) { ver(Number(filaDe.dataset.sep)); return; }
    const d = b.dataset;
    if (d.acc) ACC[d.acc]();
    else if (d.tecla) tecla(d.tecla);
    else if (d.tab) { E.tab = d.tab; pintar(`[data-tab="${d.tab}"]`); }
    else if (d.medio) { Object.assign(E, { medio: d.medio, teclas: '', parte: false, marcas: false }); pintar(`[data-medio="${d.medio}"]`); }
    else if (d.modo) { E.modo = d.modo === 'true'; pintar(`[data-modo="${d.modo}"]`); }
    else if (d.mas) { E.marca = E.marca.includes(d.mas) ? E.marca.filter((x) => x !== d.mas) : [...E.marca, d.mas]; pintar(`[data-mas="${d.mas}"]`); }
    else if (d.saca) { E.extra = E.extra.filter((x) => x !== d.saca); pintar('h1'); }
    else if (d.da) paga('efe', Number(d.da));
    else if (d.quien) { Object.assign(E, { quien: d.quien, pin: '', fallos: 0 }); pintar(`[data-quien="${d.quien}"]`); }
  });
  pantalla.addEventListener('input', (ev) => { if (ev.target.id === 'q') { E.q = ev.target.value; $('#lis').innerHTML = lista2(); } });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && E.dlg) ACC['cerrar-dlg']();
    else if (ev.target.id === 'q') return;
    else if (/^\d$/.test(ev.key)) tecla(ev.key);
    else if (ev.key === 'Backspace') tecla('b');
  });
  pintar();
  if (cfg.tocar) $(E.dlg ? '.dialog .sigue' : '.sigue').click();
}
