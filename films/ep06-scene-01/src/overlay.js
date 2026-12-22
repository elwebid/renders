// 2D Radar Sweep Documentary Overlay for ep06-scene-01 ("Vanished in Plain Sight")
// STRICT mobile-first & retention compliance:
//   - ZERO burned-in bottom captions (external ep06-scene-01.srt only)
//   - EVERY on-screen label/number >= 38 px at 1080p (38–46 px callouts, 60–96 px hero numbers)
//   - ZERO tiny micro-labels, ZERO footer stamps, max 3–5 words per callout (or exact verified data)
//   - High-contrast dark plates behind text over daylight water or archival photos
//   - Scan-bar left-to-right text reveal with 2 px bright leading edge (STYLE.md §4)
//   - Clean archival evidence rendering for fig04_conjoined.png (22.00 s) & fig05_haulout.png (30.00 s)
import { DUR, T, clamp, seg, eo, eio, lerp } from './timeline.js';

const W = 1920, H = 1080, PR = 2;
const SANS = '"Plex", sans-serif';
const MONO = '"JBM", monospace';

const C = {
  hi:    [244, 247, 251],
  mid:   [206, 216, 228],
  echo:  [179, 219, 255],
  warm:  [242, 196, 141],
  coral: [255, 123, 102],
  white: [255, 255, 255],
};

