// The BlackBerry — Silicon Sagas Reel 21. Color-Coded Mechanism
// (precise-mechanism), portrait 1080x1920, 30 s. Native engine copied /
// adapted from styles/precise-mechanism/demo: three.js soft-cel shader
// with spherical dye front + section hatching branch (demo/film.js VS/FS),
// own-colour outline pass (engine/outline.js = demo/film-outline.js),
// HTML-canvas overlay labels with leaders. Rule 2: no flat 2D imitation;
// core/ and styles/ untouched. Palette: ground #F3F0EA, neutral housing,
// yellow = email / signal energy, grey-green = keyboard / transmission,
// grey-violet = control, ONE red-orange accent = the blinking LED.
// Signature format (2026-12-19 review): hook claim as big Anton text
// frame 1 at Reel 19/20 positions (438/572/692, yellow offset shadow),
// object large, either/or question spoken + shown at 21.15 s before the
// payoff, series-promise end card 27.90-30.0 morphing back into the hook
// frame (motion periods divide 30 s so the loop lands clean).
// Story: boss follows you home -> 1999 email pager -> 2002 phone, email
// arrives by itself (exploded layers, follow the signal) -> thumbs / red
// light -> BBM PIN + D/R marks -> touchscreens take the front -> question
// -> 85 million, now software for cars -> end card -> loop home.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, lerp, seg, E } from './ease.js';
import { makeOutline } from './engine/outline.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 3.05, 6.85, 10.35, 13.85, 17.80, 21.15, 22.95, 27.90];
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 3.05, text: 'The BlackBerry let your boss follow you home.' },
  { id: 'v2', t: 3.05, end: 6.85, text: 'It started in 1999 as an email pager with a tiny keyboard.' },
  { id: 'v3', t: 6.85, end: 10.35, text: 'By 2002 it was a phone, and work email arrived by itself.' },
  { id: 'v4', t: 10.35, end: 13.85, text: 'Your thumbs learned the keys. The red light learned your attention.' },
  { id: 'v5', t: 13.85, end: 17.80, text: 'BBM added a PIN, delivered and read marks, and a new habit.' },
  { id: 'v6', t: 17.80, end: 21.15, text: 'Then touchscreens gave the whole front of the phone to apps.' },
  { id: 'v7', t: 21.15, end: 22.95, text: 'Real keys or touchscreen?' },
  { id: 'v8', t: 22.95, end: 27.90, text: 'At its peak, 85 million people subscribed. BlackBerry now sells software for cars.' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));

const PAL = { paper: '#F3F0EA', plate: '#EAE4D6', neutral: '#DDD8CF', shell: '#CFC9BB',
  ink: '#25282D', grey: '#7A756D', power: '#E6B94F', trans: '#79B09F', reg: '#8A97D4',
  accent: '#E8472A', screen: '#C3CDE9', white: '#FAF8F3', key: '#F1EDE2' };
THREE.ColorManagement.enabled = false;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.setClearColor(new THREE.Color(PAL.paper), 1);
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, W / H, 10, 3000);
const LIGHT = new THREE.Vector3(-0.55, 1.0, 0.45).normalize();
const lightView = { value: new THREE.Vector3() };

// cel + dye + hatching shader, adapted from precise-mechanism demo/film.js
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
      if (cut > .5) {                       // section cap: 45-degree hatching in world units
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
// dye by system: colour arrives as a spherical front from `origin` (world)
function dye(mesh, hex, p, origin) {
  const u = mesh.material.uniforms;
  u.colA.value.copy(mesh.userData.base);
  u.colB.value.set(hex);
  u.O.value.copy(origin);
  u.R.value = p <= 0 ? -1 : lerp(0, 130, E(p));
}

// letter decals (layer 1: colour pass only, never outlined)
const texCache = {};
function letterPlane(parent, ch, x, y, z, s = 4.4, col = '#25282D') {
  const key = ch + col;
  if (!texCache[key]) {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const x2 = c.getContext('2d');
    x2.font = `700 ${ch.length > 1 ? 34 : 58}px Archivo`;
    x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillStyle = col;
    x2.fillText(ch, 48, 52);
    texCache[key] = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s),
    new THREE.MeshBasicMaterial({ map: texCache[key], transparent: true }));
  m.position.set(x, y, z); m.layers.set(1); parent.add(m); return m;
}

// ---- anatomy plate + contact shadow (layer 1) ----

