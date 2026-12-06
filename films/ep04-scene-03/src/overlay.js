// 2D Engineering Marks & Subtitle Overlay — strictly aligned with styles/teardown/STYLE.md §3-4.
// Every leader label & dimension line projects from live 3D world coordinates every frame.
// Single-language English subtitles centered in the bottom 12% with soft shadow (no box).
import * as THREE from 'three';
import { clamp, seg, ss, eo } from '/core/lib.js';
import { T, LBL, SUBS } from './timeline.js';
import { DIM } from './geometry.js';

const cv = document.getElementById('ov');
const g = cv.getContext('2d');

const SANS = '"Inter", sans-serif';
const MONO = '"JBMono", monospace';

// Colour tokens (STYLE.md §3: neutral dark ground, warm white ink, orange accent for measured things)
const INK  = '#f1efe9';
const DIMI = 'rgba(241,239,233,0.64)';
const LINE = 'rgba(241,239,233,0.74)';
const ACC  = '#ff6b3d';
const CRIM = '#e8382e';
const CYAN = '#6bc4ff';

const SUB_FONT = `500 32px ${SANS}`;
const SUB_SAFE = 1520;

let texts = [];
export const overlayTexts = () => texts;

export function subcheck() {
  const out = [];
  let ok = true;
  g.font = SUB_FONT;
  for (const s of SUBS) {
    const widths = s.lines.map(l => Math.round(g.measureText(l).width));
    const maxW = Math.max(...widths);
    const good = maxW <= SUB_SAFE;
    ok = ok && good;
    out.push({ id: s.id, lines: s.lines, maxW, ok: good });
  }
  return { safe: SUB_SAFE, ok, cues: out };
}

const v3 = new THREE.Vector3();
let CAM, Wd = 1920, Hd = 1080;

const proj = v => {
  v3.copy(v).project(CAM);
  return [(v3.x + 1) * 0.5 * Wd, (1 - v3.y) * 0.5 * Hd, v3.z];
};
const fade = (t, a, d = 0.28) => ss(seg(t, a, a + d));

