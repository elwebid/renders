// Silicon Sagas Reel 04 — Blockbuster (30 s, vertical 9:16).
// Brick Toy style: a brick video-rental store assembles on a bright desk,
// multiplies into a row at its peak, collapses brick by brick, rebuilds
// into a plain red envelope, and one store is left standing in Bend.
// three.js r170, the library's core/three/post.js and core/lib.js.
// Everything is a pure function of t (shards render frames in any order).
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { clamp, seg, eio, eo, ss, lerp, hash, mulberry, track } from '/core/lib.js';
import { COL, BRICK, PLATE, brick, plate, mesh, roundGeo, plastic } from './bricks.js';
import { DUR, T, VO, CAM, CAM0, q, qc, ANIM_FPS } from './timeline.js';
import { buildSet, TOP, BP, groundY } from './set.js';
import { makeCustomer, walkPose } from './actors.js';

const W = 1080, H = 1920;
const Q = new URLSearchParams(location.search);
const FAST = Q.has('fast');   // local proof only: ssaa 1, no AO (the Actions render uses full quality)
const FULL = Q.has('full');   // fast=1&full=1: full-res 3D for the final stills (slow on SwiftShader)
// fast 3D renders at half resolution and the compositor upscales it; the 2D
// overlay stays full-res, so composition and labels still read correctly
const RW = FAST && !FULL ? 540 : W, RH = FAST && !FULL ? 960 : H;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(FAST ? 1 : 2); renderer.setSize(RW, RH);
renderer.domElement.style.width = W + 'px'; renderer.domElement.style.height = H + 'px';
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
if (FAST) renderer.shadowMap.type = THREE.BasicShadowMap;   // local stills/proof only: SwiftShader is ~50 s/frame with PCFSoft at 4096
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, RW / RH, .5, 3000);
const post = makePost(renderer, scene, camera, RW, RH, FAST
  ? { ssaa: 1, ao: false }
  : { ssaa: 2, ao: true, aoRadius: 3.5, aoThickness: 3, aoAmt: .9 });
if (FAST) post.dof.maxCoc = 0;   // skip the 96-tap DOF gather locally (the Actions render keeps it)
post.bloom.strength = .14; post.bloom.threshold = 1.3;
post.vig.uniforms.amt.value = .28; post.vig.uniforms.warm.value = -.35; post.vig.uniforms.contrast.value = .26; post.vig.uniforms.sat.value = 1.1;

const set = buildSet(scene, renderer);

