// Line-Art Cutaway · Episode 3, Scene 3: WHAT A DOOR PLUG ACTUALLY IS (75 s)
// A 737-9 fuselage barrel, modelled in 3D and traced live into a black-line
// technical drawing on warm white paper. The same cutout is shown twice:
// first as an active exit door, then sealed with the MED plug.
// The line art is traced live by normal / depth edge detection:
//   three line weights: outer silhouette heaviest, occlusion lines between
//   layers medium, creases and small parts thinnest and lightest.
//   anti-flicker: 2× supersampling × 8 sub-pixel jitter passes accumulated.
// Page contract: the t in window.render(t) is seconds within the segment,
// segment = [from, to] of the whole film (?from=0&to=75). Internally
// everything is in whole-film seconds.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, seg, eio, eo, ei, ss, back, track, mulberry } from '/core/lib.js';
import { T, DUR, VO } from './timeline.js';

THREE.ColorManagement.enabled = false;
const Q = new URLSearchParams(location.search);
const TLJ = await (await fetch('timeline.json')).json();
const FILM = TLJ.DUR ?? TLJ.end;   // export.mjs writes DUR (+ T.end); the demo's timeline.json has a top-level end
const FROM = +(Q.get('from') ?? 0), TO = +(Q.get('to') ?? FILM);
const SUBS = Q.get('subs') !== '0';            // ?subs=0: draw no subtitles (for the poster and gallery card)
const NOSUB = Q.get('nosub') === '1';
const NOGL = Q.get('nogl') === '1';             // ?nogl=1: skip the 3D trace (readcheck/subcheck only — the label layer and its projections don't need rendered pixels)
const CUES = await (await fetch('cues.json')).json();
function cueAt(t) { for (const c of CUES) if (t >= c.t0 && t < c.t1) return c.en; return null; }
// fuselage barrel, millimetres: 737 outer diameter 3.76 m, 6 m section
const R = 1880, LEN = 6000, HALF = LEN / 2;
const PX = 1920, PY = 1080, SS = 2, JIT = +(Q.get('jit') || 1);   // jit=1 default: on SwiftShader a jit>1 frame's GL backlog starves page.screenshot past Playwright's 30 s timeout (render-shard + still poster both fail at jit=2/8; jit=1 verified). Reviewed stills were all jit=1.
const PAPER = '#f6f5f0', INK = '#141414', GRAPH = '#5a5955', FAINT = '#8a8984', ACC = '#ff4d1a', ACC_GL = 0xff4d1a;
const SANS = '"Plex Sans", sans-serif', MONO = '"Plex Mono", monospace';

// ---------- Timeline (whole-film seconds; narration starts are in timeline.json, the beats below hit keywords in the narration) ----------
const K = {
  sweep: [T.sweep, T.sweepEnd], title: [T.title, 12.0],
  doorIn: T.doorIn, doorOut: T.doorOut, plugIn: [T.plugIn, T.plugSeated], wallIn: [T.wallIn, 34.6],
  exterior: T.exterior, section: T.section,
  padsStart: T.padsStart, padsStep: 0.35, padsDone: T.padsDone,
  dimIn: [T.dimIn, T.dimIn + 1.2], card: T.card, credit: T.card,
};
const VOt = Object.fromEntries(VO.map(v => [v.id, v.t]));

// ---------- Renderer ----------
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(PX, PY, false);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.setClearColor(0xffffff, 0);
renderer.autoClear = false;

