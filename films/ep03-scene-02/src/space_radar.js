// Space 1: Portland / Willamette Valley Radar Terrain + Live 3D Flight 1282 Track
// Space 1b: High-Altitude Exterior Boeing 737-9 MAX over Contoured Night Terrain
import * as THREE from 'three';
import {
  makeScanUniforms, SCAN_GLSL, LINE_AA, makeSurfMat, makeLineMat,
  buildNightSky, buildSlipstream, fbm, vnoise, addEdges,
} from './shaders.js';
import { buildBoeing737 } from './aircraft.js';
import { T, flightStateAt } from './timeline.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = x => x * x * (3 - 2 * x);
const eo = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, k) => a + (b - a) * k;

// Schematic Portland / Willamette Valley heightfield:
// PDX airport sits flat at (0, 0, 0) beside the Columbia River (z ~ -180..+60 running WNW-ESE).
// West Hills / Cedar Hills ridge rises in SW (-x, +z); Cascade foothills rise far east (+x).
export function pdxHeight(x, z) {
  const rPDX = Math.hypot(x, z);
  // Flat PDX runway plateau + Columbia River lowland trench
  const riverDist = Math.abs(z - (-0.28 * x - 80));
  const riverCarve = Math.exp(-(riverDist * riverDist) / (130 * 130)) * -10;
  // West Hills / Tualatin Mountains ridge SW of PDX (Cedar Hills area around x=-450, z=+260)
  const westRidge = Math.exp(-Math.pow((x + 480) / 360, 2) - Math.pow((z - 220) / 480, 2)) * 95;
  // Cascade foothills rising toward east (+x > 650)
  const eastHills = THREE.MathUtils.smoothstep(x, 450, 1550) * (135 + 85 * fbm(x * 0.0022 + 3.1, z * 0.0022 - 1.4, 4));
  // General subtle relief
  let h = (fbm(x * 0.0032 + 1.7, z * 0.0032 + 4.3, 5) - 0.45) * 34;
  h += (vnoise(x * 0.014, z * 0.014) - 0.5) * 6;
  h += westRidge + eastHills + riverCarve;
  // Keep PDX tarmac strictly flat inside r < 180 m
  const flatMask = THREE.MathUtils.smoothstep(rPDX, 110, 260);
  return h * flatMask;
}

