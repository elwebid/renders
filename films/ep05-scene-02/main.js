// Line-Art Cutaway · ep05-scene-02: Flaw 1 — Paper Model vs. Real World (90.0 s, 1920x1080, 24 fps).
// Zero overview slide: dives straight into Flaw 01 at t = 0.0 s.
// Cycles PAPER MODEL (4th-tier diagrammatic assumptions, zero accent) vs. REAL WORLD (3-tier ink + #FF4D1A failure path)
// every 5–8 seconds across S/Y Bayesian (MAIB 22/2026), Titan (NTSB MIR-25-36), Key Bridge & 68 US Bridges (NTSB MIR-25-40),
// holds an exact 0.600 s dead-silence pause at "...", then reveals conceptual Flaw 02 hardware cutaway.
import * as THREE from 'three';
import { clamp, lerp, seg, eio, eo, ei, ss, back, track } from '/core/lib.js';
import { createBaseMats, V3 } from './models/common.js';
import { buildBayesian, MAST_H, MAST_X } from './models/bayesian.js';
import { buildTitan, R_IN, R_OUT, WALL, THETA_TOP, HALF_L as T_HALF_L } from './models/titan.js';
import { buildBridgeScene, PIER17_X, CH_HALF, DALI_L } from './models/bridge.js';
import { buildHardware } from './models/hardware.js';

THREE.ColorManagement.enabled = false;
const Q = new URLSearchParams(location.search);
const TLJ = await (await fetch('timeline.json')).json();
const FILM = TLJ.end; // 90.0 s
const FROM = +(Q.get('from') ?? 0), TO = +(Q.get('to') ?? FILM);
const SUBS = Q.get('subs') !== '0';
const NOGL = Q.get('nogl') === '1';
const PX = 1920, PY = 1080;
const SS = +(Q.get('ss') || 1);
const JIT = +(Q.get('jit') || 3);

const PAPER = '#f6f5f0', INK = '#141414', GRAPH = '#5a5955', FAINT = '#8a8984', ACC = '#ff4d1a';
const SANS = '"Plex Sans", sans-serif', MONO = '"Plex Mono", monospace';

// Exact beat boundaries pulled directly from timeline.json (single source of truth!)
const B = TLJ.beats;
const V09A = TLJ.vo.find(v => v.id === 'v09a');
const V09B = TLJ.vo.find(v => v.id === 'v09b');
const PAUSE0 = V09A.t1;   // "..." start (exact 0.600 s silence)
const PAUSE1 = V09B.t0;   // v09b start

// ---------- WebGL Renderer ----------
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

const U = { uMode: { value: 0 }, uTrace: { value: -1 } };
const M = createBaseMats(U);
const scene = new THREE.Scene();

const bay = buildBayesian(U, M);
const tit = buildTitan(U, M);
const brg = buildBridgeScene(U, M);
const hdw = buildHardware(U, M);
scene.add(bay.root, tit.root, brg.root, hdw.root);

// Reference waterline dashed guides (in layer GUIDE=2, not edge-traced)
const GUIDE = 2;
const guides = new THREE.Group();
const gMat = new THREE.LineDashedMaterial({ color: 0x8f8e8a, dashSize: 2.2, gapSize: 1.6 });
const gMatA = new THREE.LineDashedMaterial({ color: 0xff4d1a, dashSize: 1.6, gapSize: 1.2 });
scene.add(guides);

function clearGuides() {
  for (const c of guides.children) c.geometry.dispose();
  guides.clear();
}
function addGuideLine(a, b, mat = gMat) {
  const geo = new THREE.BufferGeometry().setFromPoints([V3(...a), V3(...b)]);
  const l = new THREE.Line(geo, mat);
  l.computeLineDistances();
  l.layers.set(GUIDE);
  guides.add(l);
}

// ---------- Edge-Tracing Shaders (3 ink tiers + 4th diagrammatic tier, 8-probe early-out) ----------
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
    if(hf > .5){ wO *= .72; wC *= .65; inkS = vec3(.42); inkO = vec3(.48); inkC = vec3(.60); }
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

// ---------- Cameras ----------
const mainCam = new THREE.PerspectiveCamera(22, PX / PY, 0.5, 4000);
const subCam = new THREE.PerspectiveCamera(24, 1, 0.5, 2500);
const L_ = Math.log;
const sweepPlane = new THREE.Plane();

// [az°, el°, ln(dist), tx, ty, tz, ox, oy]
const CAM_BAY = track([
  [0.0,  [24, 11, L_(136),  0, 3.0, 0, -240,  20]],  // B1 cutaway sweep
  [6.0,  [34,  9, L_(130), -2, 3.0, 0, -250,  20]],  // B2 orbit gap teaser
  [12.0, [26,  6, L_(232),  0, 27.0, 0, -230, -20]], // B3 PAPER MODEL full sails + lowered keel cleanly visible!
  [18.8, [30,  7, L_(224),  0, 26.0, 0, -230, -20]],
  [19.6, [18, -2, L_(92),   2, -2.5, 0, -255, -20]], // B4 tight keel trunk / anchor (clear of left col)
  [23.5, [22, -1, L_(88),   2, -2.2, 0, -255, -20]],
  [25.2, [86,  6, L_(272),  4, 24.0, -18, -110, -25]], // B5 bow-on view -> entire 73°-heeled mast framed right!
  [32.2, [82,  7, L_(262),  8, 22.0, -18, -110, -25]],
]);

const CAM_TIT = track([
  [32.2, [34, 14, L_(850), 40, 14, 0, -150, 20]],    // B6 sealed + 1/3-scale ghost
  [38.8, [26, 15, L_(820), 36, 14, 0, -150, 20]],
  [39.8, [28, 18, L_(950),  0,  6, 0, -220, 15]],    // B7 5 autoclave plies lift (left col clear!)
  [45.3, [20, 16, L_(920),  0,  6, 0, -220, 15]],
  [46.5, [12, 22, L_(590), 10, 46, 38, -255,  0]],   // B8 push into upper cure seam (left col clear!)
  [52.5, [ 8, 24, L_(540), 12, 50, 42, -255,  0]],
]);

const CAM_BRG = track([
  [52.5, [24, 19, L_(490), -10, 12,   0, -100,  20]], // B9 Key Bridge 1970s paper
  [59.3, [18, 21, L_(460), -14, 12,   0, -100,  20]],
  [60.2, [10, 56, L_(400), -18,  0, -34,  -60,   0]], // B10 Dali 984 ft vs 200 ft high oblique
  [64.8, [ 6, 58, L_(380), -20,  0, -36,  -60,   0]],
  [65.5, [ 0, 50, L_(425),   0,  0,  10,    0,  15]], // B11 68 bridges matrix (17 × 4)
  [73.5, [ 2, 52, L_(410),   0,  0,  12,    0,  15]],
]);

const CAM_HDW = track([
  [78.0, [38, 24, L_(295), 0, 0, 0, -295, 20]],       // B13 Flaw 2 cutaway hardware core (clear of left col!)
  [84.0, [44, 22, L_(320), 0, 0, 0, -370, 18]],
  [90.0, [56, 20, L_(345), 0, 0, 0, -405, 18]],       // B14 slow pull-back orbit (clear of title block!)
]);

