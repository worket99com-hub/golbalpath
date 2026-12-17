export type MetaInput = { title: string; description: string; path: string; lang: 'en' | 'ur'; altPath?: string };
export type Meta = { title: string; description: string; canonical: string; alternates: { lang: string; href: string }[] };

const slash = (p: string) => (p.endsWith('/') ? p : `${p}/`);

export function buildMeta(m: MetaInput, site: URL): Meta {
  const canonical = new URL(slash(m.path), site).toString();
  return {
    title: m.title.includes('GlobalPath') ? m.title : `${m.title} | GlobalPath`,
    description: m.description,
    canonical,
    alternates: m.altPath
      ? [
          { lang: m.lang, href: canonical },
          { lang: m.lang === 'en' ? 'ur' : 'en', href: new URL(slash(m.altPath), site).toString() },
        ]
      : [],
  };
}

export function ogPathFor(path: string): string {
  const clean = path.replace(/^\/|\/$/g, '');
  return `/og/${clean === '' ? 'index' : clean}.png`;
}

export type ThirdParty = { kind: 'ga4' | 'adsense' | 'cloudflare'; src: string; id: string };

/** Script tags for analytics and ads, only for well-formed ids (env values never reach the page unchecked). */
export function thirdPartyScripts(env: Record<string, string | undefined>): ThirdParty[] {
  const out: ThirdParty[] = [];
  const ga = env.PUBLIC_GA4_ID;
  if (ga && /^G-[A-Z0-9]{4,20}$/.test(ga)) out.push({ kind: 'ga4', id: ga, src: `https://www.googletagmanager.com/gtag/js?id=${ga}` });
  const ads = env.PUBLIC_ADSENSE_CLIENT;
  if (ads && /^ca-pub-\d{1,20}$/.test(ads)) out.push({ kind: 'adsense', id: ads, src: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ads}` });
  const cf = env.PUBLIC_CF_BEACON;
  if (cf && /^[A-Za-z0-9]{2,64}$/.test(cf)) out.push({ kind: 'cloudflare', id: cf, src: 'https://static.cloudflareinsights.com/beacon.min.js' });
  return out;
}
