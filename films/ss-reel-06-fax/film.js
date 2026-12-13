// The fax machine — Silicon Sagas Reel 06. Instruction Manual Art, portrait 1080x1920.
// One sheet, six steps, camera tilts down the page; yellow = the new part in each step.
// On the page only numbers; subtitles carry the words.
import { PAL, makeView, box, cyl, poly3, planeArrow, dashed, cross, tick, roundRect, clickMark, setLW } from './iso.js';
import { paper, stepNum, partsBox, magnifier } from './page.js';

export const W = 1080, H = 1920, DUR = 30;
setLW(4.2);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ease = x => x * x * (3 - 2 * x);
const tri = t => { const u = t % 2; return u < 1 ? u : 2 - u; }; // 2 s triangle, same phase at t=0 and t=30

const T = { cover: 0, scan: 2.6, sign: 7.85, office: 13.35, email: 17.05, japan: 20.4, stamp: 25.0, home: 29.0 };
const HANDSHAKE = 14.3, STAMP_AT = 25.55;

let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
const CUES = [
  { id: 'v1', t: 0.2, end: 2.6, text: 'The fax machine is older than the telephone.' },
  { id: 'v2', t: 2.72, end: 7.85, text: 'In 1843, Alexander Bain patented a machine that copied a page line by line by wire.' },
  { id: 'v3', t: 7.96, end: 13.35, text: "In 1865, Caselli's pantelegraph carried signatures between Paris and Lyon for bankers." },
  { id: 'v4', t: 13.45, end: 17.05, text: 'By the 1980s, fax machines sat in offices everywhere.' },
  { id: 'v5', t: 17.14, end: 20.4, text: 'Email was supposed to finish them off. It never quite did.' },
  { id: 'v6', t: 20.47, end: 25.0, text: 'In Japan, nearly four in ten workers still fax, and seven in ten public schools.' },
  { id: 'v7', t: 25.08, end: 26.57, text: 'A stamped page is proof.' },
  { id: 'v8', t: 26.57, end: 29.0, text: 'When did you last send a fax, and what was on it?' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));

function font(g, weight, size) { g.font = `${weight} ${size}px Archivo`; }
const textW = (g, s) => g.measureText(s).width;

// ---------- subtitles: paper slip, yellow bar, word reveal on whisper times ----------
function drawSubs(g, t) {
  const cue = CUES.find(c => t >= c.t && t < c.end + 0.15);
  if (!cue) return;
  const p = ease(seg(t, cue.t, cue.t + 0.2)) * (1 - ease(seg(t, cue.end, cue.end + 0.15)));
  if (p <= 0) return;
  g.save(); g.globalAlpha = p;
  const y = 1280 + (1 - p) * 8;
  g.fillStyle = 'rgba(90,80,60,0.18)'; g.fillRect(63, y + 8, 954, 150);
  g.fillStyle = '#FFFFFF'; g.fillRect(55, y, 954, 150);
  g.strokeStyle = PAL.ink; g.lineWidth = 3; g.strokeRect(55, y, 954, 150);
  g.fillStyle = '#F2C230'; g.fillRect(55, y, 14, 150);
  font(g, 600, 42); g.fillStyle = PAL.ink; g.textBaseline = 'alphabetic';
  const words = cue.text.split(' '), ts = WORDS[cue.id] || words.map((_, i) => i * 0.28);
  const lines = []; let cur = [];
  for (const w of words) {
    if (textW(g, [...cur, w].join(' ')) > 880 && cur.length) { lines.push(cur); cur = [w]; } else cur.push(w);
  }
  if (cur.length) lines.push(cur);
  let i = 0;
  lines.slice(0, 2).forEach((ln, li) => {
    let x = 100;
    for (const w of ln) {
      const wt = cue.t + (ts[i] ?? i * 0.28);
      if (t >= wt) g.fillText(w, x, y + 62 + li * 54);
      x += textW(g, w + ' '); i++;
    }
  });
  g.restore();
}

