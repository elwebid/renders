// iPod — Silicon Sagas Reel 25. Pop Art, portrait 1080x1920, 30 s.
// Native pop-art print engine (engine/pop.js, WebGL2 Ben-Day plates) copied
// unchanged from styles/pop-art/demo/engine/pop.js (Rule 2, no downgrade).
// Signature format: big hook claim frame 1 (Anton 438/572/692, yellow offset
// shadow), player large in frame, either/or question card at 21.15 s spoken
// and shown before the payoff, series-promise end card 27.90-30.0 s morphing
// back into the hook frame (motion phase-locked to frame 0, loop lands clean).
// Story: 1,000 songs in your pocket -> $399, Mac only -> tiny 5GB drive and a
// spinning wheel -> 99 cents a song two years later -> no whole album for one
// track -> white earbuds a badge on the train -> question -> 400 million sold,
// retired 2022, phone finished the job -> loop.
// Generic white player/earbuds/phone only: no Apple logo, no wordmarks.
import { clamp, lerp, seg, E } from './ease.js';
import { createPop, T, rectPts, ellipsePts } from './engine/pop.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 3.15, 6.65, 10.70, 14.45, 17.45, 21.15, 22.40, 27.90];
let WORDS = {}, LINES = [], pop = null;
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 3.15, text: 'The iPod promised a thousand songs in your pocket.' },
  { id: 'v2', t: 3.15, end: 6.65, text: 'It cost three hundred ninety-nine dollars, and it only worked with a Mac.' },
  { id: 'v3', t: 6.65, end: 10.70, text: 'Inside sat a tiny five-gigabyte hard drive, and a wheel your thumb could spin.' },
  { id: 'v4', t: 10.70, end: 14.45, text: 'Two years later, iTunes sold single songs for ninety-nine cents each.' },
  { id: 'v5', t: 14.45, end: 17.45, text: 'No more buying a whole album just to own one good track.' },
  { id: 'v6', t: 17.45, end: 21.15, text: 'The white earbuds became a badge you could spot across a train.' },
  { id: 'v7', t: 21.15, end: 22.40, text: 'Click wheel or shuffle?' },
  { id: 'v8', t: 22.40, end: 27.90, text: 'Apple sold more than four hundred million iPods, then retired the last one in twenty twenty-two. Your phone finished the job.' },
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
function cd(x, y, r, t, ink = { b: .30 }) {
  pop.fill(disc(x, y, r), ink); pop.outline(disc(x, y, r), 8, { closed: true });
  pop.outline(disc(x, y, r * .68), 5, { closed: true });
  pop.fill(disc(x, y, r * .30), T.paper); pop.outline(disc(x, y, r * .30), 6, { closed: true });
  const a = t * Math.PI * 2 / 3;
  pop.fill(pop.ribbon([[x + Math.cos(a) * r * .38, y + Math.sin(a) * r * .38],
    [x + Math.cos(a) * r * .92, y + Math.sin(a) * r * .92]], r * .20, { taper: .2, tmin: .4 }), T.yellow);
}
// generic white music player: screen with song rows, spinning wheel below.
function player(x, y, w, t, o = {}) {
  const h = o.shuffle ? w * 1.05 : w * 1.62;
  pop.save(); pop.translate(x, y); pop.rotate(o.tilt || 0);
  pop.shape(rrect(-w / 2, -h / 2, w, h, w * .14), o.bodyInk || T.paper, Math.max(6, w * .028), { closed: true });
  if (!o.shuffle && !o.mini) {
    const sw = w * .78, sh = h * .34, sy = -h * .26;
    pop.fill(rrect(-sw / 2, sy - sh / 2, sw, sh, 12), o.screen === 'off' ? { b: .18 } : { b: .34 });
    pop.outline(rrect(-sw / 2, sy - sh / 2, sw, sh, 12), 7, { closed: true });
    if (o.screen === 'count') {
      pop.text('1,000', 0, sy - sh * .10, { size: w * .24, font: 'Anton', fill: T.blue });
      pop.text('SONGS', 0, sy + sh * .26, { size: w * .115, font: 'ArchivoBlack', fill: T.red });
    } else if (o.screen === 'off') {
      pop.line([[-sw * .3, sy], [sw * .3, sy]], 6);
    } else {
      for (let i = 0; i < 3; i++) {
        const ry = sy - sh * .32 + i * sh * .32;
        pop.fill(rrect(-sw * .44, ry, sw * .88, sh * .24, 8), i === 1 ? T.yellow : T.paper);
        pop.outline(rrect(-sw * .44, ry, sw * .88, sh * .24, 8), 4, { closed: true });
        note(-sw * .34, ry + sh * .15, w * .075, T.blue);
        pop.fill(rectPts(-sw * .18, ry + sh * .07, sw * (.34 + (i % 2) * .14), sh * .09), { b: .55 });
      }
    }
  }
  const wr = w * (o.shuffle ? .36 : .315), wy = o.shuffle ? 0 : h * .24;
  const spin = o.spin != null ? o.spin : t * Math.PI;
  pop.fill(disc(0, wy, wr), o.wheelInk || { b: .30 });
  pop.outline(disc(0, wy, wr), Math.max(5, w * .022), { closed: true });
  for (let k = 0; k < 4; k++) {
    const a = spin + k * Math.PI / 2;
    pop.fill(disc(Math.cos(a) * wr * .72, wy + Math.sin(a) * wr * .72, wr * .13), T.paper);
    pop.outline(disc(Math.cos(a) * wr * .72, wy + Math.sin(a) * wr * .72, wr * .13), 4, { closed: true });
  }
  pop.fill(disc(0, wy, wr * .34), o.bodyInk || T.paper);
  pop.outline(disc(0, wy, wr * .34), Math.max(4, w * .018), { closed: true });
  if (o.shuffle) {
    pop.fill([[-wr * .11, wy - wr * .14], [wr * .16, wy], [-wr * .11, wy + wr * .14]], T.red);
  }
  pop.restore();
  return h;
}
// white earbuds on cables, hanging from (x,y)
function earbuds(x, y, s, t, ink = T.paper) {
  const sway = Math.sin(Math.PI * t) * s * .06;
  for (const sx of [-1, 1]) {
    const ex = x + sx * s * .55 + sway, ey = y + s * 1.15;
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const u = i / 16;
      pts.push([lerp(x, ex, u) + Math.sin(u * Math.PI) * sx * s * .22, lerp(y, ey - s * .3, u)]);
    }
    pop.fill(pop.ribbon(pts, Math.max(4, s * .055), { taper: .1, tmin: .8 }), ink);
    pop.outline(pop.ribbon(pts, Math.max(4, s * .055), { taper: .1, tmin: .8 }), 3, { closed: true });
    pop.save(); pop.translate(ex, ey); pop.rotate(sx * .5);
    pop.fill(ellipsePts(0, 0, s * .30, s * .36, 36), ink);
    pop.outline(ellipsePts(0, 0, s * .30, s * .36, 36), Math.max(4, s * .07), { closed: true });
    pop.fill(disc(sx * s * .16, -s * .10, s * .13), { b: .35 });
    pop.outline(disc(sx * s * .16, -s * .10, s * .13), 4, { closed: true });
    pop.fill(rrect(-s * .09, s * .22, s * .18, s * .55, s * .08), ink);
    pop.outline(rrect(-s * .09, s * .22, s * .18, s * .55, s * .08), Math.max(4, s * .06), { closed: true });
    pop.restore();
  }
}
function computer(x, y, w, t, o = {}) {
  const h = w * .78;
  pop.save(); pop.translate(x, y); pop.rotate(o.tilt || 0);
  pop.shape(rrect(-w / 2, -h / 2, w, h, w * .07), T.paper, 10, { closed: true });
  const sw = w * .82, sh = h * .66, sy = -h * .08;
  pop.fill(rrect(-sw / 2, sy - sh / 2, sw, sh, 12), { b: .40 });
  pop.outline(rrect(-sw / 2, sy - sh / 2, sw, sh, 12), 7, { closed: true });
  note(-sw * .28, sy + sh * .12, w * .14, T.yellow, -.06);
  pop.text('MUSIC', sw * .16, sy - sh * .14, { size: w * .105, font: 'ArchivoBlack', fill: T.paper });
  pop.fill(rrect(-sw * .36, sy + sh * .22, sw * .72, sh * .13, 8), T.paper);
  pop.outline(rrect(-sw * .36, sy + sh * .22, sw * .72, sh * .13, 8), 5, { closed: true });
  pop.fill(rrect(-sw * .36 + 4, sy + sh * .22 + 4, (sw * .72 - 8) * ((t / 2.5) % 1), sh * .13 - 8, 6), T.red);
  pop.shape(rrect(-w * .12, h / 2, w * .24, h * .12, 8), T.paper, 7, { closed: true });
  pop.shape(rrect(-w * .28, h / 2 + h * .12, w * .56, h * .07, 9), T.paper, 7, { closed: true });
  pop.restore();
}
function coin(x, y, r, label = '99¢') {
  pop.fill(disc(x, y, r), T.yellow);
  pop.outline(disc(x, y, r), 9, { closed: true });
  pop.outline(disc(x, y, r * .80), 5, { closed: true });
  pop.text(label, x, y + r * .04, { size: r * .72, font: 'Anton', fill: T.red });
}
function hookFrame(t, mode, p, te = t) {
  ground(T.paper, { b: .22 });
  pop.fill(disc(540, 1005, 370), T.yellow);
  pop.fill(disc(540, 1005, 300), T.red);
  pop.fill(disc(540, 1005, 238), T.paper);
  for (let k = 0; k < 3; k++) {
    const u = ((te / 2.5 + k / 3) % 1);
    note(330 + k * 210 + Math.sin(u * 6 + k) * 20, 838 - u * 46, 56, [T.red, T.blue, T.red][k], -.1 + k * .08);
  }
  player(540, 975 + bob(te) * 4, 320, te, { tilt: -.02 + bob(te) * .004, screen: 'count' });
  // pocket front over the player's base: it sits IN the pocket
  pop.fill([[265, 1140], [815, 1140], [700, 1262], [540, 1270], [380, 1262]], { b: .62 });
  pop.outline([[265, 1140], [815, 1140], [700, 1262], [540, 1270], [380, 1262]], 9, { closed: true });
  pop.line([[290, 1168], [790, 1168]], 5);
  earbuds(838, 800, 92, te);
  cd(185, 905, 74, te);
  if (mode === 'hook') {
    headline('THE IPOD PROMISED', 540, 438, 112, T.blue, T.yellow, p);
    headline('1,000 SONGS IN', 540, 572, 132, T.red, T.yellow, p);
    headline('YOUR POCKET', 540, 692, 132, T.blue, T.yellow, p);
  } else {
    const out = E(seg(p, 0, .55));
    pop.save(); pop.translate(0, -out * 840);
    headline('FORGOTTEN TECH,', 540, 438, 112, T.blue, T.yellow, 1);
    headline('TWICE A DAY', 540, 572, 128, T.red, T.yellow, 1);
    slip('FOLLOW SILICON SAGAS', 540, 700, 50, 1, -.03, T.blue);
    pop.restore();
    const hp = seg(p, .35, 1);
    if (hp > 0) {
      headline('THE IPOD PROMISED', 540, 438, 112, T.blue, T.yellow, hp);
      headline('1,000 SONGS IN', 540, 572, 132, T.red, T.yellow, hp);
      headline('YOUR POCKET', 540, 692, 132, T.blue, T.yellow, hp);
    }
  }
}
function cardHook(t, lt) {
  hookFrame(t, 'hook', 1);
  slip('OCTOBER 2001', 285, 1218, 42, seg(lt, .35, .8), -.05, T.blue);
}
function cardPrice(t, lt) {
  ground(T.blue, { y: .24 });
  headline('$399', 540, 478, 210, T.yellow, T.red, seg(lt, .05, .45));
  slip('AND IT ONLY WORKED WITH A MAC', 540, 612, 38, seg(lt, .55, 1.0), -.03, T.red);
  player(300, 1000 + bob(t) * 5, 300, t, { tilt: -.03, screen: 'songs' });
  computer(745, 975 + bob(t + 1) * 5, 470, t, { tilt: .02 });
  const cp = E(seg(lt, 1.3, 1.9));
  if (cp > 0) {
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const u = i / 20 * cp;
      pts.push([lerp(445, 545, u), lerp(800, 830, u) + Math.sin(u * Math.PI) * 55]);
    }
    pop.fill(pop.ribbon(pts, 11, { taper: .05, tmin: .9 }), T.paper);
    pop.outline(pop.ribbon(pts, 11, { taper: .05, tmin: .9 }), 3, { closed: true });
  }
  coin(150, 795 + bob(t) * 6, 62, '$');
  coin(935, 1215 + bob(t + 1) * 6, 54, '$');
  slip('A LOT OF MONEY THEN', 375, 1218, 40, seg(lt, 2.2, 2.65), -.04, T.blue);
}
function cardInside(t, lt) {
  ground(T.yellow, { r: .26 });
  headline('5 GIGABYTES', 540, 458, 150, T.blue, T.red, seg(lt, .05, .45));
  slip('A TINY HARD DRIVE INSIDE', 540, 592, 40, seg(lt, .5, .95), -.03, T.blue);
  player(400, 1005 + bob(t) * 5, 360, t, { tilt: -.02, screen: 'songs' });
  const mp = E(seg(lt, .9, 1.4));
  if (mp > 0) {
    pop.save(); pop.translate(800, 905); pop.scale(.7 + .3 * mp); pop.translate(-800, -905);
    pop.fill(disc(800, 905, 195), T.paper);
    pop.outline(disc(800, 905, 195), 11, { closed: true });
    pop.fill(disc(800, 905, 150), { b: .38 });
    pop.outline(disc(800, 905, 150), 7, { closed: true });
    pop.outline(disc(800, 905, 105), 5, { closed: true });
    pop.outline(disc(800, 905, 62), 5, { closed: true });
    const a = t * Math.PI * 2 / 1.5;
    pop.fill(pop.ribbon([[800 + Math.cos(a) * 40, 905 + Math.sin(a) * 40],
      [800 + Math.cos(a) * 142, 905 + Math.sin(a) * 142]], 30, { taper: .2, tmin: .4 }), T.yellow);
    pop.fill(disc(800, 905, 34), T.red);
    pop.outline(disc(800, 905, 34), 6, { closed: true });
    pop.line([[935, 1040], [1030, 1135]], 30);
    pop.restore();
  }
  const wp = seg(lt, 2.0, 2.5);
  if (wp > 0) {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const a = -2.4 + i / 24 * 2.2 * E(wp);
      pts.push([400 + Math.cos(a) * 165, 1145 + Math.sin(a) * 165]);
    }
    pop.fill(pop.ribbon(pts, 20, { taper: .35, tmin: .3 }), T.red);
  }
  slip('A WHEEL YOUR THUMB COULD SPIN', 540, 1218, 38, seg(lt, 2.5, 2.95), -.03, T.red);
}
function cardStore(t, lt) {
  ground(T.paper, { b: .22 });
  headline('99 CENTS A SONG', 540, 458, 124, T.red, T.yellow, seg(lt, .05, .45));
  slip('TWO YEARS LATER · 2003', 540, 592, 42, seg(lt, .45, .9), -.03, T.blue);
  for (let i = 0; i < 3; i++) {
    const ry = 735 + i * 150, rp = E(seg(lt, .8 + i * .35, 1.25 + i * .35));
    if (rp <= 0) continue;
    pop.save(); pop.translate(540 - (1 - rp) * 500, ry); pop.rotate(-.01 + i * .01);
    pop.shape(rrect(-380, -58, 760, 116, 16), i === 1 ? T.yellow : T.paper, 8, { closed: true });
    note(-300, 26, 72, T.blue, -.06);
    pop.fill(rectPts(-225, -28, 330 + (i % 2) * 90, 26), { b: .45 });
    pop.fill(rectPts(-225, 14, 230, 20), { b: .28 });
    pop.fill(rrect(215, -40, 140, 80, 12), T.red);
    pop.outline(rrect(215, -40, 140, 80, 12), 6, { closed: true });
    pop.text('99¢', 285, 6, { size: 52, font: 'Anton', fill: T.paper });
    pop.restore();
  }
  coin(925, 655 + bob(t) * 8, 66);
  coin(145, 1080 + bob(t + 1) * 7, 56);
  slip('SINGLE SONGS, SOLD ONE BY ONE', 540, 1218, 38, seg(lt, 2.3, 2.75), -.03, T.red);
}
function cardAlbum(t, lt) {
  ground(T.blue, { y: .24 });
  headline('ONE GOOD TRACK', 540, 458, 132, T.yellow, T.red, seg(lt, .05, .45));
  slip('NO MORE BUYING THE WHOLE ALBUM', 540, 592, 38, seg(lt, .45, .9), -.03, T.red);
  pop.save(); pop.translate(405, 930 + bob(t) * 4); pop.rotate(-.025);
  pop.shape(rrect(-240, -240, 480, 480, 18), T.paper, 11, { closed: true });
  pop.fill(rrect(-240, -240, 480, 112, 18), T.red);
  pop.text('THE ALBUM', 0, -178, { size: 60, font: 'Anton', fill: T.paper });
  for (let i = 0; i < 5; i++) {
    const ry = -82 + i * 68, lit = i === 2;
    pop.fill(rrect(-215, ry - 28, 430, 56, 10), lit ? T.yellow : { b: .22 });
    pop.outline(rrect(-215, ry - 28, 430, 56, 10), 5, { closed: true });
    note(-165, ry + 14, 44, lit ? T.red : T.blue);
    pop.fill(rectPts(-110, ry - 11, 240 - (i % 3) * 45, 22), lit ? T.red : { b: .5 });
    const xp = E(seg(lt, 1.1 + i * .22, 1.4 + i * .22));
    if (!lit && xp > 0) {
      pop.fill(pop.ribbon([[-205, ry], [205, ry]], 13, { taper: .05, tmin: .9 }), T.red);
    }
  }
  pop.restore();
  cd(850, 845, 115, t);
  const np = seg(lt, 1.7, 2.6);
  if (np > 0) {
    note(lerp(545, 855, E(np)), lerp(930, 1085, E(np)) - Math.sin(np * Math.PI) * 60, 84, T.yellow, -.08);
  }
  slip('JUST OWN THE ONE YOU LOVE', 540, 1218, 40, seg(lt, 2.3, 2.75), -.03, T.blue);
}
function cardEarbuds(t, lt) {
  ground(T.paper, { r: .24 });
  headline('WHITE EARBUDS', 540, 458, 140, T.blue, T.yellow, seg(lt, .05, .45));
  slip('A BADGE YOU COULD SPOT', 540, 592, 42, seg(lt, .45, .9), -.03, T.red);
  pop.shape(rrect(70, 700, 940, 470, 26), { b: .34 }, 11, { closed: true });
  pop.fill(rrect(70, 700, 940, 90, 26), T.red);
  for (let i = 0; i < 4; i++) {
    pop.fill(rrect(120 + i * 235, 820, 185, 150, 18), T.paper);
    pop.outline(rrect(120 + i * 235, 820, 185, 150, 18), 7, { closed: true });
    const wx = 120 + i * 235 + ((t * 90 + i * 60) % 185);
    pop.fill(rectPts(wx, 845, 16, 100), { b: .30 });
    note(175 + i * 235, 925, 46, [T.red, T.blue, T.red, T.blue][i], -.06);
  }
  const skins = [{ r: .35 }, { y: .45 }, { r: .22 }, { y: .30 }];
  for (let i = 0; i < 4; i++) {
    const hx = 212 + i * 235, hy = 1065 + bob(t + i * .5) * 4;
    pop.fill(disc(hx, hy, 82), skins[i]);
    pop.outline(disc(hx, hy, 82), 8, { closed: true });
    const hair = [];
    for (let k = 0; k <= 20; k++) { const a = Math.PI + k / 20 * Math.PI; hair.push([hx + Math.cos(a) * 82, hy + Math.sin(a) * 82]); }
    hair.push([hx + 82, hy - 6], [hx - 82, hy - 6]);
    pop.fill(hair, { b: .55 });
    pop.outline(hair, 6, { closed: true });
    pop.fill(disc(hx - 30, hy + 16, 10), T.paper);
    pop.fill(disc(hx + 30, hy + 16, 10), T.paper);
    pop.fill(disc(hx - 30, hy + 16, 4.5), T.blue);
    pop.fill(disc(hx + 30, hy + 16, 4.5), T.blue);
    const smile = [];
    for (let k = 0; k <= 12; k++) { const a = .25 + k / 12 * (Math.PI - .5); smile.push([hx + Math.cos(a) * 34, hy + 30 + Math.sin(a) * 22]); }
    pop.fill(pop.ribbon(smile, 7, { taper: .2, tmin: .5 }), T.red);
    const bp2 = E(seg(lt, 1.0 + i * .4, 1.35 + i * .4));
    if (bp2 > 0) {
      pop.save(); pop.translate(hx + 78, hy + 26); pop.scale(.6 + .4 * bp2); pop.translate(-(hx + 78), -(hy + 26));
      pop.fill(disc(hx + 78, hy + 26, 32), T.paper);
      pop.outline(disc(hx + 78, hy + 26, 32), 6, { closed: true });
      pop.fill(rrect(hx + 68, hy + 42, 20, 62, 9), T.paper);
      pop.outline(rrect(hx + 68, hy + 42, 20, 62, 9), 5, { closed: true });
      pop.restore();
      pop.fill(pop.ribbon([[hx + 78, hy + 104], [hx + 40, hy + 150]], 8, { taper: .1, tmin: .8 }), T.paper);
    }
  }
  slip('ACROSS A WHOLE TRAIN', 540, 1218, 42, seg(lt, 2.6, 3.05), -.03, T.blue);
}
function stampSlip(str, x, y, size, p, tilt, ink) {
  if (p <= 0) return;
  const w = pop.measure(str, { size, font: 'ArchivoBlack' }) + 84, h = size * 1.9;
  pop.save(); pop.translate(x, y); pop.rotate(tilt); pop.scale(1.45 - .45 * E(p));
  pop.fill(rrect(-w / 2, -h / 2, w, h, 14), T.paper);
  pop.outline(rrect(-w / 2, -h / 2, w, h, 14), 12, { closed: true });
  pop.outline(rrect(-w / 2 + 16, -h / 2 + 16, w - 32, h - 32, 10), 6, { closed: true });
  pop.text(str, 0, size * .04, { size, font: 'ArchivoBlack', fill: ink });
  pop.restore();
}
function cardQuestion(t, lt) {
  ground(T.paper, { b: .22 });
  pop.fill(rectPts(-60, 760, 600, 700), T.yellow);
  pop.fill(rectPts(540, 760, 600, 700), { b: .38 });
  headline('CLICK WHEEL', 540, 448, 132, T.red, T.yellow, seg(lt, .02, .3));
  headline('OR', 540, 568, 92, T.blue, T.yellow, seg(lt, .15, .43));
  headline('SHUFFLE?', 540, 692, 138, T.blue, T.yellow, seg(lt, .28, .56));
  player(272, 960 + bob(t) * 6, 300, t, { tilt: -.03, screen: 'songs' });
  player(805, 955 + bob(t + 1) * 6, 315, t, { tilt: .03, shuffle: true, bodyInk: T.red, wheelInk: T.paper });
  earbuds(968, 712, 48, t);
  slip('PICK ONE', 540, 1218, 46, seg(lt, .7, 1.1), -.03, T.red);
}
function phone(x, y, w, t, p) {
  const h = w * 2.0;
  pop.save(); pop.translate(x, y); pop.rotate(-.03); pop.scale(.85 + .15 * E(p));
  pop.shape(rrect(-w / 2, -h / 2, w, h, w * .16), T.paper, 11, { closed: true });
  pop.fill(rrect(-w * .42, -h * .44, w * .84, h * .80, w * .10), { b: .38 });
  pop.outline(rrect(-w * .42, -h * .44, w * .84, h * .80, w * .10), 7, { closed: true });
  pop.fill(disc(0, -h * .10, w * .30), T.yellow);
  pop.outline(disc(0, -h * .10, w * .30), 7, { closed: true });
  pop.fill([[-w * .10, -h * .20], [w * .18, -h * .10], [-w * .10, 0]], T.red);
  pop.outline([[-w * .10, -h * .20], [w * .18, -h * .10], [-w * .10, 0]], 6, { closed: true });
  const bw = w * .66;
  pop.fill(rrect(-bw / 2, h * .14, bw, h * .035, 8), T.paper);
  pop.outline(rrect(-bw / 2, h * .14, bw, h * .035, 8), 5, { closed: true });
  pop.fill(rrect(-bw / 2 + 4, h * .14 + 4, (bw - 8) * ((t / 2.5) % 1), h * .035 - 8, 6), T.red);
  for (let i = 0; i < 3; i++) note(-w * .24 + i * w * .24, h * .30, w * .13, T.paper, -.06 + i * .06);
  pop.fill(rrect(-w * .16, h * .43, w * .32, h * .022, 8), { b: .45 });
  pop.restore();
}
function cardCoda(t, lt) {
  ground(T.blue, { y: .24 });
  const pp = seg(lt, 2.9, 3.5);
  if (pp < 1) {
    const cp = E(seg(lt, .35, 2.3));
    const n = Math.round(400000000 * cp / 10000000) * 10000000;
    headline(n.toLocaleString('en-GB'), 540, 462, 128, T.yellow, T.red, seg(lt, .05, .45));
    slip('IPODS SOLD', 540, 592, 44, seg(lt, .35, .8), -.03, T.red);
    const grounds = [T.red, T.yellow, T.paper];
    pop.save(); pop.translate(-E(pp) * 760, 0);
    for (let k = 0; k < 12; k++) {
      const i = k % 4, j = (k / 4) | 0, x = 175 + i * 245, y = 760 + j * 168;
      const p = E(seg(lt, .5 + k * k * .011, .8 + k * k * .011));
      if (p <= 0) continue;
      pop.save(); pop.translate(x, y); pop.scale(1.2 - .2 * p); pop.rotate(((k * 37) % 5 - 2) * .012); pop.translate(-x, -y);
      pop.fill(rectPts(x - 105, y - 82, 210, 164), grounds[(i + j) % 3]);
      pop.outline(rectPts(x - 105, y - 82, 210, 164), 6, { closed: true });
      player(x, y, 92, t, { mini: true, tilt: ((k * 53) % 5 - 2) * .02 });
      pop.restore();
    }
    pop.restore();
  }
  if (pp > 0) {
    headline('YOUR PHONE', 540, 448, 132, T.yellow, T.red, seg(lt, 3.0, 3.45));
    headline('FINISHED THE JOB', 540, 572, 112, T.paper, T.red, seg(lt, 3.15, 3.6));
    pop.save(); pop.translate((1 - E(pp)) * 760, 0);
    phone(540, 985 + bob(t) * 5, 300, t, pp);
    earbuds(845, 830, 80, t);
    player(225, 1010 + bob(t + 1) * 4, 190, t, { tilt: -.05, screen: 'off' });
    stampSlip('RETIRED 2022', 250, 775, 44, seg(lt, 3.7, 4.0), -.06, T.red);
    for (let k = 0; k < 3; k++) {
      const u = ((t / 2.5 + k / 3) % 1);
      note(380 + k * 160, 720 - u * 60, 58, [T.yellow, T.paper, T.yellow][k], -.1 + k * .08);
    }
    pop.restore();
  }
  slip(pp < .5 ? 'MORE THAN FOUR HUNDRED MILLION' : 'THE LAST ONE RETIRED IN 2022', 540, 1218, 38,
    seg(lt, pp < .5 ? 2.35 : 4.0, pp < .5 ? 2.8 : 4.45), -.03, T.red);
}
function cardEnd(t, lt) {
  const p = seg(lt, 0.95, 1.75);
  const te = lerp(t, 30, E(p));
  hookFrame(t, 'end', p, te);
}
const DRAW = [cardHook, cardPrice, cardInside, cardStore, cardAlbum, cardEarbuds, cardQuestion, cardCoda, cardEnd];
function cardAtTime(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c) i = j; }); return i; }

