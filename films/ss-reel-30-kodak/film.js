// Kodak — Silicon Sagas Reel 30. Precise-mechanism (signature format),
// portrait 1080x1920, 30 s. Native engine copied from Reel 27: three.js
// soft-cel shader + own-colour outline pass (engine/outline.js), canvas
// overlay labels with leaders. Rule 2: no downgrade; core/ and styles/
// untouched. Bright off-white paper, never dark. Generic camera / film
// canister / phone / documents only; Kodak/Sasson as plain typography,
// no logos or wordmarks, stylised mechanism art, never a real photo.
// Signature: hook claim big Anton frame 1 (438/572/692, yellow offset
// shadow), objects large and in motion, either/or question spoken +
// shown 21.15 s before payoff, end card 27.90-30.0 morphing back into
// the hook frame (motion periods divide 30 s).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, lerp, seg, E } from './ease.js';
import { makeOutline } from './engine/outline.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 2.50, 6.53, 10.13, 13.46, 17.30, 21.15, 24.20, 27.90];
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 2.50, text: 'Kodak invented the digital camera, then feared it.' },
  { id: 'v2', t: 2.50, end: 6.53, text: 'In 1975, engineer Steven Sasson built one from a movie lens and a sensor.' },
  { id: 'v3', t: 6.53, end: 10.13, text: 'It weighed eight pounds, held a tiny black-and-white image, and needed twenty-three seconds.' },
  { id: 'v4', t: 10.13, end: 13.46, text: 'Kodak made its money selling film, so a filmless camera threatened the business.' },
  { id: 'v5', t: 13.46, end: 17.30, text: 'Kodak patented the idea and later held over a thousand digital imaging patents.' },
  { id: 'v6', t: 17.30, end: 21.15, text: 'But phones took the photos, film sales collapsed, and bankruptcy followed in 2012.' },
  { id: 'v7', t: 21.15, end: 24.20, text: 'Film roll or phone camera?' },
  { id: 'v8', t: 24.20, end: 27.90, text: 'Kodak still makes film today. The thing it feared never quite killed it.' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));
