// Procedural studio loft HDRI reflections & PBR materials for Exploded Teardown.
// Tuned for dark-graphite studio packshots: lifted carbon weaves (never crushed black),
// CNC-lathed Ti-6Al-4V titanium, resin-rich co-bonded seam anomalies, and high-threshold emitters.
import * as THREE from 'three';
import { mulberry } from '/core/lib.js';

export function createStudioEnv(renderer) {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#13161a');

  const panel = (w, h, color, intensity, pos, look) => {
    const g = new THREE.PlaneGeometry(w, h);
    const m = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(...pos);
    mesh.lookAt(...look);
    envScene.add(mesh);
  };

  // Studio softbox panels calibrated below bloom threshold for rich curved titanium & carbon speculars
  panel(26, 15, '#fff3e6', 1.65, [15, 22, 16], [0, 0, 0]);
  panel(34, 9,  '#cde0ff', 1.50, [-22, 11, -16], [0, 0, 0]);
  panel(20, 11, '#c6d8f2', 1.00, [20, 9, -15], [0, 0, 0]);
  panel(40, 40, '#e0e6ef', 0.45, [0, 30, 0], [0, 0, 0]);
  panel(48, 48, '#282b31', 0.42, [0, -20, 0], [0, 0, 0]);
  panel(4.0, 24, '#f4f8fd', 1.35, [-18, 5, 18], [0, 0, 0]);
  panel(4.0, 24, '#ffe8d2', 1.15, [18, 6, 18], [0, 0, 0]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

function makeTex(w, h, draw, { srgb = false, repeat = [1, 1] } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 4;
  return t;
}

// 2x2 twill / helical filament-wound carbon-fiber texture (lifted slate-graphite so edges never crush!)
function createCarbonMaps(seed, baseHex, hiHex, angleDeg = 0, repeat = [6, 4]) {
  const rng = mulberry(seed);
  const map = makeTex(512, 512, (g, w, h) => {
    g.fillStyle = baseHex;
    g.fillRect(0, 0, w, h);

    // Subtle helical filament tow bands
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(angleDeg * Math.PI / 180);
    g.translate(-w, -h);
    const tow = 16;
    for (let y = 0; y < h * 2; y += tow) {
      for (let x = 0; x < w * 2; x += tow) {
        const phase = ((Math.floor(x / tow) + Math.floor(y / tow)) % 4);
        const isWarp = phase < 2;
        g.fillStyle = isWarp ? hiHex : 'rgba(26,29,34,0.55)';
        g.fillRect(x + 1, y + 1, tow - 2, tow - 2);
        // Micro-filament sheen streaks inside each tow
        g.strokeStyle = isWarp ? 'rgba(215,224,238,0.14)' : 'rgba(190,202,220,0.08)';
        g.lineWidth = 1;
        for (let k = 3; k < tow - 2; k += 4) {
          g.beginPath();
          if (isWarp) { g.moveTo(x + 1, y + k); g.lineTo(x + tow - 1, y + k); }
          else { g.moveTo(x + k, y + 1); g.lineTo(x + k, y + tow - 1); }
          g.stroke();
        }
      }
    }
    g.restore();

    // Subtle resin curing micro-mottle
    for (let i = 0; i < 1600; i++) {
      g.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.024)' : 'rgba(10,12,15,0.04)';
      g.fillRect(rng() * w, rng() * h, 2 + rng() * 5, 2 + rng() * 5);
    }
  }, { srgb: true, repeat });

  const bump = makeTex(512, 512, (g, w, h) => {
    g.fillStyle = '#7c7c7c';
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(angleDeg * Math.PI / 180);
    g.translate(-w, -h);
    const tow = 16;
    for (let y = 0; y < h * 2; y += tow) {
      for (let x = 0; x < w * 2; x += tow) {
        const phase = ((Math.floor(x / tow) + Math.floor(y / tow)) % 4);
        g.fillStyle = phase < 2 ? '#b4b4b4' : '#565656';
        g.fillRect(x + 1, y + 1, tow - 2, tow - 2);
      }
    }
    g.restore();
  }, { repeat });

  return { map, bump };
}

// Machined Ti-6Al-4V CNC-lathed titanium maps
function createTitaniumMaps() {
  const rng = mulberry(2536);
  const map = makeTex(512, 512, (g, w, h) => {
    g.fillStyle = '#aeb6c2';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const v = Math.floor(164 + (rng() - 0.5) * 18);
      g.fillStyle = `rgb(${v},${v + 5},${v + 12})`;
      g.fillRect(0, y, w, 1.5);
    }
  }, { srgb: true, repeat: [2, 2] });

  const bump = makeTex(512, 512, (g, w, h) => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const v = Math.floor(114 + rng() * 28);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(0, y, w, 1.4);
    }
  }, { repeat: [2, 2] });

  return { map, bump };
}

