// Master Renderer for Episode 3, Scene 8: "One Flight of Physics"
// Radar Sweep Documentary (styles/dark-documentary/STYLE.md)
// 4 bespoke Three.js WebGL2 3D spaces + dual-renderer live scan wipes + EffectComposer bloom & grade + 2D overlay
// Deterministic pure function of time t in [0, 34.50 s] (828 frames @ 24 fps).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

import { W, H, FILM_DUR, T, WIPES, shotAt, buildEvents, rng, clamp, seg, ss, eio, eo, lerp, wob } from './timeline.js';
import { makeUniforms, buildSky, buildTerrainDeck, buildSlipstream } from './shaders.js';
import { buildBoeing737 } from './aircraft.js';
import { buildCabinSpace } from './cabin.js';
import { buildStopPadSpace } from './stoppad.js';
import { buildTitanSpace } from './titan.js';
import { createOverlay } from './overlay.js';

const Q = new URLSearchParams(location.search);
const NOGL = Q.get('nogl') === '1';
const NOSUB = Q.get('nosub') === '1';
const PR = 2;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

window.DUR = FILM_DUR;
window.EV = buildEvents();

const ovCanvas = document.getElementById('ov');
const overlay = createOverlay(ovCanvas, PR, { nosub: NOSUB });

// ================= WebGL2 Scenes & Render Chains (skipped cleanly when ?nogl=1 for readcheck/events) =================
let VA = null, VB = null;
let stage2 = document.getElementById('stage2');
let U = null, extScene = null, sky = null, terrain = null, slip = null, b737 = null;
let CABIN = null, STOPPAD = null, TITAN = null;
let activeCam = null;

function mkChain(elId) {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(PR);
  r.setSize(W, H);
  r.toneMapping = THREE.NoToneMapping;
  document.getElementById(elId).appendChild(r.domElement);

  const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 12000);
  const composer = new EffectComposer(
    r,
    new THREE.WebGLRenderTarget(W * PR, H * PR, { type: THREE.HalfFloatType, samples: 4 })
  );
  composer.setPixelRatio(PR);
  composer.setSize(W, H);

  const pass = new RenderPass(extScene, camera);
  composer.addPass(pass);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.42, 0.48, 0.65));

  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, fade: { value: 1.0 } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */`
      varying vec2 vUv;
      uniform sampler2D tDiffuse;
      uniform float fade;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        vec2 q = vUv - 0.5;
        c *= 1.0 - dot(q, q) * 0.72;
        c = c / (1.0 + c * 0.24);
        c *= fade;
        c += (h(gl_FragCoord.xy) - 0.5) * (1.0 / 255.0);
        gl_FragColor = vec4(max(c, 0.0), 1.0);
      }
    `,
  });
  composer.addPass(grade);
  return { r, camera, composer, pass, grade };
}

if (!NOGL) {
  // Space #2: Exterior Climbing Boeing 737-9 MAX + PDX dusk contours + stars (serves S2 & S4!)
  extScene = new THREE.Scene();
  extScene.background = new THREE.Color(0x000000);
  U = makeUniforms();
  sky = buildSky(extScene, rng);
  terrain = buildTerrainDeck(extScene, U);
  slip = buildSlipstream(extScene, rng);
  b737 = buildBoeing737(extScene, U);

  // Space #1: Cabin Interior Row 26
  CABIN = buildCabinSpace(rng);
  // Space #3: Macro Stop-Pad Creep Chamber
  STOPPAD = buildStopPadSpace();
  // Space #4: Underwater Abyssal Sonar OceanGate Titan (3,346 m)
  TITAN = buildTitanSpace();

  VA = mkChain('stage');
  VB = mkChain('stage2');
}

function sceneOf(shot) {
  if (shot === 'S1') return CABIN.scene;
  if (shot === 'S3') return STOPPAD.scene;
  if (shot === 'S5') return TITAN.scene;
  return extScene; // S2 & S4
}

function shake(t, amp, f = 10) {
  return [amp * wob(t, f, 0.7), amp * wob(t, f * 1.13, 2.9)];
}

function setCam(cam, spec, t) {
  cam.fov = spec.fov;
  cam.position.copy(spec.pos);
  cam.lookAt(spec.look);
  cam.updateProjectionMatrix();
  if (spec.shake) {
    const [a, b] = shake(t, spec.shake, 11);
    cam.rotateY(a);
    cam.rotateX(b);
  }
  cam.updateMatrixWorld();
}

