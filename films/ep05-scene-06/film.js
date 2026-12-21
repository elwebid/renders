// Three Links · Four Closed Reports (ep05-scene-06) — Archive Light Table.
// Single continuous WebGL2 camera over one cool backlit light table (#F7F9FB, brushed aluminum frame, #0E0F11 desk).
// 10 real/verified archival textures (all 4 official reports + 6 primary exhibits/glass negatives), sampled via textureGrad.
// 4x3 checkmark badge matrix + 3-link disaster chains + signature Row-2 loupe link-break rendered on crisp 2D canvas.
import { HIT, DUR } from './timeline.js';

const W = 1920, H = 1080;
const SIG = '#e84a1a', INK = '#15171a', PAPER = 'rgba(250,250,247,0.97)', MUTED = 'rgba(232,232,228,0.72)';
const PLATE_BG = 'rgba(14,15,17,0.90)', GREY_LINK = 'rgba(62,67,76,0.52)';
const NOGL = /nogl=1/.test(location.search);
const NOSUBS = /nosubs=1/.test(location.search);

// ---------------- math & spline helpers ----------------
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a), 0, 1);
const ss = x => x * x * (3 - 2 * x);
const eio = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eo = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, x) => a + (b - a) * x;
const rot = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * v[0] - s * v[1], s * v[0] + c * v[1]]; };

