// The Door Plug: Episode 3, Scene 1 — Alaska Airlines Flight 1282 (45.0 s, 1920x1080, 24 fps)
// Radar Sweep Documentary grammar, Canvas 2D, deterministic render(t).
// Black until a scan passes. The 737 profile resolves into echo lines; the altitude
// telemetry counts to 14,830 ft; at 15.5 s a hard cut tears the plug out (warm accent);
// seat 26A is empty; the film ends on the comparison 4 bolts / 153 flights.
import { T, DUR, VO } from './timeline.js';

const Q = new URLSearchParams(location.search);
const NOSUB = Q.get('nosub') === '1';
const W = 1920, H = 1080;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

// ---------- palette (STYLE.md §3) ----------
const C = {
  echo: '#B3DBFF', scan: '#FFFFFF', warm: '#F2C48D', red: '#FF8C78',
  t1: '#EEF2F6', t2: '#C4CED8', t3: '#96A2B0',
  grid: 'rgba(179,219,255,0.10)', ring: 'rgba(179,219,255,0.35)',
  plate: 'rgba(5,8,12,0.72)',
};

// ---------- helpers ----------
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const eio = t => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
function mulberry(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// ---------- subtitles (cues.json, written by tools/export.mjs) ----------
const CUES = await (await fetch('cues.json')).json();
function cueAt(t) { for (const c of CUES) if (t >= c.t0 && t < c.t1) return c.en; return null; }

// ---------- scan ----------
// 14 beat surges (96 bpm, 0.625 s/beat) from x=-50 to x=1970, 0.25–9.00 s.
function scanX(t) {
  const b = (t - T.sweep0) / 0.625;
  if (b <= 0) return -50;
  if (b >= 14) return 1970;
  const i = Math.floor(b), f = b - i;
  return -50 + (i + (1 - Math.pow(1 - f, 3))) * (2020 / 14);
}

// ---------- text, written by a scan bar (STYLE.md §4) ----------
// Clip grows left to right with a 1 px bright edge leading. Returns width drawn.
function scanWrite(txt, x, y, font, col, t, t0, dur) {
  const size = parseFloat((font.match(/(\d+(?:\.\d+)?)px/) || [0, 16])[1]);
  const p = ss(seg(t, t0, t0 + dur));
  if (p <= 0) return 0;
  ctx.save();
  ctx.font = font;
  const w = ctx.measureText(txt).width;
  ctx.beginPath();
  ctx.rect(x - 4, y - size - 8, w * p + 8, size + 20);
  ctx.clip();
  ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(txt, x, y);
  ctx.restore();
  if (p < 1) {
    ctx.fillStyle = C.scan;
    ctx.fillRect(x + w * p, y - size, 1.5, size + 6);
  }
  return w;
}
function mono(s, x, y, size, col, align = 'left', weight = 300) {
  ctx.fillStyle = col; ctx.font = `${weight} ${size}px "JBM", monospace`;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, x, y);
}
function plex(s, x, y, size, col, align = 'left', weight = 200) {
  ctx.fillStyle = col; ctx.font = `${weight} ${size}px "Plex", sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, x, y);
}
function leader(x1, y1, x2, y2, col = C.t3) {
  ctx.strokeStyle = col; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

// ---------- the aircraft (line-drawn side profile, published dimensions: 737-9, 42.1 m) ----------
// Nose right, tail left. Drawn in jet-local coordinates: origin at the fuselage centre,
// x from -550 (tail) to +550 (nose), fuselage radius 56. The MED plug sits at local x +192
// (aft of the wing, beside Row 26). Caller applies translate/rotate/scale; the path is
// built and stroked inside that transform so tilt and scale actually apply.
const JET = { cx: 870, cy: 540, len: 1100, r: 56, plugLX: 192 };
function jetPath(g) {
  const r = JET.r;
  g.beginPath();
  g.moveTo(-520, -r * 0.55);                          // tail top
  g.lineTo(360, -r);                                  // roof line
  g.quadraticCurveTo(490, -r * 0.98, 550, -r * 0.42); // nose curve
  g.quadraticCurveTo(568, 0, 550, r * 0.42);
  g.quadraticCurveTo(490, r * 0.98, 360, r);
  g.lineTo(-520, r * 0.55);
  g.closePath();
}
function drawJet(g, jx, jy, s, tilt, stroke, lw, withPlug) {
  g.save();
  g.translate(jx, jy); g.rotate(tilt); g.scale(s, s);
  jetPath(g);
  g.strokeStyle = stroke; g.lineWidth = lw; g.stroke();
  // cockpit windows
  g.strokeStyle = stroke; g.lineWidth = lw * 0.8;
  g.beginPath();
  g.moveTo(432, -JET.r * 0.62); g.lineTo(462, -JET.r * 0.62);
  g.moveTo(466, -JET.r * 0.60); g.lineTo(492, -JET.r * 0.52);
  g.stroke();
  // passenger windows: a dotted line along the roof
  g.fillStyle = stroke;
  for (let i = 0; i < 26; i++) {
    const wx = -400 + i * 34;
    if (wx > 380) break;
    g.fillRect(wx, -JET.r * 0.52, 7, 5);
  }
  // wing (swept, below the fuselage) + engines
  g.strokeStyle = stroke; g.lineWidth = lw;
  g.beginPath();
  g.moveTo(-60, JET.r * 0.7);
  g.lineTo(-260, 210); g.lineTo(-190, 210); g.lineTo(90, JET.r * 0.7);
  g.stroke();
  for (const ex of [-150, -30]) {
    g.beginPath();
    g.ellipse(ex, 128, 46, 20, 0, 0, Math.PI * 2);
    g.stroke();
  }
  // tail fin + horizontal stabiliser
  g.beginPath();
  g.moveTo(-510, -JET.r * 0.55);
  g.lineTo(-620, -JET.r * 3.1);
  g.lineTo(-520, -JET.r * 3.1);
  g.lineTo(-460, -JET.r * 0.55);
  g.stroke();
  g.beginPath();
  g.moveTo(-490, JET.r * 0.3);
  g.lineTo(-660, JET.r * 0.9);
  g.lineTo(-610, JET.r * 0.95);
  g.lineTo(-440, JET.r * 0.55);
  g.stroke();
  // MED plug panel outline (left side, aft of wing) — drawn only while attached
  if (withPlug) {
    const px = JET.plugLX, py = -8;
    g.strokeStyle = stroke; g.lineWidth = lw * 0.9;
    g.strokeRect(px - 26, py - JET.r * 0.72, 52, JET.r * 1.1);
    g.beginPath();
    g.moveTo(px - 26, py - JET.r * 0.72 + 18); g.lineTo(px + 26, py - JET.r * 0.72 + 18);
    g.moveTo(px - 26, py + JET.r * 0.38 - 18); g.lineTo(px + 26, py + JET.r * 0.38 - 18);
    g.stroke();
  }
  g.restore();
}

// ---------- stars (deterministic, never flicker) ----------
const stars = (() => {
  const r = mulberry(1282), out = [];
  for (let i = 0; i < 260; i++) out.push([r() * W, r() * 620, 0.6 + r() * 1.1, 0.25 + r() * 0.5]);
  return out;
})();

// ---------- the climb scene, drawn to an offscreen canvas ----------
const scene = document.createElement('canvas');
scene.width = W; scene.height = H;
const sc = scene.getContext('2d');
function drawClimbScene(t) {
  sc.clearRect(0, 0, W, H);
  sc.fillStyle = '#000'; sc.fillRect(0, 0, W, H);
  // stars + a dim Milky Way band (appear only where the scan has passed — same clip as the jet)
  for (const [x, y, r, a] of stars) {
    sc.fillStyle = `rgba(238,242,246,${a.toFixed(2)})`;
    sc.beginPath(); sc.arc(x, y, r, 0, Math.PI * 2); sc.fill();
  }
  sc.strokeStyle = 'rgba(179,219,255,0.10)'; sc.lineWidth = 1;
  sc.beginPath();
  for (let x = -40; x <= W + 40; x += 8) {
    const y = 300 + 120 * Math.sin(x * 0.004) + 40 * Math.sin(x * 0.011);
    x === -40 ? sc.moveTo(x, y) : sc.lineTo(x, y);
  }
  sc.stroke();
  // survey grid
  sc.strokeStyle = C.grid;
  for (let x = 0; x <= W; x += 120) { sc.beginPath(); sc.moveTo(x, 0); sc.lineTo(x, H); sc.stroke(); }
  for (let y = 0; y <= H; y += 120) { sc.beginPath(); sc.moveTo(0, y); sc.lineTo(W, y); sc.stroke(); }
  // range rings around the aircraft centre
  sc.strokeStyle = C.ring;
  for (const rr of [220, 380, 540]) {
    sc.beginPath(); sc.arc(JET.cx, JET.cy, rr, 0, Math.PI * 2); sc.stroke();
  }
  // jet: two wireframe after-images behind the scan, then the jet itself (cold rim)
  const tilt = -0.05 * (1 - ss(seg(t, 12.0, 14.4))); // nose-up while climbing, level by the event
  drawJet(sc, JET.cx - 90, JET.cy + 26, 1, tilt, 'rgba(179,219,255,0.10)', 1, false);
  drawJet(sc, JET.cx - 45, JET.cy + 12, 1, tilt, 'rgba(179,219,255,0.18)', 1.2, false);
  drawJet(sc, JET.cx, JET.cy, 1, tilt, 'rgba(179,219,255,0.35)', 2.5, true);
  drawJet(sc, JET.cx, JET.cy, 1, tilt, C.echo, 1.4, true);
}

// ---------- telemetry ----------
function altitudeAt(t) {
  // climbs 0 → 14,830 ft across the voice line, freezes at the event
  const p = eio(seg(t, 0.75, 14.431));
  return Math.round(14830 * p);
}
function drawTelemetry(t) {
  const x = 1560, rx = 1840, y0 = 210;
  const alt = altitudeAt(t);
  // big altitude number, right-aligned so it can never clip at the frame edge
  const p = ss(seg(t, 0.9, 2.2));
  ctx.save();
  ctx.globalAlpha = p;
  plex(alt.toLocaleString('en-US'), rx, y0, 92, t >= T.event ? C.red : C.t1, 'right', 200);
  mono('ALT · FT', rx, y0 + 34, 16, C.t3, 'right');
  ctx.restore();
  if (t >= T.event) {
    mono('HOLD', rx, y0 + 68, 16, C.red, 'right', 400);
    leader(rx - 70, y0 + 56, rx, y0 + 56, C.red);
  }
  // manifest lines, written in as the climb settles
  const lines = [
    ['FLT', 'AS1282'],
    ['REG', 'N704AL · 737-9 MAX'],
    ['DEP', 'PDX · 17:07 PST'],
    ['ABOARD', '177'],
  ];
  lines.forEach(([k, v], i) => {
    const ly = y0 + 92 + i * 40;
    scanWrite(k, x, ly, '300 16px "JBM", monospace', C.t3, t, 3.0 + i * 0.5, 0.8);
    scanWrite(v, x + 92, ly, '300 16px "JBM", monospace', C.t2, t, 3.2 + i * 0.5, 0.8);
  });
  // cabin-pressure trace (bottom right): flat, then a sharp drop at the event
  const bx = 1420, by = 880, bw = 420, bh = 90;
  ctx.strokeStyle = C.t3; ctx.lineWidth = 1; ctx.strokeRect(bx, by, bw, bh);
  mono('CABIN ΔP', bx + 8, by - 10, 14, C.t3);
  ctx.setLineDash([4, 4]); ctx.strokeStyle = C.red;
  ctx.beginPath(); ctx.moveTo(bx, by + 30); ctx.lineTo(bx + bw, by + 30); ctx.stroke();
  ctx.setLineDash([]);
  mono('THRESHOLD', bx + bw - 92, by + 22, 12, C.red);
  ctx.strokeStyle = C.echo; ctx.lineWidth = 2;
  ctx.beginPath();
  // the flat trace draws on progressively through the climb, then drops at the event
  const endX = bx + bw * 0.55 * seg(t, 0.75, 14.4);
  ctx.moveTo(bx, by + 62);
  ctx.lineTo(endX, by + 62);
  if (t >= T.event) {
    ctx.lineTo(bx + bw * 0.58, by + 78);
    ctx.lineTo(bx + bw, by + 80);
  }
  ctx.stroke();
}

// ---------- the blowout (t ≥ 15.5): plug, hole, radial ping ----------
function drawEvent(t) {
  const u = t - T.event;
  const holeX = JET.cx + JET.plugLX, holeY = JET.cy - 8;
  // the hole: dark panel with a red rim where the plug was
  ctx.fillStyle = '#000';
  ctx.fillRect(holeX - 26, JET.cy - JET.r * 0.72, 52, JET.r * 1.1);
  ctx.strokeStyle = C.red; ctx.lineWidth = 2;
  ctx.strokeRect(holeX - 26, JET.cy - JET.r * 0.72, 52, JET.r * 1.1);
  // the plug itself, tumbling away (warm accent) with two wireframe after-images
  const drift = eio(seg(t, T.event, T.event + 3.2));
  const px = holeX + drift * 260, py = holeY + drift * 150 - Math.sin(drift * Math.PI) * 40;
  const rot = drift * 0.9;
  for (const [dx, a] of [[-70, 0.14], [-35, 0.25]]) {
    ctx.save();
    ctx.translate(px + dx, py + dx * 0.3); ctx.rotate(rot * 0.7);
    ctx.strokeStyle = `rgba(242,196,141,${a})`; ctx.lineWidth = 1.5;
    ctx.strokeRect(-26, -31, 52, 62);
    ctx.restore();
  }
  ctx.save();
  ctx.translate(px, py); ctx.rotate(rot);
  ctx.strokeStyle = C.warm; ctx.lineWidth = 2.5;
  ctx.strokeRect(-26, -31, 52, 62);
  ctx.beginPath(); ctx.moveTo(-26, -13); ctx.lineTo(26, -13); ctx.moveTo(-26, 13); ctx.lineTo(26, 13); ctx.stroke();
  ctx.restore();
  // radial ping from the hole (native move 5): three rings, one per 0.5 s
  for (let k = 0; k < 3; k++) {
    const rt = u - k * 0.5;
    if (rt < 0) continue;
    const rr = rt * 420, a = Math.max(0, 0.7 * (1 - rt / 2.2));
    ctx.strokeStyle = `rgba(179,219,255,${a.toFixed(3)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(holeX, holeY, rr, 0, Math.PI * 2); ctx.stroke();
  }
  // red readout, written by the scan bar
  const ry = 150;
  scanWrite('LEFT MED PLUG SEPARATION', 120, ry, '400 22px "JBM", monospace', C.red, t, 15.6, 0.9);
  scanWrite('RAPID DECOMPRESSION', 120, ry + 34, '400 22px "JBM", monospace', C.red, t, 15.9, 0.9);
  leader(120, ry + 52, 120, ry + 120, C.red);
  scanWrite('ROW 26 · LEFT SIDE', 120, ry + 150, '300 16px "JBM", monospace', C.t2, t, 16.4, 0.8);
}

// ---------- the empty seat (t ≥ 23): row strip 24–28 ----------
function drawSeat(t) {
  const x0 = 300, y0 = 300, w = 1320, h = 420;
  ctx.strokeStyle = C.t3; ctx.lineWidth = 1; ctx.strokeRect(x0, y0, w, h);
  scanWrite('FUSELAGE · ROWS 24–28 · LOOKING AFT', x0 + 24, y0 + 44, '300 16px "JBM", monospace', C.t3, t, 23.1, 0.8);
  const rows = [24, 25, 26, 27, 28];
  const cw = 220, ch = 240, gap = 28;
  rows.forEach((row, i) => {
    const rx = x0 + 40 + i * (cw + gap), ry = y0 + 90;
    const p = ss(seg(t, 23.3 + i * 0.35, 23.3 + i * 0.35 + 0.7));
    ctx.save(); ctx.globalAlpha = p;
    ctx.strokeStyle = C.t3; ctx.strokeRect(rx, ry, cw, ch);
    mono(`ROW ${row}`, rx + 12, ry + 30, 16, C.t3);
    // 3-3 seats: six across the row block
    for (let s = 0; s < 6; s++) {
      const sx = rx + 12 + s * 34;
      const is26A = row === 26 && s === 0;
      if (is26A) {
        ctx.strokeStyle = C.echo; ctx.lineWidth = 2.5;
        ctx.strokeRect(sx, ry + 80, 30, 44);
        ctx.beginPath(); ctx.moveTo(sx + 7, ry + 102); ctx.lineTo(sx + 23, ry + 102); ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(196,206,216,0.55)';
        ctx.fillRect(sx, ry + 80, 30, 44);
      }
    }
    if (row === 26) {
      mono('26A', rx + 18, ry + 170, 20, C.echo, 'left', 400);
      scanWrite('UNOCCUPIED', rx + 74, ry + 170, '300 16px "JBM", monospace', C.echo, t, 25.2, 0.7);
    }
    ctx.restore();
  });
  // the count, below the row boxes so the big numbers never cross a border
  plex('177', x0 + 24, y0 + h - 20, 64, C.t1, 'left', 200);
  mono('ABOARD', x0 + 190, y0 + h - 32, 18, C.t3);
  plex('0', x0 + 420, y0 + h - 20, 64, C.t1, 'left', 200);
  mono('FATALITIES', x0 + 480, y0 + h - 32, 18, C.t3);
  leader(x0 + 380, y0 + h - 80, x0 + 380, y0 + h - 20, C.t3);
}

// ---------- the question (t ≥ 30): 4 bolts / 153 flights ----------
function drawCompare(t) {
  const y0 = 330;
  // left: 4
  scanWrite('4', 300, y0 + 130, '200 170px "Plex", sans-serif', C.t1, t, 30.2, 0.9, 60);
  scanWrite('BOLTS MISSING', 300, y0 + 190, '400 22px "JBM", monospace', C.red, t, 30.9, 0.7);
  scanWrite('FROM DAY ONE', 300, y0 + 224, '300 16px "JBM", monospace', C.t2, t, 31.2, 0.7);
  // divider
  const dp = ss(seg(t, 30.6, 31.4));
  ctx.save(); ctx.globalAlpha = dp;
  leader(940, y0 - 40, 940, y0 + 260, C.t3);
  ctx.restore();
  // right: 153 (the warm accent)
  scanWrite('153', 1010, y0 + 130, '200 170px "Plex", sans-serif', C.warm, t, 31.6, 0.9, 60);
  scanWrite('FLIGHTS', 1010, y0 + 190, '400 22px "JBM", monospace', C.t1, t, 32.3, 0.7);
  scanWrite('BEFORE THE WALL BLEW OUT', 1010, y0 + 224, '300 16px "JBM", monospace', C.t2, t, 32.6, 0.7);
  mono('NTSB AIR-25-04 · THE QUESTION THE REPORT HAD TO ANSWER', 300, y0 + 300, 16, C.t3);
}

// ---------- title / end card / source tag / subtitles ----------
function drawTitle(t) {
  scanWrite('THE HOLE IN ROW 26', 120, 150, '200 64px "Plex", sans-serif', C.t1, t, T.title, 1.3, 30);
  scanWrite('ALASKA AIRLINES FLIGHT 1282 · 5 JAN 2024', 120, 190, '300 16px "JBM", monospace', C.t2, t, T.title + 0.7, 1.0);
}
function drawCard(t) {
  scanWrite('THE DOOR PLUG', 120, 980, '200 54px "Plex", sans-serif', C.t1, t, T.card, 0.7, 26);
  scanWrite('EPISODE 3 · RADAR SWEEP DOCUMENTARY', 120, 1018, '300 16px "JBM", monospace', C.t2, t, T.card + 0.35, 0.6);
}
function drawSourceTag(t) {
  const p = ss(seg(t, 1.0, 1.8));
  ctx.save(); ctx.globalAlpha = p;
  mono('FORENSIC RECONSTRUCTION · NTSB AIR-25-04 (JUN 2025)', 120, 1052, 15, C.t3);
  ctx.restore();
}
function drawSubtitles(t) {
  if (NOSUB) return;
  const cap = cueAt(t);
  if (!cap) return;
  ctx.font = '300 29px "Plex", sans-serif';
  const maxW = 1240;
  const words = cap.split(' '), lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  const lh = 38, bh = lines.length * lh + 22;
  const bx = 120, by = 880 - bh;
  ctx.fillStyle = C.plate;
  ctx.fillRect(bx - 16, by - 8, Math.max(...lines.map(l => ctx.measureText(l).width)) + 32, bh + 16);
  ctx.fillStyle = C.t1; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  lines.forEach((l, i) => ctx.fillText(l, bx, by + 30 + i * lh));
}

// ---------- foley & music events ----------
const EV = [];
EV.push({ t: 0.2, type: 'ignite' });
for (let k = 0; k < 8; k++) EV.push({ t: +(0.25 + k * 0.625).toFixed(3), type: 'ping' });
EV.push({ t: T.title, type: 'title' });
EV.push({ t: T.sil1Start, type: 'silence1' });
EV.push({ t: T.event, type: 'blowout' });
EV.push({ t: T.event + 0.05, type: 'ring' });
EV.push({ t: T.seatIn, type: 'seat' });
EV.push({ t: T.sil2Start, type: 'silence2' });
EV.push({ t: T.compare, type: 'compare' });
EV.push({ t: T.card, type: 'card' });
EV.sort((a, b) => a.t - b.t);
window.EV = EV;
window.DUR = DUR;

// ---------- frame renderer ----------
window.render = t => {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const view = t < 23 ? 'climb' : t < 30 ? 'seat' : 'compare';

  if (view === 'climb') {
    drawClimbScene(t);
    // scan composite: settled echoes behind the front, fresh glow at the front
    const sx = scanX(t);
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.rect(0, 0, Math.max(0, sx - 260), H); ctx.clip();
    ctx.drawImage(scene, 0, 0);
    ctx.restore();
    if (sx > 0) {
      ctx.save();
      ctx.beginPath(); ctx.rect(Math.max(0, sx - 260), 0, 260, H); ctx.clip();
      ctx.drawImage(scene, 0, 0);
      ctx.restore();
      // the bright front line
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillRect(sx - 1, 0, 2, H);
      ctx.fillStyle = 'rgba(179,219,255,0.25)';
      ctx.fillRect(sx - 14, 0, 14, H);
    }
    if (t >= T.event) drawEvent(t);
    if (t < T.event) drawTitle(t);
    drawTelemetry(t);
  } else if (view === 'seat') {
    drawSeat(t);
  } else {
    drawCompare(t);
  }

  if (t >= T.card) drawCard(t);
  drawSourceTag(t);
  drawSubtitles(t);

  // sink to black
  if (t >= T.fadeOut) {
    ctx.fillStyle = `rgba(0,0,0,${ss(seg(t, T.fadeOut, T.end)).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
};

// ---------- readcheck contract: window.TEXTS(t) ----------
// Every piece of text visible at t, with its full screen box. Scan-written text is
// reported in full from the moment its write starts (the box is in frame from then).
// Subtitles are not reported (their hold is set by the .srt). The counting altitude
// and the end card carry pass: true — a gauge reading, and card fine print.
function textBox(id, text, x, y, font, pass = false) {
  const size = parseFloat((font.match(/(\d+(?:\.\d+)?)px/) || [0, 16])[1]);
  ctx.save();
  ctx.font = font;
  const w = ctx.measureText(text).width;
  ctx.restore();
  return { id, text, x0: Math.round(x), y0: Math.round(y - size), x1: Math.round(x + w), y1: Math.round(y + size * 0.25), pass };
}
window.TEXTS = t => {
  const out = [];
  const F_TITLE = '200 64px "Plex", sans-serif';
  const F_SUB = '300 16px "JBM", monospace';
  const F_MONO16 = '300 16px "JBM", monospace';
  const F_MONO22 = '400 22px "JBM", monospace';
  const view = t < 23 ? 'climb' : t < 30 ? 'seat' : 'compare';
  if (view === 'climb') {
    if (t >= T.title && t < T.event) {
      out.push(textBox('title', 'THE HOLE IN ROW 26', 120, 150, F_TITLE));
      out.push(textBox('title-sub', 'ALASKA AIRLINES FLIGHT 1282 · 5 JAN 2024', 120, 190, F_SUB));
    }
    if (t >= 0.9) {
      out.push(textBox('alt', altitudeAt(t).toLocaleString('en-US'), 1560, 210, '200 92px "Plex", sans-serif', true));
      out.push(textBox('alt-label', 'ALT · FT', 1560, 244, F_MONO16, true));
    }
    const manifest = [
      ['FLT', 'AS1282', 3.0], ['REG', 'N704AL · 737-9 MAX', 3.5],
      ['DEP', 'PDX · 17:07 PST', 4.0], ['ABOARD', '177', 4.5],
    ];
    manifest.forEach(([k, v, t0], i) => {
      const ly = 210 + 92 + i * 40;
      if (t >= t0) {
        out.push(textBox('man-' + k, k, 1560, ly, F_MONO16));
        out.push(textBox('man-' + k + '-v', v, 1652, ly, F_MONO16));
      }
    });
    if (t >= 3.0) {
      out.push(textBox('dp-label', 'CABIN ΔP', 1428, 870, '300 14px "JBM", monospace'));
      out.push(textBox('dp-thr', 'THRESHOLD', 1748, 902, '300 12px "JBM", monospace'));
    }
    if (t >= 15.6) {
      out.push(textBox('ev1', 'LEFT MED PLUG SEPARATION', 120, 150, F_MONO22));
      out.push(textBox('ev2', 'RAPID DECOMPRESSION', 120, 184, F_MONO22));
    }
    if (t >= 16.4) out.push(textBox('ev3', 'ROW 26 · LEFT SIDE', 120, 300, F_MONO16));
  } else if (view === 'seat') {
    out.push(textBox('seat-head', 'FUSELAGE · ROWS 24–28 · LOOKING AFT', 324, 344, F_MONO16));
    [24, 25, 26, 27, 28].forEach((row, i) => {
      if (t >= 23.3 + i * 0.35) {
        const rx = 300 + 40 + i * 248;
        out.push(textBox('row-' + row, 'ROW ' + row, rx + 12, 420, F_MONO16));
      }
    });
    if (t >= 25.2) {
      out.push(textBox('seat-26a', '26A', 854, 560, '400 20px "JBM", monospace'));
      out.push(textBox('seat-26a-u', 'UNOCCUPIED', 910, 560, F_MONO16));
    }
    out.push(textBox('count-177', '177', 324, 700, '200 64px "Plex", sans-serif'));
    out.push(textBox('count-177-l', 'ABOARD', 490, 688, '300 18px "JBM", monospace'));
    out.push(textBox('count-0', '0', 720, 700, '200 64px "Plex", sans-serif'));
    out.push(textBox('count-0-l', 'FATALITIES', 780, 688, '300 18px "JBM", monospace'));
  } else {
    if (t >= 30.2) out.push(textBox('cmp-4', '4', 300, 460, '200 170px "Plex", sans-serif'));
    if (t >= 30.9) out.push(textBox('cmp-4-l', 'BOLTS MISSING', 300, 520, F_MONO22));
    if (t >= 31.2) out.push(textBox('cmp-4-s', 'FROM DAY ONE', 300, 554, F_MONO16));
    if (t >= 31.6) out.push(textBox('cmp-153', '153', 1010, 460, '200 170px "Plex", sans-serif'));
    if (t >= 32.3) out.push(textBox('cmp-153-l', 'FLIGHTS', 1010, 520, F_MONO22));
    if (t >= 32.6) out.push(textBox('cmp-153-s', 'BEFORE THE WALL BLEW OUT', 1010, 554, F_MONO16));
    out.push(textBox('cmp-q', 'NTSB AIR-25-04 · THE QUESTION THE REPORT HAD TO ANSWER', 300, 630, F_MONO16));
  }
  if (t >= T.card) {
    out.push(textBox('card', 'THE DOOR PLUG', 120, 980, '200 54px "Plex", sans-serif', true));
    out.push(textBox('card-sub', 'EPISODE 3 · RADAR SWEEP DOCUMENTARY', 120, 1018, F_SUB, true));
  }
  if (t >= 1.0) {
    out.push(textBox('src', 'FORENSIC RECONSTRUCTION · NTSB AIR-25-04 (JUN 2025)', 120, 1052, '300 15px "JBM", monospace'));
  }
  return out;
};
window.SUBCHECK = null;
await document.fonts.ready;
window.SUBCHECK = (() => {
  const m = document.createElement('canvas').getContext('2d');
  m.font = '300 29px "Plex", sans-serif';
  const safe = 1240;
  const cues = CUES.map(c => {
    const we = Math.round(m.measureText(c.en).width);
    return { id: c.id, we, ok: we <= safe, en: c.en };
  });
  return { safe, cues, ok: cues.every(c => c.ok) };
})();
window.render(Number(new URLSearchParams(location.search).get('t') || 0));
window.READY = true;
