// render.js — drawing the valley: oblique canvas, golden light, readable shapes.
// One job: every pixel. Game rules never live here.
'use strict';

const cam = { x: 520, y: 1145, zoom: 0.8 };
let dayT = 0.42; // 0 dawn, 0.35 noon, 0.62 golden hour, 0.85 dusk
let animT = 0;

const PATCHES = [];
{
  const r = mulberry(777);
  for (let i = 0; i < 240; i++) PATCHES.push({
    x: r() * WORLD.w, y: r() * WORLD.h, rx: 60 + r() * 190, ry: 26 + r() * 70,
    c: ['rgba(255,240,180,0.10)', 'rgba(40,90,50,0.12)', 'rgba(120,170,80,0.14)', 'rgba(230,200,130,0.10)'][i % 4],
  });
}
const GULLS = Array.from({ length: 9 }, (_, i) => ({
  cx: 900 + (i * 173) % 1500, cy: 500 + (i * 211) % 800, r: 90 + (i * 37) % 130,
  sp: 0.12 + (i % 4) * 0.03, ph: i * 1.37,
}));

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1), b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}
// Light of the hour: meadow, water and sky-glow all shift together.
function palette() {
  const stops = [
    { t: 0.0, grass: '#7fae62', grass2: '#5d8f52', water: '#3f7d96', water2: '#6fb3c4', tint: 'rgba(255,170,110,0.16)', dark: 0.12 },
    { t: 0.35, grass: '#8fbf67', grass2: '#63995a', water: '#2e7fa8', water2: '#5fb8d4', tint: 'rgba(255,255,220,0.05)', dark: 0 },
    { t: 0.62, grass: '#a8b95e', grass2: '#71894e', water: '#3a7d9e', water2: '#e8a86b', tint: 'rgba(255,150,70,0.20)', dark: 0.08 },
    { t: 0.85, grass: '#4e7258', grass2: '#37543f', water: '#274b66', water2: '#4a7d96', tint: 'rgba(40,50,110,0.28)', dark: 0.34 },
    { t: 1.0, grass: '#7fae62', grass2: '#5d8f52', water: '#3f7d96', water2: '#6fb3c4', tint: 'rgba(255,170,110,0.16)', dark: 0.12 },
  ];
  let a = stops[0], b = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) if (dayT >= stops[i].t && dayT <= stops[i + 1].t) { a = stops[i]; b = stops[i + 1]; break; }
  const t = (dayT - a.t) / Math.max(0.001, b.t - a.t);
  return {
    grass: mixColor(a.grass, b.grass, t), grass2: mixColor(a.grass2, b.grass2, t),
    water: mixColor(a.water, b.water, t), water2: mixColor(a.water2, b.water2, t),
    tint: b.tint, dark: lerp(a.dark, b.dark, t),
  };
}

