// Engineering Briefing Board kit v3: one continuous whiteboard wall, filmed.
// A scene is data (scenes/*.json): the board, a camera built from overlapping eased moves,
// and elements that live on the board:
//   prints   cut-out photos mounted a few mm off the board (real shadows, parallax, weight)
//   tags / magnets / ruler / card   physical things pinned to the board
//   ink      marker lines, dimension lines, hatching and marker lettering drawn ON the board
//   stamp    a rubber-stamp impression
// render(t) is deterministic: no state is carried from one frame to the next.
// Only the subtitles are screen-space.

const W = 1920, H = 1080;
const KIT = new URL('.', import.meta.url).pathname;

// ---------------------------------------------------------------- utils
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a));
const eo = t => 1 - Math.pow(1 - clamp(t), 3);
const ei = t => Math.pow(clamp(t), 3);
const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const settle = (t, f = 9, k = 4.5) => t <= 0 ? 0 : 1 - Math.exp(-k * t) * Math.cos(f * t);
function mulberry(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };

// Beta ease: velocity ∝ u^a (1-u)^b. a = b = 2 is smootherstep. Position, velocity and
// acceleration are all zero at both ends (a, b ≥ 2), so overlapping moves add up to a
// path whose speed and acceleration never jump. a < b: quick start, long settle (inertia);
// a > b: slow wind-up, firm arrival.
const easeLUT = new Map();
export function bease(u, a = 2, b = 2) {
  if (u <= 0) return 0; if (u >= 1) return 1;
  const key = a + ',' + b; let L = easeLUT.get(key);
  if (!L) { const n = 2048; L = new Float64Array(n + 1); let s = 0; L[0] = 0;
    for (let i = 1; i <= n; i++) { const m = (i - .5) / n; s += Math.pow(m, a) * Math.pow(1 - m, b); L[i] = s; }
    for (let i = 0; i <= n; i++) L[i] /= s; easeLUT.set(key, L); }
  const f = u * 2048, i = Math.floor(f); return lerp(L[i], L[Math.min(2048, i + 1)], f - i);
}

// ---------------------------------------------------------------- theme
export const THEME = {
  enamel: '#F3F1EB', wall: '#8F8B83', frame: '#B9BCBF',
  graphite: '#23272E', blue: '#1F4FC8', red: '#D33A21', grey: '#6C727B', water: '#5F86DA',
  paper: '#FBFAF6', shadow: '30,26,20',
  magnet: { red: ['#E04A2F', '#A82813'], graphite: ['#4A4F57', '#202328'], blue: ['#3463D6', '#1A3C99'], white: ['#FFFFFF', '#D6D4CE'] },
};
const INK = c => ({ graphite: THEME.graphite, ink: THEME.graphite, blue: THEME.blue, red: THEME.red, grey: THEME.grey, water: THEME.water })[c] || c || THEME.graphite;
export const FONT = { marker: 'LXGW Marker Gothic', sc: 'Archivo', sans: 'Archivo', mono: 'Plex Mono' };

// ---------------------------------------------------------------- assets
const objCache = new Map();
async function loadObject(id) {
  if (objCache.has(id)) return objCache.get(id);
  const meta = await (await fetch(`${KIT}objects/${id}.json`)).json();
  const img = new Image(); img.src = `${KIT}objects/${id}.png`; await img.decode();
  // shadow sprite: the silhouette, pre-blurred (drawn scaled it stays physical)
  const k = Math.min(1, 1000 / Math.max(img.width, img.height)), pad = 40;
  const sw = Math.ceil(img.width * k), sh = Math.ceil(img.height * k);
  const sil = document.createElement('canvas'); sil.width = sw + pad * 2; sil.height = sh + pad * 2;
  const sx = sil.getContext('2d'); sx.filter = 'blur(4px)'; sx.drawImage(img, pad, pad, sw, sh); sx.filter = 'none';
  sx.globalCompositeOperation = 'source-in'; sx.fillStyle = `rgb(${THEME.shadow})`; sx.fillRect(0, 0, sil.width, sil.height);
  const o = { id, meta, img, sil, k, pad }; objCache.set(id, o); return o;
}
export async function loadFonts(sample = '') {
  const s = sample + '0123456789,.:;!?()-–—+×·%&/°~\' ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  await Promise.all([
    document.fonts.load(`400 100px "${FONT.marker}"`, s),
    document.fonts.load(`500 36px ${FONT.sans}`, s),
    document.fonts.load(`600 36px ${FONT.sans}`, s),
    document.fonts.load(`700 60px ${FONT.sans}`, s),
    document.fonts.load(`900 100px ${FONT.sans}`, s),
    document.fonts.load(`500 30px "${FONT.mono}"`, s),
    document.fonts.load(`600 30px "${FONT.mono}"`, s),
  ]);
}

// ---------------------------------------------------------------- board texture (procedural, deterministic)
let BOARD = null;
function buildBoard(b) {
  const s = b.texScale || .45, bw = Math.ceil(b.w * s), bh = Math.ceil(b.h * s), r = mulberry(b.seed || 3);
  const c = document.createElement('canvas'); c.width = bw; c.height = bh; const x = c.getContext('2d');
  x.fillStyle = THEME.enamel; x.fillRect(0, 0, bw, bh);
  // low-frequency tonal drift of the enamel
  const lo = document.createElement('canvas'); lo.width = 64; lo.height = 36; const lx = lo.getContext('2d');
  const id = lx.createImageData(64, 36);
  for (let i = 0; i < id.data.length; i += 4) { const v = 243 + (r() - .5) * 5; id.data[i] = v; id.data[i + 1] = v - 1.5; id.data[i + 2] = v - 5.5; id.data[i + 3] = 255; }
  lx.putImageData(id, 0, 0); x.globalAlpha = .55; x.imageSmoothingQuality = 'high'; x.drawImage(lo, 0, 0, bw, bh); x.globalAlpha = 1;
  // ghosts: faint remains of earlier marker work, mostly wiped by eraser swipes
  const g = document.createElement('canvas'); g.width = bw; g.height = bh; const gx = g.getContext('2d');
  const cols = ['38,44,55', '31,79,200', '211,58,33'];
  for (let i = 0; i < (b.ghosts ?? 90); i++) {
    const X = r() * bw, Y = r() * bh, col = cols[r() < .65 ? 0 : r() < .6 ? 1 : 2];
    gx.save(); gx.translate(X, Y); gx.rotate((r() - .5) * .14); gx.globalAlpha = .03 + r() * .05;
    gx.strokeStyle = `rgb(${col})`; gx.lineCap = 'round'; gx.lineJoin = 'round';
    const kind = r();
    if (kind < .32) { gx.lineWidth = 8 * s; gx.beginPath(); gx.moveTo(0, 0); for (let j = 0; j < 5; j++) gx.lineTo((j + 1) * (40 + r() * 60) * s, (r() - .5) * 90 * s); gx.stroke(); }
    else if (kind < .7) { gx.lineWidth = 8 * s; gx.beginPath(); gx.moveTo(0, 0); gx.lineTo((200 + r() * 700) * s, (r() - .5) * 60 * s); gx.stroke(); }
    else if (kind < .86) { gx.lineWidth = 7 * s; gx.strokeRect(0, 0, (150 + r() * 400) * s, (80 + r() * 200) * s); }
    else { gx.lineWidth = 7 * s; gx.beginPath(); gx.arc(0, 0, (40 + r() * 140) * s, 0, Math.PI * 2); gx.stroke(); }
    gx.restore();
  }
  // eraser swipes (batched onto one mask canvas and blurred once: ~50x faster on CPU Chromium, identical look)
  const em = document.createElement('canvas'); em.width = bw; em.height = bh; const ex = em.getContext('2d');
  for (let i = 0; i < 170; i++) {
    const X = r() * bw, Y = r() * bh, len = (300 + r() * 900) * s, wd = (90 + r() * 170) * s;
    ex.save(); ex.translate(X, Y); ex.rotate((r() - .5) * .5); ex.globalAlpha = .45 + r() * .5;
    ex.fillStyle = '#000'; ex.beginPath(); ex.ellipse(0, 0, len / 2, wd / 2, 0, 0, Math.PI * 2); ex.fill(); ex.restore();
  }
  gx.globalCompositeOperation = 'destination-out'; gx.filter = `blur(${10 * s}px)`; gx.drawImage(em, 0, 0); gx.filter = 'none';
  x.filter = `blur(${1.6 * s}px)`; x.drawImage(g, 0, 0); x.filter = 'none';
  // eraser haze and smudges (batched + single blur)
  const hz = document.createElement('canvas'); hz.width = bw; hz.height = bh; const hx = hz.getContext('2d');
  for (let i = 0; i < 55; i++) {
    const X = r() * bw, Y = r() * bh, len = (400 + r() * 1200) * s, wd = (60 + r() * 130) * s;
    hx.save(); hx.translate(X, Y); hx.rotate((r() - .5) * .35); hx.globalAlpha = .022 + r() * .03;
    hx.fillStyle = '#8a8f96'; hx.beginPath(); hx.ellipse(0, 0, len / 2, wd / 2, 0, 0, Math.PI * 2); hx.fill(); hx.restore();
  }
  x.filter = `blur(${18 * s}px)`; x.drawImage(hz, 0, 0); x.filter = 'none';
  // fine speckle
  const im = x.getImageData(0, 0, bw, bh), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - .5) * 4; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  x.putImageData(im, 0, 0);
  BOARD = { c, s, w: b.w, h: b.h };
}

// ---------------------------------------------------------------- scene, camera, projection
let scene = null, objs = {}, els = [], byId = {};
const D0 = 1700;   // camera distance at zoom 1, in board px: sets how strong parallax is
export async function setScene(s) {
  if (s.extends) {
    const base = await (await fetch(s.extends)).json();
    s = { ...base, ...s, elements: [...base.elements, ...(s.elements || [])], subs: s.subs ?? [] };
  }
  scene = s; objs = {}; byId = {};
  for (const e of s.elements) { if (e.id) byId[e.id] = e; if (e.type === 'print') objs[e.id] = await loadObject(e.src); }
  for (const e of s.elements) if (e.type === 'stamp') e._tex = stampTexture(e);
  BOARD = null; buildBoard(s.board || { w: 6400, h: 3600 });
  els = s.elements;
  return s;
}
const D2R = Math.PI / 180;
// camera = base + sum of eased moves + impact shakes + a hand-held breath (a sum of slow sines,
// so it is smooth to every derivative)
export function camAt(t) {
  const C = scene.cam;
  let x = C.x, y = C.y, lz = Math.log(C.z), roll = C.roll || 0;
  for (const m of C.moves || []) {
    if (t <= m.t) continue;
    const u = bease(seg(t, m.t, m.t + m.d), m.a ?? 2, m.b ?? 2);
    x += (m.dx || 0) * u; y += (m.dy || 0) * u; lz += (m.dl || 0) * u; roll += (m.dr || 0) * u;
  }
  let dx = 0, dy = 0;
  for (const s of C.shakes || []) {
    const tau = t - s.t; if (tau <= 0 || tau > 1.5) continue;
    const on = 1 - Math.exp(-tau / .012), v = (s.amp || 6) * on * Math.exp(-(s.k || 7) * tau) * Math.sin(2 * Math.PI * (s.f || 9) * tau);
    dx += v * (s.dir ? s.dir[0] : 0); dy += v * (s.dir ? s.dir[1] : 1); roll += v * (s.roll || 0);
  }
  const hd = scene.hand ?? 1;
  const sn = (f, p) => Math.sin(2 * Math.PI * f * t + p);
  dx += hd * (2.4 * sn(.21, 1.3) + 1.1 * sn(.43, 4.1) + .45 * sn(.83, 2.2));
  dy += hd * (1.8 * sn(.17, 5.2) + .9 * sn(.37, .4) + .35 * sn(.91, 3.3));
  roll += hd * (.07 * sn(.13, 2.6) + .03 * sn(.29, 1.1));
  return { x, y, zoom: Math.exp(lz), roll, dx, dy, focus: C.focus ?? 0, ap: C.ap ?? 0 };
}
const Pz = (c, z) => { const Dist = D0 / c.zoom; return Dist / Math.max(20, Dist - z); };
function setT(x, c, z, k) {
  const s = c.zoom * Pz(c, z);
  x.setTransform(k, 0, 0, k, 0, 0);
  x.translate(W / 2 + c.dx, H / 2 + c.dy); x.rotate(c.roll * D2R); x.scale(s, s); x.translate(-c.x, -c.y);
}
export function toScreen(p, z, t, c = camAt(t)) {
  const s = c.zoom * Pz(c, z), a = c.roll * D2R, dx = (p[0] - c.x) * s, dy = (p[1] - c.y) * s;
  return [W / 2 + c.dx + dx * Math.cos(a) - dy * Math.sin(a), H / 2 + c.dy + dx * Math.sin(a) + dy * Math.cos(a)];
}
export function toWorld(sp, t, c = camAt(t)) {   // screen → board (z = 0)
  const s = c.zoom * Pz(c, 0), a = -c.roll * D2R, dx = sp[0] - W / 2 - c.dx, dy = sp[1] - H / 2 - c.dy;
  return [c.x + (dx * Math.cos(a) - dy * Math.sin(a)) / s, c.y + (dx * Math.sin(a) + dy * Math.cos(a)) / s];
}
const LIGHT = [.45, .8];   // shadow offset per unit height (window light from the upper left)

