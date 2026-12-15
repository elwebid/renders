// The first email — Silicon Sagas Reel 09. Bauhaus Shapes, portrait 1080x1920.
// Flat Canvas 2D: six role colours on matte paper, construction grid that draws
// then retracts, protagonist teal circle becomes the @, squares stay (machines),
// triangle = send/pivot. No gradients, shadows or rounded rectangles.
import { clamp, lerp, seg, E, snap } from './ease.js';
export const W = 1080, H = 1920, DUR = 30;
const PAPER = '#F8F7F3', PRO = '#0E9F7A', FIELD = '#2138C8', PIVOT = '#F4E04D', SECOND = '#D5DCEE', INK = '#161C3A';
const HOME = 27.90;
const CARDS = [0, 3.55, 6.75, 11.15, 16.05, 19.10, 22.45, 25.60, HOME];
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 3.55, text: 'The first email travelled between two computers side by side.' },
  { id: 'v2', t: 3.55, end: 6.75, text: 'Before that, mail only reached people on the same machine.' },
  { id: 'v3', t: 6.75, end: 11.15, text: 'In 1971, Ray Tomlinson at BBN linked mail to the ARPANET.' },
  { id: 'v4', t: 11.15, end: 16.05, text: 'His test left one PDP-10, crossed the network, and reached its neighbour.' },
  { id: 'v5', t: 16.05, end: 19.10, text: 'He put an at sign between the user and the host machine.' },
  { id: 'v6', t: 19.10, end: 22.45, text: 'He forgot the message. It was probably just test letters.' },
  { id: 'v7', t: 22.45, end: 25.60, text: 'That at sign still sits in every email address today.' },
  { id: 'v8', t: 25.60, end: HOME, text: 'What was your first email address?' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));
