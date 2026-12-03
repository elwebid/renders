// Radar Sweep Documentary — Underwater Sonar Shaders & Material Factories for Episode 4, Scene 1
// Strictly adheres to styles/dark-documentary/STYLE.md §2, §3, §9, §11 ("an underwater site (with sonar instead of light)"):
//   - Shared analytic sonar plane: d = S - dot(wp, D) * SCAN_DIR, plus secondary SP plane for time-rewrites
//   - Radial acoustic/ultrasonic ping wave centered at pingOrigin
//   - fwidth-antialiased contour lines, range rings, survey grid & carbon-fiber filament winding seams
//   - Crisp abyssal marine-snow sonar returns (>= 1.8 px, no sub-pixel flicker)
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

  const vec3 ECHO = vec3(0.70, 0.86, 1.00);
  const vec3 SONAR = vec3(0.32, 0.62, 0.92);
  const vec3 WARM = vec3(0.95, 0.77, 0.55);
  const vec3 CRIM = vec3(1.00, 0.36, 0.28);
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
    D: { value: new THREE.Vector3(0.28, -0.94, 0.18).normalize() },
    BI: { value: 1.0 },
    RL: { value: 1.0 },
    EST: { value: 1.0 },
    SCAN_DIR: { value: 1.0 },
    L: { value: new THREE.Vector3(-0.35, 0.85, 0.39).normalize() },
    camPos: { value: new THREE.Vector3() },
    pingOrigin: { value: new THREE.Vector3(-0.15, 0.42, 0.55) },
    pingR: { value: 0.0 },
    pingA: { value: 0.0 },
    pulsePhase: { value: 0.0 },
    pulseA: { value: 0.0 },
    time: { value: 0.0 },
  };
}

// Primary underwater sonar / metrology surface shader
export function sonarSurfMat(U, {
  base = 0.068,
  gain = 1.0,
  rimK = 0.88,
  warm = 0.0,
  glass = false,
  filament = false,
  helicalSign = 1.0,
  hoopOnly = false,
  side = THREE.DoubleSide,
  doubleRim = true,
  opacity = 1.0,
  useLocalXZ = false,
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
        vec3 n = normalize(nrm);
        if (!gl_FrontFacing) n = -n;
        vec3 V = normalize(camPos - wp);
        float d = scanD(wp);
        float db = beamD(wp);
        float dist = length(wp - camPos);

        float beam = beamF(db, 0.14) * BI * smoothstep(0.6, 2.2, dist);
        float halo = beamF(db, 0.72) * BI;
        float glow = glowF(d, 4.2);
        float trail = glowF(d, 26.0);
        float pg = pingF(wp, 0.36);
        float pt = pingTrail(wp);

        // Cyclic Dive 88 -> Dive 80 fatigue pulse along carbon hull (Shot 2)
        float cyc = 0.0;
        if (pulseA > 0.001) {
          float axisCoord = ${useLocalXZ ? 'lp.x' : 'lp.y'};
          float q = fract((axisCoord + 2.0) / 1.4 - pulsePhase);
          cyc = exp(-pow(q * 7.5, 2.0)) * pulseA;
        }

        float lam = clamp(dot(n, L), 0.0, 1.0);
        float hemi = 0.5 + 0.5 * n.y;
        float rim = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), ${doubleRim ? '2.4' : '2.8'});

        vec3 tint = mix(vec3(0.66, 0.82, 0.98), WARM, ${warm.toFixed(3)});
        vec3 echoCol = mix(ECHO, WARM, ${(warm * 0.80).toFixed(3)});

        vec3 col = tint * ${base.toFixed(3)} * (0.28 + 0.66 * lam + 0.22 * hemi) * (0.45 + 0.55 * EST);
        col += echoCol * (0.08 + 0.58 * lam + 0.38 * rim)
             * (beam * 0.34 + halo * 0.08 + glow * 0.24 + trail * 0.10 + pg * 0.40 + pt * 0.12 + cyc * 0.28) * ${gain.toFixed(2)};
        col += vec3(1.0) * beam * 0.16;
        col += mix(SONAR * 1.42, WARM * 1.15, ${(warm * 0.85).toFixed(3)}) * rim * RL * ${rimK.toFixed(2)};

        ${glass ? /* glsl */`
        float sp = pow(max(dot(reflect(-L, n), V), 0.0), 42.0);
        col += ECHO * sp * 0.70;
        ` : ''}

        ${filament ? /* glsl */`
        // Filament-wound carbon-fiber hoop wraps & ±55-deg helical windings
        float ax = ${useLocalXZ ? 'lp.x' : 'lp.y'};
        float ang = ${useLocalXZ ? 'atan(lp.y, lp.z)' : 'atan(lp.x, lp.z)'};
        float hoop = lineAA(ax / 0.10, 0.72) * (1.0 - smoothstep(0.18, 0.72, fwidth(ax / 0.10)));
        float helCoord = ax * 2.6 + ${(helicalSign).toFixed(2)} * ang * 3.8;
        float hel = lineAA(helCoord, 0.58) * (1.0 - smoothstep(0.18, 0.72, fwidth(helCoord)));
        float weave = ${hoopOnly ? 'hoop * 0.85' : 'max(hoop * 0.65, hel * 0.55)'};
        col += echoCol * weave * (0.14 + beam * 0.45 + glow * 0.32 + trail * 0.16 + pg * 0.55 + cyc * 0.42 + RL * 0.08);
        ` : ''}

        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });
}

