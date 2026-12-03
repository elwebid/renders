// Color-Coded Mechanism — Episode 3, Scene 7: "Metal That Catches the Mistake" (70.000 s, 24 fps).
// Functional engineering schematic of the redesigned Boeing 737-9 MED plug (NTSB AIR-25-04 §1.12.2.7 & A-25-33).
// Three colour-coded systems on warm off-white paper (#F3F0EA) with soft two-tone cel shading,
// spherical energy-entry dye fronts, world-space 45° hatched section cuts, and 2× MSAA own-colour outlines.
import * as THREE from 'three';
import { circle, roundedRect, rectPts, extrudeZ, box, cylZ, cylX, hexZ, hull, arrowZ, lanyardGeo } from './shapes.js';
import { makeOutline } from './outline.js';
import { makeOverlay } from './overlay.js';
import { FULL, SHOTS, VO, SPEED, CUE, DYE, RECS_19 } from './timeline.js';

THREE.ColorManagement.enabled = false;
const QS = new URLSearchParams(location.search);
const NOGL = QS.has('nogl');
const FROM = parseFloat(QS.get('from') ?? '0');
const TO = parseFloat(QS.get('to') ?? String(FULL));
const W = 1920, H = 1080, PR = 2, TAU = Math.PI * 2;
const deg = d => (d * Math.PI) / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = u => u * u * (3 - 2 * u);
const eo = u => 1 - Math.pow(1 - u, 3);
const ei = u => u * u * u;
const lerp = (a, b, u) => a + (b - a) * u;

// Fixed style palette (STYLE.md §3)
export const PAL = {
  paper:   '#F3F0EA',
  neutral: '#DDD8CF',
  plug:    '#D5CFC5',
  wall:    '#EAE6DE',
  reveal:  '#FAF8F3',
  ink:     '#25282D',
  grey:    '#7A756D',
  energy:  '#E6B94F', // Warm yellow = Cabin differential pressure & upward creep load
  primary: '#79B09F', // Grey-green  = Primary retention (12 stop pads, guide tracks, 4 tethered bolts)
  control: '#8A97D4', // Grey-violet = Secondary retention devices (2) & A-25-33 escape interlock
  accent:  '#E8472A', // Single red-orange accent for protagonist moments ONLY
};

// ───────────────────────── renderer, scene, camera ─────────────────────────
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
const camera = new THREE.PerspectiveCamera(22, W / H, 2, 650);

// ───────────────────────── soft cel + spherical dye + world-space 45° section hatching shader ─────────────────────────
const LIGHT = new THREE.Vector3(-0.48, 0.78, 0.72).normalize();
const lightView = { value: new THREE.Vector3() };

const VS = `
  #include <clipping_planes_pars_vertex>
  varying vec3 vN;
  varying vec3 vW;
  void main(){
    vN = normalize(normalMatrix * normal);
    vec4 wp = modelMatrix * vec4(position, 1.);
    vW = wp.xyz;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
  }`;

const FS = `
  #include <clipping_planes_pars_fragment>
  uniform vec3 colA, colB, Ld, O;
  uniform float R, cut;
  uniform vec4 P1, P2;
  varying vec3 vN;
  varying vec3 vW;

  vec3 cel(vec3 col, float d){
    float lit  = smoothstep(0.02, 0.30, d);
    float deep = smoothstep(-0.55, -0.05, d);
    vec3 shade = col * vec3(.80, .80, .86) * mix(.90, 1., deep);
    vec3 c = mix(shade, col, lit);
    return mix(c, min(col * 1.04 + .015, vec3(1.)), smoothstep(.85, .97, d) * .55);
  }

  void main(){
    #include <clipping_planes_fragment>
    float dd = distance(vW, O);
    float k   = 1. - smoothstep(R - .12, R + .12, dd);
    float rim = smoothstep(R - 1.15, R - .08, dd) * k;
    vec3 col = mix(colA, colB, k);
    col = mix(col, min(colB * 1.10 + .10, vec3(1.)), rim * .52);
    vec3 n = normalize(vN);
    if (!gl_FrontFacing) {
      if (cut > .5) {
        // World-space ray intersection with the active section cut plane -> 45° hatching never swims
        vec3 rd = normalize(vW - cameraPosition);
        float best = 1e9;
        vec3 hp = vW;
        for (int i = 0; i < 2; i++) {
          vec4 P = i == 0 ? P1 : P2;
          vec4 Q = i == 0 ? P2 : P1;
          float dn = dot(P.xyz, rd);
          if (abs(dn) < 1e-4) continue;
          float s = -(dot(P.xyz, cameraPosition) + P.w) / dn;
          vec3 p = cameraPosition + rd * s;
          if (s > 0. && dot(Q.xyz, p) + Q.w > -1e-2 && s < best) { best = s; hp = p; }
        }
        float u = hp.x + hp.y + hp.z;
        float f = abs(fract(u / 0.72) - 0.5);
        float line = 1. - smoothstep(0.14, 0.22, f);
        vec3 base = mix(col, vec3(1.), 0.20);
        gl_FragColor = vec4(mix(base, col * 0.52, line * 0.86), 1.);
        return;
      }
      n = -n;
    }
    gl_FragColor = vec4(cel(col, dot(n, Ld)), 1.);
  }`;

// Clipping cut set for the Row 26 interior cabin sidewall (L-cut: removes x > cutX AND y < cutY)
function makeCutSet() {
  const P1 = new THREE.Plane(), P2 = new THREE.Plane();
  return {
    planes: [P1, P2], P1, P2,
    u: { P1: { value: new THREE.Vector4() }, P2: { value: new THREE.Vector4() } },
    nm: new THREE.MeshNormalMaterial({ side: THREE.DoubleSide, clippingPlanes: [P1, P2], clipIntersection: true }),
  };
}
const CUT_WALL = makeCutSet();
function setWallCut(openAmt, sideMode = false) {
  const { P1, P2, u } = CUT_WALL;
  if (openAmt < 1e-4) {
    P1.set(new THREE.Vector3(0, 1, 0), 1e4);
    P2.set(new THREE.Vector3(0, 1, 0), 1e4);
  } else if (sideMode) {
    // Beat 9 side-profile inspection cutaway: slices away the forward outer flange (X < -12.35)
    // with 45° world-space hatching so the camera sees the cabin wall rib colliding FACE-TO-FACE
    // against the protruding red-orange Secondary Retention Interlock Arm at X = -11.4!
    // clipIntersection removes fragments where BOTH P1 < 0 AND P2 < 0 -> set both to keep X >= -12.35
    P1.set(new THREE.Vector3(1, 0, 0), 12.35);
    P2.set(new THREE.Vector3(1, 0, 0), 12.35);
  } else {
    // Architectural L-cut: opens x > cutX AND y < +22.2 so left jamb & top crown keep 45° hatched border
    const cutX = lerp(24.5, -14.8, openAmt);
    const cutY = 22.2;
    P1.set(new THREE.Vector3(-1, 0, 0), cutX);
    P2.set(new THREE.Vector3(0, 1, 0), -cutY);
  }
  u.P1.value.set(P1.normal.x, P1.normal.y, P1.normal.z, P1.constant);
  u.P2.value.set(P2.normal.x, P2.normal.y, P2.normal.z, P2.constant);
}

// Per dye-group shared uniforms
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
const nMat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });

function makeMat(g, hexB, hexA = PAL.neutral, clipped = false) {
  const u = dyeGroup(g, hexB, hexA);
  return new THREE.ShaderMaterial({
    uniforms: { ...u, Ld: lightView, cut: { value: clipped ? 1 : 0 }, ...CUT_WALL.u },
    vertexShader: VS,
    fragmentShader: FS,
    side: THREE.DoubleSide,
    clipping: clipped,
    clippingPlanes: clipped ? CUT_WALL.planes : null,
    clipIntersection: true,
  });
}

