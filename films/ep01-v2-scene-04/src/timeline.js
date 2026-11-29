// Bare-Pole Stability: S/Y Bayesian (ep01-v2-scene-04) — Single Timeline (75.00 s, 80 BPM, 4/4)
// 1 beat = 0.75 s, 1 bar = 3.00 s, 25 bars = 75.00 s exact.
// Picture, voice, score, foley, subtitles, and readcheck all read this file.
export const BPM = 80;
export const BEAT = 60 / BPM;   // 0.75 s
export const BAR = 4 * BEAT;    // 3.00 s
export const b = (bar, beat = 0) => +((bar - 1) * BAR + beat * BEAT).toFixed(4);

export const T = {
  start: 0.0,
  scaleReveal: b(3, 2),      // 7.50 s — pull back from 10 m cruiser to reveal 55.9 m Bayesian
  sil1Start: b(5, 2),        // 13.50 s — Silence 1 begins
  suck: b(5, 3),             // 14.25 s — air intake before explosion
  explode: b(6, 0),          // 15.00 s — EXPLODE HIT (all 6 layers lift along vertical axis)
  labelsIn: b(6, 3),         // 17.25 s — right-column engineering labels 01..06 cascade in
  sigFrame: b(8, 2),         // 22.50 s — signature poster frame (full stack + windage + 6 labels)
  windOn: b(8, 3),           // 23.25 s — bare-pole windage plane & pressure ticks illuminate
  labelsOut: b(10, 1.5),     // 28.125 s — stack labels fade cleanly before macro crane
  rigMacro: b(10, 2),        // 28.50 s — grazing macro up mast, furled boom, spreaders & rigging
  gapOpen: b(12, 2),         // 34.50 s — hull/mast lift extra height to open keel-trunk bay
  dive: b(13, 0),            // 36.00 s — dive into exploded hull-to-trunk gap
  trunkHold: b(14, 2),       // 40.50 s — steady macro inside trunk bay
  cbStart: b(15, 2),         // 43.50 s — centreboard begins sliding UP into hull trunk
  cbEnd: b(17, 0),           // 48.00 s — centreboard locks fully raised; CG ↑ / GZ ↓ complete
  pullOut: b(18, 2),         // 52.50 s — fast pull-back out of keel trunk
  collapse: b(18, 3),        // 53.25 s — bottom-first reassembly into Aug 18 SIB config
  dims: b(20, 2),            // 58.50 s — perspective dimension lines draw on closed hull & mast
  sil2Start: b(21, 3),       // 62.25 s — Silence 2 begins (room tone only)
  finalTurn: b(22, 1),       // 63.75 s — final revelation voiceover + ominous tower pullback
  card: 69.8,                // 69.80 s — closing documentation card (5.2 s hold)
  end: b(26, 0),             // 75.00 s exact
};
export const DUR = T.end;    // 75.0

// Vertical exploded-axis assemblies (bottom → top)
export const LAYERS = ['centreboard', 'trunk', 'hull', 'superstructure', 'mast', 'rigging'];

// Vertical offsets in metres during exploded state (clean readable studio gaps along Y)
export const OFF = {
  centreboard: -0.6,
  trunk: 4.4,
  hull: 10.6,
  superstructure: 17.8,
  mast: 25.4,
  rigging: 30.8,
};

// Top-first separation launch times (staggered ~0.22–0.28 s apart starting at 15.00 s)
export const UP = {
  rigging: 15.00,
  mast: 15.25,
  superstructure: 15.52,
  hull: 15.78,
  trunk: 16.04,
  centreboard: 16.28,
};

// Bottom-first reassembly launch times (starting at 53.25 s)
export const DOWN = {
  centreboard: 53.25,
  trunk: 53.45,
  hull: 53.75,
  superstructure: 54.08,
  mast: 54.42,
  rigging: 54.78,
};

export const UPDUR = 1.65;
export const DOWNDUR = 1.15;

// Extra gap opening above the hydraulic trunk when the camera dives inside the hull bay
export const GAP = {
  lift: 8.5,
  open: [34.5, 37.5],
  close: [52.6, 54.4],
  layers: ['hull', 'superstructure', 'mast', 'rigging'],
};

// Narration placements (en-US-BrianMultilingualNeural, -4%, exact durations in voice/dur.json)
// Split points (in seconds inside the WAV, taken from voice/words.json) produce crisp 1-line subtitles.
export const VO = [
  {
    id: 'v01',
    t: 0.75,
    subSplits: [
      { w0: 0, text: 'Most people assume that when a sailboat takes down its sails, the wind stops mattering.' },
    ],
  },
  {
    id: 'v02',
    t: 7.50,
    subSplits: [
      { w0: 0, text: 'On a ten-meter coastal cruiser, that is mostly true.' },
    ],
  },
  {
    id: 'v03',
    t: 16.50,
    subSplits: [
      { tRel: 0.00, text: 'On a 56-meter superyacht with a 72-meter aluminum tower,' },
      { tRel: 3.90, text: 'a massive boom, spreaders, and miles of standing rigging,' },
      { tRel: 7.80, text: 'the bare rig itself acts like a permanent, rigid sail you can never take down.' },
    ],
  },
  {
    id: 'v04',
    t: 40.50,
    subSplits: [
      { tRel: 0.00, text: 'On the night of August 18, Bayesian was anchored with her sails furled and her centerboard raised—' },
      { tRel: 5.85, text: 'a configuration that complied completely with her approved Stability Information Booklet.' },
    ],
  },
  {
    id: 'v05',
    t: 55.50,
    subSplits: [
      { w0: 0, text: 'Nobody on board had any reason to think that configuration was dangerous.' },
    ],
  },
  {
    id: 'v06',
    t: 63.75,
    subSplits: [
      { tRel: 0.00, text: 'Because, as investigators would later uncover,' },
      { tRel: 2.95, text: 'nobody had ever tested it for what was about to hit them.' },
    ],
  },
];

