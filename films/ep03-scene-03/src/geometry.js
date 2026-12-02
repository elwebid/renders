// Precision procedural 3D studio CAD model of a Boeing 737-9 Mid Exit Door (MED) Plug & Fuselage Bay.
// Schematic engineering reconstruction grounded in NTSB AIR-25-04 (1 world unit = 10 mm).
// Key refinements from visual style-frame inspection:
//   1. Subdivided triangle mesh BEFORE cylindrical barrel bending -> silky-smooth curved fuselage skin with ZERO diagonal streaks!
//   2. Interior frames & stringers strictly inboard of barrelX(y) -> ZERO ribs poking through exterior skin!
//   3. All 4 empty crimson bolt holes clearly exposed above/below the plug rim (B1/B2 at Y=+61, B3/B4 at Y=-60.5),
//      visible from BOTH inboard macro AND exterior/oblique ending shots!
//   4. High-contrast forged dark-steel fuselage stop pads vs brushed-silver plug stop fittings staggered cleanly
//      so the vertical lip overlap & clearance reads unmistakably in oblique profile!
import * as THREE from 'three';

export const DIM = {
  R: 250,           // Gentle cylindrical barrel radius for smooth studio packshot curvature
  holeW: 62.0,      // Z width of fuselage cutout
  holeH: 116.0,     // Y height of fuselage cutout
  plugSkinW: 61.2,  // Flush outer skin panel width
  plugSkinH: 115.2, // Flush outer skin panel height
  plugSpanW: 69.6,  // Outer span across the 12 plug stop fittings (visibly wider than 62.0 hole!)
  // 12 Stop pads (6 forward at +Z, 6 aft at -Z): pitch 17.6, pad height 7.6, clear vertical gap 10.0!
  padYs: [-44.0, -26.4, -8.8, 8.8, 26.4, 44.0],
  padH: 7.6,
  fitH: 7.4,        // Fits cleanly inside 10.0 gap once lifted +8.8 along +Y!
  lipClearY: 7.55,  // Exact +Y lift where plug fitting bottom edge clears fuselage stop pad top lip!
  // 4 Retention Bolt Bore coordinates — clearly exposed proud of the door perimeter on top & bottom brackets!
  bolts: [
    { id: 'B1', name: 'FWD UPPER GUIDE-TRACK', pos: [-9.2,  62.5,  24.5], upper: true },
    { id: 'B2', name: 'AFT UPPER GUIDE-TRACK', pos: [-9.2,  62.5, -24.5], upper: true },
    { id: 'B3', name: 'FWD LOWER ARRESTOR',    pos: [-9.2, -62.0,  21.0], upper: false },
    { id: 'B4', name: 'AFT LOWER ARRESTOR',    pos: [-9.2, -62.0, -21.0], upper: false },
  ],
};

// Smooth barrel curvature offset: 0 at y=0, curves gently inboard (-X) as |y| increases
export const barrelX = y => -(DIM.R - Math.sqrt(Math.max(400, DIM.R * DIM.R - y * y)));

const shadow = m => { m.castShadow = true; m.receiveShadow = true; return m; };

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const hw = w / 2, hh = h / 2;
  r = Math.min(r, hw - 0.1, hh - 0.1);
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.absarc(hw - r, -hh + r, r, -Math.PI / 2, 0, false);
  s.lineTo(hw, hh - r);
  s.absarc(hw - r, hh - r, r, 0, Math.PI / 2, false);
  s.lineTo(-hw + r, hh);
  s.absarc(-hw + r, hh - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-hw, -hh + r);
  s.absarc(-hw + r, -hh + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

function addRoundedHole(shape, cx, cy, w, h, r) {
  const p = new THREE.Path();
  const hw = w / 2, hh = h / 2;
  r = Math.min(r, hw - 0.05, hh - 0.05);
  p.moveTo(cx - hw + r, cy - hh);
  p.lineTo(cx + hw - r, cy - hh);
  p.absarc(cx + hw - r, cy - hh + r, r, -Math.PI / 2, 0, false);
  p.lineTo(cx + hw, cy + hh - r);
  p.absarc(cx + hw - r, cy + hh - r, r, 0, Math.PI / 2, false);
  p.lineTo(cx - hw + r, cy + hh);
  p.absarc(cx - hw + r, cy + hh - r, r, Math.PI / 2, Math.PI, false);
  p.lineTo(cx - hw, cy - hh + r);
  p.absarc(cx - hw + r, cy - hh + r, r, Math.PI, Math.PI * 1.5, false);
  shape.holes.push(p);
}

function addOvalHole(shape, cx, cy, rx, ry, segs = 28) {
  const p = new THREE.Path();
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
    if (i === 0) p.moveTo(x, y); else p.lineTo(x, y);
  }
  shape.holes.push(p);
}