// ---------- the store ----------
// A slot is one brick: {w, d, h, c, p:[x,y,z] (bottom centre, store-local),
// ry, tile, trans, fly (hook fly-in time)}. Store-local origin = store
// centre, y = 0 at the baseplate top, front wall at z = +8.
function storeSlots(detail) {
  const S = [], WHT = COL.white, BLU = COL.blue, YEL = COL.yellow, RED = COL.red, TAN = COL.tan;
  const put = (w, d, h, c, x, y, z, o = {}) => S.push({ w, d, h, c, p: [x, y, z], ...o });
  put(26, 18, .4, WHT, 0, 0, 0, { tile: true, fly: -2.5 });   // foundation plate
  if (detail === 'full') {
    put(12, 1, BRICK, WHT, -6, .4, 7.5, { fly: -2.2 }); put(12, 1, BRICK, WHT, 6, .4, 7.5, { fly: -2.2 });
    for (const y of [1.6, 2.8, 4.0, 5.2]) {   // front wall: piers + red door
      put(4, 1, BRICK, WHT, -10, y, 7.5, { fly: -2.2 + (y - .4) * .2 });
      put(2, 1, BRICK, WHT, -3, y, 7.5, { fly: -2.2 + (y - .4) * .2 });
      put(2, 1, BRICK, WHT, 3, y, 7.5, { fly: -2.2 + (y - .4) * .2 });
      put(4, 1, BRICK, WHT, 10, y, 7.5, { fly: -2.2 + (y - .4) * .2 });
      put(4, 1, BRICK, RED, 0, y, 7.5, { fly: -.4 });
    }
    put(12, 1, BRICK, WHT, -6, 6.4, 7.5, { fly: -.7 }); put(12, 1, BRICK, WHT, 6, 6.4, 7.5, { fly: -.7 });
    put(4, .15, 3.6, '#7fb2e5', -6, 1.6, 7.5, { trans: true, fly: -.3 });   // window glass
    put(4, .15, 3.6, '#7fb2e5', 6, 1.6, 7.5, { trans: true, fly: -.3 });
    for (const y of [.4, 2.8, 5.2]) {   // side walls (double-height bricks)
      put(1, 8, 2.4, WHT, -11.5, y, -4, { fly: -2.2 + (y - .4) * .2 }); put(1, 8, 2.4, WHT, -11.5, y, 4, { fly: -2.2 + (y - .4) * .2 });
      put(1, 8, 2.4, WHT, 11.5, y, -4, { fly: -2.2 + (y - .4) * .2 }); put(1, 8, 2.4, WHT, 11.5, y, 4, { fly: -2.2 + (y - .4) * .2 });
    }
    for (const y of [.4, 2.8, 5.2]) {   // back wall
      put(12, 1, 2.4, WHT, -6, y, -7.5, { fly: -2.2 + (y - .4) * .2 }); put(12, 1, 2.4, WHT, 6, y, -7.5, { fly: -2.2 + (y - .4) * .2 });
    }
    for (const y of [.4, 2.8, 5.2]) for (const [cx, cz] of [[-12.2, -8.2], [12.2, -8.2], [-12.2, 8.2], [12.2, 8.2]])
      put(2, 2, 2.4, BLU, cx, y, cz, { fly: -2.2 + (y - .4) * .2 });   // blue corner columns
    for (const [x, z, w, d] of [[-6, 7.5, 12, 1], [6, 7.5, 12, 1], [-6, -7.5, 12, 1], [6, -7.5, 12, 1],
      [-11.5, -4, 1, 8], [-11.5, 4, 1, 8], [11.5, -4, 1, 8], [11.5, 4, 1, 8]])
      put(w, d, BRICK, YEL, x, 7.6, z, { fly: (x + 12) / 24 * .3 });   // yellow sign band (blank, no logo)
    put(12, 1, .4, BLU, -6, 8.8, 7.5, { fly: .3 }); put(12, 1, .4, BLU, 6, 8.8, 7.5, { fly: .35 });
    put(12, 1, .4, BLU, -6, 8.8, -7.5, { fly: .4 }); put(12, 1, .4, BLU, 6, 8.8, -7.5, { fly: .45 });
    put(13, 18, .4, BLU, -6.5, 9.2, 0, { fly: .5 }); put(13, 18, .4, BLU, 6.5, 9.2, 0, { fly: .65 });   // blue roof
    put(6, 2, .4, RED, 0, .4, 9.5, { tile: true, fly: -.5 });   // red door step
    put(20, 2, .4, TAN, 0, 2.0, 2, { tile: true, fly: -.5 });   // shelves (tape bricks visible through the windows)
    put(20, 2, .4, TAN, 0, 4.4, -3, { tile: true, fly: -.5 });
    const TAPE = [COL.red, COL.blue, COL.yellow, COL.green];
    for (let i = 0; i < 10; i++) {
      put(1, 2, BRICK, TAPE[i % 4], -9 + i * 2, 2.4, 2, { fly: -.4 });
      put(1, 2, BRICK, TAPE[(i + 2) % 4], -9 + i * 2, 4.8, -3, { fly: -.4 });
    }
  } else {
    // simple row store: same silhouette, fewer bricks, no interior
    for (const y of [.4, 2.8, 5.2]) {
      put(12, 1, 2.4, WHT, -6, y, 7.5); put(12, 1, 2.4, WHT, 6, y, 7.5);
      put(12, 1, 2.4, WHT, -6, y, -7.5); put(12, 1, 2.4, WHT, 6, y, -7.5);
      put(1, 8, 2.4, WHT, -11.5, y, -4); put(1, 8, 2.4, WHT, -11.5, y, 4);
      put(1, 8, 2.4, WHT, 11.5, y, -4); put(1, 8, 2.4, WHT, 11.5, y, 4);
    }
    put(7, 4, .4, RED, -3.5, 5.3, 9.5, { tile: true });   // red awning plates — the envelope's pieces
    put(7, 4, .4, RED, 3.5, 5.3, 9.5, { tile: true });
    put(4, 4, .4, RED, 0, .4, 8.05, { tile: true });    // red door panel
    put(4, .15, 3.6, '#7fb2e5', -6, .4, 8.05, { trans: true });   // window glass panels
    put(4, .15, 3.6, '#7fb2e5', 6, .4, 8.05, { trans: true });
    put(12, 1, BRICK, YEL, -6, 7.6, 7.5); put(12, 1, BRICK, YEL, 6, 7.6, 7.5);   // sign band
    put(13, 18, .4, BLU, -6.5, 8.8, 0); put(13, 18, .4, BLU, 6.5, 8.8, 0);   // roof
  }
  return S;
}

// tip: the store rotates about its front-bottom edge (local (0,0,8)) toward
// the camera, 0 → 65°, then breaks apart mid-fall (bricks detach + scatter).
const TIP_MAX = 1.134;   // 65°
const tipAngle = (t, tipStart) => TIP_MAX * eio(seg(t, tipStart, tipStart + T.tipDur));

