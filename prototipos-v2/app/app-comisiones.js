// Mis comisiones en la app (RF-REM-11). Usa admin.js, catalogo-datos.js, catalogo-dibujos.js, base.js, taller.js, pos-dibujos.js y comisiones-datos.js.
{
  const VISTAS = {
    'julio': { titulo: 'Mis comisiones' },
    'llego-a-la-meta': { yo: 'aquispe', titulo: 'Llegó a su meta' },
    'sin-meta': { yo: 'raguilar', titulo: 'Sin meta' },
    'tecnico': { yo: 'ktorres', titulo: 'Técnico' },
    'mes-anterior': { mes: '2027-06', titulo: 'Junio' },
    'sin-ventas': { mes: '2027-08', titulo: 'Mes sin ventas' },
    'sin-internet': { sinRed: true, titulo: 'Sin internet' },
    'devoluciones': { f: 'dev', titulo: 'Solo devoluciones' },
    'por-confirmar': { yo: 'aquispe', f: 'espera', titulo: 'Solo por confirmar' },
    'venta': { doc: 'B001-004512', titulo: 'Una venta abierta' },
    'venta-por-confirmar': { doc: 'C901-000188', titulo: 'Venta sin internet' },
    'venta-devuelta': { doc: 'BC01-000031', titulo: 'Venta devuelta' },
    'venta-al-credito': { yo: 'aquispe', doc: 'F001-000231', titulo: 'Venta al crédito' },
  };
  // Una sola pantalla: arriba lo ganado y la meta; debajo, sus ventas por día. Tocar una venta la abre ahí mismo
  const cfg = abrirVista(VISTAS, 'julio'), YO = VENDE[cfg.yo || 'dramos'], cosa = YO.taller ? ['arreglo', 'arreglos'] : ['venta', 'ventas'];
  let MES = cfg.mes || '2027-07', F = cfg.f || '', VENTA = cfg.doc ? VENTAS.find((v) => v.doc === cfg.doc).id : -1;
  if (cfg.sinRed) $('#senal').textContent = 'Sin señal 64 %';
  const cara = (n) => `<span class="cara">${retrato(n)}</span>`, Mes = (k) => `${NOMBRE_MES[k][0].toUpperCase()}${NOMBRE_MES[k].slice(1)}`;
  const FV = { '': () => true, espera: POR_CONFIRMAR, dev: (v) => v.est === 'dev' }, fecha = (v) => cuando(v).slice(0, -6);

  function abierta(v) {
    const R = reglaDe(v.de ? v.de[1] : v.f), otro = v.con.find(([k]) => k !== YO.id);
    const nota = { dev: v.de && `La vendiste el ${fechaLarga(v.de[1])} y la devolvieron. Por eso se te descuenta.`, credito: v.vence && `Lo ganas cuando ${v.cli} pague. Tiene hasta el ${fechaLarga(v.vence)}.`, espera: 'Lo ganas cuando la caja se conecte a internet.' }[v.est];
    return `<div class="abierta" id="det-${v.id}">${nota ? `<p role="note">${nota}</p>` : ''}<ul class="lin">${v.lin.map((x) => `<li><span><b>${x.n}</b><small>${porQue(x, R, YO)}</small></span><em>${S(Math.round(ganaLinea(x, R, YO)))}</em></li>`).join('')}</ul>
      ${otro ? `<p class="parte">${cara(VENDE[otro[0]].n)}<span>La vendiste con ${VENDE[otro[0]].n}. Te toca ${parteDe(v, YO.id) === 50 ? 'la mitad' : `${parteDe(v, YO.id)} %`}.</span></p>` : ''}<p class="doc">${YO.taller ? 'Orden' : v.est === 'dev' ? 'Nota' : v.doc[0] === 'F' ? 'Factura' : 'Boleta'} ${v.doc}</p></div>`;
  }
  const fila = (v) => { const con = v.con.find(([k]) => k !== YO.id), si = v.id === VENTA; return `<div class="una${si ? ' una--si' : ''}"><button class="mv${v.est ? ` mv--${v.est}` : ''}" type="button" data-v="${v.id}" aria-expanded="${si}"${si ? ` aria-controls="det-${v.id}"` : ''}>${dibujoDe(v.lin[0])}<span><b class="mv__name">${titulo(v)}</b><small class="mv__sub">${v.est ? ESTADOS[v.est] : `${v.h}${con ? `, con ${nombre1(VENDE[con[0]])}` : ''}`}</small></span><b class="mv__amt">${S(ganaVenta(v, YO.id))}</b></button>${si ? abierta(v) : ''}</div>`; };
  function tarjeta(q) {
    const si = q.va >= 1, t = reglaDe(`${MES}-28`).tramos[0], fin = MES < '2027-07';
    return `<section class="gano${si ? ' gano--si' : q.meta ? '' : ' gano--no'}" aria-label="Lo que ganaste"><div><p>Ganaste en ${NOMBRE_MES[MES]}</p><b class="num">${S(q.gano)}</b></div><span class="aro" style="--p:${Math.min(q.va, 1).toFixed(3)}" role="img" aria-label="${q.meta ? `Llevas ${Math.floor(q.va * 100)} % de tu meta` : 'Sin meta'}">${cara(YO.n)}</span>
      <p class="meta"><b>${!q.meta ? 'No tienes meta este mes' : si ? '¡Llegaste a tu meta!' : `${fin ? 'Te faltó' : 'Te falta'} ${YO.taller ? 'cobrar' : 'vender'} ${enteros(q.meta - q.vendio / 100)}`}</b>${!q.meta ? '' : si ? q.premio ? `Ganas ${S(q.premio)} más al cerrar el mes.` : `Era de ${enteros(q.meta)}.` : t && !fin ? `Si llegas a tu meta, ganas ${t[1]} % más.` : `Tu meta era ${enteros(q.meta)}.`}</p></section>`;
  }
  function pantalla() {
    const q = cuentas(YO.id, MES), ult = q.xs.find((v) => !v.est), avisa = ult && ult.f === EL_DIA && reglaDe(EL_DIA).avisa && !cfg.sinRed && !F, xs = q.xs.filter(FV[F]);
    const filtro = (k, n, c) => c ? `<button class="filtro" type="button" data-f="${k}" aria-pressed="${k === F}">${n}<b>${S(c)}</b></button>` : '';
    return `<header class="titulo"><h1>Mis comisiones</h1><span class="sel"><select id="mes" aria-label="Mes">${Object.keys(NOMBRE_MES).map((k) => `<option value="${k}"${k === MES ? ' selected' : ''}>${Mes(k)}</option>`).join('')}</select></span></header>
      <main class="cuerpo cuerpo--lista" tabindex="0" aria-label="Mis comisiones">${cfg.sinRed ? `<p class="toast toast--red" role="status">${linea(ICONOS.sinRed)}<span>Sin internet. Así estaba hoy a las 13:20.</span></p>` : ''}
      ${!q.xs.length ? vacio('comisiones', `Todavía no hay ${cosa[1]}`, `Aquí verás lo que ganas con cada ${cosa[0]}.`, '<button class="btn btn--pri" type="button" data-julio>Ver julio</button>') : `
      ${tarjeta(q)}${avisa ? `<p class="toast" role="status">${linea(ICONOS.listo)}<b>Ganaste ${S(ganaVenta(ult, YO.id))} con tu ${YO.taller ? 'último arreglo' : 'última venta'}</b></p>` : ''}
      ${q.espera || q.dev ? `<div class="filtros" role="group" aria-label="Ver solo">${filtro('espera', 'Por confirmar', q.espera)}${filtro('dev', 'Devoluciones', q.dev)}</div>` : ''}
      ${xs.map((v, i) => `${i && fecha(xs[i - 1]) === fecha(v) ? '' : `<h2>${fecha(v)}</h2>`}${fila(v)}`).join('')}`}</main>${menuApp('comisiones')}`;
  }
  const pintar = (enfocar) => { const y = $('.cuerpo') ? $('.cuerpo').scrollTop : 0; $('#app').innerHTML = pantalla(); $('.cuerpo').scrollTop = y; if (enfocar && $(enfocar)) $(enfocar).focus(); };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#app button'); if (!b) return;
    const d = b.dataset;
    if ('v' in d) { VENTA = VENTA === Number(d.v) ? -1 : Number(d.v); pintar(`[data-v="${d.v}"]`); } else if ('f' in d) { F = F === d.f ? '' : d.f; VENTA = -1; pintar(`[data-f="${d.f}"]`); }
    else if ('julio' in d) { MES = '2027-07'; pintar('#mes'); }
  });
  document.addEventListener('change', (e) => { if (e.target.id === 'mes') { MES = e.target.value; F = ''; VENTA = -1; pintar('#mes'); $('.cuerpo').scrollTop = 0; } });
  pintar();
  if (cfg.doc) { const c = $('.cuerpo'), u = $('.una--si'); c.scrollTop = Math.max(0, u.offsetTop + u.offsetHeight - c.clientHeight + 16); }
}
