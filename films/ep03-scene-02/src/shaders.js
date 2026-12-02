// Shared Radar Sweep Documentary shaders, materials, night sky & slipstream
// Follows styles/dark-documentary/STYLE.md invariants strictly:
//   - Black is ground; existence appears behind an analytic scan plane d = S - dot(p, D)
//   - Echo blue-white #B3DBFF (0.70, 0.86, 1.0), white scan front, cold rim (1 - n·v)^3
//   - One warm accent #F2C48D (0.95, 0.77, 0.55) for target/track/intact paint witness
//   - Warning crimson #FF8C78 (1.0, 0.55, 0.47) strictly for over-limit / missing-bolt states
import * as THREE from 'three';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm(x, y, oct = 5) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) {
    s += a * vnoise(x * f, y * f);
    f *= 2.03;
    a *= 0.5;
  }
  return s;
}

export function makeScanUniforms(dir = V3(1, 0, 0.25), lightDir = V3(-0.45, 0.65, 0.6)) {
  return {
    S: { value: 1e4 },          // current scan plane offset
    SP: { value: -1e5 },        // previous scan plane offset (for overlapping scans)
    D: { value: dir.clone().normalize() },
    BI: { value: 1.0 },         // beam front brightness
    RL: { value: 1.0 },         // cold rim intensity
    AMB: { value: 0.9 },        // subtle scanned surface lift
    L: { value: lightDir.clone().normalize() },
    camPos: { value: new THREE.Vector3() },
    origin: { value: new THREE.Vector3(0, 0, 0) }, // center for radial pings / rings
    PR_: { value: 0.0 },        // radial ping radius
    PA: { value: 0.0 },         // radial ping amplitude
    radAng: { value: 0.0 },     // optional rotating ATC radar angle
    radA: { value: 0.0 },       // optional rotating ATC radar strength
    fadeNear: { value: 12.0 },  // fade scan front near camera lens to prevent blowout
  };
}

export const SCAN_GLSL = /* glsl */`
  uniform float S;
  uniform float SP;
  uniform vec3 D;
  uniform float BI;
  uniform float RL;
  uniform float AMB;
  uniform vec3 L;
  uniform vec3 camPos;
  uniform vec3 origin;
  uniform float PR_;
  uniform float PA;
  uniform float radAng;
  uniform float radA;
  uniform float fadeNear;

  const vec3 ECHO = vec3(0.70, 0.86, 1.00);
  const vec3 WARM = vec3(0.95, 0.77, 0.55);
  const vec3 WARN = vec3(1.00, 0.55, 0.47);

  float scanD(vec3 wp) {
    float x = dot(wp, D);
    float d = S - x;
    return d > 0.0 ? d : SP - x;
  }
  float beamD(vec3 wp) { return S - dot(wp, D); }
  float beamF(float d, float w) { return exp(-(d * d) / max(w * w, 1e-5)); }
  float glowF(float d, float len) { return d > 0.0 ? exp(-d / len) : 0.0; }
  float pingF(vec3 wp, float w) {
    float r = length(wp.xz - origin.xz);
    float x = (r - PR_) / max(w, 1e-4);
    return PA * exp(-x * x);
  }
  float pingTrail(vec3 wp, float len) {
    float r = length(wp.xz - origin.xz);
    float x = PR_ - r;
    return x > 0.0 ? PA * exp(-x / len) : 0.0;
  }
  float radarSector(vec3 wp) {
    if (radA <= 0.001) return 0.0;
    vec2 v = wp.xz - origin.xz;
    float r = length(v);
    if (r < 4.0) return 0.0;
    float ang = atan(v.y, v.x);
    float diff = mod(radAng - ang + 6.2831853, 6.2831853);
    float front = exp(-diff * diff / 0.0018);
    float trail = exp(-diff / 0.55) * 0.42;
    return (front + trail) * radA * smoothstep(4.0, 28.0, r);
  }
`;

export const LINE_AA = /* glsl */`
  float lineAA(float v, float px) {
    float f = abs(fract(v - 0.5) - 0.5);
    return 1.0 - smoothstep(0.0, px, f / max(fwidth(v), 1e-5));
  }
`;

