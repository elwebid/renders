// ep01-v2-scene-07 · S/Y Bayesian: Knockdown, Downflooding & Liferaft Mechanics (65.0 s, 24 fps, 1920x1080)
// Strict Color-Coded Mechanism implementation (styles/precise-mechanism/STYLE.md):
//   - Soft two-tone cel shading, own-colour depth+normal outlines (2x SS), zero bevels, world-space 45° section hatching
//   - Spherical dye fronts spreading from physical entry points
//   - Three linked 3D mechanical stations on one pale neutral engineering plate over #F3F0EA paper:
//       Station 1 (Left):   Cutaway midship hull + 54:18 involute sector inclinometer + 73° detent pawl + G/B plumb linkage
//       Station 2 (Center): 90°-heeled cutaway compartments + 50 m involute rack-and-pinion column + 18-min chronometer drum
//       Station 3 (Right):  Section-cut liferaft canister + 4-layer exploding HRU (locked auto-release) + manual painter spool
import * as THREE from 'three';
import { involute, sectorGear, rackProfile, windows, circle, rectPts, hull, slab, slabXY, spiralStrip, spiralStripXY } from './gears.js';
import { GEARS, gzAt } from './physics.js';
import { makeOutline } from './film-outline.js';
import { makeOverlay } from './film-overlay.js';
import {
  FULL, VO, CUE, DYE, HRU_LAYER,
  heelAt, knockdownClockAt, windActiveAt, floodLevelsAt, depthAt, sinkMinAt,
  hruExplodeAt, hruPressureAt, manualDeployAt,
} from './timeline.js';

THREE.ColorManagement.enabled = false;
const QS = new URLSearchParams(location.search);
const NOGL = QS.has('nogl');
const FROM = parseFloat(QS.get('from') ?? '0');
const TO = parseFloat(QS.get('to') ?? String(FULL));
const W = 1920, H = 1080, PR = 2, TAU = Math.PI * 2;
const deg = d => d * Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = u => u * u * (3 - 2 * u);
const eo = u => 1 - Math.pow(1 - u, 3);

export const PAL = {
  paper: '#F3F0EA',
  neutral: '#DDD8CF',
  plate: '#E4DFD6',
  ink: '#25282D',
  grey: '#7A756D',
  energy: '#E6B94F',   // Warm yellow = Heeling Force & Gravity
  trans: '#79B09F',    // Grey-green  = Downflooding & Hull Ingress
  reg: '#8A97D4',      // Grey-violet = Instruments, Control & HRU
  accent: '#E8472A',   // Single accent = Critical Failure Threshold
};

// ───────────────────────── renderer & camera ─────────────────────────
let renderer = null;
if (!NOGL) {
  renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(PR);
  renderer.setSize(W, H);
  renderer.setClearColor(new THREE.Color(PAL.paper), 1);
  renderer.localClippingEnabled = true;
  document.getElementById('stage').appendChild(renderer.domElement);
}
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(22, W / H, 1, 600);

// ───────────────────────── shader: soft cel + spherical dye + world-space 45° hatching ─────────────────────────
const LIGHT = new THREE.Vector3(-0.55, 1.0, 0.45).normalize();
const lightView = { value: new THREE.Vector3() };

const VS = `
  #include <clipping_planes_pars_vertex>
  varying vec3 vN; varying vec3 vW;
  void main(){
    vN = normalize(normalMatrix * normal);
    vec4 wp = modelMatrix * vec4(position, 1.); vW = wp.xyz;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
  }`;

const FS = `
  #include <clipping_planes_pars_fragment>
  uniform vec3 colA, colB, Ld, O;
  uniform float R, cut, cutMode;
  uniform vec4 P1, P2;
  uniform vec3 hatchU;
  varying vec3 vN; varying vec3 vW;

  vec3 cel(vec3 col, float d){
    float lit = smoothstep(0.02, 0.30, d);
    float deep = smoothstep(-0.55, -0.05, d);
    vec3 shade = col * vec3(.80, .80, .86) * mix(.90, 1., deep);
    vec3 c = mix(shade, col, lit);
    return mix(c, min(col * 1.04 + .015, vec3(1.)), smoothstep(.85, .97, d) * .6);
  }

  void main(){
    #include <clipping_planes_fragment>
    float dd = distance(vW, O);
    float k = 1. - smoothstep(R - .08, R + .08, dd);
    float rim = smoothstep(R - .65, R - .06, dd) * k;
    vec3 col = mix(colA, colB, k);
    col = mix(col, min(colB * 1.10 + .10, vec3(1.)), rim * .55);
    vec3 n = normalize(vN);
    if (!gl_FrontFacing) {
      if (cut > .5) {
        vec3 rd = normalize(vW - cameraPosition);
        float best = 1e9; vec3 hp = vW;
        int nP = cutMode > .5 ? 2 : 1;
        for (int i = 0; i < 2; i++) {
          if (i >= nP) break;
          vec4 P = i == 0 ? P1 : P2;
          vec4 Q = i == 0 ? P2 : P1;
          float dn = dot(P.xyz, rd); if (abs(dn) < 1e-4) continue;
          float s = -(dot(P.xyz, cameraPosition) + P.w) / dn;
          vec3 p = cameraPosition + rd * s;
          bool ok = nP == 1 ? (s > 0.) : (s > 0. && dot(Q.xyz, p) + Q.w > -1e-3);
          if (ok && s < best) { best = s; hp = p; }
        }
        float u = (hp.x - hatchU.x) + (hp.y - hatchU.y) + (hp.z - hatchU.z) * 0.65;
        float f = abs(fract(u / .34) - .5);
        float line = 1. - smoothstep(.13, .21, f);
        vec3 base = mix(col, vec3(1.), .18);
        gl_FragColor = vec4(mix(base, col * .56, line * .85), 1.);
        return;
      }
      n = -n;
    }
    gl_FragColor = vec4(cel(col, dot(n, Ld)), 1.);
  }`;

function makeCutSet(isWedge = false) {
  const P1 = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e4);
  const P2 = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e4);
  const planes = isWedge ? [P1, P2] : [P1];
  return {
    planes, P1, P2, isWedge,
    u: {
      P1: { value: new THREE.Vector4() },
      P2: { value: new THREE.Vector4() },
      hatchU: { value: new THREE.Vector3() },
      cutMode: { value: isWedge ? 1 : 0 },
    },
    nm: new THREE.MeshNormalMaterial({ side: THREE.DoubleSide, clippingPlanes: planes, clipIntersection: isWedge }),
  };
}

const CUT = {
  A: makeCutSet(false), // Station 1 forward hull planar sweep cut
  B: makeCutSet(false), // Station 2 forward cutaway hull compartment plane
  C: makeCutSet(true),  // Station 3 liferaft canister 150° wedge around X-axis
};

function setPlaneZ(cs, zCut, origin) {
  cs.P1.set(new THREE.Vector3(0, 0, -1), zCut); // keep z <= zCut
  cs.u.P1.value.set(cs.P1.normal.x, cs.P1.normal.y, cs.P1.normal.z, cs.P1.constant);
  cs.u.hatchU.value.set(origin[0], origin[1], origin[2]);
}

function setWedgeX(cs, axisYZ, centre, open) {
  const { P1, P2, u } = cs;
  if (open < 1e-4) {
    P1.set(new THREE.Vector3(0, 1, 0), 1e4);
    P2.set(new THREE.Vector3(0, 1, 0), 1e4);
  } else {
    const a1 = centre - open / 2, a2 = centre + open / 2;
    const c = new THREE.Vector3(0, axisYZ[0], axisYZ[1]);
    // Angle in YZ plane: y = cos(a), z = sin(a)
    P1.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, -Math.cos(a1 + Math.PI / 2), -Math.sin(a1 + Math.PI / 2)), c);
    P2.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, -Math.cos(a2 - Math.PI / 2), -Math.sin(a2 - Math.PI / 2)), c);
  }
  u.P1.value.set(P1.normal.x, P1.normal.y, P1.normal.z, P1.constant);
  u.P2.value.set(P2.normal.x, P2.normal.y, P2.normal.z, P2.constant);
  u.hatchU.value.set(32.5, axisYZ[0], axisYZ[1]);
}

