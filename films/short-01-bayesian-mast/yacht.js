// Procedural 1:1 metre-scale 3D model of S/Y Bayesian (55.9 m LOA × 11.5 m beam × 72.25 m bare aluminium mast)
// + furled headsails/in-boom furled mainsail + 5 tiers of spreaders + hydraulic retractable centreboard
// + 1:1 metre-scale 20-story office building (20 × 3.6 m = 72.0 m).
// Coordinate system (true metres): +X = bow (+27.95), -X = stern (-27.95), Y = 0 is Waterline (WL), +Z = starboard (+5.75).
// All yacht parts sit under `heelGroup` pivoted at waterline centerline (0, 0, 0) so `heelGroup.rotation.x` rolls the yacht smoothly to starboard!
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp } from '/core/lib.js';

export const LOA = 55.9;
export const HALF_L = LOA / 2;         // 27.95 m
export const BEAM = 11.5;
export const HALF_B = BEAM / 2;        // 5.75 m
export const MAST_X = 6.2;             // sloop mast longitudinal position (over keel trunk)
export const MAST_H = 72.25;           // masthead height above waterline (237 ft)
export const BLDG_X = 33.0;            // 20-story building X (tight for 9:16 portrait side-by-side scale!)
export const BLDG_W = 17.6;            // width along X
export const BLDG_D = 14.0;            // depth along Z
export const BLDG_FLOORS = 20;
export const BLDG_FLOOR_H = 3.6;       // 20 × 3.6 = 72.0 m
export const BLDG_H = BLDG_FLOORS * BLDG_FLOOR_H; // 72.0 m
export const DRAFT_UP = 4.05;          // raised centreboard draft
export const CB_TRAVEL = 5.75;         // full lowered draft = 9.80 m

export const SPREADER_LEVELS = [
  { y: 17.5, span: 5.4, sweep: 1.35 },
  { y: 29.5, span: 4.8, sweep: 1.25 },
  { y: 41.5, span: 4.2, sweep: 1.10 },
  { y: 53.0, span: 3.4, sweep: 0.90 },
  { y: 63.5, span: 2.4, sweep: 0.65 },
];

// ---------- Geometry utilities ----------
function clean(g) {
  g = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(g.attributes)) {
    if (!['position', 'normal', 'uv', 'aS', 'aR'].includes(k)) g.deleteAttribute(k);
  }
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  return g;
}
function add(group, geos, mat) {
  if (!geos || !geos.length) return null;
  const gs = geos.map(clean);
  for (const k of ['aS', 'aR']) {
    if (gs.some(g => g.attributes[k])) {
      gs.forEach(g => { if (!g.attributes[k]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); });
    } else {
      gs.forEach(g => g.deleteAttribute(k));
    }
  }
  const g = mergeGeometries(gs);
  const mesh = new THREE.Mesh(g, mat);
  group.add(mesh);
  return mesh;
}
function box(w, h, d, x, y, z) {
  return new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
}
function cyl(r, h, x, y, z, seg = 16) {
  return new THREE.CylinderGeometry(r, r, h, seg).translate(x, y + h / 2, z);
}
function cylX(r, len, x, y, z, seg = 14) {
  return new THREE.CylinderGeometry(r, r, len, seg).rotateZ(Math.PI / 2).translate(x, y, z);
}
function rod(a, b, r0, r1 = r0, seg = 10) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va), len = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  g.translate((va.x + vb.x) / 2, (va.y + vb.y) / 2, (va.z + vb.z) / 2);
  return g;
}
function setS(g, fn) {
  const p = g.attributes.position, a = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) a[i] = fn(p.getX(i), p.getY(i), p.getZ(i));
  g.setAttribute('aS', new THREE.BufferAttribute(a, 1));
  return g;
}
function setR(g, fn) {
  const p = g.attributes.position, a = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) a[i] = fn(p.getX(i), p.getY(i), p.getZ(i));
  g.setAttribute('aR', new THREE.BufferAttribute(a, 1));
  return g;
}

