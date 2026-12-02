// Episode 3, Scene 2 (REDO) — "Twenty Minutes in the Sky" (75.00 s)
// dark-documentary, three.js WebGL2 per STYLE.md §10 (Rule 2 — never downgrade).
// The live flight track in 3D space + the altitude profile drawing itself in the
// overlay, then a scan wipe to the ground: the panel in a Portland backyard.
// Units: flight path in km (x = east, z = south, negative) and altitude/200 ft (y).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { clamp, lerp, seg, ss, eio, eo } from '/core/lib.js';
import * as TL from './timeline.js';

const { T, DUR, VO, READS, ENDCARD } = TL;
const W = 1920, H = 1080;
const Q = new URLSearchParams(location.search);
const NOGL = Q.get('nogl') === '1';   // readcheck fast path: TEXTS only, no WebGL
const JIT = +(Q.get('jit') || 1);      // pixel ratio; default 1 (SwiftShader)

// ---------- renderer / post ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(JIT); renderer.setSize(W, H);
renderer.toneMapping = THREE.NoToneMapping;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
const camera = new THREE.PerspectiveCamera(34, W / H, 2.5, 30000);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W * JIT, H * JIT, { type: THREE.HalfFloatType, samples: 0 }));
composer.setPixelRatio(JIT); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.5, 0.5, 0.6));
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, fade: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float fade;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;
      vec2 q = vUv - .5; c *= 1. - dot(q, q) * 0.85;
      c = c / (1. + c * 0.25);
      c *= fade;
      c += (h(gl_FragCoord.xy) - .5) * (1.0 / 255.);
      gl_FragColor = vec4(max(c, 0.), 1.); }`,
});
composer.addPass(grade);

// ---------- scan uniforms (demo grammar) ----------
const scanDir = new THREE.Vector2(0, -1);   // the scan sweeps south, along the flight
const U = {
  S: { value: -700 }, SP: { value: -1e6 }, D: { value: scanDir }, BI: { value: 0 }, RL: { value: 1 }, AMB: { value: 0.22 }, CB: { value: 1 },
  DAYA: { value: 0 }, GLINT: { value: 0 }, EST: { value: 1 },
  L: { value: new THREE.Vector3(-0.55, 0.62, 0.56).normalize() },
  tel: { value: new THREE.Vector2(0, 0) },
  camPos: { value: new THREE.Vector3() },
  PR_: { value: 0 }, PA: { value: 0 },
};
const SCAN_GLSL = /* glsl */`
  uniform float S; uniform float SP; uniform vec2 D; uniform float BI; uniform float RL; uniform float AMB; uniform float DAYA; uniform float GLINT; uniform float EST;
  uniform vec3 L; uniform vec2 tel; uniform vec3 camPos;
  uniform float PR_; uniform float PA;
  float scanD(vec3 wp){ float x = dot(wp.xz, D); float d = S - x; return d > 0. ? d : SP - x; }
  float beamD(vec3 wp){ return S - dot(wp.xz, D); }
  float beamF(float d, float w){ return exp(-(d*d)/(w*w)); }
  float glowF(float d, float len){ return d > 0. ? exp(-d/len) : 0.; }
  float pingF(vec3 wp, float w){ float r = length(wp.xz - tel); float x = (r - PR_) / w; return PA * exp(-x*x) ; }
  float pingTrail(vec3 wp){ float r = length(wp.xz - tel); float x = PR_ - r; return x > 0. ? PA * exp(-x / 160.) : 0.; }
  const vec3 ECHO = vec3(0.70, 0.86, 1.0);
  const vec3 WARM = vec3(0.95, 0.77, 0.55);
