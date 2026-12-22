// Line-Art Cutaway · films/ep06-scene-03/ ("Hidden by Design: The SeaTrac SP-48", 60.0 s, 1920x1080, 24 fps)
// Bright, high-contrast daylight technical cutaways on warm drafting paper (#F6F5F0), ZERO dark void, ZERO grain.
// Composites real NTSB MIR-26-32 photos: assets/fig10_usv_profile.png & assets/fig15_usv_waves.png.
// Scale comparison: 45.0 ft Prestige 450 Flybridge vs 15.9 ft SeaTrac SP-48; 3-ft waves swallowing 1-ft freeboard.
// NO burned-in bottom captions (external ep06-scene-03.srt only). Minimum label font size: 36 px at 1080p.
import * as THREE from 'three';
import { track } from '/core/lib.js';
import { DUR as FILM, T, clamp, seg, ss, eo, ei, eio, lerp } from './src/timeline.js';
import { V3, createBaseMats } from './models/common.js';
import { buildSeatrac } from './models/seatrac.js';
import { buildPrestige } from './models/prestige.js';
import { buildWaves, usvMotionAt } from './models/waves.js';

THREE.ColorManagement.enabled = false;
const Q = new URLSearchParams(location.search);
const FROM = +(Q.get('from') ?? 0), TO = +(Q.get('to') ?? FILM);
const NOGL = Q.get('nogl') === '1';
const PX = 1920, PY = 1080;
const SS = +(Q.get('ss') || 1);
const JIT = +(Q.get('jit') || 4);

const PAPER = '#f6f5f0', INK = '#141414', GRAPH = '#5a5955', FAINT = '#8a8984', ACC = '#ff4d1a';
const SANS = '"Plex Sans", sans-serif', MONO = '"Plex Mono", monospace';

// Load archival report photos (MIR-26-32 Fig. 10 & Fig. 15)
const loadImg = u => new Promise((res, rej) => {
  const im = new Image();
  im.onload = () => res(im);
  im.onerror = rej;
  im.src = u;
});
const [fig10, fig15] = await Promise.all([
  loadImg('assets/fig10_usv_profile.png'),
  loadImg('assets/fig15_usv_waves.png'),
]);

// ---------- WebGL Renderer & Scene ----------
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

const usv = buildSeatrac(U, M);
const yacht = buildPrestige(U, M);
const waves = buildWaves(U, M);

// Yacht sits behind the SP-48 during B2 scale comparison (z = -12.8 ft, stern aligned near x = +2..+4)
yacht.root.position.set(0, 0, -13.0);
yacht.root.visible = false;

scene.add(usv.root, yacht.root, waves.root);

// Reference flat waterline plane guide (layer 2, dashed grey line, not edge-traced)
const GUIDE = 2;
const wlLineMat = new THREE.LineDashedMaterial({ color: 0x6f7378, dashSize: 0.75, gapSize: 0.45 });
const wlGeo = new THREE.BufferGeometry().setFromPoints([V3(-15, 0, 2.35), V3(15, 0, 2.35)]);
const wlLine = new THREE.Line(wlGeo, wlLineMat);
wlLine.computeLineDistances();
wlLine.layers.set(GUIDE);
scene.add(wlLine);

// Subtle hull centerline reference behind USV for B3/B4/B9 side elevation
const wlGeoBack = new THREE.BufferGeometry().setFromPoints([V3(-15, 0, -2.35), V3(15, 0, -2.35)]);
const wlLineBack = new THREE.Line(wlGeoBack, wlLineMat);
wlLineBack.computeLineDistances();
wlLineBack.layers.set(GUIDE);
scene.add(wlLineBack);

// ---------- Edge-Tracing Post Shaders (3 ink tiers + 4th diagrammatic tier, 8-probe early-out) ----------
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quadGeo = new THREE.PlaneGeometry(2, 2);
const VQ = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