const PAL = { paper: '#F3F0EA', plate: '#EAE4D6', neutral: '#DDD8CF', shell: '#CFC9BB',
  ink: '#25282D', grey: '#7A756D', power: '#E6B94F', trans: '#79B09F', reg: '#8A97D4',
  accent: '#E8472A', screen: '#C3CDE9', white: '#FAF8F3', key: '#F1EDE2',
  media: '#3A3F47', metal: '#E8E4DA', glass: '#5E7FA6' };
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
    if (!gl_FrontFacing) {
      if (cut > .5) {
        float u = vW.x + vW.y;
        float f = abs(fract(u / .9) - .5);
        float line = 1. - smoothstep(.13, .21, f);
        vec3 base = mix(col, vec3(1.), .18);
        gl_FragColor = vec4(mix(base, col * .55, line * .85), 1.);
        return;
      }
      n = -n;
    }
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
function setCol(mesh, hex, k = 1) {
  mesh.material.uniforms.R.value = 1e3;
  mesh.material.uniforms.colB.value.copy(mesh.userData.base).lerp(new THREE.Color(hex), k);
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
function buildProto() {
  const g = new THREE.Group();
  const body = add(g, rbox(82, 56, 26, 4), PAL.reg);
  add(g, rbox(82, 10, 27, 3), PAL.shell, 0, 25, 0);
  add(g, rbox(30, 6, 8, 2), PAL.ink, 18, 32, 0);
  add(g, new THREE.CylinderGeometry(5, 5, 5, 24), PAL.power, -30, 31, 0);
  add(g, new THREE.CylinderGeometry(4, 4, 5, 24), PAL.accent, 34, 31, 0);
  const lens = new THREE.Group(); lens.position.set(-20, 4, 13); g.add(lens);
  add(lens, new THREE.CylinderGeometry(17, 18.5, 16, 40).rotateX(Math.PI / 2), PAL.media, 0, 0, 6);
  add(lens, new THREE.TorusGeometry(16.2, 2.2, 10, 44), PAL.power, 0, 0, 14);
  add(lens, new THREE.CylinderGeometry(12.5, 12.5, 2, 36).rotateX(Math.PI / 2), PAL.glass, 0, 0, 14.5);
  add(lens, new THREE.CylinderGeometry(6.5, 6.5, 2.4, 28).rotateX(Math.PI / 2), PAL.ink, 0, 0, 15.2);
  add(lens, new THREE.CylinderGeometry(2.6, 2.6, 2.6, 20).rotateX(Math.PI / 2), PAL.screen, -3.4, 3.6, 15.6);
  const ringDots = new THREE.Group(); lens.add(ringDots);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    add(ringDots, rbox(3, 3, 2, 1), i % 2 ? PAL.white : PAL.accent,
      Math.cos(a) * 16.2, Math.sin(a) * 16.2, 15.5);
  }
  add(g, rbox(30, 30, 2, 2), PAL.ink, 22, 6, 13.4);
  const cells = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++)
    cells.push(add(g, rbox(5.6, 5.6, 1.2, .8), (r + c) % 2 ? PAL.power : PAL.trans,
      11.4 + c * 7.1, -4.6 + r * 7.1, 14.8));
  add(g, rbox(58, 11, 1.6, 2), PAL.media, 0, -20, 13.4);
  add(g, new THREE.CylinderGeometry(4.2, 4.2, 1.6, 24).rotateX(Math.PI / 2), PAL.white, -16, -20, 14.4);
  add(g, new THREE.CylinderGeometry(4.2, 4.2, 1.6, 24).rotateX(Math.PI / 2), PAL.white, 16, -20, 14.4);
  add(g, rbox(24, 3.4, 1.2, 1), PAL.power, 0, -20, 14.4);
  letterPlane(g, '1975', 24, -13.5, 14.2, 17);
  return { g, body, lens, ringDots, cells };
}
function buildCanister(bandCol = PAL.power) {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(30, 30, 15, 48).rotateX(Math.PI / 2), PAL.metal);
  add(g, new THREE.TorusGeometry(29.4, 2.4, 10, 52), PAL.grey, 0, 0, 7.6);
  add(g, new THREE.CylinderGeometry(26.5, 26.5, 1.6, 48).rotateX(Math.PI / 2), PAL.white, 0, 0, 7.8);
  add(g, rbox(52, 15, 1.4, 2), bandCol, 0, 3, 8.8);
  add(g, rbox(52, 4.5, 1.4, 1.5), PAL.accent, 0, -6.5, 8.8);
  letterPlane(g, 'FILM', 0, 3, 9.8, 30);
  for (let i = 0; i < 3; i++)
    add(g, rbox(30 - i * 6, 2, 1, .8), PAL.reg, 0, -13.5 - i * 4.6, 8.8);
  add(g, new THREE.CylinderGeometry(4.5, 4.5, 2, 24).rotateX(Math.PI / 2), PAL.ink, 0, 17.5, 8.8);
  return { g };
}
function buildStrip(n = 7) {
  const g = new THREE.Group(); const segs = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Group(); s.position.x = (i - (n - 1) / 2) * 17; g.add(s); segs.push(s);
    add(s, rbox(17.6, 30, 1.6, 1.5), PAL.media);
    add(s, rbox(12.5, 18, 1, 1), i % 2 ? PAL.screen : PAL.trans, 0, 0, 1.1);
    add(s, new THREE.CylinderGeometry(3.4, 3.4, 1, 20).rotateX(Math.PI / 2), PAL.power, -2.5, 3.5, 1.8);
    const mtn = add(s, new THREE.ConeGeometry(5.5, 8, 4), PAL.reg, 1, -4, 1.8);
    mtn.rotation.y = Math.PI / 4; mtn.scale.z = .3;
    for (let k = 0; k < 3; k++) {
      add(s, rbox(3.2, 2.6, .9, .6), PAL.white, -5.4 + k * 5.4, 12.6, 1.1);
      add(s, rbox(3.2, 2.6, .9, .6), PAL.white, -5.4 + k * 5.4, -12.6, 1.1);
    }
  }
  return { g, segs };
}
function buildPhone() {
  const g = new THREE.Group();
  add(g, rbox(40, 80, 5, 7), PAL.ink);
  add(g, rbox(35, 75, 1.6, 6), PAL.reg, 0, 0, 2.8);
  add(g, rbox(20, 26, 2.2, 5), PAL.white, -6, 22, 3.8);
  add(g, new THREE.CylinderGeometry(6.4, 6.4, 2.6, 28).rotateX(Math.PI / 2), PAL.media, -10.5, 28, 5);
  add(g, new THREE.CylinderGeometry(3.4, 3.4, 3, 22).rotateX(Math.PI / 2), PAL.glass, -10.5, 28, 5.4);
  add(g, new THREE.CylinderGeometry(6.4, 6.4, 2.6, 28).rotateX(Math.PI / 2), PAL.media, -10.5, 15.5, 5);
  add(g, new THREE.CylinderGeometry(3.4, 3.4, 3, 22).rotateX(Math.PI / 2), PAL.glass, -10.5, 15.5, 5.4);
  add(g, new THREE.CylinderGeometry(2.6, 2.6, 2.4, 20).rotateX(Math.PI / 2), PAL.power, 1.5, 28, 4.8);
  add(g, rbox(28, 30, 1.4, 3), PAL.screen, 0, -16, 3.9);
  add(g, new THREE.CylinderGeometry(4.6, 4.6, 1.4, 24).rotateX(Math.PI / 2), PAL.power, -7, -7, 4.8);
  const m1 = add(g, new THREE.ConeGeometry(10, 15, 4), PAL.trans, -4, -20, 4.8);
  m1.rotation.y = Math.PI / 4; m1.scale.z = .3;
  const m2 = add(g, new THREE.ConeGeometry(7.5, 11, 4), PAL.reg, 7, -22, 4.9);
  m2.rotation.y = Math.PI / 4; m2.scale.z = .3;
  return { g };
}
function buildDoc() {
  const g = new THREE.Group();
  add(g, rbox(52, 68, 2.4, 2.5), PAL.white);
  add(g, rbox(52, 11, 1.2, 2), PAL.power, 0, 27, 1.6);
  letterPlane(g, 'PATENT', 0, 27, 2.6, 30);
  for (let i = 0; i < 6; i++)
    add(g, rbox(40 - (i % 3) * 7, 2.6, .9, 1), PAL.neutral, -2 + (i % 3) * 2, 15 - i * 6.4, 1.6);
  add(g, new THREE.CylinderGeometry(9, 9, 1.8, 32).rotateX(Math.PI / 2), PAL.accent, 14, -24, 1.8);
  add(g, new THREE.TorusGeometry(6.4, 1.3, 8, 32), PAL.white, 14, -24, 2.8);
  add(g, rbox(5, 13, 1.2, 1), PAL.accent, 9.5, -33, 1.2).rotation.z = .22;
  add(g, rbox(5, 13, 1.2, 1), PAL.power, 18.5, -33, 1.2).rotation.z = -.22;
  return { g };
}
function buildCassette() {
  const g = new THREE.Group();
  add(g, rbox(62, 40, 6, 4), PAL.media);
  add(g, rbox(52, 24, 1.6, 3), PAL.white, 0, 4, 3.4);
  add(g, rbox(52, 6, 1.2, 2), PAL.power, 0, 13, 4.2);
  const reels = [];
  [-15, 15].forEach(x => {
    const r = new THREE.Group(); r.position.set(x, 1, 4.6); g.add(r); reels.push(r);
    add(r, new THREE.CylinderGeometry(8.6, 8.6, 1.6, 28).rotateX(Math.PI / 2), PAL.ink);
    for (let i = 0; i < 3; i++) {
      const sp = add(r, rbox(2.6, 13.5, 1, .8), PAL.white, 0, 0, 1);
      sp.rotation.z = i * Math.PI / 3;
    }
  });
  add(g, rbox(30, 3.4, 1.2, 1), PAL.ink, 0, 1, 4.4);
  for (let i = 0; i < 4; i++)
    add(g, new THREE.CylinderGeometry(2.4, 2.4, 1.4, 18).rotateX(Math.PI / 2), PAL.shell, -21 + i * 14, -15.5, 3.4);
  return { g, reels };
}
function buildBoard(kind) {
  const g = new THREE.Group();
  add(g, rbox(56, 40, 3, 3), kind === 'sensor' ? PAL.trans : PAL.reg);
  if (kind === 'sensor') {
    add(g, rbox(30, 30, 2, 2), PAL.ink, -8, 0, 2.2);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++)
      add(g, rbox(5.6, 5.6, 1.2, .8), (r + c) % 2 ? PAL.power : PAL.white,
        -18.6 + c * 7.1, -10.6 + r * 7.1, 3.6);
    for (let i = 0; i < 4; i++)
      add(g, rbox(9, 4.5, 1.6, 1), PAL.media, 19, 13.5 - i * 9, 2.4);
  } else {
    add(g, rbox(20, 14, 2.6, 1.5), PAL.ink, -12, 6, 2.6);
    add(g, rbox(14, 10, 2.6, 1.5), PAL.media, 14, -8, 2.6);
    for (let i = 0; i < 5; i++) {
      add(g, rbox(46 - i * 5, 1.7, .9, .7), PAL.power, -2 + i * 2, 15.5 - i * 7.6, 2);
      add(g, new THREE.CylinderGeometry(2.1, 2.1, 1.6, 16).rotateX(Math.PI / 2),
        i % 2 ? PAL.accent : PAL.white, 21 - i * 4, 15.5 - i * 7.6, 2.4);
    }
  }
  return { g };
}
const hookCam = buildProto(); scene.add(hookCam.g);
const hookCan = buildCanister(); scene.add(hookCan.g);
const lensOnly = new THREE.Group(); scene.add(lensOnly);
add(lensOnly, new THREE.CylinderGeometry(19, 21, 24, 40).rotateX(Math.PI / 2), PAL.media);
add(lensOnly, new THREE.TorusGeometry(17.5, 2.6, 10, 44), PAL.power, 0, 0, 12.5);
add(lensOnly, new THREE.CylinderGeometry(13.5, 13.5, 2.4, 36).rotateX(Math.PI / 2), PAL.glass, 0, 0, 12.8);
add(lensOnly, new THREE.CylinderGeometry(7, 7, 3, 28).rotateX(Math.PI / 2), PAL.ink, 0, 0, 13.4);
add(lensOnly, new THREE.CylinderGeometry(2.8, 2.8, 3.2, 20).rotateX(Math.PI / 2), PAL.screen, -3.8, 4, 13.8);
for (let i = 0; i < 6; i++)
  add(lensOnly, rbox(2.2, 6, 2, .8), PAL.shell, -14 + i * 5.6, -19.5, 4);
