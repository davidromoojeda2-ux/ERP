// Piezas de los leads que comparten web-leads.html y app-mis-leads.html. Usa admin.js, catalogo-datos.js, catalogo-dibujos.js y leads-datos.js.
// La conversación abierta está en L (lead) y MS (mensajes), que define cada página.
const trazo = (d) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const sello = (c, clase = '') => `<span class="sello sello--${c} ${clase}" role="img" aria-label="${CANALES[c][0]}">${trazo(CANALES[c][1])}</span>`;
const termo = (n) => `<svg class="termo termo--${n}" viewBox="0 0 18 36" aria-hidden="true"><path class="termo__v" d="M5 21V6A4 4 0 0 1 13 6V21A7 7 0 1 1 5 21Z"/><circle cx="9" cy="27" r="4.5"/><path class="termo__n" d="M9 27V${{ fri: 20, tib: 13, cal: 6 }[n]}"/></svg>`;
const interes = (l) => l.int === 'pri' ? `<span class="niv niv--pri">${INTERES.pri}</span>` : l.int ? `<span class="niv">${termo(l.int)}${INTERES[l.int]}</span>` : '<span class="niv muted">No se sabe</span>';
const sabe = (l) => l.est !== 'NUEVO' && l.est !== 'DESCARTADO';   // ya dijo qué producto quiere
const icoLead = (l, c = '') => `<span class="con-sello">${sabe(l) ? ico(l.p.cat, c) : `<span class="ico ico--nada ${c}">?</span>`}${sello(l.canal)}</span>`;
const quiere = (l) => sabe(l) ? l.p.n : 'Aún no lo dijo';
const tarjeta = (l, sub) => sabe(l) ? `<div class="prod ico--${raizDe(l.p.cat)}"><div><b>${nombreV(l.p, l.v)}</b><span class="pide__p">${soles(l.v.pub)}</span>${sub ? `<small>${sub}</small>` : ''}</div>${dibujo(l.p.cat)}</div>` : '<div class="prod prod--nada"><b>Aún no dijo qué quiere</b></div>';
const datos = (xs) => `<dl class="datos">${xs.map(([d, k, v]) => `<div>${trazo(DIB[d])}<dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const iniciales = (n) => n.split(' ').map((x) => x[0]).slice(0, 2).join('');
const faltan = (l) => l.espera[0] - l.espera[1];
const regla = (l) => reglaTiempo(l.espera[0], faltan(l), 5, faltan(l) <= 5);
const duracion = (m) => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
const hace = (m) => m ? `Hace ${duracion(m)}` : 'Ahora';
const primero = (l) => l.n.split(' ')[0];
const burbuja = ([q, t, h, dato], sig) => q === 'e' ? `<p class="m m--e">${t}</p>` : `<div class="linea linea--${q}${sig && sig[0] === q ? ' linea--sigue' : ''}"><div class="m m--${q}">${esc(t)}<small>${q === 'b' ? `Bot, ${dato ? dato[0].toLowerCase() + dato.slice(1) : h}` : q === 'v' ? `${(L.vend || L.antes).split(' ')[0]}, ${h}` : h}</small></div></div>`;
const suceso = (t) => MS.push(['e', `${t}, ${hora(AHORA)}`]);
const opciones = (nombre, xs, marcado, pide) => `<div class="ops" role="radiogroup"${pide ? ` data-pide="${pide}"` : ''}>${xs.map(([v, t, s]) => `<label><input type="radio" name="${nombre}" value="${v}"${v === marcado ? ' checked' : ''}>${t}${s ? `<small>${s}</small>` : ''}</label>`).join('')}</div>`;
const elegido = (n) => ($(`#dlg input[name="${n}"]:checked`) || {}).value;
// «Otro motivo» abre dónde escribirlo
const motivosLead = () => `${opciones('mot', MOTIVOS.map((m) => [m, m]), '', 'Elige un motivo.')}<label class="campo" id="otro" hidden><span class="campo__label">Cuéntanos cuál</span><input type="text" maxlength="300" id="otro-t" data-pide="Escribe el motivo."></label>`;
const alElegirMotivo = () => $('#dlg .ops').addEventListener('input', () => { $('#otro').hidden = elegido('mot') !== 'Otro motivo'; marcarCampo($('#otro-t'), ''); });