// ---------- Parametric Naval Hull Envelope (Perini Navi 56m / Ron Holland Design) ----------
export function hullHalfBeam(x) {
  const u = clamp((x + HALF_L) / LOA, 0, 1);
  if (u <= 0.44) {
    const s = u / 0.44;
    return HALF_B * (0.64 + 0.36 * Math.sin(s * Math.PI * 0.5) ** 0.85);
  } else {
    const s = (u - 0.44) / 0.56;
    return HALF_B * Math.pow(Math.max(0, 1 - s), 1.18) * (1 + 0.28 * s);
  }
}
export function hullSheerY(x) {
  const u = clamp((x + HALF_L) / LOA, 0, 1);
  return 2.18 + 0.22 * u + 1.25 * Math.pow(Math.max(0, u - 0.38) / 0.62, 2.05);
}
export function hullKeelY(x) {
  const u = clamp((x + HALF_L) / LOA, 0, 1);
  if (u < 0.16) {
    const s = u / 0.16;
    return lerp(-0.35, -1.75, Math.sin(s * Math.PI * 0.5));
  } else if (u < 0.72) {
    const s = (u - 0.16) / 0.56;
    return lerp(-1.75, -1.95, Math.sin(s * Math.PI));
  } else {
    const s = (u - 0.72) / 0.28;
    return lerp(-1.75, 3.35, Math.pow(s, 1.75));
  }
}
function hullHalfWidthAt(x, y) {
  const yBot = hullKeelY(x), yTop = hullSheerY(x);
  if (y <= yBot + 0.05 || y >= yTop + 0.2) return 0;
  const s = clamp((y - yBot) / Math.max(0.2, yTop - yBot), 0, 1);
  const u = clamp((x + HALF_L) / LOA, 0, 1);
  const flare = u > 0.65 ? 0.14 * ((u - 0.65) / 0.35) : 0.04;
  const bFrac = s < 0.55
    ? Math.pow(Math.sin((s / 0.55) * Math.PI * 0.5), 0.72) * (1 - flare)
    : lerp(1 - flare, 1.0, (s - 0.55) / 0.45);
  return hullHalfBeam(x) * bFrac;
}

function buildDeckSlab(xMin, xMax, yBot, thick, inset = 0.28, nX = 28) {
  const shape = new THREE.Shape();
  const ptsStbd = [], ptsPort = [];
  for (let i = 0; i <= nX; i++) {
    const x = lerp(xMin, xMax, i / nX);
    const hw = Math.max(0.08, hullHalfWidthAt(x, yBot + thick * 0.5) - inset);
    ptsStbd.push([x, hw]);
    ptsPort.push([x, -hw]);
  }
  shape.moveTo(ptsStbd[0][0], ptsStbd[0][1]);
  for (let i = 1; i < ptsStbd.length; i++) shape.lineTo(ptsStbd[i][0], ptsStbd[i][1]);
  for (let i = ptsPort.length - 1; i >= 0; i--) shape.lineTo(ptsPort[i][0], ptsPort[i][1]);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, yBot, 0);
  return g;
}

