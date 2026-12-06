// Procedural 3D engineering assemblies for "Five Layers, Five Cycles" (ep04-scene-03).
// Proportions grounded in NTSB MIR-25-36 (1 unit = 1 cm):
//   CYL_LEN = 247.0 (8.1 ft), WALL_T = 12.7 (5.0 in), 5 co-bonded layers @ 2.54 cm each.
import * as THREE from 'three';

export const DIM = {
  CYL_LEN: 247.0,        // 8.1 ft carbon-fiber cylinder length (cm)
  WALL_T: 12.7,          // 5.0 in total carbon-fiber wall thickness (cm)
  R_IN: 58.4,            // internal cabin radius (cm)
  R_OUT: 71.1,           // 58.4 + 12.7 = 71.1 cm outer radius
  LAYER_T: 2.54,         // 5 layers * 2.54 cm = 12.7 cm (5 in)
  RING_W: 16.0,          // machined titanium interface ring width
  DOME_R: 71.1,          // titanium end dome outer radius
  SPH_R_OUT: 70.0,       // conventional machined titanium sphere radius
  SPH_R_IN: 62.0,        // conventional titanium sphere inner wall
  AIR_R_OUT: 92.0,       // airliner composite barrel radius
  AIR_LEN: 220.0,        // airliner barrel length
  CUTOFF_LEN: 44.0,      // sliced manufacturing cutoff axial length
  CUTOFF_ARC: Math.PI * 2 / 3, // 120-degree curved manufacturing cutoff arc
  CUT_THETA0: -0.32,     // camera-facing cutaway start angle around +X (0 = +Z, +PI/2 = +Y)
  CUT_ARC: Math.PI * 2 / 3, // 120-degree cutaway window
};

export function repairNormals(geom) {
  if (!geom.attributes.normal) geom.computeVertexNormals();
  const n = geom.attributes.normal;
  for (let i = 0; i < n.count; i++) {
    const x = n.getX(i), y = n.getY(i), z = n.getZ(i);
    const len = Math.hypot(x, y, z);
    if (!Number.isFinite(len) || len < 0.5) n.setXYZ(i, 0, 1, 0);
    else if (Math.abs(len - 1) > 1e-3) n.setXYZ(i, x / len, y / len, z / len);
  }
  n.needsUpdate = true;
  return geom;
}

