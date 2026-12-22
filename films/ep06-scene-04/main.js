// Exploded Teardown · films/ep06-scene-04/ ("Three Layers, All Failed", 80.000 s, 1920x1080, 24 fps)
// Bright studio WebGL2 PBR teardown (AO + DoF + emitter bloom) of the SeaTrac SP-48 and Prestige 450 Flybridge.
// NO burned-in bottom captions (external ep06-scene-04.srt only). Minimum label font size: 36 px at 1080p.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { track } from '/core/lib.js';
import { DUR as FILM, T, clamp, seg, ss, eo, ei, eio, lerp } from './src/timeline.js';
import { V3, MAT, USV, buildUSV, buildYacht } from './models.js';
import { makeStudioPost, makeStudioBackdropTex } from './post_studio.js';

const Q = new URLSearchParams(location.search);
const FROM = +(Q.get('from') ?? 0), TO = +(Q.get('to') ?? FILM);
const NOGL = Q.get('nogl') === '1';
const PX = 1920, PY = 1080;

const INK = '#1d2126', ACC = '#ff5a1f', WHITE = '#ffffff';
const SANS = '"Plex Sans", sans-serif', MONO = '"Plex Mono", monospace';

const loadImg = u => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = u; });
const [fig07, fig06] = await Promise.all([loadImg('assets/fig07_pod_damage.png'), loadImg('assets/fig06_usv_damage.png')]);

// ---------------- renderer / studio scene / post ----------------
const canvas = document.getElementById('gl');
let renderer = null, post = null;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, PX / PY, 0.35, 320);

if (!NOGL) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(PX, PY, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.background = makeStudioBackdropTex();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.72;
  post = makeStudioPost(renderer, scene, camera, PX, PY, { samples: 2, aoAmt: 0.38 });
}

// Bright high-contrast studio lighting rig (warm key, cool camera-tracking rim, crisp top fill, soft shadow floor)
const key = new THREE.DirectionalLight('#fff4e6', 2.15);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 160 });
key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
scene.add(key, key.target);
const rim = new THREE.DirectionalLight('#cfe0ff', 1.45); scene.add(rim, rim.target);
const fill = new THREE.HemisphereLight('#ffffff', '#bdb7ac', 0.92); scene.add(fill);
const front = new THREE.DirectionalLight('#fffdf9', 0.32); scene.add(front, front.target);

// Invisible floor catching soft grounded shadows (depthWrite=false prevents horizon AO/DoF band!)
const FLOOR_Y = -5.6;
const floorMat = new THREE.ShadowMaterial({ color: '#2b3038', opacity: 0.20 });
floorMat.depthWrite = false;
const floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), floorMat);
floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR_Y; floor.receiveShadow = true;
scene.add(floor);

const usv = buildUSV();
const yacht = buildYacht();
scene.add(usv.root, yacht.root);
const P = usv.byName;

// Base placement of the yacht for the electronics & radar arch shots
const YBASE = V3(31, 0, -9);

// ---------------- deterministic scene state ----------------
const flo = (t, ph) => Math.sin(t * 1.25 + ph) * 0.03;
function usvExplode(t) {
  const open = k => eio(seg(t, T.lift0 + k * 0.18, T.lift1 + k * 0.18));
  const shut = k => eio(seg(t, T.close0 + k * 0.18, T.close0 + 0.95 + k * 0.18));
  return {
    mast: open(0) * (1 - shut(2)),
    deck: open(1) * (1 - shut(1)),
    internals: open(1) * (1 - shut(1)) * 0.35,
    motor: open(2) * (1 - shut(0)),
  };
}
const splitK = t => eo(seg(t, T.impact, T.impact + 0.95));
const still = t => (t > 11.4 && t < 17.8) || (t > 48.8 && t < 58.2) ? 0 : 1;

