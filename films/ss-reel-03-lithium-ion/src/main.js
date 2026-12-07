// Silicon Sagas Reel 03 — The lithium-ion battery. render(t) draws one frame;
// everything is a function of t. Exploded Teardown, bright-ground adaptation.
// three.js r170, the library's core/three/post.js and core/lib.js.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { makePost } from '/core/three/post.js';
import { clamp, lerp, seg, ss, eio, track, TAU } from '/core/lib.js';
import { sheet, can, base, metalSleeve } from './parts.js';
import { initOverlay, drawOverlay, overlayTexts, subcheck } from './overlay.js';
import * as TL from './timeline.js';

const { T, DUR, OFF, UP, DOWN, UPDUR, DOWNDUR, GAP, CAM } = TL;
const W = 1080, H = 1920;
const Q = new URLSearchParams(location.search);
const FAST = Q.has('fast');   // local proof only: ssaa 1, no AO (the Actions render uses full quality)

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(FAST ? 1 : 2); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, W / H, 2, 3000);
const post = makePost(renderer, scene, camera, W, H, FAST
  ? { ssaa: 1, ao: false }
  : { ssaa: 2, ao: true, aoRadius: 4, aoThickness: 4, aoScale: 1.6, aoAmt: .7 });
post.bloom.strength = .5; post.bloom.radius = .5; post.bloom.threshold = 1.9;
post.vig.uniforms.amt.value = .12; post.vig.uniforms.contrast.value = .05; post.vig.uniforms.warm.value = .05;
// bright ground: warm white seamless sweep (screen-space radial gradient)
{
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const gr = g.createRadialGradient(540, 780, 60, 540, 900, 1350);
  gr.addColorStop(0, '#F7F5F0'); gr.addColorStop(.55, '#F2EFE9'); gr.addColorStop(1, '#EDEAE3');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
}
// no studio HDRI is kept in the library (core/assets/polyhaven has no .hdr), so
// reflections come from a procedural room environment instead
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = .5;
RectAreaLightUniformsLib.init();
const key = new THREE.DirectionalLight('#fff1e2', 2.0);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -180, right: 180, top: 220, bottom: -180, near: 40, far: 1200 });
key.shadow.bias = -.0003; key.shadow.normalBias = .12; key.shadow.radius = 5; key.shadow.blurSamples = 16;
scene.add(key, key.target);
const rim = new THREE.RectAreaLight('#dfe9ff', 5, 260, 70); scene.add(rim);   // cool rim, follows the camera so steel edges separate from white
const top = new THREE.RectAreaLight('#ffffff', .35, 300, 300); scene.add(top);
// front fill: rides the camera azimuth so the camera-facing side of the
// (dark) graphite is never a black void — the key is high and mostly lights
// horizontal surfaces, the rim is behind the subject
const fill = new THREE.DirectionalLight('#ffffff', .45); scene.add(fill, fill.target);
scene.add(new THREE.HemisphereLight('#ffffff', '#d8d2c8', .65));

