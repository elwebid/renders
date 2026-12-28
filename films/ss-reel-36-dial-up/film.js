// Dial-Up Internet - Silicon Sagas Reel 36. Precise-mechanism (signature
// format), portrait 1080x1920, 30 s. Native engine: three.js soft-cel
// shader + own-colour outline pass (engine/outline.js, copied via Reel 33
// precise-mechanism; Rule 2, no downgrade; core/ and styles/ untouched).
// Score/mix/headline/caption pipeline follows Reel 35. Bright off-white
// paper, never dark. Generic modem/phone/computer imagery only, plain
// typography, no brand logos or wordmarks (names in text only), stylised
// mechanism art, never a real photo. Signature: hook claim big Anton
// frame 1 (438/572/692, yellow offset shadow), object large and in
// motion, either/or question spoken + shown 21.15 s before the payoff,
// end card 27.90-30.0 morphing back into the hook frame (motion periods
// divide 30 s). Eye trace: focal subject stays centre-third at every cut
// (text top, subject centre); elements slide in, never teleport.
// Story: computer called the internet -> it dialled another modem ->
// screamed negotiation, test + agree speed -> data as sound in the voice
// band -> line busy -> pick up, drop out -> screech or silence? ->
// rarely hit 56k, brought the web home -> end card -> loop.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, lerp, seg, E } from './ease.js';
import { makeOutline } from './engine/outline.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 3.50, 7.40, 11.30, 14.90, 18.30, 21.15, 23.20, 27.90];
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 3.50, text: 'Dial-up internet was a phone call your computer made out loud.' },
  { id: 'v2', t: 3.50, end: 7.40, text: 'Your modem dialled another modem, then both screamed their introductions.' },
  { id: 'v3', t: 7.40, end: 11.30, text: 'That noise was negotiation: testing the line and agreeing a speed.' },
  { id: 'v4', t: 11.30, end: 14.90, text: 'Phone lines were built for voices, so data had to travel as sound.' },
  { id: 'v5', t: 14.90, end: 18.30, text: 'While you were online, nobody else could use the phone.' },
  { id: 'v6', t: 18.30, end: 21.15, text: 'Pick up another handset, and the connection could drop.' },
  { id: 'v7', t: 21.15, end: 23.20, text: 'The screech or the silence?' },
  { id: 'v8', t: 23.20, end: 27.90, text: 'A 56k modem rarely reached 56k, but that scream still brought the web home.' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));