// ---------- Material: one shader, two modes (0 = greyscale tone, 1 = normal + linear depth) ----------
const U = { uMode: { value: 0 }, uTrace: { value: -1 } };
const CTL_P = { uPath: { value: 0 }, uUmax: { value: 0.78 } };    // the plug: panel floods with uPath, stop pads light with uUmax
const VS = `
#include <clipping_planes_pars_vertex>
attribute float aS; attribute float aR;
varying vec3 vN; varying vec3 vWN; varying vec2 vUv; varying float vVZ; varying vec3 vWP; varying float vS; varying float vR;
void main(){
  vec4 mvPosition = modelViewMatrix * vec4(position,1.);
  vN = normalize(normalMatrix*normal);
  vWN = normalize(mat3(modelMatrix)*normal);
  vUv = uv; vVZ = -mvPosition.z; vWP = (modelMatrix*vec4(position,1.)).xyz; vS = aS; vR = aR;
  gl_Position = projectionMatrix*mvPosition;
  #include <clipping_planes_vertex>
}`;
const FS = `
#include <clipping_planes_pars_fragment>
uniform float uMode; uniform vec3 uColor; uniform vec3 uColor0; uniform float uKind; uniform sampler2D uMap; uniform float uHasMap;
uniform float uPath; uniform float uUmax; uniform float uTrace;
varying vec3 vN; varying vec3 vWN; varying vec2 vUv; varying float vVZ; varying vec3 vWP; varying float vS; varying float vR;
float hatch(float period){ float h = mod(gl_FragCoord.x + gl_FragCoord.y, period); return smoothstep(0.6, 1.6, h) * (1. - smoothstep(2.6, 3.6, h)); }
void main(){
  #include <clipping_planes_fragment>
  if(uMode>0.5){
    vec3 n = normalize(vN); if(!gl_FrontFacing) n = vec3(0.,0.,1.);
    gl_FragColor = vec4(n, vVZ); return;
  }
  vec3 acc = vec3(1., .302, .102);
  vec3 col = uColor; bool lit = false; float head = 0.;
  if(uKind>2.5 && uKind<3.5){                     // antenna path: lit along the path parameter vS
    float pe = min(uPath, .78);
    bool a = vS < pe, b = vS >= .78 && vS < uUmax;
    lit = a || b;
    head = a ? smoothstep(.035, 0., pe - vS) * step(pe, .779) : (b ? smoothstep(.03, 0., uUmax - vS) * step(uUmax, .999) : 0.);
    col = lit ? mix(uColor, vec3(1.,.72,.55), head*.6) : uColor0;
  }
  if(vR > .5 && uTrace > -.5){                     // ending: an orange light runs once around the frame
    float d = vR - 1. - uTrace; d -= floor(d + .5);
    float k = smoothstep(.05, .015, abs(d));
    if(k > 0.){ col = mix(col, acc, k); lit = lit || k > .5; }
  }
  if(!gl_FrontFacing){                            // section faces: hatching; a lit path stays solid
    vec3 c = lit ? col : mix(vec3(.90), vec3(.34), hatch(10.));
    gl_FragColor = vec4(c,1.); return;
  }
  vec3 n = normalize(vWN);
  vec3 L = normalize(vec3(-.35,1.,.55));
  float d = max(dot(n,L),0.);
  float tone = .82 + .18*d + .03*n.y;
  if(uKind>0.5 && uKind<1.5){ float s=.5+.5*sin((vWP.x - vWP.z*1.4)*.045); col *= mix(.94,1.0,s); }
  if(uKind>3.5 && uKind<4.5 && !lit){ col = mix(vec3(.88), vec3(.56), hatch(10.)); tone = 1.; }   // plastic breaks: light grey hatching
  if(uHasMap>.5){ vec4 m=texture2D(uMap,vUv); col = mix(col, m.rgb, m.a); }
  if(lit) tone = .94 + .06*d;
  float alpha = 1.;
  if(uKind>4.5){ tone = .97 + .03*d; alpha = .5; }  // hand: nearly paper white, alpha 0.5 marks "this is the hand" so tracing uses a thinner, lighter weight
  gl_FragColor = vec4(col*min(tone,1.0), alpha);
}`;
function mat(hex, kind = 0, map = null, hex0 = null, ctl = CTL_P) {
  return new THREE.ShaderMaterial({
    uniforms: { uMode: U.uMode, uTrace: U.uTrace, uPath: ctl.uPath, uUmax: ctl.uUmax, uColor: { value: new THREE.Color(hex) }, uColor0: { value: new THREE.Color(hex0 ?? hex) }, uKind: { value: kind }, uMap: { value: map }, uHasMap: { value: map ? 1 : 0 } },
    vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide, clipping: true });
}
const M = {
  glass: mat(0xf6f6f3, 1), glassDim: mat(0xe8e8e4, 1), white: mat(0xfbfbf9), metal: mat(0xededea), metal2: mat(0xdcdcd8), metalR: mat(0xededea),
  board: mat(0xe9e9e5), pas: mat(0xbcbcb8), chip: mat(0x3e3e3d), mid: mat(0x9a9a97), dark: mat(0x555553),
  flex: mat(0xe0e0dc), plastic: mat(0xb0b0ac, 4), oled: mat(0x5a5a58),
  accP: mat(ACC_GL, 3, null, 0xd8d8d4, CTL_P),   // the plug + its stop pads: the one accent, one mechanism
};
const scene = new THREE.Scene();
const root = new THREE.Group(); scene.add(root);          // the whole fuselage barrel (rotate this for the section views)
// ---------- Geometry helpers ----------
function rrPath(P, w, h, r, cx = 0, cy = 0) {
  const x = cx - w / 2, y = cy - h / 2; r = Math.min(r, w / 2, h / 2);
  P.moveTo(x + r, y); P.lineTo(x + w - r, y); P.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  P.lineTo(x + w, y + h - r); P.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  P.lineTo(x + r, y + h); P.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  P.lineTo(x, y + r); P.absarc(x + r, y + r, r, Math.PI, 1.5 * Math.PI); return P;
}
const rr = (w, h, r, cx = 0, cy = 0) => rrPath(new THREE.Shape(), w, h, r, cx, cy);
const rrHole = (w, h, r, cx = 0, cy = 0) => rrPath(new THREE.Path(), w, h, r, cx, cy);
const circHole = (r, cx, cy) => { const p = new THREE.Path(); p.absarc(cx, cy, r, 0, Math.PI * 2, true); return p; };
// flat extrusion: shape (x, y) → world (x, -z), thickness along +Y
function slab(shape, depth, y0 = 0, seg = 18) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: seg });
  g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); return g;
}
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
const cyl = (r, h, x, y, z, s = 20) => new THREE.CylinderGeometry(r, r, h, s).translate(x, y + h / 2, z);
function ring(r0, r1, h, x, y, z) { const s = new THREE.Shape(); s.absarc(0, 0, r1, 0, Math.PI * 2); const p = new THREE.Path(); p.absarc(0, 0, r0, 0, Math.PI * 2, true); s.holes.push(p); return slab(s, h, y, 48).translate(x, 0, z); }
function clean(g) { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'aS', 'aR'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }
function add(group, geos, m) {
  if (!geos.length) return;
  const gs = geos.map(clean);
  for (const k of ['aS', 'aR']) {
    if (gs.some(g => g.attributes[k])) gs.forEach(g => { if (!g.attributes[k]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); });
    else gs.forEach(g => g.deleteAttribute(k));
  }
  const g = mergeGeometries(gs); const mesh = new THREE.Mesh(g, m); group.add(mesh); return mesh;
}
// parameter around the frame (0..1, by angle), written into aR = 1 + parameter (0 = not the frame)
// write the path parameter aS into a geometry (per vertex)
function setS(g, fn) {
  const p = g.attributes.position, uv = g.attributes.uv, a = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) a[i] = fn(p.getX(i), p.getY(i), p.getZ(i), uv ? uv.getX(i) : 0);
  g.setAttribute('aS', new THREE.BufferAttribute(a, 1)); return g;
}
// the U segment at one end of the mid-frame (x < xb); mirror it for the other end
function flipWinding(g) {
  for (const k of ['position', 'normal', 'uv']) { const a = g.attributes[k]; if (!a) continue; const n = a.itemSize, arr = a.array;
    for (let i = 0; i < a.count; i += 3) for (let j = 0; j < n; j++) { const t = arr[(i + 1) * n + j]; arr[(i + 1) * n + j] = arr[(i + 2) * n + j]; arr[(i + 2) * n + j] = t; } }
  return g;
}
// arc-length parameter along a polyline (0..1)
// ---------- Build the model ----------
// Fuselage barrel, millimetres. Axis = X, radius R = 1880 (Ø 3.76 m).
// The cutout is a REAL opening: the skin omits the strip theta CUT_TH0..CUT_TH1
// (the +Z side, centred on the mid-cabin exit), closed everywhere except the
// cutout rectangle (x -380..380) by strip filler panels. Looking through the
// cutout you see the interior liner (tone, not hatch) and the plug / wall.
const CUT_TH0 = 0.05, CUT_TH1 = 0.92;      // cutout theta range (rad, 0 = +Z, toward +Y)
const CUT_X0 = -380, CUT_X1 = 380;
const RADIAL = [0, Math.sin(0.49), Math.cos(0.49)];   // radial dir to the cutout centre
// curved patch: axis X, radius r, x from x0 to x1, theta th0..th1 (0 = +Z)
function cylSeg(r, x0, x1, th0, th1) {
  const g = new THREE.CylinderGeometry(r, r, x1 - x0, 48, 1, true, th0, th1 - th0);
  g.rotateZ(Math.PI / 2);
  g.translate((x0 + x1) / 2, 0, 0);
  return g;
}
const skinG = new THREE.Group(); root.add(skinG);
{
  // main skin: everything except the strip
  add(skinG, [cylSeg(R, -HALF, HALF, CUT_TH1, Math.PI * 2 + CUT_TH0)], M.metal);
  // strip fillers: close the strip everywhere except the cutout rectangle
  add(skinG, [cylSeg(R, -HALF, CUT_X0, CUT_TH0, CUT_TH1), cylSeg(R, CUT_X1, HALF, CUT_TH0, CUT_TH1)], M.metal);
  // frame beams around the cutout (curved strips hugging the skin)
  const beam = (x0, x1, t0, t1) => cylSeg(R + 12, x0, x1, t0, t1);
  add(skinG, [
    beam(-415, 415, CUT_TH1 - 0.035, CUT_TH1 + 0.035),
    beam(-415, 415, CUT_TH0 - 0.035, CUT_TH0 + 0.035),
    beam(-415, -345, CUT_TH0, CUT_TH1),
    beam(345, 415, CUT_TH0, CUT_TH1),
  ], M.metal2);
  // ring frames (no frame at x = 0: the cutout interrupts it) + end rings
  const frameGeos = [-2400, -1200, 1200, 2400].map(x => new THREE.TorusGeometry(R, 35, 12, 72).rotateY(Math.PI / 2).translate(x, 0, 0));
  add(skinG, frameGeos, M.metal2);
  add(skinG, [
    new THREE.TorusGeometry(R, 50, 12, 72).rotateY(Math.PI / 2).translate(-HALF, 0, 0),
    new THREE.TorusGeometry(R, 50, 12, 72).rotateY(Math.PI / 2).translate(HALF, 0, 0),
  ], M.metal);
  // stringers: longitudinal stiffeners, skipping the cutout strip
  const strGeos = [];
  for (let k = 0; k < 12; k++) {
    const th = k * Math.PI / 6;
    if (th > CUT_TH0 - 0.1 && th < CUT_TH1 + 0.1) continue;
    const g = new THREE.BoxGeometry(LEN, 40, 40);
    g.rotateX(-th);
    g.translate(0, (R - 30) * Math.sin(th), (R - 30) * Math.cos(th));
    strGeos.push(g);
  }
  add(skinG, strGeos, M.metal2);
  // wing root under the barrel, aft of the cutout (the "behind the wings" anchor)
  const ws = new THREE.Shape();
  ws.moveTo(-2700, -1400); ws.lineTo(-900, -900); ws.lineTo(-900, 0); ws.lineTo(-2700, 600); ws.closePath();
  add(skinG, [slab(ws, 50, -1860)], M.metal2);
}
// inner liner: same coverage as the skin, normals flipped so the interior
// reads in tone (a front face from inside) instead of section hatching.
// flip winding on an indexed geometry: de-index first (flipWinding swaps
// per-triangle vertices, which only works on non-indexed geometry).
function flipSeg(g) { return flipWinding(g.index ? g.toNonIndexed() : g); }
const linerG = new THREE.Group(); root.add(linerG);
{
  add(linerG, [flipSeg(cylSeg(R - 40, -HALF, HALF, CUT_TH1, Math.PI * 2 + CUT_TH0))], M.metal2);
  add(linerG, [flipSeg(cylSeg(R - 40, -HALF, CUT_X0, CUT_TH0, CUT_TH1)), flipSeg(cylSeg(R - 40, CUT_X1, HALF, CUT_TH0, CUT_TH1))], M.metal2);
}
// the active exit door: a flush curved panel filling the cutout (high-density layout)
const doorG = new THREE.Group(); root.add(doorG);
add(doorG, [cylSeg(R, CUT_X0, CUT_X1, CUT_TH0, CUT_TH1)], M.metal);
// the MED plug: a curved plate slightly larger than the cutout (wider than the
// hole — the Scene 4 payoff is set up here). aS runs 0..0.7 across the panel
// so the accent floods it as it seats.
const plugG = new THREE.Group(); root.add(plugG);
{
  const g = cylSeg(R + 20, -420, 420, -0.03, 1.00);
  setS(g, (x, y, z) => clamp((Math.atan2(y, z) + 0.03) / 1.03, 0, 1) * 0.7);
  add(plugG, [g], M.accP);
  // inner shell: the same panel flipped, 5 mm inside, so the plug reads in tone
  // from the cabin side (the inside view) instead of the shader's back-face hatch
  const gi = flipSeg(cylSeg(R + 15, -420, 420, -0.03, 1.00));
  setS(gi, (x, y, z) => clamp((Math.atan2(y, z) + 0.03) / 1.03, 0, 1) * 0.7);
  add(plugG, [gi], M.accP);
}
// 12 stop pads around the cutout frame (3 per side). aS steps 0.80..0.98 so
// the accent lights them one by one as uUmax sweeps 0.78 -> 1.0.
const stopG = new THREE.Group(); root.add(stopG);
const STOPS = [];
for (const x of [-250, 0, 250]) { STOPS.push([x, CUT_TH1]); STOPS.push([x, CUT_TH0]); }
for (const th of [0.2, 0.49, 0.78]) { STOPS.push([-380, th]); STOPS.push([380, th]); }
{
  const geos = STOPS.map(([x, th], i) => {
    const g = new THREE.BoxGeometry(90, 70, 60);
    g.rotateX(-th);
    g.translate(x, (R - 60) * Math.sin(th), (R - 60) * Math.cos(th));
    return setS(g, () => 0.80 + i * 0.016);
  });
  add(stopG, geos, M.accP);
}
// interior wall + window: a curved shell just inside the skin (R-60), so from
// outside it is seen only through the cutout — never as a board floating in
// front of the barrel. The window is a glass patch + frame tangent to the shell.
const wallG = new THREE.Group(); root.add(wallG);
const WIN_TH = 0.49;   // window centre, on the cutout's radial line
const WIN_C = [0, (R - 60) * Math.sin(WIN_TH), (R - 60) * Math.cos(WIN_TH)];  // (0, 855, 1607)
{
  add(wallG, [cylSeg(R - 60, -1100, 1100, -0.05, 1.05)], M.white);
  // inner shell: flipped, 5 mm inside, so the wall reads in tone from the cabin side
  add(wallG, [flipSeg(cylSeg(R - 65, -1100, 1100, -0.05, 1.05))], M.white);
  // the window furniture sits on the wall's cabin face (inside), proud of the inner shell
  const frame = new THREE.ExtrudeGeometry(rr(360, 460, 70), { depth: 6, bevelEnabled: false, curveSegments: 12 });
  frame.rotateX(-WIN_TH);
  frame.translate(WIN_C[0], WIN_C[1] - RADIAL[1] * 12, WIN_C[2] - RADIAL[2] * 12);
  add(wallG, [frame], M.metal2);
  const glass = new THREE.ExtrudeGeometry(rr(300, 400, 60), { depth: 8, bevelEnabled: false, curveSegments: 12 });
  glass.rotateX(-WIN_TH);
  glass.translate(WIN_C[0], WIN_C[1] - RADIAL[1] * 20, WIN_C[2] - RADIAL[2] * 20);
  add(wallG, [glass], M.glass);
}
const P = { cutout: [0, 800, 1701], plugTop: [0, 1560, 1130], win: WIN_C };


