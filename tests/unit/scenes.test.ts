import { describe, expect, test } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';
import { XMLValidator } from 'fast-xml-parser';
import { SCENES } from '../../src/lib/scenes';

const slugs = readdirSync('src/content/countries').map((f) => parse(readFileSync(`src/content/countries/${f}`, 'utf8')).slug as string);

describe('country scenes', () => {
  test('every country has a scene', () => {
    for (const s of slugs) expect(SCENES, s).toHaveProperty(s);
  });
  test('each layer is well-formed SVG markup', () => {
    for (const [slug, sc] of Object.entries(SCENES)) {
      for (const layer of ['far', 'landmark', 'near'] as const) {
        const ok = XMLValidator.validate(`<svg xmlns="http://www.w3.org/2000/svg">${sc[layer]}</svg>`);
        expect(ok, `${slug}.${layer}`).toBe(true);
      }
      expect(sc.sky).toHaveLength(2);
      expect(sc.accent).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });
});
