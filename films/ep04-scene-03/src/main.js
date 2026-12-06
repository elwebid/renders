// Episode 4, Scene 3: "Five Layers, Five Cycles" (85.00 s, 1920x1080, 24 fps)
// Exploded Teardown (styles/teardown/STYLE.md) — Three.js WebGL2 PBR + GTAO + Physical DoF + Bloom + 2D Marks Overlay.
// Pure deterministic function of time t.
import * as THREE from 'three';
import { makeStudioPost } from './post_studio.js';
import { clamp, lerp, seg, ss, eio, eo, track } from '/core/lib.js';
import { DUR, T, CAM, buildEvents } from './timeline.js';
import { createStudioEnv, createMaterials } from './materials.js';
import {
  DIM,
  buildTitaniumSphere,
  buildTitanHull,
  buildAirlinerBarrel,
  buildCompressionField,
  buildAutoclaveRig,
  buildCutoffSpecimen,
} from './geometry.js';
import { drawOverlay, overlayTexts, subcheck } from './overlay.js';

const W = 1920, H = 1080;
const Q = new URLSearchParams(location.search);
const NOGL = Q.has('nogl');
const SSAA = Number(Q.get('ssaa') || 1);

// ---------- camera monotone spline (zero overshoot on held macro stops) ----------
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
const camera = new THREE.PerspectiveCamera(28, W / H, 3.0, 3500);