// ───────────────────────── scene graph & part registry ─────────────────────────
const root = new THREE.Group();
scene.add(root);
const parts = [];

function addPart(parent, geo, { g, hexB, hexA = PAL.neutral, pos = [0, 0, 0], rot = [0, 0, 0], clipped = false, id = '' }) {
  const m = new THREE.Mesh(geo, makeMat(g, hexB || hexA, hexA, clipped));
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.userData = { id, g, nm: clipped ? CUT_WALL.nm : nMat };
  parent.add(m);
  parts.push(m);
  return m;
}

// Key dimensional constants (1 unit ≈ 1 inch; +Z = Inboard Cabin toward viewer, -Z = Outboard Sky)
const PAD_Y = [-17.5, -10.5, -3.5, 3.5, 10.5, 17.5]; // 6 Forward + 6 Aft = 12 steel stop pads
const BOLT_SPEC = [
  { id: 'upFwd', x: -10.6, y:  20.4, sx: -1, upper: true  },
  { id: 'upAft', x:  10.6, y:  20.4, sx:  1, upper: true  },
  { id: 'loFwd', x: -10.6, y: -20.4, sx: -1, upper: false },
  { id: 'loAft', x:  10.6, y: -20.4, sx:  1, upper: false },
];
const SEC_X = 11.4;
const SEC_PIV_Y = 11.2;
const SEC_PIV_Z = 2.85;
const STOP_UNDERSIDE_Y = 13.45; // Frame shear stop abutment contact plane
const JAW_TOP_Y = 13.00;        // Resting top of locked secondary catch jaw (0.45 clear -> dead-stop!)

// Hierarchy groups
const frameG = new THREE.Group(); root.add(frameG); // Stationary 737-9 fuselage bay surround + 12 fuselage stop pads + shear stops
const plugG  = new THREE.Group(); root.add(plugG);  // Moving 63-lb MED plug + 12 plug stop fittings + load rig + twin lock arms
const wallG  = new THREE.Group(); root.add(wallG);  // Row 26 interior cabin sidewall panel (clipped by CUT_WALL)

// ── 1. FUSELAGE BAY FRAME (neutral #DDD8CF) ─────────────────────────────────
{
  const outer = roundedRect(48.0, 56.0, 1.4, 8);
  const opening = rectPts(-12.6, -23.0, 12.6, 23.0);
  addPart(frameG, extrudeZ(outer, [opening], 3.4), { g: 'frame', hexA: PAL.neutral, pos: [0, 0, -3.6], id: 'fuselageFrame' });

  // Outer fuselage skin backing ring (slightly outboard at Z = -4.5 .. -3.6)
  addPart(frameG, extrudeZ(roundedRect(49.2, 57.2, 1.6, 8), [rectPts(-12.5, -22.9, 12.5, 22.9)], 0.9), {
    g: 'skin', hexA: '#E5E0D7', pos: [0, 0, -4.52], id: 'outerSkin',
  });

  // Forward & Aft vertical fuselage ring frames (C-channel ribs)
  for (const sx of [-1, 1]) {
    addPart(frameG, box(2.2, 55.6, 2.5), { g: 'frame', hexA: PAL.neutral, pos: [sx * 15.6, 0, -0.2], id: 'ringInner' });
    addPart(frameG, box(1.8, 55.6, 2.2), { g: 'frame', hexA: PAL.neutral, pos: [sx * 22.4, 0, -0.2], id: 'ringOuter' });
    // Horizontal fuselage stringers between frames
    for (const sy of [-18.5, -9.2, 0.0, 9.2, 18.5]) {
      addPart(frameG, box(6.8, 1.15, 1.45), { g: 'frame', hexA: PAL.neutral, pos: [sx * 19.0, sy, -0.2], id: 'stringer' });
    }
  }
  // Upper & lower fuselage sill beams
  addPart(frameG, box(47.2, 2.2, 2.6), { g: 'frame', hexA: PAL.neutral, pos: [0,  25.2, -0.2], id: 'upperSill' });
  addPart(frameG, box(47.2, 2.2, 2.6), { g: 'frame', hexA: PAL.neutral, pos: [0, -25.2, -0.2], id: 'lowerSill' });

  // 12 FUSELAGE STEEL STOP PADS (6 forward + 6 aft, dye group 'pads', Z = -0.2 .. +1.35)
  for (const sx of [-1, 1]) {
    for (const py of PAD_Y) {
      addPart(frameG, box(2.4, 2.5, 1.55), {
        g: 'pads', hexB: PAL.primary, hexA: PAL.neutral,
        pos: [sx * 12.6, py, -0.2], id: 'fuseStopPad',
      });
      // Pad mounting flange rib on jamb
      addPart(frameG, box(1.0, 3.2, 0.85), {
        g: 'pads', hexB: PAL.primary, hexA: PAL.neutral,
        pos: [sx * 14.0, py, -0.2], id: 'fusePadFlange',
      });
    }
  }

  // 2 UPPER GUIDE TRACKS (fixed to fuselage upper corners, dye group 'tracks')
  for (const sx of [-1, 1]) {
    const tx = sx * 10.6;
    // Vertical slotted guide channel with hollow bolt bore at (tx, +20.4)
    const trkOuter = roundedRect(3.4, 7.6, 0.5, 6);
    const boreHole = circle(0.76, 32, 0, 0);
    addPart(frameG, extrudeZ(trkOuter, [boreHole], 2.4), {
      g: 'tracks', hexB: PAL.primary, hexA: PAL.neutral,
      pos: [tx, 20.4, -0.2], id: 'upperTrack',
    });
    // Side guide rails flanking the upper roller
    addPart(frameG, box(0.65, 7.8, 1.65), {
      g: 'tracks', hexB: PAL.primary, hexA: PAL.neutral,
      pos: [tx + sx * 1.45, 20.4, 2.2], id: 'trackRail',
    });
  }

  // 2 LOWER VERTICAL ARRESTOR HINGE CLEVISES (fixed to lower sill, dye group 'hinges')
  for (const sx of [-1, 1]) {
    const hx = sx * 10.6;
    const hOuter = roundedRect(3.6, 6.2, 0.55, 6);
    const hBore = circle(0.76, 32, 0, 0);
    addPart(frameG, extrudeZ(hOuter, [hBore], 2.4), {
      g: 'hinges', hexB: PAL.primary, hexA: PAL.neutral,
      pos: [hx, -20.4, -0.2], id: 'lowerHinge',
    });
    // Horizontal hinge pivot pin bar
    addPart(frameG, cylX(0.55, 4.2, 24), {
      g: 'hinges', hexB: PAL.primary, hexA: PAL.neutral,
      pos: [hx, -22.5, 1.2], id: 'hingePin',
    });
  }

  // 2 FRAME-MOUNTED HARDENED SHEAR STOP ABUTMENTS (for the TWO new secondary retention devices!)
  // Underside contact plane sits cleanly at Y = STOP_UNDERSIDE_Y (13.45), Z = +1.4 .. +4.5
  for (const [sx, grp] of [[-1, 'secFwd'], [1, 'secAft']]) {
    // Heavy machined overhead shear stop block overhanging plug catch jaw
    addPart(frameG, box(3.6, 2.5, 3.1), {
      g: grp, hexB: PAL.control, hexA: PAL.neutral,
      pos: [sx * SEC_X, STOP_UNDERSIDE_Y + 1.25, 1.45], id: 'secStopBlock',
    });
    // Jamb anchor mounting plate with stepped shoulder
    addPart(frameG, box(2.4, 5.2, 1.65), {
      g: grp, hexB: PAL.control, hexA: PAL.neutral,
      pos: [sx * (SEC_X + 2.75), STOP_UNDERSIDE_Y + 1.15, -0.15], id: 'secStopPlate',
    });
    // Upper reinforcing gusset
    addPart(frameG, box(3.6, 1.0, 1.5), {
      g: grp, hexB: PAL.control, hexA: PAL.neutral,
      pos: [sx * SEC_X, STOP_UNDERSIDE_Y + 2.95, 1.45], id: 'secStopGusset',
    });
    // 3 mounting bolts on jamb plate
    for (const dy of [-1.4, 0.0, 1.4]) {
      addPart(frameG, cylZ(0.32, 0.55, 18), {
        g: grp, hexB: PAL.control, hexA: PAL.neutral,
        pos: [sx * (SEC_X + 2.75), STOP_UNDERSIDE_Y + 1.15 + dy, 1.50], id: 'secMountBolt',
      });
    }
  }

  // Beat 1 Missing-Bolt Accent Ring around Upper Forward bore ([-10.6, +20.4], visible in Beat 1 hook only)
  const missRing = addPart(frameG, extrudeZ(circle(2.25, 48), [circle(1.55, 48)], 0.35), {
    g: 'missRing', hexB: PAL.accent, hexA: PAL.accent,
    pos: [-10.6, 20.4, 3.85], id: 'missRing',
  });
  missRing.userData.isMissRing = true;
}

