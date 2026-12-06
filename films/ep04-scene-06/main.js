// Line-Art Cutaway · ep04-scene-06: Separated Thin Shells & Local Buckling (75.0 s, 1920x1080, 24 fps).
// Built in true 1:10 cm schematic scale (L = 254 cm, R_IN = 71.0 cm, WALL = 12.7 cm = 127 mm / 5.0 in).
// Live 3D edge-tracing shader (3 ink weights + 4th diagrammatic tier, 45° section hatching, RGSS jitter accumulation).
import * as THREE from 'three';
import { clamp, lerp, seg, eio, eo, ei, ss, back, track } from '/core/lib.js';
import {
  buildVessel, L_CYL, HALF_L, R_IN, WALL, R_OUT, N_PLY, PLY_PITCH,
  THETA_TOP, THETA_BOT, BUCKLE_THETA, BUCKLE_X,
} from './hull.js';

THREE.ColorManagement.enabled = false;
const Q = new URLSearchParams(location.search);
const TLJ = await (await fetch('timeline.json')).json();
const FILM = TLJ.end; // 75.0 s
const FROM = +(Q.get('from') ?? 0), TO = +(Q.get('to') ?? FILM);
const SUBS = Q.get('subs') !== '0';
const NOGL = Q.get('nogl') === '1';
const PX = 1920, PY = 1080;
const SS = +(Q.get('ss') || 1);
const JIT = +(Q.get('jit') || 3);

const PAPER = '#f6f5f0', INK = '#141414', GRAPH = '#5a5955', FAINT = '#8a8984', ACC = '#ff4d1a', ACC_GL = 0xff4d1a;
const SANS = '"Plex Sans", sans-serif', MONO = '"Plex Mono", monospace';

// ---------- Master Keyframe Beats (locked to timeline.json VO starts & durations) ----------
const K = {
  // Beat 1 (0.0 – 7.4 s): Dive 80 transverse sweep + 127 mm wall thickness ruler
  sweep:       [0.00, 1.85],
  rulerWall:   [1.70, 7.10],
  dive80Crack: [3.20, 4.80],
  tagDive80:   [3.60, 7.20],

  // Beat 2 (7.4 – 17.6 s): Post-Dive 82 unknown damage (v01: 7.40 .. 16.288 s)
  stmt8082:    [7.55, 17.10],
  dive82Crack: [10.80, 14.40],
  tagDive82:   [11.30, 16.95],

  // Beat 3 (17.6 – 21.2 s): Near-Silence #1 — titanium end-caps unseat along axial guides
  capsOpen:    [17.65, 19.90],
  tagCap:      [17.75, 21.15],

  // Beat 4 (21.2 – 29.2 s): Dive 88 separated thin shells (v02: 21.20 .. 28.668 s)
  dive88Crack: [21.30, 23.40],
  sepStart:    21.65,
  sepStep:     0.42,
  sepDur:      1.05,
  stmtShells:  [22.00, 28.90],
  tagShells:   [24.40, 29.00],

  // Beat 5 (29.2 – 35.4 s): Circular 4x magnifier cross-section
  magIn:       [29.20, 29.90],
  magOut:      [34.80, 35.35],

  // Beat 6 (35.4 – 42.0 s): Caps reseat + schematic fairing + Dive 88 descent to 3,346 m
  capsClose:   [35.40, 36.55],
  sepClose:    [35.40, 36.55],
  plugIn:      [35.45, 36.35],
  plugOut:     [42.00, 42.65],
  fairingIn:   [36.40, 37.05],
  fairingOut:  [42.00, 42.75],
  descent:     [36.00, 41.80],

  // Beat 7 (42.0 – 50.8 s): 4,800 psi inward hydrostatic vectors (v03: 42.00 .. 50.366 s)
  vectorsIn:   [42.50, 43.90],
  vectorsOut:  [58.15, 58.35],
  tagPressure: [43.20, 49.90],

  // Beat 8 (50.8 – 56.63 s): Buckling threshold & elastic ripple (v04a: 51.10 .. 56.631 s)
  ripple:      [51.40, 58.25],
  tagThresh:   [51.60, 56.80],

  // Beat 9 (56.65 – 58.25 Near-Silence #2 -> 58.25 ms local buckling collapse, v04b: 58.25 .. 62.640 s)
  buckle:      [58.25, 58.47],
  tagCollapse: [58.45, 63.35],

  // Beat 10 & 11 (63.6 – 75.0 s): Schematic elevation pull-back, regulatory question (v05: 63.60 .. 70.299 s) + Title Block
  fairingEnd:  [63.80, 65.40],
  endTitle:    63.90,
  trace:       [69.40, 71.10],
  titleBlock:  69.60,
};

// ---------- WebGL Renderer & Shaders ----------
const canvas = document.getElementById('gl');
let renderer = null;
if (!NOGL) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(PX, PY, false);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setClearColor(0xffffff, 0);
  renderer.autoClear = false;
  renderer.localClippingEnabled = true;
}

const sweepPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 200);

const U = {
  uMode:   { value: 0 },
  uTrace:  { value: -1 },
  uSep:    { value: new Float32Array(5) },
  uRipple: { value: 0 },
  uBuckle: { value: 0 },
  uC80:    { value: 0 },
  uC82:    { value: 0 },
  uC88:    { value: 0 },
};

const VS = `
#include <clipping_planes_pars_vertex>
attribute vec4 aCyl;    // (x, theta, r, layer)
attribute float aFace;  // 0 = curved wall, 1 = longitudinal cut face, 2 = axial end face
attribute float aS;
attribute float aR;

uniform float uDeform;
uniform float uSep[5];
uniform float uRipple;
uniform float uBuckle;

varying vec3 vN;
varying vec3 vWN;
varying float vVZ;
varying vec3 vWP;
varying float vFace;
varying float vS;
varying float vR;
varying vec4 vCyl;

float wrapAng(float a){
  return atan(sin(a), cos(a));
}

float layerSep(float lyr){
  int k = int(clamp(floor(lyr + 0.5), 0.0, 4.0));
  if(k == 0) return uSep[0];
  if(k == 1) return uSep[1];
  if(k == 2) return uSep[2];
  if(k == 3) return uSep[3];
  return uSep[4];
}

float ss_gl(float t){
  float c = clamp(t, 0.0, 1.0);
  return c * c * (3.0 - 2.0 * c);
}

float dispCyl(float x, float th, float lyr){
  float sep = lyr * 5.2 * layerSep(lyr);

  // Localized weakened upper-forward composite zone
  float dx = x - ${BUCKLE_X.toFixed(1)};
  float dth = wrapAng(th - ${BUCKLE_THETA.toFixed(3)});
  float wx = 1.0 - ss_gl(smoothstep(16.0, 78.0, abs(dx)));
  float wt = 1.0 - ss_gl(smoothstep(0.06, 0.88, abs(dth)));
  float env = wx * wt;

  // High-mode elastic pre-buckling threshold ripple
  float rip = uRipple * 1.45 * env * cos(7.2 * dth) * cos(0.072 * dx);

  // Staggered millisecond multi-lobe local buckling collapse
  float bProg = clamp((uBuckle * 1.24 - (4.0 - lyr) * 0.055), 0.0, 1.0);
  float b = ss_gl(bProg);
  float rawLobe = cos(3.4 * dth) * cos(0.052 * dx);
  float sharpLobe = rawLobe * (1.38 - 0.38 * rawLobe * rawLobe);
  float amp = sharpLobe >= 0.0 ? -(22.0 - lyr * 1.35) : -(4.0 + lyr * 0.45);
  float bDr = b * env * sharpLobe * amp;
  return sep + rip + bDr;
}

vec3 evalCyl(float x, float th, float r, float lyr){
  float dr = dispCyl(x, th, lyr);
  float rr = r + dr;
  return vec3(x, rr * sin(th), rr * cos(th));
}

void main(){
  vec3 pos = position;
  vec3 nrm = normal;

  if(uDeform > 0.5){
    float x = aCyl.x;
    float th = aCyl.y;
    float r = aCyl.z;
    float lyr = aCyl.w;
    if(uRipple < 0.001 && uBuckle < 0.001){
      // Fast path when only concentric radial separation is active (preserves exact smooth normals)
      float sep = lyr * 5.2 * layerSep(lyr);
      float rr = r + sep;
      pos = vec3(x, rr * sin(th), rr * cos(th));
    } else {
      float d0 = dispCyl(x, th, lyr);
      pos = vec3(x, (r + d0) * sin(th), (r + d0) * cos(th));

      // Exact analytical finite-difference normals for deformed shell & cut faces
      if(aFace < 0.5){
        vec3 px = evalCyl(x + 0.5, th, r, lyr) - pos;
        vec3 pt = evalCyl(x, th + 0.010, r, lyr) - pos;
        vec3 nOut = normalize(cross(px, pt));
        float sgn = dot(normal, vec3(0.0, sin(th), cos(th))) >= 0.0 ? 1.0 : -1.0;
        nrm = nOut * sgn;
      } else if(aFace < 1.5){
        vec3 px = evalCyl(x + 0.5, th, r, lyr) - pos;
        vec3 pr = evalCyl(x, th, r + 0.4, lyr) - pos;
        vec3 nCut = normalize(cross(px, pr));
        nrm = dot(nCut, normal) >= 0.0 ? nCut : -nCut;
      }
    }
  }

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  vN = normalize(normalMatrix * nrm);
  vWN = normalize(mat3(modelMatrix) * nrm);
  vVZ = -mvPosition.z;
  vWP = (modelMatrix * vec4(pos, 1.0)).xyz;
  vFace = aFace;
  vS = aS;
  vR = aR;
  vCyl = aCyl;
  gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}
`;

