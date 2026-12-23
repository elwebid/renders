// VHS vs Betamax — Silicon Sagas Reel 26. Instruction Manual Art:
// off-white paper, isometric line-art engine (engine/iso.js copied from
// the style demo, Rule 2 native engine), white parts, safety yellow =
// the new part, step chips, dotted guides, leader lines, parts labels.
// Portrait 1080x1920, 30 s. Signature format (2026-12-19 review): hook
// claim as big Anton text frame 1 at Reel 19-25 positions, objects
// large, either/or question spoken and shown at 21.15 s before the
// payoff, series-promise end card morphing back into the hook frame.
// Generic tapes/players only; VHS/Betamax/Sony/JVC/RCA appear as plain
// typography, never as logos or wordmarks.
// Story: worse for longer -> Betamax 1975 sharper, one hour -> a film
// did not fit -> VHS two hours, RCA four -> JVC let rivals build,
// machines cheaper -> rental shelves -> question -> 1988 Sony sells
// VHS, the longer tape won -> end card -> loop home.
import { PAL, dashed } from './engine/iso.js';
import { clamp, lerp, seg, E } from './ease.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 2.10, 6.62, 9.38, 13.88, 17.71, 21.15, 23.05, 27.90];
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 2.10, text: 'VHS won by being worse for longer.' },
  { id: 'v2', t: 2.10, end: 6.62, text: "Sony's Betamax arrived in 1975 with the sharper picture, but its tape stopped after one hour." },
  { id: 'v3', t: 6.62, end: 9.38, text: 'That was fine for a TV show. A whole film did not fit.' },
  { id: 'v4', t: 9.38, end: 13.88, text: "JVC's VHS arrived a year later holding two hours. RCA then stretched it to four." },
  { id: 'v5', t: 13.88, end: 17.71, text: 'JVC also let rival companies build VHS players, so the machines got cheaper.' },
  { id: 'v6', t: 17.71, end: 21.15, text: 'Rental shops stocked more VHS films, and shoppers followed the shelves.' },
  { id: 'v7', t: 21.15, end: 23.05, text: 'Team VHS or team Betamax?' },
  { id: 'v8', t: 23.05, end: 27.90, text: 'In 1988, even Sony started selling VHS. The sharper tape lost to the longer one.' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));