// Uniform 4-way midpoint subdivision: every shared edge splits at the exact same midpoint on BOTH adjacent triangles,
// guaranteeing 100% WATERTIGHT curvature with ZERO T-junction hairline cracks and ZERO diagonal shading streaks!
function subdivideWatertight(geo, passes = 2) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  let pos = Array.from(g.attributes.position.array);
  let uv  = g.attributes.uv ? Array.from(g.attributes.uv.array) : null;

  for (let p = 0; p < passes; p++) {
    const triCount = pos.length / 9;
    const nPos = new Array(triCount * 36);
    const nUv  = uv ? new Array(triCount * 24) : null;
    let pi = 0, ui = 0;
    for (let t = 0; t < triCount; t++) {
      const i0 = t * 9, i1 = i0 + 3, i2 = i0 + 6;
      const ax = pos[i0], ay = pos[i0 + 1], az = pos[i0 + 2];
      const bx = pos[i1], by = pos[i1 + 1], bz = pos[i1 + 2];
      const cx = pos[i2], cy = pos[i2 + 1], cz = pos[i2 + 2];
      const abx = (ax + bx) * 0.5, aby = (ay + by) * 0.5, abz = (az + bz) * 0.5;
      const bcx = (bx + cx) * 0.5, bcy = (by + cy) * 0.5, bcz = (bz + cz) * 0.5;
      const cax = (cx + ax) * 0.5, cay = (cy + ay) * 0.5, caz = (cz + az) * 0.5;
      // 4 congruent sub-triangles
      nPos[pi++]=ax;  nPos[pi++]=ay;  nPos[pi++]=az;  nPos[pi++]=abx; nPos[pi++]=aby; nPos[pi++]=abz; nPos[pi++]=cax; nPos[pi++]=cay; nPos[pi++]=caz;
      nPos[pi++]=abx; nPos[pi++]=aby; nPos[pi++]=abz; nPos[pi++]=bx;  nPos[pi++]=by;  nPos[pi++]=bz;  nPos[pi++]=bcx; nPos[pi++]=bcy; nPos[pi++]=bcz;
      nPos[pi++]=cax; nPos[pi++]=cay; nPos[pi++]=caz; nPos[pi++]=bcx; nPos[pi++]=bcy; nPos[pi++]=bcz; nPos[pi++]=cx;  nPos[pi++]=cy;  nPos[pi++]=cz;
      nPos[pi++]=abx; nPos[pi++]=aby; nPos[pi++]=abz; nPos[pi++]=bcx; nPos[pi++]=bcy; nPos[pi++]=bcz; nPos[pi++]=cax; nPos[pi++]=cay; nPos[pi++]=caz;
      if (uv) {
        const u0 = t * 6;
        const ua = uv[u0], va = uv[u0 + 1], ub = uv[u0 + 2], vb = uv[u0 + 3], uc = uv[u0 + 4], vc = uv[u0 + 5];
        const uab = (ua + ub) * 0.5, vab = (va + vb) * 0.5;
        const ubc = (ub + uc) * 0.5, vbc = (vb + vc) * 0.5;
        const uca = (uc + ua) * 0.5, vca = (vc + va) * 0.5;
        nUv[ui++]=ua;  nUv[ui++]=va;  nUv[ui++]=uab; nUv[ui++]=vab; nUv[ui++]=uca; nUv[ui++]=vca;
        nUv[ui++]=uab; nUv[ui++]=vab; nUv[ui++]=ub;  nUv[ui++]=vb;  nUv[ui++]=ubc; nUv[ui++]=vbc;
        nUv[ui++]=uca; nUv[ui++]=vca; nUv[ui++]=ubc; nUv[ui++]=vbc; nUv[ui++]=uc;  nUv[ui++]=vc;
        nUv[ui++]=uab; nUv[ui++]=vab; nUv[ui++]=ubc; nUv[ui++]=vbc; nUv[ui++]=uca; nUv[ui++]=vca;
      }
    }
    pos = nPos; uv = nUv;
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (uv) out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.computeVertexNormals();
  return out;
}

function fixNormals(geo) {
  const n = geo.attributes.normal;
  if (!n) return geo;
  for (let i = 0; i < n.count; i++) {
    const x = n.getX(i), y = n.getY(i), z = n.getZ(i);
    const len = Math.hypot(x, y, z);
    // !(len > 0.4) catches BOTH zero-length normals AND NaN/Infinity normals (NaN < 0.4 is false in JS!)
    if (!(len > 0.4 && Number.isFinite(len))) {
      n.setXYZ(i, 1, 0, 0);
    } else if (Math.abs(len - 1.0) > 1e-3) {
      n.setXYZ(i, x / len, y / len, z / len);
    }
  }
  n.needsUpdate = true;
  return geo;
}

