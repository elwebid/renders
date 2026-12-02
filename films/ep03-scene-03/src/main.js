// Episode 3, Scene 3: "How a Door Plug Locks — And Escapes" (90.0 s, 1920x1080, 24 fps)
// Exploded Teardown (styles/teardown/STYLE.md) — Three.js WebGL2 PBR + GTAO + Physical DoF + Bloom + 2D Marks Overlay.
// Everything is a pure deterministic function of time t.
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { makePost } from '/core/three/post.js';
import { clamp, lerp, seg, ss, eio, eo, track } from '/core/lib.js';
import { DUR, T, CAM, buildEvents } from './timeline.js';
import { createStudioEnv, createMaterials } from './materials.js';
import {
  DIM, buildFuselage, buildPlug, buildActiveDoor,
  buildInsulation, buildCabinWall, buildPressureField, buildEscapeGuides,
} from './geometry.js';
import { drawOverlay, overlayTexts, subcheck } from './overlay.js';

const W = 1920, H = 1080;
const Q = new URLSearchParams(location.search);
const NOGL = Q.has('nogl');
const SSAA = Number(Q.get('ssaa') || 1);

// ---------- camera monotone spline (zero overshoot on held macro stops!) ----------
const camKeys = CAM.map(k => {
  const [t, mode] = k;
  let eye, tgt, fov, shift;
  if (mode === 'o') {
    const [, , az, el, dist, tg, f, s] = k;
    const A = az * Math.PI / 180, E = el * Math.PI / 180;
    tgt = new THREE.Vector3(...tg);
    eye = tgt.clone().add(new THREE.Vector3(
      dist * Math.cos(E) * Math.sin(A),
      dist * Math.sin(E),
      dist * Math.cos(E) * Math.cos(A),
    ));
    fov = f; shift = s;
  } else {
    const [, , e, tg, f, s] = k;
    eye = new THREE.Vector3(...e);
    tgt = new THREE.Vector3(...tg);
    fov = f; shift = s;
  }
  return [t, [eye.x, eye.y, eye.z, tgt.x, tgt.y, tgt.z, fov, shift]];
});
const camAt = track(camKeys);
const camera = new THREE.PerspectiveCamera(26, W / H, 3.0, 3500);

