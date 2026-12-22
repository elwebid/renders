// MySpace — Silicon Sagas Reel 24. Color-Coded Mechanism
// (precise-mechanism), portrait 1080x1920, 30 s. Native engine copied /
// adapted from Reel 21 (styles/precise-mechanism/demo): three.js soft-cel
// shader with spherical dye front + section hatching branch, own-colour
// outline pass (engine/outline.js), canvas overlay labels with leaders.
// Rule 2: no flat 2D imitation; core/ and styles/ untouched. Palette:
// ground #F3F0EA, yellow = profile energy / song, grey-green = friend
// slots / transmission, grey-violet = page control, ONE red-orange accent
// = the argument warning. Generic profile-page UI only, no logos/wordmarks,
// generic smiling avatar labelled TOM. Signature: hook claim big Anton
// frame 1 (438/572/692, yellow offset shadow), object large, either/or
// question spoken + shown 21.15 s before payoff, end card 27.90-30.0
// morphing back into hook (motion periods divide 30 s, loop clean).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, lerp, seg, E } from './ease.js';
import { makeOutline } from './engine/outline.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 3.55, 7.15, 10.15, 13.80, 17.00, 21.15, 23.60, 27.90];
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 3.55, text: 'On MySpace, everyone had the same first friend. His name was Tom.' },
  { id: 'v2', t: 3.55, end: 7.15, text: 'You decorated your page, picked a song, and ranked your Top Eight friends in public.' },
  { id: 'v3', t: 7.15, end: 10.15, text: 'Move someone down that list, and it could start a real argument at school.' },
  { id: 'v4', t: 10.15, end: 13.80, text: "By 2006, MySpace was America's most visited website, ahead of Google." },
  { id: 'v5', t: 13.80, end: 17.00, text: 'News Corp had paid five hundred and eighty million dollars for it a year earlier.' },
  { id: 'v6', t: 17.00, end: 21.15, text: 'Then Facebook arrived, clean and plain, and passed MySpace worldwide in 2008.' },
  { id: 'v7', t: 21.15, end: 23.60, text: 'Top Eight or profile song? Which ruled your page?' },
  { id: 'v8', t: 23.60, end: 27.90, text: 'In 2011 it sold for about thirty-five million. The site is still online today.' },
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
function dye(mesh, hex, p, origin) {
  const u = mesh.material.uniforms;
  u.colA.value.copy(mesh.userData.base);
  u.colB.value.set(hex);
  u.O.value.copy(origin);
  u.R.value = p <= 0 ? -1 : lerp(0, 130, E(p));
}
const texCache = {};
function letterPlane(parent, ch, x, y, z, s = 4.4, col = '#25282D') {
  const key = ch + col;
  if (!texCache[key]) {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const x2 = c.getContext('2d');
    x2.font = `700 ${ch.length > 2 ? 30 : ch.length > 1 ? 36 : 58}px Archivo`;
    x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillStyle = col;
    x2.fillText(ch, 48, 52);
    texCache[key] = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s),
    new THREE.MeshBasicMaterial({ map: texCache[key], transparent: true }));
  m.position.set(x, y, z); m.layers.set(1); parent.add(m); return m;
}
// ---- mechanism parts ----
function gear(parent, r, hex, x, y, z, teeth = 12) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  add(g, new THREE.CylinderGeometry(r, r, 3.2, 36).rotateX(Math.PI / 2), hex);
  for (let i = 0; i < teeth; i++) {
    const a = i / teeth * Math.PI * 2;
    const t = add(g, rbox(r * .34, r * .30, 3.2, .8), hex, Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08, 0);
    t.rotation.z = a;
  }
  add(g, new THREE.CylinderGeometry(r * .34, r * .34, 4.4, 24).rotateX(Math.PI / 2), PAL.white);
  return g;
}
function avatar(parent, x, y, z, s, shirt, label) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  add(g, rbox(17, 19, 2.4, 2), PAL.white);
  const head = add(g, new THREE.SphereGeometry(4.6, 24, 18), PAL.power, 0, 3.4, 1.8);
  head.scale.set(1, 1, .55);
  add(g, new THREE.SphereGeometry(4.9, 24, 12), PAL.ink, 0, 5.6, 1.2).scale.set(1, .62, .5); // hair cap
  const body = add(g, rbox(10.5, 6.5, 2, 3), shirt, 0, -3.6, 1.6);
  // smile: two eye dots + arc approximated by small ink boxes
  add(g, rbox(1.1, 1.1, .8, .4), PAL.ink, -1.8, 3.9, 4.1);
  add(g, rbox(1.1, 1.1, .8, .4), PAL.ink, 1.8, 3.9, 4.1);
  add(g, rbox(3.6, .9, .8, .4), PAL.ink, 0, 1.7, 4.1);
  if (label) letterPlane(g, label, 0, -3.6, 3.4, 8, '#FFFFFF');
  return g;
}
const SLOT_X = [-10, 7, 24, 41], SLOT_Y = [9, -9];
function buildPage(glitter = false) {
  const g = new THREE.Group();
  const plate = add(g, rbox(104, 68, 4, 4), PAL.white);
  const header = add(g, rbox(104, 11, 1.6, 2), PAL.reg, 0, 28.5, 2.2);
  for (let i = 0; i < 3; i++) add(g, rbox(16 - i * 3, 2.4, .8, 1), PAL.white, -38 + i * 2, 28.5, 3.4);
  add(g, rbox(20, 4.5, .8, 2), PAL.power, 36, 28.5, 3.4);       // header button
  // left profile column
  add(g, rbox(24, 30, 1.4, 2), PAL.screen, -36, 6, 2.4);
  avatar(g, -36, 10, 3.6, .92, PAL.trans, null);
  for (let i = 0; i < 3; i++) add(g, rbox(18 - i * 4, 2.2, .8, 1), PAL.reg, -37 + i * 2, -13 - i * 5, 3);
  // friend slots 1-8
  const slots = [];
  for (let i = 0; i < 8; i++) {
    const x = SLOT_X[i % 4], y = SLOT_Y[(i / 4) | 0];
    const sg = new THREE.Group(); sg.position.set(x, y, 3); g.add(sg);
    const tile = add(sg, rbox(14.5, 15.5, 1.8, 2), i === 0 ? PAL.power : PAL.trans);
    const head = add(sg, new THREE.SphereGeometry(3.1, 20, 14), PAL.white, 0, 2.6, 1.6);
    head.scale.set(1, 1, .55);
    add(sg, rbox(7, 4, 1.2, 1.8), PAL.reg, 0, -2.8, 1.4);
    letterPlane(sg, String(i + 1), 4.6, 5.6, 2.2, 5.2);
    slots.push({ g: sg, tile, head, x, y, i });
  }
  // bottom mechanism strip: slider + gears
  add(g, rbox(62, 3, 1.2, 1.4), PAL.neutral, 8, -26, 3);
  const knob = add(g, new THREE.CylinderGeometry(4.2, 4.2, 3, 24).rotateX(Math.PI / 2), PAL.power, -16, -26, 4);
  const g1 = gear(g, 7.5, PAL.trans, -40, -25, 3.5, 12);
  const g2 = gear(g, 5.2, PAL.reg, -27.5, -25, 3.5, 10);
  const sparkles = [];
  if (glitter) for (let i = 0; i < 26; i++) {
    const s = add(g, rbox(2.2, 2.2, 1, .6), [PAL.power, PAL.reg, PAL.trans][i % 3],
      -46 + (i * 37 % 92), -20 + (i * 23 % 42), 4.6);
    s.rotation.z = i * .7; sparkles.push(s);
  }
  return { g, plate, header, slots, knob, g1, g2, sparkles };
}
const page = buildPage(true); scene.add(page.g);
const tom = avatar(scene, 0, 0, 10, 1.18, PAL.accent, 'TOM');
// swatches + music dial (decorate / question)
const deco = new THREE.Group(); scene.add(deco);
const swatches = [PAL.power, PAL.trans, PAL.reg, PAL.accent, PAL.screen].map((c, i) =>
  add(deco, rbox(11, 11, 2.4, 2), c, -44 + i * 13, 0, 0));
