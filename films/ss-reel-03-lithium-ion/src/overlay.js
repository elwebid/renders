// Marks layer: anchored labels, dimension lines on the object, subtitles,
// title card, end card. Every label hangs on a 3D point projected each frame;
// every number on screen is in FACTS-verified.md. English only.
// Safe zone: nothing above y=288 or below y=1440; subtitle baseline ~1380.
import * as THREE from 'three';
import { clamp, seg, ss, eo } from '/core/lib.js';
import * as TL from './timeline.js';

const { T, LBL, VO, DUR } = TL;
const cv = document.getElementById('ov'), g = cv.getContext('2d');
const SANS = '"Inter", sans-serif', MONO = '"JBMono", monospace';
const INK = '#1F1C19', DIM = 'rgba(31,28,25,.6)', ACC = '#0E7C86', LINE = 'rgba(31,28,25,.55)';
const SUB_MAXW = 940, SUB_FONT = '400 30px ' + SANS, SUB_FONT_SM = '400 26px ' + SANS;

let CUES = null, texts = [];
export async function initOverlay() {
  try { CUES = await (await fetch('cues.json')).json(); }
  catch { CUES = VO.map((v, i) => ({ id: v.id, t0: v.t - .05, t1: VO[i + 1] ? VO[i + 1].t - .05 : DUR, en: v.en })); }
}
export const overlayTexts = () => texts;

