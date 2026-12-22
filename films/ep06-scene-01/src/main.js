// Master Renderer for ep06-scene-01 ("Vanished in Plain Sight")
// Radar Sweep Documentary (styles/dark-documentary/STYLE.md):
//   - 3 Three.js WebGL2 spaces:
//       Space #1: Broad-daylight Lake Erie + 45-ft Prestige 450 yacht + 16-ft SeaTrac SP-48 USV in 3-ft wave trough
//       Space #2: Underwater 16-ft Lake Erie twin Volvo Penta IPS pods w/ jammed 2-ft solar panel
//       Space #3: NOAA pilot's dark home workstation w/ WE08 hold-circle monitor & ringing Coast Guard phone
//   - 2 Real Archival Cuts: fig04_conjoined.png at exact 22.00 s, fig05_haulout.png at exact 30.00 s
//   - Dual-renderer live scan wipes between 3D shots; deterministic render(t); zero burned-in bottom captions
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

import { DUR, BEAT, T, VO, SHOTS, WIPES, shotAt, clamp, seg, ss, eo, eio, lerp } from './timeline.js';
import { makeUniforms } from './shaders.js';
import { buildLakeSpace, waveSample } from './lake.js';
import { buildSubsurfaceSpace } from './subsurface.js';
import { buildHomeDeskSpace } from './homedesk.js';
import { loadArchivalImages, createOverlay } from './overlay.js';

const W = 1920, H = 1080;
const Q = new URLSearchParams(location.search);
const PR = Number(Q.get('pr') || 1);
const NOGL = Q.get('nogl') === '1';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const wob = (t, f, s) => Math.sin(t * f + s) * 0.6 + Math.sin(t * f * 2.31 + s * 1.7) * 0.3 + Math.sin(t * f * 4.7 + s * 0.3) * 0.1;

window.DUR = DUR;

// Load both archival photos and fonts before initializing overlay / READY
const images = await loadArchivalImages();
await Promise.all([
  document.fonts.load('300 96px "Plex"', '$186,000'),
  document.fonts.load('600 68px "Plex"', '25 MPH IMPACT'),
  document.fonts.load('500 44px "JBM"', '7:12 PM EDT | AUG 10, 2024'),
]).catch(() => {});

const overlay = createOverlay(document.getElementById('ov'), images);
const stageEl = document.getElementById('stage');
const stage2 = document.getElementById('stage2');

let U = null, LAKE = null, SUB = null, DESK = null;
let VA = null, VB = null;

function mkChain(elId) {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  r.setPixelRatio(PR);
  r.setSize(W, H);
  r.toneMapping = THREE.NoToneMapping;
  document.getElementById(elId).appendChild(r.domElement);

  const camera = new THREE.PerspectiveCamera(42, W / H, 0.2, 650);
  const composer = new EffectComposer(
    r,
    new THREE.WebGLRenderTarget(W * PR, H * PR, { type: THREE.HalfFloatType, samples: 4 })
  );
  composer.setPixelRatio(PR);
  composer.setSize(W, H);
  const renderPass = new RenderPass(LAKE.scene, camera);
  composer.addPass(renderPass);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W * 0.5, H * 0.5), 0.22, 0.36, 0.85));

  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, exposure: { value: 1.08 } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */`
      varying vec2 vUv;
      uniform sampler2D tDiffuse;
      uniform float exposure;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec3 c = texture2D(tDiffuse, vUv).rgb * exposure;
        vec2 q = vUv - 0.5;
        c *= 1.0 - dot(q, q) * 0.38;
        c = c / (1.0 + c * 0.20);
        c += (h(gl_FragCoord.xy) - 0.5) * (1.0 / 255.0);
        gl_FragColor = vec4(max(c, 0.0), 1.0);
      }
    `,
  });
  composer.addPass(grade);
  return { r, camera, composer, renderPass, grade };
}

