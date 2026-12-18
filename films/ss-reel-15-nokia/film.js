// Silicon Sagas Reel 15 — Nokia rise and fall (iso-infographic, 1080x1920, 30 s).
// One floating iso board (portrait: long in screen-vertical v=x+y), seven stations
// down a dashed route: 4-in-10 hook -> 1865 pulp mill -> 3310 -> 1100 Isotype grid
// -> 2007 peak + glass slab -> share drain 33->2 of 100 -> deal crate off, tower
// stays -> camera travels back to the hook framing (seamless loop).
import { Iso, PAL, tri, pin, clamp, lerp, seg, ss, eo, eio, back, mix, hex, rgb } from './engine.js';

const W = 1080, H = 1920, DUR = 30;
const g = document.getElementById('c').getContext('2d');
const iso = new Iso(g, W, H);

const INK = '#22303A', BLUE = '#1763C6', DBLUE = '#0F4C9C', GREY = '#AEB8BC',
  CREAM = '#F7F1DF', PLATE = '#FCF9F0', GREEN = '#5E8C4A', MUST = '#E3B34E',
  CORAL = '#CF5140', WOOD = '#B07B4F', GLASS = '#33424E', SCREEN = '#B9D2A8';

// u = x-y (screen horizontal), v = x+y (screen vertical)
const XY = (u, v) => [(v + u) / 2, (v - u) / 2];
const desatHex = (c, f) => { const r = rgb(c), l = r[0] * .3 + r[1] * .55 + r[2] * .15; return hex(mix(r, mix([l, l, l], '#E9DFCB', .45), f)); };
const T = (c, f = 1) => tri(desatHex(c, (1 - f) * .86));           // focus+context by palette
const C = (c, f = 1) => desatHex(c, (1 - f) * .86);

// station centres (v) and focus windows [in, out]
const ST = { hook: -42, mill: -28, h3310: -14, h1100: 0, peak: 14, share: 28, deal: 42 };
const FOCUS = { hook: [-9, 3.64], mill: [3.64, 6.70], h3310: [6.70, 10.11], h1100: [10.11, 14.68], peak: [14.68, 18.56], share: [18.56, 22.49], deal: [22.49, 26.30] };
function focus(name, t) {
  if (name === 'hook' && t > 26.3) return ss(seg(t, 26.3, 28.6));
  const [a, b] = FOCUS[name];
  return ss(seg(t, a - .55, a + .55)) * (1 - ss(seg(t, b - .55, b + .55))) + (name === 'hook' ? ss(seg(t, 26.3, 28.6)) * 0 : 0);
}

// camera: [t, v, k, z] — world centre + log zoom, projection never rotates
const CAMK = [
  [0.0, ST.hook, 66, 2.0], [3.5, ST.hook - .4, 70, 2.05],
  [4.5, ST.mill, 62, 2.0], [6.6, ST.mill - .3, 66, 2.05],
  [7.6, ST.h3310, 60, 2.3], [10.0, ST.h3310 - .3, 64, 2.35],
  [11.1, ST.h1100, 56, 2.0], [14.55, ST.h1100 - .3, 59, 2.05],
  [15.65, ST.peak, 58, 2.1], [18.45, ST.peak - .3, 61, 2.15],
  [19.55, ST.share, 54, 1.7], [22.35, ST.share - .3, 57, 1.75],
  [23.6, ST.deal, 56, 2.4], [26.3, ST.deal - .3, 59, 2.45],
  [29.55, ST.hook, 66, 2.0], [30.0, ST.hook, 66, 2.0],
];
function camAt(t) {
  t = clamp(t, 0, DUR);
  let i = 0; while (i < CAMK.length - 2 && t > CAMK[i + 1][0]) i++;
  const a = CAMK[i], b = CAMK[i + 1], s = eio(seg(t, a[0], b[0]));
  const v = lerp(a[1], b[1], s), k = Math.exp(lerp(Math.log(a[2]), Math.log(b[2]), s)), z = lerp(a[3], b[3], s);
  const [x, y] = XY(0, v); iso.cam = { x, y, z, k };
  return { v, k };
}

