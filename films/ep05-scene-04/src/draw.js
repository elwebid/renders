// Multi-channel Canvas2D Oscilloscope Math renderer for ep05-scene-04
// Strict P31 Phosphor Green (#4DFF88 / #8DFFB0 / #E6FFEC) + CH2 Amber (#FFB547) only.
//   chA: R = beam (#4DFF88), G = graticule & crisp UI (#8DFFB0), B = white-hot core (#E6FFEC)
//   chB: R = CH2 amber (#FFB547), B = soft dark subtitle scrim
//   chSub: un-bloomed crisp glass subtitles (#8DFFB0)
import { clamp, seg, ss, eo, eio, lerp } from '/core/lib.js';
import { T, DUR, SUBS } from './timeline.js';
import {
  EPS0, GX0, GY0, DX_SCALE, EY_SCALE,
  strainPre, strainPost, flawedFit, sampleAdaptive, graphToWorld,
  T_AUTO_RESTORE, T_MAN_RESTORE, T_PENALTY, BUS_V_NOM, busVoltage,
  GUST_CLIFF_KT, GUST_PEAK_KT, AVS_DEG, forecastWind, downburstWind, heelAngle,
  CVR_LOOP_HR, CVR_NTSB_HR, CVR_RATIO, CVR_BLOWOUT_ANG, cvrWave,
  vdrMic, vdrMonoSum,
  worldToScreen, cameraAt, majorStep, scaleReadout, activeView,
} from './signal.js';

const TR = 'rgb(255,0,0)';    // chA R
const UI = 'rgb(0,255,0)';    // chA G
const HOT = 'rgb(0,0,255)';   // chA B
const AMB = 'rgb(255,0,0)';   // chB R
const SCRIM = 'rgb(0,0,255)'; // chB B

function flash(t, t0, d = 0.35) {
  return t >= t0 ? clamp(1 - (t - t0) / d) : 0;
}

function setStroke(ctx, col, op, w) {
  ctx.strokeStyle = col;
  ctx.globalAlpha = clamp(op);
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
}