// Watertight thick-walled hollow cylindrical shell (full 2*PI or partial arc) aligned along X.
// Group 0: outer + inner cylindrical surfaces; Group 1: annular end caps + radial cut walls.
export function hollowArcTube(rIn, rOut, len, thetaStart = 0, thetaLength = Math.PI * 2, radialSegs = 56, lenSegs = 8) {
  const full = thetaLength >= Math.PI * 2 - 1e-4;
  const tLen = full ? Math.PI * 2 : thetaLength;
  const pos = [], nrm = [], uvs = [], idx = [];

  const pushV = (x, y, z, nx, ny, nz, u, v) => {
    pos.push(x, y, z);
    nrm.push(nx, ny, nz);
    uvs.push(u, v);
    return pos.length / 3 - 1;
  };

  // 1. Outer cylindrical wall (v along axial X, u around theta)
  const outBase = pos.length / 3;
  for (let ix = 0; ix <= lenSegs; ix++) {
    const x = -len * 0.5 + (ix / lenSegs) * len;
    const vCoord = (ix / lenSegs) * (len / 120.0);
    for (let it = 0; it <= radialSegs; it++) {
      const th = thetaStart + (it / radialSegs) * tLen;
      const sy = Math.sin(th), cz = Math.cos(th);
      const uCoord = (it / radialSegs) * (tLen / (Math.PI * 2)) * 2.0;
      pushV(x, rOut * sy, rOut * cz, 0, sy, cz, uCoord, vCoord);
    }
  }
  const stride = radialSegs + 1;
  for (let ix = 0; ix < lenSegs; ix++) {
    for (let it = 0; it < radialSegs; it++) {
      const p00 = outBase + ix * stride + it;
      const p10 = outBase + (ix + 1) * stride + it;
      const p01 = p00 + 1, p11 = p10 + 1;
      idx.push(p00, p10, p01, p10, p11, p01);
    }
  }

  // 2. Inner cylindrical bore wall
  const inBase = pos.length / 3;
  for (let ix = 0; ix <= lenSegs; ix++) {
    const x = -len * 0.5 + (ix / lenSegs) * len;
    const vCoord = (ix / lenSegs) * (len / 120.0);
    for (let it = 0; it <= radialSegs; it++) {
      const th = thetaStart + (it / radialSegs) * tLen;
      const sy = Math.sin(th), cz = Math.cos(th);
      const uCoord = (it / radialSegs) * (tLen / (Math.PI * 2)) * 2.0;
      pushV(x, rIn * sy, rIn * cz, 0, -sy, -cz, uCoord, vCoord);
    }
  }
  for (let ix = 0; ix < lenSegs; ix++) {
    for (let it = 0; it < radialSegs; it++) {
      const p00 = inBase + ix * stride + it;
      const p10 = inBase + (ix + 1) * stride + it;
      const p01 = p00 + 1, p11 = p10 + 1;
      idx.push(p00, p01, p10, p10, p01, p11);
    }
  }

  const grp0Count = idx.length;

  // 3. +X and -X annular end caps
  for (const side of [1, -1]) {
    const x = side * len * 0.5;
    const b = pos.length / 3;
    for (let it = 0; it <= radialSegs; it++) {
      const th = thetaStart + (it / radialSegs) * tLen;
      const sy = Math.sin(th), cz = Math.cos(th);
      const u = (it / radialSegs) * (tLen / (Math.PI * 2)) * 3.0;
      pushV(x, rIn * sy, rIn * cz, side, 0, 0, u, 0);
      pushV(x, rOut * sy, rOut * cz, side, 0, 0, u, 1);
    }
    for (let it = 0; it < radialSegs; it++) {
      const i0 = b + it * 2, o0 = i0 + 1, i1 = i0 + 2, o1 = i0 + 3;
      if (side > 0) idx.push(i0, i1, o0, o0, i1, o1);
      else idx.push(i0, o0, i1, o0, o1, i1);
    }
  }

  // 4. Radial cut walls if partial arc
  if (!full) {
    for (const isEnd of [false, true]) {
      const th = isEnd ? (thetaStart + tLen) : thetaStart;
      const sy = Math.sin(th), cz = Math.cos(th);
      const nx = 0, ny = isEnd ? cz : -cz, nz = isEnd ? -sy : sy;
      const b = pos.length / 3;
      for (let ix = 0; ix <= lenSegs; ix++) {
        const x = -len * 0.5 + (ix / lenSegs) * len;
        const u = (ix / lenSegs) * (len / 60.0);
        pushV(x, rIn * sy, rIn * cz, nx, ny, nz, u, 0);
        pushV(x, rOut * sy, rOut * cz, nx, ny, nz, u, 1);
      }
      for (let ix = 0; ix < lenSegs; ix++) {
        const p00 = b + ix * 2, p01 = p00 + 1, p10 = p00 + 2, p11 = p00 + 3;
        if (!isEnd) idx.push(p00, p10, p01, p10, p11, p01);
        else idx.push(p00, p01, p10, p10, p01, p11);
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
  return repairNormals(g);
}

// Thick-walled hollow titanium dome/hemisphere aligned along X (isRight: apex at +X; !isRight: apex at -X)
export function hollowHemisphere(rIn, rOut, isRight = true, radSegs = 48, latSegs = 22, holeAngle = 0) {
  const sgn = isRight ? 1 : -1;
  const latStart = holeAngle;
  const pos = [], nrm = [], uvs = [], idx = [];

  const pushV = (x, y, z, nx, ny, nz, u, v) => {
    pos.push(x, y, z);
    nrm.push(nx, ny, nz);
    uvs.push(u, v);
    return pos.length / 3 - 1;
  };

  // Outer spherical shell (lat = latStart near pole -> PI/2 at equator)
  const outB = pos.length / 3;
  for (let il = 0; il <= latSegs; il++) {
    const lat = latStart + (il / latSegs) * (Math.PI * 0.5 - latStart);
    const x = sgn * rOut * Math.cos(lat);
    const rr = rOut * Math.sin(lat);
    const nx0 = sgn * Math.cos(lat), nr0 = Math.sin(lat);
    for (let it = 0; it <= radSegs; it++) {
      const th = (it / radSegs) * Math.PI * 2;
      const sy = Math.sin(th), cz = Math.cos(th);
      pushV(x, rr * sy, rr * cz, nx0, nr0 * sy, nr0 * cz, it / radSegs, il / latSegs);
    }
  }
  const stride = radSegs + 1;
  for (let il = 0; il < latSegs; il++) {
    for (let it = 0; it < radSegs; it++) {
      const p00 = outB + il * stride + it, p10 = p00 + stride;
      const p01 = p00 + 1, p11 = p10 + 1;
      if (isRight) idx.push(p00, p01, p10, p10, p01, p11);
      else idx.push(p00, p10, p01, p10, p11, p01);
    }
  }

  // Inner spherical cavity
  const inB = pos.length / 3;
  for (let il = 0; il <= latSegs; il++) {
    const lat = latStart + (il / latSegs) * (Math.PI * 0.5 - latStart);
    const x = sgn * rIn * Math.cos(lat);
    const rr = rIn * Math.sin(lat);
    const nx0 = -sgn * Math.cos(lat), nr0 = -Math.sin(lat);
    for (let it = 0; it <= radSegs; it++) {
      const th = (it / radSegs) * Math.PI * 2;
      const sy = Math.sin(th), cz = Math.cos(th);
      pushV(x, rr * sy, rr * cz, nx0, nr0 * sy, nr0 * cz, it / radSegs, il / latSegs);
    }
  }
  for (let il = 0; il < latSegs; il++) {
    for (let it = 0; it < radSegs; it++) {
      const p00 = inB + il * stride + it, p10 = p00 + stride;
      const p01 = p00 + 1, p11 = p10 + 1;
      if (isRight) idx.push(p00, p10, p01, p10, p11, p01);
      else idx.push(p00, p01, p10, p10, p01, p11);
    }
  }

  // Equatorial annular face (x = 0)
  const eqB = pos.length / 3;
  const nxEq = -sgn;
  for (let it = 0; it <= radSegs; it++) {
    const th = (it / radSegs) * Math.PI * 2;
    const sy = Math.sin(th), cz = Math.cos(th);
    pushV(0, rIn * sy, rIn * cz, nxEq, 0, 0, it / radSegs, 0);
    pushV(0, rOut * sy, rOut * cz, nxEq, 0, 0, it / radSegs, 1);
  }
  for (let it = 0; it < radSegs; it++) {
    const i0 = eqB + it * 2, o0 = i0 + 1, i1 = i0 + 2, o1 = i0 + 3;
    if (isRight) idx.push(i0, o0, i1, o0, o1, i1);
    else idx.push(i0, i1, o0, o0, i1, o1);
  }

  // Polar viewport conical wall if holeAngle > 0
  if (holeAngle > 0.01) {
    const vpB = pos.length / 3;
    const sLat = Math.sin(holeAngle), cLat = Math.cos(holeAngle);
    for (let it = 0; it <= radSegs; it++) {
      const th = (it / radSegs) * Math.PI * 2;
      const sy = Math.sin(th), cz = Math.cos(th);
      // normal points radially inward toward viewport axis
      pushV(sgn * rIn * cLat, rIn * sLat * sy, rIn * sLat * cz, 0, -sy, -cz, it / radSegs, 0);
      pushV(sgn * rOut * cLat, rOut * sLat * sy, rOut * sLat * cz, 0, -sy, -cz, it / radSegs, 1);
    }
    for (let it = 0; it < radSegs; it++) {
      const i0 = vpB + it * 2, o0 = i0 + 1, i1 = i0 + 2, o1 = i0 + 3;
      if (isRight) idx.push(i0, i1, o0, o0, i1, o1);
      else idx.push(i0, o0, i1, o0, o1, i1);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return repairNormals(g);
}

// Reusable Studio Force Arrow (shaft + cone tip pointing along local +Y)
function createArrowMesh(mat, shaftLen = 28, shaftR = 1.6, headLen = 11, headR = 4.6) {
  const grp = new THREE.Group();
  const sg = new THREE.CylinderGeometry(shaftR, shaftR, shaftLen, 12);
  sg.translate(0, shaftLen * 0.5, 0);
  const cg = new THREE.ConeGeometry(headR, headLen, 14);
  cg.translate(0, shaftLen + headLen * 0.5, 0);
  grp.add(new THREE.Mesh(sg, mat), new THREE.Mesh(cg, mat));
  return grp;
}

const shadowy = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

// ---------------------------------------------------------------------------
// 1. Conventional Machined Titanium Sphere + 24 Symmetric Inward Force Arrows
// ---------------------------------------------------------------------------
export function buildTitaniumSphere(mats) {
  const group = new THREE.Group();

  const leftHemi = new THREE.Group();
  const rightHemi = new THREE.Group();

  const leftShell = shadowy(new THREE.Mesh(hollowHemisphere(DIM.SPH_R_IN, DIM.SPH_R_OUT, false, 38, 16, 0.02), mats.titanium));
  leftHemi.add(leftShell);
  // Machined polar boss sealing the 0.02 rad pole cap completely (prevents pinhole)
  const poleBossGeo = new THREE.CylinderGeometry(5.5, 5.5, DIM.SPH_R_OUT - DIM.SPH_R_IN + 2.0, 18);
  poleBossGeo.rotateZ(Math.PI * 0.5);
  const poleBoss = new THREE.Mesh(poleBossGeo, mats.titaniumRing);
  poleBoss.position.x = -(DIM.SPH_R_IN + DIM.SPH_R_OUT) * 0.5;
  leftHemi.add(poleBoss);

  // Equatorial bolted flange on left hemisphere
  const flangeGeo = hollowArcTube(DIM.SPH_R_IN - 1.0, DIM.SPH_R_OUT + 4.5, 5.0, 0, Math.PI * 2, 38, 1);
  const leftFlange = shadowy(new THREE.Mesh(flangeGeo, [mats.titaniumRing, mats.titaniumRing]));
  leftFlange.position.x = -2.5;
  leftHemi.add(leftFlange);

  // Right hemisphere with recessed conical acrylic viewport at apex (+X)
  const rightShell = shadowy(new THREE.Mesh(hollowHemisphere(DIM.SPH_R_IN, DIM.SPH_R_OUT, true, 38, 16, 0.28), mats.titanium));
  rightHemi.add(rightShell);

  const rightFlange = shadowy(new THREE.Mesh(flangeGeo, [mats.titaniumRing, mats.titaniumRing]));
  rightFlange.position.x = 2.5;
  rightHemi.add(rightFlange);

  // Conical viewport retaining ring + acrylic cone window
  const vpRing = new THREE.Mesh(hollowArcTube(17.5, 24.0, 7.5, 0, Math.PI * 2, 28, 1), [mats.titaniumRing, mats.titaniumRing]);
  vpRing.position.x = DIM.SPH_R_OUT - 3.5;
  rightHemi.add(vpRing);

  const vpGlassGeo = new THREE.CylinderGeometry(14.5, 19.2, 6.5, 28);
  vpGlassGeo.rotateZ(-Math.PI * 0.5);
  const vpGlass = new THREE.Mesh(vpGlassGeo, mats.viewportAcrylic);
  vpGlass.position.x = DIM.SPH_R_OUT - 4.0;
  rightHemi.add(vpGlass);

  // 24 equatorial hex flange bolts
  const boltGeo = new THREE.CylinderGeometry(1.4, 1.4, 13.0, 6);
  boltGeo.rotateZ(Math.PI * 0.5);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const b = new THREE.Mesh(boltGeo, mats.boltSteel);
    const rb = DIM.SPH_R_OUT + 2.2;
    b.position.set(0, rb * Math.sin(a), rb * Math.cos(a));
    rightHemi.add(b);
  }

  // 24 Fibonacci-sphere symmetric inward compression vectors
  const arrowGroup = new THREE.Group();
  const arrows = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 24; i++) {
    const y = 1 - (i / 23) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const th = golden * i;
    const dirOut = new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r).normalize();
    const dirIn = dirOut.clone().negate();
    const arr = createArrowMesh(mats.vecCyan, 24, 1.5, 10, 4.4);
    arr.quaternion.setFromUnitVectors(up, dirIn);
    arrowGroup.add(arr);
    arrows.push({ mesh: arr, dirOut, phase: i / 24 });
  }

  group.add(leftHemi, rightHemi, arrowGroup);
  return { group, leftHemi, rightHemi, arrowGroup, arrows };
}

// ---------------------------------------------------------------------------
// 2. OceanGate Titan 5-Layer Carbon Cylinder + Titanium Rings & End Domes + 5 Crew
// ---------------------------------------------------------------------------
export function buildTitanHull(mats) {
  const group = new THREE.Group();
  const halfL = DIM.CYL_LEN * 0.5; // 123.5

  // Forward Dome (+X) + bolted interface flange + conical viewport
  const fwdDome = new THREE.Group();
  const fwdShell = shadowy(new THREE.Mesh(hollowHemisphere(DIM.R_IN, DIM.DOME_R, true, 38, 16, 0.30), mats.titanium));
  fwdShell.position.x = halfL + DIM.RING_W;
  fwdDome.add(fwdShell);

  const fwdDomeFlange = shadowy(new THREE.Mesh(
    hollowArcTube(DIM.R_IN, DIM.R_OUT + 4.2, 6.0, 0, Math.PI * 2, 38, 1),
    [mats.titaniumRing, mats.titaniumRing],
  ));
  fwdDomeFlange.position.x = halfL + DIM.RING_W + 3.0;
  fwdDome.add(fwdDomeFlange);

  const vpCollar = new THREE.Mesh(
    hollowArcTube(19.0, 27.0, 9.0, 0, Math.PI * 2, 28, 1),
    [mats.titaniumRing, mats.titaniumRing],
  );
  vpCollar.position.x = halfL + DIM.RING_W + DIM.DOME_R - 4.0;
  fwdDome.add(vpCollar);

  const vpAcrylicGeo = new THREE.CylinderGeometry(16.0, 21.5, 8.0, 28);
  vpAcrylicGeo.rotateZ(-Math.PI * 0.5);
  const vpAcrylic = new THREE.Mesh(vpAcrylicGeo, mats.viewportAcrylic);
  vpAcrylic.position.x = halfL + DIM.RING_W + DIM.DOME_R - 4.5;
  fwdDome.add(vpAcrylic);

  // Forward Titanium Interface Ring (+X collar) + warm epoxy bond band
  const fwdRing = new THREE.Group();
  const fwdRingMesh = shadowy(new THREE.Mesh(
    hollowArcTube(DIM.R_IN, DIM.R_OUT + 2.6, DIM.RING_W, 0, Math.PI * 2, 38, 1),
    [mats.titaniumRing, mats.titaniumInterior],
  ));
  fwdRingMesh.position.x = halfL + DIM.RING_W * 0.5;
  fwdRing.add(fwdRingMesh);

  const bondGeo = hollowArcTube(DIM.R_IN - 0.2, DIM.R_OUT + 0.5, 3.2, 0, Math.PI * 2, 38, 1);
  const fwdBond = new THREE.Mesh(bondGeo, [mats.bondEpoxy, mats.bondEpoxy]);
  fwdBond.position.x = halfL + 1.2;
  fwdRing.add(fwdBond);

  const boltGeo = new THREE.CylinderGeometry(1.3, 1.3, 8.0, 6);
  boltGeo.rotateZ(Math.PI * 0.5);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const b = new THREE.Mesh(boltGeo, mats.boltSteel);
    const rb = DIM.R_OUT + 2.4;
    b.position.set(halfL + DIM.RING_W + 2.0, rb * Math.sin(a), rb * Math.cos(a));
    fwdDome.add(b);
  }

  // Aft Titanium Interface Ring (-X collar) + epoxy bond band
  const aftRing = new THREE.Group();
  const aftRingMesh = shadowy(new THREE.Mesh(
    hollowArcTube(DIM.R_IN, DIM.R_OUT + 2.6, DIM.RING_W, 0, Math.PI * 2, 38, 1),
    [mats.titaniumRing, mats.titaniumInterior],
  ));
  aftRingMesh.position.x = -(halfL + DIM.RING_W * 0.5);
  aftRing.add(aftRingMesh);

  const aftBond = new THREE.Mesh(bondGeo, [mats.bondEpoxy, mats.bondEpoxy]);
  aftBond.position.x = -(halfL + 1.2);
  aftRing.add(aftBond);

  // Aft Titanium End Dome (-X) + penetrator boss
  const aftDome = new THREE.Group();
  const aftShell = shadowy(new THREE.Mesh(hollowHemisphere(DIM.R_IN, DIM.DOME_R, false, 38, 16, 0.14), mats.titanium));
  aftShell.position.x = -(halfL + DIM.RING_W);
  aftDome.add(aftShell);

  const aftFlange = shadowy(new THREE.Mesh(
    hollowArcTube(DIM.R_IN, DIM.R_OUT + 4.2, 6.0, 0, Math.PI * 2, 38, 1),
    [mats.titaniumRing, mats.titaniumRing],
  ));
  aftFlange.position.x = -(halfL + DIM.RING_W + 3.0);
  aftDome.add(aftFlange);

  const aftBoss = new THREE.Mesh(
    hollowArcTube(5.0, 16.0, 12.0, 0, Math.PI * 2, 24, 1),
    [mats.titaniumRing, mats.titaniumRing],
  );
  aftBoss.position.x = -(halfL + DIM.RING_W + DIM.DOME_R - 1.0);
  aftDome.add(aftBoss);

  // Interior Cabin Floor Deck + 5 Human-Scale Seated Figures (visible through Beat 3 cutaway!)
  const cabinGroup = new THREE.Group();
  const deckGeo = new THREE.BoxGeometry(DIM.CYL_LEN - 10, 4.0, 72.0);
  const deck = shadowy(new THREE.Mesh(deckGeo, mats.deckRail));
  deck.position.set(0, -34.0, 0);
  cabinGroup.add(deck);

  // Two interior instrumentation rails along lower bore walls
  const railGeo = new THREE.BoxGeometry(DIM.CYL_LEN - 14, 5.0, 6.0);
  for (const sz of [-34, 34]) {
    const rail = shadowy(new THREE.Mesh(railGeo, mats.titaniumInterior));
    rail.position.set(0, -30, sz);
    cabinGroup.add(rail);
  }

  // 5 clean seated ergonomic crew mannequins inside the 8.1-ft bore
  const xs = [-84, -42, 0, 42, 84];
  const zs = [-14, 14, -14, 14, -10];
  for (let i = 0; i < 5; i++) {
    const p = new THREE.Group();
    const head = new THREE.Mesh(new THREE.SphereGeometry(7.6, 14, 10), mats.crewMannequin);
    head.position.set(0, 35, 0);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 5, 10), mats.crewMannequin);
    neck.position.set(0, 27, 0);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 6.8, 24.0, 12), mats.crewMannequin);
    torso.scale.set(1.15, 1.0, 0.72);
    torso.position.set(0, 13, 0);
    const lap = new THREE.Mesh(new THREE.CapsuleGeometry(5.6, 16.0, 4, 8), mats.crewMannequin);
    lap.rotation.x = Math.PI * 0.5;
    lap.position.set(0, -1, 9);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(4.4, 15.0, 4, 8), mats.crewMannequin);
    shin.position.set(0, -14, 17);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(19, 3.0, 20), mats.deckRail);
    seat.position.set(0, -6.5, 4);
    p.add(head, neck, torso, lap, shin, seat);
    p.position.set(xs[i], -11.0, zs[i]);
    p.rotation.y = (zs[i] > 0 ? Math.PI : 0) + (i === 4 ? -Math.PI * 0.35 : 0);
    cabinGroup.add(p);
  }

  // 5 Co-Bonded Carbon-Fiber Layers (L1 innermost -> L5 outermost)
  // Split into 240-deg mainArc + 120-deg camera-facing cutArc so Beat 3 & Beats 9-10 peel open cleanly!
  const layers = [];
  const mainThetaStart = DIM.CUT_THETA0 + DIM.CUT_ARC;
  const mainThetaLen = Math.PI * 2 - DIM.CUT_ARC;

  for (let i = 0; i < 5; i++) {
    const rIn = DIM.R_IN + i * DIM.LAYER_T;
    const rOut = rIn + DIM.LAYER_T - 0.04; // hair-thin crisp visual layer seam
    const lGrp = new THREE.Group();

    const mainGeo = hollowArcTube(rIn, rOut, DIM.CYL_LEN, mainThetaStart, mainThetaLen, 32, 3);
    const mainMesh = new THREE.Mesh(mainGeo, [mats.carbonLayers[i], mats.cutFaceMat]);
    if (i === 0 || i === 4) shadowy(mainMesh);

    const cutGeo = hollowArcTube(rIn, rOut, DIM.CYL_LEN, DIM.CUT_THETA0, DIM.CUT_ARC, 18, 3);
    const cutMesh = new THREE.Mesh(cutGeo, [mats.carbonCutaway[i], mats.cutFaceMat]);
    if (i === 4) shadowy(cutMesh);

    const rearLen = DIM.CYL_LEN - DIM.CUTOFF_LEN;
    const rearGeo = hollowArcTube(rIn, rOut, rearLen, DIM.CUT_THETA0, DIM.CUT_ARC, 18, 3);
    const rearCutMesh = new THREE.Mesh(rearGeo, [mats.carbonCutaway[i], mats.cutFaceMat]);
    rearCutMesh.position.x = -DIM.CUTOFF_LEN * 0.5;
    rearCutMesh.visible = false;

    lGrp.add(mainMesh, cutMesh, rearCutMesh);
    group.add(lGrp);
    layers.push({ group: lGrp, mainMesh, cutMesh, rearCutMesh, rIn, rOut, rMid: (rIn + rOut) * 0.5 });
  }

  // 4 thin interlaminar stress rings highlighted during 4,800 psi fatigue & Layer 1 thermal macro
  const seamRings = [];
  for (let i = 0; i < 4; i++) {
    const rSeam = DIM.R_IN + (i + 1) * DIM.LAYER_T;
    const sGeo = hollowArcTube(rSeam - 0.25, rSeam + 0.25, DIM.CYL_LEN + 0.2, mainThetaStart - 0.02, mainThetaLen + 0.04, 44, 4);
    const sMesh = new THREE.Mesh(sGeo, [mats.stressRing, mats.stressRing]);
    group.add(sMesh);
    seamRings.push(sMesh);
  }

  group.add(fwdDome, fwdRing, aftRing, aftDome, cabinGroup);
  return { group, fwdDome, fwdRing, aftRing, aftDome, cabinGroup, layers, seamRings };
}