const dyeU = {};
function dyeGroup(g, hexB, hexA = PAL.neutral) {
  if (!dyeU[g]) {
    dyeU[g] = {
      colA: { value: new THREE.Color(hexA) },
      colB: { value: new THREE.Color(hexB || hexA) },
      O: { value: new THREE.Vector3() },
      R: { value: -1 },
    };
  }
  return dyeU[g];
}

function makeMat(g, hexB, clip = '', hexA = PAL.neutral) {
  const u = dyeGroup(g, hexB, hexA);
  const cs = clip ? CUT[clip] : null;
  return new THREE.ShaderMaterial({
    uniforms: { ...u, Ld: lightView, cut: { value: cs ? 1 : 0 }, ...(cs ? cs.u : CUT.A.u) },
    vertexShader: VS, fragmentShader: FS,
    side: THREE.DoubleSide,
    clipping: !!cs,
    clippingPlanes: cs ? cs.planes : null,
    clipIntersection: cs ? cs.isWedge : false,
  });
}

const nMat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
const root = new THREE.Group();
scene.add(root);
const parts = [];

function addPart(geo, parent, pos, opts = {}) {
  const m = new THREE.Mesh(geo);
  m.position.set(pos[0], pos[1], pos[2]);
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rz) m.rotation.z = opts.rz;
  const g = opts.g || 'frame';
  const hexB = opts.hexB || PAL.neutral;
  const hexA = opts.hexA || PAL.neutral;
  const clip = opts.clip || '';
  m.material = makeMat(g, hexB, clip, hexA);
  m.userData = { g, clip, nm: clip ? CUT[clip].nm : nMat, id: opts.id || '' };
  parent.add(m);
  parts.push(m);
  return m;
}

const cylY = (r, h, n = 48) => { const g = new THREE.CylinderGeometry(r, r, h, n); g.translate(0, h / 2, 0); return g; };
const cylZ = (r, d, n = 48) => { const g = new THREE.CylinderGeometry(r, r, d, n); g.rotateX(Math.PI / 2); return g; };
const cylX = (r, l, n = 64) => { const g = new THREE.CylinderGeometry(r, r, l, n); g.rotateZ(Math.PI / 2); return g; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const W2S = pts => pts.map(([x, z]) => [x, -z]);

// ───────────────────────── MASTER BASE PLATE & CONTACT SHADOW ─────────────────────────
const plateOutline = hull([[-38.5, 0, 9.4], [-26.0, 0, 10.0], [4.0, 0, 9.8], [32.0, 0, 9.6], [39.5, 1.5, 6.4]], 72);
addPart(slab(W2S(plateOutline), [], 1.35), root, [0, -1.35, 0], { g: 'plate', hexA: PAL.plate, hexB: PAL.plate });

if (!NOGL) {
  const xs = plateOutline.map(p => p[0]), zs = plateOutline.map(p => p[1]);
  const x0 = Math.min(...xs) - 7, x1 = Math.max(...xs) + 7, z0 = Math.min(...zs) - 7, z1 = Math.max(...zs) + 7, S = 14;
  const c = document.createElement('canvas');
  c.width = Math.ceil((x1 - x0) * S); c.height = Math.ceil((z1 - z0) * S);
  const ctx = c.getContext('2d');
  ctx.filter = `blur(${1.5 * S}px)`;
  ctx.fillStyle = 'rgba(70,60,45,.20)';
  ctx.beginPath();
  plateOutline.forEach(([px, pz], i) => ctx[i ? 'lineTo' : 'moveTo']((px - x0 + 0.5) * S, (pz - z0 + 0.9) * S));
  ctx.closePath(); ctx.fill();
  const sMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }),
  );
  sMesh.position.set((x0 + x1) / 2, -1.85, (z0 + z1) / 2);
  sMesh.layers.set(1);
  scene.add(sMesh);
}

// ═══════════════════════════════════════════════════════════════════════════════════════
// STATION 1 (Left, X = -26.0): CUTAWAY MIDSHIP HULL + GEARED INCLINOMETER + G/B LINKAGE
// ═══════════════════════════════════════════════════════════════════════════════════════
const S1 = { x: -26.0, y: 9.4, z: 0.0 };
const st1G = new THREE.Group(); root.add(st1G);

// Support A-frame pedestal holding main inclinometer arbor
{
  const legPts = [[-5.6, 0], [5.6, 0], [2.4, S1.y + 1.1], [-2.4, S1.y + 1.1]];
  const legHole = [[-2.6, 1.3], [2.6, 1.3], [1.1, S1.y - 1.5], [-1.1, S1.y - 1.5]];
  addPart(slabXY(legPts, [legHole], 0.9), st1G, [S1.x, 0, -4.4], { g: 'frame' });
  // Base mounting plinth
  addPart(box(13.2, 0.7, 9.2), st1G, [S1.x, 0.35, -1.0], { g: 'frame' });
  // Central horizontal roll arbor
  addPart(cylZ(0.52, 7.6), st1G, [S1.x, S1.y, -1.6], { g: 'frame' });
}

// Calibrated Inclinometer Bezel Ring (-18° port to +102° starboard; 0° = +Y vertical, +90° = +X starboard)
const BEZEL_R_IN = 7.45, BEZEL_R_OUT = 8.65;
{
  const a0 = deg(90 - 102), a1 = deg(90 + 18); // math angle in XY: +90° is up (0° heel), 0° is right (+90° heel)
  const pts = [];
  for (let i = 0; i <= 60; i++) { const a = a0 + (a1 - a0) * i / 60; pts.push([BEZEL_R_OUT * Math.cos(a), BEZEL_R_OUT * Math.sin(a)]); }
  for (let i = 60; i >= 0; i--) { const a = a0 + (a1 - a0) * i / 60; pts.push([BEZEL_R_IN * Math.cos(a), BEZEL_R_IN * Math.sin(a)]); }
  addPart(slabXY(pts, [], 0.52), st1G, [S1.x, S1.y, -3.2], { g: 'frame' });

  // Degree tick marks every 5° (major every 10°)
  for (let h = -10; h <= 95; h += 5) {
    const isMaj = h % 10 === 0;
    const ma = deg(90 - h);
    const len = isMaj ? 0.95 : 0.52, w = isMaj ? 0.16 : 0.09;
    const rMid = BEZEL_R_IN + len * 0.5 + 0.08;
    addPart(box(len, w, 0.14), st1G, [S1.x + rMid * Math.cos(ma), S1.y + rMid * Math.sin(ma), -2.88], {
      rz: ma, g: 'inkFix', hexA: PAL.ink, hexB: PAL.ink,
    });
  }
}

// 73° Critical Threshold Marker & Pivoted Detent Pawl (turns accent #E8472A at t = 15.00 s!)
const ANG73 = deg(90 - 73); // 17° above +X horizontal
const detentPivot = new THREE.Group();
const DET_POS = [S1.x + (BEZEL_R_OUT + 0.45) * Math.cos(ANG73), S1.y + (BEZEL_R_OUT + 0.45) * Math.sin(ANG73), -2.4];
detentPivot.position.set(DET_POS[0], DET_POS[1], DET_POS[2]);
st1G.add(detentPivot);
{
  // Fixed 73° accent wedge block on the bezel
  const rMid = (BEZEL_R_IN + BEZEL_R_OUT) / 2;
  addPart(box(1.22, 0.34, 0.30), st1G, [S1.x + rMid * Math.cos(ANG73), S1.y + rMid * Math.sin(ANG73), -2.82], {
    rz: ANG73, g: 'detent73', hexA: PAL.reg, hexB: PAL.accent,
  });
  // Pivoted detent pawl lever + pivot pin
  const pawlPts = hull([[0, 0, 0.42], [-2.15, -0.35, 0.20]], 24);
  addPart(slabXY(pawlPts, [], 0.40), detentPivot, [0, 0, 0], { rz: ANG73, g: 'detent73', hexA: PAL.reg, hexB: PAL.accent });
  addPart(cylZ(0.24, 0.72), detentPivot, [0, 0, 0], { g: 'frame' });
}

