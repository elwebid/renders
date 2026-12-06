// Multi-channel Canvas2D Oscilloscope Math renderer for Episode 4, Scene 5
import { clamp, seg, ss, eo, eio, lerp, hash } from '/core/lib.js';
import { T, DUR, SUBS } from './timeline.js';
import {
  K_LIN, EPS0, EPS0_CH, GX0, GY0, DX_SCALE, EY_SCALE,
  strainPre, strainPost, sampleAdaptive, findPeakInShallow, aeWave,
  graphToWorld, worldToScreen, cameraAt, majorStep, scaleReadout,
} from './signal.js';

const TR = 'rgb(255,0,0)';
const UI = 'rgb(0,255,0)';
const HOT = 'rgb(0,0,255)';
const AMB = 'rgb(255,0,0)';   // chB R
const RED = 'rgb(0,255,0)';   // chB G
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

function drawCircle(ctx, x, y, r, col, op, w) {
  if (op <= 0.005 || r <= 0.4) return;
  setStroke(ctx, col, op, w);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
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

function drawPoly(ctx, pts, col, op, w, closed = false) {
  if (op <= 0.005 || pts.length < 2) return;
  setStroke(ctx, col, op, w);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (closed) ctx.closePath();
  ctx.stroke();
}

// Draw variable-brightness polyline implementing authentic analogue beam speed dimming (batched into 12 levels for speed)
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
    if ((x0 < -40 && x1 < -40) || (x0 > 1960 && x1 > 1960)) continue;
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
  for (const [step, a, alphaBase] of [[g, 1.0, 0.095], [g / 5, clamp((g / 5 * z - 18) / 40), 0.055]]) {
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

// ------------------------------------------------------------------ Glyph Outlines & Text-into-Geometry
function buildTitleGlyphs(glyphData) {
  const str = 'Real-Time Monitoring';
  const px = 62;
  const startX = 148;
  const baseY = 212;
  const out = [];
  let cursorX = startX;
  let italic = false;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === 'M') italic = true;
    const face = italic ? glyphData.italic : glyphData.roman;
    const g = face.glyphs[ch];
    const scale = px / face.upm;
    const contours = g.contours.map(c =>
      c.map(([gx, gy]) => [cursorX + gx * scale, baseY - gy * scale])
    );
    if (contours.length > 0) {
      out.push({ ch, x: cursorX, w: g.adv * scale, contours });
    }
    cursorX += g.adv * scale;
  }
  // Assign each glyph a contiguous segment target on the depth world axis [GX0, GX0+DX_SCALE] at y = GY0
  for (let i = 0; i < out.length; i++) {
    const u0 = i / out.length;
    const u1 = (i + 1) / out.length;
    out[i].axisStart = [GX0 + u0 * DX_SCALE, GY0];
    out[i].axisEnd = [GX0 + u1 * DX_SCALE, GY0];
  }
  return out;
}

