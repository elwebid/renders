// Line-Art Cutaway · Short 01: Bayesian's Bare Mast (38.0 s · 1080×1920 9:16 Vertical YouTube Short · 24 fps)
// Strictly adheres to styles/hardcore-info/STYLE.md:
//   - Warm drafting paper (#F6F5F0) with 40 px grid & 200 px crosses, ink #141414, graphite #5A5955
//   - Live 3D edge-tracing shader (3 ink weights + 4th diagrammatic tier for 20-story building, 45° section hatching, 4× RGSS jitter)
//   - Single accent (#FF4D1A) reserved strictly for the wind-heeling / tipping-moment force path (bare mast, 50% moment, crowbar vectors, lift vector, raised centreboard knockdown)
//   - All graphics, diagrams, and captions kept strictly inside YouTube Shorts safe zone (above bottom 25% y = 1440, clear of top HUD y < 145 & right buttons x > 920 below y = 1000).
import * as THREE from 'three';
import { clamp, lerp, seg, eio, eo, ei, ss, back, track } from '/core/lib.js';
import {
  buildBayesian, LOA, HALF_L, BEAM, HALF_B, MAST_X, MAST_H,
  BLDG_X, BLDG_W, BLDG_H, BLDG_FLOORS, BLDG_FLOOR_H, DRAFT_UP, CB_TRAVEL, SPREADER_LEVELS
} from './yacht.js';

THREE.ColorManagement.enabled = false;
const Q = new URLSearchParams(location.search);
const TLJ = await (await fetch('timeline.json')).json();
const FILM = TLJ.end; // 38.00 s
const FROM = +(Q.get('from') ?? 0), TO = +(Q.get('to') ?? FILM);
const SUBS = Q.get('subs') !== '0';
const NOGL = Q.get('nogl') === '1';
const PX = 1080, PY = 1920;
const SS = +(Q.get('ss') || 1);
const JIT = +(Q.get('jit') || 4);
const PAPER = '#f6f5f0', INK = '#141414', GRAPH = '#5a5955', FAINT = '#8a8984', ACC = '#ff4d1a', ACC_GL = 0xff4d1a;
const SANS = '"Plex Sans", sans-serif', MONO = '"Plex Mono", monospace';

// ---------- Master Keyframe Beats (locked to voice/words.json & timeline.json) ----------
const K = {
  // Beat 1: Comment Card + Vertical Cutaway of Bayesian (0.00 – 5.55 s)
  sweep: [0.00, 1.25],
  commentCard: [0.00, 4.95],
  tagZeroSails1: [0.55, 5.05],
  dimHull: [0.45, 5.05],
  dimMast1: [0.85, 5.10],
  mastFlood1: [2.85, 4.05],
  tagHalfTip: [2.85, 5.50],

  // Beat 2A: Vertical Scale Pan — 237 ft Bare Mast vs 20-Story Building (5.55 – 13.40 s)
  tagBareRig: [5.60, 8.35],
  bldgSweep: [10.45, 11.75],
  bldgOut: [13.25, 14.10],
  dimMast2: [8.30, 13.45],
  dimBldg: [10.85, 13.55],

  // Beat 2B: Wolfson Unit 50% Pie/Bar Callout (13.20 – 22.10 s)
  dataPlate: [13.25, 22.05],
  pie50: [16.20, 17.30],
  pieRest: [19.05, 20.10],
  tagRigging: [18.95, 22.05],

  // Beat 3: Crowbar Lever-Arm Torque + Mast Lift Cross-Section + Spreaders Rotating Vertical (22.10 – 29.00 s)
  crowbarIn: [22.45, 25.60],
  crowbarOut: [25.75, 26.25],
  magIn: [25.55, 26.15],
  magOut: [28.60, 29.05],
  tagSpreaders: [25.55, 28.90],

  // Beat 4: Underwater Cutaway (Raised Centreboard) + Roll Past 73° in <15s + CTA Arrow (29.00 – 38.00 s)
  keelCutIn: [28.75, 29.60],
  cbFlood: [29.20, 30.40],
  tagRaisedCB: [29.45, 34.40],
  tagGhostCB: [30.15, 34.10],
  telemetryIn: [31.20, 37.80],
  rollStart: 31.10,
  roll73: 32.55,
  rollEnd: 35.10,
  ctaIn: [34.85, 38.00],
};

// ---------- Renderer ----------
const canvas = document.getElementById('gl');
const renderer = NOGL ? null : new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
if (renderer) {
  renderer.setPixelRatio(1);
  renderer.setSize(PX, PY, false);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setClearColor(0xffffff, 0);
  renderer.autoClear = false;
  renderer.localClippingEnabled = true;
}

// ---------- Material: 2-pass Line-Art Cutaway Shader ----------
const U = {
  uMode: { value: 0 },
  uTrace: { value: -1 },
  uMastPath: { value: 0 },
  uSpreaderLit: { value: 0 },
  uRigDark: { value: 0 },
  uCBPath: { value: 0 },
};

const VS = `
#include <clipping_planes_pars_vertex>
attribute float aS; attribute float aR;
varying vec3 vN; varying vec3 vWN; varying float vVZ; varying vec3 vWP; varying float vS; varying float vR;
void main(){
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.);
  vN = normalize(normalMatrix * normal);
  vWN = normalize(mat3(modelMatrix) * normal);
  vVZ = -mvPosition.z;
  vWP = (modelMatrix * vec4(position, 1.)).xyz;
  vS = aS; vR = aR;
  gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}`;

const FS = `
#include <clipping_planes_pars_fragment>
uniform float uMode; uniform vec3 uColor; uniform vec3 uColor0; uniform float uKind;
uniform float uPath; uniform float uSpreaderLit; uniform float uRigDark; uniform float uTrace;
varying vec3 vN; varying vec3 vWN; varying float vVZ; varying vec3 vWP; varying float vS; varying float vR;
float hatch(float period){
  float h = mod(gl_FragCoord.x + gl_FragCoord.y, period);
  return smoothstep(0.5, 1.4, h) * (1. - smoothstep(2.3, 3.2, h));
}
void main(){
  #include <clipping_planes_fragment>
  if(uMode > 0.5){
    vec3 n = normalize(vN);
    if(!gl_FrontFacing) n = vec3(0., 0., 1.);
    gl_FragColor = vec4(n, vVZ);
    return;
  }
  vec3 acc = vec3(1., 0.302, 0.102);
  vec3 col = uColor;
  bool lit = false;
  float head = 0.;
  if(uKind > 2.5 && uKind < 3.5){            // accent path controlled by uPath (mast or centreboard)
    lit = uPath > 0.001 && vS < uPath;
    head = lit ? smoothstep(0.06, 0., uPath - vS) * step(uPath, 0.995) : 0.;
    col = lit ? mix(uColor, vec3(1., 0.72, 0.55), head * 0.55) : uColor0;
  }
  if(uKind > 5.5 && uKind < 6.5){            // spreaders: metal -> accent during Beat 3 rotation
    col = mix(uColor0, acc, uSpreaderLit);
    lit = uSpreaderLit > 0.4;
  }
  if(uKind > 6.5 && uKind < 7.5){            // rigging / furled sails: darkens cleanly during Beat 2B callout
    col = mix(uColor0, vec3(0.22, 0.22, 0.21), uRigDark);
  }
  if(!gl_FrontFacing){                        // 45° section hatching on clipped back faces
    vec3 c = lit ? col : mix(vec3(0.92), vec3(0.32), hatch(9.));
    gl_FragColor = vec4(c, 1.);
    return;
  }
  vec3 n = normalize(vWN);
  vec3 L = normalize(vec3(-0.35, 1., 0.55));
  float d = max(dot(n, L), 0.);
  float tone = 0.84 + 0.16 * d + 0.03 * n.y;
  if(uKind > 0.5 && uKind < 1.5){             // glass band subtle sheen
    float s = 0.5 + 0.5 * sin((vWP.x - vWP.z * 1.4) * 0.45);
    col *= mix(0.92, 1.0, s);
  }
  if(lit) tone = 0.94 + 0.06 * d;
  float alpha = 1.;
  if(uKind > 4.5 && uKind < 5.5){             // 4th diagrammatic line tier (20-story office building)
    tone = 0.97 + 0.03 * d;
    alpha = 0.5;
  }
  gl_FragColor = vec4(col * min(tone, 1.0), alpha);
}`;

const hullClipPlanes = [];
const keelClipPlanes = [];

function makeMat(hex, kind = 0, hex0 = null, pathU = U.uMastPath, localClips = null) {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uMode: U.uMode, uTrace: U.uTrace, uPath: pathU,
      uSpreaderLit: U.uSpreaderLit, uRigDark: U.uRigDark,
      uColor: { value: new THREE.Color(hex) },
      uColor0: { value: new THREE.Color(hex0 ?? hex) },
      uKind: { value: kind },
    },
    vertexShader: VS, fragmentShader: FS,
    side: THREE.DoubleSide, clipping: true,
  });
  if (localClips) m.clippingPlanes = localClips;
  return m;
}

const M = {
  white: makeMat(0xfbfbf9, 0),
  metal: makeMat(0xededeb, 0),
  metal2: makeMat(0xdcdcd8, 0),
  mid: makeMat(0x9a9a97, 0),
  dark: makeMat(0x4a4a49, 0),
  glass: makeMat(0xdededa, 1),
  hullCut: makeMat(0xf4f4f0, 0, null, U.uMastPath, hullClipPlanes),
  metalCut: makeMat(0xdcdcd8, 0, null, U.uMastPath, hullClipPlanes),
  midCut: makeMat(0x9a9a97, 0, null, U.uMastPath, hullClipPlanes),
  darkCut: makeMat(0x4a4a49, 0, null, U.uMastPath, hullClipPlanes),
  keelCut: makeMat(0xd4d4d0, 0, null, U.uMastPath, keelClipPlanes),
  accMast: makeMat(ACC_GL, 3, 0xe8e8e4, U.uMastPath),
  accSpreader: makeMat(ACC_GL, 6, 0xededeb, U.uMastPath),
  rigMat: makeMat(0xd4d4d0, 7, 0xd4d4d0, U.uMastPath),
  furlMat: makeMat(0xe4e4e0, 7, 0xe4e4e0, U.uMastPath),
  accCB: makeMat(ACC_GL, 3, 0xc8c8c4, U.uCBPath),
  diagram: makeMat(0xf9f8f4, 5),
};