const dial = new THREE.Group(); scene.add(dial);
add(dial, new THREE.CylinderGeometry(17, 17, 4, 40).rotateX(Math.PI / 2), PAL.power);
add(dial, new THREE.CylinderGeometry(11, 11, 5, 32).rotateX(Math.PI / 2), PAL.white, 0, 0, .6);
const dialArm = add(dial, rbox(3, 15, 2, 1.2), PAL.ink, 0, 6, 3.4);
add(dial, new THREE.SphereGeometry(3.4, 20, 14), PAL.accent, 0, 0, 4);
// bars (2006)
const bars = new THREE.Group(); scene.add(bars);
add(bars, rbox(112, 54, 3.5, 4), PAL.white);
const barA = add(bars, rbox(1, 13, 2, 2), PAL.power, 0, 12, 3);   // MySpace bar (scaled)
const barB = add(bars, rbox(1, 13, 2, 2), PAL.reg, 0, -12, 3);    // Google bar
const gauge = gear(bars, 10, PAL.trans, 42, 12, 5, 12);
// counter wheels + price tag (580 / payoff)
const counter = new THREE.Group(); scene.add(counter);
const wheels = [];
for (let i = 0; i < 7; i++) {
  const w = new THREE.Group(); w.position.set(-42 + i * 14, 0, 0); counter.add(w);
  add(w, new THREE.CylinderGeometry(9.5, 9.5, 10, 28).rotateZ(Math.PI / 2), i % 2 ? PAL.trans : PAL.reg);
  add(w, rbox(10.6, 3, 3, 1), PAL.white, 0, 8.6, 0);
  wheels.push(w);
}
const tag = new THREE.Group(); scene.add(tag);
const tagPlate = add(tag, rbox(46, 26, 3, 3), PAL.power);
add(tag, new THREE.CylinderGeometry(3.6, 3.6, 4.4, 20).rotateX(Math.PI / 2), PAL.white, -17, 7, 0);
letterPlane(tag, '$', 8, 0, 2.4, 20);
// plain cards (Facebook)
const plain = new THREE.Group(); scene.add(plain);
const plainCards = [];
for (let i = 0; i < 3; i++) {
  const c = new THREE.Group(); plain.add(c);
  add(c, rbox(72, 52, 3.4, 4), PAL.white);
  add(c, rbox(72, 9, 1.4, 2), PAL.screen, 0, 21.5, 2);
  add(c, rbox(18, 18, 1.4, 2), PAL.neutral, -22, 4, 2.2);
  for (let j = 0; j < 3; j++) add(c, rbox(30 - j * 6, 2.6, .8, 1), PAL.neutral, 10 - j * 3, 10 - j * 8, 2.4);
  plainCards.push(c);
}
// question panels
const qLeft = new THREE.Group(); scene.add(qLeft);
add(qLeft, rbox(52, 58, 3.5, 4), PAL.white);
const qSlots = [];
for (let i = 0; i < 8; i++) {
  const x = -18 + (i % 4) * 12, y = 13 - ((i / 4) | 0) * 22;
  const sg = new THREE.Group(); sg.position.set(x, y, 3); qLeft.add(sg);
  add(sg, rbox(10.5, 17, 1.8, 2), i === 0 ? PAL.power : PAL.trans);
  letterPlane(sg, String(i + 1), 0, 4.5, 2, 6);
  const h = add(sg, new THREE.SphereGeometry(2.6, 18, 12), PAL.white, 0, -3.4, 1.6); h.scale.set(1, 1, .55);
  qSlots.push(sg);
}
const glow = new THREE.Mesh(new THREE.CircleGeometry(34, 40),
  new THREE.MeshBasicMaterial({ color: 0xE6B94F, transparent: true, opacity: 0 }));