if (!NOGL) {
  U = makeUniforms();
  LAKE = buildLakeSpace(U);
  SUB = buildSubsurfaceSpace(U);
  DESK = buildHomeDeskSpace(U);
  VA = mkChain('stage');
  VB = mkChain('stage2');
}

function proj(v, cam) {
  if (!v || !cam) return null;
  const p = v.clone().project(cam);
  return [(p.x + 1) * 0.5 * W, (1 - p.y) * 0.5 * H, p.z];
}

function setCam(cam, spec, t) {
  cam.fov = spec.fov;
  cam.position.copy(spec.pos);
  cam.lookAt(spec.look);
  cam.updateProjectionMatrix();
  if (spec.shake) {
    cam.rotateY(spec.shake * wob(t, 13.0, 0.5));
    cam.rotateX(spec.shake * wob(t, 15.2, 2.1));
  }
  cam.updateMatrixWorld();
}

// Closed-form vessel choreography across Space #1 (Shots S1, S2, S3, S8)
function lakeState(shotId, t) {
  const usvX = 11.2, usvZ = 5.4;
  if (shotId === 'S1') {
    const k = seg(t, 0.0, T.s2);
    // Yacht slicing across choppy 3-ft waves from left toward USV hidden in trough on right!
    return {
      yachtX: lerp(-7.8, -1.6, k),
      yachtZ: lerp(-4.2, -1.0, k),
      yachtYaw: 1.04,
      yachtRoll: 0.04 * Math.sin(t * 2.2),
      yachtPitch: -0.045,
      yachtVisible: true,
      usvX, usvZ, usvYaw: -0.62,
      usvVisible: true, usvSink: 0.0,
      echoIntensity: 0.0, wakeA: 1.0,
    };
  }
  if (shotId === 'S2') {
    const k = seg(t, T.s2, T.s3);
    // Rapidly closing toward the wave trough!
    return {
      yachtX: lerp(-8.5, 4.6, eio(k)),
      yachtZ: lerp(-5.0, 2.0, eio(k)),
      yachtYaw: 1.04,
      yachtRoll: 0.05 * Math.sin(t * 2.8),
      yachtPitch: -0.045,
      yachtVisible: true,
      usvX, usvZ, usvYaw: -0.62,
      usvVisible: true, usvSink: 0.04 + 0.06 * Math.sin(t * 1.4),
      echoIntensity: 0.0, wakeA: 1.0,
    };
  }
  if (shotId === 'S3') {
    // Hard cut right ON impact -> violent starboard heel + wireframe motion-echo ghosts!
    const dt = Math.max(0, t - T.s3);
    const k = seg(t, T.s3, T.s4);
    const heelEnv = Math.exp(-dt * 0.9) * Math.sin(Math.min(Math.PI * 0.5, dt * 8.5));
    const bounce = 0.08 * Math.exp(-dt * 1.4) * Math.sin(dt * 11.0);
    return {
      yachtX: lerp(6.8, 12.2, eo(k)),
      yachtZ: lerp(2.8, 6.0, eo(k)),
      yachtYaw: 1.04 + 0.16 * eo(clamp(dt * 1.4)),
      yachtRoll: -0.34 * heelEnv + bounce,
      yachtPitch: -0.05 + 0.08 * Math.exp(-dt * 2.2),
      yachtVisible: true,
      usvX: 11.2, usvZ: 5.4, usvYaw: -0.62,
      usvVisible: dt < 0.18, usvSink: dt * 2.2,
      echoIntensity: clamp(1.0 - dt * 0.42),
      wakeA: 1.0 - 0.55 * k,
    };
  }
  // S8: Bookend — tiny USV alone in choppy 3-ft daylight Lake Erie waves (yacht hidden!)
  return {
    yachtX: -200, yachtZ: -200, yachtYaw: 1.0,
    yachtRoll: 0, yachtPitch: 0, yachtVisible: false,
    usvX: 0.0, usvZ: 0.0, usvYaw: -0.65,
    usvVisible: true,
    usvSink: lerp(-0.04, 0.34, eio(seg(t, T.s8 + 1.0, DUR - 0.15))),
    echoIntensity: 0.0, wakeA: 0.0,
  };
}

