// Procedural 3D schematic geometry for ep04-scene-06 (1 unit = 10 mm = 1 cm).
// - 5 concentric carbon-fiber composite pressure-cylinder plies (L = 254 cm, R_IN = 71.0 cm, R_OUT = 83.7 cm -> 127 mm / 5.0 in wall)
// - Explicit cutaway window [THETA_BOT = -0.22 rad .. THETA_TOP = +0.76 rad] exposing 5-ply cross-sections right adjacent to the buckling zone
// - Removable cutaway plug sector (used cleanly during Dive 88 descent)
// - Forward & aft titanium interface rings + hemispherical domes + conical acrylic viewport
// - 4th-tier diagrammatic outer fairing & landing skids (alpha = 0.5)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const L_CYL = 254.0;      // 2.54 m cylindrical composite pressure vessel
export const HALF_L = L_CYL / 2; // 127.0 cm
export const R_IN = 71.0;        // 1,420 mm inner diameter -> 71.0 cm inner radius
export const WALL = 12.7;        // 127 mm = 5.0 in wall thickness
export const R_OUT = R_IN + WALL;// 83.7 cm outer radius
export const N_PLY = 5;
export const PLY_PITCH = WALL / N_PLY; // 2.54 cm per ply
export const PLY_THICK = 2.38;         // 0.16 cm micro-recess between plies for clean edge separation

// Cutaway open arc: open from THETA_BOT (-0.22 rad) to THETA_TOP (+0.76 rad) on camera-facing +Z side;
// solid main cylinder spans THETA_TOP (+0.76) -> 2*PI + THETA_BOT (+6.063)
export const THETA_TOP = 0.76;
export const THETA_BOT = -0.22;
export const THETA_START = THETA_TOP;
export const THETA_END = Math.PI * 2 + THETA_BOT;
export const BUCKLE_THETA = 1.02; // centered just above THETA_TOP cut face so cross-section & 3D lobes show together
export const BUCKLE_X = 24.0;     // forward-of-center weakened zone

