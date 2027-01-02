// The MiniDisc - Silicon Sagas Reel 46. Precise-mechanism (signature
// format), portrait 1080x1920, 30 s. Native engine: three.js soft-cel
// shader + own-colour outline pass (engine/outline.js, copied via Reel 43
// precise-mechanism; Rule 2, no downgrade; core/ and styles/ untouched).
// Score/mix/headline/caption pipeline follows Reel 43/45. Bright off-white
// paper, never dark. Generic stylised MiniDisc disc-in-caddy and player
// artwork only, no Sony logo artwork or trade dress copied, never a real
// photo. Signature: hook claim big Anton frame 1, disc large and in motion
// (disc spins, shutter slides, waveform bars drop away on a 2.5 s loop),
// either/or question spoken + shown 21.15 s before the payoff, end card
// 27.90-30.0 morphing back into the hook frame. Eye trace: focal subject
// stays centre-third at every cut (headline top, subject centre); elements
// slide in, never teleport. Story: threw away most of the music -> 1992
// disc in a shell -> one fifth of a CD's data -> laser + magnet, tracks
// erased/moved -> read ahead, bumps rarely skip -> Japan loved it ->
// MiniDisc or MP3 player? -> blanks until 2025 -> loop.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, lerp, seg, E } from './ease.js';
import { makeOutline } from './engine/outline.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 2.85, 6.60, 10.60, 15.05, 17.80, 21.15, 23.20, 27.90];
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 2.85, text: 'The MiniDisc threw away most of the music, on purpose.' },
  { id: 'v2', t: 2.85, end: 6.60, text: 'Sony launched it in 1992: a tiny disc sealed in a shell.' },
  { id: 'v3', t: 6.60, end: 10.60, text: "Compression kept about a fifth of a CD's data, dropping sounds your ears would miss." },
  { id: 'v4', t: 10.60, end: 15.05, text: 'A laser heated a spot; a magnet wrote there. Tracks could be erased or moved.' },
  { id: 'v5', t: 15.05, end: 17.80, text: 'It read ahead into memory, so bumps rarely made it skip.' },
  { id: 'v6', t: 17.80, end: 21.15, text: 'Japan loved it. Elsewhere, it never caught on the same way.' },
  { id: 'v7', t: 21.15, end: 23.20, text: 'MiniDisc or MP3 player?' },
  { id: 'v8', t: 23.20, end: 27.90, text: 'Sony made blank MiniDiscs until 2025, long after the players ended.' },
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
  ov.fillText('Sources: Wikipedia', 540, 318);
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
// ---- generic MiniDisc mechanism objects (colour = system: teal shell,
// shiny disc, accent red-orange laser, violet magnet, yellow buffer) ----
function buildCaddy(shellCol, text) {
  const g = new THREE.Group();
  add(g, rbox(72, 68, 7, 5), shellCol, 0, 0, 0);                    // protective shell
  add(g, rbox(72, 10, 7.6, 3), PAL.white, 0, 29, 0);                // top spine
  add(g, rbox(48, 48, 2, 3), PAL.media, -4, 2, 3.6);                // window
  const disc = new THREE.Group(); disc.position.set(-4, 2, 4.8); g.add(disc);
  add(disc, new THREE.CylinderGeometry(21, 21, 1.8, 36).rotateX(Math.PI / 2), PAL.shiny, 0, 0, 0);
  add(disc, new THREE.CylinderGeometry(13, 13, 2.1, 28).rotateX(Math.PI / 2), PAL.cyan, 0, 0, 0);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    add(disc, rbox(3.2, 7, 2.3, 1), PAL.glass, Math.sin(a) * 16.5, Math.cos(a) * 16.5, 0).rotation.z = -a;
  }
  add(disc, new THREE.CylinderGeometry(5.5, 5.5, 2.6, 18).rotateX(Math.PI / 2), PAL.white, 0, 0, 0);
  add(disc, new THREE.CylinderGeometry(2.2, 2.2, 3, 12).rotateX(Math.PI / 2), PAL.ink, 0, 0, 0);
  const shutter = add(g, rbox(26, 52, 1.8, 2), PAL.metal, 20, 2, 4.4); // sliding shutter
  add(g, rbox(4, 40, 1.2, 1), PAL.grey, 20, 2, 5.6);
  add(g, rbox(58, 11, 1.6, 2), PAL.white, 0, -27, 3.8);             // label strip
  if (text) letterPlane(g, text, 0, -27, 5.2, 46);
  const arrow = add(g, rbox(9, 9, 1.6, 1), PAL.accent, 27, 24, 4.2);
  arrow.rotation.z = Math.PI / 4;
  return { g, disc, shutter };
}
function buildPlayer() {
  const g = new THREE.Group();
  add(g, rbox(110, 82, 15, 7), PAL.shell, 0, 0, 0);                 // body
  add(g, rbox(98, 66, 3, 5), PAL.white, 0, -2, 7.6);                // lid
  add(g, rbox(62, 46, 2, 3), PAL.screen, -12, -6, 9.4);             // lid window
  const inner = buildCaddy(PAL.trans, ''); inner.g.position.set(-12, -6, 10.2);
  inner.g.scale.setScalar(.62); g.add(inner.g);
  add(g, rbox(40, 13, 2, 2), PAL.media, 30, 24, 9.4);               // display
  add(g, rbox(34, 7, 1.2, 1), PAL.cyan, 30, 24, 10.6);
  for (let i = 0; i < 3; i++)
    add(g, new THREE.CylinderGeometry(5.5, 5.5, 3, 16).rotateX(Math.PI / 2),
      [PAL.accent, PAL.power, PAL.trans][i], 18 + i * 15, 6, 9.6);  // buttons
  add(g, new THREE.CylinderGeometry(9, 9, 5, 20).rotateX(Math.PI / 2), PAL.reg, 38, -22, 9.6); // dial
  add(g, rbox(3, 8, 1.4, 1), PAL.ink, 38, -16.5, 12.2);
  letterPlane(g, 'MD', -38, 26, 10.4, 20);
  return { g, inner };
}
function buildMP3() {
  const g = new THREE.Group();
  add(g, rbox(54, 90, 8, 8), PAL.media, 0, 0, 0);
  add(g, rbox(43, 36, 2, 3), PAL.cyan, 0, 20, 4.4);                 // screen
  add(g, rbox(43, 12, 1.2, 1), PAL.trans, 0, 8, 5.6);
  add(g, new THREE.CylinderGeometry(16, 16, 3, 28).rotateX(Math.PI / 2), PAL.white, 0, -22, 4.6); // wheel
  add(g, new THREE.CylinderGeometry(6.5, 6.5, 3.6, 18).rotateX(Math.PI / 2), PAL.neutral, 0, -22, 4.8);
  return { g };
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
function panel(x, y, w, h, p, col = 'rgba(255,255,255,.4)') {
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6);
  ov.translate(x, y + (1 - E(p)) * 60);
  ov.strokeStyle = PAL.ink; ov.lineWidth = 6; ov.lineJoin = 'round';
  ov.fillStyle = col;
  ov.beginPath(); ov.roundRect(-w / 2, -h / 2, w, h, 18); ov.fill(); ov.stroke();
  ov.restore();
}
// waveform bars; dropP 0..1 makes masked bars fall away and fade
function barsRow(cx, cy, w, n, t, p, dropP, maxH = 92) {
  if (p <= 0) return;
  ov.save();
  const bw = w / n;
  for (let i = 0; i < n; i++) {
    const seed = Math.sin(i * 12.9898) * 43758.5453;
    const r = seed - Math.floor(seed);
    const h0 = maxH * (0.3 + 0.7 * Math.abs(Math.sin(i * .9 + t * 2.2)) * (0.5 + r * .5));
    const masked = r > .38;                       // most bars are masked sounds
    const d = masked ? clamp(dropP * 1.4 - r * .35) : 0;
    const h = h0 * (1 - d * .92);
    const y = cy + d * 120;
    ov.globalAlpha = clamp(p * 1.6) * (1 - d * .85);
    ov.fillStyle = masked ? PAL.accent : PAL.trans;
    ov.strokeStyle = PAL.ink; ov.lineWidth = 3;
    const x = cx - w / 2 + i * bw + bw * .18;
    ov.beginPath(); ov.roundRect(x, y - h / 2, bw * .64, Math.max(h, 6), 6); ov.fill(); ov.stroke();
  }
  ov.restore();
}
function hbar(x, y, w, h, frac, col, p) {
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6);
  ov.fillStyle = '#FFFFFF'; ov.strokeStyle = PAL.ink; ov.lineWidth = 5;
  ov.beginPath(); ov.roundRect(x, y - h / 2, w, h, 14); ov.fill(); ov.stroke();
  if (frac > .01) {
    ov.fillStyle = col;
    ov.beginPath(); ov.roundRect(x + 5, y - h / 2 + 5, Math.max(10, (w - 10) * frac), h - 10, 10); ov.fill();
  }
  ov.restore();
}
function magnetDraw(x, y, s, p) {
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6);
  ov.translate(x, y + (1 - E(p)) * -50); ov.rotate(.5);
  ov.lineWidth = s * .42; ov.lineCap = 'butt';
  ov.strokeStyle = PAL.accent;
  ov.beginPath(); ov.arc(0, 0, s, Math.PI, 0); ov.stroke();
  ov.beginPath(); ov.moveTo(-s, 0); ov.lineTo(-s, s * .9); ov.stroke();
  ov.beginPath(); ov.moveTo(s, 0); ov.lineTo(s, s * .9); ov.stroke();
  ov.strokeStyle = '#FFFFFF';
  ov.beginPath(); ov.moveTo(-s, s * .55); ov.lineTo(-s, s * .9); ov.stroke();
  ov.beginPath(); ov.moveTo(s, s * .55); ov.lineTo(s, s * .9); ov.stroke();
  ov.strokeStyle = PAL.ink; ov.lineWidth = 4;
  ov.beginPath(); ov.arc(0, 0, s + s * .21, Math.PI, 0); ov.stroke();
  ov.beginPath(); ov.arc(0, 0, s - s * .21, Math.PI, 0); ov.stroke();
  ov.restore();
}
function laserBeam(x0, y0, x1, y1, p, t) {
  if (p <= 0) return;
  ov.save(); ov.globalAlpha = clamp(p * 1.6);
  const xe = lerp(x0, x1, E(p)), ye = lerp(y0, y1, E(p));
  ov.strokeStyle = PAL.accent; ov.lineCap = 'round';
  ov.lineWidth = 13; ov.globalAlpha *= .35;
  ov.beginPath(); ov.moveTo(x0, y0); ov.lineTo(xe, ye); ov.stroke();
  ov.lineWidth = 5; ov.globalAlpha = clamp(p * 1.6);
  ov.beginPath(); ov.moveTo(x0, y0); ov.lineTo(xe, ye); ov.stroke();
  const r = 16 + Math.sin(t * 9) * 4;
  ov.fillStyle = '#FFF3B0'; ov.strokeStyle = PAL.accent; ov.lineWidth = 4;
  ov.beginPath(); ov.arc(xe, ye, r, 0, 7); ov.fill(); ov.stroke();
  ov.restore();
}
function stackSlabs(x, baseY, count, p, col) {
  for (let i = 0; i < count; i++) {
    const q = seg(p, i / count, (i + 1) / count);
    if (q <= 0) continue;
    ov.save(); ov.globalAlpha = clamp(q * 1.6);
    const y = baseY - i * 42 + (1 - E(q)) * -70;
    ov.fillStyle = col; ov.strokeStyle = PAL.ink; ov.lineWidth = 5;
    ov.beginPath(); ov.roundRect(x - 125, y - 18, 250, 36, 10); ov.fill(); ov.stroke();
    ov.fillStyle = '#FFFFFF';
    ov.beginPath(); ov.roundRect(x - 95, y - 9, 90, 18, 6); ov.fill();
    ov.restore();
  }
}
// ---- cast ----
const cadH = buildCaddy(PAL.trans, 'MINIDISC'); scene.add(cadH.g);
const play2 = buildPlayer(); scene.add(play2.g);
const cad2 = buildCaddy(PAL.trans, '74 MIN'); scene.add(cad2.g);
const cad3 = buildCaddy(PAL.trans, 'MINIDISC'); scene.add(cad3.g);
const cad4 = buildCaddy(PAL.trans, '74 MIN'); scene.add(cad4.g);
const play5 = buildPlayer(); scene.add(play5.g);
const cadJ = buildCaddy(PAL.trans, 'MINIDISC'); scene.add(cadJ.g);
const cadE = buildCaddy(PAL.violet, 'MINIDISC'); scene.add(cadE.g);
const cadQ = buildCaddy(PAL.trans, 'MINIDISC'); scene.add(cadQ.g);
const mp3Q = buildMP3(); scene.add(mp3Q.g);
const blanks8 = [buildCaddy(PAL.trans, 'BLANK'), buildCaddy(PAL.power, 'BLANK'),
  buildCaddy(PAL.violet, 'BLANK'), buildCaddy(PAL.pink, 'BLANK')];
