import { describe, expect, test } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { FLAG_CODE, flagSrc, mapSrc } from '../../src/lib/flags';

const countries = readdirSync('src/content/countries').map((f) => f.replace(/\.[a-z]+$/, ''));
const file = (src: string) => `public${src}`;

describe('flags and maps', () => {
  test.each(countries)('%s has a flag and a real map', (slug) => {
    expect(existsSync(file(flagSrc(slug)))).toBe(true);
    const map = readFileSync(file(mapSrc(slug)), 'utf8');
    expect(map).toContain('<path');
    expect(statSync(file(mapSrc(slug))).size).toBeLessThan(15_000);
  });
  test('Schengen uses the EU flag', () => {
    expect(FLAG_CODE.schengen).toBe('eu');
    expect(flagSrc('schengen')).toBe('/flags/schengen.svg');
  });
  test('flag files are plain SVG without scripts or outside links', () => {
    for (const slug of countries) {
      const svg = readFileSync(file(flagSrc(slug)), 'utf8');
      expect(svg.startsWith('<svg')).toBe(true);
      expect(svg).not.toMatch(/<script|on\w+=|href="https?:/i);
    }
  });
  test('borders data', () => {
    const b = JSON.parse(readFileSync('public/globe/borders.json', 'utf8')) as { borders: number[][][]; covered: Record<string, number[][][]> };
    expect(b.borders.length).toBeGreaterThan(100);
    expect(b.borders[0][0]).toHaveLength(2);
    expect(Object.keys(b.covered).sort()).toEqual([...countries].sort());
    expect(statSync('public/globe/borders.json').size).toBeLessThan(160_000);
  });
  test('earth images exist within size limits', () => {
    expect(statSync('public/globe/earth-2k.webp').size).toBeLessThan(350_000);
    expect(statSync('public/globe/earth-1k.webp').size).toBeLessThan(120_000);
    expect(statSync('public/globe/poster.webp').size).toBeLessThan(120_000);
    expect(statSync('public/brand/earth-64.webp').size).toBeLessThan(10_000);
  });
});