// Exact 54:18 Involute Sector Gear & Meshing Pinion (3:1 multiplier) + Hairspring Damper
const MOD1 = GEARS.mod1; // 0.24
const Z_SEC = 54, Z_PIN = 18;
const RP_SEC = MOD1 * Z_SEC / 2; // 6.48
const RP_PIN = MOD1 * Z_PIN / 2; // 2.16
const PIN_ANG = deg(-36);
const PIN_C = [S1.x + (RP_SEC + RP_PIN) * Math.cos(PIN_ANG), S1.y + (RP_SEC + RP_PIN) * Math.sin(PIN_ANG)];

const hullPivot = new THREE.Group();
hullPivot.position.set(S1.x, S1.y, 0);
st1G.add(hullPivot);

// Sector gear rigidly attached to hullPivot (spans -50° .. +80° so it meshes throughout 0°..90° heel!)
{
  const sg = sectorGear(Z_SEC, MOD1, deg(-55), deg(82), 5.30, { steps: 4 });
  addPart(slabXY(sg.pts, [], 0.56), hullPivot, [0, 0, -2.0], { g: 'inclin', hexB: PAL.reg });
  // Radial spokes joining hub to sector rim
  for (const aDeg of [-45, 14, 72]) {
    const a = deg(aDeg);
    const sp = hull([[0, 0, 0.75], [5.4 * Math.cos(a), 5.4 * Math.sin(a), 0.32]], 20);
    addPart(slabXY(sp, [], 0.42), hullPivot, [0, 0, -2.0], { g: 'inclin', hexB: PAL.reg });
  }
  // Main inclinometer pointer needle pointing along +Y (0° at top, sweeps clockwise to +90° starboard)
  const ndl = hull([[0, -1.6, 0.34], [0, 0, 0.46], [0, 8.25, 0.10]], 20);
  addPart(slabXY(ndl, [], 0.22), hullPivot, [0, 0, -2.55], { g: 'inkFix', hexA: PAL.ink, hexB: PAL.ink });
  addPart(cylZ(0.68, 0.46), hullPivot, [0, 0, -2.55], { g: 'inclin', hexB: PAL.reg });
}

// Meshing 18T Multiplier Pinion + Spiral Damper Spring
const pinionPivot = new THREE.Group();
pinionPivot.position.set(PIN_C[0], PIN_C[1], -2.0);
st1G.add(pinionPivot);
const PIN_PHASE0 = (() => {
  // Align tooth gap of pinion with tooth peak of sector along PIN_ANG
  const p = TAU / Z_SEC;
  let d = ((PIN_ANG) % p + p) % p; if (d > p / 2) d -= p;
  return PIN_ANG + Math.PI - d * Z_SEC / Z_PIN + Math.PI / Z_PIN;
})();
{
  const gp = involute(Z_PIN, MOD1, { steps: 4 });
  const holes = windows(4, 0.65, gp.rf - 0.32, 0.16, 0.2);
  addPart(slabXY(gp.pts, holes, 0.60), pinionPivot, [0, 0, 0], { rz: PIN_PHASE0, g: 'inclin', hexB: PAL.reg });
  addPart(cylZ(0.32, 2.4), st1G, [PIN_C[0], PIN_C[1], -2.8], { g: 'frame' });
  // Spiral hairspring damper on front of pinion
  const sp = spiralStripXY(th => 0.48 + (th / TAU) * 0.24, 4.2, 0.09, 0.22, 80);
  addPart(sp, pinionPivot, [0, 0, 0.48], { g: 'inclin', hexB: PAL.reg });
}

// ───────────────────────── CUTAWAY 3D MIDSHIP YACHT HULL (inside hullPivot, Z = +1.0) ─────────────────────────
// Authentic 56 m sailing yacht midship cross-section: rounded hull bilges, flush sheer, deckhouse, deep fin keel + bulb
const HULL_OUTER = [
  [-4.7, 1.5], [-4.55, 0.1], [-4.15, -1.15], [-3.25, -2.05], [-1.7, -2.55],
  [-0.52, -2.72], [-0.42, -4.65], [-0.85, -5.05], [-0.75, -5.65], [0.0, -5.82],
  [0.75, -5.65], [0.85, -5.05], [0.42, -4.65], [0.52, -2.72],
  [1.7, -2.55], [3.25, -2.05], [4.15, -1.15], [4.55, 0.1], [4.7, 1.5],
  [4.35, 1.5], [4.20, 1.05], [3.20, 1.05], [2.75, 2.15], [-2.75, 2.15], [-3.20, 1.05], [-4.20, 1.05], [-4.35, 1.5],
];
const HULL_CAVITY = [
  [-3.85, 0.72], [-3.72, -0.35], [-3.15, -1.35], [-2.05, -1.95], [2.05, -1.95], [3.15, -1.35], [3.72, -0.35], [3.85, 0.72],
];
const CABIN_CAVITY = [
  [-2.35, 1.05], [2.35, 1.05], [2.10, 1.82], [-2.10, 1.82],
];

{
  // Back structural hull wall (solid, always visible behind cutaway)
  addPart(slabXY(HULL_OUTER, [], 0.65), hullPivot, [0, 0, -0.85], { g: 'frame' });
  // Hollow structural midship ring (always visible inside)
  addPart(slabXY(HULL_OUTER, [HULL_CAVITY, CABIN_CAVITY], 3.1), hullPivot, [0, 0, 1.0], { g: 'frame', clip: 'A' });
  // Forward solid cap (sliced away by Cut Set A during 0.4 -> 1.6 s with 45° world hatching!)
  addPart(slabXY(HULL_OUTER, [], 0.75), hullPivot, [0, 0, 2.45], { g: 'frame', clip: 'A' });

  // Internal decks & structural girders inside the cutaway cavity
  addPart(box(7.7, 0.24, 2.6), hullPivot, [0, 0.78, 0.85], { g: 'frame', clip: 'A' });    // Main deck
  addPart(box(6.7, 0.20, 2.6), hullPivot, [0, -0.65, 0.85], { g: 'frame', clip: 'A' });   // Lower cabin sole
  addPart(box(0.24, 1.45, 2.6), hullPivot, [0, 0.05, 0.85], { g: 'frame', clip: 'A' });   // Centerline bulkhead
  // Starboard deckhouse downflooding vent louvers (grey-green trans)
  for (let i = 0; i < 3; i++) {
    addPart(box(0.55, 0.26, 0.70), hullPivot, [2.95, 1.32 + i * 0.30, 0.55 + i * 0.42], { g: 'flood1', hexB: PAL.trans });
  }
  // Keel ballast lead core (warm yellow energy)
  const ballast = [[-0.64, -5.02], [-0.54, -5.50], [0.54, -5.50], [0.64, -5.02], [0.34, -4.72], [-0.34, -4.72]];
  addPart(slabXY(ballast, [], 2.2), hullPivot, [0, 0, 0.85], { g: 'energy', hexB: PAL.energy });

  // Tall bare mast lever & twin spreaders (warm yellow energy — wind heeling moment lever!)
  addPart(cylY(0.28, 9.6, 28), hullPivot, [0, 1.95, 0.85], { g: 'energy', hexB: PAL.energy });
  addPart(cylY(0.52, 0.65, 28), hullPivot, [0, 1.85, 0.85], { g: 'energy', hexB: PAL.energy }); // Mast step collar
  // Lower and upper spreaders
  addPart(box(4.8, 0.16, 0.26), hullPivot, [0, 5.8, 0.85], { g: 'energy', hexB: PAL.energy });
  addPart(box(3.4, 0.14, 0.22), hullPivot, [0, 8.6, 0.85], { g: 'energy', hexB: PAL.energy });
  // Wind-load vector arrow (visible on port side of mast when windActive, collapses at windDrop 24.0 s)
}

// Wind-load dynamic mechanical piston / arrow pushing port side of mast (collapses to 0 at 24.0 s)
const windArrowG = new THREE.Group();
st1G.add(windArrowG);
{
  const wShaft = hull([[-4.6, 0, 0.18], [-0.9, 0, 0.18]], 16);
  const wHead = [[-1.0, 0.52], [0.0, 0.0], [-1.0, -0.52]];
  addPart(slabXY(wShaft, [], 0.24), windArrowG, [0, 0, 0], { g: 'energy', hexB: PAL.energy });
  addPart(slabXY(wHead, [], 0.24), windArrowG, [0, 0, 0], { g: 'energy', hexB: PAL.energy });
}