// ---------- deterministic physics & teardown stateAt(t) ----------
function stateAt(t) {
  // 1. Machined Titanium Sphere (Beats 1-2: 0.00 -> 12.60 s)
  const sphExitK = eio(seg(t, T.sphExit, 12.60));
  const sphX = lerp(0, -340, sphExitK);
  const sphOp = 1 - ss(seg(t, T.sphExit + 0.35, 12.55));
  const sphHemiSep = 28.0 * eio(seg(t, T.sphOpen, T.sphOpen + 1.15)) * (1 - eio(seg(t, T.sphClose - 0.55, T.sphClose + 0.35)));
  const sphRotY = lerp(-0.22, 0.28, ss(seg(t, 0.0, T.sphExit)));
  const sphVecOp = ss(seg(t, T.sphVectorsOn, T.sphVectorsOn + 0.55)) * (1 - ss(seg(t, 11.05, 11.55)));

  // 2. Titan Hull (Beats 3-4: 11.60 -> 28.65 s, then Beats 6-11: 35.75 -> 78.40 s)
  const titanIn1 = eio(seg(t, T.titanIn, 13.15));
  const titanOut1 = eio(seg(t, T.exp1Close, 28.55));
  const titanIn2 = eio(seg(t, 35.80, 37.30));
  const titanOut2 = eio(seg(t, T.cutoffTurn, 78.20));

  let titanX = 0;
  let titanOp = 0;
  if (t >= T.titanIn && t < 28.75) {
    titanX = lerp(420, 0, titanIn1) + lerp(0, -450, titanOut1);
    titanOp = ss(seg(t, T.titanIn, T.titanIn + 0.45)) * (1 - ss(seg(t, 27.60, 28.55)));
  } else if (t >= 35.70 && t < 78.60) {
    titanX = lerp(-430, 0, titanIn2) + lerp(0, -420, titanOut2);
    titanOp = ss(seg(t, 35.80, 36.40)) * (1 - ss(seg(t, 76.40, 78.20)));
  }

  // Domes, Titanium Rings & Crew (only present in Beats 3-4 before isolating carbon-fiber tube)
  const domesVisible = t >= T.titanIn && t < 28.75;
  const crewOp = domesVisible ? (1 - ss(seg(t, 19.60, 20.60))) : 0;

  // Beat 3 cabin cutaway (13.40 -> 18.80 s)
  const cabCutK = eio(seg(t, T.cabinCutOpen, T.cabinCutOpen + 1.05)) * (1 - eio(seg(t, T.cabinCutClose - 0.5, T.cabinCutClose + 0.65)));

  // Beat 4 Exploded-Axis Disassembly #1 (coaxial along X, framed inside studio width)
  const expK = (delay) => eio(seg(t, T.exp1Start + delay, T.exp1Start + delay + 1.25)) * (1 - eio(seg(t, 27.20, 28.35)));
  const expOff = {
    aftDome: -95 * expK(0.00),
    aftRing: -44 * expK(0.18),
    fwdRing:  44 * expK(0.36),
    fwdDome:  95 * expK(0.54),
  };

  // Beat 5 Airliner Composite Tension Barrel (27.60 -> 36.45 s)
  const airX = lerp(440, 0, eio(seg(t, T.airIn, 28.90))) + lerp(0, 440, eio(seg(t, T.airExit, 36.35)));
  const airOp = ss(seg(t, T.airIn, 28.20)) * (1 - ss(seg(t, T.airExit + 0.25, 36.35)));
  const airTensionOp = ss(seg(t, T.airTensionOn, T.airTensionOn + 0.55)) * (1 - ss(seg(t, T.airExit - 0.1, T.airExit + 0.4)));

  // Beat 6 4,800 PSI Compression Fatigue (37.50 -> 44.10 s)
  const compOp = ss(seg(t, T.compSlam, T.compSlam + 0.35)) * (1 - ss(seg(t, T.compEnd - 0.35, T.compEnd)));
  const fatiguePhase = Math.max(0, t - T.compSlam);
  const compFlex = compOp * (0.5 + 0.5 * Math.sin(fatiguePhase * 6.8));

  // Beat 7 5-Layer Coaxial Telescope + Beats 8-9 Sequential Autoclave Cycles 1 -> 5
  const layerState = [0, 1, 2, 3, 4].map((i) => {
    // Beat 7 telescope offsets: -115, -57.5, 0, +57.5, +115
    const tTeleIn = T.teleOpen + i * 0.16;
    const teleK = eio(seg(t, tTeleIn, tTeleIn + 1.15)) * (1 - eio(seg(t, T.teleClose - 0.45, T.teleClose + 0.45)));
    let lx = (i - 2) * 57.5 * teleK;
    let op = 1.0;

    // Beats 8-9 Sequential Autoclave Layup (L2..L5 park off-stage right and slide onto L1 one cycle at a time)
    if (t >= 51.40 && t < 66.00) {
      if (i > 0) {
        const cyc = T.cycles[i];
        const pullAway = eio(seg(t, 51.40, 51.85));
        const slideOn = eio(seg(t, cyc.layup, cyc.layup + 0.52));
        lx += lerp(0, 290, pullAway * (1 - slideOn));
        op = 1 - pullAway * (1 - ss(seg(t, cyc.layup - 0.10, cyc.layup + 0.25)));
      }
    }

    // Cutaway sector motion: Beat 3 cabin reveal (all 5 layers) + Beat 9b-10 Layer 1 reveal (L2..L5 only!)
    let cutOpenK = cabCutK;
    if (i > 0) {
      const l1Open = eio(seg(t, T.l1CutOpen, T.l1CutOpen + 1.15)) * (1 - eio(seg(t, 71.10, 72.30)));
      cutOpenK = Math.max(cutOpenK, l1Open);
    }

    // Autoclave heat / cool & cumulative residual thermal stress (Cycles 1..5)
    let heat = 0, cool = 0, cyclesEndured = 0;
    for (const c of T.cycles) {
      if (i < c.n) {
        if (t >= c.heatA && t <= c.heatB) {
          heat = Math.max(heat, Math.sin(Math.PI * seg(t, c.heatA, c.heatB)));
        }
        if (t > c.heatB && t <= c.coolB) {
          cool = Math.max(cool, Math.sin(Math.PI * seg(t, c.heatB, c.coolB)));
        }
        if (t >= c.heatA + 0.35) {
          cyclesEndured += clamp(seg(t, c.heatA + 0.35, c.coolB));
        }
      }
    }
    const stress = t >= 52.0 ? Math.pow(cyclesEndured / 5.0, 1.45) * (1 - 0.35 * ss(seg(t, 74.0, 77.0))) : 0;

    return { lx, op, cutOpenK, heat, cool, stress, cyclesEndured };
  });

  // Active autoclave cycle telemetry (0 = pre-autoclave, 1..5 = current cycle)
  let activeCycle = 0;
  let cyclePhase = 'IDLE';
  let scanPos = -120;
  let scanOp = 0;
  let coilHeat = 0;
  for (const c of T.cycles) {
    if (t >= c.layup) {
      activeCycle = c.n;
      if (t < c.heatA) {
        cyclePhase = 'LAYUP';
      } else if (t <= c.heatB) {
        cyclePhase = 'HEAT';
        const u = seg(t, c.heatA, c.heatB);
        coilHeat = Math.sin(Math.PI * u);
        scanOp = Math.sin(Math.PI * u);
        scanPos = lerp(-122, 122, u);
      } else if (t <= c.coolB + 0.15) {
        cyclePhase = 'COOL';
        const u = seg(t, c.heatB, c.coolB);
        scanOp = 0.7 * Math.sin(Math.PI * u);
        scanPos = lerp(122, -122, u);
      } else {
        cyclePhase = 'CURED';
      }
    }
  }

  // Autoclave chamber rig visibility (51.50 -> 65.50 s, lifts clear before Layer 1 macro)
  const autoK = eio(seg(t, T.autoIn, T.autoIn + 0.85)) * (1 - eio(seg(t, T.autoOut, T.autoOut + 1.05)));
  const autoOp = ss(seg(t, T.autoIn, T.autoIn + 0.55)) * (1 - ss(seg(t, T.autoOut + 0.25, T.autoOut + 1.00)));

  // Beat 11-12 Manufacturing Cutoff Specimen (73.125 -> 85.00 s)
  const cutVisible = t >= T.sawSlice - 0.15;
  const sawPlaneOp = ss(seg(t, T.sil2A, T.sil2A + 0.35)) * (1 - ss(seg(t, T.sawSlice + 1.45, T.sawSlice + 2.05)));
  const sawPlaneY = lerp(85, -85, eio(seg(t, T.sawSlice, T.sawSlice + 1.35)));

  // Cutoff glides from cylinder forward collar (x=+101.5, y=0) to upright foreground studio specimen (x=0, y=-44)
  const cutMoveK = eio(seg(t, T.cutoffTurn, 78.30));
  const cutStandK = eio(seg(t, T.cutoffTurn + 0.20, 78.40));
  const cutOp = ss(seg(t, T.sawSlice, T.sawSlice + 0.35));

  // Beat 12 Radial Seam Peel (79.375 -> 81.80 s)
  const peelK = eio(seg(t, T.seamPeel, T.seamPeel + 1.90));
  const floatK = ss(seg(t, 81.40, 82.60));

  return {
    sphX, sphOp, sphHemiSep, sphRotY, sphVecOp,
    titanX, titanOp, domesVisible, crewOp, expOff,
    airX, airOp, airTensionOp,
    compOp, compFlex,
    layerState,
    activeCycle, cyclePhase, scanPos, scanOp, coilHeat, autoK, autoOp,
    cutVisible, sawPlaneOp, sawPlaneY, cutMoveK, cutStandK, cutOp, peelK, floatK,
  };
}