export function buildRadarSpace() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const u = makeScanUniforms(V3(-0.75, 0, 0.65), V3(-0.4, 0.72, 0.55));
  u.fadeNear.value = 35.0;
  const sky = buildNightSky(20240105, 9000);
  scene.add(sky.group);

  // 1. Portland Radar-Contoured Terrain (220x220 for crisp contours & fast SwiftShader rendering)
  {
    const g = new THREE.PlaneGeometry(3600, 3600, 220, 220);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, pdxHeight(x, z));
    }
    g.computeVertexNormals();
    const m = new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: /* glsl */`
        varying vec3 wp;
        varying vec3 nrm;
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          wp = w.xyz;
          nrm = normal;
          gl_Position = projectionMatrix * viewMatrix * w;
        }
      `,
      fragmentShader: SCAN_GLSL + LINE_AA + /* glsl */`
        varying vec3 wp;
        varying vec3 nrm;
        void main() {
          vec3 n = normalize(nrm);
          float d = scanD(wp);
          float db = beamD(wp);
          float dist = length(wp - camPos);
          float fw = fwidth(dot(wp, D));
          float beam = beamF(db, max(5.0, fw * 1.4)) * BI * smoothstep(30.0, 90.0, dist);
          float glow = glowF(d, 480.0);
          float trail = glowF(d, 2600.0);
          float rad = radarSector(wp);
          float pg = pingF(wp, max(16.0, fw * 3.0));
          float pt = pingTrail(wp, 320.0);

          float lam = clamp(dot(n, L), 0.0, 1.0);
          float graze = pow(1.0 - clamp(n.y, 0.0, 1.0), 0.7);
          float cont = lineAA(wp.y / 14.0, 0.95) * smoothstep(0.0006, 0.012, fwidth(wp.y / 14.0)) * (1.0 - smoothstep(0.30, 1.1, fwidth(wp.y / 14.0)));
          float rr = length(wp.xz - origin.xz);
          float ring = lineAA(rr / 220.0, 1.05) * (1.0 - smoothstep(0.08, 0.55, fwidth(rr / 220.0)));
          float grid = (lineAA(wp.x / 110.0, 0.65) + lineAA(wp.z / 110.0, 0.65))
                     * (1.0 - smoothstep(0.10, 0.55, fwidth(wp.x / 110.0) + fwidth(wp.z / 110.0))) * 0.34;

          vec3 col = vec3(0.004, 0.006, 0.010) * (0.4 + lam) * AMB;
          col += ECHO * (0.04 + lam * 0.30 + graze * 0.28) * (beam * 1.2 + glow * 0.30 + rad * 0.65 + pg * 0.55 + trail * 0.05);
          col += vec3(1.0) * beam * 0.45;
          col += ECHO * cont * (0.12 + beam * 0.55 + glow * 0.48 + rad * 0.75 + pg * 0.55 + trail * 0.16);
          col += ECHO * ring * (0.14 + beam * 0.8 + glow * 0.55 + rad * 0.90 + pg * 1.35 + pt * 0.75) * 0.95;
          col += ECHO * grid * (0.08 + glow * 0.16 + rad * 0.35 + pg * 0.25);

          float fog = 1.0 - exp(-dist / 2400.0);
          col = mix(col, vec3(0.006, 0.009, 0.014), fog * 0.88);
          gl_FragColor = vec4(col * step(0.0, d), 1.0);
        }
      `,
    });
    scene.add(new THREE.Mesh(g, m));
  }

  // 2. PDX Airport Runways 28L & 28R + Columbia River shoreline echo
  {
    const rwySegs = [];
    // Runway 28R (north) and 28L (south), oriented along heading ~284 deg (ESE -> WNW)
    const ang = -0.24;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const rot = (x, z) => V3(x * ca - z * sa, 1.4, x * sa + z * ca);
    for (const zOff of [-22, 24]) {
      const len = 115, hw = 6;
      const p0 = rot(-len, zOff - hw), p1 = rot(len, zOff - hw);
      const p2 = rot(len, zOff + hw), p3 = rot(-len, zOff + hw);
      rwySegs.push(p0, p1, p1, p2, p2, p3, p3, p0);
      // centerline dashes
      for (let x = -len + 12; x < len - 12; x += 22) {
        rwySegs.push(rot(x, zOff), rot(x + 10, zOff));
      }
    }
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rwySegs), makeLineMat(u, { k: 1.45, base: 0.42 })));
  }

  // 3. Live 3D Flight 1282 Trajectory (PDX -> SW climb -> 14,830 ft blowout -> 16,320 ft peak -> U-turn north -> PDX 28L)
  // Coordinates: +X East, +Z South, +Y Altitude (100 units = 10,000 ft)
  const WAYPOINTS = [
    V3(25,    2,   -20),  // PDX Takeoff 28R (17:07)
    V3(-160,  46,  -55),  // initial climb WNW across Columbia
    V3(-330,  96,   35),  // turning SW over Portland
    V3(-460,  148, 195),  // ~17:13 14,830 ft Blowout over Cedar Hills / Beaverton!
    V3(-540,  163, 355),  // 17:13:41 Peak 16,320 ft
    V3(-590,  142, 520),  // 17:13:56 Autopilot dialed 23k -> 10k, emergency descent SW
    V3(-540,  109, 690),  // 17:16:56 Turn north to PDX begins
    V3(-310,  90.5,670),  // 17:18:05 Cabin altitude warning clears (9,050 ft / 10.48 psi)
    V3(-130,  64,  490),  // heading north toward Columbia River
    V3(160,   38,  260),  // base leg east of PDX
    V3(270,   20,  95),   // lining up final Runway 28L
    V3(110,   7,   42),   // short final 28L
    V3(-15,   1.8, 18),   // 17:26:46 Safe touchdown Runway 28L
  ];
  const flightCurve = new THREE.CatmullRomCurve3(WAYPOINTS, false, 'centripetal', 0.45);
  const SAMPLES = 240;
  const curvePts = flightCurve.getPoints(SAMPLES);

  // Full glowing warm 3D ribbon + vertical altitude drop-curtain
  const trackPos = new Float32Array((SAMPLES + 1) * 3);
  const trackU   = new Float32Array(SAMPLES + 1);
  for (let i = 0; i <= SAMPLES; i++) {
    const pt = curvePts[i];
    trackPos.set([pt.x, pt.y, pt.z], i * 3);
    trackU[i] = i / SAMPLES;
  }
  const trackUUniform = { value: 0.05 };
  const trackGeo = new THREE.BufferGeometry();
  trackGeo.setAttribute('position', new THREE.BufferAttribute(trackPos, 3));
  trackGeo.setAttribute('au', new THREE.BufferAttribute(trackU, 1));
  const trackMat = new THREE.ShaderMaterial({
    uniforms: { curU: trackUUniform, warnU: { value: 0.34 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute float au;
      varying float vu;
      void main() {
        vu = au;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform float curU;
      uniform float warnU;
      varying float vu;
      void main() {
        if (vu > curU) discard;
        float head = exp(-pow((curU - vu) / 0.04, 2.0));
        float tail = 0.35 + 0.65 * smoothstep(0.0, curU + 0.001, vu);
        vec3 col = mix(vec3(0.95, 0.77, 0.55), vec3(1.0, 0.94, 0.85), head);
        gl_FragColor = vec4(col * (0.85 * tail + 0.65 * head), 1.0);
      }
    `,
  });
  const trackLine = new THREE.Line(trackGeo, trackMat);
  scene.add(trackLine);

  // Thick glowing ribbon tube for crisp visibility at 1080p
  const tubeGeo = new THREE.TubeGeometry(flightCurve, SAMPLES, 2.1, 8, false);
  const tubeU = new Float32Array(tubeGeo.attributes.position.count);
  for (let i = 0; i < tubeU.length; i++) {
    tubeU[i] = Math.floor(i / 9) / SAMPLES;
  }
  tubeGeo.setAttribute('au', new THREE.BufferAttribute(tubeU, 1));
  const tubeMat = new THREE.ShaderMaterial({
    uniforms: { curU: trackUUniform },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute float au;
      varying float vu;
      void main() {
        vu = au;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform float curU;
      varying float vu;
      void main() {
        if (vu > curU) discard;
        float head = exp(-pow((curU - vu) / 0.035, 2.0));
        vec3 col = mix(vec3(0.95, 0.77, 0.55), vec3(1.0, 0.95, 0.86), head);
        gl_FragColor = vec4(col * (0.55 + 0.80 * head), 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(tubeGeo, tubeMat));

  // Ground-projection shadow track + vertical altitude drop-posts (reads altitude in 3D!)
  {
    const dropPos = [];
    const dropU = [];
    for (let i = 0; i <= SAMPLES; i += 4) {
      const pt = curvePts[i];
      const gy = pdxHeight(pt.x, pt.z) + 1.0;
      dropPos.push(pt.x, pt.y, pt.z, pt.x, gy, pt.z);
      dropU.push(i / SAMPLES, i / SAMPLES);
    }
    for (let i = 0; i < SAMPLES; i++) {
      const a = curvePts[i], b = curvePts[i + 1];
      dropPos.push(a.x, pdxHeight(a.x, a.z) + 1.5, a.z, b.x, pdxHeight(b.x, b.z) + 1.5, b.z);
      dropU.push(i / SAMPLES, (i + 1) / SAMPLES);
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.Float32BufferAttribute(dropPos, 3));
    dg.setAttribute('au', new THREE.Float32BufferAttribute(dropU, 1));
    const dm = new THREE.ShaderMaterial({
      uniforms: { curU: trackUUniform },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `attribute float au; varying float vu; void main() { vu = au; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float curU; varying float vu; void main() { if (vu > curU) discard; gl_FragColor = vec4(vec3(0.70, 0.86, 1.0) * 0.24, 1.0); }`,
    });
    scene.add(new THREE.LineSegments(dg, dm));
  }

  // Leading-tip wireframe aircraft blip (oriented along tangent)
  const blip = new THREE.Group();
  {
    const pts = [
      V3(0, 0, 14), V3(0, 0, -12),       // fuselage
      V3(-15, 0, -2), V3(0, 0, 4),       // port wing
      V3(15, 0, -2), V3(0, 0, 4),        // stbd wing
      V3(-6, 0, -11), V3(6, 0, -11),     // tailplane
      V3(0, 0, -11), V3(0, 5.5, -13),    // fin
    ];
    const m = new THREE.LineBasicMaterial({ color: 0xffe8cc });
    blip.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), m));
    const core = new THREE.Mesh(new THREE.SphereGeometry(4.0, 14, 10), new THREE.MeshBasicMaterial({ color: 0xf2c48d }));
    blip.add(core);
  }
  scene.add(blip);

  // Blowout & Turn waypoint reference positions for overlay leader lines
  const ptPDX = V3(0, 4, 0);
  const ptBlowout = flightCurve.getPoint(0.34);
  const ptTurnNorth = flightCurve.getPoint(0.67);
  const ptClear = flightCurve.getPoint(0.76);

  function update(t, shotId) {
    const fs = flightStateAt(t);
    const uVal = clamp(fs.u, 0.02, 1.0);
    trackUUniform.value = uVal;

    const pos = flightCurve.getPoint(uVal);
    const tan = flightCurve.getTangent(uVal).normalize();
    blip.position.copy(pos);
    blip.lookAt(pos.clone().add(tan));

    // Active radial radar sweep rotating from PDX + periodic ground scan
    u.origin.value.copy(shotId === 'S6' && t >= T.warnClear ? pos : ptPDX);
    u.radAng.value = -t * 1.15 - 0.6;
    u.radA.value = shotId === 'S1' ? 0.85 : 0.72;
    // Analytic scan plane already swept across PDX on Frame 1 so Frame 1 is LIVE!
    const surge = Math.floor(t / 1.2) + eo(clamp((t % 1.2) / 0.85));
    u.S.value = shotId === 'S1' ? 180 + surge * 260 : 2800;
    u.SP.value = 3200; // ensures whole Portland radar basin is illuminated from Frame 1
    u.BI.value = shotId === 'S1' ? 0.75 : 0.45;
    u.AMB.value = 0.95;
    u.RL.value = 1.0;

    // Radial ping pulses (periodic PDX pings in S1, big relief ping at T.warnClear in S6!)
    u.PR_.value = 0;
    u.PA.value = 0;
    if (shotId === 'S1') {
      const k = (t + 0.3) % 2.4;
      u.PR_.value = k * 420;
      u.PA.value = Math.exp(-k / 0.9) * 0.95 * seg(k, 0, 0.06);
    } else if (shotId === 'S6') {
      if (t >= T.warnClear) {
        const k = t - T.warnClear;
        u.origin.value.set(pos.x, 0, pos.z);
        u.PR_.value = 1400 * (1 - Math.exp(-k / 1.1));
        u.PA.value = Math.exp(-k / 1.4) * 2.2 * seg(k, 0, 0.05);
      } else {
        const k = (t - T.s6) % 2.4;
        u.origin.value.copy(ptPDX);
        u.PR_.value = k * 450;
        u.PA.value = Math.exp(-k / 0.9) * 0.7;
      }
    }
    return { aircraftPos: pos, ptPDX, ptBlowout, ptTurnNorth, ptClear };
  }

  function camAt(t, shotId) {
    const fs = flightStateAt(t);
    const cur = flightCurve.getPoint(clamp(fs.u, 0.02, 1.0));
    if (shotId === 'S1') {
      // High 3/4 wide looking SW from NE of PDX, keeping PDX runways AND the live rising Flight 1282 ribbon in frame!
      const k = seg(t, T.s1, T.s2);
      const pos = V3(lerp(420, 260, k), lerp(310, 395, k), lerp(-340, -210, k));
      const look = V3(lerp(-110, -240, k), lerp(48, 86, k), lerp(20, 115, k));
      return { pos, look, fov: 42 };
    }
    // S6: Overhead-oblique sweeping arc watching the full U-turn north back toward PDX
    const k = ss(seg(t, T.s6, T.s7));
    const ang = lerp(0.55, 0.02, k);
    const center = V3(-280, 60, 420);
    const dist = lerp(920, 820, k);
    const pos = center.clone().add(V3(Math.sin(ang) * dist, lerp(560, 480, k), Math.cos(ang) * dist));
    const look = center.clone().lerp(cur, 0.35);
    return { pos, look, fov: 42 };
  }

  return { scene, u, sky, update, camAt, ptPDX, ptBlowout, ptTurnNorth, ptClear };
}

// ---------------------------------------------------------------- Space 1b: Exterior 737-9 MAX (Shots 2 & 4)
export function buildExteriorSpace() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const u = makeScanUniforms(V3(0.25, 0.05, 1.0), V3(0.55, 0.65, 0.52));
  u.fadeNear.value = 6.0;
  const sky = buildNightSky(12820105, 10000);
  scene.add(sky.group);

  // Far nocturnal Oregon contour terrain deck beneath the climbing/descending aircraft
  const deckGroup = new THREE.Group();
  {
    const g = new THREE.PlaneGeometry(4200, 4200, 140, 140);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const h = (fbm(x * 0.002 + 2.1, z * 0.002 - 3.3, 4) - 0.45) * 95;
      p.setY(i, h);
    }
    g.computeVertexNormals();
    const m = new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: `varying vec3 wp; void main() { vec4 w = modelMatrix * vec4(position, 1.0); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: SCAN_GLSL + LINE_AA + /* glsl */`
        varying vec3 wp;
        void main() {
          float dist = length(wp - camPos);
          float cont = lineAA(wp.y / 12.0, 0.9) * (1.0 - smoothstep(0.25, 1.0, fwidth(wp.y / 12.0)));
          float grid = (lineAA(wp.x / 140.0, 0.7) + lineAA(wp.z / 140.0, 0.7)) * 0.25;
          vec3 col = ECHO * (cont * 0.30 + grid * 0.14) * exp(-dist / 1600.0);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.y = -210;
    deckGroup.add(mesh);
  }
  scene.add(deckGroup);

  const jet = buildBoeing737(u, { withGear: false, withPlugGhosts: true });
  scene.add(jet.root);

  const slip = buildSlipstream(51282, 1600, 62.0);
  scene.add(slip.mesh);

  function update(t, shotId) {
    // Scroll terrain deck aft smoothly so the jet feels genuinely airborne at ~280 kt
    deckGroup.position.z = -((t * 85) % 140);

    if (shotId === 'S2') {
      // Climbing toward 14,830 ft: pitch +12 deg, subtle climb buffet; plug begins unseating at 11.8 s
      const k = seg(t, T.s2, T.s3);
      jet.root.rotation.set(-0.21, 0, 0.04 * Math.sin(t * 0.8)); // nose pitched UP (-X rotation lifts +Z nose!)
      jet.root.position.set(0, 0, 0);

      // Scan plane sweeps aft -> nose along fuselage
      const sweep = -26 + 52 * eo(seg(t, T.s2 - 0.1, T.s2 + 2.4)) + (t - T.s2) * 2.0;
      u.S.value = sweep;
      u.SP.value = 120; // keep airframe visible with glowing contour scan sweeping over it
      u.BI.value = 1.0 - 0.35 * seg(t, T.s2 + 2.5, T.s3);
      u.AMB.value = 1.0;
      u.RL.value = 1.0;
      u.PR_.value = 0; u.PA.value = 0;

      // Plug flush until 11.95s, then jolts upward & outward right before the 12.40s decompression blast!
      const tear = seg(t, 11.95, T.s3);
      jet.plugGroup.visible = true;
      jet.plugGroup.position.set(
        jet.breachPos.x + 1.45 * tear * tear,
        jet.breachPos.y + 0.16 * tear,
        jet.breachPos.z - 0.65 * tear * tear
      );
      jet.plugGroup.rotation.set(0, 0.35 * tear, -0.22 * tear);
      jet.breachRim.visible = t >= T.warnPlug;
      jet.plugGhosts.forEach((g, i) => {
        const lag = Math.max(0, tear - (i + 1) * 0.12);
        g.visible = tear > 0.05 && lag > 0;
        if (g.visible) {
          g.position.set(
            jet.breachPos.x + 1.45 * lag * lag,
            jet.breachPos.y + 0.16 * lag,
            jet.breachPos.z - 0.65 * lag * lag
          );
          g.rotation.set(0, 0.35 * lag, -0.22 * lag);
          g.material.uniforms.gA.value = 0.45 * Math.pow(0.75, i);
        }
      });

      slip.uniforms.A.value = 0.35 + 0.25 * k;
      slip.uniforms.vdir.value.set(0, -0.20, -1).normalize();
      slip.uniforms.len.value = 2.6;
      slip.uniforms.off.value.set(0, -t * 14, -t * 68);
    } else {
      // S4: Peak 16,320 ft (22.2s) -> Emergency Descent! Plug is GONE, dark breach rimmed crimson.
      const crest = ss(seg(t, T.s4 + 1.0, T.peakHit + 2.4));
      const pitchRad = lerp(-0.18, 0.17, crest); // nose up -> level at 16,320 -> pitching nose DOWN!
      const rollRad = lerp(0.03, -0.14, ss(seg(t, T.peakHit, T.s5)));
      jet.root.rotation.set(pitchRad, 0, rollRad);
      jet.root.position.set(0, Math.sin(seg(t, T.s4, T.s5) * Math.PI) * 1.4, 0);

      jet.plugGroup.visible = false;
      jet.breachRim.visible = true;
      jet.plugGhosts.forEach(g => { g.visible = false; });

      const sweep = -28 + 58 * eo(seg(t, T.s4 - 0.1, T.s4 + 2.0));
      u.S.value = sweep;
      u.SP.value = 120;
      u.BI.value = 0.9 - 0.4 * seg(t, T.s4 + 2.2, T.s5);
      u.AMB.value = 1.0;
      u.RL.value = 1.05;

      // Radial shock echo on peak altitude crest (22.2s) — controlled amplitude to avoid dorsal bloom
      const pk = t - T.peakHit;
      if (pk > 0 && pk < 3.5) {
        u.origin.value.set(0, 0, 0);
        u.PR_.value = pk * 22;
        u.PA.value = Math.exp(-pk / 1.1) * 0.48 * seg(pk, 0, 0.05);
      } else {
        u.PR_.value = 0; u.PA.value = 0;
      }

      slip.uniforms.A.value = 0.65;
      slip.uniforms.vdir.value.set(0.08, 0.12 * (crest - 0.5), -1).normalize();
      slip.uniforms.len.value = 3.8;
      slip.uniforms.off.value.set(0, t * 8, -t * 92);
    }

    jet.root.updateMatrixWorld(true);
    const breachWorld = jet.breachPos.clone().applyMatrix4(jet.root.matrixWorld);
    return { breachWorld };
  }

  function camAt(t, shotId) {
    if (shotId === 'S2') {
      // Low port (+X) 3/4 climbing chase pushing closer to the left MED plug at Row 26 (nose screen-left!)
      const k = ss(seg(t, T.s2, T.s3));
      const pos = V3(lerp(24, 14.5, k), lerp(-4.5, 0.5, k), lerp(-14, -10.5, k));
      const look = V3(1.2, lerp(0.5, 0.3, k), lerp(-1.0, -4.5, k));
      return { pos, look, fov: 38, shake: 0.0018 + 0.005 * seg(t, 11.7, T.s3) };
    }
    // S4: Wide port-high (+X) side orbit cresting with the aircraft as it pitches nose-down (nose screen-left!)
    const k = ss(seg(t, T.s4, T.s5));
    const ang = lerp(-0.42, 0.36, k);
    const r = lerp(31, 27, k);
    const pos = V3(Math.cos(ang) * r, lerp(5.5, 8.2, k), -4.0 + Math.sin(ang) * r);
    const look = V3(0, lerp(0.8, -0.8, k), -1.5);
    return { pos, look, fov: 40, shake: 0.0028 };
  }

  return { scene, u, sky, slip, jet, update, camAt };
}
