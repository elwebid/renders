// The Missing Red Line (ep01-v2-scene-08) — Archive Light Table · 90.0 s · 1920x1080 · 24 fps
// One continuous camera over one backlit forensic light table.
// Picture: WebGL2 fragment shader (emissive light table, glass negative, backlit cotton & vellum paper,
// optical 2.5x loupe with pincushion + chromatic aberration + bevel + acrylic skirt, dust, vignette, grain);
// 2D canvas overlay: world-anchored catalogue tags, lit underlines, animated GZ statical stability curve,
// synchronized schematic vessel heel cross-section, reading cards, side-by-side verdict, subtitles, end slate.
import { HIT, DUR, VOICE } from './timeline.js';

const W = 1920, H = 1080;
const RED = '#d9381e';                      // single archival signal colour ("the red line")
const RED_SOFT = 'rgba(217,56,30,0.22)';
const INK = '#15171a';
const GRAPHITE = '#2c3540';
const PAPER_W = 'rgba(248,248,245,0.97)';
const PAPER_M = 'rgba(226,228,232,0.78)';
const NOGL = /nogl=1/.test(location.search);
const NOSUBS = /nosubs=1/.test(location.search);

// ---------------- deterministic helpers ----------------
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const ss = x => x * x * (3 - 2 * x);
const eio = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eo = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, x) => a + (b - a) * x;

function track(keys) {                      // Fritsch-Carlson monotone cubic (no overshoot, no stepping)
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
const track2 = keys => { const x = track(keys.map(k => [k[0], k[1][0]])), y = track(keys.map(k => [k[0], k[1][1]])); return t => [x(t), y(t)]; };
const rot = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * v[0] - s * v[1], s * v[0] + c * v[1]]; };

// ---------------- light table layout ----------------
// 6 physical objects arranged in a horseshoe around the central backlit Wolfson Unit GZ vellum plate.
const IT = {
  p1:   { c: [-5100, -2300], r: -2.8, k: 1.55, size: [2000, 1440] }, // NASA MODIS Tyrrhenian Sea glass negative
  doc1: { c: [-1100, -2450], r:  2.0, k: 1.95, size: [1600, 1180] }, // Early Inquiry & Press Dossier
  doc2: { c: [ 4550, -1850], r: -1.8, k: 1.65, size: [1650, 2150] }, // Wolfson Unit Report 2980mp-ms Rev 9
  doc3: { c: [ 4700,  1850], r:  2.8, k: 1.75, size: [1800, 1400] }, // Approved Stability Information Booklet
  doc4: { c: [ -200,   720], r:  0.0, k: 1.92, size: [2400, 1560] }, // Translucent Vellum GZ Stability Curve Plate
  doc5: { c: [-4950,  1650], r: -2.4, k: 1.85, size: [1800, 1340] }, // UK MAIB Report No. 22/2026 — Rob Loder
};
const toW = (it, p) => {
  const o = rot([(p[0] - it.size[0] / 2) * it.k, (p[1] - it.size[1] / 2) * it.k], it.r * Math.PI / 180);
  return [it.c[0] + o[0], it.c[1] + o[1]];
};
const itU = it => [it.c[0], it.c[1], it.r * Math.PI / 180, it.k];

// Default layout boxes (replaced on load from assets/tex/layout.json)
let LAY = {
  doc1: { builder: [96, 371, 1159, 410], pros: [96, 597, 1139, 636], maib: [96, 832, 1147, 864] },
  doc2: { uof: [134, 195, 945, 233], wolf: [134, 264, 869, 289], rep: [134, 474, 883, 518], date: [134, 544, 530, 565], abs1: [134, 1423, 1095, 1461] },
  doc3: { sail: [540, 406, 1007, 436], avs: [1110, 408, 1484, 443], avsCenter: [1297, 425], anch: [540, 630, 1042, 660], na: [1110, 632, 1369, 657], gap: [100, 972, 1475, 1004] },
  doc4: { plot: [230, 270, 1840, 1260], yZero: 998, gzMin: -0.45, gzMax: 1.25, hullCenter: [2087, 650], hullBox: [1884, 270, 2290, 880] },
  doc5: { q1: [110, 406, 1072, 457], q2: [110, 490, 1059, 541], q3: [110, 574, 1356, 613], none: [1120, 956, 1354, 977] },
};

// Loupe anchor points (world)
const L0W = toW(IT.p1,   [1400, 1080]);
const L1W = toW(IT.doc2, [ 720,  480]);
const L2W = toW(IT.doc3, [ 960,  480]);
const L3W = toW(IT.doc4, [1200,  840]);
const L4W = toW(IT.doc5, [ 860,  560]);
const LENS_RW = 980, MAG = 2.5;

const D1_MID = toW(IT.doc1, [760, 570]);
const D1_LOW = toW(IT.doc1, [820, 720]);
const TABLE_C = [-100, -180];

// ---------------- continuous camera path ----------------
const CAM = [
  // Opening: macro inside loupe on PLATE-01 -> loupe lifts -> reveal table -> glide to DOC-01
  [0.0,               L0W,                                   0.42,  2.8],
  [HIT.lift0,         L0W,                                   0.34,  2.4],
  [HIT.doc1In,        [D1_MID[0] - 220, D1_MID[1] - 40],     0.46, -1.8],
  [HIT.litBuilder,    [D1_MID[0] - 60,  D1_MID[1] - 60],     0.54, -2.0],
  [HIT.litPros,       [D1_LOW[0] - 20,  D1_LOW[1] - 40],     0.56, -2.0],
  [HIT.drop1 - 1.4,   [1850, -2100],                         0.25,  0.4],
  // Dive 1: Wolfson Unit Technical Report 2980mp-ms Rev 9
  [HIT.drop1,         [L1W[0] - 60, L1W[1] + 50],            0.30,  1.2],
  [HIT.dive1,         L1W,                                   0.33,  1.8],
  [HIT.dive1 + 1.5,   L1W,                                   1.46,  1.8],
  [HIT.rise1,         L1W,                                   1.46,  1.8],
  [HIT.rise1 + 1.2,   [4550, 120],                           0.27,  0.2],
  // Dive 2: Approved Stability Information Booklet
  [HIT.drop2,         [L2W[0] - 40, L2W[1] - 40],            0.30, -2.2],
  [HIT.dive2,         L2W,                                   0.33, -2.8],
  [HIT.dive2 + 1.4,   L2W,                                   1.46, -2.8],
  [HIT.rise2,         L2W,                                   1.46, -2.8],
  [HIT.rise2 + 1.1,   [2300, 1300],                          0.26, -1.2],
  // Dive 3 (SIGNATURE SHOT): Translucent Vellum GZ Statical Stability Curve Plate
  [HIT.drop3,         [L3W[0] + 60, L3W[1] + 40],            0.30, -0.4],
  [HIT.dive3,         L3W,                                   0.33,  0.0],
  [HIT.gzReady,       L3W,                                   1.48,  0.0],
  [HIT.rise3,         L3W,                                   1.48,  0.0],
  [HIT.rise3 + 0.9,   [-2550, 1280],                         0.28,  1.4],
  // Dive 4: UK MAIB Report No. 22/2026 — Chief Inspector Rob Loder
  [HIT.drop4,         [L4W[0] + 50, L4W[1] - 30],            0.30,  2.0],
  [HIT.dive4,         L4W,                                   0.33,  2.4],
  [HIT.dive4 + 1.2,   L4W,                                   1.46,  2.4],
  [HIT.rise4,         L4W,                                   1.46,  2.4],
  [HIT.rise4 + 1.1,   [-2800, 700],                          0.25,  1.1],
  // Ending: full forensic light table -> backlight dims off, 73° red line glows
  [HIT.endCard + 0.8, TABLE_C,                               0.112, 0.0],
  [DUR,               [TABLE_C[0], TABLE_C[1] - 35],         0.109, 0.0],
];
const camC = track2(CAM.map(k => [k[0], k[1]]));
const camLZ = track(CAM.map(k => [k[0], Math.log(k[2])]));
const camR = track(CAM.map(k => [k[0], k[3]]));
const camAt = t => ({ c: camC(t), z: Math.exp(camLZ(t)), th: camR(t) * Math.PI / 180 });
function w2s(w, cam) {
  const d = rot([(w[0] - cam.c[0]) * cam.z, (w[1] - cam.c[1]) * cam.z], cam.th);
  return [W / 2 + d[0], H / 2 + d[1]];
}

// ---------------- the five dives (D0 opening lift + D1..D4 dives) ----------------
const phys = (t, lw) => ({ S: camAt(t).z * MAG, ic: lw });
function dive(lw, tDrop, tLift, keysS, keysC, opts = {}) {
  const s0 = phys(Math.max(0, tDrop), lw), s1 = phys(tLift, lw);
  const kS = opts.preLanded ? [...keysS, [tLift, s1.S]] : [[tDrop, s0.S], ...keysS, [tLift, s1.S]];
  const kC = opts.preLanded ? [...keysC, [tLift, lw]]   : [[tDrop, lw],   ...keysC, [tLift, lw]];
  return { lw, tDrop, tLift, preLanded: !!opts.preLanded, S: track(kS), C: track2(kC) };
}

