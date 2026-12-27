// LaserDisc — Silicon Sagas Reel 33. Precise-mechanism (signature format),
// portrait 1080x1920, 30 s. Native engine copied from Reel 30 (precise-
// mechanism): three.js soft-cel shader + own-colour outline pass
// (engine/outline.js), canvas overlay labels with leaders. Rule 2: no
// downgrade; core/ and styles/ untouched. Bright off-white paper, never
// dark. Generic disc/record/player/VHS/TV imagery only, plain typography,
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
const CARDS = [0, 3.45, 7.85, 11.75, 14.50, 17.45, 21.15, 23.35, 27.90];
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 3.45, text: 'The LaserDisc was as big as a record, and you flipped it halfway through the film.' },
  { id: 'v2', t: 3.45, end: 7.85, text: 'It arrived in 1978, four years before the CD, with Jaws as the first title in North America.' },
  { id: 'v3', t: 7.85, end: 11.75, text: 'A laser read the shiny disc without touching it, so the picture was far sharper than VHS.' },
  { id: 'v4', t: 11.75, end: 14.50, text: 'You could jump straight to a scene. No rewinding. No fast-forwarding.' },
  { id: 'v5', t: 14.50, end: 17.45, text: 'But it could not record television, and the players cost hundreds of dollars.' },
  { id: 'v6', t: 17.45, end: 21.15, text: 'Most sides held about an hour, so longer films meant getting up to flip the disc.' },
  { id: 'v7', t: 21.15, end: 23.35, text: 'LaserDisc or VHS?' },
  { id: 'v8', t: 23.35, end: 27.90, text: 'DVD took its tricks smaller. Pioneer still made LaserDisc players until 2009.' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));
