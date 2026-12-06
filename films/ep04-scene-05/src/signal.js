// Deterministic mathematical physics & camera model for Episode 4, Scene 5
import { clamp, seg, ss, lerp, eio } from '/core/lib.js';
import { T, DUR } from './timeline.js';

export const K_LIN = 1.000;
export const EPS0_CH = [0.340, 0.295, 0.410, 0.265]; // SG-1 FWD, SG-2 MID-PORT, SG-3 MID-STBD, SG-4 AFT
export const EPS0 = EPS0_CH[0];

// World coordinates (graph space centered near origin; 1.0 depth unit = 1000 px, 1.0 strain unit = 250 px)
export const GX0 = -480;
export const GY0 = 190;
export const DX_SCALE = 1000.0;
export const EY_SCALE = 250.0;

// Shallow depth spike centers (d/d0 in [0.06, 0.36]) and amplitudes per channel
const SPIKES = [
  [
    { d: 0.095, w: 0.015, a: 0.56 },
    { d: 0.165, w: 0.012, a: 0.72 },
    { d: 0.228, w: 0.014, a: 0.48 },
    { d: 0.285, w: 0.011, a: 0.61 },
    { d: 0.340, w: 0.017, a: 0.42 },
  ],
  [
    { d: 0.110, w: 0.014, a: 0.50 },
    { d: 0.192, w: 0.013, a: 0.66 },
    { d: 0.255, w: 0.012, a: 0.54 },
    { d: 0.318, w: 0.015, a: 0.44 },
  ],
  [
    { d: 0.088, w: 0.012, a: 0.68 },
    { d: 0.148, w: 0.014, a: 0.58 },
    { d: 0.215, w: 0.011, a: 0.79 },
    { d: 0.278, w: 0.013, a: 0.52 },
    { d: 0.335, w: 0.016, a: 0.45 },
  ],
  [
    { d: 0.125, w: 0.015, a: 0.47 },
    { d: 0.185, w: 0.012, a: 0.62 },
    { d: 0.242, w: 0.014, a: 0.56 },
    { d: 0.305, w: 0.012, a: 0.69 },
  ],
];

// Pre-Dive 80 Hookean linear response: returns cleanly to 0.000 at d=0
export function strainPre(d, diveIdx = 78) {
  const dc = clamp(d, 0, 1);
  const spread = ((diveIdx % 7) - 3) * 0.0012;
  return Math.max(0, K_LIN * dc + spread * Math.sin(Math.PI * dc));
}

// Asymmetric delamination spike + super-linear drift
export function strainNL(d, chIdx = 0) {
  const dc = clamp(d, 0, 1);
  const sp = SPIKES[chIdx % SPIKES.length];
  let nl = 0.30 * Math.pow(dc, 2.3);
  for (let i = 0; i < sp.length; i++) {
    const s = sp[i];
    const dist = dc - s.d;
    const asym = dist < 0 ? s.w * 0.78 : s.w * 1.35;
    nl += s.a * Math.exp(-(dist * dist) / (2 * asym * asym));
  }
  // Subtle micro-chatter only in shallow zone [0.05..0.38]
  const shEnv = Math.exp(-Math.pow((dc - 0.21) / 0.15, 2));
  nl += 0.032 * shEnv * Math.sin(dc * 118.0 + chIdx * 1.4);
  return Math.max(0, nl);
}

// Post-Dive 80 shifted + non-linear strain response
export function strainPost(d, chIdx = 0) {
  const dc = clamp(d, 0, 1);
  return EPS0_CH[chIdx % EPS0_CH.length] + K_LIN * dc + strainNL(dc, chIdx);
}

// Adaptive sampling merging uniform points + dense clusters around every spike peak so spikes never vanish
export function sampleAdaptive(d0, d1, chIdx = 0, baseSteps = 220) {
  const pts = [];
  for (let i = 0; i <= baseSteps; i++) {
    pts.push(d0 + (d1 - d0) * (i / baseSteps));
  }
  const sp = SPIKES[chIdx % SPIKES.length];
  for (let i = 0; i < sp.length; i++) {
    const c = sp[i].d;
    if (c + 0.04 < d0 || c - 0.04 > d1) continue;
    for (let j = -20; j <= 20; j++) {
      const d = c + (j / 20) * 0.035;
      if (d >= d0 && d <= d1) pts.push(d);
    }
  }
  pts.sort((a, b) => a - b);
  const uniq = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    if (pts[i] - uniq[uniq.length - 1] > 1e-5) uniq.push(pts[i]);
  }
  return uniq;
}

export function findPeakInShallow(chIdx = 0) {
  let bestD = 0.165;
  let bestE = -1;
  const ds = sampleAdaptive(0.05, 0.35, chIdx, 300);
  for (const d of ds) {
    const e = strainPost(d, chIdx);
    if (e > bestE) {
      bestE = e;
      bestD = d;
    }
  }
  return { d: bestD, eps: bestE };
}

// Damped carbon-fiber acoustic emission burst
export function aeWave(tau, amp = 1.0, freq = 26.0) {
  if (tau < 0) return 0;
  return amp * Math.exp(-tau * 16.5) * Math.sin(Math.PI * 2 * freq * tau);
}