function camSpec(shot, t) {
  switch (shot) {
    case 'S1':
      return CABIN.camAt(t, 0.0, T.c2);

    case 'S2': {
      // Elevated oblique port-side chase ABOVE the port wing looking down-aft onto Row 26 & the separating plug!
      // Keeps fuselage + warm plug 100% unobstructed left-of-center & clear dark sky right for the Altitude Comparator!
      const k = eio(seg(t, T.c2 - 0.25, T.c3 + 0.2));
      const jolt = t >= T.plugClear ? Math.exp(-(t - T.plugClear) * 5.0) * 0.010 : 0;
      const pos = V3(
        -9.2 + 4.4 * k,
         6.8 - 1.2 * k,
        24.8 - 3.4 * k
      );
      const look = V3(
        10.2 - 0.8 * k,  // shifts aircraft cleanly to the left half of 16:9 frame!
        -0.4 + 0.3 * k,
         1.2
      );
      return { pos, look, fov: 37 - 2 * k, shake: 0.0016 + jolt };
    }

    case 'S3':
      return STOPPAD.camAt(t, T.c3, T.c4, T);

    case 'S4': {
      // Forensic Breach Freeze: elevated 3/4 view tucking the breached nose/mid-fuselage + warm plug cleanly
      // into the LEFT-LOWER THIRD (x = 0..690 px), leaving x = 740..1820 px pure unobstructed dark sky for the Thesis!
      const k = seg(t, T.c4, T.c5);
      const e = eo(k);
      const pos = V3(
        -12.5 - 2.0 * e,
          5.6 + 0.8 * e,
         21.5 + 3.2 * e
      );
      const look = V3(
         11.2 + 1.2 * e,
          1.4 + 0.3 * e,
          1.0
      );
      return { pos, look, fov: 36, shake: 0 };
    }

    case 'S5':
      return TITAN.camAt(t, T.c5, FILM_DUR);
  }
}

let lastB737Pts = null;
let lastCreep = null;

function setWorlds(t, shot, cam) {
  // 1. Space #1: Cabin Row 26
  CABIN.u.time.value = t;
  // Active radar plane already slicing across Row 26 on Frame 1 (0.00 -> 1.45 s) so Frame 1 is vividly alive!
  CABIN.u.S.value = lerp(0.55, 4.8, eo(seg(t, 0.0, 1.45)));
  CABIN.u.BI.value = 1.0 - 0.70 * seg(t, 1.20, 2.20);
  const kSeat = t - T.seatPing;
  if (kSeat > 0 && kSeat < 2.2) {
    CABIN.u.pingR.value = 3.2 * (1 - Math.exp(-kSeat / 0.65));
    CABIN.u.pingA.value = 1.5 * Math.exp(-kSeat / 0.75) * seg(kSeat, 0, 0.04);
  } else {
    CABIN.u.pingR.value = 0;
    CABIN.u.pingA.value = 0;
  }

  // 2. Space #2: Exterior Boeing 737-9 MAX (S2 climb release & S4 forensic thesis freeze)
  U.time.value = t;
  terrain.terrainU.scrollX.value = t * 52.0;
  slip.u.off.value.set(-t * 48.0, t * 7.5, 0);

  if (shot === 'S4') {
    // Stark forensic freeze behind the Closing Thesis
    U.S.value = 35.0;
    U.BI.value = 0.0;
    U.RL.value = 0.85;
    U.EST.value = 0.45;
    sky.skyU.duskA.value = 0.22;
    sky.skyU.starA.value = 0.55;
    terrain.terrainU.deckA.value = 0.28;
    slip.u.A.value = 0.14;

    const kPing = t - T.thesisPing;
    if (kPing > 0 && kPing < 3.6) {
      U.pingR.value = 26.0 * (1 - Math.exp(-kPing / 1.05));
      U.pingA.value = 1.45 * Math.exp(-kPing / 1.25) * seg(kPing, 0, 0.05);
    } else {
      U.pingR.value = 0;
      U.pingA.value = 0;
    }

    lastB737Pts = b737.update({
      pitchDeg: 6.5,
      rollDeg: -2.0,
      tearK: 0.74,
      plugVisible: true,
      ghostTrail: 0.95,
      boltAlphas: [0.95, 0.95, 0.95, 0.95],
      boltScale: 0.95,
      ringAlpha: 0.34,
      t,
      camera: cam,
    });
  } else {
    // S2: Climbing 737-9 MAX — plug clears stop pads right at T.plugClear (7.40 s)!
    const sk = eo(seg(t, T.c2 - 0.15, T.c2 + 1.55));
    U.S.value = lerp(-24.0, 30.0, sk);
    U.BI.value = 1.0 - 0.65 * seg(t, T.c2 + 1.25, T.c2 + 2.10);
    U.RL.value = 1.0;
    U.EST.value = 0.95;
    sky.skyU.duskA.value = 0.88;
    sky.skyU.starA.value = 0.90;
    terrain.terrainU.deckA.value = 0.85;
    slip.u.A.value = 0.52;

    const tearK = seg(t, T.plugClear - 0.12, T.plugClear + 1.35);
    const kRel = t - T.plugClear;
    if (kRel > 0 && kRel < 2.8) {
      U.pingR.value = 22.0 * (1 - Math.exp(-kRel / 0.85));
      U.pingA.value = 1.60 * Math.exp(-kRel / 0.95) * seg(kRel, 0, 0.04);
    } else {
      U.pingR.value = 0;
      U.pingA.value = 0;
    }

    lastB737Pts = b737.update({
      pitchDeg: 10.5 + 1.2 * seg(t, T.c2, T.c3),
      rollDeg: -4.5 + 2.0 * seg(t, T.c2, T.c3),
      tearK: eo(tearK) * 0.92,
      plugVisible: true,
      ghostTrail: seg(t, T.plugClear, T.plugClear + 0.35),
      boltAlphas: [1, 1, 1, 1].map((_, i) => seg(t, T.plugClear + 0.05 + i * 0.06, T.plugClear + 0.25 + i * 0.06)),
      boltScale: 1.05,
      ringAlpha: 0.32,
      t,
      camera: cam,
    });
  }

  // 3. Space #3: Macro Stop-Pad Creep Chamber
  lastCreep = STOPPAD.update(t, T);

  // 4. Space #4: Underwater Abyssal Sonar Titan (3,346 m)
  TITAN.update(t, T);
}

