// 2D Canvas Instrument Overlay, Scan-Bar Typography, Closing Thesis, Episode 5 Bridge & Subtitles
// Follows styles/dark-documentary/STYLE.md §3 & §4:
//   - Self-hosted IBM Plex Sans 200/300 & JetBrains Mono 300
//   - Every text enters via left-to-right 1.3 px bright scan bar (scanWrite)
//   - Unscaled strain-gauge trace & safety margin collapse (zero invented numbers!)
//   - Persistent verbatim source credit: "Sources: NTSB MIR-25-36 · USCG MBI CG1788361"
import { W, H, T, SUBS, SOURCE_CREDIT, FILM_DUR, clamp, seg, eo, lerp } from './timeline.js';

const SANS = '"Plex", sans-serif';
const MONO = '"JBM", monospace';

export const C = {
  hi:   [238, 242, 246],
  mid:  [196, 206, 216],
  lo:   [150, 162, 176],
  echo: [179, 219, 255],
  warm: [242, 196, 141],
  red:  [255, 140, 120],
};

const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${clamp(a).toFixed(3)})`;

export function createOverlay(canvas, PR = 2, { nosub = false } = {}) {
  canvas.width = W * PR;
  canvas.height = H * PR;
  const g = canvas.getContext('2d');
  g.scale(PR, PR);

  let textsNow = [];
  const pushText = (id, text, x0, y0, x1, y1, pass = false) => {
    const rec = { id, text, x0: Math.round(x0), y0: Math.round(y0), x1: Math.round(x1), y1: Math.round(y1) };
    if (pass) rec.pass = true;
    textsNow.push(rec);
  };

  function spaced(txt, x, y, sp) {
    for (const ch of txt) {
      g.fillText(ch, x, y);
      x += g.measureText(ch).width + sp;
    }
    return x;
  }

  function spacedW(txt, sp) {
    let w = 0;
    for (const ch of txt) w += g.measureText(ch).width + sp;
    return Math.max(0, w - sp);
  }

  function quiet(x, y, w, h, a = 0.70) {
    if (a <= 0.005) return;
    const cx = x + w / 2, cy = y + h / 2;
    g.save();
    g.translate(cx, cy);
    g.scale(w * 0.62, h * 0.72);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(1,3,6,${a.toFixed(3)})`);
    gr.addColorStop(0.58, `rgba(1,3,6,${(a * 0.76).toFixed(3)})`);
    gr.addColorStop(1, 'rgba(1,3,6,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, 1, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function plate(x, y, w, h, a = 0.80, borderCol = C.echo) {
    if (a <= 0.01) return;
    g.save();
    g.fillStyle = `rgba(3,6,11,${a.toFixed(3)})`;
    g.beginPath();
    g.roundRect(x, y, w, h, 6);
    g.fill();
    g.strokeStyle = rgba(borderCol, 0.30 * a);
    g.lineWidth = 1;
    g.beginPath();
    g.roundRect(x, y, w, h, 6);
    g.stroke();
    g.restore();
  }

  function scanWrite(txt, x, y, font, sp, col, a, k, edgeH) {
    if (k <= 0 || a <= 0.004) return 0;
    g.font = font;
    const w = spacedW(txt, sp);
    const xe = x - 4 + (w + 8) * eo(clamp(k));
    g.save();
    g.beginPath();
    g.rect(x - 6, y - edgeH * 1.15, xe - x + 6, edgeH * 1.65);
    g.clip();
    g.fillStyle = rgba(col, a);
    spaced(txt, x, y, sp);
    g.restore();
    if (k < 0.999) {
      const ea = Math.sin(Math.PI * clamp(k)) * 0.92;
      g.fillStyle = rgba([232, 245, 255], ea * Math.min(1, a * 1.25));
      g.fillRect(xe, y - edgeH * 1.05, 1.3, edgeH * 1.45);
    }
    return w;
  }

  function leaderTag(id, t, t0, pt2d, dx, dy, title, sub = null, col = C.hi, aMul = 1.0) {
    const k = seg(t, t0, t0 + 0.38);
    if (k <= 0 || !pt2d) return;
    const [px, py, pz] = pt2d;
    if (pz > 1) return;
    const x = clamp(px, 120, W - 120);
    const y = clamp(py, 90, H - 180);
    const lx = clamp(x + dx, 110, W - 360);
    const ly = clamp(y + dy, 95, H - 200);
    const dir = lx >= x ? 1 : -1;

    g.strokeStyle = rgba(col, 0.72 * k * aMul);
    g.lineWidth = 1.0;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(lx, ly);
    g.lineTo(lx + dir * 30, ly);
    g.stroke();

    g.fillStyle = rgba(col, 0.96 * k * aMul);
    g.beginPath();
    g.arc(x, y, 3.4, 0, Math.PI * 2);
    g.fill();

    g.font = `300 15px ${MONO}`;
    const wt = spacedW(title, 1.8);
    const tx = dir >= 0 ? lx + 38 : lx - 38 - wt;
    const xSafe = clamp(tx, 72, W - wt - 72);
    quiet(xSafe - 14, ly - 24, wt + 28, sub ? 58 : 34, 0.60 * k * aMul);
    scanWrite(title, xSafe, ly + 5, `300 15px ${MONO}`, 1.8, col, 0.97 * aMul, k, 13);
    if (k >= 1 && aMul > 0.7) pushText(id, title, xSafe, ly - 10, xSafe + wt, ly + 10);

    if (sub) {
      const k2 = seg(t, t0 + 0.16, t0 + 0.54);
      if (k2 > 0) {
        g.font = `300 13px ${MONO}`;
        const ws = spacedW(sub, 1.4);
        const sx = dir >= 0 ? xSafe : clamp(lx - 38 - ws, 72, W - ws - 72);
        scanWrite(sub, sx, ly + 26, `300 13px ${MONO}`, 1.4, C.mid, 0.90 * aMul, k2, 11);
        if (k2 >= 1 && aMul > 0.7) pushText(id + '-s', sub, sx, ly + 13, sx + ws, ly + 30);
      }
    }
  }

  // ================= SHOT 1: DIVE 80 LOUD BANG (0.00 - 5.65 s) =================
  function ovS1(t, pts) {
    const out = 1 - seg(t, T.c2 - 0.10, T.c2);
    const X = 96, Y = 132;
    const k1 = seg(t, 0.35, 0.80);
    if (k1 > 0) {
      quiet(X - 18, Y - 56, 520, 128, 0.65 * k1 * out);
      const title = 'Dive 80 Warning';
      const wT = scanWrite(title, X, Y, `200 54px ${SANS}`, 1.0, C.hi, 0.98 * out, k1, 44);
      if (k1 >= 1 && out >= 1) pushText('s1-title', title, X, Y - 46, X + wT, Y + 8);

      const k2 = seg(t, 0.55, 0.95);
      if (k2 > 0) {
        g.strokeStyle = rgba(C.echo, 0.65 * k2 * out);
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(X, Y + 20);
        g.lineTo(X + 56 * eo(k2), Y + 20);
        g.stroke();

        const sub = 'OCEANGATE TITAN · DIVE 80';
        const wS = scanWrite(sub, X + 2, Y + 48, `300 14px ${MONO}`, 1.8, C.echo, 0.94 * out, k2, 12);
        if (k2 >= 1 && out >= 1) pushText('s1-sub', sub, X + 2, Y + 34, X + 2 + wS, Y + 52);
      }
    }

    const banged = t >= T.bang;
    const crackPt = pts.crack || [820, 470, 0.5];
    leaderTag(
      's1-bang', t, 2.25, crackPt, 185, -210,
      'DIVE 80 · LOUD BANG', null,
      banged ? C.red : C.warm, out
    );

    // Expanding 2D acoustic shock ring on "loud bang"
    if (t >= T.bang && pts.crack && pts.crack[2] < 1) {
      const k = seg(t, T.bang, T.bang + 1.15);
      const r = 16 + 150 * eo(k);
      g.strokeStyle = rgba(C.red, 0.78 * (1 - k) * out);
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(pts.crack[0], pts.crack[1], r, 0, Math.PI * 2);
      g.stroke();
    }
  }

  // ================= SHOT 2: BONDED STRAIN GAUGES · PERMANENT SHIFT (5.65 - 9.45 s) =================
  function ovS2(t, pts) {
    const out = 1 - seg(t, T.c3 - 0.10, T.c3);
    const shifted = t >= T.shift;

    // Upper-left section header
    const X = 96, Y = 128;
    const k1 = seg(t, T.c2 + 0.10, T.c2 + 0.35);
    if (k1 > 0) {
      quiet(X - 18, Y - 34, 420, 74, 0.65 * k1 * out);
      const hdr = 'STRAIN GAUGE · RTM';
      const wh = scanWrite(hdr, X, Y, `300 15px ${MONO}`, 2.0, shifted ? C.red : C.echo, 0.95 * out, k1, 13);
      if (k1 >= 1 && out >= 1) pushText('s2-hdr', hdr, X, Y - 14, X + wh, Y + 5);
    }

    // Leader pointing to the 3D bonded sensor pad on the flexing laminate
    const gPt = pts.gauge || [720, 480, 0.5];
    leaderTag('s2-pad', t, T.c2 + 0.20, gPt, -180, -130, 'BONDED SENSOR', null, shifted ? C.red : C.warm, out);

    // Right-hand Unscaled Strain-Gauge Oscilloscope Plate (ZERO invented numbers!)
    const PX = 1260, PY = 186, PW = 565, PH = 430;
    const kP = seg(t, T.c2 + 0.08, T.c2 + 0.36);
    if (kP > 0) {
      plate(PX, PY, PW, PH, 0.80 * kP * out, shifted ? C.red : C.echo);

      const ox = PX + 36, oy = PY + 68, ow = PW - 72, oh = PH - 134;
      const yBase = oy + oh * 0.72;
      const yShift = oy + oh * 0.30;
      const trigX = ox + ow * 0.34;

      // Dashed pre-Dive 80 baseline datum
      const kB = seg(t, T.c2 + 0.14, T.c2 + 0.42);
      if (kB > 0) {
        g.strokeStyle = rgba(C.echo, 0.55 * kB * out);
        g.lineWidth = 1.2;
        g.setLineDash([6, 5]);
        g.beginPath();
        g.moveTo(ox, yBase);
        g.lineTo(ox + ow * eo(kB), yBase);
        g.stroke();
        g.setLineDash([]);

        const bTxt = 'PRE-DIVE 80';
        const wb = scanWrite(bTxt, ox, yBase + 26, `300 13px ${MONO}`, 1.6, C.mid, 0.92 * out, kB, 11);
        if (kB >= 1 && out >= 1) pushText('s2-base', bTxt, ox, yBase + 13, ox + wb, yBase + 30);
      }

      // Vertical Dive 80 Bang trigger line
      const kT = seg(t, T.shift - 0.10, T.shift + 0.20);
      if (kT > 0) {
        g.strokeStyle = rgba(C.warm, 0.65 * kT * out);
        g.lineWidth = 1.1;
        g.setLineDash([4, 4]);
        g.beginPath();
        g.moveTo(trigX, oy + 18);
        g.lineTo(trigX, oy + oh);
        g.stroke();
        g.setLineDash([]);

        const tTxt = 'DIVE 80 BANG';
        const wt = scanWrite(tTxt, trigX + 10, oy + 26, `300 13px ${MONO}`, 1.6, C.warm, 0.95 * out, kT, 11);
        if (kT >= 1 && out >= 1) pushText('s2-bang', tTxt, trigX + 10, oy + 12, trigX + 10 + wt, oy + 30);
      }

      // Live unscaled strain-gauge trace stepping permanently upward after trigX
      const prog = clamp(seg(t, T.c2 + 0.16, T.hush1_0 - 0.25));
      if (prog > 0.01) {
        const steps = 120;
        const maxI = Math.floor(steps * prog);

        // Shaded permanent-offset delta band between old baseline and shifted trace
        const postSteps = [];
        for (let i = 0; i <= maxI; i++) {
          const u = i / steps;
          const x = ox + ow * u;
          let y = yBase + Math.sin(u * 68.0) * 2.5;
          if (u >= 0.34) {
            const du = (u - 0.34) / 0.66;
            const ring = Math.exp(-du * 16.0) * Math.sin(du * 90.0) * 22.0;
            const stepUp = lerp(yBase, yShift, Math.min(1, du * 14.0));
            y = stepUp + ring + Math.sin(u * 74.0) * 2.0;
            postSteps.push([x, y]);
          }
          if (i === 0) {
            g.beginPath();
            g.moveTo(x, y);
          } else {
            g.lineTo(x, y);
          }
        }
        g.strokeStyle = rgba(shifted ? C.red : C.echo, 0.95 * out);
        g.lineWidth = 2.2;
        g.stroke();

        if (postSteps.length > 2) {
          g.fillStyle = rgba(C.red, 0.14 * out);
          g.beginPath();
          g.moveTo(postSteps[0][0], yBase);
          for (const [px, py] of postSteps) g.lineTo(px, py);
          g.lineTo(postSteps[postSteps.length - 1][0], yBase);
          g.closePath();
          g.fill();
        }
      }

      // Permanent Shift Crimson Readout above shifted shelf
      const kS = seg(t, T.shift + 0.05, T.shift + 0.35);
      if (kS > 0) {
        const sTxt = 'PERMANENT SHIFT';
        const ws = scanWrite(sTxt, trigX + 26, yShift - 18, `300 15px ${MONO}`, 1.8, C.red, 0.98 * out, kS, 13);
        if (kS >= 1 && out >= 1) pushText('s2-shift', sTxt, trigX + 26, yShift - 32, trigX + 26 + ws, yShift - 14);
      }
    }
  }

  // ================= SHOT 3: DIVE 80 -> 88 MARGIN COLLAPSE TO ZERO (9.45 - 15.15 s) =================
  function ovS3(t) {
    const out = 1 - seg(t, T.c4 - 0.08, T.c4);
    const collapsed = t >= T.zero;

    const X = 96, Y = 148;
    const k1 = seg(t, T.c3 + 0.08, T.c3 + 0.34);
    if (k1 > 0) {
      plate(X - 24, Y - 38, 430, 236, 0.78 * k1 * out, collapsed ? C.red : C.echo);
      const h1 = 'FLAWED RTM ANALYSIS';
      const wh = scanWrite(h1, X, Y - 6, `300 15px ${MONO}`, 2.0, collapsed ? C.red : C.echo, 0.95 * out, k1, 13);
      if (k1 >= 1 && out >= 1) pushText('s3-hdr', h1, X, Y - 20, X + wh, Y);

      // Dive 80 -> 88 live counter
      const dProg = seg(t, T.diveCount0, T.diveCount1);
      const diveNum = Math.min(88, 80 + Math.floor(dProg * 8.99));
      const dStr = `DIVE ${diveNum}`;
      g.font = `200 96px ${SANS}`;
      g.fillStyle = rgba(collapsed ? C.red : C.hi, 0.98 * k1 * out);
      spaced(dStr, X - 2, Y + 106, 2.0);
      if (k1 >= 1 && out >= 1) pushText('s3-dive', dStr, X - 2, Y + 22, X + 320, Y + 112, true);

      const sub = '8 DIVES AFTER WARNING';
      const ws = scanWrite(sub, X + 2, Y + 156, `300 14px ${MONO}`, 1.8, C.mid, 0.92 * out, k1, 12);
      if (k1 >= 1 && out >= 1) pushText('s3-sub', sub, X + 2, Y + 142, X + 2 + ws, Y + 160);
    }

    // Right-hand Unscaled Safety Margin Vertical Gauge collapsing to zero at T.zero
    const GX = 1485, GY = 190, GH = 400;
    const kG = seg(t, T.c3 + 0.14, T.c3 + 0.42);
    if (kG > 0) {
      plate(GX - 26, GY - 46, 344, GH + 110, 0.80 * kG * out, collapsed ? C.red : C.echo);
      const gl = 'SAFETY MARGIN';
      const wg = scanWrite(gl, GX, GY - 14, `300 15px ${MONO}`, 2.0, collapsed ? C.red : C.echo, 0.95 * out, kG, 13);
      if (kG >= 1 && out >= 1) pushText('s3-mhdr', gl, GX, GY - 28, GX + wg, GY - 8);

      const bx = GX + 12, bw = 28;
      g.strokeStyle = rgba(C.mid, 0.45 * kG * out);
      g.lineWidth = 1;
      g.strokeRect(bx, GY + 16, bw, GH);

      // Margin drops from ~45% post-Dive 80 residual down to 0 at T.zero!
      const rem = (1 - seg(t, T.diveCount0, T.zero)) * 0.52;
      const remH = GH * Math.max(0, rem);
      const barCol = collapsed ? C.red : (rem < 0.22 ? C.red : C.warm);
      if (remH > 1.5) {
        g.fillStyle = rgba(barCol, 0.88 * kG * out);
        g.fillRect(bx + 2, GY + 16 + (GH - remH), bw - 4, remH);
      }

      // Bottom zero datum line
      const yZero = GY + 16 + GH;
      g.strokeStyle = rgba(C.red, 0.85 * kG * out);
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(bx - 10, yZero);
      g.lineTo(bx + bw + 210, yZero);
      g.stroke();

      if (collapsed) {
        const kZ = seg(t, T.zero, T.zero + 0.22);
        const zt = 'MARGIN: 0';
        const wz = scanWrite(zt, bx + bw + 18, yZero - 12, `300 15px ${MONO}`, 1.8, C.red, 0.98 * out, kZ, 13);
        if (kZ >= 1 && out >= 1) pushText('s3-zero', zt, bx + bw + 18, yZero - 26, bx + bw + 18 + wz, yZero - 8);
      } else {
        g.font = `300 13px ${MONO}`;
        g.fillStyle = rgba(C.mid, 0.90 * kG * out);
        spaced('ZERO LIMIT', bx + bw + 18, yZero - 12, 1.5);
      }
    }

    // Brief cavitation shock flash at implosion
    const fl = t >= T.zero ? Math.exp(-(t - T.zero) * 8.5) : 0;
    if (fl > 0.01) {
      g.fillStyle = `rgba(255,190,175,${(0.14 * fl).toFixed(3)})`;
      g.fillRect(0, 0, W, H);
    }
  }

  // ================= SHOT 4: CLOSING THESIS FLASH (15.15 - 19.65 s · ZERO VO) =================
  function ovS4(t) {
    const X = 640, Y1 = 392, Y2 = 478;
    const kRule = eo(seg(t, T.c4 + 0.02, T.c4 + 0.36));
    if (kRule > 0) {
      g.strokeStyle = rgba(C.echo, 0.88 * kRule);
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(X - 30, Y1 - 58);
      g.lineTo(X - 30, Y1 - 58 + 240 * kRule);
      g.stroke();
    }

    // Line 1: THE WARNING HAPPENED ON DIVE 80. (writes 15.20 -> 15.56, held 4.08 s)
    const k1 = seg(t, T.thesis1, T.thesis1 + 0.36);
    if (k1 > 0) {
      quiet(X - 42, Y1 - 70, 1140, 270, 0.74 * k1);
      const l1 = 'THE WARNING HAPPENED ON DIVE 80.';
      const w1 = scanWrite(l1, X, Y1, `200 54px ${SANS}`, 1.4, C.hi, 0.99, k1, 44);
      if (k1 >= 1) pushText('s4-l1', l1, X, Y1 - 46, X + w1, Y1 + 10);
    }

    // Line 2: THE DATA WAS MISREAD. (writes 15.75 -> 16.08, held 3.56 s)
    const k2 = seg(t, T.thesis2, T.thesis2 + 0.33);
    if (k2 > 0) {
      const l2 = 'THE DATA WAS MISREAD.';
      const w2 = scanWrite(l2, X, Y2, `200 54px ${SANS}`, 1.4, C.echo, 1.0, k2, 44);
      if (k2 >= 1) pushText('s4-l2', l2, X, Y2 - 46, X + w2, Y2 + 10);

      // Single warm accent horizontal rule underscoring thesis
      g.strokeStyle = rgba(C.warm, 0.88 * eo(k2));
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(X, Y2 + 28);
      g.lineTo(X + 640 * eo(k2), Y2 + 28);
      g.stroke();
    }

    // Sub-line: MIR-25-36 · CG1788361 (writes 16.05 -> 16.38, held 3.26 s)
    const k3 = seg(t, T.thesisSub, T.thesisSub + 0.33);
    if (k3 > 0) {
      const l3 = 'MIR-25-36 · CG1788361';
      const w3 = scanWrite(l3, X + 2, Y2 + 64, `300 15px ${MONO}`, 2.2, C.mid, 0.94, k3, 13);
      if (k3 >= 1) pushText('s4-ref', l3, X + 2, Y2 + 50, X + 2 + w3, Y2 + 68);
    }
  }

  // ================= SHOT 5: EPISODE 5 BRIDGE — FOUR CLOSED REPORTS SIDE BY SIDE (19.65 - 34.50 s) =================
  function ovS5(t, pts) {
    // 1. Sharp vertical sonar drop-line cut sweep at 19.65 s
    const cutK = seg(t, T.c5, T.c5 + 0.50);
    if (cutK > 0 && cutK < 1) {
      const sy = lerp(0, H, eo(cutK));
      const a = Math.sin(Math.PI * cutK) * 0.85;
      const gr = g.createLinearGradient(0, sy - 44, 0, sy);
      gr.addColorStop(0, 'rgba(179,219,255,0)');
      gr.addColorStop(1, `rgba(179,219,255,${(0.18 * a).toFixed(3)})`);
      g.fillStyle = gr;
      g.fillRect(0, sy - 44, W, 44);
      g.fillStyle = `rgba(232,244,255,${a.toFixed(3)})`;
      g.fillRect(0, sy, W, 1.5);
    }

    // 2. Upper-left Episode 5 header (cleanly above all 4 bays!)
    const X = 96, Y = 112;
    const k1 = seg(t, T.c5 + 0.15, T.c5 + 0.50);
    if (k1 > 0) {
      quiet(X - 18, Y - 42, 760, 148, 0.62 * k1);
      const tNext = 'NEXT · EPISODE 05';
      const wN = scanWrite(tNext, X + 2, Y - 24, `300 15px ${MONO}`, 2.4, C.warm, 0.98, k1, 13);
      if (k1 >= 1) pushText('s5-next', tNext, X + 2, Y - 38, X + 2 + wN, Y - 20);

      const k2 = seg(t, T.c5 + 0.35, T.c5 + 0.80);
      if (k2 > 0) {
        const title = 'The 3 Hidden Engineering Flaws';
        const wT = scanWrite(title, X, Y + 32, `200 50px ${SANS}`, 1.0, C.hi, 0.99, k2, 42);
        if (k2 >= 1) pushText('s5-title', title, X, Y - 12, X + wT, Y + 40);
      }

      const k3 = seg(t, T.c5 + 0.65, T.c5 + 1.00);
      if (k3 > 0) {
        const sub = '4 CLOSED REPORTS · SIDE BY SIDE';
        const wS = scanWrite(sub, X + 2, Y + 68, `300 14px ${MONO}`, 1.8, C.echo, 0.94, k3, 12);
        if (k3 >= 1) pushText('s5-sub', sub, X + 2, Y + 54, X + 2 + wS, Y + 72);
      }
    }

    // 3. Four Report Dossier Labels anchored directly under their 3D pedestals
    const bayMeta = [
      { id: 'b1', t0: T.bay1, title: '01 · BAYESIAN',    sub: 'MAIB 22/2026',    defX: 390 },
      { id: 'b2', t0: T.bay2, title: '02 · MV DALI',     sub: 'NTSB MIR-25-40',  defX: 770 },
      { id: 'b3', t0: T.bay3, title: '03 · FLIGHT 1282', sub: 'NTSB AIR-25-04',  defX: 1150 },
      { id: 'b4', t0: T.bay4, title: '04 · TITAN',       sub: 'NTSB MIR-25-36',  defX: 1530 },
    ];
    for (let i = 0; i < 4; i++) {
      const m = bayMeta[i];
      const kb = seg(t, m.t0, m.t0 + 0.36);
      if (kb <= 0) continue;

      const centerPt = pts.bayBaseCenters?.[i] || [m.defX, 650, 0.5];
      const rimPt = pts.bayFrontRims?.[i] || [m.defX, 680, 0.5];
      const bx = clamp(centerPt[0], 180, W - 220);
      const by = clamp(rimPt[1] + 24, 620, 745);

      g.font = `300 15px ${MONO}`;
      const wt = spacedW(m.title, 1.8);
      const tx = bx - wt * 0.5;
      quiet(tx - 16, by - 18, wt + 32, 58, 0.60 * kb);

      // Pedestal anchor tick
      g.strokeStyle = rgba(C.echo, 0.72 * kb);
      g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(bx, by - 22);
      g.lineTo(bx, by - 10);
      g.stroke();

      scanWrite(m.title, tx, by + 6, `300 15px ${MONO}`, 1.8, C.hi, 0.98, kb, 13);
      if (kb >= 1) pushText(m.id, m.title, tx, by - 10, tx + wt, by + 10);

      const ks = seg(t, m.t0 + 0.14, m.t0 + 0.50);
      if (ks > 0) {
        g.font = `300 13px ${MONO}`;
        const ws = spacedW(m.sub, 1.5);
        const sx = bx - ws * 0.5;
        scanWrite(m.sub, sx, by + 28, `300 13px ${MONO}`, 1.5, C.mid, 0.90, ks, 11);
        if (ks >= 1) pushText(m.id + '-s', m.sub, sx, by + 14, sx + ws, by + 32);
      }

      // Subtle 2D target ring on each fault node when its flaw beams lock
      const fPt = pts.faults?.[i];
      const kf = seg(t, T.flaw1, T.flaw1 + 0.45);
      if (fPt && fPt[2] < 1 && kf > 0) {
        g.strokeStyle = rgba(C.warm, 0.65 * kf);
        g.lineWidth = 1.2;
        g.beginPath();
        g.arc(fPt[0], fPt[1], 10 + 4 * Math.sin(t * 4.5 + i), 0, Math.PI * 2);
        g.stroke();
      }
    }

    // 4. Three Left-Edge Horizontal Flaw-Correlation Rail Labels (FLAW 01..03)
    const flawMeta = [
      { id: 'f1', t0: T.flaw1, label: 'FLAW 01', col: C.echo, defY: 465 },
      { id: 'f2', t0: T.flaw2, label: 'FLAW 02', col: C.warm, defY: 520 },
      { id: 'f3', t0: T.flaw3, label: 'FLAW 03', col: C.echo, defY: 575 },
    ];
    for (let i = 0; i < 3; i++) {
      const fm = flawMeta[i];
      const kf = seg(t, fm.t0, fm.t0 + 0.35);
      if (kf <= 0) continue;
      const rPt = pts.railLefts?.[i];
      const ry = rPt && rPt[2] < 1 ? clamp(rPt[1], 340, 620) : fm.defY;
      const rx = 86;

      g.font = `300 13px ${MONO}`;
      const wf = spacedW(fm.label, 1.6);
      quiet(rx - 10, ry - 14, wf + 24, 24, 0.62 * kf);
      scanWrite(fm.label, rx, ry + 4, `300 13px ${MONO}`, 1.6, fm.col, 0.96, kf, 11);
      if (kf >= 1) pushText(fm.id, fm.label, rx, ry - 10, rx + wf, ry + 8);
    }
  }

  // ================= BURNED-IN SINGLE-LINE ENGLISH SUBTITLES =================
  function drawSubtitles(t) {
    if (nosub) return;
    for (const s of SUBS) {
      if (t < s.t0 || t > s.t1) continue;
      const a = seg(t, s.t0, s.t0 + 0.12) * (1 - seg(t, s.t1 - 0.14, s.t1));
      if (a <= 0.01) continue;
      const x = 114, y = 994;
      g.font = `300 29px ${SANS}`;
      const w = spacedW(s.text, 0.5);
      quiet(x - 28, y - 34, w + 70, 54, 0.70 * a);
      g.strokeStyle = rgba(C.echo, 0.68 * a);
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(x - 16, y - 24);
      g.lineTo(x - 16, y + 7);
      g.stroke();
      g.fillStyle = rgba(C.hi, 0.97 * a);
      spaced(s.text, x, y, 0.5);
    }
  }

  // ================= PERSISTENT VERBATIM SOURCE CREDIT =================
  function drawSourceCredit(t) {
    const k = seg(t, T.srcIn, T.srcIn + 0.50);
    if (k <= 0) return;
    const x = 96, y = 1046;
    const w = scanWrite(SOURCE_CREDIT, x, y, `300 14px ${MONO}`, 1.4, C.lo, 0.88, k, 12);
    if (k >= 1) pushText('src-credit', SOURCE_CREDIT, x, y - 14, x + w, y + 4);
  }

  function draw(t, shot, pts = {}, wipeX = -1) {
    g.clearRect(0, 0, W, H);
    textsNow = [];
    g.textBaseline = 'alphabetic';

    if (shot === 'S1') ovS1(t, pts);
    if (shot === 'S2') ovS2(t, pts);
    if (shot === 'S3') ovS3(t);
    if (shot === 'S4') ovS4(t);
    if (shot === 'S5') ovS5(t, pts);

    // Subtle frame corner survey registration ticks
    g.strokeStyle = rgba(C.mid, 0.20);
    g.lineWidth = 0.8;
    for (const [x, y, sx, sy] of [[40, 40, 1, 1], [W - 40, 40, -1, 1], [40, H - 40, 1, -1], [W - 40, H - 40, -1, -1]]) {
      g.beginPath();
      g.moveTo(x, y + sy * 16);
      g.lineTo(x, y);
      g.lineTo(x + sx * 16, y);
      g.stroke();
    }

    // Bright 1.4 px scan-wipe front edge during S1->S2 and S2->S3 live wipes
    if (wipeX >= 0) {
      g.fillStyle = 'rgba(225,238,255,0.88)';
      g.fillRect(wipeX - 0.6, 0, 1.4, H);
      const gr = g.createLinearGradient(wipeX - 64, 0, wipeX, 0);
      gr.addColorStop(0, 'rgba(179,219,255,0)');
      gr.addColorStop(1, 'rgba(200,228,255,0.14)');
      g.fillStyle = gr;
      g.fillRect(wipeX - 64, 0, 64, H);
    }

    drawSubtitles(t);
    drawSourceCredit(t);
  }

  return {
    draw,
    getTexts: () => textsNow.map(o => ({ ...o })),
  };
}
