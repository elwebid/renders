// Space 3: PDX Runway 28L Threshold & Safe Touchdown (Shot 7: 43.20 - 53.60 s)
// Low ground-level hero view: radar-scanned tarmac, painted 28L markings, runway edge lights,
// distant Cascade ridge horizon, and N704AL with deployed tricycle gear touching down at 48.60 s.
import * as THREE from 'three';
import {
  makeScanUniforms, SCAN_GLSL, LINE_AA, makeSurfMat, makeLineMat,
  buildNightSky, fbm,
} from './shaders.js';
import { buildBoeing737 } from './aircraft.js';
import { T } from './timeline.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = x => x * x * (3 - 2 * x);
const eo = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, k) => a + (b - a) * k;

export function buildRunwaySpace() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const u = makeScanUniforms(V3(0.08, 0.0, 1.0), V3(0.45, 0.65, 0.60));
  u.fadeNear.value = 8.0;
  const sky = buildNightSky(282024, 9000);
  scene.add(sky.group);

  // 1. Flat PDX Runway 28L Tarmac & Surrounding Contoured Airfield / Distant Ridges
  {
    const g = new THREE.PlaneGeometry(2400, 2800, 150, 150);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      // Keep airfield strictly flat within |x| < 180 and |z| < 500; distant Cascade silhouettes beyond
      const far = THREE.MathUtils.smoothstep(Math.hypot(x * 1.1, z * 0.45), 240, 1050);
      const ridge = (fbm(x * 0.0025 + 4.2, z * 0.0025 - 1.9, 4) - 0.35) * 140;
      p.setY(i, Math.max(0, ridge) * far);
    }
    g.computeVertexNormals();
    const m = new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: `varying vec3 wp; varying vec3 nrm; void main() { vec4 w = modelMatrix * vec4(position, 1.0); wp = w.xyz; nrm = normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: SCAN_GLSL + LINE_AA + /* glsl */`
        varying vec3 wp;
        varying vec3 nrm;
        void main() {
          vec3 n = normalize(nrm);
          float d = scanD(wp);
          float db = beamD(wp);
          float dist = length(wp - camPos);
          float fw = fwidth(dot(wp, D));
          float beam = beamF(db, max(1.8, fw * 1.2)) * BI * smoothstep(8.0, 28.0, dist);
          float glow = glowF(d, 180.0);
          float trail = glowF(d, 900.0);
          float pg = pingF(wp, max(5.0, fw * 3.0));
          float pt = pingTrail(wp, 110.0);

          float onRwy = step(abs(wp.x), 24.0) * step(-450.0, wp.z) * step(wp.z, 950.0);
          float grid = (lineAA(wp.x / 12.0, 0.7) + lineAA(wp.z / 24.0, 0.7))
                     * (1.0 - smoothstep(0.10, 0.55, fwidth(wp.x / 12.0) + fwidth(wp.z / 24.0)));
          float cont = lineAA(wp.y / 6.0, 0.9) * smoothstep(0.0006, 0.012, fwidth(wp.y / 6.0)) * (1.0 - smoothstep(0.25, 1.0, fwidth(wp.y / 6.0)));
          float ring = lineAA(length(wp.xz - origin.xz) / 45.0, 0.95) * (1.0 - smoothstep(0.08, 0.55, fwidth(length(wp.xz - origin.xz) / 45.0)));

          vec3 col = vec3(0.005, 0.007, 0.011) * (1.0 + onRwy * 0.9) * AMB;
          col += ECHO * (0.04 + 0.25 * clamp(dot(n, L), 0.0, 1.0)) * (beam * 1.4 + glow * 0.30 + pg * 0.65);
          col += vec3(1.0) * beam * 0.45;
          col += ECHO * grid * (0.09 + 0.12 * onRwy + glow * 0.20 + pg * 0.35);
          col += ECHO * cont * (0.14 + glow * 0.35 + trail * 0.14);
          col += ECHO * ring * (pg * 1.25 + pt * 0.55);

          float fog = 1.0 - exp(-dist / 1250.0);
          col = mix(col, vec3(0.006, 0.009, 0.014), fog * 0.85);
          gl_FragColor = vec4(col * step(0.0, d), 1.0);
        }
      `,
    });
    scene.add(new THREE.Mesh(g, m));
  }

  // 2. Runway 28L Painted Markings: Threshold Piano Keys, Centerline Dashes, Aiming Point Bars, Wireframe "28L"
  {
    const segs = [];
    const y = 0.08;
    // Runway edges (x = +-22.5 m, runway width 45 m)
    segs.push(V3(-22.5, y, -320), V3(-22.5, y, 760), V3(22.5, y, -320), V3(22.5, y, 760));
    // Threshold piano keys at z = -80..-55
    for (let i = -4; i <= 4; i++) {
      if (i === 0) continue;
      const x = i * 4.4;
      segs.push(
        V3(x - 1.1, y, -80), V3(x + 1.1, y, -80),
        V3(x + 1.1, y, -80), V3(x + 1.1, y, -54),
        V3(x + 1.1, y, -54), V3(x - 1.1, y, -54),
        V3(x - 1.1, y, -54), V3(x - 1.1, y, -80),
      );
    }
    // Centerline dashes
    for (let z = -30; z < 700; z += 34) {
      segs.push(V3(0, y, z), V3(0, y, z + 18));
    }
    // Touchdown aiming point twin blocks at z = +20..+65
    for (const s of [-1, 1]) {
      const x0 = s * 9.5, x1 = s * 14.5;
      segs.push(
        V3(x0, y, 20), V3(x1, y, 20), V3(x1, y, 20), V3(x1, y, 62),
        V3(x1, y, 62), V3(x0, y, 62), V3(x0, y, 62), V3(x0, y, 20),
      );
    }
    // Large runway stencil numerals "28L" near threshold (z = -46..-28)
    const addPoly = (pts, ox, oz, sx, sz) => {
      for (let i = 0; i < pts.length - 1; i++) {
        segs.push(V3(ox + pts[i][0] * sx, y + 0.02, oz + pts[i][1] * sz), V3(ox + pts[i + 1][0] * sx, y + 0.02, oz + pts[i + 1][1] * sz));
      }
    };
    // "2"
    addPoly([[0, 0], [1, 0], [1, 0.5], [0, 0.5], [0, 1], [1, 1]], -8.5, -46, 4.5, 11);
    // "8"
    addPoly([[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]], -2.0, -46, 4.5, 11);
    addPoly([[0, 0.5], [1, 0.5]], -2.0, -46, 4.5, 11);
    // "L"
    addPoly([[0, 0], [0, 1], [1, 1]], 4.5, -46, 4.0, 11);

    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segs), makeLineMat(u, { k: 1.45, base: 0.44 })));

    // Runway Edge Lights (crisp points flanking +-24 m; warm amber on last zone / echo white along runway)
    const lPts = [];
    for (let z = -120; z <= 640; z += 28) {
      lPts.push(-24.2, 0.45, z, 24.2, 0.45, z);
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lPts, 3));
    const lm = new THREE.PointsMaterial({ color: 0xd0e8ff, size: 1.15, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    scene.add(new THREE.Points(lg, lm));
  }

  // 3. Detailed Boeing 737-9 MAX (with Landing Gear Deployed & Missing Port MED Plug!)
  const jet = buildBoeing737(u, { withGear: true, withPlugGhosts: false });
  jet.plugGroup.visible = false; // plug is already gone in the Portland backyard!
  jet.breachRim.visible = true;
  scene.add(jet.root);

  // Ground contact shadow plane under the jet (anchored cleanly to y = 0.05 — eliminates floating feel!)
  const shadowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { shA: { value: 0.0 } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float shA; varying vec2 vUv; void main() { vec2 q = (vUv - 0.5) * 2.0; float a = exp(-dot(q, q) * 3.2) * shA; gl_FragColor = vec4(0.0, 0.0, 0.0, a); }`,
  });
  const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(36, 44), shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.06;
  scene.add(shadowMesh);

  // Tire-smoke touchdown wireframe echo rings (bloom smoothly from main gear contact point at T.touchdown!)
  const smokeRings = [];
  for (let i = 0; i < 4; i++) {
    const pts = [];
    for (let k = 0; k < 32; k++) {
      const a0 = (k / 32) * Math.PI * 2, a1 = ((k + 1) / 32) * Math.PI * 2;
      pts.push(V3(Math.cos(a0), 0.12, Math.sin(a0)), V3(Math.cos(a1), 0.12, Math.sin(a1)));
    }
    const gm = new THREE.ShaderMaterial({
      uniforms: { a: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float a; void main() { if (a < 0.004) discard; gl_FragColor = vec4(vec3(0.76, 0.90, 1.0) * a, 1.0); }`,
    });
    const ls = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), gm);
    scene.add(ls);
    smokeRings.push(ls);
  }

  function jetKinematics(t) {
    // Aircraft travels along +Z from z = -230 (final approach at 43.2s) -> z = 0 (main gear touchdown at 48.6s) -> z = +185 (rollout at 53.6s)
    const dt = t - T.touchdown;
    // Speed tapers gently from 48 m/s on approach to 34 m/s during rollout
    const z = dt < 0 ? dt * 43.5 : dt * (43.5 - 1.9 * Math.min(dt, 5.5));

    // Main gear tires sit at local y = -4.04 m below fuselage centerline (radius 0.56 + center -3.48)
    const groundY = 4.04;
    let y, pitch;
    if (dt < 0) {
      const k = clamp(-dt / (T.touchdown - T.s7)); // 1 at start of shot -> 0 at touchdown
      // Realistic 3-degree glidepath flattening gently in flare over last 2 seconds
      y = groundY + 19.5 * Math.pow(k, 1.35);
      const flare = ss(seg(t, T.touchdown - 2.2, T.touchdown));
      pitch = lerp(-0.04, -0.105, flare); // negative X pitch = nose UP flare!
    } else {
      y = groundY;
      // Nose lowers cleanly onto nose gear between T.touchdown (48.6s) and T.noseDown (49.7s)
      const settle = ss(seg(t, T.touchdown, T.noseDown));
      pitch = lerp(-0.105, 0.0, settle);
    }
    return { x: 0, y, z, pitch };
  }

  function update(t) {
    const jk = jetKinematics(t);
    jet.root.position.set(jk.x, jk.y, jk.z);
    jet.root.rotation.set(jk.pitch, 0, 0);

    shadowMesh.position.set(jk.x, 0.06, jk.z);
    shadowMat.uniforms.shA.value = 0.72 * Math.exp(-(jk.y - 4.04) / 14.0);

    // Ground-plane radar scan rolling forward along Runway 28L
    u.S.value = -160 + (t - T.s7) * 52;
    u.SP.value = 900;
    u.BI.value = 0.85 - 0.35 * seg(t, T.s7 + 3.0, T.s8);
    u.AMB.value = 1.05;
    u.RL.value = 1.05;

    // Radial ground-plane touchdown ping & tire echo puffs at T.touchdown (48.60 s)!
    const td = t - T.touchdown;
    if (td > 0 && td < 4.5) {
      u.origin.value.set(0, 0, 0);
      u.PR_.value = 260 * (1 - Math.exp(-td / 1.0));
      u.PA.value = Math.exp(-td / 1.35) * 2.1 * seg(td, 0, 0.04);
    } else {
      u.PR_.value = 0; u.PA.value = 0;
    }

    smokeRings.forEach((sr, i) => {
      const k = td - i * 0.14;
      if (k > 0 && k < 2.2) {
        const sx = i % 2 === 0 ? -2.85 : 2.85;
        sr.position.set(sx, 0.1, -0.8 + i * 2.5);
        const sc = 1.2 + k * 7.5;
        sr.scale.set(sc, 1, sc);
        sr.material.uniforms.a.value = Math.exp(-k / 0.75) * 0.55;
        sr.visible = true;
      } else {
        sr.visible = false;
      }
    });

    jet.root.updateMatrixWorld(true);
    return {
      jetPos: V3(jk.x, jk.y, jk.z),
      noseWorld: V3(0, 2.2, 16).applyMatrix4(jet.root.matrixWorld),
    };
  }

  function camAt(t) {
    const jk = jetKinematics(t);
    const k = ss(seg(t, T.s7, T.s8));
    // Low hero ground camera on the port (+X) side of Runway 28L (y = 3.4..5.2 m above tarmac, never clipping below ground!)
    const pos = V3(lerp(44, 36, k), lerp(3.4, 5.2, k), lerp(-18, 86, k));
    const look = V3(0, lerp(jk.y * 0.75, 4.2, k), jk.z * 0.88 + 4);
    const tdShake = Math.exp(-Math.max(0, t - T.touchdown) * 4.5) * (t >= T.touchdown ? 0.006 : 0);
    return { pos, look, fov: 40, shake: 0.001 + tdShake };
  }

  return { scene, u, sky, jet, update, camAt };
}
