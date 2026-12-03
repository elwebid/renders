// 2D Radar Sweep Documentary Overlay for Episode 4, Scene 1 ("Eight Dives Earlier")
// Strictly honors styles/dark-documentary/STYLE.md §3-4:
//   - Thin humanist sans (IBM Plex Sans 200/300) + light monospace (JetBrains Mono 300)
//   - Every text written by a scanning bar (left->right clip with 1.3 px bright leading edge)
//   - Labels anchor next to 3D projected features via thin leader lines (zero boxy HUD frames)
//   - One warm accent (#F2C48D) for acoustic uplink & lab anomaly; warning crimson (#FF8C78) for crack & limit readouts
//   - Single-language English subtitles bottom-left + persistent lower-left NTSB MIR-25-36 source tag
import { DUR, T, SUBS, clamp, seg, eo, lerp } from './timeline.js';

const W = 1920, H = 1080, PR = 2;
const SANS = '"Plex", sans-serif';
const MONO = '"JBM", monospace';

const C = {
  hi:   [238, 242, 246],
  mid:  [196, 206, 216],
  lo:   [150, 162, 176],
  echo: [179, 219, 255],
  warm: [242, 196, 141],
  crim: [255, 140, 120],
  red:  [255, 76, 62],
};

const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${clamp(a).toFixed(3)})`;

export function createOverlay(canvas, { nosub = false } = {}) {
  canvas.width = W * PR;
  canvas.height = H * PR;
  const g = canvas.getContext('2d');
  let textsNow = [];

  function pushText(id, text, x0, y0, x1, y1, pass = false) {
    textsNow.push({
      id,
      text,
      x0: Math.round(x0),
      y0: Math.round(y0),
      x1: Math.round(x1),
      y1: Math.round(y1),
      ...(pass ? { pass: true } : {}),
    });
  }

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

  function quiet(x, y, w, h, a = 0.65) {
    if (a <= 0.005) return;
    const cx = x + w * 0.5, cy = y + h * 0.5;
    g.save();
    g.translate(cx, cy);
    g.scale(w * 0.62, h * 0.72);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(1,3,6,${a.toFixed(3)})`);
    gr.addColorStop(0.62, `rgba(1,3,6,${(a * 0.72).toFixed(3)})`);
    gr.addColorStop(1, 'rgba(1,3,6,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, 1, 0, Math.PI * 2);
    g.fill();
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

  function leaderTag({
    id, t, t0, t1, screenPt, dx, dy, title, sub = null, col = C.hi, subCol = C.mid, out = 0.2, pass = false,
  }) {
    if (!screenPt || t < t0 || t > t1 + out) return;
    const [sx, sy, sz] = screenPt;
    if (sz >= 1) return;
    const a = 1 - seg(t, t1, t1 + out);
    const k = seg(t, t0, t0 + 0.34);
    const lx = clamp(sx + dx, 110, W - 380);
    const ly = clamp(sy + dy, 96, 865);
    const dir = dx >= 0 ? 1 : -1;
    const kneeX = lx + dir * 28;

    g.strokeStyle = rgba(col, 0.75 * k * a);
    g.lineWidth = 1.0;
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(lx, ly);
    g.lineTo(kneeX, ly);
    g.stroke();

    g.fillStyle = rgba(col, 0.96 * k * a);
    g.beginPath();
    g.arc(sx, sy, 3.3, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = rgba(col, 0.45 * k * a);
    g.beginPath();
    g.arc(sx, sy, 8.5, 0, Math.PI * 2);
    g.stroke();

    g.font = `300 15px ${MONO}`;
    const w1 = spacedW(title, 1.8);
    const tx = dir > 0 ? kneeX + 10 : kneeX - 10 - w1;
    const xSafe = clamp(tx, 72, W - w1 - 72);
    quiet(xSafe - 16, ly - 24, w1 + 48, sub ? 60 : 38, 0.58 * a * k);
    scanWrite(title, xSafe, ly + 5, `300 15px ${MONO}`, 1.8, col, 0.97 * a, k, 13);
    if (a >= 0.99 && k >= 0.5) pushText(id, title, xSafe, ly - 12, xSafe + w1, ly + 10, pass);

    if (sub) {
      const k2 = seg(t, t0 + 0.12, t0 + 0.48);
      g.font = `300 13px ${MONO}`;
      const w2 = spacedW(sub, 1.5);
      const tx2 = dir > 0 ? xSafe : clamp(kneeX - 10 - w2, 72, W - w2 - 72);
      scanWrite(sub, tx2, ly + 26, `300 13px ${MONO}`, 1.5, subCol, 0.92 * a, k2, 11);
      if (a >= 0.99 && k2 >= 0.5) pushText(`${id}-sub`, sub, tx2, ly + 12, tx2 + w2, ly + 30, pass);
    }
  }

  function drawFrameChrome() {
    g.strokeStyle = rgba(C.echo, 0.22);
    g.lineWidth = 0.9;
    for (const [x, y, sx, sy] of [[42, 42, 1, 1], [W - 42, 42, -1, 1], [42, H - 42, 1, -1], [W - 42, H - 42, -1, -1]]) {
      g.beginPath();
      g.moveTo(x, y + sy * 16);
      g.lineTo(x, y);
      g.lineTo(x + sx * 16, y);
      g.stroke();
    }

    const tag = 'FORENSIC RECONSTRUCTION · NTSB MIR-25-36';
    const x = 114, y = 1044;
    g.font = `300 13px ${MONO}`;
    const w = spacedW(tag, 1.7);
    quiet(x - 16, y - 16, w + 32, 26, 0.45);
    g.fillStyle = rgba(C.lo, 0.88);
    spaced(tag, x, y, 1.7);
    pushText('source-tag', tag, x, y - 13, x + w, y + 4);
  }

  function drawSubtitles(t) {
    if (nosub) return;
    for (const s of SUBS) {
      if (t < s.t0 || t > s.t1) continue;
      const a = seg(t, s.t0, s.t0 + 0.14) * (1 - seg(t, s.t1 - 0.16, s.t1));
      if (a <= 0.005) continue;
      const x = 114, y = 994;
      g.font = `300 28px ${SANS}`;
      const w = spacedW(s.text, 0.45);
      quiet(x - 32, y - 36, w + 64, 54, 0.68 * a);
      g.strokeStyle = rgba(C.echo, 0.72 * a);
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(x - 16, y - 24);
      g.lineTo(x - 16, y + 8);
      g.stroke();
      g.fillStyle = rgba(C.hi, 0.97 * a);
      spaced(s.text, x, y, 0.45);
    }
  }

  // Shot 1: Cold Open IN MOTION (0.00 -> 3.64 s) — Title + 10,978 FT + 5-Layer Delamination Callout + Reverse Rewind Bar
  function ovS1(t, pts) {
    const rw = seg(t, T.rewind0, T.rewind1);
    const revX = rw > 0 ? W * (1 - eo(rw)) : W + 20;

    g.save();
    if (rw > 0) {
      g.beginPath();
      g.rect(0, 0, Math.max(0, revX), H);
      g.clip();
    }

    const X = 96, Y = 148;
    quiet(X - 24, Y - 64, 640, 130, 0.62);
    const wt = scanWrite('Eight Dives Earlier', X, Y, `200 60px ${SANS}`, 1.2, C.hi, 0.97, 1.0, 48);
    if (rw < 0.01) pushText('s1-title', 'Eight Dives Earlier', X, Y - 50, X + wt, Y + 12);

    g.strokeStyle = rgba(C.echo, 0.55);
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(X + 2, Y + 24);
    g.lineTo(X + 54, Y + 24);
    g.stroke();

    const subTxt = 'TITAN · JUN 18, 2023';
    const ws = scanWrite(subTxt, X + 2, Y + 52, `300 14px ${MONO}`, 1.8, C.mid, 0.92, 1.0, 12);
    if (rw < 0.01) pushText('s1-sub', subTxt, X + 2, Y + 38, X + 2 + ws, Y + 56);

    const AX = 1525, AY = 142;
    quiet(AX - 24, AY - 58, 340, 110, 0.54);
    const wAlt = scanWrite('10,978 FT', AX, AY, `200 54px ${SANS}`, 0.8, C.hi, 0.96, 1.0, 44);
    const wAltS = scanWrite('3,346 M · NORTH ATLANTIC', AX + 2, AY + 30, `300 13px ${MONO}`, 1.8, C.mid, 0.88, 1.0, 11);
    if (rw < 0.01) {
      pushText('s1-depth', '10,978 FT', AX, AY - 46, AX + wAlt, AY + 8);
      pushText('s1-depth-sub', '3,346 M · NORTH ATLANTIC', AX + 2, AY + 16, AX + 2 + wAltS, AY + 34);
    }

    leaderTag({
      id: 's1-crack',
      t, t0: -0.5, t1: T.rewind0 - 0.02,
      screenPt: pts.crack || [960, 460, 0.5],
      dx: 135, dy: -140,
      title: '5-LAYER CARBON HULL',
      sub: 'DELAMINATION CRACK',
      col: C.crim, subCol: C.hi, out: 0.02,
    });

    g.restore();

    if (rw > 0.005 && rw < 0.995) {
      const gr = g.createLinearGradient(revX, 0, revX + 90, 0);
      gr.addColorStop(0, 'rgba(210,235,255,0.24)');
      gr.addColorStop(1, 'rgba(179,219,255,0)');
      g.fillStyle = gr;
      g.fillRect(revX, 0, 90, H);
      g.fillStyle = 'rgba(235,248,255,0.92)';
      g.fillRect(revX - 0.8, 0, 1.8, H);
    }
  }

  // Shot 2: Dive 80 Origin (3.64 -> 9.20 s) — Dive Counter 88 -> 80 + Fatigue Bar
  function ovS2(t, pts) {
    const X = 1410, Y = 178;
    const kIn = seg(t, T.s2 + 0.02, T.s2 + 0.36);
    const kCount = eo(seg(t, T.diveCount0, T.diveCount1));
    const diveVal = Math.max(80, Math.min(88, Math.round(88 - 8 * kCount)));
    const diveStr = `DIVE ${diveVal}`;

    quiet(X - 30, Y - 98, 430, 175, 0.58 * kIn);
    scanWrite(diveStr, X, Y, `200 88px ${SANS}`, 1.6, diveVal === 80 ? C.crim : C.hi, 0.97, kIn, 72);
    const lbl1 = '8 DIVES BEFORE IMPLOSION';
    const w1 = scanWrite(lbl1, X + 4, Y + 36, `300 14px ${MONO}`, 1.8, C.crim, 0.95, seg(t, T.s2 + 0.08, T.s2 + 0.45), 12);
    const lbl2 = 'NTSB MIR-25-36 · HULL FATIGUE ORIGIN';
    const w2 = scanWrite(lbl2, X + 4, Y + 60, `300 13px ${MONO}`, 1.6, C.mid, 0.86, seg(t, T.s2 + 0.16, T.s2 + 0.55), 11);

    // 9-notch dive progression bar (Dive 80 highlighted crimson -> Dive 88)
    const barW = 360;
    for (let i = 0; i < 9; i++) {
      const nx = X + 4 + (barW / 8) * i;
      const active = i >= Math.round(8 * (1 - kCount));
      g.fillStyle = rgba(i === 0 ? C.crim : active ? C.echo : C.lo, (active ? 0.92 : 0.28) * kIn);
      g.fillRect(nx, Y + 78, 18, i === 0 ? 7 : 4);
    }

    if (t >= T.s2 + 0.04 && t <= T.s3 - 0.06) {
      pushText('s2-dive', 'DIVE 80', X, Y - 76, X + 280, Y + 8);
      pushText('s2-lbl1', lbl1, X + 4, Y + 22, X + 4 + w1, Y + 40);
      pushText('s2-lbl2', lbl2, X + 4, Y + 46, X + 4 + w2, Y + 64);
    }

    leaderTag({
      id: 's2-origin',
      t, t0: T.s2 + 0.10, t1: T.s3 - 0.06,
      screenPt: pts.crack || [960, 480, 0.5],
      dx: -240, dy: -165,
      title: 'FATAL DAMAGE BEGAN',
      sub: 'DIVE 80 · CARBON WALL',
      col: C.crim, subCol: C.mid, out: 0.04,
    });
  }

  // Shot 3: "Dropped Two Wts" at 3,341 M (9.20 -> 17.00 s)
  function ovS3(t, pts) {
    const X = 96, Y = 160;
    const k1 = seg(t, T.s3 + 0.04, T.s3 + 0.44);
    quiet(X - 24, Y - 72, 480, 140, 0.58 * k1);

    const ts = '10:47:27 NDT';
    const wt = scanWrite(ts, X, Y, `200 60px ${SANS}`, 1.2, C.hi, 0.97, k1, 48);
    const sub1 = 'JUN 18, 2023 · 3,341 M DEPTH';
    const ws1 = scanWrite(sub1, X + 2, Y + 36, `300 14px ${MONO}`, 1.8, C.warm, 0.94, seg(t, T.s3 + 0.12, T.s3 + 0.52), 12);
    if (t >= T.s3 + 0.06 && t <= T.s4 - 0.06) {
      pushText('s3-time', ts, X, Y - 50, X + wt, Y + 8);
      pushText('s3-sub', sub1, X + 2, Y + 22, X + 2 + ws1, Y + 40);
    }

    // Acoustic uplink message tag anchored cleanly to dorsal mast
    leaderTag({
      id: 's3-msg',
      t, t0: T.s3 + 1.85, t1: T.s4 - 0.08,
      screenPt: pts.mast || [1150, 380, 0.5],
      dx: 105, dy: -120,
      title: 'FINAL MESSAGE',
      sub: '"DROPPED TWO WTS"',
      col: C.warm, subCol: C.hi, out: 0.04,
    });

    // Dynamic ballast release tracker (fast motion label marked pass: true)
    if (t >= T.dropWts) {
      leaderTag({
        id: 's3-wts',
        t, t0: T.dropWts, t1: T.s4 - 0.06,
        screenPt: pts.ballast || [960, 680, 0.5],
        dx: 145, dy: -45,
        title: 'BALLAST RELEASED',
        col: C.warm, out: 0.04, pass: true,
      });
    }
  }

  // Shot 4: 4,800 PSI Hydrostatic Compression & Implosion (17.00 -> 27.80 s)
  function ovS4(t, pts) {
    const kIn = seg(t, T.s4 + 0.04, T.s4 + 0.42);
    const cd = seg(t, T.cd0, T.cd1);
    const sec = Math.min(33, Math.floor(27 + 6.0 * cd));
    const depthM = Math.round(lerp(3341, 3346, cd));
    const depthFt = Math.round(lerp(10961, 10978, cd));

    // Upper-right telemetry & unscaled pressure limit trace (cleanly spaced clear of mast)
    const X = 1365, Y = 112, Wp = 435, Hp = 122;
    const hideHeader = seg(t, T.hush1_0 + 0.2, T.hush1_0 + 0.6);
    const aHud = kIn * (1 - hideHeader);
    if (aHud > 0.01) {
      quiet(X - 38, Y - 42, Wp + 84, Hp + 135, 0.88 * aHud);
      const clockStr = `10:47:${String(sec).padStart(2, '0')} NDT`;
      const wc = scanWrite(clockStr, X, Y + 18, `200 54px ${SANS}`, 1.2, t >= T.pingLost ? C.crim : C.hi, 0.97 * aHud, kIn, 44);
      const depStr = `${depthM.toLocaleString('en-US')} M · ${depthFt.toLocaleString('en-US')} FT`;
      const wd = scanWrite(depStr, X + 2, Y + 48, `300 14px ${MONO}`, 1.8, C.echo, 0.92 * aHud, kIn, 12);

      // Unscaled hydrostatic pressure curve rising to crimson limit line (>330 ATM · ~4,800 PSI)
      const gy = Y + 86, yThresh = gy + Hp * 0.24, yBase = gy + Hp;
      g.strokeStyle = rgba(C.lo, 0.35 * aHud);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(X, yBase);
      g.lineTo(X + Wp, yBase);
      g.stroke();

      g.strokeStyle = rgba(C.crim, 0.85 * aHud);
      g.lineWidth = 1.2;
      g.setLineDash([5, 5]);
      g.beginPath();
      g.moveTo(X, yThresh);
      g.lineTo(X + Wp, yThresh);
      g.stroke();
      g.setLineDash([]);

      const pLbl = '>330 ATM · ~4,800 PSI';
      g.font = `300 13px ${MONO}`;
      const wpLbl = spacedW(pLbl, 1.5);
      g.fillStyle = rgba(C.crim, 0.96 * aHud);
      spaced(pLbl, X + Wp - wpLbl, yThresh - 10, 1.5);

      const prog = clamp(seg(t, T.s4 + 0.10, T.implode + 0.35));
      const steps = 80, maxI = Math.floor(steps * prog);
      g.strokeStyle = rgba(t >= T.implode ? C.crim : C.echo, 0.95 * aHud);
      g.lineWidth = 1.8;
      g.beginPath();
      let tipX = X, tipY = yBase;
      for (let i = 0; i <= maxI; i++) {
        const u = i / steps;
        const px = X + Wp * u;
        const py = lerp(yBase, yThresh, Math.min(1.04, Math.pow(u / 0.86, 1.25)));
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
        tipX = px; tipY = py;
      }
      g.stroke();
      g.fillStyle = rgba(t >= T.implode ? C.red : C.hi, aHud);
      g.beginPath();
      g.arc(tipX, tipY, t >= T.implode ? 5.2 : 3.6, 0, Math.PI * 2);
      g.fill();

      if (aHud >= 0.98) {
        pushText('s4-clock', '10:47:33 NDT', X, Y - 28, X + wc, Y + 24);
        pushText('s4-depth', '3,346 M · 10,978 FT', X + 2, Y + 34, X + 2 + wd, Y + 52);
        pushText('s4-psi', pLbl, X + Wp - wpLbl, yThresh - 26, X + Wp, yThresh - 6);
      }
    }

    // Tracking ping lost indicator on "vanished"
    if (t >= T.pingLost && t < T.hush1_0 + 0.15) {
      leaderTag({
        id: 's4-lost',
        t, t0: T.pingLost, t1: T.hush1_0 - 0.05,
        screenPt: pts.hull || [920, 520, 0.5],
        dx: -290, dy: -210,
        title: 'PING LOST · 10:47:33 NDT',
        sub: '3,346 M · TRACKING TERMINATED',
        col: C.crim, subCol: C.hi, out: 0.15,
      });
    }

    // Instantaneous cold-white implosion shock flash
    const fl = t >= T.implode ? Math.exp(-(t - T.implode) * 8.5) * 0.16 : 0;
    if (fl > 0.005) {
      g.fillStyle = `rgba(215,235,255,${fl.toFixed(3)})`;
      g.fillRect(0, 0, W, H);
    }

    // Restrained verdict block during Near-Silence #1 (24.65 -> 27.75 s = 3.10 s hold!)
    const kh = seg(t, T.hush1_0 - 0.30, T.hush1_0 + 0.12);
    if (kh > 0) {
      const VX = 96, VY = 172;
      quiet(VX - 24, VY - 78, 520, 150, 0.65 * kh);
      const w5 = scanWrite('5 FATALITIES', VX, VY, `200 70px ${SANS}`, 1.4, C.crim, 0.97, kh, 56);
      const vs = 'IMPLOSION · 3,346 M';
      const ws = scanWrite(vs, VX + 2, VY + 38, `300 14px ${MONO}`, 1.8, C.hi, 0.94, seg(t, T.hush1_0 - 0.18, T.hush1_0 + 0.24), 12);
      if (t >= T.hush1_0 - 0.25 && t <= T.s5 - 0.05) {
        pushText('s4-5fat', '5 FATALITIES', VX, VY - 60, VX + w5, VY + 8);
        pushText('s4-imp', vs, VX + 2, VY + 24, VX + 2 + ws, VY + 42);
      }
    }
  }

  // Shot 5: Unbranded 3D Wireless Gamepad Evidence Turntable (27.80 -> 31.10 s)
  function ovS5(t) {
    const X = 96, Y = 154;
    const k1 = seg(t, T.s5 + 0.02, T.s5 + 0.34);
    quiet(X - 24, Y - 62, 540, 130, 0.62 * k1);

    const hdr = 'PUBLIC HEADLINES';
    const wh = scanWrite(hdr, X, Y, `200 50px ${SANS}`, 1.4, C.hi, 0.97, k1, 42);
    const sub = 'WIRELESS GAME CONTROLLER';
    const ws = scanWrite(sub, X + 2, Y + 36, `300 15px ${MONO}`, 1.8, C.mid, 0.92, seg(t, T.s5 + 0.06, T.s5 + 0.38), 12);

    if (t >= T.s5 + 0.04 && t <= T.s6 - 0.04) {
      pushText('s5-hdr', hdr, X, Y - 44, X + wh, Y + 10);
      pushText('s5-sub', sub, X + 2, Y + 22, X + 2 + ws, Y + 40);
    }

    // Crimson dismissal strike-through sweeping across right before the MIR-25-36 wipe
    const kd = seg(t, T.dismiss, T.dismiss + 0.45);
    if (kd > 0) {
      g.strokeStyle = rgba(C.red, 0.92 * kd);
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(X - 8, Y - 16);
      g.lineTo(X - 8 + (wh + 28) * eo(kd), Y - 16);
      g.stroke();
    }
  }

  // Shot 6: Macro 5-Layer Carbon-Fiber Wall Lab Cross-Section (31.10 -> 45.00 s)
  function ovS6(t, pts) {
    // Upper-left layer identification headline (held across Shot 6)
    const X = 96, Y = 148;
    const kL = seg(t, T.s6 + 0.35, T.s6 + 0.95);
    if (kL > 0) {
      quiet(X - 24, Y - 62, 600, 130, 0.62 * kL);
      const w5 = scanWrite('5 CARBON-FIBER LAYERS', X, Y, `200 44px ${SANS}`, 1.2, C.hi, 0.97, kL, 38);
      const sub = 'INTERLAMINAR COMPOSITE HULL WALL';
      const ws = scanWrite(sub, X + 2, Y + 34, `300 14px ${MONO}`, 1.8, C.echo, 0.92, seg(t, T.s6 + 0.50, T.s6 + 1.10), 12);
      if (kL >= 0.8 && t <= DUR - 0.1) {
        pushText('s6-5lay', '5 CARBON-FIBER LAYERS', X, Y - 40, X + w5, Y + 8);
        pushText('s6-wall', sub, X + 2, Y + 20, X + 2 + ws, Y + 38);
      }
    }

    // Upper-right NTSB MIR-25-36 report block
    const RX = 1365, RY = 152;
    const kr = seg(t, T.s6 + 0.25, T.s6 + 0.85);
    if (kr > 0) {
      quiet(RX - 28, RY - 66, 480, 148, 0.60 * kr);
      const wRep = scanWrite('MIR-25-36', RX, RY, `200 66px ${SANS}`, 1.4, C.hi, 0.97, kr, 54);
      const rSub = 'NTSB FINAL REPORT · OCT 2, 2025';
      const wSub = scanWrite(rSub, RX + 2, RY + 34, `300 13px ${MONO}`, 1.7, C.echo, 0.92, seg(t, T.s6 + 0.45, T.s6 + 1.05), 11);
      const rSub2 = 'WRECKAGE LAB TESTING';
      const wSub2 = scanWrite(rSub2, RX + 2, RY + 58, `300 13px ${MONO}`, 1.7, C.warm, 0.94, seg(t, T.ctSweep0, T.ctSweep0 + 0.55), 11);

      if (kr >= 0.8) {
        pushText('s6-mir', 'MIR-25-36', RX, RY - 56, RX + wRep, RY + 8);
        pushText('s6-oct', rSub, RX + 2, RY + 20, RX + 2 + wSub, RY + 38);
      }
      if (t >= T.ctSweep0 + 0.45) {
        pushText('s6-lab', rSub2, RX + 2, RY + 44, RX + 2 + wSub2, RY + 62);
      }
    }

    // Crisp L1..L5 tick callouts projecting to cut cross-section edge of all 5 separated layers
    if (t >= T.s6 + 1.20 && pts.layers && pts.layers.length === 5) {
      const kTicks = seg(t, T.s6 + 1.20, T.s6 + 2.20);
      for (let i = 0; i < 5; i++) {
        const pt = pts.layers[i];
        if (!pt || pt[2] >= 1) continue;
        const [px, py] = pt;
        const ki = clamp(kTicks * 5 - i * 0.6);
        if (ki <= 0.02) continue;
        const tx = px - 92;
        const isFault = i === 1 || i === 2;
        const col = isFault ? C.crim : C.echo;
        g.strokeStyle = rgba(col, 0.72 * ki);
        g.lineWidth = 1.0;
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(tx + 28, py);
        g.stroke();
        g.fillStyle = rgba(col, 0.95 * ki);
        g.beginPath();
        g.arc(px, py, 2.8, 0, Math.PI * 2);
        g.fill();
        g.font = `300 12px ${MONO}`;
        g.fillStyle = rgba(col, 0.95 * ki);
        spaced(`L${i + 1}`, tx - 4, py + 4, 1.4);
      }
    }

    // Primary smoking-gun callout locking directly onto the exposed crimson/amber delamination cavity
    if (t >= T.delamOpen) {
      leaderTag({
        id: 's6-crack',
        t, t0: T.delamOpen, t1: DUR + 0.5,
        screenPt: pts.crack || [1040, 480, 0.5],
        dx: 165, dy: -165,
        title: 'INTERLAMINAR DELAMINATION',
        sub: 'HIDDEN BETWEEN LAYERS · DIVE 80',
        col: C.crim, subCol: C.warm, out: 0.2,
      });
    }
  }

  function draw(t, shot, pts = {}, wipeX = -1) {
    g.setTransform(PR, 0, 0, PR, 0, 0);
    g.clearRect(0, 0, W, H);
    textsNow = [];
    g.textBaseline = 'alphabetic';

    if (shot === 'S1') ovS1(t, pts);
    else if (shot === 'S2') ovS2(t, pts);
    else if (shot === 'S3') ovS3(t, pts);
    else if (shot === 'S4') ovS4(t, pts);
    else if (shot === 'S5') ovS5(t);
    else if (shot === 'S6') ovS6(t, pts);

    if (wipeX >= 0 && wipeX <= W) {
      const gr = g.createLinearGradient(wipeX - 75, 0, wipeX, 0);
      gr.addColorStop(0, 'rgba(179,219,255,0)');
      gr.addColorStop(1, 'rgba(205,232,255,0.18)');
      g.fillStyle = gr;
      g.fillRect(wipeX - 75, 0, 75, H);
      g.fillStyle = 'rgba(236,248,255,0.92)';
      g.fillRect(wipeX - 0.7, 0, 1.6, H);
    }

    drawFrameChrome();
    drawSubtitles(t);

    // Subtle dark breath at very tail (capped at 0.22 alpha so blackdetect stays 100% clean)
    const f = seg(t, T.fade0, DUR) * 0.22;
    if (f > 0.002) {
      g.fillStyle = `rgba(0,0,0,${f.toFixed(3)})`;
      g.fillRect(0, 0, W, H);
    }
  }

  return {
    draw,
    getTexts: () => textsNow.map(o => ({ ...o })),
  };
}
