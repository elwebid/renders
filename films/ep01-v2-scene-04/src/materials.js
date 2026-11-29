// Studio PBR materials + procedural HDR studio softbox lightroom (100% deterministic locally and on CI).
import * as THREE from 'three';

// Build an HDR studio softbox reflection environment using PMREMGenerator.fromScene
// Matches styles/teardown/STYLE.md §2: warm key softbox, cool rim bank, soft top diffuser, dark graphite cyclorama.
export function buildStudioEnv(renderer) {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#0c0d10');

  const panel = (w, h, color, intensity, pos, target = [0, 0, 0]) => {
    const c = new THREE.Color(color).multiplyScalar(intensity);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })
    );
    m.position.set(...pos);
    m.lookAt(...target);
    envScene.add(m);
  };

  // Large overhead softbox diffuser
  panel(24, 18, '#f8f5ef', 3.4, [0, 16, 0], [0, 0, 0]);
  // Warm front-right key softbox
  panel(14, 10, '#fff0dc', 5.2, [14, 11, 14], [0, 0, 0]);
  // Cool back-left rim strip (long horizontal specular catchlight along mast & hull!)
  panel(26, 5.5, '#cfe2ff', 6.4, [-16, 7, -14], [0, 0, 0]);
  // Tall vertical specular strip to give clean longitudinal highlights along the 72.25 m aluminium mast
  panel(3.5, 28, '#e6eeff', 4.6, [-14, 6, 12], [0, 4, 0]);
  panel(3.0, 26, '#fff3e4', 3.6, [16, 6, -10], [0, 4, 0]);
  // Subtle low neutral floor bounce
  panel(30, 30, '#2a2d33', 0.9, [0, -10, 0], [0, 0, 0]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const rt = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  return rt.texture;
}

// Deterministic seeded PRNG for procedural surface textures
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Procedural Burmese teak decking planks (albedo + roughness + bump)
function makeTeakMaps() {
  const S = 512;
  const rng = mulberry(4011);
  const cCol = document.createElement('canvas'); cCol.width = cCol.height = S;
  const cRough = document.createElement('canvas'); cRough.width = cRough.height = S;
  const cBump = document.createElement('canvas'); cBump.width = cBump.height = S;
  const gC = cCol.getContext('2d'), gR = cRough.getContext('2d'), gB = cBump.getContext('2d');

  const planks = 16;
  const pw = S / planks;
  for (let i = 0; i < planks; i++) {
    const y0 = i * pw;
    const tone = (rng() - 0.5) * 16;
    const r = Math.round(156 + tone), g = Math.round(118 + tone * 0.8), b = Math.round(76 + tone * 0.55);
    gC.fillStyle = `rgb(${r},${g},${b})`;
    gC.fillRect(0, y0, S, pw);

    const rv = Math.round(162 + (rng() - 0.5) * 26);
    gR.fillStyle = `rgb(${rv},${rv},${rv})`;
    gR.fillRect(0, y0, S, pw);

    gB.fillStyle = '#c8c8c8';
    gB.fillRect(0, y0, S, pw);

    // Fine longitudinal wood grain streaks
    for (let s = 0; s < 14; s++) {
      const sy = y0 + 2 + rng() * (pw - 4);
      const da = (rng() - 0.5) * 0.14;
      gC.fillStyle = da > 0 ? `rgba(255,235,205,${da})` : `rgba(45,28,12,${-da})`;
      gC.fillRect(0, sy, S, 1.2);
    }
    // Dark Sikaflex caulking seam
    gC.fillStyle = '#1b1917';
    gC.fillRect(0, y0, S, 2.2);
    gR.fillStyle = '#d8d8d8';
    gR.fillRect(0, y0, S, 2.2);
    gB.fillStyle = '#2a2a2a';
    gB.fillRect(0, y0, S, 2.2);

    // Butt joint
    const bx = ((i * 197 + 63) % (S - 40)) + 20;
    gC.fillStyle = '#1d1b18';
    gC.fillRect(bx, y0, 1.8, pw);
    gB.fillStyle = '#303030';
    gB.fillRect(bx, y0, 1.8, pw);
  }

  const wrap = (cv, isSRGB) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3.5, 3.5);
    if (isSRGB) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: wrap(cCol, true), roughnessMap: wrap(cRough, false), bumpMap: wrap(cBump, false) };
}