export function graphToWorld(d, eps) {
  return [GX0 + d * DX_SCALE, GY0 - eps * EY_SCALE];
}

// Exact logarithmic zoom tween matching styles/oscilloscope-math/demo/film.py
export function ztween(A, B, u) {
  const uu = clamp(u);
  const z0 = A[2];
  const z1 = B[2];
  const z = z0 * Math.pow(z1 / z0, uu);
  const w = Math.abs(z1 - z0) > 1e-6 ? (1 / z0 - 1 / z) / (1 / z0 - 1 / z1) : uu;
  return [lerp(A[0], B[0], w), lerp(A[1], B[1], w), z];
}

export function worldToScreen(cam, wx, wy) {
  return [(wx - cam[0]) * cam[2] + 960, (wy - cam[1]) * cam[2] + 540];
}

// 7 distinct camera moves across 4 coordinate views
export function cameraAt(t) {
  // View 1 (0..15.3s): RTM hull schematic (origin centered at (0, -35))
  const R0 = [0, -35, 1.0];
  const R1 = [0, -55, 1.85];
  if (t < 8.5) return R0;
  if (t < 13.5) return ztween(R0, R1, eio(seg(t, 8.5, 13.5)));

  // View 2 (13.5..57.5s): Graph world (origin GX0=-480, GY0=190)
  const G_WIDE = [40, -50, 0.95];
  if (t < T.morph0) return ztween(R1, G_WIDE, eio(seg(t, 13.5, T.morph0)));
  if (t < T.preSweep0) return G_WIDE;

  // Move 3-4: Beam-tracking pan across pre-Dive 80 linear ramp
  const G_TRACK = [-100, -10, 1.15];
  if (t < T.preSweep0 + 1.8) return ztween(G_WIDE, G_TRACK, eio(seg(t, T.preSweep0, T.preSweep0 + 1.8)));
  if (t < 26.8) {
    const u = ss(seg(t, T.preSweep0 + 1.8, 26.8));
    return ztween(G_TRACK, [110, -85, 1.02], u);
  }
  if (t < T.dive80Bang) return ztween([110, -85, 1.02], G_WIDE, eio(seg(t, 26.8, 30.2)));

  // Move 5: Dive 80 acoustic shock jolt -> STOP -> 6.5x logarithmic knob-zoom into d=0 discontinuity
  if (t < T.dive80Bang + 0.45) {
    const j = Math.exp(-(t - T.dive80Bang) * 14) * Math.sin((t - T.dive80Bang) * 75);
    return [G_WIDE[0] + j * 14, G_WIDE[1] + j * 9, G_WIDE[2]];
  }
  if (t < T.diveZoom0) return G_WIDE;

  // Target around d=0, eps = 0.17 (midway between 0.000 and +0.340)
  const [zx, zy] = graphToWorld(0.065, 0.18);
  const G_DIVE = [zx, zy, 5.80];
  if (t < T.pullShallow0) return ztween(G_WIDE, G_DIVE, eio(seg(t, T.diveZoom0, T.diveZoom1)));

  // Move 6: Pull out from discontinuity into shallow depth zone (d in [0, 0.42])
  const [sx, sy] = graphToWorld(0.24, 0.56);
  const G_SHALLOW = [sx, sy, 1.48];
  if (t < T.matchCut) {
    const u = eio(seg(t, T.pullShallow0, T.pullShallow1));
    const p = ztween(G_DIVE, G_SHALLOW, u);
    const drift = ss(seg(t, T.pullShallow1, T.matchCut)) * 65;
    return [p[0] + drift, p[1], p[2]];
  }

  // View 3 (52.75..68.50s): Match cut to 4-channel stacked matrix & delamination push-in
  const M_WIDE = [0, 0, 1.0];
  const M_DELAM = [-350, -25, 1.72];
  if (t < T.delamPush0) return M_WIDE;
  if (t < T.stop2) return ztween(M_WIDE, M_DELAM, eio(seg(t, T.delamPush0, T.delamPush1)));

  // View 4 (68.50..85.0s): Panoramic Dive 1-88 timeline pull-back -> locked indictment
  const P_START = [60, -10, 1.25];
  const P_FINAL = [20, -45, 0.88];
  if (t < T.pullFinal1) return ztween(P_START, P_FINAL, eio(seg(t, T.pullFinal0, T.pullFinal1)));
  return P_FINAL;
}

export function majorStep(z) {
  let g = 100.0;
  while (g * z > 520) g /= 5;
  while (g * z < 70) g *= 5;
  return g;
}

export function scaleReadout(cam) {
  const g = majorStep(cam[2]);
  const dDiv = g / DX_SCALE;
  const eDiv = g / EY_SCALE;
  return {
    dDiv: dDiv >= 0.1 ? `${dDiv.toFixed(2)} d₀/div` : `${(dDiv * 1000).toFixed(0)} md₀/div`,
    eDiv: eDiv >= 0.1 ? `${eDiv.toFixed(2)} ε₀/div` : `${(eDiv * 1000).toFixed(0)} mε/div`,
  };
}
