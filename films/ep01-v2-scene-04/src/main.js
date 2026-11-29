// Bare-Pole Stability: S/Y Bayesian (ep01-v2-scene-04) — Exploded Teardown Engine (three.js r170)
// Deterministic render(t) function driving PBR studio scene, exploded-axis mechanical separation,
// hydraulic centreboard upward retraction, world-space CG shift, continuous monotone camera, and 2D marks.
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { makeStudioPost } from './post_studio.js';
import { clamp, lerp, seg, ss, eio, track } from '/core/lib.js';
import * as TL from './timeline.js';
import { buildStudioEnv, createMaterials } from './materials.js';
import { buildBayesian, WL, MAST_X, CB_STROKE } from './yacht.js';
import { buildCoastalCruiser } from './cruiser.js';
import { initOverlay, drawOverlay, overlayTexts, subcheck } from './overlay.js';

const { T, DUR, LAYERS, OFF, UP, DOWN, UPDUR, DOWNDUR, GAP, CAM } = TL;
const W = 1920, H = 1080;
const Q = new URLSearchParams(location.search);
const NOGL = Q.get('nogl') === '1';

const camera = new THREE.PerspectiveCamera(28, W / H, 1.0, 1400);

// ---------- Motion functions (100% deterministic functions of t) ----------
const pop = x => 1 - Math.pow(1 - ss(x), 3);

function layerE(k, t) {
  const a = pop(seg(t, UP[k], UP[k] + UPDUR));
  const d = eio(seg(t, DOWN[k], DOWN[k] + DOWNDUR));
  return a * (1 - d);
}

function gapE(k, t) {
  if (!GAP.layers.includes(k)) return 0;
  return GAP.lift * eio(seg(t, GAP.open[0], GAP.open[1])) * (1 - eio(seg(t, GAP.close[0], GAP.close[1])));
}

const FL_PHASE = { centreboard: 0.0, trunk: 0.8, hull: 1.5, superstructure: 2.3, mast: 3.1, rigging: 3.9 };
// Subtle breathing float while held apart in wide orbit; perfectly still during macro shots (STYLE.md §5)
const floatAmt = t => clamp(1 - seg(t, T.rigMacro - 0.5, T.rigMacro + 0.2) + seg(t, T.pullOut, T.pullOut + 0.5));
const fl = (k, e, t) => e * e * 0.22 * Math.sin(t * 2.0 + FL_PHASE[k]) * floatAmt(t);

function layerY(k, t) {
  const e = layerE(k, t);
  return OFF[k] * e + gapE(k, t) + fl(k, e, t);
}

// Centreboard true upward hydraulic stroke: 0 (lowered) -> 1 (fully raised inside hull trunk) during 43.5–48.0 s
// Stays raised (1.0) through reassembly and closing (Aug 18–19 SIB-compliant anchored config!)
function cbRetractAt(t) {
  return eio(seg(t, T.cbStart, T.cbEnd));
}

// ---------- Camera path (monotone cubic per component: zero overshoot, smooth studio travel) ----------
const camKeys = CAM.map(k => {
  const [t, mode] = k;
  let eye, tgt, fov, shift;
  if (mode === 'o') {
    const [, , az, el, dist, tg, f, s] = k;
    const A = az * Math.PI / 180, E = el * Math.PI / 180;
    tgt = new THREE.Vector3(...tg);
    eye = tgt.clone().add(new THREE.Vector3(
      dist * Math.cos(E) * Math.sin(A),
      dist * Math.sin(E),
      dist * Math.cos(E) * Math.cos(A)
    ));
    fov = f; shift = s;
  } else {
    const [, , e, tg, f, s] = k;
    eye = new THREE.Vector3(...e);
    tgt = new THREE.Vector3(...tg);
    fov = f; shift = s;
  }
  return { t, v: [eye.x, eye.y, eye.z, tgt.x, tgt.y, tgt.z, fov, shift] };
});
const camTrack = track(camKeys.map(k => [k.t, k.v]));