const edgeMat = new THREE.ShaderMaterial({
  uniforms: {
    tC: { value: null }, tN: { value: null }, px: { value: new THREE.Vector2() },
    rS: { value: SS < 1.2 ? 2.15 : 1.55 * SS },
    rO: { value: SS < 1.2 ? 1.30 : 0.95 * SS },
    rC: { value: SS < 1.2 ? 0.85 : 0.62 * SS },
    thD: { value: 0.0018 }, thO: { value: 0.012 }, thN: { value: 0.12 },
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
      eS = hf > .5 ? 1. - smoothstep(rS*0.26, rS*0.58, dS) : 1. - smoothstep(rS*0.60, rS*1.12, dS);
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
    vec3 inkS = vec3(.078), inkO = vec3(.11), inkC = vec3(.25);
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
  const sw = Math.max(1, Math.round(w * SS)), sh = Math.max(1, Math.round(h * SS));
  RT[key] = {
    c: new THREE.WebGLRenderTarget(sw, sh, { type: THREE.UnsignedByteType, ...lin }),
    n: new THREE.WebGLRenderTarget(sw, sh, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }),
    e: new THREE.WebGLRenderTarget(sw, sh, { type: THREE.UnsignedByteType, ...lin }),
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

const JOFF = [[-0.28, -0.22], [0.30, -0.10], [-0.04, 0.32], [0.22, 0.25]];
const SHUTTER = 0.12 / 24;
function renderView(key, rect, setup, opt = {}) {
  const t = targets(`${key}-${rect.w}x${rect.h}`, rect.w, rect.h);
  renderer.setRenderTarget(t.a); renderer.setClearColor(0x000000, 0); renderer.clear();
  for (let k = 0; k < JIT; k++) {
    const dt = JIT > 1 ? (k / (JIT - 1) - 0.5) * SHUTTER : 0;
    const r = setup(dt, JOFF[k % JOFF.length]);
    pass(t, r.cam, { ...opt, clip: r.clip || [] }, 1 / JIT);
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

// ---------- Deterministic Scene State ----------
function waveAmpAt(t) {
  const w1 = ss(seg(t, T.wavesIn - 0.2, T.wavesIn + 0.65)) * (1 - ss(seg(t, T.wavesOut - 0.4, T.wavesOut + 0.4)));
  const w2 = ss(seg(t, T.waves2In - 0.3, T.waves2In + 0.8));
  return Math.max(w1, w2);
}

function setScene(t) {
  // Yacht scale-comparison slide in/out in B2
  const yIn = eio(seg(t, T.yachtIn[0], T.yachtIn[1]));
  const yOut = eio(seg(t, T.yachtOut[0], T.yachtOut[1]));
  const yVis = yIn * (1 - yOut);
  yacht.root.visible = yVis > 0.01;
  if (yacht.root.visible) {
    yacht.root.position.set(lerp(-30, 0, yVis), 0, -13.0);
  }

  // Waves active during B6 & B10
  const wAmp = waveAmpAt(t);
  waves.updateWaves(t, wAmp);
  wlLine.visible = wAmp < 0.05 && t < 53.0;
  wlLineBack.visible = wAmp < 0.05 && t < 53.0;

  // USV motion from waves (heave & pitch inside troughs!)
  const mot = wAmp > 0.01 ? usvMotionAt(t, wAmp) : { heave: 0, pitch: 0 };

  // Solar deck lift (B7-B8 exploded cutaway)
  const exUp = eio(seg(t, T.explode0, T.explode1)) + Math.sin(Math.PI * seg(t, T.explode0 + 0.9, T.explode1 + 0.35)) * 0.025;
  const exDown = eio(seg(t, T.closeDeck0, T.closeDeck1));
  const explode = clamp(exUp * (1 - exDown));

  // Ghost 8-ft tall mast telescopes up in B7-B8, retracts in B9
  const gmIn = eo(seg(t, T.tallMastIn[0], T.tallMastIn[1]));
  const gmOut = ei(seg(t, T.tallMastOut[0], T.tallMastOut[1]));
  const ghostMast = clamp(gmIn * (1 - gmOut));

  // Power flow (solar -> BMS -> battery -> 1,000W motor) & shadow drain
  const pFlow = eo(seg(t, T.powerFlow0, T.powerFlow0 + 1.8));
  const shadowSweep = eio(seg(t, T.shadowSweep0, T.shadowSweep1));
  const shadowVis = shadowSweep * (1 - ei(seg(t, T.tallMastOut[0] - 0.15, T.tallMastOut[1])));
  // As shadow sweeps across panels, energy drains down from the solar source end!
  const pDrain = t >= T.shadowSweep0 ? eio(seg(t, T.shadowSweep0 + 0.6, T.shadowSweep1 + 0.3)) * 0.72 : 0;

  // Freeboard 1-ft highlight strip in B4 and faintly in B6
  const fbB4 = ss(seg(t, T.magIn, T.magIn + 0.5)) * (1 - ss(seg(t, T.magOut - 0.3, T.magOut + 0.3)));
  const fbB6 = ss(seg(t, T.wavesIn + 0.2, T.wavesIn + 0.7)) * (1 - ss(seg(t, T.wavesOut - 0.3, T.wavesOut + 0.3))) * 0.9;
  const fbAmt = Math.max(fbB4, fbB6);

  usv.setState({
    explode,
    heave: mot.heave,
    pitch: mot.pitch,
    powerFlow: pFlow,
    powerDrainAmt: pDrain,
    shadowAmt: shadowVis,
    ghostMast,
    flagPhase: t,
    fbAmt,
  });
}

// ---------- Continuous Camera Track (All 10 Beats, Zero Hard Cuts!) ----------
const mainCam = new THREE.PerspectiveCamera(22, PX / PY, 0.5, 400);
const L_ = Math.log;
// [t, [azDeg, elDeg, ln(dist), tx, ty, tz, ox, oy]]
const CAM = track([
  // B1 (0.0 -> 6.6): 3/4 forward-quarter push revealing SP-48 along 15.9 FT ruler (full antennas unclipped!)
  [0.0,  [34, 18, L_(38), -0.4, 1.9, 0, -40, 0]],
  [5.8,  [24, 14, L_(33), -0.2, 1.7, 0, -30, 0]],
  // B2a (6.6 -> 8.8): Orbit cleanly to stern to show "UNCREWED SURFACE VESSEL" stencil (unclipped!)
  [7.6,  [116, 15, L_(24), 4.6, 1.5, 0, -40, -10]],
  [8.9,  [124, 13, L_(23.5), 4.8, 1.5, 0, -40, -10]],
  // B2b (8.9 -> 13.3): Pull straight back to side-by-side 45.0 ft Prestige vs 15.9 ft SP-48 (swim platform unclipped!)
  [10.2, [9, 9.5, L_(82), 1.6, 4.7, -5.8, 0, 12]],
  [13.0, [7, 9.0, L_(79), 1.6, 4.7, -5.8, 0, 12]],
  // B3 (13.3 -> 18.5): Push in to crisp side profile; USV bottom-left, fig10 top-right with crisp gap!
  [14.2, [2, 3.0, L_(32), 1.2, 1.3, 0, 110, -210]],
  [18.2, [1, 3.0, L_(31), 1.2, 1.3, 0, 110, -210]],
  // B4 (18.5 -> 23.2): Side profile shifted right while circular freeboard magnifier sits left (full hull framed!)
  [19.3, [4, 4.0, L_(32), 0.2, 0.9, 0, -215, -35]],
  [22.8, [3, 3.5, L_(31), 0.2, 0.9, 0, -215, -35]],
  // B5 (23.2 -> 28.6): Crane up to steep top-down revealing 6 dark solar panels
  [24.4, [0, 74, L_(27.5), 0.3, 1.1, 0, 0, -10]],
  [28.2, [1, 75, L_(26.5), 0.3, 1.1, 0, 0, -10]],
  // B6 (28.6 -> 34.1): Drop to water level hydraulic wave cutaway; fig15 top-right
  [29.4, [4, 5.0, L_(31), 0.4, 1.2, 0.5, 110, -155]],
  [33.8, [2, 4.5, L_(30.5), 0.4, 1.2, 0.5, 110, -155]],
  // B7 (34.1 -> 40.3): 3/4 elevation showing FULL ghost 8-ft tall mast + open deck lift exploded cutaway clear of title
  [35.4, [-28, 19, L_(43), -0.8, 4.5, 0, -170, -25]],
  [38.5, [-26, 24, L_(43), -0.2, 4.5, 0, -170, -25]],
  // B8 (40.3 -> 46.1): Higher 3/4 cutaway watching shadow sweep solar deck & drain open 1,000W bus clear of title
  [41.4, [-22, 29, L_(45.5), 0.1, 5.0, 0, -210, -45]],
  [45.5, [-20, 27, L_(44.5), 0.1, 4.8, 0, -210, -45]],
  // B9 (46.1 -> 52.9): Macro close-up on forward mast cleanly RIGHT of left text block!
  [47.1, [10, 6.0, L_(16.8), -5.0, 2.75, 0, 60, -10]],
  [52.5, [7,  5.5, L_(16.2), -5.0, 2.75, 0, 60, -10]],
  // B10 (52.9 -> 60.0): Pull back into 3-ft chop for electronics & sound flatline teaser
  [54.2, [-20, 15, L_(34), 0.0, 1.9, 0, -100, 10]],
  [60.0, [-24, 16, L_(36), 0.0, 1.9, 0, -100, 10]],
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
    tgtV.z + Math.cos(a) * Math.cos(e) * dist,
  );
  mainCam.up.set(0, 1, 0);
  mainCam.lookAt(tgtV);
  mainCam.near = clamp(dist * 0.04, 0.3, 4);
  mainCam.far = 350;
  mainCam.updateMatrixWorld();
  mainCam.setViewOffset(PX, PY, ox + jit[0], oy + jit[1], PX, PY);
  mainCam.updateProjectionMatrix();
  return mainCam;
}

// Opening section sweep plane revealing SeaTrac SP-48 bow -> stern
const sweepPlane = new THREE.Plane();
function sweepClip(t) {
  const c = lerp(-8.5, 9.0, eio(seg(t, T.sweep0, T.sweep1)));
  sweepPlane.set(V3(-1, 0, 0), c);
  return c;
}

// ---------- 2D Drafting Paper, Plotter Type, Rulers, Photo Plates & Magnifier ----------
const bg = document.getElementById('bg').getContext('2d');
const ov = document.getElementById('ov').getContext('2d');
function proj(v, cam = mainCam) {
  const p = v.clone().project(cam);
  return [(p.x + 1) / 2 * PX, (1 - p.y) / 2 * PY, p.z];
}

function drawPaper() {
  bg.fillStyle = PAPER;
  bg.fillRect(0, 0, PX, PY);
  bg.strokeStyle = 'rgba(20,20,20,0.045)';
  bg.lineWidth = 1;
  for (let x = 0; x <= PX; x += 40) {
    bg.beginPath(); bg.moveTo(x + 0.5, 0); bg.lineTo(x + 0.5, PY); bg.stroke();
  }
  for (let y = 0; y <= PY; y += 40) {
    bg.beginPath(); bg.moveTo(0, y + 0.5); bg.lineTo(PX, y + 0.5); bg.stroke();
  }
  bg.strokeStyle = 'rgba(20,20,20,0.16)';
  for (let x = 40; x < PX; x += 200) {
    for (let y = 40; y < PY; y += 200) {
      bg.beginPath();
      bg.moveTo(x - 6, y + 0.5); bg.lineTo(x + 7, y + 0.5);
      bg.moveTo(x + 0.5, y - 6); bg.lineTo(x + 0.5, y + 7);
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

// Pure left-to-right plotter wipe (zero fades/bounces/drop-shadows per STYLE.md §4)
// Optional paper backing plate ensures legibility over ink hatching.
function wipeText(c, text, x, y, p, font, color, { spacing = 0, out = 0, plate = false, pass = false, id = null } = {}) {
  if (p <= 0 || out >= 1) return 0;
  const px = +(/(\d+(?:\.\d+)?)px/.exec(font) || [0, 36])[1];
  const w = textW(text, font, spacing);
  if (CAPTURE && out <= 0) {
    CAPTURE.push({
      id: id || text,
      text,
      x0: Math.round(x),
      y0: Math.round(y - px),
      x1: Math.round(x + w),
      y1: Math.round(y + px * 0.25),
      ...(pass ? { pass: true } : {}),
    });
  }
  if (NOGL) return w;
  c.save();
  c.font = font;
  if (spacing) c.letterSpacing = spacing + 'px';
  const x0 = x - 8 + (w + 18) * eio(out);
  const x1 = x - 8 + (w + 18) * eo(p);
  c.beginPath();
  c.rect(x0, y - px - 14, Math.max(0, x1 - x0), px + 34);
  c.clip();
  if (plate) {
    c.fillStyle = 'rgba(246,245,240,0.92)';
    c.fillRect(x - 10, y - px - 2, w + 20, px + 16);
  }
  c.fillStyle = color;
  c.textBaseline = 'alphabetic';
  c.fillText(text, x, y);
  c.restore();
  return w;
}

function dot(c, x, y, col = INK, r = 5.5) {
  if (NOGL) return;
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = col; c.fill();
}

function polyGrow(c, pts, p) {
  if (p <= 0 || NOGL) return;
  const L = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    L.push(l); tot += l;
  }
  let rem = tot * clamp(p);
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length && rem > 0; i++) {
    const u = Math.min(1, rem / L[i - 1]);
    c.lineTo(lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u));
    rem -= L[i - 1];
  }
  c.stroke();
}

// Dimension line growing from midpoint with arrowheads + >= 36px mono label
function dimLine(c, a, b, off, text, p = 1, color = INK, labelOffsetY = -28, textSize = 38) {
  if (p <= 0) return;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L = Math.hypot(dx, dy);
  if (L < 8) return;
  const nx = -dy / L * off, ny = dx / L * off;
  const A = [a[0] + nx, a[1] + ny], B = [b[0] + nx, b[1] + ny];
  const M0 = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];

  if (!NOGL) {
    const q1 = seg(p, 0, 0.30), q2 = seg(p, 0.12, 0.78);
    c.save();
    c.strokeStyle = color; c.fillStyle = color; c.lineWidth = 2.0;
    if (Math.abs(off) > 1) {
      c.beginPath();
      c.moveTo(a[0], a[1]); c.lineTo(lerp(a[0], A[0] + nx * 0.08, q1), lerp(a[1], A[1] + ny * 0.08, q1));
      c.moveTo(b[0], b[1]); c.lineTo(lerp(b[0], B[0] + nx * 0.08, q1), lerp(b[1], B[1] + ny * 0.08, q1));
      c.stroke();
    }
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(lerp(M0[0], A[0], ss(q2)), lerp(M0[1], A[1], ss(q2)));
    c.lineTo(lerp(M0[0], B[0], ss(q2)), lerp(M0[1], B[1], ss(q2)));
    c.stroke();
    const ux = dx / L, uy = dy / L;
    if (q2 > 0.85) {
      for (const [P0, s] of [[A, 1], [B, -1]]) {
        c.beginPath();
        c.moveTo(P0[0], P0[1]);
        c.lineTo(P0[0] + s * ux * 16 + uy * 6.5, P0[1] + s * uy * 16 - ux * 6.5);
        c.lineTo(P0[0] + s * ux * 16 - uy * 6.5, P0[1] + s * uy * 16 + ux * 6.5);
        c.closePath(); c.fill();
      }
    }
    c.restore();
  }
  if (text && p > 0.45) {
    const f = `500 ${textSize}px ${MONO}`;
    const tw = textW(text, f, 0.5);
    const tx = clamp(M0[0] - tw / 2, 48, PX - 48 - tw);
    const ty = clamp(M0[1] + labelOffsetY, 72, PY - 44);
    wipeText(c, text, tx, ty, seg(p, 0.45, 0.92), f, color, { spacing: 0.5, plate: true });
  }
}

// World-anchored technical leader tag (always >= 36px!)
function tag(c, t, [t0, t1], anchor, lx, ly, text, { accent = false, size = 38, mono = false, out = null } = {}) {
  const u = t - t0;
  const o = out !== null ? out : seg(t, t1, t1 + 0.35);
  if (u <= 0 || o >= 1) return;
  const col = accent ? ACC : INK;
  const f = mono ? `500 ${size}px ${MONO}` : `600 ${size}px ${SANS}`;
  const tw = textW(text, f, 0.8);
  const clampedX = clamp(lx, 56, PX - 56 - tw);
  const clampedY = clamp(ly, 72, PY - 44);
  if (!NOGL) {
    c.save();
    c.strokeStyle = col; c.lineWidth = 2.2;
    const txEdge = anchor[0] < clampedX ? clampedX - 14 : (anchor[0] > clampedX + tw ? clampedX + tw + 14 : clampedX + tw * 0.5);
    const knee = [txEdge, clampedY - size * 0.36];
    polyGrow(c, [anchor, knee], seg(u, 0, 0.32) * (1 - o));
    if (seg(u, 0.02, 0.16) > 0 && o < 0.9) dot(c, anchor[0], anchor[1], col, 5.5);
    c.restore();
  }
  wipeText(c, text, clampedX, clampedY, seg(u, 0.15, 0.48), f, col, { spacing: 0.8, out: o, plate: true });
}

// Real report photograph mat plate (no overlapping baked-in labels!)
function photoPlate(c, img, x, y, w, h, p, out, caption) {
  if (p <= 0 || out >= 1) return;
  const k = eo(p) * (1 - ei(out));
  if (!NOGL && k > 0.01) {
    c.save();
    const pad = 12;
    // Wipe box open left-to-right like a drafted exhibit plate
    c.beginPath();
    c.rect(x - pad - 4, y - pad - 4, (w + pad * 2 + 8) * k, h + pad * 2 + 8);
    c.clip();
    c.fillStyle = PAPER;
    c.fillRect(x - pad, y - pad, w + pad * 2, h + pad * 2);
    c.drawImage(img, x, y, w, h);
    c.strokeStyle = INK; c.lineWidth = 2.5;
    c.strokeRect(x - pad + 1.25, y - pad + 1.25, w + pad * 2 - 2.5, h + pad * 2 - 2.5);
    c.restore();
  }
  if (caption) {
    const f = `500 36px ${MONO}`;
    wipeText(c, caption, x, y + h + 56, seg(p, 0.35, 0.85), f, GRAPH, { spacing: 0.6, out, plate: true });
  }
}

// Circular Magnifier Cross-Section (Beat 4: midship hull slice showing 1 FT freeboard vs 1.4 FT draft)
const magCam = new THREE.PerspectiveCamera(24, 1, 0.5, 120);
const magClip = new THREE.Plane();
function drawMagnifier(t, c) {
  const p = eo(seg(t, T.magIn, T.magIn + 0.55)) * (1 - ei(seg(t, T.magOut - 0.35, T.magOut)));
  if (p <= 0.02) return;
  const r = Math.max(20, Math.round(21.5 * p) * 10);
  const cx = 365, cy = 540;
  const spot3d = usv.anchors().waterlineMid;
  const spot = proj(spot3d);

  if (!NOGL) {
    // Re-render real 3D hull sliced at midship X = +0.2 ft (shows hatched fiberglass core + keel + solar deck!)
    renderView('mag', { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r }, (_dt, j) => {
      magCam.position.set(-10.8, 0.4, 2.2);
      magCam.up.set(0, 1, 0);
      magCam.lookAt(0.2, 0.15, 0.0);
      magCam.updateMatrixWorld();
      magCam.setViewOffset(2 * r, 2 * r, j[0], j[1], 2 * r, 2 * r);
      magCam.updateProjectionMatrix();
      magClip.set(V3(1, 0, 0), -0.2); // slice hull at x = +0.2 ft exposing midship section!
      return { cam: magCam, clip: [magClip] };
    }, { circle: true });

    // Outer drafting bezel & waterline dashed line inside magnifier
    c.save();
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip();
    const wlY = cy + 6;
    c.strokeStyle = ACC; c.lineWidth = 3; c.setLineDash([12, 8]);
    c.beginPath(); c.moveTo(cx - r, wlY); c.lineTo(cx + r, wlY); c.stroke();
    c.setLineDash([]);
    // Vertical freeboard bracket inside cross-section (approx 72 px = 1.0 ft inside mag)
    const deckY = wlY - 72;
    c.strokeStyle = ACC; c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(cx + 125, wlY); c.lineTo(cx + 125, deckY);
    c.moveTo(cx + 110, wlY); c.lineTo(cx + 140, wlY);
    c.moveTo(cx + 110, deckY); c.lineTo(cx + 140, deckY);
    c.stroke();
    c.restore();

    c.save();
    c.strokeStyle = INK; c.lineWidth = 3.5;
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke();
    // Dashed connector to hull midship anchor
    const ang = Math.atan2(cy - spot[1], cx - spot[0]);
    c.lineWidth = 2.0; c.setLineDash([8, 6]);
    c.beginPath();
    c.moveTo(spot[0] + Math.cos(ang) * 20, spot[1] + Math.sin(ang) * 20);
    c.lineTo(cx - Math.cos(ang) * r, cy - Math.sin(ang) * r);
    c.stroke(); c.setLineDash([]);
    c.beginPath(); c.arc(spot[0], spot[1], 18, 0, Math.PI * 2); c.stroke();
    c.restore();
  }
}

// Live Solar Power Output Meter for Beat 8 (drawn cleanly right of hull)
function drawPowerMeter(t, c) {
  const p = seg(t, T.shadowSweep0 - 0.5, T.shadowSweep0) * (1 - seg(t, T.tallMastOut[0], T.tallMastOut[1]));
  if (p <= 0 || NOGL) return;
  const drain = eio(seg(t, T.shadowSweep0 + 0.5, T.shadowSweep1));
  const pct = Math.round(lerp(100, 38, drain));
  const x = 66, y = 785, bw = 420, bh = 38;
  c.save();
  c.strokeStyle = INK; c.lineWidth = 2.5;
  c.fillStyle = 'rgba(246,245,240,0.92)';
  c.fillRect(x, y, bw, bh);
  c.strokeRect(x, y, bw, bh);
  c.fillStyle = ACC;
  c.fillRect(x + 4, y + 4, (bw - 8) * (pct / 100), bh - 8);
  c.restore();
  wipeText(c, `HARVEST: ${pct}%`, x, y - 16, p, `500 36px ${MONO}`, INK, { spacing: 0.4, plate: true, pass: true });
}

// Radar & Sound Failure Graphic (Beat 10: teaser for next scene)
function drawFailIcons(t, c) {
  if (t < T.elecFail0 - 0.4 || NOGL) return;
  const A = usv.anchors();
  const pAnt = proj(A.antTop);
  const pMot = proj(A.motor);

  // Dashed radar/AIS arcs that pulse weakly then get struck through with #FF4D1A X
  const pe = seg(t, T.elecFail0, T.elecFail0 + 0.9);
  if (pe > 0) {
    c.save();
    c.strokeStyle = INK; c.lineWidth = 2.8; c.setLineDash([10, 8]);
    for (let i = 0; i < 3; i++) {
      const r = 46 + i * 44;
      c.globalAlpha = 0.72;
      c.beginPath(); c.arc(pAnt[0], pAnt[1], r, -Math.PI * 0.85, -Math.PI * 0.15); c.stroke();
    }
    c.setLineDash([]);
    // Bold accent X
    const xk = eo(seg(t, T.elecFail0 + 0.35, T.elecFail0 + 0.75));
    if (xk > 0) {
      c.globalAlpha = 1; c.strokeStyle = ACC; c.lineWidth = 6.5;
      const s = 54 * xk;
      c.beginPath();
      c.moveTo(pAnt[0] - s, pAnt[1] - 88 - s); c.lineTo(pAnt[0] + s, pAnt[1] - 88 + s);
      c.moveTo(pAnt[0] + s, pAnt[1] - 88 - s); c.lineTo(pAnt[0] - s, pAnt[1] - 88 + s);
      c.stroke();
    }
    c.restore();
  }

  // Flatline sound waveform right next to stern silent 1,000W electric motor (clean clear space)
  const ps = seg(t, T.soundFail0, T.soundFail0 + 0.85);
  if (ps > 0) {
    const sx = clamp(pMot[0] + 125, 1340, 1560), sy = clamp(pMot[1] + 95, 650, 820);
    c.save();
    c.strokeStyle = ACC; c.lineWidth = 4.5;
    c.beginPath();
    for (let i = 0; i <= 40 * ps; i++) {
      const u = i / 40;
      const px = sx + u * 270;
      const amp = Math.max(0, 1 - u * 1.45) * 32;
      const py = sy + Math.sin(u * Math.PI * 7) * amp;
      i === 0 ? c.moveTo(px, py) : c.lineTo(px, py);
    }
    c.stroke();
    c.restore();
  }
}

// ---------- Main 2D Overlay (ALL labels >= 36px, NO bottom captions!) ----------
function overlay(t, c) {
  const A = usv.anchors();
  const Y = yacht.anchors();

  // ---- B1 (0.0 -> 6.6): ON PAPER + SEATRAC SP-48: 15.9 FT LONG (ruler drawn first!) ----
  {
    const out = seg(t, T.spec1[1], T.spec1[1] + 0.4);
    if (t < T.spec1[1] + 0.45) {
      wipeText(c, 'ON ', 66, 128, seg(t, 0.15, 0.55), `600 62px ${SANS}`, INK, { spacing: 0.6, out, plate: true });
      const wOn = textW('ON ', `600 62px ${SANS}`, 0.6);
      wipeText(c, 'PAPER', 66 + wOn, 128, seg(t, 0.30, 0.72), `600 62px ${SANS}`, ACC, { spacing: 0.6, out, plate: true });
      wipeText(c, 'SEATRAC SP-48: 15.9 FT LONG', 66, 200, seg(t, T.spec1[0], T.spec1[0] + 0.55), `500 44px ${MONO}`, INK, { spacing: 0.5, out, plate: true });

      const pBow = proj(A.bow), pStn = proj(A.stern);
      dimLine(c, [pBow[0], pBow[1] + 85], [pStn[0], pStn[1] + 85], 45, '15.9 FT (4.8 M)', seg(t, T.ruler0, T.ruler0 + 1.15) * (1 - out), INK, 54, 38);
    }
  }

  // ---- B2a (6.6 -> 10.1): Stern stencil callout ----
  if (t >= T.stern0 && t < T.stencilLbl[1] + 0.4) {
    const out = seg(t, T.stencilLbl[1], T.stencilLbl[1] + 0.35);
    tag(c, t, T.stencilLbl, proj(A.sternPlate), 1190, 155, 'UNCREWED SURFACE VESSEL', { size: 38, mono: true, out });
    wipeText(c, 'BRIGHT YELLOW HULL', 66, 130, seg(t, T.stern0 + 0.4, T.stern0 + 0.9), `600 50px ${SANS}`, INK, { spacing: 0.6, out, plate: true });
  }

  // ---- B2b (9.15 -> 13.3): Side-by-side scale comparison: 45.0 FT Prestige vs 15.9 FT SeaTrac SP-48 ----
  if (t >= T.scaleLbl[0] && t < T.scaleLbl[1] + 0.4) {
    const out = seg(t, T.scaleLbl[1], T.scaleLbl[1] + 0.35);
    const p = seg(t, T.scaleLbl[0], T.scaleLbl[0] + 0.55);
    wipeText(c, 'SCALE ', 66, 122, p, `600 58px ${SANS}`, INK, { spacing: 0.6, out, plate: true });
    const wSc = textW('SCALE ', `600 58px ${SANS}`, 0.6);
    wipeText(c, 'COMPARISON', 66 + wSc, 122, seg(t, T.scaleLbl[0] + 0.15, T.scaleLbl[0] + 0.65), `600 58px ${SANS}`, ACC, { spacing: 0.6, out, plate: true });

    const yBow = proj(Y.bow), yStn = proj(Y.stern);
    const uBow = proj(A.bow), uStn = proj(A.stern);
    dimLine(c, [yBow[0], 195], [yStn[0], 195], -10, '45.0 FT PRESTIGE YACHT', seg(t, T.scaleLbl[0] + 0.1, T.scaleLbl[0] + 0.95) * (1 - out), INK, -28, 40);
    dimLine(c, [uBow[0], 815], [uStn[0], 815], 18, '15.9 FT SEATRAC SP-48', seg(t, T.scaleLbl[0] + 0.2, T.scaleLbl[0] + 1.05) * (1 - out), ACC, 58, 40);
  }

  // ---- B3 (13.95 -> 18.55): Side profile + real NOAA photo fig10_usv_profile.png ----
  if (t >= T.fig10In && t < T.fig10Out + 0.4) {
    const out = seg(t, T.fig10Out - 0.3, T.fig10Out);
    wipeText(c, 'IN THE ', 66, 128, seg(t, T.b3Lbl[0], T.b3Lbl[0] + 0.45), `600 58px ${SANS}`, INK, { spacing: 0.6, out, plate: true });
    const wIn = textW('IN THE ', `600 58px ${SANS}`, 0.6);
    wipeText(c, 'WATER', 66 + wIn, 128, seg(t, T.b3Lbl[0] + 0.18, T.b3Lbl[0] + 0.62), `600 58px ${SANS}`, ACC, { spacing: 0.6, out, plate: true });
    wipeText(c, 'SIDE PROFILE', 66, 198, seg(t, T.b3Lbl[0] + 0.35, T.b3Lbl[0] + 0.8), `500 40px ${MONO}`, GRAPH, { spacing: 0.6, out, plate: true });

    // Exhibit plate upper-right: exact aspect ratio 1347x609 -> 770x348 px (lifted cleanly above aft mast!)
    photoPlate(c, fig10, 1086, 42, 770, 348, seg(t, T.fig10In, T.fig10In + 0.6), out, 'NOAA PROFILE PHOTO');
  }

  // ---- B4 (18.55 -> 23.0): Circular magnifier cross-section + FREEBOARD: 1 FOOT ----
  if (t >= T.freeboardLbl[0] && t < T.freeboardLbl[1] + 0.4) {
    const out = seg(t, T.freeboardLbl[1], T.freeboardLbl[1] + 0.35);
    wipeText(c, 'FREEBOARD: 1 FOOT', 66, 128, seg(t, T.freeboardLbl[0], T.freeboardLbl[0] + 0.5), `600 56px ${SANS}`, ACC, { spacing: 0.5, out, plate: true });
    wipeText(c, 'DRAFT: 1.4 FT BELOW WATER', 66, 196, seg(t, T.freeboardLbl[0] + 0.25, T.freeboardLbl[0] + 0.72), `500 38px ${MONO}`, GRAPH, { spacing: 0.4, out, plate: true });
    wipeText(c, '1 FT', 605, 442, seg(t, T.magIn + 0.45, T.magIn + 0.85), `500 40px ${MONO}`, ACC, { spacing: 0.4, out, plate: true, pass: true });
    wipeText(c, 'WATERLINE', 605, 496, seg(t, T.magIn + 0.55, T.magIn + 0.95), `500 36px ${MONO}`, INK, { spacing: 0.4, out, plate: true, pass: true });
    wipeText(c, 'SECTION CUT', 210, 822, seg(t, T.magIn + 0.5, T.magIn + 0.9), `500 36px ${MONO}`, GRAPH, { spacing: 0.6, out, plate: true });
  }

  // ---- B5 (23.2 -> 28.6): Top-down dark solar deck ----
  if (t >= T.solarLbl[0] && t < T.solarLbl[1] + 0.4) {
    const out = seg(t, T.solarLbl[1], T.solarLbl[1] + 0.35);
    wipeText(c, 'DARK ', 66, 128, seg(t, T.solarLbl[0], T.solarLbl[0] + 0.4), `600 58px ${SANS}`, INK, { spacing: 0.6, out, plate: true });
    const wDk = textW('DARK ', `600 58px ${SANS}`, 0.6);
    wipeText(c, 'SOLAR PANELS', 66 + wDk, 128, seg(t, T.solarLbl[0] + 0.16, T.solarLbl[0] + 0.58), `600 58px ${SANS}`, ACC, { spacing: 0.6, out, plate: true });
    wipeText(c, 'HIDES YELLOW HULL', 66, 198, seg(t, T.hidesLbl[0], T.hidesLbl[0] + 0.5), `500 40px ${MONO}`, GRAPH, { spacing: 0.5, out, plate: true });
    tag(c, t, T.solarLbl, proj(V3(1.1, 1.3, 1.15)), 1220, 865, '6 PANELS COVER DECK', { size: 38, mono: true, out });
  }

  // ---- B6 (28.6 -> 34.1): 3-ft wave crests swallowing 1-ft freeboard + fig15_usv_waves.png ----
  if (t >= T.waveLbl[0] && t < T.waveLbl[1] + 0.4) {
    const out = seg(t, T.waveLbl[1], T.waveLbl[1] + 0.35);
    wipeText(c, 'WAVE HEIGHT: 3 FEET', 66, 128, seg(t, T.waveLbl[0], T.waveLbl[0] + 0.5), `600 56px ${SANS}`, ACC, { spacing: 0.5, out, plate: true });
    wipeText(c, 'FREEBOARD: 1 FOOT', 66, 198, seg(t, T.waveLbl[0] + 0.25, T.waveLbl[0] + 0.72), `500 42px ${MONO}`, INK, { spacing: 0.4, out, plate: true });

    // Exhibit plate upper-right: exact aspect ratio 1948x773 -> 790x314 px
    photoPlate(c, fig15, 1066, 68, 790, 314, seg(t, T.fig15In, T.fig15In + 0.6), out, 'REAL LAKE ERIE CHOP');

    // Vertical 3-FT wave crest-to-trough ruler pinned cleanly at left of screen with crisp datum ticks
    const pCrest = proj(V3(-9.5, 1.5, 7.2));
    const pTrough = proj(V3(-9.5, -1.5, 7.2));
    const rx = 148;
    dimLine(c, [rx, pTrough[1]], [rx, pCrest[1]], 0, '3 FT', seg(t, T.waveLbl[0] + 0.3, T.waveLbl[0] + 1.0) * (1 - out), ACC, 14, 38);
    if (!NOGL && seg(t, T.waveLbl[0] + 0.3, T.waveLbl[0] + 0.9) > 0 && out < 1) {
      c.save(); c.strokeStyle = ACC; c.lineWidth = 2; c.setLineDash([10, 8]);
      c.globalAlpha = 0.65 * (1 - out);
      c.beginPath();
      c.moveTo(rx + 18, pCrest[1]); c.lineTo(1820, pCrest[1]);
      c.moveTo(rx + 18, pTrough[1]); c.lineTo(1820, pTrough[1]);
      c.stroke(); c.restore();
    }
  }

  // ---- B7 (34.1 -> 40.3): Ghost 8-ft mast + exploded solar deck ----
  if (t >= T.whyLbl[0] && t < T.whyLbl[1] + 0.4) {
    const out = seg(t, T.whyLbl[1], T.whyLbl[1] + 0.35);
    wipeText(c, 'WHY NOT A ', 66, 128, seg(t, T.whyLbl[0], T.whyLbl[0] + 0.42), `600 58px ${SANS}`, INK, { spacing: 0.5, out, plate: true });
    const wWn = textW('WHY NOT A ', `600 58px ${SANS}`, 0.5);
    wipeText(c, 'TALLER MAST?', 66 + wWn, 128, seg(t, T.whyLbl[0] + 0.2, T.whyLbl[0] + 0.62), `600 58px ${SANS}`, ACC, { spacing: 0.5, out, plate: true });
    tag(c, t, T.whyLbl, proj(A.ghostTop), 960, 215, '8 FT TEST MAST', { size: 38, mono: true, out });
  }

  // ---- B8 (40.3 -> 46.1): Shadow cuts solar power + POWER: 1,000W ELECTRIC MOTOR ----
  if (t >= T.shadowLbl[0] && t < T.shadowLbl[1] + 0.4) {
    const out = seg(t, T.shadowLbl[1], T.shadowLbl[1] + 0.35);
    wipeText(c, 'SHADOW CUTS ', 66, 128, seg(t, T.shadowLbl[0], T.shadowLbl[0] + 0.42), `600 56px ${SANS}`, INK, { spacing: 0.5, out, plate: true });
    const wSh = textW('SHADOW CUTS ', `600 56px ${SANS}`, 0.5);
    wipeText(c, 'SOLAR POWER', 66 + wSh, 128, seg(t, T.shadowLbl[0] + 0.18, T.shadowLbl[0] + 0.6), `600 56px ${SANS}`, ACC, { spacing: 0.5, out, plate: true });
    wipeText(c, 'POWER: 1,000W ELECTRIC MOTOR', 66, 198, seg(t, T.motorLbl[0], T.motorLbl[0] + 0.55), `500 40px ${MONO}`, INK, { spacing: 0.4, out, plate: true });

    tag(c, t, T.motorLbl, proj(A.motor), 1240, 895, '1,000W MOTOR', { size: 38, mono: true, accent: true, out });
    drawPowerMeter(t, c);
  }

  // ---- B9 (46.1 -> 52.9): Macro forward mast elevation (26 IN, 3.6 FT antenna, 2.5 FT yellow flag) ----
  if (t >= T.mastLbl[0] && t < T.mastLbl[1] + 0.4) {
    const out = seg(t, T.mastLbl[1], T.mastLbl[1] + 0.35);
    wipeText(c, 'FORWARD MAST: 26 INCHES', 66, 126, seg(t, T.mastLbl[0], T.mastLbl[0] + 0.5), `600 48px ${SANS}`, INK, { spacing: 0.4, out, plate: true });
    wipeText(c, 'HIGHEST ANTENNA: 3.6 FT', 66, 196, seg(t, T.antLbl[0], T.antLbl[0] + 0.5), `500 40px ${MONO}`, ACC, { spacing: 0.4, out, plate: true });
    wipeText(c, 'YELLOW FLAG: 2.5 FT', 66, 262, seg(t, T.flagLbl[0], T.flagLbl[0] + 0.5), `500 38px ${MONO}`, GRAPH, { spacing: 0.4, out, plate: true });

    const pBase = proj(A.fwdMastBase), pTop = proj(A.fwdMastTop), pAnt = proj(A.antTop), pFlag = proj(A.flagCenter);
    tag(c, t, T.antLbl, pAnt, 1230, 260, '3.6 FT ANTENNA', { size: 38, mono: true, accent: true, out });
    tag(c, t, T.mastLbl, pTop, 1230, 440, '26 IN MAST', { size: 38, mono: true, out });
    tag(c, t, T.flagLbl, pFlag, 1230, 620, '2.5 FT YELLOW FLAG', { size: 38, mono: true, out });
    if (pBase[0] > 0 && pBase[0] < PX) {
      dimLine(c, [pBase[0] - 46, pBase[1]], [pBase[0] - 46, pAnt[1]], 0, '3.6 FT', seg(t, T.antLbl[0] + 0.15, T.antLbl[0] + 0.9) * (1 - out), ACC, 12, 38);
    }
  }

  // ---- B10 (52.9 -> 60.0): Second problem teaser (electronics & sound) ----
  if (t >= T.probLbl[0]) {
    wipeText(c, 'THE SECOND ', 66, 128, seg(t, T.probLbl[0], T.probLbl[0] + 0.45), `600 58px ${SANS}`, INK, { spacing: 0.5, plate: true });
    const wSp = textW('THE SECOND ', `600 58px ${SANS}`, 0.5);
    wipeText(c, 'PROBLEM', 66 + wSp, 128, seg(t, T.probLbl[0] + 0.2, T.probLbl[0] + 0.65), `600 58px ${SANS}`, ACC, { spacing: 0.5, plate: true });
    if (t >= T.failLbl[0]) {
      wipeText(c, 'NO RADAR · NO SOUND', 66, 198, seg(t, T.failLbl[0], T.failLbl[0] + 0.55), `500 42px ${MONO}`, INK, { spacing: 0.5, plate: true });
    }
    drawFailIcons(t, c);
  }
}

// ---------- Frame Composition ----------
function frameAt(t) {
  drawPaper();
  ov.clearRect(0, 0, PX, PY);

  if (!NOGL) {
    renderer.setRenderTarget(null);
    renderer.setClearColor(0xffffff, 0);
    renderer.clear();
    renderView('main', { x: 0, y: 0, w: PX, h: PY }, (dt, j) => {
      const tt = clamp(t + dt, 0, FILM);
      setScene(tt);
      const clip = tt < T.sweep1 + 0.05 ? (sweepClip(tt), [sweepPlane]) : [];
      return { cam: camAt(tt, j), clip };
    }, { guides: true });
  }

  setScene(t);
  camAt(t);

  // Subtle dashed section-plane sweep indicator during B1 opening
  const sw = seg(t, T.sweep0, T.sweep1);
  if (!NOGL && sw > 0 && sw < 1) {
    const x = lerp(-8.5, 9.0, eio(sw)), al = Math.min(1, sw * 6, (1 - sw) * 6);
    const cs = [[x, -1.7, 2.7], [x, 4.9, 2.7], [x, 4.9, -2.7], [x, -1.7, -2.7]].map(p => proj(V3(...p)));
    ov.save(); ov.globalAlpha = al; ov.strokeStyle = '#7c7b77'; ov.lineWidth = 2; ov.setLineDash([8, 6]);
    ov.beginPath(); cs.forEach((p, i) => i ? ov.lineTo(p[0], p[1]) : ov.moveTo(p[0], p[1])); ov.closePath(); ov.stroke(); ov.restore();
  }

  if (t >= T.magIn && t < T.magOut + 0.05) drawMagnifier(t, ov);
  overlay(t, ov);
}

// ---------- Foley & Audio Events (read by mix.py via events.json) ----------
function buildEV() {
  const ev = [
    { t: T.ruler0, type: 'ruler', d: 1.15, pan: -0.2 },
    { t: T.sweep0, type: 'sweep', d: T.sweep1 - T.sweep0, pan: -0.35, pan1: 0.35 },
    { t: T.spec1[0], type: 'type', d: 0.55, pan: -0.6 },
    { t: T.stern0, type: 'orbit', d: 1.2, pan: 0.2 },
    { t: T.yachtIn[0], type: 'yachtIn', d: 1.1, pan: -0.1 },
    { t: T.scaleLbl[0] + 0.1, type: 'ruler', d: 0.95, pan: 0.0 },
    { t: T.fig10In, type: 'photoIn', pan: 0.45 },
    { t: T.magIn, type: 'magOpen', pan: -0.45 },
    { t: T.solarLbl[0], type: 'type', d: 0.6, pan: -0.4 },
    { t: T.wavesIn, type: 'waveSwell', d: 2.2, pan: 0.0 },
    { t: T.fig15In, type: 'photoIn', pan: 0.45 },
    { t: T.tallMastIn[0], type: 'mastGrow', d: 1.35, pan: -0.2 },
    { t: T.explode0, type: 'lift', d: T.explode1 - T.explode0, pan: 0.0 },
    { t: T.explode1, type: 'seat', pan: 0.0, v: 0.7 },
    { t: T.powerFlow0, type: 'powerFlow', d: 1.8, pan: 0.25 },
    { t: T.shadowSweep0, type: 'shadowDrain', d: T.shadowSweep1 - T.shadowSweep0, pan: 0.0 },
    { t: T.closeDeck0, type: 'rejoin', d: T.closeDeck1 - T.closeDeck0, pan: 0.0 },
    { t: T.closeDeck1, type: 'seat', pan: 0.0, v: 0.65 },
    { t: T.mastLbl[0], type: 'ruler', d: 0.85, pan: 0.25 },
    { t: T.antLbl[0], type: 'ruler', d: 0.85, pan: 0.25 },
    { t: T.flagLbl[0], type: 'tick', pan: 0.25 },
    { t: T.probLbl[0], type: 'type', d: 0.65, pan: -0.5 },
    { t: T.elecFail0, type: 'radarFail', d: 0.9, pan: -0.15 },
    { t: T.soundFail0, type: 'soundFlatline', d: 1.1, pan: 0.25 },
  ];
  return ev.filter(e => e.t >= FROM && e.t < TO).sort((a, b) => a.t - b.t).map(e => ({ ...e, t: +(e.t - FROM).toFixed(4) }));
}

window.DUR = +(TO - FROM).toFixed(4);
window.TEXTS = (t) => {
  const Tnow = FROM + t;
  CAPTURE = [];
  setScene(Tnow);
  camAt(Tnow);
  ov.clearRect(0, 0, PX, PY);
  overlay(Tnow, ov);
  const res = CAPTURE;
  CAPTURE = null;
  return res;
};
window.render = (t) => frameAt(FROM + t);

await Promise.all([
  `600 40px "Plex Sans"`, `500 40px "Plex Sans"`, `700 40px "Plex Sans"`,
  `400 36px "Plex Mono"`, `500 36px "Plex Mono"`,
].map(f => document.fonts.load(f, 'SEATRAC SP-48 15.9 FT')));
await document.fonts.ready;

window.EV = buildEV();
window.render(0);
window.READY = true;
