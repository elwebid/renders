// Episode 3, Scene 1 (REDO) — "Four Missing Bolts" (45.00 s)
// dark-documentary, three.js WebGL2 per STYLE.md §10 (Rule 2 — never downgrade).
// The scan reveals a climbing 737 at 14,830 ft; the mid-cabin plug tears out
// on the narration; the four empty bolt holes flash crimson.
// Units: 1 unit = 10 mm (fuselage radius 188 = Ø 3.76 m). Geometry reuses the
// Scene 4 model (cylSeg barrel + plug + pads), re-skinned with the demo's
// scan shader; the studio packshot lighting and PBR are gone.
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
const scanDir = new THREE.Vector2(1, 0);   // the scan sweeps along the fuselage axis (+X)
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

// Surfaces: near-black base, lit only by the scan terms, cold rim (1-n·v)^3.
// warm=1 swaps the echo colour for the warm accent (the plug, the target).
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
        // EST (establishing light): the whole aircraft readable from Frame 1, fades
        // as the scan takes over — warm for lit windows, cool for the skin.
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
const ghostMat = () => new THREE.ShaderMaterial({
  uniforms: { gA: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `void main(){ gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform float gA; void main(){ gl_FragColor = vec4(vec3(0.70, 0.86, 1.0) * gA, 1.); }`,
});
const addEdges = (mesh, k = 1, thr = 25) => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, thr), lineMat(k)); e.position.copy(mesh.position); e.rotation.copy(mesh.rotation); e.scale.copy(mesh.scale); mesh.parent.add(e); return e; };

// ---------- model ----------
// Barrel: radius 188, axis along X, nose at -X. A point at angle th (0 = crown)
// is (x, 188*cos(th), -188*sin(th)) in asm-local coords.
const R = 188, CUT = { th0: -0.94, th1: -0.56, x0: -38, x1: 38 };   // plug on the SIDE at window-line height (th -0.55), not the crown — matches the real door and the side-view diagram
const THC = -0.75;   // plug centre angle (th 0 = crown, th -0.55 = window line)
const SLIDE = new THREE.Vector3(0, -Math.sin(THC), -Math.cos(THC));   // up the skin toward the crown
const LIFT = new THREE.Vector3(0, Math.cos(THC), -Math.sin(THC));    // radially out
const asm = new THREE.Group();
asm.rotation.z = -0.17;   // 10 deg nose-up (climb); nose is at -X
asm.rotation.x = 0.10;    // slight bank toward the camera
scene.add(asm);
const L = {}; for (const k of ['frame', 'pads', 'plug', 'bolts', 'ghost']) { L[k] = new THREE.Group(); asm.add(L[k]); }
const skin = surfMat({ base: 0.09, gain: 1, panel: true });
const liner = surfMat({ base: 0.04, gain: 0.5 });
const beamM = surfMat({ base: 0.09, gain: 1.2 });
const cutM = surfMat({ base: 0.09, gain: 1.4, warm: 1 });   // frame beams: glint warm at the tear
const plugM = surfMat({ base: 0.05, gain: 1.2, warm: 1 });
const winM = surfMat({ base: 0.22, gain: 1, warm: 1 });    // lit windows: warm, readable after the scan
function cylSeg(r, x0, x1, th0, th1) {
  const g = new THREE.CylinderGeometry(r, r, x1 - x0, 48, 1, true, th0 + Math.PI / 2, th1 - th0);
  g.rotateZ(Math.PI / 2); g.translate((x0 + x1) / 2, 0, 0); return g;
}
function flipSeg(g) {
  const ng = g.index ? g.toNonIndexed() : g;
  const p = ng.attributes.position, n = ng.attributes.normal;
  for (let i = 0; i < p.count; i += 3) {
    for (const a of [p, n]) {
      const ax = a.getX(i + 1), ay = a.getY(i + 1), az = a.getZ(i + 1);
      a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2));
      a.setXYZ(i + 2, ax, ay, az);
    }
  }
  ng.computeVertexNormals(); return ng;
}
const at = (th, r) => new THREE.Vector3(0, r * Math.cos(th), -r * Math.sin(th));
// Long barrel with a real cutout at mid-cabin (x -38..38, th -0.07..0.31).
L.frame.add(new THREE.Mesh(cylSeg(R, -450, 450, CUT.th1, 2 * Math.PI + CUT.th0), skin));
L.frame.add(new THREE.Mesh(cylSeg(R, -450, CUT.x0, CUT.th0, CUT.th1), skin));
L.frame.add(new THREE.Mesh(cylSeg(R, CUT.x1, 450, CUT.th0, CUT.th1), skin));
L.frame.add(new THREE.Mesh(flipSeg(cylSeg(R - 4, -450, 450, CUT.th1, 2 * Math.PI + CUT.th0)), liner));
L.frame.add(new THREE.Mesh(flipSeg(cylSeg(R - 4, -450, CUT.x0, CUT.th0, CUT.th1)), liner));
L.frame.add(new THREE.Mesh(flipSeg(cylSeg(R - 4, CUT.x1, 450, CUT.th0, CUT.th1)), liner));
// frame beams around the cutout (warm: they glint when the plug leaves)
for (const [x0, x1, th0, th1] of [[-42, 42, CUT.th1 - 0.02, CUT.th1 + 0.02], [-42, 42, CUT.th0 - 0.02, CUT.th0 + 0.02], [-42, -38, CUT.th0, CUT.th1], [38, 42, CUT.th0, CUT.th1]])
  L.frame.add(new THREE.Mesh(cylSeg(R + 1, x0, x1, th0, th1), cutM));