function drawTitleAndMorph(ctxA, cam, t, titleGlyphs) {
  const w0 = T.titleWrite0, w1 = T.titleWrite1;
  const m0 = T.morph0, m1 = T.morph1;
  if (t < w0 || t > m1 + 0.5) return;
  const n = titleGlyphs.length;
  for (let i = 0; i < n; i++) {
    const g = titleGlyphs[i];
    const ti = w0 + ((w1 - w0 - 0.35) * i) / Math.max(1, n - 1);
    const u = seg(t, ti, ti + 0.35);
    if (u <= 0) continue;
    const fillOp = 0.92 * ss(seg(t, ti + 0.18, ti + 0.42));
    const mi = m0 + ((m1 - m0 - 0.75) * i) / Math.max(1, n - 1);
    const a = t >= m0 ? eio(seg(t, mi, mi + 0.75)) : 0;

    if (a > 0) {
      // Morph from screen-anchored title coordinates straight onto the world depth axis
      const [ax0, ay0] = worldToScreen(cam, g.axisStart[0], g.axisStart[1]);
      const [ax1, ay1] = worldToScreen(cam, g.axisEnd[0], g.axisEnd[1]);
      const fadeEnd = 1 - ss(seg(t, m1, m1 + 0.35));
      for (const c of g.contours) {
        const morphed = c.map(([sx, sy], j) => {
          const frac = j / Math.max(1, c.length - 1);
          const tx = lerp(ax0, ax1, frac);
          const ty = lerp(ay0, ay1, frac);
          return [lerp(sx, tx, a), lerp(sy, ty, a)];
        });
        drawPoly(ctxA, morphed, TR, (0.35 + 0.65 * a) * fadeEnd, lerp(1.6, 2.2, a), false);
        if (a < 1) {
          drawPoly(ctxA, morphed, HOT, 0.72 * Math.sin(Math.PI * a), 1.4, false);
        }
      }
      continue;
    }

    // Beam tracing contours first, then fill + hot flash
    for (const c of g.contours) {
      if (u < 1) {
        const cnt = Math.max(2, Math.floor(c.length * eo(u)));
        const part = c.slice(0, cnt);
        drawPoly(ctxA, part, HOT, 0.95, 1.7, false);
        const head = part[part.length - 1];
        drawDot(ctxA, head[0], head[1], 3.2, HOT, 0.9);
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
      const fl = flash(t, ti + 0.25, 0.38);
      if (fl > 0) {
        ctxA.fillStyle = HOT;
        ctxA.globalAlpha = clamp(0.65 * fl);
        ctxA.fill('evenodd');
      }
    }
  }
}

function drawVectorFormula(ctxA, ctxB, t, glyphData) {
  if (t < T.formula0) return;
  const op = ss(seg(t, T.formula0, T.formula0 + 0.4)) * (1 - ss(seg(t, T.matchCut - 0.3, T.matchCut + 0.1)))
           + ss(seg(t, T.stop2 + 0.5, T.stop2 + 1.2));
  if (op <= 0.01) return;

  const mutated = t >= T.formulaMutate;
  // ε(d) = k·d   ->   ε(d) = ε0 + k·d + Δεnl(d)
  const parts = mutated
    ? [
        { s: 'ε', it: true, sc: 1.0, fl: 0 },
        { s: '(', it: false, sc: 1.0, fl: 0 },
        { s: 'd', it: true, sc: 1.0, fl: 0 },
        { s: ')', it: false, sc: 1.0, fl: 0 },
        { s: ' = ', it: false, sc: 1.0, fl: 0 },
        { s: 'ε', it: true, sc: 1.0, fl: T.formulaMutate, amb: true },
        { s: '0', it: false, sc: 0.68, dy: 9, fl: T.formulaMutate, amb: true },
        { s: ' + ', it: false, sc: 1.0, fl: T.formulaMutate },
        { s: 'k', it: true, sc: 1.0, fl: 0 },
        { s: '·', it: false, sc: 1.0, fl: 0 },
        { s: 'd', it: true, sc: 1.0, fl: 0 },
        { s: ' + ', it: false, sc: 1.0, fl: T.formulaMutate },
        { s: 'Δ', it: false, sc: 1.0, fl: T.formulaMutate, amb: true },
        { s: 'ε', it: true, sc: 1.0, fl: T.formulaMutate, amb: true },
        { s: 'nl', it: true, sc: 0.68, dy: 9, fl: T.formulaMutate, amb: true },
        { s: '(', it: false, sc: 1.0, fl: T.formulaMutate, amb: true },
        { s: 'd', it: true, sc: 1.0, fl: T.formulaMutate, amb: true },
        { s: ')', it: false, sc: 1.0, fl: T.formulaMutate, amb: true },
      ]
    : [
        { s: 'ε', it: true, sc: 1.0, fl: 0 },
        { s: '(', it: false, sc: 1.0, fl: 0 },
        { s: 'd', it: true, sc: 1.0, fl: 0 },
        { s: ')', it: false, sc: 1.0, fl: 0 },
        { s: ' = ', it: false, sc: 1.0, fl: 0 },
        { s: 'k', it: true, sc: 1.0, fl: 0 },
        { s: '·', it: false, sc: 1.0, fl: 0 },
        { s: 'd', it: true, sc: 1.0, fl: 0 },
      ];

  let cx = 62;
  const baseY = 82;
  const basePx = 42;
  let glyphIdx = 0;

  for (const p of parts) {
    for (const ch of p.s) {
      const face = p.it ? glyphData.italic : glyphData.roman;
      const g = face.glyphs[ch];
      const px = basePx * p.sc;
      const sc = px / face.upm;
      const yOff = p.dy || 0;
      const ti = T.formula0 + glyphIdx * 0.07;
      glyphIdx++;
      const appear = ss(seg(t, ti, ti + 0.18));
      if (appear <= 0) {
        cx += g.adv * sc;
        continue;
      }
      if (g.contours.length > 0) {
        const useAmb = p.amb && t >= T.pullShallow0;
        ctxA.fillStyle = UI;
        ctxA.globalAlpha = clamp((useAmb ? 0.25 : 0.92) * op * appear);
        ctxA.beginPath();
        for (const c of g.contours) {
          ctxA.moveTo(cx + c[0][0] * sc, baseY + yOff - c[0][1] * sc);
          for (let k = 1; k < c.length; k++) {
            ctxA.lineTo(cx + c[k][0] * sc, baseY + yOff - c[k][1] * sc);
          }
          ctxA.closePath();
        }
        ctxA.fill('evenodd');

        if (useAmb) {
          ctxB.fillStyle = AMB;
          ctxB.globalAlpha = clamp(0.88 * op * appear);
          ctxB.beginPath();
          for (const c of g.contours) {
            ctxB.moveTo(cx + c[0][0] * sc, baseY + yOff - c[0][1] * sc);
            for (let k = 1; k < c.length; k++) {
              ctxB.lineTo(cx + c[k][0] * sc, baseY + yOff - c[k][1] * sc);
            }
            ctxB.closePath();
          }
          ctxB.fill('evenodd');
        }

        const fl = Math.max(flash(t, ti, 0.3), p.fl ? flash(t, p.fl, 0.65) : 0);
        if (fl > 0) {
          ctxA.fillStyle = HOT;
          ctxA.globalAlpha = clamp(0.85 * fl * op);
          ctxA.fill('evenodd');
        }
      }
      cx += g.adv * sc;
    }
  }
}

// ------------------------------------------------------------------ View 1: RTM System Schematic (0..15.2 s)
function drawView1RTM(ctxA, ctxB, cam, t) {
  const vis = (1 - ss(seg(t, 13.5, 15.2)));
  if (vis <= 0.01) return;

  const [cx, cy] = worldToScreen(cam, 0, -90);
  const z = cam[2];

  // 5 concentric carbon-fiber hull plies
  for (let p = 0; p < 5; p++) {
    const r = (130 + p * 11) * z;
    const isOuter = p === 0 || p === 4;
    drawCircle(ctxA, cx, cy, r, TR, (isOuter ? 0.85 : 0.45) * vis, isOuter ? 2.4 : 1.5);
  }
  // Rotational calibration reticle
  drawCircle(ctxA, cx, cy, 102 * z, UI, 0.25 * vis, 1.2);
  for (let k = 0; k < 4; k++) {
    const ang = k * Math.PI * 0.5;
    const r0 = 122 * z, r1 = 188 * z;
    const sx = cx + r0 * Math.cos(ang), sy = cy + r0 * Math.sin(ang);
    const ex = cx + r1 * Math.cos(ang), ey = cy + r1 * Math.sin(ang);
    drawLine(ctxA, sx, sy, ex, ey, UI, 0.45 * vis, 1.4);
    const nx = cx + 152 * z * Math.cos(ang), ny = cy + 152 * z * Math.sin(ang);
    drawDot(ctxA, nx, ny, 5.5, HOT, vis);
    drawDot(ctxA, nx, ny, 12, TR, 0.45 * vis);
    const lx = cx + 210 * z * Math.cos(ang), ly = cy + 210 * z * Math.sin(ang);
    const names = ['SG-2 STBD', 'SG-4 AFT', 'SG-1 PORT', 'SG-3 CROWN'];
    drawText(ctxA, names[k], 20, 'JBM', UI, 0.85 * vis, lx, ly + 7, k === 2 ? 'right' : (k === 0 ? 'left' : 'center'));
  }

  // Acoustic emission transducers & radiating fiber-snap wave arcs
  const pingTimes = [5.10, 6.80, 7.45, 8.15, 12.20];
  for (let i = 0; i < pingTimes.length; i++) {
    const tp = pingTimes[i];
    if (t < tp || t > tp + 2.4) continue;
    const age = t - tp;
    const srcAng = i % 2 === 0 ? -0.75 : 2.35;
    const px = cx + 152 * z * Math.cos(srcAng), py = cy + 152 * z * Math.sin(srcAng);
    const ringR = age * 145 * z;
    const ringOp = clamp(1 - age / 2.2) * vis;
    drawCircle(ctxA, px, py, ringR, TR, 0.78 * ringOp, 2.2);
    if (age < 0.35) {
      drawDot(ctxA, px, py, 7 * (1 - age / 0.35), HOT, vis);
    }
    drawCircle(ctxB, px, py, ringR * 0.65, AMB, 0.38 * ringOp, 1.5);
  }

  // Lower acoustic emission trace strip with sub-frame afterglow
  const stripY = worldToScreen(cam, 0, 175)[1];
  const sx0 = worldToScreen(cam, -540, 175)[0];
  const sx1 = worldToScreen(cam, 540, 175)[0];
  if (stripY < 960) {
    drawLine(ctxA, sx0, stripY, sx1, stripY, UI, 0.35 * vis, 1.2);
    // Amber promised early-warning threshold cursors
    const threshOp = ss(seg(t, 6.2, 6.8)) * vis;
    if (threshOp > 0.01) {
      const ty = stripY - 62 * z;
      drawDashed(ctxB, sx0, ty, sx1, ty, 10, 8, AMB, 0.82 * threshOp, 1.6);
      drawText(ctxB, 'PROMISED EARLY-WARNING THRESHOLD', 20, 'JBM', AMB, 0.85 * threshOp, Math.min(1860, sx1), ty - 10, 'right');
    }

    const drawAcTrace = (tt, col, op, w) => {
      const pts = [];
      const steps = 220;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const px = lerp(sx0, sx1, u);
        let sig = 0.06 * Math.sin(u * 42 + tt * 5.0);
        for (const tp of pingTimes) {
          const tau = tt - tp - (1 - u) * 0.85;
          if (tau > 0 && tau < 0.65) sig += aeWave(tau, 0.88, 28.0);
        }
        pts.push([px, stripY - sig * 85 * z]);
      }
      drawSlopeBeam(ctxA, pts, col, op * vis, w);
    };
    for (let g = 7; g >= 1; g--) {
      drawAcTrace(t - g * 0.010, TR, 0.22 * Math.pow(1 - g / 8, 2.2), 1.4);
    }
    drawAcTrace(t, TR, 0.95, 2.6);
    // Bright write head dot
    const headVal = pingTimes.reduce((acc, tp) => {
      const tau = t - tp;
      return acc + (tau > 0 && tau < 0.5 ? aeWave(tau, 0.88, 28.0) : 0);
    }, 0.06 * Math.sin(42 + t * 5.0));
    const hy = stripY - headVal * 85 * z;
    drawDot(ctxA, sx1, hy, 5.5, HOT, vis);
    drawDot(ctxA, sx1, hy, 13, TR, 0.45 * vis);
    drawText(ctxA, 'ACOUSTIC EMISSION CHANNEL (AE-1)', 19, 'JBM', UI, 0.78 * vis, sx0, stripY - 92 * z, 'left');
  }
}