// wrap one subtitle into at most two centred lines within SUB_MAXW
function wrapSub(en) {
  g.font = SUB_FONT;
  if (g.measureText(en).width <= SUB_MAXW) return { lines: [en], font: SUB_FONT };
  const words = en.split(' '), lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (g.measureText(t).width > SUB_MAXW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  if (lines.length <= 2) return { lines, font: SUB_FONT };
  g.font = SUB_FONT_SM;
  const l2 = []; let c2 = '';
  for (const w of words) {
    const t = c2 ? c2 + ' ' + w : w;
    if (g.measureText(t).width > SUB_MAXW && c2) { l2.push(c2); c2 = w; } else c2 = t;
  }
  if (c2) l2.push(c2);
  return { lines: l2.slice(0, 2), font: SUB_FONT_SM };
}
export function subcheck() {
  const out = []; let ok = true;
  for (const v of VO) {
    const { lines, font } = wrapSub(v.en);
    g.font = font;
    const widths = lines.map(l => Math.round(g.measureText(l).width));
    const good = lines.length <= 2 && Math.max(...widths) <= SUB_MAXW; ok = ok && good;
    out.push({ id: v.id, en: v.en, lines, widths, ok: good });
  }
  return { safe: SUB_MAXW, ok, cues: out };
}

const v3 = new THREE.Vector3();
let CAM, Wd, Hd;
const proj = v => { v3.copy(v).project(CAM); return [(v3.x + 1) / 2 * Wd, (1 - v3.y) / 2 * Hd, v3.z]; };
const fade = (t, a, d = .3) => ss(seg(t, a, a + d));

// one label: anchor dot + leader (diagonal then horizontal) + index / name / spec
function label(t, o) {
  const { t0, t1, a, lx, ly, idx, name, spec, id, align = 'left' } = o;
  const dl = eo(seg(t, t0, t0 + .38)), tx = fade(t, t0 + .18, .32), out = 1 - fade(t, t1 - .3, .3);
  if (dl <= 0 || out <= 0) return;
  const [ax, ay] = a, dir = align === 'left' ? 1 : -1, ex = lx - dir * 34;
  g.globalAlpha = out;
  g.fillStyle = INK; g.beginPath(); g.arc(ax, ay, 3.2, 0, 7); g.fill();
  g.strokeStyle = 'rgba(31,28,25,.35)'; g.lineWidth = 1; g.beginPath(); g.arc(ax, ay, 3.2 + 6 * dl, 0, 7); g.stroke();
  const s1 = Math.hypot(ex - ax, ly - ay), s2 = Math.abs(lx - dir * 14 - ex), len = (s1 + s2) * dl;
  g.strokeStyle = LINE; g.lineWidth = 1.3; g.beginPath(); g.moveTo(ax, ay);
  if (len <= s1) g.lineTo(ax + (ex - ax) * len / s1, ay + (ly - ay) * len / s1);
  else { g.lineTo(ex, ly); g.lineTo(ex + dir * (len - s1), ly); }
  g.stroke();
  if (tx <= 0) return;
  g.globalAlpha = out * tx; const dx = (1 - tx) * 10 * dir;
  g.textAlign = align; g.textBaseline = 'alphabetic';
  const nx = align === 'left' ? lx + (idx ? 34 : 0) : lx;
  if (idx) { g.fillStyle = ACC; g.font = `500 15px ${MONO}`; g.fillText(idx, lx + dx, ly - 6); }
  g.fillStyle = INK; g.font = `500 28px ${SANS}`; g.fillText(name, nx + dx, ly + 4);
  let w = g.measureText(name).width;
  if (spec) { g.fillStyle = DIM; g.font = `400 17px ${MONO}`; g.fillText(spec, nx + dx, ly + 30); w = Math.max(w, g.measureText(spec).width); }
  g.textAlign = 'left';
  if (tx > .99 && out > .99) {
    const x0 = align === 'left' ? lx : lx - w - 4, x1 = align === 'left' ? nx + w + 4 : lx;
    texts.push({ id, text: name + (spec ? ' ' + spec : ''), x0: Math.max(0, x0), y0: ly - 26, x1: Math.min(Wd, x1), y1: ly + (spec ? 36 : 12) });
  }
}

// dimension line between two 3D points; ext = [[from, to], ...] extension lines.
// Text sits on a small light plate (bright ground needs a light plate, not dark).
function dimension(t, o) {
  const { t0, t1, A, B, ext = [], text, id } = o;
  const k = eo(seg(t, t0, t0 + .55)), out = 1 - fade(t, t1 - .3, .3);
  if (k <= 0 || out <= 0) return;
  const a = proj(A), b = proj(B), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  g.globalAlpha = out; g.strokeStyle = ACC; g.lineWidth = 1.4;
  for (const [p, q] of ext) { const p1 = proj(p), q1 = proj(q); g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(p1[0] + (q1[0] - p1[0]) * k, p1[1] + (q1[1] - p1[1]) * k); g.stroke(); }
  g.beginPath(); g.moveTo(mx + (a[0] - mx) * k, my + (a[1] - my) * k); g.lineTo(mx + (b[0] - mx) * k, my + (b[1] - my) * k); g.stroke();
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  for (const p of [a, b]) { g.save(); g.translate(p[0], p[1]); g.rotate(ang - Math.PI / 4); g.beginPath(); g.moveTo(-6 * k, 0); g.lineTo(6 * k, 0); g.stroke(); g.restore(); }
  const tA = fade(t, t0 + .35, .3); if (tA <= 0) return;
  let ra = ang; if (ra > Math.PI / 2) ra -= Math.PI; if (ra < -Math.PI / 2) ra += Math.PI;
  g.save(); g.translate(mx, my); g.rotate(ra); g.globalAlpha = out * tA; g.textAlign = 'center';
  g.font = `500 22px ${MONO}`; const w = g.measureText(text).width;
  g.fillStyle = 'rgba(247,245,240,.88)'; g.fillRect(-w / 2 - 8, -34, w + 16, 30);
  g.fillStyle = INK; g.fillText(text, 0, -11);
  g.restore(); g.textAlign = 'left';
  if (tA > .99 && out > .99) texts.push({ id, text, x0: mx - w / 2 - 30, y0: my - 64, x1: mx + w / 2 + 30, y1: my + 30 });
}

const LAYER_LABELS = [
  { id: 'can', k: 'can', name: 'STEEL CAN', spec: '18 × 65 MM' },
  { id: 'cathode', k: 'cathode', name: 'CATHODE', spec: 'GOODENOUGH · 1980 · 4 V' },
  { id: 'separator', k: 'separator', name: 'SEPARATOR', spec: '' },
  { id: 'anode', k: 'anode', name: 'ANODE', spec: 'GRAPHITE ON COPPER' },
  { id: 'ions', k: 'ions', name: 'IONS', spec: 'SHUTTLE, NEVER METAL' },
];

function centred(t, o) {
  // a stamp / card line: centred text with fade in/out, no leader
  const { t0, t1, y, font, col = INK, text, id, rule = false } = o;
  const a = Math.min(fade(t, t0, .35), 1 - fade(t, t1 - .35, .35));
  if (a <= 0) return;
  g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  if (rule) { g.fillStyle = ACC; g.fillRect(Wd / 2 - 32, y - 44, 64, 4); }
  g.font = font; g.fillStyle = col; g.fillText(text, Wd / 2, y);
  g.textAlign = 'left';
  if (a > .99) texts.push({ id, text, x0: Wd / 2 - g.measureText(text).width / 2 - 8, y0: y - 40, x1: Wd / 2 + g.measureText(text).width / 2 + 8, y1: y + 10 });
}

export function drawOverlay(t, cam, ctx) {
  CAM = cam; Wd = ctx.W; Hd = ctx.H; texts = [];
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, Wd, Hd);
  const { world, anchors } = ctx;
  const wp = obj => { const v = new THREE.Vector3(); obj.getWorldPosition(v); return v; };
  // screen-right in world space (horizontal): dimension lines sit just outside
  // the object's silhouette on this side, never drawn across its face
  const right = new THREE.Vector3().setFromMatrixColumn(CAM.matrixWorld, 0); right.y = 0; right.normalize();
  const off = (v, d) => v.clone().addScaledVector(right, d);
  // labels never enter the subtitle band: nothing with text below y=1250
  const MAXLY = 1250;
  // 1 · five layer labels, right-hand column, staggered in as the cell lifts apart
  const LL = LBL.layers;
  if (t > LL.t0 - .05 && t < LL.t1 + .1) {
    const pts = LAYER_LABELS.map(o => proj(wp(anchors[o.k])));
    const ys = pts.map(p => Math.min(p[1], MAXLY));
    for (let it = 0; it < 4; it++) for (let i = 1; i < ys.length; i++) if (ys[i] - ys[i - 1] < 76) { const m = (ys[i] + ys[i - 1]) / 2; ys[i - 1] = m - 38; ys[i] = m + 38; }
    for (let i = 0; i < ys.length; i++) ys[i] = Math.min(ys[i], MAXLY);
    for (let i = ys.length - 1; i > 0; i--) if (ys[i] - ys[i - 1] < 76) ys[i - 1] = ys[i] - 76;
    LAYER_LABELS.forEach((o, i) => label(t, { id: o.id, t0: LL.t0 + i * LL.step, t1: LL.t1, a: pts[i], lx: 700, ly: ys[i], idx: String(i + 1).padStart(2, '0'), name: o.name, spec: o.spec }));
  }
  // 2 · Whittingham's lithium metal: a centred stamp in the upper safe zone,
  // not a column label — the column is already full at the metal's height and
  // a stamp here reads as the past, matching the Sony/Nobel stamps
  centred(t, { id: 'metal', t0: LBL.metal[0], t1: LBL.metal[1], y: 430, font: `500 22px ${MONO}`, text: 'LITHIUM METAL · WHITTINGHAM · 1972', rule: true });
  // 3 · Goodenough's cathode, macro: the 2.4 V -> 4 V dimension first, so the
  // macro label paints over it where they meet (the line passes behind text)
  if (t > LBL.dimV[0] - .05 && t < LBL.dimV[1] + .1) {
    dimension(t, { id: 'dimV', t0: LBL.dimV[0], t1: LBL.dimV[1],
      A: off(world('cathode', 0, 4, 0), 11), B: off(world('cathode', 0, 56, 0), 11),
      ext: [[off(world('cathode', 0, 4, 0), 7.4), off(world('cathode', 0, 4, 0), 13)], [off(world('cathode', 0, 56, 0), 7.4), off(world('cathode', 0, 56, 0), 13)]],
      text: '2.4 V → 4 V' });
  }
  if (t > LBL.cathode[0] - .05 && t < LBL.cathode[1] + .1) {
    const a = proj(wp(anchors.cathode));
    label(t, { id: 'cathodeM', t0: LBL.cathode[0], t1: LBL.cathode[1], a, lx: Math.min(a[0] + 130, 1060 - 340), ly: Math.min(a[1] - 140, MAXLY), name: 'LITHIUM COBALT OXIDE', spec: 'GOODENOUGH · OXFORD · 1980' });
  }
  // 4 · the dive: carbon anode + the ions themselves
  if (t > LBL.carbon[0] - .05 && t < LBL.carbon[1] + .1) {
    const a = proj(wp(anchors.anode));
    label(t, { id: 'carbon', t0: LBL.carbon[0], t1: LBL.carbon[1], a, lx: Math.min(a[0] + 110, 1060 - 200), ly: Math.min(a[1] - 150, MAXLY), name: 'CARBON', spec: 'YOSHINO · 1985' });
  }
  if (t > LBL.ions[0] - .05 && t < LBL.ions[1] + .1) {
    const a = proj(wp(anchors.ions));
    label(t, { id: 'ionsM', t0: LBL.ions[0], t1: LBL.ions[1], a, lx: Math.min(a[0] + 110, 1060 - 260), ly: Math.min(a[1] + 130, MAXLY), name: 'IONS', spec: 'SHUTTLE, NEVER METAL' });
  }
  // 5 · Sony + Nobel stamps, centred in the upper safe zone
  if (t > LBL.sony[0] - .05 && t < LBL.sony[1] + .1)
    centred(t, { id: 'sony', t0: LBL.sony[0], t1: LBL.sony[1], y: 430, font: `500 22px ${MONO}`, text: 'SONY · 1991 · HANDYCAM', rule: true });
  if (t > LBL.nobel[0] - .05 && t < LBL.nobel[1] + .1)
    centred(t, { id: 'nobel', t0: LBL.nobel[0], t1: LBL.nobel[1], y: 430, font: `500 22px ${MONO}`, text: 'NOBEL PRIZE · 2019', rule: true });
  // 6 · dimensions on the closed cell: 18 MM dia x 65 MM
  if (t > LBL.dimH[0] - .05 && t < LBL.dimH[1] + .1) {
    dimension(t, { id: 'dimH', t0: LBL.dimH[0], t1: LBL.dimH[1],
      A: off(world(null, 0, 0, 0), 11), B: off(world(null, 0, 65, 0), 11),
      ext: [[off(world(null, 0, 0, 0), 9), off(world(null, 0, 0, 0), 13)], [off(world(null, 0, 65, 0), 9), off(world(null, 0, 65, 0), 13)]],
      text: '65 MM' });
  }
  if (t > LBL.dimD[0] - .05 && t < LBL.dimD[1] + .1) {
    dimension(t, { id: 'dimD', t0: LBL.dimD[0], t1: LBL.dimD[1],
      A: off(world(null, 0, 68, 0), -9), B: off(world(null, 0, 68, 0), 9),
      ext: [[off(world(null, 0, 65, 0), -9), off(world(null, 0, 70, 0), -9)], [off(world(null, 0, 65, 0), 9), off(world(null, 0, 70, 0), 9)]],
      text: '18 MM ⌀' });
  }
  // 7 · title card (hook): two lines, upper safe zone, gone by 3.1 s
  if (t < 3.2) {
    const a = Math.min(fade(t, 0, .4), 1 - fade(t, 2.6, .5));
    if (a > 0) {
      g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillStyle = INK; g.font = `600 54px ${SANS}`;
      g.fillText('THE BATTERY IN YOUR POCKET', Wd / 2, 380);
      g.fillText('TOOK TWENTY YEARS', Wd / 2, 448);
      g.textAlign = 'left';
      if (a > .99) {
        texts.push({ id: 'title1', text: 'THE BATTERY IN YOUR POCKET', x0: 140, y0: 330, x1: 940, y1: 395 });
        texts.push({ id: 'title2', text: 'TOOK TWENTY YEARS', x0: 290, y0: 400, x1: 790, y1: 460 });
      }
    }
  }
  // 8 · end card: the closing question, centred, fades out before the loop point
  // so the final frame matches Frame 1
  if (t > T.card - .05 && t < T.cardOut + .1) {
    const a = Math.min(fade(t, T.card, .5), 1 - fade(t, 29.0, .7));
    if (a > 0) {
      g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillStyle = ACC; g.fillRect(Wd / 2 - 32, 330, 64, 4);
      g.fillStyle = INK; g.font = `500 40px ${SANS}`;
      const lines = ['What was the first gadget', 'you owned that never needed', 'a battery swap?'];
      lines.forEach((ln, i) => g.fillText(ln, Wd / 2, 400 + i * 52));
      g.textAlign = 'left';
      if (a > .99) texts.push({ id: 'cardQ', text: lines.join(' '), x0: 240, y0: 350, x1: 840, y1: 520 });
    }
  }
  // 9 · subtitles: centred strip at the bottom of the safe zone, a soft white
  // halo (shadowBlur, not a hard stroke) so they read over the dark cell as
  // well as the bright ground; no box. The closing question is NOT subtitled:
  // the end card already carries the same words, and showing them twice in
  // one frame reads as a mistake.
  const NOSUB = new URLSearchParams(location.search).has('nosub');
  for (const c of NOSUB ? [] : CUES) {
    if (c.id === 'v09') continue;
    if (t < c.t0 || t > c.t1) continue;
    const k = Math.min(fade(t, c.t0, .12), 1 - fade(t, c.t1 - .12, .12));
    if (k <= 0) continue;
    const { lines, font } = wrapSub(c.en);
    g.globalAlpha = k; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.font = font; g.fillStyle = INK; g.shadowColor = 'rgba(255,255,255,.9)'; g.shadowBlur = 10;
    const y0 = lines.length > 1 ? 1338 : 1380;
    lines.forEach((ln, i) => g.fillText(ln, Wd / 2, y0 + i * 42));
    g.shadowBlur = 0; g.textAlign = 'left';
    if (k > .99) texts.push({ id: 'sub-' + c.id, text: c.en, x0: 70, y0: y0 - 40, x1: 1010, y1: y0 + lines.length * 42 });
  }
  g.globalAlpha = 1;
}
