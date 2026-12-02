// 2D Engineering Marks & Subtitle Overlay — strictly aligned with styles/teardown/STYLE.md §3–4.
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

// Colour tokens (STYLE.md §3: neutral dark ground, warm white ink, orange accent for measured things, crimson for missing bolts)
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

  // Subtle dark soft backing plate only behind text so labels never lose contrast over bright aluminum
  g.font = `500 28px ${SANS}`;
  const nw = g.measureText(name).width;
  g.font = `400 16px ${MONO}`;
  const sw = spec ? g.measureText(spec).width : 0;
  g.font = `500 15px ${MONO}`;
  const idxW = idx ? Math.max(36, Math.ceil(g.measureText(idx).width) + 14) : 0;
  const boxW = Math.max(nw + idxW, sw + (align === 'left' ? idxW : 0)) + 20;
  const boxX = align === 'left' ? lx - 8 + dx : lx - boxW + 8 + dx;
  const boxH = spec ? 66 : 40;
  g.fillStyle = 'rgba(13,14,16,0.58)';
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

  // Extension lines
  for (const [p, q] of ext) {
    const p1 = proj(p), q1 = proj(q);
    g.beginPath();
    g.moveTo(p1[0], p1[1]);
    g.lineTo(p1[0] + (q1[0] - p1[0]) * k, p1[1] + (q1[1] - p1[1]) * k);
    g.stroke();
  }
  // Main dimension bar expanding from center
  g.beginPath();
  g.moveTo(mx + (a[0] - mx) * k, my + (a[1] - my) * k);
  g.lineTo(mx + (b[0] - mx) * k, my + (b[1] - my) * k);
  g.stroke();

  // 45-degree architectural ticks at endpoints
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

