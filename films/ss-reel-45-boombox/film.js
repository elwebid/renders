// The boombox - Silicon Sagas Reel 45. Instruction Manual Art,
// Reel 42 template copied first, copy cleaned only. Generic stylised
// boombox artwork, plain typography, no logos/trade dress.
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
  { id: 'v1', t: 0.20, end: 2.75, text: 'Some cities banned boomboxes from public places.' },
  { id: 'v2', t: 2.75, end: 6.90, text: 'By the 1980s, the biggest boxes had grown to suitcase size.' },
  { id: 'v3', t: 6.90, end: 10.80, text: 'Louder bass meant bigger speakers, and ten D batteries to feed them.' },
  { id: 'v4', t: 10.80, end: 13.65, text: 'On one shoulder, it turned a tape into a street party.' },
  { id: 'v5', t: 13.65, end: 17.55, text: 'Two tape decks made copies. The radio recorded straight to cassette.' },
  { id: 'v6', t: 17.55, end: 21.15, text: 'That helped carry early hip hop far beyond one street.' },
  { id: 'v7', t: 21.15, end: 23.20, text: 'Shoulder or shelf?' },
  { id: 'v8', t: 23.20, end: 27.90, text: 'Headphones made music private. The boombox made it public.' },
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
  g.beginPath(); g.roundRect(330, 300, 420, 34, 8); g.fill(); g.stroke();
  g.font = '400 25px NotoSansMono'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = INK;
  g.fillText('Sources: Wikipedia · Bose', 540, 318);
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
// ---- generic portable CD player (no logos / trade dress) ----
function player(cx, cy, w, t, alpha = 1, tilt = 0, name = 'CD PLAYER', track = 'TRACK 3', col = BLUE) {
  const h = w * .92;
  g.save(); g.translate(cx, cy); g.rotate(tilt); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineJoin = 'round';
  g.fillStyle = 'rgba(60,55,40,.14)';
  g.beginPath(); g.ellipse(12, h * .53, w * .44, h * .055, 0, 0, 7); g.fill();
  g.fillStyle = SILVER; g.lineWidth = Math.max(5, w * .011);
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, w * .07); g.fill(); g.stroke();
  g.fillStyle = col;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h * .16, w * .07); g.fill(); g.stroke();
  g.fillRect(-w / 2, -h / 2 + h * .10, w, h * .06);
  g.strokeStyle = INK; g.beginPath(); g.moveTo(-w / 2, -h / 2 + h * .16); g.lineTo(w / 2, -h / 2 + h * .16); g.stroke();
  g.fillStyle = '#FFFFFF'; g.font = `${Math.round(w * .062)}px ArchivoBlack`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(name, 0, -h / 2 + h * .082);
  // lid window with spinning disc
  const r = w * .335, wy = h * .02;
  g.fillStyle = '#FFFFFF'; g.lineWidth = Math.max(4, w * .009);
  g.beginPath(); g.arc(0, wy, r, 0, 7); g.fill(); g.stroke();
  const rot = t * 1.1;
  const cols = [SKY, PINK, YEL, TEAL];
  g.globalAlpha = alpha * .85;
  cols.forEach((c, i) => {
    g.strokeStyle = c; g.lineWidth = r * .30;
    g.beginPath(); g.arc(0, wy, r * .72, rot + i * 1.57 + .25, rot + i * 1.57 + 1.05); g.stroke();
  });
  g.globalAlpha = alpha; g.strokeStyle = INK; g.lineWidth = Math.max(3, w * .007);
  g.beginPath(); g.arc(0, wy, r * .90, 0, 7); g.stroke();
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.arc(0, wy, r * .30, 0, 7); g.fill(); g.stroke();
  g.fillStyle = PAL.paper;
  g.beginPath(); g.arc(0, wy, r * .13, 0, 7); g.fill(); g.stroke();
  // display + buttons
  g.fillStyle = '#DFF3E4'; g.lineWidth = Math.max(3, w * .007);
  g.beginPath(); g.roundRect(-w * .30, h * .385, w * .34, h * .085, 8); g.fill(); g.stroke();
  g.fillStyle = INK; g.font = `${Math.round(w * .052)}px NotoSansMono`;
  g.fillText(track, -w * .13, h * .43);
  const btns = ['|<<', '>', '>>|'];
  btns.forEach((b, i) => {
    const bx = w * (.14 + i * .13);
    g.fillStyle = i === 1 ? YEL : '#FFFFFF';
    g.beginPath(); g.arc(bx, h * .428, w * .052, 0, 7); g.fill(); g.stroke();
    g.fillStyle = INK; g.font = `${Math.round(w * .042)}px ArchivoBlack`;
    g.fillText(b, bx, h * .432);
  });
  g.restore();
}
function cassette(cx, cy, w, t, alpha = 1) {
  const h = w * 1.28;
  g.save(); g.translate(cx, cy); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineJoin = 'round'; g.lineWidth = Math.max(5, w * .014);
  g.fillStyle = TEAL;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, w * .07); g.fill(); g.stroke();
  g.fillStyle = '#FFFFFF'; g.font = `${Math.round(w * .075)}px ArchivoBlack`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('CASSETTE', 0, -h * .40);
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.roundRect(-w * .38, -h * .28, w * .76, h * .34, 12); g.fill(); g.stroke();
  for (const dx of [-w * .19, w * .19]) {
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(dx, -h * .11, w * .115, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = INK; g.lineWidth = Math.max(3, w * .012); g.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      const a = t * 2 + k * 2.09;
      g.beginPath(); g.moveTo(dx, -h * .11);
      g.lineTo(dx + Math.cos(a) * w * .10, -h * .11 + Math.sin(a) * w * .10); g.stroke();
    }
    g.lineWidth = Math.max(5, w * .014);
  }
  g.fillStyle = YEL;
  g.beginPath(); g.arc(0, h * .22, w * .09, 0, 7); g.fill(); g.stroke();
  g.fillStyle = INK; g.font = `${Math.round(w * .07)}px ArchivoBlack`; g.fillText('>', 0, h * .225);
  g.restore();
}
function note(x, y, s, alpha, col = INK, broken = false) {
  g.save(); g.globalAlpha = alpha; g.strokeStyle = col; g.fillStyle = col;
  g.lineWidth = s * .14; g.lineCap = 'round';
  g.beginPath(); g.ellipse(x, y, s * .42, s * .30, -.35, 0, 7); g.fill();
  g.beginPath(); g.moveTo(x + s * .38, y - s * .08); g.lineTo(x + s * .38, y - s * 1.25); g.stroke();
  g.beginPath(); g.moveTo(x + s * .38, y - s * 1.25);
  g.quadraticCurveTo(x + s * .95, y - s * 1.05, x + s * .82, y - s * .55); g.stroke();
  if (broken) {
    g.strokeStyle = RED; g.lineWidth = s * .16;
    g.beginPath(); g.moveTo(x - s * .7, y - s * 1.35); g.lineTo(x + s * .9, y + s * .45); g.stroke();
  }
  g.restore();
}
function impact(x, y, r, p) {
  if (p <= 0) return;
  g.save(); g.globalAlpha = clamp(p * 1.6); g.fillStyle = YEL; g.strokeStyle = INK;
  g.lineWidth = 5; g.lineJoin = 'round';
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, rr = i % 2 ? r * .55 : r;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.closePath(); g.fill(); g.stroke();
  g.fillStyle = INK; g.font = `${Math.round(r * .62)}px ArchivoBlack`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', x, y + r * .04);
  g.restore();
}
function battery(x, y, w, frac, alpha, col = GRASS) {
  g.save(); g.globalAlpha = alpha; g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.roundRect(x - w / 2, y - w * .21, w, w * .42, 10); g.fill(); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.roundRect(x + w / 2, y - w * .10, w * .07, w * .20, 4); g.fill();
  if (frac > 0) {
    g.fillStyle = col;
    g.beginPath(); g.roundRect(x - w / 2 + 8, y - w * .21 + 8, (w - 16) * frac, w * .42 - 16, 6); g.fill();
  }
  g.restore();
}