function makeShellSector(r0, r1, x0, x1, t0, t1, layer, nx, nt, sFn, rFn) {
  const pos = [], norm = [], cyl = [], face = [], aS = [], aR = [];
  const pushTri = (p0, p1, p2, n, c0, c1, c2, ft, s0, s1, s2, rv0, rv1, rv2) => {
    pos.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
    norm.push(n[0], n[1], n[2], n[0], n[1], n[2], n[0], n[1], n[2]);
    cyl.push(c0[0], c0[1], c0[2], c0[3], c1[0], c1[1], c1[2], c1[3], c2[0], c2[1], c2[2], c2[3]);
    face.push(ft, ft, ft);
    aS.push(s0, s1, s2);
    aR.push(rv0, rv1, rv2);
  };
  const pt = (x, th, r) => [x, r * Math.sin(th), r * Math.cos(th)];
  const cy = (x, th, r) => [x, th, r, layer];

  // Outer (r1) & Inner (r0) cylindrical walls (ft = 0.0)
  for (let ix = 0; ix < nx; ix++) {
    const xa = x0 + (x1 - x0) * ix / nx;
    const xb = x0 + (x1 - x0) * (ix + 1) / nx;
    for (let it = 0; it < nt; it++) {
      const ta = t0 + (t1 - t0) * it / nt;
      const tb = t0 + (t1 - t0) * (it + 1) / nt;
      // Outer surface (+r) — smooth vertex normals along curved wall
      {
        const n00 = [0, Math.sin(ta), Math.cos(ta)], n11 = [0, Math.sin(tb), Math.cos(tb)];
        const p00 = pt(xa, ta, r1), p10 = pt(xb, ta, r1), p11 = pt(xb, tb, r1), p01 = pt(xa, tb, r1);
        const c00 = cy(xa, ta, r1), c10 = cy(xb, ta, r1), c11 = cy(xb, tb, r1), c01 = cy(xa, tb, r1);
        const s00 = sFn(xa, ta, layer), s10 = sFn(xb, ta, layer), s11 = sFn(xb, tb, layer), s01 = sFn(xa, tb, layer);
        const rv00 = rFn(xa, ta), rv10 = rFn(xb, ta), rv11 = rFn(xb, tb), rv01 = rFn(xa, tb);
        pos.push(...p00, ...p10, ...p11, ...p00, ...p11, ...p01);
        norm.push(...n00, ...n00, ...n11, ...n00, ...n11, ...n11);
        cyl.push(...c00, ...c10, ...c11, ...c00, ...c11, ...c01);
        face.push(0, 0, 0, 0, 0, 0);
        aS.push(s00, s10, s11, s00, s11, s01);
        aR.push(rv00, rv10, rv11, rv00, rv11, rv01);
      }
      // Inner surface (-r) — smooth vertex normals
      {
        const n00 = [0, -Math.sin(ta), -Math.cos(ta)], n11 = [0, -Math.sin(tb), -Math.cos(tb)];
        const p00 = pt(xa, ta, r0), p10 = pt(xb, ta, r0), p11 = pt(xb, tb, r0), p01 = pt(xa, tb, r0);
        const c00 = cy(xa, ta, r0), c10 = cy(xb, ta, r0), c11 = cy(xb, tb, r0), c01 = cy(xa, tb, r0);
        const s00 = sFn(xa, ta, layer), s10 = sFn(xb, ta, layer), s11 = sFn(xb, tb, layer), s01 = sFn(xa, tb, layer);
        const rv00 = rFn(xa, ta), rv10 = rFn(xb, ta), rv11 = rFn(xb, tb), rv01 = rFn(xa, tb);
        pos.push(...p00, ...p01, ...p11, ...p00, ...p11, ...p10);
        norm.push(...n00, ...n11, ...n11, ...n00, ...n11, ...n00);
        cyl.push(...c00, ...c01, ...c11, ...c00, ...c11, ...c10);
        face.push(0, 0, 0, 0, 0, 0);
        aS.push(s00, s01, s11, s00, s11, s10);
        aR.push(rv00, rv01, rv11, rv00, rv11, rv10);
      }
    }
  }

  // Axial end caps x = x1 (+X) and x = x0 (-X) (ft = 2.0)
  for (let it = 0; it < nt; it++) {
    const ta = t0 + (t1 - t0) * it / nt;
    const tb = t0 + (t1 - t0) * (it + 1) / nt;
    // Forward cap (+X)
    {
      const n = [1, 0, 0];
      const p0a = pt(x1, ta, r0), p0b = pt(x1, tb, r0), p1b = pt(x1, tb, r1), p1a = pt(x1, ta, r1);
      const c0a = cy(x1, ta, r0), c0b = cy(x1, tb, r0), c1b = cy(x1, tb, r1), c1a = cy(x1, ta, r1);
      const sa = sFn(x1, ta, layer), sb = sFn(x1, tb, layer);
      const ra = rFn(x1, ta), rb = rFn(x1, tb);
      pushTri(p0a, p0b, p1b, n, c0a, c0b, c1b, 2.0, sa, sb, sb, ra, rb, rb);
      pushTri(p0a, p1b, p1a, n, c0a, c1b, c1a, 2.0, sa, sb, sa, ra, rb, ra);
    }
    // Aft cap (-X)
    {
      const n = [-1, 0, 0];
      const p0a = pt(x0, ta, r0), p0b = pt(x0, tb, r0), p1b = pt(x0, tb, r1), p1a = pt(x0, ta, r1);
      const c0a = cy(x0, ta, r0), c0b = cy(x0, tb, r0), c1b = cy(x0, tb, r1), c1a = cy(x0, ta, r1);
      const sa = sFn(x0, ta, layer), sb = sFn(x0, tb, layer);
      const ra = rFn(x0, ta), rb = rFn(x0, tb);
      pushTri(p0a, p1a, p1b, n, c0a, c1a, c1b, 2.0, sa, sa, sb, ra, ra, rb);
      pushTri(p0a, p1b, p0b, n, c0a, c1b, c0b, 2.0, sa, sb, sb, ra, rb, rb);
    }
  }

  // Cutaway longitudinal faces at t0 (ft = 1.0, normal -Tt) and t1 (ft = 1.0, normal +Tt)
  if (Math.abs(t1 - t0) < Math.PI * 2 - 1e-4) {
    const nA = [0, -Math.cos(t0), Math.sin(t0)];
    const nB = [0, Math.cos(t1), -Math.sin(t1)];
    for (let ix = 0; ix < nx; ix++) {
      const xa = x0 + (x1 - x0) * ix / nx;
      const xb = x0 + (x1 - x0) * (ix + 1) / nx;
      // Cut face at t0
      {
        const p00 = pt(xa, t0, r0), p10 = pt(xb, t0, r0), p11 = pt(xb, t0, r1), p01 = pt(xa, t0, r1);
        const c00 = cy(xa, t0, r0), c10 = cy(xb, t0, r0), c11 = cy(xb, t0, r1), c01 = cy(xa, t0, r1);
        const sa = sFn(xa, t0, layer), sb = sFn(xb, t0, layer);
        const ra = rFn(xa, t0), rb = rFn(xb, t0);
        pushTri(p00, p10, p11, nA, c00, c10, c11, 1.0, sa, sb, sb, ra, rb, rb);
        pushTri(p00, p11, p01, nA, c00, c11, c01, 1.0, sa, sb, sa, ra, rb, ra);
      }
      // Cut face at t1
      {
        const p00 = pt(xa, t1, r0), p10 = pt(xb, t1, r0), p11 = pt(xb, t1, r1), p01 = pt(xa, t1, r1);
        const c00 = cy(xa, t1, r0), c10 = cy(xb, t1, r0), c11 = cy(xb, t1, r1), c01 = cy(xa, t1, r1);
        const sa = sFn(xa, t1, layer), sb = sFn(xb, t1, layer);
        const ra = rFn(xa, t1), rb = rFn(xb, t1);
        pushTri(p00, p01, p11, nB, c00, c01, c11, 1.0, sa, sa, sb, ra, ra, rb);
        pushTri(p00, p11, p10, nB, c00, c11, c10, 1.0, sa, sb, sb, ra, rb, rb);
      }
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  g.setAttribute('aCyl', new THREE.Float32BufferAttribute(cyl, 4));
  g.setAttribute('aFace', new THREE.Float32BufferAttribute(face, 1));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1));
  g.setAttribute('aR', new THREE.Float32BufferAttribute(aR, 1));
  return g;
}