function drawWorld(ctx, W, H) {
  const pal = palette();
  ctx.fillStyle = '#274b5c'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.scale(cam.zoom, cam.zoom); ctx.translate(-cam.x, -cam.y);
  const vx = cam.x - W / cam.zoom / 2 - 80, vy = cam.y - H / cam.zoom / 2 - 80;
  const vw = W / cam.zoom + 160, vh = H / cam.zoom + 160;
  const vis = (x, y, m = 90) => x > vx - m && x < vx + vw + m && y > vy - m && y < vy + vh + m;

  // Meadow base with a soft north-ridge shading.
  const g = ctx.createLinearGradient(0, 0, 0, WORLD.h);
  g.addColorStop(0, pal.grass2); g.addColorStop(0.45, pal.grass); g.addColorStop(1, pal.grass2);
  ctx.fillStyle = g; ctx.fillRect(-200, -200, WORLD.w + 400, WORLD.h + 400);
  for (const p of PATCHES) {
    if (!vis(p.x, p.y, 260)) continue;
    ctx.fillStyle = p.c; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0.3, 0, 6.29); ctx.fill();
  }
  // Saltmeadow fields: striped crop rows east of the farm.
  ctx.save(); ctx.translate(1220, 470); ctx.rotate(-0.12);
  const crops = ['#d9b45c', '#9fbf5e', '#c98a4a', '#7fae62'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = crops[i]; ctx.fillRect(i * 92, -70, 84, 150);
    ctx.strokeStyle = 'rgba(90,60,30,0.35)'; ctx.lineWidth = 2;
    for (let r2 = -60; r2 < 75; r2 += 14) { ctx.beginPath(); ctx.moveTo(i * 92 + 4, r2); ctx.lineTo(i * 92 + 80, r2); ctx.stroke(); }
  }
  ctx.restore();

  // Sand shores, then water with a sunlit heart and moving sparkle.
  for (const w of WATERS) {
    ctx.fillStyle = '#e6cf9a';
    ctx.beginPath(); ctx.ellipse(w.x, w.y + 8, w.rx + 34, w.ry + 26, 0, 0, 6.29); ctx.fill();
  }
  for (const w of WATERS) {
    const wg = ctx.createRadialGradient(w.x - w.rx * 0.3, w.y - w.ry * 0.4, 60, w.x, w.y, w.rx);
    wg.addColorStop(0, pal.water2); wg.addColorStop(0.55, pal.water); wg.addColorStop(1, pal.water);
    ctx.fillStyle = wg;
    ctx.beginPath(); ctx.ellipse(w.x, w.y, w.rx, w.ry, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(w.x, w.y, w.rx - 6, w.ry - 5, 0, 0, 6.29); ctx.stroke();
    // Sparkle flecks drift with time; cheap, alive.
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    const r = mulberry(42);
    for (let i = 0; i < 90; i++) {
      const a = r() * 6.28, rr = Math.sqrt(r()) * 0.92;
      const x = w.x + Math.cos(a) * w.rx * rr + Math.sin(animT * 0.7 + i) * 7;
      const y = w.y + Math.sin(a) * w.ry * rr;
      if (!vis(x, y)) continue;
      ctx.globalAlpha = 0.18 + 0.3 * Math.abs(Math.sin(animT * 1.3 + i * 1.7));
      ctx.fillRect(x, y, 16 + (i % 4) * 6, 2.4);
    }
    ctx.globalAlpha = 1;
  }
  // Rising tide visibly eats the shore.
  if (round.tide > 0.45) {
    ctx.fillStyle = `rgba(70,150,190,${(round.tide - 0.45) * 0.5})`;
    for (const w of WATERS) {
      ctx.beginPath();
      ctx.ellipse(w.x, w.y, w.rx + (round.tide - 0.45) * 90, w.ry + (round.tide - 0.45) * 60, 0, 0, 6.29);
      ctx.fill();
    }
  }

  // Tracks and lanes: warm dirt with a dashed centre line.
  const strokePath = (line, width, colour) => {
    ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); line.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  };
  strokePath(RIDGE_TRACK, 40, 'rgba(190,160,105,0.85)');
  strokePath(RIDGE_TRACK, 30, '#d9bd8a');
  for (const l of LANES) { strokePath(l, 32, 'rgba(190,160,105,0.8)'); strokePath(l, 23, '#dfc493'); }
  ctx.setLineDash([4, 16]); strokePath(RIDGE_TRACK, 4, 'rgba(120,90,50,0.6)'); ctx.setLineDash([]);

  drawCauseway(ctx);
  drawRouteLine(ctx);

  for (const f of FLOWERS) {
    if (!vis(f.x, f.y, 10)) continue;
    ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, 3.2, 0, 6.29); ctx.fill();
  }
  for (const r of REEDS) if (vis(r.x, r.y)) drawReeds(ctx, r);
  for (const r of ROCKS) if (vis(r.x, r.y)) drawRock(ctx, r);

  // Everything with height, painter-sorted by feet position.
  const actors = [];
  for (const t of TREES) if (vis(t.x, t.y, 130)) actors.push({ y: t.y, draw: () => drawTree(ctx, t) });
  for (const h of HOUSES) actors.push({ y: h.y + 30, draw: () => drawHouse(ctx, h) });
  for (const p of PLACES) actors.push({ y: p.y + 34, draw: () => drawLandmark(ctx, p) });
  for (const v of VILLAGERS) actors.push({ y: v.y, draw: () => drawVillager(ctx, v) });
  for (const b of BELLS) actors.push({ y: b.y, draw: () => drawBell(ctx, b) });
  if (courier.mode !== 'boat') actors.push({ y: boat.y, draw: () => drawBoat(ctx, boat.x, boat.y, boat.angle, false) });
  if (courier.mode !== 'cart') actors.push({ y: cart.y, draw: () => drawCart(ctx, cart.x, cart.y, cart.angle, false) });
  actors.push({ y: courier.y + 4, draw: () => drawCourier(ctx) });
  actors.sort((a, b) => a.y - b.y).forEach((a) => a.draw());

  drawTargetPin(ctx);
  drawGulls(ctx);
  ctx.restore();

  // Light of the hour over everything, plus a gentle vignette.
  ctx.fillStyle = pal.tint; ctx.fillRect(0, 0, W, H);
  if (pal.dark > 0.02) { ctx.fillStyle = `rgba(16,24,54,${pal.dark * 0.55})`; ctx.fillRect(0, 0, W, H); }
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,20,28,0.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

