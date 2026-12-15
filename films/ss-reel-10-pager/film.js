// The pager — Silicon Sagas Reel 10. Pop Art, portrait 1080x1920.
// Native pop-art print engine (engine/pop.js, WebGL2 Ben-Day plates): red/yellow/
// blue plates + black key on paper, misregistration, Anton headlines printed in,
// paper-slip labels and subtitles. No onomatopoeia, no balloons, no panels.
import { clamp, lerp, seg, E } from './ease.js';
import { createPop, T, rectPts, ellipsePts } from './engine/pop.js';
export const W = 1080, H = 1920, DUR = 30;
const HOME = 28.0;
const CARDS = [0, 3.30, 6.20, 10.40, 12.75, 16.30, 20.25, 25.65, HOME];
let WORDS = {}, LINES = [], pop = null;
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 3.30, text: 'People once said I love you in numbers: 143.' },
  { id: 'v2', t: 3.30, end: 6.20, text: 'A pager only showed digits, so users invented a code.' },
  { id: 'v3', t: 6.20, end: 10.40, text: 'Al Gross patented the first telephone pager in 1949, for doctors.' },
  { id: 'v4', t: 10.40, end: 12.75, text: "Motorola's Pageboy made beepers mass-market." },
  { id: 'v5', t: 12.75, end: 16.30, text: 'By the 1990s pagers were everywhere, and 143 was famous.' },
  { id: 'v6', t: 16.30, end: 20.25, text: '143 counted the letters. Flip 07734 over and it reads hello.' },
  { id: 'v7', t: 20.25, end: 25.65, text: 'Texting took over, but hospitals kept theirs: about 130,000 in the NHS in 2019.' },
  { id: 'v8', t: 25.65, end: HOME, text: "What code did you send to someone's pager?" },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));

const bob = t => Math.sin(Math.PI * t);            // period 2 s, loop-safe
function rrect(x, y, w, h, r) {
  const pts = [], segN = 6;
  for (const [cx, cy, a0] of [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]])
    for (let i = 0; i <= segN; i++) { const a = a0 + i / segN * Math.PI / 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return pts;
}
const disc = (x, y, r) => ellipsePts(x, y, r, r, 56);
function ground(ink, dotInk) {
  pop.fill(rectPts(-60, -60, W + 120, H + 120), ink);
  if (dotInk) { // Ben-Day bands in the top/bottom UI zones only
    pop.over(rectPts(-60, -60, W + 120, 310), dotInk);
    pop.over(rectPts(-60, 1430, W + 120, 550), dotInk);
  }
}
function headline(str, x, y, size, fill, shadowInk, p, align = 'center') {
  if (p <= 0) return;
  const dx = (1 - E(p)) * 26;
  pop.text(str, x + dx, y, { size, font: 'Anton', fill, outline: Math.max(8, size * .09), align,
    shadow: shadowInk ? { dx: 9, dy: 9, ink: shadowInk } : null });
}
function slip(str, x, y, size, p, tilt = -0.035, blockInk = T.red) {
  if (p <= 0) return;
  const w = pop.measure(str, { size, font: 'ArchivoBlack' }) + 64, h = size * 1.72;
  const sx = x - (1 - E(p)) * 700;
  pop.save(); pop.translate(sx, y); pop.rotate(tilt);
  pop.fill(rectPts(-w / 2 + 14, -h / 2 + 14, w, h), blockInk);
  pop.fill(rectPts(-w / 2, -h / 2, w, h), T.paper);
  pop.outline(rectPts(-w / 2, -h / 2, w, h), 7, { closed: true });
  pop.text(str, 0, size * .04, { size, font: 'ArchivoBlack' });
  pop.restore();
}
function arcs(x, y, t, colInk, maxR = 300) {
  for (let i = 0; i < 3; i++) {
    const ph = ((t / 1.5) + i / 3) % 1, r = 70 + ph * maxR;
    const pts = []; for (let k = 0; k <= 20; k++) { const a = Math.PI * (1.18 + .64 * k / 20); pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r * .72]); }
    pop.save(); pop.alpha((1 - ph) * .95);
    pop.fill(pop.ribbon(pts, 21 - ph * 9, { taper: .3, tmin: .3 }), colInk);
    pop.restore();
  }
}
// Pager print: body, paper screen with digits, buttons, LED, belt clip.
// o: {tilt, screen (string), digits (how many chars shown), toneOnly, flipY, bodyInk}
function pager(x, y, w, o = {}) {
  const h = w * .66, ink = o.bodyInk || T.blue;
  pop.save(); pop.translate(x, y); pop.rotate(o.tilt || 0); pop.scale(1, o.flipY ?? 1);
  pop.fill(rrect(-w * .30, -h * .62, w * .60, h * .30, 26), T.paper);           // belt clip
  pop.outline(rrect(-w * .30, -h * .62, w * .60, h * .30, 26), 9, { closed: true });
  pop.shape(rrect(-w / 2, -h / 2, w, h, w * .09), ink, 11, { closed: true });
  pop.over(rrect(-w / 2, h * .18, w, h * .32, w * .09), { b: .45, r: .25 });     // shaded belly dots
  if (o.toneOnly) {
    for (let i = 0; i < 4; i++) pop.line([[-w * .32, -h * .22 + i * h * .15], [w * .18, -h * .22 + i * h * .15]], 13);
    pop.fill(disc(w * .34, -h * .16, w * .045), T.red); pop.outline(disc(w * .34, -h * .16, w * .045), 6, { closed: true });
  } else {
    pop.fill(rrect(-w * .40, -h * .36, w * .80, h * .46, 18), T.paper);
    pop.outline(rrect(-w * .40, -h * .36, w * .80, h * .46, 18), 9, { closed: true });
    const s = (o.screen || '').slice(0, o.digits ?? 99);
    if (s) { // counter-flip so HELLO reads upright on the upside-down body
      pop.save(); pop.translate(0, -h * .115); if ((o.flipY ?? 1) < 0) pop.scale(1, -1);
      pop.text(s, 0, 0, { size: w * (o.screenFont ? .185 : s.length > 4 ? .205 : .27), font: o.screenFont || 'Anton' });
      pop.restore();
    }
    pop.fill(disc(w * .335, -h * .30, w * .032), T.red);
  }
  for (let i = 0; i < 3; i++) {
    const bx = (i - 1) * w * .24;
    pop.fill(disc(bx, h * .33, w * .062), T.paper); pop.outline(disc(bx, h * .33, w * .062), 7, { closed: true });
  }
  pop.restore();
}
function cross(x, y, s, ink) {
  const a = s * .34;
  pop.shape([[x - a, y - s], [x + a, y - s], [x + a, y - a], [x + s, y - a], [x + s, y + a], [x + a, y + a],
             [x + a, y + s], [x - a, y + s], [x - a, y + a], [x - s, y + a], [x - s, y - a], [x - a, y - a]], ink, 9, { closed: true });
}