function setScene(t) {
  const E = usvExplode(t), sk = splitK(t), fl = still(t);
  const aisK = eo(seg(t, T.aisOut0, T.aisOut1)) * (1 - eio(seg(t, T.close0, T.close0 + 0.95)));
  const lidK = eo(seg(t, T.aisLid0, T.aisLid1)) * (1 - eio(seg(t, T.close0, T.close0 + 0.85)));
  const motK = eo(seg(t, T.motorOut0, T.motorOut1)) * (1 - eio(seg(t, T.close0, T.close0 + 0.85)));

  // Expose fracture bulkheads & severed cables only once the hull begins splitting
  for (const fg of usv.fractureGroups) fg.visible = sk > 0.005;

  for (const g of usv.parts) {
    const { half, layer } = g.userData;
    let y = 0, x = 0, z = 0;
    if (layer === 'internals') y = 0.55 * E.internals + flo(t, 0.5) * E.internals * fl;
    if (layer === 'deck')      y = 2.05 * E.deck + flo(t, 1.0) * E.deck * fl;
    if (layer === 'mast')      y = 3.65 * E.mast + flo(t, 2.0) * E.mast * fl;
    if (layer === 'motor')     y = -1.75 * E.motor - 1.25 * motK + flo(t, 3.0) * E.motor * fl;
    if (layer === 'ais' || layer === 'aisLid') {
      const b = g.userData.base;
      x = b.x - 0.15 * aisK;
      y = b.y + 3.65 * E.mast + 1.55 * aisK + (layer === 'aisLid' ? 0.68 * lidK : 0) + flo(t, 4.0) * E.mast * fl;
      z = b.z + 2.45 * aisK;
    }
    g.position.set(x, y, z);
    g.rotation.set(0, 0, 0);
    if (layer === 'ais' || layer === 'aisLid') {
      g.rotation.y = -0.35 * aisK;
      g.rotation.x = 0.28 * aisK; // tilted gently toward camera so PCB traces & SMD parts catch studio key light
    }
    // Split hull cleanly into 2 pieces along x = USV.SPLIT (+0.4 ft)
    if (sk > 0) {
      const s = half === 'F' ? -1 : 1;
      g.position.x += s * 1.95 * sk;
      g.position.z += (half === 'F' ? 1.55 : 0.95) * sk;
      g.position.y -= 0.22 * sk;
      const ang = s * -0.18 * sk, piv = V3(USV.SPLIT, 0, 0);
      const rel = g.position.clone().sub(piv);
      g.rotation.y += ang;
      g.rotation.z = s * 0.055 * sk;
      rel.applyAxisAngle(V3(0, 1, 0), ang);
      g.position.copy(piv.add(rel));
    }
  }

  // AIS TX green emitter LED pulses brightly (> bloom threshold 2.05) while broadcasting
  const pulse = t > T.rings0 - 0.2 && t < T.rings1 ? Math.pow(Math.max(0, Math.sin((t - T.rings0) * Math.PI / 0.85)), 2) : 0;
  MAT.aisLed.emissiveIntensity = t > T.rings0 - 0.2 && t < T.rings1 ? 1.9 + 2.4 * pulse : 0.0;

  // Gentle flag flutter during non-macro holds
  const fg = P.mast.children.find(c => c.geometry && c.geometry.type === 'PlaneGeometry');
  if (fg) fg.rotation.y = Math.sin(t * 2.2) * 0.11 * fl;

  // ---- Prestige 450 Flybridge ----
  const Y = yacht;
  const collide = t >= T.close0;
  Y.root.visible = (t >= T.truck0 - 1.2 && t <= T.back1 + 0.6) || (collide && t < T.fig07);

  if (!collide) {
    Y.root.position.copy(YBASE);
    Y.root.rotation.set(0, 0, 0);
    Y.hull.position.set(0, 0, 0);
    Y.pods.position.set(0, -1.2, 0);
  } else {
    // Rotate +90° around Y: local (x, y, z) -> world (+z, y, -x).
    // Putting root.x = -3.0 puts the STARBOARD pod (local z=+3.4) dead-on at x = +0.40 = USV.SPLIT!
    // Putting root.y = +4.45 places the pod torpedo center (local y=-2.1-2.35=-4.45) at world y = 0.0 (mid-hull)!
    // Lifting Y.hull to +5.4 places yacht keel bottom at y = 7.05 ft (clear above SP-48's 5.1 ft antennas).
    // Front bronze blade tip (local x = 8.0 - 2.2 = +5.8) sits at world z = root.z - 5.8.
    // Contact with USV near edge (z = -2.30) occurs at root.z = +3.50.
    let rz;
    if (t < 62.1) {
      rz = lerp(-10.0, -3.2, eio(seg(t, T.podsIn0, 62.1)));
    } else if (t < T.impact) {
      rz = lerp(-3.2, 3.50, seg(t, 62.1, T.impact));
    } else {
      rz = 3.50 + 1.45 * eo(seg(t, T.impact, T.impact + 0.95));
    }
    Y.root.position.set(-3.0, 4.45, rz);
    Y.root.rotation.set(0, Math.PI / 2, 0);
    Y.hull.position.set(0, 5.4, 0);
    Y.pods.position.set(0, 0, 0);
  }

  // Helm electronics explode up cleanly from dark dashboard
  const hk = eo(seg(t, T.helmOut0, T.helmOut1));
  const hb = Y.helm.userData.base;
  for (const c of Y.helm.children) {
    const b = hb[c.name];
    const lift = c.name === 'plotter' ? 2.15 : c.name === 'vhf' ? 1.55 : 1.75;
    c.position.set(b.x, b.y + lift * hk + flo(t, c.name.length) * hk, b.z);
    c.rotation.set(0, -0.22 * hk, 0);
  }

  // Radar arch hinges down 62 deg aft (-1.08 rad around z) — rests cleanly ABOVE the dark flybridge sole!
  const hg = eio(seg(t, T.hinge0, T.hinge1));
  Y.arch.rotation.z = t < T.hinge0 ? 0 : -1.08 * hg;

  // Counter-rotating forward-facing bronze propellers spin vigorously during reveal & impact
  const spin = collide && t < T.impact + 0.45 ? (t - T.close0) * 15.0 : 0.4;
  for (const p of Y.podList) p.userData.props.forEach((pg, i) => { pg.rotation.x = (i ? -1 : 1) * spin; });
}

// ---------------- monotone cubic camera track (zero overshoot on held macros) ----------------
const CAM = track([
  // S1: Bright studio full low 3/4 bow orbit
  [0.00,  [-14.8, 3.3, 13.8,  0.2, 1.0,  0.0, 33]],
  [4.15,  [-11.8, 5.4, 17.6,  0.2, 1.6,  0.0, 33]],
  // S2: Wide 3/4 high — 3 layers + internal bay visible
  [6.90,  [-5.8, 10.6, 23.2,  0.6, 2.2,  0.0, 35]],
  [11.00, [-3.0, 11.2, 23.8,  0.4, 2.5,  0.0, 35]],
  // S3: Rise to mast — AIS transponder + lid + PCB framed LEFT, label 01 cleanly RIGHT!
  [12.80, [-7.2,  7.7,  7.6, -4.3, 5.9,  1.6, 33]],
  [17.60, [-6.6,  7.8,  8.3, -4.2, 6.0,  1.6, 33]],
  // S4: Fast truck right following AIS rings across studio to Prestige 450 helm pod
  [19.80, [ 5.5, 16.5, 36.5, 14.0, 7.2, -5.0, 37]],
  [21.50, [11.5, 16.8, 28.0, 22.0, 9.2, -7.2, 36]],
  [23.80, [18.5, 16.6,  8.8, 30.8, 11.8, -8.5, 35]],
  [27.80, [19.4, 16.8,  8.2, 31.4, 11.8, -8.5, 35]],
  // S5: Slow push on titanium-grey radar arch & dark-collared radome hinging down cleanly above deck
  [29.40, [28.4, 16.2,  8.6, 41.2, 11.4, -9.0, 35]],
  [34.60, [29.2, 15.6,  8.0, 41.8, 10.9, -9.0, 35]],
  // S6: Orbit back to SP-48 mast — ghost radar sweep + octahedral reflector ghost
  [37.50, [-13.2, 7.4, 11.8, -4.0, 4.1,  0.4, 35]],
  [46.30, [-12.6, 7.6, 12.8, -3.9, 4.0,  0.4, 35]],
  // S7: Dive to stern 1,000 W motor -> tilt up cleanly to Rule 33 horn ghost
  [48.30, [-8.5,  6.4, 15.5, -1.5, 2.2,  0.0, 35]],
  [50.10, [13.8,  1.2,  9.2,  5.8, -1.7, 0.0, 34]],
  [52.40, [14.2,  1.4,  9.8,  5.8, -1.6, 0.0, 34]],
  [53.40, [11.5,  6.0, 18.2, -0.2,  1.8, 0.0, 37]],
  [57.80, [11.8,  6.1, 18.6, -0.2,  1.9, 0.0, 37]],
  // S8: Low 3/4 front-quarter reveal FROM OPEN -Z SPACE (safely outside SP-48!). Both bronze IPS 600 forward-facing pods unobstructed!
  [59.00, [11.8,  1.8, -6.4, -1.6,  0.4, -15.5, 38]],
  [61.60, [10.8,  1.6, -5.8, -1.2,  0.2, -13.0, 38]],
  // S9: Grazing waterline macro FROM -Z SIDE watching starboard bronze blades split the yellow SP-48 hull!
  [62.95, [ 7.6,  1.8, -6.4,  0.3,  0.1,  0.0, 38]],
  [63.80, [ 9.4,  2.5, -7.4,  0.4,  0.1,  0.4, 38]],
  [66.85, [11.5,  4.8, -8.5,  0.4, -0.1,  1.0, 36]],
  [80.00, [11.5,  4.8, -8.5,  0.4, -0.1,  1.0, 36]],
]);