const scene = new THREE.Scene();
const { root, heelGroup, layers, P } = buildBayesian(scene, M);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- Post-processing: 3-tier ink edge tracing + RGSS jitter accumulation ----------
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quadGeo = new THREE.PlaneGeometry(2, 2);
const VQ = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

const edgeMat = new THREE.ShaderMaterial({
  uniforms: {
    tC: { value: null }, tN: { value: null }, px: { value: new THREE.Vector2() },
    rS: { value: 2.35 }, rO: { value: 1.55 }, rC: { value: 0.98 },
    thD: { value: 0.0022 }, thO: { value: 0.014 }, thN: { value: 0.14 },
  },
  vertexShader: VQ,
  fragmentShader: `
  uniform sampler2D tC, tN; uniform vec2 px; uniform float rS, rO, rC, thD, thO, thN; varying vec2 vUv;
  float iz(vec4 s){ return s.a > 0. ? 1. / s.a : 0.; }
  void main(){
    vec4 c = texture2D(tC, vUv); vec4 n0 = texture2D(tN, vUv); float z0 = iz(n0); bool f0 = n0.a > 0.;
    float hf = abs(c.a - 0.5) < 0.2 ? 1. : 0.;
    float dS = 99.;
    for(int i = 0; i < 16; i++){
      float a = float(i) * 0.392699; vec2 d = vec2(cos(a), sin(a));
      for(int k = 1; k <= 4; k++){
        float r = float(k) * rS * 0.3; vec2 o = vUv + d * px * r; vec4 s = texture2D(tN, o);
        if((s.a > 0.) != f0){ dS = min(dS, r); }
        if(k <= 2){ float ca = texture2D(tC, o).a; if(abs(ca - 0.5) < 0.2) hf = 1.; }
      }
    }
    float eS = hf > 0.5 ? 1. - smoothstep(rS * 0.3, rS * 0.62, dS) : 1. - smoothstep(rS * 0.62, rS * 1.12, dS);
    float eO = 0., eC = 0.;
    vec2 dirs[4]; dirs[0] = vec2(1., 0.); dirs[1] = vec2(0., 1.); dirs[2] = vec2(0.7071, 0.7071); dirs[3] = vec2(0.7071, -0.7071);
    for(int i = 0; i < 4; i++){
      vec4 a = texture2D(tN, vUv + dirs[i] * px * rO), b = texture2D(tN, vUv - dirs[i] * px * rO);
      if(f0 && a.a > 0. && b.a > 0.){
        float za = iz(a), zb = iz(b), m = max(z0, max(za, zb));
        eO = max(eO, smoothstep(thO, thO * 1.8, abs(za + zb - 2. * z0) / m));
      }
      vec4 a2 = texture2D(tN, vUv + dirs[i] * px * rC), b2 = texture2D(tN, vUv - dirs[i] * px * rC);
      if(f0 && a2.a > 0. && b2.a > 0.){
        float za = iz(a2), zb = iz(b2), m = max(z0, max(za, zb));
        eC = max(eC, smoothstep(thD, thD * 2.2, abs(za + zb - 2. * z0) / m));
        eC = max(eC, smoothstep(thN, thN * 1.8, 1. - dot(n0.xyz, a2.xyz)));
        eC = max(eC, smoothstep(thN, thN * 1.8, 1. - dot(n0.xyz, b2.xyz)));
      }
    }
    vec3 inkS = vec3(0.078), inkO = vec3(0.11), inkC = vec3(0.24);
    float wS = eS, wO = eO * 0.94, wC = eC * 0.76;
    if(hf > 0.5){ wO *= 0.75; wC *= 0.65; inkS = vec3(0.32); inkO = vec3(0.38); inkC = vec3(0.55); }
    float e = max(wS, max(wO, wC));
    vec3 ink = wS >= max(wO, wC) ? inkS : (wO >= wC ? inkO : inkC);
    vec3 col = mix(c.rgb, ink, e);
    float al = max(c.a > 0.01 ? 1. : 0., e);
    gl_FragColor = vec4(col * al, al);
  }`, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
});

const downMat = new THREE.ShaderMaterial({
  uniforms: { tE: { value: null }, px: { value: new THREE.Vector2() }, w: { value: 1 } },
  vertexShader: VQ,
  fragmentShader: `
  uniform sampler2D tE; uniform vec2 px; uniform float w; varying vec2 vUv;
  void main(){
    vec4 s = texture2D(tE, vUv + px * vec2(0.5, 0.5)) + texture2D(tE, vUv + px * vec2(-0.5, 0.5))
           + texture2D(tE, vUv + px * vec2(0.5, -0.5)) + texture2D(tE, vUv + px * vec2(-0.5, -0.5));
    gl_FragColor = s * 0.25 * w;
  }`,
  depthTest: false, depthWrite: false, transparent: true,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
});

const copyMat = new THREE.ShaderMaterial({
  uniforms: { tA: { value: null } },
  vertexShader: VQ,
  fragmentShader: `
  uniform sampler2D tA; varying vec2 vUv;
  void main(){
    vec4 s = texture2D(tA, vUv);
    gl_FragColor = vec4(min(s.rgb, vec3(s.a)), min(s.a, 1.));
  }`,
  depthTest: false, depthWrite: false, blending: THREE.NoBlending,
});

const quad = new THREE.Mesh(quadGeo, edgeMat);
const quadScene = new THREE.Scene(); quadScene.add(quad);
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
  renderer.setRenderTarget(t.n); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
  U.uMode.value = 0;
  renderer.setRenderTarget(t.c); renderer.setClearColor(0xffffff, 0); renderer.clear(); renderer.render(scene, cam);
  renderer.clippingPlanes = [];
  quad.material = edgeMat; edgeMat.uniforms.tC.value = t.c.texture; edgeMat.uniforms.tN.value = t.n.texture;
  edgeMat.uniforms.px.value.set(1 / t.c.width, 1 / t.c.height);
  renderer.setRenderTarget(t.e); renderer.clear(); renderer.render(quadScene, quadCam);
  quad.material = downMat; downMat.uniforms.tE.value = t.e.texture; downMat.uniforms.px.value.set(1 / t.e.width, 1 / t.e.height); downMat.uniforms.w.value = wgt;
  renderer.setRenderTarget(t.a); renderer.render(quadScene, quadCam);
}
const JOFF = [[-0.125, -0.375], [0.375, -0.125], [0.125, 0.375], [-0.375, 0.125]];
const SHUTTER = 0.12 / 24;
function renderView(key, rect, setup, opt = {}) {
  if (NOGL) return;
  const t = targets(`${key}-${rect.w}x${rect.h}`, rect.w, rect.h);
  renderer.setRenderTarget(t.a); renderer.setClearColor(0x000000, 0); renderer.clear();
  for (let k = 0; k < JIT; k++) {
    const dt = JIT > 1 ? (k / (JIT - 1) - 0.5) * SHUTTER : 0;
    const r = setup(dt, JOFF[k % JOFF.length]);
    pass(t, r.cam, { ...opt, clip: r.clip || [] }, 1 / JIT);
  }
  quad.material = copyMat; copyMat.uniforms.tA.value = t.a.texture;
  renderer.setRenderTarget(null);
  renderer.setViewport(rect.x, PY - rect.y - rect.h, rect.w, rect.h);
  renderer.setScissor(rect.x, PY - rect.y - rect.h, rect.w, rect.h);
  renderer.setScissorTest(true);
  renderer.render(quadScene, quadCam);
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, PX, PY);
}

// ---------- Scene State & Dynamic Heel Physics ----------
const sweepPlane = new THREE.Plane();
const keelPlane = new THREE.Plane();
const bldgPlane = new THREE.Plane();

// Continuous deterministic heel angle in degrees (rolls to starboard around +X axis!)
function heelDegAt(t) {
  if (t < 22.8) return 0;
  // Beat 3: wind lever arm pushes yacht 0° -> 38° (crowbar), then accelerates 38° -> 50° -> 66° as spreaders tilt vertical
  if (t < 28.9) {
    const u1 = eio(seg(t, 22.8, 25.6));
    const u2 = eio(seg(t, 25.6, 28.8));
    return u1 * 36 + u2 * 30; // 0° -> 36° -> 66°
  }
  // Beat 4: resets briefly to 48° as camera dives underwater to show raised CB clearly inside trunk,
  // then rolls aggressively past 73° (at t=32.55s) to 86° in under 15 s!
  const settle = lerp(66, 48, eio(seg(t, 28.9, 29.75)));
  const roll = eio(seg(t, K.rollStart, K.rollEnd));
  return settle + roll * 38; // 48° -> 73° at 32.55s -> 86° at 35.10s!
}

