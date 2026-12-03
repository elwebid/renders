// Editorial 3-level overlay layer for Episode 3, Scene 7 (STYLE.md §4).
// Manages figure lines, headlines/comparisons, 19-rec cadence strip, projected SVG leaders + colour dots,
// single-language English subtitles (no plate), engineering title block, TEXTS(t), and SUBCHECK().
import { RECS_19 } from './timeline.js';

const NS = 'http://www.w3.org/2000/svg';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = u => u * u * (3 - 2 * u);
const eo = u => 1 - Math.pow(1 - u, 3);
const back = u => { const s = 1.9; u -= 1; return u * u * ((s + 1) * u + s) + 1; };
const mixHex = (a, b, k) => {
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return 'rgb(' + pa.map((v, i) => Math.round(v + (pb[i] - v) * k)).join(',') + ')';
};

const INK = '#25282D', MID = '#6F6A62', GREY = '#8C867D', SUBC = '#5E5A54';

export function makeOverlay({ PAL, CUE, SUBS, anchors }) {
  const ov = document.getElementById('ov');
  const svg = document.getElementById('lines');
  const div = (cls, html = '') => {
    const d = document.createElement('div');
    d.className = cls;
    d.innerHTML = html;
    ov.appendChild(d);
    return d;
  };
  const QS = new URLSearchParams(location.search);
  const NOSUBS = QS.has('nosub') || QS.has('nosubs');

  // ── 1. Tertiary: Figure lines (top-left, one per major section)
  const KICK = [
    [0.0,  12.0, 'FIG. 1 &nbsp;·&nbsp; 737-9 MED PLUG REDESIGN &nbsp;·&nbsp; SCHEMATIC MODEL', 'FIG. 1 · 737-9 MED PLUG REDESIGN · SCHEMATIC MODEL'],
    [12.0, 25.0, 'FIG. 2 &nbsp;·&nbsp; THREE SYSTEMS &nbsp;·&nbsp; NTSB AIR-25-04', 'FIG. 2 · THREE SYSTEMS · NTSB AIR-25-04'],
    [25.0, 38.0, 'FIG. 3 &nbsp;·&nbsp; TWO SECONDARY RETENTION DEVICES', 'FIG. 3 · TWO SECONDARY RETENTION DEVICES'],
    [38.0, 50.5, 'FIG. 4 &nbsp;·&nbsp; ZERO-BOLT TEST &nbsp;·&nbsp; 1/20 SPEED AT CONTACT', 'FIG. 4 · ZERO-BOLT TEST · 1/20 SPEED AT CONTACT'],
    [50.5, 63.5, 'FIG. 5 &nbsp;·&nbsp; SIDEWALL INTERLOCK &nbsp;·&nbsp; NTSB A-25-33', 'FIG. 5 · SIDEWALL INTERLOCK · NTSB A-25-33'],
    [63.5, 70.5, 'FIG. 6 &nbsp;·&nbsp; FLEET-WIDE RETROFIT &nbsp;·&nbsp; 2026', 'FIG. 6 · FLEET-WIDE RETROFIT · 2026'],
  ].map(([a, b, h, plain], idx) => {
    const d = div('o kick', h);
    d.style.left = '112px';
    d.style.top = '82px';
    return { id: 'fig-' + idx, a, b, d, plain };
  });

  // ── 2. Primary headlines & big stat comparison blocks (positioned in clear left third, y <= 760)
  const recPipsHtml = `
    <div class="rec-strip">
      <div class="rec-group">${RECS_19.slice(0, 11).map((_, i) => `<i class="rec-pip" data-r="${i}"></i>`).join('')}</div>
      <div class="rec-sep"></div>
      <div class="rec-group">${RECS_19.slice(11).map((_, i) => `<i class="rec-pip" data-r="${i + 11}"></i>`).join('')}</div>
    </div>`;

  const HEAD = [
    {
      id: 'h-fail', on: CUE.head1, back: 99, out: 5.85, top: 144, cls: 't1',
      html: 'Fail-safe<br>metal.',
      pieces: ['Fail-safe metal.'],
    },
    {
      id: 'h-three', on: 6.55, back: 99, out: 11.85, top: 144, cls: 't1',
      html: 'Three<br>systems.<div class="subline">Load, primary, secondary</div>',
      pieces: ['Three systems.', 'Load, primary, secondary'],
    },
    {
      id: 'h-recs', on: CUE.recs0, back: 99, out: 17.85, top: 184, cls: 'stat',
      html: `<div class="big">19</div><div class="rl">NTSB safety recommendations</div><div class="rm">11 FAA &nbsp;·&nbsp; 8 BOEING &nbsp;·&nbsp; A-25-15 TO A-25-33</div>${recPipsHtml}`,
      pieces: ['19', 'NTSB safety recommendations', '11 FAA · 8 BOEING · A-25-15 TO A-25-33'],
    },
    {
      id: 'h-two', on: 25.35, back: 99, out: 30.85, top: 196, cls: 'stat',
      html: `<div class="big">2</div><div class="rl">secondary retention devices</div><div class="rm">BOEING + SPIRIT AEROSYSTEMS</div>`,
      pieces: ['2', 'secondary retention devices', 'BOEING + SPIRIT AEROSYSTEMS'],
    },
    {
      id: 'h-zero', on: 32.15, back: 99, out: 37.85, top: 196, cls: 'stat',
      html: `<div class="big accent">0<span class="dim">/</span>4</div><div class="rl">primary bolts installed</div><div class="rm">ALL FOUR HANGING ON LANYARDS</div>`,
      pieces: ['0 / 4', 'primary bolts installed', 'ALL FOUR HANGING ON LANYARDS'],
    },
    {
      id: 'h-pads', on: 44.65, back: 99, out: 50.35, top: 196, cls: 'stat',
      html: `<div class="big">12<span class="dim">/</span>12</div><div class="rl">stop pads remain locked</div><div class="rm">0 BOLTS &nbsp;·&nbsp; UPWARD CREEP BLOCKED</div>`,
      pieces: ['12 / 12', 'stop pads remain locked', '0 BOLTS · UPWARD CREEP BLOCKED'],
    },
    {
      id: 'h-wall', on: 53.15, back: 99, out: 57.55, top: 160, cls: 't1',
      html: 'Wall<br>blocked.<div class="subline">Cannot close until locked</div>',
      pieces: ['Wall blocked.', 'Cannot close until locked'],
    },
    {
      id: 'h-2026', on: CUE.verdict, back: 99, out: 99, top: 146, cls: 'stat',
      html: `<div class="big">2026</div><div class="rl">Fleet-wide retrofits begin</div><div class="rm">A-25-15 &nbsp;·&nbsp; A-25-26 &nbsp;·&nbsp; A-25-27 &nbsp;·&nbsp; A-25-33</div>`,
      pieces: ['2026', 'Fleet-wide retrofits begin', 'A-25-15 · A-25-26 · A-25-27 · A-25-33'],
    },
  ].map(h => {
    const d = div('o head ' + h.cls, h.html);
    d.style.left = '112px';
    d.style.top = h.top + 'px';
    return { ...h, d };
  });

  const recPips = [...HEAD.find(h => h.id === 'h-recs').d.querySelectorAll('.rec-pip')];

  // Slow-motion badge (explicitly states 1/20 speed during Silence #1 & contact impact)
  const slowTag = div('o slowtag', 'SHOWN AT 1/20 SPEED');
  const slowOn = 40.50, slowOut = 44.30;

  // Compact colour legend on the final 2026 verdict shot (clear left third, above title block)
  const legend = div('o legend', `
    <div class="lrow"><i class="sw" style="background:${PAL.energy}"></i><span>Cabin pressure &amp; creep load</span></div>
    <div class="lrow"><i class="sw" style="background:${PAL.primary}"></i><span>Primary path · 12 pads &amp; 4 bolts</span></div>
    <div class="lrow"><i class="sw" style="background:${PAL.control}"></i><span>2 secondary retention locks</span></div>
  `);
  const legRows = [...legend.querySelectorAll('.lrow span')];

  // ── 3. Projected 3D part labels (pinned cleanly in open paper margins, NEVER overlapping 3D parts!)
  const LABELS = [
    {
      id: 'load', name: 'Cabin load', sub: 'outward clamp + upward creep', col: PAL.energy,
      on: 13.10, back: 17.60, out: 18.60, side: 'right',
      pin: () => [1525, 250],
      at: () => anchors.load(),
    },
    {
      id: 'primary', name: 'Primary path', sub: '12 stop pads & 4 tethered bolts', col: PAL.primary,
      on: 18.80, back: 99, out: 24.70, side: 'left',
      pin: () => [535, 310],
      at: () => anchors.padFwd(),
    },
    {
      id: 'sec', name: 'Secondary locks', sub: 'forward + aft mechanical stops', col: PAL.control,
      on: 26.20, back: 99, out: 30.85, side: 'right',
      pin: () => [1525, 260],
      at: () => anchors.secAft(),
    },
    {
      id: 'lanyard', name: 'Bolt lanyards', sub: 'hanging visual check', col: PAL.primary,
      on: 33.80, back: 99, out: 37.85, side: 'right',
      pin: () => [1525, 290],
      at: () => anchors.boltUpAft(),
    },
    {
      id: 'deadstop', name: 'Dead-stop catch', sub: 'blocks upward creep cold', col: PAL.accent, accent: true,
      on: 42.35, back: 46.20, out: 50.25, side: t => (t < 44.6 ? 'left' : 'right'),
      pin: t => (t < 44.6 ? [420, 455] : [1525, 270]),
      at: t => (t < 44.6 ? anchors.secFwdJaw() : anchors.secAftJaw()),
    },
    {
      id: 'blocker', name: 'Interlock arm', sub: 'rejects unlatched wall', col: PAL.accent, accent: true,
      on: 51.10, back: 99, out: 57.45, side: 'left',
      pin: () => [415, 515],
      at: () => anchors.blockerTip(),
    },
    {
      id: 'a2533', name: 'NTSB A-25-33', sub: 'human-error escape detection', col: PAL.control,
      on: 58.30, back: 99, out: 63.40, side: 'left',
      pin: () => [530, 270],
      at: () => anchors.secFwdJaw(),
    },
  ].map(l => {
    const dot = div('dot');
    dot.style.background = l.col;
    const box = div('o co', `<div class="nm">${l.name}</div><div class="d">${l.sub}</div>`);
    return { ...l, dot, box, nm: box.children[0], d: box.children[1] };
  });

  // ── 4. Engineering drawing title block (bottom-left, draws after final subtitle clears at 63.6 s)
  const TB_ROWS = [
    ['Subject',  '737-9 MED Plug Redesign', ''],
    ['Source',   'NTSB AIR-25-04 (§1.12.2.7 · A-25-33)', 'dim'],
    ['Hardware', '2 Secondary Locks · 2026 Rollout', 'dim'],
  ];
  const tb = div(
    'o tb',
    TB_ROWS.map(([k, v, cls]) => `<div class="row"><i class="rule"></i><span class="k">${k}</span><span class="v ${cls}">${v}</span></div>`).join('') +
    '<i class="rule end"></i>'
  );
  const tbRows = [...tb.querySelectorAll('.row')];
  const tbEnd = tb.querySelector('.rule.end');

  // ── 5. Single-language English subtitles (bottom-left, no plate)
  const sub = div('o subs', '<div class="en"></div>');
  const sEn = sub.children[0];

  const cues = LABELS.map(l => ({ t: l.on, id: l.id }))
    .concat(TB_ROWS.map((_, i) => ({ t: CUE.titleBlock + i * 0.14, id: 'tb-' + i })));

  function labelState(t, l) {
    return {
      lead: eo(seg(t, l.on, l.on + 0.30)),
      pop: seg(t, l.on + 0.14, l.on + 0.40),
      txt: ss(seg(t, l.on + 0.20, l.on + 0.52)),
      back: ss(seg(t, l.back, l.back + 0.48)),
      out: ss(seg(t, l.out, l.out + 0.28)),
    };
  }

  function update(t) {
    // Figure line
    for (const k of KICK) {
      const op = ss(seg(t, k.a, k.a + 0.32)) * (1 - ss(seg(t, k.b - 0.26, k.b)));
      k.d.style.opacity = op;
      k.d.style.display = op > 0.005 ? 'block' : 'none';
    }

    // Headlines & stat blocks
    for (const h of HEAD) {
      const on = ss(seg(t, h.on, h.on + 0.45));
      const bk = ss(seg(t, h.back, h.back + 0.45));
      const out = ss(seg(t, h.out, h.out + 0.32));
      const vis = t >= h.on && out < 1;
      h.d.style.display = vis ? 'block' : 'none';
      if (!vis) continue;
      h.d.style.opacity = on * (1 - out);
      h.d.style.transform = `translateY(${(1 - on) * 14}px) scale(${1 - 0.14 * bk})`;
    }

    // 19 NTSB recommendation pips sequential cascade (13.00 -> 15.70 s)
    if (t >= CUE.recs0 && t < 18.2) {
      for (let i = 0; i < RECS_19.length; i++) {
        const ti = CUE.recs0 + i * 0.14;
        const lit = t >= ti;
        const pop = ss(seg(t, ti, ti + 0.16));
        const pip = recPips[i];
        const r = RECS_19[i];
        pip.className = 'rec-pip' + (lit ? (r.key ? ' lit-key' : r.org === 'FAA' ? ' lit-faa' : ' lit-boe') : '');
        pip.style.transform = `scaleY(${lit ? 0.85 + 0.25 * pop : 0.72})`;
      }
    }

    // Slow-motion badge
    const slowOp = ss(seg(t, slowOn, slowOn + 0.30)) * (1 - ss(seg(t, slowOut, slowOut + 0.28)));
    slowTag.style.display = slowOp > 0.005 ? 'block' : 'none';
    slowTag.style.opacity = slowOp;

    // Final colour legend
    const legOp = ss(seg(t, CUE.verdict + 0.30, CUE.verdict + 0.75));
    legend.style.display = legOp > 0.005 ? 'flex' : 'none';
    legend.style.opacity = legOp;

    // Projected 3D labels + SVG leaders
    svg.innerHTML = '';
    for (const L of LABELS) {
      const st = labelState(t, L);
      const vis = t >= L.on && st.out < 1;
      L.dot.style.display = L.box.style.display = vis ? 'block' : 'none';
      if (!vis) continue;
      const a = L.at(t);
      const side = typeof L.side === 'function' ? L.side(t) : L.side;
      let tc = L.pin(t);
      tc = [clamp(tc[0], 140, 1780), clamp(tc[1], 140, 820)];

      const v = [tc[0] - a[0], tc[1] - a[1]];
      const len = Math.hypot(v[0], v[1]) || 1;
      const u = [v[0] / len, v[1] / len];
      const end = [tc[0] - u[0] * 11, tc[1] - u[1] * 11];
      const p = [a[0] + (end[0] - a[0]) * st.lead, a[1] + (end[1] - a[1]) * st.lead];
      const op = (1 - 0.5 * st.back) * (1 - st.out);

      const ln = document.createElementNS(NS, 'path');
      ln.setAttribute('d', `M${a[0].toFixed(2)},${a[1].toFixed(2)} L${p[0].toFixed(2)},${p[1].toFixed(2)}`);
      for (const [k, val] of Object.entries({
        fill: 'none', stroke: L.accent ? PAL.accent : INK, 'stroke-width': 1.35, 'stroke-linecap': 'round', opacity: op,
      })) ln.setAttribute(k, val);
      svg.appendChild(ln);

      const ad = document.createElementNS(NS, 'circle');
      for (const [k, val] of Object.entries({
        cx: a[0].toFixed(2), cy: a[1].toFixed(2), r: 3.6,
        fill: L.accent ? PAL.accent : INK, stroke: PAL.paper, 'stroke-width': 1.6, opacity: op,
      })) ad.setAttribute(k, val);
      svg.appendChild(ad);

      const sc = st.pop > 0 ? back(st.pop) * (1 - 0.24 * st.back) : 0;
      L.dot.style.left = tc[0].toFixed(2) + 'px';
      L.dot.style.top = tc[1].toFixed(2) + 'px';
      L.dot.style.transform = `scale(${sc})`;
      L.dot.style.opacity = 1 - st.out;

      const fs = 30 - 8 * st.back;
      const half = fs * 0.55;
      const slide = (1 - st.txt) * 12;
      const bx = L.box;
      bx.style.opacity = st.txt * (1 - st.out);
      L.nm.style.fontSize = fs.toFixed(2) + 'px';
      L.nm.style.fontWeight = String(Math.round(600 - 80 * st.back));
      L.nm.style.color = L.accent ? mixHex(PAL.accent, MID, st.back) : mixHex(INK, MID, st.back);
      L.d.style.opacity = 1 - ss(seg(t, L.back + 1.25, L.back + 1.65));
      L.d.style.color = mixHex(SUBC, GREY, st.back);

      bx.style.left = bx.style.right = bx.style.top = bx.style.bottom = 'auto';
      bx.style.textAlign = side === 'right' ? 'left' : 'right';
      if (side === 'left') {
        bx.style.right = (1920 - tc[0] + 20).toFixed(2) + 'px';
        bx.style.top = (tc[1] - half).toFixed(2) + 'px';
        bx.style.transform = `translateX(${-slide}px)`;
      } else {
        bx.style.left = (tc[0] + 20).toFixed(2) + 'px';
        bx.style.top = (tc[1] - half).toFixed(2) + 'px';
        bx.style.transform = `translateX(${slide}px)`;
      }
    }

    // Engineering drawing title block (after subtitles finish)
    const tOn = t >= CUE.titleBlock;
    tb.style.display = tOn ? 'block' : 'none';
    if (tOn) {
      tbRows.forEach((r, i) => {
        const a = CUE.titleBlock + i * 0.12;
        const rule = eo(seg(t, a, a + 0.30));
        const txt = ss(seg(t, a + 0.08, a + 0.34));
        r.children[0].style.transform = `scaleX(${rule})`;
        r.children[1].style.opacity = r.children[2].style.opacity = txt;
        r.children[2].style.transform = `translateX(${(1 - txt) * 8}px)`;
      });
      tbEnd.style.transform = `scaleX(${eo(seg(t, CUE.titleBlock + 0.44, CUE.titleBlock + 0.74))})`;
    }

    // Single-language English subtitles
    const s = SUBS.find(c => t >= c.t0 && t < c.t1);
    if (s && !NOSUBS) {
      if (sEn.textContent !== s.en) sEn.textContent = s.en;
      sub.style.opacity = ss(seg(t, s.t0, s.t0 + 0.14)) * (1 - ss(seg(t, s.t1 - 0.14, s.t1)));
      sub.style.display = 'block';
    } else {
      sub.style.display = 'none';
    }
  }

  // Report all visible non-subtitle text boxes to core/render/readcheck.mjs
  function texts() {
    const out = [];
    const push = (id, el, text) => {
      if (!el || el.offsetParent === null) return;
      let o = 1;
      for (let e = el; e && e !== ov; e = e.parentElement) o *= +getComputedStyle(e).opacity;
      if (o < 0.5) return;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      out.push({ id, text, x0: r.left, y0: r.top, x1: r.right, y1: r.bottom });
    };

    for (const k of KICK) push(k.id, k.d, k.plain);
    for (const h of HEAD) {
      if (h.cls === 'stat') {
        const kids = [...h.d.children].filter(el => !el.classList.contains('rec-strip'));
        kids.forEach((c, i) => push(h.id + '-' + i, c, h.pieces[i] || c.textContent.trim()));
      } else {
        push(h.id, h.d, h.pieces.join(' '));
      }
    }
    push('slowtag', slowTag, 'SHOWN AT 1/20 SPEED');
    legRows.forEach((el, i) => push('legend-' + i, el, el.textContent.trim()));
    for (const L of LABELS) {
      push(L.id + '-name', L.nm, L.name);
      push(L.id + '-desc', L.d, L.sub);
    }
    tbRows.forEach((r, i) => push('tb-' + i, r.children[2], TB_ROWS[i][1]));
    return out;
  }

  // Subtitle single-line pixel width check
  function subcheck() {
    const prevDisplay = sub.style.display;
    const prevOp = sub.style.opacity;
    const prevText = sEn.textContent;
    sub.style.display = 'block';
    sub.style.opacity = '1';
    const rows = SUBS.map((s, i) => {
      sEn.textContent = s.en;
      const w = Math.round(sEn.getBoundingClientRect().width);
      const dur = +(s.t1 - s.t0).toFixed(3);
      return { i, id: s.id, en: s.en, we: w, dur, ok: w <= 1520 && dur >= Math.max(1.8, s.vEnd - s.t0 + 0.55) };
    });
    sEn.textContent = prevText;
    sub.style.display = prevDisplay;
    sub.style.opacity = prevOp;
    return rows;
  }

  return { update, texts, cues, subcheck };
}
