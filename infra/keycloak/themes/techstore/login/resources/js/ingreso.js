const campoDe = (interruptor) => document.getElementById(interruptor.dataset.mostrar);
const interruptores = [...document.querySelectorAll('[data-mostrar]')];
const ajustar = (interruptor) => {
  campoDe(interruptor).type = interruptor.checked ? 'text' : 'password';
};

for (const interruptor of interruptores) {
  interruptor.addEventListener('change', () => ajustar(interruptor));
  // Quien vuelve con «Atrás» puede ser otra persona: la contraseña empieza oculta y vacía
  window.addEventListener('pageshow', (evento) => {
    interruptor.checked = false;
    ajustar(interruptor);
    if (evento.persisted) campoDe(interruptor).value = '';
  });
}

for (const formulario of document.forms) {
  // Las páginas que aún vienen de Keycloak usan <input type="submit">
  const boton = formulario.querySelector('[type="submit"]');
  if (!boton) continue;

  formulario.addEventListener('submit', () => {
    // Como texto, el navegador guardaría la contraseña entre sus sugerencias
    for (const interruptor of interruptores) campoDe(interruptor).type = 'password';
    // Un segundo clic mandaría la misma solicitud dos veces
    boton.disabled = true;
  });
  // Al volver con «Atrás» la página puede reaparecer como quedó
  window.addEventListener('pageshow', () => {
    boton.disabled = false;
  });
}
