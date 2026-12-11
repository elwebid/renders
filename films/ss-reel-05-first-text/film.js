// The first text message — Silicon Sagas Reel 05. Swiss Motion Graphics, portrait 1080x1920.
// Every coordinate is on the grid; every motion is snap (precise ease) or lin (linear).
// The only exception: the red message square, which travels linearly down the route.
import { clamp, lerp, seg, E, snap, lin, steps, track, E8, E16, BEAT, BAR } from './ease.js';

export const W = 1080, H = 1920, DUR = 30;
export const C = {
  page: '#EAE9E5', paper: '#FFFFFF', ink: '#111111', red: '#E30613',
  grid: '#CFCEC9', pgrid: '#E2E1DC', mute: '#77766F',
};
// ---------- frame grid: 12 columns, margin 55, gutter 14, column 68 ----------
const FM = 55, FG = 14, FC = 68;
export const fx = i => FM + i * (FC + FG);
const RX = fx(11) + FC; // 1025, right edge of the text column
// ---------- safe zone: top 15% (288) / bottom 25% (1440) clear ----------
const TOP = 288, BOT = 1440;

// ---------- shots ----------
const WIPE = 0.25;
const T = {
  cover: 0, date: 3.2, type: 7.9, route: 10.3, phone: 13.8,
  pager: 20.0, nokia: 23.5, question: 26.2, home: 29.0,
};
const TYPE0 = 7.9, TYPE1 = 9.47;          // typing letters land 7.9–9.47
const ROUTE0 = 10.3, ROUTE1 = 13.6;       // red square travels 10.3–13.6
const KNIFE = 20.5, SMS_IN = 21.0;        // pager knife cut, SMS snap
const BEEP = 24.82;                       // Nokia beep (word time of "beep")

let S = null, WORDS = {}, LINES = [];
export function setScore(s) { S = s; }
export function setWords(w) { WORDS = w || {}; }
// subtitle cues: {id, t, end, small, big} — small = first sentence (grey lead-in),
// big = the rest (bold statement), word-revealed on whisper times.
const CUES = [
  { id: 'v1', t: 0.200, end: 3.2, small: '', big: 'The first text message was a Christmas card.' },
  { id: 'v2a', t: 2.533, end: 7.9, small: 'On the third of December, 1992,', big: 'engineer Neil Papworth sat at a computer in Newbury' },
  { id: 'v2b', t: 7.9, end: 10.3, small: 'and typed in two words:', big: '' },
  { id: 'v3', t: 10.287, end: 13.8, small: '', big: 'It reached Richard Jarvis at the Christmas party.' },
  { id: 'v4', t: 12.847, end: 17.747, small: 'He read it on an Orbitel 901,', big: 'a phone of more than two kilos that could not reply.' },
  { id: 'v5', t: 17.747, end: 20.277, small: '', big: 'Vodafone built texting as a better pager.' },
  { id: 'v6', t: 20.277, end: 22.795, small: '', big: 'Nobody guessed it would become how the world talks.' },
  { id: 'v7', t: 22.795, end: 26.276, small: 'A year later,', big: 'Nokia added texting, with a beep for every message.' },
];
export function setLines(lines, dur) { LINES = lines; }
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: (c.small ? c.small + ' ' : '') + c.big }))
  .concat([{ t0: 26.276, t1: 29.0, text: 'What was the first text you ever sent, and who was it to?' }]);