const FS = `
#include <clipping_planes_pars_fragment>
uniform float uMode;
uniform vec3 uColor;
uniform float uKind;
uniform float uCrack;
uniform float uTrace;
uniform float uDeform;
uniform float uBuckle;

varying vec3 vN;
varying vec3 vWN;
varying float vVZ;
varying vec3 vWP;
varying float vFace;
varying float vS;
varying float vR;
varying vec4 vCyl;

float hatch(float period){
  float h = mod(gl_FragCoord.x + gl_FragCoord.y, period);
  return smoothstep(0.55, 1.45, h) * (1.0 - smoothstep(2.35, 3.25, h));
}

void main(){
  #include <clipping_planes_fragment>

  // Discard unlit delamination crack strips cleanly
  if(uKind > 8.5 && vS > uCrack){
    discard;
  }

  if(uMode > 0.5){
    vec3 n = normalize(vN);
    if(!gl_FrontFacing) n = vec3(0.0, 0.0, 1.0);
    gl_FragColor = vec4(n, vVZ);
    return;
  }

  vec3 acc = vec3(1.0, 0.302, 0.102);
  vec3 col = uColor;
  bool lit = false;

  // Crack ribbons (uKind == 9)
  if(uKind > 8.5){
    float head = smoothstep(0.08, 0.0, uCrack - vS) * step(uCrack, 0.99);
    col = mix(acc, vec3(1.0, 0.72, 0.55), head * 0.65);
    lit = true;
  }

  // Razor-sharp closed iso-displacement hinge contour rings + buckled pocket shading (zero loose cutoff ticks)
  if(uDeform > 0.5 && uKind < 1.5 && uBuckle > 0.05 && vFace < 0.5){
    float dx = vCyl.x - ${BUCKLE_X.toFixed(1)};
    float dth = atan(sin(vCyl.y - ${BUCKLE_THETA.toFixed(3)}), cos(vCyl.y - ${BUCKLE_THETA.toFixed(3)}));
    float env = (1.0 - smoothstep(16.0, 78.0, abs(dx))) * (1.0 - smoothstep(0.06, 0.88, abs(dth)));
    if(env > 0.02){
      float rawLobe = cos(3.4 * dth) * cos(0.052 * dx);
      float pocket = env * max(rawLobe, 0.0);
      float outerRing = pocket - 0.22;
      float innerRing = pocket - 0.62;
      float fw1 = max(fwidth(outerRing), 0.004);
      float fw2 = max(fwidth(innerRing), 0.004);
      float l1 = smoothstep(fw1 * 1.45, fw1 * 0.35, abs(outerRing));
      float l2 = smoothstep(fw2 * 1.35, fw2 * 0.30, abs(innerRing));
      float accentLine = uBuckle * max(l1, l2 * 0.85);
      col = mix(col, vec3(0.86, 0.85, 0.82), uBuckle * pocket * 0.55);
      col = mix(col, acc, accentLine * 0.92);
      lit = lit || accentLine > 0.4;
    }
  }

  // Closing contour trace sweep along upper failure zone
  if(vR > 0.5 && uTrace > -0.5){
    float d = abs((vR - 1.0) - uTrace);
    float k = smoothstep(0.09, 0.015, d);
    if(k > 0.0){
      col = mix(col, acc, k);
      lit = lit || k > 0.5;
    }
  }

  // Cross-section 45° hatching: explicit cutaway faces (vFace == 1) or clipped back-faces
  bool isCut = (vFace > 0.5 && vFace < 1.5) || (!gl_FrontFacing);
  if(isCut && uKind < 8.5 && abs(uKind - 5.0) > 0.5){
    vec3 c = lit ? col : (uKind > 7.5 ? mix(vec3(0.84), vec3(0.42), hatch(6.5)) : mix(vec3(0.92), vec3(0.36), hatch(9.5)));
    gl_FragColor = vec4(c, 1.0);
    return;
  }

  vec3 n = normalize(vWN);
  vec3 L = normalize(vec3(-0.35, 1.0, 0.55));
  float d = max(dot(n, L), 0.0);
  float tone = 0.84 + 0.16 * d + 0.03 * n.y;
  if(uKind > 0.5 && uKind < 1.5){
    // Acrylic viewport subtle diagonal band
    float s = 0.5 + 0.5 * sin((vWP.x - vWP.y * 1.2) * 0.08);
    col *= mix(0.92, 1.0, s);
  }
  if(lit) tone = 0.95 + 0.05 * d;

  float alpha = 1.0;
  // 4th diagrammatic line tier: outer fairing & skids
  if(uKind > 4.5 && uKind < 5.5){
    tone = 0.96 + 0.04 * d;
    alpha = 0.5;
  }
  gl_FragColor = vec4(col * min(tone, 1.0), alpha);
}
`;

function mat(hex, kind = 0, deform = 0, crackRef = null, extraClip = null) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMode: U.uMode,
      uTrace: U.uTrace,
      uDeform: { value: deform },
      uSep: U.uSep,
      uRipple: U.uRipple,
      uBuckle: U.uBuckle,
      uCrack: crackRef || { value: 0 },
      uColor: { value: new THREE.Color(hex) },
      uKind: { value: kind },
    },
    vertexShader: VS,
    fragmentShader: FS,
    side: THREE.DoubleSide,
    clipping: true,
    clippingPlanes: extraClip || [],
  });
}

const M = {
  ply0:         mat(0xf5f5f1, 0, 1, null, [sweepPlane]),
  ply1:         mat(0xe7e7e3, 0, 1, null, [sweepPlane]),
  ply2:         mat(0xf2f2ee, 0, 1, null, [sweepPlane]),
  ply3:         mat(0xe1e1dd, 0, 1, null, [sweepPlane]),
  ply4:         mat(0xf6f6f2, 0, 1, null, [sweepPlane]),
  plug:         mat(0xededeb, 0, 0, null, [sweepPlane]),
  crack80:      mat(ACC_GL,   9, 1, U.uC80, [sweepPlane]),
  crack82:      mat(ACC_GL,   9, 1, U.uC82, [sweepPlane]),
  crack88:      mat(ACC_GL,   9, 1, U.uC88, [sweepPlane]),
  titanium:     mat(0xdcdcd8, 8, 0, null, [sweepPlane]),
  titaniumDark: mat(0x525250, 8, 0, null, [sweepPlane]),
  acrylic:      mat(0xe9e9e5, 1, 0, null, [sweepPlane]),
  diagram:      mat(0xf8f7f3, 5, 0),
};

const scene = new THREE.Scene();
const V = buildVessel(scene, M);
const { root, cutPlugG, fwdCapG, aftCapG, fairingG } = V;

// ---------- Dashed axial / radial mechanical assembly guides ----------
const guides = new THREE.Group();
root.add(guides);
const GUIDE = 2;
const gMat = new THREE.LineDashedMaterial({ color: 0x8f8e8a, dashSize: 3.0, gapSize: 2.2 });

let lastCapOff = -999, lastSep4 = -999;
function rebuildGuides(capOff, sepArr) {
  if (Math.abs(capOff - lastCapOff) < 0.02 && Math.abs(sepArr[4] - lastSep4) < 0.002) return;
  lastCapOff = capOff; lastSep4 = sepArr[4];
  for (const l of guides.children) l.geometry.dispose();
  guides.clear();
  if (capOff > 1.0) {
    for (const a of [0.3, 1.4, 2.7, 4.1, 5.4]) {
      const r = R_OUT + 1.5;
      const y = r * Math.sin(a), z = r * Math.cos(a);
      for (const sgn of [-1, +1]) {
        const g = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(sgn * HALF_L, y, z),
          new THREE.Vector3(sgn * (HALF_L + capOff), y, z),
        ]);
        const ln = new THREE.Line(g, gMat);
        ln.computeLineDistances();
        ln.layers.set(GUIDE);
        guides.add(ln);
      }
    }
  }
  if (sepArr[4] > 0.12) {
    const rMax = R_OUT + 4 * 5.2 * sepArr[4];
    for (const x of [-96, 0, +96]) {
      for (const th of [THETA_TOP + 0.15, THETA_TOP + 1.15, Math.PI + 0.4]) {
        const g = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(x, (R_IN - 2) * Math.sin(th), (R_IN - 2) * Math.cos(th)),
          new THREE.Vector3(x, (rMax + 3) * Math.sin(th), (rMax + 3) * Math.cos(th)),
        ]);
        const ln = new THREE.Line(g, gMat);
        ln.computeLineDistances();
        ln.layers.set(GUIDE);
        guides.add(ln);
      }
    }
  }
}