function buildStore(slots, sx, sz, seed, opts = {}) {
  const pivot = new THREE.Group(); pivot.position.set(sx, TOP, sz + 8); scene.add(pivot);
  const group = new THREE.Group(); group.position.set(0, 0, -8); pivot.add(group);
  const R = mulberry(seed);
  const bricks = slots.map((s, i) => {
    const m = s.trans
      ? new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h, s.d), plastic(s.c, { trans: true }))
      : brick(s.w, s.d, s.c, { h: s.h, tile: !!s.tile });
    const slot = V(...s.p), slotQ = new THREE.Quaternion();
    m.position.copy(slot); group.add(m);
    const slotW = V(sx + slot.x, TOP + slot.y, sz + slot.z);
    // scatter target: around the store footprint, on the desk/baseplate
    const a = R() * Math.PI * 2, r = 4 + R() * (opts.scatterR ?? 12);
    const sc = V(sx + Math.cos(a) * r, 0, sz + Math.sin(a) * r * .7);
    if (opts.avoid && Math.abs(sc.x - opts.avoid[0]) < opts.avoid[2] && Math.abs(sc.z - opts.avoid[1]) < opts.avoid[3]) sc.z = opts.avoid[1] - opts.avoid[3] - 2;   // keep the envelope footprint clear
    sc.y = groundY(sc.x, sc.z);
    const scQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(
      R() < .3 ? (R() < .5 ? .5 : -.5) * (R() < .5 ? 1 : -1) * .35 : 0, R() * Math.PI * 2, R() < .3 ? (R() - .5) * .7 : 0));
    if (Math.abs(scQ.x) > .01 || Math.abs(scQ.z) > .01) sc.y += .3;   // tilted bricks rest on an edge
    // neat pile (row stores at t = 0): a LOW heap at the footprint, hidden
    // behind the hero store from the opening camera (STYLE.md §9: keep piles
    // out of the frame edges)
    const pa = R() * Math.PI * 2, pr = Math.sqrt(R()) * 8;
    const pile = V(Math.cos(pa) * pr, (i % 2) * .6, Math.sin(pa) * pr * .7);
    const pileQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, R() * Math.PI * 2, 0));
    return {
      m, c: s.c, slot, slotQ, slotW, sc, scQ, pile, pileQ, fly: s.fly ?? 0, i,
      from: slot.clone().add(V((R() - .5) * 6, 10 + R() * 4, (R() - .5) * 6)),
      rebuild: 0, scatterStart: 0, asmStart: 0, tipStart: 0, envSlot: -1,
    };
  });
  return { pivot, group, bricks, sx, sz };
}

const hero = buildStore(storeSlots('full'), 0, 0, 11, { scatterR: 14, avoid: [0, 6, 10, 8] });
const ROW_X = [-28, -14, 14, 28];
const rows = ROW_X.map((x, i) => buildStore(storeSlots('simple'), x, -16, 21 + i, { scatterR: 10 }));
// hero rebuilds bottom-up 21–24 s; row stores tip one by one from 9 s, hero last
hero.bricks.forEach(b => {
  b.tipStart = T.fall + 4 * T.tipGap;
  b.scatterStart = b.tipStart + .35 + (b.i % 5) * .06;
  b.rebuild = T.reveal + (b.slot.y / 9.2) * 2.2 + hash(b.i * 3.7) * .3;
});
rows.forEach((st, k) => st.bricks.forEach(b => {
  b.tipStart = T.fall + k * T.tipGap;
  b.scatterStart = b.tipStart + .35 + (b.i % 5) * .06;
  b.asmStart = 3.5 + k * 1.0 + hash(b.i * 7.3) * .8;   // the row multiplies: piles build up into stores
}));
// the envelope's pieces: the red awning plates of the four row stores
const ENV_SLOTS = [
  [-3.5, .3, 4], [3.5, .3, 4], [-3.5, .3, 8], [3.5, .3, 8],
  [-3.75, .7, 4], [3.75, .7, 4], [-3.75, .7, 8], [3.75, .7, 8],
].map(([x, y, z]) => V(x, TOP + y, z));   // on the desk, in front of the store
const envBricks = [];
rows.forEach(st => st.bricks.forEach(b => { if (b.c === COL.red && b.slot.y > 4 && envBricks.length < 8) { b.envSlot = envBricks.length; envBricks.push(b); } }));
// (the red awning plates are the only red bricks above y = 4 in the row stores)

