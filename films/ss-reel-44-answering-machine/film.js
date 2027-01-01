// Answering machine — Silicon Sagas Reel 44. Pop Art, portrait 1080x1920, 30 s.
// Native pop-art print engine (engine/pop.js, WebGL2 Ben-Day plates) unchanged
// from Reel 41 (Rule 2, no downgrade; core/ and styles/ untouched).
// Signature format: big hook claim frame 1 (Anton, offset shadow), large
// generic stylised answering machine in motion (two mini-cassettes, blinking
// message light, big buttons), either/or question card spoken and shown at
// 21.15 s before the payoff, series-promise end card 27.90-30.0 s morphing
// back into the hook frame (motion phase-locked to frame 0, loop lands clean).
// Bright poster grounds throughout. Generic artwork only, no brand logos or
// trade dress, never a real photo.
import { clamp, lerp, seg, E } from './ease.js';
import { createPop, T, rectPts, ellipsePts } from './engine/pop.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 2.85, 6.55, 9.85, 13.15, 16.75, 21.15, 23.20, 27.90];
let WORDS = {}, LINES = [], pop = null;
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 2.85, text: 'The phone company hid the answering machine.' },
  { id: 'v2', t: 2.85, end: 6.55, text: 'In 1934, Bell Labs built one that recorded messages on tape.' },
  { id: 'v3', t: 6.55, end: 9.85, text: 'The company kept it under wraps, afraid it would mean fewer calls.' },
  { id: 'v4', t: 9.85, end: 13.15, text: 'After the 1984 breakup, the little box finally came home to stay.' },
  { id: 'v5', t: 13.15, end: 16.75, text: 'Your greeting lived on one tiny cassette. Incoming messages landed on another.' },
  { id: 'v6', t: 16.75, end: 21.15, text: 'A blinking light counted them while you listened live, hand hovering over the phone.' },
  { id: 'v7', t: 21.15, end: 23.20, text: 'Screen it or pick up?' },
  { id: 'v8', t: 23.20, end: 27.90, text: 'Voicemail swallowed the box, and the blinking light became a phone notification.' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));

