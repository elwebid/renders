// Y2K — Silicon Sagas Reel 32. Instruction Manual Art: off-white
// paper, isometric line-art engine (engine/iso.js copied via Reel 29,
// Rule 2 native engine), white parts, safety yellow = the new part,
// step chips, dotted guides, leader lines, parts labels. Portrait
// 1080x1920, 30 s. Signature format: hook claim as big Anton text
// frame 1 at Reel 19-31 positions, object large, either/or question
// spoken and shown at 21.15 s before the payoff, series-promise end
// card morphing back into the hook frame. Generic computer/calendar/
// bank/power/airline imagery only, plain typography, no logos.
// Story: computers thought 2000 was 1900 -> two digits only, memory
// was expensive -> 99 rolled to 00, back a century -> banks, power,
// airlines on one shortcut -> hunting dates in old code -> about
// $100 billion in the US -> hoax or near miss? -> midnight came,
// nothing broke, the fix had worked -> end card -> loop.
import { PAL, dashed } from './engine/iso.js';
import { clamp, lerp, seg, E } from './ease.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 3.10, 7.15, 10.90, 14.05, 17.65, 21.15, 24.55, 27.90];
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 3.10, text: 'Computers thought the year 2000 was 1900.' },
  { id: 'v2', t: 3.10, end: 7.15, text: 'To save expensive memory, programmers stored only the last two digits of a year.' },
  { id: 'v3', t: 7.15, end: 10.90, text: 'So ninety-nine rolled over to double zero, and the machine jumped back a century.' },
  { id: 'v4', t: 10.90, end: 14.05, text: 'Banks, power grids and airlines all ran on that shortcut.' },
  { id: 'v5', t: 14.05, end: 17.65, text: 'Fixing it meant hunting dates through millions of lines of old code.' },
  { id: 'v6', t: 17.65, end: 21.15, text: 'The United States alone spent about one hundred billion dollars.' },
  { id: 'v7', t: 21.15, end: 24.55, text: 'Hoax, or near miss?' },
  { id: 'v8', t: 24.55, end: 27.90, text: 'Then midnight came, almost nothing broke, and that was the proof the fix had worked.' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));
