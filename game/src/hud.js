// hud.js — quest card, minimap, parchment map, tide gauge, banners.
// One job: tell the courier where to go and how long the water gives them.
'use strict';

let toast = '', toastT = 0, mapOpen = false;
function showToast(text) { if (text) { toast = text; toastT = 4.4; } }

function panel(ctx, x, y, w, h, r = 14) {
  ctx.save();
  ctx.shadowColor = 'rgba(8,20,28,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  ctx.fillStyle = 'rgba(247,236,210,0.96)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(138,106,66,0.85)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.stroke();
}
function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' '); let line = '', yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, yy); line = word; yy += lineH; }
    else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy + lineH;
}

function drawHud(ctx, W, H) {
  // Title + stamps, top-left.
  panel(ctx, 18, 16, 368, 96);
  ctx.fillStyle = '#33414c'; ctx.textAlign = 'left';
  ctx.font = '800 28px Georgia, serif';
  ctx.fillText('TIDELINE POST', 36, 50);
  ctx.font = '700 16px Georgia, serif'; ctx.fillStyle = '#b5524a'; ctx.textAlign = 'right';
  ctx.fillText(`✉ ${round.stamps}   🔔 ${round.bells}/8`, 368, 50);
  ctx.textAlign = 'left';
  ctx.font = '600 14.5px Georgia, serif'; ctx.fillStyle = '#7a5c38';
  ctx.fillText('one courier · one flooded valley', 37, 74);
  // Stamina bar beside the subtitle.
  ctx.fillStyle = 'rgba(51,65,76,0.18)';
  ctx.beginPath(); ctx.roundRect(262, 64, 106, 9, 5); ctx.fill();
  ctx.fillStyle = '#1f7a7d';
  ctx.beginPath(); ctx.roundRect(262, 64, 106 * courier.stamina, 9, 5); ctx.fill();
  ctx.font = '600 12px Georgia, serif'; ctx.fillStyle = '#7a5c38';
  ctx.fillText('stamina', 262, 92);

  drawMinimap(ctx, W - 238, 16, 220, 152);
  drawQuestCard(ctx, 18, H - 178);
  drawTideGauge(ctx, W - 238, 182, 220);
  drawControls(ctx, W, H);

  if (round.bannerT > 0 && round.banner) {
    ctx.font = '800 24px Georgia, serif';
    const tw = Math.min(W - 120, ctx.measureText(round.banner).width + 64);
    panel(ctx, (W - tw) / 2, 122, tw, 58, 16);
    ctx.fillStyle = '#8a3a30'; ctx.textAlign = 'center';
    ctx.fillText(round.banner, W / 2, 159, tw - 36);
    ctx.textAlign = 'left';
  }
  if (toastT > 0 && toast) {
    ctx.font = '600 17px Georgia, serif';
    const tw = Math.min(W - 160, ctx.measureText(toast).width + 52);
    ctx.fillStyle = 'rgba(24,42,52,0.92)';
    ctx.beginPath(); ctx.roundRect((W - tw) / 2, H - 64, tw, 42, 12); ctx.fill();
    ctx.fillStyle = '#f7ecd2'; ctx.textAlign = 'center';
    ctx.fillText(toast, W / 2, H - 37, tw - 28);
    ctx.textAlign = 'left';
  }
  const near = nearVehicle();
  if (near && round.started) {
    const label = courier.mode === 'foot'
      ? (near === 'boat' ? 'E — take the rowboat' : 'E — hitch the hand-cart')
      : 'E — step off';
    ctx.font = '800 18px Georgia, serif';
    const tw = ctx.measureText(label).width + 44;
    ctx.fillStyle = 'rgba(194,74,62,0.96)';
    ctx.beginPath(); ctx.roundRect((W - tw) / 2, H - 118, tw, 40, 12); ctx.fill();
    ctx.fillStyle = '#fff7e8'; ctx.textAlign = 'center';
    ctx.fillText(label, W / 2, H - 92);
    ctx.textAlign = 'left';
  }
  if (mapOpen) drawFullMap(ctx, W, H);
  if (!round.started) drawStartCard(ctx, W, H);
}

