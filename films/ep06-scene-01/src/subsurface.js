// Space #2: Underwater 16-ft Lake Erie sonar inspection under the Prestige 450 aft hull
// Shows twin Volvo Penta IPS 600 forward-facing counter-rotating propeller pods:
//   - Port pod: slowly turning
//   - Starboard pod: dead-stopped with jagged 2-ft square solar panel & split yellow USV fiberglass wedged deep inside!
import * as THREE from 'three';
import { SCAN_GLSL, LINE_AA, radarSurfMat, radarLineMat, addEdges, solarPanelMat } from './shaders.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makePropeller(blades, radius, pitchDir, mat) {
  const g = new THREE.Group();
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.28, 16), mat);
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  // Hydrofoil swept curved propeller blades
  const shape = new THREE.Shape();
  shape.moveTo(-0.04, 0.05);
  shape.quadraticCurveTo(-0.19, radius * 0.55, -0.07, radius * 0.96);
  shape.quadraticCurveTo(0.11, radius * 1.04, 0.17, radius * 0.62);
  shape.quadraticCurveTo(0.14, radius * 0.22, 0.04, 0.05);
  shape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.022, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 });
  bladeGeo.translate(0, 0, -0.011);
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2;
    const holder = new THREE.Group();
    holder.rotation.z = -a;
    const blade = new THREE.Mesh(bladeGeo, mat);
    blade.rotation.y = pitchDir * 0.52;
    holder.add(blade);
    g.add(holder);
  }
  return g;
}