// ------------------------------------------------------------------ View 2: Strain vs Depth Curve World (17.7..52.75 s)
function drawStrainGraph(ctxA, ctxB, cam, t) {
  if (t < T.morph1 - 0.4 || t >= T.matchCut) return;

  const gOp = ss(seg(t, T.morph1 - 0.3, T.morph1 + 0.25)) * (1 - ss(seg(t, T.matchCut - 0.2, T.matchCut)));
  if (gOp <= 0.01) return;

  drawAxes(ctxA, cam, gOp);

  const [xMaxS, y0S] = worldToScreen(cam, GX0 + DX_SCALE, GY0);
  const [x0S, yMaxS] = worldToScreen(cam, GX0, GY0 - 1.8 * EY_SCALE);
  if (xMaxS > 120 && xMaxS < 1890 && y0S < 890) {
    drawText(ctxA, 'DEPTH RATIO  d/d₀', 20, 'JBM', UI, 0.72 * gOp, Math.min(1840, xMaxS), y0S + 32, 'right');
  }
  if (x0S > 170 && x0S < 1700 && yMaxS > 60 && yMaxS < 860) {
    drawText(ctxA, 'STRAIN  ε/ε_ref', 20, 'JBM', UI, 0.72 * gOp, x0S - 18, Math.max(150, yMaxS), 'right');
  }

  // Shallow depth bracket (B08)
  const shOp = ss(seg(t, T.pullShallow0 + 0.6, T.pullShallow1)) * gOp;
  if (shOp > 0.01) {
    const [shL] = worldToScreen(cam, GX0 + 0.02 * DX_SCALE, GY0);
    const [shR] = worldToScreen(cam, GX0 + 0.35 * DX_SCALE, GY0);
    const [, shT] = worldToScreen(cam, GX0, GY0 - 1.65 * EY_SCALE);
    const [, shB] = worldToScreen(cam, GX0, GY0 + 0.08 * EY_SCALE);
    drawDashed(ctxB, shR, Math.max(120, shT), shR, Math.min(890, shB), 8, 8, AMB, 0.65 * shOp, 1.5);
    drawLine(ctxB, shL, Math.max(130, shT), shR, Math.max(130, shT), AMB, 0.72 * shOp, 1.8);
    drawText(ctxB, 'SHALLOW DEPTH ZONE (d/d₀ < 0.35)', 21, 'JBM', AMB, 0.90 * shOp, (shL + shR) * 0.5, Math.max(118, shT - 12), 'center');
  }

  // 1. Pre-Dive 80 Smooth Linear Curve
  if (t >= T.preSweep0) {
    const sweepU = clamp((t - T.preSweep0) / 3.8);
    const preOp = t >= T.postShiftDraw ? 0.52 : 0.94;
    const prePts = [];
    for (let i = 0; i <= 140; i++) {
      const d = (i / 140) * sweepU;
      const [wx, wy] = graphToWorld(d, strainPre(d, 78));
      prePts.push(worldToScreen(cam, wx, wy));
    }
    drawSlopeBeam(ctxA, prePts, TR, preOp * gOp, 2.8);

    if (t >= T.preStack0) {
      const stacks = Math.min(7, Math.floor((t - T.preStack0) / 0.7) + 1);
      for (let k = 0; k < stacks; k++) {
        const pts = [];
        for (let i = 0; i <= 90; i++) {
          const d = i / 90;
          const [wx, wy] = graphToWorld(d, strainPre(d, 70 + k));
          pts.push(worldToScreen(cam, wx, wy));
        }
        drawSlopeBeam(ctxA, pts, TR, 0.25 * gOp, 1.4);
      }
    }

    if (sweepU < 1.0) {
      const [hx, hy] = prePts[prePts.length - 1];
      drawDot(ctxA, hx, hy, 5.5, HOT, gOp);
      drawDot(ctxA, hx, hy, 14, TR, 0.5 * gOp);
      for (let g = 6; g >= 1; g--) {
        const uG = clamp(sweepU - g * 0.012);
        const [gx, gy] = graphToWorld(uG, strainPre(uG, 78));
        const [gsx, gsy] = worldToScreen(cam, gx, gy);
        drawDot(ctxA, gsx, gsy, 3.2, TR, 0.25 * (1 - g / 7));
      }
    }
  }

  // 2. Vertical Red Dive 80 Line (B06)
  if (t >= T.dive80Bang) {
    const bangAge = t - T.dive80Bang;
    const d80XWorld = GX0 + 0.48 * DX_SCALE;
    const [rx] = worldToScreen(cam, d80XWorld, GY0);
    const [, ryC] = worldToScreen(cam, d80XWorld, GY0 - strainPre(0.48, 78) * EY_SCALE);
    const lineOp = (1 - ss(seg(t, T.diveZoom0, T.diveZoom0 + 0.9))) * gOp;
    if (lineOp > 0.01 && rx > -40 && rx < 1960) {
      const grow = eo(seg(t, T.dive80Bang, T.dive80Bang + 0.28));
      const yTop = lerp(ryC, 60, grow);
      const yBot = lerp(ryC, 910, grow);
      drawLine(ctxB, rx, yTop, rx, yBot, RED, 0.98 * lineOp, 3.2);
      if (bangAge < 0.7) {
        const fl = 1 - bangAge / 0.7;
        drawLine(ctxA, rx, yTop, rx, yBot, HOT, 0.9 * fl, 2.2);
        drawDot(ctxA, rx, ryC, 22 * fl + 4, HOT, fl);
        drawCircle(ctxB, rx, ryC, 12 + bangAge * 240, RED, 0.85 * fl, 2.5);
      }
      drawText(ctxB, 'DIVE 80 · LOUD BANG', 22, 'JBM', RED, 0.95 * lineOp, rx + 14, 186, 'left', 'normal', 500);
    }
  }

  // 3. Post-Dive 80 Shifted & Non-Linear Spiking Curve
  if (t >= T.postShiftDraw) {
    const postU = t < T.spikeSweep0
      ? ss(seg(t, T.postShiftDraw, T.postShiftDraw + 2.2)) * 0.14
      : clamp(0.14 + 0.86 * ss(seg(t, T.spikeSweep0, T.spikeSweep1)));
    const ds = sampleAdaptive(0, postU, 0, 260);
    const postPts = [];
    for (const d of ds) {
      const [wx, wy] = graphToWorld(d, strainPost(d, 0));
      postPts.push(worldToScreen(cam, wx, wy));
    }
    drawSlopeBeam(ctxA, postPts, TR, 0.92 * gOp, 2.8);
    if (t >= T.spikeSweep0) {
      setStroke(ctxB, AMB, 0.85 * gOp, 2.6);
      ctxB.beginPath();
      let hasAmb = false;
      for (let i = 0; i < ds.length - 1; i++) {
        const dMid = 0.5 * (ds[i] + ds[i + 1]);
        if (dMid >= 0.37) break;
        const exc = strainPost(dMid, 0) - (EPS0 + K_LIN * dMid);
        if (exc > 0.22) {
          ctxB.moveTo(postPts[i][0], postPts[i][1]);
          ctxB.lineTo(postPts[i + 1][0], postPts[i + 1][1]);
          hasAmb = true;
        }
      }
      if (hasAmb) ctxB.stroke();

      setStroke(ctxB, RED, 0.95 * gOp, 2.2);
      ctxB.beginPath();
      let hasRed = false;
      for (let i = 0; i < ds.length - 1; i++) {
        const dMid = 0.5 * (ds[i] + ds[i + 1]);
        if (dMid >= 0.37) break;
        const exc = strainPost(dMid, 0) - (EPS0 + K_LIN * dMid);
        if (exc > 0.42) {
          ctxB.moveTo(postPts[i][0], postPts[i][1]);
          ctxB.lineTo(postPts[i + 1][0], postPts[i + 1][1]);
          hasRed = true;
        }
      }
      if (hasRed) ctxB.stroke();
    }

    if (t >= T.spikeSweep0 && t < T.spikeSweep1 + 0.2 && postPts.length > 0) {
      const head = postPts[postPts.length - 1];
      drawDot(ctxA, head[0], head[1], 6, HOT, gOp);
      drawDot(ctxB, head[0], head[1], 14, RED, 0.65 * gOp);
    }
  }

  // 4. CH2 Amber Cursors measuring Permanent Baseline Shift (d=0)
  if (t >= T.cursors && t < T.pullShallow0 + 1.0) {
    const cOp = ss(seg(t, T.cursors, T.cursors + 0.45)) * (1 - ss(seg(t, T.pullShallow0, T.pullShallow0 + 0.9)));
    if (cOp > 0.01) {
      const [, y0] = worldToScreen(cam, GX0, GY0);
      const [, yShift] = worldToScreen(cam, GX0, GY0 - EPS0 * EY_SCALE);
      drawDashed(ctxB, 0, y0, 1920, y0, 10, 8, AMB, 0.80 * cOp, 1.7);
      drawLine(ctxB, 0, yShift, 1920, yShift, AMB, 0.94 * cOp, 1.9);

      const ax = 790;
      drawLine(ctxB, ax, yShift + 4, ax, y0 - 4, AMB, 0.94 * cOp, 2.2);
      drawLine(ctxB, ax, yShift + 4, ax - 8, yShift + 16, AMB, 0.94 * cOp, 2.2);
      drawLine(ctxB, ax, yShift + 4, ax + 8, yShift + 16, AMB, 0.94 * cOp, 2.2);
      drawLine(ctxB, ax, y0 - 4, ax - 8, y0 - 16, AMB, 0.94 * cOp, 2.2);
      drawLine(ctxB, ax, y0 - 4, ax + 8, y0 - 16, AMB, 0.94 * cOp, 2.2);

      const midY = (y0 + yShift) * 0.5;
      drawText(ctxB, `Δε₀ = +${EPS0.toFixed(3)}`, 30, 'JBM', AMB, 0.98 * cOp, ax + 20, midY - 22, 'left', 'normal', 500);
      drawText(ctxB, 'PERMANENT BASELINE SHIFT', 22, 'JBM', AMB, 0.92 * cOp, ax + 20, midY + 10);
      drawText(ctxB, `POST-80 ZERO: +${EPS0.toFixed(3)}`, 20, 'JBM', AMB, 0.85 * cOp, ax + 20, yShift - 14);
      drawText(ctxB, 'PRE-80 BASELINE: 0.000', 20, 'JBM', AMB, 0.78 * cOp, ax + 20, y0 + 28);
      const fl = flash(t, T.cursors, 0.55);
      if (fl > 0) {
        drawText(ctxA, `Δε₀ = +${EPS0.toFixed(3)}`, 30, 'JBM', HOT, 0.8 * fl, ax + 20, midY - 22, 'left', 'normal', 500);
      }
    }
  }

  // Shallow peak amber cursor (B08)
  if (t >= T.spikeSweep0 + 1.4 && t < T.matchCut) {
    const pk = findPeakInShallow(0);
    const pOp = ss(seg(t, T.spikeSweep0 + 1.4, T.spikeSweep0 + 1.9)) * (1 - ss(seg(t, T.matchCut - 0.2, T.matchCut)));
    const [px, py] = worldToScreen(cam, ...graphToWorld(pk.d, pk.eps));
    const [, pyExp] = worldToScreen(cam, ...graphToWorld(pk.d, strainPre(pk.d, 78)));
    drawLine(ctxB, px - 70, py, px + 360, py, AMB, 0.9 * pOp, 1.7);
    drawDashed(ctxB, px - 70, pyExp, px + 360, pyExp, 8, 8, AMB, 0.6 * pOp, 1.5);
    drawLine(ctxB, px, py + 4, px, pyExp - 4, AMB, 0.88 * pOp, 1.9);
    drawDot(ctxB, px, py, 6, RED, pOp);
    drawDot(ctxA, px, py, 3.5, HOT, pOp);
    drawText(ctxB, `SHALLOW SPIKE PEAK = +${pk.eps.toFixed(3)}`, 22, 'JBM', AMB, 0.95 * pOp, px + 18, py - 14, 'left', 'normal', 500);
    drawText(ctxB, `EXPECTED LINEAR    = +${strainPre(pk.d, 78).toFixed(3)}`, 19, 'JBM', AMB, 0.80 * pOp, px + 18, pyExp + 26, 'left');
  }
}

