// The Walkman — Silicon Sagas Reel 16. Pop Art, portrait 1080x1920, 30 s.
// Native pop-art print engine (engine/pop.js, WebGL2 Ben-Day plates): red/yellow/
// blue plates + black key on paper, misregistration, Anton headlines printed in,
// paper-slip labels and subtitles. No onomatopoeia, no balloons, no panels.
// Story: no record / no speaker -> Ibuka's flight -> Pressman stripped ->
// 1 July 1979, 33,000 yen, two jacks + hotline -> 3,000 then sold out ->
// 100 million by 1989 -> cassette line ends 2010, pencil rewind -> loop home.
import { clamp, lerp, seg, E } from './ease.js';
import { createPop, T, rectPts, ellipsePts } from './engine/pop.js';
export const W = 1080, H = 1920, DUR = 30;
const HOME = 28.63;
const CARDS = [0, 3.42, 7.22, 10.70, 16.71, 20.75, 24.03, HOME];
let WORDS = {}, LINES = [], pop = null;
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 3.42, text: 'This player could not record. It had no speaker either.' },
  { id: 'v2', t: 3.42, end: 7.22, text: 'Ibuka wanted music on long flights, without a heavy recorder.' },
  { id: 'v3', t: 7.22, end: 10.70, text: 'Engineers stripped a Pressman recorder to stereo playback only.' },
  { id: 'v4', t: 10.70, end: 16.71, text: 'It went on sale in Japan on 1 July 1979, for 33,000 yen.' },
  { id: 'v5', t: 16.71, end: 20.75, text: 'About 3,000 sold in month one. Then the first run sold out.' },
  { id: 'v6', t: 20.75, end: 24.03, text: 'By 1989, over 100 million Walkmans had sold.' },
  { id: 'v7', t: 24.03, end: HOME, text: 'Cassette Walkmans ended in Japan in 2010, after about 200 million sold.' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));