const D0 = dive(L0W, -1.0, HIT.lift0,
  [[0.0, 1.05], [HIT.lift0 - 0.1, 0.86]],
  [[0.0, L0W], [HIT.lift0 - 0.1, L0W]],
  { preLanded: true }
);
const D1 = dive(L1W, HIT.drop1, HIT.rise1 + 1.0,
  [[HIT.dive1, 0.82], [HIT.dive1 + 1.5, 0.56], [HIT.litWolf2 + 0.6, 0.62], [HIT.rise1, 0.62]],
  [[HIT.dive1, L1W], [HIT.dive1 + 1.5, toW(IT.doc2, [960, 560])], [HIT.litWolf2 + 0.6, toW(IT.doc2, [980, 620])], [HIT.rise1, toW(IT.doc2, [980, 620])]]
);
const D2 = dive(L2W, HIT.drop2, HIT.rise2 + 0.9,
  [[HIT.dive2, 0.82], [HIT.dive2 + 1.4, 0.53], [HIT.pull84 + 0.8, 0.56], [HIT.trackBlank + 1.4, 0.56], [HIT.rise2, 0.56]],
  [[HIT.dive2, L2W], [HIT.dive2 + 1.4, toW(IT.doc3, [940, 490])], [HIT.pull84 + 0.8, toW(IT.doc3, [980, 500])], [HIT.trackBlank + 1.4, toW(IT.doc3, [940, 740])], [HIT.rise2, toW(IT.doc3, [940, 740])]]
);
const D3 = dive(L3W, HIT.drop3, HIT.rise3 + 0.85,
  [[HIT.dive3, 0.82], [HIT.gzReady, 0.358], [HIT.gzCapsize + 0.8, 0.365], [HIT.rise3, 0.365]],
  [[HIT.dive3, L3W], [HIT.gzReady, toW(IT.doc4, [1200, 845])], [HIT.gzCapsize + 0.8, toW(IT.doc4, [1200, 845])], [HIT.rise3, toW(IT.doc4, [1200, 845])]]
);
const D4 = dive(L4W, HIT.drop4, HIT.rise4 + 0.9,
  [[HIT.dive4, 0.82], [HIT.dive4 + 1.2, 0.54], [HIT.compare, 0.50], [HIT.rise4, 0.50]],
  [[HIT.dive4, L4W], [HIT.dive4 + 1.2, toW(IT.doc5, [880, 510])], [HIT.compare, toW(IT.doc5, [900, 730])], [HIT.rise4, toW(IT.doc5, [900, 730])]]
);
const DIVES = [D0, D1, D2, D3, D4];

function shot(t) {
  const cam = camAt(t);
  let dv = null;
  for (const d of DIVES) if (t >= d.tDrop - 0.42 && t <= d.tLift + 0.42) dv = d;
  const st = { cam, t, on: 0, A: 0, lift: 1, ls: [0, 0], R: 0, S: 1, ic: [0, 0], k: 0.16, enter: 0, dev: 0, dive: dv };
  if (dv) {
    const inn = dv.preLanded ? 1 : seg(t, dv.tDrop - 0.42, dv.tDrop);
    const out = seg(t, dv.tLift, dv.tLift + 0.42);
    st.on = 1;
    st.A = eo(inn) * (1 - ss(out));
    st.lift = 1 + 0.35 * (1 - eo(inn)) + 0.35 * eo(out);
    st.ls = w2s(dv.lw, cam);
    st.R = LENS_RW * cam.z * st.lift;
    const tt = clamp(t, dv.preLanded ? 0 : dv.tDrop, dv.tLift);
    st.S = dv.S(tt) * (!dv.preLanded && t < dv.tDrop ? st.lift : 1);
    st.ic = dv.C(tt);
    if ((!dv.preLanded && t < dv.tDrop) || t > dv.tLift) st.S = cam.z * MAG * st.lift;
  }
  if (dv === D0) { st.dev = 1.3; st.k = 0.14; }
  if (dv === D1) {
    st.enter = ss(seg(t, HIT.dive1 + 0.3, HIT.dive1 + 1.3)) * (1 - ss(seg(t, HIT.rise1, HIT.rise1 + 0.8)));
    st.k = 0.16 * (1 - st.enter);
  }
  if (dv === D2) {
    st.enter = ss(seg(t, HIT.dive2 + 0.3, HIT.dive2 + 1.3)) * (1 - ss(seg(t, HIT.rise2, HIT.rise2 + 0.8)));
    st.k = 0.16 * (1 - st.enter);
  }
  if (dv === D3) {
    st.enter = ss(seg(t, HIT.dive3 + 0.3, HIT.gzReady - 0.1)) * (1 - ss(seg(t, HIT.rise3, HIT.rise3 + 0.8)));
    st.k = 0.16 * (1 - st.enter);
  }
  if (dv === D4) {
    st.enter = ss(seg(t, HIT.dive4 + 0.25, HIT.dive4 + 1.1)) * (1 - ss(seg(t, HIT.rise4, HIT.rise4 + 0.8)));
    st.k = 0.16 * (1 - st.enter);
  }
  return st;
}

function int2s(w, st) {
  const q = [(w[0] - st.ic[0]) * st.S, (w[1] - st.ic[1]) * st.S];
  const r = rot(q, st.cam.th);
  return [st.ls[0] + r[0], st.ls[1] + r[1]];
}

// ---------------- WebGL2 picture pass ----------------
const cv = document.getElementById('gl');
const gl = NOGL ? null : cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
const ov = document.getElementById('ov').getContext('2d');

