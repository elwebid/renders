// The Game Boy - Silicon Sagas Reel 35. Instruction Manual Art: off-white
// paper, isometric line-art engine (engine/iso.js copied via Reel 32,
// Rule 2 native engine), white parts, safety yellow = the new part,
// step chips, dotted guides, leader lines, parts labels. Portrait
// 1080x1920, 30 s. Signature format: hook claim as big Anton text
// frame 1 at Reel 19-34 positions, object large, either/or question
// spoken and shown at 21.15 s before the payoff, series-promise end
// card morphing back into the hook frame. Generic handheld imagery
// only, plain typography, no logos or wordmarks (names in text only),
// stylised print art, never a real photo. Falling blocks are generic
// squares. Story: won without colour -> grey brick, four shades, no
// backlight -> rivals went colour -> colour drank power, six AA, a
// few hours -> four AA, up to thirty hours -> about $90, Tetris in
// the box -> Tetris or Super Mario Land? -> 118 million, the plain
// screen was the point -> end card -> loop.
import { PAL, dashed } from './engine/iso.js';
import { clamp, lerp, seg, E } from './ease.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 3.20, 7.05, 10.40, 14.35, 18.05, 21.15, 23.20, 27.90];
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 3.20, text: 'The Game Boy beat colour screens by having no colour at all.' },
  { id: 'v2', t: 3.20, end: 7.05, text: 'In 1989, Nintendo sold a grey brick with four shades and no backlight.' },
  { id: 'v3', t: 7.05, end: 10.40, text: 'Rivals from Atari and Sega soon offered bright colour screens.' },
  { id: 'v4', t: 10.40, end: 14.35, text: 'But colour drank power: six AA batteries lasted only a few hours.' },
  { id: 'v5', t: 14.35, end: 18.05, text: 'The Game Boy used four AA batteries and could run for up to thirty hours.' },
  { id: 'v6', t: 18.05, end: 21.15, text: 'It cost about ninety dollars, and Tetris came in the box.' },
  { id: 'v7', t: 21.15, end: 23.20, text: 'Tetris or Super Mario Land?' },
  { id: 'v8', t: 23.20, end: 27.90, text: 'Cheap, tough and long-lasting, the Game Boy family sold over one hundred eighteen million. The plain screen was the point.' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));