`;
const LINE_AA = `float lineAA(float v, float px){ float f = abs(fract(v - .5) - .5); return 1. - smoothstep(0., px, f / max(fwidth(v), 1e-5)); }`;
function surfMat({ base = 0.02, gain = 1, panel = false, warm = 0 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `varying vec3 wp; varying vec3 nrm; varying vec2 vUv; void main(){ vec4 w = modelMatrix*vec4(position,1.); wp=w.xyz; nrm=normalize(mat3(modelMatrix)*normal); vUv=uv; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: SCAN_GLSL + LINE_AA + /* glsl */`
      varying vec3 wp; varying vec3 nrm; varying vec2 vUv;
      void main(){
        vec3 n = normalize(nrm); if (!gl_FrontFacing) n = -n;
        vec3 V = normalize(camPos - wp);
        float d = scanD(wp), db = beamD(wp);
        float beam = beamF(db, 1.6) * BI, halo = beamF(db, 10.) * BI;
        float glow = glowF(d, 70.), trail = glowF(d, 1500.);
        float pg = pingF(wp, 8.);
        float lam = clamp(dot(n, L), 0., 1.);
        float rim = pow(1. - clamp(dot(n, V), 0., 1.), 3.);
        vec3 EC = ${warm ? 'WARM' : 'ECHO'};
        vec3 col = vec3(${base.toFixed(3)}) * (0.25 + lam) * 0.25 * AMB * (1. + DAYA);
        col += ${warm ? 'WARM' : 'vec3(0.55, 0.65, 0.80)'} * 0.12 * EST * (0.25 + lam);
        col += EC * (0.08 + lam * 0.85 + rim * 0.35) * (beam * 1.4 + halo * 0.4 + glow * 0.55 + trail * 0.15 + pg * 0.6) * ${gain.toFixed(2)};
        col += vec3(1.) * beam * 0.4;
        col += vec3(0.50, 0.70, 1.0) * rim * RL * (0.9 + DAYA * 0.25);
        col += vec3(1.0, 0.78, 0.52) * GLINT * (0.35 + rim) * ${warm ? '1.0' : '0.0'};
        ${panel ? `
        float pl = max(lineAA(vUv.y * 20., 0.8), lineAA(vUv.x * 24., 0.8));
        col += ECHO * pl * (beam * 0.8 + glow * 0.45 + trail * 0.26 + pg * 0.5) * 0.55;` : ''}
        gl_FragColor = vec4(col, 1.);
      }`,
  });
}
const lineMat = (k = 1) => new THREE.ShaderMaterial({
  uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `varying vec3 wp; void main(){ vec4 w = modelMatrix*vec4(position,1.); wp=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: SCAN_GLSL + `varying vec3 wp; void main(){ float d = scanD(wp), db = beamD(wp);
    float a = beamF(db, 2.) * 1.2 * BI + glowF(d, 90.) * 0.55 + glowF(d, 600.) * 0.24 + pingF(wp, 8.) * 0.8 + RL * (0.17 + DAYA * 0.05);
    gl_FragColor = vec4(ECHO * a * ${k.toFixed(2)}, 1.); }`,
});
const addEdges = (mesh, k = 1, thr = 25) => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, thr), lineMat(k)); e.position.copy(mesh.position); e.rotation.copy(mesh.rotation); e.scale.copy(mesh.scale); mesh.parent.add(e); return e; };

// ---------- the flight path (schematic trajectory, AIR-25-04 times + altitudes) ----------
// Waypoints (x = east km, y = altitude / 200 ft, z = south km, south = -z).
// P0 17:07 takeoff PDX → P1 ~17:13 14,830 ft (plug blows out) → P2 17:13:41 peak
// 16,320 ft → P3 17:13:56+ autopilot to 10,000 ft → P4 17:16:56 turn north →
// P5 17:18:05 warning clears 9,050 ft → P6 17:26:46 landing 28L (back at PDX).
const PATH_PTS = [
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0, 74.15, -30),
  new THREE.Vector3(0, 81.6, -35),
  new THREE.Vector3(0, 50, -50),
  new THREE.Vector3(15, 45.25, -55),
  new THREE.Vector3(5, 45.25, -20),
  new THREE.Vector3(0, 0, 0),
];
const PATH = new THREE.CatmullRomCurve3(PATH_PTS, false, 'centripetal', 0.5);
// Film time → flight time (seconds since 17:07), keyframed so the blip is at the
// right place at the right word. The film lingers on the crisis (blowout, peak)
// and hurries the return home — the compression is dramatic, not uniform.
const FLIGHT_KEYS = [
  [0.2, 0], [10.74, 360], [22.56, 401], [28.72, 416], [36.0, 596], [40.0, 1186],
];
function flightTime(t) {
  const K = FLIGHT_KEYS;
  if (t <= K[0][0]) return K[0][1];
  for (let i = 0; i < K.length - 1; i++) {
    const [t0, f0] = K[i], [t1, f1] = K[i + 1];
    if (t <= t1) {
      const u = clamp((t - t0) / (t1 - t0), 0, 1);
      const k = u * u * (3 - 2 * u);
      return lerp(f0, f1, k);
    }
  }
  return K[K.length - 1][1];
}
// The path's parameter u for a given flight time (the waypoints are not evenly
// spaced in time, so u is keyed to the same flight times). The u values are the
// CatmullRom arc-length parameters of the waypoints, measured from the curve
// (total length 230.2): P1 blowout 0.347, P2 peak 0.388, P3 autopilot 0.543,
// P4 turn 0.619, P5 warning clears 0.781. (The first version guessed these
// (0.28/0.34/0.42), which put the blip near the peak when the voice said
// "autopilot" — the blip lagged the narration by a whole leg.)
const PATH_U_KEYS = [
  [0, 0], [360, 0.347], [401, 0.388], [416, 0.543], [596, 0.619], [665, 0.781], [1186, 1],
];
function pathU(ft) {
  const K = PATH_U_KEYS;
  if (ft <= K[0][0]) return K[0][1];
  for (let i = 0; i < K.length - 1; i++) {
    const [f0, u0] = K[i], [f1, u1] = K[i + 1];
    if (ft <= f1) {
      const u = clamp((ft - f0) / (f1 - f0), 0, 1);
      const k = u * u * (3 - 2 * u);
      return lerp(u0, u1, k);
    }
  }
  return K[K.length - 1][1];
}
// The track: a TUBE (radius 1.2) so it has real thickness and catches the scan
// light — a 1 px line is invisible in a 100-unit scene. The flown fraction is
// the tube's uv.x (0–1 along the tube), so the reveal is closed-form in t.
const PATH_N = 400;
const pathGeo = new THREE.TubeGeometry(PATH, 200, 1.2, 8, false);
const pathUniforms = { ...U, prog: { value: 0 } };
const pathMat = new THREE.ShaderMaterial({
  uniforms: pathUniforms,
  vertexShader: `varying vec2 vUv; varying vec3 wp; varying vec3 nrm; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); wp=w.xyz; nrm=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: SCAN_GLSL + `varying vec2 vUv; varying vec3 wp; varying vec3 nrm; uniform float prog;
    void main(){
      vec3 n = normalize(nrm); if (!gl_FrontFacing) n = -n;
      vec3 V = normalize(camPos - wp);
      float lam = clamp(dot(n, L), 0., 1.);
      float rim = pow(1. - clamp(dot(n, V), 0., 1.), 3.);
      float flown = step(vUv.x, prog);
      float head = exp(-pow((vUv.x - prog) * 25., 2.));
      // The track is lit by its path parameter u (flown vs ahead), NOT by the
      // scan plane: the path is a LOOP (out south, back north), so a scan plane
      // at one z cuts BOTH legs and lit the return leg while the blip was
      // still at the peak. Flown: steady echo glow. Head: bright white spot
      // at the blip. Ahead: dim, so the route is still readable.
      vec3 col = vec3(0.55, 0.65, 0.80) * 0.18 * (0.25 + lam);
      col += vec3(0.55, 0.65, 0.80) * 0.5 * EST * (0.25 + lam);
      col += ECHO * (0.15 + lam * 0.6) * flown * 0.5;
      col += vec3(0.50, 0.70, 1.0) * rim * RL * (0.9 + DAYA * 0.25) * (flown * 1.0 + 0.4);
      col += vec3(1.) * head * 0.8;
      col += ECHO * head * 0.6;
      gl_FragColor = vec4(col, 1.);
    }`,
});
const pathLine = new THREE.Mesh(pathGeo, pathMat);
scene.add(pathLine);
// range rings around the blowout point (horizontal, centred on the blowout, in the XZ plane)
for (const r of [8, 16, 26]) {
  const ringPts = [];
  for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2; ringPts.push(new THREE.Vector3(r * Math.cos(a), 74.15, -30 + r * Math.sin(a))); }
  const geo = new THREE.BufferGeometry().setFromPoints(ringPts);
  const ring = new THREE.Line(geo, lineMat(0.35));
  scene.add(ring);
}
// the aircraft: a warm blip (big enough to read at 100+ units) + a white core +
// a glow halo + a wireframe ghost trail
const blip = new THREE.Group();
const blipDot = new THREE.Mesh(new THREE.SphereGeometry(3.0, 12, 12), new THREE.MeshBasicMaterial({ color: 0xF2C48D }));
const blipCore = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 8), new THREE.MeshBasicMaterial({ color: 0xFFFFFF }));
const blipGlow = new THREE.Mesh(new THREE.SphereGeometry(6.0, 12, 12), new THREE.MeshBasicMaterial({ color: 0xF2C48D, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }));
blip.add(blipDot); blip.add(blipCore); blip.add(blipGlow);
scene.add(blip);
const ghostTrail = new THREE.Group();
const ghostMats = [];
for (let i = 0; i < 5; i++) {
  const m = new THREE.MeshBasicMaterial({ color: 0xB3DBFF, transparent: true, opacity: 0.3 - i * 0.05, blending: THREE.AdditiveBlending, depthWrite: false });
  ghostMats.push(m);
  const g = new THREE.Mesh(new THREE.SphereGeometry(1.1 - i * 0.12, 8, 8), m);
  ghostTrail.add(g);
}
scene.add(ghostTrail);

