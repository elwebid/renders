// Space #3: Macro 3D Steel Stop-Pad Margin Chamber (Shot 3: 12.15 - 18.60 s)
// High-detail schematic forensic cutaway of ONE fuselage door-frame jamb stop pad (cold blue rim)
// and the mating warm-accent (#F2C48D) door-plug stop fitting migrating upward millimeter by millimeter
// across 153 pressurization cycles (001 -> 153 -> Flight 154 lip clearance -> MARGIN: 0!).
// Strictly obeys styles/dark-documentary/STYLE.md: black until scanned, fwidth-AA contour/grid echoes,
// cold blue rim, single warm accent on the creeping stop fitting, crimson empty arrestor bolt boss.
import * as THREE from 'three';
import { clamp, seg, eo, eio, lerp } from './timeline.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildStopPadSpace() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const u = {
    S: { value: -6.0 },
    D: { value: V3(0.85, 0.38, 0.36).normalize() },
    BI: { value: 1.0 },
    RL: { value: 1.0 },
    camPos: { value: new THREE.Vector3() },
    Lsun: { value: V3(-0.45, 0.72, 0.55).normalize() },
    pingR: { value: 0.0 },
    pingA: { value: 0.0 },
    pingO: { value: V3(0.0, 0.45, 0.18) },
    cycA: { value: 0.0 },
    time: { value: 0.0 },
  };

  const SCAN_M = /* glsl */`
    uniform float S;
    uniform vec3 D;
    uniform float BI;
    uniform float RL;
    uniform vec3 camPos;
    uniform vec3 Lsun;
    uniform float pingR;
    uniform float pingA;
    uniform vec3 pingO;
    uniform float cycA;
    const vec3 ECHO = vec3(0.70, 0.86, 1.00);
    const vec3 WARM = vec3(0.95, 0.77, 0.55);
    const vec3 CRIM = vec3(1.00, 0.45, 0.38);
    float revD(vec3 wp) { return S - dot(wp, D); }
    float pingF(vec3 wp) {
      float r = length(wp - pingO);
      float x = (r - pingR) / 0.14;
      return pingA * exp(-x * x);
    }
    float lineAA(float v, float px) {
      float f = abs(fract(v - 0.5) - 0.5);
      return 1.0 - smoothstep(0.0, px, f / max(fwidth(v), 1e-5));
    }
  `;

  const padSurf = ({ tone = 0.075, rim = 0.78, warm = 0.0, grid = false } = {}) => new THREE.ShaderMaterial({
    uniforms: u,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      varying vec3 wp; varying vec3 lp; varying vec3 nrm;
      void main() {
        lp = position;
        vec4 w = modelMatrix * vec4(position, 1.0);
        wp = w.xyz;
        nrm = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: SCAN_M + /* glsl */`
      varying vec3 wp; varying vec3 lp; varying vec3 nrm;
      void main() {
        vec3 n = normalize(nrm);
        vec3 V = normalize(camPos - wp);
        if (dot(n, V) < 0.0) n = -n;
        float d = revD(wp);
        float seen = step(0.0, d);
        float lam = clamp(dot(n, Lsun), 0.0, 1.0);
        float r = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 2.5);
        float beam = exp(-(d * d) / 0.025) * BI;
        float glow = d > 0.0 ? exp(-d / 2.4) : 0.0;
        float pg = pingF(wp);

        vec3 tint = mix(vec3(0.74, 0.85, 0.98), WARM, ${warm.toFixed(2)});
        vec3 ec = mix(ECHO, WARM, ${(warm * 0.82).toFixed(2)});
        vec3 c = tint * ${tone.toFixed(3)} * (0.28 + 0.82 * lam);
        c += ec * (0.14 + 0.58 * lam + 0.35 * r) * (beam * 0.85 + glow * 0.38 + pg * 0.70 + cycA * 0.25);
        c += vec3(1.0) * beam * 0.35;
        c += mix(vec3(0.46, 0.74, 1.0), WARM * 1.15, ${(warm * 0.85).toFixed(2)}) * r * ${rim.toFixed(2)} * RL;
        ${grid ? `
        float gl = max(lineAA(lp.y / 0.12, 0.75), lineAA(lp.x / 0.16, 0.65));
        gl *= (1.0 - smoothstep(0.15, 0.7, fwidth(lp.y / 0.12)));
        c += ec * gl * (0.16 + glow * 0.30 + pg * 0.55);` : ''}
        gl_FragColor = vec4(c * seen, 1.0);
      }
    `,
  });

  const padLine = (k = 1.0, col = 'ECHO', always = false) => new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 wp; void main() { vec4 w = modelMatrix * vec4(position, 1.0); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: SCAN_M + /* glsl */`
      varying vec3 wp;
      void main() {
        float d = revD(wp);
        float seen = ${always ? '1.0' : 'step(0.0, d)'};
        float pg = pingF(wp);
        float a = seen * (0.26 + 0.58 * exp(-max(d, 0.0) / 2.2) + 1.05 * BI * exp(-d * d / 0.03) + pg * 0.90 + cycA * 0.20);
        gl_FragColor = vec4(${col} * a * ${k.toFixed(2)}, 1.0);
      }
    `,
  });

  const addE = (mesh, mat, thr = 22) => {
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, thr), mat);
    e.position.copy(mesh.position);
    e.rotation.copy(mesh.rotation);
    e.scale.copy(mesh.scale);
    mesh.parent.add(e);
    return e;
  };

  const Lhi = padLine(1.05, 'ECHO');
  const Lmid = padLine(0.55, 'ECHO');
  const Llo = padLine(0.24, 'ECHO');
  const Lwarm = padLine(1.38, 'WARM', true);
  const Lcrim = padLine(1.35, 'CRIM', true);

  const frameMetal = padSurf({ tone: 0.052, rim: 0.58, grid: true });
  const stopPadSteel = padSurf({ tone: 0.110, rim: 0.92, grid: false });
  const plugBodyMat = padSurf({ tone: 0.088, rim: 0.72, warm: 0.45, grid: true });
  const plugFitWarm = padSurf({ tone: 0.165, rim: 1.15, warm: 1.0 });

  // ================= 1. ARCHITECTURAL REFERENCE CHAMBER GRID =================
  {
    const pts = [];
    // Vertical backdrop measurement grid (z = -1.6) & floor survey grid (y = -1.75)
    for (let x = -4.2; x <= 4.2; x += 0.35) pts.push(V3(x, -1.75, -1.65), V3(x, 2.45, -1.65));
    for (let y = -1.75; y <= 2.45; y += 0.35) pts.push(V3(-4.2, y, -1.65), V3(4.2, y, -1.65));
    for (let x = -4.2; x <= 4.2; x += 0.42) pts.push(V3(x, -1.75, -1.65), V3(x, -1.75, 2.2));
    for (let z = -1.65; z <= 2.2; z += 0.42) pts.push(V3(-4.2, -1.75, z), V3(4.2, -1.75, z));
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), Llo));

    // Concentric radar range rings centered right on the stop-pad lip (0, 0.45, 0)
    const rPts = [];
    for (const rad of [0.95, 1.65, 2.55]) {
      for (let i = 0; i < 80; i++) {
        const a0 = (i / 80) * Math.PI * 2, a1 = ((i + 1) / 80) * Math.PI * 2;
        rPts.push(
          V3(Math.cos(a0) * rad, 0.45 + Math.sin(a0) * rad, -1.62),
          V3(Math.cos(a1) * rad, 0.45 + Math.sin(a1) * rad, -1.62)
        );
      }
    }
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rPts), Lmid));
  }

  // ================= 2. STATIONARY FUSELAGE JAMB & STEEL STOP PAD (LEFT / -X) =================
  const jamb = new THREE.Group();
  scene.add(jamb);
  {
    // Vertical structural fuselage jamb C-beam (-1.55 .. -0.32)
    const web = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.55, 0.88), frameMetal);
    web.position.set(-1.05, 0.15, -0.05);
    jamb.add(web); addE(web, Lmid, 24);

    // Outer skin lip flange & inner cabin flange
    for (const fz of [0.36, -0.46]) {
      const fl = new THREE.Mesh(new THREE.BoxGeometry(0.76, 3.55, 0.08), frameMetal);
      fl.position.set(-0.76, 0.15, fz);
      jamb.add(fl); addE(fl, Lhi, 24);
    }

    // Horizontal fuselage structural stringers tying into jamb
    for (const sy of [-1.05, 0.05, 1.15]) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.10, 0.62), frameMetal);
      st.position.set(-1.62, sy, -0.05);
      jamb.add(st); addE(st, Lmid, 24);
    }

    // HERO FIXED STEEL FUSELAGE STOP PAD: sits at x = -0.38 .. -0.04, y = -0.36 .. +0.44, z = +0.06 .. +0.44
    // This is the outward-facing mechanical abutment that holds cabin pressure INWARD!
    // Its TOP EDGE at y = +0.44 is the exact physical margin threshold!
    const padShape = new THREE.Shape();
    padShape.moveTo(-0.38, -0.36);
    padShape.lineTo(-0.02, -0.36);
    padShape.lineTo( 0.02, -0.30);
    padShape.lineTo( 0.02,  0.38);
    padShape.lineTo(-0.03,  0.44); // crisp chamfered top release lip at y = +0.44!
    padShape.lineTo(-0.38,  0.44);
    padShape.closePath();

    const padGeo = new THREE.ExtrudeGeometry(padShape, { depth: 0.38, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
    const padMesh = new THREE.Mesh(padGeo, stopPadSteel);
    padMesh.position.set(0, 0, 0.04);
    jamb.add(padMesh);
    addE(padMesh, Lhi, 22);

    // Mounting flange bolts securing the fixed fuselage stop pad to the jamb
    for (const by of [-0.22, 0.04, 0.30]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.44, 12), stopPadSteel);
      b.rotation.x = Math.PI / 2;
      b.position.set(-0.26, by, 0.23);
      jamb.add(b); addE(b, Lhi, 26);
    }

    // Crisp illuminated horizontal datum line marking the TOP RELEASE LIP (y = +0.44)
    const lipPts = [
      V3(-0.46, 0.44, 0.44), V3(0.42, 0.44, 0.44),
      V3(-0.46, 0.44, 0.04), V3(0.42, 0.44, 0.04),
    ];
    jamb.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lipPts), Lcrim));

    // Crimson EMPTY VERTICAL ARRESTOR BOLT BOSS below the pad (0 OF 4 BOLTS!)
    const bossOuter = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.020, 10, 24), frameMetal);
    bossOuter.position.set(-0.20, -0.76, 0.36);
    jamb.add(bossOuter); addE(bossOuter, Lcrim, 20);

    const bossCross = [
      V3(-0.34, -0.76, 0.38), V3(-0.06, -0.76, 0.38),
      V3(-0.20, -0.90, 0.38), V3(-0.20, -0.62, 0.38),
    ];
    jamb.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(bossCross), Lcrim));
  }

  // ================= 3. MOVING DOOR-PLUG FITTING ASSEMBLY (WARM ACCENT #F2C48D) =================
  // Seated BEHIND the fuselage stop pad (cabin pressure pushes toward +Z / exterior,
  // so the plug fitting at z = -0.34 .. +0.02 bears directly against the back face of the fuselage stop pad!).
  // As it creeps UPWARD (+Y), overlap shrinks millimeter by millimeter until bottom edge y_bot > +0.44 -> BLOWOUT (+Z)!
  const plugAssy = new THREE.Group();
  scene.add(plugAssy);

  const fittingShape = new THREE.Shape();
  fittingShape.moveTo(-0.06, -0.34);
  fittingShape.lineTo( 0.42, -0.34);
  fittingShape.lineTo( 0.42,  0.34);
  fittingShape.lineTo(-0.02,  0.34);
  fittingShape.lineTo(-0.06,  0.29);
  fittingShape.closePath();

  const fitGeo = new THREE.ExtrudeGeometry(fittingShape, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 2 });
  // Base local y spans [-0.34, +0.34], z spans [-0.36, -0.02] (bearing directly against fixed stop pad at z = +0.04!)
  const fitMesh = new THREE.Mesh(fitGeo, plugFitWarm);
  fitMesh.position.set(0.0, 0.0, -0.36);
  plugAssy.add(fitMesh);
  const fitEdge = addE(fitMesh, Lwarm, 20);

  // Structural door-plug edge beam & stiffener web attached to the right (+X) of the fitting
  const pBeam = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.25, 0.24), plugBodyMat);
  pBeam.position.set(0.84, 0.08, -0.22);
  plugAssy.add(pBeam); addE(pBeam, Lwarm, 24);

  for (const ry of [-0.62, 0.0, 0.62]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.08, 0.32), plugBodyMat);
    rib.position.set(0.84, ry, -0.24);
    plugAssy.add(rib); addE(rib, Lhi, 24);
  }

  // Guide roller arm riding vertically along the jamb track
  const rollerArm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.14), plugFitWarm);
  rollerArm.position.set(0.22, 0.82, -0.20);
  plugAssy.add(rollerArm); addE(rollerArm, Lwarm, 22);
  const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 18), stopPadSteel);
  roller.rotation.x = Math.PI / 2;
  roller.position.set(-0.02, 0.82, -0.20);
  plugAssy.add(roller); addE(roller, Lhi, 22);

  // ================= 4. WIREFRAME CREEP & RELEASE MOTION-ECHO GHOSTS =================
  const ghostGeo = new THREE.EdgesGeometry(fitGeo, 18);
  const ghosts = [];
  for (let i = 0; i < 6; i++) {
    const col = i < 3 ? new THREE.Vector3(0.95, 0.77, 0.55) : new THREE.Vector3(0.70, 0.86, 1.00);
    const gm = new THREE.ShaderMaterial({
      uniforms: { gA: { value: 0.0 }, gCol: { value: col } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float gA; uniform vec3 gCol; void main() { gl_FragColor = vec4(gCol * gA, 1.0); }`,
    });
    const gl = new THREE.LineSegments(ghostGeo, gm);
    gl.frustumCulled = false;
    scene.add(gl);
    ghosts.push({ mesh: gl, mat: gm });
  }

  // ================= 5. DETERMINISTIC KINEMATICS (001 -> 153 -> 154 MARGIN: 0) =================
  // Overlap = 1.0 when dy = 0.00 (fitting bottom at -0.34, stop pad top at +0.44 -> 0.78 m full overlap).
  // Clearance happens when dy = +0.78 (fitting bottom reaches +0.44, exact lip of fixed stop pad!).
  function creepPose(t, T) {
    // Phase 1 (12.35 -> 14.95): 153 pressurization cycles ratchet dy from 0.00 up to 0.70 (90% margin spent!)
    const p1 = seg(t, T.creepStart, T.pause1Start);
    // Staircase millimeter ratchet blended with continuous climb so it feels mechanical yet smooth
    const steps = 14;
    const raw = p1 * steps;
    const stp = (Math.floor(raw) + eo(clamp((raw - Math.floor(raw)) / 0.55))) / steps;
    const climb1 = lerp(p1, stp, 0.55);

    // Phase 2 (14.95 -> 15.55): Near-Silence #1 — frozen on the razor-thin remaining lip!
    // Phase 3 (15.55 -> 17.55): Final millimeter creep spends the last 10% (dy: 0.70 -> 0.79)
    const p3 = seg(t, T.pause1End, T.padRelease);
    const s3 = p3 * 4;
    const stp3 = (Math.floor(s3) + eo(clamp((s3 - Math.floor(s3)) / 0.65))) / 4;
    const climb3 = lerp(p3, stp3, 0.45);

    const dy = 0.70 * climb1 + 0.095 * climb3;

    // Phase 4 (t >= T.padRelease = 17.55): Cleared the stop pad! Cabin pressure blasts it outward (+Z/+X) cleanly in frame!
    const rel = seg(t, T.padRelease, T.padRelease + 0.95);
    const relE = eo(rel);
    const dz = relE * 1.15;
    const dx = relE * 0.92;
    const extraY = relE * 0.24;
    const ry = -relE * 0.38;
    const rz = -relE * 0.14;

    const overlap = clamp(1.0 - dy / 0.78, 0, 1);
    const flights = t < T.creepStart
      ? 1
      : t < T.pause1Start
        ? Math.min(153, Math.max(1, Math.round(1 + 152 * climb1)))
        : t < T.padRelease
          ? 153
          : 154;

    return { dx, dy: dy + extraY, dz, ry, rz, overlap, flights, released: t >= T.padRelease };
  }

  function update(t, T) {
    u.time.value = t;
    // Analytic scan plane illuminates chamber smoothly on wipe-in
    const sk = eo(seg(t, T.c3 - 0.15, T.c3 + 1.05));
    u.S.value = lerp(-3.6, 5.2, sk);
    u.BI.value = 1.0 - 0.65 * seg(t, T.c3 + 0.85, T.c3 + 1.50);

    // Cyclic pressurization pulse highlight during 153 flights
    const inCyc = t >= T.creepStart && t < T.pause1Start ? 1 : 0;
    const phase = ((t - T.creepStart) / 0.175) % 1;
    u.cycA.value = inCyc * Math.exp(-phase * 7.0);

    // Release radial shockwave ping at T.padRelease
    const kRel = t - T.padRelease;
    if (kRel > 0 && kRel < 2.2) {
      u.pingR.value = 3.8 * (1 - Math.exp(-kRel / 0.55));
      u.pingA.value = 1.8 * Math.exp(-kRel / 0.65) * seg(kRel, 0, 0.04);
    } else {
      u.pingR.value = 0;
      u.pingA.value = 0;
    }

    const pose = creepPose(t, T);
    plugAssy.position.set(pose.dx, pose.dy, pose.dz);
    plugAssy.rotation.set(0, pose.ry, pose.rz);

    // Wireframe motion-echo ghosts:
    // Before release: stacked below showing accumulated upward millimeter creep!
    // After release: trailing backward along outward blowout path!
    ghosts.forEach((gh, i) => {
      if (!pose.released) {
        const frac = (i + 1) / (ghosts.length + 1);
        const gy = pose.dy * (1 - frac);
        gh.mesh.position.set(0, gy, -0.36);
        gh.mesh.rotation.set(0, 0, 0);
        const vis = seg(t, T.creepStart + 0.25, T.creepStart + 0.90) * clamp(pose.dy / 0.25);
        gh.mat.uniforms.gA.value = vis * 0.26 * Math.pow(0.78, i);
      } else {
        const lag = 0.055 * (i + 1);
        const gp = creepPose(Math.max(T.padRelease - 0.02, t - lag), T);
        gh.mesh.position.set(gp.dx, gp.dy, gp.dz - 0.36);
        gh.mesh.rotation.set(0, gp.ry, gp.rz);
        gh.mat.uniforms.gA.value = 0.42 * Math.pow(0.74, i);
      }
      gh.mesh.visible = gh.mat.uniforms.gA.value > 0.004;
    });

    return pose;
  }

  // Tight macro mechanical push-in + subtle micro-tilt tracking the rising stop lip
  function camAt(t, t0, t1, T) {
    const k = seg(t, t0, t1);
    const e = eio(k);
    const push = seg(t, T.pause1End, T.padRelease + 0.35);
    const jolt = t >= T.padRelease ? Math.exp(-(t - T.padRelease) * 9.0) * Math.sin((t - T.padRelease) * 34) * 0.04 : 0;

    const pos = V3(
      0.78 - 0.34 * e + jolt,
      0.16 + 0.28 * e + 0.10 * eo(push),
      4.05 - 0.55 * e - 0.18 * eo(push)
    );
    const look = V3(
      0.12 + 0.12 * eo(push),
      0.10 + 0.26 * e + 0.06 * eo(push),
      0.05
    );
    return { pos, look, fov: 40 - 3 * eo(push), shake: t >= T.padRelease ? 0.006 * Math.exp(-(t - T.padRelease) * 4) : 0.0008 };
  }

  return {
    scene,
    u,
    update,
    camAt,
    lipPt: V3(-0.02, 0.44, 0.42),
    boltPt: V3(-0.20, -0.92, 0.38),
    fitPt: () => V3(plugAssy.position.x + 0.22, plugAssy.position.y + 0.12, plugAssy.position.z - 0.18),
  };
}