// ---------- props ----------
function phone(u, v, z, s, color, f, o = {}) {
  const [cx, cy] = XY(u, v), w = 1.5 * s * (o.sqx || 1), d = .44 * s, h = 3.0 * s * (o.sqz || 1);
  iso.box(cx - w / 2, cy - d / 2, z, w, d, h, T(color, f), {
    bias: o.bias || 0,
    decal: (I) => {
      const fy = cy + d / 2 + .015, x0 = cx - w / 2, zz = z;
      const rect = (rx, rz, rw, rh, c) => I.poly([I.L(rx, fy, rz), I.L(rx + rw, fy, rz), I.L(rx + rw, fy, rz + rh), I.L(rx, fy, rz + rh)], C(c, f));
      rect(cx - .09 * s, zz + h - .22 * s, .18 * s, .07 * s, INK);                       // earpiece
      rect(cx - .52 * s, zz + h - 1.18 * s, 1.04 * s, .86 * s, o.screen || SCREEN);       // screen
      if (o.snake !== undefined) {                                                        // snake blocks
        const cw = 1.04 * s / 8, ch = .86 * s / 6, path = [[1, 2], [2, 2], [3, 2], [3, 3], [4, 3], [5, 3], [5, 2], [6, 2], [6, 1], [5, 1], [4, 1], [4, 0]];
        for (let i = 0; i < 5; i++) { const p = path[(o.snake + i) % path.length]; rect(cx - .52 * s + p[0] * cw + cw * .12, zz + h - 1.18 * s + p[1] * ch + ch * .12, cw * .76, ch * .76, i === 4 ? DBLUE : '#2E5E33'); }
        const fd = path[(o.snake + 7) % path.length]; rect(cx - .52 * s + fd[0] * cw + cw * .3, zz + h - 1.18 * s + fd[1] * ch + ch * .3, cw * .4, ch * .4, CORAL);
      }
      if (o.keys !== false) for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++)
        rect(cx - .45 * s + c * .34 * s, zz + h - 1.62 * s - r * .3 * s, .24 * s, .17 * s, o.key || '#E8EDF0');
    },
  });
}
function slab(u, v, z, s, f) { // generic glass touchscreen, no logo/UI
  const [cx, cy] = XY(u, v), w = 1.7 * s, d = .2 * s, h = 3.6 * s;
  iso.box(cx - w / 2, cy - d / 2, z, w, d, h, T(GLASS, f), {
    decal: (I) => {
      const fy = cy + d / 2 + .015;
      I.poly([I.L(cx - .72 * s, fy, z + .35 * s), I.L(cx + .72 * s, fy, z + .35 * s), I.L(cx + .72 * s, fy, z + h - .35 * s), I.L(cx - .72 * s, fy, z + h - .35 * s)], C('#9FC6D8', f));
      I.poly([I.L(cx - .72 * s, fy, z + h - .35 * s), I.L(cx - .1 * s, fy, z + h - .35 * s), I.L(cx - .55 * s, fy, z + .35 * s), I.L(cx - .72 * s, fy, z + .35 * s)], C('#D7ECF4', f));
    },
  });
}
function tree(u, v, s, f, sway) {
  const [x, y] = XY(u, v);
  iso.cyl(x, y, 0, .14 * s, .8 * s, T(WOOD, f), { n: 8 });
  iso.cone(x + sway, y, .7 * s, .85 * s, 1.7 * s, T(GREEN, f), { n: 10 });
  iso.cone(x + sway * 1.4, y, 1.7 * s, .6 * s, 1.4 * s, T('#6E9E57', f), { n: 10 });
}
function plate(vc, f, hu = 6.6, hv = 5.0) {
  const pts = [[-hu, vc - hv], [hu, vc - hv], [hu, vc + hv], [-hu, vc + hv]].map(p => XY(p[0], p[1]));
  iso.flat(pts, .02, C(PLATE, Math.max(f, .18)), { depth: vc + 60 });
  iso.line3([...pts, pts[0]].map(p => [p[0], p[1], .05]), C(INK, Math.max(f, .3)), 2, { dash: [9, 7], a: .5, depth: vc + 61 });
}

