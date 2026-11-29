// Engineered 2D -> 3D extruded geometry primitives for Color-Coded Mechanism (STYLE.md §2).
// Zero bevels (a bevel doubles the outline). Involute gears, gear racks, spoke windows, rounded hulls, spirals.
import * as THREE from 'three';

const TAU = Math.PI * 2;
const inv = a => Math.tan(a) - a;

// Involute spur gear in XZ plane (shape angle θ -> world angle -θ).
export function involute(z, m, o = {}) {
  const pa = (o.pa ?? 20) * Math.PI / 180, ha = o.add ?? 1, hf = o.ded ?? 1.25, back = o.backlash ?? 0.04;
  const rp = m * z / 2, rb = rp * Math.cos(pa), ra = rp + ha * m, rf = rp - hf * m;
  const psi = Math.PI / (2 * z) - back / z;
  const flankAng = r => psi + inv(pa) - inv(Math.acos(Math.min(1, rb / r)));
  const r0 = Math.max(rb, rf), N = o.steps ?? 5;
  let rTip = ra;
  if (flankAng(ra) < 0.002) {
    let lo = r0, hi = ra;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      flankAng(mid) > 0.002 ? lo = mid : hi = mid;
    }
    rTip = lo;
  }
  const pts = [];
  for (let i = 0; i < z; i++) {
    const c = i * TAU / z;
    const P = (r, a) => pts.push([r * Math.cos(a), r * Math.sin(a)]);
    if (r0 > rf) P(rf, c - flankAng(r0));
    for (let k = 0; k <= N; k++) { const r = r0 + (rTip - r0) * (k / N) ** 1.4; P(r, c - flankAng(r)); }
    P(rTip, c);
    for (let k = N; k >= 0; k--) { const r = r0 + (rTip - r0) * (k / N) ** 1.4; P(r, c + flankAng(r)); }
    if (r0 > rf) P(rf, c + flankAng(r0));
    const a1 = c + flankAng(r0), a2 = c + TAU / z - flankAng(r0);
    for (let k = 1; k < 4; k++) P(rf, a1 + (a2 - a1) * k / 4);
  }
  return { pts, rp, ra, rf, rb, z, m };
}

// Involute sector gear (arc from aStart to aEnd radians, with inner rim radius rIn) — ideal for inclinometer sector.
export function sectorGear(z, m, aStart, aEnd, rIn, o = {}) {
  const pa = (o.pa ?? 20) * Math.PI / 180, ha = o.add ?? 1, hf = o.ded ?? 1.25, back = o.backlash ?? 0.04;
  const rp = m * z / 2, rb = rp * Math.cos(pa), ra = rp + ha * m, rf = rp - hf * m;
  const psi = Math.PI / (2 * z) - back / z;
  const flankAng = r => psi + inv(pa) - inv(Math.acos(Math.min(1, rb / r)));
  const r0 = Math.max(rb, rf), N = o.steps ?? 5;
  const pitch = TAU / z;
  const i0 = Math.ceil(aStart / pitch), i1 = Math.floor(aEnd / pitch);
  const pts = [];
  const P = (r, a) => pts.push([r * Math.cos(a), r * Math.sin(a)]);
  P(rIn, aStart);
  P(rf, aStart);
  for (let i = i0; i <= i1; i++) {
    const c = i * pitch;
    if (r0 > rf) P(rf, c - flankAng(r0));
    for (let k = 0; k <= N; k++) { const r = r0 + (ra - r0) * (k / N) ** 1.4; P(r, c - flankAng(r)); }
    P(ra, c);
    for (let k = N; k >= 0; k--) { const r = r0 + (ra - r0) * (k / N) ** 1.4; P(r, c + flankAng(r)); }
    if (r0 > rf) P(rf, c + flankAng(r0));
    if (i < i1) {
      const a1 = c + flankAng(r0), a2 = c + pitch - flankAng(r0);
      for (let k = 1; k < 3; k++) P(rf, a1 + (a2 - a1) * k / 3);
    }
  }
  P(rf, aEnd);
  P(rIn, aEnd);
  const steps = 40;
  for (let k = 1; k < steps; k++) P(rIn, aEnd + (aStart - aEnd) * k / steps);
  return { pts, rp, ra, rf, z, m };
}

