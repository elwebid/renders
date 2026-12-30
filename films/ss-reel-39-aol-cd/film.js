// The AOL free-trial CD - Silicon Sagas Reel 39. Instruction Manual Art:
// off-white paper, isometric line-art engine (engine/iso.js via Reel 35,
// Rule 2 native engine), white parts, safety yellow = the new part, step
// chips, dotted guides, parts labels. Portrait 1080x1920, 30 s. Signature
// format: hook claim as big Anton text frame 1, object large, either/or
// question spoken and shown at 21.15 s before the payoff, series-promise
// end card morphing back into the hook frame. Generic stylised disc /
// mailbox / magazine / cereal-box / airline-seat artwork only, names in
// plain typography, no AOL logo artwork or wordmark, never a real photo.
// Story: half the world's CDs were junk mail -> 1993 Jan Brandt mailed
// free disks, about 1 in 10 responded -> discs everywhere -> free hours
// climbed past a thousand -> over $300M, a member every six seconds ->
// coasters and an 80,000-disc protest pile -> coaster or frisbee? ->
// over 25 million members, collectible now -> end card -> loop.
// Eye trace: headline top third, subject centre third every beat.
import { PAL, dashed } from './engine/iso.js';
import { clamp, lerp, seg, E } from './ease.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 2.75, 6.90, 10.80, 13.65, 17.55, 21.15, 23.20, 27.90];
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 2.75, text: 'Half the CDs made on Earth were AOL junk mail.' },
  { id: 'v2', t: 2.75, end: 6.90, text: 'In 1993, Jan Brandt mailed free trial disks. About one in ten people responded.' },
  { id: 'v3', t: 6.90, end: 10.80, text: 'Soon the discs were in mailboxes, magazines, cereal boxes, even airline seat pockets.' },
  { id: 'v4', t: 10.80, end: 13.65, text: 'Each promised free hours online, climbing past a thousand.' },
  { id: 'v5', t: 13.65, end: 17.55, text: 'AOL spent over $300 million and, at its peak, added a member every six seconds.' },
  { id: 'v6', t: 17.55, end: 21.15, text: 'The rest became coasters. Protesters collected eighty thousand to send back.' },
  { id: 'v7', t: 21.15, end: 23.20, text: 'Coaster or frisbee?' },
  { id: 'v8', t: 23.20, end: 27.90, text: 'It worked: over twenty-five million members, and the junk mail is collectible now.' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));