// ---- the phone: rounded slab, screen, trackpad, 35-key QWERTY, red LED ----
const ROWS = ['QWERTYUIOP', "ASDFGHJKL'", 'ZXCVBNM,.?'];
function buildPhone() {
  const g = new THREE.Group();
  const housing = add(g, rbox(62, 100, 9, 5), PAL.shell);
  add(g, rbox(3, 16, 4, 1.5), PAL.neutral, 32, 18, 0);          // side key
  add(g, rbox(14, 2.2, 1, 1), PAL.ink, 0, 45.5, 4.6);          // earpiece slit
  const led = add(g, new THREE.CylinderGeometry(2.1, 2.1, 1.6, 24).rotateX(Math.PI / 2),
    PAL.accent, 24, 44, 4.6);
  const ledGlow = new THREE.Mesh(new THREE.CircleGeometry(5.2, 32),
    new THREE.MeshBasicMaterial({ color: 0xE8472A, transparent: true, opacity: 0 }));
  ledGlow.position.set(24, 44, 5.6); ledGlow.layers.set(1); g.add(ledGlow);
  // screen (control violet family)
  const scr = new THREE.Group(); scr.position.set(0, 25, 4.6); g.add(scr);
  add(scr, rbox(50, 33, 1.4, 2), PAL.screen);
  const mail = new THREE.Group(); scr.add(mail);
  for (let i = 0; i < 4; i++)
    add(mail, rbox((i === 0 ? 24 : 34 - i * 5), 2.6, .8, 1), i === 0 ? PAL.power : PAL.reg, (i === 0 ? -9 : -4 + i * 2.5), 10 - i * 6.5, 1);
  add(mail, rbox(9, 6.5, .8, 1), PAL.power, 16, 10, 1);        // envelope block
  const chat = new THREE.Group(); scr.add(chat);
  const bubA = add(chat, rbox(28, 8, .8, 3), PAL.white, -7, 8, 1);
  const bubB = add(chat, rbox(28, 8, .8, 3), PAL.trans, 7, -4, 1);
  add(chat, rbox(18, 2.2, .6, 1), PAL.reg, -9, 8, 1.6);
  add(chat, rbox(18, 2.2, .6, 1), PAL.white, 5, -4, 1.6);
  const drMark = letterPlane(chat, 'D', 19, -11.5, 1.8, 5, '#25282D');
  chat.visible = false;
  // control row: call / menu / trackpad / back / end (no red but the LED)
  add(g, rbox(9, 6, 1.4, 2), PAL.trans, -24, 4, 4.8);
  add(g, rbox(9, 6, 1.4, 2), PAL.neutral, -13, 4, 4.8);
  add(g, rbox(11, 8.5, 1.8, 2.5), PAL.reg, 0, 4, 4.9);         // trackpad
  add(g, rbox(9, 6, 1.4, 2), PAL.neutral, 13, 4, 4.8);
  add(g, rbox(9, 6, 1.4, 2), PAL.ink, 24, 4, 4.8);
  // keyboard (transmission grey-green plate, pale keys, readable letters)
  const kb = new THREE.Group(); g.add(kb);
  const kbPlate = add(kb, rbox(58, 46, 1.2, 3), PAL.trans, 0, -26, 4.4);
  const keys = [];
  ROWS.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      const x = -27 + c * 6, y = -10 - r * 11;
      const k = add(kb, rbox(5.2, 8.6, 1.8, 1.6), PAL.key, x, y, 5.4);
      letterPlane(kb, ch, x, y + .2, 6.45, 4.6);
      keys.push({ m: k, x, y, r, c });
    });
  });
  [['alt', -24, 10], ['123', -13, 10], ['space', 0, 16], ['sym', 14, 9], ['enter', 24.5, 9]]
    .forEach(([ch, x, w]) => {
      const k = add(kb, rbox(w, 8.6, 1.8, 1.6), PAL.key, x, -43, 5.4);
      if (ch !== 'space') letterPlane(kb, ch, x, -42.8, 6.45, 7);
      keys.push({ m: k, x, y: -43, r: 3, c: x });
    });
  return { g, housing, led, ledGlow, scr, mail, chat, drMark, kb, kbPlate, keys };
}
const hero = buildPhone(); scene.add(hero.g);
const hero2 = buildPhone(); scene.add(hero2.g);              // question pair (left)