const PAL = { paper: '#F3F0EA', plate: '#EAE4D6', neutral: '#DDD8CF', shell: '#CFC9BB',
  ink: '#25282D', grey: '#7A756D', power: '#E6B94F', trans: '#79B09F', reg: '#8A97D4',
  accent: '#E8472A', screen: '#C3CDE9', white: '#FAF8F3', key: '#F1EDE2',
  media: '#3A3F47', metal: '#E8E4DA', glass: '#5E7FA6', shiny: '#D9E2EC',
  pink: '#E8A0BF', cyan: '#8FD0D8', violet: '#B7A6E0' };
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
function buildDisc(r = 34, label = '') {
  const g = new THREE.Group(); const spin = new THREE.Group(); g.add(spin);
  add(spin, new THREE.CylinderGeometry(r, r, 2.2, 64).rotateX(Math.PI / 2), PAL.shiny);
  const bands = [PAL.cyan, PAL.pink, PAL.violet, PAL.power, PAL.trans];
  bands.forEach((c, i) => {
    const rr = r * (0.88 - i * 0.13);
    add(spin, new THREE.TorusGeometry(rr, r * 0.045, 8, 64), c, 0, 0, 1.25);
    add(spin, new THREE.TorusGeometry(rr, r * 0.045, 8, 64), c, 0, 0, -1.25);
  });
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    add(spin, new THREE.CylinderGeometry(r * 0.045, r * 0.045, 1.4, 14).rotateX(Math.PI / 2),
      i % 2 ? PAL.accent : PAL.white, Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, 1.7);
  }
  add(spin, new THREE.CylinderGeometry(r * 0.30, r * 0.30, 2.8, 40).rotateX(Math.PI / 2), PAL.white, 0, 0, .4);
  add(spin, new THREE.CylinderGeometry(r * 0.11, r * 0.11, 3.4, 24).rotateX(Math.PI / 2), PAL.ink, 0, 0, .6);
  if (label) letterPlane(spin, label, 0, -r * 0.30, 2.2, r * 0.72);
  return { g, spin };
}
function buildVinyl(r = 34) {
  const g = new THREE.Group(); const spin = new THREE.Group(); g.add(spin);
  add(spin, new THREE.CylinderGeometry(r, r, 2.2, 64).rotateX(Math.PI / 2), PAL.media);
  [0.86, 0.74, 0.62].forEach(k =>
    add(spin, new THREE.TorusGeometry(r * k, r * 0.018, 6, 64), PAL.grey, 0, 0, 1.2));
  add(spin, new THREE.CylinderGeometry(r * 0.34, r * 0.34, 2.8, 40).rotateX(Math.PI / 2), PAL.accent, 0, 0, .4);
  add(spin, new THREE.CylinderGeometry(r * 0.10, r * 0.10, 3.4, 24).rotateX(Math.PI / 2), PAL.white, 0, 0, .6);
  return { g, spin };
}
function buildCassette() {
  const g = new THREE.Group();
  add(g, rbox(66, 42, 7, 4), PAL.media);
  add(g, rbox(55, 25, 1.6, 3), PAL.white, 0, 4, 3.8);
  add(g, rbox(55, 6.5, 1.2, 2), PAL.power, 0, 13.5, 4.6);
  letterPlane(g, 'VHS', 0, 13.5, 5.6, 26);
  const reels = [];
  [-16, 16].forEach(x => {
    const r = new THREE.Group(); r.position.set(x, 0, 5); g.add(r); reels.push(r);
    add(r, new THREE.CylinderGeometry(9, 9, 1.6, 28).rotateX(Math.PI / 2), PAL.ink);
    for (let i = 0; i < 3; i++) {
      const sp = add(r, rbox(2.6, 14, 1, .8), PAL.white, 0, 0, 1);
      sp.rotation.z = i * Math.PI / 3;
    }
  });
  add(g, rbox(32, 3.4, 1.2, 1), PAL.ink, 0, 0, 4.8);
  for (let i = 0; i < 4; i++)
    add(g, new THREE.CylinderGeometry(2.4, 2.4, 1.4, 18).rotateX(Math.PI / 2), PAL.shell, -22 + i * 14.5, -16, 3.8);
  return { g, reels };
}
function buildPlayer() {
  const g = new THREE.Group();
  add(g, rbox(104, 30, 34, 4), PAL.shell);
  add(g, rbox(104, 8, 35, 3), PAL.neutral, 0, 13, 0);
  add(g, rbox(78, 5, 2, 2), PAL.ink, -6, 6, 17.4);
  add(g, rbox(30, 10, 2, 2), PAL.media, 30, -6, 17.4);
  letterPlane(g, 'PLAY', 30, -6, 18.8, 24, '#8FD0D8');
  const btns = [];
  for (let i = 0; i < 5; i++)
    btns.push(add(g, new THREE.CylinderGeometry(3.6, 3.6, 2.4, 20).rotateX(Math.PI / 2),
      i === 2 ? PAL.accent : PAL.white, -38 + i * 11, -7, 17.6));
  add(g, new THREE.CylinderGeometry(2.2, 2.2, 2.4, 16).rotateX(Math.PI / 2), PAL.trans, -44, 6, 17.6);
  return { g, btns };
}
function buildTV(sharp = true) {
  const g = new THREE.Group();
  add(g, rbox(62, 48, 10, 4), PAL.media);
  add(g, rbox(52, 38, 2, 3), sharp ? PAL.screen : PAL.neutral, 0, 1, 5.4);
  if (sharp) {
    add(g, new THREE.CylinderGeometry(5, 5, 1.6, 22).rotateX(Math.PI / 2), PAL.power, -15, 11, 6.8);
    const m1 = add(g, new THREE.ConeGeometry(13, 19, 4), PAL.trans, -8, -6, 6.8);
    m1.rotation.y = Math.PI / 4; m1.scale.z = .25;
    const m2 = add(g, new THREE.ConeGeometry(10, 15, 4), PAL.reg, 12, -8, 6.9);
    m2.rotation.y = Math.PI / 4; m2.scale.z = .25;
    add(g, rbox(48, 4, 1.2, 1), PAL.white, 0, -15, 6.8);
  } else {
    for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
      const shade = ((r * 5 + c * 7) % 4) / 3;
      add(g, rbox(6, 6, 1, 1), shade < .4 ? PAL.grey : shade < .75 ? PAL.shell : PAL.white,
        -19.5 + c * 6.5, 13 - r * 6.5, 6.6);
    }
  }
  add(g, rbox(30, 4, 14, 2), PAL.ink, 0, -27, 0);
  return { g };
}
function buildClock() {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(30, 30, 6, 48).rotateX(Math.PI / 2), PAL.white);
  add(g, new THREE.TorusGeometry(29, 3, 10, 52), PAL.accent, 0, 0, 3);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    add(g, rbox(2, i % 3 ? 4 : 6.5, 1.2, .7), PAL.ink,
      Math.sin(a) * 23.5, Math.cos(a) * 23.5, 3.4).rotation.z = -a;
  }
  const hour = new THREE.Group(); hour.position.z = 4; g.add(hour);
  add(hour, rbox(3.4, 15, 1.2, 1), PAL.ink, 0, 5.5, 0);
  const min = new THREE.Group(); min.position.z = 4.8; g.add(min);
  add(min, rbox(2.4, 22, 1.2, 1), PAL.reg, 0, 8, 0);
  add(g, new THREE.CylinderGeometry(3.2, 3.2, 2, 20).rotateX(Math.PI / 2), PAL.accent, 0, 0, 5.2);
  return { g, hour, min };
}
function buildPerson() {
  const g = new THREE.Group();
  add(g, new THREE.SphereGeometry(9, 24, 18), PAL.power, 0, 34, 0);
  add(g, rbox(20, 30, 12, 6), PAL.reg, 0, 12, 0);
  add(g, rbox(8, 26, 9, 3), PAL.media, -6, -14, 0);
  add(g, rbox(8, 26, 9, 3), PAL.media, 6, -14, 0);
  const arm = new THREE.Group(); arm.position.set(11, 22, 2); g.add(arm);
  add(arm, rbox(7, 26, 7, 3), PAL.reg, 0, -11, 0);
  add(arm, new THREE.SphereGeometry(4.4, 16, 12), PAL.power, 0, -25, 0);
  const armL = new THREE.Group(); armL.position.set(-11, 22, 2); g.add(armL);
  add(armL, rbox(7, 26, 7, 3), PAL.reg, 0, -11, 0);
  add(armL, new THREE.SphereGeometry(4.4, 16, 12), PAL.power, 0, -25, 0);
  return { g, arm, armL };
}
function buildPlate(w, h, head, headCol = PAL.power) {
  const g = new THREE.Group();
  add(g, rbox(w, h, 3, 3), PAL.white);
  add(g, rbox(w, 13, 1.4, 2), headCol, 0, h / 2 - 6.5, 1.8);
  if (head) letterPlane(g, head, 0, h / 2 - 6.5, 3, w * 0.62);
  return { g };
}
const hookDisc = buildDisc(35); scene.add(hookDisc.g);
const hookVinyl = buildVinyl(35); scene.add(hookVinyl.g);
const disc1 = buildDisc(30); scene.add(disc1.g);
const cd1 = buildDisc(17); scene.add(cd1.g);
const jawsCard = buildPlate(64, 44, 'JAWS', PAL.accent); scene.add(jawsCard.g);
for (let i = 0; i < 3; i++)
  add(jawsCard.g, rbox(46 - i * 8, 3, 1, 1), PAL.neutral, 0, 6 - i * 9, 2);