// Anchored technical leader label: dot + expanding halo + diagonal/horizontal leader + index / name / spec
function label(t, o) {
  const {
    t0, t1, a, lx, ly, idx, name, spec = '', id,
    align = 'left', accent = ACC, pass = false,
  } = o;
  const dl = eo(seg(t, t0, t0 + 0.36));
  const tx = fade(t, t0 + 0.16, 0.28);
  const out = 1 - fade(t, t1 - 0.28, 0.28);
  if (dl <= 0 || out <= 0) return;

  const [ax, ay, az] = a;
  if (az > 1.05) return;
  const dir = align === 'left' ? 1 : -1;
  const ex = lx - dir * 32;

  g.save();
  g.globalAlpha = out;

  // Anchor dot + expanding technical ring
  g.fillStyle = accent === CRIM ? CRIM : INK;
  g.beginPath(); g.arc(ax, ay, 3.6, 0, Math.PI * 2); g.fill();
  g.strokeStyle = accent === CRIM ? 'rgba(232,56,46,0.55)' : 'rgba(241,239,233,0.36)';
  g.lineWidth = 1.2;
  g.beginPath(); g.arc(ax, ay, 3.6 + 6.5 * dl, 0, Math.PI * 2); g.stroke();

  // Two-segment leader line (diagonal elbow -> horizontal shelf)
  const s1 = Math.hypot(ex - ax, ly - ay);
  const s2 = Math.abs(lx - dir * 12 - ex);
  const len = (s1 + s2) * dl;
  g.strokeStyle = accent === CRIM ? 'rgba(232,56,46,0.82)' : LINE;
  g.lineWidth = 1.35;
  g.beginPath();
  g.moveTo(ax, ay);
  if (len <= s1) {
    const u = s1 > 1e-3 ? len / s1 : 1;
    g.lineTo(ax + (ex - ax) * u, ay + (ly - ay) * u);
  } else {
    g.lineTo(ex, ly);
    g.lineTo(ex + dir * (len - s1), ly);
  }
  g.stroke();

  if (tx <= 0) { g.restore(); return; }
  g.globalAlpha = out * tx;
  const dx = (1 - tx) * 10 * dir;
  g.textAlign = align;
  g.textBaseline = 'alphabetic';

  g.font = `500 28px ${SANS}`;
  const nw = g.measureText(name).width;
  g.font = `400 16px ${MONO}`;
  const sw = spec ? g.measureText(spec).width : 0;
  g.font = `500 15px ${MONO}`;
  const idxW = idx ? Math.max(36, Math.ceil(g.measureText(idx).width) + 14) : 0;
  const boxW = Math.max(nw + idxW, sw + (align === 'left' ? idxW : 0)) + 20;
  const boxX = align === 'left' ? lx - 8 + dx : lx - boxW + 8 + dx;
  const boxH = spec ? 66 : 40;
  g.fillStyle = 'rgba(13,14,16,0.62)';
  g.fillRect(boxX, ly - 28, boxW, boxH);

  const nx = align === 'left' ? lx + idxW : lx;
  if (idx) {
    g.fillStyle = accent;
    g.font = `500 15px ${MONO}`;
    if (align === 'left') g.fillText(idx, lx + dx, ly - 5);
    else g.fillText(idx, lx - nw - 12 + dx, ly - 5);
  }
  g.fillStyle = INK;
  g.font = `500 28px ${SANS}`;
  g.fillText(name, nx + dx, ly + 4);

  if (spec) {
    g.fillStyle = accent === CRIM ? '#ff8b83' : accent === CYAN ? '#9ed7ff' : DIMI;
    g.font = `400 16px ${MONO}`;
    g.fillText(spec, nx + dx, ly + 28);
  }
  g.restore();

  if (tx > 0.98 && out > 0.98) {
    const x0 = align === 'left' ? lx - 4 : lx - boxW;
    const x1 = align === 'left' ? lx + boxW : lx + 4;
    texts.push({
      id,
      text: name + (spec ? ' ' + spec : ''),
      x0: clamp(Math.round(x0), 0, Wd),
      y0: clamp(Math.round(ly - 28), 0, Hd),
      x1: clamp(Math.round(x1), 0, Wd),
      y1: clamp(Math.round(ly + (spec ? 34 : 12)), 0, Hd),
      ...(pass ? { pass: true } : {}),
    });
  }
}

// Perspective dimension line anchored between two 3D points (STYLE.md §4)
function dimension(t, o) {
  const { t0, t1, A, B, ext = [], text, sub = '', id, accent = ACC } = o;
  const k = eo(seg(t, t0, t0 + 0.52));
  const out = 1 - fade(t, t1 - 0.28, 0.28);
  if (k <= 0 || out <= 0) return;

  const a = proj(A), b = proj(B);
  const mx = (a[0] + b[0]) * 0.5, my = (a[1] + b[1]) * 0.5;

  g.save();
  g.globalAlpha = out;
  g.strokeStyle = accent;
  g.lineWidth = 1.6;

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
    g.moveTo(-7 * k, 0); g.lineTo(7 * k, 0);
    g.stroke();
    g.restore();
  }

  const tA = fade(t, t0 + 0.30, 0.28);
  if (tA > 0) {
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
    g.fillStyle = 'rgba(13,14,16,0.82)';
    g.fillRect(-w / 2 - 10, -34, w + 20, 30);
    g.fillStyle = INK;
    g.fillText(text, 0, -11);
    if (sub) {
      g.font = `500 15px ${SANS}`;
      const sw = g.measureText(sub).width;
      g.fillStyle = 'rgba(13,14,16,0.72)';
      g.fillRect(-sw / 2 - 8, -58, sw + 16, 22);
      g.fillStyle = accent;
      g.fillText(sub, 0, -42);
    }
    g.restore();

    if (tA > 0.98 && out > 0.98) {
      texts.push({
        id,
        text: (sub ? sub + ' ' : '') + text,
        x0: clamp(Math.round(mx - w / 2 - 30), 0, Wd),
        y0: clamp(Math.round(my - 64), 0, Hd),
        x1: clamp(Math.round(mx + w / 2 + 30), 0, Wd),
        y1: clamp(Math.round(my + 26), 0, Hd),
      });
    }
  }
  g.restore();
}