function proj(v, cam) {
  if (!cam || !v) return null;
  const p = v.clone().project(cam);
  return [(p.x + 1) * 0.5 * W, (1 - p.y) * 0.5 * H, p.z];
}

function renderView(V, shot, t) {
  const spec = camSpec(shot, t);
  setCam(V.camera, spec, t);
  setWorlds(t, shot, V.camera);

  U.camPos.value.copy(V.camera.position);
  CABIN.u.camPos.value.copy(V.camera.position);
  STOPPAD.u.camPos.value.copy(V.camera.position);
  TITAN.u.camPos.value.copy(V.camera.position);
  sky.skyMesh.position.copy(V.camera.position);
  sky.starPts.position.copy(V.camera.position);
  slip.u.center.value.copy(V.camera.position);

  V.grade.uniforms.fade.value = shot === 'S4' ? 0.68 : (shot === 'S5' ? 1.0 - 0.18 * seg(t, T.fadeOut, FILM_DUR) : 1.0);
  V.pass.scene = sceneOf(shot);
  V.composer.render();
}

function computeCreepNoGL(t) {
  const p1 = seg(t, T.creepStart, T.pause1Start);
  const p3 = seg(t, T.pause1End, T.padRelease);
  const dy = 0.70 * p1 + 0.095 * p3;
  const flights = t < T.creepStart ? 1 : t < T.pause1Start ? Math.min(153, Math.round(1 + 152 * p1)) : t < T.padRelease ? 153 : 154;
  return { overlap: clamp(1 - dy / 0.78), flights, released: t >= T.padRelease };
}

function renderFilm(t) {
  const shot = shotAt(t).id;

  if (NOGL) {
    overlay.draw(t, shot, {}, computeCreepNoGL(t), -1);
    return;
  }

  const wipe = WIPES.find(w => t >= w.t - w.d / 2 && t < w.t + w.d / 2);
  let wipeX = -1;

  if (wipe) {
    const before = shotAt(wipe.t - 0.001).id;
    const after = shotAt(wipe.t + 0.001).id;
    renderView(VB, before, t);
    renderView(VA, after, t);
    activeCam = VA.camera;
    const x = eio(seg(t, wipe.t - wipe.d / 2, wipe.t + wipe.d / 2)) * W;
    stage2.style.display = 'block';
    stage2.style.clipPath = `inset(0 0 0 ${x.toFixed(1)}px)`;
    wipeX = x;
  } else {
    renderView(VA, shot, t);
    activeCam = VA.camera;
    stage2.style.display = 'none';
  }

  // Project live 3D anchors into 2D screen space (one world -> screen function!)
  const pts = {};
  if (shot === 'S1') {
    pts.seat26A = proj(CABIN.seat26APt, activeCam);
    pts.breach = proj(CABIN.breachPt, activeCam);
  } else if (shot === 'S2' && lastB737Pts) {
    pts.plug = proj(lastB737Pts.plugWorld, activeCam);
    pts.breach = proj(lastB737Pts.breachWorld, activeCam);
  } else if (shot === 'S3') {
    pts.lip = proj(STOPPAD.lipPt, activeCam);
    pts.fit = proj(STOPPAD.fitPt(), activeCam);
  } else if (shot === 'S5') {
    TITAN.titan.updateMatrixWorld(true);
    pts.titanDelam = proj(TITAN.delamWorldPt(), activeCam);
    pts.titanNose = proj(TITAN.noseWorldPt(), activeCam);
  }

  overlay.draw(t, shot, pts, lastCreep, wipeX);
}

window.render = renderFilm;
window.TEXTS = () => overlay.getTexts();

await Promise.all([
  document.fonts.load('200 64px "Plex"', '153 FLIGHTS OF LUCK.'),
  document.fonts.load('300 29px "Plex"', 'Two strokes of pure luck'),
  document.fonts.load('300 15px "JBM"', 'NTSB AIR-25-04 (DCA24MA063)'),
]).catch(() => {});

window.render(0);
window.READY = true;