// ---------- coin stack (late fees) ----------
// At t = 0 a neat heap of gold coins beside the store; 5–9 s they stack up
// into a short, wide pile; at the collapse they scatter back near the heap.
// Each coin is a round PLATE (r = 1.5) with a real gap to the next, so the
// stack reads as stacked coins at phone size — the earlier 12 × BRICK
// column (r = 1, coins touching) read as a smooth yellow pole. Seam cues:
// the gap itself (studs show in it), alternating yellow / deep-gold shades,
// and alternating ±0.35 rad rotation so each coin's stud grid sits askew
// to its neighbours. Count, position, land/scatter timing unchanged.
const COINS = 12, COIN_AT = V(13, TOP, 11), COIN_PITCH = PLATE + .3;
const coins = [...Array(COINS)].map((_, i) => {
  const m = mesh(roundGeo(1.5, PLATE), i % 2 ? COL.gold : COL.yellow); scene.add(m);
  const R = mulberry(31 + i);
  const heap = COIN_AT.clone().add(V((R() - .5) * 5, (i % 3) * .7, (R() - .5) * 4));
  const stack = COIN_AT.clone().add(V(0, i * COIN_PITCH, 0));
  const a = R() * Math.PI * 2, r = 2 + R() * 6;
  const sc = COIN_AT.clone().add(V(Math.cos(a) * r, 0, Math.sin(a) * r)); sc.y = groundY(sc.x, sc.z);
  return { m, heap, stack, sc, land: 5.0 + i * .28, scatter: 9.6 + (i % 4) * .15, ry: R() * Math.PI * 2, stackRy: (i % 2 ? .35 : -.35) };
});

// ---------- the hook envelope (the $50m offer, held out) ----------
// Its own small prop: flies in at 0.3 s, hovers toward the store, flies off
// at 2.8 s. The rebuild envelope (15–21 s) is built from the row stores'
// red awning plates instead — the same pieces, rearranged.
const hookEnv = new THREE.Group(); scene.add(hookEnv);
{
  for (const [x, y, z] of [[-3.5, 0, -2], [3.5, 0, -2], [-3.5, 0, 2], [3.5, 0, 2],
    [-3.75, .4, -2], [3.75, .4, -2], [-3.75, .4, 2], [3.75, .4, 2]])
    { const p = plate(7, 4, COL.red, { tile: true }); p.position.set(x, y, z); hookEnv.add(p); }
  // darker-red flap strip across the back half of the top face, so the flat
  // red slab reads as an envelope, not a plank
  const flap = plate(14, 3, '#a31205', { tile: true }); flap.position.set(0, .8, -2.5); hookEnv.add(flap);
  hookEnv.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
}

// ---------- the customer ----------
const cust = makeCustomer(); scene.add(cust.root);
const DOOR = V(3, TOP, 13.5);   // just right of the door, not blocking it (loop pose = opening pose)
const ALONE = V(-18, TOP, 14);  // small and alone in a corner of the frame
const WATCH = V(6, TOP, 12);    // watching the envelope build

// ---------- per-frame state (all pure functions of t) ----------
const arc = (a, b, u, lift) => a.clone().lerp(b, u).add(V(0, Math.sin(Math.PI * u) * lift, 0));
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler();
const RX = a => new THREE.Quaternion().setFromEuler(_e.set(a, 0, 0));

// tipped transform of a store brick at time t (pivot = front-bottom edge)
function tipped(b, st, t) {
  const ang = tipAngle(t, b.tipStart);
  const rel = b.slot.clone().add(V(0, 0, -8));   // group-local → pivot-local
  rel.applyQuaternion(RX(ang));
  const p = V(st.sx, TOP, st.sz + 8).add(rel);
  return { p, q: RX(ang).multiply(b.slotQ) };
}

function setBrick(b, parent, p, q) {
  if (b.m.parent !== parent) parent.add(b.m);
  b.m.position.copy(p); b.m.quaternion.copy(q);
}

// hook: one hero brick flying in on its arc at time t (local coords).
// Extracted so the loop return can ask for the same brick's t = 0 pose.
function heroHook(b, t) {
  const u = seg(t, b.fly, b.fly + .5);
  let p, q = b.slotQ;
  if (u >= 1) { p = b.slot.clone(); const s = seg(t, b.fly + .5, b.fly + .67); p.y += (1 - s) * .35 * (s < .5 ? 1 : .3); }
  else if (u <= 0) p = b.from.clone();
  else { p = arc(b.from, b.slot, eio(u), 5); q = new THREE.Quaternion().setFromEuler(_e.set(Math.sin(u * Math.PI) * .4, 0, 0)); }
  return { p, q };
}

// a brick's frame-1 pose in WORLD coords (pivot un-tipped at t = 0, so the
// group offset is just the store centre + baseplate top)
function at0(b, st, isHero) {
  if (isHero) {
    const o = heroHook(b, 0);
    return { p: o.p.add(V(st.sx, TOP, st.sz)), q: o.q.clone() };
  }
  return { p: b.pile.clone().add(V(st.sx, TOP, st.sz)), q: b.pileQ.clone() };
}

