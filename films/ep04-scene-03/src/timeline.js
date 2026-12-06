// Episode 4, Scene 3: "Five Layers, Five Cycles"
// Single source of truth for timeline, beats, narration, subtitles, labels, dimensions, camera keys, and audio events.
// 96 BPM, 4/4: 1 beat = 0.625 s exact, 1 bar = 2.500 s exact, 34 bars = 85.000 s (2,040 frames @ 24 fps).

export const FPS = 24;
export const BPM = 96;
export const BEAT = 60 / BPM;       // 0.625 s
export const BAR = 4 * BEAT;        // 2.500 s
export const DUR = 85.0;
export const b = (bar, beat = 0) => +((bar - 1) * BAR + beat * BEAT).toFixed(4);

// Verified measured speech durations from voice/wav/dur.json (en-US-BrianMultilingualNeural, -5% rate)
export const VO = [
  { id: 'v01', t: 0.625,  dur: 7.782, text: "Conventional deep-sea submersibles use machined titanium spheres because metal handles compression evenly from every direction." },
  { id: 'v02', t: 12.500, dur: 4.550, text: "To carry five people inside an 8.1-foot cylindrical cabin," },
  { id: 'v03', t: 18.750, dur: 4.620, text: "OceanGate bonded a five-inch carbon-fiber tube to titanium end domes." },
  { id: 'v04', t: 28.750, dur: 5.254, text: "Carbon fiber is extraordinary in tension—pulling outward on an airliner." },
  { id: 'v05', t: 37.500, dur: 4.585, text: "Deep underwater, 4,800 psi squeezes inward." },
  { id: 'v06', t: 44.375, dur: 3.764, text: "Worse, Titan's cylinder wasn't cured in one pass—" },
  { id: 'v07', t: 49.375, dur: 4.620, text: "it was built in five co-bonded layers cured sequentially in an autoclave." },
  { id: 'v08', t: 58.750, dur: 4.695, text: "That forced innermost Layer 1 through five separate heating and cooling cycles," },
  { id: 'v09', t: 65.625, dur: 3.145, text: "locking in thermal stress OceanGate never tested." },
  { id: 'v10', t: 73.125, dur: 4.720, text: "And when investigators sliced into the original manufacturing cutoffs," },
  { id: 'v11', t: 79.375, dur: 2.804, text: "they found what was hiding between those seams." },
];

function splitSub(s) {
  if (s.length <= 62) return [s];
  const mid = Math.floor(s.length / 2);
  let best = -1, bestD = 999;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === ' ') {
      const d = Math.abs(i - mid);
      const bonus = /[,:—]/.test(s[i - 1] || '') ? -8 : 0;
      if (d + bonus < bestD) { bestD = d + bonus; best = i; }
    }
  }
  if (best < 0) return [s];
  return [s.slice(0, best), s.slice(best + 1)];
}

// Synchronized single-language English subtitles: >= max(1.8 s, speech + 0.6 s), zero overlaps
export const SUBS = VO.map((v, i) => {
  const next = VO[i + 1];
  const t0 = +(Math.max(0, v.t - 0.08)).toFixed(3);
  const needEnd = Math.max(t0 + 1.85, v.t + v.dur + 0.62);
  const hardLimit = next ? +(next.t - 0.08).toFixed(3) : 84.45;
  const t1 = +(Math.min(needEnd, hardLimit)).toFixed(3);
  return { id: v.id, t0, t1, text: v.text, lines: splitSub(v.text) };
});