// Extrude a YZ-plane shape along +X, normalizing UVs right-way-round for +X exterior viewing,
// applying watertight 4-way subdivision, bending along barrelX(y), and setting exact analytic cylindrical normals!
function extrudeYZ(shape, depth, { bevel = 0.22, bend = false, x0 = 0, uvScale = [176, 192] } = {}) {
  let g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 12,
  });
  g.rotateY(Math.PI / 2);
  g.translate(x0, 0, 0);

  // Non-degenerate UVs for BOTH front/back caps AND extruded X-thickness side walls (prevents bump-map tangent NaN/spikes!)
  const p0 = g.attributes.position;
  g.computeVertexNormals();
  const n0 = g.attributes.normal;
  const uvs = new Float32Array(p0.count * 2);
  for (let i = 0; i < p0.count; i++) {
    const x = p0.getX(i), y = p0.getY(i), z = p0.getZ(i);
    const nx = Math.abs(n0.getX(i));
    if (nx > 0.5) {
      uvs[i * 2]     = 1.0 - (z + uvScale[0] * 0.5) / uvScale[0];
      uvs[i * 2 + 1] = (y + uvScale[1] * 0.5) / uvScale[1];
    } else {
      uvs[i * 2]     = (x + 20.0) / 40.0;
      uvs[i * 2 + 1] = (y + z + uvScale[1] * 0.5) / uvScale[1];
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

  if (bend) {
    // 1-pass uniform 4-way watertight split + exact analytic cylindrical normals = silky smooth AND 4x faster!
    g = subdivideWatertight(g, 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      pos.setX(i, pos.getX(i) + barrelX(y));
    }
    g.computeVertexNormals();
    const nrm = g.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const nx = nrm.getX(i);
      if (Math.abs(nx) > 0.65) {
        const y = pos.getY(i);
        const s = nx >= 0 ? 1 : -1;
        const cx = Math.sqrt(Math.max(400, DIM.R * DIM.R - y * y)) / DIM.R;
        const cy = y / DIM.R;
        nrm.setXYZ(i, s * cx, s * cy, 0);
      }
    }
    nrm.needsUpdate = true;
  }
  return fixNormals(g);
}

// Machined aerospace bolt geometry (hex head + washer + shank + castle nut + cotter pin)
function buildBoltMesh(mat) {
  const grp = new THREE.Group();
  const head = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 1.8, 6), mat);
  head.rotation.z = Math.PI / 2; head.position.x = -3.8;
  const washer = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.85, 0.45, 24), mat);
  washer.rotation.z = Math.PI / 2; washer.position.x = -2.75;
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 7.2, 18), mat);
  shank.rotation.z = Math.PI / 2; shank.position.x = 0.8;
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 1.6, 6), mat);
  nut.rotation.z = Math.PI / 2; nut.position.x = 4.2;
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 4.4, 8), mat);
  pin.position.x = 4.45;
  grp.add(head, washer, shank, nut, pin);
  return grp;
}

function buildWindowBezel(y, z, x0, mats, bend = true) {
  const grp = new THREE.Group();
  const outer = roundedRectShape(11.6, 15.6, 5.2);
  addOvalHole(outer, 0, 0, 4.7, 6.6, 24);
  const frame = shadow(new THREE.Mesh(extrudeYZ(outer, 2.2, { bevel: 0.20, bend: false }), mats.aluminum));
  const paneShape = new THREE.Shape();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const px = Math.cos(a) * 4.75, py = Math.sin(a) * 6.65;
    if (i === 0) paneShape.moveTo(px, py); else paneShape.lineTo(px, py);
  }
  const pane = new THREE.Mesh(extrudeYZ(paneShape, 0.35, { bevel: 0 }), mats.glass);
  pane.position.x = 1.4;
  grp.add(frame, pane);
  grp.position.set(x0 + (bend ? barrelX(y) : 0), y, z);
  return grp;
}