// nose cone (lathe, rounded) and tail taper — rotateZ(-PI/2) so the lathe
// axis (+Y) points along +X; the nose profile runs y 0 → -220 (tip at -670),
// the tail profile runs y 0 → +200 (tip at +650).
{
  const pts = [];
  for (let i = 0; i <= 10; i++) { const k = i / 10; pts.push(new THREE.Vector2(R * Math.pow(1 - k * k, 0.6), -k * 220)); }
  const nose = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), skin);
  nose.geometry.rotateZ(-Math.PI / 2); nose.position.x = -450; L.frame.add(nose); addEdges(nose, 0.6);
  const tp = [];
  for (let i = 0; i <= 8; i++) { const k = i / 8; tp.push(new THREE.Vector2(R * (1 - k * 0.75), k * 200)); }
  const tail = new THREE.Mesh(new THREE.LatheGeometry(tp, 48), skin);
  tail.geometry.rotateZ(-Math.PI / 2); tail.position.x = 450; L.frame.add(tail); addEdges(tail, 0.6);
}
// tail fin (vertical stabiliser) and wing (swept, near side, toward the camera)
{
  const fin = new THREE.Mesh(new THREE.BoxGeometry(110, 170, 6), beamM);
  fin.position.set(430, 150, 0); fin.rotation.z = -0.35; L.frame.add(fin); addEdges(fin, 0.8);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(360, 6, 140), beamM);
  wing.position.set(-40, -140, 120); wing.rotation.y = -0.42; L.frame.add(wing); addEdges(wing, 0.6);
  // engine nacelle under the wing (a 737 side profile without one reads wrong)
  const eng = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 90, 24), skin);
  eng.geometry.rotateZ(Math.PI / 2); eng.position.set(-60, -185, 100); L.frame.add(eng); addEdges(eng, 0.6);
}
// window band: warm lit quads along the NEAR side (th < 0 → z > 0), cockpit windows near the nose
// the plug has no windows — the window line is interrupted at the door (x -42..42)
for (let i = 0; i < 22; i++) {
  const x = -340 + i * 30;
  if (x >= -42 && x <= 42) continue;
  const w = new THREE.Mesh(new THREE.BoxGeometry(20, 12, 2), winM);
  w.position.set(x, (R + 1) * Math.cos(-0.55), -(R + 1) * Math.sin(-0.55)); w.rotation.x = 0.55; L.frame.add(w);
}
for (const [x, th] of [[-430, -0.35], [-430, -0.55], [-415, -0.45]]) {
  const w = new THREE.Mesh(new THREE.BoxGeometry(20, 12, 2), winM);
  w.position.set(x, (R + 1) * Math.cos(th), -(R + 1) * Math.sin(th)); w.rotation.x = -th; L.frame.add(w);
}
// stop pads: 12, on the frame rim just OUTSIDE the plug's footprint (keyed to CUT/THC)
const PAD_POS = [];
for (const x of [-25, 0, 25]) { PAD_POS.push([x, CUT.th1 + 0.07]); PAD_POS.push([x, CUT.th0 - 0.07]); }
for (const x of [-48, 48]) for (const th of [THC - 0.12, THC, THC + 0.12]) PAD_POS.push([x, th]);
PAD_POS.forEach(([x, th]) => {
  const p = new THREE.Mesh(new THREE.BoxGeometry(9, 7, 6), beamM);
  p.position.set(x, (R - 3) * Math.cos(th), -(R - 3) * Math.sin(th)); p.rotation.x = -th; L.pads.add(p);
});
// plug: slightly larger than the hole, radius R+2, with 12 stop fittings on its rim
const plugGeo = cylSeg(R + 2, -42, 42, CUT.th0 - 0.04, CUT.th1 + 0.04);
{
  L.plug.add(new THREE.Mesh(plugGeo, plugM));
  for (const x of [-25, 0, 25]) for (const th of [CUT.th1, CUT.th0]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(7, 5, 5), plugM);
    f.position.set(x, (R + 2) * Math.cos(th), -(R + 2) * Math.sin(th)); f.rotation.x = -th; L.plug.add(f);
  }
  for (const x of [CUT.x0, CUT.x1]) for (const th of [THC - 0.12, THC, THC + 0.12]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(7, 5, 5), plugM);
    f.position.set(x, (R + 2) * Math.cos(th), -(R + 2) * Math.sin(th)); f.rotation.x = -th; L.plug.add(f);
  }
}
// motion echoes of the plug (wireframe ghosts at earlier lift positions)
const ghostA = ghostMat(), ghostB = ghostMat();
for (const gm of [ghostA, ghostB]) {
  const g = new THREE.Mesh(plugGeo, gm);
  L.ghost.add(g);
}
// bolt-hole markers: 4 crimson rings at the empty bolt positions (2 upper
// guide-track th -0.07, 2 lower arrestor th 0.31). No bolt meshes: the bolts
// are missing, so only the holes are marked.
const BOLT_POS = [];
for (const x of [-19, 19]) { BOLT_POS.push([x, CUT.th0]); BOLT_POS.push([x, CUT.th1]); }
const markerMats = BOLT_POS.map(() => new THREE.MeshBasicMaterial({ color: 0xFF8C78, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
BOLT_POS.forEach(([x, th], i) => {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(10, 1.8, 8, 32), markerMats[i]);
  ring.position.set(x, (R + 4) * Math.cos(th), -(R + 4) * Math.sin(th));
  ring.rotation.x = -th; ring.rotation.y = Math.PI / 2;
  L.bolts.add(ring);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(2.5, 8, 8), markerMats[i]);
  dot.position.copy(ring.position);
  L.bolts.add(dot);
});

// ---------- cloud deck (survey ground, far below) ----------
function fbm2(x, z) {
  const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return s - Math.floor(s);
}
{
  const g = new THREE.PlaneGeometry(6000, 6000, 120, 120); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    let h = (fbm2(x * 0.004 + 3.1, z * 0.004 - 1.7) - 0.5) * 60;
    h += (fbm2(x * 0.0016 - 5.0, z * 0.0016 + 9.0) - 0.45) * 120;
    p.setY(i, h);
  }
  g.computeVertexNormals();
  const m = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `varying vec3 wp; varying vec3 nrm; void main(){ vec4 w = modelMatrix*vec4(position,1.); wp=w.xyz; nrm=normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: SCAN_GLSL + LINE_AA + /* glsl */`
      varying vec3 wp; varying vec3 nrm;
      void main(){
        vec3 n = normalize(nrm);
        float d = scanD(wp), db = beamD(wp);
        float dist = length(wp - camPos);
        float fw = fwidth(dot(wp.xz, D));
        float beam = beamF(db, max(0.35, fw * 0.9)) * BI;
        float halo = beamF(db, max(5., fw * 3.)) * BI;
        float glow = glowF(d, 120.);
        float trail = glowF(d, 520.);
        float lam = clamp(dot(n, L), 0., 1.);
        float graze = pow(1. - clamp(n.y, 0., 1.), 0.6);
        float cfade = 1. - smoothstep(0.35, 1.2, fwidth(wp.y / 8.0));
        float cont = lineAA(wp.y / 8.0, 0.9) * cfade;
        float rr = length(wp.xz - tel);
        float ring = lineAA(rr / 200., 1.0) * (1. - smoothstep(0.08, 0.5, fwidth(rr / 200.)));
        float grid = lineAA(wp.x / 100., 0.6) + lineAA(wp.z / 100., 0.6);
        grid *= (1. - smoothstep(0.1, 0.6, fwidth(wp.x / 100.) + fwidth(wp.z / 100.))) * 0.35;
        float sv = dot(wp.xz, D) / 7.;
        float ghost = lineAA(sv, 0.8) * (1. - smoothstep(0.15, 0.7, fwidth(sv)));
        float pg = pingF(wp, max(9., fw * 4.)), pt = pingTrail(wp);
        vec3 col = vec3(0.004, 0.005, 0.007) * (0.4 + lam) * AMB;
        col += ECHO * ghost * glowF(d, 60.) * 0.35;
        col += ECHO * (0.05 + lam * 0.45 + graze * 0.35) * (beam * 1.6 + halo * 0.3 + glow * 0.38 + trail * 0.02 + pg * 0.5);
        col += vec3(1.0) * beam * 0.55;
        col += ECHO * cont * (beam * 0.5 + glow * 0.45 + trail * 0.10 + pg * 0.35);
        col += ECHO * ring * (beam + glow * 0.7 + trail * 0.28 + pg * 1.2 + pt * 0.9) * 0.9;
        col += ECHO * grid * (glow * 0.10 + trail * 0.025 + pg * 0.25);
        float fog = 1. - exp(-dist / 2600.);
        col = mix(col, vec3(0.010, 0.012, 0.016) * AMB, fog * 0.85);
        gl_FragColor = vec4(col, 1.);
      }`,
  });
  const deck = new THREE.Mesh(g, m);
  deck.position.y = -700;
  scene.add(deck);
}
// range rings around the plug station (line circles in the XY plane, facing the
// side camera — in the YZ plane they collapse to a vertical line from the side)
for (const r of [260, 380, 520]) {
  const pts = [];
  for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2; pts.push(new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), 0)); }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const ring = new THREE.Line(geo, lineMat(0.5));
  asm.add(ring);
}

// ---------- stars (static; the camera only translates, never rotates) ----------
{
  const mk = (n, size, bright, band) => {
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      let x, y, z;
      if (band) { // Milky Way band: a tilted strip across the sky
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

// ---------- motion ----------
// The scan sweeps along the fuselage axis in ONE steady motion (smoothstep,
// 0.2–17 s), from S=-350 (already past the nose at ignition, so Frame 1 is
// in motion) to S=+700 (tail revealed), then drifts slowly. RE-STAGE 2026-12-02:
// the beat-surge version advanced in per-beat jumps that read as stutter at
// 24 fps — a steady sweep glides instead.
const BEAT = 60 / 96;
function scanS(t) {
  if (t >= 17.0) return 700 + (t - 17.0) * 30;
  const u = clamp((t - T.ignite) / (17.0 - T.ignite), 0, 1);
  const k = u * u * (3 - 2 * u);   // smoothstep: no per-beat jumps
  return -350 + 1050 * k;
}
const tearK = t => eio(seg(t, T.tear, T.tear + 0.56));          // the plug lifts out fast
const plugLift = t => 180 * tearK(t) + 40 * seg(t, T.tear + 0.56, 30);  // then drifts clear (stays in frame)
const plugSlide = t => 18 * eio(seg(t, T.tear, T.tear + 0.4));  // a short slide up the skin first
const markerK = (i, t) => eio(seg(t, T.bolts + i * 1.5, T.bolts + i * 1.5 + 0.5));  // one per beat
const pingK = t => eio(seg(t, T.ping, T.ping + 0.4));

// ---------- camera: side profile first, then zoom in to the plug ----------
// RE-STAGE 2026-12-02 (Firman, pointing at the 737 side-view diagram: "I was
// thinking more like this one"): the film opens on a SIDE PROFILE — the whole
// aircraft horizontal, nose left, tail right, wing + engine below, fin above —
// exactly like the diagram. Then the camera pushes in and orbits slightly
// toward the front as it closes on the plug station, so the plug (now on the
// side at window-line height) reads as a door leaving the side of the plane.
// CAMERA SHIFT 2026-12-02 (Firman: "shift the camera for better view"): the
// pure abeam profile (az 0.0, level) was flat — a technical diagram, not a film
// shot. The opening is now a gentle 3/4 front-side view (az 0.18, h 220) so the
// nose cone and the top of the fuselage read in 3D, while the whole aircraft
// still sits in profile and the plug stays clearly on the visible side.
// Keyframed path, smoothstep between keys; lookAt drifts up toward the plug
// as we close in.
// [t, azimuth, horizontal radius, height, fov, lookY] — azimuth 0 = directly abeam.
const CAM_KEYS = [
  [0.0, 0.18, 2000, 220, 36, 0],
  [6.0, 0.20, 1800, 250, 34, 0],
  [17.64, 0.25, 1500, 350, 30, 80],
  [30.0, 0.28, 1450, 380, 30, 100],
  [45.0, 0.26, 1500, 400, 30, 0],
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
  const [az, rad, h, fov, lookY] = camAt(t);
  camera.position.set(rad * Math.sin(az), h, rad * Math.cos(az));
  camera.lookAt(0, lookY, 0);
  camera.fov = fov;
  camera.updateProjectionMatrix();
}

// ---------- events for the mixer (window.EV) ----------
const EV = [];
for (let i = 0; i < 6; i++) EV.push({ t: +(0.2 + i * 8).toFixed(3), type: 'ping' });
EV.push({ t: T.title, type: 'title' }, { t: T.tear, type: 'tear' }, { t: T.ping, type: 'ring' });
for (let i = 0; i < 4; i++) EV.push({ t: +(T.bolts + i * 1.5).toFixed(3), type: 'bolt', n: i });
EV.push({ t: T.card, type: 'card' });
EV.sort((a, b) => a.t - b.t);
window.EV = EV; window.DUR = DUR;

// ---------- overlay (2D canvas) ----------
const ov = document.getElementById('ov');
const c = ov.getContext('2d');
const SANS = '"Plex Sans", sans-serif', MONO = '"Plex Mono", monospace';
const INK = '#EEF2F6', INK2 = '#C4CED8', INK3 = '#96A2B0', WARM = '#F2C48D', RED = '#FF8C78', ECHO = '#B3DBFF';
let TXT = [];
let CUES = [];
const v3 = new THREE.Vector3();
const proj = v => { v3.copy(v).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z]; };
// text written by a scanning bar: the clip grows left → right, 1 px bright edge leads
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
function plugWorld() {
  // the plug's centre in world coords (asm rotation applied)
  const p = new THREE.Vector3(0, (R + 2) * Math.cos(THC), -(R + 2) * Math.sin(THC));
  p.addScaledVector(LIFT, plugLift(curT)).addScaledVector(SLIDE, plugSlide(curT));
  return asm.localToWorld(p);
}
function cutoutWorld() {
  // the empty bolt-hole station in world coords (where the plug used to sit)
  const p = new THREE.Vector3(0, (R + 2) * Math.cos(THC), -(R + 2) * Math.sin(THC));
  return asm.localToWorld(p);
}
let curT = 0;
function drawOverlay(t) {
  TXT = [];
  c.clearRect(0, 0, W, H);
  // source tag (lower-left, persistent from t=2)
  if (t >= 2.0) {
    const k = eo(seg(t, 2.0, 3.0));
    c.save(); c.globalAlpha = k;
    text('src', 'FORENSIC RECONSTRUCTION · NTSB AIR-25-04', 110, 1040, '400 15px "Plex Mono"', INK3, {});
    c.restore();
  }
  // title (written by the scan bar, 4.0–5.2). Reported in TEXTS from the
  // first frame with its full text and full box (the readcheck contract).
  if (t >= T.title && t < 14) {
    const k = eo(seg(t, T.title, T.title + 1.2));
    c.save(); wipe(110, 60, 900, 130, k);
    scanWrite('Four Missing Bolts', 110, 120, `200 56px ${SANS}`, 1.5, INK, 0.95, k, 50);
    c.restore();
    c.save(); c.globalAlpha = eo(seg(t, T.title + 0.4, T.title + 1.6));
    text('title-sub', 'JANUARY 5, 2024 · PORTLAND — ONTARIO', 110, 152, `400 16px ${MONO}`, INK2, {});
    c.restore();
    c.font = `200 56px ${SANS}`;
    const tw = c.measureText('Four Missing Bolts').width;
    TXT.push({ id: 'title', text: 'Four Missing Bolts', x0: 110, y0: 70, x1: 110 + tw, y1: 130 });
  }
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
      // the 153 counter ticks up: drawn with id=null (ticking readouts can never pass readcheck)
      if (r.id === 'count153' && j === 0) {
        const n = Math.round(153 * eio(seg(t, r.t0, r.t0 + 1.5)));
        text(null, String(n), r.x + 12, ly, f, col);
      } else {
        text('rd-' + r.id + '-' + j, s, r.x + 12, ly, f, col);
      }
      ly += GAP;
    }
    c.restore();
  }
  // bolt label: leader line from "4 BOLTS · MISSING" to the empty bolt holes (25.5–32)
  if (t >= 25.5 && t < 32) {
    const k = eo(seg(t, 25.5, 26.0)) * (1 - seg(t, 31.5, 32));
    const [px, py] = proj(cutoutWorld());
    const lx = px - 420, ly = py - 150;
    c.save(); c.globalAlpha = k;
    c.strokeStyle = RED; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(lx + 210, ly + 6); c.lineTo(px, py); c.stroke();
    c.fillStyle = RED; c.beginPath(); c.arc(px, py, 3, 0, Math.PI * 2); c.fill();
    text('bolts-label', '4 BOLTS · MISSING', lx, ly + 6, `500 20px ${MONO}`, RED, {});
    c.restore();
  }
  // end card: the two questions, written as they are spoken, then held
  if (t >= T.q1) {
    const k1 = eo(seg(t, T.q1, T.q1 + 1.0));
    c.save(); c.globalAlpha = k1;
    plate(96, 614, 1420, 180, 0.7);
    text('end-q1', ENDCARD.q1, 124, 690, `700 44px ${SANS}`, INK, {});
    c.restore();
  }
  if (t >= T.q2) {
    const k2 = eo(seg(t, T.q2, T.q2 + 1.0));
    c.save(); c.globalAlpha = k2;
    text('end-q2', ENDCARD.q2, 124, 752, `700 44px ${SANS}`, WARM, {});
    c.strokeStyle = WARM; c.lineWidth = 2;
    c.beginPath(); c.moveTo(124, 778); c.lineTo(1400, 778); c.stroke();
    c.restore();
  }
  // subtitles (English only, bottom left, dark plate, warm left edge).
  // Not reported to TEXTS: the subtitle bar's hold is set by the .srt.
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
  // scan state
  const st = scanS(t);
  U.S.value = st; U.SP.value = -1e6;
  U.BI.value = seg(t, T.ignite, T.ignite + 0.18) * (1 - 0.6 * seg(t, 16, 19));  // beam stays bright through the sweep
  U.AMB.value = 0.50 + 0.10 * seg(t, 0, 10);   // RE-STAGE: lifted so the whole aircraft reads from Frame 1 (§9 "too dark to read")
  U.EST.value = 1 - seg(t, 4, 10);   // establishing light: full at the open, gone by 10 s once the scan owns the picture
  U.GLINT.value = eio(seg(t, T.tear, T.tear + 0.6)) * (1 - seg(t, 30, 34));
  U.tel.value.set(0, 0);
  // radial ping at the tear (rings run out across the cloud deck)
  const pk = pingK(t);
  U.PR_.value = 900 * pk;
  U.PA.value = 1.2 * (1 - pk) * seg(t, T.ping, T.ping + 0.1);
  // plug motion + ghosts
  const s = plugSlide(t), l = plugLift(t);
  L.plug.position.set(SLIDE.x * s + LIFT.x * l, SLIDE.y * s + LIFT.y * l, SLIDE.z * s + LIFT.z * l);
  L.plug.rotation.x = 0.25 * eio(seg(t, T.tear, T.tear + 0.6));
  const tk = tearK(t);
  const g1 = L.ghost.children[0], g2 = L.ghost.children[1];
  const l1 = plugLift(Math.max(0, t - 0.3)), l2 = plugLift(Math.max(0, t - 0.6));
  const s1 = plugSlide(Math.max(0, t - 0.3)), s2 = plugSlide(Math.max(0, t - 0.6));
  g1.position.set(SLIDE.x * s1 + LIFT.x * l1, SLIDE.y * s1 + LIFT.y * l1, SLIDE.z * s1 + LIFT.z * l1);
  g2.position.set(SLIDE.x * s2 + LIFT.x * l2, SLIDE.y * s2 + LIFT.y * l2, SLIDE.z * s2 + LIFT.z * l2);
  ghostA.uniforms.gA.value = 0.45 * tk * (1 - seg(t, T.tear + 1, T.tear + 3));
  ghostB.uniforms.gA.value = 0.3 * tk * (1 - seg(t, T.tear + 1.5, T.tear + 3.5));
  // bolt markers flash one per beat, then hold dim (each bolt has a ring + a dot child)
  BOLT_POS.forEach(([x, th], i) => {
    const k = markerK(i, t);
    markerMats[i].opacity = 0.9 * k + 0.25 * seg(t, T.bolts + i * 1.5 + 0.5, T.bolts + i * 1.5 + 1.0);
    const sc = 1 + 0.6 * Math.sin(Math.PI * clamp(k));
    L.bolts.children[2 * i].scale.set(sc, sc, sc);
    L.bolts.children[2 * i + 1].scale.set(sc, sc, sc);
  });
  setCamera(t);
  U.camPos.value.copy(camera.position);
  grade.uniforms.fade.value = 1 - seg(t, 44.5, 45.0);
  if (!NOGL) composer.render();
  drawOverlay(t);
};
window.TEXTS = () => TXT;
window.render(Number(Q.get('t') || 0));
