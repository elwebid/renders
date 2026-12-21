// Submersible Titan composite pressure cylinder (1 unit = 1 cm = 10 mm).
// Verified particulars (NTSB MIR-25-36):
//   L = 254 cm (2.54 m), R_IN = 71.0 cm (1,420 mm ID), WALL = 12.7 cm (127 mm / 5.0 in).
//   5 concentric carbon-fiber cure shells representing 5 autoclave cures;
//   zero full-scale cyclic pressure testing across 5 autoclave cures, winter storage, and rough towing.
import * as THREE from 'three';
import { clamp } from '/core/lib.js';
import { addGroup, cylX, ring, setS, makeMat, ACC_HEX } from './common.js';

export const L_CYL = 254.0;
export const HALF_L = L_CYL / 2;
export const R_IN = 71.0;
export const WALL = 12.7;
export const R_OUT = R_IN + WALL;
export const N_PLY = 5;
export const PLY_PITCH = WALL / N_PLY;
export const PLY_THICK = 2.34;
export const THETA_TOP = 0.78;
export const THETA_BOT = -0.22;
export const THETA_START = THETA_TOP;
export const THETA_END = Math.PI * 2 + THETA_BOT;

function makeShellSector(r0, r1, x0, x1, t0, t1, nx, nt, sFn = () => 0) {
  const pos = [], norm = [], face = [], aS = [], aR = [];
  const pt = (x, th, r) => [x, r * Math.sin(th), r * Math.cos(th)];
  const pushTri = (p0, p1, p2, n, ft, s0, s1, s2) => {
    pos.push(...p0, ...p1, ...p2);
    norm.push(...n, ...n, ...n);
    face.push(ft, ft, ft);
    aS.push(s0, s1, s2);
    aR.push(0, 0, 0);
  };

  for (let ix = 0; ix < nx; ix++) {
    const xa = x0 + (x1 - x0) * ix / nx;
    const xb = x0 + (x1 - x0) * (ix + 1) / nx;
    for (let it = 0; it < nt; it++) {
      const ta = t0 + (t1 - t0) * it / nt;
      const tb = t0 + (t1 - t0) * (it + 1) / nt;
      const n0 = [0, Math.sin(ta), Math.cos(ta)], n1 = [0, Math.sin(tb), Math.cos(tb)];
      const p00 = pt(xa, ta, r1), p10 = pt(xb, ta, r1), p11 = pt(xb, tb, r1), p01 = pt(xa, tb, r1);
      const s00 = sFn(xa, ta), s10 = sFn(xb, ta), s11 = sFn(xb, tb), s01 = sFn(xa, tb);
      // Outer
      pos.push(...p00, ...p10, ...p11, ...p00, ...p11, ...p01);
      norm.push(...n0, ...n0, ...n1, ...n0, ...n1, ...n1);
      face.push(0, 0, 0, 0, 0, 0);
      aS.push(s00, s10, s11, s00, s11, s01);
      aR.push(0, 0, 0, 0, 0, 0);
      // Inner
      const q00 = pt(xa, ta, r0), q10 = pt(xb, ta, r0), q11 = pt(xb, tb, r0), q01 = pt(xa, tb, r0);
      const m0 = [0, -Math.sin(ta), -Math.cos(ta)], m1 = [0, -Math.sin(tb), -Math.cos(tb)];
      pos.push(...q00, ...q01, ...q11, ...q00, ...q11, ...q10);
      norm.push(...m0, ...m1, ...m1, ...m0, ...m1, ...m0);
      face.push(0, 0, 0, 0, 0, 0);
      aS.push(s00, s01, s11, s00, s11, s10);
      aR.push(0, 0, 0, 0, 0, 0);
    }
  }
  // Axial ends (ft = 2)
  for (let it = 0; it < nt; it++) {
    const ta = t0 + (t1 - t0) * it / nt;
    const tb = t0 + (t1 - t0) * (it + 1) / nt;
    const sa = sFn(x1, ta), sb = sFn(x1, tb);
    pushTri(pt(x1, ta, r0), pt(x1, tb, r0), pt(x1, tb, r1), [1, 0, 0], 2, sa, sb, sb);
    pushTri(pt(x1, ta, r0), pt(x1, tb, r1), pt(x1, ta, r1), [1, 0, 0], 2, sa, sb, sa);
    pushTri(pt(x0, ta, r0), pt(x0, ta, r1), pt(x0, tb, r1), [-1, 0, 0], 2, sa, sa, sb);
    pushTri(pt(x0, ta, r0), pt(x0, tb, r1), pt(x0, tb, r0), [-1, 0, 0], 2, sa, sb, sb);
  }
  // Longitudinal cutaway faces (ft = 1 -> 45° screen-space cross-section hatching!)
  if (Math.abs(t1 - t0) < Math.PI * 2 - 1e-4) {
    const nA = [0, -Math.cos(t0), Math.sin(t0)];
    const nB = [0, Math.cos(t1), -Math.sin(t1)];
    for (let ix = 0; ix < nx; ix++) {
      const xa = x0 + (x1 - x0) * ix / nx;
      const xb = x0 + (x1 - x0) * (ix + 1) / nx;
      const sa = sFn(xa, t0), sb = sFn(xb, t0);
      pushTri(pt(xa, t0, r0), pt(xb, t0, r0), pt(xb, t0, r1), nA, 1, sa, sb, sb);
      pushTri(pt(xa, t0, r0), pt(xb, t0, r1), pt(xa, t0, r1), nA, 1, sa, sb, sa);
      pushTri(pt(xa, t1, r0), pt(xa, t1, r1), pt(xb, t1, r1), nB, 1, sa, sa, sb);
      pushTri(pt(xa, t1, r0), pt(xb, t1, r1), pt(xb, t1, r0), nB, 1, sa, sb, sb);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  g.setAttribute('aFace', new THREE.Float32BufferAttribute(face, 1));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1));
  g.setAttribute('aR', new THREE.Float32BufferAttribute(aR, 1));
  return g;
}