// ------------------------------------------------------------------ View 4: Left-to-Right Panoramic Dive Sequence (Dives 1-79 | Dive 80 | Dives 81-88)
const PAN_X0 = -480;
const PAN_W = 1200;
const PAN_D80 = 0.42;

function panoramicStrain(u) {
  if (u < PAN_D80) {
    // 5 clean predictable dive cycles returning strictly to 0.000
    const p = (u / PAN_D80) * 5.0;
    const f = p - Math.floor(p);
    return 0.86 * Math.pow(Math.sin(Math.PI * f), 1.15);
  }
  // 8 post-Dive 80 cycles (Dives 81..88): permanent +0.340 trough + violent shallow-descent non-linear spikes
  const p = ((u - PAN_D80) / (1.0 - PAN_D80)) * 8.0;
  const idx = Math.floor(p);
  const f = p - idx;
  const baseArch = (0.72 + idx * 0.028) * Math.pow(Math.sin(Math.PI * f), 1.05);
  const spike1 = 0.44 * Math.exp(-Math.pow((f - 0.16) / 0.048, 2));
  const spike2 = 0.36 * Math.exp(-Math.pow((f - 0.30) / 0.052, 2));
  const spike3 = 0.24 * Math.exp(-Math.pow((f - 0.82) / 0.055, 2));
  return EPS0 + baseArch + spike1 + spike2 + spike3;
}

