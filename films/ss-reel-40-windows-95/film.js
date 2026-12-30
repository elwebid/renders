// Windows 95 - Silicon Sagas Reel 40. Precise-mechanism (signature
// format), portrait 1080x1920, 30 s. Native engine: three.js soft-cel
// shader + own-colour outline pass (engine/outline.js, copied via Reel 36
// precise-mechanism; Rule 2, no downgrade; core/ and styles/ untouched).
// Score/mix/headline/caption pipeline follows Reel 36. Bright off-white
// paper, never dark. Generic stylised desktop/window/taskbar artwork only,
// names in plain typography, no Microsoft/Windows logo artwork copied,
// never a real photo or screenshot. Signature: hook claim big Anton
// frame 1 (438/572/692, yellow offset shadow), object large and in
// motion, either/or question spoken + shown 21.15 s before the payoff,
// end card 27.90-30.0 morphing back into the hook frame (motion periods
// divide 30 s). Eye trace: focal subject stays centre-third at every cut
// (text top, subject centre); elements slide in, never teleport.
// Story: click Start to shut down -> before, windows hid and names stopped
// at eight letters -> one bar showed everything -> Start menu, taskbar,
// Recycle Bin, clock -> real names to 255 -> queued at midnight ->
// Start menu or desktop icons? -> seven million in five weeks, bar still
// anchors Windows -> end card -> loop.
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
  { id: 'v1', t: 0.20, end: 2.85, text: 'In Windows 95, you clicked Start to shut down.' },
  { id: 'v2', t: 2.85, end: 7.0, text: 'Before it, open programs hid behind other windows, and filenames stopped at eight letters.' },
  { id: 'v3', t: 7.0, end: 9.3, text: 'One bar along the bottom showed everything running.' },
  { id: 'v4', t: 9.3, end: 13.8, text: 'The Start menu, taskbar and Recycle Bin arrived together, with a clock in the corner.' },
  { id: 'v5', t: 13.8, end: 16.65, text: 'Files could have real names, up to 255 characters.' },
  { id: 'v6', t: 16.65, end: 21.15, text: 'On 24 August 1995, shops opened at midnight, and people queued to buy software.' },
  { id: 'v7', t: 21.15, end: 23.20, text: 'Start menu or desktop icons?' },
  { id: 'v8', t: 23.20, end: 27.90, text: 'Seven million copies sold in five weeks. That bottom bar still anchors Windows today.' },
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
  ov.beginPath(); ov.roundRect(300, 300, 480, 34, 8); ov.fill(); ov.stroke();
  ov.font = '400 25px NotoSansMono'; ov.textAlign = 'center'; ov.textBaseline = 'middle';
  ov.fillStyle = PAL.ink;
  ov.fillText('Sources: Microsoft · PC World', 540, 318);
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
// ---- generic desktop mechanism objects (colour = system: teal desktop,
// title-bar blue, taskbar grey, accent red-orange Start protagonist) ----
function iconTile(parent, x, y, z, col, glyph) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  add(g, rbox(13, 13, 2.4, 2), col, 0, 0, 0);
  if (glyph === 'folder') {
    add(g, rbox(10, 7, 1.4, 1), PAL.folder, 0, -1, 1.6);
    add(g, rbox(5, 2.4, 1.4, 1), PAL.folder, -2.4, 3.4, 1.6);
  } else if (glyph === 'doc') {
    add(g, rbox(7.5, 10, 1.4, 1), PAL.white, 0, 0, 1.6);
    add(g, rbox(5, 1.2, 1, .5), PAL.grey, 0, 2.2, 2.4);
    add(g, rbox(5, 1.2, 1, .5), PAL.grey, 0, -.4, 2.4);
    add(g, rbox(3.4, 1.2, 1, .5), PAL.grey, -.8, -3, 2.4);
  } else if (glyph === 'bin') {
    add(g, new THREE.CylinderGeometry(4.6, 3.6, 8.5, 14), PAL.metal, 0, -.6, 1.6);
    add(g, new THREE.CylinderGeometry(5.1, 5.1, 1.6, 14), PAL.grey, 0, 3.8, 1.6);
  } else {
    add(g, new THREE.SphereGeometry(4.4, 16, 12), PAL.white, 0, 0, 1.8);
    add(g, rbox(9, 1.4, 1, .6), col, 0, 0, 3.4);
  }
  return g;
}
function buildDesktop() {
  const g = new THREE.Group();
  add(g, rbox(134, 82, 7, 4), PAL.teal, 0, 0, 0);                    // desktop slab
  add(g, rbox(134, 5, 7.6, 2), PAL.titlebar, 0, 38.5, 0);           // top edge
  iconTile(g, -56, 26, 4.2, PAL.titlebar, 'doc');
  iconTile(g, -56, 8, 4.2, PAL.trans, 'folder');
  iconTile(g, -56, -10, 4.2, PAL.reg, 'bin');
  // an open window, centre-right
  const win = new THREE.Group(); win.position.set(14, 12, 5); g.add(win);
  add(win, rbox(76, 46, 3.4, 2.5), PAL.white, 0, 0, 0);
  add(win, rbox(76, 8, 3.8, 2), PAL.titlebar, 0, 19, .4);
  letterPlane(win, 'DOCUMENT', -18, 19, 3.2, 34, '#FFFFFF');
  add(win, rbox(7, 7, 2, 1), PAL.accent, 33, 19, 2.4);
  letterPlane(win, 'X', 33, 19, 4.2, 8, '#FFFFFF');
  for (let i = 0; i < 4; i++)
    add(win, rbox(58 - i * 9, 2.6, 1.2, 1), PAL.neutral, -4 + i * 2, 9 - i * 8, 2.2);
  // taskbar along the bottom
  add(g, rbox(134, 12, 8, 2.5), PAL.taskbar, 0, -35, 1);
  const start = new THREE.Group(); start.position.set(-49, -35, 5.6); g.add(start);
  add(start, rbox(31, 9.4, 3, 2), PAL.accent, 0, 0, 0);
  letterPlane(start, 'START', 0, 0, 2.4, 27, '#FFFFFF');
  const buttons = [];
  ['DOC', 'MAIL', 'GAME'].forEach((name, i) => {
    const b = new THREE.Group(); b.position.set(-17 + i * 25, -35, 5.4); g.add(b);
    add(b, rbox(22, 8.6, 2.6, 2), PAL.white, 0, 0, 0);
    letterPlane(b, name, 0, 0, 2.2, 20);
    buttons.push(b);
  });
  const clock = new THREE.Group(); clock.position.set(56, -35, 5.4); g.add(clock);
  add(clock, rbox(19, 8.6, 2.6, 2), PAL.cream, 0, 0, 0);
  letterPlane(clock, '12:00', 0, 0, 2.2, 18);
  return { g, start, buttons, clock, win };
}
function buildMenu() {
  const g = new THREE.Group();
  add(g, rbox(54, 64, 5, 3), PAL.white, 0, 0, 0);
  add(g, rbox(11, 64, 5.6, 2), PAL.titlebar, -21.5, 0, .4);
  letterPlane(g, '95', -21.5, 22, 3.8, 15, '#FFFFFF');
  const items = ['PROGRAMS', 'DOCUMENTS', 'SETTINGS', 'SHUT DOWN'];
  const rows = items.map((name, i) => {
    const y = 21 - i * 14;
    const hl = add(g, rbox(40, 11, 2, 2), i === 3 ? PAL.power : PAL.plate, 5.5, y, 2.8);
    letterPlane(g, name, 5.5, y, 4.6, 38);
    return hl;
  });
  return { g, rows };
}
function buildWindowPanel(title, col) {
  const g = new THREE.Group();
  add(g, rbox(84, 56, 5, 3), PAL.white, 0, 0, 0);
  add(g, rbox(84, 9, 5.6, 2), col, 0, 23.5, .4);
  letterPlane(g, title, -16, 23.5, 3.8, 40, '#FFFFFF');
  add(g, rbox(8, 8, 2, 1), PAL.accent, 36, 23.5, 2.6);
  letterPlane(g, 'X', 36, 23.5, 4.4, 9, '#FFFFFF');
  for (let i = 0; i < 4; i++)
    add(g, rbox(62 - i * 10, 3, 1.4, 1.2), PAL.neutral, -4 + i * 2, 12 - i * 10, 2.8);
  iconTile(g, -30, -18, 3, col, 'doc');
  return { g };
}
function buildCursor() {
  const g = new THREE.Group();
  const cone = add(g, new THREE.CylinderGeometry(.4, 7.5, 21, 4), PAL.white, 0, 0, 0);
  cone.scale.z = .38; cone.rotation.z = .62; cone.rotation.y = Math.PI / 4;
  const tail = add(g, rbox(5, 13, 2.4, 1.5), PAL.white, 6.5, -10, 0);
  tail.rotation.z = -.5;
  return { g };
}
function buildBin() {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(17, 13, 34, 20), PAL.metal, 0, 0, 0);
  add(g, new THREE.CylinderGeometry(18.4, 18.4, 4, 20), PAL.grey, 0, 18, 0);
  for (let i = -2; i <= 2; i++)
    add(g, rbox(2.2, 27, 1.6, .8), PAL.grey, i * 6.4, -1, 14.6 - Math.abs(i) * 1.7);
  add(g, new THREE.SphereGeometry(6.4, 14, 10), PAL.white, -7, 24, 3);
  add(g, new THREE.SphereGeometry(5.2, 14, 10), PAL.cream, 8, 23, 5);
  return { g };
}
function buildFile() {
  const g = new THREE.Group();
  add(g, rbox(46, 60, 5, 3), PAL.white, 0, 0, 0);
  add(g, rbox(12, 12, 2, 1), PAL.cyan, 17, 24, 2.8);
  for (let i = 0; i < 5; i++)
    add(g, rbox(32 - (i % 3) * 7, 3, 1.4, 1.2), PAL.neutral, -2, 14 - i * 9, 2.8);
  iconTile(g, 0, -21, 3, PAL.titlebar, 'doc');
  return { g };
}
function buildPerson(col) {
  const g = new THREE.Group();
  add(g, new THREE.SphereGeometry(6.2, 16, 12), PAL.skin, 0, 17, 0);
  add(g, rbox(13, 20, 9, 4), col, 0, 2, 0);
  add(g, rbox(4.6, 15, 5, 2), PAL.media, -3.6, -14, 0);
  add(g, rbox(4.6, 15, 5, 2), PAL.media, 3.6, -14, 0);
  add(g, rbox(4, 15, 4.4, 2), col, -8.6, 3, 0).rotation.z = .16;
  add(g, rbox(4, 15, 4.4, 2), col, 8.6, 3, 0).rotation.z = -.16;
  return { g };
}
function buildShop() {
  const g = new THREE.Group();
  add(g, rbox(112, 74, 10, 4), PAL.cream, 0, 0, 0);
  add(g, rbox(120, 10, 13, 3), PAL.titlebar, 0, 40, 0);
  letterPlane(g, 'SOFTWARE', 0, 40, 7.4, 52, '#FFFFFF');
  for (let i = 0; i < 7; i++) {
    const a = add(g, rbox(15, 4, 20, 1.5), i % 2 ? PAL.white : PAL.accent, -45 + i * 15, 27, 9);
    a.rotation.x = .42;
  }
  add(g, rbox(52, 36, 3, 2), PAL.screen, -24, -6, 5.6);            // window
  add(g, rbox(24, 46, 3, 2), PAL.trans, 36, -12, 5.6);             // door
  add(g, new THREE.SphereGeometry(2, 12, 8), PAL.ink, 27, -12, 8);
  const boxes = [];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Group(); b.position.set(-40 + i * 16, -14, 8.4); g.add(b);
    add(b, rbox(13, 17, 4, 1.5), [PAL.accent, PAL.titlebar, PAL.trans][i], 0, 0, 0);
    letterPlane(b, '95', 0, 2, 3, 13, '#FFFFFF');
    boxes.push(b);
  }
  return { g, boxes };
}
function buildClock() {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(17, 17, 4.5, 28).rotateX(Math.PI / 2), PAL.white, 0, 0, 0);
  add(g, new THREE.TorusGeometry(17, 2.2, 10, 36), PAL.ink, 0, 0, 2);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    add(g, rbox(1.5, i % 3 ? 3 : 4.6, 1, .6), PAL.ink, Math.sin(a) * 13.6, Math.cos(a) * 13.6, 2.6)
      .rotation.z = -a;
  }
  const hour = new THREE.Group(); hour.position.z = 3.2; g.add(hour);
  add(hour, rbox(2.6, 9, 1.2, 1), PAL.ink, 0, 3.4, 0);
  const min = new THREE.Group(); min.position.z = 3.6; g.add(min);
  add(min, rbox(2, 13, 1.2, 1), PAL.accent, 0, 5, 0);
  add(g, new THREE.SphereGeometry(2.2, 12, 8), PAL.accent, 0, 0, 4);
  return { g, hour, min };
}
function buildBox(col) {
  const g = new THREE.Group();
  add(g, rbox(30, 38, 12, 2.5), col, 0, 0, 0);
  add(g, rbox(30, 9, 12.6, 2), PAL.white, 0, 12, 0);
  letterPlane(g, '95', 0, -4, 7, 26, '#FFFFFF');
  letterPlane(g, 'SOFTWARE', 0, 12, 7.2, 28);
  return { g };
}
// ---- cast ----
const deskH = buildDesktop(); scene.add(deskH.g);
const menuH = buildMenu(); scene.add(menuH.g);
const curH = buildCursor(); scene.add(curH.g);
const winA = buildWindowPanel('LETTER', PAL.titlebar); scene.add(winA.g);
const winB = buildWindowPanel('GAME', PAL.trans); scene.add(winB.g);
const winC = buildWindowPanel('MAIL', PAL.reg); scene.add(winC.g);
const desk2 = buildDesktop(); scene.add(desk2.g);
const miniWins = [0, 1, 2].map(i => { const w = buildWindowPanel(['DOC', 'MAIL', 'GAME'][i], [PAL.titlebar, PAL.trans, PAL.reg][i]); scene.add(w.g); return w; });
const desk3 = buildDesktop(); scene.add(desk3.g);
const menu3 = buildMenu(); scene.add(menu3.g);
const bin3 = buildBin(); scene.add(bin3.g);
const file4 = buildFile(); scene.add(file4.g);
const shop5 = buildShop(); scene.add(shop5.g);
const clock5 = buildClock(); scene.add(clock5.g);
const people5 = [PAL.accent, PAL.titlebar, PAL.trans, PAL.reg, PAL.power].map(c => { const p = buildPerson(c); scene.add(p.g); return p; });
const menuQ = buildMenu(); scene.add(menuQ.g);
const iconsQ = new THREE.Group(); scene.add(iconsQ);
iconTile(iconsQ, -17, 13, 0, PAL.titlebar, 'doc');
iconTile(iconsQ, 17, 13, 0, PAL.trans, 'folder');
iconTile(iconsQ, -17, -13, 0, PAL.reg, 'bin');
iconTile(iconsQ, 17, -13, 0, PAL.accent, 'globe');
const boxes8 = [PAL.accent, PAL.titlebar, PAL.trans, PAL.reg, PAL.power, PAL.pink, PAL.cyan]
  .map(c => { const b = buildBox(c); scene.add(b.g); return b; });
