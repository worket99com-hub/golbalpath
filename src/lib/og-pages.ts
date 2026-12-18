import { getCollection } from 'astro:content';
import { PURPOSE_LABEL } from './labels';

export type OgPage = { path: string; title: string; kicker: string };

export async function ogPages(): Promise<OgPage[]> {
  const countries = (await getCollection('countries')).map((c) => c.data);
  const guides = (await getCollection('guides')).map((g) => g.data).filter((g) => countries.find((c) => c.slug === g.country)?.purposes.includes(g.purpose));
  const pk = await getCollection('pakistan');
  const updates = await getCollection('updates');
  const interview = (await getCollection('interview')).map((s) => s.data);
  return [
    { path: '/', title: 'Where do you want to go?', kicker: 'Visa guides and tools for Pakistanis' },
    { path: '/ur/', title: 'Visa guides and tools, in Urdu', kicker: 'For Pakistani passport holders' },
    { path: '/visa/', title: 'Choose a country', kicker: 'Visa guides' },
    { path: '/tools/kharcha-planner/', title: 'How much will the trip cost?', kicker: 'Kharcha Planner' },
    { path: '/tools/checklist/', title: 'Your document checklist', kicker: 'Checklist' },
    { path: '/tools/compare/', title: 'Compare countries side by side', kicker: 'Compare' },
    { path: '/search/', title: 'Search GlobalPath', kicker: 'Search' },
    { path: '/tools/visa-checker/', title: 'How strong is your visa file?', kicker: 'Visa chance checker' },
    { path: '/tools/interview-practice/', title: 'Visa interview practice', kicker: 'Interview practice' },
    ...interview.map((s) => ({ path: `/tools/interview-practice/${s.id}/`, title: s.title_en, kicker: 'Interview practice' })),
    { path: '/pakistan/', title: 'Paperwork in Pakistan', kicker: 'Before you travel' },
    { path: '/updates/', title: 'Visa updates', kicker: 'News that affects Pakistani applicants' },
    { path: '/about/', title: 'About GlobalPath', kicker: 'GlobalPath' },
    { path: '/contact/', title: 'Contact', kicker: 'GlobalPath' },
    { path: '/privacy/', title: 'Privacy policy', kicker: 'GlobalPath' },
    { path: '/disclaimer/', title: 'Disclaimer', kicker: 'GlobalPath' },
    { path: '/offline/', title: 'You are offline', kicker: 'GlobalPath app' },
    ...countries.map((c) => ({ path: `/visa/${c.slug}/`, title: `${c.name_en} visa for Pakistanis`, kicker: 'Visa guide' })),
    ...guides.map((g) => ({
      path: `/visa/${g.country}/${g.purpose}/`,
      title: `${countries.find((c) => c.slug === g.country)!.name_en} ${PURPOSE_LABEL[g.purpose].en.toLowerCase()}`,
      kicker: 'Documents, fee and cost in rupees',
    })),
    ...pk.map((p) => ({ path: `/pakistan/${p.id}/`, title: p.data.title_en, kicker: 'Pakistan guide' })),
    ...updates.map((u) => ({ path: `/updates/${u.id}/`, title: u.data.title_en, kicker: `Update, ${u.data.date}` })),
  ];
}
