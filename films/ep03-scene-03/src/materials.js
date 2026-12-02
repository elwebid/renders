// Procedural studio HDRI reflections + deterministic PBR materials & canvas bump/roughness maps.
// Tuned for crisp metallic studio packshot contrast without blowing out diffuse metals under bloom.
import * as THREE from 'three';
import { mulberry } from '/core/lib.js';

export function createStudioEnv(renderer) {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#111316');

  const panel = (w, h, color, intensity, pos, look) => {
    const g = new THREE.PlaneGeometry(w, h);
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(...pos);
    mesh.lookAt(...look);
    envScene.add(mesh);
  };

  // Controlled studio packshot softboxes (calibrated below bloom threshold for rich metallic reflections)
  panel(24, 14, '#fff2e4', 1.65, [14, 22, 14], [0, 0, 0]);
  panel(32, 8,  '#d2e4ff', 1.45, [-20, 10, -16], [0, 0, 0]);
  panel(18, 10, '#c8d8f0', 0.95, [20, 8, -14], [0, 0, 0]);
  panel(38, 38, '#dce2ea', 0.42, [0, 28, 0], [0, 0, 0]);
  panel(44, 44, '#25282d', 0.38, [0, -18, 0], [0, 0, 0]);
  panel(3.5, 22, '#f5f8fc', 1.25, [-18, 4, 18], [0, 0, 0]);
  panel(3.5, 22, '#ffe8d2', 1.05, [18, 6, 18], [0, 0, 0]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

function makeTex(w, h, draw, { srgb = false, repeat = [1, 1] } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 4;
  return t;
}

function createAircraftSkinMaps() {
  const rng = mulberry(7379);
  const map = makeTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#cfcdc6';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 600; i++) {
      const y = rng() * h;
      g.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(18,22,26,0.022)';
      g.fillRect(0, y, w, 2 + rng() * 6);
    }
    // Crisp aircraft lap-joint panel seams
    g.strokeStyle = 'rgba(55,60,68,0.42)';
    g.lineWidth = 2.0;
    for (const y of [190, 512, 834]) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.24)';
      g.beginPath(); g.moveTo(0, y + 2); g.lineTo(w, y + 2); g.stroke();
      g.strokeStyle = 'rgba(55,60,68,0.42)';
    }
    for (const x of [256, 768]) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
    }
    // Counter-sunk flush rivet rows along seams
    for (const y of [176, 204, 498, 526, 820, 848]) {
      for (let x = 12; x < w; x += 22) {
        g.fillStyle = 'rgba(48,52,58,0.42)';
        g.beginPath(); g.arc(x, y, 2.2, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.28)';
        g.beginPath(); g.arc(x - 0.7, y - 0.7, 1.0, 0, Math.PI * 2); g.fill();
      }
    }
  }, { srgb: true, repeat: [1, 1] });

  const bump = makeTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) {
      g.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
      g.fillRect(0, rng() * h, w, 1 + rng() * 3);
    }
    g.strokeStyle = '#323232'; g.lineWidth = 2.4;
    for (const y of [190, 512, 834]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    for (const x of [256, 768]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (const y of [176, 204, 498, 526, 820, 848]) {
      for (let x = 12; x < w; x += 22) {
        g.fillStyle = '#4c4c4c';
        g.beginPath(); g.arc(x, y, 2.4, 0, Math.PI * 2); g.fill();
      }
    }
  }, { repeat: [1, 1] });
  return { map, bump };
}