function font(g, weight, size, ls = '0px') { g.font = `${weight} ${size}px Archivo`; try { g.letterSpacing = ls; } catch (e) {} }
const tw = (g, s) => g.measureText(s).width;
function fit(g, s, maxW, base, weight = 800) { let size = base; font(g, weight, size, '-2px'); while (tw(g, s) > maxW && size > 30) { size -= 4; font(g, weight, size, '-2px'); } return size; }
function rise(g, s, x, y, size, col, p, weight = 800, align = 'center', ls = '-2px') {
  if (p <= 0) return; font(g, weight, size, ls);
  const w = tw(g, s), x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  g.save(); g.beginPath(); g.rect(x0 - 6, y - size * 1.02, w + 12, size * 1.14); g.clip();
  g.fillStyle = col; g.fillText(s, x0, y + (1 - E(p)) * size * 1.05); g.restore();
}
const label = (g, s, x, y, col, p, size = 36, align = 'center') => rise(g, s, x, y, size, col, p, 700, align, '5px');
function disc(g, x, y, r, col) { if (r <= 0) return; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function rect(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); }
function tri(g, x, y, s, col, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = col; g.beginPath(); g.moveTo(s * .62, 0); g.lineTo(-s * .5, -s * .55); g.lineTo(-s * .5, s * .55); g.closePath(); g.fill(); g.restore(); }
function line(g, x1, y1, x2, y2, col, w = 5) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
function cross(g, x, y, s, col) { line(g, x - s, y, x + s, y, col, 3); line(g, x, y - s, x, y + s, col, 3); }
function grid(g, lt, dur) {
  const p = E(seg(lt, 0, .55)) * (1 - E(seg(lt, dur - .45, dur))); if (p <= 0) return;
  g.save(); g.globalAlpha = .55;
  for (const x of [90, 270, 540, 810, 990]) line(g, x, 340, x, 340 + 880 * p, SECOND, 3);
  for (const y of [360, 620, 880, 1140, 1230]) line(g, 60, y, 60 + 960 * p, y, SECOND, 3);
  g.restore();
}
function atSign(g, x, y, r, p = 1, rot = 0) {
  const rr = r * E(p); if (rr <= 2) return;
  disc(g, x, y, rr, PRO); disc(g, x, y, rr * .68, PAPER);
  font(g, 800, rr * 1.28, '-4px');
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = PRO; g.fillText('@', -tw(g, '@') / 2, rr * .46); g.restore();
  cross(g, x, y, rr * .14, PAPER);
}
const bob = t => Math.sin(2 * Math.PI * t / (30 / 14));
function cardHook(g, t, lt, home) {
  const bp = home ? 1 - .45 * E(seg(lt, 1.0, 2.1)) : .55 + .45 * E(seg(lt, 0, .8));
  grid(g, home ? 0 : lt, home ? 99 : 3.55);
  label(g, 'SILICON SAGAS', 540, 392, INK, bp, 34);
  rise(g, 'THE FIRST', 540, 540, fit(g, 'THE FIRST', 940, 158), INK, bp);
  rise(g, 'EMAIL', 540, 700, fit(g, 'EMAIL', 940, 190), FIELD, clamp(bp * 1.15 - .08));
  const y = 950 + bob(t) * 10;
  rect(g, 118, 838, 150, 150, PIVOT);
  tri(g, 880, 905, 150, FIELD, bob(t) * .12);
  atSign(g, 540, y, 215, bp, bob(t) * .05);
  const a = 2 * Math.PI * t / (30 / 14);
  disc(g, 540 + Math.cos(a) * 300, y + Math.sin(a) * 300, 26, INK);
  rise(g, '1971', 540, 1242, 96, PRO, clamp(bp * 1.2 - .15));
}
function cardSame(g, t, lt) {
  grid(g, lt, 3.2);
  rise(g, 'BEFORE', 540, 480, 120, INK, seg(lt, .05, .5));
  label(g, 'MAIL STAYED HOME', 540, 545, FIELD, seg(lt, .3, .7), 36);
  const p = E(seg(lt, .15, .65));
  rect(g, 540 - 230 * p, 640, 460 * p, 460, FIELD);
  rect(g, 380, 730, 320, 280, PAPER); rect(g, 380, 730, 320, 34, PIVOT);
  const a = lt * 2.4;
  g.strokeStyle = SECOND; g.lineWidth = 5; g.beginPath(); g.arc(540, 885, 95, 0, 7); g.stroke();
  disc(g, 540 + Math.cos(a) * 95, 885 + Math.sin(a) * 95, 30, PRO); cross(g, 540, 885, 16, INK);
  label(g, 'ONE MACHINE', 540, 1195, INK, seg(lt, .6, 1.0), 40);
}
function cardRay(g, t, lt) {
  grid(g, lt, 4.4);
  rect(g, 90, 400, 210, 210, PIVOT);
  rise(g, 'RAY', 345, 540, 150, INK, seg(lt, .05, .5), 800, 'left');
  rise(g, 'TOMLINSON', 90, 700, fit(g, 'TOMLINSON', 900, 138), FIELD, seg(lt, .25, .7), 800, 'left');
  label(g, 'BBN · 1971', 90, 772, INK, seg(lt, .55, .95), 40, 'left');
  const p = E(seg(lt, 1.1, 2.1)), lx = lerp(250, 395, p), rx = lerp(830, 685, p);
  rect(g, lx - 105, 880, 210, 150, SECOND); label(g, 'SNDMSG', lx, 858, INK, seg(lt, .8, 1.1), 38);
  rect(g, rx - 105, 880, 210, 150, SECOND); label(g, 'CPYNET', rx, 858, INK, seg(lt, .8, 1.1), 38);
  disc(g, 540, 955, 30 + 52 * p, PRO); cross(g, 540, 955, 18, PAPER);
  tri(g, 540, 1135, 110, PRO, Math.PI / 2);
  label(g, 'MAIL MEETS THE NETWORK', 540, 1235, INK, seg(lt, 2.2, 2.6), 36);
}
function cardPath(g, t, lt) {
  grid(g, lt, 4.9);
  rise(g, 'SIDE BY SIDE', 540, 472, fit(g, 'SIDE BY SIDE', 940, 118), INK, seg(lt, .05, .5));
  label(g, 'THE LONG WAY ROUND', 540, 532, FIELD, seg(lt, .3, .7), 34);
  rect(g, 90, 880, 300, 280, FIELD); rect(g, 690, 880, 300, 280, PIVOT);
  rect(g, 140, 930, 200, 34, PAPER); rect(g, 740, 930, 200, 34, PAPER);
  label(g, 'PDP-10', 240, 1225, INK, seg(lt, .4, .8), 38);
  label(g, 'PDP-10', 840, 1225, INK, seg(lt, .4, .8), 38);
  const pts = [[240, 880], [240, 700], [420, 600], [660, 600], [840, 700], [840, 880]];
  const segs = []; let total = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i-1][0], pts[i][1] - pts[i-1][1]); segs.push(d); total += d; }
  let remain = E(seg(lt, .7, 3.7)) * total, pos = pts[0];
  for (let i = 1; i < pts.length; i++) {
    const d = segs[i - 1], f = clamp(remain / d);
    const x = lerp(pts[i-1][0], pts[i][0], f), y = lerp(pts[i-1][1], pts[i][1], f);
    if (f > 0) line(g, pts[i-1][0], pts[i-1][1], x, y, PRO, 7);
    pos = [x, y]; remain -= d; if (remain <= 0) break;
  }
  for (const [x, y] of pts.slice(1, -1)) { disc(g, x, y, 34, SECOND); disc(g, x, y, 13, INK); }
  label(g, 'ARPANET', 540, 668, INK, seg(lt, 1.6, 2.0), 34);
  disc(g, pos[0], pos[1], 34, PRO); cross(g, pos[0], pos[1], 14, PAPER);
  if (lt > 3.7) { const rp = seg(lt, 3.7, 4.3); g.strokeStyle = PRO; g.lineWidth = 6; g.beginPath(); g.arc(840, 1020, 40 + 90 * rp, 0, 7); g.stroke(); }
}
function cardAt(g, t, lt) {
  grid(g, lt, 3.05);
  label(g, 'THE ADDRESS', 540, 455, FIELD, seg(lt, .05, .45), 38);
  line(g, 70, 830, 70 + 940 * E(seg(lt, .1, .7)), 830, INK, 4);
  line(g, 70, 640, 70 + 940 * E(seg(lt, .2, .8)), 640, SECOND, 3);
  rise(g, 'USER', 255, 825, 118, INK, seg(lt, .35, .8));
  rise(g, 'HOST', 825, 825, 118, FIELD, seg(lt, .55, 1.0));
  atSign(g, 540, lerp(430, 735, E(seg(lt, .9, 1.5))), 105, 1);
  label(g, 'AT', 540, 945, PRO, seg(lt, 1.5, 1.9), 44);
  label(g, 'ON THE KEYBOARD · IN NO NAME', 540, 1085, INK, seg(lt, 1.8, 2.2), 34);
  tri(g, 540, 1175, 84, PIVOT, Math.PI / 2);
}
function cardForgot(g, t, lt) {
  grid(g, lt, 3.35);
  rise(g, 'THE MESSAGE?', 540, 500, fit(g, 'THE MESSAGE?', 940, 112), INK, seg(lt, .05, .5));
  const keys = 'QWERTYUIOP';
  for (let i = 0; i < 10; i++) {
    const p = E(seg(lt, .5 + i * .13, .82 + i * .13)), x = 70 + i * 96, y = 700 - (1 - p) * 60;
    if (p > 0) { rect(g, x, y, 84, 110, i % 2 ? SECOND : PIVOT); font(g, 800, 52); g.fillStyle = INK; g.fillText(keys[i], x + 42 - tw(g, keys[i]) / 2, y + 74); }
  }
  label(g, 'TEST LETTERS, PROBABLY', 540, 915, FIELD, seg(lt, 1.9, 2.3), 36);
  rise(g, '?', 540, 1150, 230, PRO, seg(lt, 1.85, 2.3));
  label(g, 'HE FORGOT IT', 540, 1235, INK, seg(lt, 2.4, 2.8), 40);
}
function cardToday(g, t, lt) {
  grid(g, lt, 3.15);
  label(g, 'STILL THERE TODAY', 540, 470, FIELD, seg(lt, .05, .45), 38);
  line(g, 70, 800, 70 + 940 * E(seg(lt, .15, .8)), 800, INK, 4);
  rise(g, 'you', 250, 790, 140, INK, seg(lt, .35, .8));
  atSign(g, 478, 725, 88, seg(lt, .8, 1.25));
  rise(g, 'host', 745, 790, 140, FIELD, seg(lt, 1.1, 1.55));
  for (let i = 0; i < 5; i++) atSign(g, 250 + i * 145, 1010, 52, seg(lt, 1.6 + i * .16, 2.0 + i * .16));
  label(g, 'EVERY EMAIL ADDRESS', 540, 1175, INK, seg(lt, 2.2, 2.6), 40);
}
function cardQuestion(g, t, lt) {
  grid(g, lt, 2.3);
  rise(g, 'WHAT WAS', 540, 540, 132, INK, seg(lt, .05, .5));
  rise(g, 'YOUR FIRST', 540, 690, 132, FIELD, seg(lt, .25, .7));
  rise(g, 'EMAIL ADDRESS?', 540, 840, fit(g, 'EMAIL ADDRESS?', 940, 132), INK, seg(lt, .45, .9));
  atSign(g, 540, 1065 + bob(t) * 8, 110, seg(lt, .7, 1.15), bob(t) * .05);
  tri(g, 855, 1065, 120, PIVOT, 0); rect(g, 140, 990, 150, 150, SECOND);
}
const DRAW = [cardHook, cardSame, cardRay, cardPath, cardAt, cardForgot, cardToday, cardQuestion, (g, t, lt) => cardHook(g, t, lt, true)];
function cardAtTime(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c) i = j; }); return i; }
function pattern(g, t) {
  const off = 46 * bob(t); // exact-period sway: loop-safe
  for (let row = 0; row < 2; row++) {
    const y = row === 0 ? 105 : 1610, dir = row === 0 ? 1 : -1;
    for (let i = -1; i < 8; i++) {
      const x = i * 180 + dir * off, k = ((i + row * 3) % 4 + 4) % 4;
      if (k === 0) disc(g, x, y, 42, SECOND);
      else if (k === 1) rect(g, x - 42, y - 42, 84, 84, PIVOT);
      else if (k === 2) tri(g, x, y, 95, SECOND, dir > 0 ? 0 : Math.PI);
      else disc(g, x, y, 26, PRO);
    }
  }
  const shown = t >= HOME ? 0 : Math.min(cardAtTime(t), 7);
  for (let i = 0; i < 8; i++) rect(g, 64 + i * 62, 352, 46, i === shown ? 12 : 6, i === shown ? PRO : SECOND);
  label(g, `${String(shown + 1).padStart(2, '0')} / 08`, 1016, 368, INK, 1, 30, 'right');
}
function drawCard(g, t, idx) { rect(g, 0, 0, W, H, PAPER); pattern(g, t); DRAW[idx](g, t, t - CARDS[idx]); }
function drawCue(g, t) {
  const cue = CUES.find(c => t >= c.t - .05 && t < c.end);
  rect(g, 36, 1272, 1008, 156, '#FFFFFF');
  g.strokeStyle = INK; g.lineWidth = 2.5; g.strokeRect(37.25, 1273.25, 1005.5, 153.5);
  rect(g, 36, 1272, 14, 156, PRO);
  if (!cue) return;
  const words = cue.text.split(' '), times = WORDS[cue.id] || words.map((_, i) => i * .3);
  font(g, 700, 42);
  const lines = []; let cur = [];
  for (const w of words) { if (tw(g, [...cur, w].join(' ')) > 920 && cur.length) { lines.push(cur); cur = [w]; } else cur.push(w); }
  if (cur.length) lines.push(cur);
  let idx = 0;
  lines.forEach((lineWords, li) => {
    let x = 84; const y = lines.length === 1 ? 1366 : 1338 + li * 56;
    for (const w of lineWords) {
      const p = snap(t, cue.t + (times[idx] ?? idx * .3) + .12, .12);
      if (p > 0) { g.save(); g.globalAlpha = p; g.fillStyle = INK; g.fillText(w, x, y + (1 - p) * 14); g.restore(); }
      x += tw(g, w + ' '); idx++;
    }
  });
}
export function renderFilm(g, t, opt = {}) {
  g.setTransform(1, 0, 0, 1, 0, 0); rect(g, 0, 0, W, H, PAPER); g.textBaseline = 'alphabetic';
  const idx = cardAtTime(t), p = idx === 0 ? 1 : seg(t, CARDS[idx], CARDS[idx] + .42);
  if (p < 1 && idx > 0) {
    drawCard(g, t, idx - 1);
    const bands = 8, bh = H / bands;
    for (let b = 0; b < bands; b++) {
      g.save(); g.beginPath(); g.rect(0, b * bh, W, bh); g.clip();
      g.translate((b % 2 ? 1 : -1) * (1 - E(p)) * W, 0); drawCard(g, t, idx); g.restore();
    }
  } else drawCard(g, t, idx);
  if (!opt.nosub) drawCue(g, t);
}
export function buildEvents() {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  CARDS.slice(1).forEach(c => { add(c, 'slide', { g: .5 }); add(c + .42, 'hit', { g: .8 }); });
  add(11.85, 'slide', { g: .9 });
  for (let i = 0; i < 5; i++) add(12.25 + i * .55, 'tick', { g: .45, n: i * 2 });
  add(14.85, 'ding', { g: .85 }); add(17.55, 'hit', { g: .9 });
  for (let i = 0; i < 10; i++) add(19.92 + i * .13, 'key', { g: .6 });
  add(8.85, 'pop', { g: .7, n: 6 });
  for (let i = 0; i < 5; i++) add(24.45 + i * .16, 'pop', { g: .5, n: i * 2 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
