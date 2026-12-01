// Episode 3, Scene 10: "Closing Bookend" — 55 s, dark-documentary.
// Canvas 2D. The Portland radar returns (the bookend): the track is
// already flown, drawn dimmed as a ghost; the sweep passes over it.
// The right side carries the two luck cards, the physics number, the
// thesis and the Titan teaser. The final 12 s (43–55) are clean negative
// space: the radar dims to near-black, only the source credit and a small
// SUBSCRIBE remain, the rest empty for YouTube end-screen cards.
// Black is the ground; echo blue-white #B3DBFF, one warm accent #F2C48D
// for the separation point and the luck numbers, warning red #FF8C78 unused.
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

// ---- text helpers (same contract as Scenes 1/2/5/6) ----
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
function sepPos() { return trackPos(360); }

// The radar dims to near-black for the final 12 s (the clean end frame).
// 1.0 until 41.0, 0.15 by 43.0, held to 55.0.
function radarDim(t) { return 1 - 0.85 * eio(seg(t, 41.0, 43.0)); }

// ---- the radar scope (the bookend: the track is already flown) ----
function drawRadar(t) {
  const R = TL.RADAR;
  const wake = eo(seg(t, 0, 2)); // the scope fades in 0-2 s
  c.save(); c.globalAlpha = wake * radarDim(t);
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
  c.save(); c.globalAlpha = radarDim(t);
  const trail = 0.9; // radians of trail
  const grad = c.createConicGradient(ang - trail, R.cx, R.cy);
  grad.addColorStop(0, 'rgba(179,219,255,0)');
  grad.addColorStop(0.85, 'rgba(179,219,255,0.10)');
  grad.addColorStop(1, 'rgba(179,219,255,0.22)');
  c.fillStyle = grad;
  c.beginPath(); c.moveTo(R.cx, R.cy); c.arc(R.cx, R.cy, R.r, ang - trail, ang); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(R.cx, R.cy);
  c.lineTo(R.cx + Math.cos(ang) * R.r, R.cy + Math.sin(ang) * R.r); c.stroke();
  c.restore();

  // ---- the flight track, already flown: the whole track drawn dimmed
  // (a ghost of the flight), the separation point still warm ----
  c.save(); c.globalAlpha = radarDim(t);
  const N = 60;
  for (let i = 0; i < N; i++) {
    const f0 = TL.FLIGHT_END * i / N, f1 = TL.FLIGHT_END * (i + 1) / N;
    const p0 = trackPos(f0), p1 = trackPos(f1);
    c.strokeStyle = 'rgba(242,196,141,0.35)';
    c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke();
  }
  // the separation point: warm marker, lit from t=2.0
  const sp = sepPos();
  if (t >= 2.0) {
    dot(sp, 5, WARM);
    ring(sp, 12, 1, 2, WARM);
    text('radar-sep', 'PLUG SEPARATES', sp[0] + 16, sp[1] - 8, '500 17px "Plex Mono"', WARM, {});
    text('radar-sep2', '14,830 FT', sp[0] + 16, sp[1] + 12, '400 15px "Plex Mono"', INK2, {});
  }
  // the turn point + the landing mark at PDX (the flight is over)
  const tp = trackPos(TL.TURN_FT);
  dot(tp, 4, ECHO);
  text('radar-turn', 'TURN NORTH', tp[0] - 10, tp[1] + 28, '500 15px "Plex Mono"', INK2, { align: 'center' });
  dot([R.cx, R.cy], 6, WARM);
  ring([R.cx, R.cy], 16, 1, 2, WARM);
  text('radar-land', 'LANDED 28L', R.cx - 16, R.cy - 18, '500 17px "Plex Mono"', WARM, { align: 'right' });
  c.restore();

  // ---- separation radial ping (once, at the open): expanding ring ----
  if (t >= 2.0 && t < 4.0) {
    const k = eo(seg(t, 2.0, 4.0));
    c.save(); c.globalAlpha = (1 - k) * 0.9 * radarDim(t);
    c.strokeStyle = WARM; c.lineWidth = 2.5;
    c.beginPath(); c.arc(sp[0], sp[1], 14 + k * 180, 0, Math.PI * 2); c.stroke();
    c.restore();
  }
}