function applyCamTrack(cam, fn, t, jit = [0, 0]) {
  const [az, el, ld, tx, ty, tz, ox, oy] = fn(t);
  const d = Math.exp(ld);
  const a = az * Math.PI / 180, e = el * Math.PI / 180;
  cam.position.set(tx + Math.sin(a) * Math.cos(e) * d, ty + Math.sin(e) * d, tz + Math.cos(a) * Math.cos(e) * d);
  cam.up.set(0, 1, 0);
  cam.lookAt(tx, ty, tz);
  cam.near = clamp(d * 0.02, 0.5, 20);
  cam.far = 4000;
  cam.updateMatrixWorld();
  cam.setViewOffset(PX, PY, ox + jit[0], oy + jit[1], PX, PY);
  cam.updateProjectionMatrix();
  return cam;
}

function activeSceneName(t) {
  if (t < B.b6[0]) return 'bay';
  if (t < B.b9[0]) return 'tit';
  if (t < B.b12[0]) return 'brg';
  if (t < B.b13[0]) return 'triad';
  return 'hdw';
}

function setOnlyVisible(name) {
  bay.root.visible = name === 'bay';
  tit.root.visible = name === 'tit';
  brg.root.visible = name === 'brg';
  hdw.root.visible = name === 'hdw';
}

function poseScene(t) {
  clearGuides();
  const s = activeSceneName(t);
  setOnlyVisible(s);

  if (s === 'bay') {
    const isPaper = t >= B.b3[0] && t < B.b4[0];
    const isB12 = t < B.b3[0];
    const isB4 = t >= B.b4[0] && t < B.b5[0];
    const isB5 = t >= B.b5[0];
    const heelPaper = isPaper ? 14 * eio(seg(t, B.b3[0] + 0.5, B.b3[0] + 2.2)) : 0;
    const heelReal = isB5 ? -73 * eio(seg(t, 25.4, 28.4)) : 0;
    const cbDown = isB12 ? 1 : (isPaper ? 1 : (isB4 ? 1 - eio(seg(t, B.b4[0] + 0.6, B.b4[0] + 2.8)) : 0));
    const sails = (isB12 || isPaper) ? 1 : 0;
    const anchor = (isB4 || isB5) ? eo(seg(t, B.b4[0] + 0.2, B.b4[0] + 1.4)) : 0;
    const mastAcc = isB5 ? eo(seg(t, B.b5[0] + 0.3, B.b5[0] + 1.9)) : 0;
    const cbAcc = isB4 ? eo(seg(t, B.b4[0] + 1.5, B.b4[0] + 2.5)) : 0;
    bay.setState({ heelDeg: heelPaper + heelReal, cbLowered: cbDown, sailsVis: sails, anchorDrop: anchor, mastAcc, cbAcc });
    // Waterline drafting ticks
    addGuideLine([-44, 0, -24], [44, 0, -24], gMat);
    addGuideLine([-44, 0, 24], [44, 0, 24], gMat);
    addGuideLine([-34, 0, -32], [-34, 0, 32], gMat);
    addGuideLine([34, 0, -32], [34, 0, 32], gMat);
  } else if (s === 'tit') {
    const isPaper = t < B.b7[0];
    const isB7 = t >= B.b7[0] && t < B.b8[0];
    const isB8 = t >= B.b8[0];
    const capOpen = isPaper ? 0 : eio(seg(t, B.b7[0] + 0.1, B.b7[0] + 1.4));
    const plugOpen = isPaper ? 0 : eo(seg(t, B.b7[0] + 0.0, B.b7[0] + 1.0));
    const plySep = isB7 ? eio(seg(t, B.b7[0] + 1.1, B.b7[0] + 4.2)) : (isB8 ? 1 - 0.65 * eio(seg(t, B.b8[0], B.b8[0] + 1.2)) : 0);
    const seamAcc = isB7 ? eo(seg(t, B.b7[0] + 1.6, B.b7[0] + 4.0)) : (isB8 ? 1 : 0);
    const crack = isB8 ? eo(seg(t, B.b8[0] + 0.8, B.b8[0] + 4.2)) : (isB7 ? 0.25 * seg(t, B.b7[0] + 3.0, B.b7[1]) : 0);
    const ghostVis = isPaper ? eo(seg(t, B.b6[0] + 0.9, B.b6[0] + 1.7)) : 0;
    tit.setState({ capOpen, plySep, plugOpen, crack, seamAcc, ghostVis });
    if (!isPaper) {
      addGuideLine([-240, 0, 0], [240, 0, 0], gMat);
    }
  } else if (s === 'brg') {
    const isB9 = t < B.b10[0];
    const isB10 = t >= B.b10[0] && t < B.b11[0];
    const isB11 = t >= B.b11[0];
    const refZ = lerp(-75, 55, seg(t, B.b9[0], B.b9[1]));
    const daliDrift = isB10 ? eio(seg(t, B.b10[0] + 0.5, 62.65)) : 0;
    const driftAcc = isB10 ? eo(seg(t, B.b10[0] + 0.8, 62.75)) : 0;
    const pier17Acc = isB10 ? eo(seg(t, 62.50, 63.30)) : 0;
    const gridVis = isB11 ? eo(seg(t, B.b11[0], B.b11[0] + 0.85)) : 0;
    const gridFlag = isB11 ? seg(t, B.b11[0] + 0.6, 70.6) : 0;
    brg.setState({
      refVis: isB9 ? 1 : (isB10 ? 0.4 : 0),
      refZ,
      daliVis: isB10 ? 1 : 0,
      daliDrift,
      pier17Acc,
      driftAcc,
      gridVis,
      gridFlag,
    });
  } else if (s === 'hdw') {
    const flaw = eo(seg(t, B.b13[0] + 0.8, B.b13[0] + 3.8));
    hdw.setState({ flaw });
    U.uTrace.value = -1;
  }
  scene.updateMatrixWorld(true);
}

function mainClipFor(t) {
  if (t < 2.2) {
    const c = lerp(-32, 34, eio(seg(t, 0.0, 2.2)));
    sweepPlane.set(V3(-1, 0, 0), c);
    return [sweepPlane];
  }
  if (t >= B.b6[0] && t < B.b6[0] + 1.5) {
    const c = lerp(-240, 280, eio(seg(t, B.b6[0], B.b6[0] + 1.5)));
    sweepPlane.set(V3(-1, 0, 0), c);
    return [sweepPlane];
  }
  if (t >= B.b13[0] && t < B.b13[0] + 1.3) {
    const c = lerp(-62, 62, eio(seg(t, B.b13[0], B.b13[0] + 1.3)));
    sweepPlane.set(V3(-1, 0, 0), c);
    return [sweepPlane];
  }
  return [];
}

function camFnFor(t) {
  if (t < B.b6[0]) return CAM_BAY;
  if (t < B.b9[0]) return CAM_TIT;
  if (t < B.b12[0]) return CAM_BRG;
  return CAM_HDW;
}

// ---------- 2D Paper, Typography & Drafting Helpers ----------
const bg = document.getElementById('bg').getContext('2d');
const ov = document.getElementById('ov').getContext('2d');
const proj = (v, cam = mainCam) => {
  const p = V3(...(Array.isArray(v) ? v : [v.x, v.y, v.z])).project(cam);
  return [(p.x + 1) / 2 * PX, (1 - p.y) / 2 * PY, p.z];
};

