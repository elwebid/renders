// 10-meter coastal cruiser (1:1 true metre scale comparator for Act I).
// Positioned at (44.0, 1.5, 12.5) beside S/Y Bayesian so the pullback delivers immediate scale shock.
import * as THREE from 'three';
import { clamp, lerp } from '/core/lib.js';

function shadowy(m) { m.castShadow = true; m.receiveShadow = true; return m; }

function rod(a, b, r0, r1 = r0, seg = 8) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va), len = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  g.translate((va.x + vb.x) / 2, (va.y + vb.y) / 2, (va.z + vb.z) / 2);
  return g;
}

// Smooth lofted 10.0 m × 3.2 m coastal cruiser hull (waterline at local y = 1.70 m, fin keel foot at y = 0)
function buildCruiserHullGeom() {
  const LOA = 10.0, HALF_L = 5.0, HALF_B = 1.62;
  const WL = 1.70;
  const nX = 28, nV = 14;
  const halfB = x => {
    const u = clamp((x + HALF_L) / LOA, 0, 1);
    if (u < 0.45) return HALF_B * (0.68 + 0.32 * Math.sin((u / 0.45) * Math.PI * 0.5) ** 0.8);
    return HALF_B * Math.pow(Math.max(0, 1 - (u - 0.45) / 0.55), 1.05);
  };
  const sheerY = x => {
    const u = clamp((x + HALF_L) / LOA, 0, 1);
    return WL + 0.92 + 0.14 * u + 0.28 * Math.pow(Math.max(0, u - 0.5) / 0.5, 1.8);
  };
  const keelY = x => {
    const u = clamp((x + HALF_L) / LOA, 0, 1);
    if (u < 0.18) return WL - lerp(0.18, 0.52, u / 0.18);
    if (u < 0.72) return WL - 0.52 - 0.08 * Math.sin(((u - 0.18) / 0.54) * Math.PI);
    return lerp(WL - 0.52, sheerY(x) - 0.05, Math.pow((u - 0.72) / 0.28, 1.7));
  };

  const rings = [];
  for (let i = 0; i <= nX; i++) {
    const x = lerp(-HALF_L, HALF_L, i / nX);
    const hb = halfB(x), y0 = keelY(x), y1 = sheerY(x);
    const ring = [];
    // Port sheer -> keel -> starboard sheer -> back across deck to port sheer
    for (let j = 0; j <= nV; j++) {
      const s = j / nV; // 0 = keel, 1 = sheer
      const y = lerp(y0, y1, s);
      const z = hb * Math.pow(Math.sin(s * Math.PI * 0.5), 0.72);
      ring.push([x, y, z]);
    }
    for (let j = nV - 1; j >= 0; j--) {
      const s = j / nV;
      const y = lerp(y0, y1, s);
      const z = -hb * Math.pow(Math.sin(s * Math.PI * 0.5), 0.72);
      ring.push([x, y, z]);
    }
    rings.push(ring);
  }

  const m = rings[0].length;
  const pos = [], idx = [];
  for (const r of rings) for (const p of r) pos.push(...p);
  for (let i = 0; i < nX; i++) {
    for (let j = 0; j < m - 1; j++) {
      const a = i * m + j, b = i * m + j + 1, c = (i + 1) * m + j, d = (i + 1) * m + j + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  // Close deck top across each station
  const deckStart = pos.length / 3;
  for (let i = 0; i <= nX; i++) {
    const r = rings[i];
    const stbd = r[nV], port = r[m - 1];
    pos.push(stbd[0], stbd[1], stbd[2]);
    pos.push(stbd[0], stbd[1] + 0.07, 0);
    pos.push(port[0], port[1], port[2]);
  }
  for (let i = 0; i < nX; i++) {
    const a = deckStart + i * 3, b = a + 1, c = a + 2;
    const a2 = a + 3, b2 = a + 4, c2 = a + 5;
    idx.push(a, b, a2, b, b2, a2, b, c, b2, c, c2, b2);
  }
  // Transom cap at stern (i = 0)
  const tc = pos.length / 3;
  pos.push(-HALF_L, WL + 0.3, 0);
  for (let j = 0; j < m - 1; j++) idx.push(tc, j, j + 1);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function buildCoastalCruiser(M) {
  const root = new THREE.Group();
  const WL = 1.70;

  // Hull shell
  root.add(shadowy(new THREE.Mesh(buildCruiserHullGeom(), M.cruiserWhite)));

  // Fin keel + small cast bulb resting cleanly at y = 0
  const keelShape = new THREE.Shape();
  keelShape.moveTo(-0.55, 0.05);
  keelShape.lineTo(1.25, 0.05);
  keelShape.lineTo(0.85, 1.35);
  keelShape.lineTo(-0.85, 1.35);
  keelShape.closePath();
  const keelG = new THREE.ExtrudeGeometry(keelShape, { depth: 0.22, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 });
  keelG.translate(0, 0, -0.11);
  root.add(shadowy(new THREE.Mesh(keelG, M.hullLower)));

  const bulb = new THREE.CylinderGeometry(0.14, 0.17, 1.85, 16);
  bulb.rotateZ(Math.PI / 2);
  bulb.translate(0.32, 0.16, 0);
  root.add(shadowy(new THREE.Mesh(bulb, M.hullLower)));

  // Spade rudder
  const rud = new THREE.BoxGeometry(0.45, 1.05, 0.09);
  rud.translate(-3.9, 0.95, 0);
  root.add(shadowy(new THREE.Mesh(rud, M.hullLower)));

  // Low coachroof + cockpit coaming + tinted portlights
  const coach = new THREE.BoxGeometry(3.8, 0.52, 1.85);
  coach.translate(0.35, WL + 1.24, 0);
  root.add(shadowy(new THREE.Mesh(coach, M.cruiserWhite)));

  const winL = new THREE.BoxGeometry(2.6, 0.22, 1.90);
  winL.translate(0.35, WL + 1.28, 0);
  root.add(shadowy(new THREE.Mesh(winL, M.glass)));

  // Teak cockpit benches
  for (const s of [-1, 1]) {
    const bench = new THREE.BoxGeometry(2.3, 0.10, 0.52);
    bench.translate(-3.1, WL + 1.04, s * 0.85);
    root.add(shadowy(new THREE.Mesh(bench, M.teak)));
  }

  // Compact bare 12.5 m aluminium mast (above waterline -> y = WL + 12.5 = 14.2 m)
  const MAST_X = 0.75, MAST_BASE = WL + 1.48, MAST_TOP = WL + 12.5;
  const mastH = MAST_TOP - MAST_BASE;
  const mastG = new THREE.CylinderGeometry(0.065, 0.11, mastH, 16);
  mastG.scale(1.25, 1, 0.78);
  mastG.translate(MAST_X, MAST_BASE + mastH / 2, 0);
  root.add(shadowy(new THREE.Mesh(mastG, M.aluminium)));

  // Compact boom with neatly furled sail cover (zero sails hoisted!)
  const boomY = MAST_BASE + 0.95;
  const boomG = new THREE.CylinderGeometry(0.075, 0.085, 3.6, 12);
  boomG.rotateZ(Math.PI / 2);
  boomG.translate(MAST_X - 1.85, boomY, 0);
  root.add(shadowy(new THREE.Mesh(boomG, M.aluminium)));
  const furled = new THREE.CylinderGeometry(0.085, 0.10, 3.3, 12);
  furled.rotateZ(Math.PI / 2);
  furled.translate(MAST_X - 1.80, boomY + 0.09, 0);
  root.add(shadowy(new THREE.Mesh(furled, M.furledSail)));

  // Single pair of spreaders + simple forestay, backstay & shrouds
  const spY = MAST_BASE + mastH * 0.52;
  for (const s of [-1, 1]) {
    root.add(shadowy(new THREE.Mesh(rod([MAST_X, spY, 0], [MAST_X - 0.18, spY + 0.05, s * 1.32], 0.032, 0.022), M.spreader)));
    root.add(shadowy(new THREE.Mesh(rod([MAST_X, MAST_TOP - 0.25, 0], [MAST_X - 0.18, spY + 0.05, s * 1.32], 0.016), M.stainless)));
    root.add(shadowy(new THREE.Mesh(rod([MAST_X - 0.18, spY + 0.05, s * 1.32], [MAST_X - 0.22, WL + 1.02, s * 1.46], 0.018), M.stainless)));
    root.add(shadowy(new THREE.Mesh(rod([MAST_X, spY, 0], [MAST_X - 0.22, WL + 1.02, s * 1.46], 0.015), M.stainless)));
  }
  root.add(shadowy(new THREE.Mesh(rod([MAST_X, MAST_TOP - 0.15, 0], [4.95, WL + 1.34, 0], 0.020), M.stainless)));
  root.add(shadowy(new THREE.Mesh(rod([MAST_X, MAST_TOP - 0.10, 0], [-4.92, WL + 0.96, 0], 0.018), M.stainless)));

  return root;
}