function setScene(t) {
  const heelDeg = heelDegAt(t);
  // Negative rotation around +X tilts +Y toward -Z, which leans CLOCKWISE (to the right) in bow-on view (az ≈ +86°)
  // matching left-to-right wind vectors, clockwise torque arc, and right-sweeping heel protractor!
  heelGroup.rotation.x = -heelDeg * Math.PI / 180;
  heelGroup.updateMatrixWorld(true);

  // Bare mast accent path: floods up 0->1 during Beat 1 ("bare mast alone"), stays lit through Beat 2 & 3, dims slightly in Beat 4 so raised CB owns the single accent!
  const mastUp = eo(seg(t, K.mastFlood1[0], K.mastFlood1[1]));
  const mastDrain = eio(seg(t, 28.65, 29.35));
  U.uMastPath.value = mastUp * (1 - mastDrain);

  // Spreaders highlight cleanly when rotating vertical past 50° in Beat 3
  U.uSpreaderLit.value = eo(seg(t, 26.0, 26.8)) * (1 - eio(seg(t, 28.65, 29.2)));

  // Rigging & furled sails darken cleanly during Beat 2B ("rigging and furled sails")
  U.uRigDark.value = eo(seg(t, 19.0, 19.6)) * (1 - eio(seg(t, 22.0, 22.5)));

  // Centreboard & hydraulic ram accent path in Beat 4 (single accent shifts to the raised centreboard!)
  U.uCBPath.value = eo(seg(t, K.cbFlood[0], K.cbFlood[1]));

  // Centreboard stays RAISED at anchor (y = 0)
  layers.cb.position.set(0, 0, 0);

  // 20-story office building visible only in Beat 2A (10.40 – 14.15 s)
  const bIn = eo(seg(t, K.bldgSweep[0], K.bldgSweep[1]));
  const bOut = eio(seg(t, K.bldgOut[0], K.bldgOut[1]));
  const bVis = bIn * (1 - bOut);
  layers.building.visible = bVis > 0.005;
  if (layers.building.visible) {
    const bh = lerp(-1, BLDG_H + 2, bVis);
    bldgPlane.set(V3(0, -1, 0), bh);
    M.diagram.clippingPlanes = [bldgPlane];
  } else {
    M.diagram.clippingPlanes = [];
  }

  // Beat 4 Underwater Cutaway: clip starboard hull & keel stub in heelGroup local space!
  hullClipPlanes.length = 0;
  keelClipPlanes.length = 0;
  const kc = eio(seg(t, K.keelCutIn[0], K.keelCutIn[1]));
  if (kc > 0.005) {
    // Transform local plane z <= cutZ into world space via heelGroup.matrixWorld
    const cutZ = lerp(HALF_B + 1.2, 0.28, kc);
    keelPlane.set(V3(0, 0, -1), cutZ).applyMatrix4(heelGroup.matrixWorld);
    hullClipPlanes.push(keelPlane);
    keelClipPlanes.push(keelPlane);
  }
}

// ---------- Continuous Vertical 9:16 Camera Track ----------
// [t, [azDeg, elDeg, ln(dist), tx, ty, tz, ox, oy]]
// NOTE: Positive oy shifts the projected 3D subject UP in the 1080×1920 vertical frame!
const L_ = Math.log;
const mainCam = new THREE.PerspectiveCamera(26, PX / PY, 1, 2500);
const CAM = track([
  // Beat 1: Full vertical cutaway of Bayesian cleanly BELOW comment card (y=350) and ABOVE subtitle band (y=1240)
  [0.00,  [18,  4.0, L_(295),  3.0, 35.0,  0.0,   0,   72]],
  [4.80,  [12,  3.5, L_(285),  3.5, 35.5,  0.0,   0,   72]],
  // Beat 2A: Push toward bare rig & furled sails, crane vertically UP 237-ft mast, then pull back for 1:1 20-story building!
  [6.30,  [16,  5.0, L_(170),  4.0, 15.0,  0.0,   0,  165]],
  [8.40,  [10,  2.5, L_(148),  6.2, 46.0,  0.0,   0,  140]],
  [10.20, [ 3,  1.5, L_(302), 12.8, 35.0,  0.0,   8,  155]],
  [13.10, [ 2,  1.5, L_(306), 13.0, 35.0,  0.0,   8,  155]],
  // Beat 2B: Reframe full rig cleanly below Wolfson Unit 50% pie/bar plate (y=635..1280) and above subtitle band
  [14.30, [14,  3.5, L_(318),  3.0, 35.0,  0.0,   0, -188]],
  [21.80, [20,  4.0, L_(312),  3.0, 35.0,  0.0,   0, -188]],
  // Beat 3: Orbit cleanly to bow-on cross-section (az=86°): yacht leans CLOCKWISE to right matching wind vectors & torque arc!
  [23.00, [86,  4.0, L_(285),  6.2, 31.0, -10.0,  15,  195]],
  [25.40, [87,  4.5, L_(288),  6.2, 29.0, -16.0,  15,  195]],
  [26.60, [85,  4.0, L_(268),  6.2, 24.0, -24.0,  25, -125]],
  [28.55, [82,  3.5, L_(265),  6.2, 20.0, -28.0,  25, -135]],
  // Beat 4: Dive underwater into starboard keel cutaway (exposing raised #FF4D1A centreboard), then pull back for 73°->86° roll!
  [29.55, [24, -7.0, L_( 84),  5.2, -2.5,  0.5,   0,  120]],
  [31.10, [28, -6.0, L_( 90),  5.2, -2.0,  0.5,   0,  125]],
  [33.40, [42,  6.0, L_(136),  5.0, -0.5, -4.0,   0,  185]],
  [35.40, [46,  9.0, L_(158),  4.8,  0.5, -7.5,   0,  225]],
  [38.00, [50, 10.0, L_(164),  4.8,  0.5, -8.5,   0,  235]],
]);

const tgtV = new THREE.Vector3();
function camAt(t, jit = [0, 0]) {
  const [az, el, ld, tx, ty, tz, ox, oy] = CAM(t);
  const dist = Math.exp(ld);
  tgtV.set(tx, ty, tz);
  const a = az * Math.PI / 180, e = el * Math.PI / 180;
  mainCam.position.set(
    tgtV.x + Math.sin(a) * Math.cos(e) * dist,
    tgtV.y + Math.sin(e) * dist,
    tgtV.z + Math.cos(a) * Math.cos(e) * dist
  );
  mainCam.up.set(0, 1, 0);
  mainCam.lookAt(tgtV);
  mainCam.near = clamp(dist * 0.02, 0.5, 10);
  mainCam.far = 2500;
  mainCam.updateMatrixWorld();
  mainCam.setViewOffset(PX, PY, ox + jit[0], oy + jit[1], PX, PY);
  mainCam.updateProjectionMatrix();
  return mainCam;
}

function sweepClip(t) {
  const c = lerp(-HALF_L - 2, HALF_L + 2, eio(seg(t, K.sweep[0], K.sweep[1])));
  sweepPlane.set(V3(-1, 0, 0), c);
  return c;
}

// ---------- 2D Drafting Canvas Helpers ----------
const bg = document.getElementById('bg').getContext('2d');
const ov = document.getElementById('ov').getContext('2d');

function proj(v, cam = mainCam) {
  const p = v.clone().project(cam);
  return [(p.x + 1) / 2 * PX, (1 - p.y) / 2 * PY, p.z];
}
const pW = (pt) => proj(V3(...pt));
const pH = (pt) => proj(V3(...pt).applyMatrix4(heelGroup.matrixWorld));

function drawPaper(t) {
  bg.fillStyle = PAPER;
  bg.fillRect(0, 0, PX, PY);
  // 40 px architectural grid at 4% ink
  bg.strokeStyle = 'rgba(20,20,20,0.045)';
  bg.lineWidth = 1;
  for (let x = 0; x <= PX; x += 40) { bg.beginPath(); bg.moveTo(x + 0.5, 0); bg.lineTo(x + 0.5, PY); bg.stroke(); }
  for (let y = 0; y <= PY; y += 40) { bg.beginPath(); bg.moveTo(0, y + 0.5); bg.lineTo(PX, y + 0.5); bg.stroke(); }
  // 200 px drafting crosses
  bg.strokeStyle = 'rgba(20,20,20,0.14)';
  for (let x = 40; x < PX; x += 200) {
    for (let y = 40; y < PY; y += 200) {
      bg.beginPath();
      bg.moveTo(x - 5, y + 0.5); bg.lineTo(x + 6, y + 0.5);
      bg.moveTo(x + 0.5, y - 5); bg.lineTo(x + 0.5, y + 6);
      bg.stroke();
    }
  }
  // Subtle underwater horizontal datum shading below waterline during Beat 4 (strictly muted paper tint, never breaks STYLE.md)
  const uw = eio(seg(t, 28.8, 29.8));
  if (uw > 0.01) {
    const wl = pW([MAST_X, 0, 0]);
    const yWL = clamp(wl[1], 240, 1380);
    bg.save();
    bg.fillStyle = `rgba(20,20,20,${0.032 * uw})`;
    bg.fillRect(0, yWL, PX, PY - yWL);
    // Fine horizontal water-depth hatch lines (engineering elevation convention)
    bg.strokeStyle = `rgba(20,20,20,${0.06 * uw})`;
    bg.lineWidth = 1;
    for (let dy = 24; yWL + dy < 1440; dy += 28) {
      bg.beginPath(); bg.moveTo(40, yWL + dy + 0.5); bg.lineTo(PX - 40, yWL + dy + 0.5); bg.stroke();
    }
    bg.restore();
  }
}

let CAPTURE = null;
function textW(text, font, spacing = 0) {
  ov.save(); ov.font = font; if (spacing) ov.letterSpacing = spacing + 'px';
  const w = ov.measureText(text).width; ov.restore(); return w;
}
function wipeText(c, text, x, y, p, font, color, spacing = 0, out = 0, passFlag = false) {
  if (p <= 0 || out >= 1) return 0;
  if (CAPTURE && out <= 0) {
    const px = +(/(\d+(?:\.\d+)?)px/.exec(font) || [0, 20])[1];
    const w = textW(text, font, spacing);
    CAPTURE.push({ id: text, text, x0: Math.round(x), y0: Math.round(y - px), x1: Math.round(x + w), y1: Math.round(y + px * 0.3), ...(passFlag ? { pass: true } : {}) });
  }
  c.save(); c.font = font; c.fillStyle = color; c.textBaseline = 'alphabetic';
  if (spacing) c.letterSpacing = spacing + 'px';
  const w = c.measureText(text).width;
  const x0 = x - 4 + (w + 8) * eio(out), x1 = x - 4 + (w + 8) * eo(p);
  c.beginPath(); c.rect(x0, y - 220, Math.max(0, x1 - x0), 280); c.clip();
  c.fillText(text, x, y); c.restore(); return w;
}

function dot(c, x, y, col = INK, r = 4.0) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = col; c.fill();
}

