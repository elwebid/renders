// Deterministic mathematical signal models & logarithmic camera for ep05-scene-04
// Every number displayed on screen comes directly from the functions that draw the traces.
import { clamp, seg, ss, lerp, eio } from '/core/lib.js';
import { T } from './timeline.js';

// ------------------------------------------------------------------ V2: Titan Strain Model
export const K_LIN = 1.000;
export const EPS0 = 0.340; // Illustrative normalized permanent baseline shift post-Dive 80
export const GX0 = -480;
export const GY0 = 190;
export const DX_SCALE = 1000.0;
export const EY_SCALE = 250.0;

const TITAN_SPIKES = [
  { d: 0.095, w: 0.015, a: 0.56 },
  { d: 0.165, w: 0.012, a: 0.72 },
  { d: 0.228, w: 0.014, a: 0.48 },
  { d: 0.285, w: 0.011, a: 0.61 },
  { d: 0.340, w: 0.017, a: 0.42 },
];

export function strainPre(d, diveIdx = 78) {
  const dc = clamp(d, 0, 1);
  const spread = ((diveIdx % 7) - 3) * 0.0015;
  return Math.max(0, K_LIN * dc + spread * Math.sin(Math.PI * dc));
}

export function strainNL(d) {
  const dc = clamp(d, 0, 1);
  let nl = 0.28 * Math.pow(dc, 2.3);
  for (let i = 0; i < TITAN_SPIKES.length; i++) {
    const s = TITAN_SPIKES[i];
    const dist = dc - s.d;
    const asym = dist < 0 ? s.w * 0.78 : s.w * 1.35;
    nl += s.a * Math.exp(-(dist * dist) / (2 * asym * asym));
  }
  const shEnv = Math.exp(-Math.pow((dc - 0.21) / 0.15, 2));
  nl += 0.028 * shEnv * Math.sin(dc * 116.0);
  return Math.max(0, nl);
}

export function strainPost(d) {
  const dc = clamp(d, 0, 1);
  return EPS0 + K_LIN * dc + strainNL(dc);
}

// Flawed linear fit ignores the post-Dive 80 baseline offset (kept artificially shallow)
export function flawedFit(d) {
  const dc = clamp(d, 0, 1);
  return 0.08 + 0.36 * dc;
}

