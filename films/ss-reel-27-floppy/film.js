// The floppy disk — Silicon Sagas Reel 27. Color-Coded Mechanism
// (precise-mechanism), portrait 1080x1920, 30 s. Native engine copied /
// adapted from Reel 24 (styles/precise-mechanism/demo): three.js soft-cel
// shader with spherical dye front + section hatching branch, own-colour
// outline pass (engine/outline.js), canvas overlay labels with leaders.
// Rule 2: no flat 2D imitation; core/ and styles/ untouched. Palette:
// ground #F3F0EA, yellow = data / magnetic tracks, grey-green = flexible
// disk / thin jacket, grey-violet = hard shell / control, ONE red-orange
// accent = the save icon / verdict marks. Generic disks/drives/screens
// only; IBM/Sony as plain typography, no logos/wordmarks, stylised
// mechanism art, never a real photo. Signature: hook claim big Anton
// frame 1 (438/572/692, yellow offset shadow), object large, either/or
// question spoken + shown 21.15 s before payoff, end card 27.90-30.0
// morphing back into hook (motion periods divide 30 s).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, lerp, seg, E } from './ease.js';
import { makeOutline } from './engine/outline.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 2.91, 6.73, 10.52, 13.95, 17.92, 21.15, 23.60, 27.90];
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 2.91, text: 'The save button is a floppy disk many people have never held.' },
  { id: 'v2', t: 2.91, end: 6.73, text: "IBM's first, in 1971, was eight inches wide and held eighty kilobytes." },
  { id: 'v3', t: 6.73, end: 10.52, text: 'The 1976 five-and-a-quarter-inch disk brought software home, and really could bend.' },
  { id: 'v4', t: 10.52, end: 13.95, text: "Sony's 1981 version hid the flexible disk inside a hard shell." },
  { id: 'v5', t: 13.95, end: 17.92, text: 'By 1987 it held 1.44 megabytes, too little for many phone photos.' },
  { id: 'v6', t: 17.92, end: 21.15, text: 'For years, homework, games and whole programs travelled on that little square.' },
  { id: 'v7', t: 21.15, end: 23.60, text: 'Thin disk or hard shell?' },
  { id: 'v8', t: 23.60, end: 27.90, text: 'Sony stopped making floppies in 2011. The save icon never left.' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));