function makeTitaniumDome(signX, M) {
  const g = new THREE.Group();
  // Flange interface ring with bolt studs
  const fx = signX * HALF_L;
  const ringG = new THREE.CylinderGeometry(R_OUT + 2.8, R_OUT + 2.8, 18.0, 36).rotateZ(Math.PI / 2).translate(fx + signX * 9.0, 0, 0);
  const bolts = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const by = (R_OUT + 2.8) * Math.sin(a), bz = (R_OUT + 2.8) * Math.cos(a);
    const b = new THREE.CylinderGeometry(1.7, 1.7, 3.2, 8);
    b.rotateX(Math.PI / 2);
    b.rotateX(-a);
    b.translate(fx + signX * 9.0, by, bz);
    bolts.push(b);
  }
  addGroup(g, [ringG], M.metal2);
  addGroup(g, bolts, M.mid);

  // Hemispherical end cap dome
  const phiStart = signX > 0 ? 0 : Math.PI;
  const dome = new THREE.SphereGeometry(R_OUT + 0.8, 32, 18, phiStart, Math.PI, 0, Math.PI);
  dome.rotateY(Math.PI / 2);
  dome.translate(fx + signX * 18.0, 0, 0);
  addGroup(g, [dome], M.metal);

  if (signX > 0) {
    // Forward acrylic viewport bezel
    addGroup(g, [
      cylX(28.5, 10.0, fx + 92.0, 0, 0, 28),
      cylX(22.0, 12.0, fx + 95.5, 0, 0, 28),
    ], M.dark);
  }
  return g;
}

