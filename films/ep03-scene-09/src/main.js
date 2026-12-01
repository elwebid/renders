// Episode 3, Scene 9 — The 2026 Hardware Fix (75.00 s)
// Precise-mechanism: a real mechanism in 3D, coloured like an anatomy plate.
// The demo's cel shader (flat colours, dye fronts) + outline pass; the pale
// ground #F3F0EA; no PBR, no post-processing, no shadows. Reuses Scene 4's
// plug/fuselage/stop/bolt geometry (same machine, same units: 1 unit =
// 10 mm, fuselage radius 188) re-skinned to the style's colour roles:
//   yellow = cabin pressure (energy) · green = stop pads (transmission)
//   violet = primary bolts (control) · accent = the 2 secondary devices
//   neutral = the skin and the plug (the object being acted on).
// The secondary devices are ILLUSTRATIVE (no CAD is public): two latch
// blocks with a catch lip on the upper frame, engaging a tab on the plug.
import * as THREE from 'three';
import { clamp, lerp, seg, ss, eio, eo, track } from '/core/lib.js';
import { makeOutline } from './outline-pass.js';
import { initOverlay, drawOverlay, overlayTexts, subcheck } from './overlay.js';
import * as TL from './timeline.js';

const { T, DUR, VO, CAM } = TL;
const W = 1920, H = 1080;
const Q = new URLSearchParams(location.search);
const NOGL = Q.get('nogl') === '1';   // readcheck fast path: TEXTS only, no WebGL

// ---------- palette (STYLE.md §3) ----------
const PAL = {
  paper: '#F3F0EA', neutral: '#DDD8CF', ink: '#25282D', grey: '#7A756D',
  power: '#E6B94F', trans: '#79B09F', reg: '#8A97D4', accent: '#E8472A',
  floor: '#E7E2D9',
};

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(2); renderer.setSize(W, H);
renderer.setClearColor(new THREE.Color(PAL.paper), 1);
renderer.localClippingEnabled = true;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(26, W / H, 2.5, 3000);

// ---------- cel material: soft cel + dye front (demo film.js, no cuts) ----------
// The demo's FS keeps its cut/hatching branch, but cut is always 0 here, so
// back faces just flip their normal and shade as cel. No clipping planes.
const LIGHT = new THREE.Vector3(-0.55, 1.0, 0.45).normalize();
const lightView = { value: new THREE.Vector3() };
const VS = `
  varying vec3 vN; varying vec3 vW;
  void main(){
    vN = normalize(normalMatrix * normal);
    vec4 wp = modelMatrix * vec4(position, 1.); vW = wp.xyz;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
  }`;
const FS = `
  uniform vec3 colA, colB, Ld, O; uniform float R, cut;
  varying vec3 vN; varying vec3 vW;
  vec3 cel(vec3 col, float d){
    float lit = smoothstep(0.02, 0.30, d);
    float deep = smoothstep(-0.55, -0.05, d);
    vec3 shade = col * vec3(.80, .80, .86) * mix(.90, 1., deep);
    vec3 c = mix(shade, col, lit);
    return mix(c, min(col * 1.04 + .015, vec3(1.)), smoothstep(.85, .97, d) * .6);
  }
  void main(){
    float dd = distance(vW, O);
    float k = 1. - smoothstep(R - .05, R + .05, dd);                  // inside the front: the system colour
    float rim = smoothstep(R - .55, R - .04, dd) * k;                 // a pale wet edge just behind the front
    vec3 col = mix(colA, colB, k);
    col = mix(col, min(colB * 1.10 + .10, vec3(1.)), rim * .55);
    vec3 n = normalize(vN);
    if (!gl_FrontFacing) n = -n;
    gl_FragColor = vec4(cel(col, dot(n, Ld)), 1.);
  }`;
const dyeU = {};       // per dye group: { colA, colB, O, R }
function dyeGroup(g, hexB, hexA = PAL.neutral) {
  if (!dyeU[g]) dyeU[g] = { colA: { value: new THREE.Color(hexA) }, colB: { value: new THREE.Color(hexB || hexA) }, O: { value: new THREE.Vector3() }, R: { value: -1 } };
  return dyeU[g];
}
function celMat(g, hexB, hexA) {
  const u = dyeGroup(g, hexB, hexA);
  return new THREE.ShaderMaterial({
    uniforms: { ...u, Ld: lightView, cut: { value: 0 } },
    vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide,
  });
}
const nMat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });

// ---------- model ----------
// Barrel: radius 188, axis along X. A point at angle th (0 = crown) is
// (x, 188*cos(th), -188*sin(th)) in asm-local coords. CylinderGeometry gives
// (r*sin(ph), h, r*cos(ph)); with ph = th + PI/2 and a rotateZ(PI/2) we land on
// Y = r*cos(th), Z = -r*sin(th). Cutout centre th = 0.12 (7 deg off the crown);
// the plug slides toward decreasing th ("up the skin", toward the crown).
const R = 188, CUT = { th0: -0.07, th1: 0.31, x0: -38, x1: 38 };
const SLIDE = new THREE.Vector3(0, Math.sin(0.12), Math.cos(0.12));   // up the skin
const LIFT = new THREE.Vector3(0, Math.cos(0.12), -Math.sin(0.12));    // radially out
const asm = new THREE.Group(); asm.position.y = -171; scene.add(asm); // section edges rest on the floor
const L = {}; for (const k of ['frame', 'pads', 'plug', 'bolts', 'sec']) { L[k] = new THREE.Group(); asm.add(L[k]); }
const parts = [];
function cylSeg(r, x0, x1, th0, th1) {
  const g = new THREE.CylinderGeometry(r, r, x1 - x0, 48, 1, true, th0 + Math.PI / 2, th1 - th0);
  g.rotateZ(Math.PI / 2); g.translate((x0 + x1) / 2, 0, 0); return g;
}
function flipSeg(g) {
  const ng = g.index ? g.toNonIndexed() : g;
  const p = ng.attributes.position, n = ng.attributes.normal;
  for (let i = 0; i < p.count; i += 3) {
    for (const a of [p, n]) {
      const ax = a.getX(i + 1), ay = a.getY(i + 1), az = a.getZ(i + 1);
      a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2));
      a.setXYZ(i + 2, ax, ay, az);
    }
  }
  ng.computeVertexNormals(); return ng;
}
const at = (th, r) => new THREE.Vector3(0, r * Math.cos(th), -r * Math.sin(th));
// materials, one per dye group (shared uniforms): frame/plug stay neutral,
// pads dye green, bolts dye violet, secondary devices dye accent.
const M = {
  frame: celMat('frame', PAL.neutral),
  plug: celMat('plug', PAL.neutral),
  pads: celMat('pads', PAL.trans),
  bolts: celMat('bolts', PAL.reg),
  sec: celMat('sec', PAL.accent),
};
// skin with a real cutout: main panel the long way around + two strip fillers
L.frame.add(new THREE.Mesh(cylSeg(R, -100, 100, CUT.th1, 2 * Math.PI + CUT.th0), M.frame));
L.frame.add(new THREE.Mesh(cylSeg(R, -100, CUT.x0, CUT.th0, CUT.th1), M.frame));
L.frame.add(new THREE.Mesh(cylSeg(R, CUT.x1, 100, CUT.th0, CUT.th1), M.frame));
// inner liner (flipped so the interior reads in tone)
L.frame.add(new THREE.Mesh(flipSeg(cylSeg(R - 4, -100, 100, CUT.th1, 2 * Math.PI + CUT.th0)), M.frame));
L.frame.add(new THREE.Mesh(flipSeg(cylSeg(R - 4, -100, CUT.x0, CUT.th0, CUT.th1)), M.frame));
L.frame.add(new THREE.Mesh(flipSeg(cylSeg(R - 4, CUT.x1, 100, CUT.th0, CUT.th1)), M.frame));
// frame beams around the cutout (curved strips, radius R+1)
for (const [x0, x1, th0, th1] of [[-42, 42, CUT.th1 - 0.02, CUT.th1 + 0.02], [-42, 42, CUT.th0 - 0.02, CUT.th0 + 0.02], [-42, -38, CUT.th0, CUT.th1], [38, 42, CUT.th0, CUT.th1]])
  L.frame.add(new THREE.Mesh(cylSeg(R + 1, x0, x1, th0, th1), M.frame));
