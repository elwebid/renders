// Episode 3, Scene 1 ("Four Missing Bolts") — Radar Sweep Documentary (three.js WebGL2)
// Deterministic render(t) driving two 3D spaces:
//   Space #1: High-detail climbing Boeing 737-9 MAX over radar-contoured Portland dusk ridges & starfield
//   Space #2: 3D Boeing 737 Cabin Interior Cutaway (Rows 24-28) isolating empty Seat 26A beside Row 26 breach
// Live two-renderer scan wipes, analytic scan beams, reverse scan-rewrites-time, motion-echoes, radial pings.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

import { DUR, BPM, BEAT, T, SHOTS, WIPES, VO, shotAt } from './timeline.js';
import { makeUniforms, buildSky, buildTerrainDeck, buildSlipstream } from './shaders.js';
import { buildBoeing737 } from './aircraft.js';
import { buildCabinSpace } from './cabin.js';
import { createOverlay } from './overlay.js';

const W = 1920, H = 1080;
const Q = new URLSearchParams(location.search);
// PR=1 with 4x MSAA WebGL2 RenderTarget + fwidth lineAA keeps edges razor sharp while running ~6-10x faster on SwiftShader!
const PR = Number(Q.get('pr') || 1);
const NOGL = Q.get('nogl') === '1'; // fast 2D layout/readcheck mode: updates 3D transforms & cameras identically, skips WebGL draw

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = x => x * x * (3 - 2 * x);
const eio = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eo = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, k) => a + (b - a) * k;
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

// ================= Renderers & Post-Processing (Dual View for Live Scan Wipes) =================
function mkRenderer(elId) {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  r.setPixelRatio(PR);
  r.setSize(W, H);
  r.toneMapping = THREE.NoToneMapping;
  document.getElementById(elId).appendChild(r.domElement);
  return r;
}

const rendererA = mkRenderer('stage');
const rendererB = mkRenderer('stage2');
const stage2 = document.getElementById('stage2');

// Space #1: Exterior Climbing Boeing 737-9 MAX + Portland Dusk Sky + Contoured Terrain + Slipstream
const extScene = new THREE.Scene();
extScene.background = new THREE.Color(0x000000);
const U = makeUniforms();
const SKY = buildSky(extScene, rng);
const TERRAIN = buildTerrainDeck(extScene, U);
const SLIP = buildSlipstream(extScene, rng);
const PLANE = buildBoeing737(extScene, U);

// Space #2: Interior 3D Cabin Cutaway (Rows 24-28, Seat 26A)
const CABIN = buildCabinSpace(rng);

function mkChain(renderer) {
  const camera = new THREE.PerspectiveCamera(38, W / H, 0.2, 12000);
  const rt = new THREE.WebGLRenderTarget(W * PR, H * PR, {
    type: THREE.HalfFloatType,
    samples: 4,
  });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(PR);
  composer.setSize(W, H);
  const renderPass = new RenderPass(extScene, camera);
  composer.addPass(renderPass);
  // Refined surgical documentary bloom — crisp rim & scan glint with ZERO white washout!
  const bloom = new UnrealBloomPass(new THREE.Vector2(W * 0.5, H * 0.5), 0.24, 0.36, 0.82);
  composer.addPass(bloom);
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, exposure: { value: 1.12 } },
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
  return { renderer, camera, composer, renderPass, grade };
}

const VA = mkChain(rendererA);
const VB = mkChain(rendererB);
const overlay = createOverlay(document.getElementById('ov'));