function drawPaper() {
  bg.fillStyle = PAPER;
  bg.fillRect(0, 0, PX, PY);
  bg.strokeStyle = 'rgba(20,20,20,0.04)';
  bg.lineWidth = 1;
  for (let x = 0; x <= PX; x += 40) { bg.beginPath(); bg.moveTo(x + 0.5, 0); bg.lineTo(x + 0.5, PY); bg.stroke(); }
  for (let y = 0; y <= PY; y += 40) { bg.beginPath(); bg.moveTo(0, y + 0.5); bg.lineTo(PX, y + 0.5); bg.stroke(); }
  bg.strokeStyle = 'rgba(20,20,20,0.15)';
  for (let x = 40; x < PX; x += 200) {
    for (let y = 40; y < PY; y += 200) {
      bg.beginPath();
      bg.moveTo(x - 5, y + 0.5); bg.lineTo(x + 6, y + 0.5);
      bg.moveTo(x + 0.5, y - 5); bg.lineTo(x + 0.5, y + 6);
      bg.stroke();
    }
  }
}

let CAPTURE = null;
function textW(text, font, spacing = 0) {
  ov.save();
  ov.font = font;
  if (spacing) ov.letterSpacing = spacing + 'px';
  const w = ov.measureText(text).width;
  ov.restore();
  return w;
}

function wipeText(c, text, x, y, p, font, color, spacing = 0, out = 0, passFlag = false) {
  if (p <= 0 || out >= 1) return 0;
  const w = textW(text, font, spacing);
  if (CAPTURE && out <= 0) {
    const px = +(/(\d+(?:\.\d+)?)px/.exec(font) || [0, 20])[1];
    CAPTURE.push({ id: text, text, x0: Math.round(x), y0: Math.round(y - px), x1: Math.round(x + w), y1: Math.round(y + px * 0.3), pass: passFlag || undefined });
  }
  c.save();
  c.font = font;
  c.fillStyle = color;
  c.textBaseline = 'alphabetic';
  if (spacing) c.letterSpacing = spacing + 'px';
  const x0 = x - 4 + (w + 10) * eio(out);
  const x1 = x - 4 + (w + 10) * eo(p);
  c.beginPath();
  c.rect(x0, y - 200, Math.max(0, x1 - x0), 260);
  c.clip();
  c.fillText(text, x, y);
  c.restore();
  return w;
}

function dot(c, x, y, col = INK, r = 3.4) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = col; c.fill();
}

function polyGrow(c, pts, p) {
  if (p <= 0) return;
  const L = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(l); tot += l; }
  let rem = tot * clamp(p);
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length && rem > 0; i++) {
    const u = Math.min(1, rem / Math.max(L[i - 1], 1e-4));
    c.lineTo(lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u));
    rem -= L[i - 1];
  }
  c.stroke();
}

function tag(c, t, [t0, t1], anchor, { dx, dy, name, spec = '', accent = false }) {
  const u = t - t0;
  if (u <= 0 || t >= t1 + 0.42) return;
  const out = seg(t, t1, t1 + 0.38);
  const col = accent ? ACC : INK;
  const nf = `600 21px ${SANS}`;
  const nw = textW(name, nf, 1.4);
  const sw = spec ? textW(spec, `400 15px ${MONO}`, 0) : 0;
  const maxW = Math.max(nw, sw);
  const left = dx < 0;
  const lx = anchor[0] + dx;
  const ly = clamp(anchor[1] + dy, 120, spec ? 842 : 870);
  const tx = clamp(left ? lx - nw : lx + 12, 60, PX - maxW - 60);
  c.save();
  // Crisp warm-paper plate under tag text so labels stay razor-sharp over complex trusses/plies
  const plateP = eo(seg(u, 0.12, 0.35)) * (1 - out);
  if (plateP > 0.05) {
    c.globalAlpha = 0.90 * plateP;
    c.fillStyle = PAPER;
    c.fillRect(tx - 6, ly - 22, maxW + 12, spec ? 54 : 30);
    c.globalAlpha = 1;
  }
  c.strokeStyle = col; c.lineWidth = 1.3;
  const knee = [left ? lx + 8 : lx, ly - 7];
  polyGrow(c, [anchor, knee], seg(u, 0, 0.32) * (1 - out));
  if (seg(u, 0.04, 0.18) > 0 && out < 1) dot(c, anchor[0], anchor[1], col, 3.4 * back(seg(u, 0.02, 0.18), 2));
  wipeText(c, name, tx, ly, seg(u, 0.15, 0.48), nf, col, 1.4, out);
  if (spec) wipeText(c, spec, tx, ly + 24, seg(u, 0.25, 0.62), `400 15px ${MONO}`, GRAPH, 0, out);
  c.restore();
}

function dimLine(c, a, b, off, text, p = 1, al = 1, ticks = 0) {
  if (p <= 0 || al <= 0) return;
  c.save();
  c.globalAlpha = al;
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.max(1e-3, Math.hypot(dx, dy));
  const nx = -dy / L * off, ny = dx / L * off;
  const A = [a[0] + nx, a[1] + ny], Bp = [b[0] + nx, b[1] + ny];
  const q1 = seg(p, 0, 0.28), q2 = seg(p, 0.14, 0.80), q3 = seg(p, 0.55, 1.0);
  c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = 1.0;
  if (off) {
    c.beginPath();
    c.moveTo(a[0] + nx * 0.12, a[1] + ny * 0.12); c.lineTo(lerp(a[0] + nx * 0.12, A[0] + nx * 0.12, q1), lerp(a[1] + ny * 0.12, A[1] + ny * 0.12, q1));
    c.moveTo(b[0] + nx * 0.12, b[1] + ny * 0.12); c.lineTo(lerp(b[0] + nx * 0.12, Bp[0] + nx * 0.12, q1), lerp(b[1] + ny * 0.12, Bp[1] + ny * 0.12, q1));
    c.stroke();
  }
  const M0 = [(A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2];
  c.lineWidth = 1.25;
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
  if (q2 >= 0.99) {
    for (const [P0, s] of [[A, 1], [Bp, -1]]) {
      c.beginPath();
      c.moveTo(P0[0], P0[1]);
      c.lineTo(P0[0] + s * ux * 10 + uy * 3.5, P0[1] + s * uy * 10 - ux * 3.5);
      c.lineTo(P0[0] + s * ux * 10 - uy * 3.5, P0[1] + s * uy * 10 + ux * 3.5);
      c.closePath(); c.fill();
    }
  }
  if (q3 > 0 && text) {
    let ang = Math.atan2(dy, dx);
    if (ang > Math.PI / 2) ang -= Math.PI;
    if (ang < -Math.PI / 2) ang += Math.PI;
    c.save();
    c.translate(M0[0], M0[1]); c.rotate(ang);
    c.font = `500 17px ${MONO}`;
    const tw = c.measureText(text).width;
    c.fillStyle = PAPER; c.fillRect(-tw / 2 - 8, -12, tw + 16, 24);
    c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, 0, 1);
    c.restore();
    if (CAPTURE) {
      CAPTURE.push({ id: `dim:${text}`, text, x0: Math.round(M0[0] - tw / 2), y0: Math.round(M0[1] - 12), x1: Math.round(M0[0] + tw / 2), y1: Math.round(M0[1] + 12) });
    }
  }
  c.restore();
}

function hatchFill(c, clipFn) {
  c.save(); c.beginPath(); clipFn(c); c.clip('evenodd');
  c.fillStyle = '#e4e4df'; c.fillRect(0, 0, PX, PY);
  c.strokeStyle = '#92928d'; c.lineWidth = 1.1;
  c.beginPath(); for (let k = -PY; k < PX + PY; k += 6) { c.moveTo(k, 0); c.lineTo(k - PY, PY); } c.stroke();
  c.restore();
}