// Linear involute gear rack (20° pressure angle): teeth along +Y from y=0 to nTeeth*pi*m, facing -X (pinion on left) or +X.
export function rackProfile(nTeeth, m, backW = 1.1, dir = -1) {
  const p = Math.PI * m, pa = 20 * Math.PI / 180;
  const add = m * 1.0, ded = m * 1.25;
  const slope = Math.tan(pa);
  const pts = [];
  const H = nTeeth * p;
  // pitch line at x = 0; tooth tip at dir * add; tooth root at -dir * ded; back face at -dir * (ded + backW)
  const xBack = -dir * (ded + backW);
  const xRoot = -dir * ded;
  const xTip = dir * add;
  pts.push([xBack, 0]);
  pts.push([xRoot, 0]);
  for (let i = 0; i < nTeeth; i++) {
    const y0 = i * p;
    const t0 = y0 + p * 0.25 - add * slope;
    const t1 = y0 + p * 0.25 + ded * slope;
    const t2 = y0 + p * 0.75 - ded * slope;
    const t3 = y0 + p * 0.75 + add * slope;
    // wait: root is wider at base, tooth tip is narrower!
    const rA = y0 + p * 0.25 - ded * slope;
    const tipA = y0 + p * 0.25 + add * slope;
    const tipB = y0 + p * 0.75 - add * slope;
    const rB = y0 + p * 0.75 + ded * slope;
    void t0; void t1; void t2; void t3;
    pts.push([xRoot, rA], [xTip, tipA], [xTip, tipB], [xRoot, rB]);
  }
  pts.push([xRoot, H], [xBack, H]);
  return { pts, pitch: p, height: H };
}

// Spoke cut-out windows between rHub and rRim
export function windows(n, rHub, rRim, w, phase = 0) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a0 = phase + i * TAU / n, a1 = a0 + TAU / n;
    const poly = [];
    const ao = Math.asin(Math.min(0.95, w / rRim)), ai = Math.asin(Math.min(0.95, w / rHub));
    const M = 32;
    for (let k = 0; k <= M; k++) { const a = a0 + ao + (a1 - ao - a0 - ao) * k / M; poly.push([rRim * Math.cos(a), rRim * Math.sin(a)]); }
    for (let k = 0; k <= 10; k++) { const a = a1 - ai - (a1 - ai - a0 - ai) * k / 10; poly.push([rHub * Math.cos(a), rHub * Math.sin(a)]); }
    out.push(chaikin(poly, 2));
  }
  return out;
}

export function chaikin(p, it = 2) {
  for (let n = 0; n < it; n++) {
    const q = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    p = q;
  }
  return p;
}

export const circle = (r, n = 96, cx = 0, cy = 0) =>
  Array.from({ length: n }, (_, i) => [cx + r * Math.cos(i * TAU / n), cy + r * Math.sin(i * TAU / n)]);

export function rectPts(x0, y0, x1, y1) {
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
}

// Convex hull of circles [[x, y, r], ...]
export function hull(circles, n = 64) {
  const P = [];
  for (const [x, y, r] of circles) for (let i = 0; i < n; i++) P.push([x + r * Math.cos(i * TAU / n), y + r * Math.sin(i * TAU / n)]);
  P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of P.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

const toV = pts => pts.map(([x, y]) => new THREE.Vector2(x, y));
const area = pts => { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const ccw = p => area(p) < 0 ? p.slice().reverse() : p;
const cw = p => area(p) > 0 ? p.slice().reverse() : p;

// Extrude outline + holes in XZ plane (thickness along +Y, zero bevel).
export function slab(outline, holes, h) {
  const s = new THREE.Shape(toV(ccw(outline)));
  for (const hpts of holes || []) s.holes.push(new THREE.Path(toV(cw(hpts))));
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
}

// Extrude outline + holes in XY plane (thickness along +Z centered or from 0 to d, zero bevel).
export function slabXY(outline, holes, d, centerZ = true) {
  const s = new THREE.Shape(toV(ccw(outline)));
  for (const hpts of holes || []) s.holes.push(new THREE.Path(toV(cw(hpts))));
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 1 });
  if (centerZ) g.translate(0, 0, -d / 2);
  g.computeVertexNormals();
  return g;
}

// Spiral strip (hairspring / HRU coil spring) in XZ plane, thickness along +Y.
export function spiralStrip(rOf, turns, th, h, steps = 110) {
  const N = Math.ceil(turns * steps), outer = [], inner = [];
  for (let i = 0; i <= N; i++) {
    const th0 = i / steps * TAU, r = rOf(th0);
    outer.push([(r + th / 2) * Math.cos(th0), (r + th / 2) * Math.sin(th0)]);
    inner.push([(r - th / 2) * Math.cos(th0), (r - th / 2) * Math.sin(th0)]);
  }
  const poly = outer.concat(inner.reverse());
  const s = new THREE.Shape(toV(ccw(poly)));
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
}

// Spiral strip in XY plane (for vertical inclinometer damping spring), thickness along Z.
export function spiralStripXY(rOf, turns, th, d, steps = 90) {
  const N = Math.ceil(turns * steps), outer = [], inner = [];
  for (let i = 0; i <= N; i++) {
    const th0 = i / steps * TAU, r = rOf(th0);
    outer.push([(r + th / 2) * Math.cos(th0), (r + th / 2) * Math.sin(th0)]);
    inner.push([(r - th / 2) * Math.cos(th0), (r - th / 2) * Math.sin(th0)]);
  }
  const poly = outer.concat(inner.reverse());
  const s = new THREE.Shape(toV(ccw(poly)));
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 1 });
  g.translate(0, 0, -d / 2);
  g.computeVertexNormals();
  return g;
}