// ── 2. THE 63-LB MED PLUG ASSEMBLY (moves vertically in Y during creep, Z during Beat 1 assembly) ──
const boltGroups = [];
const secArms = {};
const loadArrows = [];
let loadShoeG = null;

{
  // Plug outer pressure skin with centered Row 26 oval window cutout
  const plugSkin = roundedRect(24.6, 45.2, 0.8, 8);
  const winHole = roundedRect(8.4, 11.4, 3.2, 14, 0, 2.2);
  addPart(plugG, extrudeZ(plugSkin, [winHole], 1.1), {
    g: 'plugFrame', hexA: PAL.plug, pos: [0, 0, -3.3], id: 'plugSkin',
  });

  // Plug inner perimeter frame & structural cross-ribs
  addPart(plugG, extrudeZ(roundedRect(24.0, 44.6, 0.6, 8), [roundedRect(20.6, 41.2, 0.4, 6)], 2.6), {
    g: 'plugFrame', hexA: PAL.neutral, pos: [0, 0, -2.2], id: 'plugRim',
  });
  // Central window structural surround box
  addPart(plugG, extrudeZ(roundedRect(11.4, 14.4, 3.6, 14, 0, 2.2), [roundedRect(8.4, 11.4, 3.2, 14, 0, 2.2)], 2.8), {
    g: 'plugFrame', hexA: PAL.neutral, pos: [0, 0, -2.2], id: 'plugWindowBox',
  });
  // Horizontal structural ribs across plug interior
  for (const ry of [-16.2, -9.2, 10.6, 17.6]) {
    addPart(plugG, box(21.2, 1.35, 2.2), {
      g: 'plugFrame', hexA: PAL.neutral, pos: [0, ry, -2.2], id: 'plugRib',
    });
  }
  // Vertical flank ribs beside window
  for (const sx of [-1, 1]) {
    addPart(plugG, box(1.35, 39.8, 2.1), {
      g: 'plugFrame', hexA: PAL.neutral, pos: [sx * 7.6, 0, -2.2], id: 'plugVertRib',
    });
  }

  // 12 PLUG STOP FITTINGS (inboard of the 12 fuselage stop pads at Z = +1.42 .. +2.85, dye group 'pads')
  for (const sx of [-1, 1]) {
    for (const py of PAD_Y) {
      addPart(plugG, box(2.8, 2.35, 1.38), {
        g: 'pads', hexB: PAL.primary, hexA: PAL.neutral,
        pos: [sx * 12.2, py, 1.44], id: 'plugStopFit',
      });
      // Structural gusset tying stop fitting to plug vertical beam
      addPart(plugG, box(1.2, 2.35, 1.9), {
        g: 'pads', hexB: PAL.primary, hexA: PAL.neutral,
        pos: [sx * 10.6, py, 0.3], id: 'plugStopWeb',
      });
    }
  }

  // 2 UPPER GUIDE ROLLER HOUSINGS & 2 LOWER ARRESTOR CLEVIS TABS (with hollow bolt bores!)
  for (const b of BOLT_SPEC) {
    const grp = b.upper ? 'tracks' : 'hinges';
    const lug = extrudeZ(roundedRect(3.2, 3.2, 0.55, 6), [circle(0.72, 32)], 1.35);
    addPart(plugG, lug, {
      g: grp, hexB: PAL.primary, hexA: PAL.neutral,
      pos: [b.x, b.y, 2.35], id: 'plugBoltLug_' + b.id,
    });
    if (b.upper) {
      // Guide roller wheel riding in track
      addPart(plugG, cylZ(1.15, 0.75, 28), {
        g: 'tracks', hexB: PAL.primary, hexA: PAL.neutral,
        pos: [b.x, b.y, 1.55], id: 'guideRoller',
      });
    }
  }

  // 4 PRIMARY RETENTION BOLTS + DYNAMIC CATENARY SAFETY LANYARDS (g: 'bolts')
  for (const b of BOLT_SPEC) {
    const anchor = [b.x - b.sx * 2.15, b.y + (b.upper ? -1.45 : 1.45), 2.95];
    // Lanyard anchor eyelet boss mounted permanently on plug
    addPart(plugG, cylZ(0.45, 0.65, 20), {
      g: 'bolts', hexB: PAL.primary, hexA: PAL.neutral,
      pos: [anchor[0], anchor[1], 2.35], id: 'lanyardEye_' + b.id,
    });

    // Moving bolt sub-group (rotates around Z when unscrewing, slides +Z, then droops downward on lanyard!)
    const bg = new THREE.Group();
    bg.position.set(b.x, b.y, 0.45);
    plugG.add(bg);
    // Cylindrical bolt shank
    addPart(bg, cylZ(0.62, 3.35, 24), { g: 'bolts', hexB: PAL.primary, hexA: PAL.neutral, pos: [0, 0, 0], id: 'boltShank_' + b.id });
    // Flange washer collar
    addPart(bg, cylZ(1.25, 0.30, 28), { g: 'bolts', hexB: PAL.primary, hexA: PAL.neutral, pos: [0, 0, 3.35], id: 'boltWasher_' + b.id });
    // Machined hex head
    addPart(bg, hexZ(1.05, 0.85), { g: 'bolts', hexB: PAL.primary, hexA: PAL.neutral, pos: [0, 0, 3.65], id: 'boltHead_' + b.id });
    // Lanyard swivel cap ring at tip of bolt head
    addPart(bg, cylZ(0.38, 0.35, 16), { g: 'bolts', hexB: PAL.primary, hexA: PAL.neutral, pos: [0, 0, 4.50], id: 'boltCap_' + b.id });

    // Dynamic catenary safety lanyard mesh (rebuilt cleanly per frame from anchor -> bolt cap!)
    const lanMesh = addPart(plugG, lanyardGeo(anchor, [b.x, b.y, 4.85], 1.6, 0.14), {
      g: 'bolts', hexB: PAL.primary, hexA: PAL.neutral, pos: [0, 0, 0], id: 'lanyard_' + b.id,
    });

    boltGroups.push({ spec: b, group: bg, anchor, lanMesh });
  }

  // SYSTEM 1: CABIN PRESSURE & UPWARD CREEP LOAD ASSEMBLY (warm yellow #E6B94F, g: 'load')
  loadShoeG = new THREE.Group();
  plugG.add(loadShoeG);
  // Central pressurized cabin differential load distribution shoe (below window, Y = -13.0 .. -5.8)
  addPart(loadShoeG, extrudeZ(roundedRect(12.2, 6.4, 0.7, 8), [roundedRect(8.6, 2.8, 0.4, 6)], 1.45), {
    g: 'load', hexB: PAL.energy, hexA: PAL.neutral, pos: [0, -10.8, 0.65], id: 'pressurePlate',
  });
  // Twin cabin pressure plunger pistons acting outward (-Z)
  for (const sx of [-1, 1]) {
    addPart(loadShoeG, cylZ(1.05, 2.2, 28), {
      g: 'load', hexB: PAL.energy, hexA: PAL.neutral, pos: [sx * 4.2, -10.8, 1.35], id: 'pressureRam',
    });
    addPart(loadShoeG, cylZ(1.55, 0.45, 28), {
      g: 'load', hexB: PAL.energy, hexA: PAL.neutral, pos: [sx * 4.2, -10.8, 3.55], id: 'pressureCap',
    });
  }
  // Twin upward-creep vertical force arrow chevrons flanking upper plug (pointing +Y toward the secondary locks!)
  for (const sx of [-1, 1]) {
    const ag = new THREE.Group();
    ag.position.set(sx * 5.8, 11.4, 1.35);
    plugG.add(ag);
    addPart(ag, arrowZ(1.35, 3.2, 3.2, 2.4, 1.1), {
      g: 'load', hexB: PAL.energy, hexA: PAL.neutral, pos: [0, 0, 0], id: 'upArrow',
    });
    loadArrows.push(ag);
  }

  // SYSTEM 3: THE TWO NEW SECONDARY RETENTION DEVICES (Forward & Aft jambs, g: 'secFwd' & 'secAft')
  // Mounted on the plug at (X = ±11.4, Y = +11.2, Z = +2.85).
  // Rotation around X axis:
  //   rotX = 0°   -> ENGAGED LOCK: vertical catch jaw stands square under Frame Shear Stop Block (Y=13.00 vs 13.45),
  //                  entire arm stays flush inboard (Z <= +4.45), Row 26 cabin wall (Z = +6.4) closes smoothly!
  //   rotX = +78° -> UNENGAGED: vertical catch jaw swings clear of frame stop AND extends its integral
  //                  Interlock Blocker Wing straight inboard to Z = +9.1, physically colliding with the cabin wall!
  for (const [key, sx, grp] of [['fwd', -1, 'secFwd'], ['aft', 1, 'secAft']]) {
    const bx = sx * SEC_X;
    // Plug-mounted pivot clevis saddle + notched detent sector
    addPart(plugG, extrudeZ(roundedRect(3.8, 3.4, 0.55, 6), [], 2.0), {
      g: grp, hexB: PAL.control, hexA: PAL.neutral,
      pos: [bx, SEC_PIV_Y - 0.55, 0.85], id: 'secClevis_' + key,
    });
    // Heavy pivot shaft pin along X
    addPart(plugG, cylX(0.68, 4.3, 28), {
      g: grp, hexB: PAL.control, hexA: PAL.neutral,
      pos: [bx, SEC_PIV_Y, SEC_PIV_Z], id: 'secPivotPin_' + key,
    });
    // Detent index boss beside clevis
    addPart(plugG, box(0.85, 2.2, 1.65), {
      g: grp, hexB: PAL.control, hexA: PAL.neutral,
      pos: [bx - sx * 2.15, SEC_PIV_Y + 0.35, 2.2], id: 'secDetent_' + key,
    });

    // Rotary Dual-Function Retention Cam Arm Group (pivots around X at (bx, SEC_PIV_Y, SEC_PIV_Z))
    const armPivot = new THREE.Group();
    armPivot.position.set(bx, SEC_PIV_Y, SEC_PIV_Z);
    plugG.add(armPivot);

    // 1. Pivot knuckle hub
    addPart(armPivot, cylX(1.18, 2.35, 28), {
      g: grp + '_jaw', hexB: PAL.control, hexA: PAL.neutral,
      pos: [0, 0, 0], id: 'secHub_' + key,
    });
    // 2. Upper Hardened Shear-Stop Catch Jaw (top contact face at local Y = +1.80 -> world Y = 11.2 + 1.8 = 13.00!)
    addPart(armPivot, box(2.55, 1.80, 2.25, true), {
      g: grp + '_jaw', hexB: PAL.control, hexA: PAL.neutral,
      pos: [0, 0.90, 0.10], id: 'secCatchJaw_' + key,
    });
    // 3. Stepped jaw tooth cap (top precisely at local Y = +1.80, crisp machined flat face)
    addPart(armPivot, box(2.90, 0.52, 2.55, true), {
      g: grp + '_jaw', hexB: PAL.control, hexA: PAL.neutral,
      pos: [0, 1.54, 0.15], id: 'secJawFace_' + key,
    });
    // 4. Integral Cabin-Sidewall Closure Interlock Wing (extends along +Y/+Z tip when rotated +78° around X!)
    // At rotX = 0°: points straight +Y along upper spar? Wait: to extend straight +Z (to Z = +9.1) when rotX = +78°:
    // Local vector (0, +L, +0.4) rotated by +rotX around X becomes:
    //   y' =  y*cos(a) - z*sin(a)
    //   z' =  y*sin(a) + z*cos(a)
    // Let's check!! At a = +78°: sin(78°) = 0.978, cos(78°) = 0.208!
    // Wait: if the Interlock Wing extends along local +Y (to local y = +5.8), at rotX = 0° it would collide with the Frame Shear Stop at Y = 13.45!
    // SO instead, place the Interlock Wing offset slightly INBOARD along local +Y? No — put it offset toward the CENTER of the plug (in X by -sx * 1.85) OR pointing DOWNWARD (-Y) and rotate by -78°?
    // LET'S CHECK MATH FOR rotX = -78° vs +78°!
    // If Interlock Wing points DOWNWARD along local -Y (from y = 0 down to y = -6.0, tucked cleanly against the plug at Z = +0.5 -> world Z = +3.35, 100% clear of the cabin wall Z = +6.4!):
    // Then rotate the arm by **rotX = -76°** (lifting the lower wing UP & INBOARD toward +Z, while the upper catch jaw pivots OUTBOARD/DOWN away from the frame stop? Wait: let's check both components!):
    //   For point (0, y, z) rotated around X by angle `a`:
    //     y' = y * cos(a) - z * sin(a)
    //     z' = y * sin(a) + z * cos(a)
    //   Take `a = -76°` (sin = -0.970, cos = +0.242):
    //     - Upper Catch Jaw at (0, +1.8, +0.2):
    //         y' = 1.8*0.242 - 0.2*(-0.970) = +0.63 (world Y = 11.83 — COMPLETELY CLEAR below 13.45!)
    //         z' = 1.8*(-0.970) + 0.2*0.242 = -1.70 (swings neatly back into plug pocket!)
    //     - Lower Interlock Blocker Wing at (0, -6.2, +0.45):
    //         y' = -6.2*0.242 - 0.45*(-0.970) = -1.06 (world Y = +10.14 — dead center on cabin wall height!)
    //         z' = -6.2*(-0.970) + 0.45*0.242 = +6.12 -> **WORLD Z = 2.85 + 6.12 = +8.97!!**
    // OH!! CHECK THAT MATH!!
    // At `rotX = 0°` (LOCKED):
    //   - Upper Catch Jaw sits at world `Y = 13.00`, `Z = +2.95` (DIRECTLY UNDER the Frame Shear Stop at `Y = 13.45`, blocking upward creep!)
    //   - Lower Interlock Blocker Wing hangs flush down the plug face (`Y = 11.2 -> 5.0`, `Z = +3.3`, completely behind the Row 26 cabin wall at `Z = +6.4`!)
    // At `rotX = -76°` (UNENGAGED / OPEN):
    //   - Upper Catch Jaw retracts DOWN & BACK (`Y = 11.8`, `Z = +1.15`) — clearing the frame shear stop so the plug can be opened for factory work!
    //   - Lower Interlock Blocker Wing swings **STRAIGHT OUT INTO THE CABIN to world `Z = +8.97` (`Y = +10.1`)** — physically stabbing straight across the Row 26 cabin wall plane (`Z = +6.4`) so the wall CANNOT close!!
    // THAT KINEMATICS IS 100% PHYSICALLY SELF-CONSISTENT, ZERO INTERPENETRATION, ZERO CHEATS!!
    addPart(armPivot, extrudeZ(hull([[0, 0, 0.95], [0, -5.6, 0.72]], 28), [circle(0.36, 20, 0, -4.9)], 1.05), {
      g: grp + '_jaw', hexB: PAL.control, hexA: PAL.neutral,
      pos: [0, 0, -0.05], id: 'secInterlockWing_' + key,
    });
    // Machined red-ready bumper pad at the tip of the interlock wing (local y = -6.15, z = +0.48)
    addPart(armPivot, box(1.85, 0.95, 1.35, true), {
      g: grp + '_jaw', hexB: PAL.control, hexA: PAL.neutral,
      pos: [0, -5.95, 0.52], id: 'secInterlockTip_' + key,
    });

    secArms[key] = armPivot;
  }
}