// ---------- ground grid (a dark survey grid far below the flight) ----------
{
  const g = new THREE.PlaneGeometry(400, 400, 1, 1); g.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `varying vec3 wp; void main(){ vec4 w = modelMatrix*vec4(position,1.); wp=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: SCAN_GLSL + LINE_AA + /* glsl */`
      varying vec3 wp;
      void main(){
        float d = scanD(wp), db = beamD(wp);
        float beam = beamF(db, 2.) * BI;
        float glow = glowF(d, 90.), trail = glowF(d, 600.);
        float grid = lineAA(wp.x / 10., 0.6) + lineAA(wp.z / 10., 0.6);
        grid *= (1. - smoothstep(0.1, 0.6, fwidth(wp.x / 10.) + fwidth(wp.z / 10.))) * 0.35;
        vec3 col = ECHO * grid * (beam * 0.8 + glow * 0.35 + trail * 0.08 + 0.05);
        float dist = length(wp - camPos);
        float fog = 1. - exp(-dist / 300.);
        col = mix(col, vec3(0.0), fog * 0.9);
        gl_FragColor = vec4(col, 1.);
      }`,
  });
  const grid = new THREE.Mesh(g, m);
  grid.position.y = -30;
  scene.add(grid);
}
// ---------- stars ----------
{
  const mk = (n, size, bright, band) => {
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      let x, y, z;
      if (band) {
        const u = (Math.random() - 0.5) * 14000, v = (Math.random() - 0.5) * 2200;
        x = u; y = 2500 + v * 0.3 + u * 0.18; z = -6000 + v;
      } else {
        const a = Math.random() * Math.PI * 2, e = Math.random() * Math.PI * 0.45 + 0.08;
        const r = 8000 + Math.random() * 4000;
        x = r * Math.cos(e) * Math.cos(a); y = r * Math.sin(e); z = r * Math.cos(e) * Math.sin(a);
      }
      pos.set([x, y, z], i * 3);
      const b = bright * (0.4 + Math.random() * 0.6);
      col.set([b * 0.85, b * 0.9, b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false });
    scene.add(new THREE.Points(g, m));
  };
  mk(900, 2, 0.5, false);
  mk(500, 2, 0.12, true);
}

// ---------- the backyard (second space, from the scan wipe at 45 s) ----------
// A dark ground plane; the door-plug panel lying flat on the grass, face up;
// four small warm paint marks on its frame that light one by one.
const yard = new THREE.Group();
yard.visible = false;
scene.add(yard);
const panelM = surfMat({ base: 0.05, gain: 0.4, warm: 1, panel: true });
// (gain 0.4: the small panel blew out to a uniform white blob under the scan
// front at 1.2 and still at 0.6 — it must keep its curved shading.)
// The panel is a single-sided cylinder section laid flat, concave up — from
// above we see its INSIDE (back) face, which a FrontSide material culls.
// DoubleSide so the concave face renders. (This is why the panel was invisible
// and the paint marks floated in blackness in r13/r14.)
panelM.side = THREE.DoubleSide;
{
  const g = new THREE.PlaneGeometry(400, 400, 1, 1); g.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `varying vec3 wp; void main(){ vec4 w = modelMatrix*vec4(position,1.); wp=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: SCAN_GLSL + LINE_AA + /* glsl */`
      varying vec3 wp;
      void main(){
        float d = scanD(wp), db = beamD(wp);
        float beam = beamF(db, 2.) * BI;
        float glow = glowF(d, 90.), trail = glowF(d, 600.);
        float grid = lineAA(wp.x / 4., 0.6) + lineAA(wp.z / 4., 0.6);
        grid *= 0.25;
        vec3 col = ECHO * grid * (beam * 0.6 + glow * 0.3 + trail * 0.06 + 0.04);
        col += vec3(0.004, 0.005, 0.007) * AMB;
        gl_FragColor = vec4(col, 1.);
      }`,
  });
  const ground = new THREE.Mesh(g, m);
  ground.position.y = 0;
  yard.add(ground);
  // the recovered panel: a curved fuselage section lying flat, convex up.
  // Built as an explicit parametric grid (radius 3.76, the fuselage radius;
  // 1.6 long, 0.38 rad of arc) so its position is exact: centred at (0, 0.4, 0),
  // a shallow dome 0.068 high. (The first version used a CylinderGeometry with
  // two rotations; the rotations put the arc 2–3 units up in the air, so the
  // panel floated at the top of the frame while the paint marks sat on the
  // ground — the marks and the panel were in different places.)
  const PR = 3.76, PHI = 0.19, PLEN = 0.8;
  const NX = 21, NP = 9;
  const pos = [], uv = [], idx = [];
  for (let j = 0; j < NP; j++) {
    const phi = -PHI + (2 * PHI * j) / (NP - 1);
    for (let i = 0; i < NX; i++) {
      const x = -PLEN + (2 * PLEN * i) / (NX - 1);
      pos.push(x, 0.4 + PR * (Math.cos(phi) - Math.cos(PHI)), PR * Math.sin(phi));
      uv.push(i / (NX - 1), j / (NP - 1));
    }
  }
  for (let j = 0; j < NP - 1; j++) for (let i = 0; i < NX - 1; i++) {
    const a = j * NX + i, b = a + 1, c2 = a + NX, d = c2 + 1;
    idx.push(a, b, c2, b, d, c2);
  }
  const plugGeo = new THREE.BufferGeometry();
  plugGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  plugGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  plugGeo.setIndex(idx);
  plugGeo.computeVertexNormals();
  const panel = new THREE.Mesh(plugGeo, panelM);
  panel.position.set(0, 0, 0);
  yard.add(panel);
  addEdges(panel, 0.8);
  // a range ring around the panel (the find site)
  const ringPts = [];
  for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2; ringPts.push(new THREE.Vector3(6 * Math.cos(a), 0.1, 6 * Math.sin(a))); }
  const ringGeo = new THREE.BufferGeometry().setFromPoints(ringPts);
  const ring = new THREE.Line(ringGeo, lineMat(0.6));
  yard.add(ring);
}
// the four paint marks on the panel's frame (warm, light one by one)
const markMats = [];
for (let i = 0; i < 4; i++) {
  const m = new THREE.MeshBasicMaterial({ color: 0xF2C48D, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  markMats.push(m);
  const mark = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), m);
  mark.position.set(-0.6 + i * 0.4, 0.5, 0.7);   // on the panel's edge (surface y 0.4 there)
  yard.add(mark);
}