// ---------------------------------------------------------------------------
// 3. Unbranded Composite Airliner Barrel + 28 Outward Tension Vectors
// ---------------------------------------------------------------------------
export function buildAirlinerBarrel(mats) {
  const group = new THREE.Group();
  const rOut = DIM.AIR_R_OUT;
  const rIn = rOut - 3.6;
  const len = DIM.AIR_LEN;

  // Outer fuselage barrel with upper-front viewing window cut cleanly along top-front arc
  const skinGeo = hollowArcTube(rIn, rOut, len, 0.45, Math.PI * 2 - 0.92, 52, 8);
  const skin = shadowy(new THREE.Mesh(skinGeo, [mats.airlinerSkin, mats.airlinerFrame]));
  group.add(skin);

  // 7 internal circumferential C-frames showing aerospace hoop-frame structure
  const frameGeo = hollowArcTube(rIn - 6.0, rIn + 0.1, 3.4, 0, Math.PI * 2, 48, 1);
  for (let i = 0; i < 7; i++) {
    const fx = -len * 0.44 + (i / 6) * len * 0.88;
    const f = shadowy(new THREE.Mesh(frameGeo, [mats.airlinerFrame, mats.airlinerFrame]));
    f.position.x = fx;
    group.add(f);
  }

  // Longitudinal stringers along the inner circumference
  const strGeo = new THREE.BoxGeometry(len - 8, 2.6, 2.6);
  for (let i = 0; i < 12; i++) {
    const th = 0.65 + (i / 11) * (Math.PI * 2 - 1.3);
    const s = shadowy(new THREE.Mesh(strGeo, mats.airlinerFrame));
    s.position.set(0, (rIn - 2.0) * Math.sin(th), (rIn - 2.0) * Math.cos(th));
    s.rotation.x = -th;
    group.add(s);
  }

  // Cabin floor deck inside airliner barrel
  const floorBeam = shadowy(new THREE.Mesh(new THREE.BoxGeometry(len - 4, 4.0, rIn * 1.65), mats.deckRail));
  floorBeam.position.set(0, -34, 0);
  group.add(floorBeam);

  // 5 bright cyan circumferential hoop-tension bands around the composite skin
  const hoopGeo = hollowArcTube(rOut + 0.3, rOut + 1.4, 3.0, 0.45, Math.PI * 2 - 0.92, 48, 1);
  for (let i = 0; i < 5; i++) {
    const hx = -len * 0.36 + (i / 4) * len * 0.72;
    const h = new THREE.Mesh(hoopGeo, [mats.airlinerHoopGlow, mats.airlinerHoopGlow]);
    h.position.x = hx;
    group.add(h);
  }

  // 28 outward radial cyan tension arrows around the barrel (4 axial rings x 7 angles)
  const arrows = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let ix = 0; ix < 4; ix++) {
    const ax = -len * 0.34 + (ix / 3) * len * 0.68;
    for (let ia = 0; ia < 7; ia++) {
      const th = -0.3 + (ia / 7) * Math.PI * 2;
      const dirOut = new THREE.Vector3(0, Math.sin(th), Math.cos(th)).normalize();
      const arr = createArrowMesh(mats.vecCyan, 24, 1.5, 10, 4.4);
      arr.quaternion.setFromUnitVectors(up, dirOut);
      group.add(arr);
      arrows.push({ mesh: arr, ax, dirOut, phase: (ix * 0.25 + ia * 0.14) % 1 });
    }
  }

  return { group, arrows };
}

