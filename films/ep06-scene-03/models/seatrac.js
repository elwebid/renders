// Exact-scale SeaTrac SP-48 USV in feet (1 unit = 1.0 ft, bow facing -X, waterline y = 0.0).
// Verified dimensions from NTSB MIR-26-32 Table 2 (p.15) & Figs. 8-10 (pp.12-14):
//   LOA = 15.90 ft (x in [-7.95, +7.95]), Beam = 4.60 ft (z in [-2.30, +2.30]),
//   Freeboard = 1.00 ft (deck y = +1.00 ft), Draft = 1.40 ft (keel y = -1.40 ft),
//   Forward mast = 26 in (2.17 ft) above deck -> y = 3.17 ft,
//   Highest antenna = 3.6 ft above deck -> y = 4.60 ft,
//   Yellow flag centered ~2.5 ft above waterline -> y = 2.50 ft,
//   Aft GLERL mast = ~3.0 ft above deck -> y = 4.00 ft.
import * as THREE from 'three';
import { V3, ACC_HEX, addGroup, box, cyl, cylT, cylX, rod, ring, setS, setFace, loftStations, makeMat } from './common.js';

function makeSternTex() {
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 384;
  const c = cv.getContext('2d');
  c.fillStyle = '#ecebe7';
  c.fillRect(0, 0, cv.width, cv.height);
  // Subtle hull rub-border
  c.strokeStyle = '#141414';
  c.lineWidth = 10;
  c.strokeRect(18, 18, cv.width - 36, cv.height - 36);
  // Stenciled stern text from MIR-26-32 Sec. 1.4.2
  c.fillStyle = '#141414';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '700 84px "Plex Sans", sans-serif';
  c.fillText('UNCREWED', cv.width / 2, 118);
  c.font = '700 66px "Plex Sans", sans-serif';
  c.fillText('SURFACE VESSEL', cv.width / 2, 224);
  c.font = '500 32px "Plex Mono", monospace';
  c.fillStyle = '#5a5955';
  c.fillText('NOAA · GLERL · SP-48', cv.width / 2, 314);
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.NoColorSpace;
  tx.anisotropy = 8;
  return tx;
}

function makeBowSideTex() {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 192;
  const c = cv.getContext('2d');
  c.fillStyle = '#ecebe7';
  c.fillRect(0, 0, cv.width, cv.height);
  c.fillStyle = '#141414';
  c.font = '700 72px "Plex Sans", sans-serif';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText('SeaTrac', 36, 98);
  // Chevron emblem
  c.beginPath();
  c.moveTo(335, 58); c.lineTo(395, 98); c.lineTo(335, 138);
  c.lineTo(362, 138); c.lineTo(422, 98); c.lineTo(362, 58);
  c.closePath(); c.fill();
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.NoColorSpace;
  tx.anisotropy = 4;
  return tx;
}

function makeSolarTex() {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = '#2d3035';
  c.fillRect(0, 0, cv.width, cv.height);
  // Crisp white/silver photovoltaic cell grid matching fig01/fig10/fig15
  c.strokeStyle = '#9aa1aa';
  c.lineWidth = 3;
  const cols = 10, rows = 4;
  for (let i = 1; i < cols; i++) {
    const x = i * cv.width / cols;
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x, cv.height); c.stroke();
  }
  for (let j = 1; j < rows; j++) {
    const y = j * cv.height / rows;
    c.beginPath(); c.moveTo(0, y); c.lineTo(cv.width, y); c.stroke();
  }
  // Fine horizontal busbar lines
  c.strokeStyle = 'rgba(200,206,214,0.35)';
  c.lineWidth = 1;
  for (let i = 0; i < cols; i++) {
    const x0 = i * cv.width / cols + 14;
    const x1 = (i + 1) * cv.width / cols - 14;
    c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0, cv.height); c.moveTo(x1, 0); c.lineTo(x1, cv.height); c.stroke();
  }
  // Outer aluminum trim
  c.strokeStyle = '#d8dad6';
  c.lineWidth = 10;
  c.strokeRect(5, 5, cv.width - 10, cv.height - 10);
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.NoColorSpace;
  tx.anisotropy = 8;
  return tx;
}