glow.layers.set(1); scene.add(glow);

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
function bubble(x, y, str, p, col = '#FFFFFF') {
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6); ov.translate(x, y + (1 - E(p)) * 30);
  ov.fillStyle = col; ov.strokeStyle = PAL.ink; ov.lineWidth = 5;
  ov.beginPath(); ov.roundRect(-62, -44, 124, 84, 30); ov.fill(); ov.stroke();
  ov.beginPath(); ov.moveTo(-18, 38); ov.lineTo(-34, 78); ov.lineTo(26, 40); ov.closePath(); ov.fill(); ov.stroke();
  ov.fillStyle = PAL.accent; ov.font = '112px Anton'; ov.textAlign = 'center'; ov.textBaseline = 'middle';
  ov.fillText(str, 0, 2); ov.restore();
}
function drawCue(t) {
  ov.fillStyle = '#FFFFFF'; ov.strokeStyle = PAL.ink; ov.lineWidth = 3;
  ov.beginPath(); ov.roundRect(150, 300, 780, 34, 8); ov.fill(); ov.stroke();
  ov.font = '400 25px NotoSansMono'; ov.textAlign = 'center'; ov.textBaseline = 'middle';
  ov.fillStyle = PAL.ink;
  ov.fillText('Sources: Britannica · MySpace histories', 540, 318);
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
const bob = t => Math.sin(Math.PI * t);              // period 2 s
function cam(az, el, dist, ty = -20) {
  camera.position.set(Math.sin(az) * Math.cos(el) * dist,
    ty + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
  camera.lookAt(0, ty, 0);
  lightView.value.copy(LIGHT).transformDirection(camera.matrixWorldInverse);
}
function resetPage() {
  page.g.visible = false; page.g.rotation.set(0, 0, 0);
  page.g.position.set(0, -34, 0); page.g.scale.set(1, 1, 1);
  page.slots.forEach(s => { s.g.position.set(s.x, s.y, 3); s.g.scale.setScalar(1);
    setCol(s.tile, s.i === 0 ? PAL.power : PAL.trans, 0); });
  page.sparkles.forEach(s => { s.visible = false; s.scale.setScalar(1); });
  setCol(page.header, PAL.reg, 0);
  tom.visible = false; deco.visible = false; dial.visible = false;
  bars.visible = false; counter.visible = false; tag.visible = false;
  plain.visible = false; qLeft.visible = false; glow.material.opacity = 0;
}
function spinGears(t) {
  page.g1.rotation.z = -t * Math.PI * 2 / 5;
  page.g2.rotation.z = t * Math.PI * 2 / 5 * 12 / 10 + .3;
  page.knob.position.x = -16 + (Math.sin(Math.PI * t / 1.5) * .5 + .5) * 48; // period 3 s
}
function hookFrame(t, mode, p) {
  page.g.visible = true;
  page.g.rotation.y = -.13 + bob(t) * .014;
  page.g.rotation.x = .03;
  page.g.position.y = -34 + bob(t) * 1.1;
  cam(-.05, .10, 620, -20);
  spinGears(t);
  // TOM clicks into FRIEND #1 slot, period 3 s (loop-safe)
  const ph = (t % 3) / 3;
  const pin = E(seg(ph, 0, .18)), pout = E(seg(ph, .84, .97));
  const k = pin * (1 - pout);
  tom.visible = true;
  tom.position.set(lerp(-60, -10, k), lerp(-8, -25 + bob(t) * 1.1, k) + Math.sin(k * Math.PI) * 7, 12);
  tom.rotation.z = (1 - k) * -.16;
  tom.scale.setScalar(lerp(1.3, 1.02, k));
  page.slots.forEach((s, i) => {
    const pulse = Math.max(0, 1 - Math.abs(((t / 3 + i / 8) % 1) - .5) * 5);
    s.head.scale.set(1 + pulse * .08, 1 + pulse * .08, .55);
  });
  const hookText = hp => {
    headline('ON MYSPACE,', 438, 124, hp);
    headline('EVERYONE HAD THE', 572, 104, hp);
    headline('SAME FIRST FRIEND', 692, 96, hp);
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
  resetPage();
  if (idx === 0) {
    hookFrame(t, 'hook', 1);
  } else if (idx === 1) {                            // decorate / song / Top 8
    page.g.visible = true; deco.visible = true; dial.visible = true;
    page.sparkles.forEach(s => s.visible = true);
    const p = E(seg(lt, .15, 1.3));
    page.g.rotation.y = lerp(-.13, .10, p) + bob(t) * .012;
    page.g.position.y = -40 + bob(t) * 1.0;
    page.g.scale.setScalar(lerp(.94, 1, p));
    cam(-.04, .12, 630, -20); spinGears(t);
    dye(page.header, PAL.power, seg(lt, .8, 1.9), new THREE.Vector3(-60, 0, 30));
    deco.position.set(-20, 0, 14); deco.scale.setScalar(.74);
    swatches.forEach((s, i) => {
      const sp = E(seg(lt, .5 + i * .22, .85 + i * .22));
      s.scale.setScalar(Math.max(.001, sp)); s.rotation.z = (1 - sp) * .5;
      s.position.y = Math.sin(t * Math.PI + i) * 1.2;
    });
    dial.position.set(46, -58, 12); dial.scale.setScalar(.66);
    dialArm.rotation.z = -t * Math.PI * 2 / 2;      // song dial, period 2 s
    page.slots.forEach((s, i) => {
      const sp = E(seg(lt, 1.1 + i * .12, 1.45 + i * .12));
      s.g.scale.setScalar(.82 + .18 * sp);
    });
    headline('YOUR PAGE', 452, 128, seg(lt, .05, .45));
    slip('A SONG · A TOP EIGHT', 540, 606, 42, seg(lt, .5, .95), -.02);
    label('♪', 852, 1128, seg(lt, 1.6, 2.1), 'center', PAL.ink, 54);
  } else if (idx === 2) {                            // argument: slots 3/4 swap
    page.g.visible = true;
    page.g.rotation.y = .08 + bob(t) * .012;
    page.g.position.y = -36 + bob(t) * 1.0;
    cam(-.04, .11, 620, -20); spinGears(t);
    const sw = E(seg(lt, .8, 1.9));
    const a = page.slots[2], b = page.slots[3];
    a.g.position.set(lerp(a.x, b.x, sw), a.y + Math.sin(sw * Math.PI) * 13, 3 + Math.sin(sw * Math.PI) * 6);
    b.g.position.set(lerp(b.x, a.x, sw), b.y - Math.sin(sw * Math.PI) * 13, 3);
    const flash = lt > 1.9 && ((lt * 2) % 1) < .55;
    setCol(a.tile, PAL.accent, flash ? 1 : 0);
    setCol(b.tile, PAL.accent, flash ? .0 : 0);
    headline('MOVE THEM DOWN', 452, 104, seg(lt, .05, .45));
    slip('START AN ARGUMENT', 540, 606, 44, seg(lt, .5, .95), -.02);
    bubble(250, 842, '!', seg(lt, 1.9, 2.3));
    bubble(842, 842, '?', seg(lt, 2.15, 2.55));
    label('#3 ⇄ #4', 540, 782, seg(lt, 1.0, 1.5), 'center', PAL.accent, 34);
  } else if (idx === 3) {                            // 2006 most visited
    bars.visible = true;
    bars.position.set(8, -24 + bob(t) * .8, 0); bars.rotation.y = -.08; bars.scale.setScalar(1.12);
    cam(-.04, .12, 640, -18);
    const pa = E(seg(lt, .5, 2.3)), pb = E(seg(lt, .5, 1.7));
    barA.scale.x = Math.max(.01, 88 * pa); barA.position.x = -48 + 44 * pa;
    barB.scale.x = Math.max(.01, 62 * pb); barB.position.x = -48 + 31 * pb;
    gauge.rotation.z = -pa * Math.PI * 1.5;
    headline('2006', 452, 168, seg(lt, .05, .45));
    slip("AMERICA'S MOST VISITED", 540, 606, 40, seg(lt, .5, .95), -.02);
    label('MYSPACE', 228, 842, seg(lt, .6, 1.1), 'left', PAL.ink, 34);
    label('GOOGLE', 228, 1012, seg(lt, .8, 1.3), 'left', PAL.grey, 34);
    label('#1', 900, 842, seg(lt, 2.2, 2.6), 'center', PAL.accent, 44);
  } else if (idx === 4) {                            // $580M counter
    counter.visible = true; tag.visible = true;
    cam(-.04, .12, 640, -18);
    const cp = E(seg(lt, .25, 2.2));
    headline('$' + Math.round(580000000 * cp).toLocaleString('en-GB'), 452, 96, seg(lt, .05, .4));
    slip('NEWS CORP PAID IT', 540, 606, 44, seg(lt, .5, .95), -.02);
    counter.position.set(-8, -22 + bob(t) * .9, 0); counter.rotation.y = -.1; counter.scale.setScalar(1.28);
    wheels.forEach((w, i) => { w.rotation.x = cp * (i + 2) * Math.PI * 2; });
    tag.position.set(24, -54 + bob(t) * 1.2, 14); tag.scale.setScalar(.92);
    tag.rotation.z = -.14 + Math.sin(Math.PI * t) * .05;
    label('A YEAR EARLIER', 300, 1150, seg(lt, 2.3, 2.8), 'center', PAL.grey, 30);
  } else if (idx === 5) {                            // Facebook 2008 overtakes
    page.g.visible = true; plain.visible = true;
    page.sparkles.forEach(s => s.visible = true);
    const p = E(seg(lt, .4, 2.2));
    page.g.scale.setScalar(lerp(.92, .74, p));
    page.g.position.set(lerp(-8, -34, p), -42 + bob(t) * .9, -16 * p);
    page.g.rotation.y = lerp(.1, .3, p);
    spinGears(t);
    page.sparkles.forEach((s, i) => { s.scale.setScalar(.7 + .5 * Math.abs(Math.sin(t * Math.PI + i))); });
    plainCards.forEach((c, i) => {
      const cp = E(seg(lt, .5 + i * .45, 1.9 + i * .45));
      c.position.set(lerp(120, 28 - i * 7, cp), -34 + i * 9 + bob(t + i) * .8, 8 + i * 7);
      c.rotation.y = lerp(-.5, -.14, cp);
      c.scale.setScalar(.94);
    });
    cam(-.04, .11, 650, -20);
    headline('THEN FACEBOOK', 452, 112, seg(lt, .05, .45));
    slip('CLEAN AND PLAIN · 2008', 540, 606, 40, seg(lt, .55, 1.0), -.02);
    label('FACEBOOK', 730, 845, seg(lt, 1.8, 2.3), 'center', PAL.ink, 36);
    label('PASSED IT WORLDWIDE', 540, 782, seg(lt, 2.6, 3.1), 'center', PAL.grey, 30);
  } else if (idx === 6) {                            // either/or question
    qLeft.visible = true; dial.visible = true;
    qLeft.position.set(-40, -32 + bob(t) * 1.1, 0); qLeft.rotation.y = .14; qLeft.scale.setScalar(1.18);
    dial.position.set(42, -32 - bob(t) * 1.1, 4); dial.scale.setScalar(1.72);
    dialArm.rotation.z = -t * Math.PI * 2 / 2;
    qSlots.forEach((s, i) => {
      const pulse = Math.max(0, 1 - Math.abs(((t / 2 + i / 8) % 1) - .5) * 7);
      s.scale.setScalar(1 + pulse * .12);
    });
    cam(0, .11, 640, -20);
    headline('TOP 8', 448, 140, seg(lt, .02, .3));
    headline('OR', 572, 92, seg(lt, .14, .42));
    headline('PROFILE SONG?', 692, 104, seg(lt, .26, .54));
    label('TOP 8', 272, 1246, seg(lt, .5, .9), 'center', PAL.ink, 30);
    label('♪ PROFILE SONG', 808, 1246, seg(lt, .62, 1.02), 'center', PAL.ink, 30);
  } else if (idx === 7) {                            // payoff: $35M, still online
    counter.visible = true; page.g.visible = true;
    cam(-.04, .12, 640, -18);
    const cp = E(seg(lt, .25, 2.0));
    const val = Math.round(lerp(580000000, 35000000, cp));
    headline('$' + val.toLocaleString('en-GB'), 452, 96, seg(lt, .05, .4));
    if (lt < 2.55) slip('SOLD IN 2011', 540, 606, 46, seg(lt, .5, .95), -.02);
    else slip('STILL ONLINE TODAY', 540, 606, 44, seg(lt, 2.55, 3.0), -.02);
    counter.position.set(0, -2 + bob(t) * .8, -8);
    counter.scale.setScalar(lerp(1.15, .95, E(seg(lt, 2.2, 3.0))));
    wheels.forEach((w, i) => { w.rotation.x = (1 - cp) * (i + 2) * Math.PI * 2; });
    const pp = E(seg(lt, 2.3, 3.2));
    page.g.scale.setScalar(lerp(.34, .62, pp));
    page.g.position.set(0, lerp(-62, -46, pp) + bob(t) * .8, 10);
    page.g.rotation.y = -.1 + bob(t) * .01;
    spinGears(t);
    glow.position.set(0, -46, 2);
    glow.material.opacity = pp * (.16 + .06 * Math.sin(t * Math.PI * 2));
    tom.visible = pp > .4;
    tom.position.set(-10 * .62, -46 + 9 * .62, 16); tom.scale.setScalar(.66);
    tom.rotation.z = 0;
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
  [0.62, 1.0, 1.4, 1.8, 2.2, 2.6].forEach((x, i) => add(x, 'click', { g: .6, n: i })); // slots fill
  add(0.66, 'tok', { g: .8, n: 1 });                                   // TOM clicks in
  add(3.62, 'tok', { g: .8, n: 2 });                                   // TOM again (period 3)
  [4.1, 4.35, 4.6, 4.85, 5.1].forEach((x, i) => add(x, 'pop', { g: .55, n: i + 2 })); // swatches
  add(5.3, 'ding', { g: .55 });                                        // song dial
  [5.6, 5.85, 6.1, 6.35, 6.6].forEach((x, i) => add(x, 'click', { g: .6, n: i }));    // Top 8 rank
  add(7.65, 'pop', { g: .7, n: 4 });
  add(7.95, 'whoosh', { g: .75 });                                     // slots swap
  add(9.05, 'tok', { g: .85, n: 3 });                                  // swap lands
  add(9.3, 'blip', { g: .8 }); add(9.75, 'blip', { g: .7 });           // warning
  add(10.65, 'pop', { g: .7, n: 3 });
  [10.9, 11.25, 11.6, 11.95, 12.3].forEach((x, i) => add(x, 'tick', { g: .55, n: i })); // gauge
  add(12.55, 'ding', { g: .7 });                                       // #1
  for (let k = 0; k < 8; k++) add(14.1 + k * .24, 'tick', { g: .5, n: k });            // counter up
  add(16.05, 'ding', { g: .7 }); add(16.2, 'land', { g: .6 });         // $580M lands, tag
  add(17.55, 'whoosh', { g: .7 }); add(18.4, 'whoosh', { g: .6 });     // plain cards overtake
  [18.9, 19.35, 19.8].forEach((x, i) => add(x, 'tok', { g: .65, n: i }));              // cards land
  add(20.2, 'ding', { g: .6 });
  add(21.55, 'ding', { g: .7 });                                       // question
  [21.7, 22.05, 22.4, 22.75].forEach((x, i) => add(x, 'click', { g: .55, n: i }));
  for (let k = 0; k < 8; k++) add(23.9 + k * .22, 'tick', { g: .5, n: 7 - k });        // counter down
  add(25.75, 'land', { g: .65 });                                      // $35M lands
  add(26.2, 'chime', { g: .6 });                                       // still online
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