function cardHook(t, lt, home) {
  // p prints in over 0-1.6 s; the home card un-prints it, ending on frame 0
  const p = home ? 1 - seg(lt, .6, 2.0) : seg(lt, 0, 1.6);
  ground(T.yellow, { r: .26 });
  pop.fill(disc(540, 905, 428), T.red);
  pop.fill(disc(540, 905, 356), T.yellow);
  headline('THE PAGER', 540, 452, 178, T.red, T.blue, seg(p, .05, .5));
  const sc = 1.14 - .14 * E(seg(p, 0, .45)), tilt = -.05 + bob(t) * .012;
  pop.save(); pop.translate(540, 880); pop.scale(sc); pop.translate(-540, -880);
  pager(540, 880 + bob(t) * 9, 640, { tilt, screen: '143', digits: p < .34 ? 1 : p < .55 ? 2 : 3 });
  pop.restore();
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2 + bob(t) * .02, r0 = 452, r1 = 452 + 34 + 16 * Math.sin(Math.PI * t + i);
    if (Math.sin(a) > .82) continue;
    pop.line([[540 + Math.cos(a) * r0, 905 + Math.sin(a) * r0], [540 + Math.cos(a) * r1, 905 + Math.sin(a) * r1]], 13);
  }
}
function cardDigits(t, lt) {
  ground(T.blue, { y: .24 });
  headline('DIGITS ONLY', 540, 462, 158, T.paper, T.red, seg(lt, .05, .45));
  const letters = 'ABC', digits = '143';
  let shown = 0;
  for (let i = 0; i < 3; i++) {
    const x = 270 + i * 270, fp = seg(lt, .65 + i * .32, 1.0 + i * .32);
    const sx = Math.abs(Math.cos(fp * Math.PI)) * (fp >= 1 ? 1 : 1), flip = fp >= .5;
    if (flip) shown = i + 1;
    pop.save(); pop.translate(x, 660); pop.scale(Math.max(.04, sx), 1); pop.rotate(i % 2 ? .03 : -.03);
    pop.fill(rrect(-95, -105, 190, 210, 20), flip ? T.yellow : T.paper);
    pop.outline(rrect(-95, -105, 190, 210, 20), 9, { closed: true });
    pop.text(flip ? digits[i] : letters[i], 0, 6, { size: 150, font: 'Anton', fill: flip ? T.red : T.blue });
    pop.restore();
  }
  pager(540, 1010 + bob(t) * 7, 600, { tilt: .02, screen: '143', digits: shown, bodyInk: T.red });
}
function card1949(t, lt) {
  ground(T.paper, { b: .22 });
  headline('1949', 540, 498, 285, T.red, T.blue, seg(lt, 0, .45));
  // early boxy pager: antenna, speaker grille, no screen
  pop.save(); pop.translate(395, 972); pop.rotate(-.03);
  pop.line([[110, -215], [178, -352]], 12);
  pop.fill(disc(182, -360, 20), T.red); pop.outline(disc(182, -360, 20), 6, { closed: true });
  pop.shape(rrect(-190, -230, 380, 470, 34), T.blue, 12, { closed: true });
  for (let i = 0; i < 5; i++) pop.line([[-120, -140 + i * 52], [120, -140 + i * 52]], 15);
  pop.fill(disc(-72, 165, 42), T.yellow); pop.outline(disc(-72, 165, 42), 8, { closed: true });
  pop.fill(disc(72, 165, 42), T.red); pop.outline(disc(72, 165, 42), 8, { closed: true });
  pop.restore();
  const cp = E(seg(lt, .6, 1.0));
  if (cp > 0) { pop.save(); pop.translate(825, 935); pop.scale(cp); pop.fill(disc(0, 0, 128), T.paper); pop.outline(disc(0, 0, 128), 9, { closed: true }); cross(0, 0, 82, T.red); pop.restore(); }
  slip('AL GROSS', 285, 1228, 54, seg(lt, .95, 1.4), -.04, T.blue);
  arcs(600, 600, t, T.red, 190);
}
function cardPageboy(t, lt) {
  ground(T.red, { y: .5 });
  headline('PAGEBOY', 540, 470, 190, T.yellow, T.blue, seg(lt, .05, .45));
  slip('MOTOROLA', 300, 610, 52, seg(lt, .3, .75), -.04, T.blue);
  const spots = [[222, 990, 328, T.yellow, -.06], [540, 920, 432, T.blue, .02], [858, 990, 328, T.paper, .06]];
  spots.forEach(([x, y, w, ink, tilt], i) => {
    const p = E(seg(lt, .45 + i * .34, .8 + i * .34)); if (p <= 0) return;
    pop.save(); pop.translate(x, y); pop.scale(1.16 - .16 * p); pop.translate(-x, -y);
    pager(x, y, w, { tilt, toneOnly: true, bodyInk: ink });
    pop.restore();
  });
  slip('NO SCREEN. JUST A BEEP.', 540, 1202, 42, seg(lt, 1.55, 2.0), .03, T.blue);
}
function cardWall(t, lt) {
  ground(T.paper, { r: .24 });
  const grounds = [T.red, T.yellow, T.blue], bodies = [T.blue, T.red, T.yellow];
  const screens = ['411', '', '911', '', '143', '', '07734', '', ''];
  const order = [0, 2, 6, 8, 1, 3, 5, 7, 4];               // centre tile last
  order.forEach((idx, k) => {
    const i = idx % 3, j = (idx / 3) | 0, x = 205 + i * 335, y = 675 + j * 255;
    const p = E(seg(lt, .12 + k * .17, .42 + k * .17)); if (p <= 0) return;
    pop.save(); pop.translate(x, y); pop.scale(1.18 - .18 * p); pop.rotate(((idx * 37) % 5 - 2) * .008); pop.translate(-x, -y);
    pop.fill(rectPts(x - 158, y - 118, 316, 236), grounds[(i + j) % 3]);
    pop.outline(rectPts(x - 158, y - 118, 316, 236), 7, { closed: true });
    pager(x, y + 8, 235, { tilt: ((idx * 53) % 5 - 2) * .02, screen: screens[idx], bodyInk: bodies[(i + 2 * j) % 3] });
    pop.restore();
  });
  if (lt > 1.55) pop.outline(rectPts(540 - 166, 930 - 126, 332, 252), 13, { closed: true });
  slip('THE 1990s', 540, 452, 72, seg(lt, .15, .6), -.03, T.red);
}
function cardCode(t, lt) {
  ground(T.yellow, { r: .26 });
  headline('THE CODE', 540, 455, 170, T.blue, T.red, seg(lt, .05, .45));
  if (lt < 1.95) {
    const words = [['I', '1'], ['LOVE', '4'], ['YOU', '3']];
    words.forEach(([w, n], i) => {
      const x = 235 + i * 305, p = E(seg(lt, .3 + i * .34, .65 + i * .34)); if (p <= 0) return;
      pop.save(); pop.translate(x, 800); pop.scale(1.2 - .2 * p); pop.translate(-x, -800);
      pop.text(n, x, 735, { size: 240, font: 'Anton', fill: T.red, outline: 16, shadow: { dx: 9, dy: 9, ink: T.blue } });
      pop.text(w, x, 945, { size: w.length > 2 ? 92 : 110, font: 'Anton', fill: T.blue });
      pop.restore();
    });
    slip('COUNT THE LETTERS', 540, 1135, 50, seg(lt, 1.25, 1.65), .03, T.red);
  } else {
    const fp = seg(lt, 2.35, 3.15), fy = Math.cos(fp * Math.PI);
    pager(540, 870 + bob(t) * 7, 660, { tilt: -.03, screen: fp < .5 ? '07734' : 'HELLO', screenFont: fp < .5 ? null : 'ArchivoBlack', flipY: fy, bodyInk: T.blue });
    slip(fp < .5 ? 'FLIP IT OVER' : 'HELLO', 540, 1185, 56, seg(lt, 2.0, 2.35), -.03, T.red);
  }
}
function cardNhs(t, lt) {
  if (lt < 2.55) {
    ground(T.blue, { y: .24 });
    headline('TEXTING', 540, 455, 180, T.paper, T.red, seg(lt, .05, .45));
    headline('TOOK OVER', 540, 625, 180, T.yellow, T.red, seg(lt, .25, .65));
    const out = E(seg(lt, 2.0, 2.55)) * 900;
    pop.save(); pop.translate(540 + out, 985); pop.rotate(.05);
    pop.shape(rrect(-150, -240, 300, 480, 44), T.paper, 12, { closed: true });
    pop.fill(rrect(-118, -195, 236, 330, 22), { b: .35 });
    for (let i = 0; i < 3; i++) {
      const p = seg(lt, .7 + i * .4, 1.0 + i * .4); if (p <= 0) continue;
      const bx = i % 2 ? 28 : -28, by = -120 + i * 105;
      pop.fill(rrect(bx - 78, by - 34, 156, 68, 30), i % 2 ? T.yellow : T.paper);
      pop.outline(rrect(bx - 78, by - 34, 156, 68, 30), 6, { closed: true });
      for (let d = 0; d < 3; d++) pop.fill(disc(bx - 38 + d * 38, by, 10), T.blue);
    }
    pop.fill(disc(0, 195, 26), T.paper); pop.outline(disc(0, 195, 26), 7, { closed: true });
    pop.restore();
  } else {
    const lt2 = lt - 2.55;
    ground(T.paper, { b: .22 });
    headline('STILL ON CALL', 540, 468, 158, T.blue, T.red, seg(lt2, .05, .45));
    const cp = E(seg(lt2, .25, .65));
    pop.save(); pop.translate(300, 800); pop.scale(cp); pop.fill(disc(0, 0, 150), T.paper); pop.outline(disc(0, 0, 150), 10, { closed: true }); cross(0, 0, 98, T.red); pop.restore();
    pager(720, 800 + bob(t) * 7, 470, { tilt: .04, screen: '143', bodyInk: T.red });
    const np = E(seg(lt2, .7, 2.1)), n = Math.round(130000 * np);
    if (lt2 > .72) pop.text(n.toLocaleString('en-GB'), 540, 1108, { size: 170, font: 'Anton', fill: T.red, outline: 14, shadow: { dx: 8, dy: 8, ink: T.blue } });
    slip('NHS PAGERS · 2019', 540, 1226, 42, seg(lt2, 1.9, 2.3), -.03, T.blue);
  }
}
function cardQuestion(t, lt) {
  ground(T.red, { y: .5 });
  headline('WHAT CODE', 540, 500, 185, T.paper, T.blue, seg(lt, .05, .45));
  headline('DID YOU SEND?', 540, 680, 158, T.yellow, T.blue, seg(lt, .3, .7));
  pager(540, 985 + bob(t) * 8, 560, { tilt: -.04, screen: '143', bodyInk: T.blue });
  arcs(540, 800, t, T.yellow, 200);
}
const DRAW = [cardHook, cardDigits, card1949, cardPageboy, cardWall, cardCode, cardNhs, cardQuestion,
              (t, lt) => cardHook(t, lt, true)];
