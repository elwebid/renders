// Furby — Silicon Sagas Reel 41. Pop Art, portrait 1080x1920, 30 s.
// Native pop-art print engine (engine/pop.js, WebGL2 Ben-Day plates) copied
// unchanged from Reel 38 (Rule 2, no downgrade; core/ and styles/ untouched).
// Signature format: big hook claim frame 1 (Anton, offset shadow), large
// generic stylised furry owl-like robot in motion, either/or question card
// spoken and shown at 21.15 s before the payoff, series-promise end card
// 27.90-30.0 s morphing back into the hook frame (motion phase-locked to
// frame 0, loop lands clean). Bright poster grounds throughout, NSA beat
// included. Generic artwork only, no copied logos, never a real photo.
import { clamp, lerp, seg, E } from './ease.js';
import { createPop, T, rectPts, ellipsePts } from './engine/pop.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 2.65, 7.05, 11.25, 14.55, 17.55, 21.15, 23.20, 27.90];
let WORDS = {}, LINES = [], pop = null;
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 2.65, text: 'The NSA banned Furby from its own building.' },
  { id: 'v2', t: 2.65, end: 7.05, text: 'Tiger launched the furry robot in October 1998 for about thirty-five dollars.' },
  { id: 'v3', t: 7.05, end: 11.25, text: 'It sold 1.8 million that year, and scarce ones resold for over one hundred dollars.' },
  { id: 'v4', t: 11.25, end: 14.55, text: 'A new Furby spoke Furbish, then seemed to learn English.' },
  { id: 'v5', t: 14.55, end: 17.55, text: 'Week by week, more English appeared, as if it was listening.' },
  { id: 'v6', t: 17.55, end: 21.15, text: 'In January 1999, the NSA feared it could repeat classified talk.' },
  { id: 'v7', t: 21.15, end: 23.20, text: 'Cute or creepy?' },
  { id: 'v8', t: 23.20, end: 27.90, text: 'It could not record one word. Over forty million sold in three years.' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));