// ---------- motion ----------
// (The scan used to sweep S linearly -5→60 over 40 s; it now tracks the blip,
// set in render() — the linear sweep ran ahead of the blip and lit the return
// leg while the blip was still at the peak.)
// ---------- camera ----------
// Keyframed [t, camX, camY, camZ, lookX, lookY, lookZ, fov]. The path's shape
// lives in the Y–Z plane (altitude vs distance south), so the camera sits on the
// EAST side (+X) looking west — the path reads as a profile: climb, peak, dive,
// turn, return. (The first version sat on the +Z side looking south, which
// foreshortened the path into a thin vertical spike.) The camera is FAR BACK
// (250 units, fov 44) so the whole 82-unit-tall path fits. Wide at the open,
// pushing in to the blowout and the peak, pulling back for the landing.
// The 3D view is shifted UP 120 px (setViewOffset, flight only) so the path's
// takeoff/landing end clears the altitude chart that fills the bottom of the
// frame — the overlay (chart, readings, subtitles) is drawn in fixed 2D
// positions and is unaffected. The backyard (t >= 45) has no chart, so it
// uses no offset. The backyard: low, near the ground, slow push.
const CAM_KEYS = [
  [0.0, 250, 60, -28, 0, 40, -28, 44],
  [10.74, 110, 85, -10, 0, 60, -30, 34],
  [22.56, 100, 95, -15, 0, 68, -35, 32],
  [28.72, 105, 65, -30, 0, 40, -50, 32],
  [36.0, 110, 60, -35, 15, 35, -55, 34],
  [40.0, 250, 60, -28, 0, 40, -28, 44],
  [45.0, 8, 8, 12, 0, 0.5, 0, 34],
  [56.0, 6, 7, 9, 0, 0.5, 0, 32],
  [68.0, 5, 6, 7, 0, -0.5, 0, 30],
  [75.0, 5, 6.5, 8, 0, -0.5, 0, 30],
];
function camAt(t) {
  const K = CAM_KEYS;
  if (t <= K[0][0]) return K[0].slice(1);
  for (let i = 0; i < K.length - 1; i++) {
    const [t0, ...a] = K[i], [t1, ...b] = K[i + 1];
    if (t <= t1) {
      const u = clamp((t - t0) / (t1 - t0), 0, 1);
      const k = u * u * (3 - 2 * u);
      return a.map((v, j) => lerp(v, b[j], k));
    }
  }
  return K[K.length - 1].slice(1);
}
function setCamera(t) {
  const [cx, cy, cz, lx, ly, lz, fov] = camAt(t);
  camera.position.set(cx, cy, cz);
  camera.lookAt(lx, ly, lz);
  camera.fov = fov;
  if (t < T.wipe) {
    // In the flight, shift the 3D view UP 120 px so the path's takeoff/landing
    // end clears the altitude chart at the bottom of the frame. The overlay
    // (chart, readings, subtitles) is drawn in fixed 2D positions and is
    // unaffected. The backyard (t >= 45) has no chart, so it uses no offset.
    camera.setViewOffset(1920, 1080, 0, 120, 1920, 1080);
  } else {
    camera.clearViewOffset();
  }
  camera.updateProjectionMatrix();
}

