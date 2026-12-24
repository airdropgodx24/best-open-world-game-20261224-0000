// audio.js — procedural WebAudio: gulls, water, bells and a soft folk pluck.
// One job: every sound is synthesised here; no files, no network.
'use strict';

let AC = null, master = null;
function audioStart() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = 0.5; master.connect(AC.destination);
    // Water: filtered noise, breathing slowly.
    const len = AC.sampleRate * 2, buf = AC.createBuffer(1, len, AC.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const g = AC.createGain(); g.gain.value = 0.05;
    const lfo = AC.createOscillator(); lfo.frequency.value = 0.09;
    const lfoG = AC.createGain(); lfoG.gain.value = 0.025;
    lfo.connect(lfoG); lfoG.connect(g.gain);
    src.connect(lp); lp.connect(g); g.connect(master); src.start(); lfo.start();
    schedulePluck();
  } catch (e) { /* silent valley is still a valley */ }
}
function tone(freq, dur, type, vol, when = 0, slide = 0) {
  if (!AC) return;
  const t = AC.currentTime + when;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
// A wandering pentatonic pluck, like someone practising lute on a porch.
const SCALE = [262, 294, 330, 392, 440, 523, 587];
function schedulePluck() {
  if (!AC) return;
  const f = SCALE[Math.floor(Math.random() * SCALE.length)];
  tone(f, 1.4, 'triangle', 0.055);
  if (Math.random() < 0.3) tone(f * 2, 0.9, 'sine', 0.02, 0.18);
  setTimeout(schedulePluck, 1400 + Math.random() * 2600);
}
function chime() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.9, 'sine', 0.09, i * 0.09)); }
function ringBell() { tone(880, 2.2, 'sine', 0.12); tone(1318, 1.6, 'sine', 0.05); tone(440, 2.6, 'sine', 0.05); }
function lowTone() { tone(196, 0.8, 'triangle', 0.1, 0, -60); }
function gullCry() { tone(1250, 0.35, 'sawtooth', 0.015, 0, -500); tone(1100, 0.3, 'sawtooth', 0.012, 0.4, -420); }
function stepSound(inWater) { tone(inWater ? 300 : 140, 0.08, 'sine', 0.02, 0, -60); }