const desk8 = (() => { const g = new THREE.Group();
  add(g, rbox(124, 13, 7, 3), PAL.taskbar, 0, 0, 0);
  const st = new THREE.Group(); st.position.set(-44, 0, 4.4); g.add(st);
  add(st, rbox(30, 9.6, 3, 2), PAL.accent, 0, 0, 0);
  letterPlane(st, 'START', 0, 0, 2.4, 26, '#FFFFFF');
  ['DOC', 'MAIL', 'GAME'].forEach((n, i) => {
    const b = new THREE.Group(); b.position.set(-12 + i * 24, 0, 4.2); g.add(b);
    add(b, rbox(21, 8.8, 2.6, 2), PAL.white, 0, 0, 0);
    letterPlane(b, n, 0, 0, 2.2, 19);
  });
  const ck = new THREE.Group(); ck.position.set(52, 0, 4.2); g.add(ck);
  add(ck, rbox(18, 8.8, 2.6, 2), PAL.cream, 0, 0, 0);
  letterPlane(ck, '12:00', 0, 0, 2.2, 17);
  scene.add(g); return { g, start: st };
})();
const ALL = () => [deskH.g, menuH.g, curH.g, winA.g, winB.g, winC.g, desk2.g,
  ...miniWins.map(w => w.g), desk3.g, menu3.g, bin3.g, file4.g, shop5.g, clock5.g,
  ...people5.map(p => p.g), menuQ.g, iconsQ, ...boxes8.map(b => b.g), desk8.g];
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
  deskH.g.visible = true; menuH.g.visible = true; curH.g.visible = true;
  deskH.g.position.set(0, -30 + bob(t) * .8, 0);
  deskH.g.scale.setScalar(.97);
  deskH.g.rotation.y = .05 + Math.sin(Math.PI * t) * .03;
  const c = t % 2.5;                                   // 2.5 s cycle divides 30 s: loop-safe
  const menuP = E(seg(c, .7, 1.1)) * (1 - E(seg(c, 2.2, 2.5)));
  menuH.g.position.set(-22, lerp(-62, -28, menuP) + bob(t) * .8, 9);
  menuH.g.scale.setScalar(.88);
  menuH.g.visible = menuP > .02;
  setCol(menuH.rows[3], c > 1.85 && c < 2.25 ? PAL.accent : PAL.power);
  deskH.start.scale.setScalar(1 + .07 * Math.sin(Math.PI * 2 * t / 2.5));
  // cursor: travels to Start, clicks, then to SHUT DOWN
  const toStart = E(seg(c, 0, .65)), toShut = E(seg(c, 1.25, 1.85)), back = E(seg(c, 2.25, 2.5));
  let cx = lerp(28, -44, toStart), cy = lerp(-6, -56, toStart);
  cx = lerp(cx, -8, toShut); cy = lerp(cy, -50, toShut);
  cx = lerp(cx, 28, back); cy = lerp(cy, -6, back);
  curH.g.position.set(cx, cy + bob(t) * .8, 16);
  curH.g.scale.setScalar(.82);
  cam(-.03, .09, 620, -20);
  const hookText = hp => {
    headline('CLICK START', 438, 128, hp);
    headline('TO SHUT', 572, 128, hp);
    headline('DOWN', 692, 128, hp);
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
    // before: windows hide each other, filenames stop at eight letters
    const swap = E(seg(lt, 1.15, 1.85));
    [[winC, 22, -4, -8], [winB, -20, -10, -4], [winA, 0, -16, 4]].forEach(([w, x, y, z], i) => {
      w.g.visible = true;
      const slide = i === 2 ? swap : 0;
      w.g.position.set(lerp(x, -52, slide), y + bob(t + i * .4) * .7 - slide * 10, z);
      w.g.scale.setScalar(1.06);
      w.g.rotation.y = (i - 1) * .07;
    });
    cam(-.03, .10, 640, -20);
    headline('WINDOWS HID', 448, 118, seg(lt, .05, .45));
    slip('OPEN PROGRAMS, NO BAR', 540, 606, 42, seg(lt, .5, .95), -.02);
    label('STILL OPEN, JUST HIDDEN', 540, 700, seg(lt, 1.9, 2.3), 'center', PAL.ink, 30);
    // eight-letter filename cells
    const fp = seg(lt, 2.45, 2.9);
    if (fp > 0) {
      ov.save(); ov.globalAlpha = clamp(fp * 1.6);
      const name = 'REPORT12', cw = 74, x0 = 540 - (name.length * cw) / 2;
      ov.font = '700 52px Archivo'; ov.textAlign = 'center'; ov.textBaseline = 'middle';
      for (let i = 0; i < name.length; i++) {
        const pp = E(seg(lt, 2.45 + i * .09, 2.8 + i * .09));
        ov.fillStyle = '#FFFFFF'; ov.strokeStyle = PAL.ink; ov.lineWidth = 4;
        ov.beginPath(); ov.roundRect(x0 + i * cw + 4, 1150 + (1 - pp) * 40, cw - 8, 84, 10); ov.fill(); ov.stroke();
        ov.fillStyle = PAL.ink; ov.fillText(name[i], x0 + i * cw + cw / 2, 1194 + (1 - pp) * 40);
      }
      ov.fillStyle = PAL.grey; ov.font = '700 44px Archivo';
      ov.fillText('.DOC', x0 + name.length * cw + 78, 1194);
      ov.restore();
      stamp('8 LETTERS MAX', 540, 1092, seg(lt, 3.35, 3.7), PAL.accent, 46);
    }
  } else if (idx === 2) {
    // one bar along the bottom, enlarged
    desk2.g.visible = true;
    desk2.g.position.set(0, -36 + bob(t) * .6, 0);
    desk2.g.scale.setScalar(1.12);
    desk2.g.rotation.y = .04;
    desk2.buttons.forEach((b, i) => {
      const p = E(seg(lt, .55 + i * .4, .95 + i * .4));
      b.scale.setScalar(Math.max(.01, p));
      b.position.y = -35 + (1 - p) * 6;
    });
    desk2.start.scale.setScalar(1 + .06 * Math.sin(Math.PI * 2 * t / 2));
    miniWins.forEach((w, i) => {
      const p = E(seg(lt, .8 + i * .4, 1.25 + i * .4));
      w.g.visible = p > 0;
      w.g.position.set(-34 + i * 34, lerp(-58, -20, p) + bob(t + i * .3) * .6, 10);
      w.g.scale.setScalar(.4 * Math.max(.01, p));
    });
    cam(-.03, .10, 640, -20);
    headline('ONE BAR', 448, 128, seg(lt, .05, .45));
    slip('SHOWED EVERYTHING RUNNING', 540, 606, 36, seg(lt, .5, .95), -.02);
  } else if (idx === 3) {
    // Start menu, taskbar, Recycle Bin, clock arrived together
    desk3.g.visible = true; menu3.g.visible = true; bin3.g.visible = true;
    desk3.g.position.set(-28, -30 + bob(t) * .7, 0);
    desk3.g.scale.setScalar(.92);
    desk3.g.rotation.y = .08;
    const mp = E(seg(lt, .35, .9));
    menu3.g.position.set(-54, lerp(-74, -38, mp) + bob(t) * .7, 10);
    menu3.g.scale.setScalar(.9);
    menu3.g.visible = mp > .02;
    const bp = E(seg(lt, 1.7, 2.3));
    bin3.g.visible = bp > 0;
    bin3.g.position.set(lerp(98, 54, bp), -42 + bob(t + .5) * .8, 6);
    bin3.g.scale.setScalar(1.12);
    bin3.g.rotation.y = -.12;
    cam(-.03, .10, 640, -20);
    headline('START ARRIVED', 448, 112, seg(lt, .05, .45));
    slip('ALL OF IT, TOGETHER', 540, 606, 42, seg(lt, .5, .95), -.02);
    label('START MENU', 250, 742, seg(lt, 1.0, 1.4), 'center', PAL.ink, 30);
    label('RECYCLE BIN', 800, 742, seg(lt, 2.3, 2.7), 'center', PAL.ink, 30);
    // clock callout ring on the taskbar corner
    const cp = seg(lt, 3.3, 3.8);
    if (cp > 0) {
      ov.save(); ov.globalAlpha = clamp(cp * 1.6);
      ov.strokeStyle = PAL.accent; ov.lineWidth = 7;
      ov.beginPath(); ov.ellipse(686, 1221, 58 + Math.sin(Math.PI * 2 * t / 2) * 4, 36, 0, 0, 7); ov.stroke();
      ov.restore();
      label('CLOCK', 845, 1221, seg(lt, 3.5, 3.9), 'center', PAL.accent, 30);
    }
  } else if (idx === 4) {
    // real filenames, up to 255 characters
    file4.g.visible = true;
    const p = E(seg(lt, .1, .8));
    file4.g.position.set(lerp(-88, -54, p), -28 + bob(t) * .8, 4);
    file4.g.scale.setScalar(1.02);
    file4.g.rotation.y = .14;
    cam(-.03, .10, 640, -20);
    headline('REAL NAMES', 448, 118, seg(lt, .05, .45));
    slip('UP TO 255 CHARACTERS', 540, 606, 42, seg(lt, .5, .95), -.02);
    // old name crossed out, long name types in
    const op = seg(lt, .7, 1.1);
    if (op > 0) {
      ov.save(); ov.globalAlpha = clamp(op * 1.6);
      ov.font = '700 46px Archivo'; ov.textAlign = 'center'; ov.textBaseline = 'middle';
      ov.fillStyle = PAL.grey; ov.fillText('REPORT12.DOC', 715, 828);
      ov.restore();
      crossOut(715, 828, 320, 48, seg(lt, 1.15, 1.55));
    }
    const full = 'Holiday photos from\nthe lake house.doc';
    const tp = seg(lt, 1.5, 2.55);
    if (tp > 0) {
      const shown = full.slice(0, Math.floor(tp * full.length));
      ov.save();
      ov.fillStyle = '#FFFFFF'; ov.strokeStyle = PAL.ink; ov.lineWidth = 5;
      ov.beginPath(); ov.roundRect(445, 895, 525, 168, 16); ov.fill(); ov.stroke();
      ov.fillStyle = PAL.ink; ov.font = '650 47px Archivo';
      ov.textAlign = 'left'; ov.textBaseline = 'middle';
      shown.split('\n').forEach((ln, i) => ov.fillText(ln, 478, 947 + i * 62));
      ov.restore();
    }
    // character count bar 8 -> 255
    const bp = E(seg(lt, 1.6, 2.7));
    if (bp > 0) {
      ov.save();
      ov.fillStyle = '#FFFFFF'; ov.strokeStyle = PAL.ink; ov.lineWidth = 4;
      ov.beginPath(); ov.roundRect(270, 1122, 640, 44, 12); ov.fill(); ov.stroke();
      ov.fillStyle = PAL.trans;
      ov.beginPath(); ov.roundRect(276, 1128, 628 * bp, 32, 9); ov.fill();
      ov.restore();
      label(`8 → ${Math.round(8 + 247 * bp)} CHARACTERS`, 590, 1212, seg(lt, 1.7, 2.1), 'center', PAL.ink, 30);
    }
  } else if (idx === 5) {
    // midnight queue, 24 August 1995
    shop5.g.visible = true; clock5.g.visible = true;
    shop5.g.position.set(6, -18 + bob(t) * .5, -6);
    shop5.g.scale.setScalar(1.02);
    shop5.g.rotation.y = -.05;
    clock5.g.position.set(-58, 26 + bob(t + .4) * .7, 10);
    clock5.g.scale.setScalar(.95);
    const handP = E(seg(lt, .6, 3.4));
    clock5.min.rotation.z = lerp(2.6, 0, handP);
    clock5.hour.rotation.z = lerp(.22, 0, handP);
    const advance = E(seg(lt, 3.3, 4.3));
    people5.forEach((pp, i) => {
      pp.g.visible = true;
      const step = Math.abs(Math.sin(Math.PI * 2 * t / 1 + i * 1.3)) * 1.6;
      pp.g.position.set(38 - i * 24 + advance * 12, -54 + step * .5 + bob(t + i * .25) * .5, 18 + i * 2);
      pp.g.scale.setScalar(.88);
      pp.g.rotation.y = .35;
    });
    cam(-.03, .10, 640, -20);
    // moon and stars, bright paper sky
    ov.save();
    ov.fillStyle = PAL.power; ov.strokeStyle = PAL.ink; ov.lineWidth = 4;
    ov.beginPath(); ov.arc(905, 800, 40, 0, 7); ov.fill(); ov.stroke();
    ov.fillStyle = '#F3F0EA';
    ov.beginPath(); ov.arc(928, 786, 34, 0, 7); ov.fill();
    ov.fillStyle = PAL.ink;
    [[150, 790], [230, 850], [820, 900], [120, 920], [950, 960]].forEach(([x, y], i) => {
      const r = 7 + Math.sin(Math.PI * 2 * t / 2 + i * 2) * 2;
      ov.beginPath();
      ov.moveTo(x, y - r); ov.lineTo(x + r * .3, y - r * .3); ov.lineTo(x + r, y);
      ov.lineTo(x + r * .3, y + r * .3); ov.lineTo(x, y + r); ov.lineTo(x - r * .3, y + r * .3);
      ov.lineTo(x - r, y); ov.lineTo(x - r * .3, y - r * .3); ov.closePath(); ov.fill();
    });
    ov.restore();
    headline('QUEUED AT', 438, 118, seg(lt, .05, .4));
    headline('MIDNIGHT', 572, 128, seg(lt, .2, .55));
    slip('24 AUGUST 1995', 540, 712, 46, seg(lt, .55, 1.0), -.02);
    if (lt > 3.3) tickMark(905, 1105, 30, seg(lt, 3.6, 4.0), PAL.trans);
  } else if (idx === 6) {
    menuQ.g.visible = true; iconsQ.visible = true;
    const p = E(seg(lt, .3, .85));
    menuQ.g.position.set(lerp(-84, -40, p), -38 + bob(t) * .8, 6);
    menuQ.g.scale.setScalar(.82);
    iconsQ.position.set(lerp(84, 40, p), -34 - bob(t) * .8, 6);
    iconsQ.scale.setScalar(1.35);
    cam(0, .10, 640, -20);
    headline('START MENU', 438, 118, seg(lt, .02, .3));
    headline('OR', 572, 92, seg(lt, .14, .42));
    headline('DESKTOP ICONS?', 692, 104, seg(lt, .26, .54));
    panel(292, 1035, 410, 430, seg(lt, .3, .75));
    panel(788, 1035, 410, 430, seg(lt, .46, .91));
    ov.save(); ov.fillStyle = PAL.power; ov.strokeStyle = PAL.ink; ov.lineWidth = 5;
    ov.beginPath(); ov.roundRect(292 - 205, 820, 410, 84, 18); ov.fill(); ov.stroke();
    ov.fillStyle = PAL.cyan;
    ov.beginPath(); ov.roundRect(788 - 205, 820, 410, 84, 18); ov.fill(); ov.stroke();
    ov.fillStyle = PAL.ink; ov.font = '46px ArchivoBlack'; ov.textAlign = 'center'; ov.textBaseline = 'middle';
    ov.fillText('START MENU', 292, 865); ov.fillText('ICONS', 788, 865);
    ov.restore();
    vsChip(540, 1035, 54, seg(lt, .95, 1.25));
  } else if (idx === 7) {
    // payoff: seven million in five weeks, bar still anchors Windows
    boxes8.forEach((b, i) => {
      const p = E(seg(lt, .5 + i * .28, .95 + i * .28));
      b.g.visible = p > 0;
      b.g.position.set(-66 + i * 22, -28 + (1 - p) * 22 + bob(t + i * .2) * .6, 6);
      b.g.scale.setScalar(.72 * Math.max(.01, p));
      b.g.rotation.y = (i - 3) * .05;
    });
    const dp = E(seg(lt, 2.7, 3.4));
    desk8.g.visible = dp > 0;
    desk8.g.position.set(0, lerp(-88, -63, dp), 14);
    desk8.g.scale.setScalar(1.0);
    desk8.start.scale.setScalar(1 + .06 * Math.sin(Math.PI * 2 * t / 2));
    cam(-.03, .10, 640, -20);
    headline('7 MILLION', 448, 128, seg(lt, .05, .45));
    slip('IN FIVE WEEKS', 540, 606, 46, seg(lt, .5, .95), -.02);
    const cp = E(seg(lt, .6, 2.9));
    ov.save(); ov.globalAlpha = clamp(seg(lt, .6, 1.0) * 1.6);
    ov.font = '92px Anton'; ov.textAlign = 'center'; ov.textBaseline = 'middle';
    ov.fillStyle = YEL;
    const num = Math.round(7000000 * cp).toLocaleString('en-GB');
    ov.fillText(num, 549, 741); ov.fillStyle = PAL.ink; ov.fillText(num, 540, 732);
    ov.restore();
    for (let i = 0; i < 5; i++) {
      const wp = seg(lt, .8 + i * .42, 1.15 + i * .42);
      if (wp > 0) {
        ov.save(); ov.globalAlpha = clamp(wp * 1.6);
        ov.fillStyle = PAL.trans; ov.strokeStyle = PAL.ink; ov.lineWidth = 4;
        ov.beginPath(); ov.arc(340 + i * 100, 1148, 28, 0, 7); ov.fill(); ov.stroke();
        ov.fillStyle = '#FFFFFF'; ov.font = '700 30px Archivo';
        ov.textAlign = 'center'; ov.textBaseline = 'middle';
        ov.fillText('W' + (i + 1), 340 + i * 100, 1150);
        ov.restore();
      }
    }
    if (dp > 0) label('THAT BAR, STILL THERE', 540, 812, seg(lt, 3.5, 3.9), 'center', PAL.accent, 30);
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
  add(0.65, 'click', { g: .8 }); add(1.15, 'pop', { g: .6, n: 3 });
  add(1.85, 'click', { g: .7 }); add(3.15, 'click', { g: .6 });
  add(4.1, 'whoosh', { g: .5 }); add(4.85, 'ding', { g: .55 });
  for (let k = 0; k < 8; k++) add(5.35 + k * .11, 'tick', { g: .5, n: k });
  add(6.25, 'stamp', { g: .8 });
  add(7.6, 'click', { g: .75 }); add(8.0, 'click', { g: .75 }); add(8.4, 'click', { g: .75 });
  add(9.0, 'ding', { g: .55 });
  add(10.25, 'pop', { g: .6, n: 2 }); add(11.15, 'pop', { g: .6, n: 4 });
  add(12.3, 'tick', { g: .55, n: 5 }); add(13.15, 'ding', { g: .55 });
  add(14.95, 'whoosh', { g: .45 });
  for (let k = 0; k < 7; k++) add(15.35 + k * .16, 'tick', { g: .5, n: k });
  add(16.35, 'ding', { g: .6 });
  add(17.3, 'tick', { g: .5, n: 2 }); add(18.2, 'tick', { g: .5, n: 4 });
  add(19.1, 'tick', { g: .5, n: 6 }); add(20.0, 'pop', { g: .6, n: 3 });
  add(20.55, 'ding', { g: .65 });
  add(21.55, 'ding', { g: .7 }); add(22.1, 'pop', { g: .6, n: 3 }); add(22.5, 'pop', { g: .6, n: 5 });
  for (let k = 0; k < 7; k++) add(23.75 + k * .28, 'tick', { g: .55, n: k });
  add(26.35, 'whoosh', { g: .5 }); add(27.35, 'ding', { g: .6 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