// ---------- events for the mixer (window.EV) ----------
const EV = [];
for (let i = 0; i < 8; i++) EV.push({ t: +(0.2 + i * 9).toFixed(3), type: 'ping' });
EV.push({ t: T.title, type: 'title' }, { t: T.blow, type: 'blow' }, { t: T.peak, type: 'ring' });
EV.push({ t: T.land, type: 'land' }, { t: T.wipe, type: 'wipe' }, { t: T.marks, type: 'mark' });
EV.push({ t: T.card, type: 'card' });
EV.sort((a, b) => a.t - b.t);
window.EV = EV; window.DUR = DUR;

// ---------- altitude profile chart (2D overlay, bottom) ----------
// X = flight time 0–1186 s (17:07–17:26:46), Y = altitude 0–18,000 ft.
// The trace draws itself in real time, synced to the blip.
const CH = { x0: 110, x1: 1810, y0: 680, y1: 930 };   // chart box
const ALT_MAX = 18000, FT_MAX = 1186;
const chartX = ft => CH.x0 + (ft / FT_MAX) * (CH.x1 - CH.x0);
const chartY = alt => CH.y1 - (alt / ALT_MAX) * (CH.y1 - CH.y0);
// The profile, from the same waypoints as the 3D path (flight time, altitude ft).
const PROFILE = [[0, 0], [360, 14830], [401, 16320], [416, 10000], [596, 9050], [665, 9050], [1186, 0]];
function profileAlt(ft) {
  for (let i = 0; i < PROFILE.length - 1; i++) {
    const [f0, a0] = PROFILE[i], [f1, a1] = PROFILE[i + 1];
    if (ft <= f1) {
      const u = clamp((ft - f0) / (f1 - f0), 0, 1);
      return lerp(a0, a1, u);
    }
  }
  return 0;
}

