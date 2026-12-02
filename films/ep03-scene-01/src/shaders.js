// Radar Sweep Documentary shaders & material factories for Episode 3, Scene 1
// One analytic scan function shared across every material in a space:
//   d = S - dot(wp, D)  (plane sweep)
//   two overlapping scans (S, SP) allow "scan rewrites time" without popping
//   radial ping wave centered at P0 (the Row 26 door plug breach)
//   fwidth-antialiased contour lines, range rings, survey grid & fuselage station ribs
import * as THREE from 'three';

export const SCAN_GLSL = /* glsl */`
  uniform float S;
  uniform float SP;
  uniform vec3 D;
  uniform float BI;       // active scan front intensity
  uniform float RL;       // cold rim light intensity
  uniform float EST;      // establishing dusk rim / ambient fill (ensures Frame 1 silhouette clarity)
  uniform float SCAN_DIR; // +1 forward sweep, -1 reverse time-rewind sweep
  uniform vec3 L;         // key light direction
  uniform vec3 camPos;
  uniform vec3 pingOrigin;
  uniform float pingR;    // radial ping radius
  uniform float pingA;    // radial ping amplitude
  uniform float pulsePhase; // cyclic flight pulse along fuselage (Shot 2)
  uniform float pulseA;

  float scanD(vec3 wp) {
    float x = dot(wp, D) * SCAN_DIR;
    float d = S - x;
    return d > 0.0 ? d : SP - x;
  }
  float beamD(vec3 wp) {
    return S - dot(wp, D) * SCAN_DIR;
  }
  float beamF(float d, float w) {
    return exp(-(d * d) / (w * w));
  }
  float glowF(float d, float len) {
    return d > 0.0 ? exp(-d / len) : 0.0;
  }
  float pingF(vec3 wp, float w) {
    float r = length(wp - pingOrigin);
    float x = (r - pingR) / w;
    return pingA * exp(-x * x);
  }
  float pingTrail(vec3 wp) {
    float r = length(wp - pingOrigin);
    float x = pingR - r;
    return x > 0.0 ? pingA * exp(-x / 18.0) : 0.0;
  }
  const vec3 ECHO = vec3(0.70, 0.86, 1.00);
  const vec3 WARM = vec3(0.95, 0.77, 0.55);
  const vec3 CRIM = vec3(1.00, 0.45, 0.38);
`;

export const LINE_AA = /* glsl */`
  float lineAA(float v, float px) {
    float f = abs(fract(v - 0.5) - 0.5);
    return 1.0 - smoothstep(0.0, px, f / max(fwidth(v), 1e-5));
  }
`;

export function makeUniforms() {
  return {
    S: { value: 0.0 },
    SP: { value: 1e5 },
    D: { value: new THREE.Vector3(1, 0, 0) },
    BI: { value: 1.0 },
    RL: { value: 1.0 },
    EST: { value: 1.0 },
    SCAN_DIR: { value: 1.0 },
    L: { value: new THREE.Vector3(-0.45, 0.72, 0.53).normalize() },
    camPos: { value: new THREE.Vector3() },
    pingOrigin: { value: new THREE.Vector3(5.0, 0.15, 1.88) },
    pingR: { value: 0.0 },
    pingA: { value: 0.0 },
    pulsePhase: { value: 0.0 },
    pulseA: { value: 0.0 },
    time: { value: 0.0 },
  };
}

