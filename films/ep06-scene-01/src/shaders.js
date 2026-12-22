// Shared Radar Sweep Documentary shaders & material factories for ep06-scene-01
// Implements styles/dark-documentary/STYLE.md §2–3:
//   - Analytic scan plane: d = S - dot(wp.xz, D)
//   - Bright white scan front, L1 glow, L2 echo trail, ghost echoes
//   - Cold rim (1 - n·v)^3 so heroes never sink into dark ground/sky
//   - DAYA daylight lift for broad late-afternoon Lake Erie (never pitch-black night)
//   - One warm accent (#F2C48D) for the solar USV target; warning coral (#FF7B66) for impact / alerts
import * as THREE from 'three';

export const SCAN_GLSL = /* glsl */`
  uniform float S;
  uniform float SP;
  uniform vec2 D;
  uniform float BI;
  uniform float RL;
  uniform float AMB;
  uniform float DAYA;
  uniform vec3 L;
  uniform vec3 camPos;
  uniform vec3 pingOrigin;
  uniform float pingR;
  uniform float pingA;
  uniform float time;

  float scanD(vec3 wp) {
    float x = dot(wp.xz, D);
    float d = S - x;
    return d > 0.0 ? d : SP - x;
  }
  float beamD(vec3 wp) {
    return S - dot(wp.xz, D);
  }
  float beamF(float d, float w) {
    return exp(-(d * d) / (w * w));
  }
  float glowF(float d, float len) {
    return d > 0.0 ? exp(-d / len) : 0.0;
  }
  float pingF(vec3 wp, float w) {
    float r = length(wp.xz - pingOrigin.xz);
    float x = (r - pingR) / w;
    return pingA * exp(-x * x);
  }
  float pingTrail(vec3 wp) {
    float r = length(wp.xz - pingOrigin.xz);
    float x = pingR - r;
    return x > 0.0 ? pingA * exp(-x / 18.0) : 0.0;
  }

  const vec3 ECHO = vec3(0.70, 0.86, 1.00);
  const vec3 WARM = vec3(0.95, 0.77, 0.55);
  const vec3 CORAL = vec3(1.00, 0.48, 0.40);
`;

export const LINE_AA = /* glsl */`
  float lineAA(float v, float px) {
    float f = abs(fract(v - 0.5) - 0.5);
    return 1.0 - smoothstep(0.0, px, f / max(fwidth(v), 1e-5));
  }
`;

export function makeUniforms() {
  return {
    S: { value: 220.0 },
    SP: { value: -1e5 },
    D: { value: new THREE.Vector2(0.88, -0.47).normalize() },
    BI: { value: 0.55 },
    RL: { value: 1.0 },
    AMB: { value: 0.65 },
    DAYA: { value: 1.0 },
    L: { value: new THREE.Vector3(-0.72, 0.44, 0.54).normalize() },
    camPos: { value: new THREE.Vector3() },
    pingOrigin: { value: new THREE.Vector3(0, 0, 0) },
    pingR: { value: 0.0 },
    pingA: { value: 0.0 },
    time: { value: 0.0 },
  };
}