const sensorBoard = buildBoard('sensor'); scene.add(sensorBoard.g);
const circuitBoard = buildBoard('circuit'); scene.add(circuitBoard.g);
const cassette = buildCassette(); scene.add(cassette.g);
const scaleG = new THREE.Group(); scene.add(scaleG);
add(scaleG, rbox(52, 9, 30, 3), PAL.shell, 0, -30, 0);
add(scaleG, rbox(9, 34, 9, 2), PAL.grey, 0, -9, -6);
add(scaleG, new THREE.CylinderGeometry(17, 17, 4, 36).rotateX(Math.PI / 2), PAL.white, 0, 12, 2);
add(scaleG, new THREE.TorusGeometry(16.4, 1.9, 10, 40), PAL.ink, 0, 12, 4.2);
for (let i = 0; i <= 4; i++) {
  const a = Math.PI * (0.78 - i * 0.39);
  add(scaleG, rbox(1.8, 4.6, 1, .7), PAL.ink, Math.cos(a) * 12.6, 12 + Math.sin(a) * 12.6, 4.6)
    .rotation.z = a - Math.PI / 2;
}
const needle = new THREE.Group(); needle.position.set(0, 12, 5); scaleG.add(needle);
add(needle, rbox(2.2, 13, 1, .8), PAL.accent, 0, 5, 0);
add(scaleG, new THREE.CylinderGeometry(3, 3, 2, 20).rotateX(Math.PI / 2), PAL.ink, 0, 12, 5.4);
add(scaleG, rbox(46, 4, 26, 2), PAL.media, 0, -24, 2);
const weightBlock = new THREE.Group(); scaleG.add(weightBlock);
add(weightBlock, rbox(30, 22, 18, 3), PAL.reg, 0, 0, 0);
add(weightBlock, new THREE.TorusGeometry(7.5, 2.6, 10, 28, Math.PI), PAL.ink, 0, 11, 0);
letterPlane(weightBlock, '8 LB', 0, -1, 9.6, 24, '#FAF8F3');
const pixelPlate = new THREE.Group(); scene.add(pixelPlate);
add(pixelPlate, rbox(58, 58, 3, 3), PAL.white);
add(pixelPlate, rbox(50, 50, 1.4, 2), PAL.ink, 0, 0, 1.8);
const pixels = [];
for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) {
  const shade = ((r * 7 + c * 13) % 5) / 4;
  const col = shade < .34 ? PAL.media : shade < .67 ? PAL.grey : PAL.white;
  pixels.push(add(pixelPlate, rbox(4.3, 4.3, 1.1, .6), col,
    -22.5 + c * 5, 22.5 - r * 5, 2.9));
}
const timerG = new THREE.Group(); scene.add(timerG);
add(timerG, rbox(124, 17, 3, 4), PAL.white);
add(timerG, rbox(112, 8, 1.6, 3), PAL.neutral, 0, 0, 1.8);
const timerFill = add(timerG, rbox(1, 8, 2.2, 3), PAL.accent, -56, 0, 2.2);
const strip4 = buildStrip(6); scene.add(strip4.g);
const rolls = [0, 1, 2].map(i => { const c = buildCanister(i === 1 ? PAL.trans : PAL.power); scene.add(c.g); return c; });
const cam4 = buildProto(); scene.add(cam4.g);
const docs = [0, 1, 2, 3, 4].map(() => { const d = buildDoc(); scene.add(d.g); return d; });
const phone6 = buildPhone(); scene.add(phone6.g);
const chart = new THREE.Group(); scene.add(chart);
add(chart, rbox(86, 74, 3, 4), PAL.white);
add(chart, rbox(74, 2.6, 1.4, 1), PAL.ink, 0, -30, 2);
add(chart, rbox(2.6, 62, 1.4, 1), PAL.ink, -34, 0, 2);
const bars = [];
[52, 40, 27, 15].forEach((h, i) => {
  bars.push(add(chart, rbox(12, h, 2.4, 1.5), i === 3 ? PAL.accent : PAL.power,
    -20 + i * 17, -30 + h / 2, 2.6));
});
const chartLine = [];
for (let i = 0; i < 4; i++)
  chartLine.push(add(chart, new THREE.CylinderGeometry(3.2, 3.2, 2, 20).rotateX(Math.PI / 2),
    PAL.ink, -20 + i * 17, -30 + [52, 40, 27, 15][i] + 4, 3.4));
