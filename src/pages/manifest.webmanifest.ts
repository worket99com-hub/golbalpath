import type { APIRoute } from 'astro';

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      name: 'GlobalPath',
      short_name: 'GlobalPath',
      description: 'Visa guides, trip cost planner and document checklist for Pakistani passport holders.',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      background_color: '#05161A',
      theme_color: '#05161A',
      icons: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
      shortcuts: [
        { name: 'Kharcha planner', url: '/tools/kharcha-planner/', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
        { name: 'Document checklist', url: '/tools/checklist/', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      ],
    }),
    { headers: { 'Content-Type': 'application/manifest+json' } },
  );