const bob = t => Math.sin(Math.PI * t);
const blinkOn = t => ((t % 1) + 1) % 1 < .55;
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
function stamp(str, x, y, size, p, ink = T.red, tilt = -.09, pulse = 0) {
  if (p <= 0) return;
  const s = (1 + (1 - E(p)) * .55) * (1 + pulse);
  pop.save(); pop.translate(x, y); pop.rotate(tilt); pop.scale(s);
  const w = pop.measure(str, { size, font: 'ArchivoBlack' }) + 56, h = size * 1.66;
  pop.fill(rectPts(-w / 2, -h / 2, w, h), T.paper);
  pop.outline(rectPts(-w / 2, -h / 2, w, h), 9, { closed: true });
  pop.text(str, 0, size * .04, { size, font: 'ArchivoBlack', fill: ink });
  pop.restore();
}
// One mini-cassette window: two reels turning (period 2.5 s, loop-safe).
function cassette(x, y, w, h, t, label, labelSize) {
  pop.shape(rrect(x - w / 2, y - h / 2, w, h, 18), { b: .8 }, 8, { closed: true });
  pop.shape(rrect(x - w / 2 + 14, y - h / 2 + 14, w - 28, h - 28, 12), T.paper, 5, { closed: true });
  const rr = h * .30;
  for (const s of [-1, 1]) {
    const cx = x + s * w * .24;
    pop.shape(disc(cx, y, rr), T.yellow, 6, { closed: true });
    const a0 = t * (Math.PI * 2 / 2.5) * (s < 0 ? 1 : -1);
    for (let k = 0; k < 3; k++) {
      const a = a0 + k * Math.PI * 2 / 3;
      pop.line([[cx, y], [cx + Math.cos(a) * rr * .88, y + Math.sin(a) * rr * .88]], Math.max(4, rr * .16));
    }
    pop.fill(disc(cx, y, rr * .22), T.red);
  }
  pop.line([[x - w * .24, y + rr * .92], [x + w * .24, y + rr * .92]], 7);
  if (label) pop.text(label, x, y + h / 2 + labelSize * .78,
    { size: labelSize, font: 'ArchivoBlack', fill: T.blue, outline: 4 });
}
// Generic stylised answering machine, centred at (x, y), width w.
function machine(x, y, w, t, o = {}) {
  const h = w * .60, body = o.body || { y: .42, r: .18 }, lw = Math.max(5, w * .014);
  pop.save(); pop.translate(x, y); pop.rotate(o.tilt || 0);
  if (o.alpha !== undefined) pop.alpha(o.alpha);
  pop.fill(rrect(-w / 2 + 16, -h / 2 + 18, w, h, 34), o.shadow || T.blue);
  pop.shape(rrect(-w / 2, -h / 2, w, h, 34), body, lw + 3, { closed: true });
  // speaker grille, top left
  for (let i = 0; i < 5; i++)
    pop.line([[-w * .42, -h * .40 + i * h * .055], [-w * .10, -h * .40 + i * h * .055]], Math.max(4, w * .012));
  // counter display, top centre-right
  pop.shape(rrect(w * .02, -h * .46, w * .20, h * .20, 10), { b: .85 }, 6, { closed: true });
  pop.text(String(o.count ?? 3), w * .12, -h * .345,
    { size: h * .17, font: 'Anton', fill: T.yellow, outline: 3 });
  // blinking message light, top right
  const on = blinkOn(t);
  if (on) star(w * .40, -h * .36, w * .085, T.yellow, .15);
  pop.shape(disc(w * .40, -h * .36, w * .045), on ? T.red : { r: .45, y: .2 }, 6, { closed: true });
  pop.fill(disc(w * .385, -h * .375, w * .014), T.paper);
  // two cassettes
  const cw = w * .415, ch = h * .34, cy = -h * .02;
  cassette(-w * .235, cy, cw, ch, t, null, w * .052);
  cassette(w * .235, cy, cw, ch, t + .7, null, w * .052);
  // big buttons
  const btns = [[T.red, 'tri'], [T.blue, 'sq'], [T.yellow, 'circ'], [T.paper, 'bars']];
  btns.forEach(([ink, sym], i) => {
    const bx = -w * .33 + i * w * .22, by = h * .36, br = w * .072;
    const press = o.press === i ? Math.abs(bob(t * 1.5)) * br * .18 : 0;
    pop.shape(disc(bx, by + press, br), ink, 7, { closed: true });
    if (sym === 'tri') pop.fill([[bx - br * .34, by - br * .42 + press], [bx - br * .34, by + br * .42 + press], [bx + br * .46, by + press]], T.paper);
    if (sym === 'sq') pop.fill(rectPts(bx - br * .34, by - br * .34 + press, br * .68, br * .68), T.paper);
    if (sym === 'circ') pop.fill(disc(bx, by + press, br * .36), T.red);
    if (sym === 'bars') for (const s of [-1, 1])
      pop.fill(rectPts(bx + s * br * .30 - br * .11, by - br * .40 + press, br * .22, br * .80), T.blue);
  });
  pop.restore();
}
// Classic desk phone, centred at (x, y), width w. lift raises the handset.
function phone(x, y, w, t, o = {}) {
  const h = w * .72, lift = (o.lift || 0) * w * .30, tilt = (o.lift || 0) * -.16;
  pop.save(); pop.translate(x, y);
  pop.fill([[-w * .44 + 14, h * .40 + 16], [w * .44 + 14, h * .40 + 16], [w * .34 + 14, -h * .10 + 16], [-w * .34 + 14, -h * .10 + 16]], o.shadow || T.red);
  pop.shape([[-w * .44, h * .40], [w * .44, h * .40], [w * .34, -h * .10], [-w * .34, -h * .10]],
    o.body || T.blue, Math.max(5, w * .016), { closed: true });
  pop.shape(disc(0, h * .16, w * .20), T.paper, 7, { closed: true });
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4 + .4;
    pop.fill(disc(Math.cos(a) * w * .135, h * .16 + Math.sin(a) * w * .135, w * .032), { b: .8 });
  }
  pop.fill(disc(0, h * .16, w * .05), T.red);
  // coiled cord
  const cord = [];
  for (let i = 0; i <= 40; i++) {
    const p = i / 40;
    cord.push([w * .40 + Math.sin(p * Math.PI * 7) * w * .045, -h * .28 - lift + p * h * .62]);
  }
  pop.line(cord, Math.max(4, w * .013));
  // handset
  pop.save(); pop.translate(0, -h * .30 - lift); pop.rotate(tilt);
  pop.shape(rrect(-w * .46, -w * .075, w * .92, w * .15, w * .07), o.handset || { b: .8 },
    Math.max(5, w * .015), { closed: true });
  for (const s of [-1, 1]) {
    pop.shape(rrect(s * w * .40 - w * .085, -w * .11, w * .17, w * .24, w * .05),
      o.handset || { b: .8 }, Math.max(5, w * .015), { closed: true });
    pop.fill(disc(s * w * .40, w * .01, w * .038), T.yellow);
  }
  pop.restore();
  if (o.ring) for (let i = 0; i < 3; i++) {
    const rr = w * (.30 + i * .13) + Math.abs(bob(t * 2 + i * .3)) * w * .03;
    pop.line(ellipsePts(0, -h * .34 - lift, rr, rr * .62, 28, Math.PI * 1.12, Math.PI * 1.88),
      Math.max(4, w * .014));
  }
  pop.restore();
}
// Simple hovering hand (pop-art mitten with fingers), wrist from top.
function hand(x, y, s, t) {
  const skin = { r: .52, y: .58 }, dy = bob(t * 1.5) * 10;
  pop.save(); pop.translate(x, y + dy); pop.rotate(-.38);
  pop.shape(rrect(-s * .17, -s * .92, s * .36, s * .62, s * .12), skin, 8, { closed: true });
  pop.shape(rrect(-s * .24, -s * 1.02, s * .50, s * .26, s * .08), T.blue, 8, { closed: true });
  pop.shape(rrect(-s * .34, -s * .42, s * .72, s * .62, s * .24), skin, 8, { closed: true });
  for (let i = 0; i < 4; i++) {
    const fx = -s * .30 + i * s * .205, fl = s * (.36 + (i === 1 || i === 2 ? .12 : 0));
    pop.shape(rrect(fx, s * .12, s * .135, fl, s * .065), skin, 7, { closed: true });
  }
  pop.save(); pop.translate(-s * .38, -s * .05); pop.rotate(.65);
  pop.shape(rrect(-s * .07, 0, s * .15, s * .38, s * .07), skin, 7, { closed: true });
  pop.restore();
  pop.restore();
}
function hookFrame(t, mode, p, te = t) {
  ground(T.paper, { b: .22 });
  pop.fill(disc(540, 1012, 348), T.yellow);
  pop.fill(disc(540, 1012, 284), T.red);
  pop.fill(disc(540, 1012, 224), T.paper);
  machine(540, 1014 + bob(te) * 8, 700, te, { labels: true, press: 0, tilt: bob(te + .5) * .012 });
  star(150, 820 + bob(te) * 8, 40, T.red, -.1);
  star(936, 830 + bob(te + .5) * 8, 34, T.blue, .06);
  star(150, 1220 + bob(te + .5) * 8, 32, T.blue, .05);
  if (mode === 'hook') {
    headline('THE PHONE', 540, 420, 126, T.blue, T.yellow, p);
    headline('COMPANY', 540, 546, 126, T.red, T.yellow, p);
    headline('HID IT', 540, 672, 126, T.blue, T.yellow, p);
    stamp('UNDER WRAPS', 858, 760, 34, 1, T.red, -.10, .14 * Math.sin(Math.PI * seg(t, .70, 1.05)));
  } else {
    const out = E(seg(p, 0, .55));
    pop.save(); pop.translate(0, -out * 860);
    headline('FORGOTTEN TECH,', 540, 438, 112, T.blue, T.yellow, 1);
    headline('TWICE A DAY', 540, 572, 128, T.red, T.yellow, 1);
    slip('FOLLOW SILICON SAGAS', 540, 688, 48, 1, -.03, T.blue);
    pop.restore();
    const hp = seg(p, .35, 1);
    if (hp > 0) {
      headline('THE PHONE', 540, 420, 126, T.blue, T.yellow, hp);
      headline('COMPANY', 540, 546, 126, T.red, T.yellow, hp);
      headline('HID IT', 540, 672, 126, T.blue, T.yellow, hp);
      stamp('UNDER WRAPS', 858, 760, 34, hp, T.red, -.10);
    }
  }
}
function cardHook(t, lt) {
  hookFrame(t, 'hook', 1);
  slip('THE ANSWERING MACHINE', 540, 1248, 38, seg(lt, .35, .8), -.03, T.blue);
}
function card1934(t, lt) {
  ground(T.blue, { y: .24 });
  headline('1934', 540, 458, 168, T.yellow, T.red, seg(lt, .05, .45));
  slip('BELL LABS BUILDS ONE', 540, 592, 42, seg(lt, .5, .95), -.03, T.red);
  const rise = E(seg(lt, .45, 1.05));
  machine(425, 1010 + (1 - rise) * 130 + bob(t) * 6, 560, t, { labels: true, count: 1 });
  phone(862, 1062, 278, t, { body: T.red, handset: { r: .85 }, shadow: T.yellow, ring: lt > 1.6 });
  slip('CLARENCE HICKMAN', 380, 1248, 38, seg(lt, 1.5, 1.95), -.03, T.blue);
  slip('LEAVE A MESSAGE', 800, 772, 32, seg(lt, 2.2, 2.65), .04, T.red);
}
function cardFear(t, lt) {
  ground(T.yellow, { r: .26 });
  headline('FEWER CALLS?', 540, 458, 124, T.blue, T.red, seg(lt, .05, .45));
  slip('AT&T KEPT IT QUIET', 540, 592, 42, seg(lt, .5, .95), -.03, T.blue);
  // crate around the machine, lid slides shut
  machine(540, 1032 + bob(t) * 5, 600, t, { labels: true, count: 0 });
  const lid = E(seg(lt, 1.0, 1.7));
  pop.shape(rectPts(150, 780, 780, 470), T.paper, 10, { closed: true });
  // redraw machine inside the crate window (crate front is a frame)
  pop.fill(rectPts(150, 780, 780, 470), T.paper);
  machine(540, 1032 + bob(t) * 5, 600, t, { labels: true, count: 0 });
  pop.outline(rectPts(150, 780, 780, 470), 10, { closed: true });
  for (const px of [150, 930]) pop.fill(rectPts(px - 14, 766, 28, 498), { r: .72, y: .42 });
  pop.outline(rectPts(136, 766, 28, 498), 6, { closed: true });
  pop.outline(rectPts(916, 766, 28, 498), 6, { closed: true });
  pop.save(); pop.translate(0, -lid * 6); pop.rotate(-(1 - lid) * .10);
  pop.shape(rectPts(128, 724 - (1 - lid) * 120, 824, 58), { r: .72, y: .42 }, 9, { closed: true });
  pop.restore();
  stamp('UNDER WRAPS', 540, 900, 52, seg(lt, 1.85, 2.25), T.red, -.08);
  slip('AFRAID OF FEWER CALLS', 540, 1248, 38, seg(lt, 2.3, 2.75), -.03, T.red);
}
function card1984(t, lt) {
  ground(T.paper, { b: .22 });
  headline('1984', 540, 458, 168, T.red, T.yellow, seg(lt, .05, .45));
  slip('THE BOX COMES HOME', 540, 592, 42, seg(lt, .5, .95), -.03, T.blue);
  // house outline
  const hp = E(seg(lt, .45, 1.0));
  pop.save(); pop.translate(0, (1 - hp) * 90 - 16);
  pop.shape([[540, 700], [900, 950], [820, 950], [820, 1252], [260, 1252], [260, 950], [180, 950]],
    T.yellow, 10, { closed: true });
  pop.shape([[540, 700], [900, 950], [180, 950]], T.red, 10, { closed: true });
  pop.fill(rectPts(690, 1060, 92, 192), T.blue);
  pop.outline(rectPts(690, 1060, 92, 192), 7, { closed: true });
  pop.fill(disc(762, 1160, 9), T.yellow);
  pop.shape(rectPts(318, 1010, 110, 110), T.paper, 8, { closed: true });
  pop.line([[373, 1010], [373, 1120]], 6); pop.line([[318, 1065], [428, 1065]], 6);
  machine(482, 1112 + bob(t) * 5, 372, t, { labels: true, count: 2, shadow: T.red });
  pop.restore();
  star(190, 760 + bob(t) * 8, 38, T.blue, -.08);
  star(902, 770 + bob(t + .5) * 8, 34, T.red, .07);
  slip('AFTER THE BREAKUP', 540, 1248, 40, seg(lt, 1.7, 2.15), -.03, T.red);
}
function cardCassettes(t, lt) {
  ground({ b: .38 }, { y: .24 });
  headline('TWO CASSETTES', 540, 458, 118, T.yellow, T.red, seg(lt, .05, .45));
  slip('GREETING + MESSAGES', 540, 592, 42, seg(lt, .5, .95), -.03, T.red);
  machine(540, 972 + bob(t) * 7, 780, t, { labels: true, count: 3, press: 2, shadow: T.red });
  const p1 = seg(lt, 1.1, 1.55), p2 = seg(lt, 2.0, 2.45);
  if (p1 > 0) { star(150, 800, 28, T.yellow, -.1); slip('YOUR GREETING', 300, 738, 32, p1, -.04, T.blue); }
  if (p2 > 0) { star(932, 800, 28, T.red, .1); slip('THEIR MESSAGES', 780, 738, 32, p2, .04, T.red); }
  slip('ONE FOR YOU, ONE FOR THEM', 540, 1248, 36, seg(lt, 2.7, 3.15), -.03, T.blue);
}
function cardScreen(t, lt) {
  ground(T.yellow, { r: .24 });
  headline('LISTEN LIVE', 540, 458, 132, T.blue, T.red, seg(lt, .05, .45));
  slip('HAND HOVERING', 540, 592, 44, seg(lt, .5, .95), -.03, T.blue);
  const count = lt < 1.2 ? 1 : lt < 2.2 ? 2 : 3;
  machine(345, 1018 + bob(t) * 6, 500, t, { labels: true, count, shadow: T.blue });
  phone(815, 1078, 380, t, { body: T.red, handset: { r: .85 }, shadow: T.blue });
  hand(822, 866, 190, t);
  // (speaker grille + HELLO slip carry the live-listening beat)
  slip('HELLO? IT IS ME...', 540, 1248, 38, seg(lt, 1.8, 2.25), -.03, T.red);
  slip('YOU DECIDE', 540, 1248, 40, seg(lt, 3.3, 3.75), -.03, T.blue);
}
function cardQuestion(t, lt) {
  ground(T.paper, { b: .22 });
  pop.fill(rectPts(-60, 760, 600, 700), T.yellow);
  pop.fill(rectPts(540, 760, 600, 700), { b: .38 });
  headline('SCREEN IT', 540, 440, 128, T.red, T.yellow, seg(lt, .02, .26));
  headline('OR', 540, 556, 72, T.blue, T.yellow, seg(lt, .13, .37));
  headline('PICK UP?', 540, 674, 128, T.blue, T.yellow, seg(lt, .24, .48));
  machine(272, 1036 + bob(t) * 7, 430, t, { labels: true, count: 3, shadow: T.red });
  phone(808, 1062, 400, t, { body: T.red, handset: { r: .85 }, shadow: T.yellow, lift: .34 + bob(t + .5) * .12 });
  slip('SCREEN IT', 272, 1248, 40, seg(lt, .45, .75), -.03, T.blue);
  slip('PICK UP', 808, 1248, 40, seg(lt, .6, .9), .03, T.red);
}
function cardPayoff(t, lt) {
  ground(T.paper, { b: .22 });
  headline('VOICEMAIL', 540, 458, 140, T.red, T.yellow, seg(lt, .05, .4));
  slip('IT SWALLOWED THE BOX', 540, 592, 42, seg(lt, .45, .9), -.03, T.blue);
  // smartphone centre; the machine shrinks into its screen
  const shrink = E(seg(lt, .8, 2.0));
  pop.fill(rrect(540 - 205 + 16, 692 + 18, 410, 540, 48), T.blue);
  pop.shape(rrect(540 - 205, 692, 410, 540, 48), { b: .8 }, 10, { closed: true });
  pop.shape(rrect(540 - 172, 734, 344, 428, 26), T.paper, 7, { closed: true });
  pop.fill(disc(540, 1200, 17), T.yellow);
  const mw = lerp(560, 300, shrink);
  machine(540, lerp(982, 924, shrink), mw, t, { labels: shrink < .6, count: 3, shadow: T.red });
  // notification bubble replaces the blinking light
  const np = seg(lt, 2.05, 2.5);
  if (np > 0) {
    const s = .5 + .5 * E(np);
    pop.save(); pop.translate(742, 734); pop.scale(s);
    pop.shape(rrect(-150, -52, 300, 104, 52), T.red, 8, { closed: true });
    pop.shape(disc(-96, 0, 34), T.paper, 6, { closed: true });
    pop.text('3', -96, 3, { size: 46, font: 'Anton', fill: T.red, outline: 3 });
    pop.fill(rectPts(-38, -26, 150, 17), T.paper);
    pop.fill(rectPts(-38, 8, 104, 17), T.yellow);
    pop.restore();
    star(888, 640 + bob(t) * 7, 34, T.yellow, .08);
  }
  slip('THE LIGHT BECAME A NOTIFICATION', 540, 1248, 34, seg(lt, 2.6, 3.05), -.03, T.red);
}
function cardEnd(t, lt) {
  const p = seg(lt, 0.95, 1.75);
  const te = lerp(t, 30, E(p));
  hookFrame(t, 'end', p, te);
}
const DRAW = [cardHook, card1934, cardFear, card1984, cardCassettes, cardScreen, cardQuestion, cardPayoff, cardEnd];
function cardAtTime(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c) i = j; }); return i; }