letterPlane(jawsCard.g, '1978', 0, -15, 3, 30);
const edgeDisc = buildDisc(36); scene.add(edgeDisc.g);
const pickup = new THREE.Group(); scene.add(pickup);
add(pickup, rbox(26, 12, 16, 3), PAL.media);
add(pickup, new THREE.CylinderGeometry(6, 7.5, 7, 24), PAL.glass, 0, 9, 0);
add(pickup, new THREE.CylinderGeometry(3, 3, 3, 18), PAL.accent, 0, 13.5, 0);
const beam = new THREE.Group(); scene.add(beam);
add(beam, new THREE.CylinderGeometry(1.1, 2.6, 30, 12), PAL.accent, 0, 0, 0);
add(beam, new THREE.SphereGeometry(3.4, 16, 12), PAL.power, 0, 15, 0);
const tvSharp = buildTV(true); scene.add(tvSharp.g);
const tvFuzzy = buildTV(false); scene.add(tvFuzzy.g);
const menu = buildPlate(58, 78, 'SCENES'); scene.add(menu.g);
const menuRows = [];
for (let i = 0; i < 6; i++) {
  const row = add(menu.g, rbox(46, 8.5, 1.4, 2), PAL.neutral, 0, 24 - i * 11, 2.2);
  menuRows.push(row);
  letterPlane(menu.g, String(i + 1), -17, 24 - i * 11, 3.4, 13);
  add(menu.g, rbox(24, 2.6, 1, 1), PAL.grey, 6, 24 - i * 11, 3);
}
const disc3 = buildDisc(26); scene.add(disc3.g);
const player4 = buildPlayer(); scene.add(player4.g);
const disc4 = buildDisc(24); scene.add(disc4.g);
const tag4 = buildPlate(46, 34, '$', PAL.trans); scene.add(tag4.g);
letterPlane(tag4.g, 'HUNDREDS', 0, -4, 3, 42);
const clock5 = buildClock(); scene.add(clock5.g);
const person5 = buildPerson(); scene.add(person5.g);
const disc5 = buildDisc(22); scene.add(disc5.g);
const discQ = buildDisc(32); scene.add(discQ.g);
const cassQ = buildCassette(); scene.add(cassQ.g);
const disc8 = buildDisc(34); scene.add(disc8.g);
const dvd8 = buildDisc(19, 'DVD'); scene.add(dvd8.g);
const cal8 = buildPlate(52, 62, '2009', PAL.reg); scene.add(cal8.g);
for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++)
  add(cal8.g, rbox(7, 7, 1.2, 1.5), (r * 5 + c) % 6 === 0 ? PAL.accent : PAL.neutral,
    -17 + c * 8.5, 14 - r * 10, 2.2);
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
function flipArrow(x, y, r, p) {
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6);
  ov.strokeStyle = PAL.accent; ov.lineWidth = 13; ov.lineCap = 'round';
  ov.beginPath(); ov.arc(x, y, r, Math.PI * 1.15, Math.PI * 1.95); ov.stroke();
  const a = Math.PI * 1.95, hx = x + Math.cos(a) * r, hy = y + Math.sin(a) * r;
  ov.fillStyle = PAL.accent; ov.beginPath();
  ov.moveTo(hx + 34, hy + 6); ov.lineTo(hx - 18, hy - 26); ov.lineTo(hx - 8, hy + 30);
  ov.closePath(); ov.fill(); ov.restore();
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
function drawCue(t) {
  ov.fillStyle = '#FFFFFF'; ov.strokeStyle = PAL.ink; ov.lineWidth = 3;
  ov.beginPath(); ov.roundRect(210, 300, 660, 34, 8); ov.fill(); ov.stroke();
  ov.font = '400 25px NotoSansMono'; ov.textAlign = 'center'; ov.textBaseline = 'middle';
  ov.fillStyle = PAL.ink;
  ov.fillText('Sources: Computer History Museum · Pioneer', 540, 318);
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
const ALL = () => [hookDisc.g, hookVinyl.g, disc1.g, cd1.g, jawsCard.g, edgeDisc.g,
  pickup, beam, tvSharp.g, tvFuzzy.g, menu.g, disc3.g, player4.g, disc4.g, tag4.g,
  clock5.g, person5.g, disc5.g, discQ.g, cassQ.g, disc8.g, dvd8.g, cal8.g];
function hideAll() { ALL().forEach(o => { o.visible = false; }); }
function hookFrame(t, mode, p) {
  hookDisc.g.visible = true; hookVinyl.g.visible = true;
  hookVinyl.g.position.set(40, -30 + bob(t + .5) * 1.0, -16);
  hookVinyl.g.rotation.y = -.16 + bob(t) * .02;
  hookVinyl.g.scale.setScalar(.98);
  hookVinyl.spin.rotation.z = -t * Math.PI * 2 / 7.5;
  hookDisc.g.position.set(-36, -26 + bob(t) * 1.1, 8);
  hookDisc.g.rotation.y = Math.sin(Math.PI * t) * .38;
  hookDisc.g.rotation.x = .04;
  hookDisc.g.scale.setScalar(1.02);
  hookDisc.spin.rotation.z = t * Math.PI * 2 / 6;
  cam(-.05, .10, 620, -20);
  const hookText = hp => {
    headline('YOU FLIPPED', 438, 128, hp);
    headline('THE MOVIE', 572, 128, hp);
    headline('HALFWAY', 692, 128, hp);
  };
  if (mode === 'hook') { hookText(1); flipArrow(300, 1010, 150, 1); }
  else {
    const out = E(seg(p, 0, .55));
    ov.save(); ov.translate(0, -out * 840);
    headline('FORGOTTEN TECH,', 438, 112, 1);
    headline('TWICE A DAY', 572, 128, 1);
    slip('FOLLOW SILICON SAGAS', 540, 712, 50, 1, -.03);
    ov.restore();
    const hp = seg(p, .35, 1);
    if (hp > 0) { hookText(hp); flipArrow(300, 1010, 150, hp); }
  }
}
function cardAtTime(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c) i = j; }); return i; }
function stage(t, idx, lt) {
  hideAll();
  if (idx === 0) {
    hookFrame(t, 'hook', 1);
    label('12 INCHES · LIKE A RECORD', 540, 1246, seg(lt, 1.2, 1.65), 'center', PAL.ink, 30);
  } else if (idx === 1) {
    disc1.g.visible = true; cd1.g.visible = true; jawsCard.g.visible = true;
    const p = E(seg(lt, .15, 1.2));
    disc1.g.position.set(lerp(-8, -42, p), -14 + bob(t) * .9, 6);
    disc1.g.rotation.y = .14; disc1.spin.rotation.z = t * Math.PI * 2 / 5;
    const cp = E(seg(lt, 1.5, 2.2));
    cd1.g.visible = cp > 0;
    cd1.g.position.set(lerp(96, 44, cp), -6 + bob(t + .5) * .9, 2);
    cd1.g.rotation.y = -.14; cd1.spin.rotation.z = -t * Math.PI * 2 / 4;
    const jp = E(seg(lt, 2.5, 3.2));
    jawsCard.g.visible = jp > 0;
    jawsCard.g.position.set(10, lerp(-96, -42, jp), 12);
    jawsCard.g.rotation.z = -.03;
    cam(-.04, .11, 640, -20);
    headline('ARRIVED IN 1978', 452, 104, seg(lt, .05, .45));
    slip('FOUR YEARS BEFORE THE CD', 540, 606, 42, seg(lt, .5, .95), -.02);
    label('LASERDISC', 262, 742, seg(lt, 1.1, 1.55));
    label('CD · 1982', 820, 742, seg(lt, 2.0, 2.45));
    label('FIRST TITLE IN NORTH AMERICA', 540, 1246, seg(lt, 3.3, 3.75), 'center', PAL.ink, 28);
  } else if (idx === 2) {
    edgeDisc.g.visible = true; pickup.visible = true; beam.visible = true;
    tvSharp.g.visible = true; tvFuzzy.g.visible = true;
    edgeDisc.g.position.set(-34, -8 + bob(t) * .7, 0);
    edgeDisc.g.rotation.x = 1.25; edgeDisc.g.rotation.y = .1;
    edgeDisc.spin.rotation.z = t * Math.PI * 2 / 3;
    pickup.position.set(-34, -52, 8);
    beam.position.set(-34, -30, 8);
    beam.scale.y = .9 + bob(t * 2) * .12;
    tvSharp.g.position.set(42, -13 + bob(t + .4) * .8, 4);
    tvSharp.g.rotation.y = -.12; tvSharp.g.scale.setScalar(.74);
    tvFuzzy.g.position.set(42, -58 + bob(t + .9) * .8, 8);
    tvFuzzy.g.rotation.y = -.12; tvFuzzy.g.scale.setScalar(.74);
    cam(-.04, .11, 640, -20);
    headline('READ BY LASER', 452, 122, seg(lt, .05, .45));
    slip('NOTHING TOUCHED THE DISC', 540, 606, 42, seg(lt, .5, .95), -.02);
    label('LASER', 262, 742, seg(lt, 1.0, 1.45));
    leader(262, 768, 268, 880, seg(lt, 1.0, 1.45), PAL.accent);
    label('SHARP · 425 LINES', 800, 742, seg(lt, 1.7, 2.15), 'center', PAL.ink, 28);
    label('VHS · 240 LINES', 800, 1246, seg(lt, 2.5, 2.95), 'center', PAL.grey, 28);
  } else if (idx === 3) {
    menu.g.visible = true; disc3.g.visible = true;
    menu.g.position.set(-40, -19 + bob(t) * .7, 4);
    menu.g.rotation.y = .12;
    const jump = [0, 3, 1, 5, 2, 4][Math.min(5, Math.floor(lt / .42))];
    menuRows.forEach((r, i) => setCol(r, i === jump ? PAL.power : PAL.neutral, 1));
    disc3.g.position.set(42, -12 + bob(t + .5) * .9, 2);
    disc3.g.rotation.y = -.18 + Math.sin(Math.PI * t) * .2;
    disc3.spin.rotation.z = t * Math.PI * 2 / 4;
    cam(-.04, .11, 640, -20);
    headline('JUMP TO A SCENE', 452, 110, seg(lt, .05, .45));
    slip('STRAIGHT THERE', 540, 606, 48, seg(lt, .5, .95), -.02);
    label('CHAPTERS', 276, 1246, seg(lt, .9, 1.35));
    label('REWIND', 720, 1140, seg(lt, 1.5, 1.9), 'center', PAL.ink, 30);
    crossOut(720, 1140, 190, 56, seg(lt, 1.75, 2.1));
    label('FAST-FORWARD', 800, 1222, seg(lt, 1.9, 2.3), 'center', PAL.ink, 30);
    crossOut(800, 1222, 300, 56, seg(lt, 2.15, 2.5));
  } else if (idx === 4) {
    player4.g.visible = true; disc4.g.visible = true; tag4.g.visible = true;
    const p = E(seg(lt, .15, 1.0));
    player4.g.position.set(lerp(0, -14, p), -44 + bob(t) * .7, 6);
    player4.g.rotation.y = .08;
    disc4.g.position.set(-14, lerp(-6, -22, E(seg(lt, .7, 1.6))), -4);
    disc4.g.rotation.y = .1; disc4.spin.rotation.z = t * Math.PI * 2 / 5;
    const tp = E(seg(lt, 1.7, 2.3));
    tag4.g.visible = tp > 0;
    tag4.g.position.set(lerp(96, 48, tp), -18 + bob(t + .6) * .8, 12);
    tag4.g.rotation.z = .06;
    cam(-.04, .11, 640, -20);
    headline('IT COULD NOT', 438, 122, seg(lt, .05, .4));
    headline('RECORD TV', 572, 128, seg(lt, .2, .55));
    slip('PLAYBACK ONLY', 540, 712, 48, seg(lt, .6, 1.05), -.02);
    stamp('NO RECORD', 300, 955, seg(lt, 1.25, 1.6));
    label('PLAYERS: HUNDREDS OF DOLLARS', 540, 1246, seg(lt, 2.2, 2.65), 'center', PAL.ink, 28);
  } else if (idx === 5) {
    clock5.g.visible = true; person5.g.visible = true; disc5.g.visible = true;
    clock5.g.position.set(-44, -24 + bob(t) * .7, 2);
    clock5.g.rotation.y = .12;
    const sweep = E(seg(lt, .4, 2.6));
    clock5.min.rotation.z = -sweep * Math.PI * 2;
    clock5.hour.rotation.z = -sweep * Math.PI / 6;
    person5.g.position.set(34, -34 + bob(t + .4) * .6, 6);
    person5.g.scale.setScalar(.92);
    const flip = E(seg(lt, 1.9, 2.9));
    person5.arm.rotation.z = lerp(.25, 2.5, flip);
    person5.armL.rotation.z = lerp(-.25, -2.2, flip);
    disc5.g.position.set(lerp(62, 62, flip), lerp(-52, 2, flip), 14);
    disc5.g.rotation.y = flip * Math.PI;
    disc5.spin.rotation.z = t * Math.PI * 2 / 6;
    cam(-.04, .11, 640, -20);
    headline('ABOUT AN HOUR', 452, 122, seg(lt, .05, .45));
    slip('A SIDE, THEN FLIP IT', 540, 606, 46, seg(lt, .5, .95), -.02);
    label('60 MINUTES A SIDE', 276, 1246, seg(lt, 1.2, 1.65), 'center', PAL.ink, 28);
    label('GET UP · FLIP', 780, 1246, seg(lt, 2.6, 3.05), 'center', PAL.accent, 30);
  } else if (idx === 6) {
    discQ.g.visible = true; cassQ.g.visible = true;
    discQ.g.position.set(-42, -26 + bob(t) * 1.0, 4);
    discQ.g.rotation.y = .16 + Math.sin(Math.PI * t) * .25;
    discQ.spin.rotation.z = t * Math.PI * 2 / 5;
    cassQ.g.position.set(42, -28 - bob(t) * 1.0, 6);
    cassQ.g.rotation.y = -.14;
    cassQ.reels.forEach((r, i) => { r.rotation.z = (i ? -1 : 1) * t * Math.PI * 2 / 2.5; });
    cam(0, .11, 640, -20);
    headline('LASERDISC', 438, 128, seg(lt, .02, .3));
    headline('OR', 572, 92, seg(lt, .14, .42));
    headline('VHS?', 692, 128, seg(lt, .26, .54));
    label('SHARPER PICTURE', 276, 1246, seg(lt, .5, .9), 'center', PAL.ink, 28);
    label('COULD RECORD', 804, 1246, seg(lt, .62, 1.02), 'center', PAL.ink, 28);
  } else if (idx === 7) {
    disc8.g.visible = true; dvd8.g.visible = true; cal8.g.visible = true;
    disc8.g.position.set(-44, -24 + bob(t) * .8, -8);
    disc8.g.rotation.y = .18; disc8.spin.rotation.z = t * Math.PI * 2 / 6;
    const p = E(seg(lt, .4, 1.4));
    dvd8.g.position.set(lerp(-44, 6, p), lerp(-24, -34, p) + bob(t + .5) * .9, 14);
    dvd8.g.rotation.y = -.14 + Math.sin(Math.PI * t) * .18;
    dvd8.spin.rotation.z = -t * Math.PI * 2 / 4;
    const cp = E(seg(lt, 1.9, 2.6));
    cal8.g.visible = cp > 0;
    cal8.g.position.set(lerp(96, 48, cp), -26 + bob(t + .9) * .7, 4);
    cal8.g.rotation.y = -.12;
    cam(-.04, .11, 640, -20);
    headline('DVD WENT SMALLER', 452, 104, seg(lt, .05, .45));
    slip('SAME TRICKS, SMALL DISC', 540, 606, 42, seg(lt, .5, .95), -.02);
    label('LASERDISC', 250, 742, seg(lt, 1.0, 1.45));
    label('DVD', 600, 1246, seg(lt, 1.5, 1.95));
    label('PLAYERS UNTIL 2009', 800, 742, seg(lt, 2.6, 3.05), 'center', PAL.ink, 27);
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
  [1.0, 2.0].forEach((x, i) => add(x, 'whoosh', { g: .55, n: i }));
  add(2.8, 'ding', { g: .55 });
  [4.3, 5.0, 5.7].forEach((x, i) => add(x, 'tok', { g: .65, n: i }));
  add(6.4, 'land', { g: .7 }); add(7.2, 'ding', { g: .55 });
  add(8.6, 'chirp', { g: .6 });
  for (let k = 0; k < 5; k++) add(9.2 + k * .3, 'tick', { g: .5, n: k });
  add(10.9, 'ding', { g: .6 });
  [12.2, 12.62, 13.04, 13.46, 13.88].forEach((x, i) => add(x, 'pop', { g: .6, n: i + 2 }));
  add(15.2, 'whoosh', { g: .55 }); add(15.9, 'stamp', { g: .8 });
  add(16.5, 'land', { g: .65 }); add(17.0, 'ding', { g: .55 });
  for (let k = 0; k < 6; k++) add(18.0 + k * .36, 'tick', { g: .55, n: k });
  add(20.2, 'whoosh', { g: .65 }); add(20.7, 'land', { g: .7 });
  add(21.55, 'ding', { g: .7 });
  [21.9, 22.4].forEach((x, i) => add(x, 'tok', { g: .55, n: i }));
  add(24.0, 'pop', { g: .65, n: 4 }); add(24.8, 'whoosh', { g: .55 });
  add(25.8, 'land', { g: .65 }); add(26.6, 'chime', { g: .6 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