// Live Vertical Plumb Linkages for Center of Gravity (G) and Center of Buoyancy (B)
// Both live in st1G (world upright) and track exact transformed positions every frame!
const bobG = new THREE.Group(); st1G.add(bobG);
{
  addPart(cylZ(0.42, 0.55), bobG, [0, 0, 0], { g: 'energy', hexB: PAL.energy });
  // Vertical downward arrow (-Y gravity force)
  addPart(box(0.16, 3.0, 0.18), bobG, [0, -1.7, 0], { g: 'energy', hexB: PAL.energy });
  addPart(slabXY([[-0.42, -2.9], [0.42, -2.9], [0.0, -3.75]], [], 0.22), bobG, [0, 0, 0], { g: 'energy', hexB: PAL.energy });
}
const bobB = new THREE.Group(); st1G.add(bobB);
{
  addPart(cylZ(0.42, 0.55), bobB, [0, 0, 0], { g: 'buoyFix', hexA: PAL.trans, hexB: PAL.trans });
  // Vertical upward arrow (+Y buoyancy force)
  addPart(box(0.16, 3.0, 0.18), bobB, [0, 1.7, 0], { g: 'buoyFix', hexA: PAL.trans, hexB: PAL.trans });
  addPart(slabXY([[-0.42, 2.9], [0.42, 2.9], [0.0, 3.75]], [], 0.22), bobB, [0, 0, 0], { g: 'buoyFix', hexA: PAL.trans, hexB: PAL.trans });
}

// Stationary horizontal Waterline Datum rail across Station 1
addPart(box(14.8, 0.14, 0.18), st1G, [S1.x + 1.4, S1.y - 0.55, 2.95], { g: 'waterDatum', hexA: PAL.trans, hexB: PAL.trans });


// ═══════════════════════════════════════════════════════════════════════════════════════
// STATION 2 (Center, X = +3.5): COLOR-CODED DOWNFLOODING CUTAWAY & 50 m DEPTH COLUMN
// ═══════════════════════════════════════════════════════════════════════════════════════
const S2 = { x: 3.5, rackX: 10.3, yTop: 15.0, yBot: 3.6 };
const st2G = new THREE.Group(); root.add(st2G);

// 50 m Calibrated Vertical Rack & Guide Frame
const RACK_MOD = GEARS.mod2; // 0.25
const RACK_TEETH = 22;       // height = 22 * pi * 0.25 = 17.28
const RACK_Y0 = 1.0;
{
  const rp = rackProfile(RACK_TEETH, RACK_MOD, 1.15, -1); // teeth face -X toward carriage pinion!
  addPart(slabXY(rp.pts, [], 0.65), st2G, [S2.rackX, RACK_Y0, -1.2], { g: 'frame' });
  // Twin vertical steel guide columns
  addPart(cylY(0.32, 18.6, 28), st2G, [S2.rackX + 1.65, 0, -2.0], { g: 'frame' });
  addPart(cylY(0.32, 18.6, 28), st2G, [S2.rackX + 1.65, 0, -0.4], { g: 'frame' });
  // Top & bottom rack header caps
  addPart(box(3.4, 0.6, 2.8), st2G, [S2.rackX + 0.9, 18.7, -1.2], { g: 'frame' });
  // Depth datum bars every 10 m (0 m -> 50 m mapped from y = S2.yTop .. S2.yBot)
  for (let dm = 0; dm <= 50; dm += 10) {
    const yy = S2.yTop - (dm / 50) * (S2.yTop - S2.yBot);
    const isEnd = dm === 0 || dm === 50;
    addPart(box(isEnd ? 1.5 : 0.95, isEnd ? 0.18 : 0.12, 0.20), st2G, [S2.rackX + 2.55, yy, -1.2], {
      g: dm === 50 ? 'seabedAcc' : 'inkFix',
      hexA: dm === 50 ? PAL.ink : PAL.ink,
      hexB: dm === 50 ? PAL.accent : PAL.ink,
    });
  }
}

// 18-Minute Geared Chronometer Drum atop the Depth Column
const chronoHandG = new THREE.Group();
const chronoWheelG = new THREE.Group();
const CH_POS = [S2.rackX + 0.7, 20.9, -1.2];
chronoHandG.position.set(CH_POS[0], CH_POS[1], CH_POS[2] + 0.55);
chronoWheelG.position.set(CH_POS[0] - 2.35, CH_POS[1] - 0.6, CH_POS[2] - 0.1);
st2G.add(chronoHandG); st2G.add(chronoWheelG);
{
  // Dial housing drum
  addPart(cylZ(2.15, 0.75), st2G, CH_POS, { g: 'frame' });
  addPart(cylZ(1.85, 0.80), st2G, [CH_POS[0], CH_POS[1], CH_POS[2] + 0.04], { g: 'plate', hexA: '#FAF8F3', hexB: '#FAF8F3' });
  for (let k = 0; k < 12; k++) {
    const a = deg(90 - k * 30);
    addPart(box(0.32, 0.09, 0.08), st2G, [CH_POS[0] + 1.52 * Math.cos(a), CH_POS[1] + 1.52 * Math.sin(a), CH_POS[2] + 0.48], {
      rz: a, g: 'inkFix', hexA: PAL.ink, hexB: PAL.ink,
    });
  }
  // Rotating 18-minute hand
  addPart(slabXY(hull([[0, -0.35, 0.12], [0, 1.48, 0.06]], 16), [], 0.12), chronoHandG, [0, 0, 0], { g: 'inkFix', hexA: PAL.ink, hexB: PAL.ink });
  addPart(cylZ(0.24, 0.22), chronoHandG, [0, 0, 0.04], { g: 'depthG', hexB: PAL.reg });
  // Visible reduction gear wheel coupled to chronometer
  const cw = involute(24, 0.16, { steps: 4 });
  addPart(slabXY(cw.pts, windows(4, 0.5, cw.rf - 0.25, 0.14), 0.36), chronoWheelG, [0, 0, 0], { g: 'depthG', hexB: PAL.reg });
}

// 50 m Seabed Terraced Plinth (at bottom of Station 2)
{
  addPart(box(12.4, 0.85, 6.2), st2G, [S2.x + 0.4, 0.42, 0.2], { g: 'frame' });
  addPart(box(10.8, 0.22, 5.2), st2G, [S2.x + 0.4, 0.96, 0.2], { g: 'seabedAcc', hexA: PAL.neutral, hexB: PAL.accent });
}

// Descending 90°-Heeled Cutaway Hull Carriage + Meshing 16T Depth Pinion
const sinkCarriage = new THREE.Group();
sinkCarriage.position.set(0, S2.yTop, 0);
st2G.add(sinkCarriage);

const RP_DEPTH = RACK_MOD * GEARS.depthPinionZ / 2; // 0.25 * 16 / 2 = 2.00
const depthPinionG = new THREE.Group();
depthPinionG.position.set(S2.rackX - RP_DEPTH, 0, -1.2); // exact pitch-circle tangency with rack at S2.rackX!
sinkCarriage.add(depthPinionG);
{
  const gdp = involute(GEARS.depthPinionZ, RACK_MOD, { steps: 4 });
  addPart(slabXY(gdp.pts, windows(4, 0.55, gdp.rf - 0.30, 0.16), 0.70), depthPinionG, [0, 0, 0], { g: 'depthG', hexB: PAL.reg });
  addPart(cylZ(0.32, 1.4), depthPinionG, [0, 0, 0], { g: 'frame' });
  // Horizontal cantilever arm linking depth pinion to the 90°-heeled cutaway hull
  addPart(box(3.4, 0.72, 1.2), sinkCarriage, [S2.rackX - RP_DEPTH - 1.7, 0, -0.9], { g: 'frame' });
}