// ---------------------------------------------------------------- element state at t
function motion(e, t) {
  let [X, Y] = e.xy || [0, 0], z = e.z ?? 10, rot = e.rot || 0, a = 1, vis = true, sc = 1;
  for (const m of e.moves || []) {   // eased travel along the board, same maths as the camera
    if (t <= m.t) continue; const u = bease(seg(t, m.t, m.t + m.d), m.a ?? 2, m.b ?? 2);
    X += (m.dx || 0) * u; Y += (m.dy || 0) * u; rot += (m.dr || 0) * u;
  }
  for (const j of e.jolts || []) {   // knocked by an impact: a quick displacement that springs back
    const tau = t - j.t; if (tau <= 0 || tau > 1) continue;
    const k = Math.exp(-(j.k || 9) * tau) * Math.sin(Math.min(1, tau / .03) * Math.PI / 2) * Math.cos(tau * (j.f || 22));
    X += (j.dx || 0) * k; Y += (j.dy || 0) * k; rot += (j.dr || 0) * k;
  }
  const A = e.arrive;
  if (A) {
    const d = A.d || .6, u = seg(t, A.t, A.t + d);
    if (t < A.t) vis = false;
    else if (A.kind === 'drop') {   // lowered onto the board from the camera side: lands, a small bounce, settles
      const zl = A.lift || 300, land = A.land || .55;
      if (u < land) z = z + zl * (1 - Math.pow(u / land, 2));
      else { const v = (u - land) / (1 - land); z = z + Math.sin(v * Math.PI) * zl * .035 * (1 - v); }
      a = clamp(u * 7); rot += (1 - eo(u)) * (A.spin ?? 2);
    } else if (A.kind === 'swing') {   // tags: snap on, swing about the pin, settle
      a = clamp(u * 8); rot += (A.amp ?? 12) * Math.exp(-4 * u * d) * Math.cos(11 * u * d) * (u < 1 ? 1 : 0);
      z += (1 - eo(clamp(u * 3))) * 60;
    } else if (A.kind === 'snap') {    // magnets: fast, a tiny overshoot into the board
      z += (1 - settle(u * d, 22, 9)) * (A.lift || 80); a = clamp(u * 10);
    } else if (A.kind === 'slide') {
      const [fx, fy] = A.from || [-1500, 0], k = bease(u, A.ea ?? 2, A.eb ?? 3);
      X += fx * (1 - k); Y += fy * (1 - k); rot += (1 - k) * (A.spin ?? 0);
    } else if (A.kind === 'fade') { a = clamp(u); }
  }
  const L = e.leave;
  if (L && t > L.t) {
    const u = seg(t, L.t, L.t + (L.d || .35));
    if (L.kind === 'pop') { z += ei(u) * (L.lift || 900); a = 1 - clamp((u - .45) / .55); const [tx, ty] = L.to || [0, -120]; X += tx * eo(u); Y += ty * eo(u); rot += (L.spin ?? 25) * u; }
    else { const [tx, ty] = L.to || [0, 2600], k = eio(u); X += tx * k; Y += ty * k; rot += (L.spin ?? 6) * k; }
    if (u >= 1) vis = false;
  }
  return { X, Y, z, rot, a, vis, sc };
}

// ---------------------------------------------------------------- prints (cut-out photos)
function printRect(e) {
  const o = objs[e.id], ar = o.img.width / o.img.height;
  const w = e.w || (e.h ? e.h * ar : 1200), h = w / ar;
  return { o, w, h };
}
export function anchor(id, name) {
  const e = byId[id]; const { o, w, h } = printRect(e);
  const an = name ? o.meta.anchors[name] : [.5, .5]; const [X, Y] = e.xy;
  const ax = e.flip ? 1 - an[0] : an[0];
  return [X + (ax - .5) * w, Y + (an[1] - .5) * h];
}
function drawPrintShadow(x, e, m, c, k) {
  const { o, w, h } = printRect(e); const zz = m.z;
  setT(x, c, 0, k);
  x.translate(m.X + LIGHT[0] * zz, m.Y + LIGHT[1] * zz); x.rotate(m.rot * D2R); if (e.flip) x.scale(-1, 1);
  const sw = w * (o.sil.width / (o.img.width * o.k)), sh = h * (o.sil.height / (o.img.height * o.k));
  const spread = 1 + Math.max(0, (zz - 10) * .0006);
  x.globalAlpha = m.a * clamp(.36 - (zz - 10) * .0005, .1, .36) * (e.shadow ?? 1);
  x.drawImage(o.sil, -sw * spread / 2, -sh * spread / 2, sw * spread, sh * spread);
  x.globalAlpha = m.a * .2 * (e.shadow ?? 1) * clamp(1 - (zz - 10) / 40);
  x.drawImage(o.sil, -sw / 2 - LIGHT[0] * zz * .7, -sh / 2 - LIGHT[1] * zz * .7, sw, sh);
}
function drawPrint(x, e, m, c, k) {
  const { o, w, h } = printRect(e);
  setT(x, c, m.z, k);
  x.translate(m.X, m.Y); x.rotate(m.rot * D2R); if (e.flip) x.scale(-1, 1);
  x.globalAlpha = m.a; x.imageSmoothingQuality = 'high';
  x.drawImage(o.img, -w / 2, -h / 2, w, h);
}

// ---------------------------------------------------------------- tags, magnets, ruler, card
function magnet(x, X, Y, r, col) {
  const [hi, lo] = THEME.magnet[col] || THEME.magnet.red;
  const g = x.createRadialGradient(X - r * .35, Y - r * .4, r * .1, X, Y, r);
  g.addColorStop(0, hi); g.addColorStop(1, lo);
  x.fillStyle = g; x.beginPath(); x.arc(X, Y, r, 0, Math.PI * 2); x.fill();
  x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = r * .05; x.stroke();
  x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(X - r * .3, Y - r * .42, r * .38, r * .16, -.5, 0, Math.PI * 2); x.fill();
}
const mctx = document.createElement('canvas').getContext('2d');
const tagFont = s => `700 ${s}px "${FONT.sc}"`;
function tagGeom(e) {
  const s = e.size || 60; mctx.font = tagFont(s); mctx.letterSpacing = `${s * .06}px`;
  const tw = mctx.measureText(e.text).width; mctx.letterSpacing = '0px';
  const h = s * 1.75, mr = s * .42, w = tw + h * .45 + mr * 2 + s * .7;
  return { w, h, mr, off: [-h * .5, -h / 2] };
}
function softRectShadow(x, rx, ry, rw, rh, rad, alpha, pad) {
  x.fillStyle = `rgb(${THEME.shadow})`;
  for (let i = 0; i < 3; i++) {
    const p = pad * (i + 1) / 3;
    x.globalAlpha = alpha * (.46 - i * .12);
    x.beginPath();
    if (rad > 0) x.roundRect(rx - p, ry - p, rw + p * 2, rh + p * 2, rad + p * .6);
    else x.rect(rx - p, ry - p, rw + p * 2, rh + p * 2);
    x.fill();
  }
}
function drawTagShadow(x, e, m, c, k) {
  const { w, h, off } = tagGeom(e); setT(x, c, 0, k);
  x.translate(m.X + LIGHT[0] * m.z, m.Y + LIGHT[1] * m.z); x.rotate(m.rot * D2R);
  softRectShadow(x, off[0], off[1], w, h, h * .12, m.a * .34, Math.max(4, m.z * .55));
}
function drawTag(x, e, m, c, k, t) {
  const { w, h, mr, off } = tagGeom(e), s = e.size || 60; setT(x, c, m.z, k);
  x.translate(m.X, m.Y); x.rotate(m.rot * D2R); x.globalAlpha = m.a;
  x.fillStyle = e.paper || THEME.paper; x.beginPath(); x.roundRect(off[0], off[1], w, h, h * .12); x.fill();
  x.strokeStyle = 'rgba(30,30,30,.10)'; x.lineWidth = 2; x.stroke();
  const g = x.createLinearGradient(0, off[1], 0, off[1] + h); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(0,0,0,.04)');
  x.fillStyle = g; x.fill();
  x.fillStyle = INK(e.color || 'graphite'); x.font = tagFont(s); x.letterSpacing = `${s * .06}px`;
  x.textAlign = 'left'; x.textBaseline = 'middle';
  const tx = off[0] + h * .5 + mr + s * .42; x.fillText(e.text, tx, off[1] + h * .53); x.letterSpacing = '0px';
  if (e.strike) {   // a marker strike through the label
    const p = seg(t, e.strike.t, e.strike.t + (e.strike.d || .25));
    if (p > 0) {
      const s0 = tx - s * .25, s1 = off[0] + w - s * .2; x.globalCompositeOperation = 'multiply';
      x.strokeStyle = INK(e.strike.color || 'red'); x.globalAlpha = m.a * .92; x.lineWidth = s * .16; x.lineCap = 'round';
      x.beginPath(); x.moveTo(s0, off[1] + h * .58); x.lineTo(s0 + (s1 - s0) * eo(p), off[1] + h * .58 - (s1 - s0) * .06 * eo(p)); x.stroke();
      x.globalCompositeOperation = 'source-over';
    }
  }
  if (e.magnet !== false) magnet(x, 0, 0, mr, e.magnetColor || 'graphite');
}
function drawMagnetShadow(x, e, m, c, k) {
  setT(x, c, 0, k);
  const cx = m.X + LIGHT[0] * m.z, cy = m.Y + LIGHT[1] * m.z, r = (e.r || 40) * 1.15 + m.z * .25;
  const g = x.createRadialGradient(cx, cy, r * .45, cx, cy, r);
  g.addColorStop(0, `rgba(${THEME.shadow},${(m.a * .38).toFixed(3)})`);
  g.addColorStop(1, `rgba(${THEME.shadow},0)`);
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
}
function drawMagnet(x, e, m, c, k) { setT(x, c, m.z, k); x.globalAlpha = m.a; magnet(x, m.X, m.Y, e.r || 40, e.color || 'graphite'); }

