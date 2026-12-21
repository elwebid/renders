// Unified studio HDRI reflections & PBR material library for Episode 5, Scene 3.
// Combines all three forensic stations (Dali WAGO 280-681, Flight 1282 MED Plug, Titan 5-Layer Carbon Hull)
// on one dark-graphite studio bench with lifted mid-tones (never crushed black) and bloom threshold = 2.60.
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

  panel(28, 16, '#fff3e6', 1.65, [15, 22, 16], [0, 0, 0]);
  panel(34, 9,  '#cde0ff', 1.50, [-22, 11, -16], [0, 0, 0]);
  panel(20, 11, '#c6d8f2', 1.00, [20, 9, -15], [0, 0, 0]);
  panel(42, 42, '#e0e6ef', 0.46, [0, 30, 0], [0, 0, 0]);
  panel(48, 48, '#282b31', 0.40, [0, -20, 0], [0, 0, 0]);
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

// --- Dali textures ---
function makePolyamideNoise() {
  const rng = mulberry(1337);
  return makeTex(256, 256, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 122 + Math.floor((rng() - 0.5) * 32);
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, { repeat: [4, 4] });
}

function makeBrushed(horizontal = true, seed = 4201) {
  const rng = mulberry(seed);
  const t = makeTex(512, 128, (g, w, h) => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 480; i++) {
      const y = Math.floor(rng() * h);
      const v = 90 + Math.floor(rng() * 82);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(0, y, w, 1 + Math.floor(rng() * 2));
    }
  }, { repeat: [2, 2] });
  if (!horizontal) t.rotation = Math.PI / 2;
  return t;
}

export function makeMarkerTexture(text, highlight = false) {
  return makeTex(256, 512, (g) => {
    g.fillStyle = highlight ? '#f4f2ec' : '#dedcd5';
    g.fillRect(0, 0, 256, 512);
    g.strokeStyle = 'rgba(0,0,0,0.08)';
    g.lineWidth = 4;
    g.strokeRect(10, 10, 236, 492);
    if (highlight) {
      g.fillStyle = '#ff6b3d';
      g.fillRect(20, 28, 216, 16);
      g.fillRect(20, 468, 216, 16);
    }
    g.save();
    g.translate(128, 256);
    g.rotate(-Math.PI / 2);
    g.fillStyle = '#181a1e';
    g.font = '700 108px "JBMono", monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 0, 4);
    g.restore();
  }, { srgb: true });
}

export function makeWireLabelTexture(code = '1', sub = 'W1') {
  return makeTex(1024, 512, (g) => {
    g.fillStyle = '#edece6';
    g.fillRect(0, 0, 1024, 512);
    g.fillStyle = 'rgba(0,0,0,0.018)';
    for (let x = 0; x < 1024; x += 6) g.fillRect(x, 0, 2, 512);
    g.fillStyle = 'rgba(25,28,32,0.16)';
    g.fillRect(0, 34, 1024, 6);
    g.fillRect(0, 472, 1024, 6);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = 0; i < 4; i++) {
      const cx = 128 + i * 256;
      g.fillStyle = '#141619';
      g.font = '700 220px "JBMono", monospace';
      g.fillText(code, cx, 232);
      g.font = '600 54px "JBMono", monospace';
      g.fillStyle = '#3a3d44';
      g.fillText(sub, cx, 396);
    }
  }, { srgb: true });
}

