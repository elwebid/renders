// Silicon Sagas Reel 14 — The QR code (data-physical, 1080x1920, 30 s).
// A real version-2 QR code built piece by piece on a stone base: 1 block = 1 module.
// Hook assembly -> 1994 feed -> finder squares -> damage/restore -> brass FREE puck ->
// pull-back with menu/pay plates -> pieces lift out, camera returns (seamless loop).
import * as THREE from 'three';
import { clamp, seg, eo, track } from '/core/lib.js';
import { buildSet, MODULES } from './set.js';

const W = 1080, H = 1920, DUR = 30;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('stage').appendChild(renderer.domElement);
const ov = document.getElementById('ov'), g = ov.getContext('2d');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 120);
const set = buildSet(scene, renderer);

// camera: [t, pos, target] — never stops, returns to the hook framing for the loop
const CAM = track([
  [0.0,  [5.2, 7.8, 12.5, 0, 0.05, 0.2]],
  [3.9,  [4.0, 8.2, 13.0, 0, 0.05, 0.2]],
  [7.5,  [-4.2, 9.0, 12.7, 0, 0.05, 0.1]],
  [11.0, [-1.4, 12.7, 9.0, 0, 0.05, 0.1]],
  [15.5, [3.1, 11.3, 10.1, 0.2, 0.05, 0.3]],
  [19.3, [5.6, 8.5, 12.0, 0.3, 0.05, 0.4]],
  [24.1, [1.9, 15.2, 9.6, 0, 0.05, 0.5]],
  [27.2, [0.5, 15.8, 8.8, 0, 0.05, 0.6]],
  [30.0, [5.2, 7.8, 12.5, 0, 0.05, 0.2]],
]);

const INK = '#1c1d20', INK60 = 'rgba(28,29,32,0.62)', ACCENT = '#d4521c';
// readings: [t0, t1, kicker, value, sub]
const READINGS = [
  [0.25, 3.85, '1 BLOCK = 1 MODULE', 'FOR CAR PARTS', 'not restaurant menus'],
  [4.3, 10.7, 'MASAHIRO HARA · DENSO', '1994', 'more than a barcode, kanji included'],
  [11.3, 15.2, 'FINDER SQUARES', '3 CORNERS', 'where it is, and which way up'],
  [15.8, 19.0, 'ERROR CORRECTION', 'STILL READS', 'dirty or damaged, it still reads'],
  [19.6, 23.9, 'PATENT KEPT, NOT ENFORCED', 'FREE TO USE', 'anyone could use the code'],
  [24.4, 27.15, 'ONCE PHONES COULD SCAN', 'MENUS + PAYMENTS', 'the square went everywhere'],
];
function reading(t) {
  for (const [t0, t1, kicker, value, sub] of READINGS) {
    if (t < t0 || t > t1) continue;
    const a = clamp(Math.min((t - t0) / 0.35, (t1 - t) / 0.35));
    const rise = (1 - eo(clamp((t - t0) / 0.45))) * 18;
    g.save(); g.globalAlpha = a;
    g.textAlign = 'left';
    g.font = '500 30px NotoMono'; g.fillStyle = INK60;
    g.fillText(kicker, 72, 362 + rise);
    g.font = '300 104px NotoSans'; g.fillStyle = INK;
    g.fillText(value, 68, 468 + rise);
    g.fillStyle = ACCENT;
    g.fillRect(72, 494 + rise, 240 * eo(clamp((t - t0) / 0.6)), 6);
    g.font = '400 40px NotoSans'; g.fillStyle = INK60;
    g.fillText(sub, 72, 556 + rise);
    g.restore();
  }
  // source line, small mono, clear of the caption plate
  g.save(); g.globalAlpha = 0.75; g.textAlign = 'right';
  g.font = '400 23px NotoMono'; g.fillStyle = INK60;
  g.fillText('Sources: DENSO WAVE · Japan Patent Office', 1008, 318);
  g.restore();
}