function drawCauseway(ctx) {
  // Stone slabs on timber piles, lantern posts along the crossing.
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(60,45,30,0.55)'; ctx.lineWidth = 52;
  ctx.beginPath(); CAUSEWAY.forEach(([x, y], i) => i ? ctx.lineTo(x, y + 14) : ctx.moveTo(x, y + 14)); ctx.stroke();
  ctx.strokeStyle = '#a89a82'; ctx.lineWidth = 46;
  ctx.beginPath(); CAUSEWAY.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  ctx.strokeStyle = '#c4b696'; ctx.lineWidth = 36;
  ctx.beginPath(); CAUSEWAY.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  // Slab joints and edge stones.
  const r = mulberry(9);
  for (let i = 0; i < CAUSEWAY.length - 1; i++) {
    const [ax, ay] = CAUSEWAY[i], [bx, by] = CAUSEWAY[i + 1];
    const n = Math.floor(Math.hypot(bx - ax, by - ay) / 46);
    for (let k = 0; k <= n; k++) {
      const t = k / n, x = lerp(ax, bx, t), y = lerp(ay, by, t);
      ctx.strokeStyle = 'rgba(90,78,58,0.5)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(x - 16, y + 12); ctx.lineTo(x + 16, y - 12); ctx.stroke();
      if (k % 3 === 0) { // lantern post
        ctx.strokeStyle = '#5a4230'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(x + 24, y + 16); ctx.lineTo(x + 24, y - 34); ctx.stroke();
        const glow = dayT > 0.55 ? 0.85 : 0.35;
        ctx.fillStyle = `rgba(255,190,90,${glow})`;
        ctx.beginPath(); ctx.arc(x + 24, y - 40, 7, 0, 6.29); ctx.fill();
        if (dayT > 0.55) {
          const lg = ctx.createRadialGradient(x + 24, y - 40, 2, x + 24, y - 40, 54);
          lg.addColorStop(0, 'rgba(255,190,90,0.4)'); lg.addColorStop(1, 'rgba(255,190,90,0)');
          ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(x + 24, y - 40, 54, 0, 6.29); ctx.fill();
        }
      }
      void r;
    }
  }
  // The drowned middle: blue water washing over the slabs at high tide.
  if (round.tide > 0.5) {
    ctx.strokeStyle = `rgba(80,160,205,${Math.min(0.82, (round.tide - 0.5) * 1.7)})`;
    ctx.lineWidth = 48;
    ctx.beginPath();
    CAUSEWAY.slice(1, 4).forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 3; ctx.setLineDash([14, 22]);
    ctx.lineDashOffset = -animT * 30;
    ctx.beginPath();
    CAUSEWAY.slice(1, 4).forEach(([x, y], i) => i ? ctx.lineTo(x, y - 18) : ctx.moveTo(x, y - 18));
    ctx.stroke(); ctx.setLineDash([]);
  }
}