function cardAtTime(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c) i = j; }); return i; }

function drawCue(t) {
  const cue = CUES.find(c => t >= c.t - .05 && t < c.end);
  pop.fill(rectPts(50, 1286, 1008, 142), T.red);
  pop.fill(rectPts(36, 1272, 1008, 142), T.paper);
  pop.outline(rectPts(36, 1272, 1008, 142), 6, { closed: true });
  if (!cue) return;
  const words = cue.text.split(' '), times = WORDS[cue.id] || words.map((_, i) => i * .3);
  const size = 43, lines = []; let cur = [];
  for (const w of words) {
    if (pop.measure([...cur, w].join(' '), { size, font: 'Archivo', weight: '700' }) > 920 && cur.length) { lines.push(cur); cur = [w]; }
    else cur.push(w);
  }
  if (cur.length) lines.push(cur);
  let idx = 0;
  lines.forEach((lineWords, li) => {
    let x = 78; const y = lines.length === 1 ? 1346 : 1318 + li * 56;
    for (const w of lineWords) {
      if (t >= cue.t + (times[idx] ?? idx * .3)) pop.text(w, x, y, { size, font: 'Archivo', weight: '700', align: 'left' });
      x += pop.measure(w + ' ', { size, font: 'Archivo', weight: '700' }); idx++;
    }
  });
}