// ---------------------------------------------------------------------------
// 4. 4,800 PSI Inward Hydrostatic Compression Vector Field (32 Arrows + Rings)
// ---------------------------------------------------------------------------
export function buildCompressionField(mats) {
  const group = new THREE.Group();
  const arrows = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (let ix = 0; ix < 4; ix++) {
    const ax = -90 + (ix / 3) * 180;
    for (let ia = 0; ia < 8; ia++) {
      const th = (ia / 8) * Math.PI * 2 + ix * 0.2;
      const dirOut = new THREE.Vector3(0, Math.sin(th), Math.cos(th)).normalize();
      const dirIn = dirOut.clone().negate();
      const arr = createArrowMesh(mats.vecCrimson, 28, 1.7, 11, 5.0);
      arr.quaternion.setFromUnitVectors(up, dirIn);
      group.add(arr);
      arrows.push({ mesh: arr, ax, dirOut, phase: (ix * 0.25 + ia * 0.125) % 1 });
    }
  }

  const rings = [];
  const ringGeo = new THREE.TorusGeometry(DIM.R_OUT + 10.0, 1.2, 12, 64);
  ringGeo.rotateY(Math.PI * 0.5);
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(ringGeo, mats.vecCrimson);
    m.position.x = -65 + i * 65;
    group.add(m);
    rings.push(m);
  }

  return { group, arrows, rings };
}