function drawLine(ctx, x0, y0, x1, y1, col, op, w) {
  if (op <= 0.005) return;
  setStroke(ctx, col, op, w);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function drawDashed(ctx, x0, y0, x1, y1, dashOn, dashOff, col, op, w) {
  if (op <= 0.005) return;
  setStroke(ctx, col, op, w);
  ctx.setLineDash([dashOn, dashOff]);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawRect(ctx, x, y, w, h, col, op, lw) {
  if (op <= 0.005) return;
  setStroke(ctx, col, op, lw);
  ctx.strokeRect(x, y, w, h);
}

function drawCircle(ctx, x, y, r, col, op, w) {
  if (op <= 0.005 || r <= 0.4) return;
  setStroke(ctx, col, op, w);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

function drawArc(ctx, x, y, r, a0, a1, col, op, w, ccw = false) {
  if (op <= 0.005 || r <= 0.4) return;
  setStroke(ctx, col, op, w);
  ctx.beginPath();
  ctx.arc(x, y, r, a0, a1, ccw);
  ctx.stroke();
}

function drawDot(ctx, x, y, r, col, op) {
  if (op <= 0.005 || r <= 0.1) return;
  ctx.fillStyle = col;
  ctx.globalAlpha = clamp(op);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawArrowHead(ctx, x, y, ang, size, col, op, w = 2.0) {
  drawLine(ctx, x, y, x - size * Math.cos(ang - 0.45), y - size * Math.sin(ang - 0.45), col, op, w);
  drawLine(ctx, x, y, x - size * Math.cos(ang + 0.45), y - size * Math.sin(ang + 0.45), col, op, w);
}

function drawPoly(ctx, pts, col, op, w, closed = false) {
  if (op <= 0.005 || pts.length < 2) return;
  setStroke(ctx, col, op, w);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (closed) ctx.closePath();
  ctx.stroke();
}

// Analogue beam speed dimming: steep vertical segments emit less light
function drawSlopeBeam(ctx, pts, col, baseOp, w, ageFade = null) {
  if (baseOp <= 0.005 || pts.length < 2) return;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  const buckets = Array.from({ length: 13 }, () => []);
  for (let i = 0; i < pts.length - 1; i++) {
    const x0 = pts[i][0], y0 = pts[i][1];
    const x1 = pts[i + 1][0], y1 = pts[i + 1][1];
    if ((x0 < -60 && x1 < -60) || (x0 > 1980 && x1 > 1980)) continue;
    const sl = Math.abs(y1 - y0) / Math.max(Math.abs(x1 - x0), 0.6);
    const speed = clamp(Math.pow(1 / Math.sqrt(1 + sl * sl), 0.25), 0.56, 1.0);
    const af = ageFade ? ageFade(i / (pts.length - 1)) : 1.0;
    const lv = clamp(Math.round(speed * af * 12), 1, 12);
    buckets[lv].push(x0, y0, x1, y1);
  }
  for (let lv = 1; lv <= 12; lv++) {
    const b = buckets[lv];
    if (b.length === 0) continue;
    ctx.globalAlpha = clamp(baseOp * (lv / 12));
    ctx.beginPath();
    for (let j = 0; j < b.length; j += 4) {
      ctx.moveTo(b[j], b[j + 1]);
      ctx.lineTo(b[j + 2], b[j + 3]);
    }
    ctx.stroke();
  }
}

function drawText(ctx, s, px, font, col, op, x, y, anchor = 'left', style = 'normal', weight = 400) {
  if (op <= 0.005) return { x0: x, y0: y - px, x1: x, y1: y };
  ctx.font = `${style} ${weight} ${px}px "${font}"`;
  ctx.fillStyle = col;
  ctx.globalAlpha = clamp(op);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = anchor === 'center' ? 'center' : (anchor === 'right' ? 'right' : 'left');
  ctx.fillText(s, x, y);
  const w = ctx.measureText(s).width;
  const x0 = anchor === 'right' ? x - w : (anchor === 'center' ? x - w * 0.5 : x);
  return { x0, y0: y - px * 0.88, x1: x0 + w, y1: y + px * 0.22 };
}

function measureTextBox(ctx, s, px, font, x, y, anchor = 'left', style = 'normal', weight = 400) {
  ctx.font = `${style} ${weight} ${px}px "${font}"`;
  const w = ctx.measureText(s).width;
  const x0 = anchor === 'right' ? x - w : (anchor === 'center' ? x - w * 0.5 : x);
  return { x0: Math.round(x0), y0: Math.round(y - px * 0.88), x1: Math.round(x0 + w), y1: Math.round(y + px * 0.22) };
}

// ------------------------------------------------------------------ Graticule & Axes
function drawGraticule(ctxA, cam, op) {
  if (op <= 0.01) return;
  const z = cam[2];
  const g = majorStep(z);
  const xl = cam[0] - 960 / z, xr = cam[0] + 960 / z;
  const yt = cam[1] - 540 / z, yb = cam[1] + 540 / z;
  ctxA.fillStyle = UI;
  for (const [step, a, alphaBase] of [[g, 1.0, 0.098], [g / 5, clamp((g / 5 * z - 18) / 40), 0.056]]) {
    if (a <= 0.02) continue;
    ctxA.globalAlpha = clamp(alphaBase * op * a);
    ctxA.beginPath();
    const gx0 = Math.floor(xl / step) * step;
    for (let gx = gx0; gx <= xr + step; gx += step) {
      const sx = (gx - cam[0]) * z + 960;
      if (sx < -4 || sx > 1924) continue;
      for (let y = 2; y < 1080; y += 10) ctxA.rect(sx - 0.6, y, 1.2, 1.4);
    }
    const gy0 = Math.floor(yt / step) * step;
    for (let gy = gy0; gy <= yb + step; gy += step) {
      const sy = (gy - cam[1]) * z + 540;
      if (sy < -4 || sy > 1084) continue;
      for (let x = 2; x < 1920; x += 10) ctxA.rect(x, sy - 0.6, 1.4, 1.2);
    }
    ctxA.fill();
  }
}

function drawAxes(ctxA, cam, op, axisX0 = GX0, axisY0 = GY0) {
  if (op <= 0.01) return;
  const z = cam[2];
  const g = majorStep(z);
  const [, sy] = worldToScreen(cam, 0, axisY0);
  const [sx,] = worldToScreen(cam, axisX0, 0);
  if (sy >= -20 && sy <= 1100) {
    drawLine(ctxA, 0, sy, 1920, sy, UI, 0.42 * op, 1.3);
    const xl = cam[0] - 960 / z, xr = cam[0] + 960 / z;
    const st = g / 5;
    for (let gx = Math.floor(xl / st) * st; gx <= xr + st; gx += st) {
      const tx = (gx - cam[0]) * z + 960;
      const major = Math.abs(gx / g - Math.round(gx / g)) < 1e-4;
      const tk = major ? 9 : 4.5;
      drawLine(ctxA, tx, sy - tk, tx, sy + tk, UI, 0.46 * op, 1.1);
    }
  }
  if (sx >= -20 && sx <= 1940) {
    drawLine(ctxA, sx, 0, sx, 1080, UI, 0.40 * op, 1.3);
    const yt = cam[1] - 540 / z, yb = cam[1] + 540 / z;
    const st = g / 5;
    for (let gy = Math.floor(yt / st) * st; gy <= yb + st; gy += st) {
      const ty = (gy - cam[1]) * z + 540;
      const major = Math.abs(gy / g - Math.round(gy / g)) < 1e-4;
      const tk = major ? 9 : 4.5;
      drawLine(ctxA, sx - tk, ty, sx + tk, ty, UI, 0.44 * op, 1.1);
    }
  }
}

// ------------------------------------------------------------------ Vector Titles & Formula Outlines
function buildBeamTitle(glyphData, parts, px, startX, baseY) {
  const out = [];
  let cx = startX;
  for (const part of parts) {
    const face = part.it ? glyphData.italic : glyphData.roman;
    const sc = px / face.upm;
    for (let i = 0; i < part.s.length; i++) {
      const ch = part.s[i];
      const g = face.glyphs[ch];
      const contours = g.contours.map(c => c.map(([gx, gy]) => [cx + gx * sc, baseY - gy * sc]));
      if (contours.length > 0) out.push({ ch, x: cx, w: g.adv * sc, contours });
      cx += g.adv * sc;
    }
  }
  return out;
}

function drawBeamTitle(ctxA, glyphs, t, w0, w1, opts = {}) {
  const { uiOp = 0.94, morph = null, cam = null, fadeOut = null } = opts;
  const n = glyphs.length;
  for (let i = 0; i < n; i++) {
    const g = glyphs[i];
    const ti = w0 + ((w1 - w0 - 0.35) * i) / Math.max(1, n - 1);
    const u = seg(t, ti, ti + 0.35);
    if (u <= 0) continue;
    let fillOp = uiOp * ss(seg(t, ti + 0.16, ti + 0.40));
    if (fadeOut !== null) fillOp *= 1 - ss(seg(t, fadeOut[0], fadeOut[1]));

    if (morph !== null && cam !== null && t >= morph[0]) {
      const [m0, m1] = morph;
      const mi = m0 + ((m1 - m0 - 0.65) * i) / Math.max(1, n - 1);
      const a = eio(seg(t, mi, mi + 0.65));
      if (a > 0) {
        const [ax0, ay0] = worldToScreen(cam, g.axisStart[0], g.axisStart[1]);
        const [ax1, ay1] = worldToScreen(cam, g.axisEnd[0], g.axisEnd[1]);
        const fe = 1 - ss(seg(t, m1, m1 + 0.25));
        for (const c of g.contours) {
          const mp = c.map(([sx, sy], j) => {
            const frac = j / Math.max(1, c.length - 1);
            return [lerp(sx, lerp(ax0, ax1, frac), a), lerp(sy, lerp(ay0, ay1, frac), a)];
          });
          drawPoly(ctxA, mp, TR, (0.35 + 0.65 * a) * fe, lerp(1.5, 2.2, a), false);
          if (a < 1) drawPoly(ctxA, mp, HOT, 0.72 * Math.sin(Math.PI * a), 1.4, false);
        }
        continue;
      }
    }

    for (const c of g.contours) {
      if (u < 1) {
        const cnt = Math.max(2, Math.floor(c.length * eo(u)));
        const part = c.slice(0, cnt);
        drawPoly(ctxA, part, HOT, 0.95, 1.7, false);
        const head = part[part.length - 1];
        drawDot(ctxA, head[0], head[1], 3.1, HOT, 0.9);
      }
    }
    if (fillOp > 0) {
      ctxA.fillStyle = UI;
      ctxA.globalAlpha = clamp(fillOp);
      ctxA.beginPath();
      for (const c of g.contours) {
        ctxA.moveTo(c[0][0], c[0][1]);
        for (let k = 1; k < c.length; k++) ctxA.lineTo(c[k][0], c[k][1]);
        ctxA.closePath();
      }
      ctxA.fill('evenodd');
      const fl = flash(t, ti + 0.24, 0.36);
      if (fl > 0) {
        ctxA.fillStyle = HOT;
        ctxA.globalAlpha = clamp(0.65 * fl);
        ctxA.fill('evenodd');
      }
    }
  }
}

function drawFormula(ctxA, ctxB, t, glyphData, view) {
  let parts = null;
  let t0 = 0;
  if (view === 'V1') {
    t0 = T.formula1;
    const broken = t >= T.loopBreak;
    parts = broken
      ? [
          { s: 'e', it: true }, { s: '(', it: false }, { s: 't', it: true }, { s: ')', it: false },
          { s: ' = ', it: false },
          { s: 'r', it: true }, { s: '(', it: false }, { s: 't', it: true }, { s: ')', it: false },
          { s: ' − ', it: false },
          { s: '0', it: false, amb: true, fl: T.loopBreak },
          { s: '·', it: false },
          { s: 'y', it: true }, { s: '(', it: false }, { s: 't', it: true }, { s: ')', it: false },
        ]
      : [
          { s: 'e', it: true }, { s: '(', it: false }, { s: 't', it: true }, { s: ')', it: false },
          { s: ' = ', it: false },
          { s: 'r', it: true }, { s: '(', it: false }, { s: 't', it: true }, { s: ')', it: false },
          { s: ' − ', it: false },
          { s: 'H', it: true }, { s: '(', it: false }, { s: 's', it: true }, { s: ')', it: false },
          { s: '·', it: false },
          { s: 'y', it: true }, { s: '(', it: false }, { s: 't', it: true }, { s: ')', it: false },
        ];
  } else if (view === 'V2') {
    t0 = T.morph1 - 0.1;
    const shift = t >= T.dive80;
    parts = shift
      ? [
          { s: 'ε', it: true }, { s: '(', it: false }, { s: 'd', it: true }, { s: ')', it: false },
          { s: ' = ', it: false },
          { s: 'ε', it: true, amb: true, fl: T.dive80 },
          { s: '0', it: false, sc: 0.68, dy: 8, amb: true, fl: T.dive80 },
          { s: ' + ', it: false }, { s: 'k', it: true }, { s: '·', it: false }, { s: 'd', it: true },
          { s: ' + ', it: false },
          { s: 'Δ', it: false, amb: true, fl: T.dive80 },
          { s: 'ε', it: true, amb: true, fl: T.dive80 },
          { s: 'nl', it: true, sc: 0.68, dy: 8, amb: true, fl: T.dive80 },
          { s: '(', it: false }, { s: 'd', it: true }, { s: ')', it: false },
        ]
      : [
          { s: 'ε', it: true }, { s: '(', it: false }, { s: 'd', it: true }, { s: ')', it: false },
          { s: ' = ', it: false }, { s: 'k', it: true }, { s: '·', it: false }, { s: 'd', it: true },
        ];
  } else if (view === 'V3') {
    t0 = T.daliCut + 0.15;
    parts = [
      { s: 'Δ', it: false, amb: true, fl: T.daliStop }, { s: 't', it: true, amb: true, fl: T.daliStop },
      { s: ' = ', it: false },
      { s: 't', it: true }, { s: 'MAN', it: false, sc: 0.62, dy: 8 },
      { s: ' − ', it: false },
      { s: 't', it: true }, { s: 'AUTO', it: false, sc: 0.62, dy: 8 },
      { s: ' = ', it: false },
      { s: '48 s', it: false, amb: t >= T.daliStop, fl: T.daliStop },
    ];
  } else if (view === 'V4') {
    t0 = T.bayesCut + 0.15;
    parts = [
      { s: 'v', it: true }, { s: 'gust', it: true, sc: 0.64, dy: 8 },
      { s: '(', it: false }, { s: 't', it: true }, { s: ')', it: false },
      { s: ' > ', it: false }, { s: '63 kt', it: false, amb: t >= T.windBurst + 1.4 },
      { s: ' · ', it: false },
      { s: 'ALERT', it: false, amb: t >= T.windBurst + 1.4 },
      { s: ' = ', it: false },
      { s: '0', it: false, amb: true, fl: T.windPeak },
    ];
  } else if (view === 'V5') {
    t0 = T.cvrCut + 0.15;
    parts = [
      { s: 'T', it: true }, { s: 'CVR', it: false, sc: 0.62, dy: 8 },
      { s: ' = 2 h ', it: false }, { s: '<', it: false, amb: true },
      { s: ' ', it: false },
      { s: 'T', it: true }, { s: 'NTSB', it: false, sc: 0.62, dy: 8 },
      { s: ' = 25 h', it: false },
    ];
  } else if (view === 'V6') {
    t0 = T.vdrCut + 0.15;
    parts = [
      { s: 's', it: true }, { s: 'mono', it: true, sc: 0.64, dy: 8 },
      { s: '(', it: false }, { s: 't', it: true }, { s: ')', it: false },
      { s: ' = ', it: false },
      { s: 'Σ', it: false, amb: t >= T.monoSum }, { s: ' ', it: false },
      { s: 'm', it: true }, { s: 'i', it: true, sc: 0.64, dy: 8 },
      { s: '(', it: false }, { s: 't', it: true }, { s: ')', it: false },
      { s: ' + ', it: false },
      { s: 'n', it: true, amb: t >= T.monoSum }, { s: 'alarm', it: true, sc: 0.64, dy: 8, amb: t >= T.monoSum },
      { s: '(', it: false }, { s: 't', it: true }, { s: ')', it: false },
    ];
  } else {
    return;
  }

  if (t < t0) return;
  let cx = 60;
  const baseY = 82;
  const basePx = 40;
  let idx = 0;
  for (const p of parts) {
    const face = p.it ? glyphData.italic : glyphData.roman;
    const sc = (basePx * (p.sc || 1.0)) / face.upm;
    const dy = p.dy || 0;
    for (const ch of p.s) {
      const g = face.glyphs[ch];
      const ti = t0 + idx * 0.045;
      idx++;
      const appear = ss(seg(t, ti, ti + 0.16));
      if (appear <= 0) {
        cx += g.adv * sc;
        continue;
      }
      if (g.contours.length > 0) {
        const useAmb = Boolean(p.amb);
        const targetCtx = useAmb ? ctxB : ctxA;
        targetCtx.fillStyle = useAmb ? AMB : UI;
        targetCtx.globalAlpha = clamp(0.92 * appear);
        targetCtx.beginPath();
        for (const c of g.contours) {
          targetCtx.moveTo(cx + c[0][0] * sc, baseY + dy - c[0][1] * sc);
          for (let k = 1; k < c.length; k++) {
            targetCtx.lineTo(cx + c[k][0] * sc, baseY + dy - c[k][1] * sc);
          }
          targetCtx.closePath();
        }
        targetCtx.fill('evenodd');
        const fl = Math.max(flash(t, ti, 0.25), p.fl ? flash(t, p.fl, 0.55) : 0);
        if (fl > 0) {
          ctxA.fillStyle = HOT;
          ctxA.globalAlpha = clamp(0.85 * fl);
          ctxA.beginPath();
          for (const c of g.contours) {
            ctxA.moveTo(cx + c[0][0] * sc, baseY + dy - c[0][1] * sc);
            for (let k = 1; k < c.length; k++) ctxA.lineTo(cx + c[k][0] * sc, baseY + dy - c[k][1] * sc);
            ctxA.closePath();
          }
          ctxA.fill('evenodd');
        }
      }
      cx += g.adv * sc;
    }
  }
}

// ------------------------------------------------------------------ V1: Closed-Loop Control Bus
function drawV1Loop(ctxA, ctxB, cam, t, title1Glyphs) {
  if (t > T.morph1 + 0.35) return;
  const vis = 1 - ss(seg(t, T.morph0 + 0.15, T.morph0 + 0.9));
  const broken = t >= T.loopBreak;
  const snapAge = broken ? t - T.loopBreak : 0;
  const z = cam[2];

  // Control bus blocks positioned cleanly below title (y = 0..220 in world)
  const wpt = (x, y) => worldToScreen(cam, x, y);
  const [sxIn, syBus] = wpt(-540, 20);
  const [sxSum, sySum] = wpt(-340, 20);
  const [gx0, gy0] = wpt(-190, -45);
  const [gx1, gy1] = wpt(130, 85);
  const [sxOut] = wpt(460, 20);
  const [fx0, fy0] = wpt(-140, 165);
  const [fx1, fy1] = wpt(100, 265);
  const [, syRet] = wpt(0, 215);

  if (vis > 0.01) {
    // Summing junction Σ
    drawCircle(ctxA, sxSum, sySum, 34 * z, TR, 0.9 * vis, 2.4);
    drawText(ctxA, 'Σ', 34 * Math.min(z, 1.15), 'STIX', UI, 0.92 * vis, sxSum, sySum + 11 * Math.min(z, 1.15), 'center');
    drawText(ctxA, '+', 20, 'JBM', UI, 0.85 * vis, sxSum - 48 * z, sySum - 12 * z, 'center');
    drawText(ctxA, '−', 22, 'JBM', broken ? UI : UI, (broken ? 0.35 : 0.85) * vis, sxSum + 16 * z, sySum + 56 * z, 'left');

    // Forward signal path: r(t) -> Σ -> e(t) -> G(s) -> y(t)
    drawLine(ctxA, sxIn, syBus, sxSum - 34 * z, syBus, TR, 0.92 * vis, 2.5);
    drawArrowHead(ctxA, sxSum - 36 * z, syBus, 0, 11, TR, 0.92 * vis);
    drawText(ctxA, 'r(t)  COMMAND', 18, 'JBM', UI, 0.86 * vis, sxIn, syBus - 16, 'left');

    drawLine(ctxA, sxSum + 34 * z, syBus, gx0, syBus, TR, 0.92 * vis, 2.5);
    drawArrowHead(ctxA, gx0 - 2, syBus, 0, 11, TR, 0.92 * vis);
    drawText(ctxA, 'e(t)', 19, 'JBM', UI, 0.85 * vis, (sxSum + 34 * z + gx0) * 0.5, syBus - 14, 'center');

    // Plant block G(s)
    drawRect(ctxA, gx0, gy0, gx1 - gx0, gy1 - gy0, TR, 0.94 * vis, 2.6);
    drawText(ctxA, 'SYSTEM  G(s)', 22, 'JBM', UI, 0.95 * vis, (gx0 + gx1) * 0.5, syBus + 7, 'center', 'normal', 500);

    // Output y(t)
    drawLine(ctxA, gx1, syBus, sxOut, syBus, TR, 0.92 * vis, 2.5);
    drawArrowHead(ctxA, sxOut, syBus, 0, 12, TR, 0.92 * vis);
    drawText(ctxA, 'y(t)  RESPONSE', 18, 'JBM', UI, 0.86 * vis, sxOut, syBus - 16, 'right');

    // Tap down into feedback path
    const [tapX] = wpt(300, 20);
    drawDot(ctxA, tapX, syBus, 5, HOT, vis);
    drawLine(ctxA, tapX, syBus, tapX, syRet, broken ? TR : TR, (broken ? 0.5 : 0.92) * vis, 2.3);
    drawLine(ctxA, tapX, syRet, fx1, syRet, TR, (broken ? 0.5 : 0.92) * vis, 2.3);
    drawArrowHead(ctxA, fx1 + 2, syRet, Math.PI, 11, TR, (broken ? 0.5 : 0.92) * vis);

    // Feedback block H(s) -> WARNING / RECORDER
    const blkCtx = broken ? ctxB : ctxA;
    const blkCol = broken ? AMB : TR;
    drawRect(blkCtx, fx0, fy0, fx1 - fx0, fy1 - fy0, blkCol, 0.95 * vis, 2.5);
    drawText(
      blkCtx,
      broken ? 'H(s) = 0' : 'SENSOR  H(s)',
      22,
      'JBM',
      broken ? AMB : UI,
      0.95 * vis,
      (fx0 + fx1) * 0.5,
      syRet - 4,
      'center',
      'normal',
      500,
    );
    drawText(
      blkCtx,
      broken ? 'OPEN LOOP' : 'WARN  ·  RECORD',
      16,
      'JBM',
      broken ? AMB : UI,
      0.80 * vis,
      (fx0 + fx1) * 0.5,
      syRet + 24,
      'center',
    );

    // Return line from H(s) to Σ — snaps open cleanly at T.loopBreak!
    if (!broken) {
      drawLine(ctxA, fx0, syRet, sxSum, syRet, TR, 0.92 * vis, 2.3);
      drawLine(ctxA, sxSum, syRet, sxSum, sySum + 34 * z, TR, 0.92 * vis, 2.3);
      drawArrowHead(ctxA, sxSum, sySum + 36 * z, -Math.PI / 2, 11, TR, 0.92 * vis);

      // Sub-frame afterglow pulse traveling around closed loop
      for (let g = 8; g >= 0; g--) {
        const ph = ((t - g * 0.015) * 0.52) % 1.0;
        let wx = 0, wy = 20;
        if (ph < 0.35) { wx = lerp(-540, 300, ph / 0.35); wy = 20; }
        else if (ph < 0.45) { wx = 300; wy = lerp(20, 215, (ph - 0.35) / 0.10); }
        else if (ph < 0.85) { wx = lerp(300, -340, (ph - 0.45) / 0.40); wy = 215; }
        else { wx = -340; wy = lerp(215, 54, (ph - 0.85) / 0.15); }
        const [px, py] = wpt(wx, wy);
        const a = g === 0 ? 1.0 : 0.35 * Math.pow(1 - g / 9, 2.1);
        drawDot(ctxA, px, py, g === 0 ? 6.5 : 4.2, g === 0 ? HOT : TR, a * vis);
      }
    } else {
      // Snapped open gap with amber spark arcs
      const gapX = sxSum + (fx0 - sxSum) * 0.48;
      const spread = Math.min(34 * z, snapAge * 90);
      drawDashed(ctxB, sxSum, syRet, fx0, syRet, 7, 9, AMB, 0.45 * vis, 1.5);
      drawLine(ctxA, sxSum, syRet, gapX - spread, syRet, TR, 0.72 * vis, 2.3);
      drawLine(ctxA, fx0, syRet, gapX + spread, syRet, TR, 0.55 * vis, 2.3);
      drawLine(ctxA, sxSum, syRet, sxSum, sySum + 34 * z, TR, 0.52 * vis, 2.3);
      drawDot(ctxB, gapX - spread, syRet, 5, AMB, vis);
      drawDot(ctxB, gapX + spread, syRet, 5, AMB, vis);
      drawText(ctxB, 'OPEN CIRCUIT', 18, 'JBM', AMB, 0.90 * vis, gapX, syRet + 36, 'center');

      if (snapAge < 0.65) {
        const fl = 1 - snapAge / 0.65;
        drawDot(ctxA, gapX, syRet, 24 * fl + 5, HOT, fl);
        drawCircle(ctxB, gapX, syRet, 10 + snapAge * 190, AMB, 0.88 * fl, 2.4);
      }
    }
  }

  // Beam-traced opening title morphing straight into Titan's depth axis
  drawBeamTitle(ctxA, title1Glyphs, t, T.titleWrite0, T.titleWrite1, {
    uiOp: 0.95,
    morph: [T.morph0, T.morph1],
    cam,
  });
}

// ------------------------------------------------------------------ V2: Titan Post-Dive 80 Strain Shift
function drawV2Titan(ctxA, ctxB, cam, t) {
  if (t < T.morph1 - 0.35 || t >= T.daliCut) return;
  const op = ss(seg(t, T.morph1 - 0.25, T.morph1 + 0.25));
  drawAxes(ctxA, cam, op);

  const [xMaxS, y0S] = worldToScreen(cam, GX0 + DX_SCALE, GY0);
  const [x0S, yMaxS] = worldToScreen(cam, GX0, GY0 - 1.75 * EY_SCALE);
  if (xMaxS > 160 && xMaxS < 1890 && y0S < 890) {
    drawText(ctxA, 'DEPTH RATIO  d/d₀', 19, 'JBM', UI, 0.72 * op, Math.min(1840, xMaxS), y0S + 32, 'right');
  }
  if (x0S > 150 && x0S < 1700 && yMaxS > 90 && yMaxS < 850) {
    drawText(ctxA, 'STRAIN  ε/ε_ref', 19, 'JBM', UI, 0.72 * op, x0S - 18, Math.max(150, yMaxS), 'right');
  }

  // Pre-Dive 80 smooth linear baseline
  if (t >= T.titanSweep0) {
    const preU = clamp((t - T.titanSweep0) / 2.6);
    const prePts = [];
    for (let i = 0; i <= 120; i++) {
      const d = (i / 120) * preU;
      const [wx, wy] = graphToWorld(d, strainPre(d, 78));
      prePts.push(worldToScreen(cam, wx, wy));
    }
    drawSlopeBeam(ctxA, prePts, TR, (t >= T.dive80 ? 0.48 : 0.94) * op, 2.6);
  }

  // Vertical AMBER Dive 80 fault line
  if (t >= T.dive80) {
    const age = t - T.dive80;
    const [dx] = worldToScreen(cam, GX0 + 0.48 * DX_SCALE, GY0);
    const [, dyMid] = worldToScreen(cam, GX0 + 0.48 * DX_SCALE, GY0 - strainPre(0.48) * EY_SCALE);
    const lineOp = op * (1 - ss(seg(t, T.diveZoom0, T.diveZoom0 + 0.8)));
    if (lineOp > 0.01 && dx > -40 && dx < 1960) {
      const grow = eo(seg(t, T.dive80, T.dive80 + 0.25));
      drawLine(ctxB, dx, lerp(dyMid, 125, grow), dx, lerp(dyMid, 880, grow), AMB, 0.95 * lineOp, 2.8);
      if (age < 0.6) {
        const fl = 1 - age / 0.6;
        drawDot(ctxA, dx, dyMid, 18 * fl + 4, HOT, fl);
        drawCircle(ctxB, dx, dyMid, 8 + age * 190, AMB, 0.85 * fl, 2.2);
      }
      drawText(ctxB, 'DIVE 80', 22, 'JBM', AMB, 0.95 * lineOp, dx + 12, 186, 'left', 'normal', 500);
    }

    // Post-Dive 80 permanently shifted & spiking trace (adaptive sampling so spikes never vanish)
    const postU = clamp(ss(seg(t, T.dive80, T.titanSweep1 + 0.3)) * 0.92 + 0.08);
    const ds = sampleAdaptive(0, postU, 240);
    const postPts = ds.map(d => {
      const [wx, wy] = graphToWorld(d, strainPost(d));
      return worldToScreen(cam, wx, wy);
    });
    drawSlopeBeam(ctxA, postPts, TR, 0.94 * op, 2.8);

    // Highlight shallow-depth non-linear spike peaks in CH2 amber
    setStroke(ctxB, AMB, 0.92 * op, 2.4);
    ctxB.beginPath();
    let has = false;
    for (let i = 0; i < ds.length - 1; i++) {
      const dm = 0.5 * (ds[i] + ds[i + 1]);
      if (dm > 0.37) break;
      if (strainPost(dm) - (EPS0 + dm) > 0.28) {
        ctxB.moveTo(postPts[i][0], postPts[i][1]);
        ctxB.lineTo(postPts[i + 1][0], postPts[i + 1][1]);
        has = true;
      }
    }
    if (has) ctxB.stroke();
  }

  // Flawed linear fit dashed line (ignores permanent baseline shift!)
  if (t >= T.flawedFit) {
    const fOp = ss(seg(t, T.flawedFit, T.flawedFit + 0.5)) * op;
    const [fx0, fy0] = worldToScreen(cam, ...graphToWorld(0, flawedFit(0)));
    const [fx1, fy1] = worldToScreen(cam, ...graphToWorld(0.96, flawedFit(0.96)));
    drawDashed(ctxB, fx0, fy0, fx1, fy1, 10, 8, AMB, 0.85 * fOp, 2.0);
    const lblX = clamp(Math.max(fx0 + 360, 1220), 620, 1620);
    const dAtLbl = ((lblX - 960) / cam[2] + cam[0] - GX0) / DX_SCALE;
    const [, yAtLbl] = worldToScreen(cam, GX0 + dAtLbl * DX_SCALE, GY0 - flawedFit(clamp(dAtLbl, 0, 1)) * EY_SCALE);
    drawText(ctxB, 'FLAWED LINEAR FIT', 21, 'JBM', AMB, 0.94 * fOp, lblX, clamp(yAtLbl + 36, 260, 820), 'left', 'normal', 500);
  }

  // CH2 Amber measurement cursors bracketing permanent shift Δε₀ = +0.340 at d = 0
  if (t >= T.cursors1) {
    const cOp = ss(seg(t, T.cursors1, T.cursors1 + 0.45)) * op;
    const [, yBase] = worldToScreen(cam, GX0, GY0);
    const [, yShift] = worldToScreen(cam, GX0, GY0 - EPS0 * EY_SCALE);
    const [cx] = worldToScreen(cam, GX0 + 0.055 * DX_SCALE, GY0);
    const curX = clamp(cx, 520, 1180);
    drawDashed(ctxB, 0, yBase, 1920, yBase, 10, 8, AMB, 0.78 * cOp, 1.8);
    drawLine(ctxB, 0, yShift, 1920, yShift, AMB, 0.90 * cOp, 1.8);
    drawLine(ctxB, curX, yShift + 6, curX, yBase - 6, AMB, 0.95 * cOp, 2.2);
    drawArrowHead(ctxB, curX, yShift + 5, -Math.PI / 2, 12, AMB, 0.95 * cOp);
    drawArrowHead(ctxB, curX, yBase - 5, Math.PI / 2, 12, AMB, 0.95 * cOp);

    const midY = (yBase + yShift) * 0.5;
    drawText(ctxB, `Δε₀ = +${EPS0.toFixed(3)} SHIFT`, 28, 'JBM', AMB, 0.98 * cOp, curX + 24, midY - 6, 'left', 'normal', 500);
    drawText(ctxB, 'POST-80 ORIGIN', 19, 'JBM', AMB, 0.80 * cOp, curX + 24, yShift - 14, 'left');
    drawText(ctxB, 'PRE-80  0.000', 19, 'JBM', AMB, 0.75 * cOp, curX + 24, yBase + 28, 'left');
  }

  // Case eyebrow fixed cleanly beneath formula
  drawText(ctxA, 'CASE 01 · TITAN (NTSB MIR-25-36)', 17, 'JBM', UI, 0.76 * op, 62, 134, 'left');
}

// ------------------------------------------------------------------ V3: Dali Dual-Bus (48s Lost) + Key Bridge
function drawV3Dali(ctxA, ctxB, cam, t) {
  if (t < T.daliCut || t >= T.bayesCut) return;
  const op = ss(seg(t, T.daliCut, T.daliCut + 0.25));
  const z = cam[2];

  // V3a: Dual 440 V step-down bus comparison centered around x = 0
  const bx0 = -460, bx1 = 460;
  const tToX = s => lerp(bx0, bx1, (s + 6) / 74); // s in [-6..68] s
  const yAuto0 = -45, yMan0 = 205;
  const vScale = 145 / BUS_V_NOM;

  const tSim = t < T.breakerRun0
    ? -6
    : (t < T.daliStop ? lerp(-6, 65, clamp((t - T.breakerRun0) / 5.4)) : 65);

  const [sxL, syA0] = worldToScreen(cam, bx0, yAuto0);
  const [sxR, syM0] = worldToScreen(cam, bx1, yMan0);
  if (sxR > -80 && sxL < 2000) {
    // Baselines & 440 V nominal reference lines
    drawLine(ctxA, sxL, syA0, sxR, syA0, UI, 0.36 * op, 1.3);
    drawDashed(ctxA, sxL, syA0 - BUS_V_NOM * vScale * z, sxR, syA0 - BUS_V_NOM * vScale * z, 6, 8, UI, 0.25 * op, 1.1);
    drawLine(ctxA, sxL, syM0, sxR, syM0, UI, 0.36 * op, 1.3);
    drawDashed(ctxA, sxL, syM0 - BUS_V_NOM * vScale * z, sxR, syM0 - BUS_V_NOM * vScale * z, 6, 8, UI, 0.25 * op, 1.1);

    // Axis ticks every 10 s
    for (let s = 0; s <= 60; s += 10) {
      const [tx] = worldToScreen(cam, tToX(s), 0);
      drawLine(ctxA, tx, syM0 - 6, tx, syM0 + 8, UI, 0.45 * op, 1.2);
      drawText(ctxA, `${s}s`, 16, 'JBM', UI, 0.65 * op, tx, syM0 + 28, 'center');
    }

    // Plot AUTO (10 s) & MANUAL (58 s) traces from the exact same busVoltage() physics
    const ptsAuto = [];
    const ptsMan = [];
    const steps = 280;
    for (let i = 0; i <= steps; i++) {
      const s = lerp(-6, tSim, i / steps);
      const wx = tToX(s);
      ptsAuto.push(worldToScreen(cam, wx, yAuto0 - busVoltage(s, true) * vScale));
      ptsMan.push(worldToScreen(cam, wx, yMan0 - busVoltage(s, false) * vScale));
    }
    drawSlopeBeam(ctxA, ptsAuto, TR, 0.94 * op, 2.7);
    drawSlopeBeam(ctxA, ptsMan, TR, 0.92 * op, 2.7);

    // Highlight dead blackout segment [10s..58s] on MANUAL bus in amber!
    if (tSim > T_AUTO_RESTORE) {
      const [dx0, dy0] = worldToScreen(cam, tToX(T_AUTO_RESTORE), yMan0);
      const [dx1] = worldToScreen(cam, tToX(Math.min(tSim, T_MAN_RESTORE)), yMan0);
      drawLine(ctxB, dx0, dy0, dx1, dy0, AMB, 0.98 * op, 4.0);
    }

    // Live writing dots before STOP
    if (t < T.daliStop && ptsAuto.length > 0) {
      const ha = ptsAuto[ptsAuto.length - 1], hm = ptsMan[ptsMan.length - 1];
      drawDot(ctxA, ha[0], ha[1], 5.2, HOT, op);
      drawDot(ctxA, hm[0], hm[1], 5.2, HOT, op);
    }

    drawText(ctxA, 'AUTO · 10 s', 22, 'JBM', UI, 0.94 * op, sxL, syA0 - BUS_V_NOM * vScale * z - 18, 'left', 'normal', 500);
    drawText(ctxB, 'MANUAL · 58 s', 22, 'JBM', AMB, 0.94 * op, sxL, syM0 - BUS_V_NOM * vScale * z - 18, 'left', 'normal', 500);

    // CH2 Amber vertical cursors bracketing 10 s -> 58 s = 48.0 s LOST
    const cOp = ss(seg(t, T.daliStop - 0.15, T.daliStop + 0.35)) * op;
    if (cOp > 0.01) {
      const [xa] = worldToScreen(cam, tToX(T_AUTO_RESTORE), 0);
      const [xm] = worldToScreen(cam, tToX(T_MAN_RESTORE), 0);
      const [, yTop] = worldToScreen(cam, 0, -210);
      const [, yBot] = worldToScreen(cam, 0, 235);
      const [, yMid] = worldToScreen(cam, 0, 80);
      drawDashed(ctxB, xa, yTop, xa, yBot, 8, 8, AMB, 0.85 * cOp, 1.8);
      drawDashed(ctxB, xm, yTop, xm, yBot, 8, 8, AMB, 0.85 * cOp, 1.8);
      drawLine(ctxB, xa + 6, yMid, xm - 6, yMid, AMB, 0.95 * cOp, 2.2);
      drawArrowHead(ctxB, xa + 5, yMid, Math.PI, 12, AMB, 0.95 * cOp);
      drawArrowHead(ctxB, xm - 5, yMid, 0, 12, AMB, 0.95 * cOp);
      drawText(ctxB, `Δt = ${T_PENALTY.toFixed(1)} s LOST`, 30, 'JBM', AMB, 0.98 * cOp, (xa + xm) * 0.5, yMid - 14, 'center', 'normal', 500);
    }
  }

  // V3b: Schematic Key Bridge continuous through-truss & missing rapid evacuation alarm (world x ~ 1950)
  const [brL, brDeckY] = worldToScreen(cam, 1240, 85);
  const [brR] = worldToScreen(cam, 2660, 85);
  if (brR > -40 && brL < 1960) {
    // Waterline + deck
    drawLine(ctxA, brL, brDeckY + 135 * z, brR, brDeckY + 135 * z, UI, 0.35 * op, 1.4);
    drawLine(ctxA, brL, brDeckY, brR, brDeckY, TR, 0.92 * op, 2.8);

    // Arch / continuous through-truss bays
    const trussPts = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const wx = lerp(1360, 2540, u);
      const arch = Math.sin(u * Math.PI) * 185 + 32;
      trussPts.push(worldToScreen(cam, wx, 85 - arch));
    }
    drawPoly(ctxA, trussPts, TR, 0.85 * op, 2.2, false);
    for (let i = 0; i <= 24; i += 2) {
      const [px, py] = trussPts[i];
      drawLine(ctxA, px, brDeckY, px, py, TR, 0.55 * op, 1.3);
      if (i + 2 <= 24) {
        const [nx, ny] = trussPts[i + 2];
        drawLine(ctxA, px, brDeckY, nx, ny, TR, 0.38 * op, 1.1);
      }
    }

    // Pier 17 & Pier 18
    for (const pxW of [1620, 2280]) {
      const [px] = worldToScreen(cam, pxW, 85);
      drawRect(ctxA, px - 18 * z, brDeckY, 36 * z, 138 * z, TR, 0.88 * op, 2.2);
      drawText(ctxA, pxW === 1620 ? 'PIER 17' : 'PIER 18', 16, 'JBM', UI, 0.78 * op, px, brDeckY + 165 * z, 'center');
    }

    // Approaching vessel hull vector moving steadily toward Pier 17
    const shipProg = ss(seg(t, T.bridgePan0, T.bayesCut - 0.5));
    const shipX = lerp(1410, 1595, shipProg);
    const [shX, shY] = worldToScreen(cam, shipX, 200);
    drawPoly(ctxB, [
      [shX - 95 * z, shY],
      [shX + 75 * z, shY],
      [shX + 100 * z, shY - 22 * z],
      [shX - 88 * z, shY - 22 * z],
    ], AMB, 0.90 * op, 2.2, true);
    drawLine(ctxB, shX + 104 * z, shY - 12 * z, shX + 150 * z, shY - 12 * z, AMB, 0.7 * op, 1.8);
    drawText(ctxB, 'MV DALI', 16, 'JBM', AMB, 0.88 * op, shX - 10 * z, shY - 34 * z, 'center');

    // Road maintenance crew dots on deck inside silent amber NO RAPID EVACUATION ALARM zone
    const [cL] = worldToScreen(cam, 1730, 85);
    const [cR] = worldToScreen(cam, 2170, 85);
    for (let k = 0; k < 7; k++) {
      const rx = lerp(cL + 30, cR - 30, k / 6);
      drawDot(ctxB, rx, brDeckY - 14 * z, 5.2, AMB, op);
      drawDot(ctxA, rx, brDeckY - 14 * z, 2.3, HOT, op);
    }
    const pulse = 0.55 + 0.45 * Math.sin(t * 7.0);
    drawDashed(ctxB, cL, brDeckY - 190 * z, cR, brDeckY - 190 * z, 10, 8, AMB, 0.9 * op, 2.2);
    drawLine(ctxB, cL, brDeckY - 190 * z, cL, brDeckY - 30 * z, AMB, 0.65 * op, 1.5);
    drawLine(ctxB, cR, brDeckY - 190 * z, cR, brDeckY - 30 * z, AMB, 0.65 * op, 1.5);
    drawText(ctxB, 'NO RAPID EVACUATION ALARM', 26, 'JBM', AMB, (0.78 + 0.22 * pulse) * op, (cL + cR) * 0.5, brDeckY - 216 * z, 'center', 'normal', 500);
    drawText(ctxA, 'HIGHWAY MAINTENANCE CREW ON DECK', 18, 'JBM', UI, 0.82 * op, (cL + cR) * 0.5, brDeckY + 46 * z, 'center');
  }

  drawText(ctxA, 'CASE 02 · MV DALI (NTSB MIR-25-40)', 17, 'JBM', UI, 0.76 * op, 62, 134, 'left');
}

// ------------------------------------------------------------------ V4: Bayesian Downburst & Polar Knockdown
function drawV4Bayesian(ctxA, ctxB, cam, t) {
  if (t < T.bayesCut || t >= T.cvrCut) return;
  const op = ss(seg(t, T.bayesCut, T.bayesCut + 0.25));
  const z = cam[2];

  // V4a: Wind speed vs elapsed storm time (0..14 min) centered around x = 0
  const gx0 = -440, gx1 = 440, gy0 = 205;
  const mToX = m => lerp(gx0, gx1, m / 14);
  const kToY = kt => gy0 - kt * 5.2;

  const [sx0, sy0] = worldToScreen(cam, gx0, gy0);
  const [sx1] = worldToScreen(cam, gx1, gy0);
  const windFade = 1 - ss(seg(t, T.polarShift0 + 0.35, T.polarShift1));
  if (windFade > 0.01 && sx1 > -60 && sx0 < 1980) {
    const wOp = op * windFade;
    drawLine(ctxA, sx0, sy0, sx1, sy0, UI, 0.40 * wOp, 1.3);
    for (let m = 0; m <= 14; m += 2) {
      const [tx] = worldToScreen(cam, mToX(m), gy0);
      drawLine(ctxA, tx, sy0 - 5, tx, sy0 + 7, UI, 0.45 * wOp, 1.1);
      drawText(ctxA, `${m}m`, 15, 'JBM', UI, 0.65 * wOp, tx, sy0 + 27, 'center');
    }

    // 63 kt stability cliff cursor
    const [, syCliff] = worldToScreen(cam, 0, kToY(GUST_CLIFF_KT));
    drawDashed(ctxB, sx0, syCliff, sx1, syCliff, 10, 8, AMB, 0.85 * wOp, 1.8);
    drawText(ctxB, `CLIFF  ${GUST_CLIFF_KT.toFixed(0)} kt`, 18, 'JBM', AMB, 0.90 * wOp, sx0 + 10, syCliff - 10, 'left');

    // Flat forecast baseline
    const fPts = [];
    for (let i = 0; i <= 80; i++) {
      const m = (i / 80) * 14;
      fPts.push(worldToScreen(cam, mToX(m), kToY(forecastWind(m))));
    }
    drawSlopeBeam(ctxA, fPts, UI, 0.55 * wOp, 1.8);
    drawText(ctxA, 'FORECAST: NO DOWNBURST ALERT', 20, 'JBM', UI, 0.88 * wOp, sx0 + 12, kToY(forecastWind(0)) * z + (540 - cam[1] * z) + 32, 'left');

    // Real downburst outflow trace sweeping 0 -> 14 min
    const mCur = clamp((t - T.windRun0) / 4.7) * 14;
    const wPts = [];
    for (let i = 0; i <= 180; i++) {
      const m = (i / 180) * mCur;
      wPts.push(worldToScreen(cam, mToX(m), kToY(downburstWind(m))));
    }
    drawSlopeBeam(ctxA, wPts, TR, 0.96 * wOp, 2.8);
    // Highlight segment exceeding 63 kt cliff in CH2 amber
    setStroke(ctxB, AMB, 0.95 * wOp, 3.0);
    ctxB.beginPath();
    let over = false;
    for (let i = 0; i < wPts.length - 1; i++) {
      const m = ((i + 0.5) / 180) * mCur;
      if (downburstWind(m) >= GUST_CLIFF_KT) {
        ctxB.moveTo(wPts[i][0], wPts[i][1]);
        ctxB.lineTo(wPts[i + 1][0], wPts[i + 1][1]);
        over = true;
      }
    }
    if (over) ctxB.stroke();

    if (mCur < 14 && wPts.length > 0) {
      const h = wPts[wPts.length - 1];
      drawDot(ctxA, h[0], h[1], 5.5, HOT, wOp);
    }
    if (t >= 43.2) {
      const pOp = ss(seg(t, 43.2, 43.8)) * wOp;
      const [px, py] = worldToScreen(cam, mToX(13.7), kToY(GUST_PEAK_KT));
      drawText(ctxB, `GUST ${GUST_PEAK_KT.toFixed(1)} kt > 63 kt CLIFF`, 22, 'JBM', AMB, 0.96 * pOp, Math.min(px, sx1 - 10), Math.max(185, py - 22), 'right', 'normal', 500);
    }
  }

  // V4b: Polar heel protractor (0° -> 73° AVS -> 90°) + liferaft status = 0 (world x ~ 1280)
  const [cx, cy] = worldToScreen(cam, 1280, 120);
  if (cx > -150 && cx < 2080) {
    const rP = 225 * z;
    // Quarter-circle stability protractor arc
    drawArc(ctxA, cx, cy, rP, -Math.PI / 2, 0, UI, 0.55 * op, 1.8);
    drawLine(ctxA, cx - 220 * z, cy, cx + 260 * z, cy, UI, 0.35 * op, 1.2);
    for (let deg = 0; deg <= 90; deg += 15) {
      const a = -Math.PI / 2 + (deg * Math.PI) / 180;
      const r0 = rP - (deg % 30 === 0 ? 12 : 6);
      drawLine(ctxA, cx + r0 * Math.cos(a), cy + r0 * Math.sin(a), cx + rP * Math.cos(a), cy + rP * Math.sin(a), UI, 0.55 * op, 1.3);
      if (deg % 30 === 0) {
        drawText(ctxA, `${deg}°`, 15, 'JBM', UI, 0.72 * op, cx + (rP + 26) * Math.cos(a), cy + (rP + 26) * Math.sin(a) + 5, 'center');
      }
    }

    // 73° AVS cliff radial marker in amber
    const aCliff = -Math.PI / 2 + (AVS_DEG * Math.PI) / 180;
    drawDashed(ctxB, cx, cy, cx + (rP + 24) * Math.cos(aCliff), cy + (rP + 24) * Math.sin(aCliff), 8, 6, AMB, 0.92 * op, 2.0);
    drawText(ctxB, '73° AVS CLIFF', 18, 'JBM', AMB, 0.92 * op, cx + (rP + 40) * Math.cos(aCliff) + 4, cy + (rP + 40) * Math.sin(aCliff) + 4, 'left');

    // Animated yacht mast rolling smoothly from 0° -> 90° past 73° in < 15 s
    const tau = t < T.heelCliff ? 0 : Math.min(15.0, (t - T.heelCliff) * 4.2);
    const degNow = heelAngle(tau);
    const aNow = -Math.PI / 2 + (degNow * Math.PI) / 180;
    // Sub-frame afterglow mast ghosts
    if (tau > 0.1 && tau < 14.4) {
      for (let g = 7; g >= 1; g--) {
        const dg = heelAngle(Math.max(0, tau - g * 0.22));
        const ag = -Math.PI / 2 + (dg * Math.PI) / 180;
        drawLine(ctxA, cx, cy, cx + rP * Math.cos(ag), cy + rP * Math.sin(ag), TR, 0.24 * Math.pow(1 - g / 8, 2.2) * op, 1.8);
      }
    }
    const pastCliff = degNow >= AVS_DEG;
    drawLine(ctxA, cx, cy, cx + rP * Math.cos(aNow), cy + rP * Math.sin(aNow), pastCliff ? TR : TR, 0.95 * op, 3.2);
    drawDot(ctxA, cx + rP * Math.cos(aNow), cy + rP * Math.sin(aNow), 6.0, HOT, op);
    drawDot(ctxA, cx, cy, 6.0, HOT, op);
    if (pastCliff) {
      drawLine(ctxB, cx, cy, cx + rP * Math.cos(aNow), cy + rP * Math.sin(aNow), AMB, 0.88 * op, 2.4);
    }

    // Schematic hull arc
    const hPts = [
      [cx - 48 * z * Math.cos(aNow + Math.PI / 2), cy - 48 * z * Math.sin(aNow + Math.PI / 2)],
      [cx + 48 * z * Math.cos(aNow + Math.PI / 2), cy + 48 * z * Math.sin(aNow + Math.PI / 2)],
    ];
    drawLine(ctxA, hPts[0][0], hPts[0][1], hPts[1][0], hPts[1][1], TR, 0.92 * op, 3.2);

    // 4 liferaft canisters below protractor — ALL UN-INFLATED (0)
    const rxStart = cx - 165 * z;
    const ryRaft = cy + 95 * z;
    for (let k = 0; k < 4; k++) {
      const rx = rxStart + k * 110 * z;
      drawRect(ctxB, rx - 30 * z, ryRaft - 16 * z, 60 * z, 32 * z, AMB, 0.88 * op, 1.8);
      drawLine(ctxB, rx - 20 * z, ryRaft - 10 * z, rx + 20 * z, ryRaft + 10 * z, AMB, 0.72 * op, 1.4);
    }
    drawText(ctxB, 'AUTO-INFLATED LIFERAFTS = 0', 26, 'JBM', AMB, 0.98 * op, cx, ryRaft + 68 * z, 'center', 'normal', 500);
    drawText(ctxA, `HEEL  ${degNow.toFixed(1)}°  ·  < 15 s KNOCKDOWN`, 19, 'JBM', UI, 0.85 * op, cx, cy - rP - 54 * z, 'center');
  }

  drawText(ctxA, 'CASE 03 · S/Y BAYESIAN (UK MAIB 22/2026)', 17, 'JBM', UI, 0.76 * op, 62, 134, 'left');
}

// ------------------------------------------------------------------ V5: Flight 1282 2-Hr CVR Loop Overwrite
function drawV5CVR(ctxA, ctxB, cam, t) {
  if (t < T.cvrCut || t >= T.vdrCut) return;
  const op = ss(seg(t, T.cvrCut, T.cvrCut + 0.25));
  const z = cam[2];

  const [cx, cy] = worldToScreen(cam, 0, -55);
  const r2 = 165 * z;
  const r25Ref = 235 * z;

  // Sweep write head: Lap 1 intact -> Lap 2 overwrites blowout sector starting at T.cvrWipe
  const wipeProg = clamp((t - T.cvrWipe) / 3.0);
  const headAng = -Math.PI / 2 + lerp(-1.25, 0.55, wipeProg); // sweeps right through CVR_BLOWOUT_ANG = -1.25

  // Draw inner 2-hr polar ring buffer
  drawCircle(ctxA, cx, cy, r2, UI, 0.42 * op, 1.5);
  const ptsIntact = [];
  const ptsWiped = [];
  const N = 320;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const ang = -Math.PI / 2 + u * Math.PI * 2;
    const dHead = Math.atan2(Math.sin(ang - CVR_BLOWOUT_ANG), Math.cos(ang - CVR_BLOWOUT_ANG));
    const isErased = wipeProg > 0 && ang >= CVR_BLOWOUT_ANG - 0.35 && ang <= headAng;
    const amp = 28 * z;
    const r = r2 + cvrWave(ang, isErased ? 2 : 1) * amp;
    const pt = [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
    if (isErased) ptsWiped.push(pt);
    else ptsIntact.push(pt);
    // Keep blowout sector visually bracketed on amber layer
    if (Math.abs(dHead) < 0.005) {
      drawLine(ctxB, cx + (r2 - 36 * z) * Math.cos(ang), cy + (r2 - 36 * z) * Math.sin(ang), cx + (r2 + 44 * z) * Math.cos(ang), cy + (r2 + 44 * z) * Math.sin(ang), AMB, 0.9 * op, 1.8);
    }
  }
  drawPoly(ctxA, ptsIntact, TR, 0.92 * op, 2.3, false);
  if (ptsWiped.length >= 2) {
    drawPoly(ctxB, ptsWiped, AMB, 0.95 * op, 2.6, false);
    drawArc(ctxB, cx, cy, r2 + 40 * z, CVR_BLOWOUT_ANG - 0.32, Math.min(headAng, CVR_BLOWOUT_ANG + 0.55), AMB, 0.85 * op, 2.2);
  }

  // Write head radial needle
  drawLine(ctxA, cx, cy, cx + (r2 + 42 * z) * Math.cos(headAng), cy + (r2 + 42 * z) * Math.sin(headAng), HOT, 0.92 * op, 1.8);
  drawDot(ctxA, cx + r2 * Math.cos(headAng), cy + r2 * Math.sin(headAng), 6, HOT, op);
  drawDot(ctxA, cx, cy, 4.5, HOT, op);

  // Subtle dashed outer dial representing 25-hr reference circumference
  const r25Op = ss(seg(t, T.cvrPull0 + 0.4, T.cvrPull1)) * op;
  if (r25Op > 0.01) {
    ctxA.setLineDash([8, 10]);
    drawCircle(ctxA, cx, cy, r25Ref, UI, 0.42 * r25Op, 1.4);
    ctxA.setLineDash([]);
    drawText(ctxA, '25 HR OUTER REFERENCE RING', 16, 'JBM', UI, 0.72 * r25Op, cx, cy - r25Ref - 16, 'center');
  }

  drawText(ctxB, '2 HR LOOP', 19, 'JBM', AMB, 0.96 * op, cx, cy + 48 * z, 'center', 'normal', 500);
  drawText(ctxB, 'OVERWRITTEN', 17, 'JBM', AMB, 0.94 * op, cx, cy + 72 * z, 'center', 'normal', 500);
  drawText(ctxA, '14 CFR 121.359', 15, 'JBM', UI, 0.72 * op, cx, cy + 98 * z, 'center');

  // Exact proportional 1:12.5 linear capacity bar revealed during pull-back!
  if (r25Op > 0.01) {
    const [bL, bY] = worldToScreen(cam, -600, 290);
    const [bR] = worldToScreen(cam, 600, 290); // 1200 world units = 25 hr exact
    const b2R = lerp(bL, bR, CVR_LOOP_HR / CVR_NTSB_HR); // exact 96/1200 = 1/12.5!
    const bh = 26 * z;
    // 25 HR NTSB Demand bar
    drawRect(ctxA, bL, bY, bR - bL, bh, TR, 0.90 * r25Op, 2.2);
    // 2 HR Installed CVR bar (exact 2/25 fraction)
    drawRect(ctxB, bL, bY - 46 * z, b2R - bL, bh, AMB, 0.95 * r25Op, 2.4);
    drawText(ctxB, '2 HR', 19, 'JBM', AMB, 0.94 * r25Op, b2R + 14, bY - 46 * z + 19 * z, 'left', 'normal', 500);
    drawText(ctxA, `25 HR NTSB DEMAND (${CVR_RATIO.toFixed(1)}×)`, 22, 'JBM', UI, 0.94 * r25Op, bL, bY + bh + 34, 'left', 'normal', 500);
    drawText(ctxA, 'A-18-30 / A-24-9 · 22+ CASES', 17, 'JBM', UI, 0.76 * r25Op, bR, bY + bh + 34, 'right');
  }

  drawText(ctxA, 'CASE 04 · FLIGHT 1282 (NTSB AIR-25-04)', 17, 'JBM', UI, 0.76 * op, 62, 134, 'left');
}

// ------------------------------------------------------------------ V6: Dali 4-Mic Mono VDR & Phone Open Circuit
function drawV6VDR(ctxA, ctxB, cam, t) {
  if (t < T.vdrCut || t >= T.matrixCut) return;
  const op = ss(seg(t, T.vdrCut, T.vdrCut + 0.25));
  const z = cam[2];

  const [xL] = worldToScreen(cam, -520, 0);
  const [xR] = worldToScreen(cam, 460, 0);
  const micLabels = ['MIC 1 · HELM + PORT', 'MIC 2 · STBD + CHART', 'MIC 3 · BRIDGE WINGS', 'MIC 4 · VHF RADIO'];

  // 4 separate microphone tracks collapsing visually into one clipped mono bus
  const collapse = ss(seg(t, T.monoSum, T.monoSum + 1.6));
  const topClipFade = sy => ss(seg(sy, 160, 230));
  for (let ch = 0; ch < 4; ch++) {
    const wy = -295 + ch * 84;
    const wyCol = lerp(wy, 95, collapse * 0.16);
    const [, sy] = worldToScreen(cam, 0, wyCol);
    if (sy < 130 || sy > 1160) continue;
    const cf = topClipFade(sy);

    drawLine(ctxA, xL, sy, xR, sy, UI, 0.30 * op * cf, 1.0);
    const pts = [];
    for (let i = 0; i <= 180; i++) {
      const u = i / 180;
      pts.push([lerp(xL, xR, u), sy - vdrMic(ch, u, t) * 32 * z]);
    }
    drawSlopeBeam(ctxA, pts, TR, (0.88 - 0.34 * collapse) * op * cf, 2.0);
    drawText(ctxA, micLabels[ch], 15, 'JBM', UI, (0.78 - 0.24 * collapse) * op * cf, xL, sy - 24 * z, 'left');

    // Summing bus drop lines
    drawLine(ctxB, xR + 12, sy, xR + 58, sy, AMB, (0.35 + 0.5 * collapse) * op * cf, 1.5);
  }

  // Vertical summing bus line into MONO Σ
  const [, syTopRaw] = worldToScreen(cam, 0, -295);
  const syTop = Math.max(185, syTopRaw);
  const [, syMono] = worldToScreen(cam, 0, 105);
  drawLine(ctxB, xR + 58, syTop, xR + 58, syMono, AMB, 0.85 * op, 2.0);
  drawLine(ctxB, xR + 58, syMono, xR + 12, syMono, AMB, 0.90 * op, 2.2);
  drawArrowHead(ctxB, xR + 10, syMono, Math.PI, 12, AMB, 0.90 * op);

  // Exact mathematical sum trace: s_mono(t) = Σ m_i(t) + n_alarm(t)
  if (syMono > 165 && syMono < 1140) {
    drawLine(ctxB, xL, syMono, xR, syMono, AMB, 0.45 * op, 1.2);
    const monoPts = [];
    for (let i = 0; i <= 220; i++) {
      const u = i / 220;
      monoPts.push([lerp(xL, xR, u), syMono - vdrMonoSum(u, t) * 58 * z]);
    }
    drawSlopeBeam(ctxB, monoPts, AMB, 0.98 * op, 2.8);
    drawText(ctxB, 'MONO Σ · VOICES BURIED', 23, 'JBM', AMB, 0.96 * op, xL, syMono - 56 * z, 'left', 'normal', 500);
    drawText(ctxA, 'JRC JCY-1900 VDR', 16, 'JBM', UI, 0.72 * op, xR, syMono - 56 * z, 'right');
  }

  // Vertical tilt exposes open, unrecorded ENGINE-ROOM PHONE circuit!
  const phOp = op * ss(seg(t, T.phoneTilt0 - 0.1, T.phoneTilt0 + 0.85));
  const [, syPh] = worldToScreen(cam, 0, 465);
  if (phOp > 0.01 && syPh > 120 && syPh < 1050) {
    const gapL = lerp(xL, xR, 0.44);
    const gapR = lerp(xL, xR, 0.62);
    drawLine(ctxA, xL, syPh, gapL, syPh, TR, 0.85 * phOp, 2.6);
    drawLine(ctxA, gapR, syPh, xR, syPh, UI, 0.45 * phOp, 2.2);
    drawDot(ctxB, gapL, syPh, 6.5, AMB, phOp);
    drawDot(ctxB, gapR, syPh, 6.5, AMB, phOp);
    drawDashed(ctxB, gapL + 8, syPh, gapR - 8, syPh, 8, 9, AMB, 0.88 * phOp, 2.0);
    drawLine(ctxB, (gapL + gapR) * 0.5 - 12, syPh - 18, (gapL + gapR) * 0.5 + 12, syPh + 18, AMB, 0.95 * phOp, 2.4);
    drawLine(ctxB, (gapL + gapR) * 0.5 - 12, syPh + 18, (gapL + gapR) * 0.5 + 12, syPh - 18, AMB, 0.95 * phOp, 2.4);

    drawText(ctxA, 'BRIDGE HANDSET', 17, 'JBM', UI, 0.84 * phOp, xL, syPh - 24, 'left');
    drawText(ctxA, 'VDR INPUT = 0', 17, 'JBM', UI, 0.76 * phOp, xR, syPh - 24, 'right');
    drawText(ctxB, 'ENGINE-ROOM PHONE: UNRECORDED', 27, 'JBM', AMB, 0.98 * phOp, (xL + xR) * 0.5, syPh + 66, 'center', 'normal', 500);
  }

  drawText(ctxA, 'CASE 02 · MV DALI VDR (NTSB MIR-25-40)', 17, 'JBM', UI, 0.76 * op, 62, 134, 'left');
}

// ------------------------------------------------------------------ V7: 4-Case Broken Feedback Matrix (Closing)
function drawV7Matrix(ctxA, ctxB, cam, t, title2Glyphs) {
  if (t < T.matrixCut) return;
  const op = ss(seg(t, T.matrixCut, T.matrixCut + 0.55));
  const z = cam[2];

  // Closing beam-traced title at top-left/center above matrix
  drawBeamTitle(ctxA, title2Glyphs, t, T.title2Write0, T.title2Write1, { uiOp: 0.96 });

  const quads = [
    { cx: -410, cy: -55,  title: '01 · TITAN',       verdict: 'POST-80 SHIFT MISSED',       kind: 'titan' },
    { cx:  410, cy: -55,  title: '02 · MV DALI',     verdict: '48 s LOST · MONO VDR',       kind: 'dali' },
    { cx: -410, cy: 235,  title: '03 · BAYESIAN',    verdict: 'NO ALERT · 0 LIFERAFTS',     kind: 'bayes' },
    { cx:  410, cy: 235,  title: '04 · FLIGHT 1282', verdict: '2 HR CVR vs 25 HR',          kind: 'cvr' },
  ];

  const pw = 740 * z, ph = 240 * z;
  for (const q of quads) {
    const [sx, sy] = worldToScreen(cam, q.cx, q.cy);
    const x0 = sx - pw * 0.5, y0 = sy - ph * 0.5;
    drawRect(ctxA, x0, y0, pw, ph, UI, 0.34 * op, 1.4);
    drawText(ctxA, q.title, 20, 'JBM', UI, 0.92 * op, x0 + 24, y0 + 36, 'left', 'normal', 500);
    drawText(ctxB, q.verdict, 21, 'JBM', AMB, 0.96 * op, x0 + pw - 24, y0 + 36, 'right', 'normal', 500);

    // Live mini-trace derived from the EXACT same mathematical functions!
    const tx0 = x0 + 32, tx1 = x0 + pw - 32;
    const tyBase = y0 + ph - 42;
    const tH = ph - 102;
    drawLine(ctxA, tx0, tyBase, tx1, tyBase, UI, 0.28 * op, 1.0);

    if (q.kind === 'titan') {
      const ds = sampleAdaptive(0, 0.95, 110);
      const pts = ds.map(d => [lerp(tx0, tx1, d / 0.95), tyBase - clamp(strainPost(d) / 1.9, 0, 1) * tH]);
      drawSlopeBeam(ctxA, pts, TR, 0.92 * op, 2.2);
      drawDashed(ctxB, tx0, tyBase - tH * 0.04, tx1, tyBase - tH * 0.24, 7, 7, AMB, 0.85 * op, 1.6);
    } else if (q.kind === 'dali') {
      const pa = [], pm = [];
      for (let i = 0; i <= 110; i++) {
        const s = lerp(-4, 65, i / 110);
        pa.push([lerp(tx0, tx1, i / 110), tyBase - (busVoltage(s, true) / BUS_V_NOM) * tH * 0.85]);
        pm.push([lerp(tx0, tx1, i / 110), tyBase - (busVoltage(s, false) / BUS_V_NOM) * tH * 0.85]);
      }
      drawSlopeBeam(ctxA, pa, TR, 0.55 * op, 1.6);
      drawSlopeBeam(ctxB, pm, AMB, 0.94 * op, 2.3);
    } else if (q.kind === 'bayes') {
      const pwPts = [];
      for (let i = 0; i <= 110; i++) {
        const m = (i / 110) * 14;
        pwPts.push([lerp(tx0, tx1, i / 110), tyBase - clamp(downburstWind(m) / 76, 0, 1) * tH]);
      }
      const cyCliff = tyBase - (GUST_CLIFF_KT / 76) * tH;
      drawDashed(ctxB, tx0, cyCliff, tx1, cyCliff, 7, 7, AMB, 0.82 * op, 1.5);
      drawSlopeBeam(ctxA, pwPts, TR, 0.92 * op, 2.3);
    } else if (q.kind === 'cvr') {
      // Exact 1:12.5 proportional horizontal bars
      const bw = tx1 - tx0;
      const by = tyBase - tH * 0.52;
      drawRect(ctxA, tx0, by + 20, bw, 22, TR, 0.90 * op, 2.0);
      drawRect(ctxB, tx0, by - 22, bw * (CVR_LOOP_HR / CVR_NTSB_HR), 22, AMB, 0.96 * op, 2.2);
      drawText(ctxB, '2 HR', 15, 'JBM', AMB, 0.92 * op, tx0 + bw * (CVR_LOOP_HR / CVR_NTSB_HR) + 12, by - 5, 'left');
      drawText(ctxA, '25 HR DEMAND (12.5×)', 15, 'JBM', UI, 0.82 * op, tx0 + bw, by + 62, 'right');
    }
  }
}

// ------------------------------------------------------------------ Screen-Fixed HUD & Subtitles
function drawHUD(ctxA, cam, t, view) {
  const hudOp = ss(seg(t, 0.8, 1.6));
  if (hudOp <= 0.01) return;

  const isStopped = (t >= T.stop1 && t < T.daliCut)
    || (t >= T.daliStop && t < T.bridgePan0)
    || (t >= T.sil1A && t < T.cvrCut)
    || (t >= T.sil2A && t < T.matrixCut);

  let lines = [];
  if (view === 'V1') {
    lines = [
      `CASE  = INTRO`,
      `H(s)  = ${t < T.loopBreak ? '1.000' : '0.000'}`,
      `MODE  = ${t < T.loopBreak ? 'CLOSED' : 'OPEN'}`,
    ];
  } else if (view === 'V2') {
    const dNow = t < T.dive80 ? clamp((t - T.titanSweep0) / 2.6) : 0.0;
    const eNow = t < T.dive80 ? strainPre(dNow) : strainPost(dNow);
    lines = [
      `CASE  = TITAN`,
      `d/d₀  = ${dNow.toFixed(3)}`,
      `ε(d)  = +${eNow.toFixed(3)}`,
      `Δε₀   = +${(t >= T.dive80 ? EPS0 : 0).toFixed(3)}`,
    ];
  } else if (view === 'V3') {
    const sNow = t < T.breakerRun0 ? -6 : lerp(-6, 65, clamp((t - T.breakerRun0) / 5.4));
    lines = [
      `CASE  = DALI`,
      `t_BUS = ${sNow.toFixed(1)} s`,
      `MAN   = 58.0 s`,
      `Δt    = 48.0 s`,
    ];
  } else if (view === 'V4') {
    const mNow = clamp((t - T.windRun0) / 4.7) * 14;
    const wNow = downburstWind(mNow);
    lines = [
      `CASE  = BAYES`,
      `GUST  = ${wNow.toFixed(1)} kt`,
      `CLIFF = ${GUST_CLIFF_KT.toFixed(1)} kt`,
      `RAFTS = 0`,
    ];
  } else if (view === 'V5') {
    lines = [
      `CASE  = AS1282`,
      `CVR   = 2.0 hr`,
      `NTSB  = 25.0 hr`,
      `RATIO = 12.5×`,
    ];
  } else if (view === 'V6') {
    const mv = vdrMonoSum(0.5, t);
    lines = [
      `CASE  = DALI`,
      `VDR   = MONO Σ`,
      `OUT   = ${mv >= 0 ? '+' : '−'}${Math.abs(mv).toFixed(2)} V`,
      `PHONE = NONE`,
    ];
  } else {
    lines = [
      `CASES = 4`,
      `WARN  = BROKEN`,
      `REC   = BROKEN`,
      `LOOP  = H(s)=0`,
    ];
  }

  for (let i = 0; i < lines.length; i++) {
    drawText(ctxA, lines[i], 20, 'JBM', UI, 0.85 * hudOp, 1500, 54 + 27 * i);
  }
  const sc = scaleReadout(cam, view);
  const knobLine = `${sc.x}   ${sc.y}   ${isStopped ? 'STOP' : 'RUN'}`;
  drawText(ctxA, knobLine, 18, 'JBM', UI, 0.66 * hudOp, 1500, 54 + 27 * 4 + 8);
  for (const st of [T.stop1, T.daliStop, T.sil1A, T.sil2A]) {
    const fl = flash(t, st, 0.55);
    if (fl > 0) drawText(ctxA, knobLine, 18, 'JBM', HOT, 0.85 * fl, 1500, 54 + 27 * 4 + 8);
  }

  // Quiet bottom-right source credit (kept cleanly clear of bottom-left subtitles)
  drawText(
    ctxA,
    'ILLUSTRATIVE MODEL · NTSB MIR-25-36/40 · AIR-25-04 · UK MAIB 22/2026',
    14, 'JBM', UI, 0.48 * hudOp, 1860, 1044, 'right',
  );
}

function drawSubtitles(ctxB, ctxSub, t, noSub) {
  if (noSub) return;
  for (const q of SUBS) {
    if (t < q.t0 || t >= q.t1) continue;
    const a = ss(seg(t, q.t0, q.t0 + 0.14)) * (1 - ss(seg(t, q.t1 - 0.14, q.t1)));
    if (a <= 0.01) continue;
    ctxSub.font = `italic 400 28px "STIX"`;
    const wpx = ctxSub.measureText(q.text).width;

    // Soft dark scrim onto chB Blue channel so traces never run through words
    for (const [pad, op] of [[68, 0.28], [38, 0.30], [14, 0.30]]) {
      ctxB.fillStyle = SCRIM;
      ctxB.globalAlpha = clamp(op * a);
      ctxB.fillRect(102 - pad * 0.4, 962 - pad * 0.35, 62 + wpx + pad * 1.4, 72 + pad * 0.6);
    }

    ctxSub.strokeStyle = '#8DFFB0';
    ctxSub.globalAlpha = clamp(0.55 * a);
    ctxSub.lineWidth = 2.0;
    ctxSub.beginPath();
    ctxSub.moveTo(118, 974);
    ctxSub.lineTo(118, 1030);
    ctxSub.stroke();

    ctxSub.fillStyle = '#8DFFB0';
    ctxSub.globalAlpha = clamp(0.92 * a);
    ctxSub.textBaseline = 'alphabetic';
    ctxSub.textAlign = 'left';
    ctxSub.fillText(q.text, 140, 1014);
  }
}

// ------------------------------------------------------------------ Master Scene Factory + TEXTS Contract
export function createScene(glyphData) {
  const title1Glyphs = buildBeamTitle(
    glyphData,
    [{ s: 'The Broken ', it: false }, { s: 'Feedback Loop', it: true }],
    62, 148, 224,
  );
  // Assign contiguous morph targets on Titan's calibrated depth axis
  for (let i = 0; i < title1Glyphs.length; i++) {
    title1Glyphs[i].axisStart = [GX0 + (i / title1Glyphs.length) * DX_SCALE, GY0];
    title1Glyphs[i].axisEnd = [GX0 + ((i + 1) / title1Glyphs.length) * DX_SCALE, GY0];
  }

  const title2Glyphs = buildBeamTitle(
    glyphData,
    [{ s: 'How do engineers ', it: false }, { s: 'break this cycle?', it: true }],
    56, 150, 212,
  );

  const measCv = document.createElement('canvas');
  const measCtx = measCv.getContext('2d');

  function renderScene(ctxA, ctxB, ctxSub, t, noSub) {
    ctxA.clearRect(0, 0, 1920, 1080);
    ctxB.clearRect(0, 0, 1920, 1080);
    ctxSub.clearRect(0, 0, 1920, 1080);
    ctxA.globalCompositeOperation = 'lighter';
    ctxB.globalCompositeOperation = 'lighter';

    const cam = cameraAt(t);
    const view = activeView(t);
    drawGraticule(ctxA, cam, 0.80);
    drawFormula(ctxA, ctxB, t, glyphData, view);
    drawV1Loop(ctxA, ctxB, cam, t, title1Glyphs);
    drawV2Titan(ctxA, ctxB, cam, t);
    drawV3Dali(ctxA, ctxB, cam, t);
    drawV4Bayesian(ctxA, ctxB, cam, t);
    drawV5CVR(ctxA, ctxB, cam, t);
    drawV6VDR(ctxA, ctxB, cam, t);
    drawV7Matrix(ctxA, ctxB, cam, t, title2Glyphs);
    drawHUD(ctxA, cam, t, view);
    drawSubtitles(ctxB, ctxSub, t, noSub);
  }

  function getTexts(t) {
    const out = [];
    const cam = cameraAt(t);

    if (t >= T.titleWrite0 && t < T.morph0) {
      out.push({ id: 'title1', text: 'The Broken Feedback Loop', ...measureTextBox(measCtx, 'The Broken Feedback Loop', 62, 'STIX', 148, 224) });
    }
    if (t >= T.loopBreak && t < T.morph0) {
      out.push({ id: 'loopBreak', text: 'H(s) = 0', ...measureTextBox(measCtx, 'H(s) = 0', 22, 'JBM', 940, 745, 'center', 'normal', 500) });
    }
    if (t >= T.dive80 && t < T.diveZoom0 + 0.4) {
      out.push({ id: 'dive80', text: 'DIVE 80', ...measureTextBox(measCtx, 'DIVE 80', 22, 'JBM', 960, 186, 'left', 'normal', 500) });
    }
    if (t >= T.flawedFit && t < T.daliCut) {
      out.push({ id: 'flawedFit', text: 'FLAWED LINEAR FIT', ...measureTextBox(measCtx, 'FLAWED LINEAR FIT', 21, 'JBM', 1220, 620, 'left', 'normal', 500) });
    }
    if (t >= T.cursors1 && t < T.daliCut) {
      out.push({ id: 'permShift', text: 'Δε₀ = +0.340 SHIFT', ...measureTextBox(measCtx, 'Δε₀ = +0.340 SHIFT', 28, 'JBM', 800, 520, 'left', 'normal', 500) });
    }
    if (t >= T.daliCut && t < T.bridgePan0) {
      out.push({ id: 'busAuto', text: 'AUTO · 10 s', ...measureTextBox(measCtx, 'AUTO · 10 s', 22, 'JBM', 520, 320, 'left', 'normal', 500) });
      out.push({ id: 'busMan', text: 'MANUAL · 58 s', ...measureTextBox(measCtx, 'MANUAL · 58 s', 22, 'JBM', 520, 560, 'left', 'normal', 500) });
    }
    if (t >= T.daliStop && t < T.bridgePan0) {
      out.push({ id: 'busDelta', text: 'Δt = 48.0 s LOST', ...measureTextBox(measCtx, 'Δt = 48.0 s LOST', 30, 'JBM', 960, 600, 'center', 'normal', 500) });
    }
    if (t >= T.alarmGap && t < T.bayesCut) {
      out.push({ id: 'bridgeAlarm', text: 'NO RAPID EVACUATION ALARM', ...measureTextBox(measCtx, 'NO RAPID EVACUATION ALARM', 26, 'JBM', 960, 410, 'center', 'normal', 500) });
    }
    if (t >= T.bayesCut && t < T.polarShift0) {
      out.push({ id: 'bayesForecast', text: 'FORECAST: NO DOWNBURST ALERT', ...measureTextBox(measCtx, 'FORECAST: NO DOWNBURST ALERT', 20, 'JBM', 540, 600) });
    }
    if (t >= 43.2 && t < T.polarShift0) {
      out.push({ id: 'bayesPeak', text: 'GUST 68.5 kt > 63 kt CLIFF', ...measureTextBox(measCtx, 'GUST 68.5 kt > 63 kt CLIFF', 22, 'JBM', 1200, 320, 'right', 'normal', 500) });
    }
    if (t >= T.polarShift1 && t < T.cvrCut) {
      out.push({ id: 'bayesRafts', text: 'AUTO-INFLATED LIFERAFTS = 0', ...measureTextBox(measCtx, 'AUTO-INFLATED LIFERAFTS = 0', 26, 'JBM', 960, 820, 'center', 'normal', 500) });
    }
    if (t >= T.cvrCut && t < T.vdrCut) {
      out.push({ id: 'cvrOver', text: '2 HR LOOP · OVERWRITTEN', ...measureTextBox(measCtx, '2 HR LOOP · OVERWRITTEN', 24, 'JBM', 960, 480, 'center', 'normal', 500) });
    }
    if (t >= 63.2 && t < T.vdrCut) {
      out.push({ id: 'cvrNtsb', text: '25 HR NTSB DEMAND (12.5×)', ...measureTextBox(measCtx, '25 HR NTSB DEMAND (12.5×)', 22, 'JBM', 420, 820, 'left', 'normal', 500) });
    }
    if (t >= T.vdrCut && t < T.phoneTilt0) {
      out.push({ id: 'vdrMono', text: 'MONO Σ · VOICES BURIED', ...measureTextBox(measCtx, 'MONO Σ · VOICES BURIED', 23, 'JBM', 450, 640, 'left', 'normal', 500) });
    }
    if (t >= T.phoneTilt1 - 0.5 && t < T.matrixCut) {
      out.push({ id: 'vdrPhone', text: 'ENGINE-ROOM PHONE: UNRECORDED', ...measureTextBox(measCtx, 'ENGINE-ROOM PHONE: UNRECORDED', 27, 'JBM', 960, 680, 'center', 'normal', 500) });
    }
    if (t >= T.title2Write0) {
      out.push({ id: 'title2', text: 'How do engineers break this cycle?', ...measureTextBox(measCtx, 'How do engineers break this cycle?', 56, 'STIX', 150, 212) });
    }
    if (t >= T.matrixCut + 0.2) {
      out.push({ id: 'q1', text: 'POST-80 SHIFT MISSED', ...measureTextBox(measCtx, 'POST-80 SHIFT MISSED', 21, 'JBM', 850, 400, 'right', 'normal', 500) });
      out.push({ id: 'q2', text: '48 s LOST · MONO VDR', ...measureTextBox(measCtx, '48 s LOST · MONO VDR', 21, 'JBM', 1650, 400, 'right', 'normal', 500) });
      out.push({ id: 'q3', text: 'NO ALERT · 0 LIFERAFTS', ...measureTextBox(measCtx, 'NO ALERT · 0 LIFERAFTS', 21, 'JBM', 850, 680, 'right', 'normal', 500) });
      out.push({ id: 'q4', text: '2 HR CVR vs 25 HR', ...measureTextBox(measCtx, '2 HR CVR vs 25 HR', 21, 'JBM', 1650, 680, 'right', 'normal', 500) });
    }
    if (t >= 0.8) {
      out.push({ id: 'sourceTag', text: 'ILLUSTRATIVE MODEL · NTSB MIR-25-36/40 · AIR-25-04 · UK MAIB 22/2026', ...measureTextBox(measCtx, 'ILLUSTRATIVE MODEL · NTSB MIR-25-36/40 · AIR-25-04 · UK MAIB 22/2026', 14, 'JBM', 1860, 1044, 'right'), pass: true });
    }
    return out;
  }

  return { renderScene, getTexts };
}
