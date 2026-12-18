import { describe, expect, test } from 'vitest';
import { precacheList, routeFor, cachesToDelete, renderSW } from '../../scripts/sw-build.mjs';

describe('precacheList', () => {
  const files = [
    'index.html', 'tools/kharcha-planner/index.html', 'tools/checklist/index.html', 'offline/index.html',
    'visa/uk/visit/index.html', '_astro/Base.abc.css', '_astro/unbounded-latin-600-normal.x.woff2',
    '_astro/unbounded-latin-ext-600-normal.x.woff2', '_astro/x-cyrillic-500.woff2', '_astro/unbounded-latin-600-normal.x.woff',
    '_astro/page.js', 'favicon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'og/index.png',
  ];

  test('keeps the shell pages, css, latin woff2 fonts and small icons only', () => {
    expect(precacheList(files).sort()).toEqual([
      '/', '/_astro/Base.abc.css', '/_astro/unbounded-latin-600-normal.x.woff2', '/favicon.svg', '/icons/icon-192.png',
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
