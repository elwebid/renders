// Marks layer: anchored labels, pressure arrows, the 19-dot count, the creep
// counter, subtitles, end card. Precise-mechanism look: pale ground, ink
// text, one accent, a colour dot in the system hue per label.
// Every label hangs on a 3D point projected each frame; every number on
// screen is in FACTS.md.
import * as THREE from 'three';
import { clamp, seg, ss, eo } from '/core/lib.js';
import * as TL from './timeline.js';

const { T, VO } = TL;
const cv = document.getElementById('ov'), g = cv.getContext('2d');
const SANS = '"Plex Sans", sans-serif', MONO = '"Plex Mono", monospace';
const INK = '#25282D', DIM = 'rgba(37,40,45,.62)', ACC = '#E8472A';
const POWER = '#E6B94F', TRANS = '#79B09F', REG = '#8A97D4';
const LINE = 'rgba(37,40,45,.75)', PAPER = '#F3F0EA';
const SUB = { en: `500 30px ${SANS}`, safe: 1500 };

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

// one label: anchor dot + leader (diagonal then horizontal) + colour dot / name / spec
function label(t, o) {
  const { t0, t1, a, lx, ly, idx, name, spec, id, align = 'left', dot = INK } = o;
  const dl = eo(seg(t, t0, t0 + .38)), tx = fade(t, t0 + .18, .32), out = 1 - fade(t, t1 - .3, .3);
  if (dl <= 0 || out <= 0) return;
  const [ax, ay] = a, dir = align === 'left' ? 1 : -1, ex = lx - dir * 34;
  g.globalAlpha = out;
  g.fillStyle = INK; g.beginPath(); g.arc(ax, ay, 3.2, 0, 7); g.fill();
  g.strokeStyle = 'rgba(37,40,45,.35)'; g.lineWidth = 1; g.beginPath(); g.arc(ax, ay, 3.2 + 6 * dl, 0, 7); g.stroke();
  const s1 = Math.hypot(ex - ax, ly - ay), s2 = Math.abs(lx - dir * 14 - ex), len = (s1 + s2) * dl;
  g.strokeStyle = LINE; g.lineWidth = 1.3; g.beginPath(); g.moveTo(ax, ay);
  if (len <= s1) g.lineTo(ax + (ex - ax) * len / s1, ay + (ly - ay) * len / s1);
  else { g.lineTo(ex, ly); g.lineTo(ex + dir * (len - s1), ly); }
  g.stroke();
  if (tx <= 0) return;
  g.globalAlpha = out * tx; const dx = (1 - tx) * 10 * dir;
  g.textAlign = align; g.textBaseline = 'alphabetic';
  const nx = align === 'left' ? lx + (idx ? 34 : 0) : lx;
  if (idx) { g.fillStyle = dot; g.beginPath(); g.arc(lx + 8 + dx, ly - 12, 7, 0, 7); g.fill(); g.fillStyle = INK; g.font = `500 15px ${MONO}`; g.fillText(idx, lx + 22 + dx, ly - 6); }
  g.fillStyle = INK; g.font = `500 30px ${SANS}`; g.fillText(name, nx + dx, ly + 4);
  let w = g.measureText(name).width;
  if (spec) { g.fillStyle = DIM; g.font = `400 17px ${MONO}`; g.fillText(spec, nx + dx, ly + 30); w = Math.max(w, g.measureText(spec).width); }
  g.textAlign = 'left';
  if (tx > .99 && out > .99) {
    const x0 = align === 'left' ? lx : lx - w - 4, x1 = align === 'left' ? nx + w + 4 : lx;
    texts.push({ id, text: name + (spec ? ' ' + spec : ''), x0: Math.max(0, x0), y0: ly - 26, x1: Math.min(Wd, x1), y1: ly + (spec ? 36 : 12) });
  }
}

// pressure arrow: a 3D arrow drawn in 2D from projected points, yellow, with a head
function arrow(t, o) {
  const { t0, t1, A, B, id } = o;
  const k = eo(seg(t, t0, t0 + .5)), out = 1 - fade(t, t1 - .3, .3);
  if (k <= 0 || out <= 0) return;
  const a = proj(A), b = proj(B);
  const ex = a[0] + (b[0] - a[0]) * k, ey = a[1] + (b[1] - a[1]) * k;
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  g.globalAlpha = out; g.strokeStyle = POWER; g.lineWidth = 3; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(ex, ey); g.stroke();
  if (k > .85) {
    g.fillStyle = POWER; g.beginPath();
    g.moveTo(ex, ey);
    g.lineTo(ex - 14 * Math.cos(ang - .42), ey - 14 * Math.sin(ang - .42));
    g.lineTo(ex - 14 * Math.cos(ang + .42), ey - 14 * Math.sin(ang + .42));
    g.closePath(); g.fill();
  }
  if (k > .99 && out > .99) texts.push({ id, text: 'CABIN PRESSURE', x0: Math.min(a[0], b[0]) - 10, y0: Math.min(a[1], b[1]) - 10, x1: Math.max(a[0], b[0]) + 10, y1: Math.max(a[1], b[1]) + 10 });
}

