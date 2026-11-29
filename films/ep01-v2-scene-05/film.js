// The Unforecast Downburst (ep01-v2-scene-05) — Archive Light Table · 70.0 s · 1920x1080 · 24 fps
// One continuous camera over a backlit acrylic glass light table (brushed aluminium frame on dark desk).
// WebGL2 fragment shader: backlit light table, translucent archival paper with line-lighting,
// silver-gelatin glass negatives with emulsion masks, optical loupe (2.5x pincushion + RGB fringes +
// bevelled black ring + refracting acrylic skirt), luminous develop front, and 2.5D marine photo space.
// 2D overlay canvas: world-anchored tags, inspection underlines, convective downburst physics vectors,
// side-by-side comparison cards, archive index, source card, and burned-in subtitles.
import { HIT, DUR } from './timeline.js';

const W = 1920, H = 1080;
const ORANGE = '#ff5a1f', INK = '#15171a', PAPER = 'rgba(248,248,244,0.97)';
const NOGL = /nogl=1/.test(location.search);
const NOSUBS = /nosubs=1|nosub=1/.test(location.search);

// ---------------- math & monotone track helpers ----------------
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const ss = x => x * x * (3 - 2 * x);
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eo = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, x) => a + (b - a) * x;
const lerp2 = (a, b, x) => [lerp(a[0], b[0], x), lerp(a[1], b[1], x)];
const rot = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * v[0] - s * v[1], s * v[0] + c * v[1]]; };

function track(keys) { // Fritsch-Carlson monotone cubic spline
  const n = keys.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]));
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

// ---------------- table geometry (world units) ----------------
// Panel spans x: [-8300, 10300], y: [-4350, 5150], centre [1000, 400]
const IT = {
  doc1: { c: [-4650,  850], r: -2.4, k: 1.80, size: [3400, 2380] }, // MetArea III Bulletin
  p1:   { c: [ 1200, -1650], r:  1.8, k: 2.05, size: [2600, 1872] }, // Lipari Sea / Sicily MODIS
  doc2: { c: [ 1550,  2550], r: -1.5, k: 1.95, size: [2600, 1620] }, // MAIB Analysis Excerpt
  p3:   { c: [ 6950, -1800], r: -3.2, k: 2.00, size: [2500, 1815] }, // Hurricane MODIS
  p4:   { c: [ 7050,  2250], r:  1.2, k: 2.80, size: [1784, 1128] }, // NOAA Marine Downburst
};

const toW = (it, p) => {
  const o = rot([(p[0] - it.size[0] / 2) * it.k, (p[1] - it.size[1] / 2) * it.k], it.r * Math.PI / 180);
  return [it.c[0] + o[0], it.c[1] + o[1]];
};
const toT = (it, w) => {
  const o = rot([w[0] - it.c[0], w[1] - it.c[1]], -it.r * Math.PI / 180);
  return [o[0] / it.k + it.size[0] / 2, o[1] / it.k + it.size[1] / 2];
};

// Exact document & plate coordinates from tools/prep.py (layout.json)
const D1_SEA   = [300,  792, 2262,  863];
const D1_STORM = [300,  964, 1932, 1027];
const D1_WIND  = [300, 1132, 2562, 1203];
const D1_WARN  = [300, 1742, 2352, 1813];
const D1_BF    = [1755, 1162];
const D1_NONE  = [2190, 1772];

const D2_ACC   = [170, 421, 1640, 565];
const D2_DOWN  = [170, 758, 1610, 893];
const D2_ANCH  = [1065, 858];

const P1_PORT  = [1145, 948];   // Porticello / Capo Zafferano promontory
const P1_LIP   = [1720, 775];   // Lipari / Aeolian Islands
const P3_EYE   = [972,  995];   // Hurricane Beryl eye-wall

// NOAA WEA02191 marine downburst coordinates
const P4_HZ = 520;
const P4_IMPACT = [678, 795];
const P4_SHAFT_TOP = [670, 355];
const NF4 = 0.45; // focal nearness plane near water impact row

// Optical loupe positions (world)
const L0W = toW(IT.p1, P1_PORT);                  // Opening: loupe already resting on Porticello
const L1W = toW(IT.doc1, [1450, 990]);            // Dive 1: MetArea III bulletin forecast block
const L2W = toW(IT.p4, [920, 560]);               // Dive 2: NOAA marine downburst plate
const LENS_RW = 1040, MAG = 2.5;

// Key world waypoints
const D1_MID = toW(IT.doc1, [1450, 960]);
const D1_WIND_W = toW(IT.doc1, [1750, 1165]);
const D1_WARN_W = toW(IT.doc1, [1480, 1770]);
const P1_SEC_W = toW(IT.p1, [1460, 860]);
const D2_MID_W = toW(IT.doc2, [1180, 620]);
const D2_LOW_W = toW(IT.doc2, [1080, 835]);
const P3_EYE_W = toW(IT.p3, [1080, 940]);
const TABLE_C  = [1000, 400];

// ---------------- continuous camera path ----------------
const CAM = [
  // Opening: loupe already resting on Porticello / Lipari Sea (z = 0.28 keeps p1 < 1.44 px/scan-px)
  [0.0,            [L0W[0] + 180, L0W[1] + 60],  0.275, -1.8],
  [HIT.lift0,      [L0W[0] + 120, L0W[1] + 50],  0.270, -1.8],
  // Glide left across backlit glass to MetArea III Bulletin (DOC-01)
  [HIT.drop1,      [L1W[0] + 160, L1W[1] - 80],  0.295,  1.6],
  [HIT.dive1,      L1W,                          0.310,  2.4],
  [HIT.dive1 + 1.2, L1W,                         1.480,  2.4],
  [HIT.rise1,      L1W,                          1.480,  2.4],
  // Rise out of DOC-01, glide back across Lipari Sea sector on PLATE-01
  [HIT.lift1,      [L1W[0] + 950, L1W[1] - 320], 0.300,  0.5],
  [HIT.sectorOn + 1.0, P1_SEC_W,                 0.365, -1.8],
  // Glide down to MAIB Meteorological Analysis Slip (DOC-02)
  [HIT.maibAcc,    D2_MID_W,                     0.420,  1.5],
  [HIT.maibDown - 0.8, [D2_MID_W[0] - 40, D2_MID_W[1] + 240], 0.440, 1.5],
  [HIT.ringDown + 1.8, [D2_LOW_W[0] + 60, D2_LOW_W[1] + 40],  0.480, 1.5],
  // Silence 1: glide up-right to Hurricane MODIS plate (PLATE-03)
  [HIT.hurrHold,   P3_EYE_W,                     0.315,  3.2],
  [HIT.hurrHold + 1.4, [P3_EYE_W[0] + 80, P3_EYE_W[1] + 60], 0.325, 3.2],
  // Glide swiftly down onto NOAA Marine Downburst negative (PLATE-04)
  [HIT.drop2,      [L2W[0] - 60, L2W[1] - 40],   0.310, -0.8],
  [HIT.dive2,      L2W,                          0.325, -1.2],
  // Signature push through the lens into the marine downburst photograph space
  [HIT.enter,      L2W,                          1.450, -1.2],
  [HIT.rise2,      L2W,                          1.450, -1.2],
  // Rise out of photograph, lift loupe, glide back toward DOC-01 warning line
  [HIT.lift2,      [L2W[0] - 1100, L2W[1] - 120], 0.285, -0.5],
  [HIT.compare,    D1_WARN_W,                    0.340,  2.4],
  [HIT.pullBack,   D1_WARN_W,                    0.340,  2.4],
  // Pull back smoothly to full backlit light table in brushed-aluminium frame
  [HIT.endCard + 1.2, TABLE_C,                   0.095,  0.0],
  [DUR,            [TABLE_C[0] + 90, TABLE_C[1]], 0.093, 0.0],
];

const camC = track2(CAM.map(k => [k[0], k[1]]));
const camLZ = track(CAM.map(k => [k[0], Math.log(k[2])]));
const camR = track(CAM.map(k => [k[0], k[3]]));
const camAt = t => ({ c: camC(t), z: Math.exp(camLZ(t)), th: camR(t) * Math.PI / 180 });
function w2s(w, cam) {
  const d = rot([(w[0] - cam.c[0]) * cam.z, (w[1] - cam.c[1]) * cam.z], cam.th);
  return [W / 2 + d[0], H / 2 + d[1]];
}

// ---------------- the three loupe states (D0 opening lift, D1 bulletin, D2 downburst) ----------------
const phys = (t, lw) => ({ S: camAt(t).z * MAG, ic: lw });
function dive(lw, tDrop, tLift, keysS, keysC) {
  const s0 = phys(Math.max(0, tDrop), lw), s1 = phys(tLift, lw);
  const sKeys = tDrop < 0 ? [...keysS, [tLift, s1.S]] : [[tDrop, s0.S], ...keysS, [tLift, s1.S]];
  const cKeys = tDrop < 0 ? [...keysC, [tLift, lw]] : [[tDrop, lw], ...keysC, [tLift, lw]];
  return { lw, tDrop, tLift, S: track(sKeys), C: track2(cKeys) };
}