// ---------- WebGL Studio Scene (skipped only when ?nogl=1 for readcheck/events) ----------
let renderer, scene, post, keyLight, rimLight, topLight, underLight, sweepLight;
let M, bayesian, cruiser;
const cruiserBase = new THREE.Vector3(44.0, 1.5, 12.5);
const defaultAnchors = {
  mastX: MAST_X, mastTop: WL + 72.25, boomY: WL + 5.75,
  trunkX: MAST_X - 0.6, trunkBot: WL - 4.05, trunkH: 6.35,
  cbBotLowered: WL - 4.05 - CB_STROKE,
  cgRailX: MAST_X - 0.6 + 5.65, cgRailZ: 2.65,
  cgBaseY: WL - 4.05 + 1.8, cgTopDatumY: WL - 4.05 + 7.2,
};

if (!NOGL) {
  renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.getElementById('stage').appendChild(renderer.domElement);

  scene = new THREE.Scene();

  // Dark graphite seamless studio sweep (#34363a -> #232528 -> #0d0e10, STYLE.md §2–3)
  {
    const c = document.createElement('canvas'); c.width = 1920; c.height = 1080;
    const ctx2 = c.getContext('2d');
    const gr = ctx2.createRadialGradient(880, 480, 70, 950, 540, 1280);
    gr.addColorStop(0.0, '#34363a');
    gr.addColorStop(0.46, '#232528');
    gr.addColorStop(1.0, '#0d0e10');
    ctx2.fillStyle = gr;
    ctx2.fillRect(0, 0, 1920, 1080);
    const bgTex = new THREE.CanvasTexture(c);
    bgTex.colorSpace = THREE.SRGBColorSpace;
    scene.background = bgTex;
  }

  // Procedural HDR studio softbox reflection environment
  scene.environment = buildStudioEnv(renderer);
  scene.environmentIntensity = 0.62;
  scene.environmentRotation = new THREE.Euler(0, 1.4, 0);

  // Studio post-processing: 4x MSAA + contact AO + physical DOF + emitter bloom + vignette
  post = makeStudioPost(renderer, scene, camera, W, H, { aoAmt: 0.44 });
  post.bloom.strength = 0.22;
  post.bloom.radius = 0.40;
  post.bloom.threshold = 1.85;
  post.vig.uniforms.amt.value = 0.30;
  post.vig.uniforms.contrast.value = 0.08;
  post.vig.uniforms.warm.value = 0.10;

  // Native 3D studio lighting rig (STYLE.md §2)
  RectAreaLightUniformsLib.init();
  keyLight = new THREE.DirectionalLight('#fff1e2', 1.80);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  Object.assign(keyLight.shadow.camera, { left: -75, right: 75, top: 105, bottom: -30, near: 10, far: 450 });
  keyLight.shadow.bias = -0.0003;
  keyLight.shadow.normalBias = 0.08;
  keyLight.shadow.radius = 3.5;
  scene.add(keyLight, keyLight.target);

  rimLight = new THREE.RectAreaLight('#d8e8ff', 5.2, 130, 85);
  scene.add(rimLight);

  topLight = new THREE.RectAreaLight('#ffffff', 0.55, 140, 140);
  scene.add(topLight);

  // Practical warm interior fill inside the keel-trunk bay during the dive
  underLight = new THREE.RectAreaLight('#ffe8cc', 0, 22, 16);
  scene.add(underLight);

  // Soft overhead light sweep gliding over the 10 m cruiser in Act I
  sweepLight = new THREE.RectAreaLight('#ffffff', 0, 6, 36);
  scene.add(sweepLight);

  scene.add(new THREE.HemisphereLight('#c8d4e3', '#1c1915', 0.24));

  // Invisible shadow-catcher studio floor at Y = 0 (depthWrite: false avoids AO/DOF horizon banding!)
  const floorMat = new THREE.ShadowMaterial({ color: '#000000', opacity: 0.36 });
  floorMat.depthWrite = false;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Build PBR models
  M = createMaterials();
  bayesian = buildBayesian(M);
  for (const k of LAYERS) scene.add(bayesian.L[k]);

  cruiser = buildCoastalCruiser(M);
  cruiser.position.copy(cruiserBase);
  scene.add(cruiser);
}

