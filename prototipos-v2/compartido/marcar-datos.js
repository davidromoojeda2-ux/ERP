// Con qué se marca en cada tienda (RF-ASI-04, diseno.md §4.1 y §4.2). Datos inventados; hoy = lunes 22/02/2027, 10:20 en Dispositivos y 16:20 en Asistencia.
// Lo usan formas-de-marcar.js y marcas-reloj.js. El equipo de la tienda siempre está: por eso no aparece aquí.
// on = encendido. falla = desde cuándo no responde. ult = su última marca. tarjetas: persona -> los 4 últimos números. huella = el reloj usa huella o rostro
const MARCAN = {
  CEN: { codigos: { on: true, ult: 'hoy a las 8:58' }, tarjetas: { on: false, de: {} }, reloj: { on: false } },
  MIR: { codigos: { on: false }, tarjetas: { on: true, ult: 'hoy a las 9:57', de: { jramos: '4821', phuaman: '3076' } }, reloj: { on: true, n: 'Reloj del depósito', ult: 'el sábado 13 de febrero', huella: false } },
  SIS: { codigos: { on: false }, tarjetas: { on: false, de: {} }, reloj: { on: false } },
};
// Código del reloj -> persona. La une recursos humanos una sola vez
const CODIGOS = { MIR: { 7: 'jramos', 12: 'phuaman' } };

// Dibujos de cada forma: nombre, cómo se usa y dibujo
const FORMAS = {
  equipo: ['Equipo de la tienda', 'Cada persona toca su foto y pone su PIN.', '<rect x="24" y="13" width="72" height="56" rx="8" fill="var(--grafito)"/><rect x="29" y="18" width="62" height="46" rx="4" fill="var(--papel)"/><circle cx="45" cy="34" r="8" fill="var(--etiqueta)"/><path d="M32 54A13 13 0 0 1 58 54Z" fill="var(--placa-verde)"/><g fill="var(--grafito)"><circle cx="69" cy="30" r="3"/><circle cx="79" cy="30" r="3"/><circle cx="69" cy="41" r="3"/><circle cx="79" cy="41" r="3"/><circle cx="69" cy="52" r="3"/><circle cx="79" cy="52" r="3"/></g><path d="M44 80H76L70 69H50Z" fill="var(--grafito)"/>'],
  codigos: ['Lector de códigos', 'Se pasa el fotocheck y se pone el PIN.', '<rect x="66" y="16" width="38" height="56" rx="6" fill="var(--papel)" stroke="var(--grafito)" stroke-width="3"/><path d="M80 10H90V20H80Z" fill="var(--grafito)"/><circle cx="85" cy="33" r="7" fill="var(--etiqueta)"/><path d="M74 48V62M79 48V62M84 48V62M90 48V62M96 48V62" stroke="var(--grafito)" stroke-width="3"/><path d="M12 24H42A9 9 0 0 1 42 42H33L29 74H15L19 42H12Z" fill="var(--grafito)"/><path d="M50 33H64" stroke="var(--falla)" stroke-width="4" stroke-linecap="round"/>'],
  tarjetas: ['Lector de tarjetas', 'Se acerca la tarjeta o el llavero y se pone el PIN.', '<rect x="16" y="16" width="38" height="58" rx="8" fill="var(--grafito)"/><g fill="none" stroke="var(--etiqueta)" stroke-width="4" stroke-linecap="round"><path d="M27 52A8 8 0 0 1 35 44"/><path d="M27 41A19 19 0 0 1 43 36" opacity=".6"/></g><circle cx="35" cy="27" r="3" fill="var(--placa-verde-suave)"/><g transform="rotate(-14 84 48)"><rect x="60" y="33" width="48" height="31" rx="5" fill="var(--cobalto)"/><path d="M60 42H108" stroke="var(--papel)" stroke-width="5"/><rect x="66" y="52" width="14" height="6" rx="2" fill="var(--etiqueta)"/></g>'],
  reloj: ['Reloj marcador', 'Recursos humanos trae sus marcas en un archivo.', '<rect x="26" y="10" width="68" height="70" rx="10" fill="var(--grafito)"/><rect x="33" y="17" width="54" height="24" rx="4" fill="var(--placa-verde-suave)"/><g fill="none" stroke="var(--placa-verde)" stroke-width="3" stroke-linecap="round"><circle cx="46" cy="29" r="8"/><path d="M46 24V29L50 31M60 25H80M60 33H74"/></g><g fill="var(--papel)"><circle cx="41" cy="51" r="4"/><circle cx="53" cy="51" r="4"/><circle cx="65" cy="51" r="4"/><circle cx="41" cy="63" r="4"/><circle cx="53" cy="63" r="4"/><circle cx="65" cy="63" r="4"/></g><rect x="75" y="48" width="12" height="19" rx="5" fill="var(--etiqueta)"/>'],
};
const dibujoForma = (k) => `<span class="fm-d"><svg viewBox="0 0 120 90" aria-hidden="true">${FORMAS[k][2]}</svg></span>`;