// ---------- Scene state (everything at whole-film time t is computed here, so any frame renders on its own) ----------
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
let STATE = {};
function setScene(t) {
  root.updateMatrixWorld(true);
  // the door: lifts out radially once the voice says the cutout is "filled"
  const dl = eio(seg(t, K.doorOut, K.doorOut + 1.4));
  doorG.position.set(RADIAL[0] * dl * 3500, RADIAL[1] * dl * 3500, RADIAL[2] * dl * 3500);
  doorG.visible = dl < 0.98;
  // the plug: rises from inside the barrel (radial -400) and seats (0)
  const pk = eio(seg(t, K.plugIn[0], K.plugIn[1]));
  plugG.position.set(RADIAL[0] * (1 - pk) * -400, RADIAL[1] * (1 - pk) * -400, RADIAL[2] * (1 - pk) * -400);
  // the stop pads belong to the structure, not the cabin: hide them for the inside view
  stopG.visible = !(t >= K.wallIn[0] && t < K.exterior);
  // the interior wall: slides in from screen-left (inside view) once the plug
  // is named, drops away at the section. Hidden while parked — it is inside
  // the barrel, and a parked wall would poke out of an open barrel end.
  const wi = eio(seg(t, K.wallIn[0], K.wallIn[1]));
  const wo = eio(seg(t, K.section, K.section + 1.2));
  wallG.position.set(2600 * (1 - wi), -2400 * wo, 0);
  wallG.visible = wi > 0 && wo < 0.98;
  // accent: the plug floods as it seats; it must go dark for the exterior
  // beat (46-54) so the fuselage reads solid, then re-light for the mechanism
  let up = 0.78 * pk;
  up *= 1 - eio(seg(t, 44, 46));
  up = Math.max(up, 0.78 * eio(seg(t, K.section, K.section + 2)));
  CTL_P.uPath.value = up;
  CTL_P.uUmax.value = 0.78 + 0.22 * eo(seg(t, K.padsStart, K.padsDone));
  U.uTrace.value = -1;
  STATE = { t };
}
// how many stop pads are lit at time t (for the on-screen counter)
function padsLit(t) {
  if (t < K.padsStart) return 0;
  return Math.min(12, Math.floor((t - K.padsStart) / K.padsStep) + 1);
}

