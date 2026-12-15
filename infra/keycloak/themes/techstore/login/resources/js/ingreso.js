const campoDe = (interruptor) => document.getElementById(interruptor.dataset.mostrar);
const interruptores = [...document.querySelectorAll('[data-mostrar]')];
const ajustar = (interruptor) => {
  campoDe(interruptor).type = interruptor.checked ? 'text' : 'password';
};

for (const interruptor of interruptores) {
  interruptor.addEventListener('change', () => ajustar(interruptor));
}

for (const formulario of document.forms) {
  const boton = formulario.querySelector('button[type="submit"]');

  formulario.addEventListener('submit', () => {
    // Como texto, el navegador guardaría la contraseña entre sus sugerencias
    for (const interruptor of interruptores) campoDe(interruptor).type = 'password';
    // Un segundo clic mandaría la misma solicitud dos veces
    boton.disabled = true;
  });
  // Al volver con «Atrás» la página puede reaparecer como quedó
  window.addEventListener('pageshow', () => {
    boton.disabled = false;
    interruptores.forEach(ajustar);
  });
}
