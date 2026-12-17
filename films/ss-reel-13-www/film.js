// Silicon Sagas Reel 13 — The World Wide Web (sketchnote, 1080x1920, 30 s).
// One tall dot-grid page: hook memo (already on the page, yellow link being drawn),
// then MAR 1989 -> END OF 1990 -> 6 AUG 1991 -> 30 APR 1993 blocks, pull-back poster,
// camera returns to the hook framing and the yellow loop is retraced (seamless loop).
// Yellow is only the link/thread between documents, ribbons and fat arrows.
let SCL = null;
const _addEl = addEl;
addEl = function (t0, d, kind, draw, wx) { if (SCL) { t0 = SCL.o + (t0 - SCL.o) * SCL.k; d = d * SCL.k; } return _addEl(t0, d, kind, draw, wx); };
function slow(o, k, fn) { const prev = SCL; SCL = { o, k }; const r = fn(); SCL = prev; return r; }

// ---------- subject helpers (drawn with the demo engine parts) ----------
function sheet(x, y, w, h, t0, d = 0.35) {
  const p = rrect(x, y, w, h, 14);
  dropShadow(p, 8, 9, t0 + d * 0.85);
  FILL(p, t0);
  INK_(p, { closed: true, w: 3.2, amp: 1.1 }, t0, d);
  const f = 44; // folded corner, top right
  INK_([[x + w - f, y + 2], [x + w - f, y + f], [x + w - 2, y + f]], { w: 2.4, amp: 0.4, passes: 1 }, t0 + d * 0.8, 0.08);
  MRK([[[x + w - f, y + 2], [x + w - 2, y + 2], [x + w - 2, y + f]]], { col: GRY2, w: 10, edge: false }, t0 + d * 0.85, 0.06);
  return t0 + d;
}
function greyLines(x, y, w, n, gap, t0) {
  for (let i = 0; i < n; i++)
    INK_(bez([x, y + i * gap], [x + w * 0.35, y + i * gap - 3], [x + w * 0.7, y + i * gap + 3], [x + w * (i === n - 1 ? 0.62 : 1), y + i * gap], 18),
      { w: 3.4, amp: 0.5, passes: 1, col: INK2, alpha: 0.55 }, t0 + i * 0.14, 0.22);
}
function docIcon(cx, cy, w, h, t0) {
  sheet(cx - w / 2, cy - h / 2, w, h, t0, 0.22);
  greyLines(cx - w / 2 + 16, cy - h / 2 + 30, w - 32, 2, 24, t0 + 0.2);
  return t0 + 0.5;
}
function linkLine(pts, t0, d = 0.55, w = 10) {
  MST(pts, { w, col: YEL, amp: 1.4 }, t0, d);
  const a = pts[pts.length - 1], b = pts[Math.max(0, pts.length - 8)];
  return arrowHead(a[0], a[1], Math.atan2(a[1] - b[1], a[0] - b[0]), 20, { w: 3.2 }, t0 + d);
}
function rotPts(pts, cx, cy, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
}

const CIRCLE = ell(440, 398, 318, 158, -0.32, -0.32 + TAU * 1.03, 96);