// D0: Opening loupe ALREADY resting on Porticello / Lipari Sea (already positive!), lifts at HIT.lift0 (2.40 s)
const D0 = dive(L0W, -1.0, HIT.lift0,
  [[0.0, 0.275 * MAG], [HIT.lift0 - 0.1, 0.270 * MAG]],
  [[0.0, L0W], [HIT.lift0 - 0.1, L0W]]);

// D1: MetArea III Bulletin — push inside, track slowly down Sea -> Thunderstorms -> Beaufort Force 3-5
const D1 = dive(L1W, HIT.drop1, HIT.lift1,
  [
    [HIT.dive1,       0.775],
    [HIT.dive1 + 1.2, 0.415],
    [HIT.lineStorm,   0.425],
    [HIT.lineWind,    0.465],
    [HIT.pullCast + 0.6, 0.495],
    [HIT.rise1,       0.505],
  ],
  [
    [HIT.dive1,       L1W],
    [HIT.dive1 + 1.2, toW(IT.doc1, [1320, 860])],
    [HIT.lineStorm,   toW(IT.doc1, [1350, 990])],
    [HIT.lineWind,    toW(IT.doc1, [1460, 1140])],
    [HIT.pullCast + 0.6, toW(IT.doc1, [1600, 1125])],
    [HIT.rise1,       toW(IT.doc1, [1600, 1125])],
  ]);

// D2: Signature dive into NOAA marine convective downburst plate (PLATE-04)
// Inside full frame: S = 0.435 -> 0.465 (1.22 -> 1.30 screen px per scan px, razor sharp, zero edge bleed)
const P4_C0 = toW(IT.p4, [905, 575]);
const P4_C1 = toW(IT.p4, [880, 590]);
const P4_C2 = toW(IT.p4, [895, 610]);
const D2 = dive(L2W, HIT.drop2, HIT.lift2,
  [
    [HIT.dive2,     0.81],
    [HIT.enter,     0.435],
    [HIT.vecImpact, 0.450],
    [HIT.vecJet + 2.0, 0.465],
    [HIT.rise2,     0.470],
  ],
  [
    [HIT.dive2,     L2W],
    [HIT.enter,     P4_C0],
    [HIT.vecImpact, P4_C1],
    [HIT.vecJet + 2.0, P4_C2],
    [HIT.rise2,     P4_C2],
  ]);

const DIVES = [D0, D1, D2];

function shot(t) {
  const cam = camAt(t);
  let dv = null;
  for (const d of DIVES) if (t >= d.tDrop - 0.45 && t <= d.tLift + 0.45) dv = d;
  const st = {
    cam, t, on: 0, A: 0, lift: 1, ls: [0, 0], R: 0, S: 1, ic: [0, 0],
    k: 0.16, mode: 0, enter: 0, sh: [0, 0], dz: 0, dev: 0, jet: 0, dive: dv,
  };
  if (dv) {
    const inn = dv.tDrop < 0 ? 1.0 : seg(t, dv.tDrop - 0.42, dv.tDrop);
    const out = seg(t, dv.tLift, dv.tLift + 0.42);
    st.on = 1;
    st.A = eo(inn) * (1 - ss(out));
    st.lift = 1 + 0.35 * (1 - eo(inn)) + 0.35 * eo(out);
    st.ls = w2s(dv.lw, cam);
    st.R = LENS_RW * cam.z * st.lift;
    const tt = clamp(t, Math.max(0, dv.tDrop), dv.tLift);
    st.S = dv.S(tt) * (t < dv.tDrop ? st.lift : 1);
    st.ic = dv.C(tt);
    if ((dv.tDrop >= 0 && t < dv.tDrop) || t > dv.tLift) st.S = cam.z * MAG * st.lift;
  }
  if (dv === D0) {
    st.dev = 1.3; // already developed positive over Porticello at opening
    st.k = 0.16;
  }
  if (dv === D1) {
    st.k = 0.16 * (1 - ss(seg(t, HIT.dive1 + 0.25, HIT.dive1 + 1.1))) + 0.16 * ss(seg(t, HIT.rise1 + 0.3, HIT.lift1));
  }
  if (dv === D2) {
    st.mode = 1;
    st.k = 0.16 * (1 - ss(seg(t, HIT.dive2 + 0.35, HIT.enter - 0.1))) + 0.16 * ss(seg(t, HIT.rise2 + 0.3, HIT.lift2));
    st.enter = ss(seg(t, HIT.dive2 + 0.45, HIT.enter)) * (1 - ss(seg(t, HIT.rise2, HIT.rise2 + 0.95)));
    const p = ss(seg(t, HIT.enter - 0.2, HIT.rise2 + 0.3));
    st.sh = [-68 * p, -32 * p];
    st.dz = 0.32 * p;
    st.dev = t < HIT.develop ? 0 : (t < HIT.develop + 1.05 ? 1.28 * eio(seg(t, HIT.develop, HIT.develop + 1.0)) : 1.3);
    st.jet = ss(seg(t, HIT.vecJet, HIT.vecJet + 1.4)) * (1 - ss(seg(t, HIT.rise2, HIT.rise2 + 0.6)));
  }
  return st;
}

// Forward world -> screen mapping inside the lens (parallax included for photograph space)
function int2s(w, n, st, nf) {
  const dn = n - nf, sc = 1 + st.dz * st.enter * dn;
  const q = [
    ((w[0] - st.ic[0]) * sc + st.sh[0] * st.enter * dn) * st.S,
    ((w[1] - st.ic[1]) * sc + st.sh[1] * st.enter * dn) * st.S,
  ];
  const r = rot(q, st.cam.th);
  return [st.ls[0] + r[0], st.ls[1] + r[1]];
}
const n4tex = p => clamp((p[1] - P4_HZ) / (1128 - P4_HZ), 0, 1);

// ---------------- WebGL2 shader ----------------
const cv = document.getElementById('gl');
const gl = NOGL ? null : cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
const ov = document.getElementById('ov').getContext('2d');

const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