// ---- generic boombox (no logos / trade dress) ----
function speaker(cx, cy, r, t, col) {
  const pulse = 1 + Math.sin(t * 9.4248 + cx) * .015;
  g.save(); g.translate(cx, cy); g.scale(pulse, pulse);
  g.strokeStyle = INK; g.lineJoin = 'round';
  g.fillStyle = '#FFFFFF'; g.lineWidth = Math.max(4, r * .07);
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.stroke();
  g.fillStyle = col;
  g.beginPath(); g.arc(0, 0, r * .78, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.arc(0, 0, r * .48, 0, 7); g.fill(); g.stroke();
  g.fillStyle = INK;
  g.beginPath(); g.arc(0, 0, r * .20, 0, 7); g.fill();
  g.strokeStyle = 'rgba(30,29,27,.35)'; g.lineWidth = Math.max(2, r * .035);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + t * .6283;
    g.beginPath();
    g.moveTo(Math.cos(a) * r * .55, Math.sin(a) * r * .55);
    g.lineTo(Math.cos(a) * r * .72, Math.sin(a) * r * .72); g.stroke();
  }
  g.restore();
}
function deck(cx, cy, w, t, labelText, col) {
  const h = w * .72;
  g.save(); g.translate(cx, cy);
  g.strokeStyle = INK; g.lineJoin = 'round'; g.lineWidth = Math.max(4, w * .025);
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 12); g.fill(); g.stroke();
  g.fillStyle = col;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h * .30, 12); g.fill(); g.stroke();
  g.fillRect(-w / 2, -h / 2 + h * .18, w, h * .12);
  g.strokeStyle = INK; g.beginPath(); g.moveTo(-w / 2, -h / 2 + h * .30); g.lineTo(w / 2, -h / 2 + h * .30); g.stroke();
  g.fillStyle = INK; g.font = `${Math.round(w * .13)}px ArchivoBlack`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(labelText, 0, -h / 2 + h * .16);
  for (const dx of [-w * .22, w * .22]) {
    g.fillStyle = '#FFFFFF'; g.lineWidth = Math.max(3, w * .02);
    g.beginPath(); g.arc(dx, h * .16, w * .14, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = INK; g.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      const a = t * 3.1416 + k * 2.09;
      g.beginPath(); g.moveTo(dx, h * .16);
      g.lineTo(dx + Math.cos(a) * w * .12, h * .16 + Math.sin(a) * w * .12); g.stroke();
    }
  }
  g.restore();
}
function boombox(cx, cy, w, t, alpha = 1, tilt = 0) {
  const h = w * .58;
  g.save(); g.translate(cx, cy); g.rotate(tilt); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round';
  // antenna
  g.lineWidth = Math.max(4, w * .008);
  g.beginPath(); g.moveTo(w * .30, -h * .48); g.lineTo(w * .52, -h * .92); g.stroke();
  g.fillStyle = RED; g.beginPath(); g.arc(w * .52, -h * .92, w * .016, 0, 7); g.fill(); g.stroke();
  // handle
  g.lineWidth = Math.max(7, w * .018);
  g.beginPath();
  g.moveTo(-w * .30, -h * .50); g.lineTo(-w * .30, -h * .68);
  g.lineTo(w * .30, -h * .68); g.lineTo(w * .30, -h * .50); g.stroke();
  // shadow + body
  g.fillStyle = 'rgba(60,55,40,.14)';
  g.beginPath(); g.ellipse(10, h * .55, w * .46, h * .07, 0, 0, 7); g.fill();
  g.fillStyle = SILVER; g.lineWidth = Math.max(5, w * .010);
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, w * .035); g.fill(); g.stroke();
  g.fillStyle = BLUE;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h * .15, w * .035); g.fill(); g.stroke();
  g.fillRect(-w / 2, -h / 2 + h * .09, w, h * .06);
  g.strokeStyle = INK; g.beginPath(); g.moveTo(-w / 2, -h / 2 + h * .15); g.lineTo(w / 2, -h / 2 + h * .15); g.stroke();
  g.fillStyle = '#FFFFFF'; g.font = `${Math.round(w * .052)}px ArchivoBlack`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('BOOMBOX', 0, -h / 2 + h * .078);
  // tuner strip
  g.fillStyle = '#DFF3E4'; g.lineWidth = Math.max(3, w * .006);
  g.beginPath(); g.roundRect(-w * .20, -h * .30, w * .40, h * .11, 8); g.fill(); g.stroke();
  g.strokeStyle = INK;
  for (let i = 0; i < 9; i++) {
    const x = -w * .17 + i * w * .0425;
    g.beginPath(); g.moveTo(x, -h * .28); g.lineTo(x, -h * .235); g.stroke();
  }
  const needle = -w * .15 + (.5 - .5 * Math.cos(t * .20944)) * w * .30;
  g.strokeStyle = RED; g.lineWidth = Math.max(3, w * .007);
  g.beginPath(); g.moveTo(needle, -h * .305); g.lineTo(needle, -h * .185); g.stroke();
  // speakers + tweeters
  speaker(-w * .355, h * .08, w * .125, t, TEAL);
  speaker(w * .355, h * .08, w * .125, t + .4, MAG);
  speaker(-w * .355, -h * .255, w * .045, t, YEL);
  speaker(w * .355, -h * .255, w * .045, t + .4, YEL);
  // twin decks
  deck(-w * .105, h * .10, w * .19, t, 'TAPE 1', SKY);
  deck(w * .105, h * .10, w * .19, t + .8, 'TAPE 2', PINK);
  // EQ sliders + buttons
  for (let i = 0; i < 5; i++) {
    const x = -w * .16 + i * w * .08;
    g.strokeStyle = INK; g.lineWidth = Math.max(3, w * .006);
    g.beginPath(); g.moveTo(x, h * .34); g.lineTo(x, h * .44); g.stroke();
    g.fillStyle = i === 2 ? YEL : '#FFFFFF';
    const yy = h * (.37 + .035 * Math.sin(t * 5.0265 + i * 1.4));
    g.beginPath(); g.roundRect(x - w * .022, yy - h * .022, w * .044, h * .044, 5); g.fill(); g.stroke();
  }
  g.restore();
}
function dCell(cx, cy, w, p, n) {
  if (p <= 0) return;
  const h = w * 1.55;
  g.save(); g.globalAlpha = clamp(p * 1.6);
  g.translate(cx, cy + (1 - E(p)) * 46);
  g.strokeStyle = INK; g.lineJoin = 'round'; g.lineWidth = 5;
  g.fillStyle = YEL;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 12); g.fill(); g.stroke();
  g.fillStyle = INK;
  g.beginPath(); g.roundRect(-w * .18, -h / 2 - 14, w * .36, 16, 5); g.fill();
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.roundRect(-w / 2, -h * .08, w, h * .42, 8); g.fill(); g.stroke();
  g.fillStyle = INK; g.font = `${Math.round(w * .52)}px ArchivoBlack`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('D', 0, h * .14);
  g.font = '26px NotoSansMono'; g.fillText(String(n), 0, -h * .32);
  g.restore();
}
function carrier(cx, cy, s, t, alpha = 1) {
  // faceless instruction-manual figure, boombox on shoulder (drawn by caller)
  g.save(); g.translate(cx, cy); g.scale(s, s); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineCap = 'round'; g.lineJoin = 'round';
  const step = Math.sin(t * 5);
  // legs
  g.lineWidth = 30;
  g.beginPath(); g.moveTo(0, 60); g.lineTo(-58 + step * 26, 205); g.lineTo(-72 + step * 34, 330); g.stroke();
  g.beginPath(); g.moveTo(0, 60); g.lineTo(62 - step * 26, 200); g.lineTo(88 - step * 30, 325); g.stroke();
  // shoes
  g.lineWidth = 20;
  g.beginPath(); g.moveTo(-72 + step * 34, 334); g.lineTo(-28 + step * 34, 334); g.stroke();
  g.beginPath(); g.moveTo(88 - step * 30, 329); g.lineTo(132 - step * 30, 329); g.stroke();
  // torso (teal shirt)
  g.fillStyle = TEAL; g.lineWidth = 6;
  g.beginPath();
  g.moveTo(-52, -150); g.lineTo(56, -142); g.lineTo(42, 72); g.lineTo(-40, 72);
  g.closePath(); g.fill(); g.stroke();
  // free arm swinging
  g.strokeStyle = INK; g.lineWidth = 26;
  g.beginPath(); g.moveTo(-46, -128); g.lineTo(-112 - step * 18, -18); g.lineTo(-96 - step * 26, 82); g.stroke();
  // raised arm to shoulder box
  g.beginPath(); g.moveTo(48, -130); g.lineTo(122, -196); g.lineTo(104, -286); g.stroke();
  // head
  g.fillStyle = '#FFFFFF'; g.lineWidth = 6;
  g.beginPath(); g.arc(6, -212, 52, 0, 7); g.fill(); g.stroke();
  g.fillStyle = INK;
  g.beginPath(); g.arc(6, -238, 52, Math.PI * 1.02, Math.PI * 1.98); g.fill();
  g.restore();
}
function headphones(cx, cy, w, t, alpha = 1) {
  g.save(); g.translate(cx, cy); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineCap = 'round'; g.lineJoin = 'round';
  g.lineWidth = w * .055;
  g.beginPath(); g.arc(0, 0, w * .42, Math.PI * 1.02, Math.PI * 1.98); g.stroke();
  for (const dx of [-w * .42, w * .42]) {
    g.fillStyle = dx < 0 ? TEAL : MAG; g.lineWidth = 6;
    g.beginPath(); g.roundRect(dx - w * .11, -w * .05, w * .22, w * .42, w * .08); g.fill(); g.stroke();
    g.fillStyle = '#FFFFFF';
    g.beginPath(); g.roundRect(dx - w * .055, w * .03, w * .11, w * .26, w * .05); g.fill(); g.stroke();
  }
  const bobY = Math.sin(t * 5) * 5;
  note(-w * .18, w * .22 + bobY, 44, .9, MAG);
  note(w * .20, w * .22 - bobY, 44, .9, TEAL);
  g.restore();
}
function arrow(x0, y0, x1, y1, p, col = RED) {
  if (p <= 0) return;
  g.save(); g.globalAlpha = clamp(p * 1.6);
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 9; g.lineCap = 'round';
  const mx = lerp(x0, x1, E(p)), my = lerp(y0, y1, E(p));
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(mx, my); g.stroke();
  const a = Math.atan2(y1 - y0, x1 - x0);
  g.beginPath();
  g.moveTo(mx, my);
  g.lineTo(mx - Math.cos(a - .45) * 34, my - Math.sin(a - .45) * 34);
  g.lineTo(mx - Math.cos(a + .45) * 34, my - Math.sin(a + .45) * 34);
  g.closePath(); g.fill();
  g.restore();
}
function hookFrame(t, mode, p) {
  const tt = t > 15 ? t - 30 : t;
  const wob = Math.sin(tt * 6.2832) * 1.2;
  g.save(); g.strokeStyle = '#CFCBC2'; g.lineWidth = 3; g.setLineDash([3, 14]); g.lineCap = 'round';
  g.beginPath(); g.arc(540, 1040, 360, 0, 7); g.stroke(); g.restore();
  boombox(540 + wob, 1028 + bob(tt * 2) * 1.5, 820, tt, 1, Math.sin(tt * 7) * .006);
  note(150, 830 + bob(tt * 2) * 5, 54, .92, MAG);
  note(930, 830 + bob(tt * 2 + 1) * 5, 54, .92, TEAL);
  // ban stamp present frame 1 (loop-clean), pulses early
  const pulse = (tt > .55 && tt < 1.15) ? seg(tt, .55, .8) * (1 - seg(tt, .9, 1.15)) : 0;
  g.save(); g.translate(540, 748); g.rotate(-.07); g.scale(1 + pulse * .12, 1 + pulse * .12);
  g.font = '44px ArchivoBlack';
  const w = g.measureText('NO LOUD MUSIC').width + 52;
  g.fillStyle = 'rgba(255,255,255,.92)'; g.strokeStyle = RED; g.lineWidth = 7;
  g.beginPath(); g.roundRect(-w / 2, -38, w, 76, 10); g.fill(); g.stroke();
  g.fillStyle = RED; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('NO LOUD MUSIC', 0, 3); g.restore();
  const hookText = hp => {
    headline('SOME CITIES', 420, 112, hp);
    headline('BANNED', 542, 132, hp);
    headline('THE BOOMBOX', 662, 112, hp);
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
    headline('SUITCASE', 448, 128, seg(lt, .05, .4));
    headline('SIZE', 572, 132, seg(lt, .2, .55));
    slip('BY THE 1980S', 540, 700, 42, seg(lt, .55, 1.0), -.02);
    // dashed suitcase footprint behind the box
    const fp = seg(lt, .8, 1.3);
    if (fp > 0) {
      g.save(); g.globalAlpha = clamp(fp * 1.4);
      g.strokeStyle = GREY; g.lineWidth = 5; g.setLineDash([16, 12]); g.lineJoin = 'round';
      g.beginPath(); g.roundRect(120, 885, 840, 385, 26); g.stroke();
      g.setLineDash([]);
      g.beginPath(); g.moveTo(430, 885); g.lineTo(430, 838); g.lineTo(650, 838); g.lineTo(650, 885); g.stroke();
      g.restore();
    }
    const p = E(seg(lt, .7, 1.3));
    if (p > 0) boombox(540, 1042 + bob(t) * 3, lerp(540, 780, p), t, clamp(p * 1.6));

  } else if (idx === 2) {
    stepChip(2, seg(lt, 0, .4));
    headline('TEN D', 448, 132, seg(lt, .05, .4));
    headline('BATTERIES', 572, 122, seg(lt, .2, .55));
    slip('TO FEED THE BASS', 540, 700, 42, seg(lt, .55, 1.0), -.02);
    const p = E(seg(lt, .6, 1.1));
    if (p > 0) boombox(540, 945 + bob(t) * 3, 540, t, clamp(p * 1.6));
    for (let i = 0; i < 10; i++) {
      dCell(112 + i * 95, 1188, 80, seg(lt, 1.15 + i * .16, 1.5 + i * .16), i + 1);
    }
    label('COUNT THEM: TEN', 540, 1128, seg(lt, 2.9, 3.25), 'center', RED, 28);
  } else if (idx === 3) {
    stepChip(3, seg(lt, 0, .4));
    headline('ON ONE', 448, 128, seg(lt, .05, .4));
    headline('SHOULDER', 572, 122, seg(lt, .2, .55));
    slip('A STREET PARTY', 540, 700, 42, seg(lt, .55, 1.0), -.02);
    // street line
    g.save(); g.strokeStyle = GREY; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(90, 1258); g.lineTo(990, 1258); g.stroke();
    g.setLineDash([34, 30]); g.lineWidth = 5;
    g.beginPath(); g.moveTo(90, 1290); g.lineTo(990, 1290); g.stroke();
    g.restore();
    const p = E(seg(lt, .55, 1.1));
    if (p > 0) {
      const cx = lerp(250, 320, p);
      carrier(cx, 975, .74, t, clamp(p * 1.6));
      boombox(cx + 305, 945, 540, t, clamp(p * 1.6), -.02);
    }
    note(905, 795 + bob(t * 2) * 7, 52, clamp(seg(lt, 1.2, 1.5) * 1.6), MAG);
    note(935, 1085 + bob(t * 2 + 1) * 7, 46, clamp(seg(lt, 1.5, 1.8) * 1.6), TEAL);
  } else if (idx === 4) {
    stepChip(4, seg(lt, 0, .4));
    headline('TWIN DECKS', 448, 118, seg(lt, .05, .4));
    headline('MADE COPIES', 572, 122, seg(lt, .2, .55));
    slip('RADIO TO CASSETTE', 540, 700, 42, seg(lt, .55, 1.0), -.02);
    const p = E(seg(lt, .6, 1.1));
    if (p > 0) boombox(540, 1048 + bob(t) * 3, 760, t, clamp(p * 1.6));
    arrow(462, 982, 618, 982, seg(lt, 1.5, 2.0), RED);
    label('COPY', 540, 1014, seg(lt, 1.9, 2.2), 'center', RED, 28);
    // radio waves into the box
    const rp = seg(lt, 2.3, 2.7);
    if (rp > 0) {
      g.save(); g.globalAlpha = clamp(rp * 1.6);
      g.strokeStyle = BLUE; g.lineWidth = 8; g.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        g.beginPath(); g.arc(128, 825, 30 + i * 34, -.7, .7); g.stroke();
      }
      g.restore();
      label('RADIO IN', 102, 945, seg(lt, 2.6, 2.9), 'center', BLUE, 22);
    }

  } else if (idx === 5) {
    stepChip(5, seg(lt, 0, .4));
    headline('IT CARRIED', 448, 118, seg(lt, .05, .4));
    headline('HIP HOP', 572, 132, seg(lt, .2, .55));
    slip('BEYOND ONE STREET', 540, 700, 42, seg(lt, .55, 1.0), -.02);
    const p = E(seg(lt, .6, 1.1));
    if (p > 0) boombox(540, 1022 + bob(t) * 3, 700, t, clamp(p * 1.6));
    // cassettes travelling outward
    const spots = [[185, 1182], [540, 1182], [895, 1182]];
    spots.forEach((sp, i) => {
      const cp = seg(lt, 1.4 + i * .45, 1.9 + i * .45);
      if (cp > 0) cassette(sp[0], sp[1] + (1 - E(cp)) * 50, 118, t + i, clamp(cp * 1.6));
    });
    arrow(370, 1115, 255, 1150, seg(lt, 1.3, 1.8), TEAL);
    arrow(710, 1115, 825, 1150, seg(lt, 2.2, 2.7), MAG);
    note(165, 835 + bob(t * 2) * 7, 50, clamp(seg(lt, 1.1, 1.4) * 1.6), MAG);
    note(915, 835 + bob(t * 2 + 1) * 7, 50, clamp(seg(lt, 1.4, 1.7) * 1.6), TEAL);
  } else if (idx === 6) {
    headline('SHOULDER OR', 438, 112, seg(lt, .02, .3));
    headline('SHELF?', 572, 132, seg(lt, .15, .43));
    const panels = [
      { x: 292, col: SKY, name: 'SHOULDER' },
      { x: 788, col: GRASS, name: 'SHELF' },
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
      g.fillStyle = INK; g.font = '46px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(pn.name, 0, -170);
      g.restore();
    });
    const lp = seg(lt, .42, .78);
    if (lp > 0) {
      carrier(238, 1145, .50, t, clamp(lp * 1.6));
      boombox(238 + 78, 992, 238, t, clamp(lp * 1.6), -.03);
    }
    const rp = seg(lt, .55, .90);
    if (rp > 0) {
      g.save(); g.globalAlpha = clamp(rp * 1.6);
      g.strokeStyle = INK; g.lineWidth = 8; g.lineCap = 'round';
      g.beginPath(); g.moveTo(625, 1135); g.lineTo(950, 1135); g.stroke();
      g.restore();
      boombox(788, 1040 + bob(t) * 2, 320, t, clamp(rp * 1.6));
    }
    vsChip(540, 1035, 54, seg(lt, .68, .92));
  } else if (idx === 7) {
    stepChip(6, seg(lt, 0, .4));
    headline('MUSIC WENT', 448, 118, seg(lt, .05, .4));
    headline('PRIVATE', 572, 132, seg(lt, .2, .55));
    slip('THE BOOMBOX MADE IT PUBLIC', 540, 700, 36, seg(lt, .55, 1.0), -.02);
    const p = E(seg(lt, .7, 1.3));
    if (p > 0) headphones(540, 985 + bob(t) * 4, 540, t, clamp(p * 1.6));
    const bp = seg(lt, 1.8, 2.3);
    if (bp > 0) boombox(540, 1152, 380, t, clamp(bp * 1.6) * .92);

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
  add(0.7, 'stamp', { g: .8 }); add(1.3, 'pop', { g: .6, n: 3 }); add(2.0, 'pop', { g: .6, n: 5 });
  add(3.6, 'whoosh', { g: .55 }); add(4.3, 'pop', { g: .6, n: 4 }); add(6.3, 'ding', { g: .55 });
  for (let k = 0; k < 10; k++) add(8.05 + k * .16, 'tick', { g: .5, n: k });
  add(10.2, 'ding', { g: .55 });
  add(11.6, 'pop', { g: .6, n: 2 }); add(12.1, 'pop', { g: .6, n: 4 }); add(12.6, 'pop', { g: .6, n: 6 });
  add(13.3, 'chime', { g: .5 });
  add(15.15, 'whoosh', { g: .55 }); add(16.0, 'ding', { g: .55 }); add(16.9, 'chirp', { g: .6 });
  add(18.6, 'pop', { g: .6, n: 3 }); add(19.5, 'pop', { g: .6, n: 5 }); add(20.4, 'pop', { g: .65, n: 7 });
  add(21.55, 'ding', { g: .7 }); add(21.95, 'whoosh', { g: .55 }); add(22.5, 'pop', { g: .6, n: 3 });
  add(24.4, 'pop', { g: .6, n: 4 }); add(25.6, 'stamp', { g: .7 }); add(26.6, 'chime', { g: .55 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