export function sampleAdaptive(d0, d1, baseSteps = 220) {
  const pts = [];
  for (let i = 0; i <= baseSteps; i++) pts.push(d0 + (d1 - d0) * (i / baseSteps));
  for (let i = 0; i < TITAN_SPIKES.length; i++) {
    const c = TITAN_SPIKES[i].d;
    if (c + 0.04 < d0 || c - 0.04 > d1) continue;
    for (let j = -18; j <= 18; j++) {
      const d = c + (j / 18) * 0.035;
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

export function graphToWorld(d, eps) {
  return [GX0 + d * DX_SCALE, GY0 - eps * EY_SCALE];
}

// ------------------------------------------------------------------ V3: MV Dali 440 V Dual-Bus Model
export const T_AUTO_RESTORE = 10.0;
export const T_MAN_RESTORE = 58.0;
export const T_PENALTY = T_MAN_RESTORE - T_AUTO_RESTORE; // 48.0 s exact
export const BUS_V_NOM = 440.0;

// Returns bus voltage in [0..~465] V as a function of seconds since Blackout 1 (01:24:59)
export function busVoltage(tSec, isAuto) {
  if (tSec < 0) return BUS_V_NOM;
  const tRestore = isAuto ? T_AUTO_RESTORE : T_MAN_RESTORE;
  if (tSec < tRestore) {
    // Fast bus decay on breaker trip (<0.6 s)
    return BUS_V_NOM * Math.exp(-tSec * 8.5);
  }
  const tau = tSec - tRestore;
  // Damped RLC voltage recovery overshoot upon breaker reclosure
  const step = 1.0 - Math.exp(-tau * 2.2) * Math.cos(tau * 11.5);
  return clamp(BUS_V_NOM * step, 0, BUS_V_NOM * 1.15);
}

// ------------------------------------------------------------------ V4: S/Y Bayesian Downburst & Heel Model
export const GUST_CLIFF_KT = 63.0;
export const GUST_PEAK_KT = 68.5;
export const AVS_DEG = 73.0;

// Elapsed storm minutes [0..14] mapping 03:52 -> 04:06
export function forecastWind(min) {
  return 16.0 + 3.0 * Math.sin(clamp(min, 0, 14) * 0.35);
}

export function downburstWind(min) {
  const m = clamp(min, 0, 14);
  const syn = 16.0 + 0.85 * m; // synoptic baseline ~16 -> 28 kt
  // Convective downburst outflow surge accelerating steeply in final 4 minutes
  const jet = 40.6 * Math.pow(seg(m, 3.0, 13.7), 2.8)
    + 2.6 * Math.sin(m * 3.1) * seg(m, 4.0, 12.0)
    + 1.4 * Math.sin(m * 7.8) * seg(m, 8.0, 13.8);
  return Math.max(0, syn + jet);
}

// Heel angle over the <15 s knockdown (tau in [0..15] s)
export function heelAngle(tau) {
  const u = clamp(tau / 14.2);
  // Rapid S-curve tipping past 73 deg AVS into unrecoverable 90 deg knockdown
  return 90.0 * Math.pow(u, 1.45) / (Math.pow(u, 1.45) + Math.pow(1 - u, 1.65) * 0.42 + 1e-6);
}

// ------------------------------------------------------------------ V5: Flight 1282 2-Hr CVR Polar Loop
export const CVR_LOOP_HR = 2.0;
export const CVR_NTSB_HR = 25.0;
export const CVR_RATIO = CVR_NTSB_HR / CVR_LOOP_HR; // 12.5 exact
export const CVR_BLOWOUT_ANG = -1.25; // rad (~10:30-11 o'clock equivalent near top)

export function cvrWave(ang, lap = 1) {
  // Lap 1 holds distinct rapid-depressurization burst around CVR_BLOWOUT_ANG;
  // Lap 2 carries flat routine post-landing ground chatter overwriting it
  const base = 0.22 * Math.sin(ang * 29.0 + lap * 1.7) * (0.5 + 0.5 * Math.cos(ang * 7.0));
  if (lap === 1) {
    const d = Math.atan2(Math.sin(ang - CVR_BLOWOUT_ANG), Math.cos(ang - CVR_BLOWOUT_ANG));
    const burst = Math.exp(-(d * d) / (2 * 0.14 * 0.14));
    const ring = Math.exp(-Math.pow((d - 0.18) / 0.22, 2)) * (d > 0 ? 0.55 : 0.0);
    return base * 0.8 + (burst * 1.05 + ring * 0.65) * Math.sin(ang * 95.0);
  }
  return base * 0.42 + 0.07 * Math.sin(ang * 43.0 + 2.1);
}

// ------------------------------------------------------------------ V6: Dali 4-Mic VDR -> Clipped Mono Sum
// Three crew voice bands (low level) + loud repeating bridge alarm (dominant amplitude)
export function vdrAlarm(u, t) {
  // Periodic square-ish bridge alarm tone bursts
  const ph = (u * 5.0 + t * 0.9) % 1.0;
  const gate = ph < 0.44 ? 1.0 : 0.0;
  return gate * 0.62 * Math.sin((u * 85.0 + t * 18.0) * Math.PI * 2 * 0.16);
}

export function vdrMic(ch, u, t) {
  const x = u * 16.0 + t * 2.2;
  if (ch === 0) {
    // Helm + Port conning (voice bursts buried under alarm)
    const voiceEnv = Math.exp(-Math.pow(((u + t * 0.04) % 0.65 - 0.28) / 0.08, 2));
    return 0.24 * voiceEnv * Math.sin(x * 3.1) + 0.55 * vdrAlarm(u, t);
  }
  if (ch === 1) {
    // Stbd conning + Port chart
    const voiceEnv = Math.exp(-Math.pow(((u + t * 0.04 + 0.22) % 0.65 - 0.30) / 0.09, 2));
    return 0.22 * voiceEnv * Math.sin(x * 4.3 + 1.1) + 0.48 * vdrAlarm(u, t);
  }
  if (ch === 2) {
    // Port wing + Stbd wing (wind & deck horn)
    return 0.18 * Math.sin(x * 2.3 + 2.4) * (0.6 + 0.4 * Math.sin(u * 14.0)) + 0.42 * vdrAlarm(u, t);
  }
  // Ch 3: VHF radio squelch / clipped call
  const vhfEnv = Math.exp(-Math.pow(((u + t * 0.03 + 0.41) % 0.72 - 0.35) / 0.07, 2));
  return 0.26 * vhfEnv * Math.sin(x * 5.7 + 0.6) + 0.16 * Math.sin(x * 11.2);
}

// Exact mathematical sum of the 4 microphone tracks, soft-clipped at ±0.88 like a saturated mono preamp
export function vdrMonoSum(u, t) {
  const s = vdrMic(0, u, t) + vdrMic(1, u, t) + vdrMic(2, u, t) + vdrMic(3, u, t);
  return 0.92 * Math.tanh(s * 0.95);
}

// ------------------------------------------------------------------ Camera Math (Logarithmic Zoom)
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

export function majorStep(z) {
  let g = 100.0;
  while (g * z > 520) g /= 5;
  while (g * z < 70) g *= 5;
  return g;
}

export function scaleReadout(cam, view) {
  const g = majorStep(cam[2]);
  if (view === 'V2') {
    const dDiv = g / DX_SCALE;
    const eDiv = g / EY_SCALE;
    return {
      x: dDiv >= 0.1 ? `${dDiv.toFixed(2)} d₀/div` : `${(dDiv * 1000).toFixed(0)} md₀/div`,
      y: eDiv >= 0.1 ? `${eDiv.toFixed(2)} ε₀/div` : `${(eDiv * 1000).toFixed(0)} mε/div`,
    };
  }
  if (view === 'V3') {
    const sDiv = g / (920 / 74); // 74 s span mapped across 920 px
    return { x: `${sDiv.toFixed(1)} s/div`, y: '200 V/div' };
  }
  if (view === 'V4') {
    const mDiv = g / (880 / 14);
    return { x: `${mDiv.toFixed(1)} min/div`, y: '20 kt/div' };
  }
  if (view === 'V5') {
    const mDiv = g / (1200 / 25); // 25 hr bar = 1200 px
    return { x: `${mDiv.toFixed(1)} hr/div`, y: '100 %/div' };
  }
  if (view === 'V6') {
    const msDiv = (g / 100) * 20;
    return { x: `${msDiv.toFixed(0)} ms/div`, y: '0.50 V/div' };
  }
  return { x: `${(100 / cam[2]).toFixed(0)} ms/div`, y: '0.50 V/div' };
}

export function activeView(t) {
  if (t < T.morph0 + 0.8) return 'V1';
  if (t < T.daliCut) return 'V2';
  if (t < T.bayesCut) return 'V3';
  if (t < T.cvrCut) return 'V4';
  if (t < T.vdrCut) return 'V5';
  if (t < T.matrixCut) return 'V6';
  return 'V7';
}

export function cameraAt(t) {
  // V1: Closed-loop control bus (0..12 s)
  if (t < T.morph0) {
    const push = ztween([0, -25, 1.0], [20, -20, 1.12], ss(seg(t, 0.5, 6.2)));
    if (t >= T.loopBreak && t < T.loopBreak + 0.45) {
      const j = Math.exp(-(t - T.loopBreak) * 14) * Math.sin((t - T.loopBreak) * 70);
      return [push[0] + j * 10, push[1] + j * 7, push[2]];
    }
    if (t >= T.loopBreak + 0.45) {
      return ztween([20, -20, 1.12], [0, -10, 1.04], eio(seg(t, T.loopBreak + 0.45, T.morph0)));
    }
    return push;
  }

  // V2: Titan strain curve -> STOP -> 5.2x knob zoom onto d=0 discontinuity
  if (t < T.daliCut) {
    const G_WIDE = [30, -35, 0.96];
    const G_TRACK = [-60, -15, 1.08];
    if (t < T.titanSweep0) return G_WIDE;
    if (t < T.stop1) {
      const u = ss(seg(t, T.titanSweep0, T.titanSweep1));
      return ztween(G_TRACK, [80, -65, 0.98], u);
    }
    const [zx, zy] = graphToWorld(0.055, 0.175);
    const G_DIVE = [zx + 18, zy - 6, 5.20];
    return ztween(G_WIDE, G_DIVE, eio(seg(t, T.diveZoom0, T.diveZoom1)));
  }

  // V3: Dali dual-bus (x~0) -> lateral pan to Key Bridge truss strip (x~1950)
  if (t < T.bayesCut) {
    const D_BUS = [0, -15, 0.98];
    const D_GAP = [40, -5, 1.24];
    const D_BRIDGE = [1950, -10, 1.00];
    if (t < T.daliStop) return ztween([0, -20, 0.92], D_BUS, eio(seg(t, T.daliCut, T.daliCut + 1.4)));
    if (t < T.bridgePan0) return ztween(D_BUS, D_GAP, eio(seg(t, T.daliStop, T.daliStop + 1.8)));
    return ztween(D_GAP, D_BRIDGE, eio(seg(t, T.bridgePan0, T.bridgePan1)));
  }

  // V4: Bayesian wind trace (x~0) -> shift right onto polar 73° AVS protractor (x~1280)
  if (t < T.cvrCut) {
    const B_WIND = [0, -10, 0.98];
    const B_POLAR = [1280, -10, 1.02];
    if (t < T.polarShift0) return ztween([-30, -15, 0.94], B_WIND, ss(seg(t, T.bayesCut, T.bayesCut + 3.0)));
    return ztween(B_WIND, B_POLAR, eio(seg(t, T.polarShift0, T.polarShift1)));
  }

  // V5: Flight 1282 polar 2-hr CVR loop -> log pull-back to 12.5x ratio comparison
  if (t < T.vdrCut) {
    const C_CLOSE = [0, -15, 1.50];
    const C_WIDE = [0, 35, 0.92];
    if (t < T.cvrPull0) return ztween([0, -15, 1.32], C_CLOSE, ss(seg(t, T.cvrCut, T.cvrPull0)));
    return ztween(C_CLOSE, C_WIDE, eio(seg(t, T.cvrPull0, T.cvrPull1)));
  }

  // V6: Dali 4-mic VDR -> mono sum -> vertical tilt down to open engine-room phone
  if (t < T.matrixCut) {
    const M_TOP = [0, -65, 0.98];
    const M_PHONE = [0, 395, 1.04];
    if (t < T.phoneTilt0) return M_TOP;
    return ztween(M_TOP, M_PHONE, eio(seg(t, T.phoneTilt0, T.phoneTilt1)));
  }

  // V7: Panoramic 4-Case Broken Feedback Matrix (locked illuminated through 90.0 s)
  const X_START = [0, -40, 1.28];
  const X_FINAL = [0, -12, 0.96];
  return ztween(X_START, X_FINAL, eio(seg(t, T.matrixCut, T.matrixLock)));
}
