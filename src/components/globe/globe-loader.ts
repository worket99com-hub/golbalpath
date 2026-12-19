import { shouldLoadGlobe } from '../../lib/globe-math';

function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/** Wires globe taps to the route picker, then loads the 3D scene when the phone can afford it. The poster stays otherwise. */
export function initGlobe(root: HTMLElement) {
  const select = document.querySelector<HTMLSelectElement>('#pick-country');
  root.addEventListener('globe:pick', (e) => {
    const slug = (e as CustomEvent<string>).detail;
    if (!select || ![...select.options].some((o) => o.value === slug)) return;
    select.value = slug;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });

  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  const env = {
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    saveData: !!nav.connection?.saveData,
    webgl: hasWebGL(),
    deviceMemory: nav.deviceMemory,
  };
  if (!shouldLoadGlobe(env)) return;

  const start = async () => {
    const canvas = document.createElement('canvas');
    canvas.dataset.globe = '';
    try {
      const scene = await import('./globe-scene');
      root.append(canvas);
      const globe = scene.mountGlobe(canvas, {
        ...scene.GLOBE_DATA,
        textureUrl: (matchMedia('(min-width: 700px)').matches ? root.dataset.earthHi : root.dataset.earthLo) ?? undefined,
        bordersUrl: root.dataset.borders,
        onPick: (slug) => root.dispatchEvent(new CustomEvent('globe:pick', { detail: slug })),
      });
      select?.addEventListener('change', () => select.value && globe.focus(select.value));
      canvas.addEventListener('globe:ready', () => root.classList.add('is-live'), { once: true });
    } catch {
      canvas.remove();
    }
  };
  if ('requestIdleCallback' in window) requestIdleCallback(() => void start(), { timeout: 3000 });
  else setTimeout(() => void start(), 1200);
}
