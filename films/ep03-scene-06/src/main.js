// Episode 3, Scene 6: "Twenty Minutes in the Sky" — 80 s, dark-documentary.
// Canvas 2D. A radar scope (left) and an altitude-profile trace (right),
// driven by one flight clock. Black is the ground; the sweep and the
// drawing hand are the only light. Echo blue-white #B3DBFF, one warm
// accent #F2C48D for the flight path and the separation point, warning
// red #FF8C78 only for the cabin-altitude warning readout.
import * as TL from './timeline.js';
import { ECHO, WARM, RED, INK, INK2, INK3 } from './palette.js';

const W = 1920, H = 1080;
const Q = new URLSearchParams(location.search);
const NOSUB = Q.get('nosub') === '1';
const cv = document.getElementById('cv');
const c = cv.getContext('2d');
cv.width = W; cv.height = H;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = x => x * x * (3 - 2 * x);
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eo = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, k) => a + (b - a) * k;

let TXT = [];
let CUES = [];
let SUB_ON = true;

// ---- text helpers (same contract as Scenes 1/2/5) ----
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
function wipe(x, y, w, h, k, right = false) { c.beginPath(); right ? c.rect(x + w * (1 - k), y, w * k, h) : c.rect(x, y, w * k, h); c.clip(); }
function ring(p, r, k, lw = 2.2, col = ECHO) {
  c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(p[0], p[1], r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); c.stroke();
}
function dot(p, r = 3, col = ECHO) { c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1], r, 0, Math.PI * 2); c.fill(); }

