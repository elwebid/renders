// Space #1: Broad-daylight Lake Erie (broken clouds, 8-mile visibility, 3-foot choppy waves)
//   + 45-foot Prestige 450 Flybridge yacht slicing at 25 mph (with 6 wireframe motion-echo ghosts)
//   + 16-foot NOAA GLERL SeaTrac SP-48 solar USV (1-ft freeboard) hidden in a 3-foot wave trough
//   + Analytic Gerstner-sum wave height shared verbatim between GLSL vertex shader and JS buoyancy
import * as THREE from 'three';
import { SCAN_GLSL, LINE_AA, radarSurfMat, radarLineMat, ghostMat, addEdges, solarPanelMat } from './shaders.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// Deterministic multi-directional wave height (~3 ft / 0.92 m crest-to-trough, rolling from west/+X/-Z)
export function waveH(x, z, t) {
  let h = 0.0;
  h += 0.27 * Math.sin(x * 0.44 + z * 0.19 - t * 2.15);
  h += 0.19 * Math.sin(x * 0.24 - z * 0.52 - t * 1.65 + 1.1);
  h += 0.13 * Math.sin(-x * 0.68 + z * 0.36 - t * 2.60 + 2.4);
  h += 0.07 * Math.sin(x * 1.18 + z * 0.92 - t * 3.10 + 0.5);
  h += 0.045 * Math.sin(x * 1.95 - z * 1.45 - t * 3.80 + 3.2);
  return h;
}

