// Episode 3, Scene 2: "Flight 1282: Nineteen Minutes" — Radar Sweep Documentary (Three.js WebGL2)
// Deterministic render(t) driving 5 custom 3D spaces + live 2-renderer scan wipes + 2D instrument overlay:
//   Space 1  (radar):    Portland / Willamette Valley radar contours, PDX 28L/28R, live warm Flight 1282 3D track
//   Space 1b (exterior): Climbing & cresting Boeing 737-9 MAX over dark Oregon contour ridges
//   Space 2a (cockpit):  737-9 MAX Flight Deck — armored cockpit door violently forced open + dropping cabin O2 masks
//   Space 2b (mcp):      Macro 3D Boeing 737 Mode Control Panel — knurled ALTITUDE knob twisting 23,000 -> 10,000 ft
//   Space 3  (runway):   PDX Runway 28L threshold & low-ground safe touchdown (17:26:46 PST)
//   Space 4  (backyard): Portland suburban cedar backyard at night discovering the intact MED door plug
//   Space 5  (forensic): Macro precision MED door-plug inner frame, 12 stop pads, 4 unmarred bolt bores & dissolving ghost bolts
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

import { DUR, WIPES, shotAt, buildEvents } from './timeline.js';
import { buildRadarSpace, buildExteriorSpace } from './space_radar.js';
import { buildCockpitSpace, buildMcpSpace } from './space_cockpit.js';
import { buildRunwaySpace } from './space_runway.js';
import { buildBackyardSpace } from './space_backyard.js';
import { buildForensicSpace } from './space_forensic.js';
import { createOverlay } from './overlay.js';

const W = 1920, H = 1080;
const Q = new URLSearchParams(location.search);
// PR=1 with 4x MSAA WebGL2 RenderTarget + fwidth lineAA yields crisp lines & fast SwiftShader rendering
const PR = Number(Q.get('pr') || 1);
const NOGL = Q.get('nogl') === '1'; // ultra-fast readcheck mode: updates all 3D transforms & projections, skips GL draw

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eio = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const wob = (t, f, s) => Math.sin(t * f + s) * 0.6 + Math.sin(t * f * 2.31 + s * 1.7) * 0.3 + Math.sin(t * f * 4.7 + s * 0.3) * 0.1;

// ================= Dual WebGL2 Renderers & Post-Processing (Bloom + Vignette + Soft Shoulder + Static Sub-LSB Dither) =================
const stage2 = document.getElementById('stage2');

function mkChain(elId) {
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 20000);
  if (NOGL) {
    return { r: null, camera, composer: null, pass: null, grade: null };
  }
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  r.setPixelRatio(PR);
  r.setSize(W, H);
  r.toneMapping = THREE.NoToneMapping;
  document.getElementById(elId).appendChild(r.domElement);

  const rt = new THREE.WebGLRenderTarget(W * PR, H * PR, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(r, rt);
  composer.setPixelRatio(PR);
  composer.setSize(W, H);

  const dummyScene = new THREE.Scene();
  const pass = new RenderPass(dummyScene, camera);
  composer.addPass(pass);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.44, 0.48, 0.62));

  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, gain: { value: 1.0 } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */`
      varying vec2 vUv;
      uniform sampler2D tDiffuse;
      uniform float gain;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec3 c = texture2D(tDiffuse, vUv).rgb * gain;
        vec2 q = vUv - 0.5;
        c *= 1.0 - dot(q, q) * 0.72;              // subtle documentary vignette
        c = c / (1.0 + c * 0.24);                  // soft highlight shoulder
        c += (h(gl_FragCoord.xy) - 0.5) * (1.0 / 255.0); // static sub-LSB dither (no inter-frame grain)
        gl_FragColor = vec4(max(c, 0.0), 1.0);
      }
    `,
  });
  composer.addPass(grade);
  return { r, camera, composer, pass, grade };
}