// 90°-Heeled Cutaway Hull Block with 3 Color-Coded Floodable Compartments (Cut Set B hatches front cutaway face!)
const floodSlabs = [];
{
  const hx = S2.x - 0.2, hz = 0.6;
  // Hull shell oriented 90° starboard-down (deck & starboard openings face bottom-right, keel extends left)
  const hull2G = new THREE.Group();
  hull2G.position.set(hx, 0, hz);
  hull2G.rotation.z = -Math.PI / 2; // 90° starboard heel!
  sinkCarriage.add(hull2G);

  // Outer shell + cutaway casing (clipped by Cut Set B on forward Z face with 45° hatching!)
  addPart(slabXY(HULL_OUTER, [], 0.55), hull2G, [0, 0, -1.55], { g: 'frame' });
  addPart(slabXY(HULL_OUTER, [HULL_CAVITY, CABIN_CAVITY], 3.0), hull2G, [0, 0, 0.1], { g: 'frame', clip: 'B' });
  // Internal watertight bulkheads dividing the cutaway into 3 floodable zones
  addPart(box(7.6, 0.22, 2.5), hull2G, [0, 0.78, 0.1], { g: 'frame', clip: 'B' });
  addPart(box(6.7, 0.20, 2.5), hull2G, [0, -0.58, 0.1], { g: 'frame', clip: 'B' });
  // Submerged starboard deck openings (water entry points, dyed grey-green)
  addPart(box(0.65, 0.45, 0.9), hull2G, [3.10, 1.42, 0.4], { g: 'flood1', hexB: PAL.trans }); // Saloon vent
  addPart(box(0.55, 0.45, 0.9), hull2G, [3.75, 0.25, 0.4], { g: 'flood2', hexB: PAL.trans }); // Machinery trunk
  addPart(box(0.55, 0.45, 0.9), hull2G, [2.75, -1.25, 0.4], { g: 'flood3', hexB: PAL.trans }); // Lower bilge ingress

  // Three mechanically rising grey-green (#79B09F) compartment flood volumes (inside sinkCarriage in upright world Y!)
  // Because the hull is rolled 90° clockwise, starboard is DOWN (-Y in world), port is UP (+Y in world).
  const compSpecs = [
    { g: 'flood1', x: hx + 1.45, y0: -2.15, w: 1.05, hMax: 4.30, d: 2.15 }, // Starboard deckhouse / upper saloon
    { g: 'flood2', x: hx + 0.10, y0: -3.55, w: 1.25, hMax: 6.95, d: 2.15 }, // Center machinery / engine compartment
    { g: 'flood3', x: hx - 1.25, y0: -2.95, w: 1.15, hMax: 5.80, d: 2.15 }, // Lower accommodation & bilge
  ];
  for (const cs of compSpecs) {
    const fg = new THREE.Group();
    fg.position.set(cs.x, cs.y0, hz + 0.12);
    sinkCarriage.add(fg);
    const mesh = addPart(box(cs.w, 1.0, cs.d), fg, [0, 0.5, 0], { g: cs.g, hexA: PAL.neutral, hexB: PAL.trans });
    floodSlabs.push({ grp: fg, mesh, hMax: cs.hMax });
  }
}


// ═══════════════════════════════════════════════════════════════════════════════════════
// STATION 3 (Right, X = +32.5): SECTION-CUT LIFERAFT CANISTER + EXPLODING HRU + MANUAL SPOOL
// ═══════════════════════════════════════════════════════════════════════════════════════
const S3 = { x: 32.5, canY: 3.9, canZ: -2.6, hruZ: 3.6 };
const st3G = new THREE.Group(); root.add(st3G);

// Deck cradle chocks & cylindrical liferaft canister (clipped by Cut Set C: 150° hatched wedge at 46.0 s)
{
  const chock = [[-2.7, 0], [2.7, 0], [2.7, 2.3], [1.9, 1.5], [-1.9, 1.5], [-2.7, 2.3]];
  for (const dx of [-2.4, 2.4]) {
    const ch = slabXY(chock, [], 0.65);
    ch.rotateY(Math.PI / 2);
    addPart(ch, st3G, [S3.x + dx, 0, S3.canZ], { g: 'frame' });
  }
  // Outer fiberglass canister cylinder shell (hollow extruded ring along X, clipped by Cut Set C!)
  const ringPts = circle(2.45, 72);
  const ringHole = [circle(2.12, 72)];
  const shellGeo = slabXY(ringPts, ringHole, 7.6);
  shellGeo.rotateY(Math.PI / 2);
  addPart(shellGeo, st3G, [S3.x, S3.canY, S3.canZ], { g: 'frame', clip: 'C' });
  // End caps of canister
  for (const sgn of [-1, 1]) {
    addPart(cylX(2.46, 0.32, 64), st3G, [S3.x + sgn * 3.82, S3.canY, S3.canZ], { g: 'frame', clip: 'C' });
  }
  // Internal stowed folded liferaft core (grey-violet hruCtrl) + pressurized CO2 bottle (warm yellow raftCO2)
  addPart(cylX(1.75, 5.4, 48), st3G, [S3.x - 0.55, S3.canY - 0.15, S3.canZ], { g: 'hruCtrl', hexB: PAL.reg });
  addPart(cylX(0.56, 2.3, 36), st3G, [S3.x + 2.45, S3.canY + 0.55, S3.canZ + 0.45], { g: 'raftCO2', hexB: PAL.energy });
  // Tensioned deck lashing strap wrapping over canister toward HRU
  addPart(box(0.55, 0.24, 6.2), st3G, [S3.x, S3.canY + 2.55, S3.canZ + 3.1], { g: 'frame' });
}

// 4-Layer Explodable Hydrostatic Release Unit (HRU) at (S3.x, y, S3.hruZ)
const hruBaseG = new THREE.Group(); hruBaseG.position.set(S3.x, 0, S3.hruZ); st3G.add(hruBaseG);
const hruDiaphG = new THREE.Group(); hruDiaphG.position.set(S3.x, 1.2, S3.hruZ); st3G.add(hruDiaphG);
const hruLatchG = new THREE.Group(); hruLatchG.position.set(S3.x, 2.6, S3.hruZ); st3G.add(hruLatchG);
const hruCapG = new THREE.Group(); hruCapG.position.set(S3.x, 4.0, S3.hruZ); st3G.add(hruCapG);
const hruBladePivot = new THREE.Group(); hruLatchG.add(hruBladePivot);
const hruDiaphPlate = new THREE.Group(); hruDiaphG.add(hruDiaphPlate);

{
  // Layer 0: Base mounting flange + weak-link pin (frame)
  addPart(cylY(2.25, 0.72, 48), hruBaseG, [0, 0, 0], { g: 'frame' });
  addPart(cylY(0.42, 1.25, 28), hruBaseG, [0, 0.4, 0], { g: 'frame' });

  // Layer 1: Hydrostatic Pressure Diaphragm Chamber (grey-green hruPres — water pressure acts here!)
  addPart(slab(circle(2.05, 56), [circle(1.52, 48)], 0.95), hruDiaphG, [0, 0, 0], { g: 'hruPres', hexB: PAL.trans });
  addPart(cylY(1.48, 0.34, 48), hruDiaphPlate, [0, 0.45, 0], { g: 'hruPres', hexB: PAL.trans });
  addPart(cylY(0.32, 0.95, 24), hruDiaphPlate, [0, 0.65, 0], { g: 'hruPres', hexB: PAL.trans });

  // Layer 2: Spring-Loaded Cutter Blade & Auto-Release Latch (hruJam -> snaps to accent #E8472A at 51.5 s!)
  addPart(slab(circle(2.02, 56), [circle(1.55, 48)], 0.55), hruLatchG, [0, 0, 0], { g: 'hruCtrl', hexB: PAL.reg });
  // Coiled release spring (spiralStrip!)
  addPart(spiralStrip(th => 0.46 + (th / TAU) * 0.21, 4.0, 0.11, 0.38, 72), hruLatchG, [0, 0.22, 0], { g: 'hruCtrl', hexB: PAL.reg });
  // Pivoted cutter blade + jammed stop block (turns accent red-orange when auto-release fails!)
  const bladePts = hull([[0, 0, 0.36], [1.95, 0, 0.18]], 20);
  addPart(slab(W2S(bladePts), [], 0.42), hruBladePivot, [0, 0.58, 0], { g: 'hruJam', hexA: PAL.reg, hexB: PAL.accent });
  addPart(box(0.55, 0.72, 0.55), hruLatchG, [1.55, 0.78, 0.48], { g: 'hruJam', hexA: PAL.reg, hexB: PAL.accent }); // Jammed detent block!

  // Layer 3: Upper Protective Housing Cap (frame)
  addPart(cylY(2.15, 0.68, 56), hruCapG, [0, 0, 0], { g: 'frame' });
  addPart(cylY(0.88, 0.48, 36), hruCapG, [0, 0.68, 0], { g: 'frame' });
}