const tgt = V3(0, 0, 0);
function camAt(t) {
  const c = CAM(t);
  camera.position.set(c[0], c[1], c[2]);
  tgt.set(c[3], c[4], c[5]);
  camera.fov = c[6];
  camera.lookAt(tgt);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  if (post) {
    post.dof.focus = camera.position.distanceTo(tgt);
    post.dof.aper = t > 12.0 && t < 17.8 ? 24.0 : 18.0;
    post.dof.maxCoc = t > 66.8 ? 0.0 : 6.0;
  }
  const dir = camera.position.clone().sub(tgt).setY(0).normalize();
  const side = V3(-dir.z, 0, dir.x);
  key.position.copy(tgt).addScaledVector(dir, 26).addScaledVector(side, -24).add(V3(0, 48, 0));
  key.target.position.copy(tgt);
  rim.position.copy(tgt).addScaledVector(dir, -36).add(V3(0, 16, 0));
  rim.target.position.copy(tgt);
  front.position.copy(camera.position).add(V3(0, 5, 0));
  front.target.position.copy(tgt);
  key.shadow.camera.updateProjectionMatrix();
}

const _v = new THREE.Vector3();
function proj(p) {
  _v.copy(p).project(camera);
  return [(_v.x * 0.5 + 0.5) * PX, (-_v.y * 0.5 + 0.5) * PY, _v.z];
}
const wpos = (g, local = V3(0, 0, 0)) => { g.updateMatrixWorld(true); return local.clone().applyMatrix4(g.matrixWorld); };

// ---------------- 2D studio overlay ----------------
const bg = document.getElementById('bg').getContext('2d');
const ov = document.getElementById('ov').getContext('2d');
let CAPTURE = null;
let performanceT = 0;

function drawBG(ctx) {
  const g = ctx.createRadialGradient(PX * 0.5, PY * 0.42, 80, PX * 0.5, PY * 0.55, PX * 0.72);
  g.addColorStop(0, '#f5f4f0'); g.addColorStop(0.55, '#e2e5ea'); g.addColorStop(1, '#c3c8d1');
  ctx.fillStyle = g; ctx.fillRect(0, 0, PX, PY);
}
function rrect(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
const winA = (t, w, fi = 0.30, fo = 0.25) => Math.min(seg(t, w[0], w[0] + fi), 1 - seg(t, w[1] - fo, w[1]));

function label(c, t, o) {
  const a = winA(t, o.w);
  if (a <= 0) return;
  const nameF = `${o.nameBold ? 700 : 600} ${o.nameSize || 42}px ${o.mono ? MONO : SANS}`;
  const specF = `500 ${o.specSize || 36}px ${MONO}`;
  c.save();
  c.font = nameF; const wn = c.measureText(o.name).width;
  c.font = specF; const wsp = o.spec ? c.measureText(o.spec).width : 0;
  const idxW = o.idx ? 72 : 0;
  const w = Math.max(wn, wsp) + idxW + 56, h = o.spec ? 132 : 84;
  const x = o.align === 'right' ? o.x - w : o.x, y = o.y;
  const slide = (1 - eo(seg(t, o.w[0], o.w[0] + 0.42))) * 10;

  if (o.anchor) {
    const p = proj(o.anchor);
    if (p[2] < 1) {
      const lk = eo(seg(t, o.w[0], o.w[0] + 0.32));
      const ex = p[0] > x + w / 2 ? x + w : x, ey = y + h / 2;
      c.globalAlpha = a;
      c.strokeStyle = o.fail ? ACC : INK; c.lineWidth = 3;
      c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(lerp(p[0], ex, lk), lerp(p[1], ey, lk)); c.stroke();
      c.fillStyle = WHITE; c.beginPath(); c.arc(p[0], p[1], 9, 0, Math.PI * 2); c.fill();
      c.fillStyle = o.fail ? ACC : INK; c.beginPath(); c.arc(p[0], p[1], 6, 0, Math.PI * 2); c.fill();
    }
  }
  const sx = x + (o.align === 'right' ? -slide : slide);
  c.globalAlpha = a * 0.94;
  c.shadowColor = 'rgba(20,24,30,0.28)'; c.shadowBlur = 18; c.shadowOffsetY = 6;
  c.fillStyle = INK; rrect(c, sx, y, w, h, 10); c.fill();
  c.shadowColor = 'transparent';
  c.globalAlpha = a;
  if (o.fail) { c.fillStyle = ACC; c.fillRect(sx, y, 8, h); }
  c.textBaseline = 'alphabetic';
  if (o.idx) { c.font = `600 40px ${MONO}`; c.fillStyle = ACC; c.fillText(o.idx, sx + 28, y + 56); }
  c.font = nameF; c.fillStyle = WHITE; c.fillText(o.name, sx + 28 + idxW, y + 56);
  if (o.spec) { c.font = specF; c.fillStyle = o.fail ? '#ffb08f' : 'rgba(255,255,255,0.78)'; c.fillText(o.spec, sx + 28 + idxW, y + 108); }
  c.restore();
  if (CAPTURE && a > 0.5) {
    CAPTURE.push({ id: o.id, text: o.name, x0: sx, y0: y, x1: sx + w, y1: y + 60 });
    if (o.spec) CAPTURE.push({ id: o.id + '_s', text: o.spec, x0: sx, y0: y + 70, x1: sx + w, y1: y + h });
  }
}

// Single-line verified badge plate (strictly >= 36 px)
function badge(c, t, o) {
  const a = winA(t, o.w);
  if (a <= 0) return;
  const f = `${o.bold ? 700 : 600} ${o.size || 40}px ${o.mono ? MONO : SANS}`;
  c.save(); c.font = f;
  const idxW = o.idx ? 72 : 0;
  const w = c.measureText(o.text).width + idxW + 60, h = (o.size || 40) + 42;
  const x = o.align === 'center' ? o.x - w / 2 : o.align === 'right' ? o.x - w : o.x;
  if (o.anchor) {
    const p = proj(o.anchor);
    if (p[2] < 1) {
      const lk = eo(seg(t, o.w[0], o.w[0] + 0.32));
      const ex = p[0] > x + w / 2 ? x + w : x, ey = o.y + h / 2;
      c.globalAlpha = a; c.strokeStyle = o.fail ? ACC : INK; c.lineWidth = 3;
      c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(lerp(p[0], ex, lk), lerp(p[1], ey, lk)); c.stroke();
      c.fillStyle = WHITE; c.beginPath(); c.arc(p[0], p[1], 9, 0, Math.PI * 2); c.fill();
      c.fillStyle = o.fail ? ACC : INK; c.beginPath(); c.arc(p[0], p[1], 6, 0, Math.PI * 2); c.fill();
    }
  }
  c.globalAlpha = a * 0.95; c.fillStyle = o.light ? WHITE : INK;
  c.shadowColor = 'rgba(20,24,30,0.26)'; c.shadowBlur = 16; c.shadowOffsetY = 5;
  rrect(c, x, o.y, w, h, 10); c.fill(); c.shadowColor = 'transparent';
  if (o.fail) { c.fillStyle = ACC; c.fillRect(x, o.y, 9, h); }
  c.globalAlpha = a; c.textBaseline = 'middle';
  if (o.idx) { c.font = `600 40px ${MONO}`; c.fillStyle = ACC; c.fillText(o.idx, x + 28, o.y + h / 2 + 2); }
  c.font = f; c.fillStyle = o.light ? INK : WHITE;
  c.fillText(o.text, x + 30 + idxW, o.y + h / 2 + 2);
  c.restore();
  if (CAPTURE && a > 0.5) CAPTURE.push({ id: o.id, text: o.text, x0: x, y0: o.y, x1: x + w, y1: o.y + h, pass: o.pass });
}

// Dashed 3D box ghost
function ghostBox(c, center, size, a, rotY = 0) {
  if (a <= 0) return;
  const [sx, sy, sz] = size.map(v => v / 2), pts = [];
  for (const dx of [-1, 1]) for (const dy of [-1, 1]) for (const dz of [-1, 1]) {
    pts.push(proj(V3(dx * sx, dy * sy, dz * sz).applyAxisAngle(V3(0, 1, 0), rotY).add(center)));
  }
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  c.save(); c.globalAlpha = a; c.strokeStyle = ACC; c.lineWidth = 4; c.setLineDash([14, 10]);
  c.lineDashOffset = -performanceT * 28;
  c.beginPath(); for (const [i, j] of E) { c.moveTo(pts[i][0], pts[i][1]); c.lineTo(pts[j][0], pts[j][1]); } c.stroke();
  c.restore();
}

// Dashed 3D octahedral corner radar reflector ghost (3 orthogonal diamond plates)
function ghostOctahedron(c, center, r, a) {
  if (a <= 0) return;
  const planes = [
    [[ r, 0, 0], [0,  r, 0], [-r, 0, 0], [0, -r, 0]],
    [[ r, 0, 0], [0, 0,  r], [-r, 0, 0], [0, 0, -r]],
    [[0,  r, 0], [0, 0,  r], [0, -r, 0], [0, 0, -r]],
  ];
  c.save(); c.globalAlpha = a; c.strokeStyle = ACC; c.lineWidth = 4; c.setLineDash([12, 9]);
  c.lineDashOffset = -performanceT * 24;
  for (const pl of planes) {
    c.beginPath();
    pl.forEach((v, i) => {
      const p = proj(V3(v[0], v[1], v[2]).add(center));
      i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]);
    });
    c.closePath(); c.stroke();
  }
  c.restore();
}

