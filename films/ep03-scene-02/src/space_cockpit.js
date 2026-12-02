// Space 2a: Boeing 737-9 MAX Flight Deck Interior (Shot 3: Decompression Blast & Cockpit Door Slam)
// Space 2b: Macro 3D Mode Control Panel (MCP) Autopilot Glareshield (Shot 5: 23,000 -> 10,000 ft Twist)
import * as THREE from 'three';
import {
  makeScanUniforms, makeSurfMat, makeLineMat, makeGhostMat,
  buildSlipstream, addEdges,
} from './shaders.js';
import { T } from './timeline.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = x => x * x * (3 - 2 * x);
const eo = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, k) => a + (b - a) * k;

// ---------------------------------------------------------------- Space 2a: 737-9 MAX Flight Deck
export function buildCockpitSpace() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const u = makeScanUniforms(V3(0.0, 0.15, -1.0), V3(0.35, 0.72, 0.58));
  u.fadeNear.value = 0.8;

  const darkPanel = makeSurfMat(u, { base: 0.036, gain: 0.46, rim: 0.48, glowLen: 5, trailLen: 30, beamW: 0.22 });
  const midPanel  = makeSurfMat(u, { base: 0.052, gain: 0.54, rim: 0.58, glowLen: 5, trailLen: 30, beamW: 0.22 });
  const doorMat   = makeSurfMat(u, { base: 0.064, gain: 0.62, rim: 0.72, glowLen: 5, trailLen: 30, beamW: 0.22 });
  const maskMat   = makeSurfMat(u, { base: 0.12, gain: 0.90, rim: 0.85, tint: 'WARM', emissive: 'WARM', emissiveGain: 0.32, glowLen: 8, trailLen: 40, beamW: 0.25 });

  const lineDim = makeLineMat(u, { k: 0.55, base: 0.18, glowLen: 8, trailLen: 40, beamW: 0.35 });
  const lineStd = makeLineMat(u, { k: 1.05, base: 0.30, glowLen: 8, trailLen: 40, beamW: 0.35 });
  const lineHi  = makeLineMat(u, { k: 1.45, base: 0.42, glowLen: 8, trailLen: 40, beamW: 0.35 });
  const lineWarm = makeLineMat(u, { k: 1.50, col: 'WARM', base: 0.48, glowLen: 8, trailLen: 40, beamW: 0.35 });

  const put = (geo, mat, x, y, z, { rx = 0, ry = 0, rz = 0, edge = lineStd, parent = scene } = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    if (edge) addEdges(m, edge, 20);
    return m;
  };

  // Floor & curved cockpit ceiling ribs (cockpit spans x = [-1.45, +1.45], y = [0, 2.05], z = [-2.1 (bulkhead) to +1.8 (nose)])
  {
    const segs = [];
    for (let x = -1.5; x <= 1.5; x += 0.30) segs.push(V3(x, 0, -5.8), V3(x, 0, 1.6));
    for (let z = -5.8; z <= 1.6; z += 0.35) segs.push(V3(-1.5, 0, z), V3(1.5, 0, z));
    // Curved ceiling frame arches inside cockpit & forward cabin beyond
    for (const z of [-5.2, -4.0, -3.0, -2.1, -1.2, -0.3, 0.6]) {
      for (let i = 0; i < 16; i++) {
        const a0 = -0.15 + (Math.PI + 0.30) * (i / 16);
        const a1 = -0.15 + (Math.PI + 0.30) * ((i + 1) / 16);
        segs.push(
          V3(Math.cos(a0) * 1.46, 0.85 + Math.sin(a0) * 1.22, z),
          V3(Math.cos(a1) * 1.46, 0.85 + Math.sin(a1) * 1.22, z),
        );
      }
    }
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segs), lineDim));
  }

  // Overhead switch panel (above forward seats, visible top-right)
  put(new THREE.BoxGeometry(1.45, 0.14, 1.35), midPanel, 0.0, 1.94, 0.15, { rx: 0.24, edge: lineHi });
  {
    const sw = [];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 10; c++) {
      const x = -0.58 + c * 0.13, z = -0.32 + r * 0.16, y = 1.84 - r * 0.038;
      sw.push(V3(x, y, z), V3(x, y - 0.04, z + 0.01));
    }
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(sw), lineHi));
  }

  // Center Throttle Pedestal & Dual Thrust Levers (tucked cleanly lower-center so bottom-left subtitles stay over dark shadow)
  put(new THREE.BoxGeometry(0.42, 0.50, 1.05), darkPanel, 0.06, 0.25, 0.08, { edge: lineDim });
  put(new THREE.BoxGeometry(0.38, 0.14, 0.42), midPanel, 0.06, 0.54, 0.22, { rx: -0.22, edge: lineStd });
  for (const sx of [-0.01, 0.13]) {
    put(new THREE.CylinderGeometry(0.016, 0.016, 0.26, 8), midPanel, sx, 0.69, 0.20, { rx: 0.25, edge: lineStd });
    put(new THREE.CylinderGeometry(0.028, 0.028, 0.095, 10), midPanel, sx, 0.81, 0.24, { rz: Math.PI / 2, edge: lineStd });
  }

  // Captain (port x=-0.65) and First Officer (starboard x=+0.65) pilot seats (backrests & headrests framing view)
  for (const sx of [-0.66, 0.66]) {
    const sg = new THREE.Group();
    sg.position.set(sx, 0, -0.35);
    put(new THREE.BoxGeometry(0.52, 0.12, 0.50), darkPanel, 0, 0.46, 0.05, { parent: sg });
    put(new THREE.BoxGeometry(0.50, 0.68, 0.11), darkPanel, 0, 0.84, -0.18, { rx: -0.12, parent: sg });
    put(new THREE.BoxGeometry(0.28, 0.20, 0.09), midPanel, 0, 1.28, -0.23, { parent: sg, edge: lineHi });
    put(new THREE.CylinderGeometry(0.06, 0.08, 0.44, 10), darkPanel, 0, 0.22, 0.0, { parent: sg });
    scene.add(sg);
  }

  // Aft Flight-Deck Bulkhead (z = -2.10) with P6 & P18 circuit-breaker walls flanking central doorway (x = [-0.38, +0.38])
  put(new THREE.BoxGeometry(1.06, 2.02, 0.14), darkPanel, -0.91, 1.01, -2.10, { edge: lineStd });
  put(new THREE.BoxGeometry(1.06, 2.02, 0.14), darkPanel,  0.91, 1.01, -2.10, { edge: lineStd });
  put(new THREE.BoxGeometry(0.76, 0.24, 0.14), darkPanel,  0.00, 1.90, -2.10, { edge: lineHi });
  // P6/P18 circuit-breaker pin grids on both aft bulkhead panels
  {
    const cb = [];
    for (const side of [-1, 1]) {
      for (let r = 0; r < 10; r++) for (let c = 0; c < 6; c++) {
        const x = side * (0.54 + c * 0.12), y = 0.65 + r * 0.11;
        cb.push(V3(x - 0.025, y, -2.02), V3(x + 0.025, y, -2.02));
      }
    }
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(cb), lineStd));
  }

  // Door frame jambs glowing crisp echo
  const jambGeo = new THREE.BoxGeometry(0.06, 1.78, 0.18);
  put(jambGeo, midPanel, -0.39, 0.89, -2.10, { edge: lineHi });
  put(jambGeo, midPanel,  0.39, 0.89, -2.10, { edge: lineHi });

  // HERO: Armored Flight-Deck Door pivoted at left jamb (-0.36, 0, -2.04) — swings violently INTO the cockpit (+Z) on decompression!
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.36, 0.02, -2.04);
  scene.add(doorPivot);
  {
    const slab = put(new THREE.BoxGeometry(0.72, 1.74, 0.06), doorMat, 0.36, 0.87, 0.0, { parent: doorPivot, edge: lineHi });
    // Decompression relief louver panel (lower half of armored door)
    put(new THREE.BoxGeometry(0.52, 0.46, 0.08), darkPanel, 0.36, 0.42, 0.0, { parent: doorPivot, edge: lineStd });
    // Upper recessed frame & peephole + latch hardware
    put(new THREE.BoxGeometry(0.52, 0.56, 0.08), darkPanel, 0.36, 1.24, 0.0, { parent: doorPivot, edge: lineStd });
    put(new THREE.BoxGeometry(0.05, 0.14, 0.10), midPanel, 0.65, 0.90, 0.02, { parent: doorPivot, edge: lineHi });
    // Louver slats lines
    const lv = [];
    for (let i = 0; i < 7; i++) {
      const y = 0.24 + i * 0.06;
      lv.push(V3(0.14, y, 0.045), V3(0.58, y, 0.045));
    }
    doorPivot.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lv), lineHi));
  }

  // 6 Additive Wireframe Motion-Echo Ghosts of the Flight-Deck Door sweeping open!
  const doorGhostGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.72, 1.74, 0.06), 15);
  doorGhostGeo.translate(0.36, 0.87, 0.0);
  const doorGhosts = [];
  for (let i = 0; i < 6; i++) {
    const gm = makeGhostMat([0.70, 0.86, 1.0]);
    const gl = new THREE.LineSegments(doorGhostGeo, gm);
    gl.position.copy(doorPivot.position);
    gl.visible = false;
    scene.add(gl);
    doorGhosts.push(gl);
  }

  // Forward Cabin & Overhead PSU Beyond the Open Doorway (z = -2.4 .. -5.6) + Dropping Oxygen Masks!
  {
    // Forward cabin overhead bins & galley walls framing the deep corridor
    put(new THREE.BoxGeometry(0.55, 1.85, 2.8), darkPanel, -1.08, 0.92, -3.7, { edge: lineDim });
    put(new THREE.BoxGeometry(0.55, 1.85, 2.8), darkPanel,  1.08, 0.92, -3.7, { edge: lineDim });
    put(new THREE.BoxGeometry(0.68, 0.42, 2.8), darkPanel, -0.82, 1.62, -3.7, { edge: lineStd });
    put(new THREE.BoxGeometry(0.68, 0.42, 2.8), darkPanel,  0.82, 1.62, -3.7, { edge: lineStd });
  }

  // 4 Deployed Passenger Oxygen Masks hanging down in the open cabin doorway (warm #F2C48D accent!)
  const masks = [];
  const maskSpecs = [
    { x: -0.18, z: -2.85, len: 0.72, phase: 0.2 },
    { x:  0.14, z: -3.05, len: 0.78, phase: 1.4 },
    { x: -0.06, z: -3.70, len: 0.74, phase: 2.6 },
    { x:  0.22, z: -4.15, len: 0.80, phase: 3.9 },
  ];
  for (const ms of maskSpecs) {
    const mg = new THREE.Group();
    mg.position.set(ms.x, 1.78, ms.z);
    // Flexible lanyard tube + breathing bag + cup
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, ms.len, 6), maskMat);
    tube.position.y = -ms.len * 0.5;
    mg.add(tube);
    const cup = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.11, 12), maskMat);
    cup.position.y = -ms.len;
    cup.rotation.x = Math.PI;
    mg.add(cup);
    addEdges(cup, lineWarm, 18);
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.14, 0.035), maskMat);
    bag.position.y = -ms.len - 0.11;
    mg.add(bag);
    addEdges(bag, lineWarm, 20);
    scene.add(mg);
    masks.push({ group: mg, spec: ms });
  }

  // Roaring cockpit decompression slipstream streaks blasting forward/aft through the doorway!
  const slip = buildSlipstream(14830, 1500, 9.5);
  scene.add(slip.mesh);

  // Door kinematics: slammed violently open at T.blast (12.48s) from 0 deg -> ~102 deg with realistic wall-stop bounce!
  function doorAngleAt(t) {
    if (t <= T.blast) return 0.0;
    const k = seg(t, T.blast, T.doorHitStop); // 0.34 s violent swing
    const openMax = 1.76; // ~101 degrees inward toward port cockpit wall (-X, +Z)
    if (k < 1) return openMax * Math.pow(k, 0.55); // explosive initial acceleration
    const after = t - T.doorHitStop;
    // Heavy damped recoil bounce off the bulkhead stop + high-wind flutter
    const bounce = -0.18 * Math.exp(-after * 4.2) * Math.abs(Math.sin(after * 16.5));
    const flutter = 0.03 * Math.sin(t * 21.0) + 0.018 * Math.sin(t * 37.0);
    return openMax + bounce + flutter;
  }

  function update(t) {
    // Fast scan sweep washing across flight deck from forward to aft on cut
    u.S.value = -1.5 + 8.5 * eo(seg(t, T.s3, T.s3 + 1.1));
    u.SP.value = 18.0; // interior visible immediately on hard cut
    u.BI.value = 1.0 - 0.55 * seg(t, T.s3 + 0.9, T.s4);
    u.AMB.value = 1.05;
    u.RL.value = 1.05;

    // Radial decompression shockwave ping at T.blast (controlled intensity — zero white-out)
    const bk = t - T.blast;
    if (bk > 0 && bk < 2.0) {
      u.origin.value.set(0, 0.9, -2.1);
      u.PR_.value = bk * 6.5;
      u.PA.value = Math.exp(-bk / 0.45) * 0.68 * seg(bk, 0, 0.03);
    } else {
      u.PR_.value = 0; u.PA.value = 0;
    }

    const ang = doorAngleAt(t);
    doorPivot.rotation.y = ang; // positive Y swings +X edge forward into +Z (into cockpit!)

    // Update 6 wireframe motion-echoes trailing the slammed door
    const echoEnv = seg(t, T.blast, T.blast + 0.06) * (1 - seg(t, T.doorHitStop + 0.25, T.doorHitStop + 1.6));
    doorGhosts.forEach((gl, i) => {
      const lagAng = doorAngleAt(t - 0.055 * (i + 1));
      const sep = Math.abs(ang - lagAng);
      const a = echoEnv * 0.55 * Math.pow(0.74, i) * clamp(sep * 2.4);
      gl.rotation.y = lagAng;
      gl.material.uniforms.gA.value = a;
      gl.visible = a > 0.005;
    });

    // Drop & violently sway oxygen masks after T.blast + 0.25s
    const dropK = eo(seg(t, T.blast + 0.22, T.blast + 0.95));
    for (const m of masks) {
      m.group.visible = dropK > 0.02;
      m.group.scale.y = Math.max(0.01, dropK);
      const gust = Math.sin(t * 14.5 + m.spec.phase) * 0.28 + Math.sin(t * 23.0 + m.spec.phase * 1.7) * 0.14;
      m.group.rotation.x = -0.35 * dropK + gust * 0.55; // blown aft/forward in decompression wind
      m.group.rotation.z = Math.cos(t * 11.2 + m.spec.phase) * 0.24;
    }

    // Roaring slipstream streaks tearing out from cockpit into cabin (-Z)
    const windOn = seg(t, T.blast, T.blast + 0.18);
    slip.uniforms.A.value = 0.85 * windOn;
    slip.uniforms.vdir.value.set(0.06, -0.04, -1.0).normalize();
    slip.uniforms.len.value = 1.65;
    slip.uniforms.center.value.set(0, 1.0, -1.2);
    slip.uniforms.off.value.set(0, 0, -t * 24.0);

    doorPivot.updateMatrixWorld(true);
    const doorTagPt = V3(0.55, 1.35, 0.04).applyMatrix4(doorPivot.matrixWorld);
    const maskTagPt = V3(0.14, 1.12, -3.05);
    return { doorTagPt, maskTagPt };
  }

  function camAt(t) {
    // Medium interior from forward-starboard looking slightly aft-port straight toward armored door & cabin masks
    const k = seg(t, T.s3, T.s4);
    const jolt = Math.exp(-Math.max(0, t - T.blast) * 5.0) * (t >= T.blast ? 1 : 0);
    const pos = V3(lerp(0.52, 0.34, k), lerp(1.22, 1.16, k), lerp(0.88, 0.38, k));
    const look = V3(lerp(-0.18, -0.05, k), lerp(1.04, 1.08, k), -2.55);
    return {
      pos,
      look,
      fov: 48,
      shake: 0.005 + 0.022 * jolt + 0.007 * seg(t, T.blast, T.blast + 0.4),
    };
  }

  return { scene, u, slip, update, camAt };
}

