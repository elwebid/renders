// Radar Sweep Documentary — Shared Analytic Sonar/Radar Shaders
// Follows styles/dark-documentary/STYLE.md §2, §3, §9:
//   - One analytic scan plane: d = S - dot(wp, D) * SCAN_DIR, plus SP secondary rewrite scan
//   - Radial acoustic/radar ping centered at pingOrigin
//   - fwidth-antialiased contours, range rings, survey grid & optional filament weave
//   - Optional horizonClipY smooth floor attenuation for upper-band end-screen framing
import * as THREE from 'three';

export const SCAN_GLSL = /* glsl */`
  uniform float S;
  uniform float SP;
  uniform vec3 D;
  uniform float BI;
  uniform float RL;
  uniform float EST;
  uniform float SCAN_DIR;
  uniform vec3 L;
  uniform vec3 camPos;
  uniform vec3 pingOrigin;
  uniform float pingR;
  uniform float pingA;
  uniform float pulsePhase;
  uniform float pulseA;
  uniform float time;
  uniform float clipY;
  uniform float clipSoft;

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
    return x > 0.0 ? pingA * exp(-x / 4.2) : 0.0;
  }
  float yClip(vec3 wp) {
    return smoothstep(clipY - clipSoft, clipY + clipSoft, wp.y);
  }

  const vec3 ECHO = vec3(0.70, 0.86, 1.00);
  const vec3 SONAR = vec3(0.32, 0.62, 0.92);
  const vec3 WARM = vec3(0.95, 0.77, 0.55);
  const vec3 CRIM = vec3(1.00, 0.55, 0.47);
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
    SP: { value: -1e5 },
    D: { value: new THREE.Vector3(1.0, 0.0, 0.2).normalize() },
    BI: { value: 1.0 },
    RL: { value: 1.0 },
    EST: { value: 1.0 },
    SCAN_DIR: { value: 1.0 },
    L: { value: new THREE.Vector3(-0.38, 0.82, 0.42).normalize() },
    camPos: { value: new THREE.Vector3() },
    pingOrigin: { value: new THREE.Vector3(0.0, 1.0, 0.0) },
    pingR: { value: 0.0 },
    pingA: { value: 0.0 },
    pulsePhase: { value: 0.0 },
    pulseA: { value: 0.0 },
    time: { value: 0.0 },
    clipY: { value: -1e4 },
    clipSoft: { value: 0.20 },
  };
}

export function sonarSurfMat(U, {
  base = 0.068,
  gain = 1.0,
  rimK = 0.90,
  warm = 0.0,
  filament = false,
  side = THREE.DoubleSide,
  opacity = 1.0,
  useLocalXZ = false,
  strictScan = false,
} = {}) {
  const transparent = opacity < 0.999;
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uOpacity: { value: opacity } },
    side,
    transparent,
    depthWrite: !transparent,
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
      uniform float uOpacity;
      varying vec3 wp;
      varying vec3 lp;
      varying vec3 nrm;
      varying vec2 vUv;
      void main() {
        float yc = yClip(wp);
        if (yc < 0.005) discard;
        vec3 n = normalize(nrm);
        if (!gl_FrontFacing) n = -n;
        vec3 V = normalize(camPos - wp);
        float d = scanD(wp);
        float db = beamD(wp);
        float dist = length(wp - camPos);

        float seen = ${strictScan ? 'smoothstep(-0.18, 0.18, d)' : '1.0'};
        float beam = beamF(db, 0.18) * BI * smoothstep(0.6, 2.2, dist);
        float halo = beamF(db, 0.85) * BI;
        float glow = glowF(d, 4.4);
        float trail = glowF(d, 26.0);
        float pg = pingF(wp, 0.42);
        float pt = pingTrail(wp);

        float cyc = 0.0;
        if (pulseA > 0.001) {
          float axisCoord = ${useLocalXZ ? 'lp.x' : 'lp.y'};
          float q = fract((axisCoord + 2.0) / 1.4 - pulsePhase);
          cyc = exp(-pow(q * 7.5, 2.0)) * pulseA;
        }

        float lam = clamp(dot(n, L), 0.0, 1.0);
        float hemi = 0.5 + 0.5 * n.y;
        float rim = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 2.5);

        vec3 tint = mix(vec3(0.66, 0.82, 0.98), WARM, ${warm.toFixed(3)});
        vec3 echoCol = mix(ECHO, WARM, ${(warm * 0.82).toFixed(3)});

        vec3 col = tint * ${base.toFixed(3)} * (0.28 + 0.66 * lam + 0.22 * hemi) * (0.38 + 0.62 * EST) * seen;
        col += echoCol * (0.10 + 0.58 * lam + 0.36 * rim)
             * (beam * 0.40 + halo * 0.10 + glow * 0.28 + trail * 0.11 + pg * 0.42 + pt * 0.12 + cyc * 0.25) * ${gain.toFixed(2)} * seen;
        col += vec3(1.0) * beam * 0.20 * seen;
        col += mix(SONAR * 1.40, WARM * 1.15, ${(warm * 0.85).toFixed(3)}) * rim * RL * ${rimK.toFixed(2)} * seen;

        ${filament ? /* glsl */`
        float ax = ${useLocalXZ ? 'lp.x' : 'lp.y'};
        float ang = ${useLocalXZ ? 'atan(lp.y, lp.z)' : 'atan(lp.x, lp.z)'};
        float hoop = lineAA(ax / 0.10, 0.72) * (1.0 - smoothstep(0.18, 0.72, fwidth(ax / 0.10)));
        float hel = lineAA(ax * 2.6 + ang * 3.8, 0.58) * (1.0 - smoothstep(0.18, 0.72, fwidth(ax * 2.6 + ang * 3.8)));
        float weave = max(hoop * 0.65, hel * 0.55);
        col += echoCol * weave * (0.14 + beam * 0.45 + glow * 0.32 + trail * 0.16 + pg * 0.55 + RL * 0.08) * seen;
        ` : ''}

        gl_FragColor = vec4(col * yc, uOpacity * yc);
      }
    `,
  });
}