const FS = `#version 300 es
precision highp float;
uniform sampler2D tD1, tD2, tP1, tP1m, tP3, tP3m, tP4, tP4m;
uniform vec4 uD1, uD2, uP1, uP3, uP4;
uniform vec2 uCam; uniform float uZ, uRot, uT, uLight;
uniform vec2 uLensC; uniform float uLensR, uLensOn, uLensA, uLift;
uniform vec2 uIntC; uniform float uS, uK, uDev, uEnter, uDz, uMode, uJet;
uniform vec2 uSh;
uniform vec4 uD1Lit; uniform float uD1Dim;
uniform vec2 uD2Lit; uniform float uD2Dim, uSceneDim;
out vec4 o;

const float NF4 = ${NF4.toFixed(4)};

float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y);
}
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
  float ex = smoothstep(b.x - 28., b.x + 12., px.x) * (1. - smoothstep(mix(b.x, b.z, p) - 12., mix(b.x, b.z, p) + 38., px.x));
  float ey = smoothstep(b.y - fe, b.y + fe*0.35, px.y) * (1. - smoothstep(b.w - fe*0.35, b.w + fe, px.y));
  return ex * ey * step(0.001, p);
}

vec3 lightTable(vec2 w){
  vec2 lo = vec2(-8300., -4350.), hi = vec2(10300., 5150.);
  vec2 d = min(w - lo, hi - w); float e = min(d.x, d.y);
  vec2 cd = (w - vec2(1000., 400.)) / vec2(13500., 8800.);
  float L = (1. - 0.13*dot(cd, cd)) + (vn(w*0.015) - 0.5)*0.010 + (vn(w*0.0022) - 0.5)*0.012;
  vec3 lit = vec3(0.968, 0.976, 0.986)*L*uLight + vec3(0.036, 0.039, 0.044)*(1. - uLight);
  vec3 frame = vec3(0.32, 0.33, 0.345) + 0.05*vn(vec2(w.x*0.002, w.y*0.4)) - 0.14*smoothstep(0., 260., e + 260.);
  vec3 desk = vec3(0.052, 0.055, 0.060) + 0.012*vn(w*0.003);
  return e > 0. ? lit : (e > -260. ? frame : desk);
}

vec3 paper(vec3 L, vec3 tex, float lit, float dim){
  vec3 base = L * tex * 1.02 + vec3(0.018)*(1. - uLight);
  vec3 ink = L * pow(tex, vec3(1.55)) * 1.15;
  return mix(base * mix(1., 0.60, dim), ink, lit);
}

vec3 negative(vec3 L, float pos, float m, float dev, vec3 col, vec2 lv){
  float T = 0.035 + 0.90*pow(clamp(1. - pos, 0., 1.), 1.25);
  vec3 neg = L*T*vec3(0.98, 0.935, 0.855);
  float pc = clamp((pos - lv.x)/(lv.y - lv.x), 0., 1.);
  pc = pow(pc, 1.08);
  pc = pc*pc*(3. - 2.*pc)*0.55 + pc*0.45;
  vec3 posc = mix(vec3(0.048, 0.046, 0.044), vec3(0.985, 0.982, 0.972), pc) * (0.28 + 0.72*uLight);
  return mix(col, mix(neg, posc, dev), m);
}

float nP4(vec2 w){
  vec2 sz = vec2(textureSize(tP4, 0));
  vec2 px = itemUV(uP4, tP4, w) * sz;
  return clamp((px.y - ${P4_HZ}.) / ${1128 - P4_HZ}., 0., 1.);
}

vec2 parallaxP4(vec2 pf){
  vec2 d = pf - uIntC, p = pf;
  for (int i = 0; i < 4; i++) {
    float n = nP4(p) - NF4;
    p = uIntC + (d - uSh * uEnter * n) / (1. + uDz * uEnter * n);
  }
  return p;
}

float speck(vec2 p, float cell, float thr){
  vec2 g = floor(p/cell), f = p/cell - g;
  if (h21(g) < thr) return 0.;
  vec2 c = vec2(.2) + .6*vec2(h21(g+3.1), h21(g+7.7));
  float r = .05 + .11*h21(g+1.3);
  return smoothstep(r, r*.35, length(f - c));
}

vec3 scene(vec2 w, bool interior, float dev, float fp){
  vec3 L = lightTable(w), col = L;

  // DOC-01: MetArea III Marine Weather Bulletin
  vec2 u = itemUV(uD1, tD1, w);
  if (inside(u)){
    vec2 px = u * vec2(textureSize(tD1, 0));
    float lit = max(
      max(band(px, vec4(${D1_SEA.join('.,')}.), uD1Lit.x, 16.),
          band(px, vec4(${D1_STORM.join('.,')}.), uD1Lit.y, 16.)),
      max(band(px, vec4(${D1_WIND.join('.,')}.), uD1Lit.z, 16.),
          band(px, vec4(${D1_WARN.join('.,')}.), uD1Lit.w, 16.))
    );
    col = paper(L, tg(tD1, u, fp/uD1.w).rgb, lit, uD1Dim);
  }

  // DOC-02: MAIB Meteorological Analysis Excerpt Slip
  u = itemUV(uD2, tD2, w);
  if (inside(u)){
    vec2 px = u * vec2(textureSize(tD2, 0));
    float lit = max(
      band(px, vec4(${D2_ACC.join('.,')}.), uD2Lit.x, 16.),
      band(px, vec4(${D2_DOWN.join('.,')}.), uD2Lit.y, 16.)
    );
    col = paper(L, tg(tD2, u, fp/uD2.w).rgb, lit, uD2Dim);
  }

  // PLATE-01: NASA MODIS Tyrrhenian & Lipari Sea (glass negative -> positive under opening loupe)
  u = itemUV(uP1, tP1, w);
  if (inside(u)){
    col = negative(L, tg(tP1, u, fp/uP1.w).r, tg(tP1m, u, fp/uP1.w).r, interior ? dev : 0., col, vec2(0.04, 0.96));
  }

  // PLATE-03: NASA MODIS Hurricane Beryl (glass negative comparison plate)
  u = itemUV(uP3, tP3, w);
  if (inside(u)){
    col = negative(L, tg(tP3, u, fp/uP3.w).r, tg(tP3m, u, fp/uP3.w).r, interior ? dev : 0., col, vec2(0.04, 0.97));
  }

  // PLATE-04: NOAA WEA02191 Marine Downburst Rain Shaft (with 2.5D sea-surface parallax & outflow spray)
  vec2 w4 = (interior && uMode > 0.5) ? parallaxP4(w) : w;
  u = itemUV(uP4, tP4, w4);
  if (inside(u)){
    float pos = tg(tP4, u, fp/uP4.w).r;
    float m = tg(tP4m, u, fp/uP4.w).r;
    if (interior && uMode > 0.5 && uEnter > 0.01){
      vec2 px = u * vec2(textureSize(tP4, 0));
      float n = clamp((px.y - ${P4_HZ}.) / ${1128 - P4_HZ}., 0., 1.);
      // subtle atmospheric rain-shaft curtain shimmer & horizontal sea-spray outflow mist
      float dx = px.x - ${P4_IMPACT[0]}.;
      float dir = sign(dx + 0.001);
      float jetBand = exp(-pow((px.y - 785.) / 75., 2.)) * smoothstep(35., 180., abs(dx));
      float mist = vn(vec2(px.x * 0.012 - dir * uT * 2.1, px.y * 0.025)) * vn(vec2(px.x * 0.005 - dir * uT * 1.1, px.y * 0.01 + 4.));
      pos += uJet * 0.14 * (mist - 0.18) * jetBand;
      // subtle downward rain-curtain streaks inside the shaft
      float shaftMask = exp(-pow((px.x - 675.) / 140., 2.)) * smoothstep(340., 460., px.y) * (1. - smoothstep(740., 830., px.y));
      float rain = vn(vec2(px.x * 0.045, px.y * 0.010 - uT * 2.8));
      pos -= uEnter * 0.055 * (rain - 0.35) * shaftMask;
      // water surface shimmer below horizon
      float seaShimmer = vn(px * vec2(0.006, 0.018) + vec2(uT * 0.25, 0.));
      pos += uEnter * 0.025 * (seaShimmer - 0.5) * smoothstep(0., 0.12, n) * (1. - n * 0.6);
      pos = clamp(pos, 0., 1.);
    }
    col = negative(L, pos, m, interior ? dev : 0., col, vec2(0.05, 0.96));
  }

  // fine dust fixed to the backlit glass table
  float dd = speck(w, 72., 0.955)*0.48 + speck(w + 31., 20., 0.975)*0.32;
  col *= 1. - dd*(interior ? (1. - uEnter) : 0.78)*0.55;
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
    vec3 under = table * (1. - 0.22*(uLift - 1.)/0.35*uLensA*smoothstep(1.55, 1.05, sr));
    vec3 lc;
    if (rho < 1.0){
      float dev = uDev >= 1.25 ? 1. : 1. - smoothstep(uDev - 0.14, uDev, rho);
      vec3 c3;
      for (int i = 0; i < 3; i++){
        float k = uK*(1. + float(i - 1)*0.10);
        vec2 q = dl / (1. + k*rho*rho) * (1. - float(i - 1)*0.004*uK/0.16);
        vec2 wi = uIntC + rot(q, -uRot) / uS;
        c3[i] = scene(wi, true, dev, 1. / uS)[i];
      }
      lc = c3;
      // warm luminous develop front ring
      float front = (uDev > 0.01 && uDev < 1.15) ? exp(-pow((rho - uDev)/0.022, 2.)) : 0.;
      lc += vec3(1.0, 0.56, 0.28)*0.24*front*smoothstep(0.05, 0.35, uDev);
      lc *= 1. - 0.28*smoothstep(0.78, 1.0, rho)*(1. - uEnter);
      // subtle optical glass specular highlights
      vec2 hp = dl/uLensR - vec2(-0.38, -0.46); lc += vec3(0.055)*exp(-dot(hp, hp)*7.)*(1. - uEnter);
      vec2 hp2 = dl/uLensR - vec2(0.42, 0.50); lc += vec3(0.024)*exp(-dot(hp2, hp2)*14.)*(1. - uEnter);
      lc *= 1. - uSceneDim;
    } else if (rho < 1.065){
      // bevelled anodized black housing ring
      float u = (rho - 1.0)/0.065; vec2 nd = dl / max(r, 1.);
      float lit = max(0., dot(nd, normalize(vec2(-0.55, -0.83))));
      float bev = exp(-pow((u - 0.18)/0.09, 2.))*0.9 + exp(-pow((u - 0.85)/0.07, 2.))*0.5;
      lc = vec3(0.040, 0.042, 0.046) + vec3(0.62, 0.64, 0.66)*pow(lit, 5.)*bev + 0.05*bev + vn(vec2(atan(dl.y, dl.x)*180., u*4.))*0.02;
    } else if (rho < 1.30){
      // clear acrylic skirt refracting the backlit table & glowing at its foot
      float u = (rho - 1.065)/0.235;
      vec2 s2 = uLensC + dl*(0.955 + 0.045*u);
      vec2 w2 = uCam + rot(s2 - vec2(960., 540.), -uRot) / uZ;
      lc = scene(w2, false, 0., 1. / uZ)*0.93 + 0.035*uLight;
      lc *= 1. - 0.45*exp(-pow(u/0.05, 2.));
      lc += vec3(0.20, 0.21, 0.22)*exp(-pow((u - 0.93)/0.035, 2.))*uLight;
      lc *= 1. - 0.25*exp(-pow((u - 1.0)/0.015, 2.));
    } else {
      lc = under * (1. - (0.07*exp(-pow((rho - 1.31)/0.05, 2.)) + 0.03*exp(-pow((rho - 1.3)/0.25, 2.)))*(2. - uLift));
    }
    col = mix(under, lc, uLensA);
  } else {
    col *= 1. - uSceneDim;
  }

  vec2 sv = (s - vec2(960., 540.)) / vec2(1100., 760.);
  col *= 1. - 0.10*dot(sv, sv);
  float g = h21(s + fract(uT*24.*0.6180339)*vec2(311.7, 217.3)) - 0.5;
  col += g*(0.016 + 0.014*uEnter);
  o = vec4(clamp(col, 0., 1.), 1.);
}`;

