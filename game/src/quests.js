// quests.js — the parcel round: take a parcel, beat the tide, earn a stamp.
// One job: the task loop that gives every crossing a reason.
'use strict';

// A parcel is a small story: who it is for, what it holds, why it cannot wait.
const PARCELS = [
  { to: 'light', what: 'lamp oil and a birthday cake', note: 'Keeper Odile turns sixty at dusk. The cake must not swim.' },
  { to: 'chapel', what: 'dry hymn books', note: 'Sister Pell rows out at low tide. Beat the water to her.' },
  { to: 'mill', what: 'a new millstone dressing chisel', note: 'Bram grinds the village flour tomorrow, tide or no tide.' },
  { to: 'farm', what: 'seed potatoes, still warm from the store', note: 'June plants on the first dry morning. This is it.' },
  { to: 'beacon', what: 'signal flags and hot soup', note: 'Teo watches for the mail boat. Soup first, flags second.' },
  { to: 'dock', what: 'ferry tickets and a coil of rope', note: 'Moss cannot row the evening crossing without either.' },
  { to: 'light', what: 'a letter, sealed with blue wax', note: 'No name on it. Odile will know. She always knows.' },
  { to: 'chapel', what: 'candles, forty of them', note: 'One for every year the chapel has stood in the lake.' },
];

const round = {
  index: 0, stamps: 0, soggy: 0, bells: 0,
  tide: 0.25, tideDir: 1, // 0 low water .. 1 high water; the causeway drowns past 0.62
  tideClock: 150, // seconds until the tide turns fully against this parcel
  banner: '', bannerT: 0, started: false, finished: false,
  phase: 'deliver', // 'deliver' a parcel, then 'collect' the next at the post house
};

function currentParcel() { return PARCELS[round.index % PARCELS.length]; }
function currentTarget() {
  return round.phase === 'collect' ? placeById('post') : placeById(currentParcel().to);
}

function routeHint() {
  if (round.phase === 'collect') return 'Route: back to Brinewick Post House — Wren has the next parcel ready.';
  const t = currentTarget();
  if (t.id === 'chapel') return 'Route: rowboat from Eelwater Dock, straight across the Mirror Lake.';
  if (t.id === 'light') return 'Route: the causeway at low tide, the ridge track when it drowns.';
  if (t.id === 'mill' || t.id === 'beacon') return 'Route: ridge track, or the cart if your legs are tired.';
  return 'Route: follow the dotted line on your map (M).';
}

// Seconds of grace scaled by how far the parcel has to travel.
function parcelBudget() {
  const t = currentTarget();
  const d = Math.hypot(t.x - 470, t.y - 1120);
  return Math.round(95 + d / 9);
}

function startRound() {
  round.started = true;
  round.tideClock = parcelBudget();
}

function stepQuests(dt) {
  if (!round.started || round.finished) return;
  // The tide breathes on its own cycle; the parcel clock is the pressure.
  round.tide += round.tideDir * dt / 210;
  if (round.tide > 1) { round.tide = 1; round.tideDir = -1; }
  if (round.tide < 0) { round.tide = 0; round.tideDir = 1; }
  round.tideClock -= dt;
  if (round.bannerT > 0) round.bannerT -= dt;

  const t = currentTarget();
  const arrived = Math.hypot(courier.x - t.x, courier.y - t.y) < 92;
  if (arrived && round.phase === 'deliver' && courier.parcel) deliver();
  else if (arrived && round.phase === 'collect') collect();
  else if (round.tideClock <= 0 && round.phase === 'deliver' && courier.parcel) soggyParcel();

  for (const b of BELLS) {
    if (!b.rung && Math.hypot(courier.x - b.x, courier.y - b.y) < 46) {
      b.rung = true; round.bells++;
      ringBell();
      showToast(`Tide-bell rung (${round.bells} of 8). The valley hums back.`);
      if (round.bells === 8) { round.stamps++; showBanner('ALL EIGHT TIDE-BELLS — a stamp for the valley itself'); }
    }
  }
}

function deliver() {
  const p = currentParcel(), t = currentTarget();
  courier.parcel = false;
  round.stamps++;
  chime();
  showBanner(`DELIVERED — ${p.what} to ${t.keeper}  ·  stamp ${round.stamps}`);
  round.index++;
  if (round.index >= PARCELS.length) {
    round.finished = true;
    showBanner(`THE ROUND IS DONE — ${round.stamps} stamps, ${round.soggy} soggy, ${round.bells}/8 bells. Press R to ride again.`);
    return;
  }
  // Next parcel is collected back at the post house, so every delivery
  // shapes the return crossing too. The clock rests until you collect it.
  round.phase = 'collect';
  showToast(`Next parcel waits at the Post House: ${currentParcel().what} for ${placeById(currentParcel().to).keeper}.`);
}

function collect() {
  round.phase = 'deliver';
  courier.parcel = true;
  round.tideClock = parcelBudget();
  chime();
  showToast(`Parcel in hand: ${currentParcel().what} for ${currentTarget().keeper}. Mind the tide.`);
}

function soggyParcel() {
  const p = currentParcel();
  round.soggy++;
  lowTone();
  showBanner(`SOGGY — the ${p.what} took a swim. Wren dries it and sends you again.`);
  round.tideClock = parcelBudget();
  courier.x = 520; courier.y = 1145; courier.mode = 'foot';
}

function showBanner(text) { round.banner = text; round.bannerT = 4.2; }
