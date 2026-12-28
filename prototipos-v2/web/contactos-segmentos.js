// Contactos y grupos (CU-24). Usa admin.js, catalogo-datos.js, leads-datos.js, leads-piezas.js, base.js, taller.js, marketing-datos.js y contactos-datos.js.
{
  const VISTAS = {
    'personas': { titulo: 'Personas' },
    'frecuentes': { tipo: 'CLIENTE_FRECUENTE', titulo: 'Personas, clientes frecuentes' },
    'filtrar': { filtro: true, titulo: 'Filtrar' },
    'filtradas': { f: { gusto: 'lap', suc: 'MIR', promo: 'si' }, titulo: 'Personas filtradas' },
    'sin-resultados': { q: 'Zoila', titulo: 'Sin resultados' },
    'vacio': { vacio: true, titulo: 'Sin contactos todavía' },
    'error': { error: true, titulo: 'No cargó' },
    'persona': { ver: 'rosa', titulo: 'Ficha de una persona' },
    'persona-nueva': { ver: 'diana', titulo: 'Ficha, recién escribió' },
    'persona-no-recogio': { ver: CONTACTOS.find((x) => x.etapa === 'vencio' && x.promo !== null && x.mail).id, titulo: 'Ficha, no recogió lo que separó' },
    'persona-no-acepta': { ver: 'gabriel', titulo: 'Ficha, no acepta promociones' },
    'dejar-de-escribir': { ver: 'rosa', dlg: ['quitar', 'promo'], titulo: 'Dejar de escribirle' },
    'corregir': { ver: 'rosa', dlg: ['corregir'], titulo: 'Corregir datos' },
    'corregir-falta': { ver: 'rosa', dlg: ['corregir'], pon: { 'c-n': '', 'c-tel': '986 304 118' }, tocar: true, titulo: 'Corregir, datos mal puestos' },
    'borrar-datos': { ver: 'rosa', dlg: ['borrar'], titulo: 'Borrar sus datos' },
    'borrar-datos-falta': { ver: 'rosa', dlg: ['borrar'], tocar: true, titulo: 'Borrar sus datos, falta el motivo' },
    'grupos': { tab: 'g', titulo: 'Grupos' },
    'grupos-vacio': { tab: 'g', vacio: true, titulo: 'Sin grupos todavía' },
    'grupo': { tab: 'g', ver: 'iphone', titulo: 'Ficha de un grupo' },
    'grupo-lista': { tab: 'g', ver: 'sorteo', titulo: 'Ficha de una lista fija' },
    'grupo-sin-usar': { tab: 'g', ver: 'audio', titulo: 'Ficha, grupo sin usar' },
    'eliminar-grupo': { tab: 'g', ver: 'iphone', dlg: ['eliminar'], titulo: 'Eliminar un grupo' },
    'grupo-nuevo': { tab: 'g', editar: '', titulo: 'Grupo nuevo, ejemplos' },
    'grupo-nuevo-ejemplo': { tab: 'g', editar: '', ej: 0, titulo: 'Grupo nuevo, ejemplo elegido' },
    'grupo-nuevo-condiciones': { tab: 'g', editar: '', pon: { nombre: 'Vuelta a clases', modo: 'sola', r: { gusto: ['lap', 'mon'], escribio: '30', compro: 'nunca' } }, titulo: 'Grupo nuevo, con condiciones' },
    'grupo-nuevo-falta': { tab: 'g', editar: '', guardar: true, titulo: 'Grupo nuevo, faltan datos' },
    'grupo-nuevo-nadie': { tab: 'g', editar: '', pon: { nombre: 'Frecuentes que nunca compraron', modo: 'sola', r: { tipo: ['CLIENTE_FRECUENTE'], compro: 'nunca' } }, guardar: true, titulo: 'Grupo nuevo, nadie cumple' },
    'grupo-nuevo-lista': { tab: 'g', editar: '', pon: { nombre: 'Invitados a la apertura', modo: 'fija', ids: ['rosa', 'luis', 'carmen'] }, busca: 'ma', titulo: 'Grupo nuevo, lista fija' },
    'grupo-editar': { tab: 'g', editar: 'laptops', titulo: 'Editar un grupo' },
    'enviar-lista': { tab: 'g', dlg: ['enviar', 'ausentes'], titulo: 'Enviar desde la lista de grupos' },
    'enviar': { tab: 'g', ver: 'iphone', dlg: ['enviar'], titulo: 'Enviar WhatsApp' },
    'enviar-falta': { tab: 'g', ver: 'iphone', dlg: ['enviar'], marca: { motivo: 'Otro' }, tocar: true, titulo: 'Enviar WhatsApp, falta el motivo' },
    'enviado': { tab: 'g', ver: 'laptops', dlg: ['enviar'], tocar: true, titulo: 'Mensaje enviado' },
    'enviar-no-aprobado': { tab: 'g', ver: 'laptops', rechazo: 'Precio especial', titulo: 'WhatsApp no aprobó el mensaje' },
    'anuncios': { tab: 'g', ver: 'audio', dlg: ['anuncios'], titulo: 'Mostrar anuncios' },
    'anuncios-falta': { tab: 'g', ver: 'audio', dlg: ['anuncios'], apaga: true, marca: { motivo: 'Otro' }, tocar: true, titulo: 'Mostrar anuncios, faltan datos' },
    'anuncios-pocas': { tab: 'g', ver: 'laptops', dlg: ['anuncios'], titulo: 'Mostrar anuncios, son muy pocas personas' },
    'anuncios-activos': { tab: 'g', ver: 'audio', dlg: ['anuncios'], tocar: true, titulo: 'Anuncios activos' },
    'detener-anuncios': { tab: 'g', ver: 'iphone', dlg: ['detener', '1'], titulo: 'Detener anuncios' },
    'solo-mirar': { sin: ['crear', 'editar', 'eliminar', 'remarketing', 'audiencias'], ver: 'rosa', titulo: 'Solo mirar, persona' },
    'solo-mirar-grupo': { sin: ['crear', 'editar', 'eliminar', 'remarketing', 'audiencias'], tab: 'g', ver: 'iphone', titulo: 'Solo mirar, grupo' },
  };
  const cfg = abrirVista(VISTAS, 'personas'), PEDIDO = new URLSearchParams(location.search).get('grupo');
  if (cfg.tab === 'g' && cfg.ver && GRUPOS.some((g) => g.id === PEDIDO)) cfg.ver = PEDIDO;      // «Ver el grupo» desde Resultados
  const YO = USUARIOS.find((x) => x.u === 'cmendoza'), MIS = permsDe(YO), PUEDE = (a) => MIS.has(`marketing.${a}`);
  (cfg.sin || []).forEach((a) => MIS.delete(`marketing.${a}`));
  $('#riel').innerHTML = riel(YO, PERFIL[YO.asig[0][0]].n, 'marketing');
  $('#riel .on').outerHTML = piezaRiel('campanas', 'Campañas', 'web-campanas.html') + piezaRiel('leads', 'Leads', 'web-leads.html') + piezaRiel('clientes', 'Contactos', 'web-contactos-segmentos.html', true) + piezaRiel('meta', 'Resultados', 'web-panel-marketing.html');

  // ---------- Lo que se está viendo ----------
  const TAM = 8, F0 = { gusto: '', etapa: '', suc: '', promo: '' };
  let TAB = cfg.tab || 'p', VER = cfg.ver || null, ED = null, TIPO = cfg.tipo || '', Q = cfg.q || '', PAG = 0, DEL = '', F = { ...F0, ...cfg.f };   // DEL = grupo cuyas personas se miran
  if (cfg.vacio) { CONTACTOS.length = 0; GRUPOS.length = 0; }
  const num = (n) => monto(n).replace(/ /g, '\u00a0'), S = (c) => soles(c).replace(/ /g, '\u00a0'), personasN = (n) => `${num(n)} ${n === 1 ? 'persona' : 'personas'}`;
  const isoHace = (d) => isoDe(HOY_C - d), cuando = (d) => { const t = fechaLarga(isoHace(d)); return d === 0 ? 'Hoy' : d === 1 ? 'Ayer' : t.endsWith('2027') ? t.slice(0, -5) : t; };
  const enFrase = (d) => d < 2 ? cuando(d).toLowerCase() : `el ${cuando(d)}`;
  const grupoDe = (id) => GRUPOS.find((g) => g.id === id), acepta = (x) => x.promo !== null, anuncia = (x) => x.anun !== null, alTope = (x) => x.semana >= TOPE_SEMANA;
  const cuenta = (xs) => ({ n: xs.length, promo: xs.filter(acepta).length, anun: xs.filter(anuncia).length, tope: xs.filter((x) => acepta(x) && alTope(x)).length, llega: xs.filter((x) => acepta(x) && !alTope(x)).length });
  // Quien no puede corregir contactos ve el número tapado
  const numero = (x) => PUEDE('editar') ? x.tel : `${x.tel.slice(0, 3)} ••• ${x.tel.slice(-3)}`;

  // ---------- Piezas de Campañas (campanas.css) ----------
  const btn = (t, d, k = 'sec', mas = '') => `<button class="btn btn--${k}${mas}" type="button" data-${d}>${t}</button>`;
  const dib = (d, q) => `<span class="crono__i" style="--q:var(${q})">${linea(d)}</span>`;
  const dat = (i, k, v) => `<div><span data-ico>${linea(ICONOS[i])}</span><dt>${k}</dt><dd>${v}</dd></div>`;
  const heroe = (t, nota) => `<div class="codigo heroe"><h2 class="codigo__label">${t}</h2><p class="codigo__nota">${nota}</p></div>`;
  const titulo = (n, volver, mas, acts) => `<header class="head"><button class="bola bola--lisa" type="button" data-volver aria-label="Volver a ${volver}">${linea(ICONOS.atras)}</button><h1 id="titulo">${n}</h1>${mas}<div class="ct-acts">${acts}</div></header>`;
  const menuMas = (xs) => xs.length ? `<details class="mas ct-mas"><summary class="bola" aria-label="Más opciones">${linea(ICONOS.opciones)}</summary><div class="flota">${xs.map(([i, t, d, c = '']) => `<button type="button" data-${d}${c && ` class="${c}"`}>${linea(ICONOS[i])}${t}</button>`).join('')}</div></details>` : '';
  const elige = (id, t, todos, xs, v) => `<label class="campo"><span class="campo__label">${t}</span><span class="sel"><select id="${id}"><option value="">${todos}</option>${xs.map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${n}</option>`).join('')}</select></span></label>`;
  const pestanas = () => `<div class="segmentos" role="group" aria-label="Qué ver">${[['p', 'Personas'], ['g', 'Grupos']].map(([k, n]) => `<button type="button" data-tab="${k}"${k === TAB ? ' aria-current="true"' : ''}>${n}</button>`).join('')}</div>`;
  const fallo = (que) => `<section class="panel" role="alert">${vacio('sinRed', `No se pudieron cargar ${que}`, 'Revisa la conexión y vuelve a intentarlo.', btn('Reintentar', 'reintentar', 'pri')).replace('bola--suave', 'bola--falla')}</section>`;

  // ---------- Personas ----------
  const base = () => { const g = DEL && grupoDe(DEL), q = norm(Q.trim()), t = q.replace(/\s/g, ''); return (g ? delGrupo(g) : CONTACTOS).filter((x) => (!F.gusto || x.gustos.some((e) => gustoDe(e.p) === F.gusto)) && (!F.etapa || x.etapa === F.etapa) && (!F.suc || x.suc === F.suc) && (!F.promo || acepta(x) === (F.promo === 'si'))
    && (!q || norm(x.n).includes(q) || (/^\d+$/.test(t) && PUEDE('editar') && x.tel.replace(/\s/g, '').includes(t)) || x.gustos.some((e) => norm(e.p.n).includes(q)))); };
  const filtrado = () => Object.values(F).some(Boolean);
  const dos = (b, s) => `<span class="ct-dos"><b>${b}</b><small>${s}</small></span>`, atiende = (x) => x.vend || 'El bot';
  const filaP = (x) => `<li class="table__row fila"><div class="ct-quien"><span class="con-sello">${ico(x.gustos[0].p.cat, 'ico--m')}${sello(x.canal)}</span><div><b><button type="button" data-persona="${x.id}">${x.n}</button></b><small>${numero(x)}</small></div></div>
    <span><span class="pildora">${TIPOS[x.tipo][0]}</span></span>${dos(ETAPAS[x.etapa], x.gustos[0].p.n)}${x.compra !== null ? dos(`<span class="sr">Última compra: </span>${x.h.find((e) => e.que === 'compra').p.n}`, cuando(x.compra)) : '<span class="ct-dos"><small>Sin compras</small></span>'}${dos(`<span class="sr">Atiende </span>${atiende(x)}`, SUCURSALES[x.suc])}</li>`;
  const tipos = (xs) => [['', ['', 'Todos'], xs.length], ...Object.entries(TIPOS).map(([k, t]) => [k, t, xs.filter((x) => x.tipo === k).length])].map(([k, t, n]) => `<button type="button" data-tipo="${k}"${k === TIPO ? ' aria-current="true"' : ''}>${t[1]} <b>${num(n)}</b></button>`).join('');
  function tabla(xs) {
    if (cfg.error) return fallo('los contactos');
    if (cfg.vacio) return `<section class="panel">${vacio('clientes', 'Todavía no hay contactos', 'Cada persona que te escriba o compre aparecerá aquí.', '<a class="btn btn--pri" href="web-campanas.html?vista=nueva">Crear campaña</a>')}</section>`;
    const ys = xs.filter((x) => !TIPO || x.tipo === TIPO).sort((a, b) => a.ult - b.ult); PAG = Math.min(PAG, Math.max(0, Math.ceil(ys.length / TAM) - 1));
    if (!ys.length) return `<section class="panel">${vacio('buscar', Q ? `No hay nadie con «${esc(Q)}»` : 'Nadie cumple con esto', Q ? 'Revisa cómo está escrito o quita los filtros.' : 'Prueba con otro filtro.', btn('Ver a todos', 'limpiar', 'pri'))}</section>`;
    const p = pagina(ys, PAG, TAM);
    return `<div class="table ct-tabla"><div class="table__row table__row--head" aria-hidden="true"><span>Persona</span><span>Tipo</span><span>En qué quedó</span><span>Última compra</span><span>Vendedor</span></div><ul>${p.filas.map(filaP).join('')}</ul></div><footer class="foot"><span>${personasN(ys.length)}</span>${p.pie}</footer>`;
  }
  const filtro = () => `<details class="filtro${filtrado() ? ' filtro--con' : ''}" id="filtro"><summary class="bola" aria-label="Filtrar">${linea(ICONOS.filtrar)}</summary><div class="flota" role="search" aria-label="Filtros de personas">
    ${elige('f-gusto', 'Le interesa', 'Cualquier producto', Object.entries(GUSTOS), F.gusto)}${elige('f-etapa', 'En qué quedó', 'Todos', Object.entries(ETAPAS), F.etapa)}${elige('f-suc', 'Sucursal', 'Todas', Object.entries(SUCURSALES), F.suc)}${elige('f-promo', 'Promociones', 'Todos', [['si', 'Acepta'], ['no', 'No acepta']], F.promo)}
    <button class="btn btn--sec" type="button" data-limpiar id="f-limpiar"${filtrado() ? '' : ' hidden'}>Limpiar filtros</button></div></details>`;
  const puesto = () => [DEL && grupoDe(DEL).n, F.gusto && GUSTOS[F.gusto], F.etapa && ETAPAS[F.etapa], F.suc && SUCURSALES[F.suc], F.promo && (F.promo === 'si' ? 'Acepta promociones' : 'No acepta promociones')].filter(Boolean).join(', ');
  const quePuesto = () => puesto() ? `<span>${puesto()}</span><button class="link" type="button" data-limpiar>Quitar</button>` : '';
  function personas() {
    const xs = cfg.error ? [] : base();
    return `<header class="head"><h1>Contactos</h1>${pestanas()}<label class="search">${linea(ICONOS.buscar)}<span class="sr">Buscar persona</span><input id="q" type="search" placeholder="Escribe nombre${PUEDE('editar') ? ', teléfono' : ''} o producto" autocomplete="off" value="${esc(Q)}"></label></header>
      ${cfg.error || cfg.vacio ? '' : `<div class="ct-barra"><div class="segmentos" role="group" aria-label="Tipo de persona" id="tipos">${tipos(xs)}</div><p class="ct-puesto" id="puesto">${quePuesto()}</p>${filtro()}</div>`}<div id="cuerpo">${tabla(xs)}</div>`;
  }
  // Al buscar o filtrar cambia todo menos el buscador y el filtro: así no se pierde el cursor
  function alFiltrar() { const xs = base(); $('#cuerpo').innerHTML = tabla(xs); $('#tipos').innerHTML = tipos(xs); $('#puesto').innerHTML = quePuesto(); $('#filtro').classList.toggle('filtro--con', filtrado()); $('#f-limpiar').hidden = !filtrado(); }

  // ---------- Ficha de una persona ----------
  const PASO = { lead: ['leads', (e) => `Escribió por ${CANALES[e.canal][0]}`], sep: ['catalogo', () => 'Separó'], compra: ['vender', () => 'Compró'] };
  function historia(x) {
    const hs = x.h.map((e) => ({ d: e.d, i: PASO[e.que][0], t: PASO[e.que][1](e), s: e.que === 'lead' ? [e.p.n, CAMPANAS[e.camp]].filter(Boolean).join(', ') : e.que === 'sep' ? `${e.p.n}, ${e.hasta < 0 ? `venció ${enFrase(-e.hasta)}` : `recoge hasta el ${cuando(-e.hasta)}`}` : `${e.p.n}, ${S(e.monto)}` }));
    if (x.deja !== null) hs.push({ d: x.deja, i: 'cerrar', t: 'Dejó de aceptar promociones', s: '' });
    return hs.sort((a, b) => a.d - b.d);
  }
  const permiso = (x, k, t, no) => { const d = x[k], si = d !== null; return PUEDE('editar') && si ? tog(t, true, `data-permiso="${k}"`, `Aceptó ${enFrase(d)}`) : `<div class="perm"><span>${t}<small>${si ? `Aceptó ${enFrase(d)}` : no}</small></span>${si ? `<span class="ct-si">${linea(ICONOS.listo)}Sí</span>` : '<span class="ct-no">No</span>'}</div>`; };
  // Las conversaciones de ejemplo están en Leads; las personas inventadas aquí abren la lista
  const chat = (x) => LEADS.some((l) => l.id === x.id) ? `web-leads.html?vista=lead&lead=${x.id}&yo=${YO.u}` : 'web-leads.html';
  // Documento y correo, solo para quien puede corregirlos
  const datosDe = (x) => PUEDE('editar') ? [x.doc && `${x.doc.length > 8 ? 'RUC' : 'DNI'} ${x.doc}`, x.mail].filter(Boolean) : [];
  function persona(x) {
    const sep = ['separo', 'vencio'].includes(x.etapa) ? x.sep : null, gusta = x.gustos.filter((e) => !sep || e.p.id !== sep.p.id).slice(0, sep ? 2 : 3), hs = historia(x), no = x.deja !== null ? `Lo quitó ${enFrase(x.deja)}` : 'Puede aceptar cuando vuelva a escribir';
    return `${titulo(x.n, 'Personas', `<span class="pildora">${TIPOS[x.tipo][0]}</span>`, `${PUEDE('editar') ? btn('Corregir datos', 'corregir') : ''}<a class="btn btn--pri" href="${chat(x)}">Abrir conversación</a>${PUEDE('editar') ? menuMas([['recibo', 'Descargar sus datos', 'descargar'], ...(PUEDE('eliminar') ? [['eliminar', 'Borrar sus datos', 'borrar', 'btn--rojo']] : [])]) : ''}`)}
      <div class="panel ct-ficha"><div class="ident">${heroe(numero(x), `${sello(x.canal)}<span>${datosDe(x).join('<br>') || CANALES[x.canal][0]}</span>`)}<dl class="datos">${dat('persona', `Atiende en ${SUCURSALES[x.suc]}`, atiende(x))}${dat('meta', 'En qué quedó', ETAPAS[x.etapa])}${dat('vender', 'Compras en 12 meses', x.n12 ? S(x.monto) : 'Ninguna')}</dl></div>
      <div class="dbody"><section class="bloque">${sep ? `<h2 id="t-sep">Lo que separó</h2><div class="ct-sep">${ico(sep.p.cat)}<div><b>${sep.p.n}</b><small>Adelantó ${S(sep.adel)}</small></div><div class="ct-n"><small>${sep.hasta < 0 ? 'Venció' : 'Recoge hasta'}</small><b>${cuando(-sep.hasta)}</b></div></div>` : ''}
        ${gusta.length ? `<h2>Le interesa</h2><ul class="ct-gustos">${gusta.map((e) => `<li>${ico(e.p.cat)}<b>${e.p.n}</b></li>`).join('')}</ul>` : ''}
        <h2 id="t-acepta">Qué acepta recibir</h2><div role="group" aria-labelledby="t-acepta" class="ct-permisos">${permiso(x, 'promo', 'Promociones por WhatsApp', no)}${permiso(x, 'anun', 'Anuncios en Meta y TikTok', no)}</div></section>
      <section class="bloque" aria-labelledby="t-hist"><h2 id="t-hist">Su historia</h2><ol class="ct-hist" tabindex="0" aria-labelledby="t-hist">${hs.map((h) => `<li><span class="ct-p">${linea(ICONOS[h.i])}</span><div><b>${h.t}</b>${h.s && `<small>${h.s}</small>`}</div><time>${cuando(h.d)}</time></li>`).join('')}</ol></section></div></div>`;
  }

  // ---------- Grupos ----------
  const reglas = (r) => [r.tipo.length && ['persona', r.tipo.map((k) => TIPOS[k][1])], r.gusto.length && ['catalogo', r.gusto.map((k) => GUSTOS[k])], r.marca && ['catalogo', [r.marca]], r.etapa.length && ['meta', r.etapa.map((k) => ETAPAS[k])], r.escribio && ['leads', [`Escribió ${ESCRIBIO[r.escribio][0].toLowerCase()}`]], r.compro && ['vender', [COMPRO[r.compro][0]]], r.suc && ['tienda', [SUCURSALES[r.suc]]]].filter(Boolean);
  const oLista = (xs) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} o ${xs[xs.length - 1]}`;
  // En la lista van las dos primeras condiciones; la ficha las muestra todas
  const resumen = (g) => g.ids ? 'Lista fija' : reglas(g.r).slice(0, 2).map(([, t], i) => i && !MARCAS_C.includes(t[0]) && !Object.values(SUCURSALES).includes(t[0]) ? oLista(t).replace(/^./, (l) => l.toLowerCase()) : oLista(t)).join(', ');
  const usosDe = (id) => USOS.filter((u) => u.g === id).sort((a, b) => a.d - b.d || b.id - a.id);
  const crear = () => btn('Grupo nuevo', 'nuevo', 'pri');
  function filaG(g, tope) {
    const c = cuenta(delGrupo(g)), u = usosDe(g.id)[0];
    return `<li class="crono__f"><div class="crono__q">${dib(g.ico, g.q)}<div><b><button type="button" data-grupo="${g.id}">${g.n}</button></b><small>${resumen(g)}</small></div></div><div class="crono__b ct-b"><div class="ct-pista"><span class="barra" style="--q:var(${g.q});--va:${c.n ? c.promo / c.n * 100 : 0}%;width:${Math.max(6, c.n / tope * 100)}%"></span></div>
      <div class="ct-n"><b>${personasN(c.n)}</b><small>${num(c.promo)} aceptan</small></div><div class="ct-n"><b>${u ? cuando(u.d) : 'Sin usar'}</b>${u ? `<small>${u.tipo === 'wsp' ? 'WhatsApp' : 'Anuncios'}</small>` : ''}</div>${PUEDE('remarketing') ? btn('Enviar', `enviar="${g.id}" aria-label="Enviar WhatsApp a ${g.n}"`) : '<i></i>'}</div></li>`;
  }
  function grupos() {
    const tope = Math.max(...GRUPOS.map((g) => delGrupo(g).length));
    return `<header class="head"><h1>Contactos</h1>${pestanas()}<div class="ct-acts">${PUEDE('crear') && GRUPOS.length ? crear() : ''}</div></header>${cfg.error ? fallo('los grupos')
      : !GRUPOS.length ? `<section class="panel">${vacio('clientes', 'Todavía no hay grupos', 'Junta a personas parecidas para escribirles con una promoción.', PUEDE('crear') ? crear() : '')}</section>`
      : `<div class="panel crono ct-crono"><div class="ct-cab" aria-hidden="true"><span>Grupo</span><span>La parte pintada acepta promociones</span><span>Personas</span><span>Último uso</span><i></i></div><ul id="filas">${GRUPOS.map((g) => filaG(g, tope)).join('')}</ul></div>`}`;
  }
  function grupoFicha(g) {
    const c = cuenta(delGrupo(g)), us = usosDe(g.id), enTodas = us.filter((u) => u.activo).flatMap((u) => u.redes).length > 1, mal = cfg.rechazo && !D_ENVIO;
    const uso = (u) => `<li class="utm__row"><b>${u.tipo === 'wsp' ? sello('wsp') : `<span class="ct-p">${linea(ICONOS.imagen)}</span>`}<span>${u.n}<small>${u.activo ? 'Activos desde ' : ''}${u.activo ? enFrase(u.d) : cuando(u.d)}</small></span></b><span>${num(u.personas)}</span><span>${num(u.escribio)}</span><span>${num(u.compro)}</span>${u.activo && PUEDE('audiencias') ? btn('Detener', `detener="${u.id}"`) : '<i></i>'}</li>`;
    return `${titulo(g.n, 'Grupos', '', `${PUEDE('audiencias') && !enTodas ? btn('Mostrar anuncios', 'anuncios') : ''}${PUEDE('remarketing') ? btn('Enviar WhatsApp', 'enviar', 'pri') : ''}${menuMas([...(PUEDE('editar') ? [['editar', 'Editar grupo', 'editar']] : []), ...(PUEDE('eliminar') ? [['eliminar', 'Eliminar grupo', 'eliminar', 'btn--rojo']] : [])])}`)}
      ${mal ? `<div class="banner banner--falla" role="alert">${linea(ICONOS.cerrar)}<span>WhatsApp no aprobó «${cfg.rechazo}». No se envió a nadie.</span>${btn('Elegir otro mensaje', 'enviar')}</div>` : ''}
      <div class="panel ct-ficha"><div class="ident">${heroe(personasN(c.n), g.ids ? 'Lista fija, no cambia sola' : 'Se llena solo cada día')}<dl class="datos">${dat('leads', 'Aceptan promociones', num(c.promo))}${dat('imagen', 'Aceptan anuncios', num(c.anun))}${dat('hora', `Con ${TOPE_SEMANA} mensajes esta semana`, num(c.tope))}</dl></div>
      <div class="dbody ct-dbody"><section class="bloque" aria-labelledby="t-quien"><h2 id="t-quien">Quiénes son</h2><ul class="ct-reglas">${g.ids ? `<li><span class="ct-p">${linea(ICONOS.persona)}</span>Elegidas una por una</li>` : reglas(g.r).map(([i, t]) => `<li><span class="ct-p">${linea(ICONOS[i])}</span>${oLista(t)}</li>`).join('')}</ul><div>${btn('Ver personas', 'personas')}</div></section>
      <section class="bloque" aria-labelledby="t-uso"><h2 id="t-uso">Lo que se les envió</h2>${us.length ? `<div class="ct-usos"><div class="utm__row utm__row--head" aria-hidden="true"><span>Envío</span><span>Llegó a</span><span>Escribieron</span><span>Compraron</span><i></i></div><ul>${us.map(uso).join('')}</ul></div>` : '<p class="ct-nada">Todavía no les has escrito ni mostrado anuncios.</p>'}</section></div></div>`;
  }

  // ---------- Grupo nuevo o editar ----------
  const varios = (id, t, xs, v) => `<fieldset class="campo" data-campo="${id}"><legend class="campo__label">${t}</legend><div class="chips">${xs.map(([k, n]) => `<label><input type="checkbox" data-regla="${id}" value="${k}"${v.includes(k) ? ' checked' : ''}>${n}</label>`).join('')}</div></fieldset>`;
  const delForm = () => ED.fija ? CONTACTOS.filter((x) => ED.ids.includes(x.id)) : CONTACTOS.filter((x) => cumple(ED.r, x));
  const hayRegla = () => reglas(ED.r).length > 0;
  function abrirForm(id, pon = {}) { const g = id ? grupoDe(id) : null; ED = { id, nombre: g ? g.n : '', modo: g ? (g.ids ? 'fija' : 'sola') : 'ej', ej: null, ids: g && g.ids ? [...g.ids] : [], busca: '', ...pon, r: g && g.r ? { ...g.r, tipo: [...g.r.tipo], gusto: [...g.r.gusto], etapa: [...g.r.etapa] } : regla0(pon.r) }; ED.fija = ED.modo === 'fija'; }
  const libres = () => EJEMPLOS.filter((e) => !GRUPOS.some((g) => norm(g.n) === norm(e.n)));
  // Un ejemplo trae condiciones y nombre; el nombre no se pisa si ya lo escribieron
  function usarEjemplo(e) { if (!ED.nombre.trim() || EJEMPLOS.some((x) => x.n === ED.nombre)) ED.nombre = e.n; ED.ej = e; ED.r = regla0(JSON.parse(JSON.stringify(e.r))); }
  const ejemplos = () => `<fieldset class="campo" aria-describedby="falta-ej"><legend class="campo__label">Elige un ejemplo</legend><div class="ct-ejs" role="radiogroup" aria-label="Ejemplos" data-campo="ej">${libres().map((e) => `<label>${dib(e.ico, e.q)}<input type="radio" name="ej" value="${EJEMPLOS.indexOf(e)}"${ED.ej === e ? ' checked' : ''}><span><b>${e.n}</b><small>${personasN(CONTACTOS.filter((x) => cumple(regla0(e.r), x)).length)}</small></span></label>`).join('')}</div>${aviso('ej')}</fieldset>`;
  function lateral() {
    if (ED.fija ? !ED.ids.length : !hayRegla()) return `<h2 id="t-cuantas">Quiénes entran</h2><p class="ct-pista-txt">${ED.fija ? 'Busca y agrega a las personas.' : ED.modo === 'ej' ? 'Toca un ejemplo y verás a las personas.' : 'Toca una condición y verás cuántas personas la cumplen.'}</p>`;
    const xs = delForm(), c = cuenta(xs);
    return `<h2 id="t-cuantas">Quiénes entran</h2><p class="ct-cifra">${personasN(c.n)}</p>${c.n ? `<span class="ct-media"><i style="width:${c.promo / c.n * 100}%"></i></span><dl class="ct-kv"><div><dt>Aceptan promociones</dt><dd>${num(c.promo)}</dd></div><div><dt>Aceptan anuncios</dt><dd>${num(c.anun)}</dd></div></dl>${ED.fija ? '' : `<ul class="ct-nombres">${xs.slice(0, 4).map((x) => `<li>${ico(x.gustos[0].p.cat, 'ico--s')}${x.n}</li>`).join('')}</ul>`}` : ''}${ED.modo === 'ej' ? btn('Cambiar condiciones', 'afinar') : ''}`;
  }
  const hallados = () => { const q = norm(ED.busca.trim()); return q.length < 2 ? [] : CONTACTOS.filter((x) => !ED.ids.includes(x.id) && (norm(x.n).includes(q) || x.tel.replace(/\s/g, '').includes(q.replace(/\s/g, '')))).slice(0, 4); };
  const persFila = (x, d, t) => `<li>${ico(x.gustos[0].p.cat)}<span><b>${x.n}</b><small>${numero(x)}</small></span>${btn(t, `${d}="${x.id}" aria-label="${t} a ${x.n}"`)}</li>`;
  const fija = () => `<div class="ct-elige"><ul id="hallados">${hallados().map((x) => persFila(x, 'agregar', 'Agregar')).join('')}</ul>${ED.ids.length ? `<h2 class="ct-h">Ya en el grupo</h2><ul id="dentro" tabindex="0" aria-label="Ya en el grupo">${ED.ids.map((id) => persFila(CONTACTO[id], 'sacar', 'Quitar')).join('')}</ul>` : ''}</div>`;
  function form() {
    const r = ED.r, op = (v, t) => `<label><input type="radio" name="forma" value="${v}"${v === ED.modo ? ' checked' : ''}>${t}</label>`;
    return `${titulo(ED.id ? 'Editar grupo' : 'Grupo nuevo', ED.id ? grupoDe(ED.id).n : 'Grupos', '', '')}<form class="panel" id="form" novalidate><div class="fbody"><div class="fmain ct-form">
      <div class="ct-dos-col ct-arriba"><label class="campo"><span class="campo__label">Nombre</span><input type="text" id="nombre" data-campo="nombre" maxlength="40" autocomplete="off" aria-describedby="falta-nombre" value="${esc(ED.nombre)}">${aviso('nombre')}</label>
      <fieldset class="campo"><legend class="campo__label">Cómo se llena</legend><div class="segmentos ct-forma">${ED.id ? '' : op('ej', 'Con un ejemplo')}${op('sola', 'Con condiciones')}${op('fija', 'Uno por uno')}</div></fieldset></div>
      ${ED.fija ? `<div class="campo"><label class="campo__label" for="busca">Agregar personas</label><div class="search ct-busca">${linea(ICONOS.buscar)}<input id="busca" data-campo="gente" type="search" placeholder="Escribe nombre o teléfono" autocomplete="off" aria-describedby="falta-gente" value="${esc(ED.busca)}"></div>${aviso('gente')}</div><div id="fija">${fija()}</div>`
      : ED.modo === 'ej' ? ejemplos() : `<div class="ct-reglas-f" data-campo="reglas">${varios('tipo', 'Tipo de persona', Object.entries(TIPOS).map(([k, t]) => [k, t[1]]), r.tipo)}${varios('gusto', 'Le interesa', Object.entries(GUSTOS), r.gusto)}${varios('etapa', 'En qué quedó', Object.entries(ETAPAS), r.etapa)}
        <div class="ct-dos-col">${elige('marca', 'Marca', 'Cualquiera', MARCAS_C.map((m) => [m, m]), r.marca)}${elige('escribio', 'Cuándo escribió', 'Cualquier fecha', Object.entries(ESCRIBIO).map(([k, v]) => [k, v[0]]), r.escribio)}${elige('compro', 'Compras', 'Con o sin compras', Object.entries(COMPRO).map(([k, v]) => [k, v[0]]), r.compro)}${elige('suc', 'Sucursal', 'Todas', Object.entries(SUCURSALES), r.suc)}</div></div>${aviso('reglas')}`}
      <div class="fpie"><button class="btn btn--pri" type="submit">Guardar grupo</button>${btn('Cancelar', 'volver')}</div></div>
      <aside class="fcode heroe" aria-labelledby="t-cuantas" aria-live="polite" id="lateral">${lateral()}</aside></div></form>`;
  }
  function faltasGrupo() {
    const n = ED.nombre.trim(), otro = GRUPOS.find((g) => g.id !== ED.id && norm(g.n) === norm(n));
    const xs = [['nombre', !n ? 'Ponle un nombre.' : otro ? 'Ya hay un grupo con ese nombre.' : ''], ED.fija ? ['gente', ED.ids.length ? '' : 'Agrega al menos a una persona.'] : ED.modo === 'ej' ? ['ej', ED.ej ? '' : 'Elige un ejemplo.'] : ['reglas', !hayRegla() ? 'Elige al menos una condición.' : !delForm().length ? 'Nadie cumple todo esto. Quita una condición.' : '']];
    if (ED.modo === 'ej') xs.reverse();                   // el ejemplo trae el nombre: el cursor va primero a él
    return xs;
  }
  function guardarGrupo() {
    if (!sinFaltas(faltasGrupo())) return;
    const n = ED.nombre.trim(), g = ED.id ? grupoDe(ED.id) : { id: `g${GRUPOS.length}${n.length}`, q: ED.ej ? ED.ej.q : '--placa-petroleo', ico: ED.ej ? ED.ej.ico : ICONOS.clientes }, nuevo = !ED.id;
    g.n = n; if (ED.fija) { g.ids = [...ED.ids]; delete g.r; } else { g.r = ED.r; delete g.ids; }
    if (nuevo) GRUPOS.unshift(g);
    ED = null; VER = g.id; pintar('[data-volver]'); avisar(nuevo ? 'Grupo guardado.' : 'Cambios guardados.');
  }

  // ---------- Pantalla ----------
  let D_ENVIO = false;                                     // ya se envió otro mensaje: se quita el aviso de rechazo
  function pintar(foco) {
    $('#main').innerHTML = ED ? form() : VER ? (TAB === 'p' ? persona(CONTACTO[VER]) : grupoFicha(grupoDe(VER))) : TAB === 'p' ? personas() : grupos();
    if (ED) esperar($('#form [type="submit"]'), faltasGrupo, ED);
    if (foco) { const el = $(foco) || $('[data-volver]'); if (el) el.focus(); }
  }
  const avisar = (t) => { const a = $('#aviso'); a.hidden = true; a.innerHTML = `${linea(ICONOS.listo)}<span>${t}</span>`; a.getBoundingClientRect(); a.hidden = false; };      // se va solo con base.css; medirlo reinicia su tiempo

  // ---------- Ventanas ----------
  let AL = null, VOLVER = '';
  const cerrar = () => { $('#dlg').hidden = true; $('#main').inert = $('#riel').inert = false; AL = null; const el = VOLVER && $(VOLVER); if (el) el.focus(); };
  function mostrar(html, foco, alGuardar) { $('#dlg').innerHTML = html; $('#dlg').hidden = false; $('#main').inert = $('#riel').inert = true; AL = alGuardar; const el = $(foco, $('#dlg')); if (el) el.focus(); }
  const val = (id) => $(`#dlg #${id}`).value.trim(), sig = (n) => $(`#dlg input[name="${n}"]:checked`);
  // Motivos para tocar; con «Otro» se escribe
  const PORQUE = ['Promoción', 'Recordatorio', 'Que vuelvan', 'Otro'];
  const motivos = (xs, v = '') => `${grupo('motivo', 'Motivo', xs, v)}<label class="campo" id="otro-c" hidden><span class="campo__label">Cuál</span><input type="text" id="otro" data-campo="otro" maxlength="80" autocomplete="off" aria-describedby="falta-otro">${aviso('otro')}</label>`;
  const faltaMotivo = () => [['motivo', sig('motivo') ? '' : 'Elige un motivo.'], ['otro', sig('motivo') && sig('motivo').value === 'Otro' && !val('otro') ? 'Escribe el motivo.' : '']];
  const campoC = (id, t, v, max, modo) => `<label class="campo"><span class="campo__label">${t}</span><input type="text" inputmode="${modo}" id="${id}" data-campo="${id}" maxlength="${max}" autocomplete="off" aria-describedby="falta-${id}" value="${esc(v)}">${aviso(id)}</label>`;
  // Mensaje que se propone: el que va con el grupo, si WhatsApp lo aprobó y no se le envió en las últimas dos semanas
  const malo = (m) => m.mal || m.n === cfg.rechazo;
  function sugerido(g) {
    const r = g.r || regla0(), va = r.tipo.includes('INACTIVO') ? 'extranamos' : r.etapa.includes('vencio') ? 'llego' : 'especial', hace = usosDe(g.id).filter((u) => u.tipo === 'wsp' && u.d < 14).map((u) => u.n);
    const xs = MENSAJES.filter((m) => !malo(m)).sort((a, b) => (b.id === va) - (a.id === va)); return xs.find((m) => !hace.includes(m.n)) || xs[0];
  }
  const VENTANAS = {
    corregir() {
      const x = CONTACTO[VER]; VOLVER = '.head [data-corregir]';
      const lee = () => ({ n: val('c-n'), t: val('c-tel').replace(/\D/g, ''), doc: val('c-doc').replace(/\s/g, ''), mail: val('c-mail') });
      const faltas = () => { const { n, t, doc, mail } = lee(), dup = CONTACTOS.find((y) => y !== x && y.tel.replace(/\s/g, '') === t), dup2 = doc && CONTACTOS.find((y) => y !== x && y.doc === doc);
        return [['c-n', n ? '' : 'Pon su nombre.'], ['c-tel', !t ? 'Pon su celular.' : !/^9\d{8}$/.test(t) ? 'Son 9 números y empieza con 9.' : dup ? `Ese número es de ${dup.n}.` : ''],
          ['c-doc', doc && !/^(\d{8}|(10|15|17|20)\d{9})$/.test(doc) ? 'El DNI tiene 8 números y el RUC, 11.' : dup2 ? `Ese documento es de ${dup2.n}.` : ''], ['c-mail', mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) ? 'Escribe el correo completo, con @.' : '']]; };
      mostrar(caja('Corregir datos', `<label class="campo"><span class="campo__label">Nombre</span><input type="text" id="c-n" data-campo="c-n" maxlength="60" autocomplete="off" aria-describedby="falta-c-n" value="${esc(x.n)}">${aviso('c-n')}</label><label class="campo"><span class="campo__label">Celular</span><input type="text" inputmode="tel" id="c-tel" data-campo="c-tel" maxlength="15" autocomplete="off" aria-describedby="falta-c-tel" value="${x.tel}">${aviso('c-tel')}</label>${campoC('c-doc', 'DNI o RUC (opcional)', x.doc, 11, 'numeric')}${campoC('c-mail', 'Correo (opcional)', x.mail, 80, 'email')}${actos('Guardar')}`), '#c-n', () => {
        if (!sinFaltas(faltas())) return;
        const { n, t, doc, mail } = lee();
        x.n = n.replace(/\s+/g, ' '); x.tel = t.replace(/(\d{3})(?=\d)/g, '$1 '); x.doc = doc; x.mail = mail; cerrar(); pintar(VOLVER); avisar('Datos corregidos.');
      });
      esperar($('#dlg [data-ok]'), faltas);
    },
    quitar(k) {
      const x = CONTACTO[VER], p = primero(x), promo = k === 'promo'; VOLVER = `[data-permiso="${k}"]`;
      mostrar(caja(promo ? `¿Dejar de escribirle a ${p}?` : `¿Quitar a ${p} de los anuncios?`, `<p>${promo ? 'Ya no recibirá promociones.' : 'Meta y TikTok dejarán de usar su número.'} Solo ${p} puede volver a aceptar.</p>${actos(promo ? 'Dejar de escribirle' : 'Quitar')}`), '[data-ok]', () => {
        x[k] = null; if (promo) x.deja = 0; cerrar(); pintar('.head [data-corregir]'); avisar(promo ? `${p} ya no recibirá promociones.` : `${p} ya no está en los anuncios.`);
      });
    },
    borrar() {
      const x = CONTACTO[VER]; VOLVER = '.ct-mas summary';
      mostrar(caja(`¿Borrar los datos de ${primero(x)}?`, `<p>Se borran su nombre, su número y sus conversaciones. No se puede deshacer.</p>${motivos(['Lo pidió la persona', 'Número equivocado', 'Otro'])}${actos('Borrar sus datos', 'btn--falla')}`), '[name="motivo"]', () => {
        if (!sinFaltas(faltaMotivo())) return;
        const n = x.n; CONTACTOS.splice(CONTACTOS.indexOf(x), 1); GRUPOS.forEach((g) => { if (g.ids) g.ids = g.ids.filter((i) => i !== x.id); }); VER = null; cerrar(); pintar('#q'); avisar(`Se borraron los datos de ${n}.`);
      });
      esperar($('#dlg [data-ok]'), faltaMotivo);
    },
    eliminar() {
      const g = grupoDe(VER), activos = usosDe(g.id).some((u) => u.activo); VOLVER = '.ct-mas summary';
      mostrar(caja(`¿Eliminar «${g.n}»?`, `<p>${activos ? 'También se detienen sus anuncios. ' : ''}Las personas siguen en Contactos.</p>${actos('Eliminar grupo', 'btn--falla')}`), '[data-cerrar]', () => { GRUPOS.splice(GRUPOS.indexOf(g), 1); VER = null; cerrar(); pintar('[data-tab="g"]'); avisar('Grupo eliminado.'); });
    },
    detener(id) {
      const u = USOS.find((x) => x.id === Number(id)); VOLVER = `[data-detener="${id}"]`;
      mostrar(caja('¿Detener los anuncios?', `<p>${oLista(u.redes).replace(' o ', ' y ')} ${u.redes.length > 1 ? 'dejarán' : 'dejará'} de mostrarlos a ${personasN(u.personas)}.</p>${actos('Detener')}`), '[data-ok]', () => { u.activo = false; cerrar(); pintar('.head [data-anuncios]'); avisar('Anuncios detenidos.'); });
    },
    enviar(id) {
      const g = grupoDe(id || VER), xs = delGrupo(g), c = cuenta(xs), uno = xs.find((x) => acepta(x) && !alTope(x)), va = sugerido(g); VOLVER = id ? `[data-enviar="${id}"]` : '.head [data-enviar]'; let toco = false;
      const faltas = () => [['mensaje', !c.llega ? 'Esta semana nadie de este grupo puede recibirlo.' : sig('mensaje') ? '' : 'Elige un mensaje.'], ...faltaMotivo()];
      const texto = (m) => m ? `<p class="globo">${m.t.replace('{n}', uno ? primero(uno) : 'Rosa')} ${SALIDA}</p>` : '<p class="ct-pista-txt">Elige un mensaje para verlo aquí.</p>';
      mostrar(caja(`Enviar WhatsApp a «${g.n}»`, `<div class="ct-envio"><div class="ct-envio__a"><div class="campo"><span class="campo__label" id="t-mensaje">Mensaje</span><div class="ops" role="radiogroup" aria-labelledby="t-mensaje" aria-describedby="falta-mensaje" data-campo="mensaje">${MENSAJES.map((m) => `<label><input type="radio" name="mensaje" value="${m.id}"${malo(m) ? ' disabled' : m === va ? ' checked' : ''}><span>${m.n}${malo(m) ? '<small>WhatsApp no lo aprobó</small>' : ''}</span></label>`).join('')}</div>${aviso('mensaje')}</div>${motivos(PORQUE, va.m)}</div>
        <aside class="heroe ct-envio__b"><div id="vista" aria-live="polite">${texto(va)}</div><dl class="ct-kv"><div><dt>Lo recibirán</dt><dd class="ct-cifra">${num(c.llega)}</dd></div><div><dt>No aceptan promociones</dt><dd>${num(c.n - c.promo)}</dd></div><div><dt>Con ${TOPE_SEMANA} mensajes esta semana</dt><dd>${num(c.tope)}</dd></div></dl></aside></div>${actos(c.llega ? `Enviar a ${personasN(c.llega)}` : 'Enviar')}`, 'dialog--ancho'), '[name="mensaje"]:checked', () => {
        if (!sinFaltas(faltas())) return;
        const m = MENSAJES.find((y) => y.id === sig('mensaje').value);
        xs.filter((x) => acepta(x) && !alTope(x)).forEach((x) => { x.semana += 1; });
        USOS.push({ id: USOS.length, g: g.id, tipo: 'wsp', n: m.n, redes: [], d: 0, personas: c.llega, escribio: 0, compro: 0, activo: false }); D_ENVIO = true;
        cerrar(); pintar(VOLVER); avisar(`Mensaje enviado a ${personasN(c.llega)}.`);
      });
      esperar($('#dlg [data-ok]'), faltas);
      // El motivo acompaña al mensaje mientras nadie lo cambie
      $('#dlg .dialog').addEventListener('change', (e) => { if (e.target.name === 'motivo') toco = true; if (e.target.name !== 'mensaje') return;
        const m = MENSAJES.find((y) => y.id === e.target.value); $('#vista').innerHTML = texto(m); if (!toco) $(`#dlg [name="motivo"][value="${m.m}"]`).checked = true; });
    },
    anuncios() {
      const g = grupoDe(VER), xs = delGrupo(g).filter(anuncia), sin = xs.filter((x) => x.compra === null), otra = sin.length > 0 && sin.length < xs.length; VOLVER = '.head [data-anuncios]';
      const van = () => otra && $('#dlg #sincompra') && $('#dlg #sincompra').checked ? sin.length : xs.length, ya = usosDe(g.id).filter((u) => u.activo).flatMap((u) => u.redes);
      const redes = () => $$('#dlg [data-red]:checked').map((i) => i.dataset.red), faltas = () => [['red', redes().length ? '' : 'Elige dónde mostrarlos.'], ...faltaMotivo()];
      const poco = (n) => n < MIN_ANUNCIO ? `<p class="ct-poco">${linea(ICONOS.clientes)}Faltan ${personasN(MIN_ANUNCIO - n)}. Meta y TikTok piden al menos ${MIN_ANUNCIO}.</p>` : '';
      mostrar(caja('Mostrar anuncios', `<div class="campo"><span class="campo__label" id="t-red">Dónde</span><div role="group" aria-labelledby="t-red" aria-describedby="falta-red" data-campo="red">${[['Meta', 'Facebook e Instagram'], ['TikTok', '']].map(([r, d]) => ya.includes(r) ? `<div class="perm"><span>${r}${d && `<small>${d}</small>`}</span><span class="ct-si">${linea(ICONOS.listo)}Ya activo</span></div>` : tog(r, !cfg.apaga, `data-red="${r}"`, d)).join('')}</div>${aviso('red')}</div>
        ${otra ? tog('No mostrar a quienes ya compraron', false, 'id="sincompra"') : ''}<dl class="ct-kv heroe"><div><dt>Los verán</dt><dd class="ct-cifra" id="van">${personasN(xs.length)}</dd></div><div id="poco">${poco(xs.length)}</div></dl>${motivos(PORQUE, 'Promoción')}${actos('Mostrar anuncios')}`, 'ct-anun'), '[data-red]', () => {
        const rs = redes(), n = van();
        if (!sinFaltas(faltas())) return;
        if (n < MIN_ANUNCIO) { $('#poco').innerHTML = poco(n).replace('ct-poco"', 'ct-poco ct-poco--mal" role="alert"'); return; }
        USOS.push({ id: USOS.length, g: g.id, tipo: 'red', n: `Anuncios en ${rs.join(' y ')}`, redes: rs, d: 0, personas: n, escribio: 0, compro: 0, activo: true });
        cerrar(); pintar(VOLVER); avisar(`${personasN(n)} verán tus anuncios desde mañana.`);
      });
      // Que sean pocas personas no es de un campo: lo dice «poco», y también deja el botón apagado
      esperar($('#dlg [data-ok]'), () => [...faltas(), ['poco', van() < MIN_ANUNCIO ? 'Son pocas personas.' : '']]);
      if (otra) $('#sincompra').addEventListener('change', () => { $('#van').textContent = personasN(van()); $('#poco').innerHTML = poco(van()); });
    },
  };

  // ---------- Acciones ----------
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'), d = b && b.dataset;
    if (e.target.id === 'dlg') return cerrar();
    $$('details[open]').forEach((x) => { if (!x.contains(e.target)) x.open = false; });
    if (!d) return undefined;
    if ('ok' in d) return AL();
    if ('cerrar' in d) return cerrar();
    const v = Object.keys(VENTANAS).find((k) => k in d); if (v) { const m = $('.ct-mas[open]'); if (m) m.open = false; return VENTANAS[v](d[v]); }
    if ('tab' in d) { TAB = d.tab; VER = null; DEL = ''; return pintar(`[data-tab="${TAB}"]`); }
    if ('tipo' in d) { TIPO = d.tipo; PAG = 0; alFiltrar(); return $(`[data-tipo="${TIPO}"]`).focus(); }
    if ('pag' in d) { PAG += Number(d.pag); alFiltrar(); const el = $(`[data-pag="${d.pag}"]:not(:disabled)`) || $('[data-pag]:not(:disabled)'); return el && el.focus(); }
    if ('persona' in d) { VER = d.persona; return pintar('[data-volver]'); }
    if ('grupo' in d) { VER = d.grupo; return pintar('[data-volver]'); }
    if ('personas' in d) { DEL = VER; TAB = 'p'; VER = null; TIPO = Q = ''; F = { ...F0 }; PAG = 0; return pintar('#q'); }
    if ('volver' in d) { const id = ED ? ED.id : VER, enForm = !!ED; if (ED) { ED = null; VER = id || null; } else VER = null; return pintar(enForm && id ? '[data-volver]' : id ? `[data-${TAB === 'p' ? 'persona' : 'grupo'}="${id}"]` : '[data-nuevo]'); }
    if ('limpiar' in d) { F = { ...F0 }; Q = TIPO = DEL = ''; PAG = 0; return pintar('#q'); }
    if ('nuevo' in d) { abrirForm(''); return pintar('[name="ej"]'); }
    if ('editar' in d) { abrirForm(VER); return pintar('#nombre'); }
    if ('afinar' in d) { ED.modo = 'sola'; return pintar('[data-regla]:checked'); }
    if ('descargar' in d) { $('.ct-mas').open = false; return avisar(`Archivo con los datos de ${CONTACTO[VER].n} listo.`); }
    if ('agregar' in d || 'sacar' in d) { if ('agregar' in d) { ED.ids.unshift(d.agregar); } else ED.ids = ED.ids.filter((i) => i !== d.sacar); $('#fija').innerHTML = fija(); $('#lateral').innerHTML = lateral(); return $('#busca').focus(); }
    if ('reintentar' in d) location.search = '?vista=personas';
    return undefined;
  });
  document.addEventListener('change', (e) => { const el = e.target;
    if (el.closest('#filtro')) { F = { gusto: $('#f-gusto').value, etapa: $('#f-etapa').value, suc: $('#f-suc').value, promo: $('#f-promo').value }; PAG = 0; return alFiltrar(); }
    if (el.dataset.permiso) { el.checked = true; return VENTANAS.quitar(el.dataset.permiso); }
    if (el.name === 'motivo') { $('#otro-c').hidden = el.value !== 'Otro'; if (el.value === 'Otro') $('#otro').focus(); return undefined; }
    if (!ED) return undefined;
    if (el.name === 'forma') { ED.modo = el.value; ED.fija = el.value === 'fija'; pintar(`[name="forma"][value="${el.value}"]`); return undefined; }
    if (el.name === 'ej') { usarEjemplo(EJEMPLOS[el.value]); $('#nombre').value = ED.nombre; $('#lateral').innerHTML = lateral(); return undefined; }
    if (el.dataset.regla) ED.r[el.dataset.regla] = $$(`[data-regla="${el.dataset.regla}"]:checked`).map((i) => i.value); else if (el.id in ED.r) ED.r[el.id] = el.value; else return undefined;
    $('#lateral').innerHTML = lateral(); return undefined; });
  document.addEventListener('input', (e) => { const el = e.target;
    if (el.id === 'q') { Q = el.value; PAG = 0; alFiltrar(); }
    if (el.id === 'nombre') ED.nombre = el.value;
    if (el.id === 'busca') { ED.busca = el.value; $('#fija').innerHTML = fija(); } });
  document.addEventListener('submit', (e) => { e.preventDefault(); guardarGrupo(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (AL) return cerrar(); const x = $('details[open]'); if (x) { x.open = false; $('summary', x).focus(); } }
    if (e.key === 'Enter' && e.target.matches('#dlg input[type="text"]')) $('#dlg [data-ok]').click();
    if (e.key === 'Enter' && e.target.id === 'busca') { e.preventDefault(); const h = $('[data-agregar]'); if (h) h.click(); }
    return undefined;
  });

  if ('editar' in cfg) { abrirForm(cfg.editar, cfg.pon); if (cfg.busca) ED.busca = cfg.busca; if ('ej' in cfg) usarEjemplo(EJEMPLOS[cfg.ej]); }
  pintar();
  if (cfg.filtro) $('#filtro').open = true;
  if (cfg.guardar) guardarGrupo();
  if (cfg.dlg) {
    VENTANAS[cfg.dlg[0]](cfg.dlg[1]);
    Object.entries(cfg.pon || {}).forEach(([k, v]) => { $(`#${k}`).value = v; });
    Object.entries(cfg.marca || {}).forEach(([k, v]) => { $(`#dlg [name="${k}"][value="${v}"]`).click(); });
    if (cfg.tocar) $('#dlg [data-ok]').click();
  }
}
