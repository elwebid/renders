// Master Renderer for Episode 4, Scene 1 ("Eight Dives Earlier")
// Radar Sweep Documentary (styles/dark-documentary/STYLE.md):
//   - 3 bespoke Three.js WebGL2 spaces:
//       Space #1: OceanGate Titan (6.7 m submersible, 5-layer cutaway, ballast release, 4,800 psi implosion)
//       Space #2: Isolated unbranded 3D wireless gamepad forensic turntable
//       Space #3: Macro 3D 5-layer carbon-fiber wall specimen with CT sweep & radial separation
//   - Dual-renderer live scan wipes, EffectComposer bloom + grade pass, deterministic render(t)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

import { DUR, BEAT, T, SHOTS, WIPES, VO, shotAt, clamp, seg, ss, eo, eio, lerp } from './timeline.js';
import { makeUniforms, buildAbyssEnvironment } from './shaders.js';
import { buildTitan } from './titan.js';
import { buildControllerSpace } from './controller.js';
import { buildLaminateSpace } from './laminate.js';
import { createOverlay } from './overlay.js';

const W = 1920, H = 1080;
const Q = new URLSearchParams(location.search);
const PR = Number(Q.get('pr') || 1);
const NOGL = Q.get('nogl') === '1';
const NOSUB = Q.get('nosub') === '1';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const wob = (t, f, s) => Math.sin(t * f + s) * 0.6 + Math.sin(t * f * 2.31 + s * 1.7) * 0.3 + Math.sin(t * f * 4.7 + s * 0.3) * 0.1;

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let VA = null, VB = null;
let stage2 = document.getElementById('stage2');
let U = null, abyssScene = null, ABYSS = null, TITAN = null;
let PAD = null, LAMINATE = null;

function mkChain(elId) {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  r.setPixelRatio(PR);
  r.setSize(W, H);
  r.toneMapping = THREE.NoToneMapping;
  document.getElementById(elId).appendChild(r.domElement);

  const camera = new THREE.PerspectiveCamera(37, W / H, 0.1, 1000);
  const composer = new EffectComposer(
    r,
    new THREE.WebGLRenderTarget(W * PR, H * PR, { type: THREE.HalfFloatType, samples: 4 })
  );
  composer.setPixelRatio(PR);
  composer.setSize(W, H);
  const renderPass = new RenderPass(abyssScene, camera);
  composer.addPass(renderPass);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W * 0.5, H * 0.5), 0.22, 0.34, 0.86));

  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, exposure: { value: 1.14 } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */`
      varying vec2 vUv;
      uniform sampler2D tDiffuse;
      uniform float exposure;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec3 c = texture2D(tDiffuse, vUv).rgb * exposure;
        vec2 q = vUv - 0.5;
        c *= 1.0 - dot(q, q) * 0.62;
        c = c / (1.0 + c * 0.24);
        c += (h(gl_FragCoord.xy) - 0.5) * (1.0 / 255.0);
        gl_FragColor = vec4(max(c, 0.0), 1.0);
      }
    `,
  });
  composer.addPass(grade);
  return { r, camera, composer, renderPass, grade };
}

if (!NOGL) {
  abyssScene = new THREE.Scene();
  abyssScene.background = new THREE.Color(0x010306);
  U = makeUniforms();
  ABYSS = buildAbyssEnvironment(abyssScene, U, rng);
  TITAN = buildTitan(abyssScene, U);
  PAD = buildControllerSpace();
  LAMINATE = buildLaminateSpace();

  VA = mkChain('stage');
  VB = mkChain('stage2');
}

const overlay = createOverlay(document.getElementById('ov'), { nosub: NOSUB });