// ---------- optional WebGL 3D scene (skipped when ?nogl=1 for fast readcheck/events!) ----------
let renderer, scene, post, mats, key, rim, topL, underL, sweepL;
let sphData, titanData, airData, compData, autoData, cutoffData;

if (!NOGL) {
  renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(SSAA);
  renderer.setSize(W, H);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.90;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.getElementById('stage').appendChild(renderer.domElement);

  scene = new THREE.Scene();

  // Dark graphite seamless studio sweep background (STYLE.md §2-3)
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

  scene.environment = createStudioEnv(renderer);
  scene.environmentIntensity = 0.42;

  post = makeStudioPost(renderer, scene, camera, W, H, { aoAmt: 0.46 });
  post.bloom.strength = 0.20;
  post.bloom.radius = 0.28;
  post.bloom.threshold = 2.60;
  post.vig.uniforms.amt.value = 0.30;
  post.vig.uniforms.contrast.value = 0.08;
  post.vig.uniforms.warm.value = 0.08;

  key = new THREE.DirectionalLight('#fff2e4', 1.45);
  key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536);
  Object.assign(key.shadow.camera, { left: -360, right: 360, top: 280, bottom: -280, near: 40, far: 1400 });
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.18;
  key.shadow.radius = 2.5;
  key.shadow.blurSamples = 3;
  scene.add(key, key.target);

  // Fast directional rim & top fill + studio sweep SpotLight (avoids slow LTC RectAreaLight shaders on SwiftShader)
  rim    = new THREE.DirectionalLight('#cce0ff', 1.55); scene.add(rim, rim.target);
  topL   = new THREE.DirectionalLight('#ffffff', 0.42); scene.add(topL, topL.target);
  underL = new THREE.DirectionalLight('#ffeedc', 0.0); scene.add(underL, underL.target);
  sweepL = new THREE.SpotLight('#ffffff', 0.0, 500, 0.38, 0.85, 1.0);
  scene.add(sweepL, sweepL.target);
  scene.add(new THREE.HemisphereLight('#cfd9e8', '#1c1915', 0.28));

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(1200, 1200, 20, 20),
    new THREE.ShadowMaterial({ color: '#000000', opacity: 0.38, depthWrite: false }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -110;
  floor.receiveShadow = true;
  scene.add(floor);

  mats = createMaterials();
  sphData = buildTitaniumSphere(mats);
  titanData = buildTitanHull(mats);
  airData = buildAirlinerBarrel(mats);
  compData = buildCompressionField(mats);
  autoData = buildAutoclaveRig(mats);
  cutoffData = buildCutoffSpecimen(mats);

  scene.add(
    sphData.group,
    titanData.group,
    airData.group,
    compData.group,
    autoData.group,
    cutoffData.group,
  );
}