// Procedural finely brushed marine aluminium texture (for 72.25 m hollow mast & boom)
function makeBrushedMetalMaps() {
  const S = 512;
  const rng = mulberry(7225);
  const cRough = document.createElement('canvas'); cRough.width = cRough.height = S;
  const cBump = document.createElement('canvas'); cBump.width = cBump.height = S;
  const gR = cRough.getContext('2d'), gB = cBump.getContext('2d');
  gR.fillStyle = '#4a4a4a'; gR.fillRect(0, 0, S, S);
  gB.fillStyle = '#808080'; gB.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) {
    const x = rng() * S;
    const v = Math.round(58 + rng() * 34);
    gR.fillStyle = `rgb(${v},${v},${v})`;
    gR.fillRect(x, 0, 1.2, S);
    const bv = Math.round(115 + rng() * 26);
    gB.fillStyle = `rgb(${bv},${bv},${bv})`;
    gB.fillRect(x, 0, 1.0, S);
  }
  // Horizontal weld seam bands along the hollow aluminium spar
  for (let y = 64; y < S; y += 128) {
    gR.fillStyle = '#6e6e6e'; gR.fillRect(0, y, S, 2);
    gB.fillStyle = '#505050'; gB.fillRect(0, y, S, 2);
  }
  const wrap = cv => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 6);
    return t;
  };
  return { roughnessMap: wrap(cRough), bumpMap: wrap(cBump) };
}

// Procedural industrial steel plate texture (for internal hydraulic keel trunk & centreboard)
function makeMachinedSteelMaps() {
  const S = 256;
  const rng = mulberry(2226);
  const cRough = document.createElement('canvas'); cRough.width = cRough.height = S;
  const gR = cRough.getContext('2d');
  gR.fillStyle = '#626262'; gR.fillRect(0, 0, S, S);
  for (let i = 0; i < 420; i++) {
    const y = rng() * S;
    const v = Math.round(78 + rng() * 36);
    gR.fillStyle = `rgb(${v},${v},${v})`;
    gR.fillRect(0, y, S, 1.5);
  }
  const t = new THREE.CanvasTexture(cRough);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
}