// Autoclave Sequential Cure Matrix HUD (Beats 8-9: 52.10 -> 64.20 s)
function drawAutoclaveHud(t, st) {
  const [t0, t1] = LBL.autoHud;
  const aIn = fade(t, t0, 0.35);
  const aOut = 1 - fade(t, t1 - 0.35, 0.35);
  const alpha = aIn * aOut;
  if (alpha <= 0.01) return;

  const gx = 1390, gy = 172, gw = 430, gh = 290;
  g.save();
  g.globalAlpha = alpha;
  g.fillStyle = 'rgba(13,14,16,0.76)';
  g.fillRect(gx, gy, gw, gh);
  g.strokeStyle = 'rgba(241,239,233,0.18)';
  g.lineWidth = 1;
  g.strokeRect(gx, gy, gw, gh);

  const phCol = st.cyclePhase === 'HEAT' ? ACC : st.cyclePhase === 'COOL' ? CYAN : INK;
  g.fillStyle = ACC;
  g.fillRect(gx, gy, gw, 3);

  g.textAlign = 'left';
  g.font = `500 22px ${SANS}`;
  g.fillStyle = INK;
  g.fillText('Autoclave Cure', gx + 20, gy + 38);

  g.font = `400 14px ${MONO}`;
  g.fillStyle = DIMI;
  g.fillText('5 CO-BONDED LAYERS', gx + 20, gy + 62);

  g.textAlign = 'right';
  g.font = `500 16px ${MONO}`;
  g.fillStyle = phCol;
  g.fillText(`CYCLE ${st.activeCycle}/5 · ${st.cyclePhase}`, gx + gw - 20, gy + 42);

  // 5 Layer cumulative cure count bars
  for (let i = 0; i < 5; i++) {
    const ry = gy + 98 + i * 36;
    const cycCount = Math.min(5 - i, Math.max(0, st.activeCycle - i));
    const isInstalled = st.activeCycle > i;
    const isHeat = isInstalled && st.cyclePhase === 'HEAT';

    g.textAlign = 'left';
    g.font = `500 15px ${MONO}`;
    g.fillStyle = i === 0 ? '#ff8b78' : isInstalled ? INK : DIMI;
    g.fillText(`L${i + 1}`, gx + 20, ry);

    // 5 cycle pip boxes
    for (let k = 0; k < 5; k++) {
      const px = gx + 68 + k * 48;
      const filled = k < cycCount;
      g.fillStyle = filled ? (i === 0 ? CRIM : ACC) : 'rgba(241,239,233,0.10)';
      g.fillRect(px, ry - 14, 38, 16);
      if (isHeat && k === cycCount - 1) {
        g.strokeStyle = '#ffd08a';
        g.lineWidth = 1.5;
        g.strokeRect(px, ry - 14, 38, 16);
      }
    }

    g.textAlign = 'right';
    g.font = `500 15px ${MONO}`;
    g.fillStyle = i === 0 ? '#ff8b78' : isInstalled ? INK : DIMI;
    g.fillText(`${cycCount}x`, gx + gw - 20, ry);
  }
  g.restore();

  if (aIn > 0.98 && aOut > 0.98) {
    texts.push({ id: 'autoHudTitle', text: 'Autoclave Cure 5 CO-BONDED LAYERS', x0: gx, y0: gy, x1: gx + gw, y1: gy + 72 });
    texts.push({ id: 'autoHudLive', text: `CYCLE ${st.activeCycle}/5`, x0: gx, y0: gy + 72, x1: gx + gw, y1: gy + gh, pass: true });
  }
}