// ── 3. ROW 26 INTERIOR CABIN SIDEWALL PANEL (wallG, clipped by CUT_WALL for 45° world-space hatching) ──
{
  // Solid interior cabin trim panel with pill-shaped Row 26 window cutout (Z = +6.4 .. +7.6 when flush)
  const wOuter = roundedRect(47.2, 55.2, 1.4, 8);
  const wHole  = roundedRect(9.2, 12.2, 3.6, 14, 0, 2.2);
  addPart(wallG, extrudeZ(wOuter, [wHole], 1.2), {
    g: 'wall', hexA: PAL.wall, pos: [0, 0, 6.4], clipped: true, id: 'cabinWall',
  });
  // Clean off-white window reveal bezel frame around Row 26 window
  addPart(wallG, extrudeZ(roundedRect(11.6, 14.6, 4.4, 14, 0, 2.2), [wHole], 0.55), {
    g: 'wallReveal', hexA: PAL.reveal, pos: [0, 0, 7.6], clipped: true, id: 'cabinWindowBezel',
  });
  // Horizontal cabin architectural dado trims & rear structural stiffening ribs (for rich hatched cut thickness!)
  for (const ry of [-13.5, 16.5]) {
    addPart(wallG, box(46.0, 1.5, 0.65), {
      g: 'wall', hexA: PAL.wall, pos: [0, ry, 7.6], clipped: true, id: 'cabinDado',
    });
  }
  for (const sx of [-1, 1]) {
    // Internal vertical mounting rib on the rear of the cabin wall (Z = +5.6 .. +6.4) -> collides with interlock wing!
    addPart(wallG, box(2.4, 48.0, 0.85), {
      g: 'wallRib', hexA: PAL.neutral, pos: [sx * SEC_X, 0, 5.55], clipped: true, id: 'cabinRearRib',
    });
  }
}

