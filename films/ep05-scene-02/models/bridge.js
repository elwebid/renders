// Francis Scott Key Bridge (1977), MV Dali (984 ft), 1970s Reference Ship, and 68 Pre-1996 US Bridges Matrix.
// Scale: 1 unit = 10 ft.
//   Main span: 120 u (1,200 ft) between Pier 17 (x = -60) and Pier 18 (x = +60).
//   Fort McHenry Channel: 70 u (700 ft) wide, x in [-35, +35].
//   Pier 17 setback from channel edge: exact 20 u (200 ft) from x = -35 to fender face x = -55!
//   MV Dali LOA: 98.4 u (984 ft) x 15.8 u (158 ft) beam.
import * as THREE from 'three';
import { clamp, lerp } from '/core/lib.js';
import { addGroup, box, boxC, cyl, rod, setS, setFace, makeMat, ACC_HEX } from './common.js';

export const MAIN_SPAN = 120.0; // 1,200 ft
export const CH_HALF = 35.0;    // 700 ft / 2
export const PIER17_X = -60.0;
export const PIER18_X = 60.0;
export const DALI_L = 98.4;     // 984 ft
export const DALI_B = 15.8;     // 158 ft

function buildTrussSpan(x0, x1, deckY, hMid, hEnd, nBays, width = 7.4) {
  const gs = [];
  const dx = (x1 - x0) / nBays;
  const hAt = (u) => lerp(hEnd, hMid, Math.sin(Math.PI * u) ** 0.75);

  // Deck girder
  gs.push(box(x1 - x0, 1.35, width, (x0 + x1) / 2, deckY, 0));

  for (const sz of [-width / 2 + 0.35, width / 2 - 0.35]) {
    for (let i = 0; i < nBays; i++) {
      const xa = x0 + i * dx, xb = xa + dx;
      const ua = i / nBays, ub = (i + 1) / nBays;
      const ha = hAt(ua), hb = hAt(ub);
      // Top chord
      gs.push(rod([xa, deckY + ha, sz], [xb, deckY + hb, sz], 0.44, 0.44, 6));
      // Vertical post
      gs.push(rod([xa, deckY + 1.1, sz], [xa, deckY + ha, sz], 0.34, 0.34, 6));
      // Warren diagonal alternating
      if (i % 2 === 0) gs.push(rod([xa, deckY + 1.1, sz], [xb, deckY + hb, sz], 0.28, 0.28, 6));
      else gs.push(rod([xa, deckY + ha, sz], [xb, deckY + 1.1, sz], 0.28, 0.28, 6));
    }
    gs.push(rod([x1, deckY + 1.1, sz], [x1, deckY + hAt(1), sz], 0.34, 0.34, 6));
  }
  // Overhead cross portals every 2 bays
  for (let i = 1; i < nBays; i += 2) {
    const x = x0 + i * dx;
    const h = hAt(i / nBays);
    gs.push(rod([x, deckY + h, -width / 2 + 0.35], [x, deckY + h, width / 2 - 0.35], 0.28, 0.28, 6));
  }
  return gs;
}

function buildPier(x, M_COL, M_DARK, withFender = true) {
  const g = new THREE.Group();
  // Twin concrete H-frame columns rising from pile cap to deck (y = 18.5)
  addGroup(g, [
    setS(box(5.4, 21.0, 2.8, x, -2.5, -3.2), (_, y) => clamp((y + 2.5) / 21.0)),
    setS(box(5.4, 21.0, 2.8, x, -2.5, 3.2), (_, y) => clamp((y + 2.5) / 21.0)),
    setS(box(4.8, 2.2, 8.6, x, 11.5, 0), () => 0.65),
    setS(box(5.6, 2.2, 9.2, x, 16.5, 0), () => 0.85),
    setS(box(9.8, 3.2, 12.6, x, -3.4, 0), () => 0.15), // Pile footing cap
  ], M_COL);

  if (withFender) {
    addGroup(g, [
      cyl(2.2, 3.6, x + (x < 0 ? 5.2 : -5.2), -2.2, 5.2, 14),
      cyl(2.2, 3.6, x + (x < 0 ? 5.2 : -5.2), -2.2, -5.2, 14),
    ], M_DARK);
  }
  return g;
}