const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${clamp(a).toFixed(3)})`;

export function loadArchivalImages() {
  const load = src => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`failed to load archival image: ${src}`));
    img.src = src;
  });
  return Promise.all([
    load('assets/fig04_conjoined.png'),
    load('assets/fig05_haulout.png'),
  ]).then(([fig04, fig05]) => ({ fig04, fig05 }));
}

export function createOverlay(canvas, images) {
  canvas.width = W * PR;
  canvas.height = H * PR;
  const g = canvas.getContext('2d');
  let textsNow = [];

  function pushText(id, text, x0, y0, x1, y1, pass = false) {
    textsNow.push({
      id,
      text,
      x0: Math.max(0, Math.round(x0)),
      y0: Math.max(0, Math.round(y0)),
      x1: Math.min(W, Math.round(x1)),
      y1: Math.min(H, Math.round(y1)),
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

  // Scan-bar reveal (left -> right clip with 2 px bright leading edge)
  function scanWrite(txt, x, y, font, sp, col, a, k, edgeH) {
    if (k <= 0 || a <= 0.004) return 0;
    g.font = font;
    const w = spacedW(txt, sp);
    const kk = eo(clamp(k));
    const xe = x - 6 + (w + 14) * kk;
    g.save();
    g.beginPath();
    g.rect(x - 10, y - edgeH * 1.15, xe - x + 10, edgeH * 1.55);
    g.clip();
    g.fillStyle = rgba(col, a);
    spaced(txt, x, y, sp);
    g.restore();
    if (k < 0.998) {
      const ea = Math.sin(Math.PI * clamp(k)) * 0.95;
      g.fillStyle = rgba([236, 246, 255], ea * Math.min(1, a * 1.2));
      g.fillRect(xe, y - edgeH * 1.0, 2.5, edgeH * 1.32);
    }
    return w;
  }

  // High-contrast dark radar plate with crisp left accent bar (for mobile legibility over daylight water & photos)
  function plate(x, y, w, h, accent = C.echo, a = 1.0) {
    if (a <= 0.01) return;
    g.save();
    g.fillStyle = `rgba(3,7,14,${(0.88 * a).toFixed(3)})`;
    g.beginPath();
    g.roundRect(x, y, w, h, 8);
    g.fill();
    g.strokeStyle = rgba(accent, 0.36 * a);
    g.lineWidth = 1.5;
    g.beginPath();
    g.roundRect(x, y, w, h, 8);
    g.stroke();
    g.fillStyle = rgba(accent, 0.95 * a);
    g.fillRect(x, y + 6, 6, h - 12);
    g.restore();
  }

  // Single-line high-contrast callout plate (>= 38 px guaranteed)
  function dataPlate({
    id, text, t, t0, t1, x, y, font, sp = 1.0, col = C.hi, accent = C.echo,
    padX = 28, padY = 18, eh = 38, dur = 0.28, out = 0.16,
  }) {
    if (t < t0 || t > t1 + out) return null;
    const a = seg(t, t0, t0 + 0.08) * (1 - seg(t, t1, t1 + out));
    const k = seg(t, t0, t0 + dur);
    g.font = font;
    const tw = spacedW(text, sp);
    const pw = tw + padX * 2 + 6;
    const ph = eh + padY * 2;
    const px = clamp(x, 36, W - pw - 36);
    const py = clamp(y, 36, H - ph - 36);
    plate(px, py, pw, ph, accent, a);
    scanWrite(text, px + padX + 6, py + padY + eh * 0.86, font, sp, col, a, k, eh);
    if (t >= t0 && t <= t1) {
      pushText(id, text, px, py, px + pw, py + ph);
    }
    return { x: px, y: py, w: pw, h: ph };
  }

  // Anchored leader tag pointing directly to a 3D projected vessel/feature (mobile-first >= 38 px)
  function leaderPlate({
    id, text, t, t0, t1, screenPt, bx, by, accent = C.warm, col = C.white, fontSize = 40, out = 0.16,
  }) {
    if (!screenPt || t < t0 || t > t1 + out) return;
    const [sx, sy, sz] = screenPt;
    if (sz >= 1) return;
    const a = seg(t, t0, t0 + 0.10) * (1 - seg(t, t1, t1 + out));
    const font = `500 ${fontSize}px ${MONO}`;
    g.font = font;
    const tw = spacedW(text, 1.0);
    const pw = tw + 48;
    const ph = fontSize + 32;
    const px = clamp(bx, 36, W - pw - 36);
    const py = clamp(by, 36, H - ph - 36);
    const anchorX = sx > px + pw * 0.5 ? px + pw : px;
    const anchorY = py + ph * 0.5;

    // Leader line + target ring on object
    g.save();
    g.strokeStyle = rgba(accent, 0.88 * a);
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(anchorX, anchorY);
    g.stroke();

    g.fillStyle = rgba(accent, 0.98 * a);
    g.beginPath();
    g.arc(sx, sy, 6.5, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = rgba(accent, 0.55 * a);
    g.lineWidth = 2.0;
    g.beginPath();
    g.arc(sx, sy, 16, 0, Math.PI * 2);
    g.stroke();
    g.restore();

    plate(px, py, pw, ph, accent, a);
    scanWrite(text, px + 26, py + 16 + fontSize * 0.82, font, 1.0, col, a, seg(t, t0, t0 + 0.28), fontSize);
    if (t >= t0 && t <= t1) pushText(id, text, px, py, px + pw, py + ph);
  }

  // Subtle corner frame ticks (no text, zero micro-labels!)
  function cornerTicks(a = 0.28) {
    g.save();
    g.strokeStyle = rgba(C.echo, a);
    g.lineWidth = 1.6;
    for (const [x, y, sx, sy] of [[38, 38, 1, 1], [W - 38, 38, -1, 1], [38, H - 38, 1, -1], [W - 38, H - 38, -1, -1]]) {
      g.beginPath();
      g.moveTo(x, y + sy * 28);
      g.lineTo(x, y);
      g.lineTo(x + sx * 28, y);
      g.stroke();
    }
    g.restore();
  }

  // ================= S1: Frame 1 Thumbnail Match (Broad Daylight Lake Erie) =================
  function ovS1(t, pts) {
    // Immediate high-contrast verified timestamps on Frame 1 (NO scan delay on Frame 1!)
    const tEnd = T.s2 - 0.14;
    dataPlate({
      id: 's1-time',
      text: '7:12 PM EDT | AUG 10, 2024',
      t, t0: -0.5, t1: tEnd,
      x: 56, y: 52,
      font: `500 40px ${MONO}`, sp: 0.6, col: C.white, accent: C.echo,
      eh: 40, padX: 28, padY: 16, dur: 0.01,
    });
    dataPlate({
      id: 's1-loc',
      text: 'LAKE ERIE | 8 MILES VISIBILITY',
      t, t0: -0.5, t1: tEnd,
      x: 56, y: 136,
      font: `500 38px ${MONO}`, sp: 0.5, col: C.hi, accent: C.echo,
      eh: 38, padX: 28, padY: 14, dur: 0.01,
    });

    if (pts?.yacht) {
      leaderPlate({
        id: 's1-yacht',
        text: '45-FT YACHT',
        t, t0: -0.5, t1: tEnd,
        screenPt: pts.yacht,
        bx: 56, by: 912,
        accent: C.echo, col: C.white, fontSize: 40,
      });
    }
    if (pts?.usv) {
      leaderPlate({
        id: 's1-usv',
        text: '16-FT SOLAR USV',
        t, t0: -0.5, t1: tEnd,
        screenPt: pts.usv,
        bx: 1320, by: 912,
        accent: C.warm, col: C.warm, fontSize: 40,
      });
    }
  }

  // ================= S2: Low Wave-Crest Sightline Blindspot =================
  function ovS2(t, pts) {
    dataPlate({
      id: 's2-trough',
      text: '3-FT WAVE TROUGH',
      t, t0: T.s2 + 0.25, t1: T.s3 - 0.14,
      x: 56, y: 58,
      font: `500 44px ${MONO}`, sp: 0.8, col: C.warm, accent: C.warm,
      eh: 44, padX: 30, padY: 18,
    });
    if (pts?.usv) {
      // Target lock ring pulsing around tiny USV tucked behind crest
      const [sx, sy, sz] = pts.usv;
      if (sz < 1) {
        const pulse = 1 + 0.16 * Math.sin(t * 7.0);
        g.save();
        g.strokeStyle = rgba(C.warm, 0.90);
        g.lineWidth = 3.0;
        g.setLineDash([12, 8]);
        g.beginPath();
        g.arc(sx, sy, 48 * pulse, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        g.restore();
      }
    }
  }

  // ================= S3: Hard Cut Impact & Violent Yacht Heel =================
  function ovS3(t) {
    // Brief sharp impact flash on exact cut
    const dt = t - T.s3;
    if (dt >= 0 && dt < 0.28) {
      const f = Math.exp(-dt * 14.0) * 0.34;
      g.fillStyle = `rgba(255,215,195,${f.toFixed(3)})`;
      g.fillRect(0, 0, W, H);
    }
    // Primary bold verified impact callout
    dataPlate({
      id: 's3-impact',
      text: '25 MPH IMPACT',
      t, t0: T.s3 + 0.06, t1: T.s4 - 0.16,
      x: 64, y: 64,
      font: `600 66px ${SANS}`, sp: 1.4, col: C.white, accent: C.coral,
      eh: 64, padX: 34, padY: 22, dur: 0.20,
    });
  }

  // ================= S4: Subsurface Starboard Propeller Pod Fouling =================
  function ovS4(t, pts) {
    if (pts?.panel) {
      leaderPlate({
        id: 's4-pod',
        text: 'STARBOARD PROP POD',
        t, t0: T.s4 + 0.30, t1: T.s5 - 0.14,
        screenPt: pts.panel,
        bx: 1120, by: 72,
        accent: C.warm, col: C.white, fontSize: 42,
      });
    } else {
      dataPlate({
        id: 's4-pod',
        text: 'STARBOARD PROP POD',
        t, t0: T.s4 + 0.30, t1: T.s5 - 0.14,
        x: 1120, y: 72,
        font: `500 42px ${MONO}`, sp: 0.8, col: C.white, accent: C.warm,
        eh: 42, padX: 28, padY: 18,
      });
    }
    // Highlight lock ring pulsing around jammed 2-ft solar panel
    if (pts?.panel) {
      const [px, py, pz] = pts.panel;
      if (pz < 1) {
        const p = 1 + 0.12 * Math.sin(t * 6.5);
        g.save();
        g.strokeStyle = rgba(C.coral, 0.85);
        g.lineWidth = 3.0;
        g.beginPath();
        g.arc(px, py, 64 * p, 0, Math.PI * 2);
        g.stroke();
        g.restore();
      }
    }
  }

  // ================= S5: REAL ARCHIVAL CUT #1 (22.00 s) — fig04_conjoined.png =================
  function ovS5(t) {
    // Dark atmospheric radar-grid surround (zero ugly flat black bars!)
    g.fillStyle = '#060A10';
    g.fillRect(0, 0, W, H);

    // Subtle concentric range-ring radar arcs centered around photo
    const cx = 448, cy = 540;
    g.save();
    g.strokeStyle = 'rgba(179,219,255,0.09)';
    g.lineWidth = 1.5;
    for (const r of [420, 620, 820, 1020, 1220]) {
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.stroke();
    }
    for (let x = 0; x <= W; x += 120) {
      g.strokeStyle = 'rgba(179,219,255,0.035)';
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke();
    }
    for (let y = 0; y <= H; y += 120) {
      g.strokeStyle = 'rgba(179,219,255,0.035)';
      g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
    }
    g.restore();

    // Tall crisp archival photograph on left with slow Ken Burns push toward jammed solar panel
    const k = seg(t, T.s5, T.s6);
    const fx = 76, fy = 46, fw = 746, fh = 988; // exact 1200:1591 aspect ratio!
    const img = images.fig04;
    const zoom = lerp(1.0, 1.075, eio(k));
    const sw = img.width / zoom, sh = img.height / zoom;
    const sx = (img.width - sw) * lerp(0.5, 0.54, k);
    const sy = (img.height - sh) * lerp(0.5, 0.62, k);

    g.save();
    g.beginPath();
    g.roundRect(fx, fy, fw, fh, 10);
    g.clip();
    g.drawImage(img, sx, sy, sw, sh, fx, fy, fw, fh);

    // Subtle scan-bar illumination sweep across photo on entry (22.00–22.55 s)
    const entry = seg(t, T.s5, T.s5 + 0.55);
    if (entry < 1.0) {
      const ex = fx + fw * eo(entry);
      const gr = g.createLinearGradient(ex - 110, 0, ex + 4, 0);
      gr.addColorStop(0, 'rgba(179,219,255,0)');
      gr.addColorStop(1, 'rgba(220,240,255,0.42)');
      g.fillStyle = gr;
      g.fillRect(ex - 110, fy, 114, fh);
      g.fillStyle = 'rgba(240,248,255,0.92)';
      g.fillRect(ex, fy, 2.5, fh);
    }
    g.restore();

    // Crisp cold rim frame around archival photo
    g.strokeStyle = rgba(C.echo, 0.45);
    g.lineWidth = 2.0;
    g.beginPath();
    g.roundRect(fx, fy, fw, fh, 10);
    g.stroke();

    // Right-panel high-contrast forensic callouts anchored with #F2C48D leader line to jammed solar panel
    const panelX = fx + fw * 0.56, panelY = fy + fh * 0.60;
    const la = seg(t, T.s5 + 0.25, T.s5 + 0.55);
    if (la > 0) {
      g.save();
      g.strokeStyle = rgba(C.warm, 0.92 * la);
      g.lineWidth = 3.0;
      g.beginPath();
      g.arc(panelX, panelY, 34, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.moveTo(panelX + 34, panelY);
      g.lineTo(918, panelY);
      g.stroke();
      g.restore();
    }

    // Verified Archival Data Callout 1: STARBOARD PROP POD
    dataPlate({
      id: 's5-pod',
      text: 'STARBOARD PROP POD',
      t, t0: T.s5 + 0.20, t1: T.s6 - 0.16,
      x: 920, y: 210,
      font: `500 44px ${MONO}`, sp: 0.9, col: C.echo, accent: C.echo,
      eh: 44, padX: 32, padY: 20,
    });

    // Verified Archival Data Callout 2: "$186,000 USV SPLIT IN TWO" (hero 96 px figure + 48 px label!)
    const tHero = T.s5Hero;
    if (t >= tHero) {
      const a = seg(t, tHero, tHero + 0.14);
      const kx = seg(t, tHero, tHero + 0.35);
      const ky = seg(t, tHero + 0.20, tHero + 0.55);
      const bx = 920, by = 456, bw = 884, bh = 290;
      plate(bx, by, bw, bh, C.warm, a);
      scanWrite('$186,000', bx + 38, by + 132, `300 96px ${SANS}`, 1.2, C.white, a, kx, 88);
      scanWrite('USV SPLIT IN TWO', bx + 42, by + 228, `600 48px ${MONO}`, 1.2, C.warm, a, ky, 46);
      pushText('s5-loss', '$186,000 USV SPLIT IN TWO', bx, by, bx + bw, by + bh);
    }

    // Minimal source attribution at mobile floor (38 px!)
    dataPlate({
      id: 's5-src',
      text: 'NOAA ARCHIVE | AUG 2024',
      t, t0: T.s5 + 0.45, t1: T.s6 - 0.16,
      x: 920, y: 840,
      font: `500 38px ${MONO}`, sp: 0.6, col: C.mid, accent: C.echo,
      eh: 38, padX: 28, padY: 16,
    });
  }

  // ================= S6: REAL ARCHIVAL CUT #2 (30.00 s) — fig05_haulout.png =================
  function ovS6(t) {
    const k = seg(t, T.s6, T.s7);
    const img = images.fig05;
    // Full-bleed 16:9 cover with slow Ken Burns push (1.00 -> 1.06)
    const imgAsp = img.width / img.height;
    const scrAsp = W / H;
    let dw = W, dh = H;
    if (imgAsp > scrAsp) dw = H * imgAsp;
    else dh = W / imgAsp;
    const zoom = lerp(1.0, 1.06, eio(k));
    const sw = img.width / zoom, sh = img.height / zoom;
    const sx = (img.width - sw) * 0.48;
    const sy = (img.height - sh) * 0.52;

    g.drawImage(img, sx, sy, sw, sh, (W - dw) * 0.5, (H - dh) * 0.5, dw, dh);

    // Subtle dark edge vignette keeping baked-in NTSB labels & split yellow hull crystal clear
    const vig = g.createRadialGradient(W * 0.5, H * 0.5, H * 0.36, W * 0.5, H * 0.5, W * 0.68);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(2,5,10,0.48)');
    g.fillStyle = vig;
    g.fillRect(0, 0, W, H);

    // Scan-bar entry wipe illumination (30.00–30.52 s)
    const entry = seg(t, T.s6, T.s6 + 0.52);
    if (entry < 1.0) {
      const ex = W * eo(entry);
      const gr = g.createLinearGradient(ex - 130, 0, ex + 4, 0);
      gr.addColorStop(0, 'rgba(179,219,255,0)');
      gr.addColorStop(1, 'rgba(220,240,255,0.45)');
      g.fillStyle = gr;
      g.fillRect(ex - 130, 0, 134, H);
      g.fillStyle = 'rgba(240,248,255,0.94)';
      g.fillRect(ex, 0, 2.5, H);
    }

    // Verified overlay placed in TOP-RIGHT clear sky (zero overlap with split USV, props, or NTSB labels!)
    const bx = 1146, by = 44, bw = 720, bh = 186;
    const a = seg(t, T.s6 + 0.10, T.s6 + 0.24);
    const kx = seg(t, T.s6 + 0.10, T.s6 + 0.34);
    const ky = seg(t, T.s6 + 0.20, T.s6 + 0.44);
    plate(bx, by, bw, bh, C.coral, a);
    scanWrite('$186,000', bx + 32, by + 84, `400 68px ${SANS}`, 1.0, C.white, a, kx, 64);
    scanWrite('USV SPLIT IN TWO', bx + 34, by + 148, `500 40px ${MONO}`, 1.0, C.warm, a, ky, 40);
    if (t >= T.s6 + 0.12 && t <= T.s7 - 0.14) {
      pushText('s6-loss', '$186,000 USV SPLIT IN TWO', bx, by, bx + bw, by + bh);
    }
  }

  // ================= S7: Dark Home Workstation & 34 Minutes Silent =================
  function ovS7(t, pts) {
    // Project clean high-contrast WE08 ADAPTED HOLD display directly onto the 3D monitor
    if (pts?.monScreen && pts.monScreen.every(p => p[2] < 1)) {
      const [p0, p1, p2, p3] = pts.monScreen;
      const vx = [p1[0] - p0[0], p1[1] - p0[1]];
      const vy = [p3[0] - p0[0], p3[1] - p0[1]];
      const mW = 800, mH = 440;
      g.save();
      g.setTransform(
        PR * vx[0] / mW, PR * vx[1] / mW,
        PR * vy[0] / mH, PR * vy[1] / mH,
        PR * p0[0], PR * p0[1]
      );
      g.fillStyle = '#07111B';
      g.fillRect(0, 0, mW, mH);
      // Grid & concentric WE08 hold circle (calm echo-blue, ZERO alarm!)
      g.strokeStyle = 'rgba(179,219,255,0.18)';
      g.lineWidth = 2;
      for (let x = 0; x <= mW; x += 100) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, mH); g.stroke(); }
      for (let y = 0; y <= mH; y += 110) { g.beginPath(); g.moveTo(0, y); g.lineTo(mW, y); g.stroke(); }
      g.strokeStyle = 'rgba(179,219,255,0.75)';
      g.lineWidth = 4;
      g.setLineDash([14, 10]);
      g.beginPath();
      g.arc(mW * 0.5, mH * 0.54, 128, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = '#F2C48D';
      g.beginPath();
      g.arc(mW * 0.5, mH * 0.54, 12, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#EEF2F6';
      g.font = `600 54px ${MONO}`;
      g.textAlign = 'center';
      g.fillText('ADAPTED HOLD', mW * 0.5, 76);
      g.restore();
      g.setTransform(PR, 0, 0, PR, 0, 0);
      g.textAlign = 'left';
    }

    // Glowing coral phone call icon inside smartphone quad
    if (pts?.phoneFace && pts.phoneFace.every(p => p[2] < 1)) {
      const callA = seg(t, T.callStart - 0.15, T.callStart + 0.15);
      if (callA > 0.02) {
        const [p0, p1, p2, p3] = pts.phoneFace;
        const vx = [p1[0] - p0[0], p1[1] - p0[1]];
        const vy = [p3[0] - p0[0], p3[1] - p0[1]];
        const fW = 200, fH = 380;
        g.save();
        g.setTransform(
          PR * vx[0] / fW, PR * vx[1] / fW,
          PR * vy[0] / fH, PR * vy[1] / fH,
          PR * p0[0], PR * p0[1]
        );
        g.fillStyle = `rgba(38,8,8,${(0.95 * callA).toFixed(3)})`;
        g.fillRect(0, 0, fW, fH);
        const pulse = 0.72 + 0.28 * Math.sin(t * 14.0);
        g.fillStyle = `rgba(255,123,102,${(pulse * callA).toFixed(3)})`;
        g.beginPath();
        g.arc(fW * 0.5, fH * 0.44, 48, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#FFFFFF';
        g.font = `700 42px ${MONO}`;
        g.textAlign = 'center';
        g.fillText('USCG', fW * 0.5, fH * 0.74);
        g.restore();
        g.setTransform(PR, 0, 0, PR, 0, 0);
        g.textAlign = 'left';
      }
    }

    // Verified Mobile-First Callout 1: PILOT AT HOME
    dataPlate({
      id: 's7-pilot',
      text: 'PILOT AT HOME',
      t, t0: T.s7 + 0.20, t1: T.deskMove0 - 0.15,
      x: 56, y: 58,
      font: `500 42px ${MONO}`, sp: 0.9, col: C.white, accent: C.echo,
      eh: 42, padX: 30, padY: 18,
    });

    // Verified Mobile-First Callout 2: 34 MINUTES SILENT (held firmly >= 2.8 s)
    dataPlate({
      id: 's7-silent',
      text: '34 MINUTES SILENT',
      t, t0: T.silentLabel, t1: T.s8 - 0.14,
      x: 56, y: 64,
      font: `600 62px ${SANS}`, sp: 1.4, col: C.coral, accent: C.coral,
      eh: 60, padX: 36, padY: 22, dur: 0.25,
    });
  }

  // ================= S8: Bookend Return — Vanish in Plain Sight =================
  function ovS8(t) {
    dataPlate({
      id: 's8-end',
      text: 'IN PLAIN SIGHT',
      t, t0: T.s8 + 0.25, t1: DUR - 0.05,
      x: 56, y: 64,
      font: `400 68px ${SANS}`, sp: 1.8, col: C.white, accent: C.warm,
      eh: 66, padX: 38, padY: 24, dur: 0.35, out: 0.01,
    });
  }

  function draw(t, shotId, pts = null) {
    g.setTransform(PR, 0, 0, PR, 0, 0);
    g.clearRect(0, 0, W, H);
    textsNow = [];
    g.textBaseline = 'alphabetic';

    if (shotId === 'S1') ovS1(t, pts);
    else if (shotId === 'S2') ovS2(t, pts);
    else if (shotId === 'S3') ovS3(t);
    else if (shotId === 'S4') ovS4(t, pts);
    else if (shotId === 'S5') ovS5(t);
    else if (shotId === 'S6') ovS6(t);
    else if (shotId === 'S7') ovS7(t, pts);
    else if (shotId === 'S8') ovS8(t);

    if (shotId !== 'S6') cornerTicks(0.26);
  }

  return {
    draw,
    getTexts: () => textsNow.map(o => ({ ...o })),
  };
}