// ---------- deterministic mechanical kinematics (shared by 3D scene & 2D overlay) ----------
function stateAt(t) {
  // 1. Active Emergency Exit Door (Beat 1: separates outboard +X and forward +Z, then fades out)
  const actK = eio(seg(t, T.activeSplit, 4.90));
  const activeX = lerp(4.0, 74.0, actK);
  const activeZ = lerp(0.0, 52.0, actK);
  const activeOp = 1 - ss(seg(t, 4.35, T.activeGone));

  // 2. Row 26 Interior Cabin Wall & Quilted Thermal Blanket (Beat 2: cleanly framed inside studio orbit!)
  const wallK = eio(seg(t, T.wallPeel, 12.60));
  const foilK = eio(seg(t, T.wallPeel + 0.25, 12.70));
  const wallX = lerp(0, -68, wallK);
  const foilX = lerp(0, -34, foilK);
  const wallOp = (1 - ss(seg(t, 13.30, T.wallGone))) * ss(seg(t, 6.20, 7.20));
  const foilOp = (1 - ss(seg(t, 13.40, T.wallGone))) * ss(seg(t, 6.40, 7.30));

  // 3. 63-lb MED Plug X / Y / Rotation (tracks every single retention beat cleanly!)
  let plugX = 0, plugY = 0, plugRotY = 0, plugRotZ = 0;

  // Beat 1 entrance: starts slightly inboard while active door leaves, then seats flush at X = 0
  plugX += lerp(-16.0, 0.0, eio(seg(t, 3.60, 5.00)));

  // Beat 3 overlap inspect: slides inboard (-16.0) to clearly display plug wider than hole, then slams outboard to 0 on Beat 4!
  const inspIn  = eio(seg(t, T.plugInspect, 18.00));
  const inspOut = eo(seg(t, T.plugSeat, 26.75));
  plugX += -16.0 * inspIn * (1 - inspOut);

  // Beat 5 outward mechanical push test: tiny 0.45-unit micro-impulse that rebounds dead-solid against the 12 steel pads!
  const push1 = seg(t, T.pushTest, T.pushTest + 0.65);
  const push2 = seg(t, T.pushTest + 1.15, T.pushTest + 1.80);
  const pushWave = (k) => (k > 0 && k < 1) ? Math.sin(k * Math.PI) * Math.exp(-k * 2.2) : 0;
  plugX += -1.8 * (pushWave(push1) + pushWave(push2)); // Brief cabin pressure surge trying to push, blocked solidly at X=0

  // Beat 6 upward-only escape demonstration: slides straight +Y (+8.85) clearing all 12 pads, peeks +3.2 outboard, then resets!
  const upGo   = eio(seg(t, T.slideUpA, T.slideClear));
  const upBack = eio(seg(t, T.slideDown, T.slideDown + 1.35));
  const upDemo = upGo * (1 - upBack);
  plugY += 8.85 * upDemo;
  const peekOut = ss(seg(t, 44.10, 44.80)) * (1 - ss(seg(t, 45.20, 45.90)));
  plugX += 4.5 * peekOut;

  // Beat 9 & 10: 153-Cycle Upward Ratchet Creep (62.0 -> 74.015 s)
  const creepU = seg(t, 62.00, T.creepHold);
  const cycle = 1 + 152 * Math.pow(creepU, 1.24);
  // Subtle staircase micro-ratchet + elastic pressurization pulse so viewer SEES millimeter-by-millimeter ratcheting!
  const steps = 32;
  const phase = creepU * steps;
  const stepSmooth = (Math.floor(phase) + Math.pow(phase - Math.floor(phase), 0.35)) / steps;
  const creepLift = (DIM.lipClearY - 0.24) * (0.72 * creepU + 0.28 * stepSmooth); // reaches 7.31 / 7.55 (96.8%!) at Cycle 153
  const breath = (t >= 62.0 && t < T.creepHold) ? Math.sin(phase * Math.PI * 2) * 0.45 * Math.sin(creepU * Math.PI) : 0;

  if (t >= 62.0 && t < T.f154Clear) {
    plugY += creepLift;
    plugX += -Math.max(0, breath); // Subtle inboard/outboard elastic pressurization breathing
  }

  // Beat 11 & 12: Flight 154 Lip Clearance (74.615 -> 75.50 s) & Explosive Outward Separation (75.55 -> 79.4 s)!
  if (t >= T.f154Clear) {
    const clearK = eo(seg(t, T.f154Clear, 75.45));
    const blowK  = eo(seg(t, T.f154Blowout, 79.30));
    plugY = lerp(DIM.lipClearY - 0.24, 9.05, clearK) + lerp(0, 5.2, blowK);
    plugX = lerp(0, 98.0, blowK);
    plugRotY = lerp(0, 0.22, blowK);
    plugRotZ = lerp(0, -0.11, blowK);
    // Gentle micro-float once suspended apart in austere studio stillness (80.6 -> 90.0 s)
    const stillK = ss(seg(t, 80.5, 82.0));
    plugY += stillK * 0.75 * Math.sin(t * 1.6);
  }

  // Pressure field intensity (Beat 5 steady high clamp + Beat 9-10 cyclic pulses + Beat 11 explosive blowout gust)
  const pBeat5 = ss(seg(t, T.pressureOn, T.pressureOn + 0.55)) * (1 - ss(seg(t, 35.60, T.pressureOff)));
  const pCreep = (t >= 62.2 && t < T.creepHold) ? (0.35 + 0.35 * (0.5 + 0.5 * Math.sin(phase * Math.PI * 2))) * ss(seg(t, 62.2, 63.0)) : 0;
  const pBlast = ss(seg(t, T.f154Blowout - 0.15, T.f154Blowout + 0.18)) * (1 - ss(seg(t, 77.20, 79.20)));
  const pressureAmt = clamp(Math.max(pBeat5, pCreep, pBlast * 1.25));

  // Escape guide rails & lip plane opacity (Beat 6 + Beats 9-11)
  const railBeat6 = ss(seg(t, 37.60, 38.40)) * (1 - ss(seg(t, 47.00, 48.00)));
  const lipCreep  = ss(seg(t, 62.00, 62.80)) * (1 - ss(seg(t, 76.20, 77.20)));
  const escapeAmt = clamp(Math.max(railBeat6, lipCreep));

  // Ghost retention bolts (Beats 7-8: materialize then slide inboard -X and dissolve!)
  const ghost = [0, 1, 2, 3].map(i => {
    const isUp = i < 2;
    const tIn   = isUp ? 49.40 : 54.40;
    const tPull = (isUp ? T.upperPull : T.lowerPull) + (i % 2) * 0.45;
    const aIn = ss(seg(t, tIn, tIn + 0.55));
    const pullK = eio(seg(t, tPull, tPull + 1.20));
    const aOut = 1 - ss(seg(t, tPull + 0.55, tPull + 1.35));
    return { op: aIn * aOut, pullX: -18.0 * pullK };
  });

  // Crimson bolt-bore ring glow intensity (elevated on Beats 7-12 so the 4 empty crimson holes read unmistakably!)
  const crimsonBoost = ss(seg(t, 49.20, 50.20));

  return {
    activeX, activeZ, activeOp,
    wallX, foilX, wallOp, foilOp,
    plugX, plugY, plugRotY, plugRotZ,
    cycle, creepU, pressureAmt, pBlast, escapeAmt, railBeat6, lipCreep,
    ghost, crimsonBoost,
  };
}