// ======================================================================
function font(g, weight, size, fam = 'Archivo') {
  g.font = `${weight} ${size}px ${fam}`;
  g.letterSpacing = size >= 90 ? `${(-size * 0.022).toFixed(1)}px` : '0px';
}
const textW = (g, s) => g.measureText(s).width;
// a run of text that snaps in from below the baseline (p: 0→1 enters; q: 0→1 flips away upward)
function revealText(g, s, x, y, size, p, q = 0) {
  if (p <= 0 || q >= 1) return;
  const w = textW(g, s) + size * .1;
  g.save(); g.beginPath(); g.rect(x - 2, y - size * 1.02, w + 4, size * 1.30); g.clip();
  g.fillText(s, x, y + (1 - p) * size * 1.05 - q * size * 1.3);
  g.restore();
}
function wordTimes(cue) {
  const w = WORDS[cue.id];
  if (w) return w.map(x => cue.t + x);
  const n = (cue.small ? cue.small.split(' ').length : 0) + cue.big.split(' ').length;
  return Array.from({ length: n }, (_, i) => cue.t + i * .26);
}
function wrapWords(g, text, maxW) {
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (textW(g, t) > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}
// subtitle zone: small lead-in at y 1300, bold statement (≤2 lines) at 1356 / 1408
function drawCue(g, cue, t) {
  if (!cue || t < cue.t - .1 || t > cue.end + .2) return;
  const ts = wordTimes(cue), q = snap(t, cue.end, E8);
  let i = 0, cx = fx(0);
  if (cue.small) {
    font(g, 500, 28); g.fillStyle = C.mute;
    for (const wd of cue.small.split(' ')) { revealText(g, wd, cx, 1300, 28, snap(t, ts[i] + E16, E16), q); cx += textW(g, wd + ' '); i++; }
  }
  if (!cue.big) return;
  font(g, 700, 40); g.fillStyle = C.ink;
  const lines = wrapWords(g, cue.big, RX - fx(0));
  const bg = cue.big.split(' ');
  let k = 0;
  for (let li = 0; li < lines.length; li++) {
    cx = fx(0);
    for (const wd of lines[li].split(' ')) { revealText(g, wd, cx, 1356 + li * 52, 40, snap(t, ts[i] + E16, E16), q); cx += textW(g, wd + ' '); i++; k++; }
  }
}
function cueAt(t) { return CUES.find(c => t >= c.t - .1 && t <= c.end + .2) || null; }

// caption row: 1 px rule + small medium notes (26 px)
function captionRow(g, a, b) {
  g.fillStyle = C.ink; g.fillRect(fx(0), 330, RX - fx(0), 1);
  font(g, 500, 26); g.fillStyle = C.ink;
  g.fillText(a, fx(0), 372);
  const bw = textW(g, b); g.fillText(b, RX - bw, 372);
}
// faint column grid (cover + date shots only — the grid being built)
function drawGrid(g) {
  g.strokeStyle = C.pgrid; g.lineWidth = 1; g.beginPath();
  for (let i = 0; i <= 12; i++) { const x = i === 12 ? RX : fx(i); g.moveTo(x + .5, TOP); g.lineTo(x + .5, BOT); }
  g.stroke();
}
// the sliding red square on the cover rule: 2 s triangle wave, same phase at t=0 and t=30
export function squareX(t) {
  const u = t % 2, x = u < 1 ? u : 2 - u;
  return lerp(fx(0), RX - 36, x);
}

// ======================================================================
// S0 — cover. Complete at t=0 (the loop state): title, rule, square already in motion.
function drawCover(g, t) {
  drawGrid(g);
  captionRow(g, 'THE FIRST TEXT MESSAGE', '3 DECEMBER 1992');
  font(g, 800, 150); g.fillStyle = C.ink;
  g.fillText('MERRY', fx(0), 580);
  g.fillText('CHRISTMAS', fx(0), 730);
  g.fillStyle = C.red; g.fillRect(fx(0), 790, RX - fx(0), 6);
  g.fillRect(squareX(t), 772, 36, 36);
  drawCue(g, cueAt(t), t);
}

// S1 — date. Giant "1992" climbs in 4 eased steps; notes underneath.
function drawDate(g, t) {
  drawGrid(g);
  captionRow(g, '3 DECEMBER 1992', 'NEWBURY · ENGLAND');
  const h = 400 * 0.72;
  g.save(); g.beginPath(); g.rect(0, 880 - h - 40, 1100, h + 40); g.clip();
  font(g, 700, 400); g.fillStyle = C.ink;
  const lsb = -g.measureText('1992').actualBoundingBoxLeft;
  const up = steps(t, T.date, T.date + 1.0, 4);
  g.fillText('1992', fx(0) - lsb, 880 + (1 - up) * (h + 40));
  g.restore();
  font(g, 700, 72); g.fillStyle = C.ink;
  revealText(g, '3 DECEMBER', fx(0), 990, 72, snap(t, T.date + 1.0, E8));
  g.fillStyle = C.ink; g.fillRect(fx(0), 1080, RX - fx(0), 1);
  font(g, 500, 28);
  ['Neil Papworth · 22', 'test engineer · Sema Group', 'Newbury, Berkshire · Vodafone UK']
    .forEach((s, i) => revealText(g, s, fx(0), 1120 + i * 36, 28, snap(t, T.date + 1.25 + i * E16, E16)));
  drawCue(g, cueAt(t), t);
}

// S2 — typing. Black terminal card; "MERRY CHRISTMAS" typed letter by letter in red.
const TYPED = 'MERRY CHRISTMAS';
function typeLetters(t) {
  const n = TYPED.length, out = [];
  for (let i = 0; i < n; i++) {
    const lt = TYPE0 + (i / n) * (TYPE1 - TYPE0);
    if (t >= lt) out.push(TYPED[i]);
  }
  return out.join('');
}
function drawTyping(g, t) {
  captionRow(g, 'SENT FROM A COMPUTER', '1992');
  g.fillStyle = C.paper; g.fillRect(fx(0), 420, RX - fx(0), 640);
  g.strokeStyle = C.ink; g.lineWidth = 3; g.strokeRect(fx(0) + 1.5, 421.5, RX - fx(0) - 3, 637);
  g.fillStyle = C.ink; g.fillRect(fx(0) + 20, 440, RX - fx(0) - 40, 600);
  const shown = typeLetters(t);
  font(g, 800, 120); g.fillStyle = C.red;
  const m = shown.slice(0, 5), c = shown.slice(6);
  g.fillText('>', fx(0) + 45, 700);
  g.fillText(m, fx(0) + 135, 700);
  g.fillText(c, fx(0) + 135, 840);
  // cursor block after the last letter, blinking
  if (t >= TYPE0 && t < 10.3 && Math.floor(t * 2) % 2 === 0) {
    const onFirst = shown.length <= 5, lx = fx(0) + 135 + textW(g, onFirst ? m : c), ly = onFirst ? 700 : 840;
    g.fillRect(lx + 8, ly - 96, 62, 110);
  }
  font(g, 500, 30); g.fillStyle = C.ink;
  revealText(g, 'phones then could not send texts', fx(0), 1130, 30, snap(t, T.type + 0.5, E8));
  drawCue(g, cueAt(t), t);
}

// S3a — route. The red square travels linearly down the route line (the exception).
const STOPS = [
  { y: 460, name: 'COMPUTER', sub: 'Newbury · Sema Group', side: 1 },
  { y: 700, name: 'VODAFONE', sub: 'network', side: -1 },
  { y: 940, name: 'CHRISTMAS PARTY', sub: 'Richard Jarvis', side: 1 },
  { y: 1180, name: 'ORBITEL 901', sub: 'the phone', side: -1 },
];
function drawRoute(g, t) {
  captionRow(g, 'THE MESSAGE TRAVELS', 'VODAFONE NETWORK');
  const X = 540;
  g.fillStyle = C.ink; g.fillRect(X - 1, 440, 2, 760);
  for (const s of STOPS) {
    const p = snap(t, T.route + 0.25 + (s.y - 460) / 720 * 0.5, E8);
    if (p <= 0) continue;
    g.fillStyle = C.ink; g.fillRect(X - 12, s.y - 12, 24, 24);
    font(g, 700, 36);
    if (s.side === 1) { g.fillText(s.name, X + 40, s.y - 2); font(g, 500, 24); g.fillStyle = C.mute; g.fillText(s.sub, X + 40, s.y + 30); }
    else { const w = textW(g, s.name); g.fillText(s.name, X - 40 - w, s.y - 2); font(g, 500, 24); g.fillStyle = C.mute; const w2 = textW(g, s.sub); g.fillText(s.sub, X - 40 - w2, s.y + 30); }
  }
  const dy = lerp(460, 1180, lin(t, ROUTE0, ROUTE1));
  g.fillStyle = C.red; g.fillRect(X - 20, dy - 20, 40, 40);
  drawCue(g, cueAt(t), t);
}

// S3b — phone. Flat Orbitel 901, drawn in black/white with a red screen message.
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
function drawPhone(g, t) {
  captionRow(g, 'ORBITEL 901', 'RECEIVED · 3 DEC 1992');
  font(g, 700, 76); g.fillStyle = C.ink;
  revealText(g, 'ORBITEL', fx(0), 560, 76, snap(t, T.phone + 0.25, E8));
  font(g, 700, 190);
  revealText(g, '901', fx(0), 780, 190, snap(t, T.phone + 0.5, E8));
  font(g, 700, 36); g.fillStyle = C.red;
  revealText(g, 'MORE THAN', fx(0), 880, 36, snap(t, T.phone + 0.75, E8));
  revealText(g, 'TWO KILOS', fx(0), 930, 36, snap(t, T.phone + 0.875, E8));
  font(g, 700, 36); g.fillStyle = C.ink;
  revealText(g, 'COULD NOT REPLY', fx(0), 990, 36, snap(t, T.phone + 1.0, E8));
  // phone body (snaps in as one block)
  const pin = snap(t, T.phone, E8);
  if (pin > 0) {
    g.save(); g.beginPath(); g.rect(600, 300, 400, 940); g.clip();   // clip includes the antenna (y 300-384)
    g.translate(0, (1 - pin) * 860);
    g.fillStyle = C.ink; g.fillRect(616, 320, 16, 64);            // antenna (left corner: clear of the caption text)
    g.fillStyle = C.paper; g.fillRect(600, 380, 400, 860);        // body
    g.strokeStyle = C.ink; g.lineWidth = 4; g.strokeRect(602, 382, 396, 856);
    g.fillStyle = C.red; g.fillRect(964, 396, 16, 16);            // received LED
    g.fillStyle = C.ink; g.fillRect(630, 420, 340, 220);          // screen
    g.fillStyle = C.red; font(g, 800, 44);
    g.fillText('MERRY', 660, 520); g.fillText('CHRISTMAS', 660, 580);
    g.fillStyle = C.ink; g.fillRect(760, 660, 80, 12);            // earpiece
    KEYS.forEach((k, i) => {                                        // keypad 3×4
      const cx = 640 + (i % 3) * 104, cy = 700 + Math.floor(i / 3) * 84;
      g.strokeStyle = C.ink; g.lineWidth = 2; g.strokeRect(cx, cy, 84, 64);
      font(g, 500, 40); g.fillStyle = C.ink;
      g.fillText(k, cx + 42 - textW(g, k) / 2, cy + 46);
    });
    g.restore();
  }
  drawCue(g, cueAt(t), t);
}

// S4 — pager cut. Knife line crosses PAGER; it collapses; SMS snaps in red.
function drawPager(g, t) {
  captionRow(g, 'VODAFONE', 'SMS');
  font(g, 800, 190); g.fillStyle = C.ink;
  const mid = 700 - 190 * 0.36;
  if (t < KNIFE + 0.375) {
    const collapse = 1 - snap(t, KNIFE + 0.125, E8);
    g.save(); g.translate(0, mid); g.scale(1, Math.max(.001, collapse)); g.translate(0, -mid);
    g.fillText('PAGER', fx(0), 700);
    g.restore();
    if (t > KNIFE - E16 && t < KNIFE + 0.125) {
      g.fillStyle = C.ink; g.fillRect(fx(0), mid - 1, (RX - fx(0)) * lin(t, KNIFE - E16, KNIFE), 2);
    }
  }
  if (t >= SMS_IN) {
    font(g, 800, 260); g.fillStyle = C.red;
    const p = snap(t, SMS_IN + E8, E8);
    g.save(); g.beginPath(); g.rect(fx(0) - 2, 700 - 260 * 1.02, 700, 260 * 1.30); g.clip();
    g.fillText('SMS', fx(0), 700 + (1 - p) * 260 * 1.05);
    g.restore();
  }
  drawCue(g, cueAt(t), t);
}

// S5 — Nokia. "1993" + "NOKIA" + a row of bars; one bar flashes red with the beep.
function drawNokia(g, t) {
  captionRow(g, 'NOKIA', '1993');
  font(g, 700, 300); g.fillStyle = C.ink;
  revealText(g, '1993', fx(0), 620, 300, snap(t, T.nokia + 0.25, E8));
  font(g, 800, 120);
  revealText(g, 'NOKIA', fx(0), 780, 120, snap(t, T.nokia + 0.5, E8));
  const base = 1120;
  S.bars.forEach((h, i) => {
    const pin = snap(t, T.nokia + 0.75 + i * 0.05, E16);
    if (pin <= 0) return;
    const x = fx(0) + i * 110, isBeep = i === 3;
    g.fillStyle = (isBeep && t >= BEEP) ? C.red : C.ink;
    g.fillRect(x, base - h * pin, 96, h * pin);
    if (isBeep && t >= BEEP) {   // beep ring spreads from the red bar
      const p = seg(t, BEEP, BEEP + 0.5);
      if (p > 0 && p < 1) {
        g.strokeStyle = C.red; g.lineWidth = 8 * (1 - p);
        g.beginPath(); g.arc(x + 48, base - h, 20 + 130 * E(p), 0, Math.PI * 2); g.stroke();
      }
    }
  });
  font(g, 500, 30); g.fillStyle = C.ink;
  revealText(g, 'texting on Nokia phones', fx(0), 1200, 30, snap(t, T.nokia + 1.0, E8));
  revealText(g, 'a beep for every message', fx(0), 1240, 30, snap(t, T.nokia + 1.125, E8));
  drawCue(g, cueAt(t), t);
}

// S6 — question. The closing question as the end card, word-revealed on voice times.
const QLINES = ['What was the first', 'text you ever sent,', 'and who was it to?'];
function drawQuestion(g, t) {
  captionRow(g, 'SILICON SAGAS', '1992 · TODAY');
  g.fillStyle = C.red; g.fillRect(fx(0), 420, RX - fx(0), 6);
  const w = WORDS.v8 || [];
  let i = 0;
  font(g, 700, 76); g.fillStyle = C.ink;
  QLINES.forEach((line, li) => {
    let cx = fx(0);
    for (const wd of line.split(' ')) {
      const wt = w[i] != null ? 26.276 + w[i] : 26.276 + i * .26;
      revealText(g, wd, cx, 560 + li * 100, 76, snap(t, wt + E16, E16));
      cx += textW(g, wd + ' '); i++;
    }
  });
  g.fillStyle = C.red; g.fillRect(fx(0), 880, 20, 20);
  font(g, 500, 34); g.fillStyle = C.ink;
  revealText(g, 'SILICON SAGAS', fx(0) + 36, 900, 34, snap(t, T.question + 1.0, E8));
}

// ======================================================================
const SHOTS = [
  { t0: T.cover, draw: drawCover }, { t0: T.date, draw: drawDate },
  { t0: T.type, draw: drawTyping }, { t0: T.route, draw: drawRoute },
  { t0: T.phone, draw: drawPhone }, { t0: T.pager, draw: drawPager },
  { t0: T.nokia, draw: drawNokia }, { t0: T.question, draw: drawQuestion },
  { t0: T.home, draw: drawCover },
];
export function renderFilm(g, t, opt = {}) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
  g.textBaseline = 'alphabetic';
  let idx = 0;
  for (let i = 0; i < SHOTS.length; i++) if (t >= SHOTS[i].t0) idx = i;
  if (idx > 0 && t < SHOTS[idx].t0 + WIPE) {
    SHOTS[idx - 1].draw(g, t);
    const p = snap(t, SHOTS[idx].t0 + WIPE, WIPE);
    g.save(); g.beginPath(); g.rect(0, H * (1 - p), W, H * p); g.clip();
    SHOTS[idx].draw(g, t);
    g.restore();
  } else {
    SHOTS[idx].draw(g, t);
  }
}

// ======================================================================
// sound events (foley), exported by events.mjs for mix.py
export function buildEvents() {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  for (let i = 0; i < 4; i++) add(T.date + i * 0.25, 'thunk', { g: .45 + .15 * (i === 3) });   // "1992" steps
  for (let i = 0; i < TYPED.length; i++) if (TYPED[i] !== ' ') add(TYPE0 + (i / TYPED.length) * (TYPE1 - TYPE0), 'clack', { g: .7 }); // typed letters
  [T.date, T.type, T.route, T.phone, T.pager, T.nokia, T.question].forEach(t0 => add(t0, 'slide', { g: .5 })); // wipes
  add(T.phone, 'thump', { g: 1 });                                   // phone lands
  add(KNIFE, 'knife', { g: .8 });                                    // pager cut
  add(SMS_IN, 'snap', { g: .6 });                                    // SMS snaps in
  add(BEEP, 'beep', { g: 1 });                                       // Nokia beep
  add(T.home, 'swish', { g: .6, d: 0.25 });                          // wipe home
  add(T.question, 'clack', { g: .7 });                               // question card
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
