// Dibujos de la caja (pos-venta.html). Usa admin.js, catalogo-dibujos.js y leads-piezas.js.

// ---------- Medios de pago: la cosa que se tiene en la mano ----------
const MEDIOS = {
  efe: ['Efectivo', 'mascara', '<g transform="rotate(-7 110 70)"><rect x="34" y="26" width="152" height="78" rx="5" fill="var(--mascara-suave)"/><rect x="43" y="35" width="134" height="60" rx="2" fill="none" stroke="var(--mascara)" stroke-width="3"/></g><g transform="rotate(5 110 80)"><rect x="30" y="40" width="160" height="82" rx="5" fill="var(--papel)"/><rect x="39" y="49" width="142" height="64" rx="2" fill="none" stroke="var(--mascara)" stroke-width="3"/><circle cx="110" cy="81" r="20" fill="var(--mascara)"/><text x="110" y="89" text-anchor="middle" class="med__t">S/</text></g><circle cx="180" cy="116" r="21" fill="var(--etiqueta)"/><circle cx="180" cy="116" r="14" fill="none" stroke="var(--mascara-profunda)" stroke-width="3"/>'],
  tar: ['Tarjeta', 'cobalto', '<rect x="112" y="18" width="76" height="118" rx="10" fill="var(--cobalto-suave)"/><rect x="122" y="30" width="56" height="30" rx="3" fill="var(--tinta)"/><g fill="var(--cobalto)"><rect x="122" y="70" width="14" height="11" rx="2"/><rect x="143" y="70" width="14" height="11" rx="2"/><rect x="164" y="70" width="14" height="11" rx="2"/><rect x="122" y="89" width="14" height="11" rx="2"/><rect x="143" y="89" width="14" height="11" rx="2"/><rect x="164" y="89" width="14" height="11" rx="2"/></g><g transform="rotate(-8 78 92)"><rect x="22" y="56" width="122" height="76" rx="8" fill="var(--papel)"/><path d="M22 74H144" stroke="var(--tinta)" stroke-width="13"/><rect x="34" y="94" width="24" height="18" rx="3" fill="var(--etiqueta)"/><path d="M72 108H130" stroke="var(--borde)" stroke-width="7" stroke-linecap="round"/></g>'],
  qr: ['Yape o Plin', 'placa-violeta', '<rect x="72" y="6" width="80" height="136" rx="13" fill="var(--papel)"/><path d="M102 16H122" stroke="var(--borde)" stroke-width="5" stroke-linecap="round"/><path fill="var(--tinta)" d="M83 34H103V54H83ZM121 34H141V54H121ZM83 72H103V92H83ZM112 34H116V46H112ZM110 56H120V66H110ZM124 60H132V70H124ZM112 74H118V92H112ZM124 78H141V84H124ZM132 88H141V94H132ZM84 60H98V65H84Z"/><path fill="var(--papel)" d="M88 39H98V49H88ZM126 39H136V49H126ZM88 77H98V87H88Z"/><rect x="83" y="106" width="58" height="22" rx="5" fill="var(--etiqueta)"/>'],
  tra: ['Transferencia', 'placa-petroleo', '<path d="M34 62L112 18L190 62V74H34Z" fill="var(--papel)"/><circle cx="112" cy="51" r="9" fill="var(--placa-petroleo)"/><path d="M50 82H70V116H50ZM85 82H105V116H85ZM119 82H139V116H119ZM154 82H174V116H154Z" fill="var(--papel)"/><path d="M34 124H190V138H34Z" fill="var(--etiqueta)"/>'],
};
const dibujoMedio = (k) => `<svg viewBox="0 0 220 150" aria-hidden="true">${MEDIOS[k][2]}</svg>`;