// Top-left technical mode stamp (NO accent background, only small 8×8 #FF4D1A square when REAL WORLD / FLAW 02!)
function modeStamp(c, t) {
  let label = 'PAPER MODEL', isReal = false;
  if (t < B.b2[0]) { label = 'PAPER MODEL'; isReal = false; }
  else if (t < B.b3[0]) { label = 'PAPER vs. REAL'; isReal = true; }
  else if (t < B.b4[0]) { label = 'PAPER MODEL'; isReal = false; }
  else if (t < B.b6[0]) { label = 'REAL WORLD'; isReal = true; }
  else if (t < B.b7[0]) { label = 'PAPER MODEL'; isReal = false; }
  else if (t < B.b9[0]) { label = 'REAL WORLD'; isReal = true; }
  else if (t < B.b10[0]) { label = 'PAPER MODEL'; isReal = false; }
  else if (t < B.b12[0]) { label = 'REAL WORLD'; isReal = true; }
  else if (t < B.b13[0]) { label = 'PAPER vs. REAL'; isReal = true; }
  else { label = 'FLAW 02'; isReal = true; }

  const f = `600 14px ${MONO}`;
  const tw = textW(label, f, 2.0);
  const bx = 64, by = 40, bw = tw + (isReal ? 44 : 28), bh = 32;
  c.save();
  c.fillStyle = PAPER;
  c.fillRect(bx, by, bw, bh);
  c.strokeStyle = isReal ? INK : GRAPH;
  c.lineWidth = isReal ? 1.5 : 1.0;
  c.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
  if (isReal) {
    c.fillStyle = ACC;
    c.fillRect(bx + 12, by + 12, 8, 8);
  }
  c.font = f; c.letterSpacing = '2px';
  c.fillStyle = isReal ? INK : GRAPH;
  c.textBaseline = 'middle';
  c.fillText(label, bx + (isReal ? 30 : 14), by + bh / 2 + 1);
  c.restore();
}

function reportHeader(c, t) {
  let s = 'MAIB 22/2026  ·  S/Y BAYESIAN  ·  LOA 55.9 m  ·  MAST 72.25 m';
  if (t >= B.b6[0] && t < B.b9[0]) s = 'NTSB MIR-25-36  ·  TITAN  ·  WALL 127 mm (5.0 IN)  ·  5 CURES';
  else if (t >= B.b9[0] && t < B.b12[0]) s = 'NTSB MIR-25-40  ·  KEY BRIDGE (1977)  ·  68 PRE-1996 US BRIDGES';
  else if (t >= B.b12[0] && t < B.b13[0]) s = 'FLAW 01 SUMMARY  ·  MAIB 22/2026  ·  MIR-25-36  ·  MIR-25-40';
  else if (t >= B.b13[0]) s = 'SCHEMATIC HARDWARE CUTAWAY  ·  TRANSITION TO FLAW 02';
  const f = `400 12px ${MONO}`;
  const w = textW(s, f, 1.5);
  c.save();
  c.fillStyle = 'rgba(246,245,240,0.88)';
  c.fillRect(PX - 64 - w - 10, 44, w + 20, 24);
  c.font = f; c.letterSpacing = '1.5px'; c.fillStyle = FAINT;
  c.fillText(s, PX - 64 - w, 60); c.restore();
}

function subtitles(c, t) {
  if (!SUBS) return;
  const s = TLJ.subs.find(x => t >= x.t0 && t < x.t1);
  if (!s) return;
  const a = Math.min(1, (t - s.t0) / 0.10, (s.t1 - t) / 0.10);
  const f = `500 28px ${SANS}`;
  const w = textW(s.en, f, 0.25);
  c.save();
  c.globalAlpha = clamp(a);
  c.fillStyle = 'rgba(246,245,240,0.92)';
  c.fillRect(56, 954, w + 46, 70);
  c.fillStyle = INK;
  c.fillRect(56, 954, 3, 70);
  c.font = f; c.letterSpacing = '0.25px'; c.fillStyle = INK;
  c.textBaseline = 'middle';
  c.fillText(s.en, 80, 990);
  c.restore();
}

function titleBlock(c, u, x, y) {
  const rows = [
    ['SCENE',   'FLAW 01: PAPER MODEL vs. REAL WORLD'],
    ['CASES',   'BAYESIAN · TITAN · KEY BRIDGE (68 US BRIDGES)'],
    ['REPORTS', 'MAIB 22/2026 · NTSB MIR-25-36 · MIR-25-40'],
  ];
  const RH = 58, LW = 116, WD = 860, H_ = rows.length * RH;
  c.save();
  c.fillStyle = 'rgba(246,245,240,0.92)';
  c.fillRect(x, y, WD * eo(seg(u, 0, 0.45)), H_);
  c.strokeStyle = INK;
  const g = eo(seg(u, 0, 0.45));
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(x, y); c.lineTo(x + WD * g, y);
  c.moveTo(x, y + H_); c.lineTo(x + WD * g, y + H_);
  c.stroke();
  const gv = eo(seg(u, 0.18, 0.52));
  c.beginPath();
  c.moveTo(x, y); c.lineTo(x, y + H_ * gv);
  c.moveTo(x + WD, y); c.lineTo(x + WD, y + H_ * gv);
  c.stroke();
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(x + LW, y); c.lineTo(x + LW, y + H_ * gv);
  for (let i = 1; i < rows.length; i++) {
    c.moveTo(x, y + i * RH); c.lineTo(x + WD * eo(seg(u, 0.24 + i * 0.08, 0.58 + i * 0.08)), y + i * RH);
  }
  c.stroke();
  c.restore();

  rows.forEach(([lab, val], i) => {
    const by = y + i * RH + RH / 2, d = 0.30 + i * 0.18;
    wipeText(c, lab, x + 18, by + 5, seg(u, d, d + 0.28), `500 13px ${MONO}`, FAINT, 2.2);
    wipeText(c, val, x + LW + 22, by + 7, seg(u, d + 0.08, d + 0.48), `600 20px ${SANS}`, INK, 1.0);
  });
}

// ---------- Protractor Arc (Bayesian 84°–92° paper vs 73° real cliff) ----------
function drawProtractor(c, cx, cy, r, p, degPaper, degReal, isReal) {
  if (p <= 0) return;
  c.save();
  c.globalAlpha = eo(p);
  c.strokeStyle = GRAPH; c.lineWidth = 1.2;
  c.beginPath(); c.arc(cx, cy, r, -Math.PI / 2, Math.PI * 0.08); c.stroke();
  // Tick marks every 15°
  for (let d = 0; d <= 105; d += 15) {
    const a = -Math.PI / 2 + d * Math.PI / 180;
    const len = d % 30 === 0 ? 10 : 5;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * (r - len), cy + Math.sin(a) * (r - len));
    c.lineTo(cx + Math.cos(a) * (r + 3), cy + Math.sin(a) * (r + 3));
    c.stroke();
  }
  // 84°–92° PAPER MODEL stability arc
  const a0 = -Math.PI / 2 + 84 * Math.PI / 180, a1 = -Math.PI / 2 + 92 * Math.PI / 180;
  c.strokeStyle = INK; c.lineWidth = 5;
  c.beginPath(); c.arc(cx, cy, r - 2, a0, a1); c.stroke();
  if (isReal && degReal > 1) {
    const ar = -Math.PI / 2 + degReal * Math.PI / 180;
    c.strokeStyle = ACC; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(ar) * (r + 8), cy + Math.sin(ar) * (r + 8)); c.stroke();
    dot(c, cx + Math.cos(ar) * r, cy + Math.sin(ar) * r, ACC, 4.5);
  }
  c.restore();
}