// ---------- shared drawings ----------
function header(g, n, year, yearSize = 96) {
  stepNum(g, n, 70, 485, 170);
  if (year) {
    font(g, 800, yearSize); g.fillStyle = PAL.ink; g.textBaseline = 'alphabetic';
    g.fillText(year, 1010 - textW(g, year), 470);
  }
  g.strokeStyle = PAL.ink; g.lineWidth = 3; g.setLineDash([2, 10]); g.lineCap = 'round';
  g.beginPath(); g.moveTo(70, 525); g.lineTo(1010, 525); g.stroke(); g.setLineDash([]);
}
function line3(g, v, a, b, w = 3, col = PAL.ink) {
  const p = v.P(a), q = v.P(b);
  g.save(); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round';
  g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); g.restore();
}
// isometric fax machine centred at (cx, cy); pageOut 0..1 = printed page emerging at the front
function faxMachine(g, cx, cy, s, o = {}) {
  const v = makeView({ cx, cy, s });
  const pageIn = o.pageIn ?? 1, pageOut = o.pageOut ?? 0;
  // input page standing at the back, yellow while it is the new part
  if (pageIn > 0) {
    const h = 34 * pageIn;
    box(v, [-26, 15, -24], [26, 15 + h, -21.5], o.yellowIn ? PAL.neu : PAL.part, { bias: -2 });
    for (let i = 0; i < 4; i++) {
      const y = 15 + h - 6 - i * 7;
      if (y > 18) poly3(v, [[-19, y, -21.4], [19 - (i % 2) * 9, y, -21.4], [19 - (i % 2) * 9, y - 1.6, -21.4], [-19, y - 1.6, -21.4]], PAL.grey2, { lw: 0, bias: 3 });
    }
  }
  box(v, [-40, 0, -28], [40, 15, 28], PAL.part);                       // body
  box(v, [-40, 15, -28], [40, 18, 10], PAL.part, { bias: 1 });          // top deck
  box(v, [-34, 18, -22], [-6, 20, -6], PAL.metal, { bias: 2 });        // display plate
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++)              // keypad
    box(v, [8 + c * 10, 18, -20 + r * 9], [15 + c * 10, 20.5, -13 + r * 9], PAL.metal, { bias: 2 });
  cyl(v, [-38, 21, 16], [-8, 21, 16], 4.5, PAL.part, { bias: 3 });      // handset bar
  cyl(v, [-40, 18, 16], [-34, 24, 16], 6, PAL.part, { bias: 3 });
  cyl(v, [-14, 18, 16], [-8, 24, 16], 6, PAL.part, { bias: 3 });
  if (pageOut > 0) {                                                     // printed page at the front
    const d = 30 * pageOut;
    box(v, [-26, 2, 28], [26, 5, 28 + d], o.yellowOut ? PAL.neu : PAL.part, { bias: 4 });
    for (let i = 0; i < 3; i++) {
      const z = 34 + i * 8;
      if (z < 26 + d) poly3(v, [[-19, 5.2, z], [15 - i * 6, 5.2, z], [15 - i * 6, 5.2, z + 2], [-19, 5.2, z + 2]], PAL.grey2, { lw: 0, bias: 5 });
    }
  }
  v.flush(g);
  return v;
}
// rotary telephone, smaller, for the cover comparison
function telephone(g, cx, cy, s) {
  const v = makeView({ cx, cy, s });
  box(v, [-26, 0, -20], [26, 10, 20], PAL.part);
  box(v, [-20, 10, -14], [20, 16, 6], PAL.part, { bias: 1 });
  cyl(v, [0, 15, 8], [0, 18, 8], 11, PAL.metal, { bias: 2 });           // dial
  cyl(v, [-24, 20, -8], [24, 20, -8], 4, PAL.part, { bias: 3 });        // handset
  cyl(v, [-26, 16, -8], [-19, 23, -8], 6.5, PAL.part, { bias: 3 });
  cyl(v, [19, 16, -8], [26, 23, -8], 6.5, PAL.part, { bias: 3 });
  v.flush(g);
}
// a page lying flat in iso, with text lines; reveal 0..1 draws lines top to bottom, scan bar at reveal
function flatPage(g, cx, cy, s, reveal, o = {}) {
  const v = makeView({ cx, cy, s });
  poly3(v, [[-30, 0, -42], [30, 0, -42], [30, 0, 42], [-30, 0, 42]], '#FFFFFF', { lw: 4 });
  const n = o.lines ?? 9;
  for (let i = 0; i < n; i++) {
    const z = -32 + i * 8, p = clamp(reveal * n - i);
    if (p <= 0) continue;
    const x1 = lerp(-22, 22 - (i % 3) * 8, p);
    poly3(v, [[-22, 0.3, z], [x1, 0.3, z], [x1, 0.3, z + 2.4], [-22, 0.3, z + 2.4]], PAL.grey3, { lw: 0, bias: 1, layer: 1 });
  }
  if (o.scan && reveal > 0 && reveal < 1) {
    const z = lerp(-40, 40, reveal);
    poly3(v, [[-31, 0.6, z - 2], [31, 0.6, z - 2], [31, 0.6, z + 2], [-31, 0.6, z + 2]], '#F2C230', { lw: 0, bias: 2, layer: 2 });
  }
  v.flush(g);
  return v;
}
function signature(g, x, y, w, p = 1, col = PAL.ink, lw = 5) {
  if (p <= 0) return;
  g.save(); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath();
  const pts = [[0, .55], [.12, .1], [.2, .8], [.3, .25], [.38, .65], [.48, .15], [.55, .6], [.66, .3], [.74, .7], [.85, .35], [1, .5]];
  const n = Math.max(2, Math.floor(pts.length * p));
  pts.slice(0, n).forEach(([u, v], i) => i ? g.lineTo(x + u * w, y + (v - .5) * w * .45) : g.moveTo(x + u * w, y + (v - .5) * w * .45));
  g.stroke();
  g.beginPath(); g.moveTo(x + w * .08, y + w * .24); g.lineTo(x + w * Math.min(.92, p), y + w * .18); g.stroke();
  g.restore();
}
function personIcon(g, x, y, s, filled) {
  g.save();
  g.fillStyle = filled ? '#F2C230' : '#FFFFFF'; g.strokeStyle = PAL.ink; g.lineWidth = 3.5;
  g.beginPath(); g.arc(x, y - s * .32, s * .24, 0, Math.PI * 2); g.fill(); g.stroke();
  g.beginPath(); g.roundRect(x - s * .3, y - s * .02, s * .6, s * .52, s * .18); g.fill(); g.stroke();
  g.restore();
}
function schoolIcon(g, x, y, s, filled) {
  g.save();
  g.fillStyle = filled ? '#F2C230' : '#FFFFFF'; g.strokeStyle = PAL.ink; g.lineWidth = 3.5; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(x - s * .42, y - s * .05); g.lineTo(x, y - s * .48); g.lineTo(x + s * .42, y - s * .05); g.closePath(); g.fill(); g.stroke();
  g.fillRect(x - s * .34, y - s * .05, s * .68, s * .55); g.strokeRect(x - s * .34, y - s * .05, s * .68, s * .55);
  g.fillStyle = PAL.paper; g.fillRect(x - s * .1, y + s * .12, s * .2, s * .38); g.strokeRect(x - s * .1, y + s * .12, s * .2, s * .38);
  g.restore();
}

