// Builds dist/sw.js from src/sw/sw-template.js. Pure helpers are exported for tests and inlined into the worker.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';

const SHELL_PAGES = ['index.html', 'tools/kharcha-planner/index.html', 'tools/checklist/index.html', 'offline/index.html'];

/** Dist-relative file paths → URL paths to precache: shell pages, CSS, latin woff2 fonts, favicon and the small icon. */
export function precacheList(files) {
  const out = [];
  for (const f of files) {
    const p = f.split('\\').join('/');
    if (SHELL_PAGES.includes(p)) out.push('/' + p.replace(/index\.html$/, ''));
    else if (/^_astro\/[^/]+\.css$/.test(p)) out.push('/' + p);
    else if (/^_astro\/[^/]+-latin-\d+-normal\.[^/]+\.woff2$/.test(p)) out.push('/' + p);
    else if (p === 'favicon.svg' || p === 'icons/icon-192.png' || p === 'brand/earth-64.webp') out.push('/' + p);
  }
  return out;
}

/** How the worker treats a request: never cross-origin, pages for navigations, cache-first for build assets. */
export function routeFor(url, origin, mode) {
  const u = new URL(url);
  if (u.origin !== origin) return 'skip';
  if (mode === 'navigate') return 'page';
  if (u.pathname.startsWith('/_astro/') || u.pathname.startsWith('/icons/') || u.pathname.startsWith('/brand/')) return 'asset';
  return 'skip';
}

/** Cache names left over from other builds. Saved guides (gp-pages) survive deploys so they keep working offline. */
export function cachesToDelete(names, version) {
  return names.filter((n) => n !== 'gp-pages' && !n.endsWith(`-${version}`));
}

/**
 * Page strategy: the network answers if it can. After timeoutMs a saved copy is shown if there is one; with no saved
 * copy the visitor keeps waiting for the network (slow mobile data is not "offline"). Only a failed request with
 * nothing saved shows the offline page.
 */
export async function networkFirst(request, deps) {
  const network = deps.fetch(request).then(async (res) => {
    if (res.ok) await deps.put(request, res.clone());
    return res;
  });
  network.catch(() => {});
  const timer = new Promise((resolve) => setTimeout(() => resolve('timeout'), deps.timeoutMs));
  try {
    const first = await Promise.race([network, timer]);
    if (first !== 'timeout') return first;
    const saved = await deps.match(request);
    return saved || (await network);
  } catch {
    return (await deps.match(request)) || (await deps.offline());
  }
}

export function renderSW(template, list, version) {
  const head = [
    `const VERSION = ${JSON.stringify(version)};`,
    `const PRECACHE = ${JSON.stringify(list)};`,
    routeFor.toString(),
    cachesToDelete.toString(),
    networkFirst.toString(),
  ].join('\n');
  return template.replace('/*INJECT*/', head);
}

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

/** Writes dist/sw.js; the version is a hash of the precached files, so every content change replaces old caches. */
export function writeServiceWorker(distDir, templatePath) {
  const files = walk(distDir).map((p) => relative(distDir, p).split('\\').join('/'));
  const list = precacheList(files);
  const hash = createHash('sha256');
  for (const url of list) hash.update(readFileSync(join(distDir, url.endsWith('/') ? url + 'index.html' : url)));
  for (const f of files.filter((f) => f.endsWith('.html'))) hash.update(readFileSync(join(distDir, f)));
  const version = hash.digest('hex').slice(0, 10);
  writeFileSync(join(distDir, 'sw.js'), renderSW(readFileSync(templatePath, 'utf8'), list, version));
  return { version, count: list.length };
}