const PAL = { paper: '#F3F0EA', plate: '#EAE4D6', neutral: '#DDD8CF', shell: '#CFC9BB',
  ink: '#25282D', grey: '#7A756D', power: '#E6B94F', trans: '#79B09F', reg: '#8A97D4',
  accent: '#E8472A', screen: '#C3CDE9', white: '#FAF8F3', key: '#F1EDE2',
  media: '#3A3F47', metal: '#E8E4DA', glass: '#5E7FA6', shiny: '#D9E2EC',
  pink: '#E8A0BF', cyan: '#8FD0D8', violet: '#B7A6E0', cream: '#F6E7C8' };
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
// ---- generic mechanism objects (colour = system: power yellow,
// transmission green, control violet, accent red-orange protagonist) ----
function buildDesktop() {
  const g = new THREE.Group();
  add(g, rbox(64, 50, 30, 5), PAL.cream, 0, 8, 0);                 // CRT body
  add(g, rbox(50, 37, 2, 2), PAL.media, 0, 11, 15.2);              // bezel
  add(g, rbox(44, 31, 1.4, 1), PAL.screen, 0, 11, 16.2);           // screen
  const bars = [];
  for (let i = 0; i < 7; i++)
    bars.push(add(g, rbox(3.4, 8, 1, 1), i % 2 ? PAL.accent : PAL.trans, -16.5 + i * 5.5, 14, 17.2));
  letterPlane(g, 'ONLINE', 0, 0, 17.4, 28, '#25282D');
  add(g, new THREE.CylinderGeometry(2.2, 2.2, 2, 16).rotateX(Math.PI / 2), PAL.accent, 24, -11, 15.4);
  add(g, rbox(30, 6, 22, 2), PAL.shell, 0, -20, 2);                // stand
  add(g, rbox(62, 5, 20, 2), PAL.neutral, 0, -27, 12);             // keyboard slab
  for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++)
    add(g, rbox(5, 1.6, 4, .8), PAL.white, -26 + c * 6.5, -24.2, 7 + r * 5.5);
  return { g, bars };
}
function buildModem(label = 'MODEM') {
  const g = new THREE.Group();
  add(g, rbox(62, 15, 34, 4), PAL.shell, 0, 0, 0);
  add(g, rbox(62, 5, 35, 2), PAL.neutral, 0, 6, 0);
  letterPlane(g, label, -15, 1.5, 17.6, label.length > 5 ? 40 : 34);
  const leds = [];
  for (let i = 0; i < 5; i++)
    leds.push(add(g, new THREE.CylinderGeometry(2.1, 2.1, 1.8, 16).rotateX(Math.PI / 2),
      PAL.trans, 11 + i * 5, 1.5, 17.4));
  for (let i = 0; i < 6; i++)
    add(g, rbox(1.8, 7, 1, .8), PAL.grey, -26 + i * 3.4, -4.5, 17.3); // speaker grille
  return { g, leds };
}
function buildHandset(col = PAL.reg) {
  const g = new THREE.Group();
  const bar = add(g, rbox(52, 9, 13, 4), col, 0, 4, 0);
  bar.rotation.z = 0;
  for (const sx of [-1, 1]) {
    add(g, rbox(15, 16, 15, 5), col, sx * 21, -2, 0);
    add(g, new THREE.CylinderGeometry(5.6, 5.6, 2, 20).rotateX(Math.PI / 2), PAL.media, sx * 21, -3, 7.6);
    add(g, new THREE.CylinderGeometry(2.4, 2.4, 2.2, 14).rotateX(Math.PI / 2), PAL.ink, sx * 21, -3, 8.2);
  }
  return { g };
}
function buildPhone() {
  const g = new THREE.Group();
  add(g, rbox(58, 13, 42, 4), PAL.cream, 0, -8, 0);
  const keys = [];
  const digits = '123456789*0#';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    const k = add(g, rbox(11, 3.4, 8, 1.5), PAL.white, -14 + c * 14, .5, -12 + r * 9.5);
    keys.push(k);
    letterPlane(g, digits[r * 3 + c], -14 + c * 14, 3.4, -12 + r * 9.5, 9)
      .rotation.x = -Math.PI / 2.6;
  }
  add(g, rbox(10, 8, 34, 3), PAL.shell, -24, 2, 0);
  add(g, rbox(10, 8, 34, 3), PAL.shell, 24, 2, 0);
  return { g, keys };
}
function buildSocket() {
  const g = new THREE.Group();
  add(g, rbox(30, 42, 5, 3), PAL.white, 0, 0, 0);
  add(g, rbox(15, 17, 3, 2), PAL.neutral, 0, 7, 3);
  add(g, rbox(3, 9, 2, 1), PAL.ink, -4, 7, 4.6);
  add(g, rbox(3, 9, 2, 1), PAL.ink, 4, 7, 4.6);
  add(g, new THREE.CylinderGeometry(2.4, 2.4, 2, 14).rotateX(Math.PI / 2), PAL.grey, 0, 17, 3);
  letterPlane(g, 'PHONE LINE', 0, -15, 4.4, 30);
  return { g };
}
function buildRouter() {
  const g = new THREE.Group();
  add(g, rbox(58, 13, 34, 4), PAL.white, 0, 0, 0);
  add(g, rbox(58, 4, 35, 2), PAL.cyan, 0, 5.5, 0);
  const leds = [];
  for (let i = 0; i < 4; i++)
    leds.push(add(g, new THREE.CylinderGeometry(2, 2, 1.8, 16).rotateX(Math.PI / 2),
      PAL.trans, -22 + i * 7, -1, 17.4));
  for (const sx of [-1, 1]) {
    const a = add(g, new THREE.CylinderGeometry(1.7, 2.4, 34, 12), PAL.media, sx * 24, 22, -8);
    a.rotation.z = sx * -.16;
    add(g, new THREE.SphereGeometry(3.2, 14, 10), PAL.media, sx * 29.4, 38.5, -8);
  }
  letterPlane(g, 'BROADBAND', 13, -1, 17.8, 27);
  return { g, leds };
}
function buildHouse() {
  const g = new THREE.Group();
  add(g, rbox(56, 40, 30, 3), PAL.cream, 0, -8, 0);
  const roof = add(g, new THREE.ConeGeometry(44, 26, 4), PAL.accent, 0, 24, 0);
  roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, .72);
  add(g, rbox(14, 24, 2, 2), PAL.trans, -12, -16, 15.4);
  add(g, new THREE.SphereGeometry(1.8, 12, 8), PAL.ink, -7.5, -16, 16.8);
  add(g, rbox(16, 16, 2, 2), PAL.power, 13, -6, 15.4);
  add(g, rbox(2, 16, 1, .8), PAL.ink, 13, -6, 16.6);
  add(g, rbox(16, 2, 1, .8), PAL.ink, 13, -6, 16.6);
  add(g, rbox(9, 18, 9, 2), PAL.shell, 19, 26, -4);
  return { g };
}
function buildBit(ch, col) {
  const g = new THREE.Group();
  add(g, rbox(13, 13, 13, 2.5), col, 0, 0, 0);
  letterPlane(g, ch, 0, 0, 7, 13, '#FFFFFF');
  return { g };
}
function cordDots(n, col = PAL.ink) {
  const g = new THREE.Group(); const dots = [];
  for (let i = 0; i < n; i++)
    dots.push(add(g, new THREE.SphereGeometry(1.35, 12, 9), col, 0, 0, 0));
  scene.add(g);
  return { g, dots };
}
function layCord(c, pts, p) {
  c.g.visible = p > 0;
  const curve = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q)));
  c.dots.forEach((d, i) => {
    const u = i / (c.dots.length - 1);
    d.visible = u <= p;
    const v = curve.getPoint(u);
    d.position.copy(v);
  });
}
// ---- cast ----
const deskH = buildDesktop(); scene.add(deskH.g);
const modemH = buildModem(); scene.add(modemH.g);
const handH = buildHandset(); scene.add(handH.g);
const phone1 = buildPhone(); scene.add(phone1.g);
const hand1 = buildHandset(PAL.accent); scene.add(hand1.g);
const sock1 = buildSocket(); scene.add(sock1.g);
const cord1 = cordDots(26);
const modemA = buildModem('YOUR MODEM'); scene.add(modemA.g);
const modemB = buildModem('THEIR MODEM'); scene.add(modemB.g);
const bits = [];
for (let i = 0; i < 8; i++) { const b = buildBit(i % 2 ? '0' : '1', i % 2 ? PAL.reg : PAL.trans); scene.add(b.g); bits.push(b); }
const modem4 = buildModem(); scene.add(modem4.g);
const hand4 = buildHandset(); scene.add(hand4.g);
const hand4b = buildHandset(PAL.grey); scene.add(hand4b.g);
const hand5 = buildHandset(PAL.accent); scene.add(hand5.g);
const hand5b = buildHandset(); scene.add(hand5b.g);
const modem5 = buildModem(); scene.add(modem5.g);
const modemQ = buildModem(); scene.add(modemQ.g);
const routerQ = buildRouter(); scene.add(routerQ.g);
const house8 = buildHouse(); scene.add(house8.g);
const modem8 = buildModem(); scene.add(modem8.g);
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
  ov.beginPath(); ov.roundRect(280, 300, 520, 34, 8); ov.fill(); ov.stroke();
  ov.font = '400 25px NotoSansMono'; ov.textAlign = 'center'; ov.textBaseline = 'middle';
  ov.fillStyle = PAL.ink;
  ov.fillText('Sources: ITU-T · USRobotics', 540, 318);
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
const ALL = () => [deskH.g, modemH.g, handH.g, phone1.g, hand1.g, sock1.g, cord1.g,
  modemA.g, modemB.g, ...bits.map(b => b.g), modem4.g, hand4.g, hand4b.g,
  hand5.g, hand5b.g, modem5.g, modemQ.g, routerQ.g, house8.g, modem8.g];