// Compute wave surface height and slope for realistic pitching/rolling
export function waveSample(x, z, t) {
  const e = 0.35;
  const h = waveH(x, z, t);
  const hx = (waveH(x + e, z, t) - waveH(x - e, z, t)) / (2 * e);
  const hz = (waveH(x, z + e, t) - waveH(x, z - e, t)) / (2 * e);
  return { h, hx, hz };
}

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Build flared planing hull cross-section Loft geometry for Prestige 450 (length along +Z = bow, -Z = stern)
function buildYachtHullGeo() {
  // Stations from stern (-6.85) to bow (+6.85), total 13.7 m (45 ft)
  const stations = [
    // z, halfBeamDeck, halfBeamWater, yKeel, yChine, yDeck
    [-6.85, 2.02, 1.88, -0.58, 0.05, 1.38],
    [-4.80, 2.12, 1.98, -0.64, 0.06, 1.44],
    [-2.20, 2.16, 2.02, -0.68, 0.08, 1.54],
    [ 0.40, 2.14, 1.96, -0.70, 0.14, 1.66],
    [ 2.80, 1.96, 1.62, -0.66, 0.24, 1.78],
    [ 4.65, 1.42, 0.98, -0.52, 0.38, 1.90],
    [ 5.95, 0.72, 0.38, -0.25, 0.56, 2.02],
    [ 6.85, 0.06, 0.02,  0.22, 0.90, 2.12],
  ];
  // Ring profile per station: 9 points starboard deck -> starboard chine -> keel -> port chine -> port deck
  const ringPts = s => {
    const [z, hd, hw, yk, yc, yd] = s;
    return [
      [ hd, yd, z],
      [ hd * 1.01, (yd + yc) * 0.52, z],
      [ hw, yc, z],
      [ hw * 0.52, (yc + yk) * 0.55, z],
      [ 0.0, yk, z],
      [-hw * 0.52, (yc + yk) * 0.55, z],
      [-hw, yc, z],
      [-hd * 1.01, (yd + yc) * 0.52, z],
      [-hd, yd, z],
    ];
  };
  const rings = stations.map(ringPts);
  const cols = rings[0].length;
  const pos = [], uvs = [], idx = [];
  for (let i = 0; i < rings.length; i++) {
    const v = i / (rings.length - 1);
    for (let j = 0; j < cols; j++) {
      const p = rings[i][j];
      pos.push(p[0], p[1], p[2]);
      uvs.push(j / (cols - 1), v);
    }
  }
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j;
      const b = a + 1;
      const c = (i + 1) * cols + j;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  // Cap stern
  const sternCenter = pos.length / 3;
  pos.push(0, 0.45, -6.85); uvs.push(0.5, 0.5);
  for (let j = 0; j < cols - 1; j++) idx.push(sternCenter, j, j + 1);
  // Deck cap across gunwales
  for (let i = 0; i < rings.length - 1; i++) {
    const a = i * cols, b = i * cols + (cols - 1);
    const c = (i + 1) * cols, d = (i + 1) * cols + (cols - 1);
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Build 15.9 ft × 4.6 ft SeaTrac SP-48 USV hull (pointed bow +Z, flat transom -Z, ~0.35 m freeboard)
function buildUSVHullGeo() {
  const stations = [
    [-2.40, 0.68, 0.58, -0.32, 0.00, 0.34],
    [-1.40, 0.72, 0.62, -0.36, 0.00, 0.35],
    [ 0.00, 0.73, 0.62, -0.38, 0.02, 0.36],
    [ 1.25, 0.60, 0.46, -0.33, 0.04, 0.37],
    [ 2.05, 0.30, 0.18, -0.20, 0.08, 0.39],
    [ 2.42, 0.03, 0.01,  0.02, 0.16, 0.40],
  ];
  const ringPts = s => {
    const [z, hd, hw, yk, yc, yd] = s;
    return [
      [ hd, yd, z], [ hw, yc, z], [0, yk, z], [-hw, yc, z], [-hd, yd, z],
    ];
  };
  const rings = stations.map(ringPts);
  const cols = rings[0].length;
  const pos = [], uvs = [], idx = [];
  for (let i = 0; i < rings.length; i++) {
    for (let j = 0; j < cols; j++) {
      const p = rings[i][j];
      pos.push(p[0], p[1], p[2]);
      uvs.push(j / (cols - 1), i / (rings.length - 1));
    }
  }
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j, b = a + 1, c = (i + 1) * cols + j, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const da = i * cols, db = i * cols + (cols - 1);
    const dc = (i + 1) * cols, dd = (i + 1) * cols + (cols - 1);
    idx.push(da, db, dc, db, dd, dc);
  }
  const sc = pos.length / 3;
  pos.push(0, 0.05, -2.40); uvs.push(0.5, 0.5);
  for (let j = 0; j < cols - 1; j++) idx.push(sc, j, j + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function buildLakeSpace(U) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x28323e);

  // ================= 1. Broad Late-Afternoon Broken-Cloud Sky Dome (DAYLIGHT, never night!) =================
  const skyU = {
    time: U.time,
    DAYA: U.DAYA,
    sunDir: { value: new THREE.Vector3(-0.78, 0.24, 0.56).normalize() },
  };
  const skyGeo = new THREE.SphereGeometry(480, 48, 28);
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
      uniform float time;
      uniform float DAYA;
      uniform vec3 sunDir;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float s = 0.0, a = 0.5;
        for (int i = 0; i < 5; i++) { s += a * n(p); p *= 2.04; a *= 0.5; }
        return s;
      }
      void main() {
        vec3 d = normalize(vd);
        float y = max(d.y, 0.005);
        // Broken-cloud broad Lake Erie late-afternoon sky (1h 27m pre-sunset, lifted grey-blue daylight)
        vec3 zenith = vec3(0.15, 0.21, 0.29);
        vec3 mid = vec3(0.28, 0.35, 0.43);
        vec3 horiz = vec3(0.46, 0.50, 0.55);
        vec3 col = mix(horiz, mid, smoothstep(0.0, 0.28, y));
        col = mix(col, zenith, smoothstep(0.22, 0.85, y));

        // Layered rolling broken clouds moving with 18-kt west wind
        vec2 uv = d.xz / (y + 0.16) * 0.62 + vec2(-time * 0.028, time * 0.006);
        float c1 = fbm(uv * 1.15);
        float c2 = fbm(uv * 2.8 + vec2(4.2, -1.7) - time * 0.014);
        float cloud = smoothstep(0.32, 0.78, c1 * 0.72 + c2 * 0.32);
        vec3 cDark = vec3(0.21, 0.25, 0.30);
        vec3 cBright = vec3(0.56, 0.60, 0.64);
        float sunGlow = pow(max(dot(d, sunDir), 0.0), 8.0);
        float sunCore = pow(max(dot(d, sunDir), 0.0), 90.0);
        vec3 cloudCol = mix(cDark, cBright, smoothstep(0.18, 0.85, 1.0 - c1 * 0.65 + sunGlow * 0.45));
        col = mix(col, cloudCol, cloud * smoothstep(0.0, 0.14, d.y + 0.02) * 0.88);

        // Low western sun scatter (7:12 PM EDT, 8 mi visibility haze)
        col += vec3(0.95, 0.78, 0.56) * (sunGlow * 0.16 + sunCore * 0.40);
        // Atmospheric horizon mist band (distinct 8-mile visibility boundary)
        col = mix(col, vec3(0.36, 0.41, 0.47), exp(-abs(d.y) * 9.5) * 0.62);
        gl_FragColor = vec4(col * mix(0.08, 1.0, DAYA), 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.frustumCulled = false;
  sky.renderOrder = -2;
  scene.add(sky);

  // ================= 2. Choppy 3-Foot Lake Erie Water Mesh (contours + range rings + yacht wake) =================
  const waterGeo = new THREE.PlaneGeometry(340, 340, 160, 160);
  waterGeo.rotateX(-Math.PI / 2);
  const waterU = {
    ...U,
    yachtPos: { value: new THREE.Vector3(-12, 0, -4) },
    yachtDir: { value: new THREE.Vector2(0.86, 0.51).normalize() },
    wakeA: { value: 1.0 },
    sunDir: skyU.sunDir,
  };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterU,
    vertexShader: /* glsl */`
      uniform float time;
      varying vec3 wp;
      varying vec3 nrm;
      varying float wh;
      float waveH(float x, float z, float t) {
        float h = 0.0;
        h += 0.27 * sin(x * 0.44 + z * 0.19 - t * 2.15);
        h += 0.19 * sin(x * 0.24 - z * 0.52 - t * 1.65 + 1.1);
        h += 0.13 * sin(-x * 0.68 + z * 0.36 - t * 2.60 + 2.4);
        h += 0.07 * sin(x * 1.18 + z * 0.92 - t * 3.10 + 0.5);
        h += 0.045 * sin(x * 1.95 - z * 1.45 - t * 3.80 + 3.2);
        return h;
      }
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        float h = waveH(w.x, w.z, time);
        float e = 0.35;
        float hx = (waveH(w.x + e, w.z, time) - waveH(w.x - e, w.z, time)) / (2.0 * e);
        float hz = (waveH(w.x, w.z + e, time) - waveH(w.x, w.z - e, time)) / (2.0 * e);
        w.y = h;
        wp = w.xyz;
        wh = h;
        nrm = normalize(vec3(-hx, 1.0, -hz));
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: SCAN_GLSL + LINE_AA + /* glsl */`
      varying vec3 wp;
      varying vec3 nrm;
      varying float wh;
      uniform vec3 yachtPos;
      uniform vec2 yachtDir;
      uniform float wakeA;
      uniform vec3 sunDir;
      void main() {
        vec3 n = normalize(nrm);
        vec3 V = normalize(camPos - wp);
        float dist = length(wp - camPos);
        float fres = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 3.6);
        float lam = clamp(dot(n, sunDir), 0.0, 1.0);
        vec3 H = normalize(sunDir + V);
        float spec = pow(max(dot(n, H), 0.0), 64.0);

        // Choppy Lake Erie green-slate water in broad daylight
        vec3 troughCol = vec3(0.032, 0.068, 0.088);
        vec3 bodyCol   = vec3(0.062, 0.118, 0.145);
        vec3 skyRefl   = vec3(0.32, 0.38, 0.44);
        vec3 col = mix(troughCol, bodyCol, smoothstep(-0.35, 0.35, wh) * (0.55 + 0.45 * lam));
        col = mix(col, skyRefl, fres * 0.62);
        col += vec3(0.98, 0.86, 0.68) * spec * 0.65;

        // Choppy wind-driven whitecap crest foam (smooth fBM noise, zero checkerboard!)
        float crest = smoothstep(0.24, 0.56, wh);
        vec2 fp = wp.xz * 0.65 + vec2(-time * 0.32, time * 0.14);
        float fn = 0.0;
        fn += 0.50 * (0.5 + 0.5 * sin(fp.x * 1.9 + sin(fp.y * 1.7 + 0.4) * 1.8));
        fn += 0.30 * (0.5 + 0.5 * cos(fp.x * 3.7 - fp.y * 2.9 + sin(fp.x * 2.3) * 1.4));
        fn += 0.20 * (0.5 + 0.5 * sin(fp.x * 6.8 + fp.y * 7.4 - time * 1.2));
        float foam = crest * smoothstep(0.50, 0.86, fn) * 0.55;
        col = mix(col, vec3(0.76, 0.83, 0.89), foam);

        // Yacht V-wake & prop rooster-tail foam (clearly reads 25 mph speed on Frame 1!)
        vec2 rel = wp.xz - yachtPos.xz;
        float along = -dot(rel, yachtDir);  // positive behind yacht
        vec2 sideV = vec2(-yachtDir.y, yachtDir.x);
        float across = abs(dot(rel, sideV));
        if (along > -6.5 && along < 38.0) {
          float spread = 1.65 + max(0.0, along + 4.5) * 0.30;
          float bowSplash = exp(-pow((along + 4.8) / 2.6, 2.0)) * exp(-pow((across - 1.55) / 1.05, 2.0));
          float vArm = exp(-pow((across - spread) / (0.72 + max(0.0, along) * 0.05), 2.0));
          float centerChurn = exp(-pow(across / (1.95 + max(0.0, along) * 0.055), 2.0)) * smoothstep(-4.2, 2.0, along);
          float wLen = smoothstep(-6.2, -3.2, along) * exp(-max(0.0, along) / 20.0);
          float wNoise = 0.55 + 0.45 * fn;
          float wk = clamp((bowSplash * 1.45 + vArm * 1.05 + centerChurn * 0.90) * wLen * wNoise, 0.0, 1.0) * wakeA;
          col = mix(col, vec3(0.88, 0.93, 0.96), wk * 0.86);
        }

        // Radar Sweep Documentary echo geometry (subtle contours + range rings around USV + scan front!)
        float d = scanD(wp);
        float db = beamD(wp);
        float fw = max(fwidth(dot(wp.xz, D)), 0.02);
        float beam = beamF(db, max(0.45, fw * 1.2)) * BI;
        float glow = glowF(d, 26.0);
        float cfade = 1.0 - smoothstep(0.28, 0.95, fwidth(wh / 0.22));
        float cont = lineAA(wh / 0.22, 0.78) * cfade;
        float rr = length(wp.xz - pingOrigin.xz);
        float ring = lineAA(rr / 6.0, 0.92) * (1.0 - smoothstep(0.08, 0.55, fwidth(rr / 6.0))) * smoothstep(32.0, 2.0, rr);
        float pg = pingF(wp, max(1.1, fw * 2.5));
        float pt = pingTrail(wp);

        col += ECHO * cont * (0.09 + beam * 0.38 + glow * 0.16 + pg * 0.45);
        col += WARM * ring * (0.20 + pg * 0.95 + pt * 0.28);
        col += ECHO * beam * 0.55 + vec3(1.0) * beam * 0.22;
        col += WARM * pg * 0.55;

        // 8-mile visibility atmospheric horizon blend
        float fog = 1.0 - exp(-dist / 135.0);
        col = mix(col, vec3(0.32, 0.37, 0.43), fog * 0.88);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.frustumCulled = false;
  scene.add(water);

  // ================= 3. 45-Foot Prestige 450 Flybridge Yacht =================
  const yacht = new THREE.Group();
  const hullWhite = radarSurfMat(U, { baseColor: [0.88, 0.89, 0.87], dayGain: 0.92, rimGain: 0.52, spec: 0.42, shin: 36 });
  const hullDark  = radarSurfMat(U, { baseColor: [0.09, 0.12, 0.15], dayGain: 0.65, rimGain: 0.45, spec: 0.35, shin: 40 });
  const glassMat  = radarSurfMat(U, { baseColor: [0.06, 0.13, 0.20], dayGain: 0.72, rimGain: 0.82, spec: 0.95, shin: 85, metalness: 0.5 });
  const teakMat   = radarSurfMat(U, { baseColor: [0.44, 0.32, 0.20], dayGain: 0.82, rimGain: 0.32, spec: 0.15, shin: 18 });
  const steelMat  = radarSurfMat(U, { baseColor: [0.76, 0.80, 0.84], dayGain: 0.90, rimGain: 0.75, spec: 0.85, shin: 70, metalness: 0.8 });
  const yLine = radarLineMat(U, 0.68);
  const ghostGeos = [];

  const yPart = (geo, mat, x, y, z, { rx = 0, ry = 0, rz = 0, edge = true, ghost = true } = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    yacht.add(m);
    if (edge) addEdges(m, yLine, 26);
    if (ghost) ghostGeos.push({ geo, x, y, z, rx, ry, rz });
    return m;
  };

  // Main flared hull + flush teak swim platform (clean silhouette without protruding black boxes)
  const hullGeo = buildYachtHullGeo();
  yPart(hullGeo, hullWhite, 0, 0, 0, { edge: true, ghost: true });
  yPart(new THREE.BoxGeometry(3.75, 0.18, 1.38), teakMat, 0, 0.36, -7.45, { ghost: true }); // stern swim platform
  // Flush recessed dark hull windows nestled tightly inside hull beam width
  for (const s of [-1, 1]) {
    yPart(new THREE.BoxGeometry(0.08, 0.42, 2.75), glassMat, s * 2.02, 1.02, -0.35, { ry: s * 0.02, edge: false, ghost: false });
    yPart(new THREE.BoxGeometry(0.08, 0.34, 1.25), glassMat, s * 1.88, 1.12, 2.15, { ry: s * 0.10, edge: false, ghost: false });
  }
  // Thin waterline accent strip following straight mid-to-aft hull sides (never poking bow flare!)
  for (const s of [-1, 1]) {
    yPart(new THREE.BoxGeometry(0.05, 0.12, 5.4), hullDark, s * 2.02, 0.28, -3.45, { edge: false, ghost: false });
  }
  // Aft cockpit side buttresses
  for (const s of [-1, 1]) {
    yPart(new THREE.BoxGeometry(0.28, 1.25, 2.6), hullWhite, s * 1.92, 2.05, -5.0, { rx: -0.05 });
  }
  // Main deck saloon cabin & wraparound tinted windows
  yPart(new THREE.BoxGeometry(3.62, 1.25, 6.20), glassMat, 0, 2.15, -1.35, { edge: true });
  yPart(new THREE.BoxGeometry(3.78, 0.22, 6.80), hullWhite, 0, 2.86, -1.55); // cabin roof / flybridge floor
  // Sloped forward windshield
  yPart(new THREE.BoxGeometry(3.46, 1.28, 0.18), glassMat, 0, 2.12, 2.05, { rx: -0.58 });
  // Cabin side mullions
  for (const s of [-1, 1]) {
    for (const zM of [-4.2, -1.8, 0.4]) {
      yPart(new THREE.BoxGeometry(0.18, 1.28, 0.28), hullWhite, s * 1.80, 2.16, zM, { edge: false, ghost: false });
    }
  }
  // Flybridge deck superstructure + helm console + windscreen + aft radar arch + hinged radar dome
  yPart(new THREE.BoxGeometry(2.75, 0.46, 3.85), hullWhite, 0, 3.16, -1.65);
  yPart(new THREE.BoxGeometry(2.60, 0.56, 0.14), glassMat, 0, 3.55, 0.12, { rx: -0.45, ghost: false });
  yPart(new THREE.BoxGeometry(1.15, 0.52, 0.85), hullWhite, 0.35, 3.50, -0.85, { ghost: false });
  // Radar arch angled aft + hinged dome (per NTSB MIR-26-32 p. 11!)
  for (const s of [-1, 1]) {
    yPart(new THREE.BoxGeometry(0.24, 1.48, 0.65), hullWhite, s * 1.38, 3.80, -3.35, { rx: -0.32 });
  }
  yPart(new THREE.BoxGeometry(2.96, 0.22, 0.58), hullWhite, 0, 4.46, -3.60);
  // Hinged radar dome tilted back slightly
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.22, 16), hullWhite);
  dome.position.set(0, 4.62, -3.62);
  dome.rotation.x = -0.78;
  yacht.add(dome);
  // Bow pulpit stainless safety rails
  const railPts = [];
  for (const s of [-1, 1]) {
    railPts.push(V3(s * 1.75, 2.38, 2.3), V3(s * 1.10, 2.52, 5.1), V3(s * 0.22, 2.62, 6.75));
    railPts.push(V3(s * 1.10, 1.92, 5.1), V3(s * 1.10, 2.52, 5.1));
    railPts.push(V3(s * 0.22, 2.08, 6.75), V3(s * 0.22, 2.62, 6.75));
  }
  railPts.push(V3(-0.22, 2.62, 6.75), V3(0.22, 2.62, 6.75));
  yacht.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(railPts), radarLineMat(U, 1.15)));
  // Twin Volvo Penta IPS pods under stern hull
  for (const s of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.58, 0.92), hullDark);
    pod.position.set(s * 1.05, -0.72, -5.15);
    yacht.add(pod);
  }
  // Slightly trim nose-up at 25 mph planing attitude inside holder
  const yachtHolder = new THREE.Group();
  yachtHolder.add(yacht);
  scene.add(yachtHolder);

  // Merge ghost wireframe edges for the 6 collision motion-echo after-images
  const YACHT_GHOSTS = [];
  const mergedGhostPos = [];
  const tmpM = new THREE.Matrix4();
  const tmpE = new THREE.Euler();
  const tmpQ = new THREE.Quaternion();
  const tmpV = new THREE.Vector3();
  for (const item of ghostGeos) {
    const eg = new THREE.EdgesGeometry(item.geo, 26);
    const pa = eg.attributes.position;
    tmpE.set(item.rx, item.ry, item.rz);
    tmpQ.setFromEuler(tmpE);
    tmpM.compose(V3(item.x, item.y, item.z), tmpQ, V3(1, 1, 1));
    for (let i = 0; i < pa.count; i++) {
      tmpV.set(pa.getX(i), pa.getY(i), pa.getZ(i)).applyMatrix4(tmpM);
      mergedGhostPos.push(tmpV.x, tmpV.y, tmpV.z);
    }
  }
  const ghostGeo = new THREE.BufferGeometry();
  ghostGeo.setAttribute('position', new THREE.Float32BufferAttribute(mergedGhostPos, 3));
  for (let i = 0; i < 6; i++) {
    const gm = ghostMat(i < 2 ? [1.0, 0.52, 0.42] : [0.70, 0.86, 1.0]);
    const gl = new THREE.LineSegments(ghostGeo, gm);
    gl.visible = false;
    gl.frustumCulled = false;
    scene.add(gl);
    YACHT_GHOSTS.push(gl);
  }

  // ================= 4. 16-Foot NOAA GLERL SeaTrac SP-48 Solar USV =================
  const usv = new THREE.Group();
  const usvYellow = radarSurfMat(U, {
    baseColor: [0.94, 0.74, 0.14], dayGain: 0.96, rimGain: 0.92, rimColor: [0.95, 0.77, 0.55], spec: 0.38, shin: 30,
  });
  const usvTrim = radarSurfMat(U, { baseColor: [0.10, 0.11, 0.12], dayGain: 0.55, rimGain: 0.45 });
  const pvMat = solarPanelMat(U);
  const usvLine = radarLineMat(U, 1.1, 'WARM', true);

  const usvHullGeo = buildUSVHullGeo();
  const usvHullMesh = new THREE.Mesh(usvHullGeo, usvYellow);
  usv.add(usvHullMesh);
  addEdges(usvHullMesh, usvLine, 24);
  // Black rub rail band
  const rubRail = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.055, 3.8), usvTrim);
  rubRail.position.set(0, 0.33, -0.35);
  usv.add(rubRail);

  // 4 photovoltaic solar panel arrays (twin columns × 2 rows)
  for (const sx of [-0.36, 0.36]) {
    for (const sz of [-1.45, -0.02]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.24), pvMat);
      p.rotation.x = -Math.PI / 2;
      p.position.set(sx, 0.40, sz);
      usv.add(p);
    }
  }
  // Forward mast (26 in / 0.66 m) + cross-arm + twin white antennas + fluttering yellow flag
  const fwdMast = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, 0.72, 10), steelMat);
  fwdMast.position.set(0, 0.72, 1.32);
  usv.add(fwdMast);
  const cross = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.032, 0.04), steelMat);
  cross.position.set(0, 0.94, 1.32);
  usv.add(cross);
  for (const sx of [-0.26, 0.26]) {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.68, 8), hullWhite);
    ant.position.set(sx, 1.15, 1.32);
    usv.add(ant);
  }
  // Yellow triangular visibility flag fluttering in west wind
  const flagGeo = new THREE.PlaneGeometry(0.46, 0.32, 6, 2);
  flagGeo.translate(0.23, 0, 0);
  const flagMat = radarSurfMat(U, {
    baseColor: [0.99, 0.84, 0.14], dayGain: 1.05, rimGain: 0.95, rimColor: [0.98, 0.82, 0.46], side: THREE.DoubleSide,
  });
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(0.02, 0.76, 1.30);
  flagMesh.rotation.y = Math.PI * 0.45;
  usv.add(flagMesh);
  const flagBasePos = flagGeo.attributes.position.array.slice();

  // Aft 3-ft (0.91 m) mast with white all-around light + GPS mushroom sensor
  const aftMast = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.96, 8), steelMat);
  aftMast.position.set(-0.24, 0.85, -2.02);
  usv.add(aftMast);
  const aftLight = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.08, 12), hullWhite);
  aftLight.position.set(-0.24, 1.34, -2.02);
  usv.add(aftLight);
  const gpsMast = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 8), steelMat);
  gpsMast.position.set(0.18, 0.56, -1.96);
  usv.add(gpsMast);
  const gpsCap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.05, 10), hullDark);
  gpsCap.position.set(0.18, 0.75, -1.96);
  usv.add(gpsCap);

  scene.add(usv);

  // ================= 5. Wind-Driven Spray Streaks (18-kt west wind) =================
  const R = rng(20240810);
  const ns = 320;
  const spPos = new Float32Array(ns * 2 * 3);
  const spEnd = new Float32Array(ns * 2);
  for (let i = 0; i < ns; i++) {
    const x = (R() - 0.5) * 65, y = 0.2 + R() * 8.0, z = (R() - 0.5) * 65;
    for (let e = 0; e < 2; e++) {
      spPos.set([x, y, z], (i * 2 + e) * 3);
      spEnd[i * 2 + e] = e;
    }
  }
  const spGeo = new THREE.BufferGeometry();
  spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  spGeo.setAttribute('endp', new THREE.BufferAttribute(spEnd, 1));
  const spU = { time: U.time, alpha: { value: 0.22 } };
  const spMat = new THREE.ShaderMaterial({
    uniforms: spU,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute float endp;
      uniform float time;
      varying float va;
      void main() {
        vec3 p = position;
        p.x = mod(p.x + time * 11.0 + 32.5, 65.0) - 32.5;
        p.y = mod(p.y - time * 1.4 + 8.0, 8.0) + 0.15;
        p.x -= endp * 0.75;
        p.y += endp * 0.12;
        va = (1.0 - endp * 0.7) * smoothstep(0.15, 1.0, p.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `uniform float alpha; varying float va; void main() { gl_FragColor = vec4(vec3(0.76, 0.84, 0.92) * va * alpha, 1.0); }`,
  });
  const spray = new THREE.LineSegments(spGeo, spMat);
  spray.frustumCulled = false;
  scene.add(spray);

  // Update vessels, flag flutter, wave placement & motion echoes for time t
  function update({
    t,
    yachtX = 0, yachtZ = 0, yachtYaw = 0.45, yachtRoll = 0, yachtPitch = -0.055, yachtVisible = true,
    usvX = 11.0, usvZ = 5.0, usvYaw = -0.85, usvVisible = true, usvSink = 0.0,
    echoIntensity = 0.0,
    wakeA = 1.0,
  }) {
    // Sample bow, center & stern so yacht hugs the 3-ft waves realistically without floating!
    const sinY = Math.sin(yachtYaw), cosY = Math.cos(yachtYaw);
    const wyC = waveSample(yachtX, yachtZ, t);
    const wyB = waveSample(yachtX + sinY * 4.8, yachtZ + cosY * 4.8, t);
    const wyS = waveSample(yachtX - sinY * 4.8, yachtZ - cosY * 4.8, t);
    const avgY = (wyC.h * 0.4 + wyB.h * 0.3 + wyS.h * 0.3) - 0.16;
    const wavePitch = Math.atan2(wyB.h - wyS.h, 9.6) * 0.55;
    const wu = waveSample(usvX, usvZ, t);

    yachtHolder.visible = yachtVisible;
    yachtHolder.position.set(yachtX, avgY, yachtZ);
    yachtHolder.rotation.order = 'YXZ';
    yachtHolder.rotation.set(
      yachtPitch - wavePitch,
      yachtYaw,
      yachtRoll + wyC.hx * 0.22 * cosY - wyC.hz * 0.22 * sinY
    );
    yachtHolder.updateMatrixWorld(true);

    // Update wake shader uniforms
    waterU.yachtPos.value.set(yachtX, 0, yachtZ);
    waterU.yachtDir.value.set(sinY, cosY).normalize();
    waterU.wakeA.value = wakeA;

    // Position SeaTrac USV cleanly inside wave trough (freeboard ~1 ft visible above chop)
    usv.visible = usvVisible;
    usv.position.set(usvX, wu.h + 0.03 - usvSink, usvZ);
    usv.rotation.order = 'YXZ';
    usv.rotation.set(wu.hz * 0.50, usvYaw, -wu.hx * 0.50);
    usv.updateMatrixWorld(true);

    // Animate yellow flag flutter deterministically in t
    const fa = flagGeo.attributes.position;
    for (let i = 0; i < fa.count; i++) {
      const bx = flagBasePos[i * 3], by = flagBasePos[i * 3 + 1];
      const uFrac = bx / 0.46;
      const flutter = Math.sin(t * 15.0 - uFrac * 6.5) * 0.055 * uFrac;
      fa.setZ(i, flutter);
      fa.setY(i, by - 0.03 * uFrac * uFrac);
    }
    fa.needsUpdate = true;

    // Motion-echo wireframe ghosts (active during violent heel on impact!)
    for (let i = 0; i < YACHT_GHOSTS.length; i++) {
      const gh = YACHT_GHOSTS[i];
      const a = echoIntensity * 0.34 * Math.pow(0.70, i);
      gh.visible = a > 0.008;
      if (gh.visible) {
        const lag = (i + 1) * 0.085;
        gh.material.uniforms.gA.value = a;
        const backX = Math.sin(yachtYaw) * (-lag * 10.5);
        const backZ = Math.cos(yachtYaw) * (-lag * 10.5);
        const wBack = waveSample(yachtX + backX, yachtZ + backZ, t - lag);
        gh.position.set(yachtX + backX, wBack.h + 0.08, yachtZ + backZ);
        gh.rotation.order = 'YXZ';
        gh.rotation.set(yachtPitch, yachtYaw, yachtRoll * Math.max(0.0, 1.0 - lag * 2.2));
      }
    }

    const yachtBowWorld = V3(0, 1.9, 6.2).applyMatrix4(yachtHolder.matrixWorld);
    const yachtRoofWorld = V3(0, 3.85, -1.5).applyMatrix4(yachtHolder.matrixWorld);
    const yachtPodWorld = V3(1.15, -0.35, -5.0).applyMatrix4(yachtHolder.matrixWorld);
    const usvTopWorld = V3(0, 0.36, -0.2).applyMatrix4(usv.matrixWorld);
    const usvCenterWorld = V3(0, 0.25, 0.0).applyMatrix4(usv.matrixWorld);

    return { yachtBowWorld, yachtRoofWorld, yachtPodWorld, usvTopWorld, usvCenterWorld };
  }

  return { scene, waterU, skyU, yachtHolder, usv, update };
}
