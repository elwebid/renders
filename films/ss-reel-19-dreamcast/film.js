// The Dreamcast — Silicon Sagas Reel 19. Pop Art, portrait 1080x1920, 30 s.
// Native pop-art print engine (engine/pop.js, WebGL2 Ben-Day plates) copied
// unchanged from styles/pop-art/demo/engine/pop.js (Rule 2, no downgrade).
// Signature format: big hook claim frame 1, console large, either/or question
// card before the payoff, series-promise end card looping into the hook frame.
// Story: online first -> 9/9/99 $199 -> built-in modem -> VMU screen ->
// 225,000 in 24 hours -> PS2 DVD, buyers waited -> question -> coda -> loop.
import { clamp, lerp, seg, E } from './ease.js';
import { createPop, T, rectPts, ellipsePts } from './engine/pop.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 3.07, 8.56, 12.39, 15.01, 18.40, 22.39, 24.75, 27.90];
let WORDS = {}, LINES = [], pop = null;
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 3.07, text: 'The Dreamcast went online before your console did.' },
  { id: 'v2', t: 3.07, end: 8.56, text: 'North America got it on 9 September 1999, for 199 dollars.' },
  { id: 'v3', t: 8.56, end: 12.39, text: 'Its built-in modem played games online. No console had done that.' },
  { id: 'v4', t: 12.39, end: 15.01, text: 'Its memory card had its own screen and buttons.' },
  { id: 'v5', t: 15.01, end: 18.40, text: 'Over 225,000 sold in 24 hours.' },
  { id: 'v6', t: 18.40, end: 22.39, text: 'Then PlayStation 2 arrived with DVD playback, and buyers waited.' },
  { id: 'v7', t: 22.39, end: 24.75, text: 'Team Dreamcast or team PlayStation 2?' },
  { id: 'v8', t: 24.75, end: 28.90, text: 'Sega quit consoles in 2001. The online idea stayed.' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));