// Dashed alignment axes through the exploded HRU (layer 1: never outlined, visible when exploded!)
const hruAxesG = new THREE.Group(); st3G.add(hruAxesG);
{
  const inkFlat = new THREE.MeshBasicMaterial({ color: PAL.ink });
  for (const [dx, dz] of [[0, 0], [-1.75, 0], [1.75, 0]]) {
    for (let y = 0.6; y < 14.5; y += 0.85) {
      const dash = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 8), inkFlat);
      dash.position.set(S3.x + dx, y, S3.hruZ + dz);
      dash.layers.set(1);
      hruAxesG.add(dash);
    }
  }
}

// Manual Painter Payout Spool & Extending Cord (X = S3.x + 5.4, Y = 2.4, Z = +2.8)
const SPOOL_POS = [S3.x + 5.4, 2.4, 2.8];
const spoolWheelG = new THREE.Group();
spoolWheelG.position.set(SPOOL_POS[0], SPOOL_POS[1], SPOOL_POS[2]);
st3G.add(spoolWheelG);
const painterCordG = new THREE.Group();
painterCordG.position.set(SPOOL_POS[0], SPOOL_POS[1] - 0.85, SPOOL_POS[2] + 0.55);
st3G.add(painterCordG);
const painterHandleG = new THREE.Group();
st3G.add(painterHandleG);
{
  addPart(box(1.1, 2.4, 1.4), st3G, [SPOOL_POS[0], 1.2, SPOOL_POS[2] - 0.9], { g: 'frame' });
  const gsp = involute(GEARS.spoolZ, GEARS.mod3, { steps: 4 });
  addPart(slabXY(gsp.pts, windows(4, 0.45, gsp.rf - 0.25, 0.14), 0.55), spoolWheelG, [0, 0, 0], { g: 'hruCtrl', hexB: PAL.reg });
  addPart(cylZ(1.05, 0.85), spoolWheelG, [0, 0, 0.22], { g: 'hruCtrl', hexB: PAL.reg });
  // Extending manual painter line (scaled along +X) + T-pull handle
  addPart(box(1.0, 0.14, 0.14), painterCordG, [0.5, 0, 0], { g: 'hruCtrl', hexB: PAL.reg });
  addPart(box(0.28, 1.15, 0.28), painterHandleG, [0, 0, 0], { g: 'hruCtrl', hexB: PAL.reg });
}

// ───────────────────────── DYE ORIGINS & RADII ─────────────────────────
const ORIG = {
  mastStep:    new THREE.Vector3(S1.x, S1.y + 2.0, 0.85),
  sectorMesh:  new THREE.Vector3(PIN_C[0], PIN_C[1], -2.0),
  vent1:       new THREE.Vector3(S2.x + 1.4, S2.yTop - 2.0, 0.8),
  vent2:       new THREE.Vector3(S2.x + 0.1, S2.yTop - 3.2, 0.8),
  vent3:       new THREE.Vector3(S2.x - 1.2, S2.yTop - 2.6, 0.8),
  depthPinion: new THREE.Vector3(S2.rackX - RP_DEPTH, S2.yTop, -1.2),
  hruCenter:   new THREE.Vector3(S3.x, 3.2, S3.hruZ),
  hruDiaph:    new THREE.Vector3(S3.x, 2.0, S3.hruZ),
  co2Valve:    new THREE.Vector3(S3.x + 2.4, S3.canY + 0.5, S3.canZ + 0.4),
};
const DYE_R = {
  energy: 22.0, inclin: 18.0, flood1: 12.0, flood2: 12.0, flood3: 12.0,
  depthG: 14.0, hruCtrl: 18.0, hruPres: 10.0, raftCO2: 8.0,
};
for (const dz of DYE) {
  if (dyeU[dz.g]) dyeU[dz.g].O.value.copy(ORIG[dz.from]);
}
// Fixed colour groups always fully dyed
for (const g of ['plate', 'inkFix', 'waterDatum', 'buoyFix']) {
  if (dyeU[g]) dyeU[g].R.value = 1e4;
}
const COL_REG = new THREE.Color(PAL.reg);
const COL_ACC = new THREE.Color(PAL.accent);
const COL_NEU = new THREE.Color(PAL.neutral);
const COL_INK = new THREE.Color(PAL.ink);

// ───────────────────────── CAMERA: 7 DISTINCT CHOREOGRAPHED MOVES (HERMITE) ─────────────────────────
// Key: { t, el (deg), az (deg), d, x, y, z, ox, oy }
// Note: positive ox shifts the viewport RIGHT (putting the 3D subject further LEFT on screen so the right-hand gauge panel has clear space!)
const K = (t, el, az, d, x, y, z, ox = 0, oy = 0) => ({ t, el, az, d, x, y, z, ox, oy });
const CAMS = [
  // Segment 0: SH1..SH3 (0.0 -> 29.5 s) — Station 1: Orbit during knockdown -> push-in 1/10 detent -> pull-back 73° comparison
  [
    K(0.0,  16, -20, 62, S1.x, 9.4, 0.0,  140, 32),   // Upright hull + inclinometer framed left-of-center (right third pure paper for gauge panel)
    K(2.6,  14, -10, 58, S1.x, 9.4, 0.0,  140, 32),   // Section cut open; slow orbit right
    K(8.8,  12,   4, 60, S1.x + 1.5, 9.2, 0.0, 150, 32), // Follow knockdown sweep to 90°
    K(10.5, 11,   8, 43, S1.x + 2.8, 9.2, -1.0, 155, 50), // Push-in close on 73° detent & G/B linkage (1/10 speed, lifted clear of subtitles!)
    K(15.0, 10,  12, 38, S1.x + 3.2, 9.2, -1.2, 145, 50), // Tightest framing at 73.0° vanishing stability lock!
    K(21.2, 11,  10, 42, S1.x + 2.8, 9.2, -1.0, 150, 50), // Hold steady past zero crossing
    K(22.6, 12,  -4, 58, S1.x + 0.5, 9.0,  0.0,  20, 32), // Comparison pull-back: hull centered, 73° big numeral left, GZ panel right
    K(29.5, 12,  -2, 58, S1.x + 1.0, 9.0,  0.0,  20, 32), // Steady comparison verdict while wind drops to 0 kt
  ],
  // Segment 1: SH4..SH5 (29.5 -> 45.5 s) — Low track to Station 2 downflooding -> vertical crane down 50 m rack
  [
    K(29.5, 12, -16, 44, S2.x - 0.5, 14.5, 0.8,   0, 24), // Low tracking framing submerged starboard deck openings
    K(33.5, 13,  -8, 40, S2.x + 0.2, 14.2, 0.8,   0, 24), // Follow grey-green downflooding dye into compartments
    K(37.4, 15,  -4, 48, S2.x + 2.4, 14.6, 0.0,  80, 26), // Pull slightly to reveal 50 m rack & 18-min chronometer
    K(38.6, 15,  -6, 54, S2.x + 2.6, 14.2, 0.0,  80, 26), // Begin smooth downward crane along 50 m rack
    K(44.0, 13,  -8, 54, S2.x + 2.4,  4.8, 0.0,  80, 30), // Seat onto 50 m seabed plinth at 44.0 s!
    K(45.5, 14,  -6, 55, S2.x + 2.4,  4.8, 0.0,  80, 30), // Hold settled seabed state
  ],
  // Segment 2: SH6..SH7 (45.5 -> 65.0 s) — Orbit Station 3 canister & exploded HRU -> big pull-out to entire open testbed
  [
    K(45.5, 22, -18, 38, S3.x + 0.2, 3.8, 0.5, -20, 18),  // Approach Station 3 liferaft canister & HRU
    K(48.0, 24,  -8, 42, S3.x + 0.4, 5.4, 1.0, -25, 22),  // Rise gently as HRU explodes vertically
    K(51.5, 20,   4, 42, S3.x + 0.4, 7.6, 2.2, -70, 22),  // Close orbit on jammed #E8472A HRU auto-release latch
    K(55.0, 19,  10, 48, S3.x + 1.8, 6.2, 1.8, -125, 26), // Keep HRU clear of left '0 auto' headline while framing manual spool
    K(59.2, 20,  12, 49, S3.x + 1.8, 6.0, 1.8, -125, 26),
    K(61.8, 25,  -8, 162, 3.0, 8.2, 0.0, -10, 108),       // Big pull-out showing all 3 stations cut open (bottom-left clear for title block!)
    K(65.0, 26, -10, 166, 3.0, 8.2, 0.0, -10, 112),       // Near-still final hold
  ],
];