// General surface shader for vessels (daylight lit + scan terms + cold rim + optional warm tint)
export function radarSurfMat(U, {
  baseColor = [0.76, 0.80, 0.85],
  dayGain = 0.78,
  rimGain = 0.62,
  rimColor = [0.64, 0.84, 1.0],
  spec = 0.25,
  shin = 28.0,
  panelScale = 0.0,
  side = THREE.FrontSide,
  doubleRim = false,
  metalness = 0.0,
} = {}) {
  const bc = `vec3(${baseColor.map(v => v.toFixed(3)).join(', ')})`;
  const rc = `vec3(${rimColor.map(v => v.toFixed(3)).join(', ')})`;
  return new THREE.ShaderMaterial({
    uniforms: U,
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
        vec3 n = normalize(nrm);
        if (!gl_FrontFacing) n = -n;
        vec3 V = normalize(camPos - wp);
        float d = scanD(wp);
        float db = beamD(wp);
        float dist = length(wp - camPos);

        float beam = beamF(db, 0.85) * BI * smoothstep(2.0, 7.0, dist);
        float halo = beamF(db, 4.5) * BI;
        float glow = glowF(d, 22.0);
        float trail = glowF(d, 140.0);
        float pg = pingF(wp, 1.8);

        float lam = clamp(dot(n, L), 0.0, 1.0);
        float hemi = 0.42 + 0.58 * clamp(n.y * 0.5 + 0.5, 0.0, 1.0);
        float rim = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), ${doubleRim ? '2.4' : '3.0'});
        vec3 H = normalize(L + V);
        float sp = pow(max(dot(n, H), 0.0), ${shin.toFixed(1)}) * ${spec.toFixed(3)};

        // Daylight lake lighting (broad broken-cloud late afternoon) blended with dark-mode echo lighting
        vec3 baseC = ${bc};
        vec3 dayCol = baseC * (0.34 * hemi + 0.68 * lam) * ${dayGain.toFixed(3)};
        vec3 skyRefl = mix(vec3(0.24, 0.30, 0.38), vec3(0.58, 0.64, 0.70), hemi);
        dayCol += skyRefl * sp * ${(0.4 + metalness * 0.8).toFixed(2)};
        dayCol += vec3(0.98, 0.88, 0.76) * sp * 0.45;

        // Low-key radar echo illumination
        vec3 darkCol = baseC * 0.08 * (0.3 + lam) * AMB;
        vec3 col = mix(darkCol, dayCol, DAYA);

        col += ECHO * (0.08 + lam * 0.45 + rim * 0.35) * (beam * 0.95 + halo * 0.25 + glow * 0.22 + trail * 0.05 + pg * 0.45);
        col += vec3(1.0) * beam * 0.24;
        col += ${rc} * rim * RL * ${rimGain.toFixed(3)} * (0.55 + 0.45 * (1.0 - DAYA * 0.3));

        ${panelScale > 0 ? /* glsl */`
        float grid = max(lineAA(vUv.x * ${panelScale.toFixed(1)}, 1.0), lineAA(vUv.y * ${(panelScale * 0.5).toFixed(1)}, 1.0));
        col += ECHO * grid * (0.28 + beam * 0.6 + pg * 0.4);
        ` : ''}

        // Subtle atmospheric lake haze for 8-mile visibility feel
        float fog = 1.0 - exp(-dist / mix(260.0, 175.0, DAYA));
        vec3 fogCol = mix(vec3(0.01, 0.015, 0.025), vec3(0.22, 0.27, 0.33), DAYA);
        col = mix(col, fogCol, fog * 0.68);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

// Additive wireframe / edge echo material
export function radarLineMat(U, k = 1.0, colExpr = 'ECHO', always = false) {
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
        float seen = ${always ? '1.0' : 'step(-1.0, d)'};
        float a = seen * (
          beamF(db, 1.1) * 1.1 * BI
          + glowF(d, 26.0) * 0.34
          + glowF(d, 160.0) * 0.14
          + pingF(wp, 1.8) * 0.75
          + RL * 0.18
        );
        gl_FragColor = vec4(${colExpr} * a * ${k.toFixed(2)}, 1.0);
      }
    `,
  });
}

// Wireframe motion-echo ghost material (collision heel after-images)
export function ghostMat(color = [0.70, 0.86, 1.0]) {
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

export function addEdges(mesh, mat, thr = 24) {
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, thr), mat);
  e.position.copy(mesh.position);
  e.rotation.copy(mesh.rotation);
  e.scale.copy(mesh.scale);
  mesh.parent.add(e);
  return e;
}

// Solar panel shader with crisp photovoltaic cell grid & bright specular catch
export function solarPanelMat(U) {
  return new THREE.ShaderMaterial({
    uniforms: U,
    side: THREE.DoubleSide,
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
        vec3 n = normalize(nrm);
        vec3 V = normalize(camPos - wp);
        float lam = clamp(dot(n, L), 0.0, 1.0);
        vec3 H = normalize(L + V);
        float sp = pow(max(dot(n, H), 0.0), 48.0);
        float rim = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 2.5);

        vec3 cellCol = vec3(0.05, 0.09, 0.18) * (0.45 + 0.85 * lam);
        float cx = lineAA(vUv.x * 6.0, 1.15);
        float cy = lineAA(vUv.y * 4.0, 1.15);
        float grid = max(cx, cy);
        float border = step(0.03, vUv.x) * step(vUv.x, 0.97) * step(0.05, vUv.y) * step(vUv.y, 0.95);
        vec3 col = mix(vec3(0.76, 0.80, 0.85) * (0.35 + 0.5 * lam), cellCol + vec3(0.68, 0.78, 0.92) * grid * 0.45, border);
        col += vec3(0.85, 0.92, 1.0) * sp * 0.85;
        col += WARM * rim * 0.35;
        float pg = pingF(wp, 1.6);
        col += WARM * pg * 0.5;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}