const g = document.getElementById('stage').getContext('2d');
const INK = PAL.ink, GREY = '#6B6862', YEL = '#F2C230', BLUE = PAL.blue, RED = PAL.red;
const SKY = '#BFE3F2', GRASS = '#8FCB7A', PINK = '#E58BB1', MAG = '#C13B78', TEAL = '#2FA8A0', ORNG = '#F08A2E', SILVER = '#E9EEF2';
const bob = t => Math.sin(Math.PI * t);
const fibres = [];
{ let s = 3939; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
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
  g.fillStyle = 'rgba(255,255,255,.88)';
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 10); g.fill();
  g.strokeStyle = col; g.lineWidth = 7;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 10); g.stroke();
  g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(str, 0, size * .05); g.restore();
}
function tickMark(cx, cy, r, p, col = BLUE) {
  if (p <= 0) return;
  g.save(); g.globalAlpha = clamp(p * 1.6);
  g.strokeStyle = col; g.lineWidth = r * .22; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(cx - r * .8, cy + r * .05);
  g.lineTo(cx - r * .25, cy + r * .62);
  g.lineTo(cx + r * .85, cy - r * .62);
  g.stroke(); g.restore();
}
function vsChip(cx, cy, r, p) {
  if (p <= 0) return;
  g.save(); g.globalAlpha = clamp(p * 1.6);
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 5;
  g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.stroke();
  g.fillStyle = RED; g.font = `${Math.round(r * 1.0)}px Anton`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('VS', cx, cy + r * .06); g.restore();
}
function drawCue(t) {
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 3;
  g.beginPath(); g.roundRect(280, 300, 520, 34, 8); g.fill(); g.stroke();
  g.font = '400 25px NotoSansMono'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = INK;
  g.fillText('Sources: TechCrunch · PC World', 540, 318);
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
  g.textAlign = 'left'; g.textBaseline = 'middle';
  let size = 43, lines = wrap(size);
  for (const s of [38, 34, 32, 28]) {
    if (lines.length <= 2 && !(lines.length === 2 && lines[1].length === 1)) break;
    size = s; lines = wrap(s);
  }
  let idx = 0; g.fillStyle = INK;
  lines.forEach((lineWords, li) => {
    let x = 78;
    const y = lines.length === 1 ? 1346 : lines.length === 2 ? 1322 + li * 52 : 1306 + li * 42;
    for (const w of lineWords) {
      if (t >= cue.t + (times[idx] ?? idx * .3)) g.fillText(w, x, y);
      x += g.measureText(w + ' ').width; idx++;
    }
  });
}
// ---- generic objects (instruction-manual parts) ----
function disc(cx, cy, r, t, alpha = 1, top = 'FREE TRIAL', bottom = '', tilt = 0) {
  g.save(); g.translate(cx, cy); g.rotate(tilt); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineJoin = 'round';
  g.fillStyle = 'rgba(60,55,40,.14)';
  g.beginPath(); g.ellipse(10, r * .96, r * .82, r * .13, 0, 0, 7); g.fill();
  g.fillStyle = SILVER; g.lineWidth = Math.max(4, r * .028);
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.stroke();
  const rot = (t % 30) / 30 * Math.PI * 4;
  const cols = [SKY, PINK, YEL, TEAL];
  g.globalAlpha = alpha * .55; g.lineCap = 'butt';
  cols.forEach((c, i) => {
    g.strokeStyle = c; g.lineWidth = r * .20;
    g.beginPath(); g.arc(0, 0, r * .76, rot + i * 1.57 + .25, rot + i * 1.57 + 1.15); g.stroke();
  });
  g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineWidth = Math.max(3, r * .02);
  g.beginPath(); g.arc(0, 0, r * .88, 0, 7); g.stroke();
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.arc(0, 0, r * .34, 0, 7); g.fill(); g.stroke();
  g.fillStyle = PAL.paper;
  g.beginPath(); g.arc(0, 0, r * .155, 0, 7); g.fill(); g.stroke();
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (top) { g.font = `${Math.round(r * .185)}px ArchivoBlack`; g.fillText(top, 0, -r * .56); }
  if (bottom) { g.font = `${Math.round(r * .165)}px ArchivoBlack`; g.fillText(bottom, 0, r * .58); }
  g.restore();
}
function envelope(cx, cy, w, rot, alpha = 1, peek = false, t = 0) {
  const h = w * .64;
  g.save(); g.translate(cx, cy); g.rotate(rot); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineJoin = 'round'; g.lineWidth = 5;
  if (peek) disc(0, -h * .42, w * .30, t, alpha, '', '');
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 8); g.fill(); g.stroke();
  g.beginPath();
  g.moveTo(-w / 2, -h / 2); g.lineTo(0, h * .08); g.lineTo(w / 2, -h / 2);
  g.moveTo(-w / 2, h / 2); g.lineTo(-w * .12, h * .02);
  g.moveTo(w / 2, h / 2); g.lineTo(w * .12, h * .02);
  g.stroke();
  g.fillStyle = YEL; g.beginPath(); g.rect(w * .30, -h * .40, w * .14, h * .22); g.fill(); g.stroke();
  g.restore();
}
function mailbox(cx, cy, s, alpha = 1) {
  g.save(); g.translate(cx, cy); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineJoin = 'round'; g.lineWidth = 6;
  g.fillStyle = '#8A6B48';
  g.beginPath(); g.rect(-s * .07, s * .18, s * .14, s * .78); g.fill(); g.stroke();
  g.fillStyle = BLUE;
  g.beginPath();
  g.moveTo(-s * .62, s * .22); g.lineTo(-s * .62, -s * .18);
  g.arc(0, -s * .18, s * .62, Math.PI, 0);
  g.lineTo(s * .62, s * .22); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = SKY;
  g.beginPath(); g.arc(0, -s * .10, s * .40, Math.PI, 0);
  g.lineTo(s * .40, s * .22); g.lineTo(-s * .40, s * .22); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.arc(0, s * .08, s * .055, 0, 7); g.fill();
  g.strokeStyle = INK; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(s * .62, s * .10); g.lineTo(s * .62, -s * .72); g.stroke();
  g.fillStyle = RED; g.lineWidth = 5;
  g.beginPath(); g.rect(s * .62, -s * .72, s * .34, s * .22); g.fill(); g.stroke();
  g.restore();
}
function floppy(cx, cy, s, rot, alpha = 1, col = '#2C66AC') {
  g.save(); g.translate(cx, cy); g.rotate(rot); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineJoin = 'round'; g.lineWidth = 5;
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(-s / 2, -s / 2); g.lineTo(s * .32, -s / 2); g.lineTo(s / 2, -s * .32);
  g.lineTo(s / 2, s / 2); g.lineTo(-s / 2, s / 2); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#CFCBC2';
  g.beginPath(); g.rect(-s * .24, -s / 2, s * .48, s * .34); g.fill(); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.rect(s * .06, -s * .44, s * .11, s * .22); g.fill();
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.roundRect(-s * .36, -s * .02, s * .72, s * .40, 6); g.fill(); g.stroke();
  g.fillStyle = INK; g.font = `${Math.round(s * .15)}px ArchivoBlack`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('FREE', 0, s * .18);
  g.restore();
}
function person(cx, cy, s, col, alpha = 1) {
  g.save(); g.translate(cx, cy); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
  g.fillStyle = '#F2C99B';
  g.beginPath(); g.arc(0, -s * .34, s * .30, 0, 7); g.fill(); g.stroke();
  g.fillStyle = col;
  g.beginPath(); g.arc(0, s * .62, s * .52, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
  g.restore();
}
function mug(cx, cy, s, t, alpha = 1, col = RED) {
  g.save(); g.translate(cx, cy); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineJoin = 'round'; g.lineWidth = 6;
  g.strokeStyle = GREY; g.lineWidth = 6; g.lineCap = 'round';
  for (const dx of [-s * .22, s * .16]) {
    g.beginPath();
    g.moveTo(dx, -s * .62);
    g.bezierCurveTo(dx - s * .14, -s * .82, dx + s * .14, -s * .92, dx + Math.sin(Math.PI * t + dx) * 6, -s * 1.12);
    g.stroke();
  }
  g.strokeStyle = INK; g.lineWidth = 11;
  g.beginPath(); g.arc(s * .45, 0, s * .32, -1.35, 1.35); g.stroke();
  g.lineWidth = 6;
  g.fillStyle = col;
  g.beginPath(); g.roundRect(-s * .52, -s * .52, s * 1.04, s * 1.04, 16); g.fill(); g.stroke();
  g.fillStyle = '#6B4226';
  g.beginPath(); g.ellipse(0, -s * .52, s * .52, s * .13, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(0, s * .05, s * .20, 0, 7); g.fill(); g.stroke();
  g.restore();
}
function clockFace(cx, cy, r, hourA, minA, alpha = 1) {
  g.save(); g.translate(cx, cy); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineWidth = 7; g.lineJoin = 'round';
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.stroke();
  g.fillStyle = INK;
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, big = i % 3 === 0;
    g.save(); g.rotate(a);
    g.fillRect(-(big ? 5 : 3), -r + 12, big ? 10 : 6, big ? 26 : 16);
    g.restore();
  }
  g.lineCap = 'round';
  g.strokeStyle = INK; g.lineWidth = r * .09;
  g.beginPath(); g.moveTo(0, 0);
  g.lineTo(Math.sin(hourA) * r * .52, -Math.cos(hourA) * r * .52); g.stroke();
  g.strokeStyle = RED; g.lineWidth = r * .065;
  g.beginPath(); g.moveTo(0, 0);
  g.lineTo(Math.sin(minA) * r * .78, -Math.cos(minA) * r * .78); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.arc(0, 0, r * .07, 0, 7); g.fill();
  g.restore();
}
function hookFrame(t, mode, p) {
  const cy = 1002 + bob(t) * 3;
  g.save(); g.strokeStyle = '#CFCBC2'; g.lineWidth = 3; g.setLineDash([3, 14]); g.lineCap = 'round';
  g.beginPath(); g.arc(540, 1020, 335, 0, 7); g.stroke(); g.restore();
  envelope(205, 1002 + bob(t + 1) * 4, 215, -.14, 1, true, t);
  envelope(875, 1002 + bob(t + 2) * 4, 215, .14, 1, true, t);
  disc(540, cy, 252, t, 1, 'AOL', 'FREE TRIAL');
  const hookText = hp => {
    headline("HALF THE WORLD'S", 438, 102, hp);
    headline('CDS WERE', 572, 128, hp);
    headline('JUNK MAIL', 692, 128, hp);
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
function panel(cx, cy, w, h, p, head, headCol) {
  if (p <= 0) return false;
  g.save(); g.globalAlpha = clamp(p * 1.6);
  g.translate(cx, cy + (1 - E(p)) * 50);
  g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round';
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 18); g.fill(); g.stroke();
  g.fillStyle = headCol;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, 72, 18); g.fill(); g.stroke();
  g.fillRect(-w / 2, -h / 2 + 40, w, 32);
  g.strokeStyle = INK; g.beginPath(); g.moveTo(-w / 2, -h / 2 + 72); g.lineTo(w / 2, -h / 2 + 72); g.stroke();
  g.fillStyle = INK; g.font = '42px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(head, 0, -h / 2 + 38);
  g.restore();
  return true;
}
function stage(t, idx, lt) {
  if (idx === 0) {
    hookFrame(t, 'hook', 1);
  } else if (idx === 1) {
    stepChip(1, seg(lt, 0, .4));
    headline('1993', 448, 128, seg(lt, .05, .4));
    headline('FREE DISKS', 572, 118, seg(lt, .2, .55));
    slip('JAN BRANDT MAILED THEM', 540, 700, 38, seg(lt, .55, 1.0), -.02);
    const mp = E(seg(lt, .7, 1.3));
    if (mp > 0) mailbox(lerp(220, 320, mp), 1005, 215, clamp(mp * 1.6));
    const ep = E(seg(lt, 1.1, 1.9));
    if (ep > 0) envelope(lerp(790, 580, ep), lerp(845, 925, ep) + bob(t * 2) * 4, 240, lerp(.25, -.08, ep), clamp(ep * 1.6), true, t);
    const fp = seg(lt, 1.7, 2.15);
    if (fp > 0) floppy(855, 905 + (1 - E(fp)) * 40, 175, .10, clamp(fp * 1.6));
    label('FIRST: FLOPPY DISKS', 855, 1035, seg(lt, 2.1, 2.45), 'center', INK, 26);
    for (let i = 0; i < 10; i++) {
      const dp = seg(lt, 2.35 + i * .11, 2.65 + i * .11);
      if (dp <= 0) continue;
      const x = 600 + (i % 5) * 82, y = 1102 + Math.floor(i / 5) * 72;
      g.save(); g.globalAlpha = clamp(dp * 1.6);
      g.strokeStyle = INK; g.lineWidth = 4;
      g.fillStyle = i === 0 ? YEL : '#FFFFFF';
      g.beginPath(); g.arc(x, y, 27, 0, 7); g.fill(); g.stroke();
      if (i === 0) { g.fillStyle = INK; g.font = '34px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1', x, y + 2); }
      g.restore();
    }
    label('ABOUT 1 IN 10 RESPONDED', 764, 1244, seg(lt, 3.3, 3.65), 'center', INK, 26);
    label('MAILBOX', 320, 1238, seg(lt, 1.4, 1.75), 'center', GREY, 26);
  } else if (idx === 2) {
    stepChip(2, seg(lt, 0, .4));
    headline('DISCS', 448, 128, seg(lt, .05, .4));
    headline('EVERYWHERE', 572, 118, seg(lt, .2, .55));
    slip('YOU COULD NOT MISS THEM', 540, 700, 36, seg(lt, .55, 1.0), -.02);
    const cells = [
      { x: 292, y: 925, head: 'MAILBOX', col: SKY },
      { x: 788, y: 925, head: 'MAGAZINE', col: PINK },
      { x: 292, y: 1155, head: 'CEREAL BOX', col: YEL },
      { x: 788, y: 1155, head: 'SEAT POCKET', col: GRASS },
    ];
    cells.forEach((c, i) => {
      const p = seg(lt, .75 + i * .42, 1.2 + i * .42);
      if (!panel(c.x, c.y, 430, 205, p, c.head, c.col)) return;
      const a = clamp(p * 1.6), cy = c.y + 38;
      if (i === 0) { mailbox(c.x - 105, cy - 16, 78, a); disc(c.x + 105, cy, 58, t, a, '', ''); }
      if (i === 1) {
        g.save(); g.globalAlpha = a; g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
        g.fillStyle = '#FFFFFF'; g.beginPath(); g.rect(c.x - 165, cy - 58, 150, 116); g.fill(); g.stroke();
        g.fillStyle = MAG; g.beginPath(); g.rect(c.x - 165, cy - 58, 150, 30); g.fill(); g.stroke();
        g.strokeStyle = GREY; g.lineWidth = 5; g.lineCap = 'round';
        for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(c.x - 145, cy - 5 + k * 24); g.lineTo(c.x - 40, cy - 5 + k * 24); g.stroke(); }
        g.restore();
        disc(c.x + 100, cy, 60, t, a, '', '');
      }
      if (i === 2) {
        g.save(); g.globalAlpha = a; g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
        g.fillStyle = ORNG; g.beginPath(); g.rect(c.x - 160, cy - 62, 140, 124); g.fill(); g.stroke();
        g.strokeStyle = YEL; g.lineWidth = 13;
        for (const [ox, oy] of [[-28, -34], [22, -26], [-4, 2]]) { g.beginPath(); g.arc(c.x - 90 + ox, cy + oy, 17, 0, 7); g.stroke(); }
        g.strokeStyle = INK; g.lineWidth = 5;
        g.fillStyle = '#FFFFFF'; g.beginPath(); g.ellipse(c.x - 90, cy + 38, 52, 20, 0, 0, 7); g.fill(); g.stroke();
        g.restore();
        disc(c.x + 105, cy, 58, t, a, '', '');
      }
      if (i === 3) {
        g.save(); g.globalAlpha = a; g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
        g.fillStyle = BLUE; g.beginPath(); g.roundRect(c.x - 170, cy - 62, 160, 124, 22); g.fill(); g.stroke();
        g.fillStyle = SKY; g.beginPath(); g.roundRect(c.x - 150, cy + 2, 120, 52, 10); g.fill(); g.stroke();
        g.restore();
        disc(c.x + 100, cy - 6, 58, t, a, '', '');
      }
    });
  } else if (idx === 3) {
    stepChip(3, seg(lt, 0, .4));
    headline('FREE HOURS', 448, 118, seg(lt, .05, .4));
    headline('CLIMBED', 572, 128, seg(lt, .2, .55));
    slip('FROM 10 TO 1,045 HOURS', 540, 700, 38, seg(lt, .55, 1.0), -.02);
    const p = E(seg(lt, .7, 1.3));
    if (p > 0) disc(lerp(280, 365, p), 1025 + bob(t) * 3, 205, t, clamp(p * 1.6), 'FREE TRIAL', '1,045 HOURS');
    const cp = E(seg(lt, 1.0, 2.35));
    const val = Math.round(10 + cp * 1035);
    g.save(); g.globalAlpha = clamp(seg(lt, 1.0, 1.35) * 1.6);
    g.font = '104px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = INK; g.fillText(val.toLocaleString('en-GB'), 800, 925);
    g.restore();
    label('FREE HOURS', 800, 1012, seg(lt, 1.35, 1.65), 'center', GREY, 28);
    const bar = E(seg(lt, 1.2, 2.4));
    if (bar > 0) {
      g.save(); g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
      g.fillStyle = '#FFFFFF';
      g.beginPath(); g.roundRect(625, 1075, 350, 54, 12); g.fill(); g.stroke();
      g.fillStyle = GRASS;
      g.beginPath(); g.roundRect(633, 1083, 334 * bar, 38, 8); g.fill();
      g.restore();
    }
    label('10', 640, 1175, seg(lt, 1.5, 1.8), 'center', INK, 26);
    label('500', 762, 1175, seg(lt, 1.8, 2.1), 'center', INK, 26);
    label('750', 862, 1175, seg(lt, 2.05, 2.35), 'center', INK, 26);
    label('1,000+', 945, 1175, seg(lt, 2.3, 2.6), 'center', RED, 26);
    tickMark(800, 1235, 26, seg(lt, 2.45, 2.75), BLUE);
  } else if (idx === 4) {
    stepChip(4, seg(lt, 0, .4));
    headline('OVER $300M', 448, 118, seg(lt, .05, .4));
    headline('SPENT', 572, 128, seg(lt, .2, .55));
    slip('A MEMBER EVERY SIX SECONDS', 540, 700, 36, seg(lt, .55, 1.0), -.02);
    const bp = seg(lt, .75, 1.2);
    if (bp > 0) {
      g.save(); g.globalAlpha = clamp(bp * 1.6);
      for (let i = 0; i < 3; i++) {
        g.save(); g.translate(330, 1192 - i * 24); g.rotate(-.06 + i * .05);
        g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
        g.fillStyle = i === 1 ? '#BFE3C8' : GRASS;
        g.beginPath(); g.roundRect(-150, -42, 300, 84, 10); g.fill(); g.stroke();
        g.fillStyle = INK; g.font = '44px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('$', 0, 2); g.restore();
      }
      g.restore();
    }
    const cp = seg(lt, .85, 1.3);
    if (cp > 0) {
      const sweep = E(seg(lt, 1.1, 3.5));
      clockFace(330, 932, 130, lerp(0, Math.PI * .8, sweep), lerp(0, Math.PI * 8, sweep), clamp(cp * 1.6));
    }
    label('AT ITS PEAK', 330, 1252, seg(lt, 1.6, 1.95), 'center', INK, 27);
    const cols = [RED, BLUE, TEAL, ORNG, MAG, GRASS];
    for (let i = 0; i < 6; i++) {
      const pp = seg(lt, 1.0 + i * .42, 1.35 + i * .42);
      if (pp <= 0) continue;
      const x = 635 + (i % 3) * 155, y = 925 + Math.floor(i / 3) * 205;
      person(x, y + (1 - E(pp)) * 36, 92, cols[i], clamp(pp * 1.6));
      g.save(); g.globalAlpha = clamp(pp * 1.6);
      g.fillStyle = YEL; g.strokeStyle = INK; g.lineWidth = 4;
      g.beginPath(); g.arc(x + 52, y - 58, 27, 0, 7); g.fill(); g.stroke();
      g.fillStyle = INK; g.font = '34px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('+1', x + 52, y - 56); g.restore();
    }
    label('NEW MEMBERS', 790, 1240, seg(lt, 3.2, 3.55), 'center', GREY, 27);
  } else if (idx === 5) {
    stepChip(5, seg(lt, 0, .4));
    headline('THE REST', 448, 128, seg(lt, .05, .4));
    headline('BECAME COASTERS', 572, 98, seg(lt, .2, .55));
    slip('80,000 COLLECTED TO SEND BACK', 540, 700, 34, seg(lt, .55, 1.0), -.02);
    const p = E(seg(lt, .7, 1.3));
    if (p > 0) {
      disc(320, 1088, 138, t, clamp(p * 1.6), '', '');
      mug(320, 972 + bob(t) * 2, 122, t, clamp(p * 1.6), RED);
    }
    label('COASTER', 320, 1252, seg(lt, 1.5, 1.85), 'center', INK, 27);
    const sp = seg(lt, 1.15, 1.7);
    if (sp > 0) {
      g.save(); g.globalAlpha = clamp(sp * 1.6);
      g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round';
      g.fillStyle = '#FFFFFF';
      g.beginPath(); g.roundRect(562, 800, 406, 86, 12); g.fill(); g.stroke();
      g.fillStyle = RED; g.font = '36px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('NO MORE AOL CDS', 765, 845);
      g.fillStyle = '#8A6B48'; g.beginPath(); g.rect(755, 886, 20, 52); g.fill(); g.stroke();
      g.restore();
    }
    for (let i = 0; i < 4; i++) {
      const dp = seg(lt, 1.45 + i * .3, 1.85 + i * .3);
      if (dp <= 0) continue;
      disc(765 + (i % 2 ? 24 : -24), 1122 - i * 44 + (1 - E(dp)) * 30, 104, t, clamp(dp * 1.6), i === 3 ? 'FREE' : '', '');
    }
    stamp('SEND BACK', 765, 1048, 42, seg(lt, 2.85, 3.2), RED);
    label('PROTEST PILE', 765, 1252, seg(lt, 2.4, 2.75), 'center', INK, 27);
  } else if (idx === 6) {
    headline('COASTER OR', 438, 128, seg(lt, .02, .3));
    headline('FRISBEE?', 572, 128, seg(lt, .15, .43));
    const panels = [
      { x: 292, col: SKY, name: 'COASTER' },
      { x: 788, col: GRASS, name: 'FRISBEE' },
    ];
    panels.forEach((pn, i) => {
      const p = E(seg(lt, .22 + i * .15, .62 + i * .15));
      if (p <= 0) return;
      g.save(); g.globalAlpha = clamp(p * 1.6);
      g.translate(pn.x, 1035 + (1 - p) * 60);
      g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round';
      g.fillStyle = '#FFFFFF';
      g.beginPath(); g.roundRect(-205, -215, 410, 430, 18); g.fill(); g.stroke();
      g.fillStyle = pn.col;
      g.beginPath(); g.roundRect(-205, -215, 410, 84, 18); g.fill(); g.stroke();
      g.fillRect(-205, -175, 410, 44);
      g.strokeStyle = INK; g.beginPath(); g.moveTo(-205, -131); g.lineTo(205, -131); g.stroke();
      g.fillStyle = INK; g.font = '50px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(pn.name, 0, -170);
      g.restore();
    });
    const lp = seg(lt, .42, .78);
    if (lp > 0) {
      disc(292, 1128, 122, t, clamp(lp * 1.6), '', '');
      mug(292, 1022 + bob(t) * 2, 112, t, clamp(lp * 1.6), BLUE);
    }
    const rp = seg(lt, .55, .90);
    if (rp > 0) {
      g.save(); g.globalAlpha = clamp(rp * 1.6);
      g.strokeStyle = GREY; g.lineWidth = 7; g.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(612, 972 + i * 72);
        g.lineTo(668 - i * 14, 972 + i * 72);
        g.stroke();
      }
      g.restore();
      disc(800, 1045 + bob(t * 2) * 6, 138, t, clamp(rp * 1.6), 'FREE', 'TRIAL', -.22);
    }
    vsChip(540, 1035, 54, seg(lt, .68, .92));
  } else if (idx === 7) {
    stepChip(6, seg(lt, 0, .4));
    headline('OVER 25 MILLION', 448, 100, seg(lt, .05, .4));
    headline('MEMBERS', 572, 128, seg(lt, .2, .55));
    slip('THE JUNK MAIL IS COLLECTIBLE', 540, 700, 34, seg(lt, .55, 1.0), -.02);
    const side = seg(lt, .8, 1.3);
    if (side > 0) {
      disc(205, 1030 + bob(t + 1) * 3, 118, t, clamp(side * 1.6) * .85, '', '');
      disc(875, 1030 + bob(t + 2) * 3, 118, t, clamp(side * 1.6) * .85, '', '');
    }
    const p = E(seg(lt, .7, 1.35));
    if (p > 0) {
      g.save(); g.globalAlpha = clamp(p * 1.6);
      g.translate(540, 1025 + (1 - p) * 40);
      g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round';
      g.fillStyle = 'rgba(255,255,255,.92)';
      g.beginPath(); g.roundRect(-195, -195, 390, 390, 16); g.fill(); g.stroke();
      g.restore();
      disc(540, 1005 + (1 - p) * 40 + bob(t) * 2, 152, t, clamp(p * 1.6), 'AOL', 'FREE TRIAL');
      g.save(); g.globalAlpha = clamp(p * 1.6);
      g.fillStyle = YEL; g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
      g.beginPath(); g.roundRect(385, 1148, 310, 56, 10); g.fill(); g.stroke();
      g.fillStyle = INK; g.font = '30px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('ARCHIVE SLEEVE', 540, 1178);
      g.restore();
    }
    label('INTERNET ARCHIVE COLLECTION', 540, 1248, seg(lt, 2.2, 2.6), 'center', INK, 26);
    tickMark(540, 792, 28, seg(lt, 2.9, 3.25), BLUE);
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
  add(0.45, 'ding', { g: .6 }); add(1.1, 'pop', { g: .65, n: 3 }); add(2.0, 'pop', { g: .6, n: 5 });
  add(3.6, 'whoosh', { g: .55 }); add(4.3, 'pop', { g: .6, n: 4 });
  for (let k = 0; k < 5; k++) add(5.15 + k * .22, 'tick', { g: .5, n: k });
  add(6.3, 'ding', { g: .55 });
  for (let k = 0; k < 4; k++) add(7.7 + k * .42, 'pop', { g: .6, n: k + 2 });
  add(10.2, 'ding', { g: .55 });
  for (let k = 0; k < 6; k++) add(11.9 + k * .24, 'tick', { g: .5, n: k });
  add(13.3, 'chime', { g: .5 });
  add(14.5, 'whoosh', { g: .55 });
  for (let k = 0; k < 6; k++) add(14.7 + k * .42, 'pop', { g: .58, n: k });
  add(17.3, 'ding', { g: .55 });
  add(18.4, 'pop', { g: .6, n: 3 }); add(19.0, 'pop', { g: .6, n: 5 });
  for (let k = 0; k < 4; k++) add(19.05 + k * .3, 'tick', { g: .5, n: k });
  add(20.5, 'stamp', { g: .85 });
  add(21.55, 'ding', { g: .7 }); add(21.95, 'whoosh', { g: .55 }); add(22.5, 'pop', { g: .6, n: 3 });
  for (let k = 0; k < 6; k++) add(24.2 + k * .3, 'tick', { g: .5, n: k });
  add(26.2, 'chime', { g: .55 }); add(27.0, 'ding', { g: .65 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
