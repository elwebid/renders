// Unified procedural 3D forensic stations & floor synthesis props for Episode 5, Scene 3.
// All three specimens live on one continuous studio floor (Y = 0):
//   Station 1 (X = -260, scale = 2.40): MV Dali — WAGO 280-681 Terminal Block 381 & Wire 1 silicone label
//   Station 2 (X =    0, scale = 0.85): Flight 1282 — Boeing 737-9 MED Door Plug Bay, 12 Stop Pads, 4 Bolts
//   Station 3 (X = +260, scale = 0.72): Titan — 5-Layer Carbon Hull, Layer 1/2 Voids, 160 Dust Particles, Buckling
import * as THREE from 'three';
import { mulberry } from '/core/lib.js';
import { makeMarkerTexture, makeWireLabelTexture } from './materials.js';

const shadowy = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

// Robust normal repair: catches zero-length AND NaN/Infinity normals (NaN < 0.4 is false in JS!)
export function fixNormals(g) {
  g.computeVertexNormals();
  const n = g.attributes.normal;
  if (!n) return g;
  for (let i = 0; i < n.count; i++) {
    const x = n.getX(i), y = n.getY(i), z = n.getZ(i);
    const len = Math.hypot(x, y, z);
    if (!(len > 0.4 && Number.isFinite(len))) n.setXYZ(i, 0, 1, 0);
    else if (Math.abs(len - 1.0) > 1e-3) n.setXYZ(i, x / len, y / len, z / len);
  }
  n.needsUpdate = true;
  return g;
}

export const STATION_POS = {
  dali:   { x: -260, y: 0,  z: 0, scale: 2.40 },
  flight: { x:    0, y: 82, z: 0, scale: 0.85 },
  titan:  { x:  260, y: 64, z: 0, scale: 0.72 },
};

// =========================================================================
// STATION 1: MV DALI — WAGO 280-681 Terminal Block 381 & Wire 1
// Exact mm coordinates inside group (scaled 2.4x on the studio floor).
// =========================================================================
export const DALI_DIM = {
  railLen: 44.0,
  blockW: 5.0,
  blockPitch: 5.15,
  coverT: 1.35,
  wirePortZ: 12.0,
  wirePortY: 35.5,
  bandOD: 5.9,
  bandLen: 11.2,
};

function makeDaliOutlineShape() {
  const s = new THREE.Shape();
  s.moveTo(-32.0, 9.2);
  s.lineTo(-32.0, 26.5);
  s.lineTo(-28.0, 32.5);
  s.lineTo(-22.5, 35.5);
  s.lineTo(-6.5, 35.5);
  s.lineTo(-5.0, 36.4);
  s.lineTo(5.0, 36.4);
  s.lineTo(6.5, 35.5);
  s.lineTo(22.5, 35.5);
  s.lineTo(28.0, 32.5);
  s.lineTo(32.0, 26.5);
  s.lineTo(32.0, 9.2);
  s.lineTo(24.0, 9.2);
  s.lineTo(20.5, 7.6);
  s.lineTo(18.2, 7.6);
  s.lineTo(18.2, 5.2);
  s.lineTo(16.2, 5.2);
  s.lineTo(16.2, 6.4);
  s.lineTo(17.2, 6.4);
  s.lineTo(17.2, 7.7);
  s.lineTo(-17.2, 7.7);
  s.lineTo(-17.2, 6.4);
  s.lineTo(-16.2, 6.4);
  s.lineTo(-16.2, 5.2);
  s.lineTo(-18.2, 5.2);
  s.lineTo(-18.2, 7.6);
  s.lineTo(-20.5, 7.6);
  s.lineTo(-24.0, 9.2);
  s.closePath();
  return s;
}

function extrudeAlongX(shape, thickness, xCenter, bevel = 0.12) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 10,
  });
  g.translate(0, 0, -thickness / 2);
  g.rotateY(Math.PI / 2);
  g.scale(1, 1, -1);
  if (g.index) {
    for (let i = 0; i < g.index.count; i += 3) {
      const b = g.index.getX(i + 1), c = g.index.getX(i + 2);
      g.index.setX(i + 1, c); g.index.setX(i + 2, b);
    }
    g.index.needsUpdate = true;
  } else {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      for (let k = 0; k < 3; k++) {
        const tmp = p.array[(i + 1) * 3 + k];
        p.array[(i + 1) * 3 + k] = p.array[(i + 2) * 3 + k];
        p.array[(i + 2) * 3 + k] = tmp;
      }
    }
    p.needsUpdate = true;
  }
  g.translate(xCenter, 0, 0);
  return fixNormals(g);
}

function makeRibbonShape(pts, halfT = 0.44) {
  const left = [], right = [];
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[Math.min(pts.length - 1, i + 1)];
    let dx = p2[0] - p0[0], dy = p2[1] - p0[1];
    const l = Math.hypot(dx, dy) || 1;
    dx /= l; dy /= l;
    left.push([p1[0] - dy * halfT, p1[1] + dx * halfT]);
    right.push([p1[0] + dy * halfT, p1[1] - dx * halfT]);
  }
  const s = new THREE.Shape();
  s.moveTo(left[0][0], left[0][1]);
  for (let i = 1; i < left.length; i++) s.lineTo(left[i][0], left[i][1]);
  for (let i = right.length - 1; i >= 0; i--) s.lineTo(right[i][0], right[i][1]);
  s.closePath();
  return s;
}

function buildClosedBlock(numStr, mats) {
  const g = new THREE.Group();
  g.add(shadowy(new THREE.Mesh(extrudeAlongX(makeDaliOutlineShape(), DALI_DIM.blockW - 0.24, 0, 0.12), mats.polyamide)));
  for (const pz of [-20.5, -10.5, 12.0]) {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 1.9, 1.2, 18), mats.polyamideDark);
    rim.position.set(0, 35.15, pz); g.add(rim);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.65, 1.4, 16), mats.cavityDark);
    hole.position.set(0, 35.1, pz); g.add(hole);
  }
  for (const sz of [-15.8, -5.8, 17.4]) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.5, 2.2), mats.cavityDark);
    slot.position.set(0, 35.0, sz); g.add(slot);
  }
  const markTopMat = new THREE.MeshPhysicalMaterial({ map: makeMarkerTexture(numStr, false), roughness: 0.45, clearcoat: 0.15 });
  const markSideMat = new THREE.MeshPhysicalMaterial({ color: '#d8d6cf', roughness: 0.52 });
  const tag = shadowy(new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.4, 9.2),
    [markSideMat, markSideMat, markTopMat, markSideMat, markSideMat, markSideMat]));
  tag.position.set(0, 36.8, 0); g.add(tag);
  return g;
}

