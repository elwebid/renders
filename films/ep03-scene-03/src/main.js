// Episode 3, Scene 3 (REDO) — The Stop-Pad Paradox & 4 Missing Bolts (90.00 s)
// Teardown style: a real assembly on a studio seamless, exploded on one axis.
// Units: 1 unit = 10 mm. Fuselage radius 188 (Ø 3.76 m). No HDRI: the lib does
// not carry photo_studio_loft_hall_2k.hdr (setup fetches it; the Actions render
// checks the lib out fresh), so the look is built from the light rig alone.
// REDO: plug moved from the crown (v1 Scene 4) to the SIDE at window-line
// height (THC -0.75, per redo Scene 1) — CUT centre th -0.75, slide up the
// skin toward the crown, lift radially out. Guide-track bolts are the UPPER
// pair (CUT.th1); arrestor the LOWER pair (CUT.th0).
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { makePost } from '/core/three/post.js';
import { clamp, lerp, seg, ss, eio, eo, track } from '/core/lib.js';
import { initOverlay, drawOverlay, overlayTexts, subcheck } from './overlay.js';
import * as TL from './timeline.js';

const { T, DUR, VO, CAM } = TL;
const W = 1920, H = 1080;
const Q = new URLSearchParams(location.search);
const NOGL = Q.get('nogl') === '1';   // readcheck fast path: TEXTS only, no WebGL

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(2); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .8;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(26, W / H, 2.5, 3000);
// ?post=fast (default: ssaa 1, no AO, no DoF) | mid (ssaa 1, AO, DoF) | full (ssaa 2, AO, DoF).
// SwiftShader cost is dominated by the DoF gather (96 fetches/px) at 2x; the
// render script dispatches with the default. Measured locally 2026-12-01:
// fast ~7 s/frame, mid ~21 s/frame, full >30 s (evaluate timeout). At
// workers=1 on GitHub, mid would put a 216-frame shard past the 90-min job
// limit; fast lands at ~54 min. All reviewed stills are post=fast, so the
// film matches what was approved. (Mid looks only slightly softer — AO
// contact shading, mild DoF — not worth 3x the frame cost.)
const POSTQ = Q.get('post') || 'fast';
const post = makePost(renderer, scene, camera, W, H, POSTQ === 'fast'
  ? { ssaa: 1 }
  : POSTQ === 'mid'
    ? { ssaa: 1, ao: true, aoRadius: 4, aoThickness: 4, aoScale: 1.6, aoAmt: .7 }
    : { ssaa: 2, ao: true, aoRadius: 4, aoThickness: 4, aoScale: 1.6, aoAmt: .7 });
post.bloom.strength = .3; post.bloom.radius = .5; post.bloom.threshold = 1.6;
post.vig.uniforms.amt.value = .32; post.vig.uniforms.contrast.value = .08; post.vig.uniforms.warm.value = .12;
{
  const c = document.createElement('canvas'); c.width = 1920; c.height = 1080; const g = c.getContext('2d');
  const gr = g.createRadialGradient(860, 470, 60, 940, 520, 1250);
  gr.addColorStop(0, '#34363a'); gr.addColorStop(.45, '#232528'); gr.addColorStop(1, '#0d0e10');
  g.fillStyle = gr; g.fillRect(0, 0, 1920, 1080);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
}
RectAreaLightUniformsLib.init();
const key = new THREE.DirectionalLight('#fff1e2', 1.55);
key.castShadow = true; key.shadow.mapSize.set(4096, 4096);
Object.assign(key.shadow.camera, { left: -180, right: 180, top: 180, bottom: -180, near: 40, far: 1200 });
key.shadow.bias = -.0003; key.shadow.normalBias = .12; key.shadow.radius = 5; key.shadow.blurSamples = 16;
scene.add(key, key.target);
const rim = new THREE.RectAreaLight('#dfe9ff', 4.5, 260, 70); scene.add(rim);
const top = new THREE.RectAreaLight('#ffffff', .45, 300, 300); scene.add(top);
const under = new THREE.RectAreaLight('#ffe9d2', 0, 170, 120); scene.add(under);   // practical fill for the dive
const inner = new THREE.PointLight('#ffd9a8', 0, 0, 1); inner.position.set(0, -100, 60); scene.add(inner); // lights the cutout interior during the dive (else it reads as a black void) — deep inside, near the barrel axis, so the far liner gets an even warm glow
const sweep = new THREE.RectAreaLight('#ffffff', 0, 26, 220); scene.add(sweep);     // opening light sweep
const doorLight = new THREE.RectAreaLight('#fff1e2', 0, 140, 140); doorLight.position.set(230, 150, 330); doorLight.lookAt(230, 30, 100); scene.add(doorLight); // dedicated soft key for the active door — the main key leaves its face near-black (r1/r2)
scene.add(new THREE.HemisphereLight('#c9d3e0', '#1a1712', .15));

