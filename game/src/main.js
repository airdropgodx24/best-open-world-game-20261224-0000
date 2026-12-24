// main.js — input, the frame loop, camera, and staged screenshot scenes.
// One job: wire the valley together and keep it moving.
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1280, H = 720;
const input = { up: false, down: false, left: false, right: false, sprint: false };
let lastStepSnd = 0;

function fitCanvas() {
  const s = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * s)}px`;
  canvas.style.height = `${Math.floor(H * s)}px`;
}
window.addEventListener('resize', fitCanvas); fitCanvas();

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
};
window.addEventListener('keydown', (e) => {
  if (KEYMAP[e.code]) { input[KEYMAP[e.code]] = true; e.preventDefault(); }
  audioStart();
  if (e.code === 'Enter' && !round.started) { startRound(); showToast('First parcel: lamp oil and a birthday cake for Gullspire Light.'); }
  if (e.code === 'KeyM') mapOpen = !mapOpen;
  if (e.code === 'KeyE' && round.started) tryBoard();
  if (e.code === 'KeyR') restart();
});
window.addEventListener('keyup', (e) => { if (KEYMAP[e.code]) input[KEYMAP[e.code]] = false; });
canvas.addEventListener('pointerdown', () => {
  audioStart();
  if (!round.started) startRound();
});

function restart() {
  round.index = 0; round.stamps = 0; round.soggy = 0; round.bells = 0;
  round.tide = 0.25; round.tideDir = 1; round.finished = false; round.banner = '';
  BELLS.forEach((b) => { b.rung = false; });
  courier.x = 520; courier.y = 1145; courier.mode = 'foot'; courier.parcel = true;
  boat.x = 905; boat.y = 1215; cart.x = 648; cart.y = 1078;
  startRound();
  showToast('A fresh round. Wren hands you the first parcel again.');
}

// Screenshot scenes (?shot=cover|map|boat|village): the game's own code,
// posed at the places that prove the world — causeway, map, boat, village.
function stageShot(name) {
  startRound();
  if (name === 'cover') {
    dayT = 0.62; round.tide = 0.34; round.tideClock = 132; round.stamps = 2; round.bells = 3;
    courier.x = 1865; courier.y = 548; courier.face = 1; courier.mode = 'foot';
    courier.moving = true; courier.walkPh = 1.2;
    cam.x = 1835; cam.y = 565; cam.zoom = 0.72;
  } else if (name === 'map') {
    dayT = 0.38; round.tide = 0.55; round.tideClock = 98; round.stamps = 3; round.bells = 4;
    round.index = 1; // the chapel parcel: route crosses the lake
    courier.x = 900; courier.y = 1150; courier.face = 1;
    cam.x = 1250; cam.y = 880; cam.zoom = 0.62;
    mapOpen = true;
  } else if (name === 'boat') {
    dayT = 0.4; round.tide = 0.48; round.tideClock = 76; round.stamps = 1; round.bells = 2;
    round.index = 1;
    courier.mode = 'boat'; courier.x = 1330; courier.y = 1065; courier.face = 1;
    boat.x = courier.x; boat.y = courier.y; boat.angle = -0.22;
    courier.moving = true; courier.walkPh = 2.1;
    for (let i = 0; i < 7; i++) boat.wake.push({ x: 1330 - i * 34, y: 1078 + i * 7, r: 8 + i * 5, a: 0.5 - i * 0.06 });
    cam.x = 1470; cam.y = 990; cam.zoom = 0.78;
  } else if (name === 'village') {
    dayT = 0.7; round.tide = 0.3; round.tideClock = 150; round.stamps = 4; round.bells = 5;
    round.index = 2;
    courier.x = 495; courier.y = 1252; courier.face = 1;
    showBanner('DELIVERED — dry hymn books to Sister Pell  ·  stamp 4');
    cam.x = 545; cam.y = 1120; cam.zoom = 0.82;
  }
  animT = 6.4; // a fixed, lively moment: sails turned, gulls mid-flap
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);

let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
  if (!shot) {
    animT += dt;
    dayT = (dayT + dt / 420) % 1; // a full valley day in seven minutes
    if (round.started) {
      stepCourier(dt, input, round.tide);
      stepQuests(dt);
      if (courier.moving && courier.mode === 'foot' && now - lastStepSnd > 280) {
        lastStepSnd = now; stepSound(waterAt(courier.x, courier.y) > 0);
      }
      if (Math.random() < dt * 0.05) gullCry();
    }
    // Camera follows with a look-ahead toward the parcel's door.
    const t = currentTarget();
    const lookX = courier.x + Math.max(-130, Math.min(130, (t.x - courier.x) * 0.14));
    const lookY = courier.y + Math.max(-90, Math.min(90, (t.y - courier.y) * 0.14)) - 30;
    cam.x += (lookX - cam.x) * Math.min(1, dt * 3.2);
    cam.y += (lookY - cam.y) * Math.min(1, dt * 3.2);
    cam.x = Math.max(560, Math.min(WORLD.w - 560, cam.x));
    cam.y = Math.max(380, Math.min(WORLD.h - 380, cam.y));
    if (toastT > 0) toastT -= dt;
  }
  drawWorld(ctx, W, H);
  drawHud(ctx, W, H);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
