// The Polaroid — Silicon Sagas Reel 23. Instruction Manual Art: off-white
// paper, isometric line art (engine/iso.js copied from the style demo,
// Rule 2 native engine), white parts, safety yellow = the new part, step
// chips, dotted guides, leader lines. Portrait 1080x1920, 30 s. Signature
// format (2026-12-19 review): hook claim as big Anton text frame 1 at
// Reel 19-22 positions, camera large, either/or question spoken and shown
// at 21.15 s before the payoff, series-promise end card morphing back
// into the hook frame. No Polaroid logo/wordmark/rainbow stripe; generic
// instant camera and white-bordered prints only.
// Story: child's question -> Edwin Land, Santa Fe 1943 -> Model 95, 1948,
// about 60 seconds, peel apart -> darkroom inside the film -> SX-70 1972,
// prints develop in your hand -> digital, film ended 2008 -> question ->
// fans saved the last factory, it came back -> end card -> loop home.
import { PAL, makeView, box, dashed, setLW, cross, tick } from './engine/iso.js';
import { clamp, lerp, seg, E } from './ease.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 3.25, 6.35, 10.25, 13.05, 17.75, 21.15, 22.95, 27.90];
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 3.25, text: 'A three-year-old asked why she had to wait for her photo.' },
  { id: 'v2', t: 3.25, end: 6.35, text: 'Her father was Edwin Land, the founder of Polaroid.' },
  { id: 'v3', t: 6.35, end: 10.25, text: 'In 1948, his Model 95 printed a photo in about a minute.' },
  { id: 'v4', t: 10.25, end: 13.05, text: 'The darkroom was hiding inside the film itself.' },
  { id: 'v5', t: 13.05, end: 17.75, text: 'In 1972, the folding SX-70 spat out prints that developed in your hand.' },
  { id: 'v6', t: 17.75, end: 21.15, text: 'Then digital arrived, and film production ended in 2008.' },
  { id: 'v7', t: 21.15, end: 22.95, text: 'Shake it, or leave it alone?' },
  { id: 'v8', t: 22.95, end: 27.90, text: 'Fans bought the last factory, reinvented the film, and Polaroid came back.' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));

const g = document.getElementById('stage').getContext('2d');
const INK = PAL.ink, GREY = '#6B6862', YEL = '#F2C230', BLUE = PAL.blue, RED = PAL.red;
const SKY = '#BFE3F2', GRASS = '#8FCB7A', SEPIA = '#C8A06B';
const bob = t => Math.sin(Math.PI * t);            // period 2 s, loop-safe

const fibres = [];
{ let s = 2323; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) fibres.push([rnd() * W, rnd() * H, rnd() * 6.28, 4 + rnd() * 9]); }
function paper() {
  g.fillStyle = PAL.paper; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(120,110,90,.13)'; g.lineWidth = 1.4;
  for (const [x, y, a, l] of fibres) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
}

// ---------- type (signature Anton headlines, Reel 19 positions) ----------
function headline(str, y, size, p, shadow = true) {
  if (p <= 0) return;
  g.save(); g.globalAlpha = clamp(p * 1.6);
  g.font = `${size}px Anton`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const x = 540 + (1 - E(p)) * 26;
  if (shadow) { g.fillStyle = YEL; g.fillText(str, x + 9, y + 9); }
  g.fillStyle = INK; g.fillText(str, x, y); g.restore();
}
function slip(str, x, y, size, p, tilt = -0.03) {
  if (p <= 0) return;
  g.save(); g.font = `${size}px ArchivoBlack`;
  const w = g.measureText(str).width + 64, h = size * 1.72;
  const sx = x - (1 - E(p)) * 700;
  g.translate(sx, y); g.rotate(tilt);
  g.fillStyle = YEL; g.fillRect(-w / 2 + 14, -h / 2 + 14, w, h);
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 6;
  g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.fill(); g.stroke();
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(str, 0, size * .04); g.restore();
}
function label(str, x, y, p, align = 'center', col = INK, size = 30) {
  if (p <= 0) return;
  g.save(); g.globalAlpha = clamp(p * 1.6);
  g.font = `400 ${size}px NotoSansMono`; g.textAlign = align; g.textBaseline = 'middle';
  g.fillStyle = col; g.fillText(str, x, y); g.restore();
}
function stepChip(n, p) {
  if (p <= 0) return;
  g.save(); g.globalAlpha = clamp(p * 1.6);
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 4;
  g.beginPath(); g.arc(982, 392, 40, 0, 7); g.fill(); g.stroke();
  g.font = '700 48px Archivo'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = INK; g.fillText(String(n), 982, 396); g.restore();
}
function leader(x0, y0, x1, y1, p) {
  if (p <= 0) return;
  dashed(g, [x0, y0], [x1, y1], { lw: 3.5, dash: [2, 11], p: E(p) });
  g.save(); g.fillStyle = INK;
  g.beginPath(); g.arc(x1, y1, 7, 0, 7); g.fill(); g.restore();
}
function stamp(str, x, y, size, p, col = RED) {
  if (p <= 0) return;
  const s = 1.6 - .6 * E(p);
  g.save(); g.globalAlpha = clamp(p * 1.8); g.translate(x, y); g.rotate(-.14); g.scale(s, s);
  g.font = `${size}px ArchivoBlack`;
  const w = g.measureText(str).width + 44, h = size * 1.62;
  g.strokeStyle = col; g.lineWidth = 7;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 10); g.stroke();
  g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(str, 0, size * .05); g.restore();
}