let prog = null, U = () => null;
function initGL() {
  if (!gl) return;
  const VS = `#version 300 es
  in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
  const FS = `#version 300 es
  precision highp float;
  uniform sampler2D tP1, tP1m, tD1, tD2, tD3, tD4, tD5;
  uniform vec4 uP1, uD1, uD2, uD3, uD4, uD5;
  uniform vec2 uCam; uniform float uZ, uRot, uT, uLight;
  uniform vec2 uLensC; uniform float uLensR, uLensOn, uLensA, uLift;
  uniform vec2 uIntC; uniform float uS, uK, uDev, uEnter, uSceneDim;
  uniform vec3 uD1Lit; uniform float uD1Dim;
  uniform vec4 uD2Lit; uniform float uD2Dim;
  uniform vec4 uD3Lit; uniform float uD3Dim;
  uniform vec4 uD5Lit; uniform float uD5Dim;
  uniform vec4 bD1a, bD1b, bD1c;
  uniform vec4 bD2a, bD2b, bD2c, bD2d;
  uniform vec4 bD3a, bD3b, bD3c, bD3d;
  uniform vec4 bD5a, bD5b, bD5c, bD5d;
  out vec4 o;
  float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
  vec2 rot(vec2 v, float a){ float c=cos(a), s=sin(a); return vec2(c*v.x-s*v.y, s*v.x+c*v.y); }
  vec4 tg(sampler2D t, vec2 uv, float fpx){ vec2 sz = vec2(textureSize(t, 0)); vec2 f = vec2(fpx)/sz; return textureGrad(t, uv, vec2(f.x, 0.), vec2(0., f.y)); }
  vec2 itemUV(vec4 it, sampler2D t, vec2 w){ vec2 sz = vec2(textureSize(t, 0)); return (rot(w - it.xy, -it.z)/it.w + sz*0.5)/sz; }
  bool inside(vec2 uv){ return uv.x > 0. && uv.y > 0. && uv.x < 1. && uv.y < 1.; }
  float band(vec2 px, vec4 b, float p, float fe){
    float ex = smoothstep(b.x - 24., b.x + 8., px.x) * (1. - smoothstep(mix(b.x, b.z, p) - 10., mix(b.x, b.z, p) + 34., px.x));
    float ey = smoothstep(b.y - fe, b.y + fe*0.35, px.y) * (1. - smoothstep(b.w - fe*0.35, b.w + fe, px.y));
    return ex * ey * step(0.001, p);
  }
  vec3 lightTable(vec2 w){
    vec2 lo = vec2(-7600., -4350.), hi = vec2(7400., 3950.);
    vec2 d = min(w - lo, hi - w); float e = min(d.x, d.y);
    vec2 cd = (w - vec2(-100., -200.)) / vec2(11500., 7600.);
    float L = (1. - 0.13*dot(cd, cd)) + (vn(w*0.014) - 0.5)*0.010 + (vn(w*0.0020) - 0.5)*0.012;
    vec3 lit = vec3(0.968, 0.976, 0.986)*L*uLight + vec3(0.036, 0.039, 0.044)*(1. - uLight);
    vec3 frame = vec3(0.32, 0.33, 0.35) + 0.045*vn(vec2(w.x*0.002, w.y*0.38)) - 0.14*smoothstep(0., 260., e + 260.);
    vec3 desk = vec3(0.052, 0.056, 0.062) + 0.010*vn(w*0.003);
    return e > 0. ? lit : (e > -260. ? frame : desk);
  }
  vec3 paper(vec3 L, vec3 tex, float lit, float dim){
    vec3 base = L * tex * 1.015 + vec3(0.018)*(1. - uLight);
    vec3 ink = L * pow(tex, vec3(1.55)) * 1.14;
    return mix(base * mix(1., 0.68, dim), ink, lit);
  }
  vec3 vellum(vec3 L, vec3 tex){
    // Translucent drafting film transmits more cool light-table glow than cotton paper
    return L * mix(vec3(1.0), tex, 0.92) * 1.02 + vec3(0.014)*(1. - uLight);
  }
  vec3 negative(vec3 L, float pos, float m, float dev, vec3 col){
    float T = 0.035 + 0.90*pow(clamp(1. - pos, 0., 1.), 1.25);
    vec3 neg = L*T*vec3(0.97, 0.93, 0.86);
    float pc = clamp((pos - 0.05)/0.90, 0., 1.); pc = pow(pc, 1.05);
    vec3 posc = mix(vec3(0.045, 0.048, 0.055), vec3(0.98, 0.982, 0.975), pc) * (0.20 + 0.80*uLight);
    return mix(col, mix(neg, posc, dev), m);
  }
  float speck(vec2 p, float cell, float thr){
    vec2 g = floor(p/cell), f = p/cell - g;
    if (h21(g) < thr) return 0.;
    vec2 c = vec2(.2) + .6*vec2(h21(g+3.1), h21(g+7.7)); float r = .05 + .11*h21(g+1.3);
    return smoothstep(r, r*.35, length(f - c));
  }
  vec3 scene(vec2 w, bool interior, float dev, float fp){
    vec3 L = lightTable(w), col = L;
    vec2 u = itemUV(uP1, tP1, w);
    if (inside(u)) {
      col = negative(L, tg(tP1, u, fp/uP1.w).r, tg(tP1m, u, fp/uP1.w).r, interior ? dev : 0., col);
    } else if (inside(u = itemUV(uD1, tD1, w))) {
      vec2 px = u*vec2(textureSize(tD1, 0));
      float lit = max(band(px, bD1a, uD1Lit.x, 14.), max(band(px, bD1b, uD1Lit.y, 14.), band(px, bD1c, uD1Lit.z, 14.)));
      col = paper(L, tg(tD1, u, fp/uD1.w).rgb, lit, uD1Dim);
    } else if (inside(u = itemUV(uD2, tD2, w))) {
      vec2 px = u*vec2(textureSize(tD2, 0));
      float lit = max(max(band(px, bD2a, uD2Lit.x, 16.), band(px, bD2b, uD2Lit.y, 14.)),
                      max(band(px, bD2c, uD2Lit.z, 16.), band(px, bD2d, uD2Lit.w, 12.)));
      col = paper(L, tg(tD2, u, fp/uD2.w).rgb, lit, interior ? uD2Dim : 0.);
    } else if (inside(u = itemUV(uD3, tD3, w))) {
      vec2 px = u*vec2(textureSize(tD3, 0));
      float lit = max(max(band(px, bD3a, uD3Lit.x, 14.), band(px, bD3b, uD3Lit.y, 16.)),
                      max(band(px, bD3c, uD3Lit.z, 14.), band(px, bD3d, uD3Lit.w, 16.)));
      col = paper(L, tg(tD3, u, fp/uD3.w).rgb, lit, interior ? uD3Dim : 0.);
    } else if (inside(u = itemUV(uD4, tD4, w))) {
      col = vellum(L, tg(tD4, u, fp/uD4.w).rgb);
    } else if (inside(u = itemUV(uD5, tD5, w))) {
      vec2 px = u*vec2(textureSize(tD5, 0));
      float lit = max(max(band(px, bD5a, uD5Lit.x, 16.), band(px, bD5b, uD5Lit.y, 16.)),
                      max(band(px, bD5c, uD5Lit.z, 16.), band(px, bD5d, uD5Lit.w, 14.)));
      col = paper(L, tg(tD5, u, fp/uD5.w).rgb, lit, interior ? uD5Dim : 0.);
    }
    float dd = speck(w, 72., 0.958)*0.45 + speck(w + 29., 21., 0.978)*0.30;
    col *= 1. - dd*(interior ? (1. - uEnter*0.85) : 0.75)*0.55;
    return col;
  }
  void main(){
    vec2 s = vec2(gl_FragCoord.x, 1080. - gl_FragCoord.y);
    vec2 w = uCam + rot(s - vec2(960., 540.), -uRot) / uZ;
    vec2 dl = s - uLensC; float r = length(dl), rho = r / max(uLensR, 1.);
    vec3 col;
    if (uLensOn > .5 && uLensA > 0.999 && rho < 1.0){
      float dev = uDev >= 1.25 ? 1. : 1. - smoothstep(uDev - 0.14, uDev, rho);
      vec3 lc;
      if (uK < 0.002) {
        vec2 wi = uIntC + rot(dl, -uRot) / uS;
        lc = scene(wi, true, dev, 1. / uS);
      } else {
        vec3 c3;
        for (int i=0;i<3;i++){
          float k = uK*(1. + float(i-1)*0.10);
          vec2 q = dl / (1. + k*rho*rho) * (1. - float(i-1)*0.004*uK/0.16);
          vec2 wi = uIntC + rot(q, -uRot) / uS;
          c3[i] = scene(wi, true, dev, 1. / uS)[i];
        }
        lc = c3;
      }
      lc *= 1. - 0.28*smoothstep(0.78, 1.0, rho)*(1. - uEnter);
      vec2 hp = dl/max(uLensR, 1.) - vec2(-0.38, -0.46); lc += vec3(0.055)*exp(-dot(hp,hp)*7.)*(1. - uEnter);
      vec2 hp2 = dl/max(uLensR, 1.) - vec2(0.42, 0.50); lc += vec3(0.022)*exp(-dot(hp2,hp2)*14.)*(1. - uEnter);
      lc *= 1. - uSceneDim;
      col = lc;
    } else {
      vec3 table = scene(w, false, 0., 1. / uZ);
      col = table;
      if (uLensOn > .5){
        vec2 sd = s - (uLensC + vec2(26., 34.)*(uLift - 1.)*uLensR/120.);
        float sr = length(sd)/max(uLensR, 1.);
        vec3 under = table * (1. - 0.22*(uLift - 1.)/0.35*uLensA*smoothstep(1.55, 1.05, sr));
        vec3 lc;
        if (rho < 1.0){
          float dev = uDev >= 1.25 ? 1. : 1. - smoothstep(uDev - 0.14, uDev, rho);
          vec3 c3;
          for (int i=0;i<3;i++){
            float k = uK*(1. + float(i-1)*0.10);
            vec2 q = dl / (1. + k*rho*rho) * (1. - float(i-1)*0.004*uK/0.16);
            vec2 wi = uIntC + rot(q, -uRot) / uS;
            c3[i] = scene(wi, true, dev, 1. / uS)[i];
          }
          lc = c3;
          lc *= 1. - 0.28*smoothstep(0.78, 1.0, rho)*(1. - uEnter);
          vec2 hp = dl/max(uLensR, 1.) - vec2(-0.38, -0.46); lc += vec3(0.055)*exp(-dot(hp,hp)*7.)*(1. - uEnter);
          vec2 hp2 = dl/max(uLensR, 1.) - vec2(0.42, 0.50); lc += vec3(0.022)*exp(-dot(hp2,hp2)*14.)*(1. - uEnter);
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
          lc = scene(w2, false, 0., 1. / uZ)*0.93 + 0.032*uLight;
          lc *= 1. - 0.45*exp(-pow(u/0.05, 2.));
          lc += vec3(0.20, 0.21, 0.22)*exp(-pow((u - 0.93)/0.035, 2.))*uLight;
          lc *= 1. - 0.25*exp(-pow((u - 1.0)/0.015, 2.));
        } else {
          lc = under * (1. - (0.07*exp(-pow((rho - 1.31)/0.05, 2.)) + 0.03*exp(-pow((rho - 1.3)/0.25, 2.)))*(2. - uLift));
        }
        col = mix(under, lc, uLensA);
      }
    }
    vec2 sv = (s - vec2(960., 540.)) / vec2(1140., 780.);
    col *= 1. - 0.09*dot(sv, sv);
    float g = h21(s + fract(floor(uT*24.)*0.6180339)*vec2(311.7, 217.3)) - 0.5;
    col += g*(0.014 + 0.010*uEnter);
    o = vec4(clamp(col, 0., 1.), 1.);
  }`;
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
  const cache = {};
  U = n => (n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(prog, n)));
}

function tex(unit, src) {
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
const img = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('missing ' + src)); i.src = src; });

// ---------------- 2D overlay helpers ----------------
let TXT = [];
function text(c, id, s, x, y, font, color, opt = {}) {
  c.font = font; c.fillStyle = color; c.textBaseline = opt.base || 'alphabetic'; c.textAlign = opt.align || 'left';
  c.fillText(s, x, y);
  if (id && c.globalAlpha * (opt.alpha ?? 1) > 0.65) {
    const m = c.measureText(s), wdt = m.width;
    const x0 = opt.align === 'right' ? x - wdt : opt.align === 'center' ? x - wdt / 2 : x;
    const tf = c.getTransform();
    const p0 = tf.transformPoint({ x: x0, y: y - m.actualBoundingBoxAscent });
    const p1 = tf.transformPoint({ x: x0 + wdt, y: y + m.actualBoundingBoxDescent });
    TXT.push({ id, text: opt.full || s, pass: !!opt.pass, x0: Math.min(p0.x, p1.x), y0: Math.min(p0.y, p1.y), x1: Math.max(p0.x, p1.x), y1: Math.max(p0.y, p1.y) });
  }
  c.textAlign = 'left';
}
function wipe(c, x, y, w, h, k, right = false) {
  c.beginPath();
  right ? c.rect(x + w * (1 - k), y, w * k, h) : c.rect(x, y, w * k, h);
  c.clip();
}
function ring(c, p, r, k, lw = 2.4, col = RED) {
  c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
  c.arc(p[0], p[1], r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k);
  c.stroke();
}
function dot(c, p, r = 3.5, col = RED) {
  c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1], r, 0, Math.PI * 2); c.fill();
}
function plate(c, x, y, w, h, a = 1.0) {
  c.fillStyle = `rgba(14,15,17,${0.82 * a})`;
  c.beginPath(); c.roundRect(x, y, w, h, 3); c.fill();
}
const sweep = (t, t0, dur = 1.0) => eio(seg(t, t0, t0 + dur));

// ---------------- GZ statical stability physics model (schematic anchored to verified AVS) ----------------
function gzCurve(deg, avs, peak) {
  // Smooth realistic naval-architecture righting lever curve: 0 at 0°, peaks near ~44% of AVS, crosses 0 cleanly at AVS
  const u = deg / avs;
  if (u <= 1.0) return peak * Math.sin(Math.PI * u) * (1.0 - 0.14 * Math.sin(Math.PI * u) + 0.10 * Math.sin(2 * Math.PI * u));
  // Smooth negative capsize continuation beyond vanishing stability
  return -peak * 0.92 * Math.sin(Math.PI * Math.min(0.48, u - 1.0));
}
function windHeelLever(deg) {
  // Beam gust > 63 knots wind-heeling arm (standard cos^n aerodynamic heeling moment)
  const rad = deg * Math.PI / 180;
  return 0.79 * (0.28 + 0.72 * Math.pow(Math.max(0, Math.cos(rad)), 1.25));
}

function drawGZPlot(c, t, st, insideLens) {
  // Draw animated GZ curve & synchronized schematic vessel cross-section anchored onto DOC-04
  const d4 = LAY.doc4;
  const [PX0, PY0, PX1, PY1] = d4.plot;
  const { gzMin, gzMax, hullCenter } = d4;
  const mapTex = (tx, ty) => insideLens ? int2s(toW(IT.doc4, [tx, ty]), st) : w2s(toW(IT.doc4, [tx, ty]), st.cam);
  const pt = (deg, gz) => {
    const tx = PX0 + (deg / 100.0) * (PX1 - PX0);
    const ty = PY1 - ((gz - gzMin) / (gzMax - gzMin)) * (PY1 - PY0);
    return mapTex(tx, ty);
  };
  const scalePx = (insideLens ? st.S : st.cam.z) * IT.doc4.k;
  const dimFactor = ss(seg(t, HIT.tableDim, HIT.tableDim + 2.4));

  const drawCert = eio(seg(t, HIT.dive3 + 0.5, HIT.gzReady + 0.3));
  const collapse = eio(seg(t, HIT.gzCollapse, HIT.gzCollapse + 1.55));
  const gustP    = eio(seg(t, HIT.gzGust, HIT.gzGust + 1.55));
  const breachP  = eio(seg(t, HIT.gzCapsize - 0.25, HIT.gzCapsize + 2.2));
  if (drawCert <= 0.001) return;

  c.save();
  // Clip to lens interior when still zooming in
  if (insideLens && st.R < 2200) {
    c.beginPath(); c.arc(st.ls[0], st.ls[1], st.R * 0.995, 0, Math.PI * 2); c.clip();
  }

  // 1. Certified envelope band (84.3° - 92.3°, Under Sail · Centreboard Down)
  const maxDegCert = 98 * drawCert;
  const envAlpha = (1 - 0.55 * collapse) * (1 - 0.78 * dimFactor);
  if (envAlpha > 0.02) {
    c.save();
    c.beginPath();
    const steps = 80;
    for (let i = 0; i <= steps; i++) {
      const deg = (maxDegCert * i) / steps;
      const p = pt(deg, gzCurve(deg, 92.3, 1.05));
      i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]);
    }
    for (let i = steps; i >= 0; i--) {
      const deg = (maxDegCert * i) / steps;
      const p = pt(deg, gzCurve(deg, 84.3, 0.94));
      c.lineTo(p[0], p[1]);
    }
    c.closePath();
    c.fillStyle = `rgba(38, 66, 98, ${0.14 * envAlpha})`;
    c.fill();

    // Upper & lower certified curves
    for (const [avs, pk, dash] of [[92.3, 1.05, []], [84.3, 0.94, [8 * scalePx, 5 * scalePx]]]) {
      c.beginPath();
      for (let i = 0; i <= steps; i++) {
        const deg = (maxDegCert * i) / steps;
        const p = pt(deg, gzCurve(deg, avs, pk));
        i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]);
      }
      c.strokeStyle = collapse > 0.1 ? `rgba(44,53,64,${0.48 * (1 - 0.75 * dimFactor)})` : `rgba(28,48,72,${0.90 * (1 - 0.75 * dimFactor)})`;
      c.lineWidth = Math.max(1.2, (collapse > 0.1 ? 2.6 : 4.0) * scalePx);
      c.setLineDash(collapse > 0.1 ? [10 * scalePx, 7 * scalePx] : dash);
      c.stroke();
    }
    c.setLineDash([]);

    // Certified AVS bracket ticks at 84.3° and 92.3°
    if (drawCert > 0.85) {
      const p84 = pt(84.3, 0), p92 = pt(92.3, 0), p84u = pt(84.3, 0.16), p92u = pt(92.3, 0.16);
      c.strokeStyle = `rgba(28,48,72,${0.85 * envAlpha})`;
      c.lineWidth = Math.max(1.0, 2.4 * scalePx);
      c.beginPath();
      c.moveTo(p84[0], p84[1]); c.lineTo(p84u[0], p84u[1]);
      c.moveTo(p92[0], p92[1]); c.lineTo(p92u[0], p92u[1]);
      c.moveTo(p84u[0], p84u[1]); c.lineTo(p92u[0], p92u[1]);
      c.stroke();
      dot(c, p84, Math.max(2.2, 5.5 * scalePx), `rgba(28,48,72,${0.9 * envAlpha})`);
      dot(c, p92, Math.max(2.2, 5.5 * scalePx), `rgba(28,48,72,${0.9 * envAlpha})`);
    }
    c.restore();
  }

  // 2. Margin Collapse -> Wolfson Unit Probable-Loss Curve (At Anchor · Centreboard Raised · AVS = 73°)
  if (collapse > 0.001) {
    const curAvs = lerp(88.3, 73.0, collapse);
    const curPk  = lerp(1.00, 0.70, collapse);

    // Hatched vanished stability margin (between 73° curve and 84.3° certified curve)
    if (collapse > 0.15 && dimFactor < 0.85) {
      c.save();
      c.beginPath();
      for (let i = 0; i <= 60; i++) {
        const deg = (84.3 * i) / 60;
        const p = pt(deg, Math.max(0, gzCurve(deg, 84.3, 0.94)));
        i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]);
      }
      for (let i = 60; i >= 0; i--) {
        const deg = (84.3 * i) / 60;
        const p = pt(deg, Math.max(0, gzCurve(deg, curAvs, curPk)));
        c.lineTo(p[0], p[1]);
      }
      c.closePath();
      c.fillStyle = `rgba(217, 56, 30, ${0.11 * collapse * (1 - dimFactor)})`;
      c.fill();
      c.restore();
    }

    // Active collapsed GZ curve (stays softly luminous even when light table dims!)
    c.save();
    if (dimFactor > 0.05) {
      c.shadowColor = 'rgba(217,56,30,0.85)';
      c.shadowBlur = 14 * dimFactor;
    }
    c.beginPath();
    for (let i = 0; i <= 90; i++) {
      const deg = (98 * i) / 90;
      const p = pt(deg, gzCurve(deg, curAvs, curPk));
      i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]);
    }
    c.strokeStyle = dimFactor > 0.2 ? `rgba(217,56,30,${lerp(0.96, 0.88, dimFactor)})` : INK;
    c.lineWidth = Math.max(1.8, 5.2 * scalePx);
    c.stroke();

    // Highlight negative capsize tail past 73° in signal red
    c.beginPath();
    for (let i = 0; i <= 30; i++) {
      const deg = lerp(curAvs, 98, i / 30);
      const p = pt(deg, gzCurve(deg, curAvs, curPk));
      i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]);
    }
    c.strokeStyle = RED;
    c.lineWidth = Math.max(2.0, 5.6 * scalePx);
    c.stroke();

    // Vertical 73° Vanishing Stability RED LINE — THE HERO VISUAL MOTIF
    const p73Top = pt(curAvs, 1.18);
    const p73Bot = pt(curAvs, -0.42);
    const p73Zero = pt(curAvs, 0);
    c.save();
    if (dimFactor > 0.05) {
      c.shadowColor = 'rgba(255,72,42,0.95)';
      c.shadowBlur = 22 * dimFactor;
    }
    c.strokeStyle = RED;
    c.lineWidth = Math.max(2.2, (4.4 + 2.0 * dimFactor) * scalePx);
    c.beginPath();
    c.moveTo(p73Top[0], p73Top[1]);
    c.lineTo(p73Bot[0], lerp(p73Top[1], p73Bot[1], Math.min(1, collapse * 1.25)));
    c.stroke();
    ring(c, p73Zero, Math.max(4.5, 16 * scalePx), Math.min(1, collapse * 1.3), Math.max(1.5, 3.2 * scalePx), RED);
    dot(c, p73Zero, Math.max(2.5, 6.5 * scalePx), RED);
    c.restore();
    c.restore();
  }

  // 3. Wind Heeling Lever Overlay (> 63 knots beam gust)
  if (gustP > 0.001) {
    const maxDegG = 96 * gustP;
    c.save();
    if (dimFactor > 0.05) {
      c.shadowColor = 'rgba(217,56,30,0.55)';
      c.shadowBlur = 10 * dimFactor;
    }
    // Red shaded net capsizing energy area above the 73° righting lever
    if (gustP > 0.15 && dimFactor < 0.75) {
      c.beginPath();
      for (let i = 0; i <= 60; i++) {
        const deg = (Math.min(maxDegG, 88) * i) / 60;
        const p = pt(deg, windHeelLever(deg));
        i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]);
      }
      for (let i = 60; i >= 0; i--) {
        const deg = (Math.min(maxDegG, 88) * i) / 60;
        const p = pt(deg, Math.max(0, gzCurve(deg, 73.0, 0.70)));
        c.lineTo(p[0], p[1]);
      }
      c.closePath();
      c.fillStyle = `rgba(217, 56, 30, ${0.15 * (1 - dimFactor)})`;
      c.fill();
    }
    // Crisp wind heeling lever curve
    c.beginPath();
    for (let i = 0; i <= 70; i++) {
      const deg = (maxDegG * i) / 70;
      const p = pt(deg, windHeelLever(deg));
      i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]);
    }
    c.strokeStyle = RED;
    c.lineWidth = Math.max(1.8, 4.6 * scalePx);
    c.stroke();
    c.restore();
  }

  // 4. Live Heel Angle & Synchronized Schematic Vessel Cross-Section (inside DOC-04's right bay)
  let heelDeg = 6 * Math.sin(t * 0.9);
  if (t >= HIT.gzCollapse && t < HIT.gzGust) {
    heelDeg = lerp(6, 22, eio(seg(t, HIT.gzCollapse, HIT.gzGust)));
  } else if (t >= HIT.gzGust && t < HIT.gzCapsize) {
    heelDeg = lerp(22, 73.0, eio(seg(t, HIT.gzGust, HIT.gzCapsize)));
  } else if (t >= HIT.gzCapsize) {
    heelDeg = lerp(73.0, 94.0, eo(seg(t, HIT.gzCapsize, HIT.gzCapsize + 2.4)));
  }
  const cbDown = 1 - eio(seg(t, HIT.gzCollapse - 0.1, HIT.gzCollapse + 0.9));

  // Moving heel cursor along active GZ curve when inside lens
  if (insideLens && t >= HIT.gzGust - 0.2) {
    const curDeg = clamp(heelDeg, 0, 96);
    const curGz = gzCurve(curDeg, 73.0, 0.70);
    const cp = pt(curDeg, curGz);
    const cp0 = pt(curDeg, 0);
    c.save();
    c.strokeStyle = curDeg >= 73 ? RED : INK;
    c.lineWidth = 2.0;
    c.setLineDash([5, 4]);
    c.beginPath(); c.moveTo(cp0[0], cp0[1]); c.lineTo(cp[0], cp[1]); c.stroke();
    c.setLineDash([]);
    ring(c, cp, 11, 1, 2.6, RED);
    dot(c, cp, 4.5, RED);
    c.restore();
  }

  // Draw schematic vessel cross-section in DOC-04's right-hand VESSEL SECTION bay
  if (insideLens || dimFactor < 0.75) {
    const hc = mapTex(hullCenter[0], hullCenter[1]);
    const hs = scalePx;
    c.save();
    c.globalAlpha = 1 - 0.85 * dimFactor;
    // Animated beam gust wind arrows from left when gust hits
    if (gustP > 0.05) {
      c.strokeStyle = RED;
      c.lineWidth = Math.max(1.2, 2.8 * hs);
      for (let wi = 0; wi < 4; wi++) {
        const wy = hc[1] - (155 - wi * 42) * hs;
        const xOff = ((t * 140 + wi * 37) % 60) * hs;
        const wx0 = hc[0] - 185 * hs + xOff * 0.3;
        const wx1 = wx0 + 82 * hs * gustP;
        c.beginPath(); c.moveTo(wx0, wy); c.lineTo(wx1, wy);
        c.lineTo(wx1 - 9 * hs, wy - 5 * hs); c.moveTo(wx1, wy); c.lineTo(wx1 - 9 * hs, wy + 5 * hs);
        c.stroke();
      }
    }
    // Rotated vessel hull + tall bare mast + centreboard (retracts UP on collapse!)
    c.translate(hc[0], hc[1]);
    c.rotate((heelDeg * Math.PI) / 180);
    // Centreboard (extends down when cbDown=1, retracts cleanly into keel box when cbDown=0)
    const cbExt = 68 * cbDown * hs;
    if (cbExt > 2) {
      c.fillStyle = '#243c56';
      c.fillRect(-5 * hs, 46 * hs, 10 * hs, cbExt);
    }
    // Keel stub
    c.fillStyle = '#333a44';
    c.beginPath();
    c.moveTo(-14 * hs, 24 * hs); c.lineTo(14 * hs, 24 * hs);
    c.lineTo(9 * hs, 50 * hs); c.lineTo(-9 * hs, 50 * hs);
    c.closePath(); c.fill();
    // Hull cross-section
    c.fillStyle = '#1d2229';
    c.strokeStyle = heelDeg >= 73 ? RED : INK;
    c.lineWidth = Math.max(1.2, 2.5 * hs);
    c.beginPath();
    c.moveTo(-58 * hs, -16 * hs);
    c.lineTo(58 * hs, -16 * hs);
    c.quadraticCurveTo(50 * hs, 28 * hs, 0, 30 * hs);
    c.quadraticCurveTo(-50 * hs, 28 * hs, -58 * hs, -16 * hs);
    c.closePath(); c.fill(); c.stroke();
    // Deckhouse
    c.fillStyle = '#d7dde3';
    c.fillRect(-34 * hs, -28 * hs, 68 * hs, 12 * hs);
    c.strokeRect(-34 * hs, -28 * hs, 68 * hs, 12 * hs);
    // Tall mast (bare/furled at anchor; translucent sail outline only when cbDown > 0.5)
    c.strokeStyle = heelDeg >= 73 ? RED : INK;
    c.lineWidth = Math.max(1.6, 4.2 * hs);
    c.beginPath(); c.moveTo(0, -28 * hs); c.lineTo(0, -212 * hs); c.stroke();
    // Spreaders
    c.lineWidth = Math.max(1.0, 2.0 * hs);
    for (const sy of [-90, -135, -176]) {
      const sw = (28 - (-sy - 90) * 0.14) * hs;
      c.beginPath(); c.moveTo(-sw, sy * hs); c.lineTo(sw, sy * hs); c.stroke();
    }
    if (cbDown > 0.15) {
      c.fillStyle = `rgba(38,66,98,${0.22 * cbDown})`;
      c.beginPath(); c.moveTo(4 * hs, -206 * hs); c.lineTo(54 * hs, -44 * hs); c.lineTo(4 * hs, -44 * hs); c.closePath(); c.fill();
    }
    c.restore();

    // Screen-crisp live telemetry inside hull bay (only while inside Dive 3 lens)
    if (insideLens && st.enter > 0.65) {
      const bayTop = mapTex(d4.hullBox[0] + 22, d4.hullBox[1] + 512);
      const breached = heelDeg >= 73.0;
      text(c, null, `HEEL: ${heelDeg.toFixed(1).padStart(4, ' ')}°`, bayTop[0], bayTop[1], '600 26px PM', breached ? RED : INK);
      text(c, null, cbDown > 0.5 ? 'UNDER SAIL · CB DOWN' : 'AT ANCHOR · CB RAISED', bayTop[0], bayTop[1] + 28, '500 17px PM', breached ? RED : GRAPHITE);
      if (breached) {
        text(c, 'gz-cap', 'UNRECOVERABLE CAPSIZE', bayTop[0], bayTop[1] + 54, '600 16px PM', RED);
      }
    }
  }

  // 5. Crisp screen-space curve callouts inside Dive 3 lens (always held >= 3 s, clear of subtitles!)
  if (insideLens && st.enter > 0.65) {
    // Label 1: Certified booklet curve (84.3°-92.3°) — clear of the 73° vertical red line
    const aCert = eo(seg(t, HIT.gzReady - 0.1, HIT.gzReady + 0.45)) * (1 - seg(t, HIT.rise3, HIT.rise3 + 0.35));
    if (aCert > 0.02) {
      const lp = pt(41, 1.11);
      c.save(); c.globalAlpha = aCert;
      plate(c, lp[0] - 10, lp[1] - 46, 392, 62, 0.94);
      text(c, 'gz-cert1', 'APPROVED BOOKLET (UNDER SAIL)', lp[0] + 6, lp[1] - 20, '500 16px PM', PAPER_M);
      text(c, 'gz-cert2', 'AVS: 84.3° – 92.3°  ·  CB DOWN', lp[0] + 6, lp[1] + 4, '600 20px PM', PAPER_W);
      c.restore();
    }
    // Label 2: Collapsed 73° Vanishing Stability Red Line
    const a73 = eo(seg(t, HIT.gzCollapse + 0.4, HIT.gzCollapse + 0.95)) * (1 - seg(t, HIT.rise3, HIT.rise3 + 0.35));
    if (a73 > 0.02) {
      const p73 = pt(73.0, 0.42);
      c.save(); c.globalAlpha = a73;
      plate(c, p73[0] + 18, p73[1] - 50, 290, 94, 0.96);
      c.fillStyle = RED; c.fillRect(p73[0] + 18, p73[1] - 50, 4, 94);
      text(c, 'gz-73a', 'WOLFSON UNIT · AT ANCHOR', p73[0] + 34, p73[1] - 24, '500 15px PM', PAPER_M);
      text(c, 'gz-73b', 'AVS = 73°', p73[0] + 34, p73[1] + 14, '600 32px PM', RED);
      text(c, 'gz-73c', 'VANISHING STABILITY', p73[0] + 34, p73[1] + 34, '500 14px PM', PAPER_W);
      c.restore();
    }
    // Label 3: Beam Gust > 63 knots Heeling Lever
    const aGust = eo(seg(t, HIT.gzGust + 0.35, HIT.gzGust + 0.9)) * (1 - seg(t, HIT.rise3, HIT.rise3 + 0.35));
    if (aGust > 0.02) {
      const pg = pt(20, 0.92);
      c.save(); c.globalAlpha = aGust;
      plate(c, pg[0] - 10, pg[1] - 48, 308, 72, 0.96);
      c.fillStyle = RED; c.fillRect(pg[0] - 10, pg[1] - 48, 4, 72);
      text(c, 'gz-gusta', 'BEAM GUST > 63 KNOTS', pg[0] + 6, pg[1] - 18, '600 21px PM', RED);
      text(c, 'gz-gustb', 'WIND HEELING LEVER EXCEEDS GZ', pg[0] + 6, pg[1] + 10, '400 15px PM', PAPER_W);
      c.restore();
    }
  }
  c.restore();
}

// ---------------- world-anchored archive tags ----------------
const TAGS = [
  { it: IT.p1,   at: [0, -88], t0: 1.9,  no: '01', lbl: 'TYRRHENIAN SEA · PORTICELLO', id2: 'NASA-MODIS-2020-07-01' },
  { it: IT.doc1, at: [0, -82], t0: 3.6,  no: '02', lbl: 'EARLY INQUIRY DOSSIER',       id2: 'MAIB-FILE-2024-08' },
  { it: IT.doc2, at: [0, -88], t0: 13.8, no: '03', lbl: 'WOLFSON UNIT REPORT',         id2: '2980mp-ms · REV 9 · MAR 2026' },
  { it: IT.doc3, at: [0, -82], t0: 27.0, no: '04', lbl: 'APPROVED STABILITY BOOKLET',  id2: 'AVS 84.3°–92.3° (UNDER SAIL)' },
  { it: IT.doc4, at: [0, -88], t0: 48.8, no: '05', lbl: 'STATICAL STABILITY GZ CURVE', id2: 'WOLFSON 2980mp-ms · AVS 73°' },
  { it: IT.doc5, at: [0, -82], t0: 69.2, no: '06', lbl: 'CHIEF INSPECTOR CONCLUSION',  id2: 'UK MAIB REPORT NO. 22/2026' },
];
function tableTags(c, t, st) {
  const cam = st.cam;
  const dimOut = 1 - ss(seg(t, HIT.tableDim, HIT.tableDim + 1.8));
  if (dimOut <= 0.01) return;
  for (const g of TAGS) {
    const a = eo(seg(t, g.t0, g.t0 + 0.55)) * dimOut;
    if (a <= 0.01) continue;
    const off = rot(g.at, g.it.r * Math.PI / 180);
    const tl = toW(g.it, [0, 0]);
    const p = w2s([tl[0] + off[0], tl[1] + off[1]], cam);
    c.save(); c.translate(p[0], p[1]); c.rotate(cam.th + g.it.r * Math.PI / 180);
    const sc = clamp(cam.z / 0.28, 0.42, 1.4); c.scale(sc, sc); c.globalAlpha = a;
    text(c, null, g.no, 0, 0, '600 22px PM', RED);
    text(c, null, g.lbl, 38, 0, '600 20px PS', INK);
    const lw = c.measureText(g.lbl).width;
    text(c, null, g.id2, 38 + lw + 16, 0, '400 17px PM', 'rgba(21,23,26,0.68)');
    c.restore();
  }
}

// ---------------- burned-in English subtitles ----------------
let CUES = [];
function subtitles(c, t) {
  if (NOSUBS) return;
  for (const q of CUES) {
    if (t < q.t0 || t >= q.t1) continue;
    const a = Math.min(seg(t, q.t0, q.t0 + 0.10), 1 - seg(t, q.t1 - 0.10, q.t1));
    c.save(); c.globalAlpha = a;
    c.font = '500 32px PS';
    const we = c.measureText(q.en).width;
    const wm = we + 56, x0 = (W - wm) / 2, y0 = 950;
    plate(c, x0, y0, wm, 76, 1.0);
    c.fillStyle = RED; c.fillRect(x0, y0, 3, 76);
    text(c, null, q.en, W / 2, y0 + 50, '500 32px PS', 'rgba(250,250,247,0.98)', { align: 'center' });
    c.restore();
  }
}

// ---------------- main 2D overlay ----------------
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

  // ---- TABLE LAYER (clipped out under active loupe) ----
  c.save(); lensClip();
  tableTags(c, t, st);

  // Opening plate subtle location caption while loupe lifts
  if (t < 4.9) {
    const oa = seg(t, 0.05, 0.40) * (1 - seg(t, 4.3, 4.8));
    if (oa > 0.01) {
      c.save(); c.globalAlpha = oa;
      plate(c, 74, 72, 360, 86, 0.94);
      c.fillStyle = RED; c.fillRect(74, 72, 3, 86);
      text(c, 'op1', 'PORTICELLO · SICILY', 96, 108, '500 20px PM', RED);
      text(c, 'op2', 'NASA MODIS · 19 AUG 2024', 96, 138, '400 17px PM', PAPER_W);
      c.restore();
    }
  }

  // DOC-01 underlines on table (builder claims & local prosecutors)
  if (t >= HIT.litBuilder && t < HIT.drop1 + 0.5) {
    const fade1 = 1 - seg(t, HIT.drop1 - 0.6, HIT.drop1 + 0.1);
    c.save(); c.globalAlpha = fade1;
    const drawU = (bx, t0) => {
      const k = sweep(t, t0, 1.1); if (k <= 0) return;
      const a = w2s(toW(IT.doc1, [bx[0], bx[3] + 8]), cam);
      const b2 = w2s(toW(IT.doc1, [lerp(bx[0], bx[2], k), bx[3] + 8]), cam);
      c.strokeStyle = RED; c.lineWidth = 3; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b2[0], b2[1]); c.stroke();
    };
    drawU(LAY.doc1.builder, HIT.litBuilder);
    drawU(LAY.doc1.pros, HIT.litPros);
    c.restore();
  }

  // Persistent table-level GZ curve after Dive 3 rises (so it stays drawn & glows during dim-out ending!)
  if (t >= HIT.rise3 + 0.5) {
    drawGZPlot(c, t, st, false);
  }
  c.restore();

  // ---- LOUPE READOUT (screen space beside loupe rim during opening & drops) ----
  if (st.on && st.A > 0.35 && st.R < 520) {
    let lbl = '';
    if (st.dive === D0) lbl = '×2.5  GLASS NEGATIVE → POSITIVE';
    if (st.dive === D1) lbl = '×2.5  WOLFSON REPORT 2980mp-ms';
    if (st.dive === D2) lbl = '×2.5  STABILITY BOOKLET';
    if (st.dive === D3) lbl = '×2.5  GZ STATICAL STABILITY PLOT';
    if (st.dive === D4) lbl = '×2.5  MAIB REPORT NO. 22/2026';
    const la = st.A * (1 - ss(seg(st.R, 380, 500)));
    if (lbl && la > 0.05) {
      const ang = -0.78, r0 = st.R * 1.33, r1 = r0 + 54;
      const a = [st.ls[0] + Math.cos(ang) * r0, st.ls[1] + Math.sin(ang) * r0];
      const b2 = [st.ls[0] + Math.cos(ang) * r1, st.ls[1] + Math.sin(ang) * r1];
      c.save(); c.globalAlpha = la;
      c.strokeStyle = RED; c.lineWidth = 2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b2[0], b2[1]); c.lineTo(b2[0] + 34, b2[1]); c.stroke();
      plate(c, b2[0] + 40, b2[1] - 24, 388, 44, 0.90);
      text(c, null, lbl, b2[0] + 54, b2[1] + 5, '500 18px PM', PAPER_W);
      c.restore();
    }
  }

  // ---- DIVE 1: Wolfson Unit Technical Report 2980mp-ms Rev 9 (March 2026) ----
  if (st.dive === D1 && st.enter > 0.5) {
    const fade = 1 - seg(t, HIT.rise1, HIT.rise1 + 0.45);
    c.save(); c.globalAlpha = fade;
    const d2U = (bx, t0) => {
      const k = sweep(t, t0, 0.9); if (k <= 0) return;
      const a = int2s(toW(IT.doc2, [bx[0], bx[3] + 10]), st);
      const b2 = int2s(toW(IT.doc2, [lerp(bx[0], bx[2], k), bx[3] + 10]), st);
      c.strokeStyle = RED; c.lineWidth = 3.2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b2[0], b2[1]); c.stroke();
    };
    d2U(LAY.doc2.uof, HIT.litWolf1);
    d2U(LAY.doc2.wolf, HIT.litWolf1 + 0.35);
    d2U(LAY.doc2.rep, HIT.litWolf2);
    d2U(LAY.doc2.date, HIT.litWolf2 + 0.35);

    // Catalogue reading card anchored to right of Report 2980mp-ms Rev 9
    const ck = eo(seg(t, HIT.litWolf2 + 0.2, HIT.litWolf2 + 0.75));
    if (ck > 0) {
      const rp = int2s(toW(IT.doc2, [LAY.doc2.rep[2] + 14, (LAY.doc2.rep[1] + LAY.doc2.rep[3]) / 2]), st);
      const cx = 1230, cy = 220;
      c.strokeStyle = RED; c.lineWidth = 2;
      c.beginPath(); c.moveTo(rp[0], rp[1]); c.lineTo(lerp(rp[0], cx, ck), lerp(rp[1], cy + 72, ck)); c.stroke();
      dot(c, rp, 4, RED);
      c.save(); wipe(c, cx - 4, cy - 10, 620, 260, ck);
      plate(c, cx, cy, 580, 212, 0.96);
      c.fillStyle = RED; c.fillRect(cx, cy, 4, 212);
      text(c, 'w-a', 'UNIVERSITY OF SOUTHAMPTON', cx + 26, cy + 44, '500 20px PM', PAPER_M);
      text(c, 'w-b', 'WOLFSON UNIT', cx + 26, cy + 84, '600 32px PS', PAPER_W);
      text(c, 'w-c', '2980mp-ms', cx + 26, cy + 148, '600 54px PM', RED);
      text(c, 'w-d', 'REV 9  ·  MARCH 2026', cx + 26, cy + 188, '500 22px PM', PAPER_W);
      c.restore();
    }
    c.restore();
  }

  // ---- DIVE 2: Approved Stability Information Booklet (84.3°-92.3° vs NOT ASSESSED) ----
  if (st.dive === D2 && st.enter > 0.5) {
    const fade = 1 - seg(t, HIT.rise2, HIT.rise2 + 0.45);
    c.save(); c.globalAlpha = fade;
    const d3U = (bx, t0, col = RED) => {
      const k = sweep(t, t0, 0.95); if (k <= 0) return;
      const a = int2s(toW(IT.doc3, [bx[0], bx[3] + 8]), st);
      const b2 = int2s(toW(IT.doc3, [lerp(bx[0], bx[2], k), bx[3] + 8]), st);
      c.strokeStyle = col; c.lineWidth = 3.2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b2[0], b2[1]); c.stroke();
    };
    d3U(LAY.doc3.sail, HIT.litBook1, GRAPHITE);
    d3U(LAY.doc3.avs, HIT.pull84, RED);
    d3U(LAY.doc3.anch, HIT.litBlank, RED);
    d3U(LAY.doc3.na, HIT.litBlank + 0.35, RED);

    // Reading card #1: Certified AVS 84.3° - 92.3° (cleanly below table, zero overlap with ring or NOT ASSESSED)
    const c84 = eo(seg(t, HIT.pull84 + 0.15, HIT.pull84 + 0.7)) * (1 - seg(t, HIT.trackBlank - 0.1, HIT.trackBlank + 0.4));
    if (c84 > 0.01) {
      const ap = int2s(toW(IT.doc3, LAY.doc3.avsCenter), st);
      c.save(); c.globalAlpha = fade * c84;
      ring(c, ap, 96, Math.min(1, c84 * 1.4), 2.8, RED);
      const cx = 1215, cy = 696;
      c.strokeStyle = RED; c.lineWidth = 2;
      c.beginPath(); c.moveTo(ap[0] + 40, ap[1] + 88); c.lineTo(cx + 120, cy); c.stroke();
      plate(c, cx, cy, 595, 212, 1.12);
      c.fillStyle = RED; c.fillRect(cx, cy, 4, 212);
      text(c, 'b84-a', 'APPROVED STABILITY BOOKLET', cx + 26, cy + 42, '500 19px PM', PAPER_M);
      text(c, 'b84-b', '84.3°–92.3°', cx + 26, cy + 120, '600 66px PM', PAPER_W);
      text(c, 'b84-c', 'VANISHING STABILITY (AVS)', cx + 26, cy + 158, '500 20px PM', RED);
      text(c, 'b84-d', 'ONLY UNDER SAIL · CENTREBOARD DOWN', cx + 26, cy + 190, '400 18px PM', PAPER_M);
      c.restore();
    }

    // Reading card #2: At Anchor / Motoring — NOT ASSESSED (below table border, clear of OMITTED)
    const cNA = eo(seg(t, HIT.litBlank + 0.15, HIT.litBlank + 0.65));
    if (cNA > 0.01) {
      const np = int2s(toW(IT.doc3, [LAY.doc3.na[0] - 18, (LAY.doc3.na[1] + LAY.doc3.na[3]) / 2]), st);
      c.save(); c.globalAlpha = fade * cNA;
      dot(c, np, 5, RED);
      const cx = 1210, cy = 696;
      c.strokeStyle = RED; c.lineWidth = 2;
      c.beginPath(); c.moveTo(np[0], np[1] + 8); c.lineTo(cx + 60, cy); c.stroke();
      plate(c, cx, cy, 600, 198, 1.12);
      c.fillStyle = RED; c.fillRect(cx, cy, 4, 198);
      text(c, 'bna-a', 'AT ANCHOR / MOTORING', cx + 26, cy + 44, '500 20px PM', PAPER_M);
      text(c, 'bna-b', 'NOT ASSESSED', cx + 26, cy + 114, '600 56px PM', RED);
      text(c, 'bna-c', 'SAILS FURLED · CENTREBOARD RAISED', cx + 26, cy + 160, '500 20px PM', PAPER_W);
      c.restore();
    }
    c.restore();
  }

  // ---- DIVE 3 (SIGNATURE): Animated GZ Statical Stability Curve on Backlit Vellum ----
  if (st.dive === D3 && t >= HIT.dive3) {
    drawGZPlot(c, t, st, true);
  }

  // ---- DIVE 4: UK MAIB Report No. 22/2026 — Rob Loder Quote + Side-by-Side Red-Line Verdict ----
  if (st.dive === D4 && st.enter > 0.5) {
    const fade = 1 - seg(t, HIT.rise4, HIT.rise4 + 0.45);
    c.save(); c.globalAlpha = fade;
    const d5U = (bx, t0) => {
      const k = sweep(t, t0, 0.85); if (k <= 0) return;
      const a = int2s(toW(IT.doc5, [bx[0], bx[3] + 10]), st);
      const b2 = int2s(toW(IT.doc5, [lerp(bx[0], bx[2], k), bx[3] + 10]), st);
      c.strokeStyle = RED; c.lineWidth = 3.2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b2[0], b2[1]); c.stroke();
    };
    d5U(LAY.doc5.q1, HIT.litQ1);
    d5U(LAY.doc5.q2, HIT.litQ2);
    d5U(LAY.doc5.q3, HIT.litQ3);
    c.restore();
  }

  // Side-by-side verdict comparison cards (centered below Rob Loder's verbatim quote, high opacity)
  const cmpA = eo(seg(t, HIT.compare, HIT.compare + 0.45)) * (1 - seg(t, HIT.rise4 + 1.1, HIT.rise4 + 1.55));
  if (cmpA > 0.01) {
    c.save(); c.globalAlpha = cmpA;
    const y0 = 598, cw = 610, ch = 312, x1 = 330, x2 = x1 + cw + 40;
    // Left card: Approved Stability Booklet (Under Sail)
    plate(c, x1, y0, cw, ch, 1.15);
    text(c, 'v1a', 'APPROVED STABILITY BOOKLET', x1 + 30, y0 + 48, '500 22px PM', PAPER_M);
    text(c, 'v1b', 'Under sail · centreboard down', x1 + 30, y0 + 84, '400 22px PS', PAPER_M);
    text(c, 'v1c', '84.3°–92.3°', x1 + 30, y0 + 206, '600 72px PM', PAPER_W);
    text(c, 'v1d', 'NEVER ASSESSED AT ANCHOR', x1 + 30, y0 + 266, '500 19px PM', PAPER_M);

    // Right card: Wolfson Unit Probable Loss (At Anchor)
    plate(c, x2, y0, cw, ch, 1.15);
    c.fillStyle = RED; c.fillRect(x2, y0, 4, ch);
    text(c, 'v2a', 'WOLFSON UNIT · REPORT 2980mp-ms', x2 + 30, y0 + 48, '500 22px PM', PAPER_M);
    text(c, 'v2b', 'At anchor · sails furled · centreboard raised', x2 + 30, y0 + 84, '400 22px PS', PAPER_M);
    text(c, 'v2c', '73°', x2 + 30, y0 + 210, '600 96px PM', RED);
    text(c, 'v2d', 'BEAM GUST > 63 KNOTS', x2 + 230, y0 + 194, '600 24px PM', PAPER_W);
    text(c, 'v2e', 'UNRECOVERABLE CAPSIZE', x2 + 230, y0 + 226, '500 18px PM', RED);
    text(c, 'v2f', 'UK MAIB REPORT NO. 22/2026 · ROB LODER', x2 + 30, y0 + 276, '400 18px PM', PAPER_M);

    // Red-line strike across manual's 84.3°-92.3° + verdict stamp
    const vk = eo(seg(t, HIT.verdict, HIT.verdict + 0.35));
    if (vk > 0) {
      c.strokeStyle = RED; c.lineWidth = 7;
      c.beginPath();
      c.moveTo(x1 + 24, y0 + 198);
      c.lineTo(x1 + 24 + 490 * vk, y0 + 198 - 54 * vk);
      c.stroke();
      const v2 = eo(seg(t, HIT.verdict + 0.2, HIT.verdict + 0.55));
      if (v2 > 0) {
        c.save(); c.globalAlpha = cmpA * v2;
        c.fillStyle = RED; c.beginPath(); c.roundRect(x1 + 30, y0 + 232, 412, 54, 4); c.fill();
        text(c, 'verdict', 'RED LINE NEVER PRINTED', x1 + 52, y0 + 268, '600 26px PM', '#fafaf7');
        c.restore();
      }
    }
    c.restore();
  }

  // ---- ENDING: Dim-out table + glowing 73° callout + sober archival closing slate (5.4 s hold) ----
  const endK = eo(seg(t, HIT.endCard, HIT.endCard + 0.7));
  if (endK > 0) {
    // Small red-line callout pointing to the glowing 73° line on the central vellum plate
    const g73 = w2s(toW(IT.doc4, [LAY.doc4.plot[0] + 0.73 * (LAY.doc4.plot[2] - LAY.doc4.plot[0]), LAY.doc4.plot[1] + 90]), cam);
    c.save(); c.globalAlpha = endK;
    dot(c, g73, 4.5, RED);
    c.strokeStyle = RED; c.lineWidth = 2;
    c.beginPath(); c.moveTo(g73[0], g73[1]); c.lineTo(g73[0] + 74, g73[1] - 58); c.lineTo(g73[0] + 124, g73[1] - 58); c.stroke();
    plate(c, g73[0] + 130, g73[1] - 88, 356, 62, 0.92);
    c.fillStyle = RED; c.fillRect(g73[0] + 130, g73[1] - 88, 3, 62);
    text(c, 'end-73', '73° VANISHING STABILITY · > 63 KT', g73[0] + 148, g73[1] - 50, '500 17px PM', PAPER_W);

    // Bottom-left archival closing title card (independent documentary credit only)
    const x = 92, y = 734;
    wipe(c, x - 32, y - 92, 860, 276, endK);
    plate(c, x - 28, y - 82, 790, 248, 0.96);
    text(c, 'end-title', 'The Missing Red Line', x, y, '600 62px SS', 'rgba(250,250,247,0.98)');
    c.fillStyle = RED; c.fillRect(x, y + 24, 710, 2.5);
    text(c, 'end-s1', 'UK MAIB REPORT NO. 22/2026', x, y + 66, '500 22px PM', 'rgba(248,248,245,0.92)');
    text(c, 'end-s2', 'WOLFSON UNIT REPORT 2980mp-ms REV 9 · MARCH 2026', x, y + 102, '400 20px PM', PAPER_M);
    text(c, 'end-s3', 'University of Southampton · Intact Stability & Wind-Heeling Reconstruction', x, y + 138, '400 18px PS', 'rgba(220,224,230,0.68)', { pass: true });
    c.restore();
  }

  subtitles(c, t);
}

// ---------------- WebGL uniforms ----------------
function setU(st, t) {
  if (!gl) return;
  const cam = st.cam;
  gl.uniform2f(U('uCam'), ...cam.c);
  gl.uniform1f(U('uZ'), cam.z);
  gl.uniform1f(U('uRot'), cam.th);
  gl.uniform1f(U('uT'), t);
  const lightVal = 1.0 - 0.89 * ss(seg(t, HIT.tableDim, HIT.tableDim + 2.4));
  gl.uniform1f(U('uLight'), lightVal);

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
  gl.uniform1f(U('uSceneDim'), 0.30 * ss(seg(t, HIT.compare - 0.1, HIT.compare + 0.4)) * (1 - ss(seg(t, HIT.rise4, HIT.rise4 + 0.5))));

  gl.uniform3f(U('uD1Lit'), sweep(t, HIT.litBuilder, 1.1), sweep(t, HIT.litPros, 1.1), sweep(t, HIT.litPros + 1.8, 1.0));
  gl.uniform1f(U('uD1Dim'), ss(seg(t, HIT.litBuilder - 0.3, HIT.litBuilder + 0.4)) * (1 - ss(seg(t, HIT.drop1 - 0.6, HIT.drop1))));

  gl.uniform4f(U('uD2Lit'), sweep(t, HIT.litWolf1, 0.9), sweep(t, HIT.litWolf1 + 0.35, 0.9), sweep(t, HIT.litWolf2, 0.9), sweep(t, HIT.litWolf2 + 0.35, 0.9));
  gl.uniform1f(U('uD2Dim'), ss(seg(t, HIT.dive1 + 0.7, HIT.dive1 + 1.4)) * (1 - ss(seg(t, HIT.rise1, HIT.rise1 + 0.5))));

  gl.uniform4f(U('uD3Lit'), sweep(t, HIT.litBook1, 0.95), sweep(t, HIT.pull84, 0.95), sweep(t, HIT.litBlank, 0.95), sweep(t, HIT.litBlank + 0.35, 0.95));
  gl.uniform1f(U('uD3Dim'), ss(seg(t, HIT.dive2 + 0.7, HIT.dive2 + 1.4)) * (1 - ss(seg(t, HIT.rise2, HIT.rise2 + 0.5))));

  gl.uniform4f(U('uD5Lit'), sweep(t, HIT.litQ1, 0.85), sweep(t, HIT.litQ2, 0.85), sweep(t, HIT.litQ3, 0.85), sweep(t, HIT.verdict, 0.5));
  gl.uniform1f(U('uD5Dim'), ss(seg(t, HIT.dive4 + 0.6, HIT.dive4 + 1.2)) * (1 - ss(seg(t, HIT.rise4, HIT.rise4 + 0.5))));
}

// ---------------- page contract & sound events ----------------
window.DUR = DUR;
window.EV = [
  { t: HIT.lift0,      type: 'loupe_lift' },
  { t: HIT.litBuilder, type: 'paper_lit' },
  { t: HIT.litPros,    type: 'paper_lit' },
  { t: HIT.drop1,      type: 'loupe_drop' },
  { t: HIT.dive1,      type: 'lens_push' },
  { t: HIT.litWolf1,   type: 'paper_lit' },
  { t: HIT.litWolf2,   type: 'card_pull' },
  { t: HIT.rise1,      type: 'loupe_lift' },
  { t: HIT.drop2,      type: 'loupe_drop' },
  { t: HIT.dive2,      type: 'lens_push' },
  { t: HIT.litBook1,   type: 'paper_lit' },
  { t: HIT.pull84,     type: 'card_pull' },
  { t: HIT.litBlank,   type: 'stamp_omitted' },
  { t: HIT.rise2,      type: 'loupe_lift' },
  { t: HIT.drop3,      type: 'loupe_drop' },
  { t: HIT.dive3,      type: 'lens_push' },
  { t: HIT.gzCollapse, type: 'gz_collapse' },
  { t: HIT.gzGust,     type: 'gust_sweep' },
  { t: HIT.gzCapsize,  type: 'gz_breach' },
  { t: HIT.rise3,      type: 'loupe_lift' },
  { t: HIT.drop4,      type: 'loupe_drop' },
  { t: HIT.dive4,      type: 'lens_push' },
  { t: HIT.litQ1,      type: 'paper_lit' },
  { t: HIT.litQ2,      type: 'paper_lit' },
  { t: HIT.litQ3,      type: 'paper_lit' },
  { t: HIT.verdict,    type: 'pen_strike' },
  { t: HIT.rise4,      type: 'loupe_lift' },
  { t: HIT.tableDim,   type: 'table_switch_off' },
];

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

async function load() {
  for (const f of ['400 20px PM', '500 20px PM', '600 20px PM', '400 20px PS', '500 20px PS', '600 20px PS', '400 20px SS', '600 20px SS']) {
    await document.fonts.load(f);
  }
  try { const r = await fetch('assets/tex/layout.json'); if (r.ok) LAY = await r.json(); } catch {}
  try {
    let r = await fetch('cues.json');
    if (!r.ok) r = await fetch('out/cues.json');
    if (r.ok) CUES = await r.json();
  } catch {}
  window.SUBCHECK_CUES = CUES;

  if (!NOGL) {
    initGL();
    const files = ['p1_sea.jpg', 'p1_sea_mask.png', 'doc1_inquiry.jpg', 'doc2_wolfson.jpg', 'doc3_booklet.jpg', 'doc4_gzplate.jpg', 'doc5_maib.jpg'];
    const samp  = ['tP1', 'tP1m', 'tD1', 'tD2', 'tD3', 'tD4', 'tD5'];
    const ims = await Promise.all(files.map(f => img('assets/tex/' + f)));
    ims.forEach((im, i) => { tex(i, im); gl.uniform1i(U(samp[i]), i); });
    gl.uniform4f(U('uP1'), ...itU(IT.p1));
    gl.uniform4f(U('uD1'), ...itU(IT.doc1));
    gl.uniform4f(U('uD2'), ...itU(IT.doc2));
    gl.uniform4f(U('uD3'), ...itU(IT.doc3));
    gl.uniform4f(U('uD4'), ...itU(IT.doc4));
    gl.uniform4f(U('uD5'), ...itU(IT.doc5));
    gl.uniform4f(U('bD1a'), ...LAY.doc1.builder);
    gl.uniform4f(U('bD1b'), ...LAY.doc1.pros);
    gl.uniform4f(U('bD1c'), ...LAY.doc1.maib);
    gl.uniform4f(U('bD2a'), ...LAY.doc2.uof);
    gl.uniform4f(U('bD2b'), ...LAY.doc2.wolf);
    gl.uniform4f(U('bD2c'), ...LAY.doc2.rep);
    gl.uniform4f(U('bD2d'), ...LAY.doc2.date);
    gl.uniform4f(U('bD3a'), ...LAY.doc3.sail);
    gl.uniform4f(U('bD3b'), ...LAY.doc3.avs);
    gl.uniform4f(U('bD3c'), ...LAY.doc3.anch);
    gl.uniform4f(U('bD3d'), ...LAY.doc3.na);
    gl.uniform4f(U('bD5a'), ...LAY.doc5.q1);
    gl.uniform4f(U('bD5b'), ...LAY.doc5.q2);
    gl.uniform4f(U('bD5c'), ...LAY.doc5.q3);
    gl.uniform4f(U('bD5d'), ...LAY.doc5.none);
  }
}

load().then(() => { window.render(0); window.READY = true; });