// ==================== 1. FUSELAGE BAY & 12 MACHINED STEEL STOP PADS ====================
export function buildFuselage(mats) {
  const grp = new THREE.Group();
  const bayW = 176, bayH = 192;

  // Exterior smooth curved painted aluminum skin with MED cutout + 2 adjacent windows (ZERO diagonal streaks!)
  const skinShape = roundedRectShape(bayW, bayH, 3);
  addRoundedHole(skinShape, 0, 0, DIM.holeW, DIM.holeH, 7.5);
  addOvalHole(skinShape,  58, 12, 4.8, 6.7, 24);
  addOvalHole(skinShape, -58, 12, 4.8, 6.7, 24);
  const skinMesh = shadow(new THREE.Mesh(extrudeYZ(skinShape, 1.5, { bevel: 0.16, bend: true, x0: 1.8 }), mats.skin));
  grp.add(skinMesh);

  // Inner olive zinc-chromate fuselage liner strictly inboard of exterior skin (no bevel needed)
  const linerMesh = shadow(new THREE.Mesh(extrudeYZ(skinShape, 1.0, { bevel: 0, bend: true, x0: 0.6 }), mats.primer));
  grp.add(linerMesh);

  // Adjacent passenger windows fore (Row 25) and aft (Row 27)
  grp.add(buildWindowBezel(12,  58, 0.2, mats, true));
  grp.add(buildWindowBezel(12, -58, 0.2, mats, true));

  // CNC-machined 7075-T6 structural door surround frame ringing the 62x116 cutout (follows barrel bend smoothly!)
  const surShape = roundedRectShape(DIM.holeW + 14.0, DIM.holeH + 14.0, 10.0);
  addRoundedHole(surShape, 0, 0, DIM.holeW, DIM.holeH, 7.5);
  const surround = shadow(new THREE.Mesh(extrudeYZ(surShape, 4.8, { bevel: 0.28, bend: true, x0: -3.2 }), mats.aluminum));
  grp.add(surround);

  // Outer primed doubler collar around surround
  const lipShape = roundedRectShape(DIM.holeW + 20.0, DIM.holeH + 20.0, 11.5);
  addRoundedHole(lipShape, 0, 0, DIM.holeW + 10.0, DIM.holeH + 10.0, 9.2);
  const lipMesh = shadow(new THREE.Mesh(extrudeYZ(lipShape, 1.8, { bevel: 0.18, bend: true, x0: -2.0 }), mats.primer));
  grp.add(lipMesh);

  // Circumferential C-channel fuselage frames strictly INBOARD of linerMesh (no duplicate start point!)
  for (const zf of [-78, -45, 45, 78]) {
    const fPts = [];
    for (let i = 0; i <= 32; i++) {
      const y = -92 + (184 * i) / 32;
      fPts.push([barrelX(y) - 0.5, y]);
    }
    const fShape = new THREE.Shape();
    fShape.moveTo(fPts[0][0], fPts[0][1]);
    for (let i = 1; i < fPts.length; i++) fShape.lineTo(fPts[i][0], fPts[i][1]);
    for (let i = fPts.length - 1; i >= 0; i--) fShape.lineTo(fPts[i][0] - 7.8, fPts[i][1]);
    fShape.closePath();
    const fg = fixNormals(new THREE.ExtrudeGeometry(fShape, { depth: 2.2, bevelEnabled: false }));
    fg.translate(0, 0, zf - 1.1);
    grp.add(shadow(new THREE.Mesh(fg, mats.primer)));
  }

  // Longitudinal Z-stringers strictly INBOARD (x_center = barrelX(y) - 3.6 -> completely inside the hull!)
  for (const ys of [-82, -70, 70, 82]) {
    const bx = barrelX(ys);
    const st = shadow(new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.2, bayW - 8), mats.aluminumDark));
    st.position.set(bx - 3.6, ys, 0);
    grp.add(st);
  }
  for (const ys of [-46, -24, 0, 26, 46]) {
    const bx = barrelX(ys);
    for (const side of [-1, 1]) {
      const st = shadow(new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.0, 44), mats.aluminumDark));
      st.position.set(bx - 3.4, ys, side * 64);
      grp.add(st);
    }
  }

  // -------- 12 MACHINED FORGED-STEEL STOP PADS (6 FWD at +Z, 6 AFT at -Z) --------
  // High-contrast dark forged steel body protruding slightly wider in Z (+28.6 -> +35.6) so BOTH stationary
  // fuselage pad AND climbing silver plug fitting read side-by-side in oblique profile!
  const stopPadAnchors = [];
  for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
    const sgn = sideIdx === 0 ? 1 : -1;
    for (let i = 0; i < 6; i++) {
      const idx = sideIdx * 6 + i;
      const y = DIM.padYs[i];
      const padGrp = new THREE.Group();
      padGrp.position.set(0, y, sgn * 32.0);

      // Dark forged steel stop block (X: -3.8 -> +1.6; Z spans 28.4 -> 35.6)
      const block = shadow(new THREE.Mesh(new THREE.BoxGeometry(5.4, DIM.padH, 7.0), mats.padSteel));
      block.position.set(-1.1, 0, 0);
      padGrp.add(block);

      // Machined flange shoulder bolted onto surround
      const flange = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.2, DIM.padH + 2.6, 3.0), mats.steelDark));
      flange.position.set(-2.5, 0, sgn * 3.8);
      padGrp.add(flange);

      // Twin brass mounting bolts
      for (const by of [-2.8, 2.8]) {
        const mb = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.4, 6), mats.brass);
        mb.rotation.z = Math.PI / 2;
        mb.position.set(-3.7, by, sgn * 3.8);
        padGrp.add(mb);
      }

      // Emissive contact face strip (on -X bearing face facing the plug stop fitting!)
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.55, DIM.padH - 0.8, 6.8), mats.stopPadGlows[idx]);
      strip.position.set(-3.84, 0, 0);
      padGrp.add(strip);

      // Crisp upper-lip bevel indicator strip across the exact top lip edge of every stop pad!
      const lipBar = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.52, 7.2), mats.stopPadGlows[idx]);
      lipBar.position.set(-1.1, DIM.padH / 2 - 0.1, 0);
      padGrp.add(lipBar);

      grp.add(padGrp);
      stopPadAnchors.push(new THREE.Vector3(-3.8, y, sgn * 32.0));
    }
  }

  // -------- 2 UPPER GUIDE TRACKS & 2 LOWER ARRESTOR BRACKETS (4 EXPOSED CRIMSON EMPTY BORES!) --------
  // Positioned cleanly ABOVE (Y = +62.5) and BELOW (Y = -62.0) the plug box rim at X = -9.2 so they are
  // 100% unobstructed in macro AND visible from both interior & exterior studio angles!
  const boltAnchors = [];
  for (let i = 0; i < 4; i++) {
    const b = DIM.bolts[i];
    const [bx, by, bz] = b.pos;
    const boss = new THREE.Group();
    boss.position.set(bx, by, bz);

    if (b.upper) {
      // Forged steel vertical guide-track U-channel strictly INBOARD of exterior curved skin (never pokes outside!)
      const back = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.4, 14.0, 9.0), mats.steelDark));
      back.position.set(0.2, 0.5, 0);
      const sideL = shadow(new THREE.Mesh(new THREE.BoxGeometry(3.8, 14.0, 1.5), mats.padSteel));
      sideL.position.set(-0.6, 0.5, 3.8);
      const sideR = shadow(new THREE.Mesh(new THREE.BoxGeometry(3.8, 14.0, 1.5), mats.padSteel));
      sideR.position.set(-0.6, 0.5, -3.8);
      // Exposed inboard retention flange with drilled bolt bore proud at X = -1.2
      const ear = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.4, 9.0, 9.4), mats.aluminum));
      ear.position.set(-1.2, 0, 0);
      boss.add(back, sideL, sideR, ear);
    } else {
      // Forged lower arrestor hinge clevis bracket strictly INBOARD of exterior curved skin
      const base = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.6, 9.6, 11.2), mats.steelDark));
      base.position.set(0.2, -1.0, 0);
      const cheek1 = shadow(new THREE.Mesh(new THREE.BoxGeometry(3.8, 9.2, 1.8), mats.padSteel));
      cheek1.position.set(-0.6, 0, 3.8);
      const cheek2 = shadow(new THREE.Mesh(new THREE.BoxGeometry(3.8, 9.2, 1.8), mats.padSteel));
      cheek2.position.set(-0.6, 0, -3.8);
      const collar = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.4, 9.0, 9.8), mats.aluminum));
      collar.position.set(-1.2, 0, 0);
      boss.add(base, cheek1, cheek2, collar);
    }

    // Bold precision empty retention bolt bore: deep dark hole + intact olive primer collar + vivid crimson bevel rings
    const boreHole = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, 3.6, 28), mats.boreInterior);
    boreHole.rotation.z = Math.PI / 2;
    boreHole.position.x = -1.2;

    const intactPrimer = new THREE.Mesh(new THREE.RingGeometry(1.65, 2.55, 32), mats.primerRing);
    intactPrimer.rotation.y = -Math.PI / 2;
    intactPrimer.position.x = -2.44;

    const crimsonIn = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.56, 16, 36), mats.boltBoreRings[i]);
    crimsonIn.rotation.y = Math.PI / 2;
    crimsonIn.position.x = -2.56;

    const outerHalo = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.18, 10, 36), mats.boltBoreRings[i]);
    outerHalo.rotation.y = Math.PI / 2;
    outerHalo.position.x = -2.62;

    // Inner doorway-lintel crimson indicator visible ONLY once the plug blasts off (sits inside opening at Y = +-55.5!)
    const lintelSign = b.upper ? -6.8 : 6.2;
    const crimsonLint = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.46, 14, 32), mats.boltBoreRings[i]);
    crimsonLint.rotation.y = Math.PI / 2;
    crimsonLint.position.set(4.6, lintelSign, 0);
    const lintBlock = shadow(new THREE.Mesh(new THREE.BoxGeometry(3.2, 5.2, 5.6), mats.padSteel));
    lintBlock.position.set(2.8, lintelSign, 0);

    boss.add(boreHole, intactPrimer, crimsonIn, outerHalo, lintBlock, crimsonLint);
    grp.add(boss);
    boltAnchors.push(new THREE.Vector3(bx - 2.6, by, bz));
  }

  return { group: grp, stopPadAnchors, boltAnchors };
}