const rollQ = buildCanister(); scene.add(rollQ.g);
const stripQ = buildStrip(3); scene.add(stripQ.g);
const phoneQ = buildPhone(); scene.add(phoneQ.g);
const can8 = buildCanister(); scene.add(can8.g);
const strip8 = buildStrip(7); scene.add(strip8.g);
const cam8 = buildProto(); scene.add(cam8.g);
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
function stamp(str, x, y, p, col = PAL.accent) {
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6);
  ov.translate(x, y); ov.rotate(-.12); ov.scale(1 + (1 - E(p)) * .8, 1 + (1 - E(p)) * .8);
  ov.font = '54px Anton'; const w = ov.measureText(str).width + 44;
  ov.strokeStyle = col; ov.lineWidth = 6; ov.beginPath(); ov.roundRect(-w / 2, -42, w, 84, 10); ov.stroke();
  ov.fillStyle = col; ov.textAlign = 'center'; ov.textBaseline = 'middle'; ov.fillText(str, 0, 3);
  ov.restore();
}
function drawCue(t) {
  ov.fillStyle = '#FFFFFF'; ov.strokeStyle = PAL.ink; ov.lineWidth = 3;
  ov.beginPath(); ov.roundRect(150, 300, 780, 34, 8); ov.fill(); ov.stroke();
  ov.font = '400 25px NotoSansMono'; ov.textAlign = 'center'; ov.textBaseline = 'middle';
  ov.fillStyle = PAL.ink;
  ov.fillText('Sources: SEC · Kodak · Sasson histories', 540, 318);
  const cue = CUES.find(c => t >= c.t - .05 && t < c.end);
  ov.fillStyle = YEL; ov.beginPath(); ov.roundRect(50, 1286, 1008, 142, 14); ov.fill();
  ov.fillStyle = '#FFFFFF'; ov.strokeStyle = PAL.ink; ov.lineWidth = 3;
  ov.beginPath(); ov.roundRect(36, 1272, 1008, 142, 14); ov.fill(); ov.stroke();
  if (!cue) return;
  const words = cue.text.split(' '), times = WORDS[cue.id] || words.map((_, i) => i * .3);
  const fs = cue.text.length > 68 ? 38 : 43;
  ov.font = `650 ${fs}px Archivo`; ov.textAlign = 'left';
  const lines = []; let cur = [];
  for (const w of words) {
    if (ov.measureText([...cur, w].join(' ')).width > 920 && cur.length) { lines.push(cur); cur = [w]; }
    else cur.push(w);
  }
  if (cur.length) lines.push(cur);
  let idx = 0; ov.fillStyle = PAL.ink;
  lines.forEach((lineWords, li) => {
    let x = 78; const y = lines.length === 1 ? 1346 : 1318 + li * 56;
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
const ALL = () => [hookCam.g, hookCan.g, lensOnly, sensorBoard.g, circuitBoard.g,
  cassette.g, scaleG, pixelPlate, timerG, strip4.g, cam4.g, phone6.g, chart,
  rollQ.g, stripQ.g, phoneQ.g, can8.g, strip8.g, cam8.g,
  ...rolls.map(r => r.g), ...docs.map(d => d.g)];
function hideAll() { ALL().forEach(o => { o.visible = false; }); }
function hookFrame(t, mode, p) {
  hookCam.g.visible = true; hookCan.g.visible = true;
  hookCan.g.position.set(-44, -26 + bob(t + .5) * 1.0, -14);
  hookCan.g.rotation.y = .18 + bob(t) * .02;
  hookCan.g.scale.setScalar(1.02);
  hookCam.g.position.set(16, -34 + bob(t) * 1.1, 6);
  hookCam.g.rotation.y = -.13 + bob(t) * .014;
  hookCam.g.rotation.x = .03;
  hookCam.g.scale.setScalar(1.02);
  hookCam.ringDots.rotation.z = t * Math.PI * 2 / 5;
  hookCam.cells.forEach((c, i) => {
    const on = Math.sin(Math.PI * 2 * t / 3 + i * 1.7) > 0.55;
    setCol(c, on ? PAL.accent : ((Math.floor(i / 4) + i % 4) % 2 ? PAL.power : PAL.trans), 1);
  });
  cam(-.05, .10, 620, -20);
  const hookText = hp => {
    headline('KODAK INVENTED', 438, 104, hp);
    headline('THE DIGITAL', 572, 104, hp);
    headline('CAMERA', 692, 128, hp);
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
    lensOnly.visible = true; sensorBoard.g.visible = true;
    circuitBoard.g.visible = true; cassette.g.visible = true;
    const p = E(seg(lt, .15, 1.5));
    lensOnly.position.set(lerp(-6, -46, p), lerp(-30, -8, p) + bob(t) * .9, 10);
    lensOnly.rotation.y = .22; lensOnly.scale.setScalar(.92);
    sensorBoard.g.position.set(lerp(6, 34, p), lerp(-30, -6, p) + bob(t + .4) * .9, 2);
    sensorBoard.g.rotation.y = -.16; sensorBoard.g.scale.setScalar(.94);
    circuitBoard.g.position.set(lerp(-4, -38, p), lerp(-34, -38, p) + bob(t + .8) * .8, -2);
    circuitBoard.g.rotation.y = .14; circuitBoard.g.scale.setScalar(.94);
    cassette.g.position.set(lerp(4, 38, p), lerp(-34, -40, p) + bob(t + 1.2) * .8, 6);
    cassette.g.rotation.y = -.12; cassette.g.scale.setScalar(.92);
    cassette.reels.forEach((r, i) => { r.rotation.z = (i ? -1 : 1) * t * Math.PI * 2 / 2.5; });
    cam(-.04, .11, 640, -20);
    headline('BUILT IN 1975', 452, 118, seg(lt, .05, .45));
    slip('STEVEN SASSON · ENGINEER', 540, 606, 40, seg(lt, .5, .95), -.02);
    label('MOVIE LENS', 238, 742, seg(lt, 1.5, 1.95), 'center', PAL.ink, 29);
    leader(238, 768, 252, 852, seg(lt, 1.5, 1.95), PAL.power);
    label('SENSOR', 788, 742, seg(lt, 1.85, 2.3), 'center', PAL.ink, 29);
    leader(788, 768, 772, 852, seg(lt, 1.85, 2.3), PAL.trans);
    label('CIRCUIT BOARDS', 290, 1236, seg(lt, 2.2, 2.65), 'center', PAL.ink, 29);
    leader(290, 1202, 296, 1140, seg(lt, 2.2, 2.65), PAL.reg);
    label('CASSETTE', 792, 1236, seg(lt, 2.55, 3.0), 'center', PAL.ink, 29);
    leader(792, 1202, 786, 1140, seg(lt, 2.55, 3.0), PAL.accent);
  } else if (idx === 2) {
    scaleG.visible = true; pixelPlate.visible = true; timerG.visible = true;
    const drop = E(seg(lt, .2, .95));
    scaleG.position.set(-46, -34 + bob(t) * .7, 0);
    scaleG.rotation.y = .12; scaleG.scale.setScalar(.96);
    weightBlock.position.set(0, lerp(26, -11, drop), 2);
    needle.rotation.z = lerp(2.25, -2.25, E(seg(lt, .7, 1.6))) + bob(t * 2) * .04;
    pixelPlate.position.set(36, -24 + bob(t + .5) * .9, 2);
    pixelPlate.rotation.y = -.12; pixelPlate.scale.setScalar(1.02);
    const fill = seg(lt, .8, 2.9);
    pixels.forEach((px, i) => { px.visible = (i + 1) / 100 <= fill + .001; });
    timerG.position.set(4, -66, 6); timerG.rotation.y = -.03;
    const tp = E(seg(lt, .6, 3.2));
    timerFill.scale.x = Math.max(.8, 112 * tp); timerFill.position.x = -56 + 56 * tp;
    cam(-.04, .11, 640, -20);
    headline('EIGHT POUNDS', 452, 122, seg(lt, .05, .45));
    slip('100 x 100 PIXELS', 540, 606, 44, seg(lt, .5, .95), -.02);
    label('BLACK AND WHITE', 756, 742, seg(lt, 1.6, 2.05), 'center', PAL.grey, 28);
    label('23 SECONDS', 540, 1152, seg(lt, 2.4, 2.85), 'center', PAL.accent, 32);
  } else if (idx === 3) {
    strip4.g.visible = true; cam4.g.visible = true;
    rolls.forEach((r, i) => {
      const p = E(seg(lt, .35 + i * .4, .95 + i * .4));
      r.g.visible = p > 0;
      r.g.position.set(-58 + i * 10, lerp(6, -36 + i * 11, p) + bob(t + i * .4) * .7, -6 + i * 7);
      r.g.rotation.y = .16; r.g.scale.setScalar(.78);
    });
    const wave = E(seg(lt, .3, 1.2));
    strip4.g.position.set(-2, -6 + bob(t) * .8, -10);
    strip4.g.rotation.z = -.1; strip4.g.scale.setScalar(.92 * Math.max(.001, wave));
    strip4.segs.forEach((s, i) => {
      s.position.y = Math.sin(Math.PI * t + i * .9) * 2.6;
      s.rotation.z = Math.sin(Math.PI * t + i * .9) * .07;
    });
    const cp = E(seg(lt, 1.5, 2.3));
    cam4.g.position.set(lerp(96, 38, cp), -40 + bob(t + 1) * .9, 8);
    cam4.g.rotation.y = -.16; cam4.g.scale.setScalar(.78);
    cam4.ringDots.rotation.z = t * Math.PI * 2 / 5;
    cam(-.04, .11, 640, -20);
    headline('SELLING FILM', 452, 122, seg(lt, .05, .45));
    slip('THEN A FILMLESS CAMERA', 540, 606, 40, seg(lt, .5, .95), -.02);
    label('FILM ROLLS', 232, 1228, seg(lt, 1.2, 1.65), 'center', PAL.ink, 29);
    stamp('NO FILM', 892, 792, seg(lt, 2.45, 2.8));
  } else if (idx === 4) {
    docs.forEach((d, i) => {
      const p = E(seg(lt, .3 + i * .42, .9 + i * .42));
      d.g.visible = p > 0;
      d.g.position.set(lerp(-90, -34 + i * 17, p), lerp(4, -23 + i * 4.5, p) + bob(t + i * .35) * .8, i * 4);
      d.g.rotation.y = -.14 + i * .06;
      d.g.rotation.z = (i - 2) * .05;
      d.g.scale.setScalar(.94);
    });
    cam(-.04, .12, 640, -20);
    headline('PATENTED', 452, 140, seg(lt, .05, .45));
    slip('1,100+ PATENTS', 540, 606, 48, seg(lt, .5, .95), -.02);
    label('DIGITAL IMAGING', 540, 1238, seg(lt, 2.2, 2.65), 'center', PAL.ink, 29);
  } else if (idx === 5) {
    phone6.g.visible = true; chart.visible = true;
    const pp = E(seg(lt, .15, 1.0));
    phone6.g.position.set(lerp(-96, -44, pp), -28 + bob(t) * 1.0, 8);
    phone6.g.rotation.y = .15; phone6.g.scale.setScalar(.94);
    chart.position.set(40, -30 + bob(t + .6) * .8, 0);
    chart.rotation.y = -.12; chart.scale.setScalar(1.0);
    const fall = E(seg(lt, 1.1, 2.6));
    bars.forEach((b, i) => {
      const h0 = [52, 40, 27, 15][i];
      const h = lerp(h0, [30, 20, 12, 6][i], fall);
      b.scale.y = h / h0; b.position.y = -30 + h / 2;
      chartLine[i].position.y = -30 + h + 4;
    });
    cam(-.04, .11, 640, -20);
    headline('PHONES TOOK OVER', 452, 104, seg(lt, .05, .45));
    slip('FILM SALES COLLAPSED', 540, 606, 42, seg(lt, .5, .95), -.02);
    label('PHONE CAMERA', 276, 742, seg(lt, .9, 1.35), 'center', PAL.ink, 29);
    label('FILM SALES', 780, 742, seg(lt, 1.3, 1.75), 'center', PAL.ink, 29);
    stamp('2012', 852, 1064, seg(lt, 2.7, 3.05));
  } else if (idx === 6) {
    rollQ.g.visible = true; stripQ.g.visible = true; phoneQ.g.visible = true;
    rollQ.g.position.set(-44, -10 + bob(t) * 1.1, 2);
    rollQ.g.rotation.y = .14; rollQ.g.scale.setScalar(.92);
    stripQ.g.position.set(-44, -48 - bob(t) * .8, 8);
    stripQ.g.rotation.z = -.06; stripQ.g.scale.setScalar(.78);
    stripQ.segs.forEach((s, i) => { s.position.y = Math.sin(Math.PI * t + i) * 2.2; });
    phoneQ.g.position.set(44, -24 - bob(t) * 1.1, 4);
    phoneQ.g.rotation.y = -.14; phoneQ.g.scale.setScalar(.92);
    cam(0, .11, 640, -20);
    headline('FILM ROLL', 438, 128, seg(lt, .02, .3));
    headline('OR', 572, 92, seg(lt, .14, .42));
    headline('PHONE CAMERA?', 692, 104, seg(lt, .26, .54));
    label('FILM ROLL', 276, 1246, seg(lt, .5, .9), 'center', PAL.ink, 30);
    label('PHONE CAMERA', 804, 1246, seg(lt, .62, 1.02), 'center', PAL.ink, 30);
  } else if (idx === 7) {
    can8.g.visible = true; strip8.g.visible = true; cam8.g.visible = true;
    const p = E(seg(lt, .15, 1.1));
    can8.g.position.set(lerp(-96, -46, p), -24 + bob(t) * 1.0, 4);
    can8.g.rotation.y = .16; can8.g.scale.setScalar(1.0);
    strip8.g.position.set(16, -52 + bob(t + .5) * .8, 10);
    strip8.g.rotation.z = -.07; strip8.g.scale.setScalar(.94);
    strip8.segs.forEach((s, i) => {
      s.position.y = Math.sin(Math.PI * t + i * .85) * 3.0;
      s.rotation.z = Math.sin(Math.PI * t + i * .85) * .08;
    });
    cam8.g.position.set(44, -14 + bob(t + 1) * .9, -8);
    cam8.g.rotation.y = -.18; cam8.g.scale.setScalar(.72);
    cam8.ringDots.rotation.z = t * Math.PI * 2 / 5;
    cam(-.04, .11, 640, -20);
    headline('FILM LIVES ON', 452, 122, seg(lt, .05, .45));
    slip('STILL MAKING FILM', 540, 606, 46, seg(lt, .5, .95), -.02);
    label('FRESH FILM', 264, 742, seg(lt, 1.3, 1.75), 'center', PAL.ink, 29);
    label('MOTION PICTURE FILM', 740, 742, seg(lt, 1.8, 2.25), 'center', PAL.ink, 28);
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
  add(0.5, 'pop', { g: .75, n: 2 });
  [0.9, 1.7].forEach((x, i) => add(x, 'click', { g: .65, n: i }));
  [3.0, 3.45, 3.9, 4.35].forEach((x, i) => add(x, 'tok', { g: .7, n: i }));
  add(5.2, 'click', { g: .7, n: 3 }); add(5.9, 'ding', { g: .55 });
  add(7.1, 'land', { g: .65 });
  for (let k = 0; k < 6; k++) add(7.6 + k * .26, 'tick', { g: .5, n: k });
  add(9.5, 'ding', { g: .6 });
  [10.6, 11.0, 11.4].forEach((x, i) => add(x, 'tok', { g: .65, n: i }));
  add(12.0, 'whoosh', { g: .6 }); add(12.7, 'land', { g: .7 });
  [14.0, 14.45, 14.9, 15.35].forEach((x, i) => add(x, 'tok', { g: .65, n: i }));
  add(16.2, 'ding', { g: .6 });
  add(17.9, 'click', { g: .7, n: 1 });
  [18.5, 18.95, 19.4].forEach((x, i) => add(x, 'tick', { g: .55, n: i }));
  add(20.05, 'land', { g: .75 }); add(20.6, 'blip', { g: .55 });
  add(21.55, 'ding', { g: .7 });
  [21.9, 22.4, 22.9].forEach((x, i) => add(x, 'click', { g: .55, n: i }));
  add(24.8, 'land', { g: .65 });
  [25.4, 26.0].forEach((x, i) => add(x, 'pop', { g: .6, n: i + 2 }));
  add(26.7, 'chime', { g: .6 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