// ---------- stations ----------
function drawHook(t, f) {
  plate(ST.hook, f);
  const blue = new Set([0, 2, 5, 7]);
  for (let i = 0; i < 10; i++) {
    const row = i < 5 ? 0 : 1, col = i % 5, u = -5.6 + col * 2.65 + row * 1.3, v = ST.hook - 3.0 + row * 6.0;
    const bob = Math.sin(t / 2.5 * Math.PI * 2 + i * .7) * .05;
    let pulse = 0;
    if (blue.has(i)) {
      const j = [...blue].indexOf(i);
      pulse = Math.sin(Math.PI * clamp((t - .25 - j * .22) / .8)) * (t < 3.6 ? 1 : 0)
            + Math.sin(Math.PI * clamp((t - 28.1 - j * .22) / .8)) * (t > 27 ? 1 : 0);
    }
    phone(u, v, .1 + bob + Math.max(0, pulse) * .35, 1.08 + Math.max(0, pulse) * .1, blue.has(i) ? BLUE : GREY, f, { key: blue.has(i) ? '#DCE9F7' : '#EEF1F2' });
  }
}
function drawMill(t, f) {
  const vc = ST.mill; plate(vc, f);
  const [fx, fy] = XY(-2.6, vc - .6);
  iso.box(fx - 2.2, fy - 1.6, 0, 4.4, 3.2, 2.9, T('#E0A173', f));                       // mill hall
  iso.roof(fx - 2.2, fy - 1.6, 2.9, 4.4, 3.2, 1.05, T('#A9714F', f), { ridge: 'x', over: .25 });
  const [chx, chy] = XY(-6.4, vc - 2.2);
  iso.cyl(chx, chy, 0, .55, 4.4, T('#B96A4E', f), { n: 14 });                            // chimney
  iso.cyl(chx, chy, 4.4, .68, .35, T('#8A5A44', f), { n: 14 });
  for (let i = 0; i < 3; i++) {                                                          // smoke, 3 s cycle
    const p = ((t / 3) + i / 3) % 1;
    iso.sphere(chx + p * 1.6, chy - p * .8, 5.1 + p * 2.0, .35 + p * .75, T('#FFFFFF', Math.max(f, .4)), { hi: false });
  }
  for (let i = 0; i < 4; i++) {                                                          // log pile
    const [lx, ly] = XY(3.0 + (i % 2) * .1, vc + 1.2 + i * .95);
    iso.cyl(lx - 1.3, ly, .42, .42, 2.6, T(WOOD, f), { axis: 'x', n: 12, capColor: C('#E3C298', f) });
  }
  const [sx, sy] = XY(4.9, vc - 2.6);
  iso.cyl(sx, sy, 0, .95, .5, T(MUST, f), { n: 18 });                                    // cable spool
  iso.cyl(sx, sy, .5, .62, .55, T(INK, f), { n: 18 });
  iso.cyl(sx, sy, 1.05, .95, .5, T(MUST, f), { n: 18 });
  for (const [bu, bv] of [[.6, vc + 2.6], [1.7, vc + 2.9]]) {                            // rubber boots
    const [bx, by] = XY(bu, bv);
    iso.box(bx - .3, by - .3, 0, .6, .6, 1.15, T('#33523F', f));
    iso.box(bx - .3, by - .3, 0, 1.05, .6, .42, T('#33523F', f));
  }
  tree(-5.6, vc + 2.4, 1.15, f, Math.sin(t / 3 * Math.PI * 2) * .05);
  tree(5.7, vc - 2.8, 1.3, f, Math.sin(t / 3 * Math.PI * 2 + 1) * .05);
  tree(5.9, vc + 2.2, .95, f, Math.sin(t / 3 * Math.PI * 2 + 2) * .05);
}
function draw3310(t, f) {
  const vc = ST.h3310; plate(vc, f);
  const bounce = Math.abs(Math.sin(Math.PI * clamp((t - 7.0) / .9))) * (t > 6.7 && t < 8.2 ? 1 : 0);
  const sq = t > 7.85 && t < 8.25 ? Math.sin((t - 7.85) / .4 * Math.PI) : 0;
  phone(-2.7, vc, .1 + bounce * .8, 1.82, '#3E6FB5', f, { snake: Math.floor(t / .25) % 12, sqz: 1 - sq * .12, sqx: 1 + sq * .08, screen: '#C4D8AC' });
  for (let i = 0; i < 3; i++) phone(2.2 + i * 1.9, vc + 1.6 - i * .4, .1, .95, i === 1 ? BLUE : '#7FA8D8', f);
  const [tx, ty] = XY(3.6, vc - 2.6);                                                    // durability anvil block
  iso.box(tx - 1.5, ty - .8, 0, 3, 1.6, .8, T('#9AA6AB', f));
  iso.box(tx - .9, ty - .55, .8, 1.8, 1.1, .55, T('#7E8B91', f));
}
function draw1100(t, f) {
  const vc = ST.h1100; plate(vc, f, 7.2, 5.4);
  phone(-4.6, vc - .4, .1, 1.55, '#2E5E9E', f, { screen: '#B9D2A8' });
  for (let i = 0; i < 25; i++) {                                                         // Isotype: 1 icon = 10M
    const col = i % 5, row = (i / 5) | 0, u = -.9 + col * 1.75, v = vc - 4.0 + row * 2.0;
    const p = back(seg(t, 10.55 + i * .11, 11.0 + i * .11), 2.2);
    if (p <= .02) continue;
    phone(u, v, .1 + (1 - clamp(p)) * 1.6, .6 * clamp(p, .02, 1.15), i % 5 === 4 ? DBLUE : BLUE, f, {});
  }
}
function drawPeak(t, f) {
  const vc = ST.peak; plate(vc, f);
  const heights = [1.6, 2.2, 2.9, 3.7, 4.6, 5.6];
  heights.forEach((hh, i) => {
    const u = -5.4 + i * 1.75, grow = eo(seg(t, 15.0 + i * .16, 15.9 + i * .16));
    const [x, y] = XY(u, vc + .8);
    iso.box(x - .62, y - .3, 0, 1.24, .6, Math.max(.12, hh * grow), T(i === 5 ? DBLUE : BLUE, f), {
      decal: (I) => { const fy = y + .315; I.poly([I.L(x - .4, fy, hh * grow - .75), I.L(x + .4, fy, hh * grow - .75), I.L(x + .4, fy, hh * grow - .25), I.L(x - .4, fy, hh * grow - .25)], C(SCREEN, f)); },
    });
  });
  const arrive = eio(seg(t, 16.3, 17.7));
  slab(lerp(11.5, 5.0, arrive), vc + 1.9, .1 + Math.sin(arrive * Math.PI) * .5, 1.25, f);
  tree(-6.0, vc - 2.8, 1.0, f, 0); tree(-6.3, vc + 2.9, .9, f, 0);
}
function drawShare(t, f) {
  const vc = ST.share; plate(vc, f, 7.6, 7.0);
  iso.flat([[-5.3, vc - 5.9], [6.5, vc - 5.9], [6.5, vc + 5.9], [-5.3, vc + 5.9]].map(p => XY(p[0], p[1])), .03, C('#E9E0C8', Math.max(f, .3)), { depth: vc + 62 });
  for (let i = 0; i < 100; i++) {                                                        // 100 tiles = 100%
    const col = i % 10, row = (i / 10) | 0, u = -4.4 + col * 1.12, v = vc - 5.0 + row * 1.12;
    const lit = i < 33, drainAt = 19.3 + (32 - Math.min(i, 32)) * .065;
    const gone = lit && i >= 2 && t > drainAt;
    const colHex = !lit ? '#B4C2C0' : gone ? '#9FB0AE' : BLUE;
    const pts = [[u - .44, v - .44], [u + .44, v - .44], [u + .44, v + .44], [u - .44, v + .44]].map(p => XY(p[0], p[1]));
    if (lit && !gone) iso.prism(pts, 0, .42, T(colHex, f));
    else iso.flat(pts, .04, C(colHex, f), { depth: vc + 63 + row * .1 });
  }
  const arrive = eio(seg(t, 19.0, 20.0));                                                // Windows Phone slab
  slab(lerp(12.5, 6.7, arrive), vc + 1.4, .1, .95, f);
}
function drawDeal(t, f) {
  const vc = ST.deal; plate(vc, f);
  const [tx, ty] = XY(-4.2, vc - .5);                                                    // networks tower
  const leg = [[-.9, -.9], [.9, -.9], [.9, .9], [-.9, .9]];
  for (const [lx, ly] of leg) iso.line3([[tx + lx, ty + ly, 0], [tx + lx * .3, ty + ly * .3, 6.4]], C('#5B7183', f), 5);
  for (let i = 1; i <= 3; i++) {
    const z = i * 1.6, s = lerp(1, .3, z / 6.4);
    iso.line3([...leg, leg[0]].map(p => [tx + p[0] * s, ty + p[1] * s, z]), C('#5B7183', f), 3);
    iso.line3([[tx - .9 * s, ty - .9 * s, z - 1.6], [tx + .9 * s, ty + .9 * s, z]], C('#8AA2B5', f), 2);
  }
  iso.box(tx - 1.15, ty - .28, 5.9, 2.3, .56, .5, T(DBLUE, f));                          // antenna panel
  iso.cyl(tx, ty, 6.4, .09, 1.5, T(INK, f), { n: 8 });
  iso.sphere(tx, ty, 8.05, .3, T(CORAL, f));
  const cu = lerp(1.6, 12.5, eio(seg(t, 23.5, 25.7)));                                   // phone crate carried off
  const [cx, cy] = XY(cu, vc + .6);
  iso.box(cx - 1.9, cy - 1.3, 0, 3.8, 2.6, .35, T(WOOD, f));
  iso.box(cx - 1.9, cy + 1.05, .35, 3.8, .25, 1.25, T(WOOD, f));
  iso.box(cx + 1.65, cy - 1.3, .35, .25, 2.6, 1.25, T('#96683F', f));
  iso.box(cx - 1.9, cy - 1.3, .35, .25, 2.6, 1.25, T('#96683F', f));
  phone(cu - .9, vc + .4, .5, .85, BLUE, f, { keys: false });
  phone(cu + .8, vc + .9, .5, .85, '#7FA8D8', f, { keys: false });
  tree(5.8, vc - 2.9, 1.05, f, 0); tree(-6.1, vc + 2.7, .9, f, 0);
}

