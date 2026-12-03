// Procedural Boeing 737-9 MAX (N704AL) built cleanly in code for Radar Sweep Documentary.
// Authentic silhouette: nose radome, 6-pane cockpit windscreen, tapered 42 m fuselage,
// swept dihedral wings with split-scimitar winglets, twin CFM LEAP-1B nacelles with chevron cowls,
// swept vertical stabilizer + tailplane, retractable tricycle landing gear, and an articulated
// Left Mid-Cabin Exit Door (MED) plug beside Row 26 (flush / warning / blown-out / motion-echoes).
import * as THREE from 'three';
import { makeSurfMat, makeLineMat, makeGhostMat, addEdges } from './shaders.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildBoeing737(u, { withGear = false, withPlugGhosts = false } = {}) {
  const root = new THREE.Group();

  // Scale: 1 unit = 1 meter. Fuselage runs along +Z (nose at +21.0, tail at -21.2), +Y up, +X port/left (-X starboard/right).
  const fuseMat = makeSurfMat(u, { base: 0.048, gain: 0.68, rim: 0.72, glowLen: 34, trailLen: 260, beamW: 1.2, panelU: 32, panelV: 12 });
  const wingMat = makeSurfMat(u, { base: 0.042, gain: 0.64, rim: 0.68, glowLen: 34, trailLen: 260, beamW: 1.2 });
  const darkMat = makeSurfMat(u, { base: 0.014, gain: 0.38, rim: 0.30, glowLen: 30, trailLen: 200, beamW: 1.0 });
  const engMat  = makeSurfMat(u, { base: 0.050, gain: 0.70, rim: 0.78, glowLen: 30, trailLen: 240, beamW: 1.1 });
  const lineStd = makeLineMat(u, { k: 0.95, base: 0.24, glowLen: 45, trailLen: 280, beamW: 1.5 });
  const lineHi  = makeLineMat(u, { k: 1.35, base: 0.34, glowLen: 45, trailLen: 280, beamW: 1.5 });

  // 1. Fuselage lathe along Y then rotated onto +Z (nose at +21.0, tail cone at -21.2, radius 1.88 m)
  const fPts = [
    [0.01, -21.2], [0.22, -20.5], [0.62, -18.8], [1.18, -16.2], [1.62, -13.2],
    [1.86, -10.0], [1.88, -6.0],  [1.88, 12.8],  [1.84, 14.8],  [1.68, 16.4],
    [1.36, 17.8],  [0.98, 19.2],  [0.54, 20.3],  [0.16, 20.9],  [0.01, 21.05],
  ].map(([r, z]) => new THREE.Vector2(r, z));
  const fuseGeo = new THREE.LatheGeometry(fPts, 36);
  fuseGeo.rotateX(Math.PI / 2);
  const fuse = new THREE.Mesh(fuseGeo, fuseMat);
  root.add(fuse);

  // Subtle fuselage structural ring echoes & longitudinal stringers
  {
    const segs = [];
    for (const z of [-14, -10, -6, -2, 2, 6, 10, 14, 17]) {
      // find approximate radius at z
      let r = 1.89;
      if (z < -10) r = 1.88 * Math.max(0.25, 1 - ((-10 - z) / 11.2) * 0.72);
      if (z > 13.5) r = 1.88 * Math.max(0.25, 1 - ((z - 13.5) / 7.6) * 0.72);
      for (let i = 0; i < 36; i++) {
        const a0 = (i / 36) * Math.PI * 2, a1 = ((i + 1) / 36) * Math.PI * 2;
        segs.push(Math.cos(a0) * r, Math.sin(a0) * r, z, Math.cos(a1) * r, Math.sin(a1) * r, z);
      }
    }
    // dorsal & belly spine lines
    for (let i = 0; i < fPts.length - 1; i++) {
      const a = fPts[i], b = fPts[i + 1];
      segs.push(0, a.x + 0.015, a.y, 0, b.x + 0.015, b.y);
      segs.push(0, -a.x - 0.015, a.y, 0, -b.x - 0.015, b.y);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
    root.add(new THREE.LineSegments(g, makeLineMat(u, { k: 0.65, base: 0.16, glowLen: 40, trailLen: 260 })));
  }

  // 2. Cockpit 6-pane wraparound windscreen (glowing crisp edges)
  {
    const wSegs = [];
    const panes = [
      [-0.04, 0.56, 17.65, 17.32, 0.85, 1.32],
      [-0.58, -1.08, 17.30, 16.58, 0.82, 1.26],
      [-1.10, -1.42, 16.55, 15.85, 0.80, 1.22],
    ];
    for (const s of [-1, 1]) {
      for (const [x0, x1, z0, z1, y0, y1] of panes) {
        const ax = s * Math.abs(x0), bx = s * Math.abs(x1);
        // project slightly outside nose shell
        const p00 = V3(ax, y0, z0), p10 = V3(bx, y0, z1);
        const p11 = V3(bx * 0.92, y1, z1 - 0.25), p01 = V3(ax * 0.92, y1, z0 - 0.25);
        wSegs.push(p00, p10, p10, p11, p11, p01, p01, p00);
      }
    }
    root.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wSegs), lineHi));
  }

  // 3. Cabin window belt (both port and starboard, leaving a gap on port at Row 26 z = -6.2..-5.0 for the MED plug!)
  {
    const winSegs = [];
    for (const side of [-1, 1]) {
      for (let z = 12.6; z >= -11.4; z -= 0.76) {
        if (side === 1 && z > -6.5 && z < -4.9) continue; // MED plug zone on port (+X) side!
        const r = 1.90;
        const y0 = 0.24, y1 = 0.56;
        const x = side * Math.sqrt(Math.max(0.1, r * r - 0.4 * 0.4));
        const hw = 0.14;
        winSegs.push(
          V3(x, y0, z - hw), V3(x, y0, z + hw),
          V3(x, y0, z + hw), V3(x, y1, z + hw),
          V3(x, y1, z + hw), V3(x, y1, z - hw),
          V3(x, y1, z - hw), V3(x, y0, z - hw),
        );
      }
    }
    root.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(winSegs), makeLineMat(u, { k: 0.72, base: 0.20, glowLen: 40 })));
  }

  // 4. Swept Dihedral Wings + Split-Scimitar Winglets (35.9 m span)
  function buildWing(side) {
    const wg = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(1.5, 4.6);
    shape.lineTo(16.6, -2.5);
    shape.lineTo(16.6, -4.1);
    shape.lineTo(1.5, -1.8);
    shape.lineTo(0, -2.6);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.12, bevelSegments: 2 });
    geo.rotateX(Math.PI / 2);
    if (side < 0) {
      geo.scale(-1, 1, 1);
      // flip winding order after negative scale
      const idx = geo.index;
      if (idx) {
        for (let i = 0; i < idx.count; i += 3) {
          const tmp = idx.getX(i + 1);
          idx.setX(i + 1, idx.getX(i + 2));
          idx.setX(i + 2, tmp);
        }
      }
      geo.computeVertexNormals();
    }
    const mesh = new THREE.Mesh(geo, wingMat);
    mesh.position.set(side * 1.4, -0.58, 1.2);
    mesh.rotation.z = side * 0.085; // authentic 5-degree dihedral
    wg.add(mesh);
    addEdges(mesh, lineStd, 22);

    // Split-scimitar winglet (737 MAX signature — sleek tapered blades!)
    const tipX = side * 17.85;
    const tipY = 0.85;
    const tipZ = -2.2;
    const upGeo = new THREE.BoxGeometry(0.10, 2.05, 0.80);
    const up = new THREE.Mesh(upGeo, wingMat);
    up.position.set(tipX + side * 0.36, tipY + 0.92, tipZ - 0.50);
    up.rotation.set(-0.34, 0, -side * 0.30);
    wg.add(up);
    addEdges(up, lineHi, 18);

    const dnGeo = new THREE.BoxGeometry(0.09, 1.05, 0.54);
    const dn = new THREE.Mesh(dnGeo, wingMat);
    dn.position.set(tipX + side * 0.20, tipY - 0.44, tipZ - 0.32);
    dn.rotation.set(0.28, 0, side * 0.32);
    wg.add(dn);
    addEdges(dn, lineHi, 18);

    // CFM LEAP-1B Turbofan Engine Nacelle (underslung forward of wing)
    const eng = new THREE.Group();
    eng.position.set(side * 5.75, -1.28, 3.25);
    const nacGeo = new THREE.CylinderGeometry(1.06, 0.96, 4.1, 24, 1, true);
    nacGeo.rotateX(Math.PI / 2);
    const nac = new THREE.Mesh(nacGeo, engMat);
    eng.add(nac);
    addEdges(nac, lineHi, 22);

    const intake = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.09, 10, 24), engMat);
    intake.position.z = 2.02;
    eng.add(intake);
    addEdges(intake, lineHi, 25);

    // Fan disk + spinner cone
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.16, 20), darkMat);
    fan.rotation.x = Math.PI / 2;
    fan.position.z = 1.55;
    eng.add(fan);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 14), engMat);
    cone.rotation.x = Math.PI / 2;
    cone.position.z = 1.92;
    eng.add(cone);

    // Core exhaust nozzle + chevron wireframe accent
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.74, 1.3, 18), darkMat);
    noz.rotation.x = Math.PI / 2;
    noz.position.z = -2.45;
    eng.add(noz);
    addEdges(noz, lineStd, 24);

    // Pylon connecting engine to wing
    const py = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 2.9), wingMat);
    py.position.set(0, 0.85, -0.75);
    eng.add(py);
    addEdges(py, lineStd, 24);

    wg.add(eng);
    return wg;
  }
  root.add(buildWing(-1));
  root.add(buildWing(1));

  // 5. Swept Vertical Stabilizer & Horizontal Tailplanes
  {
    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.lineTo(6.4, 0);
    finShape.lineTo(1.7, 7.6);
    finShape.lineTo(-0.2, 7.6);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.34, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1 });
    finGeo.translate(0, 0, -0.17);
    finGeo.rotateY(Math.PI / 2);
    const fin = new THREE.Mesh(finGeo, wingMat);
    fin.position.set(0, 1.35, -13.6);
    root.add(fin);
    addEdges(fin, lineHi, 20);

    // Horizontal stabilizers
    for (const side of [-1, 1]) {
      const hShape = new THREE.Shape();
      hShape.moveTo(0, 0);
      hShape.lineTo(0.8, 1.9);
      hShape.lineTo(7.1, -1.6);
      hShape.lineTo(7.1, -2.7);
      hShape.lineTo(0, -1.5);
      hShape.closePath();
      const hGeo = new THREE.ExtrudeGeometry(hShape, { depth: 0.22, bevelEnabled: false });
      hGeo.rotateX(Math.PI / 2);
      if (side < 0) {
        hGeo.scale(-1, 1, 1);
        const idx = hGeo.index;
        if (idx) {
          for (let i = 0; i < idx.count; i += 3) {
            const tmp = idx.getX(i + 1);
            idx.setX(i + 1, idx.getX(i + 2));
            idx.setX(i + 2, tmp);
          }
        }
        hGeo.computeVertexNormals();
      }
      const hStab = new THREE.Mesh(hGeo, wingMat);
      hStab.position.set(side * 0.45, 0.55, -17.6);
      hStab.rotation.z = side * 0.11;
      root.add(hStab);
      addEdges(hStab, lineStd, 22);
    }
  }

  // 6. Left Mid-Cabin Exit Door (MED) Plug & Dark Breach Recess (Port +X side, Row 26, z = -5.7 m)
  const breachPos = V3(1.87, 0.18, -5.70);
  // Dark recessed doorway opening on port fuselage (visible when plug is separated)
  const breachBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.24, 0.72), darkMat);
  breachBox.position.set(1.74, 0.18, -5.70);
  root.add(breachBox);
  const breachRimMat = makeLineMat(u, { k: 1.5, col: 'WARN', base: 0.42, glowLen: 40 });
  const breachRim = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.14, 1.28, 0.76), 15), breachRimMat);
  breachRim.position.set(1.89, 0.18, -5.70);
  root.add(breachRim);

  // Articulated MED Plug panel (warm accent when highlighted / separating)
  const plugGroup = new THREE.Group();
  plugGroup.position.copy(breachPos);
  const plugGeo = new THREE.BoxGeometry(0.14, 1.22, 0.68);
  const plugSurf = new THREE.Mesh(
    plugGeo,
    makeSurfMat(u, { base: 0.08, gain: 0.95, rim: 0.9, tint: 'WARM', emissive: 'WARM', emissiveGain: 0.22, glowLen: 40 })
  );
  plugGroup.add(plugSurf);
  const plugEdges = new THREE.LineSegments(new THREE.EdgesGeometry(plugGeo, 12), makeLineMat(u, { k: 1.45, col: 'WARM', base: 0.45 }));
  plugGroup.add(plugEdges);
  // Oval window outline on the outer (+X) face of the plug
  {
    const ov = [];
    for (let i = 0; i < 24; i++) {
      const a0 = (i / 24) * Math.PI * 2, a1 = ((i + 1) / 24) * Math.PI * 2;
      ov.push(
        V3(0.08, 0.18 + Math.sin(a0) * 0.22, Math.cos(a0) * 0.15),
        V3(0.08, 0.18 + Math.sin(a1) * 0.22, Math.cos(a1) * 0.15),
      );
    }
    plugGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ov), makeLineMat(u, { k: 1.2, col: 'WARM', base: 0.4 })));
  }
  root.add(plugGroup);

  // Optional plug motion-echo ghosts
  const plugGhosts = [];
  if (withPlugGhosts) {
    const ghostGeo = new THREE.EdgesGeometry(plugGeo, 12);
    for (let i = 0; i < 6; i++) {
      const gm = makeGhostMat([0.95, 0.77, 0.55]);
      const gl = new THREE.LineSegments(ghostGeo, gm);
      gl.visible = false;
      root.add(gl);
      plugGhosts.push(gl);
    }
  }

  // 7. Optional Retractable Tricycle Landing Gear (for Runway 28L Touchdown)
  const gearGroup = new THREE.Group();
  if (withGear) {
    const strutMat = makeSurfMat(u, { base: 0.07, gain: 0.85, rim: 0.75 });
    const tireMat = makeSurfMat(u, { base: 0.025, gain: 0.50, rim: 0.45 });
    const mkWheel = (x, y, z, r, w) => {
      const wg = new THREE.CylinderGeometry(r, r, w, 18);
      wg.rotateZ(Math.PI / 2);
      const m = new THREE.Mesh(wg, tireMat);
      m.position.set(x, y, z);
      gearGroup.add(m);
      addEdges(m, lineStd, 28);
    };
    // Nose gear (z = +15.8)
    const nStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.05, 10), strutMat);
    nStrut.position.set(0, -2.55, 15.8);
    gearGroup.add(nStrut);
    addEdges(nStrut, lineHi, 25);
    mkWheel(-0.24, -3.55, 15.8, 0.38, 0.20);
    mkWheel(0.24, -3.55, 15.8, 0.38, 0.20);

    // Main landing gear (left & right, x = +-2.85, z = -0.8)
    for (const s of [-1, 1]) {
      const mStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.45, 12), strutMat);
      mStrut.position.set(s * 2.85, -2.25, -0.8);
      gearGroup.add(mStrut);
      addEdges(mStrut, lineHi, 25);
      const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 8), strutMat);
      brace.position.set(s * 2.15, -1.75, -0.8);
      brace.rotation.z = s * 0.58;
      gearGroup.add(brace);
      mkWheel(s * 2.85 - 0.34, -3.48, -0.8, 0.56, 0.30);
      mkWheel(s * 2.85 + 0.34, -3.48, -0.8, 0.56, 0.30);
    }
    root.add(gearGroup);
  }

  return {
    root,
    plugGroup,
    plugGhosts,
    breachPos,
    breachRim,
    gearGroup,
  };
}