// ── 4. DASHED INK DISASSEMBLY AXES (layer 1: rendered in colour pass, depth-tested, never outlined) ──
const axesG = new THREE.Group();
scene.add(axesG);
{
  const inkMat = new THREE.MeshBasicMaterial({ color: PAL.ink });
  const dashGeo = cylZ(0.055, 0.72, 8);
  for (const b of BOLT_SPEC) {
    for (let z = 3.2; z <= 13.0; z += 1.45) {
      const m = new THREE.Mesh(dashGeo, inkMat);
      m.position.set(b.x, b.y, z);
      m.layers.set(1);
      axesG.add(m);
    }
  }
}

// ── 5. SOFT CONTACT SHADOW UNDER THE BAY (layer 1: colour pass only, STYLE.md §2) ──
if (!NOGL) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.filter = 'blur(26px)';
  ctx.fillStyle = 'rgba(70,60,45,0.22)';
  ctx.fillRect(68, 68, 376, 120);
  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(66, 26).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })
  );
  sh.position.set(0, -29.8, 0.5);
  sh.layers.set(1);
  scene.add(sh);
}

// ───────────────────────── master clock & deterministic kinematics ─────────────────────────
const DT = 1 / 500;
const NS = Math.ceil((FULL + 1) / DT) + 2;
function speedAt(t) {
  if (t <= SPEED[0][0]) return SPEED[0][1];
  for (let i = 0; i < SPEED.length - 1; i++) {
    const [ta, va] = SPEED[i], [tb, vb] = SPEED[i + 1];
    if (t < tb) return lerp(va, vb, ss(seg(t, ta, tb)));
  }
  return SPEED[SPEED.length - 1][1];
}
const MT = new Float64Array(NS);
for (let i = 0; i < NS - 1; i++) MT[i + 1] = MT[i] + speedAt((i + 0.5) * DT) * DT;
const mechTime = t => {
  const x = clamp(t / DT, 0, NS - 1.001), i = Math.floor(x), f = x - i;
  return MT[i] + (MT[i + 1] - MT[i]) * f;
};

// Upward creep displacement of the unbolted MED plug (max dy = +0.45 where jaw hits frame stop DEAD!)
// Ramps smoothly across pressurization pulses 38.0 -> 42.400 s, hits HARD flat stop at 42.400 s (zero overshoot!),
// relaxes cleanly back down to 0.0 when pressure releases before Beat 9 unlatch test.
const MAX_STOP_DY = STOP_UNDERSIDE_Y - JAW_TOP_Y; // 0.450 units -> dead-stop metal-to-metal contact!
function plugCreepY(t) {
  if (t < CUE.creepStart) return 0;
  if (t < CUE.lockImpact) {
    // 4 pressurization ratchet pulses 38.0 -> 40.8 s climb to 86% of gap, then slow-mo 1/20x final approach 40.8 -> 42.400 s!
    const pre = seg(t, CUE.creepStart, CUE.silence1a);
    const ratchet = pre * 0.84 + 0.03 * Math.sin(pre * TAU * 4) * (1 - pre);
    const fin = eo(seg(t, CUE.silence1a, CUE.lockImpact)) * 0.16;
    const u = clamp(t < CUE.silence1a ? ratchet : 0.84 + fin, 0, 1);
    return MAX_STOP_DY * u;
  }
  if (t < 49.4) {
    // Held pinned dead against the twin secondary stops (tiny 0.008 damped structural shiver on impact)
    const dt = t - CUE.lockImpact;
    const ring = dt < 0.25 ? Math.sin(dt * 95) * Math.exp(-dt * 18) * 0.014 : 0;
    return MAX_STOP_DY - Math.abs(ring);
  }
  // Releases cleanly down to resting seat before Beat 9 maintenance unlatch test
  return MAX_STOP_DY * (1 - ss(seg(t, 49.4, 50.4)));
}

// Beat 1 self-assembly offset along +Z (starts exploded at t=0.0, glides cleanly into fuselage frame by t=3.8 s)
function assembleZ(t) {
  return 11.5 * (1 - eo(seg(t, CUE.assemble0, CUE.assemble1)));
}

// Primary bolt extraction state per bolt (0 = fully seated, 1 = completely removed & hanging on lanyard)
function boltExtract(idx, t) {
  const stagger = idx * 0.42;
  if (t < CUE.boltsOut0) {
    // Beat 1 hook: Bolt #0 (upper forward) starts pulled back slightly so the empty red bore reads immediately!
    if (idx === 0) return 0.72 * (1 - eo(seg(t, 3.6, 5.2)));
    return 0;
  }
  if (t < CUE.boltsIn0) {
    return ss(seg(t, CUE.boltsOut0 + stagger, CUE.boltsOut0 + stagger + 1.55));
  }
  const inStag = idx * 0.16;
  return 1 - eo(seg(t, CUE.boltsIn0 + inStag, CUE.boltsIn0 + inStag + 0.55));
}

