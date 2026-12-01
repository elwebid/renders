// Episode 3, Scene 5 — September 18–19, 2023 in Renton (archive-lighttable).
// Canvas 2D. One continuous camera over one light table; real NTSB report pages
// as paper objects; the loupe is a 2.5x magnified redraw clipped to the lens.
// The missing removal record is a blank dashed form — the absence, not a fake form.
import { T, DUR, VO, CAM, PAGES, LIT, DIVES, READS, COMPARE, INDEX, ENDCARD } from './timeline.js';

const W = 1920, H = 1080;
const ORANGE = '#ff5a1f', INK = '#15171a', TABLE = '#f7f9fb';
const SANS = '"Plex Sans"', MONO = '"Plex Mono"';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const ss = x => x * x * (3 - 2 * x);
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eo = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, x) => a + (b - a) * x;
const lerp2 = (a, b, x) => [lerp(a[0], b[0], x), lerp(a[1], b[1], x)];
const rot = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * v[0] - s * v[1], s * v[0] + c * v[1]]; };
function track(keys) {
  const n = keys.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? 0 : (d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2));
  for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b; if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; } }
  return t => {
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0; while (t > keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0], u = (t - keys[i][0]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * keys[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * keys[i + 1][1] + (u3 - u2) * h * m[i + 1];
  };
}
const track2 = keys => { const x = track(keys.map(k => [k[0], k[1][0]])), y = track(keys.map(k => [k[0], k[1][1]])); return t => [x(t), y(t)]; };

const cv = document.getElementById('cv');
const c = cv.getContext('2d');

// ---- camera ----
const camC = track2(CAM.map(k => [k[0], k[1]]));
const camLZ = track(CAM.map(k => [k[0], Math.log(k[2])]));
const camR = track(CAM.map(k => [k[0], k[3]]));
const camAt = t => ({ c: camC(t), z: Math.exp(camLZ(t)), th: camR(t) * Math.PI / 180 });
function w2s(w, cam) { const d = rot([(w[0] - cam.c[0]) * cam.z, (w[1] - cam.c[1]) * cam.z], cam.th); return [W / 2 + d[0], H / 2 + d[1]]; }

// ---- textures ----
const IMG = {};
const img = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('missing ' + src)); i.src = src; });

// ---- cues ----
let CUES = [];
const NOSUB = /nosub=1/.test(location.search);

// ---- text registry (readcheck) ----
let TXT = [];
function text(id, s, x, y, font, color, opt = {}) {
  c.font = font; c.fillStyle = color; c.textBaseline = opt.base || 'alphabetic'; c.textAlign = opt.align || 'left';
  c.fillText(s, x, y);
  if (id && c.globalAlpha * (opt.alpha ?? 1) > 0.6) {
    const m = c.measureText(s), wdt = m.width, x0 = opt.align === 'right' ? x - wdt : opt.align === 'center' ? x - wdt / 2 : x;
    TXT.push({ id, text: opt.full || s, pass: !!opt.pass, x0, y0: y - m.actualBoundingBoxAscent, x1: x0 + wdt, y1: y + m.actualBoundingBoxDescent });
  }
  c.textAlign = 'left';
}
function plate(x, y, w, h, a = 0.9) { c.fillStyle = `rgba(14,15,17,${0.74 * a})`; c.beginPath(); c.roundRect(x, y, w, h, 3); c.fill(); }
function ring(p, r, k, lw = 2.2, col = ORANGE) {
  c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(p[0], p[1], r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); c.stroke();
}
function dot(p, r = 3, col = ORANGE) { c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1], r, 0, Math.PI * 2); c.fill(); }
function wipe(x, y, w, h, k, right = false) { c.beginPath(); right ? c.rect(x + w * (1 - k), y, w * k, h) : c.rect(x, y, w * k, h); c.clip(); }

