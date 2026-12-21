// S/Y Bayesian procedural 3D cutaway model (1 unit = 1 metre).
// Verified particulars (MAIB Report 22/2026):
//   LOA = 55.9 m, Beam = 11.5 m, Mast = 72.25 m (237 ft) above waterline (y = 0).
//   Retractable centreboard: lowered draft 9.80 m (PAPER MODEL, under sail, 84°–92°),
//                            raised draft 4.05 m (REAL WORLD, anchored sails-down, 73° cliff >63 kt).
import * as THREE from 'three';
import { clamp, lerp } from '/core/lib.js';
import { addGroup, box, cyl, cylT, rod, setS, setFace, makeMat, ACC_HEX, V3 } from './common.js';

export const LOA = 55.9;
export const HALF_L = LOA / 2;
export const BEAM = 11.5;
export const HALF_B = BEAM / 2;
export const MAST_X = 6.2;
export const MAST_H = 72.25;
export const DRAFT_UP = 4.05;
export const CB_TRAVEL = 5.75; // lowered draft = 9.80 m

function hullHalfBeam(x) {
  const u = clamp((x + HALF_L) / LOA, 0, 1);
  if (u <= 0.44) {
    const s = u / 0.44;
    return HALF_B * (0.64 + 0.36 * Math.sin(s * Math.PI * 0.5) ** 0.85);
  }
  const s = (u - 0.44) / 0.56;
  return HALF_B * Math.pow(Math.max(0, 1 - s), 1.18) * (1 + 0.28 * s);
}

function hullSheerY(x) {
  const u = clamp((x + HALF_L) / LOA, 0, 1);
  return 2.18 + 0.22 * u + 1.25 * Math.pow(Math.max(0, u - 0.38) / 0.62, 2.05);
}

function hullKeelY(x) {
  const u = clamp((x + HALF_L) / LOA, 0, 1);
  if (u < 0.16) return lerp(-0.35, -1.75, Math.sin((u / 0.16) * Math.PI * 0.5));
  if (u < 0.72) return lerp(-1.75, -1.95, Math.sin(((u - 0.16) / 0.56) * Math.PI));
  return lerp(-1.75, 3.35, Math.pow((u - 0.72) / 0.28, 1.75));
}