const LABELS = [
  { id: 'frame', idx: '01', name: 'FUSELAGE SECTION', spec: 'Ø 3.76 m (BOEING)', t0: 2.0, t1: 10.0, a: () => at(80, 0.0, 188), lx: 1350, align: 'left', dot: INK },
  { id: 'plug', idx: '02', name: 'MID EXIT DOOR PLUG', spec: '63 LB · ILLUSTRATIVE', t0: 10.0, t1: 32.0, a: () => at(0, 0.12, 190), plug: true, lx: 1350, align: 'left', dot: INK },
  { id: 'pads', idx: '03', name: 'STOP PADS ×12', spec: 'TRANSMISSION · CARRY THE LOAD', t0: 12.0, t1: 32.0, a: () => at(0, 0.38, 185), lx: 1350, align: 'left', dot: TRANS },
  { id: 'bolts', idx: '04', name: 'RETENTION BOLTS ×4', spec: 'CONTROL · PREVENT UPWARD SLIDE', t0: 14.0, t1: 32.0, a: () => at(19, -0.07, 190), bolt: true, lx: 1350, align: 'left', dot: REG },
  { id: 'sec', idx: '05', name: 'SECONDARY RETENTION ×2', spec: 'A-25-33 · THE FIX', t0: 24.0, t1: 54.0, a: () => at(20, -0.07, 194), sec: true, lx: 1350, align: 'left', dot: ACC },
  { id: 'lip', idx: '06', name: 'CATCH LIP', spec: 'BLOCKS UPWARD CREEP', t0: 44.0, t1: 54.0, a: () => at(20, -0.078, 196), sec: true, lx: 1350, align: 'left', dot: ACC },
  { id: 'gap', idx: '07', name: 'VISIBLE GAP', spec: 'INCOMPLETE CLOSURE', t0: 54.0, t1: 64.0, a: () => at(0, 0.12, 198), plug: true, lx: 1350, align: 'left', dot: ACC },
];

