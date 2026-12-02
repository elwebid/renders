// Space 4: Portland Suburban Backyard at Night (Shot 8: 53.60 - 59.70 s)
// Contoured Pacific Northwest lawn, wooden privacy fence slats, tall Douglas-fir / cedar trees,
// and the intact 63-lb Boeing 737 MED door plug resting undamaged on the grass in warm #F2C48D accent.
import * as THREE from 'three';
import {
  makeScanUniforms, SCAN_GLSL, LINE_AA, makeSurfMat, makeLineMat,
  buildNightSky, fbm, vnoise, addEdges, rng,
} from './shaders.js';
import { T } from './timeline.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = x => x * x * (3 - 2 * x);
const eo = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, k) => a + (b - a) * k;

function lawnHeight(x, z) {
  const r = Math.hypot(x - 1.2, z + 0.5);
  let h = (fbm(x * 0.08 + 2.3, z * 0.08 - 1.1, 4) - 0.5) * 0.65;
  h += (vnoise(x * 0.35, z * 0.35) - 0.5) * 0.10;
  // Gentle bowl flattening right under the intact MED plug so it rests squarely on the lawn
  return h * THREE.MathUtils.smoothstep(r, 1.2, 4.5);
}

export function buildBackyardSpace() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const u = makeScanUniforms(V3(0.85, 0.0, 0.52), V3(-0.35, 0.72, 0.60));
  u.fadeNear.value = 1.8;
  const sky = buildNightSky(5012024, 9000);
  scene.add(sky.group);

  const woodMat = makeSurfMat(u, { base: 0.035, gain: 0.70, rim: 0.55, glowLen: 8, trailLen: 45, beamW: 0.45 });
  const treeMat = makeSurfMat(u, { base: 0.012, gain: 0.32, rim: 0.34, glowLen: 10, trailLen: 55, beamW: 0.45 });
  const plugMat = makeSurfMat(u, {
    base: 0.11, gain: 1.05, rim: 0.92,
    tint: 'WARM', emissive: 'WARM', emissiveGain: 0.24,
    glowLen: 8, trailLen: 50, beamW: 0.40,
  });
  const plugInner = makeSurfMat(u, { base: 0.04, gain: 0.70, rim: 0.65, tint: 'WARM', glowLen: 8, trailLen: 50, beamW: 0.40 });

  const lineDim  = makeLineMat(u, { k: 0.65, base: 0.18, glowLen: 10, trailLen: 55, beamW: 0.45 });
  const lineStd  = makeLineMat(u, { k: 1.00, base: 0.28, glowLen: 10, trailLen: 55, beamW: 0.45 });
  const lineWarm = makeLineMat(u, { k: 1.55, col: 'WARM', base: 0.52, glowLen: 10, trailLen: 60, beamW: 0.45 });

  // 1. Contoured Backyard Lawn Terrain
  {
    const g = new THREE.PlaneGeometry(46, 46, 110, 110);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      p.setY(i, lawnHeight(p.getX(i), p.getZ(i)));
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
          float beam = beamF(db, max(0.14, fw * 1.1)) * BI * smoothstep(1.5, 4.5, dist);
          float glow = glowF(d, 7.5);
          float trail = glowF(d, 38.0);
          float pg = pingF(wp, max(0.45, fw * 2.5));
          float pt = pingTrail(wp, 8.0);

          float cont = lineAA(wp.y / 0.12, 0.9) * smoothstep(0.0008, 0.014, fwidth(wp.y / 0.12)) * (1.0 - smoothstep(0.28, 1.0, fwidth(wp.y / 0.12)));
          float ring = lineAA(length(wp.xz - origin.xz) / 2.2, 0.95) * (1.0 - smoothstep(0.08, 0.55, fwidth(length(wp.xz - origin.xz) / 2.2)));
          float grid = (lineAA(wp.x / 1.5, 0.65) + lineAA(wp.z / 1.5, 0.65))
                     * (1.0 - smoothstep(0.10, 0.55, fwidth(wp.x / 1.5) + fwidth(wp.z / 1.5))) * 0.28;

          vec3 col = vec3(0.004, 0.006, 0.009) * (0.4 + clamp(dot(n, L), 0.0, 1.0)) * AMB;
          col += ECHO * (0.04 + 0.30 * clamp(dot(n, L), 0.0, 1.0)) * (beam * 1.45 + glow * 0.32 + pg * 0.55);
          col += vec3(1.0) * beam * 0.42;
          col += ECHO * cont * (0.10 + beam * 0.55 + glow * 0.45 + trail * 0.15 + pg * 0.45);
          col += ECHO * ring * (0.12 + glow * 0.35 + pg * 1.25 + pt * 0.65);
          col += ECHO * grid * (0.07 + glow * 0.15 + pg * 0.20);

          float fog = 1.0 - exp(-dist / 36.0);
          col = mix(col, vec3(0.004, 0.006, 0.010), fog * 0.85);
          gl_FragColor = vec4(col * step(0.0, d), 1.0);
        }
      `,
    });
    scene.add(new THREE.Mesh(g, m));
  }

  // 2. Wooden Cedar Privacy Fence (Back perimeter z = -6.8 & Side perimeter x = +8.5)
  {
    const fenceGroup = new THREE.Group();
    const slatGeo = new THREE.BoxGeometry(0.18, 1.85, 0.04);
    for (let x = -11; x <= 8.4; x += 0.22) {
      const m = new THREE.Mesh(slatGeo, woodMat);
      m.position.set(x, lawnHeight(x, -6.8) + 0.90, -6.8);
      fenceGroup.add(m);
    }
    // Fence structural rail edges + posts
    const fSegs = [];
    for (let x = -11; x <= 8.4; x += 2.2) {
      const y0 = lawnHeight(x, -6.8);
      fSegs.push(V3(x, y0, -6.76), V3(x, y0 + 1.88, -6.76));
    }
    for (const h of [0.35, 1.45, 1.84]) {
      fSegs.push(V3(-11, h, -6.76), V3(8.5, h, -6.76));
    }
    // Vertical slat wireframe accents every 3rd plank
    for (let x = -11; x <= 8.4; x += 0.66) {
      const y0 = lawnHeight(x, -6.8);
      fSegs.push(V3(x, y0, -6.77), V3(x, y0 + 1.82, -6.77));
    }
    fenceGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(fSegs), lineDim));
    scene.add(fenceGroup);
  }

  // 3. Tall Pacific Northwest Cedar / Douglas-Fir Trees framing the suburban Portland yard
  {
    const R = rng(97225); // Portland Cedar Hills zip code!
    const treePos = [
      [-6.8, -8.8, 11.5], [-3.2, -9.6, 13.8], [1.4, -10.4, 14.5],
      [5.8, -9.2, 12.2],  [9.6, -6.2, 10.8],  [-9.5, -4.2, 10.2],
      [10.2, 1.2, 11.0],  [-10.4, 2.5, 9.8],
    ];
    for (const [tx, tz, th] of treePos) {
      const tg = new THREE.Group();
      const baseH = lawnHeight(tx, tz);
      tg.position.set(tx, baseH, tz);
      // Tapered trunk
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.26, th * 0.55, 8), treeMat);
      trunk.position.y = th * 0.27;
      tg.add(trunk);
      addEdges(trunk, lineDim, 28);
      // 7 layered irregular evergreen bough whorls + fine needle-limb echoes (organic PNW cedar silhouette)
      const limbPts = [];
      for (let tier = 0; tier < 7; tier++) {
        const f = tier / 6;
        const r = lerp(2.05, 0.48, f) * (0.88 + 0.24 * R());
        const ch = lerp(2.3, 1.4, f);
        const cy = th * (0.24 + f * 0.64);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(r, ch, 11, 1), treeMat);
        cone.position.y = cy;
        cone.rotation.y = R() * Math.PI;
        tg.add(cone);
        addEdges(cone, lineDim, 32);
        // Radiating drooping cedar branch wireframes
        for (let b = 0; b < 7; b++) {
          const ba = (b / 7) * Math.PI * 2 + tier * 0.7;
          limbPts.push(V3(0, cy + ch * 0.25, 0), V3(Math.cos(ba) * r * 1.12, cy - ch * 0.45, Math.sin(ba) * r * 1.12));
        }
      }
      tg.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(limbPts), lineDim));
      scene.add(tg);
    }
  }

  // 4. HERO OBJECT: Intact 63-lb Boeing 737 MED Door Plug resting flat/slightly canted on the lawn at (1.2, y, -0.5)
  const plugPos = V3(1.15, lawnHeight(1.15, -0.55) + 0.16, -0.55);
  const plugGroup = new THREE.Group();
  plugGroup.position.copy(plugPos);
  // Lying face-up/inner-frame-up on the damp grass, slightly angled toward camera
  plugGroup.rotation.set(-Math.PI / 2 + 0.14, 0.38, -0.18);
  scene.add(plugGroup);
  {
    // Outer perimeter shell (1.22 m tall x 0.68 m wide, exact MED plug proportion!)
    const frameW = 0.72, frameH = 1.28, frameD = 0.15;
    const outer = new THREE.Mesh(new THREE.BoxGeometry(frameW, frameH, 0.05), plugMat);
    outer.position.z = -0.05;
    plugGroup.add(outer);
    addEdges(outer, lineWarm, 15);

    // Side structural walls (forming the recessed inner frame cavity)
    for (const sx of [-frameW / 2 + 0.03, frameW / 2 - 0.03]) {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.06, frameH, frameD), plugInner);
      sideWall.position.set(sx, 0, 0.02);
      plugGroup.add(sideWall);
      addEdges(sideWall, lineWarm, 18);
    }
    for (const sy of [-frameH / 2 + 0.03, frameH / 2 - 0.03]) {
      const endWall = new THREE.Mesh(new THREE.BoxGeometry(frameW, 0.06, frameD), plugInner);
      endWall.position.set(0, sy, 0.02);
      plugGroup.add(endWall);
      addEdges(endWall, lineWarm, 18);
    }
    // 4 horizontal inner stiffener ribs
    for (const ry of [-0.42, -0.18, 0.22, 0.44]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(frameW - 0.12, 0.035, 0.09), plugInner);
      rib.position.set(0, ry, 0.02);
      plugGroup.add(rib);
      addEdges(rib, lineWarm, 20);
    }
    // Oval cabin window surround in center of plug
    const ov = [];
    for (let i = 0; i < 24; i++) {
      const a0 = (i / 24) * Math.PI * 2, a1 = ((i + 1) / 24) * Math.PI * 2;
      ov.push(
        V3(Math.cos(a0) * 0.16, 0.02 + Math.sin(a0) * 0.22, 0.06),
        V3(Math.cos(a1) * 0.16, 0.02 + Math.sin(a1) * 0.22, 0.06),
      );
    }
    plugGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ov), lineWarm));

    // 12 Stop pads lining both vertical edges
    for (const sx of [-frameW / 2 - 0.025, frameW / 2 + 0.025]) {
      for (let i = 0; i < 6; i++) {
        const py = lerp(-0.50, 0.50, i / 5);
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.08), plugMat);
        pad.position.set(sx, py, 0.02);
        plugGroup.add(pad);
        addEdges(pad, lineWarm, 20);
      }
    }
  }

  // Contact shadow right under the plug on the grass
  {
    const sm = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec2 vUv; void main() { vec2 q = (vUv - 0.5) * 2.0; gl_FragColor = vec4(0.0, 0.0, 0.0, exp(-dot(q, q) * 2.8) * 0.80); }`,
    });
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.1), sm);
    sh.rotation.x = -Math.PI / 2;
    sh.rotation.z = 0.38;
    sh.position.set(plugPos.x, plugPos.y - 0.12, plugPos.z);
    scene.add(sh);
  }

  function update(t) {
    // Slow forensic search scan sweeps smoothly across the dark backyard & illuminates the intact plug!
    const sweep1 = -6.5 + 18.0 * eo(seg(t, T.s8 - 0.1, T.s8 + 3.4));
    // During the exact 0.60 s ellipsis pause (59.07-59.67s), a second crisp fine scan glides across the plug frame!
    const inPause = t >= T.pauseStart - 0.05;
    if (inPause) {
      u.S.value = -0.8 + 4.2 * seg(t, T.pauseStart - 0.05, T.s9);
      u.SP.value = sweep1;
      u.BI.value = 1.25;
    } else {
      u.S.value = sweep1;
      u.SP.value = -1e5;
      u.BI.value = 1.05 - 0.45 * seg(t, T.s8 + 3.2, T.pauseStart);
    }
    u.AMB.value = 0.95;
    u.RL.value = 1.05;
    u.origin.value.copy(plugPos);

    // Subtle radial echo when search scan touches the intact plug at T.plugReveal (55.60 s)
    const pk = t - T.plugReveal;
    if (pk > 0 && pk < 3.6) {
      u.PR_.value = 14.0 * (1 - Math.exp(-pk / 1.1));
      u.PA.value = Math.exp(-pk / 1.4) * 1.45 * seg(pk, 0, 0.06);
    } else {
      u.PR_.value = 0; u.PA.value = 0;
    }

    return { plugWorld: plugPos.clone().add(V3(0, 0.18, 0)) };
  }

  function camAt(t) {
    // Low Pacific Northwest yard perspective: shows towering cedar silhouettes & fence behind the intact warm-lit MED plug
    const k = ss(seg(t, T.s8, T.s9));
    const pos = V3(lerp(-2.8, -0.35, k), lerp(1.75, 1.28, k), lerp(5.2, 2.35, k));
    const look = V3(lerp(0.65, 1.05, k), lerp(1.15, 0.42, k), lerp(-2.4, -0.75, k));
    return { pos, look, fov: 44, shake: 0.0007 };
  }

  return { scene, u, sky, update, camAt, plugPos };
}