function buildPage() {
  SEED = 1301;
  // ================= HOOK (pre-drawn; the yellow link is being drawn at t=0) =================
  box(70, 70, 740, 640, -3.4, 0.3);
  ribbon(440, 70, 600, 104, 'THE WORLD WIDE WEB', 58, -3.2, { d: 0.3, td: 0.4 });
  sheet(160, 168, 560, 378, -2.9, 0.35);
  TXT('MEMO', 202, 228, 44, { f: 'PH', col: INK2 }, -2.6, 0.3);
  greyLines(202, 252, 300, 1, 0, -2.5);
  MST(CIRCLE, { w: 10, col: YEL, amp: 2.0 }, -2.1, 0.5);           // yellow loop round the quote
  TXT('VAGUE,', 440, 368, 98, { f: 'KB', align: 'center', jit: 0.6 }, -2.3, 0.45);
  TXT('BUT EXCITING', 440, 472, 86, { f: 'KB', align: 'center', jit: 0.6 }, -2.2, 0.55);
  docIcon(248, 628, 116, 92, -1.7);
  docIcon(632, 628, 116, 92, -1.6);
  linkLine(bez([312, 628], [390, 578], [490, 578], [566, 624], 36), -0.18, 1.05, 11); // in motion on frame 1
  sparks(440, 592, 26, 40, [-1.9, -1.57, -1.2], 1.0, 0.25);

  // thread: hook -> 1989
  linkLine(bez([816, 390], [845, 378], [862, 402], [884, 390], 16), 3.65, 0.4, 10);

  // ================= MAR 1989 =================
  box(890, 70, 740, 640, 4.1, 0.35);
  ribbon(1260, 70, 400, 104, 'MAR 1989', 64, 4.3, { d: 0.28, td: 0.35 });
  sheet(1012, 168, 496, 322, 4.75, 0.35);
  TXT('Information', 1260, 262, 64, { f: 'KB', align: 'center' }, 5.25, 0.55);
  TXT('Management:', 1260, 342, 64, { f: 'KB', align: 'center' }, 5.95, 0.55);
  TXT('A Proposal', 1260, 422, 64, { f: 'KB', align: 'center' }, 6.65, 0.5);
  TXT('Tim Berners-Lee · CERN', 1260, 572, 56, { f: 'PH', align: 'center', col: INK2 }, 7.3, 0.65);
  docIcon(1006, 640, 100, 80, 7.95);
  docIcon(1514, 640, 100, 80, 8.05);
  linkLine(bez([1062, 648], [1150, 606], [1370, 606], [1458, 644], 36), 8.3, 0.6, 10);

  // thread: 1989 -> 1990 (long diagonal through the gap)
  linkLine(bez([1200, 718], [1050, 980], [900, 1180], [762, 1392], 44), 9.05, 0.75, 10);

  // ================= END OF 1990: the NeXT =================
  box(70, 1400, 740, 640, 9.9, 0.35);
  ribbon(440, 1400, 410, 104, 'END OF 1990', 64, 10.1, { d: 0.28, td: 0.35 });
  { // black cube, grey marker faces, one yellow server light
    const front = [[172, 1562], [452, 1562], [452, 1842], [172, 1842]];
    const top = [[172, 1562], [244, 1498], [524, 1498], [452, 1562]];
    const side = [[452, 1562], [524, 1498], [524, 1778], [452, 1842]];
    dropShadow(front, 10, 11, 11.15);
    FILL(top, 10.55); MRK([top], { col: GRY2, w: 16 }, 10.95, 0.18); INK_(top, { closed: true, w: 3.2, amp: 0.7 }, 10.55, 0.22);
    FILL(side, 10.65); MRK([side], { col: GRY, w: 16 }, 11.0, 0.18); INK_(side, { closed: true, w: 3.2, amp: 0.7 }, 10.65, 0.22);
    FILL(front, 10.45); MRK([front], { col: GRYD, w: 22 }, 10.85, 0.3);
    MRK([front, shift(front, -26, -26)], { col: GRYD, w: 18 }, 11.05, 0.2);
    INK_(front, { closed: true, w: 3.4, amp: 0.8 }, 10.45, 0.28);
    const dot = ell(312, 1682, 17, 17, 0, TAU, 28);
    MRK([dot], { col: YEL, w: 10 }, 11.35, 0.12); INK_(dot, { closed: true, w: 2.6, amp: 0.3, passes: 1 }, 11.35, 0.1);
    sparks(312, 1682, 30, 46, [-2.5, -1.9, -0.7, -0.15], 11.55, 0.3);
  }
  sheet(540, 1532, 252, 262, 11.0, 0.3);                            // the taped note
  MST(bez([568, 1586], [645, 1578], [715, 1580], [766, 1588], 18), { w: 40, col: YEL, amp: 1.2 }, 11.45, 0.25);
  TXT('DO NOT', 666, 1604, 54, { f: 'KB', align: 'center' }, 11.6, 0.4);
  TXT('POWER', 666, 1684, 54, { f: 'KB', align: 'center' }, 12.0, 0.4);
  TXT('IT DOWN!!', 666, 1762, 46, { f: 'KB', align: 'center' }, 12.4, 0.45);
  TXT('WorldWideWeb', 312, 1808, 46, { f: 'PH', align: 'center', col: '#fbfaf6' }, 12.45, 0.5);
  TXT('first server', 440, 1936, 58, { f: 'KB', align: 'center' }, 12.8, 0.45);
  TXT('+ first browser', 440, 2004, 58, { f: 'KB', align: 'center' }, 13.2, 0.5);

  // thread: 1990 -> 1991
  linkLine(bez([816, 1720], [845, 1708], [862, 1732], [884, 1720], 16), 13.6, 0.4, 10);

  // ================= 6 AUG 1991: announced online =================
  box(890, 1400, 740, 640, 14.4, 0.35);
  ribbon(1260, 1400, 410, 104, '6 AUG 1991', 64, 14.6, { d: 0.28, td: 0.35 });
  sheet(978, 1518, 436, 368, 15.05, 0.35);
  TXT('alt.hypertext', 1196, 1628, 62, { f: 'KB', align: 'center' }, 15.55, 0.6);
  greyLines(1028, 1672, 336, 3, 46, 16.15);
  TXT('announced online', 1196, 1848, 52, { f: 'PH', align: 'center', col: INK2 }, 16.7, 0.55);
  { // globe
    const cx = 1508, cy = 1668, r = 104;
    const c = ell(cx, cy, r, r, 0, TAU, 72);
    FILL(c, 15.9); MRK([c], { col: GRY, w: 16 }, 16.25, 0.2);
    INK_(c, { closed: true, w: 3.2, amp: 0.8 }, 15.9, 0.3);
    INK_(ell(cx, cy, 42, r - 4, 0, TAU, 56), { w: 2.2, amp: 0.4, passes: 1, alpha: 0.8 }, 16.3, 0.25);
    INK_(ell(cx, cy, 78, r - 6, 0, TAU, 56), { w: 2.2, amp: 0.4, passes: 1, alpha: 0.8 }, 16.45, 0.25);
    INK_(bez([cx - r + 6, cy], [cx - 40, cy + 16], [cx + 40, cy + 16], [cx + r - 6, cy], 28), { w: 2.2, amp: 0.4, passes: 1, alpha: 0.8 }, 16.6, 0.2);
    INK_(bez([cx - 82, cy - 58], [cx - 30, cy - 44], [cx + 30, cy - 44], [cx + 82, cy - 58], 28), { w: 2.2, amp: 0.4, passes: 1, alpha: 0.8 }, 16.7, 0.2);
    INK_(bez([cx - 82, cy + 62], [cx - 30, cy + 48], [cx + 30, cy + 48], [cx + 82, cy + 62], 28), { w: 2.2, amp: 0.4, passes: 1, alpha: 0.8 }, 16.8, 0.2);
  }
  linkLine(bez([1420, 1588], [1452, 1552], [1478, 1550], [1502, 1568], 20), 17.0, 0.4, 10);
  docIcon(1028, 1962, 104, 84, 17.15);
  docIcon(1260, 1982, 104, 84, 17.25);
  docIcon(1492, 1962, 104, 84, 17.35);
  linkLine(bez([1120, 1892], [1080, 1916], [1052, 1922], [1032, 1916], 18), 17.5, 0.35, 9);
  linkLine(bez([1260, 1892], [1260, 1916], [1260, 1926], [1260, 1934], 12), 17.6, 0.3, 9);
  linkLine(bez([1400, 1892], [1440, 1916], [1468, 1922], [1488, 1916], 18), 17.7, 0.35, 9);

  // thread: 1991 -> 1993
  linkLine(bez([1120, 2048], [1040, 2130], [980, 2190], [940, 2252], 28), 18.0, 0.45, 10);

  // ================= 30 APR 1993: royalty free =================
  box(480, 2260, 740, 640, 18.8, 0.35);
  ribbon(850, 2260, 410, 104, '30 APR 1993', 64, 19.0, { d: 0.28, td: 0.35 });
  { // stamp, tilted, yellow swash behind the words
    const cx = 850, cy = 2502, a = -0.09;
    const outer = rotPts(rrect(cx - 292, cy - 122, 584, 244, 26), cx, cy, a);
    const inner = rotPts(rrect(cx - 266, cy - 98, 532, 196, 18), cx, cy, a);
    dropShadow(outer, 8, 9, 19.85);
    FILL(outer, 19.45);
    MST(rotPts(bez([cx - 250, cy - 52], [cx - 80, cy - 64], [cx + 90, cy - 62], [cx + 250, cy - 50], 24), cx, cy, a), { w: 66, col: YEL, amp: 1.6 }, 19.8, 0.3);
    INK_(outer, { closed: true, w: 4, amp: 1.0 }, 19.45, 0.35);
    INK_(inner, { closed: true, w: 2.4, amp: 0.8, passes: 1 }, 19.65, 0.3);
    TXT('ROYALTY', cx, cy - 6, 94, { f: 'KB', align: 'center', rot: a, jit: 0.5 }, 20.0, 0.55);
    TXT('FREE', cx, cy + 92, 94, { f: 'KB', align: 'center', rot: a, jit: 0.5 }, 20.55, 0.45);
    sparks(cx, cy, 312, 342, [-2.7, -2.2, -0.9, -0.4], 21.1, 0.35);
  }
  TXT('CERN gave the web away', 862, 2688, 58, { f: 'PH', align: 'center', col: INK2 }, 21.35, 0.7);
  { // gift
    const x = 548, y = 2784, w = 168, h = 100;
    const body = rrect(x, y, w, h, 10), lid = rrect(x - 14, y - 34, w + 28, 40, 10);
    dropShadow(body, 8, 9, 22.15);
    FILL(body, 21.95); MRK([body], { col: GRY, w: 16 }, 22.2, 0.15); INK_(body, { closed: true, w: 3.2, amp: 0.7 }, 21.95, 0.22);
    FILL(lid, 22.05); MRK([lid], { col: GRY2, w: 12 }, 22.25, 0.12); INK_(lid, { closed: true, w: 3.2, amp: 0.7 }, 22.05, 0.2);
    MST(line(x + w / 2, y - 34, x + w / 2, y + h), { w: 26, col: YEL, amp: 0.8 }, 22.35, 0.2);
    INK_(ell(x + w / 2 - 34, y - 56, 36, 20, 0, TAU, 36, -0.5), { w: 3, amp: 0.5 }, 22.5, 0.15);
    INK_(ell(x + w / 2 + 34, y - 56, 36, 20, 0, TAU, 36, 0.5), { w: 3, amp: 0.5 }, 22.6, 0.15);
  }
  TXT('anyone could', 962, 2818, 62, { f: 'KB', align: 'center' }, 22.75, 0.5);
  TXT('build on it', 962, 2884, 62, { f: 'KB', align: 'center' }, 23.25, 0.5);

  // closing: retrace the yellow loop round the hook quote (loop seam)
  MST(CIRCLE, { w: 5, col: YELD, amp: 2.0 }, 28.7, 0.8);
}

