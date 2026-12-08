// Dibuja la regla de garantía: 12 meses, relleno transcurrido y aguja en "hoy".
document.querySelectorAll('.ruler').forEach((el) => {
  const f = Math.max(0, Math.min(1, parseFloat(el.dataset.f || '0')));
  const parts = ['<div class="ruler__track"></div>'];
  if (f > 0) parts.push(`<div class="ruler__fill" style="width:${(f * 100).toFixed(1)}%"></div>`);
  for (let m = 0; m <= 12; m++) {
    const left = m === 12 ? 'calc(100% - 1px)' : `${((m / 12) * 100).toFixed(2)}%`;
    parts.push(`<div class="ruler__tick${m % 3 === 0 ? ' ruler__tick--q' : ''}" style="left:${left}"></div>`);
  }
  parts.push(`<div class="ruler__needle" style="left:calc(${(f * 100).toFixed(1)}% - 1.5px)"></div>`);
  el.innerHTML = parts.join('');
});