// Secondary retention arm rotation angle around X (0° = LOCKED upright under shear stop; -76° = UNENGAGED, blocker out!)
function secArmAngle(which, t) {
  // Beat 1–4: starts gently unlatched at -42° during anatomy intro, then snaps decisively to 0° LOCKED in Beat 5 (27.2–27.8 s)!
  const initOpen = -deg(44) * (1 - eo(seg(t, CUE.secEngage0, CUE.secEngage1)));
  if (t < CUE.unlatch0) return initOpen;
  // Beat 9: Forward Secondary Lock #1 rotates UNENGAGED (-76°) so its blocker arm sticks out into the cabin!
  if (which === 'fwd') {
    const open9 = eo(seg(t, CUE.unlatch0, CUE.unlatch1));
    const close10 = eo(seg(t, CUE.relock0, CUE.relock1));
    return -deg(76) * open9 * (1 - close10);
  }
  return 0;
}

// Row 26 Interior Cabin Sidewall Z position, Y lift, and 45° section cut openness
function wallState(t) {
  // Beat 1: wall tucked away above so exploded plug self-assembly is 100% clear
  if (t < 5.6) {
    return { y: 68, z: 18, cut: 0, sideCut: false, vis: false };
  }
  // Beat 2 (5.6 -> 12.2): wall drops smoothly into position (5.6 -> 6.15), then 45° hatched section plane sweeps open (6.2 -> 7.8)
  if (t < CUE.wallLift0) {
    const enter = eo(seg(t, 5.6, 6.18));
    const cut = ss(seg(t, CUE.wallCut0, CUE.wallCut1));
    return { y: 0, z: lerp(24, 0, enter), cut, sideCut: false, vis: true };
  }
  // Beats 3–8 (12.2 -> 51.4): wall lifted cleanly out of frame
  if (t < 51.4) {
    const lift = ei(seg(t, CUE.wallLift0, CUE.wallLift1));
    return { y: 68 * lift, z: 18 * lift, cut: 1, sideCut: false, vis: lift < 0.995 };
  }
  // Beat 9 (51.4 -> 59.3): Section-sliced side-profile cabin wall slides in -> PHYSICALLY COLLIDES at 53.000 s & rebounds!
  if (t < CUE.wallClose0) {
    const zContact = 3.45;
    if (t < CUE.wallHit1) {
      const u = ei(seg(t, 51.6, CUE.wallHit1));
      return { y: 0, z: lerp(12.2, zContact, u), cut: 1, sideCut: true, vis: true };
    }
    if (t < 54.6) {
      const u = eo(seg(t, CUE.wallHit1, CUE.wallHit1 + 0.55));
      return { y: 0, z: lerp(zContact, 6.2, u), cut: 1, sideCut: true, vis: true };
    }
    if (t < CUE.wallHit2) {
      const u = ss(seg(t, 54.6, CUE.wallHit2));
      return { y: 0, z: lerp(6.2, zContact, u), cut: 1, sideCut: true, vis: true };
    }
    const u = eo(seg(t, CUE.wallHit2, CUE.wallHit2 + 0.55));
    return { y: 0, z: lerp(zContact, 5.8, u), cut: 1, sideCut: true, vis: true };
  }
  // Beats 10–11 (59.4 -> 70.0): glides flush to Z = 0 with the 45° hatched cutaway already open so locked systems stay in view!
  const seat = eo(seg(t, CUE.wallClose0, CUE.wallClose1));
  return { y: 0, z: lerp(5.8, 0, seat), cut: 1, sideCut: false, vis: true };
}

// ───────────────────────── dye origins & radii ─────────────────────────
const ORIG = {
  loadCenter: new THREE.Vector3(0, -10.8, 2.2),
  hingeFwd:   new THREE.Vector3(-10.6, -20.4, 1.5),
  padMidFwd:  new THREE.Vector3(-12.6, 0.0, 1.4),
  trackFwd:   new THREE.Vector3(-10.6, 20.4, 1.8),
  boltUpFwd:  new THREE.Vector3(-10.6, 20.4, 3.8),
  secFwdPiv:  new THREE.Vector3(-SEC_X, SEC_PIV_Y, SEC_PIV_Z),
  secAftPiv:  new THREE.Vector3( SEC_X, SEC_PIV_Y, SEC_PIV_Z),
};
const DYE_R = {
  load: 30, hinges: 26, pads: 38, tracks: 26, bolts: 48, secFwd: 12, secAft: 12,
};
for (const dz of DYE) {
  if (dyeU[dz.g]) dyeU[dz.g].O.value.copy(ORIG[dz.from]);
}
// Jaw groups share dye origins with their parent secondary device
dyeU.secFwd_jaw.O.value.copy(ORIG.secFwdPiv);
dyeU.secAft_jaw.O.value.copy(ORIG.secAftPiv);

const COL_NEU = new THREE.Color(PAL.neutral);
const COL_PRI = new THREE.Color(PAL.primary);
const COL_CTL = new THREE.Color(PAL.control);
const COL_ACC = new THREE.Color(PAL.accent);

// ───────────────────────── camera choreography (Hermite tracks joined by 1 hard cut at 25.0 s) ─────────────────────────
// K(t, el°, az°, d, x, y, z, ox, oy) — negative ox shifts the 3D subject right so left third holds headlines & subtitles cleanly
const K = (t, el, az, d, x, y, z, ox = 0, oy = 0) => ({ t, el, az, d, x, y, z, ox, oy });
const CAMS = [
  [ // Track A (0.0 -> 25.0 s): Balanced framing keeping bay cleanly above subtitles & inside both margins
    K(0.0,   10,  24,  68, -10.0,  18.5, 4.0,   -80,  22), // Frame 1: tight on missing bolt bore & exploded plug
    K(1.8,   13,  30, 158,   0.0,   0.5, 3.0,   -95,  48), // fast pull-back revealing full exploded assembly gliding in above subs
    K(5.8,   12,  24, 162,   0.0,   0.5, 1.5,  -110,  46), // settled flush
    K(6.8,   13,  26, 166,   0.0,   0.8, 3.5,  -115,  44), // Beat 2: 45° hatched section plane sweeps cabin wall
    K(11.6,  11,  18, 146,   0.0,   1.0, 2.0,  -100,  40), // crane forward through the open cut
    K(13.2,  10,  22, 162,   0.0,   0.0, 1.5,   -75,  48), // Beat 3: outer wall lifted, left clear for 19-rec + right clear for label!
    K(17.8,   9,  16, 158,   0.0,  -1.0, 1.5,   -75,  48),
    K(19.2,  -3, -20, 166,  -3.0,  -1.5, 2.0,   -80,  82), // Beat 4: low diagonal skim cleanly above bottom subtitle
    K(22.4,   4, -14, 168,  -2.0,   1.0, 2.0,   -85,  88), // rising cleanly along all 12 stop pads 100% above bottom subtitle
    K(24.9,  10,  -8, 166,  -1.0,   2.0, 2.5,   -80,  72), // arriving at upper guide tracks & tethered bolts
  ],
  [ // Track B (25.0 -> 70.0 s): Hard cut to symmetrical twin-lock elevation -> explode bolts -> 1/20x dead-stop -> 12/12 -> unobstructed side wall-gap -> 2026 settle
    K(25.0,  11,   6, 164,   0.0,   1.5, 2.5,   -70,  48), // Beat 5: wide symmetrical elevation; both left & right paper margins clean!
    K(30.6,  11,  -6, 162,   0.0,   1.5, 2.5,   -70,  48),
    K(32.2,  13,  30, 164,   0.0,   0.5, 3.0,   -70,  48), // Beat 6: lateral Z extraction angle; all 4 hanging bolts cleanly visible
    K(37.6,  12,  26, 158,  -1.0,   1.0, 3.0,   -70,  48),
    K(38.6,   6,  16,  86,  -9.5,  11.0, 3.0,  -140,  18), // Beat 7: low upward tracking shot climbing toward Forward Secondary Lock #1
    K(40.8,   5,  12,  56, -11.2,  12.8, 3.0,  -185,  12), // tight push-in entering Silence #1 & 1/20x slow motion (left paper 100% clear!)
    K(42.6,   4,  10,  50, -11.3,  13.1, 3.0,  -190,  12), // macro dead-stop impact on accent #E8472A locking jaw!
    K(44.4,   6,  12,  56, -11.0,  12.8, 3.0,  -185,  12),
    K(45.2,  11,   4, 166,   0.0,   0.8, 2.5,   -70,  48), // Beat 8: architectural pull-back proving BOTH locks + all 12 pads engaged
    K(50.2,  11,  -4, 166,   0.0,   0.8, 2.5,   -70,  48),
    K(51.4,  10, -58,  90,  -9.0,   9.6, 6.2,  -185,  24), // Beat 9: sharp FORWARD-SIDE oblique; left paper 100% clear for Wall blocked & Interlock arm!
    K(53.0,   9, -62,  84,  -9.2,   9.8, 6.6,  -190,  24), // unobstructed face-to-face collision of cabin wall rib hitting red-orange interlock arm!
    K(57.2,  10, -58,  88,  -9.0,   9.6, 6.4,  -185,  24),
    K(58.4,  12,  24, 158,  -1.0,   1.5, 3.0,  -145,  44), // Beat 10: smooth orbit back as lock engages, 4 bolts seat, & hatched wall closes flush!
    K(63.2,  14,  22, 160,   0.0,   0.8, 3.0,  -220,  34),
    K(64.8,  15,  20, 166,   0.0,   0.8, 2.5,  -265,  28), // Beat 11: calm wide pull-out; whole cut-open bay settled in right two-thirds
    K(70.0,  15,  18, 168,   0.0,   0.8, 2.5,  -265,  28),
  ],
];

