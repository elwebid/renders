// Winamp — Silicon Sagas Reel 08. Pictogram Motion, portrait 1080x1920.
// Flat Canvas 2D (native engine in engine.js): square-grid pattern rows that
// slide past each other, geometric pictograms (round-capped bars, discs,
// capsules), bold mask-slide type, mono-style HUD + progress ticks.
// Bright cream paper and light hues throughout; the classic dark player is a
// small pictogram on a light stage disc, never a dark frame.
import { clamp, lerp, seg, E, snap } from './ease.js';

export const W = 1080, H = 1920, DUR = 30;
const G = globalThis.G;
const CREAM = '#FBF6EC', INK = '#111521', MUTE = '#5A6070';
const HOME = 28.40;
const CARDS = [
  { t: 0,     hue: 'yellow', seed: 8 },
  { t: 2.36,  hue: 'sky',    seed: 17 },
  { t: 6.30,  hue: 'teal',   seed: 23 },
  { t: 9.19,  hue: 'coral',  seed: 31 },
  { t: 13.14, hue: 'sky',    seed: 41 },
  { t: 15.66, hue: 'yellow', seed: 53 },
  { t: 18.77, hue: 'sky',    seed: 67 },
  { t: 23.96, hue: 'coral',  seed: 71 },
  { t: HOME,  hue: 'yellow', seed: 8 },
];
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20,  end: 2.36,  text: "Winamp, it really whips the llama's ass." },
  { id: 'v2', t: 2.36,  end: 6.30,  text: 'It came from Justin Frankel and Dmitry Boldyrev in 1997.' },
  { id: 'v3', t: 6.30,  end: 9.19,  text: 'Their small player turned a computer into a stereo.' },
  { id: 'v4', t: 9.19,  end: 13.14, text: 'By 2000, nearly 3,000 skins made every desktop look different.' },
  { id: 'v5', t: 13.14, end: 15.66, text: 'AOL bought the company in 1999.' },
  { id: 'v6', t: 15.66, end: 18.77, text: 'By 2001, Winamp had 60 million users.' },
  { id: 'v7', t: 18.77, end: 23.96, text: 'AOL announced a 2013 shutdown, but Radionomy bought it in 2014.' },
  { id: 'v8', t: 23.96, end: HOME,  text: 'What skin did you run, and what song played first?' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));