// --- Flight 1282 textures ---
function createAircraftSkinMaps() {
  const rng = mulberry(7379);
  const map = makeTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#cfcdc6';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 550; i++) {
      g.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(18,22,26,0.022)';
      g.fillRect(0, rng() * h, w, 2 + rng() * 6);
    }
    g.strokeStyle = 'rgba(55,60,68,0.42)';
    g.lineWidth = 2.0;
    for (const y of [190, 512, 834]) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.24)';
      g.beginPath(); g.moveTo(0, y + 2); g.lineTo(w, y + 2); g.stroke();
      g.strokeStyle = 'rgba(55,60,68,0.42)';
    }
    for (const x of [256, 768]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (const y of [176, 204, 498, 526, 820, 848]) {
      for (let x = 12; x < w; x += 22) {
        g.fillStyle = 'rgba(48,52,58,0.42)';
        g.beginPath(); g.arc(x, y, 2.2, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.28)';
        g.beginPath(); g.arc(x - 0.7, y - 0.7, 1.0, 0, Math.PI * 2); g.fill();
      }
    }
  }, { srgb: true });

  const bump = makeTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#323232'; g.lineWidth = 2.4;
    for (const y of [190, 512, 834]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    for (const x of [256, 768]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (const y of [176, 204, 498, 526, 820, 848]) {
      for (let x = 12; x < w; x += 22) {
        g.fillStyle = '#4c4c4c'; g.beginPath(); g.arc(x, y, 2.4, 0, Math.PI * 2); g.fill();
      }
    }
  });
  return { map, bump };
}

function createPrimerMaps() {
  const rng = mulberry(2504);
  const map = makeTex(512, 512, (g, w, h) => {
    g.fillStyle = '#6c7a4c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3200; i++) {
      g.fillStyle = rng() > 0.5 ? `rgba(165,184,120,${0.03 + rng() * 0.04})` : `rgba(34,42,22,${0.03 + rng() * 0.04})`;
      g.fillRect(rng() * w, rng() * h, 2 + rng() * 4, 2 + rng() * 4);
    }
  }, { srgb: true, repeat: [2, 3] });
  const bump = makeTex(512, 512, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      const v = Math.floor(114 + rng() * 28);
      g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, { repeat: [2, 3] });
  return { map, bump };
}

function createRow26PlacardMap() {
  return makeTex(256, 96, (g, w, h) => {
    g.fillStyle = '#2c2f34'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#9aa0a8'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#f1efe9'; g.font = '600 46px "Inter", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('ROW 26', w / 2, h / 2 + 2);
  }, { srgb: true });
}

// --- Titan textures ---
function createCarbonMaps(seed, baseHex, hiHex, angleDeg = 0, repeat = [6, 3]) {
  const rng = mulberry(seed);
  const map = makeTex(512, 512, (g, w, h) => {
    g.fillStyle = baseHex; g.fillRect(0, 0, w, h);
    g.save();
    g.translate(w / 2, h / 2); g.rotate(angleDeg * Math.PI / 180); g.translate(-w, -h);
    const tow = 16;
    for (let y = 0; y < h * 2; y += tow) {
      for (let x = 0; x < w * 2; x += tow) {
        const isWarp = ((Math.floor(x / tow) + Math.floor(y / tow)) % 4) < 2;
        g.fillStyle = isWarp ? hiHex : 'rgba(26,29,34,0.55)';
        g.fillRect(x + 1, y + 1, tow - 2, tow - 2);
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
    for (let i = 0; i < 1200; i++) {
      g.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(10,12,15,0.04)';
      g.fillRect(rng() * w, rng() * h, 2 + rng() * 5, 2 + rng() * 5);
    }
  }, { srgb: true, repeat });

  const bump = makeTex(512, 512, (g, w, h) => {
    g.fillStyle = '#7c7c7c'; g.fillRect(0, 0, w, h);
    g.save();
    g.translate(w / 2, h / 2); g.rotate(angleDeg * Math.PI / 180); g.translate(-w, -h);
    const tow = 16;
    for (let y = 0; y < h * 2; y += tow) {
      for (let x = 0; x < w * 2; x += tow) {
        const isWarp = ((Math.floor(x / tow) + Math.floor(y / tow)) % 4) < 2;
        g.fillStyle = isWarp ? '#b4b4b4' : '#565656';
        g.fillRect(x + 1, y + 1, tow - 2, tow - 2);
      }
    }
    g.restore();
  }, { repeat });
  return { map, bump };
}

function createTitaniumMaps() {
  const rng = mulberry(2536);
  const map = makeTex(512, 512, (g, w, h) => {
    g.fillStyle = '#aeb6c2'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const v = Math.floor(164 + (rng() - 0.5) * 18);
      g.fillStyle = `rgb(${v},${v + 5},${v + 12})`; g.fillRect(0, y, w, 1.5);
    }
  }, { srgb: true, repeat: [2, 2] });
  const bump = makeTex(512, 512, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const v = Math.floor(114 + rng() * 28);
      g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, w, 1.4);
    }
  }, { repeat: [2, 2] });
  return { map, bump };
}