// captions: paper plate inside the safe zone, word reveal with accent current word
let LINES = [], WORDS = {};
const SUB_END = { v1: 3.9, v2: 11.0, v3: 15.5, v4: 19.3, v5: 24.1, v6: 27.2 };
function wrap(words, maxW) {
  const rows = [[]]; let w = 0;
  for (const word of words) {
    const ww = g.measureText(word + ' ').width;
    if (w + ww > maxW && rows[rows.length - 1].length) { rows.push([]); w = 0; }
    rows[rows.length - 1].push(word); w += ww;
  }
  return rows;
}
function captions(t) {
  const L = LINES.find(l => t >= l.t && t < SUB_END[l.id]); if (!L) return;
  const a = clamp(Math.min((t - L.t) / 0.18, (SUB_END[L.id] - t) / 0.18));
  const words = L.text.split(' '), rel = WORDS[L.id] || words.map((_, i) => i * 0.3);
  g.save(); g.globalAlpha = a;
  g.font = '500 46px NotoSans';
  const rows = wrap(words, 880), rowH = 62, plateH = rows.length * rowH + 44;
  const px = 60, py = 1420 - plateH;
  g.fillStyle = 'rgba(251,248,241,0.92)';
  g.beginPath(); g.roundRect(px, py, 960, plateH, 18); g.fill();
  g.fillStyle = ACCENT; g.fillRect(px, py + 18, 6, plateH - 36);
  let wi = 0;
  rows.forEach((row, r) => {
    let x = px + 42; const y = py + 40 + r * rowH + 34;
    for (const word of row) {
      const on = t - L.t >= rel[wi], cur = on && (wi + 1 >= rel.length || t - L.t < rel[wi + 1]);
      g.fillStyle = cur ? ACCENT : on ? INK : 'rgba(28,29,32,0.38)';
      g.fillText(word, x, y);
      x += g.measureText(word + ' ').width; wi++;
    }
  });
  g.restore();
}

window.DUR = DUR;
window.render = function (t) {
  const c = CAM(clamp(t, 0, DUR));
  camera.position.set(c[0], c[1], c[2]);
  camera.lookAt(c[3], c[4], c[5]);
  set.update(t);
  renderer.render(scene, camera);
  g.clearRect(0, 0, W, H);
  reading(t); captions(t);
};

// sound events: material ticks on landings (sampled), designed cues
window.EV = [];
for (const m of MODULES) {
  if (m.tIn > -1 && m.h2 > 0.55) window.EV.push({ t: +(m.tIn + 0.45).toFixed(3), type: m.dark ? 'tick' : 'tok', pan: +(m.wx / 3).toFixed(2) });
}
for (const [t, type] of [[0.2, 'voice'], [3.9, 'voice'], [11.0, 'voice'], [15.5, 'voice'], [19.3, 'voice'], [24.1, 'voice']])
  window.EV.push({ t, type, id: 'v' + (window.EV.filter(e => e.type === 'voice').length + 1) });
window.EV.push(
  { t: 3.7, type: 'whoosh' }, { t: 10.8, type: 'whoosh' },
  { t: 11.45, type: 'ding' }, { t: 11.63, type: 'ding' }, { t: 11.81, type: 'ding' },
  { t: 16.35, type: 'thud' }, { t: 18.15, type: 'chime' },
  { t: 20.6, type: 'puck' }, { t: 24.9, type: 'pop' }, { t: 25.3, type: 'pop' },
  { t: 27.3, type: 'whoosh' }, { t: 29.2, type: 'loop' });
window.EV.sort((a, b) => a.t - b.t);
window.TEXTS = READINGS.flatMap(r => [r[2], r[3], r[4]]);

(async () => {
  LINES = await (await fetch('lines.json')).json();
  WORDS = await (await fetch('voices/words_rel.json')).json();
  await Promise.all([
    document.fonts.load('300 104px NotoSans'), document.fonts.load('500 46px NotoSans'),
    document.fonts.load('400 40px NotoSans'), document.fonts.load('500 30px NotoMono'),
    document.fonts.load('400 23px NotoMono'), document.fonts.load('600 118px NotoSans'),
  ]);
  window.render(0);
  window.READY = true;
})();