const bob = t => Math.sin(Math.PI * t);
const blinkAt = t => { const p = ((t % 2) + 2) % 2; return p > 1.80 ? Math.sin((p - 1.80) / .20 * Math.PI) : 0; };
function rrect(x, y, w, h, r) {
  const pts = [], n = 6;
  for (const [cx, cy, a0] of [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]])
    for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI / 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return pts;
}
const disc = (x, y, r) => ellipsePts(x, y, r, r, 64);
function ground(ink, dotInk) {
  pop.fill(rectPts(-60, -60, W + 120, H + 120), ink);
  if (dotInk) {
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
function star(x, y, s, ink, tilt = 0) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * .45 : s;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  pop.save(); pop.translate(x, y); pop.rotate(tilt);
  pop.shape(pts, ink, Math.max(4, s * .10), { closed: true });
  pop.restore();
}
function stamp(str, x, y, size, p, ink = T.red, tilt = -.09) {
  if (p <= 0) return;
  const s = 1 + (1 - E(p)) * .55;
  pop.save(); pop.translate(x, y); pop.rotate(tilt); pop.scale(s);
  const w = pop.measure(str, { size, font: 'ArchivoBlack' }) + 56, h = size * 1.66;
  pop.fill(rectPts(-w / 2, -h / 2, w, h), T.paper);
  pop.outline(rectPts(-w / 2, -h / 2, w, h), 9, { closed: true });
  pop.text(str, 0, size * .04, { size, font: 'ArchivoBlack', fill: ink });
  pop.restore();
}
function eggPts(w, h, phase = 0) {
  const pts = [], n = 72;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
    const taper = 1 - .20 * Math.max(0, -s) + .04 * Math.max(0, s);
    const fur = 1 + .045 * Math.sin(a * 22 + phase);
    pts.push([c * w / 2 * taper * fur, s * h / 2 * fur]);
  }
  return pts;
}
function furby(x, y, h, o = {}) {
  const w = h * .84, body = o.body || { b: 1 }, belly = o.belly || T.paper;
  const earInk = o.ear || T.red, lid = o.lid || 0, wig = o.wig || 0;
  pop.save(); pop.translate(x, y); pop.rotate(o.tilt || 0);
  if (o.alpha !== undefined) pop.alpha(o.alpha);
  const lw = Math.max(4, h * .016);
  for (const s of [-1, 1]) {
    pop.save(); pop.translate(s * w * .33, -h * .30);
    pop.rotate(s * (.34 + (o.droop || 0) * .55) + wig * s * .14);
    const earPts = [[-w * .15, h * .02], [-w * .17, -h * .14], [-w * .08, -h * .27], [w * .03, -h * .335],
      [w * .14, -h * .24], [w * .16, -h * .08], [w * .10, h * .02]];
    pop.shape(earPts, body, lw, { closed: true });
    pop.shape(earPts.map(([px, py]) => [px * .52, py * .62 - h * .055]), earInk,
      Math.max(3, lw * .7), { closed: true });
    pop.restore();
  }
  for (const s of [-1, 1]) {
    pop.save(); pop.translate(s * w * .47, h * .10); pop.rotate(s * .5);
    pop.shape(ellipsePts(0, 0, w * .13, h * .21, 36), o.wing || body, lw, { closed: true });
    pop.restore();
  }
  for (const s of [-1, 1])
    pop.shape(ellipsePts(s * w * .23, h * .485, w * .20, h * .065, 36), o.feet || { r: .55, y: 1 }, lw, { closed: true });
  pop.shape(eggPts(w, h, o.phase || 0), body, Math.max(5, h * .019), { closed: true });
  pop.over(ellipsePts(0, h * .30, w * .40, h * .20, 48), o.shade || { b: .35 });
  pop.shape(ellipsePts(0, h * .22, w * .27, h * .23, 48), belly, Math.max(3, lw * .75), { closed: true });
  for (const dx of [-.10, 0, .10])
    pop.shape(ellipsePts(dx * w, -h * .505, w * .085, h * .075, 28), body, lw, { closed: true });
  pop.shape(ellipsePts(0, -h * .16, w * .35, h * .27, 56), T.paper, lw, { closed: true });
  for (const s of [-1, 1]) pop.fill(disc(s * w * .295, -h * .015, w * .065), { r: .42 });
  const look = o.look || [0, 0], er = w * .145, ey = -h * .225;
  for (const s of [-1, 1]) {
    const ex = s * w * .175;
    pop.line(ellipsePts(ex, ey - er * 1.05, er * .95, er * .55, 24, Math.PI * 1.15, Math.PI * 1.85),
      Math.max(4, h * .018));
    pop.shape(disc(ex, ey, er), T.paper, lw, { closed: true });
    pop.fill(disc(ex + look[0] * er * .36, ey + look[1] * er * .36, er * .47), { b: .92 });
    pop.fill(disc(ex + look[0] * er * .36 - er * .15, ey + look[1] * er * .36 - er * .15, er * .15), T.paper);
    if (lid > .02) {
      pop.save(); pop.clip(disc(ex, ey, er));
      pop.fill(rectPts(ex - er, ey - er, er * 2, er * 2 * lid), body);
      pop.restore();
      pop.line([[ex - er * .92, ey - er + er * 2 * lid], [ex + er * .92, ey - er + er * 2 * lid]],
        Math.max(3, h * .013));
    }
  }
  const open = (o.beak || 0) * h * .035;
  pop.shape([[ -w * .19, -h * .065], [w * .19, -h * .065], [0, h * .045]], { r: .55, y: 1 }, lw, { closed: true });
  pop.shape([[ -w * .13, h * .02 + open], [w * .13, h * .02 + open], [0, h * .095 + open]],
    { r: .85, y: .55 }, Math.max(3, lw * .8), { closed: true });
  pop.restore();
}
function priceTag(str, x, y, size, p, tilt = .10) {
  if (p <= 0) return;
  const s = .4 + .6 * E(p);
  pop.save(); pop.translate(x, y - (1 - E(p)) * 160); pop.rotate(tilt); pop.scale(s);
  star(0, 0, size * 1.55, T.yellow, .12);
  pop.text(str, 0, size * .05, { size, font: 'Anton', fill: T.red, outline: Math.max(6, size * .09) });
  pop.restore();
}
function noBadge(x, y, r, p, t, pulse = 0) {
  if (p <= 0) return;
  const s = (1 + (1 - E(p)) * .6) * (1 + pulse);
  pop.save(); pop.translate(x, y); pop.scale(s);
  pop.shape(disc(0, 0, r), T.paper, Math.max(6, r * .09), { closed: true });
  furby(0, r * .08, r * 1.25, { body: { b: 1 }, wig: bob(t) });
  const ring = [];
  for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2; ring.push([Math.cos(a) * r * .90, Math.sin(a) * r * .90]); }
  pop.fill(pop.ribbon(ring, r * .20, { taper: 0 }), T.red);
  pop.save(); pop.rotate(Math.PI / 4);
  pop.fill(rectPts(-r * .92, -r * .10, r * 1.84, r * .20), T.red);
  pop.restore();
  pop.restore();
}
function hookFrame(t, mode, p, te = t) {
  ground(T.paper, { b: .22 });
  pop.fill(disc(540, 1025, 345), T.yellow);
  pop.fill(disc(540, 1025, 282), T.red);
  pop.fill(disc(540, 1025, 222), T.paper);
  furby(540, 1028 + bob(te) * 9, 485, { body: { b: 1 }, tilt: bob(te + .5) * .022,
    look: [bob(te + .5) * .7, -.15], lid: blinkAt(te), wig: bob(te),
    beak: .35 + .35 * bob(te + .5) });
  star(165, 800 + bob(te) * 8, 42, T.red, -.1);
  star(168, 1188 + bob(te + .5) * 8, 34, T.blue, .05);
  star(922, 1180 + bob(te) * 8, 32, T.red, -.06);
  if (mode === 'hook') {
    headline('BANNED', 540, 438, 140, T.red, T.yellow, p);
    headline('BY THE', 540, 572, 104, T.blue, T.yellow, p);
    headline('NSA', 540, 692, 140, T.red, T.yellow, p);
    noBadge(878, 812, 102, 1, t, .16 * Math.sin(Math.PI * seg(t, .70, 1.05)));
  } else {
    const out = E(seg(p, 0, .55));
    pop.save(); pop.translate(0, -out * 860);
    headline('FORGOTTEN TECH,', 540, 438, 112, T.blue, T.yellow, 1);
    headline('TWICE A DAY', 540, 572, 128, T.red, T.yellow, 1);
    slip('FOLLOW SILICON SAGAS', 540, 688, 48, 1, -.03, T.blue);
    pop.restore();
    const hp = seg(p, .35, 1);
    if (hp > 0) {
      headline('BANNED', 540, 438, 140, T.red, T.yellow, hp);
      headline('BY THE', 540, 572, 104, T.blue, T.yellow, hp);
      headline('NSA', 540, 692, 140, T.red, T.yellow, hp);
      noBadge(878, 812, 102, hp, te);
    }
  }
}
function cardHook(t, lt) {
  hookFrame(t, 'hook', 1);
  slip('THE FURRY ROBOT', 540, 1245, 38, seg(lt, .35, .8), -.03, T.blue);
}
function cardLaunch(t, lt) {
  ground(T.blue, { y: .24 });
  headline('OCT 1998', 540, 458, 150, T.yellow, T.red, seg(lt, .05, .45));
  slip('TIGER LAUNCHES FURBY', 540, 592, 40, seg(lt, .5, .95), -.03, T.red);
  pop.fill(rectPts(80, 1152, 920, 30), T.paper);
  pop.outline(rectPts(80, 1152, 920, 30), 8, { closed: true });
  pop.fill(rectPts(140, 1182, 26, 62), T.red);
  pop.fill(rectPts(914, 1182, 26, 62), T.red);
  const side = i => E(seg(lt, .55 + i * .4, 1.0 + i * .4));
  if (side(0) > 0) furby(215, 1018 + (1 - side(0)) * -120, 268,
    { body: { r: 1 }, ear: T.yellow, shade: { b: .3 }, look: [.6, -.1], wig: bob(t), lid: blinkAt(t + .4) });
  if (side(1) > 0) furby(865, 1018 + (1 - side(1)) * -120, 268,
    { body: { y: 1 }, ear: T.red, belly: T.paper, shade: { r: .35 }, look: [-.6, -.1], wig: bob(t + .5), lid: blinkAt(t + 1.1) });
  furby(540, 972 + bob(t) * 8, 392, { body: { b: 1 }, look: [bob(t + .5) * .6, -.2],
    wig: bob(t), lid: blinkAt(t), beak: .4 + .4 * bob(t + .5) });
  priceTag('$35', 868, 778, 82, seg(lt, 1.55, 2.0), .10);
  slip('ABOUT THIRTY-FIVE DOLLARS', 540, 1245, 36, seg(lt, 2.5, 2.95), -.03, T.red);
}
function cardSales(t, lt) {
  ground(T.yellow, { r: .26 });
  const n = 1.8 * E(seg(lt, .25, 1.85));
  headline(n.toFixed(1) + ' MILLION', 540, 458, 132, T.blue, T.red, seg(lt, .05, .45));
  slip('SOLD IN 1998', 540, 592, 44, seg(lt, .5, .95), -.03, T.blue);
  furby(205, 1085 + bob(t + .5) * 6, 250, { body: { r: 1 }, ear: T.yellow, shade: { b: .3 },
    look: [.7, 0], wig: bob(t + .5), lid: blinkAt(t + .7) });
  furby(540, 1022 + bob(t) * 8, 420, { body: { b: 1 }, look: [bob(t) * .7, -.15],
    wig: bob(t), lid: blinkAt(t), beak: .45 + .4 * bob(t + .5) });
  furby(878, 1085 + bob(t) * 6, 250, { body: { y: 1 }, ear: T.red, shade: { r: .35 },
    look: [-.7, 0], wig: bob(t), lid: blinkAt(t + 1.2) });
  priceTag('$100+', 852, 838, 70, seg(lt, 2.15, 2.6), -.08);
  slip('SCARCE ONES RESOLD', 540, 1245, 40, seg(lt, 2.85, 3.3), -.03, T.red);
}
function cardFurbish(t, lt) {
  ground(T.paper, { b: .22 });
  headline('FURBISH', 540, 458, 152, T.red, T.yellow, seg(lt, .05, .45));
  slip('ITS FIRST LANGUAGE', 540, 592, 42, seg(lt, .5, .95), -.03, T.blue);
  furby(540, 1028 + bob(t) * 8, 470, { body: { b: .62, y: .35 }, ear: T.red, shade: { b: .3 },
    look: [bob(t + .5) * .8, -.1], wig: bob(t), lid: blinkAt(t),
    beak: .5 + .5 * Math.abs(bob(t * 1.5)) });
  const words = [['KAH-DAH', 222, 828, -.05, T.red], ['LOO-LOO', 858, 828, .05, T.blue],
    ['EE-DAY', 222, 1172, .04, T.blue], ['BOO-BOO', 858, 1172, -.04, T.red]];
  words.forEach(([s, x, y, tilt, ink], i) =>
    slip(s, x, y, 40, seg(lt, .75 + i * .5, 1.2 + i * .5), tilt, ink));
}
function cardEnglish(t, lt) {
  ground({ b: .38 }, { y: .24 });
  headline('MORE ENGLISH', 540, 458, 128, T.yellow, T.red, seg(lt, .05, .45));
  slip('WEEK BY WEEK', 540, 592, 44, seg(lt, .5, .95), -.03, T.red);
  furby(540, 1008 + bob(t) * 8, 440, { body: { b: 1 }, look: [bob(t) * .8, -.15],
    wig: bob(t), lid: blinkAt(t), beak: .45 + .45 * Math.abs(bob(t * 1.5 + .5)) });
  const swap = (a, b, x, y, at, tilt, ink) => {
    const p = seg(lt, at, at + .4);
    slip(p < .5 ? a : b, x, y, 42, seg(lt, .55, 1.0), tilt, ink);
    if (p > 0 && p < 1) star(x, y - 78, 26, T.yellow, .1);
  };
  swap('KAH-DAH', 'HELLO', 228, 848, 1.15, -.05, T.red);
  swap('LOO-LOO', 'FRIEND', 852, 848, 1.85, .05, T.blue);
  for (let i = 0; i < 3; i++) {
    const on = lt > .7 + i * .65, cx = 340 + i * 200;
    pop.save(); pop.translate(cx, 1224); pop.rotate((i - 1) * .03);
    pop.fill(rectPts(-72 + 10, -40 + 10, 144, 80), T.red);
    pop.shape(rrect(-72, -40, 144, 80, 16), on ? T.yellow : T.paper, 7, { closed: true });
    pop.text('W' + (i + 1), 0, 3, { size: 46, font: 'ArchivoBlack', fill: on ? T.red : T.blue });
    pop.restore();
  }
}
function cardNsa(t, lt) {
  ground(T.yellow, { r: .24 });
  headline('JAN 1999', 540, 458, 150, T.blue, T.red, seg(lt, .05, .45));
  slip('THE NSA FEARS A SPY', 540, 592, 42, seg(lt, .5, .95), -.03, T.blue);
  const bx = 150, by = 742, bw = 540, bh = 452;
  pop.fill(rectPts(bx + 16, by + 16, bw, bh), T.blue);
  pop.shape(rectPts(bx, by, bw, bh), T.paper, 10, { closed: true });
  pop.fill(rectPts(bx, by, bw, 74), { b: .62 });
  pop.outline(rectPts(bx, by, bw, 74), 8, { closed: true });
  pop.text('NSA', bx + bw / 2, by + 40, { size: 52, font: 'Anton', fill: T.paper, outline: 6 });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
    const lit = (r * 5 + c + Math.floor(lt * 1.4)) % 4 === 0;
    pop.shape(rectPts(bx + 42 + c * 98, by + 108 + r * 92, 66, 62), lit ? T.yellow : { b: .38 }, 6, { closed: true });
  }
  pop.shape(rectPts(bx + bw / 2 - 52, by + bh - 118, 104, 118), { b: .62 }, 8, { closed: true });
  stamp('CLASSIFIED', bx + bw / 2, by + 250, 46, seg(lt, 1.35, 1.75), T.red, -.08);
  for (let i = 0; i < 9; i++) pop.fill(rectPts(120 + i * 72, 1152, 14, 92), { b: .8 });
  pop.fill(rectPts(104, 1178, 640, 16), { b: .8 });
  pop.outline(rectPts(104, 1178, 640, 16), 5, { closed: true });
  furby(848, 1048 + bob(t) * 7, 356, { body: { b: 1 }, look: [-.75, -.1],
    wig: bob(t), lid: blinkAt(t), beak: .3 + .3 * bob(t + .5) });
  noBadge(918, 738, 66, seg(lt, 2.15, 2.55), t);
  slip('IT MIGHT REPEAT CLASSIFIED TALK', 540, 1248, 33, seg(lt, 2.55, 3.0), -.03, T.red);
}
function cardQuestion(t, lt) {
  ground(T.paper, { b: .22 });
  pop.fill(rectPts(-60, 760, 600, 700), T.yellow);
  pop.fill(rectPts(540, 760, 600, 700), { b: .38 });
  headline('CUTE', 540, 440, 140, T.red, T.yellow, seg(lt, .02, .26));
  headline('OR', 540, 556, 72, T.blue, T.yellow, seg(lt, .13, .37));
  headline('CREEPY?', 540, 674, 140, T.blue, T.yellow, seg(lt, .24, .48));
  furby(272, 1022 + bob(t) * 7, 392, { body: { r: .62, y: .30 }, ear: T.yellow, shade: { r: .3 },
    look: [.45, -.1], wig: bob(t), lid: blinkAt(t), beak: .5 });
  star(118, 830 + bob(t) * 6, 36, T.red, -.08);
  furby(808, 1022 + bob(t + 1) * 7, 392, { body: { r: .55, b: .85 }, ear: T.red, shade: { b: .35 },
    look: [-.8, .25], wig: bob(t + 1) * .5, lid: .42 + blinkAt(t + .6) * .5, droop: .8, beak: .08 });
  star(982, 1188 + bob(t + 1) * 6, 32, T.yellow, .08);
  slip('CUTE', 272, 1245, 42, seg(lt, .45, .75), -.03, T.blue);
  slip('CREEPY', 808, 1245, 42, seg(lt, .6, .9), .03, T.red);
}
function micBadge(x, y, p) {
  if (p <= 0) return;
  const s = 1 + (1 - E(p)) * .5;
  pop.save(); pop.translate(x, y); pop.scale(s);
  pop.shape(disc(0, 0, 118), T.yellow, 9, { closed: true });
  pop.shape(rrect(-34, -78, 68, 104, 34), { b: .8 }, 8, { closed: true });
  pop.line(ellipsePts(0, -6, 58, 58, 32, Math.PI * .08, Math.PI * .92), 11);
  pop.fill(rectPts(-8, 48, 16, 34), { b: .8 });
  pop.line([[-42, 84], [42, 84]], 11);
  for (const a of [Math.PI / 4, -Math.PI / 4]) {
    pop.save(); pop.rotate(a);
    pop.fill(rectPts(-104, -13, 208, 26), T.red);
    pop.restore();
  }
  pop.restore();
}
function cardPayoff(t, lt) {
  ground(T.paper, { b: .22 });
  const wallP = seg(lt, 1.65, 2.05);
  if (wallP <= 0) {
    headline('NO RECORDER', 540, 458, 136, T.red, T.yellow, seg(lt, .05, .4));
    slip('IT COULD NOT RECORD', 540, 592, 42, seg(lt, .45, .9), -.03, T.blue);
    furby(468, 1028 + bob(t) * 8, 452, { body: { b: 1 }, look: [.75, -.25],
      wig: bob(t), lid: blinkAt(t), beak: .25 });
    micBadge(838, 868, seg(lt, .65, 1.05));
    slip('NOT ONE WORD', 540, 1245, 42, seg(lt, 1.05, 1.45), -.03, T.red);
  } else {
    headline('40 MILLION', 540, 458, 146, T.blue, T.yellow, seg(lt, 1.7, 2.1));
    slip('SOLD IN THREE YEARS', 540, 592, 42, seg(lt, 2.05, 2.45), -.03, T.red);
    const cols = [[185, { r: 1 }, T.yellow], [362, { y: 1 }, T.red], [540, { b: .62, y: .35 }, T.red],
      [718, { r: .62, y: .30 }, T.blue], [895, { r: .55, b: .85 }, T.yellow]];
    let k = 0;
    for (let r = 0; r < 3; r++) for (const [cx, body, ear] of cols) {
      const p = E(seg(lt, 1.85 + k * .11, 2.2 + k * .11)); k++;
      if (p <= 0 || (r === 1 && cx === 540)) continue;
      furby(cx, 836 + r * 168 + (1 - p) * -70, 178, { body, ear, shade: { b: .28 },
        look: [cx < 540 ? .5 : -.5, 0], wig: bob(t + k * .3), lid: blinkAt(t + k * .37) });
    }
    furby(540, 1032 + bob(t) * 7, 330, { body: { b: 1 }, look: [bob(t + .5) * .6, -.15],
      wig: bob(t), lid: blinkAt(t), beak: .55 });
  }
}
function cardEnd(t, lt) {
  const p = seg(lt, 0.95, 1.75);
  const te = lerp(t, 30, E(p));
  hookFrame(t, 'end', p, te);
}
const DRAW = [cardHook, cardLaunch, cardSales, cardFurbish, cardEnglish, cardNsa, cardQuestion, cardPayoff, cardEnd];
function cardAtTime(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c) i = j; }); return i; }