function polyGrow(c, pts, p) {
  if (p <= 0) return null;
  const L = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(l); tot += l; }
  if (tot < 1e-4) return pts[0];
  let rem = tot * clamp(p); c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); let end = pts[0];
  for (let i = 1; i < pts.length && rem > 0; i++) {
    const u = Math.min(1, rem / L[i - 1]);
    end = [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)];
    c.lineTo(end[0], end[1]); rem -= L[i - 1];
  }
  c.stroke(); return end;
}

// World-anchored technical callout label (strictly clamped inside 9:16 safe zone)
function tag(c, t, [t0, t1], anchor, { dx, dy, name, spec = '', accent = false, align = 'auto', passFlag = false }) {
  const u = t - t0; if (u <= 0 || t >= t1 + 0.42) return;
  const out = seg(t, t1, t1 + 0.36);
  const col = accent ? ACC : INK;
  const nameFont = `600 24px ${SANS}`;
  const specFont = `500 17px ${MONO}`;
  const nw = textW(name, nameFont, 1.3);
  const sw = spec ? textW(spec, specFont, 0.3) : 0;
  const bw = Math.max(nw, sw);
  const left = align === 'left' ? true : (align === 'right' ? false : dx < 0);
  const lx = clamp(anchor[0] + dx, 76, PX - 76);
  const ly = clamp(anchor[1] + dy, 180, 1275);
  let tx = left ? lx - bw : lx + 14;
  tx = clamp(tx, 68, PX - bw - 82);
  c.save();
  // Clean paper backing strip behind label text for razor legibility on phone screens
  const bgP = eo(seg(u, 0.14, 0.38)) * (1 - eio(out));
  if (bgP > 0.01) {
    c.fillStyle = `rgba(246,245,240,${0.90 * bgP})`;
    c.fillRect(tx - 8, ly - 24, bw + 16, spec ? 58 : 34);
  }
  c.strokeStyle = col; c.lineWidth = 1.6;
  const knee = [left ? tx + bw + 8 : tx - 10, ly - 8];
  polyGrow(c, [anchor, knee], seg(u, 0, 0.28) * (1 - out));
  if (seg(u, 0.04, 0.18) > 0 && out < 1) dot(c, anchor[0], anchor[1], col, 4.2 * back(seg(u, 0.02, 0.16), 2));
  wipeText(c, name, tx, ly, seg(u, 0.12, 0.40), nameFont, col, 1.3, out, passFlag);
  if (spec) wipeText(c, spec, tx, ly + 25, seg(u, 0.22, 0.52), specFont, GRAPH, 0.3, out, passFlag);
  c.restore();
}

// Architectural dimension line with ticks and centered paper-backed value
function dimLine(c, a, b, off, text, p = 1, al = 1, ticks = 0, col = INK, passFlag = false) {
  if (p <= 0 || al <= 0) return;
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
  if (L < 4) return;
  const nx = -dy / L * off, ny = dx / L * off;
  const A = [a[0] + nx, a[1] + ny], Bp = [b[0] + nx, b[1] + ny];
  const q1 = seg(p, 0, 0.3), q2 = seg(p, 0.15, 0.8), q3 = seg(p, 0.55, 1);
  c.save(); c.globalAlpha = al; c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 1.2;
  if (off) {
    c.beginPath();
    c.moveTo(a[0] + nx * 0.12, a[1] + ny * 0.12); c.lineTo(lerp(a[0] + nx * 0.12, A[0] + nx * 0.12, q1), lerp(a[1] + ny * 0.12, A[1] + ny * 0.12, q1));
    c.moveTo(b[0] + nx * 0.12, b[1] + ny * 0.12); c.lineTo(lerp(b[0] + nx * 0.12, Bp[0] + nx * 0.12, q1), lerp(b[1] + ny * 0.12, Bp[1] + ny * 0.12, q1));
    c.stroke();
  }
  const M0 = [(A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2];
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(lerp(M0[0], A[0], ss(q2)), lerp(M0[1], A[1], ss(q2)));
  c.lineTo(lerp(M0[0], Bp[0], ss(q2)), lerp(M0[1], Bp[1], ss(q2)));
  c.stroke();
  const ux = dx / L, uy = dy / L;
  if (ticks && q2 > 0) {
    c.lineWidth = 1.1;
    for (let i = 0; i <= ticks; i++) {
      const f = i / ticks;
      if (Math.abs(f - 0.5) > ss(q2) / 2 + 1e-6) continue;
      const P0 = [lerp(A[0], Bp[0], f), lerp(A[1], Bp[1], f)];
      const hl = i % 5 === 0 ? 8 : 4.5;
      c.beginPath(); c.moveTo(P0[0] - uy * hl, P0[1] + ux * hl); c.lineTo(P0[0] + uy * hl, P0[1] - ux * hl); c.stroke();
    }
  }
  if (q2 >= 0.95) {
    for (const [P0, s] of [[A, 1], [Bp, -1]]) {
      c.beginPath(); c.moveTo(P0[0], P0[1]);
      c.lineTo(P0[0] + s * ux * 12 + uy * 4, P0[1] + s * uy * 12 - ux * 4);
      c.lineTo(P0[0] + s * ux * 12 - uy * 4, P0[1] + s * uy * 12 + ux * 4);
      c.closePath(); c.fill();
    }
  }
  if (q3 > 0 && text) {
    const font = `600 22px ${MONO}`;
    const tw = textW(text, font, 0.2);
    c.fillStyle = PAPER;
    c.fillRect(M0[0] - tw / 2 - 10, M0[1] - 16, tw + 20, 32);
    c.globalAlpha = al * ss(q3);
    c.fillStyle = col; c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, M0[0], M0[1] + 1);
    if (CAPTURE && al > 0.5 && q3 > 0.6) {
      CAPTURE.push({ id: text, text, x0: Math.round(M0[0] - tw / 2), y0: Math.round(M0[1] - 14), x1: Math.round(M0[0] + tw / 2), y1: Math.round(M0[1] + 14), ...(passFlag ? { pass: true } : {}) });
    }
  }
  c.restore();
}

function drawArrow(c, x0, y0, x1, y1, col = ACC, lw = 3.0, head = 13) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
  if (L < 3) return;
  const ux = dx / L, uy = dy / L;
  c.save(); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = lw;
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 - ux * head * 0.7, y1 - uy * head * 0.7); c.stroke();
  c.beginPath(); c.moveTo(x1, y1);
  c.lineTo(x1 - ux * head + uy * head * 0.45, y1 - uy * head - ux * head * 0.45);
  c.lineTo(x1 - ux * head - uy * head * 0.45, y1 - uy * head + ux * head * 0.45);
  c.closePath(); c.fill(); c.restore();
}

// ---------- BEAT 1: Clean Dark-Glass Comment Card (0:00 – 0:05) ----------
function drawCommentCard(c, t) {
  const [t0, t1] = K.commentCard;
  if (t > t1 + 0.45) return;
  const pin = eo(seg(t, t0, t0 + 0.28));
  const out = eio(seg(t, t1, t1 + 0.36));
  const al = pin * (1 - out);
  if (al <= 0.01) return;
  const x = 76, y = 160, w = 928, h = 148, r = 14;
  c.save();
  // Clip left-to-right plotter reveal on entry/exit
  const cx0 = x - 6 + (w + 12) * out;
  const cx1 = x - 6 + (w + 12) * pin;
  c.beginPath(); c.rect(cx0, y - 10, Math.max(0, cx1 - cx0), h + 20); c.clip();

  // Translucent dark-glass backing (crisp monochrome charcoal matching ink #141414)
  c.beginPath(); c.roundRect(x, y, w, h, r);
  c.fillStyle = 'rgba(20, 20, 20, 0.91)'; c.fill();
  c.strokeStyle = '#141414'; c.lineWidth = 2; c.stroke();
  // Subtle inner glass hairline highlight
  c.beginPath(); c.roundRect(x + 2, y + 2, w - 4, h - 4, r - 2);
  c.strokeStyle = 'rgba(246, 245, 240, 0.16)'; c.lineWidth = 1; c.stroke();

  // Avatar circle
  c.beginPath(); c.arc(x + 62, y + h / 2, 34, 0, Math.PI * 2);
  c.fillStyle = '#2d2d2b'; c.fill();
  c.strokeStyle = 'rgba(246, 245, 240, 0.45)'; c.lineWidth = 1.5; c.stroke();
  c.font = `600 22px ${MONO}`; c.fillStyle = '#f6f5f0'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('0A', x + 62, y + h / 2 + 1);

  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  wipeText(c, '@0ut0fafricaa  ·  VIEWER COMMENT', x + 118, y + 54, seg(t, 0.08, 0.35), `500 20px ${MONO}`, '#b8b7b2', 0.8, out);
  wipeText(c, 'Hull vs. Mast?', x + 118, y + 110, seg(t, 0.14, 0.45), `600 44px ${SANS}`, '#f6f5f0', 0.5, out);

  // Small right-side reply indicator icon (drafting monochrome)
  c.strokeStyle = 'rgba(246, 245, 240, 0.35)'; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(x + w - 48, y + 50); c.lineTo(x + w - 26, y + 50); c.lineTo(x + w - 26, y + 72); c.stroke();
  c.restore();
}