// ================= Cameras (6 Distinct Camera Moves Across 6 Shots) =================
function camSpec(shotId, t) {
  switch (shotId) {
    case 'S1': {
      // Shot 1 (0.0 -> 5.95 s): Hero 3/4 climbing establishing shot matching the thumbnail IN MOTION!
      // Whole 42m Boeing 737-9 MAX fills ~75% frame width, climbing nose-up left-to-right-tail,
      // plug & 4 crimson markers dead-clear on port flank aft of wing!
      const k = ss(seg(t, 0, T.s2));
      const pos = V3(lerp(-15.0, -11.5, k), lerp(4.8, 3.8, k), lerp(40.5, 37.5, k));
      const look = V3(lerp(0.8, 1.4, k), lerp(0.5, 0.4, k), 0.0);
      return { pos, look, fov: lerp(38, 36.5, k), shake: 0.0008 };
    }
    case 'S2': {
      // Shot 2 (5.95 -> 10.25 s): Sleek full-port side tracking cruise profile (153 normal flights)
      const k = seg(t, T.s2, T.s3);
      const pos = V3(lerp(-5.5, 2.5, ss(k)), lerp(3.4, 2.8, k), lerp(43.5, 41.5, k));
      const look = V3(lerp(0.5, 1.5, k), 0.8, 0.0);
      return { pos, look, fov: 35.5, shake: 0.0004 };
    }
    case 'S3': {
      // Shot 3 (10.25 -> 15.65 s): Low dramatic underwing chase climbing over Portland PDX terrain
      const k = ss(seg(t, T.s3, T.s4));
      const pos = V3(lerp(-14.8, -11.2, k), lerp(-8.8, -6.2, k), lerp(25.5, 22.8, k));
      const look = V3(lerp(2.2, 3.4, k), lerp(0.4, 0.8, k), 0.2);
      return { pos, look, fov: lerp(44, 42, k), shake: 0.0014 + 0.0015 * seg(t, T.altReach - 0.5, T.s4) };
    }
    case 'S4': {
      // Shot 4 (15.65 -> 20.45 s): Tight handheld close-up on Row 26 door plug (>55% frame height!)
      const k = seg(t, T.s4, T.s5);
      const shock = t >= T.tear0 ? Math.exp(-(t - T.tear0) * 2.4) : 0;
      const pull = eo(seg(t, T.tear0, T.s5));
      const pos = V3(lerp(1.4, 0.5, pull), lerp(0.8, 1.4, pull), lerp(9.8, 12.6, pull));
      const look = V3(lerp(5.2, 6.2, pull), lerp(0.25, 0.45, pull), lerp(1.9, 2.9, pull));
      return { pos, look, fov: lerp(39, 43, pull), shake: 0.0032 + 0.022 * shock + 0.004 * k };
    }
    case 'S5': {
      // Shot 5 (20.45 -> 27.50 s): Space #2 — Interior 3D cabin lateral dolly to empty Seat 26A
      return CABIN.camAt(t, T.s5, T.s6);
    }
    case 'S6': {
      // Shot 6 (27.50 -> 45.00 s): Tight forensic orbit of the 4 empty bolt holes -> grand pull-back & up
      const orb = ss(seg(t, T.s6, T.pull0));
      const pb = eio(seg(t, T.pull0, DUR - 0.4));
      // Orbit around Row 26 aperture (x=5.0, y=0.1, z=1.9)
      const ang = lerp(-0.36, 0.34, orb);
      const rOrb = lerp(8.2, 8.8, orb);
      const pOrb = V3(5.0 + Math.sin(ang) * rOrb, lerp(0.5, 1.6, orb), 1.9 + Math.cos(ang) * rOrb);
      const lOrb = V3(5.0, 0.15, 1.75);

      // Grand pull-back & up: entire 737 nose-to-tail cleanly inside frame (upper-left/center) leaving clear lower-right sky for closing paradox!
      const pEnd = V3(-10.5, 9.8, 51.0);
      const lEnd = V3(1.2, -2.2, 0.0);

      const pos = pOrb.clone().lerp(pEnd, pb);
      const look = lOrb.clone().lerp(lEnd, pb);
      return { pos, look, fov: lerp(38, 37.5, pb), shake: 0.0005 * (1 - pb) };
    }
  }
}

function setCam(cam, spec, t) {
  cam.fov = spec.fov;
  cam.position.copy(spec.pos);
  cam.lookAt(spec.look);
  cam.updateProjectionMatrix();
  if (spec.shake) {
    cam.rotateY(spec.shake * wob(t, 12.0, 0.7));
    cam.rotateX(spec.shake * wob(t, 13.7, 2.3));
  }
  cam.updateMatrixWorld();
}

