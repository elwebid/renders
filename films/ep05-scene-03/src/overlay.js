// 2D Engineering Marks & Subtitle Overlay — styles/teardown/STYLE.md §3-4.
// World-projected leaders & perspective dimensions, live flight/dive counters,
// single-language English bottom subtitles (soft shadow, no box).
import * as THREE from 'three';
import { clamp, seg, ss, eo } from '/core/lib.js';
import { T, LBL, SUBS } from './timeline.js';

const cv = document.getElementById('ov');
const g = cv.getContext('2d');

const SANS = '"Inter", sans-serif';
const MONO = '"JBMono", monospace';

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
const proj = v => { v3.copy(v).project(CAM); return [(v3.x + 1) * 0.5 * Wd, (1 - v3.y) * 0.5 * Hd, v3.z]; };
const fade = (t, a, d = 0.28) => ss(seg(t, a, a + d));

function label(t, o) {
  const { t0, t1, a, lx, ly, idx, name, spec = '', id, align = 'left', accent = ACC, pass = false } = o;
  const dl = eo(seg(t, t0, t0 + 0.36));
  const tx = fade(t, t0 + 0.16, 0.28);
  const out = 1 - fade(t, t1 - 0.28, 0.28);
  if (dl <= 0 || out <= 0) return;

  const [ax, ay, az] = a;
  if (az > 1.05 || !Number.isFinite(ax) || !Number.isFinite(ay)) return;
  const dir = align === 'left' ? 1 : -1;
  const ex = lx - dir * 32;

  g.save();
  g.globalAlpha = out;
  g.fillStyle = accent === CRIM ? CRIM : INK;
  g.beginPath(); g.arc(ax, ay, 3.6, 0, Math.PI * 2); g.fill();
  g.strokeStyle = accent === CRIM ? 'rgba(232,56,46,0.55)' : 'rgba(241,239,233,0.36)';
  g.lineWidth = 1.2;
  g.beginPath(); g.arc(ax, ay, 3.6 + 6.5 * dl, 0, Math.PI * 2); g.stroke();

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

  g.font = `500 28px ${SANS}`; const nw = g.measureText(name).width;
  g.font = `400 16px ${MONO}`; const sw = spec ? g.measureText(spec).width : 0;
  g.font = `500 15px ${MONO}`; const idxW = idx ? Math.max(36, Math.ceil(g.measureText(idx).width) + 14) : 0;
  const boxW = Math.max(nw + idxW, sw + (align === 'left' ? idxW : 0)) + 20;
  const boxX = align === 'left' ? lx - 8 + dx : lx - boxW + 8 + dx;
  const boxH = spec ? 66 : 40;
  g.fillStyle = 'rgba(13,14,16,0.68)';
  g.fillRect(boxX, ly - 28, boxW, boxH);

  const nx = align === 'left' ? lx + idxW : lx;
  if (idx) {
    g.fillStyle = accent; g.font = `500 15px ${MONO}`;
    if (align === 'left') g.fillText(idx, lx + dx, ly - 5);
    else g.fillText(idx, lx - nw - 12 + dx, ly - 5);
  }
  g.fillStyle = INK; g.font = `500 28px ${SANS}`; g.fillText(name, nx + dx, ly + 4);
  if (spec) {
    g.fillStyle = accent === CRIM ? '#ff8b83' : accent === CYAN ? '#9ed7ff' : DIMI;
    g.font = `400 16px ${MONO}`; g.fillText(spec, nx + dx, ly + 28);
  }
  g.restore();

  if (tx > 0.98 && out > 0.98) {
    const x0 = align === 'left' ? lx - 4 : lx - boxW;
    const x1 = align === 'left' ? lx + boxW : lx + 4;
    texts.push({
      id, text: name + (spec ? ' ' + spec : ''),
      x0: clamp(Math.round(x0), 0, Wd), y0: clamp(Math.round(ly - 28), 0, Hd),
      x1: clamp(Math.round(x1), 0, Wd), y1: clamp(Math.round(ly + (spec ? 34 : 12)), 0, Hd),
      ...(pass ? { pass: true } : {}),
    });
  }
}

