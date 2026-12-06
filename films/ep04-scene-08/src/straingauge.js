// Space #2: Macro 3D 5-Layer Carbon-Fiber Hull Wall + Bonded Resistive Strain-Gauge Array
// Visualizes Shot 2: "and permanent shifts in its own strain gauges—"
//   - 5 curved filament-wound composite laminae with interlaminar delamination crack
//   - 4 physical 3D bonded foil strain-gauge pads with zigzag resistive grid & coaxial harness
//   - Permanent strain-shift deformation & wireframe after-image ghosts held through Near-Silence #1
import * as THREE from 'three';
import { makeUniforms, sonarSurfMat, sonarLineMat, ghostMat, crackGlowMat, addEdges } from './shaders.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - x, 3);
const eio = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerp = (a, b, k) => a + (b - a) * k;

function buildCurvedSlab(rIn, rOut, x0, x1, a0, a1, segA = 32, segX = 16, cyOffset = -2.25) {
  const pos = [];
  const uv = [];
  const idx = [];
  let vtx = 0;

  const pt = (r, x, a) => [x, Math.cos(a) * r + cyOffset, Math.sin(a) * r];
  const pushQuad = (p00, p10, p11, p01, u0, v0, u1, v1) => {
    pos.push(...p00, ...p10, ...p11, ...p01);
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    idx.push(vtx, vtx + 1, vtx + 2, vtx, vtx + 2, vtx + 3);
    vtx += 4;
  };

  for (let ix = 0; ix < segX; ix++) {
    const ux0 = ix / segX, ux1 = (ix + 1) / segX;
    const xx0 = lerp(x0, x1, ux0), xx1 = lerp(x0, x1, ux1);
    for (let ia = 0; ia < segA; ia++) {
      const va0 = ia / segA, va1 = (ia + 1) / segA;
      const aa0 = lerp(a0, a1, va0), aa1 = lerp(a0, a1, va1);
      pushQuad(pt(rOut, xx0, aa0), pt(rOut, xx1, aa0), pt(rOut, xx1, aa1), pt(rOut, xx0, aa1), ux0, va0, ux1, va1);
      pushQuad(pt(rIn, xx0, aa1), pt(rIn, xx1, aa1), pt(rIn, xx1, aa0), pt(rIn, xx0, aa0), ux0, va1, ux1, va0);
    }
  }
  for (let ia = 0; ia < segA; ia++) {
    const va0 = ia / segA, va1 = (ia + 1) / segA;
    const aa0 = lerp(a0, a1, va0), aa1 = lerp(a0, a1, va1);
    pushQuad(pt(rIn, x0, aa0), pt(rOut, x0, aa0), pt(rOut, x0, aa1), pt(rIn, x0, aa1), 0, va0, 1, va1);
    pushQuad(pt(rIn, x1, aa1), pt(rOut, x1, aa1), pt(rOut, x1, aa0), pt(rIn, x1, aa0), 0, va1, 1, va0);
  }
  for (let ix = 0; ix < segX; ix++) {
    const ux0 = ix / segX, ux1 = (ix + 1) / segX;
    const xx0 = lerp(x0, x1, ux0), xx1 = lerp(x0, x1, ux1);
    pushQuad(pt(rIn, xx1, a0), pt(rOut, xx1, a0), pt(rOut, xx0, a0), pt(rIn, xx0, a0), ux1, 0, ux0, 1);
    pushQuad(pt(rIn, xx0, a1), pt(rOut, xx0, a1), pt(rOut, xx1, a1), pt(rIn, xx1, a1), ux0, 0, ux1, 1);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Build a curved rectangular bonded strain-gauge carrier pad + zigzag resistive grid flush on cylinder arc
function buildStrainGaugePad(rSurf, xc, ac, halfX, halfA, cyOffset) {
  const padGeo = buildCurvedSlab(rSurf, rSurf + 0.014, xc - halfX, xc + halfX, ac - halfA, ac + halfA, 8, 8, cyOffset);

  const pt = (r, x, a) => V3(x, Math.cos(a) * r + cyOffset, Math.sin(a) * r);
  const gridPts = [];
  const nz = 9;
  const rTop = rSurf + 0.017;
  // Zigzag foil resistance pattern inside the pad
  for (let i = 0; i < nz; i++) {
    const u0 = i / nz, u1 = (i + 0.5) / nz, u2 = (i + 1) / nz;
    const x0 = lerp(xc - halfX * 0.78, xc + halfX * 0.78, u0);
    const x1 = lerp(xc - halfX * 0.78, xc + halfX * 0.78, u1);
    const x2 = lerp(xc - halfX * 0.78, xc + halfX * 0.78, u2);
    const aLo = ac - halfA * 0.72;
    const aHi = ac + halfA * 0.72;
    gridPts.push(pt(rTop, x0, aLo), pt(rTop, x0, aHi));
    gridPts.push(pt(rTop, x0, aHi), pt(rTop, x1, aHi));
    gridPts.push(pt(rTop, x1, aHi), pt(rTop, x1, aLo));
    if (i < nz - 1) gridPts.push(pt(rTop, x1, aLo), pt(rTop, x2, aLo));
  }
  // Solder terminal tabs + lead wire running toward RTM bus bar at x = -1.36
  for (const sa of [-halfA * 0.55, halfA * 0.55]) {
    const aLead = ac + sa;
    let prev = pt(rTop, xc - halfX * 0.85, aLead);
    for (let k = 1; k <= 10; k++) {
      const xx = lerp(xc - halfX * 0.85, -1.36, k / 10);
      const cur = pt(rTop + 0.005, xx, aLead);
      gridPts.push(prev, cur);
      prev = cur;
    }
  }
  const gridGeo = new THREE.BufferGeometry().setFromPoints(gridPts);
  return { padGeo, gridGeo, centerLocal: pt(rTop, xc, ac) };
}

export function buildStrainGaugeSpace() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x010306);

  const u = makeUniforms();
  u.D.value.set(1.0, 0.06, 0.0).normalize();
  u.L.value.set(-0.42, 0.86, 0.45).normalize();
  u.pingOrigin.value.set(-0.15, 0.14, 0.20);

  const Lhi = sonarLineMat(u, 1.15, 'ECHO', true);
  const Lmid = sonarLineMat(u, 0.65, 'ECHO', true);
  const Ldim = sonarLineMat(u, 0.30, 'SONAR', true);
  const Lcrim = sonarLineMat(u, 1.35, 'CRIM', true);

  // 1. Lab / Hull Metrology Grid & Concentric Strain Range Rings
  {
    const gPts = [];
    for (let x = -4.5; x <= 4.5; x += 0.45) gPts.push(V3(x, -0.82, -4.5), V3(x, -0.82, 4.5));
    for (let z = -4.5; z <= 4.5; z += 0.45) gPts.push(V3(-4.5, -0.82, z), V3(4.5, -0.82, z));
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gPts), Ldim));

    const rPts = [];
    for (const rad of [1.2, 2.0, 2.8, 3.6]) {
      for (let i = 0; i < 72; i++) {
        const a0 = (i / 72) * Math.PI * 2, a1 = ((i + 1) / 72) * Math.PI * 2;
        rPts.push(V3(Math.cos(a0) * rad, -0.81, Math.sin(a0) * rad), V3(Math.cos(a1) * rad, -0.81, Math.sin(a1) * rad));
      }
    }
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rPts), Lmid));
  }

  // 2. Macro 5-Layer Curved Carbon-Fiber Hull Wall
  const specimen = new THREE.Group();
  scene.add(specimen);

  const CY_OFF = -2.25;
  const R_BASE = 1.88;
  const PLY_THICK = 0.066;
  const PLY_GAP0 = 0.010;
  const X0 = -1.42, X1 = 1.42;
  const A0 = -0.58, A1 = 0.58;

  const layers = [];
  const weaveConfigs = [
    { hoopOnly: true,  helicalSign:  1.0, base: 0.065 },
    { hoopOnly: false, helicalSign:  1.0, base: 0.072 },
    { hoopOnly: false, helicalSign: -1.0, base: 0.075 },
    { hoopOnly: true,  helicalSign:  1.0, base: 0.072 },
    { hoopOnly: false, helicalSign:  1.0, base: 0.068 },
  ];

  for (let i = 0; i < 5; i++) {
    const rIn = R_BASE + i * (PLY_THICK + PLY_GAP0);
    const rOut = rIn + PLY_THICK;
    const cfg = weaveConfigs[i];
    const mat = sonarSurfMat(u, {
      base: cfg.base,
      gain: 1.05,
      rimK: 0.96,
      filament: true,
      hoopOnly: cfg.hoopOnly,
      helicalSign: cfg.helicalSign,
      useLocalXZ: true,
    });
    const geo = buildCurvedSlab(rIn, rOut, X0, X1, A0, A1, 32, 16, CY_OFF);
    const mesh = new THREE.Mesh(geo, mat);
    const grp = new THREE.Group();
    grp.add(mesh);
    addEdges(mesh, i === 2 || i === 3 ? Lhi : Lmid, 24);
    specimen.add(grp);
    layers.push({ grp, idx: i });
  }

  // 3. Glowing Crimson Interlaminar Delamination Crack between L2-L3
  const rCrack = R_BASE + 2 * (PLY_THICK + PLY_GAP0) - PLY_GAP0 * 0.5;
  const crackGroup = new THREE.Group();
  specimen.add(crackGroup);
  const crackMatMain = crackGlowMat();
  {
    const ePts = [], eUvs = [], eIdx = [];
    const nx = 30;
    for (let ix = 0; ix <= nx; ix++) {
      const ux = ix / nx;
      const x = lerp(-1.38, 1.38, ux);
      const jag = Math.sin(ux * 20.0) * 0.014 + Math.cos(ux * 34.0) * 0.008;
      const rLo = rCrack - 0.032 + jag;
      const rHi = rCrack + 0.078 + jag;
      ePts.push(
        x, Math.cos(A1) * rLo + CY_OFF, Math.sin(A1) * rLo,
        x, Math.cos(A1) * rHi + CY_OFF, Math.sin(A1) * rHi
      );
      eUvs.push(ux, 0, ux, 1);
    }
    for (let ix = 0; ix < nx; ix++) {
      const a = ix * 2, b = a + 1, c = a + 2, d = a + 3;
      eIdx.push(a, c, d, a, d, b);
    }
    const eg = new THREE.BufferGeometry();
    eg.setAttribute('position', new THREE.Float32BufferAttribute(ePts, 3));
    eg.setAttribute('uv', new THREE.Float32BufferAttribute(eUvs, 2));
    eg.setIndex(eIdx);
    crackGroup.add(new THREE.Mesh(eg, crackMatMain));

    const cPts = [];
    let prev = null;
    for (let ix = 0; ix <= 32; ix++) {
      const ux = ix / 32;
      const x = lerp(-1.38, 1.38, ux);
      const rE = rCrack + 0.022 + Math.sin(ix * 1.9) * 0.018;
      const cur = V3(x, Math.cos(A1) * rE + CY_OFF, Math.sin(A1) * rE + 0.014);
      if (prev) cPts.push(prev, cur);
      prev = cur;
    }
    crackGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(cPts), Lcrim));
  }

  // 4. 4 Physical Bonded Strain-Gauge Sensor Pads + RTM Bus Bar + Permanent Strain-Shift Ghosts
  const rOuterSkin = R_BASE + 4 * (PLY_THICK + PLY_GAP0) + PLY_THICK + 0.004;
  const padSurfCool = sonarSurfMat(u, { base: 0.10, gain: 1.10, rimK: 1.0, warm: 0.45 });
  const padSurfWarm = sonarSurfMat(u, { base: 0.14, gain: 1.25, rimK: 1.1, warm: 1.0 });
  const gaugeWarmLine = sonarLineMat(u, 1.35, 'WARM', true);
  const gaugeCrimLine = sonarLineMat(u, 1.45, 'CRIM', true);

  // Attach sensors directly to outer Layer 4 group so they physically flex & lift with the delaminating skin!
  const outerLayerGrp = layers[4].grp;
  const gaugeConfigs = [
    { x: -0.62, a:  0.14, hx: 0.16, ha: 0.085 },
    { x:  0.02, a:  0.24, hx: 0.18, ha: 0.092 }, // hero center sensor
    { x:  0.66, a:  0.10, hx: 0.16, ha: 0.085 },
    { x:  0.18, a: -0.22, hx: 0.15, ha: 0.080 },
  ];
  const gauges = [];
  const ghostPads = [];

  for (let i = 0; i < gaugeConfigs.length; i++) {
    const gc = gaugeConfigs[i];
    const built = buildStrainGaugePad(rOuterSkin, gc.x, gc.a, gc.hx, gc.ha, CY_OFF);
    const padMesh = new THREE.Mesh(built.padGeo, padSurfWarm);
    const gridLine = new THREE.LineSegments(built.gridGeo, gaugeWarmLine);
    outerLayerGrp.add(padMesh, gridLine);
    const padEdge = addEdges(padMesh, gaugeWarmLine, 20);
    gauges.push({ padMesh, gridLine, padEdge, centerLocal: built.centerLocal });

    // Permanent strain-offset wireframe after-image ghosts left at pre-shift baseline vs shifted position
    const gMat = ghostMat([1.00, 0.42, 0.34]);
    const gLines = new THREE.LineSegments(built.gridGeo, gMat);
    const gBox = new THREE.LineSegments(new THREE.EdgesGeometry(built.padGeo, 20), gMat);
    specimen.add(gLines, gBox);
    ghostPads.push({ gLines, gBox, gMat, idx: i });
  }

  // RTM Collector Bus Bar at x = -1.38
  {
    const bus = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 0.92), padSurfCool);
    bus.position.set(-1.38, Math.cos(0.05) * rOuterSkin + CY_OFF + 0.03, 0.02);
    outerLayerGrp.add(bus);
    addEdges(bus, Lhi, 22);
  }

  specimen.rotation.set(0.04, -0.28, 0.0);

  let currentSepK = 0.0;

  function update(t, T) {
    u.time.value = t;
    crackMatMain.uniforms.time.value = t;

    // Sonar/ultrasonic scan sweep across the bonded strain-gauge specimen
    const sw = eo(seg(t, T.c2 - 0.15, T.c2 + 1.55));
    u.S.value = lerp(-2.2, 3.0, sw);
    u.BI.value = 1.05 - 0.50 * seg(t, T.c2 + 1.2, T.c2 + 2.4);
    u.RL.value = 1.0;
    u.EST.value = 1.0;

    // Permanent outward delamination & strain-gauge offset at T.shift
    const shiftK = eio(seg(t, T.shift - 0.10, T.shift + 0.95));
    currentSepK = shiftK;

    for (const lyr of layers) {
      // Base slight Dive 80 separation + sharp permanent outward jump on shiftK
      const baseSep = (lyr.idx - 2.0) * 0.030;
      const shiftSep = Math.max(0, lyr.idx - 1) * 0.055 * shiftK;
      lyr.grp.position.set(0, baseSep + shiftSep, 0);
    }

    // Bonded gauge pads switch from warm #F2C48D to crimson #FF8C78 alert tint after permanent shift
    const shifted = t >= T.shift + 0.20;
    for (const gg of gauges) {
      gg.gridLine.material = shifted ? gaugeCrimLine : gaugeWarmLine;
      gg.padEdge.material = shifted ? gaugeCrimLine : gaugeWarmLine;
    }

    // Wireframe baseline ghosts remain anchored at the old pre-shift position -> visually showing permanent shift!
    for (const gp of ghostPads) {
      gp.gLines.visible = shiftK > 0.04;
      gp.gBox.visible = shiftK > 0.04;
      gp.gLines.position.set(0, 0.060, 0);
      gp.gBox.position.set(0, 0.060, 0);
      gp.gMat.uniforms.gA.value = shiftK * 0.55;
    }

    crackMatMain.uniforms.cA.value = 0.45 + 1.25 * shiftK;

    // Acoustic / ultrasonic radial ping right on permanent gauge shift
    u.pingR.value = 0.0;
    u.pingA.value = 0.0;
    const kp = t - T.shift;
    if (kp > 0 && kp < 4.5) {
      u.pingR.value = 5.2 * (1 - Math.exp(-kp / 1.0));
      u.pingA.value = 1.35 * Math.exp(-kp / 1.3) * seg(kp, 0, 0.05);
    }
  }

  function camAt(t, t0, t1) {
    // Macro curved-wall orbit shifting specimen left-of-center so right-side oscilloscope plate sits in clear space
    const k = eio(seg(t, t0, t1));
    const pos = V3(lerp(-2.05, -1.25, k), lerp(0.58, 0.30, k), lerp(4.45, 3.92, k));
    const look = V3(lerp(0.95, 0.88, k), lerp(-0.34, -0.30, k), 0.16);
    return { pos, look, fov: lerp(39.0, 37.5, k), shake: 0.0 };
  }

  return {
    scene,
    u,
    specimen,
    update,
    camAt,
    gaugeWorldPt: () => {
      specimen.updateMatrixWorld(true);
      const lift = (4 - 2.0) * 0.030 + 3 * 0.055 * currentSepK;
      return gauges[1].centerLocal.clone().add(V3(0, lift, 0)).applyMatrix4(specimen.matrixWorld);
    },
    crackWorldPt: () => {
      specimen.updateMatrixWorld(true);
      return V3(-0.20, Math.cos(A1) * (rCrack + 0.02) + CY_OFF, Math.sin(A1) * (rCrack + 0.02)).applyMatrix4(specimen.matrixWorld);
    },
  };
}
