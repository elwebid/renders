// Episode 5, Scene 3: "Flaw #2: The Unlogged Micro-Defect" (90.000 s, 1920x1080, 24 fps)
// Exploded Teardown (styles/teardown/STYLE.md) — Three.js WebGL2 PBR + Contact AO + Physical DoF + Bloom + 2D Marks Overlay.
// Pure deterministic function of time t. All 3 forensic specimens share one continuous studio floor.
import * as THREE from 'three';
import { makeStudioPost } from './post_studio.js';
import { clamp, lerp, seg, ss, eio, eo, track } from '/core/lib.js';
import { DUR, T, CAM, buildEvents } from './timeline.js';
import { createStudioEnv, createMaterials } from './materials.js';
import {
  STATION_POS,
  buildDaliStation,
  buildFlight1282Station,
  buildTitanStation,
  buildStudioSynthesisProps,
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
const camera = new THREE.PerspectiveCamera(28, W / H, 2.5, 4200);

// ---------- deterministic physics & teardown stateAt(t) ----------
function stateAt(t) {
  // === Station 1: MV Dali (Terminal Block 381 & Wire 1) ===
  const daliCoverK = eio(seg(t, T.daliCoverOpen, T.daliCoverOpen + 1.15));
  const daliCoverX = 14.5 * daliCoverK; // slides cleanly off +X exposing spring chamber
  const daliCoverOp = 1 - ss(seg(t, T.daliCoverOpen + 1.0, T.daliCoverOpen + 1.7));

  // Vibration (12.6 -> 16.2 s) shakes Wire 1 pin until it extracts completely free at 16.2 s
  const vibEnv = ss(seg(t, T.daliVibStart, T.daliVibStart + 0.5)) * (1 - ss(seg(t, T.daliWireFree, T.daliWireFree + 0.35)));
  const vibY = vibEnv * (0.48 * Math.sin(t * 58.0) + 0.22 * Math.sin(t * 97.0));
  const vibZ = vibEnv * 0.26 * Math.sin(t * 43.0);
  const freeK = eo(seg(t, T.daliWireFree, T.daliWireFree + 1.05));
  const daliWireY = 24.8 + vibY + 13.5 * freeK; // lifts completely out of clamp throat!
  const daliWireZ = 12.0 + vibZ + 1.6 * freeK;
  const daliJawRot = -0.14 + 0.08 * vibEnv * Math.sin(t * 58.0) + 0.16 * freeK;
  const daliHotspot = ss(seg(t, T.daliHotspotOn, T.daliHotspotOn + 0.5)) * (1 - 0.55 * ss(seg(t, T.daliWireFree + 0.2, T.daliWireFree + 1.0)));

  // === Station 2: Flight 1282 (MED Door Plug) ===
  const fWallPeelK = eio(seg(t, T.fWallPeel, T.fWallPeel + 1.65));
  const fWallOp = 1 - ss(seg(t, T.fWallPeel + 0.9, T.fWallPeel + 2.0));

  // 4 retention bolts back out (-X inboard) & vanish cleanly between 24.6 -> 27.2 s
  const boltOutKs = [0, 1, 2, 3].map(i => eio(seg(t, T.fBoltsOut + i * 0.32, T.fBoltsOut + i * 0.32 + 1.15)));
  const boltGlow = ss(seg(t, T.fBoltsOut + 0.4, T.fBoltsOut + 1.8));

  // 153-flight stepped upward ratchet creep (31.2 -> 37.8 s) -> pause at lip (38.8..39.8) -> blowout (39.8 s)!
  let plugY = 0;
  let flightNum = 0;
  if (t >= T.fCreepStart && t < T.fBlowout) {
    const u = clamp(seg(t, T.fCreepStart, T.fCreepEnd));
    // Subtle 14-step mechanical ratchet curve across 153 normal flights up to 7.45 (razor-close to 7.55 lip!)
    const stepped = Math.min(1, (Math.floor(u * 14) + ss((u * 14) % 1)) / 14);
    plugY = 7.45 * (0.45 * u + 0.55 * stepped);
    flightNum = Math.min(153, Math.max(1, Math.round(lerp(1, 153, u))));
  } else if (t >= T.fBlowout) {
    const bk = eo(seg(t, T.fBlowout, T.fBlowout + 1.0));
    plugY = 7.45 + 1.65 + 4.5 * bk; // clears lip completely!
    flightNum = 154;
  }
  const blowoutK = eo(seg(t, T.fBlowout, T.fBlowout + 1.35));
  const plugX = 76.0 * blowoutK;
  const plugZ = 56.0 * blowoutK; // offsets cleanly beside fuselage silhouette in closing wide shot!
  const plugRotZ = -0.14 * blowoutK;
  const plugRotY = 0.22 * blowoutK;
  const pressureOp = ss(seg(t, T.fBlowout - 0.05, T.fBlowout + 0.25)) * (1 - ss(seg(t, T.fBlowout + 2.8, T.fBlowout + 4.2)));
  const escapeRailOp = ss(seg(t, T.fCreepStart - 0.6, T.fCreepStart + 0.4)) * (1 - ss(seg(t, T.fBlowout + 0.2, T.fBlowout + 1.2)));

  // === Station 3: OceanGate Titan (5-Layer Carbon Hull, Voids, Dust, Dive 88 Buckling) ===
  const tRingsSlideK = eio(seg(t, T.tRingsSlide, T.tRingsSlide + 1.35));
  const tRingsX = 36.0 * tRingsSlideK;
  const tCutPeelK = eio(seg(t, T.tCutPeel, T.tCutPeel + 1.45));
  // Outer cutaway arcs L3..L5 peel open radially to expose Layer 1/2 void seam completely!
  const tCutExitOp = 1 - 0.65 * ss(seg(t, T.tCutPeel + 0.6, T.tCutPeel + 1.6));

  // Dive 80 split: Layer 2 upper arc separates radially & clearly opens the void gap!
  const dive80K = eio(seg(t, T.tDive80Split, T.tDive80Split + 0.95));
  const l2GapRad = 12.8 * dive80K;

  // Dives 81-87 shear rubbing & 160 instanced adhesive dust particles grinding inside voids
  const dustProg = clamp(seg(t, T.tDustStart, T.tDustEnd));
  const shearEnv = ss(seg(t, T.tDustStart, T.tDustStart + 0.4)) * (1 - ss(seg(t, T.tDustEnd, T.tDustEnd + 0.4)));
  const shearX = shearEnv * 2.4 * Math.sin(t * 14.0);
  const shearPhase = Math.max(0, t - T.tDustStart) * 5.2;

  // Depth counter ticking Dive 80 -> Dive 88 (3,346 m)
  let diveNum = 0, depthM = 0;
  if (t >= T.tDive80Split && t < T.tDustStart) {
    diveNum = 80; depthM = 2800;
  } else if (t >= T.tDustStart && t < T.tBuckleSnap) {
    const u = clamp(seg(t, T.tDustStart, T.tBuckleSnap));
    diveNum = Math.min(88, 80 + Math.floor(u * 8));
    depthM = Math.round(lerp(2800, 3346, ss(seg(t, T.tHydroIn, T.tBuckleSnap))));
  } else if (t >= T.tBuckleSnap) {
    diveNum = 88; depthM = 3346;
  }

  // Dive 88 Hydrostatic Vectors & Instantaneous Millisecond Local Buckling Collapse!
  const hydroOp = ss(seg(t, T.tHydroIn, T.tHydroIn + 0.7)) * (1 - ss(seg(t, T.tBuckleSnap + 2.8, T.tBuckleSnap + 4.2)));
  const buckleAmt = eo(seg(t, T.tBuckleSnap, T.tBuckleSnap + 0.22)); // snappy millisecond collapse!

  // === Floor Synthesis Props (Beats 11-14) ===
  const marginVis = ss(seg(t, T.marginIn, T.marginIn + 0.7));
  const marginDrainK = eio(seg(t, T.marginDrain, T.marginDrain + 3.2));
  const marginLevel = Math.max(0.012, 1.0 - marginDrainK); // drains from 100% -> ~0% empty crimson sliver!

  const scanIn = ss(seg(t, T.scanIn, T.scanIn + 0.75));
  const fractureK = eo(seg(t, T.scanFracture, T.scanFracture + 0.85));

  return {
    daliCoverX, daliCoverOp, daliWireY, daliWireZ, daliJawRot, daliHotspot, vibEnv,
    fWallPeelK, fWallOp, boltOutKs, boltGlow, plugY, plugX, plugZ, plugRotZ, plugRotY, flightNum, pressureOp, escapeRailOp,
    tRingsX, tCutPeelK, tCutExitOp, dive80K, l2GapRad, dustProg, shearX, shearPhase, diveNum, depthM, hydroOp, buckleAmt,
    marginVis, marginLevel, marginDrainK, scanIn, fractureK,
  };
}

// ---------- optional WebGL 3D scene (skipped with ?nogl=1 for fast readcheck/events!) ----------
let renderer, scene, post, mats, key, rim, topL, fillL, sweepL;
let dali, flight, titan, synth;

if (!NOGL) {
  renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(SSAA);
  renderer.setSize(W, H);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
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
    g.fillStyle = gr; g.fillRect(0, 0, 1920, 1080);
    const bgTex = new THREE.CanvasTexture(c);
    bgTex.colorSpace = THREE.SRGBColorSpace;
    scene.background = bgTex;
  }

  scene.environment = createStudioEnv(renderer);
  scene.environmentIntensity = 0.72;

  post = makeStudioPost(renderer, scene, camera, W, H, { aoAmt: 0.36 });
  post.bloom.strength = 0.24;
  post.bloom.radius = 0.30;
  post.bloom.threshold = 2.55;
  post.vig.uniforms.amt.value = 0.26;
  post.vig.uniforms.contrast.value = 0.08;
  post.vig.uniforms.warm.value = 0.08;

  key = new THREE.DirectionalLight('#fff4e8', 1.80);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -640, right: 640, top: 380, bottom: -380, near: 60, far: 2600 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.14;
  key.shadow.radius = 3.5;
  scene.add(key, key.target);

  rim = new THREE.DirectionalLight('#d8e8ff', 1.25);
  topL = new THREE.DirectionalLight('#f2f6fc', 0.68);
  topL.position.set(0, 720, 60);
  fillL = new THREE.PointLight('#ffeeda', 0, 680, 1.1);
  sweepL = new THREE.DirectionalLight('#fff8f0', 0);
  scene.add(rim, topL, fillL, sweepL, new THREE.HemisphereLight('#d4e0f0', '#2a2620', 0.44));

  // Invisible shadow-catching studio floor (depthWrite: false eliminates horizon corner / AO seam!)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(8000, 8000),
    new THREE.ShadowMaterial({ color: '#000000', opacity: 0.36, depthWrite: false }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  mats = createMaterials();
  dali = buildDaliStation(mats);
  flight = buildFlight1282Station(mats);
  titan = buildTitanStation(mats);
  synth = buildStudioSynthesisProps(mats);
  scene.add(dali.root, flight.root, titan.root, synth.group);
}

// ---------- deterministic render(t) ----------
window.EV = buildEvents();
window.DUR = DUR;
window.TEXTS = () => overlayTexts();
window.SUBCHECK = subcheck();

window.render = (t) => {
  const st = stateAt(t);
  const [ex, ey, ez, tx, ty, tz, fov, shift] = camAt(t);
  camera.position.set(ex, ey, ez);
  camera.fov = fov;
  camera.lookAt(tx, ty, tz);
  camera.setViewOffset(W, H, shift, 0, W, H);
  camera.updateProjectionMatrix();

  let anchors = null;
  if (!NOGL) {
    // Frustum visibility optimization for snappy SwiftShader rendering (zero pops!)
    dali.root.visible   = (t <= 22.8 || t >= 63.8);
    flight.root.visible = (t <= 7.8  || (t >= 17.5 && t <= 48.2) || t >= 63.8);
    titan.root.visible  = (t <= 7.8  || t >= 43.2);
    synth.group.visible = (t >= 64.5);

    // 1. Update Station 1 (Dali)
    dali.coverGroup.position.x = st.daliCoverX;
    dali.coverGroup.visible = st.daliCoverOp > 0.01;
    mats.polyamideCover.transparent = st.daliCoverOp < 0.99;
    mats.polyamideCover.opacity = st.daliCoverOp;
    dali.wire1.group.position.set(0, st.daliWireY, st.daliWireZ);
    dali.heroSpringJaw.rotation.x = st.daliJawRot;
    const pulse = 0.8 + 0.2 * Math.sin(t * 16.0);
    dali.hotspotSprite.material.opacity = st.daliHotspot * 0.92 * pulse;
    mats.hotspot.opacity = st.daliHotspot;
    mats.hotspot.emissiveIntensity = st.daliHotspot * 3.4 * pulse;
    dali.hotspotLight.intensity = st.daliHotspot * 3.8 * pulse;

    // 2. Update Station 2 (Flight 1282)
    flight.cabinGroup.position.set(-48 * st.fWallPeelK, 0, 34 * st.fWallPeelK);
    flight.cabinGroup.visible = st.fWallOp > 0.01;
    mats.cabinWall.opacity = st.fWallOp;
    mats.cabinTrim.opacity = st.fWallOp;
    mats.row26Placard.opacity = st.fWallOp;
    flight.animatedBolts.forEach((b, i) => {
      const k = st.boltOutKs[i];
      b.mesh.position.x = b.x0 - 26.0 * k;
      b.mesh.rotation.x = k * Math.PI * 6.0;
      b.mesh.visible = k < 0.92;
    });
    mats.boltBoreRings.forEach((m, i) => {
      m.emissiveIntensity = 0.35 + 2.4 * st.boltGlow * (0.85 + 0.15 * Math.sin(t * 5.0 + i));
    });
    mats.stopPadGlows.forEach((m, i) => {
      const isActive = t >= T.fCreepStart - 0.5 && t <= T.fBlowout + 1.5;
      m.emissiveIntensity = isActive ? (i === 5 || i === 11 ? 2.2 : 1.0) : 0.25;
    });
    flight.plugGroup.position.set(st.plugX, st.plugY, st.plugZ);
    flight.plugGroup.rotation.set(0, st.plugRotY, st.plugRotZ);
    mats.pressureCrimson.opacity = st.pressureOp;
    flight.pressureGroup.visible = st.pressureOp > 0.01;
    flight.pArrows.forEach(a => {
      const slide = ((t * 1.4 + a.phase) % 1);
      a.g.position.x = -12 + slide * 36;
    });
    mats.escapeRail.opacity = st.escapeRailOp * 0.85;
    flight.railGroup.visible = st.escapeRailOp > 0.01;

    // 3. Update Station 3 (Titan)
    titan.fwdRing.position.x = 112.5 + st.tRingsX;
    titan.aftRing.position.x = -112.5 - st.tRingsX;
    for (let i = 2; i < 5; i++) {
      const arc = titan.cutArcs[i];
      if (!arc) continue;
      // Peel L3..L5 cleanly UP and BACK away from camera lens, then hide so L1/L2 voids are 100% unobstructed!
      const dist = (38 + (i - 2) * 26) * st.tCutPeelK;
      arc.position.set(0, dist * 1.45, -dist * 0.65);
      arc.visible = t < T.tCutHide;
    }
    // Layer 2 upper arc peels back axially (-X) & lifts radially outward on Dive 80 (zero intersection with L1/seam!)
    if (titan.cutArcs[1]) {
      const sep = st.l2GapRad * 0.72;
      titan.cutArcs[1].position.set(-78 * st.dive80K + st.shearX, sep * Math.sin(0.72), sep * Math.cos(0.72));
    }
    mats.seamL12Void.emissiveIntensity = 1.6 + 2.2 * st.dive80K;
    titan.updateDust(st.dustProg, st.shearPhase, st.l2GapRad);
    titan.updateBuckling(st.buckleAmt);
    mats.vecHydroCrimson.opacity = st.hydroOp;
    titan.hydroGroup.visible = st.hydroOp > 0.01;
    titan.hydroArrows.forEach(a => {
      const p = 0.5 + 0.5 * Math.sin(t * 6.0 + a.phase * 6.28);
      const r = 104 - 16 * st.hydroOp - 6 * p;
      a.mesh.position.set(a.x, a.dirOut.y * r, a.dirOut.z * r);
    });

    // 4. Update Floor Synthesis Props (Margin Bars & Diagnostic Warning Scan Rings)
    synth.bars.forEach((b) => {
      b.group.visible = st.marginVis > 0.01;
      b.fill.scale.x = st.marginLevel;
      const rCol = new THREE.Color('#ff6b3d').lerp(new THREE.Color('#e8382e'), st.marginDrainK);
      b.mat.color.copy(rCol);
      b.mat.emissive.copy(rCol);
      b.mat.emissiveIntensity = 1.6 + 1.2 * st.marginDrainK;
    });
    synth.rings.forEach((rg, i) => {
      rg.group.visible = st.scanIn > 0.01;
      rg.group.rotation.y = (t - T.scanIn) * (0.28 + i * 0.06) * (1 - st.fractureK * 0.72);
      const col = new THREE.Color('#58b4ff').lerp(new THREE.Color('#e8382e'), st.fractureK);
      rg.mat.color.copy(col);
      rg.mat.emissive.copy(col);
      rg.mat.emissiveIntensity = 1.8 + 1.3 * st.fractureK;
      rg.mat.opacity = st.scanIn * (0.78 - 0.14 * st.fractureK);
      rg.segs.forEach(sg => {
        const jolt = st.fractureK * (sg.s % 2 === 0 ? 18 : -10);
        const tilt = st.fractureK * (sg.s % 2 === 0 ? 0.22 : -0.18);
        sg.mesh.position.set(Math.cos(sg.aMid) * jolt * 0.6, jolt * 0.9, Math.sin(sg.aMid) * jolt * 0.6);
        sg.mesh.rotation.y = tilt;
      });
    });

    // Dynamic camera-tracking studio lights (STYLE.md §2) — key positioned on camera-side front!
    const A = Math.atan2(ex - tx, ez - tz), la = A - 0.52;
    key.position.set(tx + 340 * Math.sin(la), ty + 320, tz + 340 * Math.cos(la));
    key.target.position.set(tx, ty, tz);
    rim.position.set(tx + 300 * Math.sin(A + 2.55), ty + 160, tz + 300 * Math.cos(A + 2.55));
    fillL.position.set(ex * 0.72 + tx * 0.28, ey * 0.6 + ty * 0.4 + 25, ez * 0.72 + tz * 0.28);
    fillL.intensity = (t >= 6.0 && t <= 19.0) ? 3.2 : (t >= 19.0 && t <= 45.0) ? 3.8 : (t >= 45.0 && t <= 65.5) ? 3.5 : 2.6;

    // Opening softbox light sweep across all 3 stations
    const sw = seg(t, 0.0, 5.2);
    sweepL.intensity = 1.15 * Math.pow(Math.sin(Math.PI * clamp(sw)), 0.7);
    sweepL.position.set(lerp(-380, 380, ss(sw)), 260, 260);

    // Physical DoF focus tracks active subject distance smoothly
    const dist = Math.hypot(ex - tx, ey - ty, ez - tz);
    post.dof.focus = dist;
    post.dof.aper = dist > 550 ? 220 : 880;
    post.dof.maxCoc = dist > 550 ? 2.5 : 7.0;

    post.composer.render();

    anchors = {
      dali: dali.anchors,
      flight: flight.anchors,
      titan: titan.anchors,
      synth: {
        daliBar:   () => new THREE.Vector3(STATION_POS.dali.x, 12, 108),
        flightBar: () => new THREE.Vector3(STATION_POS.flight.x, 12, 108),
        titanBar:  () => new THREE.Vector3(STATION_POS.titan.x, 12, 108),
        daliTop:   () => new THREE.Vector3(STATION_POS.dali.x, 168, 0),
        flightTop: () => new THREE.Vector3(STATION_POS.flight.x, 178, 0),
        titanTop:  () => new THREE.Vector3(STATION_POS.titan.x, 132, 0),
      },
    };
  } else {
    // Fast ?nogl=1 anchor approximations for readcheck / events export
    const mk = (x, y, z) => () => new THREE.Vector3(x, y, z);
    anchors = {
      dali: { blockTop: mk(-260, 88, 0), label: mk(-250, 96, 28), pinTip: mk(-258, 62, 28), hotspot: mk(-258, 64, 28), dimA: mk(-270, 90, -56), dimB: mk(-256, 90, -56) },
      flight: { row26: mk(-10, 112, 12), upperBolt: mk(10, 135, 22), stopPadTop: mk(28, 120, -14), fitLip: mk(28, 125, -14), plugCenter: mk(0, 88, 0), dimPadA: mk(28, 124, -14), dimPadB: mk(28, 120, -14) },
      titan: { seamVoid: mk(265, 96, 28), dustZone: mk(250, 92, 32), outerRim: mk(330, 86, 40), buckle: mk(262, 92, 24), dimWallA: mk(335, 50, 38), dimWallB: mk(335, 50, 48) },
      synth: { daliBar: mk(-260, 12, 108), flightBar: mk(0, 12, 108), titanBar: mk(260, 12, 108), daliTop: mk(-260, 168, 0), flightTop: mk(0, 178, 0), titanTop: mk(260, 132, 0) },
    };
  }

  drawOverlay(t, camera, { st, anchors, W, H });
};

await document.fonts.ready;
window.render(Number(Q.get('t') || 0));
window.READY = true;
