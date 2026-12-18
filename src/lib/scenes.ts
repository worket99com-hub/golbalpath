// Original night-time landmark scenes, one per country, drawn in a 1200×360 box in three depth layers.
// Shapes are simplified silhouettes; no flags, emblems or religious sites.

export type Scene = { accent: string; sky: [string, string]; far: string; landmark: string; near: string };

const FAR = '#134349';
const MID = '#051a1d';
const NEAR = '#031012';
const LIGHT = '#F4B740';

/** Small deterministic random generator so windows and skylines are the same on every build. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const poly = (pts: [number, number][], fill: string, extra = '') => `<polygon points="${pts.map(([x, y]) => `${r1(x)},${r1(y)}`).join(' ')}" fill="${fill}"${extra}/>`;
const rect = (x: number, y: number, w: number, h: number, fill: string, extra = '') => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="${fill}"${extra}/>`;
const circle = (cx: number, cy: number, r: number, fill: string, extra = '') => `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" fill="${fill}"${extra}/>`;

/** Lit windows scattered over a block. */
function windows(x: number, y: number, w: number, h: number, seed: number, density = 0.35) {
  const rand = rng(seed);
  let out = '';
  for (let wy = y + 8; wy < y + h - 6; wy += 11) {
    for (let wx = x + 5; wx < x + w - 5; wx += 9) if (rand() < density) out += rect(wx, wy, 3.2, 4.5, LIGHT, ' opacity=".75"');
  }
  return out;
}

/** A row of plain towers between x0 and x1 with lit windows. */
function skyline(x0: number, x1: number, base: number, minH: number, maxH: number, seed: number, fill: string, lit = true) {
  const rand = rng(seed);
  let out = '';
  for (let x = x0; x < x1; ) {
    const w = 26 + rand() * 46;
    const h = minH + rand() * (maxH - minH);
    out += rect(x, base - h, w, h, fill);
    if (lit) out += windows(x, base - h, w, h, seed + Math.round(x), 0.22);
    x += w + 2 + rand() * 8;
  }
  return out;
}

/** A soft ridge line closed to the bottom of the box. */
function ridge(points: [number, number][], fill: string, extra = '') {
  const [first, ...rest] = points;
  let d = `M0 360L0 ${first[1]}L${first[0]} ${first[1]}`;
  for (let i = 0; i < rest.length; i++) {
    const [x, y] = rest[i];
    const [px, py] = i === 0 ? first : rest[i - 1];
    d += `Q${r1((px + x) / 2)} ${r1(Math.min(py, y) - 6)} ${x} ${y}`;
  }
  d += `L1200 ${rest[rest.length - 1]?.[1] ?? first[1]}L1200 360Z`;
  return `<path d="${d}" fill="${fill}"${extra}/>`;
}

/** Water band with light streaks. */
function water(y: number, seed: number, tint = '#0B2B33') {
  const rand = rng(seed);
  let out = rect(0, y, 1200, 360 - y, tint);
  for (let i = 0; i < 26; i++) {
    const wy = y + 8 + rand() * (340 - y);
    out += rect(rand() * 1150, wy, 20 + rand() * 60, 1.6, i % 3 ? '#3DDC97' : LIGHT, ` opacity="${r1(0.12 + rand() * 0.25)}"`);
  }
  return out;
}

function pine(x: number, base: number, h: number, fill: string) {
  return poly([[x, base - h], [x - h * 0.28, base], [x + h * 0.28, base]], fill) + rect(x - 2, base, 4, 8, fill);
}

function palm(x: number, base: number, h: number, fill: string) {
  const top = base - h;
  const trunk = `<path d="M${x} ${base}Q${x + 8} ${base - h / 2} ${x + 3} ${top}" stroke="${fill}" stroke-width="5" fill="none"/>`;
  const leaves = [[-34, 10], [-22, -8], [0, -14], [22, -8], [34, 10]]
    .map(([dx, dy]) => `<path d="M${x + 3} ${top}Q${x + 3 + dx / 2} ${top + dy - 12} ${x + 3 + dx} ${top + dy + 10}" stroke="${fill}" stroke-width="4" fill="none"/>`)
    .join('');
  return trunk + leaves;
}

