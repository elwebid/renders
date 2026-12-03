// Space #1: OceanGate Titan (6.7 m Submersible) in Abyssal Underwater Sonar Space
// Features:
//   - Physical 5-layer stepped carbon-fiber hull cutaway on upper-forward port wall (zero Z-fighting!)
//   - Glowing crimson interlaminar delamination crack actively splitting between Layers 2-4
//   - Animated twin ballast drop-weight cylinders with 5 wireframe motion-echo ghosts ("dropped two wts")
//   - Warm amber acoustic uplink wave arcs from dorsal beacon mast (10:47:27 NDT)
//   - 16 radial inward hydrostatic pressure vectors (>330 atm / ~4,800 psi)
//   - Instantaneous 3-lobe wireframe implosion buckle shells (10:47:33 NDT -> Near-Silence #1)
import * as THREE from 'three';
import {
  sonarSurfMat, sonarLineMat, ghostMat, crackGlowMat, addEdges,
} from './shaders.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, k) => a + (b - a) * k;

// Build cylindrical hull surface along X with a clean rectangular cutaway opening (zero overlapping coplanar faces)
function buildHullWithCutaway(r, xMin, xMax, nx, na, cutX0, cutX1, cutA0, cutA1) {
  const pos = [];
  const uv = [];
  const idx = [];
  let vtx = 0;

  for (let ix = 0; ix < nx; ix++) {
    const ux0 = ix / nx, ux1 = (ix + 1) / nx;
    const x0 = lerp(xMin, xMax, ux0), x1 = lerp(xMin, xMax, ux1);
    const xm = 0.5 * (x0 + x1);
    for (let ia = 0; ia < na; ia++) {
      const va0 = ia / na, va1 = (ia + 1) / na;
      const a0 = lerp(0, Math.PI * 2, va0), a1 = lerp(0, Math.PI * 2, va1);
      const am = 0.5 * (a0 + a1);
      if (xm > cutX0 && xm < cutX1 && am > cutA0 && am < cutA1) continue;

      const p00 = [x0, Math.sin(a0) * r, Math.cos(a0) * r];
      const p10 = [x1, Math.sin(a0) * r, Math.cos(a0) * r];
      const p11 = [x1, Math.sin(a1) * r, Math.cos(a1) * r];
      const p01 = [x0, Math.sin(a1) * r, Math.cos(a1) * r];
      pos.push(...p00, ...p10, ...p11, ...p01);
      uv.push(ux0, va0, ux1, va0, ux1, va1, ux0, va1);
      idx.push(vtx, vtx + 1, vtx + 2, vtx, vtx + 2, vtx + 3);
      vtx += 4;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Build an individual curved carbon-fiber ply slab along X for the 5-layer stepped cutaway
function buildPlyPatch(rIn, rOut, x0, x1, a0, a1, nx = 14, na = 14) {
  const pos = [];
  const uv = [];
  const idx = [];
  let vtx = 0;

  const pt = (r, x, a) => [x, Math.sin(a) * r, Math.cos(a) * r];
  const pushQ = (p00, p10, p11, p01, u0, v0, u1, v1) => {
    pos.push(...p00, ...p10, ...p11, ...p01);
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    idx.push(vtx, vtx + 1, vtx + 2, vtx, vtx + 2, vtx + 3);
    vtx += 4;
  };

  for (let ix = 0; ix < nx; ix++) {
    const ux0 = ix / nx, ux1 = (ix + 1) / nx;
    const xx0 = lerp(x0, x1, ux0), xx1 = lerp(x0, x1, ux1);
    for (let ia = 0; ia < na; ia++) {
      const va0 = ia / na, va1 = (ia + 1) / na;
      const aa0 = lerp(a0, a1, va0), aa1 = lerp(a0, a1, va1);
      pushQ(pt(rOut, xx0, aa0), pt(rOut, xx1, aa0), pt(rOut, xx1, aa1), pt(rOut, xx0, aa1), ux0, va0, ux1, va1);
      pushQ(pt(rIn, xx0, aa1), pt(rIn, xx1, aa1), pt(rIn, xx1, aa0), pt(rIn, xx0, aa0), ux0, va1, ux1, va0);
    }
  }
  for (let ia = 0; ia < na; ia++) {
    const va0 = ia / na, va1 = (ia + 1) / na;
    const aa0 = lerp(a0, a1, va0), aa1 = lerp(a0, a1, va1);
    pushQ(pt(rIn, x0, aa0), pt(rOut, x0, aa0), pt(rOut, x0, aa1), pt(rIn, x0, aa1), 0, va0, 1, va1);
    pushQ(pt(rIn, x1, aa1), pt(rOut, x1, aa1), pt(rOut, x1, aa0), pt(rIn, x1, aa0), 0, va1, 1, va0);
  }
  for (let ix = 0; ix < nx; ix++) {
    const ux0 = ix / nx, ux1 = (ix + 1) / nx;
    const xx0 = lerp(x0, x1, ux0), xx1 = lerp(x0, x1, ux1);
    pushQ(pt(rIn, xx1, a0), pt(rOut, xx1, a0), pt(rOut, xx0, a0), pt(rIn, xx0, a0), ux1, 0, ux0, 1);
    pushQ(pt(rIn, xx0, a1), pt(rOut, xx0, a1), pt(rOut, xx1, a1), pt(rIn, xx1, a1), ux0, 0, ux1, 1);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function buildTitan(scene, U) {
  const titan = new THREE.Group();
  scene.add(titan);

  // Solid submersible group (swapped out right inside implosion shock flash for buckled wireframe collapse!)
  const solidGroup = new THREE.Group();
  titan.add(solidGroup);

  const Lhi = sonarLineMat(U, 1.10, 'ECHO');
  const Lmid = sonarLineMat(U, 0.62, 'ECHO');
  const Lwarm = sonarLineMat(U, 1.35, 'WARM', true);
  const Lcrim = sonarLineMat(U, 1.45, 'CRIM', true);

  const hullCF = sonarSurfMat(U, { base: 0.072, gain: 1.0, rimK: 0.92, filament: true, useLocalXZ: true });
  const cavityMat = sonarSurfMat(U, { base: 0.025, gain: 0.45, rimK: 0.35 });
  const titanium = sonarSurfMat(U, { base: 0.095, gain: 1.05, rimK: 1.02 });
  const fairing = sonarSurfMat(U, { base: 0.062, gain: 0.92, rimK: 0.80 });
  const darkFrame = sonarSurfMat(U, { base: 0.045, gain: 0.80, rimK: 0.62 });
  const viewportGlass = sonarSurfMat(U, { base: 0.028, gain: 0.95, rimK: 0.98, glass: true });

  const addE = (mesh, mat, thr = 22) => addEdges(mesh, mat, thr);

  const HULL_R = 0.72;
  const HULL_L = 2.54;
  const CUT_X0 = -0.94, CUT_X1 = 0.56;
  const CUT_A0 = 0.16, CUT_A1 = 1.34;

  // ================= 1. CYLINDRICAL CARBON-FIBER HULL WITH PHYSICAL STEPPED CUTAWAY =================
  {
    const hullGeo = buildHullWithCutaway(HULL_R, -HULL_L * 0.5, HULL_L * 0.5, 36, 48, CUT_X0, CUT_X1, CUT_A0, CUT_A1);
    const hullMesh = new THREE.Mesh(hullGeo, hullCF);
    solidGroup.add(hullMesh);

    // Recessed inner pressure wall floor inside the cutaway window so interior stays solid dark
    const cavGeo = buildPlyPatch(0.54, 0.565, CUT_X0 - 0.02, CUT_X1 + 0.02, CUT_A0 - 0.02, CUT_A1 + 0.02, 10, 10);
    solidGroup.add(new THREE.Mesh(cavGeo, cavityMat));

    // Structural carbon-fiber hoop wireframe rings (skipping cutaway window sector so plies stay unobstructed)
    const hoopPts = [];
    for (let x = -1.24; x <= 1.25; x += 0.31) {
      for (let i = 0; i < 48; i++) {
        const a0 = (i / 48) * Math.PI * 2, a1 = ((i + 1) / 48) * Math.PI * 2;
        const am = 0.5 * (a0 + a1);
        if (x > CUT_X0 && x < CUT_X1 && am > CUT_A0 && am < CUT_A1) continue;
        hoopPts.push(
          V3(x, Math.sin(a0) * (HULL_R + 0.008), Math.cos(a0) * (HULL_R + 0.008)),
          V3(x, Math.sin(a1) * (HULL_R + 0.008), Math.cos(a1) * (HULL_R + 0.008))
        );
      }
    }
    solidGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(hoopPts), Lmid));
  }

  // ================= 2. 5-LAYER STEPPED CARBON-FIBER CUTAWAY + GLOWING CRIMSON DELAMINATION CRACK =================
  const cutawayGroup = new THREE.Group();
  solidGroup.add(cutawayGroup);

  const plyMeshes = [];
  for (let i = 0; i < 5; i++) {
    // Stepped terrace bounds so all 5 layers are individually countable in Frame 1 thumbnail!
    // Outer layers (i = 2, 3, 4) split physically open around a ≈ 0.76 so the crimson crack glows straight out of the 5-layer wall!
    const rIn = 0.585 + i * 0.027;
    const rOut = rIn + 0.021;
    const x0 = CUT_X0 + i * 0.055;
    const x1 = CUT_X1 - i * 0.055;
    const a0 = CUT_A0 + i * 0.048;
    const a1 = CUT_A1 - i * 0.048;
    const plyMat = sonarSurfMat(U, {
      base: 0.068 + i * 0.006,
      gain: 1.05,
      rimK: 0.95,
      filament: true,
      hoopOnly: i % 2 === 0,
      helicalSign: i % 3 === 0 ? -1.0 : 1.0,
      useLocalXZ: true,
    });
    const pGrp = new THREE.Group();
    if (i >= 2) {
      const gap = 0.055 + (i - 2) * 0.028;
      const aMidLo = 0.75 - gap;
      const aMidHi = 0.75 + gap;
      for (const [sa, sb] of [[a0, aMidLo], [aMidHi, a1]]) {
        if (sb <= sa + 0.02) continue;
        const pGeo = buildPlyPatch(rIn, rOut, x0, x1, sa, sb, 12, 6);
        const pMesh = new THREE.Mesh(pGeo, plyMat);
        pGrp.add(pMesh);
        addE(pMesh, i === 2 || i === 3 ? Lhi : Lmid, 24);
      }
    } else {
      const pGeo = buildPlyPatch(rIn, rOut, x0, x1, a0, a1, 12, 12);
      const pMesh = new THREE.Mesh(pGeo, plyMat);
      pGrp.add(pMesh);
      addE(pMesh, Lmid, 24);
    }
    cutawayGroup.add(pGrp);
    plyMeshes.push({ grp: pGrp, idx: i });
  }

  // Vivid glowing crimson delamination crack splitting open inside Layers 2-4 (unoccluded through cleft!)
  const crackMat = crackGlowMat();
  const crackGroup = new THREE.Group();
  cutawayGroup.add(crackGroup);
  {
    for (const rCrack of [0.655, 0.718]) {
      const pts = [];
      const uvs = [];
      const idx = [];
      const nx = 26;
      for (let ix = 0; ix <= nx; ix++) {
        const u = ix / nx;
        const x = lerp(-0.80, 0.44, u);
        const aMid = 0.75 + Math.sin(u * 10.5) * 0.045 + Math.cos(u * 19.0) * 0.022;
        const halfW = (rCrack > 0.70 ? 0.14 : 0.19) * Math.sin(Math.PI * Math.pow(u, 0.75));
        for (let iv = 0; iv <= 1; iv++) {
          const a = aMid + (iv - 0.5) * halfW;
          pts.push(x, Math.sin(a) * rCrack, Math.cos(a) * rCrack);
          uvs.push(u, iv);
        }
      }
      for (let ix = 0; ix < nx; ix++) {
        const a = ix * 2, b = a + 1, c = a + 2, d = a + 3;
        idx.push(a, c, d, a, d, b);
      }
      const cg = new THREE.BufferGeometry();
      cg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      cg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      cg.setIndex(idx);
      crackGroup.add(new THREE.Mesh(cg, crackMat));
    }

    // Jagged crimson fracture lines along the split cleft
    const linePts = [];
    for (let strand = -1; strand <= 1; strand++) {
      let prev = null;
      for (let ix = 0; ix <= 28; ix++) {
        const u = ix / 28;
        const x = lerp(-0.82, 0.46, u);
        const a = 0.75 + strand * 0.045 + Math.sin(ix * 1.9 + strand * 1.4) * 0.032;
        const rr = 0.728 + Math.abs(strand) * 0.012;
        const cur = V3(x, Math.sin(a) * rr, Math.cos(a) * rr);
        if (prev) linePts.push(prev, cur);
        prev = cur;
      }
    }
    crackGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(linePts), Lcrim));
  }

  // 2B. 5 Concentric Peeling Delamination Wireframe Ply-Arcs (matching ep03-scene-08/stills/t_31.4.jpg!)
  const peelPlies = [];
  for (let i = 0; i < 5; i++) {
    const pts = [];
    const baseR = HULL_R + 0.016 + i * 0.026;
    const xA = -0.92 + i * 0.08;
    const xB =  0.62 - i * 0.06;
    const stepsX = 12, stepsA = 14;
    for (let ix = 0; ix <= stepsX; ix++) {
      const x = lerp(xA, xB, ix / stepsX);
      for (let ia = 0; ia < stepsA; ia++) {
        const a0 = lerp(0.18, 1.38, ia / stepsA);
        const a1 = lerp(0.18, 1.38, (ia + 1) / stepsA);
        pts.push(
          V3(x, Math.sin(a0) * baseR, Math.cos(a0) * baseR),
          V3(x, Math.sin(a1) * baseR, Math.cos(a1) * baseR)
        );
      }
    }
    for (let ix = 0; ix < stepsX; ix++) {
      const x0 = lerp(xA, xB, ix / stepsX);
      const x1 = lerp(xA, xB, (ix + 1) / stepsX);
      const a0 = 0.74 + Math.sin(ix * 2.1 + i) * 0.09;
      const a1 = 0.74 + Math.sin((ix + 1) * 2.1 + i) * 0.09;
      pts.push(
        V3(x0, Math.sin(a0) * (baseR + 0.014), Math.cos(a0) * (baseR + 0.014)),
        V3(x1, Math.sin(a1) * (baseR + 0.014), Math.cos(a1) * (baseR + 0.014))
      );
    }
    const pm = ghostMat(i <= 1 ? [1.0, 0.36, 0.28] : [0.95, 0.72, 0.50]);
    const pl = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), pm);
    solidGroup.add(pl);
    peelPlies.push({ mesh: pl, mat: pm, idx: i });
  }

  // ================= 3. TITANIUM INTERFACE RINGS, END-CAPS & CONICAL ACRYLIC VIEWPORT =================
  for (const sgn of [-1, 1]) {
    const xRing = sgn * (HULL_L * 0.5);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(HULL_R + 0.036, 0.066, 12, 42), titanium);
    collar.rotation.y = Math.PI / 2;
    collar.position.set(xRing, 0, 0);
    solidGroup.add(collar); addE(collar, Lhi, 24);

    const hemi = new THREE.Mesh(new THREE.SphereGeometry(HULL_R, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.5), titanium);
    hemi.rotation.z = sgn < 0 ? Math.PI / 2 : -Math.PI / 2;
    hemi.position.set(xRing, 0, 0);
    solidGroup.add(hemi); addE(hemi, Lmid, 24);

    const bPts = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rr = HULL_R + 0.072;
      bPts.push(V3(xRing - 0.06, Math.sin(a) * rr, Math.cos(a) * rr), V3(xRing + 0.06, Math.sin(a) * rr, Math.cos(a) * rr));
    }
    solidGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(bPts), Lhi));
  }

  // Forward Acrylic Viewport Dome (-X Nose)
  {
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 0.14, 28), titanium);
    bezel.rotation.z = Math.PI / 2;
    bezel.position.set(-2.00, 0, 0);
    solidGroup.add(bezel); addE(bezel, Lhi, 22);

    const vp = new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.48), viewportGlass);
    vp.rotation.z = Math.PI / 2;
    vp.position.set(-2.02, 0, 0);
    solidGroup.add(vp); addE(vp, Lhi, 22);

    const noseBar = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.028, 8, 24), darkFrame);
    noseBar.rotation.y = Math.PI / 2;
    noseBar.position.set(-1.92, -0.02, 0);
    solidGroup.add(noseBar); addE(noseBar, Lmid, 24);
  }

  // ================= 4. AFT FIBERGLASS TAIL FAIRING, DORSAL SPINE & ACOUSTIC BEACON MAST =================
  {
    const tailPts = [];
    for (let i = 0; i <= 16; i++) {
      const k = i / 16;
      const x = 1.28 + k * 2.18;
      const r = lerp(HULL_R + 0.02, 0.22, Math.pow(k, 1.15));
      tailPts.push(new THREE.Vector2(r, x));
    }
    const tailGeo = new THREE.LatheGeometry(tailPts, 32);
    tailGeo.rotateZ(-Math.PI / 2);
    const tp = tailGeo.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const y = tp.getY(i), x = tp.getX(i);
      if (y < -0.30) tp.setY(i, -0.30 + (y + 0.30) * 0.55);
      tp.setY(i, tp.getY(i) + Math.max(0, (x - 1.3) * 0.05));
    }
    tailGeo.computeVertexNormals();
    const tailMesh = new THREE.Mesh(tailGeo, fairing);
    solidGroup.add(tailMesh); addE(tailMesh, Lmid, 22);

    const spine = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 0.52), fairing);
    spine.position.set(1.95, 0.66, 0);
    spine.rotation.z = -0.14;
    solidGroup.add(spine); addE(spine, Lhi, 24);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, 0.58, 10), titanium);
    mast.position.set(1.45, 1.04, 0);
    solidGroup.add(mast); addE(mast, Lhi, 24);

    const aftFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.66), darkFrame);
    aftFrame.position.set(3.48, 0.08, 0);
    solidGroup.add(aftFrame); addE(aftFrame, Lhi, 22);
  }

  // ================= 5. LANDING SKIDS, THRUSTERS & ANIMATED TWIN DROP-WEIGHT BALLAST PIPES =================
  const mkTube = (parent, a, b, r, mat = darkFrame, lineM = Lmid) => {
    const len = a.distanceTo(b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat);
    m.position.copy(a).lerp(b, 0.5);
    m.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize());
    parent.add(m);
    addE(m, lineM, 30);
    return m;
  };

  for (const sgn of [-1, 1]) {
    const zs = 0.88 * sgn;
    mkTube(solidGroup, V3(-1.82, -1.04, zs), V3(2.55, -1.04, zs), 0.055);
    mkTube(solidGroup, V3(-2.12, -0.82, zs), V3(-1.82, -1.04, zs), 0.050);

    mkTube(solidGroup, V3(-1.26, -0.58, 0.48 * sgn), V3(-1.26, -1.04, zs), 0.040);
    mkTube(solidGroup, V3( 1.26, -0.58, 0.48 * sgn), V3( 1.26, -1.04, zs), 0.040);
    mkTube(solidGroup, V3( 2.35, -0.32, 0.34 * sgn), V3( 2.48, -1.04, zs), 0.036);
    mkTube(solidGroup, V3(-1.26, -1.04, zs), V3(0.0, -0.74, 0.68 * sgn), 0.032);
    mkTube(solidGroup, V3( 1.26, -1.04, zs), V3(0.0, -0.74, 0.68 * sgn), 0.032);

    mkTube(solidGroup, V3(-1.32, -0.18, 0.94 * sgn), V3(1.38, -0.18, 0.94 * sgn), 0.045);
    mkTube(solidGroup, V3(-1.26, -0.18, 0.72 * sgn), V3(-1.26, -0.18, 0.94 * sgn), 0.035);
    mkTube(solidGroup, V3( 1.26, -0.18, 0.72 * sgn), V3( 1.26, -0.18, 0.94 * sgn), 0.035);
  }
  for (const cx of [-1.26, 0.0, 1.26, 2.35]) {
    mkTube(solidGroup, V3(cx, -1.04, -0.88), V3(cx, -1.04, 0.88), 0.036);
  }

  // Twin Drop-Weight Ballast Cylinders (aligned to ep03-scene-08: r=0.048, y=-0.96, z=±0.70, len=1.84)
  // Cool titanium during S1/S2/S4, warming to #F2C48D in S3 ("dropped two wts") with 5 wireframe motion-echo ghosts!
  const dropGroup = new THREE.Group();
  solidGroup.add(dropGroup);
  const dropMatWarm = sonarSurfMat(U, { base: 0.095, gain: 1.15, rimK: 1.10, warm: 0.92 });
  const dropGeo = new THREE.CylinderGeometry(0.048, 0.048, 1.84, 12);
  dropGeo.rotateZ(Math.PI / 2);
  const dropPipes = [-1, 1].map(sgn => {
    const m = new THREE.Mesh(dropGeo, titanium);
    m.position.set(0.0, -0.96, 0.70 * sgn);
    dropGroup.add(m);
    const edge = addE(m, Lhi, 26);
    return { m, edge };
  });

  // 5 Wireframe Motion-Echo Ghosts per Drop Weight
  const dropEdgesGeo = new THREE.EdgesGeometry(dropGeo, 24);
  const dropGhosts = [];
  for (let i = 0; i < 5; i++) {
    const gm = ghostMat([0.95, 0.77, 0.55]);
    const pair = [-1, 1].map(sgn => {
      const l = new THREE.LineSegments(dropEdgesGeo, gm);
      l.position.set(0, -0.96, 0.70 * sgn);
      solidGroup.add(l);
      return l;
    });
    dropGhosts.push({ pair, gm, idx: i });
  }

  // 4 Ducted Thrusters with rotating 4-blade rotors
  const rotors = [];
  {
    const mkThruster = (x, y, z, rx, ry, rz) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.set(rx, ry, rz);
      solidGroup.add(g);
      const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.28, 18, 1, true), titanium);
      g.add(shroud); addE(shroud, Lhi, 24);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 10), darkFrame);
      g.add(hub);

      const bp = [];
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        bp.push(V3(0, 0, 0), V3(Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16));
      }
      const rot = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(bp), Lhi);
      g.add(rot);
      rotors.push(rot);
    };
    mkThruster(0.18, -0.16,  1.12, 0, 0, 0);
    mkThruster(0.18, -0.16, -1.12, 0, 0, 0);
    mkThruster(2.68, -0.12,  0.76, 0, 0, Math.PI / 2);
    mkThruster(2.68, -0.12, -0.76, 0, 0, Math.PI / 2);
  }

  // ================= 6. WARM AMBER ACOUSTIC UPLINK WAVES (S3: "DROPPED TWO WTS") =================
  const uplinkArcs = [];
  for (let i = 0; i < 4; i++) {
    const pts = [];
    const rad = 0.32;
    for (let k = 0; k < 24; k++) {
      const a0 = lerp(-0.55, 0.55, k / 24), a1 = lerp(-0.55, 0.55, (k + 1) / 24);
      pts.push(
        V3(Math.sin(a0) * rad, Math.cos(a0) * rad, 0),
        V3(Math.sin(a1) * rad, Math.cos(a1) * rad, 0)
      );
    }
    const um = ghostMat([0.95, 0.77, 0.55]);
    const ul = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), um);
    ul.position.set(1.45, 1.35, 0);
    solidGroup.add(ul);
    uplinkArcs.push({ mesh: ul, mat: um, idx: i });
  }

  // ================= 7. 16 INWARD RADIAL HYDROSTATIC PRESSURE VECTORS (S4: >330 ATM / ~4,800 PSI) =================
  const pressGroup = new THREE.Group();
  solidGroup.add(pressGroup);
  const pressMat = ghostMat([1.0, 0.48, 0.40]);
  const pressArrows = [];
  {
    const arrowGeoPts = [
      V3(0, 0.65, 0), V3(0, 0.0, 0),
      V3(-0.07, 0.14, 0), V3(0, 0.0, 0),
      V3( 0.07, 0.14, 0), V3(0, 0.0, 0),
    ];
    const aGeo = new THREE.BufferGeometry().setFromPoints(arrowGeoPts);
    for (const ax of [-0.62, 0.42]) {
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + (ax > 0 ? 0.2 : 0.0);
        const dir = V3(0, Math.sin(ang), Math.cos(ang));
        const arrow = new THREE.LineSegments(aGeo, pressMat);
        arrow.quaternion.setFromUnitVectors(V3(0, 1, 0), dir);
        pressGroup.add(arrow);
        pressArrows.push({ arrow, dir, ax, idx: i });
      }
    }
  }

  // ================= 8. INSTANTANEOUS 3-LOBE WIREFRAME IMPLOSION SHELLS (S4 -> Near-Silence #1) =================
  const implosionGroup = new THREE.Group();
  titan.add(implosionGroup);
  const implodeShells = [];
  for (let s = 0; s < 4; s++) {
    const pts = [];
    const baseR = HULL_R * (1.0 - s * 0.08);
    for (let x = -1.25; x <= 1.26; x += 0.31) {
      const pinch = Math.exp(-Math.pow(x / 0.85, 2.0));
      for (let i = 0; i < 42; i++) {
        const a0 = (i / 42) * Math.PI * 2, a1 = ((i + 1) / 42) * Math.PI * 2;
        const f0 = baseR * (1.0 - (0.34 + 0.12 * s) * pinch * (0.45 + 0.55 * Math.cos(3 * a0 + s * 0.4)));
        const f1 = baseR * (1.0 - (0.34 + 0.12 * s) * pinch * (0.45 + 0.55 * Math.cos(3 * a1 + s * 0.4)));
        pts.push(V3(x, Math.sin(a0) * f0, Math.cos(a0) * f0), V3(x, Math.sin(a1) * f1, Math.cos(a1) * f1));
      }
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      let prev = null;
      for (let ix = 0; ix <= 12; ix++) {
        const x = lerp(-1.25, 1.25, ix / 12);
        const pinch = Math.exp(-Math.pow(x / 0.85, 2.0));
        const r = baseR * (1.0 - (0.34 + 0.12 * s) * pinch * (0.45 + 0.55 * Math.cos(3 * a + s * 0.4)));
        const cur = V3(x, Math.sin(a) * r, Math.cos(a) * r);
        if (prev) pts.push(prev, cur);
        prev = cur;
      }
    }
    const sm = ghostMat(s < 2 ? [1.0, 0.38, 0.30] : [0.70, 0.86, 1.00]);
    const sl = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), sm);
    implosionGroup.add(sl);
    implodeShells.push({ sl, sm, idx: s });
  }

  function update({
    t,
    pitchDeg = -7.5,
    yawDeg = 20.6,
    delamK = 0.90,
    cutawayVisible = true,
    dropK = 0.0,
    dropWarm = false,
    uplinkPhase = 0.0,
    uplinkA = 0.0,
    pressK = 0.0,
    buckleK = 0.0,
    solidVisible = true,
  }) {
    crackMat.uniforms.time.value = t;
    titan.rotation.set(0.04, THREE.MathUtils.degToRad(yawDeg), THREE.MathUtils.degToRad(-pitchDeg));

    // Gentle descent bobbing
    titan.position.set(0, Math.sin(t * 1.4) * 0.035, 0);

    // Thruster rotors spin continuously in t
    rotors.forEach((r, idx) => { r.rotation.y = t * (9.5 + idx * 0.7); });

    // Cutaway & delamination split kinematics + 5 peeling wireframe ply arcs (ep03-08 continuity)
    cutawayGroup.visible = cutawayVisible;
    plyMeshes.forEach(pm => {
      const lift = Math.max(0, pm.idx - 1) * 0.018 * delamK;
      pm.grp.position.set(0, lift * 0.68, lift * 0.72);
    });
    crackMat.uniforms.cA.value = 0.20 + 1.35 * delamK;

    peelPlies.forEach(pp => {
      const k = clamp(delamK * 1.35 - pp.idx * 0.14);
      const lift = k * (0.030 + pp.idx * 0.026);
      pp.mesh.position.set(0, lift * 0.68, lift * 0.72);
      pp.mat.uniforms.gA.value = k * (0.62 - pp.idx * 0.09);
      pp.mesh.visible = k > 0.01 && solidVisible;
    });

    // Twin drop-weight ballast release + 5 wireframe ghosts
    dropPipes.forEach((dp, idx) => {
      const sgn = idx === 0 ? -1 : 1;
      dp.m.material = dropWarm ? dropMatWarm : titanium;
      dp.edge.material = dropWarm ? Lwarm : Lhi;
      const px = -dropK * 0.16, py = -0.96 - dropK * 1.55, pz = 0.70 * sgn, rz = dropK * 0.22 * sgn;
      dp.m.position.set(px, py, pz);
      dp.m.rotation.z = rz;
      dp.edge.position.set(px, py, pz);
      dp.edge.rotation.z = rz;
    });
    dropGhosts.forEach(dg => {
      const kGhost = clamp(dropK - 0.07 * (dg.idx + 1));
      const vis = dropK > 0.02 && kGhost > 0.005;
      dg.gm.uniforms.gA.value = vis ? 0.36 * Math.pow(0.72, dg.idx) * (1 - dropK * 0.45) : 0.0;
      dg.pair.forEach((l, idx) => {
        const sgn = idx === 0 ? -1 : 1;
        l.visible = vis;
        l.position.set(-kGhost * 0.16, -0.96 - kGhost * 1.55, 0.70 * sgn);
        l.rotation.z = kGhost * 0.22 * sgn;
      });
    });

    // Warm amber acoustic uplink wave arcs
    uplinkArcs.forEach(ua => {
      const ph = (uplinkPhase + ua.idx * 0.25) % 1.0;
      const sc = 0.45 + ph * 2.1;
      ua.mesh.position.set(1.45, 1.32 + ph * 1.15, 0);
      ua.mesh.scale.set(sc, sc, sc);
      ua.mat.uniforms.gA.value = uplinkA * Math.sin(Math.PI * ph) * 0.95;
      ua.mesh.visible = uplinkA > 0.01;
    });

    // Inward hydrostatic pressure vector arrows
    pressGroup.visible = pressK > 0.01 && solidVisible;
    pressMat.uniforms.gA.value = pressK * 0.85;
    pressArrows.forEach(pa => {
      const pulse = 0.08 * Math.sin(t * 7.0 + pa.idx);
      const rOff = lerp(1.18, 0.78, pressK) + pulse * (1 - pressK * 0.5);
      pa.arrow.position.set(pa.ax, pa.dir.y * rOff, pa.dir.z * rOff);
    });

    // Solid vs instantaneous wireframe implosion collapse
    solidGroup.visible = solidVisible;
    implosionGroup.visible = buckleK > 0.005;
    implodeShells.forEach(is => {
      const shrink = 1.0 - eo(buckleK) * (0.42 + is.idx * 0.08);
      is.sl.scale.set(1.0, shrink, shrink);
      is.sm.uniforms.gA.value = buckleK > 0 ? clamp(0.88 - buckleK * 0.35 - is.idx * 0.10) : 0.0;
    });

    titan.updateMatrixWorld(true);
    return {
      crackWorld: V3(-0.18, 0.48, 0.52).applyMatrix4(titan.matrixWorld),
      mastWorld: V3(1.45, 1.34, 0.0).applyMatrix4(titan.matrixWorld),
      ballastWorld: V3(0.0, -0.96 - dropK * 1.55, 0.70).applyMatrix4(titan.matrixWorld),
      noseWorld: V3(-2.05, 0.0, 0.0).applyMatrix4(titan.matrixWorld),
      hullCenter: V3(0.0, 0.0, 0.0).applyMatrix4(titan.matrixWorld),
    };
  }

  return { titan, update };
}
