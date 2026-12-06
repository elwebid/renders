// Master Renderer for Episode 4, Scene 8: "The Warning on Dive 80"
// Radar Sweep Documentary (styles/dark-documentary/STYLE.md)
//   - 3 bespoke Three.js WebGL2 spaces:
//       Space #1: Abyssal OceanGate Titan (Dive 80 loud bang + Dive 80->88 margin collapse & implosion echo)
//       Space #2: Macro 5-Layer Carbon-Fiber Wall + Bonded Resistive Strain-Gauge Array
//       Space #4: Four Closed Reports Side-by-Side Survey Gallery (Bayesian, Dali, Flight 1282, Titan)
//   - Dual-renderer live scan wipes, EffectComposer bloom + grade pass, deterministic render(t)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

import { W, H, FILM_DUR, BEAT, T, WIPES, shotAt, buildEvents, rng, clamp, seg, ss, eo, eio, lerp, wob } from './timeline.js';
import { makeUniforms, buildAbyssEnvironment } from './shaders.js';
import { buildTitan } from './titan.js';
import { buildStrainGaugeSpace } from './straingauge.js';
import { buildFourCasesSpace } from './fourcases.js';
import { createOverlay } from './overlay.js';

const Q = new URLSearchParams(location.search);
const PR = Number(Q.get('pr') || 1);
const NOGL = Q.get('nogl') === '1';
const NOSUB = Q.get('nosub') === '1';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

window.DUR = FILM_DUR;
window.EV = buildEvents();

const ovCanvas = document.getElementById('ov');
const overlay = createOverlay(ovCanvas, 2, { nosub: NOSUB });

let VA = null, VB = null;
let stage2 = document.getElementById('stage2');
let U = null, abyssScene = null, ABYSS = null, TITAN = null;
let GAUGE = null, FOUR = null;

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
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W * 0.5, H * 0.5), 0.24, 0.36, 0.84));

  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, exposure: { value: 1.15 } },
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
  GAUGE = buildStrainGaugeSpace();
  FOUR = buildFourCasesSpace();

  VA = mkChain('stage');
  VB = mkChain('stage2');
}