function cypress(x: number, base: number, h: number, fill: string) {
  return `<path d="M${x} ${base - h}C${x + 11} ${base - h * 0.6} ${x + 10} ${base - 8} ${x} ${base}C${x - 10} ${base - 8} ${x - 11} ${base - h * 0.6} ${x} ${base - h}Z" fill="${fill}"/>`;
}

function arches(x: number, y: number, count: number, w: number, h: number, fill: string, lit: number) {
  let out = '';
  for (let i = 0; i < count; i++) {
    const ax = x + i * w + w * 0.18;
    out += `<path d="M${r1(ax)} ${r1(y + h)}V${r1(y + h * 0.45)}Q${r1(ax + w * 0.32)} ${r1(y + h * 0.05)} ${r1(ax + w * 0.64)} ${r1(y + h * 0.45)}V${r1(y + h)}Z" fill="${fill}" opacity="${lit}"/>`;
  }
  return out;
}

const glow = (cx: number, cy: number, r: number, color: string) =>
  circle(cx, cy, r * 2.4, color, ' opacity=".10"') + circle(cx, cy, r * 1.5, color, ' opacity=".16"') + circle(cx, cy, r, color, ' opacity=".9"');

export const SCENES: Record<string, Scene> = {
  uk: {
    accent: '#9CC8FF',
    sky: ['#05161A', '#123A55'],
    far:
      glow(980, 70, 22, '#DCE9FF') +
      skyline(0, 1200, 300, 40, 110, 11, FAR) +
      `<circle cx="300" cy="215" r="78" fill="none" stroke="${FAR}" stroke-width="6"/>` +
      Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<line x1="300" y1="215" x2="${r1(300 + Math.cos(a) * 78)}" y2="${r1(215 + Math.sin(a) * 78)}" stroke="${FAR}" stroke-width="2"/>`; }).join('') +
      rect(296, 215, 8, 85, FAR),
    landmark:
      rect(520, 230, 460, 70, MID) +
      Array.from({ length: 18 }, (_, i) => poly([[530 + i * 25, 230], [536 + i * 25, 212], [542 + i * 25, 230]], MID)).join('') +
      windows(520, 236, 460, 60, 21, 0.3) +
      rect(700, 90, 54, 210, MID) +
      rect(694, 120, 66, 16, MID) +
      circle(727, 160, 19, LIGHT, ' opacity=".9"') + circle(727, 160, 19, 'none', ' stroke="#05161A" stroke-width="2"') +
      `<line x1="727" y1="160" x2="727" y2="148" stroke="#05161A" stroke-width="2.5"/><line x1="727" y1="160" x2="736" y2="163" stroke="#05161A" stroke-width="2.5"/>` +
      poly([[700, 90], [727, 30], [754, 90]], MID) + rect(725, 14, 4, 18, MID),
    near: water(300, 31) + rect(0, 292, 1200, 10, NEAR) + Array.from({ length: 20 }, (_, i) => circle(30 + i * 60, 288, 3, LIGHT, ' opacity=".8"')).join(''),
  },
  turkey: {
    accent: '#FFB38A',
    sky: ['#05161A', '#3A2433'],
    far: glow(220, 90, 26, '#FFD2B0') + ridge([[0, 250], [260, 215], [520, 240], [820, 205], [1200, 235]], FAR) + skyline(820, 1200, 270, 20, 60, 41, FAR),
    landmark:
      // Galata Tower: round stone tower with a conical cap
      rect(600, 120, 70, 170, MID) + rect(592, 112, 86, 14, MID) + poly([[592, 112], [635, 40], [678, 112]], MID) + rect(633, 26, 4, 16, MID) +
      arches(604, 130, 4, 16, 22, LIGHT, 0.55) + windows(600, 160, 70, 120, 43, 0.25) +
      // suspension bridge across the strait
      `<path d="M0 262Q300 300 470 238" stroke="${MID}" stroke-width="3" fill="none"/>` + rect(150, 205, 10, 75, MID) + rect(380, 195, 10, 85, MID) +
      `<path d="M0 230Q155 250 155 205Q270 300 385 195Q480 260 560 250" stroke="${MID}" stroke-width="2" fill="none"/>` +
      Array.from({ length: 22 }, (_, i) => circle(10 + i * 22, 262 + Math.sin(i / 3) * 4, 2.2, '#9CC8FF', ' opacity=".7"')).join(''),
    near: water(282, 51) + `<path d="M820 300h120l-14 16h-92z" fill="${NEAR}"/>` + rect(850, 286, 40, 14, NEAR) + windows(850, 280, 40, 18, 52, 0.6),
  },
  uae: {
    accent: '#F4B740',
    sky: ['#05161A', '#3B2A12'],
    far: glow(160, 110, 30, '#FFD98A') + ridge([[0, 280], [300, 262], [600, 285], [900, 258], [1200, 280]], FAR) + skyline(380, 1200, 300, 40, 150, 61, FAR),
    landmark: (() => {
      const steps: [number, number][] = [[690, 300], [690, 230], [702, 230], [702, 170], [714, 170], [714, 110], [724, 110], [724, 60], [731, 60], [733, 8], [735, 60], [742, 60], [742, 120], [752, 120], [752, 185], [764, 185], [764, 245], [778, 245], [778, 300]];
      return poly(steps, MID) + windows(694, 120, 80, 180, 63, 0.3) + rect(560, 220, 44, 80, MID) + windows(560, 220, 44, 80, 64) + rect(860, 200, 52, 100, MID) + windows(860, 200, 52, 100, 65);
    })(),
    near: ridge([[0, 318], [240, 300], [520, 322], [840, 298], [1200, 316]], NEAR) + palm(120, 330, 70, NEAR) + palm(1080, 332, 80, NEAR),
  },
  canada: {
    accent: '#8FE3C8',
    sky: ['#05161A', '#0F3B3A'],
    far: glow(1000, 80, 20, '#E6FFF6') + skyline(0, 1200, 285, 30, 120, 71, FAR),
    landmark:
      poly([[742, 290], [748, 120], [756, 120], [762, 290]], MID) +
      `<ellipse cx="752" cy="120" rx="28" ry="12" fill="${MID}"/>` + rect(732, 108, 40, 10, MID) + windows(728, 110, 48, 14, 73, 0.6) +
      poly([[748, 108], [752, 18], [756, 108]], MID) + rect(751, 60, 2, 50, MID) +
      `<ellipse cx="752" cy="70" rx="8" ry="5" fill="${MID}"/>` +
      `<path d="M520 300q20-80 55 0z" fill="${MID}"/>`,
    near: water(292, 81, '#0A2A30') + Array.from({ length: 16 }, (_, i) => pine(i * 80 + (i % 2) * 24 + 10, 352, 60 + (i % 3) * 20, NEAR)).join(''),
  },
  'saudi-arabia': {
    accent: '#F7C873',
    sky: ['#05161A', '#3A2A14'],
    far: glow(980, 100, 26, '#FFE0A0') + ridge([[0, 270], [200, 248], [470, 268], [760, 244], [1000, 262], [1200, 250]], FAR) + skyline(0, 360, 280, 20, 70, 91, FAR),
    landmark:
      // a tall tower with an arched opening near the top, and a pyramid tower with a sphere
      `<path d="M560 300V70Q600 10 640 70V300Z" fill="${MID}"/>` + `<path d="M578 95Q600 50 622 95Z" fill="#05161A"/>` + `<line x1="578" y1="95" x2="622" y2="95" stroke="${LIGHT}" stroke-width="3" opacity=".9"/>` + windows(562, 110, 76, 185, 93, 0.25) +
      poly([[780, 300], [822, 110], [864, 300]], MID) + circle(822, 150, 13, LIGHT, ' opacity=".85"') + poly([[818, 110], [822, 60], [826, 110]], MID),
    near: ridge([[0, 320], [260, 296], [560, 318], [900, 294], [1200, 312]], NEAR) + palm(200, 330, 90, NEAR) + palm(260, 334, 70, NEAR) + palm(1000, 330, 85, NEAR),
  },
  germany: {
    accent: '#C8D4FF',
    sky: ['#05161A', '#1C2A4A'],
    far:
      glow(1020, 80, 20, '#E8EEFF') + skyline(0, 1200, 290, 30, 90, 101, FAR) +
      rect(258, 120, 8, 170, FAR) + circle(262, 120, 20, FAR) + rect(260, 60, 4, 50, FAR) + circle(262, 120, 20, 'none', ' stroke="#3DDC97" stroke-opacity=".35" stroke-width="2"'),
    landmark:
      rect(520, 280, 380, 20, MID) + rect(530, 160, 360, 24, MID) + rect(540, 150, 340, 12, MID) +
      Array.from({ length: 6 }, (_, i) => rect(546 + i * 64, 184, 20, 96, MID)).join('') +
      Array.from({ length: 5 }, (_, i) => rect(566 + i * 64, 196, 44, 84, LIGHT, ' opacity=".18"')).join('') +
      // the four-horse chariot reduced to a block with wheels on top
      rect(684, 112, 52, 38, MID) + poly([[680, 112], [710, 92], [740, 112]], MID) + circle(694, 150, 6, MID) + circle(726, 150, 6, MID),
    near: rect(0, 300, 1200, 60, NEAR) + Array.from({ length: 22 }, (_, i) => circle(30 + i * 55, 304, 2.5, LIGHT, ' opacity=".8"')).join('') + Array.from({ length: 6 }, (_, i) => rect(80 + i * 200, 266, 4, 38, NEAR) + circle(82 + i * 200, 264, 6, LIGHT, ' opacity=".5"')).join(''),
  },
  italy: {
    accent: '#FFB38A',
    sky: ['#05161A', '#3A2230'],
    far: glow(200, 90, 26, '#FFD2B0') + ridge([[0, 245], [300, 225], [640, 250], [960, 222], [1200, 240]], FAR) + skyline(900, 1200, 270, 20, 60, 111, FAR),
    landmark:
      // an oval amphitheatre: four tiers of arches, the top tier partly broken
      `<path d="M470 300V150Q680 120 890 150V300Z" fill="${MID}"/>` +
      `<path d="M800 150Q850 145 890 150V215Q860 200 800 205Z" fill="#05161A" opacity=".55"/>` +
      arches(478, 248, 13, 31, 46, LIGHT, 0.32) + arches(478, 200, 13, 31, 40, LIGHT, 0.24) + arches(478, 160, 11, 31, 34, LIGHT, 0.16),
    near: rect(0, 300, 1200, 60, NEAR) + Array.from({ length: 9 }, (_, i) => cypress(70 + i * 135 + (i % 2) * 30, 312, 80 + (i % 3) * 30, NEAR)).join(''),
  },
  schengen: {
    accent: '#B8E0FF',
    sky: ['#05161A', '#14324A'],
    far:
      glow(1030, 70, 18, '#EAF4FF') +
      poly([[0, 260], [140, 140], [250, 230], [390, 90], [520, 220], [660, 120], [800, 240], [930, 110], [1060, 220], [1200, 150], [1200, 360], [0, 360]], FAR) +
      poly([[360, 115], [390, 90], [420, 118], [404, 112], [390, 122]], '#CFE7DF', ' opacity=".55"') + poly([[640, 140], [660, 120], [680, 142], [662, 134]], '#CFE7DF', ' opacity=".5"') + poly([[905, 135], [930, 110], [955, 138], [930, 128]], '#CFE7DF', ' opacity=".5"'),
    landmark: (() => {
      const rand = rng(121);
      let out = '';
      for (let x = 380; x < 1000; ) {
        const w = 44 + rand() * 30, h = 70 + rand() * 60;
        out += rect(x, 300 - h, w, h, MID) + poly([[x - 4, 300 - h], [x + w / 2, 300 - h - w * 0.75], [x + w + 4, 300 - h]], MID) + windows(x, 300 - h, w, h, Math.round(x), 0.35);
        x += w + 3;
      }
      return out + rect(660, 80, 30, 150, MID) + poly([[656, 80], [675, 20], [694, 80]], MID) + circle(675, 110, 8, LIGHT, ' opacity=".85"');
    })(),
    near: rect(0, 300, 1200, 60, NEAR) + Array.from({ length: 14 }, (_, i) => rect(40 + i * 85, 262, 3, 40, NEAR) + circle(41 + i * 85, 260, 5, LIGHT, ' opacity=".6"')).join(''),
  },
  usa: {
    accent: '#9CC8FF',
    sky: ['#05161A', '#14304E'],
    far: glow(1120, 64, 18, '#DCE9FF') + skyline(420, 1200, 290, 60, 200, 131, FAR) + rect(980, 60, 30, 230, FAR) + poly([[980, 60], [995, 20], [1010, 60]], FAR),
    landmark:
      // pedestal, robed figure, raised arm with torch, rayed crown
      poly([[180, 300], [196, 220], [264, 220], [280, 300]], MID) + rect(204, 200, 52, 22, MID) +
      poly([[208, 200], [214, 120], [222, 92], [238, 92], [246, 120], [252, 200]], MID) +
      circle(230, 84, 10, MID) +
      Array.from({ length: 7 }, (_, i) => { const a = (-150 + i * 20) * (Math.PI / 180); return `<line x1="230" y1="80" x2="${r1(230 + Math.cos(a) * 20)}" y2="${r1(80 + Math.sin(a) * 20)}" stroke="${MID}" stroke-width="3"/>`; }).join('') +
      poly([[238, 104], [252, 50], [260, 52], [248, 108]], MID) + rect(250, 38, 12, 14, MID) + circle(256, 30, 8, LIGHT) + circle(256, 30, 16, LIGHT, ' opacity=".2"') +
      poly([[212, 130], [196, 150], [204, 156], [218, 140]], MID),
    near: water(292, 141, '#0A2733') + `<path d="M600 312h150l-16 14h-118z" fill="${NEAR}"/>` + rect(630, 298, 70, 14, NEAR) + windows(630, 292, 70, 20, 142, 0.6),
  },
  australia: {
    accent: '#8FD9F0',
    sky: ['#05161A', '#103647'],
    far: glow(1040, 80, 20, '#E2F7FF') + skyline(0, 460, 290, 40, 140, 151, FAR) + skyline(900, 1200, 290, 30, 100, 152, FAR),
    landmark:
      // steel arch bridge with stone pylons
      `<path d="M440 270Q700 90 960 270" stroke="${MID}" stroke-width="16" fill="none"/>` +
      `<path d="M440 270Q700 130 960 270" stroke="${MID}" stroke-width="5" fill="none"/>` +
      Array.from({ length: 13 }, (_, i) => { const x = 470 + i * 37.5; const t = (x - 440) / 520; const y = 270 - 4 * t * (1 - t) * 165; return `<line x1="${r1(x)}" y1="${r1(y)}" x2="${r1(x)}" y2="262" stroke="${MID}" stroke-width="3"/>`; }).join('') +
      rect(400, 262, 600, 10, MID) + rect(410, 200, 46, 100, MID) + rect(944, 200, 46, 100, MID) +
      Array.from({ length: 24 }, (_, i) => circle(410 + i * 25, 258, 2.2, LIGHT, ' opacity=".85"')).join(''),
    near: water(296, 161, '#0A2A33') + `<path d="M180 318h90l-10 10h-70z" fill="${NEAR}"/>` + `<path d="M226 318V286l22 30z" fill="${NEAR}"/>`,
  },
  qatar: {
    accent: '#F4B740',
    sky: ['#05161A', '#3A2A18'],
    far:
      glow(180, 100, 26, '#FFDFA0') + skyline(520, 1200, 280, 40, 150, 171, FAR) +
      `<path d="M900 280V90Q930 40 960 90V280Z" fill="${FAR}"/>` + `<ellipse cx="1060" cy="150" rx="26" ry="70" fill="${FAR}"/>` + rect(1056, 200, 8, 80, FAR),
    landmark:
      // a wooden dhow with a curved hull and a large sail
      `<path d="M360 290Q480 312 620 286L650 270L340 270Z" fill="${MID}"/>` +
      `<path d="M470 270V120" stroke="${MID}" stroke-width="5"/>` +
      `<path d="M470 126Q560 170 600 262L470 262Z" fill="${MID}"/>` + `<path d="M466 150Q420 200 404 262L466 262Z" fill="${MID}"/>` +
      `<line x1="420" y1="110" x2="610" y2="250" stroke="${MID}" stroke-width="3"/>` + circle(640, 268, 4, LIGHT),
    near: water(290, 181, '#0A2A30'),
  },
};