function font(g, weight, size) { g.font = `${weight} ${size}px Archivo`; g.letterSpacing = '0px'; }
const tw = (g, s) => g.measureText(s).width;
function fit(g, s, maxW, base, weight = 800) {
  let size = base; font(g, weight, size);
  while (tw(g, s) > maxW && size > 30) { size -= 4; font(g, weight, size); }
  return size;
}
function cardAt(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c.t) i = j; }); return i; }
// mask slide-up title (style native move), centred
function title(g, s, y, base, col, p, maxW = 940) {
  const size = fit(g, s, maxW, base);
  G.maskText(g, s, W / 2, y, `800 ${size}px Archivo`, col, p, { align: 'center', ls: '-1px' });
  return size;
}
function chip(g, s, y, col, p) {
  if (p <= 0) return;
  font(g, 700, 34);
  const w = tw(g, s) + 56;
  g.save(); g.globalAlpha = p;
  g.fillStyle = INK; g.beginPath(); g.roundRect((W - w) / 2, y - 44, w, 62, 31); g.fill();
  g.fillStyle = col; g.fillText(s, (W - tw(g, s)) / 2, y);
  g.restore();
}
function stage(g, P, lt) {
  const r = 302 * (0.96 + 0.04 * E(seg(lt, 0, .45)));
  G.disc(g, 540, 856, r, '#FFFFFF');
  G.ring(g, 540, 856, r, 6, P.t[2]);
}
// spectrum bars, 2 s phase so t=0 and t=30 match (loop)
function spectrum(g, x, yBase, w, hMax, t, cols) {
  const n = 9, bw = w / n;
  for (let i = 0; i < n; i++) {
    const ph = Math.sin(Math.PI * t + i * 1.13) * .5 + .5;
    const h = hMax * (.28 + .72 * ph);
    g.fillStyle = cols[i % cols.length];
    g.beginPath(); g.roundRect(x + i * bw + 5, yBase - h, bw - 10, h, 8); g.fill();
  }
}
// llama pictogram: capsules + round-capped bars, faceless apart from one eye dot
function llama(g, x, y, s, col, accent, bob) {
  g.save(); g.translate(x, y + bob); g.scale(s, s);
  // legs
  [-.38, -.16, .22, .42].forEach((lx, i) =>
    G.seg(g, [lx, .28], [lx, .86], .13, i % 2 ? G.mix(col, CREAM, .35) : col));
  // tail
  G.seg(g, [-.52, -.02], [-.72, .22], .12, col);
  // body
  g.fillStyle = col; g.beginPath(); g.roundRect(-.58, -.18, 1.08, .56, .28); g.fill();
  // neck + head
  G.seg(g, [.34, .02], [.56, -.58], .30, col);
  g.fillStyle = col; g.beginPath(); g.roundRect(.36, -.92, .66, .36, .18); g.fill();
  // ears
  G.seg(g, [.46, -.88], [.38, -1.14], .10, col);
  G.seg(g, [.62, -.90], [.60, -1.16], .10, col);
  // muzzle + eye + collar
  G.disc(g, .94, -.74, .13, accent);
  G.disc(g, .62, -.76, .045, CREAM);
  G.seg(g, [.40, -.34], [.66, -.46], .11, accent);
  g.restore();
}
// player pictogram (classic skin, small on a light stage)
function player(g, x, y, w, body, accent, t, simple = false) {
  const h = w * .62;
  g.save(); g.translate(x - w / 2, y - h / 2);
  g.fillStyle = body; g.beginPath(); g.roundRect(0, 0, w, h, w * .045); g.fill();
  g.fillStyle = accent; g.beginPath(); g.roundRect(0, 0, w, h * .20, w * .045); g.fill();
  g.fillRect(0, h * .13, w, h * .07);
  font(g, 800, w * .085); g.fillStyle = '#FFFFFF';
  if (!simple) g.fillText('WINAMP', w * .05, h * .155);
  // display with spectrum
  g.fillStyle = '#101820'; g.beginPath(); g.roundRect(w * .05, h * .27, w * .56, h * .42, 8); g.fill();
  const n = 7;
  for (let i = 0; i < n; i++) {
    const ph = Math.sin(Math.PI * t + i * 1.31) * .5 + .5;
    const bh = h * .34 * (.25 + .75 * ph);
    g.fillStyle = i > 4 ? '#F6C94A' : '#57D95E';
    g.fillRect(w * .08 + i * w * .072, h * .65 - bh, w * .05, bh);
  }
  // EQ sliders
  for (let i = 0; i < 4; i++) {
    const sx = w * (.70 + i * .075);
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = Math.max(3, w * .008);
    g.beginPath(); g.moveTo(sx, h * .30); g.lineTo(sx, h * .66); g.stroke();
    const sy = h * (.36 + .24 * (Math.sin(Math.PI * t * .5 + i * 1.7) * .5 + .5));
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.roundRect(sx - w * .022, sy, w * .044, h * .07, 4); g.fill();
  }
  // transport buttons
  const by = h * .85;
  G.disc(g, w * .12, by, w * .045, '#FFFFFF');
  g.fillStyle = body;
  g.beginPath(); g.moveTo(w * .105, by - w * .028); g.lineTo(w * .145, by); g.lineTo(w * .105, by + w * .028); g.closePath(); g.fill();
  g.fillStyle = '#FFFFFF';
  g.fillRect(w * .205, by - w * .03, w * .018, w * .06);
  g.fillRect(w * .235, by - w * .03, w * .018, w * .06);
  g.fillRect(w * .30, by - w * .03, w * .055, w * .06);
  // seek bar
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.roundRect(w * .45, by - 5, w * .48, 10, 5); g.fill();
  const seek = (t % 8) / 8;
  G.disc(g, w * (.45 + .48 * seek), by, w * .028, accent);
  g.restore();
}
function figure(g, x, y, s, col, far, wave) {
  // disc head, capsule torso, round-capped limbs (style figure model)
  G.seg(g, [x - .16 * s, y + .42 * s], [x - .24 * s, y + 1.05 * s], .17 * s, far);
  G.seg(g, [x + .16 * s, y + .42 * s], [x + .26 * s, y + 1.05 * s], .17 * s, col);
  G.seg(g, [x - .30 * s, y - .18 * s], [x - .58 * s, y + .30 * s], .15 * s, far);
  const hx = x + .62 * s, hy = y - .18 * s - wave * .42 * s;
  G.seg(g, [x + .30 * s, y - .18 * s], [hx, hy], .15 * s, col);
  g.fillStyle = col; g.beginPath(); g.roundRect(x - .30 * s, y - .48 * s, .60 * s, 1.0 * s, .30 * s); g.fill();
  G.disc(g, x, y - .82 * s, .34 * s, col);
}