// ---------- Post: tracing + downsampled accumulation ----------
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quadGeo = new THREE.PlaneGeometry(2, 2);
const VQ = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const edgeMat = new THREE.ShaderMaterial({
  uniforms: { tC: { value: null }, tN: { value: null }, px: { value: new THREE.Vector2() }, rS: { value: 2.7 }, rO: { value: 1.7 }, rC: { value: 1.05 }, thD: { value: 0.0016 }, thO: { value: 0.012 }, thN: { value: 0.12 } },
  vertexShader: VQ,
  fragmentShader: `
  uniform sampler2D tC, tN; uniform vec2 px; uniform float rS, rO, rC, thD, thO, thN; varying vec2 vUv;
  float iz(vec4 s){ return s.a>0. ? 1./s.a : 0.; }
  void main(){
    vec4 c = texture2D(tC, vUv); vec4 n0 = texture2D(tN, vUv); float z0 = iz(n0); bool f0 = n0.a > 0.;
    float hf = abs(c.a - .5) < .2 ? 1. : 0.;
    float dS = 99.;
    for(int i=0;i<16;i++){
      float a = float(i)*0.392699; vec2 d = vec2(cos(a), sin(a));
      for(int k=1;k<=4;k++){ float r = float(k)*rS*0.3; vec2 o = vUv + d*px*r; vec4 s = texture2D(tN, o);
        if((s.a>0.) != f0){ dS = min(dS, r); }
        if(k<=2){ float ca = texture2D(tC, o).a; if(abs(ca - .5) < .2) hf = 1.; } }
    }
    float eS = hf > .5 ? 1. - smoothstep(rS*0.3, rS*0.62, dS) : 1. - smoothstep(rS*0.62, rS*1.12, dS);
    float eO = 0., eC = 0.;
    vec2 dirs[4]; dirs[0]=vec2(1.,0.); dirs[1]=vec2(0.,1.); dirs[2]=vec2(.7071,.7071); dirs[3]=vec2(.7071,-.7071);
    for(int i=0;i<4;i++){
      vec4 a = texture2D(tN, vUv + dirs[i]*px*rO), b = texture2D(tN, vUv - dirs[i]*px*rO);
      if(f0 && a.a>0. && b.a>0.){
        float za = iz(a), zb = iz(b), m = max(z0, max(za, zb));
        eO = max(eO, smoothstep(thO, thO*1.8, abs(za + zb - 2.*z0) / m));
      }
      vec4 a2 = texture2D(tN, vUv + dirs[i]*px*rC), b2 = texture2D(tN, vUv - dirs[i]*px*rC);
      if(f0 && a2.a>0. && b2.a>0.){
        float za = iz(a2), zb = iz(b2), m = max(z0, max(za, zb));
        eC = max(eC, smoothstep(thD, thD*2.2, abs(za + zb - 2.*z0) / m));
        eC = max(eC, smoothstep(thN, thN*1.8, 1.-dot(n0.xyz, a2.xyz)));
        eC = max(eC, smoothstep(thN, thN*1.8, 1.-dot(n0.xyz, b2.xyz)));
      }
    }
    vec3 inkS = vec3(.078), inkO = vec3(.11), inkC = vec3(.25);
    float wS = eS, wO = eO*.95, wC = eC*.78;
    if(hf > .5){ wO *= .8; wC *= .75; inkS = vec3(.30); inkO = vec3(.36); inkC = vec3(.52); }
    float e = max(wS, max(wO, wC));
    vec3 ink = wS >= max(wO, wC) ? inkS : (wO >= wC ? inkO : inkC);
    vec3 col = mix(c.rgb, ink, e);
    float al = max(c.a > .01 ? 1. : 0., e);
    gl_FragColor = vec4(col*al, al);
  }`, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
const downMat = new THREE.ShaderMaterial({
  uniforms: { tE: { value: null }, px: { value: new THREE.Vector2() }, w: { value: 1 } },
  vertexShader: VQ,
  fragmentShader: `
  uniform sampler2D tE; uniform vec2 px; uniform float w; varying vec2 vUv;
  void main(){
    vec4 s = texture2D(tE, vUv + px*vec2(.5,.5)) + texture2D(tE, vUv + px*vec2(-.5,.5)) + texture2D(tE, vUv + px*vec2(.5,-.5)) + texture2D(tE, vUv + px*vec2(-.5,-.5));
    gl_FragColor = s*.25*w;
  }`, depthTest: false, depthWrite: false, transparent: true,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
const copyMat = new THREE.ShaderMaterial({
  uniforms: { tA: { value: null }, circ: { value: new THREE.Vector3() }, size: { value: new THREE.Vector2() }, fadeA: { value: new THREE.Vector2() }, fadeB: { value: new THREE.Vector2() }, fadeOn: { value: 0 } }, vertexShader: VQ,
  fragmentShader: `uniform sampler2D tA; uniform vec3 circ; uniform vec2 size; uniform vec2 fadeA, fadeB; uniform float fadeOn; varying vec2 vUv;
  void main(){ vec4 s = texture2D(tA, vUv); s = vec4(min(s.rgb, vec3(s.a)), min(s.a, 1.));
    if(fadeOn > .5){ vec2 p = vec2(vUv.x, 1. - vUv.y)*size; vec2 ab = fadeB - fadeA; float u = dot(p - fadeA, ab) / dot(ab, ab); s *= 1. - smoothstep(0., 1., u); }
    if(circ.z > 0.){ float d = distance(vUv*size, circ.xy); if(d > circ.z) discard;
      vec3 paper = vec3(.965,.961,.941); gl_FragColor = vec4(s.rgb + paper*(1.-s.a), 1.); return; }
    gl_FragColor = s; }`,
  depthTest: false, depthWrite: false, blending: THREE.NoBlending });
const quad = new THREE.Mesh(quadGeo, edgeMat); const quadScene = new THREE.Scene(); quadScene.add(quad);
const RT = {};
function targets(key, w, h) {
  if (RT[key]) return RT[key];
  const lin = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  RT[key] = {
    c: new THREE.WebGLRenderTarget(w * SS, h * SS, { type: THREE.UnsignedByteType, ...lin }),
    n: new THREE.WebGLRenderTarget(w * SS, h * SS, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }),
    e: new THREE.WebGLRenderTarget(w * SS, h * SS, { type: THREE.UnsignedByteType, ...lin }),
    a: new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, ...lin }),
  };
  return RT[key];
}
function pass(t, cam, opt, wgt) {
  renderer.clippingPlanes = opt.clip || [];
  U.uMode.value = 1; cam.layers.set(0);
  scene.traverse(o => { if (o.userData.noND) o.visible = false; });
  renderer.setRenderTarget(t.n); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
  scene.traverse(o => { if (o.userData.noND) o.visible = true; });
  U.uMode.value = 0; cam.layers.set(0); if (opt.guides) cam.layers.enable(GUIDE);
  renderer.setRenderTarget(t.c); renderer.setClearColor(0xffffff, 0); renderer.clear(); renderer.render(scene, cam);
  renderer.clippingPlanes = [];
  quad.material = edgeMat; edgeMat.uniforms.tC.value = t.c.texture; edgeMat.uniforms.tN.value = t.n.texture;
  edgeMat.uniforms.px.value.set(1 / t.c.width, 1 / t.c.height);
  renderer.setRenderTarget(t.e); renderer.clear(); renderer.render(quadScene, quadCam);
  quad.material = downMat; downMat.uniforms.tE.value = t.e.texture; downMat.uniforms.px.value.set(1 / t.e.width, 1 / t.e.height); downMat.uniforms.w.value = wgt;
  renderer.setRenderTarget(t.a); renderer.render(quadScene, quadCam);
}
const JOFF = [[-0.125, -0.375], [0.375, -0.125], [0.125, 0.375], [-0.375, 0.125], [0, 0], [0.25, 0.25], [-0.25, 0.25], [0.25, -0.25]];
const SHUTTER = 0.12 / 24;
// rect: screen pixels (origin top left); setup(dt, jitter) poses the scene and returns the camera
function renderView(key, rect, setup, opt = {}) {
  const t = targets(`${key}-${rect.w}x${rect.h}`, rect.w, rect.h);     // targets cached by size: as the magnifier grows it can't reuse a smaller target
  renderer.setRenderTarget(t.a); renderer.setClearColor(0x000000, 0); renderer.clear();
  for (let k = 0; k < JIT; k++) {
    const dt = JIT > 1 ? (k / (JIT - 1) - 0.5) * SHUTTER : 0;
    const r = setup(dt, JOFF[k % JOFF.length]);
    pass(t, r.cam, { ...opt, clip: r.clip || [] }, 1 / JIT);
  }
  quad.material = copyMat; copyMat.uniforms.tA.value = t.a.texture;
  copyMat.uniforms.fadeOn.value = 0;
  copyMat.uniforms.size.value.set(rect.w, rect.h); copyMat.uniforms.circ.value.set(rect.w / 2, rect.h / 2, opt.circle ? rect.w / 2 : 0);
  renderer.setRenderTarget(null); renderer.setViewport(rect.x, PY - rect.y - rect.h, rect.w, rect.h); renderer.setScissor(rect.x, PY - rect.y - rect.h, rect.w, rect.h); renderer.setScissorTest(true);
  renderer.render(quadScene, quadCam); renderer.setScissorTest(false); renderer.setViewport(0, 0, PX, PY);
}

// ---------- Camera: three tracks, two cuts (A: 0–33.4 outside; B: 33.4–46 inside the barrel, looking at the plug from the cabin side; C: 46–75 the exterior and the section) ----------
const mainCam = new THREE.PerspectiveCamera(18, PX / PY, 1, 40000);
const L_ = Math.log;
// [t, [az, el, ln(dist), target x, y, z, frame offset ox, oy]]
const CAM_A = track([
  [0.0, [18, 8, L_(20000), 0, 300, 0, -280, -20]],
  [8.0, [30, 8, L_(19000), 0, 500, 0, -300, -20]],
  [14.0, [12, 5, L_(9500), 0, 800, 900, -120, -20]],
  [24.0, [4, 2, L_(7200), 0, 800, 1200, -60, -20]],
  [33.4, [-8, 10, L_(8200), 0, 800, 1100, -60, -20]],
]);
const CAM_B = track([
  // 3/4 view from inside the barrel (az 210°): the wall panel reads as a panel — its curvature and edges visible against the liner — not a flat white void
  [33.4, [210, 6.5, L_(3028), 0, 855, 1607, 0, 0]],
  [46.0, [210, 6.5, L_(3028), 0, 855, 1607, 0, 0]],
]);
const CAM_C = track([
  [46.0, [28, 12, L_(19000), 0, 400, 0, -280, -20]],
  [54.0, [0, 2, L_(9000), 0, 800, 1000, -80, -20]],
  [64.0, [0, 2, L_(13000), 0, 800, 1200, -60, -20]],
  [68.0, [14, 6, L_(12000), 0, 600, 0, -280, -20]],
  [75.0, [18, 8, L_(14000), 0, 400, 0, -300, -20]],
]);
const tgtV = new THREE.Vector3();
function camAt(t, jit = [0, 0]) {
  const tr = t < K.wallIn[0] ? CAM_A : t < K.exterior ? CAM_B : CAM_C;
  const [az, el, ld, lx, ly, lz, ox, oy] = tr(t);
  const dist = Math.exp(ld);
  // the inside view is shot on a wider lens (34°) so the wall fits: the cut at 33.4 hides the change
  mainCam.fov = (t >= K.wallIn[0] && t < K.exterior) ? 34 : 18;
  tgtV.set(lx, ly, lz).applyMatrix4(root.matrixWorld);
  const a = az * Math.PI / 180, e = el * Math.PI / 180;
  mainCam.position.set(tgtV.x + Math.sin(a) * Math.cos(e) * dist, tgtV.y + Math.sin(e) * dist, tgtV.z + Math.cos(a) * Math.cos(e) * dist);
  mainCam.up.set(0, 1, 0); mainCam.lookAt(tgtV);
  mainCam.near = clamp(dist * 0.02, 0.15, 100); mainCam.far = 40000;
  mainCam.updateMatrixWorld();
  mainCam.setViewOffset(PX, PY, ox + jit[0], oy + jit[1], PX, PY); mainCam.updateProjectionMatrix();
  return mainCam;
}
// section plane (opening sweep): keep barrel-local x below c
const clipPlane = new THREE.Plane();
function sweepClip(t) {
  const c = lerp(-HALF - 100, HALF + 100, eio(seg(t, K.sweep[0], K.sweep[1])));
  clipPlane.set(V3(-1, 0, 0), c).applyMatrix4(root.matrixWorld); return c;
}
// ---------- 2D: paper, labels, subtitles ----------
const bg = document.getElementById('bg').getContext('2d');
const ov = document.getElementById('ov').getContext('2d');
function proj(v, cam = mainCam) { const p = v.clone().project(cam); return [(p.x + 1) / 2 * PX, (1 - p.y) / 2 * PY, p.z]; }
function drawPaper() {
  bg.fillStyle = PAPER; bg.fillRect(0, 0, PX, PY);
  bg.strokeStyle = 'rgba(20,20,20,0.04)'; bg.lineWidth = 1;
  for (let x = 0; x <= PX; x += 40) { bg.beginPath(); bg.moveTo(x + .5, 0); bg.lineTo(x + .5, PY); bg.stroke(); }
  for (let y = 0; y <= PY; y += 40) { bg.beginPath(); bg.moveTo(0, y + .5); bg.lineTo(PX, y + .5); bg.stroke(); }
  bg.strokeStyle = 'rgba(20,20,20,0.15)';
  for (let x = 40; x < PX; x += 200) for (let y = 40; y < PY; y += 200) { bg.beginPath(); bg.moveTo(x - 5, y + .5); bg.lineTo(x + 6, y + .5); bg.moveTo(x + .5, y - 5); bg.lineTo(x + .5, y + 6); bg.stroke(); }
}
// entry: traced left to right; exit: wiped left to right (out = 0..1)
let CAPTURE = null;                 // window.TEXTS: records the text on screen in this frame (a whole text is reported from its first frame and no longer once its exit starts)
function wipeText(c, text, x, y, p, font, color, spacing = 0, out = 0) {
  if (p <= 0 || out >= 1) return 0;
  if (CAPTURE && out <= 0) { const px = +(/(\d+(?:\.\d+)?)px/.exec(font) || [0, 20])[1]; const w = textW(text, font, spacing); CAPTURE.push({ id: text, text, x0: Math.round(x), y0: Math.round(y - px), x1: Math.round(x + w), y1: Math.round(y + px * 0.3) }); }
  c.save(); c.font = font; c.fillStyle = color; c.textBaseline = 'alphabetic';
  if (spacing) c.letterSpacing = spacing + 'px';
  const w = c.measureText(text).width;
  const x0 = x - 4 + (w + 8) * eio(out), x1 = x - 4 + (w + 8) * eo(p);
  c.beginPath(); c.rect(x0, y - 200, Math.max(0, x1 - x0), 260); c.clip();
  c.fillText(text, x, y); c.restore(); return w;
}
function textW(text, font, spacing = 0) { ov.save(); ov.font = font; if (spacing) ov.letterSpacing = spacing + 'px'; const w = ov.measureText(text).width; ov.restore(); return w; }
function badge(c, x, y, label, p, accent = false, r = 15) {
  if (p <= 0) return;
  const s = back(p, 2.2);
  c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2);
  if (accent) { c.fillStyle = ACC; c.fill(); c.fillStyle = '#fff'; } else { c.fillStyle = PAPER; c.fill(); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke(); c.fillStyle = INK; }
  c.font = `600 ${r * 1.08}px ${SANS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, 0, 1); c.restore();
}
function dot(c, x, y, col = INK, r = 3.2) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = col; c.fill(); }
function polyGrow(c, pts, p) {
  if (p <= 0) return null;
  const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(l); tot += l; }
  let rem = tot * clamp(p); c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); let end = pts[0];
  for (let i = 1; i < pts.length && rem > 0; i++) { const u = Math.min(1, rem / L[i - 1]); end = [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]; c.lineTo(end[0], end[1]); rem -= L[i - 1]; }
  c.stroke(); return end;
}
// labels that follow a part: label placed beside the anchor at (dx, dy), a horizontal run + a leader to the anchor; shown within t0..t1, traced on entry, wiped on exit
function tag(c, t, [t0, t1], anchor, { dx, dy, name, spec, accent = false, bars = null }) {
  const u = t - t0; if (u <= 0 || t >= t1 + 0.45) return;
  const out = seg(t, t1, t1 + 0.4);
  const col = accent ? ACC : INK;
  const nameFont = `600 21px ${SANS}`;
  const nw = textW(name, nameFont, 1.4);
  const left = dx < 0;                      // when the label is left of the anchor, right-align the text to the bend
  const lx = anchor[0] + dx, ly = anchor[1] + dy;
  const tx = left ? lx - nw : lx + 12;
  c.save(); c.globalAlpha = 1 - out * 0.15;
  c.strokeStyle = col; c.lineWidth = 1.3;
  const knee = [left ? lx + 8 : lx, ly - 7];
  polyGrow(c, [anchor, knee, [left ? tx - 10 : tx + nw + 10, ly - 7]].slice(0, 2), seg(u, 0, 0.35) * (1 - out));
  if (seg(u, 0.05, 0.2) > 0 && out < 1) dot(c, anchor[0], anchor[1], col, 3.4 * back(seg(u, 0.02, 0.18), 2));
  wipeText(c, name, tx, ly, seg(u, 0.18, 0.5), nameFont, col, 1.4, out);
  if (spec) wipeText(c, spec, tx, ly + 25, seg(u, 0.3, 0.7), `400 15px ${MONO}`, GRAPH, 0, out);
  if (bars) drawBars(c, tx, ly + (spec ? 40 : 18), bars, seg(u, 0.25, 0.6) * (1 - out));
  c.restore();
}
// signal bars: n = current bar count (may be fractional; bars go hollow one by one as they drop)
function drawBars(c, x, y, n, p) {
  if (p <= 0) return;
  c.save(); c.globalAlpha *= p;
  c.font = `500 12px ${MONO}`; c.fillStyle = FAINT; c.letterSpacing = '2px'; c.fillText('SIGNAL', x, y + 22);
  for (let i = 0; i < 5; i++) {
    const h = 6 + i * 4, bx = x + 74 + i * 11, by = y + 24 - h;
    const f = clamp(n - i);
    c.strokeStyle = INK; c.lineWidth = 1.2; c.strokeRect(bx + .5, by + .5, 7, h);
    if (f > 0) { c.fillStyle = INK; c.fillRect(bx + .5, by + .5 + h * (1 - f), 7, h * f); }
  }
  c.restore();
}
// radiation arcs: outward from the antenna segment, k = strength 0..1
function arcs(c, p, away, t, k) {
  if (k <= 0.01) return;
  const ang = Math.atan2(away[1], away[0]);
  c.save(); c.strokeStyle = ACC;
  for (let i = 0; i < 3; i++) {
    const ph = ((t * 0.8 + i / 3) % 1);
    const r = 26 + ph * 90 * (0.35 + 0.65 * k);
    c.globalAlpha = k * (1 - ph) * 0.9; c.lineWidth = 2.2 * (1 - ph) + 0.6;
    c.beginPath(); c.arc(p[0], p[1], r, ang - 0.8, ang + 0.8); c.stroke();
  }
  c.restore();
}
// dimension line (two screen-space endpoints, offset off along the normal)
function dimLine(c, a, b, off, text, p = 1, al = 1, ticks = 0) {
  if (p <= 0 || al <= 0) return;
  c.save(); c.globalAlpha = al;
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L * off, ny = dx / L * off;
  const A = [a[0] + nx, a[1] + ny], Bp = [b[0] + nx, b[1] + ny];
  const q1 = seg(p, 0, 0.3), q2 = seg(p, 0.15, 0.8), q3 = seg(p, 0.6, 1);
  c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = 1;
  if (off) { c.beginPath(); c.moveTo(a[0] + nx * 0.15, a[1] + ny * 0.15); c.lineTo(lerp(a[0] + nx * .15, A[0] + nx * .12, q1), lerp(a[1] + ny * .15, A[1] + ny * .12, q1));
    c.moveTo(b[0] + nx * 0.15, b[1] + ny * 0.15); c.lineTo(lerp(b[0] + nx * .15, Bp[0] + nx * .12, q1), lerp(b[1] + ny * .15, Bp[1] + ny * .12, q1)); c.stroke(); }
  const M0 = [(A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2];
  c.lineWidth = 1.25; c.beginPath(); c.moveTo(lerp(M0[0], A[0], ss(q2)), lerp(M0[1], A[1], ss(q2))); c.lineTo(lerp(M0[0], Bp[0], ss(q2)), lerp(M0[1], Bp[1], ss(q2))); c.stroke();
  const ux = dx / L, uy = dy / L;
  if (ticks && q2 > 0) { c.lineWidth = 1; for (let i = 0; i <= ticks; i++) { const f = i / ticks; if (Math.abs(f - 0.5) > ss(q2) / 2 + 1e-6) continue; const P0 = [lerp(A[0], Bp[0], f), lerp(A[1], Bp[1], f)], hl = i % 5 === 0 ? 7 : 4; c.beginPath(); c.moveTo(P0[0] - uy * hl, P0[1] + ux * hl); c.lineTo(P0[0] + uy * hl, P0[1] - ux * hl); c.stroke(); } }
  if (q2 >= 1) for (const [P0, s] of [[A, 1], [Bp, -1]]) { c.beginPath(); c.moveTo(P0[0], P0[1]); c.lineTo(P0[0] + s * ux * 11 + uy * 3.5, P0[1] + s * uy * 11 - ux * 3.5); c.lineTo(P0[0] + s * ux * 11 - uy * 3.5, P0[1] + s * uy * 11 + ux * 3.5); c.closePath(); c.fill(); }
  if (q3 > 0 && text) {
    let ang = Math.atan2(dy, dx); if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
    c.translate(M0[0], M0[1]); c.rotate(ang);
    c.font = `500 18px ${MONO}`; const tw = c.measureText(text).width; c.fillStyle = PAPER; c.fillRect(-tw / 2 - 8, -12, tw + 16, 24);
    c.globalAlpha = al * ss(q3); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 0, 1);
  }
  c.restore();
}
// hatch pattern (the same as the plastic breaks), used for the "through the break" transition
function hatchFill(c, clipFn) {
  c.save(); c.beginPath(); clipFn(c); c.clip('evenodd');
  c.fillStyle = '#e0e0dc'; c.fillRect(0, 0, PX, PY);
  c.strokeStyle = '#8f8f8b'; c.lineWidth = 1.1;
  c.beginPath(); for (let k = -PY; k < PX + PY; k += 5) { c.moveTo(k, 0); c.lineTo(k - PY, PY); } c.stroke();
  c.restore();
}
// subtitles: bottom left, one Chinese line and one English line on a paper-coloured backing (clear of the subject: the main composition stays at y < 900)
// subtitles: bottom left, one English line on a paper-coloured plate with a
// thin ink rule on the left; the subject is composed above the subtitle band.
function subtitles(c, t) {
  if (!SUBS || NOSUB) return;
  const s = CUES.find(x => t >= x.t0 && t < x.t1); if (!s) return;
  const a = Math.min(1, (t - s.t0) / 0.12, (s.t1 - t) / 0.12);
  const f = `500 30px ${SANS}`;
  const w = textW(s.en, f, 0.3);
  c.save(); c.globalAlpha = clamp(a);
  c.fillStyle = 'rgba(246,245,240,0.88)'; c.fillRect(48, 956, w + 36, 64);
  c.fillStyle = INK; c.fillRect(48, 956, 3, 64);
  c.font = f; c.letterSpacing = '0.3px'; c.fillStyle = INK; c.fillText(s.en, 70, 1000);
  c.restore();
}
// ---------- Each frame: 3D main view + 2D labels ----------
const pm = v => proj(v);
const plugAt = (x, y, z) => pm(V3(x + plugG.position.x, y + plugG.position.y, z + plugG.position.z));
const doorAt = (x, y, z) => pm(V3(x + doorG.position.x, y + doorG.position.y, z + doorG.position.z));
const wallAt = (x, y, z) => pm(V3(x + wallG.position.x, y + wallG.position.y, z + wallG.position.z));
function overlay(t, c) {
  // —— footnote: the model's honesty note (top right, from the sweep on)
  {
    const s = 'PLUG GEOMETRY ILLUSTRATIVE  ·  FUSELAGE Ø 3.76 m (BOEING)';
    wipeText(c, s, PX - 64 - textW(s, `400 12px ${MONO}`, 1.6), 60, seg(t, 2.0, 2.6), `400 12px ${MONO}`, FAINT, 1.6, seg(t, 74.4, 75.0));
  }
  // —— opening: the section plane sweeps across the barrel
  const sw = seg(t, K.sweep[0], K.sweep[1]);
  if (sw > 0 && sw < 1) {
    const x = lerp(-HALF - 100, HALF + 100, eio(sw)), al = Math.min(1, sw * 8, (1 - sw) * 8);
    const cs = [[x, -R, R], [x, R, R], [x, R, -R], [x, -R, -R]].map(p => pm(V3(...p)));
    c.save(); c.globalAlpha = al; c.strokeStyle = '#8f8e8a'; c.lineWidth = 1; c.setLineDash([5, 4]);
    c.beginPath(); cs.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.stroke(); c.setLineDash([]);
    c.font = `500 12px ${MONO}`; c.fillStyle = FAINT; c.letterSpacing = '2px'; c.fillText('SECTION', Math.max(cs[0][0], cs[3][0]) + 10, (cs[0][1] + cs[3][1]) / 2 + 4); c.restore();
  }
  // —— S1 title: what the film is about, left column, one accent word
  {
    const [q0, q1] = K.title, f = `600 64px ${SANS}`, out = seg(t, q1, q1 + 0.45);
    wipeText(c, 'WHAT A DOOR', 110, 300, seg(t, q0, q0 + 0.5), f, INK, 0.5, out);
    const w1 = textW('PLUG ', f, 0.5);
    wipeText(c, 'PLUG ', 110, 374, seg(t, q0 + 0.25, q0 + 0.6), f, ACC, 0.5, out);
    wipeText(c, 'ACTUALLY IS', 110 + w1, 374, seg(t, q0 + 0.45, q0 + 0.9), f, INK, 0.5, out);
  }
  // —— the cutout the wing sits ahead of ("behind the wing" is carried here, not by a second tag)
  tag(c, t, [5.5, 14.3], pm(V3(...P.cutout)), { dx: 200, dy: -120, name: 'MID-CABIN EXIT', spec: 'OPTIONAL · BEHIND THE WING' });
  // —— S2 the active door (high-density layout)
  if (doorG.visible) {
    tag(c, t, [K.doorIn, K.doorOut], doorAt(0, 1560, 1130), { dx: 200, dy: -120, name: 'ACTIVE EXIT DOOR', spec: '≈ 220 SEATS · HIGH-DENSITY' });
  }
  // —— S3 the plug seats, then the wall closes over it (the tag names the panel as it slides in, and ends at the cut inside)
  tag(c, t, [K.plugIn[0], K.wallIn[0]], plugAt(0, 1560, 1130), { dx: 180, dy: -100, name: 'MID EXIT DOOR PLUG', spec: '63 LB · STRUCTURAL PANEL', accent: true });
  if (wallG.visible) {
    tag(c, t, [K.wallIn[0], 46.0], wallAt(-600, 855, 1607), { dx: -260, dy: 80, name: 'INTERIOR WALL', spec: 'HIDES THE PLUG' });
    tag(c, t, [K.wallIn[0] + 0.4, 46.0], wallAt(...P.win), { dx: 200, dy: -60, name: 'WINDOW' });
  }
  // —— S4 from the outside it looks like solid fuselage
  {
    const e0 = K.exterior, f = `600 54px ${SANS}`, out = seg(t, 54.0, 54.45);
    wipeText(c, 'FROM THE OUTSIDE,', 110, 300, seg(t, e0, e0 + 0.5), f, INK, 0.5, out);
    wipeText(c, 'IT LOOKS LIKE', 110, 364, seg(t, e0 + 0.25, e0 + 0.7), f, INK, 0.5, out);
    wipeText(c, 'SOLID FUSELAGE.', 110, 428, seg(t, e0 + 0.5, e0 + 0.95), f, INK, 0.5, out);
  }
  // —— S5 the section: twelve stop pads light one by one
  if (t >= K.section && t < K.dimIn[0] + 0.6) {
    const n = padsLit(t);
    c.save(); c.font = `500 20px ${MONO}`; c.fillStyle = INK; c.letterSpacing = '2px';
    c.fillText(`STOP PADS  ${n} / 12`, 110, 180); c.restore();
    // the 3D pads sit behind the seated plug, so the section draws them as a
    // schematic layer: twelve squares on the plug's rim, lighting one by one
    const padA = eio(seg(t, K.section, K.section + 1));
    STOPS.forEach(([x, th], i) => {
      const [sx, sy] = pm(V3(x, (R - 60) * Math.sin(th), (R - 60) * Math.cos(th)));
      c.save(); c.globalAlpha = padA;
      c.fillStyle = i < n ? ACC : PAPER; c.fillRect(sx - 13, sy - 13, 26, 26);
      c.strokeStyle = INK; c.lineWidth = 1.5; c.strokeRect(sx - 13, sy - 13, 26, 26);
      c.restore();
    });
    tag(c, t, [K.padsStart, 68.0], pm(V3(0, (R - 60) * Math.sin(CUT_TH1), (R - 60) * Math.cos(CUT_TH1))), { dx: 200, dy: -80, name: '12 STOP PADS', spec: 'THE PLUG’S RIM BEARS ON THEM', accent: true });
    // cabin-pressure arrows: three 2D arrows pushing the plug against its pads
    const pc = plugAt(0, 800, 1900);
    for (let i = 0; i < 3; i++) {
      const ak = seg(t, 59.0 + i * 0.4, 59.0 + i * 0.4 + 0.6);
      if (ak <= 0) continue;
      const y = pc[1] - 60 + i * 60, x0 = pc[0] - 340, x1 = pc[0] - 30;
      c.save(); c.strokeStyle = INK; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x0, y); c.lineTo(lerp(x0, x1, ak), y); c.stroke();
      if (ak > 0.9) { c.fillStyle = INK; c.beginPath(); c.moveTo(x1, y); c.lineTo(x1 - 12, y - 6); c.lineTo(x1 - 12, y + 6); c.closePath(); c.fill(); }
      c.restore();
    }
    if (t >= 59.0) {
      c.save(); c.font = `500 18px ${MONO}`; c.fillStyle = INK; c.letterSpacing = '2px';
      c.fillText('CABIN PRESSURE', pc[0] - 340, pc[1] - 90); c.restore();
    }
  }
  // —— the fuselage diameter, measured at the barrel's open end (fades out before the end card)
  if (t >= K.dimIn[0]) {
    const a = pm(V3(-HALF, R, 0)), b = pm(V3(-HALF, -R, 0));
    dimLine(c, a, b, 40, 'Ø 3.76 m', seg(t, K.dimIn[0], K.dimIn[1]), 1 - eio(seg(t, K.card - 1, K.card)));
  }
  // —— end card: the title block
  if (t >= K.card) titleBlock(c, t - K.card, 110, 650, true);
}
function overlayTexts(T, c) { overlay(T, c); }
// drawing title block: full = title / style / source, three rows; the user's
// film carries no LemoLab credit and no copy of the demo's card.
function titleBlock(c, u, x, y, full) {
  const rows = full ? [
    ['TITLE', 'WHAT A DOOR PLUG ACTUALLY IS'],
    ['STYLE', 'LINE-ART CUTAWAY'],
    ['SOURCE', 'NTSB AIR-25-04'],
  ] : [['SOURCE', 'NTSB AIR-25-04']];
  const RH = 62, LW = 104, WD = full ? 905 : 560, H_ = rows.length * RH;
  c.save(); c.strokeStyle = INK;
  const g = eo(seg(u, 0, 0.45));                           // heavy outer frame, thin inner cells: the same line-weight rules as the line art
  c.globalAlpha = g; c.fillStyle = PAPER; c.fillRect(x, y, WD, H_); c.globalAlpha = 1;  // opaque paper: the block must read over the barrel, not through it
  c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + WD * g, y); c.moveTo(x, y + H_); c.lineTo(x + WD * g, y + H_); c.stroke();
  const gv = eo(seg(u, 0.2, 0.55));
  c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + H_ * gv); c.moveTo(x + WD, y); c.lineTo(x + WD, y + H_ * gv); c.stroke();
  c.lineWidth = 1; c.beginPath(); c.moveTo(x + LW, y); c.lineTo(x + LW, y + H_ * gv);
  for (let i = 1; i < rows.length; i++) { c.moveTo(x, y + i * RH); c.lineTo(x + WD * eo(seg(u, 0.25 + i * 0.08, 0.6 + i * 0.08)), y + i * RH); }
  c.stroke(); c.restore();
  rows.forEach(([lab, en], i) => {
    const by = y + i * RH + RH / 2, d = 0.35 + i * 0.22;
    wipeText(c, lab, x + 18, by + 5, seg(u, d, d + 0.3), `500 13px ${MONO}`, FAINT, 2.4);
    wipeText(c, en, x + LW + 22, by + 8, seg(u, d + 0.1, d + 0.55), `600 22px ${SANS}`, INK, 1.2);
  });
}
// ---------- Compositing ----------
function frameAt(T) {
  drawPaper();
  ov.clearRect(0, 0, PX, PY);
  if (!NOGL) {
    renderer.setRenderTarget(null); renderer.setClearColor(0xffffff, 0); renderer.clear();
    renderView('main', { x: 0, y: 0, w: PX, h: PY }, (dt, j) => {
      const tt = clamp(T + dt, 0, FILM); setScene(tt);
      const clip = tt < K.sweep[1] + 0.05 ? (sweepClip(tt), [clipPlane]) : [];
      return { cam: camAt(tt, j), clip };
    }, {});
  }
  setScene(T); camAt(T);
  overlay(T, ov);
  if (!NOSUB) subtitles(ov, T);
}

// ---------- Sound events (whole-film time minus the segment start) ----------
function buildEV() {
  const ev = [];
  ev.push({ t: K.sweep[0], type: 'sweep', d: K.sweep[1] - K.sweep[0], pan: 0.2, pan1: 0.4 });
  ev.push({ t: K.title[0], type: 'type', d: 0.8, pan: -0.6 });
  ev.push({ t: K.doorIn, type: 'tick', pan: 0.2, accent: true });
  ev.push({ t: K.doorOut, type: 'lift', d: 1.4, pan: 0 });
  ev.push({ t: K.plugIn[0], type: 'zip', d: K.plugIn[1] - K.plugIn[0], pan: 0 });
  ev.push({ t: T.plugSeated, type: 'seat', pan: 0.1, v: 0.8 });
  ev.push({ t: K.wallIn[0], type: 'tick', pan: -0.2 });
  ev.push({ t: K.exterior, type: 'type', d: 1.0, pan: -0.6 });
  ev.push({ t: K.section, type: 'tick', pan: 0 });
  for (let i = 0; i < 12; i++) ev.push({ t: K.padsStart + i * K.padsStep, type: 'tick', pan: i % 2 ? 0.3 : -0.3, accent: true });
  ev.push({ t: K.dimIn[0], type: 'ruler', d: K.dimIn[1] - K.dimIn[0], pan: -0.3 });
  ev.push({ t: K.card, type: 'ruler', d: 0.55, pan: -0.5 });
  ev.push({ t: K.card + 0.35, type: 'type', d: 1.0, pan: -0.5 });
  return ev.filter(e => e.t >= FROM && e.t < TO).sort((a, b) => a.t - b.t).map(e => ({ ...e, t: +(e.t - FROM).toFixed(4) }));
}
window.DUR = +(TO - FROM).toFixed(4);
// readcheck: runs only the 2D label layer (no 3D render) to collect on-screen text; subtitles go in the .srt, not here
window.TEXTS = (t) => { const T = FROM + t; CAPTURE = []; setScene(T); camAt(T); ov.clearRect(0, 0, PX, PY); overlayTexts(T, ov); const r = CAPTURE; CAPTURE = null; return r; };
window.SUBCHECK = null;
await Promise.all([`600 20px "Plex Sans"`, `500 20px "Plex Sans"`, `400 20px "Plex Mono"`, `500 20px "Plex Mono"`].map(f => document.fonts.load(f, 'AB')));
await document.fonts.ready;
window.SUBCHECK = (() => {
  const m = document.createElement('canvas').getContext('2d');
  m.font = '500 30px "Plex Sans", sans-serif';
  const safe = 1500;
  const cues = CUES.map(c => {
    const we = Math.round(m.measureText(c.en).width);
    return { id: c.id, we, ok: we <= safe, en: c.en };
  });
  return { safe, cues, ok: cues.every(c => c.ok) };
})();
window.render = (t) => frameAt(FROM + t);
window.EV = buildEV();
window.render(0);
window.READY = true;