function updateStore(st, t, isHero) {
  // tip pivot follows t (empty once every brick has scattered — harmless)
  st.pivot.rotation.x = tipAngle(t, st.bricks[0].tipStart);
  for (const b of st.bricks) {
    if (t < b.scatterStart) {
      // still part of the store: local transform, the group tips with it
      let p, q = b.slotQ;
      if (isHero && t < T.peak) {   // hook: last bricks fly in on arcs
        ({ p, q } = heroHook(b, t));
      } else if (!isHero && t < T.peak) { p = b.pile.clone(); q = b.pileQ; }   // neat pile at the back of the desk
      else if (!isHero && t < T.fall) {   // the row multiplies: pile → slot
        const u = seg(t, b.asmStart, b.asmStart + .6);
        p = u >= 1 ? b.slot.clone() : arc(b.pile, b.slot, eio(u), 4);
        q = u >= 1 ? b.slotQ : _q1.copy(b.pileQ).slerp(b.slotQ, eio(u)).clone();
        if (u >= 1) { const s = seg(t, b.asmStart + .6, b.asmStart + .77); p.y += (1 - s) * .35 * (s < .5 ? 1 : .3); }
      } else p = b.slot.clone();
      setBrick(b, st.group, p, q);
    } else {
      // scattered: world transform, arcs from the mid-tip pose
      const tp = tipped(b, st, b.scatterStart);
      if (b.envSlot >= 0 && t >= T.rebuild) {
        const slot = ENV_SLOTS[b.envSlot];
        if (t < T.rebuild + b.envSlot * .25 + .45) {
          const u = seg(t, T.rebuild + b.envSlot * .25, T.rebuild + b.envSlot * .25 + .45);
          const p = u <= 0 ? b.sc.clone() : arc(b.sc, slot, eio(u), 4);
          const q = _q1.copy(b.scQ).slerp(_q2.identity(), eio(u)).clone();
          setBrick(b, scene, p, q);
        } else {   // envelope built; slides away 18–21 s
          const su = ss(seg(t, T.slide, T.slide + T.envSlide));
          setBrick(b, scene, slot.clone().add(V(su * 45, 0, 0)), new THREE.Quaternion().setFromEuler(_e.set(0, -su * .12, 0)));
        }
      } else if (isHero && t >= b.rebuild) {   // one store left: bricks fly home
        const u = seg(t, b.rebuild, b.rebuild + .45);
        const p = u >= 1 ? b.slotW.clone() : arc(b.sc, b.slotW, eio(u), 4);
        const q = u >= 1 ? b.slotQ : _q1.copy(b.scQ).slerp(b.slotQ, eio(u)).clone();
        if (u >= 1) { const s = seg(t, b.rebuild + .45, b.rebuild + .62); p.y += (1 - s) * .35 * (s < .5 ? 1 : .3); }
        setBrick(b, scene, p, q);
      } else {
        const u = seg(t, b.scatterStart, b.scatterStart + T.scatterDur);
        if (u >= 1) setBrick(b, scene, b.sc.clone(), b.scQ);
        else {
          const p = arc(tp.p, b.sc, eio(u), 3);
          const q = _q1.copy(tp.q).slerp(b.scQ, eio(u)).clone();
          setBrick(b, scene, p, q);
        }
      }
    }
  }
}

function updateCoins(t) {
  for (const c of coins) {
    if (t < T.peak) { c.m.position.copy(c.heap); c.m.rotation.set(0, c.ry, 0); }
    else if (t < T.fall) {
      const u = seg(t, c.land, c.land + .5);
      c.m.position.copy(u >= 1 ? c.stack.clone() : u <= 0 ? c.heap.clone() : arc(c.heap, c.stack, eio(u), 3));
      // the stack alternates rotation a little, so each coin's stud grid
      // sits askew to its neighbours — another seam cue at phone size
      c.m.rotation.set(0, c.ry + eio(u) * c.stackRy, 0);
      if (u >= 1) { const s = seg(t, c.land + .5, c.land + .67); c.m.position.y += (1 - s) * .3; }
    } else {
      const u = seg(t, c.scatter, c.scatter + .7);
      c.m.position.copy(u >= 1 ? c.sc.clone() : arc(c.stack, c.sc, eio(u), 2.5));
      c.m.rotation.set(u < 1 ? Math.sin(u * Math.PI * 2) * .6 : 0, c.ry + (1 - u) * c.stackRy, u < 1 ? Math.sin(u * Math.PI) * .4 : 0);
    }
  }
}

function updateHookEnv(t) {
  const home = V(0, 6, 16);
  if (t < .3 || t >= 3.4) { hookEnv.visible = false; return; }
  hookEnv.visible = true;
  if (t < .8) { const u = eio(seg(t, .3, .8)); hookEnv.position.copy(arc(V(45, 9, 22), home, u, 3)); }
  else if (t < 2.8) { hookEnv.position.copy(home).add(V(0, Math.sin(t * 3) * .25, 0)); }
  else { const u = eio(seg(t, 2.8, 3.4)); hookEnv.position.copy(arc(home, V(45, 9, 22), u, 3)); }
  hookEnv.rotation.set(.45, .25, 0);   // top face tilted up toward the camera
}