// ---------- cards ----------
function drawCover(g, t, lt, fresh) {
  const P = G.PAL.yellow;
  const p = fresh ? 1 : seg(lt, .05, .5);
  title(g, 'WINAMP', 520, 182, INK, p);
  stage(g, P, fresh ? 1 : lt);
  const bob = Math.sin(Math.PI * t) * 10;
  llama(g, 520, 806, 215, '#8A5A2B', '#D75D43', bob);
  spectrum(g, 330, 1096, 420, 120, t, ['#0B7F70', '#57D95E', '#F2BA1D', '#D75D43']);
  chip(g, 'MIKE THE LLAMA', 1218, '#F9D87E', fresh ? 1 : seg(lt, .35, .7));
}
function drawFounders(g, t, lt) {
  const P = G.PAL.sky;
  title(g, '21 APR 1997', 512, 150, INK, seg(lt, .05, .5));
  stage(g, P, lt);
  const wave = Math.sin(Math.PI * t) * .5 + .5;
  const slide = E(seg(lt, .15, .7));
  figure(g, lerp(300, 410, slide), 830, 215, P.t[1], G.mix(P.t[1], CREAM, .45), wave);
  figure(g, lerp(780, 670, slide), 830, 215, '#D75D43', G.mix('#D75D43', CREAM, .45), 1 - wave);
  font(g, 700, 34); g.fillStyle = INK;
  if (lt > .8) {
    const a = 'JUSTIN FRANKEL', b = 'DMITRY BOLDYREV';
    g.fillText(a, 540 - tw(g, a) / 2, 1106);
    g.fillText(b, 540 - tw(g, b) / 2, 1150);
  }
  chip(g, 'TWO FOUNDERS', 1218, '#B8DAEB', seg(lt, .5, .85));
}
function drawPlayer(g, t, lt) {
  const P = G.PAL.teal;
  title(g, 'NULLSOFT', 512, 164, INK, seg(lt, .05, .5));
  stage(g, P, lt);
  const p = E(seg(lt, .15, .75));
  g.save(); g.translate(0, (1 - p) * 90); g.globalAlpha = Math.min(1, p * 1.6);
  player(g, 540, 782, 620, '#23272E', '#0B7F70', t);
  g.restore();
  // playlist rows under the player, first row highlighted
  const rows = ['demo.mp3', 'track 02.mp3', 'track 03.mp3'];
  rows.forEach((r, i) => {
    const rp = seg(lt, .8 + i * .22, 1.1 + i * .22);
    if (rp <= 0) return;
    const y = 956 + i * 54, w = 560 * E(rp);
    g.fillStyle = i === 0 ? '#F2BA1D' : '#E9E4D8';
    g.beginPath(); g.roundRect(540 - w / 2, y, w, 46, 23); g.fill();
    if (rp > .6) { font(g, 700, 30); g.fillStyle = INK; g.fillText(r, 540 - tw(g, r) / 2, y + 34); }
  });
  chip(g, 'A COMPUTER, AS A STEREO', 1218, '#BFE3DB', seg(lt, .5, .85));
}
const SKINS = ['#23272E', '#7A2E8F', '#0B7F70', '#D75D43', '#24457D', '#E4A608',
               '#8F2E4F', '#2E7D1E', '#5B4A8A', '#B71E14', '#14666B', '#333333'];
