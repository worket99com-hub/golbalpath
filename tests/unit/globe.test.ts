import { describe, expect, test } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';
import { latLonToVec3, arcPoints, shouldLoadGlobe } from '../../src/lib/globe-math';
import geo from '../../src/data/geo.json';
import dots from '../../src/data/land-dots.json';

const close = (a: number[], b: number[]) => a.every((v, i) => Math.abs(v - b[i]) < 1e-9);
const len = (v: number[]) => Math.hypot(...v);
const angle = (a: [number, number], b: [number, number]) => {
  const [p1, l1, p2, l2] = [a[0], a[1], b[0], b[1]].map((d) => (d * Math.PI) / 180);
  return Math.acos(Math.min(1, Math.sin(p1) * Math.sin(p2) + Math.cos(p1) * Math.cos(p2) * Math.cos(l1 - l2)));
};

describe('latLonToVec3', () => {
  test('y is up, (0,0) faces +z, (0,90) faces +x', () => {
    expect(close(latLonToVec3(0, 0), [0, 0, 1])).toBe(true);
    expect(close(latLonToVec3(0, 90), [1, 0, 0])).toBe(true);
    expect(close(latLonToVec3(90, 0), [0, 1, 0])).toBe(true);
    expect(close(latLonToVec3(0, 0, 2), [0, 0, 2])).toBe(true);
  });
});

describe('arcPoints', () => {
  const a: [number, number] = [31.52, 74.4];
  const b: [number, number] = [51.51, -0.13];
  const pts = arcPoints(a, b, 48);
  test('starts and ends on the sphere at the two places', () => {
    expect(pts).toHaveLength(48);
    expect(Math.hypot(...pts[0].map((v, i) => v - latLonToVec3(...a)[i]))).toBeLessThan(1e-6);
    expect(Math.hypot(...pts[47].map((v, i) => v - latLonToVec3(...b)[i]))).toBeLessThan(1e-6);
  });
  test('rises above the globe, higher for longer flights', () => {
    const peak = Math.max(...pts.map(len));
    expect(peak).toBeGreaterThan(1.15);
    expect(peak).toBeCloseTo(1 + 0.15 + 0.25 * (angle(a, b) / Math.PI), 2);
  });
});

describe('shouldLoadGlobe', () => {
  const ok = { reducedMotion: false, saveData: false, webgl: true, deviceMemory: 4 };
  test('loads on a capable phone', () => expect(shouldLoadGlobe(ok)).toBe(true));
  test('loads when device memory is unknown', () => expect(shouldLoadGlobe({ ...ok, deviceMemory: undefined })).toBe(true));
  test('skips for reduced motion, data saver, no WebGL or low memory', () => {
    expect(shouldLoadGlobe({ ...ok, reducedMotion: true })).toBe(false);
    expect(shouldLoadGlobe({ ...ok, saveData: true })).toBe(false);
    expect(shouldLoadGlobe({ ...ok, webgl: false })).toBe(false);
    expect(shouldLoadGlobe({ ...ok, deviceMemory: 1 })).toBe(false);
  });
});

describe('globe data', () => {
  test('every country except the Schengen hub has a destination', () => {
    const slugs = readdirSync('src/content/countries').map((f) => parse(readFileSync(`src/content/countries/${f}`, 'utf8')).slug as string);
    for (const s of slugs.filter((s) => s !== 'schengen')) expect(geo.destinations, s).toHaveProperty(s);
    expect(Object.keys(geo.origins).sort()).toEqual(['ISB', 'KHI', 'LHE']);
  });
  test('land dots cover land and skip open ocean', () => {
    const d = dots as [number, number][];
    expect(d.length).toBeGreaterThanOrEqual(2000);
    expect(d.length).toBeLessThanOrEqual(9000);
    expect(d.some((p) => angle(p, [31.5, 74.3]) < (3 * Math.PI) / 180)).toBe(true);
    expect(d.some((p) => angle(p, [0, -150]) < (3 * Math.PI) / 180)).toBe(false);
  });
});
