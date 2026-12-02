// Space #2: Boeing 737-9 MAX Architectural Cabin Interior Cutaway (Rows 24-28)
// Signature shot of Episode 3, Scene 1:
//   Open center-aisle forensic view looking cleanly across sculpted 3-3 airline seats
//   (Rows 25 cutaway-ghosted on port side so Row 26 has a 100% unobstructed sightline!),
//   cylindrical fuselage station ribs, overhead luggage bins, illuminated floor aisle rails,
//   occupied seats rendered with crisp cold-blue echo rim & buckled occupancy indicators ("177 ABOARD · 0 FATALITIES"),
//   and Seat 26A isolated directly beside the gaping crimson-framed Row 26 fuselage breach as a stark
//   hollow warm-accent (#F2C48D) wireframe outline inches from open starlit dusk sky & rushing slipstream wind!
import * as THREE from 'three';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildCabinSpace(rng) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const u = {
    S: { value: -10.0 },
    D: { value: V3(0.25, 0, 0.97).normalize() }, // scan sweeps across aisle toward port Row 26A & breach
    BI: { value: 1.0 },
    RL: { value: 1.0 },
    camPos: { value: new THREE.Vector3() },
    Lsun: { value: V3(-0.35, 0.72, 0.60).normalize() },
    time: { value: 0.0 },
  };

  const SCAN_C = /* glsl */`
    uniform float S;
    uniform vec3 D;
    uniform float BI;
    uniform float RL;
    uniform vec3 camPos;
    uniform vec3 Lsun;
    const vec3 ECHO = vec3(0.70, 0.86, 1.00);
    const vec3 WARM = vec3(0.95, 0.77, 0.55);
    const vec3 CRIM = vec3(1.00, 0.45, 0.38);
    float revD(vec3 wp) { return S - dot(wp, D); }
  `;

  const cabLine = (k = 1.0, col = 'ECHO', always = false) => new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 wp; void main() { vec4 w = modelMatrix * vec4(position, 1.0); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: SCAN_C + /* glsl */`
      varying vec3 wp;
      void main() {
        float d = revD(wp);
        float seen = ${always ? '1.0' : 'step(0.0, d)'};
        float a = seen * (0.28 + 0.52 * exp(-max(d, 0.0) / 1.8) + 0.85 * BI * exp(-d * d / 0.05));
        gl_FragColor = vec4(${col} * a * ${k.toFixed(2)}, 1.0);
      }
    `,
  });

  const cabSurf = ({ tone = 0.055, rim = 0.55, col = 'vec3(0.74, 0.85, 0.98)' } = {}) => new THREE.ShaderMaterial({
    uniforms: u,
    side: THREE.DoubleSide,
    vertexShader: `varying vec3 wp; varying vec3 nrm; void main() { vec4 w = modelMatrix * vec4(position, 1.0); wp = w.xyz; nrm = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: SCAN_C + /* glsl */`
      varying vec3 wp;
      varying vec3 nrm;
      void main() {
        vec3 n = normalize(nrm);
        vec3 V = normalize(camPos - wp);
        if (dot(n, V) < 0.0) n = -n;
        float d = revD(wp);
        float seen = step(0.0, d);
        float lam = clamp(dot(n, Lsun), 0.0, 1.0);
        float r = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 2.5);
        vec3 c = ${col} * ${tone.toFixed(3)} * (0.28 + 0.82 * lam) + vec3(0.48, 0.74, 1.0) * r * ${rim.toFixed(2)} * RL;
        c += ECHO * (0.22 * exp(-max(d, 0.0) / 1.5) + 0.55 * BI * exp(-d * d / 0.05)) * 0.35;
        gl_FragColor = vec4(c * seen, 1.0);
      }
    `,
  });

  const addE = (mesh, mat, thr = 24) => {
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, thr), mat);
    e.position.copy(mesh.position);
    e.rotation.copy(mesh.rotation);
    e.scale.copy(mesh.scale);
    mesh.parent.add(e);
    return e;
  };

  const Lhi = cabLine(0.95, 'ECHO');
  const Lmid = cabLine(0.55, 'ECHO');
  const Llo = cabLine(0.28, 'ECHO');
  const Lghost = cabLine(0.18, 'ECHO');
  const Lwarm = cabLine(1.30, 'WARM', true);
  const Lcrim = cabLine(1.25, 'CRIM', true);
  const seatDark = cabSurf({ tone: 0.068, rim: 0.58 });
  const seatTrim = cabSurf({ tone: 0.095, rim: 0.72 });
  const wallDark = cabSurf({ tone: 0.036, rim: 0.34 });
  const binDark = cabSurf({ tone: 0.050, rim: 0.44 });

  // Coordinate frame:
  //   x = longitudinal (Row 24 = -1.72, Row 25 = -0.86, Row 26 = 0.00, Row 27 = +0.86, Row 28 = +1.72)
  //   y = height above cabin floor (floor y = 0, crown y = +2.32)
  //   z = lateral (center aisle z = 0; PORT wall z = +1.82; STARBOARD wall z = -1.82)
  const ROW_PITCH = 0.86;
  const WALL_R = 1.84;
  const WALL_YC = 0.60;
  const BREACH_X0 = -0.46;
  const BREACH_X1 = 0.46;
  const BREACH_Y0 = 0.06;
  const BREACH_Y1 = 1.56;

  // 1. Cabin floor grid + illuminated center-aisle safety tracks
  {
    const pts = [];
    for (let x = -3.4; x <= 3.4; x += 0.43) pts.push(V3(x, 0.004, -1.72), V3(x, 0.004, 1.72));
    for (let z = -1.68; z <= 1.68; z += 0.28) pts.push(V3(-3.4, 0.004, z), V3(3.4, 0.004, z));
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), Llo));

    // Crisp aisle floor guide tracks
    const aislePts = [
      V3(-3.4, 0.012, -0.27), V3(3.4, 0.012, -0.27),
      V3(-3.4, 0.012, 0.27),  V3(3.4, 0.012, 0.27),
    ];
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(aislePts), Lhi));

    const fl = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 3.8), wallDark);
    fl.rotation.x = -Math.PI / 2;
    fl.position.y = -0.01;
    scene.add(fl);
  }

  // 2. Cylindrical fuselage station ring frames + curved port sidewall (gapping cleanly at Row 26!)
  {
    const ribPts = [];
    for (let x = -3.0; x <= 3.1; x += 0.54) {
      const inBreach = x > BREACH_X0 + 0.02 && x < BREACH_X1 - 0.02;
      const segs = 40;
      for (let i = 0; i < segs; i++) {
        const a0 = -0.32 + (Math.PI + 0.64) * (i / segs);
        const a1 = -0.32 + (Math.PI + 0.64) * ((i + 1) / segs);
        const p0 = V3(x, WALL_YC + WALL_R * Math.sin(a0), WALL_R * Math.cos(a0));
        const p1 = V3(x, WALL_YC + WALL_R * Math.sin(a1), WALL_R * Math.cos(a1));
        if (inBreach && p0.z > 1.25 && p0.y > BREACH_Y0 && p0.y < BREACH_Y1) continue;
        ribPts.push(p0, p1);
      }
    }
    for (const a of [-0.18, 0.14, 0.44, 0.80, Math.PI - 0.80, Math.PI - 0.44, Math.PI - 0.14]) {
      const y = WALL_YC + WALL_R * Math.sin(a);
      const z = WALL_R * Math.cos(a);
      for (let x = -3.0; x < 3.0; x += 0.24) {
        const xm = x + 0.12;
        if (z > 1.25 && xm > BREACH_X0 && xm < BREACH_X1 && y > BREACH_Y0 && y < BREACH_Y1) continue;
        ribPts.push(V3(x, y, z), V3(x + 0.24, y, z));
      }
    }
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ribPts), Lmid));

    // Port sidewall solid fuselage panels fore and aft of the Row 26 breach + cabin windows in Rows 25/27/28
    for (const [xa, xb] of [[-3.3, BREACH_X0], [BREACH_X1, 3.3]]) {
      const w = xb - xa;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 1.80, 0.09), wallDark);
      wall.position.set(0.5 * (xa + xb), 0.90, 1.80);
      scene.add(wall);
      addE(wall, Llo, 28);
    }
    // Oval/rectangular cabin window outlines on port sidewall (Rows 24, 25, 27, 28)
    const winPts = [];
    for (const rx of [-1.72, -0.86, 0.86, 1.72]) {
      const x0 = rx - 0.14, x1 = rx + 0.14, y0 = 0.88, y1 = 1.24, z = 1.74;
      winPts.push(V3(x0, y0, z), V3(x1, y0, z), V3(x1, y0, z), V3(x1, y1, z), V3(x1, y1, z), V3(x0, y1, z), V3(x0, y1, z), V3(x0, y0, z));
    }
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(winPts), Lhi));

    // Stark crimson perimeter & recessed structural jambs of the gaping Row 26 door-plug breach!
    const bPts = [
      V3(BREACH_X0, BREACH_Y0, 1.75), V3(BREACH_X1, BREACH_Y0, 1.75),
      V3(BREACH_X1, BREACH_Y0, 1.75), V3(BREACH_X1, BREACH_Y1, 1.75),
      V3(BREACH_X1, BREACH_Y1, 1.75), V3(BREACH_X0, BREACH_Y1, 1.75),
      V3(BREACH_X0, BREACH_Y1, 1.75), V3(BREACH_X0, BREACH_Y0, 1.75),
      // Depth jambs to outer skin + 12 interior stop fittings
      V3(BREACH_X0, BREACH_Y0, 1.75), V3(BREACH_X0, BREACH_Y0, 1.98),
      V3(BREACH_X1, BREACH_Y0, 1.75), V3(BREACH_X1, BREACH_Y0, 1.98),
      V3(BREACH_X1, BREACH_Y1, 1.75), V3(BREACH_X1, BREACH_Y1, 1.98),
      V3(BREACH_X0, BREACH_Y1, 1.75), V3(BREACH_X0, BREACH_Y1, 1.98),
      V3(BREACH_X0, BREACH_Y0, 1.98), V3(BREACH_X1, BREACH_Y0, 1.98),
      V3(BREACH_X1, BREACH_Y0, 1.98), V3(BREACH_X1, BREACH_Y1, 1.98),
      V3(BREACH_X1, BREACH_Y1, 1.98), V3(BREACH_X0, BREACH_Y1, 1.98),
      V3(BREACH_X0, BREACH_Y1, 1.98), V3(BREACH_X0, BREACH_Y0, 1.98),
    ];
    for (const bx of [BREACH_X0, BREACH_X1]) {
      for (let i = 0; i < 6; i++) {
        const y = BREACH_Y0 + 0.14 + (BREACH_Y1 - BREACH_Y0 - 0.28) * (i / 5);
        bPts.push(V3(bx, y, 1.78), V3(bx, y, 1.94));
      }
    }
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(bPts), Lcrim));
  }

  // 3. Sculpted Overhead Luggage Bins (keep high & clear of camera!)
  for (const sgn of [1, -1]) {
    const bin = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.36, 0.72), binDark);
    bin.position.set(0, 2.08, 1.18 * sgn);
    bin.rotation.x = -0.24 * sgn;
    scene.add(bin);
    addE(bin, Lmid, 25);
  }

  // 4. Sculpted Ergonomic Airline Seats (Rows 24..28; 3-3 Layout)
  // Foreground port seats ahead of Row 26 (Row 24 & 25 on +Z) are rendered as translucent cutaway wireframes
  // so our forensic camera has a 100% UNOBSTRUCTED, architectural view of Row 26C, 26B, glowing empty 26A & the breach!
  function buildAirlineSeat(x, z, mode) {
    // mode: 'occupied' | 'empty26A' | 'cutaway'
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    scene.add(g);

    const panGeo  = new THREE.BoxGeometry(0.46, 0.095, 0.41);
    const backGeo = new THREE.BoxGeometry(0.085, 0.64, 0.40);
    const headGeo = new THREE.BoxGeometry(0.095, 0.18, 0.32);
    const armGeo  = new THREE.BoxGeometry(0.36, 0.045, 0.045);

    if (mode === 'empty26A' || mode === 'cutaway') {
      const mat = mode === 'empty26A' ? Lwarm : Lghost;
      const addW = (geo, px, py, pz, rz = 0) => {
        const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 16), mat);
        e.position.set(px, py, pz);
        e.rotation.z = rz;
        g.add(e);
      };
      addW(panGeo, -0.02, 0.43, 0);
      addW(backGeo, 0.19, 0.76, 0, -0.14);
      addW(headGeo, 0.25, 1.15, 0, -0.08);
      addW(armGeo, 0.02, 0.60, -0.205);
      addW(armGeo, 0.02, 0.60,  0.205);

      const legs = [
        V3(-0.16, 0, -0.17), V3(-0.16, 0.38, -0.17),
        V3(-0.16, 0,  0.17), V3(-0.16, 0.38,  0.17),
        V3( 0.15, 0, -0.17), V3( 0.15, 0.38, -0.17),
        V3( 0.15, 0,  0.17), V3( 0.15, 0.38,  0.17),
      ];
      if (mode === 'empty26A') {
        // Luminous warm floor footprint + subtle X empty-seat indicator right on the cushion of Seat 26A!
        legs.push(
          V3(-0.27, 0.018, -0.23), V3(0.27, 0.018, -0.23),
          V3( 0.27, 0.018, -0.23), V3(0.27, 0.018,  0.23),
          V3( 0.27, 0.018,  0.23), V3(-0.27, 0.018, 0.23),
          V3(-0.27, 0.018,  0.23), V3(-0.27, 0.018, -0.23),
          // Subtle diagonal "unoccupied" seat-pan crosshairs
          V3(-0.20, 0.485, -0.16), V3(0.14, 0.485, 0.16),
          V3(-0.20, 0.485,  0.16), V3(0.14, 0.485, -0.16)
        );
      }
      g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(legs), mat));
      return g;
    }

    // Occupied ergonomic seat: sleek sculpted solid cushion, contoured backrest, headrest wings, armrests, seatbelt bar
    const pan = new THREE.Mesh(panGeo, seatDark);
    pan.position.set(-0.02, 0.43, 0);
    g.add(pan); addE(pan, Lmid, 22);

    const back = new THREE.Mesh(backGeo, seatDark);
    back.position.set(0.19, 0.76, 0);
    back.rotation.z = -0.14;
    g.add(back); addE(back, Lhi, 22);

    const head = new THREE.Mesh(headGeo, seatTrim);
    head.position.set(0.25, 1.15, 0);
    head.rotation.z = -0.08;
    g.add(head); addE(head, Lhi, 22);

    // Armrests
    for (const az of [-0.205, 0.205]) {
      const arm = new THREE.Mesh(armGeo, seatTrim);
      arm.position.set(0.02, 0.60, az);
      g.add(arm); addE(arm, Lmid, 24);
    }

    // Subtle cold-blue occupied lap-belt / presence contour indicator across cushion
    const beltPts = [
      V3(-0.04, 0.49, -0.18), V3(-0.04, 0.54, 0.0),
      V3(-0.04, 0.54,  0.0),  V3(-0.04, 0.49, 0.18),
      V3(-0.16, 0.0,  -0.17), V3(-0.16, 0.38, -0.17),
      V3( 0.15, 0.0,   0.17), V3( 0.15, 0.38,  0.17),
    ];
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(beltPts), Lhi));
    return g;
  }

  const rows = [24, 25, 26, 27, 28];
  const seatZ = [1.44, 0.98, 0.52, -0.52, -0.98, -1.44]; // A(port window), B, C | D, E, F(starboard window)
  for (const r of rows) {
    const rx = (r - 26) * ROW_PITCH;
    for (let si = 0; si < seatZ.length; si++) {
      let mode = 'occupied';
      if (r === 26 && si === 0) mode = 'empty26A';
      // Cutaway foreground port rows 24 & 25 so Row 26 (26C, 26B, empty 26A & the breach) is 100% crystal clear!
      else if ((r === 24 || r === 25) && si <= 2) mode = 'cutaway';
      buildAirlineSeat(rx, seatZ[si], mode);
    }
  }

  // 5. Night stars + high-speed rushing dusk slipstream visible right through the gaping Row 26 breach!
  const R = rng(2626);
  const sn = 520;
  const sPos = new Float32Array(sn * 2 * 3);
  const sEnd = new Float32Array(sn * 2);
  for (let i = 0; i < sn; i++) {
    const a = R(), b = R(), c = R();
    for (let e = 0; e < 2; e++) {
      sPos.set([a, b, c], (i * 2 + e) * 3);
      sEnd[i * 2 + e] = e;
    }
  }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  sGeo.setAttribute('endp', new THREE.BufferAttribute(sEnd, 1));
  const slipMat = new THREE.ShaderMaterial({
    uniforms: { time: u.time },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute float endp;
      uniform float time;
      varying float va;
      void main() {
        float x = (fract(position.x + time * (2.4 + position.z * 1.5)) - 0.5) * 16.0;
        float y = -0.6 + position.y * 3.4;
        float z = 2.08 + position.z * 7.5;
        x -= endp * (1.35 + position.y * 1.1);
        va = (1.0 - endp * 0.78) * exp(-(z - 2.0) / 5.0);
        gl_Position = projectionMatrix * viewMatrix * vec4(x, y, z, 1.0);
      }
    `,
    fragmentShader: `varying float va; void main() { gl_FragColor = vec4(vec3(0.68, 0.85, 1.0) * va * 0.75, 1.0); }`,
  });
  const slip = new THREE.LineSegments(sGeo, slipMat);
  slip.frustumCulled = false;
  scene.add(slip);

  // Camera grammar for Shot 5: clean elevated aisle establishing shot -> smooth lateral dolly directly onto
  // empty Seat 26A & the gaping Row 26 breach (ZERO foreground obstruction!)
  function camAt(t, t0, t1) {
    const k = Math.max(0, Math.min(1, (t - t0) / Math.max(0.01, t1 - t0)));
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    const pos = V3(
      -2.25 + 0.78 * e,  // starts forward in open cutaway looking cleanly down at Row 26
       1.64 - 0.34 * e,  // high architectural 3/4 descending smoothly to seat level
      -0.46 + 0.88 * e   // tracks across center aisle toward port Row 26A!
    );
    const look = V3(
       0.12 - 0.06 * e,
       0.68 + 0.04 * e,
       0.68 + 0.78 * e   // frames 26C, 26B -> locks dead-center on hollow glowing warm Seat 26A & open breach!
    );
    return { pos, look, fov: 46 - 4 * e, shake: 0.0012 };
  }

  return {
    scene,
    u,
    camAt,
    seat26APt: V3(0.02, 0.78, 1.44),
    breachPt: V3(0.0, 1.18, 1.82),
  };
}