// ---------- Fotocheck: en el sistema va la foto del colaborador ----------
// piel, peinado, color del pelo, fondo de la foto y lentes
const CARAS = {
  'Diego Ramos': ['#C88E64', 'corto', '#2A1D17', 'mascara-suave'], 'Andrea Quispe': ['#D59E75', 'largo', '#1F1613', 'etiqueta-suave'], 'Kevin Torres': ['#B57C55', 'corto', '#1F1613', 'cobalto-suave', 1],
  'Lucía Vargas': ['#DFAC86', 'mono', '#4A2E20', 'falla-suave'], 'Marco Huamán': ['#A87049', 'rulos', '#1F1613', 'mascara-suave'], 'Patricia León': ['#D39B72', 'media', '#3A241A', 'etiqueta-suave', 1], 'Raúl Benavides': ['#C08960', 'corto', '#8B8F8D', 'cobalto-suave'],
};
const FLEQUILLO = 'M35 54C37 38 48 31 60 32S83 38 85 54C92 28 78 17 60 17S28 28 35 54Z';
const PEINADOS = {                                          // [detrás, delante]
  corto: ['', '<path d="M34 54C28 26 44 16 62 16C84 16 93 32 86 54C85 44 80 38 71 37C58 41 46 37 39 41C36 45 35 49 34 54Z"/>'],
  largo: ['<path d="M30 56C25 22 43 12 60 12S95 22 90 56L94 108H26Z"/>', `<path d="${FLEQUILLO}"/>`],
  media: ['<path d="M30 56C25 22 43 12 60 12S95 22 90 56L92 84H28Z"/>', `<path d="${FLEQUILLO}"/>`],
  mono: ['<circle cx="60" cy="13" r="12"/>', `<path d="${FLEQUILLO}"/>`],
  rulos: ['', '<circle cx="38" cy="38" r="10"/><circle cx="46" cy="26" r="11"/><circle cx="60" cy="21" r="12"/><circle cx="74" cy="26" r="11"/><circle cx="82" cy="38" r="10"/><path d="M36 40H84V34H36Z"/>'],
};
function retrato(n) {
  const [piel, pelo, tono, fondo, lentes] = CARAS[n], [detras, delante] = PEINADOS[pelo];
  return `<svg viewBox="0 0 120 128" preserveAspectRatio="xMidYMax slice" style="background:var(--${fondo})" aria-hidden="true"><g fill="${tono}">${detras}</g><path d="M8 130C8 106 34 98 60 98S112 106 112 130Z" fill="var(--mascara)"/><path d="M44 99L60 116L76 99L70 95H50Z" fill="var(--etiqueta)"/><path d="M50 76H70V98L60 109L50 98Z" fill="${piel}"/><path d="M50 84C56 90 64 90 70 84V90C64 95 56 95 50 90Z" opacity=".14"/><ellipse cx="60" cy="56" rx="26" ry="31" fill="${piel}"/><g fill="${tono}">${delante}</g><g fill="var(--tinta)"><circle cx="50" cy="58" r="2.8"/><circle cx="70" cy="58" r="2.8"/></g><path d="M51 71Q60 78 69 71" fill="none" stroke="var(--tinta)" stroke-width="2.6" stroke-linecap="round"/>${lentes ? '<g fill="none" stroke="var(--tinta)" stroke-width="2.4"><circle cx="50" cy="58" r="8.5"/><circle cx="70" cy="58" r="8.5"/><path d="M58.500 57H61.500"/></g>' : ''}</svg>`;
}
const CHECK = '<path d="M11 25L20 34L38 14" stroke-width="6"/>';
const CANDADO = '<rect x="11" y="21" width="26" height="20" rx="3"/><path d="M16 21V15A8 8 0 0 1 32 15V21"/>';
// marca: 'ok' (ya puso su PIN) o 'no' (bloqueado)
const fotocheck = (n, dice = '', clase = '', marca = '') => `<span class="foto ${clase}"><i class="foto__c"></i><span class="foto__r">${retrato(n)}</span><b>${n.split(' ')[0]}</b>${dice ? `<small>${dice}</small>` : ''}${marca ? `<i class="foto__m foto__m--${marca}">${trazo(marca === 'ok' ? CHECK : CANDADO)}</i>` : ''}</span>`;