function buildWire(mats, code, sub, curveDir = 1, hasBand = true) {
  const g = new THREE.Group();
  // Tinned-copper ferrule pin (y = 0 .. 10.5 mm)
  const pinMain = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(1.24, 1.20, 9.8, 20), mats.tinnedCopper));
  pinMain.position.y = 5.6; g.add(pinMain);
  const pinTip = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(1.20, 0.85, 0.75, 20), mats.tinnedCopper));
  pinTip.position.y = 0.375; g.add(pinTip);
  for (const cy of [2.4, 4.6, 6.8, 8.8]) {
    const cr = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, 0.55, 6), mats.tinnedCopperDark);
    cr.position.y = cy; g.add(cr);
  }
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.72, 0.25, 14), mats.copperBright);
  tip.position.y = 0.05; g.add(tip);

  // DIN 46228-4 Blue insulated collar (y = 10.5 .. 17.0 mm, OD 4.2 mm)
  const collarPts = [
    new THREE.Vector2(1.24, 10.4), new THREE.Vector2(1.55, 10.7),
    new THREE.Vector2(2.02, 11.8), new THREE.Vector2(2.10, 15.8),
    new THREE.Vector2(2.18, 16.8), new THREE.Vector2(1.75, 17.1),
  ];
  const collarGeo = fixNormals(new THREE.LatheGeometry(collarPts, 24));
  g.add(shadowy(new THREE.Mesh(collarGeo, mats.ferruleBlue)));

  // Curved stranded control wire cable
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 16.8, 0),
    new THREE.Vector3(0, 32.0, 0),
    new THREE.Vector3(0, 44.0, 3.0 * curveDir),
    new THREE.Vector3(0, 56.0, 12.0 * curveDir),
    new THREE.Vector3(0, 68.0, 26.0 * curveDir),
  ]);
  g.add(shadowy(new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 1.72, 16, false), mats.wireJacket)));

  let bandGroup = null;
  if (hasBand) {
    bandGroup = new THREE.Group();
    const bandMat = new THREE.MeshPhysicalMaterial({
      map: makeWireLabelTexture(code, sub),
      roughness: 0.72, sheen: 0.35, sheenRoughness: 0.85, sheenColor: '#ffffff', clearcoat: 0.05,
    });
    const h = DALI_DIM.bandLen, rOut = DALI_DIM.bandOD / 2, rIn = 1.95;
    const cyl = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(rOut, rOut, h - 1.2, 28, 1, true), bandMat));
    cyl.position.y = h / 2; cyl.rotation.y = Math.PI * 0.65;
    bandGroup.add(cyl);
    const rimTop = new THREE.Mesh(new THREE.TorusGeometry((rOut + rIn) / 2, (rOut - rIn) / 2, 10, 28), mats.siliconeWhite);
    rimTop.rotation.x = Math.PI / 2; rimTop.position.y = h - 0.55; bandGroup.add(rimTop);
    const rimBot = new THREE.Mesh(new THREE.TorusGeometry((rOut + rIn) / 2, (rOut - rIn) / 2, 10, 28), mats.siliconeWhite);
    rimBot.rotation.x = Math.PI / 2; rimBot.position.y = 0.55; bandGroup.add(rimBot);
    const capBot = new THREE.Mesh(new THREE.RingGeometry(rIn - 0.1, rOut - 0.15, 24), mats.siliconeWhite);
    capBot.rotation.x = Math.PI / 2; capBot.position.y = 0.25; bandGroup.add(capBot);
    // Improperly slid DOWN covering blue ferrule collar!
    bandGroup.position.y = 10.6;
    g.add(bandGroup);
  }
  return { group: g, bandGroup };
}

export function buildDaliStation(mats) {
  const root = new THREE.Group();
  root.position.set(STATION_POS.dali.x, STATION_POS.dali.y, STATION_POS.dali.z);
  root.scale.setScalar(STATION_POS.dali.scale);
  // Orient +X cutaway face cleanly toward studio +Z/+X camera!
  root.rotation.y = -0.35;

  // DIN-35 x 7.5 mm rail
  const rs = new THREE.Shape();
  rs.moveTo(-17.5, 7.5); rs.lineTo(-11.5, 7.5); rs.lineTo(-11.5, 1.0); rs.lineTo(11.5, 1.0);
  rs.lineTo(11.5, 7.5); rs.lineTo(17.5, 7.5); rs.lineTo(17.5, 6.5); rs.lineTo(12.5, 6.5);
  rs.lineTo(12.5, 0.0); rs.lineTo(-12.5, 0.0); rs.lineTo(-12.5, 6.5); rs.lineTo(-17.5, 6.5); rs.closePath();
  const rg = new THREE.ExtrudeGeometry(rs, { depth: DALI_DIM.railLen, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.15, bevelSegments: 2 });
  rg.translate(0, 0, -DALI_DIM.railLen / 2); rg.rotateY(Math.PI / 2); fixNormals(rg);
  const railMesh = shadowy(new THREE.Mesh(rg, mats.dinSteel));
  railMesh.position.x = -6.0;
  root.add(railMesh);
  for (let sx = -20; sx <= 8; sx += 14) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(9.0, 1.08, 4.4), mats.cavityDark);
    slot.position.set(sx, 0.52, 0); root.add(slot);
  }

  // Neighboring blocks strictly on -X side (378, 379, 380) so Hero Block 381's +X open chamber is 100% unobstructed!
  const neighbors = [];
  for (const spec of [
    { num: '378', x: -3 * DALI_DIM.blockPitch, code: '4', sub: 'W4' },
    { num: '379', x: -2 * DALI_DIM.blockPitch, code: '3', sub: 'W3' },
    { num: '380', x: -1 * DALI_DIM.blockPitch, code: '2', sub: 'W2' },
  ]) {
    const blk = buildClosedBlock(spec.num, mats);
    blk.position.x = spec.x;
    const nw = buildWire(mats, spec.code, spec.sub, 1, false);
    nw.group.position.set(spec.x, 19.5, DALI_DIM.wirePortZ);
    root.add(blk, nw.group);
    neighbors.push({ blk, wire: nw.group, x0: spec.x });
  }

  // Hero Terminal Block 381 (open +X chamber + removable cover)
  const hero = new THREE.Group();
  root.add(hero);

  hero.add(shadowy(new THREE.Mesh(extrudeAlongX(makeDaliOutlineShape(), 1.15, -1.92, 0.10), mats.polyamide)));
  const frameShape = makeDaliOutlineShape();
  const cav = new THREE.Path();
  cav.moveTo(-26.5, 11.8); cav.lineTo(-26.5, 29.8); cav.lineTo(-22.5, 32.0);
  cav.lineTo(9.8, 32.0); cav.lineTo(9.8, 35.8); cav.lineTo(14.2, 35.8); cav.lineTo(14.2, 32.0);
  cav.lineTo(22.5, 32.0); cav.lineTo(26.5, 29.8); cav.lineTo(26.5, 11.8); cav.closePath();
  frameShape.holes.push(cav);
  hero.add(shadowy(new THREE.Mesh(extrudeAlongX(frameShape, 2.55, -0.05, 0.08), mats.polyamide)));

  const lipL = shadowy(new THREE.Mesh(new THREE.BoxGeometry(2.7, 3.6, 2.2), mats.polyamideLight));
  lipL.position.set(-0.05, 33.7, 8.7); hero.add(lipL);
  const lipR = shadowy(new THREE.Mesh(new THREE.BoxGeometry(2.7, 3.6, 2.2), mats.polyamideLight));
  lipR.position.set(-0.05, 33.7, 15.3); hero.add(lipR);
  const stepL = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.3, 0.85), mats.polyamideDark);
  stepL.position.set(-0.05, 30.8, 10.15); hero.add(stepL);
  const stepR = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.3, 0.85), mats.polyamideDark);
  stepR.position.set(-0.05, 30.8, 13.85); hero.add(stepR);
  for (const dz of [-14.2, -1.5, 5.2]) {
    const rib = shadowy(new THREE.Mesh(new THREE.BoxGeometry(2.4, 9.0, 1.1), mats.polyamideDark));
    rib.position.set(-0.1, 26.8, dz); hero.add(rib);
  }
  const ped = shadowy(new THREE.Mesh(new THREE.BoxGeometry(2.45, 3.2, 46.0), mats.polyamideDark));
  ped.position.set(-0.1, 13.4, 0); hero.add(ped);

  // Top Marker 381
  const mTop = new THREE.MeshPhysicalMaterial({ map: makeMarkerTexture('381', true), roughness: 0.42, clearcoat: 0.2 });
  const mSide = new THREE.MeshPhysicalMaterial({ color: '#eceae4', roughness: 0.5 });
  const tag381 = shadowy(new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.5, 9.4), [mSide, mSide, mTop, mSide, mSide, mSide]));
  tag381.position.set(0, 36.9, 0); hero.add(tag381);

  // Removable +X Cover Plate
  const coverGroup = new THREE.Group();
  coverGroup.add(shadowy(new THREE.Mesh(extrudeAlongX(makeDaliOutlineShape(), DALI_DIM.coverT, 1.9, 0.12), mats.polyamideCover)));
  for (const [py, pz] of [[13.5, -24], [13.5, 24], [28.0, 0]]) {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.85, 1.6, 12), mats.polyamideDark);
    pin.rotation.z = Math.PI / 2; pin.position.set(0.65, py, pz); coverGroup.add(pin);
  }
  hero.add(coverGroup);

  // Copper Busbar
  const busShape = new THREE.Shape();
  busShape.moveTo(-24.0, 15.2); busShape.lineTo(-24.0, 18.6); busShape.lineTo(-22.2, 18.6); busShape.lineTo(-22.2, 17.0);
  busShape.lineTo(-12.5, 17.0); busShape.lineTo(-12.5, 18.6); busShape.lineTo(-10.7, 18.6); busShape.lineTo(-10.7, 17.0);
  busShape.lineTo(-4.0, 17.0); busShape.lineTo(-4.0, 21.2); busShape.lineTo(4.0, 21.2); busShape.lineTo(4.0, 17.0);
  busShape.lineTo(9.2, 17.0); busShape.lineTo(9.2, 27.6); busShape.lineTo(10.7, 27.6); busShape.lineTo(10.7, 17.0);
  busShape.lineTo(23.5, 17.0); busShape.lineTo(23.5, 15.2); busShape.closePath();
  hero.add(shadowy(new THREE.Mesh(extrudeAlongX(busShape, 2.35, -0.05, 0.06), mats.copper)));
  for (let ry = 18.8; ry <= 26.2; ry += 1.4) {
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 0.22), mats.copperBright);
    ridge.position.set(-0.05, ry, 10.74); hero.add(ridge);
  }

  // Passive springs + articulated hero Wire 1 CAGE CLAMP spring
  for (const cz of [-20.2, -10.2]) {
    const sp = [[cz - 1.6, 17.5], [cz - 1.6, 26.6], [cz - 0.6, 28.6], [cz + 1.5, 29.0], [cz + 3.4, 27.6], [cz + 3.8, 24.4], [cz + 3.2, 19.2], [cz + 0.6, 24.4]];
    hero.add(shadowy(new THREE.Mesh(extrudeAlongX(makeRibbonShape(sp, 0.42), 2.2, -0.05, 0.04), mats.stainless)));
  }
  const cradleSpine = [[8.75, 27.4], [8.75, 16.5], [12.0, 16.2], [16.8, 16.8], [18.9, 19.4], [19.1, 24.2]];
  hero.add(shadowy(new THREE.Mesh(extrudeAlongX(makeRibbonShape(cradleSpine, 0.44), 2.32, -0.05, 0.04), mats.stainless)));

  const heroSpringJaw = new THREE.Group();
  heroSpringJaw.position.set(-0.05, 24.2, 19.1);
  const jawSpine = [[0, 0], [-0.7, 2.2], [-2.4, 3.4], [-4.6, 3.3], [-6.1, 2.2]];
  heroSpringJaw.add(shadowy(new THREE.Mesh(extrudeAlongX(makeRibbonShape(jawSpine, 0.44), 2.24, 0, 0.04), mats.stainlessBright)));
  const winBar = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.65, 4.6), mats.stainless);
  winBar.position.set(0, -1.8, -3.2); winBar.rotation.x = 0.24; heroSpringJaw.add(winBar);
  hero.add(heroSpringJaw);

  // Hero Wire 1 with thick white silicone label sleeve blocking entry shoulder (at y = 24.8 pin tip barely reaches clamp!)
  const wire1 = buildWire(mats, '1', 'W1', 1, true);
  wire1.group.position.set(0, 24.8, DALI_DIM.wirePortZ);
  root.add(wire1.group);

  // Unseen High-Resistance Thermal Hotspot (sprite + bloom ember)
  const hotspotGroup = new THREE.Group();
  hotspotGroup.position.set(0.2, 26.2, 11.7);
  const spMat = new THREE.SpriteMaterial({
    map: mats.hotspotTex, color: new THREE.Color('#ff8844'), transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const hotspotSprite = new THREE.Sprite(spMat);
  hotspotSprite.scale.set(9.5, 8.2, 1.0);
  hotspotGroup.add(hotspotSprite);
  const ember = new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 12), mats.hotspot);
  hotspotGroup.add(ember);
  const hotspotLight = new THREE.PointLight('#ff6b3d', 0, 56, 1.5);
  hotspotLight.position.set(3.2, 0.5, 0.5);
  hotspotGroup.add(hotspotLight);
  hero.add(hotspotGroup);

  // Local anchors converted to world on demand
  const worldPt = (lx, ly, lz) => {
    const v = new THREE.Vector3(lx, ly, lz);
    root.updateMatrixWorld(true);
    return v.applyMatrix4(root.matrixWorld);
  };

  return {
    root, coverGroup, heroSpringJaw, wire1, neighbors, hotspotSprite, ember, hotspotLight,
    anchors: {
      blockTop: () => worldPt(0, 36.9, 0),
      label:    () => worldPt(2.8, wire1.group.position.y + 15.8, DALI_DIM.wirePortZ + 1.0),
      pinTip:   () => worldPt(0.5, wire1.group.position.y + 2.0, DALI_DIM.wirePortZ),
      hotspot:  () => worldPt(0.4, 26.2, 11.7),
      dimA:     () => worldPt(-2.5, 37.5, -24.0),
      dimB:     () => worldPt(2.5, 37.5, -24.0),
    },
  };
}