function drawQuestCard(ctx, x, y) {
  panel(ctx, x, y, 430, 160);
  const p = currentParcel(), t = currentTarget();
  ctx.fillStyle = '#b5524a'; ctx.font = '800 15px Georgia, serif';
  ctx.fillText(round.finished ? 'THE ROUND IS DONE' : `PARCEL ${Math.min(round.index + 1, PARCELS.length)} OF ${PARCELS.length} — BEFORE THE WATER RISES`, x + 20, y + 30);
  ctx.fillStyle = '#33414c'; ctx.font = '800 21px Georgia, serif';
  ctx.fillText(round.phase === 'collect' ? 'Collect the next parcel' : `Deliver ${p.what}`, x + 20, y + 60, 296);
  ctx.font = '600 17px Georgia, serif'; ctx.fillStyle = '#5a4a34';
  let yy = wrapText(ctx, round.phase === 'collect'
    ? `Wren is holding ${p.what} for ${placeById(p.to).keeper}.`
    : `to ${t.keeper} at ${t.name}. ${p.note}`, x + 20, y + 86, 392, 21);
  ctx.font = 'italic 600 15px Georgia, serif'; ctx.fillStyle = '#1f7a7d';
  wrapText(ctx, routeHint(), x + 20, yy + 2, 392, 19);
  // Distance + clock chips on the card's right edge.
  const d = Math.round(Math.hypot(courier.x - t.x, courier.y - t.y) / 10);
  ctx.fillStyle = '#33414c';
  ctx.beginPath(); ctx.roundRect(x + 322, y + 40, 92, 34, 10); ctx.fill();
  ctx.fillStyle = '#f7ecd2'; ctx.font = '800 17px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(`${d} m`, x + 368, y + 63);
  ctx.textAlign = 'left';
}

function drawTideGauge(ctx, x, y, w) {
  panel(ctx, x, y, w, 86);
  ctx.fillStyle = '#33414c'; ctx.font = '800 15px Georgia, serif';
  ctx.fillText('THE TIDE', x + 16, y + 26);
  const clock = Math.max(0, Math.ceil(round.tideClock));
  ctx.fillStyle = clock < 25 ? '#c24a3e' : '#1f7a7d';
  ctx.font = '800 21px Georgia, serif'; ctx.textAlign = 'right';
  ctx.fillText(`${Math.floor(clock / 60)}:${String(clock % 60).padStart(2, '0')}`, x + w - 16, y + 28);
  ctx.textAlign = 'left';
  // Water level bar with the causeway-drowning mark.
  ctx.fillStyle = 'rgba(51,65,76,0.16)';
  ctx.beginPath(); ctx.roundRect(x + 16, y + 40, w - 32, 15, 8); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#5fb8d4'); grad.addColorStop(1, '#c24a3e');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x + 16, y + 40, (w - 32) * round.tide, 15, 8); ctx.fill();
  ctx.strokeStyle = '#8a3a30'; ctx.lineWidth = 2.6;
  const markX = x + 16 + (w - 32) * 0.62;
  ctx.beginPath(); ctx.moveTo(markX, y + 36); ctx.lineTo(markX, y + 59); ctx.stroke();
  ctx.fillStyle = '#5a4a34'; ctx.font = '600 13.5px Georgia, serif';
  ctx.fillText(round.tide > 0.62 ? 'causeway drowned — boat or ridge' : 'causeway open', x + 16, y + 76);
}