// ---------- camera over the tall page ----------
// keys [t, x, y, zoom]; subject sits above the caption slip (cam y offset down-page)
const CAM = [
  [0.0, 440, 532, 1.32], [3.7, 440, 526, 1.38],
  [4.55, 1260, 532, 1.32], [9.0, 1260, 526, 1.38],
  [9.95, 440, 1862, 1.32], [13.55, 440, 1856, 1.38],
  [14.4, 1260, 1862, 1.32], [17.95, 1260, 1856, 1.38],
  [18.85, 850, 2722, 1.32], [23.85, 850, 2716, 1.38],
  [25.35, 850, 1730, 0.34], [26.65, 850, 1730, 0.34],
  [28.6, 440, 532, 1.32], [30.0, 440, 532, 1.32]];
const toScreen = (c, x, y) => [(x - c.x) * c.z + W / 2, (y - c.y) * c.z + H / 2];
function cam(t) {
  let i = 0; while (i < CAM.length - 2 && t >= CAM[i + 1][0]) i++;
  const a = CAM[i], b = CAM[i + 1];
  if (b[0] <= a[0]) return { x: b[1], y: b[2], z: b[3] };
  const u = eio(clamp((t - a[0]) / (b[0] - a[0])));
  const z = Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), u));
  const wa = 1 / a[3], wb = 1 / b[3], k = Math.abs(wa - wb) < 1e-6 ? u : (1 / z - wa) / (wb - wa);
  const kk = Math.abs(Math.log(a[3] / b[3])) > 0.5 ? k : u;
  return { x: lerp(a[1], b[1], kk), y: lerp(a[2], b[2], kk), z };
}