function drawSkins(g, t, lt) {
  const P = G.PAL.coral;
  const count = Math.round(3000 * E(seg(lt, .1, 1.5)));
  title(g, count.toLocaleString('en-GB'), 518, 178, INK, 1);
  stage(g, P, lt);
  SKINS.forEach((col, i) => {
    const cx = 368 + (i % 3) * 172, cy = 668 + Math.floor(i / 3) * 128;
    const p = seg(lt, .35 + i * .09, .65 + i * .09);
    if (p <= 0) return;
    g.save(); g.translate(cx, cy); const sc = .6 + .4 * E(p); g.scale(sc, sc); g.translate(-cx, -cy);
    player(g, cx, cy, 152, col, ['#F2BA1D', '#57D95E', '#FFFFFF'][i % 3], t + i, true);
    g.restore();
  });
  chip(g, 'SKINS BY 2000', 1218, '#F6C9BC', seg(lt, .5, .85));
}
function drawAol(g, t, lt) {
  const P = G.PAL.sky;
  title(g, 'AOL BUYS NULLSOFT', 512, 96, INK, seg(lt, .05, .5));
  stage(g, P, lt);
  // small player disc slides into the big disc (a merger, no logo copy)
  const p = E(seg(lt, .5, 1.6));
  G.disc(g, 620, 856, 190, '#3B5E95');
  font(g, 800, 64); g.fillStyle = '#FFFFFF';
  g.fillText('AOL', 692 - tw(g, 'AOL') / 2, 878);
  const sx = lerp(330, 498, p), sy = lerp(760, 856, p);
  G.disc(g, sx, sy, lerp(105, 62, p), '#F2BA1D');
  g.save(); g.translate(sx, sy); g.scale(lerp(1, .55, p), lerp(1, .55, p)); g.translate(-sx, -sy);
  llama(g, sx - 8, sy - 6, 78, '#8A5A2B', '#D75D43', 0);
  g.restore();
  chip(g, '1 JUNE 1999', 1218, '#C7D5EF', seg(lt, .6, .95));
}
function drawUsers(g, t, lt) {
  const P = G.PAL.yellow;
  const count = Math.round(60 * E(seg(lt, .1, 1.3)));
  title(g, String(count), 520, 190, INK, 1);
  stage(g, P, lt);
  // crowd of disc heads fills the stage
  const cols = ['#24457D', '#0B7F70', '#D75D43', '#E4A608', '#7A2E8F'];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
    const i = r * 6 + c, p = seg(lt, .3 + i * .035, .55 + i * .035);
    if (p <= 0) return;
    const x = 356 + c * 74 + (r % 2) * 36, y = 712 + r * 96;
    const bob = Math.sin(Math.PI * t + i) * 4;
    G.disc(g, x, y + bob, 31 * E(p), cols[i % cols.length]);
    g.fillStyle = G.mix(cols[i % cols.length], CREAM, .35);
    g.beginPath(); g.arc(x, y + 50 + bob, 36 * E(p), Math.PI, 0); g.fill();
  }
  chip(g, 'MILLION USERS BY 2001', 1218, '#F9D87E', seg(lt, .5, .85));
}
function drawReturn(g, t, lt) {
  const P = G.PAL.sky;
  title(g, '2013 / 2014', 512, 150, INK, seg(lt, .05, .5));
  stage(g, P, lt);
  // stop square morphs into a play triangle when Radionomy is named (~2.78 s in)
  const p = E(seg(lt, 2.55, 3.15));
  const cx = 540, cy = 820, s = 150;
  const sq = [[-s, -s], [s, -s], [s, s], [-s, s]];
  const tri = [[-s * .8, -s], [s * 1.05, 0], [-s * .8, s], [-s * .8, s]];
  g.fillStyle = p < .5 ? '#D75D43' : '#0B7F70';
  g.beginPath();
  sq.forEach((pt, i) => {
    const x = cx + lerp(pt[0], tri[i][0], p), y = cy + lerp(pt[1], tri[i][1], p);
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  });
  g.closePath(); g.fill();
  font(g, 800, 52); g.fillStyle = INK;
  const label = p < .5 ? 'SHUTDOWN ANNOUNCED' : 'BOUGHT BY RADIONOMY';
  const size = fit(g, label, 760, 52);
  g.fillText(label, 540 - tw(g, label) / 2, 1086);
  chip(g, 'WINAMP PLAYS ON', 1218, '#B8DAEB', seg(lt, 3.1, 3.45));
}
function drawQuestion(g, t, lt) {
  const P = G.PAL.coral;
  title(g, 'YOUR SKIN?', 512, 160, INK, seg(lt, .05, .5));
  stage(g, P, lt);
  // three skin colourways, one picked; playlist with first song lit
  ['#7A2E8F', '#0B7F70', '#D75D43'].forEach((col, i) => {
    const x = 348 + i * 192, p = seg(lt, .3 + i * .18, .6 + i * .18);
    if (p <= 0) return;
    if (i === 1) G.ring(g, x, 722, 92, 8, '#F2BA1D');
    player(g, x, 722, 172, col, '#FFFFFF', t + i, true);
  });
  const rows = ['1  your first song', '2  ...', '3  ...'];
  rows.forEach((r, i) => {
    const rp = seg(lt, .9 + i * .22, 1.2 + i * .22);
    if (rp <= 0) return;
    const y = 880 + i * 72, w = 600 * E(rp);
    g.fillStyle = i === 0 ? '#F2BA1D' : '#E9E4D8';
    g.beginPath(); g.roundRect(540 - w / 2, y, w, 56, 28); g.fill();
    if (rp > .6) { font(g, 700, 38); g.fillStyle = INK; g.fillText(r, 540 - tw(g, r) / 2, y + 42); }
  });
  chip(g, 'SILICON SAGAS', 1218, '#F6C9BC', seg(lt, 1.4, 1.75));
}
const DRAW = [drawCover, drawFounders, drawPlayer, drawSkins, drawAol, drawUsers, drawReturn, drawQuestion, drawCover];

