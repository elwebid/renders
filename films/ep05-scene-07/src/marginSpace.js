// Space #1: Margin Datum Chamber (Shot 1 & Shot 2 Manifesto Flash)
// Visualizes the core thesis of Zero Margin:
//   - Outer faceted ribbed wireframe CAPACITY shell (fixed height = 3.25)
//   - Rising internal warm LOAD column with 5 wireframe motion-echo after-images
//   - Glowing vertical MARGIN caliper gap separating load ceiling from capacity roof
//   - Concentric radar range rings + survey terrain contours (no invented numbers!)
import * as THREE from 'three';
import { makeUniforms, SCAN_GLSL, LINE_AA, sonarSurfMat, sonarLineMat, ghostMat, addEdges } from './shaders.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - x, 3);
const eio = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerp = (a, b, k) => a + (b - a) * k;

const BASE_Y = 0.16;
const CAP_H = 3.20;
const CAP_TOP = BASE_Y + CAP_H; // 3.36

// Closed-form load top height inside the safety envelope (0.0 -> CAP_TOP)
function loadTopAt(t, T) {
  // Base calm operational height ~1.58 (generous margin)
  let h = 1.56 + 0.08 * Math.sin(t * 2.2) + 0.04 * Math.cos(t * 4.7);
  // Transient surge toward inner capacity wall on "absence of failure" (never breaches!)
  const up = seg(t, T.absence - 0.35, T.absence + 0.25);
  const dn = seg(t, T.absence + 0.35, T.margin + 0.15);
  const spike = eo(up) * (1 - eio(dn));
  h += spike * 1.30; // peaks around 2.88, cleanly below 3.36!
  // On "presence of margin", settles gently back down into calm margin buffer
  const settle = eo(seg(t, T.margin, T.margin + 0.55));
  h = lerp(h, 1.62 + 0.04 * Math.sin(t * 2.0), settle * 0.55);
  return clamp(h, 1.10, 2.94);
}