// ---- touchscreen slab (card 5/6): whole front given to apps ----
const slabG = new THREE.Group(); scene.add(slabG);
add(slabG, rbox(58, 104, 6, 6), PAL.shell);
add(slabG, rbox(50, 92, 1.4, 3), PAL.screen, 0, 0, 3.2);
const appCols = [PAL.power, PAL.trans, PAL.reg, PAL.white];
const apps = [];
for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
  const a = add(slabG, rbox(9, 9, 1, 2.5), appCols[(r * 4 + c) % 4],
    -18 + c * 12, 34 - r * 13, 4.2);
  apps.push(a);
}
add(slabG, rbox(16, 2.4, 1, 1), PAL.neutral, 0, -47, 3.4);

// ---- exploded layers by system (card 2): screen / board / keyboard / battery ----
const boom = new THREE.Group(); scene.add(boom);
function layerGroup(x, y, z, ry) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; boom.add(g); return g;
}
const Lscr = layerGroup(-84, 6, 30, -.22);
add(Lscr, rbox(50, 88, 2, 3), PAL.neutral);
add(Lscr, rbox(42, 66, 1, 2), PAL.screen, 0, 4, 1.4);
for (let i = 0; i < 4; i++) add(Lscr, rbox(28 - i * 4, 2.6, .8, 1), i === 0 ? PAL.power : PAL.reg, -3 + i * 2, 16 - i * 8, 2.2);
const Lboard = layerGroup(-28, 2, 0, -.1);
const boardMesh = add(Lboard, rbox(52, 88, 2.2, 3), PAL.neutral);
for (let i = 0; i < 6; i++)
  add(Lboard, rbox(9 + (i % 3) * 3, 9, 1.8, 1), PAL.ink, -15 + (i % 3) * 15, 28 - ((i / 3) | 0) * 34, 2);
add(Lboard, rbox(16, 16, 2, 1), PAL.reg, 0, -28, 2.2);        // control chip
const Lkb = layerGroup(28, -6, 18, .08);
const kbMesh = add(Lkb, rbox(56, 76, 2, 3), PAL.neutral);
for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++)
  add(Lkb, rbox(4.4, 10.5, 1.4, 1.4), PAL.key, -24.75 + c * 5.5, 24 - r * 15, 1.6);
const Lbatt = layerGroup(84, 4, -14, .24);
const battMesh = add(Lbatt, rbox(44, 72, 5, 3), PAL.neutral);
add(Lbatt, rbox(30, 8, 1, 1), PAL.white, 0, 22, 2.8);
const sigDot = new THREE.Mesh(new THREE.SphereGeometry(3.4, 24, 18),
  new THREE.MeshBasicMaterial({ color: 0xE6B94F }));
sigDot.layers.set(1); boom.add(sigDot);
const sigTrail = new THREE.Line(new THREE.BufferGeometry(),
  new THREE.LineBasicMaterial({ color: 0xE6B94F }));
sigTrail.layers.set(1); boom.add(sigTrail);

// ---- thumbs (card 3): two control-violet pads tapping the keys ----
const thumbs = [];
for (const s of [-1, 1]) {
  const th = new THREE.Group();
  const pad = add(th, new THREE.SphereGeometry(11, 32, 24), PAL.reg);
  pad.scale.set(1, 1.5, .62);
  const nail = add(th, new THREE.SphereGeometry(4.6, 24, 18), PAL.white, 0, 9.5, 4.2);
  nail.scale.set(1, 1.25, .4);
  th.rotation.z = s * -.5; scene.add(th); thumbs.push(th);
}