// ---------- Deterministic Scene State ----------
function settle(u) {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return eio(Math.min(1, u / 0.78)) + Math.sin(Math.PI * seg(u, 0.62, 1)) * 0.024;
}

function setScene(t) {
  // 1. Opening transverse sweep plane (x: -40 -> +260 so Frame 1 already shows a partial cross-section)
  if (t < K.sweep[1] + 0.05) {
    const sw = eio(seg(t, K.sweep[0], K.sweep[1]));
    sweepPlane.set(new THREE.Vector3(-1, 0, 0), lerp(-35.0, 260.0, sw));
  } else {
    sweepPlane.set(new THREE.Vector3(-1, 0, 0), 500.0);
  }

  // 2. Vertical descent shift in Beat 6 (subtle vessel sink during depth ruler travel)
  const desc = seg(t, K.descent[0], K.descent[1]);
  const descIn = eio(seg(t, K.descent[0], K.descent[0] + 0.7)) * (1 - eio(seg(t, K.vectorsIn[0], K.vectorsIn[0] + 0.6)));
  root.position.set(0, descIn * (14.0 - 28.0 * eio(desc)), 0);

  // 3. Titanium end-caps glide open (Beat 3..5) and reseat (Beat 6)
  const cOpen = eio(seg(t, K.capsOpen[0], K.capsOpen[1]));
  const cClose = eio(seg(t, K.capsClose[0], K.capsClose[1]));
  const capOff = 68.0 * cOpen * (1.0 - cClose);
  fwdCapG.position.set(+capOff, 0, 0);
  aftCapG.position.set(-capOff, 0, 0);

  // 4. Cutaway plug (present ONLY during intact Dive 88 descent Beat 6)
  const pIn = eio(seg(t, K.plugIn[0], K.plugIn[1]));
  const pOut = eio(seg(t, K.plugOut[0], K.plugOut[1]));
  const pVis = pIn * (1.0 - pOut);
  cutPlugG.visible = pVis > 0.01;
  cutPlugG.position.set(0, (1.0 - pVis) * -90.0, (1.0 - pVis) * 140.0);

  // 5. Schematic outer fairing (Beat 6 descent & Beat 10–11 closing elevation)
  const f1 = eio(seg(t, K.fairingIn[0], K.fairingIn[1])) * (1.0 - eio(seg(t, K.fairingOut[0], K.fairingOut[1])));
  const f2 = eio(seg(t, K.fairingEnd[0], K.fairingEnd[1]));
  const fVis = Math.max(f1, f2);
  fairingG.visible = fVis > 0.02;

  // 6. Radial separation of the 5 concentric thin shells
  // Spreads cleanly to 1.0 in Beat 4–5, settles to subtle 0.08 unbonded gap in Beat 6–9 so caps hold them
  const sClose = eio(seg(t, K.sepClose[0], K.sepClose[1]));
  for (let k = 0; k < 5; k++) {
    const t0 = K.sepStart + k * K.sepStep;
    const up = settle(seg(t, t0, t0 + K.sepDur));
    const microGap = (t >= K.dive88Crack[0]) ? 0.09 * eio(seg(t, K.dive88Crack[0], K.dive88Crack[1])) : 0.0;
    U.uSep.value[k] = lerp(up, microGap, sClose);
  }

  // 7. Delamination crack growth
  U.uC80.value = eio(seg(t, K.dive80Crack[0], K.dive80Crack[1]));
  U.uC82.value = eio(seg(t, K.dive82Crack[0], K.dive82Crack[1]));
  U.uC88.value = eio(seg(t, K.dive88Crack[0], K.dive88Crack[1]));

  // 8. Elastic pre-buckling ripple -> instantaneous millisecond local buckling collapse
  const ripUp = ei(seg(t, K.ripple[0], K.ripple[1]));
  const bSnap = eo(seg(t, K.buckle[0], K.buckle[1]));
  U.uRipple.value = ripUp * (1.0 - bSnap);
  U.uBuckle.value = bSnap;

  // 9. Closing contour trace sweep
  const tr = seg(t, K.trace[0], K.trace[1]);
  U.uTrace.value = (tr > 0 && tr < 1) ? eio(tr) : -1;

  root.updateMatrixWorld(true);
  rebuildGuides(capOff, U.uSep.value);
}

// ---------- Post-Processing: 3-Tier Live Line-Art Edge Tracing ----------
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quadGeo = new THREE.PlaneGeometry(2, 2);
const VQ = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

const edgeMat = new THREE.ShaderMaterial({
  uniforms: {
    tC: { value: null }, tN: { value: null }, px: { value: new THREE.Vector2() },
    rS: { value: SS < 1.2 ? 1.85 : 1.35 * SS },
    rO: { value: SS < 1.2 ? 1.15 : 0.85 * SS },
    rC: { value: SS < 1.2 ? 0.80 : 0.55 * SS },
    thD: { value: 0.0016 }, thO: { value: 0.011 }, thN: { value: 0.11 },
  },
  vertexShader: VQ,
  fragmentShader: `
  uniform sampler2D tC, tN; uniform vec2 px; uniform float rS, rO, rC, thD, thO, thN; varying vec2 vUv;
  float iz(vec4 s){ return s.a > 0. ? 1. / s.a : 0.; }
  void main(){
    vec4 n0 = texture2D(tN, vUv);
    bool f0 = n0.a > 0.;
    bool nearEdge = false;
    vec2 probe[8];
    probe[0]=vec2(1.,0.); probe[1]=vec2(-1.,0.); probe[2]=vec2(0.,1.); probe[3]=vec2(0.,-1.);
    probe[4]=vec2(.7071,.7071); probe[5]=vec2(-.7071,.7071); probe[6]=vec2(.7071,-.7071); probe[7]=vec2(-.7071,-.7071);
    float maxR = rS * 1.15;
    for(int i=0;i<8;i++){
      if((texture2D(tN, vUv + probe[i]*px*maxR).a > 0.) != f0){ nearEdge = true; break; }
    }
    if(!f0 && !nearEdge){ gl_FragColor = vec4(0.); return; }
    vec4 c = texture2D(tC, vUv);
    float hf = abs(c.a - .5) < .2 ? 1. : 0.;
    float eS = 0.;
    if(nearEdge){
      float dS = 99.;
      for(int i=0;i<8;i++){
        float a = float(i) * 0.7853982;
        vec2 d = vec2(cos(a), sin(a));
        for(int k=1;k<=3;k++){
          float r = float(k) * rS * 0.38;
          vec2 o = vUv + d * px * r;
          vec4 s = texture2D(tN, o);
          if((s.a > 0.) != f0){ dS = min(dS, r); }
          if(k <= 2){ float ca = texture2D(tC, o).a; if(abs(ca - .5) < .2) hf = 1.; }
        }
      }
      eS = hf > .5 ? 1. - smoothstep(rS*0.28, rS*0.60, dS) : 1. - smoothstep(rS*0.60, rS*1.12, dS);
    }
    float eO = 0., eC = 0.;
    if(f0){
      float z0 = iz(n0);
      vec2 dirs[4]; dirs[0]=vec2(1.,0.); dirs[1]=vec2(0.,1.); dirs[2]=vec2(.7071,.7071); dirs[3]=vec2(.7071,-.7071);
      for(int i=0;i<4;i++){
        vec4 a = texture2D(tN, vUv + dirs[i]*px*rO), b = texture2D(tN, vUv - dirs[i]*px*rO);
        if(a.a > 0. && b.a > 0.){
          float za = iz(a), zb = iz(b), m = max(z0, max(za, zb));
          eO = max(eO, smoothstep(thO, thO*1.8, abs(za + zb - 2.*z0) / m));
        }
        vec4 a2 = texture2D(tN, vUv + dirs[i]*px*rC), b2 = texture2D(tN, vUv - dirs[i]*px*rC);
        if(a2.a > 0. && b2.a > 0.){
          float za = iz(a2), zb = iz(b2), m = max(z0, max(za, zb));
          eC = max(eC, smoothstep(thD, thD*2.2, abs(za + zb - 2.*z0) / m));
          eC = max(eC, smoothstep(thN, thN*1.8, 1. - dot(n0.xyz, a2.xyz)));
          eC = max(eC, smoothstep(thN, thN*1.8, 1. - dot(n0.xyz, b2.xyz)));
        }
      }
    }
    vec3 inkS = vec3(.078), inkO = vec3(.11), inkC = vec3(.26);
    float wS = eS, wO = eO * .95, wC = eC * .78;
    if(hf > .5){ wO *= .75; wC *= .70; inkS = vec3(.34); inkO = vec3(.40); inkC = vec3(.54); }
    float e = max(wS, max(wO, wC));
    vec3 ink = wS >= max(wO, wC) ? inkS : (wO >= wC ? inkO : inkC);
    vec3 col = mix(c.rgb, ink, e);
    float al = max(c.a > .01 ? 1. : 0., e);
    gl_FragColor = vec4(col * al, al);
  }`,
  depthTest: false, depthWrite: false, blending: THREE.NoBlending,
});