// Key physics, disassembly & autoclave timestamps (seconds)
export const T = {
  // Beat 1 & 2: Machined Titanium Sphere (0.00 -> 13.75 s)
  start:          0.000,
  sphOpen:        2.200,  // Hemispheres separate briefly to expose thick machined titanium wall
  sphClose:       5.000,  // Hemispheres clamp shut
  sphVectorsOn:   5.800,  // 24 symmetric inward radial vectors engage
  sphExit:       11.400,  // Sphere glides smoothly off -X; Titan enters from +X

  // Beat 3: Titan 8.1-ft Cylindrical Cabin & 5 Crew (13.75 -> 21.25 s)
  titanIn:       11.600,
  cabinCutOpen:  13.400,  // 120-deg front-upper cutaway lifts cleanly revealing 5 seated crew
  cabinCutClose: 18.400,  // Cutaway reseats before full hull explosion

  // Beat 4: Exploded-Axis Disassembly #1 — Tube + Ti Rings + Domes (21.25 -> 28.75 s)
  exp1Start:     20.000,  // Fwd dome, fwd Ti ring, 5-in carbon tube, aft Ti ring, aft dome separate
  exp1Close:     27.300,  // Titan exits -X while airliner barrel enters +X

  // Beat 5: Airliner Outward Tension (28.75 -> 35.625 s)
  airIn:         27.600,
  airTensionOn:  30.400,  // 28 outward cyan vectors & hoop tension bands light up
  airExit:       35.200,

  // Near-Silence #1 (35.625 -> 37.500 s, gated silence)
  sil1A:         35.625,
  sil1B:         37.500,

  // Beat 6: 4,800 PSI Inward Compression Fatigue (37.500 -> 44.375 s)
  compSlam:      37.500,  // 32 vermilion inward vectors slam in around Titan's 5-in tube
  compEnd:       44.100,

  // Beat 7: Exploded-Axis Disassembly #2 — 5 Co-Bonded Layers Telescope (44.375 -> 51.875 s)
  teleOpen:      44.375,  // 5 layers fan coaxially along X (L1 innermost -> L5 outermost)
  teleClose:     51.600,  // L2-L5 slide off +X, L1 stays centered inside autoclave rings

  // Beat 8 & 9: 5 Sequential Autoclave Cure Cycles (51.875 -> 64.20 s)
  autoIn:        51.500,  // Autoclave chamber rings frame cylinder
  cycles: [
    { n: 1, layup: 51.80, heatA: 52.15, heatB: 53.30, coolB: 54.15 },
    { n: 2, layup: 54.35, heatA: 54.85, heatB: 55.90, coolB: 56.65 },
    { n: 3, layup: 56.85, heatA: 57.35, heatB: 58.35, coolB: 59.05 },
    { n: 4, layup: 59.25, heatA: 59.75, heatB: 60.75, coolB: 61.45 },
    { n: 5, layup: 61.65, heatA: 62.15, heatB: 63.30, coolB: 64.10 },
  ],

  // Beat 9b & 10: Layer 1 Radial Cutaway + Residual Thermal Stress Macro (64.20 -> 71.875 s)
  l1CutOpen:     64.250,  // Outer L2..L5 cutaway arcs peel outward exposing stressed Layer 1
  autoOut:       64.250,  // Autoclave rings retract cleanly out of frame for unobstructed macro

  // Near-Silence #2 (71.875 -> 73.125 s, exact 2 beats gated silence)
  sil2A:         71.875,
  sil2B:         73.125,

  // Beat 11: Slicing Into Original Manufacturing Cutoffs (73.125 -> 79.375 s)
  sawSlice:      73.125,  // Diamond-saw plane slices 120-deg 5-layer cutoff from cylinder end
  cutoffTurn:    75.200,  // Main hull exits aft; cutoff rotates upright in foreground studio focus

  // Beat 12: Between Those Seams — Radial Peel Finale (79.375 -> 85.000 s)
  seamPeel:      79.375,  // 5 curved cutoff layers peel radially apart exposing 4 seam anomaly plates
  endPlate:      80.300,  // Left-side austere diagnostic plate enters
  end:           85.000,
};

// Anchored 3D label & dimension windows (every window satisfies readcheck: chars/15 + 1.5 s)
export const LBL = {
  sphWall:    [1.85,  5.95],
  sphIso:     [6.25,  11.25],
  cabinCrew:  [13.80, 18.40],
  dimLen:     [14.20, 18.40],
  expLayers:  { t0: 21.50, step: 0.22, t1: 27.15 },
  dimWall1:   [22.30, 27.15],
  airTens:    [30.50, 35.30],
  compLoad:   [37.90, 43.90],
  teleLayers: { t0: 45.40, step: 0.20, t1: 51.30 },
  autoHud:    [52.10, 64.20],
  l1Stress:   [64.70, 71.25],
  dimWall2:   [66.20, 71.25],
  cutoffSpec: [75.30, 79.55],
  seamVoid:   [80.00, 84.95],
  endPlate:   [80.05, 84.95],
};