// ================= 6 Distinct Camera Moves Across 6 Shots =================
function camSpec(shotId, t) {
  switch (shotId) {
    case 'S1': {
      // Shot 1 (0.00 -> 3.64 s): Frame 1 IN MOTION matching thumbnail — 3/4 forward-port abyssal descent dolly
      const k = ss(seg(t, 0.0, T.s2));
      return {
        pos: V3(lerp(-3.85, -3.40, k), lerp(0.88, 0.72, k), lerp(6.85, 6.25, k)),
        look: V3(lerp(0.18, 0.22, k), lerp(-0.18, -0.14, k), 0.0),
        fov: lerp(37.5, 36.2, k),
        shake: 0.0005,
      };
    }
    case 'S2': {
      // Shot 2 (3.64 -> 9.20 s): Elevated side tracking orbit around forward carbon wall (Dive 88 -> Dive 80)
      const k = ss(seg(t, T.s2, T.s3));
      const ang = lerp(-0.48, 0.34, k);
      const rad = lerp(6.95, 6.45, k);
      return {
        pos: V3(Math.sin(ang) * rad - 0.15, lerp(1.15, 0.75, k), Math.cos(ang) * rad),
        look: V3(0.05, -0.08, 0.0),
        fov: 37,
        shake: 0.0004,
      };
    }
    case 'S3': {
      // Shot 3 (9.20 -> 17.00 s): Low upward under-skid chase looking past drop-weights & thrusters to mast
      const k = ss(seg(t, T.s3, T.s4));
      return {
        pos: V3(lerp(-2.75, -1.95, k), lerp(-2.35, -1.95, k), lerp(5.75, 5.35, k)),
        look: V3(lerp(0.28, 0.48, k), lerp(-0.55, -0.35, k), 0.0),
        fov: lerp(41.5, 40.0, k),
        shake: 0.0009,
      };
    }
    case 'S4': {
      // Shot 4 (17.00 -> 27.80 s): Tight handheld hydrostatic compression close-up -> decelerated implosion hush
      const kPress = seg(t, T.s4, T.implode);
      const shock = t >= T.implode ? Math.exp(-(t - T.implode) * 3.2) : 0;
      const pull = eo(seg(t, T.implode, T.s5));
      const hush = seg(t, T.hush1_0, T.hush1_1);
      return {
        pos: V3(lerp(-1.90, -2.40, pull), lerp(0.38, 0.52, pull), lerp(4.45, 5.15, pull)),
        look: V3(lerp(0.28, 0.15, pull), lerp(0.12, 0.0, pull), 0.0),
        fov: lerp(40.5, 42, pull),
        shake: (0.0018 + 0.0038 * kPress + 0.020 * shock) * (1 - 0.85 * hush),
      };
    }
    case 'S5':
      return PAD.camAt(t, T.s5, T.s6);
    case 'S6':
      return LAMINATE.camAt(t, T.s6, DUR, T);
  }
}

function setCam(cam, spec, t) {
  cam.fov = spec.fov;
  cam.position.copy(spec.pos);
  cam.lookAt(spec.look);
  cam.updateProjectionMatrix();
  if (spec.shake) {
    cam.rotateY(spec.shake * wob(t, 12.5, 0.7));
    cam.rotateX(spec.shake * wob(t, 14.1, 2.3));
  }
  cam.updateMatrixWorld();
}

function proj(v, cam) {
  if (!cam || !v) return null;
  const p = v.clone().project(cam);
  return [(p.x + 1) * 0.5 * W, (1 - p.y) * 0.5 * H, p.z];
}