// Scan-lit solid surface with cold rim & optional panel seams or accent tint
export function makeSurfMat(u, {
  base = 0.045,
  gain = 0.85,
  rim = 0.65,
  glowLen = 80.0,
  trailLen = 450.0,
  beamW = 1.6,
  panelU = 0,
  panelV = 0,
  tint = 'vec3(1.0)',
  emissive = 'vec3(0.0)',
  emissiveGain = 0.0,
  side = THREE.FrontSide,
  flat = false,
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: u,
    side,
    vertexShader: /* glsl */`
      varying vec3 wp;
      varying vec3 nrm;
      varying vec2 vUv;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        wp = w.xyz;
        nrm = normalize(mat3(modelMatrix) * normal);
        vUv = uv;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: SCAN_GLSL + LINE_AA + /* glsl */`
      varying vec3 wp;
      varying vec3 nrm;
      varying vec2 vUv;
      void main() {
        vec3 n = ${flat ? 'normalize(cross(dFdx(wp), dFdy(wp)))' : 'normalize(nrm)'};
        vec3 V = normalize(camPos - wp);
        if (dot(n, V) < 0.0) n = -n;
        float d = scanD(wp);
        float db = beamD(wp);
        float seen = step(0.0, d);
        float nearF = smoothstep(fadeNear * 0.35, fadeNear, length(wp - camPos));
        float beam = beamF(db, ${beamW.toFixed(2)}) * BI * nearF;
        float halo = beamF(db, ${(beamW * 5.0).toFixed(2)}) * BI * nearF;
        float glow = glowF(d, ${glowLen.toFixed(1)});
        float trail = glowF(d, ${trailLen.toFixed(1)});
        float pg = pingF(wp, ${(beamW * 4.5).toFixed(2)});
        float lam = clamp(dot(n, L), 0.0, 1.0);
        float rm = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 3.0);

        vec3 col = ${tint} * ${base.toFixed(3)} * (0.28 + 0.72 * lam) * AMB;
        col += ECHO * (0.08 + lam * 0.75 + rm * 0.35) * (beam * 1.45 + halo * 0.35 + glow * 0.50 + trail * 0.14 + pg * 0.55) * ${gain.toFixed(2)};
        col += vec3(1.0) * beam * 0.42;
        col += vec3(0.50, 0.74, 1.0) * rm * RL * ${rim.toFixed(2)};
        ${emissiveGain > 0 ? `col += ${emissive} * ${emissiveGain.toFixed(3)} * (0.45 + 0.55 * lam + rm * 0.4);` : ''}
        ${panelU > 0 ? `
          float pl = max(lineAA(vUv.x * ${panelU.toFixed(1)}, 0.8), lineAA(vUv.y * ${panelV.toFixed(1)}, 0.8));
          col += ECHO * pl * (beam * 0.8 + glow * 0.45 + trail * 0.25 + RL * 0.18) * 0.48;
        ` : ''}
        gl_FragColor = vec4(col * seen, 1.0);
      }
    `,
  });
}

// Additive wireframe / structural edges following the exact same scan
export function makeLineMat(u, {
  k = 1.0,
  col = 'ECHO',
  base = 0.22,
  glowLen = 90.0,
  trailLen = 500.0,
  beamW = 2.0,
  pingW = 8.0,
} = {}) {
  return new THREE.ShaderMaterial({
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
    fragmentShader: SCAN_GLSL + /* glsl */`
      varying vec3 wp;
      void main() {
        float d = scanD(wp);
        if (d < 0.0) discard;
        float db = beamD(wp);
        float nearF = smoothstep(fadeNear * 0.3, fadeNear, length(wp - camPos));
        float a = beamF(db, ${beamW.toFixed(2)}) * 1.3 * BI * nearF
                + glowF(d, ${glowLen.toFixed(1)}) * 0.55
                + glowF(d, ${trailLen.toFixed(1)}) * 0.25
                + pingF(wp, ${pingW.toFixed(1)}) * 0.85
                + radarSector(wp) * 0.55
                + RL * ${base.toFixed(3)};
        gl_FragColor = vec4(${col} * a * ${k.toFixed(2)}, 1.0);
      }
    `,
  });
}

// Motion-echo wireframe material (after-images for moving door, knob, aircraft)
export function makeGhostMat(rgb = [0.70, 0.86, 1.0]) {
  return new THREE.ShaderMaterial({
    uniforms: { gA: { value: 0.0 }, col: { value: new THREE.Vector3(...rgb) } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float gA; uniform vec3 col; void main() { if (gA < 0.002) discard; gl_FragColor = vec4(col * gA, 1.0); }`,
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

// Deep Pacific Northwest night sky + non-flickering starfield (stars >= 1.8 px, below bloom threshold)
export function buildNightSky(seed = 20240105, starCount = 12000) {
  const group = new THREE.Group();
  const skyGeo = new THREE.SphereGeometry(14000, 48, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { horizonGlow: { value: 0.038 } },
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
      uniform float horizonGlow;
      void main() {
        vec3 d = normalize(vd);
        float y = max(d.y, 0.0);
        vec3 zenith = vec3(0.002, 0.004, 0.008);
        vec3 horiz = vec3(0.018, 0.026, 0.040) * (horizonGlow / 0.038);
        vec3 col = mix(zenith, horiz, exp(-y * 9.5));
        // subtle city-haze band low on horizon
        col += vec3(0.014, 0.016, 0.022) * exp(-abs(d.y - 0.01) * 32.0);
        gl_FragColor = vec4(col * smoothstep(-0.08, 0.02, d.y), 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.renderOrder = -2;
  sky.frustumCulled = false;
  group.add(sky);

  const R = rng(seed);
  const pos = new Float32Array(starCount * 3);
  const mag = new Float32Array(starCount);
  const tint = new Float32Array(starCount);
  for (let i = 0; i < starCount; i++) {
    const u = R() * 0.96 + 0.04; // upper hemisphere
    const a = R() * Math.PI * 2;
    const s = Math.sqrt(Math.max(0, 1 - u * u));
    pos.set([s * Math.cos(a) * 11000, u * 11000, s * Math.sin(a) * 11000], i * 3);
    mag[i] = Math.pow(R(), 7.5);
    tint[i] = R();
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  sg.setAttribute('mag', new THREE.BufferAttribute(mag, 1));
  sg.setAttribute('tint', new THREE.BufferAttribute(tint, 1));
  const sm = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { starA: { value: 1.0 } },
    vertexShader: /* glsl */`
      attribute float mag;
      attribute float tint;
      varying float vm;
      varying float vt;
      varying float vy;
      void main() {
        vm = mag; vt = tint; vy = normalize(position).y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = 1.85 + mag * 3.2;
      }
    `,
    fragmentShader: /* glsl */`
      uniform float starA;
      varying float vm;
      varying float vt;
      varying float vy;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float r = length(c) * 2.0;
        if (r > 1.0) discard;
        float core = exp(-r * r * 6.5);
        vec3 col = mix(vec3(0.72, 0.84, 1.0), vec3(0.95, 0.88, 0.78), vt);
        // kept below bloom threshold (0.6) so stars never shimmer or flicker
        float b = (0.09 + vm * 0.42) * smoothstep(0.02, 0.14, vy) * starA;
        gl_FragColor = vec4(col * core * b, 1.0);
      }
    `,
  });
  const pts = new THREE.Points(sg, sm);
  pts.renderOrder = -1;
  pts.frustumCulled = false;
  group.add(pts);

  return { group, skyMat, starMat: sm };
}

// Deterministic 3D wind / decompression slipstream streaks wrapping around a box
export function buildSlipstream(seed = 1282, count = 1600, boxSize = 48.0) {
  const R = rng(seed);
  const pos = new Float32Array(count * 2 * 3);
  const end = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const a = R(), b = R(), c = R();
    for (let e = 0; e < 2; e++) {
      pos.set([a, b, c], (i * 2 + e) * 3);
      end[i * 2 + e] = e;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('endp', new THREE.BufferAttribute(end, 1));
  const uniforms = {
    off: { value: new THREE.Vector3() },
    vdir: { value: new THREE.Vector3(0, 0, 1) },
    len: { value: 2.2 },
    center: { value: new THREE.Vector3() },
    A: { value: 0.0 },
    box: { value: boxSize },
  };
  const m = new THREE.ShaderMaterial({
    uniforms,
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
        va = smoothstep(0.6, 4.0, dist) * exp(-dist / (box * 0.75)) * (1.0 - endp * 0.75);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform float A;
      varying float va;
      void main() {
        if (A < 0.005) discard;
        gl_FragColor = vec4(vec3(0.72, 0.88, 1.0) * va * A, 1.0);
      }
    `,
  });
  const ls = new THREE.LineSegments(g, m);
  ls.frustumCulled = false;
  return { mesh: ls, uniforms };
}
