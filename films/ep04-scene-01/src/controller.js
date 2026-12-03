// Space #2: Forensic Evidence Turntable — Unbranded 3D Wireless Gamepad
// Strictly honors styles/dark-documentary/STYLE.md & DIRECTOR.md §12 (zero third-party logos or trademarks).
import * as THREE from 'three';
import { makeUniforms, sonarSurfMat, sonarLineMat, addEdges } from './shaders.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, k) => a + (b - a) * k;

export function buildControllerSpace() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x010306);

  const u = makeUniforms();
  u.D.value.set(1.0, 0.0, 0.15).normalize();
  u.L.value.set(-0.35, 0.85, 0.55).normalize();

  const Lhi = sonarLineMat(u, 1.10, 'ECHO', true);
  const Lmid = sonarLineMat(u, 0.62, 'ECHO', true);
  const Ldim = sonarLineMat(u, 0.30, 'SONAR', true);

  const bodyMat = sonarSurfMat(u, { base: 0.075, gain: 0.95, rimK: 0.95 });
  const trimMat = sonarSurfMat(u, { base: 0.048, gain: 0.85, rimK: 0.80 });
  const stickMat = sonarSurfMat(u, { base: 0.095, gain: 1.05, rimK: 1.05 });

  // 1. Forensic Inspection Turntable Grid & Concentric Sonar Range Rings
  {
    const gridPts = [];
    for (let x = -4.0; x <= 4.0; x += 0.5) gridPts.push(V3(x, -0.68, -4.0), V3(x, -0.68, 4.0));
    for (let z = -4.0; z <= 4.0; z += 0.5) gridPts.push(V3(-4.0, -0.68, z), V3(4.0, -0.68, z));
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gridPts), Ldim));

    const ringPts = [];
    for (const rad of [0.95, 1.45, 2.15, 3.00]) {
      for (let i = 0; i < 64; i++) {
        const a0 = (i / 64) * Math.PI * 2, a1 = ((i + 1) / 64) * Math.PI * 2;
        ringPts.push(V3(Math.cos(a0) * rad, -0.67, Math.sin(a0) * rad), V3(Math.cos(a1) * rad, -0.67, Math.sin(a1) * rad));
      }
    }
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ringPts), Lmid));
  }

  // 2. Procedural Unbranded 3D Wireless Gamepad Assembly (centered at origin)
  const pad = new THREE.Group();
  scene.add(pad);

  // Main ergonomic body silhouette (extruded with smooth bevel)
  {
    const s = new THREE.Shape();
    s.moveTo(-0.56, 0.36);
    s.quadraticCurveTo(0.0, 0.42, 0.56, 0.36);
    s.bezierCurveTo(0.76, 0.34, 0.90, 0.14, 0.94, -0.14);
    s.bezierCurveTo(0.98, -0.42, 0.88, -0.58, 0.72, -0.56);
    s.bezierCurveTo(0.56, -0.54, 0.44, -0.32, 0.32, -0.26);
    s.quadraticCurveTo(0.0, -0.22, -0.32, -0.26);
    s.bezierCurveTo(-0.44, -0.32, -0.56, -0.54, -0.72, -0.56);
    s.bezierCurveTo(-0.88, -0.58, -0.98, -0.42, -0.94, -0.14);
    s.bezierCurveTo(-0.90, 0.14, -0.76, 0.34, -0.56, 0.36);

    const extrudeGeo = new THREE.ExtrudeGeometry(s, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 4,
      curveSegments: 24,
    });
    extrudeGeo.center();
    const shell = new THREE.Mesh(extrudeGeo, bodyMat);
    pad.add(shell);
    addEdges(shell, Lhi, 22);
  }

  // Twin Lower Analog Thumbsticks (stems + concave caps + rim rings)
  for (const sx of [-0.30, 0.30]) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.082, 0.14, 20), trimMat);
    stem.rotation.x = Math.PI / 2;
    stem.position.set(sx, -0.06, 0.19);
    pad.add(stem);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.105, 0.045, 24), stickMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(sx, -0.06, 0.26);
    pad.add(cap);
    addEdges(cap, Lhi, 24);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.014, 8, 28), trimMat);
    collar.position.set(sx, -0.06, 0.165);
    pad.add(collar);
    addEdges(collar, Lmid, 24);
  }

  // Left Cross D-Pad (generic 4-way cross + circular well)
  {
    const well = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.165, 0.025, 24), trimMat);
    well.rotation.x = Math.PI / 2;
    well.position.set(-0.56, 0.11, 0.16);
    pad.add(well);
    addEdges(well, Lmid, 24);

    const barH = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.075, 0.045), stickMat);
    barH.position.set(-0.56, 0.11, 0.19);
    pad.add(barH);
    addEdges(barH, Lhi, 20);

    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.24, 0.045), stickMat);
    barV.position.set(-0.56, 0.11, 0.19);
    pad.add(barV);
    addEdges(barV, Lhi, 20);
  }

  // Right 4-Button Diamond Cluster (unbranded cylindrical caps)
  {
    const cx = 0.56, cy = 0.11, rad = 0.11;
    for (const [dx, dy] of [[0, rad], [rad, 0], [0, -rad], [-rad, 0]]) {
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.050, 0.045, 18), stickMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(cx + dx, cy + dy, 0.185);
      pad.add(btn);
      addEdges(btn, Lhi, 20);
    }
  }

  // Central Utility Buttons (unbranded micro pills)
  for (const [bx, by, bw] of [[-0.14, 0.12, 0.06], [0.14, 0.12, 0.06], [0.0, 0.02, 0.09]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.036, 0.03), trimMat);
    b.position.set(bx, by, 0.175);
    pad.add(b);
    addEdges(b, Lhi, 20);
  }

  // Top Shoulder Bumpers (L1/R1) & Rear Triggers (L2/R2)
  for (const sx of [-1, 1]) {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.16), stickMat);
    bumper.position.set(sx * 0.54, 0.39, 0.02);
    bumper.rotation.z = -sx * 0.12;
    pad.add(bumper);
    addEdges(bumper, Lhi, 20);

    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.13), trimMat);
    trigger.position.set(sx * 0.54, 0.43, -0.10);
    trigger.rotation.x = -0.35;
    trigger.rotation.z = -sx * 0.12;
    pad.add(trigger);
    addEdges(trigger, Lmid, 20);
  }

  // Present gamepad tilted toward forensic camera on its turntable axis
  pad.rotation.set(-0.92, 0.0, 0.0);
  pad.position.set(0.0, 0.05, 0.0);

  function update(t, T) {
    u.time.value = t;
    const k = seg(t, T.s5, T.s6);
    u.S.value = lerp(-1.8, 2.4, eo(seg(t, T.s5, T.s5 + 1.45)));
    u.BI.value = 1.0 - 0.65 * seg(t, T.s5 + 1.2, T.s5 + 2.2);
    u.RL.value = 1.0;
    u.EST.value = 1.0;

    // Slow forensic turntable inspection rotation
    pad.rotation.set(-0.88 + 0.12 * Math.sin(k * Math.PI), lerp(-0.34, 0.28, k), 0.04 * Math.sin(k * 4.0));
  }

  function camAt(t, t0, t1) {
    const k = seg(t, t0, t1);
    const e = k * k * (3 - 2 * k);
    return {
      pos: V3(lerp(-0.42, 0.32, e), lerp(1.05, 0.78, e), lerp(3.45, 2.75, e)),
      look: V3(-0.08, -0.04, 0.0),
      fov: 38,
      shake: 0.0,
    };
  }

  return {
    scene,
    u,
    pad,
    update,
    camAt,
    padWorldPt: () => V3(0.0, 0.08, 0.18).applyMatrix4(pad.matrixWorld),
    stickWorldPt: () => V3(0.30, -0.06, 0.28).applyMatrix4(pad.matrixWorld),
  };
}