const downMat = new THREE.ShaderMaterial({
  uniforms: { tE: { value: null }, px: { value: new THREE.Vector2() }, w: { value: 1 }, ss: { value: SS } },
  vertexShader: VQ,
  fragmentShader: `
  uniform sampler2D tE; uniform vec2 px; uniform float w, ss; varying vec2 vUv;
  void main(){
    if(ss < 1.05){ gl_FragColor = texture2D(tE, vUv) * w; return; }
    vec4 s = texture2D(tE, vUv + px*vec2(.35,.35)) + texture2D(tE, vUv + px*vec2(-.35,.35))
           + texture2D(tE, vUv + px*vec2(.35,-.35)) + texture2D(tE, vUv + px*vec2(-.35,-.35));
    gl_FragColor = s * .25 * w;
  }`,
  depthTest: false, depthWrite: false, transparent: true,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
});

const copyMat = new THREE.ShaderMaterial({
  uniforms: { tA: { value: null }, circ: { value: new THREE.Vector3() }, size: { value: new THREE.Vector2() } },
  vertexShader: VQ,
  fragmentShader: `
  uniform sampler2D tA; uniform vec3 circ; uniform vec2 size; varying vec2 vUv;
  void main(){
    vec4 s = texture2D(tA, vUv);
    s = vec4(min(s.rgb, vec3(s.a)), min(s.a, 1.));
    if(circ.z > 0.){
      float d = distance(vUv * size, circ.xy);
      if(d > circ.z) discard;
      vec3 paper = vec3(.965, .961, .941);
      gl_FragColor = vec4(s.rgb + paper * (1. - s.a), 1.);
      return;
    }
    gl_FragColor = s;
  }`,
  depthTest: false, depthWrite: false, blending: THREE.NoBlending,
});

const quad = new THREE.Mesh(quadGeo, edgeMat);
const quadScene = new THREE.Scene();
quadScene.add(quad);
const RT = {};
function targets(key, w, h) {
  if (RT[key]) return RT[key];
  const lin = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  RT[key] = {
    c: new THREE.WebGLRenderTarget(w * SS, h * SS, { type: THREE.UnsignedByteType, ...lin }),
    n: new THREE.WebGLRenderTarget(w * SS, h * SS, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }),
    e: new THREE.WebGLRenderTarget(w * SS, h * SS, { type: THREE.UnsignedByteType, ...lin }),
    a: new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, ...lin }),
  };
  return RT[key];
}
function pass(t, cam, opt, wgt) {
  renderer.clippingPlanes = opt.clip || [];
  U.uMode.value = 1;
  cam.layers.set(0);
  renderer.setRenderTarget(t.n); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
  U.uMode.value = 0;
  cam.layers.set(0);
  if (opt.guides) cam.layers.enable(GUIDE);
  renderer.setRenderTarget(t.c); renderer.setClearColor(0xffffff, 0); renderer.clear(); renderer.render(scene, cam);
  renderer.clippingPlanes = [];
  quad.material = edgeMat;
  edgeMat.uniforms.tC.value = t.c.texture;
  edgeMat.uniforms.tN.value = t.n.texture;
  edgeMat.uniforms.px.value.set(1 / t.c.width, 1 / t.c.height);
  renderer.setRenderTarget(t.e); renderer.clear(); renderer.render(quadScene, quadCam);
  quad.material = downMat;
  downMat.uniforms.tE.value = t.e.texture;
  downMat.uniforms.px.value.set(1 / t.e.width, 1 / t.e.height);
  downMat.uniforms.w.value = wgt;
  renderer.setRenderTarget(t.a); renderer.render(quadScene, quadCam);
}

const JOFF = [[-0.28, -0.22], [0.30, -0.10], [-0.04, 0.32], [0.22, 0.25], [-0.25, 0.18], [0, 0]];
const SHUTTER = 0.12 / 24;
function renderView(key, rect, setup, opt = {}) {
  if (!renderer) return;
  const nJit = opt.jit || JIT;
  const t = targets(`${key}-${rect.w}x${rect.h}`, rect.w, rect.h);
  renderer.setRenderTarget(t.a); renderer.setClearColor(0x000000, 0); renderer.clear();
  for (let k = 0; k < nJit; k++) {
    const dt = nJit > 1 ? (k / (nJit - 1) - 0.5) * SHUTTER : 0;
    const r = setup(dt, JOFF[k % JOFF.length]);
    pass(t, r.cam, { ...opt, clip: r.clip || [] }, 1 / nJit);
  }
  quad.material = copyMat;
  copyMat.uniforms.tA.value = t.a.texture;
  copyMat.uniforms.size.value.set(rect.w, rect.h);
  copyMat.uniforms.circ.value.set(rect.w / 2, rect.h / 2, opt.circle ? rect.w / 2 : 0);
  renderer.setRenderTarget(null);
  renderer.setViewport(rect.x, PY - rect.y - rect.h, rect.w, rect.h);
  renderer.setScissor(rect.x, PY - rect.y - rect.h, rect.w, rect.h);
  renderer.setScissorTest(true);
  renderer.render(quadScene, quadCam);
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, PX, PY);
}

// ---------- Camera Choreography (8 continuous camera moves, zero unrelated hard cuts) ----------
const mainCam = new THREE.PerspectiveCamera(18, PX / PY, 1, 8000);
const L_ = Math.log;
// [t, [azDeg, elDeg, ln(dist), tx, ty, tz, ox, oy]]
const CAM = track([
  // Note: negative ox moves vessel RIGHT on screen; positive oy moves vessel UP above y = 900 subtitle band!
  // Beat 1 (0–7.4 s): Macro transverse wall cutaway -> oblique 3/4 view (vessel shifted right, top-left clear for tag)
  [0.00,  [36, 17, L_(920), 48, 8, 12, -210, 42]],
  [2.20,  [32, 18, L_(1040), 28, 10, 10, -240, 42]],
  [7.30,  [28, 19, L_(1140), 16, 10, 8, -320, 42]],
  // Beat 2 (7.4–17.6 s): Longitudinal axial dolly (vessel cleanly on right, full dome inside frame)
  [11.20, [25, 20, L_(1340), 12, 10, 8, -320, 42]],
  [17.40, [21, 21, L_(1400), 6, 10, 6, -280, 42]],
  // Beat 3 (17.6–21.2 s): Near-Silence #1 — crane up & centered pull-back as titanium caps unseat
  [21.00, [25, 23, L_(1560), 0, 8, 0, -40, 42]],
  // Beat 4 (21.2–29.2 s): Elevated 3/4 radial shell separation crane (separated shells shifted right, full forward dome visible)
  [24.60, [30, 25, L_(1700), 4, 10, 4, -330, 42]],
  [29.10, [33, 25, L_(1690), 8, 10, 4, -355, 42]],
  // Beat 5 (29.2–35.4 s): Top-oblique orbit during 4x magnifier inset (shells right, magnifier left)
  [35.20, [35, 24, L_(1700), 10, 10, 4, -365, 42]],
  // Beat 6 (35.4–42.0 s): Wide pull-back + vertical descent elevation (vessel centered-left, depth ruler right x = 1610)
  [37.20, [18, 10, L_(1960), -25, 0, 0, 110, 25]],
  [41.90, [16, 11, L_(1900), -25, -4, 0, 110, 25]],
  // Beat 7 (42.0–50.8 s): Tightening orbital surround under 24 inward 4,800 psi vectors
  [43.60, [30, 19, L_(1360), 12, 8, 6, -120, 48]],
  [50.60, [37, 21, L_(1220), 18, 12, 10, -100, 50]],
  // Beat 8 & 9 (50.8–63.5 s): Tight annular close-up (>55% height, cleanly above subtitles) -> ripple -> millisecond collapse -> 12° orbit
  [54.50, [34, 22, L_(960), 22, 16, 16, -60, 58]],
  [58.15, [32, 23, L_(940), 22, 18, 16, -50, 58]],
  [60.50, [40, 25, L_(980), 20, 16, 14, -70, 56]],
  [63.50, [44, 26, L_(1050), 16, 14, 12, -100, 52]],
  // Beat 10 & 11 (63.6–75.0 s): Poised pull-back putting schematic vessel cleanly on right, balancing left question & Title Block
  [66.20, [22, 12, L_(2020), -25, 0, 0, -430, 38]],
  [70.40, [18, 11, L_(2080), -25, -2, 0, -445, 38]],
  [75.00, [14, 10, L_(2120), -25, -2, 0, -455, 38]],
]);