// ---------- readings + captions (screen space, safe zone) ----------
const READINGS = [
  [0.25, 3.50, 'NOKIA · 2007', '4 IN 10 PHONES', 'about 40% of all phones sold'],
  [3.75, 6.55, '1865 · FINLAND', 'PULP MILL', 'later rubber boots and cables'],
  [6.85, 9.95, 'NOKIA 3310 · 2000', '~126M SOLD', 'the phone that would not break'],
  [10.30, 14.50, 'NOKIA 1100 · 2003', '~250M SOLD', 'best-selling phone ever · 1 icon = 10M'],
  [14.85, 18.40, 'PEAK YEAR · 2007', '~437M PHONES', 'iPhone arrived: 1.4M sold that year'],
  [18.75, 22.35, 'SMARTPHONE SHARE', '1/3 → <3%', '2010 to 2013 · Windows Phone from 2011'],
  [22.65, 25.95, 'MICROSOFT DEAL · 2013', '€5.44BN', 'phones sold · closed April 2014'],
  [26.25, 28.95, 'NETWORKS', 'NOKIA LIVES ON', 'the company carried on'],
];
const SUB_END = { v1: 3.64, v2: 6.70, v3: 10.11, v4: 14.68, v5: 18.56, v6: 22.49, v7: 27.15 };
let LINES = [], WORDS = {};
function reading(t) {
  for (const [t0, t1, kicker, value, sub] of READINGS) {
    if (t < t0 || t > t1) continue;
    const a = clamp(Math.min((t - t0) / .35, (t1 - t) / .35));
    const rise = (1 - eo(clamp((t - t0) / .45))) * 18;
    g.save(); g.globalAlpha = a; g.textAlign = 'left';
    g.font = '300 100px Jost'; const vw = g.measureText(value).width;
    g.font = '400 39px Jost'; const sw = g.measureText(sub).width;
    const cardW = 984;
    g.fillStyle = 'rgba(252,249,240,0.88)';
    g.beginPath(); g.roundRect(48, 292 + rise, cardW, 292, 16); g.fill();
    g.strokeStyle = 'rgba(34,48,58,0.55)'; g.lineWidth = 2; g.stroke();
    g.font = '500 30px NotoMono'; g.fillStyle = 'rgba(34,48,58,0.62)';
    g.fillText(kicker, 72, 362 + rise);
    g.font = '300 100px Jost'; g.fillStyle = INK;
    g.fillText(value, 68, 466 + rise);
    g.fillStyle = BLUE; g.fillRect(72, 492 + rise, 240 * eo(clamp((t - t0) / .6)), 6);
    g.font = '400 39px Jost'; g.fillStyle = 'rgba(34,48,58,0.66)';
    g.fillText(sub, 72, 552 + rise);
    g.restore();
  }
  g.save(); g.globalAlpha = .75; g.textAlign = 'right';
  g.font = '400 23px NotoMono'; g.fillStyle = 'rgba(34,48,58,0.62)';
  g.fillText('Sources: company reports · industry estimates', 1008, 330);
  g.restore();
}
function wrap(words, maxW) {
  const rows = [[]]; let w = 0;
  for (const word of words) {
    const ww = g.measureText(word + ' ').width;
    if (w + ww > maxW && rows[rows.length - 1].length) { rows.push([]); w = 0; }
    rows[rows.length - 1].push(word); w += ww;
  }
  return rows;
}
function captions(t) {
  const L = LINES.find(l => t >= l.t && t < SUB_END[l.id]); if (!L) return;
  const a = clamp(Math.min((t - L.t) / .18, (SUB_END[L.id] - t) / .18));
  const words = L.text.split(' '), rel = WORDS[L.id] || words.map((_, i) => i * .3);
  g.save(); g.globalAlpha = a;
  g.font = '500 46px Jost';
  const rows = wrap(words, 850), rowH = 62, plateH = rows.length * rowH + 44;
  const px = 60, py = 1420 - plateH;
  g.fillStyle = 'rgba(252,249,240,0.94)';
  g.beginPath(); g.roundRect(px, py, 960, plateH, 16); g.fill();
  g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
  // tiny iso cube legend chip
  const cx0 = px + 34, cy0 = py + 34;
  g.fillStyle = '#5B93D8'; g.beginPath(); g.moveTo(cx0, cy0 - 13); g.lineTo(cx0 + 12, cy0 - 6); g.lineTo(cx0, cy0 + 1); g.lineTo(cx0 - 12, cy0 - 6); g.closePath(); g.fill();
  g.fillStyle = BLUE; g.beginPath(); g.moveTo(cx0 - 12, cy0 - 6); g.lineTo(cx0, cy0 + 1); g.lineTo(cx0, cy0 + 15); g.lineTo(cx0 - 12, cy0 + 8); g.closePath(); g.fill();
  g.fillStyle = DBLUE; g.beginPath(); g.moveTo(cx0 + 12, cy0 - 6); g.lineTo(cx0, cy0 + 1); g.lineTo(cx0, cy0 + 15); g.lineTo(cx0 + 12, cy0 + 8); g.closePath(); g.fill();
  let wi = 0;
  rows.forEach((row, r) => {
    let x = px + 66; const y = py + 40 + r * rowH + 34;
    for (const word of row) {
      const on = t - L.t >= rel[wi], cur = on && (wi + 1 >= rel.length || t - L.t < rel[wi + 1]);
      g.fillStyle = cur ? BLUE : on ? INK : 'rgba(34,48,58,0.36)';
      g.fillText(word, x, y);
      x += g.measureText(word + ' ').width; wi++;
    }
  });
  g.restore();
}
function pins(t) {
  const P = (name, u, v, z, title, dir, up) => {
    const [x, y] = XY(u, v);
    pin(iso, x, y, z, { title, dir, up, len: 44, ts: 27, a: clamp(focus(name, t) * 1.6 - .35), dot: BLUE });
  };
  P('h3310', -2.7, ST.h3310, 5.7, 'SNAKE', 1, 70);
  P('share', 6.7, ST.share + 1.4, 3.6, 'WINDOWS PHONE · 2011', -1, 70);
}