export function createMaterials() {
  const teak = makeTeakMaps();
  const alu = makeBrushedMetalMaps();
  const steelR = makeMachinedSteelMaps();

  return {
    // S/Y Bayesian painted navy marine aluminium hull (lifted from black so studio rim separates cleanly)
    hullNavy: new THREE.MeshPhysicalMaterial({
      color: '#23364f',
      roughness: 0.28,
      metalness: 0.22,
      clearcoat: 0.68,
      clearcoatRoughness: 0.18,
    }),
    // Hull anti-fouling lower boot (warm deep graphite-slate)
    hullLower: new THREE.MeshPhysicalMaterial({
      color: '#2e343d',
      roughness: 0.56,
      metalness: 0.14,
      sheen: 0.18,
      sheenRoughness: 0.75,
    }),
    // Thin crisp off-white boot stripe at waterline
    bootStripe: new THREE.MeshPhysicalMaterial({
      color: '#ebe7de',
      roughness: 0.32,
      clearcoat: 0.45,
    }),
    // Hull interior structural aluminium framing (visible when hull lifts over trunk!)
    hullInterior: new THREE.MeshPhysicalMaterial({
      color: '#525861',
      roughness: 0.46,
      metalness: 0.68,
    }),
    // Pearl-white Perini Navi superstructure
    superWhite: new THREE.MeshPhysicalMaterial({
      color: '#dfdcd4',
      roughness: 0.34,
      metalness: 0.06,
      clearcoat: 0.48,
      clearcoatRoughness: 0.24,
      sheen: 0.15,
      sheenRoughness: 0.7,
    }),
    // Dark tinted bridge & saloon glazing
    glass: new THREE.MeshPhysicalMaterial({
      color: '#141b26',
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      reflectivity: 0.95,
    }),
    // Burmese teak decking with procedural planks & caulking
    teak: new THREE.MeshPhysicalMaterial({
      map: teak.map,
      roughnessMap: teak.roughnessMap,
      bumpMap: teak.bumpMap,
      bumpScale: 0.04,
      roughness: 0.76,
      metalness: 0.0,
      sheen: 0.18,
      sheenRoughness: 0.85,
    }),
    // 72.25 m brushed hollow aluminium mast & massive furling boom
    aluminium: new THREE.MeshPhysicalMaterial({
      color: '#c7ccd4',
      roughnessMap: alu.roughnessMap,
      bumpMap: alu.bumpMap,
      bumpScale: 0.025,
      roughness: 0.48,
      metalness: 0.88,
      clearcoat: 0.14,
      clearcoatRoughness: 0.35,
    }),
    // Slightly darker machined aluminium for boom trough & fittings
    aluDark: new THREE.MeshPhysicalMaterial({
      color: '#737982',
      roughnessMap: steelR,
      roughness: 0.42,
      metalness: 0.84,
    }),
    // Carbon-composite / dark anodised spreaders & furler drums
    spreader: new THREE.MeshPhysicalMaterial({
      color: '#3f444d',
      roughness: 0.38,
      metalness: 0.44,
      clearcoat: 0.25,
      clearcoatRoughness: 0.35,
    }),
    // Furled Dacron/membrane sail roll stowed tightly inside boom & headstay furlers
    furledSail: new THREE.MeshPhysicalMaterial({
      color: '#cfc9bc',
      roughness: 0.78,
      metalness: 0.0,
      sheen: 0.35,
      sheenRoughness: 0.8,
      sheenColor: '#f4f0e8',
    }),
    // Polished marine stainless steel standing rigging, rails, anchors & hydraulic rods
    stainless: new THREE.MeshStandardMaterial({
      color: '#dde2e8',
      roughness: 0.20,
      metalness: 0.96,
    }),
    // Heavy welded structural steel keel trunk casing
    trunkSteel: new THREE.MeshPhysicalMaterial({
      color: '#484e57',
      roughnessMap: steelR,
      roughness: 0.48,
      metalness: 0.78,
    }),
    // Cast-lead/steel retractable centreboard hydrofoil & heavy ballast bulb
    centreboard: new THREE.MeshPhysicalMaterial({
      color: '#5a616c',
      roughnessMap: steelR,
      roughness: 0.40,
      metalness: 0.82,
      clearcoat: 0.12,
      clearcoatRoughness: 0.4,
    }),
    // Machined brass hydraulic manifolds, guide bushings & locking pins
    brass: new THREE.MeshStandardMaterial({
      color: '#c9a15a',
      roughness: 0.30,
      metalness: 0.95,
    }),
    // ONE accent detail on the mechanical hardware (#ff6b3d): hydraulic travel collar & datum rings
    accent: new THREE.MeshPhysicalMaterial({
      color: '#e55c30',
      roughness: 0.38,
      metalness: 0.22,
      clearcoat: 0.3,
    }),
    // High-threshold emissive for CG datum reticle & hydraulic lock indicator (triggers subtle bloom > 1.6)
    accentGlow: new THREE.MeshStandardMaterial({
      color: '#ff6b3d',
      emissive: '#ff6b3d',
      emissiveIntensity: 0.0,
      roughness: 0.25,
      metalness: 0.1,
    }),
    // Bare-pole windage aerodynamic load sheet (translucent #ff6b3d engineering visualization)
    windPlane: new THREE.MeshBasicMaterial({
      color: '#ff6b3d',
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    windLine: new THREE.MeshStandardMaterial({
      color: '#ff7b4e',
      emissive: '#ff6b3d',
      emissiveIntensity: 0.0,
      transparent: true,
      opacity: 0.0,
      roughness: 0.3,
    }),
    // 10-meter coastal cruiser gelcoat hull (clean studio contrast)
    cruiserWhite: new THREE.MeshPhysicalMaterial({
      color: '#e3dfd6',
      roughness: 0.32,
      metalness: 0.04,
      clearcoat: 0.55,
      clearcoatRoughness: 0.2,
    }),
    cruiserStripe: new THREE.MeshPhysicalMaterial({
      color: '#2c4666',
      roughness: 0.35,
      clearcoat: 0.45,
    }),
    // Dark matte hardware / fenders / winches
    darkHardware: new THREE.MeshStandardMaterial({
      color: '#25272b',
      roughness: 0.52,
      metalness: 0.4,
    }),
  };
}
