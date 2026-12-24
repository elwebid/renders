// Compact disc — Silicon Sagas Reel 28. Pop Art, portrait 1080x1920, 30 s.
// Native pop-art print engine (engine/pop.js, WebGL2 Ben-Day plates) copied
// unchanged from Reel 25 / styles/pop-art/demo/engine/pop.js (Rule 2, no
// downgrade; core/ and styles/ untouched).
// Signature format: big hook claim frame 1 (Anton 438/572/692, yellow offset
// shadow), rainbow-sheen CD large in frame, either/or question card at
// 21.15 s spoken and shown before the payoff, series-promise end card
// 27.90-30.0 s morphing back into the hook frame (motion phase-locked to
// frame 0, loop lands clean).
// Story: shiny side is not where the music lives -> Philips + Sony, Japan
// 1982 -> 74 minutes, no flipping/rewinding -> laser reads pits on one
// spiral -> unwound spiral over five kilometres -> music just under the
// printed label, above thick clear plastic -> question -> label scratch
// erases the song, you guarded the wrong side -> loop.
// Generic CD/player/cassette only; Philips/Sony plain typography, no logos.
import { clamp, lerp, seg, E } from './ease.js';
import { createPop, T, rectPts, ellipsePts } from './engine/pop.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 3.35, 6.90, 11.00, 14.15, 17.35, 21.15, 24.29, 27.90];
let WORDS = {}, LINES = [], pop = null;
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 3.35, text: 'The shiny side of a CD is not where the music lives.' },
  { id: 'v2', t: 3.35, end: 6.90, text: 'Philips and Sony launched the CD in Japan in 1982.' },
  { id: 'v3', t: 6.90, end: 11.00, text: 'One small disc held seventy-four minutes of music, no flipping, no rewinding.' },
  { id: 'v4', t: 11.00, end: 14.15, text: 'A laser reads tiny pits along one spiral track.' },
  { id: 'v5', t: 14.15, end: 17.35, text: 'Unwound, that spiral would stretch more than five kilometres.' },
  { id: 'v6', t: 17.35, end: 21.15, text: 'But the music sits just under the printed label, above thick clear plastic.' },
  { id: 'v7', t: 21.15, end: 24.29, text: 'CD or cassette?' },
  { id: 'v8', t: 24.29, end: 27.90, text: 'A scratch there could erase the song. You guarded the wrong side.' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));