function camSpec(shotId, t) {
  switch (shotId) {
    case 'S1': {
      // Frame 1 THUMBNAIL MATCH: tight 3/4 wide view — 45-ft yacht dominating left/center slicing toward 16-ft USV cleanly inside right
      const k = ss(seg(t, 0.0, T.s2));
      return {
        pos: V3(lerp(3.6, 5.2, k), lerp(4.0, 3.6, k), lerp(21.6, 18.8, k)),
        look: V3(lerp(2.4, 3.8, k), lerp(0.85, 0.72, k), lerp(1.0, 1.8, k)),
        fov: lerp(44, 41, k),
        shake: 0.0008,
      };
    }
    case 'S2': {
      // Low wave-crest sightline (y ≈ 1.25 m) showing 1-ft-freeboard USV vanishing behind rolling 3-ft crests
      const k = ss(seg(t, T.s2, T.s3));
      return {
        pos: V3(lerp(17.8, 15.2, k), lerp(1.55, 1.28, k), lerp(9.8, 8.2, k)),
        look: V3(lerp(4.0, 6.5, k), lerp(0.55, 0.72, k), lerp(1.2, 2.6, k)),
        fov: 40,
        shake: 0.0014,
      };
    }
    case 'S3': {
      // Handheld bow/starboard-quarter collision close-up with sharp impact shake!
      const dt = Math.max(0, t - T.s3);
      const shock = Math.exp(-dt * 2.4);
      const k = seg(t, T.s3, T.s4);
      return {
        pos: V3(lerp(18.0, 21.5, k), lerp(3.1, 3.8, k), lerp(14.5, 16.5, k)),
        look: V3(lerp(8.8, 11.4, k), lerp(1.25, 1.15, k), lerp(4.0, 5.4, k)),
        fov: 41,
        shake: 0.002 + 0.022 * shock,
      };
    }
    case 'S4': {
      // Underwater low orbit inspecting twin IPS pods & jammed 2-ft solar panel on starboard pod
      const k = ss(seg(t, T.s4, T.s5));
      const ang = lerp(0.62, -0.18, k);
      const rad = lerp(5.1, 4.1, k);
      return {
        pos: V3(0.85 + Math.sin(ang) * rad, lerp(-0.85, -0.32, k), Math.cos(ang) * rad),
        look: V3(0.95, 0.05, 0.52),
        fov: 42,
        shake: 0.0009,
      };
    }
    case 'S7': {
      // Home workstation: hold calm on WE08 monitor -> fast lateral track onto ringing Coast Guard phone!
      const move = eio(seg(t, T.deskMove0, T.deskMove1));
      const p0 = V3(-0.35, 1.56, 1.18), l0 = V3(-0.18, 1.12, -0.82);
      const p1 = V3(1.12, 1.52, 0.36), l1 = V3(0.80, 0.82, -0.50);
      return {
        pos: p0.lerp(p1, move),
        look: l0.lerp(l1, move),
        fov: lerp(44, 34, move),
        shake: 0.0004,
      };
    }
    case 'S8': {
      // Bookend pull-back and slight rise as tiny USV disappears behind choppy 3-ft daylight crest
      const k = ss(seg(t, T.s8, DUR));
      return {
        pos: V3(lerp(5.8, 11.2, k), lerp(2.2, 5.2, k), lerp(9.2, 16.4, k)),
        look: V3(0.0, lerp(0.25, 0.10, k), 0.0),
        fov: lerp(40, 44, k),
        shake: 0.0006,
      };
    }
    default:
      return { pos: V3(0, 5, 20), look: V3(0, 0, 0), fov: 42 };
  }
}

