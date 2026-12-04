// Page contract entry point for 1080x1920 30fps Silicon Sagas: Yahoo Messenger (1998-2018).
import * as THREE from 'three';
import { makeWorld, W, H } from './world.js';
import { makePost } from './post.js';
import { makeRig } from './camera.js';
import { makeSubs, computeSubCheck } from './captions.js';
import { KEYS, SHAKES } from './shots.js';
import * as F from './film.js';

const FPS = 30;
const SHUTTER = 0.28;
const Q = new URLSearchParams(location.search);
const NOGL = Q.has('nogl');

window.DUR = F.DUR;

await Promise.all([
  document.fonts.load('500 24px PM'),
  document.fonts.load('600 24px PM'),
  document.fonts.load('700 40px IS'),
  document.fonts.load('800 44px IS'),
]);

const world = makeWorld({ mat: F.MAT, haze: '#F4EFE6', nogl: NOGL });
const { renderer, scene, camera, sun, SUNDIR } = world;
const ev = [];
const ctx = { world, subj: {}, ev, camera };
const update = F.build(ctx);
const rig = makeRig(ctx, camera, KEYS, SHAKES);
const caps = makeSubs(F.VO, F.BEATS, F.DUR);
const post = NOGL ? null : makePost(renderer, scene, camera, W, H);

if (post) {
  post.grade.uniforms.amt.value = 0.08;
  post.grade.uniforms.warm.value = 0.06;
  post.grade.uniforms.lift.value.set(0.004, 0.002, 0.0);
  post.grade.uniforms.contrast.value = 0.08;
  post.grade.uniforms.sat.value = 1.07;
  post.bloom.strength = 0.14;
  post.bloom.threshold = 1.08;
}

function applyAt(t, jx, jy) {
  update(t);
  const { tg, d } = rig.apply(t, jx, jy);
  sun.target.position.copy(tg);
  sun.position.copy(tg).addScaledVector(SUNDIR, 4);
  const hs = Math.min(3.5, Math.max(0.45, d * 1.1));
  Object.assign(sun.shadow.camera, { left: -hs, right: hs, top: hs, bottom: -hs, near: 0.1, far: 10 });
  sun.shadow.camera.updateProjectionMatrix();
  if (post) {
    const fp = tg.clone().applyMatrix4(camera.matrixWorldInverse);
    post.dof.focus = Math.max(0.08, -fp.z) * 1.25;
    post.dof.aper = 1.8;
    post.dof.maxCoc = 4.0;
  }
  if (renderer) renderer.toneMappingExposure = 1.0 + 0.75 * (ctx.fx?.flash || 0);
}

const halton = (i, b) => {
  let f = 1;
  let r = 0;
  while (i > 0) {
    f /= b;
    r += f * (i % b);
    i = Math.floor(i / b);
  }
  return r;
};

let TC = 0;
let SH = SHUTTER;
const q0 = new THREE.Quaternion();
const p0 = new THREE.Vector3();

function motionAt(t) {
  const h = 0.02;
  applyAt(t - h, 0, 0);
  q0.copy(camera.quaternion);
  p0.copy(camera.position);
  const d0 = rig.target(t - h).distanceTo(p0);
  applyAt(t + h, 0, 0);
  const ang = q0.angleTo(camera.quaternion) + camera.position.distanceTo(p0) / Math.max(0.05, d0);
  const pxPerSec = (ang / (2 * h)) * H / ((camera.fov * Math.PI) / 180);
  return pxPerSec;
}

if (post) {
  const fixedN = Q.has('n') ? +Q.get('n') : null;
  post.accum.setSub = (i, n) =>
    applyAt(TC + ((i + 0.5) / n - 0.5) * (SH / FPS), halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5);

  window.render = t => {
    TC = t;
    const pxPerSec = motionAt(t);
    const inShake =
      t < 0.9 ||
      Math.abs(t - F.T.buzzWord) < 0.45 ||
      Math.abs(t - F.T.loudBuzz) < 0.35;
    SH = inShake ? 0.02 : Math.max(0.02, Math.min(0.20, (4.5 * FPS) / Math.max(1, pxPerSec)));
    // 4x MSAA anti-aliases holds/glides in 1 pass; 2 sub-frames during fast camera whips (never during shake)
    post.accum.N = fixedN || (inShake ? 1 : pxPerSec > 260 ? 2 : 1);
    caps.render(t);
    post.composer.render();
  };
} else {
  window.render = t => {
    applyAt(t, 0, 0);
    caps.render(t);
  };
}

const proj = new THREE.Vector3();
window.TEXTS = t => {
  caps.render(t);
  const out = caps.texts(t);
  applyAt(t, 0, 0);
  camera.updateMatrixWorld();
  for (const [id, text, t0, t1, corners, opt] of ctx.read) {
    if (t < t0 || t >= t1) continue;
    let x0 = 1e9;
    let y0 = 1e9;
    let x1 = -1e9;
    let y1 = -1e9;
    let behind = false;
    for (const p of corners()) {
      proj.copy(p).project(camera);
      if (proj.z > 1) behind = true;
      const x = ((proj.x + 1) / 2) * W;
      const y = ((1 - proj.y) / 2) * H;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    if (!behind) out.push({ id, text, x0, y0, x1, y1, ...(opt || {}) });
  }
  return out;
};

window.EV = ev;
window.SUBCHECK = computeSubCheck(F.VO);

applyAt(0, 0, 0);
if (renderer) renderer.compile(scene, camera);
window.READY = true;

window.DBG = (t, names = []) => {
  applyAt(t, 0, 0);
  const r = {
    cam: camera.position.toArray().map(v => +v.toFixed(3)),
    tg: rig.target(t).toArray().map(v => +v.toFixed(3)),
  };
  for (const n of names) r[n] = ctx.subj[n](t).toArray().map(v => +v.toFixed(3));
  return r;
};