const g = document.getElementById('stage').getContext('2d');
const INK = PAL.ink, GREY = '#6B6862', YEL = '#F2C230', BLUE = PAL.blue, RED = PAL.red;
const SKY = '#BFE3F2', GRASS = '#8FCB7A', PINK = '#E58BB1';
const bob = t => Math.sin(Math.PI * t);
const fibres = [];
{ let s = 3232; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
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
function arrow(x0, y0, x1, y1, p, col = INK, lw = 8) {
  if (p <= 0) return;
  const q = E(p), x = lerp(x0, x1, q), y = lerp(y0, y1, q);
  const a = Math.atan2(y1 - y0, x1 - x0);
  g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = lw; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.stroke();
  if (q > .85) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - 34 * Math.cos(a - .45), y - 34 * Math.sin(a - .45));
    g.lineTo(x - 34 * Math.cos(a + .45), y - 34 * Math.sin(a + .45));
    g.closePath(); g.fill();
  }
  g.restore();
}
function drawCue(t) {
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 3;
  g.beginPath(); g.roundRect(170, 300, 740, 34, 8); g.fill(); g.stroke();
  g.font = '400 25px NotoSansMono'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = INK;
  g.fillText('Sources: US Senate Y2K committee · GAO', 540, 318);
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
function computer(cx, cy, w, t, alpha = 1) {
  const h = w * .80;
  g.save(); g.translate(cx, cy); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineJoin = 'round';
  // calendar pages peeking behind
  for (const [dx, rot, yr, col] of [[-w * .64, -.14, '1999', SKY], [w * .64, .14, '1900', PINK]]) {
    g.save(); g.translate(dx, -h * .18); g.rotate(rot);
    g.fillStyle = '#FFFFFF'; g.lineWidth = 5;
    g.beginPath(); g.roundRect(-95, -125, 190, 250, 10); g.fill(); g.stroke();
    g.fillStyle = col; g.beginPath(); g.roundRect(-95, -125, 190, 58, 10); g.fill(); g.stroke();
    g.fillStyle = INK; g.font = '46px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(yr, 0, -18);
    g.fillStyle = '#CFCBC2';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      g.beginPath(); g.arc(-60 + c * 40, 42 + r * 36, 7, 0, 7); g.fill();
    }
    g.restore();
  }
  // monitor
  g.fillStyle = '#FFFFFF'; g.lineWidth = 7;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 26); g.fill(); g.stroke();
  const sw = w * .86, sh = h * .76, sx = -sw / 2, sy = -h / 2 + h * .07;
  g.fillStyle = '#EDF6FA'; g.lineWidth = 5;
  g.beginPath(); g.roundRect(sx, sy, sw, sh, 14); g.fill(); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = GREY; g.font = `400 ${Math.round(w * .052)}px NotoSansMono`;
  g.fillText('DATE:', 0, sy + sh * .14);
  g.fillStyle = GREY; g.font = `${Math.round(w * .155)}px ArchivoBlack`;
  g.fillText('2000', 0, sy + sh * .36);
  const tw = g.measureText('2000').width;
  g.strokeStyle = RED; g.lineWidth = 9; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-tw / 2 - 8, sy + sh * .36 + w * .055); g.lineTo(tw / 2 + 8, sy + sh * .36 - w * .055); g.stroke();
  const pulse = 1 + .035 * Math.sin(Math.PI * t);
  g.save(); g.translate(0, sy + sh * .72); g.scale(pulse, pulse);
  g.fillStyle = RED; g.font = `${Math.round(w * .19)}px ArchivoBlack`;
  g.fillText('1900', 0, 0); g.restore();
  // cursor blink (smooth, loop-safe)
  g.save(); g.globalAlpha = .35 + .35 * Math.sin(2 * Math.PI * t);
  g.fillStyle = INK; g.fillRect(sw * .34, sy + sh * .86, w * .07, 10); g.restore();
  g.fillStyle = RED; g.beginPath(); g.arc(-w * .38, h * .44, 9, 0, 7); g.fill();
  g.fillStyle = '#ECE8DF'; g.strokeStyle = INK; g.lineWidth = 3;
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(w * .26 + i * 44, h * .44, 11, 0, 7); g.fill(); g.stroke(); }
  // stand + keyboard
  g.fillStyle = '#FFFFFF'; g.lineWidth = 6;
  g.beginPath(); g.rect(-w * .09, h / 2, w * .18, h * .09); g.fill(); g.stroke();
  g.beginPath();
  g.moveTo(-w * .46, h / 2 + h * .20); g.lineTo(-w * .38, h / 2 + h * .09);
  g.lineTo(w * .38, h / 2 + h * .09); g.lineTo(w * .46, h / 2 + h * .20);
  g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#CFCBC2';
  for (let r = 0; r < 2; r++) for (let c = 0; c < 9; c++) {
    g.beginPath(); g.roundRect(-w * .36 + c * w * .082, h / 2 + h * (.115 + r * .045), w * .058, h * .03, 4); g.fill();
  }
  g.restore();
  return { top: cy - h / 2, bottom: cy + h * .70 };
}
function calendar(cx, cy, w, year, month, alpha = 1, rot = 0) {
  const h = w * 1.18;
  g.save(); g.translate(cx, cy); g.rotate(rot); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineJoin = 'round'; g.lineWidth = 6;
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 14); g.fill(); g.stroke();
  g.fillStyle = RED;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h * .20, 14); g.fill(); g.stroke();
  g.fillStyle = '#FFFFFF'; g.font = `${Math.round(w * .13)}px ArchivoBlack`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(month, 0, -h / 2 + h * .105);
  g.fillStyle = INK; g.font = `${Math.round(w * .30)}px ArchivoBlack`;
  g.fillText(year, 0, -h * .08);
  g.fillStyle = '#CFCBC2';
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
    g.beginPath(); g.arc(-w * .32 + c * w * .16, h * .16 + r * h * .11, w * .028, 0, 7); g.fill();
  }
  g.strokeStyle = INK; g.lineWidth = 5;
  for (const dx of [-w * .30, 0, w * .30]) {
    g.beginPath(); g.arc(dx, -h / 2 - 4, 13, Math.PI, 0); g.stroke();
  }
  g.restore();
}
function digitBox(cx, cy, s, ch, col = YEL, alpha = 1, flip = 0) {
  g.save(); g.translate(cx, cy); g.globalAlpha = alpha;
  g.scale(1, Math.max(.08, Math.abs(Math.cos(flip * Math.PI))));
  g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round';
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.roundRect(-s / 2, -s * .62, s, s * 1.24, 14); g.fill(); g.stroke();
  g.fillStyle = col;
  g.beginPath(); g.roundRect(-s / 2, -s * .62, s, s * .30, 14); g.fill(); g.stroke();
  g.fillStyle = INK; g.font = `${Math.round(s * .78)}px ArchivoBlack`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(ch, 0, s * .16);
  g.restore();
}
function chip(cx, cy, w, alpha = 1) {
  const h = w * .42;
  g.save(); g.translate(cx, cy); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
  g.fillStyle = '#ECE8DF';
  for (let i = 0; i < 6; i++) {
    const x = -w * .38 + i * w * .152;
    g.beginPath(); g.rect(x - 9, -h / 2 - 30, 18, 34); g.fill(); g.stroke();
    g.beginPath(); g.rect(x - 9, h / 2 - 4, 18, 34); g.fill(); g.stroke();
  }
  g.fillStyle = '#FFFFFF'; g.lineWidth = 6;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 12); g.fill(); g.stroke();
  g.fillStyle = YEL;
  g.beginPath(); g.roundRect(-w / 2 + 14, -h / 2 + 14, w - 28, h * .42, 8); g.fill(); g.stroke();
  g.fillStyle = INK; g.font = `${Math.round(w * .115)}px ArchivoBlack`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('MEMORY', 0, -h * .06);
  g.fillStyle = GREY; g.font = `400 ${Math.round(w * .075)}px NotoSansMono`;
  g.fillText('EVERY DIGIT COSTS', 0, h * .30);
  g.restore();
}
function bank(cx, cy, w, alpha = 1) {
  g.save(); g.translate(cx, cy); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round';
  g.fillStyle = '#FFFFFF';
  g.beginPath();
  g.moveTo(-w / 2, -w * .28); g.lineTo(0, -w * .58); g.lineTo(w / 2, -w * .28);
  g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.rect(-w / 2, -w * .28, w, w * .12); g.fill(); g.stroke();
  for (let i = 0; i < 4; i++) {
    const x = -w * .375 + i * w * .25;
    g.beginPath(); g.rect(x - w * .055, -w * .16, w * .11, w * .52); g.fill(); g.stroke();
  }
  g.beginPath(); g.rect(-w / 2, w * .36, w, w * .12); g.fill(); g.stroke();
  g.fillStyle = YEL; g.beginPath(); g.arc(0, -w * .36, w * .09, 0, 7); g.fill(); g.stroke();
  g.fillStyle = INK; g.font = `${Math.round(w * .13)}px ArchivoBlack`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('$', 0, -w * .355);
  g.restore();
}
function pylon(cx, cy, w, alpha = 1) {
  const h = w * 1.25;
  g.save(); g.translate(cx, cy); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(-w * .34, h / 2); g.lineTo(-w * .10, -h / 2);
  g.moveTo(w * .34, h / 2); g.lineTo(w * .10, -h / 2);
  g.moveTo(-w * .52, -h * .34); g.lineTo(w * .52, -h * .34);
  g.moveTo(-w * .42, -h * .10); g.lineTo(w * .42, -h * .10);
  g.moveTo(-w * .26, h * .14); g.lineTo(w * .26, h * .14);
  g.moveTo(-w * .26, h * .14); g.lineTo(w * .20, -h * .10);
  g.moveTo(w * .26, h * .14); g.lineTo(-w * .20, -h * .10);
  g.moveTo(-w * .34, h / 2); g.lineTo(w * .26, h * .14);
  g.moveTo(w * .34, h / 2); g.lineTo(-w * .26, h * .14);
  g.stroke();
  // bolt
  g.fillStyle = YEL; g.lineWidth = 5;
  g.beginPath();
  g.moveTo(w * .10, -h * .02); g.lineTo(-w * .14, h * .30); g.lineTo(w * .01, h * .30);
  g.lineTo(-w * .10, h * .58); g.lineTo(w * .20, h * .22); g.lineTo(w * .04, h * .22);
  g.closePath(); g.fill(); g.stroke();
  g.restore();
}
function plane(cx, cy, w, alpha = 1, rot = 0) {
  g.save(); g.translate(cx, cy); g.rotate(rot); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round';
  g.fillStyle = '#FFFFFF';
  // fuselage
  g.beginPath();
  g.moveTo(-w / 2, 0);
  g.quadraticCurveTo(-w * .30, -w * .16, w * .18, -w * .13);
  g.quadraticCurveTo(w * .46, -w * .10, w / 2, 0);
  g.quadraticCurveTo(w * .46, w * .11, w * .16, w * .13);
  g.quadraticCurveTo(-w * .30, w * .15, -w / 2, w * .05);
  g.closePath(); g.fill(); g.stroke();
  // tail fin
  g.fillStyle = SKY;
  g.beginPath();
  g.moveTo(-w * .50, -w * .02); g.lineTo(-w * .42, -w * .34); g.lineTo(-w * .26, -w * .32);
  g.lineTo(-w * .28, -w * .08); g.closePath(); g.fill(); g.stroke();
  // wing
  g.fillStyle = YEL;
  g.beginPath();
  g.moveTo(-w * .02, w * .08); g.lineTo(w * .16, w * .38); g.lineTo(w * .30, w * .38);
  g.lineTo(w * .18, w * .06); g.closePath(); g.fill(); g.stroke();
  // windows
  g.fillStyle = BLUE;
  for (let i = 0; i < 6; i++) {
    g.beginPath(); g.arc(-w * .28 + i * w * .115, -w * .035, w * .028, 0, 7); g.fill();
  }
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
function vsChip(cx, cy, r, p) {
  if (p <= 0) return;
  g.save(); g.globalAlpha = clamp(p * 1.6);
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 5;
  g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.stroke();
  g.fillStyle = RED; g.font = `${Math.round(r * 1.0)}px Anton`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('VS', cx, cy + r * .06); g.restore();
}
function hookFrame(t, mode, p) {
  const cy = 962 + bob(t) * 3;
  g.save(); g.strokeStyle = '#CFCBC2'; g.lineWidth = 3; g.setLineDash([3, 14]); g.lineCap = 'round';
  g.beginPath(); g.arc(540, 1020, 350, 0, 7); g.stroke(); g.restore();
  computer(540, cy, 545, t);
  const hookText = hp => {
    headline('COMPUTERS THOUGHT', 438, 118, hp);
    headline('2000 WAS', 572, 128, hp);
    headline('1900', 692, 128, hp);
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
    headline('TWO DIGITS', 448, 128, seg(lt, .05, .4));
    headline('ONLY', 572, 128, seg(lt, .2, .55));
    slip('MEMORY WAS EXPENSIVE', 540, 700, 40, seg(lt, .55, 1.0), -.02);
    const p = E(seg(lt, .8, 1.5));
    calendar(lerp(150, 285, p), 1015 + bob(t) * 3, 330, '1985', 'YEAR', clamp(p * 1.6), -.03);
    label('THE WHOLE YEAR', 285, 1245, seg(lt, 1.6, 2.0), 'center', INK, 27);
    arrow(478, 905, 575, 905, seg(lt, 1.2, 1.65));
    const b1 = seg(lt, 1.55, 1.95), b2 = seg(lt, 1.8, 2.2);
    if (b1 > 0) digitBox(685, 905, 150, '8', YEL, clamp(b1 * 1.6));
    if (b2 > 0) digitBox(855, 905, 150, '5', YEL, clamp(b2 * 1.6));
    label('WHAT GOT STORED', 770, 1048, seg(lt, 2.15, 2.5), 'center', RED, 27);
    const cp = E(seg(lt, 2.4, 3.0));
    if (cp > 0) chip(770, 1185, 330, clamp(cp * 1.6));
  } else if (idx === 2) {
    stepChip(2, seg(lt, 0, .4));
    headline('99 ROLLED', 448, 128, seg(lt, .05, .4));
    headline('TO 00', 572, 128, seg(lt, .2, .55));
    slip('BACK A WHOLE CENTURY', 540, 700, 40, seg(lt, .55, 1.0), -.02);
    const flip = seg(lt, 1.15, 1.95);
    const ch = flip < .5 ? '9' : '0';
    digitBox(415, 955, 215, ch, SKY, 1, flip);
    digitBox(665, 955, 215, ch, SKY, 1, Math.max(0, flip - .12) / .88);
    label('31 DEC 1999', 415, 1168, seg(lt, .7, 1.05), 'center', INK, 28);
    label('MACHINE DATE', 665, 1168, seg(lt, 1.9, 2.3), 'center', RED, 28);
    const yp = seg(lt, 2.15, 2.6);
    if (yp > 0) {
      g.save(); g.globalAlpha = clamp(yp * 1.6);
      g.font = '72px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = GREY; g.fillText('1999', 330, 1238);
      g.fillStyle = RED; g.fillText('1900', 750, 1238);
      g.restore();
      arrow(465, 1238, 605, 1238, seg(lt, 2.35, 2.8), RED, 9);
    }
  } else if (idx === 3) {
    stepChip(3, seg(lt, 0, .4));
    headline('BANKS, POWER,', 448, 118, seg(lt, .05, .4));
    headline('AIRLINES', 572, 128, seg(lt, .2, .55));
    slip('ALL RAN ON THE SHORTCUT', 540, 700, 38, seg(lt, .55, 1.0), -.02);
    const items = [
      { x: 225, name: 'BANKS', tag: [343, 838], draw: (a) => bank(225, 990, 320, a) },
      { x: 540, name: 'POWER GRIDS', tag: [655, 828], draw: (a) => pylon(540, 980, 265, a) },
      { x: 855, name: 'AIRLINES', tag: [965, 888], draw: (a) => plane(855, 970, 315, a, -.06) },
    ];
    items.forEach((it, i) => {
      const p = E(seg(lt, .8 + i * .35, 1.35 + i * .35));
      if (p <= 0) return;
      it.draw(clamp(p * 1.6));
      label(it.name, it.x, 1178, seg(lt, 1.15 + i * .35, 1.55 + i * .35), 'center', INK, 27);
      const tp = seg(lt, 1.7 + i * .3, 2.05 + i * .3);
      if (tp > 0) {
        g.save(); g.globalAlpha = clamp(tp * 1.6); g.translate(it.tag[0], it.tag[1]); g.rotate(.10);
        g.fillStyle = YEL; g.strokeStyle = INK; g.lineWidth = 4;
        g.beginPath(); g.roundRect(-52, -34, 104, 68, 10); g.fill(); g.stroke();
        g.fillStyle = INK; g.font = '42px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('85', 0, 2); g.restore();
      }
    });
    label('ONE TWO-DIGIT SHORTCUT', 540, 1248, seg(lt, 2.7, 3.05), 'center', RED, 27);
  } else if (idx === 4) {
    stepChip(4, seg(lt, 0, .4));
    headline('HUNTING DATES', 448, 118, seg(lt, .05, .4));
    headline('IN OLD CODE', 572, 128, seg(lt, .2, .55));
    slip('MILLIONS OF LINES', 540, 700, 40, seg(lt, .55, 1.0), -.02);
    const p = E(seg(lt, .8, 1.4));
    // code sheet
    g.save(); g.globalAlpha = clamp(p * 1.6);
    g.translate(445, 1015); g.rotate(-.02);
    g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round';
    g.fillStyle = '#FFFFFF';
    g.beginPath(); g.roundRect(-320, -235, 640, 470, 14); g.fill(); g.stroke();
    g.fillStyle = SKY;
    g.beginPath(); g.roundRect(-320, -235, 640, 56, 14); g.fill(); g.stroke();
    g.fillStyle = INK; g.font = '400 28px NotoSansMono'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('OLD PROGRAM', -290, -206);
    const code = [
      ['YEAR = ', '85'], ['IF YY < ', '50'], ['DUE = 01/01/', '00'],
      ['AGE = YY - ', '60'], ['EXP = 12/', '99'], ['BILL = ', '99', ' + 1'],
    ];
    code.forEach((parts, i) => {
      const y = -128 + i * 62;
      const lp = seg(lt, 1.1 + i * .22, 1.5 + i * .22);
      if (lp <= 0) return;
      g.save(); g.globalAlpha = clamp(lp * 1.6);
      g.font = '400 36px NotoSansMono'; g.textAlign = 'left'; g.textBaseline = 'middle';
      let x = -285;
      parts.forEach((part, j) => {
        const w = g.measureText(part).width;
        if (j === 1) {
          g.fillStyle = YEL;
          g.beginPath(); g.roundRect(x - 6, y - 26, w + 12, 52, 8); g.fill();
        }
        g.fillStyle = INK; g.fillText(part, x, y);
        x += w;
      });
      g.restore();
    });
    g.restore();
    // magnifier sweeping the sheet
    const mp = seg(lt, 1.2, 3.1);
    if (mp > 0) {
      const mx = lerp(300, 555, E(mp)), my = 905 + Math.sin(mp * Math.PI * 3) * 90 + mp * 120;
      g.save(); g.globalAlpha = clamp(mp * 2);
      g.strokeStyle = INK; g.lineWidth = 10; g.lineCap = 'round';
      g.beginPath(); g.moveTo(mx + 86, my + 86); g.lineTo(mx + 158, my + 158); g.stroke();
      g.fillStyle = 'rgba(191,227,242,.35)';
      g.beginPath(); g.arc(mx, my, 118, 0, 7); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 9;
      g.beginPath(); g.arc(mx, my, 92, Math.PI * 1.05, Math.PI * 1.45); g.stroke();
      g.restore();
    }
    // checklist
    const cp = E(seg(lt, 1.5, 2.0));
    if (cp > 0) {
      g.save(); g.globalAlpha = clamp(cp * 1.6);
      g.translate(905, 1015); g.rotate(.03);
      g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
      g.fillStyle = '#FFFFFF';
      g.beginPath(); g.roundRect(-105, -190, 210, 380, 12); g.fill(); g.stroke();
      g.fillStyle = INK; g.font = '30px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('DATES', 0, -145);
      for (let i = 0; i < 4; i++) {
        const y = -80 + i * 72;
        g.strokeStyle = INK; g.lineWidth = 4;
        g.beginPath(); g.roundRect(-72, y - 24, 48, 48, 8); g.stroke();
        g.strokeStyle = '#CFCBC2'; g.lineWidth = 8; g.lineCap = 'round';
        g.beginPath(); g.moveTo(2, y); g.lineTo(72, y); g.stroke();
        tickMark(-48, y, 26, seg(lt, 2.0 + i * .35, 2.35 + i * .35));
      }
      g.restore();
    }
  } else if (idx === 5) {
    stepChip(5, seg(lt, 0, .4));
    headline('$100 BILLION', 448, 128, seg(lt, .05, .4));
    headline('TO FIX IT', 572, 128, seg(lt, .2, .55));
    slip('UNITED STATES ALONE', 540, 700, 40, seg(lt, .55, 1.0), -.02);
    // counting counter
    const cp = E(seg(lt, .45, 2.5));
    const val = Math.round(cp * 100);
    g.save(); g.globalAlpha = clamp(seg(lt, .6, .95) * 1.6);
    g.font = '118px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = INK;
    g.fillText('$' + val + 'B', 540, 892);
    g.restore();
    label('ABOUT, IN THE UNITED STATES', 540, 978, seg(lt, 1.0, 1.4), 'center', GREY, 27);
    // bill stacks growing either side
    for (const sx of [225, 855]) {
      const n = Math.floor(cp * 6.999);
      for (let i = 0; i < 7; i++) {
        if (i > n) break;
        const y = 1218 - i * 32;
        g.save(); g.translate(sx + (i % 2 ? 7 : -7), y); g.rotate(i % 2 ? .02 : -.02);
        g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
        g.fillStyle = i % 2 ? GRASS : '#FFFFFF';
        g.beginPath(); g.roundRect(-125, -17, 250, 34, 8); g.fill(); g.stroke();
        g.fillStyle = YEL;
        g.beginPath(); g.rect(-22, -17, 44, 34); g.fill(); g.stroke();
        g.restore();
      }
    }
    // coin columns centre
    for (let c = 0; c < 3; c++) {
      const n = Math.floor(cp * (4 + c * 2));
      for (let i = 0; i < n; i++) {
        const y = 1218 - i * 26;
        g.save();
        g.strokeStyle = INK; g.lineWidth = 4;
        g.fillStyle = YEL;
        g.beginPath(); g.ellipse(445 + c * 95, y, 42, 15, 0, 0, 7); g.fill(); g.stroke();
        g.restore();
      }
    }
  } else if (idx === 6) {
    headline('HOAX OR', 448, 132, seg(lt, .02, .3));
    headline('NEAR MISS?', 572, 128, seg(lt, .15, .43));
    slip('WHICH WAS IT?', 540, 700, 40, seg(lt, .4, .8), -.02);
    const panels = [
      { x: 292, col: SKY, name: 'HOAX', sub: 'NOTHING HAPPENED' },
      { x: 788, col: PINK, name: 'NEAR MISS', sub: 'A CLOSE CALL' },
    ];
    panels.forEach((pn, i) => {
      const p = E(seg(lt, .55 + i * .25, 1.05 + i * .25));
      if (p <= 0) return;
      g.save(); g.globalAlpha = clamp(p * 1.6);
      g.translate(pn.x, 1035 + (1 - p) * 60);
      g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round';
      g.fillStyle = '#FFFFFF';
      g.beginPath(); g.roundRect(-205, -215, 410, 430, 18); g.fill(); g.stroke();
      g.fillStyle = pn.col;
      g.beginPath(); g.roundRect(-205, -215, 410, 84, 18); g.fill(); g.stroke();
      g.fillStyle = INK; g.font = '52px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(pn.name, 0, -170);
      g.restore();
      label(pn.sub, pn.x, 1205, seg(lt, 1.2 + i * .25, 1.6 + i * .25), 'center', INK, 26);
    });
    // left: party balloon (nothing happened, party anyway)
    const bp = seg(lt, 1.0, 1.5);
    if (bp > 0) {
      g.save(); g.globalAlpha = clamp(bp * 1.6);
      const by = 1022 + bob(t) * 5;
      g.strokeStyle = INK; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath();
      g.moveTo(292, by + 98);
      g.quadraticCurveTo(258, by + 140, 298, by + 172);
      g.stroke();
      g.fillStyle = YEL; g.lineJoin = 'round';
      g.beginPath(); g.ellipse(292, by, 88, 100, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = INK; g.font = '64px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('2000', 292, by);
      g.fillStyle = 'rgba(255,255,255,.85)';
      g.beginPath(); g.ellipse(258, by - 48, 22, 34, -.5, 0, 7); g.fill();
      g.restore();
    }
    // right: clock at 11:59
    const kp = seg(lt, 1.25, 1.75);
    if (kp > 0) {
      clockFace(788, 1018, 114, -0.09, -0.105, clamp(kp * 1.6));
      label('11:59 PM', 788, 1162, seg(lt, 1.7, 2.05), 'center', RED, 28);
    }
    vsChip(540, 1035, 54, seg(lt, 1.45, 1.8));
  } else if (idx === 7) {
    stepChip(6, seg(lt, 0, .4));
    headline('MIDNIGHT CAME', 448, 118, seg(lt, .05, .4));
    headline('LIGHTS STAYED ON', 572, 104, seg(lt, .2, .55));
    slip('THE FIX HAD WORKED', 540, 700, 40, seg(lt, .55, 1.0), -.02);
    // skyline with lit windows
    const sp = E(seg(lt, .7, 1.4));
    if (sp > 0) {
      const buildings = [
        [105, 190, 300], [245, 150, 215], [380, 200, 350], [545, 160, 260],
        [685, 195, 320], [835, 150, 230], [960, 170, 285],
      ];
      buildings.forEach(([x, w, h], bi) => {
        const top = 1258 - h * sp;
        g.save(); g.globalAlpha = clamp(sp * 1.6);
        g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
        g.fillStyle = bi % 2 ? '#ECE8DF' : '#FFFFFF';
        g.beginPath(); g.rect(x - w / 2, top, w, 1258 - top); g.fill(); g.stroke();
        g.fillStyle = YEL;
        const cols = Math.floor(w / 44), rows = Math.floor(h / 52);
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          if ((r * 7 + c * 3 + bi) % 4 === 0) continue;
          const wy = top + 34 + r * 52;
          if (wy > 1232) continue;
          g.beginPath(); g.roundRect(x - w / 2 + 18 + c * 44, wy, 24, 30, 4); g.fill();
        }
        g.restore();
      });
    }
    // clock striking twelve
    const kp = seg(lt, .9, 1.4);
    if (kp > 0) {
      const sweep = E(seg(lt, 1.2, 2.0));
      clockFace(272, 925, 132, lerp(-0.09, 0, sweep), lerp(-0.105, 0, sweep), clamp(kp * 1.6));
    }
    // plane still flying
    const pp = E(seg(lt, 1.1, 2.6));
    if (pp > 0) plane(lerp(600, 795, pp), 912 - pp * 18 + bob(t) * 4, 305, clamp(pp * 1.6), -.05);
    stamp('NOTHING BROKE', 620, 1128, 54, seg(lt, 2.35, 2.7), RED);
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
  add(3.9, 'whoosh', { g: .55 });
  add(5.0, 'pop', { g: .7, n: 2 }); add(5.25, 'pop', { g: .7, n: 4 });
  add(5.8, 'stamp', { g: .8 });
  for (let k = 0; k < 4; k++) add(8.3 + k * .22, 'tick', { g: .55, n: k });
  add(9.3, 'whoosh', { g: .65 }); add(9.75, 'stamp', { g: .8 });
  for (let k = 0; k < 3; k++) add(11.7 + k * .35, 'pop', { g: .65, n: k + 2 });
  for (let k = 0; k < 3; k++) add(12.6 + k * .3, 'tick', { g: .5, n: k + 3 });
  add(13.6, 'ding', { g: .6 });
  for (let k = 0; k < 5; k++) add(15.3 + k * .34, 'tick', { g: .5, n: k });
  for (let k = 0; k < 4; k++) add(16.05 + k * .35, 'pop', { g: .55, n: k + 4 });
  for (let k = 0; k < 6; k++) add(18.35 + k * .3, 'tick', { g: .55, n: k });
  add(20.25, 'stamp', { g: .85 }); add(20.5, 'ding', { g: .6 });
  add(21.55, 'ding', { g: .7 }); add(21.9, 'whoosh', { g: .55 }); add(22.6, 'pop', { g: .6, n: 3 });
  add(25.3, 'whoosh', { g: .6 }); add(26.0, 'chime', { g: .55 });
  add(27.2, 'stamp', { g: .9 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
