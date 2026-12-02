// The Missing Record: Boeing Renton Assembly Line (NTSB AIR-25-04) — Archive Light Table
// 85.0 s, 1920x1080, 24 fps. One continuous camera over one cool backlit light table.
// Every exhibit on the table is an authentic public-domain page, diagram, timeline, or
// photograph from NTSB Aviation Investigation Report AIR-25-04 (June 24, 2025).
import { HIT, DUR } from './timeline.js';

const W = 1920, H = 1080;
const CRIMSON = '#D92B21';          // signal colour on light glass / bond paper
const CRIMSON_HI = '#F24438';       // high-contrast crimson on dark caption plates
const INK = '#15171A';
const PAPER = 'rgba(248,248,245,0.97)';
const PAPER_DIM = 'rgba(232,233,230,0.74)';

// ---------------- deterministic helpers ----------------
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const ss = x => x * x * (3 - 2 * x);
const eio = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eo = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, x) => a + (b - a) * x;
const lerp2 = (a, b, x) => [lerp(a[0], b[0], x), lerp(a[1], b[1], x)];
const rot = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * v[0] - s * v[1], s * v[0] + c * v[1]]; };

function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Monotone cubic Hermite (Fritsch-Carlson): smooth glides, zero overshoot, zero stepping
function track(keys) {
  const n = keys.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? 0 : (d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2));
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
  }
  return t => {
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0; while (t > keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0], u = (t - keys[i][0]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * keys[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * keys[i + 1][1] + (u3 - u2) * h * m[i + 1];
  };
}
const track2 = keys => { const x = track(keys.map(k => [k[0], k[1][0]])), y = track(keys.map(k => [k[0], k[1][1]])); return t => [x(t), y(t)]; };

// ---------------- light table geography ----------------
// 13 public-domain NTSB AIR-25-04 exhibits packed cleanly on one backlit glass table
// World units = 240-DPI page pixels (1000 world units ~= 4.17 inches).
const IT = {
  // Row 1 (top, y ~= -2850)
  p055:        { id: 1,  c: [-4200, -2850], r: -2.2, k: 1.00, size: [2040, 2640] },
  p056:        { id: 2,  c: [-1450, -2850], r:  1.8, k: 1.00, size: [2040, 2640] },
  p001:        { id: 0,  c: [ 1350, -2850], r: -1.4, k: 1.00, size: [2040, 2640] },
  plate_plug:  { id: 11, c: [ 4300, -2800], r:  2.8, k: 1.65, size: [1431, 1116] },
  // Row 2 (middle, y ~= +100)
  p060:        { id: 3,  c: [-4150,   100], r:  2.0, k: 1.00, size: [2040, 2640] },
  p031:        { id: 4,  c: [-1450,   150], r: -2.4, k: 1.00, size: [2040, 2640] },
  p059:        { id: 5,  c: [ 1350,   100], r:  2.4, k: 1.00, size: [2040, 2640] },
  p066:        { id: 8,  c: [ 4250,   100], r: -1.8, k: 1.00, size: [2040, 2640] },
  // Row 3 (bottom, y ~= +3050)
  p063:        { id: 6,  c: [-4150,  3050], r: -1.6, k: 1.00, size: [2040, 2640] },
  plate_holes: { id: 10, c: [-1300,  3050], r:  2.0, k: 1.05, size: [2578, 1586] },
  p011:        { id: 7,  c: [ 1500,  3050], r: -2.2, k: 1.00, size: [2040, 2640] },
  plate_cabin: { id: 12, c: [ 4450,  3000], r:  1.4, k: 1.05, size: [2860, 1696] },
  // Col 5 (far right shadowed edge — "a second blind spot")
  p124:        { id: 9,  c: [ 7150,  1550], r: -2.6, k: 1.00, size: [2040, 2640] },
};

const toW = (it, p) => {
  const o = rot([(p[0] - it.size[0] / 2) * it.k, (p[1] - it.size[1] / 2) * it.k], it.r * Math.PI / 180);
  return [it.c[0] + o[0], it.c[1] + o[1]];
};
const boxC = b => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];

// Loupe physical spec: 2.5x magnification, 540 world-unit radius (~2.25 in physical inspection loupe)
const LENS_RW = 540;
const MAG = 2.5;
const CABIN_HZ = 577;       // Row 26 horizon pixel in plate_cabin (2860x1696)
const NFG_CABIN = 0.68;     // foreground Seat 25A / Row 24 nearness plane

let BOX = null;
let CAM_C, CAM_LZ, CAM_R, DIVES = [];
let L1W, L2W, L3W, L4W, L5W, L6W, L7W;
const TABLE_C = [2450, 200];

const camAt = t => ({ c: CAM_C(t), z: Math.exp(CAM_LZ(t)), th: CAM_R(t) * Math.PI / 180 });
function w2s(w, cam) {
  const d = rot([(w[0] - cam.c[0]) * cam.z, (w[1] - cam.c[1]) * cam.z], cam.th);
  return [W / 2 + d[0], H / 2 + d[1]];
}

function buildTracks() {
  // Exact world anchors derived from PyMuPDF boxes.json
  const p001DateW  = toW(IT.p001, [940, 740]);
  const p055ArrW   = toW(IT.p055, boxC(BOX.p055.spiritArrive));
  const p056FigW   = toW(IT.p056, [1020, 960]);
  const p060RivW   = toW(IT.p060, [1040, 1515]);
  const p031PlugW  = toW(IT.p031, [980, 1210]);
  const p059TopW   = toW(IT.p059, [1040, 880]);
  const p059BotW   = toW(IT.p059, [1040, 1730]);
  const p060NoRecW = toW(IT.p060, [1020, 380]);
  const p063MidW   = toW(IT.p063, [1020, 760]);
  const p063EndW   = toW(IT.p063, [1480, 760]);
  const holesW     = toW(IT.plate_holes, [650, 880]);   // land directly on left green-primed empty arrestor fitting
  const p011ExecW  = toW(IT.p011, [1010, 810]);
  const p066SideW  = toW(IT.p066, [1010, 1440]);
  const cabinW     = toW(IT.plate_cabin, [1450, 910]);
  const p124CvrW   = toW(IT.p124, [1010, 1875]);

  L1W = p060RivW;
  L2W = p031PlugW;
  L3W = p059TopW;
  L4W = p060NoRecW;
  L5W = holesW;
  L6W = cabinW;
  L7W = p124CvrW;

  // Continuous camera path over 85.0 s (monotone Fritsch-Carlson cubic keys)
  const CAM = [
    // Beat 1: Illuminated macro on AIR-25-04 cover -> 3.5-month rewind sweep leftward to Renton
    [0.000,               p001DateW,                       0.72,  1.4],
    [HIT.rewindStart,     [p001DateW[0] - 40, p001DateW[1] + 20], 0.66,  1.4],
    [2.500,               [p056FigW[0] + 400, p056FigW[1] - 250], 0.28, -1.2],
    [HIT.rentonReach,     [p055ArrW[0] + 120, p055ArrW[1] - 180], 0.44,  2.0],
    // Beat 2: Spirit fuselage arrival on p055 -> Figure 16 Renton Flow Days 1-10
    [HIT.spiritLine,      p055ArrW,                        0.66,  2.2],
    [HIT.flowTrack,       [p056FigW[0] - 120, p056FigW[1] + 60], 0.48, -1.5],
    [10.200,              [p056FigW[0] + 80, p056FigW[1] + 180], 0.56, -1.8],
    // Beat 3: Loupe Dive 1 — Five damaged rivets (p060 lower)
    [HIT.drop1,           [L1W[0] + 80, L1W[1] - 60],      0.54, -1.6],
    [HIT.dive1,           L1W,                             0.58, -2.0],
    [HIT.rivetsLit + 0.6, L1W,                             2.45, -2.0],
    [HIT.rise1,           L1W,                             2.45, -2.0],
    [HIT.lift1,           [L1W[0] + 480, L1W[1] - 100],    0.52, -0.6],
    // Beat 4: Loupe Dive 2 — Left MED plug opened (p031 Fig 6)
    [HIT.drop2,           [L2W[0] - 80, L2W[1] + 40],      0.52,  1.8],
    [HIT.dive2,           L2W,                             0.56,  2.4],
    [HIT.boltPins + 0.3,  L2W,                             2.45,  2.4],
    [HIT.rise2,           L2W,                             2.45,  2.4],
    [HIT.lift2,           [L2W[0] + 620, L2W[1] - 80],     0.50,  0.4],
    // Beats 5-6: Loupe Dive 3 — BPI Mandatory Removal Record & QA Interlock (p059)
    [HIT.drop3,           [L3W[0] - 60, L3W[1] - 40],      0.54, -2.0],
    [HIT.dive3,           L3W,                             0.58, -2.4],
    [HIT.bpiRule + 0.5,   L3W,                             2.45, -2.4],
    [HIT.rise3,           L3W,                             2.45, -2.4],
    [HIT.lift3,           [L3W[0] - 900, L3W[1] - 280],    0.34, -0.8],
    // Beat 7: Loupe Dive 4 (THE TURN) — 0.600 s silence + RED STAMP: NO REMOVAL RECORD (p060 top)
    [HIT.drop4,           [L4W[0] + 120, L4W[1] + 50],     0.54, -1.6],
    [HIT.dive4,           L4W,                             0.58, -2.0],
    [HIT.noRecLit + 0.4,  L4W,                             2.48, -2.0],
    [HIT.rise4,           L4W,                             2.48, -2.0],
    [HIT.lift4,           [L4W[0] + 60, L4W[1] + 920],     0.44,  0.4],
    // Beat 8: Sept 19 Closure — Fig 17 Timeline sweep -> Loupe Dive 5 (Fig 13 Empty Arrestor Holes Negative)
    [HIT.fig17Sweep,      p063MidW,                        0.68,  1.6],
    [HIT.fig17Sweep + 1.4, p063EndW,                       0.74,  1.6],
    [HIT.drop5,           [L5W[0] - 80, L5W[1] + 40],      0.52, -1.6],
    [HIT.dive5,           L5W,                             0.56, -2.0],
    [HIT.dive5 + 0.9,     L5W,                             2.45, -2.0],
    [HIT.rise5,           L5W,                             2.45, -2.0],
    [HIT.lift5,           [L5W[0] + 700, L5W[1] - 40],     0.50,  0.2],
    // Beat 9: Computer Blind Spot — Exec Summary Zero QA + Two Records Side by Side (p011)
    [HIT.execLit,         p011ExecW,                       0.72,  2.2],
    [HIT.compare + 0.3,   [p011ExecW[0] + 40, p011ExecW[1] + 220], 0.64,  2.2],
    [HIT.compOut - 0.3,   [p011ExecW[0] + 40, p011ExecW[1] + 220], 0.64,  2.2],
    // Beats 10-11: Sidewalls IP (p066) -> Loupe Dive 6 (Signature 2.5D Row 26 Cabin Photograph Space!)
    [HIT.sidewallLit,     p066SideW,                       0.66,  1.8],
    [HIT.cropCabin,       [L6W[0] - 40, L6W[1] - 200],     0.46, -0.8],
    [HIT.drop6,           [L6W[0] - 40, L6W[1] - 30],      0.52, -1.2],
    [HIT.dive6,           L6W,                             0.56, -1.4],
    [HIT.enterCabin,      L6W,                             2.48, -1.4],
    [HIT.rise6,           L6W,                             2.48, -1.4],
    [HIT.lift6,           [L6W[0] + 680, L6W[1] - 380],    0.46,  0.6],
    // Beat 12: Second Blind Spot — Cockpit Voice Recorder Overwritten (Loupe Dive 7, p124)
    [HIT.drop7,           [L7W[0] - 80, L7W[1] + 40],      0.54,  2.2],
    [HIT.dive7,           L7W,                             0.58,  2.6],
    [HIT.cvrLit + 0.5,    L7W,                             2.45,  2.6],
    [HIT.rise7,           L7W,                             2.45,  2.6],
    [HIT.lift7,           [L7W[0] - 600, L7W[1] - 240],    0.44,  1.4],
    // Beat 13: Full-Table Custody Pull-Back, Evidence Index & Glass Dimming Close
    [HIT.endCard + 1.1,   TABLE_C,                         0.088, 0.0],
    [DUR,                 [TABLE_C[0] + 90, TABLE_C[1]],   0.086, 0.0],
  ];

  CAM_C  = track2(CAM.map(k => [k[0], k[1]]));
  CAM_LZ = track(CAM.map(k => [k[0], Math.log(k[2])]));
  CAM_R  = track(CAM.map(k => [k[0], k[3]]));

  const phys = (t, lw) => ({ S: camAt(t).z * MAG, ic: lw });
  function makeDive(id, lw, tDrop, tLift, keysS, keysC) {
    const s0 = phys(tDrop, lw), s1 = phys(tLift, lw);
    return {
      id, lw, tDrop, tLift,
      S: track([[tDrop, s0.S], ...keysS, [tLift, s1.S]]),
      C: track2([[tDrop, lw], ...keysC, [tLift, lw]]),
    };
  }

  // Seven precision loupe dives across the 85 s film (every interior scale <= 1.35 screen px / scan px!)
  const D1 = makeDive('D1', L1W, HIT.drop1, HIT.lift1,
    [[HIT.dive1, 1.35], [HIT.rivetsLit + 0.6, 0.90], [HIT.rise1, 0.94]],
    [[HIT.dive1, L1W], [HIT.rivetsLit + 0.6, [L1W[0] + 340, L1W[1] + 20]], [HIT.rise1, [L1W[0] + 360, L1W[1] + 25]]]
  );
  const D2 = makeDive('D2', L2W, HIT.drop2, HIT.lift2,
    [[HIT.dive2, 1.32], [HIT.boltPins + 0.3, 0.56], [HIT.rise2, 0.60]],
    [[HIT.dive2, L2W], [HIT.boltPins + 0.3, toW(IT.p031, [1020, 1240])], [HIT.rise2, toW(IT.p031, [1060, 1260])]]
  );
  const D3 = makeDive('D3', L3W, HIT.drop3, HIT.lift3,
    [[HIT.dive3, 1.35], [HIT.bpiRule + 0.5, 0.90], [HIT.bpiQA, 0.90], [HIT.rise3, 0.92]],
    [[HIT.dive3, L3W], [HIT.bpiRule + 0.5, toW(IT.p059, [1180, 890])], [HIT.bpiQA - 0.3, toW(IT.p059, [1240, 1080])], [HIT.interlock + 0.6, toW(IT.p059, [1360, 1730])], [HIT.rise3, toW(IT.p059, [1360, 1730])]]
  );
  const D4 = makeDive('D4', L4W, HIT.drop4, HIT.lift4,
    [[HIT.dive4, 1.35], [HIT.noRecLit + 0.4, 0.98], [HIT.redStamp, 1.00], [HIT.rise4, 1.00]],
    [[HIT.dive4, L4W], [HIT.noRecLit + 0.4, toW(IT.p060, [1020, 440])], [HIT.redStamp, toW(IT.p060, [1020, 465])], [HIT.rise4, toW(IT.p060, [1020, 465])]]
  );
  const D5 = makeDive('D5', L5W, HIT.drop5, HIT.lift5,
    [[HIT.dive5, 1.25], [HIT.dive5 + 0.9, 0.64], [HIT.rise5, 0.68]],
    [[HIT.dive5, L5W], [HIT.dive5 + 0.9, toW(IT.plate_holes, [1289, 835])], [HIT.rise5, toW(IT.plate_holes, [1289, 825])]]
  );
  const D6 = makeDive('D6', L6W, HIT.drop6, HIT.lift6,
    [[HIT.dive6, 1.32], [HIT.enterCabin, 0.76], [HIT.rise6, 0.80]],
    [[HIT.dive6, L6W], [HIT.enterCabin, toW(IT.plate_cabin, [1450, 925])], [HIT.rise6, toW(IT.plate_cabin, [1510, 915])]]
  );
  const D7 = makeDive('D7', L7W, HIT.drop7, HIT.lift7,
    [[HIT.dive7, 1.35], [HIT.cvrLit + 0.5, 0.90], [HIT.rise7, 0.92]],
    [[HIT.dive7, L7W], [HIT.cvrLit + 0.5, toW(IT.p124, [1320, 1890])], [HIT.rise7, toW(IT.p124, [1340, 1890])]]
  );

  DIVES = [D1, D2, D3, D4, D5, D6, D7];
}

