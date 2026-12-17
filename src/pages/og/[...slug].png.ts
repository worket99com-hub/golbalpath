import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import type { APIContext } from 'astro';
import { ogPages, type OgPage } from '../../lib/og-pages';

const require = createRequire(import.meta.url);
const font = (pkg: string, file: string) => readFileSync(require.resolve(`@fontsource/${pkg}/files/${file}`));

export async function getStaticPaths() {
  return (await ogPages()).map((p) => {
    const clean = p.path.replace(/^\/|\/$/g, '');
    return { params: { slug: clean === '' ? 'index' : clean }, props: { page: p } };
  });
}

const h = (type: string, style: Record<string, unknown>, children?: unknown) => ({ type, props: { style, children } });

export async function GET({ props }: APIContext) {
  const page = props.page as OgPage;
  // satori sizes boxes as content-box: 1200 - 18 border - 2*72 padding; 630 - 2*64 padding
  const tree = h('div', { width: 1038, height: 502, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#05161A', padding: '64px 72px', borderLeft: '18px solid #3DDC97', fontFamily: 'Instrument Sans', color: '#E8F5F0' }, [
    h('div', { display: 'flex', alignItems: 'center', gap: 18, fontFamily: 'Unbounded', fontSize: 34, color: '#FFFFFF' }, [
      h('div', { width: 26, height: 26, borderRadius: 13, background: '#F4B740' }),
      'GlobalPath',
    ]),
    h('div', { display: 'flex', flexDirection: 'column', gap: 18 }, [
      h('div', { display: 'flex', fontSize: 30, color: '#9CC3B7' }, page.kicker),
      h('div', { display: 'flex', fontFamily: 'Unbounded', fontSize: page.title.length > 48 ? 54 : 66, lineHeight: 1.12, color: '#FFFFFF' }, page.title),
    ]),
    h('div', { display: 'flex', fontSize: 26, color: '#9CC3B7' }, 'For Pakistani passport holders. Every fact with its official source.'),
  ]);
  const svg = await satori(tree as never, {
    width: 1200,
    height: 630,
    fonts: [
      { name: 'Unbounded', data: font('unbounded', 'unbounded-latin-600-normal.woff'), weight: 600, style: 'normal' },
      { name: 'Instrument Sans', data: font('instrument-sans', 'instrument-sans-latin-400-normal.woff'), weight: 400, style: 'normal' },
    ],
  });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
}
