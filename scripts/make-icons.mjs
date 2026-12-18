#!/usr/bin/env node
// Renders the GlobalPath app icons into public/icons. Run once after changing the logo: node scripts/make-icons.mjs
import { Resvg } from '@resvg/resvg-js';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');
mkdirSync(out, { recursive: true });

// pad: share of the canvas kept empty around the mark (maskable icons need a 20% safe zone).
function svg(size, { pad = 0.18, round = 0.22 } = {}) {
  const s = size, r = s * round, inner = s * (1 - pad * 2), o = s * pad, k = inner / 64;
  const t = (v) => (o + v * k).toFixed(2);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
  <rect width="${s}" height="${s}" rx="${r}" fill="#05161A"/>
  <circle cx="${t(32)}" cy="${t(32)}" r="${(18 * k).toFixed(2)}" fill="none" stroke="#3DDC97" stroke-width="${(4 * k).toFixed(2)}"/>
  <path d="M${t(14)} ${t(32)}H${t(50)}M${t(32)} ${t(14)}c${(-7 * k).toFixed(2)} ${(6 * k).toFixed(2)} ${(-7 * k).toFixed(2)} ${(30 * k).toFixed(2)} 0 ${(36 * k).toFixed(2)}M${t(32)} ${t(14)}c${(7 * k).toFixed(2)} ${(6 * k).toFixed(2)} ${(7 * k).toFixed(2)} ${(30 * k).toFixed(2)} 0 ${(36 * k).toFixed(2)}" fill="none" stroke="#3DDC97" stroke-width="${(3 * k).toFixed(2)}" stroke-linecap="round"/>
  <circle cx="${t(46)}" cy="${t(18)}" r="${(5 * k).toFixed(2)}" fill="#F4B740"/>
</svg>`;
}

const render = (file, size, opts) => writeFileSync(join(out, file), new Resvg(svg(size, opts)).render().asPng());
render('icon-192.png', 192);
render('icon-512.png', 512);
render('apple-touch-icon.png', 180, { round: 0 });
render('maskable-512.png', 512, { pad: 0.28, round: 0 });
console.log('icons written to', out);