// Interlaminar delamination crack ribbon nestled inside the gap between ply `gapIdx` (0..3) and `gapIdx+1`
// Positioned right at the cutaway face edge so the crack propagates along x and into the cylinder wall.
function makeCrackRibbon(rMid, x0, x1, thEdge, depthTheta, layer, sMode) {
  const pos = [], norm = [], cyl = [], face = [], aS = [], aR = [];
  const nx = 36, nt = 6;
  const tA = thEdge, tB = thEdge + depthTheta;
  const pt = (x, th, r) => [x, r * Math.sin(th), r * Math.cos(th)];
  const cy = (x, th, r) => [x, th, r, layer];
  const sAt = (x, th) => {
    const uX = (x - x0) / (x1 - x0);
    if (sMode === 'dive80') return 0.05 + 0.30 * Math.abs(x - BUCKLE_X) / 90.0; // parameter 0.05..0.35
    if (sMode === 'dive82') return 0.38 + 0.32 * uX;                            // parameter 0.38..0.70
    return 0.72 + 0.28 * Math.min(1, Math.abs(th - tA) / Math.abs(depthTheta)); // 0.72..1.00
  };
  const h = 0.075; // thin luminous crack seam nestled cleanly inside the 0.16 cm ply gap
  const tEdge = thEdge - 0.002; // step 0.002 rad toward cutaway window so edge face stays crisp without z-fighting
  for (let ix = 0; ix < nx; ix++) {
    const xa = x0 + (x1 - x0) * ix / nx;
    const xb = x0 + (x1 - x0) * (ix + 1) / nx;
    for (let it = 0; it < nt; it++) {
      const ta = tA + (tB - tA) * it / nt;
      const tb = tA + (tB - tA) * (it + 1) / nt;
      // Front-edge ribbon face (visible at cutaway face when it === 0) + radial top/bottom seam faces
      const rLo = rMid - h, rHi = rMid + h;
      const pushQ = (p0, p1, p2, p3, n, c0, c1, c2, c3, s0, s1) => {
        pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
        for (let k = 0; k < 6; k++) norm.push(...n);
        cyl.push(...c0, ...c1, ...c2, ...c0, ...c2, ...c3);
        face.push(0, 0, 0, 0, 0, 0);
        aS.push(s0, s1, s1, s0, s1, s0);
        aR.push(0, 0, 0, 0, 0, 0);
      };
      const sa = sAt(xa, ta), sb = sAt(xb, tb);
      // Outer seam face
      pushQ(pt(xa, ta, rHi), pt(xb, ta, rHi), pt(xb, tb, rHi), pt(xa, tb, rHi),
        [0, Math.sin(ta), Math.cos(ta)], cy(xa, ta, rHi), cy(xb, ta, rHi), cy(xb, tb, rHi), cy(xa, tb, rHi), sa, sb);
      // Inner seam face
      pushQ(pt(xa, ta, rLo), pt(xa, tb, rLo), pt(xb, tb, rLo), pt(xb, ta, rLo),
        [0, -Math.sin(ta), -Math.cos(ta)], cy(xa, ta, rLo), cy(xa, tb, rLo), cy(xb, tb, rLo), cy(xb, ta, rLo), sa, sb);
      // Exposed cutaway edge strip
      if (it === 0) {
        const nE = [0, -Math.cos(tEdge), Math.sin(tEdge)];
        const hEdge = 0.15;
        pushQ(pt(xa, tEdge, rMid - hEdge), pt(xb, tEdge, rMid - hEdge), pt(xb, tEdge, rMid + hEdge), pt(xa, tEdge, rMid + hEdge),
          nE, cy(xa, tEdge, rMid - hEdge), cy(xb, tEdge, rMid - hEdge), cy(xb, tEdge, rMid + hEdge), cy(xa, tEdge, rMid + hEdge), sa, sb);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  g.setAttribute('aCyl', new THREE.Float32BufferAttribute(cyl, 4));
  g.setAttribute('aFace', new THREE.Float32BufferAttribute(face, 1));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1));
  g.setAttribute('aR', new THREE.Float32BufferAttribute(aR, 1));
  return g;
}

function prepStatic(g, layer = 0, faceType = 0, sVal = 0, rVal = 0) {
  g = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(g.attributes)) {
    if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
  }
  const n = g.attributes.position.count;
  const pos = g.attributes.position;
  const cyl = new Float32Array(n * 4);
  const face = new Float32Array(n);
  const aS = new Float32Array(n);
  const aR = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    cyl[i * 4 + 0] = x;
    cyl[i * 4 + 1] = Math.atan2(y, z);
    cyl[i * 4 + 2] = Math.hypot(y, z);
    cyl[i * 4 + 3] = layer;
    face[i] = faceType;
    aS[i] = sVal;
    aR[i] = typeof rVal === 'function' ? rVal(x, y, z) : rVal;
  }
  g.setAttribute('aCyl', new THREE.BufferAttribute(cyl, 4));
  g.setAttribute('aFace', new THREE.BufferAttribute(face, 1));
  g.setAttribute('aS', new THREE.BufferAttribute(aS, 1));
  g.setAttribute('aR', new THREE.BufferAttribute(aR, 1));
  return g;
}