// ---------- model ----------
// Barrel: radius 188, axis along X. A point at angle th (0 = crown) is
// (x, 188*cos(th), -188*sin(th)) in asm-local coords. CylinderGeometry gives
// (r*sin(ph), h, r*cos(ph)); with ph = th + PI/2 and a rotateZ(PI/2) we land on
// Y = r*cos(th), Z = -r*sin(th). Cutout centre THC = -0.75 (side, window-line
// height); the plug slides toward increasing th ("up the skin", toward the
// crown) and lifts radially out.
const R = 188, CUT = { th0: -0.94, th1: -0.56, x0: -38, x1: 38 };
const THC = -0.75;
const SLIDE = new THREE.Vector3(0, -Math.sin(THC), -Math.cos(THC));   // up the skin
const LIFT = new THREE.Vector3(0, Math.cos(THC), -Math.sin(THC));     // radially out
const asm = new THREE.Group(); asm.position.y = -171; scene.add(asm); // section edges rest on the floor
const L = {}; for (const k of ['frame', 'pads', 'plug', 'bolts', 'holes']) { L[k] = new THREE.Group(); asm.add(L[k]); }
const doorG = new THREE.Group(); scene.add(doorG);   // active door: world coords, beside the assembly
const shadowy = m => { m.castShadow = true; m.receiveShadow = true; return m; };
const M = {
  skin: new THREE.MeshPhysicalMaterial({ color: '#c9ccd0', roughness: .5, metalness: .85, clearcoat: .15 }),
  liner: new THREE.MeshStandardMaterial({ color: '#6a6e73', roughness: .5, metalness: .7 }),
  beam: new THREE.MeshPhysicalMaterial({ color: '#8a8e93', roughness: .4, metalness: .9 }),
  plug: new THREE.MeshPhysicalMaterial({ color: '#ff6b3d', roughness: .5, metalness: .15, clearcoat: .2 }),
  bolt: new THREE.MeshStandardMaterial({ color: '#2a2b2e', roughness: .3, metalness: .9, transparent: true }),
  boltHead: new THREE.MeshStandardMaterial({ color: '#4a4d52', roughness: .3, metalness: .9, transparent: true }),
};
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
// skin with a real cutout: main panel the long way around + two strip fillers
// (section th -0.42..0.42, so the stop pads sit on the skin just outside the plug)
L.frame.add(shadowy(new THREE.Mesh(cylSeg(R, -100, 100, CUT.th1, 2 * Math.PI + CUT.th0), M.skin)));
L.frame.add(shadowy(new THREE.Mesh(cylSeg(R, -100, CUT.x0, CUT.th0, CUT.th1), M.skin)));
L.frame.add(shadowy(new THREE.Mesh(cylSeg(R, CUT.x1, 100, CUT.th0, CUT.th1), M.skin)));
// inner liner (flipped so the interior reads in tone, not hatch)
L.frame.add(shadowy(new THREE.Mesh(flipSeg(cylSeg(R - 4, -100, 100, CUT.th1, 2 * Math.PI + CUT.th0)), M.liner)));
L.frame.add(shadowy(new THREE.Mesh(flipSeg(cylSeg(R - 4, -100, CUT.x0, CUT.th0, CUT.th1)), M.liner)));
L.frame.add(shadowy(new THREE.Mesh(flipSeg(cylSeg(R - 4, CUT.x1, 100, CUT.th0, CUT.th1)), M.liner)));
// frame beams around the cutout (curved strips, radius R+1)
for (const [x0, x1, th0, th1] of [[-42, 42, CUT.th1 - 0.02, CUT.th1 + 0.02], [-42, 42, CUT.th0 - 0.02, CUT.th0 + 0.02], [-42, -38, CUT.th0, CUT.th1], [38, 42, CUT.th0, CUT.th1]])
  L.frame.add(shadowy(new THREE.Mesh(cylSeg(R + 1, x0, x1, th0, th1), M.beam)));