// ==================== 2. 63-LB MED PLUG ASSEMBLY (WIDER THAN THE HOLE!) ====================
export function buildPlug(mats) {
  const grp = new THREE.Group();

  // Smooth subdivided curved exterior painted aluminum skin panel (with Row 26 oval window)
  const extShape = roundedRectShape(DIM.plugSkinW, DIM.plugSkinH, 7.0);
  addOvalHole(extShape, 0, 12, 4.8, 6.7, 24);
  const extSkin = shadow(new THREE.Mesh(extrudeYZ(extShape, 1.5, { bevel: 0.16, bend: true, x0: 1.8, uvScale: [62, 116] }), mats.plugSkin));
  grp.add(extSkin);

  // Row 26 oval window integrated cleanly into the MED plug
  grp.add(buildWindowBezel(12, 0, 0.2, mats, true));

  // Inner olive zinc-chromate structural backing web (curved to stay strictly inboard of extSkin!)
  const webShape = roundedRectShape(DIM.plugSkinW - 1.4, DIM.plugSkinH - 1.4, 6.5);
  addOvalHole(webShape, 0, 12, 5.2, 7.1, 24);
  const webMesh = shadow(new THREE.Mesh(extrudeYZ(webShape, 1.2, { bevel: 0.1, bend: true, x0: -0.6, uvScale: [62, 116] }), mats.primer));
  grp.add(webMesh);

  // Heavy machined 7075 perimeter structural box frame (inboard at X: -9.4 -> -3.8)
  const boxShape = roundedRectShape(DIM.plugSkinW + 2.4, DIM.plugSkinH + 2.4, 7.6);
  addRoundedHole(boxShape, 0, 0, DIM.plugSkinW - 7.6, DIM.plugSkinH - 7.6, 4.8);
  const boxFrame = shadow(new THREE.Mesh(extrudeYZ(boxShape, 5.6, { bevel: 0.24, bend: false, x0: -9.4 }), mats.aluminum));
  grp.add(boxFrame);

  // Dark EPDM perimeter pressure seal around outer plug rim
  const sealShape = roundedRectShape(DIM.plugSkinW + 3.4, DIM.plugSkinH + 3.4, 8.0);
  addRoundedHole(sealShape, 0, 0, DIM.plugSkinW + 1.2, DIM.plugSkinH + 1.2, 7.2);
  const seal = shadow(new THREE.Mesh(extrudeYZ(sealShape, 1.4, { bevel: 0.20, bend: true, x0: -2.0 }), mats.rubber));
  grp.add(seal);

  // 5 Horizontal machined structural cross-beams + shear webs
  for (const yh of [-44.0, -26.4, -8.8, 28.0, 44.0]) {
    const beam = shadow(new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.0, DIM.plugSkinW - 8.2), mats.aluminum));
    beam.position.set(-6.4, yh, 0);
    grp.add(beam);
    const shear = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.0, DIM.plugSkinW - 9.0), mats.primer));
    shear.position.set(-9.1, yh, 0);
    grp.add(shear);
  }
  // Vertical twin stiffener ribs framing the Row 26 window box
  for (const zv of [-12.5, 12.5]) {
    const rib = shadow(new THREE.Mesh(new THREE.BoxGeometry(5.4, DIM.plugSkinH - 8.4, 2.4), mats.aluminumDark));
    rib.position.set(-6.2, 0, zv);
    grp.add(rib);
  }

  // -------- 12 MATCHING MACHINED STEEL STOP FITTINGS ON PLUG PERIMETER --------
  // Brighter brushed stainless-titanium lugs (X: -8.6 -> -3.95, Z: +-29.0 -> +-34.4)
  // engaging flush against the dark-forged fuselage stop pads (X: -3.8 -> +1.6, Z: +-28.4 -> +-35.6)!
  const plugFitAnchors = [];
  for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
    const sgn = sideIdx === 0 ? 1 : -1;
    for (let i = 0; i < 6; i++) {
      const y = DIM.padYs[i];
      const fit = new THREE.Group();
      fit.position.set(0, y, sgn * 31.7);

      const lug = shadow(new THREE.Mesh(new THREE.BoxGeometry(4.6, DIM.fitH, 5.4), mats.fitSteel));
      lug.position.set(-6.25, 0, 0);
      fit.add(lug);

      // Dark machined recess stripe on the lug edge for razor-crisp mechanical readability
      const groove = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.8, 5.5), mats.steelDark);
      groove.position.set(-6.25, 0, 0);
      fit.add(groove);

      const gus = shadow(new THREE.Mesh(new THREE.BoxGeometry(3.6, DIM.fitH - 2.0, 2.6), mats.steelDark));
      gus.position.set(-7.6, 0, -sgn * 3.0);
      fit.add(gus);

      for (const by of [-2.0, 2.0]) {
        const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.0, 6), mats.brass);
        tb.rotation.z = Math.PI / 2;
        tb.position.set(-8.65, by, -sgn * 1.1);
        fit.add(tb);
      }

      grp.add(fit);
      plugFitAnchors.push(new THREE.Vector3(-6.3, y, sgn * 34.4));
    }
  }

  // -------- 2 UPPER GUIDE ROLLERS & 2 LOWER ARRESTOR HINGE ARMS (ON PLUG) --------
  for (const b of DIM.bolts) {
    const [bx, by, bz] = b.pos;
    if (b.upper) {
      const arm = shadow(new THREE.Mesh(new THREE.BoxGeometry(3.2, 8.0, 4.8), mats.steelDark));
      arm.position.set(bx + 2.8, by - 4.5, bz);
      const roller = shadow(new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 3.4, 20), mats.fitSteel));
      roller.rotation.x = Math.PI / 2;
      roller.position.set(bx + 2.8, by, bz);
      grp.add(arm, roller);
    } else {
      const arm = shadow(new THREE.Mesh(new THREE.BoxGeometry(3.4, 8.4, 5.2), mats.steelDark));
      arm.position.set(bx + 2.8, by + 4.4, bz);
      const pin = shadow(new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 6.0, 18), mats.fitSteel));
      pin.rotation.x = Math.PI / 2;
      pin.position.set(bx + 2.8, by, bz);
      grp.add(arm, pin);
    }
  }

  // -------- 4 ANIMATED GHOST RETENTION BOLTS (aligned directly coaxially with exposed bores!) --------
  const ghostBolts = [];
  for (let i = 0; i < 4; i++) {
    const b = DIM.bolts[i];
    const bm = buildBoltMesh(mats.ghostBolt);
    bm.position.set(b.pos[0] - 1.4, b.pos[1], b.pos[2]);
    bm.visible = false;
    grp.add(bm);
    ghostBolts.push(bm);
  }

  return { group: grp, plugFitAnchors, ghostBolts };
}