// ---------- shots ----------
function drawCover(g, t) {
  header(g, 1, '1843', 150);
  const bob = tri(t); // page feeds in and out, frame 1 already moving
  faxMachine(g, 470, 900, 6.4, { pageIn: 1, pageOut: .25 + .55 * bob, yellowOut: true });
  telephone(g, 845, 1010, 3.4);
  font(g, 800, 64); g.fillStyle = PAL.ink;
  g.fillText('1876', 845 - textW(g, '1876') / 2, 1160);
    partsBox(g, 70, 560, 300, 110, [{ n: '1×', draw: (gg, x, y) => { gg.save(); gg.strokeStyle = PAL.ink; gg.lineWidth = 3.5; gg.strokeRect(x - 26, y - 34, 52, 68); gg.beginPath(); for (let i = 0; i < 3; i++) { gg.moveTo(x - 16, y - 16 + i * 16); gg.lineTo(x + 16 - i * 7, y - 16 + i * 16); } gg.stroke(); gg.restore(); } }]);
}
function drawScan(g, t) {
  header(g, 2, '1843');
  const p = seg(t, T.scan + .3, T.scan + 4.3);
  flatPage(g, 400, 740, 4.4, 1, {});
  // top page: full text, scan bar sweeps; bottom page rebuilds in sync
  const v = makeView({ cx: 400, cy: 740, s: 4.4 });
  const z = lerp(-40, 40, p);
  poly3(v, [[-31, .8, z - 2], [31, .8, z - 2], [31, .8, z + 2], [-31, .8, z + 2]], '#F2C230', { lw: 0 });
  v.flush(g);
  flatPage(g, 680, 1090, 4.4, p, {});
  dashed(g, [470, 900], [610, 980], { lw: 4 });
  // two pendulums swinging in step (Bain's synchronised clocks)
  for (const [x, y] of [[150, 620], [930, 940]]) {
    const a = Math.sin((t - T.scan) * Math.PI * 1.4) * .38;
    g.save(); g.strokeStyle = PAL.ink; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 55, y); g.lineTo(x + 55, y); g.stroke();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * 150, y + Math.cos(a) * 150); g.stroke();
    g.fillStyle = '#F2C230'; g.beginPath(); g.arc(x + Math.sin(a) * 165, y + Math.cos(a) * 165, 26, 0, Math.PI * 2); g.fill(); g.stroke();
    g.restore();
  }
}
function drawSign(g, t) {
  header(g, 3, '1865');
  const p = seg(t, T.sign + .4, T.sign + 3.4);
  faxMachine(g, 330, 720, 4.2, { pageIn: 1, pageOut: 0 });
  faxMachine(g, 750, 1050, 4.2, { pageIn: 0, pageOut: ease(p), yellowOut: p < 1 });
  dashed(g, [430, 800], [650, 950], { lw: 4, p });
  g.save(); g.translate(322, 545); g.rotate(0.53); signature(g, 0, 0, 135, ease(seg(t, T.sign + .4, T.sign + 1.6)), PAL.ink, 4); g.restore();
  if (p > .55) {
    const mp = ease(seg(t, T.sign + 2.6, T.sign + 3.1));
    magnifier(g, [635, 1120], 760, 820, 150 * mp + 1, gg => {
      signature(gg, 640, 820, 240, 1, PAL.ink, 7);
      tick(gg, 855, 905, 56, 9);
    }, { spotR: 30 });
  }
  // bankers' coins
  for (let i = 0; i < 3; i++) {
    g.save(); g.fillStyle = i === 2 ? '#F2C230' : '#FFFFFF'; g.strokeStyle = PAL.ink; g.lineWidth = 3.5;
    g.beginPath(); g.ellipse(150, 1080 - i * 26, 52, 17, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore();
  }
}
function drawOffice(g, t) {
  header(g, 4, '1980s');
  const feed = ease(seg(t, T.office + .2, T.office + 1.4));
  const out = ease(seg(t, HANDSHAKE + .5, HANDSHAKE + 2.2));
  faxMachine(g, 540, 880, 7.2, { pageIn: feed, pageOut: out, yellowIn: feed < 1, yellowOut: out > 0 && out < 1 });
  if (t >= HANDSHAKE && t < HANDSHAKE + 1.1) { // handshake tones made visible
    const p = seg(t, HANDSHAKE, HANDSHAKE + 1.1);
    for (let i = 0; i < 3; i++) {
      g.save(); g.strokeStyle = PAL.ink; g.lineWidth = 5; g.lineCap = 'round';
      g.globalAlpha = clamp(1.4 - Math.abs(p * 3 - i));
      g.beginPath(); g.arc(880, 640, 34 + i * 34, -0.9, 0.9); g.stroke(); g.restore();
    }
    clickMark(g, 880, 640, 30, -Math.PI / 4, 4);
  }
  if (out >= 1) tick(g, 905, 1080, 72, 10);
}
function drawEmail(g, t) {
  header(g, 5, null);
  const p = ease(seg(t, T.email + .3, T.email + 1.1));
  // envelope, crossed out
  g.save();
  g.translate(0, (1 - p) * 60); g.globalAlpha = p;
  roundRect(g, 190, 570, 700, 380, 18, '#FFFFFF', 5);
  g.strokeStyle = PAL.ink; g.lineWidth = 5; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(190, 590); g.lineTo(540, 830); g.lineTo(890, 590); g.stroke();
  g.restore();
  if (t > T.email + 1.5) cross(g, 540, 760, 300, 20);
  // the fax below it, still printing
  const out = ease(seg(t, T.email + 2.0, T.email + 3.0));
  faxMachine(g, 540, 1115, 4.6, { pageIn: 1, pageOut: .2 + .8 * out, yellowOut: out < 1 });
}
function drawJapan(g, t) {
  header(g, 6, null);
  const p1 = seg(t, T.japan + .4, T.japan + 2.0), p2 = seg(t, T.japan + 2.2, T.japan + 3.8);
  font(g, 800, 110); g.fillStyle = PAL.ink;
  g.fillText('4/10', 80, 700);
  for (let i = 0; i < 10; i++) {
    if (p1 * 10 <= i) break;
    personIcon(g, 430 + (i % 5) * 118, 625 + Math.floor(i / 5) * 105, 92, i < 4);
  }
  g.fillText('7/10', 80, 1060);
  for (let i = 0; i < 10; i++) {
    if (p2 * 10 <= i) break;
    schoolIcon(g, 430 + (i % 5) * 118, 990 + Math.floor(i / 5) * 105, 92, i < 7);
  }
}
function drawStamp(g, t) {
  header(g, 7, null);
  const drop = ease(seg(t, STAMP_AT - .45, STAMP_AT));
  const lift = ease(seg(t, STAMP_AT + .55, STAMP_AT + 1.15));
  // the page
  roundRect(g, 300, 640, 480, 560, 10, '#FFFFFF', 5);
  g.save(); g.strokeStyle = PAL.grey2; g.lineWidth = 7; g.lineCap = 'round';
  for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(360, 730 + i * 62); g.lineTo(720 - (i % 2) * 90, 730 + i * 62); g.stroke(); }
  g.restore();
  signature(g, 370, 1085, 220, 1);
  // hanko seal appears when the stamp lands
  if (t >= STAMP_AT) {
    g.save(); g.fillStyle = PAL.red;
    g.beginPath(); g.arc(665, 1085, 58, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 7;
    g.beginPath(); g.arc(665, 1085, 34, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(665, 1085, 9, 0, Math.PI * 2); g.fill();
    g.restore();
    if (t < STAMP_AT + .5) clickMark(g, 665, 1085, 86, -Math.PI / 2, 5);
  }
  // stamp tool: yellow, descending onto the seal spot, then lifting away
  const sy = lerp(560, 965, drop) - lift * 760;
  const v = makeView({ cx: 665, cy: sy, s: 5 });
  cyl(v, [0, 26, 0], [0, 44, 0], 7, PAL.neu, { bias: 2 });
  cyl(v, [0, 8, 0], [0, 28, 0], 11, PAL.neu, { bias: 1 });
  box(v, [-13, 0, -13], [13, 9, 13], PAL.neu, { bias: 3 });
  v.flush(g);
  if (t > 26.6) { font(g, 800, 190); g.fillStyle = PAL.ink; g.fillText('?', 905, 760); }
}

const SHOTS = [
  { t0: T.cover, draw: drawCover }, { t0: T.scan, draw: drawScan },
  { t0: T.sign, draw: drawSign }, { t0: T.office, draw: drawOffice },
  { t0: T.email, draw: drawEmail }, { t0: T.japan, draw: drawJapan },
  { t0: T.stamp, draw: drawStamp }, { t0: T.home, draw: drawCover },
];
export function renderFilm(g, t, opt = {}) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  paper(g, W, H);
  g.textBaseline = 'alphabetic';
  let idx = 0;
  for (let i = 0; i < SHOTS.length; i++) if (t >= SHOTS[i].t0) idx = i;
  const PAN = 0.45;
  if (idx > 0 && t < SHOTS[idx].t0 + PAN) {
    const p = ease(seg(t, SHOTS[idx].t0, SHOTS[idx].t0 + PAN));
    g.save(); g.translate(0, -p * 1152); SHOTS[idx - 1].draw(g, t); g.restore();
    g.save(); g.translate(0, (1 - p) * 1152); SHOTS[idx].draw(g, t); g.restore();
  } else {
    SHOTS[idx].draw(g, t);
  }
  if (!opt.nosub) drawSubs(g, t);
}

export function buildEvents() {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  [T.scan, T.sign, T.office, T.email, T.japan, T.stamp, T.home].forEach(t0 => add(t0, 'slide', { g: .5 }));
  add(0.1, 'paper', { g: .7 });
  add(T.scan + .3, 'scan', { g: .8, d: 4.0 });
  add(T.sign + .4, 'paper', { g: .6 });
  add(T.sign + 2.6, 'snap', { g: .6 });
  add(T.office + .2, 'paper', { g: .8 });
  add(HANDSHAKE, 'handshake', { g: 1 });
  add(HANDSHAKE + 2.2, 'beep', { g: .9 });
  add(T.email + 1.5, 'stamp', { g: .8 });
  for (let i = 0; i < 4; i++) add(T.japan + .5 + i * .4, 'tick', { g: .7 });
  for (let i = 0; i < 7; i++) add(T.japan + 2.3 + i * .22, 'tick', { g: .7 });
  add(STAMP_AT, 'stamp', { g: 1 });
  add(26.6, 'snap', { g: .6 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
