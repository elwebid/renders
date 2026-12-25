// The DVD — Silicon Sagas Reel 29. Instruction Manual Art: off-white
// paper, isometric line-art engine (engine/iso.js copied via Reel 26,
// Rule 2 native engine), white parts, safety yellow = the new part,
// step chips, dotted guides, leader lines, parts labels. Portrait
// 1080x1920, 30 s. Signature format: hook claim as big Anton text
// frame 1 at Reel 19-28 positions, object large, either/or question
// spoken and shown at 21.15 s before the payoff, series-promise end
// card morphing back into the hook frame. Generic discs/cases/TVs
// only; MMCD/SD/DVD/Philips/Sony/Toshiba as plain typography, no logos.
// Story: built to stop a war -> two rival discs 1995 -> computer
// makers demanded one format -> compromise disc, whole film + extras
// -> first, the menu -> wide or cropped -> question -> the war never
// reached your shelf, the menu made you wait -> end card -> loop.
import { PAL, dashed } from './engine/iso.js';
import { clamp, lerp, seg, E } from './ease.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 2.20, 6.35, 10.50, 13.75, 17.65, 21.15, 24.65, 27.90];
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 2.20, text: 'The DVD was built to stop a war.' },
  { id: 'v2', t: 2.20, end: 6.35, text: 'Two rival discs wanted your living room in 1995, and neither side would back down.' },
  { id: 'v3', t: 6.35, end: 10.50, text: 'Computer makers demanded one format, so the rivals built a single compromise disc.' },
  { id: 'v4', t: 10.50, end: 13.75, text: 'It held a whole film, with room for menus, extras and commentaries.' },
  { id: 'v5', t: 13.75, end: 17.65, text: 'Watching now started with arrows, chapters and deleted scenes before the opening shot.' },
  { id: 'v6', t: 17.65, end: 21.15, text: 'Shops sold the same film wide or cropped to fit square televisions.' },
  { id: 'v7', t: 21.15, end: 24.65, text: 'Widescreen or full screen?' },
  { id: 'v8', t: 24.65, end: 27.90, text: 'The war never reached your shelf. The menu made you wait.' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));