function track(keys) { // monotone cubic (Fritsch-Carlson)
  const n = keys.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][1] - keys[i][1]) / Math.max(1e-6, keys[i + 1][0] - keys[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? 0 : (d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2));
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
  }
  return t => {
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0; while (t > keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0], u = (t - keys[i][0]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * keys[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * keys[i + 1][1] + (u3 - u2) * h * m[i + 1];
  };
}
const track2 = keys => {
  const x = track(keys.map(k => [k[0], k[1][0]])), y = track(keys.map(k => [k[0], k[1][1]]));
  return t => [x(t), y(t)];
};

// ---------------- table geometry & the 10 archival objects ----------------
// Light table lit glass panel: x in [-8100, +8100], y in [-4300, +4300] (frame = 260, dark desk beyond)
const TABLE_LO = [-8100, -4300], TABLE_HI = [8100, 4300];
const COL_X = [-4000, -1000, 2000, 5000];
const COL_W = 2740;
const ROW_Y = [380, 1480, 2580];
const ROW_H = 740;
const LINK_HUB = [500, 1480]; // central Row-2 convergence link node between Col 2 & Col 3

// Portrait covers (top row, fully visible above badges) & 6 exhibits (laid cleanly in lower glass band behind matrix)
const IT = {
  rep1:   { c: [COL_X[0], -1740], r: -1.4, k: 1.091, size: [2040, 2640] }, // AIR-25-04 cover
  rep2:   { c: [COL_X[1], -1740], r:  0.9, k: 1.091, size: [2040, 2640] }, // MIR-25-36 cover
  rep3:   { c: [COL_X[2], -1740], r: -0.8, k: 0.935, size: [2380, 3080] }, // MIR-25-40 cover
  rep4:   { c: [COL_X[3], -1740], r:  1.2, k: 1.091, size: [2040, 2640] }, // MAIB 22/2026 cover
  ex1:    { c: [-4380, 1460], r: -2.0, k: 0.76, size: [2040, 2640] },     // AIR-25-04 p.46 "No removal record"
  holes:  { c: [-3100, 1520], r:  2.2, k: 0.62, size: [2578, 1586] },     // Fig. 13 empty arrestor bolt holes (glass negative)
  ex2:    { c: [-960,  1480], r:  1.4, k: 0.88, size: [2040, 2640] },     // MIR-25-36 p.73 Findings 1, 5, 6
  ex3:    { c: [1760,  1060], r: -1.5, k: 0.84, size: [2380, 1694] },     // MIR-25-40 p.xviii Exec Summary VDR gaps
  bridge: { c: [2280,  2280], r:  1.8, k: 0.70, size: [1946, 1460] },     // Fig. 4 Dali night helm (glass negative)
  ex4:    { c: [5020,  1460], r: -1.7, k: 0.98, size: [1800, 1340] },     // MAIB Chief Inspector Rob Loder quote
};

const toW = (it, p) => {
  const o = rot([(p[0] - it.size[0] / 2) * it.k, (p[1] - it.size[1] / 2) * it.k], it.r * Math.PI / 180);
  return [it.c[0] + o[0], it.c[1] + o[1]];
};
const itU = it => [it.c[0], it.c[1], it.r * Math.PI / 180, it.k];

// Verified boxes populated from assets/tex/boxes.json at load time (with exact defaults matching prep.py output)
let BX = {
  ex1_noRec: [228, 281.8, 1788.7, 442.8],
  ex1_l1:    [350, 283.8, 1786.7, 343.6],
  ex1_l2:    [228, 330.4, 1778.3, 442.8],
  ex2_f5:    [292, 1136.8, 1731.5, 1248.8],
  ex2_f5l1:  [292, 1138.8, 1658.9, 1194.6],
  ex2_f5l2:  [292, 1191.0, 1729.5, 1246.8],
  ex2_f5l3:  [360.8, 1295.8, 1772.4, 1351.6],
  ex3_ph:    [268, 307.0, 2085.7, 500.8],
  ex3_pg:    [268, 490.2, 2064.3, 623.1],
  ex4_q1:    [110, 406, 1072, 457],
  ex4_q2:    [110, 490, 1059, 541],
  ex4_q3:    [110, 574, 1356, 613],
};

// ---------------- metadata & 4x3 checkmark matrix ----------------
const REPORTS = [
  { no: '01', id: 'NTSB AIR-25-04', date: 'JUN 24, 2025', title: 'Alaska Flight 1282 · 737-9', it: IT.rep1 },
  { no: '02', id: 'NTSB MIR-25-36', date: 'OCT 02, 2025', title: 'OceanGate Submersible Titan', it: IT.rep2 },
  { no: '03', id: 'NTSB MIR-25-40', date: 'NOV 18, 2025', title: 'MV Dali · Key Bridge', it: IT.rep3 },
  { no: '04', id: 'UK MAIB 22/2026', date: 'NOV 19, 2026', title: 'S/Y Bayesian · Sicily', it: IT.rep4 },
];

const FLAW_ROWS = [
  { num: '01', label: 'UNTESTED REALITY', sub: 'Paper vs. real state', y: ROW_Y[0] },
  { num: '02', label: 'SILENT DEFECT', sub: 'Unlogged margin loss', y: ROW_Y[1] },
  { num: '03', label: 'BROKEN FEEDBACK', sub: 'Warning / log failure', y: ROW_Y[2] },
];

const CELLS = [
  // Row 0: UNTESTED REALITY
  [
    { t: HIT.r1c1, h: 'UNVERIFIED REWORK', d: 'BPI & FAA oversight gap' },
    { t: HIT.r1c2, h: '0 CYCLE TESTS', d: '5 cures · winter · towing' },
    { t: HIT.r1c3, h: '1970s PIER SETBACK', d: '200 ft vs 984-ft ship' },
    { t: HIT.r1c4, h: 'UNASSESSED ANCHOR', d: 'Sails down · 73° cliff' },
  ],
  // Row 1: SILENT DEFECT
  [
    { t: HIT.r2c1, h: '4 MISSING BOLTS', d: 'No CMES log · 153 flights' },
    { t: HIT.r2c2, h: 'LAYER 1/2 VOIDS', d: 'Dive 80 split · 7 dives' },
    { t: HIT.r2c3, h: 'WIRE 1 OBSTRUCTED', d: 'Block 381 · no IR scan' },
    { t: HIT.r2c4, h: 'UNPRINTED RED LINE', d: 'Hidden >63 kt limit' },
  ],
  // Row 2: BROKEN FEEDBACK
  [
    { t: HIT.r3c1, h: '2-HR CVR ERASED', d: 'Overwritten before pull' },
    { t: HIT.r3c2, h: 'MISREAD STRAIN', d: 'RTM missed Dive 80 shift' },
    { t: HIT.r3c3, h: '48 s + MONO VDR', d: 'No crew alarm · phone unrec' },
    { t: HIT.r3c4, h: '0 AUTO LIFERAFTS', d: 'No downburst warning' },
  ],
];

// ---------------- loupe positions (world) ----------------
const L0W = [500, -1740];                       // opening seated loupe between MIR-25-36 & MIR-25-40 covers
const L1AW = toW(IT.ex4, [840, 520]);           // ex4_loder verbatim Rob Loder quote
const L1BW = toW(IT.ex2, [1040, 1210]);         // ex2_p073 Finding #5 cycle-life testing
const L2W = [-3900, 1180];                      // ex1_p060 top ("No removal record") + plate_holes negative
const L3W = [1940, 1460];                       // ex3_p018 VDR gaps + plate_bridge negative
const L4W = LINK_HUB;                           // central Row-2 convergence link node
const LENS_RW = 1000, MAG = 2.5;

// ---------------- camera keyframes (single continuous world camera) ----------------
const QUAD_C = [-100, 220];
const QUAD_Z = 0.1145;
const CAM = [
  [0.0,            L0W,                         0.265,  1.2],
  [HIT.lift0,      L0W,                         0.245,  0.8],
  [HIT.tags + 0.6, QUAD_C,                      QUAD_Z, 0.0],
  [HIT.flawRows,   QUAD_C,                      0.116,  0.0],
  [HIT.drop1 - 0.5, L1AW,                       0.295, -1.7],
  [HIT.drop1,      L1AW,                        0.320, -1.7],
  [HIT.dive1,      L1AW,                        0.680, -1.7],
  [HIT.lit1a + 0.65, [L1AW[0] + 60, L1AW[1] + 20], 0.720, -1.7],
  [HIT.lit1b - 0.3,  L1BW,                      0.330,  1.4],
  [HIT.lit1b,        L1BW,                      0.680,  1.4],
  [HIT.rise1,        L1BW,                      0.700,  1.4],
  [HIT.rise1 + 0.75, [-100, 300],               0.116,  0.0],
  [HIT.r1c4 + 0.5,   [-100, 300],               0.116,  0.0],
  [HIT.r1Lock + 0.5, QUAD_C,                    0.1155, 0.0],
  [HIT.drop2,        [-3900, 1260],             0.275, -1.6],
  [HIT.dev2,         [-3900, 1260],             0.305, -1.6],
  [HIT.dive2,        [-4120, 880],              0.680, -1.8],
  [HIT.rise2,        [-4120, 880],              0.700, -1.8],
  [HIT.rise2 + 0.6,  [-100, 420],               0.116,  0.0],
  [HIT.r2c4 + 0.5,   QUAD_C,                    0.115,  0.0],
  [HIT.drop3,        L3W,                       0.265, -0.8],
  [HIT.dev3,         L3W,                       0.295, -0.8],
  [HIT.dive3,        [1820, 1200],              0.590, -1.2],
  [HIT.rise3,        [1820, 1200],              0.610, -1.2],
  [HIT.rise3 + 0.75, QUAD_C,                    QUAD_Z, 0.0],
  [HIT.fullLock,     QUAD_C,                    QUAD_Z, 0.0],
  [HIT.drop4 - 0.6,  [LINK_HUB[0], LINK_HUB[1] - 60], 0.140, 0.0],
  [HIT.drop4,        LINK_HUB,                  0.155,  0.0],
  [HIT.dive4,        LINK_HUB,                  0.180,  0.0],
  [HIT.breakLink + 1.2, LINK_HUB,               0.182,  0.0],
  [HIT.lift4,        LINK_HUB,                  0.160,  0.0],
  [HIT.endCard,      [-100, 620],               0.098,  0.0],
  [DUR,              [-100, 620],               0.096,  0.0],
];

const camC = track2(CAM.map(k => [k[0], k[1]]));
const camLZ = track(CAM.map(k => [k[0], Math.log(k[2])]));
const camR = track(CAM.map(k => [k[0], k[3]]));
const camAt = t => ({ c: camC(t), z: Math.exp(camLZ(t)), th: camR(t) * Math.PI / 180 });
function w2s(w, cam) {
  const d = rot([(w[0] - cam.c[0]) * cam.z, (w[1] - cam.c[1]) * cam.z], cam.th);
  return [W / 2 + d[0], H / 2 + d[1]];
}

// ---------------- dives ----------------
const phys = (t, lw) => ({ S: camAt(t).z * MAG, ic: lw });
function dive(id, lw, tDrop, tLift, keysS, keysC, opts = {}) {
  const s0 = opts.seated ? { S: camAt(tDrop).z * MAG, ic: lw } : phys(tDrop, lw);
  const s1 = phys(tLift, lw);
  return {
    id, lw, tDrop, tLift, seated: !!opts.seated, customLens: !!opts.customLens,
    S: track([[tDrop, s0.S], ...keysS, [tLift, s1.S]]),
    C: track2([[tDrop, lw], ...keysC, [tLift, lw]]),
  };
}
const EX1_NR_W = toW(IT.ex1, [1000, 360]);
const EX3_VP_W = toW(IT.ex3, [1170, 440]);
const BR_MID_W = toW(IT.bridge, [970, 760]);

const D0  = dive('D0',  L0W,  0.0,            HIT.lift0 + 0.1, [], [], { seated: true });
const D1A = dive('D1A', L1AW, HIT.drop1,      HIT.lit1a + 0.85,
  [[HIT.dive1, 0.72], [HIT.lit1a + 0.55, 0.74]],
  [[HIT.dive1, L1AW], [HIT.lit1a + 0.55, [L1AW[0] + 60, L1AW[1] + 20]]]);
const D1B = dive('D1B', L1BW, HIT.lit1b - 0.35, HIT.rise1 + 0.55,
  [[HIT.lit1b, 0.72], [HIT.rise1, 0.72]],
  [[HIT.lit1b, L1BW], [HIT.rise1, L1BW]]);
const D2  = dive('D2',  L2W,  HIT.drop2,      HIT.rise2 + 0.45,
  [[HIT.dev2, 0.58], [HIT.dive2, 0.78], [HIT.rise2, 0.78]],
  [[HIT.dev2, [-3500, 1480]], [HIT.dive2, EX1_NR_W], [HIT.rise2, EX1_NR_W]]);
const D3  = dive('D3',  L3W,  HIT.drop3,      HIT.rise3 + 0.50,
  [[HIT.dev3, 0.65], [HIT.dive3, 0.60], [HIT.rise3, 0.60]],
  [[HIT.dev3, BR_MID_W], [HIT.dive3, EX3_VP_W], [HIT.rise3, EX3_VP_W]]);
const D4  = dive('D4',  L4W,  HIT.drop4,      HIT.lift4,
  [[HIT.dive4, 0.180 * MAG], [HIT.breakLink + 1.0, 0.182 * MAG]],
  [[HIT.dive4, L4W], [HIT.breakLink + 1.0, L4W]], { customLens: true });

const DIVES = [D0, D1A, D1B, D2, D3, D4];

function shot(t) {
  const cam = camAt(t);
  let dv = null;
  for (const d of DIVES) {
    const startPad = d.seated ? 0.0 : 0.4;
    if (t >= d.tDrop - startPad && t <= d.tLift + 0.42) { dv = d; break; }
  }
  const st = {
    cam, t, on: 0, A: 0, lift: 1, ls: [0, 0], R: 0, S: 1, ic: [0, 0], k: 0.16,
    dive: dv, devHoles: 0, devBridge: 0, light: 1.0, sceneDim: 0,
  };
  if (dv) {
    const inn = dv.seated ? 1.0 : seg(t, dv.tDrop - 0.4, dv.tDrop);
    const out = seg(t, dv.tLift, dv.tLift + 0.42);
    st.on = 1;
    st.A = eo(inn) * (1 - ss(out));
    st.lift = 1 + (dv.seated ? 0 : 0.35 * (1 - eo(inn))) + 0.35 * eo(out);
    st.ls = w2s(dv.lw, cam);
    const baseRw = dv.id === 'D4' ? 1220 : LENS_RW;
    st.R = baseRw * cam.z * st.lift;
    const tt = clamp(t, dv.tDrop, dv.tLift);
    st.S = dv.S(tt) * (t < dv.tDrop ? st.lift : 1);
    st.ic = dv.C(tt);
    if (!dv.seated && (t < dv.tDrop || t > dv.tLift)) st.S = cam.z * MAG * st.lift;
    if (dv.id === 'D4') { st.k = 0.08; st.S = cam.z * 2.0; }
    else if (dv.id === 'D1A' || dv.id === 'D1B' || dv.id === 'D2' || dv.id === 'D3') {
      const flatIn = ss(seg(t, dv.tDrop + 0.25, dv.tDrop + 0.95));
      const flatOut = ss(seg(t, dv.tLift - 0.5, dv.tLift));
      st.k = 0.16 * (1 - flatIn * (1 - flatOut));
    }
  }
  st.devHoles = t < HIT.dev2 ? 0 : (t < HIT.dev2 + 0.85 ? 1.25 * eio(seg(t, HIT.dev2, HIT.dev2 + 0.8)) : 1.3);
  st.devBridge = t < HIT.dev3 ? 0 : (t < HIT.dev3 + 0.85 ? 1.25 * eio(seg(t, HIT.dev3, HIT.dev3 + 0.8)) : 1.3);
  // Gentle light-table dimmer at the end (1.0 -> 0.62)
  st.light = 1.0 - 0.38 * eio(seg(t, HIT.dimDown, DUR - 1.2));
  // Subtle dimming behind badge/convergence overlays? Keep glass crisp & bright!
  st.sceneDim = 0.0;
  return st;
}

function int2s(w, st) {
  const q = [(w[0] - st.ic[0]) * st.S, (w[1] - st.ic[1]) * st.S];
  const r = rot(q, st.cam.th);
  return [st.ls[0] + r[0], st.ls[1] + r[1]];
}

// Animated lit-line sweeps in [0..1]
const swp = (t, t0, d = 0.9) => eio(seg(t, t0, t0 + d));
const d1aLit = t => swp(t, HIT.lit1a, 0.85) * (1 - ss(seg(t, HIT.lit1b - 0.4, HIT.lit1b - 0.1)));
const d1bLit = t => swp(t, HIT.lit1b, 0.85) * (1 - ss(seg(t, HIT.rise1 + 0.1, HIT.rise1 + 0.5)));
const d2Lit  = t => swp(t, HIT.lit2,  0.80) * (1 - ss(seg(t, HIT.rise2 + 0.1, HIT.rise2 + 0.5)));
const d3aLit = t => swp(t, HIT.lit3a, 0.80) * (1 - ss(seg(t, HIT.rise3 + 0.1, HIT.rise3 + 0.5)));
const d3bLit = t => swp(t, HIT.lit3b, 0.80) * (1 - ss(seg(t, HIT.rise3 + 0.1, HIT.rise3 + 0.5)));

// ---------------- WebGL2 shader ----------------
const glCv = document.getElementById('gl');
const ov = document.getElementById('ov').getContext('2d');
let gl = null, prog = null;
const U = {};

function initGL() {
  gl = glCv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
  if (!gl) throw new Error('WebGL2 unavailable');
  const VS = `#version 300 es
  in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
  const FS = `#version 300 es
  precision highp float;
  uniform sampler2D tR1, tR2, tR3, tR4, tE1, tHoles, tE2, tE3, tBridge, tE4;
  uniform vec4 uR1, uR2, uR3, uR4, uE1, uHoles, uE2, uE3, uBridge, uE4;
  uniform vec2 uCam; uniform float uZ, uRot, uT, uLight;
  uniform vec2 uLensC; uniform float uLensR, uLensOn, uLensA, uLift;
  uniform vec2 uIntC; uniform float uS, uK, uDevH, uDevB, uSceneDim;
  uniform vec4 uEx4Q; // lit progress q1,q2,q3, dim
  uniform vec2 uEx2F; // lit f5, dim
  uniform vec2 uEx1N; // lit noRec, dim
  uniform vec3 uEx3L; // lit phone, param, dim
  uniform vec4 uB4Q1, uB4Q2, uB4Q3, uB2L1, uB2L2, uB2L3, uB1L1, uB1L2, uB3P, uB3G;
  out vec4 o;

  float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
  vec2 rot(vec2 v, float a){ float c=cos(a), s=sin(a); return vec2(c*v.x-s*v.y, s*v.x+c*v.y); }
  vec4 tg(sampler2D t, vec2 uv, float fpx){
    vec2 sz = vec2(textureSize(t, 0)); vec2 f = vec2(fpx)/sz;
    return textureGrad(t, uv, vec2(f.x, 0.), vec2(0., f.y));
  }
  vec2 itemUV(vec4 it, sampler2D t, vec2 w){
    vec2 sz = vec2(textureSize(t, 0));
    return (rot(w - it.xy, -it.z)/it.w + sz*0.5)/sz;
  }
  bool inside(vec2 uv){ return uv.x > 0. && uv.y > 0. && uv.x < 1. && uv.y < 1.; }
  float band(vec2 px, vec4 b, float p, float fe){
    float ex = smoothstep(b.x - 24., b.x + 12., px.x) * (1. - smoothstep(mix(b.x, b.z, p) - 10., mix(b.x, b.z, p) + 32., px.x));
    float ey = smoothstep(b.y - fe, b.y + fe*0.35, px.y) * (1. - smoothstep(b.w - fe*0.35, b.w + fe, px.y));
    return ex * ey * step(0.001, p);
  }
  vec3 lightTable(vec2 w){
    vec2 lo = vec2(${TABLE_LO[0]}., ${TABLE_LO[1]}.), hi = vec2(${TABLE_HI[0]}., ${TABLE_HI[1]}.);
    vec2 d = min(w - lo, hi - w); float e = min(d.x, d.y);
    vec2 cd = w / vec2(11500., 7000.);
    float L = (1. - 0.13*dot(cd, cd)) + (vn(w*0.015)-0.5)*0.009 + (vn(w*0.0022)-0.5)*0.011;
    vec3 lit = vec3(0.968, 0.976, 0.986)*L*uLight + vec3(0.04, 0.043, 0.048)*(1. - uLight);
    vec3 frame = vec3(0.32, 0.335, 0.35) + 0.045*vn(vec2(w.x*0.002, w.y*0.35)) - 0.14*smoothstep(0., 260., e + 260.);
    vec3 desk = vec3(0.055, 0.058, 0.064) + 0.010*vn(w*0.003);
    return e > 0. ? lit : (e > -260. ? frame : desk);
  }
  vec3 paper(vec3 L, vec3 tex, float lit, float dim){
    vec3 base = L * tex * 1.01 + vec3(0.015)*(1. - uLight);
    vec3 ink = L * pow(max(tex, vec3(0.)), vec3(1.55)) * 1.15;
    return mix(base * mix(1., 0.58, dim), ink, lit);
  }
  vec3 negativePlate(vec3 L, vec3 posRgb, float m, float dev, vec3 col, vec2 lv){
    float pos = dot(posRgb, vec3(0.299, 0.587, 0.114));
    float T = 0.038 + 0.90*pow(clamp(1. - pos, 0., 1.), 1.25);
    vec3 neg = L * T * vec3(0.98, 0.93, 0.85);
    vec3 pc = clamp((posRgb - vec3(lv.x)) / (lv.y - lv.x), 0., 1.);
    pc = pow(pc, vec3(1.06));
    pc = pc * (0.28 + 0.72*uLight);
    return mix(col, mix(neg, pc, dev), m);
  }
  float speck(vec2 p, float cell, float thr){
    vec2 g = floor(p/cell), f = p/cell - g;
    if (h21(g) < thr) return 0.;
    vec2 c = vec2(.2) + .6*vec2(h21(g+3.1), h21(g+7.7)); float r = .05 + .11*h21(g+1.3);
    return smoothstep(r, r*.35, length(f - c));
  }
  vec3 scene(vec2 w, bool interior, float devH, float devB, float fp){
    vec3 L = lightTable(w), col = L;

    // 4 official report covers (top row)
    vec2 u;
    u = itemUV(uR1, tR1, w); if (inside(u)) col = paper(L, tg(tR1, u, fp/uR1.w).rgb, 0., 0.);
    u = itemUV(uR2, tR2, w); if (inside(u)) col = paper(L, tg(tR2, u, fp/uR2.w).rgb, 0., 0.);
    u = itemUV(uR3, tR3, w); if (inside(u)) col = paper(L, tg(tR3, u, fp/uR3.w).rgb, 0., 0.);
    u = itemUV(uR4, tR4, w); if (inside(u)) col = paper(L, tg(tR4, u, fp/uR4.w).rgb, 0., 0.);

    // Lower evidence exhibits (paper + two real silver-gelatin glass negatives)
    u = itemUV(uE1, tE1, w);
    if (inside(u)){
      vec2 px = u * vec2(textureSize(tE1, 0));
      float lit = max(band(px, uB1L1, uEx1N.x, 12.), band(px, uB1L2, uEx1N.x, 12.));
      col = paper(L, tg(tE1, u, fp/uE1.w).rgb, lit, uEx1N.y);
    }
    u = itemUV(uHoles, tHoles, w);
    if (inside(u)){
      vec4 s = tg(tHoles, u, fp/uHoles.w);
      col = negativePlate(L, s.rgb, s.a, interior ? devH : 0., col, vec2(0.06, 0.94));
    }
    u = itemUV(uE2, tE2, w);
    if (inside(u)){
      vec2 px = u * vec2(textureSize(tE2, 0));
      float lit = max(band(px, uB2L1, uEx2F.x, 10.), max(band(px, uB2L2, uEx2F.x, 10.), band(px, uB2L3, uEx2F.x, 10.)));
      col = paper(L, tg(tE2, u, fp/uE2.w).rgb, lit, uEx2F.y);
    }
    u = itemUV(uE3, tE3, w);
    if (inside(u)){
      vec2 px = u * vec2(textureSize(tE3, 0));
      float lit = max(band(px, uB3P, uEx3L.x, 12.), band(px, uB3G, uEx3L.y, 12.));
      col = paper(L, tg(tE3, u, fp/uE3.w).rgb, lit, uEx3L.z);
    }
    u = itemUV(uBridge, tBridge, w);
    if (inside(u)){
      vec4 s = tg(tBridge, u, fp/uBridge.w);
      col = negativePlate(L, s.rgb, s.a, interior ? devB : 0., col, vec2(0.03, 0.92));
    }
    u = itemUV(uE4, tE4, w);
    if (inside(u)){
      vec2 px = u * vec2(textureSize(tE4, 0));
      float lit = max(band(px, uB4Q1, uEx4Q.x, 12.), max(band(px, uB4Q2, uEx4Q.y, 12.), band(px, uB4Q3, uEx4Q.z, 12.)));
      col = paper(L, tg(tE4, u, fp/uE4.w).rgb, lit, uEx4Q.w);
    }

    // Subtle procedural dust anchored to glass
    float dd = speck(w, 85., 0.960)*0.45 + speck(w + 37., 23., 0.978)*0.30;
    col *= 1. - dd * 0.42;
    return col;
  }

  void main(){
    vec2 s = vec2(gl_FragCoord.x, 1080. - gl_FragCoord.y);
    vec2 w = uCam + rot(s - vec2(960., 540.), -uRot) / uZ;
    vec2 dl = s - uLensC; float r = length(dl), rho = r / max(uLensR, 1.);
    vec3 table = scene(w, false, 0., 0., 1. / uZ);
    vec3 col = table;

    if (uLensOn > 0.5){
      vec2 sd = s - (uLensC + vec2(26., 34.)*(uLift - 1.)*uLensR/120.);
      float sr = length(sd)/max(uLensR, 1.);
      vec3 under = table * (1. - 0.22*(uLift - 1.)/0.35*uLensA*smoothstep(1.55, 1.05, sr));
      vec3 lc;
      if (rho < 1.0){
        float dH = uDevH >= 1.25 ? 1. : 1. - smoothstep(uDevH - 0.14, uDevH, rho);
        float dB = uDevB >= 1.25 ? 1. : 1. - smoothstep(uDevB - 0.14, uDevB, rho);
        vec3 c3;
        for (int i=0;i<3;i++){
          float k = uK*(1. + float(i-1)*0.10);
          vec2 q = dl / (1. + k*rho*rho) * (1. - float(i-1)*0.004*uK/0.16);
          vec2 wi = uIntC + rot(q, -uRot) / uS;
          c3[i] = scene(wi, true, dH, dB, 1. / uS)[i];
        }
        lc = c3;
        float fH = (uDevH > 0.01 && uDevH < 1.15) ? exp(-pow((rho - uDevH)/0.022, 2.)) : 0.;
        float fB = (uDevB > 0.01 && uDevB < 1.15) ? exp(-pow((rho - uDevB)/0.022, 2.)) : 0.;
        lc += vec3(0.95, 0.45, 0.22)*0.22*max(fH, fB);
        lc *= 1. - 0.24*smoothstep(0.80, 1.0, rho);
        vec2 hp = dl/uLensR - vec2(-0.38, -0.46); lc += vec3(0.055)*exp(-dot(hp,hp)*7.);
        vec2 hp2 = dl/uLensR - vec2(0.42, 0.50); lc += vec3(0.022)*exp(-dot(hp2,hp2)*14.);
        lc *= 1. - uSceneDim;
      } else if (rho < 1.065){
        float u = (rho - 1.0)/0.065; vec2 nd = dl / max(r, 1.);
        float lit = max(0., dot(nd, normalize(vec2(-0.55, -0.83))));
        float bev = exp(-pow((u - 0.18)/0.09, 2.))*0.9 + exp(-pow((u - 0.85)/0.07, 2.))*0.5;
        lc = vec3(0.042, 0.044, 0.048) + vec3(0.62, 0.64, 0.66)*pow(lit, 5.)*bev + 0.05*bev + vn(vec2(atan(dl.y, dl.x)*180., u*4.))*0.02;
      } else if (rho < 1.28){
        float u = (rho - 1.065)/0.215;
        vec2 s2 = uLensC + dl*(0.955 + 0.045*u);
        vec2 w2 = uCam + rot(s2 - vec2(960., 540.), -uRot) / uZ;
        lc = scene(w2, false, 0., 0., 1. / uZ)*0.93 + 0.032*uLight;
        lc *= 1. - 0.42*exp(-pow(u/0.05, 2.));
        lc += vec3(0.20, 0.21, 0.22)*exp(-pow((u - 0.93)/0.035, 2.))*uLight;
        lc *= 1. - 0.25*exp(-pow((u - 1.0)/0.015, 2.));
      } else {
        lc = under * (1. - (0.07*exp(-pow((rho - 1.30)/0.05, 2.)) + 0.03*exp(-pow((rho - 1.3)/0.25, 2.)))*(2. - uLift));
      }
      col = mix(under, lc, uLensA);
    }

    vec2 sv = (s - vec2(960., 540.)) / vec2(1120., 760.);
    col *= 1. - 0.10*dot(sv, sv);
    float g = h21(s + fract(uT*24.*0.6180339)*vec2(311.7, 217.3)) - 0.5;
    col += g * 0.014;
    o = vec4(clamp(col, 0., 1.), 1.);
  }`;

  const shd = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  prog = gl.createProgram();
  gl.attachShader(prog, shd(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, shd(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aLoc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(aLoc);
  gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
  const names = [
    'tR1','tR2','tR3','tR4','tE1','tHoles','tE2','tE3','tBridge','tE4',
    'uR1','uR2','uR3','uR4','uE1','uHoles','uE2','uE3','uBridge','uE4',
    'uCam','uZ','uRot','uT','uLight','uLensC','uLensR','uLensOn','uLensA','uLift',
    'uIntC','uS','uK','uDevH','uDevB','uSceneDim',
    'uEx4Q','uEx2F','uEx1N','uEx3L',
    'uB4Q1','uB4Q2','uB4Q3','uB2L1','uB2L2','uB2L3','uB1L1','uB1L2','uB3P','uB3G',
  ];
  for (const n of names) U[n] = gl.getUniformLocation(prog, n);
}

function uploadTex(unit, src) {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const ext = gl.getExtension('EXT_texture_filter_anisotropic');
  if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
}
const loadImg = src => new Promise((res, rej) => {
  const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('missing ' + src)); i.src = src;
});

// ---------------- 2D drawing primitives ----------------
let TXT = [];
function drawText(c, id, s, x, y, font, color, opt = {}) {
  c.font = font; c.fillStyle = color; c.textBaseline = opt.base || 'alphabetic'; c.textAlign = opt.align || 'left';
  c.fillText(s, x, y);
  if (id && c.globalAlpha * (opt.alpha ?? 1) > 0.65) {
    const m = c.measureText(s), wdt = m.width;
    const x0 = opt.align === 'right' ? x - wdt : opt.align === 'center' ? x - wdt / 2 : x;
    const tf = c.getTransform();
    const p0 = tf.transformPoint({ x: x0, y: y - (m.actualBoundingBoxAscent || 18) });
    const p1 = tf.transformPoint({ x: x0 + wdt, y: y + (m.actualBoundingBoxDescent || 4) });
    TXT.push({
      id, text: opt.full || s, pass: !!opt.pass,
      x0: Math.min(p0.x, p1.x), y0: Math.min(p0.y, p1.y),
      x1: Math.max(p0.x, p1.x), y1: Math.max(p0.y, p1.y),
    });
  }
  c.textAlign = 'left';
}
function plate(c, x, y, w, h, r = 5, fill = PLATE_BG) {
  c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
}
function ring(c, p, r, k, lw = 2.4, col = SIG) {
  c.strokeStyle = col; c.lineWidth = lw;
  c.beginPath(); c.arc(p[0], p[1], r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); c.stroke();
}
function drawCheck(c, cx, cy, sz, k, col = '#ffffff', lw = 3.2) {
  if (k <= 0) return;
  const p0 = [cx - sz * 0.34, cy + sz * 0.02];
  const p1 = [cx - sz * 0.06, cy + sz * 0.30];
  const p2 = [cx + sz * 0.38, cy - sz * 0.28];
  const l1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  const l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
  const d = (l1 + l2) * clamp(k, 0, 1);
  c.save(); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(p0[0], p0[1]);
  if (d <= l1) {
    const u = d / l1;
    c.lineTo(lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u));
  } else {
    c.lineTo(p1[0], p1[1]);
    const u = Math.min(1, (d - l1) / l2);
    c.lineTo(lerp(p1[0], p2[0], u), lerp(p1[1], p2[1], u));
  }
  c.stroke(); c.restore();
}
function drawChainLink(c, cx, cy, w, h, brokenFrac, strokeCol) {
  // Precision interlocking stadium link that shears cleanly open on brokenFrac > 0
  const sep = eio(brokenFrac) * (w * 0.34);
  const tilt = eio(brokenFrac) * 0.20;
  c.save(); c.strokeStyle = strokeCol; c.lineWidth = Math.max(2.5, h * 0.19); c.lineCap = 'round';
  // Left half
  c.save(); c.translate(cx - sep, cy); c.rotate(-tilt);
  c.beginPath();
  c.moveTo(w * 0.02, -h * 0.5); c.lineTo(-w * 0.22, -h * 0.5);
  c.arc(-w * 0.22, 0, h * 0.5, -Math.PI / 2, Math.PI / 2, true);
  c.lineTo(w * 0.02, h * 0.5);
  c.stroke(); c.restore();
  // Right half
  c.save(); c.translate(cx + sep, cy); c.rotate(tilt);
  c.beginPath();
  c.moveTo(-w * 0.02, -h * 0.5); c.lineTo(w * 0.22, -h * 0.5);
  c.arc(w * 0.22, 0, h * 0.5, -Math.PI / 2, Math.PI / 2, false);
  c.lineTo(-w * 0.02, h * 0.5);
  c.stroke(); c.restore();
  c.restore();
}

// ---------------- matrix visibility envelope ----------------
// Cleanly hidden during close-up Dives 1A, 1B, 2, 3 so exhibits and glass negatives shine completely unobstructed!
function matrixAlpha(t) {
  const f1 = 1 - ss(seg(t, HIT.drop1 - 0.55, HIT.drop1 - 0.15)) * (1 - ss(seg(t, HIT.rise1 + 0.10, HIT.rise1 + 0.55)));
  const f2 = 1 - ss(seg(t, HIT.drop2 - 0.45, HIT.drop2 - 0.10)) * (1 - ss(seg(t, HIT.rise2 + 0.10, HIT.rise2 + 0.50)));
  const f3 = 1 - ss(seg(t, HIT.drop3 - 0.45, HIT.drop3 - 0.10)) * (1 - ss(seg(t, HIT.rise3 + 0.10, HIT.rise3 + 0.55)));
  return clamp(f1 * f2 * f3, 0, 1);
}

// ---------------- overlays ----------------
let CUES = [];
function drawSubtitles(c, t) {
  if (NOSUBS) return;
  for (const q of CUES) {
    if (t < q.t0 || t >= q.t1) continue;
    const a = Math.min(seg(t, q.t0, q.t0 + 0.12), 1 - seg(t, q.t1 - 0.12, q.t1));
    c.save(); c.globalAlpha = a;
    c.font = '500 30px PS';
    const tw = c.measureText(q.en).width;
    const bw = tw + 56, x0 = (W - bw) / 2, y0 = 954, bh = 74;
    plate(c, x0, y0, bw, bh, 3, 'rgba(14,15,17,0.86)');
    c.fillStyle = SIG; c.fillRect(x0, y0, 3, bh);
    drawText(c, null, q.en, W / 2, y0 + 47, '500 30px PS', 'rgba(250,250,247,0.97)', { align: 'center' });
    c.restore();
  }
}

function drawMatrix(c, t, st) {
  const ma = matrixAlpha(t);
  if (ma <= 0.01) return;
  const cam = st.cam;
  const brk = seg(t, HIT.breakLink, HIT.breakLink + 0.65);
  const dec = i => eio(seg(t, HIT.breakLink + 0.12 + Math.abs(i - 1.5) * 0.10, HIT.breakLink + 0.52 + Math.abs(i - 1.5) * 0.10));
  const sc = clamp(cam.z / QUAD_Z, 0.4, 2.0);
  const lockK = eo(seg(t, HIT.fullLock, HIT.fullLock + 0.45));

  c.save();
  c.globalAlpha = ma;

  // 1. Report catalogue header strips above each of the 4 official report covers
  REPORTS.forEach((rep, i) => {
    const t0 = HIT.tags + i * 0.75;
    const a = eo(seg(t, t0, t0 + 0.35));
    if (a <= 0) return;
    const pTop = w2s([COL_X[i] - COL_W / 2, -3790], cam);
    const pBot = w2s([COL_X[i] + COL_W / 2, -3270], cam);
    const w = pBot[0] - pTop[0], h = pBot[1] - pTop[1];
    c.save(); c.globalAlpha = ma * a;
    plate(c, pTop[0], pTop[1], w, h, 4, 'rgba(14,15,17,0.90)');
    c.fillStyle = brk > 0.2 ? GREY_LINK : SIG;
    c.fillRect(pTop[0], pTop[1], w, 3);
    const fId = `500 ${Math.round(14 * sc)}px PM`;
    const fDt = `400 ${Math.round(12 * sc)}px PM`;
    const fTi = `500 ${Math.round(15 * sc)}px PS`;
    drawText(c, null, `${rep.no} ${rep.id}`, pTop[0] + 12 * sc, pTop[1] + 24 * sc, fId, PAPER, { pass: true });
    drawText(c, null, rep.date.replace(/\s+\d{2},/, ''), pTop[0] + w - 12 * sc, pTop[1] + 23 * sc, fDt, MUTED, { align: 'right', pass: true });
    drawText(c, null, rep.title, pTop[0] + 12 * sc, pTop[1] + 49 * sc, fTi, 'rgba(232,232,228,0.92)', { pass: true });
    c.restore();
  });

  // 2. Subtle 3 horizontal glass alignment rails
  const rk = eio(seg(t, HIT.rails, HIT.rails + 0.85));
  if (rk > 0) {
    ROW_Y.forEach((wy) => {
      const a = w2s([-7800, wy], cam);
      const b = w2s([lerp(-7800, 7700, rk), wy], cam);
      c.save();
      c.strokeStyle = 'rgba(21,23,26,0.28)';
      c.lineWidth = Math.max(1.2, 1.8 * sc);
      c.setLineDash([6 * sc, 5 * sc]);
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
      c.restore();
    });
  }

  // 3. Left rail flaw row headers + 12 empty scoring sockets
  FLAW_ROWS.forEach((row, r) => {
    const t0 = HIT.flawRows + r * 1.125;
    const ra = eo(seg(t, t0, t0 + 0.4));
    if (ra <= 0) return;
    const p0 = w2s([-7800, row.y - ROW_H / 2], cam);
    const p1 = w2s([-5620, row.y + ROW_H / 2], cam);
    const w = p1[0] - p0[0], h = p1[1] - p0[1];
    const severedRow = r === 1 && brk > 0.15;
    c.save(); c.globalAlpha = ma * ra;
    plate(c, p0[0], p0[1], w, h, 4, severedRow ? 'rgba(20,22,26,0.92)' : 'rgba(14,15,17,0.88)');
    c.fillStyle = severedRow ? '#7c828c' : SIG;
    c.fillRect(p0[0], p0[1], 4 * sc, h);
    drawText(c, null, `FLAW ${row.num}`, p0[0] + 15 * sc, p0[1] + 25 * sc, `600 ${Math.round(13 * sc)}px PM`, severedRow ? '#9aa0aa' : SIG, { pass: true });
    drawText(c, null, row.label, p0[0] + 15 * sc, p0[1] + 50 * sc, `700 ${Math.round(18 * sc)}px PM`, PAPER, { pass: true });
    drawText(c, null, row.sub, p0[0] + 15 * sc, p0[1] + 72 * sc, `400 ${Math.round(13 * sc)}px PS`, MUTED, { pass: true });
    c.restore();

    // Empty scoring sockets before checkmarks arrive
    for (let ci = 0; ci < 4; ci++) {
      const c0 = w2s([COL_X[ci] - COL_W / 2, row.y - ROW_H / 2], cam);
      const c1 = w2s([COL_X[ci] + COL_W / 2, row.y + ROW_H / 2], cam);
      c.save(); c.globalAlpha = ma * ra * 0.85;
      c.fillStyle = 'rgba(247,249,251,0.52)';
      c.strokeStyle = 'rgba(21,23,26,0.34)';
      c.lineWidth = Math.max(1.0, 1.5 * sc);
      c.beginPath(); c.roundRect(c0[0], c0[1], c1[0] - c0[0], c1[1] - c0[1], 4); c.fill(); c.stroke();
      c.restore();
    }
  });

  // 4. Vertical 3-link disaster chains (Cover -> Row 1 -> Row 2 -> Row 3)
  for (let ci = 0; ci < 4; ci++) {
    const dk = dec(ci);
    const activeChain = lockK > 0;
    const isBroken = dk > 0.05;
    const strokeCol = !activeChain ? 'rgba(21,23,26,0.22)' : (isBroken ? 'rgba(84,90,99,0.50)' : SIG);
    const lw = activeChain ? (isBroken ? 2.4 * sc : 4.2 * sc) : 1.6 * sc;

    // Cover bottom to Row 1 top, Row 1 bottom to Row 2 top, Row 2 bottom to Row 3 top
    const segs = [[-220, 0], [ROW_Y[0] + ROW_H / 2, ROW_Y[1] - ROW_H / 2], [ROW_Y[1] + ROW_H / 2, ROW_Y[2] - ROW_H / 2]];
    segs.forEach(([ya, yb], si) => {
      const a = w2s([COL_X[ci], ya], cam);
      const b = w2s([COL_X[ci], yb], cam);
      c.save();
      c.strokeStyle = strokeCol;
      c.lineWidth = lw;
      if (isBroken) {
        c.setLineDash([5 * sc, 5 * sc]);
        c.globalAlpha = ma * 0.65;
      } else {
        c.globalAlpha = ma * (activeChain ? lockK : eo(seg(t, HIT.r1c1 + ci * 0.75, HIT.r1c1 + ci * 0.75 + 0.35)) * 0.55);
      }
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
      // Small machined link collar between rows
      if (activeChain && si >= 1) {
        c.setLineDash([]);
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        drawChainLink(c, mid[0], mid[1], 24 * sc, 12 * sc, si === 1 ? dk : 0, strokeCol);
      }
      c.restore();
    });
  }

  // Horizontal Row-2 chain bus through central hub node [500, 1480] (once 12/12 locks)
  if (lockK > 0) {
    const busL = w2s([COL_X[1] + COL_W / 2, ROW_Y[1]], cam);
    const busR = w2s([COL_X[2] - COL_W / 2, ROW_Y[1]], cam);
    const hub = w2s(LINK_HUB, cam);
    c.save();
    c.strokeStyle = brk > 0.05 ? 'rgba(84,90,99,0.5)' : SIG;
    c.lineWidth = 3.2 * sc;
    c.globalAlpha = ma * lockK;
    if (brk > 0.05) c.setLineDash([4 * sc, 4 * sc]);
    c.beginPath(); c.moveTo(busL[0], busL[1]); c.lineTo(hub[0] - 12 * sc, hub[1]); c.stroke();
    c.beginPath(); c.moveTo(hub[0] + 12 * sc, hub[1]); c.lineTo(busR[0], busR[1]); c.stroke();
    c.setLineDash([]);
    // Mini link badge at hub when loupe is not magnifying it
    if (!st.dive || st.dive.id !== 'D4' || st.A < 0.25) {
      drawChainLink(c, hub[0], hub[1], 32 * sc, 14 * sc, brk, brk > 0.05 ? '#6e7580' : SIG);
    }
    c.restore();
  }

  // 5. The 12 Crisp Checkmark Badges (single signal colour #E84A1A)
  let checkedTotal = 0;
  for (let r = 0; r < 3; r++) {
    let rowChecked = 0;
    for (let ci = 0; ci < 4; ci++) {
      const cell = CELLS[r][ci];
      const k = eo(seg(t, cell.t, cell.t + 0.30));
      if (k <= 0) continue;
      checkedTotal++; rowChecked++;
      const dk = r === 1 ? dec(ci) : 0;
      const p0 = w2s([COL_X[ci] - COL_W / 2, ROW_Y[r] - ROW_H / 2], cam);
      const p1 = w2s([COL_X[ci] + COL_W / 2, ROW_Y[r] + ROW_H / 2], cam);
      const w = p1[0] - p0[0], h = p1[1] - p0[1];
      const pop = 1 + 0.06 * Math.sin(clamp(seg(t, cell.t, cell.t + 0.24), 0, 1) * Math.PI);
      const cx = (p0[0] + p1[0]) / 2, cy = (p0[1] + p1[1]) / 2;

      c.save();
      c.translate(cx, cy); c.scale(pop, pop); c.translate(-cx, -cy);
      c.globalAlpha = ma * Math.min(1, k * 1.6);
      const dimRow = r === 1 && dk > 0.2;
      plate(c, p0[0], p0[1], w, h, 4, dimRow ? 'rgba(24,26,30,0.78)' : 'rgba(14,15,17,0.92)');
      // Hairline border
      c.strokeStyle = lockK > 0.2 && !dimRow ? SIG : 'rgba(250,250,247,0.18)';
      c.lineWidth = lockK > 0.2 && !dimRow ? 2.0 * sc : 1.0 * sc;
      c.beginPath(); c.roundRect(p0[0], p0[1], w, h, 4); c.stroke();

      // Solid #E84A1A checkmark square (dimmed neutral if Row-2 link broken)
      const sq = 44 * sc;
      const sx = p0[0] + 15 * sc, sy = p0[1] + (h - sq) / 2;
      c.fillStyle = dimRow ? '#565c66' : SIG;
      c.beginPath(); c.roundRect(sx, sy, sq, sq, 5 * sc); c.fill();
      if (dimRow) {
        // Clean diagonal slash across severed checkmark badge
        c.strokeStyle = SIG; c.lineWidth = 3.0 * sc;
        c.beginPath(); c.moveTo(sx - 4 * sc, sy + sq + 4 * sc); c.lineTo(sx + sq + 4 * sc, sy - 4 * sc); c.stroke();
      } else {
        drawCheck(c, sx + sq / 2, sy + sq / 2, sq * 0.72, seg(t, cell.t + 0.04, cell.t + 0.26), '#ffffff', 3.4 * sc);
      }

      const tx = sx + sq + 14 * sc;
      drawText(c, null, cell.h, tx, p0[1] + h * 0.44, `700 ${Math.round(16 * sc)}px PM`, dimRow ? 'rgba(220,224,228,0.62)' : PAPER, { pass: true });
      drawText(c, null, cell.d, tx, p0[1] + h * 0.74, `400 ${Math.round(14 * sc)}px PS`, dimRow ? 'rgba(180,185,192,0.52)' : 'rgba(232,232,228,0.88)', { pass: true });
      c.restore();
    }

    // Right-hand row tally badge (4 / 4 ✓)
    if (rowChecked > 0) {
      const p0 = w2s([6620, ROW_Y[r] - ROW_H / 2], cam);
      const p1 = w2s([7760, ROW_Y[r] + ROW_H / 2], cam);
      const w = p1[0] - p0[0], h = p1[1] - p0[1];
      const severRow = r === 1 && brk > 0.2;
      c.save(); c.globalAlpha = ma;
      plate(c, p0[0], p0[1], w, h, 4, 'rgba(14,15,17,0.90)');
      c.fillStyle = severRow ? '#636a75' : SIG;
      c.fillRect(p0[0] + w - 4 * sc, p0[1], 4 * sc, h);
      const lbl = severRow ? 'BROKEN' : `${rowChecked} / 4`;
      drawText(c, null, lbl, p0[0] + w / 2, p0[1] + h * 0.50, `700 ${Math.round(severRow ? 21 * sc : 28 * sc)}px PM`, severRow ? '#c9ced6' : SIG, { align: 'center', pass: true });
      drawText(c, null, severRow ? 'LINK CUT' : 'MATCHED', p0[0] + w / 2, p0[1] + h * 0.79, `500 ${Math.round(12 * sc)}px PM`, MUTED, { align: 'center', pass: true });
      c.restore();
    }
  }

  // 6. Top-Right Summary Score Plate (appears once Row 1 finishes)
  if (checkedTotal >= 4) {
    const p0 = w2s([6620, -3790], cam);
    const p1 = w2s([7760, -3100], cam);
    const w = p1[0] - p0[0], h = p1[1] - p0[1];
    const sa = eo(seg(t, HIT.r1Lock - 0.15, HIT.r1Lock + 0.35));
    const isBroken = brk > 0.2;
    c.save(); c.globalAlpha = ma * sa;
    plate(c, p0[0], p0[1], w, h, 4, 'rgba(14,15,17,0.92)');
    c.fillStyle = SIG; c.fillRect(p0[0], p0[1], w, 3);
    drawText(c, null, isBroken ? '0' : `${checkedTotal} / 12`, p0[0] + w / 2, p0[1] + h * 0.52, `700 ${Math.round(30 * sc)}px PM`, isBroken ? PAPER : SIG, { align: 'center', pass: true });
    drawText(c, null, isBroken ? 'CATASTROPHES' : 'FLAWS ALIGNED', p0[0] + w / 2, p0[1] + h * 0.80, `500 ${Math.round(11 * sc)}px PM`, MUTED, { align: 'center', pass: true });
    c.restore();
  }

  c.restore();
}

// ---------------- dive close-up reading overlays ----------------
function drawCard(c, id, x, y, w, h, lines, alpha, align = 'left') {
  if (alpha <= 0.01) return;
  c.save(); c.globalAlpha = alpha;
  plate(c, x, y, w, h, 4, 'rgba(14,15,17,0.88)');
  c.fillStyle = SIG; c.fillRect(x, y, 3, h);
  lines.forEach(([font, col, txt, dy, key], idx) => {
    drawText(c, key || (idx === 0 ? id : null), txt, align === 'right' ? x + w - 22 : x + 22, y + dy, font, col, { align });
  });
  c.restore();
}

function drawUnderline(c, it, bx, k, st) {
  if (k <= 0) return;
  const a = int2s(toW(it, [bx[0], bx[3] + 8]), st);
  const b = int2s(toW(it, [lerp(bx[0], bx[2], k), bx[3] + 8]), st);
  c.strokeStyle = SIG; c.lineWidth = 3.2;
  c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
}

function drawDives(c, t, st) {
  if (!st.dive) return;
  // Clip dive underlines inside lens radius
  const clipLens = () => {
    c.beginPath(); c.arc(st.ls[0], st.ls[1], Math.max(0, st.R - 6), 0, Math.PI * 2); c.clip();
  };

  // D1A: MAIB Chief Inspector Rob Loder verbatim quote
  if (st.dive === D1A) {
    const lk = d1aLit(t);
    const fade = 1 - ss(seg(t, HIT.lit1b - 0.45, HIT.lit1b - 0.12));
    if (lk > 0) {
      c.save(); c.globalAlpha = fade; clipLens();
      drawUnderline(c, IT.ex4, BX.ex4_q1, lk, st);
      drawUnderline(c, IT.ex4, BX.ex4_q2, lk, st);
      drawUnderline(c, IT.ex4, BX.ex4_q3, lk, st);
      c.restore();
    }
    drawCard(c, 'd1', 80, 74, 430, 128, [
      ['600 16px PM', SIG, 'FLAW 01', 34, null],
      ['600 25px PS', PAPER, 'UK MAIB Report 22/2026', 70, null],
      ['400 16px PM', MUTED, 'Never assessed at anchor, sails down', 102, null],
    ], eo(seg(t, HIT.drop1, HIT.drop1 + 0.3)) * fade);
  }

  // D1B: NTSB MIR-25-36 Finding #5 (no cycle-life testing)
  if (st.dive === D1B && t > HIT.lit1b - 0.15) {
    const lk = d1bLit(t);
    const fade = 1 - ss(seg(t, HIT.rise1 + 0.05, HIT.rise1 + 0.4));
    c.save(); c.globalAlpha = fade; clipLens();
    drawUnderline(c, IT.ex2, BX.ex2_f5l1, lk, st);
    drawUnderline(c, IT.ex2, BX.ex2_f5l2, lk, st);
    drawUnderline(c, IT.ex2, BX.ex2_f5l3, lk, st);
    c.restore();
    drawCard(c, 'd1', 1390, 74, 450, 128, [
      ['600 16px PM', SIG, 'FLAW 01', 34, null],
      ['600 25px PS', PAPER, 'NTSB MIR-25-36 · Finding #5', 70, null],
      ['400 16px PM', MUTED, '0 full-scale cycle-life tests (PDF p. 73)', 102, null],
    ], eo(seg(t, HIT.lit1b - 0.15, HIT.lit1b + 0.15)) * fade);
  }

  // D2: AIR-25-04 p.46 "No removal record" + Fig. 13 empty bolt holes negative -> positive
  if (st.dive === D2) {
    const fade = 1 - ss(seg(t, HIT.rise2 + 0.05, HIT.rise2 + 0.4));
    const lk = d2Lit(t);
    if (lk > 0) {
      c.save(); c.globalAlpha = fade; clipLens();
      drawUnderline(c, IT.ex1, BX.ex1_l1, lk, st);
      drawUnderline(c, IT.ex1, BX.ex1_l2, lk, st);
      c.restore();
    }
    const lab = seg(t, HIT.drop2, HIT.drop2 + 0.25) * fade;
    drawCard(c, 'd2', 1310, 74, 530, 134, [
      ['600 16px PM', SIG, 'FLAW 02 · SILENT DEFECT', 34, null],
      ['600 25px PS', PAPER, 'NTSB AIR-25-04 · §1.11.2.1.1', 70, null],
      ['400 16px PM', MUTED, '×2.5 NEG → POS · No CMES removal record', 106, null],
    ], lab);
  }

  // D3: MIR-25-40 Exec Summary VDR gaps + Fig. 4 Dali night helm negative -> positive
  if (st.dive === D3) {
    const fade = 1 - ss(seg(t, HIT.rise3 + 0.05, HIT.rise3 + 0.4));
    const la = d3aLit(t), lb = d3bLit(t);
    c.save(); c.globalAlpha = fade; clipLens();
    if (la > 0) drawUnderline(c, IT.ex3, BX.ex3_ph, la, st);
    if (lb > 0) drawUnderline(c, IT.ex3, BX.ex3_pg, lb, st);
    c.restore();
    const lab = seg(t, HIT.drop3, HIT.drop3 + 0.25) * fade;
    drawCard(c, 'd3', 80, 74, 540, 134, [
      ['600 16px PM', SIG, 'FLAW 03 · BROKEN FEEDBACK', 34, null],
      ['600 25px PS', PAPER, 'NTSB MIR-25-40 · Fig. 4 & p. xviii', 70, null],
      ['400 16px PM', MUTED, '×2.5 NEG → POS · Phone unrec · VDR gaps', 106, null],
    ], lab);
  }

  // D4: SIGNATURE — Central Row-2 Link Magnified & Sheared Open!
  if (st.dive === D4 && st.A > 0.05) {
    const brk = seg(t, HIT.breakLink, HIT.breakLink + 0.48);
    const slashK = eo(seg(t, HIT.breakLink - 0.04, HIT.breakLink + 0.14));
    const pulseK = seg(t, HIT.breakLink, HIT.breakLink + 0.65);
    c.save(); c.globalAlpha = st.A;
    // Clip cleanly inside the loupe glass
    c.beginPath(); c.arc(st.ls[0], st.ls[1], Math.max(0, st.R - 4), 0, Math.PI * 2); c.clip();
    // Solid dark optical reticle plate inside glass so the precision link reads with crisp macro contrast
    c.fillStyle = 'rgba(14,15,17,0.97)';
    c.fillRect(st.ls[0] - st.R, st.ls[1] - st.R, st.R * 2, st.R * 2);
    // Faint radial calibration reticle
    c.strokeStyle = 'rgba(250,250,247,0.10)'; c.lineWidth = 1.2;
    c.beginPath(); c.arc(st.ls[0], st.ls[1], st.R * 0.78, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(st.ls[0] - st.R * 0.9, st.ls[1]); c.lineTo(st.ls[0] + st.R * 0.9, st.ls[1]); c.stroke();

    // Precision interlocking link bars
    const lw = st.R * 0.92, lh = st.R * 0.34;
    drawChainLink(c, st.ls[0], st.ls[1], lw, lh, brk, brk > 0.1 ? '#7d8490' : SIG);

    // Expanding shock ring on break
    if (pulseK > 0 && pulseK < 1) {
      c.strokeStyle = SIG; c.lineWidth = 3 * (1 - pulseK);
      c.globalAlpha = st.A * (1 - pulseK);
      c.beginPath(); c.arc(st.ls[0], st.ls[1], 30 + st.R * 0.85 * eo(pulseK), 0, Math.PI * 2); c.stroke();
      c.globalAlpha = st.A;
    }

    // Decisive #E84A1A diagonal shear slash
    if (slashK > 0) {
      const s0 = [st.ls[0] - st.R * 0.42, st.ls[1] + st.R * 0.46];
      const s1 = [st.ls[0] + st.R * 0.42, st.ls[1] - st.R * 0.46];
      c.strokeStyle = SIG; c.lineWidth = 7.5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(s0[0], s0[1]); c.lineTo(lerp(s0[0], s1[0], slashK), lerp(s0[1], s1[1], slashK)); c.stroke();
    }

    drawText(c, null, brk > 0.1 ? 'LINK SEVERED' : 'LINK 02 · ARMED', st.ls[0], st.ls[1] - st.R * 0.50, '700 22px PM', brk > 0.1 ? SIG : PAPER, { align: 'center', pass: true });
    drawText(c, null, brk > 0.1 ? 'CHAIN DECOUPLED · 0 CATASTROPHES' : 'SILENT DEFECT CONVERGENCE', st.ls[0], st.ls[1] + st.R * 0.58, '500 15px PM', MUTED, { align: 'center', pass: true });
    c.restore();

    // Subtle crisp dark ring border right outside loupe edge for legibility over reports
    c.save(); c.globalAlpha = st.A * 0.9;
    ring(c, st.ls, st.R + 2, 1, 2.5, 'rgba(250,250,247,0.35)');
    c.restore();
  }
}

// ---------------- closing title plate & persistent subtle provenance ----------------
function drawEndCard(c, t) {
  const k = eo(seg(t, HIT.endCard, HIT.endCard + 0.55));
  if (k <= 0) return;
  const w = 1060, h = 124, x = (W - w) / 2, y = 920;
  c.save(); c.globalAlpha = k;
  plate(c, x, y, w, h, 4, 'rgba(14,15,17,0.94)');
  c.fillStyle = SIG; c.fillRect(x, y, 4, h);
  drawText(c, 'end-title', 'Three Links · Four Closed Reports', x + 32, y + 52, '600 40px SS', PAPER);
  c.fillStyle = SIG; c.fillRect(x + 32, y + 68, w - 64, 2);
  drawText(c, 'end-src', 'NTSB AIR-25-04 · MIR-25-36 · MIR-25-40 · UK MAIB 22/2026', x + 32, y + 99, '500 15px PM', 'rgba(232,232,228,0.90)', { pass: true });
  drawText(c, 'end-line', 'BREAK ANY ONE LINK — STOP THE CHAIN', x + w - 32, y + 99, '600 14px PM', SIG, { align: 'right', pass: true });
  c.restore();
}

function drawFooterTag(c, t, st) {
  // Each report header strip already carries its official agency identifier on the table.
  return;
}

// ---------------- frame render ----------------
function setUniforms(st, t) {
  const cam = st.cam;
  gl.uniform2f(U.uCam, cam.c[0], cam.c[1]);
  gl.uniform1f(U.uZ, cam.z);
  gl.uniform1f(U.uRot, cam.th);
  gl.uniform1f(U.uT, t);
  gl.uniform1f(U.uLight, st.light);
  gl.uniform2f(U.uLensC, st.ls[0], st.ls[1]);
  gl.uniform1f(U.uLensR, st.R);
  gl.uniform1f(U.uLensOn, st.on);
  gl.uniform1f(U.uLensA, st.A);
  gl.uniform1f(U.uLift, st.lift);
  gl.uniform2f(U.uIntC, st.ic[0], st.ic[1]);
  gl.uniform1f(U.uS, st.S);
  gl.uniform1f(U.uK, st.k);
  gl.uniform1f(U.uDevH, st.devHoles);
  gl.uniform1f(U.uDevB, st.devBridge);
  gl.uniform1f(U.uSceneDim, st.sceneDim);

  const l1a = d1aLit(t), l1b = d1bLit(t), l2 = d2Lit(t), l3a = d3aLit(t), l3b = d3bLit(t);
  gl.uniform4f(U.uEx4Q, l1a, l1a, l1a, 0.42 * ss(seg(t, HIT.lit1a - 0.15, HIT.lit1a + 0.3)) * (1 - ss(seg(t, HIT.lit1b - 0.3, HIT.lit1b))));
  gl.uniform2f(U.uEx2F, l1b, 0.42 * ss(seg(t, HIT.lit1b - 0.15, HIT.lit1b + 0.3)) * (1 - ss(seg(t, HIT.rise1, HIT.rise1 + 0.45))));
  gl.uniform2f(U.uEx1N, l2,  0.42 * ss(seg(t, HIT.lit2 - 0.15,  HIT.lit2 + 0.3))  * (1 - ss(seg(t, HIT.rise2, HIT.rise2 + 0.45))));
  gl.uniform3f(U.uEx3L, l3a, l3b, 0.42 * ss(seg(t, HIT.lit3a - 0.15, HIT.lit3a + 0.3)) * (1 - ss(seg(t, HIT.rise3, HIT.rise3 + 0.45))));
}

function overlay(t, st) {
  TXT = [];
  ov.setTransform(1, 0, 0, 1, 0, 0);
  ov.clearRect(0, 0, W, H);
  if (NOGL) {
    ov.fillStyle = '#f2f4f7'; ov.fillRect(0, 0, W, H);
  }
  drawMatrix(ov, t, st);
  drawDives(ov, t, st);
  drawFooterTag(ov, t, st);
  drawEndCard(ov, t);
  drawSubtitles(ov, t);
}

// Exported sound cue events (read by events.mjs)
window.EV = [
  { t: HIT.lift0, type: 'loupe_lift' },
  ...[0, 1, 2, 3].map(i => ({ t: +(HIT.tags + i * 0.75).toFixed(4), type: 'tag_snap', i })),
  { t: HIT.rails, type: 'rails_etch' },
  { t: HIT.drop1, type: 'loupe_drop', n: 1 },
  { t: HIT.lit1a, type: 'paper_lit' },
  { t: HIT.lit1b, type: 'paper_lit' },
  { t: HIT.rise1, type: 'loupe_lift' },
  ...[HIT.r1c1, HIT.r1c2, HIT.r1c3, HIT.r1c4].map((t, i) => ({ t, type: 'check', row: 1, col: i + 1 })),
  { t: HIT.r1Lock, type: 'tally_lock', row: 1 },
  { t: HIT.drop2, type: 'loupe_drop', n: 2 },
  { t: HIT.dev2, type: 'develop' },
  { t: HIT.lit2, type: 'paper_lit' },
  { t: HIT.rise2, type: 'loupe_lift' },
  ...[HIT.r2c1, HIT.r2c2, HIT.r2c3, HIT.r2c4].map((t, i) => ({ t, type: 'check', row: 2, col: i + 1 })),
  { t: HIT.drop3, type: 'loupe_drop', n: 3 },
  { t: HIT.dev3, type: 'develop' },
  { t: HIT.lit3a, type: 'paper_lit' },
  { t: HIT.lit3b, type: 'paper_lit' },
  { t: HIT.rise3, type: 'loupe_lift' },
  ...[HIT.r3c1, HIT.r3c2, HIT.r3c3, HIT.r3c4].map((t, i) => ({ t, type: 'check', row: 3, col: i + 1 })),
  { t: HIT.fullLock, type: 'full_lock' },
  { t: HIT.drop4, type: 'loupe_drop', n: 4 },
  { t: HIT.breakLink, type: 'break_link' },
  { t: HIT.lift4, type: 'loupe_lift' },
  { t: HIT.endCard, type: 'end_card' },
];

window.DUR = DUR;
window.render = t => {
  const st = shot(t);
  if (!NOGL && gl) {
    gl.viewport(0, 0, W, H);
    setUniforms(st, t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
  }
  overlay(t, st);
};
window.TEXTS = t => { window.render(t); return TXT; };
window.SHOT = t => { const s = shot(t); return { z: s.cam.z, c: s.cam.c, ls: s.ls, R: s.R, on: s.on, dive: s.dive ? s.dive.id : null }; };

async function load() {
  for (const f of ['400 20px PM', '500 20px PM', '600 20px PM', '700 20px PM', '400 20px PS', '500 20px PS', '600 20px PS', '600 24px SS']) {
    await document.fonts.load(f);
  }
  // Load exact verified box coordinates
  try {
    const rb = await fetch('assets/tex/boxes.json');
    if (rb.ok) {
      const m = await rb.json();
      BX = {
        ex1_noRec: m.ex1_p060.noRecord,
        ex1_l1:    m.ex1_p060.noRecordLine1,
        ex1_l2:    m.ex1_p060.noRecordLine2,
        ex2_f5:    m.ex2_p073.f5,
        ex2_f5l1:  m.ex2_p073.f5Line1,
        ex2_f5l2:  m.ex2_p073.f5Line2,
        ex2_f5l3:  m.ex2_p073.f5Line3,
        ex3_ph:    m.ex3_p018.phoneNotRec,
        ex3_pg:    m.ex3_p018.paramGaps,
        ex4_q1:    m.ex4_loder.q1,
        ex4_q2:    m.ex4_loder.q2,
        ex4_q3:    m.ex4_loder.q3,
      };
    }
  } catch {}

  if (!NOGL) {
    initGL();
    const files = [
      ['tR1', 'uR1', IT.rep1, 'rep1_cover.jpg'],
      ['tR2', 'uR2', IT.rep2, 'rep2_cover.jpg'],
      ['tR3', 'uR3', IT.rep3, 'rep3_cover.jpg'],
      ['tR4', 'uR4', IT.rep4, 'rep4_cover.jpg'],
      ['tE1', 'uE1', IT.ex1,  'ex1_p060.jpg'],
      ['tHoles', 'uHoles', IT.holes, 'plate_holes.png'],
      ['tE2', 'uE2', IT.ex2,  'ex2_p073.jpg'],
      ['tE3', 'uE3', IT.ex3,  'ex3_p018.jpg'],
      ['tBridge', 'uBridge', IT.bridge, 'plate_bridge.png'],
      ['tE4', 'uE4', IT.ex4,  'ex4_loder.jpg'],
    ];
    const imgs = await Promise.all(files.map(f => loadImg('assets/tex/' + f[3])));
    files.forEach(([samp, uni, it], idx) => {
      uploadTex(idx, imgs[idx]);
      gl.uniform1i(U[samp], idx);
      gl.uniform4f(U[uni], ...itU(it));
    });
    gl.uniform4f(U.uB4Q1, ...BX.ex4_q1); gl.uniform4f(U.uB4Q2, ...BX.ex4_q2); gl.uniform4f(U.uB4Q3, ...BX.ex4_q3);
    gl.uniform4f(U.uB2L1, ...BX.ex2_f5l1); gl.uniform4f(U.uB2L2, ...BX.ex2_f5l2); gl.uniform4f(U.uB2L3, ...BX.ex2_f5l3);
    gl.uniform4f(U.uB1L1, ...BX.ex1_l1); gl.uniform4f(U.uB1L2, ...BX.ex1_l2);
    gl.uniform4f(U.uB3P,  ...BX.ex3_ph); gl.uniform4f(U.uB3G,  ...BX.ex3_pg);
  }

  // Load root cues.json first (so gh-actions-render, which excludes out/, ALWAYS gets burned-in subtitles!)
  for (const path of ['cues.json', 'out/cues.json']) {
    try {
      const r = await fetch(path);
      if (r.ok) { CUES = await r.json(); break; }
    } catch {}
  }
  window.SUBCHECK_CUES = CUES;
}

load().then(() => { window.render(0); window.READY = true; });