const PAL = { paper: '#F3F0EA', plate: '#EAE4D6', neutral: '#DDD8CF', shell: '#CFC9BB',
  ink: '#25282D', grey: '#7A756D', power: '#E6B94F', trans: '#79B09F', reg: '#8A97D4',
  accent: '#E8472A', screen: '#C3CDE9', white: '#FAF8F3', key: '#F1EDE2',
  media: '#3A3F47', metal: '#E8E4DA' };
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
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x2 = c.getContext('2d');
    x2.font = `700 ${ch.length > 6 ? 19 : ch.length > 4 ? 24 : ch.length > 2 ? 34 : ch.length > 1 ? 42 : 72}px Archivo`;
    x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillStyle = col;
    x2.fillText(ch, 64, 68);
    texCache[key] = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s),
    new THREE.MeshBasicMaterial({ map: texCache[key], transparent: true }));
  m.position.set(x, y, z); m.layers.set(1); parent.add(m); return m;
}
// ---- disk builders (generic mechanism models) ----
// 3.5-inch hard-shell disk, front: metal shutter top (slides), label below
// it, write-protect window bottom-left, HD hole bottom-right, bevelled
// top-right corner. Magnetic recess + data tracks behind the shutter.
function build35(shellCol = PAL.reg, labelCol = PAL.white) {
  const g = new THREE.Group();
  const shell = add(g, rbox(64, 68, 3.6, 3), shellCol);
  const bev = new THREE.Mesh(new THREE.PlaneGeometry(17, 17),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(PAL.paper) }));
  bev.position.set(32.6, 34.6, 1.95); bev.rotation.z = Math.PI / 4; bev.layers.set(1); g.add(bev);
  add(g, rbox(46, 25, .8, 1.5), PAL.media, 1, 20.5, 1.95);
  const tracks = [];
  for (let i = 0; i < 4; i++)
    tracks.push(add(g, rbox(42, 1.3, .5, .6), i % 2 ? PAL.power : PAL.trans, 1, 12.5 + i * 5.2, 2.45));
  const shutter = new THREE.Group(); shutter.position.set(1, 20.5, 3.1); g.add(shutter);
  add(shutter, rbox(40, 25, 1.1, 1.5), PAL.metal);
  add(shutter, rbox(14, 18, .7, 1), PAL.media, -8, 0, .75);
  add(shutter, rbox(11, 1.4, .5, .6), PAL.power, -8, 3.4, 1.2);
  add(shutter, rbox(11, 1.4, .5, .6), PAL.trans, -8, -2.6, 1.2);
  for (let i = 0; i < 3; i++)
    add(shutter, rbox(1.6, 19, .6, .7), PAL.shell, 9 + i * 4.4, 0, .8);
  add(g, rbox(52, 33, .9, 2), labelCol, 0, -13, 2.05);
  add(g, rbox(52, 7, .6, 1), PAL.power, 0, -2.5, 2.55);
  for (let i = 0; i < 3; i++)
    add(g, rbox(38 - i * 7, 2.2, .5, 1), PAL.reg, -4 + i * 2, -11 - i * 6.5, 2.55);
  add(g, rbox(7, 7, .8, 1), PAL.ink, -24.5, -28.5, 2.0);
  add(g, rbox(5, 5, .8, 1), PAL.ink, 24.5, -28.5, 2.0);
  return { g, shell, shutter, tracks };
}
function buildMagDisk(r = 27) {
  const g = new THREE.Group();
  const disc = add(g, new THREE.CylinderGeometry(r, r, 1.1, 48).rotateX(Math.PI / 2), PAL.media);
  const rings = [];
  [.82, .66, .5].forEach((k, i) => {
    rings.push(add(g, new THREE.TorusGeometry(r * k, .85, 8, 56), i === 1 ? PAL.power : PAL.trans, 0, 0, .75));
  });
  add(g, new THREE.CylinderGeometry(r * .3, r * .3, 2.2, 28).rotateX(Math.PI / 2), PAL.metal, 0, 0, .4);
  add(g, rbox(r * .34, r * .34, 1, 1), PAL.ink, 0, 0, 1.6);
  const marker = add(g, rbox(3.4, 3.4, 1, 1), PAL.power, r * .66, 0, 1.1);
  return { g, disc, rings, marker };
}
function buildThin(size, jacketCol, labelText) {
  const g = new THREE.Group();
  const jacket = add(g, rbox(size, size, 1.6, 3), jacketCol);
  const s = size / 80;
  add(g, rbox(size * .62, size * .2, .8, 2), PAL.white, 0, size * .36, 1.05);
  add(g, rbox(size * .62, size * .055, .6, 1), PAL.power, 0, size * .435, 1.5);
  if (labelText) letterPlane(g, labelText, 0, size * .335, 1.9, size * .34);
  const slot = new THREE.Group(); slot.position.set(size * .23, -size * .12, 1.05); g.add(slot);
  const oval = add(slot, new THREE.CylinderGeometry(size * .125, size * .125, .8, 36).rotateX(Math.PI / 2), PAL.media);
  oval.scale.set(1, 1.45, 1);
  add(slot, rbox(size * .2, 1.5 * s + .6, .5, .7), PAL.power, 0, size * .07, .65);
  add(slot, rbox(size * .2, 1.5 * s + .6, .5, .7), PAL.trans, 0, -size * .05, .65);
  const slotMark = add(slot, rbox(3.6 * s + 1, 3.6 * s + 1, .8, 1), PAL.power, size * .1, 0, .8);
  add(g, new THREE.CylinderGeometry(size * .135, size * .135, 1.2, 32).rotateX(Math.PI / 2), PAL.white, 0, 0, 1.0);
  add(g, new THREE.CylinderGeometry(size * .095, size * .095, 1.4, 32).rotateX(Math.PI / 2), PAL.media, 0, 0, 1.1);
  add(g, rbox(size * .07, size * .1, .7, 1), PAL.ink, -size * .44, size * .18, 1.0);
  return { g, jacket, slotMark };
}
function buildBend() {
  const g = new THREE.Group(); const strips = [];
  const N = 9, Wd = 82;
  for (let i = 0; i < N; i++) strips.push(add(g, rbox(Wd / N + .6, Wd, 1.5, 1.2), PAL.trans));
  const hub = new THREE.Group(); g.add(hub);
  add(hub, new THREE.CylinderGeometry(11, 11, 1.4, 32).rotateX(Math.PI / 2), PAL.white, 0, 0, 1.2);
  add(hub, new THREE.CylinderGeometry(7.6, 7.6, 1.6, 32).rotateX(Math.PI / 2), PAL.media, 0, 0, 1.3);
  const label = add(g, rbox(50, 16, .9, 2), PAL.white, 0, 29, 1.2);
  add(g, rbox(50, 4.4, .6, 1), PAL.power, 0, 34.6, 1.75);
  letterPlane(g, 'SOFTWARE', 0, 27.5, 2.1, 30);
  const slot = add(g, rbox(17, 30, .9, 3), PAL.media, 15, -9, 1.15);
  add(g, rbox(13, 1.8, .5, .8), PAL.power, 15, -3, 1.8);
  add(g, rbox(13, 1.8, .5, .8), PAL.white, 15, -13, 1.8);
  function bend(k) {
    strips.forEach((st, i) => {
      const u = (i / (N - 1)) * 2 - 1;
      const x = u * (Wd / 2 - Wd / N / 2);
      st.position.set(x * (1 - .12 * Math.abs(k)), 0, -k * 23 * u * u);
      st.rotation.y = k * u * .85;
    });
    slot.position.z = 1.15 - k * 2;
  }
  bend(0);
  return { g, bend };
}
const hero = build35(); scene.add(hero.g);
const big8 = buildThin(102, PAL.shell, '80 KB'); scene.add(big8.g);
const bendy = buildBend(); scene.add(bendy.g);
const thinQ = buildThin(72, PAL.trans, ''); scene.add(thinQ.g);
const shellQ = build35(PAL.reg, PAL.white); scene.add(shellQ.g);
const explode = new THREE.Group(); scene.add(explode);
const exFront = build35(); explode.add(exFront.g);
const exMag = buildMagDisk(28); explode.add(exMag.g);
const exBack = new THREE.Group(); explode.add(exBack);
add(exBack, rbox(64, 68, 1.8, 3), PAL.shell);
add(exBack, new THREE.CylinderGeometry(11, 11, 1.2, 28).rotateX(Math.PI / 2), PAL.metal, 0, 0, 1.2);
add(exBack, rbox(8, 8, 1, 1), PAL.ink, 0, 0, 1.9);
add(exBack, rbox(7, 7, .8, 1), PAL.ink, -24.5, -28.5, 1.1);
const head = new THREE.Group(); scene.add(head);
add(head, rbox(7, 26, 3, 2), PAL.ink, 0, 13, 0);
add(head, rbox(11, 7, 3.6, 1.5), PAL.accent, 0, -1, 0);
const cap = new THREE.Group(); scene.add(cap);
add(cap, rbox(118, 58, 3.2, 4), PAL.white);
add(cap, rbox(96, 15, 1.6, 3), PAL.neutral, 0, 12, 2.2);
const capBar = add(cap, rbox(1, 15, 2, 3), PAL.power, -48, 12, 2.6);
const photoBar = add(cap, rbox(1, 15, 2, 3), PAL.accent, -48, -14, 2.6);
const phone = new THREE.Group(); scene.add(phone);
add(phone, rbox(34, 62, 3.4, 5), PAL.ink);
add(phone, rbox(29, 52, 1.2, 3), PAL.screen, 0, 1, 2.0);
add(phone, new THREE.CylinderGeometry(5, 5, 1, 24).rotateX(Math.PI / 2), PAL.power, 7, 16, 2.8);
const mtn = add(phone, new THREE.ConeGeometry(11, 17, 4), PAL.trans, -5, -8, 2.6);
mtn.rotation.y = Math.PI / 4; mtn.scale.z = .3;
add(phone, rbox(29, 8, .8, 2), PAL.white, 0, -21, 2.7);
const stack = new THREE.Group(); scene.add(stack);
const stackDisks = [PAL.reg, PAL.trans, PAL.power, PAL.screen, PAL.reg].map(c => {
  const d = build35(c, PAL.white); stack.add(d.g); return d;
});
const drive = new THREE.Group(); scene.add(drive);
add(drive, rbox(96, 30, 26, 4), PAL.shell);
add(drive, rbox(70, 4.5, 2, 2), PAL.ink, -6, 4, 13.4);
add(drive, rbox(5, 5, 1.4, 2), PAL.trans, 38, -7, 13.4);
add(drive, rbox(16, 6, 1.6, 2), PAL.neutral, 34, 5, 13.4);
const screenG = new THREE.Group(); scene.add(screenG);
add(screenG, rbox(92, 66, 3.6, 4), PAL.white);
add(screenG, rbox(92, 13, 1.6, 2), PAL.reg, 0, 26.5, 2.4);
for (let i = 0; i < 3; i++) add(screenG, rbox(13, 5, .8, 2), PAL.white, -34 + i * 18, 26.5, 3.4);
for (let i = 0; i < 4; i++) add(screenG, rbox(58 - i * 9, 3, .8, 1.4), PAL.neutral, -8 + i * 3, 8 - i * 11, 2.3);
const saveIcon = build35(PAL.reg, PAL.white); screenG.add(saveIcon.g);
saveIcon.g.scale.setScalar(.34); saveIcon.g.position.set(30, -16, 4);
const glow = new THREE.Mesh(new THREE.CircleGeometry(20, 40),
  new THREE.MeshBasicMaterial({ color: 0xE8472A, transparent: true, opacity: 0 }));