function setCamera(t) {
  const [ex, ey, ez, tx, ty, tz, fov, shift] = camTrack(t);
  camera.position.set(ex, ey, ez);
  camera.fov = fov;
  camera.lookAt(tx, ty, tz);
  camera.setViewOffset(W, H, shift, 0, W, H);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();

  if (NOGL) return;
  const dist = Math.hypot(ex - tx, ey - ty, ez - tz);
  post.dof.focus = dist;
  post.dof.aper = 155;
  post.dof.maxCoc = 10;

  // Keep studio key & cool rim lights locked cleanly to camera azimuth (STYLE.md §2 & §5)
  const A = Math.atan2(ex - tx, ez - tz);
  const la = A - 0.85;
  keyLight.position.set(tx - 95 * Math.cos(la) + 35, 185, tz + 95 * Math.sin(la) + 85);
  keyLight.target.position.set(tx, 26, tz);
  rimLight.position.set(tx + 105 * Math.sin(A + 2.55), 62, tz + 105 * Math.cos(A + 2.55));
  rimLight.lookAt(tx, 34, tz);
  topLight.position.set(tx, 195, tz);
  topLight.lookAt(tx, 0, tz);
}

// ---------- Foley & Music Events (window.EV -> events.json -> mix.py) ----------
const EV = [];
EV.push({ t: 0.25, type: 'sweep' });
EV.push({ t: T.scaleReveal, type: 'scaleReveal' });
EV.push({ t: T.suck, type: 'suck' });
EV.push({ t: T.explode, type: 'explode' });
for (const k of LAYERS) EV.push({ t: UP[k], type: 'launch', layer: k });
EV.push({ t: T.windOn, type: 'windOn' });
EV.push({ t: T.rigMacro, type: 'rigMacro' });
EV.push({ t: T.gapOpen, type: 'gap' });
EV.push({ t: T.dive, type: 'dive' });
EV.push({ t: T.trunkHold, type: 'stop', n: 0 });
EV.push({ t: T.cbStart, type: 'cbStart' });
EV.push({ t: T.cbEnd, type: 'cbLock' });
EV.push({ t: T.pullOut, type: 'pull' });
for (const k of LAYERS) EV.push({ t: +(DOWN[k] + DOWNDUR).toFixed(3), type: 'land', layer: k });
EV.push({ t: T.finalTurn, type: 'finalTurn' });
EV.push({ t: T.card, type: 'card' });

// Label ticks & dimension pen hisses
for (const [id, win] of Object.entries(TL.LBL)) {
  if (id === 'layers') {
    for (let i = 0; i < 6; i++) {
      EV.push({ t: +(win.t0 + i * win.step).toFixed(3), type: 'label', id: 'layer' + i });
    }
  } else {
    EV.push({ t: win[0], type: id.startsWith('dim') ? 'dim' : 'label', id });
  }
}
EV.sort((a, b) => a.t - b.t);
window.EV = EV;
window.DUR = DUR;

// ---------- Frame Renderer ----------
let curT = 0;
function actualLayerY(k, t) {
  if (!k) return 0;
  if (k === 'centreboard') {
    const cbR = cbRetractAt(t);
    return lerp(layerY('centreboard', t), layerY('trunk', t) + CB_STROKE, cbR);
  }
  return layerY(k, t);
}
const world = (k, x, y, z) => new THREE.Vector3(x, y + actualLayerY(k, curT), z);

await initOverlay();