// =========================================================================
// STATION 2: ALASKA FLIGHT 1282 — Boeing 737-9 MED Door Plug Bay
// =========================================================================
export const F1282_DIM = {
  R: 250,
  holeW: 62.0, holeH: 116.0,
  plugSkinW: 61.2, plugSkinH: 115.2,
  padYs: [-44.0, -26.4, -8.8, 8.8, 26.4, 44.0],
  padH: 7.6, fitH: 7.4,
  lipClearY: 7.55,
  bolts: [
    { id: 'B1', pos: [-9.2,  62.5,  24.5], upper: true },
    { id: 'B2', pos: [-9.2,  62.5, -24.5], upper: true },
    { id: 'B3', pos: [-9.2, -62.0,  21.0], upper: false },
    { id: 'B4', pos: [-9.2, -62.0, -21.0], upper: false },
  ],
};
const barrelX = y => -(F1282_DIM.R - Math.sqrt(Math.max(400, F1282_DIM.R * F1282_DIM.R - y * y)));

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const hw = w / 2, hh = h / 2; r = Math.min(r, hw - 0.1, hh - 0.1);
  s.moveTo(-hw + r, -hh); s.lineTo(hw - r, -hh); s.absarc(hw - r, -hh + r, r, -Math.PI / 2, 0, false);
  s.lineTo(hw, hh - r); s.absarc(hw - r, hh - r, r, 0, Math.PI / 2, false);
  s.lineTo(-hw + r, hh); s.absarc(-hw + r, hh - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-hw, -hh + r); s.absarc(-hw + r, -hh + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
function addRoundedHole(shape, cx, cy, w, h, r) {
  const p = new THREE.Path();
  const hw = w / 2, hh = h / 2; r = Math.min(r, hw - 0.05, hh - 0.05);
  p.moveTo(cx - hw + r, cy - hh); p.lineTo(cx + hw - r, cy - hh); p.absarc(cx + hw - r, cy - hh + r, r, -Math.PI / 2, 0, false);
  p.lineTo(cx + hw, cy + hh - r); p.absarc(cx + hw - r, cy + hh - r, r, 0, Math.PI / 2, false);
  p.lineTo(cx - hw + r, cy + hh); p.absarc(cx - hw + r, cy + hh - r, r, Math.PI / 2, Math.PI, false);
  p.lineTo(cx - hw, cy - hh + r); p.absarc(cx - hw + r, cy - hh + r, r, Math.PI, Math.PI * 1.5, false);
  shape.holes.push(p);
}
function addOvalHole(shape, cx, cy, rx, ry, segs = 22) {
  const p = new THREE.Path();
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
    if (i === 0) p.moveTo(x, y); else p.lineTo(x, y);
  }
  shape.holes.push(p);
}
function subdivideWatertight(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = Array.from(g.attributes.position.array);
  const uv = g.attributes.uv ? Array.from(g.attributes.uv.array) : null;
  const triCount = pos.length / 9;
  const nPos = new Array(triCount * 36);
  const nUv = uv ? new Array(triCount * 24) : null;
  let pi = 0, ui = 0;
  for (let t = 0; t < triCount; t++) {
    const i0 = t * 9, i1 = i0 + 3, i2 = i0 + 6;
    const ax=pos[i0],ay=pos[i0+1],az=pos[i0+2], bx=pos[i1],by=pos[i1+1],bz=pos[i1+2], cx=pos[i2],cy=pos[i2+1],cz=pos[i2+2];
    const abx=(ax+bx)/2,aby=(ay+by)/2,abz=(az+bz)/2, bcx=(bx+cx)/2,bcy=(by+cy)/2,bcz=(bz+cz)/2, cax=(cx+ax)/2,cay=(cy+ay)/2,caz=(cz+az)/2;
    nPos[pi++]=ax;nPos[pi++]=ay;nPos[pi++]=az;nPos[pi++]=abx;nPos[pi++]=aby;nPos[pi++]=abz;nPos[pi++]=cax;nPos[pi++]=cay;nPos[pi++]=caz;
    nPos[pi++]=abx;nPos[pi++]=aby;nPos[pi++]=abz;nPos[pi++]=bx;nPos[pi++]=by;nPos[pi++]=bz;nPos[pi++]=bcx;nPos[pi++]=bcy;nPos[pi++]=bcz;
    nPos[pi++]=cax;nPos[pi++]=cay;nPos[pi++]=caz;nPos[pi++]=bcx;nPos[pi++]=bcy;nPos[pi++]=bcz;nPos[pi++]=cx;nPos[pi++]=cy;nPos[pi++]=cz;
    nPos[pi++]=abx;nPos[pi++]=aby;nPos[pi++]=abz;nPos[pi++]=bcx;nPos[pi++]=bcy;nPos[pi++]=bcz;nPos[pi++]=cax;nPos[pi++]=cay;nPos[pi++]=caz;
    if (uv) {
      const u0 = t * 6;
      const ua=uv[u0],va=uv[u0+1], ub=uv[u0+2],vb=uv[u0+3], uc=uv[u0+4],vc=uv[u0+5];
      const uab=(ua+ub)/2,vab=(va+vb)/2, ubc=(ub+uc)/2,vbc=(vb+vc)/2, uca=(uc+ua)/2,vca=(vc+va)/2;
      nUv[ui++]=ua;nUv[ui++]=va;nUv[ui++]=uab;nUv[ui++]=vab;nUv[ui++]=uca;nUv[ui++]=vca;
      nUv[ui++]=uab;nUv[ui++]=vab;nUv[ui++]=ub;nUv[ui++]=vb;nUv[ui++]=ubc;nUv[ui++]=vbc;
      nUv[ui++]=uca;nUv[ui++]=vca;nUv[ui++]=ubc;nUv[ui++]=vbc;nUv[ui++]=uc;nUv[ui++]=vc;
      nUv[ui++]=uab;nUv[ui++]=vab;nUv[ui++]=ubc;nUv[ui++]=vbc;nUv[ui++]=uca;nUv[ui++]=vca;
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(nPos, 3));
  if (uv) out.setAttribute('uv', new THREE.Float32BufferAttribute(nUv, 2));
  out.computeVertexNormals();
  return out;
}
function extrudeYZ(shape, depth, { bevel = 0.18, bend = false, x0 = 0, uvScale = [176, 192] } = {}) {
  let g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 10 });
  g.rotateY(Math.PI / 2); g.translate(x0, 0, 0);
  g.computeVertexNormals();
  const p0 = g.attributes.position, n0 = g.attributes.normal;
  const uvs = new Float32Array(p0.count * 2);
  for (let i = 0; i < p0.count; i++) {
    const x = p0.getX(i), y = p0.getY(i), z = p0.getZ(i);
    if (Math.abs(n0.getX(i)) > 0.5) {
      uvs[i * 2] = 1.0 - (z + uvScale[0] * 0.5) / uvScale[0];
      uvs[i * 2 + 1] = (y + uvScale[1] * 0.5) / uvScale[1];
    } else {
      uvs[i * 2] = (x + 20.0) / 40.0;
      uvs[i * 2 + 1] = (y + z + uvScale[1] * 0.5) / uvScale[1];
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (bend) {
    g = subdivideWatertight(g);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setX(i, pos.getX(i) + barrelX(pos.getY(i)));
    g.computeVertexNormals();
    const nrm = g.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const nx = nrm.getX(i);
      if (Math.abs(nx) > 0.65) {
        const y = pos.getY(i), s = nx >= 0 ? 1 : -1;
        nrm.setXYZ(i, s * Math.sqrt(Math.max(400, F1282_DIM.R * F1282_DIM.R - y * y)) / F1282_DIM.R, s * y / F1282_DIM.R, 0);
      }
    }
    nrm.needsUpdate = true;
  }
  return fixNormals(g);
}