const bob = t => Math.sin(Math.PI * t);            // period 2 s, loop-safe
const spin = t => t * Math.PI * 2 / 3;              // reel turn, period 3 s, loop-safe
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
function crossChip(x, y, s, p) { // red circle-slash stamp
  if (p <= 0) return;
  const sc = 1.25 - .25 * E(p);
  pop.save(); pop.translate(x, y); pop.scale(sc); pop.rotate(-.12);
  pop.fill(disc(0, 0, s), T.paper); pop.outline(disc(0, 0, s), 8, { closed: true });
  pop.line([[-s * .58, -s * .58], [s * .58, s * .58]], s * .34);
  pop.line([[s * .58, -s * .58], [-s * .58, s * .58]], s * .34);
  pop.restore();
}
function reelHub(x, y, r, t, ink) {
  pop.fill(disc(x, y, r), T.paper); pop.outline(disc(x, y, r), 6, { closed: true });
  for (let i = 0; i < 6; i++) {
    const a = spin(t) + i * Math.PI / 3;
    pop.line([[x + Math.cos(a) * r * .25, y + Math.sin(a) * r * .25],
              [x + Math.cos(a) * r * .88, y + Math.sin(a) * r * .88]], Math.max(5, r * .20));
  }
  pop.fill(disc(x, y, r * .24), ink || T.red);
}
// TPS-L2 print: blue body, silver top band, cassette window with turning reels,
// orange hotline button, two headphone jacks. o:{tilt, bodyInk, mini}
function walkman(x, y, w, t, o = {}) {
  const h = w * 1.42, ink = o.bodyInk || T.blue;
  pop.save(); pop.translate(x, y); pop.rotate(o.tilt || 0);
  pop.shape(rrect(-w / 2, -h / 2, w, h, w * .07), ink, 11, { closed: true });
  pop.fill(rrect(-w / 2, -h / 2, w, h * .20, w * .07), T.paper);            // silver band
  pop.outline(rrect(-w / 2, -h / 2, w, h * .20, w * .07), 8, { closed: true });
  if (!o.mini) pop.text('WALKMAN', 0, -h * .395, { size: w * .115, font: 'ArchivoBlack' });
  // cassette window
  const wy = -h * .02, ww = w * .80, wh = h * .46;
  pop.fill(rrect(-ww / 2, wy - wh / 2, ww, wh, 16), T.paper);
  pop.outline(rrect(-ww / 2, wy - wh / 2, ww, wh, 16), 8, { closed: true });
  pop.fill(rectPts(-ww / 2 + 14, wy - wh * .30, ww - 28, wh * .60), { r: .30 });  // tape pack dots
  reelHub(-ww * .27, wy, ww * .17, t, T.blue);
  reelHub(ww * .27, wy, ww * .17, t, T.red);
  pop.line([[-ww * .27, wy + ww * .17], [ww * .27, wy + ww * .17]], 7);           // tape run
  // controls row: play triangle, stop square, orange hotline button
  const cy = h * .335;
  pop.shape([[-w * .34, cy - w * .055], [-w * .34, cy + w * .055], [-w * .22, cy]], T.paper, 6, { closed: true });
  pop.shape(rrect(-w * .10, cy - w * .05, w * .10, w * .10, 6), T.paper, 6, { closed: true });
  pop.fill(disc(w * .24, cy, w * .075), T.orange); pop.outline(disc(w * .24, cy, w * .075), 7, { closed: true });
  // two headphone jacks on the bottom edge
  for (const jx of [-w * .20, w * .02]) {
    pop.fill(disc(jx, h * .455, w * .045), T.paper); pop.outline(disc(jx, h * .455, w * .045), 6, { closed: true });
    pop.fill(disc(jx, h * .455, w * .018), T.blue);
  }
  pop.restore();
}
function headphones(x, y, s, t, ink) { // lightweight band + foam pads, cable swaying
  const sway = bob(t) * 8;
  pop.save(); pop.translate(x, y);
  const pts = [];
  for (let i = 0; i <= 24; i++) { const a = Math.PI * (1.08 - 1.16 * i / 24); pts.push([Math.cos(a) * s, -Math.sin(a) * s * .82]); }
  pop.line(pts, 13);
  for (const sx of [-1, 1]) {
    pop.fill(ellipsePts(sx * s * .99, s * .12, s * .27, s * .38, 40), ink || T.red);
    pop.outline(ellipsePts(sx * s * .99, s * .12, s * .27, s * .38, 40), 8, { closed: true });
    pop.fill(ellipsePts(sx * s * .99, s * .12, s * .13, s * .22, 32), T.paper);
  }
  const cable = [];
  for (let i = 0; i <= 20; i++) { const u = i / 20; cable.push([s * .99 - u * s * .55 + Math.sin(u * 5 + bob(t)) * 16 * u + sway * u, s * .38 + u * s * 1.05]); }
  pop.line(cable, 8);
  pop.restore();
}
function cassette(x, y, w, t, o = {}) {
  const h = w * .64;
  pop.save(); pop.translate(x, y); pop.rotate(o.tilt || 0);
  pop.shape(rrect(-w / 2, -h / 2, w, h, 26), o.bodyInk || T.blue, 12, { closed: true });
  pop.fill(rrect(-w * .42, -h * .38, w * .84, h * .52, 18), T.paper);
  pop.outline(rrect(-w * .42, -h * .38, w * .84, h * .52, 18), 8, { closed: true });
  pop.fill(rectPts(-w * .40, -h * .30, w * .80, h * .36), { r: .30 });
  reelHub(-w * .24, -h * .12, w * .105, t, T.blue);
  reelHub(w * .24, -h * .12, w * .105, t, T.red);
  pop.shape([[-w * .30, h / 2], [-w * .18, h * .22], [w * .18, h * .22], [w * .30, h / 2]], T.paper, 8, { closed: true });
  for (const sx of [-1, 1]) { pop.fill(disc(sx * w * .44, -h * .40, 13), T.paper); pop.outline(disc(sx * w * .44, -h * .40, 13), 5, { closed: true }); }
  pop.restore();
}
function plane(x, y, s, tilt) {
  pop.save(); pop.translate(x, y); pop.rotate(tilt); pop.scale(s);
  const body = [[-260, 0], [-190, -34], [60, -40], [210, -26], [275, 4], [210, 30], [40, 38], [-180, 34], [-245, 18]];
  pop.shape(body, T.paper, 10, { closed: true });
  pop.shape([[-40, -34], [30, -128], [92, -128], [70, -30]], T.red, 9, { closed: true });      // wing
  pop.shape([[-238, -8], [-292, -104], [-238, -104], [-196, -26]], T.blue, 9, { closed: true }); // tail
  pop.fill(rectPts(-180, 12, 400, 13), T.red);
  for (let i = 0; i < 7; i++) pop.fill(disc(-120 + i * 48, -12, 11), T.blue);
  pop.restore();
}