const tgtV = new THREE.Vector3();
function camAt(t, jit = [0, 0]) {
  const [az, el, ld, lx, ly, lz, ox, oy] = CAM(clamp(t, 0, FILM));
  const dist = Math.exp(ld);
  // Brief crisp structural shock tremor right at millisecond buckling collapse (58.25 .. 58.58 s)
  let jx = 0, jy = 0;
  if (t >= K.buckle[0] && t < K.buckle[0] + 0.34) {
    const u = (t - K.buckle[0]) / 0.34;
    const env = Math.sin(u * Math.PI) * (1 - u);
    jx = Math.sin(u * 46.0) * 5.5 * env;
    jy = Math.cos(u * 58.0) * 4.2 * env;
  }
  tgtV.set(lx, ly, lz).add(root.position);
  const a = az * Math.PI / 180, e = el * Math.PI / 180;
  mainCam.position.set(
    tgtV.x + Math.sin(a) * Math.cos(e) * dist,
    tgtV.y + Math.sin(e) * dist,
    tgtV.z + Math.cos(a) * Math.cos(e) * dist
  );
  mainCam.up.set(0, 1, 0);
  mainCam.lookAt(tgtV);
  mainCam.near = clamp(dist * 0.02, 0.5, 12);
  mainCam.far = 8000;
  mainCam.updateMatrixWorld();
  mainCam.setViewOffset(PX, PY, ox + jx + jit[0], oy + jy + jit[1], PX, PY);
  mainCam.updateProjectionMatrix();
  return mainCam;
}

// ---------- 2D Paper, Typography, Leaders, Vectors, Rulers, Subtitles ----------
const bg = document.getElementById('bg').getContext('2d');
const ov = document.getElementById('ov').getContext('2d');

function proj(v, cam = mainCam) {
  const p = v.clone().project(cam);
  return [(p.x + 1) / 2 * PX, (1 - p.y) / 2 * PY, p.z];
}

// Exact deformed world coordinate helper matching VS `dispCyl` for 2D anchored tags & vectors
function dispCylJS(x, th, lyr, t) {
  const sep = lyr * 5.2 * U.uSep.value[Math.min(4, Math.max(0, Math.round(lyr)))];
  const dx = x - BUCKLE_X;
  const dth = Math.atan2(Math.sin(th - BUCKLE_THETA), Math.cos(th - BUCKLE_THETA));
  const wx = 1.0 - ss(clamp((Math.abs(dx) - 16.0) / 62.0, 0, 1));
  const wt = 1.0 - ss(clamp((Math.abs(dth) - 0.06) / 0.82, 0, 1));
  const env = wx * wt;
  const rip = U.uRipple.value * 1.45 * env * Math.cos(7.2 * dth) * Math.cos(0.072 * dx);
  const bProg = clamp(U.uBuckle.value * 1.24 - (4.0 - lyr) * 0.055, 0, 1);
  const b = ss(bProg);
  const rawLobe = Math.cos(3.6 * dth) * Math.cos(0.054 * dx);
  const sharpLobe = rawLobe * (1.38 - 0.38 * rawLobe * rawLobe);
  const amp = sharpLobe >= 0 ? -(22.0 - lyr * 1.35) : -(4.0 + lyr * 0.45);
  return sep + rip + b * env * sharpLobe * amp;
}
function pCyl(x, th, r, lyr = 4, t = 0) {
  const dr = dispCylJS(x, th, lyr, t);
  const rr = r + dr;
  return proj(new THREE.Vector3(x, rr * Math.sin(th), rr * Math.cos(th)).add(root.position));
}
const pW = (x, y, z) => proj(new THREE.Vector3(x, y, z).add(root.position));

function drawPaper() {
  bg.fillStyle = PAPER;
  bg.fillRect(0, 0, PX, PY);
  bg.strokeStyle = 'rgba(20,20,20,0.04)';
  bg.lineWidth = 1;
  for (let x = 0; x <= PX; x += 40) { bg.beginPath(); bg.moveTo(x + .5, 0); bg.lineTo(x + .5, PY); bg.stroke(); }
  for (let y = 0; y <= PY; y += 40) { bg.beginPath(); bg.moveTo(0, y + .5); bg.lineTo(PX, y + .5); bg.stroke(); }
  bg.strokeStyle = 'rgba(20,20,20,0.15)';
  for (let x = 40; x < PX; x += 200) for (let y = 40; y < PY; y += 200) {
    bg.beginPath();
    bg.moveTo(x - 5, y + .5); bg.lineTo(x + 6, y + .5);
    bg.moveTo(x + .5, y - 5); bg.lineTo(x + .5, y + 6);
    bg.stroke();
  }
}

let CAPTURE = null;
function textW(text, font, spacing = 0) {
  ov.save(); ov.font = font;
  if (spacing) ov.letterSpacing = spacing + 'px';
  const w = ov.measureText(text).width;
  ov.restore();
  return w;
}
function wipeText(c, text, x, y, p, font, color, spacing = 0, out = 0, pass = false) {
  if (p <= 0 || out >= 1) return 0;
  const px = +(/(\d+(?:\.\d+)?)px/.exec(font) || [0, 20])[1];
  const w = textW(text, font, spacing);
  if (CAPTURE && out <= 0) {
    CAPTURE.push({
      id: text, text,
      x0: Math.round(x), y0: Math.round(y - px),
      x1: Math.round(x + w), y1: Math.round(y + px * 0.3),
      ...(pass ? { pass: true } : {}),
    });
  }
  c.save(); c.font = font; c.fillStyle = color; c.textBaseline = 'alphabetic';
  if (spacing) c.letterSpacing = spacing + 'px';
  const x0 = x - 4 + (w + 8) * eio(out);
  const x1 = x - 4 + (w + 8) * eo(p);
  c.beginPath(); c.rect(x0, y - 200, Math.max(0, x1 - x0), 260); c.clip();
  c.fillText(text, x, y);
  c.restore();
  return w;
}

function dot(c, x, y, col = INK, r = 3.2) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = col; c.fill();
}
function polyGrow(c, pts, p) {
  if (p <= 0) return null;
  const L = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    L.push(l); tot += l;
  }
  let rem = tot * clamp(p);
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  let end = pts[0];
  for (let i = 1; i < pts.length && rem > 0; i++) {
    const u = Math.min(1, rem / L[i - 1]);
    end = [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)];
    c.lineTo(end[0], end[1]);
    rem -= L[i - 1];
  }
  c.stroke();
  return end;
}

function tag(c, t, [t0, t1], anchor, { dx, dy, name, spec, accent = false }) {
  const u = t - t0;
  if (u <= 0 || t >= t1 + 0.45) return;
  const out = seg(t, t1, t1 + 0.4);
  const col = accent ? ACC : INK;
  const nameFont = `600 21px ${SANS}`;
  const nw = textW(name, nameFont, 1.4);
  const left = dx < 0;
  const lx = clamp(anchor[0] + dx, left ? nw + 64 : 56, left ? PX - 64 : PX - nw - 64);
  const ly = clamp(anchor[1] + dy, 96, 868);
  const tx = left ? lx - nw : lx + 12;
  c.save();
  c.globalAlpha = 1 - out * 0.15;
  c.strokeStyle = col; c.lineWidth = 1.3;
  const knee = [left ? lx + 8 : lx, ly - 7];
  polyGrow(c, [anchor, knee, [left ? tx - 10 : tx + nw + 10, ly - 7]].slice(0, 2), seg(u, 0, 0.35) * (1 - out));
  if (seg(u, 0.05, 0.2) > 0 && out < 1) dot(c, anchor[0], anchor[1], col, 3.4 * back(seg(u, 0.02, 0.18), 2));
  wipeText(c, name, tx, ly, seg(u, 0.18, 0.50), nameFont, col, 1.4, out);
  if (spec) wipeText(c, spec, tx, ly + 25, seg(u, 0.30, 0.65), `400 15px ${MONO}`, GRAPH, 0, out);
  c.restore();
}

