// Space #3: NOAA Pilot's Dark Home Workstation (Shot 7: 35.40–41.30 s)
//   - Residential desk silhouette with cold radar rim, widescreen monitor showing calm WE08 "ADAPTED HOLD" radar circle
//   - Dim twilight window in background
//   - Smartphone lying face-up on right edge of desk, erupting with coral-red Coast Guard call ring at 38.6 s
import * as THREE from 'three';
import { SCAN_GLSL, radarSurfMat, radarLineMat, addEdges } from './shaders.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildHomeDeskSpace(U) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030508);

  const lineC = radarLineMat(U, 0.90, 'ECHO', true);
  const lineDim = radarLineMat(U, 0.35, 'ECHO', true);
  const surfDark = radarSurfMat(U, { baseColor: [0.06, 0.08, 0.10], dayGain: 0.25, rimGain: 0.85, spec: 0.3, shin: 28 });
  const surfMid  = radarSurfMat(U, { baseColor: [0.14, 0.17, 0.21], dayGain: 0.35, rimGain: 0.95, spec: 0.45, shin: 40 });

  const add = (geo, mat, x, y, z, { rx = 0, ry = 0, rz = 0, edge = lineC } = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    scene.add(m);
    if (edge) addEdges(m, edge, 26);
    return m;
  };

  // Floor wireframe grid + back wall outline
  const roomPts = [];
  for (let x = -4; x <= 4; x += 0.5) roomPts.push(V3(x, 0, -2.5), V3(x, 0, 2.5));
  for (let z = -2.5; z <= 2.5; z += 0.5) roomPts.push(V3(-4, 0, z), V3(4, 0, z));
  roomPts.push(
    V3(-4, 0, -2.5), V3(-4, 2.8, -2.5), V3(4, 0, -2.5), V3(4, 2.8, -2.5),
    V3(-4, 2.8, -2.5), V3(4, 2.8, -2.5)
  );
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(roomPts), lineDim));

  // Twilight residential window behind desk (proves "from home", calm evening)
  const win = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 1.55),
    new THREE.ShaderMaterial({
      uniforms: U,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */`
        varying vec2 vUv;
        void main() {
          vec3 c = mix(vec3(0.05, 0.08, 0.12), vec3(0.14, 0.18, 0.24), vUv.y);
          float blinds = smoothstep(0.35, 0.65, fract(vUv.y * 14.0));
          c *= 0.62 + 0.38 * blinds;
          gl_FragColor = vec4(c, 1.0);
        }
      `,
    })
  );
  win.position.set(-0.6, 1.85, -2.46);
  scene.add(win);
  const winFrame = [];
  winFrame.push(
    V3(-2.3, 1.075, -2.44), V3(1.1, 1.075, -2.44),
    V3(-2.3, 2.625, -2.44), V3(1.1, 2.625, -2.44),
    V3(-2.3, 1.075, -2.44), V3(-2.3, 2.625, -2.44),
    V3(1.1, 1.075, -2.44), V3(1.1, 2.625, -2.44),
    V3(-0.6, 1.075, -2.44), V3(-0.6, 2.625, -2.44),
  );
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(winFrame), lineC));

  // Desk tabletop & legs
  add(new THREE.BoxGeometry(3.2, 0.08, 1.15), surfMid, 0.0, 0.74, -0.75);
  for (const sx of [-1.45, 1.45]) {
    for (const sz of [-1.22, -0.28]) {
      add(new THREE.BoxGeometry(0.08, 0.74, 0.08), surfDark, sx, 0.37, sz, { edge: lineDim });
    }
  }

  // Widescreen workstation monitor (centered-left, showing calm WE08 hold-circle radar in 2D overlay)
  const monG = new THREE.Group();
  monG.position.set(-0.36, 1.24, -0.98);
  monG.rotation.y = 0.08;
  scene.add(monG);
  const monBody = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.80, 0.07), surfDark);
  monG.add(monBody); addEdges(monBody, lineC, 25);
  const monStand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.08), surfMid);
  monStand.position.set(0, -0.45, -0.06);
  monG.add(monStand); addEdges(monStand, lineDim, 25);
  const monBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.28), surfMid);
  monBase.position.set(0, -0.48, -0.02);
  monG.add(monBase); addEdges(monBase, lineC, 25);

  // Screen corners (top-left, top-right, bottom-right, bottom-left in monitor local space)
  const screenCorners = [
    V3(-0.67,  0.36, 0.038),
    V3( 0.67,  0.36, 0.038),
    V3( 0.67, -0.36, 0.038),
    V3(-0.67, -0.36, 0.038),
  ];

  // Keyboard & mouse on desk
  add(new THREE.BoxGeometry(0.68, 0.03, 0.24), surfMid, -0.30, 0.795, -0.52);
  add(new THREE.BoxGeometry(0.10, 0.035, 0.14), surfMid, 0.18, 0.795, -0.52);

  // Desk lamp silhouette on far left
  add(new THREE.CylinderGeometry(0.13, 0.16, 0.04, 16), surfDark, -1.28, 0.80, -0.82);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.68, 8), surfMid);
  arm.position.set(-1.18, 1.12, -0.82); arm.rotation.z = -0.32; scene.add(arm);
  add(new THREE.ConeGeometry(0.14, 0.16, 16, 1, true), surfMid, -1.00, 1.44, -0.82, { rz: -0.55 });

  // Smartphone resting face-up on RIGHT side of desk (target of fast lateral track & incoming USCG call!)
  const phoneG = new THREE.Group();
  phoneG.position.set(0.84, 0.796, -0.48);
  phoneG.rotation.y = -0.26;
  scene.add(phoneG);
  const phoneBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.44), surfMid);
  phoneG.add(phoneBody);
  addEdges(phoneBody, radarLineMat(U, 1.25, 'CORAL', true), 20);

  // Glowing phone face + expanding coral call ring
  const ringU = { time: U.time, callA: { value: 0.0 } };
  const ringMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.65, 48),
    new THREE.ShaderMaterial({
      uniforms: ringU,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main() { vUv = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */`
        uniform float time;
        uniform float callA;
        varying vec2 vUv;
        void main() {
          float r = length(vUv);
          float w = fract(r * 2.4 - time * 1.9);
          float line = exp(-pow((w - 0.5) * 9.0, 2.0));
          float fade = smoothstep(0.65, 0.18, r);
          gl_FragColor = vec4(vec3(1.0, 0.42, 0.34) * line * fade * callA * 1.25, 1.0);
        }
      `,
    })
  );
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.set(0.84, 0.805, -0.48);
  scene.add(ringMesh);

  const phoneCorners = [
    V3(-0.10, 0.015, -0.20),
    V3( 0.10, 0.015, -0.20),
    V3( 0.10, 0.015,  0.20),
    V3(-0.10, 0.015,  0.20),
  ];

  // Empty-looking residential chair silhouette pushed slightly aside
  add(new THREE.BoxGeometry(0.62, 0.07, 0.58), surfDark, -0.48, 0.46, 0.16, { ry: 0.25 });
  add(new THREE.BoxGeometry(0.60, 0.72, 0.08), surfDark, -0.56, 0.84, 0.44, { ry: 0.25 });

  function update(t, callOn = 0.0) {
    ringU.callA.value = callOn;
    monG.updateMatrixWorld(true);
    phoneG.updateMatrixWorld(true);
    return {
      monScreen: screenCorners.map(p => p.clone().applyMatrix4(monG.matrixWorld)),
      phoneFace: phoneCorners.map(p => p.clone().applyMatrix4(phoneG.matrixWorld)),
      phoneCenter: V3(0, 0.02, 0).applyMatrix4(phoneG.matrixWorld),
    };
  }

  return { scene, update, monG, phoneG, ringU };
}