// ---------- the print: white border, little landscape developing in ----------
function printCard(cx, cy, w, o = {}) {
  const { rot = 0, dev = 1, sepia = false, blank = false } = o;
  const h = w * 1.18, iw = w * .84, ih = w * .84;
  g.save(); g.translate(cx, cy); g.rotate(rot);
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = Math.max(3.5, w * .014);
  g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.fill(); g.stroke();
  const ix = -iw / 2, iy = -h / 2 + w * .08;
  g.save(); g.beginPath(); g.rect(ix, iy, iw, ih); g.clip();
  g.fillStyle = sepia ? '#EFE3CE' : '#EDF6FA'; g.fillRect(ix, iy, iw, ih);
  if (!blank) {
    g.globalAlpha = clamp(dev * 1.15);
    g.fillStyle = sepia ? '#D9BE92' : SKY; g.fillRect(ix, iy, iw, ih * .62);
    g.fillStyle = YEL; g.strokeStyle = INK; g.lineWidth = Math.max(2.5, w * .01);
    g.beginPath(); g.arc(ix + iw * .76, iy + ih * .26, iw * .13, 0, 7); g.fill(); g.stroke();
    g.fillStyle = sepia ? SEPIA : GRASS;
    g.beginPath(); g.moveTo(ix, iy + ih);
    g.quadraticCurveTo(ix + iw * .35, iy + ih * .48, ix + iw * .62, iy + ih * .78);
    g.quadraticCurveTo(ix + iw * .82, iy + ih * .62, ix + iw, iy + ih * .8);
    g.lineTo(ix + iw, iy + ih); g.closePath(); g.fill();
    // little house
    const hx = ix + iw * .22, hy = iy + ih * .66, hw = iw * .26;
    g.fillStyle = '#FFFFFF'; g.strokeStyle = INK;
    g.beginPath(); g.rect(hx, hy, hw, hw * .8); g.fill(); g.stroke();
    g.fillStyle = RED;
    g.beginPath(); g.moveTo(hx - hw * .12, hy); g.lineTo(hx + hw / 2, hy - hw * .55);
    g.lineTo(hx + hw * 1.12, hy); g.closePath(); g.fill(); g.stroke();
    g.restore(); g.save(); g.beginPath(); g.rect(ix, iy, iw, ih); g.clip();
    // developing sheen: pale wash that lifts as dev rises
    g.globalAlpha = (1 - clamp(dev)) * .82;
    g.fillStyle = sepia ? '#F3E8D2' : '#EAF3F6'; g.fillRect(ix, iy, iw, ih);
  }
  g.restore();
  g.strokeStyle = INK; g.lineWidth = Math.max(2.5, w * .01);
  g.beginPath(); g.rect(ix, iy, iw, ih); g.stroke();
  g.restore();
  return { top: cy - h / 2, bottom: cy + h / 2, h };
}