function shot(t) {
  const cam = camAt(t);
  let dv = null;
  for (const d of DIVES) if (t >= d.tDrop - 0.38 && t <= d.tLift + 0.38) dv = d;
  const st = {
    cam, t, on: 0, A: 0, lift: 1, ls: [0, 0], R: 0, S: 1, ic: [0, 0],
    k: 0.16, mode: 0, enter: 0, sh: [0, 0], dz: 0, devH: 0, devC: 0, dive: dv,
  };
  if (dv) {
    const inn = seg(t, dv.tDrop - 0.38, dv.tDrop), out = seg(t, dv.tLift, dv.tLift + 0.38);
    st.on = 1;
    st.A = eo(inn) * (1 - ss(out));
    st.lift = 1 + 0.35 * (1 - eo(inn)) + 0.35 * eo(out);
    st.ls = w2s(dv.lw, cam);
    st.R = LENS_RW * cam.z * st.lift;
    const tt = clamp(t, dv.tDrop, dv.tLift);
    st.S = dv.S(tt) * (t < dv.tDrop ? st.lift : 1);
    st.ic = dv.C(tt);
    if (t < dv.tDrop || t > dv.tLift) st.S = cam.z * MAG * st.lift;
  }

  // Per-dive optical distortion relaxation (pincushion fades as lens rim expands past viewport)
  const relaxK = (tDive, tRise, tLift) => 0.16 * (1 - ss(seg(t, tDive + 0.15, tDive + 0.95))) + 0.16 * ss(seg(t, tRise + 0.15, tLift));
  if (dv) {
    if (dv.id === 'D1') st.k = relaxK(HIT.dive1, HIT.rise1, HIT.lift1);
    if (dv.id === 'D2') st.k = relaxK(HIT.dive2, HIT.rise2, HIT.lift2);
    if (dv.id === 'D3') st.k = relaxK(HIT.dive3, HIT.rise3, HIT.lift3);
    if (dv.id === 'D4') st.k = relaxK(HIT.dive4, HIT.rise4, HIT.lift4);
    if (dv.id === 'D5') {
      st.mode = 1;
      st.k = relaxK(HIT.dive5, HIT.rise5, HIT.lift5);
      st.enter = ss(seg(t, HIT.dive5 + 0.1, HIT.dive5 + 0.85)) * (1 - ss(seg(t, HIT.rise5, HIT.lift5)));
    }
    if (dv.id === 'D6') {
      st.mode = 2;
      st.k = 0.16 * (1 - ss(seg(t, HIT.dive6 + 0.25, HIT.enterCabin - 0.1))) + 0.16 * ss(seg(t, HIT.rise6 + 0.2, HIT.lift6));
      st.enter = ss(seg(t, HIT.dive6 + 0.35, HIT.enterCabin)) * (1 - ss(seg(t, HIT.rise6, HIT.lift6 - 0.1)));
      const p = ss(seg(t, HIT.dive6 + 0.4, HIT.rise6 + 0.3));
      st.sh = [-155 * p, -42 * p];
      st.dz = 0.34 * p;
    }
    if (dv.id === 'D7') st.k = relaxK(HIT.dive7, HIT.rise7, HIT.lift7);
  }

  // Develop fronts for the two photographic glass negatives (Fig 13 empty holes + Fig 1 Row 26 cabin)
  st.devH = t < HIT.develop1 ? 0 : (t < HIT.develop1 + 0.90 ? 1.28 * eio(seg(t, HIT.develop1, HIT.develop1 + 0.85)) : 1.32);
  st.devC = t < HIT.develop2 ? 0 : (t < HIT.develop2 + 0.90 ? 1.28 * eio(seg(t, HIT.develop2, HIT.develop2 + 0.85)) : 1.32);
  return st;
}

// Forward world -> screen mapping inside the lens (including 2.5D cabin parallax)
function int2s(w, n, st, nf = 0) {
  const dn = n - nf;
  const sc = 1 + st.dz * st.enter * dn;
  const q = [
    ((w[0] - st.ic[0]) * sc + st.sh[0] * st.enter * dn) * st.S,
    ((w[1] - st.ic[1]) * sc + st.sh[1] * st.enter * dn) * st.S,
  ];
  const r = rot(q, st.cam.th);
  return [st.ls[0] + r[0], st.ls[1] + r[1]];
}
const nCabin = p => clamp((p[1] - CABIN_HZ) / (1696 - CABIN_HZ), 0, 1);

// ---------------- WebGL2 shader (15 samplers <= 16 WebGL2 guaranteed minimum) ----------------
const cv = document.getElementById('gl');
const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
const ov = document.getElementById('ov').getContext('2d');

const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