function setSpace1(t, shotId) {
  U.time.value = t;
  U.RL.value = 1.0;
  U.EST.value = 1.0;
  U.pulseA.value = 0.0;
  U.SCAN_DIR.value = 1.0;
  U.D.value.set(0.28, -0.94, 0.18).normalize();
  U.SP.value = 1e4;

  // Continuous downward abyssal descent scroll (upward contours & marine snow)
  const descentSpeed = shotId === 'S4' && t >= T.implode ? 0.18 : 1.15;
  const scrollY = t * descentSpeed;
  ABYSS.strataU.scrollY.value = scrollY;
  ABYSS.snowU.scrollY.value = scrollY * 1.35;
  ABYSS.deckU.scrollZ.value = t * 1.4;
  // Hide horizontal bottom contour deck in S3 under-skid upward view so camera looks straight into clean water!
  ABYSS.deckU.deckA.value = shotId === 'S3' ? 0.12 : shotId === 'S4' ? (t >= T.implode ? 0.35 : 0.45) : 0.92;
  ABYSS.strataU.strataA.value = shotId === 'S4' && t >= T.implode ? 0.20 : 0.60;
  ABYSS.snowU.snowA.value = shotId === 'S4' && t >= T.implode ? 0.30 : 0.85;

  let pitchDeg = -7.5;
  let yawDeg = 20.6;
  let delamK = 0.92;
  let cutawayVisible = true;
  let dropK = 0.0;
  let dropWarm = false;
  let uplinkPhase = 0.0;
  let uplinkA = 0.0;
  let pressK = 0.0;
  let buckleK = 0.0;
  let solidVisible = true;

  if (shotId === 'S1') {
    // Frame 1 (t=0.00): crisp forward-collar sonar sweep + blazing glowing crimson 5-layer cutaway crack
    if (t < T.rewind0) {
      U.D.value.set(0.96, -0.24, 0.14).normalize();
      const b = t / BEAT;
      const k = Math.floor(b), f = b - k;
      const surged = 0.52 * b + 0.48 * (k + eo(clamp(f / 0.72)));
      U.S.value = -1.25 + surged * 1.15;
      U.BI.value = 0.90 - 0.30 * seg(t, 2.2, T.rewind0);
      delamK = 0.96 + 0.08 * Math.sin(t * 4.5);
    } else {
      // Exact 0.600 s pause: reverse sonar scan rewrites time Dive 88 -> Dive 80
      U.D.value.set(1.0, 0.12, 0.0).normalize();
      U.SCAN_DIR.value = -1.0;
      const rw = eo(seg(t, T.rewind0, T.rewind1));
      U.S.value = lerp(-2.6, 3.2, rw);
      U.BI.value = 1.45;
      delamK = lerp(0.95, 0.38, rw);
    }
  } else if (shotId === 'S2') {
    U.D.value.set(1.0, 0.15, 0.0).normalize();
    U.S.value = lerp(-2.6, 3.8, eo(seg(t, T.s2, T.s2 + 2.2)));
    U.BI.value = 0.95 - 0.55 * seg(t, T.s2 + 1.8, T.s3);
    U.pulsePhase.value = (t - T.s2) * 1.9;
    U.pulseA.value = 0.85 * seg(t, T.s2 + 0.15, T.s2 + 0.65);
    delamK = 0.42 + 0.12 * Math.sin(t * 3.5);
  } else if (shotId === 'S3') {
    U.D.value.set(0.25, 0.95, 0.15).normalize();
    U.S.value = lerp(-2.4, 3.2, eo(seg(t, T.s3, T.s3 + 2.8)));
    U.BI.value = 1.0 - 0.55 * seg(t, T.s3 + 2.2, T.dropWts);
    delamK = 0.55;
    dropWarm = t >= T.s3 + 1.5;
    dropK = eo(seg(t, T.dropWts, T.s4 + 0.2));
    uplinkA = seg(t, T.dropWts - 0.15, T.dropWts + 0.15);
    uplinkPhase = Math.max(0, (t - T.dropWts + 0.15) * 0.85);
  } else if (shotId === 'S4') {
    U.D.value.set(1.0, 0.0, 0.0).normalize();
    U.S.value = lerp(-2.5, 3.5, eo(seg(t, T.s4, T.pingLost)));
    U.BI.value = 0.95 * (1 - 0.6 * seg(t, T.implode, T.hush1_0));
    delamK = lerp(0.65, 1.15, seg(t, T.s4, T.implode));
    pressK = eo(seg(t, T.s4 + 0.25, T.implode));
    if (t >= T.implode) {
      buckleK = eo(seg(t, T.implode, T.implode + 0.95));
      solidVisible = t < T.implode + 0.06;
      U.EST.value = 0.45;
    }
  }

  // Radial sonar pings in Space #1
  U.pingR.value = 0.0;
  U.pingA.value = 0.0;
  const pings = [
    [0.00,      0.85, 1.1, 4.8, 0.35], // Frame 1 active acoustic ring!
    [T.dropWts, 1.15, 1.0, 5.8, 0.0],  // Ballast drop / uplink pulse
    [T.implode, 1.75, 1.3, 8.2, 0.0],  // Hydrostatic implosion shock ping
  ];
  for (const [tp, amp, tau, maxR, pre] of pings) {
    const dt = t - tp + pre;
    if (dt >= 0 && dt < 4.5) {
      U.pingR.value = maxR * (1 - Math.exp(-dt / tau));
      U.pingA.value = Math.exp(-dt / (tau * 1.1)) * amp * seg(dt, 0, 0.05);
    }
  }

  const pts = TITAN.update({
    t, pitchDeg, yawDeg, delamK, cutawayVisible, dropK, dropWarm, uplinkPhase, uplinkA, pressK, buckleK, solidVisible,
  });
  U.pingOrigin.value.copy(shotId === 'S3' ? pts.mastWorld : pts.crackWorld);
  return pts;
}