const CAMKEYS = ['el', 'az', 'd', 'x', 'y', 'z', 'ox', 'oy'];
function hermite(keys, t) {
  const n = keys.length;
  let i = 0;
  while (i < n - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1];
  const u = clamp((t - a.t) / (b.t - a.t));
  const h = b.t - a.t;
  const tan = (j, f) => (j === 0 || j === n - 1) ? 0 : (keys[j + 1][f] - keys[j - 1][f]) / (keys[j + 1].t - keys[j - 1].t);
  const u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  const o = {};
  for (const f of CAMKEYS) o[f] = h00 * a[f] + h10 * h * tan(i, f) + h01 * b[f] + h11 * h * tan(i + 1, f);
  return o;
}

function camAt(t) {
  const keys = t < CUE.hardCutLock ? CAMS[0] : CAMS[1];
  const c = hermite(keys, t);
  const el = deg(c.el), az = deg(c.az);
  camera.position.set(
    c.x + c.d * Math.cos(el) * Math.sin(az),
    c.y + c.d * Math.sin(el),
    c.z + c.d * Math.cos(el) * Math.cos(az)
  );
  camera.lookAt(c.x, c.y, c.z);
  camera.setViewOffset(W, H, c.ox, c.oy, W, H);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  lightView.value.copy(LIGHT).transformDirection(camera.matrixWorldInverse);
}

const scr3 = (v3) => {
  const v = v3.clone().project(camera);
  return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H];
};

// Dynamic 3D anchor points for re-projected overlay leaders
const anchors = {
  load:      () => scr3(new THREE.Vector3(5.8, 13.8 + plugG.position.y, 2.2 + plugG.position.z)),
  padFwd:    () => scr3(new THREE.Vector3(-12.6, 3.5 + plugG.position.y, 2.2 + plugG.position.z)),
  secAft:    () => scr3(new THREE.Vector3(SEC_X, SEC_PIV_Y + 1.8 + plugG.position.y, SEC_PIV_Z + 1.2)),
  boltUpAft: () => {
    const bg = boltGroups[1].group;
    const wp = new THREE.Vector3(0, 0, 3.8).applyMatrix4(bg.matrixWorld);
    return scr3(wp);
  },
  secFwdJaw: () => scr3(new THREE.Vector3(-SEC_X, STOP_UNDERSIDE_Y, SEC_PIV_Z + 1.1)),
  secAftJaw: () => scr3(new THREE.Vector3( SEC_X, STOP_UNDERSIDE_Y, SEC_PIV_Z + 1.1)),
  blockerTip: () => {
    const wp = new THREE.Vector3(0, -5.95, 0.55).applyMatrix4(secArms.fwd.matrixWorld);
    return scr3(wp);
  },
};

// Build subtitles array from single-source-of-truth timeline VO
const SUBS = VO.map(v => ({
  id: v.id, t0: v.t, t1: v.subEnd, vEnd: +(v.t + v.dur).toFixed(3), en: v.en,
}));

const post = !NOGL ? makeOutline(renderer, scene, camera, W * PR, H * PR, PAL, parts) : null;
const ov = makeOverlay({ PAL, CUE, SUBS, anchors });

// ───────────────────────── deterministic per-frame renderer ─────────────────────────
const missRingMesh = parts.find(m => m.userData.isMissRing);

