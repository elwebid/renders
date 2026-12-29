// Clippy — Silicon Sagas Reel 38. Pop Art, portrait 1080x1920, 30 s.
// Native pop-art print engine (engine/pop.js, WebGL2 Ben-Day plates) copied
// unchanged from Reel 34 (Rule 2, no downgrade; core/ and styles/ untouched).
// Signature format: big hook claim frame 1 (Anton, yellow offset shadow),
// large original bent-wire paperclip character in motion over a letter,
// either/or question card spoken and shown at 21.15 s before the payoff,
// series-promise end card 27.90-30.0 s morphing back into the hook frame
// (motion phase-locked to frame 0, loop lands clean).
// Story: early AI assistant -> Office 97 Clippit watched typing -> Microsoft
// Research probability maths -> shipped simple triggers -> Type Dear, it
// popped up -> interrupted, learned little, hard to switch off -> question
// -> off by default 2001, removed 2007, back as an emoji.
// Original paperclip character only, generic document/letter/emoji imagery,
// plain typography, no logos or wordmarks, stylised print art, never a photo.
import { clamp, lerp, seg, E } from './ease.js';
import { createPop, T, rectPts, ellipsePts } from './engine/pop.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 3.80, 7.72, 11.33, 14.35, 17.78, 21.15, 23.05, 27.90];
let WORDS = {}, LINES = [], pop = null;
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 3.80, text: 'Clippy was an AI assistant, years before AI assistants were normal.' },
  { id: 'v2', t: 3.80, end: 7.72, text: 'In Office 97, the paperclip named Clippit watched what you typed.' },
  { id: 'v3', t: 7.72, end: 11.33, text: 'Behind it, Microsoft Research used probability maths to guess your goal.' },
  { id: 'v4', t: 11.33, end: 14.35, text: 'But the shipped version guessed from simple triggers instead.' },
  { id: 'v5', t: 14.35, end: 17.78, text: 'Type Dear, and up it popped, offering help with your letter.' },
  { id: 'v6', t: 17.78, end: 21.15, text: 'It interrupted often, learned little, and was hard to switch off.' },
  { id: 'v7', t: 21.15, end: 23.05, text: 'Helpful or annoying?' },
  { id: 'v8', t: 23.05, end: 27.90, text: 'Microsoft switched it off by default in 2001, removed it in 2007, then brought Clippy back as an emoji.' },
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
// ---- original bent-wire paperclip character ----
// stadium (capsule) centreline points, optionally an open arc
function stadium(w, h, a0 = 0, a1 = 1) {
  const r = w / 2, cy = h / 2 - r, pts = [];
  const arc = (cx, cyy, from, to, n) => {
    for (let i = 0; i <= n; i++) { const a = from + (to - from) * i / n;
      pts.push([cx + Math.cos(a) * r, cyy + Math.sin(a) * r]); }
  };
  const side = (x, from, to, n) => {
    for (let i = 1; i <= n; i++) pts.push([x, from + (to - from) * i / n]);
  };
  arc(0, cy, Math.PI / 2, 0, 24);          // bottom centre -> right
  side(r, cy, -cy, 16);                    // right side up
  arc(0, -cy, 0, -Math.PI, 40);            // top arc right -> left
  side(-r, -cy, cy, 16);                   // left side down
  arc(0, cy, Math.PI, Math.PI / 2, 24);    // left -> bottom centre
  const i0 = Math.floor(a0 * (pts.length - 1)), i1 = Math.ceil(a1 * (pts.length - 1));
  return pts.slice(i0, i1 + 1);
}
function wire(pts, width, ink) {
  const r = pop.ribbon(pts, width, { taper: 0 });
  pop.fill(r, ink);
  pop.outline(r, Math.max(4, width * .17), { closed: true });
}
function clipChar(x, y, h, o = {}) {
  const w = h * .62, wireW = h * .085, ink = o.ink || { b: .55 };
  pop.save(); pop.translate(x, y); pop.rotate(o.tilt || 0);
  if (o.alpha !== undefined) pop.alpha(o.alpha);
  // inner loop first (behind outer at the join), open at lower right
  const iw = w * .54, ih = h * .80;
  const inner = stadium(iw, ih, .02, .98).map(([px, py]) => [px, py + h * .045]);
  wire(inner, wireW, ink);
  // connector from inner lower-right to outer right side
  wire([[iw / 2, h * .34], [w / 2, h * .38]], wireW, ink);
  // outer loop, wire ends meeting at the bottom centre
  const outer = stadium(w, h, .018, .982);
  wire(outer, wireW, ink);
  // wire end caps
  for (const [cx, cy] of [outer[0], outer[outer.length - 1], inner[0], inner[inner.length - 1]]) {
    pop.fill(disc(cx, cy, wireW * .5), ink);
    pop.outline(disc(cx, cy, wireW * .5), Math.max(3, wireW * .16), { closed: true });
  }
  if (o.face !== false) {
    const look = o.look || [0, 0], er = w * .175, ey = -h * .485;
    for (const s of [-1, 1]) {
      const ex = s * w * .21;
      // brow
      const browY = ey - er * 1.28 + (o.browRaise || 0) * -8;
      pop.line(ellipsePts(ex, browY + er * .35, er * .95, er * .62, 24, Math.PI * 1.12, Math.PI * 1.88),
        Math.max(6, h * .022));
      pop.fill(disc(ex, ey, er), T.paper);
      pop.outline(disc(ex, ey, er), Math.max(5, h * .016), { closed: true });
      pop.fill(disc(ex + look[0] * er * .38, ey + look[1] * er * .38, er * .42), { b: .9 });
      pop.fill(disc(ex + look[0] * er * .38 - er * .13, ey + look[1] * er * .38 - er * .13, er * .14), T.paper);
    }
    // mouth
    if (o.mouth === 'o') {
      pop.fill(disc(0, -h * .30, w * .075), T.red);
      pop.outline(disc(0, -h * .30, w * .075), Math.max(4, h * .013), { closed: true });
    } else if (o.mouth === 'flat') {
      pop.line([[-w * .13, -h * .30], [w * .13, -h * .30]], Math.max(5, h * .018));
    } else {
      pop.line(ellipsePts(0, -h * .345, w * .17, h * .055, 28, Math.PI * .15, Math.PI * .85),
        Math.max(5, h * .018));
    }
  }
  pop.restore();
}
// generic document / letter page with typed lines
function docPage(x, y, w, h, o = {}) {
  pop.save(); pop.translate(x, y); pop.rotate(o.tilt || 0);
  pop.fill(rectPts(-w / 2 + 16, -h / 2 + 16, w, h), o.shadowInk || T.red);
  pop.shape(rrect(-w / 2, -h / 2, w, h, 14), T.paper, 10, { closed: true });
  if (o.titleBar) {
    pop.fill(rrect(-w / 2, -h / 2, w, h * .13, 14), { b: .55 });
    pop.fill(rectPts(-w / 2, -h / 2 + h * .075, w, h * .055), { b: .55 });
    pop.outline(rrect(-w / 2, -h / 2, w, h * .13, 14), 7, { closed: true });
    for (let i = 0; i < 3; i++) {
      pop.fill(disc(w / 2 - 44 - i * 52, -h / 2 + h * .065, 15), i === 0 ? T.red : T.paper);
      pop.outline(disc(w / 2 - 44 - i * 52, -h / 2 + h * .065, 15), 5, { closed: true });
    }
    if (o.title) pop.text(o.title, -w / 2 + 34, -h / 2 + h * .068,
      { size: h * .072, font: 'ArchivoBlack', fill: T.paper, align: 'left' });
  }
  const lines = o.lines ?? 5, top = o.titleBar ? -h * .27 : -h * .34;
  for (let i = 0; i < lines; i++) {
    const p = o.lineP ? clamp(o.lineP * lines - i) : 1;
    if (p <= 0) continue;
    const lw = (w * .78) * (i === lines - 1 ? .55 : .92 - (i % 3) * .09) * E(p);
    pop.fill(rrect(-w * .39, top + i * h * .115, lw, h * .038, h * .019), { b: .38 });
  }
  pop.restore();
}
function stamp(str, x, y, size, p, ink = T.red, tilt = -.09) {
  if (p <= 0) return;
  const s = 1 + (1 - E(p)) * .55;
  pop.save(); pop.translate(x, y); pop.rotate(tilt); pop.scale(s);
  const w = pop.measure(str, { size, font: 'ArchivoBlack' }) + 56, h = size * 1.66;
  pop.outline(rectPts(-w / 2, -h / 2, w, h), 9, { closed: true });
  pop.text(str, 0, size * .04, { size, font: 'ArchivoBlack', fill: ink });
  pop.restore();
}
function hookFrame(t, mode, p, te = t) {
  ground(T.paper, { b: .22 });
  pop.fill(disc(540, 1005, 368), T.yellow);
  pop.fill(disc(540, 1005, 300), T.red);
  pop.fill(disc(540, 1005, 240), T.paper);
  docPage(330, 1032 + bob(te + .5) * 5, 430, 500, { tilt: -.07, lines: 6, shadowInk: T.blue });
  clipChar(600, 1002 + bob(te) * 9, 470, { tilt: -.035 + bob(te + .5) * .018,
    look: [bob(te + .5) * .7, -.2] });
  star(178, 792 + bob(te) * 8, 44, T.red, -.1);
  star(912, 792 + bob(te + 1) * 8, 38, T.blue, .12);
  star(168, 1188 + bob(te + .5) * 8, 34, T.yellow, .05);
  star(922, 1172 + bob(te) * 8, 32, T.red, -.06);
  if (mode === 'hook') {
    headline('CLIPPY WAS', 540, 452, 168, T.blue, T.yellow, p);
    headline('EARLY AI', 540, 618, 186, T.red, T.yellow, p);
  } else {
    const out = E(seg(p, 0, .55));
    pop.save(); pop.translate(0, -out * 860);
    headline('FORGOTTEN TECH,', 540, 438, 112, T.blue, T.yellow, 1);
    headline('TWICE A DAY', 540, 572, 128, T.red, T.yellow, 1);
    slip('FOLLOW SILICON SAGAS', 540, 688, 48, 1, -.03, T.blue);
    pop.restore();
    const hp = seg(p, .35, 1);
    if (hp > 0) {
      headline('CLIPPY WAS', 540, 452, 168, T.blue, T.yellow, hp);
      headline('EARLY AI', 540, 618, 186, T.red, T.yellow, hp);
    }
  }
}
function cardHook(t, lt) {
  hookFrame(t, 'hook', 1);
  slip('THE POP-UP PAPERCLIP', 540, 1240, 38, seg(lt, .35, .8), -.03, T.blue);
}
function cardOffice(t, lt) {
  ground(T.blue, { y: .24 });
  headline('OFFICE 97', 540, 458, 158, T.yellow, T.red, seg(lt, .05, .45));
  slip('MEET CLIPPIT', 540, 592, 46, seg(lt, .5, .95), -.03, T.red);
  docPage(470, 1000, 760, 520, { titleBar: true, title: 'DOCUMENT', lines: 5,
    lineP: seg(lt, .7, 2.6), shadowInk: T.yellow });
  // typing cursor at the end of the growing lines
  const blink = (lt % .8) < .45;
  if (blink && lt > .7) {
    const row = Math.min(4, Math.floor(seg(lt, .7, 2.6) * 5));
    pop.fill(rectPts(470 - 296 + 120 + row * 62, 1000 - 140 + row * 60, 12, 44), T.red);
  }
  const popP = E(seg(lt, .35, .8));
  clipChar(812, 1035 + bob(t) * 7 + (1 - popP) * 130, 400,
    { tilt: .04, look: [-.85, .35 + bob(t + .5) * .25] });
  slip('IT WATCHED YOU TYPE', 470, 1240, 38, seg(lt, 2.5, 2.95), -.03, T.red);
}
function cardMaths(t, lt) {
  ground(T.yellow, { r: .26 });
  headline('PROBABILITY', 540, 458, 138, T.blue, T.red, seg(lt, .05, .45));
  slip('MATHS GUESSING YOUR GOAL', 540, 592, 40, seg(lt, .5, .95), -.03, T.blue);
  const nodes = [[198, 830, 'GOAL?'], [882, 830, 'LETTER?'], [198, 1150, 'TABLE?'], [882, 1150, '?']];
  nodes.forEach(([nx, ny, label], i) => {
    const p = seg(lt, .8 + i * .38, 1.25 + i * .38);
    if (p <= 0) return;
    // branch from the clip head to the node, drawn in as it stamps
    const hx = 540, hy = 815, ex = lerp(hx, nx, E(p)), ey = lerp(hy, ny, E(p));
    for (let k = 0; k < 6; k++) {
      const a = k / 6, b = a + .07;
      if (b > E(p)) break;
      pop.line([[lerp(hx, nx, a), lerp(hy, ny, a)], [lerp(hx, nx, b), lerp(hy, ny, b)]], 9);
    }
    const r = 110 * (0.4 + .6 * E(p));
    pop.fill(disc(nx, ny, r), i % 2 ? { b: .38 } : T.paper);
    pop.outline(disc(nx, ny, r), 9, { closed: true });
    if (p > .55) pop.text(label, nx, ny + 3, { size: label.length > 2 ? 30 : 76,
      font: 'ArchivoBlack', fill: i % 2 ? T.paper : T.red });
  });
  clipChar(540, 1015 + bob(t) * 8, 440, { tilt: bob(t + .5) * .02, look: [bob(t) * .8, -.55] });
  slip('MICROSOFT RESEARCH', 540, 1242, 40, seg(lt, 2.55, 3.0), -.03, T.red);
}
function cardTriggers(t, lt) {
  ground(T.paper, { b: .22 });
  headline('SIMPLE TRIGGERS', 540, 458, 118, T.red, T.yellow, seg(lt, .05, .45));
  slip('THE SHIPPED VERSION', 540, 592, 42, seg(lt, .5, .95), -.03, T.blue);
  const cards = [[208, 'DEAR', T.blue], [540, 'TABLE', T.red], [872, 'CHART', T.blue]];
  cards.forEach(([cx, word, ink], i) => {
    const p = E(seg(lt, .75 + i * .45, 1.2 + i * .45));
    if (p <= 0) return;
    pop.save(); pop.translate(cx, 848 + (1 - p) * -170); pop.rotate((i - 1) * .045);
    pop.fill(rrect(-138 + 13, -102 + 13, 276, 204, 22), ink);
    pop.shape(rrect(-138, -102, 276, 204, 22), T.paper, 9, { closed: true });
    pop.text(word, 0, -18, { size: 62, font: 'Anton', fill: ink });
    pop.fill(rrect(-82, 42, 164, 22, 11), { b: .30 });
    pop.restore();
  });
  const popP = E(seg(lt, 1.55, 2.05));
  clipChar(540, 1132 + bob(t) * 7 + (1 - popP) * 150, 380,
    { tilt: -.03, look: [0, -.6], mouth: 'o' });
  if (popP > .4) {
    star(330, 1036 + bob(t) * 6, 34, T.yellow, -.1);
    star(752, 1036 + bob(t + 1) * 6, 34, T.red, .1);
  }
  slip('A WORD WAS ENOUGH', 540, 1242, 40, seg(lt, 2.35, 2.8), -.03, T.blue);
}
function cardDear(t, lt) {
  ground({ b: .38 }, { y: .24 });
  headline('TYPE DEAR...', 540, 458, 148, T.yellow, T.red, seg(lt, .05, .45));
  slip('AND UP IT POPPED', 540, 592, 44, seg(lt, .5, .95), -.03, T.red);
  docPage(408, 1018, 580, 530, { tilt: -.03, lines: 4, lineP: seg(lt, 1.5, 2.7), shadowInk: T.yellow });
  // DEAR typed onto the letter, letter by letter
  const typed = Math.floor(seg(lt, .65, 1.45) * 4.999);
  if (typed > 0) {
    pop.save(); pop.translate(408, 1018); pop.rotate(-.03);
    pop.text('DEAR'.slice(0, typed), -218, -178, { size: 84, font: 'Anton', fill: T.red, align: 'left' });
    pop.restore();
  }
  const popP = E(seg(lt, 1.35, 1.85));
  clipChar(828, 1088 + bob(t) * 8 + (1 - popP) * 240, 410,
    { tilt: .05, look: [-.7, -.1] });
  const bubP = E(seg(lt, 1.95, 2.4));
  if (bubP > 0) {
    pop.save(); pop.translate(672, 760 + (1 - bubP) * 60); pop.rotate(-.02);
    pop.fill(rrect(-252 + 13, -84 + 13, 504, 168, 34), T.red);
    pop.shape(rrect(-252, -84, 504, 168, 34), T.paper, 9, { closed: true });
    pop.fill([[120, 78], [196, 78], [168, 142]], T.paper);
    pop.line([[120, 78], [168, 142], [196, 78]], 8);
    if (bubP > .5) {
      pop.text('HELP WITH', 0, -34, { size: 52, font: 'ArchivoBlack', fill: T.blue });
      pop.text('YOUR LETTER?', 0, 36, { size: 52, font: 'ArchivoBlack', fill: T.red });
    }
    pop.restore();
  }
}
function cardSwitchOff(t, lt) {
  ground(T.yellow, { r: .26 });
  headline('HARD TO', 540, 438, 140, T.blue, T.red, seg(lt, .05, .4));
  headline('SWITCH OFF', 540, 572, 140, T.red, T.blue, seg(lt, .18, .53));
  const copies = [[175, 832, -.12], [905, 832, .12], [175, 1162, .08], [905, 1162, -.08]];
  copies.forEach(([cx, cy, tilt], i) => {
    const p = E(seg(lt, .8 + i * .42, 1.2 + i * .42));
    if (p <= 0) return;
    clipChar(cx, cy + (1 - p) * -90, 188, { tilt, ink: i % 2 ? T.red : { b: .55 },
      look: [cx < 540 ? .7 : -.7, .1] });
  });
  clipChar(540, 1008 + bob(t) * 8, 450, { tilt: bob(t + .5) * .025, look: [bob(t) * .9, .15],
    mouth: lt > 1.6 ? 'flat' : 'smile' });
  // the OFF switch, knob dodging side to side, never settling
  const swP = seg(lt, .55, 1.0);
  if (swP > 0) {
    pop.save(); pop.translate(540, 1226); pop.rotate(-.02);
    pop.fill(rrect(-215 + 12, -46 + 12, 430, 92, 46), T.blue);
    pop.shape(rrect(-215, -46, 430, 92, 46), T.paper, 9, { closed: true });
    pop.text('OFF', 128, 3, { size: 54, font: 'ArchivoBlack', fill: T.blue });
    const knobX = -128 + bob(t + .25) * 48;
    pop.fill(disc(knobX, 0, 40), T.red);
    pop.outline(disc(knobX, 0, 40), 8, { closed: true });
    pop.line([[knobX - 17, -17], [knobX + 17, 17]], 9);
    pop.line([[knobX + 17, -17], [knobX - 17, 17]], 9);
    pop.restore();
  }
  slip('IT INTERRUPTED OFTEN', 540, 692, 40, seg(lt, 2.3, 2.75), -.03, T.blue);
}
function cardQuestion(t, lt) {
  ground(T.paper, { b: .22 });
  pop.fill(rectPts(-60, 760, 600, 700), T.yellow);
  pop.fill(rectPts(540, 760, 600, 700), { b: .38 });
  headline('HELPFUL', 540, 440, 132, T.red, T.yellow, seg(lt, .02, .26));
  headline('OR', 540, 556, 72, T.blue, T.yellow, seg(lt, .13, .37));
  headline('ANNOYING?', 540, 674, 132, T.blue, T.yellow, seg(lt, .24, .48));
  // helpful: clip beside a finished letter
  docPage(178, 1045, 292, 380, { tilt: -.06, lines: 5, shadowInk: T.blue });
  clipChar(392, 1018 + bob(t) * 7, 400, { tilt: -.04, look: [-.5, 0] });
  star(118, 822 + bob(t) * 6, 36, T.red, -.08);
  // annoying: clip barging over the document
  docPage(688, 1045, 330, 400, { tilt: .05, lines: 5, shadowInk: T.red });
  clipChar(838, 1002 + bob(t + 1) * 7, 420, { tilt: .09, look: [.6, .2], mouth: 'o' });
  star(988, 806 + bob(t + 1) * 6, 34, T.yellow, .08);
  slip('HELPFUL', 270, 1242, 42, seg(lt, .45, .75), -.03, T.blue);
  slip('ANNOYING', 810, 1242, 42, seg(lt, .6, .9), .03, T.red);
}
function cardPayoff(t, lt) {
  ground(T.paper, { b: .22 });
  const emojiP = seg(lt, 3.05, 3.55);
  if (emojiP <= 0) {
    headline('SWITCHED OFF', 540, 458, 128, T.blue, T.yellow, seg(lt, .05, .4));
    slip('BY DEFAULT · 2001', 540, 592, 44, seg(lt, .45, .9), -.03, T.red);
  } else {
    headline('BACK AS', 540, 438, 140, T.blue, T.yellow, seg(lt, 3.1, 3.45));
    headline('AN EMOJI', 540, 572, 140, T.red, T.yellow, seg(lt, 3.25, 3.6));
  }
  pop.fill(disc(540, 1005, 368), T.yellow);
  pop.fill(disc(540, 1005, 300), { b: .38 });
  pop.fill(disc(540, 1005, 240), T.paper);
  const goneP = E(seg(lt, 1.75, 2.45));
  if (emojiP <= 0) {
    clipChar(540, 1000 + bob(t) * 7 + goneP * 215, 460,
      { tilt: -.03 + goneP * .22, look: [0, .55], mouth: goneP > .3 ? 'flat' : 'smile',
        alpha: Math.max(0, 1 - goneP * 1.25) });
    stamp('REMOVED · 2007', 540, 1018, 58, seg(lt, 1.85, 2.2), T.red, -.08);
  } else {
    const p = E(emojiP), r = 252 * (0.35 + .65 * p);
    pop.fill(disc(540, 1005, r), T.yellow);
    pop.outline(disc(540, 1005, r), 11, { closed: true });
    if (p > .35) clipChar(540, 1022 + bob(t) * 7, 400 * p, { tilt: -.03, look: [bob(t + .5) * .5, -.1] });
    star(185, 812 + bob(t) * 7, 40, T.red, -.1);
    star(898, 812 + bob(t + 1) * 7, 36, T.blue, .12);
    slip('THE PAPERCLIP RETURNS', 540, 1242, 38, seg(lt, 3.7, 4.15), -.03, T.blue);
  }
}
function cardEnd(t, lt) {
  const p = seg(lt, 0.95, 1.75);
  const te = lerp(t, 30, E(p));
  hookFrame(t, 'end', p, te);
}
const DRAW = [cardHook, cardOffice, cardMaths, cardTriggers, cardDear, cardSwitchOff, cardQuestion, cardPayoff, cardEnd];
function cardAtTime(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c) i = j; }); return i; }