// ---------- paper ----------
let GRAIN = null; const GX0 = -600, GY0 = -700;
function makeGrain() {
  GRAIN = document.createElement('canvas'); GRAIN.width = 2900; GRAIN.height = 4300;
  const g = GRAIN.getContext('2d'); SEED = 9;
  for (let i = 0; i < 70000; i++) { g.fillStyle = `rgba(90,80,60,${rr(0.015, 0.05)})`; g.fillRect(rr(0, GRAIN.width), rr(0, GRAIN.height), rr(0.8, 2.6), rr(0.8, 2.6)); }
}
function paper(c) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  ctx.setTransform(c.z, 0, 0, c.z, W / 2 - c.x * c.z, H / 2 - c.y * c.z);
  ctx.drawImage(GRAIN, GX0, GY0);
  const x0 = c.x - W / 2 / c.z, x1 = c.x + W / 2 / c.z, y0 = c.y - H / 2 / c.z, y1 = c.y + H / 2 / c.z;
  ctx.fillStyle = DOT; const st = 26;
  for (let y = Math.floor((y0 - 13) / st) * st + 13; y < y1 + st; y += st)
    for (let x = Math.floor((x0 - 13) / st) * st + 13; x < x1 + st; x += st) { ctx.beginPath(); ctx.arc(x, y, 1.3, 0, TAU); ctx.fill(); }
}