// ---------- generic instant camera (no logo, no stripe) ----------
function camera(cx, cy, w, o = {}) {
  const { print = 0, dev = 1, body = '#FFFFFF', old = false } = o;
  const h = w * .58;
  if (print > 0) {  // print sliding out of the bottom slot, behind body edge
    const pw = w * .52, ph = pw * 1.18;
    printCard(cx, cy + h / 2 - ph / 2 + print * ph * .92, pw, { dev });
  }
  g.save(); g.translate(cx, cy);
  g.strokeStyle = INK; g.lineWidth = Math.max(4, w * .012); g.lineJoin = 'round';
  // top hump / viewfinder housing
  g.fillStyle = old ? '#E4DFD2' : '#ECE8DF';
  g.beginPath(); g.roundRect(-w * .30, -h / 2 - w * .085, w * .42, w * .11, w * .03); g.fill(); g.stroke();
  // body
  g.fillStyle = body;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, w * .045); g.fill(); g.stroke();
  // front panel inset
  g.fillStyle = old ? '#F1EAD9' : '#F7F4EC';
  g.beginPath(); g.roundRect(-w * .44, -h * .38, w * .88, h * .62, w * .03); g.fill(); g.stroke();
  // lens
  const lx = -w * .13, ly = -h * .06;
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.arc(lx, ly, w * .165, 0, 7); g.fill(); g.stroke();
  g.fillStyle = BLUE;
  g.beginPath(); g.arc(lx, ly, w * .105, 0, 7); g.fill(); g.stroke();
  g.fillStyle = INK;
  g.beginPath(); g.arc(lx, ly, w * .052, 0, 7); g.fill();
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.arc(lx - w * .035, ly - w * .04, w * .022, 0, 7); g.fill();
  // viewfinder + flash windows
  g.fillStyle = '#DCEBF2'; g.strokeStyle = INK;
  g.beginPath(); g.roundRect(w * .16, -h * .34, w * .17, h * .20, 8); g.fill(); g.stroke();
  g.fillStyle = '#FFF3C4';
  g.beginPath(); g.roundRect(w * .16, -h * .06, w * .17, h * .20, 8); g.fill(); g.stroke();
  // shutter button
  g.fillStyle = RED;
  g.beginPath(); g.arc(w * .40, -h * .24, w * .038, 0, 7); g.fill(); g.stroke();
  // print slot
  g.fillStyle = INK;
  g.beginPath(); g.roundRect(-w * .30, h * .30, w * .60, h * .085, h * .04); g.fill();
  g.restore();
  return { top: cy - h / 2 - w * .085, bottom: cy + h / 2, h };
}
function hand(cx, cy, s, rot = 0, flip = 1) {
  g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(flip * s, s);
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 5 / s * .9; g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(-34, 60); g.lineTo(-34, -6);
  g.quadraticCurveTo(-34, -34, -14, -34); g.lineTo(-14, -58);
  g.quadraticCurveTo(-14, -72, -2, -72); g.quadraticCurveTo(10, -72, 10, -58);
  g.lineTo(10, -40); g.quadraticCurveTo(24, -52, 32, -40);
  g.quadraticCurveTo(44, -22, 34, 6); g.lineTo(34, 60); g.closePath();
  g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-14, -34); g.lineTo(-14, -6); g.stroke();
  g.restore();
}
function figure(cx, cy, h, o = {}) {  // faceless manual person, child or adult
  const { dress = BLUE, hair = INK } = o;
  g.save(); g.translate(cx, cy); g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
  const hr = h * .13;
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.arc(0, -h / 2 + hr, hr, 0, 7); g.fill(); g.stroke();
  g.fillStyle = hair;  // hair cap
  g.beginPath(); g.arc(0, -h / 2 + hr, hr, Math.PI * 1.02, Math.PI * 1.98);
  g.quadraticCurveTo(0, -h / 2 + hr * .55, -hr, -h / 2 + hr); g.closePath(); g.fill();
  g.fillStyle = dress;  // body
  g.beginPath();
  g.moveTo(-h * .21, h * .28); g.lineTo(-h * .10, -h / 2 + hr * 2.1);
  g.lineTo(h * .10, -h / 2 + hr * 2.1); g.lineTo(h * .21, h * .28); g.closePath();
  g.fill(); g.stroke();
  g.strokeStyle = INK; g.lineWidth = 7; g.lineCap = 'round';  // legs
  g.beginPath(); g.moveTo(-h * .07, h * .28); g.lineTo(-h * .08, h / 2);
  g.moveTo(h * .07, h * .28); g.lineTo(h * .08, h / 2); g.stroke();
  g.lineWidth = 6;  // arms down-out
  g.beginPath(); g.moveTo(-h * .09, -h / 2 + hr * 2.3); g.lineTo(-h * .24, h * .02);
  g.moveTo(h * .09, -h / 2 + hr * 2.3); g.lineTo(h * .24, h * .02); g.stroke();
  g.restore();
}
function clock(cx, cy, r, frac, num) {
  g.save(); g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 5;
  g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.stroke();
  g.fillStyle = YEL;
  g.beginPath(); g.moveTo(cx, cy);
  g.arc(cx, cy, r - 8, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); g.closePath(); g.fill();
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    g.strokeStyle = INK; g.lineWidth = 4;
    g.beginPath(); g.moveTo(cx + Math.cos(a) * (r - 16), cy + Math.sin(a) * (r - 16));
    g.lineTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6)); g.stroke();
  }
  const a = -Math.PI / 2 + frac * Math.PI * 2;
  g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * (r - 24), cy + Math.sin(a) * (r - 24)); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fill();
  g.font = '700 44px Archivo'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(num, cx, cy + r + 42);
  g.restore();
}

