// Space #4: Abyssal Underwater Sonar Space (3,346 m) — Episode 4 Tease: OceanGate Titan
// Strictly honors styles/dark-documentary/STYLE.md §11 ("an underwater site (with sonar instead of light)")
// AND maintains strict YouTube End-Screen Negative-Space discipline:
//   - The entire procedural 3D OceanGate Titan submersible (6.7 m x 2.8 m x 2.5 m) and its upper abyssal
//     sonar contours are staged cleanly in the UPPER-RIGHT / UPPER-CENTER BAND (screen y = 85..410 px).
//   - The entire mid-to-lower band (y = 440..900 px) remains pristine abyssal black (#010306) with zero
//     bright geometry so YouTube end-screen cards & Subscribe circle sit completely unobstructed!
import * as THREE from 'three';
import { clamp, seg, eo, eio, lerp, rng } from './timeline.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildTitanSpace() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x010306);

  const u = {
    S: { value: -10.0 },        // primary downward sonar plane
    SP: { value: -1e5 },        // secondary delamination sonar plane (Dive 80)
    D: { value: V3(0.32, -0.93, 0.16).normalize() },
    D2: { value: V3(0.92, -0.30, 0.25).normalize() },
    BI: { value: 1.0 },
    BI2: { value: 0.0 },
    RL: { value: 1.0 },
    camPos: { value: new THREE.Vector3() },
    Lsun: { value: V3(-0.25, 0.92, 0.30).normalize() },
    pingR: { value: 0.0 },
    pingA: { value: 0.0 },
    pingO: { value: V3(-0.35, 0.35, 0.45) },
    delamA: { value: 0.0 },     // 0 -> 1 as Dive 80 delamination reveals
    time: { value: 0.0 },
  };

  const SONAR_GLSL = /* glsl */`
    uniform float S;
    uniform float SP;
    uniform vec3 D;
    uniform vec3 D2;
    uniform float BI;
    uniform float BI2;
    uniform float RL;
    uniform vec3 camPos;
    uniform vec3 Lsun;
    uniform float pingR;
    uniform float pingA;
    uniform vec3 pingO;
    uniform float delamA;
    const vec3 ECHO = vec3(0.68, 0.86, 1.00);
    const vec3 ABYSS = vec3(0.32, 0.62, 0.92);
    const vec3 WARM = vec3(0.95, 0.77, 0.55);
    const vec3 CRIM = vec3(1.00, 0.45, 0.38);

    float sonarD(vec3 wp) { return S - dot(wp, D); }
    float sonarD2(vec3 wp) { return SP - dot(wp, D2); }
    float pingF(vec3 wp) {
      float r = length(wp - pingO);
      float x = (r - pingR) / 0.35;
      return pingA * exp(-x * x);
    }
    float lineAA(float v, float px) {
      float f = abs(fract(v - 0.5) - 0.5);
      return 1.0 - smoothstep(0.0, px, f / max(fwidth(v), 1e-5));
    }
  `;

  const subSurf = ({ tone = 0.068, rim = 0.85, filament = false, warm = 0.0, glass = false } = {}) => new THREE.ShaderMaterial({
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
    fragmentShader: SONAR_GLSL + /* glsl */`
      varying vec3 wp; varying vec3 lp; varying vec3 nrm;
      void main() {
        vec3 n = normalize(nrm);
        vec3 V = normalize(camPos - wp);
        if (dot(n, V) < 0.0) n = -n;
        float d1 = sonarD(wp);
        float d2 = sonarD2(wp);
        float seen = step(0.0, d1);
        float b1 = exp(-(d1 * d1) / 0.14) * BI;
        float g1 = d1 > 0.0 ? exp(-d1 / 4.2) : 0.0;
        float b2 = exp(-(d2 * d2) / 0.10) * BI2;
        float pg = pingF(wp);

        float lam = clamp(dot(n, Lsun), 0.0, 1.0);
        float rimV = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 2.5);

        vec3 baseTint = mix(vec3(0.68, 0.84, 0.98), WARM, ${warm.toFixed(2)});
        vec3 ec = mix(ECHO, WARM, ${(warm * 0.85).toFixed(2)});
        vec3 c = baseTint * ${tone.toFixed(3)} * (0.28 + 0.72 * lam);
        c += ec * (0.10 + 0.56 * lam + 0.38 * rimV) * (b1 * 0.95 + g1 * 0.34 + pg * 0.65);
        c += vec3(1.0) * b1 * 0.34;
        c += WARM * b2 * 0.65;
        c += mix(ABYSS * 1.35, WARM * 1.15, ${(warm * 0.85).toFixed(2)}) * rimV * ${rim.toFixed(2)} * RL;
        ${glass ? `
        float sp = pow(max(dot(reflect(-Lsun, n), V), 0.0), 40.0);
        c += ECHO * sp * 0.65;` : ''}
        ${filament ? `
        // Filament-wound carbon-fiber hoop wraps + helical wind seams
        float hoop = lineAA(lp.y / 0.10, 0.75) * (1.0 - smoothstep(0.18, 0.75, fwidth(lp.y / 0.10)));
        float ang = atan(lp.x, lp.z) / 3.14159265;
        float hel = lineAA(lp.y * 2.2 + ang * 4.0, 0.55) * (1.0 - smoothstep(0.18, 0.75, fwidth(lp.y * 2.2)));
        c += ECHO * max(hoop * 0.75, hel * 0.35) * (0.16 + g1 * 0.35 + pg * 0.65);
        // Subtle warm delamination highlight band on upper-forward carbon cylinder when Dive 80 scan hits!
        float dz = exp(-pow((lp.y - 0.35) / 0.52, 2.0)) * smoothstep(0.15, 0.72, n.y * 0.6 + n.z * 0.6);
        float crack = lineAA((lp.y - 0.35) * 6.5 + sin(ang * 12.0) * 0.35, 1.15);
        c += WARM * (dz * 0.32 + dz * crack * 0.95) * delamA * step(0.0, d2);
        ` : ''}
        gl_FragColor = vec4(c * seen, 1.0);
      }
    `,
  });

  const subLine = (k = 1.0, col = 'ECHO', always = false) => new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 wp; void main() { vec4 w = modelMatrix * vec4(position, 1.0); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: SONAR_GLSL + /* glsl */`
      varying vec3 wp;
      void main() {
        float d1 = sonarD(wp);
        float seen = ${always ? '1.0' : 'step(0.0, d1)'};
        float pg = pingF(wp);
        float a = seen * (0.24 + 0.55 * exp(-max(d1, 0.0) / 4.0) + 1.0 * BI * exp(-d1 * d1 / 0.16) + pg * 0.85);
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

  const Lhi = subLine(1.05, 'ECHO');
  const Lmid = subLine(0.60, 'ECHO');
  const Llo = subLine(0.28, 'ECHO');
  const Lwarm = subLine(1.35, 'WARM', true);

  const hullCF = subSurf({ tone: 0.072, rim: 0.88, filament: true });
  const titanium = subSurf({ tone: 0.095, rim: 1.00 });
  const fairing = subSurf({ tone: 0.060, rim: 0.76 });
  const darkFrame = subSurf({ tone: 0.042, rim: 0.58 });
  const viewportGlass = subSurf({ tone: 0.025, rim: 0.95, glass: true });

  // ================= 1. PROCEDURAL 3D OCEANGATE TITAN SUBMERSIBLE (6.7 m LONG) =================
  // Nose points toward -X (screen-left/forward-oblique), tail fairing toward +X!
  const titan = new THREE.Group();
  scene.add(titan);

  const HULL_R = 0.72;
  const HULL_L = 2.54;

  // 1A. Cylindrical Filament-Wound Carbon-Fiber Pressure Hull (x = -1.27 .. +1.27)
  {
    const cylGeo = new THREE.CylinderGeometry(HULL_R, HULL_R, HULL_L, 48, 12, true);
    const cylMesh = new THREE.Mesh(cylGeo, hullCF);
    cylMesh.rotation.z = Math.PI / 2; // axis along X!
    titan.add(cylMesh);

    // Structural carbon-fiber cylinder hoop wireframe rings
    const hoopPts = [];
    for (let x = -1.25; x <= 1.26; x += 0.3125) {
      for (let i = 0; i < 48; i++) {
        const a0 = (i / 48) * Math.PI * 2, a1 = ((i + 1) / 48) * Math.PI * 2;
        hoopPts.push(
          V3(x, Math.sin(a0) * (HULL_R + 0.008), Math.cos(a0) * (HULL_R + 0.008)),
          V3(x, Math.sin(a1) * (HULL_R + 0.008), Math.cos(a1) * (HULL_R + 0.008))
        );
      }
    }
    titan.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(hoopPts), Lmid));
  }

  // 1B. Forward & Aft Bolted Titanium Interface Rings + Hemispherical End-Caps
  for (const sgn of [-1, 1]) {
    const xRing = sgn * (HULL_L * 0.5);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(HULL_R + 0.035, 0.065, 10, 40), titanium);
    collar.rotation.y = Math.PI / 2;
    collar.position.set(xRing, 0, 0);
    titan.add(collar); addE(collar, Lhi, 24);

    // Titanium Hemisphere
    const hemiGeo = new THREE.SphereGeometry(HULL_R, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const hemi = new THREE.Mesh(hemiGeo, titanium);
    hemi.rotation.z = sgn < 0 ? Math.PI / 2 : -Math.PI / 2;
    hemi.position.set(xRing, 0, 0);
    titan.add(hemi); addE(hemi, Lmid, 24);

    // Interface flange bolts around titanium collar
    const bPts = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rr = HULL_R + 0.07;
      bPts.push(
        V3(xRing - 0.06, Math.sin(a) * rr, Math.cos(a) * rr),
        V3(xRing + 0.06, Math.sin(a) * rr, Math.cos(a) * rr)
      );
    }
    titan.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(bPts), Lhi));
  }

  // 1C. Distinct Forward Conical Acrylic Viewport Dome & Retaining Flange (-X Nose)
  {
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.14, 28), titanium);
    bezel.rotation.z = Math.PI / 2;
    bezel.position.set(-2.00, 0, 0);
    titan.add(bezel); addE(bezel, Lhi, 22);

    const vp = new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.48), viewportGlass);
    vp.rotation.z = Math.PI / 2;
    vp.position.set(-2.02, 0, 0);
    titan.add(vp); addE(vp, Lhi, 22);

    // Hinged nose latch collar struts & forward bumper hoop
    const noseBar = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.028, 8, 24), darkFrame);
    noseBar.rotation.y = Math.PI / 2;
    noseBar.position.set(-1.92, -0.02, 0);
    titan.add(noseBar); addE(noseBar, Lmid, 24);
  }

  // 1D. Sculpted Tapered Aft Fiberglass Tail Fairing Cone (+X = +1.30 .. +3.45 m)
  {
    const tailPts = [];
    const N = 16;
    for (let i = 0; i <= N; i++) {
      const k = i / N;
      const x = 1.28 + k * 2.18;
      const r = lerp(HULL_R + 0.02, 0.22, Math.pow(k, 1.15));
      tailPts.push(new THREE.Vector2(r, x));
    }
    const tailGeo = new THREE.LatheGeometry(tailPts, 32);
    tailGeo.rotateZ(-Math.PI / 2); // Y -> +X
    // Flatten bottom of tail cone subtly to match Titan's real trapezoidal aft shroud
    const tp = tailGeo.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const y = tp.getY(i);
      const x = tp.getX(i);
      if (y < -0.30) tp.setY(i, -0.30 + (y + 0.30) * 0.55);
      // Slight upward taper toward aft bumper
      tp.setY(i, tp.getY(i) + Math.max(0, (x - 1.3) * 0.05));
    }
    tailGeo.computeVertexNormals();
    const tailMesh = new THREE.Mesh(tailGeo, fairing);
    titan.add(tailMesh);
    addE(tailMesh, Lmid, 22);

    // Dorsal equipment spine & acoustic beacon mast on top of the tail fairing
    const spine = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 0.52), fairing);
    spine.position.set(1.95, 0.66, 0);
    spine.rotation.z = -0.14;
    titan.add(spine); addE(spine, Lhi, 24);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.55, 10), titanium);
    mast.position.set(1.45, 1.02, 0);
    titan.add(mast); addE(mast, Lhi, 24);

    // Aft tail bumper hoop & lifting bail
    const aftFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.66), darkFrame);
    aftFrame.position.set(3.48, 0.08, 0);
    titan.add(aftFrame); addE(aftFrame, Lhi, 22);
  }

  // 1E. Twin Tubular Landing Skids, Drop-Weight Rails & Side Protective Bumper Bars
  {
    const mkTube = (a, b, r, mat = darkFrame) => {
      const len = a.distanceTo(b);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat);
      m.position.copy(a).lerp(b, 0.5);
      m.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize());
      titan.add(m);
      addE(m, Lmid, 30);
      return m;
    };

    for (const sgn of [-1, 1]) {
      const zs = 0.88 * sgn;
      // Main longitudinal bottom skid rail + upturned front ski tip
      mkTube(V3(-1.82, -1.04, zs), V3(2.55, -1.04, zs), 0.055);
      mkTube(V3(-2.12, -0.82, zs), V3(-1.82, -1.04, zs), 0.050);

      // Vertical & angled struts joining skids to titanium interface rings & tail frame
      mkTube(V3(-1.26, -0.58, 0.48 * sgn), V3(-1.26, -1.04, zs), 0.040);
      mkTube(V3( 1.26, -0.58, 0.48 * sgn), V3( 1.26, -1.04, zs), 0.040);
      mkTube(V3( 2.35, -0.32, 0.34 * sgn), V3( 2.48, -1.04, zs), 0.036);
      mkTube(V3(-1.26, -1.04, zs), V3(0.0, -0.74, 0.68 * sgn), 0.032);
      mkTube(V3( 1.26, -1.04, zs), V3(0.0, -0.74, 0.68 * sgn), 0.032);

      // Lateral side bumper / buoyancy pod rail flanking the cylinder
      mkTube(V3(-1.32, -0.18, 0.94 * sgn), V3(1.38, -0.18, 0.94 * sgn), 0.045);
      mkTube(V3(-1.26, -0.18, 0.72 * sgn), V3(-1.26, -0.18, 0.94 * sgn), 0.035);
      mkTube(V3( 1.26, -0.18, 0.72 * sgn), V3( 1.26, -0.18, 0.94 * sgn), 0.035);

      // Drop-weight ballast pipes cradled beneath hull
      mkTube(V3(-0.92, -0.96, 0.70 * sgn), V3(0.92, -0.96, 0.70 * sgn), 0.048, titanium);
    }
    // Cross-braces connecting port and starboard skids
    for (const cx of [-1.26, 0.0, 1.26, 2.35]) {
      mkTube(V3(cx, -1.04, -0.88), V3(cx, -1.04, 0.88), 0.036);
    }
  }

  // 1F. Four Ducted Thrusters (2 Lateral Vertical/Mid-Body + 2 Aft Horizontal)
  {
    const mkThruster = (x, y, z, rx, ry, rz) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.set(rx, ry, rz);
      titan.add(g);
      const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.28, 18, 1, true), titanium);
      g.add(shroud); addE(shroud, Lhi, 24);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 10), darkFrame);
      g.add(hub);
      // 4 rotor blade lines
      const bp = [];
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        bp.push(V3(0, 0, 0), V3(Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16));
      }
      g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(bp), Lhi));
    };
    // Lateral vertical thrusters mounted outboard on mid-body sponsons
    mkThruster(0.18, -0.16,  1.12, 0, 0, 0);
    mkThruster(0.18, -0.16, -1.12, 0, 0, 0);
    // Aft horizontal propulsion thrusters flanking the tail fairing
    mkThruster(2.68, -0.12,  0.76, 0, 0, Math.PI / 2);
    mkThruster(2.68, -0.12, -0.76, 0, 0, Math.PI / 2);
  }

  // ================= 2. DIVE 80 LAYERED CARBON-FIBER DELAMINATION SPLIT + BUCKLING ECHOES =================
  // 4 concentric composite ply arcs along the upper-forward port hull that subtly peel/separate radially
  // when the Dive 80 sonar scan sweeps across ("already splitting apart eight dives before it imploded")!
  const delamPlies = [];
  for (let i = 0; i < 4; i++) {
    const pts = [];
    const baseR = HULL_R + 0.02 + i * 0.032;
    const xA = -0.95 + i * 0.10;
    const xB =  0.75 - i * 0.08;
    const stepsX = 14, stepsA = 16;
    for (let ix = 0; ix <= stepsX; ix++) {
      const x = lerp(xA, xB, ix / stepsX);
      for (let ia = 0; ia < stepsA; ia++) {
        const a0 = lerp(0.18, 1.38, ia / stepsA);
        const a1 = lerp(0.18, 1.38, (ia + 1) / stepsA);
        pts.push(
          V3(x, Math.sin(a0) * baseR, Math.cos(a0) * baseR),
          V3(x, Math.sin(a1) * baseR, Math.cos(a1) * baseR)
        );
      }
    }
    // Jagged axial delamination crack seam
    for (let ix = 0; ix < stepsX; ix++) {
      const x0 = lerp(xA, xB, ix / stepsX);
      const x1 = lerp(xA, xB, (ix + 1) / stepsX);
      const a0 = 0.72 + Math.sin(ix * 2.1 + i) * 0.10;
      const a1 = 0.72 + Math.sin((ix + 1) * 2.1 + i) * 0.10;
      pts.push(
        V3(x0, Math.sin(a0) * (baseR + 0.015), Math.cos(a0) * (baseR + 0.015)),
        V3(x1, Math.sin(a1) * (baseR + 0.015), Math.cos(a1) * (baseR + 0.015))
      );
    }
    const dm = new THREE.ShaderMaterial({
      uniforms: { dA: { value: 0.0 }, col: { value: i === 0 ? new THREE.Vector3(1.0, 0.52, 0.42) : new THREE.Vector3(0.95, 0.77, 0.55) } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float dA; uniform vec3 col; void main() { gl_FragColor = vec4(col * dA, 1.0); }`,
    });
    const dl = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), dm);
    titan.add(dl);
    delamPlies.push({ mesh: dl, mat: dm, idx: i });
  }

  // 3 Inward Wireframe Buckling Echoes hovering faintly inside/around the cylinder on "eight dives before it imploded"
  const buckleEchoes = [];
  for (let k = 0; k < 3; k++) {
    const bPts = [];
    const rB = HULL_R * (0.94 - k * 0.07);
    for (let x = -1.15; x <= 1.16; x += 0.38) {
      const pinch = Math.exp(-Math.pow((x + 0.15) / 0.75, 2.0));
      for (let i = 0; i < 40; i++) {
        const a0 = (i / 40) * Math.PI * 2, a1 = ((i + 1) / 40) * Math.PI * 2;
        const f0 = rB * (1 - 0.14 * (k + 1) * pinch * Math.cos(3 * a0));
        const f1 = rB * (1 - 0.14 * (k + 1) * pinch * Math.cos(3 * a1));
        bPts.push(V3(x, Math.sin(a0) * f0, Math.cos(a0) * f0), V3(x, Math.sin(a1) * f1, Math.cos(a1) * f1));
      }
    }
    const bm = new THREE.ShaderMaterial({
      uniforms: { bA: { value: 0.0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float bA; void main() { gl_FragColor = vec4(vec3(1.0, 0.52, 0.44) * bA, 1.0); }`,
    });
    const bl = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(bPts), bm);
    titan.add(bl);
    buckleEchoes.push({ mesh: bl, mat: bm, idx: k });
  }

  // ================= 3. UPPER-BAND SONAR RANGE RINGS & SPARSE ABYSSAL PARTICLES =================
  // Kept strictly localized around Titan in the upper half so y = 440..900 px stays 100% pure clean black!
  {
    const ringPts = [];
    for (const rad of [2.4, 3.8, 5.4]) {
      for (let i = 0; i < 72; i++) {
        const a0 = (i / 72) * Math.PI * 2, a1 = ((i + 1) / 72) * Math.PI * 2;
        ringPts.push(
          V3(Math.cos(a0) * rad, -1.18, Math.sin(a0) * rad),
          V3(Math.cos(a1) * rad, -1.18, Math.sin(a1) * rad)
        );
      }
    }
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ringPts), subLine(0.32, 'ABYSS')));

    // Sparse, delicate abyssal marine-snow sonar returns strictly around Titan's upper band
    const R = rng(3346);
    const np = 220;
    const pPos = new Float32Array(np * 3);
    for (let i = 0; i < np; i++) {
      pPos.set([(R() - 0.5) * 14, -1.0 + R() * 5.2, (R() - 0.5) * 10], i * 3);
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.ShaderMaterial({
      uniforms: { time: u.time, S: u.S, D: u.D },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        uniform float time; uniform float S; uniform vec3 D;
        varying float va;
        void main() {
          vec3 p = position;
          p.y = mod(p.y + time * 0.14 + 1.0, 5.2) - 1.0;
          float d = S - dot(p, D);
          va = step(0.0, d) * 0.35 * smoothstep(-1.0, 0.2, p.y);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = 1.8;
        }
      `,
      fragmentShader: `varying float va; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(vec3(0.55, 0.80, 1.0) * (1.0 - r) * va, 1.0); }`,
    });
    scene.add(new THREE.Points(pGeo, pMat));
  }

  // Slight descending dive pitch (-8 deg nose down) + crisp oblique yaw toward viewer
  titan.rotation.set(0.04, 0.36, 0.13);

  function update(t, T) {
    u.time.value = t;
    // Downward sonar plane reveals Titan smoothly from top -> bottom over 22.80 -> 24.65 s
    const sk1 = eo(seg(t, T.c5, T.c5 + 1.85));
    u.S.value = lerp(-3.2, 5.8, sk1);
    u.BI.value = 1.0 - 0.72 * seg(t, T.c5 + 1.40, T.c5 + 2.40);

    // Second sonar scan sweeps along hull at T.titanDelamScan (28.90 s) exposing Dive 80 delamination!
    const sk2 = eo(seg(t, T.titanDelamScan, T.titanDelamScan + 1.45));
    u.SP.value = t >= T.titanDelamScan ? lerp(-3.2, 4.5, sk2) : -1e5;
    u.BI2.value = t >= T.titanDelamScan ? (1.0 - seg(t, T.titanDelamScan + 1.15, T.titanDelamScan + 1.75)) : 0;

    // Delamination split builds sharply on "already splitting apart" (30.10 s)
    const dSplit = eo(seg(t, T.titanDelamScan + 0.35, T.titanCrack + 0.55));
    u.delamA.value = dSplit;

    delamPlies.forEach(dp => {
      const k = clamp(dSplit * 1.4 - dp.idx * 0.16);
      const lift = k * (0.045 + dp.idx * 0.038);
      dp.mesh.position.set(0, lift * 0.72, lift * 0.68);
      dp.mat.uniforms.dA.value = k * (0.78 - dp.idx * 0.14);
      dp.mesh.visible = k > 0.01;
    });

    // Subtle inward buckling echoes pulse on "eight dives before it imploded"
    const bk = seg(t, T.titanBuckle, T.titanBuckle + 0.65) * (1 - 0.45 * seg(t, T.titanPingEnd, 34.50));
    buckleEchoes.forEach(be => {
      const pulse = 0.55 + 0.45 * Math.sin((t - T.titanBuckle) * 5.0 - be.idx * 0.9);
      be.mat.uniforms.bA.value = bk * pulse * (0.40 - be.idx * 0.09);
      be.mesh.visible = bk > 0.01;
    });

    // Subtle abyssal descent sway (calm so end-screen stays composed)
    const dt = Math.max(0, t - T.c5);
    titan.position.set(0, Math.sin(dt * 0.65) * 0.06, 0);
    titan.rotation.y = 0.36 + 0.10 * seg(t, T.c5, 34.50);

    // Three deep underwater sonar radial pings (23.10, 28.90, 32.95)
    u.pingR.value = 0; u.pingA.value = 0;
    for (const tp of [T.titanPing1, T.titanDelamScan, T.titanPingEnd]) {
      const kp = t - tp;
      if (kp > 0 && kp < 2.8) {
        u.pingR.value = 7.2 * (1 - Math.exp(-kp / 0.95));
        u.pingA.value = 1.35 * Math.exp(-kp / 1.05) * seg(kp, 0, 0.05);
      }
    }
  }

  // HIGH-BAND END-SCREEN CAMERA:
  // Frames the ENTIRE 6.7 m Titan submersible with clean dark headroom at top (y ≈ 78..418 px, x ≈ 890..1790 px),
  // leaving the ENTIRE mid-lower canvas (y = 440..900 px) 100% pure abyssal black for YouTube end-screen cards!
  function camAt(t, t0, t1) {
    const k = seg(t, t0, t1);
    const e = eio(k);
    const pos = V3(
      -4.10 + 0.55 * e,
       0.25 + 0.10 * e,
      11.90 - 0.65 * e
    );
    const look = V3(
      -1.35 + 0.14 * e,  // keeps Titan cleanly in upper-right quadrant (clear of top-left Ep. 4 title!)
      -1.85,             // frames full submersible (mast + skids) inside y = 78..420 px, zero top clipping!
       0.0
    );
    return { pos, look, fov: 37, shake: 0 };
  }

  return {
    scene,
    u,
    titan,
    update,
    camAt,
    delamWorldPt: () => V3(-0.25, 0.82, 0.55).applyMatrix4(titan.matrixWorld),
    noseWorldPt: () => V3(-2.05, 0.0, 0.0).applyMatrix4(titan.matrixWorld),
  };
}
