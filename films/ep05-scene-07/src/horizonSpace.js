// Space #3: High-Horizon Season 1 Fleet & Pristine End-Screen Void (Shots 4 & 5)
// ALL 4 procedural Season 1 machines sit cleanly along a razor-thin elevated radar horizon shelf
// projecting strictly inside screen y = 125..395 px — leaving y = 430..925 px 100% pure #010306
// negative space for YouTube's Season 1 playlist and Subscribe end-screen cards!
import * as THREE from 'three';
import { makeUniforms, sonarSurfMat, sonarLineMat, ghostMat } from './shaders.js';
import { buildBayesian, buildDali, buildFlight1282, buildMiniTitan } from './fleetSpace.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, k) => a + (b - a) * k;

const HORIZON_XS = [-4.5, -1.5, 1.5, 4.5];

export function buildHorizonSpace() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x010306);

  const u = makeUniforms();
  u.D.value.set(1.0, 0.0, 0.0).normalize();
  u.L.value.set(-0.32, 0.86, 0.38).normalize();
  u.pingOrigin.value.set(0.0, 0.35, 0.0);
  // Subtle floor fade strictly below the horizon shelf so zero 3D geometry leaks toward y=430
  u.clipY.value = -0.25;
  u.clipSoft.value = 0.14;

  const surf = opts => sonarSurfMat(u, opts);
  const line = (k, col) => sonarLineMat(u, k, col, true);
  const Lhi = sonarLineMat(u, 1.15, 'ECHO', true);
  const Ldim = sonarLineMat(u, 0.42, 'SONAR', true);

  // 1. Razor-thin elevated radar horizon shelf (x = -12..+12, z = -1.2..+1.1)
  {
    const gPts = [];
    // Primary horizon datum line + 2 shallow perspective deck rails
    for (const z of [-1.2, -0.55, 0.0, 0.55, 1.05]) {
      gPts.push(V3(-12.5, 0.0, z), V3(12.5, 0.0, z));
    }
    for (let x = -11.2; x <= 11.2; x += 1.6) {
      gPts.push(V3(x, 0.0, -1.2), V3(x, 0.0, 1.05));
    }
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gPts), Ldim));

    // Crisp calibration pedestal rings directly beneath each Season 1 vessel
    for (const bx of HORIZON_XS) {
      const pPts = [];
      for (const rad of [0.48, 0.92]) {
        for (let i = 0; i < 48; i++) {
          const a0 = (i / 48) * Math.PI * 2, a1 = ((i + 1) / 48) * Math.PI * 2;
          pPts.push(V3(bx + Math.cos(a0) * rad, 0.01, Math.sin(a0) * rad), V3(bx + Math.cos(a1) * rad, 0.01, Math.sin(a1) * rad));
        }
      }
      scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pPts), Lhi));
    }
  }

  // 2. Shared Season 1 fleet scaled cleanly so Bayesian's mast top stays around world y = 2.0 (screen y >= 150 px)
  const v1 = buildBayesian(surf, line);
  v1.root.scale.setScalar(0.0255);
  v1.root.position.set(HORIZON_XS[0], 0.22, 0.0);
  v1.root.rotation.set(0.0, 0.58, 0.0);
  scene.add(v1.root);

  const v2 = buildDali(surf, line);
  v2.root.scale.setScalar(0.0102);
  v2.root.position.set(HORIZON_XS[1], 0.08, 0.0);
  v2.root.rotation.set(0.0, 0.68, 0.0);
  scene.add(v2.root);

  const v3 = buildFlight1282(surf, line);
  v3.root.scale.setScalar(0.056);
  v3.root.position.set(HORIZON_XS[2], 0.88, 0.0);
  v3.root.rotation.set(0.28, -0.56, 0.18);
  scene.add(v3.root);

  const v4 = buildMiniTitan(surf, line);
  v4.root.scale.setScalar(0.35);
  v4.root.position.set(HORIZON_XS[3], 0.72, 0.0);
  v4.root.rotation.set(0.04, -0.46, -0.08);
  scene.add(v4.root);

  // Subtle horizontal 3D ping rings across all 4 pedestals on T.finalPing
  const pRings = HORIZON_XS.map(bx => {
    const pts = [];
    for (let k = 0; k < 48; k++) {
      const a0 = (k / 48) * Math.PI * 2, a1 = ((k + 1) / 48) * Math.PI * 2;
      pts.push(V3(Math.cos(a0), 0.02, Math.sin(a0)), V3(Math.cos(a1), 0.02, Math.sin(a1)));
    }
    const rm = ghostMat([0.70, 0.86, 1.00]);
    const rl = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), rm);
    rl.position.set(bx, 0.02, 0.0);
    rl.visible = false;
    scene.add(rl);
    return { rl, rm };
  });

  function update(t, T) {
    u.time.value = t;
    u.RL.value = 1.0;
    u.EST.value = 0.96;

    // Primary sweep on S4 entry; secondary rescan rewrite sweep across upper band at T.c5!
    if (t < T.c5) {
      const sw = eo(seg(t, T.c4 - 0.15, T.c4 + 1.45));
      u.S.value = lerp(-9.5, 9.8, sw);
      u.SP.value = -1e5;
      u.BI.value = 1.05 - 0.62 * seg(t, T.c4 + 1.1, T.c5);
    } else {
      const sw2 = eo(seg(t, T.c5, T.c5 + 1.15));
      u.S.value = lerp(-9.5, 11.5, sw2);
      u.SP.value = 9.8; // keep old scan alive ahead of the rescan beam
      u.BI.value = 1.18 - 0.72 * seg(t, T.c5 + 0.9, T.c5 + 2.2);
    }

    // Gentle living hover rotation for airborne Flight 1282 & submerged Titan
    v3.root.rotation.y = -0.56 + 0.10 * Math.sin((t - T.c4) * 0.42);
    v4.root.rotation.y = -0.46 + 0.11 * Math.sin((t - T.c4) * 0.48);
    v4.crackMat.uniforms.time.value = t;
    v4.crackMat.uniforms.cA.value = 0.85;

    // Final radial ping wave rippling across the entire upper Season 1 fleet shelf
    const dtP = t - T.finalPing;
    if (dtP >= 0 && dtP < 4.5) {
      u.pingR.value = 8.5 * (1 - Math.exp(-dtP / 0.85));
      u.pingA.value = 1.45 * Math.exp(-dtP / 1.15) * seg(dtP, 0, 0.05);
      for (const pr of pRings) {
        pr.rl.visible = true;
        const rs = 0.45 + 1.8 * (1 - Math.exp(-dtP / 0.60));
        pr.rl.scale.set(rs, 1.0, rs);
        pr.rm.uniforms.gA.value = 0.95 * Math.exp(-dtP / 0.95) * seg(dtP, 0, 0.04);
      }
    } else {
      u.pingR.value = 0.0;
      u.pingA.value = 0.0;
      for (const pr of pRings) pr.rl.visible = false;
    }

    return {
      bayXs: HORIZON_XS.map(bx => V3(bx, 0.0, 0.0)),
    };
  }

  function camAt(shotId, t, T) {
    if (shotId === 'S4') {
      // Move #4: Calm, slow high-horizon lateral survey drift keeping shelf around screen y ~ 365 px
      const k = seg(t, T.c4, T.c5);
      const ek = k * k * (3 - 2 * k);
      return {
        pos: V3(lerp(-0.45, 0.25, ek), 1.15, 19.6),
        look: V3(lerp(-0.15, 0.10, ek), -2.08, 0.0),
        fov: 34.0,
        shake: 0.0,
      };
    }
    // Move #5: Slow elevated architectural pull-back keeping ALL 4 vessels strictly above y = 395 px
    const k = seg(t, T.c5, T.dur);
    const ek = k * k * (3 - 2 * k);
    return {
      pos: V3(lerp(0.25, 0.0, ek), lerp(1.15, 1.28, ek), lerp(19.6, 21.8, ek)),
      look: V3(lerp(0.10, 0.0, ek), lerp(-2.08, -2.35, ek), 0.0),
      fov: 34.0,
      shake: 0.0,
    };
  }

  return { scene, u, update, camAt };
}