function buildAeroBolt(mat) {
  const grp = new THREE.Group();
  const head = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 1.8, 6), mat); head.rotation.z = Math.PI / 2; head.position.x = -3.8;
  const washer = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.85, 0.45, 20), mat); washer.rotation.z = Math.PI / 2; washer.position.x = -2.75;
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 7.2, 16), mat); shank.rotation.z = Math.PI / 2; shank.position.x = 0.8;
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 1.6, 6), mat); nut.rotation.z = Math.PI / 2; nut.position.x = 4.2;
  grp.add(head, washer, shank, nut);
  return grp;
}

function buildWindowBezel(y, z, x0, mats) {
  const grp = new THREE.Group();
  const outer = roundedRectShape(11.6, 15.6, 5.2); addOvalHole(outer, 0, 0, 4.7, 6.6, 20);
  const frame = shadowy(new THREE.Mesh(extrudeYZ(outer, 2.2, { bevel: 0.18 }), mats.aluminum));
  const paneS = new THREE.Shape();
  for (let i = 0; i <= 20; i++) { const a = (i / 20) * Math.PI * 2; if (!i) paneS.moveTo(Math.cos(a) * 4.75, Math.sin(a) * 6.65); else paneS.lineTo(Math.cos(a) * 4.75, Math.sin(a) * 6.65); }
  const pane = new THREE.Mesh(extrudeYZ(paneS, 0.35, { bevel: 0 }), mats.glass); pane.position.x = 1.4;
  grp.add(frame, pane); grp.position.set(x0 + barrelX(y), y, z);
  return grp;
}