// ---- table ----
function drawTable(t, cam) {
  // light flicker on (demo pattern): two flickers, steady at 0.67
  const fl = t < 0.17 ? 0.0 : t < 0.3 ? 0.55 : t < 0.42 ? 0.08 : t < 0.55 ? 0.8 : t < T.lightOn ? 0.45 : 1.0;
  // desk (dark) fills the frame; the light table is a rounded panel in world coords
  c.fillStyle = '#0e0f11'; c.fillRect(0, 0, W, H);
  // table panel: x -2000..2000, y -1400..1400 (world)
  const lo = w2s([-2000, -1400], cam), hi = w2s([2000, 1400], cam);
  const tw = hi[0] - lo[0], th = hi[1] - lo[1];
  c.save();
  c.translate(W / 2, H / 2); c.rotate(cam.th); c.translate(-W / 2, -H / 2);
  // aluminium frame
  c.fillStyle = '#56585c'; c.beginPath(); c.roundRect(lo[0] - 26 * cam.z, lo[1] - 26 * cam.z, tw + 52 * cam.z, th + 52 * cam.z, 10); c.fill();
  // lit surface (near-white cool grey, soft falloff + diffuser noise via a radial gradient)
  const g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(tw, th) * 0.62);
  const L = 0.968 * fl + 0.035 * (1 - fl);
  g.addColorStop(0, `rgb(${Math.round(247 * L + 9)},${Math.round(249 * L + 9)},${Math.round(251 * L + 10)})`);
  g.addColorStop(1, `rgb(${Math.round(232 * L + 9)},${Math.round(235 * L + 9)},${Math.round(238 * L + 10)})`);
  c.fillStyle = g; c.beginPath(); c.roundRect(lo[0], lo[1], tw, th, 6); c.fill();
  c.restore();
  return fl;
}

// ---- paper ----
const PW = 850, PH = 1100; // world size of a page (texture 1700x2200)
function pageTransform(pg, cam) {
  const s = w2s(pg.c, cam);
  return { x: s[0], y: s[1], sc: cam.z / 2, rot: cam.th + pg.r * Math.PI / 180 };
}
function drawPaper(pg, cam, t, insideLens) {
  if (pg.file && !IMG[pg.file]) return;
  const tr = pageTransform(pg, cam);
  c.save();
  c.translate(tr.x, tr.y); c.rotate(tr.rot); c.scale(tr.sc, tr.sc);
  // soft shadow on the table (skip inside the lens — the lens has its own shading)
  if (!insideLens) { c.shadowColor = 'rgba(10,12,14,0.35)'; c.shadowBlur = 18 * cam.z; c.shadowOffsetY = 6 * cam.z; }
  if (pg.file) {
    c.drawImage(IMG[pg.file], -850, -1100, 1700, 2200);
  } else {
    drawBlankForm(t);
  }
  c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
  // lit lines: dim the rest of the page, re-light the strip, underline it
  if (pg.file) {
    for (const L of LIT) {
      if (L.page !== pgKey(pg)) continue;
      const k = ss(seg(t, L.t0, L.t0 + 0.5)) * (1 - ss(seg(t, L.t1 - 0.3, L.t1)));
      if (k <= 0) continue;
      const [x0, y0, x1, y1] = L.box;
      // dim everything except the strip (local coords: texture px minus (850,1100))
      c.fillStyle = `rgba(247,249,251,${0.62 * k})`;
      c.fillRect(-850, -1100, 1700, y0);
      c.fillRect(-850, y1 - 1100, 1700, 2200 - y1);
      c.fillRect(-850, y0 - 1100, x0, y1 - y0);
      c.fillRect(x1 - 850, y0 - 1100, 1700 - x1, y1 - y0);
      // warm highlight behind the strip + the strip itself re-drawn bright
      c.fillStyle = `rgba(255,214,170,${0.28 * k})`;
      c.fillRect(x0 - 850 - 6, y0 - 1100 - 4, (x1 - x0) + 12, (y1 - y0) + 8);
      c.drawImage(IMG[pg.file], x0, y0, x1 - x0, y1 - y0, x0 - 850, y0 - 1100, x1 - x0, y1 - y0);
      // underline (grows left to right)
      const uk = eo(seg(t, L.t0 + 0.2, L.t0 + 0.8));
      c.strokeStyle = ORANGE; c.lineWidth = 4; c.beginPath();
      c.moveTo(x0 - 850, y1 - 1100 + 10); c.lineTo(x0 - 850 + (x1 - x0) * uk, y1 - 1100 + 10); c.stroke();
    }
  }
  c.restore();
}
function pgKey(pg) { for (const k in PAGES) if (PAGES[k] === pg) return k; return null; }