function addGeos(group, geos, material) {
  const g = mergeGeometries(geos);
  const m = new THREE.Mesh(g, material);
  group.add(m);
  return m;
}

// Build hemispherical dome shell rotated so pole faces +X (dir = +1) or -X (dir = -1)
function makeDomeShell(rIn, rOut, xCenter, dir, thetaStart, thetaEnd) {
  // Lathe profile in XY plane (X = radius from pole axis, Y = axial offset along +Y before rotating to X)
  // After rotateZ(-dir * PI/2): local +Y -> world dir * +X
  const pts = [];
  const segs = 18;
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * (Math.PI / 2);
    pts.push(new THREE.Vector2(rOut * Math.sin(a), rOut * Math.cos(a)));
  }
  for (let i = segs; i >= 0; i--) {
    const a = (i / segs) * (Math.PI / 2);
    pts.push(new THREE.Vector2(rIn * Math.sin(a), rIn * Math.cos(a)));
  }
  const g = new THREE.LatheGeometry(pts, 44, thetaStart, thetaEnd - thetaStart);
  if (dir > 0) {
    g.rotateZ(-Math.PI / 2);
    // Align Lathe phi=0 (+Z) properly — Lathe revolves around Y from +Z toward +X? Wait: THREE.LatheGeometry revolves around Y: x = r*sin(phi), z = r*cos(phi).
    // After rotateZ(-PI/2): (x, y, z) -> (y, -x, z). Let's avoid axis confusion by building explicitly with exact (x, r*sin, r*cos)!
  }
  g.dispose();
  // Explicit watertight dome sector in exact world cylindrical coordinates (x, r*sin(th), r*cos(th))!
  const pos = [], norm = [];
  const nx = 12, nt = 36;
  const dpt = (phi, r, th) => [xCenter + dir * r * Math.sin(phi), r * Math.cos(phi) * Math.sin(th), r * Math.cos(phi) * Math.cos(th)];
  const dn = (phi, th, sgn) => [dir * sgn * Math.sin(phi), sgn * Math.cos(phi) * Math.sin(th), sgn * Math.cos(phi) * Math.cos(th)];
  const pushSmoothTri = (p0, p1, p2, n0, n1, n2) => {
    pos.push(...p0, ...p1, ...p2);
    norm.push(...n0, ...n1, ...n2);
  };
  const phiMax = Math.acos(Math.min(0.95, 31.0 / rOut));
  for (let ip = 0; ip < nx; ip++) {
    const pa = (ip / nx) * phiMax;
    const pb = ((ip + 1) / nx) * phiMax;
    for (let it = 0; it < nt; it++) {
      const ta = thetaStart + (thetaEnd - thetaStart) * it / nt;
      const tb = thetaStart + (thetaEnd - thetaStart) * (it + 1) / nt;
      // Outer dome (smooth per-vertex normals)
      {
        const p00 = dpt(pa, rOut, ta), p10 = dpt(pb, rOut, ta), p11 = dpt(pb, rOut, tb), p01 = dpt(pa, rOut, tb);
        const n00 = dn(pa, ta, 1), n10 = dn(pb, ta, 1), n11 = dn(pb, tb, 1), n01 = dn(pa, tb, 1);
        if (dir > 0) { pushSmoothTri(p00, p10, p11, n00, n10, n11); pushSmoothTri(p00, p11, p01, n00, n11, n01); }
        else { pushSmoothTri(p00, p11, p10, n00, n11, n10); pushSmoothTri(p00, p01, p11, n00, n01, n11); }
      }
      // Inner dome (smooth per-vertex normals)
      {
        const p00 = dpt(pa, rIn, ta), p10 = dpt(pb, rIn, ta), p11 = dpt(pb, rIn, tb), p01 = dpt(pa, rIn, tb);
        const n00 = dn(pa, ta, -1), n10 = dn(pb, ta, -1), n11 = dn(pb, tb, -1), n01 = dn(pa, tb, -1);
        if (dir > 0) { pushSmoothTri(p00, p11, p10, n00, n11, n10); pushSmoothTri(p00, p01, p11, n00, n01, n11); }
        else { pushSmoothTri(p00, p10, p11, n00, n10, n11); pushSmoothTri(p00, p11, p01, n00, n11, n01); }
      }
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  return out;
}

export function buildVessel(scene, M) {
  const root = new THREE.Group();
  scene.add(root);

  const cylG = new THREE.Group();
  const cutPlugG = new THREE.Group();
  const fwdCapG = new THREE.Group();
  const aftCapG = new THREE.Group();
  const fairingG = new THREE.Group();
  root.add(cylG, cutPlugG, fwdCapG, aftCapG, fairingG);

  // 1. 5 concentric carbon-fiber composite plies (main cutaway hull: THETA_START .. THETA_END)
  const plyMeshes = [];
  const plyColors = [M.ply0, M.ply1, M.ply2, M.ply3, M.ply4];
  const sFn = (x, th, layer) => {
    const ax = Math.abs(x - BUCKLE_X) / 85.0;
    return Math.max(0, 1.0 - ax);
  };
  const rFn = (x, th) => {
    // Trace parameter along upper weakened arc (1.0 .. 2.0)
    const u = Math.max(0, Math.min(1, (x + HALF_L) / L_CYL));
    return (th > 0.3 && th < 2.2) ? 1.0 + u : 0.0;
  };

  for (let k = 0; k < N_PLY; k++) {
    const r0 = R_IN + k * PLY_PITCH + (PLY_PITCH - PLY_THICK) * 0.5;
    const r1 = r0 + PLY_THICK;
    const geo = makeShellSector(r0, r1, -HALF_L, HALF_L, THETA_START, THETA_END, k, 30, 64, sFn, rFn);
    const mesh = new THREE.Mesh(geo, plyColors[k]);
    cylG.add(mesh);
    plyMeshes.push(mesh);
  }

  // 2. Interlaminar delamination crack ribbons (visible in the gaps between plies along the upper-forward zone)
  // Dive 80 origin: seam between ply 2 & 3 around x = -10 .. +58
  const c80 = makeCrackRibbon(R_IN + 3.0 * PLY_PITCH, -14, 62, THETA_TOP, 0.55, 2.5, 'dive80');
  // Post-Dive 82 additional unknown damage: seam between ply 1 & 2 (-45..+85) and ply 3 & 4 (-20..+92)
  const c82a = makeCrackRibbon(R_IN + 2.0 * PLY_PITCH, -48, 86, THETA_TOP, 0.72, 1.5, 'dive82');
  const c82b = makeCrackRibbon(R_IN + 4.0 * PLY_PITCH, -22, 92, THETA_TOP, 0.65, 3.5, 'dive82');
  // Dive 88 full unbonding across remaining seams (0|1) & deeper circumferential arc
  const c88 = makeCrackRibbon(R_IN + 1.0 * PLY_PITCH, -75, 96, THETA_TOP, 0.85, 0.5, 'dive88');

  const crack80 = new THREE.Mesh(c80, M.crack80);
  const crack82 = new THREE.Mesh(mergeGeometries([c82a, c82b]), M.crack82);
  const crack88 = new THREE.Mesh(c88, M.crack88);
  cylG.add(crack80, crack82, crack88);

  // 3. Removable cutaway plug (closes the [THETA_BOT .. THETA_TOP] window cleanly during Dive 88 descent Beat 6)
  {
    const plugGeos = [];
    for (let k = 0; k < N_PLY; k++) {
      const r0 = R_IN + k * PLY_PITCH + 0.04;
      const r1 = r0 + PLY_THICK;
      plugGeos.push(makeShellSector(r0, r1, -HALF_L + 0.1, HALF_L - 0.1, THETA_BOT + 0.015, THETA_TOP - 0.015, k, 12, 14, () => 0, () => 0));
    }
    addGeos(cutPlugG, plugGeos, M.plug);
  }

  // 4. Titanium Interface Rings & Hemispherical Domes (forward +X, aft -X)
  const buildEndCap = (group, dir) => {
    const xBase = dir * HALF_L; // +127 or -127
    const tiGeos = [];
    // Stepped titanium interface glue-groove collar gripping composite cylinder ends (overlapping ±10 cm)
    tiGeos.push(makeShellSector(R_IN - 2.6, R_OUT + 3.2, xBase - dir * 11.0, xBase + dir * 11.0, 0, Math.PI * 2, 0, 2, 48, () => 0, () => 0));
    // Inner flange lip
    tiGeos.push(makeShellSector(R_IN - 7.5, R_IN - 2.4, xBase - dir * 6.0, xBase + dir * 9.0, 0, Math.PI * 2, 0, 1, 48, () => 0, () => 0));
    // 24 circumferential collar fastener bosses
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      // orient radially along (0, sin a, cos a)
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, Math.sin(a), Math.cos(a)));
      const bg = new THREE.CylinderGeometry(1.3, 1.3, 4.5, 10);
      bg.applyQuaternion(q);
      bg.translate(xBase + dir * 3.0, (R_OUT + 3.4) * Math.sin(a), (R_OUT + 3.4) * Math.cos(a));
      tiGeos.push(prepStatic(bg, 0, 0));
    }
    // Hemispherical titanium dome
    tiGeos.push(prepStatic(makeDomeShell(R_IN - 2.4, R_OUT + 1.8, xBase + dir * 10.0, dir, 0, Math.PI * 2), 0, 0));
    addGeos(group, tiGeos, M.titanium);

    if (dir > 0) {
      // Forward conical acrylic viewport & retention bezel (meets dome smoothly at phiMax)
      const vpRing = new THREE.CylinderGeometry(31.0, 34.0, 11.0, 36);
      vpRing.rotateZ(Math.PI / 2);
      vpRing.translate(xBase + 89.0, 0, 0);
      addGeos(group, [prepStatic(vpRing, 0, 0)], M.titaniumDark);

      const acrylic = new THREE.CylinderGeometry(19.0, 27.5, 14.0, 36);
      acrylic.rotateZ(Math.PI / 2);
      acrylic.translate(xBase + 88.5, 0, 0);
      addGeos(group, [prepStatic(acrylic, 0, 0)], M.acrylic);
    } else {
      // Aft titanium penetrator plate
      const hatch = new THREE.CylinderGeometry(32.0, 35.0, 10.0, 36);
      hatch.rotateZ(Math.PI / 2);
      hatch.translate(xBase - 89.0, 0, 0);
      addGeos(group, [prepStatic(hatch, 0, 0)], M.titaniumDark);
    }
  };
  buildEndCap(fwdCapG, +1);
  buildEndCap(aftCapG, -1);

  // 5. Schematic Outer Fairing, Tail Cone, Skids & Thrusters (4th diagrammatic tier: alpha = 0.5)
  {
    const fg = [];
    // Upper/side streamlined shroud ribs wrapping aft and top without obscuring cutaway in close-ups
    const shroud = makeShellSector(R_OUT + 6.0, R_OUT + 9.0, -HALF_L - 18.0, HALF_L + 12.0, THETA_TOP + 0.08, Math.PI * 2 + THETA_BOT - 0.08, 0, 6, 28, () => 0, () => 0);
    fg.push(shroud);
    // Tapered aft fairing cone (x = -195 to -335)
    const cone = new THREE.CylinderGeometry(20.0, R_OUT + 8.5, 138.0, 28, 1, false);
    cone.rotateZ(Math.PI / 2);
    cone.translate(-HALF_L - 148.0, 0, 0);
    fg.push(prepStatic(cone, 0, 0));
    // Dorsal stabilizer fin + acoustic beacon mast
    const fin = new THREE.BoxGeometry(82.0, 26.0, 5.5);
    fin.translate(-HALF_L - 115.0, R_OUT + 14.0, 0);
    fg.push(prepStatic(fin, 0, 0));
    const mast = new THREE.CylinderGeometry(2.2, 3.0, 24.0, 12);
    mast.translate(20.0, R_OUT + 18.0, 0);
    fg.push(prepStatic(mast, 0, 0));
    // Twin landing skids (-Y = -98 cm) + 4 vertical struts
    for (const sz of [-56.0, +56.0]) {
      const skid = new THREE.CylinderGeometry(3.4, 3.4, 380.0, 12);
      skid.rotateZ(Math.PI / 2);
      skid.translate(-22.0, -104.0, sz);
      fg.push(prepStatic(skid, 0, 0));
      for (const sx of [-120.0, +68.0]) {
        const strut = new THREE.BoxGeometry(7.0, 42.0, 5.0);
        strut.rotateX(sz > 0 ? -0.22 : 0.22);
        strut.translate(sx, -84.0, sz * 0.88);
        fg.push(prepStatic(strut, 0, 0));
      }
      // Side horizontal & vertical thruster ducts
      const duct = new THREE.TorusGeometry(11.5, 2.5, 10, 24);
      duct.rotateY(Math.PI / 2);
      duct.translate(-155.0, 8.0, sz * 1.48);
      fg.push(prepStatic(duct, 0, 0));
    }
    addGeos(fairingG, fg, M.diagram);
  }

  return {
    root,
    cylG,
    cutPlugG,
    fwdCapG,
    aftCapG,
    fairingG,
    plyMeshes,
    crack80,
    crack82,
    crack88,
  };
}