// Anchors used by overlay.js (identical in ?nogl=1 mode!)
const anchors = {
  sphWall: () => new THREE.Vector3(0, 32, 65),
  sphIso: () => new THREE.Vector3(52, 48, 52),
  cabinLenA: () => new THREE.Vector3(-DIM.CYL_LEN * 0.5, 68, 36),
  cabinLenB: () => new THREE.Vector3(DIM.CYL_LEN * 0.5, 68, 36),
  crewSeat: () => new THREE.Vector3(0, 16, 12),
  wallA: (x) => new THREE.Vector3(x, 24, DIM.R_IN),
  wallB: (x) => new THREE.Vector3(x, 24, DIM.R_OUT),
  airSkin: () => new THREE.Vector3(18, 42, DIM.AIR_R_OUT),
  compBody: () => new THREE.Vector3(24, 34, DIM.R_OUT + 12),
  l1Stress: () => new THREE.Vector3(12, 22, DIM.R_IN + 1.5),
  cutoffBody: (st) => new THREE.Vector3(lerp(101.5, 0, st.cutMoveK) + 12, lerp(0, -24, st.cutMoveK) + 52, 16),
  seamDefect: (peelK) => new THREE.Vector3(10, 16 + peelK * 14, 14),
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
  post.dof.aper = dist < 240 ? 1800 : 1200;
  post.dof.maxCoc = 8.5;

  const A = Math.atan2(ex - tx, ez - tz);
  const keyA = A - 0.72;
  key.position.set(310 * Math.sin(keyA), 360, 310 * Math.cos(keyA));
  key.target.position.set(tx, ty, tz);
  key.target.updateMatrixWorld();

  rim.position.set(460 * Math.sin(A + 2.55), 155, 460 * Math.cos(A + 2.55));
  rim.target.position.set(0, 10, 0);
  rim.target.updateMatrixWorld();

  topL.position.set(0, 480, 0);
  topL.target.position.set(0, 0, 0);
  topL.target.updateMatrixWorld();

  // Practical interior bore fill for sphere interior, cabin cutaway, Layer 1 macro, and cutoff seam inspection
  const boreFill = Math.max(
    ss(seg(t, 2.0, 3.0)) * (1 - ss(seg(t, 4.8, 5.6))),
    ss(seg(t, 13.0, 14.5)) * (1 - ss(seg(t, 19.0, 20.5))),
    ss(seg(t, 64.0, 65.5)),
  );
  underL.intensity = 1.25 * boreFill;
  underL.position.set(160, 48, 220);
  underL.target.position.set(0, 4, 0);
  underL.target.updateMatrixWorld();

  // Opening studio softbox light sweep across the machined titanium sphere (0.0 -> 3.6 s)
  const sw = seg(t, 0.0, 3.6);
  sweepL.intensity = (sw > 0 && sw < 1) ? 2.4 * Math.pow(Math.sin(Math.PI * sw), 0.75) : 0;
  sweepL.position.set(lerp(-140, 140, ss(sw)), 55, 165);
  sweepL.target.position.set(lerp(-90, 90, ss(sw)), 0, 0);
  sweepL.target.updateMatrixWorld();
}

// ---------- frame render(t) ----------
window.EV = buildEvents();
window.DUR = DUR;