// ---------- model: one 18650 cell, layers on the vertical axis ----------
const cell = new THREE.Group(); scene.add(cell);
const shadowy = m => { m.castShadow = true; m.receiveShadow = true; return m; };
const M = {
  steel: new THREE.MeshStandardMaterial({ color: '#d7d9dc', roughness: .35, metalness: .9, side: THREE.DoubleSide }),
  steelCap: new THREE.MeshStandardMaterial({ color: '#9fa4aa', roughness: .45, metalness: .7 }),
  cathode: new THREE.MeshPhysicalMaterial({ color: '#2E4A6B', roughness: .55, metalness: .1, clearcoat: .15, clearcoatRoughness: .5, side: THREE.DoubleSide, transparent: true }),
  alu: new THREE.MeshStandardMaterial({ color: '#c8ccd0', roughness: .3, metalness: .9, side: THREE.DoubleSide }),
  separator: new THREE.MeshPhysicalMaterial({ color: '#F2EDE3', roughness: .85, metalness: 0, side: THREE.DoubleSide, transparent: true }),
  graphite: new THREE.MeshStandardMaterial({ color: '#55565A', roughness: .55, metalness: .05, side: THREE.DoubleSide }),
  copper: new THREE.MeshStandardMaterial({ color: '#B87333', roughness: .35, metalness: 1, side: THREE.DoubleSide }),
  metal: new THREE.MeshStandardMaterial({ color: '#e2e4e7', roughness: .18, metalness: 1, side: THREE.DoubleSide, transparent: true, opacity: 0 }),
  ion: new THREE.MeshStandardMaterial({ color: '#062a28', emissive: '#17a398', emissiveIntensity: 3.0, roughness: .3, transparent: true, opacity: 0 }),
  spark: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#bffcf3', emissiveIntensity: 0, roughness: .2 }),
};
const L = {};
L.base = base(M.steelCap); cell.add(L.base);
L.anode = sheet(5.0, 52, 4, M.graphite, M.copper); cell.add(L.anode);
L.separator = sheet(6.2, 52, 4, M.separator, M.separator); cell.add(L.separator);
L.cathode = sheet(7.4, 52, 4, M.cathode, M.alu); cell.add(L.cathode);
L.can = can(M.steel, M.steelCap); cell.add(L.can);
const ghost = metalSleeve(M.metal); L.anode.add(ghost);   // Whittingham's lithium metal, shown then gone
const sparkLight = new THREE.PointLight('#bffcf3', 0, 120, 1.6); sparkLight.position.set(5, 14, 0); cell.add(sparkLight);
const sparkDots = [];
{
  const sg = new THREE.SphereGeometry(0.7, 12, 8);
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(sg, M.spark);
    const a = i / 6 * TAU + .4;
    m.position.set(5.05 * Math.cos(a), 12 + (i % 3) * 2.2, 5.05 * Math.sin(a));
    m.visible = false; cell.add(m); sparkDots.push(m);
  }
}
// ions: small glowing teal spheres shuttling between anode and cathode — the
// only emitters, so the high-threshold bloom catches only them
const ions = [];
{
  const ig = new THREE.SphereGeometry(0.7, 16, 12);
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(ig, M.ion); cell.add(m);
    ions.push({ m, ph: i * 2.39996 });
  }
}
const floor = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.ShadowMaterial({ color: '#000000', opacity: .2 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

// label anchors: kept on the camera-right edge of each layer, so leaders never
// cross the cell as it turns (the cell is a cylinder, so the anchor's height is
// what matters, not its rotation)
const anchors = {};
for (const k of TL.LAYERS) { anchors[k] = new THREE.Object3D(); scene.add(anchors[k]); }
anchors.ions = new THREE.Object3D(); cell.add(anchors.ions);   // rides the cell: its local position is ion 0's
const ANCHOR_R = { base: 9, anode: 5, separator: 6.2, cathode: 7.4, can: 9 };
const ANCHOR_Y = { base: 1.25, anode: 30, separator: 30, cathode: 30, can: 33 };

// ---------- motion ----------
const pop = x => 1 - Math.pow(1 - ss(x), 3);
function layerE(k, t) {
  const a = pop(seg(t, UP[k], UP[k] + UPDUR));
  const d = eio(seg(t, DOWN[k], DOWN[k] + DOWNDUR));
  return a * (1 - d);
}
const gapE = (G, k, t) => G.layers.includes(k) ? G.lift * eio(seg(t, G.open[0], G.open[1])) * (1 - eio(seg(t, G.close[0], G.close[1]))) : 0;
const FL = { base: 0, anode: 0.7, separator: 1.5, cathode: 2.2, can: 3.1 };
// float only while held apart on the wide orbit — never during a macro or the dive
const floatAmt = t => seg(t, 5.0, 5.6) * (1 - seg(t, 8.8, 9.4));
const fl = (k, e, t) => e * e * 0.8 * Math.sin(t * 2.2 + FL[k]) * floatAmt(t);
const layerY = (k, t) => OFF[k] * layerE(k, t) + gapE(GAP, k, t) + fl(k, layerE(k, t), t);
const diveFade = t => seg(t, T.dive, T.dive + 1) * (1 - seg(t, T.diveOut, T.diveOut + .8));

// ---------- camera: eye/target keys ----------
const keys = CAM.map(k => {
  const [t, mode] = k; let eye, tgt, fov, shift;
  if (mode === 'o') {
    const [, , az, el, dist, tg, f, s] = k; const A = az * Math.PI / 180, E = el * Math.PI / 180;
    tgt = new THREE.Vector3(...tg); eye = tgt.clone().add(new THREE.Vector3(dist * Math.cos(E) * Math.sin(A), dist * Math.sin(E), dist * Math.cos(E) * Math.cos(A))); fov = f; shift = s;
  } else { const [, , e, tg, f, s] = k; eye = new THREE.Vector3(...e); tgt = new THREE.Vector3(...tg); fov = f; shift = s; }
  return { t, v: [eye.x, eye.y, eye.z, tgt.x, tgt.y, tgt.z, fov, shift] };
});
// monotone cubic per component: no overshoot, so held keys really hold
const camTrack = track(keys.map(k => [k.t, k.v]));
const camAt = t => camTrack(t);
function setCamera(t) {
  const [ex, ey, ez, tx, ty, tz, fov, shift] = camAt(t);
  camera.position.set(ex, ey, ez); camera.fov = fov; camera.lookAt(tx, ty, tz);
  camera.setViewOffset(W, H, shift, 0, W, H); camera.updateProjectionMatrix();
  const dist = Math.hypot(ex - tx, ey - ty, ez - tz);
  post.dof.focus = dist; post.dof.aper = 400; post.dof.maxCoc = 12;
  const A = Math.atan2(ex - tx, ez - tz), la = A - .9;
  key.position.set(-160 * Math.cos(la) + 60, 330, 160 * Math.sin(la) + 160); key.target.position.set(0, 40, 0);
  rim.position.set(170 * Math.sin(A + 2.6), 120, 170 * Math.cos(A + 2.6)); rim.lookAt(0, 50, 0);
  fill.position.set(170 * Math.sin(A), 60, 170 * Math.cos(A)); fill.target.position.set(0, 40, 0);
  top.position.set(0, 320, 0); top.lookAt(0, 0, 0);
  return A;
}

// ---------- events for the mixer (window.EV) ----------
const EV = [];
EV.push({ t: 0, type: 'title' });
for (const k of ['can', 'cathode', 'separator', 'anode']) EV.push({ t: UP[k], type: 'launch', layer: k });
for (const k of ['anode', 'separator', 'cathode', 'can']) EV.push({ t: DOWN[k] + DOWNDUR, type: 'land', layer: k });
EV.push({ t: T.spark, type: 'spark' }, { t: T.dive, type: 'dive' }, { t: T.diveOut, type: 'pull' }, { t: T.card, type: 'card' });
for (const [id, w] of Object.entries(TL.LBL)) {
  const t0 = Array.isArray(w) ? w[0] : w.t0;
  EV.push({ t: t0, type: id.startsWith('dim') ? 'dim' : 'label', id });
}
for (const v of TL.VO) EV.push({ t: v.t, type: 'vo', id: v.id });
EV.sort((a, b) => a.t - b.t);
window.EV = EV; window.DUR = DUR;

// ---------- frame ----------
const world = (k, x, y, z) => new THREE.Vector3(x, y + (k ? layerY(k, curT) : 0), z);
let curT = 0;
await initOverlay();
window.render = t => {
  curT = t;
  // one full turn over the film: rotation is 0 at t=0 and t=30, so the loop matches
  cell.rotation.y = TAU * t / 30;
  for (const k of TL.LAYERS) if (k !== 'base') L[k].position.y = layerY(k, t);
  // Whittingham's metal: in, flicker, dendrite spark, out
  const flick = (t > 5.5 && t < 7.5) ? 0.72 + 0.28 * Math.sin(t * 37) : 1;
  M.metal.opacity = seg(t, T.metalIn, T.metalIn + .6) * (1 - seg(t, 8.6, T.metalOut)) * flick;
  M.metal.depthWrite = M.metal.opacity > 0.02;   // a fully faded ghost must not occlude the graphite
  const sp = seg(t, T.spark - .05, T.spark + .1) * (1 - seg(t, T.spark + .35, T.spark + .6));
  M.spark.emissiveIntensity = 6 * sp;
  sparkLight.intensity = 40 * sp;
  for (const d of sparkDots) d.visible = sp > 0.02;
  // ions: fade in as the can lifts, fade out as the cell closes; brighter in the dive
  const ionVis = seg(t, 2.5, 3.5) * (1 - seg(t, 22.5, 23.5));
  M.ion.opacity = ionVis;
  M.ion.depthWrite = ionVis > 0.02;
  M.ion.emissiveIntensity = 3.0 + 1.5 * diveFade(t);
  for (const { m, ph } of ions) {
    const s = Math.sin(TAU * t / 6 + ph);
    const r = 6.2 + 0.9 * Math.sin(TAU * t / 6 + ph + 1.3);
    const a = ph + TAU * t / 15;   // one orbit per 15 s: phase matches at t=0 and t=30
    m.position.set(r * Math.cos(a), 30 + 20 * s, r * Math.sin(a));
  }
  // the dive sees through the outer sheets to the ions (x-ray moment): faded
  // walls must also stop writing depth, or the ions stay hidden behind them
  const df = diveFade(t);
  M.separator.opacity = 1 - 0.7 * df; M.separator.depthWrite = df < 0.01;
  M.cathode.opacity = 1 - 0.7 * df; M.cathode.depthWrite = df < 0.01;
  const A = setCamera(t);
  // label anchors on the camera-right edge of each layer
  const aa = A + 0.55;
  for (const k of TL.LAYERS) {
    anchors[k].position.set(ANCHOR_R[k] * Math.sin(aa), ANCHOR_Y[k] + (k === 'base' ? 0 : layerY(k, t)), ANCHOR_R[k] * Math.cos(aa));
  }
  anchors.ions.position.copy(ions[0].m.position);
  post.composer.render();
  drawOverlay(t, camera, { world, anchors, W, H });
};
window.TEXTS = () => overlayTexts();
window.DBG = t => ({ cam: camAt(t).map(v => +v.toFixed(1)), can: +layerY('can', t).toFixed(1), cathode: +layerY('cathode', t).toFixed(1), sep: +layerY('separator', t).toFixed(1) });
await document.fonts.ready;
window.SUBCHECK = subcheck();
window.render(Number(Q.get('t') || 0));
window.READY = true;
