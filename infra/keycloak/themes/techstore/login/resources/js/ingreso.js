// Un interruptor puede mostrar varios campos: «data-mostrar» lleva sus ids separados por espacios
const interruptores = [...document.querySelectorAll('[data-mostrar]')];
// Se buscan una sola vez: el aviso de espera quita el formulario
const mostrados = new Map(interruptores.map((interruptor) =>
  [interruptor, interruptor.dataset.mostrar.split(' ').map((id) => document.getElementById(id))]));
const camposDe = (interruptor) => mostrados.get(interruptor);
const ajustar = (interruptor) => {
  for (const campo of camposDe(interruptor)) campo.type = interruptor.checked ? 'text' : 'password';
};

for (const interruptor of interruptores) {
  interruptor.addEventListener('change', () => ajustar(interruptor));
  // Quien vuelve con «Atrás» puede ser otra persona: la contraseña empieza oculta y vacía
  window.addEventListener('pageshow', (evento) => {
    interruptor.checked = false;
    ajustar(interruptor);
    if (evento.persisted) for (const campo of camposDe(interruptor)) campo.value = '';
  });
}

// Crea tu contraseña: cada regla se marca al cumplirse. Keycloak las vuelve a revisar al guardar (FR-022)
for (const formulario of document.querySelectorAll('[data-reglas]')) {
  const nueva = formulario.querySelector('#password-new');
  const repetida = formulario.querySelector('#password-confirm');
  const usuario = (formulario.dataset.usuario || '').toLowerCase();
  const boton = formulario.querySelector('button[type="submit"]');
  const revisar = () => {
    const a = nueva.value;
    const cumple = {
      largo: a.length >= 8,
      usuario: a !== '' && (usuario === '' || !a.toLowerCase().includes(usuario)),
      igual: a !== '' && a === repetida.value,
    };
    for (const regla of formulario.querySelectorAll('[data-regla]')) {
      regla.classList.toggle('ok', cumple[regla.dataset.regla]);
    }
    boton.disabled = !Object.values(cumple).every(Boolean);
  };
  nueva.addEventListener('input', revisar);
  repetida.addEventListener('input', revisar);
  revisar();
}

// Las seis casillas llenan el campo oculto que Keycloak espera
for (const grupo of document.querySelectorAll('[data-codigo]')) {
  const destino = document.getElementById(grupo.dataset.codigo);
  const casillas = Array.from({ length: 6 }, (_, i) => {
    const casilla = document.createElement('input');
    casilla.type = 'text';
    casilla.inputMode = 'numeric';
    // La primera acepta los seis números: así los completan el celular y los gestores de contraseñas
    if (i) casilla.maxLength = 1;
    casilla.autocomplete = i ? 'off' : 'one-time-code';
    casilla.setAttribute('aria-label', `Número ${i + 1} de 6`);
    if (grupo.dataset.error) {
      casilla.setAttribute('aria-invalid', 'true');
      casilla.setAttribute('aria-describedby', grupo.dataset.error);
    }
    return casilla;
  });
  grupo.append(...casillas);

  const repartir = (texto, desde) => {
    const numeros = [...texto.replace(/\D/g, '')].slice(0, 6 - desde);
    casillas[desde].value = '';
    numeros.forEach((numero, i) => { casillas[desde + i].value = numero; });
    destino.value = casillas.map((casilla) => casilla.value).join('');
    if (numeros.length) casillas[Math.min(desde + numeros.length, 5)].focus();
  };

  casillas.forEach((casilla, i) => {
    // Escribir sobre un número lo reemplaza
    casilla.addEventListener('focus', () => casilla.select());
    casilla.addEventListener('input', () => repartir(casilla.value, i));
    casilla.addEventListener('keydown', (evento) => {
      if (evento.key === 'Backspace' && !casilla.value && i) casillas[i - 1].focus();
    });
    casilla.addEventListener('paste', (evento) => {
      evento.preventDefault();
      repartir(evento.clipboardData.getData('text'), 0);
    });
  });

  // Enviarlo incompleto gastaría uno de los cinco intentos
  destino.form.addEventListener('submit', (evento) => {
    const vacia = casillas.find((casilla) => !casilla.value);
    if (!vacia) return;
    evento.preventDefault();
    vacia.focus();
  });
  casillas[0].focus();
}

const reloj = document.querySelector('[data-reloj]');
if (reloj) {
  const actualizar = () => {
    const van = Math.floor(Date.now() / 1000) % 30;
    const faltan = 30 - van;
    reloj.style.setProperty('--van', `${(van / 30) * 100}%`);
    reloj.querySelector('p').textContent = `Cambia en ${faltan} segundo${faltan === 1 ? '' : 's'}`;
  };
  actualizar();
  setInterval(actualizar, 1000);
}