function drawView4Panoramic(ctxA, ctxB, cam, t) {
  if (t < T.stop2) return;
  const gOp = ss(seg(t, T.stop2, T.stop2 + 0.5));
  if (gOp <= 0.01) return;

  drawAxes(ctxA, cam, gOp, PAN_X0, GY0);

  const [x0S, y0S] = worldToScreen(cam, PAN_X0, GY0);
  const [x1S] = worldToScreen(cam, PAN_X0 + PAN_W, GY0);
  const [, yMaxS] = worldToScreen(cam, PAN_X0, GY0 - 1.8 * EY_SCALE);
  const xD80 = lerp(x0S, x1S, PAN_D80);

  drawText(ctxA, 'STRAIN  ε/ε_ref', 20, 'JBM', UI, 0.72 * gOp, x0S - 18, Math.max(150, yMaxS), 'right');
  drawText(ctxA, 'DIVE SEQUENCE  (DIVES 1–88)', 20, 'JBM', UI, 0.76 * gOp, x1S, y0S + 34, 'right');

  // Pre-Dive 80 clean linear cycles (Dives 1..79, u in [0, PAN_D80])
  const prePts = [];
  for (let i = 0; i <= 220; i++) {
    const u = (i / 220) * (PAN_D80 - 0.002);
    const e = panoramicStrain(u);
    prePts.push(worldToScreen(cam, PAN_X0 + u * PAN_W, GY0 - e * EY_SCALE));
  }
  drawSlopeBeam(ctxA, prePts, TR, 0.90 * gOp, 2.5);
  drawText(ctxA, 'DIVES 1–79 · CLEAN LINEAR CYCLES', 20, 'JBM', UI, 0.84 * gOp, (x0S + xD80) * 0.5, y0S - 275 * cam[2], 'center');

  // Post-Dive 80 permanently shifted + spiking cycles (Dives 81..88, u in [PAN_D80, 0.99])
  const postPts = [];
  const postUs = [];
  const postEs = [];
  const steps = 420;
  for (let i = 0; i <= steps; i++) {
    const u = PAN_D80 + 0.002 + (i / steps) * (0.99 - PAN_D80);
    const e = panoramicStrain(u);
    postUs.push(u);
    postEs.push(e);
    postPts.push(worldToScreen(cam, PAN_X0 + u * PAN_W, GY0 - e * EY_SCALE));
  }
  drawSlopeBeam(ctxA, postPts, TR, 0.90 * gOp, 2.5);

  // Highlight shallow-descent non-linear spikes in AMB & RED
  setStroke(ctxB, AMB, 0.85 * gOp, 2.4);
  ctxB.beginPath();
  let hasA = false;
  for (let i = 0; i < postPts.length - 1; i++) {
    const p = ((postUs[i] - PAN_D80) / (1.0 - PAN_D80)) * 8.0;
    const f = p - Math.floor(p);
    if ((f > 0.08 && f < 0.36) || (f > 0.74 && f < 0.90)) {
      if (postEs[i] > 0.72) {
        ctxB.moveTo(postPts[i][0], postPts[i][1]);
        ctxB.lineTo(postPts[i + 1][0], postPts[i + 1][1]);
        hasA = true;
      }
    }
  }
  if (hasA) ctxB.stroke();

  setStroke(ctxB, RED, 0.94 * gOp, 2.1);
  ctxB.beginPath();
  let hasR = false;
  for (let i = 0; i < postPts.length - 1; i++) {
    if (postEs[i] > 1.06) {
      ctxB.moveTo(postPts[i][0], postPts[i][1]);
      ctxB.lineTo(postPts[i + 1][0], postPts[i + 1][1]);
      hasR = true;
    }
  }
  if (hasR) ctxB.stroke();

  drawText(ctxB, 'POST-80 SHALLOW-DEPTH SPIKES', 20, 'JBM', AMB, 0.90 * gOp, (xD80 + x1S) * 0.5, y0S - 362 * cam[2], 'center');

  // Vertical RED Dive 80 Boundary Line
  drawLine(ctxB, xD80, 95, xD80, 895, RED, 0.98 * gOp, 3.2);
  drawText(ctxB, 'DIVE 80 · LOUD BANG', 22, 'JBM', RED, 0.95 * gOp, xD80 + 14, 182, 'left', 'normal', 500);

  // CH2 Amber Cursors right across the Dive 80 permanent jump (y = 672..747 empty trough band!)
  const cOp = ss(seg(t, T.stop2 + 0.4, T.stop2 + 1.1));
  if (cOp > 0.01) {
    const [, yShift] = worldToScreen(cam, PAN_X0, GY0 - EPS0 * EY_SCALE);
    drawDashed(ctxB, x0S, y0S, x1S, y0S, 10, 8, AMB, 0.78 * cOp, 1.6);
    drawLine(ctxB, xD80 - 30, yShift, x1S, yShift, AMB, 0.94 * cOp, 1.9);
    const ax = xD80 + 20;
    drawLine(ctxB, ax, yShift + 3, ax, y0S - 3, AMB, 0.94 * cOp, 2.2);
    drawLine(ctxB, ax, yShift + 3, ax - 7, yShift + 13, AMB, 0.94 * cOp, 2.2);
    drawLine(ctxB, ax, yShift + 3, ax + 7, yShift + 13, AMB, 0.94 * cOp, 2.2);
    drawLine(ctxB, ax, y0S - 3, ax - 7, y0S - 13, AMB, 0.94 * cOp, 2.2);
    drawLine(ctxB, ax, y0S - 3, ax + 7, y0S - 13, AMB, 0.94 * cOp, 2.2);
    drawText(ctxB, `Δε₀ = +${EPS0.toFixed(3)} · PERMANENT SHIFT`, 21, 'JBM', AMB, 0.96 * cOp, ax + 18, (y0S + yShift) * 0.5 + 7, 'left', 'normal', 500);
  }

  // Flawed Linear Fit ignoring shift & spikes (above the elevated trough at upper-mid slope)
  if (t >= T.flawedFit0) {
    const fOp = ss(seg(t, T.flawedFit0, T.flawedFit0 + 0.8)) * gOp;
    const [fx0, fy0] = worldToScreen(cam, PAN_X0 + 0.02 * PAN_W, GY0 - 0.16 * EY_SCALE);
    const [fx1, fy1] = worldToScreen(cam, PAN_X0 + 0.97 * PAN_W, GY0 - 0.44 * EY_SCALE);
    drawDashed(ctxA, fx0, fy0, fx1, fy1, 14, 10, UI, 0.70 * fOp, 2.2);
    drawText(ctxA, 'FLAWED LINEAR FIT (IGNORED SHIFT)', 20, 'JBM', UI, 0.94 * fOp, x1S - 20, fy1 - 14, 'right');
  }

  // Active scan head ticking across Dives 81..88
  if (t >= T.dives81_88_0) {
    const diveProg = clamp((t - T.dives81_88_0) / (T.dives81_88_1 - T.dives81_88_0));
    const uAct = lerp(PAN_D80 + 0.01, 0.985, diveProg);
    const eAct = panoramicStrain(uAct);
    const [sx, sy] = worldToScreen(cam, PAN_X0 + uAct * PAN_W, GY0 - eAct * EY_SCALE);
    drawDot(ctxA, sx, sy, 6, HOT, gOp);
    drawDot(ctxB, sx, sy, 15, RED, 0.78 * gOp);
  }

  // RED STAMP: HULL KEPT IN SERVICE (tilted -6 deg in open upper-right dark glass)
  if (t >= T.stampHit) {
    const slam = eo(seg(t, T.stampHit, T.stampHit + 0.14));
    const sc = lerp(1.22, 1.0, slam);
    const sx = 1430, sy = 278;
    const fl = flash(t, T.stampHit, 0.45);

    ctxB.save();
    ctxB.translate(sx, sy);
    ctxB.rotate(-0.105);
    ctxB.scale(sc, sc);
    setStroke(ctxB, RED, 0.98, 4.2);
    ctxB.strokeRect(-330, -56, 660, 112);
    setStroke(ctxB, RED, 0.72, 1.6);
    ctxB.strokeRect(-322, -48, 644, 96);
    drawText(ctxB, 'HULL KEPT IN SERVICE', 46, 'JBM', RED, 0.98, 0, 12, 'center', 'normal', 500);
    drawText(ctxB, 'DIVES 81–88 CONTINUED  ·  NTSB MIR-25-36', 18, 'JBM', RED, 0.85, 0, 40, 'center');
    ctxB.restore();

    if (fl > 0) {
      ctxA.save();
      ctxA.translate(sx, sy);
      ctxA.rotate(-0.105);
      ctxA.scale(sc, sc);
      setStroke(ctxA, HOT, 0.85 * fl, 3.0);
      ctxA.strokeRect(-330, -56, 660, 112);
      drawText(ctxA, 'HULL KEPT IN SERVICE', 46, 'JBM', HOT, 0.8 * fl, 0, 12, 'center', 'normal', 500);
      ctxA.restore();
    }
  }
}

