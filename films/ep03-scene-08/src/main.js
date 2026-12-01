// Scene 8 — Systemic Failure: Boeing & FAA (80.0 s, 1920x1080, 24 fps)
// Visual Investigation grammar, Canvas 2D, deterministic render(t).
// The verdict (the probable-cause page + Homendy's line), the two columns
// (Boeing probable cause / FAA contributing factor), the count (19 dots:
// 8 Boeing + 11 FAA, per the report's own §4.1 split), the fallout
// (grounding, $443M, $4.7B), and the end card. All evidence is the report's
// own pages (public domain) or drawn data cards from the brief's facts.
import { T, DUR, VO, CAUSE_CROP, HL } from './timeline.js';

const Q = new URLSearchParams(location.search);
const NOSUB = Q.get('nosub') === '1';
const W = 1920, H = 1080;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

// ---------- palette (STYLE.md §3) ----------
const C = {
  bg: '#0B0C0E', panel: '#141619', line: '#2E3238',
  text: '#ECEAE4', dim: '#8B9097', faint: '#4A4F57', acc: '#FF4A2E',
  paper: '#E4E0D4', ink: '#1D1D1B', paperDim: '#55524A', paperLine: '#BDB8AA',
};

// ---------- helpers ----------
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const eo = t => { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };
const eio = t => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
function mulberry(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function plex(s, x, y, size, col, align = 'left', weight = 700) {
  ctx.fillStyle = col; ctx.font = `${weight} ${size}px "Plex", sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, x, y);
}
function serif(s, x, y, size, col, align = 'left', weight = 400) {
  ctx.fillStyle = col; ctx.font = `italic ${weight} ${size}px "Source Serif 4", serif`;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, x, y);
}
function mono(s, x, y, size, col, align = 'left', weight = 400) {
  ctx.fillStyle = col; ctx.font = `${weight} ${size}px "Mono", monospace`;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, x, y);
}
function tw(s, font) {
  ctx.save(); ctx.font = font; const w = ctx.measureText(s).width; ctx.restore(); return w;
}
function hair(x0, y0, x1, y1, col = C.line, w = 1, dash) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore();
}
function rect(x, y, w, h, col = C.line, lw = 1, dash) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw;
  if (dash) ctx.setLineDash(dash);
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); ctx.restore();
}
function fill(x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }
function flashRect(t, at, X, Y, w, h, d = 0.14) {
  const k = 1 - seg(t, at, at + d);
  if (t < at || k <= 0) return;
  ctx.save(); ctx.globalAlpha = k; fill(X, Y, w, h, '#fff'); ctx.restore();
}
// Source tag: 6x12 chip + mono text (STYLE.md §4)
function tag(s, X, Y, o = {}) {
  const a = o.a ?? 1;
  mono(s, X + 14, Y, o.s || 16, o.c || C.text, 'left', 600);
  ctx.save(); ctx.globalAlpha = a; fill(X, Y - 11, 6, 12, o.chip || C.text); ctx.restore();
}

// ---------- grain (STYLE.md §2: six 256² tiles, only on sources — here, paper) ----------
const GRAIN = [];
for (let g = 0; g < 6; g++) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const gx = c.getContext('2d');
  const d = gx.createImageData(256, 256);
  const r = mulberry(g * 99 + 7);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = 128 + (r() + r() + r() - 1.5) * 120;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255;
  }
  gx.putImageData(d, 0, 0); GRAIN.push(c);
}
let FR = 0;
function paperPlate(X, Y, w, h, o = {}) {
  ctx.save(); ctx.globalAlpha = o.a ?? 1;
  fill(X, Y, w, h, C.paper);
  ctx.beginPath(); ctx.rect(X, Y, w, h); ctx.clip();
  ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha *= 0.10;
  const g = GRAIN[FR % 6];
  for (let gy = Y; gy < Y + h; gy += 256) for (let gx = X; gx < X + w; gx += 256) ctx.drawImage(g, gx, gy);
  ctx.restore();
  rect(X, Y, w, h, C.paperLine, 1);
  if (o.flash > 0) { ctx.save(); ctx.globalAlpha = o.flash * (o.a ?? 1); fill(X, Y, w, h, '#fff'); ctx.restore(); }
}

// ---------- report pages ----------
const IMG = {};
const img = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('missing ' + src)); i.src = src; });

// The probable-cause paragraph, drawn as a flat evidence frame (STYLE.md §2:
// a scanned page is shown as a strip or a page, never re-drawn). The crop is
// the paragraph only (CAUSE_CROP); the page is greyscaled by the grade.
function drawCausePanel(X, Y, w, h) {
  if (!IMG['assets/p-136.png']) return;
  ctx.save();
  ctx.filter = 'grayscale(1) contrast(1.05) brightness(0.86)';
  ctx.drawImage(IMG['assets/p-136.png'], CAUSE_CROP.sx, CAUSE_CROP.sy, CAUSE_CROP.sw, CAUSE_CROP.sh, X, Y, w, h);
  ctx.restore();
  rect(X, Y, w, h, C.line, 1);
}
// Red highlight wiped left→right over one band of the cause panel
// (STYLE.md §2: red, multiply, α ≈ 0.6, wiped left to right).
function highlight(X, Y, w, h, band, k) {
  if (k <= 0) return;
  const hy = Y + band.y0 * h, hh = (band.y1 - band.y0) * h;
  ctx.save(); ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = 'rgba(255,74,46,0.6)';
  ctx.fillRect(X, hy, w * eo(k), hh);
  ctx.restore();
}

// ---------- subtitles (cues.json, written by tools/export.mjs) ----------
// Visual Investigation: one centred English line at the bottom (STYLE.md §4).
const CUES = await (await fetch('cues.json')).json();
function cueAt(t) { for (const c of CUES) if (t >= c.t0 && t < c.t1) return c.en; return null; }
function drawSubtitles(t) {
  if (NOSUB) return;
  const cap = cueAt(t);
  if (!cap) return;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 10;
  plex(cap, W / 2, 1000, 30, C.text, 'center', 500);
  ctx.restore();
}

// ---------- section 1: the verdict (0–10) ----------
// The probable-cause page (flat evidence frame) + Homendy's line on a paper
// card. Hard cut in with a white flash; nothing flies or bounces.
function sVerdict(t) {
  flashRect(t, 0, 0, 0, W, H, 0.13);
  plex('SYSTEMIC FAILURE', 60, 150, 54, C.text);
  mono('JUNE 24, 2025 · NTSB AIR-25-04', 60, 190, 20, C.dim, 'left', 600);
  // left: the cause paragraph
  tag('NTSB AIR-25-04 · p. 122 · §3.2 PROBABLE CAUSE', 60, 224);
  drawCausePanel(60, 240, 900, 314);
  mono('THE REPORT\'S OWN WORDS — NOT RE-DRAWN', 60, 590, 14, C.faint, 'left', 600);
  // right: the quote card (paper)
  const CX = 1020, CY = 240, CW = 840, CH = 360;
  tag('CHAIR JENNIFER HOMENDY · NTSB', CX, CY - 16);
  paperPlate(CX, CY, CW, CH, { flash: 1 - seg(t, 0.5, 0.62) });
  serif('“not the story of one', CX + 40, CY + 96, 38, C.ink);
  serif('forgetful mechanic —', CX + 40, CY + 148, 38, C.ink);
  serif('it was an institutional', CX + 40, CY + 200, 38, C.acc);
  serif('collapse.”', CX + 40, CY + 252, 38, C.acc);
  hair(CX + 40, CY + 290, CX + CW - 40, CY + 290, C.paperLine, 1);
  mono('ON THE PROBABLE CAUSE · JUNE 24, 2025', CX + 40, CY + 326, 16, C.paperDim, 'left', 600);
  // the finding, under both
  hair(60, 680, 1860, 680, C.line, 1);
  plex('THE BOARD DID NOT BLAME ONE PERSON. IT BLAMED THE SYSTEM.', 60, 750, 30, C.text, 'left', 700);
  mono('PROBABLE CAUSE: BOEING · CONTRIBUTING FACTOR: THE FAA', 60, 800, 18, C.dim, 'left', 600);
}

// ---------- section 2: probable cause — Boeing (10–30) ----------
function sBoeing(t) {
  flashRect(t, T.boeing, 0, 0, W, H, 0.13);
  plex('PROBABLE CAUSE', 60, 150, 54, C.text);
  mono('BOEING COMMERCIAL AIRPLANES · NTSB AIR-25-04 · p. 122', 60, 190, 20, C.dim, 'left', 600);
  // the cause paragraph, large, with the two decisive lines highlighted
  tag('NTSB AIR-25-04 · p. 122 · §3.2', 60, 224);
  drawCausePanel(60, 240, 1100, 382);
  highlight(60, 240, 1100, 382, HL.boeing, seg(t, T.hlBoeing, T.hlBoeing + 0.75));
  highlight(60, 240, 1100, 382, HL.parts, seg(t, T.hlParts, T.hlParts + 0.75));
  mono('THE DECISIVE LINES, HIGHLIGHTED ON THE PAGE', 60, 660, 14, C.faint, 'left', 600);
  // right column: the three failures
  const CX = 1240;
  mono('BOEING — WHAT FAILED', CX, 240, 20, C.acc, 'left', 600);
  hair(CX, 260, 1860, 260, C.acc, 2);
  const ROWS = ['TRAINING', 'GUIDANCE', 'OVERSIGHT'];
  ROWS.forEach((r, i) => {
    const ry = 340 + i * 80;
    const rk = seg(t, T.boeing + 1.0 + i * 1.2, T.boeing + 1.5 + i * 1.2);
    if (rk <= 0) return;
    ctx.save(); ctx.globalAlpha = rk;
    // red square with an ✗ — the failure mark
    rect(CX, ry - 30, 40, 40, C.acc, 2);
    plex('✗', CX + 20, ry + 2, 30, C.acc, 'center', 700);
    plex(r, CX + 60, ry + 2, 48, C.text, 'left', 700);
    ctx.restore();
  });
  const fk = seg(t, T.boeing + 5.0, T.boeing + 5.5);
  if (fk > 0) {
    ctx.save(); ctx.globalAlpha = fk;
    hair(CX, 600, 1860, 600, C.line, 1);
    mono('PARTS-REMOVAL DOCUMENTATION', CX, 640, 18, C.dim, 'left', 600);
    plex('SYSTEMIC NONCONFORMANCE', CX, 690, 30, C.acc, 'left', 700);
    ctx.restore();
  }
}

// ---------- section 3: contributing factor — FAA (30–46) ----------
function sFAA(t) {
  flashRect(t, T.faa, 0, 0, W, H, 0.13);
  plex('CONTRIBUTING FACTOR', 60, 150, 54, C.text);
  mono('FEDERAL AVIATION ADMINISTRATION · NTSB AIR-25-04 · p. 122', 60, 190, 20, C.dim, 'left', 600);
  tag('NTSB AIR-25-04 · p. 122 · §3.2', 60, 224);
  drawCausePanel(60, 240, 1100, 382);
  highlight(60, 240, 1100, 382, HL.faa, seg(t, T.hlFAA, T.hlFAA + 0.75));
  mono('THE DECISIVE LINES, HIGHLIGHTED ON THE PAGE', 60, 660, 14, C.faint, 'left', 600);
  // right column: the two failures
  const CX = 1240;
  mono('FAA — WHAT FAILED', CX, 240, 20, C.acc, 'left', 600);
  hair(CX, 260, 1860, 260, C.acc, 2);
  const ROWS = ['SURVEILLANCE', 'AUDIT PLANNING'];
  ROWS.forEach((r, i) => {
    const ry = 340 + i * 80;
    const rk = seg(t, T.faa + 1.0 + i * 1.2, T.faa + 1.5 + i * 1.2);
    if (rk <= 0) return;
    ctx.save(); ctx.globalAlpha = rk;
    rect(CX, ry - 30, 40, 40, C.acc, 2);
    plex('✗', CX + 20, ry + 2, 30, C.acc, 'center', 700);
    plex(r, CX + 60, ry + 2, 48, C.text, 'left', 700);
    ctx.restore();
  });
  const fk = seg(t, T.faa + 4.0, T.faa + 4.5);
  if (fk > 0) {
    ctx.save(); ctx.globalAlpha = fk;
    hair(CX, 560, 1860, 560, C.line, 1);
    mono('FAILED TO FORCE BOEING TO CLOSE', CX, 600, 18, C.dim, 'left', 600);
    plex('KNOWN GAPS', CX, 650, 30, C.acc, 'left', 700);
    mono('REPETITIVE AND SYSTEMIC', CX, 690, 18, C.dim, 'left', 600);
    ctx.restore();
  }
}

// ---------- section 4: the count (46–58) ----------
// 19 dots: 8 red (Boeing, A-25-26…33) + 11 white (FAA, A-25-15…25).
// Per the report's own §4.1 split — the brief's 9/10 split is corrected
// in FACTS.md. One dot per recommendation; the count lands with the voice's
// pause (no voice in this section). Step 60 keeps the row clear of the
// p.137 frame (x 1240); the 88-step row ran under it (caught in r1_52.0).
const DOTS = { x: 120, y: 620, step: 60, r: 16 };
function sCount(t) {
  flashRect(t, T.count, 0, 0, W, H, 0.13);
  plex('19', 60, 340, 200, C.text, 'left', 700);
  plex('NEW SAFETY', 340, 260, 54, C.text, 'left', 700);
  plex('RECOMMENDATIONS', 340, 330, 54, C.text, 'left', 700);
  mono('NTSB AIR-25-04 · §4.1 · ADOPTED JUNE 24, 2025', 340, 380, 18, C.dim, 'left', 600);
  // the recommendations page, small, as an evidence frame
  if (IMG['assets/p-137.png']) {
    tag('NTSB AIR-25-04 · p. 123 · §4.1', 1240, 224);
    ctx.save();
    ctx.filter = 'grayscale(1) contrast(1.05) brightness(0.86)';
    ctx.drawImage(IMG['assets/p-137.png'], 1240, 240, 500, 647);
    ctx.restore();
    rect(1240, 240, 500, 647, C.line, 1);
    mono('A-25-15 … A-25-33', 1240, 920, 14, C.faint, 'left', 600);
  }
  // 19 dots, one per 0.35 s
  for (let i = 0; i < 19; i++) {
    const dk = seg(t, T.dotsStart + i * 0.35, T.dotsStart + i * 0.35 + 0.2);
    if (dk <= 0) continue;
    const dx = DOTS.x + i * DOTS.step, dy = DOTS.y;
    ctx.save(); ctx.globalAlpha = dk;
    ctx.fillStyle = i < 8 ? C.acc : C.text;
    ctx.beginPath(); ctx.arc(dx, dy, DOTS.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  const n = Math.min(19, Math.max(0, Math.floor((t - T.dotsStart) / 0.35) + 1));
  if (n >= 8) {
    mono('8 · TO BOEING', DOTS.x, 700, 20, C.acc, 'left', 600);
  }
  if (n >= 19) {
    mono('11 · TO THE FAA', DOTS.x + 8 * DOTS.step, 700, 20, C.text, 'left', 600);
    mono('ONE DOT = ONE RECOMMENDATION', DOTS.x, 740, 16, C.dim, 'left', 600);
  }
}

// ---------- section 5: the fallout (58–76) ----------
function sFallout(t) {
  flashRect(t, T.fallout, 0, 0, W, H, 0.13);
  plex('THE FALLOUT', 60, 150, 54, C.text);
  mono('THE INDUSTRY, AFTER FLIGHT 1282', 60, 190, 20, C.dim, 'left', 600);
  const CARDS = [
    { x: 60, big: 'MAX 9', big2: 'GROUNDED', sub: 'FLEET GROUNDED WORLDWIDE', note: 'BY THE FAA · JANUARY 2024', at: T.card1 },
    { x: 680, big: '$443M', big2: null, sub: 'AIRLINE COMPENSATION', note: 'PAID BY BOEING', at: T.card2 },
    { x: 1300, big: '$4.7B', big2: null, sub: 'SPIRIT AEROSYSTEMS', note: 'BOUGHT BACK · FUSELAGE IN-HOUSE', at: T.card3 },
  ];
  CARDS.forEach((cd, i) => {
    const ck = seg(t, cd.at, cd.at + 0.1);
    if (ck <= 0) return;
    ctx.save(); ctx.globalAlpha = ck;
    // Card 240–640 (h 400): the note at y 630 must sit inside the card,
    // not below it (caught in r1_66.0 when h was 380).
    fill(cd.x, 240, 560, 400, C.panel);
    rect(cd.x, 240, 560, 400, C.line, 1);
    flashRect(t, cd.at, cd.x, 240, 560, 400, 0.12);
    if (cd.big2) {
      // "GROUNDED" at 96 px ran past the card's right edge (caught in
      // r1_66.0); 80 px fits with room.
      plex(cd.big, cd.x + 40, 400, 80, C.text, 'left', 700);
      plex(cd.big2, cd.x + 40, 490, 80, C.acc, 'left', 700);
    } else {
      plex(cd.big, cd.x + 40, 440, 120, C.acc, 'left', 700);
    }
    hair(cd.x + 40, 540, cd.x + 520, 540, C.line, 1);
    plex(cd.sub, cd.x + 40, 590, 26, C.text, 'left', 700);
    mono(cd.note, cd.x + 40, 630, 16, C.dim, 'left', 600);
    ctx.restore();
  });
  mono('FALLOUT FIGURES: INDUSTRY REPORTS · THEY POST-DATE AIR-25-04', 60, 700, 16, C.faint, 'left', 600);
  hair(60, 740, 1860, 740, C.line, 1);
  plex('ONE MISSING BOLT SET RESHAPED AN INDUSTRY.', 60, 810, 30, C.text, 'left', 700);
}

// ---------- section 6: end card (76–80) ----------
function sEndCard(t) {
  flashRect(t, T.card, 0, 0, W, H, 0.13);
  plex('SYSTEMIC FAILURE', 120, 430, 84, C.text);
  hair(120, 480, 920, 480, C.acc, 2);
  plex('PROBABLE CAUSE: BOEING’S TRAINING, GUIDANCE & OVERSIGHT', 120, 540, 24, C.text, 'left', 700);
  plex('CONTRIBUTING: THE FAA’S SURVEILLANCE & AUDIT PLANNING', 120, 580, 24, C.text, 'left', 700);
  mono('SOURCE: NTSB AIR-25-04 (JUN 2025) · REPORT PAGES: PUBLIC DOMAIN', 120, 640, 20, C.dim, 'left', 600);
  mono('EPISODE 3 · ALASKA AIRLINES FLIGHT 1282', 120, 680, 16, C.faint, 'left', 600);
}

// ---------- foley & music events ----------
const EV = [];
EV.push({ t: 0.0, type: 'cut' });
EV.push({ t: T.boeing, type: 'cut' });
EV.push({ t: T.hlBoeing, type: 'highlight' });
EV.push({ t: T.hlParts, type: 'highlight' });
EV.push({ t: T.faa, type: 'cut' });
EV.push({ t: T.hlFAA, type: 'highlight' });
EV.push({ t: T.count, type: 'cut' });
EV.push({ t: T.dotsStart, type: 'dots' });
EV.push({ t: T.fallout, type: 'cut' });
EV.push({ t: T.card1, type: 'card' });
EV.push({ t: T.card2, type: 'card' });
EV.push({ t: T.card3, type: 'card' });
EV.push({ t: T.card, type: 'card' });
EV.sort((a, b) => a.t - b.t);
window.EV = EV;
window.DUR = DUR;

// ---------- frame renderer ----------
window.render = t => {
  FR = Math.floor(t * 24);
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  if (t < T.boeing) sVerdict(t);
  else if (t < T.faa) sBoeing(t);
  else if (t < T.count) sFAA(t);
  else if (t < T.fallout) sCount(t);
  else if (t < T.card) sFallout(t);
  else sEndCard(t);
  drawSubtitles(t);
  // Fade to black only in the last 0.5 s: the end card's long lines need
  // up to 5.1 s fully visible (readcheck), so the fade cannot start at
  // card+4.0. Card 74.0–79.5 = 5.5 s at full visibility.
  if (t >= T.end - 0.5) {
    ctx.fillStyle = `rgba(0,0,0,${ss(seg(t, T.end - 0.5, T.end)).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
};

// ---------- readcheck contract: window.TEXTS(t) ----------
// Key texts only (counters exempt via pass: true). Subtitles are checked via the .srt.
function textBox(id, text, x, y, font, pass = false) {
  const size = parseFloat((font.match(/(\d+(?:\.\d+)?)px/) || [0, 16])[1]);
  ctx.save();
  ctx.font = font;
  const w = ctx.measureText(text).width;
  ctx.restore();
  return { id, text, x0: Math.round(x), y0: Math.round(y - size), x1: Math.round(x + w), y1: Math.round(y + size * 0.25), pass };
}
const F_H = '700 54px "Plex", sans-serif';
const F_M18 = '600 18px "Mono", monospace';
const F_M20 = '600 20px "Mono", monospace';
const F_M16 = '400 16px "Mono", monospace';
window.TEXTS = t => {
  const out = [];
  if (t < T.boeing) {
    out.push(textBox('h-verdict', 'SYSTEMIC FAILURE', 60, 150, F_H));
    out.push(textBox('h-verdict-sub', 'JUNE 24, 2025 · NTSB AIR-25-04', 60, 190, F_M20));
    out.push(textBox('v-tag', 'NTSB AIR-25-04 · p. 122 · §3.2 PROBABLE CAUSE', 74, 224, '600 16px "Mono", monospace'));
    out.push(textBox('v-q1', '“not the story of one', 1060, 336, 'italic 400 38px "Source Serif 4", serif'));
    out.push(textBox('v-q2', 'forgetful mechanic —', 1060, 388, 'italic 400 38px "Source Serif 4", serif'));
    out.push(textBox('v-q3', 'it was an institutional', 1060, 440, 'italic 400 38px "Source Serif 4", serif'));
    out.push(textBox('v-q4', 'collapse.”', 1060, 492, 'italic 400 38px "Source Serif 4", serif'));
    out.push(textBox('v-finding', 'THE BOARD DID NOT BLAME ONE PERSON. IT BLAMED THE SYSTEM.', 60, 750, '700 30px "Plex", sans-serif'));
    out.push(textBox('v-finding2', 'PROBABLE CAUSE: BOEING · CONTRIBUTING FACTOR: THE FAA', 60, 800, F_M18));
  } else if (t < T.faa) {
    out.push(textBox('h-boeing', 'PROBABLE CAUSE', 60, 150, F_H));
    out.push(textBox('h-boeing-sub', 'BOEING COMMERCIAL AIRPLANES · NTSB AIR-25-04 · p. 122', 60, 190, F_M20));
    out.push(textBox('b-col', 'BOEING — WHAT FAILED', 1240, 240, F_M20));
    const ROWS = ['TRAINING', 'GUIDANCE', 'OVERSIGHT'];
    ROWS.forEach((r, i) => {
      if (t >= T.boeing + 1.0 + i * 1.2) {
        out.push(textBox('b-row-' + i, r, 1300, 342 + i * 80, '700 48px "Plex", sans-serif'));
      }
    });
    if (t >= T.boeing + 5.0) {
      out.push(textBox('b-nc', 'SYSTEMIC NONCONFORMANCE', 1240, 690, '700 30px "Plex", sans-serif'));
      out.push(textBox('b-nc2', 'PARTS-REMOVAL DOCUMENTATION', 1240, 640, F_M18));
    }
  } else if (t < T.count) {
    out.push(textBox('h-faa', 'CONTRIBUTING FACTOR', 60, 150, F_H));
    out.push(textBox('h-faa-sub', 'FEDERAL AVIATION ADMINISTRATION · NTSB AIR-25-04 · p. 122', 60, 190, F_M20));
    out.push(textBox('f-col', 'FAA — WHAT FAILED', 1240, 240, F_M20));
    const ROWS = ['SURVEILLANCE', 'AUDIT PLANNING'];
    ROWS.forEach((r, i) => {
      if (t >= T.faa + 1.0 + i * 1.2) {
        out.push(textBox('f-row-' + i, r, 1300, 342 + i * 80, '700 48px "Plex", sans-serif'));
      }
    });
    if (t >= T.faa + 4.0) {
      out.push(textBox('f-gaps', 'KNOWN GAPS', 1240, 650, '700 30px "Plex", sans-serif'));
      out.push(textBox('f-gaps2', 'FAILED TO FORCE BOEING TO CLOSE', 1240, 600, F_M18));
    }
  } else if (t < T.fallout) {
    out.push(textBox('c-19', '19', 60, 340, '700 200px "Plex", sans-serif'));
    out.push(textBox('c-new', 'NEW SAFETY', 340, 260, F_H));
    out.push(textBox('c-new2', 'RECOMMENDATIONS', 340, 330, F_H));
    out.push(textBox('c-sub', 'NTSB AIR-25-04 · §4.1 · ADOPTED JUNE 24, 2025', 340, 380, F_M18));
    const n = Math.min(19, Math.max(0, Math.floor((t - T.dotsStart) / 0.35) + 1));
    if (n >= 8) out.push(textBox('c-boeing', '8 · TO BOEING', DOTS.x, 700, F_M20));
    if (n >= 19) {
      out.push(textBox('c-faa', '11 · TO THE FAA', DOTS.x + 8 * DOTS.step, 700, F_M20));
      out.push(textBox('c-one', 'ONE DOT = ONE RECOMMENDATION', DOTS.x, 740, F_M16));
    }
  } else if (t < T.card) {
    out.push(textBox('h-fallout', 'THE FALLOUT', 60, 150, F_H));
    out.push(textBox('h-fallout-sub', 'THE INDUSTRY, AFTER FLIGHT 1282', 60, 190, F_M20));
    const CARDS = [
      { x: 60, big: 'MAX 9', big2: 'GROUNDED', sub: 'FLEET GROUNDED WORLDWIDE', note: 'BY THE FAA · JANUARY 2024', at: T.card1 },
      { x: 680, big: '$443M', big2: null, sub: 'AIRLINE COMPENSATION', note: 'PAID BY BOEING', at: T.card2 },
      { x: 1300, big: '$4.7B', big2: null, sub: 'SPIRIT AEROSYSTEMS', note: 'BOUGHT BACK · FUSELAGE IN-HOUSE', at: T.card3 },
    ];
    CARDS.forEach((cd, i) => {
      if (t < cd.at) return;
      if (cd.big2) {
        out.push(textBox('fo-big-' + i, cd.big, cd.x + 40, 400, '700 80px "Plex", sans-serif'));
        out.push(textBox('fo-big2-' + i, cd.big2, cd.x + 40, 490, '700 80px "Plex", sans-serif'));
      } else {
        out.push(textBox('fo-big-' + i, cd.big, cd.x + 40, 440, '700 120px "Plex", sans-serif'));
      }
      out.push(textBox('fo-sub-' + i, cd.sub, cd.x + 40, 590, '700 26px "Plex", sans-serif'));
      out.push(textBox('fo-note-' + i, cd.note, cd.x + 40, 630, F_M16));
    });
    out.push(textBox('fo-line', 'ONE MISSING BOLT SET RESHAPED AN INDUSTRY.', 60, 810, '700 30px "Plex", sans-serif'));
  } else {
    out.push(textBox('e-1', 'SYSTEMIC FAILURE', 120, 430, '700 84px "Plex", sans-serif'));
    out.push(textBox('e-2', 'PROBABLE CAUSE: BOEING’S TRAINING, GUIDANCE & OVERSIGHT', 120, 540, '700 24px "Plex", sans-serif'));
    out.push(textBox('e-3', 'CONTRIBUTING: THE FAA’S SURVEILLANCE & AUDIT PLANNING', 120, 580, '700 24px "Plex", sans-serif'));
    out.push(textBox('e-4', 'SOURCE: NTSB AIR-25-04 (JUN 2025) · REPORT PAGES: PUBLIC DOMAIN', 120, 640, F_M20));
  }
  return out;
};

// ---------- load ----------
const files = ['assets/p-136.png', 'assets/p-137.png'];
const ims = await Promise.all(files.map(f => img(f)));
files.forEach((f, i) => { IMG[f] = ims[i]; });
await document.fonts.ready;
window.SUBCHECK = (() => {
  const m = document.createElement('canvas').getContext('2d');
  m.font = '500 30px "Plex", sans-serif';
  const safe = 1500;
  const cues = CUES.map(c => {
    const we = Math.round(m.measureText(c.en).width);
    return { id: c.id, we, ok: we <= safe, en: c.en };
  });
  return { safe, cues, ok: cues.every(c => c.ok) };
})();
window.render(Number(new URLSearchParams(location.search).get('t') || 0));
window.READY = true;
