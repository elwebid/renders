// Space 5: Macro Forensic MED Door-Plug Inner Frame & Four Unmarred Bolt Bores (Shot 9 — Signature Shot, 59.70 - 75.00 s)
// High-detail structural reconstruction of the recovered Boeing 737-9 MAX left MED plug frame:
//   - 12 paired stop fittings (6 forward, 6 aft) + 5 horizontal stiffener ribs + oval window cutout
//   - 4 precision retention bolt collars (2 upper guide-track bolts + 2 lower arrestor bolts)
//   - Inside each bore: crisp, UNBROKEN warm #F2C48D circular primer/paint witness ring (zero shear marks!)
//   - 4 coaxial wireframe ghost bolts that pulse crimson and dissolve out at T.boltsVanish (67.40 s)
//   - Axial pull-back (70.10 - 75.00 s) leaving all 12 stop fittings in cold blue rim light fading toward black.
import * as THREE from 'three';
import {
  makeScanUniforms, SCAN_GLSL, LINE_AA, makeSurfMat, makeLineMat, addEdges,
} from './shaders.js';
import { T } from './timeline.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = x => x * x * (3 - 2 * x);
const eo = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, k) => a + (b - a) * k;

export function buildForensicSpace() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const u = makeScanUniforms(V3(1.0, 0.25, 0.1), V3(-0.35, 0.55, 0.75));
  u.fadeNear.value = 0.3;

  const frameMat = makeSurfMat(u, { base: 0.065, gain: 0.90, rim: 0.85, glowLen: 2.8, trailLen: 20, beamW: 0.14 });
  const skinMat  = makeSurfMat(u, { base: 0.030, gain: 0.55, rim: 0.55, glowLen: 2.8, trailLen: 20, beamW: 0.14, panelU: 12, panelV: 20 });
  const bossMat  = makeSurfMat(u, { base: 0.095, gain: 1.05, rim: 0.95, glowLen: 2.8, trailLen: 20, beamW: 0.12 });
  const padMat   = makeSurfMat(u, { base: 0.080, gain: 0.95, rim: 0.92, glowLen: 2.8, trailLen: 20, beamW: 0.12 });
  const boreDark = makeSurfMat(u, { base: 0.005, gain: 0.12, rim: 0.10, glowLen: 2.8, trailLen: 20, beamW: 0.12 });

  const lineDim  = makeLineMat(u, { k: 0.55, base: 0.16, glowLen: 3.5, trailLen: 24, beamW: 0.16 });
  const lineStd  = makeLineMat(u, { k: 1.05, base: 0.28, glowLen: 3.5, trailLen: 24, beamW: 0.16 });
  const lineHi   = makeLineMat(u, { k: 1.48, base: 0.42, glowLen: 3.5, trailLen: 24, beamW: 0.16 });

  // 1. Subtle Forensic Reference Calibration Grid Plane behind the suspended door plug (z = -0.75)
  {
    const g = new THREE.PlaneGeometry(14, 9, 1, 1);
    const m = new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 wp; void main() { vec4 w = modelMatrix * vec4(position, 1.0); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: SCAN_GLSL + LINE_AA + /* glsl */`
        varying vec3 wp;
        void main() {
          float d = scanD(wp);
          float db = beamD(wp);
          float grid = (lineAA(wp.x / 0.45, 0.65) + lineAA(wp.y / 0.45, 0.65)) * 0.22;
          float rr = length(wp.xy - origin.xy);
          float ring = lineAA(rr / 0.9, 0.9) * (1.0 - smoothstep(0.10, 0.5, fwidth(rr / 0.9)));
          float pR = length(wp.xy - origin.xy);
          float pg = PA * exp(-pow((pR - PR_) / 0.35, 2.0));
          float pt = pR < PR_ ? PA * exp(-(PR_ - pR) / 2.2) : 0.0;
          float fadeEdge = exp(-dot(wp.xy, wp.xy) / 22.0);
          float a = (grid * (0.35 + glowF(d, 3.0) * 0.5 + pg * 1.1) + ring * (pg * 1.4 + pt * 0.6) + beamF(db, 0.15) * BI * 0.22) * fadeEdge * RL;
          gl_FragColor = vec4(ECHO * a, 1.0);
        }
      `,
    });
    const plane = new THREE.Mesh(g, m);
    plane.position.z = -0.75;
    scene.add(plane);
  }

  // 2. Suspended Precision 3D Boeing 737-9 MAX Left MED Door Plug Frame
  // Dimensions in macro units: width = 1.62, height = 2.68, depth = 0.24
  const plug = new THREE.Group();
  scene.add(plug);

  const W = 1.62, H = 2.68, D = 0.24;
  const put = (geo, mat, x, y, z, { rx = 0, ry = 0, rz = 0, edge = lineStd, parent = plug } = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    if (edge) addEdges(m, edge, 20);
    return m;
  };

  // Back aluminum skin plate
  put(new THREE.BoxGeometry(W, H, 0.04), skinMat, 0, 0, -D / 2, { edge: lineDim });
  // Machined perimeter C-channel rails (left, right, top, bottom)
  put(new THREE.BoxGeometry(0.14, H, D), frameMat, -W / 2 + 0.07, 0, 0, { edge: lineHi });
  put(new THREE.BoxGeometry(0.14, H, D), frameMat,  W / 2 - 0.07, 0, 0, { edge: lineHi });
  put(new THREE.BoxGeometry(W, 0.16, D), frameMat, 0,  H / 2 - 0.08, 0, { edge: lineHi });
  put(new THREE.BoxGeometry(W, 0.16, D), frameMat, 0, -H / 2 + 0.08, 0, { edge: lineHi });

  // 5 Horizontal aluminum structural stiffener ribs across inner cavity
  for (const ry of [-0.94, -0.46, 0.48, 0.94]) {
    put(new THREE.BoxGeometry(W - 0.28, 0.075, 0.16), frameMat, 0, ry, -0.02, { edge: lineStd });
  }
  // Vertical window surround struts & oval passenger window frame cutout
  for (const sx of [-0.42, 0.42]) {
    put(new THREE.BoxGeometry(0.06, 0.90, 0.14), frameMat, sx, 0.01, -0.02, { edge: lineStd });
  }
  {
    const ov = [];
    for (let i = 0; i < 32; i++) {
      const a0 = (i / 32) * Math.PI * 2, a1 = ((i + 1) / 32) * Math.PI * 2;
      for (const z of [-0.08, 0.08]) {
        ov.push(
          V3(Math.cos(a0) * 0.30, 0.01 + Math.sin(a0) * 0.39, z),
          V3(Math.cos(a1) * 0.30, 0.01 + Math.sin(a1) * 0.39, z),
        );
      }
      if (i % 4 === 0) {
        ov.push(
          V3(Math.cos(a0) * 0.30, 0.01 + Math.sin(a0) * 0.39, -0.08),
          V3(Math.cos(a0) * 0.30, 0.01 + Math.sin(a0) * 0.39,  0.08),
        );
      }
    }
    plug.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ov), lineHi));
  }

  // 12 PAIRED STOP FITTINGS (6 left/forward, 6 right/aft) — key setup for the 153-flight paradox!
  const stopPadY = [-1.04, -0.62, -0.20, 0.22, 0.64, 1.04];
  for (const sx of [-1, 1]) {
    for (const py of stopPadY) {
      put(new THREE.BoxGeometry(0.11, 0.14, 0.18), padMat, sx * (W / 2 + 0.055), py, 0.0, { edge: lineHi });
    }
  }

  // 3. THE FOUR RETENTION BOLT LOCATIONS (2 Upper Guide-Track Bolts + 2 Lower Arrestor Bolts)
  // Positioned prominently on the machined corner bracket bosses so macro inspection & full-frame reveal both read crisply!
  const BORE_SPECS = [
    { id: 'UL', label: 'UPPER GUIDE BOLT · FWD',  x: -0.64, y:  1.12 },
    { id: 'UR', label: 'UPPER GUIDE BOLT · AFT',  x:  0.64, y:  1.12 },
    { id: 'LL', label: 'LOWER ARRESTOR · FWD',    x: -0.64, y: -1.12 },
    { id: 'LR', label: 'LOWER ARRESTOR · AFT',    x:  0.64, y: -1.12 },
  ];

  // Shared custom material for unbroken warm #F2C48D circular paint witness rings inside each bore
  const paintRingMat = new THREE.ShaderMaterial({
    uniforms: { ...u, paintGlow: { value: 1.0 } },
    vertexShader: `varying vec3 wp; varying vec3 nrm; void main() { vec4 w = modelMatrix * vec4(position, 1.0); wp = w.xyz; nrm = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: SCAN_GLSL + /* glsl */`
      uniform float paintGlow;
      varying vec3 wp;
      varying vec3 nrm;
      void main() {
        float d = scanD(wp);
        float seen = step(0.0, d);
        vec3 n = normalize(nrm);
        vec3 V = normalize(camPos - wp);
        float rm = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 2.2);
        // Clean unbroken circular primer/paint ring (warm accent #F2C48D — zero chipping or thread shear)
        vec3 col = WARM * (0.58 + 0.45 * clamp(dot(n, L), 0.0, 1.0) + 0.40 * rm) * paintGlow;
        col += vec3(1.0) * beamF(beamD(wp), 0.14) * BI * 0.55;
        gl_FragColor = vec4(col * seen, 1.0);
      }
    `,
  });

  const bores = [];
  for (const bs of BORE_SPECS) {
    const bg = new THREE.Group();
    bg.position.set(bs.x, bs.y, 0.12);
    plug.add(bg);

    // Machined heavy mounting flange & outer boss collar
    put(new THREE.BoxGeometry(0.32, 0.30, 0.08), bossMat, 0, 0, -0.02, { parent: bg, edge: lineHi });
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.128, 0.09, 28, 1, true), bossMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.z = 0.04;
    bg.add(collar);
    addEdges(collar, lineHi, 22);

    // Deep dark hollow bore interior (proving nothing occupies the hole!)
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.14, 24), boreDark);
    hole.rotation.x = Math.PI / 2;
    hole.position.z = 0.015;
    bg.add(hole);

    // UNMARRED INTACT PRIMER/PAINT WITNESS RING lining the chamfered bore lip!
    const paintTorus = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.017, 14, 36), paintRingMat);
    paintTorus.position.z = 0.082;
    bg.add(paintTorus);

    // Second inner pristine paint ring deeper inside the bore sleeve
    const innerPaint = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.008, 10, 32), paintRingMat);
    innerPaint.position.z = 0.045;
    bg.add(innerPaint);

    // Coaxial Wireframe Ghost Bolt (hex head + threaded shank + washer) hovering in front of bore — dissolves at T.boltsVanish!
    const boltPts = [];
    // Hex head at z = +0.26..+0.34
    for (let i = 0; i < 6; i++) {
      const a0 = (i / 6) * Math.PI * 2, a1 = ((i + 1) / 6) * Math.PI * 2;
      const rh = 0.105;
      boltPts.push(
        V3(Math.cos(a0) * rh, Math.sin(a0) * rh, 0.24), V3(Math.cos(a1) * rh, Math.sin(a1) * rh, 0.24),
        V3(Math.cos(a0) * rh, Math.sin(a0) * rh, 0.32), V3(Math.cos(a1) * rh, Math.sin(a1) * rh, 0.32),
        V3(Math.cos(a0) * rh, Math.sin(a0) * rh, 0.24), V3(Math.cos(a0) * rh, Math.sin(a0) * rh, 0.32),
      );
    }
    // Threaded shank cylinders z = +0.06..+0.24
    for (let k = 0; k < 5; k++) {
      const zz = 0.08 + k * 0.036;
      for (let i = 0; i < 16; i++) {
        const a0 = (i / 16) * Math.PI * 2, a1 = ((i + 1) / 16) * Math.PI * 2;
        boltPts.push(V3(Math.cos(a0) * 0.066, Math.sin(a0) * 0.066, zz), V3(Math.cos(a1) * 0.066, Math.sin(a1) * 0.066, zz));
      }
    }
    // Axis centerline
    boltPts.push(V3(0, 0, -0.02), V3(0, 0, 0.38));

    const ghostMat = new THREE.ShaderMaterial({
      uniforms: { gA: { value: 0.0 }, col: { value: new THREE.Vector3(0.70, 0.86, 1.0) } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float gA; uniform vec3 col; void main() { if (gA < 0.004) discard; gl_FragColor = vec4(col * gA, 1.0); }`,
    });
    const ghostBolt = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(boltPts), ghostMat);
    bg.add(ghostBolt);

    // Stark Crimson Empty-Bore Target Reticle (ignites as each ghost bolt dissolves!)
    const retPts = [];
    for (let i = 0; i < 32; i++) {
      const a0 = (i / 32) * Math.PI * 2, a1 = ((i + 1) / 32) * Math.PI * 2;
      if (i % 2 === 0) retPts.push(V3(Math.cos(a0) * 0.155, Math.sin(a0) * 0.155, 0.095), V3(Math.cos(a1) * 0.155, Math.sin(a1) * 0.155, 0.095));
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      retPts.push(V3(dx * 0.135, dy * 0.135, 0.095), V3(dx * 0.205, dy * 0.205, 0.095));
    }
    const retMat = new THREE.ShaderMaterial({
      uniforms: { rA: { value: 0.0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float rA; void main() { if (rA < 0.004) discard; gl_FragColor = vec4(vec3(1.0, 0.55, 0.47) * rA, 1.0); }`,
    });
    const reticle = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(retPts), retMat);
    bg.add(reticle);

    bores.push({ spec: bs, group: bg, ghostBolt, ghostMat, reticle, retMat });
  }

  function update(t) {
    // Slow subtle forensic presentation angle — almost dead-on during pull-back so all 4 bores & 12 stop pads shine!
    const pullK = ss(seg(t, T.pullBack - 0.4, 74.2));
    plug.rotation.y = lerp(0.24, 0.06, pullK) + 0.04 * Math.sin((t - T.s9) * 0.45);
    plug.rotation.x = lerp(-0.08, 0.0, pullK);

    // Repeating analytic forensic scan sweeping across the inner frame
    const s1 = -2.2 + 4.8 * eo(seg(t, T.s9 - 0.1, T.s9 + 2.8));
    const s2 = -2.2 + 5.2 * eo(seg(t, T.boltsVanish - 0.1, T.boltsVanish + 2.2));
    if (t >= T.boltsVanish - 0.1) {
      u.S.value = s2;
      u.SP.value = 10.0;
      u.BI.value = 1.15 * (1 - 0.7 * seg(t, T.fadeEcho, 75.0));
    } else {
      u.S.value = s1;
      u.SP.value = 10.0;
      u.BI.value = 1.0 - 0.45 * seg(t, T.s9 + 2.6, T.boltsVanish - 0.1);
    }

    // Echoes gradually settle back toward cold darkness at very end (73.8 - 75.0s) — never a hard black cut
    const endFade = 1 - 0.62 * ss(seg(t, T.fadeEcho, 75.0));
    u.AMB.value = 1.05 * endFade;
    u.RL.value = 1.12 * (0.42 + 0.58 * endFade);
    paintRingMat.uniforms.paintGlow.value = (1.15 + 0.25 * Math.sin(t * 3.0)) * (0.55 + 0.45 * endFade);

    // Final deep forensic radial ping at T.finalPing (70.20 s) radiating from plug center across grid
    u.origin.value.set(0, 0, 0);
    const fk = t - T.finalPing;
    if (fk > 0 && fk < 5.0) {
      u.PR_.value = 6.2 * (1 - Math.exp(-fk / 1.4));
      u.PA.value = Math.exp(-fk / 1.9) * 1.45 * seg(fk, 0, 0.06) * endFade;
    } else {
      u.PR_.value = 0; u.PA.value = 0;
    }

    // Animate 4 Ghost Bolts & Crimson Empty-Bore Reticles:
    //   63.8 - 67.4s ("Those four bolts didn't snap in midair"): ghost bolts materialize faintly coaxially
    //   67.4s+ ("They were never installed at all"): staggered crimson flash + forward pull + dissolution into empty reticles!
    bores.forEach((b, i) => {
      const appear = seg(t, 63.6 + i * 0.15, 64.3 + i * 0.15);
      const tVan = T.boltsVanish + i * 0.22;
      const vanish = seg(t, tVan, tVan + 0.55);
      const flash = Math.exp(-Math.pow((t - tVan) / 0.18, 2));

      // Ghost bolt fades in, flashes crimson, slides slightly out, and vanishes completely!
      b.ghostBolt.position.z = 0.08 * eo(vanish);
      b.ghostMat.uniforms.gA.value = appear * (1 - eo(vanish)) * (0.55 + 0.65 * flash);
      b.ghostMat.uniforms.col.value.set(
        lerp(0.70, 1.00, clamp(vanish * 2.5 + flash)),
        lerp(0.86, 0.55, clamp(vanish * 2.5 + flash)),
        lerp(1.00, 0.47, clamp(vanish * 2.5 + flash)),
      );
      b.ghostBolt.visible = b.ghostMat.uniforms.gA.value > 0.005;

      // Crimson empty-bore reticle locks on permanently once ghost bolt dissolves
      b.retMat.uniforms.rA.value = eo(vanish) * (0.85 + 0.15 * Math.sin(t * 5.0 + i)) * (0.45 + 0.55 * endFade);
      b.reticle.visible = b.retMat.uniforms.rA.value > 0.005;
    });

    plug.updateMatrixWorld(true);
    const boreWorld = bores.map(b => ({
      id: b.spec.id,
      label: b.spec.label,
      pos: V3(0, 0, 0.10).applyMatrix4(b.group.matrixWorld),
    }));
    const stopPadWorld = V3(-W / 2 - 0.06, 0.22, 0.05).applyMatrix4(plug.matrixWorld);
    return { boreWorld, stopPadWorld };
  }

  function camAt(t) {
    // Phase A (59.70 - 66.80 s): Macro lateral forensic glide across the upper two unmarred bolt bores (clean sky margin above!)
    // Phase B (66.80 - 70.10 s): Pull-out framing all 4 bores cleanly centered with wide left/right margins for zero text overlap!
    // Phase C (70.10 - 75.00 s): Eerie slow axial pull-back revealing the full unbolted MED door plug & 12 stop fittings!
    if (t < 66.80) {
      const k = ss(seg(t, T.s9, 66.80));
      const pos = V3(lerp(-0.92, 0.72, k), lerp(1.06, 0.90, k), lerp(1.78, 2.25, k));
      const look = V3(lerp(-0.48, 0.42, k), lerp(0.92, 0.76, k), 0.08);
      return { pos, look, fov: 36, shake: 0.0004 };
    }
    const k1 = ss(seg(t, 66.80, T.pullBack));
    const k2 = ss(seg(t, T.pullBack, 74.6));
    const pos = V3(
      lerp(lerp(0.72, 0.04, k1), 0.0, k2),
      lerp(lerp(0.90, 0.04, k1), -0.02, k2),
      lerp(lerp(2.25, 5.15, k1), 6.85, k2),
    );
    const look = V3(
      lerp(lerp(0.42, 0.0, k1), 0.0, k2),
      lerp(lerp(0.76, 0.0, k1), -0.02, k2),
      0.0,
    );
    return { pos, look, fov: lerp(36, 38, k2), shake: 0.0003 };
  }

  return { scene, u, plug, bores, update, camAt };
}