// Primary aircraft/machine surface shader
export function surfMat(U, {
  base = 0.055,
  gain = 1.0,
  rimK = 0.72,
  warm = 0.0,
  ribs = false,
  side = THREE.FrontSide,
  doubleRim = false,
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: U,
    side,
    vertexShader: /* glsl */`
      varying vec3 wp;
      varying vec3 lp;
      varying vec3 nrm;
      varying vec2 vUv;
      void main() {
        lp = position;
        vec4 w = modelMatrix * vec4(position, 1.0);
        wp = w.xyz;
        nrm = normalize(mat3(modelMatrix) * normal);
        vUv = uv;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: SCAN_GLSL + LINE_AA + /* glsl */`
      varying vec3 wp;
      varying vec3 lp;
      varying vec3 nrm;
      varying vec2 vUv;
      void main() {
        vec3 n = normalize(nrm);
        if (!gl_FrontFacing) n = -n;
        vec3 V = normalize(camPos - wp);
        float d = scanD(wp);
        float db = beamD(wp);
        float dist = length(wp - camPos);
        float beam = beamF(db, 0.24) * BI * smoothstep(2.0, 7.0, dist);
        float halo = beamF(db, 1.35) * BI;
        float glow = glowF(d, 10.0);
        float trail = glowF(d, 85.0);
        float pg = pingF(wp, 0.95);
        float pt = pingTrail(wp);

        // Flight cycle pulse echo along the fuselage (Shot 2)
        float cyc = 0.0;
        if (pulseA > 0.001) {
          float q = fract((lp.x + 22.0) / 14.0 - pulsePhase);
          cyc = exp(-pow(q * 8.0, 2.0)) * pulseA;
        }

        float lam = clamp(dot(n, L), 0.0, 1.0);
        float hemi = 0.5 + 0.5 * n.y;
        float rim = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), ${doubleRim ? '2.4' : '2.8'});

        vec3 tint = mix(vec3(0.76, 0.85, 0.96), WARM, ${warm.toFixed(3)});
        vec3 echoCol = mix(ECHO, WARM, ${(warm * 0.78).toFixed(3)});

        // Establishing dusk/instrument fill so the full 737 silhouette always reads cleanly
        vec3 col = tint * ${base.toFixed(3)} * (0.30 + 0.70 * lam + 0.24 * hemi) * (0.42 + 0.58 * EST);
        // Controlled surgical scan illumination + trail (zero white bloom blowout!)
        col += echoCol * (0.08 + 0.62 * lam + 0.36 * rim) * (beam * 0.72 + halo * 0.16 + glow * 0.26 + trail * 0.08 + pg * 0.36 + pt * 0.10 + cyc * 0.24) * ${gain.toFixed(2)};
        // Crisp razor-sharp white scan front line
        col += vec3(1.0) * beam * 0.34;
        // Signature cold rim (or warm rim on the door plug)
        col += mix(vec3(0.46, 0.72, 1.0), WARM * 1.15, ${(warm * 0.85).toFixed(3)}) * rim * RL * ${rimK.toFixed(2)};

        ${ribs ? /* glsl */`
        // Circumferential station frames (every 0.65m) + longitudinal stringers
        float st = lineAA(lp.x / 0.68, 0.72) * (1.0 - smoothstep(0.18, 0.75, fwidth(lp.x / 0.68)));
        float ang = atan(lp.y, lp.z) / 3.14159265;
        float str = lineAA(ang * 14.0, 0.62) * (1.0 - smoothstep(0.18, 0.75, fwidth(ang * 14.0)));
        float seam = max(st * 0.82, str * 0.46);
        col += echoCol * seam * (beam * 0.65 + halo * 0.26 + glow * 0.28 + trail * 0.13 + pg * 0.55 + cyc * 0.40 + RL * 0.10);
        ` : ''}

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

// Additive wireframe / edge echo material
export function lineMat(U, k = 1.0, colExpr = 'ECHO') {
  return new THREE.ShaderMaterial({
    uniforms: U,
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
    fragmentShader: SCAN_GLSL + /* glsl */`
      varying vec3 wp;
      void main() {
        float d = scanD(wp);
        float db = beamD(wp);
        float a = beamF(db, 0.45) * 0.78 * BI
                + glowF(d, 12.0) * 0.36
                + glowF(d, 100.0) * 0.18
                + pingF(wp, 1.2) * 0.55
                + RL * (0.14 + 0.08 * EST);
        gl_FragColor = vec4(${colExpr} * a * ${k.toFixed(2)}, 1.0);
      }
    `,
  });
}

// Wireframe motion-echo ghost material (for door plug tear trails)
export function ghostMat(color = [0.95, 0.77, 0.55]) {
  return new THREE.ShaderMaterial({
    uniforms: {
      gA: { value: 0.0 },
      gCol: { value: new THREE.Vector3(...color) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float gA; uniform vec3 gCol; void main() { gl_FragColor = vec4(gCol * gA, 1.0); }`,
  });
}

// Crimson pulsing bolt-hole beacon material
export function boltMarkerMat() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uAlpha: { value: 1.0 },
      uPulse: { value: 1.0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform float uAlpha;
      uniform float uPulse;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float ring = exp(-pow((r - 0.58) / 0.11, 2.0));
        float outer = exp(-pow((r - 0.88) / 0.06, 2.0)) * 0.55;
        float core = exp(-r * r * 14.0) * 0.85;
        float crossH = exp(-pow(p.y / 0.05, 2.0)) * smoothstep(0.95, 0.25, abs(p.x)) * 0.35;
        float crossV = exp(-pow(p.x / 0.05, 2.0)) * smoothstep(0.95, 0.25, abs(p.y)) * 0.35;
        float m = (ring * 1.35 + outer + core + crossH + crossV) * uPulse * uAlpha;
        vec3 c = mix(vec3(1.0, 0.22, 0.18), vec3(1.0, 0.72, 0.64), core);
        gl_FragColor = vec4(c * m, 1.0);
      }
    `,
  });
}

export function addEdges(mesh, mat, thr = 24) {
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, thr), mat);
  e.position.copy(mesh.position);
  e.rotation.copy(mesh.rotation);
  e.scale.copy(mesh.scale);
  mesh.parent.add(e);
  return e;
}

// ================= Sky (Portland Winter Dusk + Milky Way + Non-Flickering Stars) =================
export function buildSky(scene, rng) {
  const bandN = new THREE.Vector3(0.32, 0.72, -0.61).normalize();
  const bulgeC = new THREE.Vector3(-0.45, 0.36, -0.81).normalize();
  const skyU = {
    N: { value: bandN },
    C: { value: bulgeC },
    duskA: { value: 1.0 },
    starA: { value: 1.0 },
  };
  const skyGeo = new THREE.SphereGeometry(6000, 48, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyU,
    vertexShader: /* glsl */`
      varying vec3 vd;
      void main() {
        vd = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position.z = gl_Position.w;
      }
    `,
    fragmentShader: /* glsl */`
      varying vec3 vd;
      uniform vec3 N;
      uniform vec3 C;
      uniform float duskA;
      uniform float starA;
      float h(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x) {
        vec3 i = floor(x), f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }
      float fb(vec3 p) {
        float s = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) { s += a * n3(p); p *= 2.05; a *= 0.5; }
        return s;
      }
      void main() {
        vec3 d = normalize(vd);
        // Deep winter dusk navy-black zenith -> subtle steel-blue twilight band at the horizon
        vec3 col = vec3(0.004, 0.007, 0.014);
        float horiz = exp(-abs(d.y + 0.03) * 11.0);
        col += vec3(0.032, 0.048, 0.072) * horiz * duskA;
        // Faint western sunset ember far along horizon (Portland 17:13 PST)
        float west = pow(max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(-0.75, 0.0, -0.66))), 0.0), 5.0);
        col += vec3(0.055, 0.034, 0.024) * exp(-abs(d.y + 0.01) * 18.0) * west * duskA;

        // Subtle Milky Way dust band above the horizon
        float b = dot(d, N);
        float wv = 0.21 + 0.05 * (fb(d * 3.0) - 0.5);
        float band = exp(-b * b / (wv * wv));
        float core = exp(-b * b / (0.065 * 0.065));
        float mw = band * (0.28 + 0.72 * fb(d * 7.0 + 1.5)) + core * pow(fb(d * 14.0 + 5.0), 2.1) * 0.9;
        float bulge = pow(max(dot(d, C), 0.0), 12.0);
        col += mix(vec3(0.50, 0.62, 0.80), vec3(0.76, 0.68, 0.58), bulge * 0.8) * mw * (0.085 + bulge * 0.11) * smoothstep(-0.04, 0.14, d.y) * starA;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.renderOrder = -2;
  skyMesh.frustumCulled = false;
  scene.add(skyMesh);

  // Crisp, non-flickering stars (>= 1.6 px, below bloom threshold)
  const R = rng(20240105);
  const n = 14000;
  const pos = new Float32Array(n * 3);
  const mag = new Float32Array(n);
  const tint = new Float32Array(n);
  const t1 = new THREE.Vector3().crossVectors(bandN, new THREE.Vector3(0, 1, 0)).normalize();
  const t2 = new THREE.Vector3().crossVectors(bandN, t1);
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    if (i < n * 0.5) {
      const a = R() * Math.PI * 2;
      const gg = (R() + R() + R() - 1.5) * 0.19;
      v.copy(t1).multiplyScalar(Math.cos(a)).addScaledVector(t2, Math.sin(a)).addScaledVector(bandN, gg).normalize();
    } else {
      const u = R() * 2 - 1, a = R() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      v.set(s * Math.cos(a), u, s * Math.sin(a));
    }
    pos.set([v.x * 4800, v.y * 4800, v.z * 4800], i * 3);
    mag[i] = Math.pow(R(), 7.5);
    tint[i] = R();
  }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  sGeo.setAttribute('mag', new THREE.BufferAttribute(mag, 1));
  sGeo.setAttribute('tint', new THREE.BufferAttribute(tint, 1));
  const sMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { starA: skyU.starA },
    vertexShader: /* glsl */`
      attribute float mag;
      attribute float tint;
      varying float vm;
      varying float vt;
      varying float vh;
      void main() {
        vm = mag;
        vt = tint;
        vh = normalize(position).y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = 1.65 + mag * 4.2;
      }
    `,
    fragmentShader: /* glsl */`
      uniform float starA;
      varying float vm;
      varying float vt;
      varying float vh;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float r = length(c) * 2.0;
        if (r > 1.0) discard;
        float core = exp(-r * r * 6.5);
        float halo = exp(-r * 3.8) * vm * 0.45;
        vec3 col = mix(vec3(0.74, 0.85, 1.0), vec3(1.0, 0.90, 0.78), vt);
        float b = (0.15 + vm * 1.15) * smoothstep(-0.04, 0.10, vh) * starA;
        gl_FragColor = vec4(col * (core + halo) * b, 1.0);
      }
    `,
  });
  const starPts = new THREE.Points(sGeo, sMat);
  starPts.renderOrder = -1;
  starPts.frustumCulled = false;
  scene.add(starPts);

  return { skyMesh, starPts, skyU };
}

// ================= Radar-Contoured Terrain & Cloud Deck Far Below =================
export function buildTerrainDeck(scene, U) {
  const deck = new THREE.Group();
  // Smooth Pacific Northwest ridge / Columbia valley contour terrain far below the climbing aircraft
  const size = 2400;
  const segs = 160;
  const g = new THREE.PlaneGeometry(size, size, segs, segs);
  g.rotateX(-Math.PI / 2);

  const hash2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return hash2(xi, yi) * (1 - u) * (1 - v) + hash2(xi + 1, yi) * u * (1 - v)
         + hash2(xi, yi + 1) * (1 - u) * v + hash2(xi + 1, yi + 1) * u * v;
  };
  const fbm = (x, y) => 0.5 * vn(x, y) + 0.25 * vn(x * 2.03 + 4.1, y * 2.03 - 1.7) + 0.125 * vn(x * 4.1 - 2.3, y * 4.1 + 5.2);

  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    // Gentle valley in center (Columbia River / PDX basin), Cascade foothills rising toward edges
    const valley = Math.min(1.0, Math.abs(z + 120 * Math.sin(x * 0.0022)) / 240);
    const ridge = Math.pow(1.0 - Math.abs(fbm(x * 0.0022 + 3.0, z * 0.0022 - 1.2) * 2.0 - 1.0), 1.6);
    const h = (fbm(x * 0.0045, z * 0.0045) - 0.35) * 42.0 + valley * ridge * 95.0;
    p.setY(i, h);
  }
  g.computeVertexNormals();

  const terrainU = {
    ...U,
    scrollX: { value: 0.0 },
    deckA: { value: 1.0 },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: terrainU,
    vertexShader: /* glsl */`
      varying vec3 wp;
      varying vec3 lp;
      varying vec3 nrm;
      void main() {
        lp = position;
        vec4 w = modelMatrix * vec4(position, 1.0);
        wp = w.xyz;
        nrm = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: SCAN_GLSL + LINE_AA + /* glsl */`
      uniform float scrollX;
      uniform float deckA;
      varying vec3 wp;
      varying vec3 lp;
      varying vec3 nrm;
      void main() {
        vec3 n = normalize(nrm);
        float dist = length(wp - camPos);
        float lam = clamp(dot(n, L), 0.0, 1.0);

        // Analytic height contours + coarse radar survey grid + range rings centered under the aircraft
        float cfade = 1.0 - smoothstep(0.32, 1.05, fwidth(lp.y / 6.5));
        float cont = lineAA(lp.y / 6.5, 0.95) * cfade;

        float gx = lp.x + scrollX;
        float grid = lineAA(gx / 65.0, 0.65) + lineAA(lp.z / 65.0, 0.65);
        grid *= (1.0 - smoothstep(0.08, 0.55, fwidth(gx / 65.0) + fwidth(lp.z / 65.0))) * 0.32;

        float rr = length(wp.xz);
        float ring = lineAA(rr / 90.0, 1.0) * (1.0 - smoothstep(0.08, 0.55, fwidth(rr / 90.0)));

        float pg = pingF(vec3(wp.x, pingOrigin.y, wp.z), 12.0);
        float pt = pingTrail(vec3(wp.x, pingOrigin.y, wp.z));

        float fade = exp(-dist / 1050.0) * smoothstep(1150.0, 320.0, length(wp.xz));
        vec3 col = vec3(0.005, 0.008, 0.014) * (0.35 + 0.65 * lam);
        col += ECHO * cont * (0.28 + 0.22 * lam + pg * 0.9 + pt * 0.45);
        col += ECHO * grid * (0.14 + pg * 0.45);
        col += ECHO * ring * (0.22 + pg * 1.1 + pt * 0.55);
        col *= fade * deckA;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.position.set(0, -145, 0);
  deck.add(mesh);
  scene.add(deck);
  return { deck, mesh, terrainU };
}

// ================= High-Altitude Slipstream / Wind Echo Streaks =================
export function buildSlipstream(scene, rng) {
  const n = 2600;
  const R = rng(7379);
  const seed = new Float32Array(n * 2 * 3);
  const endp = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const a = R(), b = R(), c = R();
    for (let e = 0; e < 2; e++) {
      seed.set([a, b, c], (i * 2 + e) * 3);
      endp[i * 2 + e] = e;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(seed, 3));
  g.setAttribute('endp', new THREE.BufferAttribute(endp, 1));
  const u = {
    off: { value: new THREE.Vector3() },
    vdir: { value: new THREE.Vector3(1, -0.17, 0).normalize() },
    len: { value: 5.0 },
    center: { value: new THREE.Vector3() },
    box: { value: 90.0 },
    A: { value: 0.4 },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute float endp;
      uniform vec3 off;
      uniform vec3 vdir;
      uniform float len;
      uniform vec3 center;
      uniform float box;
      varying float va;
      void main() {
        vec3 p = center + (fract(position + off / box) - 0.5) * box;
        p -= vdir * len * endp * (0.65 + position.y * 0.7);
        float dist = length(p - cameraPosition);
        va = smoothstep(2.5, 10.0, dist) * exp(-dist / 58.0) * (1.0 - endp * 0.75);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform float A;
      varying float va;
      void main() {
        gl_FragColor = vec4(vec3(0.68, 0.84, 1.0) * va * A, 1.0);
      }
    `,
  });
  const lines = new THREE.LineSegments(g, m);
  lines.frustumCulled = false;
  scene.add(lines);
  return { lines, u };
}