// ---------- the customer ----------
const FWD = ry => V(Math.sin(ry), 0, Math.cos(ry));
function walk(t, t0, t1, A, B, stride = 2.6) {
  const u = seg(t, t0, t1), p = A.clone().lerp(B, u), d = A.distanceTo(B) * u;
  return { p, moving: t > t0 && t < t1, phi: d / stride * Math.PI * 2 };
}
const WONDER = { armL: [-2.2, .45], armR: [-2.2, .45], nod: -.2 };   // arms raised up-forward (opening pose = loop pose)
function customerAt(t) {
  const P = { x: DOOR.x, z: DOOR.z, y: TOP, ry: Math.PI, blink: Math.floor(t * 12) % 37 === 0, ...WONDER };
  let mv = null;
  if (t < 3.2) { /* at the door, watching the bricks fly in */ }
  else if (t < 4.2) { mv = walk(t, 3.2, 4.2, DOOR, V(5, TOP, 12.5)); P.x = mv.p.x; P.z = mv.p.z; P.ry = Math.PI * .8; if (mv.moving) Object.assign(P, walkPose(mv.phi)); }
  else if (t < 7.5) { P.x = 5; P.z = 12.5; P.ry = Math.PI * .7; P.nod = .3; P.look = .25; P.armL = P.armR = [-.3, .08]; }   // browsing the shelves
  else if (t < 8.5) { mv = walk(t, 7.5, 8.5, V(5, TOP, 12.5), V(2, TOP, 13)); P.x = mv.p.x; P.z = mv.p.z; P.ry = Math.PI; if (mv.moving) Object.assign(P, walkPose(mv.phi)); }
  else if (t < 10.2) {   // collapse: runs back, arms flung up in alarm
    mv = walk(t, 9.0, 10.2, V(2, TOP, 13), ALONE, 2.2);
    P.x = mv.p.x; P.z = mv.p.z; P.ry = Math.PI * .9;
    if (mv.moving) Object.assign(P, walkPose(mv.phi, .6));
    P.armL = P.armR = [-.5, 2.6]; P.nod = -.3;
    P.y += Math.sin(seg(t, 9.0, 9.5) * Math.PI) * .8;   // a hop at the start
  } else if (t < 15.5) { P.x = ALONE.x; P.z = ALONE.z; P.ry = Math.PI * .85; P.nod = .45; P.armL = P.armR = [-.1, .05]; }   // small and alone
  else if (t < 17.0) { mv = walk(t, 15.5, 17.0, ALONE, WATCH); P.x = mv.p.x; P.z = mv.p.z; P.ry = Math.PI * .8; if (mv.moving) Object.assign(P, walkPose(mv.phi)); }
  else if (t < 21.0) { P.x = WATCH.x; P.z = WATCH.z; P.ry = Math.PI * .7; P.nod = -.1; P.look = lerp(-.4, .5, ss(seg(t, 18, 21))); P.armL = P.armR = [-.2, .1]; }   // watching the envelope slide away
  else if (t < 24.5) { mv = walk(t, 22.0, 24.0, WATCH, V(8, TOP, 14)); P.x = mv.p.x; P.z = mv.p.z; P.ry = Math.PI * .8; if (mv.moving) Object.assign(P, walkPose(mv.phi)); else { P.x = 8; P.z = 14; P.nod = -.15; P.armL = P.armR = [-.2, .1]; } }
  else if (t < 25.5) { mv = walk(t, 24.5, 25.5, V(8, TOP, 14), DOOR); P.x = mv.p.x; P.z = mv.p.z; P.ry = Math.PI; if (mv.moving) Object.assign(P, walkPose(mv.phi)); }
  else { /* back at the door — the loop pose */ }
  return P;
}

// ---------- camera (on ones; first and last keys are the same pose) ----------
const _posT = track(CAM.map(k => [k[0], k[2]])), _lookT = track(CAM.map(k => [k[0], k[3]])),
  _fovT = track(CAM.map(k => [k[0], [k[4]]])), _aperT = track(CAM.map(k => [k[0], [k[5]]]));
