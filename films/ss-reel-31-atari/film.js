// Atari and the 1983 crash — Silicon Sagas Reel 31. Pop Art, portrait
// 1080x1920, 30 s. Native pop-art print engine (engine/pop.js, WebGL2
// Ben-Day plates) copied unchanged from Reel 28 (Rule 2, no downgrade;
// core/ and styles/ untouched).
// Signature format: big hook claim frame 1 (Anton 438/572/692, yellow
// offset shadow), large cartridge in motion over a concrete slab,
// either/or question card spoken and shown before the payoff, series-
// promise end card 27.90-30.0 s morphing back into the hook frame
// (motion phase-locked to frame 0, loop lands clean).
// Story: Atari buried its own games -> $3.2B boom 1982 -> shelves of
// rushed weak games -> E.T. in about five weeks -> millions unsold,
// returns -> Sept 1983 New Mexico landfill under concrete -> question
// -> market down ~97%, Nintendo revived it 1985, 2014 dig found them.
// Generic cartridge/console/TV/truck only; ATARI/E.T./Nintendo plain
// typography, no logos or wordmarks, stylised print art, never a photo.
import { clamp, lerp, seg, E } from './ease.js';
import { createPop, T, rectPts, ellipsePts } from './engine/pop.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 2.45, 6.37, 9.02, 12.10, 15.16, 19.77, 21.20, 27.90];
let WORDS = {}, LINES = [], pop = null;
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 2.45, text: 'Atari buried its own games under concrete.' },
  { id: 'v2', t: 2.45, end: 6.37, text: 'By 1982, American home video games were a 3.2 billion dollar business.' },
  { id: 'v3', t: 6.37, end: 9.02, text: 'Then shelves filled with rushed, weak games nobody wanted.' },
  { id: 'v4', t: 9.02, end: 12.10, text: 'Atari gave one programmer about five weeks to make the E.T. game.' },
  { id: 'v5', t: 12.10, end: 15.16, text: 'Millions of cartridges went unsold, and returns piled up.' },
  { id: 'v6', t: 15.16, end: 19.77, text: 'In September 1983, trucks dumped unsold games in a New Mexico landfill, under concrete.' },
  { id: 'v7', t: 19.77, end: 21.20, text: 'Atari or Nintendo?' },
  { id: 'v8', t: 21.20, end: 27.90, text: 'The market fell about ninety-seven percent, until Nintendo revived it in 1985. In 2014, diggers found the buried cartridges.' },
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
// generic game cartridge: grip ridges, label with plain typography
function cartridge(x, y, w, t, o = {}) {
  const h = w * 1.18;
  pop.save(); pop.translate(x, y); pop.rotate(o.tilt || 0);
  pop.shape(rrect(-w / 2, -h / 2, w, h, w * .07), o.body || T.blue, Math.max(6, w * .024), { closed: true });
  for (let i = 0; i < 5; i++) {
    const rx = -w * .32 + i * w * .16;
    pop.fill(rrect(rx - w * .035, -h / 2 + w * .06, w * .07, w * .30, w * .03), o.ridge || T.paper);
    pop.outline(rrect(rx - w * .035, -h / 2 + w * .06, w * .07, w * .30, w * .03), Math.max(3, w * .012), { closed: true });
  }
  pop.fill(rrect(-w * .40, -h * .08, w * .80, h * .42, 10), o.label || T.yellow);
  pop.outline(rrect(-w * .40, -h * .08, w * .80, h * .42, 10), Math.max(4, w * .016), { closed: true });
  if (o.title) pop.text(o.title, 0, h * .045, { size: w * (o.titleSize || .20), font: 'Anton', fill: o.titleInk || T.red });
  for (let i = 0; i < 2; i++) {
    const bw = w * (.58 - i * .16);
    pop.fill(rrect(-bw / 2, h * (.20 + i * .09), bw, w * .045, w * .02), i ? T.red : T.blue);
  }
  pop.fill(rrect(-w * .30, h * .40, w * .60, h * .055, 6), { b: .55 });
  pop.outline(rrect(-w * .30, h * .40, w * .60, h * .055, 6), Math.max(3, w * .012), { closed: true });
  pop.restore();
  return h;
}
// generic home console with switches
function console_(x, y, w, t, o = {}) {
  const h = w * .30;
  pop.save(); pop.translate(x, y); pop.rotate(o.tilt || 0);
  pop.shape(rrect(-w / 2, -h / 2, w, h, w * .05), o.body || T.red, Math.max(6, w * .02), { closed: true });
  pop.fill(rrect(-w / 2, -h / 2, w, h * .34, w * .05), o.top || T.yellow);
  pop.outline(rrect(-w / 2, -h / 2, w, h * .34, w * .05), Math.max(4, w * .014), { closed: true });
  pop.fill(rrect(-w * .16, -h * .44, w * .32, h * .20, 8), { b: .45 });
  pop.outline(rrect(-w * .16, -h * .44, w * .32, h * .20, 8), 5, { closed: true });
  for (let i = 0; i < 4; i++) {
    const sx = -w * .38 + i * w * .25;
    pop.fill(rrect(sx - w * .035, h * .02, w * .07, h * .30, 6), T.paper);
    pop.outline(rrect(sx - w * .035, h * .02, w * .07, h * .30, 6), 4, { closed: true });
    pop.fill(disc(sx, h * (i % 2 ? .10 : .24), w * .032), [T.blue, T.yellow, T.blue, T.yellow][i]);
    pop.outline(disc(sx, h * (i % 2 ? .10 : .24), w * .032), 4, { closed: true });
  }
  pop.restore();
  return h;
}
function joystick(x, y, s, t, tilt = 0) {
  pop.save(); pop.translate(x, y); pop.rotate(tilt + bob(t) * .05);
  pop.shape(rrect(-s * .55, s * .18, s * 1.1, s * .42, s * .10), T.blue, Math.max(5, s * .07), { closed: true });
  pop.line([[0, s * .22], [s * .10, -s * .55]], Math.max(8, s * .16));
  pop.fill(disc(s * .12, -s * .66, s * .30), T.red);
  pop.outline(disc(s * .12, -s * .66, s * .30), Math.max(5, s * .07), { closed: true });
  pop.fill(disc(-s * .32, s * .38, s * .13), T.yellow);
  pop.outline(disc(-s * .32, s * .38, s * .13), 4, { closed: true });
  pop.restore();
}
// generic rectangular controller (question card, right side)
function controller(x, y, w, t, tilt = 0) {
  const h = w * .44;
  pop.save(); pop.translate(x, y); pop.rotate(tilt);
  pop.shape(rrect(-w / 2, -h / 2, w, h, w * .06), T.paper, Math.max(6, w * .022), { closed: true });
  pop.fill(rrect(-w * .44, -h * .36, w * .88, h * .30, 8), { b: .38 });
  pop.outline(rrect(-w * .44, -h * .36, w * .88, h * .30, 8), 5, { closed: true });
  const cx = -w * .28, cy = h * .14, cs = w * .085;
  pop.fill(rrect(cx - cs * .38, cy - cs, cs * .76, cs * 2, 6), T.blue);
  pop.outline(rrect(cx - cs * .38, cy - cs, cs * .76, cs * 2, 6), 4, { closed: true });
  pop.fill(rrect(cx - cs, cy - cs * .38, cs * 2, cs * .76, 6), T.blue);
  pop.outline(rrect(cx - cs, cy - cs * .38, cs * 2, cs * .76, 6), 4, { closed: true });
  for (const bx of [w * .20, w * .36]) {
    pop.fill(disc(bx, h * .14, w * .075), T.red);
    pop.outline(disc(bx, h * .14, w * .075), 5, { closed: true });
  }
  pop.fill(rrect(-w * .06, h * .10, w * .10, h * .10, 5), { b: .45 });
  pop.fill(rrect(w * .07, h * .10, w * .10, h * .10, 5), { b: .45 });
  pop.restore();
  return h;
}
function concreteSlab(x, y, w, h, crack = 1) {
  pop.shape(rrect(x - w / 2, y - h / 2, w, h, 14), { b: .30 }, 8, { closed: true });
  for (let i = 0; i < 4; i++) {
    const cx = x - w * .36 + i * w * .24;
    pop.line([[cx, y - h * .30], [cx + 26 * crack, y], [cx - 12 * crack, y + h * .32]], 5);
  }
  for (let i = 0; i < 7; i++) pop.fill(disc(x - w * .42 + i * w * .14, y + ((i * 37) % 3 - 1) * h * .22, 7), { b: .48 });
}
function hookFrame(t, mode, p, te = t) {
  ground(T.paper, { b: .22 });
  pop.fill(disc(540, 1005, 370), T.yellow);
  pop.fill(disc(540, 1005, 300), T.red);
  pop.fill(disc(540, 1005, 238), T.paper);
  cartridge(812, 880 + bob(te + 1) * 6, 215, te, { tilt: .20, body: T.red, label: T.paper, title: 'GAME', titleSize: .17 });
  cartridge(490, 985 + bob(te) * 5, 400, te, { tilt: -.05, body: T.blue, label: T.yellow, title: 'ATARI', titleSize: .19 });
  concreteSlab(540, 1228, 760, 84);
  star(215, 800 + bob(te) * 8, 44, T.red, -.1);
  star(880, 1115 + bob(te + 1) * 8, 38, T.blue, .12);
  star(185, 1120 + bob(te + .5) * 8, 32, T.yellow, .05);
  if (mode === 'hook') {
    headline('ATARI BURIED', 540, 438, 126, T.blue, T.yellow, p);
    headline('ITS OWN GAMES', 540, 572, 118, T.red, T.yellow, p);
    headline('UNDER CONCRETE', 540, 692, 112, T.blue, T.yellow, p);
  } else {
    const out = E(seg(p, 0, .55));
    pop.save(); pop.translate(0, -out * 840);
    headline('FORGOTTEN TECH,', 540, 438, 112, T.blue, T.yellow, 1);
    headline('TWICE A DAY', 540, 572, 128, T.red, T.yellow, 1);
    slip('FOLLOW SILICON SAGAS', 540, 700, 50, 1, -.03, T.blue);
    pop.restore();
    const hp = seg(p, .35, 1);
    if (hp > 0) {
      headline('ATARI BURIED', 540, 438, 126, T.blue, T.yellow, hp);
      headline('ITS OWN GAMES', 540, 572, 118, T.red, T.yellow, hp);
      headline('UNDER CONCRETE', 540, 692, 112, T.blue, T.yellow, hp);
    }
  }
}
function cardHook(t, lt) {
  hookFrame(t, 'hook', 1);
  slip('NEW MEXICO DESERT', 300, 1218, 40, seg(lt, .9, 1.35), -.05, T.blue);
}
function cardBoom(t, lt) {
  ground(T.blue, { y: .24 });
  const cp = E(seg(lt, .15, 1.7));
  const val = (3.2 * cp).toFixed(1);
  headline('$' + val + ' BILLION', 540, 458, 138, T.yellow, T.red, seg(lt, .05, .45));
  slip('AMERICAN HOME VIDEO GAMES', 540, 592, 40, seg(lt, .5, .95), -.03, T.red);
  pop.save(); pop.translate(540, 905 + bob(t) * 4); pop.rotate(-.012);
  pop.line([[-120, -215], [-195, -258]], 10);
  pop.line([[120, -215], [195, -258]], 10);
  pop.fill(disc(-195, -258, 15), T.yellow); pop.outline(disc(-195, -258, 15), 6, { closed: true });
  pop.fill(disc(195, -258, 15), T.yellow); pop.outline(disc(195, -258, 15), 6, { closed: true });
  pop.shape(rrect(-330, -215, 660, 430, 34), T.paper, 11, { closed: true });
  pop.fill(rrect(-288, -172, 470, 344, 22), { b: .55 });
  pop.outline(rrect(-288, -172, 470, 344, 22), 7, { closed: true });
  const px = -53, py = 0;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
    if ((r * 7 + c) % 5 === 4) continue;
    pop.fill(rrect(px - 190 + c * 56, py - 138 + r * 44, 44, 32, 6), [T.red, T.yellow, T.paper, T.red][r]);
  }
  const bx = px + Math.sin(t * 2.4) * 150, by = py + 62 + Math.cos(t * 3.1) * 34;
  pop.fill(disc(bx, by, 17), T.paper); pop.outline(disc(bx, by, 17), 6, { closed: true });
  pop.fill(rrect(px + Math.sin(t * 2.4) * 150 - 62, py + 128, 124, 22, 9), T.yellow);
  pop.outline(rrect(px + Math.sin(t * 2.4) * 150 - 62, py + 128, 124, 22, 9), 5, { closed: true });
  for (let i = 0; i < 2; i++) {
    pop.fill(disc(248, -105 + i * 105, 34), [T.red, T.blue][i]);
    pop.outline(disc(248, -105 + i * 105, 34), 6, { closed: true });
    pop.line([[248, -105 + i * 105], [248 + 24 * Math.cos(t + i * 2), -105 + i * 105 + 24 * Math.sin(t + i * 2)]], 8);
  }
  pop.fill(rrect(205, 92, 86, 58, 10), { b: .35 });
  pop.outline(rrect(205, 92, 86, 58, 10), 5, { closed: true });
  pop.restore();
  console_(455, 1152, 500, t, { tilt: -.01 });
  joystick(845, 1135, 100, t);
}
function cardShelves(t, lt) {
  ground(T.yellow, { r: .26 });
  headline('SHELVES FILLED UP', 540, 458, 118, T.blue, T.red, seg(lt, .05, .45));
  slip('RUSHED, WEAK GAMES', 540, 592, 42, seg(lt, .5, .95), -.03, T.blue);
  const inks = [T.blue, T.red, { b: .45 }, T.red, T.blue];
  const labels = [T.yellow, T.paper, T.yellow, T.paper, T.yellow];
  for (let row = 0; row < 2; row++) {
    const sy = 905 + row * 285;
    for (let i = 0; i < 5; i++) {
      const p = E(seg(lt, .55 + row * .35 + i * .13, 1.0 + row * .35 + i * .13));
      if (p <= 0) continue;
      const x = 168 + i * 186, drop = (1 - p) * -45;
      const tilt = ((i * 29 + row * 17) % 5 - 2) * .045;
      cartridge(x, sy - 112 + drop + bob(t + i * .4 + row) * 2, 172, t,
        { tilt, body: inks[(i + row) % 5], label: labels[(i + row) % 5], title: 'GAME', titleSize: .16 });
    }
    pop.shape(rrect(70, sy + 6, 940, 30, 10), T.paper, 8, { closed: true });
    pop.fill(rrect(105, sy + 36, 26, 52, 6), T.red);
    pop.fill(rrect(949, sy + 36, 26, 52, 6), T.red);
  }
  slip('NOBODY WANTED THEM', 540, 1240, 38, seg(lt, 1.95, 2.35), -.03, T.red);
}
function cardET(t, lt) {
  ground(T.paper, { b: .22 });
  headline('FIVE WEEKS', 540, 458, 150, T.red, T.yellow, seg(lt, .05, .45));
  slip('ONE PROGRAMMER · THE E.T. GAME', 540, 592, 38, seg(lt, .5, .95), -.03, T.blue);
  pop.save(); pop.translate(345, 935); pop.rotate(-.02);
  pop.shape(rrect(-235, -255, 470, 510, 22), T.paper, 10, { closed: true });
  pop.fill(rrect(-235, -255, 470, 82, 22), T.red);
  pop.text('5 WEEKS', 0, -212, { size: 52, font: 'ArchivoBlack', fill: T.paper });
  const filled = Math.floor(35 * E(seg(lt, .7, 2.5)));
  for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
    const k = r * 7 + c, cx = -180 + c * 60, cy = -118 + r * 74;
    pop.fill(rrect(cx - 24, cy - 28, 48, 56, 9), k < filled ? T.blue : { b: .16 });
    pop.outline(rrect(cx - 24, cy - 28, 48, 56, 9), 4, { closed: true });
    if (k < filled) pop.line([[cx - 12, cy], [cx - 3, cy + 11], [cx + 14, cy - 12]], 7);
  }
  pop.restore();
  cartridge(790, 940 + bob(t) * 5, 330, t, { tilt: .05, body: T.blue, label: T.yellow, title: 'E.T.', titleSize: .24 });
  star(790, 700 + bob(t + 1) * 7, 40, T.red, .1);
  slip('READY FOR CHRISTMAS 1982', 540, 1218, 40, seg(lt, 2.35, 2.8), -.03, T.red);
}
function cardUnsold(t, lt) {
  ground(T.blue, { y: .24 });
  headline('MILLIONS UNSOLD', 540, 458, 124, T.yellow, T.red, seg(lt, .05, .45));
  slip('RETURNS PILED UP', 540, 592, 44, seg(lt, .5, .95), -.03, T.red);
  const boxes = [[330, 1085, 430], [745, 1085, 430], [540, 855, 460]];
  boxes.forEach(([bx, by, bw], bi) => {
    const p = E(seg(lt, .6 + bi * .45, 1.05 + bi * .45));
    if (p <= 0) return;
    const yy = by + (1 - p) * -320;
    pop.save(); pop.translate(bx, yy); pop.rotate((bi - 1) * .02);
    pop.shape(rrect(-bw / 2, -105, bw, 210, 16), T.paper, 10, { closed: true });
    pop.fill(rrect(-bw / 2, -105, bw, 52, 16), T.yellow);
    pop.outline(rrect(-bw / 2, -105, bw, 52, 16), 6, { closed: true });
    pop.line([[0, -53], [0, 105]], 7);
    pop.text('RETURNS', 0, 28, { size: 46, font: 'ArchivoBlack', fill: T.red });
    pop.restore();
  });
  cartridge(285, 745 + bob(t) * 5, 185, t, { tilt: -.16, body: T.red, label: T.paper, title: 'GAME', titleSize: .16 });
  cartridge(800, 740 + bob(t + 1) * 5, 185, t, { tilt: .15, body: T.blue, label: T.yellow, title: 'E.T.', titleSize: .20 });
  const ap = E(seg(lt, 1.9, 2.4));
  if (ap > 0) {
    pop.fill(pop.ribbon([[150, 675], [330, 618], [520, 675]], 20, { taper: .25, tmin: .6 }), T.yellow);
    pop.fill([[520, 675], [462, 639], [474, 705]], T.yellow);
    pop.outline([[520, 675], [462, 639], [474, 705]], 5, { closed: true });
  }
  slip('CARTRIDGES CAME BACK', 540, 1218, 40, seg(lt, 2.3, 2.75), -.03, T.blue);
}
function cardLandfill(t, lt) {
  ground(T.yellow, { r: .26 });
  headline('SEPTEMBER 1983', 540, 458, 128, T.blue, T.red, seg(lt, .05, .45));
  slip('NEW MEXICO LANDFILL', 540, 592, 42, seg(lt, .5, .95), -.03, T.blue);
  pop.fill(disc(905, 735, 62), T.red); pop.outline(disc(905, 735, 62), 7, { closed: true });
  pop.fill([[60, 1010], [150, 920], [330, 920], [410, 1010]], { r: .45, y: .30 });
  pop.outline([[60, 1010], [150, 920], [330, 920], [410, 1010]], 6, { closed: true });
  pop.fill(rrect(430, 1000, 590, 150, 18), { r: .55, y: .38 });
  pop.outline(rrect(430, 1000, 590, 150, 18), 8, { closed: true });
  const drive = E(seg(lt, .55, 1.35));
  const tx = lerp(-260, 330, drive);
  const tip = E(seg(lt, 1.5, 2.1)) * .42;
  pop.save(); pop.translate(tx, 905);
  pop.save(); pop.translate(150, -60); pop.rotate(-tip);
  pop.shape(rrect(-190, -125, 380, 150, 14), T.paper, 10, { closed: true });
  pop.fill(rrect(-190, -125, 380, 44, 14), T.blue);
  pop.text('GAMES', -35, -28, { size: 52, font: 'ArchivoBlack', fill: T.red });
  pop.restore();
  pop.shape(rrect(205, -118, 165, 143, 18), T.red, 10, { closed: true });
  pop.fill(rrect(232, -96, 92, 62, 12), { b: .45 });
  pop.outline(rrect(232, -96, 92, 62, 12), 6, { closed: true });
  pop.fill(rrect(-215, 18, 600, 30, 10), { b: .45 });
  pop.outline(rrect(-215, 18, 600, 30, 10), 6, { closed: true });
  for (const wx of [-120, 120, 285]) {
    pop.fill(disc(wx, 78, 46), T.blue); pop.outline(disc(wx, 78, 46), 8, { closed: true });
    pop.fill(disc(wx, 78, 18), T.paper); pop.outline(disc(wx, 78, 18), 5, { closed: true });
  }
  pop.restore();
  for (let i = 0; i < 6; i++) {
    const p = seg(lt, 1.75 + i * .16, 2.45 + i * .16);
    if (p <= 0) continue;
    const x = lerp(560 + i * 18, 640 + i * 62, E(p));
    const y = lerp(760, 1065, p * p) - Math.sin(p * Math.PI) * 60;
    cartridge(x, y, 108, t, { tilt: p * (2.2 + i * .5), body: i % 2 ? T.red : T.blue, label: i % 2 ? T.paper : T.yellow, title: i === 2 ? 'E.T.' : 'GAME', titleSize: .16 });
  }
  const pour = E(seg(lt, 2.95, 3.75));
  if (pour > 0) {
    pop.save();
    pop.clip(rectPts(420, 940, 610 * pour, 230));
    concreteSlab(725, 1052, 600, 128);
    pop.restore();
    pop.fill(rrect(420 + 610 * pour - 16, 968, 32, 120, 12), { b: .42 });
    pop.outline(rrect(420 + 610 * pour - 16, 968, 32, 120, 12), 5, { closed: true });
  }
  slip('ABOUT 728,000 CARTRIDGES', 540, 1218, 40, seg(lt, 3.55, 4.0), -.03, T.red);
}
function cardQuestion(t, lt) {
  ground(T.paper, { b: .22 });
  pop.fill(rectPts(-60, 760, 600, 700), T.yellow);
  pop.fill(rectPts(540, 760, 600, 700), { b: .38 });
  headline('ATARI', 540, 448, 150, T.red, T.yellow, seg(lt, .02, .26));
  headline('OR', 540, 568, 92, T.blue, T.yellow, seg(lt, .13, .37));
  headline('NINTENDO?', 540, 692, 132, T.blue, T.yellow, seg(lt, .24, .48));
  cartridge(272, 970 + bob(t) * 6, 300, t, { tilt: -.05, body: T.blue, label: T.yellow, title: 'ATARI', titleSize: .19 });
  console_(800, 905 + bob(t + 1) * 5, 430, t, { body: { b: .38 }, top: T.paper });
  controller(800, 1085 + bob(t + .5) * 5, 400, t, .03);
  star(120, 800, 42, T.red, -.08);
  star(960, 800, 42, T.blue, .08);
  slip('PICK ONE', 540, 1218, 46, seg(lt, .42, .72), -.03, T.red);
}
function cardPayoff(t, lt) {
  if (lt < 3.80) {
    ground(T.blue, { y: .24 });
    headline('DOWN 97%', 540, 458, 150, T.yellow, T.red, seg(lt, .05, .45));
    slip('THE MARKET COLLAPSED', 540, 592, 42, seg(lt, .5, .95), -.03, T.red);
    const fall = E(seg(lt, .7, 1.9));
    pop.line([[170, 1120], [930, 1120]], 9);
    const bars = [[300, 400, T.yellow, '$3.2B'], [500, 400 - 300 * fall, T.red, ''], [700, 400 - 388 * fall, T.paper, '$100M']];
    bars.forEach(([bx, bh, ink, lab], i) => {
      pop.shape(rrect(bx - 72, 1120 - bh, 144, bh, 12), ink, 8, { closed: true });
      if (lab && (i === 0 || fall > .75)) pop.text(lab, i === 2 ? bx + 78 : bx, 1120 - bh - 42, { size: 46, font: 'ArchivoBlack', fill: T.paper });
    });
    pop.text('1982', 300, 1162, { size: 40, font: 'ArchivoBlack', fill: T.paper });
    pop.text('1985', 700, 1162, { size: 40, font: 'ArchivoBlack', fill: T.paper });
    if (fall > 0) {
      const ax = lerp(330, 655, fall), ay = lerp(740, 1055, fall);
      pop.fill(pop.ribbon([[330, 740], [ax, ay]], 20, { taper: .2, tmin: .6 }), T.red);
      pop.fill([[ax + 34, ay + 26], [ax - 42, ay + 8], [ax + 2, ay - 46]], T.red);
      pop.outline([[ax + 34, ay + 26], [ax - 42, ay + 8], [ax + 2, ay - 46]], 5, { closed: true });
    }
    const rp = E(seg(lt, 2.15, 2.7));
    if (rp > 0) {
      pop.save(); pop.translate(0, (1 - rp) * 180);
      console_(830, 812 + bob(t) * 4, 400, t, { body: { b: .38 }, top: T.paper });
      pop.restore();
      slip('NINTENDO REVIVED IT · 1985', 540, 1218, 40, seg(lt, 2.45, 2.9), -.03, T.blue);
    }
  } else {
    const lt2 = lt - 3.80;
    ground(T.paper, { b: .22 });
    headline('FOUND IN 2014', 540, 458, 134, T.blue, T.yellow, seg(lt2, .05, .45));
    slip('DIGGERS UNEARTHED THEM', 540, 592, 42, seg(lt2, .5, .95), -.03, T.red);
    pop.fill(disc(140, 730, 56), T.yellow); pop.outline(disc(140, 730, 56), 7, { closed: true });
    concreteSlab(300, 1115, 430, 105, -1);
    concreteSlab(795, 1115, 430, 105, 1);
    pop.fill(rrect(90, 1160, 900, 46, 14), { r: .55, y: .38 });
    pop.outline(rrect(90, 1160, 900, 46, 14), 7, { closed: true });
    const rise = E(seg(lt2, .65, 1.6));
    cartridge(390, lerp(1085, 905, rise) + bob(t) * 4, 270, t, { tilt: -.10, body: T.blue, label: T.yellow, title: 'E.T.', titleSize: .24 });
    cartridge(700, lerp(1095, 935, rise) + bob(t + 1) * 4, 235, t, { tilt: .13, body: T.red, label: T.paper, title: 'GAME', titleSize: .17 });
    pop.save(); pop.translate(950, 830 + bob(t + .5) * 6); pop.rotate(.42 + Math.sin(t * 2) * .06);
    pop.line([[0, -190], [0, 60]], 20);
    pop.fill(disc(0, -215, 34), T.red); pop.outline(disc(0, -215, 34), 7, { closed: true });
    pop.shape([[-52, 60], [52, 60], [34, 185], [0, 215], [-34, 185]], { b: .45 }, 8, { closed: true });
    pop.restore();
    star(540, 715 + bob(t) * 7, 40, T.red, .08);
    slip('E.T. WAS AMONG THEM', 540, 1218, 42, seg(lt2, 1.75, 2.2), -.03, T.blue);
  }
}
function cardEnd(t, lt) {
  const p = seg(lt, 0.95, 1.75);
  const te = lerp(t, 30, E(p));
  hookFrame(t, 'end', p, te);
}
const DRAW = [cardHook, cardBoom, cardShelves, cardET, cardUnsold, cardLandfill, cardQuestion, cardPayoff, cardEnd];
function cardAtTime(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c) i = j; }); return i; }

