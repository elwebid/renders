// Clean engineered 2D profile & 3D extrusion helpers (zero bevels so own-colour outlines stay crisp and single-line).
import * as THREE from 'three';

const TAU = Math.PI * 2;
const toV = pts => pts.map(([x, y]) => new THREE.Vector2(x, y));
const area = pts => {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2;
};
const ccw = p => (area(p) < 0 ? p.slice().reverse() : p);
const cw = p => (area(p) > 0 ? p.slice().reverse() : p);

export const circle = (r, n = 64, cx = 0, cy = 0) =>
  Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i * TAU) / n), cy + r * Math.sin((i * TAU) / n)]);

export function roundedRect(w, h, r = 0.6, segs = 10, cx = 0, cy = 0) {
  const hw = w / 2, hh = h / 2, rr = Math.min(r, hw * 0.95, hh * 0.95);
  const corners = [
    [cx + hw - rr, cy + hh - rr, 0],
    [cx - hw + rr, cy + hh - rr, Math.PI / 2],
    [cx - hw + rr, cy - hh + rr, Math.PI],
    [cx + hw - rr, cy - hh + rr, (3 * Math.PI) / 2],
  ];
  const pts = [];
  for (const [qx, qy, a0] of corners) {
    for (let i = 0; i <= segs; i++) {
      const a = a0 + (i / segs) * (Math.PI / 2);
      pts.push([qx + rr * Math.cos(a), qy + rr * Math.sin(a)]);
    }
  }
  return pts;
}

export function rectPts(x0, y0, x1, y1) {
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
}

// Extrude a 2D XY outline (+ optional holes) along +Z from z=0 to z=depth (NO bevels!)
export function extrudeZ(outline, holes, depth) {
  const s = new THREE.Shape(toV(ccw(outline)));
  for (const hpts of holes || []) s.holes.push(new THREE.Path(toV(cw(hpts))));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 1 });
  g.computeVertexNormals();
  return g;
}

// Extrude a 2D XZ outline (+ optional holes) along +Y from y=0 to y=height (NO bevels!)
export function slabY(outline, holes, height) {
  const g = extrudeZ(outline, holes, height);
  g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
}

// Clean box centered on X,Y, with Z in [0, depth] or centered if centerZ=true
export function box(w, h, d, centerZ = false) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (!centerZ) g.translate(0, 0, d / 2);
  return g;
}

// Cylinder oriented along Z axis (for horizontal bolts, arbors, pivot pins)
export function cylZ(r, len, segs = 32, centerZ = false) {
  const g = new THREE.CylinderGeometry(r, r, len, segs);
  g.rotateX(Math.PI / 2);
  if (!centerZ) g.translate(0, 0, len / 2);
  return g;
}

// Cylinder oriented along X axis (for horizontal hinge pins)
export function cylX(r, len, segs = 32) {
  const g = new THREE.CylinderGeometry(r, r, len, segs);
  g.rotateZ(Math.PI / 2);
  return g;
}

// Hexagonal bolt head along Z axis (no bevels)
export function hexZ(r, len) {
  const pts = Array.from({ length: 6 }, (_, i) => [r * Math.cos((i * TAU) / 6 + Math.PI / 6), r * Math.sin((i * TAU) / 6 + Math.PI / 6)]);
  return extrudeZ(pts, [], len);
}

// Convex hull of circles [[x, y, r], ...] for smooth architectural arms & bosses
export function hull(circles, n = 36) {
  const P = [];
  for (const [x, y, r] of circles) {
    for (let i = 0; i < n; i++) P.push([x + r * Math.cos((i * TAU) / n), y + r * Math.sin((i * TAU) / n)]);
  }
  P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of P) {
    while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop();
    lo.push(p);
  }
  for (const p of P.slice().reverse()) {
    while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop();
    up.push(p);
  }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

// Crisp up-arrow chevron extruded along Z for upward creep force indicator
export function arrowZ(stemW, stemH, headW, headH, depth) {
  const hw = stemW / 2, hh = headW / 2;
  const pts = [
    [-hw, 0], [hw, 0], [hw, stemH], [hh, stemH],
    [0, stemH + headH], [-hh, stemH], [-hw, stemH],
  ];
  return extrudeZ(pts, [], depth);
}

// Dynamic catenary safety-lanyard cable tube between anchor A and bolt end B with gravity sag
export function lanyardGeo(pA, pB, sag = 2.8, radius = 0.14, segs = 28) {
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = pA[0] + (pB[0] - pA[0]) * u;
    const y = pA[1] + (pB[1] - pA[1]) * u - sag * 4 * u * (1 - u);
    const z = pA[2] + (pB[2] - pA[2]) * u + 0.55 * Math.sin(Math.PI * u);
    pts.push(new THREE.Vector3(x, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, segs, radius, 8, false);
}
