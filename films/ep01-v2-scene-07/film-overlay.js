// HTML/SVG overlay layer for Color-Coded Mechanism (STYLE.md §4: three levels only + synchronized mechanical gauges).
// Features:
//   - Tertiary figure lines (FIG. 1..5, top left)
//   - Compact 3-system colour legend during overview shots
//   - Primary headlines & comparison numerals (e.g., 73° vanishing stability)
//   - Synchronized right-hand Parameter & GZ Stability Curve panel (STYLE.md §8 / frame 3 grammar)
//   - Projected 3D part labels (leader -> colour dot -> name + subline; active = primary, explained = secondary grey)
//   - Projected 3D inclinometer degree ticks (0°, 30°, 60°, 73°, 90°), depth markers (0 m .. 50 m), and G/B force vector labels
//   - Single-language English subtitles (bottom left, no plate) & engineering drawing title block (60.4 -> 65.0 s)
import { gzAt, stabilityState } from './physics.js';

const NS = 'http://www.w3.org/2000/svg';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = u => u * u * (3 - 2 * u);
const eo = u => 1 - Math.pow(1 - u, 3);
const back = u => { const s = 1.85; u -= 1; return u * u * ((s + 1) * u + s) + 1; };
const mixHex = (a, b, k) => {
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return 'rgb(' + pa.map((v, i) => Math.round(v + (pb[i] - v) * k)).join(',') + ')';
};
const INK = '#25282D', MID = '#6F6A62', GREY = '#8C867D', SUBC = '#5E5A54';