function buildHullLoft(nX = 40, nP = 14) {
  const pos = [];
  const pushTri = (a, b, c) => pos.push(...a, ...b, ...c);
  const rings = [];
  for (let i = 0; i <= nX; i++) {
    const x = lerp(-HALF_L, HALF_L, i / nX);
    const hb = Math.max(0.05, hullHalfBeam(x));
    const yTop = hullSheerY(x);
    const yBot = Math.min(yTop - 0.16, hullKeelY(x));
    const u = (x + HALF_L) / LOA;
    const flare = u > 0.65 ? 0.14 * ((u - 0.65) / 0.35) : 0.04;
    const ring = [];
    for (let k = 0; k <= nP; k++) {
      const s = k / nP;
      const y = lerp(yBot, yTop, s);
      const bFrac = s < 0.55
        ? Math.pow(Math.sin((s / 0.55) * Math.PI * 0.5), 0.72) * (1 - flare)
        : lerp(1 - flare, 1.0, (s - 0.55) / 0.45);
      ring.push([x, y, hb * bFrac]);
    }
    const camber = 0.14 * (hb / HALF_B);
    ring.push([x, yTop + camber * 0.7, hb * 0.5]);
    ring.push([x, yTop + camber, 0]);
    ring.push([x, yTop + camber * 0.7, -hb * 0.5]);
    for (let k = nP; k >= 0; k--) {
      const s = k / nP;
      const y = lerp(yBot, yTop, s);
      const bFrac = s < 0.55
        ? Math.pow(Math.sin((s / 0.55) * Math.PI * 0.5), 0.72) * (1 - flare)
        : lerp(1 - flare, 1.0, (s - 0.55) / 0.45);
      ring.push([x, y, -hb * bFrac]);
    }
    rings.push(ring);
  }
  const m = rings[0].length;
  for (let i = 0; i < nX; i++) {
    const r0 = rings[i], r1 = rings[i + 1];
    for (let j = 0; j < m - 1; j++) {
      pushTri(r0[j], r1[j], r1[j + 1]);
      pushTri(r0[j], r1[j + 1], r0[j + 1]);
    }
    pushTri(r0[m - 1], r1[m - 1], r1[0]);
    pushTri(r0[m - 1], r1[0], r0[0]);
  }
  // Stern transom cap
  const c0 = [-HALF_L, 0.8, 0];
  for (let j = 0; j < m; j++) pushTri(c0, rings[0][(j + 1) % m], rings[0][j]);
  // Bow cap
  const c1 = [HALF_L, 3.4, 0];
  for (let j = 0; j < m; j++) pushTri(c1, rings[nX][j], rings[nX][(j + 1) % m]);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function buildSail(pts, camberZ = 2.6, nx = 14, ny = 14) {
  // Triangular curved sail defined by [footA, footB, head]
  const [A, B, C] = pts.map(p => V3(...p));
  const pos = [];
  for (let i = 0; i < ny; i++) {
    const v0 = i / ny, v1 = (i + 1) / ny;
    for (let j = 0; j < nx; j++) {
      const u0 = j / nx, u1 = (j + 1) / nx;
      const sample = (u, v) => {
        const l = A.clone().lerp(C, v);
        const r = B.clone().lerp(C, v);
        const p = l.lerp(r, u);
        // subtle belly
        p.z += camberZ * Math.sin(Math.PI * u) * Math.sin(Math.PI * v) * (1 - 0.35 * v);
        return [p.x, p.y, p.z];
      };
      const p00 = sample(u0, v0), p10 = sample(u1, v0), p11 = sample(u1, v1), p01 = sample(u0, v1);
      pos.push(...p00, ...p10, ...p11, ...p00, ...p11, ...p01);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

export function buildBayesian(U, M) {
  const root = new THREE.Group();
  root.name = 'bayesian';
  const heelG = new THREE.Group();
  root.add(heelG);

  const mastPath = { value: 0 };
  const keelPath = { value: 0 };
  const M_MAST = makeMat(U, ACC_HEX, { kind: 3, hex0: 0xededea, path: mastPath });
  const M_CB = makeMat(U, ACC_HEX, { kind: 3, hex0: 0x5c5c5a, path: keelPath });

  // 1. Hull shell
  const hullG = new THREE.Group();
  heelG.add(hullG);
  addGroup(hullG, [buildHullLoft(42, 14)], M.metal);

  // Subtle internal structural bulkheads & deck slabs (visible cleanly during opening section sweep!)
  const bulkheads = [];
  for (let bx = -20; bx <= 18; bx += 6.2) {
    const hw = hullHalfBeam(bx) * 0.85;
    bulkheads.push(box(0.35, 3.3, hw * 1.85, bx, -1.3, 0));
  }
  addGroup(hullG, bulkheads, M.metal2);

  // Deckhouse, saloon, wheelhouse & flying bridge
  const superG = new THREE.Group();
  heelG.add(superG);
  addGroup(superG, [
    box(24.0, 2.35, 8.2, -3.8, 2.25, 0),    // Main saloon trunk
    box(11.8, 1.95, 7.1, 1.2, 4.55, 0),     // Raised wheelhouse
    box(13.5, 0.32, 7.4, -3.2, 4.58, 0),    // Aft overhang deck roof
    box(8.8, 0.35, 5.2, -0.5, 6.45, 0),     // Flying bridge visor
    box(5.6, 1.1, 3.6, -1.2, 6.75, 0),      // Helm console box
  ], M.white);

  // Recessed dark glazing strips (reads as crisp architectural windows)
  addGroup(superG, [
    box(20.0, 0.92, 8.32, -3.8, 3.05, 0),   // Saloon side windows
    box(10.0, 0.82, 7.22, 1.2, 5.18, 0),    // Wheelhouse side glazing
    box(0.25, 0.82, 5.8, 7.15, 5.18, 0),    // Forward bridge windscreen
    box(2.2, 0.72, 11.2, -12.0, 0.72, 0),   // Hull portlights (aft)
    box(2.2, 0.72, 11.5, -6.5, 0.72, 0),
    box(2.2, 0.72, 11.5, -1.0, 0.72, 0),
    box(2.2, 0.72, 11.0, 4.5, 0.72, 0),
  ], M.dark);

  // Twin rudders & fixed keel stub housing (side cut open on +Z to expose centreboard slot!)
  const keelBoxG = new THREE.Group();
  heelG.add(keelBoxG);
  addGroup(keelBoxG, [
    box(11.6, 2.55, 0.65, 2.6, -4.05, -1.55), // Port cheek of keel trunk (solid backing)
    box(1.15, 2.55, 3.65, -2.65, -4.05, 0.0), // Aft wall
    box(1.15, 2.55, 3.65, 7.85, -4.05, 0.0),  // Fwd wall
    setFace(box(0.5, 2.55, 1.0, -2.65, -4.05, 1.4), 1), // Hatched cutaway cheeks
    setFace(box(0.5, 2.55, 1.0, 7.85, -4.05, 1.4), 1),
    // Twin angled rudders aft
    box(1.8, 2.9, 0.36, -21.8, -3.5, 2.2),
    box(1.8, 2.9, 0.36, -21.8, -3.5, -2.2),
  ], M.metal2);

  // Retractable hydraulic centreboard blade + piston rod (slides along Y)
  const cbG = new THREE.Group();
  heelG.add(cbG);
  addGroup(cbG, [
    setS(box(6.2, 6.2, 0.95, 2.5, -4.05, 0.0), (_, y) => clamp((2.15 - y) / 6.2)),
    setS(box(7.8, 1.25, 1.55, 2.2, -4.05, 0.0), () => 0.92), // Weighted lead bulb shoe
  ], M_CB);
  // Hydraulic actuator cylinder visible inside keel trunk
  const pistonG = new THREE.Group();
  heelG.add(pistonG);
  addGroup(pistonG, [
    cyl(0.45, 3.8, 2.5, -0.6, 0.0, 14),
    cyl(0.22, 4.2, 2.5, -3.8, 0.0, 12),
  ], M.mid);

  // 2. 72.25 m (237 ft) bare mast + spreaders + boom + standing rigging
  const mastG = new THREE.Group();
  heelG.add(mastG);
  const mastTube = setS(cylT(0.76, 0.28, MAST_H - 2.6, MAST_X, 2.6, 0, 16), (_, y) => clamp((y - 2.6) / (MAST_H - 2.6)));
  addGroup(mastG, [mastTube], M_MAST);

  // Boom & 4 spreader tiers
  const rigG = new THREE.Group();
  heelG.add(rigG);
  const rigGeos = [
    rod([MAST_X, 6.4, 0], [MAST_X - 21.5, 6.9, 0], 0.36, 0.26, 10), // Main boom
    cyl(0.55, 1.6, MAST_X, MAST_H - 0.5, 0, 12),                    // Masthead cap/instrument pod
  ];
  const spreaderH = [19.0, 34.0, 49.0, 61.5];
  const spreaderW = [5.8, 4.8, 3.6, 2.1];
  for (let i = 0; i < spreaderH.length; i++) {
    const sy = spreaderH[i], sw = spreaderW[i];
    rigGeos.push(rod([MAST_X, sy, -sw], [MAST_X, sy, sw], 0.14, 0.14, 8));
    // Diamond stays
    rigGeos.push(rod([MAST_X, 3.0, -5.2], [MAST_X, sy, -sw], 0.08, 0.08, 6));
    rigGeos.push(rod([MAST_X, 3.0, 5.2], [MAST_X, sy, sw], 0.08, 0.08, 6));
  }
  // Forestay, inner stay, backstay, shrouds
  rigGeos.push(
    rod([HALF_L - 1.2, 3.4, 0], [MAST_X, MAST_H - 1.0, 0], 0.11, 0.11, 6),
    rod([HALF_L - 8.5, 2.9, 0], [MAST_X, 54.0, 0], 0.09, 0.09, 6),
    rod([-HALF_L + 1.5, 2.4, 0], [MAST_X, MAST_H - 1.0, 0], 0.10, 0.10, 6),
    rod([MAST_X - 0.5, 2.6, -5.4], [MAST_X, MAST_H - 1.2, 0], 0.10, 0.10, 6),
    rod([MAST_X - 0.5, 2.6, 5.4], [MAST_X, MAST_H - 1.2, 0], 0.10, 0.10, 6),
  );
  addGroup(rigG, rigGeos, M.mid);

  // 3. 4th-tier diagrammatic sails (PAPER MODEL under sail)
  const sailsG = new THREE.Group();
  heelG.add(sailsG);
  addGroup(sailsG, [
    buildSail([[MAST_X - 0.5, 7.1, 0.25], [MAST_X - 20.6, 7.5, 0.25], [MAST_X - 0.2, MAST_H - 2.2, 0.15]], 3.6, 12, 14),
    buildSail([[HALF_L - 1.8, 3.8, 0.3], [MAST_X + 0.6, 5.2, 0.55], [MAST_X + 0.2, MAST_H - 2.6, 0.2]], 2.8, 10, 12),
  ], M.diag);

  // 4. Anchor chain (drops vertically in world space from bow when anchored — REAL WORLD)
  const anchorG = new THREE.Group();
  root.add(anchorG);
  const chainLinks = [];
  for (let i = 0; i < 11; i++) {
    chainLinks.push(box(0.45, 0.72, 0.38, HALF_L - 3.6, -i * 1.15, 1.35));
  }
  chainLinks.push(box(1.9, 1.2, 1.4, HALF_L - 3.6, -13.2, 1.35)); // Fluke crown
  addGroup(anchorG, chainLinks, M.dark);

  // Exported local anchors
  const P = {
    mastTop: [MAST_X, MAST_H, 0],
    mastMid: [MAST_X, 38.0, 0],
    mastBase: [MAST_X, 3.0, 0],
    keelSlot: [2.5, -2.5, 1.6],
    cbTip: [2.5, -4.05, 0.0],
    bow: [HALF_L, 3.4, 0],
    stern: [-HALF_L, 2.2, 0],
    saloon: [-3.8, 4.6, 4.1],
    anchorBow: [HALF_L - 3.6, 2.9, 1.35],
  };

  function setState({ heelDeg = 0, cbLowered = 1, sailsVis = 1, anchorDrop = 0, mastAcc = 0, cbAcc = 0 }) {
    heelG.rotation.x = heelDeg * Math.PI / 180;
    const drop = -CB_TRAVEL * clamp(cbLowered);
    cbG.position.y = drop;
    pistonG.position.y = drop * 0.45;
    sailsG.visible = sailsVis > 0.01;
    sailsG.scale.set(1, clamp(sailsVis, 0.001, 1), clamp(sailsVis, 0.001, 1));
    anchorG.visible = anchorDrop > 0.02;
    anchorG.position.y = lerp(4.0, 0.0, clamp(anchorDrop));
    anchorG.scale.set(1, clamp(anchorDrop, 0.01, 1), 1);
    mastPath.value = mastAcc;
    keelPath.value = cbAcc;
    P.cbTip = [2.5, -4.05 + drop, 0.0];
  }

  return { root, heelG, cbG, sailsG, anchorG, P, setState };
}
