// Conceptual Flaw 2 hardware cutaway: bolted multi-layer flange & shear-pin core (1 unit = 1 mm schematic).
// Used solely in closing teaser Beats 13–14 ("but Flaw number two hides inside the hardware itself.").
import * as THREE from 'three';
import { addGroup, box, cyl, ring, setS, setFace, makeMat, ACC_HEX } from './common.js';

function makeCutCylinder(r0, r1, h, t0, t1, y0 = 0, seg = 32) {
  const pos = [], norm = [], face = [], aS = [], aR = [];
  const pt = (r, th, y) => [r * Math.cos(th), y, r * Math.sin(th)];
  const pushTri = (p0, p1, p2, n, ft) => {
    pos.push(...p0, ...p1, ...p2);
    norm.push(...n, ...n, ...n);
    face.push(ft, ft, ft);
    aS.push(0, 0, 0);
    aR.push(0, 0, 0);
  };
  for (let i = 0; i < seg; i++) {
    const ta = t0 + (t1 - t0) * i / seg;
    const tb = t0 + (t1 - t0) * (i + 1) / seg;
    const n0 = [Math.cos(ta), 0, Math.sin(ta)], n1 = [Math.cos(tb), 0, Math.sin(tb)];
    // Outer wall (CCW viewed from outside: +n)
    const p00 = pt(r1, ta, y0), p10 = pt(r1, tb, y0), p11 = pt(r1, tb, y0 + h), p01 = pt(r1, ta, y0 + h);
    pos.push(...p00, ...p01, ...p11, ...p00, ...p11, ...p10);
    norm.push(...n0, ...n0, ...n1, ...n0, ...n1, ...n1);
    face.push(0, 0, 0, 0, 0, 0); aS.push(0, 0, 0, 0, 0, 0); aR.push(0, 0, 0, 0, 0, 0);
    // Inner bore wall (CCW viewed from bore center: -n)
    if (r0 > 0.01) {
      const q00 = pt(r0, ta, y0), q10 = pt(r0, tb, y0), q11 = pt(r0, tb, y0 + h), q01 = pt(r0, ta, y0 + h);
      const m0 = [-n0[0], 0, -n0[2]], m1 = [-n1[0], 0, -n1[2]];
      pos.push(...q00, ...q11, ...q01, ...q00, ...q10, ...q11);
      norm.push(...m0, ...m1, ...m0, ...m0, ...m1, ...m1);
      face.push(0, 0, 0, 0, 0, 0); aS.push(0, 0, 0, 0, 0, 0); aR.push(0, 0, 0, 0, 0, 0);
    }
    // Top cap (+Y outward: CCW looking down from +Y!)
    pushTri(pt(r0, ta, y0 + h), pt(r1, tb, y0 + h), pt(r1, ta, y0 + h), [0, 1, 0], 2);
    pushTri(pt(r0, ta, y0 + h), pt(r0, tb, y0 + h), pt(r1, tb, y0 + h), [0, 1, 0], 2);
    // Bottom cap (-Y outward: CCW looking up from -Y!)
    pushTri(pt(r0, ta, y0), pt(r1, ta, y0), pt(r1, tb, y0), [0, -1, 0], 2);
    pushTri(pt(r0, ta, y0), pt(r1, tb, y0), pt(r0, tb, y0), [0, -1, 0], 2);
  }
  // Cut faces (ft = 1 -> 45° screen-space cross-section hatching ONLY on cut vertical faces!)
  const nA = [-Math.sin(t0), 0, Math.cos(t0)];
  const nB = [Math.sin(t1), 0, -Math.cos(t1)];
  pushTri(pt(r0, t0, y0), pt(r1, t0, y0), pt(r1, t0, y0 + h), nA, 1);
  pushTri(pt(r0, t0, y0), pt(r1, t0, y0 + h), pt(r0, t0, y0 + h), nA, 1);
  pushTri(pt(r0, t1, y0), pt(r1, t1, y0 + h), pt(r1, t1, y0), nB, 1);
  pushTri(pt(r0, t1, y0), pt(r0, t1, y0 + h), pt(r1, t1, y0 + h), nB, 1);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  g.setAttribute('aFace', new THREE.Float32BufferAttribute(face, 1));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1));
  g.setAttribute('aR', new THREE.Float32BufferAttribute(aR, 1));
  return g;
}

export function buildHardware(U, M) {
  const root = new THREE.Group();
  root.name = 'hardware';

  const flawU = { value: 0 };
  const M_FLAW = makeMat(U, ACC_HEX, { kind: 9, crack: flawU });

  // Outer steel flanged housing (quarter cut open facing camera +X/+Z!)
  const t0 = Math.PI * 0.52, t1 = Math.PI * 2.02;
  addGroup(root, [
    makeCutCylinder(24, 34, 52, t0, t1, -26, 36),       // Outer barrel
    makeCutCylinder(34, 48, 9, t0, t1, -26, 36),        // Lower flange
    makeCutCylinder(34, 48, 9, t0, t1, 17, 36),         // Upper flange
  ], M.metal);

  // Inner laminate / insulator sleeve (distinct lighter hatch!)
  addGroup(root, [
    makeCutCylinder(15, 23.6, 54, t0, t1, -27, 32),
  ], M.plastic);

  // Central machined shear-pin shaft (solid dark alloy)
  addGroup(root, [
    cyl(14.2, 66, 0, -33, 0, 28),
    ring(14.2, 18.2, 4.0, 0, 28, 0, 24),
  ], M.dark);

  // Hex socket flange bolts around outer flanges
  const bolts = [];
  for (let i = 0; i < 8; i++) {
    const a = t0 + 0.25 + (t1 - t0 - 0.5) * (i / 7);
    const bx = 41.5 * Math.cos(a), bz = 41.5 * Math.sin(a);
    bolts.push(cyl(3.2, 4.2, bx, 26, bz, 6));
    bolts.push(cyl(3.2, 4.2, bx, -30.2, bz, 6));
  }
  addGroup(root, bolts, M.mid);

  // Hidden internal #FF4D1A flaw crack propagating from inner bore across shear collar!
  const flawCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(14.2, 0.0, 2.5),
    new THREE.Vector3(18.0, 4.5, 1.8),
    new THREE.Vector3(21.5, -2.5, 2.2),
    new THREE.Vector3(26.0, 3.0, 1.8),
    new THREE.Vector3(31.5, -1.5, 1.6),
  ]);
  const flawGeo = new THREE.TubeGeometry(flawCurve, 40, 1.15, 8, false);
  const uv = flawGeo.attributes.uv;
  const aS = new Float32Array(uv.count);
  for (let i = 0; i < uv.count; i++) aS[i] = uv.getX(i);
  flawGeo.setAttribute('aS', new THREE.BufferAttribute(aS, 1));
  addGroup(root, [flawGeo], M_FLAW);

  const P = {
    flaw: [22.0, 2.0, 2.2],
    core: [0, 0, 14.5],
    flange: [40, 22, -20],
  };

  function setState({ flaw = 0 }) {
    flawU.value = flaw;
  }

  return { root, P, setState };
}