// ==================== 3. ACTIVE EMERGENCY EXIT DOOR (BEAT 1 COMPARISON) ====================
export function buildActiveDoor(mats) {
  const grp = new THREE.Group();

  // Smooth subdivided curved exterior skin with orange dashed Active Exit technical markings
  const extShape = roundedRectShape(DIM.plugSkinW, DIM.plugSkinH, 7.0);
  addOvalHole(extShape, 0, 26, 3.8, 5.2, 20);
  const skin = shadow(new THREE.Mesh(extrudeYZ(extShape, 2.0, { bevel: 0.24, bend: true, x0: 1.8, uvScale: [62, 116] }), mats.activeSkin));
  grp.add(skin);

  // Exterior flush release handle recess (sits cleanly on exterior curved face at y=-12)
  const hx = barrelX(-12) + 3.6;
  const handleRecess = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.2, 12.6, 9.2), mats.activeBustle));
  handleRecess.position.set(hx, -12, 0);
  const handleLever = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.4, 8.8, 2.2), mats.activeAccent));
  handleLever.position.set(hx + 0.5, -12, 1.2);
  grp.add(handleRecess, handleLever);

  // Interior evacuation slide bustle pack strictly INBOARD (x0 = -16.5 -> -5.5 -> NEVER pokes through exterior skin!)
  const bustleShape = roundedRectShape(DIM.plugSkinW - 12, 36, 6);
  const bustle = shadow(new THREE.Mesh(extrudeYZ(bustleShape, 10.5, { bevel: 1.0, bend: false, x0: -16.5 }), mats.activeBustle));
  bustle.position.set(0, -30, 0);
  grp.add(bustle);

  // Interior emergency hinge arm & release bar strictly inboard
  const hingeArm = shadow(new THREE.Mesh(new THREE.BoxGeometry(5.5, 4.2, 30), mats.aluminum));
  hingeArm.position.set(-7.5, 6, 15);
  const intHandle = shadow(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 16, 14), mats.activeAccent));
  intHandle.position.set(-8.5, 10, -14);
  grp.add(hingeArm, intHandle);

  return grp;
}

