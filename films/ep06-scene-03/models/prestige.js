// Exact-scale Prestige 450 Flybridge yacht in feet (1 unit = 1.0 ft, bow facing -X, waterline y = 0.0).
// Verified dimensions from NTSB MIR-26-32 Table 2 (p.15):
//   LOA = 45.0 ft (x in [-22.5, +22.5]), Beam = 14.0 ft (z in [-7.0, +7.0]),
//   Draft = 3.5 ft (est. hull bottom -2.6, IPS pods to -3.5 ft), Flybridge arch ~14.6 ft above waterline.
import * as THREE from 'three';
import { addGroup, box, cyl, rod, loftStations } from './common.js';

function yBeam(x) {
  if (x <= -22.5) return 0.15;
  if (x < -10.0) {
    const u = (x + 22.5) / 12.5;
    return 0.2 + 6.8 * Math.pow(Math.sin(u * Math.PI * 0.5), 0.72);
  }
  if (x <= 18.0) return 7.0;
  const u = (x - 18.0) / 4.5;
  return 7.0 - 0.55 * u * u;
}

function ySheer(x) {
  if (x < -10) return 5.8 + ((-10 - x) / 12.5) * 1.35;
  if (x < 12) return 5.8 - ((x + 10) / 22) * 0.7;
  return 5.1 - ((x - 12) / 10.5) * 1.1;
}

function yKeel(x) {
  if (x < -13) {
    const u = (x + 22.5) / 9.5;
    return -0.2 - 2.4 * Math.sin(u * Math.PI * 0.5);
  }
  if (x <= 14) return -2.6;
  return -2.6 + ((x - 14) / 8.5) * 1.1;
}

function makeYachtRing(x) {
  const hb = yBeam(x);
  const sh = ySheer(x);
  const ky = yKeel(x);
  return [
    [sh, -hb],
    [1.8, -hb * 0.96],
    [0.0, -hb * 0.88],
    [ky + 0.55, -hb * 0.58],
    [ky, 0],
    [ky + 0.55, hb * 0.58],
    [0.0, hb * 0.88],
    [1.8, hb * 0.96],
    [sh, hb],
  ];
}

export function buildPrestige(U, M) {
  const root = new THREE.Group();
  const xs = [-22.5, -19.5, -16.0, -12.0, -7.0, 0.0, 7.0, 13.0, 18.5, 22.5];
  addGroup(root, [loftStations(xs.map(x => ({ x, pts: makeYachtRing(x) })), true, true)], M.hull);

  // Dark horizontal hullside porthole windows (distinctive Prestige 450 Flybridge silhouette)
  addGroup(root, [
    box(18.0, 1.35, 0.25, -1.5, 2.55, 6.72),
    box(18.0, 1.35, 0.25, -1.5, 2.55, -6.72),
    box(4.2, 1.05, 0.22, -13.5, 3.25, 4.95),
    box(4.2, 1.05, 0.22, -13.5, 3.25, -4.95),
  ], M.dark);

  // Aft swim platform
  addGroup(root, [box(4.6, 0.45, 12.6, 22.2, 0.35, 0)], M.metal2);

  // Main deckhouse salon cabin (stepped white structure + panoramic dark glass strip)
  const cab = new THREE.Shape();
  cab.moveTo(-11.5, 5.2);
  cab.lineTo(-4.8, 9.6);
  cab.lineTo(13.5, 9.6);
  cab.lineTo(15.2, 8.6);
  cab.lineTo(12.2, 5.1);
  cab.closePath();
  const cabG = new THREE.ExtrudeGeometry(cab, { depth: 11.4, bevelEnabled: false });
  cabG.translate(0, 0, -5.7);
  addGroup(root, [cabG], M.white);

  // Raked wrap-around glass windows on main salon
  const win = new THREE.Shape();
  win.moveTo(-9.8, 5.9);
  win.lineTo(-4.2, 9.0);
  win.lineTo(11.4, 9.0);
  win.lineTo(10.8, 5.8);
  win.closePath();
  const winG = new THREE.ExtrudeGeometry(win, { depth: 11.72, bevelEnabled: false });
  winG.translate(0, 0, -5.86);
  addGroup(root, [winG], M.dark);

  // Aft cockpit hardtop overhang
  addGroup(root, [
    box(9.8, 0.55, 11.8, 15.8, 9.15, 0),
    rod([19.8, 4.4, 5.4], [19.8, 9.2, 5.4], 0.24, 0.22, 10),
    rod([19.8, 4.4, -5.4], [19.8, 9.2, -5.4], 0.24, 0.22, 10),
  ], M.white);

  // Upper Flybridge deck, helm console, wind deflector & sweeping radar arch (top ~14.6 ft)
  addGroup(root, [
    box(16.8, 1.35, 9.8, 4.2, 9.60, 0),
    box(3.4, 1.25, 4.6, -1.8, 10.95, 0), // helm console
    box(7.8, 1.15, 7.6, 7.2, 10.95, 0),  // lounge sofa
  ], M.metal);

  // Radar arch + hinged radar dome (MIR-26-32 Sec. 1.4.1!)
  const arch = new THREE.Shape();
  arch.moveTo(8.5, 9.7); arch.lineTo(12.2, 13.8); arch.lineTo(14.5, 13.8);
  arch.lineTo(12.6, 12.1); arch.lineTo(10.8, 9.7); arch.closePath();
  const archG = new THREE.ExtrudeGeometry(arch, { depth: 9.2, bevelEnabled: false });
  archG.translate(0, 0, -4.6);
  addGroup(root, [archG, cyl(1.15, 0.72, 13.6, 13.85, 0, 18)], M.white);

  // Stainless bow rails
  const rails = [];
  for (let i = 0; i < 4; i++) {
    const x0 = -21.2 + i * 3.8, x1 = x0 + 3.8;
    const z0 = yBeam(x0) * 0.88, z1 = yBeam(x1) * 0.88;
    const y0 = ySheer(x0), y1 = ySheer(x1);
    rails.push(rod([x0, y0, z0], [x0, y0 + 1.8, z0], 0.08, 0.08, 6));
    rails.push(rod([x0, y0, -z0], [x0, y0 + 1.8, -z0], 0.08, 0.08, 6));
    rails.push(rod([x0, y0 + 1.8, z0], [x1, y1 + 1.8, z1], 0.09, 0.09, 6));
    rails.push(rod([x0, y0 + 1.8, -z0], [x1, y1 + 1.8, -z1], 0.09, 0.09, 6));
  }
  addGroup(root, rails, M.metal2);

  // Twin Volvo Penta IPS 600 forward-facing underwater pods (x = +14.8, z = +-3.3)
  addGroup(root, [
    cyl(0.65, 1.35, 14.8, -3.15, 3.3, 14),
    cyl(0.65, 1.35, 14.8, -3.15, -3.3, 14),
    box(2.1, 0.82, 0.82, 14.2, -3.45, 3.3),
    box(2.1, 0.82, 0.82, 14.2, -3.45, -3.3),
  ], M.dark);

  function anchors() {
    root.updateMatrixWorld(true);
    const w = p => new THREE.Vector3(...p).applyMatrix4(root.matrixWorld);
    return {
      bow: w([-22.5, 4.5, 0]),
      stern: w([22.5, 4.5, 0]),
      archTop: w([13.6, 14.6, 0]),
      deckMid: w([0, 9.6, 0]),
    };
  }

  return { root, anchors };
}