// Additive wireframe / edge echo material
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
        float d = scanD(wp);
        float db = beamD(wp);
        float seen = ${always ? '1.0' : 'step(-1.2, d)'};
        float a = seen * (
          beamF(db, 0.26) * 0.85 * BI
          + glowF(d, 4.5) * 0.36
          + glowF(d, 28.0) * 0.18
          + pingF(wp, 0.42) * 0.65
          + RL * (0.16 + 0.08 * EST)
        );
        gl_FragColor = vec4(${colExpr} * a * ${k.toFixed(2)}, 1.0);
      }
    `,
  });
}

// Wireframe motion-echo ghost material (ballast drop ghosts, implosion shell)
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

// Glowing crimson delamination crack material (#FF3B2F core -> #FF8C78 corona)
export function crackGlowMat() {
  return new THREE.ShaderMaterial({
    uniforms: {
      cA: { value: 1.0 },
      time: { value: 0.0 },
      cCore: { value: new THREE.Vector3(1.00, 0.14, 0.09) },
      cHot: { value: new THREE.Vector3(1.00, 0.44, 0.28) },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      varying vec2 vUv;
      varying vec3 wp;
      void main() {
        vUv = uv;
        vec4 w = modelMatrix * vec4(position, 1.0);
        wp = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: /* glsl */`
      uniform float cA;
      uniform float time;
      uniform vec3 cCore;
      uniform vec3 cHot;
      varying vec2 vUv;
      varying vec3 wp;
      void main() {
        float edgeDist = abs(vUv.y - 0.5) * 2.0;
        float core = exp(-edgeDist * edgeDist * 6.5);
        float halo = exp(-edgeDist * 2.2) * 0.55;
        float pulse = 0.86 + 0.14 * sin(time * 6.5 + vUv.x * 14.0);
        vec3 col = mix(cCore, cHot, core * 0.65) * (core * 1.45 + halo) * pulse * cA;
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

// ================= Abyssal Underwater Sonar Environment (Depth Contours + Marine Snow) =================
export function buildAbyssEnvironment(scene, U, rng) {
  // 1. Deep midnight-zone water dome (#010306 nadir -> subtle #040D1A overhead scatter)
  const domeU = {
    waterA: { value: 1.0 },
  };
  const domeGeo = new THREE.SphereGeometry(400, 32, 20);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: domeU,
    vertexShader: /* glsl */`
      varying vec3 vd;
      void main() {
        vd = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position.z = gl_Position.w;
      }
    `,
    fragmentShader: /* glsl */`
      uniform float waterA;
      varying vec3 vd;
      void main() {
        vec3 d = normalize(vd);
        // Deep abyssal black-blue at nadir, subtle cold surface scatter far overhead
        vec3 nadir = vec3(0.004, 0.010, 0.022);
        vec3 mid = vec3(0.006, 0.016, 0.036);
        vec3 top = vec3(0.014, 0.036, 0.072);
        vec3 col = mix(nadir, mid, smoothstep(-0.6, 0.15, d.y));
        col = mix(col, top, pow(max(d.y, 0.0), 2.2));
        gl_FragColor = vec4(col * waterA, 1.0);
      }
    `,
  });
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.renderOrder = -2;
  dome.frustumCulled = false;
  scene.add(dome);

  // 2. Bathymetric sonar contour deck below Titan (range rings + scrolling depth strata)
  const deckGeo = new THREE.PlaneGeometry(140, 140, 90, 90);
  deckGeo.rotateX(-Math.PI / 2);
  const p = deckGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const r = Math.hypot(x, z);
    const h = Math.sin(x * 0.16) * Math.cos(z * 0.15) * 0.75 + Math.sin(x * 0.06 - z * 0.08) * 1.1 + 0.012 * r * r * 0.08;
    p.setY(i, h);
  }
  deckGeo.computeVertexNormals();

  const deckU = {
    ...U,
    scrollZ: { value: 0.0 },
    deckA: { value: 1.0 },
  };
  const deckMat = new THREE.ShaderMaterial({
    uniforms: deckU,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      varying vec3 wp;
      varying vec3 lp;
      void main() {
        lp = position;
        vec4 w = modelMatrix * vec4(position, 1.0);
        wp = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: SCAN_GLSL + LINE_AA + /* glsl */`
      uniform float scrollZ;
      uniform float deckA;
      varying vec3 wp;
      varying vec3 lp;
      void main() {
        float dist = length(wp - camPos);
        float cfade = 1.0 - smoothstep(0.22, 0.85, fwidth(lp.y / 0.35));
        float cont = lineAA(lp.y / 0.35, 0.90) * cfade;

        float gz = lp.z + scrollZ;
        float grid = lineAA(lp.x / 3.5, 0.55) + lineAA(gz / 3.5, 0.55);
        grid *= (1.0 - smoothstep(0.10, 0.55, fwidth(lp.x / 3.5) + fwidth(gz / 3.5))) * 0.28;

        float rr = length(wp.xz);
        float ring = lineAA(rr / 2.8, 0.95) * (1.0 - smoothstep(0.08, 0.50, fwidth(rr / 2.8)));

        float pg = pingF(vec3(wp.x, pingOrigin.y, wp.z), 0.75);
        float pt = pingTrail(vec3(wp.x, pingOrigin.y, wp.z));

        float fade = exp(-length(wp.xz) / 26.0) * smoothstep(42.0, 8.0, length(wp.xz));
        vec3 col = SONAR * cont * (0.28 + pg * 0.85 + pt * 0.45);
        col += SONAR * grid * (0.12 + pg * 0.40);
        col += ECHO * ring * (0.24 + pg * 0.95 + pt * 0.50);
        col *= fade * deckA;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.position.set(0, -5.2, 0);
  scene.add(deckMesh);

  // 3. Rising Horizontal Depth-Strata Sonar Rings (visually prove continuous downward descent on Frame 1!)
  const strataPts = [];
  const strataY = [-3.0, -1.5, 0.0, 1.5, 3.0];
  for (const sy of strataY) {
    for (let i = 0; i < 64; i++) {
      const a0 = (i / 64) * Math.PI * 2, a1 = ((i + 1) / 64) * Math.PI * 2;
      const rad = 4.6;
      strataPts.push(
        new THREE.Vector3(Math.cos(a0) * rad, sy, Math.sin(a0) * rad),
        new THREE.Vector3(Math.cos(a1) * rad, sy, Math.sin(a1) * rad)
      );
    }
  }
  const strataU = {
    scrollY: { value: 0.0 },
    strataA: { value: 0.55 },
  };
  const strataMat = new THREE.ShaderMaterial({
    uniforms: strataU,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      uniform float scrollY;
      varying float va;
      void main() {
        vec3 p = position;
        // Wrap vertically over [-3.75, +3.75] rising past descending submersible
        p.y = mod(p.y + scrollY + 3.75, 7.5) - 3.75;
        va = smoothstep(-3.75, -1.5, p.y) * (1.0 - smoothstep(1.5, 3.75, p.y));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform float strataA;
      varying float va;
      void main() {
        gl_FragColor = vec4(vec3(0.42, 0.72, 0.98) * va * strataA * 0.26, 1.0);
      }
    `,
  });
  const strataLines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(strataPts), strataMat);
  strataLines.frustumCulled = false;
  scene.add(strataLines);

  // 4. Drifting Abyssal Marine-Snow & Sonar Return Particles (>= 1.8 px, scrolling UPWARD past descending Titan)
  const R = rng(3346);
  const np = 950;
  const pPos = new Float32Array(np * 3);
  const pMag = new Float32Array(np);
  for (let i = 0; i < np; i++) {
    pPos.set([(R() - 0.5) * 26.0, (R() - 0.5) * 16.0, (R() - 0.5) * 22.0], i * 3);
    pMag[i] = 0.4 + R() * 0.6;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('mag', new THREE.BufferAttribute(pMag, 1));
  const snowU = {
    scrollY: { value: 0.0 },
    snowA: { value: 0.85 },
  };
  const pMat = new THREE.ShaderMaterial({
    uniforms: snowU,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute float mag;
      uniform float scrollY;
      varying float va;
      void main() {
        vec3 p = position;
        p.y = mod(p.y + scrollY * (0.75 + 0.4 * mag) + 8.0, 16.0) - 8.0;
        float dist = length(p - cameraPosition);
        va = smoothstep(1.2, 4.5, dist) * exp(-dist / 18.0) * mag;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = 1.85 + mag * 1.9;
      }
    `,
    fragmentShader: /* glsl */`
      uniform float snowA;
      varying float va;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float r = length(c) * 2.0;
        if (r > 1.0) discard;
        float core = exp(-r * r * 5.0);
        gl_FragColor = vec4(vec3(0.62, 0.84, 1.0) * core * va * snowA * 0.62, 1.0);
      }
    `,
  });
  const snowPts = new THREE.Points(pGeo, pMat);
  snowPts.frustumCulled = false;
  scene.add(snowPts);

  return { dome, domeU, deckMesh, deckU, strataLines, strataU, snowPts, snowU };
}