export function buildTitan(U, M) {
  const root = new THREE.Group();
  root.name = 'titan';

  const crackU = { value: 0 };
  const seamPath = { value: 0 };
  const M_CRACK = makeMat(U, ACC_HEX, { kind: 9, crack: crackU });
  const M_SEAM = makeMat(U, ACC_HEX, { kind: 3, hex0: 0xd6d6d2, path: seamPath });

  // 5 concentric carbon-fiber cure shells (each individually movable in Beat 7!)
  const plyGroups = [];
  for (let i = 0; i < N_PLY; i++) {
    const pg = new THREE.Group();
    const r0 = R_IN + i * PLY_PITCH;
    const r1 = r0 + PLY_THICK;
    const shell = makeShellSector(r0, r1, -HALF_L, HALF_L, THETA_START, THETA_END, 22, 30);
    addGroup(pg, [shell], i % 2 === 0 ? M.ply : M.plyAlt);
    root.add(pg);
    plyGroups.push(pg);
  }

  // Removable cutaway plug sector (closed in PAPER MODEL B6, lifted away in B7–B8)
  const plugG = new THREE.Group();
  addGroup(plugG, [
    makeShellSector(R_IN, R_OUT, -HALF_L + 0.5, HALF_L - 0.5, THETA_BOT + 0.01, THETA_TOP - 0.01, 14, 14),
  ], M.white);
  root.add(plugG);

  // 4 interlaminar autoclave cure-seam ribbons (#FF4D1A) along the exposed upper cut edge
  const seamG = new THREE.Group();
  for (let i = 1; i < N_PLY; i++) {
    const rMid = R_IN + i * PLY_PITCH - 0.08;
    const rib = makeShellSector(rMid - 0.35, rMid + 0.35, -HALF_L + 2, HALF_L - 2, THETA_TOP - 0.015, THETA_TOP + 0.09, 24, 4, (x) => (x + HALF_L) / L_CYL);
    addGroup(seamG, [rib], M_CRACK);
  }
  root.add(seamG);

  // Highlighted outer cure rings (4 axial cure seams) for B7
  const cureRingsG = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const cx = -HALF_L + (i + 1) * (L_CYL / 5);
    const rg = ring(R_OUT - 0.4, R_OUT + 1.0, 2.2, 0, 0, 0, 36);
    rg.rotateZ(Math.PI / 2);
    rg.translate(cx, 0, 0);
    addGroup(cureRingsG, [setS(rg, () => i / 4)], M_SEAM);
  }
  root.add(cureRingsG);

  // Titanium end-caps + viewport
  const capFwdG = makeTitaniumDome(1, M);
  const capAftG = makeTitaniumDome(-1, M);
  root.add(capFwdG, capAftG);

  // 4th-tier diagrammatic 1/3-scale ghost cylinder (PAPER MODEL B6)
  const ghostG = new THREE.Group();
  const gScale = 0.35;
  addGroup(ghostG, [
    cylX(R_OUT * gScale, L_CYL * gScale, 0, 0, 0, 24),
  ], M.diag);
  ghostG.position.set(165, 92, -35);
  root.add(ghostG);

  const P = {
    seamTop: [0, R_OUT * Math.sin(THETA_TOP), R_OUT * Math.cos(THETA_TOP)],
    plyEdge: [28, (R_IN + WALL * 0.5) * Math.sin(THETA_TOP), (R_IN + WALL * 0.5) * Math.cos(THETA_TOP)],
    capFwd: [HALF_L + 40, 25, 25],
    capAft: [-HALF_L - 40, 25, 25],
    ghost: [165, 92, -35],
    center: [0, 0, 0],
  };

  function setState({ capOpen = 0, plySep = 0, plugOpen = 0, crack = 0, seamAcc = 0, ghostVis = 0 }) {
    capFwdG.position.x = capOpen * 68;
    capAftG.position.x = -capOpen * 68;
    for (let i = 0; i < N_PLY; i++) {
      // Staggered sequential lift on each cure shell
      const k = clamp((plySep * 1.45) - i * 0.12);
      const lift = (i - 2) * 14.5 * k;
      plyGroups[i].position.set((i - 2) * 10.5 * k, lift, 0);
    }
    plugG.visible = plugOpen < 0.99;
    plugG.position.set(0, plugOpen * 160, plugOpen * 140);
    seamG.visible = crack > 0.01;
    crackU.value = crack;
    seamPath.value = seamAcc;
    ghostG.visible = ghostVis > 0.01;
    ghostG.scale.setScalar(clamp(ghostVis, 0.01, 1));
  }

  return { root, plyGroups, capFwdG, capAftG, plugG, ghostG, P, setState };
}