const bob = t => Math.sin(Math.PI * t);            // period 2 s, loop-safe
function rrect(x, y, w, h, r) {
  const pts = [], n = 6;
  for (const [cx, cy, a0] of [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]])
    for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI / 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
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
// orange swirl on the lid, turning slowly (period 5 s, loop-safe)
function swirl(x, y, r, t) {
  const pts = [], a0 = t * Math.PI * 2 / 15;
  for (let i = 0; i <= 60; i++) {
    const u = i / 60, a = a0 + u * Math.PI * 3.4, rr = r * (0.12 + 0.88 * u);
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.82]);
  }
  pop.fill(pop.ribbon(pts, r * 0.34, { taper: .18, tmin: .45 }), T.orange);
  pop.fill(disc(x, y, r * 0.16), T.red);
}
// Dreamcast print: pale body, round lid with swirl, front controller ports.
function dreamcast(x, y, w, t, o = {}) {
  const h = w * 0.62;
  pop.save(); pop.translate(x, y); pop.rotate(o.tilt || 0);
  pop.shape(rrect(-w / 2, -h / 2, w, h, w * .09), o.bodyInk || T.paper, 11, { closed: true });
  pop.fill(rrect(-w / 2, h * .18, w, h * .32, w * .09), { b: .30 });       // shaded front band
  pop.outline(rrect(-w / 2, h * .18, w, h * .32, w * .09), 7, { closed: true });
  // lid
  pop.fill(ellipsePts(0, -h * .08, w * .34, h * .31, 56), T.paper);
  pop.outline(ellipsePts(0, -h * .08, w * .34, h * .31, 56), 8, { closed: true });
  pop.over(ellipsePts(0, -h * .08, w * .34, h * .31, 56), { y: .35 });
  swirl(0, -h * .08, w * .20, t);
  if (!o.mini) pop.text('DREAMCAST', 0, -h * .445, { size: w * .062, font: 'ArchivoBlack' });
  // power / open buttons
  for (const bx of [-w * .40, w * .40]) {
    pop.fill(disc(bx, -h * .30, w * .045), T.blue);
    pop.outline(disc(bx, -h * .30, w * .045), 6, { closed: true });
  }
  // four controller ports on the front band
  for (let i = 0; i < 4; i++) {
    const px = -w * .33 + i * w * .22;
    pop.fill(rrect(px - w * .07, h * .27, w * .14, h * .13, 8), T.paper);
    pop.outline(rrect(px - w * .07, h * .27, w * .14, h * .13, 8), 6, { closed: true });
    pop.fill(disc(px, h * .335, w * .022), T.red);
  }
  pop.restore();
}
// pulsing signal arcs from a point (period 1.5 s, loop-safe)
function rings(x, y, t, ink, maxR = 190) {
  for (let k = 0; k < 3; k++) {
    const u = ((t / 2.5 + k / 3) % 1), r = 34 + u * maxR;
    const pts = [];
    for (let i = 0; i <= 24; i++) { const a = -Math.PI * .78 + i / 24 * Math.PI * .62; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
    pop.fill(pop.ribbon(pts, 15 * (1 - u) + 5, { taper: .3, tmin: .3 }), ink);
  }
  pop.fill(disc(x, y, 17), T.red); pop.outline(disc(x, y, 17), 6, { closed: true });
}
function hookFrame(t, mode, p, te = t) {
  // mode 'hook': big claim; 'end': series promise; p drives the loop morph
  ground(T.yellow, { r: .26 });
  pop.fill(disc(540, 1015, 365), T.red);
  pop.fill(disc(540, 1015, 295), T.yellow);
  dreamcast(540, 1025 + bob(te) * 3, 680, te, { tilt: -.02 + bob(te) * .003 });
  rings(872, 838 + bob(te) * 3, te, T.blue, 110);
  if (mode === 'hook') {
    headline('THE DREAMCAST', 540, 438, 120, T.red, T.blue, p);
    headline('WENT ONLINE', 540, 572, 146, T.blue, T.red, p);
    headline('BEFORE YOUR CONSOLE DID', 540, 692, 74, T.red, T.blue, p);
  } else {
    const out = E(seg(p, 0, .55));            // promise slides up and out
    pop.save(); pop.translate(0, -out * 840);
    headline('FORGOTTEN TECH,', 540, 438, 112, T.red, T.blue, 1);
    headline('TWICE A DAY', 540, 572, 146, T.blue, T.red, 1);
    slip('FOLLOW SILICON SAGAS', 540, 712, 50, 1, -.03, T.blue);
    pop.restore();
    const hp = seg(p, .35, 1);                // hook claim prints back in
    if (hp > 0) {
      headline('THE DREAMCAST', 540, 438, 120, T.red, T.blue, hp);
      headline('WENT ONLINE', 540, 572, 146, T.blue, T.red, hp);
      headline('BEFORE YOUR CONSOLE DID', 540, 692, 74, T.red, T.blue, hp);
    }
  }
}
function cardHook(t, lt) {
  hookFrame(t, 'hook', 1);
  slip('ONLINE FIRST', 242, 768, 42, seg(lt, .35, .8), -.05, T.blue);
}
function cardLaunch(t, lt) {
  ground(T.blue, { y: .24 });
  headline('9/9/99', 540, 472, 248, T.yellow, T.red, seg(lt, .05, .45));
  slip('9 SEPTEMBER 1999 · NORTH AMERICA', 540, 640, 40, seg(lt, .5, .95), -.03, T.red);
  dreamcast(470, 970 + bob(t) * 7, 640, t, { tilt: -.025 });
  const pp = E(seg(lt, 3.4, 3.9));            // price tag stamps in late
  if (pp > 0) {
    pop.save(); pop.translate(800, 800); pop.rotate(-.14); pop.scale(1.3 - .3 * pp);
    pop.fill(rrect(-175, -80, 350, 160, 20), T.paper); pop.outline(rrect(-175, -80, 350, 160, 20), 9, { closed: true });
    pop.fill(disc(-152, 0, 16), T.red); pop.outline(disc(-152, 0, 16), 6, { closed: true });
    pop.text('$199', 16, 4, { size: 92, font: 'Anton', fill: T.red });
    pop.restore();
  }
  slip('LAUNCH DAY', 300, 1218, 44, seg(lt, 1.2, 1.65), -.04, T.red);
}
function cardModem(t, lt) {
  ground(T.paper, { b: .22 });
  headline('BUILT-IN MODEM', 470, 458, 112, T.blue, T.red, seg(lt, .05, .45));
  dreamcast(420, 1010 + bob(t) * 7, 580, t, { tilt: -.02 });
  // phone cord curling from the console to a globe
  const cp = E(seg(lt, .5, 1.6)), cord = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40 * cp;
    cord.push([660 + u * 130 + Math.sin(u * 9) * 26, 950 - u * 225 + Math.sin(u * Math.PI) * -30]);
  }
  if (cord.length > 1) pop.fill(pop.ribbon(cord, 13, { taper: .06, tmin: .7 }), T.red);
  // globe
  const gx = 858, gy = 648, gr = 128, gp = E(seg(lt, 1.2, 1.7));
  if (gp > 0) {
    pop.save(); pop.translate(gx, gy); pop.scale(1.18 - .18 * gp); pop.translate(-gx, -gy);
    pop.fill(disc(gx, gy, gr), { b: .38 }); pop.outline(disc(gx, gy, gr), 9, { closed: true });
    for (const s of [.38, .72]) pop.outline(ellipsePts(gx, gy, gr * s, gr, 48), 6, { closed: true });
    pop.line([[gx - gr, gy], [gx + gr, gy]], 6);
    pop.outline(ellipsePts(gx, gy, gr, gr * .42, 48), 6, { closed: true });
    pop.restore();
  }
  rings(858, 512, t, T.red, 105);
  slip('PLAYED GAMES ONLINE', 540, 1218, 44, seg(lt, 1.9, 2.35), -.03, T.blue);
}
function cardVmu(t, lt) {
  ground(T.red, { y: .5 });
  headline('ITS OWN SCREEN', 540, 458, 142, T.yellow, T.blue, seg(lt, .05, .45));
  // controller, large
  const cy = 945 + bob(t) * 6;
  pop.save(); pop.translate(540, cy); pop.rotate(-.015);
  pop.shape(rrect(-390, -190, 780, 330, 120), T.paper, 12, { closed: true });
  pop.fill(rrect(-390, 60, 780, 80, 40), { b: .30 });
  for (const sx of [-1, 1]) {  // grips
    pop.shape(rrect(sx * 300 - 85, 90, 170, 210, 70), T.paper, 11, { closed: true });
  }
  // d-pad and buttons
  pop.fill(rectPts(-330, -60, 52, 150), T.blue); pop.outline(rectPts(-330, -60, 52, 150), 7, { closed: true });
  pop.fill(rectPts(-379, -11, 150, 52), T.blue); pop.outline(rectPts(-379, -11, 150, 52), 7, { closed: true });
  for (const [bx, by, ink] of [[300, -95, T.red], [368, -28, T.blue], [232, -28, T.yellow], [300, 39, T.green]]) {
    pop.fill(disc(bx, by, 34), ink); pop.outline(disc(bx, by, 34), 7, { closed: true });
  }
  pop.fill(disc(0, 78, 30), T.blue); pop.outline(disc(0, 78, 30), 7, { closed: true });  // stick
  pop.restore();
  // VMU slides into the slot, screen lights up
  const vp = E(seg(lt, .35, 1.05)), vy = lerp(560, cy - 78, vp);
  pop.save(); pop.translate(540, vy); pop.rotate(-.015);
  pop.shape(rrect(-105, -135, 210, 270, 34), T.yellow, 10, { closed: true });
  const lit = seg(lt, 1.25, 1.6);
  pop.fill(rrect(-72, -105, 144, 118, 12), lit > 0 ? T.green : T.paper);
  pop.outline(rrect(-72, -105, 144, 118, 12), 7, { closed: true });
  if (lit > 0) {  // pixel blocks on the little screen
    for (const [px, py] of [[-48, -78], [-16, -78], [16, -78], [-32, -46], [0, -46], [32, -46], [-16, -14], [16, -14]])
      pop.fill(rectPts(px, py, 24, 24), T.blue);
  }
  for (const bx of [-42, 42]) { pop.fill(disc(bx, 62, 26), T.red); pop.outline(disc(bx, 62, 26), 6, { closed: true }); }
  pop.fill(rectPts(-58, 102, 116, 18), T.blue);
  pop.restore();
  slip('VMU MEMORY CARD', 540, 1218, 44, seg(lt, 1.5, 1.95), -.03, T.blue);
}
function cardSales(t, lt) {
  ground(T.paper, { r: .24 });
  const cp = E(seg(lt, .45, 2.3));
  const n = Math.round(225000 * cp / 500) * 500;
  headline(n.toLocaleString('en-GB'), 540, 468, 196, T.red, T.blue, seg(lt, .05, .45));
  const grounds = [T.red, T.yellow, T.blue];
  for (let k = 0; k < 15; k++) {
    const i = k % 5, j = (k / 5) | 0, x = 150 + i * 195, y = 700 + j * 168;
    const p = E(seg(lt, .5 + k * k * .0075, .8 + k * k * .0075));
    if (p <= 0) continue;
    pop.save(); pop.translate(x, y); pop.scale(1.2 - .2 * p); pop.rotate(((k * 37) % 5 - 2) * .01); pop.translate(-x, -y);
    pop.fill(rectPts(x - 90, y - 76, 180, 152), grounds[(i + j) % 3]);
    pop.outline(rectPts(x - 90, y - 76, 180, 152), 6, { closed: true });
    dreamcast(x, y + 2, 150, t, { mini: true, tilt: ((k * 53) % 5 - 2) * .02 });
    pop.restore();
  }
  slip('SOLD IN 24 HOURS', 540, 1218, 46, seg(lt, .35, .8), -.03, T.blue);
}
function ps2Tower(x, y, w, t) {
  const h = w * 1.9;
  pop.save(); pop.translate(x, y);
  pop.shape(rrect(-w / 2, -h / 2, w, h, 18), { b: .55, r: .18 }, 11, { closed: true });
  for (let i = 0; i < 6; i++) pop.line([[-w / 2 + 16, -h / 2 + 40 + i * (h - 80) / 5], [w / 2 - 16, -h / 2 + 40 + i * (h - 80) / 5]], 7);
  pop.fill(disc(0, h * .36, w * .13), T.yellow); pop.outline(disc(0, h * .36, w * .13), 6, { closed: true });
  pop.restore();
}
function cardPs2(t, lt) {
  ground(T.blue, { y: .24 });
  headline('THEN DVD ARRIVED', 540, 458, 130, T.yellow, T.red, seg(lt, .05, .45));
  dreamcast(330, 1010 + bob(t) * 6, 470, t, { tilt: -.03 });
  const tp = E(seg(lt, .6, 1.15));
  if (tp > 0) {
    pop.save(); pop.translate(790, 920); pop.scale(1.16 - .16 * tp); pop.translate(-790, -920);
    ps2Tower(790, 920, 250, t);
    pop.restore();
  }
  // DVD disc leaning on the tower, shine turning (period 3 s)
  const dp = E(seg(lt, 1.5, 2.0));
  if (dp > 0) {
    pop.save(); pop.translate(598, 1115); pop.scale(dp);
    pop.fill(disc(0, 0, 105), { b: .30 }); pop.outline(disc(0, 0, 105), 8, { closed: true });
    pop.fill(disc(0, 0, 34), T.paper); pop.outline(disc(0, 0, 34), 6, { closed: true });
    const a = t * Math.PI * 2 / 3;
    pop.fill(pop.ribbon([[Math.cos(a) * 44, Math.sin(a) * 44], [Math.cos(a) * 96, Math.sin(a) * 96]], 20, { taper: .2, tmin: .4 }), T.yellow);
    pop.restore();
  }
  slip('PLAYSTATION 2 · BUYERS WAITED', 540, 1218, 40, seg(lt, 2.1, 2.55), -.03, T.red);
}
function cardQuestion(t, lt) {
  ground(T.paper, { b: .22 });
  pop.fill(rectPts(-60, 760, 600, 700), T.yellow);
  pop.fill(rectPts(540, 760, 600, 700), { b: .38 });
  headline('TEAM DREAMCAST', 540, 448, 118, T.red, T.blue, seg(lt, .02, .3));
  headline('OR TEAM', 540, 568, 96, T.blue, T.red, seg(lt, .15, .43));
  headline('PLAYSTATION 2?', 540, 692, 118, T.blue, T.red, seg(lt, .28, .56));
  dreamcast(275, 1015 + bob(t) * 6, 440, t, { tilt: -.03 });
  ps2Tower(800, 985, 235, t);
  slip('PICK ONE', 540, 1218, 46, seg(lt, .7, 1.1), -.03, T.red);
}
function cardCoda(t, lt) {
  ground(T.yellow, { r: .26 });
  headline('THE IDEA STAYED', 540, 468, 146, T.blue, T.red, seg(lt, .05, .45));
  pop.fill(disc(540, 985, 330), T.red);
  pop.fill(disc(540, 985, 262), T.paper);
  dreamcast(540, 990 + bob(t) * 7, 620, t, { tilt: -.02 });
  rings(848, 800 + bob(t) * 5, t, T.blue, 170);
  rings(232, 800 + bob(t) * 5, t + .75, T.red, 170);
  slip('SEGA QUIT CONSOLES · 2001', 540, 1218, 42, seg(lt, .8, 1.25), -.03, T.blue);
}
function cardEnd(t, lt) {
  const p = seg(lt, 0.95, 1.75);   // morph back into the hook frame by t=30
  const te = lerp(t, 30, E(p));    // phase-lock bob/swirl/rings to frame 0
  hookFrame(t, 'end', p, te);
}
const DRAW = [cardHook, cardLaunch, cardModem, cardVmu, cardSales, cardPs2, cardQuestion, cardCoda, cardEnd];
function cardAtTime(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c) i = j; }); return i; }