function hideAll() { ALL().forEach(o => { o.visible = false; }); }
function blinkLeds(leds, t, on = true) {
  leds.forEach((l, i) => setCol(l, on && Math.sin(Math.PI * 2 * t / 1 + i * 1.7) > -.2
    ? (i === 0 ? PAL.accent : PAL.trans) : PAL.grey));
}
function hookFrame(t, mode, p) {
  deskH.g.visible = true; modemH.g.visible = true; handH.g.visible = true;
  deskH.g.position.set(-18, -14 + bob(t) * .9, 0);
  deskH.g.scale.setScalar(1.05);
  deskH.g.rotation.y = .10 + Math.sin(Math.PI * t) * .05;
  deskH.bars.forEach((b, i) => {
    const s = .45 + .55 * Math.abs(Math.sin(Math.PI * 2 * t / 2 + i * .9));
    b.scale.y = s; b.position.y = 14;
  });
  modemH.g.position.set(-16, -54 + bob(t + .5) * .7, 16);
  modemH.g.rotation.y = .08;
  blinkLeds(modemH.leds, t);
  handH.g.position.set(44, -30 + bob(t + .25) * 1.1, 14);
  handH.g.scale.setScalar(1.12);
  handH.g.rotation.z = -.5 + Math.sin(Math.PI * t) * .07;
  handH.g.rotation.y = -.25;
  cam(-.04, .10, 620, -20);
  const hookText = hp => {
    headline('YOUR COMPUTER', 438, 118, hp);
    headline('CALLED THE', 572, 128, hp);
    headline('INTERNET', 692, 128, hp);
  };
  if (mode === 'hook') { hookText(1); arcs(838, 1035, t, 1); arcs(300, 905, t, 1, PAL.trans, -1); }
  else {
    const out = E(seg(p, 0, .55));
    ov.save(); ov.translate(0, -out * 840);
    headline('FORGOTTEN TECH,', 438, 112, 1);
    headline('TWICE A DAY', 572, 128, 1);
    slip('FOLLOW SILICON SAGAS', 540, 712, 50, 1, -.03);
    ov.restore();
    const hp = seg(p, .35, 1);
    if (hp > 0) { hookText(hp); arcs(838, 1035, t, hp); arcs(300, 905, t, hp, PAL.trans, -1); }
  }
}
function cardAtTime(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c) i = j; }); return i; }
function stage(t, idx, lt) {
  hideAll();
  if (idx === 0) {
    hookFrame(t, 'hook', 1);
    
  } else if (idx === 1) {
    phone1.g.visible = true; hand1.g.visible = true; sock1.g.visible = true;
    const p = E(seg(lt, .1, .9));
    phone1.g.position.set(lerp(-70, -30, p), -38 + bob(t) * .7, 4);
    phone1.g.scale.setScalar(1.28);
    phone1.g.rotation.y = .16; phone1.g.rotation.x = .18;
    hand1.g.position.set(-30, -14 + bob(t + .4) * .9, 12);
    hand1.g.scale.setScalar(1.15);
    hand1.g.rotation.z = -.08 + Math.sin(Math.PI * t) * .04;
    const seq = [4, 1, 8, 0, 6, 2, 9, 3];
    const lit = Math.floor(seg(lt, .9, 2.9) * seq.length);
    phone1.keys.forEach((k, i) => setCol(k, seq.slice(0, lit).includes(i) ? PAL.power : PAL.white));
    const sp = E(seg(lt, 1.6, 2.3));
    sock1.g.visible = sp > 0;
    sock1.g.position.set(lerp(96, 52, sp), -28 + bob(t + .6) * .7, 0);
    sock1.g.scale.setScalar(1.15);
    sock1.g.rotation.y = -.14;
    layCord(cord1, [[0, -50, 10], [20, -62, 14], [40, -56, 12], [52, -42, 8]], seg(lt, 2.2, 3.1));
    cam(-.04, .11, 640, -20);
    headline('FIRST, IT DIALLED', 448, 104, seg(lt, .05, .45));
    slip('TOUCH TONES, ONE BY ONE', 540, 606, 42, seg(lt, .5, .95), -.02);
    label('MODEM DIALS', 330, 742, seg(lt, 1.0, 1.45));
    label('WALL SOCKET', 800, 742, seg(lt, 2.2, 2.65));
    label('ANOTHER MODEM ANSWERS', 540, 1246, seg(lt, 3.0, 3.45), 'center', PAL.ink, 30);
  } else if (idx === 2) {
    modemA.g.visible = true; modemB.g.visible = true;
    const p = E(seg(lt, .1, .9));
    modemA.g.position.set(lerp(-84, -42, p), -40 + bob(t) * .8, 6);
    modemA.g.scale.setScalar(1.05);
    modemA.g.rotation.y = .30;
    modemB.g.position.set(lerp(84, 42, p), -40 + bob(t + .5) * .8, 6);
    modemB.g.scale.setScalar(1.05);
    modemB.g.rotation.y = -.30;
    blinkLeds(modemA.leds, t); blinkLeds(modemB.leds, t + .5);
    cam(-.04, .11, 640, -20);
    headline('BOTH SCREAMED', 448, 118, seg(lt, .05, .45));
    slip('HELLO, IN MODEM', 540, 606, 46, seg(lt, .5, .95), -.02);
    wave(290, 790, 955, 58, 5, t, seg(lt, .7, 1.5), PAL.accent, 8, .35);
    label('TEST THE LINE', 330, 742, seg(lt, 1.4, 1.85), 'center', PAL.ink, 30);
    leader(330, 768, 330, 885, seg(lt, 1.4, 1.85), PAL.trans);
    label('AGREE A SPEED', 750, 742, seg(lt, 2.1, 2.55), 'center', PAL.ink, 30);
    leader(750, 768, 740, 885, seg(lt, 2.1, 2.55), PAL.reg);
    tickMark(540, 1185, 34, seg(lt, 3.0, 3.4), PAL.trans);
    label('NEGOTIATION, NOT NOISE', 540, 1246, seg(lt, 3.05, 3.5), 'center', PAL.ink, 30);
  } else if (idx === 3) {
    const p = E(seg(lt, .2, 3.1));
    bits.forEach((b, i) => {
      b.g.visible = true;
      const u = clamp(p * 1.25 - i * .035);
      const x = lerp(-60 + (i % 4) * 17, -58 + i * 16.5, E(u));
      const y = lerp(-8 - Math.floor(i / 4) * 19, -26 + Math.sin(i * 1.9) * 6, E(u));
      b.g.position.set(x, y + bob(t + i * .2) * .6, 8);
      b.g.rotation.y = Math.sin(Math.PI * t + i) * .18;
      const s = lerp(1.25, .8, E(u)); b.g.scale.setScalar(s);
    });
    cam(-.04, .11, 640, -20);
    headline('DATA AS SOUND', 448, 118, seg(lt, .05, .45));
    slip('LINES BUILT FOR VOICES', 540, 606, 42, seg(lt, .5, .95), -.02);
    // voice band diagram: rails + wave inside
    const bp = seg(lt, 1.1, 1.7);
    if (bp > 0) {
      ov.save(); ov.globalAlpha = clamp(bp * 1.6);
      ov.fillStyle = '#FFFFFF'; ov.strokeStyle = PAL.ink; ov.lineWidth = 4;
      ov.beginPath(); ov.roundRect(120, 1060, 840, 118, 14); ov.fill(); ov.stroke();
      ov.fillStyle = PAL.cyan;
      ov.beginPath(); ov.roundRect(300, 1060, 480, 118, 0); ov.fill();
      ov.strokeStyle = PAL.ink; ov.lineWidth = 3; ov.setLineDash([3, 10]);
      ov.beginPath(); ov.moveTo(300, 1060); ov.lineTo(300, 1178);
      ov.moveTo(780, 1060); ov.lineTo(780, 1178); ov.stroke(); ov.setLineDash([]);
      ov.restore();
      wave(150, 930, 1119, 34, 7, t, seg(lt, 1.5, 2.6), PAL.accent, 6);
    }
    
    
    label('VOICE BAND · 300 TO 3400 Hz', 540, 1246, seg(lt, 2.5, 2.95), 'center', PAL.ink, 30);
  } else if (idx === 4) {
    modem4.g.visible = true; hand4.g.visible = true; hand4b.g.visible = true;
    const p = E(seg(lt, .1, .9));
    modem4.g.position.set(lerp(-80, -42, p), -50 + bob(t) * .7, 8);
    modem4.g.scale.setScalar(1.15);
    modem4.g.rotation.y = .18; blinkLeds(modem4.leds, t);
    hand4.g.position.set(-42, -18 + bob(t + .4) * .9, 12);
    hand4.g.scale.setScalar(1.12);
    hand4.g.rotation.z = -.35 + Math.sin(Math.PI * t) * .05;
    const q = E(seg(lt, .9, 1.5));
    hand4b.g.visible = q > 0;
    hand4b.g.position.set(lerp(92, 46, q), -26 + bob(t + .7) * .8, 6);
    hand4b.g.scale.setScalar(1.12);
    hand4b.g.rotation.z = .3;
    cam(-.04, .11, 640, -20);
    headline('THE LINE WAS BUSY', 448, 104, seg(lt, .05, .45));
    slip('ONE CALL AT A TIME', 540, 606, 44, seg(lt, .5, .95), -.02);
    label('YOU, ONLINE', 300, 742, seg(lt, 1.0, 1.45), 'center', PAL.ink, 30);
    label('EVERYONE ELSE', 800, 742, seg(lt, 1.8, 2.25), 'center', PAL.grey, 30);
    stamp('BUSY', 800, 1160, seg(lt, 2.3, 2.65));
  } else if (idx === 5) {
    hand5.g.visible = true; hand5b.g.visible = true; modem5.g.visible = true;
    const lift = E(seg(lt, .8, 1.7));
    hand5b.g.position.set(-44, -26 + bob(t) * .8, 8);
    hand5b.g.scale.setScalar(1.12);
    hand5b.g.rotation.z = -.25;
    hand5.g.position.set(46, lerp(-48, -14, lift) + bob(t + .5) * .8, 10);
    hand5.g.scale.setScalar(1.12);
    hand5.g.rotation.z = lerp(.15, -.45, lift);
    modem5.g.position.set(0, -62 + bob(t + .3) * .6, 12);
    blinkLeds(modem5.leds, t, lt < 1.8);
    if (lt >= 1.8) modem5.leds.forEach(l => setCol(l, PAL.accent));
    cam(-.04, .11, 640, -20);
    headline('ONE PICKUP', 438, 128, seg(lt, .05, .4));
    headline('COULD DROP IT', 572, 118, seg(lt, .2, .55));
    // connection line that snaps
    const snap = E(seg(lt, 1.7, 2.05));
    ov.save(); ov.strokeStyle = PAL.trans; ov.lineWidth = 8; ov.lineCap = 'round';
    ov.setLineDash([2, 16]);
    ov.beginPath(); ov.moveTo(280, 1010); ov.lineTo(lerp(540, 430, snap), 1010); ov.stroke();
    ov.beginPath(); ov.moveTo(lerp(540, 650, snap), 1010); ov.lineTo(800, 1010); ov.stroke();
    ov.setLineDash([]); ov.restore();
    if (snap > 0) {
      ov.save(); ov.strokeStyle = PAL.accent; ov.lineWidth = 9; ov.lineCap = 'round';
      ov.beginPath();
      ov.moveTo(500, 975); ov.lineTo(540, 1010); ov.lineTo(505, 1045);
      ov.moveTo(580, 975); ov.lineTo(540, 1010); ov.lineTo(575, 1045);
      ov.stroke(); ov.restore();
    }
    stamp('DISCONNECTED', 540, 1130, seg(lt, 2.15, 2.5), PAL.accent, 46);
  } else if (idx === 6) {
    modemQ.g.visible = true; routerQ.g.visible = true;
    const p = E(seg(lt, .3, .85));
    modemQ.g.position.set(lerp(-84, -42, p), -52 + bob(t) * .8, 6);
    modemQ.g.scale.setScalar(.88);
    modemQ.g.rotation.y = .16; blinkLeds(modemQ.leds, t);
    routerQ.g.position.set(lerp(84, 42, p), -54 - bob(t) * .8, 6);
    routerQ.g.scale.setScalar(.88);
    routerQ.g.rotation.y = -.16; blinkLeds(routerQ.leds, t + .5);
    cam(0, .11, 640, -20);
    headline('THE SCREECH', 438, 128, seg(lt, .02, .3));
    headline('OR', 572, 92, seg(lt, .14, .42));
    headline('THE SILENCE?', 692, 118, seg(lt, .26, .54));
    // split panels
    [[292, PAL.power, 'SCREECH'], [788, PAL.cyan, 'SILENCE']].forEach(([x, col, name], i) => {
      const pp = E(seg(lt, .3 + i * .16, .75 + i * .16));
      if (pp <= 0) return;
      ov.save(); ov.globalAlpha = clamp(pp * 1.6);
      ov.translate(x, 1035 + (1 - pp) * 60);
      ov.strokeStyle = PAL.ink; ov.lineWidth = 6; ov.lineJoin = 'round';
      ov.fillStyle = 'rgba(255,255,255,.35)';
      ov.beginPath(); ov.roundRect(-205, -215, 410, 430, 18); ov.fill(); ov.stroke();
      ov.fillStyle = col;
      ov.beginPath(); ov.roundRect(-205, -215, 410, 84, 18); ov.fill(); ov.stroke();
      ov.fillStyle = PAL.ink; ov.font = '50px ArchivoBlack'; ov.textAlign = 'center'; ov.textBaseline = 'middle';
      ov.fillText(name, 0, -170);
      ov.restore();
    });
    wave(150, 434, 950, 30, 6, t, seg(lt, .8, 1.3), PAL.accent, 7, .4);
    arcs(788, 950, t, seg(lt, .9, 1.3), PAL.trans, 1);
    arcs(788, 950, t, seg(lt, .9, 1.3), PAL.trans, -1);
    vsChip(540, 1035, 54, seg(lt, .95, 1.25));
    label('DIAL-UP', 292, 1246, seg(lt, 1.1, 1.45), 'center', PAL.ink, 28);
    label('BROADBAND', 788, 1246, seg(lt, 1.2, 1.55), 'center', PAL.ink, 28);
  } else if (idx === 7) {
    house8.g.visible = true; modem8.g.visible = true;
    const p = E(seg(lt, .1, .9));
    house8.g.position.set(lerp(90, 46, p), -30 + bob(t + .4) * .7, 2);
    house8.g.scale.setScalar(1.08);
    house8.g.rotation.y = -.12;
    modem8.g.position.set(46, -64 + bob(t) * .6, 14);
    modem8.g.scale.setScalar(.8); blinkLeds(modem8.leds, t);
    cam(-.04, .11, 640, -20);
    headline('RARELY HIT 56K', 448, 112, seg(lt, .05, .45));
    slip('BUT IT BROUGHT THE WEB HOME', 540, 606, 36, seg(lt, .5, .95), -.02);
    // gauge, needle climbs and stops short of 56
    const gp = seg(lt, .7, 1.2);
    if (gp > 0) {
      const cx = 305, cy = 1085, r = 178;
      ov.save(); ov.globalAlpha = clamp(gp * 1.6);
      ov.fillStyle = '#FFFFFF'; ov.strokeStyle = PAL.ink; ov.lineWidth = 6;
      ov.beginPath(); ov.arc(cx, cy, r, Math.PI, 0); ov.closePath(); ov.fill(); ov.stroke();
      ov.strokeStyle = PAL.accent; ov.lineWidth = 16;
      ov.beginPath(); ov.arc(cx, cy, r - 14, -Math.PI * .16, 0); ov.stroke();
      ov.fillStyle = PAL.ink; ov.font = '400 25px NotoSansMono';
      ov.textAlign = 'center'; ov.textBaseline = 'middle';
      [[0, '0'], [28.8, '28.8'], [56, '56K']].forEach(([v, s]) => {
        const a = Math.PI - (v / 56) * Math.PI;
        const x0 = cx + Math.cos(a) * (r - 34), y0 = cy - Math.sin(a) * (r - 34);
        const x1 = cx + Math.cos(a) * (r - 58), y1 = cy - Math.sin(a) * (r - 58);
        ov.strokeStyle = PAL.ink; ov.lineWidth = 4;
        ov.beginPath(); ov.moveTo(x0, y0); ov.lineTo(x1, y1); ov.stroke();
        ov.fillText(s, cx + Math.cos(a) * (r - 84), cy - Math.sin(a) * (r - 84) - 4);
      });
      const climb = E(seg(lt, 1.1, 2.9));
      const val = 53 * climb + Math.sin(Math.PI * 2 * t / 2) * 1.2 * climb;
      const a = Math.PI - (val / 56) * Math.PI;
      ov.strokeStyle = PAL.accent; ov.lineWidth = 11; ov.lineCap = 'round';
      ov.beginPath(); ov.moveTo(cx, cy);
      ov.lineTo(cx + Math.cos(a) * (r - 44), cy - Math.sin(a) * (r - 44)); ov.stroke();
      ov.fillStyle = PAL.ink;
      ov.beginPath(); ov.arc(cx, cy, 15, 0, 7); ov.fill();
      ov.restore();
      label('STOPPED SHORT', 305, 1165, seg(lt, 2.9, 3.3), 'center', PAL.accent, 30);
    }
    arcs(800, 845, t, seg(lt, 1.8, 2.3), PAL.trans, 1);
    tickMark(800, 1215, 32, seg(lt, 3.4, 3.75), PAL.trans);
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
  add(0.45, 'handshake', { g: .5 }); add(1.6, 'chirp', { g: .55 }); add(2.5, 'pop', { g: .6, n: 3 });
  for (let k = 0; k < 8; k++) add(4.4 + k * .26, 'dtmf', { g: .55, n: k });
  add(6.6, 'ding', { g: .55 }); add(7.05, 'whoosh', { g: .5 });
  add(8.1, 'handshake', { g: .6 }); add(9.5, 'chirp', { g: .55 });
  add(10.45, 'ding', { g: .6 });
  for (let k = 0; k < 6; k++) add(12.2 + k * .3, 'tick', { g: .5, n: k });
  add(13.9, 'whoosh', { g: .5 }); add(14.35, 'ding', { g: .55 });
  add(16.1, 'busy', { g: .55 }); add(16.9, 'stamp', { g: .8 }); add(17.5, 'pop', { g: .55, n: 2 });
  add(19.15, 'pop', { g: .6, n: 5 }); add(20.05, 'drop', { g: .75 }); add(20.5, 'stamp', { g: .8 });
  add(21.55, 'ding', { g: .7 }); add(21.95, 'handshake', { g: .45 }); add(22.5, 'pop', { g: .6, n: 3 });
  for (let k = 0; k < 6; k++) add(24.3 + k * .3, 'tick', { g: .55, n: k });
  add(26.2, 'chime', { g: .55 }); add(27.1, 'ding', { g: .65 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
