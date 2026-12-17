import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function GET({ site }: APIContext) {
  const posts = (await getCollection('updates')).sort((a, b) => b.data.date.localeCompare(a.data.date));
  const items = posts
    .map((p) => {
      const url = new URL(`/updates/${p.id}/`, site).toString();
      return `<item><title>${esc(p.data.title_en)}</title><link>${url}</link><guid>${url}</guid><pubDate>${new Date(p.data.date + 'T00:00:00Z').toUTCString()}</pubDate><description>${esc(p.data.summary_en)}</description></item>`;
    })
    .join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>GlobalPath visa updates</title><link>${new URL('/updates/', site)}</link><description>Visa news for Pakistani passport holders</description>${items}</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