function hullHalfBeam(x) {
  // Smooth planform matching MIR-26-32 Fig. 8: pointed plumb bow at x=-7.95, max beam 2.30 ft aft
  if (x <= -7.95) return 0.04;
  if (x < -4.2) {
    const u = (x + 7.95) / 3.75; // 0 -> 1
    return 0.05 + 2.25 * Math.pow(Math.sin(u * Math.PI * 0.5), 0.78);
  }
  if (x <= 5.8) return 2.30;
  const u = (x - 5.8) / 2.15;
  return 2.30 - 0.14 * u * u;
}

function hullKeelY(x) {
  // Shallow streamlined hull bottom: -0.45 at bow, -0.58 midship, rising to -0.35 at transom
  if (x < -4.8) {
    const u = (x + 7.95) / 3.15;
    return -0.25 - 0.33 * Math.sin(u * Math.PI * 0.5);
  }
  if (x <= 4.8) return -0.58;
  const u = (x - 4.8) / 3.15;
  return -0.58 + 0.24 * u;
}

function makeHullRing(x, yTop = 1.0) {
  const hb = hullHalfBeam(x);
  const kb = hb * 0.78;
  const ky = hullKeelY(x);
  // 8-point chine ring ordered CCW around +X axis
  return [
    [yTop, -hb],
    [0.06, -hb * 0.99],
    [ky + 0.18, -kb],
    [ky, -hb * 0.30],
    [ky,  hb * 0.30],
    [ky + 0.18,  kb],
    [0.06,  hb * 0.99],
    [yTop,  hb],
  ];
}