// ---------- subtitles: paper slip, word reveal (screen space, inside safe zone) ----------
let LINES = [], WORDS = {};
const QS = new URLSearchParams(location.search), NOSUB = !!QS.get('nosub');
const SUB_END = { v1: 3.9, v2: 9.25, v3: 13.75, v4: 18.2, v5: 24.1, v6: 26.55 };
function wrapWords(words, maxW, font) {
  ctx.font = font; const rows = [[]]; let w = 0;
  for (const wd of words) {
    const ww = ctx.measureText(wd).width, sp = rows[rows.length - 1].length ? ctx.measureText(' ').width : 0;
    if (w + sp + ww > maxW && rows[rows.length - 1].length) { rows.push([wd]); w = ww; }
    else { rows[rows.length - 1].push(wd); w += sp + ww; }
  }
  return rows;
}
function subtitles(t) {
  if (NOSUB || !LINES.length) return;
  const L = LINES.find(l => t >= l.t && t < SUB_END[l.id]); if (!L) return;
  const words = L.text.split(' '), rel = WORDS[L.id] || words.map((_, i) => i * 0.3);
  const a = clamp(Math.min((t - L.t) / 0.18, (SUB_END[L.id] - t) / 0.18));
  const rise = (1 - eo(clamp((t - L.t) / 0.3))) * 6;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a;
  const font = '47px PH', rows = wrapWords(words, 900, font);
  const cw = 996, ch = 192, x0 = W / 2 - cw / 2, y0 = 1224 + rise;
  ctx.fillStyle = 'rgba(80,80,92,0.12)'; ctx.fill(pathOf(rrect(x0 + 4, y0 + 5, cw, ch, 12)));
  ctx.fillStyle = PAPER; ctx.globalAlpha = a * 0.96; ctx.fill(pathOf(rrect(x0, y0, cw, ch, 12)));
  ctx.globalAlpha = a; ctx.save(); ctx.translate(x0 + 44, y0 + 2); ctx.rotate(-0.16);
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = rgba(PL.shd, 0.22); ctx.fillRect(-40, -12, 80, 24); ctx.restore();
  ctx.strokeStyle = 'rgba(30,30,34,0.35)'; ctx.lineWidth = 2; ctx.stroke(pathOf(rrect(x0, y0, cw, ch, 12)));
  ctx.font = font; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  const lh = 58, yStart = y0 + ch / 2 - (rows.length - 1) * lh / 2 + 16;
  let idx = 0;
  rows.forEach((row, ri) => {
    const widths = row.map(wd => ctx.measureText(wd).width);
    const sp = ctx.measureText(' ').width;
    const tot = widths.reduce((s, v) => s + v, 0) + sp * (row.length - 1);
    let x = W / 2 - tot / 2; const y = yStart + ri * lh;
    row.forEach((wd, wi) => {
      const wt = L.t + (rel[idx] || 0), spoken = t >= wt;
      const isCur = spoken && (idx === words.length - 1 || t < L.t + (rel[idx + 1] || 9e9));
      if (isCur) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = YEL; ctx.fillRect(x - 4, y - 36, widths[wi] + 8, 46); ctx.restore(); }
      ctx.fillStyle = spoken ? INK : 'rgba(30,30,34,0.30)';
      ctx.fillText(wd, x, y);
      x += widths[wi] + sp; idx++;
    });
  });
  ctx.restore();
}
window.SUBS = () => LINES.map(l => ({ t0: l.t, t1: SUB_END[l.id], text: l.text }));