window.DUR = DUR;
window.render = function (t) {
  const { v: camV, k } = camAt(t);
  // pale ground + iso dot lattice (parallax) + soft clouds
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#EAF1F2'); grad.addColorStop(.55, '#F3EFE0'); grad.addColorStop(1, '#E9EFE7');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(90,120,130,0.16)';
  const off = (camV * k * .5) % 56;
  for (let row = -1; row < 36; row++) for (let col = 0; col < 12; col++) {
    const x = col * 96 + (row % 2) * 48, y = row * 56 - off;
    g.beginPath(); g.arc(x, y, 2.4, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,0.55)';
  for (const [bx, by, s] of [[180, 210, 1], [860, 150, .8], [700, 1660, .9], [150, 1560, .7]]) {
    const x = bx + Math.sin(t / 30 * Math.PI * 2) * 22;
    for (const [dx, dy, r] of [[0, 0, 46], [42, 8, 34], [-44, 10, 32], [8, -18, 36]]) {
      g.beginPath(); g.ellipse(x + dx * s, by + dy * s, r * s, r * .42 * s, 0, 0, Math.PI * 2); g.fill();
    }
  }
  // board: floating strata prism, long in v for portrait
  const corners = [[-8.2, -50], [8.2, -50], [8.2, 50], [-8.2, 50]].map(p => XY(p[0], p[1]));
  iso.prism(corners, -1.9, .65, T('#B8C4C2', .4), { layer: 0 });
  iso.prism(corners, -1.25, .65, T('#D9C8A9', .4), { layer: 0 });
  iso.prism(corners, -.6, .6, T(CREAM, .55), { layer: 0, topColor: C('#F9F4E4', .7) });
  // route line + travelling dot
  const route = []; for (let v = ST.hook; v <= ST.deal; v += 2) { const [x, y] = XY(7.3, v); route.push([x, y, .06]); }
  iso.line3(route, INK, 2.5, { dash: [10, 8], a: .38, depth: -800 });
  const [dx, dy] = XY(7.3, camV);
  iso.sphere(dx, dy, .35, .34, T(CORAL, 1), { bias: 60 });
  drawHook(t, focus('hook', t));
  drawMill(t, focus('mill', t));
  draw3310(t, focus('h3310', t));
  draw1100(t, focus('h1100', t));
  drawPeak(t, focus('peak', t));
  drawShare(t, focus('share', t));
  drawDeal(t, focus('deal', t));
  iso.flush();
  pins(t);
  reading(t);
  captions(t);
};

// sound events
window.EV = [];
for (const [t, id] of [[.2, 'v1'], [3.64, 'v2'], [6.70, 'v3'], [10.11, 'v4'], [14.68, 'v5'], [18.56, 'v6'], [22.49, 'v7']])
  window.EV.push({ t, type: 'voice', id });
[0, 2, 5, 7].forEach((_, j) => window.EV.push({ t: .3 + j * .22, type: 'pop', pan: -.3 + j * .2 }));
window.EV.push({ t: 3.55, type: 'whoosh' }, { t: 4.45, type: 'thud' }, { t: 6.6, type: 'whoosh' },
  { t: 7.9, type: 'thud' }, { t: 8.05, type: 'ding' }, { t: 10.0, type: 'whoosh' });
for (let i = 0; i < 25; i++) window.EV.push({ t: +(10.6 + i * .11).toFixed(2), type: i % 2 ? 'tok' : 'tick', pan: +(-.4 + (i % 5) * .2).toFixed(2) });
window.EV.push({ t: 14.55, type: 'whoosh' });
for (let i = 0; i < 6; i++) window.EV.push({ t: +(15.05 + i * .16).toFixed(2), type: 'tick', pan: +(-.5 + i * .18).toFixed(2) });
window.EV.push({ t: 16.35, type: 'whoosh' }, { t: 17.7, type: 'land' }, { t: 18.45, type: 'whoosh' }, { t: 19.05, type: 'whoosh' });
for (let i = 0; i < 31; i += 2) window.EV.push({ t: +(19.3 + i * .065).toFixed(2), type: 'tok', pan: .2 });
window.EV.push({ t: 22.4, type: 'whoosh' }, { t: 23.55, type: 'whoosh' }, { t: 25.0, type: 'ding' },
  { t: 26.35, type: 'whoosh' }, { t: 28.2, type: 'pop' }, { t: 28.65, type: 'pop' }, { t: 29.25, type: 'loop' });
window.EV.sort((a, b) => a.t - b.t);
window.TEXTS = READINGS.flatMap(r => [r[2], r[3], r[4]]);

(async () => {
  LINES = await (await fetch('lines.json')).json();
  WORDS = await (await fetch('voices/words_rel.json')).json();
  await Promise.all([
    document.fonts.load('300 100px Jost'), document.fonts.load('500 46px Jost'),
    document.fonts.load('400 39px Jost'), document.fonts.load('600 27px Jost'),
    document.fonts.load('500 30px NotoMono'), document.fonts.load('400 23px NotoMono'),
  ]);
  window.render(0);
  window.READY = true;
})();
