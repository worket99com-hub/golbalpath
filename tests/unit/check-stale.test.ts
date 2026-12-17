import { describe, expect, test } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findStale, formatReport } from '../../scripts/check-stale.mjs';
import { scriptBudget } from '../../scripts/js-budget.mjs';

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'gp-'));
  mkdirSync(join(root, 'content/guides'), { recursive: true });
  mkdirSync(join(root, 'content/pakistan'), { recursive: true });
  mkdirSync(join(root, 'data'), { recursive: true });
  writeFileSync(join(root, 'content/guides/a-visit.yaml'), 'fee:\n  value: { amount: 1, currency: EUR }\n  source: https://x.gov\n  checked_on: "2026-08-20"\nprocessing_days:\n  value: { min: 1, max: 2 }\n  source: https://x.gov\n  checked_on: "2026-12-01"\n');
  writeFileSync(join(root, 'content/pakistan/p.md'), '---\ntitle_en: P\nsource: https://x.gov\nchecked_on: "2026-01-01"\n---\nBody');
  writeFileSync(join(root, 'data/fx.json'), JSON.stringify({ checked_on: '2026-12-15', pkr_per: {} }));
  return root;
}

describe('check-stale', () => {
  test('lists facts older than 90 days with file, field, date and age', () => {
    const rows = findStale(fixture(), new Date('2026-12-18'));
    expect(rows).toEqual([
      { file: 'content/guides/a-visit.yaml', field: 'fee', checked_on: '2026-08-20', days: 120 },
      { file: 'content/pakistan/p.md', field: '(page)', checked_on: '2026-01-01', days: 351 },
    ]);
    expect(formatReport(rows)).toContain('content/guides/a-visit.yaml — fee — 2026-08-20 — 120 days');
  });
  test('an all-fresh tree reports nothing', () => {
    expect(findStale(fixture(), new Date('2026-01-02')).length).toBe(0);
  });
});

describe('js-budget', () => {
  test('sums gzip size of local scripts and their static imports, skipping globe chunks', () => {
    const root = mkdtempSync(join(tmpdir(), 'gpd-'));
    mkdirSync(join(root, '_astro'), { recursive: true });
    writeFileSync(join(root, 'index.html'), '<script type="module" src="/_astro/a.js"></script><script src="https://cdn.example.com/x.js"></script>');
    writeFileSync(join(root, '_astro/a.js'), 'import "./b.js"; import("./globe.js"); console.log(1)');
    writeFileSync(join(root, '_astro/b.js'), 'export const b = 2;');
    writeFileSync(join(root, '_astro/globe.js'), 'x'.repeat(500000));
    const r = scriptBudget(root);
    expect(r).toHaveLength(1);
    expect(r[0].page).toBe('index.html');
    expect(r[0].files.sort()).toEqual(['_astro/a.js', '_astro/b.js']);
    expect(r[0].gzipBytes).toBeGreaterThan(0);
    expect(r[0].gzipBytes).toBeLessThan(500);
  });
});
