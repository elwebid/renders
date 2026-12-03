// 2D Canvas Instrument Overlay, Scan-Bar Typography, Closing Thesis, Episode 4 Tease & Subtitles
// Strictly follows styles/dark-documentary/STYLE.md §3 & §4:
//   - Self-hosted IBM Plex Sans 200/300 & JetBrains Mono 300
//   - Every text enters via left-to-right 1 px bright scan bar (scanWrite); never centred
//   - One warm accent (#F2C48D) per frame; crimson (#FF8C78) strictly on over-limit readouts
//   - S5 strictly respects YouTube End-Screen Negative Space (y = 440..900 px 100% clear)
//   - Persistent lower-left verbatim credit: "Source: NTSB AIR-25-04 (DCA24MA063)"
import { W, H, T, SUBS, SOURCE_CREDIT, FILM_DUR, clamp, seg, eo, eio, lerp } from './timeline.js';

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

  function quiet(x, y, w, h, a = 0.72) {
    if (a <= 0.005) return;
    const cx = x + w / 2, cy = y + h / 2;
    g.save();
    g.translate(cx, cy);
    g.scale(w * 0.62, h * 0.72);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(0,0,0,${a.toFixed(3)})`);
    gr.addColorStop(0.58, `rgba(0,0,0,${(a * 0.78).toFixed(3)})`);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, 1, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function plate(x, y, w, h, a = 0.78, borderCol = C.echo) {
    if (a <= 0.01) return;
    g.save();
    g.fillStyle = `rgba(4,7,12,${a.toFixed(3)})`;
    g.beginPath();
    g.roundRect(x, y, w, h, 6);
    g.fill();
    g.strokeStyle = rgba(borderCol, 0.28 * a);
    g.lineWidth = 1;
    g.beginPath();
    g.roundRect(x, y, w, h, 6);
    g.stroke();
    g.restore();
  }

  // Every text is written by a 1 px bright scan bar sweeping left -> right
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
    if (k < 1) {
      const ea = Math.sin(Math.PI * clamp(k)) * 0.92;
      g.fillStyle = rgba([232, 244, 255], ea * Math.min(1, a * 1.25));
      g.fillRect(xe, y - edgeH * 1.05, 1.3, edgeH * 1.45);
    }
    return w;
  }

  function leaderTag(id, t, t0, pt2d, dx, dy, title, sub = null, col = C.hi, aMul = 1.0) {
    const k = seg(t, t0, t0 + 0.42);
    if (k <= 0 || !pt2d) return;
    const [px, py, pz] = pt2d;
    if (pz > 1) return;
    const x = clamp(px, 140, W - 140);
    const y = clamp(py, 90, H - 180);
    const lx = clamp(x + dx, 110, W - 360);
    const ly = clamp(y + dy, 95, H - 200);
    const dir = lx >= x ? 1 : -1;

    g.strokeStyle = rgba(col, 0.65 * k * aMul);
    g.lineWidth = 1.0;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(lx, ly);
    g.lineTo(lx + dir * 32, ly);
    g.stroke();

    g.fillStyle = rgba(col, 0.95 * k * aMul);
    g.beginPath();
    g.arc(x, y, 3.2, 0, Math.PI * 2);
    g.fill();

    g.font = `300 15px ${MONO}`;
    const wt = spacedW(title, 1.8);
    const tx = dir >= 0 ? lx + 40 : lx - 40 - wt;
    quiet(tx - 14, ly - 24, wt + 28, sub ? 58 : 34, 0.58 * k * aMul);
    scanWrite(title, tx, ly + 5, `300 15px ${MONO}`, 1.8, col, 0.96 * aMul, k, 13);
    if (k >= 1 && aMul > 0.7) pushText(id, title, tx, ly - 10, tx + wt, ly + 10);

    if (sub) {
      const k2 = seg(t, t0 + 0.18, t0 + 0.58);
      if (k2 > 0) {
        g.font = `300 13px ${MONO}`;
        const ws = spacedW(sub, 1.4);
        const sx = dir >= 0 ? tx : lx - 40 - ws;
        scanWrite(sub, sx, ly + 26, `300 13px ${MONO}`, 1.4, C.mid, 0.90 * aMul, k2, 11);
        if (k2 >= 1 && aMul > 0.7) pushText(id + '-s', sub, sx, ly + 13, sx + ws, ly + 30);
      }
    }
  }

  // ================= SHOT 1: CABIN ROW 26 · STROKE 01 (0.00 - 6.75 s) =================
  function ovS1(t, pts) {
    const out = 1 - seg(t, T.c2 - 0.12, T.c2);
    const X = 96, Y = 128;
    const k1 = seg(t, 0.25, 0.65);
    if (k1 > 0) {
      quiet(X - 18, Y - 36, 460, 108, 0.65 * k1 * out);
      const t1 = 'ALASKA 1282 · ROW 26';
      const w1 = scanWrite(t1, X, Y, `300 15px ${MONO}`, 2.0, C.echo, 0.92 * out, k1, 13);
      if (k1 >= 1 && out >= 1) pushText('s1-hdr', t1, X, Y - 14, X + w1, Y + 5);

      const k2 = seg(t, 0.55, 0.95);
      if (k2 > 0) {
        g.strokeStyle = rgba(C.warm, 0.65 * k2 * out);
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(X, Y + 16);
        g.lineTo(X + 52 * eo(k2), Y + 16);
        g.stroke();

        const t2 = 'STROKE 01 · SEAT 26A';
        const w2 = scanWrite(t2, X, Y + 46, `300 16px ${MONO}`, 1.8, C.warm, 0.96 * out, k2, 14);
        if (k2 >= 1 && out >= 1) pushText('s1-luck', t2, X, Y + 30, X + w2, Y + 50);
      }
    }

    // Leader tag locking onto hollow Seat 26A (written at 2.80 s so >= 3.3 s hold; glows bright on 4.45 s)
    const glow = 1 + 0.35 * seg(t, T.seatPing, T.seatPing + 0.25);
    const seatPt = pts.seat26A || [1120, 560, 0.5];
    leaderTag('s1-26a', t, 2.80, seatPt, -260, -170, 'SEAT 26A · EMPTY', null, C.warm, Math.min(1, 0.85 * glow) * out);

    // Subtle expanding 2D target ring on Seat 26A right on "seat 26A was empty"
    if (t >= T.seatPing && pts.seat26A && pts.seat26A[2] < 1) {
      const k = seg(t, T.seatPing, T.seatPing + 1.15);
      const r = 18 + 110 * eo(k);
      g.strokeStyle = rgba(C.warm, 0.72 * (1 - k) * out);
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(pts.seat26A[0], pts.seat26A[1], r, 0, Math.PI * 2);
      g.stroke();
    }
  }

  // ================= SHOT 2: EXTERIOR 737-9 MAX · STROKE 02 ALTITUDE (6.75 - 12.15 s) =================
  function ovS2(t, pts) {
    const out = 1 - seg(t, T.c3 - 0.10, T.c3);

    // Leader tag on the separating 63-lb door plug
    const plugPt = pts.plug || [740, 480, 0.5];
    leaderTag('s2-plug', t, 7.50, plugPt, -210, -120, '63 LB PLUG', null, C.warm, out);

    // Right-hand Vertical Altitude Comparison Instrument (14,830 FT Actual Release vs 35,000 FT Cruise)
    // Unscaled relative pressure-margin visualization — only verified NTSB numbers labeled!
    const X = 1320, Y0 = 152;
    const kH = seg(t, 6.95, 7.35);
    if (kH > 0) {
      plate(X - 28, Y0 - 40, 526, 560, 0.78 * kH * out, C.echo);

      const hdr = 'STROKE 02 · ALTITUDE';
      const wh = scanWrite(hdr, X, Y0 - 10, `300 15px ${MONO}`, 2.0, C.echo, 0.94 * out, kH, 13);
      if (kH >= 1 && out >= 1) pushText('s2-hdr', hdr, X, Y0 - 24, X + wh, Y0 - 4);

      // Vertical altitude axis spine (yBot = 650 = 0 ft, yTop = 236 = 35,000 ft)
      const axX = X + 22, yBot = Y0 + 480, yTop = Y0 + 82;
      const y35k = yTop;
      const y14k = lerp(yBot, yTop, 14830 / 35000); // exact proportional height (42.37% of cruise!)

      const kAxis = eo(seg(t, 7.00, 7.65));
      g.strokeStyle = rgba(C.mid, 0.45 * kAxis * out);
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(axX, yBot);
      g.lineTo(axX, lerp(yBot, yTop, kAxis));
      g.stroke();

      // Subtle unscaled graduation ticks along axis
      for (let i = 0; i <= 7; i++) {
        const yy = lerp(yBot, yTop, i / 7);
        if (yy < lerp(yBot, yTop, kAxis)) continue;
        g.strokeStyle = rgba(C.lo, 0.35 * out);
        g.beginPath();
        g.moveTo(axX - 6, yy);
        g.lineTo(axX + 6, yy);
        g.stroke();
      }

      // Highlighted vertical differential gap band between 14,830 FT and 35,000 FT
      const kGap = eo(seg(t, T.alt35000 - 0.15, T.alt35000 + 0.55));
      if (kGap > 0) {
        const gr = g.createLinearGradient(0, y35k, 0, y14k);
        gr.addColorStop(0, `rgba(179,219,255,${(0.18 * kGap * out).toFixed(3)})`);
        gr.addColorStop(1, `rgba(255,140,120,${(0.14 * kGap * out).toFixed(3)})`);
        g.fillStyle = gr;
        g.fillRect(axX + 2, y35k, 26, (y14k - y35k) * kGap);
      }

      // 35,000 FT Cruise Ceiling Line (top)
      const k35 = seg(t, 7.15, 7.55);
      const hi35 = seg(t, T.alt35000, T.alt35000 + 0.30);
      if (k35 > 0) {
        g.strokeStyle = rgba(hi35 > 0.1 ? C.hi : C.echo, (0.55 + 0.40 * hi35) * k35 * out);
        g.lineWidth = 1.2 + 0.8 * hi35;
        g.setLineDash([6, 5]);
        g.beginPath();
        g.moveTo(axX, y35k);
        g.lineTo(axX + 436 * eo(k35), y35k);
        g.stroke();
        g.setLineDash([]);

        const l35 = '35,000 FT · CRUISE';
        const w35 = scanWrite(l35, axX + 44, y35k - 14, `300 15px ${MONO}`, 1.8, hi35 > 0.1 ? C.hi : C.mid, (0.82 + 0.16 * hi35) * out, k35, 13);
        if (k35 >= 1 && out >= 1) pushText('s2-35k', l35, axX + 44, y35k - 28, axX + 44 + w35, y35k - 8);

        // Large thin numeral right under cruise line when highlighted
        scanWrite('35,000', axX + 44, y35k + 54, `200 54px ${SANS}`, 1.0, hi35 > 0.1 ? C.hi : C.mid, (0.52 + 0.45 * hi35) * out, k35, 44);
      }

      // 14,830 FT Actual Release Threshold (crimson!)
      const k14 = seg(t, 7.35, 7.75);
      const hi14 = seg(t, T.alt14830, T.alt14830 + 0.25);
      if (k14 > 0) {
        // Animated climb bar rising up to 14,830 FT
        const climbK = eo(seg(t, 6.80, T.plugClear + 0.25));
        const yCur = lerp(yBot, y14k, climbK);
        g.fillStyle = rgba(C.red, 0.85 * out);
        g.fillRect(axX - 3, yCur, 6, yBot - yCur);

        g.strokeStyle = rgba(C.red, (0.78 + 0.22 * hi14) * k14 * out);
        g.lineWidth = 1.6 + 0.8 * hi14;
        g.beginPath();
        g.moveTo(axX, y14k);
        g.lineTo(axX + 436 * eo(k14), y14k);
        g.stroke();

        g.fillStyle = rgba(C.red, 0.98 * out);
        g.beginPath();
        g.arc(axX, y14k, 5 + 2 * hi14, 0, Math.PI * 2);
        g.fill();

        const l14 = '14,830 FT · RELEASE';
        const w14 = scanWrite(l14, axX + 44, y14k - 14, `300 15px ${MONO}`, 1.8, C.red, 0.98 * out, k14, 13);
        if (k14 >= 1 && out >= 1) pushText('s2-14k', l14, axX + 44, y14k - 28, axX + 44 + w14, y14k - 8);

        scanWrite('14,830', axX + 44, y14k + 60, `200 64px ${SANS}`, 1.0, C.hi, 0.98 * out, k14, 52);
      }

      // Ground baseline tick
      g.font = `300 12px ${MONO}`;
      g.fillStyle = rgba(C.lo, 0.8 * kAxis * out);
      spaced('PDX · 0 FT', axX + 18, yBot + 4, 1.4);
    }
  }

  // ================= SHOT 3: MACRO STOP-PAD CREEP (12.15 - 18.60 s) =================
  function ovS3(t, pts, creep) {
    const out = 1 - seg(t, T.c4 - 0.08, T.c4);
    const released = creep?.released ?? false;
    const flights = creep?.flights ?? 1;
    const overlap = creep?.overlap ?? 1;

    // Left-hand Flight Counter & Stop-Pad Header Plate
    const X = 96, Y = 148;
    const k1 = seg(t, 12.30, 12.70);
    if (k1 > 0) {
      plate(X - 24, Y - 38, 420, 260, 0.78 * k1 * out, released ? C.red : C.echo);

      const h1 = 'STOP-PAD OVERLAP';
      const wh = scanWrite(h1, X, Y - 8, `300 15px ${MONO}`, 2.0, released ? C.red : C.echo, 0.94 * out, k1, 13);
      if (k1 >= 1 && out >= 1) pushText('s3-hdr', h1, X, Y - 22, X + wh, Y - 2);

      // Big thin live flight cycle counter (001 -> 153 -> 154)
      const fStr = String(flights).padStart(3, '0');
      const numCol = released ? C.red : (t >= T.pause1Start ? C.warm : C.hi);
      g.font = `200 112px ${SANS}`;
      g.fillStyle = rgba(numCol, 0.97 * k1 * out);
      spaced(fStr, X - 4, Y + 118, 2.0);
      if (k1 >= 1 && out >= 1) pushText('s3-cnt', fStr, X - 4, Y + 26, X + 220, Y + 124, true);

      const k2 = seg(t, 12.50, 12.90);
      if (k2 > 0) {
        const sub = 'FLIGHTS WITHOUT BOLTS';
        const ws = scanWrite(sub, X + 2, Y + 162, `300 14px ${MONO}`, 1.8, C.mid, 0.92 * out, k2, 12);
        if (k2 >= 1 && out >= 1) pushText('s3-sub', sub, X + 2, Y + 148, X + 2 + ws, Y + 166);
      }

      // Crisp 0 OF 4 BOLTS indicator bar beneath
      g.font = `300 13px ${MONO}`;
      g.fillStyle = rgba(C.red, 0.92 * k1 * out);
      spaced('0 OF 4 VERTICAL BOLTS', X + 2, Y + 194, 1.6);
    }

    // Right-hand Vertical Unscaled Creep Margin Bar (shrinks from full -> sliver at Flight 153 -> 0 at Flight 154!)
    const GX = 1480, GY = 200, GH = 390;
    const kG = seg(t, 12.70, 13.05);
    if (kG > 0) {
      plate(GX - 26, GY - 46, 356, GH + 116, 0.78 * kG * out, released ? C.red : C.echo);
      const gl = 'CREEP MARGIN';
      const wg = scanWrite(gl, GX, GY - 14, `300 15px ${MONO}`, 2.0, released ? C.red : C.echo, 0.95 * out, kG, 13);
      if (kG >= 1 && out >= 1) pushText('s3-creep', gl, GX, GY - 28, GX + wg, GY - 8);

      // Bar track
      const bx = GX + 10, bw = 28;
      g.strokeStyle = rgba(C.mid, 0.45 * kG * out);
      g.lineWidth = 1;
      g.strokeRect(bx, GY + 16, bw, GH);

      // Remaining overlap fill shrinking upward toward 0 at top lip!
      const remH = GH * overlap;
      const barCol = released ? C.red : (overlap < 0.16 ? C.red : C.warm);
      if (remH > 1) {
        g.fillStyle = rgba(barCol, 0.88 * kG * out);
        g.fillRect(bx + 2, GY + 16 + (GH - remH), bw - 4, remH);
      }

      // Top release datum line (ZERO OVERLAP)
      g.strokeStyle = rgba(C.red, 0.85 * kG * out);
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(bx - 10, GY + 16);
      g.lineTo(bx + bw + 218, GY + 16);
      g.stroke();

      g.font = `300 13px ${MONO}`;
      g.fillStyle = rgba(released ? C.red : C.mid, 0.95 * kG * out);
      spaced(released ? 'MARGIN: 0 · RELEASED' : 'PAD LIP · 0 OVERLAP', bx + bw + 18, GY + 8, 1.4);
      if (released) pushText('s3-zero', 'MARGIN: 0', bx + bw + 18, GY - 6, bx + bw + 210, GY + 12, true);

      // Live pointer tracking current remaining overlap edge
      const py = GY + 16 + (GH - remH);
      g.strokeStyle = rgba(barCol, 0.92 * kG * out);
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(bx + bw, py);
      g.lineTo(bx + bw + 26, py);
      g.stroke();
      g.font = `300 13px ${MONO}`;
      g.fillStyle = rgba(barCol, 0.95 * kG * out);
      spaced(released ? 'CLEARED' : (t >= T.pause1Start ? 'FINAL MILLIMETER' : 'UPWARD CREEP ↑'), bx + bw + 34, py + 4, 1.4);
    }

    // Leader tag pointing directly to the 3D steel stop-pad top release lip
    const lipPt = pts.lip || [920, 410, 0.5];
    leaderTag('s3-lip', t, 12.60, lipPt, -240, -140, 'STOP-PAD LIP', null, released ? C.red : C.hi, out);

    // Subtle release shock flash right on Flight 154 clearance (17.55 s)
    const fl = t >= T.padRelease ? Math.exp(-(t - T.padRelease) * 9.0) : 0;
    if (fl > 0.01) {
      g.fillStyle = `rgba(215,235,255,${(0.14 * fl).toFixed(3)})`;
      g.fillRect(0, 0, W, H);
    }
  }

  // ================= SHOT 4: CLOSING THESIS FLASH (18.60 - 22.80 s · ZERO VO) =================
  function ovS4(t) {
    // Stark, punchy night-documentary verdict anchored left-aligned in clear dark sky above the breached 737
    const X = 740, Y1 = 376, Y2 = 464;
    const kRule = eo(seg(t, T.c4 + 0.02, T.c4 + 0.42));
    if (kRule > 0) {
      g.strokeStyle = rgba(C.echo, 0.85 * kRule);
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(X - 32, Y1 - 62);
      g.lineTo(X - 32, Y1 - 62 + 252 * kRule);
      g.stroke();
    }

    // Line 1: 153 FLIGHTS OF LUCK. (writes 18.65 -> 19.05, held 3.71 s!)
    const k1 = seg(t, T.thesis1, T.thesis1 + 0.40);
    if (k1 > 0) {
      quiet(X - 44, Y1 - 74, 1020, 280, 0.72 * k1);
      const l1 = '153 FLIGHTS OF LUCK.';
      const w1 = scanWrite(l1, X, Y1, `200 64px ${SANS}`, 2.6, C.hi, 0.99, k1, 52);
      if (k1 >= 1) pushText('s4-l1', l1, X, Y1 - 54, X + w1, Y1 + 10);
    }

    // Line 2: ONE FLIGHT OF PHYSICS. (writes 19.20 -> 19.60, held 3.16 s!)
    const k2 = seg(t, T.thesis2, T.thesis2 + 0.40);
    if (k2 > 0) {
      const l2 = 'ONE FLIGHT OF PHYSICS.';
      const w2 = scanWrite(l2, X, Y2, `200 64px ${SANS}`, 2.6, C.echo, 1.0, k2, 52);
      if (k2 >= 1) pushText('s4-l2', l2, X, Y2 - 54, X + w2, Y2 + 10);

      // Single warm accent horizontal rule underscoring the verdict
      g.strokeStyle = rgba(C.warm, 0.85 * eo(k2));
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(X, Y2 + 30);
      g.lineTo(X + 680 * eo(k2), Y2 + 30);
      g.stroke();
    }

    // Dossier tag beneath rule (writes 19.35 -> 19.70, held 3.06 s!)
    const k3 = seg(t, T.thesisSub, T.thesisSub + 0.35);
    if (k3 > 0) {
      const l3 = 'NTSB AIR-25-04';
      const w3 = scanWrite(l3, X + 2, Y2 + 66, `300 15px ${MONO}`, 2.2, C.mid, 0.92, k3, 13);
      if (k3 >= 1) pushText('s4-ntsb', l3, X + 2, Y2 + 52, X + 2 + w3, Y2 + 70);
    }
  }

  // ================= SHOT 5: EPISODE 4 (TITAN AT 3,346 M) + CLEAN END-SCREEN SPACE =================
  // STRICT NEGATIVE-SPACE GUARANTEE:
  //   - All Episode 4 header copy, 3D Titan model, and Dive 80 delamination leader sit strictly in y = 72..415 px!
  //   - The entire mid-to-lower band (y = 440..900 px, full 1920 px width) stays pristine abyssal black
  //     throughout all 11.70 seconds (22.80 - 34.50 s) for YouTube end-screen cards & Subscribe circle!
  function ovS5(t, pts) {
    const endDim = 1 - 0.22 * seg(t, T.fadeOut, FILM_DUR);
    const X = 96, Y = 144;

    // Razor-sharp horizontal sonar drop-line sweep on the hard vertical cut at 22.80 s!
    const cutK = seg(t, T.c5, T.c5 + 0.55);
    if (cutK > 0 && cutK < 1) {
      const sy = lerp(0, 425, eo(cutK));
      const a = Math.sin(Math.PI * cutK) * 0.90;
      const gr = g.createLinearGradient(0, sy - 42, 0, sy);
      gr.addColorStop(0, 'rgba(179,219,255,0)');
      gr.addColorStop(1, `rgba(179,219,255,${(0.18 * a).toFixed(3)})`);
      g.fillStyle = gr;
      g.fillRect(0, sy - 42, W, 42);
      g.fillStyle = `rgba(232,244,255,${a.toFixed(3)})`;
      g.fillRect(0, sy, W, 1.5);
    }

    // Upper-left Episode 4 title stack (strictly y <= 255 px!)
    const k1 = seg(t, 22.95, 23.35);
    if (k1 > 0) {
      quiet(X - 18, Y - 50, 620, 156, 0.60 * k1);
      const tNext = 'NEXT · EPISODE 04';
      const wN = scanWrite(tNext, X + 2, Y - 28, `300 15px ${MONO}`, 2.4, C.warm, 0.97 * endDim, k1, 13);
      if (k1 >= 1) pushText('s5-next', tNext, X + 2, Y - 42, X + 2 + wN, Y - 24);

      const k2 = seg(t, 23.15, 23.65);
      if (k2 > 0) {
        const title = 'OceanGate Titan';
        const wT = scanWrite(title, X, Y + 32, `200 54px ${SANS}`, 1.2, C.hi, 0.98 * endDim, k2, 44);
        if (k2 >= 1) pushText('s5-title', title, X, Y - 14, X + wT, Y + 40);
      }

      const k3 = seg(t, 23.50, 24.05);
      if (k3 > 0) {
        const sub = '3,346 M DEPTH · 8 DIVES EARLY';
        const wS = scanWrite(sub, X + 2, Y + 70, `300 15px ${MONO}`, 1.8, C.red, 0.94 * endDim, k3, 13);
        if (k3 >= 1) pushText('s5-depth', sub, X + 2, Y + 56, X + 2 + wS, Y + 74);
      }
    }

    // Upper-band Dive 80 Hull Splitting leader tag pointing cleanly down to the delaminating carbon-fiber cylinder
    // Placed cleanly at ly = 64 px ABOVE the hull so it never overlaps the titanium nose dome OR y = 440..900 px!
    const kD = seg(t, 29.10, 29.60);
    if (kD > 0) {
      const dp = pts.titanDelam || [1320, 210, 0.5];
      if (dp[2] < 1) {
        const px = clamp(dp[0], 980, 1650);
        const py = clamp(dp[1], 130, 320);
        const lx = clamp(px - 110, 960, 1460);
        const ly = 64;

        g.strokeStyle = rgba(C.warm, 0.72 * kD * endDim);
        g.lineWidth = 1.0;
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(lx + 24, ly);
        g.lineTo(lx - 10, ly);
        g.stroke();

        g.fillStyle = rgba(C.warm, 0.96 * kD * endDim);
        g.beginPath();
        g.arc(px, py, 3.5, 0, Math.PI * 2);
        g.fill();

        const dt = 'DIVE 80 · HULL SPLITTING';
        g.font = `300 15px ${MONO}`;
        const wd = spacedW(dt, 1.8);
        const tx = lx - 18 - wd;
        quiet(tx - 16, ly - 18, wd + 32, 34, 0.65 * kD);
        scanWrite(dt, tx, ly + 5, `300 15px ${MONO}`, 1.8, C.warm, 0.98 * endDim, kD, 13);
        if (kD >= 1) pushText('s5-delam', dt, tx, ly - 10, tx + wd, ly + 10);
      }
    }

    // Ultra-subtle whisper-faint abyssal depth ticks on far margins ONLY (leaves center/cards 100% black!)
    g.strokeStyle = rgba(C.echo, 0.14 * endDim);
    g.lineWidth = 0.8;
    for (let y = 480; y <= 840; y += 120) {
      g.beginPath();
      g.moveTo(40, y); g.lineTo(52, y);
      g.moveTo(W - 40, y); g.lineTo(W - 52, y);
      g.stroke();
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
      quiet(x - 28, y - 34, w + 70, 54, 0.68 * a);
      g.strokeStyle = rgba(C.echo, 0.65 * a);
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

  function draw(t, shot, pts = {}, creep = null, wipeX = -1) {
    g.clearRect(0, 0, W, H);
    textsNow = [];
    g.textBaseline = 'alphabetic';

    if (shot === 'S1') ovS1(t, pts);
    if (shot === 'S2') ovS2(t, pts);
    if (shot === 'S3') ovS3(t, pts, creep);
    if (shot === 'S4') ovS4(t);
    if (shot === 'S5') ovS5(t, pts);

    // Subtle frame corner survey registration ticks
    const tickA = (shot === 'S5' ? 0.14 : 0.22);
    g.strokeStyle = rgba(C.mid, tickA);
    g.lineWidth = 0.8;
    for (const [x, y, sx, sy] of [[40, 40, 1, 1], [W - 40, 40, -1, 1], [40, H - 40, 1, -1], [W - 40, H - 40, -1, -1]]) {
      g.beginPath();
      g.moveTo(x, y + sy * 16);
      g.lineTo(x, y);
      g.lineTo(x + sx * 16, y);
      g.stroke();
    }

    // Bright 1 px scan-wipe front edge during S1->S2 and S2->S3 live wipes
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