window.render = (t) => {
  const st = stateAt(t);
  updateCameraAndLights(t);

  if (!NOGL) {
    // 1. Machined Titanium Sphere
    sphData.group.visible = st.sphOp > 0.005;
    if (sphData.group.visible) {
      sphData.group.position.set(st.sphX, 0, 0);
      sphData.group.rotation.y = st.sphRotY;
      sphData.leftHemi.position.x = -st.sphHemiSep;
      sphData.rightHemi.position.x = st.sphHemiSep;

      mats.vecCyan.opacity = Math.max(st.sphVecOp * 0.88, st.airTensionOp * 0.88);
      sphData.arrowGroup.visible = st.sphVecOp > 0.01;
      if (sphData.arrowGroup.visible) {
        for (const a of sphData.arrows) {
          const cycle = ((t * 0.85 + a.phase) % 1 + 1) % 1;
          const rad = lerp(144, 108, cycle);
          a.mesh.position.copy(a.dirOut).multiplyScalar(rad);
        }
      }
    }

    // 2. Titan 5-Layer Hull + Titanium Rings & Domes + 5 Seated Crew
    titanData.group.visible = st.titanOp > 0.005;
    if (titanData.group.visible) {
      titanData.group.position.set(st.titanX, 0, 0);
      const sy = 1.0 - 0.018 * st.compFlex;
      titanData.group.scale.set(1, sy, sy);

      titanData.fwdDome.visible = st.domesVisible;
      titanData.fwdRing.visible = st.domesVisible;
      titanData.aftRing.visible = st.domesVisible;
      titanData.aftDome.visible = st.domesVisible;
      titanData.fwdDome.position.x = st.expOff.fwdDome;
      titanData.fwdRing.position.x = st.expOff.fwdRing;
      titanData.aftRing.position.x = st.expOff.aftRing;
      titanData.aftDome.position.x = st.expOff.aftDome;

      titanData.cabinGroup.visible = st.crewOp > 0.01;

      // 5 Co-bonded Carbon Layers (keep fully opaque unless actively fading cutaway!)
      for (let i = 0; i < 5; i++) {
        const ls = st.layerState[i];
        const lObj = titanData.layers[i];
        lObj.group.visible = ls.op > 0.01;
        lObj.group.position.x = ls.lx;

        // Cutaway arc peels upward/toward camera and hides cleanly once past edge (opaque = zero overdraw!)
        const cutDist = 115 * ls.cutOpenK;
        const postSlice = t >= T.sawSlice;
        lObj.cutMesh.position.set(0, cutDist * 0.65, cutDist * 0.75);
        const cutVis = ls.op > 0.01 && ls.cutOpenK < 0.72;
        lObj.cutMesh.visible = !postSlice && cutVis;
        lObj.rearCutMesh.visible = postSlice && cutVis;

        // Thermal heat/cool glow + permanent cumulative Layer 1 residual thermal stress (weave stays visible!)
        const eHeat = ls.heat * 0.58;
        const eCool = ls.cool * 0.42;
        const eStress = ls.stress * 0.42;
        const totalE = Math.max(eHeat, eCool, eStress);
        const col = eHeat >= Math.max(eCool, eStress)
          ? new THREE.Color('#ff7226')
          : eCool > eStress
            ? new THREE.Color('#4db0ff')
            : new THREE.Color('#e84226');

        mats.carbonLayers[i].emissive.copy(col);
        mats.carbonLayers[i].emissiveIntensity = totalE;
        mats.carbonCutaway[i].emissive.copy(col);
        mats.carbonCutaway[i].emissiveIntensity = totalE;
      }

      // 4 interlaminar seam stress rings (flash during 4,800 PSI fatigue & glow in Layer 1 macro)
      const stressVisible = st.compOp > 0.02 || t >= 58.0;
      const stressGlow = Math.max(
        st.compFlex * 2.2,
        ss(seg(t, 63.0, 65.5)) * (1 - ss(seg(t, 73.5, 76.0))) * 1.85,
      );
      mats.stressRing.opacity = stressVisible ? clamp(stressGlow * 0.45) : 0;
      mats.stressRing.emissiveIntensity = stressGlow * 1.45;
      for (let i = 0; i < 4; i++) {
        titanData.seamRings[i].visible = stressVisible && st.layerState[i + 1].op > 0.5;
      }
    }

    // 3. Composite Airliner Tension Barrel
    airData.group.visible = st.airOp > 0.005;
    if (airData.group.visible) {
      airData.group.position.set(st.airX, 0, 0);
      mats.airlinerHoopGlow.opacity = st.airTensionOp * 0.72;
      mats.airlinerHoopGlow.emissiveIntensity = st.airTensionOp * 2.4;
      mats.vecCyan.opacity = Math.max(st.sphVecOp * 0.88, st.airTensionOp * 0.88);
      for (const a of airData.arrows) {
        a.mesh.visible = st.airTensionOp > 0.01;
        if (a.mesh.visible) {
          const cycle = ((t * 0.90 + a.phase) % 1 + 1) % 1;
          const rad = lerp(DIM.AIR_R_OUT + 2, DIM.AIR_R_OUT + 24, cycle);
          a.mesh.position.set(a.ax, a.dirOut.y * rad, a.dirOut.z * rad);
        }
      }
    }

    // 4. 4,800 PSI Inward Hydrostatic Compression Field
    compData.group.visible = st.compOp > 0.005;
    if (compData.group.visible) {
      mats.vecCrimson.opacity = st.compOp * 0.90;
      for (const a of compData.arrows) {
        const cycle = ((t * 1.35 + a.phase) % 1 + 1) % 1;
        const rad = lerp(148, DIM.R_OUT + 42, cycle);
        a.mesh.position.set(a.ax, a.dirOut.y * rad, a.dirOut.z * rad);
      }
      const sRing = 1.0 - 0.05 * st.compFlex;
      for (const r of compData.rings) r.scale.set(1, sRing, sRing);
    }

    // 5. Open Studio Autoclave Rig
    autoData.group.visible = st.autoOp > 0.005;
    if (autoData.group.visible) {
      autoData.group.position.set(0, lerp(180, 0, st.autoK), 0);
      mats.autoclaveCoil.emissiveIntensity = st.coilHeat * 2.55;
      mats.autoclaveScan.opacity = st.scanOp * 0.78;
      autoData.scanRing.position.x = st.scanPos;
    }

    // 6. Sliced 120-deg Manufacturing Cutoff + 4 Seam Anomalies + Saw Plane
    cutoffData.group.visible = st.cutVisible;
    if (cutoffData.group.visible) {
      mats.sawPlane.opacity = st.sawPlaneOp * 0.72;
      cutoffData.sawPlane.position.set(79.5, st.sawPlaneY, 0);

      // Move smoothly from forward cylinder end (+101.5, 0, 0) to upright foreground studio pedestal (0, -24, 0)
      const cx = lerp(101.5, 0, st.cutMoveK);
      const cy = lerp(0, -24, st.cutMoveK) + st.floatK * 1.1 * Math.sin(t * 1.7);
      cutoffData.pivot.position.set(cx, cy, 0);

      // Align with cylinder cutaway orientation at t=73.125, then rotate upright around X & turn 3/4 toward camera
      const initRotX = Math.PI * 0.5 - (DIM.CUT_THETA0 + DIM.CUT_ARC * 0.5);
      cutoffData.pivot.rotation.set(
        lerp(initRotX, 0.0, st.cutStandK),
        lerp(0.0, 0.24, st.cutStandK),
        0,
      );

      // Peel the 5 curved layers radially apart in Beat 12 (exposing the 4 seam anomaly plates!)
      const radOffsets = [-19.0, -9.5, 0.0, 10.5, 22.0];
      const zOffsets = [-12.0, -6.0, 0.0, 6.0, 12.0];
      for (let i = 0; i < 5; i++) {
        cutoffData.layers[i].mesh.position.set(0, radOffsets[i] * st.peelK, zOffsets[i] * st.peelK);
        if (i === 0) {
          mats.cutoffLayers[0].emissive.set('#e84226');
          mats.cutoffLayers[0].emissiveIntensity = 0.45 * st.cutOp;
        }
      }

      // 4 inter-layer seam anomaly plates sit centered in each peeled gap!
      for (let i = 0; i < 4; i++) {
        const yMid = 0.5 * (radOffsets[i] + radOffsets[i + 1]);
        const zMid = 0.5 * (zOffsets[i] + zOffsets[i + 1]);
        cutoffData.seams[i].mesh.visible = st.peelK > 0.04;
        cutoffData.seams[i].mesh.position.set(0, yMid * st.peelK, zMid * st.peelK);
        mats.seamAnomalies[i].opacity = st.cutOp * ss(seg(st.peelK, 0.08, 0.55));
        mats.seamAnomalies[i].emissiveIntensity = 1.85 * st.peelK;
      }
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
    sphX: +st.sphX.toFixed(1),
    titanX: +st.titanX.toFixed(1),
    activeCycle: st.activeCycle,
    cyclePhase: st.cyclePhase,
    peelK: +st.peelK.toFixed(2),
  };
};

await document.fonts.ready;
window.SUBCHECK = subcheck();
window.render(Number(Q.get('t') || 0));
window.READY = true;