// steel ruler laid across two magnets: brushed steel, engraved graduations (no numerals)
function rulerGeom(e, m) {
  const [ax, ay] = e.from, [bx, by] = e.to, L = Math.hypot(bx - ax, by - ay), ang = Math.atan2(by - ay, bx - ax);
  return { L, ang, w: e.w || 80, cx: (ax + bx) / 2 + (m.X - (e.xy?.[0] ?? 0)), cy: (ay + by) / 2 + (m.Y - (e.xy?.[1] ?? 0)) };
}
function drawRulerShadow(x, e, m, c, k) {
  const g = rulerGeom(e, m); setT(x, c, 0, k);
  x.translate(g.cx + LIGHT[0] * m.z, g.cy + LIGHT[1] * m.z); x.rotate(g.ang + m.rot * D2R);
  softRectShadow(x, -g.L / 2, -g.w / 2, g.L, g.w, 0, m.a * .36, Math.max(4, m.z * .45));
}
function drawRuler(x, e, m, c, k) {
  const g = rulerGeom(e, m); setT(x, c, m.z, k);
  x.translate(g.cx, g.cy); x.rotate(g.ang + m.rot * D2R); x.globalAlpha = m.a;
  const gr = x.createLinearGradient(0, -g.w / 2, 0, g.w / 2);
  gr.addColorStop(0, '#E9ECEE'); gr.addColorStop(.18, '#C5CACE'); gr.addColorStop(.55, '#AEB4B9'); gr.addColorStop(.85, '#C9CED2'); gr.addColorStop(1, '#8F959B');
  x.fillStyle = gr; x.fillRect(-g.L / 2, -g.w / 2, g.L, g.w);
  // brushed grain
  const r = mulberry(17); x.globalAlpha = m.a * .18;
  for (let i = 0; i < 60; i++) { x.fillStyle = r() < .5 ? '#fff' : '#6d737a'; x.fillRect(-g.L / 2, -g.w / 2 + r() * g.w, g.L, 1.2); }
  x.globalAlpha = m.a;
  // graduations: every 10 px, longer every 50, longest every 100
  x.fillStyle = '#30353b';
  for (let d = 10; d < g.L - 4; d += 10) { const n = Math.round(d / 10); const len = n % 10 === 0 ? g.w * .42 : n % 5 === 0 ? g.w * .3 : g.w * .18; x.fillRect(-g.L / 2 + d - 1, -g.w / 2, 2, len); }
  x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2; x.strokeRect(-g.L / 2, -g.w / 2, g.L, g.w);
  for (const end of [-1, 1]) magnet(x, end * (g.L / 2 - (e.inset ?? 70)), 0, e.magnetR || 34, e.magnetColor || 'graphite');
}

// printed card pinned by magnets (end card)
function drawCardShadow(x, e, m, c, k) {
  setT(x, c, 0, k); x.translate(m.X + LIGHT[0] * m.z, m.Y + LIGHT[1] * m.z); x.rotate(m.rot * D2R);
  softRectShadow(x, -e.w / 2, -e.h / 2, e.w, e.h, 0, m.a * .36, Math.max(6, m.z * .65));
}
function cardLineFont(l) {
  return l.font === 'marker' ? `400 ${l.size}px "${FONT.marker}"` : l.font === 'mono' ? `${l.weight || 500} ${l.size}px "${FONT.mono}"`
    : l.font === 'sans' ? `${l.weight || 600} ${l.size}px ${FONT.sans}` : `${l.weight || 700} ${l.size}px "${FONT.sc}"`;
}
function drawCard(x, e, m, c, k) {
  setT(x, c, m.z, k); x.translate(m.X, m.Y); x.rotate(m.rot * D2R); x.globalAlpha = m.a;
  x.fillStyle = e.paper || THEME.paper; x.fillRect(-e.w / 2, -e.h / 2, e.w, e.h);
  const g = x.createLinearGradient(0, -e.h / 2, 0, e.h / 2); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(0,0,0,.05)');
  x.fillStyle = g; x.fillRect(-e.w / 2, -e.h / 2, e.w, e.h);
  x.strokeStyle = 'rgba(30,30,30,.12)'; x.lineWidth = 2; x.strokeRect(-e.w / 2, -e.h / 2, e.w, e.h);
  for (const l of e.lines || []) {
    if (l.rule) { x.fillStyle = INK(l.color || 'red'); x.fillRect(-e.w / 2 + l.x, l.y, l.w, l.h || 6); continue; }
    x.fillStyle = INK(l.color || 'graphite'); x.font = cardLineFont(l); x.letterSpacing = `${l.track || 0}px`;
    x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillText(l.text, -e.w / 2 + l.x, l.y); x.letterSpacing = '0px';
  }
  for (const p of e.magnets || []) magnet(x, p[0], p[1], e.magnetR || 30, p[2] || 'graphite');
}
function cardLineBox(e, l, m) {
  mctx.font = cardLineFont(l); mctx.letterSpacing = `${l.track || 0}px`; const w = mctx.measureText(l.text).width; mctx.letterSpacing = '0px';
  const x0 = m.X - e.w / 2 + l.x;
  return [[x0, m.Y + l.y - l.size * .82], [x0 + w, m.Y + l.y + l.size * .2]];
}

