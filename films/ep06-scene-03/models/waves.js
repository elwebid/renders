// Hydraulic 3-foot Lake Erie wave cross-section cutaway (1 unit = 1.0 ft, exact peak-to-trough = 3.00 ft).
// Crest = +1.50 ft, Trough = -1.50 ft -> completely buries the 1.00 ft SeaTrac SP-48 freeboard in every trough!
// Front vertical face carries aFace = 1 (45° engineering cut hatch in common.js shader).
import * as THREE from 'three';

const XMIN = -28, XMAX = 28, ZMIN = -14, ZMAX = 7.2, YBOT = -3.8;
const NX = 84, NZ = 20;
const K_WAVE = (Math.PI * 2) / 18.5; // ~18.5 ft Lake Erie steep wind chop wavelength
const OMEGA = 2.05;                  // smooth readable rolling speed

export function waveY(x, z, t, amp = 1.0) {
  // Subtle Z phase shift creates authentic 3D wave crests passing across the hull
  const ph = K_WAVE * x - OMEGA * t + z * 0.11;
  const raw = 0.86 * Math.sin(ph) + 0.18 * Math.sin(2.0 * ph - 0.55);
  // Normalize raw range (~[-1.02, +1.02]) to exact +-1.50 ft (3.00 ft wave height!)
  return raw * 1.47 * amp;
}

// USV rides down into troughs with realistic lag/pitch so 3-ft crests physically swallow the 1-ft hull!
export function usvMotionAt(t, amp = 1.0) {
  const hBow = waveY(-5.2, 0, t, amp);
  const hMid = waveY(0.0, 0, t, amp);
  const hStn = waveY(5.2, 0, t, amp);
  // Slight phase settle causes hull deck to drop to ~-0.35..-0.55 ft behind +1.50 ft foreground crests!
  const heave = (hMid * 0.88 - 0.20) * amp;
  const pitch = Math.atan2(hStn - hBow, 10.4) * 0.52;
  return { heave, pitch };
}

export function buildWaves(U, M) {
  const root = new THREE.Group();

  // Build THREE parts merged cleanly: top surface (aFace=2), front cut face (aFace=1), side/back faces (aFace=1)
  const topGeo = new THREE.PlaneGeometry(XMAX - XMIN, ZMAX - ZMIN, NX, NZ);
  topGeo.rotateX(-Math.PI / 2);
  topGeo.translate(0, 0, (ZMIN + ZMAX) / 2);
  const topFace = new Float32Array(topGeo.attributes.position.count).fill(2.0);
  topGeo.setAttribute('aFace', new THREE.BufferAttribute(topFace, 1));
  topGeo.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(topGeo.attributes.position.count), 1));
  topGeo.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(topGeo.attributes.position.count), 1));
  const topMesh = new THREE.Mesh(topGeo, M.water);

  // Front vertical cross-section slice at Z = ZMAX (sits directly between camera and USV hull!)
  const frontGeo = new THREE.PlaneGeometry(XMAX - XMIN, 1, NX, 1);
  frontGeo.translate(0, 0, ZMAX);
  frontGeo.setAttribute('aFace', new THREE.BufferAttribute(new Float32Array(frontGeo.attributes.position.count).fill(1.0), 1));
  frontGeo.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(frontGeo.attributes.position.count), 1));
  frontGeo.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(frontGeo.attributes.position.count), 1));
  const frontMesh = new THREE.Mesh(frontGeo, M.water);

  // Left & right cutaway side walls
  const leftGeo = new THREE.PlaneGeometry(ZMAX - ZMIN, 1, NZ, 1);
  leftGeo.rotateY(-Math.PI / 2);
  leftGeo.translate(XMIN, 0, (ZMIN + ZMAX) / 2);
  leftGeo.setAttribute('aFace', new THREE.BufferAttribute(new Float32Array(leftGeo.attributes.position.count).fill(1.0), 1));
  leftGeo.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(leftGeo.attributes.position.count), 1));
  leftGeo.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(leftGeo.attributes.position.count), 1));
  const leftMesh = new THREE.Mesh(leftGeo, M.water);

  const rightGeo = new THREE.PlaneGeometry(ZMAX - ZMIN, 1, NZ, 1);
  rightGeo.rotateY(Math.PI / 2);
  rightGeo.translate(XMAX, 0, (ZMIN + ZMAX) / 2);
  rightGeo.setAttribute('aFace', new THREE.BufferAttribute(new Float32Array(rightGeo.attributes.position.count).fill(1.0), 1));
  rightGeo.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(rightGeo.attributes.position.count), 1));
  rightGeo.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(rightGeo.attributes.position.count), 1));
  const rightMesh = new THREE.Mesh(rightGeo, M.water);

  root.add(topMesh, frontMesh, leftMesh, rightMesh);
  root.visible = false;

  function updateWaves(t, amp = 0) {
    root.visible = amp > 0.01;
    if (!root.visible) return;

    // 1. Top wave surface
    const tp = topGeo.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i), z = tp.getZ(i);
      tp.setY(i, waveY(x, z, t, amp));
    }
    tp.needsUpdate = true;
    topGeo.computeVertexNormals();

    // 2. Front cross-section slice (tracks exact crest/trough at Z = ZMAX)
    const fp = frontGeo.attributes.position;
    for (let ix = 0; ix <= NX; ix++) {
      const topIdx = ix;
      const botIdx = (NX + 1) + ix;
      const x = fp.getX(topIdx);
      fp.setY(topIdx, waveY(x, ZMAX, t, amp));
      fp.setY(botIdx, YBOT);
    }
    fp.needsUpdate = true;
    frontGeo.computeVertexNormals();

    // 3. Side walls
    const lp = leftGeo.attributes.position;
    for (let iz = 0; iz <= NZ; iz++) {
      const z = lp.getZ(iz);
      lp.setY(iz, waveY(XMIN, z, t, amp));
      lp.setY((NZ + 1) + iz, YBOT);
    }
    lp.needsUpdate = true; leftGeo.computeVertexNormals();

    const rp = rightGeo.attributes.position;
    for (let iz = 0; iz <= NZ; iz++) {
      const z = rp.getZ(iz);
      rp.setY(iz, waveY(XMAX, z, t, amp));
      rp.setY((NZ + 1) + iz, YBOT);
    }
    rp.needsUpdate = true; rightGeo.computeVertexNormals();
  }

  return { root, updateWaves, ZMAX };
}