const FS = `#version 300 es
precision highp float;
uniform sampler2D tP001, tP055, tP056, tP060, tP031, tP059, tP063, tP011, tP066, tP124;
uniform sampler2D tHoles, tPlug, tCabin, tCabinBg, tCabinFg;
uniform vec4 uP001, uP055, uP056, uP060, uP031, uP059, uP063, uP011, uP066, uP124;
uniform vec4 uHoles, uPlug, uCabin;
uniform vec2 uCam; uniform float uZ, uRot, uT, uLight;
uniform vec2 uLensC; uniform float uLensR, uLensOn, uLensA, uLift;
uniform vec2 uIntC; uniform float uS, uK, uDevH, uDevC, uEnter, uDz, uMode;
uniform vec2 uSh;
uniform float uLitPage, uPaperDim, uSceneDim;
uniform vec4 uLitA, uLitB, uLitC;
uniform vec3 uLitP;
out vec4 o;

const float CABIN_HZ = ${CABIN_HZ.toFixed(1)};
const float CABIN_H  = 1696.0;
const float NFG      = ${NFG_CABIN.toFixed(4)};

float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y);
}
vec2 rot(vec2 v, float a){ float c=cos(a), s=sin(a); return vec2(c*v.x-s*v.y, s*v.x+c*v.y); }
vec4 tg(sampler2D t, vec2 uv, float fpx){
  vec2 sz = vec2(textureSize(t, 0));
  vec2 f = vec2(fpx)/sz;
  return textureGrad(t, uv, vec2(f.x, 0.), vec2(0., f.y));
}
vec2 itemUV(vec4 it, sampler2D t, vec2 w){
  vec2 sz = vec2(textureSize(t, 0));
  return (rot(w - it.xy, -it.z)/it.w + sz*0.5)/sz;
}
bool inside(vec2 uv){ return uv.x > 0. && uv.y > 0. && uv.x < 1. && uv.y < 1.; }

float band(vec2 px, vec4 b, float p, float fe){
  if (p <= 0.001) return 0.;
  float xEnd = mix(b.x, b.z, p);
  float ex = smoothstep(b.x - 24., b.x + 8., px.x) * (1. - smoothstep(xEnd - 8., xEnd + 32., px.x));
  float ey = smoothstep(b.y - fe, b.y + fe*0.35, px.y) * (1. - smoothstep(b.w - fe*0.35, b.w + fe, px.y));
  return ex * ey;
}

vec3 lightTable(vec2 w){
  // Cool backlit glass light table: x -5750..+8550, y -4450..+4550, brushed aluminium bezel, dark desk
  vec2 lo = vec2(-5750., -4450.), hi = vec2(8550., 4550.);
  vec2 d = min(w - lo, hi - w); float e = min(d.x, d.y);
  vec2 cd = (w - vec2(1400., 100.)) / vec2(12500., 8400.);
  float L = (1. - 0.13*dot(cd, cd)) + (vn(w*0.014) - 0.5)*0.009 + (vn(w*0.0020) - 0.5)*0.011;
  vec3 lit = vec3(0.968, 0.976, 0.986)*L*uLight + vec3(0.036, 0.038, 0.042)*(1. - uLight);
  vec3 frame = vec3(0.32, 0.33, 0.345) + 0.05*vn(vec2(w.x*0.002, w.y*0.35)) - 0.14*smoothstep(0., 280., e + 280.);
  vec3 desk = vec3(0.055, 0.058, 0.062) + 0.010*vn(w*0.003);
  return e > 0. ? lit : (e > -280. ? frame : desk);
}

vec3 paper(vec3 L, vec3 tex, float lit, float dim){
  vec3 base = L * tex * 1.015 + vec3(0.018)*(1. - uLight);
  vec3 ink = L * pow(clamp(tex, 0., 1.), vec3(1.55)) * 1.15;
  // Subtle crisp backlit highlight lift on active verbatim NTSB line
  vec3 hi = mix(ink, ink * vec3(1.02, 0.995, 0.985), 0.35);
  return mix(base * mix(1., 0.58, dim), hi, lit);
}

vec3 negPlate(vec3 L, vec3 posRGB, float m, float dev, vec3 col){
  float luma = dot(posRGB, vec3(0.299, 0.587, 0.114));
  float T = 0.038 + 0.89*pow(clamp(1. - luma, 0., 1.), 1.25);
  vec3 neg = L * T * vec3(0.97, 0.935, 0.865);
  // Gently levelled forensic positive preserving true NTSB lab colours
  vec3 pc = clamp((posRGB - 0.025) / 0.95, 0., 1.);
  pc = pow(pc, vec3(1.04)) * (0.24 + 0.76*uLight);
  return mix(col, mix(neg, pc, dev), m);
}

float nCabinW(vec2 w){
  vec2 sz = vec2(textureSize(tCabin, 0));
  vec2 px = itemUV(uCabin, tCabin, w) * sz;
  return clamp((px.y - CABIN_HZ) / (CABIN_H - CABIN_HZ), 0., 1.);
}

vec2 parallaxCabin(vec2 pf){
  vec2 d = pf - uIntC, p = pf;
  for (int i = 0; i < 4; i++){
    float n = nCabinW(p) - 0.14;
    p = uIntC + (d - uSh*uEnter*n) / (1. + uDz*uEnter*n);
  }
  return p;
}

float speck(vec2 p, float cell, float thr){
  vec2 g = floor(p/cell), f = p/cell - g;
  if (h21(g) < thr) return 0.;
  vec2 c = vec2(.2) + .6*vec2(h21(g+3.1), h21(g+7.7));
  float r = .05 + .11*h21(g+1.3);
  return smoothstep(r, r*.35, length(f - c));
}

vec3 evalPaper(vec3 col, vec3 L, sampler2D texS, vec4 it, float pageIdx, float fp){
  vec2 u = itemUV(it, texS, vec2(0.)); // unused stub
  return col;
}

vec3 drawPaper(vec2 w, vec3 col, vec3 L, sampler2D texS, vec4 it, float pageIdx, float fp){
  vec2 u = itemUV(it, texS, w);
  if (!inside(u)) return col;
  float lit = 0., dim = 0.;
  if (abs(uLitPage - pageIdx) < 0.25){
    vec2 px = u * vec2(textureSize(texS, 0));
    lit = max(band(px, uLitA, uLitP.x, 12.), max(band(px, uLitB, uLitP.y, 12.), band(px, uLitC, uLitP.z, 12.)));
    dim = uPaperDim;
  }
  return paper(L, tg(texS, u, fp / it.w).rgb, lit, dim);
}

vec3 scene(vec2 w, bool interior, float devH, float devC, float fp){
  vec3 L = lightTable(w), col = L;

  // 10 authentic NTSB AIR-25-04 archival paper sheets
  col = drawPaper(w, col, L, tP001, uP001, 0., fp);
  col = drawPaper(w, col, L, tP055, uP055, 1., fp);
  col = drawPaper(w, col, L, tP056, uP056, 2., fp);
  col = drawPaper(w, col, L, tP060, uP060, 3., fp);
  col = drawPaper(w, col, L, tP031, uP031, 4., fp);
  col = drawPaper(w, col, L, tP059, uP059, 5., fp);
  col = drawPaper(w, col, L, tP063, uP063, 6., fp);
  col = drawPaper(w, col, L, tP011, uP011, 7., fp);
  col = drawPaper(w, col, L, tP066, uP066, 8., fp);
  col = drawPaper(w, col, L, tP124, uP124, 9., fp);

  // Plate 1: Contextual glass negative — Fig 10 Recovered Left MED Plug
  vec2 u = itemUV(uPlug, tPlug, w);
  if (inside(u)){
    vec4 s = tg(tPlug, u, fp / uPlug.w);
    col = negPlate(L, s.rgb, s.a, 0., col);
  }

  // Plate 2: Fig 13 Macro Empty Vertical Movement Arrestor Bolt Holes (negative -> positive in Dive 5)
  u = itemUV(uHoles, tHoles, w);
  if (inside(u)){
    vec4 s = tg(tHoles, u, fp / uHoles.w);
    col = negPlate(L, s.rgb, s.a, interior ? devH : 0., col);
  }

  // Plate 3: Fig 1 Row 26 Cabin Interior (negative -> positive + 2.5D layered depth in Dive 6!)
  u = itemUV(uCabin, tCabin, w);
  if (inside(u)){
    vec4 s0 = tg(tCabin, u, fp / uCabin.w);
    vec3 posRGB = s0.rgb;
    if (interior && uMode > 1.5 && uEnter > 0.001){
      vec2 pb = parallaxCabin(w);
      vec2 ub = clamp(itemUV(uCabin, tCabinBg, pb), vec2(0.002), vec2(0.998));
      posRGB = tg(tCabinBg, ub, fp / uCabin.w).rgb;
      // Foreground Seat 25A & Row 24/25 seatbacks separating cleanly in 2.5D parallax
      vec2 d = w - uIntC;
      float dfg = NFG - 0.14;
      vec2 pfg = uIntC + (d - uSh*uEnter*dfg) / (1. + uDz*uEnter*dfg);
      vec2 ufg = itemUV(uCabin, tCabinFg, pfg);
      if (inside(ufg)){
        vec4 fg = tg(tCabinFg, ufg, fp / uCabin.w);
        posRGB = mix(posRGB, fg.rgb, fg.a);
      }
    }
    col = negPlate(L, posRGB, s0.a, interior ? devC : 0., col);
  }

  // Subtle table-anchored optical dust specks (fade away when inside photograph space)
  float dd = speck(w, 84., 0.958)*0.45 + speck(w + 27., 23., 0.978)*0.30;
  col *= 1. - dd*(interior ? (1. - uEnter) : 0.72)*0.52;
  return col;
}

void main(){
  vec2 s = vec2(gl_FragCoord.x, 1080. - gl_FragCoord.y);
  vec2 w = uCam + rot(s - vec2(960., 540.), -uRot) / uZ;
  vec2 dl = s - uLensC; float r = length(dl), rho = r / max(uLensR, 1.);
  vec3 table = scene(w, false, 0., 0., 1. / uZ);
  vec3 col = table;

  if (uLensOn > 0.5){
    vec2 sd = s - (uLensC + vec2(26., 34.)*(uLift - 1.)*uLensR/120.);
    float sr = length(sd) / max(uLensR, 1.);
    vec3 under = table * (1. - 0.22*(uLift - 1.)/0.35*uLensA*smoothstep(1.55, 1.05, sr));
    vec3 lc;
    if (rho < 1.0){
      float devH = uDevH >= 1.25 ? 1. : 1. - smoothstep(uDevH - 0.14, uDevH, rho);
      float devC = uDevC >= 1.25 ? 1. : 1. - smoothstep(uDevC - 0.14, uDevC, rho);
      vec3 c3;
      for (int i = 0; i < 3; i++){
        float k = uK*(1. + float(i - 1)*0.10);
        vec2 q = dl / (1. + k*rho*rho) * (1. - float(i - 1)*0.004*uK/0.16);
        vec2 wi = uIntC + rot(q, -uRot) / uS;
        c3[i] = scene(wi, true, devH, devC, 1. / uS)[i];
      }
      lc = c3;
      // Optical develop front glow (warm amber-crimson rim)
      float frontH = (uMode > 0.5 && uMode < 1.5 && uDevH > 0.01 && uDevH < 1.18) ? exp(-pow((rho - uDevH)/0.024, 2.)) * smoothstep(0.05, 0.30, uDevH) : 0.;
      float frontC = (uMode > 1.5 && uDevC > 0.01 && uDevC < 1.18) ? exp(-pow((rho - uDevC)/0.024, 2.)) * smoothstep(0.05, 0.30, uDevC) : 0.;
      lc += vec3(0.98, 0.40, 0.26)*0.26*max(frontH, frontC);
      // Lens rim vignette & twin specular glass reflections
      lc *= 1. - 0.28*smoothstep(0.78, 1.0, rho)*(1. - uEnter);
      vec2 hp = dl/uLensR - vec2(-0.38, -0.46); lc += vec3(0.055)*exp(-dot(hp, hp)*7.)*(1. - uEnter);
      vec2 hp2 = dl/uLensR - vec2(0.42, 0.50); lc += vec3(0.022)*exp(-dot(hp2, hp2)*14.)*(1. - uEnter);
    } else if (rho < 1.065){
      // Black anodized metal bezel with twin bevel highlights & radial micro-knurling
      float u = (rho - 1.0)/0.065; vec2 nd = dl / max(r, 1.);
      float lit = max(0., dot(nd, normalize(vec2(-0.55, -0.83))));
      float bev = exp(-pow((u - 0.18)/0.09, 2.))*0.9 + exp(-pow((u - 0.85)/0.07, 2.))*0.5;
      lc = vec3(0.038, 0.040, 0.045) + vec3(0.62, 0.64, 0.66)*pow(lit, 5.)*bev + 0.05*bev + vn(vec2(atan(dl.y, dl.x)*180., u*4.))*0.02;
    } else if (rho < 1.30){
      // Clear acrylic skirt refracting the backlit table below and glowing at its foot
      float u = (rho - 1.065)/0.235;
      vec2 s2 = uLensC + dl*(0.955 + 0.045*u);
      vec2 w2 = uCam + rot(s2 - vec2(960., 540.), -uRot) / uZ;
      lc = scene(w2, false, 0., 0., 1. / uZ)*0.93 + 0.035*uLight;
      lc *= 1. - 0.45*exp(-pow(u/0.05, 2.));
      lc += vec3(0.20, 0.21, 0.22)*exp(-pow((u - 0.93)/0.035, 2.))*uLight;
      lc *= 1. - 0.25*exp(-pow((u - 1.0)/0.015, 2.));
    } else {
      lc = under * (1. - (0.07*exp(-pow((rho - 1.31)/0.05, 2.)) + 0.03*exp(-pow((rho - 1.3)/0.25, 2.)))*(2. - uLift));
    }
    col = mix(under, lc, uLensA);
  }

  col *= 1. - uSceneDim;
  // Light neutral optical vignette + fine moving photographic grain (no sepia, no vintage grade)
  vec2 sv = (s - vec2(960., 540.)) / vec2(1140., 780.);
  col *= 1. - 0.09*dot(sv, sv);
  float g = h21(s + fract(uT*24.*0.6180339)*vec2(311.7, 217.3)) - 0.5;
  col += g*(0.014 + 0.014*uEnter);
  o = vec4(clamp(col, 0., 1.), 1.);
}`;

function shd(type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
const prog = gl.createProgram();
gl.attachShader(prog, shd(gl.VERTEX_SHADER, VS));
gl.attachShader(prog, shd(gl.FRAGMENT_SHADER, FS));
gl.linkProgram(prog);
if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
gl.useProgram(prog);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
const aLoc = gl.getAttribLocation(prog, 'p');
gl.enableVertexAttribArray(aLoc);
gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
const U = n => gl.getUniformLocation(prog, n);

function tex(unit, src) {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const ext = gl.getExtension('EXT_texture_filter_anisotropic');
  if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  return t;
}
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('missing ' + src)); i.src = src; });
const itU = it => [it.c[0], it.c[1], it.r * Math.PI / 180, it.k];

// ---------------- 2D canvas overlay primitives ----------------
let TXT = [];
function text(c, id, s, x, y, font, color, opt = {}) {
  c.font = font; c.fillStyle = color; c.textBaseline = opt.base || 'alphabetic'; c.textAlign = opt.align || 'left';
  c.fillText(s, x, y);
  if (id && c.globalAlpha * (opt.alpha ?? 1) > 0.6) {
    const m = c.measureText(s), wdt = m.width;
    const x0 = opt.align === 'right' ? x - wdt : opt.align === 'center' ? x - wdt / 2 : x;
    const tf = c.getTransform();
    const p0 = tf.transformPoint({ x: x0, y: y - m.actualBoundingBoxAscent });
    const p1 = tf.transformPoint({ x: x0 + wdt, y: y + m.actualBoundingBoxDescent });
    TXT.push({ id, text: opt.full || s, pass: !!opt.pass, x0: Math.min(p0.x, p1.x), y0: Math.min(p0.y, p1.y), x1: Math.max(p0.x, p1.x), y1: Math.max(p0.y, p1.y) });
  }
  c.textAlign = 'left';
}
function wipe(c, x, y, w, h, k, right = false) {
  c.beginPath();
  right ? c.rect(x + w * (1 - k), y, w * k, h) : c.rect(x, y, w * k, h);
  c.clip();
}
function ring(c, p, r, k, lw = 2.4, col = CRIMSON) {
  c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
  c.arc(p[0], p[1], r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k);
  c.stroke();
}
function dot(c, p, r = 3.5, col = CRIMSON) {
  c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1], r, 0, Math.PI * 2); c.fill();
}
function plate(c, x, y, w, h, a = 1.0, edge = true) {
  c.fillStyle = `rgba(14,15,17,${0.84 * a})`;
  c.beginPath(); c.roundRect(x, y, w, h, 3); c.fill();
  if (edge) {
    c.fillStyle = `rgba(217,43,33,${0.95 * a})`;
    c.fillRect(x, y, 3, h);
  }
}

// Seeded micro-perforation points for authentic rubber ink stamp texture (100% deterministic!)
const STAMP_GRAIN = (() => {
  const r = mulberry(18230918);
  const pts = [];
  for (let i = 0; i < 240; i++) pts.push([(r() - 0.5) * 520, (r() - 0.5) * 142, 1.0 + r() * 2.4, 0.25 + r() * 0.45]);
  return pts;
})();

