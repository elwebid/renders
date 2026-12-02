// Marks layer: anchored labels, pressure arrows, ratchet counter, subtitles, end card.
// Every label hangs on a 3D point projected each frame; every number on screen is in FACTS.md.
import * as THREE from 'three';
import { clamp, seg, ss, eo } from '/core/lib.js';
import * as TL from './timeline.js';

const { T, VO } = TL;
const cv = document.getElementById('ov'), g = cv.getContext('2d');
const SANS = '"Plex Sans", sans-serif', MONO = '"Plex Mono", monospace';
const INK = '#f1efe9', DIM = 'rgba(241,239,233,.62)', ACC = '#ff6b3d', LINE = 'rgba(241,239,233,.75)';
const SUB = { en: `500 32px ${SANS}`, safe: 1500 };

let CUES = null, texts = [];
export async function initOverlay() {
  try { CUES = await (await fetch('cues.json')).json(); }
  catch { CUES = VO.map((v, i) => ({ id: v.id, t0: v.t - .05, t1: Math.min(v.t + 2.6, VO[i + 1] ? VO[i + 1].t - .1 : T.card), en: v.subSplits.map(s => s.text).join(' ') })); }
}
export const overlayTexts = () => texts;
export function subcheck() {
  // measure each subtitle CUE (split lines), not each full voice line
  const out = []; let ok = true;
  for (const c of CUES) {
    g.font = SUB.en; const we = Math.round(g.measureText(c.en).width);
    const good = we <= SUB.safe; ok = ok && good;
    out.push({ id: c.id, en: c.en, we, ok: good });
  }
  return { safe: SUB.safe, ok, cues: out };
}

const v3 = new THREE.Vector3();
let CAM, Wd, Hd;
const proj = v => { v3.copy(v).project(CAM); return [(v3.x + 1) / 2 * Wd, (1 - v3.y) / 2 * Hd, v3.z]; };
const fade = (t, a, d = .3) => ss(seg(t, a, a + d));
// board coords from a barrel point: (x, th, r) -> [x, y, h] (asm y = -171)
const at = (x, th, r) => [x, -r * Math.sin(th), r * Math.cos(th) - 171];

// one label: anchor dot + leader (diagonal then horizontal) + index / name / spec
function label(t, o) {
  const { t0, t1, a, lx, ly, idx, name, spec, id, align = 'left' } = o;
  const dl = eo(seg(t, t0, t0 + .38)), tx = fade(t, t0 + .18, .32), out = 1 - fade(t, t1 - .3, .3);
  if (dl <= 0 || out <= 0) return;
  const [ax, ay] = a, dir = align === 'left' ? 1 : -1, ex = lx - dir * 34;
  g.globalAlpha = out;
  g.fillStyle = INK; g.beginPath(); g.arc(ax, ay, 3.2, 0, 7); g.fill();
  g.strokeStyle = 'rgba(241,239,233,.35)'; g.lineWidth = 1; g.beginPath(); g.arc(ax, ay, 3.2 + 6 * dl, 0, 7); g.stroke();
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
  g.fillStyle = INK; g.font = `500 30px ${SANS}`; g.fillText(name, nx + dx, ly + 4);
  let w = g.measureText(name).width;
  if (spec) { g.fillStyle = DIM; g.font = `400 17px ${MONO}`; g.fillText(spec, nx + dx, ly + 30); w = Math.max(w, g.measureText(spec).width); }
  g.textAlign = 'left';
  if (tx > .99 && out > .99) {
    const x0 = align === 'left' ? lx : lx - w - 4, x1 = align === 'left' ? nx + w + 4 : lx;
    texts.push({ id, text: name + (spec ? ' ' + spec : ''), x0: Math.max(0, x0), y0: ly - 26, x1: Math.min(Wd, x1), y1: ly + (spec ? 36 : 12) });
  }
}