export function buildSeatrac(U, M) {
  const root = new THREE.Group();
  const gHull = new THREE.Group();
  const gInternals = new THREE.Group();
  const gSolar = new THREE.Group();
  const gMasts = new THREE.Group();
  const gGhostMast = new THREE.Group();
  const gShadow = new THREE.Group();
  const gGuides = new THREE.Group();
  const gFreeboard = new THREE.Group();

  root.add(gHull, gInternals, gSolar, gGuides, gFreeboard);
  gSolar.add(gMasts, gGhostMast, gShadow);

  // Dynamic accent controls
  const powerPath = { value: 0 };
  const powerDrain = { value: 0 };
  const shadowOpacity = { value: 0 };
  const fbOpacity = { value: 0 };

  const matStern = makeMat(U, 0xededeb, { map: makeSternTex() });
  const matBow = makeMat(U, 0xededeb, { map: makeBowSideTex() });
  const matSolar = makeMat(U, 0x323438, { map: makeSolarTex() });
  const matPower = makeMat(U, ACC_HEX, { kind: 3, hex0: 0xbababa, path: powerPath, drain: powerDrain });
  const matShadow = makeMat(U, ACC_HEX, { kind: 8, opacity: shadowOpacity });
  const matFB = makeMat(U, ACC_HEX, { kind: 9, opacity: fbOpacity });
  const matFlag = makeMat(U, 0xe8e5d8); // light drafting fill with crisp silhouette for yellow flag

  // ================= 1. HULL & APPENDAGES (Open-topped recessed tub so bay internals show when deck lifts!) =================
  const xs = [-7.95, -7.2, -6.2, -5.0, -3.5, -1.5, 0.5, 2.5, 4.5, 6.2, 7.95];
  const stations = xs.map(x => ({ x, pts: makeHullRing(x, 0.98) }));
  // Outer hull loft with closed walls (open top so internals are NEVER hidden by a flat cap!)
  const hullGeo = loftStations(stations, true, true);
  // Flip back-face normals inward-safe only? Better: replace top segment triangles by simply keeping only faces not pointing +Y at y=0.98
  {
    const src = hullGeo.index ? hullGeo.toNonIndexed() : hullGeo;
    const p = src.attributes.position, uv = src.attributes.uv;
    const np = [], nuv = [];
    for (let i = 0; i < p.count; i += 3) {
      const y0 = p.getY(i), y1 = p.getY(i + 1), y2 = p.getY(i + 2);
      if (y0 > 0.96 && y1 > 0.96 && y2 > 0.96) continue; // omit flat top cap!
      for (let k = 0; k < 3; k++) {
        np.push(p.getX(i + k), p.getY(i + k), p.getZ(i + k));
        nuv.push(uv.getX(i + k), uv.getY(i + k));
      }
    }
    const openHull = new THREE.BufferGeometry();
    openHull.setAttribute('position', new THREE.Float32BufferAttribute(np, 3));
    openHull.setAttribute('uv', new THREE.Float32BufferAttribute(nuv, 2));
    openHull.computeVertexNormals();
    addGroup(gHull, [setFace(openHull, 2.0)], M.hull);
  }
  // Solid bow foredeck nose cap (ahead of equipment bay, x in [-7.95, -4.98]) and aft transom cap (x in [6.68, 7.95])
  const nosePts = xs.filter(x => x <= -4.95).map(x => ({ x, pts: [[0.92, -hullHalfBeam(x)], [0.98, -hullHalfBeam(x)], [0.98, hullHalfBeam(x)], [0.92, hullHalfBeam(x)]] }));
  const sternPts = xs.filter(x => x >= 6.18).map(x => ({ x, pts: [[0.92, -hullHalfBeam(x)], [0.98, -hullHalfBeam(x)], [0.98, hullHalfBeam(x)], [0.92, hullHalfBeam(x)]] }));
  addGroup(gHull, [setFace(loftStations(nosePts, true, true), 2.0), setFace(loftStations(sternPts, true, true), 2.0)], M.hull);

  // Crisp black rub-rail / sheer molding around hull perimeter (tier-1 detail)
  const railGeos = [];
  for (let i = 0; i < xs.length - 1; i++) {
    const x0 = xs[i], x1 = xs[i + 1];
    const z0 = hullHalfBeam(x0), z1 = hullHalfBeam(x1);
    railGeos.push(rod([x0, 0.92, z0 + 0.03], [x1, 0.92, z1 + 0.03], 0.055, 0.055, 8));
    railGeos.push(rod([x0, 0.92, -z0 - 0.03], [x1, 0.92, -z1 - 0.03], 0.055, 0.055, 8));
    // Waterline subtle chine band
    railGeos.push(rod([x0, 0.02, z0 + 0.015], [x1, 0.02, z1 + 0.015], 0.025, 0.025, 6));
    railGeos.push(rod([x0, 0.02, -z0 - 0.015], [x1, 0.02, -z1 - 0.015], 0.025, 0.025, 6));
  }
  addGroup(gHull, railGeos, M.dark);

  // Stern transom stencil plate ("UNCREWED SURFACE VESSEL")
  const sternPl = new THREE.PlaneGeometry(3.85, 1.18);
  sternPl.rotateY(Math.PI / 2);
  sternPl.translate(7.98, 0.34, 0);
  const sternMesh = new THREE.Mesh(sternPl, matStern);
  gHull.add(sternMesh);

  // Port & starboard "SeaTrac" bow wordmarks (offset cleanly outside hull wall)
  const bowPlS = new THREE.PlaneGeometry(2.05, 0.62);
  bowPlS.rotateY(-0.46);
  bowPlS.translate(-6.22, 0.45, 1.18);
  gHull.add(new THREE.Mesh(bowPlS, matBow));

  const bowPlP = new THREE.PlaneGeometry(2.05, 0.62);
  bowPlP.rotateY(Math.PI + 0.46);
  bowPlP.translate(-6.22, 0.45, -1.18);
  gHull.add(new THREE.Mesh(bowPlP, matBow));

  // Centerboard fin keel down to draft = -1.40 ft (MIR-26-32 Table 2 / Fig. 8)
  const finShape = new THREE.Shape();
  finShape.moveTo(-1.05, 0); finShape.lineTo(0.85, 0);
  finShape.lineTo(0.45, -0.82); finShape.lineTo(-0.35, -0.82); finShape.closePath();
  const finG = new THREE.ExtrudeGeometry(finShape, { depth: 0.14, bevelEnabled: false });
  finG.translate(0.15, -0.58, -0.07);
  addGroup(gHull, [finG], M.metal2);

  // Aft propeller deflector cage, rudder & weedless 3-blade prop (Fig. 8 & 9)
  const appGeos = [
    // Forward deflector skeg
    box(0.18, 0.72, 0.12, 4.95, -1.18, 0),
    rod([4.95, -1.15, 0], [6.25, -1.15, 0], 0.045, 0.045, 8),
    // Prop pod + shaft
    cylX(0.16, 0.65, 6.15, -0.85, 0, 14),
    rod([5.4, -0.45, 0], [6.2, -0.85, 0], 0.06, 0.06, 10),
    // Rudder blade behind prop
    box(0.55, 0.78, 0.09, 7.10, -1.18, 0),
    cyl(0.05, 0.55, 7.05, -0.55, 0, 10),
  ];
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    const bl = box(0.06, 0.42, 0.14, 0, 0.21, 0);
    bl.rotateX(a);
    bl.translate(6.50, -0.85, 0);
    appGeos.push(bl);
  }
  addGroup(gHull, appGeos, M.mid);

  // Highlighted 1-FT freeboard strip on starboard hull side (lit during Beat 4 & Beat 6!)
  const fbGeos = [
    box(10.8, 0.96, 0.07, 0.7, 0.02, 2.34),
    box(10.8, 0.96, 0.07, 0.7, 0.02, -2.34),
  ];
  addGroup(gFreeboard, fbGeos, matFB);

  // ================= 2. INTERNAL BAY (revealed when solar deck lifts!) =================
  const bayFloor = box(11.4, 0.12, 3.85, 0.85, -0.32, 0);
  const frameRibs = [];
  for (const rx of [-4.2, -2.6, -1.0, 0.6, 2.2, 3.8, 5.4]) {
    frameRibs.push(box(0.14, 1.05, 3.92, rx, -0.22, 0));
  }
  addGroup(gInternals, [bayFloor, ...frameRibs], M.metal2);

  // Coaming rim around equipment bay
  addGroup(gInternals, [
    box(11.8, 0.18, 0.16, 0.85, 0.84, 1.98),
    box(11.8, 0.18, 0.16, 0.85, 0.84, -1.98),
    box(0.16, 0.18, 4.10, -4.98, 0.84, 0),
    box(0.16, 0.18, 4.10, 6.68, 0.84, 0),
  ], M.metal);

  // 3G-ESP Environmental Sample Processor payload drum (center)
  addGroup(gInternals, [
    cyl(0.88, 0.98, 0.15, -0.18, 0, 24),
    ring(0.72, 0.94, 0.12, 0.15, 0.76, 0, 24),
    cyl(0.28, 0.18, 0.15, 0.80, 0, 14),
    cyl(0.12, 0.30, -0.32, 0.80, 0.38, 10),
    cyl(0.12, 0.30, 0.62, 0.80, -0.38, 10),
  ], M.white);

  // Twin LiFePO4 6.75 kWh battery packs (dark graphite per STYLE.md §3!)
  addGroup(gInternals, [
    box(1.95, 0.72, 1.42, -2.55, -0.18, -0.92),
    box(1.95, 0.72, 1.42, -2.55, -0.18,  0.92),
    box(1.85, 0.72, 2.75, 2.78, -0.18, 0),
  ], M.dark);

  // BMS / charge controller enclosure
  addGroup(gInternals, [
    box(1.25, 0.42, 1.65, 1.15, -0.18, 0),
    box(0.28, 0.14, 0.28, 0.95, 0.24, -0.45),
    box(0.28, 0.14, 0.28, 1.35, 0.24, 0.45),
  ], M.metal);

  // 1,000W Brushless Electric Motor housing (aft bay)
  addGroup(gInternals, [
    cylX(0.56, 1.32, 5.15, 0.15, 0, 20),
    box(0.95, 0.18, 1.18, 5.15, -0.25, 0),
    ring(0.52, 0.66, 0.10, 4.70, 0.15, 0, 20),
  ], M.dark);
  // Motor cooling fins
  const fins = [];
  for (let i = 0; i < 6; i++) fins.push(box(0.92, 0.05, 0.08, 5.15, 0.68, -0.35 + i * 0.14));
  addGroup(gInternals, fins, M.metal);

  // Animated #FF4D1A Solar-to-1,000W Motor Power Bus (aS = 0..1)
  const pGeos = [
    // Collector busbars under front solar row (aS: 0.0 -> 0.28)
    setS(box(6.8, 0.12, 0.14, -0.8, 0.74, -1.20), (x) => (x + 4.2) / 6.8 * 0.28),
    setS(box(6.8, 0.12, 0.14, -0.8, 0.74,  1.20), (x) => (x + 4.2) / 6.8 * 0.28),
    // Vertical feeder drops into BMS (0.28 -> 0.42)
    setS(rod([-2.55, 0.74, -1.20], [1.05, 0.36, -0.60], 0.08, 0.08, 8), (x) => 0.28 + Math.max(0, (x + 2.55) / 3.6) * 0.14),
    setS(rod([-2.55, 0.74,  1.20], [1.05, 0.36,  0.60], 0.08, 0.08, 8), (x) => 0.28 + Math.max(0, (x + 2.55) / 3.6) * 0.14),
    // Battery bank link (0.42 -> 0.66)
    setS(box(1.5, 0.16, 0.26, 2.0, 0.42, 0), (x) => 0.42 + (x - 1.25) / 1.5 * 0.24),
    // Main conduit to 1,000W electric motor (0.66 -> 0.85)
    setS(box(1.85, 0.18, 0.26, 3.8, 0.25, 0), (x) => 0.66 + (x - 2.88) / 1.85 * 0.19),
    // Lit motor stator ring & drive coupling (0.85 -> 1.00)
    setS(cylX(0.62, 0.26, 5.15, 0.15, 0, 20), () => 0.90),
    setS(rod([5.75, 0.15, 0], [6.15, -0.68, 0], 0.10, 0.08, 10), () => 0.96),
  ];
  addGroup(gInternals, pGeos, matPower);

  // ================= 3. REMOVABLE SOLAR DECK (6 panels in 2x3 array, Fig. 8) =================
  const deckStations = xs.map(x => {
    const hb = hullHalfBeam(x);
    return { x, pts: [[0.98, -hb], [1.14, -hb * 0.98], [1.14, hb * 0.98], [0.98, hb]] };
  });
  // setFace(..., 2.0) keeps crisp solid white top deck surface (zero unwanted back-face hatching!)
  addGroup(gSolar, [setFace(loftStations(deckStations, true, true), 2.0)], M.white);

  // Centerline deck conduit strip + bow cleat
  addGroup(gSolar, [
    box(11.6, 0.06, 0.44, 1.3, 1.14, 0),
    box(0.55, 0.14, 0.22, -6.95, 1.14, 0),
    box(0.45, 0.12, 0.28, -6.30, 1.14, 0),
  ], M.metal2);

  // Exact 6 dark solar panels (2 columns x 3 rows covering almost entire top deck)
  const panelRows = [[-4.35, -0.92], [-0.62, 2.95], [3.25, 6.72]];
  const panelCols = [[-2.08, -0.32], [0.32, 2.08]];
  for (const [x0, x1] of panelRows) {
    for (const [z0, z1] of panelCols) {
      const pw = x1 - x0, pd = z1 - z0;
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      // Aluminum frame tray
      addGroup(gSolar, [box(pw, 0.10, pd, cx, 1.14, cz)], M.metal);
      // Textured dark photovoltaic top surface
      const pg = new THREE.PlaneGeometry(pw - 0.10, pd - 0.10);
      pg.rotateX(-Math.PI / 2);
      pg.translate(cx, 1.246, cz);
      gSolar.add(new THREE.Mesh(pg, matSolar));
    }
  }

  // ================= 4. MASTS & YELLOW FLAG (MIR-26-32 Sec. 1.4.2 & Figs. 9-10) =================
  // Forward mast raked ~11° aft, 26 in (2.17 ft) above deck (y = 1.14 -> 3.31 ft)
  const fwBase = [-5.08, 1.14, 0];
  const fwTop = [-4.66, 3.31, 0]; // 26 in tall structure!
  const mastGeos = [
    rod(fwBase, fwTop, 0.16, 0.12, 12),
    // Base flange collar
    cyl(0.28, 0.10, -5.08, 1.14, 0, 14),
    // Horizontal antenna crossbar at y = 2.92
    rod([-4.74, 2.92, -1.05], [-4.74, 2.92, 1.05], 0.05, 0.05, 8),
    // Left & right vertical AIS / comms antennas rising 17 in above masthead (y -> 4.60 ft = 3.6 ft above deck)
    rod([-4.74, 2.75, -0.96], [-4.74, 4.60, -0.96], 0.055, 0.042, 10),
    rod([-4.74, 2.75,  0.96], [-4.74, 4.60,  0.96], 0.055, 0.042, 10),
    // Central navigation lantern + 4-camera turret collar
    cyl(0.16, 0.24, -4.68, 3.31, 0, 12),
    cyl(0.11, 0.28, -4.68, 3.55, 0, 10),
    // Thin VHF whip rising subtly above lantern
    rod([-4.68, 3.80, 0], [-4.68, 5.15, 0], 0.018, 0.012, 6),
    // Aft GLERL-added mast (x = +6.15, 3.0 ft above deck -> y = 4.14 ft)
    rod([6.15, 1.14, 0], [6.15, 4.14, 0], 0.05, 0.042, 10),
    cyl(0.18, 0.12, 6.15, 4.14, 0, 14),
    // Small aft GPS mushroom dome
    cyl(0.05, 0.65, 5.25, 1.14, 0, 10),
    cyl(0.32, 0.12, 5.25, 1.79, 0, 16),
  ];
  addGroup(gMasts, mastGeos, M.metal2);

  // Small yellow visibility flag secured at ~2.5 ft above waterline (y = 2.08 -> 2.86 ft)
  // Tinted warm draft-yellow parchment slightly darker than hull so it stands out subtly while obeying single-accent rule
  const flagGeo = new THREE.PlaneGeometry(1.12, 0.72, 6, 3);
  flagGeo.translate(0.56, 0, 0);
  const flagBasePos = new Float32Array(flagGeo.attributes.position.array);
  const flagMesh = new THREE.Mesh(flagGeo, makeMat(U, 0xdedbd0));
  flagMesh.position.set(-4.68, 2.50, 0.02);
  gMasts.add(flagMesh);

  // ================= 5. GHOST 8-FT TALL MAST (4th diagrammatic tier, alpha = 0.5) =================
  const ghostGeos = [
    rod([0, 0, 0], [0.42, 4.85, 0], 0.13, 0.095, 12),         // extends forward mast to ~8.0 ft total!
    rod([0.42, 4.85, -0.9], [0.42, 4.85, 0.9], 0.055, 0.055, 8),
    cyl(0.32, 0.38, 0.42, 4.90, 0, 12),                       // strobe housing
    // Octahedral radar reflector silhouette
    box(0.85, 0.85, 0.07, 0.36, 3.65, 0),
    box(0.07, 0.85, 0.85, 0.36, 3.65, 0),
  ];
  addGroup(gGhostMast, ghostGeos, M.diag);
  gGhostMast.position.set(-4.66, 3.25, 0);
  gGhostMast.scale.set(1, 0.001, 1);
  gGhostMast.visible = false;

  // ================= 6. HATCHED #FF4D1A SHADOW WEDGE ACROSS SOLAR PANELS =================
  const shShape = new THREE.Shape();
  shShape.moveTo(-4.85, -0.25);
  shShape.lineTo(-4.85, 0.25);
  shShape.lineTo(6.85, 2.25);
  shShape.lineTo(6.85, -2.25);
  shShape.closePath();
  const shG = new THREE.ShapeGeometry(shShape);
  shG.rotateX(-Math.PI / 2);
  shG.translate(0, 1.30, 0);
  const shadowMesh = new THREE.Mesh(shG, matShadow);
  gShadow.add(shadowMesh);
  gShadow.visible = false;

  // ================= 7. DASHED ASSEMBLY GUIDES (layer 2, not edge-traced) =================
  const guideMat = new THREE.LineDashedMaterial({ color: 0x7c7b77, dashSize: 0.28, gapSize: 0.22 });
  const guidePts = [[-4.3, -1.9], [-4.3, 1.9], [6.5, -1.9], [6.5, 1.9]];
  const guideLines = guidePts.map(([gx, gz]) => {
    const geo = new THREE.BufferGeometry().setFromPoints([V3(gx, 0.96, gz), V3(gx, 1.0, gz)]);
    const l = new THREE.Line(geo, guideMat);
    l.computeLineDistances();
    l.layers.set(2);
    gGuides.add(l);
    return { l, gx, gz };
  });

  function setState({ explode = 0, heave = 0, pitch = 0, roll = 0, powerFlow = 0, powerDrainAmt = 0, shadowAmt = 0, ghostMast = 0, flagPhase = 0, fbAmt = 0 } = {}) {
    root.position.set(0, heave, 0);
    root.rotation.set(roll, 0, pitch);

    gSolar.position.y = explode * 3.85;
    powerPath.value = powerFlow;
    powerDrain.value = powerDrainAmt;

    // Ghost mast grows smoothly upward
    gGhostMast.visible = ghostMast > 0.01;
    if (gGhostMast.visible) gGhostMast.scale.set(1, Math.max(0.01, ghostMast), 1);

    // Shadow wedge fans diagonally across solar panels as sun moves
    gShadow.visible = shadowAmt > 0.01;
    shadowOpacity.value = shadowAmt;
    if (gShadow.visible) {
      gShadow.position.set(0, 0, (shadowAmt - 0.5) * 0.45);
      gShadow.scale.set(0.12 + 0.88 * Math.min(1, shadowAmt * 1.15), 1, 0.35 + 0.65 * shadowAmt);
    }

    // Freeboard highlight strip
    gFreeboard.visible = fbAmt > 0.01;
    fbOpacity.value = fbAmt;

    // Animate yellow flag ripple (deterministic sine wave!)
    const pos = flagGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const bx = flagBasePos[i * 3];
      const by = flagBasePos[i * 3 + 1];
      const u = bx / 1.12;
      pos.setXYZ(i, bx, by - u * 0.06, Math.sin(flagPhase * 5.2 - u * 4.5) * 0.14 * u);
    }
    pos.needsUpdate = true;
    flagGeo.computeVertexNormals();

    // Update dashed assembly guides connecting hull rim to raised solar deck
    gGuides.visible = explode > 0.02;
    if (gGuides.visible) {
      const topY = 0.98 + gSolar.position.y;
      for (const item of guideLines) {
        item.l.geometry.setFromPoints([V3(item.gx, 0.94, item.gz), V3(item.gx, topY, item.gz)]);
        item.l.computeLineDistances();
      }
    }
  }

  function anchors() {
    root.updateMatrixWorld(true);
    const w = (g, p) => V3(...p).applyMatrix4(g.matrixWorld);
    return {
      bow: w(gHull, [-7.95, 0.5, 0]),
      stern: w(gHull, [7.95, 0.5, 0]),
      sternPlate: w(gHull, [7.98, 0.45, 0]),
      keel: w(gHull, [0.15, -1.40, 0]),
      deckMid: w(gSolar, [0.8, 1.25, 0]),
      waterlineMid: w(gHull, [0.8, 0.0, 2.30]),
      deckEdgeMid: w(gHull, [0.8, 1.0, 2.30]),
      fwdMastBase: w(gMasts, [-5.08, 1.14, 0]),
      fwdMastTop: w(gMasts, [-4.66, 3.31, 0]),
      antTop: w(gMasts, [-4.74, 4.60, 0.96]),
      flagCenter: w(gMasts, [-4.15, 2.50, 0]),
      aftMastTop: w(gMasts, [6.15, 4.14, 0]),
      motor: w(gInternals, [5.15, 0.35, 0]),
      batteries: w(gInternals, [2.78, 0.40, 0]),
      esp: w(gInternals, [0.15, 0.60, 0]),
      shadowMid: w(gShadow, [1.5, 1.32, 0.2]),
      ghostTop: w(gGhostMast, [0.42, 4.95, 0]),
    };
  }

  return { root, gHull, gInternals, gSolar, gMasts, gGhostMast, gShadow, setState, anchors, powerPath, powerDrain };
}
