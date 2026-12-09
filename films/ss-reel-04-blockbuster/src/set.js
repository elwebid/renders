// Set: a light wooden desk in daylight, a matte white baseplate, one pencil.
// No HDRI: core/assets/polyhaven keeps no .hdr and the Actions render does
// not fetch the pack, so reflections come from a procedural RoomEnvironment
// (as in Reel 03) and the background is a bright seamless sweep.
// Units: 1 stud pitch (8 mm); desk at y = 0, baseplate top y = 0.3.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { COL, PLATE, brickGeo, plastic } from './bricks.js';

const FAST = new URLSearchParams(location.search).has('fast');   // local stills/proof only

export const TOP = .3;                 // baseplate top surface
export const BP = { w: 56, d: 40 };    // white baseplate, centred on the desk

// pale oak: a light natural wood, matte, drawn once on canvas (no asset fetch)
function woodTex() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
  x.fillStyle = '#e9dcc2'; x.fillRect(0, 0, 1024, 1024);
  let s = 41; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let p = 0; p < 6; p++) {   // planks
    const y0 = p * 171;
    x.fillStyle = `rgba(0,0,0,${.04 + R() * .02})`; x.fillRect(0, y0, 1024, 3);
    for (let i = 0; i < 46; i++) {   // grain streaks
      const y = y0 + 8 + R() * 155, w = 60 + R() * 400, a = .07 + R() * .08;
      x.strokeStyle = R() < .5 ? `rgba(110,85,50,${a})` : `rgba(255,250,235,${a})`;
      x.lineWidth = .8 + R() * 1.6; x.beginPath();
      x.moveTo(R() * 200 - 100, y);
      x.bezierCurveTo(300, y + (R() - .5) * 14, 700, y + (R() - .5) * 14, 1024 + 100, y + (R() - .5) * 10);
      x.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function buildSet(scene, renderer) {
  // bright ground: warm-white seamless sweep (screen-space radial gradient)
  {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d');
    const gr = g.createRadialGradient(540, 780, 60, 540, 900, 1350);
    gr.addColorStop(0, '#FBF9F5'); gr.addColorStop(.55, '#F5F1E9'); gr.addColorStop(1, '#F0EBE2');
    g.fillStyle = gr; g.fillRect(0, 0, 1080, 1920);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .45;   // low, for contrast (STYLE.md §2)

  // light wooden desk, matte
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(600, 600),
    new THREE.MeshStandardMaterial({ map: woodTex(), roughness: .85, metalness: 0 }));
  desk.rotation.x = -Math.PI / 2; desk.position.set(0, 0, -10); desk.receiveShadow = true; scene.add(desk);

  // lights — neutral daylight studio, never tungsten (white bricks stay white)
  const key = new THREE.DirectionalLight('#fff4e8', 2.6); key.position.set(-60, 110, 50);
  key.castShadow = true; key.shadow.mapSize.set(FAST ? 1024 : 4096, FAST ? 1024 : 4096);
  key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.radius = 4;
  Object.assign(key.shadow.camera, { left: -95, right: 95, top: 95, bottom: -95, near: 10, far: 400 });
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#cfe0ff', .45); fill.position.set(60, 40, -50); scene.add(fill);
  RectAreaLightUniformsLib.init();
  const box = (col, I, w, h, p, at) => { const l = new THREE.RectAreaLight(col, I, w, h); l.position.set(...p); l.lookAt(...at); scene.add(l); return l; };
  box('#fff6ee', 6, 70, 45, [-55, 60, 55], [0, 4, 0]);   // key softbox, front-left
  box('#e4eeff', 9, 60, 30, [45, 45, -75], [0, 6, 0]);   // cool rim, behind
  box('#fff6ee', 5, 50, 35, [-20, 70, 10], [0, 10, 0]);  // softbox over the set
  scene.add(new THREE.HemisphereLight('#ffffff', '#d8d2c8', .5));

  // matte white baseplate (smooth: no studs, or softboxes wash it — STYLE.md §9).
  // A touch darker than the bricks so white bricks still read against it.
  const bp = new THREE.Mesh(brickGeo(BP.w, BP.d, .3, { tile: true }),
    new THREE.MeshPhysicalMaterial({ color: '#e9e6df', roughness: .6, clearcoat: .1, clearcoatRoughness: .6 }));
  bp.receiveShadow = bp.castShadow = true; scene.add(bp);

  // one yellow pencil at the desk's right edge — real-world scale in the wide
  // reveal; kept off the hero camera's axis so it never sneaks into the
  // medium shots (STYLE.md §9: check props against every camera)
  const pencil = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.95, .95, 22, 6), new THREE.MeshStandardMaterial({ color: '#f3b61f', roughness: .45 }));
  const wood = new THREE.Mesh(new THREE.ConeGeometry(.95, 2.6, 6), new THREE.MeshStandardMaterial({ color: '#e9c89a', roughness: .8 })); wood.position.y = 12.3;
  const lead = new THREE.Mesh(new THREE.ConeGeometry(.3, .8, 12), new THREE.MeshStandardMaterial({ color: '#2b2b2b', roughness: .4 })); lead.position.y = 14;
  const fer = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.4, 16), new THREE.MeshStandardMaterial({ color: '#b9bcc0', metalness: 1, roughness: .3 })); fer.position.y = -11.7;
  const eras = new THREE.Mesh(new THREE.CylinderGeometry(.95, .95, 1.6, 16), new THREE.MeshStandardMaterial({ color: '#e88a8a', roughness: .8 })); eras.position.y = -13.2;
  pencil.add(body, wood, lead, fer, eras);
  pencil.rotation.set(Math.PI / 2, 0, 1.1); pencil.position.set(38, .95, 26);
  pencil.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } });
  scene.add(pencil);

  // warm light inside the store, for the "one store left" window glow —
  // off by default; main.js fades it in at T.glowIn and out at T.glowOut
  const glow = new THREE.PointLight('#ffb45e', 0, 40, 1.8);
  glow.position.set(0, 4, 0); scene.add(glow);

  return { key, glow };
}

// ground height: baseplate top within the baseplate, otherwise the desk
export const groundY = (x, z) => (Math.abs(x) < BP.w / 2 && Math.abs(z) < BP.d / 2) ? TOP : 0;