// 3D-anchored 153-Cycle Vernier Lip-Clearance Gauge (Beats 9-11)
function drawCycleGauge(t, st, ctx) {
  const t0 = LBL.creepHud[0], t1 = T.f154Blowout + 0.50;
  const aIn = fade(t, t0, 0.35);
  const aOut = 1 - fade(t, t1 - 0.35, 0.35);
  const alpha = aIn * aOut;
  if (alpha <= 0.01) return;

  const isCleared = t >= T.f154Clear;
  const cycleNum = isCleared ? 154 : Math.min(153, Math.max(1, Math.round(st.cycle)));
  const engPct = Math.max(0, Math.min(100, Math.round((1 - st.plugY / DIM.lipClearY) * 100)));

  // Project real 3D top lip of FWD Stop Pad #5 (Y = 26.4 + 3.8 = 30.2, Z = 31.6)
  const lip3D = new THREE.Vector3(-4.2, 26.4 + DIM.padH / 2, 31.6);
  const fitBot3D = new THREE.Vector3(-6.4, 26.4 - DIM.fitH / 2 + st.plugY, 31.8);
  const lipPt = proj(lip3D);
  const fitPt = proj(fitBot3D);

  const gx = 1315, gy = 178, gw = 495, gh = 270;

  g.save();
  g.globalAlpha = alpha;

  // Hairline leader from the real 3D stop-pad top lip right to the vernier card
  g.strokeStyle = isCleared ? CRIM : ACC;
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(lipPt[0], lipPt[1]);
  g.lineTo(gx - 32, gy + 56);
  g.lineTo(gx, gy + 56);
  g.stroke();
  g.fillStyle = isCleared ? CRIM : ACC;
  g.beginPath(); g.arc(lipPt[0], lipPt[1], 4.2, 0, Math.PI * 2); g.fill();

  // Secondary hair-tick marking live moving bottom edge of plug fitting in 3D!
  g.fillStyle = CYAN;
  g.beginPath(); g.arc(fitPt[0], fitPt[1], 3.4, 0, Math.PI * 2); g.fill();

  // Translucent dark graphite diagnostic plate (clean, crisp, no flashy sci-fi glow)
  g.fillStyle = 'rgba(13,14,16,0.78)';
  g.fillRect(gx, gy, gw, gh);
  g.strokeStyle = isCleared ? 'rgba(232,56,46,0.75)' : 'rgba(241,239,233,0.22)';
  g.lineWidth = 1.2;
  g.strokeRect(gx, gy, gw, gh);

  // Top accent rule
  g.fillStyle = isCleared ? CRIM : ACC;
  g.fillRect(gx, gy, gw, 3);

  // Static header (tracked by readcheck)
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  g.fillStyle = isCleared ? '#ff7c73' : ACC;
  g.font = `500 14px ${MONO}`;
  const hdr = isCleared ? '08  FLIGHT 154 · LIP CLEARED' : '08  PRESSURIZATION CREEP';
  g.fillText(hdr, gx + 22, gy + 32);

  // Big crisp monospaced cycle counter (live rolling number -> pass: true)
  g.fillStyle = isCleared ? CRIM : INK;
  g.font = `600 66px ${MONO}`;
  const cycStr = isCleared ? 'FLIGHT 154' : `CYCLE ${String(cycleNum).padStart(3, '0')}`;
  g.fillText(cycStr, gx + 22, gy + 106);

  // Sub-label
  g.fillStyle = DIMI;
  g.font = `400 16px ${MONO}`;
  const subTxt = isCleared ? 'STOP FITTINGS CLEAR · 14,830 FT' : '0 OF 4 BOLTS · UPWARD RATCHET';
  g.fillText(subTxt, gx + 22, gy + 136);

  // Precision Lip-Engagement Vernier Bar
  const bx = gx + 22, by = gy + 178, bw = gw - 44, bh = 18;
  g.fillStyle = 'rgba(241,239,233,0.12)';
  g.fillRect(bx, by, bw, bh);

  // Vertical scale ticks (10 graduations)
  g.strokeStyle = 'rgba(241,239,233,0.32)';
  g.lineWidth = 1;
  for (let i = 0; i <= 10; i++) {
    const tx = bx + (bw * i) / 10;
    g.beginPath();
    g.moveTo(tx, by - 6);
    g.lineTo(tx, by + bh + 6);
    g.stroke();
  }

  // Climb progress bar (filling from left toward lip clearance on right!)
  const climbFrac = clamp(st.plugY / DIM.lipClearY, 0, 1);
  g.fillStyle = climbFrac > 0.85 ? CRIM : ACC;
  g.fillRect(bx, by, bw * climbFrac, bh);

  // Exact clearance lip marker line at 100% right end
  g.fillStyle = INK;
  g.fillRect(bx + bw - 2, by - 10, 2, bh + 20);

  g.fillStyle = DIMI;
  g.font = `400 14px ${MONO}`;
  g.fillText('SEATED', bx, by + 42);
  g.textAlign = 'center';
  g.fillStyle = isCleared ? CRIM : INK;
  g.fillText(isCleared ? 'CLEARED' : `ENGAGEMENT ${engPct}%`, bx + bw * 0.5, by + 42);
  g.textAlign = 'right';
  g.fillStyle = isCleared ? CRIM : '#ff8b83';
  g.fillText('LIP EDGE', bx + bw, by + 42);

  g.restore();

  if (alpha > 0.96 && !isCleared) {
    texts.push({ id: 'creepHdr', text: 'PRESSURIZATION CREEP', x0: gx + 20, y0: gy + 14, x1: gx + 380, y1: gy + 44 });
    texts.push({ id: 'creepSub', text: '0 OF 4 BOLTS UPWARD RATCHET', x0: gx + 20, y0: gy + 118, x1: gx + 440, y1: gy + 144 });
    texts.push({ id: 'creepCyc', text: cycStr, x0: gx + 20, y0: gy + 48, x1: gx + 440, y1: gy + 112, pass: true });
  }
}