// ---------- BEAT 2B: Wolfson Unit 50% Pie + Bar Callout Plate (13.25 – 22.10 s) ----------
function drawWolfsonPlate(c, t) {
  const [t0, t1] = K.dataPlate;
  if (t < t0 || t > t1 + 0.45) return;
  const pin = eo(seg(t, t0, t0 + 0.45));
  const out = eio(seg(t, t1, t1 + 0.38));
  if (pin <= 0 || out >= 1) return;

  const x = 68, y = 172, w = 944, h = 446;
  c.save();
  // Paper plate with crisp ink border (strictly STYLE.md drafting aesthetic)
  c.globalAlpha = 1 - out;
  c.fillStyle = 'rgba(246,245,240,0.95)';
  c.fillRect(x, y, w * pin, h);
  c.strokeStyle = INK; c.lineWidth = 2;
  c.beginPath();
  c.moveTo(x, y); c.lineTo(x + w * pin, y);
  c.moveTo(x, y + h); c.lineTo(x + w * pin, y + h);
  if (pin > 0.35) {
    const hv = eo(seg(pin, 0.35, 1));
    c.moveTo(x, y); c.lineTo(x, y + h * hv);
    c.moveTo(x + w, y); c.lineTo(x + w, y + h * hv);
  }
  c.stroke();
  // Header divider
  c.lineWidth = 1;
  c.beginPath(); c.moveTo(x, y + 54); c.lineTo(x + w * pin, y + 54); c.stroke();

  wipeText(c, 'UK MAIB REPORT 22/2026  ·  WOLFSON UNIT', x + 24, y + 36, seg(t, t0 + 0.12, t0 + 0.55), `500 18px ${MONO}`, GRAPH, 1.4, out);

  // Left: Architectural Pie / Donut Chart (cx = x + 165, cy = y + 250, r = 114)
  const cx = x + 168, cy = y + 248, R0 = 114, Ri = 46;
  const p50 = eo(seg(t, K.pie50[0], K.pie50[1]));
  const pRest = eo(seg(t, K.pieRest[0], K.pieRest[1]));

  // Background circle guide
  c.strokeStyle = 'rgba(20,20,20,0.22)'; c.lineWidth = 1.2;
  c.beginPath(); c.arc(cx, cy, R0, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(cx, cy, Ri, 0, Math.PI * 2); c.stroke();

  // 50% Bare Mast wedge in solid #FF4D1A accent (starts at top -PI/2 -> +PI/2)
  if (p50 > 0) {
    const a0 = -Math.PI / 2, a1 = a0 + Math.PI * p50;
    c.beginPath(); c.arc(cx, cy, R0, a0, a1); c.arc(cx, cy, Ri, a1, a0, true); c.closePath();
    c.fillStyle = ACC; c.fill();
    c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke();
  }
  // ~38% Rigging & Furled Sails wedge in 45° graphite hatching (+PI/2 -> +PI/2 + 0.38*2PI)
  if (pRest > 0) {
    const a0 = Math.PI / 2, a1 = a0 + Math.PI * 2 * 0.38 * pRest;
    c.save();
    c.beginPath(); c.arc(cx, cy, R0, a0, a1); c.arc(cx, cy, Ri, a1, a0, true); c.closePath();
    c.fillStyle = '#e6e5e0'; c.fill();
    c.clip();
    c.strokeStyle = GRAPH; c.lineWidth = 1.6;
    c.beginPath();
    for (let k = -260; k < 260; k += 8) { c.moveTo(cx + k, cy - R0); c.lineTo(cx + k - R0 * 2, cy + R0); }
    c.stroke();
    c.restore();
    c.beginPath(); c.arc(cx, cy, R0, a0, a1); c.arc(cx, cy, Ri, a1, a0, true); c.closePath();
    c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke();

    // Remaining ~12% Hull sliver (pale warm grey)
    const a2 = Math.PI / 2 + Math.PI * 2 * 0.38, a3 = a2 + Math.PI * 2 * 0.12 * pRest;
    c.beginPath(); c.arc(cx, cy, R0, a2, a3); c.arc(cx, cy, Ri, a3, a2, true); c.closePath();
    c.fillStyle = '#f6f5f0'; c.fill();
    c.strokeStyle = FAINT; c.lineWidth = 1.2; c.stroke();
  }
  // Center readout inside donut
  if (p50 > 0.2) {
    const pct = Math.round(50 * p50);
    c.font = `600 32px ${MONO}`; c.fillStyle = ACC; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(`${pct}%`, cx, cy + 2);
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  }
  // Small hull footnote below pie
  if (pRest > 0.5) {
    wipeText(c, 'HULL = MINOR SHARE', cx - 88, cy + R0 + 34, seg(t, K.pieRest[0] + 0.4, K.pieRest[0] + 0.8), `500 15px ${MONO}`, FAINT, 1.0, out);
  }

  // Right column: Stacked Horizontal Bar + Bold Flash Callouts
  const rx = x + 324, rw = w - 352;
  // Bar 1: BARE MAST ALONE = 50% OF TIPPING MOMENT
  wipeText(c, 'BARE MAST ALONE', rx, y + 114, seg(t, K.pie50[0] - 0.15, K.pie50[0] + 0.30), `600 28px ${SANS}`, ACC, 0.8, out);
  wipeText(c, '= 50% OF TIPPING MOMENT', rx, y + 150, seg(t, K.pie50[0], K.pie50[0] + 0.42), `600 28px ${SANS}`, INK, 0.5, out);
  // Horizontal bar 1 track & fill
  const by1 = y + 170, bh = 28;
  c.strokeStyle = INK; c.lineWidth = 1.4; c.strokeRect(rx, by1, rw, bh);
  if (p50 > 0) {
    c.fillStyle = ACC; c.fillRect(rx + 1, by1 + 1, (rw * 0.50 - 1) * p50, bh - 2);
    // 50% centerline tick
    c.beginPath(); c.moveTo(rx + rw * 0.5, by1 - 6); c.lineTo(rx + rw * 0.5, by1 + bh + 6); c.stroke();
  }

  // Bar 2: RIGGING & FURLED SAILS = MOST OF THE REST
  wipeText(c, 'RIGGING & FURLED SAILS', rx, y + 266, seg(t, K.pieRest[0] - 0.1, K.pieRest[0] + 0.35), `600 26px ${SANS}`, INK, 0.8, out);
  wipeText(c, '= MOST OF THE REST', rx, y + 300, seg(t, K.pieRest[0] + 0.05, K.pieRest[0] + 0.45), `600 26px ${SANS}`, GRAPH, 0.5, out);
  const by2 = y + 320;
  c.strokeStyle = INK; c.lineWidth = 1.4; c.strokeRect(rx, by2, rw, bh);
  if (p50 > 0) {
    // faint ghost of mast's 50%
    c.fillStyle = 'rgba(255,77,26,0.16)'; c.fillRect(rx + 1, by2 + 1, rw * 0.50 - 1, bh - 2);
  }
  if (pRest > 0) {
    const sx = rx + rw * 0.50, sw2 = rw * 0.38 * pRest;
    c.save();
    c.beginPath(); c.rect(sx, by2 + 1, sw2, bh - 2); c.clip();
    c.fillStyle = '#dfded8'; c.fillRect(sx, by2 + 1, sw2, bh - 2);
    c.strokeStyle = INK; c.lineWidth = 1.5;
    c.beginPath(); for (let k = -40; k < sw2 + 40; k += 8) { c.moveTo(sx + k, by2); c.lineTo(sx + k - 30, by2 + bh); } c.stroke();
    c.restore();
    c.strokeStyle = INK; c.lineWidth = 1.4; c.strokeRect(sx, by2, sw2, bh);
  }
  // Scale ticks 0% · 50% · 100%
  c.font = `500 15px ${MONO}`; c.fillStyle = FAINT;
  c.fillText('0%', rx, by2 + 52);
  c.fillText('50%', rx + rw * 0.50 - 14, by2 + 52);
  c.fillText('100%', rx + rw - 38, by2 + 52);
  c.restore();
}

// ---------- BEAT 3A: Torque Lever-Arm Crowbar Diagram (22.45 – 26.25 s) ----------
function drawCrowbarDiagram(c, t) {
  const pin = eo(seg(t, K.crowbarIn[0], K.crowbarIn[0] + 0.55));
  const out = eio(seg(t, K.crowbarOut[0], K.crowbarOut[1]));
  const al = pin * (1 - out);
  if (al <= 0.01) return;

  const pFulc = pH([MAST_X, 0, 0]);
  const pMid = pH([MAST_X, 42, 0]);
  const pTop = pH([MAST_X, MAST_H, 0]);

  c.save();
  c.globalAlpha = al;

  // Header callout in upper safe zone
  wipeText(c, 'TORQUE LEVER ARM', 82, 232, seg(t, K.crowbarIn[0] + 0.05, K.crowbarIn[0] + 0.45), `600 40px ${SANS}`, INK, 0.8, out);
  wipeText(c, 'M = F × d  ·  GIANT CROWBAR', 82, 272, seg(t, K.crowbarIn[0] + 0.25, K.crowbarIn[0] + 0.70), `600 22px ${MONO}`, ACC, 0.8, out);

  // Horizontal wind force arrows pushing high up on the mast (left -> right in bow-on view!)
  const wP = eo(seg(t, K.crowbarIn[0] + 0.15, K.crowbarIn[0] + 0.95));
  const windYs = [28, 40, 52, 64];
  for (let i = 0; i < windYs.length; i++) {
    const pt = pH([MAST_X, windYs[i], 0]);
    const len = lerp(95, 195, i / 3) * wP;
    const phase = ((t * 1.9 + i * 0.23) % 1);
    const xEnd = pt[0] - 18, xStart = xEnd - len;
    drawArrow(c, xStart, pt[1], xEnd, pt[1], ACC, 3.0, 13);
    // Subtle trailing wind-gust dashes
    c.strokeStyle = 'rgba(255,77,26,0.45)'; c.lineWidth = 1.4; c.setLineDash([12, 8]);
    c.beginPath(); c.moveTo(xStart - 20 - phase * 45, pt[1]); c.lineTo(xStart - 6, pt[1]); c.stroke();
    c.setLineDash([]);
  }
  if (wP > 0.4) {
    const pWLab = pH([MAST_X, 68, 0]);
    wipeText(c, 'WIND FORCE (F)', clamp(pWLab[0] - 245, 76, 520), clamp(pWLab[1] - 16, 315, 580), seg(t, K.crowbarIn[0] + 0.35, K.crowbarIn[0] + 0.8), `600 21px ${MONO}`, ACC, 0.8, out);
  }

  // Vertical lever arm dimension line from fulcrum to high center of wind effort (on the left/windward side of mast)
  dimLine(c, [pFulc[0] - 42, pFulc[1]], [pMid[0] - 42, pMid[1]], -22, 'LEVER ARM d', seg(t, K.crowbarIn[0] + 0.4, K.crowbarIn[0] + 1.1), al, 8, INK);

  // Fulcrum triangle at waterline/keel pivot
  c.fillStyle = INK; c.strokeStyle = INK; c.lineWidth = 2;
  c.beginPath();
  c.moveTo(pFulc[0], pFulc[1] + 6);
  c.lineTo(pFulc[0] - 16, pFulc[1] + 32);
  c.lineTo(pFulc[0] + 16, pFulc[1] + 32);
  c.closePath(); c.stroke();
  wipeText(c, 'KEEL FULCRUM', pFulc[0] - 78, pFulc[1] + 58, seg(t, K.crowbarIn[0] + 0.5, K.crowbarIn[0] + 0.9), `500 17px ${MONO}`, GRAPH, 0.8, out);

  // Clockwise torque rotation arc around fulcrum (sweeps right, matching mast lean!)
  const arcP = eo(seg(t, K.crowbarIn[0] + 0.55, K.crowbarIn[0] + 1.25));
  if (arcP > 0) {
    const r = 104, a0 = -Math.PI * 0.48, a1 = a0 + Math.PI * 0.42 * arcP;
    c.strokeStyle = ACC; c.lineWidth = 3.2;
    c.beginPath(); c.arc(pFulc[0], pFulc[1], r, a0, a1); c.stroke();
    const ax = pFulc[0] + Math.cos(a1) * r, ay = pFulc[1] + Math.sin(a1) * r;
    const tx = -Math.sin(a1), ty = Math.cos(a1);
    drawArrow(c, ax - tx * 16, ay - ty * 16, ax + tx * 4, ay + ty * 4, ACC, 3.0, 13);
  }
  c.restore();
}

// ---------- BEAT 3B: Top-Down Mast Cross-Section Magnifier (Aerodynamic LIFT) + Heel Angle Protractor (25.55 – 29.05 s) ----------
function drawLiftMagnifier(c, t) {
  const pin = eo(seg(t, K.magIn[0], K.magIn[1]));
  const out = eio(seg(t, K.magOut[0], K.magOut[1]));
  const p = pin * (1 - out);
  if (p <= 0.01) return;

  const cx = 310, cy = 408, R = 172 * p;
  const anchor = pH([MAST_X, 44, 0]);

  c.save();
  // Target circle on the 3D mast + dashed connector line to magnifier rim
  c.globalAlpha = 1 - out;
  c.strokeStyle = INK; c.lineWidth = 1.6;
  c.beginPath(); c.arc(anchor[0], anchor[1], 18, 0, Math.PI * 2); c.stroke();
  const ang = Math.atan2(cy - anchor[1], cx - anchor[0]);
  c.setLineDash([6, 5]);
  c.beginPath();
  c.moveTo(anchor[0] + Math.cos(ang) * 18, anchor[1] + Math.sin(ang) * 18);
  c.lineTo(cx - Math.cos(ang) * R, cy - Math.sin(ang) * R);
  c.stroke(); c.setLineDash([]);

  // Circular magnifier plate
  c.save();
  c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.clip();
  c.fillStyle = PAPER; c.fillRect(cx - R, cy - R, R * 2, R * 2);
  // Subtle micro drafting grid inside magnifier
  c.strokeStyle = 'rgba(20,20,20,0.06)'; c.lineWidth = 1;
  for (let gx = cx - 180; gx <= cx + 180; gx += 24) { c.beginPath(); c.moveTo(gx, cy - R); c.lineTo(gx, cy + R); c.stroke(); }
  for (let gy = cy - 180; gy <= cy + 180; gy += 24) { c.beginPath(); c.moveTo(cx - R, gy); c.lineTo(cx + R, gy); c.stroke(); }

  // Animated crosswind streamlines curving around elliptical mast section (angled slightly for AoA lift!)
  const aoa = -0.26; // slight angle of attack creating lift!
  c.strokeStyle = 'rgba(90,89,85,0.55)'; c.lineWidth = 1.8;
  const dashOff = -t * 70;
  for (const sy of [-102, -62, -26, 26, 62, 102]) {
    const bend = sy < 0 ? -34 * Math.exp(-Math.abs(sy) / 70) : 22 * Math.exp(-Math.abs(sy) / 70);
    c.setLineDash([16, 10]); c.lineDashOffset = dashOff;
    c.beginPath();
    c.moveTo(cx - 175, cy + sy);
    c.bezierCurveTo(cx - 55, cy + sy + bend * 0.9, cx + 45, cy + sy + bend * 1.15, cx + 175, cy + sy + 14);
    c.stroke();
  }
  c.setLineDash([]);

  // Hollow elliptical aluminium mast wall cross-section (45° hatched ring per STYLE.md!)
  c.save();
  c.translate(cx, cy);
  c.rotate(aoa);
  // Outer & inner ellipse wall with 45° architectural hatching
  c.beginPath();
  c.ellipse(0, 0, 74, 38, 0, 0, Math.PI * 2);
  c.ellipse(0, 0, 56, 25, 0, 0, Math.PI * 2, true);
  c.save(); c.clip('evenodd');
  c.fillStyle = '#e6e5e0'; c.fillRect(-90, -50, 180, 100);
  c.strokeStyle = INK; c.lineWidth = 1.4;
  c.beginPath(); for (let k = -140; k < 140; k += 7) { c.moveTo(k, -50); c.lineTo(k - 80, 50); } c.stroke();
  c.restore();
  c.strokeStyle = INK; c.lineWidth = 2.6;
  c.beginPath(); c.ellipse(0, 0, 74, 38, 0, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 1.6;
  c.beginPath(); c.ellipse(0, 0, 56, 25, 0, 0, Math.PI * 2); c.stroke();
  // Sail track groove at trailing edge
  c.fillStyle = INK; c.fillRect(68, -4, 9, 8);
  c.restore();

  // Bold AERODYNAMIC LIFT vector (perpendicular to airflow, in #FF4D1A!) + DRAG vector (in ink)
  const lp = eo(seg(t, K.magIn[0] + 0.25, K.magIn[0] + 0.85));
  if (lp > 0) {
    drawArrow(c, cx, cy, cx + 18 * lp, cy - 128 * lp, ACC, 4.2, 16);
    drawArrow(c, cx, cy, cx + 92 * lp, cy + 8 * lp, INK, 2.4, 11);
    c.font = `600 18px ${MONO}`; c.fillStyle = ACC; c.fillText('LIFT', cx + 28, cy - 102);
    c.fillStyle = INK; c.fillText('DRAG', cx + 88, cy + 32);
    c.fillStyle = GRAPH; c.font = `500 14px ${MONO}`; c.fillText('WIND →', cx - 126, cy - 78);
  }
  c.restore(); // end circle clip

  // Crisp 2.4px ink rim
  c.strokeStyle = INK; c.lineWidth = 2.4;
  c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.stroke();

  // Magnifier caption to the right of circle (strictly inside safe zone!)
  const tx = 516, ty = 310;
  wipeText(c, 'MAST SECTION', tx, ty, seg(t, K.magIn[0] + 0.15, K.magIn[0] + 0.55), `600 28px ${SANS}`, INK, 1.0, out);
  wipeText(c, 'AERODYNAMIC', tx, ty + 48, seg(t, K.magIn[0] + 0.25, K.magIn[0] + 0.65), `600 32px ${SANS}`, ACC, 0.8, out);
  wipeText(c, 'LIFT PROFILE', tx, ty + 86, seg(t, K.magIn[0] + 0.35, K.magIn[0] + 0.75), `600 32px ${SANS}`, ACC, 0.8, out);
  wipeText(c, 'TOP-DOWN CUTAWAY', tx, ty + 120, seg(t, K.magIn[0] + 0.45, K.magIn[0] + 0.85), `500 16px ${MONO}`, GRAPH, 1.2, out);

  // Live Heel Angle Protractor readout during Beat 3 (shows heel passing 50° -> 66°)
  const deg = Math.round(heelDegAt(t));
  if (deg >= 20) {
    const col = deg >= 50 ? ACC : INK;
    c.fillStyle = 'rgba(246,245,240,0.92)'; c.fillRect(tx - 6, ty + 148, 390, 68);
    c.strokeStyle = col; c.lineWidth = 1.6; c.strokeRect(tx - 6, ty + 148, 390, 68);
    c.font = `500 15px ${MONO}`; c.fillStyle = GRAPH; c.fillText('LIVE HEEL ANGLE', tx + 10, ty + 172);
    c.font = `600 30px ${MONO}`; c.fillStyle = col; c.fillText(`${deg}°  ${deg >= 50 ? 'PAST 50°' : ''}`, tx + 10, ty + 205);
  }
  c.restore();
}

// ---------- BEAT 4: Ghost Lowered Centreboard Outline + Knockdown Telemetry + Bottom-Center CTA Arrow ----------
function drawGhostCentreboard(c, t) {
  const pin = eo(seg(t, 29.8, 30.5));
  const out = eio(seg(t, 34.4, 35.1));
  const al = pin * (1 - out);
  if (al <= 0.01) return;
  const tx = MAST_X - 0.8;
  // Project lowered centreboard silhouette (y = -4.05 down to -9.80 in heelGroup local coordinates!)
  const pts = [
    [tx + 3.0, -4.05, 0],
    [tx + 2.3, -9.80, 0],
    [tx - 2.9, -9.80, 0],
    [tx - 3.3, -4.05, 0],
  ].map(pH);
  c.save();
  c.globalAlpha = al;
  c.strokeStyle = GRAPH; c.lineWidth = 2.0; c.setLineDash([8, 6]);
  c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.stroke();
  c.setLineDash([]);
  // Subtle down-arrow showing where lowered stability blade was missing
  const midTop = [(pts[0][0] + pts[3][0]) / 2, (pts[0][1] + pts[3][1]) / 2];
  const midBot = [(pts[1][0] + pts[2][0]) / 2, (pts[1][1] + pts[2][1]) / 2];
  c.strokeStyle = FAINT; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(midTop[0], midTop[1] + 8); c.lineTo(midBot[0], midBot[1] - 8); c.stroke();
  c.restore();
}

function drawKnockdownTelemetry(c, t) {
  const [t0, t1] = K.telemetryIn;
  if (t < t0) return;
  const pin = eo(seg(t, t0, t0 + 0.45));
  const deg = heelDegAt(t);
  const past73 = deg >= 72.5;
  // Elapsed knockdown stopwatch: 0.0 s at 31.10 -> 14.6 s at 35.10 (showing < 15 seconds!)
  const sec = lerp(0.0, 14.6, eo(seg(t, K.rollStart, K.rollEnd)));

  const x = 76, y = 166, w = 928, h = 164;
  c.save();
  c.fillStyle = 'rgba(246,245,240,0.94)';
  c.fillRect(x, y, w * pin, h);
  c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(x, y, w * pin, h);

  // Left: Live Architectural Heel Protractor (0° vertical -> 50° -> 73° CRITICAL -> live angle)
  const cx = x + 108, cy = y + 128, r = 90;
  c.strokeStyle = 'rgba(20,20,20,0.22)'; c.lineWidth = 1.4;
  c.beginPath(); c.arc(cx, cy, r, -Math.PI / 2, 0.12); c.stroke();
  // 0° vertical datum & horizontal waterline datum
  c.strokeStyle = GRAPH; c.lineWidth = 1.2; c.setLineDash([4, 4]);
  c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx, cy - r - 8); c.moveTo(cx, cy); c.lineTo(cx + r + 8, cy); c.stroke();
  c.setLineDash([]);
  // 73° critical threshold radial mark in #FF4D1A
  const a73 = -Math.PI / 2 + 73 * Math.PI / 180;
  c.strokeStyle = ACC; c.lineWidth = 1.8;
  c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a73) * (r + 6), cy + Math.sin(a73) * (r + 6)); c.stroke();
  // Filled swept heel sector
  const aLive = -Math.PI / 2 + deg * Math.PI / 180;
  c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r, -Math.PI / 2, aLive); c.closePath();
  c.fillStyle = past73 ? 'rgba(255,77,26,0.28)' : 'rgba(20,20,20,0.12)'; c.fill();
  // Live mast indicator needle
  c.strokeStyle = past73 ? ACC : INK; c.lineWidth = 3.2;
  c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(aLive) * r, cy + Math.sin(aLive) * r); c.stroke();
  dot(c, cx, cy, INK, 4.5);

  // Middle: Heel Angle Digital Readout
  c.strokeStyle = 'rgba(20,20,20,0.18)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(x + 245, y + 18); c.lineTo(x + 245, y + h - 18); c.moveTo(x + 610, y + 18); c.lineTo(x + 610, y + h - 18); c.stroke();

  wipeText(c, 'ROLL ANGLE', x + 272, y + 54, seg(t, t0 + 0.1, t0 + 0.4), `500 18px ${MONO}`, GRAPH, 1.4, 0, true);
  c.font = `600 62px ${MONO}`; c.fillStyle = past73 ? ACC : INK;
  c.fillText(`${Math.round(deg)}°`, x + 270, y + 122);
  if (past73) {
    wipeText(c, 'PAST 73° CRITICAL', x + 412, y + 114, seg(t, K.roll73, K.roll73 + 0.35), `600 17px ${MONO}`, ACC, 0.6, 0, true);
  }

  // Right: Elapsed Knockdown Stopwatch (< 15 s)
  wipeText(c, 'KNOCKDOWN TIME', x + 636, y + 54, seg(t, t0 + 0.15, t0 + 0.45), `500 18px ${MONO}`, GRAPH, 1.4, 0, true);
  c.font = `600 54px ${MONO}`; c.fillStyle = INK;
  c.fillText(`${sec.toFixed(1)}s`, x + 634, y + 118);
  wipeText(c, 'UNDER 15 SECONDS', x + 636, y + 146, seg(t, t0 + 0.25, t0 + 0.65), `600 16px ${MONO}`, ACC, 0.8, 0, true);
  c.restore();
}