// ================= Analytic World State (100% Closed-Form in t) =================
function setWorld(t, shotId, camera) {
  U.time.value = t;

  // --- Aircraft flight attitude, door plug tear kinematics & 4 crimson bolt-hole markers ---
  let pitchDeg = 9.5;
  let rollDeg = 0;
  let tearK = 0;
  let ghostTrail = 0;
  let boltAlphas = [0, 0, 0, 0];
  let boltScale = 1.0;
  let ringAlpha = 0.28;

  if (shotId === 'S1') {
    // Frame 1 (t=0.0) IS ALREADY IN MOTION matching thumbnail:
    // climbing at 10 deg, door plug mid-tear outward (0.42 -> 0.88), 4 crimson markers flashing!
    // Then during 5.38..6.04 s (exact 0.60 s ellipsis #1), reverse scan rewinds plug flush back in!
    const rw = eio(seg(t, T.rewind0, T.rewind1));
    pitchDeg = lerp(10.0, 4.5, rw);
    tearK = lerp(0.42 + 0.44 * eo(seg(t, 0, 4.8)), 0.0, rw);
    ghostTrail = 1.0 - rw;
    const ba = 1.0 - rw;
    boltAlphas = [ba, ba, ba, ba];
    boltScale = 1.35; // clearly readable at thumbnail scale on Frame 1!
    ringAlpha = 0.34;
  } else if (shotId === 'S2') {
    // 153 normal flights: level steady cruise, door plug deceptively seated flush, zero alerts!
    pitchDeg = 2.8;
    tearK = 0.0;
    ghostTrail = 0.0;
    boltAlphas = [0, 0, 0, 0];
    ringAlpha = 0.22;
  } else if (shotId === 'S3') {
    // Portland climb: steep 13 deg nose-up climb with subtle banking roll
    pitchDeg = 12.8;
    rollDeg = -3.5 * ss(seg(t, T.s3, T.s4));
    tearK = 0.0;
    ghostTrail = 0.0;
    // Faint crimson pre-warning glint right as altitude crosses 14,830 FT
    const pre = seg(t, T.altReach, T.s4) * 0.45;
    boltAlphas = [pre, pre, pre, pre];
    boltScale = 1.0;
    ringAlpha = 0.26;
  } else if (shotId === 'S4') {
    // Tight blowout close-up: sits trembling under pressure until T.tear0 ("tore straight off"), then RIPS OUT in hero silhouette!
    pitchDeg = 10.5;
    const preJit = t < T.tear0 ? 0.018 * seg(t, T.s4, T.tear0) * (0.5 + 0.5 * Math.sin(t * 58)) : 0;
    const sep = eo(seg(t, T.tear0, T.s5 - 0.15));
    tearK = preJit + 0.78 * sep;
    ghostTrail = seg(t, T.tear0, T.tear0 + 0.15);
    const ba = seg(t, T.tear0 + 0.06, T.tear0 + 0.30);
    boltAlphas = [ba, ba, ba, ba];
    boltScale = 0.82;
    ringAlpha = 0.20;
  } else if (shotId === 'S6') {
    // Forensic doorframe orbit -> grand pull-back & paradox:
    // Plug is gone (far away / off-frame during orbit, subtle ghost echo reappears during paradox pull-back!)
    const pb = ss(seg(t, T.pull0, DUR - 0.5));
    pitchDeg = lerp(8.5, 10.2, pb);
    // Keep physical plug cleanly departed so the open Row 26 doorframe & 4 crimson bolt holes are unobstructed;
    // then on "Flight 154?" (39.85s) show a subtle haunting wireframe motion-echo ghost!
    tearK = 1.65;
    ghostTrail = 0.0;
    boltAlphas = [
      seg(t, T.bolt1, T.bolt1 + 0.22),
      seg(t, T.bolt2, T.bolt2 + 0.22),
      seg(t, T.bolt3, T.bolt3 + 0.22),
      seg(t, T.bolt4, T.bolt4 + 0.22),
    ];
    boltScale = lerp(0.62, 1.38, pb);
    ringAlpha = lerp(0.16, 0.36, pb);
  }

  const pts = PLANE.update({
    pitchDeg, rollDeg, tearK, plugVisible: shotId !== 'S6', ghostTrail, boltAlphas, boltScale, ringAlpha, t, camera,
  });
  U.pingOrigin.value.copy(pts.breachWorld);

  // --- Analytic Scan Beams (Active on Frame 1, Reverse Time-Rewind at 5.38s, Fresh Sweeps per Shot) ---
  U.D.value.set(1, 0, 0);
  U.SCAN_DIR.value = 1.0;
  U.SP.value = 1e4; // previously scanned silhouette keeps subtle echo memory
  U.EST.value = 1.0;
  U.RL.value = 1.0;
  U.pulseA.value = 0.0;

  if (shotId === 'S1') {
    if (t < T.rewind0) {
      // Frame 1 (t=0.0): scan front ALREADY sweeping across mid-fuselage (x = -4 -> +24) in beat surges!
      const b = t / BEAT;
      const k = Math.floor(b), f = b - k;
      const surged = 0.55 * b + 0.45 * (k + eo(clamp(f / 0.72)));
      U.S.value = -4.0 + surged * 3.1;
      U.BI.value = 1.0 - 0.35 * seg(t, 4.2, T.rewind0);
    } else {
      // Reverse scan-rewrites-time: sweeps tail (+23) -> nose (-23) during exact 0.60 s pause!
      U.SCAN_DIR.value = -1.0;
      const rw = eo(seg(t, T.rewind0, T.rewind1));
      U.S.value = lerp(-24.0, 26.0, rw);
      U.BI.value = 1.45;
    }
  } else if (shotId === 'S2') {
    // Continuous clean radar sweep + rhythmic 153-flight echo pulses along the hull
    U.S.value = lerp(-24.0, 26.0, seg(t, T.s2, T.s2 + 2.4));
    U.BI.value = 0.9 * (1 - 0.5 * seg(t, T.s2 + 2.0, T.s3));
    U.pulsePhase.value = (t - T.s2) * 1.85;
    U.pulseA.value = 0.75 * seg(t, T.s2 + 0.2, T.s2 + 0.6);
  } else if (shotId === 'S3') {
    // Low climb scan surging nose -> tail across the climbing fuselage
    U.S.value = lerp(-24.0, 26.0, eo(seg(t, T.s3, T.s3 + 3.8)));
    U.BI.value = 1.05;
  } else if (shotId === 'S4') {
    // Tight scan across Row 26 door plug just before impact
    U.S.value = lerp(1.5, 11.5, eo(seg(t, T.s4, T.tear0 + 0.8)));
    U.BI.value = 0.85;
  } else if (shotId === 'S6') {
    // Forensic vertical/diagonal sweep over the open Row 26 doorframe, then calm wide echo on pull-back
    U.D.value.set(0.65, 0.76, 0).normalize();
    U.S.value = lerp(-4.0, 28.0, eo(seg(t, T.s6, T.s6 + 4.5)));
    U.BI.value = 0.95 * (1 - 0.55 * seg(t, T.pull0, T.pull0 + 2.0));
  }

  // --- Radial Pings (1: Cold-open flash at t=0.0, 2: Blowout shockwave at T.tear0, 3: Final grand ping at T.finalPing!) ---
  U.pingR.value = 0;
  U.pingA.value = 0;
  const pings = [
    [0.00,        0.75, 1.2, 24.0, 0.40], // crisp subtle ring expanding on Frame 1!
    [T.tear0,     1.45, 1.1, 30.0, 0.0],  // surgical blowout shockwave at Row 26!
    [T.finalPing, 1.55, 1.8, 62.0, 0.0],  // grand final radial ping across the whole 737 & terrain!
  ];
  for (const [tp, amp, tau, maxR, pre] of pings) {
    const dt = t - tp + pre;
    if (dt >= 0 && dt < 5.5) {
      U.pingR.value = maxR * (1 - Math.exp(-dt / tau));
      U.pingA.value = Math.exp(-dt / (tau * 1.15)) * amp * seg(dt, 0, 0.06);
    }
  }

  // --- Terrain scroll & slipstream streaks ---
  TERRAIN.terrainU.scrollX.value = t * 48.0;
  TERRAIN.terrainU.deckA.value = shotId === 'S4' ? 0.35 : shotId === 'S3' ? 1.25 : 0.88;
  TERRAIN.mesh.position.y = shotId === 'S3' ? -115 : -155;

  const slipBoost = shotId === 'S4' ? (0.45 + 1.15 * seg(t, T.tear0, T.tear0 + 0.3)) : 0.32;
  SLIP.u.A.value = slipBoost;
  SLIP.u.len.value = shotId === 'S4' ? 7.5 : 4.2;
  SLIP.u.off.value.set(-t * (shotId === 'S4' ? 120 : 65), t * 11, 0);

  // --- Space #2 (Cabin Interior) Scan & Slipstream ---
  CABIN.u.time.value = t;
  CABIN.u.S.value = lerp(-2.2, 3.2, eo(seg(t, T.s5 - 0.15, T.s5 + 2.4)));
  CABIN.u.BI.value = 1.1 * (1 - 0.5 * seg(t, T.s5 + 2.0, T.s5 + 3.2));

  return pts;
}

