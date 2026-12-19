// The Razr — Silicon Sagas Reel 17. Color-Coded Mechanism (precise-mechanism),
// portrait 1080x1920, 30 s. Native engine: three.js soft-cel shader + own-colour
// outline pass (engine/outline.js, copied from the style demo), pale ground,
// one colour per subsystem (yellow battery, green board, violet display/keypad,
// red-orange accent), labels with leaders, explode by system, dye by system.
// Story: 13.9 mm closed -> unveiled Chicago 27 July 2004 -> same insides as
// the V600, new skin -> aluminium / glass / one-wafer keypad -> 50 million
// shipped by July 2006 -> No.1 in the US 2005-2007 -> 130 million+, name
// returns 2019 as a foldable -> loop home to the closed phone.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, lerp, seg, E } from './ease.js';
import { makeOutline } from './engine/outline.js';
export const W = 1080, H = 1920, DUR = 30;
const HOME = 28.0;
const CARDS = [0, 3.25, 7.05, 12.25, 16.95, 20.45, 23.45, HOME];
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 3.25, text: 'Closed, it was just 13.9 millimetres thick.' },
  { id: 'v2', t: 3.45, end: 7.05, text: 'Motorola unveiled the Razr V3 in July 2004.' },
  { id: 'v3', t: 7.25, end: 12.25, text: 'Inside, it was almost the same phone as the V600. The design was the difference.' },
  { id: 'v4', t: 12.45, end: 16.95, text: 'Aluminium body, a glass outer screen, and a keypad from one metal wafer.' },
  { id: 'v5', t: 17.15, end: 20.45, text: 'By July 2006, 50 million had shipped.' },
  { id: 'v6', t: 20.65, end: 23.45, text: "America's most popular phone for three straight years." },
  { id: 'v7', t: 23.65, end: HOME, text: 'Over 130 million sold, before the name returned as a foldable.' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));

const PAL = { paper: '#F3F0EA', plate: '#EAE4D6', neutral: '#DDD8CF', shell: '#C9CDD2',
  ink: '#25282D', grey: '#7A756D', power: '#E6B94F', trans: '#79B09F', reg: '#8A97D4',
  accent: '#E8472A', glass: '#33424F', screen: '#BFD9E8', white: '#FAF8F3' };