export function sonarLineMat(U, k = 1.0, colExpr = 'ECHO', always = false) {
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
        float yc = yClip(wp);
        if (yc < 0.005) discard;
        float d = scanD(wp);
        float db = beamD(wp);
        float seen = ${always ? '1.0' : 'step(-0.35, d)'};
        float a = seen * (
          beamF(db, 0.28) * 0.85 * BI
          + glowF(d, 4.8) * 0.38
          + glowF(d, 28.0) * 0.18
          + pingF(wp, 0.46) * 0.72
          + RL * (0.18 + 0.14 * EST)
        ) * yc;
        gl_FragColor = vec4(${colExpr} * a * ${k.toFixed(2)}, 1.0);
      }
    `,
  });
}

export function ghostMat(color = [0.70, 0.86, 1.00]) {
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

export function crackGlowMat() {
  return new THREE.ShaderMaterial({
    uniforms: {
      cA: { value: 1.0 },
      time: { value: 0.0 },
      cCore: { value: new THREE.Vector3(1.00, 0.46, 0.38) },
      cHot: { value: new THREE.Vector3(1.00, 0.65, 0.50) },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform float cA;
      uniform float time;
      uniform vec3 cCore;
      uniform vec3 cHot;
      varying vec2 vUv;
      void main() {
        float edgeDist = abs(vUv.y - 0.5) * 2.0;
        float core = exp(-edgeDist * edgeDist * 6.5);
        float halo = exp(-edgeDist * 2.2) * 0.52;
        float pulse = 0.86 + 0.14 * sin(time * 6.5 + vUv.x * 14.0);
        vec3 col = mix(cCore, cHot, core * 0.65) * (core * 1.35 + halo) * pulse * cA;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function addEdges(mesh, mat, thr = 22) {
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, thr), mat);
  e.position.copy(mesh.position);
  e.rotation.copy(mesh.rotation);
  e.scale.copy(mesh.scale);
  mesh.parent.add(e);
  return e;
}