export function drawOverlay(t, cam, ctx) {
  CAM = cam; Wd = ctx.W; Hd = ctx.H; texts = [];
  const { world, plugSlide, plugLift, secIn, secOpen, SLIDE, LIFT } = ctx;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, Wd, Hd);
  const plugOff = new THREE.Vector3().addScaledVector(SLIDE, plugSlide).addScaledVector(LIFT, plugLift);
  const secOff = new THREE.Vector3().addScaledVector(LIFT, secIn);
  const anchor = o => {
    const p = world(...o.a());
    if (o.plug) p.add(plugOff);
    if (o.sec) p.add(secOff);
    return proj(p);
  };
  // 1 · title (opening)
  if (t > T.title && t < 10.0) {
    const k = fade(t, T.title, .5), out = 1 - fade(t, 9.0, .8);
    g.globalAlpha = Math.min(k, out); g.textAlign = 'left';
    g.fillStyle = INK; g.font = `700 64px ${SANS}`;
    g.fillText('THE 2026', 110, 300 + (1 - k) * 10);
    g.fillStyle = ACC; g.fillText('HARDWARE FIX', 110, 374 + (1 - k) * 10);
    g.fillStyle = DIM; g.font = `400 20px ${MONO}`;
    g.fillText('TWO SECONDARY RETENTION DEVICES', 112, 420 + (1 - k) * 10);
    if (k > .99 && out > .99) {
      texts.push({ id: 'title', text: 'THE 2026 HARDWARE FIX · TWO SECONDARY RETENTION DEVICES', x0: 110, y0: 230, x1: 700, y1: 430 });
    }
  }
  // 2 · footnote (top right, whole film)
  if (t > 2.0) {
    const k = fade(t, 2.0, .5);
    g.globalAlpha = k * .8; g.fillStyle = DIM; g.font = `400 15px ${MONO}`; g.textAlign = 'right';
    g.fillText('SECONDARY DEVICES ILLUSTRATIVE · FUSELAGE Ø 3.76 m (BOEING)', Wd - 48, 48);
    g.textAlign = 'left';
    if (k > .99) texts.push({ id: 'note', text: 'SECONDARY DEVICES ILLUSTRATIVE · FUSELAGE Ø 3.76 m (BOEING)', x0: Wd - 680, y0: 28, x1: Wd - 48, y1: 52 });
  }
  // 3 · the 19-dot count (10–18 s): 8 violet (Boeing) + 11 neutral (FAA),
  // the report's §4.1 split. One dot per 0.35 s from 11.0.
  if (t > T.count && t < 26.0) {
    const n = Math.min(19, Math.floor((t - T.dotsStart) / 0.35) + 1);
    const k = fade(t, T.count, .5), out = 1 - fade(t, 24.0, 1.5);
    g.globalAlpha = Math.min(k, out);
    g.fillStyle = INK; g.font = `700 200px ${SANS}`; g.textAlign = 'left';
    g.fillText('8', 110, 380);
    g.fillStyle = INK; g.font = `700 54px ${SANS}`;
    g.fillText('TO BOEING', 340, 300);
    g.fillText('OF 19 NEW', 340, 368);
    g.fillStyle = DIM; g.font = `400 20px ${MONO}`;
    g.fillText('NTSB AIR-25-04 · §4.1 · A-25-26…33', 340, 410);
    for (let i = 0; i < n; i++) {
      g.fillStyle = i < 8 ? REG : INK;
      // dots sit low on the frame (y 820), below the plug, so they never
      // cross the 3D scene while the camera is close for the creep. They
      // start at x 200 so the fuselage's left edge does not clip the labels.
      g.beginPath(); g.arc(200 + i * 60, 820, 16, 0, 7); g.fill();
    }
    if (n >= 8) {
      g.fillStyle = REG; g.font = `500 20px ${MONO}`;
      g.fillText('8 · TO BOEING', 200, 880);
    }
    if (n === 19) {
      g.fillStyle = INK; g.font = `500 20px ${MONO}`;
      g.fillText('11 · TO THE FAA', 680, 880);
      g.fillText('ONE DOT = ONE RECOMMENDATION', 200, 920);
    }
    g.textAlign = 'left';
    if (k > .99 && out > .99 && n === 19) {
      texts.push({ id: 'count', text: '8 TO BOEING OF 19 NEW · NTSB AIR-25-04 §4.1', x0: 110, y0: 200, x1: 900, y1: 420 });
    }
  }
  // 4 · pressure arrows (yellow, pushing the plug outward onto the pads).
  // They run during the creep and the test, but stop at the contact — the
  // close-up is about the lip, not the arrows.
  if ((t > T.creep - .05 && t < T.creepEnd + .1) || (t > T.test - .05 && t < T.contact + .1)) {
    const t0 = t < T.creepEnd + .1 ? T.creep : T.test, t1 = t < T.creepEnd + .1 ? T.creepEnd : T.contact;
    arrow(t, { id: 'press', t0, t1, A: new THREE.Vector3(-40, 60, -20), B: new THREE.Vector3(-40, 16, -18) });
    arrow(t, { id: 'press', t0: t0 + .2, t1, A: new THREE.Vector3(0, 60, -20), B: new THREE.Vector3(0, 16, -18) });
    arrow(t, { id: 'press', t0: t0 + .4, t1, A: new THREE.Vector3(40, 60, -20), B: new THREE.Vector3(40, 16, -18) });
    if (t > t0 + 1 && t < t1) {
      g.globalAlpha = 1 - fade(t, t1 - .3, .3); g.fillStyle = POWER; g.font = `500 17px ${MONO}`; g.textAlign = 'center';
      g.fillText('CABIN PRESSURE', 960, 120);
      g.textAlign = 'left';
    }
  }
  // 5 · labels (de-collided in one column on the right)
  const vis = LABELS.filter(o => t > o.t0 - .05 && t < o.t1 + .1);
  if (vis.length) {
    const pts = vis.map(o => anchor(o));
    const ys = pts.map(p => p[1]);
    for (let it = 0; it < 4; it++) for (let i = 1; i < ys.length; i++) if (ys[i] - ys[i - 1] < 76) { const m = (ys[i] + ys[i - 1]) / 2; ys[i - 1] = m - 38; ys[i] = m + 38; }
    vis.forEach((o, i) => label(t, { id: o.id, t0: o.t0, t1: o.t1, a: pts[i], lx: o.lx, ly: ys[i], idx: o.idx, name: o.name, spec: o.spec, align: o.align, dot: o.dot }));
  }
  // 6 · creep counter (top left, mono) — the plug's upward slide in mm.
  // Live readout: not pushed to texts (readcheck needs each text to hold
  // still for its full read time, and this number ticks every frame).
  if ((t > T.creep && t < T.creepEnd) || (t > T.test + 4 && t < T.slowEnd)) {
    // The creep ratchets 0→120 mm in 6 steps of 20; the test creeps to 60 mm
    // and is caught. Rounded to the nearest 10 so the strain oscillation
    // (±3 mm) does not jitter the readout.
    const mm = Math.round(plugSlide * 10 / 10) * 10;
    g.globalAlpha = 1; g.fillStyle = DIM; g.font = `400 20px ${MONO}`; g.textAlign = 'left';
    g.fillText('UPWARD CREEP', 110, 180);
    g.fillStyle = ACC; g.font = `500 34px ${MONO}`;
    g.fillText(`+${String(mm).padStart(2, '0')} MM`, 110, 224);
    g.textAlign = 'left';
  }
  // 7 · the catch (44–54 s): the tab meets the lip — a single accent line.
  if (t > T.contact && t < T.slowEnd + 4) {
    const k = fade(t, T.contact, .4), out = 1 - fade(t, T.slowEnd + 3, 1);
    g.globalAlpha = Math.min(k, out); g.textAlign = 'left';
    g.fillStyle = ACC; g.font = `700 54px ${SANS}`;
    g.fillText('CANNOT CREEP UPWARD.', 110, 300);
    g.fillStyle = INK; g.font = `500 30px ${SANS}`;
    g.fillText('THE CATCH LIP HOLDS THE PLUG.', 110, 350);
    if (k > .99 && out > .99) {
      texts.push({ id: 'catch', text: 'CANNOT CREEP UPWARD. THE CATCH LIP HOLDS THE PLUG.', x0: 110, y0: 240, x1: 900, y1: 360 });
    }
  }
  // 8 · the visible check (54–64 s): the plug sits proud.
  if (t > T.visible && t < T.seat + 2) {
    const k = fade(t, T.visible, .4), out = 1 - fade(t, T.seat + 1, 1);
    g.globalAlpha = Math.min(k, out); g.textAlign = 'left';
    g.fillStyle = ACC; g.font = `700 54px ${SANS}`;
    g.fillText('INCOMPLETE CLOSURE', 110, 300);
    g.fillStyle = INK; g.font = `500 30px ${SANS}`;
    g.fillText('IS VISIBLY OBVIOUS.', 110, 350);
    if (k > .99 && out > .99) {
      texts.push({ id: 'vischeck', text: 'INCOMPLETE CLOSURE IS VISIBLY OBVIOUS.', x0: 110, y0: 240, x1: 900, y1: 360 });
    }
  }
  // 9 · subtitles: bottom-LEFT, no plate (the style), ink on the pale ground
  // with a light halo so the text holds over the neutral fuselage.
  const NOSUB = new URLSearchParams(location.search).has('nosub');
  const subVis = NOSUB ? [] : CUES.filter(c => t >= c.t0 && t <= c.t1);
  for (const c of subVis) {
    const k = Math.min(fade(t, c.t0, .12), 1 - fade(t, c.t1 - .12, .12));
    g.globalAlpha = k; g.textAlign = 'left'; g.font = SUB.en;
    g.fillStyle = 'rgba(243,240,234,.92)';
    for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) g.fillText(c.en, 110 + dx, 1010 + dy);
    g.fillStyle = INK; g.fillText(c.en, 110, 1010);
    g.textAlign = 'left';
  }
  // 10 · end card
  const k0 = T.card;
  if (t > k0) {
    const items = [
      { id: 'cardT', font: `700 64px ${SANS}`, col: INK, text: 'GOOD ENGINEERING', y: 470, d: .1 },
      { id: 'cardE', font: `700 64px ${SANS}`, col: ACC, text: 'CATCHES HUMAN ERROR.', y: 544, d: .25 },
      { id: 'cardS', font: `400 17px ${MONO}`, col: DIM, text: 'FLEET-WIDE ROLLOUT · 2026', y: 600, d: .45 },
      { id: 'cardC', font: `400 15px ${MONO}`, col: DIM, text: 'SOURCE: NTSB AIR-25-04 (JUN 2025)', y: 632, d: .55 },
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