function drawCue(t) {
  pop.fill(rectPts(60, 300, 960, 34), T.paper);
  pop.outline(rectPts(60, 300, 960, 34), 4, { closed: true });
  pop.text('Sources: Smithsonian · Alamogordo dig reports · industry histories', 540, 318,
    { size: 24, font: 'Archivo', weight: '700' });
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
  add(25.00, 'thud', { g: .85 });
  add(27.90, 'thud', { g: .7 });
  add(0.35, 'pop', { g: .8, n: 2 });
  [0.6, 1.1, 1.6].forEach((x, i) => add(x, 'tick', { g: .45, n: i }));
  add(1.35, 'pop', { g: .7, n: 4 });
  add(2.95, 'pop', { g: .75, n: 4 });
  [3.1, 3.5, 3.9].forEach((x, i) => add(x, 'tick', { g: .5, n: i }));
  add(4.15, 'ding', { g: .6 });
  add(5.5, 'pop', { g: .75, n: 3 });
  [7.0, 7.35, 7.7, 8.05].forEach((x, i) => add(x, 'pop', { g: .65, n: i + 2 }));
  add(8.35, 'thud', { g: .8 });
  add(9.5, 'pop', { g: .75, n: 4 });
  [10.0, 10.35, 10.7, 11.05, 11.4].forEach((x, i) => add(x, 'tick', { g: .5, n: i }));
  add(11.8, 'ding', { g: .6 });
  add(12.7, 'thud', { g: .8 });
  add(13.15, 'thud', { g: .8 });
  add(13.6, 'thud', { g: .85 });
  add(14.35, 'whoosh', { g: .55 });
  add(14.85, 'pop', { g: .75, n: 3 });
  add(15.7, 'whoosh', { g: .6 });
  [17.0, 17.35, 17.7, 18.05].forEach((x, i) => add(x, 'pop', { g: .6, n: i + 1 }));
  add(18.6, 'whoosh', { g: .65 });
  add(19.3, 'thud', { g: .85 });
  add(20.05, 'ding', { g: .75 });
  add(20.7, 'pop', { g: .7, n: 4 });
  add(21.7, 'pop', { g: .75, n: 4 });
  [22.0, 22.4, 22.8].forEach((x, i) => add(x, 'tick', { g: .5, n: 4 - i }));
  add(23.35, 'ding', { g: .6 });
  add(24.65, 'pop', { g: .75, n: 3 });
  add(25.65, 'whoosh', { g: .6 });
  add(26.3, 'pop', { g: .75, n: 5 });
  add(27.2, 'ding', { g: .65 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