// ---- mini phones (payoff grid) + car (coda) ----
const grid = new THREE.Group(); scene.add(grid);
const minis = [];
for (let i = 0; i < 12; i++) {
  const g = new THREE.Group();
  g.position.set(-72 + (i % 4) * 48, 44 - ((i / 4) | 0) * 52, 0);
  g.rotation.z = ((i * 37) % 5 - 2) * .02;
  add(g, rbox(34, 50, 4, 3), i % 4 === 3 ? PAL.trans : PAL.shell);
  add(g, rbox(26, 16, 1, 1.5), PAL.screen, 0, 13, 2.4);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++)
    add(g, rbox(3.6, 4.6, .8, 1), PAL.key, -11 + c * 5.5, -4 - r * 7.5, 2.4);
  grid.add(g); minis.push(g);
}
const car = new THREE.Group(); scene.add(car);
add(car, rbox(168, 34, 54, 10), PAL.trans, 0, 0, 0);                       // body
add(car, rbox(88, 30, 50, 10), PAL.trans, -8, 28, 0);                      // cabin
add(car, rbox(76, 20, 51, 6), PAL.screen, -8, 30, 0);                      // glass band
add(car, new THREE.CylinderGeometry(6, 6, 3, 24).rotateX(Math.PI / 2), PAL.power, 74, 4, 27.5); // headlamp
const wheels = [];
for (const x of [-56, 56]) {
  const w = add(car, new THREE.CylinderGeometry(17, 17, 58, 36).rotateX(Math.PI / 2), PAL.ink, x, -20, 0);
  const hub = add(car, new THREE.CylinderGeometry(7.5, 7.5, 59, 24).rotateX(Math.PI / 2), PAL.neutral, x, -20, 0);
  wheels.push(w, hub);
}
const chip = add(car, rbox(24, 24, 3, 2), PAL.power, 34, 2, 28.5);         // software chip
for (let i = 0; i < 4; i++) {
  add(car, rbox(3, 7, 2, 1), PAL.power, 25 + i * 6, 17.5, 28.5);
  add(car, rbox(3, 7, 2, 1), PAL.power, 25 + i * 6, -13.5, 28.5);
}
const chipGlow = new THREE.Mesh(new THREE.CircleGeometry(24, 40),
  new THREE.MeshBasicMaterial({ color: 0xE6B94F, transparent: true, opacity: 0 }));
chipGlow.position.set(34, 2, 30.5); chipGlow.layers.set(1); car.add(chipGlow);

const outline = makeOutline(renderer, scene, camera, W, H, PAL, parts);
const ov = document.getElementById('ov').getContext('2d');