function createActiveDoorSkinMap() {
  return makeTex(512, 1024, (g, w, h) => {
    g.fillStyle = '#c9ccd0';
    g.fillRect(0, 0, w, h);
    // Clean orange-vermilion dashed technical exit boundary
    g.strokeStyle = '#e85a32';
    g.lineWidth = 10;
    g.setLineDash([28, 16]);
    g.strokeRect(24, 24, w - 48, h - 48);
    g.setLineDash([]);
    g.fillStyle = 'rgba(232,90,50,0.18)';
    g.fillRect(42, 48, w - 84, 58);
    g.fillStyle = '#c84520';
    g.font = '700 32px sans-serif';
    g.textAlign = 'center';
    g.fillText('ACTIVE EXIT', w / 2, 88);
    // Handle recess outline
    g.strokeStyle = '#383c42';
    g.lineWidth = 5;
    g.strokeRect(w * 0.32, h * 0.54, w * 0.36, 118);
  }, { srgb: true });
}

function createBrushedMetalBump() {
  const rng = mulberry(1282);
  return makeTex(512, 512, (g, w, h) => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2000; i++) {
      const v = Math.floor(108 + rng() * 40);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(0, rng() * h, w, 1 + rng() * 1.4);
    }
  }, { repeat: [2, 2] });
}

function createPrimerMaps() {
  const rng = mulberry(2504);
  const map = makeTex(512, 512, (g, w, h) => {
    g.fillStyle = '#6c7a4c';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4500; i++) {
      const a = 0.03 + rng() * 0.04;
      g.fillStyle = rng() > 0.5 ? `rgba(165,184,120,${a})` : `rgba(34,42,22,${a})`;
      g.fillRect(rng() * w, rng() * h, 2 + rng() * 4, 2 + rng() * 4);
    }
    for (let y = 32; y < h; y += 64) {
      for (let x = 32; x < w; x += 64) {
        g.fillStyle = 'rgba(34,40,22,0.42)';
        g.beginPath(); g.arc(x, y, 2.4, 0, Math.PI * 2); g.fill();
      }
    }
  }, { srgb: true, repeat: [2, 3] });

  const bump = makeTex(512, 512, (g, w, h) => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) {
      const v = Math.floor(114 + rng() * 28);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, { repeat: [2, 3] });
  return { map, bump };
}

function createQuiltedFoilMaps() {
  const map = makeTex(512, 512, (g, w, h) => {
    g.fillStyle = '#bfa97d';
    g.fillRect(0, 0, w, h);
    const step = 64;
    for (let y = -step; y <= h + step; y += step) {
      for (let x = -step; x <= w + step; x += step) {
        const gr = g.createRadialGradient(x + step / 2, y + step / 2, 4, x + step / 2, y + step / 2, step * 0.58);
        gr.addColorStop(0, '#d5c49c');
        gr.addColorStop(0.72, '#b39c6d');
        gr.addColorStop(1, '#7a6843');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(x + step / 2, y);
        g.lineTo(x + step, y + step / 2);
        g.lineTo(x + step / 2, y + step);
        g.lineTo(x, y + step / 2);
        g.closePath();
        g.fill();
      }
    }
    g.strokeStyle = 'rgba(62,50,28,0.58)';
    g.lineWidth = 2.2;
    for (let k = -h; k <= w + h; k += step) {
      g.beginPath(); g.moveTo(k, 0); g.lineTo(k + h, h); g.stroke();
      g.beginPath(); g.moveTo(k, h); g.lineTo(k + h, 0); g.stroke();
    }
  }, { srgb: true, repeat: [2, 3] });

  const bump = makeTex(512, 512, (g, w, h) => {
    g.fillStyle = '#707070';
    g.fillRect(0, 0, w, h);
    const step = 64;
    for (let y = -step; y <= h + step; y += step) {
      for (let x = -step; x <= w + step; x += step) {
        const gr = g.createRadialGradient(x + step / 2, y + step / 2, 2, x + step / 2, y + step / 2, step * 0.56);
        gr.addColorStop(0, '#f0f0f0');
        gr.addColorStop(0.8, '#888888');
        gr.addColorStop(1, '#222222');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(x + step / 2, y);
        g.lineTo(x + step, y + step / 2);
        g.lineTo(x + step / 2, y + step);
        g.lineTo(x, y + step / 2);
        g.closePath();
        g.fill();
      }
    }
  }, { repeat: [2, 3] });
  return { map, bump };
}

