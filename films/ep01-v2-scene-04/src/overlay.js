// Marks layer: anchored 3D leader labels, perspective dimension lines, single-language English subtitles, closing card.
// Follows styles/teardown/STYLE.md §3–§4 strictly. Every number on screen is sourced in FACTS.md.
import * as THREE from 'three';
import { clamp, seg, ss, eo } from '/core/lib.js';
import * as TL from './timeline.js';
import { WL, LOA, HALF_L, HALF_B, MAST_X, MAST_H, CB_STROKE } from './yacht.js';

const { T, LBL } = TL;
const cv = document.getElementById('ov'), g = cv.getContext('2d');
const SANS = '"Inter", sans-serif';
const MONO = '"JBMono", monospace';
const INK = '#f1efe9';
const DIM = 'rgba(241,239,233,0.62)';
const ACC = '#ff6b3d';
const LINE = 'rgba(241,239,233,0.75)';
const SUB = { en: `400 30px ${SANS}`, safe: 1620 };

let CUES = [];
let texts = [];

export async function initOverlay() {
  try {
    CUES = await (await fetch('cues.json')).json();
  } catch {
    CUES = [];
  }
}

export const overlayTexts = () => texts;

export function subcheck() {
  const out = [];
  let ok = true;
  g.font = SUB.en;
  for (const c of CUES) {
    const we = Math.round(g.measureText(c.en).width);
    const good = we <= SUB.safe;
    ok = ok && good;
    out.push({ id: c.id, en: c.en, we, ok: good });
  }
  return { safe: SUB.safe, ok, cues: out };
}

const v3 = new THREE.Vector3();
let CAM, Wd, Hd;
const proj = v => {
  v3.copy(v).project(CAM);
  return [(v3.x + 1) / 2 * Wd, (1 - v3.y) / 2 * Hd, v3.z];
};
const fade = (t, a, d = 0.3) => ss(seg(t, a, a + d));