// ---- title, readings, thesis, teaser, end card, subtitles ----
function drawChrome(t) {
  // thin label (top-left, mono) — the film's one thin title is the thesis,
  // so this is a small episode label, not a title.
  if (t >= TL.T.title && t < TL.T.card) {
    const k = eo(seg(t, TL.T.title, TL.T.title + 1.0)) * (1 - seg(t, TL.T.card - 2.0, TL.T.card));
    c.save(); c.globalAlpha = k;
    text('label', 'EPISODE 3 · ALASKA AIRLINES FLIGHT 1282', 110, 120, '400 16px "Plex Mono"', INK2, {});
    c.restore();
  }
  // reading cards (right side) — same stacking as Scene 6: lines stacked
  // top-down from their font sizes, plate sized to the content.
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
  // the closing thesis (31–43): two lines, the second in warm.
  const TH = TL.THESIS;
  if (t >= TH.t0 && t < TH.t1) {
    const k = eo(seg(t, TH.t0, TH.t0 + 0.8)) * (1 - seg(t, TH.t1 - 2.0, TH.t1));
    c.save(); c.globalAlpha = k;
    c.save(); wipe(TH.x - 20, TH.y - 90, 820, 200, eo(Math.min(1, k * 1.5)));
    text('thesis-1', TH.line1, TH.x, TH.y, '700 64px "Plex Sans"', INK, {});
    text('thesis-2', TH.line2, TH.x, TH.y + 74, '700 64px "Plex Sans"', WARM, {});
    c.restore(); c.restore();
  }
  // the next-episode teaser card (38–43).
  const TZ = TL.TEASER;
  if (t >= TZ.t0 && t < TZ.t1) {
    const k = eo(seg(t, TZ.t0, TZ.t0 + 0.6)) * (1 - seg(t, TZ.t1 - 2.0, TZ.t1));
    c.save(); c.globalAlpha = k;
    plate(TZ.x - 20, TZ.y - 40, 780, 180);
    c.strokeStyle = WARM; c.lineWidth = 2;
    c.beginPath(); c.moveTo(TZ.x - 20, TZ.y - 40); c.lineTo(TZ.x - 20, TZ.y + 140); c.stroke();
    text('teaser-head', TZ.head, TZ.x + 12, TZ.y, '400 18px "Plex Mono"', INK2, {});
    text('teaser-title', TZ.title, TZ.x + 12, TZ.y + 58, '700 54px "Plex Sans"', INK, {});
    text('teaser-sub', TZ.sub, TZ.x + 12, TZ.y + 96, '400 18px "Plex Mono"', INK3, {});
    c.restore();
  }
  // the clean end frame (43–55): SUBSCRIBE top-left + source credit
  // bottom-left only. The centre and right stay empty dark for YouTube's
  // end-screen cards. No sweep, no cards, no motion except the faint
  // radar ghost (alpha 0.15).
  if (t >= TL.ENDCARD.t0) {
    const k = eo(seg(t, TL.ENDCARD.t0, TL.ENDCARD.t0 + 0.8));
    c.save(); c.globalAlpha = k;
    text('end-sub', TL.ENDCARD.sub, 110, 120, '200 56px "Plex Sans"', INK, {});
    text('end-src', TL.ENDCARD.src, 110, 1032, '400 15px "Plex Mono"', INK2, {});
    c.restore();
  }
  // subtitles (English only, bottom left, dark plate, orange left edge).
  // Not reported to TEXTS: the subtitle bar's hold is set by the .srt
  // (readcheck doc), and the subcheck validates it instead.
  if (SUB_ON && !NOSUB) {
    for (const cue of CUES) {
      if (t < cue.t0 || t >= cue.t1) continue;
      const a = Math.min(1, (t - cue.t0) / 0.12) * Math.min(1, (cue.t1 - t) / 0.12);
      const y0 = 950, h = 64;
      c.save(); c.globalAlpha = a;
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
  drawChrome(t);
}

window.DUR = TL.DUR;
window.render = render;
window.TEXTS = () => TXT;
window.SHOT = t => ({ t });
window.EV = (() => {
  const ev = [];
  const add = (t, type) => ev.push({ t, type });
  // one sonar ping per sweep revolution (every 8 s from t=0.2, while the
  // radar is up: 0.2, 8.2, 16.2, 24.2, 32.2, 40.2)
  for (let i = 0; i < 6; i++) add(0.2 + i * 8, 'ping');
  add(2.0, 'separation');
  add(TL.T.luck1, 'luck1');
  add(TL.T.luck2, 'luck2');
  add(TL.T.physics, 'physics');
  add(TL.THESIS.t0, 'thesis');
  add(TL.TEASER.t0, 'teaser');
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