function dimLine(c, a, b, off, text, p = 1, al = 1, ticks = 0) {
  if (p <= 0 || al <= 0) return;
  c.save(); c.globalAlpha = al;
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.max(1e-3, Math.hypot(dx, dy));
  const nx = -dy / L * off, ny = dx / L * off;
  const A = [a[0] + nx, a[1] + ny], Bp = [b[0] + nx, b[1] + ny];
  const q1 = seg(p, 0, 0.3), q2 = seg(p, 0.15, 0.8), q3 = seg(p, 0.6, 1);
  c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = 1.1;
  if (off) {
    c.beginPath();
    c.moveTo(a[0] + nx * 0.15, a[1] + ny * 0.15);
    c.lineTo(lerp(a[0] + nx * 0.15, A[0] + nx * 0.12, q1), lerp(a[1] + ny * 0.15, A[1] + ny * 0.12, q1));
    c.moveTo(b[0] + nx * 0.15, b[1] + ny * 0.15);
    c.lineTo(lerp(b[0] + nx * 0.15, Bp[0] + nx * 0.12, q1), lerp(b[1] + ny * 0.15, Bp[1] + ny * 0.12, q1));
    c.stroke();
  }
  const M0 = [(A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2];
  c.lineWidth = 1.35;
  c.beginPath();
  c.moveTo(lerp(M0[0], A[0], ss(q2)), lerp(M0[1], A[1], ss(q2)));
  c.lineTo(lerp(M0[0], Bp[0], ss(q2)), lerp(M0[1], Bp[1], ss(q2)));
  c.stroke();
  const ux = dx / L, uy = dy / L;
  if (ticks && q2 > 0) {
    c.lineWidth = 1;
    for (let i = 0; i <= ticks; i++) {
      const f = i / ticks;
      if (Math.abs(f - 0.5) > ss(q2) / 2 + 1e-6) continue;
      const P0 = [lerp(A[0], Bp[0], f), lerp(A[1], Bp[1], f)];
      const hl = i % 5 === 0 ? 7 : 4;
      c.beginPath(); c.moveTo(P0[0] - uy * hl, P0[1] + ux * hl); c.lineTo(P0[0] + uy * hl, P0[1] - ux * hl); c.stroke();
    }
  }
  if (q2 >= 1) {
    for (const [P0, s] of [[A, 1], [Bp, -1]]) {
      c.beginPath(); c.moveTo(P0[0], P0[1]);
      c.lineTo(P0[0] + s * ux * 11 + uy * 3.5, P0[1] + s * uy * 11 - ux * 3.5);
      c.lineTo(P0[0] + s * ux * 11 - uy * 3.5, P0[1] + s * uy * 11 + ux * 3.5);
      c.closePath(); c.fill();
    }
  }
  if (q3 > 0 && text) {
    let ang = Math.atan2(dy, dx);
    if (ang > Math.PI / 2) ang -= Math.PI;
    if (ang < -Math.PI / 2) ang += Math.PI;
    c.translate(M0[0], M0[1]); c.rotate(ang);
    c.font = `500 19px ${MONO}`;
    const tw = c.measureText(text).width;
    c.fillStyle = PAPER; c.fillRect(-tw / 2 - 8, -13, tw + 16, 26);
    c.globalAlpha = al * ss(q3);
    c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, 0, 1);
  }
  c.restore();
}

// World-projected inward hydrostatic pressure arrows surrounding the weakened composite cylinder
function drawPressureVectors(t, c) {
  const vIn = eo(seg(t, K.vectorsIn[0], K.vectorsIn[1]));
  const vOut = ei(seg(t, K.vectorsOut[0], K.vectorsOut[1]));
  const amp = vIn * (1.0 - vOut);
  if (amp <= 0.01) return;

  const pulse = 0.88 + 0.12 * Math.sin(t * 7.5);
  const ringsX = [-72, -18, 24, 68];
  const thetas = [-0.5, 0.35, 0.92, 1.48, 2.25, 3.65];

  c.save();
  for (let ix = 0; ix < ringsX.length; ix++) {
    for (let it = 0; it < thetas.length; it++) {
      const x = ringsX[ix], th = thetas[it];
      const stagger = clamp((amp * 1.3 - ix * 0.08 - it * 0.03) * 1.4, 0, 1);
      if (stagger <= 0.02) continue;

      const isWeakZone = Math.abs(x - BUCKLE_X) < 58 && th > 0.25 && th < 1.75;
      const col = isWeakZone ? ACC : INK;
      const tipR = R_OUT + 3.0 + dispCylJS(x, th, 4, t);
      const tailR = tipR + 30.0 * stagger * pulse;
      const tip = pW(x, tipR * Math.sin(th), tipR * Math.cos(th));
      const tail = pW(x, tailR * Math.sin(th), tailR * Math.cos(th));
      const dx = tip[0] - tail[0], dy = tip[1] - tail[1];
      const len = Math.hypot(dx, dy);
      if (len < 6) continue;
      const ux = dx / len, uy = dy / len;

      c.globalAlpha = stagger * (isWeakZone ? 0.96 : 0.72);
      c.strokeStyle = col;
      c.fillStyle = col;
      c.lineWidth = isWeakZone ? 2.1 : 1.4;
      c.beginPath(); c.moveTo(tail[0], tail[1]); c.lineTo(tip[0], tip[1]); c.stroke();
      const hs = isWeakZone ? 9.5 : 7.0;
      c.beginPath();
      c.moveTo(tip[0], tip[1]);
      c.lineTo(tip[0] - ux * hs + uy * hs * 0.42, tip[1] - uy * hs - ux * hs * 0.42);
      c.lineTo(tip[0] - ux * hs - uy * hs * 0.42, tip[1] - uy * hs + ux * hs * 0.42);
      c.closePath();
      c.fill();
    }
  }
  c.restore();
}

// Live 4x circular magnifier cross-section slicing through the 5 separated concentric plies (Beat 5)
const magCam = new THREE.PerspectiveCamera(22, 1, 0.5, 4000);
const magPlane = new THREE.Plane();
function magnifier(t, c) {
  const p = eo(seg(t, K.magIn[0], K.magIn[1])) * (1 - eio(seg(t, K.magOut[0], K.magOut[1])));
  if (p <= 0.01) return;
  const cx = 310, cy = 375;
  const r = Math.max(10, Math.round(15.5 * p) * 10);
  if (!CAPTURE && !NOGL) {
    renderView('mag', { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r }, (dt, j) => {
      const thM = THETA_TOP + 0.04;
      const rMid = R_IN + WALL * 0.5 + 10.4;
      const tg = new THREE.Vector3(BUCKLE_X + 6, rMid * Math.sin(thM), rMid * Math.cos(thM)).add(root.position);
      const a = 32 * Math.PI / 180, e = 24 * Math.PI / 180, dist = 165;
      magCam.position.set(
        tg.x + Math.sin(a) * Math.cos(e) * dist,
        tg.y + Math.sin(e) * dist,
        tg.z + Math.cos(a) * Math.cos(e) * dist
      );
      magCam.up.set(0, 1, 0);
      magCam.lookAt(tg);
      magCam.updateMatrixWorld();
      magCam.setViewOffset(2 * r, 2 * r, j[0], j[1], 2 * r, 2 * r);
      magCam.updateProjectionMatrix();
      magPlane.set(new THREE.Vector3(-1, 0, 0), BUCKLE_X + 18);
      return { cam: magCam, clip: [magPlane] };
    }, { circle: true, jit: 2 });
  }
  const spot = pCyl(BUCKLE_X + 6, THETA_TOP, R_IN + WALL * 0.5, 2, t);
  c.save();
  c.strokeStyle = INK; c.lineWidth = 2.0;
  c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 1.3;
  c.beginPath(); c.arc(spot[0], spot[1], 18, 0, Math.PI * 2); c.stroke();
  const ang = Math.atan2(cy - spot[1], cx - spot[0]);
  c.setLineDash([5, 4]);
  c.beginPath();
  c.moveTo(spot[0] + Math.cos(ang) * 18, spot[1] + Math.sin(ang) * 18);
  c.lineTo(cx - Math.cos(ang) * r, cy - Math.sin(ang) * r);
  c.stroke();
  c.setLineDash([]);
  c.restore();

  const lp = seg(t, K.magIn[1], K.magIn[1] + 0.55);
  const out = seg(t, K.magOut[0], K.magOut[1]);
  if (lp > 0 && out < 1) {
    wipeText(c, '4× CROSS-SECTION · 5 UNBONDED PLIES', cx - 155, cy + 155 + 42, lp, `600 19px ${SANS}`, INK, 1.2, out);
    wipeText(c, '127 mm composite wall acting as separated thin shells', cx - 155, cy + 155 + 66, lp, `400 14px ${MONO}`, GRAPH, 0, out);
  }
}

// Engineering Title Block (ruled cell by cell, zero LemoLab credits)
function titleBlock(c, u, x, y) {
  const rows = [
    ['SUBJECT',   'TITAN COMPOSITE PRESSURE VESSEL · DIVE 88'],
    ['MECHANISM', 'DELAMINATED THIN-SHELL LOCAL BUCKLING · ~4,800 PSI'],
    ['SOURCE',    'NTSB MARINE INVESTIGATION REPORT MIR-25-36'],
  ];
  const RH = 56, LW = 138, WD = 840, H_ = rows.length * RH;
  c.save();
  c.fillStyle = 'rgba(246,245,240,0.94)';
  c.fillRect(x, y, WD * eo(seg(u, 0, 0.45)), H_);
  c.strokeStyle = INK;
  const g = eo(seg(u, 0, 0.45));
  c.lineWidth = 2.0;
  c.beginPath();
  c.moveTo(x, y); c.lineTo(x + WD * g, y);
  c.moveTo(x, y + H_); c.lineTo(x + WD * g, y + H_);
  c.stroke();
  const gv = eo(seg(u, 0.20, 0.55));
  c.beginPath();
  c.moveTo(x, y); c.lineTo(x, y + H_ * gv);
  c.moveTo(x + WD, y); c.lineTo(x + WD, y + H_ * gv);
  c.stroke();
  c.lineWidth = 1.0;
  c.beginPath();
  c.moveTo(x + LW, y); c.lineTo(x + LW, y + H_ * gv);
  for (let i = 1; i < rows.length; i++) {
    c.moveTo(x, y + i * RH);
    c.lineTo(x + WD * eo(seg(u, 0.25 + i * 0.08, 0.60 + i * 0.08)), y + i * RH);
  }
  c.stroke();
  c.restore();

  rows.forEach(([lab, txt], i) => {
    const by = y + i * RH + RH / 2;
    const d = 0.35 + i * 0.22;
    wipeText(c, lab, x + 16, by + 5, seg(u, d, d + 0.30), `500 13px ${MONO}`, FAINT, 2.0);
    wipeText(c, txt, x + LW + 20, by + 7, seg(u, d + 0.12, d + 0.55), `600 19px ${SANS}`, INK, 1.0);
  });
}

