// Cobro de una separación (CU-23). Montos en céntimos. Hoy = lunes 08/03/2027, 10:20, caja 2 de Centro. Usa admin.js, catalogo-datos.js, base.js, taller.js y pos-dibujos.js.
{
  const EL_DIA = '2027-03-08';
  const prod = (id) => PRODUCTOS.find((p) => p.id === id);
  // f = día en que separó; hasta = último día para recoger; medio = por dónde entró el adelanto; favor = lo que aceptó: si no la recoge, el adelanto le queda a favor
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
    sep(121, 'Nadia Flores', '48215570', '932 478 651', 'ip15', '356938 07 425044 1', '2027-03-08', '2027-03-11', 'qr', 'Andrea Quispe', { v: 2, no: 'confirmar' }),
    sep(101, 'Gloria Paz', '40233719', '922 615 840', 'go4', 'GG0817-CK0044198', '2027-03-03', '2027-03-06', 'qr', 'Lucía Vargas', { no: 'entregada' }),
  ];
  const ROSA = { sel: 0 }, COBRA = { sel: 0, paso: 'pagar' }, JUSTO = [['efe', 287920, 287920]], NO = { paso: 'listo', fin: 'cancelada' };
  const VISTAS = {
    'estante': { titulo: 'Separaciones por recoger' },
    'buscar': { q: '7284', titulo: 'Buscar por DNI' },
    'buscar-nada': { q: '45871236', titulo: 'No tiene separación' },
    'vacio': { vacio: true, titulo: 'Nada por recoger' },
    'equipo': { ...ROSA, titulo: 'Escanear el equipo guardado' },
    'equipo-otro': { ...ROSA, mal: true, titulo: 'Es otro equipo' },
    'vence-hoy': { sel: 1, titulo: 'Vence hoy' },
    'pagar': { ...COBRA, titulo: 'Cobrar lo que falta' },
    'efectivo': { ...COBRA, paso: 'efectivo', titulo: 'Efectivo' },
    'efectivo-otro': { ...COBRA, paso: 'monto', medio: 'efe', teclas: '3000', titulo: 'Efectivo, otro monto' },
    'tarjeta': { ...COBRA, paso: 'fuera', medio: 'tar', titulo: 'Tarjeta' },
    'yape': { ...COBRA, paso: 'fuera', medio: 'qr', titulo: 'Yape o Plin' },
    'transferencia': { ...COBRA, paso: 'fuera', medio: 'tra', titulo: 'Transferencia' },
    'una-parte': { ...COBRA, paso: 'monto', medio: 'qr', teclas: '500', titulo: 'Paga solo una parte' },
    'una-parte-falta': { ...COBRA, paso: 'monto', medio: 'qr', tocar: true, titulo: 'Falta el monto' },
    'dos-medios': { ...COBRA, pagos: [['qr', 50000, 50000]], titulo: 'Dos formas de pago' },
    'vendedor': { sel: 0, paso: 'vendedor', pagos: JUSTO, titulo: 'PIN de quien atendió' },
    'vendedor-mal': { sel: 0, paso: 'vendedor', pagos: JUSTO, fallos: 1, titulo: 'PIN incorrecto' },
    'listo': { sel: 0, paso: 'listo', pagos: [['efe', 287920, 300000]], titulo: 'Entregar, con vuelto' },
    'listo-tarjeta': { sel: 0, paso: 'listo', pagos: [['tar', 287920, 287920]], titulo: 'Entregar, sin vuelto' },
    'listo-factura': { sel: 3, paso: 'listo', pagos: [['tra', 43920, 43920]], titulo: 'Entregar con factura' },
    'ya-no': { ...ROSA, dlg: 'ya-no', titulo: 'Ya no la quiere' },
    'ya-no-favor': { sel: 2, dlg: 'ya-no', titulo: 'El adelanto le queda a favor' },
    'firma': { ...ROSA, dlg: 'pin', titulo: 'Firma para devolver' },
    'devolver': { ...ROSA, paso: 'devolver', titulo: 'Devolver el adelanto' },
    'cancelada': { ...ROSA, ...NO, titulo: 'Separación cancelada' },
    'cancelada-favor': { sel: 2, ...NO, titulo: 'Cancelada, con saldo a favor' },
    'vencida': { sel: 6, titulo: 'Se venció' },
    'otra-tienda': { sel: 7, titulo: 'Se recoge en otra tienda' },
    'por-confirmar': { sel: 8, titulo: 'Falta confirmar el adelanto' },
    'ya-entregada': { sel: 9, titulo: 'Ya se entregó' },
    'sin-internet': { ...ROSA, sinRed: true, titulo: 'Sin internet' },
    'sin-internet-pagar': { ...COBRA, sinRed: true, titulo: 'Cobrar sin internet' },
    'sin-internet-listo': { sel: 0, paso: 'listo', pagos: JUSTO, sinRed: true, titulo: 'Entregar sin internet' },
  };
  const cfg = abrirVista(VISTAS, 'estante'), pantalla = $('.screen');
  const nombre = (n) => n.split(' ')[0], nbsp = (t) => t.replace(/ /g, '\u00a0'), S = (c) => nbsp(soles(c));
  // pagos = [medio, lo que cubre, lo que entregó]
  const E = { paso: '', q: '', sel: -1, mal: false, medio: '', teclas: '', pagos: [], quien: '', dlg: '', pin: '', fallos: 0, fin: '', marcas: false, enviada: false, via: '', ...cfg };
  E.pagos = [...E.pagos];
  const X = () => SEPS[E.sel];
  if (!E.paso) E.paso = E.sel >= 0 ? 'equipo' : 'estante';

  // ---------- Cuentas ----------
  const saldo = () => X().pre - X().ade, falta = () => saldo() - E.pagos.reduce((s, [, c]) => s + c, 0);
  const vuelto = () => E.pagos.reduce((s, [, c, dio]) => s + dio - c, 0);
  const corta = (iso) => `${iso.slice(8)}/${iso.slice(5, 7)}`, quedan = (x) => dia(x.hasta) - dia(EL_DIA);
  const hasta = (x) => ['Vence hoy', 'Hasta mañana'][quedan(x)] || `Hasta el ${corta(x.hasta)}`;
  const esEmpresa = (x) => x.doc.length === 11, papel = (x) => esEmpresa(x) ? 'Factura' : 'Boleta', suyo = (x) => esEmpresa(x) ? x.cli : nombre(x.cli);
  const queSerie = (p) => p.serie === 'serie' ? 'serie' : 'IMEI', serieDe = (x) => `${x.p.serie === 'serie' ? 'Serie' : 'IMEI'} ${nbsp(x.serie)}`;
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
  const sigue = (t, acc) => boton(t, acc, 'btn--pri sigue'), acts = (izq, der = '') => `<div class="acts">${izq}${der}</div>`;
  const teclado = () => `<div class="tecl" role="group" aria-label="Teclado">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-tecla="${n}">${n}</button>`).join('')}<span></span><button type="button" data-tecla="0">0</button><button type="button" data-tecla="b" aria-label="Borrar">${linea(ICONOS.borrar)}</button></div>`;
  const puntos = (n, mal) => `<div class="ptos${mal ? ' ptos--mal' : ''}" role="img" aria-label="${plural(n, 'número escrito', 'números escritos')}">${Array.from({ length: 6 }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</div>`;
  const pideMal = () => `<p class="pide" role="alert">${E.fallos && !E.pin ? `PIN incorrecto. ${E.fallos === 4 ? 'Queda 1 intento' : `Quedan ${5 - E.fallos} intentos`}.` : ''}</p>`;
  const cabecera = () => E.sinRed ? '<header class="cab cab--no" role="status"><p><b>Sin internet</b>Caja 2, Lucía Vargas</p></header>' : '<header class="cab"><p><b>Caja 2, Centro</b>Lucía Vargas</p><span class="red" role="status"><i></i>En línea</span></header>';
  const medioDe = (m) => `<span class="medio medio--s" style="--c:var(--${MEDIOS[m][1]})">${dibujoMedio(m)}</span>`;
  const viaDe = (x) => E.via || x.medio;
  const A_DONDE = { qr: 'por Yape o Plin', tra: 'por transferencia' };

  // ---------- El estante ----------
  const NO_VA = { vencida: 'Se venció', tienda: 'En Miraflores', confirmar: 'Sin confirmar', entregada: 'Entregada' };
  const caja = (x) => `<button class="guardado ${x.no ? 'guardado--no' : `ico--${raizDe(x.p.cat)}`}" type="button" data-sep="${SEPS.indexOf(x)}"><span class="guardado__a">${dibujo(x.p.cat)}<span class="plazo${!x.no && !quedan(x) ? ' plazo--hoy' : ''}">${x.no ? NO_VA[x.no] : hasta(x)}</span></span><span class="nombre"><b>${x.cli}</b><small>${nombreV(x.p, x.var)}</small>${x.no ? '' : `<em>Falta pagar<strong>${S(x.pre - x.ade)}</strong></em>`}</span></button>`;
  const halladas = () => { const q = limpio(E.q); return q ? SEPS.filter((x) => limpio(`${x.cod} ${x.doc} ${x.cli} ${x.tel}`).includes(q)) : E.vacio ? [] : SEPS.filter((x) => !x.no).sort((a, b) => a.hasta.localeCompare(b.hasta)); };
  const estante = () => { const xs = halladas(); return xs.length ? `<div class="estante">${xs.map(caja).join('')}</div>`
    : E.q ? `<div class="vacio"><span class="bola bola--suave">${linea(ICONOS.buscar)}</span><h2>No hay ninguna separación así</h2><p class="baja">Prueba con su DNI, su celular o el código que le llegó por el chat.</p></div>`
      : `<div class="vacio"><span class="bola bola--suave">${linea(ICONOS.listo)}</span><h2>Nada por recoger</h2><p class="baja">Aquí saldrá lo que los clientes separen con un adelanto.</p></div>`; };

  // ---------- La hoja, siempre a la izquierda ----------
  function hoja() {
    const x = X(), f = E.paso === 'listo', no = E.fin === 'cancelada', viva = !x.no && !f && E.paso !== 'devolver', pagado = !no && x.no !== 'confirmar' && (x.no === 'entregada' || (!x.no && !falta()));
    const titulo = !f ? ['Separación', x.cod] : no ? ['Nota de crédito', `${papel(x)[0]}C01-00000033`] : [papel(x), esEmpresa(x) ? 'F001-00002214' : 'B001-00013095'];
    const fila = (a, b, c = '') => `<div${c ? ` class="${c}"` : ''}><dt>${a}</dt><dd>${b}</dd></div>`;
    const resta = (c) => `${no || pagado ? '' : '−'}${cifra(c)}`;     // mientras falta pagar se va restando; al final se suma
    const abajo = f ? no ? [x.favor ? 'Le queda a favor' : 'Se le devolvió', x.ade] : ['Pagó en total', x.pre] : x.no === 'confirmar' ? ['Por confirmar', x.ade] : x.no === 'entregada' ? ['Pagó en total', x.pre] : !viva ? ['Dejó de adelanto', x.ade] : falta() ? ['Falta pagar', falta()] : ['Pagó en total', x.pre];
    return `<section class="hoy" aria-label="${titulo[0]}"><h2>${titulo[0]}<small>${titulo[1]}</small></h2><p class="deq">${x.cli}<br>${esEmpresa(x) ? 'RUC' : 'DNI'} ${x.doc}</p>
      <div class="lleva">${ico(x.p.cat, 'ico--l')}<span>${nombreV(x.p, x.var)}${f && !no ? `<small>${serieDe(x)}</small>` : ''}</span></div>
      <dl class="sumas">${no || pagado ? '' : fila('Precio separado', cifra(x.pre))}${fila(`Adelanto<small>${MEDIOS[x.medio][0]}, ${corta(x.f)}</small>`, resta(x.ade), 'ya')}${x.no === 'entregada' ? fila('Efectivo<small>05/03</small>', resta(x.pre - x.ade), 'ya') : no ? '' : E.pagos.map(([m, c]) => fila(MEDIOS[m][0], resta(c), 'ya')).join('')}</dl>
      ${viva && !pagado ? `<p class="vence${quedan(x) ? '' : ' vence--hoy'}">${quedan(x) ? `Recoge hasta el ${corta(x.hasta)}, 23:59` : 'Vence hoy a las 23:59'}</p>` : ''}<p class="pago1"><span>${abajo[0]}</span><b data-abajo>${S(abajo[1])}</b></p></section>`;
  }

  // ---------- Lo que no se puede cobrar ----------
  const cerrada = () => { const x = X();
    const [i, t, b, der] = {
      vencida: ['fecha', `Se venció el ${corta(x.hasta)}`, `El equipo volvió a la venta.${E.sinRed ? ' Su adelanto se devuelve cuando vuelva internet.' : ' Falta devolverle su adelanto.'}`, E.sinRed ? '' : sigue(`Devolver ${S(x.ade)}`, 'devuelve')],
      tienda: ['tienda', 'Su equipo está en Miraflores', `Lo recoge en esa tienda hasta el ${corta(x.hasta)}.`, ''],
      confirmar: ['hora', 'Falta confirmar su adelanto', 'Mandó la captura de su Yape a las 10:06.', sigue('Revisar su pago', 'revisar')],
      entregada: ['recibo', 'Ya se llevó su equipo', 'Lo recogió el 05/03, con la boleta B001-00013047.', ''],
    }[x.no];
    return `<div class="vacio"><span class="bola bola--suave">${linea(ICONOS[i])}</span><h1>${t}</h1><p class="baja">${b}</p></div>${acts(boton('Buscar otra', 'a-estante'), der)}`; };

  // ---------- Pantallas ----------
  const DONDE = {
    equipo: () => { const x = X(); return x.no ? cerrada() : `${E.mal ? `<h1 class="mal">Ese no es el equipo guardado</h1><p class="baja">El de ${suyo(x)} termina en <b>${limpio(x.serie).toUpperCase().slice(-4)}</b>.</p>` : `<h1>Escanea su ${queSerie(x.p)}</h1><p class="baja">Pídele su ${esEmpresa(x) ? 'RUC' : 'DNI'} y busca la caja con el nombre de ${suyo(x)}.</p>`}<button class="lee" type="button" data-acc="lee" aria-label="Simular el lector">${dibujoLector(x.p.cat, x.p.serie === 'serie' ? 'Serie' : 'IMEI')}</button>${acts(boton('Volver', 'a-estante') + (E.sinRed ? '' : boton('Ya no la quiere', 'ya-no')))}`; },
    pagar: () => { const ya = E.pagos.length;
      return `<h1>${ya ? `Faltan ${S(falta())}` : '¿Cómo paga lo que falta?'}</h1>${ya ? `<div class="abono" role="img" aria-label="Pagado ${soles(saldo() - falta())} de ${soles(saldo())}">${E.pagos.map(([m, c]) => `<i style="width:${c / saldo() * 100}%;background:var(--${MEDIOS[m][1]})">${c / saldo() > .3 ? MEDIOS[m][0] : ''}</i>`).join('')}</div>` : ''}<div class="medios">${Object.entries(MEDIOS).map(([k, [n, c]]) => `<button type="button" data-medio="${k}" style="background:var(--${c})">${dibujoMedio(k)}<span>${n}${E.sinRed && ['qr', 'tra'].includes(k) ? '<small>Se revisa después</small>' : ''}</span></button>`).join('')}</div>${ya && cobrado() ? '' : acts(ya ? boton('Empezar el pago otra vez', 'sin-pagos') : boton('Volver', 'a-equipo'))}`; },
    efectivo: () => { const t = falta(), xs = [...new Set([1000, 10000, 20000].map((k) => Math.ceil(t / k) * k))].filter((x) => x > t);
      return `<h1>¿Con cuánto paga?</h1><div class="billes">${[t, ...xs].map((x, i) => `<button type="button" data-da="${x}"><b>${i ? nbsp(`S/ ${monto(x / 100)}`) : 'Justo'}</b><span>${i ? `Vuelto ${S(x - t)}` : S(t)}</span></button>`).join('')}</div>${acts(boton('Volver', 'a-pagar') + boton('Otro monto', 'parte'))}`; },
    monto: () => { const c = Number(E.teclas) * 100, t = falta(), efe = E.medio === 'efe';
      return `<h1>${efe ? '¿Con cuánto paga?' : `¿Cuánto paga ${{ tar: 'con tarjeta', ...A_DONDE }[E.medio]}?`}</h1><div class="dosc"><div class="monto" data-campo="monto" tabindex="-1" aria-describedby="falta-monto"><b>${nbsp(`S/ ${monto(Number(E.teclas) || 0)}`)}</b><span role="status">${!c ? `Faltan ${S(t)}` : c < t ? `Faltarían ${S(t - c)}` : c === t || !efe ? '' : `Vuelto ${S(c - t)}`}</span>${aviso('monto')}</div>${teclado()}</div>${acts(boton('Volver', efe ? 'a-efectivo' : 'a-fuera'), sigue(efe ? 'Recibir' : 'Cobrar', 'recibir'))}`; },
    fuera: () => { const m = E.medio, c = Number(E.teclas) * 100 || falta(), todo = !Number(E.teclas);
      const dib = m === 'tar' ? dibujoTerminal(nbsp(soles(c))) : `${m === 'qr' ? dibujoQr() : '<dl class="cta"><dt>BCP, soles</dt><dd>000-0000000-0-00</dd><dt>Desde otro banco</dt><dd>002-000-000000000000-00</dd><dt>A nombre de</dt><dd>Tech Solutions</dd></dl>'}<strong>${S(c)}</strong>`;
      return `<h1>${{ tar: 'Que pase su tarjeta', qr: 'Que escanee este QR', tra: 'Que transfiera a esta cuenta' }[m]}</h1>${E.sinRed && m !== 'tar' ? '<p class="baja">Mira el pago en el celular del cliente.</p>' : ''}<div class="fuera">${dib}</div>${acts(boton('Volver', 'a-pagar') + (todo ? boton('Paga solo una parte', 'parte') : ''), sigue(m === 'tar' ? 'Ya pasó' : 'Ya pagó', 'entro'))}`; },
    vendedor: () => `<h1>${nombre(E.quien)}, pon tu PIN</h1><p class="baja">${E.quien === X().vend ? `Atendió a ${suyo(X())}. Si fue otra persona, tócala.` : `Atendió a ${suyo(X())} hoy.`}</p><div class="dosc"><div class="solo"><div class="quienes" role="radiogroup" aria-label="Quién atendió">${VENDEN.map((x) => `<button type="button" role="radio" aria-checked="${x.n === E.quien}" data-quien="${x.n}">${fotocheck(x.n)}</button>`).join('')}</div>${puntos(E.pin.length, E.fallos && !E.pin)}${pideMal()}</div>${teclado()}</div>${cobrado() ? '' : acts(boton('Volver al pago', 'sin-pagos'))}`,
    devolver: () => { const x = X(), m = viaDe(x); return `<h1>${m === 'qr' ? `Envía ${S(x.ade)} por Yape o Plin` : `Transfiere ${S(x.ade)} al cliente`}</h1><p class="baja">${m === 'qr' ? `Al número con el que pagó: <b>${nbsp(x.tel)}</b>.` : x.medio === m ? 'A la cuenta desde donde pagó.' : 'Pídele su número de cuenta.'}</p><div class="fuera"><span class="medio" style="--c:var(--${MEDIOS[m][1]})">${dibujoMedio(m)}</span></div>${acts(m === 'qr' ? boton('Usar transferencia', 'transferir') : '', sigue('Ya lo envié', 'devuelto'))}`; },
    listo: () => { const x = X(), v = vuelto();
      if (E.fin === 'cancelada') return `<div class="entregado">${x.no === 'vencida' ? medioDe(viaDe(x)) : `<span class="medio medio--s vuelta ico--${raizDe(x.p.cat)}">${dibujo(x.p.cat)}</span>`}<h1>${x.no === 'vencida' ? 'Adelanto devuelto' : 'Separación cancelada'}</h1><p class="baja">${x.no === 'vencida' ? `Le enviaste ${S(x.ade)} ${A_DONDE[viaDe(x)]}.` : `Quítale el nombre a la caja: el equipo vuelve a la venta.`}</p></div>${acts(boton('Imprimir', 'imprimir'), sigue('Terminar', 'a-estante'))}`;
      return `<div class="entregado">${v ? dibujoVuelto() : dibujoBolsa()}${v ? `<h1>Entrega el equipo y su vuelto</h1><p class="entrega"><b data-vuelto>${S(v)}</b></p>` : '<h1>Entrega el equipo</h1>'}<p class="baja">Tiene garantía hasta el <b>${garantia(x.p)}</b></p>${E.sinRed ? `<p class="baja">La ${papel(x).toLowerCase()} se enviará sola cuando vuelva internet.</p>` : E.enviada ? `<p class="baja" role="status">${papel(x)} enviada al ${nbsp(x.tel)}</p>` : ''}</div>${acts((E.sinRed || E.enviada ? '' : boton(`Enviar ${papel(x).toLowerCase()} por WhatsApp`, 'enviar')) + boton('Imprimir', 'imprimir'), sigue('Terminar', 'a-estante'))}`; },
  };

  // ---------- Ventanas ----------
  const ventana = (t, dentro, botones, clase = '') => `<div class="scrim"><div class="dialog${clase}" role="dialog" aria-modal="true" aria-labelledby="t-dlg"><h2 id="t-dlg" tabindex="-1">${t}</h2>${dentro}<div class="dialog__acts">${botones}</div></div></div>`;
  const DIALOGOS = {
    'ya-no': () => { const x = X();
      return ventana('¿Ya no la quiere?', x.favor ? `<p>Su adelanto le queda a favor para otra compra. Así lo aceptó al separar.</p><p class="favor">Le queda a favor<b>${S(x.ade)}</b></p>` : `<p>Se le devuelve todo su adelanto. Así lo aceptó al separar.</p><div class="vuelve"><p style="--c:var(--${MEDIOS[x.medio][1]})">${dibujoMedio(x.medio)}<span>${x.medio === 'qr' ? 'Por Yape o Plin' : 'Por transferencia'}<b>${S(x.ade)}</b></span></p></div>`, boton('Volver', 'cerrar-dlg') + boton('Cancelar la separación', 'devuelve', 'btn--pri sigue')); },
    pin: () => { const x = X(), f = firma(); return ventana(`${nombre(f.n)}, pon tu PIN`, `<p>${x.favor ? `Para cancelar la separación de ${suyo(x)} y dejarle ${S(x.ade)} a favor.` : `Para devolver ${S(x.ade)} a ${suyo(x)} ${A_DONDE[x.medio]}.`}</p><div class="dosc"><div class="solo">${fotocheck(f.n, `Hasta ${S(limDe(f) * 100)}`, 'foto--xl')}${puntos(E.pin.length, E.fallos && !E.pin)}${pideMal()}</div>${teclado()}</div>`, boton('Cancelar', 'cerrar-dlg') + boton(`${linea(ICONOS.escanear)}Escanear fotocheck`, 'firmado'), ' dialog--ancha'); },
  };

  function pintar(enfocar) {
    pantalla.innerHTML = `${cabecera()}<div class="cuerpo"${E.dlg ? ' inert' : ''}><main class="esc2">${E.paso === 'estante' ? `<div class="arriba"><h1>¿Quién recoge?</h1><div class="busca">${linea(ICONOS.buscar)}<label><span class="sr">DNI, nombre, celular o código</span><input type="text" id="q" value="${esc(E.q)}" placeholder="DNI, nombre, celular o código" autocomplete="off"></label></div>${boton('Volver a vender', 'vender')}</div><div id="est" class="pista" style="flex:1" aria-live="polite">${estante()}</div>` : `<div class="mia">${hoja()}<div class="mueve">${DONDE[E.paso]()}</div></div>`}</main></div>${E.dlg ? DIALOGOS[E.dlg]() : ''}`;
    if (E.marcas) faltan().forEach(([id, t]) => senalar(id, t));
    const x = enfocar === true ? $(E.dlg ? '.dialog h2' : 'h1', pantalla) : enfocar && $(enfocar);
    if (x) { if (enfocar === true) x.tabIndex = -1; x.focus({ focusVisible: false }); }
  }
  // Lo que falta en lo que está abierto (RNF-29)
  const faltan = () => E.paso !== 'monto' ? [] : [['monto', !Number(E.teclas) ? 'Escribe cuánto paga.' : E.medio !== 'efe' && Number(E.teclas) * 100 > falta() ? `Solo falta pagar ${S(falta())}.` : '']];
  const completo = () => { E.marcas = true; const xs = faltan(); xs.forEach(([id, t]) => senalar(id, t)); const mal = xs.find(([, t]) => t); if (mal) $(`[data-campo="${mal[0]}"]`).focus(); return !mal; };
  const irA = (paso, mas = {}) => { Object.assign(E, { paso, dlg: '', marcas: false, pin: '', fallos: 0, mal: false }, mas); pintar(true); };
  const abre = (dlg) => irA(E.paso, { dlg });
  const ver = (i) => { E.sel = i; irA('equipo', { pagos: [], medio: '', teclas: '', fin: '', via: '', enviada: false, quien: quienAtendio() }); };
  const paga = (m, dio) => { E.pagos.push([m, Math.min(dio, falta()), dio]); irA(falta() ? 'pagar' : 'vendedor', { teclas: '', medio: '' }); };
  const ACC = {
    vender: () => { location.href = 'pos-venta.html'; }, revisar: () => { location.href = '../web/web-leads.html?vista=adelantos'; }, imprimir: () => {},
    'a-estante': () => irA('estante', { sel: -1, q: '', fin: '', pagos: [] }), 'a-equipo': () => irA('equipo'), 'a-pagar': () => irA('pagar', { teclas: '' }), 'a-efectivo': () => irA('efectivo', { teclas: '' }), 'a-fuera': () => irA('fuera', { teclas: '' }),
    lee: () => irA('pagar', { pagos: [] }), 'sin-pagos': () => irA('pagar', { pagos: [] }), parte: () => irA('monto', { teclas: '', medio: E.paso === 'efectivo' ? 'efe' : E.medio }),
    recibir: () => { if (!completo()) return; if (E.medio === 'efe') paga('efe', Number(E.teclas) * 100); else irA('fuera'); },
    entro: () => paga(E.medio, Number(E.teclas) * 100 || falta()),
    enviar: () => { E.enviada = true; pintar('.sigue'); },
    'ya-no': () => abre('ya-no'), devuelve: () => abre('pin'), firmado: () => irA(X().favor ? 'listo' : 'devolver', { fin: X().favor ? 'cancelada' : '' }), transferir: () => irA('devolver', { via: 'tra' }), devuelto: () => irA('listo', { fin: 'cancelada' }),
    'cerrar-dlg': () => abre(''),
  };
  function tecla(t) {
    if (E.paso === 'monto' && !E.dlg) { E.teclas = t === 'b' ? E.teclas.slice(0, -1) : (E.teclas + t).replace(/^0+/, '').slice(0, 5); pintar(`[data-tecla="${t}"]`); return; }
    if (E.dlg !== 'pin' && (E.dlg || E.paso !== 'vendedor')) return;
    E.pin = t === 'b' ? E.pin.slice(0, -1) : E.pin + t;
    if (E.pin.length === 6) {
      if (E.pin === '000000') { E.pin = ''; E.fallos = Math.min(4, E.fallos + 1); } else { if (E.dlg) ACC.firmado(); else irA('listo'); return; }
    }
    pintar(`${E.dlg ? '.dialog ' : ''}[data-tecla="${t}"]`);
  }
  pantalla.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.acc) ACC[d.acc]();
    else if (d.tecla) tecla(d.tecla);
    else if (d.sep) ver(Number(d.sep));
    else if (d.medio) irA(d.medio === 'efe' ? 'efectivo' : 'fuera', { medio: d.medio, teclas: '' });
    else if (d.da) paga('efe', Number(d.da));
    else if (d.quien) { Object.assign(E, { quien: d.quien, pin: '', fallos: 0 }); pintar(`[data-quien="${d.quien}"]`); }
  });
  pantalla.addEventListener('input', (ev) => { if (ev.target.id === 'q') { E.q = ev.target.value; $('#est').innerHTML = estante(); } });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && E.dlg) ACC['cerrar-dlg']();
    else if (ev.target.id === 'q') return;
    else if (/^\d$/.test(ev.key)) tecla(ev.key);
    else if (ev.key === 'Backspace') tecla('b');
  });
  pintar();
  if (cfg.tocar) $('.sigue').click();
}