function renderChain(chain, shotId, t) {
  const isCabin = shotId === 'S5';
  const spec = camSpec(shotId, t);
  setCam(chain.camera, spec, t);

  if (isCabin) {
    CABIN.u.camPos.value.copy(chain.camera.position);
    CABIN.u.time.value = t;
    CABIN.u.S.value = lerp(-2.2, 3.2, eo(seg(t, T.s5 - 0.15, T.s5 + 2.4)));
    CABIN.u.BI.value = 1.1 * (1 - 0.5 * seg(t, T.s5 + 2.0, T.s5 + 3.2));
    chain.renderPass.scene = CABIN.scene;
    chain.grade.uniforms.exposure.value = 1.24;
    if (!NOGL) chain.composer.render();
    return {
      cam: chain.camera,
      seat26APt: CABIN.seat26APt,
      breachPt: CABIN.breachPt,
    };
  }

  const pts = setWorld(t, shotId, chain.camera);
  U.camPos.value.copy(chain.camera.position);
  SKY.skyMesh.position.copy(chain.camera.position);
  SKY.starPts.position.copy(chain.camera.position);
  SLIP.u.center.value.copy(chain.camera.position);
  chain.renderPass.scene = extScene;
  chain.grade.uniforms.exposure.value = shotId === 'S4' ? 1.16 : 1.12;
  if (!NOGL) chain.composer.render();
  return { cam: chain.camera, ...pts };
}