export function buildFlight1282Station(mats) {
  const root = new THREE.Group();
  root.position.set(STATION_POS.flight.x, STATION_POS.flight.y, STATION_POS.flight.z);
  root.scale.setScalar(STATION_POS.flight.scale);
  // Rotate so inboard (-X) face angles cleanly toward front studio camera (+Z, slightly -X)
  root.rotation.y = Math.PI * 0.56;

  // Fuselage bay
  const bayW = 166, bayH = 192;
  const skinShape = roundedRectShape(bayW, bayH, 3);
  addRoundedHole(skinShape, 0, 0, F1282_DIM.holeW, F1282_DIM.holeH, 7.5);
  addOvalHole(skinShape, 56, 12, 4.8, 6.7, 20);
  addOvalHole(skinShape, -56, 12, 4.8, 6.7, 20);
  root.add(shadowy(new THREE.Mesh(extrudeYZ(skinShape, 1.5, { bevel: 0.15, bend: true, x0: 1.8 }), mats.skin)));
  root.add(shadowy(new THREE.Mesh(extrudeYZ(skinShape, 1.0, { bevel: 0, bend: true, x0: 0.6 }), mats.primer)));
  root.add(buildWindowBezel(12, 56, 0.2, mats), buildWindowBezel(12, -56, 0.2, mats));

  const surShape = roundedRectShape(F1282_DIM.holeW + 14.0, F1282_DIM.holeH + 14.0, 10.0);
  addRoundedHole(surShape, 0, 0, F1282_DIM.holeW, F1282_DIM.holeH, 7.5);
  root.add(shadowy(new THREE.Mesh(extrudeYZ(surShape, 4.8, { bevel: 0.24, bend: true, x0: -3.2 }), mats.aluminum)));

  for (const zf of [-74, -44, 44, 74]) {
    const fPts = [];
    for (let i = 0; i <= 24; i++) { const y = -92 + (184 * i) / 24; fPts.push([barrelX(y) - 0.5, y]); }
    const fShape = new THREE.Shape(); fShape.moveTo(fPts[0][0], fPts[0][1]);
    for (let i = 1; i < fPts.length; i++) fShape.lineTo(fPts[i][0], fPts[i][1]);
    for (let i = fPts.length - 1; i >= 0; i--) fShape.lineTo(fPts[i][0] - 7.8, fPts[i][1]);
    fShape.closePath();
    const fg = fixNormals(new THREE.ExtrudeGeometry(fShape, { depth: 2.2, bevelEnabled: false }));
    fg.translate(0, 0, zf - 1.1);
    root.add(shadowy(new THREE.Mesh(fg, mats.primer)));
  }

  // 12 Forged Dark-Steel Fuselage Stop Pads
  const stopPadAnchors = [];
  for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
    const sgn = sideIdx === 0 ? 1 : -1;
    for (let i = 0; i < 6; i++) {
      const idx = sideIdx * 6 + i, y = F1282_DIM.padYs[i];
      const pg = new THREE.Group(); pg.position.set(0, y, sgn * 32.0);
      const blk = shadowy(new THREE.Mesh(new THREE.BoxGeometry(5.4, F1282_DIM.padH, 7.0), mats.padSteel)); blk.position.x = -1.1; pg.add(blk);
      const flg = shadowy(new THREE.Mesh(new THREE.BoxGeometry(2.2, F1282_DIM.padH + 2.6, 3.0), mats.steelDark)); flg.position.set(-2.5, 0, sgn * 3.8); pg.add(flg);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.55, F1282_DIM.padH - 0.8, 6.8), mats.stopPadGlows[idx]); strip.position.x = -3.84; pg.add(strip);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.52, 7.2), mats.stopPadGlows[idx]); lip.position.set(-1.1, F1282_DIM.padH / 2 - 0.1, 0); pg.add(lip);
      root.add(pg);
      stopPadAnchors.push(new THREE.Vector3(-3.8, y, sgn * 32.0));
    }
  }

  // 4 Exposed Retention Bolt Brackets & Glowing Crimson Empty Bores + 4 Animated Bolts
  const animatedBolts = [];
  const boltAnchors = [];
  for (let i = 0; i < 4; i++) {
    const b = F1282_DIM.bolts[i];
    const [bx, by, bz] = b.pos;
    const boss = new THREE.Group(); boss.position.set(bx, by, bz);
    const back = shadowy(new THREE.Mesh(new THREE.BoxGeometry(1.4, 12.0, 9.2), mats.steelDark)); back.position.x = 0.2;
    const ear = shadowy(new THREE.Mesh(new THREE.BoxGeometry(2.4, 9.0, 9.4), mats.aluminum)); ear.position.x = -1.2;
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, 3.6, 24), mats.boreInterior); bore.rotation.z = Math.PI / 2; bore.position.x = -1.2;
    const cRing = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.58, 12, 32), mats.boltBoreRings[i]); cRing.rotation.y = Math.PI / 2; cRing.position.x = -2.56;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.18, 8, 32), mats.boltBoreRings[i]); halo.rotation.y = Math.PI / 2; halo.position.x = -2.62;
    const lintSign = b.upper ? -6.8 : 6.2;
    const lintRing = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.46, 12, 28), mats.boltBoreRings[i]); lintRing.rotation.y = Math.PI / 2; lintRing.position.set(4.6, lintSign, 0);
    boss.add(back, ear, bore, cRing, halo, lintRing);
    root.add(boss);

    const bolt = buildAeroBolt(mats.boltActive);
    bolt.position.set(bx - 1.2, by, bz);
    root.add(bolt);
    animatedBolts.push({ mesh: bolt, x0: bx - 1.2, y: by, z: bz });
    boltAnchors.push(new THREE.Vector3(bx - 2.6, by, bz));
  }

  // 63-lb MED Plug Assembly (moves upward along +Y then blows violently outward along +X!)
  const plugGroup = new THREE.Group();
  const extShape = roundedRectShape(F1282_DIM.plugSkinW, F1282_DIM.plugSkinH, 7.0);
  addOvalHole(extShape, 0, 12, 4.8, 6.7, 20);
  plugGroup.add(shadowy(new THREE.Mesh(extrudeYZ(extShape, 1.5, { bevel: 0.16, bend: true, x0: 1.8, uvScale: [62, 116] }), mats.plugSkin)));
  plugGroup.add(buildWindowBezel(12, 0, 0.2, mats));
  const webShape = roundedRectShape(F1282_DIM.plugSkinW - 1.4, F1282_DIM.plugSkinH - 1.4, 6.5);
  addOvalHole(webShape, 0, 12, 5.2, 7.1, 20);
  plugGroup.add(shadowy(new THREE.Mesh(extrudeYZ(webShape, 1.2, { bevel: 0.1, bend: true, x0: -0.6, uvScale: [62, 116] }), mats.primer)));
  const boxShape = roundedRectShape(F1282_DIM.plugSkinW + 2.4, F1282_DIM.plugSkinH + 2.4, 7.6);
  addRoundedHole(boxShape, 0, 0, F1282_DIM.plugSkinW - 7.6, F1282_DIM.plugSkinH - 7.6, 4.8);
  plugGroup.add(shadowy(new THREE.Mesh(extrudeYZ(boxShape, 5.6, { bevel: 0.20, bend: false, x0: -9.4 }), mats.aluminum)));
  for (const yh of [-44.0, -26.4, -8.8, 28.0, 44.0]) {
    const beam = shadowy(new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.0, F1282_DIM.plugSkinW - 8.2), mats.aluminum));
    beam.position.set(-6.4, yh, 0); plugGroup.add(beam);
  }
  for (const zv of [-12.5, 12.5]) {
    const rib = shadowy(new THREE.Mesh(new THREE.BoxGeometry(5.4, F1282_DIM.plugSkinH - 8.4, 2.4), mats.aluminumDark));
    rib.position.set(-6.2, 0, zv); plugGroup.add(rib);
  }
  // 12 Matching Brushed-Silver Plug Stop Fittings
  for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
    const sgn = sideIdx === 0 ? 1 : -1;
    for (let i = 0; i < 6; i++) {
      const y = F1282_DIM.padYs[i];
      const fit = new THREE.Group(); fit.position.set(0, y, sgn * 31.7);
      const lug = shadowy(new THREE.Mesh(new THREE.BoxGeometry(4.6, F1282_DIM.fitH, 5.4), mats.fitSteel)); lug.position.x = -6.25;
      const grv = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.8, 5.5), mats.steelDark); grv.position.x = -6.25;
      fit.add(lug, grv); plugGroup.add(fit);
    }
  }
  root.add(plugGroup);

  // Peelable Row 26 Cabin Sidewall Panel
  const cabinGroup = new THREE.Group();
  const wallShape = roundedRectShape(114, 142, 5);
  addOvalHole(wallShape, 0, 12, 5.4, 7.4, 20);
  addOvalHole(wallShape, 56, 12, 5.4, 7.4, 20);
  cabinGroup.add(shadowy(new THREE.Mesh(extrudeYZ(wallShape, 2.8, { bevel: 0.35, bend: true, x0: -19.2, uvScale: [114, 142] }), mats.cabinWall)));
  const plac = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.4, 14.5), mats.row26Placard);
  plac.position.set(-19.8, 36.0, 0); cabinGroup.add(plac);
  const dado = shadowy(new THREE.Mesh(new THREE.BoxGeometry(2.2, 20, 110), mats.cabinTrim));
  dado.position.set(barrelX(-54) - 20.2, -54, 0); cabinGroup.add(dado);
  root.add(cabinGroup);

  // Outward Crimson Blowout Pressure Arrows (pointing +X)
  const pressureGroup = new THREE.Group();
  const shG = new THREE.CylinderGeometry(0.75, 0.75, 22.0, 10); shG.rotateZ(-Math.PI / 2);
  const tpG = new THREE.ConeGeometry(2.3, 6.8, 12); tpG.rotateZ(-Math.PI / 2);
  const pArrows = [];
  for (const z of [-18, 0, 18]) for (const y of [-38, -14, 14, 38]) {
    const ag = new THREE.Group();
    const s = new THREE.Mesh(shG, mats.pressureCrimson); s.position.x = -14;
    const t = new THREE.Mesh(tpG, mats.pressureCrimson); ag.add(s, t);
    ag.position.set(-10, y, z); pressureGroup.add(ag);
    pArrows.push({ g: ag, phase: y * 0.03 + z * 0.06 });
  }
  root.add(pressureGroup);

  // Vertical Upward Escape Guide Rails
  const railGroup = new THREE.Group();
  const rGeo = new THREE.CylinderGeometry(0.35, 0.35, 120, 8);
  for (const sgn of [1, -1]) {
    const rl = new THREE.Mesh(rGeo, mats.escapeRail); rl.position.set(-6.4, 8, sgn * 36.8); railGroup.add(rl);
    const tp = new THREE.Mesh(new THREE.ConeGeometry(1.8, 5.4, 12), mats.escapeRail); tp.position.set(-6.4, 70, sgn * 36.8); railGroup.add(tp);
  }
  root.add(railGroup);

  const worldPt = (v) => { root.updateMatrixWorld(true); return v.clone().applyMatrix4(root.matrixWorld); };

  return {
    root, plugGroup, cabinGroup, animatedBolts, pressureGroup, pArrows, railGroup,
    anchors: {
      row26:      () => worldPt(new THREE.Vector3(-20 + cabinGroup.position.x, 36, 0)),
      upperBolt:  () => worldPt(boltAnchors[0]),
      stopPadTop: () => worldPt(stopPadAnchors[5]), // Y = +44, Z = +32
      fitLip:     () => worldPt(new THREE.Vector3(-6.4, 44.0 + plugGroup.position.y, 34.4)),
      plugCenter: () => worldPt(new THREE.Vector3(-4 + plugGroup.position.x, 8 + plugGroup.position.y, 0)),
      dimPadA:    () => worldPt(new THREE.Vector3(-8.5, 44.0 + F1282_DIM.padH / 2, 36.2)),
      dimPadB:    () => worldPt(new THREE.Vector3(-8.5, 44.0 + plugGroup.position.y - F1282_DIM.fitH / 2, 36.2)),
    },
  };
}