// The blank removal record: white paper, dashed outline, header, 4 empty bolt holes.
function drawBlankForm(t) {
  c.fillStyle = 'rgba(250,250,248,0.97)'; c.fillRect(-850, -1100, 1700, 2200);
  c.strokeStyle = INK; c.lineWidth = 3; c.setLineDash([18, 12]);
  c.strokeRect(-800, -1050, 1600, 2100); c.setLineDash([]);
  c.fillStyle = INK; c.textAlign = 'center';
  c.font = '500 64px "Plex Sans"'; c.fillText('REMOVAL RECORD', 0, -880);
  c.font = '400 34px "Plex Mono"'; c.fillStyle = 'rgba(21,23,26,0.65)';
  c.fillText('BOEING BUSINESS PROCESS INSTRUCTION', 0, -800);
  c.fillText('PARTS REMOVAL · FORM —', 0, -740);
  // 4 empty bolt holes (the bolts that were never reinstalled)
  for (let i = 0; i < 4; i++) {
    const x = -480 + i * 320;
    c.strokeStyle = INK; c.lineWidth = 4; c.setLineDash([10, 8]);
    c.beginPath(); c.arc(x, -300, 90, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    c.font = '500 40px "Plex Mono"'; c.fillStyle = INK;
    c.fillText('BOLT ' + (i + 1), x, -140);
  }
  // the stamp
  c.save(); c.translate(0, 320); c.rotate(-0.12);
  c.strokeStyle = ORANGE; c.lineWidth = 8; c.strokeRect(-620, -90, 1240, 180);
  c.fillStyle = ORANGE; c.font = '600 110px "Plex Sans"';
  c.fillText('NEVER CREATED', 0, 40); c.restore();
  c.textAlign = 'left';
}

// The interior wall panel (schematic) sliding over the blank form at 67–70 s.
function drawWall(cam, t) {
  const k = eio(seg(t, 67.0, 70.0)); if (k <= 0) return;
  const pg = PAGES.blank;
  const tr = pageTransform(pg, cam);
  c.save();
  c.translate(tr.x, tr.y); c.rotate(tr.rot); c.scale(tr.sc, tr.sc);
  // slides in from the left, covering the bolt holes
  const x0 = lerp(-850 - 900, -850, k);
  c.fillStyle = 'rgba(228,228,224,0.96)'; c.fillRect(x0, -1050, 1600, 2100);
  c.strokeStyle = 'rgba(21,23,26,0.5)'; c.lineWidth = 3; c.strokeRect(x0, -1050, 1600, 2100);
  // a window outline on the wall
  c.strokeStyle = INK; c.lineWidth = 5;
  c.beginPath(); c.roundRect(x0 + 500, -700, 600, 800, 40); c.stroke();
  c.font = '400 34px "Plex Mono"'; c.fillStyle = 'rgba(21,23,26,0.6)'; c.textAlign = 'center';
  c.fillText('INTERIOR WALL · SCHEMATIC', x0 + 800, 900);
  c.textAlign = 'left';
  c.restore();
}

// ---- scene (table + papers + wall), drawn with a given camera ----
function drawScene(t, cam, insideLens) {
  drawTable(t, cam);
  // the blank form slides onto the table at 46 s (from the right)
  const blankIn = eio(seg(t, 46.0, 47.0));
  for (const key of ['p11', 'p62', 'p63', 'p64']) drawPaper(PAGES[key], cam, t, insideLens);
  if (blankIn > 0) {
    const pg = PAGES.blank;
    const saved = { ...pg };
    pg.c = [lerp(1400, 0, blankIn), 150];
    drawPaper(pg, cam, t, insideLens);
    pg.c = saved.c;
  }
  if (t >= 67.0) drawWall(cam, t);
}

// ---- loupe ----
function diveAt(t) {
  for (const d of DIVES) if (t >= d.tDrop - 0.4 && t <= d.tLift + 0.4) return d;
  return null;
}
function drawLoupe(t, cam, st) {
  const dv = st.dive; if (!dv) return;
  const inn = seg(t, dv.tDrop - 0.4, dv.tDrop), out = seg(t, dv.tLift, dv.tLift + 0.4);
  const A = eo(inn) * (1 - ss(out));
  const lift = 1 + 0.35 * (1 - eo(inn)) + 0.35 * eo(out);
  const ls = w2s(dv.lw, cam);
  const R = 280 * lift;
  if (A <= 0) return;
  // soft shadow of the lifted loupe
  c.save(); c.globalAlpha = A * 0.25 * (lift - 1) / 0.35;
  c.fillStyle = '#000'; c.beginPath(); c.ellipse(ls[0] + 26, ls[1] + 34, R * 1.05, R * 1.05, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  // interior: the same scene with a camera centred on the lens interior, 2.5x zoom.
  // The interior camera renders ic at the SCREEN CENTRE (960,540), but the lens
  // circle sits at ls — so translate the interior by (ls - centre) or the
  // magnified content lands ~200 px off the lens (caught in stills review).
  const tt = clamp(t, dv.tDrop, dv.tLift);
  const ic = track2(dv.keysC)(tt);
  const cam2 = { c: ic, z: cam.z * 2.5, th: cam.th };
  c.save();
  c.globalAlpha = A;
  c.beginPath(); c.arc(ls[0], ls[1], R, 0, Math.PI * 2); c.clip();
  c.save(); c.translate(ls[0] - 960, ls[1] - 540); drawScene(t, cam2, true); c.restore();
  // slight darkening toward the rim (pincushion hint) + a glass highlight
  const g = c.createRadialGradient(ls[0], ls[1], R * 0.55, ls[0], ls[1], R);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,12,14,0.22)');
  c.fillStyle = g; c.beginPath(); c.arc(ls[0], ls[1], R, 0, Math.PI * 2); c.fill();
  const hg = c.createRadialGradient(ls[0] - R * 0.38, ls[1] - R * 0.46, 0, ls[0] - R * 0.38, ls[1] - R * 0.46, R * 0.5);
  hg.addColorStop(0, 'rgba(255,255,255,0.10)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = hg; c.beginPath(); c.arc(ls[0], ls[1], R, 0, Math.PI * 2); c.fill();
  c.restore();
  // rim: black ring with a bevel highlight
  c.save(); c.globalAlpha = A;
  c.strokeStyle = '#0a0b0c'; c.lineWidth = 14; c.beginPath(); c.arc(ls[0], ls[1], R + 7, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = 'rgba(230,232,235,0.85)'; c.lineWidth = 3;
  c.beginPath(); c.arc(ls[0], ls[1], R + 12, Math.PI * 0.9, Math.PI * 1.6); c.stroke();
  // acrylic skirt: a translucent ring just outside the rim showing the table through it
  c.globalAlpha = A * 0.35; c.strokeStyle = '#dfe3e6'; c.lineWidth = 26;
  c.beginPath(); c.arc(ls[0], ls[1], R + 32, 0, Math.PI * 2); c.stroke();
  c.restore();
}

// ---- subtitles (English only, dark plate + 3px signal edge) ----
function subtitles(t) {
  if (NOSUB) return;
  for (const q of CUES) {
    if (t < q.t0 || t >= q.t1) continue;
    const a = Math.min(seg(t, q.t0, q.t0 + 0.12), 1 - seg(t, q.t1 - 0.12, q.t1));
    c.save(); c.globalAlpha = a;
    c.font = '500 30px "Plex Sans"';
    const we = c.measureText(q.en).width, wm = we + 56, x0 = (W - wm) / 2, y0 = 950;
    plate(x0, y0, wm, 64, 1);
    c.fillStyle = ORANGE; c.fillRect(x0, y0, 3, 64);
    text(null, q.en, W / 2, y0 + 42, '500 30px "Plex Sans"', 'rgba(250,250,247,0.98)', { align: 'center' });
    c.restore();
  }
}

// ---- overlay ----
function overlay(t, st) {
  const cam = st.cam;
  TXT = [];
  // opening title (2.5–9)
  const tk = eo(seg(t, 2.5, 3.2)) * (1 - seg(t, 8.2, 9.0));
  if (tk > 0) {
    c.save(); c.globalAlpha = tk;
    text('title1', 'HOW DO FOUR', 110, 300, '700 64px "Plex Sans"', INK);
    text('title2', 'BOLTS VANISH?', 110, 374, '700 64px "Plex Sans"', ORANGE);
    text('title3', 'SEPTEMBER 18–19, 2023 · RENTON, WASHINGTON', 110, 424, '400 20px "Plex Mono"', 'rgba(21,23,26,0.65)');
    c.restore();
  }
  // footnote (bottom-right, on a paper plate, from t>2) — top-right collided
  // with the page tags and washed out over the dark desk.
  if (t > 2.0) {
    c.save(); c.globalAlpha = Math.min(1, seg(t, 2.0, 2.5));
    c.fillStyle = 'rgba(247,249,251,0.92)';
    c.fillRect(W - 48 - 420, 1032 - 26, 420, 36);
    text('foot', 'NTSB AIR-25-04 · REPORT PAGES: PUBLIC DOMAIN', W - 48, 1032, '400 15px "Plex Mono"', 'rgba(21,23,26,0.85)', { align: 'right' });
    c.restore();
  }
  // object tags (reveal when the camera first meets the page)
  const tagT0 = { p11: 0.9, p62: 9.0, p63: 54.0, p64: 46.0, blank: 46.5 };
  for (const key of ['p11', 'p62', 'p63', 'p64', 'blank']) {
    const pg = PAGES[key];
    const a = eo(seg(t, tagT0[key], tagT0[key] + 0.5)) * (1 - seg(t, T.index + 0.2, T.index + 0.7));
    if (a <= 0) continue;
    const p = w2s([pg.c[0] - 425, pg.c[1] - 560], cam);
    c.save(); c.globalAlpha = a;
    text('tag-' + key + 'a', pg.tag, p[0], p[1], '500 22px "Plex Mono"', ORANGE);
    const wNo = c.measureText(pg.tag).width;
    text('tag-' + key + 'b', pg.name, p[0] + wNo + 14, p[1], '500 21px "Plex Sans"', INK);
    text('tag-' + key + 'c', pg.id, p[0] + wNo + 14, p[1] + 24, '400 17px "Plex Mono"', 'rgba(21,23,26,0.7)');
    c.restore();
  }
  // ring on Figure 17's OPEN panel (56–62)
  if (t > 55.5 && t < 62.5) {
    const p = w2s([-1155, 416], cam);
    ring(p, 120 * cam.z, eo(seg(t, 55.5, 56.0)), 3);
  }
  // reading cards
  for (const r of READS) {
    if (t < r.t0 || t >= r.t1) continue;
    const k = eo(seg(t, r.t0, r.t0 + 0.45)) * (1 - seg(t, r.t1 - 0.4, r.t1));
    if (k <= 0) continue;
    c.save(); c.globalAlpha = k;
    const w = 460, h = 60 + r.lines.length * 34;
    // Plate/wipe top must clear the first line's cap height: a 118 px big
    // number's top sits ~88 px above its baseline, but the old plate top
    // (r.y-70) cut it — the "0" rendered as a "U". Compute from the font size.
    const firstPx = parseInt(r.lines[0][0].match(/(\d+)px/)[1], 10) || 26;
    const py = r.y - 28 - Math.round(firstPx * 0.75) - 16;
    const ph = (r.y - 70 + h) - py; // plate bottom unchanged
    c.save(); wipe(r.x - 24, py, w + 48, ph + 100, eo(Math.min(1, k * 1.5)));
    plate(r.x - 20, py, w, ph);
    let y = r.y - 28;
    for (const [f, s, col] of r.lines) { text('rd-' + r.id + '-' + y, s, r.x + 12, y, f, col); y += 34; }
    c.restore(); c.restore();
  }
  // two records, held side by side (66–78) + verdict (73–78)
  if (t > COMPARE.t0 && t < COMPARE.t1) {
    const a = eo(seg(t, COMPARE.t0, COMPARE.t0 + 0.4)) * (1 - seg(t, COMPARE.t1 - 0.4, COMPARE.t1));
    c.save(); c.globalAlpha = a;
    const y0 = 520, cw = 520, ch = 330, x1 = 70, x2 = x1 + cw + 30;
    for (const [x, rec, big] of [[x1, COMPARE.left, false], [x2, COMPARE.right, true]]) {
      plate(x, y0, cw, ch, 1.15);
      text('cmp-' + rec.head, rec.head, x + 28, y0 + 46, '500 26px "Plex Sans"', 'rgba(250,250,247,0.95)');
      text('cmp-' + rec.big, rec.big, x + 28, y0 + 262, '500 120px "Plex Mono"', big ? ORANGE : 'rgba(250,250,247,0.97)');
      text('cmp-' + rec.sub, rec.sub, x + 28, y0 + 306, '400 20px "Plex Mono"', 'rgba(250,250,247,0.6)');
      text('cmp-' + rec.id, rec.id, x + 28, y0 + 104, '400 21px "Plex Mono"', 'rgba(250,250,247,0.85)');
    }
    const v = seg(t, 73.0, 73.35);
    if (v > 0) {
      c.strokeStyle = ORANGE; c.lineWidth = 7; c.beginPath();
      c.moveTo(x1 + 20, y0 + 222); c.lineTo(x1 + 20 + 190 * eo(v), y0 + 222 - 40 * eo(v)); c.stroke();
      const v2 = seg(t, 73.25, 73.6);
      if (v2 > 0) {
        c.globalAlpha = a * v2;
        c.fillStyle = ORANGE; c.beginPath(); c.roundRect(x1 + 280, y0 + 190, 560, 76, 4); c.fill();
        text('verdict', COMPARE.verdict, x1 + 305, y0 + 244, '600 40px "Plex Sans"', '#16171a');
      }
    }
    c.restore();
  }
  // index (78–82): rows slide in from the right, staggered.
  // Two-line rows: name on line 1, "page · note" on line 2 — a single line
  // collides (name + note together are wider than the 660 px panel).
  if (t > INDEX.t0) {
    const x0 = 1180, y0 = 120, rw = 660, rh = 66;
    const pa = eo(seg(t, INDEX.t0, INDEX.t0 + 0.5));
    c.save(); c.globalAlpha = pa;
    plate(x0 - 28, y0 - 30, rw + 56, 80 + 5 * rh + 24, 1.2);
    text('ix-h', 'ARCHIVE INDEX', x0, y0 + 20, '600 30px "Plex Sans"', 'rgba(250,250,247,0.97)');
    text('ix-h2', 'NTSB AIR-25-04 · 5', x0 + 260, y0 + 18, '500 18px "Plex Mono"', ORANGE);
    c.restore();
    INDEX.rows.forEach((r, i) => {
      const t0 = INDEX.t0 + 0.2 + i * 0.15, k = eio(seg(t, t0, t0 + 0.45)); if (k <= 0) return;
      const to = [x0, y0 + 70 + i * rh];
      const from = [x0 + 400, to[1]];
      const p = lerp2(from, to, k);
      c.save(); c.globalAlpha = Math.min(1, k * 2);
      c.strokeStyle = 'rgba(250,250,247,0.18)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(x0, to[1] - 24); c.lineTo(x0 + rw, to[1] - 24); c.stroke();
      const done = k >= 1 ? 1 : 0;
      text(done ? `ix${i}a` : null, r[0], p[0], p[1] + 14, '500 22px "Plex Mono"', ORANGE);
      text(done ? `ix${i}b` : null, r[1], p[0] + 46, p[1] + 14, '500 26px "Plex Sans"', 'rgba(250,250,247,0.97)');
      text(done ? `ix${i}c` : null, r[2] + ' · ' + r[3], p[0] + 46, p[1] + 46, '400 19px "Plex Mono"', 'rgba(250,250,247,0.75)');
      c.restore();
    });
  }
  // end card (81–85)
  if (t > ENDCARD.t0) {
    const k = eo(seg(t, ENDCARD.t0, ENDCARD.t0 + 0.6)); if (k > 0) {
      const x = 96, y = 700;
      c.save(); c.globalAlpha = k; wipe(x - 10, y - 90, 900, 296, k);
      plate(x - 28, y - 86, 760, 272, 1.15);
      text('end-a', ENDCARD.title, x, y, '600 76px "Plex Sans"', 'rgba(250,250,247,0.98)');
      text('end-b', ENDCARD.title2, x, y + 78, '600 76px "Plex Sans"', ORANGE);
      c.fillStyle = ORANGE; c.fillRect(x, y + 108, 680, 2);
      text('end-c', ENDCARD.sub, x, y + 152, '500 22px "Plex Mono"', 'rgba(250,250,247,0.85)');
      text('end-d', ENDCARD.src, x, y + 192, '400 20px "Plex Mono"', 'rgba(250,250,247,0.75)');
      c.restore();
    }
  }
  subtitles(t);
}

// ---- page contract ----
function shot(t) {
  const cam = camAt(t);
  return { cam, t, dive: diveAt(t) };
}
window.DUR = DUR;
window.render = t => {
  const st = shot(t);
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
  drawScene(t, st.cam, false);
  drawLoupe(t, st.cam, st);
  overlay(t, st);
};
window.TEXTS = t => { window.render(t); return TXT; };
window.SHOT = t => { const s = shot(t); return { c: s.cam.c, z: s.cam.z, dive: s.dive ? s.dive.id : null }; };
window.EV = (() => {
  const ev = [];
  const add = (t, type, d = 0) => ev.push({ t, type, d });
  add(0.0, 'light'); add(2.5, 'title');
  for (const d of DIVES) add(d.tDrop, 'loupe');
  for (const L of LIT) add(L.t0, 'line');
  for (const r of READS) add(r.t0, 'read');
  add(46.0, 'blank'); add(55.5, 'ring'); add(66.0, 'compare'); add(73.0, 'verdict'); add(78.0, 'index'); add(81.0, 'card');
  return ev;
})();
async function load() {
  for (const f of ['700 20px "Plex Sans"', '500 20px "Plex Sans"', '400 20px "Plex Sans"', '600 20px "Plex Sans"', '400 20px "Plex Mono"', '500 20px "Plex Mono"']) await document.fonts.load(f);
  const files = [...new Set(Object.values(PAGES).map(p => p.file).filter(Boolean))];
  const ims = await Promise.all(files.map(f => img(f)));
  files.forEach((f, i) => { IMG[f] = ims[i]; });
  try { const r = await fetch('cues.json'); if (r.ok) CUES = await r.json(); } catch {}
  window.SUBCHECK = (() => {
    const out = { safe: 1500, cues: [], ok: true };
    for (const q of CUES) {
      c.font = '500 30px "Plex Sans"';
      const we = c.measureText(q.en).width;
      out.cues.push({ id: q.id, en: q.en, we: Math.round(we), ok: we <= 1500 });
      if (we > 1500) out.ok = false;
    }
    return out;
  })();
  window.render(0); window.READY = true;
}
load();