const CAMKEYS = ['el', 'az', 'd', 'x', 'y', 'z', 'ox', 'oy'];
function hermite(keys, t) {
  const n = keys.length;
  let i = 0; while (i < n - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1], u = clamp((t - a.t) / (b.t - a.t)), h = b.t - a.t;
  const tan = (j, f) => (j === 0 || j === n - 1) ? 0 : (keys[j + 1][f] - keys[j - 1][f]) / (keys[j + 1].t - keys[j - 1].t);
  const u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  const o = {};
  for (const f of CAMKEYS) o[f] = h00 * a[f] + h10 * h * tan(i, f) + h01 * b[f] + h11 * h * tan(i + 1, f);
  return o;
}

function camAt(t) {
  const keys = t < 29.5 ? CAMS[0] : t < 45.5 ? CAMS[1] : CAMS[2];
  const c = hermite(keys, t), el = deg(c.el), az = deg(c.az);
  camera.position.set(
    c.x + c.d * Math.cos(el) * Math.sin(az),
    c.y + c.d * Math.sin(el),
    c.z + c.d * Math.cos(el) * Math.cos(az),
  );
  camera.lookAt(c.x, c.y, c.z);
  camera.setViewOffset(W, H, c.ox, c.oy, W, H);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  lightView.value.copy(LIGHT).transformDirection(camera.matrixWorldInverse);
}

const scr3 = (x, y, z) => {
  const v = new THREE.Vector3(x, y, z).project(camera);
  return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H];
};

// ───────────────────────── SUBTITLES (built from voice/dur.json + VO chunks) ─────────────────────────
const durs = await fetch('voice/dur.json').then(r => r.json());
const SUBS = [];
const VO_EVENTS = [];
for (let i = 0; i < VO.length; i++) {
  const v = VO[i];
  const lineEnd = v.t + durs[v.id];
  const nextStart = VO[i + 1] ? VO[i + 1].t - 0.18 : CUE.credit - 0.25;
  VO_EVENTS.push({ id: v.id, t: v.t, vEnd: +lineEnd.toFixed(3) });
  for (let j = 0; j < v.chunks.length; j++) {
    const ch = v.chunks[j];
    const t0 = v.t + ch.dt;
    const isLast = j === v.chunks.length - 1;
    const rawEnd = isLast ? Math.min(nextStart, Math.max(t0 + 1.8, lineEnd + 0.65)) : v.t + v.chunks[j + 1].dt - 0.04;
    SUBS.push({ id: `${v.id}_${j}`, vid: v.id, t0: +t0.toFixed(3), t1: +rawEnd.toFixed(3), en: ch.en });
  }
}

// Dynamic 3D anchor helpers for overlay leaders & projected scale labels
let curState = { heelDeg: 0, clockS: 0, windActive: false, depthM: 0, sinkMin: 0, hruLift: 0, manual: 0 };
const ANCHOR = {
  mastTip: () => {
    const th = deg(curState.heelDeg);
    return scr3(S1.x + 7.4 * Math.sin(th), S1.y + 7.4 * Math.cos(th), 0.85);
  },
  pinion: () => scr3(PIN_C[0], PIN_C[1], -1.6),
  detent73: () => scr3(DET_POS[0], DET_POS[1], DET_POS[2]),
  bobG: () => scr3(bobG.position.x, bobG.position.y - 1.5, bobG.position.z),
  bobB: () => scr3(bobB.position.x, bobB.position.y + 1.5, bobB.position.z),
  bezelMark: d => {
    const ma = deg(90 - d);
    const r = BEZEL_R_OUT + 1.05;
    return scr3(S1.x + r * Math.cos(ma), S1.y + r * Math.sin(ma), -3.0);
  },
  vent1: () => scr3(S2.x + 1.2, sinkCarriage.position.y - 2.6, 1.0),
  floodMid: () => scr3(S2.x - 0.5, sinkCarriage.position.y + 0.2, 1.2),
  depthPinion: () => scr3(S2.rackX - RP_DEPTH, sinkCarriage.position.y, -0.8),
  depthMark: dm => {
    const yy = S2.yTop - (dm / 50) * (S2.yTop - S2.yBot);
    return scr3(S2.rackX + 3.2, yy, -1.2);
  },
  canister: () => scr3(S3.x - 1.4, S3.canY + 1.8, S3.canZ + 1.2),
  hruLatch: () => scr3(S3.x + 1.4, hruLatchG.position.y + 0.8, S3.hruZ),
  manualSpool: () => scr3(SPOOL_POS[0] + 1.8, SPOOL_POS[1], SPOOL_POS[2] + 0.5),
};

const post = NOGL ? { render() {} } : makeOutline(renderer, scene, camera, W * PR, H * PR, PAL, parts);
const ov = makeOverlay({ PAL, scr3, CUE, SUBS, ANCHOR });