// Projected dashed vertical guide pins for exploded AIS lid & yacht IPS pods
function guidePins(c, pairs, a) {
  if (a <= 0) return;
  c.save(); c.globalAlpha = a * 0.65; c.strokeStyle = INK; c.lineWidth = 2.5; c.setLineDash([9, 8]);
  for (const [p0, p1] of pairs) {
    const a0 = proj(p0), a1 = proj(p1);
    if (a0[2] < 1 && a1[2] < 1) { c.beginPath(); c.moveTo(a0[0], a0[1]); c.lineTo(a1[0], a1[1]); c.stroke(); }
  }
  c.restore();
}

// AIS RF broadcast rings expanding horizontally from transponder PCB
function rings(c, t) {
  if (t < T.rings0 || t > T.rings1) return;
  const src = wpos(P.ais, V3(0, 0.25, 0));
  const fadeAll = Math.min(seg(t, T.rings0, T.rings0 + 0.4), 1 - seg(t, T.rings1 - 0.8, T.rings1));
  for (let k = 0; k < 16; k++) {
    const age = t - (T.rings0 + k * 0.85);
    if (age < 0 || age > 3.6) continue;
    const r = 0.85 + age * 12.5, a = (1 - age / 3.6) * fadeAll;
    c.save(); c.strokeStyle = `rgba(29,33,38,${0.62 * a})`; c.lineWidth = 3.2;
    c.beginPath();
    let started = false;
    for (let i = 0; i <= 72; i++) {
      const th = i / 72 * Math.PI * 2;
      const p = proj(V3(src.x + Math.cos(th) * r, src.y, src.z + Math.sin(th) * r));
      if (p[2] > 1) { started = false; continue; }
      if (!started) { c.moveTo(p[0], p[1]); started = true; } else c.lineTo(p[0], p[1]);
    }
    c.stroke(); c.restore();
  }
}

// Radar arch hinge-down rotation arc
function hingeArc(c, t) {
  const a = winA(t, [T.hinge0 - 0.1, T.radarLbl[1]], 0.25, 0.35);
  if (a <= 0) return;
  const piv = V3(YBASE.x + 9.4, 8.95, YBASE.z + 4.6), R = 3.9;
  const hg = eio(seg(t, T.hinge0, T.hinge1));
  c.save(); c.globalAlpha = a; c.strokeStyle = ACC; c.lineWidth = 4.5; c.setLineDash([12, 9]);
  c.beginPath();
  for (let i = 0; i <= 24; i++) {
    const ang = -1.08 * hg * (i / 24);
    const p = proj(V3(piv.x - Math.sin(ang) * R, piv.y + Math.cos(ang) * R, piv.z));
    i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]);
  }
  c.stroke(); c.restore();
}

// Three layer tags on exploded SP-48, struck with accent at "all three failed at once"
function layerTags(c, t) {
  const tags = [
    ['ELECTRONICS', wpos(P.mast, V3(-4.7, 3.2, 0)), 255],
    ['SIGHT',       wpos(P.deckF, V3(-2.0, 1.3, 1.1)), 450],
    ['SOUND',       wpos(P.motor, V3(6.2, -1.14, 0)), 645],
  ];
  if (winA(t, T.tags) <= 0) return;
  tags.forEach(([name, anchor, y], i) => {
    const w = [T.tags[0] + i * 0.2, T.tags[1]];
    label(c, t, { id: 'tag' + i, idx: '0' + (i + 1), name, x: 1410, y, w, anchor, fail: t > T.strike + i * 0.14 });
    const sk = eo(seg(t, T.strike + i * 0.14, T.strike + i * 0.14 + 0.32)) * winA(t, w);
    if (sk > 0) {
      c.save(); c.font = `600 42px ${SANS}`; const wn = c.measureText(name).width;
      c.strokeStyle = ACC; c.lineWidth = 6; c.beginPath();
      const x0 = 1410 + 28 + 72 - 6, yy = y + 42;
      c.moveTo(x0, yy); c.lineTo(x0 + (wn + 12) * sk, yy); c.stroke(); c.restore();
    }
  });
}

