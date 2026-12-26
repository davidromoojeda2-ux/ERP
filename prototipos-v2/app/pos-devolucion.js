// Devoluciones, cambios y anulaciones (RF-POS-09 y 10). Montos en céntimos. Hoy = lunes 08/03/2027, caja 2 de Centro. Usa admin.js, catalogo-datos.js, base.js, taller.js y pos-dibujos.js.
{
  const EL_DIA = '2027-03-08', PLAZO = 7, EN_CAJA = 41200;    // plazo de RF-POS-09; efectivo que hay ahora en la caja
  const prod = (id) => PRODUCTOS.find((p) => p.id === id);
  const L = (id, q = 1, serie = '', dev = '') => ({ p: prod(id), v: prod(id).v[0], q, serie, dev, pre: prod(id).v[0].pub });
  const VENTAS = [
    { n: 'B001-00013094', f: EL_DIA, h: '10:05', cli: 'María Huamán Rojas', doc: '45871236', q: 'Diego Ramos', lin: [L('ip15', 1, '356938 07 423441 1'), L('magsafe')], pagos: [['tar', 368800]] },
    { n: 'B001-00013093', f: EL_DIA, h: '09:52', q: 'Andrea Quispe', lin: [L('nano')], pagos: [['efe', 9900]] },
    { n: 'B001-00013092', f: EL_DIA, h: '09:41', q: 'Diego Ramos', lin: [L('lg24', 1, '403NTLE2K817')], pagos: [['efe', 54900]] },
    { n: 'B001-00013091', f: EL_DIA, h: '09:30', q: 'Diego Ramos', lin: [L('x33')], pagos: [['efe', 6900]], anulada: '09:34' },
    { n: 'B001-00013061', f: '2027-03-06', h: '17:40', cli: 'Elsa Quiroz Medina', doc: '40718825', tel: '976 204 118', q: 'Andrea Quispe', lin: [L('go4', 1, 'GG0817-CK0044213'), L('cable', 2)], pagos: [['qr', 16700], ['efe', 10000]] },
    { n: 'F001-00002209', f: '2027-03-04', h: '12:15', cli: 'Estudio Andes S.A.C.', doc: '20999000127', q: 'Diego Ramos', lin: [L('lg24', 1, '403NTLE2K655'), L('lg24', 1, '403NTLE2K698', '2027-03-05')], pagos: [['tra', 109800]] },
    { n: 'B001-00013018', f: '2027-03-03', h: '18:20', cli: 'Renzo Aliaga Soto', doc: '46630917', q: 'Kevin Torres', lin: [L('mba', 1, 'C02XK3ANQ6L4')], pagos: [['tar', 529900]] },
    { n: 'B001-00012480', f: '2027-02-15', h: '16:02', cli: 'Elsa Quiroz Medina', doc: '40718825', q: 'Diego Ramos', lin: [L('a55', 1, '352099 11 640127 5')], pagos: [['tar', 179900]] },
    { n: 'B002-00008317', f: '2027-03-05', h: '11:10', cli: 'Iris Palomino Vega', doc: '72055146', q: 'Ana Torres', tienda: 'Miraflores', lin: [L('k380')], pagos: [['efe', 15900]] },
  ];
  const PHONE = { venta: 0, sel: { 0: 1 } }, PARL = { venta: 4, sel: { 0: 1 } }, CARG = { venta: 1, sel: { 0: 1 } };
  const OK = { por: 'Cambió de idea', est: { 0: 'Cerrado' }, da: 'dinero' }, CAMBIO_YA = { ...PARL, por: 'Vino fallado', est: { 0: 'Abierto' }, da: 'cambio', paso: 'cambiar' };
  const VISTAS = {
    'buscar': { titulo: 'Buscar la venta' },
    'buscar-dni': { q: '40718825', titulo: 'Buscar por DNI' },
    'buscar-nada': { q: '13500', titulo: 'No hay esa venta' },
    'venta': { venta: 0, titulo: 'La venta' },
    'imei': { venta: 0, pide: 0, titulo: 'Escanear el IMEI' },
    'imei-otro': { venta: 0, pide: 0, mal: true, titulo: 'Es otro equipo' },
    'elegido': { ...PHONE, titulo: 'Un producto vuelve' },
    'falta': { ...PHONE, tocar: true, titulo: 'Faltan respuestas' },
    'dinero': { ...PHONE, ...OK, titulo: 'Devolver el dinero' },
    'cantidad': { venta: 4, sel: { 1: 1 }, por: 'No es compatible', est: { 1: 'Abierto' }, da: 'dinero', titulo: 'Devuelve uno de dos' },
    'dos-productos': { venta: 4, sel: { 0: 1, 1: 2 }, por: 'Cambió de idea', est: { 0: 'Dañado', 1: 'Cerrado' }, da: 'dinero', titulo: 'Devuelve dos productos' },
    'sin-efectivo': { venta: 2, sel: { 0: 1 }, ...OK, titulo: 'No alcanza el efectivo' },
    'por-transferencia': { venta: 2, sel: { 0: 1 }, ...OK, en: { efe: 'tra' }, titulo: 'Por transferencia' },
    'firma': { ...CARG, ...OK, dlg: 'pin', titulo: 'Firma de la devolución' },
    'firma-mal': { ...CARG, ...OK, dlg: 'pin', fallos: 1, titulo: 'PIN incorrecto' },
    'firma-gerente': { venta: 6, sel: { 0: 1 }, ...OK, dlg: 'pin', titulo: 'Firma el gerente' },
    'tarjeta': { ...PHONE, ...OK, paso: 'fuera', titulo: 'Devolver a la tarjeta' },
    'tarjeta-no-paso': { ...PHONE, ...OK, paso: 'fuera', dlg: 'nopaso', titulo: 'La tarjeta no pasó' },
    'yape': { ...PARL, ...OK, paso: 'fuera', titulo: 'Devolver por Yape o Plin' },
    'listo': { ...CARG, ...OK, paso: 'listo', titulo: 'Devolución lista' },
    'listo-tarjeta': { ...PHONE, ...OK, est: { 0: 'Abierto' }, paso: 'listo', titulo: 'Lista, con tarjeta' },
    'cambiar': { ...CAMBIO_YA, titulo: 'Cambiar por otro' },
    'cambiar-buscar': { ...CAMBIO_YA, dlg: 'buscar', titulo: 'Buscar el otro producto' },
    'cambiar-igual': { ...CAMBIO_YA, lleva: 'go4', titulo: 'Cambio por uno igual' },
    'cambiar-paga': { ...CAMBIO_YA, lleva: 'lg24', paga: 'Efectivo', titulo: 'El cliente paga más' },
    'cambiar-falta': { ...CAMBIO_YA, lleva: 'lg24', tocar: true, titulo: 'Falta cómo paga' },
    'cambiar-devuelve': { ...CAMBIO_YA, lleva: 'nano', titulo: 'Le devuelves una parte' },
    'cambiar-vendedor': { ...CAMBIO_YA, lleva: 'lg24', paga: 'Efectivo', dlg: 'vendedor', titulo: 'PIN de quien atendió' },
    'cambiar-listo': { ...CAMBIO_YA, lleva: 'lg24', paga: 'Efectivo', paso: 'listo', titulo: 'Cambio listo' },
    'anular': { venta: 0, dlg: 'anular', anula: true, por: 'Cobré mal', titulo: 'Anular la venta' },
    'anular-falta': { venta: 0, dlg: 'anular', anula: true, tocar: true, titulo: 'Anular sin motivo' },
    'anular-sin-efectivo': { venta: 2, dlg: 'anular', anula: true, por: 'Salió dos veces', titulo: 'Anular sin efectivo' },
    'anular-listo': { venta: 1, por: 'Cobré mal', anula: true, paso: 'listo', titulo: 'Venta anulada' },
    'ya-devuelto': { venta: 5, titulo: 'Una parte ya se devolvió' },
    'fuera-de-plazo': { venta: 7, titulo: 'Pasaron más de 7 días' },
    'otra-tienda': { venta: 8, titulo: 'Venta de otra tienda' },
    'ya-anulada': { venta: 3, titulo: 'Venta ya anulada' },
    'sin-internet': { sinRed: true, titulo: 'Sin internet' },
  };
  const cfg = abrirVista(VISTAS, 'buscar'), pantalla = $('.screen');
  const nombre = (n) => n.split(' ')[0], nbsp = (t) => t.replace(/ /g, '\u00a0'), S = (c) => nbsp(soles(c));
  const E = { paso: '', q: '', venta: -1, sel: {}, est: {}, por: '', da: '', pide: -1, mal: false, en: {}, lleva: null, pideNuevo: '', paga: '', quien: '', anula: false, dlg: '', pin: '', fallos: 0, llena: {}, tarea: 0 };
  Object.assign(E, cfg, { sel: { ...cfg.sel }, est: { ...cfg.est }, en: { ...cfg.en }, lleva: cfg.lleva ? prod(cfg.lleva) : null });
  const V = () => VENTAS[E.venta];
  if (!E.paso) E.paso = E.venta >= 0 ? 'venta' : 'buscar';

  // ---------- Cuentas ----------
  const dias = (v) => dia(EL_DIA) - dia(v.f), hoy = (v) => v.f === EL_DIA;
  const cuando = (v) => hoy(v) ? `Hoy, ${v.h}` : `${fechaLarga(v.f)}, ${v.h}`;
  const totalDe = (v) => v.lin.reduce((s, l) => s + l.pre * l.q, 0);
  const elegidas = () => E.anula ? V().lin.map((l, i) => [l, i, l.q]) : Object.keys(E.sel).filter((i) => E.sel[i]).map((i) => [V().lin[i], Number(i), E.sel[i]]);
  const devuelto = () => elegidas().reduce((s, [l, , q]) => s + l.pre * q, 0);
  const saldo = () => E.lleva ? E.lleva.v[0].pub - devuelto() : 0;                       // más de cero: el cliente paga
  const aDevolver = () => E.da === 'cambio' && !E.anula ? Math.max(0, -saldo()) : devuelto();
  // El dinero vuelve por donde entró: primero tarjeta, billetera o transferencia y lo que falte en efectivo
  const reparte = (c) => { let q = c; const xs = [...V().pagos].sort((a, b) => (a[0] === 'efe') - (b[0] === 'efe')).map(([m, x]) => { const t = Math.min(q, x); q -= t; return [E.en[m] || m, t]; });
    return xs.filter(([, t]) => t); };
  const efectivo = () => reparte(aDevolver()).reduce((s, [m, t]) => s + (m === 'efe' ? t : 0), 0);
  const noAlcanza = () => efectivo() > EN_CAJA;
  const claveDe = (n) => Object.keys(MEDIOS).find((k) => MEDIOS[k][0] === n);
  // Lo que se hace fuera de la caja: en la máquina de tarjetas o en el celular
  const tareas = () => [...(saldo() > 0 && E.da === 'cambio' && claveDe(E.paga) !== 'efe' ? [[claveDe(E.paga), saldo(), 1]] : []), ...reparte(aDevolver()).filter(([m]) => m !== 'efe').map(([m, t]) => [m, t, -1])];
  const A_DONDE = { tar: 'a su tarjeta', qr: 'por Yape o Plin', tra: 'por transferencia', efe: 'en efectivo' };
  const como = (c) => lista(reparte(c).map(([m, t]) => `${S(t)} ${A_DONDE[m]}`));
  // Firma la primera persona de esta tienda a quien le alcanza su límite (RF-SEC-05). Nunca se compara el nombre del perfil
  const limDe = (x, k) => Math.max(...x.asig.map(([p, s]) => s === '*' || s.includes('CEN') ? PERFIL[p].lim[k] : 0));
  const firma = () => { const k = E.anula ? 1 : 2, c = devuelto() / 100; return USUARIOS.filter((x) => CARAS[x.n] && limDe(x, k) >= c).sort((a, b) => limDe(a, k) - limDe(b, k))[0]; };
  const VENDEN = USUARIOS.filter((x) => CARAS[x.n] && !x.bloqueado && permsDe(x).has('ventas.atribucion') && x.asig.some(([, s]) => s.includes('CEN')));
  E.quien = E.quien || VENDEN[0].n;
  const destino = (i) => !E.anula && !E.est[i] ? null : !E.anula && (E.por === 'Vino fallado' || E.est[i] === 'Dañado') ? ['Al taller', 'servicio', 'Va al taller'] : E.est[i] === 'Abierto' ? ['A revisar', 'buscar', 'Se revisa antes de venderlo'] : ['A la venta', 'inventario', 'Vuelve a la venta'];
  const serieDe = (p, s) => `${p.serie === 'serie' ? 'Serie' : 'IMEI'} ${nbsp(s)}`, queSerie = (p) => p.serie === 'serie' ? 'serie' : 'IMEI';
  const NUEVA = { go4: 'GG0817-CK0044390', lg24: '403NTLE2K902' };
  const MOTIVOS = ['Cambió de idea', 'Vino fallado', 'No es compatible', 'Nos equivocamos'], ANULAR = ['Cobré mal', 'Salió dos veces', 'Ya no la quiere'];

  // ---------- Piezas ----------
  const boton = (t, acc, clase = 'btn--sec') => `<button class="btn ${clase}" type="button" data-acc="${acc}">${t}</button>`;
  const sigue = (t, acc) => boton(t, acc, 'btn--pri sigue'), acts = (izq, der = '') => `<div class="acts">${izq}${der}</div>`;
  const teclado = () => `<div class="tecl" role="group" aria-label="Teclado">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-tecla="${n}">${n}</button>`).join('')}<span></span><button type="button" data-tecla="0">0</button><button type="button" data-tecla="b" aria-label="Borrar">${linea(ICONOS.borrar)}</button></div>`;
  const puntos = (n, mal) => `<div class="ptos${mal ? ' ptos--mal' : ''}" role="img" aria-label="${plural(n, 'número escrito', 'números escritos')}">${Array.from({ length: 6 }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</div>`;
  const cabecera = () => E.sinRed ? '<header class="cab cab--no" role="status"><p><b>Sin internet</b>Caja 2, Lucía Vargas</p></header>' : '<header class="cab"><p><b>Caja 2, Centro</b>Lucía Vargas</p><span class="red" role="status"><i></i>En línea</span></header>';
  const lector = (acc, nota, cat, que) => `<button class="lee" type="button" data-acc="${acc}" aria-label="${nota}">${dibujoLector(cat, que)}</button>`;
  // Lector sobre la boleta: el mismo haz rojo, apuntando a su código
  const lectorBoleta = () => `<svg class="lect" viewBox="0 0 700 330" aria-hidden="true"><path d="M212 142L452 206V258L212 158Z" fill="var(--falla)" opacity=".16"/><g transform="translate(24 68)"><path d="M32 18H164Q188 18 188 42V94Q188 118 164 118H116L140 220H74L48 112Q8 100 8 62Q8 18 32 18Z" fill="var(--papel)" stroke="var(--tinta)" stroke-width="5" stroke-linejoin="round"/><path d="M164 34V102" stroke="var(--falla)" stroke-width="12" stroke-linecap="round"/></g><path d="M420 14H660V300L640 316L620 300L600 316L580 300L560 316L540 300L520 316L500 300L480 316L460 300L440 316L420 300Z" fill="var(--papel)"/><rect x="450" y="42" width="120" height="16" rx="8" fill="var(--tinta)"/><g fill="var(--borde)"><rect x="450" y="80" width="112" height="11" rx="5"/><rect x="596" y="80" width="36" height="11" rx="5"/><rect x="450" y="106" width="86" height="11" rx="5"/><rect x="604" y="106" width="28" height="11" rx="5"/></g><rect x="556" y="138" width="76" height="16" rx="8" fill="var(--tinta)"/>${Array.from({ length: 26 }, (_, i) => `<rect x="${456 + i * 6.7}" y="190" width="${[2, 4, 2, 5, 3][i % 5]}" height="76" fill="var(--tinta)"/>`).join('')}<path d="M444 230H640" stroke="var(--falla)" stroke-width="5" stroke-linecap="round"/></svg>`;
  // Lo que se le da al cliente: su dinero u otro producto
  const D_DINERO = '<svg viewBox="0 0 110 76" aria-hidden="true"><rect x="8" y="8" width="84" height="48" rx="7" fill="var(--placa-verde)"/><circle cx="50" cy="32" r="13" fill="var(--placa-verde-suave)"/><circle cx="86" cy="56" r="17" fill="var(--etiqueta)"/><circle cx="86" cy="56" r="10" fill="none" stroke="var(--grafito-profundo)" stroke-width="3"/></svg>';
  const D_CAMBIO = '<svg viewBox="0 0 110 76" aria-hidden="true"><rect x="4" y="16" width="38" height="44" rx="8" fill="var(--placa-violeta)"/><rect x="68" y="16" width="38" height="44" rx="8" fill="var(--cobalto)"/><path d="M36 10C46 2 64 2 74 9M74 9L62 12M74 9L72 -2M74 67C64 74 46 74 36 67M36 67L48 64M36 67L38 78" fill="none" stroke="var(--grafito)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const boletaDe = (v) => v.n.startsWith('F') ? 'Factura' : 'Boleta';
  const filaVenta = (v) => `<li><button type="button" data-venta="${VENTAS.indexOf(v)}">${ico(v.lin[0].p.cat)}<span>${v.lin[0].p.n}${v.lin.length > 1 ? ` y ${v.lin.length - 1} más` : ''}<small>${cuando(v)}${v.cli ? `, ${v.cli.split(' ').slice(0, 2).join(' ')}` : ''}</small></span><b>${v.anulada ? '<small>Anulada</small>' : S(totalDe(v))}</b></button></li>`;
  const halladas = () => { const q = limpio(E.q); return !q ? VENTAS.filter(hoy) : VENTAS.filter((v) => limpio(`${v.n} ${v.doc || ''} ${v.cli || ''}`).includes(q)); };
  const recientes = () => { const xs = halladas(); return `<h2>${!E.q ? 'Ventas de hoy' : xs.length ? plural(xs.length, 'venta', 'ventas') : 'No está esa venta'}</h2>${xs.length ? `<ul>${xs.map(filaVenta).join('')}</ul>` : '<p class="nadie">Revisa el número o escanea la boleta.</p>'}`; };

  // ---------- La boleta, siempre a la izquierda: se toca lo que vuelve ----------
  const motivoNo = () => { const v = V();
    return v.anulada ? ['Esta venta ya se anuló', `Se anuló hoy a las ${v.anulada}.`] : v.tienda ? [`Se compró en ${v.tienda}`, 'Se devuelve en esa misma tienda.']
      : dias(v) > PLAZO ? [`Se compró hace ${dias(v)} días`, `Se devuelve hasta ${PLAZO} días después. Si está fallado, va por garantía.`] : null; };
  function recibo() {
    const v = V(), no = !!motivoNo();
    return `<section class="hoy papelb${no ? ' papelb--no' : ''}" aria-label="${boletaDe(v)}"><h2>${boletaDe(v)}<small>${v.n}</small></h2><p class="deq">${cuando(v)}<br>${v.cli || 'Sin nombre'}</p>
      <ul>${v.lin.map((l, i) => { const on = !!E.sel[i];
        return `<li><button type="button" data-linea="${i}" aria-pressed="${on}"${no || l.dev ? ' disabled' : ''}><i class="marca">${on ? linea(ICONOS.listo) : ''}</i><span>${l.p.n}<small>${l.dev ? `Devuelto el ${fechaLarga(l.dev).slice(0, -5)}` : l.serie ? serieDe(l.p, l.serie) : l.q > 1 ? `Compró ${l.q}, a ${S(l.pre)} cada uno` : nombreV(l.p, l.v) === l.p.n ? '' : l.v.k}</small></span><b>${cifra(l.pre * l.q)}</b></button>${on && l.q > 1 ? `<div class="cuantos"><span>¿Cuántos vuelven?</span><div class="cant" role="group" aria-label="Cuántos vuelven"><button type="button" data-cuantos="-1" data-i="${i}" aria-label="Uno menos"${E.sel[i] < 2 ? ' disabled' : ''}>${linea(ICONOS.menos)}</button><b>${E.sel[i]}</b><button type="button" data-cuantos="1" data-i="${i}" aria-label="Uno más"${E.sel[i] >= l.q ? ' disabled' : ''}>${linea(ICONOS.mas)}</button></div></div>` : ''}</li>`; }).join('')}</ul>
      <p class="pago1"><span>Pagó<small>${lista(v.pagos.map(([m]) => MEDIOS[m][0]))}</small></span><b>${S(totalDe(v))}</b></p></section>`;
  }
  const comoVuelve = () => { const xs = reparte(aDevolver());
    return `<div class="vuelve${noAlcanza() ? ' vuelve--mal' : ''}" data-campo="efectivo" tabindex="-1">${xs.map(([m, t]) => `<p style="--c:var(--${MEDIOS[m][1]})">${dibujoMedio(m)}<span>${{ tar: 'A su tarjeta', qr: 'Por Yape o Plin', tra: 'Por transferencia', efe: 'En efectivo' }[m]}<b>${S(t)}</b></span></p>`).join('')}${noAlcanza() ? boton('Usar transferencia', 'transferir') : ''}</div>${aviso('efectivo')}`; };
  const preguntas = () => `<div class="viene">${elegidas().map(([l, i]) => { const d = destino(i); return grupo(`est${i}`, `${ico(l.p.cat)}<span>${l.p.n}<small>${d ? d[2] : '¿Cómo llegó?'}</small></span>`, ['Cerrado', 'Abierto', 'Dañado'], E.est[i]); }).join('')}</div>${grupo('por', '¿Por qué lo devuelve?', MOTIVOS, E.por)}
    <div class="campo"><span class="campo__label" id="t-da">¿Qué le das?</span><div class="cual" role="group" aria-labelledby="t-da" data-campo="da" aria-describedby="falta-da">${[['dinero', `Su dinero`, D_DINERO], ['cambio', 'Otro producto', D_CAMBIO]].map(([k, t, d]) => `<button type="button" data-da="${k}" aria-pressed="${E.da === k}">${d}${t}</button>`).join('')}</div>${aviso('da')}</div>${E.da === 'dinero' ? comoVuelve() : ''}`;

  // ---------- Pantallas ----------
  const tarjetaP = (t, p, s, pre, nota = '') => `<section class="trae ico--${raizDe(p.cat)}" aria-label="${t}"><h2>${t}</h2>${dibujo(p.cat)}<div class="pega"><h3>${nombreV(p, p.v[0])}</h3>${s ? `<p>${s}</p>` : ''}<strong>${S(pre)}</strong>${nota}</div></section>`;
  const PANTALLAS = {
    buscar: () => E.sinRed ? `<div class="vacio"><span class="bola bola--suave">${linea(ICONOS.sinRed)}</span><h1>Espera a que vuelva internet</h1><p class="baja">Sin internet no se puede devolver, cambiar ni anular.</p>${boton('Volver a vender', 'vender', 'btn--pri')}</div>`
      : `<div class="halla"><div class="pista"><h1>Escanea la boleta</h1>${lector('escanea', 'Simular el lector').replace(/<svg[\s\S]*<\/svg>/, lectorBoleta())}<div class="busca">${linea(ICONOS.buscar)}<label><span class="sr">Número de boleta, DNI o nombre</span><input type="text" id="q" value="${esc(E.q)}" placeholder="O escribe su número, DNI o nombre" autocomplete="off"></label></div>${acts(boton('Volver a vender', 'vender'))}</div><section class="hoy ventas" aria-label="Ventas" aria-live="polite">${recientes()}</section></div>`,
    venta: () => { const v = V(), no = motivoNo(), hay = !E.anula && elegidas().length, l = v.lin[E.pide];
      const der = no ? `<div class="vacio"><span class="bola bola--suave">${linea(ICONOS[v.anulada ? 'recibo' : v.tienda ? 'tienda' : 'fecha'])}</span><h1>${no[0]}</h1><p class="baja">${no[1]}</p></div>${acts(boton('Buscar otra venta', 'a-buscar'), !v.anulada && !v.tienda ? sigue('Ver su garantía', 'garantia') : '')}`
        : l ? `${E.mal ? `<h1 class="mal">Ese no es el equipo de esta venta</h1><p class="baja">Su ${queSerie(l.p)} termina en <b>${limpio(l.serie).toUpperCase().slice(-4)}</b>.</p>` : `<h1>Escanea su ${queSerie(l.p)}</h1><p class="baja">Así sabes que es el mismo ${l.p.n}.</p>`}${lector('lee-serie', 'Simular el lector', l.p.cat, l.p.serie === 'serie' ? 'Serie' : 'IMEI')}${acts(boton('Cancelar', 'sin-serie'))}`
          : !hay ? `<h1>¿Qué devuelve?</h1><p class="baja">Tócalo en la ${boletaDe(v).toLowerCase()} o escanéalo.</p>${lector('escanea-prod', 'Simular el lector')}${acts(boton('Buscar otra venta', 'a-buscar') + (hoy(v) && !v.lin.some((x) => x.dev) ? boton('Anular toda la venta', 'anular') : ''))}`
            : `${preguntas()}${acts(boton('Cancelar', 'a-buscar'), sigue(E.da === 'cambio' ? 'Elegir el otro' : `Devolver ${S(devuelto())}`, 'seguir'))}`;
      return `<div class="mia">${recibo()}<div class="mueve">${der}</div></div>`; },
    cambiar: () => { const x = elegidas(), [l] = x[0], s = saldo(), n = E.lleva;
      const dev = tarjetaP('Devuelve', l.p, x.length > 1 ? `Y ${plural(x.length - 1, 'producto más', 'productos más')}` : l.serie ? serieDe(l.p, l.serie) : '', devuelto());
      const otro = n ? tarjetaP('Se lleva', n, n.serie === 'no' ? '' : serieDe(n, NUEVA[n.id] || 'S/N 8F2204417'), n.v[0].pub, boton('Quitar', 'quitar-nuevo')) : `<section class="trae trae--no" aria-label="Se lleva"><h2>${E.pideNuevo ? `Escanea su ${queSerie(prod(E.pideNuevo))}` : 'Escanea lo que se lleva'}</h2>${lector('lee-nuevo', 'Simular el lector', E.pideNuevo ? prod(E.pideNuevo).cat : undefined, E.pideNuevo ? 'Serie' : undefined)}<div class="dos">${boton('Uno igual', 'igual')}${boton(`${linea(ICONOS.buscar)}Buscar`, 'buscar-nuevo')}</div></section>`;
      const cuenta = !n ? '' : s > 0 ? `<div class="saldo"><p>El cliente paga<b>${S(s)}</b></p>${grupo('paga', '¿Cómo paga?', Object.values(MEDIOS).map((m) => m[0]), E.paga)}</div>` : s < 0 ? `<div class="saldo"><p>Le devuelves</p><div class="via">${comoVuelve()}</div></div>` : '<div class="saldo"><p>Cuestan igual<b>No paga nada</b></p></div>';
      return `<h1>Cambio de producto</h1><div class="trueque">${dev}${otro}</div>${cuenta}${acts(boton('Volver', 'a-venta'), n ? sigue('Hacer el cambio', 'cambiar') : '')}`; },
    fuera: () => { const [m, c, s] = tareas()[E.tarea], a = V().tel;
      const t = s > 0 ? { tar: `Cobra ${S(c)} con tarjeta`, qr: `Cobra ${S(c)} por Yape o Plin`, tra: `Cobra ${S(c)} por transferencia` }[m] : { tar: `Devuelve ${S(c)} a su tarjeta`, qr: `Envía ${S(c)} por Yape o Plin`, tra: `Transfiere ${S(c)} al cliente` }[m];
      return `<h1>${t}</h1><p class="baja">${m === 'tar' ? 'Hazlo en la máquina de tarjetas.' : s > 0 ? 'Mira que el pago haya llegado.' : m === 'qr' ? `Al número con el que pagó${a ? `: <b>${a}</b>` : ''}.` : 'Pídele su número de cuenta.'}</p><div class="fuera">${m === 'tar' ? dibujoTerminal(nbsp(soles(c))) : `<span class="medio" style="--c:var(--${MEDIOS[m][1]})">${dibujoMedio(m)}</span>`}</div>${acts(boton('No pasó', 'no-paso'), sigue(s > 0 ? 'Ya pagó' : m === 'tar' ? 'Ya pasó' : 'Ya lo envié', 'hecho'))}`; },
    listo: () => { const e = efectivo(), camb = E.da === 'cambio' && !E.anula, r = camb && saldo() > 0 && E.paga === 'Efectivo' ? saldo() : 0, n = E.lleva;
      const grande = e ? ['Entrega', e] : r ? ['Recibe', r] : null;
      return `<div class="fin2"><div class="final2">${e || r ? dibujoVuelto() : camb && saldo() >= 0 ? dibujoBolsa() : (([m]) => `<span class="medio medio--s" style="--c:var(--${MEDIOS[m][1]})">${dibujoMedio(m)}</span>`)(reparte(aDevolver())[0])}<h1>${E.anula ? 'Venta anulada' : camb ? 'Cambio listo' : 'Devolución lista'}</h1>${grande ? `<p class="entrega">${grande[0]}<b>${S(grande[1])}</b></p>` : camb && saldo() >= 0 ? '<p class="baja">Entrega el producto nuevo.</p>' : `<p class="baja">Devolviste ${como(aDevolver())}.</p>`}</div>
        <section class="hoy" aria-label="Nota de crédito"><h2>Nota de crédito<small>${V().n[0]}C01-00000032</small></h2><p class="deq">Por ${S(devuelto())}, de la ${boletaDe(V()).toLowerCase()} ${V().n}</p><h3>Guarda lo que volvió</h3><ul>${elegidas().map(([l, i, q]) => { const d = destino(i); return `<li>${ico(l.p.cat)}<span>${q > 1 ? `${q} ` : ''}${l.p.n}</span><em>${linea(ICONOS[d[1]])}${d[0]}</em></li>`; }).join('')}</ul>${camb && n ? `<p class="deq">Garantía del ${n.n} hasta el <b>${{ 3: '08/06/2027', 6: '08/09/2027', 12: '08/03/2028' }[garantiaDe(n).tienda]}</b></p>` : ''}</section></div>${acts(boton('Imprimir', 'imprimir'), sigue('Terminar', 'terminar'))}`; },
  };

  // ---------- Ventanas ----------
  const ventana = (t, dentro, botones, clase = ' dialog--ancha') => `<div class="scrim"><div class="dialog${clase}" role="dialog" aria-modal="true" aria-labelledby="t-dlg"><h2 id="t-dlg" tabindex="-1">${t}</h2>${dentro}<div class="dialog__acts">${botones}</div></div></div>`;
  const pideMal = () => `<p class="pide" role="alert">${E.fallos && !E.pin ? `PIN incorrecto. ${E.fallos === 4 ? 'Queda 1 intento' : `Quedan ${5 - E.fallos} intentos`}.` : ''}</p>`;
  const paraQue = () => { const x = elegidas(), que = x.length > 1 ? plural(x.length, 'producto', 'productos') : x[0][0].p.n, mal = Object.keys(E.sel).some((i) => E.sel[i] && E.est[i] === 'Dañado');
    return E.anula ? `Para anular la venta y devolver ${como(devuelto())}.` : E.da === 'cambio' ? `Para cambiar ${que} por ${E.lleva.n}.${mal ? ' Llegó dañado.' : ''}` : `Para devolver ${como(devuelto())}: ${que}.${mal ? ' Algo llegó dañado.' : ''}`; };
  const DIALOGOS = {
    pin: () => { const f = firma(); return ventana(`${nombre(f.n)}, pon tu PIN`, `<p>${paraQue()}</p><div class="dosc"><div class="solo">${fotocheck(f.n, `Hasta ${S(limDe(f, E.anula ? 1 : 2) * 100)}`, 'foto--xl')}${puntos(E.pin.length, E.fallos && !E.pin)}${pideMal()}</div>${teclado()}</div>`, boton('Cancelar', 'cerrar-dlg') + boton(`${linea(ICONOS.escanear)}Escanear fotocheck`, 'firmado')); },
    vendedor: () => ventana('¿Quién atendió el cambio?', `<p>${nombre(E.quien)}, pon tu PIN.</p><div class="dosc"><div class="solo"><div class="quienes" role="radiogroup" aria-label="Quién atendió">${VENDEN.map((x) => `<button type="button" role="radio" aria-checked="${x.n === E.quien}" data-quien="${x.n}">${fotocheck(x.n)}</button>`).join('')}</div>${puntos(E.pin.length, E.fallos && !E.pin)}${pideMal()}</div>${teclado()}</div>`, boton('Cancelar', 'cerrar-dlg')),
    anular: () => ventana('Anular toda la venta', `<p>Asegúrate de tener ${V().lin.length > 1 ? `los ${V().lin.length} productos` : 'el producto'} contigo.</p>${grupo('por', '¿Por qué?', ANULAR, E.por)}<div class="campo"><span class="campo__label">Le devuelves</span>${comoVuelve()}</div>`, boton('Cancelar', 'cerrar-dlg') + boton('Anular venta', 'anulada', 'btn--pri sigue'), ''),
    nopaso: () => { const [m, c, s] = tareas()[E.tarea], hay = m !== 'tra' || s > 0 || c + efectivo() <= EN_CAJA;
      return ventana('¿Qué hacemos?', `<p>${s > 0 ? 'El cliente todavía no pagó.' : 'El dinero todavía no volvió al cliente.'}</p>`, boton('Intentar otra vez', 'cerrar-dlg', hay ? 'btn--sec' : 'btn--pri') + (hay ? boton(m === 'tra' ? 'Usar efectivo' : 'Usar transferencia', 'otro-medio', 'btn--pri') : ''), ''); },
    buscar: () => ventana('¿Qué se lleva?', `<div class="opcs">${['go4', 'lg24', 'nano', 'magsafe', 'cable', 'x33'].map((id) => { const p = prod(id); return `<button class="opc" type="button" data-nuevo="${id}">${ico(p.cat, 'ico--l')}<span><b>${nombreV(p, p.v[0])}</b><small>${p.v[0].st[0] === 1 ? 'Queda 1' : `Quedan ${p.v[0].st[0]}`}</small></span><em>${S(p.v[0].pub)}</em></button>`; }).join('')}</div>`, boton('Cancelar', 'cerrar-dlg')),
  };

  function pintar(enfocar) {
    pantalla.innerHTML = `${cabecera()}<div class="cuerpo"${E.dlg ? ' inert' : ''}><main class="esc2">${PANTALLAS[E.paso]()}</main></div>${E.dlg ? DIALOGOS[E.dlg]() : ''}`;
    // Que no alcance el efectivo se dice al momento; lo demás, al tocar el botón
    marcarFaltas(faltan().filter(([id]) => id === 'efectivo'));
    esperar($$('[data-acc="seguir"], [data-acc="cambiar"], [data-acc="anulada"]', pantalla).pop(), faltan, E.llena);   // los que piden algo
    const x = enfocar === true ? $(E.dlg ? '.dialog h2' : 'h1, h2', pantalla) : enfocar && $(enfocar);
    if (x) { if (enfocar === true) x.tabIndex = -1; x.focus({ focusVisible: false }); }
  }
  // Lo que falta en lo que está abierto (RNF-29)
  const pocoEfectivo = () => ['efectivo', noAlcanza() ? `En la caja solo hay ${S(EN_CAJA)}.` : ''];
  function faltan() {
    if (E.dlg === 'anular') return [['por', E.por ? '' : 'Elige un motivo.'], pocoEfectivo()];
    if (E.dlg) return [];
    if (E.paso === 'cambiar') return saldo() > 0 ? [['paga', E.paga ? '' : 'Elige cómo paga.']] : saldo() < 0 ? [pocoEfectivo()] : [];
    return [...elegidas().map(([, i]) => [`est${i}`, E.est[i] ? '' : 'Elige cómo llegó.']), ['por', E.por ? '' : 'Elige un motivo.'], ['da', E.da ? '' : 'Elige qué le das.'], ...(E.da === 'dinero' ? [pocoEfectivo()] : [])];
  }
  const completo = () => {
    const xs = faltan(), mal = xs.find(([, t]) => t);
    dejarTodo(xs); marcarFaltas(xs);
    if (mal) { const c = $(`[data-campo="${mal[0]}"]`); ($('input, button', c) || c).focus(); }
    return !mal;
  };
  const irA = (paso, mas = {}) => { Object.assign(E, { paso, dlg: '', llena: {}, pin: '', fallos: 0, mal: false }, mas); pintar(true); };
  const abre = (dlg, mas) => irA(E.paso, { dlg, ...mas });
  const limpiar = { sel: {}, est: {}, por: '', da: '', pide: -1, en: {}, lleva: null, pideNuevo: '', paga: '', anula: false, tarea: 0 };
  const verVenta = (i) => irA('venta', { ...limpiar, venta: i, quien: VENDEN[0].n });
  const marcar = (i) => { const l = V().lin[i]; if (E.sel[i]) { delete E.sel[i]; delete E.est[i]; irA('venta'); } else if (l.serie) irA('venta', { pide: i }); else { E.sel[i] = 1; irA('venta', { pide: -1 }); } };
  const lleva = (id) => irA('cambiar', { lleva: prod(id), pideNuevo: '', paga: '' });
  const pedirNuevo = (id) => prod(id).serie === 'no' ? lleva(id) : irA('cambiar', { pideNuevo: id });
  const termina = () => irA(tareas().length ? 'fuera' : 'listo', { tarea: 0 });
  const ACC = {
    vender: () => { location.href = 'pos-venta.html'; }, garantia: () => { location.href = 'app-garantia.html'; }, imprimir: () => {},
    escanea: () => verVenta(0), 'a-buscar': () => irA('buscar', { ...limpiar, venta: -1, q: '' }), terminar: () => ACC['a-buscar'](), 'a-venta': () => irA('venta', { lleva: null, pideNuevo: '', paga: '' }),
    'escanea-prod': () => { const i = V().lin.findIndex((l) => !l.dev); E.sel[i] = 1; irA('venta'); },
    'lee-serie': () => { E.sel[E.pide] = 1; irA('venta', { pide: -1 }); }, 'sin-serie': () => irA('venta', { pide: -1 }),
    transferir: () => { E.en.efe = 'tra'; pintar('[data-campo="efectivo"]'); }, seguir: () => { if (completo()) { if (E.da === 'cambio') irA('cambiar'); else abre('pin'); } },
    igual: () => pedirNuevo(elegidas()[0][0].p.id), 'buscar-nuevo': () => abre('buscar'), 'lee-nuevo': () => lleva(E.pideNuevo || 'lg24'), 'quitar-nuevo': () => irA('cambiar', { lleva: null, paga: '' }),
    cambiar: () => { if (completo()) abre('vendedor'); },
    anular: () => abre('anular', { por: '', anula: true }), anulada: () => { if (completo()) abre('pin'); },
    firmado: termina, 'no-paso': () => abre('nopaso'), 'otro-medio': () => { const [m, , s] = tareas()[E.tarea], a = m === 'tra' ? 'efe' : 'tra'; if (s > 0) E.paga = MEDIOS[a][0]; else V().pagos.forEach(([x]) => { if ((E.en[x] || x) === m) E.en[x] = a; }); irA(E.tarea < tareas().length ? 'fuera' : 'listo'); },
    hecho: () => { if (E.tarea + 1 < tareas().length) irA('fuera', { tarea: E.tarea + 1 }); else irA('listo'); },
    'cerrar-dlg': () => abre('', E.anula && E.paso === 'venta' ? { anula: false, por: '', en: {} } : {}),
  };
  function tecla(t) {
    if (E.dlg !== 'pin' && E.dlg !== 'vendedor') return;
    E.pin = t === 'b' ? E.pin.slice(0, -1) : E.pin + t;
    if (E.pin.length === 6) {
      if (E.pin === '000000') { E.pin = ''; E.fallos = Math.min(4, E.fallos + 1); } else if (E.dlg === 'vendedor') { abre('pin'); return; } else { termina(); return; }
    }
    pintar(`.dialog [data-tecla="${t}"]`);
  }
  pantalla.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.acc) ACC[d.acc]();
    else if (d.tecla) tecla(d.tecla);
    else if (d.venta) verVenta(Number(d.venta));
    else if (d.linea) marcar(Number(d.linea));
    else if (d.cuantos) { E.sel[d.i] += Number(d.cuantos); pintar(`[data-cuantos="${d.cuantos}"]:not(:disabled), [data-cuantos]:not(:disabled)`); }
    else if (d.da) { E.da = d.da; pintar(`[data-da="${d.da}"]`); }
    else if (d.nuevo) pedirNuevo(d.nuevo);
    else if (d.quien) { Object.assign(E, { quien: d.quien, pin: '', fallos: 0 }); pintar(`[data-quien="${d.quien}"]`); }
  });
  pantalla.addEventListener('input', (ev) => {
    const { name, value, id } = ev.target;
    if (id === 'q') { E.q = value; $('.ventas').innerHTML = recientes(); return; }
    if (name === 'por') E.por = value; else if (name === 'paga') E.paga = value; else E.est[name.slice(3)] = value;
    pintar(`[name="${name}"]:checked`);
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && E.dlg) ACC['cerrar-dlg']();
    else if (!E.dlg) return;
    else if (/^\d$/.test(ev.key)) tecla(ev.key);
    else if (ev.key === 'Backspace') tecla('b');
  });
  pintar();
  if (cfg.tocar) $(E.dlg ? '.dialog .sigue' : '.sigue').click();
}
