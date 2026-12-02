// 2D Canvas Instrument Overlay for Episode 3, Scene 2: "Flight 1282: Nineteen Minutes"
// Follows styles/dark-documentary/STYLE.md:
//   - Scan-bar text reveal (left-to-right clip with 1 px bright leading edge; no typewriter/pop)
//   - IBM Plex Sans 200 (title & large telemetry numbers), IBM Plex Sans 300 (subtitles), JetBrains Mono 300 (labels)
//   - Cold grey-white text hierarchy (#EEF2F6 / #C4CED8 / #96A2B0), echo #B3DBFF, warm #F2C48D (max 1/frame), red #FF8C78 (limits only)
//   - Persistent Live Altitude Profile spine during flight shots (0.0 - 53.6 s)
//   - Single-language English burned-in subtitles bottom-left + persistent NTSB AIR-25-04 source line
import { DUR, T, SUBTITLES, flightStateAt } from './timeline.js';

const W = 1920, H = 1080;
const SANS = '"Plex", sans-serif';
const MONO = '"JBM", monospace';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, k) => a + (b - a) * k;

const COL = {
  hi:   [238, 242, 246], // #EEF2F6
  mid:  [196, 206, 216], // #C4CED8
  lo:   [150, 162, 176], // #96A2B0
  echo: [179, 219, 255], // #B3DBFF
  warm: [242, 196, 141], // #F2C48D
  red:  [255, 140, 120], // #FF8C78
};
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${clamp(a).toFixed(3)})`;

export function createOverlay(canvas, pr = 1) {
  canvas.width = W * pr;
  canvas.height = H * pr;
  const g = canvas.getContext('2d');
  g.scale(pr, pr);

  let TEXTS_NOW = [];
  let CAM = null;

  const pushText = (id, text, x0, y0, x1, y1, pass = false) => {
    const obj = {
      id,
      text,
      x0: Math.round(clamp(x0, 0, W)),
      y0: Math.round(clamp(y0, 0, H)),
      x1: Math.round(clamp(x1, 0, W)),
      y1: Math.round(clamp(y1, 0, H)),
    };
    if (pass) obj.pass = true;
    TEXTS_NOW.push(obj);
  };

  function proj(v) {
    if (!CAM || !v) return [-999, -999, 2];
    const p = v.clone().project(CAM);
    return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z];
  }

  function spaced(txt, x, y, sp) {
    for (const ch of txt) {
      g.fillText(ch, x, y);
      x += g.measureText(ch).width + sp;
    }
    return x;
  }

  function spacedW(txt, sp) {
    if (!txt) return 0;
    let w = 0;
    for (const ch of txt) w += g.measureText(ch).width + sp;
    return Math.max(0, w - sp);
  }

  // Soft radial dark shadow patch for night legibility (never a hard boxy rectangle)
  function quiet(x, y, w, h, a = 0.72) {
    if (a <= 0.01) return;
    const cx = x + w / 2, cy = y + h / 2;
    g.save();
    g.translate(cx, cy);
    g.scale(Math.max(1, w * 0.62), Math.max(1, h * 0.78));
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

  // Dark translucent instrument plate when small readouts overlap detailed 3D geometry
  function plate(x, y, w, h, a = 0.78, borderCol = COL.echo) {
    if (a <= 0.01) return;
    g.save();
    g.fillStyle = `rgba(4,7,11,${(0.80 * a).toFixed(3)})`;
    g.beginPath();
    g.roundRect(x, y, w, h, 8);
    g.fill();
    g.strokeStyle = rgba(borderCol, 0.28 * a);
    g.lineWidth = 1;
    g.stroke();
    g.restore();
  }

  // Signature style invariant: every text is written by a left-to-right scan bar with a 1 px bright leading edge
  function scanWrite(txt, x, y, font, sp, col, a, k, edgeH = 14) {
    if (k <= 0 || a <= 0.005) return 0;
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
    if (k < 0.995) {
      const ea = Math.sin(Math.PI * clamp(k)) * 0.95;
      g.fillStyle = rgba([235, 246, 255], ea * Math.min(1, a * 1.25));
      g.fillRect(xe, y - edgeH * 1.05, 1.3, edgeH * 1.45);
    }
    return w;
  }

  // Block of scan-written lines with deterministic readcheck reporting
  function block(id, t, t0, t1, x, y, lines, { out = 0.15, bg = false } = {}) {
    if (t < t0 || t > t1 + out) return;
    const a = 1 - seg(t, t1, t1 + out);
    if (bg) {
      quiet(x - 24, y - 48, 520, lines.length * 46 + 40, 0.65 * a);
    }
    let yy = y;
    for (const [i, L] of lines.entries()) {
      const dly = L.delay ?? i * 0.14;
      const dur = L.dur ?? 0.36;
      const k = seg(t, t0 + dly, t0 + dly + dur);
      yy += L.dy ?? 0;
      const w = scanWrite(L.text, x, yy, L.font, L.sp ?? 1.5, L.col ?? COL.mid, (L.a ?? 0.95) * a, k, L.eh ?? 14);
      if (k >= 1 && a >= 0.99 && !L.skipCheck) {
        const eh = L.eh ?? 14;
        pushText(`${id}-${i}`, L.text, x, yy - eh, x + Math.max(20, w), yy + 6, !!L.pass);
      }
    }
  }

  // 3D-projected instrument leader line + scan-written tag
  function leaderTag(id, t, t0, t1, worldPt, dx, dy, title, sub = null, col = COL.hi, pass = false) {
    if (t < t0 || t > t1 + 0.18 || !worldPt) return;
    const [sx, sy, sz] = proj(worldPt);
    if (sz > 1 || sx < 40 || sx > W - 40 || sy < 40 || sy > H - 140) return;
    const a = 1 - seg(t, t1, t1 + 0.18);
    const k = seg(t, t0, t0 + 0.34);
    const lx = clamp(sx + dx, 80, W - 360);
    const ly = clamp(sy + dy, 80, H - 180);
    const right = dx >= 0;
    const armX = lx + (right ? 34 : -34);

    g.strokeStyle = rgba(col, 0.65 * k * a);
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(lx, ly);
    g.lineTo(armX, ly);
    g.stroke();

    g.fillStyle = rgba(col, 0.95 * k * a);
    g.beginPath();
    g.arc(sx, sy, 3.2, 0, Math.PI * 2);
    g.fill();

    g.font = `300 15px ${MONO}`;
    const wt = spacedW(title, 1.8);
    const tx = right ? armX + 8 : armX - 8 - wt;
    quiet(tx - 10, ly - 18, Math.max(wt, 180) + 24, sub ? 52 : 30, 0.55 * k * a);
    scanWrite(title, tx, ly + 5, `300 15px ${MONO}`, 1.8, col, 0.96 * a, k, 13);
    if (k >= 1 && a >= 0.99) {
      pushText(id, title, tx, ly - 12, tx + wt, ly + 8, pass);
    }
    if (sub) {
      const k2 = seg(t, t0 + 0.14, t0 + 0.48);
      g.font = `300 13px ${MONO}`;
      const ws = spacedW(sub, 1.4);
      const tx2 = right ? armX + 8 : armX - 8 - ws;
      scanWrite(sub, tx2, ly + 25, `300 13px ${MONO}`, 1.4, COL.mid, 0.90 * a, k2, 11);
      if (k2 >= 1 && a >= 0.99) {
        pushText(`${id}-sub`, sub, tx2, ly + 12, tx2 + ws, ly + 28, pass);
      }
    }
  }

  // ================= Live Altitude Profile Spine (Active from Frame 1 through Runway 28L, 0 - 53.6 s) =================
  function drawAltitudeProfile(t, alpha) {
    if (alpha <= 0.01) return;
    const X = 1316, Y = 772, PW = 528, PH = 216;
    plate(X, Y, PW, PH, alpha, COL.echo);

    const fs = flightStateAt(t);
    const px = X + 22, py = Y + 58, gw = PW - 44, gh = 112;
    const maxAlt = 18000;
    const toX = u => px + gw * clamp(u, 0, 1);
    const toY = alt => py + gh * (1 - clamp(alt / maxAlt, 0, 1));

    // Top instrument header & live PST clock
    g.font = `300 13px ${MONO}`;
    g.fillStyle = rgba(COL.mid, 0.92 * alpha);
    spaced('ALTITUDE PROFILE · AS1282', px, Y + 27, 1.8);
    g.font = `300 14px ${MONO}`;
    g.fillStyle = rgba(fs.warningOn ? COL.red : COL.hi, 0.96 * alpha);
    spaced(fs.clock, X + PW - 160, Y + 27, 1.4);

    // Subtle horizontal reference gridlines (0, 10,000, 16,320 ft)
    g.strokeStyle = rgba(COL.lo, 0.22 * alpha);
    g.lineWidth = 0.8;
    for (const refAlt of [0, 10000]) {
      const ry = toY(refAlt);
      g.beginPath();
      g.moveTo(px, ry);
      g.lineTo(px + gw, ry);
      g.stroke();
    }
    // Dashed 14,830 ft decompression line (ignites crimson once passing decompression!)
    const y14830 = toY(14830);
    const decActive = t >= T.warnPlug;
    g.save();
    g.setLineDash([4, 4]);
    g.strokeStyle = rgba(decActive ? COL.red : COL.lo, (decActive ? 0.65 : 0.25) * alpha);
    g.beginPath();
    g.moveTo(px, y14830);
    g.lineTo(px + gw, y14830);
    g.stroke();
    g.restore();

    // Right-aligned scale labels (only verified values — zero overlap with rising left edge of curve!)
    g.font = `300 11px ${MONO}`;
    g.fillStyle = rgba(decActive ? COL.red : COL.lo, 0.85 * alpha);
    spaced('14,830', px + gw - 52, y14830 - 5, 1.0);
    g.fillStyle = rgba(COL.lo, 0.72 * alpha);
    spaced('10,000', px + gw - 52, toY(10000) - 5, 1.0);
    spaced('0 FT', px + gw - 34, py + gh - 5, 1.0);

    // Faint ghost envelope of full flight (0 -> 53.6s)
    g.strokeStyle = rgba(COL.echo, 0.16 * alpha);
    g.lineWidth = 1.0;
    g.beginPath();
    for (let i = 0; i <= 120; i++) {
      const st = (i / 120) * 53.6;
      const s = flightStateAt(st);
      const gx = toX(s.u), gy = toY(s.altFt);
      i === 0 ? g.moveTo(gx, gy) : g.lineTo(gx, gy);
    }
    g.stroke();

    // Active live warm #F2C48D altitude curve up to current film time t
    g.strokeStyle = rgba(COL.warm, 0.96 * alpha);
    g.lineWidth = 2.1;
    g.beginPath();
    const steps = 120;
    for (let i = 0; i <= steps; i++) {
      const st = (i / steps) * Math.min(t, 53.6);
      const s = flightStateAt(st);
      const gx = toX(s.u), gy = toY(s.altFt);
      i === 0 ? g.moveTo(gx, gy) : g.lineTo(gx, gy);
    }
    g.stroke();

    // Milestone dots along the completed portion of the curve
    const dots = [
      { tAt: T.blast,     u: 0.34, alt: 14830, col: COL.red  },
      { tAt: T.peakHit,   u: 0.43, alt: 16320, col: COL.red  },
      { tAt: T.warnClear, u: 0.76, alt: 9050,  col: COL.echo },
      { tAt: T.touchdown, u: 0.985, alt: 0,    col: COL.echo },
    ];
    for (const d of dots) {
      if (t < d.tAt) continue;
      const dx = toX(d.u), dy = toY(d.alt);
      g.fillStyle = rgba(d.col, 0.95 * alpha);
      g.beginPath();
      g.arc(dx, dy, 3.6, 0, Math.PI * 2);
      g.fill();
    }

    // Current live aircraft position dot + vertical pulse hairline
    const cx = toX(fs.u), cy = toY(fs.altFt);
    g.strokeStyle = rgba(COL.warm, 0.38 * alpha);
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(cx, py);
    g.lineTo(cx, py + gh);
    g.stroke();
    g.fillStyle = rgba([255, 240, 220], alpha);
    g.beginPath();
    g.arc(cx, cy, 4.5, 0, Math.PI * 2);
    g.fill();

    // Bottom status strip inside profile: Live Altitude + Cabin Status
    const altStr = `${Math.round(fs.altFt / 10) * 10}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' FT';
    g.font = `200 28px ${SANS}`;
    g.fillStyle = rgba(COL.hi, 0.96 * alpha);
    spaced(altStr, px, Y + PH - 14, 0.8);

    const statusTxt = t >= T.touchdown
      ? 'RWY 28L · SAFE TOUCHDOWN'
      : t >= T.warnClear
        ? 'CABIN ALT CLEARED · 10.48 PSI'
        : fs.warningOn
          ? 'CABIN ALT WARNING'
          : 'CLIMBING · PDX → ONT';
    const statusCol = fs.warningOn ? COL.red : (t >= T.warnClear ? COL.echo : COL.mid);
    g.font = `300 12px ${MONO}`;
    const sw = spacedW(statusTxt, 1.4);
    g.fillStyle = rgba(statusCol, 0.95 * alpha);
    spaced(statusTxt, X + PW - 22 - sw, Y + PH - 18, 1.4);
  }

  // ================= Burned-In Subtitles + Persistent Source Tag =================
  function drawSubtitles(t) {
    // Persistent forensic source line bottom-left (clear of all subtitles)
    const srcA = seg(t, 0.1, 0.6) * (1 - 0.55 * seg(t, T.fadeEcho, DUR));
    g.font = `300 13px ${MONO}`;
    g.fillStyle = rgba(COL.lo, 0.82 * srcA);
    spaced('FORENSIC RECONSTRUCTION · NTSB AIR-25-04 · JAN 5, 2024 PST', 112, 1044, 1.5);

    for (const s of SUBTITLES) {
      if (t < s.t0 || t > s.t1) continue;
      const a = seg(t, s.t0, s.t0 + 0.14) * (1 - seg(t, s.t1 - 0.16, s.t1));
      if (a <= 0.01) continue;
      const X = 112;
      const two = s.lines.length > 1;
      const y0 = two ? 954 : 986;
      const y1 = 994;
      quiet(X - 30, y0 - 38, 1020, two ? 96 : 62, 0.68 * a);
      // 1 px echo vertical hairline anchoring subtitle block (STYLE.md §4)
      g.strokeStyle = rgba(COL.echo, 0.62 * a);
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(X - 18, y0 - 24);
      g.lineTo(X - 18, (two ? y1 : y0) + 8);
      g.stroke();

      g.font = `300 29px ${SANS}`;
      g.fillStyle = rgba(COL.hi, 0.97 * a);
      spaced(s.lines[0], X, y0, 0.4);
      if (two) spaced(s.lines[1], X, y1, 0.4);
    }
  }

  // ================= Per-Shot Telemetry Overlays =================
  function drawShotOverlays(t, shotId, meta) {
    // Shot 1 (0.00 - 7.60 s): Live PDX Radar Departure
    if (shotId === 'S1') {
      block('s1-title', t, 0.10, T.s2 - 0.25, 84, 128, [
        { text: 'Flight 1282', font: `200 62px ${SANS}`, sp: 1.2, col: COL.hi, eh: 50, dur: 0.45 },
        { text: 'ALASKA AIRLINES · N704AL · 510 FLIGHT HRS', font: `300 14px ${MONO}`, sp: 1.8, dy: 42, col: COL.mid, delay: 0.22 },
        { text: '17:07 PST · TAKEOFF PDX → ONT', font: `300 14px ${MONO}`, sp: 1.8, dy: 26, col: COL.warm, delay: 0.40 },
      ], { bg: true });

      leaderTag('s1-pdx', t, 0.35, T.s2 - 0.3, meta.ptPDX, 72, 48, 'PDX · PORTLAND', 'RUNWAY 28R DEPARTURE', COL.echo);
      leaderTag('s1-jet', t, 1.40, T.s2 - 0.3, meta.aircraftPos, -155, -72, 'AS1282 · N704AL', 'CLIMBING SW', COL.warm);
    }

    // Shot 2 (7.60 - 12.40 s): Climb Passing 14,830 ft
    if (shotId === 'S2') {
      block('s2-alt', t, T.s2 + 0.15, T.s3 - 0.12, 84, 134, [
        { text: '~17:13 PST', font: `300 15px ${MONO}`, sp: 2.2, col: COL.red, dur: 0.30 },
        { text: '14,830 FT', font: `200 72px ${SANS}`, sp: 1.0, dy: 68, col: t >= T.warnPlug ? COL.red : COL.hi, eh: 56, delay: 0.12, dur: 0.36 },
        { text: 'LEFT MED PLUG · ROW 26', font: `300 14px ${MONO}`, sp: 1.8, dy: 32, col: COL.mid, delay: 0.26 },
      ], { bg: true });

      leaderTag('s2-plug', t, T.s2 + 0.55, T.s3 - 0.15, meta.breachWorld, -135, -88, 'LEFT MED PLUG', 'SEPARATION AT 14,830 FT', t >= T.warnPlug ? COL.red : COL.warm);
    }

    // Shot 3 (12.40 - 18.60 s): Flight-Deck Decompression Blast
    if (shotId === 'S3') {
      // Subtle shock flash right at decompression impact (12.48 s)
      const f = Math.exp(-Math.max(0, t - T.blast) * 8.0) * (t >= T.blast ? 1 : 0);
      if (f > 0.01) {
        g.fillStyle = `rgba(210,232,255,${(0.18 * f).toFixed(3)})`;
        g.fillRect(0, 0, W, H);
      }

      block('s3-warn', t, T.s3 + 0.15, T.s4 - 0.25, 84, 128, [
        { text: 'RAPID DECOMPRESSION', font: `300 16px ${MONO}`, sp: 2.4, col: COL.red, dur: 0.30 },
        { text: '14,830 FT', font: `200 68px ${SANS}`, sp: 1.0, dy: 66, col: COL.hi, eh: 54, delay: 0.10, dur: 0.34 },
        { text: 'FLIGHT-DECK DOOR FORCED OPEN', font: `300 14px ${MONO}`, sp: 1.8, dy: 32, col: COL.mid, delay: 0.22 },
      ], { bg: true });

      leaderTag('s3-door', t, T.doorHitStop + 0.15, T.s4 - 0.25, meta.doorTagPt, -130, -85, 'COCKPIT DOOR', 'FORCED OPEN BY BLAST', COL.echo);
      leaderTag('s3-o2', t, T.blast + 0.85, T.s4 - 0.25, meta.maskTagPt, 130, -60, 'OXYGEN MASKS', 'DEPLOYED IN CABIN', COL.warm);
    }

    // Shot 4 (18.60 - 25.80 s): Peak 16,320 ft & Emergency Descent
    if (shotId === 'S4') {
      block('s4-peak', t, T.s4 + 0.25, T.s5 - 0.25, 84, 128, [
        { text: '17:13:41 PST · PEAK ALTITUDE', font: `300 15px ${MONO}`, sp: 2.2, col: COL.red, dur: 0.34 },
        { text: '16,320 FT', font: `200 78px ${SANS}`, sp: 1.0, dy: 72, col: COL.hi, eh: 60, delay: 0.14, dur: 0.38 },
        { text: 'EMERGENCY DESCENT INITIATED', font: `300 14px ${MONO}`, sp: 1.8, dy: 34, col: COL.mid, delay: 0.30 },
      ], { bg: true });

      leaderTag('s4-breach', t, T.s4 + 0.65, T.s5 - 0.25, meta.breachWorld, -150, -90, 'MED PLUG MISSING', 'CABIN OPEN TO SLIPSTREAM', COL.red);
    }

    // Shot 5 (25.80 - 34.40 s): Macro 3D MCP Autopilot Dial (23,000 -> 10,000 ft)
    if (shotId === 'S5') {
      // Perspective-mapped glowing digital altitude readout inside the 3D recessed MCP window!
      if (meta.winWorld && meta.winWorld.length === 4) {
        const q = meta.winWorld.map(v => proj(v));
        if (q.every(p => p[2] < 1)) {
          const [p0, p1, , p3] = q;
          const dw = 300, dh = 80;
          g.save();
          g.setTransform(
            pr * (p1[0] - p0[0]) / dw, pr * (p1[1] - p0[1]) / dw,
            pr * (p3[0] - p0[0]) / dh, pr * (p3[1] - p0[1]) / dh,
            pr * p0[0], pr * p0[1],
          );
          g.fillStyle = 'rgba(18, 12, 6, 0.92)';
          g.fillRect(0, 0, dw, dh);
          const locked = t >= T.dialEnd;
          g.font = `300 56px ${MONO}`;
          g.fillStyle = locked ? 'rgba(179, 219, 255, 0.98)' : 'rgba(242, 196, 141, 0.98)';
          const dig = String(meta.selAlt).padStart(5, ' ');
          spaced(dig, 28, 58, 7.5);
          // Subtle recessed bezel highlight
          g.strokeStyle = locked ? 'rgba(179,219,255,0.65)' : 'rgba(242,196,141,0.65)';
          g.lineWidth = 2;
          g.strokeRect(2, 2, dw - 4, dh - 4);
          g.restore();
          g.setTransform(pr, 0, 0, pr, 0, 0);
        }
      }

      block('s5-mcp', t, T.s5 + 0.25, T.s6 - 0.25, 84, 128, [
        { text: '17:13:56 PST · AUTOPILOT MCP', font: `300 15px ${MONO}`, sp: 2.2, col: COL.warm, dur: 0.34 },
        { text: '23,000 → 10,000 FT', font: `200 62px ${SANS}`, sp: 1.0, dy: 64, col: COL.hi, eh: 50, delay: 0.14, dur: 0.38 },
        { text: 'TARGET: BREATHABLE ALTITUDE', font: `300 14px ${MONO}`, sp: 1.8, dy: 32, col: COL.mid, delay: 0.28 },
      ], { bg: true });

      leaderTag('s5-knob', t, T.s5 + 0.65, T.s6 - 0.30, meta.knobWorld, 150, 56, 'ALTITUDE SELECTOR', 'DIALED −13,000 FT', COL.warm);
    }

    // Shot 6 (34.40 - 43.20 s): Live Radar Return Turn North & Cabin Alt Warning Clears
    if (shotId === 'S6') {
      // Beat 6a: 17:16:56 Turn north to PDX (upper-left)
      block('s6-turn', t, T.s6 + 0.25, T.warnClear - 0.15, 84, 128, [
        { text: '17:16:56 PST', font: `300 16px ${MONO}`, sp: 2.2, col: COL.warm, dur: 0.30 },
        { text: 'TURN NORTH TO PDX', font: `200 54px ${SANS}`, sp: 1.2, col: COL.hi, dy: 58, eh: 44, delay: 0.12, dur: 0.36 },
        { text: 'EMERGENCY RETURN VECTOR', font: `300 14px ${MONO}`, sp: 1.8, dy: 30, col: COL.mid, delay: 0.26 },
      ], { bg: true });

      // Beat 6b: 17:18:05 Cabin Altitude Warning Clears (9,050 ft / 10.48 psi) — swaps cleanly at T.warnClear!
      block('s6-clear', t, T.warnClear + 0.05, T.s7 - 0.20, 84, 128, [
        { text: '17:18:05 PST · WARNING CLEARED', font: `300 16px ${MONO}`, sp: 2.2, col: COL.echo, dur: 0.28 },
        { text: '9,050 FT · 10.48 PSI', font: `200 56px ${SANS}`, sp: 1.0, dy: 60, col: COL.hi, eh: 46, delay: 0.10, dur: 0.34 },
        { text: 'BREATHABLE AIR RESTORED', font: `300 14px ${MONO}`, sp: 1.8, dy: 32, col: COL.echo, delay: 0.18, dur: 0.28 },
      ], { bg: true });

      leaderTag('s6-pdx', t, T.s6 + 0.45, T.s7 - 0.3, meta.ptPDX, 88, -58, 'PDX · RUNWAY 28L', 'RETURN DESTINATION', COL.echo);
      if (t < T.warnClear) {
        leaderTag('s6-north', t, T.turnNorth, T.warnClear - 0.15, meta.ptTurnNorth, -145, 58, '17:16:56 TURN NORTH', null, COL.warm);
      } else {
        leaderTag('s6-clr', t, T.warnClear + 0.10, T.s7 - 0.3, meta.ptClear, -145, 58, '17:18:05 · 9,050 FT', '10.48 PSI', COL.echo);
      }
    }

    // Shot 7 (43.20 - 53.60 s): PDX Runway 28L Approach & Safe Touchdown
    if (shotId === 'S7') {
      block('s7-rwy', t, T.s7 + 0.30, T.s8 - 0.25, 84, 128, [
        { text: '17:26:46 PST · PDX PORTLAND', font: `300 15px ${MONO}`, sp: 2.2, col: COL.echo, dur: 0.32 },
        { text: 'RUNWAY 28L', font: `200 72px ${SANS}`, sp: 1.2, dy: 68, col: COL.hi, eh: 56, delay: 0.14, dur: 0.38 },
        { text: 'N704AL · SAFE TOUCHDOWN', font: `300 14px ${MONO}`, sp: 1.8, dy: 32, col: COL.mid, delay: 0.28 },
      ], { bg: true });

      // Outcome summary stamps cleanly right after main-gear touchdown (48.60 s)
      block('s7-out', t, T.touchdown + 0.15, T.s8 - 0.25, 84, 310, [
        { text: '8 MINOR INJURIES', font: `300 17px ${MONO}`, sp: 2.2, col: COL.warm, dur: 0.30 },
        { text: '0 FATALITIES', font: `300 17px ${MONO}`, sp: 2.2, dy: 28, col: COL.echo, delay: 0.18, dur: 0.30 },
      ], { bg: true });
    }

    // Shot 8 (53.60 - 59.70 s): Portland Suburban Backyard Discovery (Near-Silence #1 at 59.07-59.67s)
    if (shotId === 'S8') {
      block('s8-yard', t, T.s8 + 0.30, T.s9 - 0.20, 84, 128, [
        { text: 'JAN 5, 2024 · THAT NIGHT', font: `300 15px ${MONO}`, sp: 2.2, col: COL.mid, dur: 0.32 },
        { text: 'PORTLAND BACKYARD', font: `200 54px ${SANS}`, sp: 1.2, dy: 58, col: COL.hi, eh: 44, delay: 0.14, dur: 0.36 },
        { text: 'MED PLUG RECOVERED INTACT', font: `300 14px ${MONO}`, sp: 1.8, dy: 30, col: COL.warm, delay: 0.28 },
      ], { bg: true });

      leaderTag('s8-plug', t, T.plugReveal + 0.15, T.s9 - 0.20, meta.plugWorld, 150, -86, 'LEFT MED DOOR PLUG', 'NO IMPACT FRAGMENTATION', COL.warm);
    }

    // Shot 9 (59.70 - 75.00 s): Signature Shot — Macro Forensic MED Plug Frame & Four Unmarred Bolt Bores
    if (shotId === 'S9') {
      // Phase A (59.70 - 67.20 s): Intact paint witness marks inside the 4 retention bolt bores (sits cleanly above frame!)
      block('s9-paint', t, T.s9 + 0.25, T.boltsVanish - 0.20, 84, 92, [
        { text: 'FORENSIC FRAME INSPECTION', font: `300 15px ${MONO}`, sp: 2.2, col: COL.warm, dur: 0.32 },
        { text: 'INTACT PAINT MARKS', font: `200 54px ${SANS}`, sp: 1.2, dy: 56, col: COL.hi, eh: 44, delay: 0.14, dur: 0.38 },
        { text: 'ZERO THREAD SHEAR · NO FRACTURE', font: `300 14px ${MONO}`, sp: 1.8, dy: 30, col: COL.mid, delay: 0.28 },
      ], { bg: true });

      // Leader tags pointing directly to upper guide-track bores during macro glide (in clean black space!)
      if (meta.boreWorld && t < T.boltsVanish - 0.15) {
        const ul = meta.boreWorld[0], ur = meta.boreWorld[1];
        leaderTag('s9-ul', t, 60.45, 65.8, ul.pos, -155, 86, 'UPPER GUIDE BORE · FWD', 'UNMARRED PRIMER RING', COL.warm);
        leaderTag('s9-ur', t, 62.60, 66.8, ur.pos,  140, 86, 'UPPER GUIDE BORE · AFT', 'ZERO SHEAR MARKS', COL.warm);
      }

      // Phase B (67.40 - 74.70 s): 0 OF 4 BOLTS INSTALLED -> Axial Pull-Back Paradox
      block('s9-zero', t, T.boltsVanish + 0.05, DUR - 0.25, 68, 108, [
        { text: 'NTSB AIR-25-04 FINDING', font: `300 15px ${MONO}`, sp: 2.0, col: COL.red, dur: 0.28 },
        { text: '0 OF 4 BOLTS', font: `200 58px ${SANS}`, sp: 1.0, dy: 58, col: COL.red, eh: 48, delay: 0.10, dur: 0.34 },
        { text: 'NEVER INSTALLED AT FACTORY', font: `300 14px ${MONO}`, sp: 1.6, dy: 30, col: COL.hi, delay: 0.24 },
      ], { bg: true });

      // 4 concise crimson bore tags once plug has pulled clear of margins (69.6 - 74.5 s — ZERO overlap with 0 OF 4 BOLTS or 153 FLIGHTS!)
      if (meta.boreWorld && t >= 69.60 && t < DUR - 0.4) {
        leaderTag('s9-b0', t, 69.60, DUR - 0.4, meta.boreWorld[0].pos, -68,   28, 'BOLT 1 · MISSING', null, COL.red, true);
        leaderTag('s9-b1', t, 69.75, DUR - 0.4, meta.boreWorld[1].pos,  72,   -8, 'BOLT 2 · MISSING', null, COL.red, true);
        leaderTag('s9-b2', t, 69.90, DUR - 0.4, meta.boreWorld[2].pos, -68,  -18, 'BOLT 3 · MISSING', null, COL.red, true);
        leaderTag('s9-b3', t, 70.05, DUR - 0.4, meta.boreWorld[3].pos,  72,  -78, 'BOLT 4 · MISSING', null, COL.red, true);
      }

      // Closing paradox readout bottom-right (cleanly clear of plug, BOLT 4, and subtitles!)
      block('s9-paradox', t, T.pullBack + 0.20, DUR - 0.15, 1384, 836, [
        { text: '153 FLIGHTS', font: `200 74px ${SANS}`, sp: 1.0, col: COL.hi, eh: 58, dur: 0.42 },
        { text: '0 RETENTION BOLTS', font: `300 16px ${MONO}`, sp: 2.2, dy: 34, col: COL.red, delay: 0.18, dur: 0.34 },
        { text: 'HOW DID IT STAY SHUT?', font: `300 16px ${MONO}`, sp: 2.0, dy: 28, col: COL.echo, delay: 0.36, dur: 0.34 },
      ], { bg: true });
    }
  }

  function renderOverlay(t, shotId, cam, meta, wipeInfo) {
    CAM = cam;
    TEXTS_NOW = [];
    g.clearRect(0, 0, W, H);
    g.textBaseline = 'alphabetic';

    drawShotOverlays(t, shotId, meta || {});

    // Live Altitude Profile Spine active from Frame 1 through Runway 28L (exits cleanly at S8 vertical sweep!)
    const profA = t < T.s8 - 0.28 ? 1.0 : 1.0 - seg(t, T.s8 - 0.28, T.s8 + 0.18);
    drawAltitudeProfile(t, profA);

    // Subtle radar-instrument framing corner ticks
    const tickA = 0.22 * (1 - 0.6 * seg(t, T.fadeEcho, DUR));
    g.strokeStyle = rgba([200, 215, 232], tickA);
    g.lineWidth = 0.9;
    for (const [x, y, sx, sy] of [[36, 36, 1, 1], [W - 36, 36, -1, 1], [36, H - 36, 1, -1], [W - 36, H - 36, -1, -1]]) {
      g.beginPath();
      g.moveTo(x, y + sy * 16);
      g.lineTo(x, y);
      g.lineTo(x + sx * 16, y);
      g.stroke();
    }

    // Live 2-renderer scan wipe leading 1 px bright edge + trail glow
    if (wipeInfo) {
      if (wipeInfo.dir === 'tb') {
        const y = wipeInfo.pos;
        const gr = g.createLinearGradient(0, y - 54, 0, y);
        gr.addColorStop(0, 'rgba(179,219,255,0)');
        gr.addColorStop(1, 'rgba(210,235,255,0.16)');
        g.fillStyle = gr;
        g.fillRect(0, y - 54, W, 54);
        g.fillStyle = 'rgba(235,246,255,0.92)';
        g.fillRect(0, y - 0.7, W, 1.5);
      } else {
        const x = wipeInfo.pos;
        const gr = g.createLinearGradient(x - 60, 0, x, 0);
        gr.addColorStop(0, 'rgba(179,219,255,0)');
        gr.addColorStop(1, 'rgba(210,235,255,0.16)');
        g.fillStyle = gr;
        g.fillRect(x - 60, 0, 60, H);
        g.fillStyle = 'rgba(235,246,255,0.92)';
        g.fillRect(x - 0.7, 0, 1.5, H);
      }
    }

    drawSubtitles(t);

    // Gentle dark settle over final 0.55 s (echoes fade gracefully, never a hard black cut)
    const endDim = seg(t, DUR - 0.55, DUR);
    if (endDim > 0) {
      g.fillStyle = `rgba(0,0,0,${(endDim * endDim * 0.55).toFixed(3)})`;
      g.fillRect(0, 0, W, H);
    }
  }

  return {
    renderOverlay,
    getTexts: () => TEXTS_NOW.map(o => ({ ...o })),
  };
}
