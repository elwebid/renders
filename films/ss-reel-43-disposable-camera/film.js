// Disposable camera - Silicon Sagas Reel 43. Precise-mechanism (signature
// format), portrait 1080x1920, 30 s. Native engine: three.js soft-cel
// shader + own-colour outline pass (engine/outline.js, copied via Reel 40
// precise-mechanism; Rule 2, no downgrade; core/ and styles/ untouched).
// Score/mix/headline/caption pipeline follows Reel 40. Bright off-white
// paper, never dark. Generic stylised disposable-camera artwork only,
// names in plain typography, no Fujifilm/Kodak logo artwork or trade
// dress copied, never a real photo. Signature: hook claim big Anton
// frame 1 (438/572, slip 706, yellow offset shadow), camera large and in
// motion (wheel turns, flash charges, shutter fires on a 2.5 s loop),
// either/or question spoken + shown 21.15 s before the payoff, end card
// 27.90-30.0 morphing back into the hook frame. Eye trace: focal subject
// stays centre-third at every cut (text top, subject centre); elements
// slide in, never teleport. Story: threw away the camera -> QuickSnap
// 1986, Kodak follows -> 27 shots -> turn, charge, wait for the light ->
// no screen, shot blind -> whole camera to the lab, days tick ->
// prints or phone photos? -> prints return, camera bought again -> loop.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, lerp, seg, E } from './ease.js';
import { makeOutline } from './engine/outline.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 2.85, 7.0, 9.3, 13.8, 16.65, 21.15, 23.20, 27.90];
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 2.85, text: 'You threw away the camera to see your photos.' },
  { id: 'v2', t: 2.85, end: 7.0, text: 'Fujifilm launched the QuickSnap in 1986. Kodak followed a year later.' },
  { id: 'v3', t: 7.0, end: 9.3, text: 'You got 27 shots. That was it.' },
  { id: 'v4', t: 9.3, end: 13.8, text: 'Turn the thumb wheel, charge the flash, and wait for the little light.' },
  { id: 'v5', t: 13.8, end: 16.65, text: 'There was no screen, and no way to check the shot.' },
  { id: 'v6', t: 16.65, end: 21.15, text: 'When the counter reached zero, you handed the whole camera to the lab.' },
  { id: 'v7', t: 21.15, end: 23.20, text: 'Prints or phone photos?' },
  { id: 'v8', t: 23.20, end: 27.90, text: 'The prints came back days later. Now a new generation is buying them again.' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));
const PAL = { paper: '#F3F0EA', plate: '#EAE4D6', neutral: '#DDD8CF', shell: '#CFC9BB',
  ink: '#25282D', grey: '#7A756D', power: '#E6B94F', trans: '#79B09F', reg: '#8A97D4',
  accent: '#E8472A', screen: '#C3CDE9', white: '#FAF8F3', key: '#F1EDE2',
  media: '#3A3F47', metal: '#E8E4DA', glass: '#5E7FA6', shiny: '#D9E2EC',
  pink: '#E8A0BF', cyan: '#8FD0D8', violet: '#B7A6E0', cream: '#F6E7C8',
  teal: '#3FA7A0', titlebar: '#3B6EA5', taskbar: '#D8D3C8', folder: '#F2C230', skin: '#E8B48C' };
THREE.ColorManagement.enabled = false;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.setClearColor(new THREE.Color(PAL.paper), 1);
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, W / H, 10, 3000);
const LIGHT = new THREE.Vector3(-0.55, 1.0, 0.45).normalize();
const lightView = { value: new THREE.Vector3() };
const celVS = `varying vec3 vN; varying vec3 vW;
  void main(){ vN = normalize(normalMatrix * normal);
    vec4 wp = modelMatrix * vec4(position, 1.); vW = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp; }`;
const celFS = `uniform vec3 colA, colB, Ld, O; uniform float R, cut;
  varying vec3 vN; varying vec3 vW;
  vec3 cel(vec3 col, float d){
    float lit = smoothstep(0.02, 0.30, d);
    float deep = smoothstep(-0.55, -0.05, d);
    vec3 shade = col * vec3(.80, .80, .86) * mix(.90, 1., deep);
    vec3 c = mix(shade, col, lit);
    return mix(c, min(col * 1.04 + .015, vec3(1.)), smoothstep(.85, .97, d) * .6);
  }
  void main(){
    float dd = distance(vW, O);
    float k = 1. - smoothstep(R - .05, R + .05, dd);
    float rim = smoothstep(R - .55, R - .04, dd) * k;
    vec3 col = mix(colA, colB, k);
    col = mix(col, min(colB * 1.10 + .10, vec3(1.)), rim * .55);
    vec3 n = normalize(vN);
    if (!gl_FrontFacing) { n = -n; }
    gl_FragColor = vec4(cel(col, dot(n, Ld)), 1.);
  }`;
