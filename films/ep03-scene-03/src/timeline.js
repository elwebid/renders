// Episode 3, Scene 3 (REDO) — The Stop-Pad Paradox & 4 Missing Bolts (90.00 s, 96 BPM, 4/4)
// 1 beat = 0.625 s, 1 bar = 2.50 s, 36 bars = 90.00 s exact.
// Picture, voice, score, foley, subtitles, and readcheck all read this file.
// Redo of v1 Scene 4: new 9-line voiceover; plug moved from the crown to the
// SIDE at window-line height (THC -0.75, per redo Scene 1). Guide-track bolts
// are the UPPER pair (CUT.th1), arrestor the LOWER pair (CUT.th0).
export const BPM = 96;
export const BEAT = 60 / BPM;   // 0.625 s
export const BAR = 4 * BEAT;    // 2.50 s
export const b = (bar, beat = 0) => +((bar - 1) * BAR + beat * BEAT).toFixed(4);

export const T = {
  start: 0.0,
  hero: 0.0,                 // 0.00 s — two-shot: plug assembly left, active door right
  title: 2.5,                // 2.50 s — title writes in (v01 starts 2.0)
  doorOut: 12.0,             // 12.00 s — active door slides out (v02 starts)
  wider: 16.0,               // 16.00 s — plug wider than the hole (v03 starts)
  pressure: 21.0,            // 21.00 s — pressure arrows push the plug OUTWARD (v04 starts)
  padsStart: 22.5,           // 22.50 s — 12 stop pads light, one per 0.35 s
  padsDone: 26.35,           // 26.35 s — all 12 pads lit
  strain: 29.5,              // 29.50 s — plug strains straight out, does not move (v05 starts)
  explode: 34.0,             // 34.00 s — the only escape (v06 starts)
  boltsOut: 36.0,            // 36.00 s — 4 bolts lift out first
  slide: 37.6,               // 37.60 s — plug slides UP ("slide" spoken 37.64)
  lift: 38.6,                // 38.60 s — plug lifts off the pads
  gapIn: 40.5,               // 40.50 s — camera dives into the gap between plug and frame
  return: 46.0,              // 46.00 s — plug settles back
  boltsIn: 48.0,             // 48.00 s — 4 bolts float in and seat (v07 starts)
  boltsSeated: 53.0,         // 53.00 s — bolts seated, clicks
  ratchet: 57.0,             // 57.00 s — bolts ghost OUT (missing); panel creeps up (v08 starts)
  ratchetEnd: 69.0,          // 69.00 s — counter hits 153; fittings clear the pads
  blowOff: 69.0,             // 69.00 s — panel blows off fast
  q1: 72.0,                  // 72.00 s — end card question appears (v09 starts)
  card: 80.0,                // 80.00 s — end card chord + export cap (v09 ends 77.03)
  end: 90.0,
};

export const DUR = 90.0;

// camera: [t, mode, ...] — 'orbit' keys: [t, 'o', az°, el°, dist, target{x,y,h}, fov, shiftX]; 'look' keys: [t, 'l', eye{x,y,h}, target{x,y,h}, fov, shiftX]
// x, y in board millimetres (x = longitudinal, y = circumferential); h = height above the floor
// Plug centre (side, THC -0.75): board (0, 128, -33). Door: world (230, 30, 100).
export const CAM = [
  [0.0, 'o', 0, 18, 700, [115, 114, 0], 26, 0],
  [12.0, 'o', -18, 20, 560, [0, 60, -20], 26, 170],
  [21.0, 'o', -8, 18, 540, [0, 60, -20], 26, 170],
  [29.5, 'o', 8, 24, 500, [0, 60, -20], 26, 0],
  [36.0, 'o', 8, 24, 500, [0, 60, -20], 26, 0],
  [40.5, 'l', [0, 298, 150], [0, 116, 12], 36, 0],   // dive: head-on along LIFT at 250 — target follows the lifted plug (its centre rides ~45 up at 41 s), so the plug sits centred with the gap in the lower third
  [48.0, 'o', 15, 28, 460, [0, 60, -20], 26, 170],
  [57.0, 'o', 0, 20, 520, [0, 60, -20], 26, 0],
  [69.0, 'o', -12, 16, 560, [0, 60, -20], 26, 0],
  [80.0, 'o', 22, 26, 520, [0, 60, -20], 26, -230],
  [90.0, 'o', 32, 24, 500, [0, 60, -20], 26, -230],
];

export const VO = [
  {
    id: 'v01', t: 2.0,
    subSplits: [
      { text: 'A mid-exit door plug fills an optional emergency exit' },
      { tRel: 3.32, text: "that lower-density airlines like Alaska don't use," },
      { tRel: 6.54, text: 'hidden behind a normal cabin wall at Row 26.' },
    ],
  },
  {
    id: 'v02', t: 12.0,
    subSplits: [
      { text: "And here is why it didn't blow out on Flight One." },
    ],
  },
  {
    id: 'v03', t: 16.0,
    subSplits: [
      { text: 'A plug door is slightly wider than the hole in the fuselage.' },
    ],
  },
  {
    id: 'v04', t: 21.0,
    subSplits: [
      { text: 'In flight, cabin air pressure slams it outward' },
      { tRel: 3.0, text: 'against twelve steel stop pads...' },
      { tRel: 5.48, text: 'locking it tighter the higher the plane climbs.' },
    ],
  },
  {
    id: 'v05', t: 29.5,
    subSplits: [
      { text: 'Cabin pressure alone can never push it straight out.' },
    ],
  },
  {
    id: 'v06', t: 34.0,
    subSplits: [
      { text: 'There is only one way a door plug can leave the airplane:' },
      { tRel: 3.08, text: 'it has to slide straight upward first,' },
      { tRel: 5.5, text: 'lifting its fittings clear of those twelve pads.' },
    ],
  },
  {
    id: 'v07', t: 48.0,
    subSplits: [
      { text: 'Stopping that upward slide is the only job of four small bolts—' },
      { tRel: 4.14, text: 'two upper guide-track bolts and two lower arrestor bolts.' },
    ],
  },
  {
    id: 'v08', t: 57.0,
    subSplits: [
      { text: 'With all four missing, every takeoff, landing, and pressurization cycle' },
      { tRel: 3.96, text: 'ratcheted the panel upward—fraction of a millimeter' },
      { tRel: 5.8, text: 'by fraction of a millimeter—for 153 flights...' },
      { tRel: 10.04, text: 'until Flight 154 cleared the lip.' },
    ],
  },
  {
    id: 'v09', t: 72.0,
    subSplits: [
      { text: 'Which raises an even bigger question:' },
      { tRel: 3.06, text: 'how do four bolts vanish inside a Boeing factory?' },
    ],
  },
];