// ================= Export Timeline & Foley Events for mix.py =================
{
  const EV = [];
  // Beat-locked cold-open sonar pings
  for (let k = 0; k < 8; k++) {
    EV.push({ t: +(0.05 + k * BEAT).toFixed(3), type: 'ping', k, pan: +(-0.55 + 1.1 * (k / 7)).toFixed(2) });
  }
  EV.push({ t: 0.00, type: 'coldopen' });
  EV.push({ t: T.rewind0, type: 'rewind', d: +(T.rewind1 - T.rewind0).toFixed(3) });
  EV.push({ t: T.count0, type: 'counter', d: +(T.count1 - T.count0).toFixed(3) });
  for (const w of WIPES) EV.push({ t: w.t, type: 'wipe', d: w.d });
  EV.push({ t: T.altReach, type: 'alt_threshold' });
  EV.push({ t: T.s4, type: 'impact_cut' });
  EV.push({ t: T.tear0, type: 'blowout' });
  EV.push({ t: T.s5, type: 'cabin_in' });
  EV.push({ t: T.seat26A, type: 'seat26a' });
  EV.push({ t: T.bolt1, type: 'bolt_lock', k: 1, pan: -0.30 });
  EV.push({ t: T.bolt2, type: 'bolt_lock', k: 2, pan: 0.30 });
  EV.push({ t: T.bolt3, type: 'bolt_lock', k: 3, pan: -0.25 });
  EV.push({ t: T.bolt4, type: 'bolt_lock', k: 4, pan: 0.25 });
  EV.push({ t: T.reportIn, type: 'report_in' });
  EV.push({ t: T.finalPing, type: 'finalping' });
  for (const v of VO) EV.push({ t: v.t, type: 'vo', id: v.id, dur: v.dur, text: v.text });
  window.EV = EV;
}

window.DUR = DUR;

// ================= Main Deterministic render(t) =================
window.render = t => {
  const shot = shotAt(t).id;
  const wipe = WIPES.find(w => t >= w.t - w.d * 0.5 && t < w.t + w.d * 0.5);
  let ctx;
  let wipeX = -1;

  if (wipe) {
    const before = shotAt(wipe.t - 0.001).id;
    const after = shotAt(wipe.t + 0.001).id;
    const ctxBefore = renderChain(VB, before, t);
    const ctxAfter = renderChain(VA, after, t);
    ctx = shot === before ? ctxBefore : ctxAfter;
    const x = eio(seg(t, wipe.t - wipe.d * 0.5, wipe.t + wipe.d * 0.5)) * W;
    stage2.style.display = 'block';
    stage2.style.clipPath = `inset(0 0 0 ${x.toFixed(1)}px)`;
    wipeX = x;
  } else {
    ctx = renderChain(VA, shot, t);
    stage2.style.display = 'none';
  }

  overlay.draw(t, shot, ctx, wipeX);
};

window.TEXTS = () => overlay.getTexts();

await Promise.all([
  document.fonts.load('200 60px "Plex"', 'Four Missing Bolts 14830'),
  document.fonts.load('300 28px "Plex"', 'Every single one'),
  document.fonts.load('300 15px "JBM"', 'FORENSIC RECONSTRUCTION NTSB AIR-25-04'),
]).catch(() => {});

window.render(0);
window.READY = true;