// ------------------------------------------------------------------ View 3: 4-Channel Matrix + Delamination (52.75..68.50 s)
function drawView3Matrix(ctxA, ctxB, cam, t) {
  if (t < T.matchCut || t >= T.stop2) return;
  const vis = ss(seg(t, T.matchCut, T.matchCut + 0.25));
  const z = cam[2];

  // Left: 5-ply concentric carbon-fiber hull section that physically separates radially on v07
  const [hx, hy] = worldToScreen(cam, -490, -25);
  const peel = ss(seg(t, T.delamPeel0, T.delamPeel1));
  const angC = -0.35; // delamination crack arc center
  const chPos = [
    { name: 'SG-1', ang: -2.2 },
    { name: 'SG-2', ang: -0.9 },
    { name: 'SG-3', ang: 0.55 },
    { name: 'SG-4', ang: 2.0 },
  ];

  // Draw 5 concentric plies with interlaminar radial separation across crack sector
  for (let p = 0; p < 5; p++) {
    const baseR = (130 + p * 12) * z;
    const pts = [];
    const steps = 110;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      let da = Math.abs(Math.atan2(Math.sin(a - angC), Math.cos(a - angC)));
      const crackFactor = Math.exp(-(da * da) / (2 * 0.42 * 0.42));
      const radialSplit = peel * (p - 1.5) * 14.5 * z * crackFactor;
      const r = baseR + radialSplit;
      pts.push([hx + r * Math.cos(a), hy + r * Math.sin(a)]);
    }
    const isOuter = p === 0 || p === 4;
    drawPoly(ctxA, pts, TR, (isOuter ? 0.88 : 0.55) * vis, (isOuter ? 2.4 : 1.6), true);
    if (peel > 0.05 && (p === 1 || p === 2 || p === 3)) {
      // Crimson delamination glow along the separated interlaminar fissure
      const crackPts = [];
      for (let i = -18; i <= 18; i++) {
        const a = angC + (i / 18) * 0.68;
        const da = Math.abs(a - angC);
        const cf = Math.exp(-(da * da) / (2 * 0.42 * 0.42));
        const r = baseR + peel * (p - 1.5) * 14.5 * z * cf;
        crackPts.push([hx + r * Math.cos(a), hy + r * Math.sin(a)]);
      }
      drawPoly(ctxB, crackPts, RED, 0.92 * peel * vis, 2.8, false);
    }
  }
  const ringLblOp = vis * (1 - ss(seg(t, T.delamPush0, T.delamPush0 + 0.9)));
  if (ringLblOp > 0.01) {
    drawText(ctxA, 'CARBON-FIBER HULL (5 PLIES)', 20, 'JBM', UI, 0.85 * ringLblOp, hx, hy + 258 * z, 'center');
  }
  if (peel > 0.2) {
    drawText(ctxB, 'INTERLAMINAR SEPARATION', 22, 'JBM', RED, 0.95 * ss(seg(t, T.delamPeel0 + 0.6, T.delamPeel0 + 1.2)), hx + 25 * z, hy - 222 * z, 'center', 'normal', 500);
  }

  for (let k = 0; k < 4; k++) {
    const rNode = 154 * z;
    const nx = hx + rNode * Math.cos(chPos[k].ang);
    const ny = hy + rNode * Math.sin(chPos[k].ang);
    const pulse = 0.6 + 0.4 * Math.sin(t * 9.0 + k * 1.4);
    drawDot(ctxB, nx, ny, 7 * pulse, AMB, vis);
    drawDot(ctxA, nx, ny, 3.5, HOT, vis);
    const rLbl = (188 + peel * 36) * z + 26;
    const lx = hx + rLbl * Math.cos(chPos[k].ang);
    const ly = hy + rLbl * Math.sin(chPos[k].ang);
    drawText(ctxB, chPos[k].name, 17, 'JBM', AMB, 0.9 * vis, lx, ly + 6, 'center');
  }

  // Right: 4 synchronized strain gauge oscilloscope tracks
  const names = ['SG-1 FWD', 'SG-2 MID-PORT', 'SG-3 MID-STBD', 'SG-4 AFT'];
  for (let ch = 0; ch < 4; ch++) {
    const wy = -290 + ch * 195;
    const [tx0, ty] = worldToScreen(cam, -90, wy);
    const [tx1] = worldToScreen(cam, 810, wy);
    if (tx1 < -20 || tx0 > 1940) continue;

    // Subtle track baseline & shallow bracket
    drawLine(ctxA, tx0, ty, tx1, ty, UI, 0.35 * vis, 1.2);
    const shEnd = lerp(tx0, tx1, 0.35);
    drawDashed(ctxB, shEnd, ty - 110 * z, shEnd, ty + 20 * z, 6, 6, AMB, 0.55 * vis, 1.3);

    const ds = sampleAdaptive(0, 1.0, ch, 150);
    const pts = [];
    const screamGain = 1.0 + 0.45 * peel * Math.sin(t * 26.0 + ch * 1.8);
    for (const d of ds) {
      const e = strainPost(d, ch) + (d < 0.36 ? 0.16 * peel * Math.sin(d * 95 + t * 18 + ch) : 0);
      const sx = lerp(tx0, tx1, d);
      const sy = ty - e * 72 * z * (d < 0.36 ? screamGain : 1.0);
      pts.push([sx, sy]);
    }
    drawSlopeBeam(ctxA, pts, TR, 0.90 * vis, 2.3);

    // Highlight shallow-depth spikes in RED/AMB
    for (let i = 0; i < ds.length - 1; i++) {
      if (ds[i] < 0.36) {
        const e = strainPost(ds[i], ch);
        if (e > EPS0_CH[ch] + K_LIN * ds[i] + 0.28) {
          drawLine(ctxB, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], RED, 0.92 * vis, 2.2);
        }
      }
    }
    drawText(ctxA, `${names[ch]}   Δε₀ = +${EPS0_CH[ch].toFixed(3)}`, 20, 'JBM', UI, 0.88 * vis, tx0, ty - 105 * z, 'left');
  }
  const [lxL, lyL] = worldToScreen(cam, -90, -432);
  const multiOp = vis * (1 - ss(seg(t, T.delamPush0 - 0.3, T.delamPush0 + 0.4)));
  if (lxL < 1400 && multiOp > 0.01) {
    drawText(ctxB, 'MULTIPLE HULL LOCATIONS · SHALLOW SPIKES', 21, 'JBM', AMB, 0.92 * multiOp, lxL, Math.max(96, lyL), 'left');
  }
}