const parts = [];
function mat(hex) {
  return new THREE.ShaderMaterial({
    uniforms: { colA: { value: new THREE.Color(PAL.neutral) },
      colB: { value: new THREE.Color(hex) }, Ld: lightView,
      O: { value: new THREE.Vector3() }, R: { value: 1e3 }, cut: { value: 0 } },
    vertexShader: celVS, fragmentShader: celFS, side: THREE.DoubleSide });
}
function add(parent, geo, hex, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat(hex));
  m.position.set(x, y, z);
  m.userData.nm = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
  m.userData.base = new THREE.Color(hex);
  parent.add(m); parts.push(m); return m;
}
const rbox = (w, h, d, r = 2) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, d / 2 - .01));
function setCol(mesh, hex) {
  mesh.material.uniforms.R.value = 1e3;
  mesh.material.uniforms.colB.value.set(hex);
}
const texCache = {};
function letterPlane(parent, ch, x, y, z, s = 4.4, col = '#25282D') {
  const key = ch + col;
  if (!texCache[key]) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x2 = c.getContext('2d');
    x2.font = `700 ${ch.length > 6 ? 34 : ch.length > 4 ? 44 : ch.length > 2 ? 60 : ch.length > 1 ? 76 : 128}px Archivo`;
    x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillStyle = col;
    x2.fillText(ch, 128, 134);
    texCache[key] = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s),
    new THREE.MeshBasicMaterial({ map: texCache[key], transparent: true }));
  m.position.set(x, y, z); m.layers.set(1); parent.add(m); return m;
}
const outline = makeOutline(renderer, scene, camera, W, H, PAL, parts);
const ov = document.getElementById('ov').getContext('2d');
const YEL = '#F2C230';
function headline(str, y, size, p) {
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6);
  ov.font = `${size}px Anton`; ov.textAlign = 'center'; ov.textBaseline = 'middle';
  const x = 540 + (1 - E(p)) * 26;
  ov.fillStyle = YEL; ov.fillText(str, x + 9, y + 9);
  ov.fillStyle = PAL.ink; ov.fillText(str, x, y); ov.restore();
}
function slip(str, x, y, size, p, tilt = -0.03) {
  if (p <= 0) return;
  ov.save(); ov.font = `${size}px ArchivoBlack`;
  const w = ov.measureText(str).width + 64, h = size * 1.72;
  const sx = x - (1 - E(p)) * 700;
  ov.translate(sx, y); ov.rotate(tilt);
  ov.fillStyle = YEL; ov.fillRect(-w / 2 + 14, -h / 2 + 14, w, h);
  ov.fillStyle = '#FFFFFF'; ov.strokeStyle = PAL.ink; ov.lineWidth = 6;
  ov.beginPath(); ov.rect(-w / 2, -h / 2, w, h); ov.fill(); ov.stroke();
  ov.fillStyle = PAL.ink; ov.textAlign = 'center'; ov.textBaseline = 'middle';
  ov.fillText(str, 0, size * .04); ov.restore();
}
function label(str, x, y, p, align = 'center', col = PAL.ink, size = 29) {
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6);
  ov.font = `400 ${size}px NotoSansMono`; ov.textAlign = align; ov.textBaseline = 'middle';
  ov.fillStyle = col; ov.fillText(str, x, y); ov.restore();
}
function leader(x0, y0, x1, y1, p, dotCol = PAL.accent) {
  if (p <= 0) return;
  ov.save(); ov.strokeStyle = PAL.ink; ov.lineWidth = 3; ov.setLineDash([2, 10]);
  ov.lineCap = 'round'; ov.globalAlpha = clamp(p * 1.6);
  ov.beginPath(); ov.moveTo(x0, y0);
  ov.lineTo(lerp(x0, x1, E(p)), lerp(y0, y1, E(p))); ov.stroke();
  ov.setLineDash([]); ov.fillStyle = dotCol;
  ov.beginPath(); ov.arc(x1, y1, 8, 0, 7); ov.fill(); ov.restore();
}
function stamp(str, x, y, p, col = PAL.accent, size = 54) {
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6);
  ov.translate(x, y); ov.rotate(-.12); ov.scale(1 + (1 - E(p)) * .8, 1 + (1 - E(p)) * .8);
  ov.font = `${size}px Anton`; const w = ov.measureText(str).width + 44;
  ov.fillStyle = 'rgba(255,255,255,.9)';
  ov.beginPath(); ov.roundRect(-w / 2, -size * .78, w, size * 1.56, 10); ov.fill();
  ov.strokeStyle = col; ov.lineWidth = 6;
  ov.beginPath(); ov.roundRect(-w / 2, -size * .78, w, size * 1.56, 10); ov.stroke();
  ov.fillStyle = col; ov.textAlign = 'center'; ov.textBaseline = 'middle'; ov.fillText(str, 0, 3);
  ov.restore();
}
function tickMark(cx, cy, r, p, col = PAL.trans) {
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6);
  ov.strokeStyle = col; ov.lineWidth = r * .24; ov.lineCap = 'round'; ov.lineJoin = 'round';
  ov.beginPath();
  ov.moveTo(cx - r * .8, cy + r * .05);
  ov.lineTo(cx - r * .25, cy + r * .62);
  ov.lineTo(cx + r * .85, cy - r * .62);
  ov.stroke(); ov.restore();
}
function crossOut(x, y, w, h, p) {
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6);
  ov.strokeStyle = PAL.accent; ov.lineWidth = 11; ov.lineCap = 'round';
  ov.beginPath();
  ov.moveTo(x - w / 2, y - h / 2); ov.lineTo(lerp(x - w / 2, x + w / 2, E(p)), lerp(y - h / 2, y + h / 2, E(p)));
  ov.moveTo(x + w / 2, y - h / 2); ov.lineTo(lerp(x + w / 2, x - w / 2, E(p)), lerp(y - h / 2, y + h / 2, E(p)));
  ov.stroke(); ov.restore();
}
function wave(x0, x1, y, amp, cycles, t, p, col = PAL.accent, lw = 7, jag = 0) {
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6);
  ov.strokeStyle = col; ov.lineWidth = lw; ov.lineCap = 'round'; ov.lineJoin = 'round';
  ov.beginPath();
  const N = 90, xe = lerp(x0, x1, E(p));
  for (let i = 0; i <= N; i++) {
    const u = i / N, x = lerp(x0, xe, u);
    const ph = u * cycles * Math.PI * 2 - t * Math.PI * 2;
    let yy = y + Math.sin(ph) * amp * Math.sin(Math.PI * Math.min(1, u * 1.15));
    if (jag) yy += Math.sin(ph * 3.7) * amp * jag;
    i ? ov.lineTo(x, yy) : ov.moveTo(x, yy);
  }
  ov.stroke(); ov.restore();
}
function arcs(cx, cy, t, p, col = PAL.accent, flip = 1) {
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6);
  ov.strokeStyle = col; ov.lineWidth = 9; ov.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const r = 34 + i * 30 + Math.sin(Math.PI * 2 * t / 2 + i) * 4;
    ov.beginPath();
    if (flip > 0) ov.arc(cx, cy, r, -Math.PI * .38, Math.PI * .38);
    else ov.arc(cx, cy, r, Math.PI * .62, Math.PI * 1.38);
    ov.stroke();
  }
  ov.restore();
}
function vsChip(cx, cy, r, p) {
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6);
  ov.fillStyle = '#FFFFFF'; ov.strokeStyle = PAL.ink; ov.lineWidth = 5;
  ov.beginPath(); ov.arc(cx, cy, r, 0, 7); ov.fill(); ov.stroke();
  ov.fillStyle = PAL.accent; ov.font = `${Math.round(r)}px Anton`;
  ov.textAlign = 'center'; ov.textBaseline = 'middle';
  ov.fillText('VS', cx, cy + r * .06); ov.restore();
}
function drawCue(t) {
  ov.fillStyle = '#FFFFFF'; ov.strokeStyle = PAL.ink; ov.lineWidth = 3;
  ov.beginPath(); ov.roundRect(250, 300, 580, 34, 8); ov.fill(); ov.stroke();
  ov.font = '400 25px NotoSansMono'; ov.textAlign = 'center'; ov.textBaseline = 'middle';
  ov.fillStyle = PAL.ink;
  ov.fillText('Sources: Wikipedia · Fujifilm · Asahi', 540, 318);
  const cue = CUES.find(c => t >= c.t - .05 && t < c.end);
  ov.fillStyle = YEL; ov.beginPath(); ov.roundRect(50, 1286, 1008, 142, 14); ov.fill();
  ov.fillStyle = '#FFFFFF'; ov.strokeStyle = PAL.ink; ov.lineWidth = 3;
  ov.beginPath(); ov.roundRect(36, 1272, 1008, 142, 14); ov.fill(); ov.stroke();
  if (!cue) return;
  const words = cue.text.split(' '), times = WORDS[cue.id] || words.map((_, i) => i * .3);
  const wrap = size => {
    ov.font = `650 ${size}px Archivo`;
    const ls = []; let cur = [];
    for (const w of words) {
      if (ov.measureText([...cur, w].join(' ')).width > 920 && cur.length) { ls.push(cur); cur = [w]; }
      else cur.push(w);
    }
    if (cur.length) ls.push(cur);
    return ls;
  };
  ov.textAlign = 'left'; ov.textBaseline = 'middle';
  let size = 43, lines = wrap(size);
  for (const s of [38, 34, 32, 28]) {
    if (lines.length <= 2 && !(lines.length === 2 && lines[1].length === 1)) break;
    size = s; lines = wrap(s);
  }
  let idx = 0; ov.fillStyle = PAL.ink;
  lines.forEach((lineWords, li) => {
    let x = 78;
    const y = lines.length === 1 ? 1346 : lines.length === 2 ? 1322 + li * 52 : 1306 + li * 42;
    for (const w of lineWords) {
      if (t >= cue.t + (times[idx] ?? idx * .3)) ov.fillText(w, x, y);
      x += ov.measureText(w + ' ').width; idx++;
    }
  });
}
const bob = t => Math.sin(Math.PI * t);
function cam(az, el, dist, ty = -20) {
  camera.position.set(Math.sin(az) * Math.cos(el) * dist,
    ty + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
  camera.lookAt(0, ty, 0);
  lightView.value.copy(LIGHT).transformDirection(camera.matrixWorldInverse);
}
// ---- generic disposable-camera mechanism objects (colour = system:
// yellow flash energy, green film path, violet counter/wheel control,
// accent red-orange shutter protagonist) ----
function buildCamera(sleeveCol, stripeCol, name) {
  const g = new THREE.Group();
  add(g, rbox(124, 74, 20, 6), PAL.white, 0, 0, 0);                 // body
  add(g, rbox(124, 46, 21.5, 4), sleeveCol, 0, -13, 0);             // cardboard sleeve
  add(g, rbox(124, 7, 22, 2), stripeCol, 0, 6.5, 0);                // sleeve stripe
  add(g, rbox(124, 6, 22, 2), stripeCol, 0, -32, 0);
  add(g, rbox(21, 13, 3, 2), PAL.media, -43, 23, 10.5);             // viewfinder
  add(g, rbox(13, 7, 1.6, 1), PAL.glass, -43, 23, 12.2);
  const flash = add(g, rbox(30, 17, 3, 2), PAL.cream, 39, 21, 10.5); // flash window
  for (let i = -1; i <= 1; i++) add(g, rbox(26, 2, 1.2, .6), PAL.neutral, 39, 21 + i * 5, 12.3);
  const ready = add(g, new THREE.SphereGeometry(3.4, 12, 10), PAL.grey, 59, 21, 11);
  add(g, new THREE.CylinderGeometry(19, 19, 7, 28).rotateX(Math.PI / 2), PAL.media, -6, -4, 11);
  add(g, new THREE.CylinderGeometry(14.5, 14.5, 8.5, 28).rotateX(Math.PI / 2), PAL.ink, -6, -4, 11.5);
  add(g, new THREE.CylinderGeometry(9.5, 9.5, 9.5, 24).rotateX(Math.PI / 2), PAL.glass, -6, -4, 12);
  add(g, new THREE.SphereGeometry(3, 10, 8), PAL.white, -10, 1, 16.5);
  const shutter = add(g, new THREE.CylinderGeometry(8, 9, 6, 18), PAL.accent, 34, 39, 0);
  const wheel = new THREE.Group(); wheel.position.set(55, 34, -3); g.add(wheel);
  add(wheel, new THREE.CylinderGeometry(11, 11, 6, 20).rotateX(Math.PI / 2), PAL.reg, 0, 0, 0);
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    add(wheel, rbox(3.4, 4.6, 6.4, 1), PAL.reg, Math.sin(a) * 11.5, Math.cos(a) * 11.5, 0).rotation.z = -a;
  }
  add(g, rbox(19, 12, 3, 2), PAL.white, 13, 24, 10.5);              // counter window
  if (name) letterPlane(g, name, 33, -20, 12.4, 50, '#FFFFFF');
  letterPlane(g, '27', 13, 24, 13, 15);
  return { g, flash, ready, shutter, wheel };
}
function buildCameraBack(sleeveCol) {
  const g = new THREE.Group();
  add(g, rbox(124, 74, 20, 6), PAL.white, 0, 0, 0);
  add(g, rbox(124, 46, 21.5, 4), sleeveCol, 0, -13, 0);
  add(g, rbox(124, 7, 22, 2), PAL.power, 0, 6.5, 0);
  add(g, rbox(18, 11, 3, 2), PAL.media, -43, 23, 10.5);             // eyepiece
  add(g, rbox(19, 12, 3, 2), PAL.white, 13, 24, 10.5);
  letterPlane(g, '12', 13, 24, 13, 15);
  const wheel = new THREE.Group(); wheel.position.set(55, 34, -3); g.add(wheel);
  add(wheel, new THREE.CylinderGeometry(11, 11, 6, 20).rotateX(Math.PI / 2), PAL.reg, 0, 0, 0);
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    add(wheel, rbox(3.4, 4.6, 6.4, 1), PAL.reg, Math.sin(a) * 11.5, Math.cos(a) * 11.5, 0).rotation.z = -a;
  }
  return { g, wheel };
}
function buildFilmStrip() {
  const g = new THREE.Group();
  add(g, rbox(154, 30, 3.5, 2), PAL.media, 0, 0, 0);
  const frames = [];
  for (let i = 0; i < 9; i++) {
    const f = add(g, rbox(13.5, 18, 1.6, 1), PAL.neutral, -64 + i * 16, 0, 2.2);
    frames.push(f);
  }
  for (let i = 0; i < 18; i++) {
    add(g, rbox(4, 3, 1.2, .6), PAL.cream, -68 + i * 8, 12.4, 2);
    add(g, rbox(4, 3, 1.2, .6), PAL.cream, -68 + i * 8, -12.4, 2);
  }
  return { g, frames };
}
function buildPrint(skyCol, groundCol) {
  const g = new THREE.Group();
  add(g, rbox(58, 70, 3, 2), PAL.white, 0, 0, 0);
  add(g, rbox(48, 48, 1.6, 1), skyCol, 0, 6, 1.8);
  add(g, new THREE.CylinderGeometry(6, 6, 1.8, 18).rotateX(Math.PI / 2), PAL.power, -14, 19, 2.8);
  add(g, rbox(48, 15, 1.8, 1), groundCol, 0, -10.5, 2.8);
  [[-8, PAL.accent], [9, PAL.titlebar]].forEach(([x, col]) => {
    add(g, new THREE.SphereGeometry(4.6, 12, 10), PAL.skin, x, 2, 3.4);
    add(g, rbox(8.5, 13, 2, 2.5), col, x, -8, 3.4);
  });
  return { g };
}
function buildPhone() {
  const g = new THREE.Group();
  add(g, rbox(46, 92, 6, 6), PAL.media, 0, 0, 0);
  add(g, rbox(40, 82, 2, 3), PAL.cyan, 0, 0, 3.4);
  add(g, rbox(40, 34, 1.4, 1), PAL.trans, 0, -18, 4.6);
  add(g, new THREE.CylinderGeometry(7, 7, 1.6, 18).rotateX(Math.PI / 2), PAL.power, -10, 24, 4.8);
  [[-7, PAL.accent], [8, PAL.titlebar]].forEach(([x, col]) => {
    add(g, new THREE.SphereGeometry(5, 12, 10), PAL.skin, x, -2, 5.2);
    add(g, rbox(9.5, 15, 2, 3), col, x, -13, 5.2);
  });
  add(g, rbox(14, 3, 1.4, 1), PAL.white, 0, -38, 4.8);
  return { g };
}
function buildEnvelope() {
  const g = new THREE.Group();
  add(g, rbox(132, 86, 6, 3), PAL.cream, 0, 0, 0);
  const flap = add(g, rbox(132, 34, 3, 2), PAL.power, 0, 27, 3.6);
  flap.rotation.x = .18;
  add(g, rbox(30, 22, 2, 1.5), PAL.white, 42, 18, 4.6);
  letterPlane(g, 'PHOTOS', -18, -16, 4.8, 66);
  letterPlane(g, 'LAB', 42, 18, 6.4, 30);
  add(g, rbox(74, 4, 1.6, 1), PAL.grey, -18, -30, 4.4);
  return { g, flap };
}
function chip(str, x, y, p, col = PAL.power, size = 40) {
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6);
  ov.font = `${size}px ArchivoBlack`;
  const w = ov.measureText(str).width + 52, h = size * 1.62;
  ov.translate(x, y + (1 - E(p)) * 46); ov.rotate(-.025);
  ov.fillStyle = col; ov.strokeStyle = PAL.ink; ov.lineWidth = 5;
  ov.beginPath(); ov.roundRect(-w / 2, -h / 2, w, h, 14); ov.fill(); ov.stroke();
  ov.fillStyle = PAL.ink; ov.textAlign = 'center'; ov.textBaseline = 'middle';
  ov.fillText(str, 0, size * .05); ov.restore();
}
function burst(x, y, p) {
  if (p <= 0 || p >= 1) return;
  ov.save(); ov.globalAlpha = Math.sin(Math.PI * p) * .95;
  ov.fillStyle = '#FFF3B0'; ov.strokeStyle = PAL.power; ov.lineWidth = 6; ov.lineJoin = 'round';
  const R = 40 + p * 130;
  ov.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, r = i % 2 ? R * .42 : R;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    i ? ov.lineTo(px, py) : ov.moveTo(px, py);
  }
  ov.closePath(); ov.fill(); ov.stroke(); ov.restore();
}
// ---- cast ----
const camH = buildCamera(PAL.trans, PAL.power, '27 SHOTS'); scene.add(camH.g);
const camA = buildCamera(PAL.trans, PAL.power, 'QUICKSNAP'); scene.add(camA.g);
const camB = buildCamera(PAL.power, PAL.accent, 'FLING'); scene.add(camB.g);
const camB2 = buildCamera(PAL.power, PAL.accent, 'FUNSAVER'); scene.add(camB2.g);
const cam3 = buildCamera(PAL.trans, PAL.power, '27 SHOTS'); scene.add(cam3.g);
const strip3 = buildFilmStrip(); scene.add(strip3.g);
const cam4 = buildCamera(PAL.trans, PAL.power, '27 SHOTS'); scene.add(cam4.g);
const back5 = buildCameraBack(PAL.trans); scene.add(back5.g);
const env6 = buildEnvelope(); scene.add(env6.g);
const cam6 = buildCamera(PAL.trans, PAL.power, '27 SHOTS'); scene.add(cam6.g);
const printsQ = [buildPrint(PAL.cyan, PAL.trans), buildPrint(PAL.pink, PAL.power)];
printsQ.forEach(p => scene.add(p.g));
const phoneQ = buildPhone(); scene.add(phoneQ.g);
const env8 = buildEnvelope(); scene.add(env8.g);
const prints8 = [buildPrint(PAL.cyan, PAL.trans), buildPrint(PAL.pink, PAL.power), buildPrint(PAL.screen, PAL.reg)];
prints8.forEach(p => scene.add(p.g));
const cam8 = buildCamera(PAL.trans, PAL.power, '27 SHOTS'); scene.add(cam8.g);
const ALL = () => [camH.g, camA.g, camB.g, camB2.g, cam3.g, strip3.g, cam4.g, back5.g,
  env6.g, cam6.g, ...printsQ.map(p => p.g), phoneQ.g, env8.g, ...prints8.map(p => p.g), cam8.g];