let prog = null;
const U = n => prog ? gl.getUniformLocation(prog, n) : null;
if (gl) {
  function shd(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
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
}

function tex(unit, src, mip = true) {
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const ext = gl.getExtension('EXT_texture_filter_anisotropic');
  if (mip && ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  return t;
}
const img = src => new Promise((res, rej) => {
  const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('missing ' + src)); i.src = src;
});
const itU = it => [it.c[0], it.c[1], it.r * Math.PI / 180, it.k];

// ---------------- 2D overlay helpers & text registry ----------------
let TXT = [];
function text(c, id, s, x, y, font, color, opt = {}) {
  c.font = font; c.fillStyle = color; c.textBaseline = opt.base || 'alphabetic'; c.textAlign = opt.align || 'left';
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
  right ? c.rect(x + w * (1 - k), y, w * k, h) : c.rect(x, y, w * k, h);
  c.clip();
}
function ring(c, p, r, k, lw = 2.2, col = ORANGE) {
  c.strokeStyle = col; c.lineWidth = lw;
  c.beginPath(); c.arc(p[0], p[1], r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); c.stroke();
}
function dot(c, p, r = 3.2, col = ORANGE) {
  c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1], r, 0, Math.PI * 2); c.fill();
}
function plate(c, x, y, w, h, a = 1.0) {
  c.fillStyle = `rgba(14,15,17,${0.78 * a})`;
  c.beginPath(); c.roundRect(x, y, w, h, 3); c.fill();
}
function arrowHead(c, p, ang, sz = 11, col = ORANGE) {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(p[0], p[1]);
  c.lineTo(p[0] - sz * Math.cos(ang - 0.42), p[1] - sz * Math.sin(ang - 0.42));
  c.lineTo(p[0] - sz * Math.cos(ang + 0.42), p[1] - sz * Math.sin(ang + 0.42));
  c.closePath(); c.fill();
}

const sweep = (t, t0, dur = 1.1) => eio(seg(t, t0, t0 + dur));

// ---------------- subtitles (single-language English, Style §4) ----------------
let CUES = [];
function subtitles(c, t) {
  if (NOSUBS) return;
  for (const q of CUES) {
    if (t < q.t0 || t >= q.t1) continue;
    const a = Math.min(seg(t, q.t0, q.t0 + 0.12), 1 - seg(t, q.t1 - 0.12, q.t1));
    c.save(); c.globalAlpha = a;
    c.font = '500 32px PS';
    const we = c.measureText(q.en).width;
    const wm = we + 56, x0 = (W - wm) / 2, y0 = 964, hh = 64;
    plate(c, x0, y0, wm, hh, 1.05);
    c.fillStyle = ORANGE; c.fillRect(x0, y0, 3, hh);
    text(c, null, q.en, W / 2, y0 + 42, '500 32px PS', 'rgba(250,250,247,0.98)', { align: 'center' });
    c.restore();
  }
}

// ---------------- world-anchored archive tags ----------------
const TAGS = [
  { it: IT.doc1, at: [0, -140], t0: 3.4,  no: '01', name: 'METAREA III BULLETIN', id2: 'MAIB 22/2026 · 18 AUG 2024' },
  { it: IT.p1,   at: [0, -140], t0: 0.4,  no: '02', name: 'LIPARI SEA / SICILY',  id2: 'NASA-MODIS-2020-07-01' },
  { it: IT.doc2, at: [0, -130], t0: 21.8, no: '03', name: 'MAIB MET. ANALYSIS',   id2: 'UK MAIB REPORT 22/2026' },
  { it: IT.p3,   at: [0, -140], t0: 34.8, no: '04', name: 'SYNOPTIC HURRICANE',   id2: 'NASA-MODIS-2024-07-02' },
  { it: IT.p4,   at: [0, -140], t0: 37.4, no: '05', name: 'MARINE RAIN SHAFT',    id2: 'NOAA-WEA02191' },
];
function tableTags(c, t, st) {
  const cam = st.cam;
  for (const g of TAGS) {
    const a = eo(seg(t, g.t0, g.t0 + 0.55)) * (1 - seg(t, HIT.index + 0.15, HIT.index + 0.65));
    if (a <= 0) continue;
    const p = w2s(toW(g.it, [0, 0]).map((v, i) => v + rot(g.at, g.it.r * Math.PI / 180)[i]), cam);
    c.save(); c.translate(p[0], p[1]); c.rotate(cam.th + g.it.r * Math.PI / 180);
    const sc = clamp(cam.z / 0.30, 0.42, 1.5); c.scale(sc, sc); c.globalAlpha = a;
    text(c, null, g.no, 0, 0, '500 22px PM', ORANGE);
    text(c, null, g.name, 40, 0, '500 20px PS', INK);
    text(c, null, g.id2, 40 + c.measureText(g.name).width + 16, 0, '400 17px PM', 'rgba(21,23,26,0.68)');
    c.restore();
  }
}