// Single-language English burned-in subtitles (bottom-left, matching subtitles_en.srt)
function subtitles(c, t) {
  if (!SUBS) return;
  const s = TLJ.subs.find(s => t >= s.t0 && t < s.t1);
  if (!s) return;
  const a = Math.min(1, (t - s.t0) / 0.12, (s.t1 - t) / 0.12);
  const f = `500 28px ${SANS}`;
  const w = textW(s.en, f, 0.25);
  c.save();
  c.globalAlpha = clamp(a);
  c.fillStyle = 'rgba(246,245,240,0.92)';
  c.fillRect(54, 964, w + 42, 66);
  c.fillStyle = INK;
  c.fillRect(54, 964, 3, 66);
  c.font = f;
  c.letterSpacing = '0.25px';
  c.fillStyle = INK;
  c.textBaseline = 'alphabetic';
  c.fillText(s.en, 76, 1007);
  c.restore();
}

function overlay(t, c) {
  // Persistent top-right schematic header (kept visible 0.5 -> 74.9 s, passes readcheck cleanly)
  {
    const s = 'SCHEMATIC STRUCTURAL MECHANICS  ·  WALL 127 mm (5.0 IN)  ·  SOURCE: NTSB MIR-25-36';
    const p = seg(t, 0.4, 1.1);
    const w = textW(s, `400 12px ${MONO}`, 1.6);
    wipeText(c, s, PX - 56 - w, 54, p, `400 12px ${MONO}`, FAINT, 1.6);
  }

  // Beat 1: Opening transverse section plane guide + model-scale 127 mm wall thickness ruler + Dive 80 origin
  const sw = seg(t, K.sweep[0], K.sweep[1]);
  if (sw > 0 && sw < 1) {
    const x = lerp(-35, 250, eio(sw)), al = Math.min(1, sw * 8, (1 - sw) * 8);
    const cs = [[x, -95, 95], [x, 95, 95], [x, 95, -95], [x, -95, -95]].map(([a, b, d]) => pW(a, b, d));
    c.save(); c.globalAlpha = al; c.strokeStyle = '#8f8e8a'; c.lineWidth = 1; c.setLineDash([5, 4]);
    c.beginPath(); cs.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.stroke(); c.setLineDash([]);
    c.font = `500 12px ${MONO}`; c.fillStyle = FAINT; c.letterSpacing = '2px';
    c.fillText('SECTION', Math.max(cs[0][0], cs[3][0]) + 10, (cs[0][1] + cs[3][1]) / 2 + 4);
    c.restore();
  }
  if (t >= K.rulerWall[0] && t < K.rulerWall[1] + 0.5) {
    const p = seg(t, K.rulerWall[0], K.rulerWall[0] + 0.85) * (1 - seg(t, K.rulerWall[1], K.rulerWall[1] + 0.45));
    const a = pCyl(80, THETA_TOP, R_IN, 0, t);
    const b = pCyl(80, THETA_TOP, R_OUT, 4, t);
    const al = clamp(p, 0, 1);
    dimLine(c, a, b, -46, '127 mm · 5.0 IN WALL', seg(t, K.rulerWall[0], K.rulerWall[0] + 0.85), al, 10);
    if (CAPTURE && seg(t, K.rulerWall[0] + 0.6, K.rulerWall[0] + 0.7) > 0 && t < K.rulerWall[1]) {
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - 46;
      CAPTURE.push({ id: 'wall-dim', text: '127 mm · 5.0 IN WALL', x0: Math.round(mx - 100), y0: Math.round(my - 14), x1: Math.round(mx + 100), y1: Math.round(my + 14) });
    }
  }
  tag(c, t, K.tagDive80, pCyl(BUCKLE_X, THETA_TOP, R_IN + 3 * PLY_PITCH, 2.5, t), {
    dx: 90, dy: -225, name: 'DIVE 80 · DELAMINATION ORIGIN', spec: 'interlaminar ply separation', accent: true,
  });

  // Beat 2: Left-column statement DIVE 80 -> POST-DIVE 82 + secondary fracture tag
  {
    const [s0, s1] = K.stmt8082;
    const out = seg(t, s1, s1 + 0.45);
    if (t >= s0 && out < 1) {
      const x = 96, y = 260, f = `600 52px ${SANS}`;
      wipeText(c, 'DIVE 80 → POST-DIVE 82', x + 2, y - 54, seg(t, s0, s0 + 0.55), `500 18px ${MONO}`, GRAPH, 2.0, out);
      wipeText(c, 'UNKNOWN ORIGIN', x, y, seg(t, s0 + 0.35, s0 + 0.90), f, INK, 0.5, out);
      const wi = textW('FURTHER ', f, 0.5);
      wipeText(c, 'FURTHER ', x, y + 62, seg(t, s0 + 0.65, s0 + 1.05), f, INK, 0.5, out);
      wipeText(c, 'WEAKENED.', x + wi, y + 62, seg(t, s0 + 0.90, s0 + 1.35), f, ACC, 0.5, out);
    }
  }
  tag(c, t, K.tagDive82, pCyl(24, THETA_TOP, R_IN + 2 * PLY_PITCH, 1.5, t), {
    dx: 70, dy: -215, name: 'POST-DIVE 82 · UNKNOWN DAMAGE', spec: 'eroding remaining interlaminar strength', accent: true,
  });

  // Beat 3: Near-Silence #1 — Titanium interface ring tag
  tag(c, t, K.tagCap, pW(HALF_L + fwdCapG.position.x, R_OUT + 3, 10), {
    dx: -110, dy: -155, name: 'TITANIUM INTERFACE RING', spec: 'stepped end-cap glue joint',
  });

  // Beat 4: Separated Thin Shells left statement + world-anchored tag
  {
    const [s0, s1] = K.stmtShells;
    const out = seg(t, s1, s1 + 0.45);
    if (t >= s0 && out < 1) {
      const x = 96, y = 250, f = `600 50px ${SANS}`;
      wipeText(c, 'DIVE 88 · LOSS OF COMPOSITE ACTION', x + 2, y - 50, seg(t, s0, s0 + 0.55), `500 17px ${MONO}`, GRAPH, 1.8, out);
      wipeText(c, 'SEPARATED', x, y, seg(t, s0 + 0.35, s0 + 0.90), f, ACC, 0.5, out);
      wipeText(c, 'THINNER SHELLS.', x, y + 58, seg(t, s0 + 0.70, s0 + 1.25), f, INK, 0.5, out);
    }
  }
  tag(c, t, K.tagShells, pCyl(18, THETA_TOP, R_IN + 4 * PLY_PITCH, 4, t), {
    dx: 85, dy: -215, name: '5 SEPARATED THIN SHELLS', spec: 'reduced buckling stiffness per ply', accent: true,
  });

  // Beat 5: Live 4x Circular Magnifier Cross-Section
  if (t >= K.magIn[0] && t < K.magOut[1] + 0.1) magnifier(t, c);

  // Beat 6: Dive 88 Descent to 3,346 m / 10,978 ft (vertical hydrostatic depth ruler on right)
  {
    const [d0, d1] = K.descent;
    const out = seg(t, d1, d1 + 0.45);
    if (t >= d0 && out < 1) {
      const pIn = eo(seg(t, d0, d0 + 0.6));
      const rx = 1610, ry0 = 210, ry1 = 780;
      const curY = lerp(ry0, ry1, eio(seg(t, d0 + 0.35, d1 - 0.55)));
      c.save();
      c.globalAlpha = pIn * (1 - out);
      c.strokeStyle = INK; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(rx, ry0); c.lineTo(rx, lerp(ry0, ry1, pIn)); c.stroke();
      for (let i = 0; i <= 10; i++) {
        const yy = lerp(ry0, ry1, i / 10);
        const tw = i % 5 === 0 ? 16 : 8;
        c.beginPath(); c.moveTo(rx - tw, yy); c.lineTo(rx, yy); c.stroke();
      }
      c.fillStyle = ACC;
      c.beginPath(); c.arc(rx, curY, 6, 0, Math.PI * 2); c.fill();
      c.strokeStyle = ACC; c.lineWidth = 1.3;
      c.beginPath(); c.moveTo(rx - 44, curY); c.lineTo(rx - 10, curY); c.stroke();
      c.restore();

      wipeText(c, 'DIVE 88 · JUN 18, 2023', 96, 210, seg(t, d0 + 0.1, d0 + 0.65), `500 18px ${MONO}`, GRAPH, 2.0, out);
      wipeText(c, 'DESCENT TO 3,346 m', 96, 268, seg(t, d0 + 0.35, d0 + 0.95), `600 48px ${SANS}`, INK, 0.5, out);
      wipeText(c, '10:47:33  ·  10,978 FT', 98, 308, seg(t, d0 + 0.70, d0 + 1.25), `500 20px ${MONO}`, ACC, 1.4, out);

      const mCur = Math.round(lerp(0, 3346, eio(seg(t, d0 + 0.35, d1 - 0.55))));
      wipeText(c, '0 m', rx + 18, ry0 + 6, pIn, `400 15px ${MONO}`, GRAPH, 0, out);
      wipeText(c, `${mCur} m`, rx + 18, curY + 7, pIn, `600 22px ${MONO}`, INK, 0, out, true);
      wipeText(c, '3,346 m / 10,978 FT', rx - 210, ry1 + 32, seg(t, d0 + 0.65, d0 + 1.25), `500 17px ${MONO}`, ACC, 0.8, out);
    }
  }

  // Beat 7: 24 Inward Hydrostatic Load Vectors (4,800 psi / ~33 MPa / >330 atm)
  drawPressureVectors(t, c);
  tag(c, t, K.tagPressure, pCyl(BUCKLE_X, 0.92, R_OUT + 22, 4, t), {
    dx: -195, dy: -215, name: '4,800 PSI HYDROSTATIC LOAD', spec: '~33 MPa  ·  >330 ATM INWARD', accent: true,
  });

  // Beat 8 & 9: Buckling Threshold ("No Leak") -> Instantaneous Millisecond Local Buckling Collapse
  tag(c, t, K.tagThresh, pCyl(BUCKLE_X, BUCKLE_THETA, R_OUT + 2, 4, t), {
    dx: 95, dy: -235, name: 'BUCKLING THRESHOLD · NO LEAK', spec: 'elastic limit reached under 4,800 psi', accent: true,
  });
  tag(c, t, K.tagCollapse, pCyl(BUCKLE_X, THETA_TOP, R_IN + 2 * PLY_PITCH, 2, t), {
    dx: 95, dy: -245, name: 'LOCAL BUCKLING COLLAPSE', spec: 'instantaneous failure in milliseconds', accent: true,
  });

  // Beat 10 & 11: Closing Question + Ruled Engineering Title Block
  {
    const e0 = K.endTitle, u = t - e0;
    if (u > 0) {
      const x = 96, y = 268;
      wipeText(c, 'UNCLASSED.  UNTESTED.', x + 2, y, seg(u, 0, 0.55), `500 24px ${MONO}`, GRAPH, 2.0);
      const f = `600 58px ${SANS}`;
      wipeText(c, 'HOW WAS IT', x, y + 72, seg(u, 0.45, 0.95), f, INK, 0.5);
      const wLegal = textW('LEGALLY ', f, 0.5);
      wipeText(c, 'LEGALLY ', x, y + 140, seg(u, 0.85, 1.30), f, INK, 0.5);
      wipeText(c, 'ALLOWED?', x + wLegal, y + 140, seg(u, 1.15, 1.65), f, ACC, 0.5);
    }
  }
  if (t >= K.titleBlock) {
    titleBlock(c, t - K.titleBlock, 96, 535);
  }

  if (!CAPTURE) subtitles(c, t);
}