// ---------- optional WebGL 3D scene (skipped when ?nogl=1 for fast readcheck/events!) ----------
let renderer, scene, post, mats, key, rim, topL, underL, sweepL;
let fusData, plugData, activeDoor, insulation, cabinWall, pressureField, escapeGuides;

if (!NOGL) {
  renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(SSAA);
  renderer.setSize(W, H);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.86;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.getElementById('stage').appendChild(renderer.domElement);

  scene = new THREE.Scene();

  // Dark graphite seamless studio sweep background (STYLE.md §2–3)
  {
    const c = document.createElement('canvas'); c.width = 1920; c.height = 1080;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(900, 480, 70, 960, 540, 1280);
    gr.addColorStop(0.0, '#36383d');
    gr.addColorStop(0.45, '#232529');
    gr.addColorStop(1.0, '#0d0e10');
    g.fillStyle = gr;
    g.fillRect(0, 0, 1920, 1080);
    const bgTex = new THREE.CanvasTexture(c);
    bgTex.colorSpace = THREE.SRGBColorSpace;
    scene.background = bgTex;
  }

  // Procedural studio loft HDRI reflections (deterministic & CI-safe)
  scene.environment = createStudioEnv(renderer);
  scene.environmentIntensity = 0.38;

  // Post-processing: 4x MSAA + GTAO + physical DoF + high-threshold bloom (emitters ONLY!) + vignette
  post = makePost(renderer, scene, camera, W, H, {
    ssaa: SSAA,
    ao: true,
    aoRadius: 4.5,
    aoThickness: 4.5,
    aoScale: 1.5,
    aoAmt: 0.62,
  });
  post.bloom.strength = 0.16;
  post.bloom.radius = 0.22;
  post.bloom.threshold = 2.85;
  post.vig.uniforms.amt.value = 0.30;
  post.vig.uniforms.contrast.value = 0.08;
  post.vig.uniforms.warm.value = 0.08;

  // Studio Packshot Lighting Rig (calibrated so brushed metals & skin keep crisp speculars, never clip white!)
  RectAreaLightUniformsLib.init();
  key = new THREE.DirectionalLight('#fff1e2', 1.35);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -210, right: 210, top: 210, bottom: -210, near: 40, far: 1200 });
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.18;
  key.shadow.radius = 4;
  key.shadow.blurSamples = 6;
  scene.add(key, key.target);

  rim    = new THREE.RectAreaLight('#dfe9ff', 2.8, 280, 120); scene.add(rim);
  topL   = new THREE.RectAreaLight('#ffffff', 0.35, 360, 360); scene.add(topL);
  underL = new THREE.DirectionalLight('#ffeedc', 0.0); scene.add(underL, underL.target); // soft interior studio fill (no glare hotspot!)
  sweepL = new THREE.RectAreaLight('#ffffff', 0.0, 36, 260);  scene.add(sweepL); // Beat 1 studio light sweep
  scene.add(new THREE.HemisphereLight('#cad6e6', '#1b1814', 0.20));

  // Invisible studio floor catching soft contact shadows
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(3600, 3600),
    new THREE.ShadowMaterial({ color: '#000000', opacity: 0.36 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -104;
  floor.receiveShadow = true;
  scene.add(floor);

  // Build all 3D mechanical sub-assemblies
  mats = createMaterials();
  fusData = buildFuselage(mats);
  plugData = buildPlug(mats);
  activeDoor = buildActiveDoor(mats);
  insulation = buildInsulation(mats);
  cabinWall = buildCabinWall(mats);
  pressureField = buildPressureField(mats);
  escapeGuides = buildEscapeGuides(mats);

  scene.add(
    fusData.group,
    plugData.group,
    activeDoor,
    insulation,
    cabinWall,
    pressureField.group,
    escapeGuides.group,
  );
}

// Anchors used by overlay.js (works identically even in ?nogl=1 mode!)
const anchors = {
  stopPads: [
    ...DIM.padYs.map(y => new THREE.Vector3(-3.8, y,  32.0)),
    ...DIM.padYs.map(y => new THREE.Vector3(-3.8, y, -32.0)),
  ],
  bolts: DIM.bolts.map(b => new THREE.Vector3(b.pos[0] - 2.6, b.pos[1], b.pos[2])),
};

function updateCameraAndLights(t) {
  const [ex, ey, ez, tx, ty, tz, fov, shift] = camAt(t);
  camera.position.set(ex, ey, ez);
  camera.fov = fov;
  camera.lookAt(tx, ty, tz);
  camera.setViewOffset(W, H, shift, 0, W, H);
  camera.updateProjectionMatrix();

  if (NOGL) return;

  const dist = Math.hypot(ex - tx, ey - ty, ez - tz);
  post.dof.focus = dist;
  // Gentle physical aperture: crystal-sharp macro subjects while softly melting distant structure
  post.dof.aper = dist < 130 ? 480 : 680;
  post.dof.maxCoc = dist < 130 ? 8.5 : 10.0;

  // Key & Rim lights maintain consistent studio relationship to the travelling camera (STYLE.md §2 & §5)
  const A = Math.atan2(ex - tx, ez - tz);
  const keyA = A - 0.72;
  key.position.set(280 * Math.sin(keyA), 340, 280 * Math.cos(keyA));
  key.target.position.set(tx, ty, tz);
  key.target.updateMatrixWorld();

  rim.position.set(440 * Math.sin(A + 2.55), 145, 440 * Math.cos(A + 2.55));
  rim.lookAt(0, 8, 0);

  topL.position.set(0, 460, 0);
  topL.lookAt(0, 0, 0);

  // Practical warm studio fill inside cabin/interior bay across interior beats
  const fillK = ss(seg(t, 8.0, 9.6)) * (1 - ss(seg(t, 76.0, 77.6)));
  underL.intensity = 1.05 * fillK;
  underL.position.set(-220, 40, -60);
  underL.target.position.set(0, 8, 0);
  underL.target.updateMatrixWorld();

  // Opening studio softbox light sweep gliding across the exterior aluminum skin (0.0 -> 4.6 s)
  const sw = seg(t, 0.0, 4.6);
  sweepL.intensity = (sw > 0 && sw < 1) ? 1.55 * Math.pow(Math.sin(Math.PI * sw), 0.75) : 0;
  sweepL.position.set(125, 40, lerp(110, -110, ss(sw)));
  sweepL.lookAt(0, 10, lerp(80, -80, ss(sw)));
}

// ---------- frame render(t) ----------
window.EV = buildEvents();
window.DUR = DUR;

window.render = (t) => {
  const st = stateAt(t);
  updateCameraAndLights(t);

  if (!NOGL) {
    // 1. Active Emergency Exit Door (Beat 1)
    activeDoor.visible = st.activeOp > 0.005;
    activeDoor.position.set(st.activeX, 0, st.activeZ);
    mats.activeSkin.opacity = st.activeOp;
    mats.activeBustle.opacity = st.activeOp;
    mats.activeAccent.opacity = st.activeOp;

    // 2. Row 26 Cabin Sidewall & Quilted Thermal Blanket (Beat 2)
    cabinWall.visible = st.wallOp > 0.005;
    cabinWall.position.set(st.wallX, 0, 0);
    mats.cabinWall.opacity = st.wallOp;
    mats.cabinTrim.opacity = st.wallOp;
    mats.row26Placard.opacity = st.wallOp;
    mats.seatFabric.opacity = st.wallOp;
    mats.seatShell.opacity = st.wallOp;

    insulation.visible = st.foilOp > 0.005;
    insulation.position.set(st.foilX, 0, 0);
    mats.foil.opacity = st.foilOp;

    // 3. 63-lb MED Plug Position & Orientation
    plugData.group.position.set(st.plugX, st.plugY, 0);
    plugData.group.rotation.set(0, st.plugRotY, st.plugRotZ);

    // 4. 12 Machined Steel Stop Pad Emissive Highlights (Beat 4 wave + Beat 5 pressure clamp + Beat 9-11 creep)
    for (let i = 0; i < 12; i++) {
      const m = mats.stopPadGlows[i];
      const wt = T.padWave + i * 0.13;
      const waveHit = ss(seg(t, wt, wt + 0.16)) * (1 - 0.55 * ss(seg(t, wt + 0.30, wt + 0.90)));
      const beat4Hold = (t >= wt && t < T.pressureOn) ? Math.max(waveHit * 3.1, 1.35 * ss(seg(t, wt, wt + 0.25))) : 0;
      const climbBoost = lerp(1.3, 3.2, ss(seg(t, T.pressureOn, 34.5))) * ss(seg(t, T.pressureOn, T.pressureOn + 0.35)) * (1 - ss(seg(t, 35.8, 36.8)));
      const lipFocus = (i === 4 || i === 3 || i === 5) ? 2.4 * st.lipCreep : 0.7 * st.lipCreep;
      const isF154 = t >= T.f154Clear && t < 80.5;
      m.emissive.set(isF154 ? '#e8382e' : '#ff6b3d');
      m.emissiveIntensity = Math.max(beat4Hold, climbBoost, lipFocus, isF154 ? 2.9 * (1 - ss(seg(t, 78.0, 80.5))) : 0);
    }

    // 5. 4 Empty Crimson Bolt Holes + 4 Ghost Retention Bolts
    for (let i = 0; i < 4; i++) {
      const bm = plugData.ghostBolts[i];
      const gh = st.ghost[i];
      bm.visible = gh.op > 0.01;
      bm.position.set(DIM.bolts[i].pos[0] - 1.4 + gh.pullX, DIM.bolts[i].pos[1], DIM.bolts[i].pos[2]);

      // Crimson bore collar pulse: vivid blooming #e8382e above bloom threshold 2.4!
      const isUp = i < 2;
      const pulled = ss(seg(t, (isUp ? T.upperPull : T.lowerPull) + (i % 2) * 0.45 + 0.25, (isUp ? T.upperPull : T.lowerPull) + (i % 2) * 0.45 + 0.85));
      const pulse = 0.90 + 0.10 * Math.sin(t * 3.8 + i * 1.1);
      mats.boltBoreRings[i].emissiveIntensity = (0.95 + 3.2 * st.crimsonBoost * (0.45 + 0.55 * pulled)) * pulse;
    }
    mats.ghostBolt.opacity = Math.max(...st.ghost.map(x => x.op)) * 0.72;

    // 6. 3D Volumetric Cabin Air Pressure Vectors
    pressureField.group.visible = st.pressureAmt > 0.01;
    if (pressureField.group.visible) {
      mats.pressureArrow.opacity = st.pressureAmt * 0.86;
      mats.pressureArrow.emissive.set(st.pBlast > 0.2 ? '#ff7c4d' : '#58b4ff');
      mats.pressureArrow.color.set(st.pBlast > 0.2 ? '#ff8b60' : '#6bc4ff');
      mats.pressureSheet.opacity = st.pressureAmt * 0.11;
      for (const a of pressureField.arrows) {
        // Continuous laminar flow moving along +X (inboard -> outboard against the plug!)
        const speed = st.pBlast > 0.1 ? 3.8 : 1.5;
        const cycleX = ((t * speed + a.phase) % 1 + 1) % 1;
        const baseX = st.pBlast > 0.1 ? lerp(-24, 62, cycleX) : lerp(-44, -12.5, cycleX);
        a.g.position.set(baseX, a.y + st.plugY * 0.25, a.z);
        const sLen = 0.7 + 0.45 * Math.sin(cycleX * Math.PI);
        a.g.scale.set(sLen, 1, 1);
      }
      pressureField.sheet.position.set(st.plugX - 11.2, st.plugY, 0);
    }

    // 7. Vertical Escape Guide Rails & Lip Clearance Laser Plane
    escapeGuides.group.visible = st.escapeAmt > 0.01;
    if (escapeGuides.group.visible) {
      mats.escapeRail.opacity = st.railBeat6 * 0.85;
      mats.lipPlane.opacity = Math.max(st.railBeat6 * 0.22, st.lipCreep * 0.34);
      const clearedNow = t >= T.f154Clear || (t >= 43.2 && t <= 46.2);
      mats.lipPlane.color.set(clearedNow ? '#e8382e' : '#ff6b3d');
      mats.lipPlane.emissive.set(clearedNow ? '#e8382e' : '#ff6b3d');
      mats.lipPlane.emissiveIntensity = clearedNow ? 2.4 : 1.65;
    }

    post.composer.render();
  }

  drawOverlay(t, camera, { st, anchors, W, H });
};

window.TEXTS = () => overlayTexts();
window.DBG = t => {
  const st = stateAt(t);
  return {
    cam: camAt(t).map(v => +v.toFixed(1)),
    plugX: +st.plugX.toFixed(2),
    plugY: +st.plugY.toFixed(2),
    cycle: +st.cycle.toFixed(1),
    pressure: +st.pressureAmt.toFixed(2),
  };
};

await document.fonts.ready;
window.SUBCHECK = subcheck();
window.render(Number(Q.get('t') || 0));
window.READY = true;