// ==================== 4. QUILTED THERMAL-ACOUSTIC BLANKET (BEAT 2) ====================
export function buildInsulation(mats) {
  const grp = new THREE.Group();
  const s = roundedRectShape(74, 124, 5);
  addOvalHole(s, 0, 12, 6.0, 8.0, 24);
  const blanket = shadow(new THREE.Mesh(extrudeYZ(s, 2.6, { bevel: 0.55, bend: true, x0: -13.0, uvScale: [74, 124] }), mats.foil));
  grp.add(blanket);
  return grp;
}

// ==================== 5. ROW 26 CABIN SIDEWALL & SEAT 26A CONTEXT (BEAT 2) ====================
export function buildCabinWall(mats) {
  const grp = new THREE.Group();

  // Molded composite passenger sidewall panel (Row 26)
  const wallShape = roundedRectShape(114, 142, 5);
  addOvalHole(wallShape, 0, 12, 5.4, 7.4, 24);
  addOvalHole(wallShape, 58, 12, 5.4, 7.4, 24);
  const wall = shadow(new THREE.Mesh(extrudeYZ(wallShape, 2.8, { bevel: 0.42, bend: true, x0: -19.2, uvScale: [114, 142] }), mats.cabinWall));
  grp.add(wall);

  // Sculpted oval window reveal & pull shade at Row 26
  const revealShape = roundedRectShape(14.5, 19.0, 6.5);
  addOvalHole(revealShape, 0, 0, 5.3, 7.3, 24);
  const revealMesh = shadow(new THREE.Mesh(extrudeYZ(revealShape, 3.8, { bevel: 0.38 }), mats.cabinWall));
  revealMesh.position.set(-20.0, 12, 0);
  const shade = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.8, 5.0, 10.6), mats.cabinTrim));
  shade.position.set(-18.2, 16.5, 0);
  // Crisp Row 26 placard mounted neatly above the window reveal!
  const placard = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.4, 14.5), mats.row26Placard);
  placard.position.set(-19.8, 36.0, 0);
  grp.add(revealMesh, shade, placard);

  // Lower dado panel & cabin air-return grille slats
  const dado = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.2, 22, 110), mats.cabinTrim));
  dado.position.set(barrelX(-54) - 20.2, -54, 0);
  grp.add(dado);

  // Minimalist architectural silhouette of Seat 26A (compact so it never clips camera!)
  const seat = new THREE.Group();
  seat.position.set(-40, -40, -10);
  const backrest = shadow(new THREE.Mesh(new THREE.BoxGeometry(30, 44, 5.2), mats.seatFabric));
  backrest.position.set(0, 20, -10);
  backrest.rotation.x = -0.14;
  const backShell = shadow(new THREE.Mesh(new THREE.BoxGeometry(29, 42, 1.4), mats.seatShell));
  backShell.position.set(0, 20, -13.0);
  backShell.rotation.x = -0.14;
  const headrest = shadow(new THREE.Mesh(new THREE.BoxGeometry(24, 11, 5.8), mats.seatFabric));
  headrest.position.set(0, 44, -13.2);
  const cushion = shadow(new THREE.Mesh(new THREE.BoxGeometry(30, 6.4, 30), mats.seatFabric));
  cushion.position.set(0, -1, 5);
  const armWin = shadow(new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.2, 24), mats.seatShell));
  armWin.position.set(15.5, 10, 2);
  seat.add(backrest, backShell, headrest, cushion, armWin);
  grp.add(seat);

  return grp;
}