// end rings + stringers
for (const x of [-100, 100]) {
  const t = new THREE.Mesh(new THREE.TorusGeometry(R, 5, 12, 72), M.frame);
  t.geometry.rotateY(Math.PI / 2); t.position.x = x; L.frame.add(t);
}
for (let k = 0; k < 12; k++) {
  const th = k * Math.PI / 6;
  if (th > CUT.th0 - 0.1 && th < CUT.th1 + 0.1) continue;
  const s = new THREE.Mesh(new THREE.BoxGeometry(200, 4, 4), M.frame);
  s.position.copy(at(th, R - 3)); s.rotation.x = -th; L.frame.add(s);
}
// register the frame meshes for the outline pass
for (const m of L.frame.children) { m.userData.nm = nMat; parts.push(m); }
// stop pads: 12, on the frame rim just OUTSIDE the plug's footprint so they
// stay visible while the plug is seated.
const PAD_POS = [];
for (const x of [-25, 0, 25]) { PAD_POS.push([x, 0.38]); PAD_POS.push([x, -0.14]); }
for (const x of [-48, 48]) for (const th of [0.0, 0.12, 0.24]) PAD_POS.push([x, th]);
PAD_POS.forEach(([x, th]) => {
  const p = new THREE.Mesh(new THREE.BoxGeometry(9, 7, 6), M.pads);
  p.position.set(x, (R - 3) * Math.cos(th), -(R - 3) * Math.sin(th)); p.rotation.x = -th; p.userData.nm = nMat; L.pads.add(p); parts.push(p);
});
// plug: slightly larger than the hole, radius R+2, with 12 stop fittings on its rim
const FIT_POS = [];
for (const x of [-25, 0, 25]) { FIT_POS.push([x, CUT.th1]); FIT_POS.push([x, CUT.th0]); }
for (const x of [CUT.x0, CUT.x1]) for (const th of [0.0, 0.12, 0.24]) FIT_POS.push([x, th]);
{
  L.plug.add(new THREE.Mesh(cylSeg(R + 2, -42, 42, -0.11, 0.35), M.plug));
  for (const [x, th] of FIT_POS) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(7, 5, 5), M.plug);
    f.position.set(x, (R + 2) * Math.cos(th), -(R + 2) * Math.sin(th)); f.rotation.x = -th; f.userData.nm = nMat; L.plug.add(f); parts.push(f);
  }
  const pg = L.plug.children[0]; pg.userData.nm = nMat; parts.push(pg);
}
// retention bolts: 2 upper guide-track (th = -0.07) + 2 lower arrestor (th = 0.31)
// They are ghosted (transparent) while missing — the cel shader is opaque, so
// the ghost is done by shrinking them to a faint outline: they fade by scaling
// to 0.01 and back (a dye-style appear, never a whole-object fade-in of the
// kind the style forbids for parts — here it is the bolts being absent).
const BOLT_POS = [];
for (const x of [-19, 19]) { BOLT_POS.push([x, CUT.th0]); BOLT_POS.push([x, CUT.th1]); }
const boltMeshes = [];
for (const [x, th] of BOLT_POS) {
  const g = new THREE.Group();
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 7, 16), M.bolts);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 2, 6), M.bolts);
  head.position.y = 4.5; g.add(shank, head);
  shank.userData.nm = nMat; head.userData.nm = nMat; parts.push(shank, head);
  g.position.set(x, (R + 2) * Math.cos(th) + 2, -(R + 2) * Math.sin(th));
  L.bolts.add(g); boltMeshes.push(g);
}
// secondary retention devices (ILLUSTRATIVE): two latch blocks on the upper
// frame at x = ±20, each with a catch lip the plug's tab hooks under. The tab
// sits on the plug's upper edge (th = -0.11); after the plug slides up 6 units
// the tab is at th ≈ -0.078, exactly under the lip — the contact point.
// Each device lives in its own group whose origin is the block centre, so the
// "standing open" beat rotates the device around itself.
const SEC_X = [-20, 20];
const secGroups = [], secTabs = [];
for (const x of SEC_X) {
  const g = new THREE.Group();
  const bx = x, by = (R + 2) * Math.cos(-0.07), bz = -(R + 2) * Math.sin(-0.07);
  g.userData.base = new THREE.Vector3(bx, by, bz);
  g.position.copy(g.userData.base);
  g.rotation.x = 0.07;   // align to the skin
  const block = new THREE.Mesh(new THREE.BoxGeometry(8, 6, 5), M.sec);
  block.userData.nm = nMat; parts.push(block);
  g.add(block);
  // catch lip: at th = -0.078, just past the block toward the plug
  const lip = new THREE.Mesh(new THREE.BoxGeometry(8, 1.5, 4), M.sec);
  lip.position.set(0, (R + 4) * Math.cos(-0.078) - by, -(R + 4) * Math.sin(-0.078) - bz);
  lip.userData.nm = nMat; parts.push(lip);
  g.add(lip);
  L.sec.add(g); secGroups.push(g);
  // the tab rides on the plug's upper edge
  const tab = new THREE.Mesh(new THREE.BoxGeometry(6, 4, 3), M.sec);
  tab.position.set(x, (R + 3) * Math.cos(-0.11), -(R + 3) * Math.sin(-0.11));
  tab.rotation.x = 0.11; tab.userData.nm = nMat; parts.push(tab);
  L.plug.add(tab); secTabs.push(tab);
}
// soft contact shadow (colour pass only): a blurred silhouette under the base
{
  const c = document.createElement('canvas'); c.width = 640; c.height = 200; const x = c.getContext('2d');
  x.filter = 'blur(14px)'; x.fillStyle = 'rgba(70,60,45,.20)';
  x.beginPath(); x.ellipse(320, 100, 280, 60, 0, 0, 7); x.fill();
  const s = new THREE.Mesh(new THREE.PlaneGeometry(440, 140).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  s.position.set(0, -171.5, 0); s.layers.set(1); scene.add(s);
}

// ---------- motion ----------
// plug slide (up the skin, 1 unit = 10 mm): the creep ratchets 0→12 in 6 steps
// of 2 units (18–26, the old failure); reset 28–32; the test creeps 0→6 and is
// CAUGHT by the lip (36–44); slow motion 44–50 (the tab strains on the lip);
// the plug seats 50–54.
const plugSlide = t => {
  if (t < T.creep) return 0;
  if (t < T.creepEnd) {
    const u = (t - T.creep) / (T.creepEnd - T.creep);
    const n = Math.floor(u * 6), f = ss((u * 6) % 1);
    return 12 * (n + f) / 6;
  }
  if (t < T.reset) return 12;
  if (t < T.reset + 4) return 12 * (1 - eio(seg(t, T.reset, T.reset + 4)));
  if (t < T.test + 4) return 0;
  if (t < T.contact) return 6 * eio(seg(t, T.test + 4, T.contact));
  if (t < T.slowEnd) return 6 + 0.3 * Math.sin((t - T.contact) * 9) * seg(t, T.contact, T.contact + 1) * (1 - seg(t, T.slowEnd - 1, T.slowEnd));
  if (t < T.slowEnd + 4) return 6 * (1 - eio(seg(t, T.slowEnd, T.slowEnd + 4)));
  return 0;
};
// plug lift (radially out): the visible check — the plug sits proud 14 units
// (54–62), then seats with a click (62–64).
const plugLift = t => 14 * eio(seg(t, T.visible, T.visible + 2)) * (1 - eio(seg(t, T.seat, T.seat + 2)));
// secondary devices: slide into place 24–30 (from 30 units out along the skin),
// stand open (rotated) during the visible check 54–62, click shut 62–64.
const secIn = t => 30 * (1 - eio(seg(t, T.redesign, T.redesign + 6)));
const secOpen = t => 0.6 * eio(seg(t, T.visible, T.visible + 2)) * (1 - eio(seg(t, T.seat, T.seat + 2)));
// bolts: present (scaled 1) only in the brief seating beat 50–54 — otherwise
// absent (scaled to 0.01). The film's point is that the plug is caught WITHOUT
// them, so they stay out for the test.
const boltScale = t => 0.01 + 0.99 * eio(seg(t, 50, 51)) * (1 - eio(seg(t, 54, 55)));
// dye: pads green 12–14, bolts violet 14–16, secondary devices accent 24–28.
// The dye origin is the plug centre for pads/bolts, the device for the sec.
const DYE = [
  { g: 'pads', t0: 12.0, dur: 2.0, R: 160, O: [0, 20, 0] },
  { g: 'bolts', t0: 14.0, dur: 2.0, R: 160, O: [0, 20, 0] },
  { g: 'sec', t0: 24.0, dur: 4.0, R: 30, O: [0, 20, 13] },
];
for (const dz of DYE) dyeU[dz.g].O.value.set(dz.O[0], dz.O[1], dz.O[2]);

// ---------- camera: eye/target keys (board coords x, y, h -> world x, h, y) ----------
const P = (x, y, h) => new THREE.Vector3(x, h, y);
const keys = CAM.map(k => {
  const [t, mode] = k; let eye, tgt, fov, shift;
  if (mode === 'o') {
    const [, , az, el, dist, tg, f, s] = k; const A = az * Math.PI / 180, E = el * Math.PI / 180;
    tgt = P(...tg); eye = tgt.clone().add(new THREE.Vector3(dist * Math.cos(E) * Math.sin(A), dist * Math.sin(E), dist * Math.cos(E) * Math.cos(A))); fov = f; shift = s;
  } else { const [, , e, tg, f, s] = k; eye = P(...e); tgt = P(...tg); fov = f; shift = s; }
  return { t, v: [eye.x, eye.y, eye.z, tgt.x, tgt.y, tgt.z, fov, shift] };
});
const camTrack = track(keys.map(k => [k.t, k.v]));
const camAt = t => camTrack(t);
function setCamera(t) {
  const [ex, ey, ez, tx, ty, tz, fov, shift] = camAt(t);
  camera.position.set(ex, ey, ez); camera.fov = fov; camera.lookAt(tx, ty, tz);
  camera.setViewOffset(W, H, shift, 0, W, H); camera.updateProjectionMatrix();
  lightView.value.copy(LIGHT).transformDirection(camera.matrixWorldInverse);
}

// ---------- events for the mixer (window.EV) ----------
const EV = [];
EV.push({ t: T.title, type: 'title' });
for (let i = 0; i < 19; i++) EV.push({ t: +(T.dotsStart + i * 0.35).toFixed(3), type: 'dot', n: i });
EV.push({ t: T.creep, type: 'pressure' });
for (let i = 0; i < 6; i++) EV.push({ t: +(T.creep + i * (T.creepEnd - T.creep) / 6).toFixed(3), type: 'ratchet', n: i });
EV.push({ t: T.redesign, type: 'dye', g: 'sec' }, { t: T.reset, type: 'reset' });
EV.push({ t: T.test, type: 'pressure' }, { t: T.contact, type: 'contact' }, { t: T.slowEnd, type: 'stop' });
EV.push({ t: T.visible, type: 'gap' }, { t: T.seat, type: 'seat' }, { t: T.rollout, type: 'rollout' }, { t: T.card, type: 'card' });
EV.sort((a, b) => a.t - b.t);
window.EV = EV; window.DUR = DUR;

// ---------- outline pass ----------
const post = makeOutline(renderer, scene, camera, W * 2, H * 2, PAL, parts);

// ---------- frame ----------
// board coords (x, y, h): x = longitudinal, y = circumferential -> world Z, h = height above the floor.
// asm only translates Y by -171, so board -> world is the identity (x, h, y).
const world = (x, y, h) => new THREE.Vector3(x, h, y);
await initOverlay();
window.render = t => {
  const s = plugSlide(t), l = plugLift(t);
  L.plug.position.set(SLIDE.x * s + LIFT.x * l, SLIDE.y * s + LIFT.y * l, SLIDE.z * s + LIFT.z * l);
  for (const g of boltMeshes) g.scale.setScalar(boltScale(t));
  const si = secIn(t), so = secOpen(t);
  for (const g of secGroups) {
    // slide in radially from 30 units out; stand open by rotating around the
    // block centre (the group's origin) during the visible check.
    g.position.copy(g.userData.base).addScaledVector(LIFT, si);
    g.rotation.x = 0.07 + so;
  }
  // dye fronts
  for (const dz of DYE) {
    const u = dyeU[dz.g], k = seg(t, dz.t0, dz.t0 + dz.dur);
    u.R.value = t < dz.t0 ? -1 : (k >= 1 ? 1e3 : dz.R * eo(k) + .05);
  }
  setCamera(t);
  if (!NOGL) post.render();
  drawOverlay(t, camera, { world, plugSlide: s, plugLift: l, secIn: si, secOpen: so, SLIDE, LIFT, W, H });
};
window.TEXTS = () => overlayTexts();
window.DBG = t => ({ cam: camAt(t).map(v => +v.toFixed(1)), slide: +plugSlide(t).toFixed(1), lift: +plugLift(t).toFixed(1), secIn: +secIn(t).toFixed(1) });
await document.fonts.ready;
window.SUBCHECK = subcheck();
window.render(Number(Q.get('t') || 0));
window.READY = true;