function drawBottomCTA(c, t) {
  const [t0] = K.ctaIn;
  if (t < t0) return;
  const p = eo(seg(t, t0, t0 + 0.42));
  // Centered cleanly at bottom of safe zone (y = 1265..1432), right above bottom 25% UI zone (y = 1440), pointing directly into YouTube's Related Video link!
  const cx = PX / 2, w = 520, h = 76, x = cx - w / 2, y = 1272;
  c.save();
  c.fillStyle = 'rgba(246,245,240,0.96)';
  c.fillRect(x, y, w * p, h);
  c.strokeStyle = INK; c.lineWidth = 2.2;
  c.strokeRect(x, y, w * p, h);
  // Single accent bar on left edge
  c.fillStyle = ACC;
  c.fillRect(x, y, 8, h * p);

  const label = 'FULL BREAKDOWN BELOW';
  const font = `600 28px ${SANS}`;
  const tw = textW(label, font, 1.6);
  wipeText(c, label, cx - tw / 2 + 4, y + 48, seg(t, t0 + 0.12, t0 + 0.50), font, INK, 1.6, 0);

  // Clean animated architectural downward arrow + double chevron pointing directly toward Related Video link below y = 1440!
  const ap = eo(seg(t, t0 + 0.25, t0 + 0.65));
  if (ap > 0) {
    const bob = Math.sin((t - t0) * 5.2) * 7;
    const ay0 = y + h + 14;
    const ay1 = ay0 + 54 * ap + bob;
    drawArrow(c, cx, ay0, cx, ay1, ACC, 3.6, 16);
    // Secondary crisp drafting chevron
    c.strokeStyle = INK; c.lineWidth = 2.0;
    const cy2 = ay1 + 14;
    c.beginPath(); c.moveTo(cx - 16, cy2 - 10); c.lineTo(cx, cy2 + 4); c.lineTo(cx + 16, cy2 - 10); c.stroke();
  }
  c.restore();
}