// El botón queda apagado hasta completar los datos, pero se puede tocar para saber cuál falta (H1-E26)
const rellenado = (campo) => {
  // Chrome no entrega lo que rellenó hasta el primer toque: ese campo no está vacío
  try { return campo.matches(':autofill'); } catch { return false; }
};
for (const formulario of document.querySelectorAll('[data-completar]')) {
  const campos = [...formulario.querySelectorAll('[data-pide]')];
  const boton = formulario.querySelector('button[type="submit"]');
  const falta = (campo) => (campo.type === 'password' ? !campo.value : !campo.value.trim()) && !rellenado(campo);
  const avisos = new Map();
  const quitar = (campo) => {
    if (!avisos.has(campo)) return;
    avisos.get(campo).remove();
    avisos.delete(campo);
    campo.removeAttribute('aria-invalid');
    campo.removeAttribute('aria-describedby');
  };
  const marcar = (campo) => {
    if (avisos.has(campo)) return;
    const aviso = document.createElement('span');
    aviso.className = 'aviso-campo';
    aviso.id = `falta-${campo.id}`;
    aviso.textContent = campo.dataset.pide;
    // Fuera de la etiqueta: si no, el lector de pantalla lo leería como parte del nombre del campo
    campo.closest('.campo').after(aviso);
    campo.setAttribute('aria-invalid', 'true');
    campo.setAttribute('aria-describedby', aviso.id);
    avisos.set(campo, aviso);
  };
  const revisar = () => {
    for (const campo of campos) if (!falta(campo)) quitar(campo);
    if (campos.some(falta)) boton.setAttribute('aria-disabled', 'true');
    else boton.removeAttribute('aria-disabled');
  };
  for (const evento of ['input', 'change', 'animationstart']) formulario.addEventListener(evento, revisar);
  window.addEventListener('pageshow', revisar);
  formulario.addEventListener('submit', (evento) => {
    const faltan = campos.filter(falta);
    if (!faltan.length) return;
    evento.preventDefault();
    faltan.forEach(marcar);
    faltan[0].focus();
  });
  revisar();
}

// Keycloak responde lo mismo a una contraseña equivocada y a una cuenta bloqueada, para no revelar cuáles existen. Por
// eso los fallos los cuenta la página, por usuario y solo en esta pestaña: al quinto dice que espere (CU-19-E38)
const LIMITE = 5;
const OLVIDO = 12 * 60 * 60 * 1000; // Keycloak también olvida los fallos a las 12 horas
const guardado = {
  leer() {
    try { return JSON.parse(sessionStorage.getItem('ingreso-fallos')) || {}; } catch { return {}; }
  },
  guardar(datos) {
    try { sessionStorage.setItem('ingreso-fallos', JSON.stringify(datos)); } catch { /* Sin memoria: queda el mensaje de siempre */ }
  },
};
const intento = document.querySelector('[data-intento]');
if (intento) {
  const quien = () => (document.getElementById('username')?.value || intento.dataset.intento).trim().toLowerCase();
  const datos = guardado.leer();
  // Solo cuenta lo que se envió: volver a cargar la página no suma
  const enviado = datos.enviado;
  const cuentas = new Map(datos.cuentas);
  if (enviado) {
    let fallos = 0;
    if (document.getElementById('input-error')) {
      const antes = cuentas.get(enviado);
      fallos = (antes && Date.now() - antes.ultimo < OLVIDO ? antes.fallos : 0) + 1;
      cuentas.set(enviado, { fallos, ultimo: Date.now() });
    } else if (document.getElementById('kc-form-login') && !document.querySelector('.aviso--falla')) {
      // Volvió a empezar sin error, tampoco el de página vencida: el intento anterior entró
      cuentas.delete(enviado);
    }
    guardado.guardar({ cuentas: [...cuentas] });
    // Solo tras un fallo: a quien ya desbloquearon, su contraseña correcta lo deja seguir
    if (fallos >= LIMITE) {
      const paso = document.querySelector('.paso');
      const aviso = document.querySelector('[data-espera]').content.cloneNode(true);
      paso.replaceChildren(paso.querySelector('.marca'), aviso);
      const titulo = paso.querySelector('h1');
      document.title = titulo.textContent;
      titulo.focus();
    }
  }
  intento.addEventListener('submit', (evento) => {
    if (!evento.defaultPrevented) guardado.guardar({ cuentas: guardado.leer().cuentas, enviado: quien() });
  });
}

for (const formulario of document.forms) {
  // Las páginas que aún vienen de Keycloak usan <input type="submit">
  const boton = formulario.querySelector('[type="submit"]');
  if (!boton) continue;

  formulario.addEventListener('submit', (evento) => {
    if (evento.defaultPrevented) return;
    // Como texto, el navegador guardaría la contraseña entre sus sugerencias
    for (const interruptor of interruptores) for (const campo of camposDe(interruptor)) campo.type = 'password';
    // Un segundo clic mandaría la misma solicitud dos veces
    boton.disabled = true;
  });
  // Al volver con «Atrás» la página puede reaparecer como quedó
  window.addEventListener('pageshow', () => {
    boton.disabled = false;
  });
}
