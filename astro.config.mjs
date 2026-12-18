// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { fileURLToPath } from 'node:url';
import { writeServiceWorker } from './scripts/sw-build.mjs';

const serviceWorker = {
  name: 'globalpath-service-worker',
  hooks: {
    'astro:build:done': ({ dir, logger }) => {
      const { version, count } = writeServiceWorker(fileURLToPath(dir), fileURLToPath(new URL('./src/sw/sw-template.js', import.meta.url)));
      logger.info(`sw.js ${version}: ${count} files precached`);
    },
  },
};

const SITE = process.env.SITE || 'https://globalpath.pk';

export default defineConfig({
  site: SITE,
  trailingSlash: 'always',
  build: { format: 'directory' },
  i18n: {
    locales: ['en', 'ur'],
    defaultLocale: 'en',
    routing: { prefixDefaultLocale: false },
  },
  vite: {
    build: {
      rollupOptions: {
        output: {
          // three.js goes into a chunk named globe-three so the page budget skips it and the globe budget counts it.
          manualChunks: (id) => (id.includes('node_modules/three/') ? 'globe-three' : undefined),
        },
      },
    },
  },
  integrations: [sitemap({ filter: (page) => !page.includes('/offline/') }), serviceWorker],
});