function drawCue(t) {
  pop.fill(rectPts(150, 300, 780, 34), T.paper);
  pop.outline(rectPts(150, 300, 780, 34), 4, { closed: true });
  pop.text('Sources: Sega histories · launch reports', 540, 318,
    { size: 25, font: 'Archivo', weight: '700' });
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
  const settle = idx === 0 || idx === 8 ? 1 : E(seg(lt, 0, .38));
  const off = 1 + (1 - settle) * 5;
  let mask = [1, 1, 1, 1];
  if (idx === 3) { // plate by plate on the VMU card (red first: never a blank sheet)
    mask = lt < .14 ? [1, 0, 0, 0] : lt < .28 ? [1, 1, 0, 0] : lt < .42 ? [1, 1, 1, 0] : [1, 1, 1, 1];
  }
  pop.present({ cell: 7, off: [[off, -off * .7], [-off * .8, off * .6], [off * .5, off]], offMax: 9, age: .06, rough: .08, mask });
}
export function buildEvents() {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  CARDS.slice(1, 8).forEach(c => add(c, 'thud', { g: .9 }));
  add(27.90, 'thud', { g: .7 });
  add(0.35, 'pop', { g: .8, n: 2 });                 // ONLINE FIRST slip
  add(3.57, 'pop', { g: .75, n: 4 });                // date slip
  add(6.47, 'thud', { g: .95 });                     // $199 stamp
  add(9.06, 'whoosh', { g: .6 });                    // cord draws
  add(9.76, 'pop', { g: .8, n: 6 });                 // globe
  [12.39, 12.53, 12.67, 12.81].forEach(x => add(x, 'tok', { g: .7 }));  // plates
  add(13.44, 'thud', { g: .85 });                    // VMU lands
  add(13.64, 'ding', { g: .7 });                     // screen lights
  for (let k = 0; k < 15; k += 2) add(15.51 + k * k * .0075, 'tick', { g: .5, n: k });
  add(17.95, 'ding', { g: .7 });                     // counter lands
  add(19.0, 'thud', { g: .9 });                      // tower
  add(19.9, 'pop', { g: .8, n: 5 });                 // DVD disc
  add(22.69, 'ding', { g: .75 });                    // question
  add(25.55, 'pop', { g: .75, n: 3 });               // coda slip
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