function drawCue(t) {
  pop.fill(rectPts(60, 300, 960, 34), T.paper);
  pop.outline(rectPts(60, 300, 960, 34), 4, { closed: true });
  pop.text('Sources: Wikipedia · Scientific American', 540, 318, { size: 24, font: 'Archivo', weight: '700' });
  const cue = CUES.find(c => t >= c.t - .05 && t < c.end);
  pop.fill(rectPts(50, 1286, 1008, 142), T.red);
  pop.fill(rectPts(36, 1272, 1008, 142), T.paper);
  pop.outline(rectPts(36, 1272, 1008, 142), 6, { closed: true });
  if (!cue) return;
  const words = cue.text.split(' '), times = WORDS[cue.id] || words.map((_, i) => i * .3);
  const wrap = size => {
    const ls = []; let cur = [];
    for (const w of words) {
      if (pop.measure([...cur, w].join(' '), { size, font: 'Archivo', weight: '700' }) > 920 && cur.length) { ls.push(cur); cur = [w]; }
      else cur.push(w);
    }
    if (cur.length) ls.push(cur);
    return ls;
  };
  let size = 43, lines = wrap(size);
  if (lines.length > 2) { size = 37; lines = wrap(size); }
  if (lines.length > 2) { size = 32; lines = wrap(size); }
  if (lines.length > 2) { size = 28; lines = wrap(size); }
  let idx = 0;
  lines.forEach((lineWords, li) => {
    let x = 78; const y = lines.length === 1 ? 1346 : lines.length === 2 ? 1322 + li * 52 : 1306 + li * 42;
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
  pop.present({ cell: 7, off: [[off, -off * .7], [-off * .8, off * .6], [off * .5, off]], offMax: 9, age: .06, rough: .08 });
}
export function buildEvents() {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  CARDS.slice(1, 8).forEach(c => add(c, 'thud', { g: .9 }));
  add(27.90, 'thud', { g: .7 });
  add(0.35, 'pop', { g: .8, n: 2 });
  add(0.88, 'thud', { g: .85 });
  add(1.25, 'chirp', { g: .6 });
  [3.2, 3.6].forEach((x, i) => add(x, 'pop', { g: .65, n: i + 3 }));
  add(4.35, 'ding', { g: .6 });
  [7.5, 8.0, 8.5, 9.0].forEach((x, i) => add(x, 'tick', { g: .5, n: i }));
  add(9.45, 'ding', { g: .65 });
  [12.15, 12.65, 13.15, 13.65].forEach((x, i) => add(x, 'chirp', { g: .55, n: i }));
  add(15.85, 'pop', { g: .7, n: 5 });
  add(16.55, 'pop', { g: .7, n: 7 });
  [15.25, 15.9, 16.55].forEach((x, i) => add(x, 'tick', { g: .45, n: i }));
  add(19.1, 'thud', { g: .8 });
  add(19.9, 'thud', { g: .85 });
  add(21.45, 'ding', { g: .75 });
  add(22.05, 'pop', { g: .7, n: 4 });
  add(24.05, 'thud', { g: .85 });
  [25.2, 25.55, 25.9, 26.25, 26.6].forEach((x, i) => add(x, 'pop', { g: .6, n: i + 2 }));
  add(26.9, 'chime', { g: .7 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