// ---- flight state: interpolate KEYS by film time ----
function flightAt(t) {
  const K = TL.KEYS;
  if (t <= K[0][0]) return { ft: K[0][1], alt: K[0][2] };
  for (let i = 0; i < K.length - 1; i++) {
    const [t0, f0, a0] = K[i], [t1, f1, a1] = K[i + 1];
    if (t <= t1) { const k = (t - t0) / (t1 - t0); return { ft: lerp(f0, f1, k), alt: lerp(a0, a1, k) }; }
  }
  return { ft: K[K.length - 1][1], alt: K[K.length - 1][2] };
}
function clockStr(ft) {
  const s = 17 * 3600 + 7 * 60 + Math.max(0, Math.floor(ft));
  const hh = String(Math.floor(s / 3600)).padStart(2, '0');
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss2 = String(s % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss2}`;
}

// ---- radar track position for a flight time (screen px) ----
function trackPos(ft) {
  const R = TL.RADAR, TURN = TL.TURN_FT, END = TL.FLIGHT_END;
  const ox = Math.cos(R.outAngle), oy = Math.sin(R.outAngle);
  const tx = R.cx + ox * R.r * R.turnFrac, ty = R.cy + oy * R.r * R.turnFrac;
  if (ft <= TURN) {
    const k = ft / TURN;
    return [R.cx + ox * R.r * R.turnFrac * k, R.cy + oy * R.r * R.turnFrac * k];
  }
  const k = (ft - TURN) / (END - TURN);
  return [lerp(tx, R.cx, k), lerp(ty, R.cy, k)];
}
function sepPos() { // the separation point on the radar (flight 360 s, outbound leg)
  return trackPos(360);
}

// ---- the radar scope ----
function drawRadar(t) {
  const R = TL.RADAR, fl = flightAt(t);
  const wake = eo(seg(t, 0, 2)); // the scope fades in 0-2 s
  c.save(); c.globalAlpha = wake;
  // scope face
  c.fillStyle = '#05070a'; c.beginPath(); c.arc(R.cx, R.cy, R.r, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(179,219,255,0.35)'; c.lineWidth = 1.5; c.beginPath(); c.arc(R.cx, R.cy, R.r, 0, Math.PI * 2); c.stroke();
  // range rings (1/3, 2/3) + cross hairs
  for (const f of [1 / 3, 2 / 3]) {
    c.strokeStyle = 'rgba(179,219,255,0.22)'; c.lineWidth = 1;
    c.beginPath(); c.arc(R.cx, R.cy, R.r * f, 0, Math.PI * 2); c.stroke();
  }
  c.strokeStyle = 'rgba(179,219,255,0.14)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(R.cx - R.r, R.cy); c.lineTo(R.cx + R.r, R.cy); c.moveTo(R.cx, R.cy - R.r); c.lineTo(R.cx, R.cy + R.r); c.stroke();
  // compass ticks + labels
  for (let i = 0; i < 36; i++) {
    const a = i * Math.PI / 18, big = i % 9 === 0;
    const r0 = R.r - (big ? 18 : 9), r1 = R.r;
    c.strokeStyle = `rgba(179,219,255,${big ? 0.5 : 0.25})`; c.lineWidth = big ? 2 : 1;
    c.beginPath();
    c.moveTo(R.cx + Math.cos(a) * r0, R.cy + Math.sin(a) * r0);
    c.lineTo(R.cx + Math.cos(a) * r1, R.cy + Math.sin(a) * r1);
    c.stroke();
  }
  text('radar-n', 'N', R.cx, R.cy - R.r - 14, '400 18px "Plex Mono"', INK2, { align: 'center' });
  text('radar-e', 'E', R.cx + R.r + 16, R.cy, '400 18px "Plex Mono"', INK2, { align: 'center', base: 'middle' });
  text('radar-s', 'S', R.cx, R.cy + R.r + 24, '400 18px "Plex Mono"', INK2, { align: 'center' });
  text('radar-w', 'W', R.cx - R.r - 16, R.cy, '400 18px "Plex Mono"', INK2, { align: 'center', base: 'middle' });
  text('radar-range', 'RANGE 60 NM', R.cx, R.cy + R.r + 48, '400 15px "Plex Mono"', INK3, { align: 'center' });
  // PDX mark at the centre
  c.strokeStyle = ECHO; c.lineWidth = 2;
  c.beginPath(); c.arc(R.cx, R.cy, 10, 0, Math.PI * 2); c.stroke();
  dot([R.cx, R.cy], 3, ECHO);
  text('radar-pdx', 'PDX', R.cx + 16, R.cy - 8, '500 18px "Plex Mono"', INK, {});
  text('radar-pdx2', 'PORTLAND', R.cx + 16, R.cy + 14, '400 14px "Plex Mono"', INK3, {});
  c.restore();

  // ---- the sweep (the scan): one revolution per 8 s, from t=0.2 ----
  const sweepT = Math.max(0, t - 0.2);
  const ang = -Math.PI / 2 + sweepT * (Math.PI * 2 / 8);
  c.save();
  // fading trail wedge behind the sweep front
  const trail = 0.9; // radians of trail
  const grad = c.createConicGradient(ang - trail, R.cx, R.cy);
  grad.addColorStop(0, 'rgba(179,219,255,0)');
  grad.addColorStop(0.85, 'rgba(179,219,255,0.10)');
  grad.addColorStop(1, 'rgba(179,219,255,0.22)');
  c.fillStyle = grad;
  c.beginPath(); c.moveTo(R.cx, R.cy); c.arc(R.cx, R.cy, R.r, ang - trail, ang); c.closePath(); c.fill();
  // the bright front line
  c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(R.cx, R.cy);
  c.lineTo(R.cx + Math.cos(ang) * R.r, R.cy + Math.sin(ang) * R.r); c.stroke();
  c.restore();

  // ---- the flight track (warm accent), drawn up to the current flight time ----
  const fl2 = flightAt(t);
  if (t >= TL.T.takeoff && fl2.ft > 0) {
    c.save();
    // the track as segments, older = dimmer (echo decay)
    const N = 60;
    for (let i = 0; i < N; i++) {
      const f0 = fl2.ft * i / N, f1 = fl2.ft * (i + 1) / N;
      const p0 = trackPos(f0), p1 = trackPos(f1);
      const age = 1 - i / N; // 1 = newest
      c.strokeStyle = `rgba(242,196,141,${0.25 + 0.65 * age})`;
      c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke();
    }
    // the separation point: warm marker, flashes at t=sep
    const sp = sepPos();
    if (fl2.ft >= 360) {
      const flash = t < TL.T.sep + 1.5 ? 1 + 0.5 * Math.sin((t - TL.T.sep) * 12) : 1;
      dot(sp, 5 * flash, WARM);
      ring(sp, 12 + 4 * ss(seg(t, TL.T.sep, TL.T.sep + 1.2)), 1, 2, WARM);
      text('radar-sep', 'PLUG SEPARATES', sp[0] + 16, sp[1] - 8, '500 17px "Plex Mono"', WARM, {});
      text('radar-sep2', '14,830 FT', sp[0] + 16, sp[1] + 12, '400 15px "Plex Mono"', INK2, {});
    }
    // the turn point (appears when the flight reaches it)
    if (fl2.ft >= TL.TURN_FT) {
      const tp = trackPos(TL.TURN_FT);
      dot(tp, 4, ECHO);
      text('radar-turn', 'TURN NORTH', tp[0] - 10, tp[1] + 28, '500 15px "Plex Mono"', INK2, { align: 'center' });
    }
    // the landing mark (appears at landing)
    if (t >= TL.T.land) {
      dot([R.cx, R.cy], 6, WARM);
      ring([R.cx, R.cy], 16, 1, 2, WARM);
      text('radar-land', 'LANDED 28L', R.cx - 16, R.cy - 18, '500 17px "Plex Mono"', WARM, { align: 'right' });
    }
    // the aircraft blip: bright dot + cold rim ring, with a fading echo
    const bp = trackPos(fl2.ft);
    if (t < TL.T.land) {
      dot(bp, 5, '#FFFFFF');
      ring(bp, 11, 1, 1.5, ECHO);
      // motion echo: two ghost blips behind it
      const g1 = trackPos(Math.max(0, fl2.ft - 30)), g2 = trackPos(Math.max(0, fl2.ft - 60));
      dot(g1, 3, 'rgba(179,219,255,0.45)');
      dot(g2, 2.5, 'rgba(179,219,255,0.25)');
    }
    c.restore();
  }

  // ---- separation radial ping (the scan's answer): expanding ring from the sep point ----
  if (t >= TL.T.sep && t < TL.T.sep + 2.0) {
    const k = eo(seg(t, TL.T.sep, TL.T.sep + 2.0));
    const sp = sepPos();
    c.save(); c.globalAlpha = (1 - k) * 0.9;
    c.strokeStyle = WARM; c.lineWidth = 2.5;
    c.beginPath(); c.arc(sp[0], sp[1], 14 + k * 180, 0, Math.PI * 2); c.stroke();
    c.restore();
  }
}

// ---- the altitude-profile trace ----
function drawTrace(t) {
  const TR = TL.TRACE, fl = flightAt(t);
  const wake = eo(seg(t, 0, 2));
  const X = ft => TR.x0 + (ft - TR.t0) / (TR.t1 - TR.t0) * (TR.x1 - TR.x0);
  const Y = alt => TR.y0 - alt / TR.maxAlt * (TR.y0 - TR.y1);
  c.save(); c.globalAlpha = wake;
  // chart frame + gridlines
  c.strokeStyle = 'rgba(179,219,255,0.30)'; c.lineWidth = 1.5;
  c.strokeRect(TR.x0, TR.y1, TR.x1 - TR.x0, TR.y0 - TR.y1);
  c.strokeStyle = 'rgba(179,219,255,0.12)'; c.lineWidth = 1;
  for (const a of [6000, 12000, 18000]) {
    c.beginPath(); c.moveTo(TR.x0, Y(a)); c.lineTo(TR.x1, Y(a)); c.stroke();
    text('tr-grid-' + a, (a / 1000) + ',000 FT', TR.x0 - 10, Y(a), '400 14px "Plex Mono"', INK3, { align: 'right', base: 'middle' });
  }
  for (const m of [5, 10, 15]) {
    const x = X(m * 60);
    c.beginPath(); c.moveTo(x, TR.y1); c.lineTo(x, TR.y0); c.stroke();
    text('tr-t-' + m, '17:' + String(7 + m).padStart(2, '0'), x, TR.y0 + 24, '400 14px "Plex Mono"', INK3, { align: 'center' });
  }
  text('tr-x', '17:07', TR.x0, TR.y0 + 24, '400 14px "Plex Mono"', INK3, { align: 'center' });
  text('tr-x2', '17:27', TR.x1, TR.y0 + 24, '400 14px "Plex Mono"', INK3, { align: 'center' });
  text('tr-title', 'ALTITUDE · FEET', TR.x0, TR.y1 - 14, '400 15px "Plex Mono"', INK2, {});
  // the 10,000 ft threshold (breathable air) — dashed
  c.save(); c.setLineDash([8, 6]); c.strokeStyle = 'rgba(238,242,246,0.45)'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(TR.x0, Y(TR.thresh)); c.lineTo(TR.x1, Y(TR.thresh)); c.stroke(); c.restore();
  text('tr-thresh', '10,000 FT · BREATHABLE AIR', TR.x1 - 6, Y(TR.thresh) - 10, '400 15px "Plex Mono"', INK2, { align: 'right' });
  // the autopilot target step (23,000 -> 10,000 at 17:13:56): thin grey step line
  c.save(); c.strokeStyle = 'rgba(150,162,176,0.5)'; c.lineWidth = 1; c.setLineDash([3, 4]);
  c.beginPath(); c.moveTo(X(416), Y(23000)); c.lineTo(X(416), Y(10000)); c.lineTo(TR.x1, Y(10000)); c.stroke(); c.restore();
  text('tr-ap', 'AP TARGET 23,000', X(416) + 8, Y(23000) + 4, '400 13px "Plex Mono"', INK3, {});
  c.restore();

  // ---- the trace itself, drawn up to the current flight time ----
  if (t >= TL.T.takeoff && fl.ft > 0) {
    c.save();
    const N = 120;
    c.strokeStyle = ECHO; c.lineWidth = 2.5; c.beginPath();
    for (let i = 0; i <= N; i++) {
      const f = fl.ft * i / N;
      // altitude at flight time f: interpolate KEYS by flight seconds
      const a = altAtFlight(f);
      const x = X(f), y = Y(a);
      i === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
    }
    c.stroke();
    // the separation segment in warm (from the sep point to the peak)
    c.strokeStyle = WARM; c.lineWidth = 3; c.beginPath();
    let started = false;
    for (let i = 0; i <= N; i++) {
      const f = fl.ft * i / N;
      if (f < 360) continue;
      const a = altAtFlight(f), x = X(f), y = Y(a);
      if (!started) { c.moveTo(x, y); started = true; } else c.lineTo(x, y);
    }
    if (started) c.stroke();
    // event markers on the trace
    // [flight s, altitude, label, colour, label dy from the point] — the dy
    // staggers labels that would otherwise pile up: the separation label
    // goes BELOW its point (the max label is above), the warning-clears
    // label sits 18 px below the below-10k label, and the landing label
    // goes ABOVE (below it are the x-axis labels)
    const marks = [
      [360, 14830, 'PLUG SEPARATES · 14,830 FT', WARM, +22],
      [401, 16320, 'MAX 16,320 FT · 17:13:41', INK, -10],
      [600, 10000, 'BELOW 10,000 FT · 17:17:00', INK, +22],
      [665, 9050, 'WARNING CLEARS · 9,050 FT', INK, +40],
      [1186, 0, 'LANDED 28L · 17:26:46', WARM, -10],
    ];
    for (const [f, a, label, col, dy] of marks) {
      if (fl.ft < f) continue;
      const x = X(f), y = Y(a);
      dot([x, y], 4, col);
      ring([x, y], 9, 1, 1.5, col);
      // The landing marker sits at the chart's right edge: its label
      // must run LEFT from the marker, or its box falls off-frame.
      const atEdge = x > TR.x1 - 200;
      text('tr-m-' + f, label, atEdge ? x - 10 : x + 10, y + dy, '400 14px "Plex Mono"', col, atEdge ? { align: 'right' } : {});
    }
    // the current-position dot + ring (no altitude readout here: the live
    // altitude is the fixed header readout in drawChrome, so it can never
    // collide with a marker label)
    const cxp = X(fl.ft), cyp = Y(fl.alt);
    dot([cxp, cyp], 5, '#FFFFFF');
    ring([cxp, cyp], 11, 1, 1.5, ECHO);
    c.restore();
  }

  // ---- cabin-altitude warning readout (red, only while active) ----
  // Placed at the right (x=1440) so it never sits under the subtitle
  // plate, which ends at x≈1404 for the widest cue.
  if (t >= TL.T.sep && t < TL.T.warnClear) {
    const k = eo(seg(t, TL.T.sep, TL.T.sep + 0.5));
    c.save(); c.globalAlpha = k;
    plate(1440, TR.y0 + 52, 460, 44, 1.0);
    text('tr-warn', 'CABIN ALTITUDE WARNING', 1456, TR.y0 + 52 + 30, '500 20px "Plex Mono"', RED, {});
    c.restore();
  } else if (t >= TL.T.warnClear && t < TL.T.land) {
    c.save(); c.globalAlpha = eo(seg(t, TL.T.warnClear, TL.T.warnClear + 0.5));
    text('tr-warnclr', 'WARNING CLEARED · 9,050 FT · 10.48 PSI', 1440, TR.y0 + 52 + 30, '400 18px "Plex Mono"', INK2, {});
    c.restore();
  }
}
function altAtFlight(ft) {
  const K = TL.KEYS;
  if (ft <= K[0][1]) return K[0][2];
  for (let i = 0; i < K.length - 1; i++) {
    const [t0, f0, a0] = K[i], [t1, f1, a1] = K[i + 1];
    if (ft <= f1) return lerp(a0, a1, (ft - f0) / (f1 - f0));
  }
  return K[K.length - 1][2];
}

// ---- title, clock, readings, end card, subtitles ----
function drawChrome(t) {
  const fl = flightAt(t);
  // title (written by a scan bar, 2.0-3.2 s)
  if (t >= TL.T.title) {
    const k = eo(seg(t, TL.T.title, TL.T.title + 1.2));
    c.save(); wipe(110, 60, 900, 130, k);
    text('title', 'Twenty Minutes in the Sky', 110, 120, '200 56px "Plex Sans"', INK, {});
    c.restore();
    c.save(); c.globalAlpha = eo(seg(t, TL.T.title + 0.4, TL.T.title + 1.6));
    text('title-sub', 'JANUARY 5, 2024 · PORTLAND — ONTARIO', 110, 152, '400 16px "Plex Mono"', INK2, {});
    c.restore();
  }
  // flight clock (top right, above the trace chart — the reading cards
  // occupy the space it used to sit in, and their plates covered it)
  if (t >= TL.T.title) {
    c.save(); c.globalAlpha = eo(seg(t, TL.T.title, TL.T.title + 1.0));
    text('clock-label', 'FLIGHT TIME · PST', 1840, 415, '400 15px "Plex Mono"', INK3, { align: 'right' });
    text(null, clockStr(fl.ft), 1840, 455, '300 44px "Plex Mono"', INK, { align: 'right' });
    c.restore();
  }
  // live altitude readout: fixed in the trace chart's header (right side),
  // so it can never collide with a marker label. Shown while airborne.
  if (t >= TL.T.takeoff && t < TL.T.land) {
    text(null, 'ALT ' + Math.round(fl.alt).toLocaleString('en-US') + ' FT', 1840, 486, '500 20px "Plex Mono"', '#FFFFFF', { align: 'right' });
  }
  // reading cards (upper right) — the lines are stacked top-down from
  // their font sizes (the old fixed 34 px spacing collided when a line
  // was 64 px, e.g. the AP card's "23,000 → 10,000 FT" over its label)
  for (const r of TL.READS) {
    if (t < r.t0 || t >= r.t1) continue;
    const k = eo(seg(t, r.t0, r.t0 + 0.45)) * (1 - seg(t, r.t1 - 0.4, r.t1));
    if (k <= 0) continue;
    c.save(); c.globalAlpha = k;
    const w = 760;
    const pxs = r.lines.map(l => parseInt(l[0].match(/(\d+)px/)[1], 10) || 26);
    const GAP = 12, PADT = 8, PADB = 16;
    let contentH = PADT;
    for (let j = 0; j < pxs.length; j++) contentH += Math.round(pxs[j] * 0.75) + (j < pxs.length - 1 ? GAP : 0);
    contentH += PADB;
    const py = r.y - 28 - Math.round(pxs[0] * 0.75) - 16;
    const ph = contentH;
    c.save(); wipe(r.x - 24, py, w + 48, ph + 100, eo(Math.min(1, k * 1.5)));
    plate(r.x - 20, py, w, ph);
    let ly = py + PADT;
    for (let j = 0; j < r.lines.length; j++) {
      const [f, s, col] = r.lines[j];
      ly += Math.round(pxs[j] * 0.75);
      text('rd-' + r.id + '-' + j, s, r.x + 12, ly, f, col);
      ly += GAP;
    }
    c.restore(); c.restore();
  }
  // end card (72-80): the whole twenty minutes, held still
  if (t >= TL.ENDCARD.t0) {
    const k = eo(seg(t, TL.ENDCARD.t0, TL.ENDCARD.t0 + 0.8));
    c.save(); c.globalAlpha = k;
    plate(96, 614, 780, 296, 1.2);
    text('end-a', TL.ENDCARD.title, 124, 700, '700 64px "Plex Sans"', INK, {});
    text('end-b', TL.ENDCARD.title2, 124, 774, '700 64px "Plex Sans"', WARM, {});
    c.strokeStyle = WARM; c.lineWidth = 2;
    c.beginPath(); c.moveTo(124, 800); c.lineTo(820, 800); c.stroke();
    text('end-c', TL.ENDCARD.sub, 124, 844, '400 20px "Plex Mono"', INK2, {});
    text('end-d', TL.ENDCARD.src, 124, 878, '400 20px "Plex Mono"', INK2, {});
    c.restore();
  }
  // footnote (bottom right, on a paper plate)
  c.save();
  c.fillStyle = 'rgba(247,249,251,0.92)'; c.fillRect(W - 48 - 420, 1032 - 26, 420, 36);
  text('foot', 'NTSB AIR-25-04 · ALL TIMES PST · JAN 5, 2024', W - 48, 1032, '400 15px "Plex Mono"', 'rgba(21,23,26,0.85)', { align: 'right' });
  c.restore();
  // subtitles (English only, bottom left, dark plate, orange left edge).
  // Not reported to TEXTS: the subtitle bar's hold is set by the .srt
  // (readcheck doc), and the subcheck validates it instead.
  if (SUB_ON && !NOSUB) {
    for (const cue of CUES) {
      if (t < cue.t0 || t >= cue.t1) continue;
      const a = Math.min(1, (t - cue.t0) / 0.12) * Math.min(1, (cue.t1 - t) / 0.12);
      const y0 = 950, h = 64;
      c.save(); c.globalAlpha = a;
      // plate width follows the cue's measured text (widest cue 1238 px
      // → plate ends at x≈1404), so the cabin-warning readout at x=1440
      // is never covered by it
      c.font = '500 30px "Plex Sans"';
      const wm = Math.round(c.measureText(cue.en).width) + 56;
      c.fillStyle = 'rgba(14,15,17,0.74)'; c.fillRect(110, y0, wm, h);
      c.fillStyle = WARM; c.fillRect(110, y0, 3, h);
      text(null, cue.en, 130, y0 + 42, '500 30px "Plex Sans"', '#EEF2F6', {});
      c.restore();
    }
  }
}

function render(t) {
  TXT = [];
  c.fillStyle = '#000000'; c.fillRect(0, 0, W, H);
  drawRadar(t);
  drawTrace(t);
  drawChrome(t);
}

window.DUR = TL.DUR;
window.render = render;
window.TEXTS = () => TXT;
window.SHOT = t => ({ t });
window.EV = (() => {
  const ev = [];
  const add = (t, type) => ev.push({ t, type });
  // one sonar ping per sweep revolution (every 8 s from t=0.2)
  for (let i = 0; i < 10; i++) add(0.2 + i * 8, 'ping');
  add(TL.T.takeoff, 'takeoff');
  add(TL.T.sep, 'separation');
  add(TL.T.peak, 'peak');
  add(TL.T.apDown, 'apdown');
  add(TL.T.below10k, 'below10k');
  add(TL.T.turn, 'turn');
  add(TL.T.warnClear, 'warnclear');
  add(TL.T.land, 'land');
  add(TL.ENDCARD.t0, 'card');
  return ev;
})();

async function load() {
  for (const f of ['200 20px "Plex Sans"', '500 20px "Plex Sans"', '700 20px "Plex Sans"', '300 20px "Plex Mono"', '400 20px "Plex Mono"', '500 20px "Plex Mono"']) await document.fonts.load(f);
  const res = await fetch('cues.json');
  CUES = await res.json();
  // Subtitle single-line width check (Scene 5 pattern): measure each CUE
  // from CUES with the real 30 px Plex Sans, safe width 1500 px.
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
  window.READY = true;
}
load();