function renderChain(chain, shotId, t) {
  const spec = camSpec(shotId, t);
  setCam(chain.camera, spec, t);
  U.time.value = t;
  U.camPos.value.copy(chain.camera.position);

  if (shotId === 'S4') {
    // Space #2: Underwater sonar sweep
    U.DAYA.value = 0.72;
    U.AMB.value = 0.65;
    U.RL.value = 1.0;
    U.D.value.set(1.0, 0.18).normalize();
    U.S.value = lerp(-4.5, 6.2, eo(seg(t, T.s4, T.s4 + 2.4)));
    U.BI.value = 1.15 - 0.65 * seg(t, T.s4 + 2.0, T.s4 + 3.2);
    const pt = t - (T.s4 + 0.6);
    U.pingOrigin.value.set(1.22, 0.2, 0.82);
    U.pingR.value = pt > 0 ? 5.5 * (1 - Math.exp(-pt / 1.1)) : 0;
    U.pingA.value = pt > 0 ? 1.1 * Math.exp(-pt / 1.4) : 0;
    const pts = SUB.update(t);
    chain.renderPass.scene = SUB.scene;
    chain.grade.uniforms.exposure.value = 1.24;
    chain.composer.render();
    return { panel: proj(pts.panelWorld, chain.camera) };
  }

  if (shotId === 'S7') {
    // Space #3: Dark residential workstation
    U.DAYA.value = 0.18;
    U.AMB.value = 0.45;
    U.RL.value = 1.0;
    U.D.value.set(1.0, 0.2).normalize();
    U.S.value = lerp(-3.0, 5.5, eo(seg(t, T.s7, T.s7 + 1.6)));
    U.BI.value = 0.85 * (1 - 0.55 * seg(t, T.s7 + 1.4, T.s7 + 2.4));
    U.pingA.value = 0;
    const callOn = seg(t, T.callStart - 0.1, T.callStart + 0.15);
    const dpts = DESK.update(t, callOn);
    chain.renderPass.scene = DESK.scene;
    chain.grade.uniforms.exposure.value = 1.28;
    chain.composer.render();
    return {
      monScreen: dpts.monScreen.map(p => proj(p, chain.camera)),
      phoneFace: dpts.phoneFace.map(p => proj(p, chain.camera)),
    };
  }

  // Space #1: Broad-daylight Lake Erie (S1, S2, S3, S8)
  U.DAYA.value = 1.0;
  U.AMB.value = 0.80;
  U.RL.value = 0.92;
  U.D.value.set(0.86, -0.50).normalize();
  const ls = lakeState(shotId, t);

  if (shotId === 'S1') {
    // Live sweeping scan line moving across daylight choppy waves (never dark!)
    U.S.value = lerp(-18.0, 26.0, ((t * 0.24) % 1.0));
    U.BI.value = 0.82;
    const pLoop = (t * 0.85) % 2.4;
    U.pingR.value = pLoop * 11.5;
    U.pingA.value = Math.exp(-pLoop * 1.1) * 0.95;
  } else if (shotId === 'S2') {
    U.S.value = lerp(-12.0, 22.0, seg(t, T.s2, T.s3));
    U.BI.value = 0.72;
    const pLoop = ((t - T.s2) * 1.1) % 2.0;
    U.pingR.value = pLoop * 10.5;
    U.pingA.value = Math.exp(-pLoop * 1.2) * 0.95;
  } else if (shotId === 'S3') {
    U.S.value = 60.0;
    U.BI.value = 0.45;
    const dt = Math.max(0, t - T.s3);
    U.pingR.value = 28.0 * (1 - Math.exp(-dt / 0.85));
    U.pingA.value = 1.45 * Math.exp(-dt / 1.5);
  } else {
    // S8: Final radial sonar ping radiating across daylight chop as USV vanishes!
    U.S.value = 60.0;
    U.BI.value = 0.25;
    const dt = Math.max(0, t - T.finalPing);
    U.pingR.value = dt > 0 ? 32.0 * (1 - Math.exp(-dt / 1.1)) : 0;
    U.pingA.value = dt > 0 ? 1.55 * Math.exp(-dt / 1.8) : 0;
  }

  const pts = LAKE.update({ t, ...ls });
  U.pingOrigin.value.copy(pts.usvCenterWorld);
  chain.renderPass.scene = LAKE.scene;
  chain.grade.uniforms.exposure.value = 1.08;
  chain.composer.render();

  return {
    yacht: proj(pts.yachtRoofWorld, chain.camera),
    usv: proj(pts.usvTopWorld, chain.camera),
  };
}