window.render = t => {
  curT = t;
  const cbR = cbRetractAt(t);

  // 10 m cruiser glides cleanly away during Silence 1 (13.2 – 15.0 s)
  const cruiserExit = eio(seg(t, 13.2, 15.0));
  const curCruiserPos = new THREE.Vector3(
    cruiserBase.x + cruiserExit * 38.0,
    cruiserBase.y - cruiserExit * 2.5,
    cruiserBase.z + cruiserExit * 42.0
  );

  if (!NOGL) {
    // Update exploded layer heights (exact same function as world() so 3D anchors lock 100% onto parts!)
    for (const k of LAYERS) {
      bayesian.L[k].position.y = actualLayerY(k, t);
    }

    // Subtle wave-stagger on the 6 spreader tiers during vertical separation
    const rigExp = layerE('rigging', t);
    for (const sp of bayesian.spreaderGroups) {
      const wave = pop(seg(t, UP.rigging + sp.idx * 0.08, UP.rigging + sp.idx * 0.08 + 1.1));
      sp.g.position.y = rigExp * wave * (0.45 * sp.idx);
    }

    // Bare-pole windage visualisation fades in smoothly on "permanent, rigid sail" (23.1 – 35.6 s)
    const wVis = ss(seg(t, T.windOn - 0.4, T.windOn + 0.9)) * (1 - ss(seg(t, 34.4, 35.8)));
    M.windPlane.opacity = 0.075 * wVis;
    M.windLine.opacity = 0.85 * wVis;
    M.windLine.emissiveIntensity = 1.25 * wVis;
    bayesian.windGroup.visible = wVis > 0.005;

    // World-space 3D CG ↑ & Righting-Leverage (GZ) ↓ indicator inside the keel-trunk bay (39.5 – 53.0 s)
    const physVis = ss(seg(t, 39.2, 40.4)) * (1 - ss(seg(t, 52.0, 53.0)));
    bayesian.physGroup.visible = physVis > 0.01;
    M.accentGlow.emissiveIntensity = 2.4 * physVis;
    const cgY = bayesian.anchors.cgBaseY + cbR * 3.2; // rises +3.2 m visibly on rail
    bayesian.cgMarker.position.y = cgY;
    const topY = bayesian.anchors.cgTopDatumY;
    const gzLen = Math.max(0.6, topY - cgY);
    bayesian.gzBar.scale.set(1, gzLen, 1);
    bayesian.gzBar.position.y = (cgY + topY) / 2;

    // 10 m coastal cruiser transform
    cruiser.position.copy(curCruiserPos);
    cruiser.visible = cruiserExit < 0.99;

    // Opening studio softbox light sweep across the 10 m cruiser (0 – 6.8 s; kept gentle so white gelcoat never blooms!)
    const sw = seg(t, 0.0, 6.8);
    sweepLight.intensity = 1.15 * Math.pow(Math.sin(Math.PI * clamp(sw)), 0.7);
    sweepLight.position.set(lerp(52, 36, ss(sw)), 18, 22);
    sweepLight.lookAt(lerp(49, 39, ss(sw)), 6, 12.5);

    // Practical warm interior fill inside the keel-trunk bay during the dive (35.5 – 53.2 s)
    const uVis = ss(seg(t, 35.5, 38.2)) * (1 - ss(seg(t, 52.2, 53.4)));
    underLight.intensity = 3.6 * uVis;
    underLight.position.set(bayesian.anchors.trunkX + 8.0, WL + 4.0, 14.0);
    underLight.lookAt(bayesian.anchors.trunkX, WL - 0.5, 0);
  }

  setCamera(t);
  if (!NOGL) post.composer.render();

  drawOverlay(t, camera, {
    world,
    cruiserPos: curCruiserPos,
    cbRetract: cbR,
    anchors: NOGL ? defaultAnchors : bayesian.anchors,
    W,
    H,
  });
};

window.TEXTS = () => overlayTexts();
await document.fonts.ready;
window.SUBCHECK = subcheck();
window.render(Number(Q.get('t') || 0));
window.READY = true;
