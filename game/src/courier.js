// courier.js — you, the valley courier: feet, rowboat and hand-cart.
// One job: movement with weight, and what each way of crossing feels like.
'use strict';

const courier = {
  x: 520, y: 1145, vx: 0, vy: 0, face: 1, walkPh: 0, moving: false,
  mode: 'foot', // 'foot' | 'boat' | 'cart'
  stamina: 1, parcel: true,
};

// The rowboat waits at Eelwater Dock; the hand-cart waits by the post house.
// Boarding either is one key (E); the boat only floats on water, the cart
// only rolls on land, and both are left where you step off.
const boat = { x: 905, y: 1215, angle: -0.4, wake: [] };
const cart = { x: 648, y: 1078, angle: 0.3 };

function speedFor(mode, x, y, sprinting) {
  if (mode === 'boat') return 215;
  if (mode === 'cart') return onTrack(x, y) || onCauseway(x, y) ? 305 : 185;
  let s = sprinting ? 285 : 195;
  if (waterAt(x, y) === 1 && !onCauseway(x, y)) s *= 0.45; // wading the shallows
  if (onTrack(x, y) || onCauseway(x, y)) s *= 1.12; // firm ground underfoot
  return s;
}

function stepCourier(dt, input, tideLevel) {
  const ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(ax, ay) || 1;
  const sprinting = input.sprint && courier.mode === 'foot' && courier.stamina > 0.02;
  if (sprinting && (ax || ay)) courier.stamina = Math.max(0, courier.stamina - dt * 0.32);
  else courier.stamina = Math.min(1, courier.stamina + dt * 0.22);

  const top = speedFor(courier.mode, courier.x, courier.y, sprinting);
  // Weight: accelerate and settle rather than snapping to full speed.
  const ease = courier.mode === 'boat' ? 1.6 : 7.5;
  courier.vx += ((ax / len) * top * (ax || ay ? 1 : 0) - courier.vx) * Math.min(1, ease * dt);
  courier.vy += ((ay / len) * top * (ax || ay ? 1 : 0) - courier.vy) * Math.min(1, ease * dt);

  let nx = courier.x + courier.vx * dt;
  let ny = courier.y + courier.vy * dt;
  nx = Math.max(46, Math.min(WORLD.w - 46, nx));
  ny = Math.max(60, Math.min(WORLD.h - 46, ny));

  const causewayFlooded = tideLevel > 0.62 && onCauseway(nx, ny) &&
    distToPolyline(nx, ny, CAUSEWAY.slice(1, 4)) < 34;
  const deep = waterAt(nx, ny) === 2 && !onCauseway(nx, ny);
  if (courier.mode === 'boat') {
    if (waterAt(nx, ny) === 0 && !onCauseway(nx, ny)) { nx = courier.x; ny = courier.y; }
  } else if (deep || causewayFlooded) {
    // Deep water (or a drowned causeway) turns you back: find the boat,
    // wait for the tide, or take the ridge track.
    if (waterAt(nx, courier.y) !== 2) ny = courier.y;
    else if (waterAt(courier.x, ny) !== 2) nx = courier.x;
    else { nx = courier.x; ny = courier.y; }
    if (causewayFlooded && courier.mode === 'foot') showToast('The causeway is under water — boat, ridge track, or wait for low tide.');
  }
  courier.moving = Math.hypot(nx - courier.x, ny - courier.y) > 0.4;
  if (courier.moving) courier.walkPh += dt * (courier.mode === 'boat' ? 5 : 11);
  if (Math.abs(courier.vx) > 12) courier.face = courier.vx > 0 ? 1 : -1;
  courier.x = nx; courier.y = ny;

  if (courier.mode === 'boat') {
    boat.x = courier.x; boat.y = courier.y;
    if (Math.abs(courier.vx) + Math.abs(courier.vy) > 20) {
      boat.angle = Math.atan2(courier.vy, courier.vx);
      boat.wake.push({ x: boat.x, y: boat.y + 8, r: 6, a: 0.5 });
    }
  }
  if (courier.mode === 'cart') {
    cart.x = courier.x; cart.y = courier.y;
    if (Math.abs(courier.vx) + Math.abs(courier.vy) > 20) cart.angle = Math.atan2(courier.vy, courier.vx);
  }
  for (const w of boat.wake) { w.r += dt * 26; w.a -= dt * 0.35; }
  boat.wake = boat.wake.filter((w) => w.a > 0);
}

// E near a vehicle boards it; E again steps off where you are.
function tryBoard() {
  if (courier.mode !== 'foot') {
    courier.mode = 'foot';
    showToast(courier.mode === 'boat' ? '' : 'You set the cart handles down.');
    return 'off';
  }
  if (Math.hypot(courier.x - boat.x, courier.y - boat.y) < 78) {
    courier.mode = 'boat'; courier.x = boat.x; courier.y = boat.y;
    showToast('Rowing. Deep water is yours now — the chapel spire is calling.');
    return 'boat';
  }
  if (Math.hypot(courier.x - cart.x, courier.y - cart.y) < 78) {
    courier.mode = 'cart';
    showToast('Hand-cart hitched. Fast on tracks and causeway, slow on grass.');
    return 'cart';
  }
  return null;
}
function nearVehicle() {
  if (courier.mode !== 'foot') return courier.mode;
  if (Math.hypot(courier.x - boat.x, courier.y - boat.y) < 78) return 'boat';
  if (Math.hypot(courier.x - cart.x, courier.y - cart.y) < 78) return 'cart';
  return null;
}