function cardHook(t, lt, home) {
  const p = home ? 1 - seg(lt, .45, 1.37) : seg(lt, 0, 1.1);
  ground(T.yellow, { r: .26 });
  pop.fill(disc(540, 920, 430), T.red);
  pop.fill(disc(540, 920, 358), T.yellow);
  headline('THE WALKMAN', 540, 452, 152, T.red, T.blue, seg(p, .05, .55));
  const sc = 1.12 - .12 * E(seg(p, 0, .5));
  pop.save(); pop.translate(540, 915); pop.scale(sc); pop.translate(-540, -915);
  walkman(505, 915 + bob(t) * 8, 430, t, { tilt: -.035 + bob(t) * .008 });
  pop.restore();
  headphones(815, 705 + bob(t) * 6, 122, t, T.red);
  crossChip(195, 655, 70, seg(p, .45, .75));
  slip('NO RECORD', 250, 820, 44, seg(p, .5, .8), -.05, T.blue);
  crossChip(858, 1085, 74, seg(p, .65, .95));
  slip('NO SPEAKER', 815, 1200, 44, seg(p, .7, 1), .04, T.blue);
}
function cardFlight(t, lt) {
  ground(T.blue, { y: .24 });
  headline('MUSIC ON', 540, 445, 168, T.paper, T.red, seg(lt, .05, .45));
  headline('A PLANE', 540, 610, 168, T.yellow, T.red, seg(lt, .25, .65));
  // dotted flight path + plane crossing
  for (let i = 0; i < 16; i++) {
    const u = i / 15, x = 70 + u * 940, y = 812 - Math.sin(u * Math.PI) * 40;
    pop.fill(disc(x, y, 9), T.paper);
  }
  const px = -220 + E(seg(lt, .15, 3.55)) * 1520;
  plane(px, 762 - Math.sin(clamp((px - 70) / 940) * Math.PI) * 40 + bob(t) * 5, .58, -.04);
  pop.fill(disc(540, 1055, 262), T.paper);
  pop.fill(disc(540, 1055, 218), { y: .55 });
  walkman(430, 1025 + bob(t) * 7, 305, t, { tilt: -.03 });
  headphones(722, 932 + bob(t) * 6, 114, t, T.red);
  slip('SONY CO-FOUNDER MASARU IBUKA', 540, 1215, 38, seg(lt, 1.1, 1.55), -.03, T.red);
}
function cardStrip(t, lt) {
  ground(T.paper, { b: .22 });
  headline('STRIP IT DOWN', 540, 455, 150, T.blue, T.red, seg(lt, .05, .45));
  // Pressman recorder (left): speaker grille + red REC button
  pop.save(); pop.translate(285, 920); pop.rotate(-.03);
  pop.shape(rrect(-165, -250, 330, 500, 30), { b: .45 }, 11, { closed: true });
  pop.fill(rrect(-125, -205, 250, 150, 14), T.paper); pop.outline(rrect(-125, -205, 250, 150, 14), 8, { closed: true });
  reelHub(-62, -130, 42, t, T.blue); reelHub(62, -130, 42, t, T.red);
  for (let i = 0; i < 4; i++) pop.line([[-105, 15 + i * 34], [105, 15 + i * 34]], 13);   // speaker grille
  pop.fill(disc(0, 195, 34), T.red); pop.outline(disc(0, 195, 34), 7, { closed: true });
  pop.restore();
  slip('PRESSMAN', 285, 1215, 44, seg(lt, .3, .7), -.04, T.blue);
  // parts fly out: grille disc + REC button with crosses
  const fp = E(seg(lt, .9, 1.7));
  if (fp > 0) {
    crossChip(285 - fp * 145, 720 - fp * 85, 50, seg(lt, 1.2, 1.6));
    crossChip(285 + fp * 175, 1115 - fp * 20, 50, seg(lt, 1.45, 1.85));
  }
  // arrow
  const ap = E(seg(lt, 1.0, 1.5));
  if (ap > 0) {
    pop.save(); pop.translate(540, 920); pop.scale(ap);
    pop.shape([[-70, -26], [25, -26], [25, -62], [95, 0], [25, 62], [25, 26], [-70, 26]], T.red, 9, { closed: true });
    pop.restore();
  }
  const wp = E(seg(lt, 1.35, 1.85));
  if (wp > 0) {
    pop.save(); pop.translate(795, 920); pop.scale(1.18 - .18 * wp); pop.translate(-795, -920);
    walkman(795, 920 + bob(t) * 7, 320, t, { tilt: .03 });
    pop.restore();
  }
  slip('STEREO PLAYBACK ONLY', 785, 1215, 36, seg(lt, 1.9, 2.35), .03, T.red);
}
function cardLaunch(t, lt) {
  ground(T.red, { y: .5 });
  headline('1 JULY 1979', 540, 460, 178, T.yellow, T.blue, seg(lt, .05, .45));
  walkman(405, 925 + bob(t) * 8, 405, t, { tilt: -.03 });
  headphones(805, 745 + bob(t) * 6, 118, t, T.yellow);
  // price tag stamp
  const pp = E(seg(lt, 2.6, 3.1));
  if (pp > 0) {
    pop.save(); pop.translate(775, 990); pop.rotate(-.14); pop.scale(1.3 - .3 * pp);
    pop.fill(rrect(-190, -82, 380, 164, 20), T.paper); pop.outline(rrect(-190, -82, 380, 164, 20), 9, { closed: true });
    pop.fill(disc(-168, 0, 17), T.red); pop.outline(disc(-168, 0, 17), 6, { closed: true });
    pop.text('33,000 YEN', 18, 4, { size: 70, font: 'Anton', fill: T.red });
    pop.restore();
  }
  if (lt < 3.9) slip('TPS-L2 · JAPAN', 330, 1218, 46, seg(lt, .7, 1.15), -.04, T.blue);
  // second-half detail callouts
  const dp = seg(lt, 3.9, 4.4);
  if (dp > 0) {
    pop.line([[360, 1245], [330, 1150]], 7);
    slip('TWO HEADPHONE JACKS', 540, 1218, 40, dp, .02, T.blue);
  }
}
function cardSales(t, lt) {
  ground(T.paper, { r: .24 });
  const cp = E(seg(lt, 1.5, 3.1));
  const n = Math.round(3000 + 27000 * cp);
  headline(n.toLocaleString('en-GB'), 540, 470, 210, T.red, T.blue, seg(lt, .05, .45));
  // copies stamp in, faster and faster (5 x 4)
  const grounds = [T.red, T.yellow, T.blue], bodies = [T.blue, T.red, T.yellow];
  for (let k = 0; k < 20; k++) {
    const i = k % 5, j = (k / 5) | 0, x = 150 + i * 195, y = 695 + j * 150;
    const p = E(seg(lt, .55 + k * k * .0045, .85 + k * k * .0045));
    if (p <= 0) continue;
    pop.save(); pop.translate(x, y); pop.scale(1.2 - .2 * p); pop.rotate(((k * 37) % 5 - 2) * .01); pop.translate(-x, -y);
    pop.fill(rectPts(x - 90, y - 70, 180, 140), grounds[(i + j) % 3]);
    pop.outline(rectPts(x - 90, y - 70, 180, 140), 6, { closed: true });
    walkman(x, y + 4, 82, t, { mini: true, bodyInk: bodies[(i + 2 * j) % 3], tilt: ((k * 53) % 5 - 2) * .02 });
    pop.restore();
  }
  slip(lt < 1.5 ? 'MONTH ONE' : 'FIRST RUN SOLD OUT', 540, 1218, 46, seg(lt, .35, .8), -.03, T.blue);
}
function cardWall(t, lt) {
  ground(T.blue, { y: .24 });
  headline('100 MILLION', 540, 460, 176, T.yellow, T.red, seg(lt, .05, .45));
  const grounds = [T.red, T.yellow, T.paper], bodies = [T.blue, T.red, T.yellow];
  const order = [0, 2, 6, 8, 1, 3, 5, 7, 4];
  order.forEach((idx, k) => {
    const i = idx % 3, j = (idx / 3) | 0, x = 205 + i * 335, y = 695 + j * 198;
    const p = E(seg(lt, .35 + k * .16, .65 + k * .16)); if (p <= 0) return;
    const flip = idx === 4 ? seg(lt, 2.1, 2.55) : 0;
    const sx = flip > 0 && flip < 1 ? Math.max(.05, Math.abs(Math.cos(flip * Math.PI))) : 1;
    pop.save(); pop.translate(x, y); pop.scale((1.18 - .18 * p) * sx, 1.18 - .18 * p); pop.rotate(((idx * 37) % 5 - 2) * .008); pop.translate(-x, -y);
    pop.fill(rectPts(x - 158, y - 100, 316, 200), flip >= .5 ? T.yellow : grounds[(i + j) % 3]);
    pop.outline(rectPts(x - 158, y - 100, 316, 200), 7, { closed: true });
    walkman(x, y + 6, 118, t, { mini: true, bodyInk: flip >= .5 ? T.red : bodies[(i + 2 * j) % 3] });
    pop.restore();
  });
  slip('WALKMAN SALES BY 1989', 540, 1218, 44, seg(lt, 1.5, 1.95), -.03, T.red);
}
function cardEnd(t, lt) {
  ground(T.yellow, { r: .26 });
  headline('200 MILLION', 540, 460, 176, T.blue, T.red, seg(lt, .05, .45));
  cassette(540, 860 + bob(t) * 7, 760, t, { tilt: -.02 });
  // pencil in the right hub, turning as it rewinds
  const pp = E(seg(lt, 2.5, 3.0));
  if (pp > 0) {
    pop.save(); pop.translate(722, 800 + bob(t) * 7); pop.rotate(-.55 + Math.sin(Math.PI * t) * .18); pop.scale(pp);
    pop.shape(rectPts(-26, -330, 52, 300), T.red, 8, { closed: true });
    pop.shape([[-26, -30], [26, -30], [0, 26]], T.paper, 8, { closed: true });
    pop.fill(rectPts(-26, -330, 52, 42), T.blue);
    pop.restore();
  }
  slip('CASSETTE WALKMAN · 1979 TO 2010', 540, 1120, 42, seg(lt, .8, 1.25), -.03, T.blue);
  slip('REWIND WITH A PENCIL?', 540, 1212, 46, seg(lt, 2.9, 3.35), .03, T.red);
}
const DRAW = [cardHook, cardFlight, cardStrip, cardLaunch, cardSales, cardWall, cardEnd,
              (t, lt) => cardHook(t, lt, true)];