// ------------------------------------------------------------------ Screen-Fixed HUD & Subtitles
function drawHUD(ctxA, ctxB, cam, t) {
  const hudOp = ss(seg(t, 1.2, 2.0));
  if (hudOp <= 0.01) return;

  const isStopped = (t >= T.stop1 && t < T.run2) || (t >= T.stop2 && t < T.dives81_88_0);
  let diveStr = 'RTM';
  let dVal = 0.0;
  let epsVal = 0.0;
  let shiftVal = 0.0;

  if (t >= T.preSweep0 && t < T.dive80Bang) {
    const u = clamp((t - T.preSweep0) / (T.dive80Bang - T.preSweep0));
    diveStr = String(Math.round(lerp(1, 79, u))).padStart(2, '0');
    dVal = clamp((t - T.preSweep0) / 3.8);
    epsVal = strainPre(dVal, 78);
  } else if (t >= T.dive80Bang && t < T.postShiftDraw) {
    diveStr = '80!';
    dVal = 0.480;
    epsVal = strainPre(0.48, 78);
  } else if (t >= T.postShiftDraw && t < T.matchCut) {
    diveStr = '80+';
    dVal = t < T.spikeSweep0 ? 0.000 : clamp(0.14 + 0.86 * ss(seg(t, T.spikeSweep0, T.spikeSweep1)));
    epsVal = strainPost(dVal, 0);
    shiftVal = EPS0;
  } else if (t >= T.matchCut && t < T.stop2) {
    diveStr = '80–84';
    dVal = 0.165;
    epsVal = strainPost(dVal, 0);
    shiftVal = EPS0;
  } else if (t >= T.stop2) {
    const u = clamp((t - T.dives81_88_0) / (T.dives81_88_1 - T.dives81_88_0));
    diveStr = t < T.dives81_88_0 ? '80+' : String(Math.round(lerp(81, 88, u)));
    dVal = t < T.dives81_88_0 ? 0.46 : lerp(0.46, 0.96, u);
    epsVal = strainPost(dVal, 0);
    shiftVal = EPS0;
  }

  const sc = scaleReadout(cam);
  const lines = [
    `DIVE  = ${diveStr}`,
    `d/d₀  = ${dVal.toFixed(3)}`,
    `ε(d)  = +${epsVal.toFixed(3)}`,
    `Δε₀   = +${shiftVal.toFixed(3)}`,
  ];
  for (let i = 0; i < lines.length; i++) {
    drawText(ctxA, lines[i], 21, 'JBM', UI, 0.84 * hudOp, 1495, 54 + 28 * i);
  }
  const knobLine = `${sc.dDiv}   ${sc.eDiv}   ${isStopped ? 'STOP' : 'RUN'}`;
  drawText(ctxA, knobLine, 19, 'JBM', UI, 0.66 * hudOp, 1495, 54 + 28 * 4 + 6);
  for (const st of [T.stop1, T.stop2]) {
    const fl = flash(t, st, 0.6);
    if (fl > 0) drawText(ctxA, knobLine, 19, 'JBM', HOT, 0.85 * fl, 1495, 54 + 28 * 4 + 6);
  }

  // Persistent non-overlapping bottom-right source credit
  drawText(ctxA, 'ILLUSTRATIVE MODEL · NTSB MIR-25-36', 14, 'JBM', UI, 0.48 * hudOp, 1860, 1044, 'right');
}