// ---------- captions + source strip (safe zone: bottom edge 1414) ----------
function drawCue(t) {
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 3;
  g.beginPath(); g.roundRect(170, 300, 740, 34, 8); g.fill(); g.stroke();
  g.font = '400 25px NotoSansMono'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = INK;
  g.fillText('Sources: Britannica · Polaroid histories', 540, 318);
  const cue = CUES.find(c => t >= c.t - .05 && t < c.end);
  g.fillStyle = YEL; g.beginPath(); g.roundRect(50, 1286, 1008, 142, 14); g.fill();
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 3;
  g.beginPath(); g.roundRect(36, 1272, 1008, 142, 14); g.fill(); g.stroke();
  if (!cue) return;
  const words = cue.text.split(' '), times = WORDS[cue.id] || words.map((_, i) => i * .3);
  const wrap = size => {
    g.font = `650 ${size}px Archivo`;
    const ls = []; let cur = [];
    for (const w of words) {
      if (g.measureText([...cur, w].join(' ')).width > 920 && cur.length) { ls.push(cur); cur = [w]; }
      else cur.push(w);
    }
    if (cur.length) ls.push(cur);
    return ls;
  };
  g.textAlign = 'left';
  let lines = wrap(43);
  if (lines.length > 2 || (lines.length === 2 && lines[1].length === 1)) lines = wrap(38);
  let idx = 0; g.fillStyle = INK;
  lines.forEach((lineWords, li) => {
    let x = 78; const y = lines.length === 1 ? 1346 : 1318 + li * 56;
    for (const w of lineWords) {
      if (t >= cue.t + (times[idx] ?? idx * .3)) g.fillText(w, x, y);
      x += g.measureText(w + ' ').width; idx++;
    }
  });
}

function hookFrame(t, mode, p) {
  // Print eject + develop cycle on absolute t, period 2.5 s (divides 30),
  // so frame 1 is already in motion and the loop lands on frame 0.
  const ph = Math.sin(2 * Math.PI * t / 5 - 1.0);   // period 5 s, loop-smooth
  const print = .72 + .28 * ph;
  const dev = clamp(.55 + .55 * ph);
  const cy = 935 + bob(t) * 3;
  g.save(); g.strokeStyle = '#CFCBC2'; g.lineWidth = 3; g.setLineDash([3, 14]); g.lineCap = 'round';
  g.beginPath(); g.arc(540, 985, 262, 0, 7); g.stroke(); g.restore();
  camera(540, cy, 520, { print, dev });
  const hookText = hp => {
    headline('THE POLAROID', 438, 112, hp);
    headline('BEGAN WITH A', 572, 128, hp);
    headline("CHILD'S QUESTION", 692, 104, hp);
  };
  if (mode === 'hook') hookText(1);
  else {
    const out = E(seg(p, 0, .55));
    g.save(); g.translate(0, -out * 840);
    headline('FORGOTTEN TECH,', 438, 112, 1);
    headline('TWICE A DAY', 572, 128, 1);
    slip('FOLLOW SILICON SAGAS', 540, 712, 50, 1, -.03);
    g.restore();
    const hp = seg(p, .35, 1);
    if (hp > 0) hookText(hp);
  }
}