// Hypothetical dashed radar sweep from yacht toward SP-48
function sweep(c, t) {
  const a = winA(t, T.sweep, 0.35, 0.45);
  if (a <= 0) return;
  const o = V3(YBASE.x + 9.0, 12.2, YBASE.z), ang0 = Math.atan2(-o.z, -4.7 - o.x);
  const swing = Math.sin((t - T.sweep[0]) * 1.8) * 0.18, r = 52;
  const po = proj(V3(o.x, 1.4, o.z)), pts = [];
  for (let i = 0; i <= 24; i++) {
    const th = ang0 - 0.16 + swing + 0.32 * i / 24;
    pts.push(proj(V3(o.x + Math.cos(th) * r, 1.4, o.z + Math.sin(th) * r)));
  }
  c.save(); c.globalAlpha = a;
  c.fillStyle = 'rgba(29,33,38,0.10)'; c.strokeStyle = 'rgba(29,33,38,0.58)'; c.lineWidth = 3; c.setLineDash([12, 10]);
  c.beginPath(); c.moveTo(po[0], po[1]); pts.forEach(p => c.lineTo(p[0], p[1])); c.closePath(); c.fill(); c.stroke();
  c.restore();
}

function query(c, t) {
  const a = winA(t, T.query, 0.3, 0.35);
  if (a <= 0) return;
  const p = proj(wpos(P.mast, V3(-4.7, 3.6, 0)));
  const pulse = 1 + 0.07 * Math.sin((t - T.query[0]) * 5.5);
  c.save(); c.globalAlpha = a * (0.62 + 0.38 * Math.abs(Math.sin((t - T.query[0]) * 2.2)));
  c.strokeStyle = INK; c.lineWidth = 4; c.setLineDash([10, 8]);
  c.beginPath(); c.arc(p[0] - 155, p[1] - 10, 52 * pulse, 0, Math.PI * 2); c.stroke();
  c.setLineDash([]); c.fillStyle = INK; c.font = `700 64px ${SANS}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('?', p[0] - 155, p[1] - 6);
  c.restore();
  if (CAPTURE && a > 0.5) CAPTURE.push({ id: 'query', text: '?', x0: p[0] - 205, y0: p[1] - 60, x1: p[0] - 105, y1: p[1] + 40, pass: true });
}

function flatLine(c, t) {
  const a = winA(t, T.flat, 0.35, 0.25);
  if (a <= 0) return;
  const x0 = 1160, x1 = 1790, y = 875;
  const amp = 26 * (1 - eo(seg(t, T.flat[0] + 0.2, T.flat[0] + 1.4)));
  c.save(); c.globalAlpha = a;
  c.fillStyle = 'rgba(29,33,38,0.94)'; rrect(c, x0 - 30, y - 92, x1 - x0 + 60, 166, 10); c.fill();
  c.fillStyle = ACC; c.fillRect(x0 - 30, y - 92, 8, 166);
  c.font = `600 36px ${MONO}`; c.fillStyle = 'rgba(255,255,255,0.82)'; c.textBaseline = 'alphabetic';
  c.fillText('ACOUSTIC OUTPUT', x0 + 4, y - 42);
  c.strokeStyle = ACC; c.lineWidth = 5; c.beginPath();
  for (let i = 0; i <= 200; i++) {
    const x = lerp(x0, x1, i / 200);
    const yy = y + 12 + amp * Math.sin(i * 0.55 + t * 9) * Math.sin(i / 200 * Math.PI);
    i ? c.lineTo(x, yy) : c.moveTo(x, yy);
  }
  c.stroke(); c.restore();
  if (CAPTURE && a > 0.5) CAPTURE.push({ id: 'acoust', text: 'ACOUSTIC OUTPUT', x0: x0, y0: y - 78, x1: x0 + 360, y1: y - 34 });
}

function splitMark(c, t) {
  const a = winA(t, [T.podsIn0 + 1.8, T.impact + 0.3], 0.35, 0.2);
  if (a <= 0) return;
  const top = proj(wpos(P.deckF, V3(USV.SPLIT, 1.35, -2.35))), bot = proj(wpos(P.hullF, V3(USV.SPLIT, -0.65, -2.35)));
  c.save(); c.globalAlpha = a; c.strokeStyle = ACC; c.lineWidth = 5.5; c.setLineDash([14, 10]);
  c.beginPath(); c.moveTo(top[0], top[1] - 42); c.lineTo(bot[0], bot[1] + 42); c.stroke(); c.restore();
}

// ---------------- 3-Beat Collision-Free NTSB Archival Evidence Finale (66.85 -> 80.00 s) ----------------
function drawExhibitPhoto(c, img, x, y, w, h, a, zoom = 1.0) {
  if (a <= 0) return;
  c.save(); c.globalAlpha = a;
  c.shadowColor = 'rgba(20,24,30,0.30)'; c.shadowBlur = 28; c.shadowOffsetY = 10;
  c.fillStyle = WHITE; c.fillRect(x - 10, y - 10, w + 20, h + 20);
  c.shadowColor = 'transparent';
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  const zw = w * zoom, zh = h * zoom;
  c.drawImage(img, x - (zw - w) / 2, y - (zh - h) / 2, zw, zh);
  c.restore();
}

function evidence(c, t) {
  if (t < T.fig07) return;
  // Bright studio exhibit backdrop
  const g = c.createRadialGradient(PX / 2, PY * 0.45, 100, PX / 2, PY / 2, PX * 0.72);
  g.addColorStop(0, '#f5f4f0'); g.addColorStop(1, '#cdd2d9');
  c.fillStyle = g; c.fillRect(0, 0, PX, PY);

  // Beat A (66.85 -> 71.20): Full-width fig07_pod_damage.png
  // Beat B (71.20 -> 75.60): Full-width fig06_usv_damage.png
  // Beat C (75.60 -> 80.00): Clean 2-up studio evidence board (stacked left, breakdown plates right)
  const kB = eio(seg(t, T.fig06, T.fig06 + 0.65));
  const kC = eio(seg(t, T.board, T.board + 0.75));
  const z7 = 1.0 + 0.03 * seg(t, T.fig07, T.fig06);
  const z6 = 1.0 + 0.03 * seg(t, T.fig06, T.board);

  // Top-left hero banner — pinned identically across all 3 beats (zero overlap with photos or captions!)
  const ta = Math.min(seg(t, T.totalLbl[0], T.totalLbl[0] + 0.28), 1);
  if (ta > 0) {
    c.save(); c.globalAlpha = ta; c.font = `700 56px ${MONO}`;
    const txt = 'TOTAL DAMAGE: $286,000';
    const tw = c.measureText(txt).width + 82, th = 92;
    const bx = 80, by = 32;
    c.shadowColor = 'rgba(20,24,30,0.32)'; c.shadowBlur = 20; c.shadowOffsetY = 6;
    c.fillStyle = INK; rrect(c, bx, by, tw, th, 10); c.fill();
    c.shadowColor = 'transparent';
    c.fillStyle = ACC; c.fillRect(bx, by, 10, th);
    c.fillStyle = WHITE; c.textBaseline = 'middle';
    c.fillText(txt, bx + 42, by + th / 2 + 2);
    c.restore();
    if (CAPTURE && ta > 0.5) CAPTURE.push({ id: 'total', text: txt, x0: bx, y0: by, x1: bx + tw, y1: by + th });
  }

  // Right-side source stamp at top-right (36 px Mono, clear of banner)
  const srcA = seg(t, T.fig07 + 0.15, T.fig07 + 0.45);
  if (srcA > 0) {
    c.save(); c.globalAlpha = srcA; c.font = `500 36px ${MONO}`;
    const sTxt = 'NTSB MIR-26-32';
    const sw = c.measureText(sTxt).width + 52, sh = 72;
    const sx = PX - 80 - sw, sy = 42;
    c.fillStyle = 'rgba(29,33,38,0.88)'; rrect(c, sx, sy, sw, sh, 8); c.fill();
    c.fillStyle = WHITE; c.textBaseline = 'middle'; c.fillText(sTxt, sx + 26, sy + sh / 2 + 2);
    c.restore();
    if (CAPTURE && srcA > 0.5) CAPTURE.push({ id: 'ntsbsrc', text: sTxt, x0: sx, y0: sy, x1: sx + sw, y1: sy + sh, pass: true });
  }

  if (kC < 0.001) {
    // Beat A -> Beat B horizontal slide (zero overlap!)
    const w7 = 1760, h7 = Math.round(w7 * fig07.height / fig07.width); // 606 px
    const w6 = 1760, h6 = Math.round(w6 * fig06.height / fig06.width); // 547 px
    const x7 = 80 - kB * 1920, y7 = 212;
    const x6 = 80 + (1 - kB) * 1920, y6 = 242;
    if (kB < 1) {
      drawExhibitPhoto(c, fig07, x7, y7, w7, h7, 1, z7);
      // Caption plate cleanly BELOW the photo (y = 870..948, zero collision!)
      const cap7 = 'PRESTIGE 450 POD DAMAGE · $100,000';
      c.save(); c.font = `600 40px ${MONO}`;
      const cw7 = c.measureText(cap7).width + 64, ch7 = 82;
      const cx7 = x7 + w7 - cw7, cy7 = 876;
      c.fillStyle = INK; rrect(c, cx7, cy7, cw7, ch7, 10); c.fill();
      c.fillStyle = ACC; c.fillRect(cx7, cy7, 8, ch7);
      c.fillStyle = WHITE; c.textBaseline = 'middle'; c.fillText(cap7, cx7 + 34, cy7 + ch7 / 2 + 2);
      c.restore();
      if (CAPTURE && kB < 0.1) CAPTURE.push({ id: 'cap07', text: cap7, x0: cx7, y0: cy7, x1: cx7 + cw7, y1: cy7 + ch7 });
    }
    if (kB > 0) {
      drawExhibitPhoto(c, fig06, x6, y6, w6, h6, 1, z6);
      const cap6 = 'SEATRAC SP-48 SPLIT IN TWO · $186,000';
      c.save(); c.font = `600 40px ${MONO}`;
      const cw6 = c.measureText(cap6).width + 64, ch6 = 82;
      const cx6 = x6 + w6 - cw6, cy6 = 876;
      c.fillStyle = INK; rrect(c, cx6, cy6, cw6, ch6, 10); c.fill();
      c.fillStyle = ACC; c.fillRect(cx6, cy6, 8, ch6);
      c.fillStyle = WHITE; c.textBaseline = 'middle'; c.fillText(cap6, cx6 + 34, cy6 + ch6 / 2 + 2);
      c.restore();
      if (CAPTURE && kB > 0.9) CAPTURE.push({ id: 'cap06', text: cap6, x0: cx6, y0: cy6, x1: cx6 + cw6, y1: cy6 + ch6 });
    }
  } else {
    // Beat C (75.60 -> 80.00): 2-up studio evidence board
    const wS = 1240;
    const h7S = Math.round(wS * fig07.height / fig07.width); // 427 px
    const h6S = Math.round(wS * fig06.height / fig06.width); // 385 px
    const x7 = lerp(80, 80, kC), y7 = lerp(212, 160, kC);
    const x6 = lerp(80, 80, kC), y6 = lerp(242, 628, kC);
    drawExhibitPhoto(c, fig07, x7, y7, wS, h7S, kC, 1.0);
    drawExhibitPhoto(c, fig06, x6, y6, wS, h6S, kC, 1.0);

    // Non-overlapping breakdown plates in the right column (x = 1365..1855)
    const cards = [
      { id: 'brd07', y: 270, idx: 'FIG 7', line1: 'PRESTIGE 450', line2: '$100,000 EST.' },
      { id: 'brd06', y: 720, idx: 'FIG 6', line1: 'SEATRAC SP-48', line2: '$186,000 LOSS' },
    ];
    for (const cd of cards) {
      const cw = 490, ch = 178, cx = 1365;
      c.save(); c.globalAlpha = kC;
      c.shadowColor = 'rgba(20,24,30,0.22)'; c.shadowBlur = 18; c.shadowOffsetY = 6;
      c.fillStyle = INK; rrect(c, cx, cd.y, cw, ch, 10); c.fill();
      c.shadowColor = 'transparent';
      c.fillStyle = ACC; c.fillRect(cx, cd.y, 9, ch);
      c.textBaseline = 'alphabetic';
      c.font = `600 36px ${MONO}`; c.fillStyle = ACC; c.fillText(cd.idx, cx + 32, cd.y + 52);
      c.font = `700 40px ${SANS}`; c.fillStyle = WHITE; c.fillText(cd.line1, cx + 32, cd.y + 104);
      c.font = `600 38px ${MONO}`; c.fillStyle = '#ffb08f'; c.fillText(cd.line2, cx + 32, cd.y + 154);
      c.restore();
      if (CAPTURE && kC > 0.85) {
        CAPTURE.push({ id: cd.id, text: cd.line1, x0: cx, y0: cd.y, x1: cx + cw, y1: cd.y + 112 });
        CAPTURE.push({ id: cd.id + '_v', text: cd.line2, x0: cx, y0: cd.y + 116, x1: cx + cw, y1: cd.y + ch });
      }
    }
  }
}

function overlay(t, c) {
  c.clearRect(0, 0, PX, PY);
  performanceT = t;

  if (t >= T.fig07) {
    evidence(c, t);
    return;
  }

  // ---- S1 & S2: SP-48 hero + 3 perception layers ----
  label(c, t, { id: 'usv', name: 'SEATRAC SP-48', spec: 'SCALE MODEL · 15.9 FT LOA', x: 1180, y: 120, w: T.nameUSV, anchor: wpos(P.mast, V3(-4.7, 3.5, 0)) });
  layerTags(c, t);
  badge(c, t, { id: 'date', text: 'AUGUST 10, 2024', x: 120, y: 120, w: T.date, mono: true, size: 44 });

  // ---- S3: Exploded Class B AIS transponder & lid revealing green/gold PCB ----
  rings(c, t);
  const lidK = eo(seg(t, T.aisLid0, T.aisLid1)) * (1 - eio(seg(t, T.close0, T.close0 + 0.85)));
  if (lidK > 0.04 && t > T.aisOut0 && t < T.truck0 + 0.5) {
    const pins = [[-0.45, -0.32], [0.45, -0.32], [-0.45, 0.32], [0.45, 0.32]].map(([ox, oz]) => [
      wpos(P.ais, V3(ox, 0.12, oz)),
      wpos(P.aisLid, V3(ox, 0.10, oz)),
    ]);
    guidePins(c, pins, lidK);
  }
  label(c, t, { id: 'ais', idx: '01', name: 'CLASS B AIS TRANSPONDER', spec: 'TRANSMITS GPS POSITION', x: 1030, y: 160, w: T.aisLbl, anchor: wpos(P.ais, V3(0.45, 0.08, 0.18)) });

  // ---- S4: Truck right + Prestige 450 helm electronics + empty AIS slot ----
  badge(c, t, { id: 'classA', text: 'FREIGHTERS: CLASS A RECEIVERS', x: 110, y: 115, w: T.classA, mono: true, size: 40 });
  label(c, t, { id: 'yacht', name: 'PRESTIGE 450 FLYBRIDGE', spec: 'SCALE MODEL · 45.0 FT LOA', x: 110, y: 115, w: T.yachtLbl, anchor: wpos(yacht.helm.children[0], V3(-0.95, 0.45, 0)) });
  const hk = eo(seg(t, T.helmOut0, T.helmOut1));
  const slotC = yacht.helm.userData.base.slot.clone().add(V3(0, 1.75 * hk, 0)).add(YBASE);
  if (yacht.root.visible && t < T.arch0 + 1.0 && hk > 0.05) {
    const pPins = ['plotter', 'vhf', 'radarUnit'].map(nm => {
      const b = yacht.helm.userData.base[nm].clone().add(YBASE);
      return [b.clone().add(V3(0, -0.5, 0)), wpos(yacht.helm.getObjectByName(nm), V3(0, -0.2, 0))];
    });
    guidePins(c, pPins, hk * (1 - seg(t, T.arch0, T.arch0 + 0.8)));
    ghostBox(c, slotC, [1.02, 0.46, 0.72], hk * (1 - seg(t, T.arch0, T.arch0 + 0.8)), -0.22);
  }
  // VERBATIM verified string #1 (single unbroken line!)
  badge(c, t, { id: 'slot', idx: '02', text: 'AIS CLASS B: NO RECEIVER ON YACHT', x: 1810, y: 790, align: 'right', w: T.slotLbl, anchor: slotC, fail: true, mono: true, bold: true, size: 40 });

  // ---- S5: Radar arch hinges down 82° ----
  hingeArc(c, t);
  // VERBATIM verified string #2
  badge(c, t, { id: 'radar', idx: '03', text: 'YACHT RADAR: HINGED DOWN', x: 1800, y: 180, align: 'right', w: T.radarLbl, anchor: wpos(yacht.arch, V3(0.75, 4.45, 0)), fail: true, mono: true, bold: true, size: 42 });

  // ---- S6: Hypothetical sweep + octahedral corner reflector ghost + "?" ----
  sweep(c, t);
  badge(c, t, { id: 'ifspin', text: 'IF RADAR WERE SPINNING', x: 110, y: 115, w: T.sweepLbl, mono: true, size: 40, light: true });
  const reflC = wpos(P.mast, V3(-4.72, 2.35, 0));
  ghostOctahedron(c, reflC, 0.88, winA(t, [T.reflLbl[0] - 0.2, T.reflLbl[1] + 0.2]));
  // VERBATIM verified string #3
  badge(c, t, { id: 'refl', idx: '04', text: 'RADAR REFLECTOR: NONE INSTALLED', x: 1810, y: 580, align: 'right', w: T.reflLbl, anchor: reflC, fail: true, mono: true, bold: true, size: 40 });
  query(c, t);

  // ---- S7: Silent 1,000 W motor + flatline + missing Rule 33 horn ----
  label(c, t, { id: 'motor', idx: '05', name: '1,000 W ELECTRIC MOTOR', spec: 'BRUSHLESS · MINIMAL NOISE', x: 120, y: 650, w: T.motorLbl, anchor: wpos(P.motor, V3(6.1, -1.14, 0.2)) });
  flatLine(c, t);
  const hornC = wpos(P.mast, V3(-4.7, 2.0, 0.55));
  ghostBox(c, hornC, [0.76, 0.48, 0.48], winA(t, [T.hornLbl[0] - 0.2, T.hornLbl[1]]), 0);
  // VERBATIM verified string #4
  badge(c, t, { id: 'horn', idx: '06', text: 'SOUND SIGNAL: NONE (RULE 33)', x: 1810, y: 150, align: 'right', w: T.hornLbl, anchor: hornC, fail: true, mono: true, bold: true, size: 40 });

  // ---- S8 & S9: Twin Volvo Penta IPS 600 forward-facing bronze pods reveal + hull split ----
  if (t >= T.close0 && yacht.root.visible) {
    const pGuides = yacht.podList.map(p => [wpos(p, V3(0, 0.1, 0)), wpos(p, V3(0, 5.4, 0))]);
    guidePins(c, pGuides, seg(t, T.podsIn0, T.podsIn0 + 0.6));
  }
  splitMark(c, t);
  badge(c, t, { id: 'time', text: '7:12 PM', x: 110, y: 110, w: T.timeLbl, mono: true, bold: true, size: 62 });
  // Leader points directly at the STARBOARD pod's bronze forward-facing propellers!
  label(c, t, {
    id: 'pods',
    name: 'VOLVO PENTA IPS PODS',
    spec: 'FORWARD-FACING PROPELLERS',
    x: 1810, y: 110, align: 'right',
    w: T.podLbl,
    anchor: yacht.root.visible ? wpos(yacht.podList[1], V3(-1.95, -2.35, 0)) : null,
  });

  // Impact optical flash (bright studio white, zero black frames)
  const fl = Math.max(0, 1 - (t - T.impact) / 0.24) * (t >= T.impact ? 1 : 0);
  if (fl > 0) { c.save(); c.globalAlpha = fl * 0.60; c.fillStyle = WHITE; c.fillRect(0, 0, PX, PY); c.restore(); }
}

function frameAt(t) {
  setScene(t);
  camAt(t);
  const evid = t >= T.fig07;
  if (NOGL) {
    drawBG(bg);
  } else if (!evid) {
    post.composer.render();
  } else {
    drawBG(bg);
  }
  overlay(t, ov);
}

// ---------------- Sound events (read by mix.py via events.json) ----------------
function buildEV() {
  const ev = [
    { t: 0.0, type: 'air', d: 4.0, pan: -0.2 },
    { t: T.lift0, type: 'lift', d: 1.5, pan: -0.3 },
    { t: T.lift0 + 0.18, type: 'lift', d: 1.5, pan: 0.0 },
    { t: T.lift0 + 0.36, type: 'lift', d: 1.5, pan: 0.3 },
    { t: T.lift1 + 0.05, type: 'ring', pan: -0.2 },
    { t: T.tags[0], type: 'tick', pan: 0.5 },
    { t: T.tags[0] + 0.2, type: 'tick', pan: 0.5 },
    { t: T.tags[0] + 0.4, type: 'tick', pan: 0.5 },
    { t: T.strike, type: 'strike', pan: 0.5 },
    { t: T.strike + 0.14, type: 'strike', pan: 0.5 },
    { t: T.strike + 0.28, type: 'strike', pan: 0.5 },
    { t: T.date[0], type: 'tick', pan: -0.6 },
    { t: T.rise0, type: 'whoosh', d: 1.5, pan: -0.2 },
    { t: T.aisOut0, type: 'clack', pan: -0.3 },
    { t: T.aisLid0, type: 'clack', pan: -0.25 },
    { t: T.aisLid1 - 0.1, type: 'seat', pan: -0.25, v: 0.5 },
    { t: T.aisLbl[0], type: 'tick', pan: 0.4 },
    ...Array.from({ length: 16 }, (_, k) => ({
      t: +(T.rings0 + k * 0.85).toFixed(3),
      type: 'chirp',
      pan: -0.45 + 0.06 * k,
      v: k < 5 ? 1.0 : 0.55,
    })).filter(e => e.t < T.rings1 - 0.8),
    { t: T.truck0, type: 'whoosh', d: 2.5, pan: 0.4 },
    { t: T.classA[0], type: 'tick', pan: -0.5 },
    { t: T.helmOut0, type: 'lift', d: 1.2, pan: 0.4 },
    { t: T.helmOut1, type: 'clack', pan: 0.4 },
    { t: T.yachtLbl[0], type: 'tick', pan: -0.5 },
    { t: T.slotLbl[0], type: 'fail', pan: 0.4 },
    { t: T.arch0, type: 'whoosh', d: 1.3, pan: 0.3 },
    { t: T.hinge0, type: 'hinge', d: T.hinge1 - T.hinge0, pan: 0.35 },
    { t: T.hinge1, type: 'thud', pan: 0.35 },
    { t: T.radarLbl[0], type: 'fail', pan: 0.4 },
    { t: T.back0, type: 'whoosh', d: 2.5, pan: -0.3 },
    { t: T.sweep[0], type: 'sweep', d: T.sweep[1] - T.sweep[0], pan: 0.35, pan1: -0.35 },
    { t: T.reflLbl[0], type: 'fail', pan: 0.3 },
    { t: T.query[0], type: 'ping', pan: -0.2 },
    { t: T.dive0, type: 'whoosh', d: 2.0, pan: 0.3 },
    { t: T.motorOut0, type: 'lift', d: 1.1, pan: 0.3 },
    { t: T.motorOut1, type: 'clack', pan: 0.3 },
    { t: T.motorLbl[0], type: 'tick', pan: -0.5 },
    { t: T.motorOut1 + 0.1, type: 'hum', d: 3.4, pan: 0.3 },
    { t: T.hornLbl[0], type: 'fail', pan: 0.4 },
    { t: T.close0, type: 'close', d: 1.3, pan: 0.0 },
    { t: T.close0 + 0.95, type: 'seat', pan: 0, v: 0.65 },
    { t: T.close0 + 1.18, type: 'seat', pan: 0, v: 0.55 },
    { t: T.timeLbl[0], type: 'tick', pan: -0.6 },
    // J-cut IPS bronze propeller wash before the pods hit full frame
    { t: T.podsIn0 - 0.3, type: 'approach', d: T.impact - (T.podsIn0 - 0.3), pan: -0.4, pan1: 0.0 },
    { t: T.impact, type: 'impact', pan: 0.0 },
    { t: T.fig07, type: 'photo', pan: 0.0 },
    { t: T.totalLbl[0] + 0.05, type: 'fail', pan: -0.2 },
    { t: T.fig06, type: 'photo', pan: 0.1 },
    { t: T.board, type: 'photo', pan: 0.0 },
    { t: 75.8, type: 'air', d: 3.8, pan: 0.0 },
  ];
  return ev.filter(e => e.t >= FROM && e.t < TO).sort((a, b) => a.t - b.t).map(e => ({ ...e, t: +(e.t - FROM).toFixed(4) }));
}

window.DUR = +(TO - FROM).toFixed(4);
window.TEXTS = (t) => {
  const tn = FROM + t;
  CAPTURE = [];
  setScene(tn);
  camAt(tn);
  overlay(tn, ov);
  const r = CAPTURE;
  CAPTURE = null;
  return r;
};
window.render = (t) => frameAt(FROM + t);

await Promise.all([
  `600 42px "Plex Sans"`, `700 64px "Plex Sans"`,
  `500 36px "Plex Mono"`, `600 40px "Plex Mono"`, `700 56px "Plex Mono"`,
].map(f => document.fonts.load(f, 'SEATRAC $286,000')));
await document.fonts.ready;

window.EV = buildEV();
window.render(0);
window.READY = true;