function createCabinWallBump() {
  const rng = mulberry(2626);
  return makeTex(512, 512, (g, w, h) => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) {
      const v = Math.floor(116 + rng() * 24);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, { repeat: [3, 3] });
}

// Row 26 molded cabin placard texture
function createRow26PlacardMap() {
  return makeTex(256, 96, (g, w, h) => {
    g.fillStyle = '#2c2f34';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#9aa0a8';
    g.lineWidth = 4;
    g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#f1efe9';
    g.font = '600 46px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('ROW 26', w / 2, h / 2 + 2);
  }, { srgb: true });
}

export function createMaterials() {
  const skin = createAircraftSkinMaps();
  const brushed = createBrushedMetalBump();
  const primer = createPrimerMaps();
  const foil = createQuiltedFoilMaps();
  const cabinBump = createCabinWallBump();
  const activeSkin = createActiveDoorSkinMap();
  const row26Map = createRow26PlacardMap();

  const stopPadGlows = Array.from({ length: 12 }, () => new THREE.MeshStandardMaterial({
    color: '#26292e',
    emissive: '#ff6b3d',
    emissiveIntensity: 0,
    roughness: 0.25,
    metalness: 0.35,
  }));

  const boltBoreRings = Array.from({ length: 4 }, () => new THREE.MeshStandardMaterial({
    color: '#b8251d',
    emissive: '#e8382e',
    emissiveIntensity: 0.85,
    roughness: 0.30,
    metalness: 0.20,
  }));

  return {
    skin: new THREE.MeshPhysicalMaterial({
      map: skin.map, bumpMap: skin.bump, bumpScale: 0.38,
      color: '#d8d6cf', roughness: 0.46, metalness: 0.10,
      clearcoat: 0.16, clearcoatRoughness: 0.40,
    }),
    plugSkin: new THREE.MeshPhysicalMaterial({
      map: skin.map, bumpMap: skin.bump, bumpScale: 0.38,
      color: '#d4d1c9', roughness: 0.44, metalness: 0.12,
      clearcoat: 0.18, clearcoatRoughness: 0.38,
    }),
    // Brushed 7075-T6 machined aluminum (controlled albedo so highlights never blow white!)
    aluminum: new THREE.MeshPhysicalMaterial({
      color: '#9ca3ad', bumpMap: brushed, bumpScale: 0.22,
      roughness: 0.36, metalness: 0.86,
    }),
    aluminumDark: new THREE.MeshPhysicalMaterial({
      color: '#5f656e', bumpMap: brushed, bumpScale: 0.24,
      roughness: 0.44, metalness: 0.82,
    }),
    primer: new THREE.MeshPhysicalMaterial({
      map: primer.map, bumpMap: primer.bump, bumpScale: 0.28,
      color: '#798756', roughness: 0.68, metalness: 0.10, sheen: 0.10,
    }),
    // Fuselage stationary stop pads: dark forged gunmetal-steel body for unmistakable contrast vs plug fittings!
    padSteel: new THREE.MeshPhysicalMaterial({
      color: '#525a66', bumpMap: brushed, bumpScale: 0.16,
      roughness: 0.28, metalness: 0.94, clearcoat: 0.08,
    }),
    // Plug moving stop fittings: brighter machined brushed stainless-titanium so engagement/overlap reads instantly!
    fitSteel: new THREE.MeshPhysicalMaterial({
      color: '#b2bac4', bumpMap: brushed, bumpScale: 0.18,
      roughness: 0.26, metalness: 0.92,
    }),
    steelDark: new THREE.MeshStandardMaterial({
      color: '#3f444c', roughness: 0.36, metalness: 0.90,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: '#be954f', roughness: 0.36, metalness: 0.94,
    }),
    rubber: new THREE.MeshStandardMaterial({
      color: '#26292e', roughness: 0.88, metalness: 0.04,
    }),
    boreInterior: new THREE.MeshStandardMaterial({
      color: '#180d0e', roughness: 0.65, metalness: 0.35,
    }),
    primerRing: new THREE.MeshStandardMaterial({
      color: '#889862', roughness: 0.56, metalness: 0.10,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: '#8da4b8', roughness: 0.10, metalness: 0.08,
      transparent: true, opacity: 0.38,
      clearcoat: 0.85, clearcoatRoughness: 0.10,
    }),
    cabinWall: new THREE.MeshPhysicalMaterial({
      color: '#c6c1b6', bumpMap: cabinBump, bumpScale: 0.16,
      roughness: 0.74, sheen: 0.14, sheenRoughness: 0.85, sheenColor: '#ffffff',
      transparent: true, opacity: 1.0,
    }),
    cabinTrim: new THREE.MeshPhysicalMaterial({
      color: '#7c7a75', roughness: 0.56, sheen: 0.14,
      transparent: true, opacity: 1.0,
    }),
    row26Placard: new THREE.MeshStandardMaterial({
      map: row26Map, roughness: 0.45, metalness: 0.15,
      transparent: true, opacity: 1.0,
    }),
    seatFabric: new THREE.MeshPhysicalMaterial({
      color: '#323f52', roughness: 0.84, sheen: 0.24, sheenColor: '#6d809c',
      transparent: true, opacity: 1.0,
    }),
    seatShell: new THREE.MeshPhysicalMaterial({
      color: '#aba8a0', roughness: 0.56, clearcoat: 0.10,
      transparent: true, opacity: 1.0,
    }),
    foil: new THREE.MeshPhysicalMaterial({
      map: foil.map, bumpMap: foil.bump, bumpScale: 0.70,
      color: '#cab68a', roughness: 0.46, metalness: 0.46,
      transparent: true, opacity: 1.0,
    }),
    activeSkin: new THREE.MeshPhysicalMaterial({
      map: activeSkin, color: '#d4d7db', roughness: 0.48, metalness: 0.12,
      clearcoat: 0.14, transparent: true, opacity: 1.0,
    }),
    activeBustle: new THREE.MeshPhysicalMaterial({
      color: '#4e545d', roughness: 0.54, metalness: 0.40,
      transparent: true, opacity: 1.0,
    }),
    activeAccent: new THREE.MeshStandardMaterial({
      color: '#e85a32', roughness: 0.42, metalness: 0.16,
      transparent: true, opacity: 1.0,
    }),
    ghostBolt: new THREE.MeshPhysicalMaterial({
      color: '#d4e2f2', emissive: '#64a6e8', emissiveIntensity: 0.55,
      roughness: 0.26, metalness: 0.82,
      transparent: true, opacity: 0.0, depthWrite: false,
    }),
    pressureArrow: new THREE.MeshStandardMaterial({
      color: '#6bc4ff', emissive: '#58b4ff', emissiveIntensity: 2.6,
      roughness: 0.2, metalness: 0.1,
      transparent: true, opacity: 0.0, depthWrite: false,
    }),
    pressureSheet: new THREE.MeshBasicMaterial({
      color: '#58b4ff', transparent: true, opacity: 0.0,
      side: THREE.DoubleSide, depthWrite: false,
    }),
    escapeRail: new THREE.MeshStandardMaterial({
      color: '#ff6b3d', emissive: '#ff6b3d', emissiveIntensity: 2.5,
      roughness: 0.25, transparent: true, opacity: 0.0, depthWrite: false,
    }),
    lipPlane: new THREE.MeshStandardMaterial({
      color: '#ff6b3d', emissive: '#ff6b3d', emissiveIntensity: 2.4,
      roughness: 0.2, side: THREE.DoubleSide,
      transparent: true, opacity: 0.0, depthWrite: false,
    }),
    stopPadGlows,
    boltBoreRings,
  };
}