function drawRedStamp(c, cx, cy, angleRad, scale, alpha, registerId = null) {
  if (alpha <= 0.01) return;
  c.save();
  c.translate(cx, cy);
  c.rotate(angleRad);
  c.scale(scale, scale);
  c.globalAlpha = alpha;

  const bw = 540, bh = 148;
  // Subtle translucent paper tint lift behind stamp so ink reads cleanly over printed text
  c.fillStyle = 'rgba(248,246,242,0.82)';
  c.beginPath(); c.roundRect(-bw / 2, -bh / 2, bw, bh, 5); c.fill();

  // Double archival rubber-stamp crimson frame
  c.strokeStyle = CRIMSON;
  c.lineWidth = 5.5;
  c.beginPath(); c.roundRect(-bw / 2, -bh / 2, bw, bh, 5); c.stroke();
  c.lineWidth = 1.8;
  c.beginPath(); c.roundRect(-bw / 2 + 8, -bh / 2 + 8, bw - 16, bh - 16, 3); c.stroke();

  // Divider bar
  c.fillStyle = CRIMSON;
  c.fillRect(-bw / 2 + 18, 22, bw - 36, 2);

  // Main stamp typography
  text(c, registerId ? `${registerId}-a` : null, 'NO REMOVAL RECORD', 0, 4, '700 44px PM', CRIMSON, { align: 'center', base: 'alphabetic' });
  text(c, registerId ? `${registerId}-b` : null, 'CMES AUDIT · SEPT 18, 2023 · 0 RECORDS FOUND', 0, 52, '500 17px PM', CRIMSON, { align: 'center', base: 'alphabetic', pass: !registerId });

  // Deterministic ink-transfer micro speckles (tactile rubber stamp impression)
  c.fillStyle = 'rgba(248,246,242,0.72)';
  for (const [gx, gy, gr, ga] of STAMP_GRAIN) {
    c.globalAlpha = alpha * ga * 0.55;
    c.fillRect(gx, gy, gr, gr * 0.8);
  }
  c.restore();
}

// World-anchored exhibit tags (revealed as camera meets each exhibit, then fly into the index)
const TAGS = [
  { it: IT.p001,        at: [0, -100], t0: 0.2,              no: '01', lbl: 'NTSB AIR-25-04 COVER',        ref: 'JUNE 24, 2025' },
  { it: IT.p055,        at: [0, -100], t0: HIT.rentonReach,  no: '02', lbl: 'RENTON FINAL ASSEMBLY',       ref: '§1.11.2 · p.41' },
  { it: IT.p056,        at: [0, -100], t0: HIT.flowTrack,    no: '03', lbl: '737 FLOW DAYS 1–10',          ref: 'FIG. 16 · p.42' },
  { it: IT.p060,        at: [0, -100], t0: HIT.drop1 - 0.5,  no: '04', lbl: 'DAMAGED RIVETS & CMES',       ref: '§1.11.2.1 · p.46' },
  { it: IT.p031,        at: [0, -100], t0: HIT.drop2 - 0.5,  no: '05', lbl: 'MED PLUG OPEN POSITION',      ref: 'FIG. 6 · p.17' },
  { it: IT.p059,        at: [0, -100], t0: HIT.drop3 - 0.5,  no: '06', lbl: 'BPI REMOVAL RULE',            ref: '§1.11.2.1.1 · p.45' },
  { it: IT.p063,        at: [0, -100], t0: HIT.fig17Sweep,   no: '07', lbl: 'SEPT 18–19 TIMELINE',         ref: 'FIG. 17 · p.49' },
  { it: IT.plate_holes, at: [0, -90],  t0: HIT.drop5 - 0.5,  no: '08', lbl: 'EMPTY ARRESTOR HOLES',        ref: 'FIG. 13 · p.30' },
  { it: IT.p011,        at: [0, -100], t0: HIT.execLit - 0.4, no: '09', lbl: 'ZERO QA INSPECTION',         ref: 'EXEC SUM · p.xi' },
  { it: IT.p066,        at: [0, -100], t0: HIT.sidewallLit,  no: '10', lbl: 'INTERIOR SIDEWALLS IP',       ref: '§1.11.2.1.3 · p.52' },
  { it: IT.plate_cabin, at: [0, -90],  t0: HIT.cropCabin,    no: '11', lbl: 'ROW 26 CABIN INTERIOR',       ref: 'FIG. 1 · p.7' },
  { it: IT.p124,        at: [0, -100], t0: HIT.drop7 - 0.5,  no: '12', lbl: 'CVR AUDIO OVERWRITTEN',       ref: '§2.6.3.1 · p.110' },
];

function tableTags(c, t, st) {
  const cam = st.cam;
  for (const g of TAGS) {
    const a = eo(seg(t, g.t0, g.t0 + 0.45)) * (1 - seg(t, HIT.index + 0.15, HIT.index + 0.65));
    if (a <= 0) continue;
    const topLeft = toW(g.it, [0, 0]);
    const off = rot(g.at, g.it.r * Math.PI / 180);
    const p = w2s([topLeft[0] + off[0], topLeft[1] + off[1]], cam);
    c.save();
    c.translate(p[0], p[1]);
    c.rotate(cam.th + g.it.r * Math.PI / 180);
    const sc = clamp(cam.z / 0.48, 0.34, 1.35);
    c.scale(sc, sc);
    c.globalAlpha = a;
    text(c, null, g.no, 0, 0, '700 22px PM', CRIMSON);
    text(c, null, g.lbl, 40, 0, '600 20px PS', INK);
    const lw = c.measureText(g.lbl).width;
    text(c, null, g.ref, 40 + lw + 16, 0, '400 17px PM', 'rgba(21,23,26,0.68)');
    c.restore();
  }
}

let CUES = [];
const NOSUBS = /nosubs=1/.test(location.search);

function subtitles(c, t) {
  if (NOSUBS) return;
  for (const q of CUES) {
    if (t < q.t0 || t >= q.t1) continue;
    const a = Math.min(seg(t, q.t0, q.t0 + 0.10), 1 - seg(t, q.t1 - 0.10, q.t1));
    c.save(); c.globalAlpha = a;
    c.font = '500 32px PS';
    const we = c.measureText(q.en).width;
    const wm = we + 58, x0 = (W - wm) / 2, y0 = 960;
    plate(c, x0, y0, wm, 76, 1.0, true);
    text(c, null, q.en, W / 2, y0 + 50, '500 32px PS', 'rgba(250,250,247,0.98)', { align: 'center' });
    c.restore();
  }
}

function sourceTag(c, t) {
  // Persistent subtle documentary classification above bottom-left margin (hides during end card)
  const a = eo(seg(t, 0.3, 0.9)) * (1 - seg(t, HIT.endCard - 0.3, HIT.endCard + 0.1));
  if (a <= 0) return;
  c.save(); c.globalAlpha = a;
  const darkBg = (t > HIT.enterCabin - 0.4 && t < HIT.lift6) || t > HIT.lightOff;
  c.fillStyle = darkBg ? 'rgba(14,15,17,0.68)' : 'rgba(247,249,251,0.78)';
  c.beginPath(); c.roundRect(44, 34, 422, 34, 2); c.fill();
  c.fillStyle = CRIMSON; c.fillRect(44, 34, 3, 34);
  text(c, 'src-tag', 'FORENSIC RECONSTRUCTION · NTSB AIR-25-04', 58, 57, '500 15px PM', darkBg ? 'rgba(248,248,245,0.88)' : 'rgba(21,23,26,0.78)', { pass: true });
  c.restore();
}

function underlineWorld(c, it, bx, k, cam, lw = 2.6) {
  if (k <= 0) return;
  const a = w2s(toW(it, [bx[0], bx[3] + 6]), cam);
  const b2 = w2s(toW(it, [lerp(bx[0], bx[2], k), bx[3] + 6]), cam);
  c.strokeStyle = CRIMSON; c.lineWidth = lw;
  c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b2[0], b2[1]); c.stroke();
}

function underlineInt(c, it, bx, k, st, lw = 3.0) {
  if (k <= 0) return;
  const a = int2s(toW(it, [bx[0], bx[3] + 8]), 0, st, 0);
  const b2 = int2s(toW(it, [lerp(bx[0], bx[2], k), bx[3] + 8]), 0, st, 0);
  c.strokeStyle = CRIMSON; c.lineWidth = lw;
  c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b2[0], b2[1]); c.stroke();
}

function loupeBadge(c, st, la, title, sub1, sub2 = null, devProg = 0) {
  if (la <= 0.01) return;
  const ang = -0.92, r0 = st.R * 1.32, r1 = r0 + 62;
  const a = [st.ls[0] + Math.cos(ang) * r0, st.ls[1] + Math.sin(ang) * r0];
  const b2 = [st.ls[0] + Math.cos(ang) * r1, st.ls[1] + Math.sin(ang) * r1];
  c.save(); c.globalAlpha = la;
  c.strokeStyle = CRIMSON; c.lineWidth = 2.0;
  c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b2[0], b2[1]); c.lineTo(b2[0] + 42, b2[1]); c.stroke();
  plate(c, b2[0] + 42, b2[1] - 32, 260, 78, 0.96, true);
  text(c, null, title, b2[0] + 58, b2[1] - 4, '700 24px PM', CRIMSON_HI);
  if (sub2) {
    c.globalAlpha = la * (1 - devProg); text(c, null, sub1, b2[0] + 58, b2[1] + 28, '500 18px PM', PAPER);
    c.globalAlpha = la * devProg;       text(c, null, sub2, b2[0] + 58, b2[1] + 28, '500 18px PM', PAPER);
  } else {
    text(c, null, sub1, b2[0] + 58, b2[1] + 28, '500 18px PM', PAPER);
  }
  c.restore();
}