// ---------- overlay (2D canvas) ----------
const ov = document.getElementById('ov');
const c = ov.getContext('2d');
const SANS = '"Plex Sans", sans-serif', MONO = '"Plex Mono", monospace';
const INK = '#EEF2F6', INK2 = '#C4CED8', INK3 = '#96A2B0', WARM = '#F2C48D', RED = '#FF8C78', ECHO = '#B3DBFF';
let TXT = [];
let CUES = [];
const v3 = new THREE.Vector3();
const proj = v => { v3.copy(v).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z]; };
function scanWrite(txt, x, y, font, sp, col, a, k, edgeH) {
  c.save();
  c.font = font; c.fillStyle = col; c.globalAlpha = a;
  let w = 0; for (const ch of txt) w += c.measureText(ch).width + sp; w -= sp;
  const cw = w * k;
  c.beginPath(); c.rect(x - 4, y - edgeH - 6, cw + 8, edgeH + 14); c.clip();
  let cx = x;
  for (const ch of txt) { c.fillText(ch, cx, y); cx += c.measureText(ch).width + sp; }
  if (k > 0 && k < 1) { c.fillStyle = '#FFFFFF'; c.fillRect(x + cw - 1, y - edgeH, 1, edgeH + 6); }
  c.restore();
  return w;
}
function text(id, s, x, y, font, col, o = {}) {
  c.save();
  c.font = font; c.fillStyle = col; c.textAlign = o.align || 'left'; c.globalAlpha = o.a ?? 1;
  c.fillText(s, x, y);
  if (id) {
    const m = c.measureText(s);
    const x0 = o.align === 'right' ? x - m.width : x;
    TXT.push({ id, text: s, x0, y0: y - m.actualBoundingBoxAscent, x1: x0 + m.width, y1: y + m.actualBoundingBoxDescent });
  }
  c.restore();
}
function plate(x, y, w, h, a = 0.85) {
  c.save(); c.fillStyle = `rgba(8,9,11,${a})`; c.fillRect(x, y, w, h); c.restore();
}
function wipe(x, y, w, h, k) {
  c.save();
  c.beginPath(); c.rect(x, y, w * k, h); c.clip();
}
let curT = 0;
function drawChart(t) {
  // The altitude profile, drawn only while the flight is live (0–45 s).
  if (t >= T.wipe) return;
  const ft = flightTime(t);
  c.save();
  // frame + axes
  c.strokeStyle = 'rgba(179,219,255,0.25)'; c.lineWidth = 1;
  c.strokeRect(CH.x0, CH.y0, CH.x1 - CH.x0, CH.y1 - CH.y0);
  // threshold lines: 14,830 ft (red, the blowout) and 10,000 ft (warm, breathable air)
  c.setLineDash([6, 6]);
  c.strokeStyle = 'rgba(255,140,120,0.6)';
  c.beginPath(); c.moveTo(CH.x0, chartY(14830)); c.lineTo(CH.x1, chartY(14830)); c.stroke();
  c.strokeStyle = 'rgba(242,196,141,0.6)';
  c.beginPath(); c.moveTo(CH.x0, chartY(10000)); c.lineTo(CH.x1, chartY(10000)); c.stroke();
  c.setLineDash([]);
  // axis labels (static once the chart appears)
  if (t >= 2.0) {
    const k = eo(seg(t, 2.0, 3.0));
    c.globalAlpha = k;
    text('ch-14830', '14,830 FT', CH.x1 - 90, chartY(14830) - 8, `400 14px ${MONO}`, RED, {});
    text('ch-10000', '10,000 FT', CH.x1 - 90, chartY(10000) - 8, `400 14px ${MONO}`, WARM, {});
    text('ch-1707', '17:07', CH.x0, CH.y1 + 22, `400 14px ${MONO}`, INK3, {});
    text('ch-1726', '17:26:46', CH.x1 - 70, CH.y1 + 22, `400 14px ${MONO}`, INK3, {});
    text('ch-alt', 'ALTITUDE · FT', CH.x0, CH.y0 - 10, `400 14px ${MONO}`, INK3, {});
  }
  // the trace, drawn up to the current flight time
  c.strokeStyle = ECHO; c.lineWidth = 2;
  c.beginPath();
  let started = false;
  for (let f = 0; f <= ft; f += 2) {
    const x = chartX(f), y = chartY(profileAlt(f));
    if (!started) { c.moveTo(x, y); started = true; } else c.lineTo(x, y);
  }
  c.stroke();
  // event markers on the trace (appear at their flight times)
  const marks = [[360, '17:13'], [401, '16,320 FT'], [416, '10,000 FT'], [596, 'TURN'], [1186, '28L']];
  for (const [f, label] of marks) {
    if (ft < f) continue;
    const x = chartX(f), y = chartY(profileAlt(f));
    c.fillStyle = f === 360 ? RED : ECHO;
    c.beginPath(); c.arc(x, y, 4, 0, Math.PI * 2); c.fill();
    if (f === 360) text('ch-blow', '17:13 · PLUG OUT', x - 160, y - 14, `400 14px ${MONO}`, RED, {});
  }
  // the current altitude, ticking (id null — a changing number can never pass readcheck)
  const alt = Math.round(profileAlt(ft));
  text(null, alt.toLocaleString('en-US') + ' FT', chartX(ft) + 12, chartY(alt) - 10, `500 16px ${MONO}`, INK, {});
  c.restore();
}
function drawOverlay(t) {
  TXT = [];
  c.clearRect(0, 0, W, H);
  // source tag (lower-left, persistent from t=2 until the end card, which
  // carries its own source line — otherwise the tag appears twice)
  if (t >= 2.0 && t < T.q1) {
    const k = eo(seg(t, 2.0, 3.0));
    c.save(); c.globalAlpha = k;
    text('src', 'FORENSIC RECONSTRUCTION · NTSB AIR-25-04', 110, 1040, '400 15px "Plex Mono"', INK3, {});
    c.restore();
  }
  // title (written by the scan bar, 2.0–3.2). Reported in TEXTS from the first
  // frame with its full text and full box (the readcheck contract).
  if (t >= T.title && t < 14) {
    const k = eo(seg(t, T.title, T.title + 1.2));
    c.save(); wipe(110, 60, 1100, 130, k);
    scanWrite('Twenty Minutes in the Sky', 110, 120, `200 56px ${SANS}`, 1.5, INK, 0.95, k, 50);
    c.restore();
    c.save(); c.globalAlpha = eo(seg(t, T.title + 0.4, T.title + 1.6));
    text('title-sub', 'JANUARY 5, 2024 · ALASKA 1282 · N704AL', 110, 152, `400 16px ${MONO}`, INK2, {});
    c.restore();
    c.font = `200 56px ${SANS}`;
    const tw = c.measureText('Twenty Minutes in the Sky').width;
    TXT.push({ id: 'title', text: 'Twenty Minutes in the Sky', x0: 110, y0: 70, x1: 110 + tw, y1: 130 });
  }
  // the altitude profile chart (flight only)
  drawChart(t);
  // readings (right side, one at a time, each on a quiet plate)
  for (const r of READS) {
    if (t < r.t0 || t >= r.t1) continue;
    const k = eo(seg(t, r.t0, r.t0 + 0.45)) * (1 - seg(t, r.t1 - 0.4, r.t1));
    if (k <= 0) continue;
    const pxs = r.lines.map(l => parseInt(l[0].match(/(\d+)px/)[1], 10) || 26);
    const GAP = 12, PADT = 10, PADB = 16;
    let contentH = PADT;
    for (let j = 0; j < pxs.length; j++) contentH += Math.round(pxs[j] * 0.75) + (j < pxs.length - 1 ? GAP : 0);
    contentH += PADB;
    const w = 700, py = r.y - 28 - Math.round(pxs[0] * 0.75) - 16;
    c.save(); c.globalAlpha = k;
    plate(r.x - 24, py, w + 48, contentH + 40, 0.55);
    let ly = py + PADT;
    for (let j = 0; j < r.lines.length; j++) {
      const [f, s, col] = r.lines[j];
      ly += Math.round(pxs[j] * 0.75);
      text('rd-' + r.id + '-' + j, s, r.x + 12, ly, f, col);
      ly += GAP;
    }
    c.restore();
  }
  // scan wipe at 45 s: a bright bar sweeps left → right; the world switches at its centre
  if (t >= T.wipe && t < T.wipe + 0.5) {
    const k = (t - T.wipe) / 0.5;
    c.save();
    c.fillStyle = 'rgba(255,255,255,0.9)';
    c.fillRect(k * W - 2, 0, 4, H);
    c.restore();
  }
  // end card: the question, written as it is spoken, then held
  if (t >= T.q1) {
    const k1 = eo(seg(t, T.q1, T.q1 + 1.0));
    c.save(); c.globalAlpha = k1;
    plate(96, 614, 1620, 180, 0.7);
    text('end-q1', ENDCARD.q1, 124, 690, `700 44px ${SANS}`, INK, {});
    c.restore();
  }
  if (t >= T.q1) {
    const k2 = eo(seg(t, T.q1, T.q1 + 1.0));
    c.save(); c.globalAlpha = k2;
    text('end-src', ENDCARD.src, 124, 752, `400 16px ${MONO}`, INK3, {});
    c.strokeStyle = WARM; c.lineWidth = 2;
    c.beginPath(); c.moveTo(124, 778); c.lineTo(1620, 778); c.stroke();
    c.restore();
  }
  // subtitles (English only, bottom left, dark plate, warm left edge).
  for (const cue of CUES) {
    if (t < cue.t0 || t >= cue.t1) continue;
    const a = Math.min(1, (t - cue.t0) / 0.12) * Math.min(1, (cue.t1 - t) / 0.12);
    const y0 = 950, h = 64;
    c.save(); c.globalAlpha = a;
    c.font = '500 30px "Plex Sans"';
    const wm = Math.round(c.measureText(cue.en).width) + 56;
    c.fillStyle = 'rgba(14,15,17,0.74)'; c.fillRect(110, y0, wm, h);
    c.fillStyle = WARM; c.fillRect(110, y0, 3, h);
    text(null, cue.en, 130, y0 + 42, '500 30px "Plex Sans"', '#EEF2F6', {});
    c.restore();
  }
}