// ---------- Circular Magnifiers ----------
const magCam = new THREE.PerspectiveCamera(26, 1, 0.5, 2000);
function drawKeelMagnifier(t, c) {
  const p = eo(seg(t, B.b4[0] + 0.5, B.b4[0] + 1.15)) * (1 - eio(seg(t, B.b4[1] - 0.55, B.b4[1])));
  if (p <= 0.02) return;
  const r = Math.max(10, Math.round(14 * p) * 10);
  const cx = 360, cy = 470;
  const anchor = proj([2.5, -2.5, 1.6]);
  if (!CAPTURE && !NOGL) {
    renderView('magK', { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r }, (dt, j) => {
      magCam.position.set(14, -4.0, 28);
      magCam.up.set(0, 1, 0);
      magCam.lookAt(2.5, -3.5, 0);
      magCam.updateMatrixWorld();
      magCam.setViewOffset(2 * r, 2 * r, j[0], j[1], 2 * r, 2 * r);
      magCam.updateProjectionMatrix();
      return { cam: magCam };
    }, { circle: true, jit: 2 });
  }
  c.save();
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 1.3; c.beginPath(); c.arc(anchor[0], anchor[1], 16, 0, Math.PI * 2); c.stroke();
  const ang = Math.atan2(cy - anchor[1], cx - anchor[0]);
  c.setLineDash([5, 4]);
  c.beginPath(); c.moveTo(anchor[0] + Math.cos(ang) * 16, anchor[1] + Math.sin(ang) * 16);
  c.lineTo(cx - Math.cos(ang) * r, cy - Math.sin(ang) * r); c.stroke();
  c.setLineDash([]);
  c.restore();
  if (p > 0.7) {
    const out = seg(t, B.b4[1] - 0.55, B.b4[1] - 0.1);
    wipeText(c, 'CENTERBOARD RAISED', cx - 140, cy + r + 34, 1, `600 19px ${SANS}`, ACC, 1.2, out);
    wipeText(c, 'draft 9.80 m → 4.05 m', cx - 140, cy + r + 58, 1, `400 14px ${MONO}`, GRAPH, 0, out);
  }
}

function drawTitanMagnifier(t, c) {
  const p = eo(seg(t, B.b8[0] + 0.3, B.b8[0] + 1.0)) * (1 - eio(seg(t, B.b8[1] - 0.4, B.b8[1])));
  if (p <= 0.02) return;
  const r = Math.max(10, Math.round(15 * p) * 10);
  const cx = 370, cy = 440;
  const anchor = proj(tit.P.plyEdge);
  if (!CAPTURE && !NOGL) {
    renderView('magT', { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r }, (dt, j) => {
      magCam.position.set(115, 118, 145);
      magCam.up.set(0, 1, 0);
      magCam.lookAt(18, 52, 54);
      magCam.updateMatrixWorld();
      magCam.setViewOffset(2 * r, 2 * r, j[0], j[1], 2 * r, 2 * r);
      magCam.updateProjectionMatrix();
      return { cam: magCam };
    }, { circle: true, jit: 2 });
  }
  c.save();
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 1.3; c.beginPath(); c.arc(anchor[0], anchor[1], 18, 0, Math.PI * 2); c.stroke();
  const ang = Math.atan2(cy - anchor[1], cx - anchor[0]);
  c.setLineDash([5, 4]);
  c.beginPath(); c.moveTo(anchor[0] + Math.cos(ang) * 18, anchor[1] + Math.sin(ang) * 18);
  c.lineTo(cx - Math.cos(ang) * r, cy - Math.sin(ang) * r); c.stroke();
  c.setLineDash([]);
  c.restore();
  if (p > 0.7) {
    const out = seg(t, B.b8[1] - 0.45, B.b8[1] - 0.05);
    wipeText(c, 'CURE-SEAM DELAMINATION', cx - 150, cy + r + 34, 1, `600 18px ${SANS}`, ACC, 1.2, out);
    wipeText(c, '5 plies · 0 full-scale cycles', cx - 150, cy + r + 58, 1, `400 14px ${MONO}`, GRAPH, 0, out);
  }
}

// ---------- B12 Triad: 3 side-by-side 3D technical panels ----------
function renderTriad(t, c) {
  const panels = [
    { name: 'bay', rect: { x: 600, y: 210, w: 390, h: 480 }, head: '01 · BAYESIAN', stat: '73° CLIFF', sub: 'MAIB 22/2026', cam: [86, 7, 365, 2, 12, -26] },
    { name: 'tit', rect: { x: 1020, y: 210, w: 390, h: 480 }, head: '02 · TITAN', stat: '5 CURES / 0 CYCLES', sub: 'NTSB MIR-25-36', cam: [28, 18, 980, 0, 4, 0] },
    { name: 'brg', rect: { x: 1440, y: 210, w: 390, h: 480 }, head: '03 · 68 BRIDGES', stat: '200 FT vs 984 FT', sub: 'NTSB MIR-25-40', cam: [10, 52, 410, -20, 0, -28] },
  ];
  panels.forEach((p, i) => {
    const u = eo(seg(t, B.b12[0] + i * 0.22, B.b12[0] + i * 0.22 + 0.55));
    if (u <= 0) return;
    if (!CAPTURE && !NOGL) {
      setOnlyVisible(p.name);
      if (p.name === 'bay') bay.setState({ heelDeg: -73, cbLowered: 0, sailsVis: 0, anchorDrop: 1, mastAcc: 1, cbAcc: 0 });
      if (p.name === 'tit') tit.setState({ capOpen: 0.9, plySep: 0.9, plugOpen: 1, crack: 0.9, seamAcc: 1, ghostVis: 0 });
      if (p.name === 'brg') brg.setState({ refVis: 0, daliVis: 1, daliDrift: 1, pier17Acc: 1, driftAcc: 1, gridVis: 0, gridFlag: 0 });
      scene.updateMatrixWorld(true);
      renderView(`tri_${p.name}`, p.rect, (dt, j) => {
        const [az, el, d, tx, ty, tz] = p.cam;
        const a = az * Math.PI / 180, e = el * Math.PI / 180;
        subCam.aspect = p.rect.w / p.rect.h;
        subCam.position.set(tx + Math.sin(a) * Math.cos(e) * d, ty + Math.sin(e) * d, tz + Math.cos(a) * Math.cos(e) * d);
        subCam.lookAt(tx, ty, tz);
        subCam.near = 1; subCam.far = 2500;
        subCam.updateMatrixWorld();
        subCam.setViewOffset(p.rect.w, p.rect.h, j[0], j[1], p.rect.w, p.rect.h);
        subCam.updateProjectionMatrix();
        return { cam: subCam };
      }, { jit: 2 });
    }
    const { x, y, w, h } = p.rect;
    c.save();
    c.strokeStyle = INK; c.lineWidth = 1.4;
    c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    c.fillStyle = PAPER;
    c.fillRect(x + 1, y + 1, w - 2, 42);
    c.beginPath(); c.moveTo(x, y + 43.5); c.lineTo(x + w, y + 43.5); c.stroke();
    c.restore();
    wipeText(c, p.head, x + 16, y + 27, seg(t, B.b12[0] + i * 0.2, B.b12[0] + i * 0.2 + 0.45), `600 15px ${MONO}`, INK, 1.4);
    wipeText(c, p.stat, x + 16, y + h + 32, seg(t, B.b12[0] + 0.35 + i * 0.2, B.b12[0] + 0.8 + i * 0.2), `600 22px ${SANS}`, ACC, 0.8);
    wipeText(c, p.sub, x + 16, y + h + 56, seg(t, B.b12[0] + 0.45 + i * 0.2, B.b12[0] + 0.9 + i * 0.2), `400 14px ${MONO}`, GRAPH, 0);
  });
}