// ---------------- main overlay per frame ----------------
function overlay(t, st) {
  const c = ov; TXT = [];
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, H);
  const cam = st.cam;

  const lensClip = () => {
    if (st.on && st.A > 0.45) {
      c.beginPath(); c.rect(0, 0, W, H);
      c.arc(st.ls[0], st.ls[1], st.R * 1.31, 0, Math.PI * 2, true);
      c.clip('evenodd');
    }
  };

  // ==================== 1. TABLE LAYER (clipped out under loupe) ====================
  c.save(); lensClip();
  tableTags(c, t, st);

  // Beat 1: Crimson 3.5-month chronological rewind trace (Jan 5, 2024 <- Renton Sept 18, 2023)
  const rwA = seg(t, HIT.rewindStart, HIT.rewindStart + 0.35) * (1 - seg(t, HIT.spiritLine + 0.6, HIT.spiritLine + 1.2));
  if (rwA > 0) {
    const k = eio(seg(t, HIT.rewindStart, HIT.rentonReach));
    const pStart = toW(IT.p001, boxC(BOX.p001.date));
    const pEnd   = toW(IT.p055, boxC(BOX.p055.rentonLine));
    const cur    = lerp2(pStart, pEnd, k);
    const s0 = w2s(pStart, cam), s1 = w2s(cur, cam);
    c.save(); c.globalAlpha = rwA;
    ring(c, s0, 26, eo(seg(t, 0.3, 0.9)), 2.8, CRIMSON);
    c.strokeStyle = CRIMSON; c.lineWidth = 3.2; c.setLineDash([12, 8]);
    c.beginPath(); c.moveTo(s0[0], s0[1]); c.lineTo(s1[0], s1[1]); c.stroke();
    c.setLineDash([]);
    dot(c, s1, 6, CRIMSON);
    // Floating rewind banner anchored safely top-right away from subtitles
    const ba = seg(t, HIT.rewindStart + 0.15, HIT.rewindStart + 0.55) * (1 - seg(t, HIT.spiritLine - 0.1, HIT.spiritLine + 0.4));
    if (ba > 0) {
      c.save(); c.globalAlpha = ba;
      wipe(c, 1180, 96, 680, 134, eo(seg(t, HIT.rewindStart + 0.15, HIT.rewindStart + 0.65)));
      plate(c, 1188, 102, 656, 118, 1.0, true);
      text(c, 'rw-1', 'TRACE BACK · 3.5 MONTHS', 1212, 142, '700 20px PM', CRIMSON_HI);
      text(c, 'rw-2', 'JAN 5, 2024  ←  SEPT 18, 2023 · RENTON, WA', 1212, 188, '500 23px PM', PAPER);
      c.restore();
    }
    c.restore();
  }

  // Beat 2: Spirit AeroSystems arrival underline (p055) + Figure 16 Flow Days 1 -> 10 track (p056)
  const spK = eio(seg(t, HIT.spiritLine, HIT.spiritLine + 0.9));
  const spFade = 1 - seg(t, HIT.drop1 - 0.4, HIT.drop1 + 0.1);
  if (spK > 0 && spFade > 0) {
    c.save(); c.globalAlpha = spFade;
    underlineWorld(c, IT.p055, BOX.p055.spiritArrive, spK, cam, 3.0);
    c.restore();
  }
  const flA = seg(t, HIT.flowTrack, HIT.flowTrack + 0.4) * (1 - seg(t, HIT.drop1 - 0.2, HIT.drop1 + 0.25));
  if (flA > 0) {
    const flK = eio(seg(t, HIT.flowTrack, HIT.flowTrack + 2.2));
    const pts = [BOX.p056.enters, BOX.p056.flow1, BOX.p056.flow6, BOX.p056.flow10].map(p => w2s(toW(IT.p056, p), cam));
    c.save(); c.globalAlpha = flA;
    ring(c, pts[0], 22, eo(seg(t, HIT.flowTrack, HIT.flowTrack + 0.45)), 3.0, CRIMSON);
    c.strokeStyle = CRIMSON; c.lineWidth = 3.2;
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    const segs = 3, fpos = flK * segs;
    for (let i = 0; i < segs; i++) {
      const f = clamp(fpos - i, 0, 1);
      if (f <= 0) break;
      const p = lerp2(pts[i], pts[i + 1], f);
      c.lineTo(p[0], p[1]);
    }
    c.stroke();
    for (let i = 0; i <= segs; i++) if (fpos >= i - 0.05) dot(c, pts[i], 5, CRIMSON);
    // Screen-anchored Renton arrival plate (top-right, clear of Figure 16 diagram on left-center)
    plate(c, 1280, 112, 574, 152, 1.0, true);
    text(c, 'sp-1', 'SPIRIT AEROSYSTEMS FUSELAGE', 1304, 152, '700 20px PM', CRIMSON_HI);
    text(c, 'sp-2', 'Arrived Renton: Aug 31, 2023', 1304, 198, '600 29px PS', PAPER);
    text(c, 'sp-3', 'FLOW DAYS 1–10 · FIG. 16', 1304, 236, '400 17px PM', PAPER_DIM);
    c.restore();
  }

  // Persistent physical RED STAMP left permanently on p060 after Dive 4 lifts (visible even in final pull-back!)
  if (t >= HIT.lift4 - 0.25) {
    const sp = w2s(toW(IT.p060, [1090, 520]), cam);
    const sc = cam.z * 1.48;
    const ang = cam.th + (IT.p060.r - 6.5) * Math.PI / 180;
    const a = t > HIT.lightOff ? 0.96 : 0.92;
    drawRedStamp(c, sp[0], sp[1], ang, sc, a, null);
  }

  // Beat 8a: Figure 17 timeline sweep on p063 (Sept 18 OPEN -> Sept 19 1839 CLOSED)
  const f17A = seg(t, HIT.fig17Sweep - 0.40, HIT.fig17Sweep + 0.05) * (1 - seg(t, HIT.drop5 + 0.40, HIT.drop5 + 0.70));
  if (f17A > 0) {
    const k = eio(seg(t, HIT.fig17Sweep, HIT.fig17Sweep + 1.9));
    const r = BOX.p063.figRect;
    const pA = w2s(toW(IT.p063, [r[0] + 60, BOX.p063.barY]), cam);
    const pB = w2s(toW(IT.p063, [lerp(r[0] + 60, r[2] - 60, k), BOX.p063.barY]), cam);
    c.save(); c.globalAlpha = f17A;
    c.strokeStyle = CRIMSON; c.lineWidth = 4.2;
    c.beginPath(); c.moveTo(pA[0], pA[1]); c.lineTo(pB[0], pB[1]); c.stroke();
    dot(c, pB, 6.5, CRIMSON);
    if (k > 0.48) ring(c, w2s(toW(IT.p063, BOX.p063.ptOpen), cam), 26, eo(seg(k, 0.48, 0.65)), 2.8, CRIMSON);
    if (k > 0.88) ring(c, w2s(toW(IT.p063, BOX.p063.ptClosed2), cam), 28, eo(seg(k, 0.88, 1.0)), 3.2, CRIMSON);
    plate(c, 1280, 108, 568, 146, 1.0, true);
    text(c, 'f17-1', 'NTSB FIG. 17 · TIMELINE', 1304, 148, '700 19px PM', CRIMSON_HI);
    text(c, 'f17-2', 'SEPT 19 · PLUG CLOSED', 1304, 192, '600 28px PS', PAPER);
    text(c, 'f17-3', 'OPEN 10:53 → CLOSED 18:39', 1304, 228, '400 16px PM', PAPER_DIM);
    c.restore();
  }

  // Beat 9a: Exec Summary p011 verbatim underline
  const exK = eio(seg(t, HIT.execLit, HIT.execLit + 0.9));
  const exFade = 1 - seg(t, HIT.compOut + 0.15, HIT.compOut + 0.45);
  if (exK > 0 && exFade > 0) {
    c.save(); c.globalAlpha = exFade;
    underlineWorld(c, IT.p011, BOX.p011.closedZeroQA, exK, cam, 3.0);
    c.restore();
  }

  // Beat 10a: Interior Sidewalls IP underline on p066
  const swK = eio(seg(t, HIT.sidewallLit, HIT.sidewallLit + 0.8));
  const swCardA = seg(t, HIT.compOut + 0.15, HIT.compOut + 0.45) * (1 - seg(t, HIT.develop2 + 0.25, HIT.develop2 + 0.55));
  if (swK > 0 && swCardA > 0) {
    c.save(); c.globalAlpha = swCardA;
    underlineWorld(c, IT.p066, BOX.p066.sidewallDone, swK, cam, 3.0);
    c.restore();
  }
  if (swCardA > 0) {
    c.save(); c.globalAlpha = swCardA;
    plate(c, 74, 112, 540, 126, 1.0, true);
    text(c, 'sw-1', '§1.11.2.1.3 · SIDEWALLS', 98, 152, '700 19px PM', CRIMSON_HI);
    text(c, 'sw-2', 'Installed Sept 19 · Day 10', 98, 196, '600 27px PS', PAPER);
    c.restore();
  }

  // Beat 10b: Crimson 16:9 crop corners on Row 26 cabin glass negative while loupe approaches
  const cm = seg(t, HIT.cropCabin, HIT.cropCabin + 0.55) * (1 - seg(t, HIT.dive6 + 0.1, HIT.dive6 + 0.55));
  if (cm > 0) {
    c.save(); c.globalAlpha = Math.min(1, cm * 1.4);
    const cr = [toW(IT.plate_cabin, [140, 100]), toW(IT.plate_cabin, [2720, 100]), toW(IT.plate_cabin, [140, 1596]), toW(IT.plate_cabin, [2720, 1596])];
    const sc = cr.map(p => w2s(p, cam));
    const Lc = 54 * eio(cm);
    c.strokeStyle = CRIMSON; c.lineWidth = 3.0;
    for (const [pt, sx, sy] of [[sc[0], 1, 1], [sc[1], -1, 1], [sc[2], 1, -1], [sc[3], -1, -1]]) {
      c.beginPath(); c.moveTo(pt[0] + sx * Lc, pt[1]); c.lineTo(pt[0], pt[1]); c.lineTo(pt[0], pt[1] + sy * Lc); c.stroke();
    }
    c.restore();
  }

  // Persistent crimson chain-of-custody thread across the whole table during final pull-back (Beat 13)
  const thK = eio(seg(t, HIT.index - 0.2, HIT.index + 1.4));
  if (thK > 0) {
    const nodes = [IT.p001.c, IT.p055.c, IT.p056.c, IT.p060.c, IT.p031.c, IT.p059.c, IT.p063.c, IT.plate_holes.c, IT.p011.c, IT.p066.c, IT.plate_cabin.c, IT.p124.c].map(p => w2s(p, cam));
    c.save();
    c.globalAlpha = 0.85;
    c.strokeStyle = CRIMSON; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(nodes[0][0], nodes[0][1]);
    const total = nodes.length - 1, pos = thK * total;
    for (let i = 0; i < total; i++) {
      const f = clamp(pos - i, 0, 1);
      if (f <= 0) break;
      const p = lerp2(nodes[i], nodes[i + 1], f);
      c.lineTo(p[0], p[1]);
    }
    c.stroke();
    for (let i = 0; i <= total; i++) if (pos >= i) dot(c, nodes[i], 4.5, CRIMSON);
    // Keep the two crimson blind-spot beacons glowing brightly even after the table dims at lightOff!
    const b1 = w2s(IT.p060.c, cam), b2 = w2s(IT.p124.c, cam);
    const pulse = 1 + 0.14 * Math.sin(t * 5.0);
    ring(c, b1, 22 * pulse, 1, 2.8, CRIMSON_HI);
    ring(c, b2, 22 * pulse, 1, 2.8, CRIMSON_HI);
    c.restore();
  }

  c.restore(); // end table layer

  // ==================== 2. LOUPE MAGNIFIER READOUTS (screen space beside bezel) ====================
  if (st.on && st.A > 0.3 && st.dive) {
    if (st.dive.id === 'D5') {
      const la = seg(t, HIT.drop5 + 0.05, HIT.drop5 + 0.35) * (1 - ss(seg(t, HIT.dive5 + 0.15, HIT.dive5 + 0.55)));
      loupeBadge(c, st, la, '×2.5 OPTIC', 'SILVER NEGATIVE', 'NEG → POSITIVE', seg(t, HIT.develop1, HIT.develop1 + 0.3));
    }
    if (st.dive.id === 'D6') {
      const la = seg(t, HIT.drop6 + 0.05, HIT.drop6 + 0.35) * (1 - ss(seg(t, HIT.dive6 + 0.25, HIT.dive6 + 0.65)));
      loupeBadge(c, st, la, '×2.5 OPTIC', 'ROW 26 NEGATIVE', 'NEG → 2.5D CABIN', seg(t, HIT.develop2, HIT.develop2 + 0.3));
    }
  }

  // ==================== 3. INSIDE-LENS ANNOTATIONS PER DIVE ====================

  // Dive 1 (Beat 3): Five Damaged Rivets on p060 lower
  if (st.dive && st.dive.id === 'D1' && t > HIT.dive1 + 0.45) {
    const fade = 1 - seg(t, HIT.rise1, HIT.rise1 + 0.4);
    const k1 = eio(seg(t, HIT.rivetsLit, HIT.rivetsLit + 0.9));
    c.save(); c.globalAlpha = fade;
    underlineInt(c, IT.p060, BOX.p060.damagedRivets, k1, st, 3.2);
    c.restore();
  }
  const d1CardA = eo(seg(t, HIT.rivetsLit + 0.15, HIT.rivetsLit + 0.55)) * (1 - seg(t, HIT.lift1, HIT.lift1 + 0.35));
  if (d1CardA > 0) {
    const cx = 1280, cy = 225;
    c.save(); c.globalAlpha = d1CardA;
    if (st.dive && st.dive.id === 'D1' && t < HIT.rise1 + 0.2) {
      const pRef = int2s(toW(IT.p060, [BOX.p060.rivetsHead[2], (BOX.p060.rivetsHead[1] + BOX.p060.rivetsHead[3]) / 2]), 0, st, 0);
      ring(c, pRef, 22, d1CardA, 2.6, CRIMSON);
      c.strokeStyle = CRIMSON; c.lineWidth = 2.0;
      c.beginPath(); c.moveTo(pRef[0] + 22, pRef[1]); c.lineTo(lerp(pRef[0] + 22, cx, d1CardA), lerp(pRef[1], cy + 75, d1CardA)); c.stroke();
    }
    plate(c, cx, cy, 560, 186, 1.0, true);
    text(c, 'd1-a', 'NCR · DAMAGED RIVETS', cx + 24, cy + 40, '700 20px PM', CRIMSON_HI);
    text(c, 'd1-b', '5', cx + 22, cy + 128, '700 84px PM', CRIMSON_HI);
    text(c, 'd1-c', 'Damaged Rivets', cx + 96, cy + 104, '600 32px PS', PAPER);
    text(c, 'd1-d', 'Spirit fuselage · fwd frame', cx + 96, cy + 140, '400 21px PS', PAPER_DIM);
    text(c, 'd1-e', 'NTSB AIR-25-04 · §1.11.2.1.2 · p.46', cx + 24, cy + 170, '400 16px PM', PAPER_DIM, { pass: true });
    c.restore();
  }

  // Dive 2 (Beat 4): Left MED Plug Unbolted & Opened (p031 Fig 6)
  if (st.dive && st.dive.id === 'D2' && t > HIT.dive2 + 0.4) {
    const fade = 1 - seg(t, HIT.rise2, HIT.rise2 + 0.4);
    const pins = [
      ['UPPER AFT',  BOX.p031.upperAft, 0.00],
      ['UPPER FWD',  BOX.p031.upperFwd, 0.18],
      ['LOWER AFT',  BOX.p031.lowerAft, 0.36],
      ['LOWER FWD',  BOX.p031.lowerFwd, 0.54],
    ];
    c.save(); c.globalAlpha = fade;
    for (const [lbl, pt, dt] of pins) {
      const pk = eo(seg(t, HIT.boltPins + dt, HIT.boltPins + dt + 0.4));
      if (pk <= 0) continue;
      const sp = int2s(toW(IT.p031, pt), 0, st, 0);
      ring(c, sp, 22 + 8 * (1 - pk), pk, 3.0, CRIMSON);
      dot(c, sp, 4.5, CRIMSON);
      // Small crimson bolt-removed indicator cross inside ring
      c.strokeStyle = CRIMSON; c.lineWidth = 2.0;
      c.beginPath();
      c.moveTo(sp[0] - 8 * pk, sp[1] - 8 * pk); c.lineTo(sp[0] + 8 * pk, sp[1] + 8 * pk);
      c.moveTo(sp[0] + 8 * pk, sp[1] - 8 * pk); c.lineTo(sp[0] - 8 * pk, sp[1] + 8 * pk);
      c.stroke();
    }
    const ok = eo(seg(t, HIT.openCard, HIT.openCard + 0.45));
    if (ok > 0) {
      const cx = 1275, cy = 124;
      c.save(); wipe(c, cx - 4, cy - 8, 590, 218, ok);
      plate(c, cx, cy, 568, 200, 1.0, true);
      text(c, 'd2-a', 'SEPT 18, 2023 · PLUG OPENED', cx + 24, cy + 40, '700 20px PM', CRIMSON_HI);
      text(c, 'd2-b', '4', cx + 22, cy + 128, '700 84px PM', CRIMSON_HI);
      text(c, 'd2-c', 'Retention Bolts Removed', cx + 92, cy + 100, '600 29px PS', PAPER);
      text(c, 'd2-d', '2 upper guide · 2 lower arrestor', cx + 92, cy + 136, '400 20px PS', PAPER_DIM);
      text(c, 'd2-e', 'NTSB AIR-25-04 · FIGURE 6 · p.17', cx + 24, cy + 180, '400 16px PM', PAPER_DIM);
      c.restore();
    }
    c.restore();
  }

  // Dive 3 (Beats 5-6): Boeing BPI Rule & QA Verification Interlock (p059)
  if (st.dive && st.dive.id === 'D3' && t > HIT.dive3 + 0.4) {
    const fade = 1 - seg(t, HIT.rise3, HIT.rise3 + 0.4);
    c.save(); c.globalAlpha = fade;
    underlineInt(c, IT.p059, BOX.p059.reqRecord,  eio(seg(t, HIT.bpiRule, HIT.bpiRule + 0.9)), st, 3.2);
    underlineInt(c, IT.p059, BOX.p059.cmesBullet, eio(seg(t, HIT.bpiCmes, HIT.bpiCmes + 0.9)), st, 3.2);
    underlineInt(c, IT.p059, BOX.p059.qaSignoff,  eio(seg(t, HIT.bpiQA,   HIT.bpiQA   + 0.9)), st, 3.2);
    const ik = eo(seg(t, HIT.interlock, HIT.interlock + 0.5));
    if (ik > 0) {
      const cx = 1282, cy = 200;
      c.save(); wipe(c, cx - 4, cy - 8, 590, 310, ik);
      plate(c, cx, cy, 566, 286, 1.0, true);
      text(c, 'd3-h', 'BOEING BPI · REQUIRED INTERLOCK', cx + 24, cy + 40, '700 19px PM', CRIMSON_HI);
      const steps = [
        ['01', 'Open Left MED Plug', '4 retention bolts removed', 0.0],
        ['02', 'Create CMES Removal Record', 'Revokes prior QA acceptance', 0.22],
        ['03', 'Trigger QA Inspector Sign-Off', 'Verifies all 4 bolts reinstalled', 0.44],
      ];
      steps.forEach(([num, t1, t2, dt], idx) => {
        const sk = eo(seg(t, HIT.interlock + dt, HIT.interlock + dt + 0.4));
        if (sk <= 0) return;
        const yy = cy + 88 + idx * 68;
        c.save(); c.globalAlpha = fade * sk;
        text(c, null, num, cx + 24, yy, '700 22px PM', CRIMSON_HI);
        text(c, `d3-s${idx}`, t1, cx + 68, yy, '600 22px PS', PAPER);
        text(c, null, t2, cx + 68, yy + 24, '400 17px PS', PAPER_DIM);
        if (idx < 2) {
          c.strokeStyle = 'rgba(242,68,56,0.5)'; c.lineWidth = 1.6;
          c.beginPath(); c.moveTo(cx + 36, yy + 12); c.lineTo(cx + 36, yy + 44); c.stroke();
        }
        c.restore();
      });
      c.restore();
    }
    c.restore();
  }

  // Dive 4 (Beat 7 — THE TURN): Exact 0.600 s silence -> RED STAMP: NO REMOVAL RECORD!
  if (st.dive && st.dive.id === 'D4' && t > HIT.dive4 + 0.35) {
    const fade = 1 - seg(t, HIT.rise4, HIT.rise4 + 0.4);
    c.save(); c.globalAlpha = fade;
    underlineInt(c, IT.p060, BOX.p060.noRecordLine1, eio(seg(t, HIT.noRecLit, HIT.noRecLit + 0.85)), st, 3.4);
    underlineInt(c, IT.p060, BOX.p060.noRecordLine2, eio(seg(t, HIT.noRecLit + 0.35, HIT.noRecLit + 1.1)), st, 3.4);

    // Physical RED STAMP slams cleanly on HIT.redStamp (41.250 s) right after the 0.600 s silence!
    // Positioned below the top verbatim sentence so "No removal record... CMES" remains 100% legible!
    if (t >= HIT.redStamp) {
      const slam = seg(t, HIT.redStamp, HIT.redStamp + 0.14);
      const sc = lerp(1.30, 1.00, eo(slam));
      const pStamp = int2s(toW(IT.p060, [1090, 520]), 0, st, 0);
      drawRedStamp(c, pStamp[0], pStamp[1], -6.5 * Math.PI / 180, sc * 1.18, fade * Math.min(1, slam * 2.5), 'stamp');
    }
    c.restore();
  }

  // Dive 5 (Beat 8b): Negative-to-Positive Macro Lab Photo of Empty Arrestor Bolt Holes (Fig 13)
  if (st.dive && st.dive.id === 'D5' && t > HIT.dive5 + 0.3) {
    const fade = 1 - seg(t, HIT.rise5, HIT.rise5 + 0.35);
    c.save(); c.globalAlpha = fade;
    const hPts = [BOX.plate_holes.holeLTop, BOX.plate_holes.holeLBot, BOX.plate_holes.holeRTop, BOX.plate_holes.holeRBot];
    hPts.forEach((pt, idx) => {
      const hk = eo(seg(t, HIT.dive5 + 0.35 + idx * 0.12, HIT.dive5 + 0.75 + idx * 0.12));
      if (hk <= 0) return;
      const sp = int2s(toW(IT.plate_holes, pt), 0, st, 0);
      ring(c, sp, 34, hk, 3.2, CRIMSON_HI);
      dot(c, sp, 4, CRIMSON_HI);
    });
    c.restore();
  }
  const d5CardA = eo(seg(t, HIT.dive5 - 0.05, HIT.dive5 + 0.35)) * (1 - seg(t, HIT.lift5 + 0.15, HIT.lift5 + 0.45));
  if (d5CardA > 0) {
    const cx = 1280, cy = 88;
    c.save(); c.globalAlpha = d5CardA;
    plate(c, cx, cy, 574, 182, 1.0, true);
    text(c, 'd5-a', 'SEPT 19 · CLOSED', cx + 24, cy + 38, '700 19px PM', CRIMSON_HI);
    text(c, 'd5-b', '0 OF 4', cx + 22, cy + 114, '700 66px PM', CRIMSON_HI);
    text(c, 'd5-c', 'BOLTS INSTALLED', cx + 278, cy + 110, '600 28px PS', PAPER);
    text(c, 'd5-d', 'Intact, undamaged arrestor bolt holes · NTSB Fig. 13', cx + 24, cy + 158, '400 17px PM', PAPER_DIM, { pass: true });
    c.restore();
  }

  // Beat 9b: Two Records Held Side by Side (CMES vs. QUALITY ASSURANCE) -> Crimson Strike!
  const cmpA = eo(seg(t, HIT.compare, HIT.compare + 0.45)) * (1 - seg(t, HIT.compOut + 0.25, HIT.compOut + 0.55));
  if (cmpA > 0) {
    c.save(); c.globalAlpha = cmpA;
    const y0 = 496, cw = 590, ch = 352, gap = 36;
    const x1 = (W - (cw * 2 + gap)) / 2, x2 = x1 + cw + gap;

    // Left plate: CMES Computer System Record
    plate(c, x1, y0, cw, ch, 1.15, true);
    text(c, 'cmp1-a', 'BOEING CMES · COMPUTER SYSTEM', x1 + 28, y0 + 46, '700 19px PM', CRIMSON_HI);
    text(c, 'cmp1-b', 'Parts-Removal Records Created', x1 + 28, y0 + 96, '500 26px PS', PAPER);
    text(c, 'cmp1-c', '0', x1 + 28, y0 + 232, '700 116px PM', PAPER);
    text(c, 'cmp1-d', 'RECORDS', x1 + 124, y0 + 224, '600 34px PM', PAPER_DIM);
    text(c, 'cmp1-e', 'System status: Plug never logged as opened', x1 + 28, y0 + 288, '400 21px PS', PAPER_DIM);
    text(c, 'cmp1-f', 'NTSB AIR-25-04 · §1.11.2.1.1 · p.46', x1 + 28, y0 + 328, '400 16px PM', PAPER_DIM, { pass: true });

    // Right plate: Quality Assurance Sign-Off
    plate(c, x2, y0, cw, ch, 1.15, true);
    text(c, 'cmp2-a', 'QUALITY ASSURANCE · SIGN-OFF', x2 + 28, y0 + 46, '700 19px PM', CRIMSON_HI);
    text(c, 'cmp2-b', 'Required Post-Closure Inspection', x2 + 28, y0 + 96, '500 26px PS', PAPER);
    text(c, 'cmp2-c', 'QA CHECK', x2 + 28, y0 + 216, '700 72px PM', PAPER);
    text(c, 'cmp2-e', '"no quality assurance inspection... was performed."', x2 + 28, y0 + 288, '400 17px PM', PAPER_DIM);
    text(c, 'cmp2-f', 'NTSB AIR-25-04 · EXEC SUMMARY · p.xi', x2 + 28, y0 + 328, '400 16px PM', PAPER_DIM, { pass: true });

    // Crimson pen-stroke verdict strike at HIT.strikeQA (57.500 s)
    const sk = seg(t, HIT.strikeQA, HIT.strikeQA + 0.30);
    if (sk > 0) {
      c.strokeStyle = CRIMSON_HI; c.lineWidth = 7.5;
      c.beginPath();
      c.moveTo(x2 + 20, y0 + 210);
      c.lineTo(x2 + 20 + 380 * eo(sk), y0 + 210 - 54 * eo(sk));
      c.stroke();
      const bk = eo(seg(t, HIT.strikeQA + 0.16, HIT.strikeQA + 0.45));
      if (bk > 0) {
        c.save(); c.globalAlpha = cmpA * bk;
        c.fillStyle = CRIMSON;
        c.beginPath(); c.roundRect(x2 + 274, y0 + 186, 290, 62, 4); c.fill();
        text(c, 'cmp-v', '0 QA INSPECTIONS', x2 + 419, y0 + 225, '700 22px PM', '#FAF9F6', { align: 'center' });
        c.restore();
      }
    }
    c.restore();
  }

  // Dive 6 (Beat 11 — SIGNATURE 2.5D PHOTOGRAPH SPACE): Inside Row 26 Cabin — Wall Hides 4 Empty Bolt Holes!
  if (st.dive && st.dive.id === 'D6' && st.enter > 0.45) {
    const fade = 1 - seg(t, HIT.rise6, HIT.rise6 + 0.45);
    const pCab = (pxPt, near = 0.14) => int2s(toW(IT.plate_cabin, pxPt), near, st, 0.14);

    // 4 empty bolt-hole markers inside Row 26 opening frame (mapped to real opening plane in parallax!)
    const op = BOX.plate_cabin.opening;
    const tl = pCab([op[0], op[1]], 0.14), tr = pCab([op[2], op[1]], 0.14);
    const bl = pCab([op[0], op[3]], 0.14), br = pCab([op[2], op[3]], 0.14);

    // 4 unobstructed empty bolt-hole schematic locations along the exposed Row 26 frame jambs
    const bPts = [
      ['UPPER AFT',   [op[0] + 70,  op[1] + 135]],
      ['UPPER FWD',   [op[2] - 75,  op[1] + 125]],
      ['LOWER AFT',   [op[0] + 115, op[3] - 190]],
      ['LOWER FWD',   [op[2] - 75,  op[3] - 255]],
    ];

    const wallK = eio(seg(t, HIT.wallClose, HIT.wallSealed));
    const wallY = lerp(tl[1], bl[1], wallK);

    c.save(); c.globalAlpha = fade;

    // Draw the 4 empty bolt-hole rings (visible in full bright crimson before wall covers them, then muted dashed ghosts behind wall!)
    bPts.forEach(([lbl, pt], idx) => {
      const pk = eo(seg(t, HIT.enterCabin + 0.1 + idx * 0.12, HIT.enterCabin + 0.45 + idx * 0.12));
      if (pk <= 0) return;
      const sp = pCab(pt, 0.14);
      const hidden = wallK > 0.02 && sp[1] < wallY;
      c.save();
      c.globalAlpha = fade * (hidden ? 0.28 : 0.96);
      if (hidden) c.setLineDash([5, 5]);
      ring(c, sp, 22, pk, 3.0, CRIMSON_HI);
      c.setLineDash([]);
      // Empty circular bore symbol (hollow white-rimmed crimson circle)
      c.strokeStyle = '#FAF9F6'; c.lineWidth = 1.6;
      c.beginPath(); c.arc(sp[0], sp[1], 7 * pk, 0, Math.PI * 2); c.stroke();
      c.restore();
    });

    // Translucent backlit architectural Interior Cabin Sidewall Panel descending smoothly over Row 26 opening!
    if (wallK > 0.01) {
      c.save();
      const curBL = lerp2(tl, bl, wallK);
      const curBR = lerp2(tr, br, wallK);
      c.beginPath();
      c.moveTo(tl[0], tl[1]); c.lineTo(tr[0], tr[1]);
      c.lineTo(curBR[0], curBR[1]); c.lineTo(curBL[0], curBL[1]);
      c.closePath();
      // Clean modern aircraft cabin composite panel tone (matte light grey-white, matching adjacent Row 25 sidewall)
      const grad = c.createLinearGradient(tl[0], tl[1], tr[0], curBR[1]);
      grad.addColorStop(0, 'rgba(232,234,236,0.90)');
      grad.addColorStop(0.55, 'rgba(218,221,225,0.93)');
      grad.addColorStop(1, 'rgba(198,202,208,0.90)');
      c.fillStyle = grad; c.fill();
      c.strokeStyle = 'rgba(21,23,26,0.45)'; c.lineWidth = 2.0; c.stroke();

      // Schematic oval cabin window reveal inside descending sidewall (visible as panel passes mid-height)
      if (wallK > 0.45) {
        const wcx = (tl[0] + tr[0]) * 0.5, wcy = lerp(tl[1], bl[1], 0.44);
        const wrx = Math.abs(tr[0] - tl[0]) * 0.16, wry = Math.abs(bl[1] - tl[1]) * 0.22;
        c.save(); c.clip();
        c.strokeStyle = 'rgba(110,115,122,0.55)'; c.lineWidth = 5;
        c.beginPath(); c.roundRect(wcx - wrx, wcy - wry, wrx * 2, wry * 2, wrx * 0.72); c.stroke();
        c.restore();
      }

      // Leading edge crimson installation laser line
      c.strokeStyle = CRIMSON_HI; c.lineWidth = 3.2;
      c.beginPath(); c.moveTo(curBL[0], curBL[1]); c.lineTo(curBR[0], curBR[1]); c.stroke();

      // Subtle architectural label pinned inside the descending sidewall
      if (wallK > 0.30) {
        const lx = (tl[0] + tr[0]) * 0.5, ly = Math.min(curBL[1] - 32, (tl[1] + bl[1]) * 0.5);
        c.globalAlpha = fade * seg(wallK, 0.30, 0.55);
        text(c, null, 'INTERIOR CABIN WALL', lx, ly - 10, '700 23px PM', INK, { align: 'center' });
        text(c, null, 'SCHEMATIC OVERLAY · SEPT 19', lx, ly + 16, '500 15px PM', 'rgba(21,23,26,0.82)', { align: 'center' });
      }
      c.restore();
    }

    // Photograph Space Header & Sealed-Out-Of-Sight Reading Plate (top-right, clear of Row 26 opening & subtitles)
    const ca = eo(seg(t, HIT.enterCabin + 0.15, HIT.enterCabin + 0.55));
    if (ca > 0) {
      const cx = 1236, cy = 84;
      c.save(); c.globalAlpha = fade * ca;
      plate(c, cx, cy, 628, 224, 1.0, true);
      text(c, 'cab-h', 'Row 26 · Cabin Sidewall', cx + 26, cy + 54, '600 40px SS', PAPER);
      text(c, 'cab-1', '4 EMPTY BOLT HOLES · NEVER LOCATED', cx + 26, cy + 96, '700 20px PM', CRIMSON_HI);
      text(c, 'cab-2', 'Sidewall seals 4 empty bolt holes', cx + 26, cy + 144, '500 24px PS', PAPER);
      text(c, 'cab-3', 'NTSB AIR-25-04 · FIGURE 1 & §1.11.2.1.3', cx + 26, cy + 190, '400 16px PM', PAPER_DIM, { pass: true });
      c.restore();
    }
    c.restore();
  }

  // Dive 7 (Beat 12): Second Blind Spot — Cockpit Voice Recorder Overwritten (p124)
  if (st.dive && st.dive.id === 'D7' && t > HIT.dive7 + 0.35) {
    const fade = 1 - seg(t, HIT.rise7, HIT.rise7 + 0.4);
    c.save(); c.globalAlpha = fade;
    underlineInt(c, IT.p124, BOX.p124.cvrOverwritten, eio(seg(t, HIT.cvrLit, HIT.cvrLit + 1.1)), st, 3.4);
    c.restore();
  }
  const d7CardA = eo(seg(t, HIT.cvrLit + 0.30, HIT.cvrLit + 0.70)) * (1 - seg(t, HIT.lift7 + 0.25, HIT.lift7 + 0.55));
  if (d7CardA > 0) {
    const cx = 1246, cy = 126;
    const pulse = seg(t, HIT.blindSpot2, HIT.blindSpot2 + 0.30);
    c.save(); c.globalAlpha = d7CardA;
    plate(c, cx, cy, 610, 198, 1.08, true);
    if (pulse > 0) {
      c.fillStyle = CRIMSON_HI;
      c.fillRect(cx, cy, 6, 198);
    }
    text(c, 'd7-a', 'SECOND BLIND SPOT · COCKPIT', cx + 24, cy + 42, '700 20px PM', CRIMSON_HI);
    text(c, 'd7-b', '2-Hour CVR Overwritten', cx + 24, cy + 100, '600 38px SS', PAPER);
    text(c, 'd7-c', '2-hour audio overwritten after landing', cx + 24, cy + 142, '400 21px PS', PAPER_DIM);
    text(c, 'd7-d', 'NTSB AIR-25-04 · §2.6.3.1 · p.110', cx + 24, cy + 178, '400 16px PM', PAPER_DIM, { pass: true });
    c.restore();
  }

  // ==================== 4. FULL-TABLE EVIDENCE INDEX & CLEAN END CARD (Beat 13) ====================
  if (t > HIT.index - 0.1) indexPanel(c, t, st);
  if (t > HIT.endCard - 0.1) endCard(c, t);
  sourceTag(c, t);
  subtitles(c, t);
}

