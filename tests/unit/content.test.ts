import { describe, expect, test } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { countrySchema, guideSchema, citySchema } from '../../src/lib/schemas';

const root = join(__dirname, '../../src');
const load = (dir: string) =>
  existsSync(join(root, 'content', dir))
    ? readdirSync(join(root, 'content', dir)).filter((f) => f.endsWith('.yaml')).map((f) => ({ file: `${dir}/${f}`, data: parse(readFileSync(join(root, 'content', dir, f), 'utf8')) }))
    : [];

const countries = load('countries');
const guides = load('guides');
const cities = load('cities');
const fx = JSON.parse(readFileSync(join(root, 'data/fx.json'), 'utf8'));
const docs = parse(readFileSync(join(root, 'data/documents.yaml'), 'utf8')) as { id: string }[];

function currencies(node: unknown, out: string[] = []): string[] {
  if (Array.isArray(node)) node.forEach((n) => currencies(n, out));
  else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (k === 'currency' && typeof v === 'string') out.push(v);
      else currencies(v, out);
    }
  }
  return out;
}

describe('content files', () => {
  test('there is content to check', () => {
    expect(countries.length).toBeGreaterThan(0);
    expect(guides.length).toBeGreaterThan(0);
  });
  test.each([...countries.map((c) => ['country', c] as const), ...guides.map((g) => ['guide', g] as const), ...cities.map((c) => ['city', c] as const)])(
    '%s %s matches its schema',
    (kind, entry) => {
      const schema = kind === 'country' ? countrySchema : kind === 'guide' ? guideSchema : citySchema;
      const r = schema.safeParse(entry.data);
      expect(r.success, `${entry.file}: ${r.success ? '' : JSON.stringify(r.error.issues)}`).toBe(true);
    },
  );
  test('all currencies in fx.json', () => {
    for (const e of [...countries, ...guides, ...cities]) {
      for (const c of currencies(e.data)) {
        expect(c === 'PKR' || c in fx.pkr_per, `${e.file} uses ${c}, missing from fx.json`).toBe(true);
      }
    }
  });
  test('every guide document id exists in documents.yaml', () => {
    const ids = new Set(docs.map((d) => d.id));
    for (const g of guides) for (const d of g.data.documents) expect(ids.has(d.id), `${g.file}: ${d.id}`).toBe(true);
  });
  test('every guide country and main_city resolve', () => {
    const cs = new Set(countries.map((c) => c.data.slug));
    const ci = new Set(cities.map((c) => c.data.slug));
    for (const g of guides) {
      expect(cs.has(g.data.country), `${g.file}: country ${g.data.country}`).toBe(true);
      if (g.data.main_city) expect(ci.has(g.data.main_city), `${g.file}: city ${g.data.main_city}`).toBe(true);
    }
  });
  test('every guide purpose is listed by its country', () => {
    for (const g of guides) {
      const c = countries.find((x) => x.data.slug === g.data.country)!;
      expect(c.data.purposes).toContain(g.data.purpose);
    }
  });
});
