// Dibuja la regla de garantía: 12 meses y pintado lo que queda. data-f: parte ya transcurrida, de 0 a 1.
document.querySelectorAll('.ruler').forEach((el) => {
  const queda = el.classList.contains('ruler--anulada') ? 0 : 1 - Math.max(0, Math.min(1, parseFloat(el.dataset.f || '0')));
  const marcas = Array.from({ length: 13 }, (_, m) => `<div class="ruler__tick" style="left:${(m / 12 * 100).toFixed(2)}%"></div>`).join('');
  el.innerHTML = `<div class="ruler__track"></div>${queda ? `<div class="ruler__fill" style="width:${(queda * 100).toFixed(1)}%"></div>` : ''}${marcas}`;
});