// ---------- 2D Overlay (All Labels, Statements, Rulers, Vector Arrows) ----------
function drawOverlay(t, c) {
  modeStamp(c, t);
  reportHeader(c, t);

  // B1–B2: Immediate entry into FLAW 01 (ZERO overview slide!)
  if (t < B.b3[0] + 0.45) {
    const out = seg(t, B.b3[0] - 0.55, B.b3[0]);
    const f = `600 62px ${SANS}`;
    wipeText(c, 'FLAW 01:', 84, 300, seg(t, 0.15, 0.70), f, INK, 0.5, out);
    const wp = textW('PAPER vs. ', f, 0.5);
    wipeText(c, 'PAPER vs.', 84, 372, seg(t, 0.40, 0.95), f, INK, 0.5, out);
    wipeText(c, 'REALITY', 84, 444, seg(t, 0.75, 1.35), f, ACC, 0.5, out);
    wipeText(c, 'CERTIFIED MODEL  ≠  ACTUAL OPERATION', 88, 492, seg(t, 1.25, 1.85), `500 15px ${MONO}`, GRAPH, 1.4, out);
    // Section sweep marker line during t = 0..2.2 s
    if (t < 2.2) {
      const sw = seg(t, 0.0, 2.2);
      const sx = lerp(-32, 34, eio(sw));
      const pTop = proj([sx, 12, 6]), pBot = proj([sx, -5, 6]);
      c.save(); c.strokeStyle = FAINT; c.lineWidth = 1.2; c.setLineDash([5, 4]);
      c.beginPath(); c.moveTo(pTop[0], pTop[1]); c.lineTo(pBot[0], pBot[1]); c.stroke();
      c.setLineDash([]);
      wipeText(c, 'SECTION', pTop[0] + 10, pTop[1] + 6, 1, `500 12px ${MONO}`, FAINT, 2.0, 0, true);
      c.restore();
    }
    if (t >= B.b2[0]) {
      tag(c, t, [B.b2[0] + 0.3, B.b3[0] - 0.3], proj(bay.P.bow), { dx: -140, dy: -80, name: 'S/Y BAYESIAN', spec: 'CASE 01 · MAIB 22/2026' });
    }
  }

  // B3: Bayesian PAPER MODEL (under sail, 84°–92°, centerboard lowered)
  if (t >= B.b3[0] && t < B.b4[0] + 0.45) {
    const out = seg(t, B.b4[0] - 0.45, B.b4[0]);
    wipeText(c, 'STABILITY BOOKLET', 84, 240, seg(t, B.b3[0] + 0.2, B.b3[0] + 0.7), `600 40px ${SANS}`, INK, 0.6, out);
    wipeText(c, 'TESTED UNDER SAIL', 84, 286, seg(t, B.b3[0] + 0.45, B.b3[0] + 0.95), `500 18px ${MONO}`, GRAPH, 1.2, out);
    drawProtractor(c, 210, 440, 108, seg(t, B.b3[0] + 0.6, B.b3[0] + 1.2) * (1 - out), 92, 0, false);
    wipeText(c, '84°–92°', 132, 434, seg(t, B.b3[0] + 0.9, B.b3[0] + 1.4), `600 34px ${MONO}`, INK, 0, out);
    wipeText(c, 'AVS RANGE', 132, 462, seg(t, B.b3[0] + 1.0, B.b3[0] + 1.5), `400 13px ${MONO}`, FAINT, 1.6, out);
    tag(c, t, [B.b3[0] + 1.1, B.b4[0] - 0.4], proj(bay.P.cbTip), { dx: -175, dy: -55, name: 'CENTERBOARD DOWN', spec: 'draft 9.80 m' });
    tag(c, t, [B.b3[0] + 0.8, B.b4[0] - 0.4], proj([6.2, 46, 0]), { dx: 110, dy: -40, name: 'SAILS SET', spec: 'modeled condition' });
  }

  // B4: Bayesian REAL WORLD (anchored, sails furled, centerboard raised + circular magnifier)
  if (t >= B.b4[0] && t < B.b5[0] + 0.45) {
    const out = seg(t, B.b5[0] - 0.45, B.b5[0]);
    c.save(); c.fillStyle = 'rgba(246,245,240,0.90)'; c.fillRect(76, 168, 410, 96 * (1 - out)); c.restore();
    wipeText(c, 'AT ANCHOR', 84, 210, seg(t, B.b4[0] + 0.2, B.b4[0] + 0.65), `600 42px ${SANS}`, INK, 0.6, out);
    wipeText(c, 'SAILS FURLED · NEVER TESTED', 84, 250, seg(t, B.b4[0] + 0.4, B.b4[0] + 0.9), `500 16px ${MONO}`, ACC, 1.2, out);
    drawKeelMagnifier(t, c);
  }

  // B5: Bayesian REAL WORLD (237-ft bare mast lit #FF4D1A + 73° cliff + >63 kt beam gust)
  if (t >= B.b5[0] && t < B.b6[0] + 0.45) {
    const out = seg(t, B.b6[0] - 0.45, B.b6[0]);
    const heelNow = 73 * eio(seg(t, 25.4, 28.4));
    wipeText(c, '237 FT BARE MAST', 84, 220, seg(t, B.b5[0] + 0.25, B.b5[0] + 0.75), `600 38px ${SANS}`, ACC, 0.5, out);
    wipeText(c, '72.25 m ABOVE WATERLINE', 84, 256, seg(t, B.b5[0] + 0.45, B.b5[0] + 0.95), `400 15px ${MONO}`, GRAPH, 1.0, out);

    // Protractor contrasting 84-92° paper vs 73° real cliff (text cleanly below protractor — ZERO overlap!)
    drawProtractor(c, 220, 445, 114, seg(t, B.b5[0] + 0.5, B.b5[0] + 1.1) * (1 - out), 92, heelNow, true);
    wipeText(c, '73° CLIFF', 84, 520, seg(t, 26.8, 27.3), `600 36px ${MONO}`, ACC, 0, out);
    wipeText(c, 'vs 84°–92° paper', 86, 550, seg(t, 26.9, 27.4), `400 14px ${MONO}`, FAINT, 0.6, out);

    // Vertical ruler along mast while heel < 55° so readcheck clears >= 2.5 s easily!
    if (heelNow < 58) {
      dimLine(c, proj([MAST_X, 0, -14]), proj([MAST_X, MAST_H, -14]), -32, '237 FT (72.25 m)', seg(t, B.b5[0] + 0.3, B.b5[0] + 1.1), 1 - out, 10);
    }

    // Beam gust drafting vector arrows sweeping from left to right at >63 kt!
    const gp = seg(t, 27.6, 28.4) * (1 - out);
    if (gp > 0) {
      c.save(); c.strokeStyle = ACC; c.fillStyle = ACC; c.lineWidth = 2.0; c.globalAlpha = gp;
      [340, 420, 500].forEach((gy, i) => {
        const x0 = 640 + (i % 2) * 35, x1 = x0 + 180 * eo(gp);
        c.beginPath(); c.moveTo(x0, gy); c.lineTo(x1, gy); c.stroke();
        if (gp > 0.7) { c.beginPath(); c.moveTo(x1, gy); c.lineTo(x1 - 12, gy - 6); c.lineTo(x1 - 12, gy + 6); c.closePath(); c.fill(); }
      });
      c.restore();
      wipeText(c, '>63 KT BEAM GUST', 640, 316, seg(t, 27.8, 28.3), `600 17px ${MONO}`, ACC, 1.2, out);
    }
  }

  // B6: Titan PAPER MODEL (sealed cylinder + 1/3-scale ghost)
  if (t >= B.b6[0] && t < B.b7[0] + 0.45) {
    const out = seg(t, B.b7[0] - 0.45, B.b7[0]);
    wipeText(c, 'SUBSCALE MODEL', 84, 240, seg(t, B.b6[0] + 0.4, B.b6[0] + 0.9), `600 42px ${SANS}`, INK, 0.5, out);
    wipeText(c, 'ASSUMED SAFE ON PAPER', 84, 280, seg(t, B.b6[0] + 0.65, B.b6[0] + 1.15), `500 16px ${MONO}`, GRAPH, 1.2, out);
    tag(c, t, [B.b6[0] + 1.2, B.b7[0] - 0.4], proj(tit.P.ghost), { dx: -160, dy: -80, name: '1/3-SCALE GHOST', spec: 'not full-scale tested' });
    dimLine(c, proj([-T_HALF_L, -R_OUT - 12, 0]), proj([T_HALF_L, -R_OUT - 12, 0]), 28, '2.54 m CYLINDER · 127 mm WALL', seg(t, B.b6[0] + 1.4, B.b6[0] + 2.4), 1 - out, 10);
  }

  // B7: Titan REAL WORLD (5 autoclave cures lift sequentially, 0 full-scale cycles)
  if (t >= B.b7[0] && t < B.b8[0] + 0.45) {
    const out = seg(t, B.b8[0] - 0.45, B.b8[0]);
    wipeText(c, '5 AUTOCLAVE CURES', 84, 240, seg(t, B.b7[0] + 0.25, B.b7[0] + 0.75), `600 40px ${SANS}`, ACC, 0.5, out);
    wipeText(c, '0 FULL-SCALE CYCLE TESTS', 84, 280, seg(t, B.b7[0] + 0.55, B.b7[0] + 1.05), `500 17px ${MONO}`, INK, 1.2, out);
    tag(c, t, [B.b7[0] + 1.8, B.b8[0] - 0.4], proj([45, 58, 42]), { dx: 120, dy: -115, name: '5 COMPOSITE PLIES', spec: 'separate cure stages', accent: true });
    tag(c, t, [B.b7[0] + 1.0, B.b8[0] - 0.4], proj([T_HALF_L + 95, 25, 0]), { dx: -175, dy: -135, name: 'TITANIUM END-CAP', spec: 'unseated cutaway' });
  }

  // B8: Titan REAL WORLD (magnifier + winter storage + rough towing)
  if (t >= B.b8[0] && t < B.b9[0] + 0.45) {
    const out = seg(t, B.b9[0] - 0.45, B.b9[0]);
    c.save(); c.fillStyle = 'rgba(246,245,240,0.92)'; c.fillRect(74, 166, 460, 96 * (1 - out)); c.restore();
    wipeText(c, 'UNMODELED LOADS', 84, 210, seg(t, B.b8[0] + 0.2, B.b8[0] + 0.7), `600 38px ${SANS}`, INK, 0.5, out);
    wipeText(c, 'WINTER STORAGE · ROUGH TOWING', 84, 248, seg(t, B.b8[0] + 0.45, B.b8[0] + 0.95), `500 15px ${MONO}`, ACC, 1.1, out);
    drawTitanMagnifier(t, c);
  }

  // B9: Key Bridge PAPER MODEL (1970s assumptions, 200 ft setback)
  if (t >= B.b9[0] && t < B.b10[0] + 0.45) {
    const out = seg(t, B.b10[0] - 0.45, B.b10[0]);
    wipeText(c, '1970s ASSUMPTIONS', 84, 220, seg(t, B.b9[0] + 0.55, B.b9[0] + 1.1), `600 40px ${SANS}`, INK, 0.5, out);
    wipeText(c, 'KEY BRIDGE (1977) · BALTIMORE', 84, 260, seg(t, B.b9[0] + 0.85, B.b9[0] + 1.35), `500 16px ${MONO}`, GRAPH, 1.1, out);
    dimLine(c, proj(brg.P.pier17Face), proj(brg.P.chEdgeW), 44, '200 FT SETBACK', seg(t, B.b9[0] + 1.4, B.b9[0] + 2.4), 1 - out, 4);
    tag(c, t, [B.b9[0] + 1.2, B.b10[0] - 0.4], proj([0, 2, -10]), { dx: 150, dy: 155, name: '1970s DESIGN VESSEL', spec: 'inside 700 ft channel' });
  }

  // B10: Key Bridge REAL WORLD (984 ft MV Dali vs 200 ft setback)
  if (t >= B.b10[0] && t < B.b11[0] + 0.45) {
    const out = seg(t, B.b11[0] - 0.45, B.b11[0]);
    wipeText(c, '984 FT MEGA-SHIP', 84, 220, seg(t, B.b10[0] + 0.2, B.b10[0] + 0.65), `600 42px ${SANS}`, ACC, 0.5, out);
    wipeText(c, '200 FT MARGIN = 20.3% OF HULL', 84, 260, seg(t, B.b10[0] + 0.45, B.b10[0] + 0.9), `500 16px ${MONO}`, INK, 1.1, out);
    dimLine(c, proj(brg.P.pier17Face), proj(brg.P.chEdgeW), 38, '200 FT SETBACK', seg(t, B.b10[0] + 0.3, B.b10[0] + 1.0), 1 - out, 4);
    dimLine(c, proj([-49.5, 4, -52 - DALI_L / 2]), proj([-49.5, 4, -52 + DALI_L / 2]), -62, '984 FT (MV DALI)', seg(t, B.b10[0] + 0.8, B.b10[0] + 1.6), 1 - out, 10);
    if (t >= 62.0) {
      tag(c, t, [62.0, B.b11[0] + 0.05], proj(brg.P.pier17), { dx: -175, dy: 125, name: 'PIER 17 STRIKE', spec: 'off-channel drift', accent: true });
    }
  }

  // B11: 68 pre-1996 US bridges matrix (01 -> 68 sequential flag!)
  if (t >= B.b11[0] && t < B.b12[0] + 0.45) {
    const out = seg(t, B.b12[0] - 0.45, B.b12[0]);
    const prog = seg(t, B.b11[0] + 0.6, 70.6);
    const n = Math.max(1, Math.min(68, Math.round(1 + prog * 67)));
    const strN = String(n).padStart(2, '0');
    wipeText(c, strN, 84, 240, 1, `600 96px ${MONO}`, ACC, -2, out, n < 68);
    wipeText(c, 'PRE-1996 US BRIDGES FLAGGED', 238, 198, seg(t, B.b11[0] + 0.3, B.b11[0] + 0.8), `600 32px ${SANS}`, INK, 0.8, out);
    wipeText(c, 'NTSB MIR-25-40  ·  UNPROTECTED LEGACY PIERS', 240, 232, seg(t, B.b11[0] + 0.55, B.b11[0] + 1.05), `400 15px ${MONO}`, GRAPH, 1.0, out);
  }

  // B12: Triad summary + exact 0.600 s dead silence on "..."
  if (t >= B.b12[0] && t < B.b13[0]) {
    const f = `600 50px ${SANS}`;
    wipeText(c, 'WRONG', 84, 340, seg(t, B.b12[0] + 0.2, B.b12[0] + 0.6), f, INK, 0.5);
    wipeText(c, 'SCENARIO', 84, 400, seg(t, B.b12[0] + 0.35, B.b12[0] + 0.8), f, ACC, 0.5);
    wipeText(c, 'CERTIFIED ON PAPER', 88, 444, seg(t, B.b12[0] + 0.6, B.b12[0] + 1.05), `500 16px ${MONO}`, GRAPH, 1.2);
    renderTriad(t, c);
  }

  // B13–B14: Flaw 2 hardware cutaway tease + Engineering Title Block
  if (t >= B.b13[0]) {
    const f = `600 54px ${SANS}`;
    const yBase = t < B.b14[0] ? 340 : 280;
    const shift = eio(seg(t, B.b14[0], B.b14[0] + 0.5));
    const yy = lerp(340, 270, shift);
    wipeText(c, 'FLAW 02 HIDES', 84, yy, seg(t, B.b13[0] + 0.2, B.b13[0] + 0.7), f, INK, 0.5);
    wipeText(c, 'INSIDE THE', 84, yy + 66, seg(t, B.b13[0] + 0.45, B.b13[0] + 0.95), f, INK, 0.5);
    wipeText(c, 'HARDWARE.', 84, yy + 132, seg(t, B.b13[0] + 0.7, B.b13[0] + 1.2), f, ACC, 0.5);
    tag(c, t, [B.b13[0] + 1.4, 89.6], proj(hdw.P.flaw), { dx: 185, dy: -45, name: 'INTERNAL FLAW', spec: 'next: flaw number two', accent: true });
  }

  if (t >= B.b14[0]) {
    titleBlock(c, t - B.b14[0], 84, 650);
  }

  // Circular iris transition out of Titan magnifier into Key Bridge (52.5 -> 53.25 s)
  if (t >= B.b9[0] && t < B.b9[0] + 0.75) {
    const o = [370, 440];
    const r = 2150 * ei(seg(t, B.b9[0], B.b9[0] + 0.75)) + 16;
    hatchFill(c, ctx => { ctx.rect(0, 0, PX, PY); ctx.moveTo(o[0] + r, o[1]); ctx.arc(o[0], o[1], r, 0, Math.PI * 2); });
    c.save(); c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(o[0], o[1], r, 0, Math.PI * 2); c.stroke(); c.restore();
  }

  if (!CAPTURE) subtitles(c, t);
}

