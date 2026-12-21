// 2D Canvas Instrument Overlay, Scan-Bar Typography, Manifesto Flash,
// 4-Case Lineup Labels, High-Horizon End-Screen Void Mask & Verbatim Credits
// Follows styles/dark-documentary/STYLE.md §3 & §4:
//   - Self-hosted IBM Plex Sans 200/300 & JetBrains Mono 300
//   - Every text enters via left-to-right 1.3 px bright scan bar (scanWrite)
//   - Never centered keynote slides; no fades/pops
//   - Guaranteed pure #010306 negative space across y = 430..925 px in S4 & S5
//   - Verbatim source credit: "UK MAIB 22/2026 (© Crown copyright, 2026) · NTSB MIR-25-40 · AIR-25-04 · MIR-25-36"
import { W, H, T, SUBS, SOURCE_CREDIT, clamp, seg, eo, lerp } from './timeline.js';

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

  function quiet(x, y, w, h, a = 0.68) {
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

  function leaderTag(id, t, t0, pt2d, dx, dy, title, col = C.hi, aMul = 1.0) {
    const k = seg(t, t0, t0 + 0.36);
    if (k <= 0 || !pt2d) return;
    const [px, py, pz] = pt2d;
    if (pz > 1) return;
    const x = clamp(px, 120, W - 120);
    const y = clamp(py, 90, H - 180);
    const lx = clamp(x + dx, 110, W - 360);
    const ly = clamp(y + dy, 95, H - 200);
    const dir = lx >= x ? 1 : -1;

    g.strokeStyle = rgba(col, 0.76 * k * aMul);
    g.lineWidth = 1.0;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(lx, ly);
    g.lineTo(lx + dir * 32, ly);
    g.stroke();

    g.fillStyle = rgba(col, 0.96 * k * aMul);
    g.beginPath();
    g.arc(x, y, 3.4, 0, Math.PI * 2);
    g.fill();

    g.font = `300 15px ${MONO}`;
    const wt = spacedW(title, 2.0);
    const tx = dir >= 0 ? lx + 40 : lx - 40 - wt;
    const xSafe = clamp(tx, 76, W - wt - 76);
    quiet(xSafe - 14, ly - 22, wt + 28, 34, 0.62 * k * aMul);
    scanWrite(title, xSafe, ly + 5, `300 15px ${MONO}`, 2.0, col, 0.97 * aMul, k, 13);
    if (k >= 1 && aMul > 0.7) pushText(id, title, xSafe, ly - 10, xSafe + wt, ly + 10);
  }

  // ================= SHOT 1: MARGIN DATUM CHAMBER (0.00 -> T.c2) =================
  function ovS1(t, pts) {
    const out = 1 - seg(t, T.c2 - 0.12, T.c2);
    const X = 96, Y = 128;
    const k1 = seg(t, 0.18, 0.56);
    if (k1 > 0) {
      quiet(X - 18, Y - 56, 540, 126, 0.64 * k1 * out);
      const title = 'Zero Margin';
      const wT = scanWrite(title, X, Y, `200 54px ${SANS}`, 1.2, C.hi, 0.98 * out, k1, 44);
      if (k1 >= 1 && out >= 1) pushText('s1-title', title, X, Y - 46, X + wT, Y + 8);

      const k2 = seg(t, 0.36, 0.72);
      if (k2 > 0) {
        g.strokeStyle = rgba(C.echo, 0.68 * k2 * out);
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(X, Y + 18);
        g.lineTo(X + 56 * eo(k2), Y + 18);
        g.stroke();

        const sub = 'STRUCTURAL MARGIN DATUM';
        const wS = scanWrite(sub, X + 2, Y + 46, `300 14px ${MONO}`, 2.0, C.echo, 0.94 * out, k2, 12);
        if (k2 >= 1 && out >= 1) pushText('s1-sub', sub, X + 2, Y + 32, X + 2 + wS, Y + 50);
      }
    }

    // Instrument leaders tracking real 3D anchors (unscaled conceptual envelope)
    const capPt = pts.capacity || [720, 260, 0.5];
    const marPt = pts.margin || [1210, 420, 0.5];
    const loadPt = pts.load || [780, 560, 0.5];

    leaderTag('s1-cap', t, 0.55, capPt, 165, -36, 'CAPACITY', C.mid, out);
    leaderTag('s1-load', t, 0.75, loadPt, -195, 22, 'LOAD', t >= T.absence - 0.1 && t < T.margin ? C.warm : C.mid, out);
    leaderTag('s1-margin', t, 0.90, marPt, 145, -12, 'MARGIN', t >= T.margin ? C.echo : C.hi, out);

    // Expanding 2D acoustic radial ping ring on "presence of margin"
    if (t >= T.margin && pts.core && pts.core[2] < 1) {
      const k = seg(t, T.margin, T.margin + 1.20);
      const r = 24 + 210 * eo(k);
      g.strokeStyle = rgba(C.echo, 0.78 * (1 - k) * out);
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(pts.core[0], pts.core[1], r, 0, Math.PI * 2);
      g.stroke();
    }
  }

  // ================= SHOT 2: ZERO-VO FLASH MANIFESTO (T.c2 -> T.c3) =================
  function ovS2(t) {
    const out = 1 - seg(t, T.c3 - 0.08, T.c3);
    const X = 310, Y1 = 370, Y2 = 458;

    const kRule = eo(seg(t, T.c2 + 0.02, T.c2 + 0.34));
    if (kRule > 0) {
      g.strokeStyle = rgba(C.echo, 0.90 * kRule * out);
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(X - 32, Y1 - 58);
      g.lineTo(X - 32, Y1 - 58 + 236 * kRule);
      g.stroke();
    }

    // Line 1: SAFETY ISN'T THE ABSENCE OF FAILURE.
    const k1 = seg(t, T.manif1, T.manif1 + 0.34);
    if (k1 > 0) {
      quiet(X - 48, Y1 - 74, 1340, 286, 0.74 * k1 * out);
      const l1 = "SAFETY ISN'T THE ABSENCE OF FAILURE.";
      const w1 = scanWrite(l1, X, Y1, `200 56px ${SANS}`, 1.2, C.hi, 0.99 * out, k1, 46);
      if (k1 >= 1 && out >= 1) pushText('s2-l1', l1, X, Y1 - 48, X + w1, Y1 + 10);
    }

    // Line 2: IT'S THE PRESENCE OF MARGIN.
    const k2 = seg(t, T.manif2, T.manif2 + 0.32);
    if (k2 > 0) {
      const l2 = "IT'S THE PRESENCE OF MARGIN.";
      const w2 = scanWrite(l2, X, Y2, `200 56px ${SANS}`, 1.2, C.echo, 1.0 * out, k2, 46);
      if (k2 >= 1 && out >= 1) pushText('s2-l2', l2, X, Y2 - 48, X + w2, Y2 + 10);

      // Single warm accent horizontal rule underscoring manifesto
      g.strokeStyle = rgba(C.warm, 0.90 * eo(k2) * out);
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(X, Y2 + 28);
      g.lineTo(X + 760 * eo(k2), Y2 + 28);
      g.stroke();
    }

    // Sub-label: ZERO MARGIN · SEASON 01
    const k3 = seg(t, T.manifSub, T.manifSub + 0.30);
    if (k3 > 0) {
      const l3 = 'ZERO MARGIN · SEASON 01';
      const w3 = scanWrite(l3, X + 2, Y2 + 64, `300 15px ${MONO}`, 2.4, C.warm, 0.96 * out, k3, 13);
      if (k3 >= 1 && out >= 1) pushText('s2-sub', l3, X + 2, Y2 + 50, X + 2 + w3, Y2 + 68);
    }
  }

  // ================= SHOT 3: FOUR-CASE PRECISION RADAR LINEUP (T.c3 -> T.c4) =================
  function ovS3(t, pts) {
    const out = 1 - seg(t, T.c4 - 0.10, T.c4);
    const X = 96, Y = 114;
    const k1 = seg(t, T.c3 + 0.12, T.c3 + 0.44);
    if (k1 > 0) {
      quiet(X - 18, Y - 42, 740, 128, 0.62 * k1 * out);
      const tTop = 'SEASON 01 · FULL RECONSTRUCTIONS';
      const wTop = scanWrite(tTop, X + 2, Y - 18, `300 15px ${MONO}`, 2.2, C.warm, 0.96 * out, k1, 13);
      if (k1 >= 1 && out >= 1) pushText('s3-top', tTop, X + 2, Y - 32, X + 2 + wTop, Y - 14);

      const k2 = seg(t, T.c3 + 0.28, T.c3 + 0.64);
      if (k2 > 0) {
        const title = 'Second-by-Second';
        const wT = scanWrite(title, X, Y + 34, `200 50px ${SANS}`, 1.0, C.hi, 0.98 * out, k2, 42);
        if (k2 >= 1 && out >= 1) pushText('s3-title', title, X, Y - 10, X + wT, Y + 42);
      }
    }

    // All 4 dossier labels write early (T.c3 + 0.22..0.55) so readcheck has > 6 s hold;
    // then brighten & fire a warm target reticle on each vessel's exact spoken word cue!
    const bayMeta = [
      { id: 'b1', tCue: T.bay1, tWrite: T.c3 + 0.20, title: '01 · BAYESIAN',    sub: 'MAIB 22/2026', defX: 390 },
      { id: 'b2', tCue: T.bay2, tWrite: T.c3 + 0.28, title: '02 · MV DALI',     sub: 'MIR-25-40',    defX: 770 },
      { id: 'b3', tCue: T.bay3, tWrite: T.c3 + 0.36, title: '03 · FLIGHT 1282', sub: 'AIR-25-04',    defX: 1150 },
      { id: 'b4', tCue: T.bay4, tWrite: T.c3 + 0.44, title: '04 · TITAN',       sub: 'MIR-25-36',    defX: 1530 },
    ];
    for (let i = 0; i < 4; i++) {
      const m = bayMeta[i];
      const kw = seg(t, m.tWrite, m.tWrite + 0.32);
      if (kw <= 0) continue;
      const lit = t >= m.tCue;
      const pulse = lit ? Math.exp(-(t - m.tCue) * 2.2) : 0;

      const centerPt = pts.bayBaseCenters?.[i] || [m.defX, 650, 0.5];
      const rimPt = pts.bayFrontRims?.[i] || [m.defX, 680, 0.5];
      const bx = clamp(centerPt[0], 175, W - 210);
      const by = clamp(rimPt[1] + 24, 625, 750);

      g.font = `300 15px ${MONO}`;
      const wt = spacedW(m.title, 1.8);
      const tx = bx - wt * 0.5;
      quiet(tx - 16, by - 18, wt + 32, 58, 0.62 * kw * out);

      g.strokeStyle = rgba(lit ? C.echo : C.lo, (0.55 + 0.40 * pulse) * kw * out);
      g.lineWidth = lit ? 1.4 : 1.0;
      g.beginPath();
      g.moveTo(bx, by - 22);
      g.lineTo(bx, by - 10);
      g.stroke();

      scanWrite(m.title, tx, by + 6, `300 15px ${MONO}`, 1.8, lit ? C.hi : C.lo, (lit ? 0.99 : 0.78) * out, kw, 13);
      if (kw >= 1 && out >= 1) pushText(m.id, m.title, tx, by - 10, tx + wt, by + 10);

      const ks = seg(t, m.tWrite + 0.12, m.tWrite + 0.44);
      if (ks > 0) {
        g.font = `300 13px ${MONO}`;
        const ws = spacedW(m.sub, 1.5);
        const sx = bx - ws * 0.5;
        scanWrite(m.sub, sx, by + 28, `300 13px ${MONO}`, 1.5, lit ? C.echo : C.lo, (lit ? 0.95 : 0.72) * out, ks, 11);
        if (ks >= 1 && out >= 1) pushText(m.id + '-s', m.sub, sx, by + 14, sx + ws, by + 32);
      }

      // Warm target reticle on spoken cue
      const fPt = pts.faults?.[i];
      if (lit && fPt && fPt[2] < 1) {
        const kr = seg(t, m.tCue, m.tCue + 0.30);
        g.strokeStyle = rgba(C.warm, 0.85 * kr * out);
        g.lineWidth = 1.3;
        g.beginPath();
        g.arc(fPt[0], fPt[1], 11 + 8 * pulse, 0, Math.PI * 2);
        g.stroke();
      }
    }
  }

  // ================= SHOTS 4 & 5: HIGH-HORIZON FLEET + PRISTINE END-SCREEN VOID =================
  function ovS45(t, shot) {
    // 1. GUARANTEED PURE #010306 END-SCREEN NEGATIVE SPACE (y = 430..925 px)
    // Soft obsidian feather mask right below the elevated horizon shelf (y = 404 -> 426 px)
    const mask = g.createLinearGradient(0, 404, 0, 428);
    mask.addColorStop(0, 'rgba(1,3,6,0)');
    mask.addColorStop(1, 'rgba(1,3,6,1)');
    g.fillStyle = mask;
    g.fillRect(0, 404, W, 24);
    g.fillStyle = '#010306';
    g.fillRect(0, 428, W, H - 428);

    // 2. Whisper-thin radar horizon datum rule at y = 404 px + 3 downward index ticks (above y=430!)
    const kh = seg(t, T.c4 + 0.10, T.c4 + 0.70);
    if (kh > 0) {
      const midX = W * 0.5;
      const hw = 864 * eo(kh);
      g.strokeStyle = rgba(C.echo, 0.34 * kh);
      g.lineWidth = 1.0;
      g.beginPath();
      g.moveTo(midX - hw, 404);
      g.lineTo(midX + hw, 404);
      g.stroke();

      // Subtle downward index ticks pointing calmly toward the playlist negative space below
      g.strokeStyle = rgba(C.echo, 0.42 * kh);
      for (const tx of [480, 960, 1440]) {
        g.beginPath();
        g.moveTo(tx, 404);
        g.lineTo(tx, 414);
        g.stroke();
      }
    }

    // 3. Upper-left Season 1 Playlist Command Block (x = 96, y = 84..206 px; held > 17 s!)
    const X = 96, Y = 92;
    const k1 = seg(t, T.c4 + 0.15, T.c4 + 0.50);
    if (k1 > 0) {
      const topLbl = 'SEASON 01 · COMPLETE PLAYLIST';
      const w1 = scanWrite(topLbl, X + 2, Y, `300 14px ${MONO}`, 2.2, C.warm, 0.96, k1, 12);
      if (k1 >= 1) pushText('s4-top', topLbl, X + 2, Y - 13, X + 2 + w1, Y + 5);

      const k2 = seg(t, T.c4 + 0.30, T.c4 + 0.68);
      if (k2 > 0) {
        const title = 'Zero Margin';
        const wT = scanWrite(title, X, Y + 58, `200 54px ${SANS}`, 1.2, C.hi, 0.99, k2, 44);
        if (k2 >= 1) pushText('s4-title', title, X, Y + 12, X + wT, Y + 66);
      }

      const k3 = seg(t, T.c4 + 0.50, T.c4 + 0.88);
      if (k3 > 0) {
        g.strokeStyle = rgba(C.echo, 0.62 * k3);
        g.lineWidth = 1.1;
        g.beginPath();
        g.moveTo(X + 2, Y + 78);
        g.lineTo(X + 2 + 54 * eo(k3), Y + 78);
        g.stroke();

        const cases = 'BAYESIAN · DALI · FLIGHT 1282 · TITAN';
        const wC = scanWrite(cases, X + 2, Y + 106, `300 13px ${MONO}`, 1.6, C.echo, 0.92, k3, 11);
        if (k3 >= 1) pushText('s4-cases', cases, X + 2, Y + 92, X + 2 + wC, Y + 110);
      }
    }

    // 4. Upper-band rescan rewrite edge (y = 0..404 px ONLY — never touches y >= 428!)
    if (shot === 'S5') {
      const swK = seg(t, T.c5, T.c5 + 0.95);
      if (swK > 0 && swK < 1) {
        const sx = lerp(0, W, eo(swK));
        const a = Math.sin(Math.PI * swK) * 0.80;
        const gr = g.createLinearGradient(sx - 56, 0, sx, 0);
        gr.addColorStop(0, 'rgba(179,219,255,0)');
        gr.addColorStop(1, `rgba(179,219,255,${(0.14 * a).toFixed(3)})`);
        g.fillStyle = gr;
        g.fillRect(sx - 56, 0, 56, 404);
        g.fillStyle = `rgba(232,245,255,${a.toFixed(3)})`;
        g.fillRect(sx, 0, 1.3, 404);
      }

      // Upper-right Season 2 Open Docket (x = 1365, y = 92..164 px; held > 11 s!)
      const RX = 1365, RY = 92;
      const kr1 = seg(t, T.c5 + 0.22, T.c5 + 0.58);
      if (kr1 > 0) {
        const hdr = 'SEASON 02 · SUBMIT CLOSED REPORT';
        const wH = scanWrite(hdr, RX, RY, `300 14px ${MONO}`, 2.0, C.warm, 0.96, kr1, 12);
        if (kr1 >= 1) pushText('s5-hdr', hdr, RX, RY - 13, RX + wH, RY + 5);
      }

      // Individual agency tokens pulsing warm on exact spoken Whisper cues
      const kr2 = seg(t, T.c5 + 0.42, T.c5 + 0.82);
      if (kr2 > 0) {
        const agencies = [
          { name: 'NTSB', tCue: T.ag1 },
          { name: 'MAIB', tCue: T.ag2 },
          { name: 'AAIB', tCue: T.ag3 },
          { name: 'ATSB', tCue: T.ag4 },
        ];
        g.font = `300 18px ${MONO}`;
        let cx = RX;
        const fullTxt = 'NTSB · MAIB · AAIB · ATSB';
        const fullW = spacedW(fullTxt, 2.0);
        for (let i = 0; i < agencies.length; i++) {
          const ag = agencies[i];
          const lit = t >= ag.tCue;
          const pulse = lit ? Math.exp(-(t - ag.tCue) * 2.6) : 0;
          const wA = scanWrite(ag.name, cx, RY + 44, `300 18px ${MONO}`, 2.0, lit ? C.warm : C.hi, (lit ? 1.0 : 0.90), kr2, 15);
          if (lit) {
            g.fillStyle = rgba(C.warm, 0.65 + 0.35 * pulse);
            g.fillRect(cx, RY + 52, wA, 1.5);
          }
          cx += wA + 2.0;
          if (i < agencies.length - 1) {
            const sepW = scanWrite(' · ', cx, RY + 44, `300 18px ${MONO}`, 2.0, C.lo, 0.72, kr2, 15);
            cx += sepW + 2.0;
          }
        }
        if (kr2 >= 1) pushText('s5-ag', fullTxt, RX, RY + 26, RX + fullW, RY + 52);
      }

      const kr3 = seg(t, T.c5 + 0.58, T.c5 + 0.96);
      if (kr3 > 0) {
        const sub = 'DROP REPORT IN COMMENTS';
        const wS = scanWrite(sub, RX, RY + 82, `300 13px ${MONO}`, 1.8, C.echo, 0.90, kr3, 11);
        if (kr3 >= 1) pushText('s5-sub', sub, RX, RY + 69, RX + wS, RY + 87);
      }
    }

    // Subtle expanding 2D radial ping pulse strictly clipped to upper band y <= 404 px
    const dtP = t - T.finalPing;
    if (dtP >= 0 && dtP < 2.2) {
      g.save();
      g.beginPath();
      g.rect(0, 0, W, 404);
      g.clip();
      const k = dtP / 2.2;
      g.strokeStyle = rgba(C.echo, 0.48 * (1 - k));
      g.lineWidth = 1.4;
      g.beginPath();
      g.ellipse(W * 0.5, 340, 120 + 780 * eo(k), 18 + 90 * eo(k), 0, 0, Math.PI * 2);
      g.stroke();
      g.restore();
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
      quiet(x - 28, y - 34, w + 70, 54, 0.72 * a);
      g.strokeStyle = rgba(C.echo, 0.70 * a);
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
    const w = scanWrite(SOURCE_CREDIT, x, y, `300 14px ${MONO}`, 1.1, C.lo, 0.90, k, 12);
    if (k >= 1) pushText('src-credit', SOURCE_CREDIT, x, y - 14, x + w, y + 4);
  }

  function draw(t, shot, pts = {}, wipeX = -1) {
    g.clearRect(0, 0, W, H);
    textsNow = [];
    g.textBaseline = 'alphabetic';

    if (shot === 'S1') ovS1(t, pts);
    if (shot === 'S2') ovS2(t);
    if (shot === 'S3') ovS3(t, pts);
    if (shot === 'S4' || shot === 'S5') ovS45(t, shot);

    // Subtle corner registration ticks
    g.strokeStyle = rgba(C.mid, 0.20);
    g.lineWidth = 0.8;
    for (const [x, y, sx, sy] of [[40, 40, 1, 1], [W - 40, 40, -1, 1], [40, H - 40, 1, -1], [W - 40, H - 40, -1, -1]]) {
      g.beginPath();
      g.moveTo(x, y + sy * 16);
      g.lineTo(x, y);
      g.lineTo(x + sx * 16, y);
      g.stroke();
    }

    // Bright 1.4 px scan-wipe edge during live 2-renderer wipes (S2->S3, S3->S4)
    if (wipeX >= 0) {
      g.fillStyle = 'rgba(225,238,255,0.90)';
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