const camTrack = { pos: t => _posT(t), look: t => _lookT(t), fov: t => _fovT(t)[0], aper: t => _aperT(t)[0] };
function cam(t0) {
  const pos = V(...camTrack.pos(t0)), look = V(...camTrack.look(t0));
  const sh = seg(t0, T.fall, T.fall + .2) * (1 - seg(t0, T.fall + .4, 10.0)), fr = Math.floor(t0 * 30);
  if (sh > 0) pos.add(V(hash(fr) - .5, hash(fr + 99) - .5, 0).multiplyScalar(sh * .7));   // handheld shake on the collapse
  camera.position.copy(pos); camera.fov = camTrack.fov(t0); camera.updateProjectionMatrix(); camera.lookAt(look);
  const k = set.key, span = t0 >= 21 && t0 < 26 ? 95 : t0 >= 3 && t0 < 9 ? 60 : 32;
  k.target.position.copy(look); k.position.copy(look).add(V(-60, 110, 50)); k.target.updateMatrixWorld();
  Object.assign(k.shadow.camera, { left: -span, right: span, top: span, bottom: -span }); k.shadow.camera.updateProjectionMatrix();
  post.dof.focus = camera.position.distanceTo(look); post.dof.aper = camTrack.aper(t0); post.dof.maxCoc = 16;
  // warm window glow: in for the reveal, out again so frame 899 matches frame 0
  const gIn = ss(seg(t0, T.glowIn[0], T.glowIn[1])), gOut = ss(seg(t0, T.glowOut[0], T.glowOut[1]));
  set.glow.intensity = 60 + (380 - 60) * (gIn - gOut);
}

// ---------- 2D layer: title, fact labels, subtitles, question ----------
const ov = document.getElementById('ov'), g = ov.getContext('2d');
function brickIcon(x, y, s = 1, col = '#f2cd37') {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col; g.beginPath(); g.roundRect(0, 8, 58, 26, 5); g.fill();
  g.beginPath(); g.roundRect(7, 0, 18, 10, 3); g.roundRect(33, 0, 18, 10, 3); g.fill(); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 28, 58, 6); g.restore();
}
function pill(text, y, icon = '#f2cd37', size = 56) {
  g.font = `600 ${size}px Fredoka`;
  const tw = g.measureText(text).width, pw = Math.min(tw + 150, W - 80), ph = 84, x = (W - pw) / 2;
  g.fillStyle = 'rgba(18,20,26,.62)'; g.beginPath(); g.roundRect(x, y, pw, ph, 42); g.fill();
  brickIcon(x + 30, y + 21, 1, icon);
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(text, x + 110, y + ph / 2 + 2);
  return { x, y, pw, ph };
}
function labelIn(t, win, dur = .25) {   // pop in on 12 fps steps, fade out at the end
  const [a, b] = win;
  return t < a || t >= b ? 0 : Math.min(ss(seg(q(t), a, a + dur)), 1 - seg(t, b - .3, b));
}
function wrap(text, size, maxW) {
  g.font = `600 ${size}px Fredoka`;
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;   // never truncate: the shrink loop below reduces the size
}
function subtitle(t) {
  const v = VO.find(v => t >= v.t - .05 && t < Math.min(v.t + v.dur + .5, 29.6));
  if (!v) return;
  let size = 44, lines = wrap(v.en, size, W - 220);
  while (lines.length > 2 && size > 28) { size -= 2; lines = wrap(v.en, size, W - 220); }
  const lh = 52, ph = lines.length * lh + 36, y = 1330 - (lines.length - 1) * lh;
  g.font = `600 ${size}px Fredoka`;
  const tw = Math.max(...lines.map(l => g.measureText(l).width)), pw = tw + 150, x = (W - pw) / 2;
  g.fillStyle = 'rgba(18,20,26,.62)'; g.beginPath(); g.roundRect(x, y, pw, ph, 42); g.fill();
  brickIcon(x + 30, y + ph / 2 - 13, 1);
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'left';
  lines.forEach((l, i) => g.fillText(l, x + 110, y + 36 + i * lh + lh / 2 - 4));
}
function hud(t) {
  g.clearRect(0, 0, W, H);
  const aT = labelIn(t, T.title);
  if (aT > 0) {   // hook title, pops in stepped at 12 fps
    g.save(); g.globalAlpha = aT; g.translate(W / 2, 430); g.scale(1, 1);
    g.font = '700 92px Fredoka'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 20; g.shadowOffsetY = 5; g.fillStyle = '#fff';
    g.fillText('THE STORE THAT', 0, -52); g.fillText('SAID NO TO NETFLIX', 0, 52);
    g.restore();
  }
  const aO = labelIn(t, T.offer); if (aO > 0) { g.save(); g.globalAlpha = aO; pill('$50M OFFER · 2000', 600, '#c91a09'); g.restore(); }
  const aS = labelIn(t, T.stores); if (aS > 0) { g.save(); g.globalAlpha = aS; pill('9,094 STORES · PEAK 2004', 420); g.restore(); }
  const aF = labelIn(t, T.fees); if (aF > 0) { g.save(); g.globalAlpha = aF; pill('$800M LATE FEES · 2000', 540, '#f2cd37'); g.restore(); }
  const aB = labelIn(t, T.bankrupt); if (aB > 0) { g.save(); g.globalAlpha = aB; pill('BANKRUPT · 23 SEPTEMBER 2010', 420, '#c91a09', 52); g.restore(); }
  const aD = labelIn(t, T.sold); if (aD > 0) { g.save(); g.globalAlpha = aD; pill('SOLD · $320M · 2011', 420, '#c91a09'); g.restore(); }
  const a1 = labelIn(t, T.oneStore); if (a1 > 0) { g.save(); g.globalAlpha = a1; pill('ONE STORE LEFT · BEND, OREGON', 420, '#237841', 52); g.restore(); }
  const aQ = labelIn(t, T.question, .4);
  if (aQ > 0) {   // closing question, fades out by 29.7 so frame 899 is clean
    g.save(); g.globalAlpha = aQ; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 84px Fredoka'; g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 20; g.shadowOffsetY = 5; g.fillStyle = '#fff';
    g.fillText('What was your', W / 2, 660); g.fillText('Friday night ritual?', W / 2, 760);
    g.restore();
  }
  subtitle(t);
}