THREE.ColorManagement.enabled = false;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.setClearColor(new THREE.Color(PAL.paper), 1);
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, W / H, 10, 3000);
const LIGHT = new THREE.Vector3(-0.55, 1.0, 0.45).normalize();
const lightView = { value: new THREE.Vector3() };
const celVS = `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const celFS = `uniform vec3 col; uniform vec3 Ld; varying vec3 vN;
  void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
    float d = dot(n, Ld);
    float lit = smoothstep(0.02, 0.30, d);
    float deep = smoothstep(-0.55, -0.05, d);
    vec3 shade = col * vec3(.80, .80, .86) * mix(.90, 1., deep);
    vec3 c = mix(shade, col, lit);
    c = mix(c, min(col * 1.04 + .015, vec3(1.)), smoothstep(.85, .97, d) * .6);
    gl_FragColor = vec4(c, 1.); }`;
const parts = [];
function mat(hex) {
  return new THREE.ShaderMaterial({ uniforms: { col: { value: new THREE.Color(hex) }, Ld: lightView },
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
const cylX = (r, len) => { const g = new THREE.CylinderGeometry(r, r, len, 40); g.rotateZ(Math.PI / 2); return g; };

// ---- anatomy plate + contact shadow (layer 1: never outlined) ----
const plate = new THREE.Mesh(rbox(168, 272, 4, 6), new THREE.MeshBasicMaterial({ color: 0xEAE4D6 }));
plate.position.set(0, -16, -78); plate.layers.set(1); scene.add(plate);
const shadow = new THREE.Mesh(new THREE.CircleGeometry(52, 48),
  new THREE.MeshBasicMaterial({ color: 0xD9D2C2 }));
shadow.scale.set(1.1, .3, 1); shadow.position.set(6, -112, -72); shadow.layers.set(1);
scene.add(shadow);

// ---- hero phone: hinge at origin, lower half below, flap rotates about X ----
const hero = new THREE.Group(); scene.add(hero);
const lower = new THREE.Group(); hero.add(lower);
add(lower, rbox(53, 92, 6.2, 3), PAL.shell, 0, -47, 0);                    // aluminium lower shell
add(lower, rbox(45, 66, 1.2, 2), PAL.reg, 0, -52, 3.4);                   // keypad wafer (violet system)
const keys = [];
for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++)
  keys.push(add(lower, rbox(11.5, 7.5, 1.1, 1.5), PAL.white, -14 + c * 14, -66 + r * 10.5, 4.3));
const nav = add(lower, new THREE.CylinderGeometry(8.5, 8.5, 1.4, 40).rotateX(Math.PI / 2), PAL.white, 0, -24, 4.2);
add(lower, new THREE.CylinderGeometry(3.4, 3.4, 1.8, 32).rotateX(Math.PI / 2), PAL.accent, 0, -24, 4.4);
add(lower, rbox(30, 5, 1, 2), PAL.neutral, 0, -88, 3.4);                  // chin
const hinge = add(hero, cylX(4.6, 46), PAL.reg, 0, 0, 3.4);             // hinge barrel (accent)
const flap = new THREE.Group(); flap.position.set(0, 0, 6.9); hero.add(flap);
add(flap, rbox(53, 92, 6.2, 3), PAL.shell, 0, 47, 0);                      // aluminium flap shell
add(flap, rbox(38, 56, 1.2, 2), PAL.screen, 0, 52, 3.4);                  // inner display (violet family tint)
for (let i = 0; i < 4; i++) add(flap, rbox(30 - i * 4, 3.4, .8, 1.5), PAL.reg, -2 + i * 2, 68 - i * 9, 4.1);
add(flap, rbox(34, 30, 1.2, 2), PAL.glass, 0, 58, -3.4);                   // outer glass screen
add(flap, rbox(24, 4, .8, 1.5), PAL.screen, 0, 64, -4.1);
add(flap, new THREE.CylinderGeometry(4.2, 4.2, 1.2, 32).rotateX(Math.PI / 2), PAL.ink, 0, 30, -3.6); // camera eye
add(flap, rbox(20, 3.2, .8, 1.5), PAL.neutral, 0, 18, -3.5);              // logo bar (no brand mark)

// ---- exploded internals (card 2): shells, board, battery, display, wafer ----
const boom = new THREE.Group(); scene.add(boom);
const layers = [];
function layer(geo, hex, y, z, tilt) {
  const g = new THREE.Group(); g.position.set(0, y, z); g.rotation.x = tilt;
  const m = add(g, geo, hex); boom.add(g);
  layers.push({ g, m, z, tilt }); return g;
}
const LshellB = layer(rbox(53, 92, 3, 2), PAL.shell, 0, -52, -.10);
const Lbatt   = layer(rbox(40, 58, 4, 2), PAL.neutral, -8, -26, -.05);
const Lboard  = layer(rbox(46, 84, 2.4, 2), PAL.neutral, 0, 0, 0);
for (let i = 0; i < 6; i++)
  add(Lboard, rbox(10 + (i % 3) * 5, 9, 1.6, 1), PAL.ink, -14 + (i % 3) * 14, 26 - ((i / 3) | 0) * 30, 2);
add(Lboard, cylX(4.2, 42), PAL.reg, 0, 46, 0);
const Lwafer  = layer(rbox(45, 66, 1.6, 2), PAL.neutral, -6, 26, .05);
for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++)
  add(Lwafer, rbox(11.5, 7.5, 1, 1.5), PAL.white, -14 + c * 14, -14 + r * 10.5, 1.2);
const Ldisp   = layer(rbox(40, 58, 2.4, 2), PAL.neutral, 10, 52, .10);
const LshellT = layer(rbox(53, 92, 3, 2), PAL.shell, 0, 78, .14);
add(LshellT, rbox(34, 30, 1.2, 2), PAL.glass, 0, 12, 2);

// ---- sales grid (card 4): mini closed phones stamp in ----
const grid = new THREE.Group(); scene.add(grid);
const minis = [];
for (let i = 0; i < 20; i++) {
  const g = new THREE.Group();
  const x = -78 + (i % 5) * 39, y = 62 - ((i / 5) | 0) * 44;
  g.position.set(x, y, 0); g.rotation.z = ((i * 37) % 5 - 2) * .02;
  add(g, rbox(27, 38, 4, 2), i % 4 === 3 ? PAL.reg : PAL.shell);
  add(g, rbox(17, 15, 1, 1), PAL.glass, 0, 6, 2.4);
  add(g, rbox(12, 2.4, .8, 1), PAL.screen, 0, 8, 3);
  grid.add(g); minis.push(g);
}
// ---- foldable (card 6): tall slab that bends open ----
const fold = new THREE.Group(); scene.add(fold);
const foldA = new THREE.Group(); fold.add(foldA);
add(foldA, rbox(46, 150, 4.5, 3), PAL.reg, 0, 0, 0);
add(foldA, rbox(38, 138, 1, 2), PAL.screen, 0, 0, 2.6);
const foldB = new THREE.Group(); foldB.position.set(23, 0, 0); fold.add(foldB);
add(foldB, rbox(46, 150, 4.5, 3), PAL.reg, 23, 0, 0);
add(foldB, rbox(38, 138, 1, 2), PAL.screen, 23, 0, 2.6);

const outline = makeOutline(renderer, scene, camera, W, H, PAL, parts);
const ov = document.getElementById('ov').getContext('2d');

// ---- overlay: headlines, labels, caption slip, source strip ----
function headline(str, y, size, p, col = PAL.ink) {
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6);
  ov.font = `650 ${size}px Archivo`; ov.textAlign = 'center'; ov.textBaseline = 'middle';
  ov.fillStyle = col;
  ov.fillText(str, 540, y + (1 - E(p)) * 34);
  ov.restore();
}
function label(str, x, y, p, align = 'center', col = PAL.ink, size = 30) {
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6);
  ov.font = `400 ${size}px NotoSansMono`; ov.textAlign = align; ov.textBaseline = 'middle';
  ov.fillStyle = col; ov.fillText(str, x, y); ov.restore();
}
function leader(x1, y1, x2, y2, p) {
  if (p <= 0) return;
  ov.save(); ov.strokeStyle = PAL.ink; ov.lineWidth = 2.5; ov.globalAlpha = clamp(p * 1.6);
  ov.beginPath(); ov.moveTo(x1, y1);
  ov.lineTo(lerp(x1, x2, E(p)), lerp(y1, y2, E(p))); ov.stroke();
  ov.fillStyle = PAL.accent; ov.beginPath(); ov.arc(x1, y1, 6, 0, 7); ov.fill();
  ov.restore();
}
function chip(str, x, y, p, hot) {
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6);
  ov.font = '650 52px Archivo';
  const w = ov.measureText(str).width + 64, h = 92;
  ov.fillStyle = hot ? PAL.accent : PAL.white;
  ov.strokeStyle = PAL.ink; ov.lineWidth = 3;
  ov.beginPath(); ov.roundRect(x - w / 2, y - h / 2, w, h, 16); ov.fill(); ov.stroke();
  ov.fillStyle = hot ? PAL.white : PAL.ink; ov.textAlign = 'center'; ov.textBaseline = 'middle';
  ov.fillText(str, x, y + 2); ov.restore();
}
function drawCue(t) {
  ov.fillStyle = PAL.white; ov.strokeStyle = PAL.ink; ov.lineWidth = 3;
  ov.beginPath(); ov.roundRect(150, 296, 780, 38, 8); ov.fill(); ov.stroke();
  ov.font = '400 25px NotoSansMono'; ov.textAlign = 'center'; ov.textBaseline = 'middle';
  ov.fillStyle = PAL.ink;
  ov.fillText('Sources: Motorola figures · phone histories', 540, 316);
  const cue = CUES.find(c => t >= c.t - .05 && t < c.end);
  ov.fillStyle = PAL.accent; ov.beginPath(); ov.roundRect(50, 1286, 980, 142, 14); ov.fill();
  ov.fillStyle = PAL.white; ov.strokeStyle = PAL.ink; ov.lineWidth = 3;
  ov.beginPath(); ov.roundRect(36, 1272, 980, 142, 14); ov.fill(); ov.stroke();
  if (!cue) return;
  const words = cue.text.split(' '), times = WORDS[cue.id] || words.map((_, i) => i * .3);
  ov.font = '650 43px Archivo'; ov.textAlign = 'left';
  const lines = []; let cur = [];
  for (const w of words) {
    if (ov.measureText([...cur, w].join(' ')).width > 900 && cur.length) { lines.push(cur); cur = [w]; }
    else cur.push(w);
  }
  if (cur.length) lines.push(cur);
  let idx = 0; ov.fillStyle = PAL.ink;
  lines.forEach((lineWords, li) => {
    let x = 78; const y = lines.length === 1 ? 1344 : 1316 + li * 56;
    for (const w of lineWords) {
      if (t >= cue.t + (times[idx] ?? idx * .3)) ov.fillText(w, x, y);
      x += ov.measureText(w + ' ').width; idx++;
    }
  });
}

// ---- camera + staging per card ----
const bob = t => Math.sin(Math.PI * t);
function cam(az, el, dist, ty = -14) {
  camera.position.set(Math.sin(az) * Math.cos(el) * dist, ty + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
  camera.lookAt(0, ty, 0);
  lightView.value.copy(LIGHT).transformDirection(camera.matrixWorldInverse);
}
function dye(mesh, hex, p) { mesh.material.uniforms.col.value.copy(mesh.userData.base).lerp(new THREE.Color(hex), p); }
function cardAtTime(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c) i = j; }); return i; }

function stage(t, idx, lt) {
  hero.visible = boom.visible = grid.visible = fold.visible = false;
  if (idx !== 3) keys.forEach(k => dye(k, PAL.white, 0));
  hero.scale.set(1,1,1); fold.scale.set(.62,.62,.62); grid.scale.set(.68,.68,.68);
  hero.rotation.set(0, 0, 0); hero.position.set(0, 0, 0);
  const open = -.30;                                   // flap open, tilted back
  if (idx === 0 || idx === 7) {                        // hook / loop home: closed, measured
    const p = idx === 0 ? seg(lt, 0, 1.6) : 1 - seg(lt, .35, 1.95);
    hero.visible = true;
    flap.rotation.x = Math.PI;
    hero.rotation.y = lerp(-.62, -.34, E(p)) + bob(t) * .012;
    hero.rotation.z = -.04;
    hero.scale.set(.92,.92,.92);
    hero.position.y = 22 + bob(t) * 1.6;
    cam(lerp(-.30, -.16, E(p)), .16, lerp(580, 545, E(p)), -34);
    headline('13.9 MM', 452, 168, seg(p, .05, .5));
    label('THICK,', 120, 740, seg(p, .3, .65), 'left', PAL.grey, 30);
    label('CLOSED', 120, 784, seg(p, .35, .7), 'left', PAL.ink, 30);
    // dimension bracket on the phone's right edge
    const bp = seg(p, .45, .85);
    if (bp > 0) {
      ov.save(); ov.strokeStyle = PAL.accent; ov.lineWidth = 5; ov.globalAlpha = bp;
      const x = 838, y0 = 730, y1 = 730 + 150 * E(bp);
      ov.beginPath(); ov.moveTo(x, y0); ov.lineTo(x, y1);
      ov.moveTo(x - 26, y0); ov.lineTo(x + 26, y0);
      ov.moveTo(x - 26, y1); ov.lineTo(x + 26, y1); ov.stroke(); ov.restore();
      label('HALF AS THICK AS', 1010, 942, seg(p, .6, .9), 'right', PAL.ink, 27);
      label('MOST CLAMSHELLS THEN', 1010, 984, seg(p, .65, .95), 'right', PAL.grey, 27);
    }
    label('FIG. 1 · CLOSED', 120, 1180, seg(p, .2, .5), 'left', PAL.grey, 24);
  } else if (idx === 1) {                              // unveiled: flip open
    hero.visible = true;
    const p = E(seg(lt, .55, 1.75));
    flap.rotation.x = lerp(Math.PI, open, p);
    hero.rotation.y = lerp(-.34, -.18, p) + bob(t) * .01;
    hero.scale.set(lerp(.92,.85,p),lerp(.92,.85,p),lerp(.92,.85,p));
    hero.position.y = lerp(22, 14, p) + bob(t) * 1.4;
    cam(lerp(-.16, -.08, seg(lt, 0, 3.8)), .14, lerp(545, 1000, p), lerp(-34, -10, p));
    headline('RAZR V3', 452, 168, seg(lt, .1, .55));
    label('CHICAGO · 27 JULY 2004', 540, 556, seg(lt, .45, .85), 'center', PAL.grey, 30);
    label('DESIGNER:', 120, 1128, seg(lt, 2.1, 2.6), 'left', PAL.grey, 26);
    label('CHRIS ARNHOLT', 120, 1168, seg(lt, 2.2, 2.7), 'left', PAL.ink, 26);
    label('FIG. 2 · UNVEILED', 120, 1212, seg(lt, .2, .5), 'left', PAL.grey, 24);
  } else if (idx === 2) {                              // explode by system, dye
    boom.visible = true;
    const p = E(seg(lt, .15, 1.5));
    const spread = [.25, .55, 0, .55, .8, 1];
    layers.forEach((L, i) => {
      L.g.position.z = L.z * lerp(.15, .55, p);
      L.g.position.x = (i - 2.5) * 23 * p;
      L.g.rotation.x = L.tilt * p;
      L.g.rotation.y = -.18 * p;
      L.g.position.y = (L.g === Lbatt ? -8 : L.g === Lwafer ? -6 : L.g === Ldisp ? 10 : 0) + (i - 2.5) * 5 * p;
    });
    boom.rotation.y = lerp(-.62, -.48, seg(lt, 0, 5.2)) + bob(t) * .008;
    boom.scale.set(.94,.94,.94);
    boom.position.y = 6 + bob(t) * 1.2;
    dye(Lbatt.children[0], PAL.power, E(seg(lt, 1.7, 2.5)));
    dye(Lboard.children[0], PAL.trans, E(seg(lt, 2.3, 3.1)));
    dye(Lwafer.children[0], PAL.reg, E(seg(lt, 2.9, 3.7)));
    dye(Ldisp.children[0], PAL.reg, E(seg(lt, 3.4, 4.2)));
    cam(-.10, .18, 900, -8);
    headline('SAME INSIDES', 452, 132, seg(lt, .1, .55));
    label('ALMOST THE V600, INSIDE', 540, 548, seg(lt, .5, .9), 'center', PAL.grey, 30);
    [['BATTERY', PAL.power, 250], ['BOARD', PAL.trans, 540], ['KEYPAD', PAL.reg, 830]].forEach(([txt, col, x], i) => {
      const kp = seg(lt, 2.6 + i * .5, 3.0 + i * .5);
      if (kp > 0) { ov.save(); ov.globalAlpha = clamp(kp * 1.6); ov.fillStyle = col;
        ov.beginPath(); ov.arc(x - 92, 1148, 13, 0, 7); ov.fill(); ov.restore();
        label(txt, x - 64, 1150, kp, 'left', PAL.ink, 28); }
    });
    label('NEW SKIN OUTSIDE', 540, 1212, seg(lt, 4.3, 4.8), 'center', PAL.accent, 32);
  } else if (idx === 3) {                              // materials: keypad wafer macro
    hero.visible = true;
    flap.rotation.x = open;
    const p = E(seg(lt, 0, 1.2));
    hero.rotation.y = lerp(-.18, .10, p) + bob(t) * .008;
    hero.rotation.x = lerp(0, -.16, p);
    hero.scale.set(.84,.84,.84);
    hero.position.set(lerp(0, -4, p), lerp(14, 8, p) + bob(t) * 1.2, 0);
    cam(.06, .10, lerp(1000, 940, p), -12);
    headline('ONE METAL WAFER', 452, 96, seg(lt, .1, .55));
    label('THE KEYPAD, CUT FROM A SINGLE SHEET', 540, 548, seg(lt, .5, .9), 'center', PAL.grey, 28);
    keys.forEach((k, i) => dye(k, PAL.accent, E(seg(lt, 1.5 + i * .14, 1.75 + i * .14)) *
      (1 - E(seg(lt, 3.6 + i * .05, 3.85 + i * .05)))));
    leader(625, 730, 825, 730, seg(lt, 2.6, 3.1)); label('SCREEN', 835, 730, seg(lt, 2.8, 3.2), 'left', PAL.ink, 28);
    leader(430, 1090, 245, 1090, seg(lt, 3.2, 3.7)); label('ALUMINIUM', 235, 1090, seg(lt, 3.4, 3.8), 'right', PAL.ink, 28);
  } else if (idx === 4) {                              // 50 million stamp in
    grid.visible = true;
    const cp = E(seg(lt, .4, 2.6));
    const n = Math.round(50000000 * cp);
    headline(n.toLocaleString('en-GB'), 452, 150, seg(lt, .05, .45));
    label('SHIPPED BY JULY 2006', 540, 556, seg(lt, .4, .8), 'center', PAL.grey, 30);
    minis.forEach((g, i) => {
      const p = E(seg(lt, .35 + i * i * .005, .65 + i * i * .005));
      g.visible = p > 0;
      const s = 1.25 - .25 * p; g.scale.set(s, s, s);
      g.position.z = (1 - p) * 60;
    });
    grid.rotation.y = -.12 + bob(t) * .01;
    grid.position.y = 16;
    cam(-.05, .12, 720, -10);
    label('50 MILLION IN UNDER TWO YEARS', 540, 1212, seg(lt, 2.7, 3.1), 'center', PAL.grey, 27);
  } else if (idx === 5) {                              // No.1 three years
    hero.visible = true;
    flap.rotation.x = open;
    hero.rotation.y = lerp(-.30, .22, E(seg(lt, 0, 3.0))) + bob(t) * .01;
    hero.scale.set(.85,.85,.85);
    hero.position.y = 14 + bob(t) * 1.5;
    cam(0, .13, 1000, -8);
    headline('No.1 IN THE US', 452, 140, seg(lt, .1, .55));
    label('MOST POPULAR PHONE', 540, 548, seg(lt, .45, .85), 'center', PAL.grey, 30);
    ['2005', '2006', '2007'].forEach((y, i) =>
      chip(y, 270 + i * 270, 1172, seg(lt, .8 + i * .65, 1.15 + i * .65), lt > 1.15 + i * .65));
  } else if (idx === 6) {                              // 130M, foldable returns
    hero.visible = true; fold.visible = true;
    const p = E(seg(lt, 1.9, 3.3));
    flap.rotation.x = lerp(open, Math.PI, E(seg(lt, .2, 1.1)));       // snap shut
    hero.rotation.y = lerp(.22, -.34, E(seg(lt, .2, 1.4)));
    hero.scale.set(.92,.92,.92);
    hero.position.set(lerp(0, -56, p), lerp(18, 24, p) + bob(t) * 1.3, 0);
    fold.visible = p > .02;
    fold.position.set(lerp(170, 52, p), 2 + bob(t) * 1.3, -10);
    fold.rotation.y = lerp(-.5, -.28, p);
    foldB.rotation.y = lerp(-2.85, -.55, E(seg(lt, 2.5, 3.9)));       // foldable opens
    cam(-.06, .14, lerp(940, 720, p), -20);
    headline('130 MILLION+', 452, 150, seg(lt, .1, .55));
    label('SOLD IN ALL', 540, 556, seg(lt, .45, .85), 'center', PAL.grey, 30);
    label('2019 · THE NAME RETURNS', 540, 1212, seg(lt, 3.2, 3.7), 'center', PAL.accent, 32);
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
  CARDS.slice(1).forEach(c => add(c, 'thud', { g: .8 }));
  add(1.15, 'pop', { g: .7, n: 2 }); add(1.7, 'ding', { g: .6 });            // bracket lands
  add(3.85, 'whoosh', { g: .7 }); add(5.0, 'land', { g: .8 });              // flip open, hinge stop
  add(5.6, 'pop', { g: .6, n: 4 });
  [7.35, 7.6, 7.85, 8.1, 8.35].forEach((x, i) => add(x, 'tok', { g: .6, n: i })); // layers apart
  [9.1, 9.7, 10.3, 10.9].forEach((x, i) => add(x, 'ding', { g: .45, n: i }));    // dye notes
  add(11.6, 'pop', { g: .7, n: 5 });
  for (let i = 0; i < 12; i += 2) add(13.85 + i * .14, 'tick', { g: .5, n: i });  // keys light
  add(15.0, 'pop', { g: .6, n: 3 }); add(15.6, 'pop', { g: .6, n: 6 });
  for (let k = 0; k < 20; k += 2) add(17.35 + k * k * .005, 'tick', { g: .5, n: k }); // grid stamps
  add(19.9, 'ding', { g: .7 });
  [21.6, 22.25, 22.9].forEach((x, i) => add(x, 'land', { g: .7, n: i }));    // year chips
  add(24.1, 'land', { g: .95 });                                             // snap shut
  add(25.6, 'whoosh', { g: .6 }); add(27.2, 'chime', { g: .7 });             // foldable opens
  add(29.3, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