// ---------- Frame Render ----------
function frameAt(T) {
  drawPaper();
  if (!NOGL) {
    renderer.setRenderTarget(null);
    renderer.setClearColor(0xffffff, 0);
    renderer.clear();
  }
  ov.clearRect(0, 0, PX, PY);

  if (activeSceneName(T) !== 'triad') {
    if (!NOGL) {
      renderView('main', { x: 0, y: 0, w: PX, h: PY }, (dt, j) => {
        const tt = clamp(T + dt, 0, FILM);
        poseScene(tt);
        const clip = mainClipFor(tt);
        return { cam: applyCamTrack(mainCam, camFnFor(tt), tt, j), clip };
      }, { guides: true });
    }
    poseScene(T);
    applyCamTrack(mainCam, camFnFor(T), T);
  }

  drawOverlay(T, ov);
}

// ---------- Sound Events (exported to events.json -> mix.py) ----------
function buildEV() {
  const ev = [
    { t: 0.00, type: 'sweep', d: 2.2, pan: -0.2, pan1: 0.4 },
    { t: 0.15, type: 'type', d: 1.2, pan: -0.6 },
    { t: B.b2[0], type: 'flip', pan: -0.6 },
    { t: B.b3[0], type: 'flip', pan: -0.6 },
    { t: B.b3[0] + 0.6, type: 'tick', pan: -0.4 },
    { t: B.b4[0], type: 'flip', pan: -0.6, accent: true },
    { t: B.b4[0] + 0.5, type: 'glass', pan: -0.5 },
    { t: B.b4[0] + 0.6, type: 'lift', d: 2.2, pan: 0.1 },
    { t: B.b5[0], type: 'tick', pan: 0.2, accent: true },
    { t: B.b5[0] + 0.4, type: 'ruler', d: 0.9, pan: 0.2 },
    { t: 27.6, type: 'gust', d: 2.8, pan: -0.3, pan1: 0.5 },
    { t: 28.4, type: 'seat', pan: 0.3, v: 0.9 },
    { t: B.b6[0], type: 'sweep', d: 1.5, pan: -0.4, pan1: 0.4 },
    { t: B.b6[0], type: 'flip', pan: -0.6 },
    { t: B.b6[0] + 1.4, type: 'ruler', d: 1.0, pan: 0.1 },
    { t: B.b7[0], type: 'flip', pan: -0.6, accent: true },
    { t: B.b7[0] + 0.1, type: 'lift', d: 1.3, pan: 0.0 },
    ...[0, 1, 2, 3, 4].map(i => ({ t: B.b7[0] + 1.2 + i * 0.55, type: 'seat', pan: (i - 2) * 0.15, v: 0.7 })),
    { t: B.b8[0] + 0.3, type: 'glass', pan: -0.5 },
    { t: B.b8[0] + 0.9, type: 'crack', d: 3.2, pan: 0.2 },
    { t: B.b9[0], type: 'iris', d: 0.75, pan: -0.3 },
    { t: B.b9[0], type: 'flip', pan: -0.6 },
    { t: B.b9[0] + 1.4, type: 'ruler', d: 1.0, pan: -0.1 },
    { t: B.b10[0], type: 'flip', pan: -0.6, accent: true },
    { t: B.b10[0] + 0.5, type: 'drift', d: 2.6, pan: 0.0, pan1: -0.35 },
    { t: 62.65, type: 'impact', pan: -0.3 },
    { t: B.b11[0], type: 'lift', d: 0.85, pan: 0.0 },
    ...Array.from({ length: 17 }, (_, i) => ({ t: B.b11[0] + 0.6 + i * 0.28, type: 'grid', pan: -0.6 + (i / 16) * 1.2, accent: i === 16 })),
    { t: B.b12[0], type: 'flip', pan: -0.6 },
    ...[0, 1, 2].map(i => ({ t: B.b12[0] + i * 0.22, type: 'tick', pan: 0.0 + i * 0.25 })),
    { t: PAUSE1, type: 'sweep', d: 1.3, pan: -0.3, pan1: 0.3 },
    { t: PAUSE1, type: 'flip', pan: -0.6, accent: true },
    { t: PAUSE1 + 0.8, type: 'crack', d: 2.8, pan: 0.35 },
    { t: B.b14[0], type: 'ruler', d: 0.65, pan: -0.5 },
    { t: B.b14[0] + 0.3, type: 'type', d: 1.0, pan: -0.5 },
  ];
  return ev.filter(e => e.t >= FROM && e.t < TO).sort((a, b) => a.t - b.t).map(e => ({ ...e, t: +(e.t - FROM).toFixed(4) }));
}

window.DUR = +(TO - FROM).toFixed(4);
window.TEXTS = (t) => {
  const T = FROM + t;
  CAPTURE = [];
  poseScene(T);
  applyCamTrack(mainCam, camFnFor(T), T);
  ov.clearRect(0, 0, PX, PY);
  drawOverlay(T, ov);
  const res = CAPTURE;
  CAPTURE = null;
  return res;
};
window.render = (t) => frameAt(FROM + t);

await Promise.all([
  document.fonts.load(`600 20px "Plex Sans"`, 'AB'),
  document.fonts.load(`400 20px "Plex Sans"`, 'AB'),
  document.fonts.load(`400 20px "Plex Mono"`, 'AB'),
  document.fonts.load(`500 20px "Plex Mono"`, 'AB'),
]);
await document.fonts.ready;
window.EV = buildEV();
window.render(0);
window.READY = true;
