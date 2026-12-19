import { describe, expect, test } from 'vitest';
import { precacheList, routeFor, cachesToDelete, renderSW, networkFirst } from '../../scripts/sw-build.mjs';

describe('precacheList', () => {
  const files = [
    'index.html', 'tools/kharcha-planner/index.html', 'tools/checklist/index.html', 'offline/index.html',
    'visa/uk/visit/index.html', '_astro/Base.abc.css', '_astro/unbounded-latin-600-normal.x.woff2',
    '_astro/unbounded-latin-ext-600-normal.x.woff2', '_astro/x-cyrillic-500.woff2', '_astro/unbounded-latin-600-normal.x.woff',
    '_astro/page.js', 'favicon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'og/index.png', 'brand/earth-64.webp', 'globe/earth-2k.webp',
  ];

  test('keeps the shell pages, css, latin woff2 fonts, the logo and small icons only', () => {
    expect(precacheList(files).sort()).toEqual([
      '/', '/_astro/Base.abc.css', '/_astro/unbounded-latin-600-normal.x.woff2', '/brand/earth-64.webp', '/favicon.svg', '/icons/icon-192.png',
      '/offline/', '/tools/checklist/', '/tools/kharcha-planner/',
    ]);
  });

  test('drops guide pages and other font subsets', () => {
    const list = precacheList(files);
    expect(list).not.toContain('/visa/uk/visit/');
    expect(list).not.toContain('/_astro/x-cyrillic-500.woff2');
  });
});

describe('routeFor', () => {
  test('cross-origin requests are never handled', () => {
    expect(routeFor('https://pagead2.googlesyndication.com/x.js', 'http://a.test', 'no-cors')).toBe('skip');
  });
  test('navigations are pages', () => {
    expect(routeFor('http://a.test/visa/uk/visit/', 'http://a.test', 'navigate')).toBe('page');
  });
  test('build assets and icons are assets', () => {
    expect(routeFor('http://a.test/_astro/a.css', 'http://a.test', 'no-cors')).toBe('asset');
    expect(routeFor('http://a.test/icons/icon-192.png', 'http://a.test', 'no-cors')).toBe('asset');
    expect(routeFor('http://a.test/brand/earth-64.webp', 'http://a.test', 'no-cors')).toBe('asset');
  });
  test('anything else is left to the network', () => {
    expect(routeFor('http://a.test/manifest.webmanifest', 'http://a.test', 'cors')).toBe('skip');
  });
});

describe('cachesToDelete', () => {
  test('deletes every cache not from this version', () => {
    expect(cachesToDelete(['gp-pages-v1', 'gp-pages-v2', 'other'], 'v2')).toEqual(['gp-pages-v1', 'other']);
  });
});

describe('renderSW', () => {
  test('inlines version, list and routing', () => {
    const out = renderSW('/*INJECT*/\nself.addEventListener("fetch", () => {});', ['/'], 'v2');
    expect(out).toContain('const VERSION = "v2"');
    expect(out).toContain('const PRECACHE = ["/"]');
    expect(out).toContain('function routeFor');
    expect(out).toContain('function cachesToDelete');
    expect(out).not.toContain('/*INJECT*/');
  });
});

describe('cachesToDelete keeps saved guides across deploys', () => {
  test('the pages cache is never deleted, old static caches are', () => {
    expect(cachesToDelete(['gp-pages', 'gp-static-v1', 'gp-static-v2'], 'v2')).toEqual(['gp-static-v1']);
  });
});

describe('networkFirst', () => {
  const later = <T,>(ms: number, v: T) => new Promise<T>((r) => setTimeout(() => r(v), ms));
  const res = (body: string) => ({ ok: true, body, clone() { return this; } });
  const deps = (over: Record<string, unknown>) => ({
    fetch: () => later(5, res('net')), match: async () => undefined, put: async () => {}, offline: async () => 'offline', timeoutMs: 20, ...over,
  });

  test('a slow network with nothing saved waits for the network instead of showing the offline page', async () => {
    const out = await networkFirst('/visa/uk/visit/', deps({ fetch: () => later(60, res('net')) }));
    expect(out.body).toBe('net');
  });
  test('a slow network with a saved copy shows the saved copy', async () => {
    const out = await networkFirst('/visa/uk/visit/', deps({ fetch: () => later(60, res('net')), match: async () => 'saved' }));
    expect(out).toBe('saved');
  });
  test('no network and nothing saved shows the offline page', async () => {
    const out = await networkFirst('/x/', deps({ fetch: () => Promise.reject(new Error('offline')) }));
    expect(out).toBe('offline');
  });
  test('a fast network answer is saved and returned', async () => {
    const saved: unknown[] = [];
    const out = await networkFirst('/x/', deps({ put: async (_r: unknown, v: unknown) => { saved.push(v); } }));
    expect(out.body).toBe('net');
    expect(saved).toHaveLength(1);
  });
});