const INDEX_ROWS = [
  ['01', 'Spirit Fuselage Arrival',  'AUG 31, 2023', '§1.11.2',     IT.p055,        false],
  ['02', '5 Damaged Rivets (NCR)',   'SEPT 1–18',    '§1.11.2.1.2', IT.p060,        false],
  ['03', 'Left MED Plug Opened',     'SEPT 18',      'FIG. 6',      IT.p031,        false],
  ['04', 'CMES Removal Record',      'NONE CREATED', '§1.11.2.1.1', IT.p060,        true ],
  ['05', 'Closed With 0 of 4 Bolts', 'SEPT 19',      'FIG. 13/17',  IT.plate_holes, true ],
  ['06', 'Sidewall Sealed Holes',    'FLOW DAY 10',  'FIG. 1',      IT.plate_cabin, false],
  ['07', '2-Hour CVR Overwritten',   'BLIND SPOT 2', '§2.6.3.1',    IT.p124,        true ],
];

function indexPanel(c, t, st) {
  const x0 = 1236, y0 = 76, rw = 620, rh = 92;
  const pa = eo(seg(t, HIT.index, HIT.index + 0.45));
  c.save(); c.globalAlpha = pa;
  const arrived = INDEX_ROWS.reduce((acc, r, i) => acc + eio(seg(t, HIT.index + 0.15 + i * 0.11, HIT.index + 0.55 + i * 0.11)), 0);
  plate(c, x0 - 24, y0 - 22, rw + 48, 78 + arrived * rh + 16 * Math.min(1, arrived), 1.12, true);
  text(c, 'ix-h', 'Renton Evidence Index', x0, y0 + 22, '600 30px SS', PAPER);
  text(c, 'ix-h2', 'NTSB AIR-25-04 · 7', x0 + rw, y0 + 20, '700 17px PM', CRIMSON_HI, { align: 'right' });
  c.restore();

  INDEX_ROWS.forEach((r, i) => {
    const t0 = HIT.index + 0.15 + i * 0.11;
    const k = eio(seg(t, t0, t0 + 0.42));
    if (k <= 0) return;
    const from = w2s(r[4].c, st.cam), to = [x0, y0 + 68 + i * rh];
    const p = lerp2(from, to, k);
    c.save(); c.globalAlpha = Math.min(1, k * 2);
    c.strokeStyle = 'rgba(248,248,245,0.16)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(x0, to[1] - 22); c.lineTo(x0 + rw, to[1] - 22); c.stroke();
    const done = k >= 1;
    text(c, done ? `ix${i}a` : null, r[0], p[0], p[1] + 12, '700 20px PM', CRIMSON_HI, { pass: true });
    text(c, done ? `ix${i}b` : null, r[1], p[0] + 42, p[1] + 12, '500 22px PS', PAPER, { pass: true });
    text(c, done ? `ix${i}c` : null, r[2], p[0] + rw, p[1] + 12, '700 18px PM', r[5] ? CRIMSON_HI : PAPER_DIM, { align: 'right', pass: true });
    text(c, done ? `ix${i}d` : null, r[3], p[0] + 42, p[1] + 42, '400 16px PM', 'rgba(232,233,230,0.52)', { pass: true });
    c.restore();
  });
}