function drawRouteLine(ctx) {
  if (!round.started || round.finished) return;
  const t = currentTarget();
  ctx.strokeStyle = 'rgba(255,248,225,0.95)'; ctx.lineWidth = 5;
  ctx.setLineDash([2, 17]); ctx.lineCap = 'round';
  ctx.lineDashOffset = -animT * 42;
  ctx.beginPath();
  ctx.moveTo(courier.x, courier.y - 6);
  ctx.quadraticCurveTo((courier.x + t.x) / 2, Math.min(courier.y, t.y) - 130, t.x, t.y - 46);
  ctx.stroke();
  ctx.setLineDash([]);
}

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(20,40,35,0.28)';
  ctx.beginPath(); ctx.ellipse(x + rx * 0.35, y, rx, ry, 0, 0, 6.29); ctx.fill();
}
function drawTree(ctx, t) {
  shadow(ctx, t.x, t.y + 4, 30 * t.s, 10 * t.s);
  ctx.fillStyle = '#5a4230'; ctx.fillRect(t.x - 4 * t.s, t.y - 22 * t.s, 8 * t.s, 26 * t.s);
  if (t.pine) {
    const greens = ['#2e5d43', '#38704e', '#2a5340'];
    for (let i = 0; i < 3; i++) {
      const w = (44 - i * 10) * t.s, top = t.y - (52 + i * 30) * t.s, base = t.y - (8 + i * 26) * t.s;
      ctx.fillStyle = greens[i];
      ctx.beginPath(); ctx.moveTo(t.x - w / 2, base); ctx.lineTo(t.x, top); ctx.lineTo(t.x + w / 2, base); ctx.closePath(); ctx.fill();
    }
  } else {
    const cols = ['#5d9c4e', '#74b45c', '#4e8c46'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = cols[i];
      ctx.beginPath();
      ctx.arc(t.x + (i - 1) * 17 * t.s, t.y - (44 + (i === 1 ? 14 : 0)) * t.s, (25 - (i === 1 ? 0 : 5)) * t.s, 0, 6.29);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,240,180,0.35)';
    ctx.beginPath(); ctx.arc(t.x - 10 * t.s, t.y - 62 * t.s, 11 * t.s, 0, 6.29); ctx.fill();
  }
}
function drawReeds(ctx, r) {
  ctx.strokeStyle = '#4e7d4a'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    const sway = Math.sin(animT * 1.6 + r.ph + i) * 4;
    ctx.beginPath(); ctx.moveTo(r.x + i * 5, r.y);
    ctx.quadraticCurveTo(r.x + i * 5 + sway, r.y - 20 * r.s, r.x + i * 6 + sway * 1.6, r.y - 36 * r.s);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a6a42'; ctx.beginPath(); ctx.ellipse(r.x, r.y - 34 * r.s, 3.4, 8 * r.s, 0.2, 0, 6.29); ctx.fill();
}
function drawRock(ctx, r) {
  shadow(ctx, r.x, r.y + 3, 20 * r.s, 7 * r.s);
  ctx.fillStyle = '#8d97a0';
  ctx.beginPath();
  ctx.moveTo(r.x - 20 * r.s, r.y); ctx.lineTo(r.x - 8 * r.s, r.y - 18 * r.s);
  ctx.lineTo(r.x + 9 * r.s, r.y - 22 * r.s); ctx.lineTo(r.x + 20 * r.s, r.y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath(); ctx.moveTo(r.x - 8 * r.s, r.y - 18 * r.s); ctx.lineTo(r.x + 9 * r.s, r.y - 22 * r.s); ctx.lineTo(r.x + 4 * r.s, r.y - 8 * r.s); ctx.closePath(); ctx.fill();
}

// A house in oblique: stilts, front wall, side wall, pitched roof, lit window.
function drawHouse(ctx, h) {
  const { x, y, w, h: hh } = h;
  shadow(ctx, x, y + hh * 0.62, w * 0.62, 13);
  ctx.strokeStyle = '#5a4230'; ctx.lineWidth = 6;
  for (const dx of [-w / 2 + 8, 0, w / 2 - 8]) {
    ctx.beginPath(); ctx.moveTo(x + dx, y + hh * 0.3); ctx.lineTo(x + dx, y + hh * 0.85); ctx.stroke();
  }
  ctx.fillStyle = '#8a6a4e'; ctx.fillRect(x - w / 2 - 8, y + hh * 0.28, w + 16, 9); // deck
  ctx.fillStyle = '#f0e2c8'; ctx.fillRect(x - w / 2, y - hh * 0.55, w, hh * 0.85); // front
  ctx.fillStyle = '#d9c6a4';
  ctx.beginPath(); // side wall
  ctx.moveTo(x + w / 2, y - hh * 0.55); ctx.lineTo(x + w / 2 + 20, y - hh * 0.78);
  ctx.lineTo(x + w / 2 + 20, y + hh * 0.08); ctx.lineTo(x + w / 2, y + hh * 0.3);
  ctx.closePath(); ctx.fill();
  // Solid pitched roof: front slope, then the shaded side slope.
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 12, y - hh * 0.5); ctx.lineTo(x, y - hh * 1.32);
  ctx.lineTo(x + w / 2 + 12, y - hh * 0.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.moveTo(x, y - hh * 1.32); ctx.lineTo(x + 22, y - hh * 1.52);
  ctx.lineTo(x + w / 2 + 34, y - hh * 0.72); ctx.lineTo(x + w / 2 + 12, y - hh * 0.5);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(x - w / 2 - 12, y - hh * 0.5); ctx.lineTo(x, y - hh * 1.32); ctx.stroke();
  // Door and glowing windows.
  ctx.fillStyle = '#6a4a30'; ctx.fillRect(x - 9, y - hh * 0.12, 18, hh * 0.42);
  const lit = dayT > 0.52;
  ctx.fillStyle = lit ? '#ffca6b' : '#9fc4d4';
  ctx.fillRect(x - w / 2 + 10, y - hh * 0.34, 15, 15);
  ctx.fillRect(x + w / 2 - 25, y - hh * 0.34, 15, 15);
  if (lit) {
    const lg = ctx.createRadialGradient(x, y, 4, x, y, 74);
    lg.addColorStop(0, 'rgba(255,190,90,0.34)'); lg.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(x, y, 74, 0, 6.29); ctx.fill();
  }
}

function drawLandmark(ctx, p) {
  const { x, y } = p;
  if (p.kind === 'post') {
    drawHouse(ctx, { x, y, w: 118, h: 74, roof: '#b5524a' });
    // Envelope sign on a post: this is where every parcel begins.
    ctx.strokeStyle = '#5a4230'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x + 78, y + 42); ctx.lineTo(x + 78, y - 44); ctx.stroke();
    ctx.fillStyle = '#f7ecd2'; ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x + 44, y - 84, 68, 44, 5); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 44, y - 84); ctx.lineTo(x + 78, y - 58); ctx.lineTo(x + 112, y - 84); ctx.stroke();
    ctx.fillStyle = '#b5524a'; ctx.beginPath(); ctx.arc(x + 78, y - 58, 7, 0, 6.29); ctx.fill();
    // Parcels stacked on the deck.
    for (let i = 0; i < 3; i++) drawParcelBox(ctx, x - 72 + i * 26, y + 34 - (i % 2) * 16, 22);
  } else if (p.kind === 'lighthouse') {
    shadow(ctx, x, y + 46, 58, 15);
    ctx.fillStyle = '#7d8a94';
    ctx.beginPath(); ctx.moveTo(x - 66, y + 48); ctx.lineTo(x - 30, y + 6); ctx.lineTo(x + 44, y + 2); ctx.lineTo(x + 70, y + 48); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 5; i++) { // striped tower, tapering
      const t0 = i / 5, t1 = (i + 1) / 5;
      const w0 = lerp(30, 19, t0), w1 = lerp(30, 19, t1);
      const y0 = y + 14 - t0 * 196, y1 = y + 14 - t1 * 196;
      ctx.fillStyle = i % 2 ? '#f2ead8' : '#c24a3e';
      ctx.beginPath(); ctx.moveTo(x - w0, y0); ctx.lineTo(x - w1, y1); ctx.lineTo(x + w1, y1); ctx.lineTo(x + w0, y0); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#33414c'; ctx.fillRect(x - 24, y - 196, 48, 14);
    ctx.fillStyle = '#ffca6b'; ctx.fillRect(x - 15, y - 222, 30, 26);
    ctx.fillStyle = '#c24a3e';
    ctx.beginPath(); ctx.moveTo(x - 22, y - 222); ctx.lineTo(x, y - 252); ctx.lineTo(x + 22, y - 222); ctx.closePath(); ctx.fill();
    if (dayT > 0.5) { // the beam sweeps the valley at dusk
      const a = animT * 0.35;
      ctx.save(); ctx.translate(x, y - 209); ctx.rotate(a);
      const bg = ctx.createLinearGradient(0, 0, 430, 0);
      bg.addColorStop(0, 'rgba(255,220,140,0.5)'); bg.addColorStop(1, 'rgba(255,220,140,0)');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(430, -52); ctx.lineTo(430, 52); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    drawHouse(ctx, { x: x - 92, y: y + 44, w: 72, h: 48, roof: '#4a7d8c' });
  } else if (p.kind === 'windmill') {
    shadow(ctx, x, y + 52, 52, 14);
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath(); ctx.moveTo(x - 40, y + 52); ctx.lineTo(x - 24, y - 96); ctx.lineTo(x + 24, y - 96); ctx.lineTo(x + 40, y + 52); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9b48c';
    ctx.beginPath(); ctx.moveTo(x, y - 96); ctx.lineTo(x + 24, y - 96); ctx.lineTo(x + 40, y + 52); ctx.lineTo(x, y + 52); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a5a3a';
    ctx.beginPath(); ctx.moveTo(x - 30, y - 94); ctx.lineTo(x, y - 140); ctx.lineTo(x + 30, y - 94); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6a4a30'; ctx.fillRect(x - 11, y + 8, 22, 44);
    ctx.fillStyle = dayT > 0.52 ? '#ffca6b' : '#9fc4d4'; ctx.fillRect(x - 8, y - 66, 16, 18);
    // Sails turn with the valley wind.
    ctx.save(); ctx.translate(x, y - 104); ctx.rotate(animT * 0.55);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.strokeStyle = '#5a4230'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -104); ctx.stroke();
      ctx.fillStyle = 'rgba(247,236,210,0.94)';
      ctx.beginPath(); ctx.moveTo(3, -100); ctx.lineTo(34, -88); ctx.lineTo(34, -34); ctx.lineTo(3, -26); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(138,106,66,0.7)'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#8a5a3a'; ctx.beginPath(); ctx.arc(x, y - 104, 9, 0, 6.29); ctx.fill();
  } else if (p.kind === 'chapel') {
    // A spire and roof standing out of the lake, bell arch above the water.
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y + 44, 86 + Math.sin(animT * 1.4) * 5, 20, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = 'rgba(30,70,95,0.35)';
    ctx.beginPath(); ctx.ellipse(x + 8, y + 62, 58, 15, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ddd2ba'; ctx.fillRect(x - 52, y - 26, 104, 66); // nave walls in the water
    ctx.fillStyle = '#5d7d8c';
    ctx.beginPath(); ctx.moveTo(x - 64, y - 24); ctx.lineTo(x, y - 84); ctx.lineTo(x + 64, y - 24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a6a7a';
    ctx.beginPath(); ctx.moveTo(x, y - 84); ctx.lineTo(x + 64, y - 24); ctx.lineTo(x, y - 24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8dfc8'; ctx.fillRect(x - 20, y - 150, 40, 84); // tower
    ctx.fillStyle = '#33414c';
    ctx.beginPath(); ctx.moveTo(x - 27, y - 148); ctx.lineTo(x, y - 216); ctx.lineTo(x + 27, y - 148); ctx.closePath(); ctx.fill();
    ctx.fillStyle = dayT > 0.52 ? '#ffca6b' : '#7fa8bc';
    ctx.beginPath(); ctx.roundRect(x - 9, y - 138, 18, 30, 9); ctx.fill(); // arched window
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 4; // weathervane cross
    ctx.beginPath(); ctx.moveTo(x, y - 216); ctx.lineTo(x, y - 238); ctx.moveTo(x - 10, y - 230); ctx.lineTo(x + 10, y - 230); ctx.stroke();
  } else if (p.kind === 'farm') {
    drawHouse(ctx, { x, y, w: 96, h: 62, roof: '#a85a3a' });
    drawHouse(ctx, { x: x + 118, y: y + 30, w: 76, h: 52, roof: '#b5524a' }); // barn
    ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 4; // fences
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.moveTo(x - 130 + i * 34, y + 84); ctx.lineTo(x - 130 + i * 34, y + 58); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(x - 136, y + 70); ctx.lineTo(x + 46, y + 70); ctx.stroke();
    for (let i = 0; i < 3; i++) { // hay bales
      ctx.fillStyle = '#e0bc62'; ctx.beginPath(); ctx.arc(x - 96 + i * 44, y + 116, 17, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#b8923e'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(x - 96 + i * 44, y + 116, 10, 0, 6.29); ctx.stroke();
    }
  } else if (p.kind === 'beacon') {
    shadow(ctx, x, y + 30, 44, 12);
    ctx.fillStyle = '#8d97a0';
    ctx.beginPath(); ctx.moveTo(x - 52, y + 32); ctx.lineTo(x - 18, y - 30); ctx.lineTo(x + 30, y - 26); ctx.lineTo(x + 56, y + 32); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5a4230'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(x, y - 22); ctx.lineTo(x, y - 104); ctx.stroke();
    ctx.fillStyle = '#33414c'; ctx.fillRect(x - 24, y - 122, 48, 20);
    const fl = 1 + Math.sin(animT * 9) * 0.16;
    ctx.fillStyle = '#e8763a';
    ctx.beginPath(); ctx.ellipse(x, y - 138, 15 * fl, 24 * fl, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffca6b';
    ctx.beginPath(); ctx.ellipse(x, y - 132, 8 * fl, 14 * fl, 0, 0, 6.29); ctx.fill();
    const fg = ctx.createRadialGradient(x, y - 134, 4, x, y - 134, 96);
    fg.addColorStop(0, 'rgba(255,160,70,0.42)'); fg.addColorStop(1, 'rgba(255,160,70,0)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(x, y - 134, 96, 0, 6.29); ctx.fill();
    // Signal flags strung from the mast.
    ctx.strokeStyle = 'rgba(60,45,30,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y - 100); ctx.quadraticCurveTo(x + 52, y - 72, x + 96, y - 88); ctx.stroke();
    const flagCols = ['#c24a3e', '#d9a441', '#4a7d8c', '#5d8c4a'];
    for (let i = 0; i < 4; i++) {
      const fx = x + 18 + i * 22, fy = y - 92 + Math.sin(i * 1.2) * 5;
      ctx.fillStyle = flagCols[i];
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + 15, fy + 4); ctx.lineTo(fx, fy + 13); ctx.closePath(); ctx.fill();
    }
  } else if (p.kind === 'dock') {
    ctx.fillStyle = '#8a6a4e';
    ctx.save(); ctx.translate(x, y); ctx.rotate(0.5);
    for (let i = 0; i < 7; i++) ctx.fillRect(-16, i * 17, 74, 13);
    ctx.restore();
    ctx.strokeStyle = '#5a4230'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x - 44, y + 52); ctx.lineTo(x - 44, y - 30); ctx.stroke();
    ctx.fillStyle = dayT > 0.52 ? '#ffca6b' : '#f0d9a0';
    ctx.beginPath(); ctx.arc(x - 44, y - 38, 8, 0, 6.29); ctx.fill();
    for (let i = 0; i < 3; i++) { // barrels and crates
      ctx.fillStyle = '#9a7048'; ctx.beginPath(); ctx.ellipse(x - 78 + i * 30, y + 26, 13, 16, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#6a4a30'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(x - 78 + i * 30, y + 26, 13, 6, 0, 0, Math.PI); ctx.stroke();
    }
  }
}

function drawParcelBox(ctx, x, y, s) {
  ctx.fillStyle = '#c9a06a'; ctx.fillRect(x - s / 2, y - s / 2, s, s * 0.78);
  ctx.fillStyle = '#b58c52'; ctx.fillRect(x - s / 2, y - s / 2, s, s * 0.24);
  ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y - s / 2); ctx.lineTo(x, y + s * 0.28); ctx.stroke();
  ctx.fillStyle = '#f7ecd2'; ctx.fillRect(x + s * 0.1, y - s * 0.2, s * 0.3, s * 0.24);
}

function drawBell(ctx, b) {
  ctx.strokeStyle = '#5a4230'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(b.x - 16, b.y + 16); ctx.lineTo(b.x - 16, b.y - 34);
  ctx.moveTo(b.x + 16, b.y + 16); ctx.lineTo(b.x + 16, b.y - 34);
  ctx.moveTo(b.x - 20, b.y - 34); ctx.lineTo(b.x + 20, b.y - 34); ctx.stroke();
  const swing = b.rung ? Math.sin(animT * 2.4 + b.id) * 0.14 : 0.04 * Math.sin(animT + b.id);
  ctx.save(); ctx.translate(b.x, b.y - 34); ctx.rotate(swing);
  ctx.fillStyle = b.rung ? '#e8bc52' : '#b8923e';
  ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(-13, 16, -15, 26);
  ctx.lineTo(15, 26); ctx.quadraticCurveTo(13, 16, 6, 0); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 29, 4.6, 0, 6.29); ctx.fill();
  ctx.restore();
  if (!b.rung) { // a soft glint so explorers spot them
    ctx.fillStyle = `rgba(255,230,160,${0.35 + 0.3 * Math.sin(animT * 3 + b.id * 2)})`;
    ctx.beginPath(); ctx.arc(b.x + 12, b.y - 30, 3.4, 0, 6.29); ctx.fill();
  }
}

function drawVillager(ctx, v) {
  const wx = v.home[0] + Math.sin(animT * 0.24 + v.ph) * 64;
  const wy = v.home[1] + 52 + Math.cos(animT * 0.19 + v.ph) * 22;
  v.x = wx; v.y = wy;
  shadow(ctx, wx, wy + 16, 15, 6);
  const bob = Math.abs(Math.sin(animT * 5 + v.ph)) * 2.4;
  ctx.fillStyle = v.coat;
  ctx.beginPath(); ctx.roundRect(wx - 10, wy - 20 - bob, 20, 34, 8); ctx.fill();
  ctx.fillStyle = '#e8b98d'; ctx.beginPath(); ctx.arc(wx, wy - 29 - bob, 9.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5a4230'; ctx.beginPath(); ctx.ellipse(wx, wy - 36 - bob, 12, 4.6, 0, 0, 6.29); ctx.fill();
}

function drawBoat(ctx, x, y, angle, ridden) {
  for (const w of boat.wake) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, w.a)})`; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(w.x, w.y, w.r * 1.7, w.r * 0.62, 0, 0, 6.29); ctx.stroke();
  }
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = 'rgba(20,50,70,0.35)';
  ctx.beginPath(); ctx.ellipse(4, 14, 52, 15, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#8a5a3a'; // hull
  ctx.beginPath();
  ctx.moveTo(-52, 0); ctx.quadraticCurveTo(-30, 20, 8, 19);
  ctx.quadraticCurveTo(46, 17, 58, 0); ctx.quadraticCurveTo(46, -17, 8, -19);
  ctx.quadraticCurveTo(-30, -20, -52, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9a06a';
  ctx.beginPath();
  ctx.moveTo(-44, 0); ctx.quadraticCurveTo(-24, 13, 8, 12);
  ctx.quadraticCurveTo(38, 11, 49, 0); ctx.quadraticCurveTo(38, -11, 8, -12);
  ctx.quadraticCurveTo(-24, -13, -44, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a6a42'; ctx.fillRect(-8, -13, 9, 26); ctx.fillRect(24, -11, 8, 22); // benches
  if (ridden) { // oars dipping in rhythm
    const dip = Math.sin(courier.walkPh) * 0.5;
    ctx.strokeStyle = '#6a4a30'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(2, s * 8);
      ctx.lineTo(-16 + dip * 18, s * (38 + dip * 6)); ctx.stroke();
    }
  }
  ctx.restore();
  if (ridden) drawCourierBody(ctx, x, y - 8, true);
}

function drawCart(ctx, x, y, angle, ridden) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  shadow(ctx, 0, 16, 44, 12);
  ctx.strokeStyle = '#5a4230'; ctx.lineWidth = 5; // handles
  ctx.beginPath(); ctx.moveTo(-30, -10); ctx.lineTo(-62, -14); ctx.moveTo(-30, 10); ctx.lineTo(-62, 14); ctx.stroke();
  ctx.fillStyle = '#9a7048'; ctx.fillRect(-34, -24, 68, 48); // bed
  ctx.strokeStyle = '#6a4a30'; ctx.lineWidth = 3; ctx.strokeRect(-34, -24, 68, 48);
  ctx.beginPath(); ctx.moveTo(-34, -8); ctx.lineTo(34, -8); ctx.moveTo(-34, 8); ctx.lineTo(34, 8); ctx.stroke();
  drawParcelBox(ctx, -12, -8, 30); drawParcelBox(ctx, 16, 9, 26); drawParcelBox(ctx, 14, -13, 22);
  for (const s of [-1, 1]) { // big spoked wheels
    ctx.save(); ctx.translate(2, s * 30);
    ctx.strokeStyle = '#5a4230'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, 6.29); ctx.stroke();
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = animT * (courier.moving && ridden ? 3.2 : 0) + i * Math.PI / 4;
      ctx.beginPath(); ctx.moveTo(-Math.cos(a) * 16, -Math.sin(a) * 16);
      ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
  if (ridden) drawCourierBody(ctx, x - Math.cos(angle) * 66, y - Math.sin(angle) * 66, false);
}

function drawCourier(ctx) {
  if (courier.mode === 'boat') { drawBoat(ctx, boat.x, boat.y, boat.angle, true); return; }
  if (courier.mode === 'cart') { drawCart(ctx, cart.x, cart.y, cart.angle, true); return; }
  drawCourierBody(ctx, courier.x, courier.y, false);
}

// You: teal coat, red scarf flying, parcel strapped high on your back.
function drawCourierBody(ctx, x, y, seated) {
  const bob = courier.moving && !seated ? Math.abs(Math.sin(courier.walkPh)) * 3.4 : Math.sin(animT * 2) * 0.8;
  const f = courier.face;
  shadow(ctx, x, y + 20, 18, 7);
  if (!seated) { // legs mid-stride
    ctx.strokeStyle = '#3d4a56'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    const sw = courier.moving ? Math.sin(courier.walkPh) * 13 : 0;
    ctx.beginPath(); ctx.moveTo(x - 4, y + 4); ctx.lineTo(x - 4 + sw * f, y + 20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 5, y + 4); ctx.lineTo(x + 5 - sw * f, y + 20); ctx.stroke();
    ctx.fillStyle = '#5a3a26';
    ctx.beginPath(); ctx.ellipse(x - 4 + sw * f + 3 * f, y + 21, 7, 3.6, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 5 - sw * f + 3 * f, y + 21, 7, 3.6, 0, 0, 6.29); ctx.fill();
  }
  // Parcel on the back, behind the coat from this side.
  if (courier.parcel) drawParcelBox(ctx, x - 15 * f, y - 22 - bob, 30);
  ctx.fillStyle = '#1f7a7d'; // coat
  ctx.beginPath(); ctx.roundRect(x - 13, y - 30 - bob, 26, 38, 10); ctx.fill();
  ctx.fillStyle = '#176164';
  ctx.beginPath(); ctx.roundRect(x + (f > 0 ? 2 : -13), y - 30 - bob, 11, 38, 8); ctx.fill();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3.4; // satchel strap
  ctx.beginPath(); ctx.moveTo(x - 11, y - 27 - bob); ctx.lineTo(x + 11, y + 2 - bob); ctx.stroke();
  ctx.fillStyle = '#b5524a'; ctx.fillRect(x - 13, y - 4 - bob, 26, 5); // belt
  // Arms swinging.
  ctx.strokeStyle = '#1f7a7d'; ctx.lineWidth = 7.5; ctx.lineCap = 'round';
  const asw = courier.moving ? Math.sin(courier.walkPh) * 9 : 0;
  ctx.beginPath(); ctx.moveTo(x - 11, y - 22 - bob); ctx.lineTo(x - 16 - asw * f, y - 2 - bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 11, y - 22 - bob); ctx.lineTo(x + 16 + asw * f, y - 2 - bob); ctx.stroke();
  // Head, cap, scarf.
  ctx.fillStyle = '#e8b98d'; ctx.beginPath(); ctx.arc(x, y - 42 - bob, 12, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#33414c';
  ctx.beginPath(); ctx.arc(x, y - 46 - bob, 12.4, Math.PI, 0); ctx.fill();
  ctx.fillRect(x + (f > 0 ? 2 : -17), y - 48 - bob, 15, 4.4); // cap peak
  const flutter = Math.sin(animT * 7) * 4;
  ctx.fillStyle = '#c24a3e';
  ctx.beginPath();
  ctx.moveTo(x - 6 * f, y - 33 - bob);
  ctx.quadraticCurveTo(x - 30 * f, y - 30 - bob + flutter, x - 40 * f, y - 18 - bob + flutter * 1.6);
  ctx.quadraticCurveTo(x - 24 * f, y - 20 - bob, x - 4 * f, y - 24 - bob);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(x - 11, y - 35 - bob, 22, 7); // scarf wrap
}

function drawTargetPin(ctx) {
  if (!round.started || round.finished) return;
  const t = currentTarget();
  const bobY = Math.sin(animT * 3.2) * 7;
  ctx.save(); ctx.translate(t.x, t.y - (t.kind === 'lighthouse' ? 300 : t.kind === 'chapel' ? 262 : 168) + bobY);
  ctx.fillStyle = '#c24a3e';
  ctx.beginPath(); ctx.arc(0, 0, 21, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-11, 14); ctx.lineTo(0, 38); ctx.lineTo(11, 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f7ecd2'; ctx.fillRect(-13, -8, 26, 16);
  ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(-13, -8); ctx.lineTo(0, 3); ctx.lineTo(13, -8); ctx.stroke();
  ctx.restore();
}

function drawGulls(ctx) {
  ctx.strokeStyle = 'rgba(250,250,245,0.92)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const gu of GULLS) {
    const a = animT * gu.sp + gu.ph;
    const x = gu.cx + Math.cos(a) * gu.r, y = gu.cy + Math.sin(a) * gu.r * 0.45 - 60;
    const flap = Math.sin(animT * 7 + gu.ph * 3) * 7;
    ctx.beginPath();
    ctx.moveTo(x - 15, y + flap); ctx.quadraticCurveTo(x - 5, y - 5, x, y);
    ctx.quadraticCurveTo(x + 5, y - 5, x + 15, y + flap);
    ctx.stroke();
  }
}