export function renderFilm(cv, t, opt = {}) {
  if (!pop) pop = createPop(cv, { W, H });
  const idx = cardAtTime(t), lt = t - CARDS[idx];
  pop.begin({ x: 540, y: 960, zoom: 1 }, { desk: null });
  DRAW[idx](t, lt);
  if (!opt.nosub) drawCue(t);
  // stamp settle: misregistration starts wide and snaps into register
  const settle = idx === 0 || idx === 8 ? 1 : E(seg(lt, 0, .38));
  const off = 1 + (1 - settle) * 5;
  let mask = [1, 1, 1, 1];
  if (idx === 2) { // plate by plate: red, yellow, blue, black (red first: never a blank sheet)
    mask = lt < .14 ? [1, 0, 0, 0] : lt < .28 ? [1, 1, 0, 0] : lt < .42 ? [1, 1, 1, 0] : [1, 1, 1, 1];
  }
  pop.present({ cell: 7, off: [[off, -off * .7], [-off * .8, off * .6], [off * .5, off]], offMax: 9, age: .06, rough: .08, mask });
}
export function buildEvents() {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  CARDS.slice(1, 8).forEach(c => add(c, 'stamp', { g: .9 }));
  add(28.0, 'stamp', { g: .7 });
  [0.55, 0.9, 1.25].forEach(x => add(x, 'beep', { g: .8 }));
  [3.95, 4.27, 4.59].forEach((x, i) => add(x, 'flip', { g: .7, n: i }));
  [6.2, 6.34, 6.48, 6.62].forEach(x => add(x, 'thunk', { g: .8 }));
  add(7.5, 'pop', { g: .8, n: 4 }); add(7.85, 'squeegee', { g: .6 });
  [10.85, 11.19, 11.53].forEach((x, i) => add(x, 'stamp', { g: .8, n: i }));
  for (let k = 0; k < 9; k++) add(12.87 + k * .17, 'tick', { g: .55, n: k });
  add(14.35, 'beep', { g: .85 });
  [16.6, 16.94, 17.28].forEach((x, i) => add(x, 'pop', { g: .8, n: i * 2 }));
  add(18.65, 'flip', { g: .9 }); add(19.45, 'beep', { g: .9 });
  [20.95, 21.35, 21.75].forEach((x, i) => add(x, 'pop', { g: .6, n: i + 3 }));
  add(22.8, 'stamp', { g: .95 }); add(23.5, 'beep', { g: .8 }); add(25.3, 'ding', { g: .7 });
  add(26.85, 'beep', { g: .85 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