blanks8.forEach(b => scene.add(b.g));
const ALL = () => [cadH.g, play2.g, cad2.g, cad3.g, cad4.g, play5.g, cadJ.g, cadE.g,
  cadQ.g, mp3Q.g, ...blanks8.map(b => b.g)];
function hideAll() { ALL().forEach(o => { o.visible = false; }); }
function hookFrame(t, mode, p) {
  cadH.g.visible = true;
  cadH.g.position.set(0, -28 + bob(t) * .7, 0);
  cadH.g.scale.setScalar(1.22);
  cadH.g.rotation.y = .05 + Math.sin(Math.PI * t) * .03;
  const c = t % 2.5;                                   // 2.5 s cycle divides 30 s: loop-safe
  cadH.disc.rotation.z = -(c / 2.5) * Math.PI * 2;
  cadH.shutter.position.x = 20 - E(seg(c, .2, .8)) * 14 + E(seg(c, 1.9, 2.45)) * 14;
  cam(-.03, .09, 620, -20);
  const dropP = .5 - .5 * Math.cos(Math.PI * 2 * c / 2.5);
  barsRow(540, 802, 880, 22, t, 1, dropP * .85, 62);
  const pulse = 1 + Math.sin(Math.PI * 2 * c / 2.5) * .04;
  ov.save(); ov.translate(824, 1178); ov.scale(pulse, pulse); ov.translate(-824, -1178);
  stamp('ON PURPOSE', 824, 1178, 1, PAL.accent, 50);
  ov.restore();
  const hookText = hp => {
    headline('IT THREW AWAY', 438, 118, hp);
    headline('MOST OF', 572, 140, hp);
    slip('THE MUSIC', 540, 706, 48, hp, -.03);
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
    // 1992: tiny disc sealed in a shell, slides into the player
    play2.g.visible = true; cad2.g.visible = true;
    play2.g.position.set(0, -28 + bob(t) * .6, 0);
    play2.g.scale.setScalar(.92); play2.g.rotation.y = .04;
    play2.inner.g.visible = false;
    const slide = E(seg(lt, .9, 2.1));
    cad2.g.position.set(lerp(80, -11, slide), lerp(-2, -34, slide) + bob(t + .3) * .5, 16);
    cad2.g.scale.setScalar(lerp(.7, .57, slide));
    cad2.g.rotation.z = lerp(-.1, 0, slide);
    cad2.disc.rotation.z = -lt * 1.2;
    cad2.shutter.position.x = 20 - E(seg(lt, 2.2, 2.7)) * 16;
    cam(-.03, .10, 640, -20);
    headline('1992', 448, 152, seg(lt, .05, .45));
    slip('A DISC IN A SHELL', 540, 606, 46, seg(lt, .5, .95), -.02);
    chip('JAPAN · NOV 1992', 292, 712, seg(lt, 2.2, 2.55), PAL.trans, 34);
    chip('64 MM · 74 MIN', 788, 712, seg(lt, 2.55, 2.9), PAL.power, 34);
    label('SEALED SHELL', 720, 1254, seg(lt, 2.3, 2.65), 'center', PAL.ink, 27);
    leader(660, 1232, 600, 1170, seg(lt, 2.4, 2.75), PAL.trans);
  } else if (idx === 2) {
    // compression: about a fifth of a CD's data, masked sounds dropped
    cad3.g.visible = true;
    cad3.g.position.set(-56, -50 + bob(t) * .6, 0);
    cad3.g.scale.setScalar(.55); cad3.g.rotation.y = .08;
    cad3.disc.rotation.z = -lt * 2.2;
    cam(-.03, .10, 640, -20);
    headline('ONE FIFTH', 448, 140, seg(lt, .05, .45));
    slip("OF A CD'S DATA", 540, 606, 46, seg(lt, .5, .95), -.02);
    barsRow(540, 742, 840, 22, t, seg(lt, .6, 1.0), E(seg(lt, 1.1, 2.4)) * .9, 100);
    label('CD', 128, 862, seg(lt, .8, 1.1), 'center', PAL.ink, 32);
    hbar(190, 862, 720, 56, E(seg(lt, .9, 1.6)), PAL.reg, seg(lt, .8, 1.1));
    label('1411', 952, 862, seg(lt, 1.5, 1.8), 'center', PAL.ink, 30);
    label('MD', 128, 972, seg(lt, 1.2, 1.5), 'center', PAL.ink, 32);
    hbar(190, 972, 720, 56, .2 * E(seg(lt, 1.4, 2.2)), PAL.trans, seg(lt, 1.2, 1.5));
    label('292', 420, 972, seg(lt, 2.1, 2.4), 'center', PAL.ink, 30);
    label('MASKED SOUNDS DROPPED', 640, 1092, seg(lt, 2.4, 2.8), 'center', PAL.accent, 30);
    leader(520, 1062, 430, 1006, seg(lt, 2.5, 2.9), PAL.accent);
    chip('ABOUT A FIFTH', 700, 1196, seg(lt, 2.9, 3.25), PAL.power, 38);
  } else if (idx === 3) {
    // laser heats a spot, magnet writes; tracks erased or moved
    cad4.g.visible = true;
    cad4.g.position.set(0, -18 + bob(t) * .6, 0);
    cad4.g.scale.setScalar(1.05); cad4.g.rotation.y = .04;
    cad4.disc.rotation.z = -lt * .8;
    cad4.shutter.position.x = 20 - E(seg(lt, .3, .9)) * 22;
    cam(-.03, .10, 640, -20);
    headline('LASER + MAGNET', 448, 106, seg(lt, .05, .45));
    slip('HEAT, THEN WRITE', 540, 606, 46, seg(lt, .5, .95), -.02);
    laserBeam(238, 742, 505, 962, seg(lt, .8, 1.5), t);
    label('LASER', 212, 700, seg(lt, .9, 1.25), 'center', PAL.accent, 32);
    magnetDraw(838, 790, 52, seg(lt, 1.3, 1.8));
    label('MAGNET', 862, 700, seg(lt, 1.5, 1.85), 'center', PAL.ink, 32);
    leader(800, 872, 640, 940, seg(lt, 1.7, 2.1), PAL.reg);
    const names = ['TRACK 1', 'TRACK 2', 'TRACK 3', 'TRACK 4'];
    const moveP = E(seg(lt, 3.3, 3.9));
    names.forEach((nm, i) => {
      let x = 205 + i * 223;
      if (i === 2) x = lerp(x, 205 + 223, moveP);        // track 3 moves into the gap
      if (i === 3) x = lerp(x, 205 + 2 * 223, moveP);
      const cp = seg(lt, 2.0 + i * .18, 2.35 + i * .18) * (i === 1 ? 1 - moveP : 1);
      chip(nm, x, 1210, cp, [PAL.cyan, PAL.pink, PAL.power, PAL.trans][i], 32);
    });
    crossOut(205 + 223, 1210, 190, 52, seg(lt, 2.9, 3.3) * (1 - moveP));
    label('ERASED', 205 + 223, 1254, seg(lt, 3.1, 3.45) * (1 - moveP), 'center', PAL.accent, 26);
    label('MOVED', 205 + 223, 1254, seg(lt, 3.7, 4.05), 'center', PAL.ink, 26);
  } else if (idx === 4) {
    // read ahead into memory: buffer fills, bump shakes, music continues
    const bump = lt > 1.25 && lt < 1.8 ? Math.sin((lt - 1.25) * 40) * 2.2 : 0;
    play5.g.visible = true;
    play5.g.position.set(bump, -20 + bob(t) * .6 + Math.abs(bump) * .4, 0);
    play5.g.scale.setScalar(.95); play5.g.rotation.y = .04; play5.g.rotation.z = bump * .008;
    play5.inner.disc.rotation.z = -lt * 2.4;
    cam(-.03, .10, 640, -20);
    headline('READ AHEAD', 448, 126, seg(lt, .05, .45));
    slip('BUMPS RARELY SKIP', 540, 606, 44, seg(lt, .5, .95), -.02);
    arcs(872, 880, t, seg(lt, .8, 1.15), PAL.trans, 1);
    arcs(208, 880, t, seg(lt, .8, 1.15), PAL.trans, -1);
    const fill = .25 + .7 * E(seg(lt, .4, 2.2));
    hbar(190, 1222, 700, 48, fill, PAL.power, seg(lt, .35, .65));
    ov.save(); ov.font = '400 27px NotoSansMono'; ov.textBaseline = 'middle';
    ov.fillStyle = PAL.ink; ov.textAlign = 'left';
    ov.globalAlpha = clamp(seg(lt, .5, .8) * 1.6);
    ov.fillText('BUFFER', 214, 1224);
    ov.textAlign = 'right'; ov.fillText('PLAYING', 866, 1224);
    ov.restore();
    const px = 190 + 700 * (.25 + .35 * E(seg(lt, .4, 2.4)));
    ov.save(); ov.globalAlpha = clamp(seg(lt, .5, .8) * 1.6);
    ov.fillStyle = PAL.accent;
    ov.beginPath(); ov.moveTo(px, 1192); ov.lineTo(px - 13, 1166); ov.lineTo(px + 13, 1166);
    ov.closePath(); ov.fill(); ov.restore();
    if (lt > 1.25) stamp('BUMP!', 822, 1052, seg(lt, 1.25, 1.5), PAL.accent, 46);
    label('MUSIC KEEPS PLAYING', 540, 712, seg(lt, 1.7, 2.05), 'center', PAL.ink, 30);
  } else if (idx === 5) {
    // Japan loved it; elsewhere, less so
    cadJ.g.visible = true; cadE.g.visible = true;
    cadJ.g.position.set(-40, 0 + bob(t) * .6, 0);
    cadJ.g.scale.setScalar(.58); cadJ.g.rotation.y = .06;
    cadJ.disc.rotation.z = -lt * 1.6;
    cadE.g.position.set(40, 0 - bob(t) * .6, 0);
    cadE.g.scale.setScalar(.58); cadE.g.rotation.y = -.06;
    cadE.disc.rotation.z = -lt * 1.6;
    cam(0, .10, 640, -20);
    headline('JAPAN LOVED IT', 448, 110, seg(lt, .05, .45));
    slip('ELSEWHERE, LESS SO', 540, 606, 44, seg(lt, .5, .95), -.02);
    chip('22 MILLION PLAYERS BY 2011', 540, 688, seg(lt, .9, 1.25), PAL.power, 34);
    stackSlabs(300, 1216, 6, seg(lt, 1.1, 2.3), PAL.trans);
    stackSlabs(780, 1216, 2, seg(lt, 1.5, 1.9), PAL.violet);
    ov.save(); ov.strokeStyle = PAL.grey; ov.lineWidth = 4; ov.setLineDash([14, 11]);
    ov.globalAlpha = clamp(seg(lt, 2.0, 2.4) * 1.6);
    ov.beginPath(); ov.roundRect(780 - 125, 1216 - 5 * 42 - 18, 250, 4 * 42, 10); ov.stroke();
    ov.restore();
    label('JAPAN', 300, 1254, seg(lt, 1.2, 1.55), 'center', PAL.ink, 28);
    label('ELSEWHERE', 780, 1254, seg(lt, 1.6, 1.95), 'center', PAL.ink, 28);
  } else if (idx === 6) {
    // either/or, before the payoff resolves
    const p = E(seg(lt, .3, .85));
    cadQ.g.visible = true; mp3Q.g.visible = true;
    cadQ.g.position.set(lerp(-72, -41, p), -38 + bob(t) * .6, 6);
    cadQ.g.scale.setScalar(.8); cadQ.g.rotation.y = .06;
    cadQ.disc.rotation.z = -lt * 1.8;
    mp3Q.g.position.set(lerp(72, 41, p), -38 - bob(t) * .6, 6);
    mp3Q.g.scale.setScalar(.8); mp3Q.g.rotation.z = .04;
    cam(0, .10, 640, -20);
    headline('MINIDISC', 438, 128, seg(lt, .02, .3));
    headline('OR', 572, 92, seg(lt, .14, .42));
    headline('MP3 PLAYER?', 692, 104, seg(lt, .26, .54));
    panel(292, 1035, 410, 430, seg(lt, .3, .75));
    panel(788, 1035, 410, 430, seg(lt, .46, .91));
    ov.save(); ov.fillStyle = PAL.trans; ov.strokeStyle = PAL.ink; ov.lineWidth = 5;
    ov.beginPath(); ov.roundRect(292 - 205, 820, 410, 84, 18); ov.fill(); ov.stroke();
    ov.fillStyle = PAL.cyan;
    ov.beginPath(); ov.roundRect(788 - 205, 820, 410, 84, 18); ov.fill(); ov.stroke();
    ov.fillStyle = PAL.ink; ov.font = '46px ArchivoBlack'; ov.textAlign = 'center'; ov.textBaseline = 'middle';
    ov.fillText('MINIDISC', 292, 865); ov.fillText('MP3 PLAYER', 788, 865);
    ov.restore();
    vsChip(540, 1035, 54, seg(lt, .95, 1.25));
  } else if (idx === 7) {
    // payoff: blanks until 2025, long after the players ended (2013)
    blanks8.forEach((b, i) => {
      const p = E(seg(lt, .5 + i * .4, 1.3 + i * .4));
      b.g.visible = p > 0;
      b.g.position.set(lerp(0, -39 + i * 26, p), lerp(-52, -20 + (i % 2) * 7, p) + bob(t + i * .3) * .6, 4 + i * 3);
      b.g.scale.setScalar(.8 * Math.max(.01, p));
      b.g.rotation.z = (i - 1.5) * .13 * p;
      b.disc.rotation.z = -lt * (1 + i * .3);
    });
    cam(-.03, .10, 640, -20);
    headline('BLANKS UNTIL 2025', 448, 102, seg(lt, .05, .45));
    slip('PLAYERS ENDED 2013', 540, 606, 44, seg(lt, .5, .95), -.02);
    const tp = E(seg(lt, .8, 2.6));
    hbar(190, 1196, 700, 46, tp, PAL.trans, seg(lt, .7, 1.0));
    label('2013', 220, 1150, seg(lt, .9, 1.2), 'center', PAL.ink, 32);
    label('PLAYERS END', 220, 1246, seg(lt, .9, 1.2), 'center', PAL.grey, 26);
    label('2025', 860, 1150, seg(lt, 2.4, 2.7), 'center', PAL.ink, 32);
    label('BLANKS END', 860, 1246, seg(lt, 2.4, 2.7), 'center', PAL.grey, 26);
    stamp('2025', 812, 712, seg(lt, 2.7, 3.05), PAL.accent, 58);
    chip('BLANK MINIDISCS', 300, 712, seg(lt, 1.6, 1.95), PAL.power, 34);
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
  for (let k = 0; k < 6; k++) add(0.08 + k * .1, 'tick', { g: .5, n: k });   // bars drop
  add(0.85, 'click', { g: .6 }); add(1.25, 'ding', { g: .55 }); add(1.7, 'stamp', { g: .6 });
  add(3.35, 'whoosh', { g: .55 }); add(4.35, 'pop', { g: .6, n: 2 }); add(4.95, 'click', { g: .65 });
  add(5.6, 'pop', { g: .6, n: 4 }); add(6.3, 'stamp', { g: .65 });
  for (let k = 0; k < 7; k++) add(7.7 + k * .16, 'tick', { g: .5, n: k });  // masked bars fall
  add(8.9, 'ding', { g: .55 }); add(9.55, 'pop', { g: .6, n: 3 }); add(10.3, 'stamp', { g: .65 });
  add(11.4, 'charge', { g: .75 }); add(12.1, 'ding', { g: .6 });
  add(12.6, 'pop', { g: .55, n: 2 }); add(12.95, 'pop', { g: .55, n: 4 });
  add(13.3, 'pop', { g: .55, n: 5 }); add(13.65, 'peel', { g: .55 });
  add(14.1, 'whoosh', { g: .5 }); add(14.6, 'ding', { g: .55 });
  add(15.45, 'tick', { g: .5, n: 1 }); add(15.9, 'tick', { g: .5, n: 3 });
  add(16.3, 'shake', { g: .7 }); add(16.85, 'chirp', { g: .6 }); add(17.4, 'ding', { g: .55 });
  for (let k = 0; k < 6; k++) add(18.9 + k * .2, 'pop', { g: .55, n: k });  // Japan stack
  add(20.2, 'stamp', { g: .65 }); add(20.7, 'ding', { g: .5 });
  add(21.55, 'ding', { g: .7 }); add(22.1, 'pop', { g: .6, n: 3 }); add(22.5, 'pop', { g: .6, n: 5 });
  add(23.7, 'pop', { g: .6, n: 2 }); add(24.1, 'pop', { g: .6, n: 4 });
  add(24.5, 'pop', { g: .6, n: 6 }); add(24.9, 'pop', { g: .6, n: 7 });
  add(25.9, 'whoosh', { g: .5 }); add(26.35, 'stamp', { g: .75 }); add(27.1, 'ding', { g: .6 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