export function buildMarginSpace() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x010306);

  const u = makeUniforms();
  u.D.value.set(0.94, 0.0, 0.34).normalize();
  u.L.value.set(-0.42, 0.84, 0.34).normalize();
  u.pingOrigin.value.set(0.0, 1.80, 0.0);

  // 1. Survey floor plane with subtle bathymetric/contour lines + concentric range rings
  {
    const g = new THREE.PlaneGeometry(46, 46, 120, 120);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const r = Math.hypot(x, z);
      const flat = THREE.MathUtils.smoothstep(r, 2.6, 6.2);
      const h = flat * (Math.sin(x * 0.42) * Math.cos(z * 0.38) * 0.28 + Math.sin(x * 0.18 - z * 0.21) * 0.36);
      p.setY(i, h);
    }
    g.computeVertexNormals();
    const floorMat = new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        varying vec3 wp;
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          wp = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }
      `,
      fragmentShader: SCAN_GLSL + LINE_AA + /* glsl */`
        varying vec3 wp;
        void main() {
          float d = scanD(wp), db = beamD(wp);
          float beam = beamF(db, 0.26) * BI;
          float glow = glowF(d, 5.2);
          float trail = glowF(d, 22.0);
          float pg = pingF(vec3(wp.x, pingOrigin.y, wp.z), 0.72);
          float pt = pingTrail(vec3(wp.x, pingOrigin.y, wp.z));

          float r = length(wp.xz);
          float ring = lineAA(r / 2.2, 0.92) * (1.0 - smoothstep(0.08, 0.55, fwidth(r / 2.2)));
          float cont = lineAA(wp.y / 0.16, 0.78) * (1.0 - smoothstep(0.28, 0.95, fwidth(wp.y / 0.16)));
          float grid = (lineAA(wp.x / 1.8, 0.55) + lineAA(wp.z / 1.8, 0.55)) * 0.32;
          grid *= (1.0 - smoothstep(0.10, 0.52, fwidth(wp.x / 1.8) + fwidth(wp.z / 1.8)));

          float fade = exp(-r / 15.0) * smoothstep(23.0, 6.0, r);
          vec3 col = ECHO * ring * (0.20 + beam * 1.15 + glow * 0.50 + trail * 0.22 + pg * 1.25 + pt * 0.45);
          col += SONAR * cont * (0.12 + glow * 0.38 + pg * 0.65);
          col += SONAR * grid * (0.10 + beam * 0.45 + glow * 0.20 + pg * 0.38);
          col += vec3(1.0) * beam * 0.12 * smoothstep(0.5, 2.5, r);
          col *= fade * (0.45 + 0.55 * EST);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    scene.add(new THREE.Mesh(g, floorMat));
  }

  // 2. Calibrated Circular Base Plinth & Radial Degree Ticks
  const Lhi = sonarLineMat(u, 1.20, 'ECHO', true);
  const Lmid = sonarLineMat(u, 0.85, 'ECHO', true);
  const Ldim = sonarLineMat(u, 0.42, 'SONAR', true);
  const Lwarm = sonarLineMat(u, 1.25, 'WARM', true);
  const plinthMat = sonarSurfMat(u, { base: 0.018, gain: 0.30, rimK: 0.55 });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.38, 2.52, BASE_Y, 48, 1), plinthMat);
  plinth.position.y = BASE_Y * 0.5;
  scene.add(plinth);
  addEdges(plinth, Lmid, 24);

  {
    const ticks = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const r0 = 2.60, r1 = i % 4 === 0 ? 2.98 : 2.76;
      ticks.push(V3(Math.cos(a) * r0, 0.02, Math.sin(a) * r0), V3(Math.cos(a) * r1, 0.02, Math.sin(a) * r1));
    }
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ticks), Ldim));
  }

  // 3. Outer CAPACITY Faceted Truss Shell (fixed reference boundary)
  const capRadius = 1.82;
  const capShellMat = sonarSurfMat(u, { base: 0.032, gain: 0.65, rimK: 1.05, opacity: 0.24 });
  const capShell = new THREE.Mesh(new THREE.CylinderGeometry(capRadius, capRadius, CAP_H, 16, 1, true), capShellMat);
  capShell.position.y = BASE_Y + CAP_H * 0.5;
  scene.add(capShell);

  {
    const segs = [];
    const nRibs = 12;
    const ringsY = [BASE_Y, BASE_Y + 0.82, BASE_Y + 1.64, BASE_Y + 2.46, CAP_TOP];
    for (const ry of ringsY) {
      const res = 64;
      for (let i = 0; i < res; i++) {
        const a0 = (i / res) * Math.PI * 2, a1 = ((i + 1) / res) * Math.PI * 2;
        segs.push(V3(Math.cos(a0) * capRadius, ry, Math.sin(a0) * capRadius), V3(Math.cos(a1) * capRadius, ry, Math.sin(a1) * capRadius));
      }
    }
    for (let i = 0; i < nRibs; i++) {
      const a = (i / nRibs) * Math.PI * 2;
      const aNext = ((i + 1) / nRibs) * Math.PI * 2;
      segs.push(V3(Math.cos(a) * capRadius, BASE_Y, Math.sin(a) * capRadius), V3(Math.cos(a) * capRadius, CAP_TOP, Math.sin(a) * capRadius));
      // Diagonal truss bracing on upper two tiers
      for (let tIdx = 2; tIdx < ringsY.length - 1; tIdx++) {
        const y0 = ringsY[tIdx], y1 = ringsY[tIdx + 1];
        segs.push(V3(Math.cos(a) * capRadius, y0, Math.sin(a) * capRadius), V3(Math.cos(aNext) * capRadius, y1, Math.sin(aNext) * capRadius));
      }
    }
    // Subtle outer top crown flange ring
    for (let i = 0; i < 64; i++) {
      const a0 = (i / 64) * Math.PI * 2, a1 = ((i + 1) / 64) * Math.PI * 2;
      segs.push(V3(Math.cos(a0) * (capRadius + 0.14), CAP_TOP, Math.sin(a0) * (capRadius + 0.14)), V3(Math.cos(a1) * (capRadius + 0.14), CAP_TOP, Math.sin(a1) * (capRadius + 0.14)));
    }
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segs), Lmid));

    // Bright upper CAPACITY datum ring
    const topPts = [];
    for (let i = 0; i < 72; i++) {
      const a0 = (i / 72) * Math.PI * 2, a1 = ((i + 1) / 72) * Math.PI * 2;
      topPts.push(V3(Math.cos(a0) * capRadius, CAP_TOP, Math.sin(a0) * capRadius), V3(Math.cos(a1) * capRadius, CAP_TOP, Math.sin(a1) * capRadius));
    }
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(topPts), Lhi));
  }

  // 4. Inner Rising LOAD Core Column (single warm accent element) + Cap Ring + Motion Echo Ghosts
  const loadR = 1.02;
  const loadMat = sonarSurfMat(u, { base: 0.036, gain: 0.58, rimK: 0.82, warm: 0.88, opacity: 0.92 });
  const loadCol = new THREE.Mesh(new THREE.CylinderGeometry(loadR, loadR, 1.0, 24, 2, true), loadMat);
  scene.add(loadCol);

  // Subtle dark-warm top cap disc (eliminates bright bloom blowout & moire overhead)
  const loadTopMat = sonarSurfMat(u, { base: 0.024, gain: 0.34, rimK: 0.40, warm: 0.80 });
  const loadTopDisc = new THREE.Mesh(new THREE.CircleGeometry(loadR, 32), loadTopMat);
  loadTopDisc.rotation.x = -Math.PI / 2;
  scene.add(loadTopDisc);

  // Internal horizontal load stratification rings for crisp radar texture
  const loadRibPts = [];
  for (let hIdx = 0; hIdx <= 4; hIdx++) {
    const yy = -0.5 + hIdx * 0.25;
    for (let i = 0; i < 48; i++) {
      const a0 = (i / 48) * Math.PI * 2, a1 = ((i + 1) / 48) * Math.PI * 2;
      loadRibPts.push(V3(Math.cos(a0) * loadR, yy, Math.sin(a0) * loadR), V3(Math.cos(a1) * loadR, yy, Math.sin(a1) * loadR));
    }
  }
  const loadEdges = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(loadRibPts), sonarLineMat(u, 0.72, 'WARM', true));
  scene.add(loadEdges);

  // Bright warm horizontal load-front disc ring
  const capRingPts = [];
  for (let i = 0; i < 64; i++) {
    const a0 = (i / 64) * Math.PI * 2, a1 = ((i + 1) / 64) * Math.PI * 2;
    capRingPts.push(V3(Math.cos(a0) * (loadR + 0.18), 0, Math.sin(a0) * (loadR + 0.18)), V3(Math.cos(a1) * (loadR + 0.18), 0, Math.sin(a1) * (loadR + 0.18)));
  }
  const loadCapMat = ghostMat([0.95, 0.77, 0.55]);
  const loadCapRing = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(capRingPts), loadCapMat);
  scene.add(loadCapRing);

  // 5 Wireframe after-image motion echoes lagging behind the rising/falling load front
  const ghostGeo = new THREE.BufferGeometry().setFromPoints(capRingPts);
  const ghosts = Array.from({ length: 5 }, () => {
    const gm = ghostMat([0.95, 0.77, 0.55]);
    const gl = new THREE.LineSegments(ghostGeo, gm);
    scene.add(gl);
    return { gl, gm };
  });

  // 5. Physical Glowing Vertical MARGIN Caliper Gap (side-mounted at x = +2.18, z = +0.25)
  const CAL_X = 2.18, CAL_Z = 0.25;
  const calMat = ghostMat([0.70, 0.86, 1.00]);
  const calGeo = new THREE.BufferGeometry();
  const calPos = new Float32Array(6 * 3); // 3 segments: vertical spine, upper jaw, lower jaw
  calGeo.setAttribute('position', new THREE.BufferAttribute(calPos, 3));
  const caliper = new THREE.LineSegments(calGeo, calMat);
  scene.add(caliper);

  // Vertical luminous translucent margin buffer cylinder inside the protective gap
  const bufMat = new THREE.ShaderMaterial({
    uniforms: { alpha: { value: 0.25 } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float alpha; varying vec2 vUv;
      void main() {
        float bands = 0.55 + 0.45 * sin(vUv.y * 42.0);
        float edge = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        gl_FragColor = vec4(vec3(0.70, 0.86, 1.00) * alpha * bands * edge, 1.0);
      }`,
  });
  const bufCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 1.0, 32, 1, true), bufMat);
  scene.add(bufCyl);

  // Expanding 3D acoustic ping ring floating at margin center height
  const pRingPts = [];
  for (let i = 0; i < 72; i++) {
    const a0 = (i / 72) * Math.PI * 2, a1 = ((i + 1) / 72) * Math.PI * 2;
    pRingPts.push(V3(Math.cos(a0), 0, Math.sin(a0)), V3(Math.cos(a1), 0, Math.sin(a1)));
  }
  const pRingMat = ghostMat([0.70, 0.86, 1.00]);
  const pRing = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pRingPts), pRingMat);
  scene.add(pRing);

  const marginPt = V3(CAL_X, 2.4, CAL_Z);
  const capacityPt = V3(1.38, CAP_TOP, 1.18);
  const loadPt = V3(-loadR, 1.5, 0.55);

  function update(t, T, shotId) {
    u.time.value = t;
    u.RL.value = 1.0;
    u.EST.value = shotId === 'S2' ? 0.52 : 1.0;

    // Beat-surged planar radar sweep on Frame 1
    const beat = 60 / 104;
    const b = t / beat;
    const k = Math.floor(b), f = b - k;
    const surged = 0.50 * b + 0.50 * (k + eo(clamp(f / 0.72)));
    u.S.value = shotId === 'S1' ? lerp(-2.4, 5.2, clamp(surged / 7.5)) : 8.0;
    u.BI.value = shotId === 'S1' ? (1.05 - 0.35 * seg(t, 2.6, T.c2)) : 0.25;

    const topY = loadTopAt(t, T);
    const colH = Math.max(0.25, topY - BASE_Y);
    loadCol.scale.set(1.0, colH, 1.0);
    loadCol.position.y = BASE_Y + colH * 0.5;
    loadTopDisc.position.y = topY;
    loadEdges.scale.set(1.0, colH, 1.0);
    loadEdges.position.y = BASE_Y + colH * 0.5;

    loadCapRing.position.y = topY;
    loadCapMat.uniforms.gA.value = shotId === 'S2' ? 0.38 : 0.74;

    // Wireframe motion-echo after-images trailing load front
    ghosts.forEach((g, i) => {
      const lag = 0.09 * (i + 1);
      const gy = loadTopAt(Math.max(0, t - lag), T);
      const sep = Math.abs(gy - topY);
      g.gl.position.y = gy;
      const ga = clamp(sep * 2.8) * 0.58 * Math.pow(0.72, i) * (shotId === 'S2' ? 0.35 : 1.0);
      g.gm.uniforms.gA.value = ga;
      g.gl.visible = ga > 0.01;
    });

    // Update glowing vertical MARGIN caliper gap
    const midY = (topY + CAP_TOP) * 0.5;
    const gapH = Math.max(0.18, CAP_TOP - topY);
    const pa = calGeo.attributes.position.array;
    pa[0] = CAL_X;        pa[1] = topY;    pa[2] = CAL_Z;
    pa[3] = CAL_X;        pa[4] = CAP_TOP; pa[5] = CAL_Z;
    pa[6] = capRadius;    pa[7] = CAP_TOP; pa[8] = CAL_Z;
    pa[9] = CAL_X + 0.14; pa[10] = CAP_TOP; pa[11] = CAL_Z;
    pa[12] = loadR + 0.16; pa[13] = topY;   pa[14] = CAL_Z;
    pa[15] = CAL_X + 0.14; pa[16] = topY;   pa[17] = CAL_Z;
    calGeo.attributes.position.needsUpdate = true;

    const pingHit = t >= T.margin ? Math.exp(-(t - T.margin) * 1.4) : 0.0;
    calMat.uniforms.gA.value = shotId === 'S2' ? 0.30 : (0.78 + 0.55 * pingHit);

    bufCyl.scale.set(1.0, gapH, 1.0);
    bufCyl.position.y = midY;
    bufMat.uniforms.alpha.value = shotId === 'S2' ? 0.06 : (0.14 + 0.22 * pingHit);

    // Radial ping waves on Frame 1 cold open, "presence of margin", and S2 manifesto chord
    u.pingR.value = 0.0;
    u.pingA.value = 0.0;
    const pings = [
      [0.00,       0.90, 0.95, 5.2, 0.30],
      [T.margin,   1.65, 1.10, 8.8, 0.0],
      [T.manif1,   1.25, 1.40, 12.0, 0.0],
    ];
    for (const [tp, amp, tau, maxR, pre] of pings) {
      const dt = t - tp + pre;
      if (dt >= 0 && dt < 4.5) {
        u.pingR.value = maxR * (1 - Math.exp(-dt / tau));
        u.pingA.value = Math.exp(-dt / (tau * 1.15)) * amp * seg(dt, 0, 0.05);
      }
    }
    u.pingOrigin.value.set(0.0, midY, 0.0);

    // Crisp horizontal 3D ping ring synced to T.margin
    const dtM = t - T.margin;
    pRing.visible = dtM >= 0 && dtM < 2.2 && shotId === 'S1';
    if (pRing.visible) {
      const rS = 1.1 + 4.8 * (1 - Math.exp(-dtM / 0.55));
      pRing.position.set(0.0, midY, 0.0);
      pRing.scale.set(rS, 1.0, rS);
      pRingMat.uniforms.gA.value = 1.05 * Math.exp(-dtM / 0.72) * seg(dtM, 0, 0.04);
    }

    marginPt.set(CAL_X + 0.14, midY, CAL_Z);
    loadPt.set(-loadR, topY - 0.12, 0.35);

    return { marginPt, capacityPt, loadPt, coreCenter: V3(0, midY, 0), topY };
  }

  function camAt(shotId, t, T) {
    if (shotId === 'S1') {
      // Move #1: Low camera near ground plane, pulled back cleanly so entire plinth sits above subtitles
      const k = seg(t, 0.0, T.c2);
      const ek = k * k * (3 - 2 * k);
      return {
        pos: V3(lerp(-3.55, -3.05, ek), lerp(1.92, 2.15, ek), lerp(10.35, 9.25, ek)),
        look: V3(lerp(0.24, 0.30, ek), lerp(1.42, 1.52, ek), 0.0),
        fov: lerp(38.0, 35.5, ek),
        shake: 0.0,
      };
    }
    // Move #2: High overhead crane pull-back tucking envelope cleanly above source credit in lower-left
    const k = seg(t, T.c2, T.c3);
    const ek = k * k * (3 - 2 * k);
    return {
      pos: V3(lerp(5.2, 6.0, ek), lerp(12.6, 14.0, ek), lerp(9.4, 10.6, ek)),
      look: V3(lerp(5.5, 6.1, ek), lerp(-0.45, -0.75, ek), lerp(-2.3, -2.7, ek)),
      fov: 36.0,
      shake: 0.0,
    };
  }

  return { scene, u, update, camAt };
}