function dimension(t, o) {
  const { t0, t1, A, B, ext = [], text, sub = '', id, accent = ACC } = o;
  const k = eo(seg(t, t0, t0 + 0.50));
  const out = 1 - fade(t, t1 - 0.28, 0.28);
  if (k <= 0 || out <= 0) return;

  const a = proj(A), b = proj(B);
  const mx = (a[0] + b[0]) * 0.5, my = (a[1] + b[1]) * 0.5;
  g.save();
  g.globalAlpha = out; g.strokeStyle = accent; g.lineWidth = 1.6;
  for (const [p, q] of ext) {
    const p1 = proj(p), q1 = proj(q);
    g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(p1[0] + (q1[0] - p1[0]) * k, p1[1] + (q1[1] - p1[1]) * k); g.stroke();
  }
  g.beginPath();
  g.moveTo(mx + (a[0] - mx) * k, my + (a[1] - my) * k);
  g.lineTo(mx + (b[0] - mx) * k, my + (b[1] - my) * k);
  g.stroke();

  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  for (const p of [a, b]) {
    g.save(); g.translate(p[0], p[1]); g.rotate(ang - Math.PI / 4);
    g.beginPath(); g.moveTo(-7 * k, 0); g.lineTo(7 * k, 0); g.stroke(); g.restore();
  }
  const tA = fade(t, t0 + 0.28, 0.28);
  if (tA > 0) {
    let ra = ang; if (ra > Math.PI / 2) ra -= Math.PI; if (ra < -Math.PI / 2) ra += Math.PI;
    g.save(); g.translate(mx, my); g.rotate(ra); g.globalAlpha = out * tA; g.textAlign = 'center';
    g.font = `500 20px ${MONO}`; const w = g.measureText(text).width;
    g.fillStyle = 'rgba(13,14,16,0.82)'; g.fillRect(-w / 2 - 10, -34, w + 20, 30);
    g.fillStyle = INK; g.fillText(text, 0, -11);
    if (sub) {
      g.font = `500 14px ${SANS}`; const sw = g.measureText(sub).width;
      g.fillStyle = 'rgba(13,14,16,0.72)'; g.fillRect(-sw / 2 - 8, -56, sw + 16, 20);
      g.fillStyle = accent; g.fillText(sub, 0, -41);
    }
    g.restore();
    if (tA > 0.98 && out > 0.98) {
      texts.push({ id, text: (sub ? sub + ' ' : '') + text,
        x0: clamp(Math.round(mx - w / 2 - 30), 0, Wd), y0: clamp(Math.round(my - 60), 0, Hd),
        x1: clamp(Math.round(mx + w / 2 + 30), 0, Wd), y1: clamp(Math.round(my + 26), 0, Hd) });
    }
  }
  g.restore();
}

function drawBadge(t, t0, t1, id, eyebrow, main, accent = ACC) {
  const a = fade(t, t0, 0.35) * (1 - fade(t, t1 - 0.35, 0.35));
  if (a <= 0.01) return;
  g.save();
  g.globalAlpha = a;
  g.textAlign = 'left';
  g.fillStyle = accent;
  g.fillRect(68, 66, 36 * eo(seg(t, t0, t0 + 0.45)), 3);
  g.font = `500 14px ${MONO}`; g.fillStyle = accent; g.fillText(eyebrow, 68, 92);
  g.font = `600 28px ${SANS}`; g.fillStyle = INK; g.fillText(main, 68, 126);
  g.restore();
  if (a > 0.98) {
    texts.push({ id, text: eyebrow + ' ' + main, x0: 64, y0: 66, x1: 560, y1: 136 });
  }
}

