// Episode 3, Scene 4 — The Stop-Pad Paradox & 4 Missing Bolts (90.00 s, 96 BPM, 4/4)
// 1 beat = 0.625 s, 1 bar = 2.50 s, 36 bars = 90.00 s exact.
// Picture, voice, score, foley, subtitles, and readcheck all read this file.
export const BPM = 96;
export const BEAT = 60 / BPM;   // 0.625 s
export const BAR = 4 * BEAT;    // 2.50 s
export const b = (bar, beat = 0) => +((bar - 1) * BAR + beat * BEAT).toFixed(4);

export const T = {
  start: 0.0,
  hero: 0.0,                 // 0.00 s — closed assembly on the seamless, slow orbit
  title: 2.5,                // 2.50 s — title writes in (v01 starts 2.0)
  pressure: 9.0,             // 9.00 s — pressure arrows push the plug OUTWARD (v02 starts)
  padsStart: 10.5,           // 10.50 s — 12 stop pads light, one per 0.35 s (v02 "twelve" ~15.1)
  padsDone: 14.7,            // 14.70 s — all 12 pads lit
  strain: 26.0,              // 26.00 s — plug strains straight out, does not move (v03 starts)
  explode: 36.0,             // 36.00 s — plug lifts straight UP off the pads (v04 starts)
  gapIn: 40.0,               // 40.00 s — camera dives into the gap between plug and frame
  boltsIn: 50.0,             // 50.00 s — 4 bolts float in and seat (v05 starts)
  boltsSeated: 55.0,         // 55.00 s — bolts seated, clicks
  ratchet: 60.0,             // 60.00 s — bolts ghost OUT (missing); panel creeps up (v06 starts)
  ratchetEnd: 72.0,          // 72.00 s — counter hits 153; fittings clear the pads (v07 starts)
  blowOff: 72.0,             // 72.00 s — panel blows off fast
  card: 84.0,                // 84.00 s — end card (also the export cap)
  end: 90.0,
};

export const DUR = 90.0;

// camera: [t, mode, ...] — 'orbit' keys: [t, 'o', az°, el°, dist, target{x,y,h}, fov, shiftX]; 'look' keys: [t, 'l', eye{x,y,h}, target{x,y,h}, fov, shiftX]
// x, y in board millimetres (x = longitudinal, y = circumferential); h = height above the floor
export const CAM = [
  [0.0, 'o', -28, 26, 600, [0, 0, 10], 26, 170],
  [9.0, 'o', -18, 20, 560, [0, 0, 10], 26, 170],
  [26.0, 'o', -8, 18, 540, [0, 0, 10], 26, 170],
  [36.0, 'o', 8, 24, 500, [0, 0, 12], 26, 0],
  [40.0, 'l', [170, -60, 45], [0, -5, 32], 36, 0],
  [50.0, 'o', 15, 28, 460, [0, 0, 12], 26, 170],
  [60.0, 'o', 0, 20, 520, [0, 0, 10], 26, 0],
  [72.0, 'o', -12, 16, 560, [0, 0, 10], 26, 0],
  [84.0, 'o', 22, 26, 520, [0, 0, 10], 26, -230],
  [90.0, 'o', 32, 24, 500, [0, 0, 10], 26, -230],
];

export const VO = [
  {
    id: 'v01', t: 2.0,
    subSplits: [
      { text: 'Here is the physics that kept the plug in place for two months.' },
    ],
  },
  {
    id: 'v02', t: 9.0,
    subSplits: [
      { text: 'Because a plug door is slightly wider than the hole,' },
      { tRel: 2.86, text: 'cabin air pressure during flight actually pushes the panel outward' },
      { tRel: 5.58, text: 'against its twelve stop pads—clamping it tighter the higher the plane climbs.' },
    ],
  },
  {
    id: 'v03', t: 26.0,
    subSplits: [
      { text: 'It is physically impossible for cabin pressure alone to push the plug straight out.' },
    ],
  },
  {
    id: 'v04', t: 36.0,
    subSplits: [
      { text: 'There is only one way a door plug can leave the airplane:' },
      { tRel: 3.10, text: 'it has to slide straight upward first, lifting its stop fittings clear of the frame pads.' },
    ],
  },
  {
    id: 'v05', t: 50.0,
    subSplits: [
      { text: 'That is the sole job of four small retention bolts—' },
      { tRel: 2.98, text: 'two upper guide-track bolts and two lower arrestor bolts.' },
    ],
  },
  {
    id: 'v06', t: 60.0,
    subSplits: [
      { text: 'Without those four bolts, every takeoff, landing, vibration,' },
      { tRel: 3.38, text: 'and pressurization cycle allowed the panel to ratchet upward—' },
      { tRel: 6.86, text: 'millimeter by millimeter—across 153 flights.' },
    ],
  },
  {
    id: 'v07', t: 72.0,
    subSplits: [
      { text: 'On Flight 154, climbing through 14,830 feet, the stop fittings finally cleared the pads,' },
      { tRel: 6.72, text: 'and thousands of pounds of cabin air pressure blew the panel clean off the airplane.' },
    ],
  },
];