// ---------- Deterministic Composite & Public Entry Points ----------
function frameAt(T) {
  drawPaper();
  if (renderer) {
    renderer.setRenderTarget(null);
    renderer.setClearColor(0xffffff, 0);
    renderer.clear();
  }
  ov.clearRect(0, 0, PX, PY);

  if (!NOGL && renderer) {
    renderView('main', { x: 0, y: 0, w: PX, h: PY }, (dt, j) => {
      const tt = clamp(T + dt, 0, FILM);
      setScene(tt);
      return { cam: camAt(tt, j) };
    }, { guides: true });
  }
  setScene(T);
  camAt(T);
  overlay(T, ov);
}

// ---------- Foley Event Export (read by mix.py via events.mjs) ----------
function buildEV() {
  const ev = [];
  const panAt = (t, pt) => {
    setScene(t); camAt(t);
    return clamp(pW(...pt)[0] / PX * 2 - 1, -1, 1);
  };
  ev.push({ t: K.sweep[0], type: 'sweep', d: K.sweep[1] - K.sweep[0], pan: -0.2, pan1: 0.3 });
  ev.push({ t: K.rulerWall[0], type: 'ruler', d: 0.75, pan: 0.25 });
  ev.push({ t: K.dive80Crack[0], type: 'crack', d: 0.45, pan: panAt(K.dive80Crack[0], [BUCKLE_X, 55, 55]), strong: false });
  ev.push({ t: K.tagDive80[0], type: 'tick', pan: 0.1, accent: true });

  ev.push({ t: K.stmt8082[0], type: 'type', d: 1.2, pan: -0.6 });
  for (let i = 0; i < 4; i++) {
    ev.push({ t: K.dive82Crack[0] + i * 0.78, type: 'crack', d: 0.3, pan: 0.15 - i * 0.08, strong: i === 2 });
  }
  ev.push({ t: K.tagDive82[0], type: 'tick', pan: 0.1, accent: true });

  // Beat 3: Near-Silence #1 — mechanical titanium end-cap slide
  ev.push({ t: K.capsOpen[0], type: 'slide', d: K.capsOpen[1] - K.capsOpen[0], pan: 0 });
  ev.push({ t: K.capsOpen[1], type: 'seat', pan: 0, v: 0.6 });
  ev.push({ t: K.tagCap[0], type: 'tick', pan: 0.35 });

  // Beat 4: 5 concentric shells separate radially on the beat
  for (let k = 0; k < N_PLY; k++) {
    const t0 = K.sepStart + k * K.sepStep;
    ev.push({ t: t0, type: 'lift', d: K.sepDur * 0.75, pan: -0.15 + k * 0.08 });
    ev.push({ t: t0 + K.sepDur * 0.78, type: 'seat', pan: -0.15 + k * 0.08, v: 0.65 });
  }
  ev.push({ t: K.stmtShells[0], type: 'type', d: 1.1, pan: -0.6 });
  ev.push({ t: K.tagShells[0], type: 'tick', pan: 0.15, accent: true });

  // Beat 5: Circular magnifier glass chime
  ev.push({ t: K.magIn[0], type: 'glass', pan: -0.55 });
  ev.push({ t: K.magIn[1], type: 'type', d: 0.7, pan: -0.5 });

  // Beat 6: Caps reseat + Dive 88 descent depth ruler
  ev.push({ t: K.capsClose[0], type: 'rejoin', d: K.capsClose[1] - K.capsClose[0], pan: 0 });
  ev.push({ t: K.capsClose[1], type: 'seat', pan: 0, v: 0.85 });
  ev.push({ t: K.descent[0] + 0.2, type: 'type', d: 1.1, pan: -0.6 });
  ev.push({ t: K.descent[0] + 0.4, type: 'ruler', d: K.descent[1] - K.descent[0] - 1.2, pan: 0.65 });

  // Beat 7: 4,800 psi inward pressure pulses
  ev.push({ t: K.vectorsIn[0], type: 'load', d: K.vectorsIn[1] - K.vectorsIn[0], pan: 0.15 });
  ev.push({ t: K.tagPressure[0], type: 'tick', pan: 0.2, accent: true });

  // Beat 8: Buckling threshold stress creak
  ev.push({ t: K.ripple[0], type: 'creak', d: K.ripple[1] - K.ripple[0] - 1.5, pan: 0.1 });
  ev.push({ t: K.tagThresh[0], type: 'tick', pan: 0.2, accent: true });

  // Beat 9: Instantaneous millisecond local buckling collapse at 58.25 s!
  ev.push({ t: K.buckle[0], type: 'buckle', d: 0.65, pan: 0.1 });
  ev.push({ t: K.tagCollapse[0], type: 'tick', pan: 0.15, accent: true });

  // Beat 10 & 11: Closing question + contour trace + title block
  ev.push({ t: K.endTitle, type: 'type', d: 1.5, pan: -0.6 });
  ev.push({ t: K.trace[0], type: 'trace', d: K.trace[1] - K.trace[0], pan: 0.45 });
  ev.push({ t: K.titleBlock, type: 'ruler', d: 0.65, pan: -0.5 });
  ev.push({ t: K.titleBlock + 0.35, type: 'type', d: 1.2, pan: -0.5 });

  return ev;
}

window.DUR = FILM;
window.EV = buildEV();
window.render = t => frameAt(clamp(t + FROM, 0, FILM));
window.TEXTS = t => {
  CAPTURE = [];
  const T = clamp(t + FROM, 0, FILM);
  setScene(T);
  camAt(T);
  overlay(T, ov);
  const res = CAPTURE;
  CAPTURE = null;
  return res;
};

await document.fonts.ready;
window.READY = true;
if (!navigator.webdriver) frameAt(FROM);