export function drawOverlay(t, cam, ctx) {
  CAM = cam; Wd = ctx.W; Hd = ctx.H; texts = [];
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, Wd, Hd);
  const { st, anchors } = ctx;

  // Quiet persistent lower-left schematic disclosure (pass: true)
  g.save();
  g.globalAlpha = 0.46; g.font = `400 13px ${MONO}`; g.fillStyle = INK; g.textAlign = 'left';
  g.fillText('SCHEMATIC MODELS · NTSB MIR-25-40 · AIR-25-04 · MIR-25-36', 44, 1044);
  g.restore();
  texts.push({ id: 'srcTag', text: 'SCHEMATIC MODELS NTSB MIR-25-40 AIR-25-04 MIR-25-36', x0: 40, y0: 1026, x1: 490, y1: 1052, pass: true });

  // Beat 1: Opening Triad Badge
  if (t > LBL.hookBadge[0] - 0.05 && t < LBL.hookBadge[1] + 0.1) {
    drawBadge(t, LBL.hookBadge[0], LBL.hookBadge[1], 'hookBadge', 'FLAW #02', 'Unlogged Micro-Defects', ACC);
  }

  // Beat 2-3: Station 1 — MV Dali (Wire 1 / Terminal Block 381)
  if (t > LBL.daliBlock[0] - 0.05 && t < LBL.daliLabel[1] + 0.1) {
    label(t, { id: 'daliBlock', t0: LBL.daliBlock[0], t1: LBL.daliBlock[1], a: proj(anchors.dali.blockTop()), lx: 1380, ly: 355, idx: '01', name: 'Terminal Block 381', spec: 'MV DALI · WAGO 280-681' });
    label(t, { id: 'daliLabel', t0: LBL.daliLabel[0], t1: LBL.daliLabel[1], a: proj(anchors.dali.label()), lx: 1380, ly: 470, idx: '02', name: 'Silicone Label', spec: 'BLOCKS FERRULE SEATING', accent: CRIM });
  }
  if (t > LBL.daliDim[0] - 0.05 && t < LBL.daliDim[1] + 0.1) {
    const A = anchors.dali.dimA(), B = anchors.dali.dimB();
    dimension(t, { id: 'daliDim', t0: LBL.daliDim[0], t1: LBL.daliDim[1], A: A.clone().add(new THREE.Vector3(0, 16, 0)), B: B.clone().add(new THREE.Vector3(0, 16, 0)), ext: [[A, A.clone().add(new THREE.Vector3(0, 18, 0))], [B, B.clone().add(new THREE.Vector3(0, 18, 0))]], text: '5.0 mm', sub: 'BLOCK WIDTH' });
  }
  if (t > LBL.daliLoose[0] - 0.05 && t < LBL.daliNoIR[1] + 0.1) {
    label(t, { id: 'daliNoIR', t0: LBL.daliNoIR[0], t1: LBL.daliNoIR[1], a: proj(anchors.dali.hotspot()), lx: 1350, ly: 290, idx: '04', name: 'No IR Thermal', spec: 'UNLOGGED HOTSPOT', accent: CRIM });
    label(t, { id: 'daliLoose', t0: LBL.daliLoose[0], t1: LBL.daliLoose[1], a: proj(anchors.dali.pinTip()), lx: 1350, ly: 410, idx: '03', name: 'Wire 1 Loose', spec: 'VIBRATED FREE', accent: CRIM });
  }

  // Beat 4-7: Station 2 — Flight 1282 (Renton Removal -> 4 Bolts -> 153 Creep -> Blowout)
  if (t > LBL.fRenton[0] - 0.05 && t < LBL.fRenton[1] + 0.1) {
    label(t, { id: 'fRenton', t0: LBL.fRenton[0], t1: LBL.fRenton[1], a: proj(anchors.flight.row26()), lx: 1340, ly: 255, idx: '05', name: 'Renton Removal', spec: 'SEPT 18, 2023 · UNDOCUMENTED', accent: CRIM });
  }
  if (t > LBL.fBolts[0] - 0.05 && t < LBL.fPads[1] + 0.1) {
    label(t, { id: 'fBolts', t0: LBL.fBolts[0], t1: LBL.fBolts[1], a: proj(anchors.flight.upperBolt()), lx: 1360, ly: 245, idx: '06', name: '4 Missing Bolts', spec: '2 UPPER · 2 LOWER', accent: CRIM });
    label(t, { id: 'fPads', t0: LBL.fPads[0], t1: LBL.fPads[1], a: proj(anchors.flight.stopPadTop()), lx: 1360, ly: 365, idx: '07', name: '12 Steel Stop Pads', spec: '6 FWD · 6 AFT' });
  }
  if (t > LBL.fCreep[0] - 0.05 && t < LBL.fCreep[1] + 0.1) {
    label(t, { id: 'fCreep', t0: LBL.fCreep[0], t1: LBL.fCreep[1], a: proj(anchors.flight.fitLip()), lx: 1350, ly: 265, idx: '08', name: 'Upward Creep', spec: '153 NORMAL FLIGHTS', accent: ACC });
    // Live flight counter HUD (pass: true for fast-ticking digits)
    const ca = fade(t, LBL.fCreep[0], 0.3) * (1 - fade(t, LBL.fCreep[1] - 0.3, 0.3));
    if (ca > 0.02) {
      g.save(); g.globalAlpha = ca;
      g.fillStyle = 'rgba(13,14,16,0.78)'; g.fillRect(68, 66, 286, 86);
      g.fillStyle = ACC; g.fillRect(68, 66, 286, 3);
      g.textAlign = 'left'; g.font = `500 14px ${MONO}`; g.fillStyle = DIMI; g.fillText('PRESSURIZATION CYCLES', 86, 94);
      g.font = `600 34px ${MONO}`; g.fillStyle = st.flightNum >= 153 ? CRIM : INK;
      g.fillText(`FLIGHT ${String(st.flightNum).padStart(3, '0')}`, 86, 134);
      g.restore();
      if (ca > 0.98) texts.push({ id: 'flightCtr', text: `FLIGHT ${st.flightNum}`, x0: 68, y0: 66, x1: 354, y1: 152, pass: true });
    }
  }
  if (t > LBL.fBlow[0] - 0.05 && t < LBL.fBlow[1] + 0.1) {
    label(t, { id: 'fBlow', t0: LBL.fBlow[0], t1: LBL.fBlow[1], a: proj(anchors.flight.plugCenter()), lx: 1360, ly: 255, idx: '09', name: 'Flight 154 Blowout', spec: '14,830 FT · SEPARATION', accent: CRIM });
  }

  // Beat 8-10: Station 3 — Titan (Layer 1/2 Voids -> Dive 80 & Dust -> Dive 88 Buckling)
  if (t > LBL.tVoids[0] - 0.05 && t < LBL.tWall[1] + 0.1) {
    label(t, { id: 'tVoids', t0: LBL.tVoids[0], t1: LBL.tVoids[1], a: proj(anchors.titan.seamVoid()), lx: 1360, ly: 245, idx: '10', name: 'Layer 1 / 2 Voids', spec: 'CO-BONDED SEAM', accent: CRIM });
    label(t, { id: 'tWall', t0: LBL.tWall[0], t1: LBL.tWall[1], a: proj(anchors.titan.outerRim()), lx: 1360, ly: 365, idx: '11', name: '5-Layer Carbon Wall', spec: '5 IN NOMINAL' });
  }
  if (t > LBL.tDive80[0] - 0.05 && t < LBL.tDust[1] + 0.1) {
    label(t, { id: 'tDive80', t0: LBL.tDive80[0], t1: LBL.tDive80[1], a: proj(anchors.titan.seamVoid()), lx: 1360, ly: 250, idx: '12', name: 'Dive 80 Split', spec: '+7 MORE DIVES', accent: CRIM });
    label(t, { id: 'tDust', t0: LBL.tDust[0], t1: LBL.tDust[1], a: proj(anchors.titan.dustZone()), lx: 1360, ly: 370, idx: '13', name: 'Adhesive Dust', spec: 'SHEAR WEAR DEBRIS', accent: ACC });
  }
  if (t > LBL.tBuckle[0] - 0.05 && t < LBL.tBuckle[1] + 0.1) {
    label(t, { id: 'tBuckle', t0: LBL.tBuckle[0], t1: LBL.tBuckle[1], a: proj(anchors.titan.buckle()), lx: 1360, ly: 255, idx: '14', name: 'Dive 88 Buckling', spec: '3,346 M · LOCAL COLLAPSE', accent: CRIM });
    const da = fade(t, LBL.tBuckle[0], 0.3) * (1 - fade(t, LBL.tBuckle[1] - 0.3, 0.3));
    if (da > 0.02) {
      g.save(); g.globalAlpha = da;
      g.fillStyle = 'rgba(13,14,16,0.78)'; g.fillRect(68, 66, 286, 86);
      g.fillStyle = CRIM; g.fillRect(68, 66, 286, 3);
      g.textAlign = 'left'; g.font = `500 14px ${MONO}`; g.fillStyle = DIMI; g.fillText(`DIVE ${st.diveNum} · HYDROSTATIC LOAD`, 86, 94);
      g.font = `600 34px ${MONO}`; g.fillStyle = st.depthM >= 3340 ? CRIM : INK;
      g.fillText(`${st.depthM.toLocaleString('en-US')} M`, 86, 134);
      g.restore();
      if (da > 0.98) texts.push({ id: 'diveCtr', text: `DIVE ${st.diveNum} ${st.depthM} M`, x0: 68, y0: 66, x1: 354, y1: 152, pass: true });
    }
  }

  // Beat 11-12: Wide 3-Specimen Synthesis & Margin Drain
  if (t > LBL.triadLabels[0] - 0.05 && t < LBL.triadLabels[1] + 0.1) {
    const a1 = proj(anchors.synth.daliTop()), a2 = proj(anchors.synth.flightTop()), a3 = proj(anchors.synth.titanTop());
    label(t, { id: 'syn1', t0: LBL.triadLabels[0], t1: LBL.triadLabels[1], a: a1, lx: clamp(a1[0] - 110, 140, 620), ly: 205, idx: '01', name: 'MV Dali', spec: 'WIRE 1 · BLOCK 381', accent: ACC });
    label(t, { id: 'syn2', t0: LBL.triadLabels[0] + 0.16, t1: LBL.triadLabels[1], a: a2, lx: clamp(a2[0] - 110, 680, 1080), ly: 205, idx: '02', name: 'Flight 1282', spec: '4 BOLTS · 153 FLIGHTS', accent: ACC });
    label(t, { id: 'syn3', t0: LBL.triadLabels[0] + 0.32, t1: LBL.triadLabels[1], a: a3, lx: clamp(a3[0] - 110, 1220, 1600), ly: 205, idx: '03', name: 'Titan', spec: 'L1/L2 VOIDS · 3,346 M', accent: ACC });
  }
  if (t > LBL.marginBadge[0] - 0.05 && t < LBL.marginBadge[1] + 0.1) {
    drawBadge(t, LBL.marginBadge[0], LBL.marginBadge[1], 'marginBadge', 'REMAINING MARGIN', `0% · NORMAL OPERATION ≠ SAFETY`, CRIM);
  }
  if (t > LBL.warnBadge[0] - 0.05 && t < LBL.warnBadge[1] + 0.1) {
    drawBadge(t, LBL.warnBadge[0], LBL.warnBadge[1], 'warnBadge', 'WARNING SYSTEMS', 'NO IR · NO CMES · MISREAD RTM', CYAN);
  }

  // Beat 14: Austere Left Closing Plate (84.0 -> 90.0 s) — NO LemoLab credit!
  const k0 = LBL.endPlate[0];
  if (t > k0) {
    const xL = 104;
    const ruleK = eo(seg(t, k0, k0 + 0.45));
    g.save();
    g.globalAlpha = fade(t, k0, 0.35);
    g.fillStyle = CRIM; g.fillRect(xL, 314, 56 * ruleK, 4);

    const items = [
      { id: 'endH1',  font: `600 46px ${SANS}`, col: INK,  text: 'Unlogged Micro-Defects',        y: 386, d: 0.08 },
      { id: 'endSub', font: `500 18px ${MONO}`, col: ACC,  text: 'FLAW #02 · MARGIN EXHAUSTED',     y: 432, d: 0.18 },
      { id: 'endSp1', font: `400 16px ${MONO}`, col: DIMI, text: 'DALI · WIRE 1 / BLOCK 381',       y: 486, d: 0.28 },
      { id: 'endSp2', font: `400 16px ${MONO}`, col: DIMI, text: '1282 · 4 BOLTS / 153 FLIGHTS',    y: 516, d: 0.36 },
      { id: 'endSp3', font: `400 16px ${MONO}`, col: DIMI, text: 'TITAN · L1/L2 VOIDS / 3,346 M',   y: 546, d: 0.44 },
      { id: 'endNxt', font: `500 17px ${MONO}`, col: CYAN, text: 'NEXT → FLAW #3: WARNING SYSTEMS', y: 604, d: 0.56 },
    ];
    for (const it of items) {
      const a = fade(t, k0 + it.d, 0.32); if (a <= 0) continue;
      g.globalAlpha = a; g.font = it.font; g.fillStyle = it.col; g.textAlign = 'left';
      g.fillText(it.text, xL, it.y + (1 - a) * 10);
      if (a > 0.98) {
        texts.push({ id: it.id, text: it.text, x0: xL, y0: Math.round(it.y - 44), x1: Math.round(xL + g.measureText(it.text).width), y1: Math.round(it.y + 12) });
      }
    }
    g.restore();
  }

  // Single-language English burned-in subtitles (bottom 12%, soft shadow, no box)
  const NOSUB = new URLSearchParams(location.search).has('nosub');
  if (!NOSUB) {
    for (const s of SUBS) {
      if (t < s.t0 || t > s.t1) continue;
      const k = Math.min(fade(t, s.t0, 0.08), 1 - fade(t, s.t1 - 0.10, 0.10));
      if (k <= 0.005) continue;
      g.save();
      g.globalAlpha = k; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.font = SUB_FONT; g.shadowColor = 'rgba(0,0,0,0.92)'; g.shadowBlur = 16; g.shadowOffsetY = 2; g.fillStyle = INK;
      if (s.lines.length === 1) g.fillText(s.lines[0], Wd / 2, 998);
      else { g.fillText(s.lines[0], Wd / 2, 968); g.fillText(s.lines[1], Wd / 2, 1008); }
      g.restore();
    }
  }
}