// ───────────────────────── FRAME EVALUATION ─────────────────────────
function renderFull(t) {
  camAt(t);

  const heelDeg = heelAt(t);
  const heelRad = deg(heelDeg);
  const clockS = knockdownClockAt(t);
  const windActive = windActiveAt(t);
  const fl = floodLevelsAt(t);
  const depthM = depthAt(t);
  const sinkMin = sinkMinAt(t);
  const hruEx = hruExplodeAt(t);
  const hruPr = hruPressureAt(t);
  const man = manualDeployAt(t);
  curState = { heelDeg, clockS, windActive, depthM, sinkMin, hruLift: hruEx, manual: man };

  // ── Station 1 kinematics: hull roll, 54:18 involute pinion mesh, 73° detent pawl, G/B plumb vectors
  hullPivot.rotation.z = -heelRad;
  pinionPivot.rotation.z = heelRad * (Z_SEC / Z_PIN); // exact 3:1 counter-rotation

  // 73° threshold pawl drops into notch when heel >= 72.6° during slow-mo or lockdown
  const pawlLock = ss(seg(t, CUE.avsLock - 0.12, CUE.avsLock + 0.18)) * (1 - ss(seg(t, 29.0, 29.5)));
  detentPivot.rotation.z = -deg(10) * pawlLock;
  if (dyeU.detent73) {
    dyeU.detent73.R.value = 1e4;
    const acc73 = ss(seg(t, CUE.avsLock - 0.05, CUE.avsLock + 0.25)) * (1 - ss(seg(t, 29.0, 29.5)));
    dyeU.detent73.colB.value.copy(COL_REG).lerp(COL_ACC, acc73);
  }

  // G and B live upright plumb vectors (exact world geometry from GZ(theta)!)
  // G is fixed at hull-local (0, -0.75)
  const gx = S1.x - (-0.75) * Math.sin(-heelRad); // wait: rotating (0, y) by -heelRad: x = -y*sin(-th) = y*sin(th), y = y*cos(th)
  const gy = S1.y + (-0.75) * Math.cos(heelRad);
  bobG.position.set(gx, gy, 2.35);
  const gz = gzAt(heelDeg);
  // B sits starboard of G by +gz*1.55 while positive, aligns at 73° (gz=0), and shifts port of G past 73° (gz<0)!
  bobB.position.set(gx + gz * 1.55, gy - 1.35, 2.35);
  bobG.visible = bobB.visible = t >= 10.2 && t < 29.6;

  // Wind-load mechanical arrow on port side of mast (collapses cleanly when gust stops at 24.0 s!)
  const wScale = windActive ? ss(seg(t, CUE.energyDye, CUE.energyDye + 0.5)) : (1 - ss(seg(t, CUE.windDrop, CUE.windDrop + 0.45)));
  windArrowG.visible = wScale > 0.01 && t < 29.5;
  windArrowG.position.set(S1.x - 1.4 + 4.8 * Math.sin(heelRad), S1.y + 4.8 * Math.cos(heelRad), 0.95);
  windArrowG.scale.set(Math.max(0.01, wScale), 1, 1);

  // Cut Set A: sweeps forward hull shell open at 0.4 -> 1.6 s
  const cutA = ss(seg(t, CUE.hullCut, CUE.hullCut + 1.2));
  setPlaneZ(CUT.A, 3.1 - 2.35 * cutA, [S1.x, S1.y, 0]);

  // ── Station 2 kinematics: compartment flooding slabs, 50 m rack-and-pinion descent, 18-min chronometer
  const yCar = S2.yTop - (depthM / 50.0) * (S2.yTop - S2.yBot);
  sinkCarriage.position.y = yCar;
  depthPinionG.rotation.z = (S2.yTop - yCar) / RP_DEPTH; // exact rack-and-pinion rolling without slip!
  chronoHandG.rotation.z = -TAU * (sinkMin / 18.0);
  chronoWheelG.rotation.z = TAU * (sinkMin / 18.0) * 3.0;

  for (let i = 0; i < 3; i++) {
    const f = fl[i];
    floodSlabs[i].grp.visible = f > 0.005;
    floodSlabs[i].grp.scale.set(1, Math.max(0.01, f * floodSlabs[i].hMax), 1);
  }
  // Cut Set B: always open showing 45°-hatched cutaway compartments
  setPlaneZ(CUT.B, 1.35, [S2.x, yCar, 0]);
  // Seabed 50 m accent strip illuminates when hull seats at 44.0 s
  if (dyeU.seabedAcc) {
    dyeU.seabedAcc.R.value = 1e4;
    const sbAcc = ss(seg(t, CUE.seabed - 0.1, CUE.seabed + 0.35)) * (1 - ss(seg(t, 47.0, 48.0)));
    dyeU.seabedAcc.colB.value.copy(COL_NEU).lerp(COL_ACC, sbAcc);
  }

  // ── Station 3 kinematics: canister wedge cut, 4-layer HRU explosion, jammed auto-release latch, manual painter spool
  setWedgeX(CUT.C, [S3.canY, S3.canZ], deg(32), deg(152) * ss(seg(t, CUE.canisterCut, CUE.canisterCut + 0.9)));
  hruDiaphG.position.y = 1.2 + HRU_LAYER.diaph * hruEx;
  hruLatchG.position.y = 2.6 + HRU_LAYER.latch * hruEx;
  hruCapG.position.y = 4.0 + HRU_LAYER.cap * hruEx;
  hruAxesG.visible = hruEx > 0.02;
  // Diaphragm compresses under hydrostatic pressure test (50.2 -> 51.5 s)
  hruDiaphPlate.position.y = -0.32 * hruPr;
  // Auto-release cutter latch attempts to move at 51.5 s, shudders slightly against stop, and LOCKS in accent #E8472A!
  const jamPulse = t >= CUE.hruFail && t < CUE.hruFail + 0.45 ? Math.sin((t - CUE.hruFail) * 42) * Math.exp(-(t - CUE.hruFail) * 7) * deg(6) : 0;
  hruBladePivot.rotation.y = jamPulse;
  if (dyeU.hruJam) {
    dyeU.hruJam.R.value = 1e4;
    const hAcc = ss(seg(t, CUE.hruFail - 0.05, CUE.hruFail + 0.28));
    dyeU.hruJam.colB.value.copy(COL_REG).lerp(COL_ACC, hAcc);
  }
  // Manual painter spool unwinds cleanly (54.8 -> 58.6 s)
  spoolWheelG.rotation.z = -man * TAU * 2.5;
  const cordLen = 0.25 + man * 5.2;
  painterCordG.scale.set(cordLen, 1, 1);
  painterHandleG.position.set(SPOOL_POS[0] + cordLen + 0.18, SPOOL_POS[1] - 0.85, SPOOL_POS[2] + 0.55);

  // ── Spherical Dye Fronts
  for (const dz of DYE) {
    const u = dyeU[dz.g];
    if (!u) continue;
    // Update moving origins on descending carriage
    if (dz.from === 'vent1') u.O.value.set(S2.x + 1.4, yCar - 2.0, 0.8);
    if (dz.from === 'vent2') u.O.value.set(S2.x + 0.1, yCar - 3.2, 0.8);
    if (dz.from === 'vent3') u.O.value.set(S2.x - 1.2, yCar - 2.6, 0.8);
    if (dz.from === 'depthPinion') u.O.value.set(S2.rackX - RP_DEPTH, yCar, -1.2);
    if (dz.from === 'hruDiaph') u.O.value.set(S3.x, hruDiaphG.position.y + 0.4, S3.hruZ);
    const k = seg(t, dz.t0, dz.t0 + dz.dur);
    u.R.value = t < dz.t0 ? -1 : (k >= 1 ? 1e4 : DYE_R[dz.g] * eo(k) + 0.05);
  }

  post.render();
  ov.update(t, curState);
}

window.DUR = TO - FROM;
window.render = t => renderFull(t + FROM);
window.TEXTS = t => { renderFull(t + FROM); return ov.texts(t + FROM); };

// ───────────────────────── SOUND & CUE EVENTS FOR MIXER (window.EV) ─────────────────────────
{
  const ev = [];
  const at = (t, type, o = {}) => ev.push({ t: +t.toFixed(3), type, ...o });

  // Geared inclinometer ratchet ticks during real-time knockdown (every 5° crossed from 5° to 90°)
  let lastStep = 0;
  for (let t = CUE.sweepStart; t <= CUE.sweep90 + 0.05; t += 0.005) {
    const stp = Math.floor(heelAt(t) / 5);
    if (stp > lastStep) { lastStep = stp; at(t, 'tick', { k: stp, pan: -0.25, mode: 'sweep' }); }
  }
  // Slow-motion 1/10 ticks approaching 73° (every 1° from 63° to 72°, then SILENCE #1 from 14.0 -> 15.0 s!)
  lastStep = 62;
  for (let t = 10.7; t < CUE.silence1A; t += 0.01) {
    const stp = Math.floor(heelAt(t));
    if (stp > lastStep) { lastStep = stp; at(t, 'slowtick', { k: stp, pan: -0.15 }); }
  }
  // Key mechanical hits
  at(CUE.hullCut, 'cut', { which: 'hull', pan: -0.2 });
  at(CUE.avsLock, 'lock73', { pan: -0.1 });              // 15.00 s: brass detent click after SILENCE #1!
  at(CUE.windDrop, 'winddrop', { pan: -0.25 });          // 24.00 s: air-release whoosh as wind drops to 0 kt
  // Depth rack-and-pinion tooth clicks during 50 m descent (every 2.5 m from 2.5 m to 47.5 m)
  let lastD = 0;
  for (let t = CUE.sinkStart; t <= CUE.seabed; t += 0.01) {
    const dStep = Math.floor(depthAt(t) / 2.5);
    if (dStep > lastD && dStep < 20) { lastD = dStep; at(t, 'racktick', { k: dStep, pan: 0.15 }); }
  }
  at(CUE.seabed, 'seabed', { pan: 0.0 });                // 44.00 s: deep mechanical seat at 50 m
  at(CUE.canisterCut, 'cut', { which: 'canister', pan: 0.25 });
  at(CUE.hruExplode, 'explode', { pan: 0.15 });
  at(CUE.hruFail, 'hrujam', { pan: 0.15 });              // 51.50 s: dry jammed latch clack after SILENCE #2!
  // Manual painter spool ratchet clicks (54.8 -> 58.6 s)
  for (let k = 0; k < 12; k++) at(CUE.manualStart + k * 0.30, 'spooltick', { k, pan: 0.35 });
  // Dye chimes
  for (const dz of DYE) at(dz.t0, 'dye', { g: dz.g, sys: dz.sys, pan: dz.g.startsWith('hru') || dz.g === 'raftCO2' ? 0.3 : (dz.g.startsWith('flood') ? 0.05 : -0.25) });
  // Label micro-clicks
  for (const l of ov.cues) at(l.t, 'label', { id: l.id });
  // Voice & subtitle events
  for (const v of VO_EVENTS) at(v.t, 'vo', { id: v.id, vEnd: v.vEnd });
  for (const s of SUBS) at(s.t0, 'sub', { id: s.id, t1: s.t1, en: s.en });

  ev.sort((a, b) => a.t - b.t);
  window.EV = ev.filter(e => e.t >= FROM && e.t <= TO).map(e => ({ ...e, t: +(e.t - FROM).toFixed(4) }));
}

document.fonts.ready.then(() => { window.READY = true; });