// ---------- Burned-in Subtitles (strictly inside vertical safe zone, above bottom 25% y = 1440!) ----------
function subtitles(c, t) {
  if (!SUBS) return;
  const s = TLJ.subs.find(s => t >= s.t0 && t < s.t1);
  if (!s) return;
  const a = Math.min(1, (t - s.t0) / 0.10, (s.t1 - t) / 0.10);
  const font = `600 30px ${SANS}`;
  // Wrap cleanly to 2 lines max within 840 px safe width
  const words = s.en.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (textW(test, font, 0.3) > 830 && cur) { lines.push(cur); cur = w; }
    else cur = test;
  }
  if (cur) lines.push(cur);

  const lineH = 40;
  const boxH = lines.length * lineH + 28;
  const maxW = Math.max(...lines.map(l => textW(l, font, 0.3))) + 44;
  // Lift subtitle cleanly during final CTA (t >= 34.85) with a crisp 40 px gap above FULL BREAKDOWN BELOW!
  const lift = eio(seg(t, 34.6, 35.0)) * 172;
  const x = Math.round((PX - maxW) / 2);
  const y = Math.round(1408 - boxH - lift);

  c.save();
  c.globalAlpha = clamp(a);
  c.fillStyle = 'rgba(246,245,240,0.93)';
  c.fillRect(x, y, maxW, boxH);
  c.fillStyle = INK;
  c.fillRect(x, y, 4, boxH);
  c.strokeStyle = 'rgba(20,20,20,0.16)'; c.lineWidth = 1;
  c.strokeRect(x + 0.5, y + 0.5, maxW - 1, boxH - 1);
  c.font = font; c.letterSpacing = '0.3px'; c.fillStyle = INK; c.textBaseline = 'alphabetic';
  lines.forEach((l, i) => c.fillText(l, x + 22, y + 38 + i * lineH));
  c.restore();
}