export function drawOverlay(t, cam, ctx) {
  CAM = cam;
  Wd = ctx.W; Hd = ctx.H;
  texts = [];

  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, Wd, Hd);

  const { st, anchors } = ctx;

  // 0 · Persistent subtle schematic model attribution (STYLE.md §2 disclosure, bottom-left fine print)
  {
    const a = fade(t, 0.35, 0.5);
    g.save();
    g.globalAlpha = a * 0.48;
    g.font = `400 13px ${MONO}`;
    g.fillStyle = INK;
    g.textAlign = 'left';
    g.fillText('SCHEMATIC MODEL · NTSB AIR-25-04 · BOEING 737-9 MED PLUG', 48, 1052);
    g.restore();
    if (a > 0.98) {
      texts.push({ id: 'srcTag', text: 'SCHEMATIC MODEL NTSB AIR-25-04', x0: 48, y0: 1038, x1: 520, y1: 1058, pass: true });
    }
  }

  // 1 · BEAT 1: Active Emergency Exit vs Sealed MED Plug
  if (t > LBL.active[0] - 0.05 && t < LBL.plugInit[1] + 0.1) {
    const actPt = proj(new THREE.Vector3(st.activeX + 4, 24, st.activeZ + 10));
    label(t, {
      id: 'activeExit', t0: LBL.active[0], t1: LBL.active[1],
      a: actPt, lx: 1325, ly: 250, idx: '01',
      name: 'Active Exit', spec: 'SLIDE BUSTLE',
    });
    const plugPt = proj(new THREE.Vector3(st.plugX + 3, -6, 0));
    label(t, {
      id: 'medPlug01', t0: LBL.plugInit[0], t1: LBL.plugInit[1],
      a: plugPt, lx: 1325, ly: 430, idx: '02',
      name: 'MED Plug', spec: '63 LB · ROW 26',
    });
  }

  // 2 · BEAT 2: Row 26 Interior Cabin Wall Exploded Layer Column (right side)
  const LL = LBL.layers;
  if (t > LL.t0 - 0.05 && t < LL.t1 + 0.1) {
    const items = [
      { id: 'layWall', pos: new THREE.Vector3(st.wallX - 20, 32, 0), name: 'Row 26 Wall', spec: 'SIDEWALL' },
      { id: 'layFoil', pos: new THREE.Vector3(st.foilX - 14, 6, 0),  name: 'Blanket',     spec: 'INSULATION' },
      { id: 'layPlug', pos: new THREE.Vector3(st.plugX - 8, -18, 0), name: 'MED Plug',    spec: '63 LB PANEL' },
      { id: 'layFuse', pos: new THREE.Vector3(-2, -46, 30),          name: 'Fuselage',    spec: '737-9 BAY' },
    ];
    const pts = items.map(it => proj(it.pos));
    const ys = [225, 345, 465, 585];
    items.forEach((it, i) => {
      label(t, {
        id: it.id, t0: LL.t0 + i * LL.step, t1: LL.t1,
        a: pts[i], lx: 1410, ly: ys[i],
        idx: String(i + 1).padStart(2, '0'),
        name: it.name, spec: it.spec,
      });
    });
  }

  // 3 · BEAT 3: Perspective Dimension Lines — Wider Than the Hole (top vs mid-lower — ZERO subtitle/label overlap!)
  if (t > LBL.dimHole[0] - 0.05 && t < LBL.dimPlug[1] + 0.1) {
    // Fuselage cutout span across Z: -31 -> +31 cleanly mid-lower at Y = -24 (well above bottom subtitles!)
    const yh = -24.0, xh = -1.5;
    dimension(t, {
      id: 'dimHole', t0: LBL.dimHole[0], t1: LBL.dimHole[1],
      A: new THREE.Vector3(xh, yh, -DIM.holeW / 2),
      B: new THREE.Vector3(xh, yh,  DIM.holeW / 2),
      ext: [
        [new THREE.Vector3(xh, -34, -DIM.holeW / 2), new THREE.Vector3(xh, yh + 4, -DIM.holeW / 2)],
        [new THREE.Vector3(xh, -34,  DIM.holeW / 2), new THREE.Vector3(xh, yh + 4,  DIM.holeW / 2)],
      ],
      text: '~26 IN OPENING', sub: 'FUSELAGE CUTOUT', accent: INK,
    });
    // Plug stop-fitting outer span across Z: -34.8 -> +34.8 (WIDER!) cleanly above plug at Y = +62, X = st.plugX - 6.4
    const yp = 62.0, xp = st.plugX - 6.4;
    dimension(t, {
      id: 'dimPlug', t0: LBL.dimPlug[0], t1: LBL.dimPlug[1],
      A: new THREE.Vector3(xp, yp, -DIM.plugSpanW / 2),
      B: new THREE.Vector3(xp, yp,  DIM.plugSpanW / 2),
      ext: [
        [new THREE.Vector3(xp, 46, -DIM.plugSpanW / 2), new THREE.Vector3(xp, yp + 4, -DIM.plugSpanW / 2)],
        [new THREE.Vector3(xp, 46,  DIM.plugSpanW / 2), new THREE.Vector3(xp, yp + 4,  DIM.plugSpanW / 2)],
      ],
      text: 'WIDER THAN HOLE', sub: 'PLUG STOP SPAN', accent: ACC,
    });
  }

  // 4 · BEAT 4: 12 Steel Stop Pads
  if (t > LBL.pads[0] - 0.05 && t < LBL.pads[1] + 0.1) {
    const pFwd = proj(anchors.stopPads[4]); // Upper-mid FWD stop pad
    label(t, {
      id: 'stopPads12', t0: LBL.pads[0], t1: LBL.pads[1],
      a: pFwd, lx: 1380, ly: 295, idx: '03',
      name: '12 Stop Pads', spec: '6 FWD · 6 AFT',
    });
  }

  // 5 · BEAT 5: Outward Cabin Pressure Clamp
  if (t > LBL.pressure[0] - 0.05 && t < LBL.locked[1] + 0.1) {
    const pVec = proj(new THREE.Vector3(-24, 20, 0));
    label(t, {
      id: 'cabinPress', t0: LBL.pressure[0], t1: LBL.pressure[1],
      a: pVec, lx: 1380, ly: 270, idx: '04',
      name: 'Cabin Pressure', spec: 'CLAMPS OUTWARD',
      accent: CYAN,
    });
    const pPad = proj(anchors.stopPads[3]);
    label(t, {
      id: 'pathLocked', t0: LBL.locked[0], t1: LBL.locked[1],
      a: pPad, lx: 1380, ly: 435, idx: '05',
      name: 'Path Locked', spec: '12 STEEL PADS',
      accent: ACC,
    });
  }

  // 6 · BEAT 6: Only Escape Path — Slide Straight Upward
  if (t > LBL.upAxis[0] - 0.05 && t < LBL.upAxis[1] + 0.1) {
    const pRail = proj(new THREE.Vector3(-6.4, 44, 36.2));
    label(t, {
      id: 'upwardPath', t0: LBL.upAxis[0], t1: LBL.upAxis[1],
      a: pRail, lx: 1370, ly: 265, idx: '06',
      name: 'Upward Escape', spec: 'ONLY EXIT PATH',
      accent: ACC,
    });
    if (t > LBL.cleared[0] - 0.05 && t < LBL.cleared[1] + 0.1) {
      const pGap = proj(new THREE.Vector3(-5.2, 26.4 + st.plugY, 31.8));
      label(t, {
        id: 'fitClear', t0: LBL.cleared[0], t1: LBL.cleared[1],
        a: pGap, lx: 1370, ly: 430, idx: '07',
        name: 'Clear of Lip', spec: '12 PADS FREE',
        accent: ACC,
      });
    }
  }

  // 7 & 8 · BEATS 7–8: 4 Empty Crimson Bolt Holes
  if (t > LBL.upperB[0] - 0.05 && t < LBL.upperB[1] + 0.1) {
    const b1 = proj(anchors.bolts[0]);
    label(t, {
      id: 'upperBolts', t0: LBL.upperB[0], t1: LBL.upperB[1],
      a: b1, lx: 1320, ly: 260, idx: '01/02',
      name: 'Upper Bolts', spec: '2 MISSING',
      accent: CRIM,
    });
  }
  if (t > LBL.lowerB[0] - 0.05 && t < LBL.lowerB[1] + 0.1) {
    const b3 = proj(anchors.bolts[2]);
    label(t, {
      id: 'lowerBolts', t0: LBL.lowerB[0], t1: LBL.lowerB[1],
      a: b3, lx: 1320, ly: 320, idx: '03/04',
      name: 'Lower Bolts', spec: '2 MISSING',
      accent: CRIM,
    });
  }
  if (t > LBL.allFour[0] - 0.05 && t < LBL.allFour[1] + 0.1) {
    const b1 = proj(anchors.bolts[0]);
    const b3 = proj(anchors.bolts[2]);
    // Secondary crisp anchor dots on all 4 empty crimson holes
    g.save();
    g.globalAlpha = fade(t, LBL.allFour[0], 0.25) * (1 - fade(t, LBL.allFour[1] - 0.25, 0.25));
    for (const bp of anchors.bolts) {
      const sp = proj(bp);
      g.strokeStyle = CRIM; g.lineWidth = 1.6;
      g.beginPath(); g.arc(sp[0], sp[1], 14, 0, Math.PI * 2); g.stroke();
    }
    g.restore();
    label(t, {
      id: 'zeroOfFour', t0: LBL.allFour[0], t1: LBL.allFour[1],
      a: b1, lx: 1350, ly: 300, idx: '00/04',
      name: '0 of 4 Bolts', spec: 'UNRESTRAINED',
      accent: CRIM,
    });
    // Quiet visual tie line from lower bore to same plate
    const aTie = fade(t, LBL.allFour[0] + 0.15, 0.25) * (1 - fade(t, LBL.allFour[1] - 0.25, 0.25));
    if (aTie > 0.01) {
      g.save(); g.globalAlpha = aTie * 0.65;
      g.strokeStyle = CRIM; g.lineWidth = 1.2; g.setLineDash([5, 5]);
      g.beginPath(); g.moveTo(b3[0], b3[1]); g.lineTo(1318, 300); g.stroke();
      g.restore();
    }
  }

  // 9 & 10 · BEATS 9–11: Live 153-Cycle Vernier Lip-Clearance Gauge
  drawCycleGauge(t, st, ctx);

  // 11 · BEAT 11: Flight 154 Separation Callout (after blowout kicks off)
  if (t > LBL.f154Tag[0] - 0.05 && t < LBL.f154Tag[1] + 0.1) {
    const pPlug = proj(new THREE.Vector3(st.plugX + 4, st.plugY + 18, 0));
    label(t, {
      id: 'f154Sep', t0: LBL.f154Tag[0], t1: LBL.f154Tag[1],
      a: pPlug, lx: 1320, ly: 215, idx: '154',
      name: 'Flight 154', spec: '63 LB EJECTED',
      accent: CRIM,
    });
  }

  // 12 · BEAT 12: Austere Final Diagnostic Plate on left (detached assembly drifts on right!)
  const k0 = LBL.endPlate[0];
  if (t > k0) {
    const xL = 112;
    const ruleK = eo(seg(t, k0, k0 + 0.55));
    g.save();
    g.globalAlpha = fade(t, k0, 0.4);
    g.fillStyle = CRIM;
    g.fillRect(xL, 336, 56 * ruleK, 4);

    const items = [
      { id: 'endH1',  font: `600 54px ${SANS}`, col: INK,  text: '0 of 4 Bolts Installed',         y: 416, d: 0.12 },
      { id: 'endSub', font: `500 22px ${MONO}`, col: ACC,  text: '153 CYCLES · FLIGHT 154 RELEASE', y: 468, d: 0.28 },
      { id: 'endSp1', font: `400 17px ${MONO}`, col: DIMI, text: '2 UPPER GUIDE-TRACK · 2 LOWER ARRESTOR', y: 526, d: 0.44 },
      { id: 'endSp2', font: `400 17px ${MONO}`, col: DIMI, text: '12 STEEL STOP PADS · ROW 26 MED PLUG',   y: 558, d: 0.56 },
      { id: 'endSrc', font: `400 15px ${MONO}`, col: 'rgba(241,239,233,0.46)', text: 'SCHEMATIC MODEL · NTSB AIR-25-04', y: 616, d: 0.70, pass: true },
    ];
    for (const it of items) {
      const a = fade(t, k0 + it.d, 0.42);
      if (a <= 0) continue;
      g.globalAlpha = a;
      g.font = it.font;
      g.fillStyle = it.col;
      g.textAlign = 'left';
      const yy = it.y + (1 - a) * 10;
      g.fillText(it.text, xL, yy);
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

  // 13 · Single-Language English Subtitles (centered in bottom 12%, soft shadow, no box)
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
      g.shadowColor = 'rgba(0,0,0,0.88)';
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
