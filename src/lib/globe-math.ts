// Small, dependency-free maths for the home globe. y is up; latitude/longitude in degrees.
export type Vec3 = [number, number, number];
export type LatLon = [number, number];

const RAD = Math.PI / 180;

export function latLonToVec3(lat: number, lon: number, r = 1): Vec3 {
  const p = lat * RAD, l = lon * RAD;
  return [r * Math.cos(p) * Math.sin(l), r * Math.sin(p), r * Math.cos(p) * Math.cos(l)];
}

/** Great-circle path from a to b lifted off the globe; the peak height grows with distance. */
export function arcPoints(a: LatLon, b: LatLon, n: number): Vec3[] {
  const va = latLonToVec3(a[0], a[1]);
  const vb = latLonToVec3(b[0], b[1]);
  const dot = Math.min(1, Math.max(-1, va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2]));
  const omega = Math.acos(dot);
  const lift = 0.15 + 0.25 * (omega / Math.PI);
  const out: Vec3[] = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1);
    let s0 = 1 - t, s1 = t;
    if (omega > 1e-6) {
      s0 = Math.sin((1 - t) * omega) / Math.sin(omega);
      s1 = Math.sin(t * omega) / Math.sin(omega);
    }
    const r = 1 + lift * Math.sin(Math.PI * t);
    out.push([(s0 * va[0] + s1 * vb[0]) * r, (s0 * va[1] + s1 * vb[1]) * r, (s0 * va[2] + s1 * vb[2]) * r]);
  }
  return out;
}

export function shouldLoadGlobe(env: { reducedMotion: boolean; saveData: boolean; webgl: boolean; deviceMemory?: number }): boolean {
  if (env.reducedMotion || env.saveData || !env.webgl) return false;
  if (typeof env.deviceMemory === 'number' && env.deviceMemory < 2) return false;
  return true;
}