// ---------- Aparatos ----------
// Lector apuntando a la etiqueta de la caja. El haz amarillo marca qué código hay que leer
function dibujoLector(cat, pideSerie) {
  const color = cat ? { cel: 'mascara', comp: 'placa-petroleo', acc: 'placa-cobre', aud: 'placa-violeta' }[raizDe(cat)] : 'mascara';
  const codigo = (x, y, w, h, n) => Array.from({ length: n }, (_, i) => `<rect x="${x + i * w / n}" y="${y}" width="${[3, 6, 3, 8, 4][i % 5]}" height="${h}" fill="var(--tinta)"/>`).join('');
  const y = pideSerie ? 196 : 118;
  return `<svg class="lect" viewBox="0 0 832 320" aria-hidden="true"><path d="M284 148L520 ${y - 26}V${y + 26}L284 164Z" fill="var(--etiqueta)" opacity=".45"/>
    <g transform="translate(96 74)"><path d="M32 18H164Q188 18 188 42V94Q188 118 164 118H116L140 220H74L48 112Q8 100 8 62Q8 18 32 18Z" fill="var(--papel)" stroke="var(--tinta)" stroke-width="5" stroke-linejoin="round"/><path d="M164 34V102" stroke="var(--etiqueta)" stroke-width="12" stroke-linecap="round"/><path d="M96 122Q116 140 112 160" fill="none" stroke="var(--tinta)" stroke-width="5" stroke-linecap="round"/></g>
    <rect x="448" y="20" width="304" height="280" rx="6" fill="var(--${color})"/><rect x="500" y="66" width="212" height="188" rx="2" fill="var(--papel)"/>
    ${pideSerie ? `${codigo(520, 86, 172, 34, 26)}<text x="520" y="160" class="lect__t">${pideSerie}</text>${codigo(520, 172, 172, 48, 26)}` : `<g transform="translate(580 196) scale(1.1)" fill="none" stroke="var(--tinta)" stroke-width="3">${TRAZOS.cel}</g>${codigo(520, 88, 172, 62, 26)}`}
    <path d="M508 ${y}H704" stroke="var(--etiqueta)" stroke-width="7"/></svg>`;
}
const dibujoTerminal = (t) => `<svg class="apar" viewBox="0 0 300 360" aria-hidden="true"><rect x="50" y="10" width="200" height="340" rx="22" fill="var(--papel)" stroke="var(--tinta)" stroke-width="5"/><rect x="74" y="36" width="152" height="84" rx="4" fill="var(--cobalto)"/><text x="150" y="88" text-anchor="middle" class="apar__t">${t}</text>${[0, 1, 2, 3].map((f) => [0, 1, 2].map((c) => `<rect x="${80 + c * 50}" y="${142 + f * 40}" width="40" height="28" rx="5" fill="var(--${f === 3 ? ['falla', 'etiqueta', 'canal-wsp'][c] : 'anulada'})"/>`).join('')).join('')}<path d="M96 318H204" stroke="var(--tinta)" stroke-width="6" stroke-linecap="round"/></svg>`;
// Vuelto: billetes y monedas. Sin vuelto: la bolsa lista para entregar
const dibujoVuelto = () => `<svg class="entr" viewBox="0 0 420 300" aria-hidden="true"><g transform="rotate(-9 190 120)"><rect x="40" y="40" width="290" height="140" rx="10" fill="var(--canal-wsp)"/><rect x="58" y="58" width="254" height="104" rx="4" fill="none" stroke="#FFFFFF" stroke-width="4" opacity=".6"/></g><g transform="rotate(4 220 170)"><rect x="70" y="90" width="290" height="140" rx="10" fill="var(--mascara)"/><rect x="88" y="108" width="254" height="104" rx="4" fill="none" stroke="#FFFFFF" stroke-width="4" opacity=".6"/><circle cx="215" cy="160" r="34" fill="#FFFFFF"/><text x="215" y="172" text-anchor="middle" class="entr__t">S/</text></g><g stroke="var(--mascara-profunda)" stroke-width="5" fill="var(--etiqueta)"><circle cx="322" cy="240" r="40"/><circle cx="246" cy="256" r="30"/></g></svg>`;
const dibujoBolsa = () => `<svg class="entr" viewBox="0 0 420 300" aria-hidden="true"><path d="M160 92C160 20 260 20 260 92" fill="none" stroke="var(--tinta)" stroke-width="9" stroke-linecap="round"/><path d="M104 84H316L334 284H86Z" fill="var(--mascara)"/><path d="M104 84H316L319 118H101Z" fill="var(--mascara-profunda)"/><circle cx="210" cy="200" r="50" fill="var(--etiqueta)"/><path d="M186 202L204 220L236 182" fill="none" stroke="var(--mascara-profunda)" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
// QR de muestra: no lleva a ningún lado
const dibujoQr = () => { const n = 21, ojo = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#FFFFFF"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`, en = (x, y) => (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
  return `<svg class="qr" viewBox="-2 -2 25 25" role="img" aria-label="QR de la tienda">${ojo(0, 0)}${ojo(14, 0)}${ojo(0, 14)}${Array.from({ length: n * n }, (_, i) => [i % n, Math.floor(i / n)]).filter(([x, y]) => !en(x, y) && (x * 7 + y * 11 + x * y) % 5 < 2).map(([x, y]) => `<rect x="${x}" y="${y}" width="1" height="1"/>`).join('')}</svg>`; };