export function makeOverlay({ PAL, scr3, CUE, SUBS, ANCHOR }) {
  const ov = document.getElementById('ov'), svg = document.getElementById('lines');
  const div = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; ov.appendChild(d); return d; };
  const sEl = (tag, attrs, parent = svg) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    parent.appendChild(e);
    return e;
  };

  // ── 1. Tertiary figure line (top left, one per mechanical phase)
  const KICK = [
    [0.0,  10.4, 'Fig. 1 &nbsp;·&nbsp; Midship stability section &nbsp;·&nbsp; real-time knockdown (&lt; 15 s)'],
    [10.4, 21.4, 'Fig. 2 &nbsp;·&nbsp; Vanishing stability threshold &nbsp;·&nbsp; shown at 1/10 speed'],
    [21.4, 29.4, 'Fig. 3 &nbsp;·&nbsp; Zero-wind righting-arm test &nbsp;·&nbsp; GZ &lt; 0 past 73°'],
    [29.4, 37.4, 'Fig. 4 &nbsp;·&nbsp; Starboard downflooding &nbsp;·&nbsp; sequential hull ingress'],
    [37.4, 45.4, 'Fig. 5 &nbsp;·&nbsp; Geared depth column &nbsp;·&nbsp; ~18 min to 50 m seabed'],
    [45.4, 59.4, 'Fig. 6 &nbsp;·&nbsp; Hydrostatic release unit (HRU) &nbsp;·&nbsp; exploded by system'],
    [59.4, 65.5, 'Fig. 7 &nbsp;·&nbsp; Complete failure cascade &nbsp;·&nbsp; S/Y Bayesian (MAIB 22/2026)'],
  ].map(([a, b, h]) => { const d = div('o kick fk', h); return { a, b, d }; });

  // ── 2. Compact 3-system colour key (shown during SH1 opening & SH7 final pull-out)
  const legend = div('o legend', `
    <div class="leg-item"><span class="sw" style="background:${PAL.energy}"></span>Force &amp; Gravity</div>
    <div class="leg-item"><span class="sw" style="background:${PAL.trans}"></span>Downflooding</div>
    <div class="leg-item"><span class="sw" style="background:${PAL.reg}"></span>Instruments &amp; HRU</div>
    <div class="leg-item"><span class="sw" style="background:${PAL.accent}"></span>Failure Threshold</div>
  `);

  // ── 3. Primary headlines & comparison numerals
  const HEAD = [
    {
      id: 'knockdown', on: 1.6, back: 99, out: 9.6, cls: 't1', x: 112, y: 174,
      html: 'Knockdown<br>to 90°<div class="sub-line">0° → 73° → 90° in under 15 seconds</div>',
    },
    {
      id: 'avs73', on: 21.7, back: 99, out: 29.0, cls: 'ratio', x: 112, y: 174,
      html: `<div class="big">73<span>°</span></div>
             <div class="rl">Angle of vanishing stability</div>
             <div class="rm">Probable condition · GZ = 0 m · MAIB 22/2026</div>`,
    },
    {
      id: 'depth50', on: 38.6, back: 99, out: 45.2, cls: 'ratio', x: 112, y: 174,
      html: `<div class="big">50<span>m</span></div>
             <div class="rl">Seabed depth · ~18 min after knockdown</div>
             <div class="rm">Uncontrolled starboard downflooding</div>`,
    },
    {
      id: 'hru0', on: 51.6, back: 99, out: 59.1, cls: 'ratio', x: 112, y: 174,
      html: `<div class="big">0<span>auto</span></div>
             <div class="rl">Liferafts automatically released or inflated</div>
             <div class="rm">Manual painter deployment in pitch darkness</div>`,
    },
  ].map(h => {
    const d = div('o head ' + h.cls, h.html);
    d.style.left = h.x + 'px';
    d.style.top = h.y + 'px';
    return { ...h, d };
  });

  // ── 4. Synchronized Parameter & GZ Curve Panel (right clear third: SH1, SH2, SH3, SH5)
  const panel = div('o panel', `
    <div class="p-kick" id="p-kick">LIVE TELEMETRY · STATION 1</div>
    <div class="p-title" id="p-title">Stability &amp; Heel</div>
    <div class="ro-list">
      <div class="ro"><div><div class="k" id="rk0">Inclinometer</div><div class="note" id="rn0">starboard heel angle</div></div><div class="v" id="rv0">0.0<u>°</u></div></div>
      <div class="ro"><div><div class="k" id="rk1">Righting arm GZ</div><div class="note" id="rn1">modeled restoring lever</div></div><div class="v" id="rv1">+0.00<u>m</u></div></div>
      <div class="ro"><div><div class="k" id="rk2">Elapsed clock</div><div class="note" id="rn2">knockdown duration (&lt; 15 s)</div></div><div class="v" id="rv2">0.0<u>s</u></div></div>
    </div>
    <div class="chart-head"><b id="ch-lbl">Righting Lever GZ vs. Heel</b><span id="ch-tag">AVS ≈ 73°</span></div>
    <div class="chart-box"><svg id="chart-svg" width="430" height="210" style="overflow:visible"></svg></div>
  `);
  const pKick = panel.querySelector('#p-kick'), pTitle = panel.querySelector('#p-title');
  const rk = [0, 1, 2].map(i => panel.querySelector('#rk' + i));
  const rn = [0, 1, 2].map(i => panel.querySelector('#rn' + i));
  const rv = [0, 1, 2].map(i => panel.querySelector('#rv' + i));
  const chLbl = panel.querySelector('#ch-lbl'), chTag = panel.querySelector('#ch-tag');
  const chSvg = panel.querySelector('#chart-svg');

  // Pre-build static GZ curve SVG path
  function drawStabilityChart(heelDeg, gzVal, windOn) {
    chSvg.innerHTML = '';
    const cx = 8, cy = 12, cw = 374, ch = 166;
    const xOf = deg => cx + (deg / 90) * cw;
    const yOf = g => cy + ch - ((g + 0.9) / 2.6) * ch; // range -0.9 .. +1.7 m
    const y0 = yOf(0);
    // Horizontal grid lines
    for (const v of [-0.5, 0, 0.5, 1.0, 1.5]) {
      sEl('line', {
        x1: cx, x2: cx + cw, y1: yOf(v), y2: yOf(v),
        stroke: v === 0 ? '#25282D' : '#E0DBD2',
        'stroke-width': v === 0 ? 1.3 : 1,
        'stroke-dasharray': v === 0 ? 'none' : 'none',
      }, chSvg);
      const tx = sEl('text', { x: cx + cw + 8, y: yOf(v) + 4, fill: v === 0 ? '#25282D' : '#8C867D', 'font-family': 'Plex Mono', 'font-size': 11 }, chSvg);
      tx.textContent = (v > 0 ? '+' : '') + v.toFixed(1) + 'm';
    }
    // Shaded negative-stability region (> 73 deg)
    const x73 = xOf(73);
    sEl('rect', { x: x73, y: y0, width: xOf(90) - x73, height: cy + ch - y0, fill: '#E8472A', opacity: 0.08 }, chSvg);
    // Vertical 73° dashed threshold line
    sEl('line', { x1: x73, x2: x73, y1: cy, y2: cy + ch, stroke: PAL.accent, 'stroke-width': 1.25, 'stroke-dasharray': '4 4' }, chSvg);
    const t73 = sEl('text', { x: x73 - 26, y: cy + 12, fill: PAL.accent, 'font-family': 'Plex Mono', 'font-size': 12, 'font-weight': 500 }, chSvg);
    t73.textContent = '73°';
    // X-axis ticks
    for (const d of [0, 30, 60, 90]) {
      const tx = sEl('text', { x: xOf(d) - (d === 90 ? 18 : d ? 10 : 0), y: cy + ch + 18, fill: '#8C867D', 'font-family': 'Plex Mono', 'font-size': 11 }, chSvg);
      tx.textContent = d + '°';
    }
    // Positive part of GZ curve (0..73) in grey-violet, negative part (73..90) in accent red-orange
    const ptsPos = [], ptsNeg = [];
    for (let d = 0; d <= 90; d += 1) {
      const p = `${xOf(d).toFixed(1)},${yOf(gzAt(d)).toFixed(1)}`;
      if (d <= 73) ptsPos.push(p);
      if (d >= 73) ptsNeg.push(p);
    }
    sEl('path', { d: 'M' + ptsPos.join(' L'), fill: 'none', stroke: PAL.reg, 'stroke-width': 2.6, 'stroke-linecap': 'round' }, chSvg);
    sEl('path', { d: 'M' + ptsNeg.join(' L'), fill: 'none', stroke: PAL.accent, 'stroke-width': 2.6, 'stroke-linecap': 'round' }, chSvg);

    // Optional wind heeling lever overlay when wind is active vs dropped
    if (windOn) {
      const wPts = [];
      for (let d = 0; d <= 90; d += 3) {
        const w = 1.58 * Math.pow(Math.cos(d * Math.PI / 180 * 0.55), 1.35);
        wPts.push(`${xOf(d).toFixed(1)},${yOf(w).toFixed(1)}`);
      }
      sEl('path', { d: 'M' + wPts.join(' L'), fill: 'none', stroke: PAL.energy, 'stroke-width': 1.7, 'stroke-dasharray': '5 4', opacity: 0.9 }, chSvg);
    }

    // Live operating point
    const px = xOf(heelDeg), py = yOf(gzVal);
    const col = heelDeg >= 72.5 ? PAL.accent : PAL.reg;
    sEl('line', { x1: px, x2: px, y1: y0, y2: py, stroke: col, 'stroke-width': 1.3, 'stroke-dasharray': '3 3' }, chSvg);
    sEl('circle', { cx: px, cy: py, r: 6.5, fill: col, stroke: PAL.paper, 'stroke-width': 2.4 }, chSvg);
  }

  function drawDepthChart(depthM, sinkMin) {
    chSvg.innerHTML = '';
    const cx = 8, cy = 12, cw = 374, ch = 166;
    const xOf = m => cx + (m / 18) * cw;
    const yOf = d => cy + (d / 50) * ch;
    for (const d of [0, 25, 50]) {
      sEl('line', { x1: cx, x2: cx + cw, y1: yOf(d), y2: yOf(d), stroke: d === 50 ? PAL.accent : '#E0DBD2', 'stroke-width': d === 50 ? 1.4 : 1, 'stroke-dasharray': d === 50 ? '4 4' : 'none' }, chSvg);
      const tx = sEl('text', { x: cx + cw + 8, y: yOf(d) + 4, fill: d === 50 ? PAL.accent : '#8C867D', 'font-family': 'Plex Mono', 'font-size': 11 }, chSvg);
      tx.textContent = d + 'm';
    }
    for (const m of [0, 6, 12, 18]) {
      const tx = sEl('text', { x: xOf(m) - (m === 18 ? 28 : m ? 12 : 0), y: cy + ch + 18, fill: '#8C867D', 'font-family': 'Plex Mono', 'font-size': 11 }, chSvg);
      tx.textContent = m + 'm';
    }
    // Smooth descent profile
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const m = (i / 40) * 18;
      const d = m < 3.2 ? 0 : 50 * ss((m - 3.2) / 14.8);
      pts.push(`${xOf(m).toFixed(1)},${yOf(d).toFixed(1)}`);
    }
    sEl('path', { d: 'M' + pts.join(' L'), fill: 'none', stroke: PAL.trans, 'stroke-width': 2.6, 'stroke-linecap': 'round' }, chSvg);
    const px = xOf(sinkMin), py = yOf(depthM);
    const col = depthM >= 49.2 ? PAL.accent : PAL.trans;
    sEl('line', { x1: cx, x2: px, y1: py, y2: py, stroke: col, 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }, chSvg);
    sEl('circle', { cx: px, cy: py, r: 6.5, fill: col, stroke: PAL.paper, 'stroke-width': 2.4 }, chSvg);
  }

  // ── 5. Projected 3D Part Labels (grow out of the part: leader -> colour dot -> text)
  const LABELS = [
    {
      id: 'mast', name: 'Heeling lever', sub: 'bare mast & rig torque', col: PAL.energy,
      on: 2.3, back: 6.2, out: 9.8, side: 'left', pin: () => [420, 420],
      at: () => ANCHOR.mastTip(),
    },
    {
      id: 'inclin', name: 'Inclinometer gear', sub: '54:18 involute sector (3:1)', col: PAL.reg,
      on: 4.0, back: 8.8, out: 10.3, side: 'left', pin: () => [420, 660],
      at: () => ANCHOR.pinion(),
    },
    {
      id: 'detent', name: '73° threshold pawl', sub: 'righting stability vanishes', col: PAL.accent, accent: true,
      on: 15.05, back: 20.8, out: 21.4, side: 'left', pin: () => [935, 195],
      at: () => ANCHOR.detent73(),
    },
    {
      id: 'gravG', name: 'Gravity (G)', sub: 'starboard of buoyancy · GZ < 0', col: PAL.energy,
      on: 24.4, back: 28.6, out: 29.3, side: 'left', pin: () => [500, 470],
      at: () => ANCHOR.bobG(),
    },
    {
      id: 'buoyB', name: 'Buoyancy (B)', sub: 'no upright restoring couple', col: PAL.trans,
      on: 25.2, back: 28.6, out: 29.3, side: 'left', pin: () => [500, 640],
      at: () => ANCHOR.bobB(),
    },
    {
      id: 'vent', name: 'Deck openings', sub: 'submerged starboard ingress', col: PAL.trans,
      on: 31.1, back: 34.4, out: 37.3, side: 'left', pin: () => [490, 310],
      at: () => ANCHOR.vent1(),
    },
    {
      id: 'compart', name: 'Hull compartments', sub: 'progressive downflooding', col: PAL.trans,
      on: 33.4, back: 36.8, out: 37.3, side: 'right', pin: () => [1460, 470],
      at: () => ANCHOR.floodMid(),
    },
    {
      id: 'rack', name: '50 m depth rack', sub: '16-tooth pinion · ~18 min', col: PAL.reg,
      on: 39.2, back: 43.8, out: 45.2, side: 'left', pin: () => [430, 520],
      at: () => ANCHOR.depthPinion(),
    },
    {
      id: 'canister', name: 'Liferaft canister', sub: 'stowed pack & CO₂ cylinder', col: PAL.reg,
      on: 46.5, back: 49.0, out: 59.0, side: 'left', pin: () => [480, 490],
      at: () => ANCHOR.canister(),
    },
    {
      id: 'hruLatch', name: 'Hydrostatic release', sub: 'failed to trip automatically', col: PAL.accent, accent: true,
      on: 51.55, back: 56.0, out: 59.2, side: 'right', pin: () => [1380, 330],
      at: () => ANCHOR.hruLatch(),
    },
    {
      id: 'manualSpool', name: 'Manual painter', sub: 'deployed by crew in darkness', col: PAL.reg,
      on: 55.0, back: 99, out: 59.2, side: 'right', pin: () => [1380, 620],
      at: () => ANCHOR.manualSpool(),
    },
  ].map(l => {
    const dot = div('dot'); dot.style.background = l.col;
    const box = div('o co', `<div class="nm">${l.name}</div><div class="d">${l.sub}</div>`);
    return { ...l, dot, box, nm: box.children[0], d: box.children[1] };
  });

  // ── 6. Final Engineering Title Block (bottom left, 60.4 -> 65.0 s, zero LemoLab branding)
  const TB_ROWS = [
    ['Vessel', '<span class="v1">S/Y Bayesian (56 m)</span>', 'S/Y Bayesian (56 m)'],
    ['Sequence', '<span class="v2">Knockdown, Flooding &amp; Liferafts</span>', 'Knockdown, Flooding & Liferafts'],
    ['Source', '<span class="v3">UK MAIB Report No. 22/2026</span>', 'UK MAIB Report No. 22/2026'],
  ];
  const tb = div('o tb', TB_ROWS.map(([k, v]) => `<div class="row"><i class="rule"></i><span class="k">${k}</span><span class="v">${v}</span></div>`).join('') + '<i class="rule end"></i>');
  const tbRows = [...tb.querySelectorAll('.row')], tbEnd = tb.querySelector('.rule.end');

  // ── 7. Single-language English Subtitles (bottom left, no plate)
  const sub = div('o subs', '<div class="en"></div>');
  const NOSUBS = new URLSearchParams(location.search).has('nosubs');
  const sEn = sub.children[0];

  // Dynamic projected degree & depth tags container (rendered inside SVG for crispness)
  const cues = LABELS.map(l => ({ t: l.on, id: l.id })).concat(TB_ROWS.map((r, i) => ({ t: CUE.credit + i * 0.16, id: 'credit-' + i })));

  function labelState(t, l) {
    return {
      lead: eo(seg(t, l.on, l.on + 0.30)),
      pop: seg(t, l.on + 0.14, l.on + 0.40),
      txt: ss(seg(t, l.on + 0.22, l.on + 0.56)),
      back: ss(seg(t, l.back, l.back + 0.50)),
      out: ss(seg(t, l.out, l.out + 0.30)),
    };
  }

  function update(t, st) {
    // Figure line
    for (const k of KICK) {
      const op = ss(seg(t, k.a, k.a + 0.35)) * (1 - ss(seg(t, k.b - 0.25, k.b)));
      k.d.style.opacity = op;
      k.d.style.display = op > 0.01 ? 'block' : 'none';
    }

    // Legend strip: visible on SH7 final wide overview (59.8..65.0) where top-left is wide open paper
    const legOp = ss(seg(t, 59.8, 60.5));
    legend.style.opacity = legOp;
    legend.style.display = legOp > 0.01 ? 'flex' : 'none';

    // Primary headlines
    for (const h of HEAD) {
      const on = ss(seg(t, h.on, h.on + 0.50));
      const bk = ss(seg(t, h.back, h.back + 0.50));
      const out = ss(seg(t, h.out, h.out + 0.35));
      h.d.style.display = t >= h.on && out < 1 ? 'block' : 'none';
      h.d.style.opacity = on * (1 - out);
      h.d.style.transform = `translateY(${(1 - on) * 12}px) scale(${1 - 0.12 * bk})`;
    }

    // Right-hand synchronized mechanical gauge & curve panel
    // Mode A (SH1..SH3: 0.6 -> 29.2 s): Heel, GZ Stability, Elapsed < 15 s + Live GZ Curve
    // Mode B (SH5: 37.8 -> 45.2 s): Depth 0->50 m, Elapsed 0->18 min, Flooding 100% + Descent Curve
    const modeA = t >= 0.6 && t < 29.3;
    const modeB = t >= 37.7 && t < 45.3;
    let pOp = 0;
    if (modeA) pOp = ss(seg(t, 0.6, 1.2)) * (1 - ss(seg(t, 28.9, 29.3)));
    else if (modeB) pOp = ss(seg(t, 37.7, 38.2)) * (1 - ss(seg(t, 44.9, 45.3)));
    panel.style.display = pOp > 0.01 ? 'block' : 'none';
    panel.style.opacity = pOp;
    if (modeA) {
      const S = stabilityState(st.heelDeg, st.windActive);
      pKick.textContent = t >= 10.5 && t < 21.5 ? 'LIVE TELEMETRY · 1/10 SPEED' : (t >= 24.0 ? 'ZERO-WIND GRAVITY TEST' : 'LIVE TELEMETRY · STATION 1');
      pTitle.textContent = t >= 24.0 ? 'Gust removed. Still capsizing.' : (st.heelDeg >= 72.5 ? 'Righting stability gone.' : 'Heel vs. righting lever');
      rk[0].textContent = 'Inclinometer'; rn[0].textContent = 'starboard heel angle';
      rv[0].className = 'v ' + (st.heelDeg >= 72.5 ? 'acc' : 'reg');
      rv[0].innerHTML = `${st.heelDeg.toFixed(1)}<u>°</u>`;
      rk[1].textContent = 'Righting arm GZ'; rn[1].textContent = st.heelDeg >= 72.5 ? 'negative · capsizing torque' : 'positive restoring arm';
      rv[1].className = 'v ' + (S.gz <= 0.02 ? 'acc' : 'reg');
      rv[1].innerHTML = `${S.gz >= 0 ? '+' : '−'}${Math.abs(S.gz).toFixed(2)}<u>m</u>`;
      rk[2].textContent = t >= 21.5 ? 'Wind heeling load' : 'Elapsed clock';
      rn[2].textContent = t >= 21.5 ? (st.windActive ? 'gust applied to bare rig' : 'gust stopped instantaneously') : 'knockdown duration (< 15 s)';
      rv[2].className = 'v ' + (t >= 21.5 ? (st.windActive ? 'energy' : '') : '');
      rv[2].innerHTML = t >= 21.5 ? (st.windActive ? `ACTIVE` : `0.0<u>kt</u>`) : `${st.clockS.toFixed(1)}<u>s</u>`;
      chLbl.textContent = 'Modeled GZ Stability Curve';
      chTag.textContent = 'AVS ≈ 73°';
      drawStabilityChart(st.heelDeg, S.gz, st.windActive);
    } else if (modeB) {
      pKick.textContent = 'LIVE TELEMETRY · STATION 2';
      pTitle.textContent = st.depthM >= 49.2 ? 'Seated on seabed.' : 'Flooding descent';
      rk[0].textContent = 'Depth gauge'; rn[0].textContent = 'rack & pinion vertical travel';
      rv[0].className = 'v ' + (st.depthM >= 49.2 ? 'acc' : 'trans');
      rv[0].innerHTML = `${st.depthM.toFixed(1)}<u>m</u>`;
      rk[1].textContent = 'Elapsed time'; rn[1].textContent = 'post-knockdown chronometer';
      rv[1].className = 'v reg';
      rv[1].innerHTML = `~${st.sinkMin.toFixed(1)}<u>min</u>`;
      rk[2].textContent = 'Hull buoyancy'; rn[2].textContent = 'starboard openings flooded';
      rv[2].className = 'v trans';
      rv[2].innerHTML = `LOST`;
      chLbl.textContent = 'Depth vs. Elapsed Time';
      chTag.textContent = '50 m · ~18 min';
      drawDepthChart(st.depthM, st.sinkMin);
    }

    // Clear main SVG for leaders, projected gauge markers, and vector ticks
    svg.innerHTML = '';

    // Projected inclinometer scale numerals around Station 1 bezel (visible SH1..SH3)
    if (t < 29.4) {
      const bezelOp = 1 - ss(seg(t, 28.8, 29.4));
      for (const degMark of [0, 30, 60, 73, 90]) {
        const pt = ANCHOR.bezelMark(degMark);
        if (pt[0] > 40 && pt[0] < 1420 && pt[1] > 60 && pt[1] < 960) {
          const is73 = degMark === 73;
          const tx = sEl('text', {
            x: pt[0].toFixed(1), y: pt[1].toFixed(1),
            fill: is73 ? PAL.accent : '#5E5A54',
            'font-family': 'Plex Mono',
            'font-size': is73 ? 17 : 14,
            'font-weight': 500,
            'text-anchor': 'middle',
            opacity: bezelOp * (is73 ? 1 : 0.85),
          });
          tx.textContent = degMark + '°';
        }
      }
    }

    // Projected depth column markers (0 m, 25 m, 50 m) during SH5 & SH7
    if ((t >= 37.5 && t <= 45.6) || t >= 59.8) {
      const dOp = t >= 59.8 ? ss(seg(t, 59.8, 60.5)) : ss(seg(t, 37.5, 38.0)) * (1 - ss(seg(t, 45.1, 45.6)));
      for (const dm of [0, 25, 50]) {
        const pt = ANCHOR.depthMark(dm);
        const tx = sEl('text', {
          x: (pt[0] + 18).toFixed(1), y: (pt[1] + 5).toFixed(1),
          fill: dm === 50 ? PAL.accent : '#5E5A54',
          'font-family': 'Plex Mono', 'font-size': 15, 'font-weight': 500, opacity: dOp,
        });
        tx.textContent = dm + ' m';
      }
    }

    // Projected 3D part labels
    for (const L of LABELS) {
      const s = labelState(t, L), vis = t >= L.on && s.out < 1;
      L.dot.style.display = L.box.style.display = vis ? 'block' : 'none';
      if (!vis) continue;
      const a = L.at();
      const pin = L.pin ? L.pin(t) : null;
      let tc = pin || [a[0] + 90, a[1] - 70];
      const inFrame = ss(clamp(1 - (Math.max(-a[0], a[0] - 1920, -a[1], a[1] - 940, 0) - 140) / 140));
      if (inFrame <= 0) { L.dot.style.display = L.box.style.display = 'none'; continue; }
      tc = [clamp(tc[0], 140, 1780), clamp(tc[1], 140, 860)];
      const v = [tc[0] - a[0], tc[1] - a[1]], len = Math.hypot(v[0], v[1]) || 1, u = [v[0] / len, v[1] / len];
      const end = [tc[0] - u[0] * 11, tc[1] - u[1] * 11];
      const p = [a[0] + (end[0] - a[0]) * s.lead, a[1] + (end[1] - a[1]) * s.lead];
      const op = (1 - 0.5 * s.back) * (1 - s.out) * inFrame;
      sEl('path', {
        d: `M${a[0].toFixed(2)},${a[1].toFixed(2)} L${p[0].toFixed(2)},${p[1].toFixed(2)}`,
        fill: 'none', stroke: L.accent ? PAL.accent : INK, 'stroke-width': 1.25, 'stroke-linecap': 'round', opacity: op,
      });
      sEl('circle', {
        cx: a[0].toFixed(2), cy: a[1].toFixed(2), r: 3.4,
        fill: L.accent ? PAL.accent : INK, stroke: PAL.paper, 'stroke-width': 1.6, opacity: op,
      });
      const sc = s.pop > 0 ? back(s.pop) * (1 - 0.25 * s.back) : 0;
      L.dot.style.left = tc[0].toFixed(2) + 'px'; L.dot.style.top = tc[1].toFixed(2) + 'px';
      L.dot.style.transform = `scale(${sc})`; L.dot.style.opacity = (1 - s.out) * inFrame;
      const fs = 30 - 8 * s.back, half = fs * 0.55, slide = (1 - s.txt) * 12;
      const bx = L.box;
      bx.style.opacity = s.txt * (1 - s.out) * inFrame;
      L.nm.style.fontSize = fs.toFixed(2) + 'px';
      L.nm.style.fontWeight = String(Math.round(600 - 80 * s.back));
      L.nm.style.color = L.accent ? mixHex(PAL.accent, MID, s.back) : mixHex(INK, MID, s.back);
      L.d.style.opacity = 1 - ss(seg(t, L.back + 1.1, L.back + 1.55));
      L.d.style.color = mixHex(SUBC, GREY, s.back);
      bx.style.left = bx.style.right = bx.style.top = bx.style.bottom = 'auto';
      bx.style.textAlign = L.side === 'right' ? 'left' : 'right';
      if (L.side === 'left') {
        bx.style.right = (1920 - tc[0] + 20).toFixed(2) + 'px';
        bx.style.top = (tc[1] - half).toFixed(2) + 'px';
        bx.style.transform = `translateX(${-slide}px)`;
      } else {
        bx.style.left = (tc[0] + 20).toFixed(2) + 'px';
        bx.style.top = (tc[1] - half).toFixed(2) + 'px';
        bx.style.transform = `translateX(${slide}px)`;
      }
    }

    // Engineering title block (60.4 -> 65.0 s)
    const tOn = t >= CUE.credit;
    tb.style.display = tOn ? 'block' : 'none';
    if (tOn) {
      tbRows.forEach((r, i) => {
        const a = CUE.credit + i * 0.16;
        const rule = eo(seg(t, a, a + 0.34));
        const txt = ss(seg(t, a + 0.08, a + 0.36));
        r.children[0].style.transform = `scaleX(${rule})`;
        r.children[1].style.opacity = r.children[2].style.opacity = txt;
        r.children[2].style.transform = `translateX(${(1 - txt) * 8}px)`;
      });
      tbEnd.style.transform = `scaleX(${eo(seg(t, CUE.credit + 0.55, CUE.credit + 0.85))})`;
    }

    // Subtitles (bottom left, English only)
    const curSub = SUBS.find(c => t >= c.t0 && t < c.t1);
    if (curSub && !NOSUBS) {
      if (sEn.textContent !== curSub.en) sEn.textContent = curSub.en;
      sub.style.opacity = ss(seg(t, curSub.t0, curSub.t0 + 0.14)) * (1 - ss(seg(t, curSub.t1 - 0.14, curSub.t1)));
      sub.style.display = 'block';
    } else {
      sub.style.display = 'none';
    }
  }

  function texts(t) {
    const out = [];
    const push = (id, el, text) => {
      if (!el || el.offsetParent === null) return;
      let o = 1;
      for (let e = el; e && e !== ov; e = e.parentElement) o *= +getComputedStyle(e).opacity;
      if (o < 0.5) return;
      const r = el.getBoundingClientRect();
      out.push({ id, text, x0: r.left, y0: r.top, x1: r.right, y1: r.bottom });
    };
    for (const h of HEAD) push('head-' + h.id, h.d, h.d.textContent.replace(/\s+/g, ' ').trim());
    for (const L of LABELS) {
      push(L.id + '-name', L.nm, L.name);
      push(L.id + '-d', L.d, L.sub);
    }
    tbRows.forEach((r, i) => push('credit-' + i, r.children[2], TB_ROWS[i][2]));
    return out;
  }

  return { update, texts, cues };
}