function drawCue(t) {
  pop.fill(rectPts(150, 300, 780, 34), T.paper);
  pop.outline(rectPts(150, 300, 780, 34), 4, { closed: true });
  pop.text('Sources: Apple · iPod histories', 540, 318,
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
  add(3.7, 'pop', { g: .75, n: 4 });
  add(5.05, 'ding', { g: .6 });
  add(5.35, 'pop', { g: .75, n: 3 });
  add(7.15, 'pop', { g: .75, n: 5 });
  add(7.85, 'ding', { g: .6 });
  [8.7, 9.0, 9.3, 9.6].forEach((x, i) => add(x, 'tick', { g: .55, n: i }));
  add(9.2, 'pop', { g: .75, n: 3 });
  add(11.15, 'pop', { g: .75, n: 4 });
  [11.5, 11.85, 12.2].forEach(x => add(x, 'ding', { g: .55 }));
  add(13.05, 'pop', { g: .75, n: 3 });
  add(14.9, 'pop', { g: .75, n: 4 });
  [15.6, 15.85, 16.1, 16.35].forEach((x, i) => add(x, 'tick', { g: .5, n: i }));
  add(16.8, 'pop', { g: .75, n: 3 });
  add(17.9, 'pop', { g: .75, n: 5 });
  [18.5, 18.9, 19.3, 19.7].forEach((x, i) => add(x, 'pop', { g: .7, n: i + 2 }));
  add(20.1, 'pop', { g: .75, n: 3 });
  add(21.45, 'ding', { g: .75 });
  for (let k = 0; k < 12; k += 2) add(22.9 + k * k * .011, 'tick', { g: .5, n: k });
  add(24.7, 'ding', { g: .7 });
  add(24.8, 'pop', { g: .75, n: 3 });
  add(25.75, 'whoosh', { g: .65 });
  add(26.15, 'thud', { g: .9 });
  add(26.75, 'pop', { g: .75, n: 3 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
