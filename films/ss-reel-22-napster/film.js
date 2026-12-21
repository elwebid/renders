// Napster — Silicon Sagas Reel 22. Pop Art, portrait 1080x1920, 30 s.
// Native pop-art print engine (engine/pop.js, WebGL2 Ben-Day plates) copied
// unchanged from styles/pop-art/demo/engine/pop.js (Rule 2, no downgrade).
// Signature format: big hook claim frame 1 (Anton 438/572/692, yellow offset
// shadow), computer large in frame, either/or question card at 21.15 s spoken
// and shown before the payoff, series-promise end card 27.90-30.0 s morphing
// back into the hook frame (motion phase-locked to frame 0, loop lands clean).
// Story: take a song -> dorm room June 1999 -> search + MP3 computer to
// computer -> record shop bypassed -> 26.4 million -> labels + Metallica sued
// -> question -> court shutdown July 2001, streaming kept the promise -> loop.
// Generic computer/discs only: no Napster logo, wordmark or cat-head.
import { clamp, lerp, seg, E } from './ease.js';
import { createPop, T, rectPts, ellipsePts } from './engine/pop.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 3.25, 7.05, 11.65, 13.95, 17.95, 21.15, 22.95, 27.90];
let WORDS = {}, LINES = [], pop = null;
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 3.25, text: "Napster let you take a song from a stranger's computer." },
  { id: 'v2', t: 3.25, end: 7.05, text: 'In June 1999, Shawn Fanning built it in his college dorm room.' },
  { id: 'v3', t: 7.05, end: 11.65, text: "You searched for a song, then downloaded the MP3 straight from someone else's computer, free." },
  { id: 'v4', t: 11.65, end: 13.95, text: 'The record shop was suddenly not part of it.' },
  { id: 'v5', t: 13.95, end: 17.95, text: 'By February 2001, 26.4 million people were using it.' },
  { id: 'v6', t: 17.95, end: 21.15, text: 'The record labels sued. Metallica sued too.' },
  { id: 'v7', t: 21.15, end: 22.95, text: 'Napster or LimeWire?' },
  { id: 'v8', t: 22.95, end: 27.90, text: 'A court shut Napster down that July, but streaming kept its promise: any song, right now.' },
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
// eighth note, head + stem + flag
function note(x, y, s, ink, tilt = 0) {
  pop.save(); pop.translate(x, y); pop.rotate(tilt);
  pop.fill(ellipsePts(0, 0, s * .42, s * .30, 32), ink);
  pop.outline(ellipsePts(0, 0, s * .42, s * .30, 32), Math.max(4, s * .09), { closed: true });
  pop.fill(rectPts(s * .30, -s * 1.25, s * .13, s * 1.25), ink);
  pop.fill([[s * .43, -s * 1.25], [s * .95, -s * 1.02], [s * .95, -s * .62], [s * .43, -s * .88]], ink);
  pop.restore();
}
// CD disc with turning shine (period 3 s, loop-safe)
function cd(x, y, r, t, ink = { b: .30 }) {
  pop.fill(disc(x, y, r), ink); pop.outline(disc(x, y, r), 8, { closed: true });
  pop.outline(disc(x, y, r * .68), 5, { closed: true });
  pop.fill(disc(x, y, r * .30), T.paper); pop.outline(disc(x, y, r * .30), 6, { closed: true });
  const a = t * Math.PI * 2 / 3;
  pop.fill(pop.ribbon([[x + Math.cos(a) * r * .38, y + Math.sin(a) * r * .38],
    [x + Math.cos(a) * r * .92, y + Math.sin(a) * r * .92]], r * .20, { taper: .2, tmin: .4 }), T.yellow);
}
// headphones: band arc + two ear cups
function headphones(x, y, s, ink = T.red) {
  const pts = [];
  for (let i = 0; i <= 28; i++) { const a = Math.PI + i / 28 * Math.PI; pts.push([x + Math.cos(a) * s, y + Math.sin(a) * s * .92]); }
  pop.fill(pop.ribbon(pts, s * .16, { taper: .1, tmin: .8 }), ink);
  for (const sx of [-1, 1]) {
    pop.shape(rrect(x + sx * s - s * .24, y - s * .08, s * .48, s * .72, s * .20), ink, 8, { closed: true });
    pop.fill(rrect(x + sx * s - s * .13, y + s * .06, s * .26, s * .44, s * .12), T.paper);
  }
}
// late-90s desktop: CRT monitor + stand. screen: 'download' | 'search' | 'quiet' | 'notes'
function crt(x, y, w, t, o = {}) {
  const h = w * .74;
  pop.save(); pop.translate(x, y); pop.rotate(o.tilt || 0);
  pop.shape(rrect(-w / 2, -h / 2, w, h, w * .06), o.bodyInk || T.paper, 11, { closed: true });
  pop.fill(rrect(-w / 2, h * .30, w, h * .20, w * .06), { b: .30 });       // shaded chin band
  pop.outline(rrect(-w / 2, h * .30, w, h * .20, w * .06), 6, { closed: true });
  const sw = w * .80, sh = h * .62, sy = -h * .10;
  pop.fill(rrect(-sw / 2, sy - sh / 2, sw, sh, 14), o.screenInk || { b: .78 });
  pop.outline(rrect(-sw / 2, sy - sh / 2, sw, sh, 14), 8, { closed: true });
  if (!o.mini) {
    if (o.screen === 'download') {
      note(-sw * .26, sy - sh * .05, w * .13, T.yellow, -.06);
      pop.text('SONG.MP3', sw * .10, sy - sh * .24, { size: w * .085, font: 'ArchivoBlack', fill: T.paper });
      const bw = sw * .78, bx = -bw / 2, by = sy + sh * .18, bh = h * .085;
      pop.fill(rrect(bx, by, bw, bh, 8), T.paper);
      pop.outline(rrect(bx, by, bw, bh, 8), 6, { closed: true });
      const pr = o.progress != null ? o.progress : ((t / 2.5) % 1);
      if (pr > .02) pop.fill(rrect(bx + 5, by + 5, (bw - 10) * pr, bh - 10, 6), T.red);
      pop.text(Math.round(pr * 100) + '%', 0, by + bh + h * .085, { size: w * .075, font: 'ArchivoBlack', fill: T.paper });
    } else if (o.screen === 'search') {
      pop.fill(rrect(-sw * .42, sy - sh * .40, sw * .84, sh * .20, 10), T.paper);
      pop.outline(rrect(-sw * .42, sy - sh * .40, sw * .84, sh * .20, 10), 6, { closed: true });
      pop.text('SEARCH: SONG', -sw * .36, sy - sh * .295, { size: w * .068, font: 'ArchivoBlack', align: 'left' });
      const rows = o.rows != null ? o.rows : 4;
      for (let i = 0; i < 4; i++) {
        const ry = sy - sh * .08 + i * sh * .185;
        if (i >= rows) break;
        pop.fill(rrect(-sw * .42, ry, sw * .84, sh * .145, 8), i === 1 ? T.yellow : T.paper);
        pop.outline(rrect(-sw * .42, ry, sw * .84, sh * .145, 8), 5, { closed: true });
        note(-sw * .33, ry + sh * .085, w * .055, T.blue);
        pop.fill(rectPts(-sw * .20, ry + sh * .045, sw * (.34 + (i % 3) * .09), sh * .055), { b: .55 });
        pop.text('MP3', sw * .33, ry + sh * .075, { size: w * .058, font: 'ArchivoBlack', fill: T.red });
      }
    } else if (o.screen === 'quiet') {
      pop.fill(rrect(-sw / 2, sy - sh / 2, sw, sh, 14), { b: .16 });
      pop.line([[-sw * .30, sy], [sw * .30, sy]], 7);
      pop.text('OFFLINE', 0, sy + sh * .22, { size: w * .082, font: 'ArchivoBlack', fill: T.blue });
    } else { // notes drifting on screen
      for (let k = 0; k < 3; k++) {
        const u = ((t / 2.5 + k / 3) % 1);
        note(-sw * .28 + k * sw * .28, sy + sh * .22 - u * sh * .44, w * .10, [T.yellow, T.paper, T.red][k], -.08 + k * .07);
      }
    }
    // chin buttons + power light
    pop.fill(disc(w * .34, h * .40, w * .028), o.screen === 'quiet' ? { r: .3 } : T.green);
    pop.outline(disc(w * .34, h * .40, w * .028), 5, { closed: true });
    for (let i = 0; i < 3; i++) {
      pop.fill(rrect(-w * .38 + i * w * .13, h * .365, w * .09, h * .07, 6), T.paper);
      pop.outline(rrect(-w * .38 + i * w * .13, h * .365, w * .09, h * .07, 6), 5, { closed: true });
    }
  } else {
    note(0, sy + sh * .08, w * .16, T.yellow, -.06);
  }
  // stand
  pop.shape(rrect(-w * .13, h / 2, w * .26, h * .13, 8), o.bodyInk || T.paper, 8, { closed: true });
  pop.shape(rrect(-w * .30, h / 2 + h * .13, w * .60, h * .07, 10), o.bodyInk || T.paper, 8, { closed: true });
  pop.restore();
}
function keyboard(x, y, w, tilt = 0) {
  const h = w * .26;
  pop.save(); pop.translate(x, y); pop.rotate(tilt);
  pop.shape(rrect(-w / 2, -h / 2, w, h, 18), T.paper, 9, { closed: true });
  for (let r = 0; r < 3; r++) for (let i = 0; i < 10; i++) {
    const kx = -w * .44 + i * w * .098, ky = -h * .36 + r * h * .30;
    pop.fill(rrect(kx, ky, w * .078, h * .22, 6), (i + r) % 5 === 0 ? T.yellow : { b: .30 });
    pop.outline(rrect(kx, ky, w * .078, h * .22, 6), 4, { closed: true });
  }
  pop.fill(rrect(-w * .22, h * .30, w * .44, h * .16, 8), { b: .30 });
  pop.outline(rrect(-w * .22, h * .30, w * .44, h * .16, 8), 4, { closed: true });
  pop.restore();
}
function hookFrame(t, mode, p, te = t) {
  ground(T.paper, { b: .22 });
  pop.fill(disc(540, 1005, 370), T.yellow);
  pop.fill(disc(540, 1005, 300), T.red);
  pop.fill(disc(540, 1005, 238), T.paper);
  crt(540, 975 + bob(te) * 3, 580, te, { tilt: -.015 + bob(te) * .003, screen: 'download' });
  keyboard(540, 1202, 520, -.01);
  headphones(888, 932 + bob(te) * 3, 82, T.blue);
  cd(178, 880, 78, te);
  cd(238, 1018, 52, te + 1, { r: .30 });
  for (let k = 0; k < 3; k++) {  // notes travelling up from the screen
    const u = ((te / 2.5 + k / 3) % 1);
    note(330 + k * 210 + Math.sin(u * 6 + k) * 20, 852 - u * 46, 58, [T.red, T.blue, T.red][k], -.1 + k * .08);
  }
  if (mode === 'hook') {
    headline('NAPSTER LET YOU', 540, 438, 112, T.blue, T.yellow, p);
    headline('TAKE A SONG FROM', 540, 572, 118, T.red, T.yellow, p);
    headline("A STRANGER'S COMPUTER", 540, 692, 80, T.blue, T.yellow, p);
  } else {
    const out = E(seg(p, 0, .55));            // promise slides up and out
    pop.save(); pop.translate(0, -out * 840);
    headline('FORGOTTEN TECH,', 540, 438, 112, T.blue, T.yellow, 1);
    headline('TWICE A DAY', 540, 572, 128, T.red, T.yellow, 1);
    slip('FOLLOW SILICON SAGAS', 540, 712, 50, 1, -.03, T.blue);
    pop.restore();
    const hp = seg(p, .35, 1);                // hook claim prints back in
    if (hp > 0) {
      headline('NAPSTER LET YOU', 540, 438, 112, T.blue, T.yellow, hp);
      headline('TAKE A SONG FROM', 540, 572, 118, T.red, T.yellow, hp);
      headline("A STRANGER'S COMPUTER", 540, 692, 80, T.blue, T.yellow, hp);
    }
  }
}
function cardHook(t, lt) {
  hookFrame(t, 'hook', 1);
  slip('FREE MP3s', 812, 1172, 42, seg(lt, .35, .8), -.05, T.blue);
}
function cardDorm(t, lt) {
  ground(T.blue, { y: .24 });
  headline('JUNE 1999', 540, 458, 168, T.yellow, T.red, seg(lt, .05, .45));
  slip('SHAWN FANNING · COLLEGE DORM ROOM', 540, 600, 38, seg(lt, .5, .95), -.03, T.red);
  // dorm desk: bed block left, lamp, computer centre-right
  pop.shape(rrect(70, 1085, 330, 120, 24), T.paper, 10, { closed: true });       // bed
  pop.fill(rrect(70, 1085, 330, 46, 24), T.red);
  pop.outline(rrect(70, 1085, 330, 46, 24), 7, { closed: true });
  pop.shape(rrect(92, 1048, 130, 62, 26), T.yellow, 8, { closed: true });        // pillow
  pop.fill(rectPts(96, 1205, 26, 55), T.paper); pop.outline(rectPts(96, 1205, 26, 55), 6, { closed: true });
  pop.fill(rectPts(348, 1205, 26, 55), T.paper); pop.outline(rectPts(348, 1205, 26, 55), 6, { closed: true });
  crt(605, 950 + bob(t) * 6, 520, t, { tilt: -.02, screen: 'notes' });
  keyboard(605, 1195, 460, -.01);
  // desk lamp with light cone
  const lp = E(seg(lt, 1.1, 1.55));
  if (lp > 0) {
    pop.save(); pop.translate(955, 790); pop.scale(1.15 - .15 * lp); pop.translate(-955, -790);
    pop.fill([[915, 830], [1005, 830], [1075, 1120], [855, 1120]], { y: .45 });
    pop.line([[955, 1120], [955, 860]], 14);
    pop.fill([[895, 860], [1015, 860], [985, 775], [925, 775]], T.yellow);
    pop.outline([[895, 860], [1015, 860], [985, 775], [925, 775]], 8, { closed: true });
    pop.fill(disc(955, 852, 26), T.paper); pop.outline(disc(955, 852, 26), 6, { closed: true });
    pop.fill(rrect(890, 1112, 130, 26, 10), T.red); pop.outline(rrect(890, 1112, 130, 26, 10), 6, { closed: true });
    pop.restore();
  }
  slip('BUILT IN A DORM ROOM', 400, 1218, 42, seg(lt, 1.7, 2.15), -.04, T.red);
}
function cardSearch(t, lt) {
  ground(T.yellow, { r: .26 });
  headline('SEARCH. DOWNLOAD.', 540, 458, 112, T.blue, T.red, seg(lt, .05, .45));
  const rows = 1 + Math.floor(seg(lt, .6, 2.2) * 3.99);
  crt(345, 955 + bob(t) * 6, 470, t, { tilt: -.025, screen: 'search', rows });
  crt(770, 955 + bob(t + 1) * 6, 420, t, { tilt: .02, screen: 'download', progress: seg(lt, 2.3, 4.1) });
  // MP3 file travelling computer to computer
  const fp = seg(lt, 2.3, 4.1);
  if (fp > 0 && fp < 1) {
    const fx = lerp(520, 640, E(fp)), fy = 790 - Math.sin(fp * Math.PI) * 95;
    pop.save(); pop.translate(fx, fy); pop.rotate(-.08 + fp * .16);
    pop.shape(rrect(-62, -78, 124, 156, 12), T.paper, 8, { closed: true });
    pop.fill([[34, -78], [62, -50], [34, -50]], { b: .38 });
    pop.outline([[34, -78], [62, -50], [34, -50]], 6, { closed: true });
    note(-8, 28, 62, T.red, -.06);
    pop.text('MP3', 0, 62, { size: 34, font: 'ArchivoBlack', fill: T.blue });
    pop.restore();
  }
  slip('STRAIGHT FROM SOMEONE ELSE', 540, 1218, 42, seg(lt, .9, 1.35), -.03, T.blue);
}
function cardShop(t, lt) {
  ground(T.paper, { b: .22 });
  headline('NO RECORD SHOP', 540, 458, 132, T.red, T.yellow, seg(lt, .05, .45));
  // shop front, bypassed: awning, window of CDs, big red cross stamps in
  pop.shape(rrect(160, 765, 760, 440, 18), T.paper, 11, { closed: true });
  for (let i = 0; i < 7; i++) {  // striped awning
    const ax = 160 + i * 108.6;
    pop.fill([[ax, 765], [ax + 108.6, 765], [ax + 95, 850], [ax + 13, 850]], i % 2 ? T.paper : T.red);
    pop.outline([[ax, 765], [ax + 108.6, 765], [ax + 95, 850], [ax + 13, 850]], 6, { closed: true });
  }
  pop.fill(rrect(225, 895, 410, 250, 12), { b: .30 });
  pop.outline(rrect(225, 895, 410, 250, 12), 8, { closed: true });
  cd(335, 1015, 78, t); cd(525, 1015, 78, t + 1, { r: .30 });
  pop.shape(rrect(685, 895, 165, 310, 12), T.yellow, 8, { closed: true });       // door
  pop.fill(disc(822, 1055, 13), T.red); pop.outline(disc(822, 1055, 13), 5, { closed: true });
  slip('RECORDS', 540, 712, 44, seg(lt, .35, .8), -.02, T.blue);
  const xp = E(seg(lt, 1.15, 1.55));
  if (xp > 0) {  // bypass cross stamps over the shop
    pop.save(); pop.translate(540, 990); pop.scale(1.25 - .25 * xp); pop.rotate(-.04);
    pop.fill(pop.ribbon([[-330, -190], [330, 190]], 52, { taper: .05, tmin: .9 }), T.red);
    pop.fill(pop.ribbon([[330, -190], [-330, 190]], 52, { taper: .05, tmin: .9 }), T.red);
    pop.restore();
  }
  slip('NOT PART OF IT', 540, 1218, 44, seg(lt, 1.55, 2.0), -.03, T.red);
}
function cardCounter(t, lt) {
  ground(T.paper, { r: .24 });
  const cp = E(seg(lt, .45, 2.9));
  const n = Math.round(26400000 * cp / 100000) * 100000;
  headline(n.toLocaleString('en-GB'), 540, 462, 150, T.red, T.yellow, seg(lt, .05, .45));
  slip('PEOPLE USING IT · FEB 2001', 540, 592, 40, seg(lt, .35, .8), -.03, T.blue);
  const grounds = [T.red, T.yellow, T.blue];
  for (let k = 0; k < 15; k++) {
    const i = k % 5, j = (k / 5) | 0, x = 150 + i * 195, y = 740 + j * 172;
    const p = E(seg(lt, .55 + k * k * .008, .85 + k * k * .008));
    if (p <= 0) continue;
    pop.save(); pop.translate(x, y); pop.scale(1.2 - .2 * p); pop.rotate(((k * 37) % 5 - 2) * .01); pop.translate(-x, -y);
    pop.fill(rectPts(x - 90, y - 80, 180, 160), grounds[(i + j) % 3]);
    pop.outline(rectPts(x - 90, y - 80, 180, 160), 6, { closed: true });
    if (k % 3 === 2) headphones(x, y + 8, 52, T.paper);
    else crt(x, y - 6, 128, t, { mini: true, tilt: ((k * 53) % 5 - 2) * .02 });
    pop.restore();
  }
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
function cardLawsuit(t, lt) {
  ground(T.red, { y: .5 });
  headline('THEN THE LAWSUITS', 540, 458, 118, T.yellow, T.blue, seg(lt, .05, .45));
  crt(540, 1010 + bob(t) * 5, 520, t, { tilt: -.015, screen: 'notes' });
  keyboard(540, 1212, 460, -.01);
  stampSlip('LABELS SUED', 400, 790, 58, seg(lt, .75, 1.05), -.07, T.red);
  stampSlip('METALLICA SUED', 660, 1150, 54, seg(lt, 1.85, 2.15), .05, T.blue);
}
function cardQuestion(t, lt) {
  ground(T.paper, { b: .22 });
  pop.fill(rectPts(-60, 760, 600, 700), T.yellow);
  pop.fill(rectPts(540, 760, 600, 700), { b: .38 });
  headline('NAPSTER', 540, 448, 138, T.red, T.yellow, seg(lt, .02, .3));
  headline('OR', 540, 568, 92, T.blue, T.yellow, seg(lt, .15, .43));
  headline('LIMEWIRE?', 540, 692, 138, T.blue, T.yellow, seg(lt, .28, .56));
  crt(272, 1000 + bob(t) * 6, 430, t, { tilt: -.03, screen: 'download' });
  cd(805, 955, 132, t);
  headphones(805, 1178, 62, T.red);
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
  pop.fill([[ -w * .10, -h * .20], [w * .18, -h * .10], [-w * .10, 0]], T.red);   // play triangle
  pop.outline([[ -w * .10, -h * .20], [w * .18, -h * .10], [-w * .10, 0]], 6, { closed: true });
  const bw = w * .66;  // streaming progress bar, moving
  pop.fill(rrect(-bw / 2, h * .14, bw, h * .035, 8), T.paper);
  pop.outline(rrect(-bw / 2, h * .14, bw, h * .035, 8), 5, { closed: true });
  pop.fill(rrect(-bw / 2 + 4, h * .14 + 4, (bw - 8) * ((t / 2.5) % 1), h * .035 - 8, 6), T.red);
  for (let i = 0; i < 3; i++) note(-w * .24 + i * w * .24, h * .30, w * .13, T.paper, -.06 + i * .06);
  pop.fill(rrect(-w * .16, h * .43, w * .32, h * .022, 8), { b: .45 });
  pop.restore();
}
function cardCoda(t, lt) {
  ground(T.blue, { y: .24 });
  const pp = seg(lt, 2.55, 3.15);   // shutdown first, then the phone takes over
  headline(pp < .5 ? 'SHUT DOWN' : 'ANY SONG, RIGHT NOW', 540, 458, pp < .5 ? 150 : 104,
    T.yellow, T.red, seg(lt, .05, .45));
  if (pp < 1) {
    pop.save(); pop.translate(-E(pp) * 760, 0);
    crt(430, 990 + bob(t) * 4, 560, t, { tilt: -.02, screen: 'quiet' });
    keyboard(430, 1218, 480, -.01);
    pop.restore();
    stampSlip('JULY 2001', 720, 800, 56, seg(lt, .85, 1.15), -.06, T.red);
  }
  if (pp > 0) {
    pop.save(); pop.translate((1 - E(pp)) * 760, 0);
    phone(540, 985 + bob(t) * 5, 300, t, pp);
    headphones(845, 1010, 82, T.yellow);
    cd(235, 1050, 82, t);
    for (let k = 0; k < 3; k++) {
      const u = ((t / 2.5 + k / 3) % 1);
      note(380 + k * 160, 720 - u * 60, 58, [T.yellow, T.paper, T.yellow][k], -.1 + k * .08);
    }
    pop.restore();
  }
  slip(pp < .5 ? 'A COURT SHUT IT DOWN' : 'STREAMING KEPT THE PROMISE', 540, 1218, 42,
    seg(lt, pp < .5 ? 1.3 : 3.3, pp < .5 ? 1.75 : 3.75), -.03, T.red);
}
function cardEnd(t, lt) {
  const p = seg(lt, 0.95, 1.75);   // morph back into the hook frame by t=30
  const te = lerp(t, 30, E(p));    // phase-lock bob/notes/progress to frame 0
  hookFrame(t, 'end', p, te);
}
const DRAW = [cardHook, cardDorm, cardSearch, cardShop, cardCounter, cardLawsuit, cardQuestion, cardCoda, cardEnd];
function cardAtTime(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c) i = j; }); return i; }