function stage(t, idx, lt) {
  if (idx === 0) {                                     // hook
    hookFrame(t, 'hook', 1);
    slip('WHY DO I HAVE TO WAIT?', 330, 792, 31, seg(lt, .35, .8), -.05);
  } else if (idx === 1) {                              // Edwin Land, 1943
    stepChip(1, seg(lt, 0, .4));
    headline('EDWIN LAND', 458, 128, seg(lt, .05, .45));
    slip('1943 · SANTA FE HOLIDAY', 540, 612, 40, seg(lt, .5, .95), -.02);
    // sun + ground line, camera left, child right holding a blank print
    g.save(); g.fillStyle = YEL; g.strokeStyle = INK; g.lineWidth = 4;
    g.beginPath(); g.arc(150, 800, 52, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = GREY; g.lineWidth = 3; g.setLineDash([3, 12]); g.lineCap = 'round';
    g.beginPath(); g.moveTo(90, 1218); g.lineTo(990, 1218); g.stroke(); g.restore();
    const p = E(seg(lt, .7, 1.5));
    camera(lerp(300, 350, p), 985 + bob(t) * 3, 400, { print: .55 * p, dev: .25 });
    figure(790, 1025, 365, { dress: RED });
    printCard(700, 1010, 150, { rot: -.08, blank: true });
    label('JENNIFER, AGE 3', 790, 1240, seg(lt, 1.5, 1.9), 'center', INK, 28);
    slip('WHY CAN\'T I SEE IT NOW?', 540, 745, 34, seg(lt, 1.9, 2.35), .03);
  } else if (idx === 2) {                              // 1948 Model 95
    stepChip(2, seg(lt, 0, .4));
    headline('1948', 458, 150, seg(lt, .05, .45));
    slip('MODEL 95 · ABOUT 60 SECONDS', 540, 612, 38, seg(lt, .5, .95), -.02);
    camera(360, 920 + bob(t) * 2, 430, { print: .8 * E(seg(lt, .6, 1.6)), dev: seg(lt, 1.2, 3.2), old: true });
    // peeling print pair, right
    const peel = E(seg(lt, 1.5, 2.7));
    printCard(790, 1015, 250, { rot: -.05, dev: seg(lt, 1.6, 3.4), sepia: true });
    if (peel > 0) {
      g.save(); g.globalAlpha = 1 - peel * .25;
      printCard(790 + peel * 65, 1015 - peel * 115, 250,
        { rot: -.05 - peel * .38, blank: true });
      g.restore();
    }
    label('PEEL APART', 790, 1228, seg(lt, 2.2, 2.6), 'center', INK, 28);
    const frac = clamp(seg(lt, .8, 3.5));
    clock(175, 1095, 78, frac, String(Math.round(frac * 60)));
  } else if (idx === 3) {                              // inside the film
    stepChip(3, seg(lt, 0, .4));
    headline('INSIDE THE FILM', 458, 118, seg(lt, .05, .45));
    // rollers at top squeezing the sheet
    const rp = E(seg(lt, .5, 1.2));
    for (const [rx, dir] of [[430, 1], [650, -1]]) {
      g.save(); g.fillStyle = '#ECE8DF'; g.strokeStyle = INK; g.lineWidth = 5;
      g.beginPath(); g.arc(rx, 705, 70, 0, 7); g.fill(); g.stroke();
      g.fillStyle = INK; g.beginPath(); g.arc(rx, 700, 12, 0, 7); g.fill();
      const a = dir * (t * 2.2);
      g.strokeStyle = GREY; g.lineWidth = 6; g.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        const aa = a + k * 2.094;
        g.beginPath(); g.moveTo(rx + Math.cos(aa) * 22, 700 + Math.sin(aa) * 22);
        g.lineTo(rx + Math.cos(aa) * 48, 700 + Math.sin(aa) * 48); g.stroke();
      }
      g.restore();
    }
    label('ROLLERS', 540, 612, seg(lt, .6, 1.0), 'center', GREY, 28);
    // exploded layers, offset sheets with leaders
    const layers = [
      ['PRINT', '#FFFFFF', 0], ['CHEMICAL POD', YEL, 1], ['NEGATIVE', '#DCEBF2', 2],
    ];
    layers.forEach(([name, col, i]) => {
      const p = E(seg(lt, .7 + i * .45, 1.15 + i * .45));
      if (p <= 0) return;
      const y = 875 + i * 140, x = 540 + (i - 1) * 46;
      g.save(); g.globalAlpha = clamp(p * 1.6); g.translate(0, (1 - p) * 40);
      g.fillStyle = col; g.strokeStyle = INK; g.lineWidth = 4.5; g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(x - 300, y); g.lineTo(x - 205, y - 88); g.lineTo(x + 300, y - 88);
      g.lineTo(x + 210, y); g.closePath(); g.fill(); g.stroke();
      if (i === 1) {  // pod bulge
        g.fillStyle = '#FFFFFF';
        g.beginPath(); g.ellipse(x, y - 44, 135, 30, 0, 0, 7); g.fill(); g.stroke();
      }
      g.restore();
      label(name, i === 1 ? 905 : 175, y - 42, seg(lt, 1.0 + i * .45, 1.4 + i * .45),
        'center', INK, 27);
      leader(i === 1 ? 800 : 280, y - 42, x + (i === 1 ? 215 : -215), y - 44,
        seg(lt, 1.0 + i * .45, 1.4 + i * .45));
    });
    slip('THE DARKROOM, SEALED IN', 540, 1215, 36, seg(lt, 2.0, 2.45), -.02);
  } else if (idx === 4) {                              // 1972 SX-70
    stepChip(4, seg(lt, 0, .4));
    headline('1972 · SX-70', 458, 132, seg(lt, .05, .45));
    slip('FOLDS FLAT · NOTHING TO PEEL', 540, 612, 38, seg(lt, .5, .95), -.02);
    // folding camera: base, bellows, lens board opening up
    const open = E(seg(lt, .6, 1.7));
    g.save(); g.translate(360, 1010); g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
    g.fillStyle = '#ECE8DF';
    g.beginPath(); g.roundRect(-190, 60, 380, 62, 12); g.fill(); g.stroke();   // base
    const topY = lerp(30, -215, open);
    g.fillStyle = '#FFFFFF';  // bellows
    g.beginPath();
    g.moveTo(-150, 62); g.lineTo(-105, topY + 55); g.lineTo(105, topY + 55); g.lineTo(150, 62);
    g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = GREY; g.lineWidth = 3.5;
    for (let k = 1; k <= 3; k++) {
      const yy = lerp(62, topY + 55, k / 4), ww = lerp(150, 105, k / 4);
      g.beginPath(); g.moveTo(-ww, yy); g.lineTo(ww, yy); g.stroke();
    }
    g.strokeStyle = INK; g.lineWidth = 5;
    g.fillStyle = '#FFFFFF';  // lens board
    g.beginPath(); g.roundRect(-130, topY - 58, 260, 118, 14); g.fill(); g.stroke();
    g.fillStyle = BLUE;
    g.beginPath(); g.arc(-38, topY, 44, 0, 7); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(-38, topY, 20, 0, 7); g.fill();
    g.fillStyle = '#FFF3C4';
    g.beginPath(); g.roundRect(42, topY - 34, 62, 68, 8); g.fill(); g.stroke();
    g.fillStyle = RED;
    g.beginPath(); g.arc(150, 92, 17, 0, 7); g.fill(); g.stroke();
    g.fillStyle = INK;
    g.beginPath(); g.roundRect(-110, 78, 220, 20, 10); g.fill();  // eject slot
    g.restore();
    // five prints fanning out, developing in colour
    for (let i = 0; i < 5; i++) {
      const p = E(seg(lt, 1.5 + i * .42, 2.0 + i * .42));
      if (p <= 0) continue;
      const fx = 715 + (i - 2) * 90, fy = 985 - (1 - p) * 90;
      printCard(fx, fy + Math.abs(i - 2) * 24, 205,
        { rot: (i - 2) * .17, dev: seg(lt, 1.9 + i * .42, 3.3 + i * .42) });
    }
    label('FIVE PRINTS, DEVELOPING', 720, 1248, seg(lt, 3.4, 3.8), 'center', INK, 27);
  } else if (idx === 5) {                              // digital, ended 2008
    stepChip(5, seg(lt, 0, .4));
    headline('THEN DIGITAL', 458, 132, seg(lt, .05, .45));
    // phone, bright screen with a photo grid
    const pp = E(seg(lt, .5, 1.2));
    g.save(); g.translate(320, 962 + (1 - pp) * 70); g.globalAlpha = clamp(pp * 1.6);
    g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 5;
    g.beginPath(); g.roundRect(-125, -245, 250, 490, 34); g.fill(); g.stroke();
    g.fillStyle = SKY;
    g.beginPath(); g.roundRect(-103, -205, 206, 380, 16); g.fill(); g.stroke();
    g.fillStyle = YEL; g.beginPath(); g.arc(52, -140, 30, 0, 7); g.fill(); g.stroke();
    g.fillStyle = GRASS;
    g.beginPath(); g.moveTo(-103, 175); g.quadraticCurveTo(-20, 40, 60, 110);
    g.quadraticCurveTo(88, 80, 103, 105); g.lineTo(103, 175); g.closePath(); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(0, 218, 13, 0, 7); g.fill();
    g.restore();
    label('EVERY PHONE', 320, 1248, seg(lt, 1.2, 1.6), 'center', GREY, 27);
    // film pack, stamped ended
    const fp = E(seg(lt, 1.0, 1.7));
    g.save(); g.translate(745, 985); g.globalAlpha = clamp(fp * 1.6);
    g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
    g.beginPath(); g.roundRect(-165, -205, 330, 410, 18); g.fill(); g.stroke();
    g.fillStyle = YEL;
    g.beginPath(); g.roundRect(-165, -205, 330, 74, 18); g.fill(); g.stroke();
    g.fillStyle = INK; g.font = '700 40px Archivo'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('INSTANT FILM', 0, -166);
    printCard(0, 42, 205, { dev: .35 });
    g.restore();
    stamp('ENDED 2008', 745, 985, 54, seg(lt, 2.3, 2.65));
  } else if (idx === 6) {                              // either/or question
    headline('SHAKE IT,', 448, 128, seg(lt, .02, .3));
    headline('OR LEAVE IT', 568, 116, seg(lt, .15, .43));
    headline('ALONE?', 692, 128, seg(lt, .28, .56));
    // left: print shaking in a hand, motion arcs
    const sh = Math.sin(t * 14) * .13;
    g.save(); g.strokeStyle = BLUE; g.lineWidth = 8; g.lineCap = 'round';
    for (const [ax, a0] of [[150, 2.6], [455, -.5]]) {
      g.beginPath(); g.arc(ax, 985, 62, a0, a0 + 1.15); g.stroke();
    }
    g.restore();
    printCard(300, 975, 290, { rot: sh, dev: .55 });
    hand(478, 1095, 1.05, .35, -1);
    label('SHAKE IT', 300, 1242, seg(lt, .5, .9), 'center', INK, 28);
    // right: print resting still on a table line
    g.save(); g.strokeStyle = GREY; g.lineWidth = 4; g.setLineDash([3, 12]); g.lineCap = 'round';
    g.beginPath(); g.moveTo(590, 1152); g.lineTo(985, 1152); g.stroke(); g.restore();
    printCard(785, 985, 290, { rot: .02, dev: .85 });
    label('LEAVE IT ALONE', 785, 1242, seg(lt, .65, 1.05), 'center', GREY, 28);
  } else if (idx === 7) {                              // payoff: it came back
    stepChip(6, seg(lt, 0, .4));
    headline('IT CAME BACK', 458, 132, seg(lt, .05, .45));
    slip('FANS SAVED THE LAST FACTORY', 540, 612, 38, seg(lt, .5, .95), -.02);
    // factory, left
    const fp = E(seg(lt, .7, 1.4));
    g.save(); g.translate(300, 1035); g.globalAlpha = clamp(fp * 1.6);
    g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
    g.fillStyle = '#FFFFFF';
    g.beginPath(); g.rect(-170, -60, 340, 190); g.fill(); g.stroke();
    g.fillStyle = '#ECE8DF';  // sawtooth roof
    g.beginPath(); g.moveTo(-170, -60); g.lineTo(-85, -140); g.lineTo(-85, -60);
    g.lineTo(0, -140); g.lineTo(0, -60); g.lineTo(85, -140); g.lineTo(85, -60);
    g.lineTo(170, -60); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#DCEBF2';  // windows
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
      g.beginPath(); g.rect(-140 + c * 78, -28 + r * 78, 52, 52); g.fill(); g.stroke();
    }
    g.fillStyle = YEL;  // saved heart sign
    g.beginPath(); g.arc(0, -185, 40, 0, 7); g.fill(); g.stroke();
    g.fillStyle = RED;
    g.beginPath();
    g.moveTo(0, -158); g.bezierCurveTo(-34, -188, -16, -212, 0, -196);
    g.bezierCurveTo(16, -212, 34, -188, 0, -158); g.fill();
    g.restore();
    label('THE LAST FACTORY', 300, 1228, seg(lt, 1.4, 1.8), 'center', INK, 27);
    // fridge door with fresh prints, right
    const rp = E(seg(lt, 1.6, 2.3));
    g.save(); g.translate(770, 985); g.globalAlpha = clamp(rp * 1.6);
    g.fillStyle = '#F7F4EC'; g.strokeStyle = INK; g.lineWidth = 5;
    g.beginPath(); g.roundRect(-185, -270, 370, 540, 26); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-185, -150); g.lineTo(185, -150); g.stroke();
    g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.moveTo(140, -215); g.lineTo(140, -175); g.stroke();
    g.beginPath(); g.moveTo(140, -110); g.lineTo(140, -30); g.stroke();
    g.restore();
    const spots = [[-88, -62, -.07], [88, -58, .06], [-88, 128, .05], [88, 132, -.06]];
    spots.forEach(([dx, dy, rot], i) => {
      const p = E(seg(lt, 2.2 + i * .4, 2.65 + i * .4));
      if (p <= 0) return;
      printCard(770 + dx, 985 + dy - (1 - p) * 46, 158, { rot, dev: seg(lt, 2.5 + i * .4, 3.6 + i * .4) });
      g.save(); g.fillStyle = [RED, BLUE, YEL, GRASS][i]; g.strokeStyle = INK; g.lineWidth = 3;
      g.beginPath(); g.arc(770 + dx, 985 + dy - 82 - (1 - p) * 46, 13, 0, 7); g.fill(); g.stroke();
      g.restore();
    });
    label('NEW FILM, TODAY', 770, 1245, seg(lt, 3.8, 4.2), 'center', INK, 27);
  } else if (idx === 8) {                              // end card -> loop
    hookFrame(t, 'end', seg(lt, 1.0, 1.75));
  }
}