// Unbranded composite airliner barrel skin (subtle panel seams & hoop reinforcement bands, zero logos)
function createAirlinerMaps() {
  const rng = mulberry(4800);
  const map = makeTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#d4d3cb';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(20,24,28,0.02)';
      g.fillRect(rng() * w, rng() * h, 6 + rng() * 14, 1.5);
    }
    // Crisp panel seams
    g.strokeStyle = 'rgba(58,64,72,0.38)';
    g.lineWidth = 2;
    for (const x of [128, 384, 640, 896]) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
    }
    for (const y of [128, 256, 384]) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    }
  }, { srgb: true, repeat: [1, 1] });

  const bump = makeTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#383838';
    g.lineWidth = 2.4;
    for (const x of [128, 384, 640, 896]) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
    }
    for (const y of [128, 256, 384]) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    }
  }, { repeat: [1, 1] });

  return { map, bump };
}

// Sliced end-grain cross-section texture showing concentric laminated composite strata & resin seams
function createCutEndGrainMap() {
  const rng = mulberry(1191);
  return makeTex(512, 512, (g, w, h) => {
    g.fillStyle = '#474d56';
    g.fillRect(0, 0, w, h);
    // Fine radial ply striations
    for (let y = 0; y < h; y += 3) {
      const shade = 58 + Math.floor(rng() * 34);
      g.fillStyle = `rgb(${shade},${shade + 4},${shade + 9})`;
      g.fillRect(0, y, w, 2);
    }
    // Occasional micro-porosity & resin pockets
    for (let i = 0; i < 420; i++) {
      g.fillStyle = rng() > 0.72 ? 'rgba(180,126,64,0.22)' : 'rgba(22,24,28,0.45)';
      g.fillRect(rng() * w, rng() * h, 4 + rng() * 14, 1.6);
    }
  }, { srgb: true, repeat: [2, 2] });
}