// ---------------- Signature Marine Downburst Physics Overlays (inside D2) ----------------
function downburstOverlays(c, t, st) {
  const p4w = p => toW(IT.p4, p);
  const sp = p => int2s(p4w(p), n4tex(p), st, NF4);
  const fade = 1 - seg(t, HIT.rise2, HIT.rise2 + 0.45);
  if (fade <= 0) return;

  c.save();
  c.globalAlpha = fade;

  // STAGE 01: Vertical Plunge — rain-cooled air plunges vertically out of storm cell (41.20 s)
  const k1 = seg(t, HIT.vecPlunge, HIT.vecPlunge + 1.4);
  if (k1 > 0) {
    const shafts = [598, 678, 756];
    for (let i = 0; i < shafts.length; i++) {
      const ki = eo(seg(t, HIT.vecPlunge + i * 0.14, HIT.vecPlunge + 1.05 + i * 0.14));
      if (ki <= 0) continue;
      const x = shafts[i];
      const y0 = 335, y1 = lerp(y0 + 30, 748, ki);
      const a = sp([x, y0]), b = sp([x, y1]);
      c.strokeStyle = ORANGE; c.lineWidth = i === 1 ? 3.2 : 2.3;
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      arrowHead(c, b, ang, i === 1 ? 13 : 10, ORANGE);

      // Animated flowing pulse bead descending inside the rain shaft
      if (ki > 0.7) {
        const ph = ((t * 0.85 + i * 0.33) % 1);
        const py = lerp(y0 + 20, 735, ph);
        const pp = sp([x, py]);
        c.save(); c.globalAlpha = fade * Math.sin(ph * Math.PI) * 0.9;
        dot(c, pp, 4.2, '#fff4ee');
        c.restore();
      }
    }
    // Stage 01 archival plate (top-left, clear of rain shaft)
    const c1 = eo(seg(t, HIT.vecPlunge + 0.25, HIT.vecPlunge + 0.75));
    if (c1 > 0) {
      c.save(); c.globalAlpha = fade * c1;
      const x0 = 64, y0 = 76;
      wipe(c, x0 - 4, y0 - 4, 490, 128, c1);
      plate(c, x0, y0, 470, 118, 1.05);
      c.fillStyle = ORANGE; c.fillRect(x0, y0, 3, 118);
      text(c, 'db-01a', '01  VERTICAL PLUNGE', x0 + 20, y0 + 36, '500 21px PM', ORANGE);
      text(c, 'db-01b', 'Rain-cooled air drops vertically', x0 + 20, y0 + 70, '500 23px PS', PAPER);
      text(c, 'db-01c', 'out of a localized storm cell', x0 + 20, y0 + 98, '400 21px PS', 'rgba(235,235,230,0.82)');
      c.restore();
    }
  }

  // STAGE 02: Sea-Surface Impact — slams into the water at (678, 795) (44.40 s)
  const k2 = seg(t, HIT.vecImpact, HIT.vecImpact + 0.85);
  if (k2 > 0) {
    const imp = sp(P4_IMPACT);
    const rx = 128 * eo(k2), ry = 28 * eo(k2);
    c.strokeStyle = ORANGE; c.lineWidth = 2.8;
    c.beginPath(); c.ellipse(imp[0], imp[1], rx, ry, 0, 0, Math.PI * 2); c.stroke();
    dot(c, imp, 5.5, ORANGE);
    // Pulsing concentric shock wave ring
    const pw = ((t - HIT.vecImpact) * 0.55) % 1;
    c.save(); c.globalAlpha = fade * (1 - pw) * 0.72;
    c.strokeStyle = ORANGE; c.lineWidth = 2;
    c.beginPath(); c.ellipse(imp[0], imp[1], rx * (0.45 + pw * 1.15), ry * (0.45 + pw * 1.15), 0, 0, Math.PI * 2); c.stroke();
    c.restore();

    const c2 = eo(seg(t, HIT.vecImpact + 0.15, HIT.vecImpact + 0.65));
    if (c2 > 0) {
      c.save(); c.globalAlpha = fade * c2;
      const x0 = 64, y0 = 216;
      wipe(c, x0 - 4, y0 - 4, 490, 108, c2);
      plate(c, x0, y0, 470, 96, 1.05);
      c.fillStyle = ORANGE; c.fillRect(x0, y0, 3, 96);
      text(c, 'db-02a', '02  SEA-SURFACE IMPACT', x0 + 20, y0 + 36, '500 21px PM', ORANGE);
      text(c, 'db-02b', 'Downdraft slams into the water', x0 + 20, y0 + 72, '500 23px PS', PAPER);
      c.restore();
    }
  }

  // STAGE 03: Horizontal Outflow Jet — explodes outward in tight horizontal jet (46.00 s)
  const k3 = seg(t, HIT.vecJet, HIT.vecJet + 1.35);
  if (k3 > 0) {
    const drawOutflow = (dir, reach, yBase, curlH, lw) => {
      const N = 28;
      const pts = [];
      for (let i = 0; i <= N; i++) {
        const u = (i / N) * eo(k3);
        const px = P4_IMPACT[0] + dir * (28 + reach * u);
        // tight horizontal skim just above sea surface, curling upward at the gust-front leading edge
        const py = yBase - Math.pow(Math.max(0, u - 0.68) / 0.32, 2.2) * curlH + Math.sin(u * Math.PI) * 8;
        pts.push(sp([px, py]));
      }
      c.strokeStyle = ORANGE; c.lineWidth = lw;
      c.beginPath();
      pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
      c.stroke();
      if (pts.length >= 2) {
        const pA = pts[pts.length - 2], pB = pts[pts.length - 1];
        arrowHead(c, pB, Math.atan2(pB[1] - pA[1], pB[0] - pA[0]), lw > 2.8 ? 13 : 10, ORANGE);
      }
      // animated wind-jet chevron pulses racing outward along the streamline
      if (k3 > 0.65) {
        for (let m = 0; m < 2; m++) {
          const ph = ((t * 0.95 + m * 0.5) % 1);
          const idx = clamp(Math.floor(ph * (pts.length - 2)), 0, pts.length - 2);
          const p0 = pts[idx], p1 = pts[idx + 1];
          c.save(); c.globalAlpha = fade * Math.sin(ph * Math.PI) * 0.95;
          arrowHead(c, p1, Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), 9, '#fff5ee');
          c.restore();
        }
      }
    };
    drawOutflow( 1, 660, 792, 68, 3.4);
    drawOutflow( 1, 560, 756, 48, 2.2);
    drawOutflow(-1, 470, 792, 62, 3.4);
    drawOutflow(-1, 390, 756, 44, 2.2);

    // Stage 03 archival reading card (top-right, over dark thunderhead sky)
    const c3 = eo(seg(t, HIT.vecJet + 0.25, HIT.vecJet + 0.8));
    if (c3 > 0) {
      c.save(); c.globalAlpha = fade * c3;
      const x0 = 1320, y0 = 76;
      wipe(c, x0 - 4, y0 - 4, 550, 186, c3);
      plate(c, x0, y0, 536, 174, 1.08);
      c.fillStyle = ORANGE; c.fillRect(x0, y0, 3, 174);
      text(c, 'db-03a', '03  HORIZONTAL OUTFLOW JET', x0 + 22, y0 + 38, '500 21px PM', ORANGE);
      text(c, 'db-03b', 'Explodes outward at hurricane speed', x0 + 22, y0 + 78, '500 25px PS', PAPER);
      text(c, 'db-03c', 'Tight, localized surface jet across the sea', x0 + 22, y0 + 114, '400 21px PS', 'rgba(235,235,230,0.84)');
      text(c, 'db-03d', 'CONVECTIVE DOWNBURST MECHANISM · SCHEMATIC', x0 + 22, y0 + 150, '400 16px PM', 'rgba(255,160,120,0.85)');
      c.restore();
    }
  }

  // Archival source & schematic disclosure bar (lower left, clear of subtitle strip)
  const ca = eo(seg(t, HIT.enter + 0.3, HIT.enter + 0.9));
  if (ca > 0) {
    c.save(); c.globalAlpha = fade * ca;
    plate(c, 64, 868, 760, 44, 0.95);
    text(c, 'db-src', 'ARCHIVAL PLATE · NOAA PHOTO LIBRARY WEA02191 · PHYSICS OVERLAY SCHEMATIC', 82, 897, '400 16px PM', 'rgba(246,246,242,0.84)', { pass: true });
    c.restore();
  }

  c.restore();
}

// ---------------- Side-by-side Verdict Cards (Two records held side by side) ----------------
let DOC1_IMG = null;
function compareCards(c, t) {
  const a = eo(seg(t, HIT.compare - 0.1, HIT.compare + 0.45)) * (1 - seg(t, HIT.pullBack + 0.1, HIT.pullBack + 0.55));
  if (a <= 0) return;
  c.save(); c.globalAlpha = a;
  const y0 = 264, cw = 740, ch = 396, x1 = 190, x2 = 990;

  // Left card: MetArea III General Forecast (with real scan crop of DOC-01 wind line)
  plate(c, x1, y0, cw, ch, 1.22);
  c.fillStyle = 'rgba(246,246,242,0.32)'; c.fillRect(x1, y0, cw, 3);
  text(c, 'c1a', 'METAREA III FORECAST · 18 AUG 2024', x1 + 32, y0 + 48, '500 22px PM', 'rgba(246,246,242,0.86)');
  if (DOC1_IMG) {
    // Real crop of the Beaufort force line from DOC-01
    c.drawImage(DOC1_IMG, 290, 1108, 2390, 110, x1 + 32, y0 + 74, cw - 64, Math.round((cw - 64) * 110 / 2390));
  }
  text(c, 'c1b', 'FORCE 3–5', x1 + 32, y0 + 242, '600 84px PM', 'rgba(250,250,247,0.98)');
  text(c, 'c1c', 'NW BREEZE · GUSTS TO FORCE 6', x1 + 32, y0 + 294, '500 26px PS', 'rgba(242,242,238,0.92)');
  text(c, 'c1d', 'Thunderstorms · Smooth to slight sea · Broadly accurate', x1 + 32, y0 + 336, '400 21px PS', 'rgba(232,232,226,0.82)');
  text(c, 'c1e', 'UK MAIB REPORT NO. 22/2026', x1 + 32, y0 + 372, '400 17px PM', 'rgba(225,225,220,0.62)', { pass: true });

  // Right card: Lipari Sea Downburst / Severe Wind Warning
  plate(c, x2, y0, cw, ch, 1.22);
  c.fillStyle = ORANGE; c.fillRect(x2, y0, cw, 3);
  text(c, 'c2a', 'LIPARI SEA · DOWNBURST WARNING', x2 + 32, y0 + 48, '500 22px PM', ORANGE);
  if (DOC1_IMG) {
    // Real crop of the warning line from DOC-01
    c.drawImage(DOC1_IMG, 290, 1715, 2230, 105, x2 + 32, y0 + 74, cw - 64, Math.round((cw - 64) * 105 / 2230));
  }
  text(c, 'c2-sub', 'SPECIFIC SEVERE WIND WARNING', x2 + 32, y0 + 162, '400 20px PM', 'rgba(235,235,230,0.78)');

  // Verdict stamp strikes on HIT.verdict (58.80 s)
  const v = seg(t, HIT.verdict, HIT.verdict + 0.32);
  if (v > 0) {
    const kv = eo(v);
    // Crisp signal-orange stamp box landing cleanly
    c.save();
    const sc = lerp(1.06, 1.0, kv);
    c.translate(x2 + 32 + 270, y0 + 244);
    c.scale(sc, sc);
    c.fillStyle = ORANGE;
    c.beginPath(); c.roundRect(-270, -56, 540, 112, 4); c.fill();
    text(c, 'verdict', 'NONE ISSUED', 0, 26, '600 72px PM', '#141518', { align: 'center' });
    c.restore();

    const v2 = eo(seg(t, HIT.verdict + 0.16, HIT.verdict + 0.55));
    if (v2 > 0) {
      c.save(); c.globalAlpha = a * v2;
      text(c, 'c2d', 'No warning issued for Lipari Sea', x2 + 32, y0 + 340, '500 22px PS', 'rgba(250,250,247,0.94)');
      text(c, 'c2e', 'VERIFIED FINDING · UK MAIB REPORT NO. 22/2026', x2 + 32, y0 + 372, '400 17px PM', 'rgba(255,155,115,0.84)', { pass: true });
      c.restore();
    }
  } else {
    text(c, null, '—', x2 + 32, y0 + 258, '500 84px PM', 'rgba(246,246,242,0.35)');
  }
  c.restore();
}

