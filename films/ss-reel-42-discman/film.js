// The Sony Discman - Silicon Sagas Reel 42. Instruction Manual Art,
// Reel 39 template copied first, copy cleaned only. Generic stylised
// portable CD player artwork, plain typography, no logos/trade dress.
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
  { id: 'v1', t: 0.20, end: 2.75, text: 'Your Discman skipped if you walked too fast.' },
  { id: 'v2', t: 2.75, end: 6.90, text: 'Sony launched the first portable CD player, the D-50, in November 1984.' },
  { id: 'v3', t: 6.90, end: 10.80, text: 'It was about four CD cases thick, and the first one needed its own separate power.' },
  { id: 'v4', t: 10.80, end: 13.65, text: 'Bump it, and the laser lost its place. The song stuttered.' },
  { id: 'v5', t: 13.65, end: 17.55, text: 'Later, anti-skip memory read ahead, covering bumps while the laser recovered.' },
  { id: 'v6', t: 17.55, end: 21.15, text: 'But that buffer drained batteries faster, so many players even let you switch it off.' },
  { id: 'v7', t: 21.15, end: 23.20, text: 'Discman or Walkman?' },
  { id: 'v8', t: 23.20, end: 27.90, text: 'By 2000, Sony had renamed the Discman the CD Walkman.' },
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
  g.fillText('Sources: Wikipedia · Sony · V&A', 540, 318);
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
  const rot = t * 2.4;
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
function hookFrame(t, mode, p) {
  const tt = t > 15 ? t - 30 : t; // loop phase: frame 899 sits next to frame 0
  const wob = Math.sin(tt * 7) * 4;
  g.save(); g.strokeStyle = '#CFCBC2'; g.lineWidth = 3; g.setLineDash([3, 14]); g.lineCap = 'round';
  g.beginPath(); g.arc(540, 1025, 345, 0, 7); g.stroke(); g.restore();
  // walking motion lines either side, centre third
  g.save(); g.strokeStyle = GREY; g.lineWidth = 8; g.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const off = ((tt * 120 + i * 90) % 270 + 270) % 270;
    g.globalAlpha = .65 - off / 500;
    g.beginPath(); g.moveTo(120 + off * .35, 900 + i * 120); g.lineTo(215 + off * .35, 900 + i * 120); g.stroke();
    g.beginPath(); g.moveTo(865 - off * .35, 900 + i * 120); g.lineTo(960 - off * .35, 900 + i * 120); g.stroke();
  }
  g.restore();
  player(540 + wob, 1025 + bob(tt * 2) * 5, 540, tt, 1, Math.sin(tt * 7) * .018, 'CD PLAYER', 'TRACK 3', BLUE);
  note(215, 820 + bob(tt * 2) * 8, 52, .9, MAG);
  note(865, 820 + bob(tt * 2 + 1) * 8, 52, .9, TEAL);
  const hookText = hp => {
    headline('WALK SLOWLY', 438, 118, hp);
    headline('OR IT', 572, 128, hp);
    headline('SKIPS', 692, 140, hp);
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
    headline('NOV 1984', 448, 128, seg(lt, .05, .4));
    headline('FIRST PORTABLE CD', 572, 92, seg(lt, .2, .55));
    slip('SONY D-50 ARRIVES', 540, 700, 40, seg(lt, .55, 1.0), -.02);
    const p = E(seg(lt, .7, 1.3));
    if (p > 0) player(lerp(300, 405, p), 1035 + bob(t) * 3, 430, t, clamp(p * 1.6), 0, 'D-50', 'TRACK 1', BLUE);
    const dp = seg(lt, 1.3, 1.8);
    if (dp > 0) disc(815, 960 + (1 - E(dp)) * 40, 128, t, clamp(dp * 1.6), 'CD', '');
    label('CD LEAVES THE HI-FI RACK', 815, 1135, seg(lt, 1.9, 2.25), 'center', INK, 25);
    label('PORTABLE AT LAST', 405, 1252, seg(lt, 1.6, 1.95), 'center', GREY, 26);
    tickMark(815, 1215, 26, seg(lt, 2.5, 2.8), BLUE);
  } else if (idx === 2) {
    stepChip(2, seg(lt, 0, .4));
    headline('FOUR CASES', 448, 118, seg(lt, .05, .4));
    headline('THICK', 572, 128, seg(lt, .2, .55));
    slip('NO BATTERY INSIDE IT', 540, 700, 38, seg(lt, .55, 1.0), -.02);
    // stack of four jewel cases, left-centre
    for (let i = 0; i < 4; i++) {
      const p = seg(lt, .75 + i * .32, 1.1 + i * .32);
      if (p <= 0) continue;
      g.save(); g.globalAlpha = clamp(p * 1.6);
      g.translate(300, 1165 - i * 78 + (1 - E(p)) * 36); g.rotate(-.03 + i * .02);
      g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
      g.fillStyle = [SKY, PINK, YEL, GRASS][i];
      g.beginPath(); g.roundRect(-165, -34, 330, 68, 8); g.fill(); g.stroke();
      g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(-105, 0, 22, 0, 7); g.fill(); g.stroke();
      g.fillStyle = INK; g.font = '30px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('CD CASE ' + (i + 1), 35, 2);
      g.restore();
    }
    label('THE SIZE TARGET', 300, 1248, seg(lt, 2.2, 2.55), 'center', GREY, 26);
    const p = E(seg(lt, .9, 1.5));
    if (p > 0) player(lerp(860, 770, p), 1000 + bob(t) * 3, 395, t, clamp(p * 1.6), 0, 'D-50', 'TRACK 1', BLUE);
    // separate power: cable to battery sleeve
    const cp = seg(lt, 1.9, 2.4);
    if (cp > 0) {
      g.save(); g.globalAlpha = clamp(cp * 1.6);
      g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(770, 1160);
      g.bezierCurveTo(770, 1215, 660, 1190, 640, 1230); g.stroke();
      g.restore();
      battery(770, 1225, 200, .85, clamp(cp * 1.6), ORNG);
    }
    stamp('PLUG OR PACK', 770, 845, 36, seg(lt, 2.7, 3.05), RED);
  } else if (idx === 3) {
    stepChip(3, seg(lt, 0, .4));
    headline('BUMP IT,', 448, 128, seg(lt, .05, .4));
    headline('IT SKIPS', 572, 128, seg(lt, .2, .55));
    slip('THE LASER LOSES ITS PLACE', 540, 700, 36, seg(lt, .55, 1.0), -.02);
    const shake = lt > 1.15 && lt < 1.75 ? Math.sin(lt * 60) * 10 * (1.75 - lt) : 0;
    const p = E(seg(lt, .6, 1.1));
    if (p > 0) player(500 + shake, 1035, 470, t, clamp(p * 1.6), shake * .004, 'CD PLAYER', lt > 1.3 ? 'TRACK 3 --' : 'TRACK 3', RED);
    impact(830, 880, 78, seg(lt, 1.15, 1.4));
    note(205, 855, 50, clamp(seg(lt, .9, 1.2) * 1.6), MAG, lt > 1.35);
    note(875, 1115, 50, clamp(seg(lt, 1.5, 1.8) * 1.6), TEAL, true);
    label('SONG STUTTERS', 540, 1252, seg(lt, 1.9, 2.25), 'center', RED, 28);
  } else if (idx === 4) {
    stepChip(4, seg(lt, 0, .4));
    headline('ANTI-SKIP', 448, 128, seg(lt, .05, .4));
    headline('MEMORY', 572, 128, seg(lt, .2, .55));
    slip('IT READS SECONDS AHEAD', 540, 700, 38, seg(lt, .55, 1.0), -.02);
    const p = E(seg(lt, .6, 1.1));
    if (p > 0) player(430, 975 + bob(t) * 3, 400, t, clamp(p * 1.6), 0, 'CD PLAYER', 'TRACK 3', TEAL);
    impact(745, 845, 62, seg(lt, 1.9, 2.15));
    note(800, 1010 + bob(t * 2) * 7, 54, clamp(seg(lt, 1.2, 1.5) * 1.6), MAG);
    note(905, 1125 + bob(t * 2 + 1) * 7, 46, clamp(seg(lt, 1.5, 1.8) * 1.6), TEAL);
    label('MUSIC KEEPS PLAYING', 830, 1240, seg(lt, 2.4, 2.75), 'center', INK, 24);
    // buffer bar under player
    const bar = E(seg(lt, 1.1, 2.3));
    if (bar > 0) {
      g.save(); g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
      g.fillStyle = '#FFFFFF';
      g.beginPath(); g.roundRect(215, 1185, 430, 52, 12); g.fill(); g.stroke();
      g.fillStyle = GRASS;
      g.beginPath(); g.roundRect(223, 1193, 414 * bar, 36, 8); g.fill();
      g.fillStyle = INK; g.font = '28px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('BUFFER', 430, 1213);
      g.restore();
    }
  } else if (idx === 5) {
    stepChip(5, seg(lt, 0, .4));
    headline('BUFFER DRAINS', 448, 104, seg(lt, .05, .4));
    headline('BATTERIES', 572, 118, seg(lt, .2, .55));
    slip('SO YOU COULD SWITCH IT OFF', 540, 700, 36, seg(lt, .55, 1.0), -.02);
    const p = E(seg(lt, .6, 1.1));
    if (p > 0) player(360, 1015 + bob(t) * 3, 400, t, clamp(p * 1.6), 0, 'CD PLAYER', 'TRACK 3', ORNG);
    const drain = E(seg(lt, 1.2, 2.9));
    battery(790, 920, 330, Math.max(.08, .95 - drain * .87), clamp(seg(lt, 1.0, 1.3) * 1.6), drain > .65 ? RED : GRASS);
    label('BATTERY LIFE FALLS', 790, 1015, seg(lt, 1.7, 2.05), 'center', INK, 26);
    // ESP switch flipping off
    const sp = seg(lt, 2.2, 2.6);
    if (sp > 0) {
      g.save(); g.globalAlpha = clamp(sp * 1.6);
      g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round';
      g.fillStyle = '#FFFFFF';
      g.beginPath(); g.roundRect(645, 1085, 290, 110, 16); g.fill(); g.stroke();
      const knobX = lerp(855, 725, E(seg(lt, 2.55, 2.95)));
      g.fillStyle = RED;
      g.beginPath(); g.roundRect(knobX - 52, 1100, 104, 80, 12); g.fill(); g.stroke();
      g.fillStyle = INK; g.font = '36px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('ESP', 790, 1062);
      g.fillStyle = '#FFFFFF'; g.font = '32px ArchivoBlack';
      g.fillText(lt > 2.8 ? 'OFF' : 'ON', knobX, 1142);
      g.restore();
    }
    label('ANTI-SKIP SWITCH', 790, 1248, seg(lt, 2.9, 3.25), 'center', GREY, 26);
  } else if (idx === 6) {
    headline('DISCMAN OR', 438, 118, seg(lt, .02, .3));
    headline('WALKMAN?', 572, 128, seg(lt, .15, .43));
    const panels = [
      { x: 292, col: SKY, name: 'DISCMAN' },
      { x: 788, col: GRASS, name: 'WALKMAN' },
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
    if (lp > 0) player(292, 1065 + bob(t) * 3, 320, t, clamp(lp * 1.6), 0, 'CD', 'TRACK 3', BLUE);
    const rp = seg(lt, .55, .90);
    if (rp > 0) cassette(788, 1065 + bob(t + 1) * 3, 265, t, clamp(rp * 1.6));
    vsChip(540, 1035, 54, seg(lt, .68, .92));
  } else if (idx === 7) {
    stepChip(6, seg(lt, 0, .4));
    headline('BY 2000:', 448, 128, seg(lt, .05, .4));
    headline('CD WALKMAN', 572, 118, seg(lt, .2, .55));
    slip('SAME PLAYER, NEW NAME', 540, 700, 38, seg(lt, .55, 1.0), -.02);
    const p = E(seg(lt, .7, 1.3));
    const renamed = lt > 2.1;
    if (p > 0) player(540, 1020 + bob(t) * 3, 440, t, clamp(p * 1.6), 0, renamed ? 'CD WALKMAN' : 'DISCMAN', 'TRACK 3', BLUE);
    if (lt > 1.2 && lt < 2.1) stamp('DISCMAN', 540, 792, 40, seg(lt, 1.2, 1.5), RED);
    if (renamed) tickMark(540, 800, 30, seg(lt, 2.2, 2.55), BLUE);
    label('THE DISC OUTLIVED THE NAME', 540, 1252, seg(lt, 2.6, 2.95), 'center', INK, 26);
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
  for (let k = 0; k < 4; k++) add(5.3 + k * .3, 'tick', { g: .5, n: k });
  add(6.3, 'ding', { g: .55 });
  for (let k = 0; k < 4; k++) add(7.65 + k * .32, 'pop', { g: .6, n: k + 2 });
  add(9.6, 'stamp', { g: .8 }); add(10.2, 'ding', { g: .55 });
  add(11.95, 'stamp', { g: .85 });
  for (let k = 0; k < 3; k++) add(12.3 + k * .3, 'tick', { g: .5, n: k });
  add(13.3, 'chime', { g: .5 });
  add(14.5, 'whoosh', { g: .55 });
  for (let k = 0; k < 5; k++) add(14.75 + k * .28, 'tick', { g: .5, n: k });
  add(15.55, 'stamp', { g: .7 }); add(16.4, 'chime', { g: .55 });
  add(18.2, 'pop', { g: .6, n: 3 });
  for (let k = 0; k < 5; k++) add(18.75 + k * .34, 'tick', { g: .5, n: k });
  add(20.35, 'pop', { g: .65, n: 5 }); add(20.7, 'ding', { g: .55 });
  add(21.55, 'ding', { g: .7 }); add(21.95, 'whoosh', { g: .55 }); add(22.5, 'pop', { g: .6, n: 3 });
  add(24.4, 'stamp', { g: .8 });
  for (let k = 0; k < 4; k++) add(24.8 + k * .3, 'tick', { g: .5, n: k });
  add(26.2, 'chime', { g: .55 }); add(27.0, 'ding', { g: .65 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
