// world.js — the flooded valley of Brinewick: terrain shapes, landmarks, paths.
// One job: describe WHERE everything is. Rendering and rules live elsewhere.
'use strict';

// Deterministic seeded random so the valley is the same on every visit.
function mulberry(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry(20261224);

const WORLD = { w: 2600, h: 1700 };

// Water bodies as ellipses: the great lake, the south bay the village stands
// over, and the river mouth. `deep` water needs the rowboat.
const WATERS = [
  { x: 1680, y: 1010, rx: 640, ry: 370, name: 'the Mirror Lake' },
  { x: 430, y: 1400, rx: 560, ry: 300, name: 'Brinewick Bay' },
  { x: 1010, y: 1260, rx: 330, ry: 150, name: 'the Eelwater' },
];

function waterAt(x, y) {
  // Returns 0 dry, 1 shallow shore, 2 deep water.
  let level = 0;
  for (const w of WATERS) {
    const d = ((x - w.x) / w.rx) ** 2 + ((y - w.y) / w.ry) ** 2;
    if (d < 0.72) return 2;
    if (d < 1.0) level = Math.max(level, 1);
  }
  return level;
}

// The causeway: a stone road on stilts crossing the lake to the lighthouse.
// The tide floods its low middle stretch first.
const CAUSEWAY = [
  [560, 1160], [900, 1040], [1240, 905], [1560, 745], [1880, 540], [2085, 385],
];
// The ridge track: the dry, slow way round, via the mill and the farm.
const RIDGE_TRACK = [
  [500, 1100], [620, 820], [720, 470], [1050, 540], [1380, 330], [1780, 330], [2085, 385],
];
// Village boardwalk and the farm lane.
const LANES = [
  [[330, 1180], [470, 1120], [620, 1140]],
  [[1050, 540], [1180, 760], [1240, 905]],
  [[720, 470], [900, 640], [1050, 540]],
];

function distToPolyline(x, y, line) {
  let best = 1e9;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = line[i], [bx, by] = line[i + 1];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    const px = ax + dx * t, py = ay + dy * t;
    best = Math.min(best, Math.hypot(x - px, y - py));
  }
  return best;
}
function onCauseway(x, y) { return distToPolyline(x, y, CAUSEWAY) < 34; }
function onTrack(x, y) {
  return distToPolyline(x, y, RIDGE_TRACK) < 30 ||
    LANES.some((l) => distToPolyline(x, y, l) < 26);
}

// Named places. Every quest goes to one of these; the map labels them all.
const PLACES = [
  { id: 'post', name: 'Brinewick Post House', short: 'Post House', x: 470, y: 1120, kind: 'post', keeper: 'Postmistress Wren' },
  { id: 'light', name: 'Gullspire Light', short: 'Lighthouse', x: 2140, y: 320, kind: 'lighthouse', keeper: 'Keeper Odile' },
  { id: 'mill', name: 'Ternwind Mill', short: 'Windmill', x: 720, y: 430, kind: 'windmill', keeper: 'Miller Bram' },
  { id: 'chapel', name: 'the Sunken Chapel', short: 'Sunken Chapel', x: 1640, y: 990, kind: 'chapel', keeper: 'Sister Pell' },
  { id: 'farm', name: 'Saltmeadow Farm', short: 'the Farm', x: 1050, y: 540, kind: 'farm', keeper: 'Farmer June' },
  { id: 'beacon', name: 'Beacon Hill', short: 'Beacon Hill', x: 1400, y: 310, kind: 'beacon', keeper: 'Watchman Teo' },
  { id: 'dock', name: 'Eelwater Dock', short: 'the Dock', x: 880, y: 1170, kind: 'dock', keeper: 'Ferryman Moss' },
];
const placeById = (id) => PLACES.find((p) => p.id === id);

// Stilt houses of Brinewick, clustered round the post house over the bay.
const HOUSES = [];
{
  const spots = [
    [300, 1210, '#c96f4a'], [390, 1300, '#4a7d8c'], [580, 1265, '#d9a441'],
    [660, 1150, '#8c5a7d'], [270, 1085, '#5d8c4a'], [640, 1345, '#b5524a'],
    [415, 1055, '#4a6d9c'], [745, 1260, '#c98a4a'],
  ];
  for (const [x, y, roof] of spots) HOUSES.push({ x, y, roof, w: 74 + rng() * 22, h: 52 + rng() * 14 });
}

// Pine ridges, meadow trees, reeds. Scattered once, seeded, kept off roads/water.
const TREES = [];
for (let i = 0; i < 900 && TREES.length < 340; i++) {
  const x = 60 + rng() * (WORLD.w - 120), y = 60 + rng() * (WORLD.h - 120);
  const ridge = y < 520 || x < 380; // dense pines on the north and west ridges
  if (!ridge && rng() < 0.72) continue;
  if (waterAt(x, y) > 0 || onCauseway(x, y) || onTrack(x, y)) continue;
  if (PLACES.some((p) => Math.hypot(p.x - x, p.y - y) < 95)) continue;
  TREES.push({ x, y, s: 0.75 + rng() * 0.9, pine: ridge || rng() < 0.5, hue: rng() });
}
const REEDS = [];
for (let i = 0; i < 500 && REEDS.length < 170; i++) {
  const w = WATERS[Math.floor(rng() * WATERS.length)];
  const a = rng() * Math.PI * 2, r = 0.92 + rng() * 0.16;
  const x = w.x + Math.cos(a) * w.rx * r, y = w.y + Math.sin(a) * w.ry * r;
  if (onCauseway(x, y)) continue;
  REEDS.push({ x, y, s: 0.7 + rng() * 0.7, ph: rng() * 6.28 });
}
const ROCKS = [];
for (let i = 0; i < 260 && ROCKS.length < 80; i++) {
  const x = 50 + rng() * (WORLD.w - 100), y = 50 + rng() * (WORLD.h - 100);
  if (onCauseway(x, y) || onTrack(x, y) || waterAt(x, y) === 2) continue;
  ROCKS.push({ x, y, s: 0.5 + rng() * 1.3, rot: rng() * 6.28 });
}
// Meadow flower drifts and grass tufts for texture at screenshot scale.
const FLOWERS = [];
for (let i = 0; i < 700; i++) {
  const x = 60 + rng() * (WORLD.w - 120), y = 60 + rng() * (WORLD.h - 120);
  if (waterAt(x, y) > 0) continue;
  FLOWERS.push({ x, y, c: ['#f2d06b', '#e88ca0', '#f5f0e0', '#b48ce0'][Math.floor(rng() * 4)] });
}
// Tide-bells: eight brass bells the valley hid; ring them all for a stamp.
const BELLS = [
  [2140, 470], [720, 600], [1640, 830], [1400, 460],
  [300, 700], [2280, 900], [1050, 700], [560, 1400],
].map(([x, y], i) => ({ x, y, id: i, rung: false }));

// Villagers who wander the boardwalk and lanes, so the valley feels lived in.
const VILLAGERS = [
  { name: 'Wren', x: 500, y: 1160, coat: '#b5524a', home: [470, 1120], ph: 0.0 },
  { name: 'Moss', x: 860, y: 1190, coat: '#4a7d8c', home: [880, 1170], ph: 1.7 },
  { name: 'June', x: 1080, y: 590, coat: '#d9a441', home: [1050, 540], ph: 3.1 },
  { name: 'Bram', x: 760, y: 500, coat: '#5d8c4a', home: [720, 430], ph: 4.4 },
  { name: 'Pell', x: 1590, y: 1060, coat: '#8c5a7d', home: [1640, 990], ph: 2.2 },
];