// ---------------------------------------------------------------- Space 2b: Macro 3D 737 MCP Glareshield (Shot 5)
export function buildMcpSpace() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const u = makeScanUniforms(V3(1.0, 0.15, 0.1), V3(-0.35, 0.75, 0.65));
  u.fadeNear.value = 0.25;

  const faceMat  = makeSurfMat(u, { base: 0.065, gain: 0.85, rim: 0.65, glowLen: 2.5, trailLen: 15, beamW: 0.08 });
  const cowlMat  = makeSurfMat(u, { base: 0.035, gain: 0.65, rim: 0.55, glowLen: 2.5, trailLen: 15, beamW: 0.08 });
  const knobMat  = makeSurfMat(u, { base: 0.11, gain: 1.10, rim: 0.95, tint: 'WARM', emissive: 'WARM', emissiveGain: 0.18, glowLen: 2.5, trailLen: 15, beamW: 0.08 });
  const btnMat   = makeSurfMat(u, { base: 0.09, gain: 0.95, rim: 0.75, glowLen: 2.5, trailLen: 15, beamW: 0.08 });
  const darkWin  = makeSurfMat(u, { base: 0.012, gain: 0.25, rim: 0.25, glowLen: 2.5, trailLen: 15, beamW: 0.08 });

  const lineDim  = makeLineMat(u, { k: 0.60, base: 0.22, glowLen: 3, trailLen: 18, beamW: 0.10 });
  const lineStd  = makeLineMat(u, { k: 1.05, base: 0.32, glowLen: 3, trailLen: 18, beamW: 0.10 });
  const lineHi   = makeLineMat(u, { k: 1.50, base: 0.45, glowLen: 3, trailLen: 18, beamW: 0.10 });
  const lineWarm = makeLineMat(u, { k: 1.65, col: 'WARM', base: 0.55, glowLen: 3, trailLen: 18, beamW: 0.10 });

  const mcp = new THREE.Group();
  mcp.rotation.x = -0.22; // authentic backward tilt of 737 MCP faceplate
  scene.add(mcp);

  const put = (geo, mat, x, y, z, { rx = 0, ry = 0, rz = 0, edge = lineStd, parent = mcp } = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    if (edge) addEdges(m, edge, 20);
    return m;
  };

  // Main Boeing 737 MCP faceplate + overhanging padded glareshield cowl
  put(new THREE.BoxGeometry(3.2, 0.86, 0.22), faceMat, 0, 0, -0.11, { edge: lineHi });
  put(new THREE.BoxGeometry(3.45, 0.16, 0.72), cowlMat, 0, 0.49, 0.14, { edge: lineStd });
  put(new THREE.BoxGeometry(3.45, 0.12, 0.42), cowlMat, 0, -0.49, -0.02, { edge: lineDim });

  // Flanking instrument windows (IAS/MACH left, HEADING mid-left, ALTITUDE hero center, VERT SPEED right)
  const winSpecs = [
    { x: -1.10, w: 0.46, hero: false },
    { x: -0.56, w: 0.42, hero: false },
    { x:  0.04, w: 0.62, hero: true  }, // ALTITUDE HERO WINDOW
    { x:  0.76, w: 0.48, hero: false },
  ];
  for (const ws of winSpecs) {
    put(new THREE.BoxGeometry(ws.w + 0.06, 0.22, 0.05), faceMat, ws.x, 0.22, 0.015, { edge: ws.hero ? lineWarm : lineStd });
    put(new THREE.BoxGeometry(ws.w, 0.17, 0.02), darkWin, ws.x, 0.22, 0.032, { edge: ws.hero ? lineWarm : lineDim });
  }

  // Flanking knobs (IAS, HDG, V/S thumbwheel) & lighted autopilot pushbuttons (LVL CHG, ALT HLD, CMD A)
  for (const kx of [-1.10, -0.56]) {
    put(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 20), faceMat, kx, -0.10, 0.08, { rx: Math.PI / 2, edge: lineStd });
  }
  // V/S thumbwheel right
  put(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 20), faceMat, 0.76, -0.10, 0.03, { rz: Math.PI / 2, edge: lineStd });
  // Pushbuttons row below knobs
  for (const bx of [-1.26, -0.94, -0.56, -0.26, 0.34, 0.76, 1.18]) {
    put(new THREE.BoxGeometry(0.16, 0.11, 0.06), btnMat, bx, -0.31, 0.03, { edge: Math.abs(bx - 0.34) < 0.05 || Math.abs(bx - 1.18) < 0.05 ? lineWarm : lineStd });
  }

  // HERO CENTERPIECE: Knurled Cylindrical ALTITUDE Selector Knob at (0.04, -0.10, 0.0)
  const knobGroup = new THREE.Group();
  knobGroup.position.set(0.04, -0.10, 0.02);
  mcp.add(knobGroup);

  // Stationary outer bezel collar + directional tick ring
  put(new THREE.CylinderGeometry(0.175, 0.185, 0.05, 32), faceMat, 0.04, -0.10, 0.025, { rx: Math.PI / 2, edge: lineHi });
  {
    const ticks = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r0 = 0.205, r1 = i % 3 === 0 ? 0.235 : 0.22;
      ticks.push(V3(0.04 + Math.cos(a) * r0, -0.10 + Math.sin(a) * r0, 0.008), V3(0.04 + Math.cos(a) * r1, -0.10 + Math.sin(a) * r1, 0.008));
    }
    mcp.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ticks), lineStd));
  }

  // Rotating milled aluminum knob body + 24 longitudinal knurling flutes + pointer index notch!
  const knobCore = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.145, 0.22, 24), knobMat);
  knobCore.rotation.x = Math.PI / 2;
  knobCore.position.z = 0.12;
  knobGroup.add(knobCore);
  addEdges(knobCore, lineWarm, 18);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.135, 0.04, 24), knobMat);
  cap.rotation.x = Math.PI / 2;
  cap.position.z = 0.245;
  knobGroup.add(cap);
  addEdges(cap, lineWarm, 18);

  // Knurling flutes + bold index pointer line so rotation reads unmistakably on every frame!
  const knurlPts = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = 0.146;
    knurlPts.push(V3(Math.cos(a) * r, Math.sin(a) * r, 0.02), V3(Math.cos(a) * r, Math.sin(a) * r, 0.22));
  }
  // Index pointer bar on knob face
  knurlPts.push(V3(0, 0.01, 0.268), V3(0, 0.102, 0.268), V3(-0.01, 0.01, 0.268), V3(-0.01, 0.102, 0.268), V3(0.01, 0.01, 0.268), V3(0.01, 0.102, 0.268));
  const knurlGeo = new THREE.BufferGeometry().setFromPoints(knurlPts);
  knobGroup.add(new THREE.LineSegments(knurlGeo, lineWarm));

  // 6 Rotational Wireframe Motion-Echo Ghosts around the turning ALTITUDE knob
  const knobGhosts = [];
  for (let i = 0; i < 6; i++) {
    const gm = makeGhostMat([0.95, 0.77, 0.55]);
    const gl = new THREE.LineSegments(knurlGeo, gm);
    gl.position.copy(knobGroup.position);
    gl.visible = false;
    mcp.add(gl);
    knobGhosts.push(gl);
  }

  // World-space corners of the recessed ALTITUDE LED window for exact 2D overlay projection
  const altWinLocal = [
    V3(0.04 - 0.30, 0.22 + 0.08, 0.045),
    V3(0.04 + 0.30, 0.22 + 0.08, 0.045),
    V3(0.04 + 0.30, 0.22 - 0.08, 0.045),
    V3(0.04 - 0.30, 0.22 - 0.08, 0.045),
  ];

  // Deterministic knob rotation & selected MCP altitude (23,000 -> 10,000 ft between dialStart & dialEnd)
  function dialStateAt(t) {
    const k = seg(t, T.dialStart, T.dialEnd);
    const eased = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    // Quantize readout in authentic 100-ft MCP steps (23000 -> 10000)
    const rawAlt = lerp(23000, 10000, eased);
    const selAlt = Math.round(rawAlt / 100) * 100;
    // Counter-clockwise twist (+Z rotation looking at front face = CCW!) — 9 full turns
    const spin = eased * Math.PI * 2 * 9.0;
    return { k, eased, selAlt, spin };
  }

  function update(t) {
    u.S.value = -2.2 + 4.8 * eo(seg(t, T.s5 - 0.1, T.s5 + 1.1));
    u.SP.value = 10.0;
    u.BI.value = 0.9 - 0.45 * seg(t, T.s5 + 1.0, T.s6);
    u.AMB.value = 1.1;
    u.RL.value = 1.1;

    // Detent lock flash pulse when altitude hits 10,000 ft at dialEnd
    const lk = t - T.dialEnd;
    if (lk > 0 && lk < 1.8) {
      u.origin.value.set(0.04, -0.10, 0.0);
      u.PR_.value = lk * 2.2;
      u.PA.value = Math.exp(-lk / 0.45) * 1.8 * seg(lk, 0, 0.04);
    } else {
      u.PR_.value = 0; u.PA.value = 0;
    }

    const ds = dialStateAt(t);
    knobGroup.rotation.z = ds.spin;

    // Rotational wireframe motion-echoes while knob is actively spinning
    const spinning = seg(t, T.dialStart, T.dialStart + 0.15) * (1 - seg(t, T.dialEnd, T.dialEnd + 0.35));
    knobGhosts.forEach((gl, i) => {
      const lag = dialStateAt(t - 0.032 * (i + 1));
      const a = spinning * 0.42 * Math.pow(0.75, i);
      gl.rotation.z = lag.spin;
      gl.material.uniforms.gA.value = a;
      gl.visible = a > 0.005;
    });

    mcp.updateMatrixWorld(true);
    const winWorld = altWinLocal.map(v => v.clone().applyMatrix4(mcp.matrixWorld));
    const knobWorld = V3(0.04, -0.10, 0.25).applyMatrix4(mcp.matrixWorld);
    return { selAlt: ds.selAlt, dialK: ds.k, winWorld, knobWorld };
  }

  function camAt(t) {
    const k = ss(seg(t, T.s5, T.s6));
    // Macro 3/4 push-in closing smoothly toward the spinning ALTITUDE knob & LED readout
    const pos = V3(lerp(-0.52, -0.16, k), lerp(-0.18, 0.02, k), lerp(1.62, 1.14, k));
    const look = V3(lerp(0.02, 0.04, k), lerp(0.04, 0.06, k), 0.02);
    return { pos, look, fov: 36, shake: 0.0028 };
  }

  return { scene, u, update, camAt };
}
