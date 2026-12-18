/** Cubic ease-out, clamped to 0..1. */
export function easeOut(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - x, 3);
}

/** Whole-rupee value between from and to at progress t. */
export function tweenValue(from: number, to: number, t: number): number {
  return Math.round(from + (to - from) * easeOut(t));
}

/** Counts an element's number up (or down) to its new value; instant under reduced motion. */
export function animateNumber(el: HTMLElement, from: number, to: number, format: (n: number) => string, ms = 600) {
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const prev = (el as HTMLElement & { _raf?: number })._raf;
  if (prev) cancelAnimationFrame(prev);
  if (reduce || from === to || typeof requestAnimationFrame !== 'function') {
    el.textContent = format(to);
    return;
  }
  const start = performance.now();
  const step = (now: number) => {
    const t = (now - start) / ms;
    el.textContent = format(tweenValue(from, to, t));
    (el as HTMLElement & { _raf?: number })._raf = t < 1 ? requestAnimationFrame(step) : undefined;
  };
  (el as HTMLElement & { _raf?: number })._raf = requestAnimationFrame(step);
}