function renderChain(chain, shotId, t) {
  const spec = camSpec(shotId, t);
  setCam(chain.camera, spec, t);

  if (shotId === 'S5') {
    PAD.update(t, T);
    PAD.u.camPos.value.copy(chain.camera.position);
    chain.renderPass.scene = PAD.scene;
    chain.grade.uniforms.exposure.value = 1.18;
    chain.composer.render();
    return { cam: chain.camera };
  }

  if (shotId === 'S6') {
    LAMINATE.update(t, T);
    LAMINATE.u.camPos.value.copy(chain.camera.position);
    chain.renderPass.scene = LAMINATE.scene;
    chain.grade.uniforms.exposure.value = 1.16;
    chain.composer.render();
    return {
      cam: chain.camera,
      layers: [0, 1, 2, 3, 4].map(i => proj(LAMINATE.layerWorldPt(i), chain.camera)),
      crack: proj(LAMINATE.crackWorldPt(), chain.camera),
    };
  }

  const pts = setSpace1(t, shotId);
  U.camPos.value.copy(chain.camera.position);
  ABYSS.dome.position.copy(chain.camera.position);
  chain.renderPass.scene = abyssScene;
  chain.grade.uniforms.exposure.value = shotId === 'S4' ? 1.18 : 1.14;
  chain.composer.render();

  return {
    cam: chain.camera,
    crack: proj(pts.crackWorld, chain.camera),
    mast: proj(pts.mastWorld, chain.camera),
    ballast: proj(pts.ballastWorld, chain.camera),
    hull: proj(pts.hullCenter, chain.camera),
  };
}

// ================= Export Timeline & Foley Events for mix.py =================
{
  const EV = [];
  for (let k = 0; k < 5; k++) {
    EV.push({ t: +(0.04 + k * BEAT).toFixed(3), type: 'ping', k, pan: +(-0.45 + 0.90 * (k / 4)).toFixed(2) });
  }
  EV.push({ t: 0.00, type: 'coldopen' });
  EV.push({ t: T.rewind0, type: 'rewind', d: +(T.rewind1 - T.rewind0).toFixed(3) });
  EV.push({ t: T.diveCount0, type: 'dive_ticks', d: +(T.diveCount1 - T.diveCount0).toFixed(3) });
  for (const w of WIPES) EV.push({ t: w.t, type: 'wipe', d: w.d });
  EV.push({ t: T.dropWts, type: 'drop_weights' });
  for (let i = 0; i < 6; i++) {
    EV.push({ t: +(lerp(T.cd0, T.cd1, i / 5)).toFixed(3), type: 'countdown_tick', k: i });
  }
  EV.push({ t: T.pingLost, type: 'ping_lost' });
  EV.push({ t: T.implode, type: 'implode' });
  EV.push({ t: T.s5, type: 'controller_cut' });
  EV.push({ t: T.dismiss, type: 'dismiss' });
  EV.push({ t: T.ctSweep0, type: 'ct_scan', d: +(T.ctSweep1 - T.ctSweep0).toFixed(3) });
  for (let i = 0; i < 5; i++) {
    EV.push({ t: +(T.s6 + 1.25 + i * 0.22).toFixed(3), type: 'layer_pip', k: i });
  }
  EV.push({ t: T.delamOpen, type: 'delam_open' });
  EV.push({ t: T.finalPing, type: 'final_ping' });
  for (const v of VO) EV.push({ t: v.t, type: 'vo', id: v.id, dur: v.dur, text: v.text });
  window.EV = EV;
}

window.DUR = DUR;

// ================= Main Deterministic render(t) =================
window.render = t => {
  const shot = shotAt(t).id;

  if (NOGL) {
    overlay.draw(t, shot, {}, -1);
    return;
  }

  const wipe = WIPES.find(w => t >= w.t - w.d * 0.5 && t < w.t + w.d * 0.5);
  let pts = {};
  let wipeX = -1;

  if (wipe) {
    const before = shotAt(wipe.t - 0.001).id;
    const after = shotAt(wipe.t + 0.001).id;
    const ptsBefore = renderChain(VB, before, t);
    const ptsAfter = renderChain(VA, after, t);
    pts = shot === before ? ptsBefore : ptsAfter;
    const x = eio(seg(t, wipe.t - wipe.d * 0.5, wipe.t + wipe.d * 0.5)) * W;
    stage2.style.display = 'block';
    stage2.style.clipPath = `inset(0 0 0 ${x.toFixed(1)}px)`;
    wipeX = x;
  } else {
    pts = renderChain(VA, shot, t);
    stage2.style.display = 'none';
  }

  overlay.draw(t, shot, pts, wipeX);
};

window.TEXTS = () => overlay.getTexts();

await Promise.all([
  document.fonts.load('200 60px "Plex"', 'Eight Dives Earlier 10,978 FT'),
  document.fonts.load('300 28px "Plex"', 'The OceanGate Titan'),
  document.fonts.load('300 15px "JBM"', 'FORENSIC RECONSTRUCTION NTSB MIR-25-36'),
]).catch(() => {});

window.render(0);
window.READY = true;