// ---------------- Archive Index & Closing Source Card ----------------
const ROWS = [
  ['01', 'MetArea III Bulletin',   '18 Aug 2024', 'NW F 3–5 · Gusts F6',  'MAIB 22/2026 · Reconstruction', IT.doc1, false],
  ['02', 'Lipari Sea / Porticello','38°05\'N 13°33\'E', 'Smooth to slight', 'NASA-MODIS-2020-07-01',         IT.p1,   false],
  ['03', 'MAIB Met. Analysis',     'Report 22/2026', 'Downburst unpinpointed', 'UK MAIB Finding',            IT.doc2, false],
  ['04', 'Synoptic Hurricane',     'Scale contrast', 'Builds over days',   'NASA-MODIS-2024-07-02',          IT.p3,   false],
  ['05', 'Marine Rain Shaft',      'Outflow physics','Vertical → Hor. jet','NOAA-WEA02191 (Schematic)',      IT.p4,   false],
];

function indexPanel(c, t, st) {
  const x0 = 1090, y0 = 96, rw = 740, rh = 96;
  const pa = eo(seg(t, HIT.index, HIT.index + 0.5));
  if (pa <= 0) return;

  c.save(); c.globalAlpha = pa;
  const arrived = ROWS.reduce((acc, r, i) => acc + eio(seg(t, HIT.index + 0.18 + i * 0.14, HIT.index + 0.62 + i * 0.14)), 0);
  const foot = eo(seg(t, HIT.index + 1.15, HIT.index + 1.65));
  const totalH = 74 + arrived * rh + foot * 76 + 18;
  plate(c, x0 - 28, y0 - 26, rw + 56, totalH, 1.18);
  text(c, 'ix-h', 'ARCHIVE INDEX', x0, y0 + 22, '600 28px PM', PAPER);
  text(c, 'ix-h2', 'UK MAIB REPORT NO. 22/2026 · 5 ITEMS', x0 + 266, y0 + 20, '500 18px PM', ORANGE);
  c.restore();

  ROWS.forEach((r, i) => {
    const t0 = HIT.index + 0.18 + i * 0.14, k = eio(seg(t, t0, t0 + 0.44));
    if (k <= 0) return;
    const from = w2s(toW(r[5], [0, 0]), st.cam);
    const to = [x0, y0 + 68 + i * rh];
    const p = lerp2(from, to, k);
    c.save(); c.globalAlpha = Math.min(1, k * 2);
    c.strokeStyle = 'rgba(250,250,247,0.16)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(x0, to[1] - 20); c.lineTo(x0 + rw, to[1] - 20); c.stroke();
    const done = k >= 1 ? 1 : 0;
    text(c, done ? `ix${i}a` : null, r[0], p[0], p[1] + 14, '500 20px PM', ORANGE);
    text(c, done ? `ix${i}b` : null, r[1], p[0] + 44, p[1] + 14, '500 23px PS', PAPER);
    text(c, done ? `ix${i}c` : null, r[3], p[0] + rw, p[1] + 14, '500 20px PM', 'rgba(250,250,247,0.88)', { align: 'right' });
    text(c, done ? `ix${i}d` : null, `${r[2]}  ·  ${r[4]}`, p[0] + 44, p[1] + 44, '400 16px PM', 'rgba(250,250,247,0.56)', { pass: true });
    c.restore();
  });

  if (foot > 0) {
    const fy = y0 + 68 + ROWS.length * rh;
    c.save(); c.globalAlpha = foot;
    c.fillStyle = 'rgba(255,90,31,0.16)';
    c.beginPath(); c.roundRect(x0 - 8, fy - 12, rw + 16, 60, 3); c.fill();
    c.fillStyle = ORANGE; c.fillRect(x0 - 8, fy - 12, 4, 60);
    text(c, 'ix-warn-a', 'LIPARI SEA DOWNBURST WARNING', x0 + 14, fy + 26, '500 20px PM', PAPER);
    text(c, 'ix-warn-b', 'NONE ISSUED', x0 + rw - 10, fy + 26, '600 24px PM', ORANGE, { align: 'right' });
    c.restore();
  }
}

function endCard(c, t) {
  const k = eo(seg(t, HIT.endCard, HIT.endCard + 0.6));
  if (k <= 0) return;
  const x = 96, y = 708;
  c.save(); c.globalAlpha = k;
  wipe(c, x - 34, y - 94, 920, 290, k);
  plate(c, x - 28, y - 88, 868, 266, 1.20);
  c.fillStyle = ORANGE; c.fillRect(x - 28, y - 88, 4, 266);
  text(c, 'end-a', 'The Unforecast Downburst', x, y - 10, '600 54px SF', PAPER);
  text(c, 'end-b', 'MetArea III & Lipari Sea  ·  August 18, 2024', x, y + 34, '400 25px PS', 'rgba(240,240,236,0.88)');
  c.fillStyle = ORANGE; c.fillRect(x, y + 58, 796, 2);
  text(c, 'end-c', 'SOURCE  ·  UK MAIB REPORT NO. 22/2026', x, y + 100, '500 21px PM', 'rgba(248,248,244,0.90)');
  text(c, 'end-d', 'FORECAST: NW FORCE 3–5 (GUSTS 6)  ·  DOWNBURST WARNING: NONE ISSUED', x, y + 132, '400 17px PM', 'rgba(255,155,115,0.88)', { pass: true });
  text(c, 'end-e', 'Plates: NASA Terra MODIS & NOAA Photo Library (Public Domain)', x, y + 162, '400 15px PM', 'rgba(235,235,230,0.56)', { pass: true });
  c.restore();
}

