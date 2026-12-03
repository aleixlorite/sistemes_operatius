/* Interaccions suaus: llum que segueix el punter a les targetes
   i dispersió de color (prisma) al títol segons la posició del ratolí. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement;
  let frame = 0;
  document.addEventListener('pointermove', (e) => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      root.style.setProperty('--px', (((e.clientX / innerWidth) - 0.5) * 12).toFixed(2));
      const card = e.target.closest && e.target.closest('.targeta');
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      }
    });
  }, { passive: true });
})();