const bob = t => Math.sin(Math.PI * t);            // period 2 s, loop-safe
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
function note(x, y, s, ink, tilt = 0) {
  pop.save(); pop.translate(x, y); pop.rotate(tilt);
  pop.fill(ellipsePts(0, 0, s * .42, s * .30, 32), ink);
  pop.outline(ellipsePts(0, 0, s * .42, s * .30, 32), Math.max(4, s * .09), { closed: true });
  pop.fill(rectPts(s * .30, -s * 1.25, s * .13, s * 1.25), ink);
  pop.fill([[s * .43, -s * 1.25], [s * .95, -s * 1.02], [s * .95, -s * .62], [s * .43, -s * .88]], ink);
  pop.restore();
}
function wedge(x, y, r0, r1, a0, a1) {
  const pts = [], n = 14;
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([x + Math.cos(a) * r1, y + Math.sin(a) * r1]); }
  for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; pts.push([x + Math.cos(a) * r0, y + Math.sin(a) * r0]); }
  return pts;
}
// shiny CD, data side: pale silver-blue ground, rainbow sheen wedges,
// track rings, clear hub. Sheen rocks with bob() so frame 0 == frame 900.
function cdShiny(x, y, r, t) {
  pop.fill(disc(x, y, r), { b: .16 });
  const base = -0.7 + bob(t) * .22;
  const sheens = [{ r: .55, y: .75 }, { y: .85 }, { b: .55, y: .35 }, { b: .62 }, { r: .45, b: .55 }];
  sheens.forEach((ink, k) => {
    const a0 = base + k * .42;
    pop.over(wedge(x, y, r * .30, r * .985, a0, a0 + .34), ink);
    const b0 = base + Math.PI + k * .42;
    pop.over(wedge(x, y, r * .30, r * .985, b0, b0 + .34), ink);
  });
  for (const rr of [.96, .82, .68, .54, .42]) pop.outline(disc(x, y, r * rr), Math.max(3, r * .012), { closed: true });
  pop.outline(disc(x, y, r), Math.max(7, r * .03), { closed: true });
  pop.fill(disc(x, y, r * .30), { b: .30 });
  pop.outline(disc(x, y, r * .30), Math.max(5, r * .02), { closed: true });
  pop.fill(disc(x, y, r * .135), T.paper);
  pop.outline(disc(x, y, r * .135), Math.max(5, r * .02), { closed: true });
}
// label side of a CD: printed red/yellow label, title bars, hub.
function cdLabel(x, y, r, t, o = {}) {
  pop.fill(disc(x, y, r), o.ink || T.red);
  pop.fill(disc(x, y, r * .80), o.ink2 || T.yellow);
  pop.outline(disc(x, y, r * .80), Math.max(4, r * .016), { closed: true });
  pop.outline(disc(x, y, r), Math.max(7, r * .03), { closed: true });
  pop.save(); pop.translate(x, y); pop.rotate(o.tilt || 0);
  pop.text(o.title || 'MUSIC', 0, -r * .52, { size: r * .30, font: 'Anton', fill: T.paper });
  for (let i = 0; i < 3; i++) {
    const w = r * (.92 - i * .16);
    pop.fill(rrect(-w / 2, r * (.34 + i * .17), w, r * .085, r * .04), i === 1 ? T.red : T.paper);
  }
  note(-r * .52, r * .10, r * .20, T.blue, -.06);
  note(r * .52, r * .10, r * .20, T.blue, .06);
  pop.restore();
  pop.fill(disc(x, y, r * .30), T.paper);
  pop.outline(disc(x, y, r * .30), Math.max(5, r * .02), { closed: true });
  pop.fill(disc(x, y, r * .135), { b: .30 });
  pop.outline(disc(x, y, r * .135), Math.max(5, r * .02), { closed: true });
}
// generic cassette tape
function cassette(x, y, w, t, o = {}) {
  const h = w * .64;
  pop.save(); pop.translate(x, y); pop.rotate(o.tilt || 0);
  pop.shape(rrect(-w / 2, -h / 2, w, h, w * .06), o.body || T.blue, Math.max(6, w * .022), { closed: true });
  pop.fill(rrect(-w * .44, -h * .42, w * .88, h * .30, 10), o.label || T.yellow);
  pop.outline(rrect(-w * .44, -h * .42, w * .88, h * .30, 10), 5, { closed: true });
  pop.text(o.title || 'MIX TAPE', 0, -h * .27, { size: w * .115, font: 'ArchivoBlack', fill: T.red });
  pop.fill(rrect(-w * .36, -h * .02, w * .72, h * .34, 12), T.paper);
  pop.outline(rrect(-w * .36, -h * .02, w * .72, h * .34, 12), 6, { closed: true });
  for (const sx of [-1, 1]) {
    const rx = sx * w * .20, ry = h * .15, rr = w * .115;
    pop.fill(disc(rx, ry, rr), { b: .45 });
    pop.outline(disc(rx, ry, rr), 5, { closed: true });
    for (let k = 0; k < 6; k++) {
      const a = t * Math.PI * (sx > 0 ? 1.6 : .7) + k * Math.PI / 3;
      pop.line([[rx, ry], [rx + Math.cos(a) * rr * .8, ry + Math.sin(a) * rr * .8]], Math.max(4, w * .014));
    }
    pop.fill(disc(rx, ry, rr * .30), T.paper);
    pop.outline(disc(rx, ry, rr * .30), 4, { closed: true });
  }
  pop.fill(rrect(-w * .30, h * .36, w * .60, h * .10, 8), o.body || T.blue);
  pop.outline(rrect(-w * .30, h * .36, w * .60, h * .10, 8), 5, { closed: true });
  pop.restore();
  return h;
}
function hookFrame(t, mode, p, te = t) {
  ground(T.paper, { b: .22 });
  pop.fill(disc(540, 1005, 370), T.yellow);
  pop.fill(disc(540, 1005, 300), T.red);
  pop.fill(disc(540, 1005, 238), T.paper);
  cdLabel(828, 838 + bob(te + 1) * 5, 128, te, { tilt: .18 });
  cdShiny(505, 1000 + bob(te) * 4, 252, te);
  for (let k = 0; k < 3; k++) {
    const u = ((te / 2.5 + k / 3) % 1);
    note(250 + k * 120 + Math.sin(u * 6 + k) * 16, 800 - u * 40, 50, [T.red, T.blue, T.red][k], -.1 + k * .08);
  }
  if (mode === 'hook') {
    headline('THE SHINY SIDE', 540, 438, 118, T.blue, T.yellow, p);
    headline('IS NOT WHERE', 540, 572, 124, T.red, T.yellow, p);
    headline('THE MUSIC LIVES', 540, 692, 112, T.blue, T.yellow, p);
  } else {
    const out = E(seg(p, 0, .55));
    pop.save(); pop.translate(0, -out * 840);
    headline('FORGOTTEN TECH,', 540, 438, 112, T.blue, T.yellow, 1);
    headline('TWICE A DAY', 540, 572, 128, T.red, T.yellow, 1);
    slip('FOLLOW SILICON SAGAS', 540, 700, 50, 1, -.03, T.blue);
    pop.restore();
    const hp = seg(p, .35, 1);
    if (hp > 0) {
      headline('THE SHINY SIDE', 540, 438, 118, T.blue, T.yellow, hp);
      headline('IS NOT WHERE', 540, 572, 124, T.red, T.yellow, hp);
      headline('THE MUSIC LIVES', 540, 692, 112, T.blue, T.yellow, hp);
    }
  }
}
function cardHook(t, lt) {
  hookFrame(t, 'hook', 1);
  slip('120 MM · 1.2 MM THIN', 300, 1218, 40, seg(lt, .4, .85), -.05, T.blue);
}
function cardLaunch(t, lt) {
  ground(T.blue, { y: .24 });
  headline('JAPAN · 1982', 540, 462, 148, T.yellow, T.red, seg(lt, .05, .45));
  slip('PHILIPS + SONY LAUNCH THE CD', 540, 596, 38, seg(lt, .5, .95), -.03, T.red);
  const tp = E(seg(lt, .8, 1.5));
  pop.save(); pop.translate(540, 1010 + bob(t) * 4); pop.rotate(-.015);
  pop.shape(rrect(-360, -120, 720, 300, 26), T.paper, 11, { closed: true });
  pop.fill(rrect(-360, -120, 720, 64, 26), T.red);
  pop.text('CD PLAYER', 205, -88, { size: 46, font: 'ArchivoBlack', fill: T.paper });
  const tx = lerp(60, -150, tp);
  pop.fill(rrect(tx - 250, -30, 500, 44, 12), { b: .38 });
  pop.outline(rrect(tx - 250, -30, 500, 44, 12), 7, { closed: true });
  cdShiny(tx, -142, 148, t);
  pop.fill(rrect(150, 40, 170, 62, 10), { b: .40 });
  pop.outline(rrect(150, 40, 170, 62, 10), 6, { closed: true });
  pop.text('▶ 01', 235, 72, { size: 42, font: 'ArchivoBlack', fill: T.yellow });
  for (let i = 0; i < 3; i++) {
    pop.fill(disc(185 + i * 72, 150, 24), [T.red, T.yellow, T.blue][i]);
    pop.outline(disc(185 + i * 72, 150, 24), 5, { closed: true });
  }
  pop.fill(rrect(-330, 118, 300, 26, 10), { b: .30 });
  pop.outline(rrect(-330, 118, 300, 26, 10), 5, { closed: true });
  pop.restore();
  slip('OCTOBER 1982', 540, 1218, 42, seg(lt, 2.2, 2.65), -.04, T.blue);
}
function cardMinutes(t, lt) {
  ground(T.yellow, { r: .26 });
  const cp = E(seg(lt, .1, 1.6));
  const mins = Math.round(74 * cp);
  headline(mins + ' MINUTES', 540, 458, 150, T.blue, T.red, seg(lt, .05, .45));
  slip('ONE SMALL DISC', 540, 592, 42, seg(lt, .5, .95), -.03, T.blue);
  cdLabel(370, 960 + bob(t) * 5, 215, t, { tilt: -.05 });
  const fp = seg(lt, 1.9, 2.9);
  const flip = Math.abs(Math.cos(fp * Math.PI * 2));
  pop.save(); pop.translate(790, 935 + bob(t + 1) * 5); pop.scale(Math.max(.12, flip), 1); pop.translate(-790, -935);
  cassette(790, 935, 360, t, { tilt: .04, title: fp > .5 ? 'SIDE B' : 'SIDE A' });
  pop.restore();
  const xp = E(seg(lt, 2.9, 3.3));
  if (xp > 0) {
    pop.fill(pop.ribbon([[625, 815], [625 + 330 * xp, 815 + 240 * xp]], 22, { taper: .05, tmin: .9 }), T.red);
    pop.fill(pop.ribbon([[955, 815], [955 - 330 * xp, 815 + 240 * xp]], 22, { taper: .05, tmin: .9 }), T.red);
  }
  slip('NO FLIPPING · NO REWINDING', 540, 1218, 38, seg(lt, 2.85, 3.25), -.03, T.red);
}
function cardLaser(t, lt) {
  ground(T.paper, { b: .22 });
  headline('A LASER READS', 540, 458, 132, T.red, T.yellow, seg(lt, .05, .45));
  slip('TINY PITS · ONE SPIRAL TRACK', 540, 592, 38, seg(lt, .5, .95), -.03, T.blue);
  const zp = E(seg(lt, .7, 1.4));
  pop.save(); pop.translate(540, 965); pop.scale(.82 + .18 * zp); pop.translate(-540, -965);
  pop.fill(disc(540, 965, 262), { b: .16 });
  pop.outline(disc(540, 965, 262), 10, { closed: true });
  const turns = 7, pts = [];
  const spin = t * Math.PI / 5;
  for (let i = 0; i <= 420; i++) {
    const u = i / 420, a = spin + u * turns * Math.PI * 2, r = 46 + u * 198;
    pts.push([540 + Math.cos(a) * r, 965 + Math.sin(a) * r]);
  }
  pop.fill(pop.ribbon(pts, 13, { taper: .02, tmin: .95 }), T.blue);
  for (let i = 0; i < 90; i++) {
    const u = (i + .5) / 90, a = spin + u * turns * Math.PI * 2, r = 46 + u * 198;
    if (i % 3 === 2) continue;
    const px = 540 + Math.cos(a) * r, py = 965 + Math.sin(a) * r;
    pop.save(); pop.translate(px, py); pop.rotate(a + Math.PI / 2);
    pop.fill(rrect(-13, -5, 26, 10, 5), T.red);
    pop.restore();
  }
  pop.fill(disc(540, 965, 40), T.paper);
  pop.outline(disc(540, 965, 40), 6, { closed: true });
  pop.restore();
  const la = -0.9 + Math.sin(Math.PI * t / 2) * .35;
  const lx = 540 + Math.cos(la) * 190, ly = 965 + Math.sin(la) * 190;
  const hp = E(seg(lt, 1.2, 1.7));
  if (hp > 0) {
    pop.fill(pop.ribbon([[lx, ly], [862, 792]], 10, { taper: .3, tmin: .5 }), T.red);
    pop.fill(disc(lx, ly, 17), T.yellow);
    pop.outline(disc(lx, ly, 17), 6, { closed: true });
    pop.save(); pop.translate(905, 770); pop.rotate(.1);
    pop.shape(rrect(-72, -42, 144, 84, 16), T.paper, 8, { closed: true });
    pop.fill(disc(-30, 8, 22), T.red);
    pop.outline(disc(-30, 8, 22), 5, { closed: true });
    pop.fill(rectPts(8, -14, 46, 12), { b: .5 });
    pop.fill(rectPts(8, 8, 34, 12), { b: .35 });
    pop.restore();
  }
  slip('PITS AND LANDS · 1.6 µm APART', 540, 1218, 38, seg(lt, 2.3, 2.75), -.03, T.red);
}
function cardSpiral(t, lt) {
  ground(T.blue, { y: .24 });
  headline('OVER 5 KILOMETRES', 540, 458, 118, T.yellow, T.red, seg(lt, .05, .45));
  slip('THE SPIRAL, UNWOUND', 540, 592, 42, seg(lt, .5, .95), -.03, T.red);
  cdShiny(215, 905 + bob(t) * 4, 140, t);
  const up = E(seg(lt, .7, 2.4));
  const pts = [];
  for (let i = 0; i <= 60; i++) {
    const u = i / 60 * up;
    pts.push([lerp(330, 1010, u), 905 + Math.sin(u * Math.PI * 3.2) * 105 * (1 - u * .35) - u * 60]);
  }
  if (pts.length > 1) {
    pop.fill(pop.ribbon(pts, 26, { taper: .15, tmin: .7 }), T.yellow);
    pop.outline(pop.ribbon(pts, 26, { taper: .15, tmin: .7 }), 4, { closed: true });
    for (let i = 0; i < 40; i++) {
      const u = i / 40 * up;
      const px = lerp(330, 1010, u), py = 905 + Math.sin(u * Math.PI * 3.2) * 105 * (1 - u * .35) - u * 60;
      pop.fill(disc(px, py, 5), T.red);
    }
  }
  const kms = ['1 KM', '2 KM', '3 KM', '4 KM', '5 KM'];
  kms.forEach((s, k) => {
    const p = seg(lt, 1.0 + k * .32, 1.3 + k * .32);
    if (p <= 0) return;
    const x = 430 + k * 140;
    pop.line([[x, 1052], [x, 1100]], 7);
    pop.text(s, x, 1138, { size: 38, font: 'ArchivoBlack', fill: T.paper });
  });
  slip('ONE TRACK · ABOUT 5.38 KM', 540, 1218, 40, seg(lt, 2.5, 2.95), -.03, T.blue);
}
function cardLayers(t, lt) {
  ground(T.yellow, { r: .26 });
  headline('UNDER THE LABEL', 540, 458, 132, T.blue, T.red, seg(lt, .05, .45));
  slip('NOT UNDER THE SHINY SIDE', 540, 592, 40, seg(lt, .5, .95), -.03, T.blue);
  const lp = E(seg(lt, .7, 1.3));
  pop.save(); pop.translate(0, (1 - lp) * 160);
  const x0 = 110, x1 = 845, w = x1 - x0;
  pop.fill(rectPts(x0, 745, w, 42), T.red);
  pop.outline(rectPts(x0, 745, w, 42), 7, { closed: true });
  pop.text('PRINTED LABEL', 478, 767, { size: 36, font: 'ArchivoBlack', fill: T.paper });
  pop.fill(rectPts(x0, 787, w, 34), T.yellow);
  pop.outline(rectPts(x0, 787, w, 34), 7, { closed: true });
  for (let i = 0; i < 26; i++) pop.fill(rectPts(x0 + 18 + i * 29, 798, 16, 12), T.blue);
  pop.fill(rectPts(x0, 821, w, 250), { b: .20 });
  pop.outline(rectPts(x0, 821, w, 250), 8, { closed: true });
  for (let i = 0; i < 5; i++) pop.line([[x0 + 40 + i * 170, 1050], [x0 + 150 + i * 170, 845]], 5);
  pop.text('THICK CLEAR PLASTIC', 478, 950, { size: 44, font: 'ArchivoBlack', fill: T.blue });
  pop.fill(rectPts(x0, 1071, w, 26), { b: .45 });
  pop.outline(rectPts(x0, 1071, w, 26), 6, { closed: true });
  pop.restore();
  const l1 = seg(lt, 1.4, 1.8), l2 = seg(lt, 1.9, 2.3), l3 = seg(lt, 2.4, 2.8);
  if (l1 > 0) {
    pop.line([[845, 804], [888, 804]], 6);
    pop.text('MUSIC', 898, 804, { size: 34, font: 'ArchivoBlack', fill: T.red, align: 'left' });
  }
  if (l2 > 0) pop.text('SHINY SIDE ↓', 700, 1140, { size: 38, font: 'ArchivoBlack', fill: T.blue });
  if (l3 > 0) {
    const bx = 250 + Math.sin(Math.PI * t / 2) * 45;
    pop.fill(pop.ribbon([[bx, 1185], [bx, 825]], 12, { taper: .25, tmin: .6 }), T.red);
    pop.fill(disc(bx, 812, 16), T.yellow);
    pop.outline(disc(bx, 812, 16), 6, { closed: true });
  }
  slip('MUSIC HIDES UP TOP', 540, 1218, 40, seg(lt, 3.0, 3.45), -.03, T.red);
}
function cardQuestion(t, lt) {
  ground(T.paper, { b: .22 });
  pop.fill(rectPts(-60, 760, 600, 700), T.yellow);
  pop.fill(rectPts(540, 760, 600, 700), { b: .38 });
  headline('CD', 540, 448, 150, T.red, T.yellow, seg(lt, .02, .3));
  headline('OR', 540, 568, 92, T.blue, T.yellow, seg(lt, .15, .43));
  headline('CASSETTE?', 540, 692, 132, T.blue, T.yellow, seg(lt, .28, .56));
  cdShiny(272, 965 + bob(t) * 6, 185, t);
  cassette(805, 960 + bob(t + 1) * 6, 400, t, { tilt: .03 });
  note(120, 800, 52, T.red, -.08);
  note(960, 800, 52, T.blue, .08);
  slip('PICK ONE', 540, 1218, 46, seg(lt, .7, 1.1), -.03, T.red);
}
function cardPayoff(t, lt) {
  ground(T.blue, { y: .24 });
  headline('THE WRONG SIDE', 540, 458, 132, T.yellow, T.red, seg(lt, .05, .45));
  slip('A LABEL SCRATCH CAN ERASE THE SONG', 540, 592, 36, seg(lt, .5, .95), -.03, T.red);
  cdLabel(430, 950 + bob(t) * 4, 225, t, { tilt: -.04 });
  const sp = E(seg(lt, .9, 1.7));
  if (sp > 0) {
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const u = i / 20 * sp;
      pts.push([lerp(265, 600, u), lerp(800, 1095, u) + Math.sin(u * 22) * 14]);
    }
    pop.fill(pop.ribbon(pts, 17, { taper: .2, tmin: .6 }), T.paper);
    pop.outline(pop.ribbon(pts, 17, { taper: .2, tmin: .6 }), 4, { closed: true });
    pop.fill(pop.ribbon(pts, 6, { taper: .2, tmin: .6 }), T.red);
  }
  const wp = seg(lt, 1.5, 2.3);
  const bars = 14;
  for (let i = 0; i < bars; i++) {
    const x = 700 + i * 24;
    const alive = i / bars < 1 - E(wp);
    const hgt = alive ? 60 + Math.abs(Math.sin(i * 1.7 + t * 3)) * 130 : 10;
    pop.fill(rrect(x - 8, 950 - hgt / 2, 16, hgt, 7), alive ? T.yellow : T.paper);
    pop.outline(rrect(x - 8, 950 - hgt / 2, 16, hgt, 7), 4, { closed: true });
  }
  const gp = seg(lt, 2.3, 2.75);
  if (gp > 0) {
    pop.save(); pop.translate(825, 790); pop.rotate(-.06); pop.scale(.7 + .3 * E(gp));
    pop.fill(rrect(-170, -52, 340, 104, 14), T.paper);
    pop.outline(rrect(-170, -52, 340, 104, 14), 9, { closed: true });
    pop.text('SONG GONE', 0, 4, { size: 46, font: 'ArchivoBlack', fill: T.red });
    pop.restore();
  }
  slip('GUARD THE LABEL SIDE', 540, 1218, 42, seg(lt, 2.45, 2.85), -.03, T.blue);
}
function cardEnd(t, lt) {
  const p = seg(lt, 0.95, 1.75);
  const te = lerp(t, 30, E(p));
  hookFrame(t, 'end', p, te);
}
const DRAW = [cardHook, cardLaunch, cardMinutes, cardLaser, cardSpiral, cardLayers, cardQuestion, cardPayoff, cardEnd];
function cardAtTime(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c) i = j; }); return i; }

