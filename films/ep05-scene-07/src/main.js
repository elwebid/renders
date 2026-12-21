// Master Renderer for Episode 5, Scene 7: "The Presence of Margin"
// Radar Sweep Documentary (styles/dark-documentary/STYLE.md)
//   - 3 bespoke Three.js WebGL2 spaces:
//       Space #1: Margin Datum Chamber (S1 + S2 Manifesto Flash overhead)
//       Space #2: Four-Case Precision Radar Lineup (S3: Bayesian, Dali, Flight 1282, Titan)
//       Space #3: High-Horizon Season 1 Fleet & Pristine End-Screen Void (S4 + S5)
//   - Live 2-renderer scan wipes at S2->S3 and S3->S4 (S1->S2 is a hard cut out of Near-Silence #1)
//   - EffectComposer bloom + vignette/soft-shoulder/static-dither grade pass
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

import { W, H, FILM_DUR, T, WIPES, shotAt, buildEvents, seg, eio } from './timeline.js';
import { buildMarginSpace } from './marginSpace.js';
import { buildFleetSpace } from './fleetSpace.js';
import { buildHorizonSpace } from './horizonSpace.js';
import { createOverlay } from './overlay.js';

const Q = new URLSearchParams(location.search);
const PR = Number(Q.get('pr') || 1);
const NOGL = Q.get('nogl') === '1';
const NOSUB = Q.get('nosub') === '1';

window.DUR = FILM_DUR;
window.EV = buildEvents();

const ovCanvas = document.getElementById('ov');
const overlay = createOverlay(ovCanvas, 2, { nosub: NOSUB });

let VA = null, VB = null;
const stage2 = document.getElementById('stage2');
let MARGIN = null, FLEET = null, HORIZON = null;

function mkChain(elId) {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  r.setPixelRatio(PR);
  r.setSize(W, H);
  r.toneMapping = THREE.NoToneMapping;
  document.getElementById(elId).appendChild(r.domElement);

  const camera = new THREE.PerspectiveCamera(36, W / H, 0.1, 1000);
  const composer = new EffectComposer(
    r,
    new THREE.WebGLRenderTarget(W * PR, H * PR, { type: THREE.HalfFloatType, samples: 4 })
  );
  composer.setPixelRatio(PR);
  composer.setSize(W, H);

  const renderPass = new RenderPass(MARGIN.scene, camera);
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
        c *= 1.0 - dot(q, q) * 0.56;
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
  MARGIN = buildMarginSpace();
  FLEET = buildFleetSpace();
  HORIZON = buildHorizonSpace();
  VA = mkChain('stage');
  VB = mkChain('stage2');
}

function setCam(cam, spec) {
  cam.fov = spec.fov;
  cam.position.copy(spec.pos);
  cam.lookAt(spec.look);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
}

function proj(v, cam) {
  if (!cam || !v) return null;
  const p = v.clone().project(cam);
  return [(p.x + 1) * 0.5 * W, (1 - p.y) * 0.5 * H, p.z];
}

function renderChain(chain, shotId, t) {
  if (shotId === 'S1' || shotId === 'S2') {
    const spec = MARGIN.camAt(shotId, t, T);
    setCam(chain.camera, spec);
    const pts = MARGIN.update(t, T, shotId);
    MARGIN.u.camPos.value.copy(chain.camera.position);
    chain.renderPass.scene = MARGIN.scene;
    chain.grade.uniforms.exposure.value = shotId === 'S2' ? 0.96 : 1.18;
    chain.composer.render();
    return {
      capacity: proj(pts.capacityPt, chain.camera),
      margin: proj(pts.marginPt, chain.camera),
      load: proj(pts.loadPt, chain.camera),
      core: proj(pts.coreCenter, chain.camera),
    };
  }

  if (shotId === 'S3') {
    const spec = FLEET.camAt(t, T.c3, T.c4);
    setCam(chain.camera, spec);
    const pts = FLEET.update(t, T);
    FLEET.u.camPos.value.copy(chain.camera.position);
    for (const bu of FLEET.bayUniforms) bu.camPos.value.copy(chain.camera.position);
    chain.renderPass.scene = FLEET.scene;
    chain.grade.uniforms.exposure.value = 1.20;
    chain.composer.render();
    return {
      bayBaseCenters: pts.bayBaseCenters.map(v => proj(v, chain.camera)),
      bayFrontRims: pts.bayFrontRims.map(v => proj(v, chain.camera)),
      faults: pts.faultWorlds.map(v => proj(v, chain.camera)),
    };
  }

  // S4 & S5: Space #3 High-Horizon Season 1 Fleet
  const spec = HORIZON.camAt(shotId, t, T);
  setCam(chain.camera, spec);
  HORIZON.update(t, T);
  HORIZON.u.camPos.value.copy(chain.camera.position);
  chain.renderPass.scene = HORIZON.scene;
  chain.grade.uniforms.exposure.value = 1.22;
  chain.composer.render();
  return {};
}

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
  document.fonts.load('200 56px "Plex"', "SAFETY ISN'T THE ABSENCE OF FAILURE. IT'S THE PRESENCE OF MARGIN. Zero Margin"),
  document.fonts.load('300 29px "Plex"', "Subscribe to Zero Margin, Bayesian, Dali, Flight 1282, or Titan"),
  document.fonts.load('300 15px "JBM"', 'UK MAIB 22/2026 (© Crown copyright, 2026) · NTSB MIR-25-40 · AIR-25-04 · MIR-25-36'),
]).catch(() => {});

window.render(0);
window.READY = true;