// end rings + stringers
for (const x of [-100, 100]) {
  const t = new THREE.Mesh(new THREE.TorusGeometry(R, 5, 12, 72), M.beam);
  t.geometry.rotateY(Math.PI / 2); t.position.x = x; L.frame.add(shadowy(t));
}
for (let k = 0; k < 12; k++) {
  const th = k * Math.PI / 6;
  if (th > CUT.th0 - 0.1 && th < CUT.th1 + 0.1) continue;
  const s = shadowy(new THREE.Mesh(new THREE.BoxGeometry(200, 4, 4), M.beam));
  s.position.copy(at(th, R - 3)); s.rotation.x = -th; L.frame.add(s);
}
// stop pads: 12, on the frame rim just OUTSIDE the plug's footprint (top/bottom
// edges beyond the plug's th range, sides beyond its x range) so they stay
// visible — and can light up one by one — while the plug is seated.
const PAD_POS = [];
for (const x of [-25, 0, 25]) { PAD_POS.push([x, CUT.th1 + 0.07]); PAD_POS.push([x, CUT.th0 - 0.07]); }
for (const x of [-48, 48]) for (const th of [CUT.th0, THC, CUT.th1]) PAD_POS.push([x, th]);
// plug stop fittings ride on the plug's own rim (the old pad positions)
const FIT_POS = [];
for (const x of [-25, 0, 25]) { FIT_POS.push([x, CUT.th1]); FIT_POS.push([x, CUT.th0]); }
for (const x of [CUT.x0, CUT.x1]) for (const th of [CUT.th0, THC, CUT.th1]) FIT_POS.push([x, th]);
const padMats = PAD_POS.map(() => new THREE.MeshStandardMaterial({ color: '#b9bcbf', roughness: .3, metalness: 1, emissive: '#ff6b3d', emissiveIntensity: 0 }));
PAD_POS.forEach(([x, th], i) => {
  const p = shadowy(new THREE.Mesh(new THREE.BoxGeometry(9, 7, 6), padMats[i]));
  p.position.set(x, (R - 3) * Math.cos(th), -(R - 3) * Math.sin(th)); p.rotation.x = -th; L.pads.add(p);
});
// plug: slightly larger than the hole, radius R+2, with 12 stop fittings on its rim
{
  const pg = cylSeg(R + 2, -42, 42, CUT.th0 - 0.04, CUT.th1 + 0.04);
  L.plug.add(shadowy(new THREE.Mesh(pg, M.plug)));
  for (const [x, th] of FIT_POS) {
    // fittings do NOT cast shadows: when the plug flies off, 12 small shadows
    // land on the skin as a distracting grid (seen in the t_74/t_87 stills)
    const f = new THREE.Mesh(new THREE.BoxGeometry(7, 5, 5), M.plug);
    f.receiveShadow = true;
    f.position.set(x, (R + 2) * Math.cos(th), -(R + 2) * Math.sin(th)); f.rotation.x = -th; L.plug.add(f);
  }
}
// retention bolts: 2 upper guide-track (th = CUT.th1, toward the crown) + 2 lower arrestor (th = CUT.th0)
const BOLT_POS = [];
for (const x of [-19, 19]) { BOLT_POS.push([x, CUT.th1, 'guide']); BOLT_POS.push([x, CUT.th0, 'arrest']); }
for (const [x, th] of BOLT_POS) {
  const g = new THREE.Group();
  // bolts do NOT cast shadows (same reason as the fittings: their shadows
  // land on the skin as a stray grid while the bolts float / ghost)
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 7, 16), M.bolt);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 2, 6), M.boltHead);
  head.position.y = 4.5; g.add(shank, head);
  // radial orientation: a real bolt goes INTO the frame along the radius, not
  // straight up — with the plug on the side, Y is tangential, so rotate the
  // shank (local Y) onto the radial direction (0, cos th, −sin th)
  const rad = new THREE.Vector3(0, Math.cos(th), -Math.sin(th));
  g.rotation.x = -th;
  const seat = new THREE.Vector3(x, (R + 2) * Math.cos(th), -(R + 2) * Math.sin(th)).addScaledVector(rad, 2);
  g.position.copy(seat);
  g.userData.seat = seat; g.userData.rad = rad;
  L.bolts.add(g);
}
// empty bolt holes: 4 crimson rings + centre dots on the frame at the bolt
// positions — visible whenever the bolts are NOT seated (explode + ratchet)
const holeM = new THREE.MeshStandardMaterial({ color: '#ff4a2e', roughness: .4, metalness: .4, emissive: '#ff4a2e', emissiveIntensity: 1.5, transparent: true, opacity: 0, depthTest: false }); // depthTest off: at R+3 the rings sit 1 unit proud of the plug/skin and lose the depth test to the surface behind them in the transparent pass (the opaque probe rendered them fine) — they are small flat markers, drawn on top like decals
for (const [x, th] of BOLT_POS) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.5, 1.2, 10, 24), holeM);
  ring.renderOrder = 10;
  ring.position.set(x, (R + 3) * Math.cos(th), -(R + 3) * Math.sin(th));
  // torus axis is +Z by default; face it along the radial direction
  ring.lookAt(new THREE.Vector3(x, (R + 3) * Math.cos(th) + Math.cos(th), -(R + 3) * Math.sin(th) - Math.sin(th)));
  const dot = new THREE.Mesh(new THREE.CircleGeometry(2.0, 16), holeM);
  dot.renderOrder = 10;
  dot.position.set(x, (R + 3) * Math.cos(th), -(R + 3) * Math.sin(th));
  dot.lookAt(new THREE.Vector3(x, (R + 3) * Math.cos(th) + Math.cos(th), -(R + 3) * Math.sin(th) - Math.sin(th)));
  L.holes.add(ring, dot);
}
// active exit door (schematic contrast for the opening two-shot): same cutout
// footprint as the plug, fitted as a door — rounded top, window, handle,
// hinges. Muted steel, no accent. Slides out at T.doorOut.
const doorMats = {
  door: new THREE.MeshPhysicalMaterial({ color: '#d5d9de', roughness: .6, metalness: .1, transparent: true }),
  win: new THREE.MeshStandardMaterial({ color: '#14171a', roughness: .2, metalness: .6, transparent: true }),
  handle: new THREE.MeshStandardMaterial({ color: '#6a6e73', roughness: .35, metalness: .9, transparent: true }),
  edge: new THREE.LineBasicMaterial({ color: '#dfe9ff', transparent: true, opacity: .5 }),
};
{
  const s = new THREE.Shape();
  const w = 76, h = 110, r = 16, y0 = -h / 2;
  s.moveTo(-w / 2, y0); s.lineTo(w / 2, y0); s.lineTo(w / 2, y0 + h - r);
  s.quadraticCurveTo(w / 2, y0 + h, w / 2 - r, y0 + h);
  s.lineTo(-w / 2 + r, y0 + h);
  s.quadraticCurveTo(-w / 2, y0 + h, -w / 2, y0 + h - r);
  s.lineTo(-w / 2, y0);
  const dg = new THREE.ExtrudeGeometry(s, { depth: 4, bevelEnabled: false });
  const dm = new THREE.Mesh(dg, doorMats.door); dm.castShadow = true; dm.receiveShadow = true; doorG.add(dm);
  const eg = new THREE.EdgesGeometry(dg);
  doorG.add(new THREE.LineSegments(eg, doorMats.edge));
  const win = new THREE.Mesh(new THREE.BoxGeometry(28, 18, 2), doorMats.win);
  win.position.set(0, 30, 4); doorG.add(win);
  const han = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 22, 12), doorMats.handle);
  han.rotation.z = Math.PI / 2; han.position.set(0, -16, 5); doorG.add(han);
  for (const hy of [34, -34]) {
    const hg = new THREE.Mesh(new THREE.BoxGeometry(5, 9, 3), doorMats.handle);
    hg.position.set(-w / 2 - 1, hy, 2); doorG.add(hg);
  }
  doorG.position.set(230, 30, 100);
}
const floor = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.ShadowMaterial({ color: '#000000', opacity: .38 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

// ---------- motion ----------
const plugSlide = t => {
  const ex = 40 * eio(seg(t, T.slide, T.slide + 1.5)) * (1 - eio(seg(t, T.return, T.return + 3)));
  const u = clamp((t - T.ratchet) / 12, 0, 1), n = Math.floor(u * 6), f = ss((u * 6) % 1);
  const ra = 40 * (n + f) / 6 * seg(t, T.ratchet, T.ratchetEnd);
  const bo = 40 * eio(seg(t, T.blowOff, T.blowOff + 1.5));
  return ex + ra + bo;
};
const plugLift = t => {
  const ex = 25 * eio(seg(t, T.lift, T.lift + 2)) * (1 - eio(seg(t, T.return, T.return + 3)));
  const strain = 1.5 * Math.sin((t - T.strain) * Math.PI) * seg(t, T.strain, T.strain + 1) * (1 - seg(t, T.explode - 1, T.explode));
  const fl = 0.8 * Math.sin(t * 2.4) * seg(t, T.lift, T.lift + 1) * (1 - seg(t, 49, 50));
  const bo = 80 * eio(seg(t, T.blowOff, T.blowOff + 1.5)) + 40 * seg(t, T.blowOff + 1.5, T.blowOff + 8);
  return ex + strain + fl + bo;
};
const boltLift = t => 60 * eio(seg(t, T.boltsOut, T.boltsOut + 1.5)) * (1 - eio(seg(t, T.boltsIn, T.boltsSeated))) + 30 * eio(seg(t, T.ratchet, T.ratchet + 2)); // explode lift 60 (was 30): the plug sits 25 out, so at 30 the bolts poke only 5 proud of its face and read as hexagons ON it from the head-on dive — at 60 they float clear in front of it; ratchet lift stays 30
const boltGhost = t => eio(seg(t, T.ratchet, T.ratchet + 2));
const padLit = (i, t) => eio(seg(t, T.padsStart + i * 0.35, T.padsStart + i * 0.35 + 0.5));
// empty bolt holes show whenever the bolts are NOT seated: explode (out) and
// ratchet (ghosted); hidden while the bolts are seated (53–57)
const holesOp = t => 0.9 * eio(seg(t, T.boltsOut, T.boltsOut + 1)) * (1 - eio(seg(t, T.boltsIn, T.boltsSeated))) + 1.0 * eio(seg(t, T.ratchet, T.ratchet + 2));
// active door slides out to the right and fades at T.doorOut
const doorSlide = t => 300 * eio(seg(t, T.doorOut, T.doorOut + 2));
const doorFade = t => 1 - eio(seg(t, T.doorOut + 0.5, T.doorOut + 2));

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
  const dist = Math.hypot(ex - tx, ey - ty, ez - tz);
  post.dof.focus = dist;
  if (POSTQ === 'fast') { post.dof.aper = 0; post.dof.maxCoc = 0; }   // gather early-out: no DoF blur
  else { post.dof.aper = 760; post.dof.maxCoc = 14; }
  const A = Math.atan2(ex - tx, ez - tz), la = A - .9;
  key.position.set(-160 * Math.cos(la) + 60, 330, 160 * Math.sin(la) + 160); key.target.position.set(0, 40, 0);
  rim.position.set(170 * Math.sin(A + 2.6), 120, 170 * Math.cos(A + 2.6)); rim.lookAt(0, 50, 0);
  top.position.set(0, 320, 0); top.lookAt(0, 0, 0);
}

// ---------- events for the mixer (window.EV) ----------
const EV = [];
EV.push({ t: T.title, type: 'title' }, { t: T.doorOut, type: 'doorOut' }, { t: T.wider, type: 'wider' }, { t: T.pressure, type: 'pressure' });
for (let i = 0; i < 12; i++) EV.push({ t: +(T.padsStart + i * 0.35).toFixed(3), type: 'pad', n: i });
EV.push({ t: T.strain, type: 'strain' }, { t: T.boltsOut, type: 'boltOut' }, { t: T.slide, type: 'slide' }, { t: T.lift, type: 'lift' }, { t: T.gapIn, type: 'dive' }, { t: T.return, type: 'return' });
for (let i = 0; i < 4; i++) EV.push({ t: +(T.boltsIn + 1 + i * 0.8).toFixed(3), type: 'boltIn', n: i });
EV.push({ t: T.boltsSeated, type: 'seat' }, { t: T.ratchet, type: 'ghost' });
for (let i = 0; i < 6; i++) EV.push({ t: T.ratchet + i * 2, type: 'ratchet', n: i });
EV.push({ t: T.blowOff, type: 'blowOff' }, { t: T.card, type: 'card' });
EV.sort((a, b) => a.t - b.t);
window.EV = EV; window.DUR = DUR;

// ---------- frame ----------
// board coords (x, y, h): x = longitudinal, y = circumferential -> world Z, h = height above the floor.
// asm only translates Y by -171, so board -> world is the identity (x, h, y).
const world = (x, y, h) => new THREE.Vector3(x, h, y);
let curT = 0;
await initOverlay();
window.render = t => {
  curT = t;
  const s = plugSlide(t), l = plugLift(t);
  L.plug.position.set(SLIDE.x * s + LIFT.x * l, SLIDE.y * s + LIFT.y * l, SLIDE.z * s + LIFT.z * l - 150 * eio(seg(t, T.blowOff, T.blowOff + 2))); // blow-off also carries the plug away from the camera so it clears the end card
  L.plug.rotation.x = 0.3 * eio(seg(t, T.blowOff, T.blowOff + 1.5));
  const bl = boltLift(t); // each bolt lifts straight out along its OWN radius
  for (const b of L.bolts.children) b.position.copy(b.userData.seat).addScaledVector(b.userData.rad, bl);
  const gh = boltGhost(t); M.bolt.opacity = 1 - 0.82 * gh; M.boltHead.opacity = 1 - 0.82 * gh;
  holeM.opacity = holesOp(t);
  const df = doorFade(t);
  doorLight.intensity = 3.0 * df;
  doorG.position.x = 230 + doorSlide(t); doorG.visible = df > 0.01;
  for (const [k, m] of Object.entries(doorMats)) m.opacity = (k === 'edge' ? 0.5 : 1) * df;
  padMats.forEach((m, i) => { m.emissiveIntensity = 2.2 * padLit(i, t); });
  under.intensity = 4.0 * seg(t, T.gapIn - .4, T.gapIn + .9) * (1 - seg(t, 50, 51));
  inner.intensity = 2000 * seg(t, T.gapIn - .5, T.gapIn + .5) * (1 - seg(t, 50, 51));
  under.position.set(0, 60, 260); under.lookAt(0, -30, 128);
  const sw = seg(t, 0, 4.2);
  sweep.intensity = 3.2 * Math.sin(Math.PI * clamp(sw)) ** .7;
  sweep.position.set(lerp(120, -120, ss(sw)), 60, 60); sweep.lookAt(0, 10, 0);
  setCamera(t);
  if (!NOGL) post.composer.render();
  drawOverlay(t, camera, { world, plugSlide: s, plugLift: l, boltLift: boltLift(t), boltGhost: gh, SLIDE, LIFT, doorSlide: doorSlide(t), W, H });
};
window.TEXTS = () => overlayTexts();
window.DBG = t => ({ cam: camAt(t).map(v => +v.toFixed(1)), slide: +plugSlide(t).toFixed(1), lift: +plugLift(t).toFixed(1), bolts: +boltLift(t).toFixed(1) });
await document.fonts.ready;
window.SUBCHECK = subcheck();
window.render(Number(Q.get('t') || 0));
window.READY = true;