// ================= 5 Distinct Camera Moves Across 5 Shots =================
function camSpec(shotId, t) {
  switch (shotId) {
    case 'S1': {
      // Slow forward descent push + micro shock jolt on "loud bang on Dive 80"
      const k = ss(seg(t, 0.0, T.c2));
      const shock = t >= T.bang ? Math.exp(-(t - T.bang) * 4.5) : 0.0;
      return {
        pos: V3(lerp(-3.75, -3.15, k), lerp(0.84, 0.68, k), lerp(6.75, 5.95, k)),
        look: V3(lerp(0.16, 0.14, k), lerp(-0.16, -0.10, k), 0.0),
        fov: lerp(37.5, 36.0, k),
        shake: 0.0005 + 0.011 * shock,
      };
    }
    case 'S2':
      return GAUGE.camAt(t, T.c2, T.c3);
    case 'S3': {
      // Handheld close-up with rising pressure tremor + implosion shock
      const kPress = seg(t, T.c3, T.zero);
      const shock = t >= T.zero ? Math.exp(-(t - T.zero) * 3.5) : 0.0;
      const pull = eo(seg(t, T.zero, T.c4));
      return {
        pos: V3(lerp(-1.95, -2.35, pull), lerp(0.40, 0.50, pull), lerp(4.55, 5.10, pull)),
        look: V3(lerp(0.45, 0.35, pull), lerp(-0.14, -0.10, pull), 0.0),
        fov: lerp(40.0, 41.5, pull),
        shake: 0.0014 + 0.0036 * kPress + 0.018 * shock,
      };
    }
    case 'S4': {
      // Deliberate slow pull-back and subtle rise pushing implosion echo into lower-left quadrant!
      const k = ss(seg(t, T.c4, T.c5));
      return {
        pos: V3(lerp(-2.55, -3.05, k), lerp(0.75, 1.10, k), lerp(6.0, 6.8, k)),
        look: V3(lerp(2.25, 2.55, k), lerp(0.85, 0.98, k), 0.0),
        fov: 40.0,
        shake: 0.0,
      };
    }
    case 'S5':
      return FOUR.camAt(t, T.c5, FILM_DUR);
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
  U.D.value.set(0.92, -0.34, 0.16).normalize();
  U.SP.value = -1e5;

  const isImploded = (shotId === 'S3' && t >= T.zero) || shotId === 'S4';
  const descentSpeed = isImploded ? 0.14 : 1.05;
  const scrollY = t * descentSpeed;
  ABYSS.strataU.scrollY.value = scrollY;
  ABYSS.snowU.scrollY.value = scrollY * 1.30;
  ABYSS.deckU.scrollZ.value = t * 1.3;
  ABYSS.deckU.deckA.value = shotId === 'S4' ? 0.25 : isImploded ? 0.38 : 0.90;
  ABYSS.strataU.strataA.value = shotId === 'S4' ? 0.16 : isImploded ? 0.24 : 0.60;
  ABYSS.snowU.snowA.value = shotId === 'S4' ? 0.28 : isImploded ? 0.35 : 0.85;

  let delamK = 0.20;
  let shockK = 0.0;
  let pressK = 0.0;
  let buckleK = 0.0;
  let solidVisible = true;

  if (shotId === 'S1') {
    const b = t / BEAT;
    const k = Math.floor(b), f = b - k;
    const surged = 0.52 * b + 0.48 * (k + eo(clamp(f / 0.72)));
    U.S.value = -1.35 + surged * 0.95;
    U.BI.value = 0.95 - 0.30 * seg(t, 2.5, T.bang);
    if (t >= T.bang) {
      const kb = seg(t, T.bang, T.c2);
      delamK = lerp(0.25, 0.98, eo(seg(t, T.bang, T.bang + 0.45)));
      shockK = kb;
      U.BI.value = Math.max(U.BI.value, 1.25 * (1 - kb));
    }
  } else if (shotId === 'S3') {
    U.D.value.set(1.0, 0.0, 0.0).normalize();
    U.S.value = lerp(-2.4, 3.6, eo(seg(t, T.c3, T.zero)));
    U.BI.value = 0.95 * (1 - 0.6 * seg(t, T.zero, T.c4));
    delamK = lerp(0.60, 1.15, seg(t, T.c3, T.zero));
    pressK = eo(seg(t, T.c3 + 0.20, T.zero));
    if (t >= T.zero) {
      buckleK = eo(seg(t, T.zero, T.zero + 0.85));
      solidVisible = t < T.zero + 0.05;
      U.EST.value = 0.45;
    }
  } else if (shotId === 'S4') {
    U.D.value.set(1.0, 0.0, 0.0).normalize();
    U.S.value = 4.0;
    U.BI.value = 0.25;
    buckleK = 1.0;
    solidVisible = false;
    U.EST.value = 0.35;
  }

  U.pingR.value = 0.0;
  U.pingA.value = 0.0;
  const pings = [
    [0.00,           0.85, 1.05, 4.6, 0.35],
    [T.bang,         1.55, 1.15, 7.6, 0.0],
    [T.zero,         1.65, 1.20, 8.0, 0.0],
    [T.thesisPing,   1.05, 1.40, 7.0, 0.0],
  ];
  for (const [tp, amp, tau, maxR, pre] of pings) {
    const dt = t - tp + pre;
    if (dt >= 0 && dt < 4.5) {
      U.pingR.value = maxR * (1 - Math.exp(-dt / tau));
      U.pingA.value = Math.exp(-dt / (tau * 1.1)) * amp * seg(dt, 0, 0.05);
    }
  }

  const pts = TITAN.update({
    t,
    pitchDeg: -7.0,
    yawDeg: 20.0,
    delamK,
    shockK,
    cutawayVisible: true,
    pressK,
    buckleK,
    solidVisible,
  });
  U.pingOrigin.value.copy(pts.crackWorld);
  return pts;
}

function renderChain(chain, shotId, t) {
  const spec = camSpec(shotId, t);
  setCam(chain.camera, spec, t);

  if (shotId === 'S2') {
    GAUGE.update(t, T);
    GAUGE.u.camPos.value.copy(chain.camera.position);
    chain.renderPass.scene = GAUGE.scene;
    chain.grade.uniforms.exposure.value = 1.16;
    chain.composer.render();
    return {
      cam: chain.camera,
      gauge: proj(GAUGE.gaugeWorldPt(), chain.camera),
      crack: proj(GAUGE.crackWorldPt(), chain.camera),
    };
  }

  if (shotId === 'S5') {
    const fPts = FOUR.update(t, T);
    FOUR.u.camPos.value.copy(chain.camera.position);
    for (const bu of FOUR.bayUniforms) bu.camPos.value.copy(chain.camera.position);
    chain.renderPass.scene = FOUR.scene;
    chain.grade.uniforms.exposure.value = 1.18;
    chain.composer.render();
    return {
      cam: chain.camera,
      bayCenters: fPts.bayCenters.map(v => proj(v, chain.camera)),
      bayBaseCenters: fPts.bayBaseCenters.map(v => proj(v, chain.camera)),
      bayFrontRims: fPts.bayFrontRims.map(v => proj(v, chain.camera)),
      faults: fPts.faultWorlds.map(v => proj(v, chain.camera)),
      railLefts: fPts.railLefts.map(v => proj(v, chain.camera)),
    };
  }

  const pts = setSpace1(t, shotId);
  U.camPos.value.copy(chain.camera.position);
  ABYSS.dome.position.copy(chain.camera.position);
  chain.renderPass.scene = abyssScene;
  chain.grade.uniforms.exposure.value = shotId === 'S4' ? 1.08 : 1.15;
  chain.composer.render();

  return {
    cam: chain.camera,
    crack: proj(pts.crackWorld, chain.camera),
    hull: proj(pts.hullCenter, chain.camera),
  };
}

// ================= Deterministic render(t) =================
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
  document.fonts.load('200 54px "Plex"', 'THE WARNING HAPPENED ON DIVE 80. THE DATA WAS MISREAD.'),
  document.fonts.load('300 29px "Plex"', "Titan wasn't an ocean mystery."),
  document.fonts.load('300 15px "JBM"', 'Sources: NTSB MIR-25-36 USCG MBI CG1788361'),
]).catch(() => {});

window.render(0);
window.READY = true;