// Build sound/foley event list for mix.py
{
  const EV = [
    { t: 0.0, type: 'open_scan' },
    { t: T.s2, type: 'wipe' },
    { t: T.s3, type: 'impact' },
    { t: T.s4, type: 'wipe' },
    { t: T.s4 + 0.15, type: 'sub_ping' },
    { t: T.s5, type: 'archival_cut', id: 'fig04' },
    { t: T.hush1_0, type: 'hush', id: 1 },
    { t: T.s6, type: 'archival_cut', id: 'fig05' },
    { t: T.s7, type: 'wipe' },
    { t: T.deskMove0, type: 'whip' },
    { t: T.callStart, type: 'phone_call' },
    { t: T.hush2_0, type: 'hush', id: 2 },
    { t: T.s8, type: 'wipe' },
    { t: T.finalPing, type: 'final_ping' },
  ];
  for (let b = 0; b < 18; b++) {
    const bt = 0.25 + b * BEAT * 4;
    if (bt < T.s5) EV.push({ t: +bt.toFixed(3), type: 'sonar_tick', k: b });
  }
  for (const v of VO) EV.push({ t: v.t, type: 'vo', id: v.id });
  window.EV = EV;
}

function renderFilm(t) {
  const shot = shotAt(t).id;

  // Archival photo cuts (S5, S6) & ?nogl=1 skip WebGL AND hide #stage completely so ZERO bleed!
  if (NOGL || shot === 'S5' || shot === 'S6') {
    if (stageEl) stageEl.style.display = 'none';
    if (stage2) stage2.style.display = 'none';
    overlay.draw(t, shot, null);
    return;
  }
  if (stageEl) stageEl.style.display = 'block';

  const wipe = WIPES.find(w => t >= w.t - w.d * 0.5 && t < w.t + w.d * 0.5);
  let pts = null;
  if (wipe) {
    const before = shotAt(wipe.t - 0.001).id;
    const after = shotAt(wipe.t + 0.001).id;
    // Outgoing shot could be archival photo (S6 -> S7)
    if (before === 'S6') {
      pts = renderChain(VA, after, t);
      stage2.style.display = 'none';
      overlay.draw(t, after, pts);
      const x = eio(seg(t, wipe.t - wipe.d * 0.5, wipe.t + wipe.d * 0.5)) * W;
      const ovCtx = document.getElementById('ov').getContext('2d');
      ovCtx.save();
      ovCtx.fillStyle = 'rgba(230,242,255,0.92)';
      ovCtx.fillRect(x - 1.5, 0, 3, H);
      ovCtx.restore();
      return;
    }
    renderChain(VB, before, t);
    pts = renderChain(VA, after, t);
    const x = eio(seg(t, wipe.t - wipe.d * 0.5, wipe.t + wipe.d * 0.5)) * W;
    stage2.style.display = 'block';
    stage2.style.clipPath = `inset(0 0 0 ${x.toFixed(1)}px)`;
    overlay.draw(t, after, pts);
    const ovCtx = document.getElementById('ov').getContext('2d');
    ovCtx.save();
    ovCtx.fillStyle = 'rgba(230,242,255,0.92)';
    ovCtx.fillRect(x - 1.5, 0, 3, H);
    ovCtx.restore();
  } else {
    stage2.style.display = 'none';
    pts = renderChain(VA, shot, t);
    overlay.draw(t, shot, pts);
  }
}

window.render = renderFilm;
window.TEXTS = () => overlay.getTexts();
window.render(0.0);
window.READY = true;
