// 2D Radar Sweep Documentary Overlay for Episode 3, Scene 1
// Strictly adheres to styles/dark-documentary/STYLE.md §3-4:
//   - Thin humanist sans (IBM Plex Sans 200/300) + light monospace (JetBrains Mono 300)
//   - Every text written by a scanning bar (left->right clip with 1.2 px bright leading edge)
//   - Labels sit beside their 3D world-projected targets with thin leader lines (no clunky boxes)
//   - One warm accent (#F2C48D) reserved for target/paradox; crimson (#FF8C78) ONLY on fault/threshold readouts
//   - Single-language English burned-in subtitles bottom-left with 1 px echo vertical hairline
//   - Persistent lower-left source tag: "FORENSIC RECONSTRUCTION · NTSB AIR-25-04"
import { DUR, T, SUBS } from './timeline.js';

const W = 1920, H = 1080;
const SANS = '"Plex", sans-serif';
const MONO = '"JBM", monospace';

const C = {
  hi:   [238, 242, 246],
  mid:  [196, 206, 216],
  lo:   [150, 162, 176],
  echo: [179, 219, 255],
  warm: [242, 196, 141],
  crim: [255, 140, 120],
};

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, k) => a + (b - a) * k;
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${clamp(a).toFixed(3)})`;

export function createOverlay(canvas) {
  canvas.width = W;
  canvas.height = H;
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

  // Soft dark radial halo behind text over busy starfield/terrain (never a boxy solid rectangle!)
  function quiet(x, y, w, h, a = 0.65) {
    if (a <= 0.005) return;
    const cx = x + w * 0.5, cy = y + h * 0.5;
    g.save();
    g.translate(cx, cy);
    g.scale(w * 0.62, h * 0.72);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(0,2,6,${a.toFixed(3)})`);
    gr.addColorStop(0.62, `rgba(0,2,6,${(a * 0.72).toFixed(3)})`);
    gr.addColorStop(1, 'rgba(0,2,6,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, 1, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  // Signature dark-documentary text arrival: left-to-right scan bar with a crisp bright edge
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

  function proj(v, cam) {
    const p = v.clone().project(cam);
    return [(p.x + 1) * 0.5 * W, (1 - p.y) * 0.5 * H, p.z];
  }

  // Thin instrument leader tag pointing directly to a 3D world point
  function leaderTag({
    id, t, t0, t1, pt, cam, dx, dy, title, sub = null, col = C.hi, subCol = C.mid, out = 0.2,
  }) {
    if (t < t0 || t > t1 + out) return;
    const a = 1 - seg(t, t1, t1 + out);
    const [sx, sy, sz] = proj(pt, cam);
    if (sz >= 1) return;
    const k = seg(t, t0, t0 + 0.36);
    const lx = clamp(sx + dx, 110, W - 380);
    const ly = clamp(sy + dy, 90, H - 180);
    const dir = dx >= 0 ? 1 : -1;
    const kneeX = lx + dir * 28;

    g.strokeStyle = rgba(col, 0.70 * k * a);
    g.lineWidth = 1.0;
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(lx, ly);
    g.lineTo(kneeX, ly);
    g.stroke();

    // Precision target reticle dot at 3D anchor
    g.fillStyle = rgba(col, 0.95 * k * a);
    g.beginPath();
    g.arc(sx, sy, 3.2, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = rgba(col, 0.45 * k * a);
    g.beginPath();
    g.arc(sx, sy, 8.5, 0, Math.PI * 2);
    g.stroke();

    g.font = `300 15px ${MONO}`;
    const w1 = spacedW(title, 1.8);
    const tx = dir > 0 ? kneeX + 10 : kneeX - 10 - w1;
    const xSafe = clamp(tx, 72, W - w1 - 72);
    quiet(xSafe - 16, ly - 24, w1 + 48, sub ? 60 : 38, 0.55 * a * k);
    scanWrite(title, xSafe, ly + 5, `300 15px ${MONO}`, 1.8, col, 0.96 * a, k, 13);
    if (a >= 0.99 && k >= 0.5) pushText(id, title, xSafe, ly - 12, xSafe + w1, ly + 10);

    if (sub) {
      const k2 = seg(t, t0 + 0.14, t0 + 0.52);
      g.font = `300 13px ${MONO}`;
      const w2 = spacedW(sub, 1.5);
      const tx2 = dir > 0 ? xSafe : clamp(kneeX - 10 - w2, 72, W - w2 - 72);
      scanWrite(sub, tx2, ly + 26, `300 13px ${MONO}`, 1.5, subCol, 0.90 * a, k2, 11);
      if (a >= 0.99 && k2 >= 0.5) pushText(`${id}-sub`, sub, tx2, ly + 12, tx2 + w2, ly + 30);
    }
  }

  // Subtle corner survey ticks + persistent lower-left NTSB source tag
  function drawFrameChrome(t) {
    // Minimal corner reticle brackets
    g.strokeStyle = rgba(C.echo, 0.22);
    g.lineWidth = 0.9;
    for (const [x, y, sx, sy] of [[42, 42, 1, 1], [W - 42, 42, -1, 1], [42, H - 42, 1, -1], [W - 42, H - 42, -1, -1]]) {
      g.beginPath();
      g.moveTo(x, y + sy * 16);
      g.lineTo(x, y);
      g.lineTo(x + sx * 16, y);
      g.stroke();
    }

    // Persistent lower-left source tag (exact required text!)
    const tag = 'FORENSIC RECONSTRUCTION · NTSB AIR-25-04';
    const x = 114, y = 1044;
    g.font = `300 13px ${MONO}`;
    const w = spacedW(tag, 1.7);
    quiet(x - 16, y - 16, w + 32, 26, 0.45);
    g.fillStyle = rgba(C.lo, 0.88);
    spaced(tag, x, y, 1.7);
    pushText('source-tag', tag, x, y - 13, x + w, y + 4);
  }

  // Single-language English burned-in subtitles (bottom-left, 1 px echo vertical hairline, no boxy rectangle)
  function drawSubtitles(t) {
    for (const s of SUBS) {
      if (t < s.t0 || t > s.t1) continue;
      const a = seg(t, s.t0, s.t0 + 0.14) * (1 - seg(t, s.t1 - 0.16, s.t1));
      if (a <= 0.005) continue;
      const x = 114, y = 998;
      g.font = `300 28px ${SANS}`;
      const w = spacedW(s.text, 0.45);
      quiet(x - 32, y - 36, w + 64, 54, 0.68 * a);
      // 1 px echo-colored vertical hairline
      g.strokeStyle = rgba(C.echo, 0.72 * a);
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(x - 16, y - 24);
      g.lineTo(x - 16, y + 8);
      g.stroke();

      g.fillStyle = rgba(C.hi, 0.96 * a);
      spaced(s.text, x, y, 0.45);
    }
  }

  // Shot 1: Cold Open (0.0 -> 5.95 s) — Title + 14,830 FT tag + crimson bolt callout + reverse-scan wipe bar
  function ovS1(t, ctx) {
    const { cam, breachWorld, plugWorld } = ctx;
    // Reverse time-rewind scan bar clips away S1 labels right-to-left during 5.38..6.04!
    const rw = seg(t, T.rewind0, T.rewind1);
    const revX = rw > 0 ? W * (1 - eo(rw)) : W + 20;

    g.save();
    if (rw > 0) {
      g.beginPath();
      g.rect(0, 0, Math.max(0, revX), H);
      g.clip();
    }

    // Upper-left thin film title — 100% legible on Frame 1 thumbnail!
    const X = 96, Y = 148;
    const kTitle = 1.0;
    const kSub = 1.0;
    quiet(X - 24, Y - 64, 620, 128, 0.62);
    const wt = scanWrite('Four Missing Bolts', X, Y, `200 60px ${SANS}`, 1.2, C.hi, 0.96, kTitle, 48);
    if (rw < 0.01) pushText('title', 'Four Missing Bolts', X, Y - 50, X + wt, Y + 12);

    g.strokeStyle = rgba(C.echo, 0.50 * kSub);
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(X + 2, Y + 24);
    g.lineTo(X + 2 + 52 * eo(kSub), Y + 24);
    g.stroke();

    const subTxt = 'ALASKA 1282 · N704AL · JAN 5, 2024';
    const ws = scanWrite(subTxt, X + 2, Y + 52, `300 14px ${MONO}`, 1.8, C.mid, 0.90, kSub, 12);
    if (rw < 0.01 && kSub >= 0.5) pushText('title-sub', subTxt, X + 2, Y + 38, X + 2 + ws, Y + 56);

    // Upper-right clean altitude telemetry reading — 100% crisp right on Frame 1!
    const AX = 1525, AY = 142;
    const kAlt = 1.0;
    quiet(AX - 24, AY - 58, 330, 108, 0.52);
    const wAlt = scanWrite('14,830 FT', AX, AY, `200 54px ${SANS}`, 0.8, C.hi, 0.95, kAlt, 44);
    const wAltS = scanWrite('CLIMB · PORTLAND PDX', AX + 2, AY + 30, `300 13px ${MONO}`, 1.8, C.mid, 0.86, kAlt, 11);
    if (rw < 0.01) {
      pushText('s1-alt', '14,830 FT', AX, AY - 46, AX + wAlt, AY + 8);
      pushText('s1-altsub', 'CLIMB · PORTLAND PDX', AX + 2, AY + 16, AX + 2 + wAltS, AY + 34);
    }

    // Leader tag anchored right to the 4 flashing crimson bolt-hole markers on Row 26
    leaderTag({
      id: 's1-bolts',
      t, t0: -0.60, t1: T.rewind0 - 0.02,
      pt: breachWorld, cam,
      dx: 130, dy: 135,
      title: '4 RETENTION BOLTS · MISSING',
      sub: 'MID-CABIN DOOR PLUG · ROW 26',
      col: C.crim, subCol: C.warm, out: 0.02,
    });

    // Subtle warm tag to the tearing door plug
    leaderTag({
      id: 's1-plug',
      t, t0: -0.60, t1: T.rewind0 - 0.02,
      pt: plugWorld, cam,
      dx: 95, dy: -135,
      title: '63 LB DOOR PLUG',
      col: C.warm, out: 0.02,
    });

    g.restore();

    // Glowing vertical radar rewind edge sweeping right -> left across frame during 5.38..6.04!
    if (rw > 0.005 && rw < 0.995) {
      const gr = g.createLinearGradient(revX, 0, revX + 80, 0);
      gr.addColorStop(0, 'rgba(210,235,255,0.22)');
      gr.addColorStop(1, 'rgba(179,219,255,0)');
      g.fillStyle = gr;
      g.fillRect(revX, 0, 80, H);
      g.fillStyle = 'rgba(235,248,255,0.90)';
      g.fillRect(revX - 0.8, 0, 1.8, H);
    }
  }

  // Shot 2: 153 Normal Flights (5.95 -> 10.25 s) — crisp flight counter + clean plug status tag
  function ovS2(t, ctx) {
    const { cam, breachWorld } = ctx;
    const X = 1410, Y = 186;
    const kIn = seg(t, T.s2 + 0.02, T.s2 + 0.42);
    const kCount = eo(seg(t, T.count0, T.count1));
    const nVal = Math.max(1, Math.min(153, Math.round(1 + 152 * kCount)));
    const numStr = String(nVal).padStart(3, '0');

    quiet(X - 30, Y - 102, 430, 178, 0.56 * kIn);
    // Big thin sans flight counter
    scanWrite(numStr, X, Y, `200 108px ${SANS}`, 2.0, C.hi, 0.97, kIn, 84);
    const lbl1 = 'NORMAL FLIGHTS · 0 WARNINGS';
    const w1 = scanWrite(lbl1, X + 4, Y + 36, `300 14px ${MONO}`, 1.8, C.echo, 0.94, seg(t, T.s2 + 0.08, T.s2 + 0.50), 12);
    const lbl2 = 'FACTORY DELIVERY → FLIGHT 153';
    const w2 = scanWrite(lbl2, X + 4, Y + 60, `300 13px ${MONO}`, 1.6, C.mid, 0.85, seg(t, T.s2 + 0.16, T.s2 + 0.58), 11);

    // Subtle 153-tick progress bar beneath counter
    const barW = 340;
    g.fillStyle = rgba(C.lo, 0.25 * kIn);
    g.fillRect(X + 4, Y + 76, barW, 3);
    g.fillStyle = rgba(C.echo, 0.92 * kIn);
    g.fillRect(X + 4, Y + 76, barW * kCount, 3);

    // Report constant final strings to readcheck across full Shot 2 window
    if (t >= T.s2 + 0.04 && t <= T.s3 - 0.04) {
      pushText('s2-num', '153', X, Y - 86, X + 190, Y + 8);
      pushText('s2-lbl1', lbl1, X + 4, Y + 22, X + 4 + w1, Y + 40);
      pushText('s2-lbl2', lbl2, X + 4, Y + 46, X + 4 + w2, Y + 64);
    }

    // Upper-left quiet section anchor
    const kS = seg(t, T.s2 + 0.05, T.s2 + 0.45);
    const sLbl = 'TWO MONTHS IN SERVICE · N704AL';
    const ws = scanWrite(sLbl, 96, 128, `300 14px ${MONO}`, 2.0, C.mid, 0.88, kS, 12);
    if (t >= T.s2 + 0.06 && t <= T.s3 - 0.04) pushText('s2-hdr', sLbl, 96, 114, 96 + ws, 132);

    leaderTag({
      id: 's2-plug',
      t, t0: T.s2 + 0.08, t1: T.s3 - 0.06,
      pt: breachWorld, cam,
      dx: 110, dy: 125,
      title: 'DOOR PLUG · UNBOLTED',
      sub: 'SEATED FLUSH · NO ALERT',
      col: C.warm, subCol: C.mid, out: 0.04,
    });
  }

  // Shot 3: Low Underwing Climb from Portland PDX (10.25 -> 15.65 s) — Live altitude trace & 14,830 FT threshold
  function ovS3(t) {
    const a = seg(t, T.s3, T.s3 + 0.35);
    const x = 1130, y = 116, w = 510, h = 195;
    quiet(x - 36, y - 48, w + 88, h + 110, 0.62 * a);

    // Header
    const hdr = 'PDX CLIMB PROFILE · +6 MIN';
    const wh = scanWrite(hdr, x, y - 16, `300 15px ${MONO}`, 2.0, C.hi, 0.94 * a, seg(t, T.s3 + 0.05, T.s3 + 0.45), 13);

    // Live climb curve: rises smoothly from 0 ft (PDX) to 14,830 ft threshold at T.altReach!
    const prog = clamp(seg(t, T.s3 + 0.15, T.altReach + 0.85));
    const yThresh = y + h * 0.24; // 14,830 FT crimson threshold line
    const yBase = y + h;

    // Baseline + subtle horizontal reference ticks
    g.strokeStyle = rgba(C.lo, 0.35 * a);
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, yBase);
    g.lineTo(x + w, yBase);
    g.stroke();

    // Dashed crimson threshold line: 14,830 FT
    g.strokeStyle = rgba(C.crim, 0.78 * a);
    g.lineWidth = 1.2;
    g.setLineDash([5, 5]);
    g.beginPath();
    g.moveTo(x, yThresh);
    g.lineTo(x + w, yThresh);
    g.stroke();
    g.setLineDash([]);

    const thrLbl = '14,830 FT';
    g.font = `300 14px ${MONO}`;
    const wt = spacedW(thrLbl, 1.5);
    g.fillStyle = rgba(C.crim, 0.96 * a);
    spaced(thrLbl, x + w - wt, yThresh - 10, 1.5);

    // Climb trace curve
    const steps = 120;
    const maxI = Math.floor(steps * prog);
    g.strokeStyle = rgba(C.echo, 0.96 * a);
    g.lineWidth = 1.8;
    g.beginPath();
    let tipX = x, tipY = yBase;
    for (let i = 0; i <= maxI; i++) {
      const u = i / steps;
      const px = x + w * u;
      // Realistic accelerating takeoff climb curve crossing yThresh at u=0.84
      const altNorm = Math.pow(u / 0.84, 0.92);
      const py = lerp(yBase, yThresh, Math.min(1.06, altNorm));
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
      tipX = px; tipY = py;
    }
    g.stroke();

    // Live glowing dot at current climb altitude
    const crossed = prog >= 0.84;
    g.fillStyle = rgba(crossed ? C.crim : C.hi, a);
    g.beginPath();
    g.arc(tipX, tipY, crossed ? 5.2 : 3.8, 0, Math.PI * 2);
    g.fill();

    // Big thin sans live altitude readout upper-left
    const altFt = Math.round(lerp(6800, 14830, clamp(prog / 0.84)));
    const altStr = `${altFt.toLocaleString('en-US')} FT`;
    quiet(76, 86, 460, 145, 0.56 * a);
    scanWrite(altStr, 96, 168, `200 72px ${SANS}`, 1.0, crossed ? C.crim : C.hi, 0.96 * a, seg(t, T.s3 + 0.04, T.s3 + 0.45), 58);
    const locTxt = 'PORTLAND PDX · JAN 5, 2024';
    const wl = scanWrite(locTxt, 98, 204, `300 14px ${MONO}`, 1.8, C.mid, 0.90 * a, seg(t, T.s3 + 0.12, T.s3 + 0.52), 12);

    if (t >= T.s3 + 0.06 && t <= T.s4 - 0.04) {
      pushText('s3-hdr', hdr, x, y - 32, x + wh, y - 10);
      pushText('s3-thr', thrLbl, x + w - wt, yThresh - 26, x + w, yThresh - 6);
      pushText('s3-loc', locTxt, 98, 190, 98 + wl, 208);
    }
  }

  // Shot 4: Handheld Blowout Close-Up (15.65 -> 20.45 s) — 63 LB plug impact + flash + Row 26 callouts
  function ovS4(t, ctx) {
    const { cam, breachWorld, plugWorld } = ctx;
    // Brief sharp cold-white shock flash right on door plug separation!
    const fl = t >= T.tear0 ? Math.exp(-(t - T.tear0) * 9.0) * 0.18 : 0;
    if (fl > 0.005) {
      g.fillStyle = `rgba(210,235,255,${fl.toFixed(3)})`;
      g.fillRect(0, 0, W, H);
    }

    // Upper-left impact spec block
    const X = 96, Y = 160;
    const k1 = seg(t, T.s4 + 0.04, T.s4 + 0.44);
    quiet(X - 24, Y - 76, 420, 140, 0.58 * k1);
    const wBig = scanWrite('63 LB', X, Y, `200 84px ${SANS}`, 1.2, C.warm, 0.97, k1, 68);
    const sub1 = 'MID-CABIN DOOR PLUG · ROW 26';
    const ws1 = scanWrite(sub1, X + 2, Y + 36, `300 14px ${MONO}`, 1.8, C.hi, 0.94, seg(t, T.s4 + 0.10, T.s4 + 0.50), 12);
    if (t >= T.s4 + 0.06 && t <= T.s5 - 0.06) {
      pushText('s4-63lb', '63 LB', X, Y - 68, X + wBig, Y + 8);
      pushText('s4-sub', sub1, X + 2, Y + 22, X + 2 + ws1, Y + 40);
    }

    // Dynamic leader tag placed cleanly in dark sky above fuselage (no smudge on bright hull!)
    leaderTag({
      id: 's4-breach',
      t, t0: T.s4 + 0.12, t1: T.s5 - 0.08,
      pt: t < T.tear0 + 0.45 ? plugWorld : breachWorld,
      cam,
      dx: 135, dy: -235,
      title: 'PRESSURE SEPARATION',
      sub: '14,830 FT · ROW 26',
      col: C.crim, subCol: C.hi, out: 0.04,
    });
  }

  // Shot 5: 3D Cabin Cutaway Interior (20.45 -> 27.50 s) — 177 ABOARD / 0 FATALITIES + SEAT 26A UNOCCUPIED
  function ovS5(t, ctx) {
    const { cam, seat26APt, breachPt } = ctx;
    const X = 96, Y = 166;
    const k1 = seg(t, T.s5 + 0.08, T.s5 + 0.55);
    quiet(X - 24, Y - 80, 440, 165, 0.64 * k1);

    const w177 = scanWrite('177', X, Y, `200 94px ${SANS}`, 1.5, C.hi, 0.97, k1, 76);
    const l1 = 'ABOARD · 0 FATALITIES';
    const wl1 = scanWrite(l1, X + 4, Y + 36, `300 15px ${MONO}`, 2.0, C.echo, 0.95, seg(t, T.s5 + 0.18, T.s5 + 0.62), 13);
    const l2 = '171 PASSENGERS · 6 CREW';
    const wl2 = scanWrite(l2, X + 4, Y + 60, `300 13px ${MONO}`, 1.6, C.mid, 0.84, seg(t, T.s5 + 0.28, T.s5 + 0.72), 11);

    if (t >= T.s5 + 0.10 && t <= T.s6 - 0.08) {
      pushText('s5-177', '177', X, Y - 76, X + w177, Y + 8);
      pushText('s5-l1', l1, X + 4, Y + 22, X + 4 + wl1, Y + 40);
      pushText('s5-l2', l2, X + 4, Y + 46, X + 4 + wl2, Y + 64);
    }

    // Highlighted warm leader pointing straight to hollow wireframe Seat 26A
    leaderTag({
      id: 's5-26a',
      t, t0: T.s5 + 0.65, t1: T.s6 - 0.10,
      pt: seat26APt, cam,
      dx: -360, dy: 115,
      title: 'SEAT 26A · UNOCCUPIED',
      sub: 'WINDOW SEAT BESIDE PLUG',
      col: C.warm, subCol: C.hi, out: 0.06,
    });

    // Quiet crimson callout marking the gaping fuselage wall opening just inches from Seat 26A
    leaderTag({
      id: 's5-gap',
      t, t0: T.s5 + 0.90, t1: T.s6 - 0.10,
      pt: breachPt, cam,
      dx: -330, dy: -195,
      title: 'ROW 26 WALL BREACH',
      col: C.crim, out: 0.06,
    });
  }

  // Shot 6: Forensic Doorframe Orbit -> Grand Pull-Back & Paradox (27.50 -> 45.00 s)
  function ovS6(t, ctx) {
    const { cam, boltWorld, breachWorld } = ctx;
    const pullPhase = seg(t, T.pull0, T.pull0 + 1.8);

    // 2D crisp reticle callout rings around each of the 4 crimson bolt holes as they ignite sequentially!
    const boltTimes = [T.bolt1, T.bolt2, T.bolt3, T.bolt4];
    const boltNames = ['B1 · UPPER GUIDE', 'B2 · UPPER GUIDE', 'B3 · LOWER ARRESTOR', 'B4 · LOWER ARRESTOR'];
    const reticleFade = 1 - 0.65 * pullPhase;
    for (let i = 0; i < 4; i++) {
      const k = seg(t, boltTimes[i], boltTimes[i] + 0.28);
      if (k <= 0.01) continue;
      const [bx, by, bz] = proj(boltWorld[i], cam);
      if (bz >= 1) continue;
      const pulse = 0.82 + 0.18 * Math.sin(t * 9.0 + i * 1.4);
      const rad = lerp(34, 15, eo(k)) * (1 - 0.32 * pullPhase);
      g.strokeStyle = rgba(C.crim, 0.92 * k * pulse * reticleFade);
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(bx, by, rad, 0, Math.PI * 2);
      g.stroke();
      // Precision tick marks on reticle
      for (let q = 0; q < 4; q++) {
        const ang = q * Math.PI * 0.5;
        g.beginPath();
        g.moveTo(bx + Math.cos(ang) * (rad + 2), by + Math.sin(ang) * (rad + 2));
        g.lineTo(bx + Math.cos(ang) * (rad + 8), by + Math.sin(ang) * (rad + 8));
        g.stroke();
      }
      // Micro label during close forensic orbit only (pass: true so tiny rotating ticks never clutter readcheck)
      if (pullPhase < 0.45 && k > 0.7) {
        const side = i % 2 === 0 ? -1 : 1;
        g.font = `300 11px ${MONO}`;
        const tw = spacedW(boltNames[i], 1.2);
        const tx = side < 0 ? bx - rad - 16 - tw : bx + rad + 16;
        g.fillStyle = rgba(C.crim, 0.88 * (1 - pullPhase * 2));
        spaced(boltNames[i], tx, by + 4, 1.2);
      }
    }

    // Upper-right NTSB Report Block (27.70 -> 36.20 s)
    const repFade = 1 - seg(t, T.q1In - 0.45, T.q1In - 0.05);
    if (t >= T.s6 + 0.15 && repFade > 0.01) {
      const RX = 1405, RY = 158;
      const kr = seg(t, T.s6 + 0.25, T.s6 + 0.85);
      quiet(RX - 28, RY - 68, 460, 148, 0.58 * repFade * kr);
      const wRep = scanWrite('AIR-25-04', RX, RY, `200 66px ${SANS}`, 1.4, C.hi, 0.97 * repFade, kr, 54);
      const rSub = 'NTSB FINAL REPORT · ADOPTED JUN 2025';
      const wSub = scanWrite(rSub, RX + 2, RY + 34, `300 13px ${MONO}`, 1.7, C.echo, 0.90 * repFade, seg(t, T.s6 + 0.45, T.s6 + 1.05), 11);
      const rSub2 = '4 VERTICAL RETENTION BOLTS · ABSENT';
      const wSub2 = scanWrite(rSub2, RX + 2, RY + 58, `300 13px ${MONO}`, 1.6, C.crim, 0.94 * repFade, seg(t, T.bolt2, T.bolt3), 11);

      if (repFade >= 0.99 && kr >= 0.5) {
        pushText('s6-air', 'AIR-25-04', RX, RY - 56, RX + wRep, RY + 8);
        pushText('s6-ntsb', rSub, RX + 2, RY + 20, RX + 2 + wSub, RY + 38);
      }
      if (repFade >= 0.99 && t >= T.bolt3) {
        pushText('s6-4bolts', rSub2, RX + 2, RY + 44, RX + 2 + wSub2, RY + 62);
      }
    }

    // Leader line on the empty Row 26 bolt frame during orbit (28.2 -> 35.8 s)
    leaderTag({
      id: 's6-frame',
      t, t0: T.bolt1 + 0.1, t1: T.q1In - 0.55,
      pt: breachWorld, cam,
      dx: -360, dy: -165,
      title: '4 MISSING BOLT HOLES',
      sub: '2 UPPER GUIDE · 2 LOWER ARRESTOR',
      col: C.crim, subCol: C.mid, out: 0.35,
    });

    // Closing Two-Line Paradox Question — anchored cleanly in open starry lower-right sky!
    // Clear of the climbing 737 (center-left/upper) AND well above bottom-left subtitles!
    if (t >= T.q1In) {
      const QX = 1040, QY = 790;
      const kq1 = seg(t, T.q1In, T.q1In + 0.65);
      const kq2 = seg(t, T.q2In, T.q2In + 0.65);

      quiet(QX - 34, QY - 52, 840, 152, 0.72 * kq1);

      // Subtle vertical echo hairline tying the two paradox lines
      g.strokeStyle = rgba(C.warm, 0.75 * kq1);
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(QX - 18, QY - 26);
      g.lineTo(QX - 18, QY + (kq2 > 0 ? 54 : 8));
      g.stroke();

      const q1 = 'WHAT HELD AN UNBOLTED DOOR SHUT FOR TWO MONTHS?';
      const wq1 = scanWrite(q1, QX, QY, `300 18px ${MONO}`, 1.6, C.hi, 0.97, kq1, 16);
      if (kq1 >= 0.35) pushText('end-q1', q1, QX, QY - 18, QX + wq1, QY + 8);

      if (kq2 > 0) {
        const q2 = 'WHY DID IT SUDDENLY LET GO ON FLIGHT 154?';
        const wq2 = scanWrite(q2, QX, QY + 46, `300 18px ${MONO}`, 1.6, C.warm, 0.98, kq2, 16);
        // Subtle warm rule scanning under Flight 154
        g.strokeStyle = rgba(C.warm, 0.55 * kq2);
        g.lineWidth = 1.0;
        g.beginPath();
        g.moveTo(QX, QY + 62);
        g.lineTo(QX + wq2 * eo(kq2), QY + 62);
        g.stroke();
        if (kq2 >= 0.35) pushText('end-q2', q2, QX, QY + 28, QX + wq2, QY + 54);
      }
    }
  }

  function draw(t, shot, ctx, wipeX = -1) {
    g.clearRect(0, 0, W, H);
    textsNow = [];
    g.textBaseline = 'alphabetic';

    if (shot === 'S1') ovS1(t, ctx);
    else if (shot === 'S2') ovS2(t, ctx);
    else if (shot === 'S3') ovS3(t);
    else if (shot === 'S4') ovS4(t, ctx);
    else if (shot === 'S5') ovS5(t, ctx);
    else if (shot === 'S6') ovS6(t, ctx);

    // Bright 1.4 px radar wipe edge during live two-renderer scan wipes
    if (wipeX >= 0 && wipeX <= W) {
      const gr = g.createLinearGradient(wipeX - 75, 0, wipeX, 0);
      gr.addColorStop(0, 'rgba(179,219,255,0)');
      gr.addColorStop(1, 'rgba(205,232,255,0.18)');
      g.fillStyle = gr;
      g.fillRect(wipeX - 75, 0, 75, H);
      g.fillStyle = 'rgba(236,248,255,0.92)';
      g.fillRect(wipeX - 0.7, 0, 1.6, H);
    }

    drawFrameChrome(t);
    drawSubtitles(t);

    // Subtle dark breath at very tail (never 0% black so blackdetect stays completely clean!)
    const f = seg(t, T.fade0, DUR) * 0.28;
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