function mapXY(x, y, mx, my, mw, mh) {
  return [mx + (x / WORLD.w) * mw, my + (y / WORLD.h) * mh];
}
function drawMapBase(ctx, mx, my, mw, mh, labelled) {
  ctx.save();
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 12); ctx.clip();
  ctx.fillStyle = '#a8c686'; ctx.fillRect(mx, my, mw, mh);
  const ridge = ctx.createLinearGradient(0, my, 0, my + mh * 0.42);
  ridge.addColorStop(0, 'rgba(90,140,90,0.85)'); ridge.addColorStop(1, 'rgba(90,140,90,0)');
  ctx.fillStyle = ridge; ctx.fillRect(mx, my, mw, mh * 0.42); // north ridge, soft edge
  if (labelled) { // pine dots on the ridges, fields by the farm
    const r = mulberry(31);
    ctx.fillStyle = 'rgba(46,93,67,0.75)';
    for (let i = 0; i < 130; i++) {
      const px2 = mx + r() * mw, py2 = my + r() * mh * 0.3;
      ctx.beginPath(); ctx.moveTo(px2, py2 - 7); ctx.lineTo(px2 - 5, py2 + 5); ctx.lineTo(px2 + 5, py2 + 5); ctx.closePath(); ctx.fill();
    }
    const [fx, fy] = mapXY(1280, 470, mx, my, mw, mh);
    ctx.fillStyle = 'rgba(217,180,92,0.8)'; ctx.fillRect(fx - 34, fy - 22, 68, 44);
    ctx.strokeStyle = 'rgba(138,106,66,0.7)'; ctx.lineWidth = 1.6; ctx.strokeRect(fx - 34, fy - 22, 68, 44);
  }
  for (const w of WATERS) {
    const [cx, cy] = mapXY(w.x, w.y, mx, my, mw, mh);
    ctx.fillStyle = '#e6cf9a';
    ctx.beginPath(); ctx.ellipse(cx, cy, (w.rx / WORLD.w) * mw + 4, (w.ry / WORLD.h) * mh + 3, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#4a9ec4';
    ctx.beginPath(); ctx.ellipse(cx, cy, (w.rx / WORLD.w) * mw, (w.ry / WORLD.h) * mh, 0, 0, 6.29); ctx.fill();
  }
  const line = (pts, colour, width, dash) => {
    ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.setLineDash(dash || []);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      const [sx, sy] = mapXY(px, py, mx, my, mw, mh);
      i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy);
    });
    ctx.stroke(); ctx.setLineDash([]);
  };
  line(RIDGE_TRACK, '#d9bd8a', labelled ? 7 : 4);
  line(CAUSEWAY, '#a89a82', labelled ? 8 : 5);
  line(CAUSEWAY, round.tide > 0.62 ? '#4a9ec4' : '#c4b696', labelled ? 4.5 : 2.6);
  // Route to the parcel's door.
  if (round.started && !round.finished) {
    const t = currentTarget();
    line([[courier.x, courier.y], [t.x, t.y]], '#c24a3e', labelled ? 4 : 3, [1, 9]);
  }
  for (const p of PLACES) {
    const [sx, sy] = mapXY(p.x, p.y, mx, my, mw, mh);
    ctx.fillStyle = '#33414c';
    ctx.beginPath(); ctx.arc(sx, sy, labelled ? 6 : 4, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#f7ecd2';
    ctx.beginPath(); ctx.arc(sx, sy, labelled ? 2.6 : 1.8, 0, 6.29); ctx.fill();
    if (labelled) {
      ctx.font = '700 16px Georgia, serif'; ctx.fillStyle = '#33414c';
      const off = { dock: [-86, 24], post: [10, -8], chapel: [10, 5] }[p.id] || [10, 5];
      ctx.fillText(p.short, sx + off[0], sy + off[1]);
    }
  }
  for (const b of BELLS) {
    if (b.rung) continue;
    const [sx, sy] = mapXY(b.x, b.y, mx, my, mw, mh);
    ctx.fillStyle = '#d9a441';
    ctx.beginPath(); ctx.arc(sx, sy, labelled ? 4.4 : 2.8, 0, 6.29); ctx.fill();
  }
  // You, pulsing.
  const [px, py] = mapXY(courier.x, courier.y, mx, my, mw, mh);
  ctx.fillStyle = 'rgba(194,74,62,0.3)';
  ctx.beginPath(); ctx.arc(px, py, (labelled ? 15 : 10) + Math.sin(animT * 4) * 2.4, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#c24a3e';
  ctx.beginPath(); ctx.arc(px, py, labelled ? 8 : 5.6, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#fff7e8'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(138,106,66,0.9)'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 12); ctx.stroke();
}

function drawMinimap(ctx, x, y, w, h) {
  panel(ctx, x - 8, y - 8, w + 16, h + 16, 16);
  drawMapBase(ctx, x, y, w, h, false);
  ctx.fillStyle = '#33414c'; ctx.font = '800 13px Georgia, serif';
  ctx.fillText('BRINEWICK VALLEY · M', x + 8, y + h - 8);
}

function drawFullMap(ctx, W, H) {
  ctx.fillStyle = 'rgba(16,32,42,0.62)'; ctx.fillRect(0, 0, W, H);
  const mw = 940, mh = 600, mx = (W - mw) / 2, my = (H - mh) / 2 - 8;
  panel(ctx, mx - 26, my - 58, mw + 52, mh + 104, 20);
  ctx.fillStyle = '#33414c'; ctx.font = '800 30px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('The Flooded Valley of Brinewick', W / 2, my - 18);
  ctx.font = 'italic 600 16px Georgia, serif'; ctx.fillStyle = '#7a5c38';
  ctx.fillText('causeway at low tide · rowboat across the Mirror Lake · ridge track when the water wins', W / 2, my + mh + 34);
  ctx.textAlign = 'left';
  drawMapBase(ctx, mx, my, mw, mh, true);
  ctx.font = 'italic 700 19px Georgia, serif'; ctx.fillStyle = 'rgba(24,70,100,0.75)';
  const [lx, ly] = mapXY(1880, 1130, mx, my, mw, mh);
  ctx.fillText('the Mirror Lake', lx, ly);
  const [bx, by] = mapXY(240, 1520, mx, my, mw, mh);
  ctx.fillText('Brinewick Bay', bx, by);
  ctx.font = 'italic 600 15px Georgia, serif'; ctx.fillStyle = 'rgba(90,70,40,0.85)';
  const [cx2, cy2] = mapXY(1290, 820, mx, my, mw, mh);
  ctx.save(); ctx.translate(cx2, cy2); ctx.rotate(-0.42);
  ctx.fillText('the causeway', 0, 0); ctx.restore();
  // Compass rose.
  const cx = mx + mw - 52, cy = my + 54;
  ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx, cy, 30, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#c24a3e';
  ctx.beginPath(); ctx.moveTo(cx, cy - 30); ctx.lineTo(cx - 7, cy); ctx.lineTo(cx + 7, cy); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#33414c'; ctx.font = '800 17px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - 38);
  ctx.textAlign = 'left';
}

function drawControls(ctx, W, H) {
  ctx.font = '700 14.5px Georgia, serif';
  const text = 'WASD / arrows move · Shift sprint · E boat & cart · M map · R restart';
  const tw = ctx.measureText(text).width + 36;
  ctx.fillStyle = 'rgba(24,42,52,0.78)';
  ctx.beginPath(); ctx.roundRect(W - tw - 16, H - 46, tw, 32, 10); ctx.fill();
  ctx.fillStyle = '#f7ecd2'; ctx.textAlign = 'center';
  ctx.fillText(text, W - tw / 2 - 16, H - 25);
  ctx.textAlign = 'left';
}

function drawStartCard(ctx, W, H) {
  ctx.fillStyle = 'rgba(14,30,40,0.42)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 360, H / 2 - 196, 720, 392, 22);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#b5524a'; ctx.font = '800 17px Georgia, serif';
  ctx.fillText('BRINEWICK VALLEY · THE TIDE IS TURNING', W / 2, H / 2 - 140);
  ctx.fillStyle = '#33414c'; ctx.font = '800 56px Georgia, serif';
  ctx.fillText('TIDELINE POST', W / 2, H / 2 - 82);
  ctx.font = 'italic 600 21px Georgia, serif'; ctx.fillStyle = '#5a4a34';
  ctx.fillText('One courier. One flooded valley.', W / 2, H / 2 - 44);
  ctx.fillText('Every delivery before the water rises.', W / 2, H / 2 - 14);
  ctx.font = '600 17.5px Georgia, serif'; ctx.fillStyle = '#33414c';
  const lines = [
    'Cross on foot by the causeway, row the Mirror Lake,',
    'or haul the hand-cart over the ridge track. Eight parcels,',
    'eight tide-bells, one lighthouse waiting for its cake.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, W / 2, H / 2 + 30 + i * 26));
  ctx.fillStyle = '#c24a3e';
  ctx.beginPath(); ctx.roundRect(W / 2 - 190, H / 2 + 122, 380, 52, 14); ctx.fill();
  ctx.fillStyle = '#fff7e8'; ctx.font = '800 21px Georgia, serif';
  ctx.fillText('PRESS ENTER — TAKE THE FIRST PARCEL', W / 2, H / 2 + 156);
  ctx.textAlign = 'left';
}