function drawCue(t) {
  pop.fill(rectPts(150, 300, 780, 34), T.paper);
  pop.outline(rectPts(150, 300, 780, 34), 4, { closed: true });
  pop.text('Sources: Philips · Sony · NIST', 540, 318,
    { size: 25, font: 'Archivo', weight: '700' });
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
  let idx = 0;
  lines.forEach((lineWords, li) => {
    let x = 78; const y = lines.length === 1 ? 1346 : 1322 + li * 52;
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
  [0.6, 1.1, 1.6, 2.1, 2.6].forEach((x, i) => add(x, 'tick', { g: .45, n: i }));
  add(3.85, 'pop', { g: .75, n: 4 });
  add(4.15, 'whoosh', { g: .6 });
  add(4.85, 'ding', { g: .6 });
  add(5.55, 'pop', { g: .75, n: 3 });
  add(7.4, 'pop', { g: .75, n: 5 });
  [7.6, 7.95, 8.3, 8.65].forEach((x, i) => add(x, 'tick', { g: .5, n: i }));
  add(8.8, 'whoosh', { g: .55 });
  add(9.8, 'pop', { g: .75, n: 3 });
  add(10.0, 'pop', { g: .75, n: 4 });
  add(11.5, 'pop', { g: .75, n: 4 });
  add(12.2, 'ding', { g: .6 });
  [12.7, 13.0, 13.3].forEach((x, i) => add(x, 'tick', { g: .5, n: i }));
  add(13.3, 'pop', { g: .75, n: 3 });
  add(14.65, 'pop', { g: .75, n: 4 });
  [15.15, 15.47, 15.79, 16.11, 16.43].forEach((x, i) => add(x, 'tick', { g: .5, n: i }));
  add(16.65, 'pop', { g: .75, n: 3 });
  add(17.85, 'pop', { g: .75, n: 5 });
  add(18.75, 'pop', { g: .7, n: 2 });
  add(19.25, 'pop', { g: .7, n: 3 });
  add(19.75, 'ding', { g: .6 });
  add(20.35, 'pop', { g: .75, n: 3 });
  add(21.45, 'ding', { g: .75 });
  add(22.3, 'pop', { g: .7, n: 3 });
  add(23.1, 'pop', { g: .7, n: 4 });
  add(23.9, 'pop', { g: .7, n: 5 });
  add(24.79, 'pop', { g: .75, n: 4 });
  add(25.19, 'whoosh', { g: .65 });
  add(25.99, 'thud', { g: .8 });
  add(26.99, 'pop', { g: .75, n: 3 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