// ---------------------------------------------------------------- blueprint (2x2 cyan wireframe CAD plate)
function bpStrokePoly(x, pts, close = false) {
  x.beginPath();
  for (let i = 0; i < pts.length; i++) i ? x.lineTo(pts[i][0], pts[i][1]) : x.moveTo(pts[i][0], pts[i][1]);
  if (close) x.closePath();
  x.stroke();
}
function drawGlowLine(x, pts, prog, colorCore, colorGlow, lw, alpha = 1) {
  const r = polyPath(pts, prog);
  x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
  x.strokeStyle = colorGlow; x.globalAlpha = .16 * alpha; x.lineWidth = lw * 5.0; x.stroke(r.path);
  x.strokeStyle = colorGlow; x.globalAlpha = .34 * alpha; x.lineWidth = lw * 2.6; x.stroke(r.path);
  x.strokeStyle = colorCore; x.globalAlpha = .96 * alpha; x.lineWidth = lw; x.stroke(r.path);
  x.strokeStyle = '#FFD4D4'; x.globalAlpha = .72 * alpha; x.lineWidth = Math.max(1.2, lw * .36); x.stroke(r.path);
  x.restore();
  return r;
}
function bpPointAt(pts, u) {
  const L = polyLen(pts);
  let need = L * clamp(u), d = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (d + l >= need) { const k = l ? (need - d) / l : 0; return [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)]; }
    d += l;
  }
  return pts[pts.length - 1];
}
function drawWireBayesian(x, cx, cy, hi) {
  const c1 = hi > .1 ? '#9AF7FF' : '#3CEBFF', c2 = `rgba(56,232,255,${(.42 + hi * .35).toFixed(3)})`;
  x.save(); x.translate(cx, cy + 88); x.lineCap = 'round'; x.lineJoin = 'round';
  // waterline datum
  x.save(); x.setLineDash([12, 9]); x.strokeStyle = c2; x.lineWidth = 1.6;
  bpStrokePoly(x, [[-360, 0], [360, 0]]); x.restore();
  // retractable deep keel & ballast bulb
  x.fillStyle = `rgba(56,232,255,${(.07 + hi * .08).toFixed(3)})`;
  x.beginPath(); x.moveTo(-24, 30); x.lineTo(-10, 122); x.lineTo(42, 122); x.lineTo(36, 30); x.closePath(); x.fill();
  x.strokeStyle = c1; x.lineWidth = 2.6; x.stroke();
  x.beginPath(); x.roundRect(-24, 118, 86, 18, 9); x.fill(); x.stroke();
  // rudder
  x.beginPath(); x.moveTo(148, 22); x.lineTo(156, 78); x.lineTo(180, 74); x.lineTo(176, 20); x.closePath(); x.stroke();
  // sleek 56 m sloop hull
  x.fillStyle = `rgba(56,232,255,${(.09 + hi * .09).toFixed(3)})`;
  x.beginPath(); x.moveTo(-235, -34); x.quadraticCurveTo(-200, 18, -145, 28); x.lineTo(185, 24);
  x.lineTo(228, -22); x.lineTo(212, -30); x.lineTo(-235, -34); x.closePath(); x.fill();
  x.strokeStyle = c1; x.lineWidth = 3.2; x.stroke();
  // deckhouse & cockpit
  x.strokeStyle = c1; x.lineWidth = 2.2;
  bpStrokePoly(x, [[-98, -32], [-72, -62], [68, -62], [116, -34]]);
  x.strokeStyle = c2; x.lineWidth = 1.4;
  for (let i = 0; i < 6; i++) x.strokeRect(-62 + i * 24, -52, 18, 12);
  bpStrokePoly(x, [[-190, -14], [196, -12]]);
  // towering single bare mast (~75 m proportion filling quadrant height!)
  x.strokeStyle = c1; x.lineWidth = 4.2;
  bpStrokePoly(x, [[-12, -30], [-12, -304]]);
  x.strokeStyle = c2; x.lineWidth = 1.8;
  bpStrokePoly(x, [[-6, -30], [-6, -304]]);
  // boom
  x.strokeStyle = c1; x.lineWidth = 3.0;
  bpStrokePoly(x, [[-12, -74], [162, -70]]);
  // 4 spreader tiers
  x.strokeStyle = c1; x.lineWidth = 2.0;
  for (const [sy, sw] of [[-122, 54], [-174, 44], [-224, 34], [-268, 22]]) {
    bpStrokePoly(x, [[-12 - sw, sy], [-12 + sw, sy]]);
  }
  // stays & shrouds (bare poles)
  x.strokeStyle = c2; x.lineWidth = 1.45;
  bpStrokePoly(x, [[-214, -32], [-12, -300]]);
  bpStrokePoly(x, [[-168, -32], [-12, -242]]);
  bpStrokePoly(x, [[204, -28], [-12, -300]]);
  bpStrokePoly(x, [[122, -32], [-12, -224]]);
  bpStrokePoly(x, [[-66, -32], [-12, -268]]);
  bpStrokePoly(x, [[42, -32], [-12, -268]]);
  // wind heel vector arrows hitting bare mast from left
  x.strokeStyle = `rgba(90,240,255,${(.52 + hi * .35).toFixed(3)})`; x.lineWidth = 2.0;
  for (const wy of [-115, -185, -252]) {
    bpStrokePoly(x, [[-275, wy], [-112, wy]]);
    bpStrokePoly(x, [[-126, wy - 7], [-112, wy], [-126, wy + 7]]);
  }
  // subtle heel arc
  x.save(); x.setLineDash([7, 7]); x.strokeStyle = c2; x.lineWidth = 1.6;
  x.beginPath(); x.arc(-12, -24, 152, Math.PI * .22, Math.PI * .60); x.stroke(); x.restore();
  x.restore();
}
function drawWireDaliBridge(x, cx, cy, hi) {
  const c1 = hi > .1 ? '#9AF7FF' : '#3CEBFF', c2 = `rgba(56,232,255,${(.40 + hi * .35).toFixed(3)})`;
  x.save(); x.translate(cx, cy + 72); x.lineCap = 'round'; x.lineJoin = 'round';
  // waterline
  x.save(); x.setLineDash([12, 9]); x.strokeStyle = c2; x.lineWidth = 1.6;
  bpStrokePoly(x, [[-430, 12], [430, 12]]); x.restore();
  // --- Left: 984-ft Containership MV Dali heading right toward Pier 17
  x.fillStyle = `rgba(56,232,255,${(.08 + hi * .08).toFixed(3)})`;
  x.beginPath(); x.moveTo(-402, -40); x.lineTo(-396, 12); x.lineTo(-42, 12); x.lineTo(-10, -28); x.lineTo(14, -46);
  x.lineTo(-32, -46); x.lineTo(-48, -32); x.lineTo(-378, -32); x.closePath(); x.fill();
  x.strokeStyle = c1; x.lineWidth = 3.0; x.stroke();
  // stacked container bays
  x.strokeStyle = c2; x.lineWidth = 1.5;
  const cols = [[-300, 4], [-258, 5], [-216, 5], [-174, 4], [-132, 5], [-90, 4]];
  for (const [bx, rows] of cols) {
    for (let r = 0; r < rows; r++) x.strokeRect(bx, -32 - (r + 1) * 14, 38, 13);
  }
  // aft bridge superstructure + funnel
  x.fillStyle = `rgba(56,232,255,${(.10 + hi * .08).toFixed(3)})`;
  x.strokeStyle = c1; x.lineWidth = 2.4;
  x.fillRect(-368, -118, 44, 86); x.strokeRect(-368, -118, 44, 86);
  x.strokeRect(-376, -128, 60, 12);
  x.strokeRect(-394, -84, 20, 44);
  // impact heading arrow
  x.strokeStyle = 'rgba(255,80,80,.78)'; x.lineWidth = 2.2;
  bpStrokePoly(x, [[20, -14], [74, -14]]);
  bpStrokePoly(x, [[62, -21], [74, -14], [62, -7]]);
  // --- Right: Francis Scott Key Bridge steel arch truss & Pier 17
  x.strokeStyle = c1; x.lineWidth = 3.2;
  bpStrokePoly(x, [[62, -42], [430, -42]]);   // roadway deck
  // Pier 17 caisson & pylon
  x.fillStyle = `rgba(56,232,255,${(.09 + hi * .08).toFixed(3)})`;
  x.fillRect(92, -42, 22, 66); x.strokeRect(92, -42, 22, 66);
  x.fillRect(82, 12, 42, 30); x.strokeRect(82, 12, 42, 30);
  // far right pier
  x.fillRect(368, -42, 20, 66); x.strokeRect(368, -42, 20, 66);
  // continuous arch truss chords
  x.strokeStyle = c1; x.lineWidth = 2.8;
  x.beginPath(); x.moveTo(103, -42); x.quadraticCurveTo(245, -210, 378, -42); x.stroke();
  x.strokeStyle = c2; x.lineWidth = 1.9;
  x.beginPath(); x.moveTo(103, -84); x.quadraticCurveTo(245, -242, 378, -84); x.stroke();
  // truss diagonals & verticals
  for (let i = 0; i <= 10; i++) {
    const u = i / 10, px = lerp(103, 378, u);
    const archY = (1 - u) * (1 - u) * (-42) + 2 * (1 - u) * u * (-210) + u * u * (-42);
    const topY = (1 - u) * (1 - u) * (-84) + 2 * (1 - u) * u * (-242) + u * u * (-84);
    bpStrokePoly(x, [[px, -42], [px, topY]]);
    if (i < 10) {
      const u2 = (i + 1) / 10, px2 = lerp(103, 378, u2);
      const topY2 = (1 - u2) * (1 - u2) * (-84) + 2 * (1 - u2) * u2 * (-242) + u2 * u2 * (-84);
      bpStrokePoly(x, [[px, i % 2 ? -42 : archY], [px2, i % 2 ? topY2 : -42]]);
    }
  }
  x.restore();
}
function drawWireBoeing737(x, cx, cy, hi) {
  const c1 = hi > .1 ? '#9AF7FF' : '#3CEBFF', c2 = `rgba(56,232,255,${(.42 + hi * .35).toFixed(3)})`;
  x.save(); x.translate(cx, cy + 28); x.lineCap = 'round'; x.lineJoin = 'round';
  // fuselage main silhouette (nose left, tail right)
  x.fillStyle = `rgba(56,232,255,${(.08 + hi * .08).toFixed(3)})`;
  x.beginPath();
  x.moveTo(-372, 16);
  x.quadraticCurveTo(-360, -18, -310, -40);
  x.lineTo(-278, -56); x.lineTo(240, -56);
  x.quadraticCurveTo(335, -42, 388, -14);
  x.lineTo(382, 8); x.quadraticCurveTo(320, 32, 232, 34);
  x.lineTo(-300, 34); x.quadraticCurveTo(-358, 32, -372, 16);
  x.closePath(); x.fill();
  x.strokeStyle = c1; x.lineWidth = 3.2; x.stroke();
  // vertical tailfin & horizontal stabilizer
  x.beginPath();
  x.moveTo(212, -54); x.lineTo(298, -198); x.lineTo(364, -198); x.lineTo(352, -30);
  x.closePath(); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(292, -6); x.lineTo(388, -2); x.lineTo(362, 12); x.lineTo(290, 12); x.closePath(); x.stroke();
  // cockpit windows
  x.strokeStyle = c1; x.lineWidth = 1.8;
  bpStrokePoly(x, [[-312, -38], [-276, -38], [-268, -22], [-302, -22]], true);
  // cabin window row
  x.strokeStyle = c2; x.lineWidth = 1.3;
  for (let wx = -236; wx <= 212; wx += 18) {
    if (wx > 112 && wx < 168) continue;
    x.strokeRect(wx, -34, 8, 13);
  }
  // low wing & MAX engine nacelle
  x.fillStyle = `rgba(56,232,255,${(.10 + hi * .08).toFixed(3)})`;
  x.strokeStyle = c1; x.lineWidth = 2.6;
  x.beginPath(); x.moveTo(-108, 22); x.lineTo(86, 22); x.lineTo(138, 42); x.lineTo(-68, 42); x.closePath(); x.fill(); x.stroke();
  // winglet/wing silhouette shadow
  x.beginPath(); x.moveTo(-42, 42); x.lineTo(54, 42); x.lineTo(106, 78); x.lineTo(80, 80); x.lineTo(-42, 42); x.closePath(); x.stroke();
  // turbofan nacelle
  x.beginPath(); x.roundRect(-124, 34, 96, 52, 16); x.fill(); x.stroke();
  x.strokeStyle = c2; x.lineWidth = 1.6;
  bpStrokePoly(x, [[-116, 44], [-116, 76]]); bpStrokePoly(x, [[-34, 42], [-34, 78]]);
  // HIGHLIGHTED MID-EXIT DOOR PLUG (Row 26, aft of wing!) + 4 crimson bolt holes
  x.fillStyle = 'rgba(255,46,46,.16)';
  x.strokeStyle = '#FF3838'; x.lineWidth = 3.0;
  x.fillRect(124, -44, 38, 66); x.strokeRect(124, -44, 38, 66);
  for (const [bx, by] of [[131, -38], [155, -38], [131, 16], [155, 16]]) {
    x.fillStyle = '#FF3838'; x.beginPath(); x.arc(bx, by, 4.6, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#FFD0D0'; x.lineWidth = 1.2; x.stroke();
  }
  x.restore();
}
function drawWireTitan(x, cx, cy, hi) {
  const c1 = hi > .1 ? '#9AF7FF' : '#3CEBFF', c2 = `rgba(56,232,255,${(.42 + hi * .35).toFixed(3)})`;
  x.save(); x.translate(cx, cy + 20); x.lineCap = 'round'; x.lineJoin = 'round';
  // landing skids & rails
  x.strokeStyle = c1; x.lineWidth = 3.0;
  bpStrokePoly(x, [[-216, 114], [244, 114]]);
  bpStrokePoly(x, [[-216, 114], [-252, 92]]);
  bpStrokePoly(x, [[244, 114], [272, 96]]);
  bpStrokePoly(x, [[-144, 72], [-164, 114]]);
  bpStrokePoly(x, [[122, 72], [136, 114]]);
  // drop-weight rails under belly
  x.strokeStyle = c2; x.lineWidth = 2.0;
  x.strokeRect(-110, 92, 200, 12);
  // main pressure hull cylinder
  x.fillStyle = `rgba(56,232,255,${(.08 + hi * .08).toFixed(3)})`;
  x.strokeStyle = c1; x.lineWidth = 3.2;
  x.fillRect(-156, -78, 290, 156); x.strokeRect(-156, -78, 290, 156);
  // forward hemispherical titanium dome + acrylic viewport cone
  x.beginPath(); x.arc(-156, 0, 78, Math.PI * .5, Math.PI * 1.5); x.closePath(); x.fill(); x.stroke();
  x.strokeStyle = c2; x.lineWidth = 2.0;
  x.beginPath(); x.arc(-206, 0, 26, Math.PI * .55, Math.PI * 1.45); x.stroke();
  bpStrokePoly(x, [[-232, -16], [-192, -26]]); bpStrokePoly(x, [[-232, 16], [-192, 26]]);
  // twin titanium interface collars
  x.fillStyle = `rgba(56,232,255,${(.16 + hi * .08).toFixed(3)})`;
  x.strokeStyle = c1; x.lineWidth = 2.6;
  x.fillRect(-162, -84, 22, 168); x.strokeRect(-162, -84, 22, 168);
  x.fillRect(118, -84, 22, 168); x.strokeRect(118, -84, 22, 168);
  // aft tailcone fairing & stabilizer fins
  x.fillStyle = `rgba(56,232,255,${(.07 + hi * .08).toFixed(3)})`;
  x.beginPath(); x.moveTo(140, -76); x.lineTo(318, -28); x.lineTo(340, 0); x.lineTo(318, 28); x.lineTo(140, 76); x.closePath(); x.fill(); x.stroke();
  x.strokeRect(216, -98, 42, 34); x.strokeRect(166, -12, 80, 24);
  // 5-layer carbon-fiber stepped cutaway with crimson delamination fissure!
  x.save();
  x.fillStyle = '#040E18';
  x.fillRect(-124, -76, 178, 42);
  for (let i = 0; i < 5; i++) {
    const py = -74 + i * 7.5;
    const isCrack = i === 2;
    x.strokeStyle = isCrack ? '#FF3838' : (i % 2 === 0 ? c1 : c2);
    x.lineWidth = isCrack ? 3.2 : 2.0;
    bpStrokePoly(x, [[-122, py], [52, py]]);
  }
  x.strokeStyle = '#FF3838'; x.lineWidth = 2.0; x.strokeRect(-124, -76, 178, 42);
  x.restore();
  x.restore();
}
function drawBlueprintShadow(x, e, m, c, k) {
  setT(x, c, 0, k); x.translate(m.X + LIGHT[0] * m.z, m.Y + LIGHT[1] * m.z); x.rotate(m.rot * D2R);
  softRectShadow(x, -e.w / 2, -e.h / 2, e.w, e.h, 6, m.a * .42, Math.max(8, m.z * .8));
}
function drawBlueprint(x, e, m, c, k, t) {
  setT(x, c, m.z, k); x.translate(m.X, m.Y); x.rotate(m.rot * D2R); x.globalAlpha = m.a;
  const Wp = e.w, Hp = e.h, pad = e.pad ?? 22;
  // outer physical paper plate
  x.fillStyle = '#EDEBE4'; x.fillRect(-Wp / 2, -Hp / 2, Wp, Hp);
  x.strokeStyle = 'rgba(20,24,30,.18)'; x.lineWidth = 3; x.strokeRect(-Wp / 2, -Hp / 2, Wp, Hp);
  // inner cyanotype viewport
  const iw = Wp - pad * 2, ih = Hp - pad * 2;
  x.save(); x.beginPath(); x.rect(-iw / 2, -ih / 2, iw, ih); x.clip();
  const bg = x.createRadialGradient(0, 0, 80, 0, 0, iw * .68);
  bg.addColorStop(0, '#0A2238'); bg.addColorStop(.58, '#061626'); bg.addColorStop(1, '#030C15');
  x.fillStyle = bg; x.fillRect(-iw / 2, -ih / 2, iw, ih);
  // fine CAD grid
  x.strokeStyle = 'rgba(56,232,255,.065)'; x.lineWidth = 1;
  x.beginPath();
  for (let gx = -iw / 2; gx <= iw / 2; gx += 28) { x.moveTo(gx, -ih / 2); x.lineTo(gx, ih / 2); }
  for (let gy = -ih / 2; gy <= ih / 2; gy += 28) { x.moveTo(-iw / 2, gy); x.lineTo(iw / 2, gy); }
  x.stroke();
  x.strokeStyle = 'rgba(56,232,255,.13)'; x.lineWidth = 1.4;
  x.beginPath();
  for (let gx = -iw / 2; gx <= iw / 2; gx += 140) { x.moveTo(gx, -ih / 2); x.lineTo(gx, ih / 2); }
  for (let gy = -ih / 2; gy <= ih / 2; gy += 140) { x.moveTo(-iw / 2, gy); x.lineTo(iw / 2, gy); }
  x.stroke();
  // subtle vertical scan bar drifting for continuous Frame 1 motion
  const scanY = -ih / 2 + ((t * 155) % (ih + 120)) - 60;
  const sg = x.createLinearGradient(0, scanY - 50, 0, scanY + 50);
  sg.addColorStop(0, 'rgba(56,232,255,0)'); sg.addColorStop(.5, 'rgba(56,232,255,.055)'); sg.addColorStop(1, 'rgba(56,232,255,0)');
  x.fillStyle = sg; x.fillRect(-iw / 2, scanY - 50, iw, 100);
  // quadrant highlight intensities from spoken pulses
  const qHi = [0, 0, 0, 0];
  for (const p of e.pulses || []) {
    const dt = t - p.t;
    if (dt >= -.05 && dt <= 1.65) qHi[p.q] = Math.max(qHi[p.q], Math.exp(-Math.max(0, dt) * 1.4) * clamp((dt + .05) / .12));
  }
  const qBounds = [[-iw / 2, -ih / 2], [0, -ih / 2], [-iw / 2, 0], [0, 0]];
  const qCenters = [[-iw * .25, -ih * .25], [iw * .25, -ih * .25], [-iw * .25, ih * .25], [iw * .25, ih * .25]];
  for (let q = 0; q < 4; q++) {
    if (qHi[q] > .01) {
      const [bx, by] = qBounds[q], [qx, qy] = qCenters[q];
      const qg = x.createRadialGradient(qx, qy, 40, qx, qy, iw * .36);
      qg.addColorStop(0, `rgba(56,232,255,${(.16 * qHi[q]).toFixed(3)})`);
      qg.addColorStop(1, 'rgba(56,232,255,0)');
      x.fillStyle = qg; x.fillRect(bx, by, iw / 2, ih / 2);
    }
  }
  // 2x2 crisp divider crosshairs & outer CAD frame
  x.strokeStyle = 'rgba(56,232,255,.62)'; x.lineWidth = 2.6;
  bpStrokePoly(x, [[-iw / 2 + 1, 0], [iw / 2 - 1, 0]]);
  bpStrokePoly(x, [[0, -ih / 2 + 1], [0, ih / 2 - 1]]);
  x.strokeStyle = 'rgba(56,232,255,.52)'; x.lineWidth = 2.4;
  x.strokeRect(-iw / 2 + 1, -ih / 2 + 1, iw - 2, ih - 2);
  // draw the 4 CAD wireframes
  drawWireBayesian(x, qCenters[0][0] - 22, qCenters[0][1] + 22, qHi[0]);
  drawWireDaliBridge(x, qCenters[1][0] + 10, qCenters[1][1] + 16, qHi[1]);
  drawWireBoeing737(x, qCenters[2][0] - 18, qCenters[2][1] + 24, qHi[2]);
  drawWireTitan(x, qCenters[3][0] + 16, qCenters[3][1] + 18, qHi[3]);
  // quadrant headers & monospace report tags
  const hdrs = [
    ['01 · BAYESIAN', 'UK MAIB 22/2026', '56 M SAILING SUPERYACHT', -iw / 2 + 40, -ih / 2 + 48, 'left'],
    ['02 · DALI / KEY BRIDGE', 'NTSB MIR-25-40', '984-FT CARGO SHIP', iw / 2 - 40, -ih / 2 + 48, 'right'],
    ['03 · FLIGHT 1282', 'NTSB AIR-25-04', 'BOEING 737-9 MAX', -iw / 2 + 40, ih / 2 - 66, 'left'],
    ['04 · TITAN', 'NTSB MIR-25-36', 'DEEP-SEA SUBMERSIBLE', iw / 2 - 40, ih / 2 - 66, 'right'],
  ];
  hdrs.forEach(([title, code, sub, hx, hy, align], q) => {
    x.textAlign = align; x.textBaseline = 'alphabetic';
    x.fillStyle = qHi[q] > .15 ? '#D4FDFF' : '#7FEFFF';
    x.font = `600 28px "${FONT.mono}"`; x.fillText(title, hx, hy);
    x.fillStyle = 'rgba(255,112,112,.92)';
    x.font = `600 20px "${FONT.mono}"`; x.fillText(code, hx, hy + 28);
    x.fillStyle = 'rgba(130,225,245,.66)';
    x.font = `500 17px "${FONT.mono}"`; x.fillText(sub, hx, hy + 52);
  });
  // 4 crimson 45-degree dogleg fault lines snapping into central warning node (0, 0)
  const snapT = e.snapT ?? .2344;
  const snapProg = clamp(.68 + .32 * eo(seg(t, 0, snapT)));
  // exact doglegs anchored directly at each wireframe's fault origin
  const fPaths = [
    [[-538, -168.5], [-290, -168.5], [-121.5, 0], [0, 0]],  // Bayesian mast/keel heel axis
    [[606, -204.5], [320, -204.5], [115.5, 0], [0, 0]],     // Dali bow / Pier 17 vector
    [[-379, 319.5], [-182, 319.5], [-182, 182], [0, 0]],    // 737 Row 26 door plug (4 bolts)
    [[485, 257.5], [220, 257.5], [220, 220], [0, 0]],       // Titan 5-layer delamination wall
  ];
  for (let q = 0; q < 4; q++) {
    const P = fPaths[q];
    // fault origin pulsing dot
    const [ox, oy] = P[0], r0 = 7 + 3 * Math.sin(t * 10 + q);
    x.fillStyle = 'rgba(255,46,46,.28)'; x.beginPath(); x.arc(ox, oy, r0 * 2.2, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#FF3838'; x.beginPath(); x.arc(ox, oy, r0, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#FFE8E8'; x.beginPath(); x.arc(ox, oy, 3.2, 0, Math.PI * 2); x.fill();
    // main crimson glowing line
    const pulseBoost = 1 + qHi[q] * .45;
    drawGlowLine(x, P, snapProg, '#FF2E2E', '#FF5544', 4.6, Math.min(1.25, pulseBoost));
    // traveling energy packet moving toward center node continuously
    const uFlow = ((t * .75 + q * .25) % 1) * snapProg;
    const fp = bpPointAt(P, uFlow);
    x.fillStyle = 'rgba(255,210,210,.95)'; x.beginPath(); x.arc(fp[0], fp[1], 4.8, 0, Math.PI * 2); x.fill();
  }
  // shockwave rings: on snapT AND on convergence lockT ("..." pause)
  for (const st of [snapT, e.lockT].filter(v => v != null)) {
    const dt = t - st;
    if (dt >= 0 && dt < 1.1) {
      const u = eo(dt / 1.1), rr = lerp(66, 360, u);
      x.strokeStyle = `rgba(255,62,62,${((1 - u) * .78).toFixed(3)})`;
      x.lineWidth = lerp(8, 2, u);
      x.beginPath(); x.arc(0, 0, rr, 0, Math.PI * 2); x.stroke();
    }
  }
  // central red warning node (always anchored cleanly at (0, 0))
  const hitGlow = t >= snapT ? Math.exp(-(t - snapT) * 3.5) : 0;
  const lockGlow = e.lockT != null && t >= e.lockT ? Math.exp(-(t - e.lockT) * 2.5) : 0;
  const breath = 1 + .05 * Math.sin(t * 7.5) + .16 * hitGlow + .22 * lockGlow;
  const nr = 72 * breath;
  const ng = x.createRadialGradient(0, 0, 12, 0, 0, nr * 2.1);
  ng.addColorStop(0, `rgba(255,46,46,${(.48 + .25 * Math.max(hitGlow, lockGlow)).toFixed(3)})`);
  ng.addColorStop(.55, 'rgba(255,36,36,.16)'); ng.addColorStop(1, 'rgba(255,36,36,0)');
  x.fillStyle = ng; x.beginPath(); x.arc(0, 0, nr * 2.1, 0, Math.PI * 2); x.fill();
  // rotating dashed outer hazard reticle
  x.save(); x.rotate(t * .42); x.setLineDash([14, 12]);
  x.strokeStyle = 'rgba(255,78,78,.82)'; x.lineWidth = 3.2;
  x.beginPath(); x.arc(0, 0, 88, 0, Math.PI * 2); x.stroke(); x.restore();
  // dark core disc + bold red rings
  x.fillStyle = 'rgba(8,14,24,.94)'; x.beginPath(); x.arc(0, 0, 70, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#FF2E2E'; x.lineWidth = 5.0; x.beginPath(); x.arc(0, 0, 70, 0, Math.PI * 2); x.stroke();
  x.strokeStyle = 'rgba(255,140,140,.55)'; x.lineWidth = 2.0; x.beginPath(); x.arc(0, 0, 58, 0, Math.PI * 2); x.stroke();
  // crisp warning triangle + exclamation
  x.fillStyle = 'rgba(255,46,46,.22)'; x.strokeStyle = '#FF4747'; x.lineWidth = 4.6; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(0, -37); x.lineTo(35, 25); x.lineTo(-35, 25); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#FFEBEB'; x.fillRect(-3.6, -15, 7.2, 23);
  x.beginPath(); x.arc(0, 15, 4.4, 0, Math.PI * 2); x.fill();
  x.restore();
}

// ---------------------------------------------------------------- stamp (rubber stamp impression)
function stampTexture(e) {
  const s = e.size || 140, lines = String(e.text || 'STAMP').split('\n');
  mctx.font = `900 ${s}px ${FONT.sans}`;
  const tw = Math.max(...lines.map(l => mctx.measureText(l).width));
  const lh = s * 1.12;
  const pw = Math.ceil(tw + s * .85), ph = Math.ceil(lh * lines.length + s * .52), pad = 12;
  const cv = document.createElement('canvas'); cv.width = pw + pad * 2; cv.height = ph + pad * 2; const x = cv.getContext('2d');
  x.translate(pad, pad); x.fillStyle = INK(e.color || 'red'); x.strokeStyle = INK(e.color || 'red');
  x.lineWidth = s * .085; x.beginPath(); x.roundRect(s * .06, s * .06, pw - s * .12, ph - s * .12, s * .11); x.stroke();
  x.lineWidth = s * .028; x.beginPath(); x.roundRect(s * .16, s * .16, pw - s * .32, ph - s * .32, s * .07); x.stroke();
  x.font = `900 ${s}px ${FONT.sans}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  const yStart = ph / 2 - ((lines.length - 1) * lh) / 2 + s * .03;
  lines.forEach((l, i) => x.fillText(l, pw / 2, yStart + i * lh));
  // rubber texture: pits and uneven inking
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-out'; const r = mulberry(e.seed || 99);
  for (let i = 0; i < 950; i++) { x.globalAlpha = .22 + r() * .55; x.beginPath(); x.arc(r() * cv.width, r() * cv.height, .6 + r() * 2.5, 0, Math.PI * 2); x.fill(); }
  for (let i = 0; i < 7; i++) { x.globalAlpha = .16 + r() * .18; x.filter = 'blur(10px)'; x.beginPath(); x.ellipse(r() * cv.width, r() * cv.height, 30 + r() * 80, 12 + r() * 30, r() * 3, 0, Math.PI * 2); x.fill(); }
  x.filter = 'none'; x.globalAlpha = 1;
  return { cv, w: cv.width, h: cv.height };
}
function drawStamp(x, e, t) {
  if (t < e.t) return; const u = seg(t, e.t, e.t + .07), T = e._tex;
  const sc = lerp(1.18, 1, eo(u)), [X, Y] = e.xy;
  const E = e.erase;
  if (!E || t <= E.t) {
    x.save(); x.translate(X, Y); x.rotate((e.rot || 0) * D2R); x.scale(sc, sc);
    x.globalAlpha = clamp(u * 1.6) * (e.alpha ?? .9); x.drawImage(T.cv, -T.w / 2, -T.h / 2); x.restore();
    return;
  }
  const q = bease(seg(t, E.t, E.t + (E.d || .45)), 2, 2.4);
  const ex = lerp(X - T.w * .65, X + T.w * .65, q);
  x.save(); x.beginPath(); x.rect(ex, Y - T.h, 1e5, T.h * 2); x.clip();
  x.translate(X, Y); x.rotate((e.rot || 0) * D2R); x.globalAlpha = e.alpha ?? .9; x.drawImage(T.cv, -T.w / 2, -T.h / 2); x.restore();
  x.save(); x.beginPath(); x.rect(-1e5, Y - T.h, ex + 1e5, T.h * 2); x.clip();
  x.translate(X, Y); x.rotate((e.rot || 0) * D2R); x.globalAlpha = (e.alpha ?? .9) * (E.ghost ?? .08); x.filter = 'blur(2.5px)';
  x.drawImage(T.cv, -T.w / 2, -T.h / 2); x.filter = 'none'; x.restore();
}

// ---------------------------------------------------------------- ink on the board
function inkStroke(x, path, lw, color, alpha = .9) {
  x.strokeStyle = color; x.lineWidth = lw; x.lineCap = 'round'; x.lineJoin = 'round';
  const a0 = x.globalAlpha; x.globalAlpha = a0 * alpha; x.stroke(path);
  x.globalAlpha = a0 * .1; x.strokeStyle = '#fff'; x.lineWidth = lw * .42; x.stroke(path); x.globalAlpha = a0;
}
function polyLen(P) { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; }
function polyPath(P, p) {
  const L = polyLen(P);
  let need = L * clamp(p), d = 0; const path = new Path2D(); path.moveTo(...P[0]); let tip = P[0], ang = 0;
  for (let i = 1; i < P.length; i++) {
    const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); ang = Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0]);
    if (d + l >= need) { const u = l ? (need - d) / l : 0; tip = [lerp(P[i - 1][0], P[i][0], u), lerp(P[i - 1][1], P[i][1], u)]; path.lineTo(...tip); break; }
    path.lineTo(...P[i]); d += l; tip = P[i];
  }
  return { path, tip, ang, L };
}
const inkProg = (e, t) => e.t == null ? 1 : seg(t, e.t, e.t + (e.d || .5));
function pt(q) { return typeof q === 'string' ? anchor(...q.split('.')) : q; }
function arrowHead(x, tip, ang, lw, col) {
  x.save(); x.translate(...tip); x.rotate(ang); x.strokeStyle = col; x.lineWidth = lw * .9; x.lineCap = 'round'; x.lineJoin = 'round';
  const a0 = x.globalAlpha; x.globalAlpha = a0 * .9;
  x.beginPath(); x.moveTo(-lw * 3.4, -lw * 1.9); x.lineTo(0, 0); x.lineTo(-lw * 3.4, lw * 1.9); x.stroke(); x.globalAlpha = a0; x.restore();
}
// marker lettering with a real font, revealed glyph by glyph in writing direction, with a slight
// hand: per-glyph tilt, baseline wobble and size jitter (seeded, so every frame agrees)
function writeLayout(e) {
  if (e._lay) return e._lay;
  const s = e.size || 160; mctx.font = `400 ${s}px "${FONT.marker}"`;
  const tr = (e.track ?? .02) * s, r = mulberry(e.seed || hash(e.text.length + (e.size || 1)) * 1e6 | 0);
  let x = 0; const g = [];
  for (const ch of e.text) { const w = mctx.measureText(ch).width; g.push({ ch, x, w, rot: (r() - .5) * 3.2, dy: (r() - .5) * s * .05, sc: 1 + (r() - .5) * .05, sp: ch === ' ' }); x += w + tr; }
  e._lay = { g, width: x - tr, s }; return e._lay;
}
export function writeBox(e) {
  const { width, s } = writeLayout(e), [X, Y] = pt(e.xy), x0 = e.align === 'center' ? X - width / 2 : e.align === 'right' ? X - width : X;
  return [[x0, Y - s * .86], [x0 + width, Y + s * .16]];
}
function drawWrite(x, e, t) {
  const p = inkProg(e, t); if (p <= 0) return null;
  const { g, width, s } = writeLayout(e), [X, Y] = pt(e.xy), col = INK(e.color);
  const x0 = e.align === 'center' ? -width / 2 : e.align === 'right' ? -width : 0;
  const n = g.filter(q => !q.sp).length; let idx = 0, tip = null;
  x.save(); x.translate(X, Y); if (e.rot) x.rotate(e.rot * D2R);
  x.font = `400 ${s}px "${FONT.marker}"`; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  for (const q of g) {
    if (q.sp) continue;
    const ci = clamp(p * n - idx); idx++; if (ci <= 0) break;
    x.save(); x.translate(x0 + q.x + q.w / 2, q.dy); x.rotate(q.rot * D2R); x.scale(q.sc, q.sc); x.translate(-q.w / 2, 0);
    if (ci < 1) {   // diagonal wipe through the glyph box, top-left to bottom-right
      const e0 = -s * .2, e1 = q.w + s * .9, k = lerp(e0, e1, ci);
      x.beginPath(); x.moveTo(-s, -s * 1.2); x.lineTo(k + s * .5, -s * 1.2); x.lineTo(k - s * .35, s * .4); x.lineTo(-s, s * .4); x.closePath(); x.clip();
      tip = [X + x0 + q.x + Math.min(q.w, Math.max(0, k)), Y - s * .35 + Math.sin(ci * 9) * s * .18];
    }
    x.globalAlpha = .9; x.fillStyle = col; x.fillText(q.ch, 0, 0);
    x.globalAlpha = .22; x.strokeStyle = col; x.lineWidth = s * .022; x.lineJoin = 'round'; x.strokeText(q.ch, 0, 0);   // ink pools at the edges
    x.restore();
  }
  x.restore();
  return tip;
}
function inkBBox(e) {
  if (e._bb) return e._bb;
  let P = [];
  if (e.kind === 'line' || e.kind === 'hatch') P = e.kind === 'hatch' ? e.strokes.flatMap(s => s.points) : e.points.map(pt);
  else if (e.kind === 'dim') P = [pt(e.from), pt(e.to)];
  else if (e.kind === 'write') { const b = writeBox(e); P = b; }
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
  e._bb = [Math.min(...xs) - 60, Math.min(...ys) - 60, Math.max(...xs) + 60, Math.max(...ys) + 60]; return e._bb;
}
function drawInkCore(x, e, t) {
  const p = inkProg(e, t); if (p <= 0 && e.kind !== 'hatch') return null;
  const col = INK(e.color), lw = e.lw || 12; let tip = null;
  if (e.kind === 'line') {
    const P = e.points.map(pt), r = polyPath(P, e.ease === 'linear' ? p : bease(p, e.ea ?? 2, e.eb ?? 2));
    x.save(); if (e.dash) x.setLineDash(e.dash); inkStroke(x, r.path, lw, col, e.alpha ?? .9); x.restore();
    if (e.arrow && p > .05) arrowHead(x, r.tip, r.ang, lw, col);
    tip = p < 1 ? r.tip : null;
  } else if (e.kind === 'hatch') {   // many short strokes, each with its own time
    for (const s of e.strokes) {
      const q = seg(t, s.t, s.t + (s.d || .12)); if (q <= 0) continue;
      const r = polyPath(s.points, eo(q)); inkStroke(x, r.path, s.lw || lw, INK(s.color || e.color), e.alpha ?? .75);
      if (q < 1) tip = r.tip;
    }
  } else if (e.kind === 'dim') {   // dimension: extension lines, line with arrowheads, drawn from A toward B
    const A = pt(e.from), B = pt(e.to), u = e.ease === 'linear' ? p : bease(p, e.ea ?? 2, e.eb ?? 2);
    for (const ex of e.ext || []) { const q = pt(ex); const P2 = new Path2D(); P2.moveTo(q[0], q[1]); P2.lineTo(q[0], q[2] ?? A[1] + 40); x.globalAlpha = clamp(p * 5); inkStroke(x, P2, lw * .4, INK(e.extColor || e.color), .6); x.globalAlpha = 1; }
    const r = polyPath([A, B], u); inkStroke(x, r.path, lw, col);
    const back = Math.atan2(A[1] - B[1], A[0] - B[0]);
    if (e.arrows !== false) { arrowHead(x, A, back, lw, col); if (u >= .999) arrowHead(x, B, back + Math.PI, lw, col); }
    else { const bar = q => { const P3 = new Path2D(); P3.moveTo(q[0], q[1] - lw * 2.6); P3.lineTo(q[0], q[1] + lw * 2.6); inkStroke(x, P3, lw, col); }; bar(A); if (u >= .999) bar(B); }
    tip = u < 1 ? r.tip : null;
  } else if (e.kind === 'write') {
    tip = drawWrite(x, e, t);
  } else if (e.kind === 'arc') {
    const [X, Y] = e.c, a0 = e.a0 * D2R, a1 = lerp(a0, e.a1 * D2R, bease(p, 2, 2.5));
    const path = new Path2D(); path.arc(X, Y, e.r, a0, a1, e.ccw); inkStroke(x, path, lw, col);
    tip = p < 1 ? [X + Math.cos(a1) * e.r, Y + Math.sin(a1) * e.r] : null;
  } else if (e.kind === 'ring') {   // a hand-drawn ring: a little more than one turn, slightly spiralling
    const [X, Y] = e.c, [rx, ry] = Array.isArray(e.r) ? e.r : [e.r, e.r], a0 = (e.start ?? -100) * D2R, turn = 1.07 * bease(p, 1.6, 2.4);
    const path = new Path2D(), n = Math.max(2, Math.ceil(72 * turn));
    for (let i = 0; i <= n; i++) { const u = i / n * turn, a = a0 + u * Math.PI * 2, g = 1 + (u - .5) * .06;
      const px = X + Math.cos(a) * rx * g, py = Y + Math.sin(a) * ry * g; i ? path.lineTo(px, py) : path.moveTo(px, py);
      if (i === n && p < 1) tip = [px, py]; }
    inkStroke(x, path, lw, col);
  } else if (e.kind === 'wake' && e.dir === 'side') {   // a side-view ship: a bow wave and a trail of short strokes on the water line
    const f = byId[e.follow], m = motion(f, t), { w } = printRect(f), k = clamp((t - e.t) / .4) * (e.out != null ? 1 - seg(t, e.out, e.out + .5) : 1);
    if (k <= 0) return null; const wl = e.y, sgn = e.sgn ?? 1, sx = m.X + sgn * w / 2;   // stern end
    x.globalAlpha = .7 * k;
    for (let i = 0; i < 6; i++) { const L0 = sx + sgn * (20 + i * 70 * k), P = new Path2D(); P.moveTo(L0, wl + 6 + i * 2); P.quadraticCurveTo(L0 + sgn * 25, wl + 2 + i * 3, L0 + sgn * 55, wl + 8 + i * 2.5); inkStroke(x, P, e.lw || 5, INK('water'), .8); }
    const bx = m.X - sgn * w / 2, B = new Path2D(); B.moveTo(bx - sgn * 10, wl - 6); B.quadraticCurveTo(bx - sgn * 40, wl + 4, bx - sgn * 70, wl + 8); inkStroke(x, B, e.lw || 5, INK('water'), .8);
    x.globalAlpha = 1;
  } else if (e.kind === 'wake') {   // two thin lines trailing the stern of a moving print
    const f = byId[e.follow], m = motion(f, t), { h } = printRect(f);
    const st = [m.X, m.Y - h / 2 + 8], k = clamp((t - e.t) / .6) * (e.out != null ? 1 - seg(t, e.out, e.out + .5) : 1);
    const len = (e.len || 380) * k; if (len < 4) return null;
    x.globalAlpha = .55;
    for (const sd of [-1, 1]) { const P = new Path2D(); P.moveTo(st[0] + sd * 18, st[1]); P.quadraticCurveTo(st[0] + sd * (36 + len * .12), st[1] - len * .55, st[0] + sd * (60 + len * .26), st[1] - len); inkStroke(x, P, e.lw || 6, INK('water'), .8); }
    x.globalAlpha = 1;
  }
  return tip;
}
function ghostCanvas(e) {
  if (e._ghost) return e._ghost;
  const [bx0, by0, bx1, by1] = inkBBox(e), pad = 32;
  const gw = Math.ceil(bx1 - bx0 + pad * 2), gh = Math.ceil(by1 - by0 + pad * 2);
  const cv = document.createElement('canvas'); cv.width = gw; cv.height = gh;
  const gx = cv.getContext('2d');
  gx.translate(-bx0 + pad, -by0 + pad);
  drawInkCore(gx, e, (e.t || 0) + (e.d || 1) + 10);
  const out = document.createElement('canvas'); out.width = gw; out.height = gh;
  const ox = out.getContext('2d');
  ox.filter = 'blur(3.5px)'; ox.drawImage(cv, 0, 0); ox.filter = 'none';
  e._ghost = { cv: out, x: bx0 - pad, y: by0 - pad, w: gw, h: gh };
  return e._ghost;
}
function drawInk(x, e, t) {
  const E = e.erase, a0 = x.globalAlpha;
  if (e.out != null && t > e.out) x.globalAlpha = a0 * (1 - seg(t, e.out, e.out + (e.outD || .4)));
  if (!E || t <= E.t) { const tp = drawInkCore(x, e, t); x.globalAlpha = a0; return tp; }
  // eraser pass: a soft band sweeps across; behind it only a pre-blurred ghost and haze remain
  const [bx0, by0, bx1, by1] = inkBBox(e), q = bease(seg(t, E.t, E.t + (E.d || .4)), 2, 2.4);
  const ex = lerp(bx0 - 120, bx1 + 120, q), gh = ghostCanvas(e);
  if (q < 1) { x.save(); x.beginPath(); x.rect(ex, by0 - 400, 1e5, by1 - by0 + 800); x.clip(); drawInkCore(x, e, t); x.restore(); }
  x.save(); x.beginPath(); x.rect(-1e5, by0 - 400, ex + 1e5, by1 - by0 + 800); x.clip();
  x.globalAlpha = a0 * (E.ghost ?? .075); x.drawImage(gh.cv, gh.x, gh.y, gh.w, gh.h);
  x.globalAlpha = a0 * .05; x.fillStyle = '#7d838a'; x.fillRect(bx0 - 40, by0 + 10, Math.max(0, ex - bx0 + 40), by1 - by0 - 20);
  x.restore(); x.globalAlpha = a0;
  return null;
}

// ---------------------------------------------------------------- board, frame, wall, tray
function drawBoard(x, c, k) {
  setT(x, c, 0, k);
  const b = scene.board;
  x.fillStyle = THEME.wall; x.fillRect(-9000, -9000, b.w + 18000, b.h + 18000);
  // the frame stands off the wall: layered soft drop shadow on the wall (zero CPU blur filter stall)
  x.save();
  for (let i = 0; i < 4; i++) {
    const p = 18 * (i + 1);
    x.fillStyle = `rgba(40,36,30,${(.16 - i * .03).toFixed(3)})`;
    x.fillRect(-40 - p, 10 - p * .5, b.w + 120 + p * 2, b.h + 120 + p * 1.6);
  }
  x.restore();
  x.drawImage(BOARD.c, 0, 0, b.w, b.h);
  const f = 44, grad = (x0, y0, x1, y1) => { const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#DADCDE'); g.addColorStop(.5, '#A9ADB2'); g.addColorStop(1, '#8B9095'); return g; };
  x.fillStyle = grad(0, -f, 0, 0); x.fillRect(-f, -f, b.w + 2 * f, f);
  x.fillStyle = grad(-f, 0, 0, 0); x.fillRect(-f, 0, f, b.h);
  x.fillStyle = grad(b.w + f, 0, b.w, 0); x.fillRect(b.w, 0, f, b.h);
  x.fillStyle = grad(0, b.h, 0, b.h + f); x.fillRect(-f, b.h, b.w + 2 * f, f);
  x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, 0, b.w, 3); x.fillRect(0, 0, 3, b.h);   // inner lip
}
function drawTray(x, c, k) {   // marker tray along the bottom edge: sticks out toward the camera
  const b = scene.board, z = 70; setT(x, c, z, k);
  const y0 = b.h + 4, g = x.createLinearGradient(0, y0, 0, y0 + 120);
  g.addColorStop(0, '#E6E8EA'); g.addColorStop(.22, '#B6BABF'); g.addColorStop(.6, '#9AA0A5'); g.addColorStop(1, '#6C7176');
  x.fillStyle = g; x.fillRect(-60, y0, b.w + 120, 120);
  x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(-60, y0 + 5, b.w + 120, 4);
  // markers and an eraser lying in the tray
  for (const mk of scene.tray || []) {
    x.save(); x.translate(mk.x, y0 + 52); x.rotate((mk.rot || 0) * D2R);
    if (mk.kind === 'eraser') {
      x.fillStyle = '#2B2E33'; x.beginPath(); x.roundRect(-150, -34, 300, 48, 8); x.fill();
      x.fillStyle = '#5A5F66'; x.fillRect(-150, -34, 300, 10); x.fillStyle = '#D9D6CF'; x.fillRect(-146, 10, 292, 10);
    } else {
      const L = 330, r = 21, col = INK(mk.color);
      const bg = x.createLinearGradient(0, -r, 0, r); bg.addColorStop(0, '#FAFAF8'); bg.addColorStop(.45, '#E5E5E2'); bg.addColorStop(1, '#9B9C9A');
      x.fillStyle = bg; x.beginPath(); x.roundRect(-L / 2, -r, L * .72, r * 2, r * .5); x.fill();
      const cg = x.createLinearGradient(0, -r, 0, r); cg.addColorStop(0, col); cg.addColorStop(1, '#111');
      x.fillStyle = cg; x.beginPath(); x.roundRect(-L / 2 + L * .7, -r * 1.08, L * .3, r * 2.16, r * .45); x.fill();
      x.fillStyle = col; x.fillRect(-L / 2 + L * .3, -r * .55, L * .22, r * 1.1);   // colour band on the barrel
      x.fillStyle = 'rgba(255,255,255,.45)'; x.fillRect(-L / 2 + 6, -r * .62, L * .62, 3);
    }
    x.restore();
  }
}
function lightOverlay(x, c, k, t) {
  const L = scene.light || { x: -1800, y: -2400, r: 15000, min: .8 };
  x.setTransform(k, 0, 0, k, 0, 0);
  const [lx, ly] = toScreen([L.x, L.y], 0, t, c), R = L.r * c.zoom;
  const g = x.createRadialGradient(lx, ly, R * .15, lx, ly, R);
  const lo = Math.round(255 * (L.min ?? .8));
  g.addColorStop(0, 'rgb(255,253,248)'); g.addColorStop(.55, 'rgb(246,243,236)'); g.addColorStop(1, `rgb(${lo},${lo - 2},${lo - 8})`);
  x.globalCompositeOperation = 'multiply'; x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (const sb of scene.shade || []) {   // a soft band of shade (a passing cloud) crossing the wall, anchored to the world
    if (t < sb.t0 - .5 || t > sb.t1 + .5) continue;
    const u = bease(seg(t, sb.t0, sb.t1), 1.6, 1.6), xw = lerp(sb.x0, sb.x1, u), ang = (sb.ang ?? -18) * D2R;
    const p0 = toScreen([xw - sb.w, (sb.y ?? 0)], 0, t, c), p1 = toScreen([xw + sb.w, (sb.y ?? 0)], 0, t, c);
    const cx = (p0[0] + p1[0]) / 2, half = Math.abs(p1[0] - p0[0]) / 2, fade = Math.min(seg(t, sb.t0 - .5, sb.t0 + .3), 1 - seg(t, sb.t1 - .3, sb.t1 + .5));
    x.save(); x.translate(cx, H / 2); x.rotate(ang);
    const gg = x.createLinearGradient(-half, 0, half, 0), a = sb.amt * fade, col = q => { const v = Math.round(255 * (1 - a * q)); return `rgb(${v},${v},${Math.min(255, v + 2)})`; };
    gg.addColorStop(0, col(0)); gg.addColorStop(.3, col(.7)); gg.addColorStop(.5, col(1)); gg.addColorStop(.7, col(.7)); gg.addColorStop(1, col(0));
    x.fillStyle = gg; x.fillRect(-half, -H * 1.5, half * 2, H * 3); x.restore();
  }
  const v = x.createRadialGradient(W * .5, H * .47, H * .38, W * .5, H * .5, H * 1.08);
  v.addColorStop(0, 'rgb(255,255,255)'); v.addColorStop(1, 'rgb(208,205,199)');
  x.fillStyle = v; x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = 'source-over';
  // sheen: a soft window reflection that slides at a different rate than the board (it is a reflection)
  const sx = W * .6 - (c.x * c.zoom * .16) % (W * 2.4), sy = -(c.y * c.zoom * .1) % H;
  x.save(); x.translate(sx, sy + H * .4); x.rotate(-.42);
  const sg = x.createLinearGradient(-W * .33, 0, W * .33, 0);
  sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, `rgba(255,255,255,${scene.sheen ?? .08})`); sg.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = sg; x.fillRect(-W * .33, -H * 2, W * .66, H * 4); x.restore();
}

// ---------------------------------------------------------------- frame composition
let layers = null;
function layer(i, sw, sh) {
  layers = layers || [];
  if (!layers[i] || layers[i].width !== sw || layers[i].height !== sh) { const c = document.createElement('canvas'); c.width = sw; c.height = sh; layers[i] = c; }
  const x = layers[i].getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, sw, sh); x.globalAlpha = 1; x.filter = 'none'; x.globalCompositeOperation = 'source-over';
  return x;
}
const dofBlur = (c, z) => (c.ap || 0) * c.zoom * Math.abs(z - (c.focus ?? 0)) / 10;
const SHUTTER = 1 / 48;   // 180° at 24 fps
export function screenSpeed(t) {   // px the frame content moves during one shutter interval
  const c0 = camAt(t - SHUTTER / 2), c1 = camAt(t + SHUTTER / 2); let m = 0;
  for (const sp of [[W / 2, H / 2], [80, 80], [W - 80, H - 80], [80, H - 80], [W - 80, 80]]) {
    const w = toWorld(sp, 0, c0), q = toScreen(w, 0, 0, c1); m = Math.max(m, Math.hypot(q[0] - sp[0], q[1] - sp[1]));
  }
  return m;
}
let acc = null;
export function renderScene(canvas, t) {
  const sp = screenSpeed(t), mb = (scene.mb || []).find(r => t >= r.t0 && t <= r.t1);
  const n = Math.min(7, Math.max(sp > 3 ? Math.ceil(sp / 4) + 1 : 1, mb ? mb.n || 4 : 1));
  const sw = canvas.width, sh = canvas.height, k = Math.min(sw / W, sh / H);
  if (n > 1) {
    if (!acc || acc.width !== sw || acc.height !== sh) { acc = document.createElement('canvas'); acc.width = sw; acc.height = sh; }
    const ax = acc.getContext('2d'); ax.setTransform(1, 0, 0, 1, 0, 0); ax.clearRect(0, 0, sw, sh);
    for (let i = 0; i < n; i++) { renderCore(canvas, t + (i / (n - 1) - .5) * SHUTTER); ax.globalAlpha = 1 / (i + 1); ax.drawImage(canvas, 0, 0); }
    const out = canvas.getContext('2d'); out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = 1; out.drawImage(acc, 0, 0);
  } else renderCore(canvas, t);
  drawSub(canvas.getContext('2d'), t, k);
}
function renderCore(canvas, t) {
  const sw = canvas.width, sh = canvas.height, k = Math.min(sw / W, sh / H);
  const c = camAt(t); const tips = [];
  // 0: board, ink (multiply), shadows
  const L0 = layer(0, sw, sh);
  drawBoard(L0, c, k);
  setT(L0, c, 0, k); L0.globalCompositeOperation = 'multiply';
  for (const e of els) if (e.type === 'ink' && !e.onPrint) { const tp = drawInk(L0, e, t); if (tp && e.tip !== false) tips.push([tp, e.color, e.lw || 12]); }
  L0.globalCompositeOperation = 'source-over';
  for (const e of els) {
    if (!['print', 'blueprint', 'tag', 'magnet', 'ruler', 'card'].includes(e.type)) continue;
    const m = motion(e, t); if (!m.vis || m.a <= 0) continue;
    L0.save();
    if (e.type === 'print') drawPrintShadow(L0, e, m, c, k); else if (e.type === 'blueprint') drawBlueprintShadow(L0, e, m, c, k);
    else if (e.type === 'magnet') drawMagnetShadow(L0, e, m, c, k);
    else if (e.type === 'ruler') drawRulerShadow(L0, e, m, c, k); else if (e.type === 'card') drawCardShadow(L0, e, m, c, k); else drawTagShadow(L0, e, m, c, k);
    L0.restore();
  }
  setT(L0, c, 0, k);
  for (const [p, col, lw] of tips) { L0.fillStyle = INK(col); L0.globalAlpha = .95; L0.beginPath(); L0.arc(p[0], p[1], Math.max(6, lw * .62), 0, Math.PI * 2); L0.fill(); L0.globalAlpha = 1; }
  // 1: blueprint plates, prints, then ink and stamps that sit on top of them
  const L1 = layer(1, sw, sh), L2 = layer(2, sw, sh);
  for (const e of els) { if (e.type !== 'blueprint') continue; const m = motion(e, t); if (!m.vis || m.a <= 0) continue; L1.save(); drawBlueprint(L1, e, m, c, k, t); L1.restore(); }
  for (const e of els) { if (e.type !== 'print') continue; const m = motion(e, t); if (!m.vis || m.a <= 0) continue; L1.save(); drawPrint(L1, e, m, c, k); L1.restore(); }
  setT(L1, c, 10, k); L1.globalCompositeOperation = 'multiply';
  for (const e of els) { if (e.type === 'ink' && e.onPrint) drawInk(L1, e, t); else if (e.type === 'stamp') drawStamp(L1, e, t); }
  L1.globalCompositeOperation = 'source-over';
  // 2: ruler, tags, card, magnets (in list order)
  for (const e of els) {
    if (!['tag', 'magnet', 'ruler', 'card'].includes(e.type)) continue; const m = motion(e, t); if (!m.vis || m.a <= 0) continue;
    L2.save();
    if (e.type === 'magnet') drawMagnet(L2, e, m, c, k); else if (e.type === 'ruler') drawRuler(L2, e, m, c, k); else if (e.type === 'card') drawCard(L2, e, m, c, k); else drawTag(L2, e, m, c, k, t);
    L2.restore();
  }
  // 3: foreground (the tray)
  const L3 = layer(3, sw, sh); if (scene.board.tray !== false) drawTray(L3, c, k);
  const out = canvas.getContext('2d'); out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = 1; out.globalCompositeOperation = 'source-over';
  const comp = (cv, z) => { const b = dofBlur(c, z) * k; out.filter = b > .35 ? `blur(${b.toFixed(2)}px)` : 'none'; out.drawImage(cv, 0, 0); out.filter = 'none'; };
  comp(layers[0], 0); comp(layers[1], 10); comp(layers[2], 20); comp(layers[3], 70);
  lightOverlay(out, c, k, t);
}

// ---------------------------------------------------------------- subtitles: English single-line frosted acrylic strip (STYLE.md §4)
export const SUB = { en: 36, safe: 1500, padX: 30, padY: 16, bottom: 40 };
const subFontEn = () => `500 ${SUB.en}px ${FONT.sans}`;
export function measureSub(s) {
  const txt = s.en ?? s.text ?? '';
  mctx.font = subFontEn(); const we = mctx.measureText(txt).width;
  return { we };
}
export function subBox(s) {
  const { we } = measureSub(s), w = we + SUB.padX * 2 + 14, h = SUB.padY * 2 + SUB.en * 1.18;
  return { x: W / 2 - w / 2, y: H - SUB.bottom - h, w, h };
}
function drawSub(x, t, k) {
  if (scene.nosubs) return;
  const s = (scene.subs || []).find(q => t >= q.t0 && t < q.t1); if (!s) return;
  const txt = s.en ?? s.text ?? '';
  const a = Math.min(seg(t, s.t0, s.t0 + .1), 1 - seg(t, s.t1 - .1, s.t1));
  const b = subBox(s);
  x.setTransform(k, 0, 0, k, 0, 0); x.globalAlpha = a;
  x.save(); x.shadowColor = 'rgba(20,18,14,.18)'; x.shadowBlur = 14; x.shadowOffsetY = 3;
  x.fillStyle = 'rgba(251,250,246,.92)'; x.beginPath(); x.roundRect(b.x, b.y, b.w, b.h, 10); x.fill(); x.restore();
  x.globalAlpha = a; x.strokeStyle = 'rgba(30,30,30,.10)'; x.lineWidth = 1.5; x.beginPath(); x.roundRect(b.x, b.y, b.w, b.h, 10); x.stroke();
  x.fillStyle = THEME.blue; x.fillRect(b.x + 14, b.y + SUB.padY + 2, 4, b.h - SUB.padY * 2 - 4);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.letterSpacing = '0px';
  x.font = subFontEn(); x.fillStyle = THEME.graphite; x.fillText(txt, W / 2 + 6, b.y + b.h * .52);
  x.globalAlpha = 1;
}
export function subCheck() {   // every cue must fit on one line inside the 1,500 px safe width
  return (scene.subs || []).map((s, i) => {
    const en = s.en ?? s.text ?? '';
    const { we } = measureSub(s);
    return { i, en, we: Math.round(we), safe: SUB.safe, ok: we < SUB.safe && !/\n/.test(en) };
  });
}

// ---------------------------------------------------------------- readcheck + sound events
export function sceneTexts(t) {
  const out = [], c = camAt(t);
  const box = (id, text, pts, z, pass = false) => {
    const sp = pts.flatMap(p => [toScreen(p, z, t, c), toScreen([p[0], pts[1 - pts.indexOf(p)][1]], z, t, c)]);
    const xs = sp.map(p => p[0]), ys = sp.map(p => p[1]);
    out.push({ id, text, pass, x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) });
  };
  for (const e of els) {
    if (e.type === 'tag' && e.text) {
      const m = motion(e, t); if (!m.vis || m.a < .5) continue; if (e.arrive && t < e.arrive.t + .25) continue;
      const { w, h, off } = tagGeom(e); box(e.id || e.text, e.text, [[m.X + off[0], m.Y + off[1]], [m.X + off[0] + w, m.Y + off[1] + h]], m.z);
    } else if (e.type === 'ink' && e.kind === 'write') {
      if (e.t != null && t < e.t) continue; if (e.out != null && t > e.out) continue; if (e.erase && t > e.erase.t) continue;
      box(e.id || e.text, e.text, writeBox(e), e.onPrint ? 10 : 0);
    } else if (e.type === 'stamp') {
      if (t < e.t) continue; if (e.erase && t > e.erase.t) continue;
      const hw = (e._tex?.w || (e.size || 140) * 2) / 2, hh = (e._tex?.h || (e.size || 140) * 1.2) / 2;
      box(e.id || 'stamp', String(e.text).replace(/\n/g, ' '), [[e.xy[0] - hw, e.xy[1] - hh], [e.xy[0] + hw, e.xy[1] + hh]], 0);
    } else if (e.type === 'card') {
      const m = motion(e, t); if (!m.vis) continue;
      (e.lines || []).forEach((l, i) => { if (l.text) box((e.id || 'card') + ':' + i, l.text, cardLineBox(e, l, m), m.z, l.pass_); });   // pass_: fine-print credits, not timed
    }
  }
  return out;
}
export function resCheck(t) {   // for every print in frame: photo pixels per screen pixel (must stay ≥ 1)
  const c = camAt(t), out = [];
  for (const e of els) {
    if (e.type !== 'print') continue; const m = motion(e, t); if (!m.vis || m.a <= 0) continue;
    const { o, w, h } = printRect(e), s = c.zoom * Pz(c, m.z);
    const pts = [[m.X - w / 2, m.Y - h / 2], [m.X + w / 2, m.Y + h / 2]].map(p => toScreen(p, m.z, t, c));
    const x0 = Math.min(pts[0][0], pts[1][0]), x1 = Math.max(pts[0][0], pts[1][0]), y0 = Math.min(pts[0][1], pts[1][1]), y1 = Math.max(pts[0][1], pts[1][1]);
    if (x1 < 0 || x0 > W || y1 < 0 || y0 > H) continue;
    let ratio = (o.img.naturalWidth / w) / s, note = '';
    const st = o.meta.stretch;
    if (st && st.region) {   // a stretched span has fewer real pixels across: count only if it is in frame
      const rx0 = x0 + (x1 - x0) * st.region[0], rx1 = x0 + (x1 - x0) * st.region[1];
      if (rx1 > 0 && rx0 < W) { ratio /= st.k; note = 'stretched span in frame'; }
    }
    out.push({ id: e.id, ratio, note });
  }
  return out;
}
export function sceneEvents() { return scene.ev || []; }