// ---------------- main 2D overlay pass ----------------
function overlay(t, st) {
  const c = ov; TXT = [];
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, H);
  const cam = st.cam;
  const lensClip = () => {
    if (st.on && st.A > 0.45) {
      c.beginPath(); c.rect(0, 0, W, H);
      c.arc(st.ls[0], st.ls[1], st.R * 1.31, 0, Math.PI * 2, true);
      c.clip('evenodd');
    }
  };

  // ---- TABLE LAYER (clipped outside the loupe) ----
  c.save(); lensClip();
  tableTags(c, t, st);

  // Persistent inspection rings left on the table after each stop
  const ringW = (it, p, r, t0) => {
    const k = eo(seg(t, t0, t0 + 0.45)); if (k <= 0) return;
    const s = w2s(toW(it, p), cam); ring(c, s, r * cam.z * it.k, k, 2.2);
  };
  if (t > HIT.lift1 && t < HIT.index + 0.6) ringW(IT.doc1, D1_BF, 90, HIT.lift1);
  if (t > HIT.ringDown && t < HIT.index + 0.6) ringW(IT.doc2, D2_ANCH, 105, HIT.ringDown);
  if (t > HIT.verdict && t < HIT.index + 0.6) ringW(IT.doc1, D1_NONE, 105, HIT.verdict);

  // Lipari Sea / MetArea III geographic sector callout on PLATE-01 (19.60 - 24.40 s)
  const secA = eo(seg(t, HIT.sectorOn - 0.3, HIT.sectorOn + 0.4)) * (1 - seg(t, HIT.maibAcc + 1.0, HIT.maibAcc + 1.6));
  if (secA > 0) {
    const pPort = w2s(toW(IT.p1, P1_PORT), cam);
    const pLip  = w2s(toW(IT.p1, P1_LIP), cam);
    const c0 = w2s(toW(IT.p1, [1020, 620]), cam), c1 = w2s(toW(IT.p1, [1980, 620]), cam);
    const c2 = w2s(toW(IT.p1, [1980, 1120]), cam), c3 = w2s(toW(IT.p1, [1020, 1120]), cam);
    c.save(); c.globalAlpha = secA;
    c.strokeStyle = ORANGE; c.lineWidth = 2.2; c.setLineDash([10, 7]);
    c.beginPath(); c.moveTo(c0[0], c0[1]); c.lineTo(c1[0], c1[1]); c.lineTo(c2[0], c2[1]); c.lineTo(c3[0], c3[1]); c.closePath(); c.stroke();
    c.setLineDash([]);
    ring(c, pPort, 16, secA, 2.4); dot(c, pPort, 3.8);
    dot(c, pLip, 3.5);
    // Crisp dark plate on right for Lipari Sea geographic context
    plate(c, 1340, 150, 500, 136, 1.05);
    c.fillStyle = ORANGE; c.fillRect(1340, 150, 3, 136);
    text(c, 'geo-a', 'METAREA III  ·  LIPARI SEA', 1362, 188, '500 22px PM', ORANGE);
    text(c, 'geo-b', 'Porticello, Northern Sicily', 1362, 224, '500 25px PS', PAPER);
    text(c, 'geo-c', "38°05.00'N · 013°33.10'E  ·  NASA MODIS", 1362, 258, '400 17px PM', 'rgba(235,235,230,0.75)');
    c.restore();
  }

  // DOC-02 MAIB Analysis Slip underlines + dark caption card (22.60 - 35.00 s)
  const maibA = eo(seg(t, HIT.maibAcc - 0.5, HIT.maibAcc + 0.1)) * (1 - seg(t, HIT.hush1 + 0.2, HIT.hush1 + 0.7));
  if (maibA > 0) {
    c.save(); c.globalAlpha = maibA;
    const drawDoc2Line = (box, t0) => {
      const k = sweep(t, t0, 1.0); if (k <= 0) return;
      const a = w2s(toW(IT.doc2, [box[0], box[3] + 8]), cam);
      const b2 = w2s(toW(IT.doc2, [lerp(box[0], box[2], k), box[3] + 8]), cam);
      c.strokeStyle = ORANGE; c.lineWidth = 2.8;
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b2[0], b2[1]); c.stroke();
    };
    drawDoc2Line(D2_ACC, HIT.maibAcc);
    drawDoc2Line(D2_DOWN, HIT.maibDown);

    // Side callout card held cleanly in open bottom-right paper margin while camera tracks DOC-02
    const x0 = 1368, y0 = 602;
    plate(c, x0, y0, 480, 146, 1.08);
    c.fillStyle = ORANGE; c.fillRect(x0, y0, 3, 146);
    text(c, 'mb-a', 'UK MAIB REPORT NO. 22/2026', x0 + 22, y0 + 38, '500 20px PM', ORANGE);
    text(c, 'mb-b', 'Meteorological Analysis', x0 + 22, y0 + 74, '500 26px PS', PAPER);
    const isDown = seg(t, HIT.maibDown - 0.4, HIT.maibDown + 0.1);
    c.save(); c.globalAlpha = maibA * (1 - isDown);
    text(c, 'mb-c1', 'General pattern: broadly accurate', x0 + 22, y0 + 114, '400 20px PS', 'rgba(236,236,232,0.85)');
    c.restore();
    if (isDown > 0) {
      c.save(); c.globalAlpha = maibA * isDown;
      text(c, 'mb-c2', 'Unpinpointed: convective downburst', x0 + 22, y0 + 114, '500 20px PS', ORANGE);
      c.restore();
    }
    c.restore();
  }

  // PLATE-03 Hurricane scale contrast overlay (34.90 - 38.60 s)
  const hA = eo(seg(t, HIT.hurrHold - 1.1, HIT.hurrHold - 0.5)) * (1 - seg(t, HIT.drop2 - 0.2, HIT.drop2 + 0.2));
  if (hA > 0) {
    const eye = w2s(toW(IT.p3, P3_EYE), cam);
    c.save(); c.globalAlpha = hA;
    c.strokeStyle = ORANGE; c.lineWidth = 2.4; c.setLineDash([12, 8]);
    c.beginPath(); c.arc(eye[0], eye[1], 240 * eo(hA), 0, Math.PI * 2); c.stroke();
    c.setLineDash([]);
    ring(c, eye, 18, hA, 2.2);
    plate(c, 1340, 128, 500, 138, 1.08);
    c.fillStyle = ORANGE; c.fillRect(1340, 128, 3, 138);
    text(c, 'hr-a', 'SYNOPTIC CYCLONE', 1364, 166, '500 20px PM', ORANGE);
    text(c, 'hr-b', 'Hurricane: builds over days', 1364, 204, '500 26px PS', PAPER);
    text(c, 'hr-c', 'NASA MODIS · Regional scale contrast', 1364, 238, '400 17px PM', 'rgba(235,235,230,0.74)', { pass: true });
    c.restore();
  }

  // Crop corners on PLATE-04 as the loupe drops (frame the photograph will open into, clear of subtitle strip)
  const cm = seg(t, HIT.drop2 - 0.45, HIT.drop2 + 0.15) * (1 - seg(t, HIT.dive2 + 0.15, HIT.dive2 + 0.6));
  if (cm > 0) {
    c.save();
    const pA = w2s(toW(IT.p4, [110, 70]), cam), pB = w2s(toW(IT.p4, [1674, 70]), cam);
    const pC = w2s(toW(IT.p4, [1674, 965]), cam), pD = w2s(toW(IT.p4, [110, 965]), cam);
    const corners = [[pA, pB, pD], [pB, pA, pC], [pC, pB, pD], [pD, pA, pC]];
    c.strokeStyle = ORANGE; c.lineWidth = 2.6; c.globalAlpha = Math.min(1, cm * 1.4);
    for (const [o, u, v] of corners) {
      const k = 0.16 * eio(cm);
      c.beginPath();
      c.moveTo(lerp(o[0], u[0], k), lerp(o[1], u[1], k));
      c.lineTo(o[0], o[1]);
      c.lineTo(lerp(o[0], v[0], k), lerp(o[1], v[1], k));
      c.stroke();
    }
    c.restore();
  }
  c.restore(); // end table layer

  // ---- LOUPE READOUTS (screen space, beside the optical housing) ----
  // Opening loupe D0 readout over Porticello (0.00 - 2.55 s)
  if (st.on && st.A > 0.3 && st.dive === D0) {
    const la = eo(seg(t, 0.0, 0.25)) * (1 - ss(seg(t, HIT.lift0 - 0.1, HIT.lift0 + 0.25)));
    if (la > 0) {
      const pPort = int2s(toW(IT.p1, P1_PORT), 0, st, 0);
      c.save(); c.globalAlpha = la;
      ring(c, pPort, 16, 1, 2.4); dot(c, pPort, 3.6);
      const ang = -0.68, r0 = st.R * 1.33, r1 = r0 + 62;
      const a = [st.ls[0] + Math.cos(ang) * r0, st.ls[1] + Math.sin(ang) * r0];
      const b2 = [st.ls[0] + Math.cos(ang) * r1, st.ls[1] + Math.sin(ang) * r1];
      c.strokeStyle = ORANGE; c.lineWidth = 2;
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b2[0], b2[1]); c.lineTo(b2[0] + 44, b2[1]); c.stroke();
      plate(c, b2[0] + 48, b2[1] - 42, 360, 114, 1.05);
      c.fillStyle = ORANGE; c.fillRect(b2[0] + 48, b2[1] - 42, 3, 114);
      text(c, 'op-a', 'PORTICELLO', b2[0] + 66, b2[1] - 8, '500 21px PM', ORANGE);
      text(c, 'op-b', '18 AUG 2024', b2[0] + 66, b2[1] + 24, '500 21px PS', PAPER);
      text(c, 'op-c', "×2.5 · 38°05'N 013°33'E · CALM", b2[0] + 66, b2[1] + 54, '400 16px PM', 'rgba(235,235,230,0.75)', { pass: true });
      c.restore();
    }
  }

  // Dive 2 loupe develop readout (38.45 - 40.50 s)
  if (st.on && st.A > 0.3 && st.dive === D2) {
    const la = seg(t, HIT.drop2 + 0.05, HIT.drop2 + 0.35) * (1 - ss(seg(t, HIT.dive2 + 0.25, HIT.dive2 + 0.65)));
    if (la > 0) {
      const ang = -0.88, r0 = st.R * 1.33, r1 = r0 + 66;
      const a = [st.ls[0] + Math.cos(ang) * r0, st.ls[1] + Math.sin(ang) * r0];
      const b2 = [st.ls[0] + Math.cos(ang) * r1, st.ls[1] + Math.sin(ang) * r1];
      c.save(); c.globalAlpha = la;
      c.strokeStyle = ORANGE; c.lineWidth = 2;
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b2[0], b2[1]); c.lineTo(b2[0] + 42, b2[1]); c.stroke();
      plate(c, b2[0] + 46, b2[1] - 38, 340, 86, 1.05);
      c.fillStyle = ORANGE; c.fillRect(b2[0] + 46, b2[1] - 38, 3, 86);
      text(c, null, '×2.5  ·  NOAA-WEA02191', b2[0] + 64, b2[1] - 6, '500 20px PM', ORANGE);
      const d1 = seg(t, HIT.develop, HIT.develop + 0.35);
      c.globalAlpha = la * (1 - d1); text(c, null, 'GLASS NEGATIVE', b2[0] + 64, b2[1] + 28, '400 19px PM', PAPER);
      c.globalAlpha = la * d1;       text(c, null, 'NEGATIVE → POSITIVE', b2[0] + 64, b2[1] + 28, '500 19px PM', PAPER);
      c.restore();
    }
  }

  // ---- DIVE 1: Inside MetArea III Bulletin (DOC-01), lines light up & reading card lifts out ----
  if (st.dive === D1 && t > HIT.dive1 + 0.9) {
    const lines = [[D1_SEA, HIT.lineSea], [D1_STORM, HIT.lineStorm], [D1_WIND, HIT.lineWind]];
    const fade = 1 - seg(t, HIT.rise1 + 0.05, HIT.rise1 + 0.45);
    c.save(); c.globalAlpha = fade;
    for (const [bx, t0] of lines) {
      const k = sweep(t, t0, 1.1); if (k <= 0) continue;
      const a = int2s(toW(IT.doc1, [bx[0], bx[3] + 8]), 0, st, 0);
      const b2 = int2s(toW(IT.doc1, [lerp(bx[0], bx[2], k), bx[3] + 8]), 0, st, 0);
      c.strokeStyle = ORANGE; c.lineWidth = 3.0;
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b2[0], b2[1]); c.stroke();
    }
    c.restore();
  }

  // Forecast reading card lifted from Beaufort force line (12.80 - 17.60 s)
  const rCast = seg(t, HIT.pullCast, HIT.pullCast + 0.45);
  const outCast = seg(t, HIT.lift1 - 0.1, HIT.lift1 + 0.45);
  if (rCast > 0 && outCast < 1) {
    const pW = toW(IT.doc1, D1_BF);
    const pS = (st.dive === D1 && t < HIT.rise1 + 0.5) ? int2s(pW, 0, st, 0) : w2s(pW, st.cam);
    c.save(); c.globalAlpha = 1 - outCast;
    const rr = (st.dive === D1 && t < HIT.rise1) ? 82 * IT.doc1.k * st.S : 82 * IT.doc1.k * st.cam.z;
    c.save(); c.globalAlpha *= 1 - seg(t, HIT.rise1 + 0.15, HIT.rise1 + 0.55);
    ring(c, pS, Math.max(rr, 22), eo(rCast), 3);
    c.restore();

    const cx = 1280, cy = 308, k = eo(seg(t, HIT.pullCast + 0.12, HIT.pullCast + 0.6));
    c.strokeStyle = ORANGE; c.lineWidth = 2;
    c.beginPath();
    c.moveTo(pS[0] + rr * 0.72, pS[1] - rr * 0.72);
    c.lineTo(lerp(pS[0] + rr * 0.72, cx - 18, k), lerp(pS[1] - rr * 0.72, cy + 120, k));
    c.stroke();

    if (k > 0.25) {
      c.save();
      wipe(c, cx - 22, cy - 10, 620, 260, eo(seg(k, 0.25, 1)));
      plate(c, cx - 18, cy, 588, 224, 1.15);
      c.fillStyle = ORANGE; c.fillRect(cx - 18, cy, 3, 224);
      text(c, 'rc-a', 'METAREA III · LIPARI SEA FORECAST', cx + 10, cy + 38, '500 20px PM', 'rgba(246,246,242,0.84)');
      text(c, 'rc-b', 'F 3–5', cx + 10, cy + 132, '600 88px PM', ORANGE);
      text(c, 'rc-c', 'NW BREEZE', cx + 318, cy + 96, '500 24px PS', PAPER);
      text(c, 'rc-d', 'GUSTS TO F6', cx + 318, cy + 130, '500 24px PM', 'rgba(255,155,115,0.92)');
      text(c, 'rc-e', 'Smooth to slight sea  ·  Thunderstorms', cx + 10, cy + 178, '400 21px PS', 'rgba(235,235,230,0.88)');
      text(c, 'rc-f', 'SOURCE: UK MAIB REPORT NO. 22/2026', cx + 10, cy + 206, '400 15px PM', 'rgba(235,235,230,0.55)', { pass: true });
      c.restore();
    }
    c.restore();
  }

  // ---- DIVE 2: Inside Marine Downburst Photograph Space ----
  if (st.dive === D2 && st.enter > 0.45) {
    downburstOverlays(c, t, st);
  }

  // ---- Side-by-side Verdict Cards, Archive Index, End Card, Subtitles ----
  if (t > HIT.compare - 0.15 && t < HIT.pullBack + 0.65) compareCards(c, t);
  if (t > HIT.index - 0.1) indexPanel(c, t, st);
  if (t > HIT.endCard - 0.1) endCard(c, t);
  subtitles(c, t);
}