function drawCard(g, t, idx) {
  const card = CARDS[idx], P = G.PAL[card.hue], lt = t - card.t;
  g.fillStyle = P.t[4]; g.fillRect(0, 0, W, H);
  // grid pattern, low contrast under type; rows slide past each other (2 s phase)
  g.save(); g.globalAlpha = .5;
  G.drawPattern(g, G.pattern(card.hue, card.seed, { spread: .30, density: .42, set: 'sun' }),
    row => (row % 2 ? 1 : -1) * 26 * Math.sin(Math.PI * t + row * .9));
  g.restore();
  // cream wash so type and pictogram stay legible (bright daylight paper)
  g.fillStyle = 'rgba(251,246,236,.72)'; g.fillRect(0, 288, W, 1152);
  DRAW[idx](g, t, lt, idx === 0);
  // HUD: mono-style meta + index + progress ticks (inside safe zone)
  font(g, 700, 30); g.fillStyle = INK;
  g.fillText('W I N A M P', 64, 344);
  const shown = idx === 8 ? 0 : idx; // loop return shows the cover index again
  const idxLabel = `${String(shown + 1).padStart(2, '0')} / 08`;
  g.fillText(idxLabel, W - 64 - tw(g, idxLabel), 344);
  for (let i = 0; i < 8; i++) {
    const cur = i === shown;
    g.fillStyle = cur ? P.t[1] : 'rgba(17,21,33,.28)';
    g.fillRect(64 + i * 62, 360, 46, cur ? 12 : 7);
  }
}
// subtitle: white band at the bottom of the safe zone, word reveal on Whisper times
function drawCue(g, t) {
  const cue = CUES.find(c => t >= c.t - .05 && t < c.end);
  g.fillStyle = '#FFFFFF'; g.fillRect(36, 1272, 1008, 156);
  g.strokeStyle = INK; g.lineWidth = 2.5; g.strokeRect(37.25, 1273.25, 1005.5, 153.5);
  g.fillStyle = '#D75D43'; g.fillRect(36, 1272, 14, 156);
  if (!cue) return;
  const words = cue.text.split(' '), times = WORDS[cue.id] || words.map((_, i) => i * .3);
  font(g, 700, 42);
  const lines = []; let cur = [];
  for (const w of words) {
    if (tw(g, [...cur, w].join(' ')) > 920 && cur.length) { lines.push(cur); cur = [w]; }
    else cur.push(w);
  }
  if (cur.length) lines.push(cur);
  let idx = 0;
  lines.forEach((line, li) => {
    let x = 84; const y = lines.length === 1 ? 1366 : 1338 + li * 56;
    for (const w of line) {
      const wt = cue.t + (times[idx] ?? idx * .3);
      const p = snap(t, wt + .12, .12);
      if (p > 0) {
        g.save(); g.globalAlpha = p; g.fillStyle = INK;
        g.fillText(w, x, y + (1 - p) * 14); g.restore();
      }
      x += tw(g, w + ' '); idx++;
    }
  });
}

export function renderFilm(g, t, opt = {}) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = CREAM; g.fillRect(0, 0, W, H);
  g.textBaseline = 'alphabetic';
  const idx = cardAt(t), card = CARDS[idx];
  const p = idx === 0 ? 1 : seg(t, card.t, card.t + .42);
  if (p < 1 && idx > 0) {
    drawCard(g, t, idx - 1);
    // pictogram assembly: new card arrives in horizontal bands from alternating sides
    const bands = 8, bh = H / bands;
    for (let b = 0; b < bands; b++) {
      g.save(); g.beginPath(); g.rect(0, b * bh, W, bh); g.clip();
      g.translate((b % 2 ? 1 : -1) * (1 - E(p)) * W, 0);
      drawCard(g, t, idx);
      g.restore();
    }
  } else {
    drawCard(g, t, idx);
  }
  if (!opt.nosub) drawCue(g, t);
}

// ---------- sound events ----------
export function buildEvents() {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  CARDS.slice(1).forEach(c => { add(c.t, 'slide', { g: .5 }); add(c.t + .42, 'hit', { g: .8 }); });
  for (let i = 0; i < 12; i++) add(9.19 + .35 + i * .09, 'pop', { g: .55, n: i });
  for (let i = 0; i < 10; i++) add(15.66 + .3 + i * .11, 'tick', { g: .5, n: i });
  add(15.66 + 1.35, 'ding', { g: .8 });
  add(18.77 + 2.55, 'stamp', { g: .9 });
  add(18.77 + 3.15, 'ding', { g: .8 });
  add(6.30 + 1.0, 'ding', { g: .6 });
  add(23.96 + .9, 'pop', { g: .6, n: 4 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