// Anchored label: dot + pulse ring + diagonal-then-horizontal leader + accent 2-digit index + name + spec
function label(t, o) {
  const { t0, t1, a, lx, ly, idx, name, spec, id, align = 'left', plate = false } = o;
  const dl = eo(seg(t, t0, t0 + 0.38));
  const tx = fade(t, t0 + 0.18, 0.32);
  const out = 1 - fade(t, t1 - 0.30, 0.30);
  if (dl <= 0 || out <= 0) return;

  const [ax, ay] = a;
  const dir = align === 'left' ? 1 : -1;
  const ex = lx - dir * 32;

  g.globalAlpha = out;
  g.fillStyle = INK;
  g.beginPath(); g.arc(ax, ay, 3.4, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(241,239,233,0.36)';
  g.lineWidth = 1.1;
  g.beginPath(); g.arc(ax, ay, 3.4 + 6.5 * dl, 0, Math.PI * 2); g.stroke();

  const s1 = Math.hypot(ex - ax, ly - ay);
  const s2 = Math.abs(lx - dir * 14 - ex);
  const len = (s1 + s2) * dl;
  g.strokeStyle = LINE;
  g.lineWidth = 1.35;
  g.beginPath(); g.moveTo(ax, ay);
  if (len <= s1 && s1 > 1e-3) {
    g.lineTo(ax + (ex - ax) * len / s1, ay + (ly - ay) * len / s1);
  } else {
    g.lineTo(ex, ly);
    g.lineTo(ex + dir * (len - s1), ly);
  }
  g.stroke();

  if (tx <= 0) return;
  g.globalAlpha = out * tx;
  const dx = (1 - tx) * 10 * dir;
  g.textAlign = align;
  g.textBaseline = 'alphabetic';

  const nx = align === 'left' ? lx + (idx ? 34 : 0) : lx - (idx ? 34 : 0);
  g.font = `500 28px ${SANS}`;
  let w = g.measureText(name).width;
  if (spec) {
    g.font = `400 16px ${MONO}`;
    w = Math.max(w, g.measureText(spec).width);
  }
  if (plate) {
    const px0 = align === 'left' ? lx - 12 + dx : nx - w - 12 + dx;
    const pw = w + (idx ? 34 : 0) + 26;
    g.fillStyle = 'rgba(13,14,16,0.78)';
    g.fillRect(px0, ly - 28, pw, spec ? 68 : 42);
  }
  if (idx) {
    g.fillStyle = ACC;
    g.font = `500 15px ${MONO}`;
    g.fillText(idx, lx + dx, ly - 6);
  }
  g.fillStyle = INK;
  g.font = `500 28px ${SANS}`;
  g.fillText(name, nx + dx, ly + 4);
  if (spec) {
    g.fillStyle = DIM;
    g.font = `400 16px ${MONO}`;
    g.fillText(spec, nx + dx, ly + 28);
  }
  g.textAlign = 'left';

  if (tx > 0.99 && out > 0.99) {
    const x0 = align === 'left' ? lx : lx - w - 4;
    const x1 = align === 'left' ? nx + w + 4 : lx + 4;
    texts.push({
      id,
      text: name + (spec ? ' ' + spec : ''),
      x0: clamp(x0, 0, Wd),
      y0: clamp(ly - 24, 0, Hd),
      x1: clamp(x1, 0, Wd),
      y1: clamp(ly + (spec ? 34 : 12), 0, Hd),
    });
  }
}

// Perspective dimension line between two 3D world points with ticks, extension lines & dark plate
function dimension(t, o) {
  const { t0, t1, A, B, ext = [], text, id, sub, side = -1 } = o;
  const k = eo(seg(t, t0, t0 + 0.55));
  const out = 1 - fade(t, t1 - 0.30, 0.30);
  if (k <= 0 || out <= 0) return;

  const a = proj(A), b = proj(B);
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  g.globalAlpha = out;
  g.strokeStyle = ACC;
  g.lineWidth = 1.5;

  for (const [p, q] of ext) {
    const p1 = proj(p), q1 = proj(q);
    g.beginPath();
    g.moveTo(p1[0], p1[1]);
    g.lineTo(p1[0] + (q1[0] - p1[0]) * k, p1[1] + (q1[1] - p1[1]) * k);
    g.stroke();
  }
  g.beginPath();
  g.moveTo(mx + (a[0] - mx) * k, my + (a[1] - my) * k);
  g.lineTo(mx + (b[0] - mx) * k, my + (b[1] - my) * k);
  g.stroke();

  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  for (const p of [a, b]) {
    g.save();
    g.translate(p[0], p[1]);
    g.rotate(ang - Math.PI / 4);
    g.beginPath();
    g.moveTo(-6.5 * k, 0);
    g.lineTo(6.5 * k, 0);
    g.stroke();
    g.restore();
  }

  const tA = fade(t, t0 + 0.35, 0.30);
  if (tA <= 0) return;
  let ra = ang;
  if (ra > Math.PI / 2) ra -= Math.PI;
  if (ra < -Math.PI / 2) ra += Math.PI;

  g.save();
  g.translate(mx, my);
  g.rotate(ra);
  g.globalAlpha = out * tA;
  g.textAlign = 'center';
  g.font = `500 21px ${MONO}`;
  const w = g.measureText(text).width;
  const oy = side < 0 ? -36 : 8;
  g.fillStyle = 'rgba(13,14,16,0.78)';
  g.fillRect(-w / 2 - 9, oy, w + 18, 29);
  g.fillStyle = INK;
  g.fillText(text, 0, oy + 22);
  if (sub) {
    g.font = `500 13px ${MONO}`;
    g.fillStyle = DIM;
    g.fillText(sub, 0, oy - 7);
  }
  g.restore();
  g.textAlign = 'left';

  if (tA > 0.99 && out > 0.99) {
    texts.push({
      id,
      text: (sub ? sub + ' ' : '') + text,
      x0: clamp(mx - w / 2 - 20, 0, Wd),
      y0: clamp(my - 55, 0, Hd),
      x1: clamp(mx + w / 2 + 20, 0, Wd),
      y1: clamp(my + 45, 0, Hd),
    });
  }
}

const LAYER_LABELS = [
  { id: 'lbl_rig',   k: 'rigging',        a: [MAST_X - 0.75, WL + 48.6, 3.7], name: 'Standing Rigging',      spec: 'Spreaders & Shroud Web' },
  { id: 'lbl_mast',  k: 'mast',           a: [MAST_X,        WL + 21.5, 0.4], name: 'Aluminium Mast & Boom', spec: '72.25 m · Sails Furled' },
  { id: 'lbl_super', k: 'superstructure', a: [4.5,           WL + 5.0,  3.2], name: 'Superstructure',        spec: 'Wheelhouse & Flybridge' },
  { id: 'lbl_hull',  k: 'hull',           a: [11.5,          WL + 1.5,  5.0], name: 'Aluminium Hull',        spec: '55.9 m × 11.5 m' },
  { id: 'lbl_trunk', k: 'trunk',          a: [9.4,           WL - 0.5,  1.2], name: 'Keel Trunk',            spec: 'Hydraulic Guide Bay' },
  { id: 'lbl_cb',    k: 'centreboard',    a: [8.4,           WL - 8.2,  0.5], name: 'Centreboard',           spec: 'Retractable Ballast' },
];

export function drawOverlay(t, cam, ctx) {
  CAM = cam; Wd = ctx.W; Hd = ctx.H; texts = [];
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, Wd, Hd);

  const { world, cruiserPos, cbRetract, anchors } = ctx;

  // 1 · Act I: 10-meter coastal cruiser label (1.50 – 7.20 s)
  if (t > LBL.cruiser[0] - 0.05 && t < LBL.cruiser[1] + 0.1) {
    const a = proj(new THREE.Vector3(cruiserPos.x + 0.75, cruiserPos.y + 8.6, cruiserPos.z));
    label(t, {
      id: 'cruiser', t0: LBL.cruiser[0], t1: LBL.cruiser[1],
      a, lx: 1295, ly: 315, idx: '01',
      name: '10 m Coastal Cruiser', spec: 'Bare Rig · Minimal Windage',
    });
  }

  // 2 · Act I: Scale contrast label on Bayesian (8.60 – 13.40 s)
  if (t > LBL.scaleCmp[0] - 0.05 && t < LBL.scaleCmp[1] + 0.1) {
    const a = proj(world('mast', MAST_X, WL + 42.0, 0.5));
    label(t, {
      id: 'scaleCmp', t0: LBL.scaleCmp[0], t1: LBL.scaleCmp[1],
      a, lx: 1320, ly: 295, idx: '02',
      name: '55.9 m Superyacht', spec: '72.25 m Mast',
    });
  }

  // 3 · Act II: Six exploded assemblies down right column (17.25 – 28.00 s)
  const LL = LBL.layers;
  if (t > LL.t0 - 0.05 && t < LL.t1 + 0.1) {
    const pts = LAYER_LABELS.map(o => proj(world(o.k, ...o.a)));
    // Clean, steady right-column vertical spacing (even rhythm, never clips subtitle zone)
    const ys = [168, 294, 420, 546, 672, 798];
    LAYER_LABELS.forEach((o, i) => {
      label(t, {
        id: o.id,
        t0: LL.t0 + i * LL.step,
        t1: LL.t1,
        a: pts[i],
        lx: 1378,
        ly: ys[i],
        idx: String(i + 1).padStart(2, '0'),
        name: o.name,
        spec: o.spec,
      });
    });
  }

  // 4 · Act II: Bare-pole windage callout on left side of mast (23.10 – 28.00 s)
  if (t > LBL.windage[0] - 0.05 && t < LBL.windage[1] + 0.1) {
    const a = proj(world('mast', MAST_X - 0.6, WL + 34.0, 3.2));
    label(t, {
      id: 'windage', t0: LBL.windage[0], t1: LBL.windage[1],
      a, lx: 470, ly: 325, align: 'right',
      name: 'Bare-Pole Windage', spec: 'Permanent Rigid Sail',
    });
  }

  // 5 · Act II: Macro crane labels along mast, spreaders & furled boom (29.20 – 35.40 s)
  if (t > LBL.rigMacro1[0] - 0.05 && t < LBL.rigMacro1[1] + 0.1) {
    const a1 = proj(world('mast', MAST_X, WL + 30.0, 0.5));
    label(t, {
      id: 'rigMacro1', t0: LBL.rigMacro1[0], t1: LBL.rigMacro1[1],
      a: a1, lx: 1365, ly: 295, idx: '01', plate: true,
      name: '72.25 m Mast', spec: 'Permanent Rigid Sail',
    });
  }
  if (t > LBL.rigMacro2[0] - 0.05 && t < LBL.rigMacro2[1] + 0.1) {
    const a2 = proj(world('mast', MAST_X - 7.5, WL + 6.6, 0.5));
    label(t, {
      id: 'rigMacro2', t0: LBL.rigMacro2[0], t1: LBL.rigMacro2[1],
      a: a2, lx: 1365, ly: 605, idx: '02', plate: true,
      name: 'Sails Furled', spec: 'Zero Sail Hoisted',
    });
  }

  // 6 · Act III: Inside the gap — CG ↑ (upper right) & Centreboard UP (lower right) — zero crossing leaders!
  if (t > LBL.cgLabel[0] - 0.05 && t < LBL.cgLabel[1] + 0.1) {
    const cgY = anchors.cgBaseY + cbRetract * 3.2;
    const a = proj(world('trunk', anchors.cgRailX, cgY, anchors.cgRailZ));
    label(t, {
      id: 'cgLabel', t0: LBL.cgLabel[0], t1: LBL.cgLabel[1],
      a, lx: 1355, ly: 280, idx: '03',
      name: 'Higher Centre of Gravity', spec: 'Reduced Righting Leverage',
    });
  }
  if (t > LBL.cbLabel[0] - 0.05 && t < LBL.cbLabel[1] + 0.1) {
    const a = proj(world('centreboard', anchors.trunkX + 2.2, anchors.cbBotLowered + 0.72, 0.75));
    label(t, {
      id: 'cbLabel', t0: LBL.cbLabel[0], t1: LBL.cbLabel[1],
      a, lx: 1355, ly: 635, idx: '04',
      name: 'Retractable Centreboard', spec: 'Slides Up Into Hull Trunk',
    });
  }

  // 7 · Act IV: SIB compliance tag on reassembled vessel (56.25 – 62.60 s)
  if (t > LBL.sibTag[0] - 0.05 && t < LBL.sibTag[1] + 0.1) {
    const a = proj(world('hull', -12.0, WL + 3.2, 4.4));
    label(t, {
      id: 'sibTag', t0: LBL.sibTag[0], t1: LBL.sibTag[1],
      a, lx: 465, ly: 315, align: 'right', idx: '05',
      name: 'SIB Compliant', spec: 'Aug 18–19 · Raised Keel',
    });
  }

  // 8 · Act IV: Perspective dimension lines drawn on the closed vessel (58.50 – 64.50 s)
  if (t > LBL.dimL[0] - 0.05 && t < LBL.dimM[1] + 0.1) {
    // LOA 55.9 m along starboard waterline floor datum
    const yD = WL - 3.6, zF = HALF_B + 5.5;
    dimension(t, {
      id: 'dimL', t0: LBL.dimL[0], t1: LBL.dimL[1],
      A: world(null, -HALF_L, yD, zF), B: world(null, HALF_L, yD, zF),
      ext: [
        [world(null, -HALF_L, yD + 2.2, HALF_B * 0.7), world(null, -HALF_L, yD, zF + 1.4)],
        [world(null,  HALF_L, yD + 4.5, 0.5),          world(null,  HALF_L, yD, zF + 1.4)],
      ],
      text: '55.9 m', sub: 'LOA', side: 1,
    });
    // Beam 11.5 m across stern
    const xB = -HALF_L - 4.8;
    dimension(t, {
      id: 'dimB', t0: LBL.dimB[0], t1: LBL.dimB[1],
      A: world(null, xB, yD, -HALF_B), B: world(null, xB, yD, HALF_B),
      ext: [
        [world(null, -HALF_L + 1.5, yD + 2.0, -HALF_B), world(null, xB - 1.2, yD, -HALF_B)],
        [world(null, -HALF_L + 1.5, yD + 2.0,  HALF_B), world(null, xB - 1.2, yD,  HALF_B)],
      ],
      text: '11.5 m', sub: 'BEAM', side: 1,
    });
    // Mast height 72.25 m above waterline
    const xM = MAST_X + 14.0;
    dimension(t, {
      id: 'dimM', t0: LBL.dimM[0], t1: LBL.dimM[1],
      A: world(null, xM, WL, 0), B: world(null, xM, WL + MAST_H, 0),
      ext: [
        [world(null, MAST_X + 3.0, WL, 0),          world(null, xM + 1.8, WL, 0)],
        [world(null, MAST_X + 0.8, WL + MAST_H, 0), world(null, xM + 1.8, WL + MAST_H, 0)],
      ],
      text: '72.25 m', sub: 'MAST', side: -1,
    });
  }

  // 9 · Subtitles: clean centered single-line English strip (no box, soft shadow)
  const NOSUB = new URLSearchParams(location.search).has('nosub');
  if (!NOSUB) {
    for (const c of CUES) {
      if (t < c.t0 || t > c.t1) continue;
      const k = Math.min(fade(t, c.t0, 0.12), 1 - fade(t, c.t1 - 0.12, 0.12));
      g.globalAlpha = k;
      g.textAlign = 'center';
      g.shadowColor = 'rgba(0,0,0,0.82)';
      g.shadowBlur = 16;
      g.fillStyle = INK;
      g.font = SUB.en;
      g.fillText(c.en, Wd / 2, 1008);
      g.shadowBlur = 0;
      g.textAlign = 'left';
    }
  }

  // 10 · Closing documentation card on left third (69.80 – 75.00 s; no LemoLab branding!)
  const k0 = T.card;
  if (t > k0) {
    const items = [
      { id: 'cardT',   font: `500 66px ${SANS}`, col: INK, text: 'Bare-Pole Stability',                           y: 446, d: 0.08 },
      { id: 'cardE',   font: `300 28px ${SANS}`, col: INK, text: 'S/Y Bayesian · Aug 18–19, 2024',                y: 498, d: 0.20 },
      { id: 'cardS',   font: `400 16px ${MONO}`, col: DIM, text: 'SIB COMPLIANT · SAILS FURLED · KEEL RAISED',    y: 566, d: 0.32 },
      { id: 'cardSrc', font: `400 15px ${MONO}`, col: DIM, text: 'SOURCE: UK MAIB REPORT NO. 22/2026',            y: 598, d: 0.42 },
      { id: 'cardMod', font: `400 14px ${MONO}`, col: DIM, text: '3D MODEL · PUBLISHED DIMENSIONS',               y: 630, d: 0.52 },
    ];
    g.globalAlpha = fade(t, k0, 0.45);
    g.fillStyle = ACC;
    g.fillRect(142, 366, 54 * eo(seg(t, k0, k0 + 0.55)), 4);
    for (const it of items) {
      const a = fade(t, k0 + it.d, 0.40);
      if (a <= 0) continue;
      g.globalAlpha = a;
      g.font = it.font;
      g.fillStyle = it.col;
      g.fillText(it.text, 142, it.y + (1 - a) * 10);
      if (a > 0.99) {
        texts.push({
          id: it.id,
          text: it.text,
          x0: 142,
          y0: clamp(it.y - 68, 0, Hd),
          x1: clamp(142 + g.measureText(it.text).width + 4, 0, Wd),
          y1: clamp(it.y + 12, 0, Hd),
        });
      }
    }
  }
  g.globalAlpha = 1;
}