// ---- overlay: signature Anton headlines, slips, labels, captions ----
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
function sysKey(txt, col, x, y, p) {                 // colour-dot legend entry
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6); ov.fillStyle = col;
  ov.beginPath(); ov.arc(x, y, 13, 0, 7); ov.fill(); ov.restore();
  label(txt, x + 26, y + 1, p, 'left', PAL.ink, 28);
}
function envelope(x, y, s, p) {                      // email arriving (overlay)
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6); ov.translate(x, y);
  ov.fillStyle = '#FFFFFF'; ov.strokeStyle = PAL.ink; ov.lineWidth = 5;
  ov.beginPath(); ov.roundRect(-52 * s, -36 * s, 104 * s, 72 * s, 8 * s); ov.fill(); ov.stroke();
  ov.beginPath(); ov.moveTo(-52 * s, -32 * s); ov.lineTo(0, 8 * s); ov.lineTo(52 * s, -32 * s); ov.stroke();
  ov.fillStyle = PAL.power; ov.beginPath(); ov.arc(44 * s, -30 * s, 13 * s, 0, 7); ov.fill(); ov.stroke();
  ov.restore();
}
function drawCue(t) {
  ov.fillStyle = '#FFFFFF'; ov.strokeStyle = PAL.ink; ov.lineWidth = 3;
  ov.beginPath(); ov.roundRect(150, 300, 780, 34, 8); ov.fill(); ov.stroke();
  ov.font = '400 25px NotoSansMono'; ov.textAlign = 'center'; ov.textBaseline = 'middle';
  ov.fillStyle = PAL.ink;
  ov.fillText('Sources: Britannica · BlackBerry histories', 540, 318);
  const cue = CUES.find(c => t >= c.t - .05 && t < c.end);
  ov.fillStyle = YEL; ov.beginPath(); ov.roundRect(50, 1286, 1008, 142, 14); ov.fill();
  ov.fillStyle = '#FFFFFF'; ov.strokeStyle = PAL.ink; ov.lineWidth = 3;
  ov.beginPath(); ov.roundRect(36, 1272, 1008, 142, 14); ov.fill(); ov.stroke();
  if (!cue) return;
  const words = cue.text.split(' '), times = WORDS[cue.id] || words.map((_, i) => i * .3);
  ov.font = '650 43px Archivo'; ov.textAlign = 'left';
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

// ---- staging helpers ----
const bob = t => Math.sin(Math.PI * t);              // period 2 s, loop-safe
const ledOn = t => ((t + .45) % 1.5) < .42 ? 1 : 0; // period 1.5 s, loop-safe
function cam(az, el, dist, ty = -16) {
  camera.position.set(Math.sin(az) * Math.cos(el) * dist,
    ty + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
  camera.lookAt(0, ty, 0);
  lightView.value.copy(LIGHT).transformDirection(camera.matrixWorldInverse);
}
function keyWave(phone, t, amp = 1) {                // keys click in a wave, dye yellow at the crest
  for (const k of phone.keys) {
    const ph = (t / 2 + (k.c + 27) / 54 * .5 + k.r * .09) % 1;
    const crest = Math.max(0, 1 - Math.abs(ph - .5) * 6) * amp;
    k.m.position.z = 5.4 - crest * 1.1;
    setCol(k.m, PAL.power, crest * .85);
  }
}
function resetPhone(phone) {
  phone.g.visible = false; phone.g.rotation.set(0, 0, 0);
  phone.g.position.set(0, 0, 0); phone.g.scale.set(1, 1, 1);
  phone.kb.position.set(0, 0, 0); phone.kb.rotation.set(0, 0, 0); phone.kb.scale.set(1, 1, 1);
  phone.mail.visible = true; phone.chat.visible = false;
  phone.ledGlow.material.opacity = 0;
  setCol(phone.kbPlate, PAL.trans, 0);
  for (const k of phone.keys) { k.m.position.z = 5.4; setCol(k.m, PAL.key, 0); }
}
function hookFrame(t, mode, p) {
  // mode 'hook': big claim; 'end': series promise morphing back to hook.
  // Phone, key wave, LED and envelope run on absolute t (periods divide
  // 30 s) so the final frame lands on frame 0.
  hero.g.visible = true;
  hero.g.scale.set(.84, .84, .84);
  hero.g.rotation.y = -.16 + bob(t) * .014;
  hero.g.rotation.x = .03;
  hero.g.position.y = -26 + bob(t) * 1.1;
  cam(-.05, .10, 600, -22);
  keyWave(hero, t, .8);
  const on = ledOn(t);
  hero.ledGlow.material.opacity = on * .4;
  setCol(hero.led, PAL.accent, on ? 1 : .35);
  const ph = ((t + .1) % 3) / 3;                    // envelope arrives, period 3 s
  if (ph < .42) {
    const u = E(ph / .42);
    envelope(lerp(970, 674, u), lerp(752, 824, u), lerp(1.3, .5, u), 1);
  }
  const hookText = hp => {
    headline('THE BLACKBERRY', 438, 112, hp);
    headline('LET YOUR BOSS', 572, 122, hp);
    headline('FOLLOW YOU HOME', 692, 88, hp);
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
  resetPhone(hero); resetPhone(hero2);
  boom.visible = grid.visible = car.visible = slabG.visible = false;
  thumbs.forEach(th => th.visible = false);
  if (idx === 0) {                                   // hook
    hookFrame(t, 'hook', 1);
  } else if (idx === 1) {                            // 1999: email pager
    hero.g.visible = true;
    const p = E(seg(lt, .2, 1.4));
    hero.g.scale.set(lerp(.84, .95, p), lerp(.84, .78, p), .84);   // pager form: wider, shorter
    hero.g.rotation.y = lerp(-.16, .14, p) + bob(t) * .012;
    hero.g.position.y = -27 + bob(t) * 1.1;
    cam(-.04, .12, 600, -22);
    // keyboard dyes yellow as the signal energy enters (spherical front)
    dye(hero.kbPlate, PAL.power, seg(lt, 1.3, 2.4), new THREE.Vector3(-40, -52, 30));
    keyWave(hero, t, seg(lt, 1.6, 2.2) * .9);
    hero.ledGlow.material.opacity = ledOn(t) * .4;
    headline('1999', 452, 168, seg(lt, .05, .45));
    slip('AN EMAIL PAGER', 540, 612, 44, seg(lt, .5, .95), -.02);
    label('TINY KEYBOARD', 196, 1168, seg(lt, 2.0, 2.5), 'center', PAL.ink, 28);
    leader(300, 1152, 368, 1106, seg(lt, 2.0, 2.5), PAL.power);
  } else if (idx === 2) {                            // 2002: exploded, follow the signal
    boom.visible = true;
    const p = E(seg(lt, .15, 1.5));
    const spread = [[Lscr, -84, 30], [Lboard, -28, 0], [Lkb, 28, 18], [Lbatt, 84, -14]];
    for (const [g, x, z] of spread) {
      g.position.x = x * lerp(.25, 1, p);
      g.position.z = z * lerp(.25, 1, p);
    }
    boom.rotation.y = lerp(-.34, -.2, seg(lt, 0, 3.5)) + bob(t) * .008;
    boom.scale.set(.8, .8, .8);
    boom.position.y = -16 + bob(t) * 1.0;
    cam(-.06, .16, 800, -14);
    // dye by system, in the order the signal flows
    dye(boardMesh, PAL.trans, seg(lt, 1.2, 2.1), new THREE.Vector3(-30, 30, 30));
    dye(kbMesh, PAL.trans, seg(lt, 1.7, 2.6), new THREE.Vector3(10, 20, 40));
    dye(battMesh, PAL.power, seg(lt, 2.2, 3.1), new THREE.Vector3(50, 30, 20));
    // signal pulse: battery -> board -> keyboard -> screen
    const path = [[84, 30, 8], [28, 22, 30], [-28, 34, 14], [-84, 40, 44]];
    const u = seg(lt, 1.1, 3.1) * 3, si = Math.min(2, Math.floor(u)), fu = u - si;
    const A = path[si], B = path[si + 1];
    sigDot.position.set(lerp(A[0], B[0], fu), lerp(A[1], B[1], fu) + Math.sin(fu * Math.PI) * 9, lerp(A[2], B[2], fu));
    sigDot.visible = lt > 1.05 && lt < 3.35;
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const uu = (i / 24) * Math.min(3, u), j = Math.min(2, Math.floor(uu)), f = uu - j;
      pts.push(new THREE.Vector3(lerp(path[j][0], path[j + 1][0], f),
        lerp(path[j][1], path[j + 1][1], f) + Math.sin(f * Math.PI) * 9,
        lerp(path[j][2], path[j + 1][2], f)));
    }
    sigTrail.geometry.dispose();
    sigTrail.geometry = new THREE.BufferGeometry().setFromPoints(pts);
    sigTrail.visible = sigDot.visible;
    headline('2002: A PHONE', 452, 118, seg(lt, .05, .45));
    slip('EMAIL ARRIVED BY ITSELF', 540, 606, 40, seg(lt, .5, .95), -.02);
    sysKey('SIGNAL', PAL.power, 130, 1206, seg(lt, 2.3, 2.8));
    sysKey('KEYBOARD', PAL.trans, 390, 1206, seg(lt, 2.5, 3.0));
    sysKey('CONTROL', PAL.reg, 710, 1206, seg(lt, 2.7, 3.2));
  } else if (idx === 3) {                            // thumbs + red light
    hero.g.visible = true;
    const p = E(seg(lt, 0, 1.1));
    hero.g.scale.set(lerp(.84, .87, p), lerp(.84, .87, p), .9);
    hero.g.rotation.y = lerp(.1, -.08, p) + bob(t) * .01;
    hero.g.position.y = lerp(-26, -25, p) + bob(t) * 1.0;
    cam(-.04, .14, lerp(600, 575, p), -20);
    keyWave(hero, t, 1);
    const on = ledOn(t);
    hero.ledGlow.material.opacity = on * .55;
    setCol(hero.led, PAL.accent, on ? 1 : .3);
    thumbs.forEach((th, i) => {
      th.visible = lt > .7;
      const s = i === 0 ? -1 : 1;
      const tap = Math.max(0, Math.sin(t * Math.PI * 2 + i * Math.PI));
      th.position.set(s * 21, -50 + tap * 3.0, 32 - tap * 5);
      th.rotation.x = -.55 - tap * .18;
      th.scale.setScalar(.74);
    });
    headline('THUMBS LEARNED', 452, 104, seg(lt, .05, .45));
    slip('THE RED LIGHT, TOO', 540, 606, 42, seg(lt, .55, 1.0), -.02);
    label('RED LIGHT', 896, 742, seg(lt, 1.9, 2.4), 'center', PAL.accent, 31);
    leader(798, 744, 694, 746, seg(lt, 1.9, 2.4));
  } else if (idx === 4) {                            // BBM: PIN + D/R marks
    hero.g.visible = true;
    hero.mail.visible = false; hero.chat.visible = true;
    hero.g.scale.set(.8, .8, .8);
    hero.g.rotation.y = .18 + bob(t) * .012;
    hero.g.position.set(-26, -24 + bob(t) * 1.1, 0);
    cam(-.03, .11, 620, -20);
    keyWave(hero, t, .45);
    hero.ledGlow.material.opacity = ledOn(t) * .45;
    // D then R on the phone screen, mirrored big in a bubble at right
    const isR = lt > 2.35;
    if (hero.drMark.userData.ch !== (isR ? 'R' : 'D')) {
      hero.drMark.userData.ch = isR ? 'R' : 'D';
      const ch = isR ? 'R' : 'D';
      if (!texCache[ch + '#25282D']) letterPlane(new THREE.Group(), ch, 0, 0, 0, 5);
      hero.drMark.material.map = texCache[ch + '#25282D'];
    }
    headline('BBM', 452, 168, seg(lt, .05, .45));
    slip('YOUR PIN: 2A4F91', 540, 606, 42, seg(lt, .5, .95), -.02);
    const bp = seg(lt, 1.15, 1.6);
    if (bp > 0) {
      ov.save(); ov.globalAlpha = clamp(bp * 1.6);
      ov.translate(0, (1 - E(bp)) * 46);
      ov.fillStyle = PAL.trans; ov.strokeStyle = PAL.ink; ov.lineWidth = 5;
      ov.beginPath(); ov.roundRect(648, 852, 348, 118, 34); ov.fill(); ov.stroke();
      ov.beginPath(); ov.moveTo(700, 966); ov.lineTo(664, 1022); ov.lineTo(758, 968); ov.closePath();
      ov.fill(); ov.stroke();
      ov.fillStyle = '#FFFFFF';
      ov.beginPath(); ov.roundRect(684, 892, 210, 16, 8); ov.fill();
      ov.beginPath(); ov.roundRect(684, 924, 140, 16, 8); ov.fill();
      ov.font = '700 54px Archivo'; ov.textAlign = 'right'; ov.textBaseline = 'middle';
      ov.fillStyle = PAL.ink; ov.fillText(isR ? 'R' : 'D', 962, 1006);
      ov.restore();
      label(isR ? 'READ' : 'DELIVERED', 822, 1086, seg(lt, 1.5, 1.9), 'center', PAL.ink, 30);
    }
  } else if (idx === 5) {                            // touchscreens take the front
    hero.g.visible = true; slabG.visible = true;
    const p = E(seg(lt, .35, 1.7));
    hero.g.scale.setScalar(lerp(.84, .72, p));
    hero.g.rotation.y = lerp(-.1, .3, p);
    hero.g.position.set(lerp(0, -44, p), -30 + bob(t) * 1.0, -14 * p);
    // keyboard layer lifts away and shrinks
    const kp = E(seg(lt, 1.5, 2.6));
    hero.kb.position.set(-10 * kp, -24 * kp, 42 * kp);
    hero.kb.rotation.x = -.55 * kp;
    hero.kb.scale.setScalar(1 - .28 * kp);
    slabG.scale.setScalar(.8);
    slabG.rotation.y = lerp(-.5, -.14, p) + bob(t) * .01;
    slabG.position.set(lerp(150, 36, p), -24 + bob(t) * 1.1, 6);
    apps.forEach((a, i) => {
      const ap = E(seg(lt, 1.15 + i * .055, 1.45 + i * .055));
      a.scale.setScalar(Math.max(.001, ap));
      a.visible = ap > 0;
    });
    cam(-.04, .11, 640, -20);
    headline('THEN TOUCH', 452, 132, seg(lt, .05, .45));
    slip('THE WHOLE FRONT: APPS', 540, 606, 40, seg(lt, .55, 1.0), -.02);
    label('KEYS LIFT AWAY', 540, 1236, seg(lt, 2.5, 3.0), 'center', PAL.grey, 27);
  } else if (idx === 6) {                            // either/or question
    hero2.g.visible = true; slabG.visible = true;
    hero2.g.scale.setScalar(.72);
    hero2.g.rotation.y = .16 + bob(t) * .012;
    hero2.g.position.set(-38, -30 + bob(t) * 1.2, 0);
    keyWave(hero2, t, .7);
    hero2.ledGlow.material.opacity = ledOn(t) * .45;
    slabG.scale.setScalar(.72);
    slabG.rotation.y = -.16 - bob(t) * .012;
    slabG.position.set(38, -30 - bob(t) * 1.2, 0);
    apps.forEach(a => { a.visible = true; a.scale.setScalar(1); });
    cam(0, .11, 640, -22);
    headline('REAL KEYS', 448, 128, seg(lt, .02, .3));
    headline('OR', 572, 92, seg(lt, .14, .42));
    headline('TOUCHSCREEN?', 692, 104, seg(lt, .26, .54));
    label('REAL KEYS', 272, 1246, seg(lt, .5, .9), 'center', PAL.ink, 28);
    label('TOUCHSCREEN', 808, 1246, seg(lt, .62, 1.02), 'center', PAL.grey, 28);
  } else if (idx === 7) {                            // payoff: 85M, then software for cars
    const cp = E(seg(lt, .25, 2.1));
    headline(Math.round(85000000 * cp).toLocaleString('en-GB'), 452, 118, seg(lt, .05, .4));
    if (lt < 2.75) slip('PEOPLE SUBSCRIBED', 540, 606, 42, seg(lt, .5, .95), -.02);
    else slip('NOW: SOFTWARE FOR CARS', 540, 606, 40, seg(lt, 2.75, 3.2), -.02);
    grid.visible = lt < 3.3;
    const gp = E(seg(lt, 2.55, 3.3));
    grid.scale.setScalar(.68 * (1 - .55 * gp));
    grid.position.set(-150 * gp, -18 - 60 * gp + bob(t) * .8, 0);
    grid.rotation.y = -.1;
    minis.forEach((g, i) => {
      const p = E(seg(lt, .3 + i * .13, .6 + i * .13));
      g.visible = p > 0;
      const s = 1.3 - .3 * p; g.scale.set(s, s, s);
      g.position.z = (1 - p) * 70;
    });
    const carP = E(seg(lt, 2.7, 3.9));
    car.visible = carP > 0;
    car.scale.setScalar(.86);
    car.rotation.y = lerp(-.42, -.2, carP);
    car.position.set(lerp(230, 0, carP), -38 + bob(t) * .7, 0);
    chipGlow.material.opacity = carP * (.10 + .07 * Math.sin(t * Math.PI * 2));
    cam(-.04, .13, 700, -20);
    if (lt > 3.6) {
      label('SOFTWARE CHIP', 826, 902, seg(lt, 3.6, 4.05), 'center', PAL.ink, 28);
      leader(760, 924, 706, 1006, seg(lt, 3.6, 4.05), PAL.power);
    }
  } else if (idx === 8) {                            // end card -> loop home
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
  add(0.5, 'pop', { g: .75, n: 2 });                                  // hook slip
  [0.7, 1.05, 1.4, 1.75, 2.1, 2.45].forEach((x, i) => add(x, 'click', { g: .6, n: i })); // key wave
  add(1.05, 'blip', { g: .7 }); add(2.55, 'blip', { g: .7 });         // LED
  add(3.55, 'pop', { g: .7, n: 3 });                                  // 1999 slip
  [4.5, 4.85, 5.2, 5.55].forEach((x, i) => add(x, 'click', { g: .55, n: i + 2 }));
  add(5.6, 'ding', { g: .55 });                                       // keyboard dyed
  add(7.35, 'pop', { g: .7, n: 4 });                                  // 2002 slip
  [7.2, 7.55, 7.9, 8.25].forEach((x, i) => add(x, 'tok', { g: .65, n: i })); // layers apart
  [8.05, 8.55, 9.05].forEach((x, i) => add(x, 'ding', { g: .45, n: i }));   // dye notes
  add(9.95, 'ping', { g: .7 });                                       // signal lands
  add(10.9, 'pop', { g: .7, n: 5 });                                  // red light slip
  [11.2, 11.7, 12.2, 12.7, 13.2].forEach((x, i) => add(x, 'click', { g: .7, n: i })); // thumbs
  add(12.55, 'blip', { g: .8 }); add(14.05, 'blip', { g: .7 });       // LED
  add(14.35, 'pop', { g: .7, n: 3 });                                 // PIN slip
  add(15.0, 'ping', { g: .8 });                                       // BBM delivered
  add(16.2, 'ping', { g: .85 });                                      // BBM read
  add(18.35, 'whoosh', { g: .7 });                                    // slab slides in
  [19.0, 19.35, 19.7, 20.05].forEach((x, i) => add(x, 'pop', { g: .5, n: i + 2 })); // apps
  add(20.3, 'tok', { g: .7, n: 2 });                                  // keyboard lands away
  add(21.55, 'ding', { g: .7 });                                      // question
  for (let k = 0; k < 12; k += 2) add(23.25 + k * .13, 'tick', { g: .5, n: k }); // minis stamp
  add(25.05, 'ding', { g: .7 });                                      // counter lands
  add(25.65, 'whoosh', { g: .65 });                                   // car slides in
  add(26.9, 'land', { g: .7 });                                       // car settles
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
