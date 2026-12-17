import { describe, expect, test } from 'vitest';
import { buildMeta, ogPathFor, thirdPartyScripts } from '../../src/lib/seo';

const site = new URL('https://globalpath.pk');

describe('buildMeta', () => {
  test('canonical is absolute with a trailing slash', () => {
    const m = buildMeta({ title: 'Turkey visa', description: 'd', path: '/visa/turkey/', lang: 'en' }, site);
    expect(m.canonical).toBe('https://globalpath.pk/visa/turkey/');
    expect(m.title).toBe('Turkey visa | GlobalPath');
  });
  test('a path without trailing slash gets one', () => {
    expect(buildMeta({ title: 'x', description: 'd', path: '/about', lang: 'en' }, site).canonical).toBe('https://globalpath.pk/about/');
  });
  test('titles that already name the brand are kept', () => {
    expect(buildMeta({ title: 'GlobalPath: home', description: 'd', path: '/', lang: 'en' }, site).title).toBe('GlobalPath: home');
  });
  test('alternates list both languages when altPath is given', () => {
    const m = buildMeta({ title: 't', description: 'd', path: '/ur/', lang: 'ur', altPath: '/' }, site);
    expect(m.alternates).toEqual([
      { lang: 'ur', href: 'https://globalpath.pk/ur/' },
      { lang: 'en', href: 'https://globalpath.pk/' },
    ]);
  });
  test('no alternates without altPath', () => {
    expect(buildMeta({ title: 't', description: 'd', path: '/x/', lang: 'en' }, site).alternates).toEqual([]);
  });
});

describe('ogPathFor', () => {
  test('maps page paths to png paths', () => {
    expect(ogPathFor('/')).toBe('/og/index.png');
    expect(ogPathFor('/visa/turkey/visit/')).toBe('/og/visa/turkey/visit.png');
    expect(ogPathFor('/ur/')).toBe('/og/ur.png');
  });
});

describe('thirdPartyScripts', () => {
  test('nothing without ids', () => {
    expect(thirdPartyScripts({})).toEqual([]);
  });
  test('GA4, AdSense and Cloudflare when configured', () => {
    const s = thirdPartyScripts({ PUBLIC_GA4_ID: 'G-TEST123', PUBLIC_ADSENSE_CLIENT: 'ca-pub-123', PUBLIC_CF_BEACON: 'tok' });
    expect(s.map((x) => x.kind)).toEqual(['ga4', 'adsense', 'cloudflare']);
    expect(s[0].src).toBe('https://www.googletagmanager.com/gtag/js?id=G-TEST123');
    expect(s[1].src).toBe('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-123');
  });
  test('rejects malformed ids instead of injecting them', () => {
    expect(thirdPartyScripts({ PUBLIC_GA4_ID: 'G-1"><script>', PUBLIC_ADSENSE_CLIENT: 'pub 1' })).toEqual([]);
  });
});