const g = document.getElementById('stage').getContext('2d');
const INK = PAL.ink, GREY = '#6B6862', YEL = '#F2C230', BLUE = PAL.blue, RED = PAL.red;
const SKY = '#BFE3F2', GRASS = '#8FCB7A';
const bob = t => Math.sin(Math.PI * t);
const fibres = [];
{ let s = 2929; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) fibres.push([rnd() * W, rnd() * H, rnd() * 6.28, 4 + rnd() * 9]); }
function paper() {
  g.fillStyle = PAL.paper; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(120,110,90,.13)'; g.lineWidth = 1.4;
  for (const [x, y, a, l] of fibres) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
}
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
function tickMark(cx, cy, r, p, col = BLUE) {
  if (p <= 0) return;
  g.save(); g.strokeStyle = col; g.lineWidth = r * .22; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(cx - r * .8, cy + r * .05);
  g.lineTo(cx - r * .25, cy + r * .62);
  g.lineTo(cx + r * .85, cy - r * .62);
  g.stroke(); g.restore();
}
function crossMark(cx, cy, r, p, col = RED) {
  if (p <= 0) return;
  g.save(); g.strokeStyle = col; g.lineWidth = r * .24; g.lineCap = 'round';
  g.beginPath();
  g.moveTo(cx - r * .62, cy - r * .62); g.lineTo(cx + r * .62, cy + r * .62);
  g.moveTo(cx + r * .62, cy - r * .62); g.lineTo(cx - r * .62, cy + r * .62);
  g.stroke(); g.restore();
}
function drawCue(t) {
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 3;
  g.beginPath(); g.roundRect(170, 300, 740, 34, 8); g.fill(); g.stroke();
  g.font = '400 25px NotoSansMono'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = INK;
  g.fillText('Sources: Sony · Philips · Toshiba', 540, 318);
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
  let size = 43, lines = wrap(size);
  for (const s of [38, 34, 32]) {
    if (lines.length <= 2 && !(lines.length === 2 && lines[1].length === 1)) break;
    size = s; lines = wrap(s);
  }
  let idx = 0; g.fillStyle = INK;
  lines.forEach((lineWords, li) => {
    let x = 78; const y = lines.length === 1 ? 1346 : 1318 + li * 56;
    for (const w of lineWords) {
      if (t >= cue.t + (times[idx] ?? idx * .3)) g.fillText(w, x, y);
      x += g.measureText(w + ' ').width; idx++;
    }
  });
}
function disc(cx, cy, r, o = {}) {
  const { name = 'DVD', col = YEL, rot = 0, alpha = 1, sub = '', sheen = true } = o;
  g.save(); g.translate(cx, cy); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineWidth = Math.max(4, r * .022); g.lineJoin = 'round';
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.stroke();
  if (sheen) {
    const cols = ['#BFE3F2', '#E58BB1', YEL, '#8FCB7A', '#BFE3F2', '#E58BB1'];
    g.save(); g.beginPath(); g.arc(0, 0, r * .97, 0, 7); g.clip();
    for (let i = 0; i < 6; i++) {
      const a = rot + i * 1.047;
      g.fillStyle = cols[i] + '55';
      g.beginPath(); g.moveTo(0, 0);
      g.arc(0, 0, r, a, a + .55); g.closePath(); g.fill();
    }
    g.restore();
  }
  g.strokeStyle = 'rgba(60,58,52,.35)'; g.lineWidth = 2.5;
  for (const f of [.86, .72, .58]) { g.beginPath(); g.arc(0, 0, r * f, 0, 7); g.stroke(); }
  // label band
  g.save(); g.rotate(Math.sin(rot) * .16);
  g.fillStyle = col; g.strokeStyle = INK; g.lineWidth = Math.max(3.5, r * .018);
  g.beginPath(); g.roundRect(-r * .62, -r * .52, r * 1.24, r * .34, 10); g.fill(); g.stroke();
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${Math.round(r * (name.length > 3 ? .185 : .24))}px ArchivoBlack`;
  g.fillText(name, 0, -r * .345);
  g.restore();
  if (sub) {
    g.fillStyle = GREY; g.font = `400 ${Math.round(r * .115)}px NotoSansMono`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(sub, 0, r * .52);
  }
  g.fillStyle = PAL.paper; g.strokeStyle = INK; g.lineWidth = Math.max(4, r * .02);
  g.beginPath(); g.arc(0, 0, r * .17, 0, 7); g.fill(); g.stroke();
  g.beginPath(); g.arc(0, 0, r * .085, 0, 7); g.stroke();
  g.restore();
}
function dvdCase(cx, cy, w, o = {}) {
  const { name = 'FILM', col = YEL, alpha = 1, rot = 0 } = o;
  const h = w * 1.42;
  g.save(); g.translate(cx, cy); g.rotate(rot); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineWidth = Math.max(4, w * .02); g.lineJoin = 'round';
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 12); g.fill(); g.stroke();
  g.fillStyle = col;
  g.beginPath(); g.roundRect(-w / 2 + 14, -h / 2 + 14, w - 28, h * .52, 8); g.fill(); g.stroke();
  g.fillStyle = SKY;
  g.beginPath(); g.arc(w * .18, -h * .30, w * .13, 0, 7); g.fill();
  g.fillStyle = GRASS;
  g.beginPath(); g.moveTo(-w / 2 + 14, -h / 2 + 14 + h * .52);
  g.quadraticCurveTo(0, -h * .12, w / 2 - 14, -h * .02);
  g.lineTo(w / 2 - 14, -h / 2 + 14 + h * .52); g.closePath(); g.fill();
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${Math.round(w * .17)}px ArchivoBlack`;
  g.fillText(name, 0, h * .20);
  g.fillStyle = GREY; g.font = `400 ${Math.round(w * .085)}px NotoSansMono`;
  g.fillText('DVD VIDEO', 0, h * .36);
  g.restore();
  return { top: cy - h / 2, bottom: cy + h / 2, h };
}
function scenePic(x, y, w, h, crop) {
  // generic film frame: sky, sun, hills, house. crop=0 wide, 1 cropped sides
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const zoom = crop ? 1.55 : 1;
  const cx = x + w / 2, cy = y + h / 2;
  g.translate(cx, cy); g.scale(zoom, zoom); g.translate(-cx, -cy);
  g.fillStyle = SKY; g.fillRect(x - w, y - h, w * 3, h * 3);
  g.fillStyle = YEL; g.beginPath(); g.arc(x + w * .80, y + h * .26, w * .09, 0, 7); g.fill();
  g.fillStyle = GRASS;
  g.beginPath(); g.moveTo(x - w * .2, y + h);
  g.quadraticCurveTo(x + w * .3, y + h * .45, x + w * .62, y + h * .72);
  g.quadraticCurveTo(x + w * .85, y + h * .55, x + w * 1.2, y + h * .8);
  g.lineTo(x + w * 1.2, y + h); g.closePath(); g.fill();
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 4;
  g.beginPath(); g.rect(x + w * .10, y + h * .52, w * .20, h * .34); g.fill(); g.stroke();
  g.fillStyle = RED;
  g.beginPath(); g.moveTo(x + w * .07, y + h * .52); g.lineTo(x + w * .20, y + h * .34);
  g.lineTo(x + w * .33, y + h * .52); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK;
  g.beginPath(); g.rect(x + w * .74, y + h * .58, w * .16, h * .28); g.fill(); g.stroke();
  g.fillStyle = BLUE;
  g.beginPath(); g.moveTo(x + w * .71, y + h * .58); g.lineTo(x + w * .82, y + h * .42);
  g.lineTo(x + w * .93, y + h * .58); g.closePath(); g.fill(); g.stroke();
  g.restore();
}
function tvFrame(cx, cy, w, mode, alpha = 1) {
  // mode: 'wide' letterbox, 'full' cropped square-ish, 'menu'
  const h = mode === 'full' ? w * .86 : w * .68;
  g.save(); g.globalAlpha = alpha; g.translate(cx, cy);
  g.strokeStyle = INK; g.lineWidth = Math.max(4, w * .014); g.lineJoin = 'round';
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 16); g.fill(); g.stroke();
  const sw = w * .88, sh = h * .80, sx = -sw / 2, sy = -sh / 2 - h * .03;
  if (mode === 'menu') {
    g.fillStyle = '#EDF6FA'; g.strokeStyle = INK;
    g.beginPath(); g.roundRect(sx, sy, sw, sh, 10); g.fill(); g.stroke();
  } else if (mode === 'wide') {
    g.fillStyle = INK;
    g.beginPath(); g.roundRect(sx, sy, sw, sh, 10); g.fill();
    scenePic(sx, sy + sh * .20, sw, sh * .60, 0);
    g.strokeStyle = INK; g.beginPath(); g.roundRect(sx, sy, sw, sh, 10); g.stroke();
  } else {
    scenePic(sx, sy, sw, sh, 1);
    g.strokeStyle = INK; g.beginPath(); g.roundRect(sx, sy, sw, sh, 10); g.stroke();
  }
  g.fillStyle = RED; g.beginPath(); g.arc(-w * .38, h * .42, 9, 0, 7); g.fill();
  g.fillStyle = '#ECE8DF'; g.strokeStyle = INK; g.lineWidth = 3;
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(w * .28 + i * 44, h * .42, 11, 0, 7); g.fill(); g.stroke(); }
  g.restore();
  return { top: cy - h / 2, bottom: cy + h / 2, h, sx: cx - w * .44, sy: cy - h * .43, sw: w * .88, sh: h * .80 };
}
function cursorArrow(x, y, s, p) {
  if (p <= 0) return;
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = clamp(p * 1.6);
  g.fillStyle = YEL; g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(0, -42); g.lineTo(34, 22); g.lineTo(10, 22); g.lineTo(20, 48);
  g.lineTo(2, 56); g.lineTo(-8, 28); g.lineTo(-30, 44); g.closePath();
  g.fill(); g.stroke(); g.restore();
}
function hookFrame(t, mode, p) {
  const rot = 2 * Math.PI * t / 5;
  const cy = 1015 + bob(t) * 3;
  g.save(); g.strokeStyle = '#CFCBC2'; g.lineWidth = 3; g.setLineDash([3, 14]); g.lineCap = 'round';
  g.beginPath(); g.arc(540, 1035, 335, 0, 7); g.stroke(); g.restore();
  disc(238, cy + 60, 182, { name: 'MMCD', col: SKY, rot: -rot, sub: 'RIVAL ONE' });
  disc(842, cy + 60, 182, { name: 'SD', col: '#E58BB1', rot, sub: 'RIVAL TWO' });
  disc(540, cy - 30, 242, { name: 'DVD', col: YEL, rot, sub: 'ONE DISC' });
  const hookText = hp => {
    headline('THE DVD WAS', 438, 128, hp);
    headline('BUILT TO', 572, 128, hp);
    headline('STOP A WAR', 692, 128, hp);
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
  if (idx === 0) {
    hookFrame(t, 'hook', 1);
  } else if (idx === 1) {
    stepChip(1, seg(lt, 0, .4));
    headline('TWO RIVAL', 448, 128, seg(lt, .05, .4));
    headline('DISCS', 572, 128, seg(lt, .2, .55));
    slip('1995 · NEITHER SIDE BACKED DOWN', 540, 700, 36, seg(lt, .55, 1.0), -.02);
    const p = E(seg(lt, .8, 1.6));
    disc(lerp(180, 300, p), 985 + bob(t) * 4, 225, { name: 'MMCD', col: SKY, rot: -t * 1.1, sub: 'PHILIPS + SONY' });
    disc(lerp(900, 780, p), 985 - bob(t) * 4, 225, { name: 'SD', col: '#E58BB1', rot: t * 1.1, sub: 'TOSHIBA + ALLIES' });
    const vp = E(seg(lt, 1.7, 2.05));
    if (vp > 0) {
      g.save(); g.globalAlpha = clamp(vp * 1.6);
      g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 5;
      g.beginPath(); g.arc(540, 985, 54, 0, 7); g.fill(); g.stroke();
      g.fillStyle = RED; g.font = '54px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('VS', 540, 990); g.restore();
    }
    label('BOTH WANTED YOUR LIVING ROOM', 540, 1252, seg(lt, 2.4, 2.85), 'center', INK, 27);
  } else if (idx === 2) {
    stepChip(2, seg(lt, 0, .4));
    headline('ONE FORMAT', 448, 128, seg(lt, .05, .4));
    headline('ONLY', 572, 128, seg(lt, .2, .55));
    slip('COMPUTER MAKERS DEMANDED IT', 540, 700, 38, seg(lt, .55, 1.0), -.02);
    const merge = E(seg(lt, 1.0, 2.4));
    disc(lerp(300, 540, merge), 1000, lerp(215, 150, merge), { name: 'MMCD', col: SKY, rot: -t, alpha: 1 - merge * .85 });
    disc(lerp(780, 540, merge), 1000, lerp(215, 150, merge), { name: 'SD', col: '#E58BB1', rot: t, alpha: 1 - merge * .85 });
    const dp = E(seg(lt, 2.2, 3.0));
    if (dp > 0) disc(540, 975 + bob(t) * 3, lerp(120, 238, dp), { name: 'DVD', col: YEL, rot: t * 1.2, sub: 'THE COMPROMISE', alpha: clamp(dp * 1.6) });
    stamp('ONE DISC', 818, 795, 44, seg(lt, 3.1, 3.45), BLUE);
    label('RIVALS, FORCED TO SHARE', 540, 1248, seg(lt, 3.3, 3.7), 'center', INK, 27);
  } else if (idx === 3) {
    stepChip(3, seg(lt, 0, .4));
    headline('A WHOLE FILM', 448, 122, seg(lt, .05, .4));
    headline('ON ONE DISC', 572, 122, seg(lt, .2, .55));
    slip('4.7 GB ON A SINGLE LAYER', 540, 700, 38, seg(lt, .55, 1.0), -.02);
    const p = E(seg(lt, .8, 1.5));
    disc(540, lerp(1060, 965, p) + bob(t) * 3, 235, { name: 'DVD', col: YEL, rot: t * 1.2 });
    const chips = [['MENUS', 205, 845, SKY], ['EXTRAS', 875, 845, '#E58BB1'], ['COMMENTARY', 540, 1218, GRASS]];
    chips.forEach(([txt, x, y, col], i) => {
      const cp = seg(lt, 1.6 + i * .45, 2.05 + i * .45);
      if (cp <= 0) return;
      leader(x, y + (y > 1100 ? -34 : 34), 540 + (x - 540) * .45, 965 + (y - 965) * .45, cp);
      g.save(); g.globalAlpha = clamp(cp * 1.6);
      g.font = '36px ArchivoBlack';
      const w = g.measureText(txt).width + 52;
      g.fillStyle = col; g.strokeStyle = INK; g.lineWidth = 5;
      g.beginPath(); g.roundRect(x - w / 2, y - 34, w, 68, 34); g.fill(); g.stroke();
      g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(txt, x, y + 2); g.restore();
    });
  } else if (idx === 4) {
    stepChip(4, seg(lt, 0, .4));
    headline('FIRST, THE', 448, 128, seg(lt, .05, .4));
    headline('MENU', 572, 128, seg(lt, .2, .55));
    slip('ARROWS BEFORE THE OPENING SHOT', 540, 700, 36, seg(lt, .55, 1.0), -.02);
    const tv = tvFrame(540, 995, 740, 'menu', clamp(seg(lt, .8, 1.4) * 1.6));
    const items = ['PLAY FILM', 'CHAPTERS', 'DELETED SCENES', 'EXTRAS'];
    const hi = Math.min(3, Math.floor(Math.max(0, lt - 1.4) / .62));
    items.forEach((txt, i) => {
      const ip = seg(lt, 1.1 + i * .28, 1.5 + i * .28);
      if (ip <= 0) return;
      const y = 852 + i * 84;
      g.save(); g.globalAlpha = clamp(ip * 1.6);
      if (i === hi && lt > 1.4) {
        g.fillStyle = YEL; g.strokeStyle = INK; g.lineWidth = 4;
        g.beginPath(); g.roundRect(300, y - 36, 480, 72, 36); g.fill(); g.stroke();
      }
      g.fillStyle = INK; g.font = '42px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(txt, 540, y + 2); g.restore();
    });
    const cy = 852 + hi * 84;
    cursorArrow(845, cy + 18 + Math.sin(t * 6) * 5, .9, seg(lt, 1.5, 1.9));
  } else if (idx === 5) {
    stepChip(5, seg(lt, 0, .4));
    headline('WIDE OR', 448, 128, seg(lt, .05, .4));
    headline('CROPPED', 572, 128, seg(lt, .2, .55));
    slip('SAME FILM · SQUARE TELEVISIONS', 540, 700, 36, seg(lt, .55, 1.0), -.02);
    const p = E(seg(lt, .8, 1.5));
    tvFrame(lerp(200, 295, p), 960, 450, 'wide', clamp(p * 1.6));
    tvFrame(lerp(880, 785, p), 960, 450, 'full', clamp(p * 1.6));
    label('WIDESCREEN', 295, 1175, seg(lt, 1.7, 2.1), 'center', BLUE, 28);
    label('FULL SCREEN', 785, 1175, seg(lt, 1.9, 2.3), 'center', RED, 28);
    tickMark(295, 1235, 34, seg(lt, 2.4, 2.75));
    crossMark(785, 1235, 30, seg(lt, 2.6, 2.95));
  } else if (idx === 6) {
    headline('WIDESCREEN', 448, 132, seg(lt, .02, .3));
    headline('OR FULL', 572, 118, seg(lt, .15, .43));
    headline('SCREEN?', 692, 132, seg(lt, .28, .56));
    tvFrame(295, 985, 440, 'wide');
    tvFrame(785, 985, 440, 'full');
    label('WHOLE PICTURE', 295, 1195, seg(lt, .5, .9), 'center', BLUE, 27);
    label('FILLS THE TV', 785, 1195, seg(lt, .65, 1.05), 'center', RED, 27);
    const vp = E(seg(lt, .45, .8));
    if (vp > 0) {
      g.save(); g.globalAlpha = clamp(vp * 1.6);
      g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 5;
      g.beginPath(); g.arc(540, 985, 52, 0, 7); g.fill(); g.stroke();
      g.fillStyle = RED; g.font = '52px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('VS', 540, 990); g.restore();
    }
  } else if (idx === 7) {
    stepChip(6, seg(lt, 0, .4));
    headline('THE MENU', 448, 128, seg(lt, .05, .4));
    headline('MADE YOU WAIT', 572, 118, seg(lt, .2, .55));
    slip('THE WAR NEVER REACHED YOUR SHELF', 540, 700, 34, seg(lt, .55, 1.0), -.02);
    // shelf of cases
    g.save(); g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(90, 1195); g.lineTo(990, 1195); g.stroke(); g.restore();
    const cols = [SKY, '#E58BB1', GRASS, YEL, SKY];
    for (let i = 0; i < 5; i++) {
      const p = E(seg(lt, .8 + i * .22, 1.2 + i * .22));
      if (p <= 0) continue;
      dvdCase(190 + i * 176, 1195 - 121 + (1 - p) * -40, 168, { name: 'FILM', col: cols[i], alpha: clamp(p * 1.6), rot: i === 4 ? .06 : 0 });
    }
    const dp = E(seg(lt, 2.0, 2.8));
    if (dp > 0) disc(lerp(540, 860, dp), lerp(800, 880, dp), 105, { name: 'DVD', col: YEL, rot: t * 1.4, alpha: clamp(dp * 1.6) });
    cursorArrow(300 + Math.sin(t * 3.2) * 26, 830 + Math.cos(t * 3.2) * 14, .95, seg(lt, 1.6, 2.0));
    label('PLAY', 285, 765, seg(lt, 1.6, 2.0), 'center', INK, 30);
    stamp('STILL WAITING', 615, 800, 40, seg(lt, 2.7, 3.05), RED);
  } else if (idx === 8) {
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
  add(0.45, 'eject', { g: .8 }); add(0.9, 'pop', { g: .7, n: 3 });
  add(3.0, 'pop', { g: .7, n: 2 }); add(3.9, 'chirp', { g: .65 });
  add(5.6, 'stamp', { g: .8 });
  for (let k = 0; k < 4; k++) add(7.4 + k * .3, 'tick', { g: .5, n: k });
  add(9.5, 'ding', { g: .65 }); add(9.9, 'stamp', { g: .85 });
  add(11.3, 'eject', { g: .8 });
  for (let k = 0; k < 3; k++) add(12.1 + k * .45, 'pop', { g: .65, n: k + 3 });
  add(14.6, 'whoosh', { g: .6 });
  for (let k = 0; k < 4; k++) add(15.15 + k * .62, 'tick', { g: .55, n: k });
  add(17.0, 'ding', { g: .65 });
  add(18.5, 'pop', { g: .7, n: 4 }); add(19.9, 'tick', { g: .5, n: 2 }); add(20.6, 'tick', { g: .5, n: 3 });
  add(21.55, 'ding', { g: .7 }); add(21.7, 'whoosh', { g: .55 });
  for (let i = 0; i < 5; i++) add(25.45 + i * .22, 'pop', { g: .6, n: i + 2 });
  add(27.35, 'stamp', { g: .9 }); add(27.6, 'ding', { g: .6 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