// =========================================================================
// STATION 3: OCEANGATE TITAN — 5-Layer Carbon Hull, Layer 1/2 Voids,
// 160 Deterministic Adhesive Dust Particles, Dive 88 Local Buckling!
// =========================================================================
export const TITAN_DIM = {
  CYL_LEN: 210.0,
  R_IN: 58.4,
  R_OUT: 71.1,
  LAYER_T: 2.54,
  RING_W: 15.0,
  CUT_THETA0: -0.20,
  CUT_ARC: Math.PI * 0.72,
};

function hollowArcTube(rIn, rOut, len, thetaStart = 0, thetaLength = Math.PI * 2, radialSegs = 48, lenSegs = 14) {
  const full = thetaLength >= Math.PI * 2 - 1e-4;
  const tLen = full ? Math.PI * 2 : thetaLength;
  const pos = [], nrm = [], uvs = [], idx = [];
  const pushV = (x, y, z, nx, ny, nz, u, v) => { pos.push(x, y, z); nrm.push(nx, ny, nz); uvs.push(u, v); return pos.length / 3 - 1; };
  const stride = radialSegs + 1;

  const outBase = pos.length / 3;
  for (let ix = 0; ix <= lenSegs; ix++) {
    const x = -len * 0.5 + (ix / lenSegs) * len, vCoord = (ix / lenSegs) * (len / 110.0);
    for (let it = 0; it <= radialSegs; it++) {
      const th = thetaStart + (it / radialSegs) * tLen, sy = Math.sin(th), cz = Math.cos(th);
      pushV(x, rOut * sy, rOut * cz, 0, sy, cz, (it / radialSegs) * (tLen / (Math.PI * 2)) * 2.0, vCoord);
    }
  }
  for (let ix = 0; ix < lenSegs; ix++) for (let it = 0; it < radialSegs; it++) {
    const p00 = outBase + ix * stride + it, p10 = p00 + stride, p01 = p00 + 1, p11 = p10 + 1;
    idx.push(p00, p10, p01, p10, p11, p01);
  }
  const inBase = pos.length / 3;
  for (let ix = 0; ix <= lenSegs; ix++) {
    const x = -len * 0.5 + (ix / lenSegs) * len, vCoord = (ix / lenSegs) * (len / 110.0);
    for (let it = 0; it <= radialSegs; it++) {
      const th = thetaStart + (it / radialSegs) * tLen, sy = Math.sin(th), cz = Math.cos(th);
      pushV(x, rIn * sy, rIn * cz, 0, -sy, -cz, (it / radialSegs) * (tLen / (Math.PI * 2)) * 2.0, vCoord);
    }
  }
  for (let ix = 0; ix < lenSegs; ix++) for (let it = 0; it < radialSegs; it++) {
    const p00 = inBase + ix * stride + it, p10 = p00 + stride, p01 = p00 + 1, p11 = p10 + 1;
    idx.push(p00, p01, p10, p10, p01, p11);
  }
  const grp0Count = idx.length;

  for (const side of [1, -1]) {
    const x = side * len * 0.5, b = pos.length / 3;
    for (let it = 0; it <= radialSegs; it++) {
      const th = thetaStart + (it / radialSegs) * tLen, sy = Math.sin(th), cz = Math.cos(th);
      const u = (it / radialSegs) * (tLen / (Math.PI * 2)) * 3.0;
      pushV(x, rIn * sy, rIn * cz, side, 0, 0, u, 0);
      pushV(x, rOut * sy, rOut * cz, side, 0, 0, u, 1);
    }
    for (let it = 0; it < radialSegs; it++) {
      const i0 = b + it * 2, o0 = i0 + 1, i1 = i0 + 2, o1 = i0 + 3;
      if (side > 0) idx.push(i0, i1, o0, o0, i1, o1); else idx.push(i0, o0, i1, o0, o1, i1);
    }
  }
  if (!full) {
    for (const isEnd of [false, true]) {
      const th = isEnd ? (thetaStart + tLen) : thetaStart, sy = Math.sin(th), cz = Math.cos(th);
      const ny = isEnd ? cz : -cz, nz = isEnd ? -sy : sy, b = pos.length / 3;
      for (let ix = 0; ix <= lenSegs; ix++) {
        const x = -len * 0.5 + (ix / lenSegs) * len, u = (ix / lenSegs) * (len / 60.0);
        pushV(x, rIn * sy, rIn * cz, 0, ny, nz, u, 0);
        pushV(x, rOut * sy, rOut * cz, 0, ny, nz, u, 1);
      }
      for (let ix = 0; ix < lenSegs; ix++) {
        const p00 = b + ix * 2, p01 = p00 + 1, p10 = p00 + 2, p11 = p00 + 3;
        if (!isEnd) idx.push(p00, p10, p01, p10, p11, p01); else idx.push(p00, p01, p10, p10, p01, p11);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.addGroup(0, grp0Count, 0);
  g.addGroup(grp0Count, idx.length - grp0Count, 1);
  return fixNormals(g);
}

// Compute immutable multi-lobe local buckling displacement concentrated on upper front delaminated flank!
function createBuckleTarget(geo, amp = 26.0, xCenter = 0.0) {
  const base = new Float32Array(geo.attributes.position.array);
  const delta = new Float32Array(base.length);
  const thCenter = 0.72; // upper front delaminated quadrant visible to studio camera
  for (let i = 0; i < base.length; i += 3) {
    const x = base[i] - xCenter, y = base[i + 1], z = base[i + 2];
    const r = Math.hypot(y, z);
    if (r < 1e-3) continue;
    const th = Math.atan2(y, z);
    let dTh = th - thCenter;
    while (dTh > Math.PI) dTh -= Math.PI * 2;
    while (dTh < -Math.PI) dTh += Math.PI * 2;
    const axial = Math.cos(Math.min(Math.PI * 0.5, Math.abs(x) / (TITAN_DIM.CYL_LEN * 0.44) * Math.PI * 0.5));
    const azEnv = Math.exp(-(dTh * dTh) / 0.62);
    // Multi-lobe inward crease + subtle side bulge like real thin-shell cylindrical buckling
    const lobe = Math.cos(dTh * 2.75) * 0.85 + 0.35;
    const dr = -amp * Math.max(0, axial * axial) * azEnv * lobe;
    delta[i]     = 0;
    delta[i + 1] = (y / r) * dr;
    delta[i + 2] = (z / r) * dr;
  }
  return { geo, base, delta };
}

export function buildTitanStation(mats) {
  const root = new THREE.Group();
  root.position.set(STATION_POS.titan.x, STATION_POS.titan.y, STATION_POS.titan.z);
  root.scale.setScalar(STATION_POS.titan.scale);
  root.rotation.y = -0.36;

  // Grounded studio plinth cradles resting precisely at Y_world = 0 (Y_local = -64 / 0.72 = -88.89)
  const floorY = -STATION_POS.titan.y / STATION_POS.titan.scale;
  for (const cx of [-74, 74]) {
    const base = shadowy(new THREE.Mesh(new THREE.BoxGeometry(20, 6, 86), mats.cradleSteel));
    base.position.set(cx, floorY + 3, 0);
    const colL = shadowy(new THREE.Mesh(new THREE.BoxGeometry(14, 30, 12), mats.cradleSteel));
    colL.position.set(cx, floorY + 20, -32);
    const colR = shadowy(new THREE.Mesh(new THREE.BoxGeometry(14, 30, 12), mats.cradleSteel));
    colR.position.set(cx, floorY + 20, 32);
    root.add(base, colL, colR);
  }

  // Sliding machined titanium interface collars
  const halfL = TITAN_DIM.CYL_LEN * 0.5;
  const fwdRing = new THREE.Group();
  fwdRing.add(shadowy(new THREE.Mesh(hollowArcTube(TITAN_DIM.R_IN, TITAN_DIM.R_OUT + 2.8, TITAN_DIM.RING_W, 0, Math.PI * 2, 42, 1), [mats.titaniumRing, mats.titaniumRing])));
  const fwdBond = new THREE.Mesh(hollowArcTube(TITAN_DIM.R_IN - 0.2, TITAN_DIM.R_OUT + 0.5, 3.0, 0, Math.PI * 2, 42, 1), [mats.bondEpoxy, mats.bondEpoxy]);
  fwdBond.position.x = -TITAN_DIM.RING_W * 0.5 + 1.0; fwdRing.add(fwdBond);
  fwdRing.position.x = halfL + TITAN_DIM.RING_W * 0.5;
  root.add(fwdRing);

  const aftRing = new THREE.Group();
  aftRing.add(shadowy(new THREE.Mesh(hollowArcTube(TITAN_DIM.R_IN, TITAN_DIM.R_OUT + 2.8, TITAN_DIM.RING_W, 0, Math.PI * 2, 42, 1), [mats.titaniumRing, mats.titaniumRing])));
  const aftBond = new THREE.Mesh(hollowArcTube(TITAN_DIM.R_IN - 0.2, TITAN_DIM.R_OUT + 0.5, 3.0, 0, Math.PI * 2, 42, 1), [mats.bondEpoxy, mats.bondEpoxy]);
  aftBond.position.x = TITAN_DIM.RING_W * 0.5 - 1.0; aftRing.add(aftBond);
  aftRing.position.x = -(halfL + TITAN_DIM.RING_W * 0.5);
  root.add(aftRing);

  // 5 Concentric Co-Bonded Carbon-Fiber Layers (main arc + peelable cutaway sector for L3-L5!)
  const layers = [];
  const cutArcs = [];
  const buckleTargets = [];
  const remStart = TITAN_DIM.CUT_THETA0 + TITAN_DIM.CUT_ARC;
  const remArc = Math.PI * 2 - TITAN_DIM.CUT_ARC;

  for (let i = 0; i < 5; i++) {
    const r0 = TITAN_DIM.R_IN + i * TITAN_DIM.LAYER_T + 0.05;
    const r1 = r0 + TITAN_DIM.LAYER_T - 0.10;
    const grp = new THREE.Group();
    const isPeelableOuter = i >= 2;

    // Main cylindrical body (full for L1 & L2, remainder for L3-L5; L2 upper arc is separate split shell!)
    if (i === 1) {
      const remG = hollowArcTube(r0, r1, TITAN_DIM.CYL_LEN, remStart, remArc, 38, 12);
      grp.add(shadowy(new THREE.Mesh(remG, [mats.carbonLayers[i], mats.cutFaceMat])));
      buckleTargets.push(createBuckleTarget(remG, 22.0));

      // Split-open upper Layer 2 arc (xCenter=+78 aligns dent coaxially after -78 axial peel!)
      const splitArc = new THREE.Group();
      const sG = hollowArcTube(r0, r1, TITAN_DIM.CYL_LEN, TITAN_DIM.CUT_THETA0, TITAN_DIM.CUT_ARC, 26, 12);
      splitArc.add(shadowy(new THREE.Mesh(sG, [mats.carbonLayers[i], mats.cutFaceMat])));
      buckleTargets.push(createBuckleTarget(sG, 26.0, 78.0));
      grp.add(splitArc);
      cutArcs[i] = splitArc;
    } else if (isPeelableOuter) {
      const remG = hollowArcTube(r0, r1, TITAN_DIM.CYL_LEN, remStart, remArc, 38, 12);
      grp.add(shadowy(new THREE.Mesh(remG, [mats.carbonLayers[i], mats.cutFaceMat])));
      buckleTargets.push(createBuckleTarget(remG, 18.0));

      const cutG = new THREE.Group();
      const cMesh = shadowy(new THREE.Mesh(hollowArcTube(r0, r1, TITAN_DIM.CYL_LEN, TITAN_DIM.CUT_THETA0, TITAN_DIM.CUT_ARC, 24, 8), [mats.carbonLayers[i], mats.cutFaceMat]));
      cutG.add(cMesh);
      grp.add(cutG);
      cutArcs[i] = cutG;
    } else {
      // Innermost Layer 1 (full 360 cylinder)
      const fullG = hollowArcTube(r0, r1, TITAN_DIM.CYL_LEN, 0, Math.PI * 2, 48, 14);
      grp.add(shadowy(new THREE.Mesh(fullG, [mats.carbonLayers[i], mats.cutFaceMat])));
      buckleTargets.push(createBuckleTarget(fullG, 26.0));
      cutArcs[i] = null;
    }
    root.add(grp);
    layers.push(grp);
  }

  // Dedicated Layer 1 / Layer 2 Inter-Layer Voids Seam Shell (0.50 proud of L1 -> zero z-fighting during buckling!)
  const rSeam = TITAN_DIM.R_IN + TITAN_DIM.LAYER_T + 0.50;
  const seamG = hollowArcTube(rSeam - 0.14, rSeam + 0.14, TITAN_DIM.CYL_LEN - 2.0, TITAN_DIM.CUT_THETA0 + 0.02, TITAN_DIM.CUT_ARC - 0.04, 48, 14);
  const seamMesh = new THREE.Mesh(seamG, [mats.seamL12Void, mats.seamL12Void]);
  root.add(seamMesh);
  buckleTargets.push(createBuckleTarget(seamG, 26.0));

  // 160 Deterministic 3D Instanced Adhesive Wear Dust Particles (seeded via mulberry(503))
  const DUST_COUNT = 160;
  const rng = mulberry(503);
  const dustGeo = new THREE.IcosahedronGeometry(0.85, 0);
  const dustMesh = new THREE.InstancedMesh(dustGeo, mats.adhesiveDust, DUST_COUNT);
  dustMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const dustSeeds = [];
  for (let i = 0; i < DUST_COUNT; i++) {
    dustSeeds.push({
      x0: (rng() - 0.5) * (TITAN_DIM.CYL_LEN - 34) + 32,
      th: TITAN_DIM.CUT_THETA0 + 0.08 + rng() * 1.15,
      radFrac: rng(),
      speed: 0.6 + rng() * 1.4,
      phase: rng() * Math.PI * 2,
      scale: 0.50 + rng() * 0.95,
      bornAt: (i / DUST_COUNT) * 0.85,
    });
  }
  const _dummy = new THREE.Object3D();
  function updateDust(progress, shearPhase, gapOpen) {
    for (let i = 0; i < DUST_COUNT; i++) {
      const s = dustSeeds[i];
      const active = Math.max(0, Math.min(1, (progress - s.bornAt) / 0.18));
      if (active <= 0.01) {
        _dummy.position.set(0, 0, 0);
        _dummy.scale.setScalar(0.0001);
      } else {
        const rr = rSeam + 0.8 + s.radFrac * Math.min(3.0, Math.max(0.8, gapOpen * 0.25));
        const x = Math.min(TITAN_DIM.CYL_LEN * 0.45, Math.max(20, s.x0 + Math.sin(shearPhase * s.speed + s.phase) * 3.2));
        const th = s.th + Math.cos(shearPhase * 0.7 * s.speed + s.phase) * 0.03;
        _dummy.position.set(x, rr * Math.sin(th), rr * Math.cos(th));
        _dummy.rotation.set(shearPhase + s.phase, s.phase * 2, shearPhase * 0.6);
        _dummy.scale.setScalar(s.scale * active);
      }
      _dummy.updateMatrix();
      dustMesh.setMatrixAt(i, _dummy.matrix);
    }
    dustMesh.instanceMatrix.needsUpdate = true;
  }
  updateDust(0, 0, 0);
  root.add(dustMesh);

  // 28 Converging Inward Hydrostatic Load Vectors (Dive 88 at 3,346 m)
  const hydroGroup = new THREE.Group();
  const hydroArrows = [];
  const up = new THREE.Vector3(0, 1, 0);
  const shG = new THREE.CylinderGeometry(1.4, 1.4, 24, 10); shG.translate(0, 12, 0);
  const tpG = new THREE.ConeGeometry(4.0, 10, 12); tpG.translate(0, 29, 0);
  for (let ix = 0; ix < 4; ix++) {
    const x = -72 + ix * 48;
    for (let ir = 0; ir < 7; ir++) {
      const th = (ir / 7) * Math.PI * 2 + 0.25;
      const dirOut = new THREE.Vector3(0, Math.sin(th), Math.cos(th));
      const ag = new THREE.Group();
      ag.add(new THREE.Mesh(shG, mats.vecHydroCrimson), new THREE.Mesh(tpG, mats.vecHydroCrimson));
      ag.quaternion.setFromUnitVectors(up, dirOut.clone().negate());
      hydroGroup.add(ag);
      hydroArrows.push({ mesh: ag, x, dirOut, phase: (ix * 0.25 + ir * 0.14) });
    }
  }
  root.add(hydroGroup);

  // Deterministic non-cumulative local buckling update (caches lastAmt to skip redundant recomputes!)
  let lastBuckle = -1;
  function updateBuckling(amt) {
    const q = Math.round(amt * 1000) / 1000;
    if (q === lastBuckle) return;
    lastBuckle = q;
    for (const bt of buckleTargets) {
      const arr = bt.geo.attributes.position.array;
      const b = bt.base, d = bt.delta;
      for (let i = 0; i < arr.length; i++) arr[i] = b[i] + q * d[i];
      bt.geo.attributes.position.needsUpdate = true;
      fixNormals(bt.geo);
    }
  }

  const worldPt = (lx, ly, lz) => {
    root.updateMatrixWorld(true);
    return new THREE.Vector3(lx, ly, lz).applyMatrix4(root.matrixWorld);
  };

  return {
    root, fwdRing, aftRing, layers, cutArcs, seamMesh, dustMesh, hydroGroup, hydroArrows,
    updateDust, updateBuckling,
    anchors: {
      seamVoid: () => worldPt(12, rSeam * Math.sin(0.82), rSeam * Math.cos(0.82)),
      dustZone: () => worldPt(-18, (rSeam + 5) * Math.sin(0.65), (rSeam + 5) * Math.cos(0.65)),
      outerRim: () => worldPt(halfL, TITAN_DIM.R_OUT * Math.sin(0.5), TITAN_DIM.R_OUT * Math.cos(0.5)),
      buckle:   () => worldPt(8, (TITAN_DIM.R_IN - 8) * Math.sin(0.72), (TITAN_DIM.R_IN - 8) * Math.cos(0.72)),
      dimWallA: () => worldPt(halfL + 4, TITAN_DIM.R_IN * Math.sin(-0.4), TITAN_DIM.R_IN * Math.cos(-0.4)),
      dimWallB: () => worldPt(halfL + 4, TITAN_DIM.R_OUT * Math.sin(-0.4), TITAN_DIM.R_OUT * Math.cos(-0.4)),
    },
  };
}

// =========================================================================
// FLOOR SYNTHESIS PROPS (Beats 11-14):
//   - 3 world-anchored Margin Exhaustion Bars under each station (drain 100% -> 0%)
//   - 3 Diagnostic Warning-System Scan Rings that fracture crimson on Flaw #3
// =========================================================================
export function buildStudioSynthesisProps(mats) {
  const group = new THREE.Group();
  const centers = [STATION_POS.dali.x, STATION_POS.flight.x, STATION_POS.titan.x];
  const barW = 148, barH = 4.2, barD = 12.0;

  const bars = centers.map((cx, i) => {
    const bg = new THREE.Group();
    bg.position.set(cx, 2.2, 108);
    const frame = shadowy(new THREE.Mesh(new THREE.BoxGeometry(barW + 4, barH + 1.4, barD + 3), mats.marginFrame));
    const track = new THREE.Mesh(new THREE.BoxGeometry(barW, barH + 1.8, barD), mats.marginTrack);
    const fillGeo = new THREE.BoxGeometry(barW - 2, barH + 2.2, barD - 2);
    fillGeo.translate((barW - 2) * 0.5, 0, 0); // anchor left edge at x = 0 for clean scale.x drain!
    const fill = new THREE.Mesh(fillGeo, mats.marginFills[i]);
    fill.position.set(-(barW - 2) * 0.5, 0.3, 0);
    bg.add(frame, track, fill);
    group.add(bg);
    return { group: bg, fill, mat: mats.marginFills[i], cx };
  });

  // 3 Fracturable Diagnostic Scan Rings (each split into 6 arc segments!)
  const rings = centers.map((cx, i) => {
    const rg = new THREE.Group();
    rg.position.set(cx, 92, 0);
    const segs = [];
    const rRadius = i === 0 ? 112 : i === 1 ? 104 : 100;
    for (let s = 0; s < 6; s++) {
      const a0 = (s / 6) * Math.PI * 2 + 0.08;
      const g = new THREE.TorusGeometry(rRadius, 1.35, 8, 18, Math.PI * 2 / 6 - 0.16);
      const m = new THREE.Mesh(g, mats.scanRingMats[i]);
      m.rotation.x = Math.PI / 2;
      m.rotation.z = a0;
      rg.add(m);
      segs.push({ mesh: m, aMid: a0 + Math.PI / 6 - 0.08, s });
    }
    group.add(rg);
    return { group: rg, segs, mat: mats.scanRingMats[i], cx };
  });

  return { group, bars, rings };
}