function cardAtTime(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c) i = j; }); return i; }

export function renderFilm(t, opt = {}) {
  const idx = cardAtTime(t), lt = t - CARDS[idx];
  paper();
  stage(t, idx, lt);
  if (!opt.nosub) drawCue(t);
}
export function buildEvents() {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  CARDS.slice(1, 8).forEach(c => add(c, 'thud', { g: .85 }));
  add(27.90, 'thud', { g: .7 });
  add(0.55, 'shutter', { g: .9 }); add(0.85, 'eject', { g: .8 });   // hook shot
  add(0.5, 'pop', { g: .75, n: 2 });                                // slip
  add(4.15, 'shutter', { g: .85 }); add(4.45, 'eject', { g: .7 });  // 1943 photo
  add(5.3, 'pop', { g: .7, n: 4 });                                 // question slip
  add(7.1, 'shutter', { g: .9 }); add(7.45, 'eject', { g: .8 });   // Model 95
  for (let k = 0; k < 6; k++) add(7.6 + k * .45, 'tick', { g: .5, n: k });  // 60 s clock
  add(8.6, 'peel', { g: .85 });                                     // peel apart
  add(11.0, 'whoosh', { g: .6 });                                   // rollers
  [11.5, 11.95, 12.4].forEach((x, i) => add(x, 'pop', { g: .65, n: i + 2 })); // layers
  add(13.9, 'whoosh', { g: .65 });                                  // SX-70 opens
  for (let i = 0; i < 5; i++) add(14.75 + i * .42, 'eject', { g: .65 });    // five prints
  add(18.4, 'pop', { g: .7, n: 5 });                                // phone
  add(20.15, 'stamp', { g: .95 });                                  // ENDED 2008
  add(21.55, 'ding', { g: .7 });                                    // question
  add(21.7, 'shake', { g: .6 });
  add(24.1, 'pop', { g: .7, n: 3 });                                // factory saved
  for (let i = 0; i < 4; i++) add(25.35 + i * .4, 'pop', { g: .6, n: i + 4 }); // fridge prints
  add(27.3, 'ding', { g: .7 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