// ---------------------------------------------------------------------------
// 5. Open Architectural Studio Autoclave Chamber Rig
// ---------------------------------------------------------------------------
export function buildAutoclaveRig(mats) {
  const group = new THREE.Group();

  // 4 machined steel chamber bulkheads framing the cylinder coaxially
  const frameGeo = hollowArcTube(86.0, 99.0, 10.0, 0.35, Math.PI * 2 - 0.70, 56, 2);
  for (const fx of [-130, -45, 45, 130]) {
    const fr = shadowy(new THREE.Mesh(frameGeo, [mats.autoclaveSteel, mats.titaniumRing]));
    fr.position.x = fx;
    group.add(fr);
  }

  // 6 longitudinal support rails + interior infrared heater bars
  const railGeo = new THREE.CylinderGeometry(2.6, 2.6, 284.0, 12);
  railGeo.rotateZ(Math.PI * 0.5);
  const coilGeo = new THREE.CylinderGeometry(1.5, 1.5, 258.0, 12);
  coilGeo.rotateZ(Math.PI * 0.5);

  for (let i = 0; i < 6; i++) {
    const th = 0.55 + (i / 5) * (Math.PI * 2 - 1.10);
    const sy = Math.sin(th), cz = Math.cos(th);
    const rail = shadowy(new THREE.Mesh(railGeo, mats.autoclaveSteel));
    rail.position.set(0, 92.0 * sy, 92.0 * cz);
    group.add(rail);

    const coil = new THREE.Mesh(coilGeo, mats.autoclaveCoil);
    coil.position.set(0, 82.0 * sy, 82.0 * cz);
    group.add(coil);
  }

  // Moving thermal heat-scan ring sweeping axially along the layup during cures
  const scanRingGeo = hollowArcTube(73.5, 76.5, 5.0, 0, Math.PI * 2, 56, 1);
  const scanRing = new THREE.Mesh(scanRingGeo, [mats.autoclaveScan, mats.autoclaveScan]);
  group.add(scanRing);

  return { group, scanRing };
}

