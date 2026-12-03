// Two Hours to Erase: The Overwritten Black Box (NTSB AIR-25-04 & Docket DCA24MA063 Exhibit 12)
// Archive Light Table · 60.000 s · 1920x1080 · 24 fps · One continuous WebGL2 camera over one backlit light table.
// Picture: WebGL2 fragment shader (cool backlit glass, 10 backlit NTSB paper exhibits, 2 silver-gelatin negatives,
// 2.5D layered L3Harris FA2100 CVR lab space, physical 2.5x optical loupe with chromatic pincushion dispersion);
// Precision optical 2-hour overwrite ring, 25-hour mandate comparison, annotations, subtitles, and index on 2D canvas.
import { HIT, DUR, BEAT } from './timeline.js';

const W = 1920, H = 1080;
const CRIMSON = '#d92b21';       // single signal colour on light glass / paper
const CRIMSON_DK = '#f24438';    // single signal colour on dark charcoal caption plates
const INK = '#15171a';
const PAPER = 'rgba(248,248,244,0.96)';
const PAPER_DIM = 'rgba(226,228,232,0.74)';

// ---------------- deterministic math & splines ----------------
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const ss = (x) => x * x * (3 - 2 * x);
const eio = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eo = (x) => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, x) => a + (b - a) * x;
const lerp2 = (a, b, x) => [lerp(a[0], b[0], x), lerp(a[1], b[1], x)];
const rot = (v, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return [c * v[0] - s * v[1], s * v[0] + c * v[1]];
};

// Monotone cubic spline (Fritsch-Carlson) — zero overshoot, zero stepping
function track(keys) {
  const n = keys.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
  }
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0;
    while (t > keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0], u = (t - keys[i][0]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * keys[i][1] + (u3 - 2 * u2 + u) * h * m[i] +
           (-2 * u3 + 3 * u2) * keys[i + 1][1] + (u3 - u2) * h * m[i + 1];
  };
}
const track2 = (keys) => {
  const x = track(keys.map((k) => [k[0], k[1][0]]));
  const y = track(keys.map((k) => [k[0], k[1][1]]));
  return (t) => [x(t), y(t)];
};

// ---------------- the backlit light table (12 real public-domain NTSB exhibits) ----------------
// Laid in a tight clockwise investigative spiral so the camera always glides over real exhibits, never empty glass.
// c: world center, r: rotation (deg), k: world units per texture px, size: [w, h] texture px
const IT = {
  // Zone A (Left & Center-Left): Recovered FA2100 CVR & 2-Hour Overwrite
  plate_cvr:     { c: [-3400, -2350], r: -1.2, k: 1.45, size: [2862, 1098] },
  cvr_p01:       { c: [-5750,   350], r: -3.2, k: 1.05, size: [2040, 2640] },
  cvr_p04:       { c: [-3450,   500], r:  2.0, k: 1.05, size: [2040, 2640] },
  cvr_p05:       { c: [-1050,   380], r: -1.6, k: 1.05, size: [2040, 2640] },
  air_p038:      { c: [-1150,  2950], r:  2.4, k: 1.02, size: [2040, 2640] },
  plate_cockpit: { c: [-5150,  2950], r:  3.0, k: 1.48, size: [1430, 1320] },
  // Zone B (Top-Center & Top-Right): 22 Lost Cases & 25-Hour Mandate (A-18-30 & A-24-9)
  air_p127:      { c: [  980, -2050], r:  1.8, k: 1.04, size: [2040, 2640] },
  air_p128:      { c: [ 3320, -2100], r: -2.2, k: 1.06, size: [2040, 2640] },
  air_p140:      { c: [ 5850, -1950], r:  1.4, k: 1.06, size: [2040, 2640] },
  // Zone C (Bottom-Right -> Bottom-Center): Factory Paper Trail & Institutional Collapse
  air_p108:      { c: [ 5850,  1550], r: -2.2, k: 1.04, size: [2040, 2640] },
  air_p080:      { c: [ 3520,  1620], r:  2.0, k: 1.04, size: [2040, 2640] },
  air_p136:      { c: [ 1200,  1680], r: -1.5, k: 1.06, size: [2040, 2640] },
};