// ---------------- sound event list for mixer ----------------
window.EV = [
  { t: HIT.lift0,    type: 'loupe_lift' },
  { t: HIT.drop1,    type: 'loupe_drop' },
  { t: HIT.dive1,    type: 'dive_whoosh' },
  { t: HIT.lineSea,  type: 'paper_sweep' },
  { t: HIT.lineStorm,type: 'paper_sweep' },
  { t: HIT.lineWind, type: 'paper_sweep' },
  { t: HIT.pullCast, type: 'card_tick' },
  { t: HIT.lift1,    type: 'loupe_lift' },
  { t: HIT.sectorOn, type: 'card_tick' },
  { t: HIT.maibAcc,  type: 'paper_sweep' },
  { t: HIT.maibDown, type: 'paper_sweep' },
  { t: HIT.ringDown, type: 'card_tick' },
  { t: HIT.hurrHold, type: 'card_tick' },
  { t: HIT.drop2,    type: 'loupe_drop' },
  { t: HIT.develop,  type: 'develop_swell' },
  { t: HIT.dive2,    type: 'push_riser' },
  { t: HIT.vecPlunge,type: 'plunge_whoosh' },
  { t: HIT.vecImpact,type: 'water_impact' },
  { t: HIT.vecJet,   type: 'jet_blast' },
  { t: HIT.lift2,    type: 'loupe_lift' },
  { t: HIT.verdict,  type: 'verdict_stamp' },
  { t: HIT.dimTable, type: 'relay_click' },
];

// ---------------- uniform update & page contract ----------------
function setU(st, t) {
  if (!gl) return;
  const cam = st.cam;
  gl.uniform2f(U('uCam'), ...cam.c);
  gl.uniform1f(U('uZ'), cam.z);
  gl.uniform1f(U('uRot'), cam.th);
  gl.uniform1f(U('uT'), t);
  // Table stays steadily backlit from opening until gentle switch-off dim at 68.40 - 70.00 s
  const light = 1.0 - 0.72 * ss(seg(t, HIT.dimTable, DUR));
  gl.uniform1f(U('uLight'), light);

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
  gl.uniform1f(U('uJet'), st.jet);
  gl.uniform2f(U('uSh'), ...st.sh);

  gl.uniform4f(
    U('uD1Lit'),
    sweep(t, HIT.lineSea, 1.1),
    sweep(t, HIT.lineStorm, 1.1),
    sweep(t, HIT.lineWind, 1.1),
    sweep(t, HIT.verdict - 0.2, 0.8),
  );
  gl.uniform1f(U('uD1Dim'), ss(seg(t, HIT.dive1 + 0.5, HIT.dive1 + 1.2)) * (1 - ss(seg(t, HIT.lift1, HIT.lift1 + 0.8))));

  gl.uniform2f(U('uD2Lit'), sweep(t, HIT.maibAcc, 1.0), sweep(t, HIT.maibDown, 1.0));
  gl.uniform1f(U('uD2Dim'), ss(seg(t, HIT.maibAcc - 0.4, HIT.maibAcc + 0.3)) * (1 - ss(seg(t, HIT.hush1, HIT.hush1 + 0.6))));

  gl.uniform1f(U('uSceneDim'), 0.42 * ss(seg(t, HIT.compare - 0.25, HIT.compare + 0.35)) * (1 - ss(seg(t, HIT.pullBack, HIT.pullBack + 0.65))));
}

window.DUR = DUR;
window.render = t => {
  const st = shot(t);
  if (gl) {
    gl.viewport(0, 0, W, H);
    setU(st, t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
  }
  overlay(t, st);
};
window.TEXTS = t => { window.render(t); return TXT; };
window.SHOT = t => {
  const s = shot(t);
  return { ls: s.ls, R: s.R, S: s.S, ic: s.ic, z: s.cam.z, c: s.cam.c, on: s.on, A: s.A };
};

async function load() {
  for (const f of ['400 20px PM', '500 20px PM', '600 20px PM', '400 20px PS', '500 20px PS', '600 20px PS', '600 20px SF']) {
    await document.fonts.load(f);
  }
  if (gl) {
    const files = [
      ['tD1',  'doc1_bulletin.jpg'],
      ['tD2',  'doc2_maib.jpg'],
      ['tP1',  'p1_lipari.jpg'],
      ['tP1m', 'p1_lipari_mask.png'],
      ['tP3',  'p3_hurr.jpg'],
      ['tP3m', 'p3_hurr_mask.png'],
      ['tP4',  'p4_downburst.jpg'],
      ['tP4m', 'p4_downburst_mask.png'],
    ];
    const ims = await Promise.all(files.map(([, fn]) => img('assets/tex/' + fn)));
    ims.forEach((im, i) => { tex(i, im); gl.uniform1i(U(files[i][0]), i); });
    DOC1_IMG = ims[0];
    gl.uniform4f(U('uD1'), ...itU(IT.doc1));
    gl.uniform4f(U('uD2'), ...itU(IT.doc2));
    gl.uniform4f(U('uP1'), ...itU(IT.p1));
    gl.uniform4f(U('uP3'), ...itU(IT.p3));
    gl.uniform4f(U('uP4'), ...itU(IT.p4));
  }
  try {
    let r = await fetch('cues.json');
    if (!r.ok) r = await fetch('out/cues.json');
    if (r.ok) CUES = await r.json();
  } catch {}
  window.SUBCHECK_CUES = CUES;
}

load().then(() => {
  window.render(0);
  window.READY = true;
});