// ---------------------------------------------------------------------------
// 6. Sliced 120-deg 5-Layer Manufacturing Cutoff + 4 Inter-Layer Seam Anomaly Plates
// ---------------------------------------------------------------------------
export function buildCutoffSpecimen(mats) {
  const group = new THREE.Group();
  const arcCenter = Math.PI * 0.5; // centered upward (+Y) when standing upright
  const th0 = arcCenter - DIM.CUTOFF_ARC * 0.5;

  const pivot = new THREE.Group();
  const layers = [];
  for (let i = 0; i < 5; i++) {
    const rIn = DIM.R_IN + i * DIM.LAYER_T;
    const rOut = rIn + DIM.LAYER_T - 0.05;
    const g = hollowArcTube(rIn, rOut, DIM.CUTOFF_LEN, th0, DIM.CUTOFF_ARC, 36, 6);
    const m = shadowy(new THREE.Mesh(g, [mats.cutoffLayers[i], mats.cutFaceMat]));
    pivot.add(m);
    layers.push({ mesh: m, rIn, rOut });
  }

  // 4 glowing seam anomaly sheets nestled at the 4 co-bonded boundaries
  const seams = [];
  for (let i = 0; i < 4; i++) {
    const rSeam = DIM.R_IN + (i + 1) * DIM.LAYER_T;
    const sg = hollowArcTube(rSeam - 0.28, rSeam + 0.28, DIM.CUTOFF_LEN - 0.8, th0 + 0.02, DIM.CUTOFF_ARC - 0.04, 36, 4);
    const sm = new THREE.Mesh(sg, [mats.seamAnomalies[i], mats.seamAnomalies[i]]);
    pivot.add(sm);
    seams.push({ mesh: sm, rSeam });
  }

  group.add(pivot);

  // Diamond-saw cut plane disc used during Beat 11 slice reveal
  const sawGeo = new THREE.RingGeometry(DIM.R_IN - 4, DIM.R_OUT + 14, 56);
  sawGeo.rotateY(Math.PI * 0.5);
  const sawPlane = new THREE.Mesh(sawGeo, mats.sawPlane);
  group.add(sawPlane);

  return { group, pivot, layers, seams, sawPlane };
}