function endCard(c, t) {
  const k = eo(seg(t, HIT.endCard, HIT.endCard + 0.55));
  if (k <= 0) return;
  const x = 84, y = 800;
  c.save(); c.globalAlpha = k;
  wipe(c, x - 28, y - 88, 840, 250, k);
  plate(c, x - 26, y - 82, 808, 234, 1.12, true);
  text(c, 'end-a', 'The Missing Record', x + 4, y - 10, '600 58px SS', PAPER);
  c.fillStyle = CRIMSON; c.fillRect(x + 4, y + 14, 738, 2);
  text(c, 'end-b', 'BOEING RENTON ASSEMBLY LINE · SEPT 18–19, 2023', x + 4, y + 54, '500 20px PM', CRIMSON_HI);
  text(c, 'end-c', 'Alaska Flight 1282 · Boeing 737-9 (N704AL)', x + 4, y + 92, '400 22px PS', PAPER);
  text(c, 'end-d', 'Primary Source: NTSB Aviation Investigation Report AIR-25-04 (Public Domain)', x + 4, y + 126, '400 16px PM', PAPER_DIM, { pass: true });
  c.restore();
}

// ---------------- shader uniforms & active paper highlight dispatch ----------------
const sweep = (t, t0, dur = 0.9) => eio(seg(t, t0, t0 + dur));