const toW = (it, p) => {
  const o = rot([(p[0] - it.size[0] / 2) * it.k, (p[1] - it.size[1] / 2) * it.k], (it.r * Math.PI) / 180);
  return [it.c[0] + o[0], it.c[1] + o[1]];
};
const boxCenter = (bx) => [(bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2];

let BOX = null;
let CUES = [];
const NOSUBS = /nosubs=1/.test(location.search);

// Loupe centers (computed once boxes.json loads, with safe initial values)
const LENS_RW = 940;
const MAG = 2.5;
const TABLE_C = [450, 250];
const CVR_HZ = 198, CVR_NF = 0.45; // 2.5D parallax horizon & focus plane for plate_cvr

let L1W = [-3400, -2350];
let L2W = [-3450, 340];
let L3W = [-1050, 1020];
let L4W = [3320, -2800];
let L5W = [5850, -2520];
let L6W = [1200, 2120];
let P108W = [5850, 1450];
let P080W = [3520, 1300];

let camC, camLZ, camR;
let D1, D2, D3, D4, D5, D6, DIVES = [];

function camAt(t) {
  return { c: camC(t), z: Math.exp(camLZ(t)), th: (camR(t) * Math.PI) / 180 };
}
function w2s(w, cam) {
  const d = rot([(w[0] - cam.c[0]) * cam.z, (w[1] - cam.c[1]) * cam.z], cam.th);
  return [W / 2 + d[0], H / 2 + d[1]];
}
function int2s(w, n, st, nf) {
  const dn = n - nf, sc = 1 + st.dz * st.enter * dn;
  const q = [
    ((w[0] - st.ic[0]) * sc + st.sh[0] * st.enter * dn) * st.S,
    ((w[1] - st.ic[1]) * sc + st.sh[1] * st.enter * dn) * st.S,
  ];
  const r = rot(q, st.cam.th);
  return [st.ls[0] + r[0], st.ls[1] + r[1]];
}
const nCvr = (p) => clamp((p[1] - CVR_HZ) / (1098 - CVR_HZ), 0, 1);

function buildTracks() {
  // Exact world targets from PyMuPDF boxes.json
  L1W = toW(IT.plate_cvr, [1431, 520]);                                              // FA2100 center
  L2W = toW(IT.cvr_p04, [1000, 1140]);                                               // §C 14 CFR Part 121 2-hr rule
  L3W = toW(IT.cvr_p05, [1000, 1980]);                                               // breaker + 18:31:29–20:35:26 metadata
  L4W = toW(IT.air_p128, [1000, 620]);                                               // Table 4 (22 overwritten cases)
  L5W = toW(IT.air_p140, [1000, 770]);                                               // §4.2 A-18-30 & A-24-9
  L6W = toW(IT.air_p136, [1000, 1780]);                                              // §3.2 Probable Cause
  P108W = toW(IT.air_p108, [1020, 1240]);                                            // §2.4.2 11 rev & 16 issues
  P080W = toW(IT.air_p080, [780, 960]);                                              // Fig. 19 FAA CMO AIR-582A

  const CAM = [
    // Beat 1: Seated loupe already on plate_cvr -> push into 2.5D lab space -> rise
    [0.0,               L1W,                                       0.34,   1.2],
    [HIT.dive1,         L1W,                                       0.35,   1.2],
    [HIT.enterCvr,      L1W,                                       1.48,   1.2],
    [HIT.rise1,         L1W,                                       1.48,   1.2],
    [HIT.lift1,         [L1W[0] - 120, L1W[1] + 900],              0.31,  -0.5],
    // Beat 2: Glide down onto cvr_p04 (§C 14 CFR Part 121) -> drop & push
    [HIT.drop2,         [L2W[0] - 60, L2W[1] - 80],                0.31,  -1.6],
    [HIT.dive2,         L2W,                                       0.33,  -2.0],
    [HIT.rule2h,        L2W,                                       1.46,  -2.0],
    [HIT.rise2,         L2W,                                       1.46,  -2.0],
    [HIT.lift2,         [lerp(L2W[0], L3W[0], 0.42), L2W[1] + 150],0.32,   0.2],
    // Beats 3-4: Glide right onto cvr_p05 (metadata & live overwrite ring)
    [HIT.drop3,         [L3W[0] - 70, L3W[1] - 60],                0.31,   1.3],
    [HIT.dive3,         L3W,                                       0.33,   1.6],
    [HIT.breakerLine,   L3W,                                       1.46,   1.6],
    [HIT.rise3,         L3W,                                       1.46,   1.6],
    [HIT.lift3,         [1050, -980],                              0.26,  -0.8],
    // Beat 5: Brisk northeast glide over air_p127 onto air_p128 (Table 4)
    [HIT.drop4,         [L4W[0] - 80, L4W[1] + 70],                0.31,   1.8],
    [HIT.dive4,         L4W,                                       0.33,   2.2],
    [HIT.tableScan,     L4W,                                       1.46,   2.2],
    [HIT.rise4,         L4W,                                       1.46,   2.2],
    [HIT.lift4,         [lerp(L4W[0], L5W[0], 0.55), L4W[1] + 80], 0.31,   0.4],
    // Beats 6-7: Glide right onto air_p140 (A-18-30 & A-24-9 + 2h vs 25h ring comparison)
    [HIT.drop5,         [L5W[0] - 60, L5W[1] - 50],                0.31,  -1.1],
    [HIT.dive5,         L5W,                                       0.33,  -1.4],
    [HIT.litA1830,      L5W,                                       1.46,  -1.4],
    [HIT.rise5,         L5W,                                       1.46,  -1.4],
    [HIT.lift5,         [5850, -320],                              0.27,   0.6],
    // Beat 8: Paper-trail sweep south & west across p108 -> p080 -> Dive 6 onto p136 (§3.2 Probable Cause)
    [HIT.litRev11,      P108W,                                     0.56,   2.2],
    [HIT.ringFaa,       P080W,                                     0.54,  -2.0],
    [HIT.drop6,         [L6W[0] + 70, L6W[1] - 60],                0.33,   1.1],
    [HIT.dive6,         L6W,                                       0.35,   1.5],
    [HIT.litBoeing,     L6W,                                       1.46,   1.5],
    [HIT.rise6,         L6W,                                       1.46,   1.5],
    // Beat 9: Overhead pull-back to full backlit light table & 6-row Archive Index
    [HIT.lift6,         [L6W[0] - 180, L6W[1] - 520],              0.30,   0.8],
    [HIT.endCard + 1.0, TABLE_C,                                   0.098,  0.0],
    [DUR,               [TABLE_C[0] + 100, TABLE_C[1] - 20],       0.0955, 0.0],
  ];

  camC  = track2(CAM.map((k) => [k[0], k[1]]));
  camLZ = track(CAM.map((k) => [k[0], Math.log(k[2])]));
  camR  = track(CAM.map((k) => [k[0], k[3]]));

  const phys = (t, lw) => ({ S: camAt(t).z * MAG, ic: lw });
  function makeDive(lw, tDrop, tLift, keysS, keysC, preSeated = false) {
    const s0 = phys(tDrop, lw), s1 = phys(tLift, lw);
    return {
      lw, tDrop, tLift, preSeated,
      S: track([[tDrop, s0.S], ...keysS, [tLift, s1.S]]),
      C: track2([[tDrop, lw], ...keysC, [tLift, lw]]),
    };
  }

  // Dive 1: Already seated on plate_cvr at t=0; opens into full 2.5D lab photograph space
  D1 = makeDive(
    L1W, 0.0, HIT.lift1,
    [[HIT.dive1, 0.86], [HIT.enterCvr, 0.455], [HIT.rise1, 0.475]],
    [[HIT.dive1, L1W], [HIT.enterCvr, toW(IT.plate_cvr, [1450, 520])], [HIT.rise1, toW(IT.plate_cvr, [1510, 505])]],
    true
  );

  // Dive 2: cvr_p04 (§C 14 CFR Part 121 2-hour rule — shift right so full document text sits cleanly left of right card!)
  const P04_L = toW(IT.cvr_p04, [1540, 1140]);
  D2 = makeDive(
    L2W, HIT.drop2, HIT.lift2,
    [[HIT.dive2, 0.80], [HIT.rule2h, 0.56], [HIT.ringInit, 0.55], [HIT.rise2, 0.55]],
    [[HIT.dive2, L2W], [HIT.rule2h, P04_L], [HIT.ringInit, P04_L], [HIT.rise2, P04_L]]
  );

  // Dive 3: cvr_p05 (breaker + overwrite metadata — pan right so 100% of cvr_p05 text reads cleanly left of the live 2h ring!)
  const P05_T = toW(IT.cvr_p05, [1580, 1985]);
  const P05_E = toW(IT.cvr_p05, [1590, 1945]);
  D3 = makeDive(
    L3W, HIT.drop3, HIT.lift3,
    [[HIT.dive3, 0.80], [HIT.breakerLine, 0.56], [HIT.eraseStart, 0.57], [HIT.rise3, 0.57]],
    [[HIT.dive3, L3W], [HIT.breakerLine, P05_T], [HIT.eraseStart, P05_E], [HIT.rise3, P05_E]]
  );

  // Dive 4: air_p128 (Table 4 — 22 overwritten cases, shifted right so full Table 4 sits left of reading card)
  const P128_TOP = toW(IT.air_p128, [1540, 560]);
  const P128_DCA = toW(IT.air_p128, [1560, 510]);
  D4 = makeDive(
    L4W, HIT.drop4, HIT.lift4,
    [[HIT.dive4, 0.80], [HIT.tableScan, 0.57], [HIT.ringDca, 0.59], [HIT.rise4, 0.59]],
    [[HIT.dive4, L4W], [HIT.tableScan, P128_TOP], [HIT.ringDca, P128_DCA], [HIT.rise4, P128_DCA]]
  );

  // Dive 5: air_p140 (§4.2 Reiterated A-18-30 & A-24-9, shifted right so verbatim recommendations clear right badges 100%)
  const P140_A = toW(IT.air_p140, [1520, 720]);
  const P140_B = toW(IT.air_p140, [1520, 840]);
  D5 = makeDive(
    L5W, HIT.drop5, HIT.lift5,
    [[HIT.dive5, 0.80], [HIT.litA1830, 0.59], [HIT.litA249, 0.59], [HIT.compare, 0.57], [HIT.rise5, 0.57]],
    [[HIT.dive5, L5W], [HIT.litA1830, P140_A], [HIT.litA249, P140_B], [HIT.rise5, P140_B]]
  );

  // Dive 6: air_p136 (§3.2 Probable Cause — shifted right so full §3.2 text reads cleanly left of verdict card)
  const P136_A = toW(IT.air_p136, [1540, 1740]);
  const P136_B = toW(IT.air_p136, [1540, 1860]);
  D6 = makeDive(
    L6W, HIT.drop6, HIT.lift6,
    [[HIT.dive6, 0.82], [HIT.litBoeing, 0.57], [HIT.litSystemic, 0.58], [HIT.rise6, 0.58]],
    [[HIT.dive6, L6W], [HIT.litBoeing, P136_A], [HIT.litSystemic, P136_B], [HIT.rise6, P136_B]]
  );

  DIVES = [D1, D2, D3, D4, D5, D6];
}

function shot(t) {
  const cam = camAt(t);
  let dv = null;
  for (const d of DIVES) {
    const startT = d.preSeated ? 0 : d.tDrop - 0.36;
    if (t >= startT && t <= d.tLift + 0.36) { dv = d; break; }
  }
  const st = {
    cam, t, on: 0, A: 0, lift: 1, ls: [0, 0], R: 0, S: 1, ic: [0, 0],
    k: 0.16, mode: 0, enter: 0, sh: [0, 0], dz: 0, dev: 0, dive: dv,
  };
  if (dv) {
    const inn = dv.preSeated ? 1.0 : seg(t, dv.tDrop - 0.36, dv.tDrop);
    const out = seg(t, dv.tLift, dv.tLift + 0.36);
    st.on = 1;
    st.A = eo(inn) * (1 - ss(out));
    st.lift = 1 + 0.34 * (1 - eo(inn)) + 0.34 * eo(out);
    st.ls = w2s(dv.lw, cam);
    st.R = LENS_RW * cam.z * st.lift;
    const tt = clamp(t, dv.tDrop, dv.tLift);
    st.S = dv.S(tt) * (t < dv.tDrop ? st.lift : 1);
    st.ic = dv.C(tt);
    if (t < dv.tDrop || t > dv.tLift) st.S = cam.z * MAG * st.lift;
  }

  // Per-dive optical pincushion relaxation & 2.5D photograph space
  if (dv === D1) {
    st.mode = 1;
    st.k = 0.16 * (1 - ss(seg(t, HIT.dive1 + 0.15, HIT.enterCvr - 0.05))) +
           0.16 * ss(seg(t, HIT.rise1 + 0.15, HIT.lift1));
    st.enter = ss(seg(t, HIT.dive1 + 0.25, HIT.enterCvr)) * (1 - ss(seg(t, HIT.rise1, HIT.lift1)));
    const p = ss(seg(t, HIT.dive1 + 0.3, HIT.rise1 + 0.2));
    st.sh = [-150 * p, -42 * p];
    st.dz = 0.36 * p;
    st.dev = t < HIT.develop ? 0.0 : t < HIT.develop + 0.88 ? 1.28 * eio(seg(t, HIT.develop, HIT.develop + 0.84)) : 1.32;
  } else if (dv === D2) {
    st.k = 0.16 * (1 - ss(seg(t, HIT.dive2 + 0.1, HIT.rule2h))) + 0.16 * ss(seg(t, HIT.rise2 + 0.1, HIT.lift2));
  } else if (dv === D3) {
    st.k = 0.16 * (1 - ss(seg(t, HIT.dive3 + 0.1, HIT.breakerLine))) + 0.16 * ss(seg(t, HIT.rise3 + 0.1, HIT.lift3));
  } else if (dv === D4) {
    st.k = 0.16 * (1 - ss(seg(t, HIT.dive4 + 0.1, HIT.tableScan))) + 0.16 * ss(seg(t, HIT.rise4 + 0.1, HIT.lift4));
  } else if (dv === D5) {
    st.k = 0.16 * (1 - ss(seg(t, HIT.dive5 + 0.1, HIT.litA1830))) + 0.16 * ss(seg(t, HIT.rise5 + 0.1, HIT.lift5));
  } else if (dv === D6) {
    st.k = 0.16 * (1 - ss(seg(t, HIT.dive6 + 0.1, HIT.litBoeing))) + 0.16 * ss(seg(t, HIT.rise6 + 0.1, HIT.lift6));
  }
  return st;
}

// ---------------- WebGL2 shader (14 texture units <= 16 WebGL2 guaranteed min) ----------------
const cv = document.getElementById('gl');
const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
const ov = document.getElementById('ov').getContext('2d');

const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

function buildFS(bx) {
  const b4 = (arr) => `vec4(${arr.map((v) => v.toFixed(1)).join(',')})`;
  return `#version 300 es
precision highp float;
uniform sampler2D tCvrP01, tCvrP04, tCvrP05, tAirP038, tAirP127, tAirP128, tAirP140, tAirP108, tAirP080, tAirP136;
uniform sampler2D tPlateCvr, tCvrBg, tCvrFg, tPlateCockpit;
uniform vec4 uCvrP01, uCvrP04, uCvrP05, uAirP038, uAirP127, uAirP128, uAirP140, uAirP108, uAirP080, uAirP136;
uniform vec4 uPlateCvr, uPlateCockpit;
uniform vec2 uCam; uniform float uZ, uRot, uT;
uniform vec2 uLensC; uniform float uLensR, uLensOn, uLensA, uLift;
uniform vec2 uIntC; uniform float uS, uK, uDev, uEnter, uDz, uMode;
uniform vec2 uSh;
// per-document highlight & dim controls
uniform vec2 uP04Lit; uniform float uP04Dim;
uniform vec3 uP05Lit; uniform float uP05Dim;
uniform vec2 uP128Lit; uniform float uP128Dim;
uniform vec2 uP140Lit; uniform float uP140Dim;
uniform vec2 uP108Lit; uniform float uP108Dim;
uniform vec2 uP136Lit; uniform float uP136Dim;
uniform float uSceneDim, uCvrZoneDim;
out vec4 o;

const float CVR_HZ = ${CVR_HZ.toFixed(1)}, CVR_NF = ${CVR_NF.toFixed(4)};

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
  float ex = smoothstep(b.x - 24., b.x + 8., px.x) * (1. - smoothstep(mix(b.x, b.z, p) - 8., mix(b.x, b.z, p) + 30., px.x));
  float ey = smoothstep(b.y - fe, b.y + fe*0.35, px.y) * (1. - smoothstep(b.w - fe*0.35, b.w + fe, px.y));
  return ex * ey * step(0.001, p);
}

vec3 lightTable(vec2 w){
  vec2 lo = vec2(-7500., -4000.), hi = vec2(8200., 4500.);
  vec2 d = min(w - lo, hi - w); float e = min(d.x, d.y);
  vec2 cd = (w - vec2(400., 250.)) / vec2(12000., 7600.);
  float L = (1. - 0.13*dot(cd, cd)) + (vn(w*0.014) - 0.5)*0.010 + (vn(w*0.0020) - 0.5)*0.012;
  vec3 lit = vec3(0.968, 0.976, 0.986) * L;
  vec3 frame = vec3(0.32, 0.33, 0.345) + 0.045*vn(vec2(w.x*0.002, w.y*0.38)) - 0.14*smoothstep(0., 260., e + 260.);
  vec3 desk = vec3(0.055, 0.058, 0.064) + 0.012*vn(w*0.003);
  return e > 0. ? lit : (e > -260. ? frame : desk);
}

vec3 paper(vec3 L, vec3 tex, float lit, float dim){
  vec3 base = L * tex * 1.015;
  vec3 ink = L * pow(clamp(tex, 0., 1.), vec3(1.42)) * 1.12;
  return mix(base * mix(1., 0.56, dim), ink, lit);
}

vec3 negColorPlate(vec3 L, vec3 rgb, float m, float dev, vec3 col){
  float luma = dot(rgb, vec3(0.299, 0.587, 0.114));
  float T = 0.035 + 0.90 * pow(clamp(1. - luma, 0., 1.), 1.25);
  vec3 neg = L * T * vec3(0.98, 0.93, 0.84);
  vec3 pos = clamp((rgb - 0.025) / 0.945, 0., 1.);
  pos = mix(pos, pos * pos * (3. - 2. * pos), 0.18);
  return mix(col, mix(neg, pos, dev), m);
}

float nCvrTex(vec2 w){
  vec2 sz = vec2(textureSize(tPlateCvr, 0));
  vec2 px = itemUV(uPlateCvr, tPlateCvr, w) * sz;
  return clamp((px.y - CVR_HZ) / (sz.y - CVR_HZ), 0., 1.);
}
vec2 parallaxCvr(vec2 pf){
  vec2 d = pf - uIntC, p = pf;
  for (int i = 0; i < 4; i++){
    float n = nCvrTex(p) - CVR_NF;
    p = uIntC + (d - uSh * uEnter * n) / (1. + uDz * uEnter * n);
  }
  return p;
}

float speck(vec2 p, float cell, float thr){
  vec2 g = floor(p/cell), f = p/cell - g;
  if (h21(g) < thr) return 0.;
  vec2 c = vec2(.2) + .6*vec2(h21(g+3.1), h21(g+7.7)); float r = .05 + .11*h21(g+1.3);
  return smoothstep(r, r*.35, length(f - c));
}

vec3 scene(vec2 w, bool interior, float dev, float fp){
  vec3 L = lightTable(w), col = L;
  vec2 u, px;

  // Back-layer contextual sheets first
  u = itemUV(uCvrP01, tCvrP01, w);
  if (inside(u)) col = paper(L, tg(tCvrP01, u, fp/uCvrP01.w).rgb, 0., 0.);

  u = itemUV(uAirP038, tAirP038, w);
  if (inside(u)) col = paper(L, tg(tAirP038, u, fp/uAirP038.w).rgb, 0., 0.);

  u = itemUV(uAirP127, tAirP127, w);
  if (inside(u)) col = paper(L, tg(tAirP127, u, fp/uAirP127.w).rgb, 0., 0.);

  // Contextual cockpit glass negative (always negative on table)
  u = itemUV(uPlateCockpit, tPlateCockpit, w);
  if (inside(u)){
    vec4 ck = tg(tPlateCockpit, u, fp/uPlateCockpit.w);
    col = negColorPlate(L, ck.rgb, ck.a, 0., col);
  }

  // cvr_p04: §C 14 CFR Part 121 2-hour rule
  u = itemUV(uCvrP04, tCvrP04, w);
  if (inside(u)){
    px = u * vec2(textureSize(tCvrP04, 0));
    float lit = max(band(px, ${b4(bx.cvr_p04.cfrLine)}, uP04Lit.x, 12.),
                    band(px, ${b4(bx.cvr_p04.twoHrRule)}, uP04Lit.y, 12.));
    col = paper(L, tg(tCvrP04, u, fp/uCvrP04.w).rgb, lit, uP04Dim);
  }

  // cvr_p05: Table 1 (02:03:57), breaker not pulled, 18:31:29-20:35:26 PST
  u = itemUV(uCvrP05, tCvrP05, w);
  if (inside(u)){
    px = u * vec2(textureSize(tCvrP05, 0));
    float lit = max(band(px, ${b4(bx.cvr_p05.breakerNotPulled)}, uP05Lit.x, 12.),
                max(band(px, ${b4(bx.cvr_p05.metaTimes)}, uP05Lit.y, 12.),
                    band(px, ${b4(bx.cvr_p05.nonePertinent)}, uP05Lit.z, 12.)));
    col = paper(L, tg(tCvrP05, u, fp/uCvrP05.w).rgb, lit, uP05Dim);
  }

  // air_p128: Table 4 (22 overwritten NTSB investigations)
  u = itemUV(uAirP128, tAirP128, w);
  if (inside(u)){
    px = u * vec2(textureSize(tAirP128, 0));
    float lit = max(band(px, ${b4(bx.air_p128.tableBox)}, uP128Lit.x, 10.) * 0.55,
                    band(px, ${b4(bx.air_p128.dcaRow)}, uP128Lit.y, 8.));
    col = paper(L, tg(tAirP128, u, fp/uAirP128.w).rgb, lit, uP128Dim);
  }

  // air_p140: §4.2 Reiterated A-18-30 & A-24-9
  u = itemUV(uAirP140, tAirP140, w);
  if (inside(u)){
    px = u * vec2(textureSize(tAirP140, 0));
    float lit = max(band(px, ${b4(bx.air_p140.recA1830)}, uP140Lit.x, 12.),
                    band(px, ${b4(bx.air_p140.recA249)}, uP140Lit.y, 12.));
    col = paper(L, tg(tAirP140, u, fp/uAirP140.w).rgb, lit, uP140Dim);
  }

  // air_p108: §2.4.2 11 BPI revisions & 16 compliance issues
  u = itemUV(uAirP108, tAirP108, w);
  if (inside(u)){
    px = u * vec2(textureSize(tAirP108, 0));
    float lit = max(band(px, ${b4(bx.air_p108.revisions11)}, uP108Lit.x, 12.),
                    band(px, ${b4(bx.air_p108.issues16)}, uP108Lit.y, 12.));
    col = paper(L, tg(tAirP108, u, fp/uAirP108.w).rgb, lit, uP108Dim);
  }

  // air_p080: Fig. 19 FAA CMO Renton oversight
  u = itemUV(uAirP080, tAirP080, w);
  if (inside(u)) col = paper(L, tg(tAirP080, u, fp/uAirP080.w).rgb, 0., 0.);

  // air_p136: §3.2 Probable Cause (Boeing & FAA systemic failure)
  u = itemUV(uAirP136, tAirP136, w);
  if (inside(u)){
    px = u * vec2(textureSize(tAirP136, 0));
    float lit = max(band(px, ${b4(bx.air_p136.boeingFail)}, uP136Lit.x, 12.),
                    band(px, ${b4(bx.air_p136.faaSystemic)}, uP136Lit.y, 12.));
    col = paper(L, tg(tAirP136, u, fp/uAirP136.w).rgb, lit, uP136Dim);
  }

  // HERO plate_cvr: Flight 1282 L3Harris FA2100 CVR (2.5D layered laboratory space inside Dive 1!)
  u = itemUV(uPlateCvr, tPlateCvr, w);
  if (inside(u)){
    float m = tg(tPlateCvr, u, fp/uPlateCvr.w).a;
    vec3 rgb;
    if (interior && uMode > 0.5 && uMode < 1.5 && uEnter > 0.001){
      vec2 wb = parallaxCvr(w);
      vec2 ub = clamp(itemUV(uPlateCvr, tPlateCvr, wb), 0.002, 0.998);
      rgb = tg(tCvrBg, ub, fp/uPlateCvr.w).rgb;
      // Foreground orange FA2100 CVR unit sits slightly forward of the lab bench focus plane
      vec2 df = w - uIntC;
      float nf = 0.24;
      vec2 wf = uIntC + (df - uSh * uEnter * nf) / (1. + uDz * uEnter * nf);
      vec2 uf = itemUV(uPlateCvr, tPlateCvr, wf);
      if (inside(uf)){
        vec4 fg = tg(tCvrFg, uf, fp/uPlateCvr.w);
        rgb = mix(rgb, fg.rgb, fg.a);
      }
    } else {
      rgb = tg(tPlateCvr, u, fp/uPlateCvr.w).rgb;
    }
    col = negColorPlate(L, rgb, m, interior ? dev : 0., col);
  }

  // Subtle ending spotlight: dim silent CVR left zone softly at dimCvr so the factory paper trail glows
  if (!interior && uCvrZoneDim > 0.001){
    float leftMask = 1. - smoothstep(-200., 650., w.x);
    col *= 1. - 0.34 * uCvrZoneDim * leftMask;
  }

  // Fine archival glass dust anchored to world coordinates
  float dd = speck(w, 72., 0.955)*0.48 + speck(w + 29., 21., 0.976)*0.32;
  col *= 1. - dd * (interior ? (1. - uEnter) : 0.75) * 0.55;
  return col;
}

void main(){
  vec2 s = vec2(gl_FragCoord.x, 1080. - gl_FragCoord.y);
  vec2 w = uCam + rot(s - vec2(960., 540.), -uRot) / uZ;
  vec2 dl = s - uLensC; float r = length(dl), rho = r / max(uLensR, 1.);
  vec3 table = scene(w, false, 0., 1. / uZ);
  vec3 col = table;

  if (uLensOn > 0.5){
    vec2 sd = s - (uLensC + vec2(26., 34.)*(uLift - 1.)*uLensR/120.);
    float sr = length(sd)/uLensR;
    vec3 under = table * (1. - 0.22*(uLift - 1.)/0.34*uLensA*smoothstep(1.55, 1.05, sr));
    vec3 lc;
    if (rho < 1.0){
      float dev = uDev >= 1.25 ? 1. : 1. - smoothstep(uDev - 0.14, uDev, rho);
      vec3 c3;
      for (int i = 0; i < 3; i++){
        float k = uK * (1. + float(i - 1) * 0.10);
        vec2 q = dl / (1. + k * rho * rho) * (1. - float(i - 1) * 0.004 * uK / 0.16);
        vec2 wi = uIntC + rot(q, -uRot) / uS;
        c3[i] = scene(wi, true, dev, 1. / uS)[i];
      }
      lc = c3;
      // Warm optical develop wave front inside lens
      float front = (uDev > 0.01 && uDev < 1.18) ? exp(-pow((rho - uDev)/0.024, 2.)) : 0.;
      lc += vec3(1.0, 0.58, 0.32) * 0.24 * front * smoothstep(0.04, 0.30, uDev);
      lc *= 1. - 0.28 * smoothstep(0.78, 1.0, rho) * (1. - uEnter);
      vec2 hp = dl/uLensR - vec2(-0.38, -0.46); lc += vec3(0.055) * exp(-dot(hp, hp)*7.) * (1. - uEnter);
      vec2 hp2 = dl/uLensR - vec2(0.42, 0.50); lc += vec3(0.024) * exp(-dot(hp2, hp2)*14.) * (1. - uEnter);
      lc *= 1. - uSceneDim;
    } else if (rho < 1.065){
      float u = (rho - 1.0)/0.065; vec2 nd = dl / max(r, 1.);
      float lit = max(0., dot(nd, normalize(vec2(-0.55, -0.83))));
      float bev = exp(-pow((u - 0.18)/0.09, 2.))*0.9 + exp(-pow((u - 0.85)/0.07, 2.))*0.5;
      lc = vec3(0.040, 0.042, 0.046) + vec3(0.62, 0.64, 0.66)*pow(lit, 5.)*bev + 0.05*bev + vn(vec2(atan(dl.y, dl.x)*180., u*4.))*0.02;
    } else if (rho < 1.30){
      float u = (rho - 1.065)/0.235;
      vec2 s2 = uLensC + dl*(0.955 + 0.045*u);
      vec2 w2 = uCam + rot(s2 - vec2(960., 540.), -uRot) / uZ;
      lc = scene(w2, false, 0., 1. / uZ)*0.93 + 0.035;
      lc *= 1. - 0.45*exp(-pow(u/0.05, 2.));
      lc += vec3(0.20, 0.21, 0.22)*exp(-pow((u - 0.93)/0.035, 2.));
      lc *= 1. - 0.25*exp(-pow((u - 1.0)/0.015, 2.));
    } else {
      lc = under * (1. - (0.07*exp(-pow((rho - 1.31)/0.05, 2.)) + 0.03*exp(-pow((rho - 1.3)/0.25, 2.)))*(2. - uLift));
    }
    col = mix(under, lc, uLensA);
  }

  vec2 sv = (s - vec2(960., 540.)) / vec2(1140., 780.);
  col *= 1. - 0.09*dot(sv, sv);
  float g = h21(s + fract(uT*24.*0.6180339)*vec2(311.7, 217.3)) - 0.5;
  col += g * (0.015 + 0.012*uEnter);
  o = vec4(clamp(col, 0., 1.), 1.);
}`;
}

let prog, U_MAP = {};
const U = (n) => (U_MAP[n] !== undefined ? U_MAP[n] : (U_MAP[n] = gl.getUniformLocation(prog, n)));
const itU = (it) => [it.c[0], it.c[1], (it.r * Math.PI) / 180, it.k];

function shd(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
function tex(unit, src) {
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
  return t;
}
const img = (src) => new Promise((res, rej) => {
  const i = new Image();
  i.onload = () => res(i);
  i.onerror = () => rej(new Error('missing ' + src));
  i.src = src;
});

// ---------------- 2D canvas drawing primitives & readcheck registry ----------------
let TXT = [];
function text(c, id, s, x, y, font, color, opt = {}) {
  c.font = font;
  c.fillStyle = color;
  c.textBaseline = opt.base || 'alphabetic';
  c.textAlign = opt.align || 'left';
  c.fillText(s, x, y);
  if (id && c.globalAlpha * (opt.alpha ?? 1) > 0.6) {
    const m = c.measureText(s), wdt = m.width;
    const x0 = opt.align === 'right' ? x - wdt : opt.align === 'center' ? x - wdt / 2 : x;
    const tf = c.getTransform();
    const p0 = tf.transformPoint({ x: x0, y: y - m.actualBoundingBoxAscent });
    const p1 = tf.transformPoint({ x: x0 + wdt, y: y + m.actualBoundingBoxDescent });
    TXT.push({
      id, text: opt.full || s, pass: !!opt.pass,
      x0: Math.min(p0.x, p1.x), y0: Math.min(p0.y, p1.y),
      x1: Math.max(p0.x, p1.x), y1: Math.max(p0.y, p1.y),
    });
  }
  c.textAlign = 'left';
}
function wipe(c, x, y, w, h, k, right = false) {
  c.beginPath();
  if (right) c.rect(x + w * (1 - k), y, w * k, h);
  else c.rect(x, y, w * k, h);
  c.clip();
}
function ring(c, p, r, k, lw = 2.4, col = CRIMSON) {
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.beginPath();
  c.arc(p[0], p[1], r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k);
  c.stroke();
}
function dot(c, p, r = 3.5, col = CRIMSON) {
  c.fillStyle = col;
  c.beginPath();
  c.arc(p[0], p[1], r, 0, Math.PI * 2);
  c.fill();
}
function plate(c, x, y, w, h, a = 1.0) {
  c.fillStyle = `rgba(14,15,17,${Math.min(0.96, 0.94 * a)})`;
  c.beginPath();
  c.roundRect(x, y, w, h, 4);
  c.fill();
  c.strokeStyle = `rgba(255,255,255,${0.12 * a})`;
  c.lineWidth = 1;
  c.stroke();
}
function underlineBox(c, it, bx, k, st, insideLens, lw = 3.0) {
  if (k <= 0.001) return;
  const pt = (p) => (insideLens ? int2s(toW(it, p), 0, st, 0) : w2s(toW(it, p), st.cam));
  const a = pt([bx[0], bx[3] + 4]);
  const b = pt([lerp(bx[0], bx[2], k), bx[3] + 4]);
  c.strokeStyle = CRIMSON;
  c.lineWidth = lw;
  c.beginPath();
  c.moveTo(a[0], a[1]);
  c.lineTo(b[0], b[1]);
  c.stroke();
}

// Deterministic pseudo-waveform for Flight 1282 decompression audio along a ring arc
function waveAmp(u) {
  // u in [0, 1] spanning 17:07 -> 17:26:46; sharp decompression bang spike around u = 0.28 (17:12:33)
  const bang = Math.exp(-Math.pow((u - 0.28) / 0.06, 2)) * 1.0 +
               Math.exp(-Math.pow((u - 0.42) / 0.18, 2)) * 0.65;
  const hf = Math.sin(u * 190) * 0.45 + Math.sin(u * 347 + 1.3) * 0.35 + Math.cos(u * 521 + 0.7) * 0.2;
  return (0.18 + 0.82 * bang) * (0.45 + 0.55 * Math.abs(hf));
}

// ---------------- Optical 2-Hour Overwrite Ring & 25-Hour Mandate Ring renderers ----------------
function drawLoopRing2h(c, cx, cy, R, opts) {
  // opts: { drawK, powerOn, clockMin (0..208.4 from 17:07), eraseK (0..1), erasedDone, compact }
  // Ring represents 120 minutes (2 hours) clockwise from 12 o'clock (-PI/2):
  //   17:07:00 = 0.0 min (0 deg)
  //   17:12:33 = 5.55 min (16.65 deg) -> BLOWOUT
  //   17:26:46 = 19.77 min (59.3 deg) -> LANDED PDX
  //   18:31:29 = 84.48 min (253.4 deg) -> RECOVERED AUDIO START (after 20:35:26 wrap!)
  //   19:07:00 = 120.0 min (360 deg -> wraps back to 0 deg!)
  //   19:12:33 = 125.55 min (erases 17:12:33!)
  //   19:26:46 = 139.77 min (erases 17:26:46!)
  //   20:35:26 = 208.43 min (breaker pulled -> leaves 18:31:29..20:35:26 = 123.95 min!)
  const a0 = -Math.PI / 2;
  const angOf = (m) => a0 + ((m % 120) / 120) * Math.PI * 2;
  const k = opts.drawK ?? 1;

  // Base calibrated circular track
  c.save();
  c.strokeStyle = 'rgba(248,248,244,0.20)';
  c.lineWidth = opts.compact ? 14 : 18;
  c.beginPath();
  c.arc(cx, cy, R, a0, a0 + Math.PI * 2 * k);
  c.stroke();

  // Outer & inner precision reticle hairlines + 12 ten-minute ticks
  c.strokeStyle = 'rgba(248,248,244,0.34)';
  c.lineWidth = 1.2;
  c.beginPath(); c.arc(cx, cy, R + (opts.compact ? 16 : 22), a0, a0 + Math.PI * 2 * k); c.stroke();
  c.beginPath(); c.arc(cx, cy, R - (opts.compact ? 16 : 22), a0, a0 + Math.PI * 2 * k); c.stroke();

  for (let i = 0; i < 12; i++) {
    if (i / 12 > k) break;
    const th = a0 + (i / 12) * Math.PI * 2;
    const major = i % 3 === 0;
    const r0 = R + (opts.compact ? 16 : 22);
    const r1 = r0 + (major ? 12 : 6);
    c.strokeStyle = major ? 'rgba(248,248,244,0.75)' : 'rgba(248,248,244,0.32)';
    c.lineWidth = major ? 2 : 1.2;
    c.beginPath();
    c.moveTo(cx + Math.cos(th) * r0, cy + Math.sin(th) * r0);
    c.lineTo(cx + Math.cos(th) * r1, cy + Math.sin(th) * r1);
    c.stroke();
    if (major && !opts.compact) {
      const lbl = ['0m', '30m', '60m', '90m'][i / 3];
      const rl = r1 + 18;
      text(c, null, lbl, cx + Math.cos(th) * rl, cy + Math.sin(th) * rl + 5, '500 16px PM', 'rgba(226,228,232,0.72)', { align: 'center' });
    }
  }

  const cm = opts.clockMin ?? 0;
  // Post-landing ground-power overwrite arc (19.77 min -> cm)
  if (cm > 19.77) {
    const gStart = angOf(19.77);
    const gSpan = Math.min((cm - 19.77) / 120, 1.0) * Math.PI * 2;
    c.strokeStyle = 'rgba(180,188,198,0.42)';
    c.lineWidth = opts.compact ? 14 : 18;
    c.beginPath();
    c.arc(cx, cy, R, gStart, gStart + gSpan);
    c.stroke();
  }

  // Flight 1282 Emergency Sector (0 -> 19.77 min = 17:07 -> 17:26:46; blowout at 5.55 min)
  const eStart = angOf(0), eEnd = angOf(19.77);
  const eraseProg = opts.erasedDone ? 1.0 : clamp((cm - 120.0) / 20.5, 0, 1);

  // Erased portion turns into hollow dashed crimson void!
  if (eraseProg > 0.005) {
    const curE = lerp(eStart, eEnd, eraseProg);
    c.save();
    c.strokeStyle = CRIMSON_DK;
    c.lineWidth = opts.compact ? 14 : 18;
    c.globalAlpha = 0.28;
    c.beginPath(); c.arc(cx, cy, R, eStart, curE); c.stroke();
    c.globalAlpha = 0.92;
    c.setLineDash([6, 5]);
    c.lineWidth = 2.6;
    c.beginPath(); c.arc(cx, cy, R, eStart, curE); c.stroke();
    c.restore();
  }

  // Remaining un-erased emergency waveform along the ring!
  if (eraseProg < 0.995 && cm > 0.5) {
    const wFrom = lerp(0, 1, eraseProg);
    const wTo = clamp(cm / 19.77, 0, 1);
    if (wTo > wFrom) {
      const steps = 64;
      c.save();
      c.strokeStyle = 'rgba(255,244,224,0.96)';
      c.lineWidth = opts.compact ? 2.2 : 2.8;
      c.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = lerp(wFrom, wTo, i / steps);
        const th = lerp(eStart, eEnd, u);
        const amp = waveAmp(u) * (opts.compact ? 18 : 26) * (i % 2 === 0 ? 1 : -1);
        const rr = R + amp;
        const x = cx + Math.cos(th) * rr, y = cy + Math.sin(th) * rr;
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.stroke();
      c.restore();
    }
  }

  // Sweeping crimson WRITE / ERASE HEAD
  if (cm > 0.1 && !opts.hideHead) {
    const headA = angOf(cm);
    const erasing = cm >= 120.0 && cm <= 142.0;
    const rIn = R - (opts.compact ? 26 : 34), rOut = R + (opts.compact ? 28 : 38);
    c.strokeStyle = erasing ? CRIMSON_DK : '#ffffff';
    c.lineWidth = erasing ? 4.0 : 2.6;
    c.beginPath();
    c.moveTo(cx + Math.cos(headA) * rIn, cy + Math.sin(headA) * rIn);
    c.lineTo(cx + Math.cos(headA) * rOut, cy + Math.sin(headA) * rOut);
    c.stroke();
    dot(c, [cx + Math.cos(headA) * rOut, cy + Math.sin(headA) * rOut], erasing ? 6 : 4, erasing ? CRIMSON_DK : '#ffffff');
  }

  // Blowout & Landing markers on the outer bezel (only when showEvents is true)
  if (!opts.compact && opts.showEvents && cm > 6) {
    const bA = angOf(5.55), lA = angOf(19.77);
    const ptB = [cx + Math.cos(bA) * (R + 36), cy + Math.sin(bA) * (R + 36)];
    const ptL = [cx + Math.cos(lA) * (R + 34), cy + Math.sin(lA) * (R + 34)];
    dot(c, [cx + Math.cos(bA) * R, cy + Math.sin(bA) * R], 5, eraseProg > 0.28 ? CRIMSON_DK : PAPER);
    text(c, null, eraseProg > 0.28 ? '17:12:33 ERASED' : '17:12:33 BLOWOUT', ptB[0] + 10, ptB[1] - 4, '700 16px PM', eraseProg > 0.28 ? CRIMSON_DK : PAPER);
    dot(c, [cx + Math.cos(lA) * R, cy + Math.sin(lA) * R], 4, PAPER);
    text(c, null, '17:26:46 LANDED', ptL[0] + 10, ptL[1] + 5, '500 15px PM', PAPER_DIM);
  }
  c.restore();
}

function drawMandateRing25h(c, cx, cy, R, drawK, revealK) {
  // Calibrated 25-HOUR (1,500 MIN) retention ring: 25 hourly ticks around 360 deg!
  // Strict Archive Light Table single-signal palette: crisp paper-white & silver-white for preserved margin!
  // Flight 1282 full window (17:07 -> 20:35:26 = 208.4 min = 3.474 hrs) occupies ONLY 13.9% (50.0 deg)!
  const a0 = -Math.PI / 2;
  c.save();

  // Intact open 25-hour capacity ring
  c.strokeStyle = 'rgba(248,248,244,0.18)';
  c.lineWidth = 14;
  c.beginPath(); c.arc(cx, cy, R, a0, a0 + Math.PI * 2 * drawK); c.stroke();

  // Preserved intact 21.5+ hour margin arc (crisp paper-white glow)
  if (revealK > 0.01) {
    const occSpan = (208.43 / 1500) * Math.PI * 2;
    const remSpan = (1 - 208.43 / 1500) * Math.PI * 2 * revealK;
    c.strokeStyle = 'rgba(248,248,244,0.34)';
    c.lineWidth = 14;
    c.beginPath(); c.arc(cx, cy, R, a0 + occSpan, a0 + occSpan + remSpan); c.stroke();
  }

  // Outer & inner precision reticle circles + 25 hourly ticks
  c.strokeStyle = 'rgba(248,248,244,0.34)';
  c.lineWidth = 1.2;
  c.beginPath(); c.arc(cx, cy, R + 16, a0, a0 + Math.PI * 2 * drawK); c.stroke();
  c.beginPath(); c.arc(cx, cy, R - 16, a0, a0 + Math.PI * 2 * drawK); c.stroke();

  for (let i = 0; i < 25; i++) {
    if (i / 25 > drawK) break;
    const th = a0 + (i / 25) * Math.PI * 2;
    const major = i % 5 === 0;
    const r0 = R + 16, r1 = r0 + (major ? 12 : 6);
    c.strokeStyle = major ? 'rgba(248,248,244,0.82)' : 'rgba(248,248,244,0.30)';
    c.lineWidth = major ? 2 : 1.1;
    c.beginPath();
    c.moveTo(cx + Math.cos(th) * r0, cy + Math.sin(th) * r0);
    c.lineTo(cx + Math.cos(th) * r1, cy + Math.sin(th) * r1);
    c.stroke();
    if (major) {
      const rl = r1 + 17;
      text(c, null, `${i}h`, cx + Math.cos(th) * rl, cy + Math.sin(th) * rl + 5, '500 15px PM', 'rgba(226,228,232,0.78)', { align: 'center' });
    }
  }

  // Flight 1282 ground power arc (19.8..208.4 min out of 1500 min)
  const gA0 = a0 + (19.77 / 1500) * Math.PI * 2;
  const gA1 = a0 + (208.43 / 1500) * Math.PI * 2 * drawK;
  if (gA1 > gA0) {
    c.strokeStyle = 'rgba(200,206,214,0.62)';
    c.lineWidth = 14;
    c.beginPath(); c.arc(cx, cy, R, gA0, gA1); c.stroke();
  }

  // Flight 1282 Emergency Sector (0..19.77 min out of 1500 min = intact crisp pure white wedge!)
  const eA0 = a0, eA1 = a0 + (19.77 / 1500) * Math.PI * 2;
  c.strokeStyle = '#ffffff';
  c.lineWidth = 18;
  c.beginPath(); c.arc(cx, cy, R, eA0, eA1); c.stroke();
  // Live preserved decompression spike tick
  const spA = a0 + (5.55 / 1500) * Math.PI * 2;
  c.strokeStyle = CRIMSON_DK;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(cx + Math.cos(spA) * (R - 20), cy + Math.sin(spA) * (R - 20));
  c.lineTo(cx + Math.cos(spA) * (R + 24), cy + Math.sin(spA) * (R + 24));
  c.stroke();

  c.restore();
}

// ---------------- table tags, subtitles, source tag, overlay ----------------
const TAGS = [
  { it: IT.plate_cvr,  t0: 5.2,  no: '01', name: 'FA2100 CVR',      id2: 'EX. 12 · FIG. 1' },
  { it: IT.cvr_p04,    t0: 6.4,  no: '02', name: '2-Hour Rule',     id2: '14 CFR PART 121' },
  { it: IT.cvr_p05,    t0: 12.6, no: '03', name: 'Overwrite Log',   id2: '18:31:29–20:35:26' },
  { it: IT.air_p128,   t0: 26.6, no: '04', name: '22 Lost Cases',   id2: 'AIR-25-04 · TABLE 4' },
  { it: IT.air_p140,   t0: 32.6, no: '05', name: '25-Hr Mandate',   id2: 'A-18-30 & A-24-9' },
  { it: IT.air_p136,   t0: 48.2, no: '06', name: 'Probable Cause',  id2: 'AIR-25-04 · §3.2' },
];

function tableTags(c, t, st) {
  const cam = st.cam;
  for (const g of TAGS) {
    const a = eo(seg(t, g.t0, g.t0 + 0.45)) * (1 - seg(t, HIT.index + 0.15, HIT.index + 0.6));
    if (a <= 0) continue;
    const corner = toW(g.it, [0, 0]);
    const off = rot([0, -110], (g.it.r * Math.PI) / 180);
    const p = w2s([corner[0] + off[0], corner[1] + off[1]], cam);
    c.save();
    c.translate(p[0], p[1]);
    c.rotate(cam.th + (g.it.r * Math.PI) / 180);
    const sc = clamp(cam.z / 0.30, 0.44, 1.5);
    c.scale(sc, sc);
    c.globalAlpha = a;
    text(c, null, g.no, 0, 0, '700 22px PM', CRIMSON);
    text(c, null, g.name, 42, 0, '600 22px PS', INK);
    const nw = c.measureText(g.name).width;
    text(c, null, g.id2, 58 + nw, 0, '400 17px PM', 'rgba(21,23,26,0.72)');
    c.restore();
  }
}

function sourceTag(c, t) {
  // Subtle persistent forensic classification tag top-left, crisp & compact, hidden during compare & endCard
  const hideComp = seg(t, HIT.compare - 0.2, HIT.compare + 0.2) * (1 - seg(t, HIT.lift5 - 0.2, HIT.lift5 + 0.2));
  const hideEnd = seg(t, HIT.endCard - 0.3, HIT.endCard + 0.1);
  const a = (1 - Math.max(hideComp, hideEnd)) * 0.94;
  if (a <= 0.02) return;
  c.save();
  c.globalAlpha = a;
  c.fillStyle = 'rgba(247,249,251,0.92)';
  c.fillRect(36, 20, 444, 28);
  c.fillStyle = CRIMSON;
  c.fillRect(36, 20, 3, 28);
  text(c, null, 'FORENSIC RECONSTRUCTION · NTSB AIR-25-04 · EX. 12', 48, 39, '500 13.5px PM', INK);
  c.restore();
}

function subtitles(c, t) {
  if (NOSUBS) return;
  for (const q of CUES) {
    if (t < q.t0 || t >= q.t1) continue;
    const a = Math.min(seg(t, q.t0, q.t0 + 0.10), 1 - seg(t, q.t1 - 0.10, q.t1));
    c.save();
    c.globalAlpha = a;
    c.font = '500 30px PS';
    const we = c.measureText(q.en).width;
    const wm = we + 56, x0 = (W - wm) / 2, y0 = 960;
    plate(c, x0, y0, wm, 76, 1.0);
    c.fillStyle = CRIMSON;
    c.fillRect(x0, y0, 3, 76);
    text(c, null, q.en, W / 2, y0 + 49, '500 30px PS', 'rgba(250,250,247,0.98)', { align: 'center' });
    c.restore();
  }
}

function formatPst(minsFrom1707) {
  const totalSec = Math.round(17 * 3600 + 7 * 60 + minsFrom1707 * 60);
  const hh = Math.floor(totalSec / 3600) % 24;
  const mm = Math.floor((totalSec % 3600) / 60);
  const ss2 = totalSec % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss2).padStart(2, '0')} PST`;
}

// ---------------- Master Overlay Renderer ----------------
function overlay(t, st) {
  const c = ov;
  TXT = [];
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, H);
  const cam = st.cam;
  const lensClip = () => {
    if (st.on && st.A > 0.5) {
      c.beginPath();
      c.rect(0, 0, W, H);
      c.arc(st.ls[0], st.ls[1], st.R * 1.31, 0, Math.PI * 2, true);
      c.clip('evenodd');
    }
  };

  // ---- 1. Table Layer (clipped out under loupe) ----
  c.save();
  lensClip();
  tableTags(c, t, st);

  // Beat 8 table-level highlights as camera sweeps across p108 (11 rev / 16 issues) and p080 (FAA CMO AIR-582A)
  if (t > HIT.litRev11 - 0.3 && t < HIT.drop6 + 0.4) {
    const k11 = eio(seg(t, HIT.litRev11, HIT.litRev11 + 0.55));
    const fade8 = 1 - seg(t, HIT.drop6 - 0.1, HIT.drop6 + 0.25);
    c.save();
    c.globalAlpha = fade8;
    underlineBox(c, IT.air_p108, BOX.air_p108.revisions11, k11, st, false, 3.0);
    underlineBox(c, IT.air_p108, BOX.air_p108.issues16, eio(seg(t, HIT.litRev11 + 0.25, HIT.litRev11 + 0.8)), st, false, 3.0);
    c.restore();
  }

  // FAA CMO AIR-582A Renton box ring on p080 during Beat 8 sweep
  if (t > HIT.ringFaa - 0.15 && t < HIT.dive6 + 0.3) {
    const fk = eo(seg(t, HIT.ringFaa, HIT.ringFaa + 0.45));
    const fo = 1 - seg(t, HIT.drop6 + 0.1, HIT.dive6 + 0.2);
    const rb = BOX.air_p080.rentonBox;
    const p0 = w2s(toW(IT.air_p080, [rb[0], rb[1]]), cam);
    const p1 = w2s(toW(IT.air_p080, [rb[2], rb[3]]), cam);
    c.save(); c.globalAlpha = fo;
    c.strokeStyle = CRIMSON; c.lineWidth = 3.2;
    c.strokeRect(p0[0], p0[1], (p1[0] - p0[0]) * fk, (p1[1] - p0[1]) * fk);
    c.restore();
  }

  // Single unified FACTORY PAPER TRAIL card held cleanly across the p108 -> p080 sweep (46.25 -> 49.65 s = 3.4 s!)
  if (t > HIT.lift5 + 0.5 && t < HIT.dive6) {
    const ptA = eo(seg(t, HIT.lift5 + 0.55, HIT.lift5 + 0.85)) * (1 - seg(t, HIT.drop6 + 0.2, HIT.dive6 - 0.05));
    if (ptA > 0.02) {
      c.save(); c.globalAlpha = ptA;
      plate(c, 1230, 110, 610, 168);
      c.fillStyle = CRIMSON_DK; c.fillRect(1230, 110, 5, 168);
      text(c, 'pt-h', 'FACTORY PAPER TRAIL', 1258, 150, '500 18px PM', CRIMSON_DK);
      text(c, 'pt-v', '11 REVISIONS · 16 ISSUES', 1258, 204, '700 28px PM', PAPER);
      text(c, 'pt-s', '2013–2023 · FAA AIR-582A', 1258, 248, '500 18px PM', PAPER_DIM);
      c.restore();
    }
  }

  // Crimson forensic custody thread linking exhibits on the full-table pull-back
  if (t > HIT.index - 0.2) {
    const tk = eio(seg(t, HIT.index - 0.1, HIT.index + 1.1));
    const pts = [IT.plate_cvr.c, IT.cvr_p04.c, IT.cvr_p05.c, IT.air_p128.c, IT.air_p140.c, IT.air_p108.c, IT.air_p080.c, IT.air_p136.c]
      .map((w) => w2s(w, cam));
    c.save();
    c.strokeStyle = CRIMSON;
    c.lineWidth = 2.6;
    c.globalAlpha = 0.82;
    const segs = pts.length - 1, total = tk * segs;
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < segs; i++) {
      const f = clamp(total - i, 0, 1);
      if (f <= 0) break;
      c.lineTo(lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f));
    }
    c.stroke();
    for (let i = 0; i < pts.length; i++) {
      if (total >= i - 0.1) { dot(c, pts[i], 5, CRIMSON); ring(c, pts[i], 10, 1, 1.8, CRIMSON); }
    }
    c.restore();
  }
  c.restore();

  // ---- 2. Beat 1: Opening Seated Loupe -> 2.5D FA2100 CVR Space ----
  if (st.dive === D1) {
    // Loupe magnification & develop status beside rim before lens fills frame
    const la = (1 - ss(seg(t, HIT.dive1 + 0.15, HIT.dive1 + 0.65)));
    if (la > 0.02) {
      const ang = -0.82, r0 = st.R * 1.33, r1 = r0 + 62;
      const a = [st.ls[0] + Math.cos(ang) * r0, st.ls[1] + Math.sin(ang) * r0];
      const b2 = [st.ls[0] + Math.cos(ang) * r1, st.ls[1] + Math.sin(ang) * r1];
      c.save(); c.globalAlpha = la;
      c.strokeStyle = CRIMSON; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b2[0], b2[1]); c.lineTo(b2[0] + 44, b2[1]); c.stroke();
      plate(c, b2[0] + 50, b2[1] - 32, 310, 82);
      text(c, null, '×2.5 · EX. 12 FIG. 1', b2[0] + 66, b2[1] - 4, '700 20px PM', CRIMSON_DK);
      const d1 = seg(t, HIT.develop, HIT.develop + 0.4);
      text(c, null, d1 < 0.5 ? 'GLASS NEGATIVE' : 'NEGATIVE → POSITIVE', b2[0] + 66, b2[1] + 28, '500 18px PM', PAPER);
      c.restore();
    }

    // Inside 2.5D FA2100 CVR lab photograph space
    if (st.enter > 0.45) {
      const aIn = eo(seg(t, HIT.enterCvr - 0.15, HIT.enterCvr + 0.35)) * (1 - seg(t, HIT.rise1 + 0.1, HIT.lift1));
      if (aIn > 0.02) {
        c.save(); c.globalAlpha = aIn;
        // Clean serif title plate top-left over neutral grey lab bench
        plate(c, 68, 86, 590, 122);
        c.fillStyle = CRIMSON_DK; c.fillRect(68, 86, 4, 122);
        text(c, 'cvr-t', 'Flight 1282 · FA2100 CVR', 94, 142, '600 36px SS', PAPER);
        text(c, 'cvr-s', 'EX. 12 · S/N 001173528 · INTACT', 94, 184, '500 19px PM', PAPER_DIM);

        // Callout leader pinned directly to the real white data plate on the FA2100 unit
        const dpW = toW(IT.plate_cvr, BOX.plate_cvr.dataPlate);
        const dpS = int2s(dpW, 0.69, st, CVR_NF);
        const anchorEnd = [dpS[0] + 85, dpS[1] - 110];
        ring(c, dpS, 12, eo(aIn), 2.4, INK);
        dot(c, dpS, 4, CRIMSON);
        c.strokeStyle = INK; c.lineWidth = 1.8;
        c.beginPath(); c.moveTo(dpS[0] + 8, dpS[1] - 8); c.lineTo(anchorEnd[0], anchorEnd[1]); c.lineTo(anchorEnd[0] + 28, anchorEnd[1]); c.stroke();
        plate(c, anchorEnd[0] + 28, anchorEnd[1] - 28, 250, 56);
        text(c, null, 'S/N 001173528', anchorEnd[0] + 44, anchorEnd[1] + 6, '500 20px PM', PAPER);
        c.restore();
      }
    }
  }

  // Beat 1 "00:00 AUDIO: GONE" card holds cleanly across rise1 -> lift1 + 0.4 s (3.50 -> 6.65 s = 3.15 s!)
  if (t > HIT.audioGone - 0.3 && t < HIT.lift1 + 0.6) {
    const ag = eo(seg(t, HIT.audioGone - 0.25, HIT.audioGone + 0.15)) * (1 - seg(t, HIT.lift1 + 0.25, HIT.lift1 + 0.55));
    if (ag > 0.02) {
      c.save(); c.globalAlpha = ag;
      const x0 = 1230, y0 = 708, w0 = 620, h0 = 196;
      plate(c, x0, y0, w0, h0);
      c.fillStyle = CRIMSON_DK; c.fillRect(x0, y0, 5, h0);
      text(c, 'ag-h', 'FLIGHT 1282 · 17:12:33', x0 + 28, y0 + 40, '500 18px PM', PAPER_DIM);
      text(c, 'ag-n', '00:00', x0 + 28, y0 + 120, '700 72px PM', CRIMSON_DK);
      text(c, 'ag-v', 'AUDIO: GONE', x0 + 276, y0 + 98, '700 30px PM', PAPER);
      text(c, 'ag-s', 'LOOP OVERWRITTEN', x0 + 276, y0 + 132, '500 18px PM', PAPER_DIM);
      c.strokeStyle = CRIMSON_DK; c.lineWidth = 2.6;
      c.beginPath(); c.moveTo(x0 + 28, y0 + 166); c.lineTo(x0 + 28 + (w0 - 56) * ag, y0 + 166); c.stroke();
      c.restore();
    }
  }

  // ---- 3. Beat 2: Dive 2 — 14 CFR Part 121 2-Hour Rule & Ring Spawns ----
  if (st.dive === D2 && t > HIT.rule2h - 0.15) {
    const fade2 = 1 - seg(t, HIT.rise2, HIT.rise2 + 0.35);
    const k1 = eio(seg(t, HIT.rule2h, HIT.rule2h + 0.65));
    const k2 = eio(seg(t, HIT.rule2h + 0.25, HIT.rule2h + 0.95));
    c.save(); c.globalAlpha = fade2;
    underlineBox(c, IT.cvr_p04, BOX.cvr_p04.cfrLine, k1, st, true, 2.8);
    underlineBox(c, IT.cvr_p04, BOX.cvr_p04.twoHrRule, k2, st, true, 3.2);
    c.restore();
  }
  // Beat 2 calibrated 2-Hour Loop optical ring card holds cleanly from 8.95 -> 12.85 s (3.90 s!)
  if (t > HIT.rule2h + 0.15 && t < HIT.lift2 + 0.5) {
    const rk = eo(seg(t, HIT.rule2h + 0.2, HIT.rule2h + 0.65)) * (1 - seg(t, HIT.lift2 + 0.1, HIT.lift2 + 0.45));
    if (rk > 0.02) {
      c.save(); c.globalAlpha = rk;
      const px = 1210, py = 124, pw = 640, ph = 630;
      plate(c, px, py, pw, ph);
      c.fillStyle = CRIMSON_DK; c.fillRect(px, py, 5, ph);
      text(c, 'r2-h', 'US RULE · 14 CFR PART 121', px + 28, py + 44, '500 19px PM', CRIMSON_DK);
      text(c, 'r2-t', '2-HOUR LOOP', px + 28, py + 88, '700 34px PM', PAPER);
      const rcx = px + pw / 2, rcy = py + 340, rR = 158;
      const spinMin = 10 + seg(t, HIT.rule2h + 0.2, HIT.lift2) * 102;
      drawLoopRing2h(c, rcx, rcy, rR, { drawK: eo(seg(t, HIT.rule2h + 0.2, HIT.ringInit + 0.2)), clockMin: spinMin, compact: false, showEvents: false });
      text(c, 'r2-big', '2 HRS', rcx, rcy + 14, '700 58px PM', PAPER, { align: 'center' });
      text(c, 'r2-sub', '120 MIN BUFFER', rcx, rcy + 46, '500 17px PM', PAPER_DIM, { align: 'center' });
      text(c, 'r2-ft', 'OVERWRITES AFTER 120 MIN', px + 28, py + 594, '500 18px PM', PAPER_DIM);
      c.restore();
    }
  }

  // ---- 4. Beats 3 & 4 (SIGNATURE PEAK): Live 2-Hour Overwrite Ring Erasing Flight 1282 Audio! ----
  if (st.dive === D3 && t > HIT.breakerLine - 0.15) {
    const fade3 = 1 - seg(t, HIT.rise3, HIT.rise3 + 0.35);
    const kb = eio(seg(t, HIT.breakerLine, HIT.breakerLine + 0.75));
    const km = eio(seg(t, HIT.ringRun, HIT.ringRun + 0.85));
    const kn = eio(seg(t, HIT.eraseStart + 0.3, HIT.eraseStart + 1.1));
    c.save(); c.globalAlpha = fade3;
    underlineBox(c, IT.cvr_p05, BOX.cvr_p05.breakerNotPulled, kb, st, true, 3.0);
    underlineBox(c, IT.cvr_p05, BOX.cvr_p05.metaTimes, km, st, true, 2.8);
    underlineBox(c, IT.cvr_p05, BOX.cvr_p05.nonePertinent, kn, st, true, 3.4);

    // Live Flight 1282 2-Hour Overwrite Ring Instrument Card (right half, leaving real cvr_p05 text legible on left!)
    const rk = eo(seg(t, HIT.ringRun - 0.2, HIT.ringRun + 0.35));
    if (rk > 0.02) {
      c.save(); c.globalAlpha = fade3 * rk;
      const px = 1100, py = 86, pw = 760, ph = 810;
      plate(c, px, py, pw, ph);
      c.fillStyle = CRIMSON_DK; c.fillRect(px, py, 5, ph);

      // Compute authentic Flight 1282 clock (minutes elapsed since 17:07:00 takeoff):
      //   16.25 -> 19.35 s: sweeps from 19.8 min (17:26:46 LANDED) -> 120.0 min (19:07:00 — 1px before overwriting!)
      //   19.35 -> 20.00 s (Near-Silence #1): taut hold right at 120.0 min!
      //   20.00 -> 22.50 s (ERASURE!): sweeps across 120.0 -> 142.0 min, WIPING 17:12:33–17:26:46 waveform!
      //   22.50 -> 25.62 s: advances cleanly to 208.43 min (20:35:26 PST breaker pulled!)
      let clockMin;
      if (t < HIT.hush1) {
        clockMin = lerp(20.0, 119.5, eio(seg(t, HIT.ringRun, HIT.hush1)));
      } else if (t < HIT.eraseStart) {
        clockMin = 119.8;
      } else if (t < HIT.eraseDone) {
        clockMin = lerp(120.0, 142.0, eio(seg(t, HIT.eraseStart, HIT.eraseDone)));
      } else {
        clockMin = lerp(142.0, 208.43, eo(seg(t, HIT.eraseDone, HIT.eraseDone + 1.4)));
      }
      const erasing = t >= HIT.eraseStart && t < HIT.eraseDone;
      const erased = t >= HIT.eraseDone;

      // Top status header
      text(c, 'ov-h', 'FLIGHT 1282 · 2-HOUR CVR LOOP RECONSTRUCTION', px + 28, py + 42, '500 18px PM', PAPER_DIM);
      // Power / Breaker status pill
      const pwrColor = erased ? 'rgba(170,178,188,0.85)' : CRIMSON_DK;
      c.fillStyle = erased ? 'rgba(255,255,255,0.10)' : 'rgba(242,68,56,0.20)';
      c.beginPath(); c.roundRect(px + 28, py + 58, 355, 42, 4); c.fill();
      dot(c, [px + 48, py + 79], 6, pwrColor);
      text(c, 'ov-pwr', erased ? 'BREAKER PULLED · 20:35:26 PST' : 'POWER ON · BREAKER CLOSED', px + 66, py + 86, '700 18px PM', erased ? PAPER : CRIMSON_DK);

      // Clock readout top-right of card
      text(c, null, formatPst(clockMin), px + pw - 28, py + 88, '700 26px PM', erasing ? CRIMSON_DK : PAPER, { align: 'right' });

      // Main Hero 2-Hour Ring! (Centered slightly left inside card so outer event timestamps sit comfortably inside right margin)
      const rcx = px + 334, rcy = py + 412, rR = 186;
      drawLoopRing2h(c, rcx, rcy, rR, { drawK: rk, clockMin, erasedDone: erased, compact: false, showEvents: true });

      // Center ring status readout
      if (!erased) {
        text(c, null, erasing ? 'OVERWRITING' : 'POWER STILL ON', rcx, rcy - 12, '700 24px PM', erasing ? CRIMSON_DK : PAPER, { align: 'center' });
        const elapMin = Math.round(clockMin);
        text(c, null, `+${elapMin} MIN ON LOOP`, rcx, rcy + 26, '500 20px PM', PAPER_DIM, { align: 'center' });
        text(c, null, 'CAPACITY: 120 MIN', rcx, rcy + 56, '400 16px PM', 'rgba(226,228,232,0.58)', { align: 'center' });
      } else {
        // Bold archival OVERWRITTEN stamp locking in center of ring!
        const sk = eo(seg(t, HIT.eraseDone, HIT.eraseDone + 0.22));
        c.save();
        c.translate(rcx, rcy);
        c.rotate(-0.08);
        c.scale(lerp(1.22, 1.0, sk), lerp(1.22, 1.0, sk));
        c.fillStyle = 'rgba(242,68,56,0.16)';
        c.strokeStyle = CRIMSON_DK;
        c.lineWidth = 3.5;
        c.beginPath(); c.roundRect(-156, -46, 312, 92, 4); c.fill(); c.stroke();
        c.lineWidth = 1.2;
        c.strokeRect(-149, -39, 298, 78);
        text(c, 'ov-st', 'OVERWRITTEN', 0, 4, '700 36px PM', CRIMSON_DK, { align: 'center' });
        text(c, 'ov-st2', '17:12–17:26 AUDIO ERASED', 0, 30, '500 15px PM', PAPER, { align: 'center' });
        c.restore();
      }

      // Bottom factual metadata bar (verbatim Exhibit 12 p. 4)
      c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(px + 28, py + 712); c.lineTo(px + pw - 28, py + 712); c.stroke();
      text(c, 'ov-m1', 'RECOVERED LOOP: 18:31:29 – 20:35:26 PST (02:03:57)', px + 28, py + 748, '500 19px PM', PAPER);
      text(c, 'ov-m2', 'STARTED 1 HR 20 MIN AFTER BLOWOUT · 0 MIN OF EMERGENCY RETAINED', px + 28, py + 782, '500 17px PM', CRIMSON_DK);
      c.restore();
    }
    c.restore();
  }

  // ---- 5. Beat 5: Dive 4 — AIR-25-04 Table 4 (22 Overwritten Investigations Since 2018) ----
  if (st.dive === D4 && t > HIT.tableScan - 0.15) {
    const fade4 = 1 - seg(t, HIT.rise4, HIT.rise4 + 0.35);
    const sk = eio(seg(t, HIT.tableScan, HIT.ringDca));
    const dk = eo(seg(t, HIT.ringDca, HIT.ringDca + 0.4));
    c.save(); c.globalAlpha = fade4;

    // Crimson horizontal scan line sweeping down Table 4
    const tb = BOX.air_p128.tableBox;
    const scanY = lerp(tb[1], tb[3], sk);
    const sl0 = int2s(toW(IT.air_p128, [tb[0], scanY]), 0, st, 0);
    const sl1 = int2s(toW(IT.air_p128, [tb[2], scanY]), 0, st, 0);
    if (sk < 0.99) {
      c.strokeStyle = CRIMSON; c.lineWidth = 2.6;
      c.beginPath(); c.moveTo(sl0[0], sl0[1]); c.lineTo(sl1[0], sl1[1]); c.stroke();
    }

    // Lock crimson highlight frame around Flight 1282 row (1/5/2024 · DCA24MA063 · Portland, OR)
    if (dk > 0.01) {
      const dr = BOX.air_p128.dcaRow;
      const p0 = int2s(toW(IT.air_p128, [dr[0] - 8, dr[1] - 4]), 0, st, 0);
      const p1 = int2s(toW(IT.air_p128, [dr[2] + 8, dr[3] + 4]), 0, st, 0);
      c.strokeStyle = CRIMSON; c.lineWidth = 3.2;
      c.strokeRect(p0[0], p0[1], (p1[0] - p0[0]) * dk, (p1[1] - p0[1]) * dk);
    }
    c.restore();
  }
  // Beat 5 Table 4 reading card holds cleanly from 28.25 -> 32.75 s (4.50 s!)
  if (t > HIT.dive4 + 0.05 && t < HIT.lift4 + 0.4) {
    const ck = eo(seg(t, HIT.dive4 + 0.1, HIT.dive4 + 0.45)) * (1 - seg(t, HIT.lift4, HIT.lift4 + 0.35));
    const sk = eio(seg(t, HIT.tableScan, HIT.ringDca));
    const dk = eo(seg(t, HIT.ringDca - 0.15, HIT.ringDca + 0.25));
    if (ck > 0.02) {
      c.save(); c.globalAlpha = ck;
      const px = 1230, py = 148, pw = 620, ph = 350;
      plate(c, px, py, pw, ph);
      c.fillStyle = CRIMSON_DK; c.fillRect(px, py, 5, ph);
      text(c, 't4-h', 'AIR-25-04 · TABLE 4', px + 28, py + 44, '500 18px PM', CRIMSON_DK);
      const cnt = Math.max(1, Math.round(lerp(1, 22, sk)));
      text(c, null, dk > 0.5 ? '20+' : String(cnt).padStart(2, '0'), px + 28, py + 158, '700 106px PM', CRIMSON_DK);
      if (dk > 0.5 && ck > 0.6) TXT.push({ id: 't4-num', text: '20+', x0: px + 28, y0: py + 72, x1: px + 230, y1: py + 170 });
      text(c, 't4-l1', 'CASES LOST', px + 250, py + 114, '700 32px PM', PAPER);
      text(c, 't4-l2', 'OVERWRITTEN SINCE 2018', px + 250, py + 152, '500 18px PM', PAPER_DIM);
      c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(px + 28, py + 196); c.lineTo(px + pw - 28, py + 196); c.stroke();
      text(c, 't4-row1', 'JAN 5, 2024 · CASE #7', px + 28, py + 236, '500 18px PM', PAPER_DIM);
      text(c, 't4-row2', 'DCA24MA063 · PORTLAND', px + 28, py + 278, '700 26px PM', PAPER);
      text(c, 't4-row3', 'AUDIO OVERWRITTEN', px + 28, py + 316, '500 18px PM', CRIMSON_DK);
      c.restore();
    }
  }

  // ---- 6. Beat 6: Dive 5 — AIR-25-04 §4.2 Reiterated A-18-30 & A-24-9 ----
  if (st.dive === D5 && t > HIT.dive5 + 0.1 && t < HIT.compare + 0.35) {
    const fade5 = 1 - seg(t, HIT.compare - 0.1, HIT.compare + 0.25);
    const k18 = eio(seg(t, HIT.litA1830 - 0.25, HIT.litA1830 + 0.45));
    const k24 = eio(seg(t, HIT.litA249 - 1.10, HIT.litA249 - 0.35));
    c.save(); c.globalAlpha = fade5;
    underlineBox(c, IT.air_p140, BOX.air_p140.recA1830, k18, st, true, 3.0);
    underlineBox(c, IT.air_p140, BOX.air_p140.recA249, eio(seg(t, HIT.litA249 - 0.9, HIT.litA249)), st, true, 3.0);

    if (k18 > 0.1) {
      c.save(); c.globalAlpha = fade5 * eo(k18);
      plate(c, 1250, 140, 600, 184);
      c.fillStyle = CRIMSON_DK; c.fillRect(1250, 140, 5, 184);
      text(c, 'a18-h', 'REITERATED · JUNE 2025', 1278, 178, '500 18px PM', CRIMSON_DK);
      text(c, 'a18-n', 'A-18-30 · NEW FLEETS', 1278, 228, '700 30px PM', PAPER);
      text(c, 'a18-s', '25-HR CVR · NEW AIRCRAFT', 1278, 268, '500 18px PM', PAPER_DIM);
      text(c, 'a18-st', 'NO FINAL FAA RULE', 1278, 300, '500 16px PM', PAPER);
      c.restore();
    }
    if (k24 > 0.1) {
      c.save(); c.globalAlpha = fade5 * eo(k24);
      plate(c, 1250, 354, 600, 198);
      c.fillStyle = CRIMSON_DK; c.fillRect(1250, 354, 5, 198);
      text(c, 'a24-h', 'RETROFIT · §4.2', 1278, 392, '500 18px PM', CRIMSON_DK);
      text(c, 'a24-n', 'A-24-9 · EXISTING', 1278, 442, '700 30px PM', PAPER);
      text(c, 'a24-s', '25-HR CVR RETROFIT', 1278, 480, '500 18px PM', PAPER_DIM);
      c.fillStyle = 'rgba(242,68,56,0.22)';
      c.beginPath(); c.roundRect(1278, 498, 310, 34, 3); c.fill();
      text(c, 'a24-st', 'OPEN — UNACCEPTABLE', 1292, 521, '700 16px PM', CRIMSON_DK);
      c.restore();
    }
    c.restore();
  }

  // ---- 7. Beat 7 (SIGNATURE COMPARISON): 2-HOUR RING vs. 25-HOUR MANDATE (12.5x SCALE REVEAL!) ----
  if (t > HIT.compare - 0.1 && t < HIT.lift5 + 0.1) {
    const a = eo(seg(t, HIT.compare - 0.05, HIT.compare + 0.35)) * (1 - seg(t, HIT.rise5 + 0.15, HIT.lift5));
    if (a > 0.01) {
      c.save(); c.globalAlpha = a;
      const y0 = 96, cw = 845, ch = 804, x1 = 92, x2 = 983;
      const drawK = eo(seg(t, HIT.compare, HIT.compare + 0.85));
      const revK = eio(seg(t, HIT.compare + 0.45, HIT.hush2 - 0.15));
      const strK = eo(seg(t, HIT.strike2h, HIT.strike2h + 0.30));
      const v2 = eo(seg(t, HIT.strike2h + 0.18, HIT.strike2h + 0.52));

      // LEFT PLATE: US RULE (2-HOUR OVERWRITE RING — OVERFLOWED & ERASED)
      plate(c, x1, y0, cw, ch, 1.08);
      c.fillStyle = CRIMSON_DK; c.fillRect(x1, y0, cw, 4);
      text(c, 'c1-h', 'CURRENT US RULE · 14 CFR PART 121', x1 + 32, y0 + 50, '500 20px PM', CRIMSON_DK);
      text(c, 'c1-t', '2-Hour Overwrite Ring', x1 + 32, y0 + 98, '600 38px SS', PAPER);

      const lcx = x1 + cw / 2, lcy = y0 + 340, lR = 158;
      drawLoopRing2h(c, lcx, lcy, lR, { drawK, clockMin: 208.43, erasedDone: true, compact: true, hideHead: true });
      text(c, 'c1-num', '2 HRS', lcx, lcy + 14, '700 62px PM', PAPER, { align: 'center' });
      text(c, 'c1-min', '120 MINUTES', lcx, lcy + 48, '500 18px PM', PAPER_DIM, { align: 'center' });

      // Crimson slash across "2 HRS" at HIT.strike2h (41.25 s, right after Near-Silence #2!)
      if (strK > 0.01) {
        c.strokeStyle = CRIMSON_DK; c.lineWidth = 8;
        c.beginPath();
        c.moveTo(lcx - 118, lcy + 26);
        c.lineTo(lerp(lcx - 118, lcx + 118, strK), lerp(lcy + 26, lcy - 34, strK));
        c.stroke();
      }

      // Left plate bottom evidence summary
      c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(x1 + 32, y0 + 566); c.lineTo(x1 + cw - 32, y0 + 566); c.stroke();
      text(c, 'c1-f1', 'FLIGHT 1282 POWERED WINDOW: 3 HR 28 MIN', x1 + 32, y0 + 610, '500 20px PM', PAPER);
      text(c, 'c1-f2', 'EXCEEDS LOOP BY +84 MIN → EMERGENCY AUDIO ERASED', x1 + 32, y0 + 648, '700 20px PM', CRIMSON_DK);
      text(c, 'c1-f3', '20+ NTSB INVESTIGATIONS OVERWRITTEN SINCE 2018', x1 + 32, y0 + 686, '400 18px PM', PAPER_DIM);
      if (v2 > 0.01) {
        c.save(); c.globalAlpha = a * v2;
        c.fillStyle = 'rgba(242,68,56,0.20)';
        c.strokeStyle = CRIMSON_DK; c.lineWidth = 2;
        c.beginPath(); c.roundRect(x1 + 32, y0 + 712, 330, 56, 4); c.fill(); c.stroke();
        text(c, 'c1-v', 'AUDIO LOST · OBSOLETE', x1 + 52, y0 + 748, '700 22px PM', CRIMSON_DK);
        c.restore();
      }

      // RIGHT PLATE: NTSB MANDATE (25-HOUR RETENTION RING — 12.5x CAPACITY, PURE PAPER-WHITE + SINGLE CRIMSON SIGNAL!)
      plate(c, x2, y0, cw, ch, 1.08);
      c.fillStyle = PAPER; c.fillRect(x2, y0, cw, 4);
      text(c, 'c2-h', 'NTSB URGENT MANDATE · A-18-30 & A-24-9', x2 + 32, y0 + 50, '500 20px PM', PAPER);
      text(c, 'c2-t', '25-Hour Retention Ring', x2 + 32, y0 + 98, '600 38px SS', PAPER);

      const rcx = x2 + cw / 2, rcy = y0 + 340, rR = 158;
      drawMandateRing25h(c, rcx, rcy, rR, drawK, revK);
      text(c, 'c2-num', '25 HRS', rcx, rcy + 14, '700 62px PM', PAPER, { align: 'center' });
      text(c, 'c2-min', '1,500 MINUTES · 12.5×', rcx, rcy + 48, '500 18px PM', PAPER_DIM, { align: 'center' });

      // Right plate bottom evidence summary
      c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(x2 + 32, y0 + 566); c.lineTo(x2 + cw - 32, y0 + 566); c.stroke();
      text(c, 'c2-f1', 'FLIGHT 1282 WINDOW USES ONLY 13.9% OF RING', x2 + 32, y0 + 610, '500 20px PM', PAPER);
      text(c, 'c2-f2', '21.5+ HOURS MARGIN REMAINING → AUDIO PRESERVED', x2 + 32, y0 + 648, '700 20px PM', PAPER);
      text(c, 'c2-f3', 'A-18-30 (NEW AIRCRAFT) + A-24-9 (RETROFIT EXISTING)', x2 + 32, y0 + 686, '400 18px PM', PAPER_DIM);
      if (v2 > 0.01) {
        c.save(); c.globalAlpha = a * v2;
        c.fillStyle = CRIMSON_DK;
        c.beginPath(); c.roundRect(x2 + 32, y0 + 712, 560, 56, 4); c.fill();
        text(c, 'c2-v', '12.5× LONGER · NEW & EXISTING FLEETS', x2 + 54, y0 + 748, '700 22px PM', '#141518');
        c.restore();
      }
      c.restore();
    }
  }

  // ---- 8. Beat 8: Dive 6 — §3.2 Probable Cause (Institutional Collapse) ----
  if (st.dive === D6 && t > HIT.dive6 + 0.05) {
    const fade6 = 1 - seg(t, HIT.rise6, HIT.rise6 + 0.35);
    const kb = eio(seg(t, HIT.litBoeing, HIT.litBoeing + 0.7));
    const ks = eio(seg(t, HIT.litSystemic, HIT.litSystemic + 0.75));
    c.save(); c.globalAlpha = fade6;
    underlineBox(c, IT.air_p136, BOX.air_p136.boeingFail, kb, st, true, 3.0);
    underlineBox(c, IT.air_p136, BOX.air_p136.faaSystemic, ks, st, true, 3.4);
    c.restore();
  }
  // Probable Cause card holds cleanly from 50.05 -> 53.95 s (3.90 s!)
  if (t > HIT.dive6 && t < HIT.lift6 + 0.4) {
    const pcA = eo(seg(t, HIT.dive6 + 0.05, HIT.dive6 + 0.35)) * (1 - seg(t, HIT.lift6 + 0.05, HIT.lift6 + 0.35));
    const ks2 = eo(seg(t, HIT.litBoeing + 0.05, HIT.litBoeing + 0.35));
    if (pcA > 0.02) {
      c.save(); c.globalAlpha = pcA;
      plate(c, 1250, 148, 600, 286);
      c.fillStyle = CRIMSON_DK; c.fillRect(1250, 148, 5, 286);
      text(c, 'pc-h', 'AIR-25-04 §3.2 · PROBABLE CAUSE', 1278, 190, '500 18px PM', CRIMSON_DK);
      text(c, 'pc-t', 'INSTITUTIONAL COLLAPSE', 1278, 242, '700 32px PM', PAPER);
      text(c, 'pc-l1', 'BOEING: OVERSIGHT FAILURE', 1278, 294, '500 20px PM', PAPER);
      if (ks2 > 0.05) {
        c.globalAlpha = pcA * ks2;
        text(c, 'pc-l2', 'FAA: INEFFECTIVE AUDIT', 1278, 336, '500 20px PM', CRIMSON_DK);
        text(c, 'pc-l3', 'SYSTEMIC NONCONFORMANCE', 1278, 384, '500 19px PM', PAPER_DIM);
      }
      c.restore();
    }
  }

  // ---- 9. Beat 9: Archive Index & Closing Documentary Plate ----
  if (t > HIT.index - 0.1) indexPanel(c, t, st);
  if (t > HIT.endCard - 0.1) endCard(c, t);
  sourceTag(c, t);
  subtitles(c, t);
}

const INDEX_ROWS = [
  ['01', 'FA2100 CVR',       'EX. 12 · FIG. 1',   '00:00 AUDIO',    IT.plate_cvr, true],
  ['02', '2-Hour Loop Rule', '14 CFR PART 121',   '120 MIN LOOP',   IT.cvr_p04,   true],
  ['03', 'Overwrite Window', 'EX. 12 · PG. 4',    '18:31–20:35',    IT.cvr_p05,   true],
  ['04', '22 Lost Cases',    'AIR-25-04 TAB. 4',  '2018–2025',      IT.air_p128,  false],
  ['05', '25-Hour Mandate',  'A-18-30 · A-24-9',  '12.5× CAPACITY', IT.air_p140,  false],
  ['06', 'Probable Cause',   'AIR-25-04 §3.2',    'SYSTEMIC FAIL',  IT.air_p136,  false],
];

function indexPanel(c, t, st) {
  const x0 = 1130, y0 = 110, rw = 710, rh = 94;
  const pa = eo(seg(t, HIT.index, HIT.index + 0.45));
  c.save(); c.globalAlpha = pa;
  const arrived = INDEX_ROWS.reduce((acc, r, i) => acc + eio(seg(t, HIT.index + 0.15 + i * 0.12, HIT.index + 0.55 + i * 0.12)), 0);
  plate(c, x0 - 26, y0 - 26, rw + 52, 74 + arrived * rh + 16 * Math.min(1, arrived), 1.05);
  c.fillStyle = CRIMSON_DK; c.fillRect(x0 - 26, y0 - 26, 4, 74 + arrived * rh + 16 * Math.min(1, arrived));
  text(c, 'ix-h', 'CVR & OVERSIGHT INDEX', x0, y0 + 18, '700 24px PM', PAPER);
  text(c, 'ix-n', 'NTSB AIR-25-04 · 6 EXHIBITS', x0 + rw, y0 + 18, '500 17px PM', CRIMSON_DK, { align: 'right' });
  c.restore();

  INDEX_ROWS.forEach((r, i) => {
    const t0 = HIT.index + 0.15 + i * 0.12;
    const k = eio(seg(t, t0, t0 + 0.42));
    if (k <= 0) return;
    const from = w2s(r[4].c, st.cam);
    const to = [x0, y0 + 68 + i * rh];
    const p = lerp2(from, to, k);
    c.save(); c.globalAlpha = Math.min(1, k * 2);
    c.strokeStyle = 'rgba(250,250,247,0.16)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(x0, to[1] - 22); c.lineTo(x0 + rw, to[1] - 22); c.stroke();
    const done = k >= 1;
    text(c, done ? `ix${i}a` : null, r[0], p[0], p[1] + 14, '700 20px PM', CRIMSON_DK);
    text(c, done ? `ix${i}b` : null, r[1], p[0] + 44, p[1] + 14, '600 24px PS', PAPER);
    text(c, done ? `ix${i}c` : null, r[2], p[0] + 44, p[1] + 44, '400 16px PM', PAPER_DIM);
    text(c, done ? `ix${i}d` : null, r[3], p[0] + rw, p[1] + 16, '700 21px PM', r[5] ? 'rgba(250,250,247,0.52)' : CRIMSON_DK, { align: 'right' });
    if (r[5] && done) {
      const sk = eo(seg(t, t0 + 0.48, t0 + 0.78));
      c.strokeStyle = CRIMSON_DK; c.lineWidth = 2.8;
      c.beginPath(); c.moveTo(p[0] + rw - 165, p[1] + 9); c.lineTo(p[0] + rw - 165 + 168 * sk, p[1] + 9); c.stroke();
    }
    c.restore();
  });
}

function endCard(c, t) {
  const k = eo(seg(t, HIT.endCard, HIT.endCard + 0.55));
  if (k <= 0) return;
  const x = 86, y = 716;
  c.save(); c.globalAlpha = k;
  wipe(c, x - 30, y - 96, 920, 290, k);
  plate(c, x - 28, y - 84, 836, 258, 1.08);
  c.fillStyle = CRIMSON_DK; c.fillRect(x - 28, y - 84, 5, 258);
  text(c, 'end-t', 'Two Hours to Erase', x + 4, y - 8, '600 60px SS', PAPER);
  text(c, 'end-s', 'THE OVERWRITTEN BLACK BOX · ALASKA FLIGHT 1282', x + 4, y + 34, '500 20px PM', PAPER_DIM);
  c.fillStyle = CRIMSON_DK; c.fillRect(x + 4, y + 54, 764, 2);
  text(c, 'end-r', 'NTSB AIR-25-04 · DOCKET DCA24MA063 EXHIBIT 12', x + 4, y + 96, '500 19px PM', PAPER);
  text(c, 'end-c', 'Public-domain U.S. NTSB archival records · Audio: CC0 (VSCO 2 CE, VCSL, FreePats)', x + 4, y + 138, '400 15px PM', 'rgba(226,228,232,0.58)', { pass: true });
  c.restore();
}

// ---------------- Sound / Cue Events exported for mix.py ----------------
function buildEvents() {
  const ev = [
    { t: HIT.develop,     type: 'develop',  pan: 0.0 },
    { t: HIT.dive1,       type: 'whoosh',   dur: 0.9, pan: 0.0 },
    { t: HIT.audioGone,   type: 'click',    pan: 0.25 },
    { t: HIT.lift1,       type: 'lift',     pan: -0.1 },
    { t: HIT.drop2,       type: 'drop',     pan: -0.15 },
    { t: HIT.dive2,       type: 'whoosh',   dur: 0.65, pan: -0.1 },
    { t: HIT.rule2h,      type: 'paper',    pan: 0.15 },
    { t: HIT.ringInit,    type: 'tick_seq', n: 6, step: 0.10, pan: 0.25 },
    { t: HIT.lift2,       type: 'lift',     pan: 0.0 },
    { t: HIT.drop3,       type: 'drop',     pan: 0.1 },
    { t: HIT.dive3,       type: 'whoosh',   dur: 0.65, pan: 0.1 },
    { t: HIT.breakerLine, type: 'paper',    pan: -0.15 },
    { t: HIT.ringRun,     type: 'loop_ticks', t1: HIT.hush1 - 0.05, pan: 0.2 },
    { t: HIT.eraseStart,  type: 'tape_wipe', dur: HIT.eraseDone - HIT.eraseStart, pan: 0.15 },
    { t: HIT.eraseDone,   type: 'stamp',    pan: 0.1 },
    { t: HIT.lift3,       type: 'lift',     pan: 0.0 },
    { t: HIT.drop4,       type: 'drop',     pan: 0.15 },
    { t: HIT.dive4,       type: 'whoosh',   dur: 0.65, pan: 0.15 },
    { t: HIT.tableScan,   type: 'scan_ticks', n: 9, step: 0.125, pan: -0.1 },
    { t: HIT.ringDca,     type: 'ping',     pan: 0.2 },
    { t: HIT.lift4,       type: 'lift',     pan: 0.1 },
    { t: HIT.drop5,       type: 'drop',     pan: 0.15 },
    { t: HIT.dive5,       type: 'whoosh',   dur: 0.65, pan: 0.15 },
    { t: HIT.litA1830,    type: 'paper',    pan: -0.1 },
    { t: HIT.litA249,     type: 'paper',    pan: 0.15 },
    { t: HIT.compare,     type: 'click',    pan: 0.0 },
    { t: HIT.strike2h,    type: 'pen',      pan: -0.2 },
    { t: HIT.lift5,       type: 'lift',     pan: 0.0 },
    { t: HIT.litRev11,    type: 'paper',    pan: 0.2 },
    { t: HIT.ringFaa,     type: 'click',    pan: 0.0 },
    { t: HIT.drop6,       type: 'drop',     pan: -0.1 },
    { t: HIT.dive6,       type: 'whoosh',   dur: 0.65, pan: -0.1 },
    { t: HIT.litBoeing,   type: 'paper',    pan: -0.1 },
    { t: HIT.litSystemic, type: 'paper',    pan: 0.1 },
    { t: HIT.lift6,       type: 'lift',     pan: 0.0 },
  ];
  for (let i = 0; i < INDEX_ROWS.length; i++) {
    ev.push({ t: +(HIT.index + 0.15 + i * 0.12 + 0.42).toFixed(3), type: 'tick', pan: 0.3 });
  }
  return ev;
}

// ---------------- uniforms & page contract ----------------
function setU(st, t) {
  const cam = st.cam;
  gl.uniform2f(U('uCam'), ...cam.c);
  gl.uniform1f(U('uZ'), cam.z);
  gl.uniform1f(U('uRot'), cam.th);
  gl.uniform1f(U('uT'), t);
  gl.uniform2f(U('uLensC'), ...st.ls);
  gl.uniform1f(U('uLensR'), st.R);
  gl.uniform1f(U('uLensOn'), st.on);
  gl.uniform1f(U('uLensA'), st.A);
  gl.uniform1f(U('uLift'), st.lift);
  gl.uniform2f(U('uIntC'), ...st.ic);
  gl.uniform1f(U('uS'), st.S);
  gl.uniform1f(U('uK'), st.k);
  gl.uniform1f(U('uDev'), st.dev);
  gl.uniform1f(U('uEnter'), st.enter);
  gl.uniform1f(U('uDz'), st.dz);
  gl.uniform1f(U('uMode'), st.mode);
  gl.uniform2f(U('uSh'), ...st.sh);

  // Per-document backlit highlight sweeps & unlit dimming
  gl.uniform2f(U('uP04Lit'), eio(seg(t, HIT.rule2h, HIT.rule2h + 0.65)), eio(seg(t, HIT.rule2h + 0.25, HIT.rule2h + 0.95)));
  gl.uniform1f(U('uP04Dim'), ss(seg(t, HIT.dive2 + 0.2, HIT.rule2h + 0.3)) * (1 - ss(seg(t, HIT.rise2, HIT.lift2 + 0.2))));

  gl.uniform3f(U('uP05Lit'),
    eio(seg(t, HIT.breakerLine, HIT.breakerLine + 0.75)),
    eio(seg(t, HIT.ringRun, HIT.ringRun + 0.85)),
    eio(seg(t, HIT.eraseStart + 0.3, HIT.eraseStart + 1.1))
  );
  gl.uniform1f(U('uP05Dim'), ss(seg(t, HIT.dive3 + 0.2, HIT.breakerLine + 0.3)) * (1 - ss(seg(t, HIT.rise3, HIT.lift3 + 0.2))));

  gl.uniform2f(U('uP128Lit'), eio(seg(t, HIT.tableScan, HIT.ringDca)), eio(seg(t, HIT.ringDca, HIT.ringDca + 0.45)));
  gl.uniform1f(U('uP128Dim'), ss(seg(t, HIT.dive4 + 0.2, HIT.tableScan + 0.3)) * (1 - ss(seg(t, HIT.rise4, HIT.lift4 + 0.2))));

  gl.uniform2f(U('uP140Lit'), eio(seg(t, HIT.litA1830, HIT.litA1830 + 0.75)), eio(seg(t, HIT.litA249, HIT.litA249 + 0.75)));
  gl.uniform1f(U('uP140Dim'), ss(seg(t, HIT.dive5 + 0.2, HIT.litA1830 + 0.3)) * (1 - ss(seg(t, HIT.rise5, HIT.lift5 + 0.2))));

  gl.uniform2f(U('uP108Lit'), eio(seg(t, HIT.litRev11, HIT.litRev11 + 0.55)), eio(seg(t, HIT.litRev11 + 0.25, HIT.litRev11 + 0.8)));
  gl.uniform1f(U('uP108Dim'), ss(seg(t, HIT.litRev11 - 0.15, HIT.litRev11 + 0.25)) * (1 - ss(seg(t, HIT.ringFaa + 0.2, HIT.drop6))));

  gl.uniform2f(U('uP136Lit'), eio(seg(t, HIT.litBoeing, HIT.litBoeing + 0.7)), eio(seg(t, HIT.litSystemic, HIT.litSystemic + 0.75)));
  gl.uniform1f(U('uP136Dim'), ss(seg(t, HIT.dive6 + 0.2, HIT.litBoeing + 0.3)) * (1 - ss(seg(t, HIT.rise6, HIT.lift6 + 0.2))));

  gl.uniform1f(U('uSceneDim'), 0.44 * ss(seg(t, HIT.compare - 0.15, HIT.compare + 0.35)) * (1 - ss(seg(t, HIT.rise5, HIT.lift5))));
  gl.uniform1f(U('uCvrZoneDim'), ss(seg(t, HIT.dimCvr, HIT.dimCvr + 1.2)));
}

window.DUR = DUR;
window.EV = buildEvents();
window.render = (t) => {
  const st = shot(t);
  gl.viewport(0, 0, W, H);
  setU(st, t);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  overlay(t, st);
  gl.finish();
};
window.TEXTS = (t) => { window.render(t); return TXT; };
window.SHOT = (t) => { const s = shot(t); return { ls: s.ls, R: s.R, S: s.S, ic: s.ic, z: s.cam.z, c: s.cam.c, on: s.on, A: s.A }; };

async function load() {
  for (const f of ['400 20px PM', '500 20px PM', '700 20px PM', '400 20px PS', '500 20px PS', '600 20px PS', '600 24px SS']) {
    await document.fonts.load(f);
  }
  BOX = await (await fetch('assets/tex/boxes.json')).json();
  buildTracks();

  // Compile shader with exact PyMuPDF text bounding boxes
  prog = gl.createProgram();
  gl.attachShader(prog, shd(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, shd(gl.FRAGMENT_SHADER, buildFS(BOX)));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aLoc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(aLoc);
  gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);

  const FILES = [
    ['tCvrP01', 'cvr_p01.jpg'], ['tCvrP04', 'cvr_p04.jpg'], ['tCvrP05', 'cvr_p05.jpg'],
    ['tAirP038', 'air_p038.jpg'], ['tAirP127', 'air_p127.jpg'], ['tAirP128', 'air_p128.jpg'],
    ['tAirP140', 'air_p140.jpg'], ['tAirP108', 'air_p108.jpg'], ['tAirP080', 'air_p080.jpg'],
    ['tAirP136', 'air_p136.jpg'], ['tPlateCvr', 'plate_cvr.png'], ['tCvrBg', 'cvr_bg.jpg'],
    ['tCvrFg', 'cvr_fg.png'], ['tPlateCockpit', 'plate_cockpit.png'],
  ];
  const ims = await Promise.all(FILES.map(([, fn]) => img('assets/tex/' + fn)));
  ims.forEach((im, i) => { tex(i, im); gl.uniform1i(U(FILES[i][0]), i); });

  gl.uniform4f(U('uCvrP01'), ...itU(IT.cvr_p01));
  gl.uniform4f(U('uCvrP04'), ...itU(IT.cvr_p04));
  gl.uniform4f(U('uCvrP05'), ...itU(IT.cvr_p05));
  gl.uniform4f(U('uAirP038'), ...itU(IT.air_p038));
  gl.uniform4f(U('uAirP127'), ...itU(IT.air_p127));
  gl.uniform4f(U('uAirP128'), ...itU(IT.air_p128));
  gl.uniform4f(U('uAirP140'), ...itU(IT.air_p140));
  gl.uniform4f(U('uAirP108'), ...itU(IT.air_p108));
  gl.uniform4f(U('uAirP080'), ...itU(IT.air_p080));
  gl.uniform4f(U('uAirP136'), ...itU(IT.air_p136));
  gl.uniform4f(U('uPlateCvr'), ...itU(IT.plate_cvr));
  gl.uniform4f(U('uPlateCockpit'), ...itU(IT.plate_cockpit));

  try {
    const r = await fetch('out/cues.json');
    if (r.ok) CUES = await r.json();
    else { const r2 = await fetch('cues.json'); if (r2.ok) CUES = await r2.json(); }
  } catch {}
  window.SUBCHECK_CUES = CUES;
}

load().then(() => { window.render(0); window.READY = true; });