function createCutEndGrainMap() {
  const rng = mulberry(1191);
  return makeTex(512, 512, (g, w, h) => {
    g.fillStyle = '#474d56'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      const shade = 58 + Math.floor(rng() * 34);
      g.fillStyle = `rgb(${shade},${shade + 4},${shade + 9})`; g.fillRect(0, y, w, 2);
    }
    for (let i = 0; i < 380; i++) {
      g.fillStyle = rng() > 0.72 ? 'rgba(180,126,64,0.24)' : 'rgba(22,24,28,0.45)';
      g.fillRect(rng() * w, rng() * h, 4 + rng() * 14, 1.6);
    }
  }, { srgb: true, repeat: [2, 2] });
}

// Cured mint-amber film adhesive + elongated Layer 1/2 inter-layer voids (NTSB MIR-25-36 pp. 35-36)
function createL12AdhesiveVoidMaps() {
  const rng = mulberry(5030);
  const map = makeTex(512, 512, (g, w, h) => {
    g.fillStyle = '#4a5a4d'; // muted cured film adhesive tint
    g.fillRect(0, 0, w, h);
    // Subtle adhesive weave sheen
    for (let y = 0; y < h; y += 6) {
      g.fillStyle = y % 12 === 0 ? 'rgba(128,158,132,0.12)' : 'rgba(34,42,36,0.12)';
      g.fillRect(0, y, w, 3);
    }
    // Resin-rich amber rub tracks
    for (let i = 0; i < 55; i++) {
      const x = rng() * w, y = rng() * h;
      const rw = 26 + rng() * 78, rh = 6 + rng() * 14;
      const gr = g.createRadialGradient(x, y, 2, x, y, rw * 0.58);
      gr.addColorStop(0, 'rgba(214,154,76,0.68)');
      gr.addColorStop(1, 'rgba(54,48,36,0.0)');
      g.fillStyle = gr;
      g.fillRect(x - rw, y - rh, rw * 2, rh * 2);
    }
    // Elongated dark peel-ply void pockets highlighted with forensic vermilion rim
    for (let i = 0; i < 20; i++) {
      const cx = 42 + rng() * (w - 84), cy = 42 + rng() * (h - 84);
      const rx = 20 + rng() * 48, ry = 8 + rng() * 18;
      g.save();
      g.translate(cx, cy); g.rotate((rng() - 0.5) * 0.35);
      const gr = g.createRadialGradient(0, 0, 2, 0, 0, rx);
      gr.addColorStop(0.0, '#1e1616');
      gr.addColorStop(0.45, '#b82a1e');
      gr.addColorStop(0.75, '#ff6438');
      gr.addColorStop(1.0, 'rgba(74,90,77,0.0)');
      g.fillStyle = gr;
      g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
  }, { srgb: true });

  const emissive = makeTex(512, 512, (g, w, h) => {
    g.fillStyle = '#000000'; g.fillRect(0, 0, w, h);
    const r2 = mulberry(5030);
    for (let i = 0; i < 55; i++) { r2(); r2(); r2(); r2(); }
    for (let i = 0; i < 20; i++) {
      const cx = 42 + r2() * (w - 84), cy = 42 + r2() * (h - 84);
      const rx = 20 + r2() * 48, ry = 8 + r2() * 18;
      const rot = (r2() - 0.5) * 0.35;
      g.save();
      g.translate(cx, cy); g.rotate(rot);
      const gr = g.createRadialGradient(0, 0, 2, 0, 0, rx);
      gr.addColorStop(0.0, '#000000');
      gr.addColorStop(0.48, '#e8382e');
      gr.addColorStop(0.75, '#ff6b3d');
      gr.addColorStop(1.0, '#000000');
      g.fillStyle = gr;
      g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
  }, { srgb: true });
  return { map, emissive };
}

// Soft additive thermal glow sprite texture for Dali Wire 1 hotspot
function createHotspotTexture() {
  return makeTex(256, 256, (g) => {
    const gr = g.createRadialGradient(128, 128, 8, 128, 128, 124);
    gr.addColorStop(0.0, 'rgba(255,220,136,1.0)');
    gr.addColorStop(0.28, 'rgba(255,118,48,0.85)');
    gr.addColorStop(0.60, 'rgba(232,56,46,0.34)');
    gr.addColorStop(1.0, 'rgba(232,56,46,0.0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  }, { srgb: true });
}

export function createMaterials() {
  const polyBump = makePolyamideNoise();
  const brushH = makeBrushed(true, 4201);
  const brushV = makeBrushed(false, 4209);
  const skin = createAircraftSkinMaps();
  const primer = createPrimerMaps();
  const row26Map = createRow26PlacardMap();
  const ti = createTitaniumMaps();
  const cutGrain = createCutEndGrainMap();
  const l12Maps = createL12AdhesiveVoidMaps();
  const carbonEven = createCarbonMaps(101, '#545c68', '#7e8898', 18, [6, 3]);
  const carbonOdd  = createCarbonMaps(202, '#4c535e', '#707a8a', -18, [6, 3]);

  const stopPadGlows = Array.from({ length: 12 }, () => new THREE.MeshStandardMaterial({
    color: '#2a2e34', emissive: '#ff6b3d', emissiveIntensity: 0, roughness: 0.25, metalness: 0.35,
  }));

  const boltBoreRings = Array.from({ length: 4 }, () => new THREE.MeshStandardMaterial({
    color: '#b8251d', emissive: '#e8382e', emissiveIntensity: 0.4, roughness: 0.28, metalness: 0.20,
  }));

  const layerTints = ['#d4dae4', '#c2c8d2', '#d7dde6', '#c5cbd5', '#dce2eb'];
  const carbonLayers = [0, 1, 2, 3, 4].map((i) => {
    const tex = i % 2 === 0 ? carbonEven : carbonOdd;
    return new THREE.MeshStandardMaterial({
      map: tex.map, bumpMap: tex.bump, bumpScale: 0.42,
      color: layerTints[i], roughness: 0.40, metalness: 0.18,
      emissive: '#000000', emissiveIntensity: 0,
    });
  });

  // Margin exhaustion bar materials (one per station)
  const marginFills = [0, 1, 2].map(() => new THREE.MeshStandardMaterial({
    color: '#ff6b3d', emissive: '#ff6b3d', emissiveIntensity: 1.5, roughness: 0.25, metalness: 0.1,
  }));

  // Diagnostic warning-system scan ring materials (one per station)
  const scanRingMats = [0, 1, 2].map(() => new THREE.MeshStandardMaterial({
    color: '#6bc4ff', emissive: '#58b4ff', emissiveIntensity: 1.8,
    roughness: 0.2, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide,
  }));

  return {
    // --- Dali WAGO 280-681 ---
    polyamide: new THREE.MeshPhysicalMaterial({
      color: '#8f949e', roughness: 0.56, sheen: 0.25, sheenRoughness: 0.80, sheenColor: '#ffffff',
      bumpMap: polyBump, bumpScale: 0.05,
    }),
    polyamideCover: new THREE.MeshPhysicalMaterial({
      color: '#9aa0aa', roughness: 0.54, sheen: 0.28, sheenRoughness: 0.78, sheenColor: '#ffffff',
      bumpMap: polyBump, bumpScale: 0.04,
    }),
    polyamideLight: new THREE.MeshPhysicalMaterial({ color: '#a4aab4', roughness: 0.52, sheen: 0.22, sheenRoughness: 0.8 }),
    polyamideDark: new THREE.MeshStandardMaterial({ color: '#646974', roughness: 0.62 }),
    cavityDark: new THREE.MeshStandardMaterial({ color: '#22252b', roughness: 0.80 }),
    dinSteel: new THREE.MeshStandardMaterial({ color: '#b4bcc8', roughness: 0.38, metalness: 0.78, roughnessMap: brushH }),
    copper: new THREE.MeshStandardMaterial({ color: '#db7e4a', roughness: 0.26, metalness: 0.90, roughnessMap: brushH }),
    copperBright: new THREE.MeshStandardMaterial({ color: '#ed945c', roughness: 0.22, metalness: 0.92 }),
    stainless: new THREE.MeshStandardMaterial({ color: '#c0c8d4', roughness: 0.30, metalness: 0.84, roughnessMap: brushV }),
    stainlessBright: new THREE.MeshStandardMaterial({ color: '#d4dce6', roughness: 0.24, metalness: 0.88 }),
    tinnedCopper: new THREE.MeshStandardMaterial({ color: '#dce0e6', roughness: 0.24, metalness: 0.94 }),
    tinnedCopperDark: new THREE.MeshStandardMaterial({ color: '#b6bcc6', roughness: 0.32, metalness: 0.90 }),
    ferruleBlue: new THREE.MeshPhysicalMaterial({ color: '#2478f2', roughness: 0.40, clearcoat: 0.28, clearcoatRoughness: 0.34, sheen: 0.2 }),
    wireJacket: new THREE.MeshPhysicalMaterial({ color: '#464c56', roughness: 0.68, sheen: 0.18, sheenRoughness: 0.85 }),
    siliconeWhite: new THREE.MeshPhysicalMaterial({ color: '#eeede7', roughness: 0.72, sheen: 0.35, sheenRoughness: 0.85, sheenColor: '#ffffff' }),
    hotspot: new THREE.MeshStandardMaterial({
      color: '#2b130a', emissive: '#ff6b3d', emissiveIntensity: 0, roughness: 0.35, transparent: true, opacity: 0,
    }),
    hotspotTex: createHotspotTexture(),

    // --- Flight 1282 MED Plug ---
    skin: new THREE.MeshPhysicalMaterial({
      map: skin.map, bumpMap: skin.bump, bumpScale: 0.36,
      color: '#d8d6cf', roughness: 0.46, metalness: 0.10, clearcoat: 0.16, clearcoatRoughness: 0.40,
    }),
    plugSkin: new THREE.MeshPhysicalMaterial({
      map: skin.map, bumpMap: skin.bump, bumpScale: 0.36,
      color: '#d2cfc7', roughness: 0.44, metalness: 0.12, clearcoat: 0.18, clearcoatRoughness: 0.38,
    }),
    aluminum: new THREE.MeshPhysicalMaterial({ color: '#bcc4d0', bumpMap: brushH, bumpScale: 0.20, roughness: 0.34, metalness: 0.84 }),
    aluminumDark: new THREE.MeshPhysicalMaterial({ color: '#7a828e', bumpMap: brushH, bumpScale: 0.22, roughness: 0.42, metalness: 0.80 }),
    primer: new THREE.MeshPhysicalMaterial({
      map: primer.map, bumpMap: primer.bump, bumpScale: 0.26,
      color: '#95a66c', roughness: 0.64, metalness: 0.08, sheen: 0.12,
    }),
    padSteel: new THREE.MeshPhysicalMaterial({ color: '#687282', bumpMap: brushH, bumpScale: 0.16, roughness: 0.28, metalness: 0.90, clearcoat: 0.08 }),
    fitSteel: new THREE.MeshPhysicalMaterial({ color: '#d2dae4', bumpMap: brushH, bumpScale: 0.18, roughness: 0.24, metalness: 0.90 }),
    steelDark: new THREE.MeshStandardMaterial({ color: '#525964', roughness: 0.34, metalness: 0.88 }),
    brass: new THREE.MeshStandardMaterial({ color: '#be954f', roughness: 0.36, metalness: 0.94 }),
    rubber: new THREE.MeshStandardMaterial({ color: '#26292e', roughness: 0.88, metalness: 0.04 }),
    boreInterior: new THREE.MeshStandardMaterial({ color: '#180d0e', roughness: 0.65, metalness: 0.35 }),
    primerRing: new THREE.MeshStandardMaterial({ color: '#889862', roughness: 0.56, metalness: 0.10 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#8da4b8', roughness: 0.10, metalness: 0.08, transparent: true, opacity: 0.40, clearcoat: 0.85 }),
    cabinWall: new THREE.MeshPhysicalMaterial({ color: '#c6c1b6', roughness: 0.72, sheen: 0.14, transparent: true, opacity: 1.0 }),
    cabinTrim: new THREE.MeshPhysicalMaterial({ color: '#7c7a75', roughness: 0.56, transparent: true, opacity: 1.0 }),
    row26Placard: new THREE.MeshStandardMaterial({ map: row26Map, roughness: 0.45, metalness: 0.15, transparent: true, opacity: 1.0 }),
    boltActive: new THREE.MeshPhysicalMaterial({ color: '#cdd6e2', roughness: 0.26, metalness: 0.92, emissive: '#22384e', emissiveIntensity: 0.15 }),
    pressureCrimson: new THREE.MeshStandardMaterial({
      color: '#ff6044', emissive: '#e8382e', emissiveIntensity: 2.9, roughness: 0.2,
      transparent: true, opacity: 0.0, depthWrite: false,
    }),
    escapeRail: new THREE.MeshStandardMaterial({
      color: '#ff6b3d', emissive: '#ff6b3d', emissiveIntensity: 2.4, roughness: 0.25,
      transparent: true, opacity: 0.0, depthWrite: false,
    }),
    stopPadGlows,
    boltBoreRings,

    // --- Titan 5-Layer Carbon Hull ---
    titanium: new THREE.MeshPhysicalMaterial({
      map: ti.map, bumpMap: ti.bump, bumpScale: 0.22,
      color: '#b6beca', roughness: 0.28, metalness: 0.88, clearcoat: 0.08,
    }),
    titaniumRing: new THREE.MeshPhysicalMaterial({
      map: ti.map, bumpMap: ti.bump, bumpScale: 0.26,
      color: '#808894', roughness: 0.34, metalness: 0.86,
    }),
    bondEpoxy: new THREE.MeshPhysicalMaterial({ color: '#9c7544', roughness: 0.38, metalness: 0.12, clearcoat: 0.30 }),
    cutFaceMat: new THREE.MeshStandardMaterial({ map: cutGrain, color: '#a3abb7', roughness: 0.50, metalness: 0.12 }),
    carbonLayers,
    seamL12Void: new THREE.MeshStandardMaterial({
      map: l12Maps.map, emissiveMap: l12Maps.emissive, emissive: '#ff5d38', emissiveIntensity: 1.5,
      roughness: 0.38, metalness: 0.10, side: THREE.DoubleSide, transparent: true, opacity: 1.0,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    }),
    adhesiveDust: new THREE.MeshStandardMaterial({
      color: '#f2e4bc', emissive: '#df9c44', emissiveIntensity: 0.95, roughness: 0.68, metalness: 0.05,
    }),
    vecHydroCrimson: new THREE.MeshStandardMaterial({
      color: '#ff5c42', emissive: '#e8382e', emissiveIntensity: 2.9, roughness: 0.20,
      transparent: true, opacity: 0.0, depthWrite: false,
    }),
    cradleSteel: new THREE.MeshStandardMaterial({ color: '#3a3f48', roughness: 0.44, metalness: 0.72 }),

    // --- Floor synthesis props ---
    marginTrack: new THREE.MeshStandardMaterial({ color: '#242830', roughness: 0.60, metalness: 0.25 }),
    marginFrame: new THREE.MeshStandardMaterial({ color: '#666c78', roughness: 0.40, metalness: 0.78 }),
    marginFills,
    scanRingMats,
  };
}