export function buildSubsurfaceSpace(U) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040f17);

  // Murky freshwater teal-slate dome (backlit slightly from lake surface above)
  const domeGeo = new THREE.SphereGeometry(85, 32, 20);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 vd; void main() { vd = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }`,
    fragmentShader: /* glsl */`
      varying vec3 vd;
      void main() {
        vec3 nadir = vec3(0.012, 0.032, 0.048);
        vec3 mid   = vec3(0.025, 0.072, 0.098);
        vec3 surf  = vec3(0.095, 0.195, 0.235);
        vec3 c = mix(nadir, mid, smoothstep(-0.6, 0.1, vd.y));
        c = mix(c, surf, pow(max(vd.y, 0.0), 1.6));
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  });
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.frustumCulled = false;
  dome.renderOrder = -2;
  scene.add(dome);

  // Backlit undulating water ceiling overhead (proves shallow 16-ft depth!)
  const ceilGeo = new THREE.PlaneGeometry(52, 52, 48, 48);
  ceilGeo.rotateX(Math.PI / 2);
  const ceilMat = new THREE.ShaderMaterial({
    uniforms: U,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      uniform float time;
      varying vec3 wp;
      void main() {
        vec3 p = position;
        p.y += 0.22 * sin(p.x * 0.55 - time * 1.9) + 0.14 * cos(p.z * 0.62 - time * 1.5);
        vec4 w = modelMatrix * vec4(p, 1.0);
        wp = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: SCAN_GLSL + /* glsl */`
      varying vec3 wp;
      void main() {
        float r = length(wp.xz);
        float a = exp(-r / 18.0) * 0.34;
        float caust = pow(0.5 + 0.5 * sin(wp.x * 1.6 + wp.z * 1.3 - time * 2.2), 3.0);
        gl_FragColor = vec4(vec3(0.32, 0.58, 0.68) * (0.45 + 0.85 * caust) * a, 0.65);
      }
    `,
  });
  const ceil = new THREE.Mesh(ceilGeo, ceilMat);
  ceil.position.y = 2.65;
  scene.add(ceil);

  // Seabed sonar contour grid (16-ft Lake Erie floor below pods)
  const bedGeo = new THREE.PlaneGeometry(60, 60, 60, 60);
  bedGeo.rotateX(-Math.PI / 2);
  const bedMat = new THREE.ShaderMaterial({
    uniforms: U,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 wp; void main() { vec4 w = modelMatrix * vec4(position, 1.0); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: SCAN_GLSL + LINE_AA + /* glsl */`
      varying vec3 wp;
      void main() {
        float d = scanD(wp);
        float db = beamD(wp);
        float grid = lineAA(wp.x / 1.5, 0.72) + lineAA(wp.z / 1.5, 0.72);
        grid *= (1.0 - smoothstep(0.12, 0.60, fwidth(wp.x / 1.5) + fwidth(wp.z / 1.5)));
        float rr = length(wp.xz - pingOrigin.xz);
        float ring = lineAA(rr / 1.8, 0.92) * (1.0 - smoothstep(0.08, 0.55, fwidth(rr / 1.8)));
        float pg = pingF(wp, 0.55);
        float pt = pingTrail(wp);
        float fade = exp(-length(wp.xz) / 14.0);
        vec3 col = ECHO * (grid * 0.20 + ring * 0.24 + beamF(db, 0.35) * 0.9 * BI + pg * 0.8 + pt * 0.3);
        col += CORAL * pg * 0.45;
        gl_FragColor = vec4(col * fade, 1.0);
      }
    `,
  });
  const bed = new THREE.Mesh(bedGeo, bedMat);
  bed.position.y = -2.45;
  scene.add(bed);

  // Underside of Prestige 450 aft hull
  const hullBotMat = radarSurfMat(U, { baseColor: [0.16, 0.20, 0.24], dayGain: 0.72, rimGain: 0.85, spec: 0.32, shin: 24 });
  const podMat = radarSurfMat(U, { baseColor: [0.34, 0.38, 0.42], dayGain: 0.85, rimGain: 0.95, spec: 0.55, shin: 44 });
  const propMat = radarSurfMat(U, { baseColor: [0.68, 0.54, 0.34], dayGain: 0.95, rimGain: 0.95, spec: 0.72, shin: 56, metalness: 0.7 });
  const usvMat = radarSurfMat(U, { baseColor: [0.95, 0.75, 0.16], dayGain: 1.0, rimGain: 1.0, rimColor: [0.96, 0.78, 0.54], spec: 0.35 });
  const pvMat = solarPanelMat(U);
  const edgeCold = radarLineMat(U, 0.95, 'ECHO', true);
  const edgeWarm = radarLineMat(U, 1.25, 'WARM', true);

  // Broad underwater aft hull belly extending cleanly across frame (zero shoebox edges)
  const hullSlab = new THREE.Mesh(new THREE.BoxGeometry(22.0, 1.15, 22.0), hullBotMat);
  hullSlab.position.set(0, 1.62, 1.8);
  scene.add(hullSlab);
  // Subtle hull keel spine & chines
  const keelPts = [];
  for (const x of [-2.4, -1.2, 0.0, 1.2, 2.4]) keelPts.push(V3(x, 1.04, -8.5), V3(x, 1.04, 12.0));
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(keelPts), radarLineMat(U, 0.38, 'ECHO', true)));

  // Build twin Volvo Penta IPS 600 forward-facing pods (port at x=-1.15, starboard at x=+1.15)
  const portProps = [], stbdProps = [];
  for (const [side, xOff, list] of [['port', -1.20, portProps], ['stbd', 1.20, stbdProps]]) {
    const pod = new THREE.Group();
    pod.position.set(xOff, 0.62, 0.0);
    // Strut housing + vertical skeg
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.98, 0.92), podMat);
    strut.position.set(0, 0.16, 0);
    pod.add(strut); addEdges(strut, edgeCold, 24);
    const torpedo = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.20, 1.28, 18), podMat);
    torpedo.rotation.x = Math.PI / 2;
    torpedo.position.set(0, -0.34, 0.05);
    pod.add(torpedo);
    const skeg = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.62, 0.58), podMat);
    skeg.position.set(0, -0.78, -0.05);
    pod.add(skeg); addEdges(skeg, edgeCold, 24);

    // Forward-facing twin counter-rotating propellers (+Z is bow!)
    const pFwd = makePropeller(3, 0.44, 1, propMat);
    pFwd.position.set(0, -0.34, 0.80);
    pod.add(pFwd);
    const pAft = makePropeller(4, 0.40, -1, propMat);
    pAft.position.set(0, -0.34, 0.56);
    pod.add(pAft);
    list.push(pFwd, pAft);
    scene.add(pod);
  }

  // Fouled debris jammed deep into the STARBOARD pod (x = +1.20, z = +0.75) — leaves twin bronze blades clearly visible!
  const debris = new THREE.Group();
  debris.position.set(1.20, 0.25, 0.78);

  //   1. Jagged 2-foot square (0.68 m × 0.68 m) solar panel wedged right between forward & aft bronze blades!
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.048, 0.68), pvMat);
  panel.position.set(0.32, 0.02, 0.22);
  panel.rotation.set(0.68, -0.35, -0.42);
  debris.add(panel);
  addEdges(panel, edgeWarm, 20);

  //   2. Crushed thin curved fiberglass USV deck half draping downward off starboard edge (never hiding the prop!)
  const hullHalfGeo = new THREE.CylinderGeometry(0.55, 0.36, 1.45, 5, 1, false, 0, Math.PI);
  const shardA = new THREE.Mesh(hullHalfGeo, usvMat);
  shardA.rotation.set(0.35, -0.4, 1.22);
  shardA.position.set(0.86, -0.38, -0.02);
  debris.add(shardA);
  addEdges(shardA, edgeWarm, 22);

  const shardB = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.09, 0.56), usvMat);
  shardB.position.set(0.52, -0.58, 0.28);
  shardB.rotation.set(-0.35, 0.45, -0.58);
  debris.add(shardB);
  addEdges(shardB, edgeWarm, 20);

  //   3. Torn cables dangling beneath the cracked fiberglass & solar panel
  const cablePts = [
    V3(0.18, -0.1, 0.16), V3(0.28, -0.68, 0.24), V3(0.18, -1.18, 0.10),
    V3(0.45, -0.2, 0.26), V3(0.58, -0.78, 0.38), V3(0.52, -1.16, 0.48),
    V3(0.72, -0.4, 0.05), V3(0.88, -0.95, -0.08), V3(0.82, -1.28, -0.12),
  ];
  debris.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(cablePts), radarLineMat(U, 1.35, 'CORAL', true)));
  scene.add(debris);

  // Freshwater particulate sonar returns (>= 2.0 px, zero sub-pixel flicker)
  const R = rng(1912);
  const np = 420;
  const pPos = new Float32Array(np * 3);
  const pMag = new Float32Array(np);
  for (let i = 0; i < np; i++) {
    pPos.set([(R() - 0.5) * 16, -2.2 + R() * 4.6, (R() - 0.5) * 14], i * 3);
    pMag[i] = 0.4 + R() * 0.6;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('mag', new THREE.BufferAttribute(pMag, 1));
  const pMat = new THREE.ShaderMaterial({
    uniforms: { time: U.time },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute float mag;
      uniform float time;
      varying float va;
      void main() {
        vec3 p = position;
        p.x = mod(p.x - time * 0.45 + 8.0, 16.0) - 8.0;
        p.y += 0.08 * sin(time * 1.4 + p.z);
        va = mag * 0.52;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = 2.0 + mag * 1.8;
      }
    `,
    fragmentShader: `varying float va; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(vec3(0.62, 0.85, 0.98) * exp(-r * r * 4.5) * va, 1.0); }`,
  });
  scene.add(new THREE.Points(pGeo, pMat));

  function update(t) {
    // Port pod spins lazily; starboard pod is DEAD-LOCKED
    portProps[0].rotation.z = t * 1.2;
    portProps[1].rotation.z = -t * 1.2;
    // Slight suspended current sway on broken yellow pieces
    debris.rotation.z = 0.025 * Math.sin(t * 2.4);
    debris.updateMatrixWorld(true);
    const panelWorld = V3(0.32, 0.02, 0.22).applyMatrix4(debris.matrixWorld);
    const podWorld = V3(1.20, 0.25, 0.65);
    return { panelWorld, podWorld };
  }

  return { scene, update, debris };
}
