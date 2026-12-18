#!/usr/bin/env node
// Fails when any built page loads more than 100 KB (gzip) of its own JavaScript.
// Counts local <script src> files, inline module scripts, and their static imports; dynamic imports
// (lazy chunks) and lazy globe chunks (_astro/globe-*.js) are excluded.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, relative, dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

export const LIMIT = 100 * 1024;
export const GLOBE_LIMIT = 200 * 1024;
const STATIC_IMPORT = /(?:^|[;\s}])(?:import\s*(?:[\w*{}\s,$]+?\s*from\s*)?|export\s*[\w*{}\s,$]*?\s*from\s*)["']([^"']+\.js)["']/g;

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

function importsOf(code, fromUrlPath) {
  return [...code.matchAll(STATIC_IMPORT)].map((m) => posix.normalize(posix.join(posix.dirname(fromUrlPath), m[1])));
}

export function scriptBudget(distDir) {
  const pages = walk(distDir).filter((p) => p.endsWith('index.html') && !p.includes(`${join('admin', '')}`));
  return pages.map((page) => {
    const html = readFileSync(page, 'utf8');
    const seen = new Set();
    let bytes = 0;
    const queue = [];
    for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
      const attrs = m[1];
      const src = attrs.match(/\bsrc="([^"]+)"/)?.[1];
      if (src) {
        if (src.startsWith('/')) queue.push(src);
      } else if (/type="module"/.test(attrs)) {
        bytes += gzipSync(m[2]).length;
        queue.push(...importsOf(m[2], '/' + relative(distDir, page).split('\\').join('/')));
      }
    }
    while (queue.length) {
      const url = queue.shift();
      if (seen.has(url) || /\/globe-[^/]*\.js$/i.test(url)) continue;
      seen.add(url);
      const file = join(distDir, url);
      if (!existsSync(file)) continue;
      const code = readFileSync(file);
      bytes += gzipSync(code).length;
      queue.push(...importsOf(code.toString(), url));
    }
    return { page: relative(distDir, page).split('\\').join('/'), files: [...seen].filter((u) => existsSync(join(distDir, u))).map((u) => u.replace(/^\//, '')), gzipBytes: bytes };
  });
}

/** gzip bytes of the lazy globe: every _astro/globe-*.js file plus its static imports, each counted once. */
export function globeBudget(distDir) {
  const astro = join(distDir, '_astro');
  if (!existsSync(astro)) return 0;
  const queue = readdirSync(astro).filter((n) => /^globe-.*\.js$/i.test(n)).map((n) => `/_astro/${n}`);
  const seen = new Set();
  let bytes = 0;
  while (queue.length) {
    const url = queue.shift();
    if (seen.has(url)) continue;
    seen.add(url);
    const file = join(distDir, url);
    if (!existsSync(file)) continue;
    const code = readFileSync(file);
    bytes += gzipSync(code).length;
    queue.push(...importsOf(code.toString(), url));
  }
  return bytes;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
  const rows = scriptBudget(dist).sort((a, b) => b.gzipBytes - a.gzipBytes);
  for (const r of rows.slice(0, 8)) console.log(`${(r.gzipBytes / 1024).toFixed(1).padStart(6)} KB  ${r.page}`);
  const over = rows.filter((r) => r.gzipBytes > LIMIT);
  if (over.length) {
    console.error(`Over the 100 KB budget: ${over.map((r) => r.page).join(', ')}`);
    process.exit(1);
  }
  console.log(`All ${rows.length} pages within 100 KB gzip.`);
  const globe = globeBudget(dist);
  console.log(`Globe chunk: ${(globe / 1024).toFixed(1)} KB gzip (limit ${GLOBE_LIMIT / 1024} KB).`);
  if (globe > GLOBE_LIMIT) {
    console.error('Globe chunk over its 200 KB budget.');
    process.exit(1);
  }
}