function drawCue(t) {
  pop.fill(rectPts(150, 300, 780, 34), T.paper);
  pop.outline(rectPts(150, 300, 780, 34), 4, { closed: true });
  pop.text('Sources: Britannica · Napster histories', 540, 318,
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
  add(0.35, 'pop', { g: .8, n: 2 });                 // FREE MP3s slip
  add(2.45, 'ding', { g: .65 });                     // download bar fills
  add(3.45, 'chirp', { g: .8 });                     // modem-ish chirp, dorm
  add(3.75, 'pop', { g: .75, n: 4 });                // dorm slip
  add(4.35, 'ding', { g: .6 });                      // lamp lights
  add(4.95, 'pop', { g: .75, n: 3 });                // dorm room slip
  add(7.25, 'chirp', { g: .8 });                     // modem-ish chirp, search
  [7.65, 8.25, 8.85].forEach((x, i) => add(x, 'tick', { g: .6, n: i }));  // search rows
  add(9.35, 'whoosh', { g: .65 });                   // MP3 file travels
  add(11.15, 'ding', { g: .7 });                     // download lands
  add(12.0, 'pop', { g: .75, n: 5 });                // RECORDS slip
  add(12.85, 'thud', { g: .95 });                    // bypass cross stamps
  add(13.25, 'pop', { g: .75, n: 3 });               // NOT PART OF IT slip
  for (let k = 0; k < 15; k += 2) add(14.5 + k * k * .008, 'tick', { g: .5, n: k });
  add(16.9, 'ding', { g: .7 });                      // counter lands
  add(18.75, 'thud', { g: .95 });                    // LABELS SUED stamp
  add(19.85, 'thud', { g: .95 });                    // METALLICA SUED stamp
  add(21.45, 'ding', { g: .75 });                    // question
  add(23.85, 'thud', { g: .9 });                      // JULY 2001 stamp
  add(25.60, 'whoosh', { g: .65 });                  // phone takes over
  add(26.40, 'pop', { g: .75, n: 3 });               // streaming slip
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
