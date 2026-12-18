#!/usr/bin/env node
// Bakes Natural Earth 110m land (public domain, via world-atlas) into an evenly spaced dot grid for the globe.
// Run after changing the spacing: node scripts/land-dots.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { feature } from 'topojson-client';
import { geoContains } from 'd3-geo';

const require = createRequire(import.meta.url);
const topo = JSON.parse(readFileSync(require.resolve('world-atlas/land-110m.json'), 'utf8'));
const land = feature(topo, topo.objects.land);
const STEP = 2;
const dots = [];
for (let lat = -88; lat <= 88; lat += STEP) {
  const lonStep = STEP / Math.max(Math.cos((lat * Math.PI) / 180), 0.05);
  for (let lon = -180; lon < 180; lon += lonStep) {
    if (geoContains(land, [lon, lat])) dots.push([Math.round(lat * 100) / 100, Math.round(lon * 100) / 100]);
  }
}
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'land-dots.json');
writeFileSync(out, JSON.stringify(dots));
console.log(`${dots.length} land dots written to ${out}`);