// On-screen engineering label windows [t0, t1] — generous durations to pass readcheck.mjs cleanly
export const LBL = {
  cruiser: [1.50, 7.20],
  scaleCmp: [8.60, 13.40],
  layers: { t0: 17.25, step: 0.24, t1: 28.00 },
  windage: [23.10, 28.00],
  rigMacro1: [29.20, 35.40],
  rigMacro2: [30.10, 35.40],
  cbLabel: [40.80, 48.40],
  cgLabel: [44.20, 52.10],
  sibTag: [56.25, 62.60],
  dimL: [58.50, 64.50],
  dimB: [59.25, 64.50],
  dimM: [60.00, 64.50],
};

// Camera keyframes (monotone cubic per component — zero overshoot, one continuous studio move).
// Mode 'o' (orbit): [t, 'o', azDeg, elDeg, distM, [tx, ty, tz], fovDeg, shiftXpx]
// Mode 'l' (look):  [t, 'l', [ex, ey, ez], [tx, ty, tz], fovDeg, shiftXpx]
// World coords in metres: +X = bow, Y = 0 is studio floor (WL = 11.3 m), +Z = starboard.
// 10 m coastal cruiser sits at (X = +44, Y_base = 1.5, Z = +12.5).
export const CAM = [
  // Act I · Shot 1: Grazing studio dolly around 10 m coastal cruiser — full mast inside frame (0–7.5 s)
  [0.0,  'o', -34, 14,  34, [44.0,  7.8, 12.5], 30,  60],
  [3.75, 'o', -14, 15,  36, [44.0,  8.1, 12.5], 30, 115],
  [7.50, 'o',  -8, 15,  48, [40.0, 10.5, 11.0], 29,  60],

  // Act I · Shot 2: Continuous pull-back revealing full 55.9 m / 72.25 m S/Y Bayesian beside cruiser (7.5–15.0 s)
  [10.5, 'o', -22, 13, 206, [12.0, 41.5,  4.0], 28,  55],
  [13.5, 'o', -32, 14, 224, [ 2.0, 44.0,  0.0], 28, 110],
  [15.0, 'o', -34, 14, 238, [ 1.0, 48.0,  0.0], 28, 175],

  // Act II · Shot 3: Exploded-axis vertical orbit — full 6-layer stack framed cleanly top-to-bottom (15.0–28.5 s)
  [17.5, 'o', -26, 14, 272, [ 2.0, 56.5,  0.0], 28, 225],
  [22.5, 'o',  -8, 15, 276, [ 2.5, 57.5,  0.0], 28, 230],   // Signature poster frame
  [26.0, 'o',   8, 15, 268, [ 3.0, 57.5,  0.0], 28, 220],
  [28.5, 'o',  16, 15, 215, [ 4.0, 54.0,  0.0], 28, 165],

  // Act II · Shot 4: Grazing macro crane up furled boom, mast & spreaders (subject shifted left for clean labels) (28.5–36.0 s)
  [30.2, 'l', [ 24.0, 38.0, 56.0], [ 0.0, 42.0,  0.0], 30, 310],
  [33.5, 'l', [ 22.0, 58.0, 50.0], [ 3.5, 58.0,  0.0], 30, 310],
  [35.8, 'l', [ 24.0, 46.0, 52.0], [ 4.5, 34.0,  0.0], 30, 140],

  // Act III · Shot 5 & 6: Dive into exploded hull/trunk gap → steady macro on centreboard sliding UP (36.0–52.5 s)
  [38.5, 'l', [ 24.0, 21.0, 38.0], [ 4.8, 13.5,  0.0], 32,  95],
  [40.5, 'l', [ 19.5, 13.2, 30.5], [ 5.5, 12.6,  0.0], 32, 165],
  [44.5, 'l', [ 18.0, 13.6, 29.8], [ 5.5, 13.1,  0.0], 32, 170],
  [48.5, 'l', [ 16.5, 14.2, 29.5], [ 5.5, 13.6,  0.0], 32, 170],
  [52.2, 'l', [ 16.2, 14.5, 30.5], [ 5.5, 13.8,  0.0], 32, 130],

  // Act III · Shot 7: Fast controlled pull-back + bottom-first reassembly (52.5–58.5 s)
  [55.2, 'o',  22, 19, 184, [ 2.0, 40.0,  0.0], 28,   0],
  [58.5, 'o',  26, 22, 202, [ 2.0, 42.0,  0.0], 28,   0],

  // Act IV · Shot 8: Perspective dimension lines on closed SIB-compliant vessel (58.5–65.25 s)
  [62.25,'o',  38, 19, 208, [ 2.0, 43.0,  0.0], 28,   0],
  [65.25,'o',  44, 15, 212, [ 2.0, 43.5,  0.0], 28, -90],

  // Act IV · Shot 9: Solemn low-angle tower drift + left-aligned documentation card (65.25–75.0 s)
  [70.0, 'o',  52, 12, 218, [ 2.0, 44.5,  0.0], 28, -265],
  [75.0, 'o',  60, 11, 224, [ 2.0, 45.0,  0.0], 28, -265],
];
