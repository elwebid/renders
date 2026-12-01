// The Record: Episode 3, Scene 2 — Alaska Airlines Flight 1282 (45.0 s, 1920x1080, 24 fps)
// Visual Investigation grammar, Canvas 2D, deterministic render(t).
// The service record (154 flight-dots), the people (177 dots, 8 injured, 0 dead),
// the contrast (two silent months vs six minutes), the plug-door schematic,
// and the closing headline. All evidence is drawn from the report figures.
import { T, DUR, VO } from './timeline.js';

const Q = new URLSearchParams(location.search);
const NOSUB = Q.get('nosub') === '1';
const W = 1920, H = 1080;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

// ---------- palette (STYLE.md §3) ----------
const C = {
  bg: '#0B0C0E', panel: '#141619', line: '#2E3238',
  text: '#ECEAE4', dim: '#8B9097', faint: '#4A4F57', acc: '#FF4A2E',
  paper: '#E4E0D4', ink: '#1D1D1B', paperDim: '#55524A', paperLine: '#BDB8AA',
};

// ---------- helpers ----------
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const eo = t => { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };
const eio = t => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
function mulberry(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function plex(s, x, y, size, col, align = 'left', weight = 700) {
  ctx.fillStyle = col; ctx.font = `${weight} ${size}px "Plex", sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, x, y);
}
function mono(s, x, y, size, col, align = 'left', weight = 400) {
  ctx.fillStyle = col; ctx.font = `${weight} ${size}px "Mono", monospace`;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, x, y);
}
function tw(s, font) {
  ctx.save(); ctx.font = font; const w = ctx.measureText(s).width; ctx.restore(); return w;
}
function hair(x0, y0, x1, y1, col = C.line, w = 1, dash) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore();
}
function rect(x, y, w, h, col = C.line, lw = 1, dash) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw;
  if (dash) ctx.setLineDash(dash);
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); ctx.restore();
}
function fill(x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }
function flashRect(t, at, X, Y, w, h, d = 0.14) {
  const k = 1 - seg(t, at, at + d);
  if (t < at || k <= 0) return;
  ctx.save(); ctx.globalAlpha = k; fill(X, Y, w, h, '#fff'); ctx.restore();
}
// Source tag: 6x12 chip + mono text (STYLE.md §4)
function tag(s, X, Y, o = {}) {
  const a = o.a ?? 1;
  mono(s, X + 14, Y, o.s || 16, o.c || C.text, 'left', 600);
  ctx.save(); ctx.globalAlpha = a; fill(X, Y - 11, 6, 12, o.chip || C.text); ctx.restore();
}
// Ring callout: thin red circle drawn clockwise, then a leader + label (STYLE.md §8)
function ring(cx, cy, r, k, label, side = 1) {
  if (k <= 0) return;
  ctx.save(); ctx.strokeStyle = C.acc; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * eo(k)); ctx.stroke(); ctx.restore();
  if (label && k > 0.6) {
    const a = seg(k, 0.6, 0.75);
    const lx = cx + side * r * 0.72, ly = cy - r * 0.72, ex = lx + side * 40, ey = ly - 30;
    ctx.save(); ctx.globalAlpha = a;
    hair(lx, ly, ex, ey, C.acc, 1.5); hair(ex, ey, ex + side * 14, ey, C.acc, 1.5);
    ctx.restore();
    mono(label, ex + side * 20, ey + 7, 18, C.acc, side > 0 ? 'left' : 'right', 600);
  }
}

// ---------- grain (STYLE.md §2: six 256² tiles, only on sources — here, the paper card) ----------
const GRAIN = [];
for (let g = 0; g < 6; g++) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const gx = c.getContext('2d');
  const d = gx.createImageData(256, 256);
  const r = mulberry(g * 99 + 7);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = 128 + (r() + r() + r() - 1.5) * 120;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255;
  }
  gx.putImageData(d, 0, 0); GRAIN.push(c);
}
let FR = 0;
function paperPlate(X, Y, w, h, o = {}) {
  ctx.save(); ctx.globalAlpha = o.a ?? 1;
  fill(X, Y, w, h, C.paper);
  ctx.beginPath(); ctx.rect(X, Y, w, h); ctx.clip();
  ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha *= 0.10;
  const g = GRAIN[FR % 6];
  for (let gy = Y; gy < Y + h; gy += 256) for (let gx = X; gx < X + w; gx += 256) ctx.drawImage(g, gx, gy);
  ctx.restore();
  rect(X, Y, w, h, C.paperLine, 1);
  if (o.flash > 0) { ctx.save(); ctx.globalAlpha = o.flash * (o.a ?? 1); fill(X, Y, w, h, '#fff'); ctx.restore(); }
}

// ---------- subtitles (cues.json, written by tools/export.mjs) ----------
// Visual Investigation: one centred English line at the bottom (STYLE.md §4).
const CUES = await (await fetch('cues.json')).json();
function cueAt(t) { for (const c of CUES) if (t >= c.t0 && t < c.t1) return c.en; return null; }
function drawSubtitles(t) {
  if (NOSUB) return;
  const cap = cueAt(t);
  if (!cap) return;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 10;
  plex(cap, W / 2, 1000, 30, C.text, 'center', 500);
  ctx.restore();
}

// ---------- section 1: the record (0–14) ----------
// 154 flight-dots: 14 cols x 11 rows, one per flight; the 154th (Flight 1282) is red.
const DOTS = { x: 1080, y: 310, cols: 14, rows: 11, step: 34, r: 7 };
function dotXY(i) {
  return [DOTS.x + (i % DOTS.cols) * DOTS.step, DOTS.y + Math.floor(i / DOTS.cols) * DOTS.step];
}
function litCount(t) {
  return Math.min(154, Math.max(0, Math.floor((t - T.dotsStart) / 0.045) + 1));
}
function sRecord(t) {
  flashRect(t, 0, 0, 0, W, H, 0.13);
  plex('THE RECORD', 60, 150, 54, C.text);
  mono('N704AL · BOEING 737-9 MAX', 60, 190, 20, C.dim, 'left', 600);
  // paper card: report figures, re-typeset
  const CX = 60, CY = 260, CW = 860, CH = 360;
  if (t >= T.paperCard) {
    tag('REPORT · NTSB AIR-25-04', CX, CY - 16);
    paperPlate(CX, CY, CW, CH, { flash: 1 - seg(t, T.paperCard, T.paperCard + 0.12) });
    const rows = [
      ['AIRCRAFT', 'BOEING 737-9 MAX'],
      ['REGISTRATION', 'N704AL'],
      ['TOTAL TIME', '510 HOURS · 154 FLIGHTS'],
      ['IN SERVICE', '≈ 2 MONTHS'],
    ];
    rows.forEach(([k, v], i) => {
      const ry = CY + 78 + i * 72;
      mono(k, CX + 28, ry, 18, C.paperDim, 'left', 600);
      mono(v, CX + 280, ry, 26, C.ink, 'left', 600);
      if (i < 3) hair(CX + 28, ry + 26, CX + CW - 28, ry + 26, C.paperLine, 1);
    });
    // red highlight wiped left→right over the TOTAL TIME line, as the voice says "510"
    const hk = eo(seg(t, T.highlight, T.highlight + 0.75));
    if (hk > 0) {
      const hy = CY + 78 + 2 * 72 - 26, hw = tw('510 HOURS · 154 FLIGHTS', '600 26px "Mono", monospace');
      ctx.save(); ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = 'rgba(255,74,46,0.6)';
      ctx.fillRect(CX + 280, hy, hw * hk, 34);
      ctx.restore();
    }
    mono('RE-TYPESET FROM THE FINAL REPORT', CX + 28, CY + CH - 24, 14, C.paperDim, 'left', 600);
  }
  // flight-dots + counting readout
  const n = litCount(t);
  plex(String(n), DOTS.x, 268, 110, C.text, 'left', 700);
  mono('FLIGHTS', DOTS.x + tw(String(n), '700 110px "Plex", sans-serif') + 24, 268, 24, C.dim, 'left', 600);
  for (let i = 0; i < n; i++) {
    const [dx, dy] = dotXY(i);
    ctx.fillStyle = i === 153 ? C.acc : C.text;
    ctx.beginPath(); ctx.arc(dx, dy, DOTS.r, 0, Math.PI * 2); ctx.fill();
  }
  // red leader from the highlighted card line to the dot field
  if (t >= T.highlight) {
    const lk = seg(t, T.highlight, T.highlight + 0.45);
    hair(CX + CW, CY + 78 + 2 * 72 - 8, lerp(CX + CW, DOTS.x - 16, lk), CY + 78 + 2 * 72 - 8, C.acc, 1.5, [3, 4]);
  }
  if (n === 154) {
    const [lx, ly] = dotXY(153);
    ring(lx, ly, 15, seg(t, T.dotsDone, T.dotsDone + 0.5));
    const la = seg(t, T.dotsDone + 0.3, T.dotsDone + 0.8);
    mono('FLIGHT 1282 · THE 154TH', DOTS.x, 730, 18, C.acc, 'left', 600);
    ctx.save(); ctx.globalAlpha = la;
    mono('ONE DOT = ONE FLIGHT', DOTS.x, 758, 16, C.dim, 'left', 600);
    ctx.restore();
  }
}

// ---------- section 2: the people (14–21) ----------
// 171 passengers (19 x 9) + 6 crew; 8 dots turn to red rings (7 passengers + 1 crew).
const PAX = { x: 120, y: 280, cols: 19, rows: 9, step: 40, r: 8 };
const INJURED_PAX = [5, 23, 41, 67, 89, 112, 150];
const INJURED_CREW = 3;
function sPeople(t) {
  flashRect(t, T.people, 0, 0, W, H, 0.13);
  plex('THE PEOPLE', 60, 150, 54, C.text);
  mono('ABOARD FLIGHT 1282 · 5 JAN 2024', 60, 190, 20, C.dim, 'left', 600);
  mono('171 PASSENGERS', PAX.x, 250, 18, C.dim, 'left', 600);
  for (let i = 0; i < 171; i++) {
    const dx = PAX.x + (i % PAX.cols) * PAX.step;
    const dy = PAX.y + Math.floor(i / PAX.cols) * PAX.step;
    ctx.fillStyle = C.text;
    ctx.beginPath(); ctx.arc(dx, dy, PAX.r, 0, Math.PI * 2); ctx.fill();
    const k = INJURED_PAX.indexOf(i);
    if (k >= 0) {
      const rt = T.ringsStart + k * 0.35;
      const rk = seg(t, rt, rt + 0.25);
      if (rk > 0) {
        ctx.save(); ctx.globalAlpha = rk;
        ctx.strokeStyle = C.acc; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(dx, dy, 14, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }
  }
  mono('6 CREW', PAX.x, 700, 18, C.dim, 'left', 600);
  for (let i = 0; i < 6; i++) {
    const dx = PAX.x + i * PAX.step, dy = 730;
    ctx.fillStyle = C.text;
    ctx.beginPath(); ctx.arc(dx, dy, PAX.r, 0, Math.PI * 2); ctx.fill();
    if (i === INJURED_CREW) {
      const rt = T.ringsStart + 7 * 0.35;
      const rk = seg(t, rt, rt + 0.25);
      if (rk > 0) {
        ctx.save(); ctx.globalAlpha = rk;
        ctx.strokeStyle = C.acc; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(dx, dy, 14, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }
  }
  // right: the outcome in numbers (the injured count appears with the first ring)
  const rings = Math.min(8, Math.max(0, Math.floor((t - T.ringsStart) / 0.35) + 1));
  plex('0', 1080, 470, 200, C.text, 'left', 700);
  mono('FATALITIES', 1080, 520, 28, C.dim, 'left', 600);
  hair(1080, 560, 1800, 560, C.line, 1);
  if (t >= T.ringsStart) {
    plex(String(rings), 1080, 700, 120, C.acc, 'left', 700);
    mono('MINOR INJURIES', 1080 + tw(String(rings), '700 120px "Plex", sans-serif') + 24, 700, 24, C.text, 'left', 600);
    mono('7 PASSENGERS · 1 FLIGHT ATTENDANT', 1080, 750, 18, C.dim, 'left', 600);
  }
  mono('NTSB AIR-25-04', 1080, 860, 16, C.faint, 'left', 600);
}

// ---------- section 3: the contrast (21–27.5) ----------
function sContrast(t) {
  flashRect(t, T.contrast, 0, 0, W, H, 0.13);
  mono('ONE DEFECT, TWO SCALES', 60, 170, 20, C.dim, 'left', 600);
  if (t >= T.leftCol) {
    flashRect(t, T.leftCol, 60, 240, 860, 420, 0.12);
    plex('HID SILENTLY', 60, 460, 72, C.text);
    mono('≈ 2 MONTHS', 60, 540, 48, C.text, 'left', 600);
    mono('153 FLIGHTS', 60, 592, 28, C.dim, 'left', 600);
  }
  hair(960, 240, 960, 800, C.line, 1);
  if (t >= T.rightCol) {
    flashRect(t, T.rightCol, 1020, 240, 840, 420, 0.12);
    plex('FAILED', 1020, 460, 72, C.acc);
    mono('6 MINUTES', 1020, 540, 48, C.acc, 'left', 600);
    mono('OUT OF PORTLAND', 1020, 592, 28, C.dim, 'left', 600);
  }
}

// ---------- section 4: the plug-door schematic (27.5–38.5) ----------
// Cross-section through the door: cabin left, outside right. The plug is a plate
// wider than the aperture; cabin pressure seats it against the stops; 4 bolt
// positions are marked MISSING. Labelled SCHEMATIC · NOT TO SCALE.
const SCH = { x: 60, y: 230, w: 1180, h: 650 };
function sGeometry(t) {
  flashRect(t, T.geometry, 0, 0, W, H, 0.13);
  plex('THE PLUG DOOR', 60, 150, 54, C.text);
  tag('SCHEMATIC · NOT TO SCALE', 60, 190, { c: C.dim, chip: C.dim });
  // slow push 1.00 → 1.03 around the panel centre (the "camera" never moves)
  const push = 1 + 0.03 * seg(t, T.geometry, T.headline);
  ctx.save();
  ctx.translate(SCH.x + SCH.w / 2, SCH.y + SCH.h / 2);
  ctx.scale(push, push);
  ctx.translate(-(SCH.x + SCH.w / 2), -(SCH.y + SCH.h / 2));
  fill(SCH.x, SCH.y, SCH.w, SCH.h, C.panel);
  rect(SCH.x, SCH.y, SCH.w, SCH.h, C.line, 1);
  const SKIN_X = 700, AP_TOP = 480, AP_BOT = 620, PLUG_W = 140, PLUG_H = 200, PLUG_Y = 450;
  // fuselage skin: two segments with the aperture between them
  const sk = seg(t, T.geometry, T.geometry + 0.8);
  if (sk > 0) {
    ctx.strokeStyle = C.text; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(SKIN_X, 280); ctx.lineTo(SKIN_X, 280 + (AP_TOP - 280) * sk);
    ctx.moveTo(SKIN_X, AP_BOT); ctx.lineTo(SKIN_X, AP_BOT + (820 - AP_BOT) * sk);
    ctx.stroke();
    mono('SKIN', SKIN_X + 16, 300, 16, C.dim, 'left', 600);
    mono('CABIN', 400, 270, 18, C.dim, 'left', 600);
    mono('OUTSIDE', 900, 270, 18, C.dim, 'left', 600);
  }
  // stop fittings: blocks in the gap between the plug's rim and the skin,
  // at the aperture's top and bottom edges — the rim bears on them.
  const stk = seg(t, T.geometry + 0.8, T.geometry + 1.3);
  if (stk > 0) {
    ctx.save(); ctx.globalAlpha = stk;
    fill(SKIN_X - 20, AP_TOP - 20, 20, 20, C.text);
    fill(SKIN_X - 20, AP_BOT, 20, 20, C.text);
    mono('STOPS', SKIN_X + 30, AP_TOP - 2, 16, C.dim, 'left', 600);
    hair(SKIN_X + 16, AP_TOP - 8, SKIN_X + 2, AP_TOP - 8, C.dim, 1);
    ctx.restore();
  }
  // the plug: a plate wider than the aperture, sliding in from the cabin side
  // to sit against the stops (its rim stops 20 px short of the skin)
  const pk = eio(seg(t, T.plugIn, T.plugIn + 1.7));
  if (pk > 0) {
    const plugX = lerp(400, SKIN_X - PLUG_W - 20, pk);
    fill(plugX, PLUG_Y, PLUG_W, PLUG_H, '#2E3238');
    rect(plugX, PLUG_Y, PLUG_W, PLUG_H, C.text, 2);
    mono('PLUG', plugX + PLUG_W / 2, PLUG_Y + PLUG_H / 2 + 6, 16, C.text, 'center', 600);
  }
  // cabin-pressure arrows pushing the plug against the skin
  const ARROWS = [[380, 500], [380, 550], [380, 600]];
  ARROWS.forEach(([ax, ay], i) => {
    const ak = seg(t, T.pressure + i * 0.4, T.pressure + i * 0.4 + 0.6);
    if (ak <= 0) return;
    const ex = SKIN_X - PLUG_W - 20;
    ctx.save(); ctx.strokeStyle = C.text; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(lerp(ax, ex, ak), ay); ctx.stroke();
    if (ak > 0.9) {
      ctx.fillStyle = C.text;
      ctx.beginPath(); ctx.moveTo(ex, ay); ctx.lineTo(ex - 12, ay - 6); ctx.lineTo(ex - 12, ay + 6); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  });
  if (t >= T.pressure) mono('CABIN PRESSURE', 380, 470, 18, C.text, 'left', 600);
  // 4 bolt positions: red dashed squares at the plug's corners, one per 0.8 s,
  // each labelled MISSING above (top) or below (bottom) its square.
  const BOLTS = [
    { x: 528, y: 438, ly: 428 }, { x: 668, y: 438, ly: 428 },
    { x: 528, y: 638, ly: 682 }, { x: 668, y: 638, ly: 682 },
  ];
  BOLTS.forEach((b, i) => {
    const bt = T.boltsStart + i * 0.8;
    const bk = seg(t, bt, bt + 0.3);
    if (bk <= 0) return;
    ctx.save(); ctx.globalAlpha = bk;
    rect(b.x, b.y, 24, 24, C.acc, 2, [4, 3]);
    mono('MISSING', b.x + 12, b.ly, 14, C.acc, 'center', 600);
    ctx.restore();
  });
  ctx.restore();
  // right-hand annotations, appearing with each element
  const ANN = [
    [T.plugIn, 320, 'THE DOOR IS LARGER', 'THAN THE HOLE'],
    [T.pressure, 460, 'PRESSURE HOLDS', 'IT SHUT'],
    [T.boltsStart, 600, '4 BOLTS · MISSING', null],
  ];
  ANN.forEach(([at, ay, l1, l2], i) => {
    const ak = seg(t, at, at + 0.1);
    if (ak <= 0) return;
    ctx.save(); ctx.globalAlpha = ak;
    hair(SCH.x + SCH.w, ay - 8, 1300, ay - 8, C.line, 1);
    plex(l1, 1300, ay, 26, i === 2 ? C.acc : C.text, 'left', 700);
    if (l2) plex(l2, 1300, ay + 34, 26, C.text, 'left', 700);
    ctx.restore();
  });
  if (t >= T.boltsStart + 1.5) {
    mono('THE BOLTS ONLY STOP IT SLIDING UP', 1300, 690, 18, C.dim, 'left', 600);
  }
}

// ---------- section 5: the closing headline (38.5–45) ----------
function sHeadline(t) {
  flashRect(t, T.headline, 0, 0, W, H, 0.13);
  plex('HOW DOES AN UNBOLTED', 120, 430, 84, C.text);
  plex('PANEL SURVIVE 153 FLIGHTS?', 120, 530, 84, C.text);
  hair(120, 580, 1000, 580, C.line, 1);
  mono('EPISODE 3 · THE DOOR PLUG', 120, 630, 20, C.dim, 'left', 600);
  tag('NTSB AIR-25-04', 120, 690);
  // mini schematic, static: skin, plug, one pressure arrow, one missing bolt
  const MX = 1350, MY = 300, MW = 450, MH = 300;
  fill(MX, MY, MW, MH, C.panel);
  rect(MX, MY, MW, MH, C.line, 1);
  const sx = MX + 280;
  ctx.strokeStyle = C.text; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(sx, MY + 30); ctx.lineTo(sx, MY + 110); ctx.moveTo(sx, MY + 190); ctx.lineTo(sx, MY + 270); ctx.stroke();
  fill(sx - 110, MY + 90, 110, 120, '#2E3238');
  rect(sx - 110, MY + 90, 110, 120, C.text, 2);
  ctx.strokeStyle = C.text; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(MX + 40, MY + 150); ctx.lineTo(sx - 122, MY + 150); ctx.stroke();
  ctx.fillStyle = C.text;
  ctx.beginPath(); ctx.moveTo(sx - 122, MY + 150); ctx.lineTo(sx - 134, MY + 144); ctx.lineTo(sx - 134, MY + 156); ctx.closePath(); ctx.fill();
  rect(sx - 12, MY + 78, 24, 24, C.acc, 2, [4, 3]);
  mono('BOLT · MISSING', sx + 24, MY + 96, 14, C.acc, 'left', 600);
  mono('PLUG DOOR · SCHEMATIC', MX, MY + MH + 34, 16, C.dim, 'left', 600);
}

// ---------- foley & music events ----------
const EV = [];
EV.push({ t: 0.0, type: 'cut' });
EV.push({ t: T.paperCard, type: 'paper' });
EV.push({ t: T.dotsStart, type: 'tickstart' });
EV.push({ t: T.highlight, type: 'highlight' });
EV.push({ t: T.dotsDone, type: 'flight1282' });
EV.push({ t: T.people, type: 'cut' });
EV.push({ t: T.ringsStart, type: 'rings' });
EV.push({ t: T.contrast, type: 'cut' });
EV.push({ t: T.leftCol, type: 'leftcol' });
EV.push({ t: T.rightCol, type: 'rightcol' });
EV.push({ t: T.geometry, type: 'cut' });
EV.push({ t: T.plugIn, type: 'plug' });
EV.push({ t: T.pressure, type: 'pressure' });
EV.push({ t: T.boltsStart, type: 'bolts' });
EV.push({ t: T.headline, type: 'headline' });
EV.sort((a, b) => a.t - b.t);
window.EV = EV;
window.DUR = DUR;

// ---------- frame renderer ----------
window.render = t => {
  FR = Math.floor(t * 24);
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  if (t < T.people) sRecord(t);
  else if (t < T.contrast) sPeople(t);
  else if (t < T.geometry) sContrast(t);
  else if (t < T.headline) sGeometry(t);
  else sHeadline(t);
  drawSubtitles(t);
  if (t >= T.fadeOut) {
    ctx.fillStyle = `rgba(0,0,0,${ss(seg(t, T.fadeOut, T.end)).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
};

// ---------- readcheck contract: window.TEXTS(t) ----------
// Key texts only (counters exempt via pass: true). Subtitles are checked via the .srt.
function textBox(id, text, x, y, font, pass = false) {
  const size = parseFloat((font.match(/(\d+(?:\.\d+)?)px/) || [0, 16])[1]);
  ctx.save();
  ctx.font = font;
  const w = ctx.measureText(text).width;
  ctx.restore();
  return { id, text, x0: Math.round(x), y0: Math.round(y - size), x1: Math.round(x + w), y1: Math.round(y + size * 0.25), pass };
}
const F_H = '700 54px "Plex", sans-serif';
const F_M18 = '600 18px "Mono", monospace';
const F_M20 = '600 20px "Mono", monospace';
const F_M16 = '400 16px "Mono", monospace';
window.TEXTS = t => {
  const out = [];
  if (t < T.people) {
    out.push(textBox('h-record', 'THE RECORD', 60, 150, F_H));
    out.push(textBox('h-record-sub', 'N704AL · BOEING 737-9 MAX', 60, 190, F_M20));
    if (t >= T.card) {
      out.push(textBox('card-tag', 'REPORT · NTSB AIR-25-04', 74, 244, '600 16px "Mono", monospace'));
      out.push(textBox('card-1', 'BOEING 737-9 MAX', 340, 338, '600 26px "Mono", monospace'));
      out.push(textBox('card-2', 'N704AL', 340, 410, '600 26px "Mono", monospace'));
      out.push(textBox('card-3', '510 HOURS · 154 FLIGHTS', 340, 482, '600 26px "Mono", monospace'));
      out.push(textBox('card-4', '≈ 2 MONTHS', 340, 554, '600 26px "Mono", monospace'));
    }
    out.push(textBox('dots-count', String(litCount(t)), DOTS.x, 268, '700 110px "Plex", sans-serif', true));
    out.push(textBox('dots-label', 'FLIGHTS', DOTS.x + 130, 268, '600 24px "Mono", monospace'));
    if (litCount(t) === 154) {
      out.push(textBox('dots-1282', 'FLIGHT 1282 · THE 154TH', DOTS.x, 730, '600 18px "Mono", monospace'));
      out.push(textBox('dots-one', 'ONE DOT = ONE FLIGHT', DOTS.x, 758, F_M16));
    }
  } else if (t < T.contrast) {
    out.push(textBox('h-people', 'THE PEOPLE', 60, 150, F_H));
    out.push(textBox('h-people-sub', 'ABOARD FLIGHT 1282 · 5 JAN 2024', 60, 190, F_M20));
    out.push(textBox('pax-label', '171 PASSENGERS', PAX.x, 250, F_M18));
    out.push(textBox('crew-label', '6 CREW', PAX.x, 700, F_M18));
    out.push(textBox('fat-0', '0', 1080, 470, '700 200px "Plex", sans-serif'));
    out.push(textBox('fat-0-l', 'FATALITIES', 1080, 520, '600 28px "Mono", monospace'));
    if (t >= T.ringsStart) {
      const rings = Math.min(8, Math.max(0, Math.floor((t - T.ringsStart) / 0.35) + 1));
      out.push(textBox('inj-8', String(rings), 1080, 700, '700 120px "Plex", sans-serif', true));
      out.push(textBox('inj-8-l', 'MINOR INJURIES', 1160, 700, '600 24px "Mono", monospace'));
      out.push(textBox('inj-8-s', '7 PASSENGERS · 1 FLIGHT ATTENDANT', 1080, 750, F_M18));
    }
  } else if (t < T.geometry) {
    out.push(textBox('con-frame', 'ONE DEFECT, TWO SCALES', 60, 170, F_M20));
    if (t >= T.leftCol) {
      out.push(textBox('con-left', 'HID SILENTLY', 60, 460, '700 72px "Plex", sans-serif'));
      out.push(textBox('con-left-2', '≈ 2 MONTHS', 60, 540, '600 48px "Mono", monospace'));
      out.push(textBox('con-left-3', '153 FLIGHTS', 60, 592, '400 28px "Mono", monospace'));
    }
    if (t >= T.rightCol) {
      out.push(textBox('con-right', 'FAILED', 1020, 460, '700 72px "Plex", sans-serif'));
      out.push(textBox('con-right-2', '6 MINUTES', 1020, 540, '600 48px "Mono", monospace'));
      out.push(textBox('con-right-3', 'OUT OF PORTLAND', 1020, 592, '400 28px "Mono", monospace'));
    }
  } else if (t < T.headline) {
    out.push(textBox('h-geo', 'THE PLUG DOOR', 60, 150, F_H));
    out.push(textBox('h-geo-tag', 'SCHEMATIC · NOT TO SCALE', 74, 190, '600 16px "Mono", monospace'));
    if (t >= T.geometry + 0.8) {
      out.push(textBox('geo-cabin', 'CABIN', 400, 270, F_M18));
      out.push(textBox('geo-out', 'OUTSIDE', 900, 270, F_M18));
      out.push(textBox('geo-stops', 'STOPS', 730, 478, '400 16px "Mono", monospace'));
    }
    if (t >= T.pressure) out.push(textBox('geo-press', 'CABIN PRESSURE', 380, 470, F_M18));
    const BOLTS = [
      { x: 528, y: 438, ly: 428 }, { x: 668, y: 438, ly: 428 },
      { x: 528, y: 638, ly: 682 }, { x: 668, y: 638, ly: 682 },
    ];
    const bw = tw('MISSING', '600 14px "Mono", monospace');
    BOLTS.forEach((b, i) => {
      if (t >= T.boltsStart + i * 0.8) {
        out.push(textBox('bolt-' + i, 'MISSING', Math.round(b.x + 12 - bw / 2), b.ly, '600 14px "Mono", monospace'));
      }
    });
    if (t >= T.plugIn) {
      out.push(textBox('ann-1', 'THE DOOR IS LARGER', 1300, 320, '700 26px "Plex", sans-serif'));
      out.push(textBox('ann-1b', 'THAN THE HOLE', 1300, 354, '700 26px "Plex", sans-serif'));
    }
    if (t >= T.pressure) {
      out.push(textBox('ann-2', 'PRESSURE HOLDS', 1300, 460, '700 26px "Plex", sans-serif'));
      out.push(textBox('ann-2b', 'IT SHUT', 1300, 494, '700 26px "Plex", sans-serif'));
    }
    if (t >= T.boltsStart) out.push(textBox('ann-3', '4 BOLTS · MISSING', 1300, 600, '700 26px "Plex", sans-serif'));
    if (t >= T.boltsStart + 1.5) out.push(textBox('ann-4', 'THE BOLTS ONLY STOP IT SLIDING UP', 1300, 690, F_M18));
  } else {
    out.push(textBox('hl-1', 'HOW DOES AN UNBOLTED', 120, 430, '700 84px "Plex", sans-serif'));
    out.push(textBox('hl-2', 'PANEL SURVIVE 153 FLIGHTS?', 120, 530, '700 84px "Plex", sans-serif'));
    out.push(textBox('hl-3', 'EPISODE 3 · THE DOOR PLUG', 120, 630, F_M20));
    out.push(textBox('hl-4', 'NTSB AIR-25-04', 134, 690, '600 16px "Mono", monospace'));
    out.push(textBox('hl-5', 'BOLT · MISSING', 1654, 396, '600 14px "Mono", monospace'));
    out.push(textBox('hl-6', 'PLUG DOOR · SCHEMATIC', 1350, 634, F_M16));
  }
  return out;
};
window.SUBCHECK = null;
await document.fonts.ready;
window.SUBCHECK = (() => {
  const m = document.createElement('canvas').getContext('2d');
  m.font = '500 30px "Plex", sans-serif';
  const safe = 1500;
  const cues = CUES.map(c => {
    const we = Math.round(m.measureText(c.en).width);
    return { id: c.id, we, ok: we <= safe, en: c.en };
  });
  return { safe, cues, ok: cues.every(c => c.ok) };
})();
window.render(Number(new URLSearchParams(location.search).get('t') || 0));
window.READY = true;
