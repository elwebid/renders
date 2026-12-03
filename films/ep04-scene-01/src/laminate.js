// Space #3: NTSB Lab Metrology Chamber — Macro 5-Layer Carbon-Fiber Hull Wall Specimen
// Signature Shot for Episode 4, Scene 1:
//   - 5 separate thick curved filament-wound composite laminae (alternating hoop & ±55-deg helical windings)
//   - Swept by a razor-sharp ultrasonic CT scan plane on "MIR-25-36"
//   - Physically separates radially on "smoking gun—hidden between the hull's five carbon-fiber layers"
//   - Exposes glowing crimson & warm-amber interlaminar delamination cavity + final ultrasonic radial ping
import * as THREE from 'three';
import { makeUniforms, sonarSurfMat, sonarLineMat, crackGlowMat, addEdges } from './shaders.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - x, 3);
const eio = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const lerp = (a, b, k) => a + (b - a) * k;

// Build a clean 6-face curved cylindrical wall slab with independent face vertices (zero shading seams)
function buildCurvedSlab(rIn, rOut, x0, x1, a0, a1, segA = 36, segX = 16, cyOffset = -2.05) {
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
      // Outer arc surface
      pushQuad(pt(rOut, xx0, aa0), pt(rOut, xx1, aa0), pt(rOut, xx1, aa1), pt(rOut, xx0, aa1), ux0, va0, ux1, va1);
      // Inner arc surface (reversed winding)
      pushQuad(pt(rIn, xx0, aa1), pt(rIn, xx1, aa1), pt(rIn, xx1, aa0), pt(rIn, xx0, aa0), ux0, va1, ux1, va0);
    }
  }
  // Curved end-caps at x = x0 and x = x1
  for (let ia = 0; ia < segA; ia++) {
    const va0 = ia / segA, va1 = (ia + 1) / segA;
    const aa0 = lerp(a0, a1, va0), aa1 = lerp(a0, a1, va1);
    pushQuad(pt(rIn, x0, aa0), pt(rOut, x0, aa0), pt(rOut, x0, aa1), pt(rIn, x0, aa1), 0, va0, 1, va1);
    pushQuad(pt(rIn, x1, aa1), pt(rOut, x1, aa1), pt(rOut, x1, aa0), pt(rIn, x1, aa0), 0, va1, 1, va0);
  }
  // Longitudinal cut edges at a = a0 and a = a1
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