function setU(st, t) {
  const cam = st.cam;
  gl.uniform2f(U('uCam'), ...cam.c);
  gl.uniform1f(U('uZ'), cam.z);
  gl.uniform1f(U('uRot'), cam.th);
  gl.uniform1f(U('uT'), t);

  // Backlit light table: illuminated cleanly at start, gently dims at lightOff (83.125 s)
  const light = 1.0 - 0.80 * ss(seg(t, HIT.lightOff, HIT.lightOff + 0.55));
  gl.uniform1f(U('uLight'), light);

  gl.uniform2f(U('uLensC'), ...st.ls);
  gl.uniform1f(U('uLensR'), st.R);
  gl.uniform1f(U('uLensOn'), st.on);
  gl.uniform1f(U('uLensA'), st.A);
  gl.uniform1f(U('uLift'), st.lift);
  gl.uniform2f(U('uIntC'), ...st.ic);
  gl.uniform1f(U('uS'), st.S);
  gl.uniform1f(U('uK'), st.k);
  gl.uniform1f(U('uDevH'), st.devH);
  gl.uniform1f(U('uDevC'), st.devC);
  gl.uniform1f(U('uEnter'), st.enter);
  gl.uniform1f(U('uDz'), st.dz);
  gl.uniform1f(U('uMode'), st.mode);
  gl.uniform2f(U('uSh'), ...st.sh);

  // Dispatch active backlit paper line-lighting (at most one active sheet at a time)
  let litPage = -1, pDim = 0;
  let bA = [0, 0, 0, 0], bB = [0, 0, 0, 0], bC = [0, 0, 0, 0];
  let pA = 0, pB = 0, pC = 0;

  if (t >= HIT.spiritLine - 0.2 && t < HIT.flowTrack + 0.6) {
    litPage = 1; // p055
    bA = BOX.p055.spiritArrive; pA = sweep(t, HIT.spiritLine, 0.9);
    pDim = 0.65 * seg(t, HIT.spiritLine - 0.2, HIT.spiritLine + 0.3) * (1 - seg(t, HIT.flowTrack, HIT.flowTrack + 0.5));
  } else if (t >= HIT.dive1 + 0.2 && t < HIT.lift1 + 0.2) {
    litPage = 3; // p060 lower (Damaged Rivets)
    bA = BOX.p060.damagedRivets; pA = sweep(t, HIT.rivetsLit, 0.9);
    pDim = 0.80 * ss(seg(t, HIT.dive1 + 0.3, HIT.dive1 + 0.8)) * (1 - ss(seg(t, HIT.rise1, HIT.lift1)));
  } else if (t >= HIT.dive3 + 0.2 && t < HIT.lift3 + 0.2) {
    litPage = 5; // p059 BPI Mandatory Removal Record & QA signoff
    bA = BOX.p059.reqRecord;  pA = sweep(t, HIT.bpiRule, 0.9);
    bB = BOX.p059.cmesBullet; pB = sweep(t, HIT.bpiCmes, 0.9);
    bC = BOX.p059.qaSignoff;  pC = sweep(t, HIT.bpiQA,   0.9);
    pDim = 0.82 * ss(seg(t, HIT.dive3 + 0.3, HIT.dive3 + 0.8)) * (1 - ss(seg(t, HIT.rise3, HIT.lift3)));
  } else if (t >= HIT.dive4 + 0.1 && t < HIT.lift4 + 0.2) {
    litPage = 3; // p060 top ("No removal record... identified in CMES")
    bA = BOX.p060.noRecordLine1; pA = sweep(t, HIT.noRecLit, 0.85);
    bB = BOX.p060.noRecordLine2; pB = sweep(t, HIT.noRecLit + 0.35, 0.85);
    pDim = 0.85 * ss(seg(t, HIT.dive4 + 0.2, HIT.dive4 + 0.7)) * (1 - ss(seg(t, HIT.rise4, HIT.lift4)));
  } else if (t >= HIT.execLit - 0.2 && t < HIT.compOut + 0.2) {
    litPage = 7; // p011 Exec Summary Zero QA
    bA = BOX.p011.closedZeroQA; pA = sweep(t, HIT.execLit, 0.9);
    pDim = 0.72 * seg(t, HIT.execLit - 0.2, HIT.execLit + 0.3) * (1 - seg(t, HIT.compOut - 0.3, HIT.compOut));
  } else if (t >= HIT.sidewallLit - 0.2 && t < HIT.drop6 + 0.2) {
    litPage = 8; // p066 Interior Sidewalls IP
    bA = BOX.p066.sidewallDone; pA = sweep(t, HIT.sidewallLit, 0.85);
    pDim = 0.65 * seg(t, HIT.sidewallLit - 0.2, HIT.sidewallLit + 0.25) * (1 - seg(t, HIT.drop6 - 0.2, HIT.drop6 + 0.1));
  } else if (t >= HIT.dive7 + 0.2 && t < HIT.lift7 + 0.2) {
    litPage = 9; // p124 §2.6.3.1 CVR Overwritten
    bA = BOX.p124.cvrHead;        pA = sweep(t, HIT.dive7 + 0.3, 0.7);
    bB = BOX.p124.cvrOverwritten; pB = sweep(t, HIT.cvrLit, 1.0);
    pDim = 0.85 * ss(seg(t, HIT.dive7 + 0.25, HIT.dive7 + 0.75)) * (1 - ss(seg(t, HIT.rise7, HIT.lift7)));
  }

  gl.uniform1f(U('uLitPage'), litPage);
  gl.uniform1f(U('uPaperDim'), pDim);
  gl.uniform4f(U('uLitA'), ...bA);
  gl.uniform4f(U('uLitB'), ...bB);
  gl.uniform4f(U('uLitC'), ...bC);
  gl.uniform3f(U('uLitP'), pA, pB, pC);

  // Dim backdrop cleanly during Two-Records Comparison (Beat 9)
  const sceneDim = 0.42 * ss(seg(t, HIT.compare - 0.15, HIT.compare + 0.35)) * (1 - ss(seg(t, HIT.compOut + 0.20, HIT.compOut + 0.55)));
  gl.uniform1f(U('uSceneDim'), sceneDim);
}

// ---------------- sound/foley event export contract ----------------
function buildEvents() {
  const ev = [
    { t: HIT.rewindStart, type: 'rewind',      dur: 2.2 },
    { t: HIT.spiritLine,  type: 'paperLit',    pan: -0.2 },
    { t: HIT.flowTrack,   type: 'flowTrack',   pan: 0.1 },
    { t: HIT.drop1,       type: 'loupeDrop',   pan: -0.1 },
    { t: HIT.dive1,       type: 'loupeDive',   dur: 0.9 },
    { t: HIT.rivetsLit,   type: 'paperLit',    pan: 0.15 },
    { t: HIT.rivetsCard,  type: 'cardTick',    pan: 0.3 },
    { t: HIT.lift1,       type: 'loupeLift',   pan: -0.1 },
    { t: HIT.drop2,       type: 'loupeDrop',   pan: 0.05 },
    { t: HIT.dive2,       type: 'loupeDive',   dur: 0.9 },
    { t: HIT.boltPins + 0.00, type: 'boltPin', pan: -0.25 },
    { t: HIT.boltPins + 0.18, type: 'boltPin', pan:  0.25 },
    { t: HIT.boltPins + 0.36, type: 'boltPin', pan: -0.20 },
    { t: HIT.boltPins + 0.54, type: 'boltPin', pan:  0.20 },
    { t: HIT.openCard,    type: 'cardTick',    pan: 0.3 },
    { t: HIT.lift2,       type: 'loupeLift',   pan: 0.1 },
    { t: HIT.drop3,       type: 'loupeDrop',   pan: 0.15 },
    { t: HIT.dive3,       type: 'loupeDive',   dur: 0.9 },
    { t: HIT.bpiRule,     type: 'paperLit',    pan: 0.0 },
    { t: HIT.bpiCmes,     type: 'paperLit',    pan: 0.1 },
    { t: HIT.bpiQA,       type: 'paperLit',    pan: 0.15 },
    { t: HIT.interlock,   type: 'cardTick',    pan: 0.3 },
    { t: HIT.lift3,       type: 'loupeLift',   pan: -0.15 },
    { t: HIT.drop4,       type: 'loupeDrop',   pan: -0.1 },
    { t: HIT.dive4,       type: 'loupeDive',   dur: 0.8 },
    { t: HIT.noRecLit,    type: 'paperLit',    pan: 0.0 },
    { t: HIT.redStamp,    type: 'redStamp',    pan: 0.0 },
    { t: HIT.lift4,       type: 'loupeLift',   pan: 0.0 },
    { t: HIT.fig17Sweep,  type: 'paperGlide',  pan: -0.2 },
    { t: HIT.drop5,       type: 'loupeDrop',   pan: 0.0 },
    { t: HIT.develop1,    type: 'develop',     dur: 0.85 },
    { t: HIT.dive5,       type: 'loupeDive',   dur: 0.9 },
    { t: HIT.dive5 + 0.6, type: 'glassPing',   pan: 0.25 },
    { t: HIT.lift5,       type: 'loupeLift',   pan: 0.1 },
    { t: HIT.execLit,     type: 'paperLit',    pan: 0.0 },
    { t: HIT.compare,     type: 'plateSettle', pan: 0.0 },
    { t: HIT.strikeQA,    type: 'penStrike',   pan: 0.25 },
    { t: HIT.sidewallLit, type: 'paperLit',    pan: 0.15 },
    { t: HIT.drop6,       type: 'loupeDrop',   pan: 0.1 },
    { t: HIT.develop2,    type: 'develop',     dur: 0.85 },
    { t: HIT.dive6,       type: 'riserCut',    dur: HIT.enterCabin - HIT.dive6 },
    { t: HIT.enterCabin,  type: 'cabinEnter',  pan: 0.0 },
    { t: HIT.wallClose,   type: 'wallSlide',   dur: HIT.wallSealed - HIT.wallClose },
    { t: HIT.wallSealed,  type: 'wallLatch',   pan: 0.0 },
    { t: HIT.lift6,       type: 'loupeLift',   pan: 0.1 },
    { t: HIT.drop7,       type: 'loupeDrop',   pan: 0.2 },
    { t: HIT.dive7,       type: 'loupeDive',   dur: 0.8 },
    { t: HIT.cvrLit,      type: 'paperLit',    pan: 0.15 },
    { t: HIT.blindSpot2,  type: 'blindStamp',  pan: 0.25 },
    { t: HIT.lift7,       type: 'loupeLift',   pan: 0.0 },
    { t: HIT.lightOff,    type: 'lightOff',    pan: 0.0 },
  ];
  for (let i = 0; i < INDEX_ROWS.length; i++) {
    ev.push({ t: +(HIT.index + 0.15 + i * 0.11 + 0.42).toFixed(3), type: 'indexTick', pan: 0.32 });
  }
  return ev.sort((a, b) => a.t - b.t);
}

// ---------------- page contract ----------------
window.DUR = DUR;
window.EV = [];
window.render = t => {
  const st = shot(t);
  gl.viewport(0, 0, W, H);
  setU(st, t);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  overlay(t, st);
  gl.finish();
};
window.TEXTS = t => { window.render(t); return TXT; };
window.SHOT = t => { const s = shot(t); return { ls: s.ls, R: s.R, S: s.S, ic: s.ic, z: s.cam.z, c: s.cam.c, on: s.on, A: s.A }; };

async function load() {
  for (const f of ['400 20px PM', '500 20px PM', '700 20px PM', '400 20px PS', '500 20px PS', '600 20px PS', '600 20px SS']) {
    await document.fonts.load(f);
  }
  BOX = await (await fetch('assets/tex/boxes.json')).json();
  buildTracks();
  window.EV = buildEvents();

  const files = [
    ['tP001',    'p001.jpg'],
    ['tP055',    'p055.jpg'],
    ['tP056',    'p056.jpg'],
    ['tP060',    'p060.jpg'],
    ['tP031',    'p031.jpg'],
    ['tP059',    'p059.jpg'],
    ['tP063',    'p063.jpg'],
    ['tP011',    'p011.jpg'],
    ['tP066',    'p066.jpg'],
    ['tP124',    'p124.jpg'],
    ['tHoles',   'plate_holes.png'],
    ['tPlug',    'plate_plug.png'],
    ['tCabin',   'plate_cabin.png'],
    ['tCabinBg', 'cabin_bg.jpg'],
    ['tCabinFg', 'cabin_fg.png'],
  ];
  const ims = await Promise.all(files.map(([, f]) => loadImg('assets/tex/' + f)));
  ims.forEach((im, i) => { tex(i, im); gl.uniform1i(U(files[i][0]), i); });

  const itemUniforms = [
    ['uP001', IT.p001], ['uP055', IT.p055], ['uP056', IT.p056], ['uP060', IT.p060],
    ['uP031', IT.p031], ['uP059', IT.p059], ['uP063', IT.p063], ['uP011', IT.p011],
    ['uP066', IT.p066], ['uP124', IT.p124], ['uHoles', IT.plate_holes],
    ['uPlug', IT.plate_plug], ['uCabin', IT.plate_cabin],
  ];
  for (const [u, it] of itemUniforms) gl.uniform4f(U(u), ...itU(it));

  try {
    let r = await fetch('cues.json');
    if (!r.ok) r = await fetch('out/cues.json');
    if (r.ok) CUES = await r.json();
  } catch {}
  window.SUBCHECK_CUES = CUES;
}

load().then(() => { window.render(0); window.READY = true; });
