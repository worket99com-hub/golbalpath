/** Depth parallax for country scenes: pointer on desktop, scroll everywhere. Off under reduced motion. */
export function initParallax() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const scenes = [...document.querySelectorAll<HTMLElement>('[data-scene]')];
  if (!scenes.length) return;
  let px = 0;
  let raf = 0;
  const update = () => {
    raf = 0;
    for (const s of scenes) {
      const r = s.getBoundingClientRect();
      const sy = Math.max(-1, Math.min(1, (innerHeight / 2 - (r.top + r.height / 2)) / innerHeight));
      s.style.setProperty('--sy', sy.toFixed(3));
      s.style.setProperty('--px', px.toFixed(3));
    }
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener('scroll', queue, { passive: true });
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    addEventListener('pointermove', (e) => { px = (e.clientX / innerWidth) * 2 - 1; queue(); }, { passive: true });
  }
  update();
}
