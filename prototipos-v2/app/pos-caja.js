// Abrir y cerrar caja (CU-10). Montos en céntimos. Hoy = lunes 08/03/2027, caja 2 de Centro. Usa admin.js, catalogo-datos.js, base.js, taller.js y pos-dibujos.js.
{
  const FIJO = 20000;                                        // lo que la tienda deja casi siempre para el día siguiente
  // [valor en céntimos, color del billete]; las monedas no llevan color
  const BILLETES = [[20000, 'placa-violeta'], [10000, 'cobalto'], [5000, 'placa-cobre'], [2000, 'placa-petroleo'], [1000, 'placa-verde']], MONEDAS = [[500], [200], [100], [50], [20], [10]];
  const DINERO = [...BILLETES, ...MONEDAS];
  const JUSTO = { 20000: 6, 10000: 18, 5000: 10, 2000: 12, 1000: 8, 500: 10, 200: 9, 100: 8, 50: 8, 20: 5, 10: 10 };       // S/ 3 902.00
  const MENOS = { 5000: 1, 2000: 4, 1000: 3, 500: 2, 200: 3, 100: 4 };                                                    // S/ 180.00
  const DIA = { efe: 374200, tar: 518600, qr: 124500, tra: 119900 }, VENTAS = { efe: 14, tar: 9, qr: 6, tra: 1 };
  const JEFE = 'Patricia León', MOV = [['Movilidad', '11:20', -4000, JEFE]];
  const LLENO = { paso: 'revisar', movs: MOV, hay: JUSTO }, CASI = { ...LLENO, hay: { ...JUSTO, 1000: 7 } };
  // Adelantos de sueldo que recursos humanos mandó a esta caja (RF-REM-17, H-22). Ya los aprobó gerencia: firma quien lo recibe, y nunca se entrega a quien está en la caja
  const ADEL = { n: 'Diego Ramos', c: 30000 }, CON = { paso: 'abierta', movs: MOV, adel: ADEL };
  const VISTAS = {
    'cerrada': { paso: 'cerrada', titulo: 'Abrir la caja' },
    'abrir-firma': { paso: 'cerrada', dlg: 'pin', titulo: 'Abrir: firma' },
    'abrir-contar': { flujo: 'abrir', hay: MENOS, titulo: 'Abrir con otro monto' },
    'abrir-no-cuadra': { flujo: 'abrir', hay: MENOS, dlg: 'pin', titulo: 'Abrir con menos: firma' },
    'abrir-vacia': { paso: 'cerrada', habia: 0, titulo: 'Abrir, no quedó nada' },
    'mi-caja': { paso: 'abierta', movs: MOV, titulo: 'Mi caja' },
    'sacar': { paso: 'abierta', movs: MOV, teclas: '25', por: 'Pagar un envío', titulo: 'Sacar dinero' },
    'sacar-falta': { paso: 'abierta', movs: MOV, tocar: true, titulo: 'Sacar, faltan datos' },
    'sacar-firma': { paso: 'abierta', movs: MOV, teclas: '25', por: 'Pagar un envío', dlg: 'pin', titulo: 'Sacar: firma' },
    'poner': { paso: 'abierta', movs: MOV, mov: 'poner', teclas: '100', por: 'Sencillo', titulo: 'Poner dinero' },
    'adelanto': { ...CON, titulo: 'Entregar un adelanto' },
    'adelanto-firma': { ...CON, dlg: 'adel', titulo: 'Adelanto: firma quien recibe' },
    'adelanto-pin-mal': { ...CON, dlg: 'adel', fallos: 1, titulo: 'Adelanto: PIN incorrecto' },
    'adelanto-entregado': { ...CON, da: true, titulo: 'Adelanto entregado' },
    'adelanto-no-alcanza': { ...CON, adel: { ...ADEL, c: 450000 }, dlg: 'poco', titulo: 'Adelanto: no alcanza' },
    'adelanto-es-mio': { ...CON, adel: { n: 'Lucía Vargas', c: 45000 }, dlg: 'mio', titulo: 'Adelanto: es de quien cobra' },
    'adelanto-sin-internet': { ...CON, sinRed: true, dlg: 'red', titulo: 'Adelanto: sin internet' },
    'venta-sin-terminar': { paso: 'abierta', movs: MOV, dlg: 'venta', titulo: 'Hay una venta sin terminar' },
    'cerrar': { flujo: 'cerrar', movs: MOV, titulo: 'Cerrar: contar' },
    'cerrar-contado': { flujo: 'cerrar', movs: MOV, hay: JUSTO, titulo: 'Cerrar: contado' },
    'cerrar-falta': { flujo: 'cerrar', movs: MOV, tocar: true, titulo: 'Cerrar sin contar' },
    'cerrar-cuadra': { ...LLENO, titulo: 'El efectivo cuadra' },
    'cerrar-no-cuadra': { ...CASI, titulo: 'Falta dinero' },
    'cerrar-motivo-falta': { ...CASI, tocar: true, titulo: 'Falta el motivo' },
    'cerrar-sobra': { ...LLENO, hay: { ...JUSTO, 2000: 13 }, titulo: 'Sobra dinero' },
    'cerrar-corregir': { ...LLENO, dlg: 'tar', titulo: 'Corregir la tarjeta' },
    'cerrar-corregido': { ...LLENO, dice: { tar: 509600 }, titulo: 'La tarjeta no coincide' },
    'dejar-otro': { ...LLENO, dlg: 'queda', titulo: 'Dejar otro monto' },
    'dejar-nada': { ...LLENO, deja: 'Nada', titulo: 'No dejar nada' },
    'cerrar-firma': { ...CASI, por: 'Di mal un vuelto', dlg: 'pin', titulo: 'Cerrar: firma' },
    'cerrar-pin-mal': { ...CASI, por: 'Di mal un vuelto', dlg: 'pin', fallos: 1, titulo: 'PIN incorrecto' },
    'cerrar-listo': { ...CASI, por: 'Di mal un vuelto', paso: 'listo', titulo: 'Caja cerrada, entregar' },
    'sin-internet': { ...LLENO, sinRed: true, titulo: 'Cerrar sin internet' },
    'sin-internet-listo': { ...LLENO, paso: 'listo', sinRed: true, titulo: 'Cerrada sin internet' },
    'quedo-abierta': { paso: 'olvido', titulo: 'Quedó abierta ayer' },
  };
  const cfg = abrirVista(VISTAS, 'cerrada'), pantalla = $('.screen');
  // Firma quien puede abrir o cerrar cajas en esta tienda; nunca se compara el nombre del perfil
  const FIRMA = USUARIOS.find((x) => permsDe(x).has('cajas.cerrar') && x.asig.some(([, s]) => s === '*' || s.includes('CEN'))).n;
  const nombre = (n) => n.split(' ')[0], nbsp = (t) => t.replace(/ /g, '\u00a0'), S = (c) => nbsp(soles(c));
  const E = { flujo: '', paso: 'contar', hay: {}, dice: {}, deja: 'fijo', queda: 0, mov: 'sacar', por: '', teclas: '', num: '', pin: '', fallos: 0, movs: [], foco: 20000, nuevo: true, habia: FIJO, aviso: '', dlg: '', llena: {}, adel: null };
  Object.assign(E, cfg, { hay: { ...cfg.hay }, dice: { ...cfg.dice }, movs: [...(cfg.movs || [])] });

  // ---------- Cuentas ----------
  const contado = () => DINERO.reduce((s, [v]) => s + v * (E.hay[v] || 0), 0);
  const debe = (m) => m === 'efe' ? FIJO + DIA.efe + E.movs.reduce((s, x) => s + x[2], 0) : DIA[m];
  const hayDe = (m) => m === 'efe' ? contado() : E.dice[m] ?? DIA[m];
  const dif = (m) => hayDe(m) - debe(m), MEDIO = Object.keys(DIA), difTotal = () => MEDIO.reduce((s, m) => s + dif(m), 0), descuadra = () => MEDIO.some(dif);
  const falta = (c) => `${c < 0 ? 'Faltan' : 'Sobran'} ${S(Math.abs(c))}`;
  const queda = () => Math.min(contado(), E.deja === 'fijo' ? FIJO : E.deja === 'Otro monto' ? E.queda : 0);
  const monto1 = () => Number(E.teclas || 0) * 100;
  const MOTIVOS = { sacar: ['Movilidad', 'Pagar un envío', 'Útiles', 'Entregar dinero'], poner: ['Sencillo', 'Devolución'], cerrar: ['Di mal un vuelto', 'Cobré mal', 'No sé'] };

  // ---------- Piezas ----------
  const boton = (t, acc, clase = 'btn--sec') => `<button class="btn ${clase}" type="button" data-acc="${acc}">${t}</button>`;
  const sigue = (t, acc) => boton(t, acc, 'btn--pri sigue');
  const acts = (izq, der = '') => `<div class="acts">${izq}${der}</div>`;
  const teclado = (pasa) => `<div class="tecl" role="group" aria-label="Teclado">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-tecla="${n}">${n}</button>`).join('')}${pasa ? `<button class="pasa" type="button" data-tecla="s" aria-label="Pasar al siguiente">${linea(ICONOS.atras).replace('<svg ', '<svg style="transform:rotate(180deg)" ')}</button>` : '<span></span>'}<button type="button" data-tecla="0">0</button><button type="button" data-tecla="b" aria-label="Borrar">${linea(ICONOS.borrar)}</button></div>`;
  const puntos = (n, mal) => `<div class="ptos${mal ? ' ptos--mal' : ''}" role="img" aria-label="${plural(n, 'número escrito', 'números escritos')}">${Array.from({ length: 6 }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</div>`;
  const enTeclas = (id, v) => `<div class="campo"><div class="monto" data-campo="${id}" aria-describedby="falta-${id}" tabindex="-1"><b>${nbsp(`S/ ${v}`)}</b></div>${aviso(id)}</div>`;
  const cajon = (abierto) => `<svg class="cajon" viewBox="0 0 330 210" aria-hidden="true">${abierto ? '<rect x="66" y="26" width="86" height="60" rx="7" fill="var(--placa-violeta)"/><rect x="122" y="14" width="86" height="60" rx="7" fill="var(--cobalto)"/><rect x="178" y="26" width="86" height="60" rx="7" fill="var(--placa-verde)"/><rect x="24" y="70" width="282" height="34" rx="10" fill="var(--grafito-profundo)"/>' : '<rect x="44" y="52" width="242" height="52" rx="12" fill="var(--contorno)"/>'}<rect x="14" y="92" width="302" height="104" rx="18" fill="var(--grafito)"/><rect x="118" y="128" width="94" height="14" rx="7" fill="var(--papel)"/><circle cx="165" cy="166" r="8" fill="var(--etiqueta)"/></svg>`;
  const mano = (s) => `<svg viewBox="0 0 150 130" aria-hidden="true"><rect x="26" y="${s < 0 ? 8 : 58}" width="98" height="58" rx="8" fill="var(--placa-verde)"/><circle cx="75" cy="${s < 0 ? 37 : 87}" r="15" fill="var(--placa-verde-suave)"/><path d="${s < 0 ? 'M75 122V84M57 100L75 82L93 100' : 'M75 6V46M57 30L75 48L93 30'}" fill="none" stroke="var(--grafito)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const cabecera = () => E.sinRed ? `<header class="cab cab--no" role="status"><p><b>Sin internet, puedes ${E.paso === 'abierta' ? 'vender' : 'cerrar'} igual</b>Caja 2, Lucía Vargas</p></header>` : `<header class="cab"><p><b>Caja 2, Centro</b>Lucía Vargas</p><span class="red" role="status"><i></i>En línea</span></header>`;
  const hueco = ([v, c]) => { const n = E.hay[v] || 0, t = v >= 100 ? v / 100 : (v / 100).toFixed(2);
    return `<button type="button" data-foco="${v}" aria-pressed="${E.foco === v}" aria-label="${c ? 'Billetes' : 'Monedas'} de ${soles(v)}: ${n}"${n ? '' : ' class="nada"'}>${c ? `<span class="bil" style="--c:var(--${c})">${t}</span>` : `<span class="mon${v === 500 || v === 200 ? ' mon--dos' : ''}">${t}</span>`}<b>${n}</b><small>${S(n * v)}</small></button>`; };

  // ---------- Pantallas ----------
  const CUANTO = { efe: () => `Al abrir ${S(FIJO)}, ventas ${S(DIA.efe)}${E.movs.length ? `, ${E.movs.reduce((s, x) => s + x[2], 0) < 0 ? 'salieron' : 'entraron'} ${S(Math.abs(E.movs.reduce((s, x) => s + x[2], 0)))}` : ''}` };
  const PANTALLAS = {
    cerrada: () => E.habia ? `<div class="centro">${cajon()}<h1>¿Están los ${S(E.habia)} del sábado?</h1><p class="baja">Cuéntalos antes de abrir la caja.</p><div class="dos">${boton('Hay otro monto', 'abrir')}${boton('Sí, están', 'pin', 'btn--pri')}</div></div>`
      : `<div class="centro">${cajon()}<h1>El sábado no quedó dinero</h1><p class="baja">Pide sencillo y cuéntalo para abrir la caja.</p>${boton('Contar el dinero', 'abrir', 'btn--pri sigue" style="margin:0')}</div>`,
    olvido: () => `<div class="centro">${cajon(true)}<h1>Falta cerrar la caja del sábado</h1><p class="baja">Ciérrala para empezar a vender hoy.</p>${boton('Cerrar caja', 'cerrar', 'btn--pri sigue" style="margin:0')}</div>`,
    abierta: () => `<div class="mia"><section class="hoy" aria-label="Lo de hoy"><h2>Mi caja hoy</h2><ul><li>${retrato(JEFE)}<span>Abriste la caja<small>09:02, con ${nombre(JEFE)}</small></span><b>${S(FIJO)}</b></li>${E.movs.slice(-4).map(([n, h, c, q]) => `<li>${retrato(q)}<span>${n}<small>${h}, con ${nombre(q)}</small></span><b>${c < 0 ? 'Salió' : 'Entró'} ${S(Math.abs(c))}</b></li>`).join('')}</ul>${E.adel ? `<button class="adel" type="button" data-acc="adel">${retrato(E.adel.n)}<span>Entregar ${S(E.adel.c)}<small>Adelanto de ${nombre(E.adel.n)}</small></span>${linea(ICONOS.atras)}</button>` : ''}<button class="irse" type="button" data-acc="cerrar">${cajon().replace('class="cajon" ', '')}Cerrar caja</button></section>
      <section class="mueve" aria-label="Sacar o poner dinero">${E.aviso ? `<p class="hecho" role="status" style="margin:0">${linea(ICONOS.listo)}${E.aviso}</p>` : ''}<div class="cual" role="group" aria-label="Qué vas a hacer">${[['sacar', 'Sacar dinero', -1], ['poner', 'Poner dinero', 1]].map(([k, t, s]) => `<button type="button" data-acc="${k}" aria-pressed="${E.mov === k}">${mano(s)}${t}</button>`).join('')}</div>
      <div class="dosc"><div class="saca">${enTeclas('monto', monto(Number(E.teclas || 0)))}${grupo('por', '¿Para qué?', MOTIVOS[E.mov], E.por)}</div>${teclado()}</div>${acts(boton('Volver a vender', 'vender'), sigue(E.mov === 'sacar' ? 'Sacar' : 'Poner', 'mover'))}</section></div>`,
    contar: () => `<h1>${E.flujo === 'abrir' ? '¿Cuánto hay en la caja?' : 'Cuenta el efectivo'}</h1><div class="dosc"><div class="cuenta"><div class="gaveta" role="group" aria-label="Billetes y monedas" aria-describedby="falta-dinero" data-campo="dinero"><div class="fila">${BILLETES.map(hueco).join('')}</div><div class="fila">${MONEDAS.map(hueco).join('')}</div><p class="frente"><span>Hay</span><b data-total>${S(contado())}</b></p></div>${aviso('dinero')}</div>${teclado(true)}</div>${acts(boton('Cancelar', 'salir'), sigue(E.flujo === 'abrir' ? 'Abrir caja' : 'Seguir', 'contado'))}`,
    revisar: () => { const t = difTotal(), mal = descuadra();
      return `<div class="arriba2"><h1${mal && t < 0 ? ' class="mal"' : ''}>${!mal ? 'El efectivo cuadra' : !t ? 'Un pago está anotado como otro' : falta(t)}</h1><p>Compara los demás pagos con tus comprobantes.</p></div><div class="revisa"><div class="lista"><div class="pagos" role="list" aria-label="Pagos de hoy">${MEDIO.map((m) => `<div class="pago" role="listitem" style="--c:var(--${MEDIOS[m][1]})">${dibujoMedio(m)}<span>${MEDIOS[m][0]}<small>${m === 'efe' ? CUANTO.efe() : plural(VENTAS[m], 'venta', 'ventas')}</small></span><b>${S(hayDe(m))}${dif(m) ? `<small class="mal">${falta(dif(m))}</small>` : ''}</b>${m === 'efe' ? boton('Contar otra vez', 'recontar') : boton('Corregir', m).replace('<button ', `<button aria-label="Corregir ${MEDIOS[m][0]}" `)}</div>`).join('')}</div>${mal ? grupo('por', '¿Qué pasó?', MOTIVOS.cerrar, E.por) : ''}</div>
        <aside class="dejas" aria-label="Lo que queda y lo que entregas">${grupo('deja', '¿Cuánto dejas para mañana?', ['fijo', 'Otro monto', 'Nada'], E.deja).replace('>fijo<', `>${S(FIJO)}<`).replace('>Otro monto<', E.deja === 'Otro monto' && E.queda ? `>Otro: ${S(E.queda)}<` : '>Otro monto<')}<p class="entrega">Entregas a ${nombre(FIRMA)}<b data-entrega>${S(contado() - queda())}</b></p>${cajon(true)}</aside></div>${acts('', sigue('Cerrar caja', 'pedir'))}`; },
    listo: () => `<div class="centro">${cajon(queda() > 0)}<h1>${E.sinRed ? 'Cierre guardado' : 'Caja cerrada'}</h1>${E.sinRed ? '<p class="baja">Se confirma solo cuando vuelva internet.</p>' : ''}<div class="fin"><p class="entrega">Entrega a ${nombre(FIRMA)}<b>${S(contado() - queda())}</b></p><p class="entrega">Deja en la caja<b>${S(queda())}</b></p></div>${E.aviso ? `<p class="hecho" role="status" style="margin:0">${linea(ICONOS.listo)}${E.aviso}</p>` : ''}<div class="dos">${boton('Imprimir', 'imprimir')}${boton('Terminar', 'terminar', 'btn--pri')}</div></div>`,
  };

  // ---------- Ventanas ----------
  const ventana = (t, dentro, botones, clase = ' dialog--ancha') => `<div class="scrim"><div class="dialog${clase}" role="dialog" aria-modal="true" aria-labelledby="t-dlg"><h2 id="t-dlg" tabindex="-1">${t}</h2>${dentro}<div class="dialog__acts">${botones}</div></div></div>`;
  const PARA = () => E.paso === 'abierta' ? `Para sacar ${S(monto1())}: ${E.por.toLowerCase()}.` : E.paso === 'revisar' ? `Para cerrar la caja. ${descuadra() ? difTotal() ? `${falta(difTotal())}.` : 'Hay pagos por corregir.' : 'El efectivo cuadra.'}`
    : E.paso === 'contar' && contado() !== E.habia ? `Para abrir la caja. Quedaron ${S(E.habia)} y hay ${S(contado())}.` : `Para abrir la caja con ${S(E.habia)}.`;
  const escrito = () => monto(Number(E.num || 0));
  function dialogo() {
    if (E.dlg === 'venta') return ventana('Hay una venta sin terminar', '<p>Termínala o bórrala para cerrar la caja.</p>', boton('Volver', 'cerrar-dlg') + boton('Ir a la venta', 'vender', 'btn--pri'), '');
    if (E.dlg === 'poco') return ventana('No alcanza el dinero', `<p>Hay ${S(debe('efe'))} en la caja y el adelanto es de ${S(E.adel.c)}. Entrégalo cuando haya más, o pide que se lo transfieran.</p>`, boton('Entendido', 'cerrar-dlg', 'btn--pri'), '');
    if (E.dlg === 'red') return ventana('Espera a que vuelva internet', '<p>Así nadie cobra dos veces el mismo adelanto.</p>', boton('Entendido', 'cerrar-dlg', 'btn--pri'), '');
    if (E.dlg === 'mio') return ventana('Este adelanto es tuyo', `<p>No puedes entregártelo. Pide a ${nombre(JEFE)} que esté en la caja.</p>`, boton('Entendido', 'cerrar-dlg', 'btn--pri'), '');
    if (E.dlg === 'adel') return ventana(`${nombre(E.adel.n)}, pon tu PIN`, `<p>Recibes ${S(E.adel.c)}, tu adelanto de sueldo.</p><div class="dosc"><div class="solo">${fotocheck(E.adel.n, '', 'foto--xl')}${puntos(E.pin.length, E.fallos && !E.pin)}<p class="pide" role="alert">${E.fallos && !E.pin ? `PIN incorrecto. ${E.fallos === 4 ? 'Queda 1 intento' : `Quedan ${5 - E.fallos} intentos`}.` : ''}</p></div>${teclado()}</div>`, boton('Cancelar', 'cerrar-dlg') + boton(`${linea(ICONOS.escanear)}Escanear fotocheck`, 'entregado'));
    if (E.dlg === 'pin') return ventana(`${nombre(FIRMA)}, pon tu PIN`, `<p>${PARA()}</p><div class="dosc"><div class="solo">${fotocheck(FIRMA, '', 'foto--xl')}${puntos(E.pin.length, E.fallos && !E.pin)}<p class="pide" role="alert">${E.fallos && !E.pin ? `PIN incorrecto. ${E.fallos === 4 ? 'Queda 1 intento' : `Quedan ${5 - E.fallos} intentos`}.` : ''}</p></div>${teclado()}</div>`, boton('Cancelar', 'cerrar-dlg') + boton(`${linea(ICONOS.escanear)}Escanear fotocheck`, 'firmado'));
    const q = E.dlg === 'queda';
    return ventana(q ? '¿Cuánto dejas para mañana?' : { tar: '¿Cuánto dice la máquina de tarjetas?', qr: '¿Cuánto entró por Yape o Plin?', tra: '¿Cuánto entró por transferencia?' }[E.dlg], `<p>${q ? `Contaste ${S(contado())}.` : `Aquí hay anotados ${S(DIA[E.dlg])}.`}</p><div class="dosc"><div class="solo" style="align-items:flex-start">${enTeclas('num', escrito())}</div>${teclado()}</div>`, boton('Cancelar', 'cerrar-dlg') + boton('Guardar', 'guardar', 'btn--pri'));
  }

  function pintar(enfocar) {
    pantalla.innerHTML = `${cabecera()}<div class="cuerpo"${E.dlg ? ' inert' : ''}><main class="esc2">${PANTALLAS[E.paso]()}</main></div>${E.dlg ? dialogo() : ''}`;
    esperar($$('.sigue, .dialog .btn--pri', pantalla).pop(), faltan, E.llena);
    const x = enfocar === true ? $(E.dlg ? '.dialog h2' : 'h1, h2', pantalla) : enfocar && $(enfocar);
    if (x) { if (enfocar === true) x.tabIndex = -1; x.focus({ focusVisible: false }); }
  }
  // Lo que falta en lo que está abierto (RNF-29)
  function faltan() {
    const por = ['por', E.por ? '' : 'Elige un motivo.'];
    if (['pin', 'venta', 'adel', 'poco', 'red', 'mio'].includes(E.dlg)) return [];
    if (E.dlg) return [['num', !E.num ? 'Escribe el monto.' : E.dlg === 'queda' && Number(E.num) * 100 > contado() ? 'No hay tanto dinero en la caja.' : '']];
    if (E.paso === 'contar') return [['dinero', contado() ? '' : 'Escribe cuántos billetes y monedas hay.']];
    if (E.paso === 'revisar') return descuadra() ? [por] : [];
    if (E.paso === 'abierta') return [['monto', !monto1() ? 'Escribe el monto.' : E.mov === 'sacar' && monto1() > debe('efe') ? 'No hay tanto dinero en la caja.' : ''], por];
    return [];
  }
  const completo = () => {
    const xs = faltan(), mal = xs.find(([, t]) => t);
    dejarTodo(xs); marcarFaltas(xs);
    if (mal) { const c = $(`[data-campo="${mal[0]}"]`); ($('input, button', c) || c).focus(); }
    return !mal;
  };
  const irA = (paso, mas = {}) => { Object.assign(E, { paso, dlg: '', llena: {}, pin: '', num: '', fallos: 0, aviso: '' }, mas); pintar(true); };
  const abre = (dlg) => irA(E.paso, { dlg });
  const empezar = (flujo) => irA('contar', { flujo, hay: {}, dice: {}, deja: 'fijo', queda: 0, por: '', foco: 20000, nuevo: true });
  const elige = (mov) => { if (E.mov !== mov) Object.assign(E, { mov, por: '' }); Object.assign(E, { llena: {}, aviso: '' }); pintar(`[data-acc="${mov}"]`); };
  const movido = () => { const s = E.mov === 'sacar' ? -1 : 1, m = monto1(); E.movs.push([E.por, '16:40', s * m, s < 0 ? FIRMA : 'Lucía Vargas']); irA('abierta', { teclas: '', por: '', aviso: `${s < 0 ? 'Salieron' : 'Entraron'} ${S(m)}.` }); };
  const entregado = () => { const { n, c } = E.adel; E.movs.push([`Adelanto de ${nombre(n)}`, '16:45', -c, n]); irA('abierta', { adel: null, aviso: `Entrega ${S(c)} a ${nombre(n)}.` }); };
  const ACC = {
    adel: () => abre(E.adel.n === 'Lucía Vargas' ? 'mio' : E.sinRed ? 'red' : E.adel.c > debe('efe') ? 'poco' : 'adel'), entregado,
    abrir: () => empezar('abrir'), cerrar: () => empezar('cerrar'), sacar: () => elige('sacar'), poner: () => elige('poner'), pin: () => abre('pin'),
    salir: () => irA(E.flujo === 'abrir' ? 'cerrada' : 'abierta', { flujo: '', por: '' }),
    contado: () => { if (completo()) { if (E.flujo === 'abrir') abre('pin'); else irA('revisar'); } },
    recontar: () => irA('contar', { flujo: 'cerrar', nuevo: true }), pedir: () => { if (completo()) abre('pin'); },
    mover: () => { if (completo()) { if (E.mov === 'sacar') abre('pin'); else movido(); } },
    tar: () => abre('tar'), qr: () => abre('qr'), tra: () => abre('tra'),
    guardar: () => { if (!completo()) return; const v = Number(E.num) * 100; if (E.dlg === 'queda') irA('revisar', { deja: 'Otro monto', queda: v }); else { E.dice[E.dlg] = v; irA('revisar'); } },
    firmado: () => { if (E.paso === 'abierta') movido(); else if (E.paso === 'revisar') irA('listo'); else ACC.vender(); },
    terminar: () => irA('cerrada', { flujo: '', movs: [], habia: queda() }), vender: () => { location.href = 'pos-venta.html'; },
    imprimir: () => { E.aviso = 'El cierre se está imprimiendo.'; pintar('[data-acc="imprimir"]'); }, 'cerrar-dlg': () => abre(''),
  };
  function tecla(t) {
    const pon = (v, max) => t === 'b' ? v.slice(0, -1) : (v + t).replace(/^0+/, '').slice(0, max);
    if (['venta', 'poco', 'red', 'mio'].includes(E.dlg) || (t === 's' && (E.dlg || E.paso !== 'contar'))) return;
    if (E.dlg === 'pin' || E.dlg === 'adel') {
      E.pin = t === 'b' ? E.pin.slice(0, -1) : E.pin + t;
      if (E.pin.length === 6) { if (E.pin === '000000') { E.pin = ''; E.fallos = Math.min(4, E.fallos + 1); } else { ACC[E.dlg === 'adel' ? 'entregado' : 'firmado'](); return; } }
    } else if (E.dlg) E.num = pon(E.num, 6);
    else if (E.paso === 'contar') {
      if (t === 's') { E.foco = DINERO[(DINERO.findIndex(([v]) => v === E.foco) + 1) % DINERO.length][0]; E.nuevo = true; }
      else { E.hay[E.foco] = Number(pon(E.nuevo && t !== 'b' ? '' : String(E.hay[E.foco] || ''), 3)) || 0; E.nuevo = false; }
    } else if (E.paso === 'abierta') E.teclas = pon(E.teclas, 5);
    else return;
    pintar(`${E.dlg ? '.dialog ' : ''}[data-tecla="${t}"]`);
  }
  pantalla.addEventListener('click', (ev) => {
    if (ev.target.name === 'deja' && ev.target.value === 'Otro monto') { abre('queda'); return; }       // tocar otra vez «Otro monto» lo corrige
    const b = ev.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.acc) ACC[d.acc]();
    else if (d.tecla) tecla(d.tecla);
    else if (d.foco) { E.foco = Number(d.foco); E.nuevo = true; pintar(`[data-foco="${d.foco}"]`); }
  });
  pantalla.addEventListener('input', (ev) => {
    const { name, value } = ev.target;
    if (name === 'por') E.por = value;
    else if (name === 'deja' && value !== 'Otro monto') { E.deja = value; pintar('[name="deja"]:checked'); }
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && E.dlg) ACC['cerrar-dlg']();
    else if (/^\d$/.test(ev.key)) tecla(ev.key);
    else if (ev.key === 'Backspace') tecla('b');
    else if (ev.key === 'Enter' && !E.dlg && E.paso === 'contar' && !ev.target.closest('.acts, [data-foco]')) { ev.preventDefault(); tecla('s'); }
  });
  pintar();
  if (cfg.tocar) $('.sigue').click();
  if (cfg.da) entregado();
}