function drawSubtitles(ctxB, ctxSub, t, noSub) {
  if (noSub) return;
  for (const q of SUBS) {
    if (t < q.t0 || t >= q.t1) continue;
    const a = ss(seg(t, q.t0, q.t0 + 0.14)) * (1 - ss(seg(t, q.t1 - 0.14, q.t1)));
    if (a <= 0.01) continue;
    ctxSub.font = `italic 400 28px "STIX"`;
    const wpx = ctxSub.measureText(q.text).width;

    // Soft layered dark scrim onto chB Blue channel (no hard rectangular box!)
    for (const [pad, op] of [[68, 0.28], [38, 0.30], [14, 0.30]]) {
      ctxB.fillStyle = SCRIM;
      ctxB.globalAlpha = clamp(op * a);
      ctxB.fillRect(102 - pad * 0.4, 962 - pad * 0.35, 62 + wpx + pad * 1.4, 72 + pad * 0.6);
    }

    // Crisp un-bloomed phosphor-tinted #8DFFB0 subtitle + vertical hairline bar on glass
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

// ------------------------------------------------------------------ Master Scene Draw + TEXTS contract
export function createScene(glyphData) {
  const titleGlyphs = buildTitleGlyphs(glyphData);

  // Offscreen scratch canvas for accurate font measurement inside TEXTS(t)
  const measCv = document.createElement('canvas');
  const measCtx = measCv.getContext('2d');

  function renderScene(ctxA, ctxB, ctxSub, t, noSub) {
    ctxA.clearRect(0, 0, 1920, 1080);
    ctxB.clearRect(0, 0, 1920, 1080);
    ctxSub.clearRect(0, 0, 1920, 1080);
    ctxA.globalCompositeOperation = 'lighter';
    ctxB.globalCompositeOperation = 'lighter';

    const cam = cameraAt(t);
    const gratOp = 0.62 + 0.38 * ss(seg(t, 17.5, 19.0));
    drawGraticule(ctxA, cam, gratOp);
    drawView1RTM(ctxA, ctxB, cam, t);
    drawTitleAndMorph(ctxA, cam, t, titleGlyphs);
    drawVectorFormula(ctxA, ctxB, t, glyphData);
    drawStrainGraph(ctxA, ctxB, cam, t);
    drawView3Matrix(ctxA, ctxB, cam, t);
    drawView4Panoramic(ctxA, ctxB, cam, t);

    // Narrative labels for B04-B05 & B11-B13 (aligned cleanly on graph space without clutter)
    if (t >= T.preSweep0 + 1.0 && t < T.dive80Bang + 1.2) {
      const op = ss(seg(t, T.preSweep0 + 1.0, T.preSweep0 + 1.5)) * (1 - ss(seg(t, T.dive80Bang + 0.5, T.dive80Bang + 1.2)));
      drawText(ctxA, 'PRE-DIVE 80 · SMOOTH & LINEAR', 22, 'JBM', UI, 0.90 * op, 148, 220);
    }
    if (t >= T.pullFinal1 - 0.5) {
      const op = ss(seg(t, T.pullFinal1 - 0.5, T.pullFinal1 + 0.3));
      drawText(ctxB, 'NTSB FINDING: FLAWED DATA ANALYSIS', 20, 'JBM', AMB, 0.95 * op, 64, 166, 'left', 'normal', 500);
    }

    drawHUD(ctxA, ctxB, cam, t);
    drawSubtitles(ctxB, ctxSub, t, noSub);
  }

  // Every readable non-meter, non-subtitle block reported cleanly for core/render/readcheck.mjs
  function getTexts(t) {
    const out = [];
    const cam = cameraAt(t);

    if (t >= T.titleWrite0 && t < T.morph0) {
      const b = measureTextBox(measCtx, 'Real-Time Monitoring', 62, 'STIX', 148, 212);
      out.push({ id: 'title1', text: 'Real-Time Monitoring', ...b });
    }
    if (t >= 6.2 && t < 13.5) {
      const sx1 = Math.min(1860, worldToScreen(cam, 540, 175)[0]);
      const ty = worldToScreen(cam, 0, 175)[1] - 62 * cam[2];
      if (ty > 20 && ty < 960) {
        const b = measureTextBox(measCtx, 'PROMISED EARLY-WARNING THRESHOLD', 20, 'JBM', sx1, ty - 10, 'right');
        out.push({ id: 'promisedThresh', text: 'PROMISED EARLY-WARNING THRESHOLD', ...b });
      }
    }
    if (t >= T.preSweep0 + 1.0 && t < T.dive80Bang + 0.5) {
      const b = measureTextBox(measCtx, 'PRE-DIVE 80 · SMOOTH & LINEAR', 22, 'JBM', 148, 220);
      out.push({ id: 'preLinear', text: 'PRE-DIVE 80 · SMOOTH & LINEAR', ...b });
    }
    if (t >= T.dive80Bang && t < T.diveZoom0) {
      const [rx] = worldToScreen(cam, GX0 + 0.48 * DX_SCALE, GY0);
      const b = measureTextBox(measCtx, 'DIVE 80 · LOUD BANG', 22, 'JBM', rx + 14, 186);
      out.push({ id: 'dive80Bang', text: 'DIVE 80 · LOUD BANG', ...b });
    }
    if (t >= T.cursors && t < T.pullShallow0) {
      const [, y0] = worldToScreen(cam, GX0, GY0);
      const [, yShift] = worldToScreen(cam, GX0, GY0 - EPS0 * EY_SCALE);
      const midY = (y0 + yShift) * 0.5;
      const b1 = measureTextBox(measCtx, 'PERMANENT BASELINE SHIFT', 22, 'JBM', 810, midY + 10);
      out.push({ id: 'permShift', text: 'PERMANENT BASELINE SHIFT', ...b1 });
    }
    if (t >= T.pullShallow1 && t < T.matchCut) {
      const [shL] = worldToScreen(cam, GX0 + 0.02 * DX_SCALE, GY0);
      const [shR] = worldToScreen(cam, GX0 + 0.35 * DX_SCALE, GY0);
      const [, shT] = worldToScreen(cam, GX0, GY0 - 1.65 * EY_SCALE);
      const b = measureTextBox(measCtx, 'SHALLOW DEPTH ZONE (d/d₀ < 0.35)', 21, 'JBM', (shL + shR) * 0.5, Math.max(118, shT - 12), 'center');
      out.push({ id: 'shallowZone', text: 'SHALLOW DEPTH ZONE (d/d₀ < 0.35)', ...b });
    }
    if (t >= T.matchCut && t < T.delamPush0) {
      const [lxL, lyL] = worldToScreen(cam, -90, -432);
      const b = measureTextBox(measCtx, 'MULTIPLE HULL LOCATIONS · SHALLOW SPIKES', 21, 'JBM', lxL, Math.max(96, lyL), 'left');
      out.push({ id: 'multiSpots', text: 'MULTIPLE HULL LOCATIONS · SHALLOW SPIKES', ...b });
    }
    if (t >= T.delamPeel0 + 0.6 && t < T.stop2) {
      const [hx, hy] = worldToScreen(cam, -490, -25);
      const b = measureTextBox(measCtx, 'INTERLAMINAR SEPARATION', 22, 'JBM', hx + 25 * cam[2], hy - 222 * cam[2], 'center', 'normal', 500);
      out.push({ id: 'delamLabel', text: 'INTERLAMINAR SEPARATION', ...b });
    }
    if (t >= T.pullFinal1 - 0.5) {
      const b = measureTextBox(measCtx, 'NTSB FINDING: FLAWED DATA ANALYSIS', 20, 'JBM', 64, 166, 'left', 'normal', 500);
      out.push({ id: 'ntsbFinding', text: 'NTSB FINDING: FLAWED DATA ANALYSIS', ...b });
    }
    if (t >= T.stop2 + 0.5) {
      const [x0S, y0S] = worldToScreen(cam, PAN_X0, GY0);
      const [x1S] = worldToScreen(cam, PAN_X0 + PAN_W, GY0);
      const xD80 = lerp(x0S, x1S, PAN_D80);
      const b1 = measureTextBox(measCtx, 'DIVES 1–79 · CLEAN LINEAR CYCLES', 20, 'JBM', (x0S + xD80) * 0.5, y0S - 275 * cam[2], 'center');
      const b2 = measureTextBox(measCtx, 'POST-80 SHALLOW-DEPTH SPIKES', 20, 'JBM', (xD80 + x1S) * 0.5, y0S - 362 * cam[2], 'center');
      const b3 = measureTextBox(measCtx, 'DIVE 80 · LOUD BANG', 22, 'JBM', xD80 + 14, 182, 'left', 'normal', 500);
      if (b1.x0 >= 0 && b1.x1 <= 1920 && b1.y0 >= 0) out.push({ id: 'panPre', text: 'DIVES 1–79 · CLEAN LINEAR CYCLES', ...b1 });
      if (b2.x0 >= 0 && b2.x1 <= 1920 && b2.y0 >= 0) out.push({ id: 'panSpikes', text: 'POST-80 SHALLOW-DEPTH SPIKES', ...b2 });
      if (b3.x0 >= 0 && b3.x1 <= 1920 && b3.y0 >= 0) out.push({ id: 'panDive80', text: 'DIVE 80 · LOUD BANG', ...b3 });
    }
    if (t >= T.flawedFit0 && t <= DUR) {
      const [x1S] = worldToScreen(cam, PAN_X0 + PAN_W, GY0);
      const [, fy1] = worldToScreen(cam, PAN_X0 + 0.97 * PAN_W, GY0 - 0.44 * EY_SCALE);
      const b = measureTextBox(measCtx, 'FLAWED LINEAR FIT (IGNORED SHIFT)', 20, 'JBM', x1S - 20, fy1 - 14, 'right');
      if (b.x1 <= 1900 && b.y1 <= 1060) out.push({ id: 'flawedFit', text: 'FLAWED LINEAR FIT (IGNORED SHIFT)', ...b });
    }
    if (t >= T.stampHit) {
      const b = measureTextBox(measCtx, 'HULL KEPT IN SERVICE', 46, 'JBM', 1430, 290, 'center', 'normal', 500);
      out.push({ id: 'redStamp', text: 'HULL KEPT IN SERVICE', ...b });
    }
    if (t >= 1.2) {
      const b = measureTextBox(measCtx, 'ILLUSTRATIVE MODEL · NTSB MIR-25-36', 14, 'JBM', 1860, 1044, 'right');
      out.push({ id: 'sourceTag', text: 'ILLUSTRATIVE MODEL · NTSB MIR-25-36', ...b, pass: true });
    }
    return out;
  }

  return { renderScene, getTexts };
}