glow.layers.set(1); screenG.add(glow); glow.position.set(30, -16, 3.2);
const cursor = new THREE.Group(); scene.add(cursor);
const curShape = new THREE.Shape();
curShape.moveTo(0, 0); curShape.lineTo(0, -17); curShape.lineTo(4.6, -12.4);
curShape.lineTo(7.4, -19); curShape.lineTo(10.4, -17.6); curShape.lineTo(7.8, -11);
curShape.lineTo(13, -11); curShape.closePath();
add(cursor, new THREE.ExtrudeGeometry(curShape, { depth: 1.6, bevelEnabled: false }), PAL.white);
const payoffDisk = build35(PAL.shell, PAL.white); scene.add(payoffDisk.g);
const ruler = new THREE.Group(); scene.add(ruler);
add(ruler, rbox(108, 7, 2, 1.5), PAL.power);
for (let i = 0; i <= 8; i++) add(ruler, rbox(1.6, i % 4 === 0 ? 6 : 3.6, .8, .6), PAL.ink, -48 + i * 12, 1, 1.4);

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
  ov.fillText('Sources: IBM · Sony histories', 540, 318);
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
function hideAll() {
  [hero.g, big8.g, bendy.g, thinQ.g, shellQ.g, explode, head, cap, phone,
   stack, drive, screenG, cursor, payoffDisk.g, ruler].forEach(o => { o.visible = false; });
  glow.material.opacity = 0;
  setCol(payoffDisk.shell, PAL.shell, 0);
}
function hookFrame(t, mode, p) {
  hero.g.visible = true;
  hero.g.rotation.y = -.13 + bob(t) * .014;
  hero.g.rotation.x = .03;
  hero.g.position.set(0, -30 + bob(t) * 1.1, 0);
  hero.g.scale.setScalar(1.06);
  cam(-.05, .10, 620, -20);
  const slide = .5 - .5 * Math.cos(Math.PI * 2 * t / 3);
  hero.shutter.position.x = 1 + slide * 13;
  hero.tracks.forEach((tr, i) => { tr.position.x = 1 + Math.sin(Math.PI * t + i) * 1.2; });
  const hookText = hp => {
    headline('THE SAVE BUTTON', 438, 104, hp);
    headline('IS A', 572, 104, hp);
    headline('FLOPPY DISK', 692, 128, hp);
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
    big8.g.visible = true; ruler.visible = true;
    const p = E(seg(lt, .1, 1.1));
    big8.g.position.set(0, lerp(-8, -18, p) + bob(t) * .9, 0);
    big8.g.rotation.y = lerp(-.3, -.1, p) + bob(t) * .012;
    big8.g.scale.setScalar(.85);
    big8.slotMark.position.set(Math.cos(t * Math.PI * 2 / 2.5) * 9, Math.sin(t * Math.PI * 2 / 2.5) * 13, .8);
    ruler.position.set(0, -66, 4); ruler.rotation.y = -.06;
    ruler.scale.setScalar(Math.max(.001, E(seg(lt, .8, 1.5))));
    cam(-.04, .11, 630, -20);
    headline('8 INCHES WIDE', 452, 118, seg(lt, .05, .45));
    slip('IBM · 1971 · 80 KB', 540, 606, 44, seg(lt, .5, .95), -.02);
  } else if (idx === 2) {
    bendy.g.visible = true;
    const p = E(seg(lt, .1, 1.0));
    bendy.g.position.set(0, -28 + bob(t) * 1.0, 0);
    bendy.g.rotation.y = lerp(.25, -.08, p);
    bendy.g.scale.setScalar(.95);
    bendy.bend(Math.sin(Math.PI * t) * .85 * E(seg(lt, .7, 1.6)));
    cam(-.04, .11, 630, -20);
    headline('THEN IT BENT', 452, 128, seg(lt, .05, .45));
    slip('1976 · 5.25 INCH', 540, 606, 46, seg(lt, .5, .95), -.02);
    label('SOFTWARE CAME HOME', 540, 742, seg(lt, 1.5, 2.0), 'center', PAL.grey, 30);
    label('REALLY FLOPPY', 540, 1236, seg(lt, 2.2, 2.7), 'center', PAL.accent, 32);
  } else if (idx === 3) {
    explode.visible = true; head.visible = true;
    const p = E(seg(lt, .35, 1.7));
    explode.position.set(0, -30 + bob(t) * .9, 0);
    explode.rotation.y = lerp(-.08, .3, p) + bob(t) * .01;
    exFront.g.position.set(lerp(0, -30, p), lerp(0, 7, p), lerp(0, 17, p));
    exFront.g.scale.setScalar(.92);
    exFront.shutter.position.x = 1 + E(seg(lt, 1.5, 2.3)) * 13;
    exMag.g.position.set(lerp(0, 4, p), lerp(0, -2, p), lerp(-4, 0, p));
    exMag.g.rotation.z = -t * Math.PI * 2 / 5;
    exBack.position.set(lerp(0, 34, p), lerp(0, -10, p), lerp(-4, -17, p));
    exBack.scale.setScalar(.92);
    const hp = E(seg(lt, 2.0, 2.7));
    head.position.set(lerp(-30, -26, hp), lerp(10, 0, hp), 26); head.scale.setScalar(.82);
    head.rotation.z = .1;
    cam(-.04, .12, 650, -20);
    headline('A HARD SHELL', 452, 128, seg(lt, .05, .45));
    slip('SONY · 1981', 540, 606, 48, seg(lt, .5, .95), -.02);
    label('METAL SHUTTER', 196, 762, seg(lt, 1.8, 2.3), 'center', PAL.ink, 28);
    leader(300, 762, 356, 862, seg(lt, 1.8, 2.3), PAL.power);
    label('FLEXIBLE DISK INSIDE', 540, 1244, seg(lt, 2.2, 2.7), 'center', PAL.ink, 29);
    leader(540, 1214, 566, 1086, seg(lt, 2.2, 2.7), PAL.trans);
  } else if (idx === 4) {
    hero.g.visible = true; cap.visible = true; phone.visible = true;
    hero.g.position.set(-48, 2 + bob(t) * .9, 0);
    hero.g.rotation.y = .16; hero.g.scale.setScalar(.66);
    hero.shutter.position.x = 1 + (.5 - .5 * Math.cos(Math.PI * 2 * t / 3)) * 13;
    cap.position.set(-8, -38 + bob(t) * .7, 0); cap.rotation.y = -.05; cap.scale.setScalar(.92);
    const pa = E(seg(lt, .5, 1.9));
    capBar.scale.x = Math.max(.6, 96 * pa); capBar.position.x = -48 + 48 * pa;
    const pb = E(seg(lt, 2.0, 3.1));
    photoBar.scale.x = Math.max(.6, 132 * pb); photoBar.position.x = -48 + 66 * pb;
    const pp = E(seg(lt, 1.7, 2.6));
    phone.position.set(lerp(96, 50, pp), 4 + bob(t + 1) * 1.0, 6);
    phone.rotation.y = -.14; phone.scale.setScalar(.88);
    cam(-.04, .11, 640, -20);
    headline('1.44 MB', 452, 168, seg(lt, .05, .45));
    slip('1987 · STILL TINY', 540, 606, 44, seg(lt, .5, .95), -.02);
    label('80 KB → 1.44 MB', 452, 1092, seg(lt, 1.2, 1.7), 'center', PAL.ink, 30);
    label('ONE PHONE PHOTO', 452, 1220, seg(lt, 2.7, 3.2), 'center', PAL.accent, 30);
  } else if (idx === 5) {
    stack.visible = true; drive.visible = true;
    drive.position.set(0, -60, -10); drive.rotation.y = -.08; drive.scale.setScalar(1.0);
    stackDisks.forEach((d, i) => {
      const p = E(seg(lt, .25 + i * .3, .85 + i * .3));
      d.g.position.set(lerp(-90, -30 + i * 15, p), lerp(8, -20 + i * 3.2, p) + bob(t + i * .4) * .8, i * 3.2);
      d.g.rotation.y = -.14 + i * .05;
      d.g.rotation.z = (i - 2) * .045;
      d.g.scale.setScalar(.76);
      d.shutter.position.x = 1 + (i % 2) * 9;
    });
    cam(-.04, .12, 640, -20);
    headline('THE LITTLE SQUARE', 452, 104, seg(lt, .05, .45));
    slip('HOMEWORK · GAMES · PROGRAMS', 540, 606, 38, seg(lt, .5, .95), -.02);
    label('HOMEWORK', 226, 688, seg(lt, 1.1, 1.6), 'center', PAL.ink, 28);
    label('GAMES', 540, 688, seg(lt, 1.5, 2.0), 'center', PAL.ink, 28);
    label('PROGRAMS', 852, 688, seg(lt, 1.9, 2.4), 'center', PAL.ink, 28);
  } else if (idx === 6) {
    thinQ.g.visible = true; shellQ.g.visible = true;
    thinQ.g.position.set(-42, -28 + bob(t) * 1.1, 0);
    thinQ.g.rotation.y = .14; thinQ.g.scale.setScalar(.88);
    thinQ.slotMark.position.set(Math.cos(t * Math.PI * 2 / 2.5) * 7, Math.sin(t * Math.PI * 2 / 2.5) * 10, .8);
    shellQ.g.position.set(42, -28 - bob(t) * 1.1, 4);
    shellQ.g.rotation.y = -.14; shellQ.g.scale.setScalar(.88);
    shellQ.shutter.position.x = 1 + (.5 - .5 * Math.cos(Math.PI * 2 * t / 3)) * 13;
    cam(0, .11, 640, -20);
    headline('THIN DISK', 448, 128, seg(lt, .02, .3));
    headline('OR', 572, 92, seg(lt, .14, .42));
    headline('HARD SHELL?', 692, 116, seg(lt, .26, .54));
    label('THIN DISK', 272, 1246, seg(lt, .5, .9), 'center', PAL.ink, 30);
    label('HARD SHELL', 808, 1246, seg(lt, .62, 1.02), 'center', PAL.ink, 30);
  } else if (idx === 7) {
    payoffDisk.g.visible = true; screenG.visible = true; cursor.visible = true;
    const grey = E(seg(lt, .6, 2.0));
    setCol(payoffDisk.shell, PAL.neutral, grey);
    payoffDisk.g.position.set(-44, -24 + bob(t) * .9, 0);
    payoffDisk.g.rotation.y = .16; payoffDisk.g.scale.setScalar(.8);
    payoffDisk.shutter.position.x = 1;
    screenG.position.set(34, -26 + bob(t + 1) * .9, 2);
    screenG.rotation.y = -.12; screenG.scale.setScalar(.95);
    saveIcon.shutter.position.x = 10;
    const pulse = .5 + .5 * Math.sin(t * Math.PI * 2);
    glow.material.opacity = E(seg(lt, 2.2, 2.8)) * (.14 + .1 * pulse);
    glow.scale.setScalar(1 + .12 * pulse);
    const cp = E(seg(lt, 2.3, 3.3));
    cursor.position.set(lerp(6, 58, cp), lerp(4, -38, cp), 16);
    cursor.scale.setScalar(1.15 - .12 * E(seg(lt, 3.3, 3.5)) + .12 * E(seg(lt, 3.6, 3.85)));
    cam(-.04, .11, 640, -20);
    headline('THE ICON STAYED', 452, 112, seg(lt, .05, .45));
    if (lt < 2.2) slip('SONY STOPPED · 2011', 540, 606, 42, seg(lt, .5, .95), -.02);
    else slip('SAVE = FLOPPY DISK', 540, 606, 44, seg(lt, 2.2, 2.65), -.02);
    stamp('2011', 267, 905, seg(lt, 1.4, 1.75));
    label('STILL ON YOUR SCREEN', 716, 1226, seg(lt, 2.9, 3.4), 'center', PAL.ink, 29);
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
  [0.7, 1.45, 2.2].forEach((x, i) => add(x, 'click', { g: .6, n: i }));
  add(3.4, 'whoosh', { g: .7 });
  [4.1, 4.45, 4.8, 5.15].forEach((x, i) => add(x, 'tick', { g: .55, n: i }));
  add(5.6, 'ding', { g: .6 });
  add(7.3, 'whoosh', { g: .65 });
  [8.2, 9.2, 10.2].forEach((x, i) => add(x, 'pop', { g: .55, n: i + 2 }));
  [11.0, 11.45, 11.9].forEach((x, i) => add(x, 'tok', { g: .7, n: i }));
  add(12.15, 'click', { g: .75, n: 3 });
  add(13.25, 'land', { g: .6 });
  for (let k = 0; k < 6; k++) add(14.5 + k * .24, 'tick', { g: .5, n: k });
  add(16.0, 'ding', { g: .65 });
  add(16.9, 'whoosh', { g: .6 }); add(17.35, 'blip', { g: .8 });
  [18.2, 18.55, 18.9, 19.25, 19.6].forEach((x, i) => add(x, 'tok', { g: .65, n: i }));
  add(20.3, 'click', { g: .7, n: 4 });
  add(21.55, 'ding', { g: .7 });
  [21.8, 22.2, 22.6].forEach((x, i) => add(x, 'click', { g: .55, n: i }));
  add(24.3, 'land', { g: .65 }); add(25.0, 'blip', { g: .6 });
  add(26.3, 'ping', { g: .65 });
  add(26.9, 'chime', { g: .6 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