function buildDali(M) {
  const g = new THREE.Group();
  // Flared ship hull aligned along Z (bow +Z = +DALI_L/2, stern -Z = -DALI_L/2)
  const sh = new THREE.Shape();
  const hl = DALI_L / 2, hb = DALI_B / 2;
  sh.moveTo(-hb * 0.72, -hl);
  sh.lineTo(hb * 0.72, -hl);
  sh.lineTo(hb, -hl * 0.68);
  sh.lineTo(hb, hl * 0.62);
  sh.quadraticCurveTo(hb * 0.78, hl * 0.90, 0, hl);
  sh.quadraticCurveTo(-hb * 0.78, hl * 0.90, -hb, hl * 0.62);
  sh.lineTo(-hb, -hl * 0.68);
  sh.closePath();
  const hull = new THREE.ExtrudeGeometry(sh, { depth: 6.2, bevelEnabled: false, curveSegments: 10 });
  hull.rotateX(-Math.PI / 2);
  hull.translate(0, -1.6, 0);
  addGroup(g, [hull], M.dark);

  // Stacked container bays (distinct gaps let edge shader draw crisp cargo blocks!)
  const bays = [];
  const zStarts = [-26, -15, -4, 7, 18, 29];
  for (let i = 0; i < zStarts.length; i++) {
    const zc = zStarts[i];
    const h = i === 5 ? 5.0 : (i === 4 ? 6.4 : 7.6);
    const w = i === 5 ? DALI_B * 0.72 : DALI_B * 0.88;
    bays.push(box(w, h, 8.8, 0, 4.6, zc));
  }
  addGroup(g, bays, M.white);

  // Aft bridge accommodation tower & funnel
  addGroup(g, [
    box(DALI_B * 0.86, 11.4, 7.6, 0, 4.6, -37.2),
    box(DALI_B * 1.06, 2.0, 2.8, 0, 14.0, -35.8), // Bridge wings
    box(3.2, 4.2, 4.2, 0, 15.8, -41.5),           // Funnel
  ], M.metal);

  return g;
}

function buildRefShip1970(M) {
  const g = new THREE.Group();
  const len = 52.0, beam = 7.6;
  const sh = new THREE.Shape();
  sh.moveTo(-beam * 0.42, -len / 2);
  sh.lineTo(beam * 0.42, -len / 2);
  sh.lineTo(beam * 0.5, len * 0.25);
  sh.quadraticCurveTo(beam * 0.35, len * 0.45, 0, len / 2);
  sh.quadraticCurveTo(-beam * 0.35, len * 0.45, -beam * 0.5, len * 0.25);
  sh.closePath();
  const hull = new THREE.ExtrudeGeometry(sh, { depth: 3.4, bevelEnabled: false, curveSegments: 8 });
  hull.rotateX(-Math.PI / 2);
  hull.translate(0, -1.0, 0);
  addGroup(g, [
    hull,
    box(beam * 0.7, 2.6, 22.0, 0, 2.4, 4.0),
    box(beam * 0.74, 6.2, 5.2, 0, 2.4, -14.0),
  ], M.diag);
  return g;
}

