// Real country outline maps (public/maps/<slug>.svg) and globe border lines (public/globe/borders.json),
// from Natural Earth via world-atlas. Run after changing countries: node scripts/make-maps.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { geoAlbersUsa, geoAzimuthalEqualArea, geoCentroid, geoPath } from 'd3-geo';
import { feature, mesh, merge } from 'topojson-client';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const atlas = (n) => JSON.parse(readFileSync(join(root, 'node_modules', 'world-atlas', `countries-${n}.json`), 'utf8'));
const t50 = atlas('50m');
const t110 = atlas('110m');

// ISO 3166-1 numeric ids, as world-atlas uses them.
const SCHENGEN = ['040', '056', '100', '191', '203', '208', '233', '246', '250', '276', '300', '348', '352', '380', '428', '438',
  '440', '442', '470', '528', '578', '616', '620', '642', '703', '705', '724', '752', '756'];
export const IDS = {
  australia: ['036'], canada: ['124'], germany: ['276'], italy: ['380'], qatar: ['634'], 'saudi-arabia': ['682'],
  schengen: SCHENGEN, turkey: ['792'], uae: ['784'], uk: ['826'], usa: ['840'],
};
// Schengen is shown in Europe only (no overseas territories, Svalbard or Atlantic islands).
const EUROPE = { lon: [-25, 45], lat: [34, 71.5] };

const W = 400, H = 300, PAD = 14;

/** Keeps only polygons whose first point falls inside a lon/lat box. */
function clipPolygons(geom, box) {
  const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
  const keep = polys.filter((p) => {
    const [lon, lat] = p[0][0];
    return lon >= box.lon[0] && lon <= box.lon[1] && lat >= box.lat[0] && lat <= box.lat[1];
  });
  return { type: 'MultiPolygon', coordinates: keep };
}

/** Path data with points closer than `minGap` px dropped and tiny rings removed: small files, same shape. */
function compactPath(projection, geo, minGap = 0.9, minArea = 1.5) {
  const rings = [];
  let ring = null;
  const ctx = {
    moveTo(x, y) { ring = [[x, y]]; rings.push(ring); },
    lineTo(x, y) { const [px, py] = ring[ring.length - 1]; if (Math.hypot(x - px, y - py) >= minGap) ring.push([x, y]); },
    closePath() { ring.closed = true; },
    arc() {}, rect() {},
  };
  geoPath(projection, ctx)(geo);
  const area = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [nx, ny] = r[(i + 1) % r.length]; return s + x * ny - nx * y; }, 0) / 2);
  const f = (n) => (Math.round(n * 10) / 10).toString();
  return rings
    .filter((r) => (r.closed ? r.length > 2 && area(r) >= minArea : r.length > 1))
    .map((r) => `M${r.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}${r.closed ? 'Z' : ''}`)
    .join('');
}

function countryMap(slug) {
  const ids = new Set(IDS[slug]);
  const geoms = t50.objects.countries.geometries.filter((g) => ids.has(g.id));
  let shape = merge(t50, geoms);
  if (slug === 'schengen') shape = clipPolygons(shape, EUROPE);
  const projection = slug === 'usa'
    ? geoAlbersUsa()
    : geoAzimuthalEqualArea().rotate(geoCentroid(shape).map((v) => -v));
  projection.fitExtent([[PAD, PAD], [W - PAD, H - PAD]], shape);
  if (slug !== 'usa') projection.clipExtent([[0, 0], [W, H]]);
  // Neighbours, faintly, for context (not for the USA's inset projection).
  const context = mesh(t110, t110.objects.countries, (a, b) => a === b ? !ids.has(a.id) : !(ids.has(a.id) || ids.has(b.id)));
  // Coarsen step by step until the file is small; big, island-rich countries need a few steps.
  for (const k of [1, 1.4, 2, 2.8, 4]) {
    const land = compactPath(projection, shape, 0.9 * k, 1.5 * k * k);
    const others = slug === 'usa' ? '' : compactPath(projection, context, 1.4 * k, 3 * k);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">` +
      (others ? `<path d="${others}" fill="none" stroke="#9DBDB4" stroke-opacity=".28" stroke-width="1"/>` : '') +
      `<path d="${land}" fill="#3DDC97" fill-opacity=".16" stroke="#6EE7B7" stroke-width="1.6" stroke-linejoin="round"/></svg>\n`;
    if (svg.length < 12_000 || k === 4) return svg;
  }
}

const q = (n) => Math.round(n * 100) / 100;
const lines = (m) => m.coordinates.map((line) => line.map(([lon, lat]) => [q(lon), q(lat)]));

mkdirSync(join(root, 'public', 'maps'), { recursive: true });
const covered = {};
for (const slug of Object.keys(IDS)) {
  const svg = countryMap(slug);
  writeFileSync(join(root, 'public', 'maps', `${slug}.svg`), svg);
  const ids = new Set(IDS[slug]);
  const isIn = (g) => ids.has(g.id);
  let outline = mesh(t110, t110.objects.countries, (a, b) => isIn(a) !== isIn(b) || (a === b && isIn(a)));
  if (slug === 'schengen') {
    outline = { type: 'MultiLineString', coordinates: outline.coordinates.filter((l) => {
      const [[lon, lat]] = l; return lon >= EUROPE.lon[0] && lon <= EUROPE.lon[1] && lat >= EUROPE.lat[0] && lat <= EUROPE.lat[1];
    }) };
  }
  covered[slug] = lines(outline);
  console.log(`${slug}: map ${svg.length} bytes, outline ${covered[slug].length} lines`);
}
const borders = lines(mesh(t110, t110.objects.countries, (a, b) => a !== b));
writeFileSync(join(root, 'public', 'globe', 'borders.json'), JSON.stringify({ borders, covered }));
console.log(`borders: ${borders.length} lines`);