function render(t0) {
  const t = q(t0);
  updateStore(hero, t, true);
  rows.forEach(st => updateStore(st, t, false));
  updateCoins(t);
  updateHookEnv(t0);
  // loop return: 28.0–29.9 s the film rewinds to its frame-1 state, so frame
  // 899 matches frame 0 — roof bricks rise back to their fly-in spots, row
  // bricks re-pile, coins re-heap. Camera, customer, glow and overlays
  // already match at both ends. (Bricks move on ones here, like all flying
  // bricks, so this uses the unquantized t0.)
  if (t0 > 28.0) {
    const k = eio(seg(t0, 28.0, 29.9));
    for (const [st, isHero] of [[hero, true], ...rows.map(s => [s, false])])
      for (const b of st.bricks) { const o = at0(b, st, isHero); b.m.position.lerp(o.p, k); b.m.quaternion.slerp(o.q, k); }
    for (const c of coins) c.m.position.lerp(c.heap, k);
  }
  const P = customerAt(t); cust.pose(P);
  cam(t0);
  post.composer.render();
  hud(t0);
}

// ---------- sound-effect events (for mix.py) ----------
function events() {
  const ev = [], add = (type, t, o = {}) => ev.push({ type, t: +t.toFixed(3), ...o });
  add('title', T.title[0]);
  add('musicCut', T.fall); add('musicReturn', T.reveal);
  hero.bricks.filter(b => b.fly >= 0).forEach(b => { add('whoosh', qc(b.fly - .4), { v: .5 }); add('click', qc(b.fly + .5), { v: .9 }); });
  coins.forEach(c => { add('whoosh', qc(c.land - .4), { v: .4 }); add('click', qc(c.land + .5), { v: .8 }); });
  rows.forEach(st => st.bricks.filter((b, i) => i % 4 === 0).forEach(b => { add('whoosh', qc(b.asmStart - .3), { v: .4 }); add('click', qc(b.asmStart + .6), { v: .7 }); }));
  for (let k = 0; k < 7; k++) add('creak', T.fall + .15 + k * .22, { v: .3 + k * .1 });
  add('crash', qc(T.fall + 4 * T.tipGap + .45));
  for (let k = 0; k < 26; k++) add('clack', T.fall + .5 + Math.pow(k / 26, 1.6) * 2.2 + hash(k) * .08, { v: 1 - k / 30 });
  add('thump', qc(T.scatterEnd + .4), { v: .5 });
  envBricks.forEach(b => { add('whoosh', qc(T.rebuild + b.envSlot * .25 - .3), { v: .5 }); add('click', qc(T.rebuild + b.envSlot * .25 + .45), { v: .9 }); });
  add('whoosh', T.slide, { v: .7 });
  hero.bricks.filter((b, i) => i % 3 === 0).forEach(b => { add('whoosh', qc(b.rebuild - .3), { v: .4 }); add('click', qc(b.rebuild + .45), { v: .7 }); });
  add('ding', 22.0);
  add('click', qc(24.2), { v: 1.1 });
  add('whoosh', 28.0, { v: .4 }); add('click', qc(29.9), { v: .6 });   // loop return: bricks rewind to frame 1
  let last = null;   // footsteps: sampled from the performance
  for (let f = 0; f < DUR * 12; f++) {
    const t = f / 12, P = customerAt(t);
    const l = P.legs?.[0] ?? 0, s = Math.sign(l);
    if (last !== null && s !== 0 && s !== last && Math.abs(l) > .05) add('step', t, { v: .5 });
    if (s !== 0) last = s;
  }
  return ev.sort((a, b) => a.t - b.t);
}

window.render = render; window.DUR = DUR; window.EV = events(); window.DBG = { camera, cust, post };
await document.fonts.load('600 44px Fredoka'); await document.fonts.load('700 92px Fredoka');
render(parseFloat(new URLSearchParams(location.search).get('t') ?? '1'));
window.READY = true;