function buildHullLoft(xMin = -HALF_L, xMax = HALF_L, nX = 44, nP = 18) {
  const pos = [];
  const pushTri = (a, b, c) => { pos.push(...a, ...b, ...c); };
  const rings = [];
  for (let i = 0; i <= nX; i++) {
    const x = lerp(xMin, xMax, i / nX);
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
      const a = r0[j], b = r1[j], c = r1[j + 1], d = r0[j + 1];
      pushTri(a, b, c);
      pushTri(a, c, d);
    }
  }
  const rs = rings[0];
  const sc = [xMin, (hullSheerY(xMin) + hullKeelY(xMin)) * 0.5, 0];
  for (let j = 0; j < m - 1; j++) pushTri(sc, rs[j + 1], rs[j]);
  const rb = rings[nX];
  const bc = [xMax, (hullSheerY(xMax) + hullKeelY(xMax)) * 0.5, 0];
  for (let j = 0; j < m - 1; j++) pushTri(bc, rb[j], rb[j + 1]);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function buildFoil(chordTop, chordBot, height, thickTop, thickBot, xCenter, yTop, sweepAft = 0.8) {
  const nS = 18;
  const ringAt = (y, chord, thick, xc) => {
    const pts = [];
    for (let i = 0; i <= nS; i++) {
      const t = i / nS;
      const x = xc + (0.5 - t) * chord;
      const yt = 5 * (thick / 2) * (0.2969 * Math.sqrt(t) - 0.1260 * t - 0.3516 * t * t + 0.2843 * t * t * t - 0.1015 * t * t * t * t) * 2;
      pts.push([x, y, Math.max(0.02, yt)]);
    }
    for (let i = nS - 1; i >= 1; i--) {
      const t = i / nS;
      const x = xc + (0.5 - t) * chord;
      const yt = 5 * (thick / 2) * (0.2969 * Math.sqrt(t) - 0.1260 * t - 0.3516 * t * t + 0.2843 * t * t * t - 0.1015 * t * t * t * t) * 2;
      pts.push([x, y, -Math.max(0.02, yt)]);
    }
    return pts;
  };
  const topR = ringAt(yTop, chordTop, thickTop, xCenter);
  const botR = ringAt(yTop - height, chordBot, thickBot, xCenter - sweepAft);
  const pos = [];
  const pushTri = (a, b, c) => pos.push(...a, ...b, ...c);
  const m = topR.length;
  for (let i = 0; i < m; i++) {
    const j = (i + 1) % m;
    pushTri(topR[i], topR[j], botR[j]);
    pushTri(topR[i], botR[j], botR[i]);
  }
  const tc = [xCenter, yTop, 0], bc = [xCenter - sweepAft, yTop - height, 0];
  for (let i = 0; i < m; i++) {
    const j = (i + 1) % m;
    pushTri(tc, topR[i], topR[j]);
    pushTri(bc, botR[j], botR[i]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function buildMastLoft(xCenter, yBot, yTop, rx0, rz0, rx1, rz1, segs = 22) {
  const pos = [];
  const pushTri = (a, b, c) => pos.push(...a, ...b, ...c);
  const ring = (y, rx, rz) => {
    const r = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      r.push([xCenter + Math.cos(a) * rx, y, Math.sin(a) * rz]);
    }
    return r;
  };
  const nY = 24;
  const rings = [];
  for (let k = 0; k <= nY; k++) {
    const f = k / nY;
    const y = lerp(yBot, yTop, f);
    const tf = f < 0.65 ? lerp(1.0, 0.72, f / 0.65) : lerp(0.72, 0.44, (f - 0.65) / 0.35);
    rings.push(ring(y, rx0 * tf + rx1 * (1 - tf) * 0.08, rz0 * tf + rz1 * (1 - tf) * 0.08));
  }
  for (let k = 0; k < nY; k++) {
    const r0 = rings[k], r1 = rings[k + 1];
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      pushTri(r0[i], r1[j], r0[j]);
      pushTri(r0[i], r1[i], r1[j]);
    }
  }
  const ct = [xCenter, yTop, 0], cb = [xCenter, yBot, 0];
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % segs;
    pushTri(ct, rings[nY][j], rings[nY][i]);
    pushTri(cb, rings[0][i], rings[0][j]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

export function buildBayesian(scene, M) {
  const root = new THREE.Group();
  scene.add(root);

  // Heel pivot at waterline centerline (y = 0, z = 0)
  const heelGroup = new THREE.Group();
  heelGroup.name = 'heelGroup';
  root.add(heelGroup);

  const P = {};

  // 1. OUTER HULL SHELL + KEEL STUB (cuttable along Z during Beat 4 underwater cutaway!)
  const Lhull = new THREE.Group();
  Lhull.name = 'hull';
  heelGroup.add(Lhull);
  {
    const hullGeo = buildHullLoft(-HALF_L, HALF_L, 46, 18);
    setR(hullGeo, () => 0);
    add(Lhull, [hullGeo], M.hullCut);

    // Bulwark guardrail along sheer
    const railGs = [];
    for (const s of [1, -1]) {
      for (let i = 0; i < 26; i++) {
        const x0 = lerp(-HALF_L + 0.6, HALF_L - 0.9, i / 26);
        const x1 = lerp(-HALF_L + 0.6, HALF_L - 0.9, (i + 1) / 26);
        const y0 = hullSheerY(x0), y1 = hullSheerY(x1);
        const z0 = s * (hullHalfBeam(x0) - 0.14), z1 = s * (hullHalfBeam(x1) - 0.14);
        railGs.push(rod([x0, y0 + 0.48, z0], [x1, y1 + 0.48, z1], 0.075, 0.075, 6));
        if (i % 3 === 0) railGs.push(rod([x0, y0, z0], [x0, y0 + 0.48, z0], 0.05, 0.05, 6));
      }
    }
    add(Lhull, railGs, M.metalCut);

    // Rectangular Perini Navi hull windows
    const portGs = [];
    const portXs = [-18.5, -14.8, -11.0, -7.2, -3.4, 0.6, 4.4, 11.2, 14.5, 17.6];
    for (const px of portXs) {
      const hb = hullHalfBeam(px);
      const py = hullSheerY(px) - 1.12;
      for (const s of [1, -1]) portGs.push(box(1.55, 0.56, 0.22, px, py, s * (hb - 0.05)));
    }
    add(Lhull, portGs, M.darkCut);

    // Transom fold-out seam & twin rudders + propellers
    add(Lhull, [box(0.32, 1.35, 5.0, -HALF_L + 0.08, 0.45, 0)], M.midCut);
    const sternGs = [];
    for (const s of [1, -1]) {
      sternGs.push(buildFoil(1.55, 1.15, 2.25, 0.28, 0.18, -22.2, -0.75, 0.25).translate(0, 0, s * 2.15));
      sternGs.push(rod([-13.5, -1.25, s * 1.9], [-19.4, -2.02, s * 1.9], 0.12, 0.12, 10));
      sternGs.push(cylX(0.58, 0.22, -19.55, -2.05, s * 1.9, 14));
    }
    add(Lhull, sternGs, M.metal2);

    // External fin keel stub housing the retractable centreboard slot (cuttable!)
    const keelStub = buildFoil(9.8, 8.4, 2.45, 1.90, 1.38, MAST_X - 0.8, -1.60, 0.55);
    add(Lhull, [keelStub], M.keelCut);
  }

  // 2. INTERIOR STRUCTURAL FRAMES & DECKS (visible when hull is cut open)
  const Linterior = new THREE.Group();
  Linterior.name = 'interior';
  heelGroup.add(Linterior);
  {
    const decks = [], bulk = [], mach = [];
    for (let x = -21.0; x <= 17.5; x += 3.5) {
      const yB = hullKeelY(x) + 0.22, yT = hullSheerY(x) - 0.22;
      const hwBot = Math.max(0.4, hullHalfWidthAt(x, yB + 0.25) - 0.35);
      const hwMid = Math.max(0.5, hullHalfWidthAt(x, (yB + yT) * 0.5) - 0.32);
      bulk.push(box(0.20, 0.20, hwBot * 1.75, x, yB, -hwBot * 0.08));
      bulk.push(box(0.20, Math.max(0.4, yT - yB), 0.20, x, yB, -hwMid * 0.92));
    }
    decks.push(
      buildDeckSlab(-16.5, 13.5, -1.32, 0.16, 0.38, 18),
      buildDeckSlab(-22.5, 19.5, -0.15, 0.18, 0.34, 24),
      buildDeckSlab(-26.8, 24.5, 2.16, 0.20, 0.32, 30)
    );
    for (const bx of [-18.5, -10.2, -1.2, 10.2, 17.0]) {
      const hw = Math.max(0.8, hullHalfWidthAt(bx, 0.9) - 0.34);
      bulk.push(box(0.22, 2.25, hw * 1.78, bx, 0.02, -0.15));
    }
    // Engine blocks aft of keel trunk
    mach.push(
      box(3.4, 1.38, 1.30, -6.2, -0.98, -1.45),
      box(3.4, 1.38, 1.30, -6.2, -0.98, 1.15)
    );
    add(Linterior, decks, M.metal);
    add(Linterior, bulk, M.metal2);
    add(Linterior, mach, M.dark);
  }

  // 3. SUPERSTRUCTURE (Saloon + Wheelhouse + Flybridge)
  const Lsuper = new THREE.Group();
  Lsuper.name = 'superstructure';
  heelGroup.add(Lsuper);
  {
    // Saloon
    add(Lsuper, [
      box(19.6, 0.28, 7.4, -3.4, 2.46, 0),
      box(19.2, 0.26, 7.2, -3.4, 4.86, 0),
      box(0.45, 2.35, 7.0, 6.2, 2.65, 0),
      box(0.35, 2.35, 7.0, -13.0, 2.65, 0),
      box(6.4, 0.22, 6.8, -16.2, 4.82, 0),
      box(0.30, 2.25, 0.30, -19.0, 2.58, -3.1),
      box(0.30, 2.25, 0.30, -19.0, 2.58, 3.1),
    ], M.white);
    const mulls = [], wins = [];
    for (const s of [1, -1]) {
      wins.push(box(18.2, 1.65, 0.16, -3.4, 3.05, s * 3.45));
      for (let mx = -12.0; mx <= 5.5; mx += 2.9) mulls.push(box(0.24, 2.25, 0.28, mx, 2.68, s * 3.58));
      mulls.push(box(19.2, 0.52, 0.28, -3.4, 2.62, s * 3.58));
    }
    // Wheelhouse
    add(Lsuper, [
      box(10.8, 0.24, 5.6, -0.7, 5.14, 0),
      box(9.8, 0.26, 5.4, -1.1, 7.22, 0),
      box(0.35, 1.95, 5.2, -6.0, 5.34, 0),
    ], M.white);
    wins.push(box(0.18, 1.35, 4.9, 4.35, 5.75, 0));
    for (const s of [1, -1]) {
      wins.push(box(9.8, 1.35, 0.16, -0.9, 5.75, s * 2.66));
      for (let mx = -5.4; mx <= 4.2; mx += 2.4) mulls.push(box(0.22, 1.95, 0.24, mx, 5.35, s * 2.76));
      mulls.push(box(10.4, 0.55, 0.24, -0.7, 5.34, s * 2.76));
    }
    for (const mz of [-2.4, -0.8, 0.8, 2.4]) mulls.push(box(0.24, 1.95, 0.20, 4.48, 5.35, mz));
    // Flybridge + radar arch
    add(Lsuper, [
      box(14.8, 0.22, 5.1, -4.7, 7.48, 0),
      box(0.32, 0.92, 4.9, 2.5, 7.68, 0),
      box(14.4, 0.72, 0.26, -4.7, 7.68, 2.42),
      box(14.4, 0.72, 0.26, -4.7, 7.68, -2.42),
      box(0.28, 0.72, 4.9, -11.9, 7.68, 0),
    ], M.white);
    mulls.push(
      rod([-4.5, 7.7, -2.3], [-5.8, 9.65, -1.9], 0.16, 0.14, 10),
      rod([-4.5, 7.7, 2.3], [-5.8, 9.65, 1.9], 0.16, 0.14, 10),
      box(0.55, 0.26, 4.2, -5.8, 9.52, 0),
      cyl(0.42, 0.58, -5.8, 9.78, -1.1, 14),
      cyl(0.42, 0.58, -5.8, 9.78, 1.1, 14)
    );
    add(Lsuper, mulls, M.metal);
    add(Lsuper, wins, M.glass);
  }

  // 4. SINGLE HOLLOW ALUMINIUM MAST (72.25 m / 237 ft) — Primary Accent Path!
  const Lmast = new THREE.Group();
  Lmast.name = 'mast';
  heelGroup.add(Lmast);
  {
    // Tapered elliptical hollow aluminium mast (pronounced airfoil chord 1.56 m × 0.92 m at base)
    const mastGeo = buildMastLoft(MAST_X, -1.4, MAST_H, 0.78, 0.46, 0.34, 0.20, 22);
    setS(mastGeo, (x, y) => clamp((y - 2.2) / (MAST_H - 2.2), 0, 1));
    setR(mastGeo, (x, y) => 1.0 + clamp((MAST_H - y) / (MAST_H + 10.0), 0, 1));
    add(Lmast, [mastGeo], M.accMast);

    // Deck collar & gooseneck fitting
    add(Lmast, [
      cyl(0.96, 0.48, MAST_X, 2.55, 0, 20),
      box(1.45, 0.88, 0.96, MAST_X - 0.65, 6.2, 0),
      box(1.6, 0.26, 0.32, MAST_X - 0.45, MAST_H - 0.26, 0),
    ], M.metal2);

    P.mastStep = [MAST_X, 2.8, 0.5];
    P.mastMid = [MAST_X, 38.0, 0.4];
    P.mastUpper = [MAST_X, 52.0, 0.0];
    P.mastTop = [MAST_X, MAST_H, 0.0];
  }

  // 5. FIVE TIERS OF SWEPT-BACK HORIZONTAL SPREADERS (highlighted during Beat 3 heel!)
  const Lspreaders = new THREE.Group();
  Lspreaders.name = 'spreaders';
  heelGroup.add(Lspreaders);
  {
    const spGs = [];
    for (const sp of SPREADER_LEVELS) {
      for (const s of [1, -1]) {
        const arm = rod([MAST_X, sp.y, 0], [MAST_X - sp.sweep, sp.y + 0.32, s * sp.span], 0.20, 0.10, 10);
        setS(arm, (x, y) => clamp((y - 10) / 60, 0, 1));
        spGs.push(arm);
      }
    }
    add(Lspreaders, spGs, M.accSpreader);
    P.spreader2 = [MAST_X - 1.25, 29.8, 4.8];
    P.spreader3 = [MAST_X - 1.10, 41.8, 4.2];
  }

  // 6. STANDING RIGGING + FURLED SAILS (in-boom furled mainsail + tightly furled headsails on stays!)
  const Lrig = new THREE.Group();
  Lrig.name = 'rigging';
  heelGroup.add(Lrig);
  {
    const rigGs = [], furledGs = [];
    // Perini Navi furling boom (houses furled mainsail inside!) + boom vang strut
    furledGs.push(box(22.2, 1.05, 0.78, MAST_X - 11.7, 6.10, 0));
    rigGs.push(rod([MAST_X - 0.5, 3.2, 0], [MAST_X - 5.2, 6.2, 0], 0.14, 0.14, 8));

    // Furled genoa / headsail wrapped tightly around headstay (visible cigar-roll along stay!)
    furledGs.push(
      rod([HALF_L - 1.2, 4.6, 0], [MAST_X + 0.85, MAST_H - 2.0, 0], 0.24, 0.16, 10),
      rod([HALF_L - 6.3, 4.1, 0], [MAST_X + 0.65, 56.5, 0], 0.20, 0.13, 10)
    );
    // Standing stays & shrouds
    rigGs.push(
      rod([HALF_L - 0.6, 3.55, 0], [MAST_X + 0.35, MAST_H - 0.4, 0], 0.095, 0.095, 6),
      rod([HALF_L - 5.8, 3.15, 0], [MAST_X + 0.35, 58.0, 0], 0.080, 0.080, 6),
      rod([-HALF_L + 0.8, 2.30, 0], [MAST_X - 0.95, MAST_H - 0.2, 0], 0.090, 0.090, 6)
    );
    for (const s of [1, -1]) {
      const chainZ = s * (hullHalfBeam(MAST_X - 1.5) - 0.2);
      const chainY = hullSheerY(MAST_X - 1.5);
      let prev = [MAST_X - 1.6, chainY, chainZ];
      for (const sp of SPREADER_LEVELS) {
        const cur = [MAST_X - sp.sweep, sp.y + 0.32, s * sp.span];
        rigGs.push(rod(prev, cur, 0.085, 0.085, 6));
        rigGs.push(rod(cur, [MAST_X, sp.y - 11.2, 0], 0.065, 0.065, 6));
        prev = cur;
      }
      rigGs.push(rod(prev, [MAST_X, MAST_H - 0.5, 0], 0.075, 0.075, 6));
    }
    add(Lrig, rigGs, M.rigMat);
    add(Lrig, furledGs, M.furlMat);

    P.boom = [MAST_X - 12.0, 6.6, 0.5];
    P.furledStay = [16.5, 36.0, 0.3];
  }

  // 7. KEEL TRUNK, HYDRAULIC LIFTING RAM & RETRACTABLE CENTREBOARD (RAISED inside trunk!)
  const Ltrunk = new THREE.Group();
  Ltrunk.name = 'trunk';
  heelGroup.add(Ltrunk);
  {
    const tx = MAST_X - 0.8;
    add(Ltrunk, [
      box(8.0, 5.8, 0.28, tx, -3.7, -0.82),
      box(0.32, 5.8, 1.64, tx + 3.9, -3.7, 0),
      box(0.32, 5.8, 1.64, tx - 3.9, -3.7, 0),
      box(8.0, 0.28, 1.64, tx, 1.98, 0),
    ], M.metal2);

    // Hydraulic lifting cylinder housing
    const ramHousing = cyl(0.36, 4.0, tx + 0.4, -2.0, 0, 16);
    setS(ramHousing, (x, y) => lerp(0.0, 0.35, clamp((2.0 - y) / 4.0, 0, 1)));
    const ramSide = cyl(0.26, 3.6, tx - 1.8, -1.8, 0, 14);
    setS(ramSide, (x, y) => lerp(0.05, 0.35, clamp((1.8 - y) / 3.6, 0, 1)));
    add(Ltrunk, [ramHousing, ramSide], M.accCB);

    add(Ltrunk, [
      box(1.15, 0.72, 0.62, tx + 2.3, 0.55, -0.15),
      rod([tx + 2.1, 0.95, 0], [tx + 0.4, 1.35, 0], 0.08, 0.08, 8),
      rod([tx + 2.1, 0.65, 0], [tx - 1.8, 1.15, 0], 0.07, 0.07, 8),
    ], M.dark);

    P.trunk = [tx + 0.4, 0.3, 0.4];
  }

  const Lcb = new THREE.Group();
  Lcb.name = 'centreboard';
  heelGroup.add(Lcb);
  {
    const tx = MAST_X - 0.8;
    const piston = cyl(0.18, 5.8, tx + 0.4, -3.9, 0, 14);
    setS(piston, (x, y) => lerp(0.30, 0.45, clamp((1.9 - y) / 5.8, 0, 1)));

    const blade = buildFoil(6.4, 5.1, 5.75, 0.80, 0.60, tx, 1.70, 0.65);
    setS(blade, (x, y) => lerp(0.42, 0.92, clamp((1.70 - y) / 5.75, 0, 1)));

    const foot = buildFoil(5.4, 5.1, 0.78, 0.96, 0.86, tx - 0.55, -3.30, 0.12);
    setS(foot, (x, y) => lerp(0.90, 1.00, clamp((-3.30 - y) / 0.78, 0, 1)));

    add(Lcb, [piston, blade, foot], M.accCB);

    P.cbMid = [tx, -1.8, 0.4];
    P.cbBot = [tx - 0.6, -4.05, 0.0];
  }

  // 8. 1:1 METRE-SCALE 20-STORY OFFICE BUILDING (72.0 m, diagrammatic lighter 4th line tier!)
  const Lbldg = new THREE.Group();
  Lbldg.name = 'building';
  scene.add(Lbldg);
  {
    const gs = [];
    gs.push(box(BLDG_W - 0.9, BLDG_H - 0.2, BLDG_D - 0.9, BLDG_X, 0, 0));
    for (let fl = 0; fl <= BLDG_FLOORS; fl++) {
      const y = fl * BLDG_FLOOR_H;
      const th = fl === 0 ? 0.55 : (fl === BLDG_FLOORS ? 0.65 : 0.36);
      gs.push(box(BLDG_W + 0.1, th, BLDG_D + 0.1, BLDG_X, y - th * 0.5, 0));
    }
    for (let ix = 0; ix <= 5; ix++) {
      const cx = BLDG_X - BLDG_W / 2 + (ix / 5) * BLDG_W;
      for (const sz of [-1, 1]) gs.push(box(0.55, BLDG_H, 0.55, cx, 0, sz * (BLDG_D / 2 - 0.15)));
    }
    for (let iz = 1; iz < 4; iz++) {
      const cz = -BLDG_D / 2 + (iz / 4) * BLDG_D;
      for (const sx of [-1, 1]) gs.push(box(0.55, BLDG_H, 0.55, BLDG_X + sx * (BLDG_W / 2 - 0.15), 0, cz));
    }
    gs.push(box(BLDG_W + 2.6, 0.45, BLDG_D + 1.8, BLDG_X, -0.45, 0));
    add(Lbldg, gs, M.diagram);
    P.bldgTop = [BLDG_X, BLDG_H, 0];
    P.bldgBase = [BLDG_X, 0, 0];
  }

  return {
    root,
    heelGroup,
    layers: {
      hull: Lhull, interior: Linterior, super: Lsuper,
      mast: Lmast, spreaders: Lspreaders, rigging: Lrig,
      trunk: Ltrunk, cb: Lcb, building: Lbldg,
    },
    P,
  };
}
