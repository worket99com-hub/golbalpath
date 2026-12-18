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

/** Scroll reveal for [data-reveal] and count-up for [data-count]. Things already on screen are left alone. */
export function initReveal(formatPKR: (n: number) => string, animateNumber: (el: HTMLElement, from: number, to: number, f: (n: number) => string) => void) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const onScreen = (el: Element) => { const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };
  const reveals = [...document.querySelectorAll<HTMLElement>('[data-reveal]')];
  const counts = [...document.querySelectorAll<HTMLElement>('[data-count]')].filter((el) => !onScreen(el));
  for (const el of reveals) if (onScreen(el)) el.classList.add('is-in');
  document.documentElement.classList.add('motion-on');
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const el = e.target as HTMLElement;
      io.unobserve(el);
      if (el.dataset.count !== undefined) animateNumber(el, 0, Number(el.dataset.count), formatPKR);
      else el.classList.add('is-in');
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  for (const el of reveals) if (!el.classList.contains('is-in')) io.observe(el);
  for (const el of counts) io.observe(el);
}
