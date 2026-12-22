// Abrir y cerrar caja (CU-10). Montos en céntimos. Hoy = lunes 08/03/2027, caja 2 de Centro. Usa admin.js, catalogo-datos.js, base.js, taller.js y pos-dibujos.js.
{
  const FONDO = 20000;                                       // lo que queda siempre en la caja para el día siguiente
  // [valor en céntimos, color del billete]; las monedas no llevan color
  const DINERO = [[20000, 'placa-violeta'], [10000, 'cobalto'], [5000, 'placa-cobre'], [2000, 'placa-petroleo'], [1000, 'placa-verde'], [500], [200], [100], [50], [20], [10]];
  const JUSTO = { 20000: 6, 10000: 18, 5000: 10, 2000: 12, 1000: 8, 500: 10, 200: 9, 100: 8, 50: 8, 20: 5, 10: 10 };       // S/ 3 902.00
  const INICIO = { 5000: 1, 2000: 4, 1000: 5, 500: 2, 200: 3, 100: 4 };                                                    // S/ 200.00
  const DIA = { efe: 374200, tar: 518600, qr: 124500, tra: 119900 }, VENTAS = { tar: 9, qr: 6, tra: 1 };
  const OK3 = { tar: 'Coincide', qr: 'Coincide', tra: 'Coincide' }, MOV = [['Movilidad', '11:20', -4000]];
  const CERRANDO = { flujo: 'cerrar', movs: MOV }, CASI = { ...CERRANDO, hay: { ...JUSTO, 1000: 7 }, otros: OK3 };
  const VISTAS = {
    'cerrada': { paso: 'cerrada', titulo: 'Caja cerrada' },
    'abrir': { flujo: 'abrir', titulo: 'Abrir: contar' },
    'abrir-contado': { flujo: 'abrir', hay: INICIO, titulo: 'Abrir: contado' },
    'abrir-falta': { flujo: 'abrir', tocar: true, titulo: 'Abrir sin contar' },
    'abrir-firma': { flujo: 'abrir', hay: INICIO, paso: 'firma', titulo: 'Abrir: firma' },
    'abrir-no-cuadra': { flujo: 'abrir', hay: { ...INICIO, 1000: 3 }, paso: 'firma', titulo: 'Abrir con menos' },
    'abrir-listo': { flujo: 'abrir', hay: INICIO, paso: 'listo', titulo: 'Caja abierta' },
    'mi-caja': { paso: 'abierta', movs: MOV, titulo: 'Mi caja' },
    'sacar': { flujo: 'sacar', titulo: 'Sacar dinero' },
    'sacar-falta': { flujo: 'sacar', tocar: true, titulo: 'Sacar, faltan datos' },
    'sacar-firma': { flujo: 'sacar', teclas: '40', por: 'Movilidad', paso: 'firma', titulo: 'Sacar: firma' },
    'poner': { flujo: 'poner', teclas: '100', por: 'Sencillo', titulo: 'Poner dinero' },
    'venta-sin-terminar': { paso: 'abierta', movs: MOV, dlg: true, titulo: 'Hay una venta sin terminar' },
    'cerrar': { ...CERRANDO, titulo: 'Cerrar: contar' },
    'cerrar-contado': { ...CERRANDO, hay: JUSTO, titulo: 'Cerrar: contado' },
    'cerrar-otros': { ...CERRANDO, hay: JUSTO, paso: 'otros', titulo: 'Cerrar: otros pagos' },
    'cerrar-otro-monto': { ...CERRANDO, hay: JUSTO, paso: 'otros', otros: { ...OK3, tar: 'Otro monto' }, dice: { tar: '5096' }, titulo: 'La tarjeta no coincide' },
    'cerrar-otros-falta': { ...CERRANDO, hay: JUSTO, paso: 'otros', tocar: true, titulo: 'Otros pagos, falta elegir' },
    'cerrar-cuadra': { ...CERRANDO, hay: JUSTO, otros: OK3, paso: 'revisar', titulo: 'Todo cuadra' },
    'cerrar-no-cuadra': { ...CASI, paso: 'revisar', titulo: 'Falta dinero' },
    'cerrar-motivo-falta': { ...CASI, paso: 'revisar', tocar: true, titulo: 'Falta el motivo' },
    'cerrar-sobra': { ...CERRANDO, hay: { ...JUSTO, 2000: 13 }, otros: OK3, paso: 'revisar', titulo: 'Sobra dinero' },
    'cerrar-firma': { ...CASI, por: 'Di mal un vuelto', paso: 'firma', titulo: 'Cerrar: firma' },
    'cerrar-pin-mal': { ...CASI, por: 'Di mal un vuelto', paso: 'firma', fallos: 1, titulo: 'PIN incorrecto' },
    'cerrar-listo': { ...CASI, por: 'Di mal un vuelto', paso: 'listo', titulo: 'Caja cerrada, entregar' },
    'sin-internet': { ...CERRANDO, hay: JUSTO, otros: OK3, paso: 'revisar', sinRed: true, titulo: 'Cerrar sin internet' },
    'sin-internet-listo': { ...CERRANDO, hay: JUSTO, otros: OK3, paso: 'listo', sinRed: true, titulo: 'Cerrada sin internet' },
    'quedo-abierta': { paso: 'olvido', titulo: 'Quedó abierta ayer' },
  };
  const cfg = abrirVista(VISTAS, 'cerrada'), pantalla = $('.screen');
  // Firma quien puede abrir o cerrar cajas en esta tienda; nunca se compara el nombre del perfil
  const FIRMAN = USUARIOS.filter((x) => permsDe(x).has('cajas.cerrar') && x.asig.some(([, s]) => s === '*' || s.includes('CEN')));
  const JEFA = FIRMAN[0], nombre = (n) => n.split(' ')[0];
  const nbsp = (t) => t.replace(/ /g, '\u00a0'), S = (c) => nbsp(soles(c));
  const E = { flujo: '', paso: 'contar', hay: {}, otros: {}, dice: {}, por: '', teclas: '', pin: '', fallos: 0, movs: [], foco: 20000, medio: '', aviso: '', marcas: false };
  Object.assign(E, cfg, { hay: { ...cfg.hay }, otros: { ...cfg.otros }, dice: { ...cfg.dice }, movs: [...(cfg.movs || [])] });
  if (E.otros.tar === 'Otro monto') E.medio = 'tar';

  // ---------- Cuentas ----------
  const contado = () => DINERO.reduce((s, [v]) => s + v * (E.hay[v] || 0), 0);
  const debe = () => ({ ...DIA, efe: FONDO + DIA.efe + E.movs.reduce((s, m) => s + m[2], 0) });
  const hayDe = (m) => m === 'efe' ? contado() : E.otros[m] === 'Otro monto' ? Number(E.dice[m] || 0) * 100 : DIA[m];
  const dif = (m) => hayDe(m) - debe()[m], difTotal = () => Object.keys(DIA).reduce((s, m) => s + dif(m), 0), descuadra = () => Object.keys(DIA).some(dif);
  const monto1 = () => Number(E.teclas || 0) * 100;
  const MOTIVOS = { sacar: ['Movilidad', 'Útiles', 'Entregar dinero'], poner: ['Sencillo', 'Devuelven dinero'], cerrar: ['Di mal un vuelto', 'Cobré mal', 'No sé'] };

  // ---------- Piezas ----------
  const boton = (t, acc, clase = 'btn--sec') => `<button class="btn ${clase}" type="button" data-acc="${acc}">${t}</button>`;
  const sigue = (t, acc) => boton(t, acc, 'btn--pri sigue');
  const acts = (izq, der = '') => `<div class="acts">${izq}${der}</div>`;
  const teclado = (pasa) => `<div class="tecl" role="group" aria-label="Teclado">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-tecla="${n}">${n}</button>`).join('')}${pasa ? `<button class="pasa" type="button" data-tecla="s" aria-label="Siguiente billete o moneda">${linea(ICONOS.atras).replace('<svg ', '<svg style="transform:rotate(180deg)" ')}</button>` : '<span></span>'}<button type="button" data-tecla="0">0</button><button type="button" data-tecla="b" aria-label="Borrar">${linea(ICONOS.borrar)}</button></div>`;
  const puntos = (n, mal) => `<div class="ptos${mal ? ' ptos--mal' : ''}" role="img" aria-label="${plural(n, 'número escrito', 'números escritos')}">${Array.from({ length: 6 }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</div>`;
  const pieza = ([v, c]) => { const t = v >= 100 ? v / 100 : (v / 100).toFixed(2); return c ? `<span class="bil" style="--c:var(--${c})">${t}</span>` : `<span class="mon${v === 500 || v === 200 ? ' mon--dos' : ''}">${t}</span>`; };
  // Cajón de dinero: cerrado, o abierto con sus billetes
  const cajon = (abierto) => `<svg class="cajon" viewBox="0 0 330 210" aria-hidden="true">${abierto ? '<rect x="66" y="26" width="86" height="60" rx="7" fill="var(--placa-violeta)"/><rect x="122" y="14" width="86" height="60" rx="7" fill="var(--cobalto)"/><rect x="178" y="26" width="86" height="60" rx="7" fill="var(--placa-verde)"/><rect x="24" y="70" width="282" height="34" rx="10" fill="var(--grafito-profundo)"/>' : '<rect x="44" y="52" width="242" height="52" rx="12" fill="var(--anulada)"/>'}<rect x="14" y="92" width="302" height="104" rx="18" fill="var(--grafito)"/><rect x="118" y="128" width="94" height="14" rx="7" fill="var(--papel)"/><circle cx="165" cy="166" r="8" fill="var(--etiqueta)"/></svg>`;
  const cabecera = () => E.sinRed ? `<header class="cab cab--no" role="status"><p><b>Sin internet, puedes cerrar igual</b>Caja 2, Lucía Vargas</p></header>` : `<header class="cab"><p><b>Caja 2, Centro</b>Lucía Vargas</p><span class="red" role="status"><i></i>En línea</span></header>`;

  // ---------- Camino: a la izquierda, lo hecho, el paso de ahora y lo que falta, como en la venta ----------
  const PASOS = { contar: ['Efectivo', MEDIOS_ICONO()], otros: ['Otros pagos', ICONOS.recibo], revisar: ['Resultado', ICONOS.reportes], firma: ['Firma', ICONOS.perfiles] };
  function MEDIOS_ICONO() { return '<rect x="5" y="13" width="38" height="22" rx="2"/><circle cx="24" cy="24" r="6"/>'; }
  const ORDEN = () => E.flujo === 'cerrar' ? ['contar', 'otros', 'revisar', 'firma'] : ['contar', 'firma'];
  const TITULO = { abrir: 'Abrir caja', cerrar: 'Cerrar caja', sacar: 'Sacar dinero', poner: 'Poner dinero' };
  function camino() {
    if (E.paso === 'abierta' || E.flujo === 'sacar' || E.flujo === 'poner') return `<aside class="cami" aria-label="Movimientos de hoy"><h2>Hoy</h2><ul class="movs"><li><span>Con lo que abriste<small>09:02</small></span><b>${S(FONDO)}</b></li>${E.movs.map(([n, h, c]) => `<li><span>${n}<small>${h}</small></span><b>${c < 0 ? 'Salió' : 'Entró'} ${S(Math.abs(c))}</b></li>`).join('')}</ul></aside>`;
    const xs = ORDEN(), va = E.paso === 'listo' ? xs.length : xs.indexOf(E.paso);
    const hecho = { contar: S(contado()), otros: S(['tar', 'qr', 'tra'].reduce((s, m) => s + hayDe(m), 0)), revisar: descuadra() ? `${difTotal() < 0 ? 'Faltan' : 'Sobran'} ${S(Math.abs(difTotal()))}` : 'Todo cuadra', firma: nombre(JEFA.n) };
    return `<aside class="cami" aria-label="${TITULO[E.flujo]}"><h2>${TITULO[E.flujo]}</h2><div class="pap">${xs.slice(0, va).map((p) => `<button class="pap__p" type="button" data-paso="${p}"${E.paso === 'listo' ? ' disabled' : ''}>${linea(ICONOS.listo)}<span class="pap__l"><span>${PASOS[p][0]}</span><em>${hecho[p]}</em></span></button>`).join('')}</div>
      <ol>${xs.slice(va).map((p, i) => `<li${i ? '' : ' class="ahora" aria-current="step"'}>${i ? `<span>${linea(PASOS[p][1])}${PASOS[p][0]}</span>` : `${linea(PASOS[p][1])}<b>${PASOS[p][0]}</b>`}</li>`).join('')}</ol>
      <div class="tot"><span>Contaste</span><b><small>S/</small>${cifra(contado())}</b></div></aside>`;
  }

  // ---------- Pasos ----------
  const PANTALLAS = {
    cerrada: () => `<div class="centro">${cajon()}<h1>La caja está cerrada</h1><p class="baja">El sábado quedaron ${S(FONDO)}.</p>${boton('Abrir caja', 'abrir', 'btn--pri sigue" style="margin:0')}</div>`,
    olvido: () => `<div class="centro">${cajon(true)}<h1>Falta cerrar la caja del sábado</h1><p class="baja">Ciérrala para empezar a vender hoy.</p>${boton('Cerrar caja', 'cerrar', 'btn--pri sigue" style="margin:0')}</div>`,
    abierta: () => `${E.aviso ? `<p class="hecho" role="status">${linea(ICONOS.listo)}${E.aviso}</p>` : ''}<h1>Mi caja</h1><div class="hace"><button type="button" data-acc="sacar">${dibujoMano(-1)}Sacar dinero</button><button type="button" data-acc="poner">${dibujoMano(1)}Poner dinero</button><button type="button" data-acc="cerrar">${cajon().replace('class="cajon"', '')}Cerrar caja</button></div>${acts('', sigue('Volver a vender', 'vender'))}`,
    contar: () => `<h1>Cuenta el efectivo</h1><div class="dosc"><div class="campo" style="min-height:0"><div class="dinero" style="flex:1" role="group" aria-label="Billetes y monedas" aria-describedby="falta-dinero" data-campo="dinero">${DINERO.map((d) => `${d[0] === 500 ? '<span class="hueco"></span>' : ''}<button type="button" data-foco="${d[0]}" aria-pressed="${E.foco === d[0]}" aria-label="${d[1] ? 'Billetes' : 'Monedas'} de ${soles(d[0])}, ${E.hay[d[0]] || 0}">${pieza(d)}<b${E.hay[d[0]] ? '' : ' class="nada"'}>${E.hay[d[0]] || 0}</b></button>`).join('')}</div>${aviso('dinero')}</div>${teclado(true)}</div>${acts(boton('Cancelar', 'salir'), sigue('Seguir', 'contado'))}`,
    otros: () => `<h1>¿Coinciden estos pagos?</h1><div class="${E.medio ? 'dosc' : ''}"><div class="otros">${['tar', 'qr', 'tra'].map((m) => `<div class="otro${E.medio === m ? ' otro--va' : ''}" style="--c:var(--${MEDIOS[m][1]})"><div class="otro__a">${dibujoMedio(m)}<span>${MEDIOS[m][0]}<small>${plural(VENTAS[m], 'venta', 'ventas')}</small></span><b>${S(DIA[m])}</b></div>${grupo(m, MEDIOS[m][0], ['Coincide', 'Otro monto'], E.otros[m]).replace('>Otro monto<', E.otros[m] === 'Otro monto' ? `>Hay ${S(hayDe(m))}<` : '>Otro monto<')}</div>`).join('')}</div>${E.medio ? teclado() : ''}</div>${acts('', sigue('Seguir', 'comparado'))}`,
    revisar: () => { const t = difTotal(), mal = descuadra(), d = debe();
      return `<h1${mal && t < 0 ? ' class="mal"' : ''}>${!mal ? 'Todo cuadra' : !t ? 'Los pagos están cruzados' : `${t < 0 ? 'Faltan' : 'Sobran'} ${S(Math.abs(t))}`}</h1>
        <div class="res" role="table" aria-label="Resultado"><div class="cab-r" role="row"><span role="columnheader">Pago</span><span role="columnheader">Debe haber</span><span role="columnheader">Hay</span><span role="columnheader">Diferencia</span></div>${Object.keys(DIA).map((m) => `<div role="row"><span role="cell">${MEDIOS[m][0]}</span><span role="cell">${S(d[m])}</span><span role="cell">${S(hayDe(m))}</span><span role="cell" class="${dif(m) ? 'mal' : 'bien'}">${dif(m) ? `${dif(m) < 0 ? 'Faltan' : 'Sobran'} ${S(Math.abs(dif(m)))}` : 'Cuadra'}</span></div>`).join('')}</div>
        ${mal ? grupo('por', '¿Qué pasó?', MOTIVOS.cerrar, E.por) : ''}${acts(mal ? boton('Contar de nuevo', 'recontar') : '', sigue('Pedir la firma', 'a-firma'))}`; },
    mover: () => `<h1>¿Cuánto ${E.flujo === 'sacar' ? 'sacas' : 'pones'}?</h1><div class="dosc"><div class="saca"><div class="campo"><div class="monto" data-campo="monto" aria-describedby="falta-monto" tabindex="-1"><b data-monto>${nbsp(`S/ ${monto(Number(E.teclas || 0))}`)}</b></div>${aviso('monto')}</div>${grupo('por', '¿Para qué?', MOTIVOS[E.flujo], E.por)}</div>${teclado()}</div>${acts(boton('Cancelar', 'salir'), sigue(E.flujo === 'sacar' ? 'Pedir la firma' : 'Poner dinero', E.flujo === 'sacar' ? 'a-firma' : 'movido'))}`,
    firma: () => { const t = difTotal(), n = contado();
      const baja = E.flujo === 'sacar' ? `Para sacar ${S(monto1())}. ${E.por}.` : E.flujo === 'abrir' ? n === FONDO ? `Para abrir la caja con ${S(n)}.` : `Quedaron ${S(FONDO)} y ahora hay ${S(n)}.` : !descuadra() ? 'Para cerrar la caja. Todo cuadra.' : `Para cerrar la caja. ${t < 0 ? 'Faltan' : 'Sobran'} ${S(Math.abs(t))}.`;
      return `<h1>${nombre(JEFA.n)}, pon tu PIN</h1><p class="baja">${baja}</p><div class="dosc"><div class="solo">${fotocheck(JEFA.n, '', 'foto--xl')}${puntos(E.pin.length, E.fallos && !E.pin)}<p class="pide" role="alert">${E.fallos && !E.pin ? `PIN incorrecto. ${E.fallos === 4 ? 'Queda 1 intento' : `Quedan ${5 - E.fallos} intentos`}.` : ''}</p></div>${teclado()}</div>${acts(boton('Volver', 'atras'), boton(`${linea(ICONOS.escanear)}Escanear fotocheck`, 'firmado'))}`; },
    listo: () => E.flujo === 'abrir'
      ? `<div class="centro">${cajon(true)}<h1>Caja abierta</h1><p class="baja">Empiezas con ${S(contado())}.</p>${boton('Empezar a vender', 'vender', 'btn--pri sigue" style="margin:0')}</div>`
      : `<h1>${E.sinRed ? 'Cierre guardado' : 'Caja cerrada'}</h1>${E.sinRed ? '<p class="baja">Queda por confirmar hasta que vuelva internet.</p>' : ''}<div class="final"><div class="entrega"><p>Entrega a ${nombre(JEFA.n)}<b>${S(contado() - FONDO)}</b></p><p>Deja en la caja<b>${S(FONDO)}</b></p></div>${cajon(true)}</div>${acts(boton('Imprimir el cierre', 'imprimir'), sigue('Terminar', 'terminar'))}`,
  };
  function dibujoMano(s) { return `<svg viewBox="0 0 150 130" aria-hidden="true"><rect x="26" y="${s < 0 ? 8 : 58}" width="98" height="58" rx="8" fill="var(--placa-verde)"/><circle cx="75" cy="${s < 0 ? 37 : 87}" r="15" fill="var(--placa-verde-suave)"/><path d="${s < 0 ? 'M75 122V84M57 100L75 82L93 100' : 'M75 6V46M57 30L75 48L93 30'}" fill="none" stroke="var(--grafito)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
  const clave = () => (E.flujo === 'sacar' || E.flujo === 'poner') && E.paso === 'contar' ? 'mover' : E.paso;
  const DLG = () => `<div class="scrim"><div class="dialog" role="dialog" aria-modal="true" aria-label="Venta sin terminar"><h2>Hay una venta sin terminar</h2><p>Termínala o bórrala para cerrar la caja.</p><div class="dialog__acts">${boton('Ir a la venta', 'vender', 'btn--pri')}${boton('Volver', 'cerrar-dlg')}</div></div></div>`;

  function pintar(enfocar) {
    const conCamino = !['cerrada', 'olvido'].includes(E.paso);
    pantalla.innerHTML = `${cabecera()}<div class="cuerpo">${conCamino ? camino() : ''}<main class="esc2">${PANTALLAS[clave()]()}</main></div>${E.dlg ? DLG() : ''}`;
    if (E.marcas) faltan().forEach(([id, t]) => senalar(id, t));
    if (E.dlg) $('.dialog .btn').focus({ focusVisible: false });
    else if (enfocar === true) { const h = $('h1', pantalla); h.tabIndex = -1; h.focus({ focusVisible: false }); }
    else if (enfocar) { const x = $(enfocar); if (x) x.focus({ focusVisible: false }); }
  }
  // Lo que falta en el paso de ahora (RNF-29)
  function faltan() {
    const p = clave(), por = ['por', E.por ? '' : 'Elige un motivo.'];
    if (p === 'contar') return [['dinero', contado() ? '' : 'Escribe cuántos billetes y monedas hay.']];
    if (p === 'otros') return ['tar', 'qr', 'tra'].map((m) => [m, !E.otros[m] ? 'Elige una opción.' : E.otros[m] === 'Otro monto' && !E.dice[m] ? 'Escribe el monto con el teclado.' : '']);
    if (p === 'revisar') return descuadra() ? [por] : [];
    if (p === 'mover') return [['monto', !monto1() ? 'Escribe el monto.' : E.flujo === 'sacar' && monto1() > debe().efe ? 'No hay tanto dinero en la caja.' : ''], por];
    return [];
  }
  const completo = () => {
    E.marcas = true;
    const xs = faltan(), mal = xs.find(([, t]) => t);
    xs.forEach(([id, t]) => senalar(id, t));
    if (mal) { const c = $(`[data-campo="${mal[0]}"]`); ($('input, button', c) || c).focus(); }
    return !mal;
  };
  const irA = (paso, mas = {}) => { Object.assign(E, { paso, marcas: false, pin: '', fallos: 0, medio: '', aviso: '' }, mas); if (paso === 'otros') E.medio = ['tar', 'qr', 'tra'].find((m) => E.otros[m] === 'Otro monto') || ''; pintar(true); };
  const empezar = (flujo) => irA('contar', { flujo, hay: {}, otros: {}, dice: {}, por: '', teclas: '', foco: 20000 });
  const movido = () => { const s = E.flujo === 'sacar' ? -1 : 1, m = monto1(); E.movs.push([E.por, '16:40', s * m]); irA('abierta', { flujo: '', aviso: `${s < 0 ? 'Salieron' : 'Entraron'} ${S(m)}.` }); };
  const firmado = () => E.flujo === 'sacar' ? movido() : irA('listo');
  const ACC = {
    abrir: () => empezar('abrir'), cerrar: () => empezar('cerrar'), sacar: () => empezar('sacar'), poner: () => empezar('poner'),
    salir: () => irA(E.flujo === 'abrir' ? 'cerrada' : 'abierta', { flujo: '' }),
    contado: () => { if (completo()) irA(E.flujo === 'abrir' ? 'firma' : 'otros'); },
    comparado: () => { if (completo()) irA('revisar'); },
    recontar: () => irA('contar'), 'a-firma': () => { if (completo()) irA('firma'); }, movido: () => { if (completo()) movido(); },
    atras: () => irA(E.flujo === 'cerrar' ? 'revisar' : 'contar'), firmado,
    terminar: () => irA('cerrada', { flujo: '', movs: [] }), vender: () => { location.href = 'pos-venta.html'; },
    imprimir: () => {}, 'cerrar-dlg': () => { E.dlg = false; pintar(true); },
  };
  function tecla(t) {
    const p = clave(), pon = (v, max) => t === 'b' ? v.slice(0, -1) : (v + t).replace(/^0+/, '').slice(0, max);
    if (p === 'contar') {
      if (t === 's') { const i = DINERO.findIndex(([v]) => v === E.foco); E.foco = DINERO[(i + 1) % DINERO.length][0]; E.nuevo = true; }
      else { E.hay[E.foco] = Number(pon(E.nuevo && t !== 'b' ? '' : String(E.hay[E.foco] || ''), 3)) || 0; E.nuevo = false; }
    } else if (p === 'mover' && t !== 's') E.teclas = pon(E.teclas, 5);
    else if (p === 'otros' && E.medio && t !== 's') E.dice[E.medio] = pon(E.dice[E.medio] || '', 6);
    else if (p === 'firma' && t !== 's') {
      E.pin = t === 'b' ? E.pin.slice(0, -1) : E.pin + t;
      if (E.pin.length === 6) { if (E.pin === '000000') { E.pin = ''; E.fallos = Math.min(4, E.fallos + 1); } else { firmado(); return; } }
    } else return;
    pintar(`[data-tecla="${t}"]`);
  }
  E.nuevo = true;
  pantalla.addEventListener('click', (ev) => {
    const o = ev.target;
    if (MEDIOS[o.name] && o.value === 'Otro monto' && E.medio !== o.name) { E.medio = o.name; pintar(`[name="${o.name}"]:checked`); return; }      // con dos montos distintos, se toca el que se corrige
    const b = o.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.acc) ACC[d.acc]();
    else if (d.tecla) tecla(d.tecla);
    else if (d.foco) { E.foco = Number(d.foco); E.nuevo = true; pintar(`[data-foco="${d.foco}"]`); }
    else if (d.paso) irA(d.paso);
  });
  pantalla.addEventListener('input', (ev) => {
    const { name, value } = ev.target;
    if (name === 'por') { E.por = value; if (E.marcas) senalar('por', ''); }
    else if (MEDIOS[name]) { E.otros[name] = value; E.medio = value === 'Otro monto' ? name : ['tar', 'qr', 'tra'].find((m) => E.otros[m] === 'Otro monto') || ''; pintar(`[name="${name}"]:checked`); }
  });
  document.addEventListener('keydown', (ev) => {
    if (E.dlg) { if (ev.key === 'Escape') ACC['cerrar-dlg'](); return; }
    if (/^\d$/.test(ev.key)) tecla(ev.key);
    else if (ev.key === 'Backspace') tecla('b');
    else if (ev.key === 'Enter' && clave() === 'contar' && !ev.target.closest('.acts, [data-foco], [data-paso]')) { ev.preventDefault(); tecla('s'); }
  });
  pintar();
  if (cfg.tocar) $('.sigue').click();
}