function drawCue(t) {
  pop.fill(rectPts(60, 300, 960, 34), T.paper);
  pop.outline(rectPts(60, 300, 960, 34), 4, { closed: true });
  pop.text('Sources: Wikipedia · Smithsonian', 540, 318, { size: 24, font: 'Archivo', weight: '700' });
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
  add(0.88, 'thud', { g: .85 });            // UNDER WRAPS stamp
  add(1.25, 'chirp', { g: .6 });            // message beep
  [3.4, 3.9].forEach((x, i) => add(x, 'pop', { g: .65, n: i + 3 }));
  add(4.45, 'ding', { g: .6 });             // phone ring beat
  add(5.15, 'chirp', { g: .55 });           // leave a message beep
  add(7.6, 'thud', { g: .8 });              // crate lid
  add(8.45, 'thud', { g: .85 });            // stamp
  [10.6, 11.1].forEach((x, i) => add(x, 'pop', { g: .65, n: i + 5 }));
  add(11.6, 'ding', { g: .6 });
  [14.3, 15.2].forEach((x, i) => add(x, 'chirp', { g: .55, n: i }));
  add(15.9, 'pop', { g: .7, n: 7 });
  [17.95, 18.95, 19.95].forEach((x, i) => add(x, 'tick', { g: .5, n: i })); // counter 1-2-3
  add(18.6, 'chirp', { g: .55 });           // greeting beep
  add(20.1, 'ding', { g: .6 });
  add(21.45, 'ding', { g: .75 });           // question
  add(22.05, 'pop', { g: .7, n: 4 });
  add(24.1, 'pop', { g: .6, n: 2 });        // machine shrinks in
  add(25.3, 'ding', { g: .7 });             // notification
  [25.7, 26.05, 26.4].forEach((x, i) => add(x, 'pop', { g: .6, n: i + 4 }));
  add(26.9, 'chime', { g: .7 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