// Monotone cubic camera keyframes:
// 'o' orbit: [t, 'o', azDeg, elDeg, dist, [tx, ty, tz], fov, shiftX]
// 'l' look:  [t, 'l', [ex, ey, ez], [tx, ty, tz], fov, shiftX]
export const CAM = [
  // Beat 1: Machined Titanium Sphere studio sweep & hemisphere inspection
  [0.00,   'o', -36, 18, 345, [0, 0, 0], 28, 0],
  [3.40,   'o', -14, 20, 338, [0, 0, 0], 28, 0],
  [5.40,   'o',   8, 18, 342, [0, 0, 0], 28, 0],
  // Beat 2: Isotropic 24-vector compression orbit
  [8.80,   'o',  28, 20, 385, [0, 0, 0], 28, 0],
  [11.40,  'o',  38, 18, 395, [0, 0, 0], 28, 0],
  // Beat 3: Titan 8.1-ft cabin + 5 seated figures cutaway dolly
  [13.75,  'l', [145, 110, 420], [0, 6, 0], 28, 0],
  [16.80,  'l', [92, 98, 395],  [0, 6, 0], 28, 0],
  [19.20,  'o',  14, 16, 480, [0, 0, 0], 28, 30],
  // Beat 4: Exploded-axis disassembly #1 (all 5 components framed cleanly on left; labels on right)
  [21.60,  'o',  18, 17, 680, [0, 0, 0], 28, 145],
  [26.80,  'o',  28, 19, 665, [0, 0, 0], 28, 145],
  // Beat 5: Airliner composite tension barrel
  [28.75,  'o', -24, 16, 485, [0, 0, 0], 28, 0],
  [32.50,  'o',  -6, 18, 475, [0, 0, 0], 28, 0],
  [35.20,  'o',  12, 16, 485, [0, 0, 0], 28, 0],
  // Near-Silence #1 -> Beat 6: 4,800 PSI compression slam & cyclic fatigue macro
  [37.50,  'o', -22, 19, 435, [0, 0, 0], 28, 0],
  [40.80,  'o',   8, 15, 425, [0, 0, 0], 28, 0],
  [43.80,  'o',  24, 17, 435, [0, 0, 0], 28, 0],
  // Beat 7: 5-Layer coaxial telescope disassembly (right-column labels shiftX = 160)
  [45.60,  'o',  22, 18, 705, [0, 0, 0], 28, 160],
  [51.10,  'o',  32, 16, 690, [5, 0, 0], 28, 160],
  // Beats 8 & 9: Autoclave sequential cure Cycles 1 -> 5 (shiftX = +225 keeps rig clear of right HUD)
  [52.60,  'o', -18, 17, 545, [18, 0, 0], 28, 225],
  [58.40,  'o',   4, 19, 535, [18, 0, 0], 28, 225],
  [63.90,  'o',  16, 17, 505, [10, 0, 0], 28, 180],
  // Beat 9b & 10: Dive inside cutaway bore onto Layer 1 residual thermal stress + 5 IN rim
  [65.40,  'l', [185, 92, 325], [22, 8, 0], 28, 0],
  [68.40,  'l', [175, 84, 305], [26, 8, 0], 28, 0],
  [71.60,  'l', [165, 76, 285], [38, 8, 0], 28, 0],
  // Near-Silence #2 -> Beat 11: Diamond-saw slice & manufacturing cutoff separation
  [73.125, 'l', [155, 58, 255], [75, 8, 0], 28, 0],
  [75.40,  'l', [140, 82, 325], [15, 8, 0], 28, 0],
  [78.60,  'o',  26, 20, 265, [0, 22, 0], 28, 0],
  // Beat 12: Radial peel finale (cutoff on right via shiftX = -215, cleanly above subtitles; diagnostic plate on left)
  [80.20,  'o',  34, 20, 260, [0, 22, 0], 28, -215],
  [85.00,  'o',  48, 18, 252, [0, 22, 0], 28, -215],
];