export function drawOverlay(t, cam, ctx) {
  CAM = cam; Wd = ctx.W; Hd = ctx.H; texts = [];
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, Wd, Hd);
  const { st, anchors } = ctx;

  // Persistent quiet lower-left schematic tag (pass: true)
  {
    g.save();
    g.globalAlpha = 0.48;
    g.font = `400 13px ${MONO}`;
    g.fillStyle = INK;
    g.textAlign = 'left';
    g.fillText('SCHEMATIC MODEL · NTSB MIR-25-36', 44, 1044);
    g.restore();
    texts.push({ id: 'srcTag', text: 'SCHEMATIC MODEL NTSB MIR-25-36', x0: 40, y0: 1026, x1: 360, y1: 1052, pass: true });
  }

  // 1 · Beat 1: Titanium Sphere Wall & Isotropic Compression
  if (t > LBL.sphWall[0] - 0.05 && t < LBL.sphWall[1] + 0.1) {
    const p = proj(anchors.sphWall().add(new THREE.Vector3(st.sphHemiSep, 0, 0)));
    label(t, {
      id: 'sphWall', t0: LBL.sphWall[0], t1: LBL.sphWall[1],
      a: p, lx: 1310, ly: 320, idx: '01',
      name: 'Titanium Wall', spec: 'MACHINED SPHERE', accent: ACC,
    });
  }
  if (t > LBL.sphIso[0] - 0.05 && t < LBL.sphIso[1] + 0.1) {
    const p = proj(anchors.sphIso());
    label(t, {
      id: 'sphIso', t0: LBL.sphIso[0], t1: LBL.sphIso[1],
      a: p, lx: 1310, ly: 300, idx: '02',
      name: 'Even Compression', spec: 'ALL DIRECTIONS', accent: CYAN,
    });
  }

  // 2 · Beat 3: Titan 8.1 FT Cabin & 5 Seated Figures
  if (t > LBL.cabinCrew[0] - 0.05 && t < LBL.cabinCrew[1] + 0.1) {
    const p = proj(anchors.crewSeat());
    label(t, {
      id: 'cabinCrew', t0: LBL.cabinCrew[0], t1: LBL.cabinCrew[1],
      a: p, lx: 1290, ly: 290, idx: '01',
      name: '5-Person Cabin', spec: 'CYLINDRICAL BORE', accent: ACC,
    });
  }
  if (t > LBL.dimLen[0] - 0.05 && t < LBL.dimLen[1] + 0.1) {
    const A = anchors.cabinLenA();
    const B = anchors.cabinLenB();
    dimension(t, {
      id: 'dimLen', t0: LBL.dimLen[0], t1: LBL.dimLen[1],
      A, B,
      ext: [
        [new THREE.Vector3(-DIM.CYL_LEN * 0.5, 48, 36), A.clone().add(new THREE.Vector3(0, 6, 0))],
        [new THREE.Vector3(DIM.CYL_LEN * 0.5, 48, 36), B.clone().add(new THREE.Vector3(0, 6, 0))],
      ],
      text: '8.1 FT', sub: 'CABIN TUBE', accent: ACC,
    });
  }

  // 3 · Beat 4: Exploded-Axis Disassembly #1 (Right-hand column)
  const EL = LBL.expLayers;
  if (t > EL.t0 - 0.05 && t < EL.t1 + 0.1) {
    const pts = [
      proj(new THREE.Vector3(DIM.CYL_LEN * 0.5 + DIM.RING_W + 18 + st.expOff.fwdDome, 56, 22)),
      proj(new THREE.Vector3(DIM.CYL_LEN * 0.5 + 8 + st.expOff.fwdRing, 24, 52)),
      proj(new THREE.Vector3(16, 18, DIM.R_OUT)),
    ];
    const ys = [260, 390, 520];
    const items = [
      { id: 'expDome', name: 'Titanium Domes', spec: 'END CAPS' },
      { id: 'expRing', name: 'Titanium Rings', spec: 'EPOXY BONDED' },
      { id: 'expTube', name: 'Carbon Tube', spec: '5 IN · 8.1 FT' },
    ];
    items.forEach((it, i) => label(t, {
      id: it.id, t0: EL.t0 + i * EL.step, t1: EL.t1,
      a: pts[i], lx: 1410, ly: ys[i], idx: String(i + 1).padStart(2, '0'),
      name: it.name, spec: it.spec, accent: ACC,
    }));
  }
  if (t > LBL.dimWall1[0] - 0.05 && t < LBL.dimWall1[1] + 0.1) {
    const xEnd = DIM.CYL_LEN * 0.5;
    const A = anchors.wallA(xEnd).add(new THREE.Vector3(14, 18, 22));
    const B = anchors.wallB(xEnd).add(new THREE.Vector3(14, 18, 22));
    dimension(t, {
      id: 'dimWall1', t0: LBL.dimWall1[0], t1: LBL.dimWall1[1],
      A, B,
      ext: [
        [anchors.wallA(xEnd), A.clone().add(new THREE.Vector3(4, 5, 6))],
        [anchors.wallB(xEnd), B.clone().add(new THREE.Vector3(4, 5, 6))],
      ],
      text: '5 IN', sub: 'WALL', accent: ACC,
    });
  }

  // 4 · Beat 5: Airliner Outward Tension
  if (t > LBL.airTens[0] - 0.05 && t < LBL.airTens[1] + 0.1) {
    const p = proj(anchors.airSkin());
    label(t, {
      id: 'airTens', t0: LBL.airTens[0], t1: LBL.airTens[1],
      a: p, lx: 1320, ly: 290, idx: '04',
      name: 'Outward Tension', spec: 'AIRLINER LOAD', accent: CYAN,
    });
  }

  // 5 · Beat 6: 4,800 PSI Inward Compression
  if (t > LBL.compLoad[0] - 0.05 && t < LBL.compLoad[1] + 0.1) {
    const p = proj(anchors.compBody());
    label(t, {
      id: 'compLoad', t0: LBL.compLoad[0], t1: LBL.compLoad[1],
      a: p, lx: 1320, ly: 280, idx: '05',
      name: '4,800 PSI', spec: 'INWARD FATIGUE', accent: CRIM,
    });
  }

  // 6 · Beat 7: 5 Co-Bonded Layers Coaxial Telescope (Right-hand column)
  const TL = LBL.teleLayers;
  if (t > TL.t0 - 0.05 && t < TL.t1 + 0.1) {
    const ys = [200, 300, 400, 500, 600];
    for (let i = 0; i < 5; i++) {
      const rMid = DIM.R_IN + (i + 0.5) * DIM.LAYER_T;
      const xOff = st.layerState[i].lx + 40;
      const a = proj(new THREE.Vector3(xOff, 22, rMid));
      const spec = i === 0 ? 'INNERMOST' : i === 4 ? 'OUTERMOST' : 'CO-BONDED';
      label(t, {
        id: 'teleL' + (i + 1), t0: TL.t0 + i * TL.step, t1: TL.t1,
        a, lx: 1410, ly: ys[i], idx: String(i + 1).padStart(2, '0'),
        name: `Layer ${i + 1}`, spec, accent: i === 0 ? CRIM : ACC,
      });
    }
  }

  // 7 · Beats 8-9: Autoclave Sequential Cure HUD
  drawAutoclaveHud(t, st);

  // 8 · Beat 9b-10: Innermost Layer 1 Macro Stress + 5 IN Wall Dimension
  if (t > LBL.l1Stress[0] - 0.05 && t < LBL.l1Stress[1] + 0.1) {
    const p = proj(anchors.l1Stress());
    label(t, {
      id: 'l1Stress', t0: LBL.l1Stress[0], t1: LBL.l1Stress[1],
      a: p, lx: 1320, ly: 265, idx: '01',
      name: 'Layer 1', spec: '5 AUTOCLAVE CYCLES', accent: CRIM,
    });
  }
  if (t > LBL.dimWall2[0] - 0.05 && t < LBL.dimWall2[1] + 0.1) {
    const xEnd = DIM.CYL_LEN * 0.5;
    const A = anchors.wallA(xEnd).add(new THREE.Vector3(14, 18, 22));
    const B = anchors.wallB(xEnd).add(new THREE.Vector3(14, 18, 22));
    dimension(t, {
      id: 'dimWall2', t0: LBL.dimWall2[0], t1: LBL.dimWall2[1],
      A, B,
      ext: [
        [anchors.wallA(xEnd), A.clone().add(new THREE.Vector3(4, 5, 6))],
        [anchors.wallB(xEnd), B.clone().add(new THREE.Vector3(4, 5, 6))],
      ],
      text: '5 IN', sub: 'THERMAL STRESS', accent: CRIM,
    });
  }

  // 9 · Beat 11: Manufacturing Cutoff Slice
  if (t > LBL.cutoffSpec[0] - 0.05 && t < LBL.cutoffSpec[1] + 0.1) {
    const p = proj(anchors.cutoffBody(st));
    label(t, {
      id: 'cutoffSpec', t0: LBL.cutoffSpec[0], t1: LBL.cutoffSpec[1],
      a: p, lx: 1310, ly: 290, idx: '06',
      name: 'Mfg. Cutoff', spec: '5-LAYER SLICE', accent: ACC,
    });
  }

  // 10 · Beat 12: Between Those Seams + Left Diagnostic Summary Plate
  if (t > LBL.seamVoid[0] - 0.05 && t < LBL.seamVoid[1] + 0.1) {
    const p = proj(anchors.seamDefect(st.peelK));
    label(t, {
      id: 'seamVoid', t0: LBL.seamVoid[0], t1: LBL.seamVoid[1],
      a: p, lx: 1410, ly: 215, idx: '04',
      name: 'Co-Bonded Seams', spec: 'HIDDEN DEFECTS', accent: CRIM,
    });
  }

  const k0 = LBL.endPlate[0];
  if (t > k0) {
    const xL = 112;
    const ruleK = eo(seg(t, k0, k0 + 0.50));
    g.save();
    g.globalAlpha = fade(t, k0, 0.35);
    g.fillStyle = CRIM;
    g.fillRect(xL, 336, 56 * ruleK, 4);

    const items = [
      { id: 'endH1',  font: `600 50px ${SANS}`, col: INK,  text: '5 Layers, 5 Cycles',              y: 416, d: 0.08 },
      { id: 'endSub', font: `500 20px ${MONO}`, col: ACC,  text: 'LAYER 1: 5 AUTOCLAVE CYCLES',     y: 468, d: 0.20 },
      { id: 'endSp1', font: `400 17px ${MONO}`, col: DIMI, text: '8.1 FT TUBE · 5 IN CARBON WALL',  y: 526, d: 0.32 },
      { id: 'endSp2', font: `400 17px ${MONO}`, col: DIMI, text: '4,800 PSI INWARD · TI END DOMES', y: 558, d: 0.42 },
      { id: 'endSrc', font: `400 16px ${MONO}`, col: 'rgba(241,239,233,0.52)', text: 'RESIDUAL THERMAL STRESS', y: 616, d: 0.54 },
    ];
    for (const it of items) {
      const a = fade(t, k0 + it.d, 0.35);
      if (a <= 0) continue;
      g.globalAlpha = a;
      g.font = it.font;
      g.fillStyle = it.col;
      g.textAlign = 'left';
      g.fillText(it.text, xL, it.y + (1 - a) * 10);
      if (a > 0.98) {
        texts.push({
          id: it.id, text: it.text,
          x0: xL, y0: Math.round(it.y - 48),
          x1: Math.round(xL + g.measureText(it.text).width), y1: Math.round(it.y + 12),
          ...(it.pass ? { pass: true } : {}),
        });
      }
    }
    g.restore();
  }

  // 11 · Single-Language English Subtitles (centered in bottom 12%, soft shadow, no box)
  const NOSUB = new URLSearchParams(location.search).has('nosub');
  if (!NOSUB) {
    for (const s of SUBS) {
      if (t < s.t0 || t > s.t1) continue;
      const k = Math.min(fade(t, s.t0, 0.10), 1 - fade(t, s.t1 - 0.12, 0.12));
      if (k <= 0.005) continue;
      g.save();
      g.globalAlpha = k;
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      g.font = SUB_FONT;
      g.shadowColor = 'rgba(0,0,0,0.90)';
      g.shadowBlur = 16;
      g.shadowOffsetY = 2;
      g.fillStyle = INK;
      if (s.lines.length === 1) {
        g.fillText(s.lines[0], Wd / 2, 1002);
      } else {
        g.fillText(s.lines[0], Wd / 2, 972);
        g.fillText(s.lines[1], Wd / 2, 1012);
      }
      g.restore();
    }
  }
}