const VA = mkChain('stage');
const VB = mkChain('stage2');

// ================= Build All 5 Custom 3D Spaces =================
const SPACES = {
  radar:    buildRadarSpace(),
  exterior: buildExteriorSpace(),
  cockpit:  buildCockpitSpace(),
  mcp:      buildMcpSpace(),
  runway:   buildRunwaySpace(),
  backyard: buildBackyardSpace(),
  forensic: buildForensicSpace(),
};

const overlay = createOverlay(document.getElementById('ov'), PR);

function applyCam(cam, spec, t) {
  cam.fov = spec.fov;
  cam.position.copy(spec.pos);
  cam.lookAt(spec.look);
  cam.updateProjectionMatrix();
  if (spec.shake) {
    cam.rotateY(spec.shake * wob(t, 12.5, 0.7));
    cam.rotateX(spec.shake * wob(t, 14.1, 2.9));
  }
  cam.updateMatrixWorld();
}

function renderSpaceView(V, shot, t) {
  const sp = SPACES[shot.space];
  const meta = sp.update(t, shot.id);
  const spec = sp.camAt(t, shot.id);
  applyCam(V.camera, spec, t);

  if (sp.u && sp.u.camPos) sp.u.camPos.value.copy(V.camera.position);
  if (sp.sky && sp.sky.group) sp.sky.group.position.copy(V.camera.position);
  if (sp.slip && shot.space === 'exterior') sp.slip.uniforms.center.value.copy(V.camera.position);

  if (!NOGL) {
    V.pass.scene = sp.scene;
    V.grade.uniforms.gain.value = shot.space === 'cockpit' ? 0.94 : shot.space === 'mcp' ? 1.08 : 1.02;
    V.composer.render();
  }
  return meta;
}

// ================= Deterministic Frame Entrypoint =================
window.DUR = DUR;
window.EV = buildEvents();

window.render = function render(t) {
  const clampedT = clamp(t, 0, DUR);
  const shot = shotAt(clampedT);
  const wipe = WIPES.find(w => clampedT >= w.t - w.d / 2 && clampedT < w.t + w.d / 2);

  let meta;
  let wipeInfo = null;

  if (wipe) {
    const beforeShot = shotAt(wipe.t - 0.002);
    const afterShot = shotAt(wipe.t + 0.002);
    renderSpaceView(VB, beforeShot, clampedT);
    meta = renderSpaceView(VA, afterShot, clampedT);

    const k = eio(seg(clampedT, wipe.t - wipe.d / 2, wipe.t + wipe.d / 2));
    if (!NOGL) {
      stage2.style.display = 'block';
      if (wipe.dir === 'tb') {
        const y = k * H;
        stage2.style.clipPath = `inset(${y.toFixed(1)}px 0 0 0)`;
        wipeInfo = { dir: 'tb', pos: y };
      } else {
        const x = k * W;
        stage2.style.clipPath = `inset(0 0 0 ${x.toFixed(1)}px)`;
        wipeInfo = { dir: 'lr', pos: x };
      }
    } else {
      wipeInfo = { dir: wipe.dir, pos: k * (wipe.dir === 'tb' ? H : W) };
    }
    overlay.renderOverlay(clampedT, afterShot.id, VA.camera, meta, wipeInfo);
  } else {
    if (!NOGL) stage2.style.display = 'none';
    meta = renderSpaceView(VA, shot, clampedT);
    overlay.renderOverlay(clampedT, shot.id, VA.camera, meta, null);
  }
};

window.TEXTS = () => overlay.getTexts();

// Load OFL self-hosted fonts before marking window.READY = true
await Promise.all([
  document.fonts.load('200 64px "Plex"', 'Flight 1282'),
  document.fonts.load('300 29px "Plex"', 'Alaska Airlines'),
  document.fonts.load('300 15px "JBM"', '17:07:00 PST 14,830 FT'),
]).catch(() => {});

window.render(0);
window.READY = true;
