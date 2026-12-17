// Data Physicalization set: a real QR code (version 2, 25x25, error correction M,
// encoding "SILICON SAGAS") built as countable physical pieces on a pale stone base.
// 1 block = 1 module. Dark modules are raised basalt blocks (324), light modules are
// flat pale acrylic tiles (301). Pieces are placed, never scaled or morphed.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clamp, seg, eo, hash } from '/core/lib.js';

export const QR = [
'1111111000010001101111111','1000001001010000001000001','1011101010011010101011101',
'1011101011101000101011101','1011101011100111001011101','1000001010010111101000001',
'1111111010101010101111111','0000000011101101000000000','1011111000001011001111100',
'1101010011011001101000001','0001101101110000001011100','1010110001110010101111110',
'1011001100010000101001011','1100110110101111001100100','1011111010000111110110010',
'1001010001001101000011010','1000001011101011111111110','0000000011000001100011001',
'1111111001011001101010010','1000001011010010100010000','1011101011110000111110111',
'1011101010101111110100101','1011101011000110101101001','1000001001101100001010100',
'1111111010001011011100101'];
export const N = 25, PITCH = 0.18, HALF = (N - 1) / 2 * PITCH;
const finder = (x, y) => (x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16);

// every module: schedule = when it is placed; hook subset is already on the base at t=0
export const MODULES = [];
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const dark = QR[y][x] === '1', h = hash(x * 31.7 + y * 17.3), h2 = hash(x * 7.1 + y * 41.9);
  let tIn;
  if (finder(x, y) || h < 0.30) tIn = -2;                       // on the base at frame 0
  else if (h < 0.52) tIn = 0.02 + (h - 0.30) / 0.22 * 2.9;     // hook feed, 0-2.85 s
  else tIn = 4.3 + (h - 0.52) / 0.48 * 5.6;                     // main feed, 4.3-9.9 s
  MODULES.push({ x, y, dark, h, h2, tIn,
    wx: (x - 12) * PITCH, wz: (y - 12) * PITCH,
    patch: dark && x >= 15 && x <= 20 && y >= 14 && y <= 19,
    shade: 0.92 + h2 * 0.13, yaw: (h2 - 0.5) * 0.02, jx: (h - 0.5) * 0.006, jz: (h2 - 0.5) * 0.006 });
}
export const DARK = MODULES.filter(m => m.dark), LIGHT = MODULES.filter(m => !m.dark);

// placement state at time t: 0 = not yet placed, 1 = landed; loop return lifts pieces out
function placed(m, t) {
  if (t < m.tIn) return 0;
  let u = seg(t, m.tIn, m.tIn + 0.45);
  if (m.tIn > -1) { // pieces placed during the film leave again for the loop seam
    const tOut = 29.35 - (m.tIn) / 10.2 * 1.9; // last placed leaves first
    u *= 1 - seg(t, tOut, tOut + 0.4);
  }
  return u;
}