function cardAtTime(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c) i = j; }); return i; }

function drawCue(t) {
  // source strip above the caption slip, inside the safe zone
  pop.fill(rectPts(150, 300, 780, 34), T.paper);
  pop.outline(rectPts(150, 300, 780, 34), 4, { closed: true });
  pop.text('Sources: Sony sales figures · company histories', 540, 318,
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
  const settle = idx === 0 || idx === 7 ? 1 : E(seg(lt, 0, .38));
  const off = 1 + (1 - settle) * 5;
  let mask = [1, 1, 1, 1];
  if (idx === 2) { // plate by plate on the strip card (red first: never a blank sheet)
    mask = lt < .14 ? [1, 0, 0, 0] : lt < .28 ? [1, 1, 0, 0] : lt < .42 ? [1, 1, 1, 0] : [1, 1, 1, 1];
  }
  pop.present({ cell: 7, off: [[off, -off * .7], [-off * .8, off * .6], [off * .5, off]], offMax: 9, age: .06, rough: .08, mask });
}
export function buildEvents() {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  CARDS.slice(1, 7).forEach(c => add(c, 'thud', { g: .9 }));
  add(HOME, 'thud', { g: .7 });
  [0.75, 1.0].forEach((x, i) => add(x, 'pop', { g: .8, n: i * 2 }));            // cross chips
  add(3.7, 'whoosh', { g: .8 });                                               // plane
  [7.22, 7.36, 7.5, 7.64].forEach(x => add(x, 'tok', { g: .7 }));              // plates land
  add(8.35, 'pop', { g: .8, n: 4 }); add(8.6, 'pop', { g: .8, n: 6 });         // parts out
  add(8.85, 'whoosh', { g: .7 }); add(8.95, 'thud', { g: .8 });                // walkman lands
  add(13.3, 'thud', { g: .95 });                                               // price stamp
  add(14.6, 'pop', { g: .75, n: 3 });                                          // jacks callout
  for (let k = 0; k < 20; k += 2) add(17.26 + k * k * .0045, 'tick', { g: .5, n: k });
  add(19.85, 'ding', { g: .7 });                                               // sold out
  for (let k = 0; k < 9; k++) add(21.1 + k * .16, 'tick', { g: .55, n: k });   // wall stamps
  add(23.0, 'pop', { g: .85, n: 5 });                                          // centre flip
  add(24.85, 'ding', { g: .7 });
  [26.6, 26.85, 27.1, 27.35].forEach((x, i) => add(x, 'tok', { g: .55, n: i })); // pencil turns
  add(29.3, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
