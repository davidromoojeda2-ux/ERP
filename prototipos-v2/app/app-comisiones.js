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
    'todas': { todas: true, titulo: 'Todas mis ventas' },
    'devoluciones': { todas: true, f: 'dev', titulo: 'Solo devoluciones' },
    'venta': { doc: 'B001-004512', titulo: 'Una venta' },
    'venta-por-confirmar': { doc: 'C901-000188', titulo: 'Venta sin internet' },
    'venta-devuelta': { doc: 'BC01-000031', titulo: 'Venta devuelta' },
    'venta-al-credito': { yo: 'aquispe', doc: 'F001-000231', titulo: 'Venta al crédito' },
  };
  const cfg = abrirVista(VISTAS, 'julio'), YO = VENDE[cfg.yo || 'dramos'], cosa = YO.taller ? ['arreglo', 'arreglos'] : ['venta', 'ventas'];
  let MES = cfg.mes || '2027-07', TODAS = !!cfg.todas, F = cfg.f || '', VENTA = cfg.doc ? VENTAS.find((v) => v.doc === cfg.doc) : null;
  if (cfg.sinRed) $('#senal').textContent = 'Sin señal 64 %';
  const cara = (n) => `<span class="cara">${retrato(n)}</span>`, Mes = (k) => `${NOMBRE_MES[k][0].toUpperCase()}${NOMBRE_MES[k].slice(1)}`;
  const FILTROS = [['', 'Todas', () => true], ['espera', 'Por confirmar', (v) => v.est === 'espera' || v.est === 'credito'], ['dev', 'Devoluciones', (v) => v.est === 'dev']];

  const fila = (v) => { const con = v.con.find(([k]) => k !== YO.id); return `<button class="mv${v.est ? ` mv--${v.est}` : ''}" type="button" data-v="${v.id}">${dibujoDe(v.lin[0])}<span><b class="mv__name">${titulo(v)}</b><small class="mv__sub">${v.est ? ESTADOS[v.est] : con ? `${v.doc}, con ${VENDE[con[0]].n.split(' ')[0]}` : v.doc}</small></span><span class="mv__d"><b class="mv__amt">${S(ganaVenta(v, YO.id))}</b><small>${cuando(v)}</small></span></button>`; };
  function carrera(q) {
    if (!q.meta) return '<p class="nota">Todavía no tienes meta este mes.</p>';
    const si = q.va >= 1, t = reglaDe(`${MES}-28`).tramos[0], fin = MES < '2027-07';
    return `<section class="meta${si ? ' meta--si' : ''}" aria-label="Tu meta"><div class="meta__c" style="--p:${Math.min(q.va / LARGO, 1).toFixed(4)}" role="img" aria-label="Llevas ${Math.floor(q.va * 100)} % de tu meta"><i></i><em>${linea('<path d="M12 43V6M12 8H38L31 17L38 26H12"/>')}</em>${cara(YO.n)}</div>
      <p><b>${si ? '¡Llegaste a tu meta!' : `${fin ? 'Te faltaron' : 'Te faltan'} ${enteros(q.meta - q.vendio / 100)}`}</b>${si ? q.premio ? `Suma ${S(q.premio)} más al cerrar el mes.` : `Era de ${enteros(q.meta)}.` : t && !fin ? `Si llegas a ${enteros(q.meta)}, ganas ${t[1]} % más.` : `Tu meta era ${enteros(q.meta)}.`}</p></section>`;
  }
  function inicio() {
    const q = cuentas(YO.id, MES), ult = q.xs.find((v) => !v.est), avisa = ult && ult.f === EL_DIA && reglaDe(EL_DIA).avisa && !cfg.sinRed;
    const lineas = [q.espera ? ['hora', 'Por confirmar', S(q.espera), ''] : 0, q.dev ? ['devuelta', 'Devoluciones', S(q.dev), ' class="resta"'] : 0].filter(Boolean);
    return `<header class="titulo"><div class="titulo__p"><h1>Mis comisiones</h1><span class="sel"><select id="mes" aria-label="Mes">${Object.keys(NOMBRE_MES).map((k) => `<option value="${k}"${k === MES ? ' selected' : ''}>${Mes(k)}</option>`).join('')}</select></span></div><p>${YO.n}</p></header>
      <main class="cuerpo">${cfg.sinRed ? `<p class="toast" role="status">${linea(ICONOS.sinRed)}<span>Sin internet. Así estaba hoy a las 13:20.</span></p>` : ''}
      ${!q.xs.length ? vacio('comisiones', `Todavía no hay ${cosa[1]}`, `Aquí verás lo que ganas con cada ${cosa[0]}.`, '<button class="btn btn--pri" type="button" data-julio>Ver julio</button>') : `
      ${avisa ? `<div class="toast" role="status">${linea(ICONOS.listo)}<p><b>Ganaste ${S(ganaVenta(ult, YO.id))} con ${YO.taller ? 'el arreglo' : 'la boleta'} <span class="num">${ult.doc}</span></b></p></div>` : ''}
      <div class="gano"><p>Ganaste en ${NOMBRE_MES[MES]}</p><b class="num">${S(q.gano)}</b></div>${carrera(q)}
      ${lineas.length ? `<dl class="datos">${lineas.map(([i, k, v, c]) => `<div>${linea(i === 'hora' ? ICONOS.hora : '<path d="M8 18H31A10 10 0 0 1 31 38H16M16 9L7 18L16 27"/>')}<dt>${k}</dt><dd${c}>${v}</dd></div>`).join('')}</dl>` : ''}
      <div class="sub"><h2>${YO.taller ? 'Arreglo por arreglo' : 'Venta por venta'}</h2><button class="link" type="button" data-todas>Ver ${YO.taller ? 'los' : 'las'} ${q.xs.length}</button></div>
      <div class="filas">${q.xs.slice(0, lineas.length > 1 ? 3 : 4).map(fila).join('')}</div>`}</main>${menuApp('comisiones')}`;
  }
  function pantallaVentas() {
    const q = cuentas(YO.id, MES), xs = q.xs.filter(FILTROS.find(([k]) => k === F)[2]);
    return `<header class="barra">${bola('atras', 'Volver', 'data-atras')}<div><h1 tabindex="-1">Mis ${cosa[1]}</h1><p>Ganaste ${S(q.gano)} en ${NOMBRE_MES[MES]}</p></div></header>
      <div class="filtros" role="group" aria-label="Ver solo">${FILTROS.map(([k, n, si]) => [k, n, q.xs.filter(si).length]).filter(([k, , c]) => !k || c).map(([k, n, c]) => `<button class="filtro" type="button" data-f="${k}" aria-pressed="${k === F}">${n}<b>${c}</b></button>`).join('')}</div>
      <main class="cuerpo cuerpo--lista" tabindex="0" aria-label="Lista"><div class="filas">${xs.map(fila).join('')}</div></main>${menuApp('comisiones')}`;
  }
  function detalle(v) {
    const R = reglaDe(v.de ? v.de[1] : v.f), g = ganaVenta(v, YO.id), otro = v.con.find(([k]) => k !== YO.id);
    const nota = { dev: v.de && `Se vendió el ${fechaLarga(v.de[1])}. Al devolverla, se descuenta.`, credito: v.vence && `${v.cli} paga hasta el ${fechaLarga(v.vence)}. Ahí se suma.`, espera: 'Se vendió sin internet. Se suma cuando la caja la envíe.' }[v.est];
    return `<header class="barra">${bola('atras', 'Volver', 'data-atras')}<div><h1 tabindex="-1">${v.doc}</h1><p>${cuando(v)}</p></div></header>
      <main class="cuerpo"><div class="gano${g < 0 ? ' gano--menos' : ''}"><p>${v.est === 'dev' ? 'Se te descuenta' : v.est ? 'Vas a ganar' : 'Ganaste'}</p><b class="num">${S(Math.abs(g))}</b></div>${nota ? `<p class="nota" role="note">${nota}</p>` : ''}
      <ul class="lin">${v.lin.map((x) => `<li>${dibujoDe(x)}<span><b>${x.n}</b><small>${porQue(x, R, YO)}</small></span><em>${S(Math.round(ganaLinea(x, R, YO)))}</em></li>`).join('')}</ul>
      ${otro ? `<p class="parte">${cara(VENDE[otro[0]].n)}<span>La vendiste con ${VENDE[otro[0]].n}. Te toca ${parteDe(v, YO.id) === 50 ? 'la mitad' : `${parteDe(v, YO.id)} %`}.</span></p>` : ''}</main>${menuApp('comisiones')}`;
  }
  const pintar = (enfocar) => { $('#app').innerHTML = VENTA ? detalle(VENTA) : TODAS ? pantallaVentas() : inicio(); if (enfocar && $(enfocar)) $(enfocar).focus(); };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#app button'); if (!b) return;
    const d = b.dataset;
    if ('v' in d) { VENTA = VENTAS[Number(d.v)]; pintar('h1'); } else if ('todas' in d) { TODAS = true; F = ''; pintar('h1'); } else if ('f' in d) { F = d.f; pintar(`[data-f="${F}"]`); }
    else if ('julio' in d) { MES = '2027-07'; pintar('#mes'); } else if ('atras' in d) { const v = VENTA; if (v) VENTA = null; else TODAS = false; pintar(v ? `[data-v="${v.id}"]` : '[data-todas]'); }
  });
  document.addEventListener('change', (e) => { if (e.target.id === 'mes') { MES = e.target.value; pintar('#mes'); } });
  pintar();
}