const g = document.getElementById('stage').getContext('2d');
const INK = PAL.ink, GREY = '#6B6862', YEL = '#F2C230', BLUE = PAL.blue, RED = PAL.red;
const SKY = '#BFE3F2', GRASS = '#8FCB7A', PINK = '#E58BB1', MAG = '#C13B78', TEAL = '#2FA8A0', ORNG = '#F08A2E';
const bob = t => Math.sin(Math.PI * t);
const fibres = [];
{ let s = 3535; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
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
  g.beginPath(); g.roundRect(330, 300, 420, 34, 8); g.fill(); g.stroke();
  g.font = '400 25px NotoSansMono'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = INK;
  g.fillText('Sources: Nintendo', 540, 318);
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
const SHADES = ['#D9E4C5', '#A8BE8E', '#5F7A4E', '#26351F'];
function fallingBlocks(x, y, w, h, t, cols) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const cell = w / 6;
  const stack = [[0,1],[1,1],[2,0],[3,1],[4,1],[5,0],[0,0],[1,0],[3,0],[4,0]];
  stack.forEach(([c, r], i) => {
    g.fillStyle = cols[i % cols.length]; g.strokeStyle = INK; g.lineWidth = 2.5;
    g.beginPath(); g.rect(x + c * cell + 2, y + h - (r + 1) * cell + 2, cell - 4, cell - 4); g.fill(); g.stroke();
  });
  const p = (t % 2) / 2, py = y - cell + p * (h - cell * 2.6);
  [[2,0],[3,0],[2,1],[3,1]].forEach(([c, r], i) => {
    g.fillStyle = cols[(i + 2) % cols.length]; g.strokeStyle = INK; g.lineWidth = 2.5;
    g.beginPath(); g.rect(x + c * cell + 2, py + r * cell + 2, cell - 4, cell - 4); g.fill(); g.stroke();
  });
  g.restore();
}
function handheld(cx, cy, w, t, alpha = 1, rot = 0, body = '#DCD9D0', colour = false) {
  const h = w * 1.62;
  g.save(); g.translate(cx, cy); g.rotate(rot); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineJoin = 'round';
  g.fillStyle = body; g.lineWidth = 7;
  g.beginPath();
  g.moveTo(-w / 2, -h / 2 + 18); g.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + 18, -h / 2);
  g.lineTo(w / 2 - 18, -h / 2); g.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + 18);
  g.lineTo(w / 2, h / 2 - w * .22); g.quadraticCurveTo(w / 2, h / 2, w / 2 - w * .24, h / 2);
  g.lineTo(-w / 2 + 18, h / 2); g.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - 18);
  g.closePath(); g.fill(); g.stroke();
  const sw = w * .72, sh = w * .64, sx = -sw / 2, sy = -h / 2 + w * .15;
  g.fillStyle = '#4A4A52'; g.lineWidth = 5;
  g.beginPath(); g.roundRect(sx - w * .045, sy - w * .045, sw + w * .09, sh + w * .09, 16); g.fill(); g.stroke();
  g.fillStyle = colour ? '#EAF6FF' : SHADES[0];
  g.beginPath(); g.rect(sx, sy, sw, sh); g.fill(); g.stroke();
  fallingBlocks(sx, sy, sw, sh, t, colour ? [RED, YEL, TEAL, BLUE, ORNG, MAG] : SHADES);
  g.strokeStyle = INK; g.lineWidth = 4;
  g.beginPath(); g.rect(sx, sy, sw, sh); g.stroke();
  g.fillStyle = RED; g.beginPath(); g.arc(sx - w * .10, sy + sh * .18, w * .022, 0, 7); g.fill();
  const dx = -w * .27, dy = h * .16, ds = w * .115;
  g.fillStyle = '#2B2B30'; g.lineWidth = 4;
  g.beginPath();
  g.rect(dx - ds / 2, dy - ds * 1.5, ds, ds * 3);
  g.rect(dx - ds * 1.5, dy - ds / 2, ds * 3, ds);
  g.fill(); g.stroke();
  g.fillStyle = '#55555E'; g.beginPath(); g.arc(dx, dy, ds * .30, 0, 7); g.fill();
  for (const [bx, by] of [[w * .20, h * .20], [w * .36, h * .13]]) {
    g.fillStyle = MAG; g.lineWidth = 4;
    g.beginPath(); g.arc(bx, by, w * .082, 0, 7); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.55)';
    g.beginPath(); g.ellipse(bx - w * .028, by - w * .032, w * .026, w * .018, -.6, 0, 7); g.fill();
  }
  g.fillStyle = '#9C988F';
  for (const px of [-w * .10, w * .08]) {
    g.save(); g.translate(px, h * .36); g.rotate(-.5);
    g.beginPath(); g.roundRect(-w * .075, -w * .026, w * .15, w * .052, w * .026); g.fill(); g.stroke();
    g.restore();
  }
  g.strokeStyle = GREY; g.lineWidth = 5; g.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.moveTo(w * .24 + i * w * .075, h * .44);
    g.lineTo(w * .31 + i * w * .075, h * .36);
    g.stroke();
  }
  g.restore();
  return { top: cy - h / 2, bottom: cy + h / 2 };
}
function rival(cx, cy, w, t, alpha = 1, rot = 0, body = '#2C66AC') {
  const h = w * .62;
  g.save(); g.translate(cx, cy); g.rotate(rot); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineJoin = 'round'; g.lineWidth = 6;
  g.fillStyle = body;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 34); g.fill(); g.stroke();
  const sw = w * .46, sh = h * .72, sx = -sw / 2, sy = -sh / 2;
  g.fillStyle = '#EAF6FF'; g.lineWidth = 4;
  g.beginPath(); g.rect(sx, sy, sw, sh); g.fill(); g.stroke();
  fallingBlocks(sx, sy, sw, sh, t + .7, [RED, YEL, TEAL, BLUE, ORNG, MAG]);
  g.strokeStyle = INK; g.beginPath(); g.rect(sx, sy, sw, sh); g.stroke();
  g.strokeStyle = YEL; g.lineWidth = 7; g.lineCap = 'round';
  for (const a of [-.9, -.45, 0, .45, .9]) {
    const gx = Math.sin(a) * w * .30, gy = -h / 2 - 8 - Math.cos(a) * 6;
    g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + Math.sin(a) * 12, gy - 13); g.stroke();
  }
  g.fillStyle = '#2B2B30';
  g.beginPath();
  g.rect(-w * .42, -12, 24, 72); g.rect(-w * .42 - 24, 12, 72, 24);
  g.fill();
  for (const [bx, by, c] of [[w * .36, -22, RED], [w * .44, 8, YEL], [w * .36, 38, TEAL]]) {
    g.fillStyle = c; g.lineWidth = 4;
    g.beginPath(); g.arc(bx, by, 21, 0, 7); g.fill(); g.stroke();
  }
  g.restore();
}
function battery(cx, cy, w, alpha = 1, rot = 0, level = 1, col = GRASS) {
  const h = w * 2.5;
  g.save(); g.translate(cx, cy); g.rotate(rot); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineJoin = 'round'; g.lineWidth = 5;
  g.fillStyle = '#CFCBC2';
  g.beginPath(); g.rect(-w * .18, -h / 2 - 12, w * .36, 14); g.fill(); g.stroke();
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 10); g.fill(); g.stroke();
  g.fillStyle = col;
  const fh = (h - 16) * clamp(level);
  if (fh > 4) { g.beginPath(); g.roundRect(-w / 2 + 8, h / 2 - 8 - fh, w - 16, fh, 6); g.fill(); }
  g.fillStyle = INK; g.font = `${Math.round(w * .52)}px ArchivoBlack`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('AA', 0, -h * .30);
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
  const cy = 1015 + bob(t) * 3;
  g.save(); g.strokeStyle = '#CFCBC2'; g.lineWidth = 3; g.setLineDash([3, 14]); g.lineCap = 'round';
  g.beginPath(); g.arc(540, 1020, 330, 0, 7); g.stroke(); g.restore();
  for (const [sx, col] of [[212, RED], [868, BLUE]]) {
    g.save(); g.translate(sx, 1010 + bob(t + sx) * 4); g.rotate(sx < 540 ? -.08 : .08);
    g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
    g.fillStyle = col;
    g.beginPath(); g.roundRect(-62, -62, 124, 124, 14); g.fill(); g.stroke();
    g.strokeStyle = RED; g.lineWidth = 11; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-72, 72); g.lineTo(72, -72); g.stroke();
    g.restore();
  }
  handheld(540, cy, 305, t, 1, -.04);
  const hookText = hp => {
    headline('IT WON', 438, 128, hp);
    headline('WITHOUT', 572, 128, hp);
    headline('COLOUR', 692, 128, hp);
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
    headline('GREY BRICK', 448, 128, seg(lt, .05, .4));
    headline('1989', 572, 128, seg(lt, .2, .55));
    slip('FOUR SHADES, NO BACKLIGHT', 540, 700, 38, seg(lt, .55, 1.0), -.02);
    const p = E(seg(lt, .7, 1.3));
    handheld(lerp(300, 375, p), 1015 + bob(t) * 3, 280, t, clamp(p * 1.6), -.03);
    SHADES.forEach((c, i) => {
      const sp = seg(lt, 1.3 + i * .28, 1.7 + i * .28);
      if (sp <= 0) return;
      const x = 640 + i * 96, y = 905;
      g.save(); g.globalAlpha = clamp(sp * 1.6); g.translate(x, y + (1 - E(sp)) * 40);
      g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
      g.fillStyle = c;
      g.beginPath(); g.roundRect(-40, -58, 80, 116, 10); g.fill(); g.stroke();
      g.fillStyle = i < 2 ? INK : '#FFFFFF'; g.font = '40px ArchivoBlack';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(i + 1), 0, 2); g.restore();
    });
    label('FOUR SHADES ONLY', 784, 1012, seg(lt, 2.4, 2.8), 'center', INK, 27);
    leader(620, 960, 500, 920, seg(lt, 2.2, 2.7));
    stamp('NO BACKLIGHT', 780, 1135, 44, seg(lt, 2.7, 3.05), RED);
  } else if (idx === 2) {
    stepChip(2, seg(lt, 0, .4));
    headline('RIVALS WENT', 448, 118, seg(lt, .05, .4));
    headline('COLOUR', 572, 128, seg(lt, .2, .55));
    slip('BRIGHT COLOUR SCREENS', 540, 700, 40, seg(lt, .55, 1.0), -.02);
    const p1 = E(seg(lt, .8, 1.4)), p2 = E(seg(lt, 1.15, 1.75));
    if (p1 > 0) rival(lerp(240, 395, p1), 890 + bob(t) * 3, 430, t, clamp(p1 * 1.6), -.05, '#2C66AC');
    label('ATARI', 395, 1007, seg(lt, 1.5, 1.9), 'center', '#FFFFFF', 27);
    if (p2 > 0) rival(lerp(840, 690, p2), 1125 + bob(t + 1) * 3, 430, t, clamp(p2 * 1.6), .05, '#2B2B30');
    label('SEGA', 690, 1242, seg(lt, 1.85, 2.25), 'center', '#FFFFFF', 27);
  } else if (idx === 3) {
    stepChip(3, seg(lt, 0, .4));
    headline('COLOUR DRANK', 448, 118, seg(lt, .05, .4));
    headline('POWER', 572, 128, seg(lt, .2, .55));
    slip('SIX AA, A FEW HOURS', 540, 700, 40, seg(lt, .55, 1.0), -.02);
    const drain = E(seg(lt, 1.2, 3.2));
    for (let i = 0; i < 6; i++) {
      const bp = seg(lt, .8 + i * .18, 1.2 + i * .18);
      if (bp <= 0) continue;
      battery(180 + i * 102, 945 + (1 - E(bp)) * 50, 72, clamp(bp * 1.6), 0,
        Math.max(.06, 1 - drain * .94), drain > .65 ? RED : ORNG);
    }
    label('SIX AA BATTERIES', 435, 1105, seg(lt, 1.9, 2.3), 'center', INK, 27);
    const cp = seg(lt, 1.4, 1.9);
    if (cp > 0) {
      const sweep = E(seg(lt, 1.8, 3.4));
      clockFace(880, 955, 118, lerp(0, Math.PI * .55, sweep), lerp(0, Math.PI * 6, sweep), clamp(cp * 1.6));
    }
    label('A FEW HOURS', 880, 1118, seg(lt, 2.2, 2.6), 'center', RED, 27);
    stamp('FLAT', 540, 1170, 48, seg(lt, 3.3, 3.65), RED);
  } else if (idx === 4) {
    stepChip(4, seg(lt, 0, .4));
    headline('FOUR AA', 448, 128, seg(lt, .05, .4));
    headline('30 HOURS', 572, 128, seg(lt, .2, .55));
    slip('UP TO THIRTY HOURS', 540, 700, 40, seg(lt, .55, 1.0), -.02);
    const p = E(seg(lt, .7, 1.3));
    handheld(lerp(300, 360, p), 1015 + bob(t) * 3, 270, t, clamp(p * 1.6), -.03);
    for (let i = 0; i < 4; i++) {
      const bp = seg(lt, 1.1 + i * .22, 1.5 + i * .22);
      if (bp <= 0) continue;
      battery(640 + i * 104, 900 + (1 - E(bp)) * 46, 76, clamp(bp * 1.6), 0, .96, GRASS);
    }
    label('FOUR AA BATTERIES', 796, 1048, seg(lt, 2.0, 2.4), 'center', INK, 27);
    const bar = E(seg(lt, 2.2, 3.2));
    if (bar > 0) {
      g.save();
      g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
      g.fillStyle = '#FFFFFF';
      g.beginPath(); g.roundRect(600, 1095, 392, 62, 12); g.fill(); g.stroke();
      g.fillStyle = GRASS;
      g.beginPath(); g.roundRect(608, 1103, 376 * bar, 46, 8); g.fill();
      g.fillStyle = INK; g.font = '36px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (bar > .55) g.fillText('STILL GOING', 796, 1128);
      g.restore();
    }
    tickMark(796, 1215, 34, seg(lt, 3.15, 3.5), BLUE);
  } else if (idx === 5) {
    stepChip(5, seg(lt, 0, .4));
    headline('ABOUT $90', 448, 128, seg(lt, .05, .4));
    headline('TETRIS INCLUDED', 572, 104, seg(lt, .2, .55));
    slip('IT CAME IN THE BOX', 540, 700, 40, seg(lt, .55, 1.0), -.02);
    const p = E(seg(lt, .75, 1.4));
    if (p > 0) {
      g.save(); g.globalAlpha = clamp(p * 1.6);
      g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round';
      g.fillStyle = '#E8D9B8';
      g.beginPath(); g.moveTo(230, 1010); g.lineTo(120, 900); g.lineTo(300, 855); g.lineTo(380, 970); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(850, 1010); g.lineTo(960, 900); g.lineTo(780, 855); g.lineTo(700, 970); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#F2E6C8';
      g.beginPath(); g.rect(230, 970, 620, 275); g.fill(); g.stroke();
      g.restore();
    }
    const hp = E(seg(lt, 1.1, 1.8));
    if (hp > 0) handheld(430, lerp(930, 985, hp), 215, t, clamp(hp * 1.6), -.06);
    const kp = E(seg(lt, 1.45, 2.1));
    if (kp > 0) {
      g.save(); g.globalAlpha = clamp(kp * 1.6); g.translate(715, lerp(920, 975, kp)); g.rotate(.05);
      g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
      g.fillStyle = '#FFFFFF';
      g.beginPath(); g.roundRect(-105, -150, 210, 300, 12); g.fill(); g.stroke();
      g.fillStyle = INK; g.font = '34px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('TETRIS', 0, -112);
      g.restore();
      fallingBlocks(640, 905, 150, 190, t, SHADES);
      g.save(); g.strokeStyle = INK; g.lineWidth = 4;
      g.beginPath(); g.rect(640, 905, 150, 190); g.stroke(); g.restore();
    }
    const tp = seg(lt, 2.0, 2.45);
    if (tp > 0) {
      g.save(); g.globalAlpha = clamp(tp * 1.6); g.translate(890, 800); g.rotate(.16);
      g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
      g.fillStyle = YEL;
      g.beginPath(); g.roundRect(-105, -58, 210, 116, 14); g.fill(); g.stroke();
      g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(-78, 0, 13, 0, 7); g.fill(); g.stroke();
      g.fillStyle = INK; g.font = '58px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('$90', 18, 3); g.restore();
    }
    label('HANDHELD + GAME, ONE BOX', 540, 1235, seg(lt, 2.5, 2.85), 'center', INK, 27);
  } else if (idx === 6) {
    headline('TETRIS OR', 438, 128, seg(lt, .02, .3));
    headline('SUPER MARIO', 572, 118, seg(lt, .15, .43));
    headline('LAND?', 692, 128, seg(lt, .28, .56));
    const panels = [
      { x: 292, col: SKY, name: 'TETRIS' },
      { x: 788, col: GRASS, name: 'MARIO LAND' },
    ];
    panels.forEach((pn, i) => {
      const p = E(seg(lt, .30 + i * .18, .75 + i * .18));
      if (p <= 0) return;
      g.save(); g.globalAlpha = clamp(p * 1.6);
      g.translate(pn.x, 1035 + (1 - p) * 60);
      g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round';
      g.fillStyle = '#FFFFFF';
      g.beginPath(); g.roundRect(-205, -215, 410, 430, 18); g.fill(); g.stroke();
      g.fillStyle = pn.col;
      g.beginPath(); g.roundRect(-205, -215, 410, 84, 18); g.fill(); g.stroke();
      g.fillStyle = INK; g.font = '50px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(pn.name, 0, -170);
      g.restore();
    });
    const bp = seg(lt, .55, .95);
    if (bp > 0) {
      g.save(); g.globalAlpha = clamp(bp * 1.6);
      g.fillStyle = SHADES[0]; g.strokeStyle = INK; g.lineWidth = 4;
      g.beginPath(); g.rect(192, 905, 200, 270); g.fill(); g.stroke();
      g.restore();
      fallingBlocks(192, 905, 200, 270, t, SHADES);
      g.save(); g.strokeStyle = INK; g.lineWidth = 4;
      g.beginPath(); g.rect(192, 905, 200, 270); g.stroke(); g.restore();
    }
    const pp = seg(lt, .70, 1.10);
    if (pp > 0) {
      g.save(); g.globalAlpha = clamp(pp * 1.6);
      g.beginPath(); g.rect(608, 905, 360, 270); g.clip();
      g.fillStyle = SKY; g.fillRect(608, 905, 360, 270);
      g.fillStyle = GRASS;
      g.beginPath(); g.ellipse(690, 1185, 150, 90, 0, Math.PI, 0); g.fill();
      g.beginPath(); g.ellipse(910, 1195, 130, 70, 0, Math.PI, 0); g.fill();
      g.fillStyle = '#B5651D'; g.fillRect(608, 1145, 360, 30);
      g.strokeStyle = INK; g.lineWidth = 4; g.lineJoin = 'round';
      g.fillStyle = '#2E9E4F';
      g.beginPath(); g.rect(845, 1035, 78, 112); g.fill(); g.stroke();
      g.beginPath(); g.rect(832, 1005, 104, 36); g.fill(); g.stroke();
      const coinY = 965 + bob(t * 2) * 5;
      g.fillStyle = YEL;
      g.beginPath(); g.ellipse(765, coinY, 24, 32, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = INK; g.font = '34px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('$', 765, coinY + 2);
      const jy = 1035 - Math.abs(Math.sin(Math.PI * t)) * 46;
      g.strokeStyle = INK; g.lineWidth = 11; g.lineCap = 'round';
      g.beginPath();
      g.moveTo(720, jy); g.lineTo(720, jy + 38);
      g.moveTo(720, jy + 38); g.lineTo(700, jy + 74);
      g.moveTo(720, jy + 38); g.lineTo(744, jy + 68);
      g.moveTo(720, jy + 10); g.lineTo(692, jy - 12);
      g.moveTo(720, jy + 10); g.lineTo(750, jy - 6);
      g.stroke();
      g.fillStyle = RED; g.lineWidth = 4;
      g.beginPath(); g.arc(720, jy - 24, 21, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.roundRect(698, jy - 48, 46, 15, 7); g.fill(); g.stroke();
      g.restore();
      g.save(); g.strokeStyle = INK; g.lineWidth = 4;
      g.beginPath(); g.rect(608, 905, 360, 270); g.stroke(); g.restore();
    }
    vsChip(540, 1035, 54, seg(lt, .95, 1.25));
  } else if (idx === 7) {
    stepChip(6, seg(lt, 0, .4));
    headline('PLAIN SCREEN', 448, 118, seg(lt, .05, .4));
    headline('WAS THE POINT', 572, 118, seg(lt, .2, .55));
    slip('CHEAP, TOUGH, LONG-LASTING', 540, 700, 36, seg(lt, .55, 1.0), -.02);
    const p = E(seg(lt, .7, 1.3));
    handheld(lerp(280, 345, p), 1015 + bob(t) * 3, 265, t, clamp(p * 1.6), -.03);
    const cp = E(seg(lt, 1.2, 3.1));
    const val = Math.round(cp * 118);
    g.save(); g.globalAlpha = clamp(seg(lt, 1.3, 1.7) * 1.6);
    g.font = '112px ArchivoBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = INK;
    g.fillText(val + 'M', 760, 915);
    g.restore();
    label('GAME BOY FAMILY SOLD', 760, 1005, seg(lt, 1.8, 2.2), 'center', GREY, 27);
    const fp = seg(lt, 2.4, 3.0);
    if (fp > 0) {
      handheld(625, 1145, 105, t, clamp(fp * 1.6), -.05, '#DCD9D0', false);
      handheld(760, 1145, 105, t, clamp(fp * 1.6), 0, '#7FB2E5', true);
      handheld(895, 1145, 105, t, clamp(fp * 1.6), .05, '#F2C230', true);
    }
    tickMark(345, 1240, 30, seg(lt, 3.4, 3.75), BLUE);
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
  for (let k = 0; k < 4; k++) add(4.55 + k * .28, 'tick', { g: .55, n: k });
  add(6.0, 'stamp', { g: .8 });
  add(7.9, 'whoosh', { g: .6 }); add(8.3, 'pop', { g: .65, n: 4 }); add(8.9, 'ding', { g: .55 });
  for (let k = 0; k < 6; k++) add(11.25 + k * .18, 'tick', { g: .5, n: k });
  add(13.4, 'whoosh', { g: .55 }); add(13.85, 'stamp', { g: .85 });
  for (let k = 0; k < 4; k++) add(15.5 + k * .22, 'pop', { g: .6, n: k + 2 });
  add(16.9, 'chirp', { g: .6 }); add(17.6, 'ding', { g: .6 });
  add(18.9, 'whoosh', { g: .6 }); add(19.6, 'pop', { g: .65, n: 3 }); add(20.15, 'ding', { g: .6 });
  add(21.55, 'ding', { g: .7 }); add(21.95, 'whoosh', { g: .55 }); add(22.5, 'pop', { g: .6, n: 3 });
  for (let k = 0; k < 6; k++) add(24.5 + k * .3, 'tick', { g: .55, n: k });
  add(26.3, 'chime', { g: .55 }); add(27.1, 'ding', { g: .65 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