// pressure arrow: a 3D arrow drawn in 2D from projected points, accent, with a head
function arrow(t, o) {
  const { t0, t1, A, B, id } = o;
  const k = eo(seg(t, t0, t0 + .5)), out = 1 - fade(t, t1 - .3, .3);
  if (k <= 0 || out <= 0) return;
  const a = proj(A), b = proj(B);
  const ex = a[0] + (b[0] - a[0]) * k, ey = a[1] + (b[1] - a[1]) * k;
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  g.globalAlpha = out; g.strokeStyle = ACC; g.lineWidth = 3; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(ex, ey); g.stroke();
  if (k > .85) {
    g.fillStyle = ACC; g.beginPath();
    g.moveTo(ex, ey);
    g.lineTo(ex - 14 * Math.cos(ang - .42), ey - 14 * Math.sin(ang - .42));
    g.lineTo(ex - 14 * Math.cos(ang + .42), ey - 14 * Math.sin(ang + .42));
    g.closePath(); g.fill();
  }
  if (k > .99 && out > .99) texts.push({ id, text: 'CABIN PRESSURE', x0: Math.min(a[0], b[0]) - 10, y0: Math.min(a[1], b[1]) - 10, x1: Math.max(a[0], b[0]) + 10, y1: Math.max(a[1], b[1]) + 10 });
}

const LABELS = [
  { id: 'frame', idx: '01', name: 'FUSELAGE SECTION', spec: 'Ø 3.76 m (BOEING)', t0: 2.5, t1: 12.0, a: () => at(80, -0.75, 188), lx: 1500, align: 'left' },
  { id: 'plug', idx: '02', name: 'MID EXIT DOOR PLUG', spec: '63 LB · ILLUSTRATIVE', t0: 2.5, t1: 36.0, a: (c) => at(0, -0.75, 190), plug: true, lx: 1500, align: 'left' },
  { id: 'door', idx: '03', name: 'ACTIVE EXIT DOOR', spec: 'HIGH-DENSITY LAYOUTS · USED', t0: 2.5, t1: 12.0, a: (c) => [230 + c.doorSlide, 100, 105], lx: 1500, align: 'left' },
  { id: 'pads', idx: '04', name: 'STOP PADS ×12', spec: 'FRAME FITTINGS', t0: 22.5, t1: 36.0, a: () => at(0, -0.49, 185), lx: 1500, align: 'left' },
  { id: 'bolts', idx: '05', name: 'RETENTION BOLTS ×4', spec: '2 GUIDE-TRACK · 2 ARRESTOR', t0: 48.0, t1: 57.0, a: () => at(19, -0.56, 190), bolt: true, lx: 1500, align: 'left' },
  { id: 'guide', idx: '06', name: 'UPPER GUIDE-TRACK ×2', spec: 'PREVENTS UPWARD SLIDE', t0: 50.0, t1: 57.0, a: () => at(19, -0.56, 190), bolt: true, lx: 1500, align: 'left' },
  { id: 'arrest', idx: '07', name: 'LOWER ARRESTOR ×2', spec: 'PREVENTS UPWARD SLIDE', t0: 52.0, t1: 57.0, a: () => at(19, -0.94, 190), bolt: true, lx: 1500, align: 'left' },
  { id: 'holes', idx: '08', name: 'EMPTY BOLT HOLES ×4', spec: 'NEVER INSTALLED', t0: 57.0, t1: 69.0, a: () => at(19, -0.56, 190), lx: 1500, align: 'left' },
];