// ==================== 6. 3D VOLUMETRIC CABIN AIR PRESSURE VECTORS ====================
export function buildPressureField(mats) {
  const grp = new THREE.Group();
  const arrows = [];

  const zs = [-18, 0, 18];
  const ys = [-40, -20, 0, 20, 40];
  const shaftGeo = new THREE.CylinderGeometry(0.62, 0.62, 17.5, 12);
  shaftGeo.rotateZ(-Math.PI / 2);
  const tipGeo = new THREE.ConeGeometry(2.0, 5.8, 14);
  tipGeo.rotateZ(-Math.PI / 2);

  for (const z of zs) {
    for (const y of ys) {
      const ag = new THREE.Group();
      const shaft = new THREE.Mesh(shaftGeo, mats.pressureArrow);
      shaft.position.x = -11.5;
      const tip = new THREE.Mesh(tipGeo, mats.pressureArrow);
      tip.position.x = 0.0;
      ag.add(shaft, tip);
      ag.position.set(-22, y, z);
      grp.add(ag);
      arrows.push({ g: ag, y, z, phase: (y * 0.04 + z * 0.07) });
    }
  }

  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(58, 110), mats.pressureSheet);
  sheet.rotation.y = Math.PI / 2;
  sheet.position.set(-12.2, 0, 0);
  grp.add(sheet);

  return { group: grp, arrows, sheet };
}

// ==================== 7. VERTICAL ESCAPE AXIS & LIP CLEARANCE GUIDES ====================
export function buildEscapeGuides(mats) {
  const grp = new THREE.Group();

  const railGeo = new THREE.CylinderGeometry(0.32, 0.32, 124, 10);
  for (const sgn of [1, -1]) {
    const rail = new THREE.Mesh(railGeo, mats.escapeRail);
    rail.position.set(-6.4, 8, sgn * 36.8);
    grp.add(rail);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(1.7, 5.2, 14), mats.escapeRail);
    tip.position.set(-6.4, 72, sgn * 36.8);
    grp.add(tip);
  }

  // Precision horizontal lip-clearance plane slicing across top lip of FWD Stop Pad #5 (Y = 26.4 + 3.8 = 30.2)
  const lipPlane = new THREE.Mesh(new THREE.PlaneGeometry(15.5, 11.5), mats.lipPlane);
  lipPlane.rotation.x = Math.PI / 2;
  lipPlane.position.set(-3.8, 26.4 + DIM.padH / 2, 32.0);
  grp.add(lipPlane);

  const tickGeo = new THREE.BoxGeometry(7.6, 0.30, 8.0);
  const lipBars = [];
  for (const y of DIM.padYs) {
    const lb = new THREE.Mesh(tickGeo, mats.lipPlane);
    lb.position.set(-4.2, y + DIM.padH / 2, 32.0);
    grp.add(lb);
    lipBars.push(lb);
  }

  return { group: grp, lipPlane, lipBars };
}