// ---------- render ----------
window.DUR = 30;
window.render = function (t) {
  const f = Math.round(t * FPS);
  BOIL = (t < 0.6 || t > 29.3) ? 0 : Math.floor(f / 2) % 3;   // freeze boil at the loop seam
  const c = cam(t);
  paper(c);
  for (const e of EL) {
    if (t < e.t0) continue;
    SEED = e.seed;
    e.draw(clamp((t - e.t0) / e.d));
  }
  subtitles(t);
};
window.CAMAT = cam;

const CUES = [
  [0.2, 'voice', 'v1'], [3.7, 'whoosh'], [3.9, 'voice', 'v2'], [4.35, 'pop'],
  [9.05, 'whoosh'], [9.25, 'voice', 'v3'], [10.15, 'pop'], [11.4, 'ding'],
  [13.6, 'whoosh'], [13.75, 'voice', 'v4'], [14.65, 'pop'],
  [18.0, 'whoosh'], [18.2, 'voice', 'v5'], [19.05, 'pop'], [19.5, 'stamp'], [21.15, 'chime'],
  [23.9, 'whoosh'], [24.1, 'voice', 'v6'], [26.7, 'whoosh'], [28.7, 'loop']];

async function boot() {
  document.documentElement.style.background = document.body.style.background = PAPER;
  GLY = await (await fetch('glyphs.json')).json();
  LINES = await (await fetch('lines.json')).json();
  WORDS = await (await fetch('voices/words_rel.json')).json();
  await Promise.all(['KB', 'PH'].map(f => document.fonts.load(`60px ${f}`, 'Ag')));
  makeGrain();
  buildPage();
  window.EV = EL.filter(e => e.kind !== 'fill' && e.t0 > -0.5).map(e => {
    const c = cam(Math.max(0, e.t0 + e.d / 2)), x = toScreen(c, e.wx, 0)[0];
    return { t: +Math.max(0, e.t0).toFixed(4), type: e.kind, d: +e.d.toFixed(4), pan: +clamp((x / W) * 2 - 1, -1, 1).toFixed(3) };
  });
  for (const [t, type, id] of CUES) window.EV.push(id ? { t, type, id } : { t, type });
  window.EV.sort((a, b) => a.t - b.t);
  window.render(0);
  window.READY = true;
}
boot();