export function drawOverlay(t, cam, ctx) {
  CAM = cam; Wd = ctx.W; Hd = ctx.H; texts = [];
  const { world, plugSlide, plugLift, boltLift, SLIDE, LIFT, doorSlide } = ctx;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, Wd, Hd);
  const plugOff = new THREE.Vector3().addScaledVector(SLIDE, plugSlide).addScaledVector(LIFT, plugLift);
  const boltOff = new THREE.Vector3(0, boltLift, 0);
  const anchor = o => {
    const p = world(...o.a(ctx));
    if (o.plug) p.add(plugOff);
    if (o.bolt) p.add(boltOff);
    return proj(p);
  };
  // 1 · title (opening, two-shot)
  if (t > T.title && t < 11.0) {
    const k = fade(t, T.title, .5), out = 1 - fade(t, 10.0, .8);
    g.globalAlpha = Math.min(k, out); g.textAlign = 'left';
    g.fillStyle = INK; g.font = `700 64px ${SANS}`;
    g.fillText('THE STOP-PAD', 110, 300 + (1 - k) * 10);
    g.fillStyle = ACC; g.fillText('PARADOX', 110, 374 + (1 - k) * 10);
    g.fillStyle = DIM; g.font = `400 20px ${MONO}`;
    g.fillText('& 4 MISSING BOLTS', 112, 420 + (1 - k) * 10);
    if (k > .99 && out > .99) {
      texts.push({ id: 'title', text: 'THE STOP-PAD PARADOX & 4 MISSING BOLTS', x0: 110, y0: 230, x1: 700, y1: 430 });
    }
  }
  // 2 · footnote (top right; fades out before the end card — the blown-off
  // plug crosses the top-right corner at 80–90 and the card carries its own source)
  if (t > 2.0 && t < T.card) {
    const k = fade(t, 2.0, .5) * (1 - fade(t, T.card - .5, .5));
    g.globalAlpha = k * .8; g.fillStyle = DIM; g.font = `400 15px ${MONO}`; g.textAlign = 'right';
    g.fillText('PLUG GEOMETRY ILLUSTRATIVE · FUSELAGE Ø 3.76 m (BOEING)', Wd - 48, 48);
    g.textAlign = 'left';
    if (k > .99) texts.push({ id: 'note', text: 'PLUG GEOMETRY ILLUSTRATIVE · FUSELAGE Ø 3.76 m (BOEING)', x0: Wd - 620, y0: 28, x1: Wd - 48, y1: 52 });
  }
  // 2b · wider callout (plug wider than the hole, no dimension — no sourced width)
  if (t > T.wider && t < T.pressure) {
    const k = fade(t, T.wider, .3), out = 1 - fade(t, T.pressure - .3, .3);
    g.globalAlpha = Math.min(k, out); g.fillStyle = ACC; g.font = `500 17px ${MONO}`; g.textAlign = 'center';
    g.fillText('PLUG WIDER THAN THE HOLE', 960, 120);
    g.textAlign = 'left';
    if (k > .99 && out > .99) texts.push({ id: 'wider', text: 'PLUG WIDER THAN THE HOLE', x0: 760, y0: 100, x1: 1160, y1: 124 });
  }
  // 3 · pressure arrows (three, pushing the plug outward onto the pads —
  // along LIFT, radially out at the side plug: from inside the barrel to the plug face)
  if (t > T.pressure - .05 && t < T.explode + .1) {
    arrow(t, { id: 'press', t0: T.pressure, t1: T.explode, A: new THREE.Vector3(-40, -84, 80), B: new THREE.Vector3(-40, -27, 133) });
    arrow(t, { id: 'press', t0: T.pressure + .2, t1: T.explode, A: new THREE.Vector3(0, -84, 80), B: new THREE.Vector3(0, -27, 133) });
    arrow(t, { id: 'press', t0: T.pressure + .4, t1: T.explode, A: new THREE.Vector3(40, -84, 80), B: new THREE.Vector3(40, -27, 133) });
    if (t > T.pressure + 1 && t < T.explode) {
      g.globalAlpha = 1 - fade(t, T.explode - .3, .3); g.fillStyle = ACC; g.font = `500 17px ${MONO}`; g.textAlign = 'center';
      g.fillText('CABIN PRESSURE', 960, 120);
      g.textAlign = 'left';
    }
    // the strain beat: a cross over the outward push — pressure alone cannot push it out
    if (t > T.strain && t < T.explode) {
      const k = fade(t, T.strain, .3);
      g.globalAlpha = k; g.strokeStyle = ACC; g.lineWidth = 4;
      const cx = 960, cy = 300;
      g.beginPath(); g.moveTo(cx - 26, cy - 26); g.lineTo(cx + 26, cy + 26); g.moveTo(cx + 26, cy - 26); g.lineTo(cx - 26, cy + 26); g.stroke();
    }
  }
  // 4 · labels (de-collided in one column on the right; sorted by ANCHOR height
  // so leaders never cross — labels stack in the same order as their dots)
  const vis = LABELS.filter(o => t > o.t0 - .05 && t < o.t1 + .1);
  if (vis.length) {
    const pts = vis.map(o => anchor(o));
    const order = pts.map((p, i) => i).sort((a, b) => pts[a][1] - pts[b][1]);
    const ys = order.map(i => pts[i][1]);
    for (let it = 0; it < 4; it++) for (let i = 1; i < ys.length; i++) if (ys[i] - ys[i - 1] < 76) { const m = (ys[i] + ys[i - 1]) / 2; ys[i - 1] = m - 38; ys[i] = m + 38; }
    order.forEach((oi, i) => { const o = vis[oi]; label(t, { id: o.id, t0: o.t0, t1: o.t1, a: pts[oi], lx: o.lx, ly: ys[i], idx: o.idx, name: o.name, spec: o.spec, align: o.align }); });
  }
  // 5 · ratchet counter (top left, mono)
  if (t > T.ratchet && t < T.ratchetEnd) {
    const u = clamp((t - T.ratchet) / 12, 0, 1);
    const cycle = Math.round(1 + u * 152);
    g.globalAlpha = 1; g.fillStyle = DIM; g.font = `400 20px ${MONO}`; g.textAlign = 'left';
    g.fillText('PRESSURIZATION CYCLE', 110, 180);
    g.fillStyle = ACC; g.font = `500 34px ${MONO}`;
    g.fillText(`${String(cycle).padStart(3, '0')} / 153`, 110, 224);
    // live readout: not pushed to texts — readcheck requires each text to hold
    // still for its full read time, and this number ticks every frame.
  }
  // 6 · subtitles: English line, centred, soft shadow, no box — over a soft
  // dark scrim at the bottom (the skin is bright; the shadow alone was not
  // enough, see the t_53 still) — a gradient, not a box, per the style.
  const NOSUB = new URLSearchParams(location.search).has('nosub');
  const subVis = NOSUB ? [] : CUES.filter(c => t >= c.t0 && t <= c.t1);
  if (subVis.length) {
    const k = Math.min(fade(t, subVis[0].t0, .12), 1 - fade(t, subVis[0].t1 - .12, .12));
    const gr = g.createLinearGradient(0, 920, 0, 1080);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${0.5 * k})`);
    g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(0, 920, Wd, 160);
  }
  for (const c of subVis) {
    const k = Math.min(fade(t, c.t0, .12), 1 - fade(t, c.t1 - .12, .12));
    g.globalAlpha = k; g.textAlign = 'center'; g.font = SUB.en;
    // black outline first (4 offset copies) — the skin is near-white in places
    // and the soft shadow alone did not hold there (see the t_53 still)
    g.shadowColor = 'rgba(0,0,0,0)'; g.shadowBlur = 0; g.fillStyle = 'rgba(0,0,0,.85)';
    for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) g.fillText(c.en, Wd / 2 + dx, 1010 + dy);
    g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 14;
    g.fillStyle = INK; g.fillText(c.en, Wd / 2, 1010);
    g.shadowBlur = 0; g.textAlign = 'left';
  }
  // 7 · end card — the factory open loop (appears at T.card, after the plug has
  // blown clear; the spoken question at T.q1 plays over the blow-off aftermath)
  const k0 = T.card;
  if (t > k0) {
    const items = [
      { id: 'cardT1', font: `700 56px ${SANS}`, col: INK, text: 'HOW DO FOUR BOLTS', y: 440, d: .1 },
      { id: 'cardT2', font: `700 56px ${SANS}`, col: ACC, text: 'VANISH INSIDE A BOEING FACTORY?', y: 508, d: .25 },
      { id: 'cardE', font: `400 30px ${SANS}`, col: INK, text: '14,830 FT · FLIGHT 154', y: 566, d: .45 },
      { id: 'cardS', font: `400 17px ${MONO}`, col: DIM, text: 'EPISODE 3 · SCENE 3 · ZERO MARGIN', y: 622, d: .6 },
      { id: 'cardC', font: `400 15px ${MONO}`, col: DIM, text: 'SOURCE: NTSB AIR-25-04 (JUN 2025)', y: 654, d: .7 },
    ];
    g.globalAlpha = fade(t, k0, .5); g.fillStyle = ACC; g.fillRect(150, 378, 46 * eo(seg(t, k0, k0 + .6)), 4);
    for (const it of items) {
      const a = fade(t, k0 + it.d, .45); if (a <= 0) continue;
      g.globalAlpha = a; g.font = it.font; g.fillStyle = it.col; g.fillText(it.text, 150, it.y + (1 - a) * 10);
      if (a > .99) texts.push({ id: it.id, text: it.text, x0: 150, y0: it.y - 60, x1: 150 + g.measureText(it.text).width, y1: it.y + 12 });
    }
  }
  g.globalAlpha = 1;
}