// ---------- Master 2D Overlay Composition ----------
function overlay(t, c) {
  // Subtle top technical metadata line (above safe content, pass=true)
  {
    const foot = 'S/Y BAYESIAN  ·  55.9 m HULL  ·  72.25 m MAST  ·  MAIB 22/2026';
    wipeText(c, foot, 76, 134, seg(t, 0.2, 0.9), `500 15px ${MONO}`, FAINT, 1.4, 0, true);
  }

  // Waterline WL 0.0 m horizontal dashed datum line (Beats 1, 2A, 4)
  {
    const wlVis = (1 - seg(t, 13.4, 14.0)) + seg(t, 28.9, 29.5);
    if (wlVis > 0.01) {
      const wl = pW([MAST_X, 0, 0]);
      if (wl[1] > 260 && wl[1] < 1340) {
        c.save(); c.globalAlpha = clamp(wlVis) * 0.72;
        c.strokeStyle = GRAPH; c.lineWidth = 1.2; c.setLineDash([7, 6]);
        c.beginPath(); c.moveTo(64, wl[1]); c.lineTo(PX - 64, wl[1]); c.stroke();
        c.setLineDash([]);
        c.font = `500 15px ${MONO}`; c.fillStyle = GRAPH;
        c.fillText('WL 0.0 m', 70, wl[1] - 7);
        c.restore();
      }
    }
  }

  // Beat 1: Opening section sweep plane wireframe + Comment Card + Dimensions + Hook Accent Badge
  const sw = seg(t, K.sweep[0], K.sweep[1]);
  if (sw > 0 && sw < 1) {
    const x = lerp(-HALF_L - 1, HALF_L + 1, eio(sw));
    const al = Math.min(1, sw * 6, (1 - sw) * 6);
    const cs = [[x, -5, 8], [x, 74, 8], [x, 74, -8], [x, -5, -8]].map(pW);
    c.save(); c.globalAlpha = al; c.strokeStyle = FAINT; c.lineWidth = 1.2; c.setLineDash([6, 5]);
    c.beginPath(); cs.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.stroke();
    c.setLineDash([]); c.restore();
  }
  drawCommentCard(c, t);
  if (t < K.dimHull[1] + 0.45) {
    const p = seg(t, K.dimHull[0], K.dimHull[0] + 0.7), out = seg(t, K.dimHull[1], K.dimHull[1] + 0.35);
    dimLine(c, pW([-HALF_L, -4.5, 0]), pW([HALF_L, -4.5, 0]), 24, '55.9 m HULL', p, 1 - out, 10, INK);
  }
  if (t < K.dimMast1[1] + 0.45) {
    const p = seg(t, K.dimMast1[0], K.dimMast1[0] + 0.8), out = seg(t, K.dimMast1[1], K.dimMast1[1] + 0.35);
    dimLine(c, pW([MAST_X - 8, 0, 0]), pW([MAST_X - 8, MAST_H, 0]), -52, '72.25 m / 237 ft', p, 1 - out, 14, t > 3.1 ? ACC : INK);
  }
  tag(c, t, K.tagZeroSails1, pW([MAST_X, 54, 0]), { dx: 110, dy: -22, name: 'ZERO SAILS HOISTED', spec: 'bare aluminium mast' });
  tag(c, t, K.tagHalfTip, pW([MAST_X, 34, 0]), { dx: 105, dy: 12, name: '50% TIPPING FORCE', accent: true });

  // Beat 2A: Bare Rig + Vertical Scale Pan + 20-Story Office Building
  tag(c, t, K.tagBareRig, pW([MAST_X - 10, 6.8, 0]), { dx: -85, dy: -165, name: 'ZERO SAILS UP', spec: 'furled in boom' });
  if (t >= K.dimMast2[0] && t < K.dimMast2[1] + 0.45) {
    const p = seg(t, K.dimMast2[0], K.dimMast2[0] + 0.8), out = seg(t, K.dimMast2[1], K.dimMast2[1] + 0.35);
    const xRef = t > 9.5 ? MAST_X - 7 : MAST_X - 5;
    dimLine(c, pW([xRef, 0, 0]), pW([xRef, MAST_H, 0]), -44, '237 ft (72.25 m)', p, 1 - out, 14, ACC);
  }
  if (t >= K.dimBldg[0] && t < K.dimBldg[1] + 0.45) {
    const p = seg(t, K.dimBldg[0], K.dimBldg[0] + 0.7), out = seg(t, K.dimBldg[1], K.dimBldg[1] + 0.35);
    const al = 1 - out;
    // Horizontal roofline tie-line linking 72.25 m masthead across to 20th floor roof
    const mTop = pW([MAST_X, MAST_H, 0]), bTop = pW([BLDG_X - BLDG_W / 2, BLDG_H, 0]);
    c.save(); c.globalAlpha = al * eo(p); c.strokeStyle = ACC; c.lineWidth = 1.6; c.setLineDash([7, 5]);
    c.beginPath(); c.moveTo(mTop[0], mTop[1]); c.lineTo(lerp(mTop[0], bTop[0], eo(p)), lerp(mTop[1], bTop[1], eo(p))); c.stroke();
    c.setLineDash([]); c.restore();
    // Floor markers 05F, 10F, 15F, 20F
    c.save(); c.globalAlpha = al * eo(p); c.font = `500 16px ${MONO}`; c.fillStyle = GRAPH;
    for (const fl of [5, 10, 15, 20]) {
      const fp = pW([BLDG_X - BLDG_W / 2 - 1.5, fl * BLDG_FLOOR_H, 0]);
      c.fillText(`${String(fl).padStart(2, '0')}F`, fp[0] - 32, fp[1] + 5);
    }
    c.restore();
    // Building height callout cleanly ABOVE the 20F roofline
    const bTopC = pW([BLDG_X, BLDG_H, 0]);
    wipeText(c, '20-STORY BUILDING', clamp(bTopC[0] - 155, 510, 680), clamp(bTopC[1] - 58, 188, 320), seg(t, K.dimBldg[0] + 0.1, K.dimBldg[0] + 0.55), `600 26px ${SANS}`, INK, 0.8, out);
    wipeText(c, '~72 m · 1:1 SCALE', clamp(bTopC[0] - 155, 510, 680), clamp(bTopC[1] - 28, 218, 350), seg(t, K.dimBldg[0] + 0.25, K.dimBldg[0] + 0.65), `500 18px ${MONO}`, GRAPH, 0.6, out);
  }

  // Beat 2B: Wolfson Unit 50% Pie/Bar Plate + Rigging & Furled Sails leader
  drawWolfsonPlate(c, t);
  tag(c, t, K.tagRigging, pW([-8.5, 36.0, 0]), { dx: -85, dy: -20, name: 'RIGGING & FURLED SAILS', align: 'left' });

  // Beat 3: Crowbar Torque Lever-Arm + Mast Lift Cross-Section + Spreaders Rotating Vertical
  drawCrowbarDiagram(c, t);
  drawLiftMagnifier(c, t);
  tag(c, t, K.tagSpreaders, pH(P.spreader2), { dx: -75, dy: -95, name: 'SPREADERS TURN VERTICAL', spec: 'past 50° heel', accent: true, align: 'left' });

  // Beat 4: Underwater Cutaway (Raised Centreboard) + Ghost Lowered Outline + 73° Telemetry + Bottom-Center CTA
  if (t >= 29.0) {
    drawGhostCentreboard(c, t);
    tag(c, t, K.tagRaisedCB, pH(P.cbMid), { dx: 120, dy: -90, name: 'CENTREBOARD RAISED', spec: 'locked in trunk · 4.05 m draft', accent: true });
    tag(c, t, K.tagGhostCB, pH([MAST_X - 0.8, -7.8, 0]), { dx: -95, dy: 42, name: 'LOWERED POSITION (9.8 m)', spec: 'not deployed at anchor' });
    drawKnockdownTelemetry(c, t);
    drawBottomCTA(c, t);
  }

  if (!CAPTURE) subtitles(c, t);
}

// ---------- Frame Render Entry ----------
function frameAt(T) {
  setScene(T);
  camAt(T);
  drawPaper(T);
  if (renderer) {
    renderer.setRenderTarget(null);
    renderer.setClearColor(0xffffff, 0);
    renderer.clear();
  }
  ov.clearRect(0, 0, PX, PY);
  renderView('main', { x: 0, y: 0, w: PX, h: PY }, (dt, j) => {
    const tt = clamp(T + dt, 0, FILM);
    setScene(tt);
    const clip = tt < K.sweep[1] + 0.05 ? (sweepClip(tt), [sweepPlane]) : [];
    return { cam: camAt(tt, j), clip };
  });
  setScene(T);
  camAt(T);
  overlay(T, ov);
}

// ---------- Sound & Foley Cue Export (events.json) ----------
function buildEV() {
  const ev = [
    { t: K.sweep[0], type: 'sweep', d: K.sweep[1] - K.sweep[0], pan: -0.2, pan1: 0.25 },
    { t: 0.08, type: 'type', d: 0.45, pan: 0 },
    { t: K.dimHull[0], type: 'ruler', d: 0.65, pan: 0 },
    { t: K.dimMast1[0], type: 'ruler', d: 0.75, pan: -0.2 },
    { t: K.mastFlood1[0], type: 'flood', d: K.mastFlood1[1] - K.mastFlood1[0], pan: 0 },
    { t: K.tagHalfTip[0], type: 'tick', pan: 0.2, accent: true },
    { t: K.tagBareRig[0], type: 'tick', pan: -0.1 },
    { t: K.dimMast2[0], type: 'ruler', d: 0.85, pan: -0.25 },
    { t: K.bldgSweep[0], type: 'sweep', d: K.bldgSweep[1] - K.bldgSweep[0], pan: 0.25, pan1: 0.35 },
    { t: K.dataPlate[0], type: 'ruler', d: 0.50, pan: 0 },
    { t: K.pie50[0], type: 'flood', d: 0.85, pan: -0.15 },
    { t: K.pie50[0] + 0.05, type: 'ping', pan: 0.1 },
    { t: K.pieRest[0], type: 'tick', pan: 0.15 },
    { t: K.pieRest[0] + 0.22, type: 'type', d: 0.45, pan: 0.2 },
    { t: K.crowbarIn[0], type: 'wind', d: 3.1, pan: -0.35, pan1: 0.25 },
    { t: K.crowbarIn[0] + 0.45, type: 'ruler', d: 0.65, pan: 0.1 },
    { t: K.magIn[0], type: 'glass', pan: -0.3 },
    { t: K.magIn[0] + 0.25, type: 'lift', d: 1.6, pan: -0.2 },
    { t: K.tagSpreaders[0], type: 'tick', pan: 0.2, accent: true },
    { t: K.keelCutIn[0], type: 'sweep', d: K.keelCutIn[1] - K.keelCutIn[0], pan: 0.2, pan1: -0.2 },
    { t: K.cbFlood[0], type: 'seat', pan: 0, v: 0.9 },
    { t: K.cbFlood[0] + 0.12, type: 'flood', d: 0.95, pan: 0 },
    { t: K.rollStart, type: 'creak', d: 3.8, pan: 0 },
    { t: K.roll73, type: 'ping', pan: 0 },
    { t: K.roll73 + 0.04, type: 'seat', pan: 0, v: 1.0 },
    { t: K.ctaIn[0], type: 'ruler', d: 0.45, pan: 0 },
    { t: K.ctaIn[0] + 0.15, type: 'tick', pan: 0, accent: true },
  ];
  return ev.filter(e => e.t >= FROM && e.t < TO).sort((a, b) => a.t - b.t).map(e => ({ ...e, t: +(e.t - FROM).toFixed(4) }));
}

window.DUR = +(TO - FROM).toFixed(4);
window.TEXTS = (t) => { const T = FROM + t; CAPTURE = []; setScene(T); camAt(T); ov.clearRect(0, 0, PX, PY); overlay(T, ov); const r = CAPTURE; CAPTURE = null; return r; };
window.render = (t) => frameAt(FROM + t);

const fontsToLoad = ['600 24px "Plex Sans"', '400 24px "Plex Sans"', '400 18px "Plex Mono"', '500 18px "Plex Mono"', '600 22px "Plex Mono"'];
await Promise.all(fontsToLoad.map(f => document.fonts.load(f, 'AB0123456789')));
await document.fonts.ready;
window.EV = buildEV();
window.render(0);
window.READY = true;