const g = document.getElementById('stage').getContext('2d');
const INK = PAL.ink, GREY = '#6B6862', YEL = '#F2C230', BLUE = PAL.blue, RED = PAL.red;
const SKY = '#BFE3F2', GRASS = '#8FCB7A';
const bob = t => Math.sin(Math.PI * t);
const fibres = [];
{ let s = 2626; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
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
function tape(cx, cy, w, o = {}) {
  const { name = 'VHS', col = YEL, rot = 0, reel = 0, alpha = 1, sub = '' } = o;
  const h = w * .56;
  g.save(); g.translate(cx, cy); g.rotate(rot); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineWidth = Math.max(4, w * .013); g.lineJoin = 'round';
  g.fillStyle = '#ECE8DF';
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h * .16, w * .03); g.fill(); g.stroke();
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.roundRect(-w / 2, -h / 2 + h * .13, w, h * .87, w * .03); g.fill(); g.stroke();
  g.fillStyle = col;
  g.beginPath(); g.rect(-w / 2, -h / 2 + h * .13, w, h * .24); g.fill();
  g.beginPath(); g.moveTo(-w / 2, -h / 2 + h * .37); g.lineTo(w / 2, -h / 2 + h * .37); g.stroke();
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${Math.round(w * .115)}px ArchivoBlack`;
  g.fillText(name, 0, -h / 2 + h * .255);
  const ww = w * .72, wh = h * .34, wy = h * .02;
  g.fillStyle = '#EDF6FA';
  g.beginPath(); g.roundRect(-ww / 2, wy - wh / 2, ww, wh, wh * .32); g.fill(); g.stroke();
  for (const sgn of [-1, 1]) {
    const rx = sgn * ww * .27, rr = wh * .40;
    g.fillStyle = '#FFFFFF';
    g.beginPath(); g.arc(rx, wy, rr, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = INK; g.lineWidth = Math.max(3, w * .01); g.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      const a = reel * sgn + k * 2.094;
      g.beginPath(); g.moveTo(rx, wy);
      g.lineTo(rx + Math.cos(a) * rr * .82, wy + Math.sin(a) * rr * .82); g.stroke();
    }
    g.fillStyle = INK; g.beginPath(); g.arc(rx, wy, rr * .2, 0, 7); g.fill();
    g.lineWidth = Math.max(4, w * .013);
  }
  g.strokeStyle = GREY; g.lineWidth = Math.max(2.5, w * .008);
  g.beginPath(); g.moveTo(-ww * .27, wy - wh * .30); g.lineTo(ww * .27, wy - wh * .30); g.stroke();
  g.fillStyle = '#ECE8DF'; g.strokeStyle = INK; g.lineWidth = Math.max(3, w * .009);
  for (const nx of [-.34, -.12, .12, .34]) {
    g.beginPath(); g.roundRect(w * nx - w * .045, h / 2 - h * .13, w * .09, h * .09, 4); g.fill(); g.stroke();
  }
  for (const [sx, sy] of [[-.46, .40], [.46, .40]]) {
    g.beginPath(); g.arc(w * sx, h * sy, w * .018, 0, 7); g.fill(); g.stroke();
  }
  if (sub) {
    g.fillStyle = GREY; g.font = `400 ${Math.round(w * .062)}px NotoSansMono`;
    g.fillText(sub, 0, h * .285);
  }
  g.restore();
  return { top: cy - h / 2, bottom: cy + h / 2, h, w };
}
function player(cx, cy, w, o = {}) {
  const { name = 'VHS', col = YEL, alpha = 1, slotTape = 0, clockTxt = '12:00' } = o;
  const h = w * .34;
  g.save(); g.translate(cx, cy); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineWidth = Math.max(4, w * .011); g.lineJoin = 'round';
  g.fillStyle = '#ECE8DF';
  g.beginPath();
  g.moveTo(-w / 2, -h / 2); g.lineTo(-w / 2 + w * .07, -h / 2 - w * .055);
  g.lineTo(w / 2 + w * .07, -h / 2 - w * .055); g.lineTo(w / 2, -h / 2);
  g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#DCD7CC';
  g.beginPath();
  g.moveTo(w / 2, -h / 2); g.lineTo(w / 2 + w * .07, -h / 2 - w * .055);
  g.lineTo(w / 2 + w * .07, h / 2 - w * .055); g.lineTo(w / 2, h / 2);
  g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, w * .025); g.fill(); g.stroke();
  const dw = w * .52, dh = h * .62;
  g.fillStyle = '#F7F4EC';
  g.beginPath(); g.roundRect(-w / 2 + w * .05, -dh / 2, dw, dh, 10); g.fill(); g.stroke();
  if (slotTape > 0) {
    tape(-w / 2 + w * .05 + dw / 2, lerp(-dh * .95, 0, E(slotTape)), dw * .92,
      { name, col, reel: slotTape * 4 });
    g.strokeStyle = INK; g.lineWidth = Math.max(4, w * .011);
    g.beginPath(); g.roundRect(-w / 2 + w * .05, -dh / 2, dw, dh, 10); g.stroke();
  } else {
    g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `${Math.round(w * .075)}px ArchivoBlack`;
    g.fillText(name, -w / 2 + w * .05 + dw / 2, 2);
  }
  g.fillStyle = INK;
  g.beginPath(); g.roundRect(w * .16, -h * .30, w * .20, h * .34, 8); g.fill();
  g.fillStyle = '#7FE3A8'; g.font = `400 ${Math.round(w * .062)}px NotoSansMono`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(clockTxt, w * .26, -h * .125);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = i === 0 ? RED : '#ECE8DF'; g.strokeStyle = INK; g.lineWidth = Math.max(3, w * .008);
    g.beginPath(); g.arc(w * .185 + i * w * .075, h * .26, w * .026, 0, 7); g.fill(); g.stroke();
  }
  g.restore();
  return { top: cy - h / 2 - w * .055, bottom: cy + h / 2, h };
}
function tv(cx, cy, w, o = {}) {
  const { sharp = true, alpha = 1, film = false } = o;
  const h = w * .78;
  g.save(); g.translate(cx, cy); g.globalAlpha = alpha;
  g.strokeStyle = INK; g.lineWidth = Math.max(4, w * .013); g.lineJoin = 'round';
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, w * .05); g.fill(); g.stroke();
  const sw = w * .82, sh = h * .76;
  g.save(); g.beginPath(); g.roundRect(-sw / 2, -sh / 2 - h * .04, sw, sh, 12); g.clip();
  if (film) {
    g.fillStyle = SKY; g.fillRect(-sw / 2, -sh / 2 - h * .04, sw, sh * .62);
    g.fillStyle = YEL; g.beginPath(); g.arc(sw * .28, -sh * .22, sw * .11, 0, 7); g.fill();
    g.fillStyle = GRASS;
    g.beginPath(); g.moveTo(-sw / 2, sh / 2);
    g.quadraticCurveTo(-sw * .1, -sh * .02, sw * .22, sh * .26);
    g.quadraticCurveTo(sw * .4, sh * .1, sw / 2, sh * .3);
    g.lineTo(sw / 2, sh / 2); g.closePath(); g.fill();
    g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 3.5;
    g.beginPath(); g.rect(-sw * .34, sh * .08, sw * .24, sw * .2); g.fill(); g.stroke();
    g.fillStyle = RED;
    g.beginPath(); g.moveTo(-sw * .37, sh * .08); g.lineTo(-sw * .22, -sh * .1);
    g.lineTo(-sw * .07, sh * .08); g.closePath(); g.fill(); g.stroke();
  } else {
    const bars = ['#F2C230', '#BFE3F2', '#8FCB7A', '#E58BB1', '#D23A2E', '#2C66AC', '#FFFFFF'];
    bars.forEach((c, i) => { g.fillStyle = c; g.fillRect(-sw / 2 + i * sw / 7, -sh / 2 - h * .04, sw / 7 + 1, sh * .68); });
    g.fillStyle = '#FFFFFF'; g.fillRect(-sw / 2, sh * .24, sw, sh * .3);
    g.fillStyle = INK; g.beginPath(); g.arc(0, sh * .02, sh * .17, 0, 7); g.fill();
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(0, sh * .02, sh * .1, 0, 7); g.fill();
    if (!sharp) { g.fillStyle = 'rgba(244,241,234,.45)'; g.fillRect(-sw / 2, -sh / 2 - h * .04, sw, sh); }
  }
  g.restore();
  g.strokeStyle = INK;
  g.beginPath(); g.roundRect(-sw / 2, -sh / 2 - h * .04, sw, sh, 12); g.stroke();
  for (const kx of [-.3, .3]) {
    g.fillStyle = '#ECE8DF';
    g.beginPath(); g.arc(w * kx, h * .42, w * .035, 0, 7); g.fill(); g.stroke();
  }
  g.lineWidth = Math.max(4, w * .014); g.lineCap = 'round';
  g.beginPath(); g.moveTo(-w * .3, h / 2); g.lineTo(-w * .34, h / 2 + w * .07);
  g.moveTo(w * .3, h / 2); g.lineTo(w * .34, h / 2 + w * .07); g.stroke();
  g.restore();
  return { top: cy - h / 2, bottom: cy + h / 2 + w * .07, h };
}
function hourBar(x, y, w, hours, maxH, p, col, name) {
  if (p <= 0) return;
  g.save(); g.globalAlpha = clamp(p * 1.6);
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 4;
  g.beginPath(); g.roundRect(x, y - 26, w, 52, 26); g.fill(); g.stroke();
  const fw = Math.max(0, (w - 12) * (hours / maxH) * E(p));
  if (fw > 8) {
    g.fillStyle = col;
    g.beginPath(); g.roundRect(x + 6, y - 20, fw, 40, 20); g.fill();
  }
  g.fillStyle = INK; g.font = '700 34px Archivo'; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText(name, x + w + 26, y + 2);
  g.restore();
}
function drawCue(t) {
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 3;
  g.beginPath(); g.roundRect(170, 300, 740, 34, 8); g.fill(); g.stroke();
  g.font = '400 25px NotoSansMono'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = INK;
  g.fillText('Sources: Sony · JVC histories', 540, 318);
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
function hookFrame(t, mode, p) {
  const reel = 2 * Math.PI * t / 5;
  const cy = 1010 + bob(t) * 3;
  g.save(); g.strokeStyle = '#CFCBC2'; g.lineWidth = 3; g.setLineDash([3, 14]); g.lineCap = 'round';
  g.beginPath(); g.arc(540, 1035, 330, 0, 7); g.stroke(); g.restore();
  tape(300, cy + 42, 440, { name: 'BETAMAX', col: SKY, rot: -.045, reel, sub: '1 HOUR' });
  tape(720, cy - 32, 540, { name: 'VHS', col: YEL, rot: .035, reel: -reel, sub: '2 HOURS' });
  label('SHARPER', 300, cy + 215, 1, 'center', BLUE, 28);
  label('LONGER', 720, cy + 185, 1, 'center', INK, 28);
  const hookText = hp => {
    headline('VHS WON BY', 438, 128, hp);
    headline('BEING WORSE', 572, 128, hp);
    headline('FOR LONGER', 692, 128, hp);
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
    headline('BETAMAX, 1975', 458, 124, seg(lt, .05, .45));
    slip('SONY · THE SHARPER PICTURE', 540, 612, 38, seg(lt, .5, .95), -.02);
    const p = E(seg(lt, .7, 1.5));
    tape(lerp(240, 315, p), 905 + bob(t) * 3, 430,
      { name: 'BETAMAX', col: SKY, reel: t * 1.4, sub: 'SONY' });
    tv(760, 895, 400, { sharp: true, alpha: clamp(seg(lt, .9, 1.5) * 1.6) });
    label('SHARP TEST CARD', 760, 1135, seg(lt, 1.6, 2.0), 'center', GREY, 27);
    hourBar(150, 1175, 560, 1, 4, seg(lt, 2.6, 3.6), SKY, '1 HOUR');
    label('THEN THE TAPE STOPPED', 430, 1245, seg(lt, 3.7, 4.1), 'center', RED, 28);
    crossMark(950, 1175, 32, seg(lt, 3.8, 4.15));
  } else if (idx === 2) {
    stepChip(2, seg(lt, 0, .4));
    headline('A FILM DID', 448, 128, seg(lt, .05, .4));
    headline('NOT FIT', 572, 128, seg(lt, .2, .55));
    slip('FINE FOR A TV SHOW', 540, 700, 38, seg(lt, .55, 1.0), -.02);
    tv(255, 940, 330, { film: true, alpha: clamp(seg(lt, .8, 1.4) * 1.6) });
    tickMark(255, 1155, 40, seg(lt, 1.3, 1.65));
    label('ONE SHOW', 255, 1242, seg(lt, 1.4, 1.8), 'center', GREY, 27);
    const fp = E(seg(lt, 1.2, 2.2));
    tape(735, 1095, 440, { name: 'BETAMAX', col: SKY, reel: t * 1.2 });
    if (fp > 0) {
      g.save(); g.globalAlpha = clamp(fp * 1.6);
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const u = i / 24 * fp;
        pts.push([735 + Math.sin(u * 2.6) * 150 - u * 60, 985 - u * 235]);
      }
      g.strokeStyle = INK; g.lineWidth = 64; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
      g.strokeStyle = '#FFFFFF'; g.lineWidth = 52;
      g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
      for (let i = 0; i < 5; i++) {
        const u = (i + .5) / 5 * fp;
        const x = 735 + Math.sin(u * 2.6) * 150 - u * 60, y = 985 - u * 235;
        g.save(); g.translate(x, y); g.rotate(Math.cos(u * 2.6) * .5);
        g.fillStyle = [SKY, YEL, GRASS, '#E58BB1', SKY][i]; g.strokeStyle = INK; g.lineWidth = 3.5;
        g.beginPath(); g.rect(-21, -17, 42, 34); g.fill(); g.stroke();
        g.restore();
      }
      g.restore();
    }
    crossMark(905, 800, 42, seg(lt, 2.1, 2.45));
    label('A WHOLE FILM', 735, 1242, seg(lt, 2.2, 2.55), 'center', RED, 27);
  } else if (idx === 3) {
    stepChip(3, seg(lt, 0, .4));
    headline('VHS HELD', 448, 128, seg(lt, .05, .4));
    headline('TWO HOURS', 572, 128, seg(lt, .2, .55));
    slip('JVC, A YEAR LATER', 540, 700, 38, seg(lt, .55, 1.0), -.02);
    const p = E(seg(lt, .8, 1.6));
    const rp = seg(lt, 3.1, 4.1);
    tape(540, lerp(1010, 925, p) + E(rp) * 42, 600, { name: 'VHS', col: YEL, reel: -t * 1.3, sub: 'JVC' });
    hourBar(150, 1150, 560, 1, 4, seg(lt, 1.5, 2.0), SKY, '1H');
    hourBar(150, 1150, 560, 2, 4, seg(lt, 1.9, 2.9), YEL, '2H');
    if (rp > 0) {
      hourBar(150, 1230, 560, 4, 4, rp, BLUE, '4H');
      slip('RCA STRETCHED IT TO FOUR', 540, 782, 34, seg(lt, 3.2, 3.65), .02);
    }
  } else if (idx === 4) {
    stepChip(4, seg(lt, 0, .4));
    headline('ANYONE COULD', 448, 118, seg(lt, .05, .4));
    headline('BUILD ONE', 572, 128, seg(lt, .2, .55));
    slip('JVC LET RIVAL COMPANIES IN', 540, 700, 36, seg(lt, .55, 1.0), -.02);
    const cols = [YEL, SKY, GRASS, '#E58BB1', YEL, SKY];
    for (let i = 0; i < 6; i++) {
      const p = E(seg(lt, .9 + i * .34, 1.35 + i * .34));
      if (p <= 0) continue;
      const cx = 285 + (i % 2) * 510, cy = 838 + Math.floor(i / 2) * 158;
      player(cx, cy + (1 - p) * 46, 430, { name: 'VHS', col: cols[i], alpha: clamp(p * 1.6) });
    }
    const tp = E(seg(lt, 2.7, 3.5));
    if (tp > 0) {
      g.save(); g.translate(925, lerp(740, 815, tp)); g.scale(.75, .75); g.rotate(.18);
      g.fillStyle = YEL; g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(-95, -52); g.lineTo(55, -52); g.lineTo(105, 0); g.lineTo(55, 52); g.lineTo(-95, 52);
      g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(-62, 0, 13, 0, 7); g.fill(); g.stroke();
      g.strokeStyle = RED; g.lineWidth = 11; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(-28, -24); g.lineTo(28, 22); g.stroke();
      g.beginPath(); g.moveTo(2, 24); g.lineTo(30, 24); g.lineTo(30, -4); g.stroke();
      g.restore();
    }
    slip('THE MACHINES GOT CHEAPER', 540, 1232, 36, seg(lt, 3.0, 3.45), -.02);
  } else if (idx === 5) {
    stepChip(5, seg(lt, 0, .4));
    headline('THE SHELVES', 448, 128, seg(lt, .05, .4));
    headline('DECIDED', 572, 128, seg(lt, .2, .55));
    slip('RENTAL SHOPS STOCKED MORE VHS', 540, 700, 34, seg(lt, .55, 1.0), -.02);
    const rows = 3, per = 9;
    g.save(); g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
    g.fillStyle = '#FFFFFF';
    g.beginPath(); g.roundRect(120, 790, 840, 420, 14); g.fill(); g.stroke();
    g.restore();
    let n = 0;
    for (let r = 0; r < rows; r++) {
      const shelfY = 790 + (r + 1) * 140;
      g.save(); g.strokeStyle = INK; g.lineWidth = 5;
      g.beginPath(); g.moveTo(120, shelfY); g.lineTo(960, shelfY); g.stroke(); g.restore();
      for (let i = 0; i < per; i++, n++) {
        const isBeta = (n === 2 || n === 13 || n === 24);
        const p = E(seg(lt, .8 + n * .055, 1.15 + n * .055));
        if (p <= 0) continue;
        const x = 150 + i * 90, hgt = 108;
        g.save(); g.globalAlpha = clamp(p * 1.6);
        g.translate(0, (1 - p) * -26);
        g.fillStyle = isBeta ? SKY : [YEL, '#FFFFFF', GRASS, '#E58BB1'][n % 4];
        g.strokeStyle = INK; g.lineWidth = 4;
        g.beginPath(); g.roundRect(x, shelfY - hgt, 72, hgt, 6); g.fill(); g.stroke();
        g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.save(); g.translate(x + 36, shelfY - hgt / 2); g.rotate(-Math.PI / 2);
        g.font = '700 25px Archivo';
        g.fillText(isBeta ? 'BETAMAX' : 'VHS', 0, 1);
        g.restore(); g.restore();
      }
    }
    label('MOSTLY VHS ON THE SHELF', 540, 1252, seg(lt, 2.6, 3.0), 'center', INK, 27);
  } else if (idx === 6) {
    headline('TEAM VHS', 448, 138, seg(lt, .02, .3));
    headline('OR TEAM', 572, 118, seg(lt, .15, .43));
    headline('BETAMAX?', 692, 138, seg(lt, .28, .56));
    const reel = t * 1.6;
    tape(290, 985 + bob(t) * 3, 430, { name: 'VHS', col: YEL, rot: -.04, reel, sub: '2-4 HOURS' });
    tape(790, 985 - bob(t) * 3, 390, { name: 'BETAMAX', col: SKY, rot: .04, reel: -reel, sub: 'SHARPER' });
    label('LONGER', 290, 1185, seg(lt, .5, .9), 'center', INK, 28);
    label('SHARPER', 790, 1185, seg(lt, .65, 1.05), 'center', BLUE, 28);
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
    headline('EVEN SONY', 448, 128, seg(lt, .05, .4));
    headline('SWITCHED', 572, 128, seg(lt, .2, .55));
    slip('1988 · SONY STARTED SELLING VHS', 540, 700, 34, seg(lt, .55, 1.0), -.02);
    player(540, 905, 720, { name: 'VHS', col: YEL, slotTape: seg(lt, 1.1, 2.0) });
    stamp('NOW VHS', 815, 1055, 42, seg(lt, 2.2, 2.55), BLUE);
    hourBar(150, 1125, 560, 1, 4, seg(lt, 2.9, 3.5), SKY, '1H SHARP');
    hourBar(150, 1215, 560, 4, 4, seg(lt, 3.3, 4.3), YEL, '4H LONG');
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
  add(2.8, 'pop', { g: .7, n: 2 });
  add(3.3, 'chirp', { g: .65 });
  for (let k = 0; k < 4; k++) add(4.8 + k * .3, 'tick', { g: .5, n: k });
  add(6.0, 'stamp', { g: .8 });
  add(7.6, 'ding', { g: .65 });
  add(8.4, 'whoosh', { g: .6 });
  add(8.9, 'stamp', { g: .85 });
  add(10.3, 'eject', { g: .8 });
  for (let k = 0; k < 5; k++) add(11.3 + k * .28, 'tick', { g: .5, n: k });
  add(12.7, 'pop', { g: .75, n: 5 });
  for (let i = 0; i < 6; i++) add(14.85 + i * .34, 'pop', { g: .6, n: i + 2 });
  add(17.1, 'ding', { g: .7 });
  for (let i = 0; i < 9; i++) add(18.6 + i * .22, 'tick', { g: .45, n: i });
  add(20.6, 'pop', { g: .7, n: 4 });
  add(21.55, 'ding', { g: .7 });
  add(21.7, 'whoosh', { g: .55 });
  add(24.3, 'eject', { g: .85 });
  add(25.4, 'stamp', { g: .9 });
  for (let k = 0; k < 4; k++) add(26.4 + k * .3, 'tick', { g: .5, n: k });
  add(27.5, 'ding', { g: .65 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