export function buildLaminateSpace() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x010306);

  const u = makeUniforms();
  u.D.value.set(1.0, 0.08, 0.0).normalize();
  u.L.value.set(-0.42, 0.86, 0.45).normalize();
  u.pingOrigin.value.set(0.0, 0.12, 0.0);

  const Lhi = sonarLineMat(u, 1.15, 'ECHO', true);
  const Lmid = sonarLineMat(u, 0.65, 'ECHO', true);
  const Ldim = sonarLineMat(u, 0.30, 'SONAR', true);
  const Lwarm = sonarLineMat(u, 1.25, 'WARM', true);
  const Lcrim = sonarLineMat(u, 1.35, 'CRIM', true);

  // 1. Lab Metrology Survey Grid & Concentric Ultrasonic Range Rings
  {
    const gPts = [];
    for (let x = -4.5; x <= 4.5; x += 0.45) gPts.push(V3(x, -0.78, -4.5), V3(x, -0.78, 4.5));
    for (let z = -4.5; z <= 4.5; z += 0.45) gPts.push(V3(-4.5, -0.78, z), V3(4.5, -0.78, z));
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gPts), Ldim));

    const rPts = [];
    for (const rad of [1.2, 2.0, 2.8, 3.6]) {
      for (let i = 0; i < 72; i++) {
        const a0 = (i / 72) * Math.PI * 2, a1 = ((i + 1) / 72) * Math.PI * 2;
        rPts.push(V3(Math.cos(a0) * rad, -0.77, Math.sin(a0) * rad), V3(Math.cos(a1) * rad, -0.77, Math.sin(a1) * rad));
      }
    }
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rPts), Lmid));
  }

  // 2. Macro 5-Layer Curved Carbon-Fiber Hull Specimen
  const specimen = new THREE.Group();
  scene.add(specimen);

  const CY_OFF = -2.25;
  const R_BASE = 1.88;
  const PLY_THICK = 0.068;
  const PLY_GAP0 = 0.010;
  const X0 = -1.42, X1 = 1.42;
  const A0 = -0.60, A1 = 0.60; // ~69-deg arc spanning top curvature

  const layers = [];
  const weaveConfigs = [
    { hoopOnly: true,  helicalSign:  1.0, base: 0.065 }, // L1 inner hoop
    { hoopOnly: false, helicalSign:  1.0, base: 0.072 }, // L2 +55° helical
    { hoopOnly: false, helicalSign: -1.0, base: 0.075 }, // L3 -55° helical (primary delamination shear interface!)
    { hoopOnly: true,  helicalSign:  1.0, base: 0.072 }, // L4 hoop
    { hoopOnly: false, helicalSign:  1.0, base: 0.068 }, // L5 outer +55° protective ply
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
    const geo = buildCurvedSlab(rIn, rOut, X0, X1, A0, A1, 36, 18, CY_OFF);
    const mesh = new THREE.Mesh(geo, mat);
    const grp = new THREE.Group();
    grp.add(mesh);
    addEdges(mesh, i === 1 || i === 2 ? Lhi : Lmid, 24);
    specimen.add(grp);
    layers.push({ grp, rMid: (rIn + rOut) * 0.5, idx: i });
  }

  // 3. Glowing Crimson & Warm-Amber Interlaminar Delamination Cavity (between Layers 2-3 & 3-4)
  const crackGroup = new THREE.Group();
  specimen.add(crackGroup);

  const crackMatMain = crackGlowMat();
  const crackMatSec = crackGlowMat();
  crackMatSec.uniforms.cCore.value.set(0.95, 0.58, 0.30); // warm amber ultrasonic anomaly highlight

  const buildCrackSurface = (rMid, xSpan, aSpan, ampA, mat) => {
    const pts = [];
    const uvs = [];
    const idx = [];
    const nx = 28, na = 24;
    for (let ix = 0; ix <= nx; ix++) {
      const ux = ix / nx;
      const x = lerp(-xSpan, xSpan, ux);
      for (let ia = 0; ia <= na; ia++) {
        const va = ia / na;
        const a = lerp(-aSpan, aSpan, va);
        const ripple = Math.sin(x * 5.2 + a * 9.0) * 0.012 + Math.cos(x * 9.1 - a * 6.0) * 0.008;
        const rr = rMid + ripple * ampA;
        pts.push(x, Math.cos(a) * rr + CY_OFF, Math.sin(a) * rr);
        uvs.push(ux, va);
      }
    }
    for (let ix = 0; ix < nx; ix++) {
      for (let ia = 0; ia < na; ia++) {
        const a = ix * (na + 1) + ia;
        const b = (ix + 1) * (na + 1) + ia;
        const c = b + 1;
        const d = a + 1;
        idx.push(a, b, c, a, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, mat);
    crackGroup.add(m);
    return m;
  };

  // Primary fracture surface between L2 & L3 extending straight out to the front longitudinal cut edge (A1)!
  const rCrack1 = R_BASE + 2 * (PLY_THICK + PLY_GAP0) - PLY_GAP0 * 0.5;
  const rCrack2 = R_BASE + 3 * (PLY_THICK + PLY_GAP0) - PLY_GAP0 * 0.5;
  buildCrackSurface(rCrack1, 1.38, 0.60, 1.0, crackMatMain);
  buildCrackSurface(rCrack2, 1.24, 0.56, 0.7, crackMatSec);

  // Explicit glowing crimson front-edge fracture ribbon right in the open gap at a = A1 (directly facing camera!)
  {
    const ePts = [], eUvs = [], eIdx = [];
    const nx = 32;
    for (let ix = 0; ix <= nx; ix++) {
      const ux = ix / nx;
      const x = lerp(-1.38, 1.38, ux);
      const jag = Math.sin(ux * 22.0) * 0.016 + Math.cos(ux * 37.0) * 0.008;
      const rLo = rCrack1 - 0.035 + jag;
      const rHi = rCrack1 + 0.085 + jag;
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
  }

  // Jagged glowing crimson fracture web lines & branching delamination voids inside the separated cavity
  {
    const cPts = [];
    const wPts = [];
    for (let strand = -2; strand <= 2; strand++) {
      let prev = null;
      for (let ix = 0; ix <= 28; ix++) {
        const ux = ix / 28;
        const x = lerp(-1.38, 1.38, ux);
        const a = 0.25 + strand * 0.14 + Math.sin(ix * 1.45 + strand * 2.1) * 0.045;
        const rr = (strand % 2 === 0 ? rCrack1 : rCrack2) + Math.cos(ix * 2.3 + strand) * 0.015;
        const cur = V3(x, Math.cos(a) * rr + CY_OFF, Math.sin(a) * rr);
        if (prev) (Math.abs(strand) <= 1 ? cPts : wPts).push(prev, cur);
        prev = cur;
      }
    }
    // Front cut-edge crimson crack zig-zag directly inside the opened L2-L3 gap!
    let prevEdge = null;
    for (let ix = 0; ix <= 36; ix++) {
      const ux = ix / 36;
      const x = lerp(-1.38, 1.38, ux);
      const rE = rCrack1 + 0.025 + Math.sin(ix * 1.9) * 0.022;
      const cur = V3(x, Math.cos(A1) * rE + CY_OFF, Math.sin(A1) * rE + 0.015);
      if (prevEdge) cPts.push(prevEdge, cur);
      prevEdge = cur;
    }
    // Diagonal shear cracks bridging across the gap between L2 and L3
    for (let k = 0; k < 14; k++) {
      const ux = (k + 0.5) / 14;
      const x = lerp(-1.26, 1.26, ux);
      const a = 0.55;
      cPts.push(
        V3(x, Math.cos(a) * (rCrack1 - 0.03) + CY_OFF, Math.sin(a) * (rCrack1 - 0.03)),
        V3(x + 0.09, Math.cos(a + 0.04) * (rCrack1 + 0.08) + CY_OFF, Math.sin(a + 0.04) * (rCrack1 + 0.08))
      );
    }
    crackGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(cPts), Lcrim));
    crackGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wPts), Lwarm));
  }

  // Subtle vertical CT / ultrasonic scan sheet rising smoothly through specimen during scan
  const scanSheetMat = new THREE.ShaderMaterial({
    uniforms: { xPos: { value: -2.0 }, alpha: { value: 0.0 } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float alpha; varying vec2 vUv;
      void main() {
        float edge = exp(-pow((vUv.y - 0.5) * 4.0, 2.0)) * 0.35 + 0.25;
        float rim = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        gl_FragColor = vec4(vec3(0.95, 0.77, 0.55) * edge * rim * alpha, 1.0);
      }`,
  });
  const scanSheet = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 1.35, 1, 1), scanSheetMat);
  scanSheet.rotation.y = Math.PI / 2;
  scanSheet.position.set(-2.0, 0.10, 0.0);
  specimen.add(scanSheet);

  // Subtle laboratory presentation angle so cut cross-section AND open interlaminar gap face camera
  specimen.rotation.set(0.02, -0.24, 0.0);

  let currentSepK = 0.0;

  function update(t, T) {
    u.time.value = t;
    crackMatMain.uniforms.time.value = t;
    crackMatSec.uniforms.time.value = t;

    // 1. Ultrasonic CT scan sweep across MIR-25-36
    const sw = eo(seg(t, T.s6 - 0.15, T.s6 + 2.35));
    u.S.value = lerp(-2.2, 3.2, sw);
    u.BI.value = 1.05 - 0.55 * seg(t, T.s6 + 2.0, T.s6 + 3.5);
    u.RL.value = 1.0;
    u.EST.value = 1.0;

    // Second ultrasonic pass sweeps right as lab testing reveals the smoking gun
    const ctPass = seg(t, T.ctSweep0, T.ctSweep1);
    u.SP.value = t >= T.ctSweep0 ? lerp(-2.2, 2.8, eo(ctPass)) : -1e5;
    scanSheet.position.x = lerp(-1.55, 1.55, eo(ctPass));
    scanSheetMat.uniforms.alpha.value = t >= T.ctSweep0 && t <= T.ctSweep1 + 0.2 ? Math.sin(Math.PI * clamp(ctPass)) * 0.55 : 0.0;
    scanSheet.visible = scanSheetMat.uniforms.alpha.value > 0.01;

    // 2. Radial separation of the 5 curved carbon-fiber layers on "smoking gun—hidden between..."
    const sepK = eio(seg(t, T.delamOpen, T.delamOpen + 1.85));
    currentSepK = sepK;
    for (const lyr of layers) {
      // Layer 0 (inner) shifts slightly down, Layer 4 (outer) lifts cleanly up, creating unmistakable 5-layer air gaps
      const spread = (lyr.idx - 2.0) * 0.145 * sepK;
      lyr.grp.position.set(0, spread, 0);
    }

    // 3. Crimson/amber glowing crack emerges cleanly inside the opened interlaminar gap (between L2 and L3!)
    const crA = seg(t, T.delamOpen - 0.15, T.delamOpen + 0.95);
    crackGroup.position.set(0, -0.04 * sepK, 0);
    crackMatMain.uniforms.cA.value = 0.25 + 1.55 * crA;
    crackMatSec.uniforms.cA.value = 0.10 + 1.05 * crA;
    crackGroup.visible = t >= T.s6 + 0.2;

    // 4. Final deep ultrasonic radial ping centered directly on the delamination cavity
    u.pingR.value = 0.0;
    u.pingA.value = 0.0;
    const kp = t - T.finalPing;
    if (kp > 0 && kp < 6.0) {
      u.pingR.value = 5.6 * (1 - Math.exp(-kp / 1.15));
      u.pingA.value = 1.50 * Math.exp(-kp / 1.55) * seg(kp, 0, 0.06);
    }
  }

  function camAt(t, t0, t1, T) {
    // Two-stage macro move:
    //   Stage A (s6 -> delamOpen): angled inspection push-in highlighting MIR-25-36 specimen
    //   Stage B (delamOpen -> end): eye-level view straight into all 5 separated layers, framed cleanly above subtitles!
    const kPush = seg(t, t0, T.delamOpen + 0.3);
    const kLift = eio(seg(t, T.delamOpen - 0.2, t1));
    const e1 = kPush * kPush * (3 - 2 * kPush);

    const pA = V3(lerp(-2.20, -1.70, e1), lerp(0.45, 0.14, e1), lerp(4.45, 3.95, e1));
    const pB = V3(lerp(-1.70, -1.28, kLift), lerp(0.14, -0.08, kLift), lerp(3.95, 3.75, kLift));
    const pos = kLift > 0 ? pA.clone().lerp(pB, kLift) : pA;

    const look = V3(lerp(0.04, 0.02, kLift), lerp(-0.32, -0.40, kLift), 0.22);
    return { pos, look, fov: lerp(39.5, 38.5, kLift), shake: 0.0 };
  }

  // World-space anchor points directly on the front-left cut edge (x = -1.02, a = A1) so L1..L5 ticks touch each layer!
  const layerWorldPt = i => {
    const r = R_BASE + i * (PLY_THICK + PLY_GAP0) + PLY_THICK * 0.5;
    const yLift = (i - 2.0) * 0.145 * currentSepK;
    return V3(-0.98, Math.cos(A1) * r + CY_OFF + yLift, Math.sin(A1) * r).applyMatrix4(specimen.matrixWorld);
  };

  return {
    scene,
    u,
    specimen,
    update,
    camAt,
    layerWorldPt,
    crackWorldPt: () => V3(0.0, Math.cos(A1) * (rCrack1 + 0.02) + CY_OFF - 0.04 * currentSepK, Math.sin(A1) * (rCrack1 + 0.02)).applyMatrix4(specimen.matrixWorld),
  };
}