export function buildSet(scene, renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  scene.background = new THREE.Color('#ded8cc');
  scene.fog = new THREE.Fog('#ded8cc', 26, 60);

  const key = new THREE.DirectionalLight('#fff1dc', 3.0);
  key.position.set(-6.5, 7.5, 3.5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 25 });
  key.shadow.bias = -0.0002; key.shadow.normalBias = 0.01; key.shadow.radius = 4;
  const rim = new THREE.DirectionalLight('#b9d2ff', 1.6); rim.position.set(6, 4, -6);
  const rim2 = new THREE.DirectionalLight('#c6dbff', 1.7); rim2.position.set(5, 3, 7);
  scene.add(key, key.target, rim, rim2);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90),
    new THREE.MeshStandardMaterial({ color: '#c9bfa9', roughness: 0.95 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.181; floor.receiveShadow = true; scene.add(floor);

  // pale stone base slab with inlaid grid ticks
  const slab = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.18, 5.7),
    new THREE.MeshStandardMaterial({ color: '#ece5d8', roughness: 0.6 }));
  slab.position.y = -0.09; slab.castShadow = slab.receiveShadow = true; scene.add(slab);
  {
    const C = 1024, c = document.createElement('canvas'); c.width = c.height = C;
    const g = c.getContext('2d'), px = v => (v / 5.7 + 0.5) * C;
    g.strokeStyle = 'rgba(90,80,64,0.35)'; g.lineWidth = 2;
    for (let i = 0; i <= N; i++) {
      const v = -HALF - PITCH / 2 + i * PITCH;
      g.beginPath(); g.moveTo(px(v), px(-HALF - PITCH / 2)); g.lineTo(px(v), px(HALF + PITCH / 2)); g.stroke();
      g.beginPath(); g.moveTo(px(-HALF - PITCH / 2), px(v)); g.lineTo(px(HALF + PITCH / 2), px(v)); g.stroke();
    }
    g.strokeStyle = 'rgba(90,80,64,0.8)'; g.lineWidth = 5;
    g.strokeRect(px(-2.72), px(-2.72), px(2.72) - px(-2.72), px(2.72) - px(-2.72));
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8;
    const inlay = new THREE.Mesh(new THREE.PlaneGeometry(5.7, 5.7),
      new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6,
        polygonOffset: true, polygonOffsetFactor: -1 }));
    inlay.rotation.x = -Math.PI / 2; inlay.position.y = 0.001; inlay.receiveShadow = true; scene.add(inlay);
  }

  // module pieces: basalt blocks (dark) + pale acrylic tiles (light), instanced
  const darkGeo = new THREE.BoxGeometry(0.163, 0.17, 0.163);
  const lightGeo = new THREE.BoxGeometry(0.163, 0.035, 0.163);
  const basalt = new THREE.MeshStandardMaterial({ color: '#2a2c30', roughness: 0.42, metalness: 0.05 });
  const acrylic = new THREE.MeshPhysicalMaterial({ color: '#f4efe4', roughness: 0.25,
    clearcoat: 0.8, clearcoatRoughness: 0.15 });
  const darkMesh = new THREE.InstancedMesh(darkGeo, basalt, DARK.length);
  const lightMesh = new THREE.InstancedMesh(lightGeo, acrylic, LIGHT.length);
  for (const m of [darkMesh, lightMesh]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
  DARK.forEach((m, i) => { m.idx = i; darkMesh.setColorAt(i, new THREE.Color(m.shade, m.shade, m.shade * 1.04)); });
  LIGHT.forEach((m, i) => { m.idx = i; lightMesh.setColorAt(i, new THREE.Color(m.shade, m.shade, m.shade)); });

  // accent frames for the three finder squares
  const accent = new THREE.MeshStandardMaterial({ color: '#d4521c', roughness: 0.4,
    transparent: true, opacity: 0 });
  const frames = [];
  for (const [fx, fy] of [[3, 3], [21, 3], [3, 21]]) {
    const grp = new THREE.Group(), s = 7 * PITCH + 0.1, th = 0.045;
    for (const [w, d, ox, oz] of [[s, th, 0, -s / 2], [s, th, 0, s / 2], [th, s, -s / 2, 0], [th, s, s / 2, 0]]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), accent);
      bar.position.set(ox, 0, oz); bar.castShadow = true; grp.add(bar);
    }
    grp.position.set((fx - 12) * PITCH, 0.24, (fy - 12) * PITCH);
    scene.add(grp); frames.push(grp);
  }

  // brass puck: the last object (patent beat)
  const pc = document.createElement('canvas'); pc.width = pc.height = 512;
  const pg = pc.getContext('2d');
  pg.fillStyle = '#e3c58c'; pg.fillRect(0, 0, 512, 512);
  pg.strokeStyle = pg.fillStyle = '#4a3510'; pg.lineWidth = 6;
  pg.beginPath(); pg.arc(256, 256, 228, 0, Math.PI * 2); pg.stroke();
  pg.lineWidth = 2; pg.beginPath(); pg.arc(256, 256, 208, 0, Math.PI * 2); pg.stroke();
  pg.textAlign = 'center';
  pg.font = '300 92px NotoSans'; pg.fillText('FREE', 256, 252);
  pg.font = '500 40px NotoMono'; pg.fillText('TO USE', 256, 318);
  const ptex = new THREE.CanvasTexture(pc); ptex.colorSpace = THREE.SRGBColorSpace; ptex.anisotropy = 8;
  const brass = new THREE.MeshStandardMaterial({ color: '#d2b07a', metalness: 1, roughness: 0.28 });
  const brassTop = new THREE.MeshStandardMaterial({ map: ptex, metalness: 0.85, roughness: 0.3 });
  const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.13, 72), [brass, brassTop, brass]);
  puck.castShadow = puck.receiveShadow = true; scene.add(puck);

  // menu / pay plates (final beat)
  const plates = [];
  for (const [label, px2] of [['MENU', -1.75], ['PAY', 1.75]]) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 320;
    const g = c.getContext('2d');
    g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, 512, 320);
    g.strokeStyle = '#2a2c30'; g.lineWidth = 10; g.strokeRect(14, 14, 484, 292);
    g.fillStyle = '#1c1d20'; g.textAlign = 'center'; g.font = '600 118px NotoSans';
    g.fillText(label, 256, 205);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 0.75),
      [acrylic, acrylic, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }), acrylic, acrylic, acrylic]);
    plate.castShadow = plate.receiveShadow = true;
    plate.userData.x = px2; scene.add(plate); plates.push(plate);
  }

  // scanner sweep: thin accent sheet crossing the grid (period 2.5 s, fades at the ends)
  const scan = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.02, 0.07),
    new THREE.MeshBasicMaterial({ color: '#d4521c', transparent: true, opacity: 0 }));
  scene.add(scan);

  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(),
        P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), ZERO = new THREE.Vector3(0, 0, 0);
  const dmg = t => seg(t, 16.1, 17.0) * (1 - seg(t, 17.9, 18.7)); // damage envelope
  function update(t) {
    const d = dmg(t);
    for (const m of MODULES) {
      const u = placed(m, t), mesh = m.dark ? darkMesh : lightMesh;
      if (u <= 0) { M4.compose(P.set(0, -5, 0), Q.identity(), ZERO); mesh.setMatrixAt(m.idx, M4); continue; }
      const drop = (1 - eo(clamp(u))) * 1.15, baseY = m.dark ? 0.085 : 0.0175;
      let y = baseY + drop, tilt = (1 - eo(clamp(u))) * (m.h2 - 0.5) * 0.5, yaw = m.yaw + (1 - eo(clamp(u))) * (m.h - 0.5) * 0.8;
      let ox = m.jx, oz = m.jz;
      if (m.patch && d > 0) { // damaged patch: pieces knocked askew, then restored
        const k = d * (0.5 + m.h2 * 0.5);
        y += k * 0.52; tilt += k * (m.h - 0.5) * 3.0; yaw += k * (m.h2 - 0.5) * 1.6;
        ox += k * (m.h - 0.5) * 0.34; oz += k * (m.h2 - 0.5) * 0.34;
      }
      P.set(m.wx + ox, y, m.wz + oz);
      Q.setFromEuler(E.set(tilt, yaw, tilt * 0.6, 'YXZ'));
      M4.compose(P, Q, ONE); mesh.setMatrixAt(m.idx, M4);
      if (m.patch) { // accent flash while the patch is restored
        const f = seg(t, 17.9, 18.3) * (1 - seg(t, 18.7, 19.3));
        darkMesh.setColorAt(m.idx, new THREE.Color(
          m.shade + f * 1.15, m.shade + f * 0.22, m.shade * 1.04));
      }
    }
    darkMesh.instanceMatrix.needsUpdate = true; lightMesh.instanceMatrix.needsUpdate = true;
    if (darkMesh.instanceColor) darkMesh.instanceColor.needsUpdate = true;

    const fOp = seg(t, 11.3, 11.9) * (1 - seg(t, 14.9, 15.5));
    accent.opacity = fOp * 0.95;
    frames.forEach((grp, i) => {
      const s = 1 + (1 - seg(t, 11.3 + i * 0.18, 12.0 + i * 0.18)) * 0.35;
      grp.scale.set(s, 1, s); grp.visible = fOp > 0.01;
      grp.position.y = 0.24 + Math.sin(t * 2.2 + i * 2.1) * 0.012 * fOp;
    });

    // puck lands 20.6, leaves for the loop seam
    const pu = seg(t, 20.0, 20.6) * (1 - seg(t, 27.5, 28.3));
    puck.visible = pu > 0.001;
    const fall = seg(t, 20.0, 20.6);
    let py = 0.245 + 2.4 * (1 - fall * fall) + (1 - seg(t, 27.5, 28.3)) * 0 + seg(t, 27.5, 28.3) * 2.4;
    if (t > 20.6 && t < 27.5) py += 0.01 * Math.exp(-(t - 20.6) * 9) * Math.abs(Math.sin((t - 20.6) * 26));
    puck.position.set(1.35, py, -2.15);
    puck.rotation.y = Math.PI - 0.35 + (1 - eo(fall)) * 1.2;

    const pl = seg(t, 24.6, 25.4) * (1 - seg(t, 27.3, 28.0));
    plates.forEach((plate, i) => {
      plate.visible = false; // plates removed in review: cropped by caption/safe zone
      const slide = (1 - eo(clamp(pl))) * 1.6;
      plate.position.set(plate.userData.x, 0.03 + (1 - eo(clamp(pl))) * 0.6, 2.55 + slide * 0.4);
      plate.rotation.y = (i ? -1 : 1) * 0.1;
    });

    const ph = (t % 2.5) / 2.5;
    scan.position.set(0, 0.30, -2.35 + ph * 4.7);
    scan.material.opacity = 0.55 * Math.sin(Math.PI * clamp(ph)) ** 2 *
      (seg(t, 0, 0.4) * (1 - seg(t, 26.6, 27.4)) + seg(t, 27.6, 28.2));
  }
  return { update };
}