// Inter-layer co-bonded seam anomaly texture (resin pockets, ply wrinkles, vermilion delamination voids)
function createSeamAnomalyMaps(seed) {
  const rng = mulberry(seed);
  const map = makeTex(512, 512, (g, w, h) => {
    g.fillStyle = '#26292f';
    g.fillRect(0, 0, w, h);
    // Resin-rich amber streaks along bond line
    for (let i = 0; i < 80; i++) {
      const x = rng() * w, y = rng() * h;
      const rw = 24 + rng() * 80, rh = 5 + rng() * 14;
      const gr = g.createRadialGradient(x, y, 2, x, y, rw * 0.6);
      gr.addColorStop(0, 'rgba(205,134,58,0.68)');
      gr.addColorStop(1, 'rgba(50,42,32,0.0)');
      g.fillStyle = gr;
      g.fillRect(x - rw, y - rh, rw * 2, rh * 2);
    }
    // Distinct interlaminar delamination void pockets (vermilion-orange forensic highlight)
    for (let i = 0; i < 18; i++) {
      const cx = 40 + rng() * (w - 80), cy = 40 + rng() * (h - 80);
      const rx = 18 + rng() * 44, ry = 8 + rng() * 16;
      g.save();
      g.translate(cx, cy);
      g.rotate((rng() - 0.5) * 0.45);
      const gr = g.createRadialGradient(0, 0, 1, 0, 0, rx);
      gr.addColorStop(0, '#ff5c38');
      gr.addColorStop(0.55, '#d63324');
      gr.addColorStop(1, 'rgba(38,41,47,0.0)');
      g.fillStyle = gr;
      g.beginPath();
      g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }, { srgb: true, repeat: [1, 1] });

  const emissive = makeTex(512, 512, (g, w, h) => {
    g.fillStyle = '#000000';
    g.fillRect(0, 0, w, h);
    const r2 = mulberry(seed + 77);
    for (let i = 0; i < 16; i++) {
      const cx = 48 + r2() * (w - 96), cy = 48 + r2() * (h - 96);
      const rx = 16 + r2() * 38, ry = 6 + r2() * 14;
      g.save();
      g.translate(cx, cy);
      g.rotate((r2() - 0.5) * 0.45);
      const gr = g.createRadialGradient(0, 0, 1, 0, 0, rx);
      gr.addColorStop(0, '#ff6b3d');
      gr.addColorStop(0.6, '#c8281c');
      gr.addColorStop(1, '#000000');
      g.fillStyle = gr;
      g.beginPath();
      g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }, { srgb: true, repeat: [1, 1] });

  return { map, emissive };
}

export function createMaterials() {
  const ti = createTitaniumMaps();
  const air = createAirlinerMaps();
  const cutGrain = createCutEndGrainMap();

  // Share 2 pre-rendered directional weave textures (even +18 deg, odd -18 deg) for instant startup
  const texEven = createCarbonMaps(101, '#434953', '#646d7b', 18, [6, 3]);
  const texOdd  = createCarbonMaps(202, '#3d434c', '#5a6370', -18, [6, 3]);
  const layerTints = ['#d2d8e2', '#c2c8d2', '#d7dde6', '#c6ccd6', '#dce2eb'];

  const makeCarbonMat = (i) => {
    const tex = i % 2 === 0 ? texEven : texOdd;
    return new THREE.MeshStandardMaterial({
      map: tex.map,
      bumpMap: tex.bump,
      bumpScale: 0.44,
      color: layerTints[i],
      roughness: 0.40,
      metalness: 0.18,
      emissive: '#000000',
      emissiveIntensity: 0,
    });
  };

  const carbonLayers = [0, 1, 2, 3, 4].map(makeCarbonMat);

  // Cutaway sector materials (only transparent when fading during cutaway lift)
  const carbonCutaway = [0, 1, 2, 3, 4].map(makeCarbonMat);

  // Manufacturing cutoff 5 curved layers
  const cutoffLayers = [0, 1, 2, 3, 4].map(makeCarbonMat);

  // 4 inter-layer co-bonded seam anomaly materials
  const seamAnomalies = [0, 1, 2, 3].map((i) => {
    const sm = createSeamAnomalyMaps(800 + i * 31);
    return new THREE.MeshStandardMaterial({
      map: sm.map,
      emissiveMap: sm.emissive,
      emissive: '#ff5d38',
      emissiveIntensity: 1.4,
      roughness: 0.36,
      metalness: 0.12,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 1.0,
    });
  });

  const cutFaceMat = new THREE.MeshStandardMaterial({
    map: cutGrain,
    color: '#a3abb7',
    roughness: 0.50,
    metalness: 0.12,
  });

  return {
    // Machined titanium spheres, domes & bolted flanges (opaque for fast early-Z rendering!)
    titanium: new THREE.MeshPhysicalMaterial({
      map: ti.map,
      bumpMap: ti.bump,
      bumpScale: 0.22,
      color: '#b4bcc8',
      roughness: 0.28,
      metalness: 0.88,
      clearcoat: 0.08,
      clearcoatRoughness: 0.35,
    }),
    // Recessed titanium interface rings & forged flange shoulders
    titaniumRing: new THREE.MeshPhysicalMaterial({
      map: ti.map,
      bumpMap: ti.bump,
      bumpScale: 0.28,
      color: '#7e8692',
      roughness: 0.34,
      metalness: 0.86,
    }),
    titaniumInterior: new THREE.MeshPhysicalMaterial({
      map: ti.map,
      bumpMap: ti.bump,
      bumpScale: 0.20,
      color: '#676e78',
      roughness: 0.38,
      metalness: 0.82,
    }),
    boltSteel: new THREE.MeshStandardMaterial({
      color: '#34383f',
      roughness: 0.30,
      metalness: 0.90,
    }),
    bondEpoxy: new THREE.MeshPhysicalMaterial({
      color: '#9c7544',
      roughness: 0.38,
      metalness: 0.12,
      clearcoat: 0.32,
      clearcoatRoughness: 0.28,
    }),
    viewportAcrylic: new THREE.MeshPhysicalMaterial({
      color: '#9dc2da',
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 0.90,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.45,
    }),
    crewMannequin: new THREE.MeshPhysicalMaterial({
      color: '#8e96a2',
      roughness: 0.54,
      metalness: 0.12,
    }),
    deckRail: new THREE.MeshStandardMaterial({
      color: '#4c525b',
      roughness: 0.46,
      metalness: 0.72,
    }),
    // Airliner fuselage materials
    airlinerSkin: new THREE.MeshPhysicalMaterial({
      map: air.map,
      bumpMap: air.bump,
      bumpScale: 0.30,
      color: '#dcdbd4',
      roughness: 0.42,
      metalness: 0.10,
      clearcoat: 0.22,
      clearcoatRoughness: 0.35,
    }),
    airlinerFrame: new THREE.MeshPhysicalMaterial({
      color: '#8d95a0',
      roughness: 0.38,
      metalness: 0.82,
    }),
    airlinerHoopGlow: new THREE.MeshStandardMaterial({
      color: '#5ec0ff',
      emissive: '#58b8ff',
      emissiveIntensity: 0,
      roughness: 0.24,
      metalness: 0.2,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }),
    // Force vectors & emitters (high intensity calibrated for subtle post bloom > 2.65)
    vecCyan: new THREE.MeshStandardMaterial({
      color: '#73caff',
      emissive: '#56b6ff',
      emissiveIntensity: 2.5,
      roughness: 0.22,
      metalness: 0.1,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }),
    vecCrimson: new THREE.MeshStandardMaterial({
      color: '#ff5d42',
      emissive: '#e8382e',
      emissiveIntensity: 2.9,
      roughness: 0.20,
      metalness: 0.1,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }),
    stressRing: new THREE.MeshStandardMaterial({
      color: '#ff6b3d',
      emissive: '#ff5228',
      emissiveIntensity: 0.0,
      roughness: 0.28,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }),
    // Autoclave studio architectural ring hardware
    autoclaveSteel: new THREE.MeshPhysicalMaterial({
      color: '#747c88',
      bumpMap: ti.bump,
      bumpScale: 0.18,
      roughness: 0.34,
      metalness: 0.88,
    }),
    autoclaveCoil: new THREE.MeshStandardMaterial({
      color: '#342c28',
      emissive: '#ff7428',
      emissiveIntensity: 0.0,
      roughness: 0.30,
      metalness: 0.4,
    }),
    autoclaveScan: new THREE.MeshStandardMaterial({
      color: '#ff9642',
      emissive: '#ff7a28',
      emissiveIntensity: 2.8,
      roughness: 0.2,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }),
    sawPlane: new THREE.MeshStandardMaterial({
      color: '#ff6b3d',
      emissive: '#ff6b3d',
      emissiveIntensity: 2.9,
      roughness: 0.2,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }),
    cutFaceMat,
    carbonLayers,
    carbonCutaway,
    cutoffLayers,
    seamAnomalies,
  };
}