function renderFull(t) {
  camAt(t);
  const mt = mechTime(t);

  // 1. Plug position (Beat 1 Z-axis self-assembly + Beat 7–8 Y-axis upward creep dead-stop)
  const az = assembleZ(t);
  const cy = plugCreepY(t);
  plugG.position.set(0, cy, az);

  // 2. Cabin pressure breathing cycle (warm yellow load shoe & upward creep chevrons)
  const breath = t >= CUE.creepStart && t < 49.4
    ? 0.5 + 0.5 * Math.sin(mt * 5.2)
    : 0.35 + 0.25 * Math.sin(mt * 2.4);
  loadShoeG.position.z = -0.35 * breath;
  const arrowPush = t >= CUE.creepStart && t < 49.4 ? 1.15 * (0.4 + 0.6 * breath) : 0.35 * breath;
  for (const ag of loadArrows) ag.position.y = 11.4 + arrowPush;

  // 3. Secondary Retention Arms (Forward & Aft rotary cam-lock jaws + integral sidewall interlock wings)
  secArms.fwd.rotation.x = secArmAngle('fwd', t);
  secArms.aft.rotation.x = secArmAngle('aft', t);

  // 4. All 4 Primary Bolts + Dynamic Catenary Safety Lanyards
  for (let i = 0; i < boltGroups.length; i++) {
    const { spec, group, anchor, lanMesh } = boltGroups[i];
    const ex = boltExtract(i, t);
    // Phase 1 (ex 0 -> 0.55): unscrew straight along +Z out of bore
    // Phase 2 (ex 0.50 -> 1.0): droop downward & slightly inboard-center on curved lanyard (keeping the Y=13.45 jaw seam 100% clear!)
    const pull = seg(ex, 0.0, 0.55);
    const hang = ss(seg(ex, 0.50, 1.0));
    const sway = hang * Math.sin(mt * 2.6 + i * 1.4) * 0.22;
    const shiftX = spec.upper ? -spec.sx * 2.65 * hang : 0;
    const dropY  = spec.upper ? 2.45 * hang : 3.35 * hang;
    const bx = spec.x + shiftX + sway;
    const by = spec.y - dropY;
    const bz = 0.45 + 4.4 * pull - 1.35 * hang;
    group.position.set(bx, by, bz);
    group.rotation.set(deg(54) * hang, 0, pull * TAU * 2.5);

    // Update lanyard catenary cable geometry from permanent jamb eyelet -> bolt head swivel tip
    const tipLocal = new THREE.Vector3(0, 0, 4.68).applyEuler(group.rotation);
    const tipPos = [bx + tipLocal.x, by + tipLocal.y, bz + tipLocal.z];
    const sag = lerp(1.55, 2.15, hang);
    if (!NOGL) {
      lanMesh.geometry.dispose();
      lanMesh.geometry = lanyardGeo(anchor, tipPos, sag, 0.14, 22);
    }
  }

  // 5. Row 26 Interior Cabin Sidewall + World-Space 45° Hatched Section Cut
  const ws = wallState(t);
  wallG.position.set(0, ws.y, ws.z);
  wallG.visible = ws.vis;
  setWallCut(ws.cut, ws.sideCut);

  // 6. Dashed ink disassembly axes (visible during Beat 1 self-assembly and Beat 6 bolt extraction!)
  const showAxes = (t < 4.4) || (t >= 31.2 && t < 38.0);
  axesG.visible = showAxes;

  // 7. Beat 1 Missing-Bolt Accent Ring
  if (missRingMesh) {
    const rVis = t < 4.8;
    missRingMesh.visible = rVis;
    const sc = 1 + 0.06 * Math.sin(t * 7.0);
    missRingMesh.scale.set(sc, sc, 1);
  }

  // 8. Spherical Dye Fronts + Focus Mode + Single Accent (#E8472A) State Machine
  for (const dz of DYE) {
    const u = dyeU[dz.g];
    const k = seg(t, dz.t0, dz.t0 + dz.dur);
    u.R.value = t < dz.t0 ? -1 : (k >= 1 ? 1e3 : DYE_R[dz.g] * eo(k) + 0.15);
  }
  // Jaw dye fronts track their parent secondary device
  for (const [parentG, jawG] of [['secFwd', 'secFwd_jaw'], ['secAft', 'secAft_jaw']]) {
    dyeU[jawG].R.value = dyeU[parentG].R.value;
  }

  // Focus mode (Beats 6–8, t = 35.2 -> 50.2 s): primary green steps back toward neutral so cause (yellow) & effect (locks) dominate!
  const focus = ss(seg(t, CUE.focusOn, CUE.focusOn + 0.7)) * (1 - ss(seg(t, CUE.focusOff, CUE.focusOff + 0.6)));
  for (const g of ['hinges', 'pads', 'tracks', 'bolts']) {
    dyeU[g].colB.value.copy(COL_PRI).lerp(COL_NEU, focus * 0.72);
  }

  // Single Accent (#E8472A) ONLY on the protagonist part at its decisive moment:
  //   - Beats 7–8 (40.8 -> 49.8 s): BOTH secondary locking jaws glow accent red-orange catching upward creep dead!
  //   - Beat 9 (50.8 -> 58.1 s): Forward secondary interlock arm glows accent red-orange rejecting the closing cabin wall!
  const accCreep = ss(seg(t, 40.9, 41.5)) * (1 - ss(seg(t, 49.5, 50.2)));
  const accBlock = ss(seg(t, CUE.unlatch0 + 0.15, CUE.unlatch1)) * (1 - ss(seg(t, CUE.relock0, CUE.relock1)));
  dyeU.secFwd_jaw.colB.value.copy(COL_CTL).lerp(COL_ACC, Math.max(accCreep, accBlock));
  dyeU.secAft_jaw.colB.value.copy(COL_CTL).lerp(COL_ACC, accCreep);

  // Sync world matrices so 3D -> 2D leader projections are exact
  root.updateMatrixWorld(true);
  if (post) post.render();
  ov.update(t);
}

window.DUR = TO - FROM;
window.render = t => renderFull(t + FROM);
window.TEXTS = t => { renderFull(t + FROM); return ov.texts(); };
window.SUBCHECK = () => ov.subcheck();

// ───────────────────────── export canonical EV sound & cue events for mix.py ─────────────────────────
{
  const ev = [];
  const at = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });

  // Beat 1 assembly glides & seating snaps
  at(CUE.assemble0, 'whoosh', { dur: 1.4, pan: 0.1 });
  at(2.20, 'clack', { v: 0.55, pitch: 1.05, pan: -0.25 });
  at(2.90, 'clack', { v: 0.65, pitch: 0.96, pan:  0.25 });
  at(CUE.assemble1, 'seat', { pan: 0.0 });

  // Beat 2 section cut swish
  at(CUE.wallCut0, 'cut', { dur: 1.4, pan: 0.15 });

  // Beat 3 wall lift + 19 NTSB recommendation cadence ticks
  at(CUE.wallLift0, 'whoosh', { dur: 1.1, pan: 0.0 });
  RECS_19.forEach((r, i) => {
    at(CUE.recs0 + i * 0.14, 'rectick', { i, org: r.org, key: r.key, pan: -0.45 + (i / 18) * 0.55 });
  });

  // System dye pings
  for (const dz of DYE) {
    camAt(dz.t0);
    const p = scr3(ORIG[dz.from]);
    at(dz.t0, 'dye', { g: dz.g, sys: dz.sys, pan: +clamp((p[0] / W) * 2 - 1, -0.7, 0.7).toFixed(3) });
  }

  // Beat 5 synchronized twin secondary lock clicks
  at(CUE.secEngage1 - 0.04, 'lock_click', { pan: -0.35, v: 0.85 });
  at(CUE.secEngage1 + 0.03, 'lock_click', { pan:  0.35, v: 0.85 });

  // Beat 6 four primary bolts extracting onto hanging lanyards
  at(CUE.boltsOut0, 'whoosh', { dur: 1.2, pan: 0.0 });
  for (let i = 0; i < 4; i++) {
    const t0 = CUE.boltsOut0 + i * 0.42;
    at(t0 + 0.35, 'bolt_out', { i, pan: i % 2 === 0 ? -0.32 : 0.32 });
    at(t0 + 1.45, 'lanyard_tick', { i, pan: i % 2 === 0 ? -0.32 : 0.32 });
  }

  // Beat 7 pressurization upward-creep ratchet stress ticks -> SILENCE #1 -> DEAD-STOP IMPACT!
  for (let k = 0; k < 7; k++) {
    at(38.15 + k * 0.36, 'creep_tick', { k, pan: -0.15 + (k % 2) * 0.3 });
  }
  at(CUE.silence1a, 'silence_start', { id: 1 });
  at(CUE.lockImpact, 'deadstop', { pan: 0.0 }); // FIRST SOUND AFTER SILENCE #1!

  // Beat 9 unlatch -> SILENCE #2 -> PHYSICAL SIDEWALL COLLISION REJECTION!
  at(CUE.unlatch0 + 0.15, 'unlatch', { pan: -0.25 });
  at(CUE.silence2a, 'silence_start', { id: 2 });
  at(CUE.wallHit1, 'wall_reject', { v: 1.0, pan: 0.10 }); // FIRST SOUND AFTER SILENCE #2!
  at(CUE.wallHit2, 'wall_reject', { v: 0.65, pan: 0.10 });

  // Beat 10 re-engage lock, 4 bolts home, sidewall closes flush
  at(CUE.relock1, 'lock_click', { pan: -0.25, v: 0.95 });
  for (let i = 0; i < 4; i++) {
    at(CUE.boltsIn0 + i * 0.16 + 0.48, 'bolt_in', { i, pan: i % 2 === 0 ? -0.3 : 0.3 });
  }
  at(CUE.wallClose0, 'whoosh', { dur: 1.1, pan: 0.0 });
  at(CUE.wallClose1, 'wall_flush', { pan: 0.0 });

  // Beat 11 verdict chord & title block micro-clicks
  at(CUE.verdict, 'verdict');
  for (const l of ov.cues) at(l.t, 'label', { id: l.id });

  // Subtitles & voice timings
  for (const s of SUBS) {
    at(s.t0, 'sub', { id: s.id, t1: s.t1, vEnd: s.vEnd, en: s.en });
  }

  ev.sort((a, b) => a.t - b.t);
  window.EV = ev
    .filter(e => e.t >= FROM && e.t <= TO)
    .map(e => ({ ...e, t: +(e.t - FROM).toFixed(4) }));
}

document.fonts.ready.then(() => { window.READY = true; });