// Deterministic foley & score cue events for mix.py (window.EV)
export function buildEvents() {
  const ev = [];
  ev.push({ t: 0.15, type: 'sweep' });
  ev.push({ t: T.sphOpen, type: 'hemiOpen' });
  ev.push({ t: T.sphClose, type: 'hemiClamp' });
  ev.push({ t: T.sphVectorsOn, type: 'isoLock' });
  ev.push({ t: T.sphExit, type: 'swooshUp' });

  ev.push({ t: T.cabinCutOpen, type: 'cutOpen' });
  ev.push({ t: T.cabinCutClose, type: 'cutClose' });

  // Beat 4 exploded-axis disassembly (5 components)
  for (let i = 0; i < 5; i++) {
    ev.push({ t: +(T.exp1Start + i * 0.18).toFixed(3), type: 'expPart', n: i, pan: -0.5 + i * 0.25 });
  }
  for (let i = 0; i < 3; i++) {
    ev.push({ t: +(LBL.expLayers.t0 + i * LBL.expLayers.step).toFixed(3), type: 'label', id: 'exp' + i });
  }

  ev.push({ t: T.airIn, type: 'swooshUp' });
  ev.push({ t: T.airTensionOn, type: 'tensionOn' });

  // Near-Silence #1 rising pressure suck
  ev.push({ t: T.sil1A + 0.35, type: 'suck' });

  // Beat 6: 4,800 PSI slam + cyclic fatigue ticks
  ev.push({ t: T.compSlam, type: 'compSlam' });
  for (let k = 0; k < 6; k++) {
    ev.push({ t: +(T.compSlam + 0.8 + k * 0.92).toFixed(3), type: 'fatigueCreak', pan: (k % 2 ? 0.25 : -0.25) });
  }

  // Beat 7: 5-layer coaxial telescope wave + ascending glass pings
  for (let i = 0; i < 5; i++) {
    ev.push({ t: +(T.teleOpen + i * 0.16).toFixed(3), type: 'teleLayer', n: i, pan: -0.4 + i * 0.2 });
    ev.push({ t: +(LBL.teleLayers.t0 + i * LBL.teleLayers.step).toFixed(3), type: 'label', id: 'tele' + i });
  }

  // Beats 8 & 9: 5 sequential autoclave cure cycles
  for (const c of T.cycles) {
    ev.push({ t: c.layup, type: 'sleeveSlide', n: c.n });
    ev.push({ t: c.heatA, type: 'heatCycle', n: c.n, dur: +(c.heatB - c.heatA).toFixed(3) });
    ev.push({ t: c.heatB, type: 'coolVent', n: c.n, dur: +(c.coolB - c.heatB).toFixed(3) });
  }

  ev.push({ t: T.l1CutOpen, type: 'cutOpen' });
  ev.push({ t: T.autoOut, type: 'swooshDown' });

  // Near-Silence #2 laser/saw guide alignment
  ev.push({ t: T.sil2A + 0.15, type: 'sawAlign' });

  // Beat 11 & 12: Diamond-saw slice + radial cutoff seam peel
  ev.push({ t: T.sawSlice, type: 'sawSlice' });
  ev.push({ t: T.cutoffTurn, type: 'cutoffTurn' });
  ev.push({ t: T.seamPeel, type: 'seamPeel' });
  for (let i = 0; i < 5; i++) {
    ev.push({ t: +(T.seamPeel + i * 0.12).toFixed(3), type: 'peelTick', n: i, pan: -0.2 + i * 0.12 });
  }
  ev.push({ t: T.endPlate, type: 'endPlate' });

  // Perspective dimension pen hisses & non-column label ticks
  for (const [id, [t0]] of Object.entries(LBL).filter(([k]) => k !== 'expLayers' && k !== 'teleLayers' && k !== 'autoHud' && k !== 'endPlate')) {
    ev.push({ t: t0, type: id.startsWith('dim') ? 'dim' : 'label', id });
  }

  ev.sort((a, b) => a.t - b.t);
  return ev;
}