export function buildBridgeScene(U, M) {
  const root = new THREE.Group();
  root.name = 'bridge';

  const pier17Path = { value: 0 };
  const driftPath = { value: 0 };
  const gridPath = { value: 0 };

  const M_PIER17 = makeMat(U, ACC_HEX, { kind: 3, hex0: 0xdcdcd8, path: pier17Path });
  const M_DRIFT = makeMat(U, ACC_HEX, { kind: 3, hex0: 0xf6f5f0, path: driftPath });
  const M_GRID_FLAG = makeMat(U, ACC_HEX, { kind: 3, hex0: 0xd8d8d4, path: gridPath });

  // Main Key Bridge group
  const bridgeG = new THREE.Group();
  root.add(bridgeG);

  const trussGeos = [
    ...buildTrussSpan(-60, 60, 18.5, 22.5, 10.5, 12, 8.2),     // Main 1,200 ft span
    ...buildTrussSpan(-132, -60, 18.5, 13.5, 7.0, 6, 8.2),     // South approach
    ...buildTrussSpan(60, 132, 18.5, 13.5, 7.0, 6, 8.2),       // North approach
  ];
  addGroup(bridgeG, trussGeos, M.metal);

  // Piers 17 & 18 + approach piers
  const pier17G = buildPier(PIER17_X, M_PIER17, M.dark, true);
  const pier18G = buildPier(PIER18_X, M.metal2, M.dark, true);
  const apprPiers = new THREE.Group();
  apprPiers.add(buildPier(-132, M.metal2, M.dark, false));
  apprPiers.add(buildPier(132, M.metal2, M.dark, false));
  bridgeG.add(pier17G, pier18G, apprPiers);

  // Recessed Fort McHenry Channel seabed indicator plate (70 u wide = 700 ft)
  const chG = new THREE.Group();
  addGroup(chG, [
    box(70.0, 0.35, 210.0, 0, -2.55, 0),
    box(0.55, 0.45, 210.0, -CH_HALF, -2.35, 0), // Channel SW edge line
    box(0.55, 0.45, 210.0, CH_HALF, -2.35, 0),  // Channel NE edge line
  ], M.metal2);
  bridgeG.add(chG);

  // 1970s Reference ship (PAPER MODEL)
  const refShipG = buildRefShip1970(M);
  bridgeG.add(refShipG);

  // Full-scale 984-ft MV Dali (REAL WORLD)
  const daliG = buildDali(M);
  bridgeG.add(daliG);

  // Accent off-channel drift ribbon (curving starboard into Pier 17)
  const driftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.3, -108),
    new THREE.Vector3(-4, -0.3, -84),
    new THREE.Vector3(-18, -0.3, -64),
    new THREE.Vector3(-40, -0.3, -52),
    new THREE.Vector3(-56.5, -0.3, -46),
  ]);
  const driftTube = new THREE.TubeGeometry(driftCurve, 44, 1.35, 8, false);
  setS(driftTube, (x, y, z) => clamp((-z - 46) / 62 > 1 ? 0 : 1 - clamp((-z - 46) / 62)));
  // Re-param cleanly along curve U from position? Use TubeGeometry UV.x!
  {
    const uv = driftTube.attributes.uv;
    const a = new Float32Array(uv.count);
    for (let i = 0; i < uv.count; i++) a[i] = uv.getX(i);
    driftTube.setAttribute('aS', new THREE.BufferAttribute(a, 1));
  }
  const driftG = new THREE.Group();
  addGroup(driftG, [driftTube], M_DRIFT);
  bridgeG.add(driftG);

  // 68 Pre-1996 Flagged US Bridges Matrix (exact 17 cols × 4 rows = 68 architectural miniatures!)
  const gridG = new THREE.Group();
  const cols = 17, rows = 4;
  const spX = 14.5, spZ = 18.0;
  const baseGeos = [], flagGeos = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const gx = (c - (cols - 1) / 2) * spX;
      const gz = (r - (rows - 1) / 2) * spZ;
      const sVal = (idx + 0.5) / 68.0;
      baseGeos.push(box(10.8, 0.85, 2.2, gx, 3.6, gz));                  // Miniature deck span
      baseGeos.push(box(1.1, 4.2, 2.8, gx + 3.4, -0.4, gz));             // Opposite pier
      baseGeos.push(box(11.4, 0.4, 4.8, gx, -0.7, gz));                  // Waterway strip
      // Flagged vulnerable pier + warning cap (lights up #FF4D1A sequentially 01 -> 68!)
      flagGeos.push(setS(box(1.5, 4.8, 3.2, gx - 3.4, -0.4, gz), () => sVal));
      flagGeos.push(setS(box(2.2, 1.35, 3.6, gx - 3.4, 4.4, gz), () => sVal));
    }
  }
  addGroup(gridG, baseGeos, M.metal);
  addGroup(gridG, flagGeos, M_GRID_FLAG);
  root.add(gridG);

  const P = {
    pier17: [PIER17_X, 9.0, 0],
    pier17Face: [-55.0, 0.5, 0],
    chEdgeW: [-CH_HALF, 0.5, 0],
    chEdgeE: [CH_HALF, 0.5, 0],
    bridgeMid: [0, 29.0, 0],
    daliBow: [0, 5.0, DALI_L / 2],
  };

  function setState({ refVis = 0, refZ = 0, daliVis = 0, daliDrift = 0, pier17Acc = 0, driftAcc = 0, gridVis = 0, gridFlag = 0 }) {
    bridgeG.visible = gridVis < 0.99;
    refShipG.visible = refVis > 0.01;
    refShipG.position.set(0, 0, refZ);

    daliG.visible = daliVis > 0.01;
    // Slide MV Dali smoothly from z = -88 down-channel -> drift starboard into Pier 17!
    const dX = lerp(0, -49.5, clamp(daliDrift) ** 1.45);
    const dZ = lerp(-86.0, -52.0, clamp(daliDrift));
    const yaw = lerp(0, -0.42, clamp(daliDrift) ** 1.2);
    daliG.position.set(dX, 0, dZ);
    daliG.rotation.y = yaw;
    P.daliBow = [dX + Math.sin(yaw) * (DALI_L / 2), 6.0, dZ + Math.cos(yaw) * (DALI_L / 2)];

    pier17Path.value = pier17Acc;
    driftG.visible = driftAcc > 0.01;
    driftPath.value = driftAcc;

    gridG.visible = gridVis > 0.01;
    gridG.scale.setScalar(lerp(0.65, 1.0, clamp(gridVis)));
    gridPath.value = gridFlag;
  }

  return { root, bridgeG, gridG, daliG, refShipG, P, setState };
}