function hideAll() { ALL().forEach(o => { o.visible = false; }); }
function panel(x, y, w, h, p, col = 'rgba(255,255,255,.4)') {
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6);
  ov.translate(x, y + (1 - E(p)) * 60);
  ov.strokeStyle = PAL.ink; ov.lineWidth = 6; ov.lineJoin = 'round';
  ov.fillStyle = col;
  ov.beginPath(); ov.roundRect(-w / 2, -h / 2, w, h, 18); ov.fill(); ov.stroke();
  ov.restore();
}
function hookFrame(t, mode, p) {
  camH.g.visible = true;
  camH.g.position.set(0, -28 + bob(t) * .7, 0);
  camH.g.scale.setScalar(.95);
  camH.g.rotation.y = .05 + Math.sin(Math.PI * t) * .03;
  const c = t % 2.5;                                   // 2.5 s cycle divides 30 s: loop-safe
  camH.wheel.rotation.z = -E(seg(c, 0, .65)) * 2.513; // 4 tooth pitches: identical at loop
  const charged = c > 1.25 && c < 2.3;
  setCol(camH.ready, charged ? PAL.accent : PAL.grey);
  setCol(camH.flash, c > 1.7 && c < 1.95 ? '#FFF3B0' : PAL.cream);
  camH.shutter.position.y = 39 - E(seg(c, 1.55, 1.7)) * 3 + E(seg(c, 1.95, 2.2)) * 3;
  cam(-.03, .09, 620, -20);
  burst(776, 892, seg(c, 1.7, 2.15));
  const hookText = hp => {
    headline('YOU THREW AWAY', 438, 118, hp);
    headline('THE CAMERA', 572, 140, hp);
    slip('TO SEE THE PHOTOS', 540, 706, 46, hp, -.03);
  };
  if (mode === 'hook') hookText(1);
  else {
    const out = E(seg(p, 0, .55));
    ov.save(); ov.translate(0, -out * 840);
    headline('FORGOTTEN TECH,', 438, 112, 1);
    headline('TWICE A DAY', 572, 128, 1);
    slip('FOLLOW SILICON SAGAS', 540, 712, 50, 1, -.03);
    ov.restore();
    const hp = seg(p, .35, 1);
    if (hp > 0) hookText(hp);
  }
}
function cardAtTime(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c) i = j; }); return i; }
function stage(t, idx, lt) {
  hideAll();
  if (idx === 0) {
    hookFrame(t, 'hook', 1);
  } else if (idx === 1) {
    // QuickSnap 1986, Kodak follows a year later (Fling, then FunSaver)
    const pa = E(seg(lt, .1, .8)), pb = E(seg(lt, 2.35, 3.05));
    camA.g.visible = true;
    camA.g.position.set(lerp(-72, -40, pa), -24 + bob(t) * .7, 0);
    camA.g.scale.setScalar(.58); camA.g.rotation.y = .1;
    const swap = seg(lt, 3.55, 3.8);
    camB.g.visible = pb > 0 && swap < .5;
    camB.g.position.set(lerp(72, 40, pb), -24 - bob(t) * .7, 0);
    camB.g.scale.setScalar(.58); camB.g.rotation.y = -.1;
    camB2.g.visible = swap >= .5;
    camB2.g.position.set(40, -24 - bob(t) * .7, 0);
    camB2.g.scale.setScalar(.58); camB2.g.rotation.y = -.1;
    cam(-.03, .10, 640, -20);
    headline('QUICKSNAP ARRIVES', 448, 104, seg(lt, .05, .45));
    slip('1986 · KODAK FOLLOWS', 540, 606, 44, seg(lt, .5, .95), -.02);
    chip('FUJIFILM · 1986', 292, 1148, seg(lt, .85, 1.2), PAL.trans, 36);
    chip('KODAK · 1987', 788, 1148, seg(lt, 3.0, 3.35), PAL.power, 36);
    if (swap >= .5) label('RENAMED FUNSAVER, 1989', 788, 1222, seg(lt, 3.8, 4.1), 'center', PAL.ink, 27);
  } else if (idx === 2) {
    // 27 shots, that was it: frames fill the strip, counter holds at 27
    cam3.g.visible = true; strip3.g.visible = true;
    cam3.g.position.set(-24, -2 + bob(t) * .7, 0);
    cam3.g.scale.setScalar(.8); cam3.g.rotation.y = .08;
    cam3.wheel.rotation.z = -E(seg(lt, .3, 1.1)) * 2.4;
    strip3.g.position.set(2, -52, 8);
    strip3.g.scale.setScalar(.92);
    const cols = [PAL.cyan, PAL.pink, PAL.power, PAL.trans, PAL.screen, PAL.violet, PAL.cyan, PAL.pink, PAL.power];
    strip3.frames.forEach((f, i) => {
      const p = seg(lt, .45 + i * .17, .75 + i * .17);
      setCol(f, p > .5 ? cols[i] : PAL.neutral);
    });
    cam(-.03, .10, 640, -20);
    headline('27 SHOTS', 448, 140, seg(lt, .05, .45));
    slip('THAT WAS IT', 540, 606, 50, seg(lt, .5, .95), -.02);
    chip('COUNTER: 27', 838, 868, seg(lt, 1.0, 1.35), PAL.violet, 38);
    leader(750, 892, 640, 822, seg(lt, 1.15, 1.5), PAL.reg);
  } else if (idx === 3) {
    // mechanism in action: turn the wheel, charge the flash, wait for the light
    cam4.g.visible = true;
    cam4.g.position.set(0, -20 + bob(t) * .7, 0);
    cam4.g.scale.setScalar(.9); cam4.g.rotation.y = .05;
    cam4.wheel.rotation.z = -E(seg(lt, .25, 1.15)) * 3.2;
    const charge = E(seg(lt, 1.25, 2.75));
    setCol(cam4.ready, charge > .97 ? PAL.accent : PAL.grey);
    setCol(cam4.flash, lt > 3.55 && lt < 3.8 ? '#FFF3B0' : PAL.cream);
    cam4.shutter.position.y = 39 - E(seg(lt, 3.4, 3.55)) * 3 + E(seg(lt, 3.85, 4.15)) * 3;
    cam(-.03, .10, 640, -20);
    headline('TURN. CHARGE.', 448, 118, seg(lt, .05, .45));
    slip('WAIT FOR THE LIGHT', 540, 606, 44, seg(lt, .5, .95), -.02);
    label('THUMB WHEEL', 915, 662, seg(lt, .7, 1.05), 'center', PAL.ink, 29);
    leader(880, 685, 858, 712, seg(lt, .8, 1.15), PAL.reg);
    // flash charge bar under the camera
    const bp = seg(lt, 1.25, 1.55);
    if (bp > 0) {
      ov.save(); ov.globalAlpha = clamp(bp * 1.6);
      ov.fillStyle = '#FFFFFF'; ov.strokeStyle = PAL.ink; ov.lineWidth = 4;
      ov.beginPath(); ov.roundRect(240, 1188, 460, 42, 12); ov.fill(); ov.stroke();
      ov.fillStyle = PAL.power;
      if (charge > .02) { ov.beginPath(); ov.roundRect(246, 1194, 448 * charge, 30, 9); ov.fill(); }
      ov.restore();
      label(charge > .97 ? 'FLASH READY' : 'CHARGING…', 852, 1209, seg(lt, 1.4, 1.7), 'center',
        charge > .97 ? PAL.accent : PAL.ink, 30);
    }
    burst(762, 842, seg(lt, 3.55, 4.0));
  } else if (idx === 4) {
    // no screen, no checking the shot: blank camera back, screen outline crossed out
    back5.g.visible = true;
    back5.g.position.set(-30, -28 + bob(t) * .7, 0);
    back5.g.scale.setScalar(.85); back5.g.rotation.y = .08;
    back5.wheel.rotation.z = -E(seg(lt, .4, 1.2)) * 2.4;
    cam(-.03, .10, 640, -20);
    headline('NO SCREEN', 448, 140, seg(lt, .05, .45));
    slip('NO CHECKING THE SHOT', 540, 606, 42, seg(lt, .5, .95), -.02);
    const sp = seg(lt, .9, 1.3);
    if (sp > 0) {
      ov.save(); ov.globalAlpha = clamp(sp * 1.6);
      ov.strokeStyle = PAL.grey; ov.lineWidth = 6; ov.setLineDash([16, 12]);
      ov.beginPath(); ov.roundRect(688, 884, 300, 210, 18); ov.stroke();
      ov.setLineDash([]); ov.restore();
      label('SCREEN?', 838, 848, seg(lt, 1.1, 1.45), 'center', PAL.grey, 30);
      crossOut(838, 989, 300, 210, seg(lt, 1.55, 2.0));
    }
    stamp('SHOT BLIND', 838, 1180, seg(lt, 2.05, 2.4), PAL.accent, 48);
  } else if (idx === 5) {
    // counter at zero: whole camera handed to the lab, prints withheld
    env6.g.visible = true; cam6.g.visible = true;
    const drop = E(seg(lt, .7, 1.9));
    cam6.g.position.set(0, lerp(10, -18, drop), lerp(16, -6, drop));
    cam6.g.scale.setScalar(lerp(.72, .58, drop));
    cam6.g.rotation.z = lerp(-.06, .02, drop);
    env6.g.position.set(0, -30 + bob(t + .4) * .5, 6);
    env6.g.scale.setScalar(.92);
    env6.flap.rotation.x = lerp(-.5, .18, E(seg(lt, 1.9, 2.4)));
    cam(-.03, .10, 640, -20);
    headline('HAND IT ALL IN', 448, 124, seg(lt, .05, .45));
    slip('WHOLE CAMERA, TO THE LAB', 540, 606, 40, seg(lt, .5, .95), -.02);
    chip('COUNTER: 0', 540, 712, seg(lt, .35, .7), PAL.violet, 38);
    ['DAY 1', 'DAY 2', 'DAY 3'].forEach((d, i) => {
      chip(d, 300 + i * 240, 1196, seg(lt, 2.6 + i * .5, 2.95 + i * .5),
        [PAL.cyan, PAL.pink, PAL.power][i], 36);
    });
    stamp('PRINTS?', 850, 800, seg(lt, 3.9, 4.25), PAL.accent, 46);
  } else if (idx === 6) {
    // either/or, before the payoff resolves
    const p = E(seg(lt, .3, .85));
    printsQ.forEach((pr, i) => {
      pr.g.visible = true;
      pr.g.position.set(lerp(-70, -42 + i * 14, p), -36 + i * 7 - bob(t + i * .3) * .6, 6 + i * 4);
      pr.g.scale.setScalar(.8); pr.g.rotation.z = (i ? .1 : -.12);
    });
    phoneQ.g.visible = true;
    phoneQ.g.position.set(lerp(70, 40, p), -38 + bob(t) * .6, 6);
    phoneQ.g.scale.setScalar(.68); phoneQ.g.rotation.z = .05;
    cam(0, .10, 640, -20);
    headline('PRINTS', 438, 128, seg(lt, .02, .3));
    headline('OR', 572, 92, seg(lt, .14, .42));
    headline('PHONE PHOTOS?', 692, 104, seg(lt, .26, .54));
    panel(292, 1035, 410, 430, seg(lt, .3, .75));
    panel(788, 1035, 410, 430, seg(lt, .46, .91));
    ov.save(); ov.fillStyle = PAL.power; ov.strokeStyle = PAL.ink; ov.lineWidth = 5;
    ov.beginPath(); ov.roundRect(292 - 205, 820, 410, 84, 18); ov.fill(); ov.stroke();
    ov.fillStyle = PAL.cyan;
    ov.beginPath(); ov.roundRect(788 - 205, 820, 410, 84, 18); ov.fill(); ov.stroke();
    ov.fillStyle = PAL.ink; ov.font = '46px ArchivoBlack'; ov.textAlign = 'center'; ov.textBaseline = 'middle';
    ov.fillText('PRINTS', 292, 865); ov.fillText('PHONE', 788, 865);
    ov.restore();
    vsChip(540, 1035, 54, seg(lt, .95, 1.25));
  } else if (idx === 7) {
    // payoff: prints come back days later, and the camera is bought again
    env8.g.visible = true;
    env8.g.position.set(-36, -50, 0); env8.g.scale.setScalar(.72);
    env8.flap.rotation.x = lerp(.18, -.65, E(seg(lt, .3, .9)));
    prints8.forEach((pr, i) => {
      const p = E(seg(lt, .7 + i * .45, 1.5 + i * .45));
      pr.g.visible = p > 0;
      pr.g.position.set(lerp(-36, -46 + i * 30, p), lerp(-46, -16 + (i === 1 ? 8 : 0), p) + bob(t + i * .3) * .6, 8 + i * 3);
      pr.g.scale.setScalar(.9 * Math.max(.01, p));
      pr.g.rotation.z = (i - 1) * .16 * p;
    });
    const cp = E(seg(lt, 2.6, 3.3));
    cam8.g.visible = cp > 0;
    cam8.g.position.set(lerp(78, 44, cp), -48 + bob(t + .5) * .6, 10);
    cam8.g.scale.setScalar(.5); cam8.g.rotation.y = -.1;
    cam8.wheel.rotation.z = -E(seg(lt, 3.4, 4.2)) * 2.4;
    cam(-.03, .10, 640, -20);
    headline('THE PRINTS RETURN', 448, 108, seg(lt, .05, .45));
    slip('AND SO DID THE CAMERA', 540, 606, 42, seg(lt, .5, .95), -.02);
    stamp('BOUGHT AGAIN', 788, 852, seg(lt, 3.35, 3.7), PAL.accent, 44);
  } else if (idx === 8) {
    hookFrame(t, 'end', seg(lt, 1.0, 1.75));
  }
}
export function renderFilm(t, opt = {}) {
  const idx = cardAtTime(t), lt = t - CARDS[idx];
  ov.clearRect(0, 0, W, H);
  stage(t, idx, lt);
  outline.render();
  if (!opt.nosub) drawCue(t);
}
export function buildEvents() {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  CARDS.slice(1, 8).forEach(c => add(c, 'thud', { g: .85 }));
  add(27.90, 'thud', { g: .7 });
  for (let k = 0; k < 6; k++) add(0.08 + k * .1, 'tick', { g: .5, n: k });   // hook wheel
  add(1.25, 'ding', { g: .5 }); add(1.7, 'shutter', { g: .8 }); add(1.7, 'flash', { g: .6 });
  add(3.3, 'pop', { g: .6, n: 2 }); add(5.2, 'pop', { g: .6, n: 4 }); add(6.45, 'stamp', { g: .7 });
  for (let k = 0; k < 9; k++) add(7.45 + k * .17, 'tick', { g: .5, n: k }); // frames fill
  add(8.35, 'ding', { g: .55 });
  for (let k = 0; k < 8; k++) add(9.55 + k * .11, 'tick', { g: .55, n: k }); // thumb wheel
  add(10.55, 'charge', { g: .8 }); add(12.05, 'ding', { g: .6 });
  add(12.85, 'shutter', { g: .85 }); add(12.85, 'flash', { g: .65 });
  for (let k = 0; k < 6; k++) add(14.2 + k * .13, 'tick', { g: .5, n: k });
  add(15.85, 'stamp', { g: .8 });
  add(17.35, 'whoosh', { g: .5 }); add(18.55, 'thud', { g: .7 }); add(19.05, 'peel', { g: .5 });
  add(19.35, 'pop', { g: .55, n: 2 }); add(19.85, 'pop', { g: .55, n: 4 }); add(20.35, 'pop', { g: .55, n: 6 });
  add(20.85, 'stamp', { g: .7 });
  add(21.55, 'ding', { g: .7 }); add(22.1, 'pop', { g: .6, n: 3 }); add(22.5, 'pop', { g: .6, n: 5 });
  add(23.6, 'peel', { g: .55 });
  add(24.0, 'pop', { g: .6, n: 2 }); add(24.45, 'pop', { g: .6, n: 4 }); add(24.9, 'pop', { g: .6, n: 6 });
  add(25.9, 'whoosh', { g: .5 }); add(26.65, 'stamp', { g: .75 }); add(27.35, 'ding', { g: .6 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