function drawCue(t) {
  pop.fill(rectPts(60, 300, 960, 34), T.paper);
  pop.outline(rectPts(60, 300, 960, 34), 4, { closed: true });
  pop.text('Sources: Microsoft Research · Office history', 540, 318, { size: 24, font: 'Archivo', weight: '700' });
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
  [0.6, 1.1, 1.6].forEach((x, i) => add(x, 'tick', { g: .45, n: i }));
  add(1.15, 'pop', { g: .7, n: 4 });
  add(4.15, 'pop', { g: .8, n: 4 });                       // clip pops in beside document
  [4.7, 5.15, 5.6, 6.05].forEach((x, i) => add(x, 'tick', { g: .5, n: i }));  // typing
  add(6.55, 'ding', { g: .55 });
  [8.55, 8.93, 9.31, 9.69].forEach((x, i) => add(x, 'pop', { g: .65, n: i + 2 }));  // probability nodes
  add(10.45, 'ding', { g: .55 });
  [12.1, 12.55, 13.0].forEach((x, i) => add(x, 'thud', { g: .7, n: i }));   // trigger cards stamp
  add(12.95, 'pop', { g: .8, n: 5 });                      // clip pops from TABLE card
  [15.05, 15.25, 15.45, 15.65].forEach((x, i) => add(x, 'tick', { g: .55, n: i }));  // D-E-A-R typed
  add(15.75, 'pop', { g: .85, n: 6 });                     // up it popped
  add(16.35, 'chirp', { g: .7 });                          // help bubble
  [18.65, 19.07, 19.49, 19.91].forEach((x, i) => add(x, 'pop', { g: .7, n: i + 2 }));  // stamped copies
  [19.2, 19.7, 20.2].forEach((x, i) => add(x, 'tick', { g: .45, n: i }));  // switch dodging
  add(21.45, 'ding', { g: .75 });
  add(22.05, 'pop', { g: .7, n: 4 });
  add(23.55, 'thud', { g: .8 });                           // off by default
  add(24.95, 'thud', { g: .9 });                           // REMOVED stamp
  add(25.35, 'whoosh', { g: .55 });                        // clip slides away
  add(26.2, 'chime', { g: .8 });                           // emoji returns
  add(26.55, 'pop', { g: .55, n: 6 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