// ---------- frame ----------
async function load() {
  for (const f of ['200 20px "Plex Sans"', '500 20px "Plex Sans"', '700 20px "Plex Sans"', '400 20px "Plex Mono"', '500 20px "Plex Mono"']) await document.fonts.load(f);
  const res = await fetch('cues.json');
  CUES = await res.json();
  window.SUBCHECK = (() => {
    const out = { safe: 1500, cues: [], ok: true };
    for (const q of CUES) {
      c.font = '500 30px "Plex Sans"';
      const we = c.measureText(q.en).width;
      out.cues.push({ id: q.id, en: q.en, we: Math.round(we), ok: we <= 1500 });
      if (we > 1500) out.ok = false;
    }
    return out;
  })();
  window.READY = true;
}
load();

window.render = t => {
  curT = t;
  const inYard = t >= T.wipe + 0.25;
  // world visibility: the flight until the wipe bar passes centre, the yard after
  pathLine.visible = !inYard;
  blip.visible = !inYard;
  ghostTrail.visible = !inYard;
  yard.visible = inYard;
  // scan state: the scan tracks the blip (5 units ahead of it, south), so the
  // track lights up just in front of the aircraft and never runs ahead of it.
  // (The first version swept S linearly -5→60 over 40 s, but the blip lingers
  // at the crisis and hurries back — the linear scan reached the return leg
  // while the blip was still at the peak, lighting the descent early.)
  U.BI.value = seg(t, T.ignite, T.ignite + 0.18);
  U.AMB.value = 0.50 + 0.10 * seg(t, 0, 10);
  U.EST.value = 1 - seg(t, 4, 10);
  U.tel.value.set(0, -30);
  // the blip along the path (flight time → path parameter)
  const ft = flightTime(t);
  const u = pathU(ft);
  const p = PATH.getPointAt(clamp(u, 0, 1));
  blip.position.copy(p);
  if (inYard) {
    // in the backyard the scan sweeps across the panel (z -3.76…+3.76)
    const k = clamp((t - T.wipe) / 20, 0, 1);
    U.S.value = -5 + 10 * (k * k * (3 - 2 * k));
  } else {
    U.S.value = -p.z + 5;
  }
  U.SP.value = -1e6;
  // the flown fraction of the track
  pathUniforms.prog.value = clamp(u, 0, 1);
  // ghost trail: the blip's last 5 positions, fading
  for (let i = 0; i < 5; i++) {
    const uu = clamp(u - (i + 1) * 0.008, 0, 1);
    const gp = PATH.getPointAt(uu);
    ghostTrail.children[i].position.copy(gp);
    ghostMats[i].opacity = (0.3 - i * 0.05) * seg(t, 0.2, 2.0) * (inYard ? 0 : 1);
  }
  // the blowout: a radial ping from the blowout point at T.blow
  const pk = eio(seg(t, T.blow, T.blow + 0.4));
  U.PR_.value = 900 * pk;
  U.PA.value = 1.2 * (1 - pk) * seg(t, T.blow, T.blow + 0.1);
  // the paint marks light one by one (T.marks + 0.8 s apart)
  for (let i = 0; i < 4; i++) {
    markMats[i].opacity = 0.9 * eio(seg(t, T.marks + i * 0.8, T.marks + i * 0.8 + 0.4)) + 0.25 * seg(t, T.marks + i * 0.8 + 0.4, T.marks + i * 0.8 + 0.8);
  }
  setCamera(t);
  U.camPos.value.copy(camera.position);
  grade.uniforms.fade.value = 1 - seg(t, 74.5, 75.0);
  if (!NOGL) composer.render();
  drawOverlay(t);
};
window.TEXTS = () => TXT;
window.render(Number(Q.get('t') || 0));
