// Episode 3, Scene 9 — The 2026 Hardware Fix (75.00 s, 96 BPM, 4/4)
// 1 beat = 0.625 s, 1 bar = 2.50 s, 30 bars = 75.00 s exact.
// Picture, voice, score, foley, subtitles, and readcheck all read this file.
// The voiceover says "eight" (not the brief's "nine") — the report's §4.1
// addresses 8 recommendations to Boeing (A-25-26…33) and 11 to the FAA
// (A-25-15…25). See FACTS.md.
export const BPM = 96;
export const BEAT = 60 / BPM;   // 0.625 s
export const BAR = 4 * BEAT;    // 2.50 s
export const b = (bar, beat = 0) => +((bar - 1) * BAR + beat * BEAT).toFixed(4);

export const T = {
  start: 0.0,
  title: 2.0,                // 2.00 s — title writes in (v01 starts 2.0)
  count: 10.0,               // 10.00 s — 19 dots land, one per 0.35 s (v02 starts)
  dotsStart: 11.0,           // 11.00 s — first dot; 19th lands 17.30 s
  creep: 18.0,               // 18.00 s — the old plug ratchets upward, bolts missing
  creepEnd: 26.0,            // 26.00 s — plug has crept 60 mm up off its pads
  redesign: 24.0,            // 24.00 s — the two secondary devices dye in (v03 starts 22.0)
  reset: 28.0,               // 28.00 s — plug slides back down and seats
  test: 32.0,                // 32.00 s — the test: bolts omitted, pressure applied (v04 starts)
  contact: 44.0,             // 44.00 s — the tab meets the catch lip; slow motion
  slowEnd: 50.0,             // 50.00 s — the plug stops dead; pressure fades
  visible: 54.0,             // 54.00 s — the visible check: plug shown proud (v05 starts 52.0)
  seat: 62.0,                // 62.00 s — the plug seats fully with a click
  rollout: 64.0,             // 64.00 s — fleet-wide rollout 2026
  card: 68.0,                // 68.00 s — end card (also the export cap)
  end: 75.0,
};

export const DUR = 75.0;

// camera: [t, mode, ...] — 'orbit' keys: [t, 'o', az°, el°, dist, target{x,y,h}, fov, shiftX]; 'look' keys: [t, 'l', eye{x,y,h}, target{x,y,h}, fov, shiftX]
// x, y in board millimetres (x = longitudinal, y = circumferential); h = height above the floor
export const CAM = [
  [0.0, 'o', -28, 35, 300, [0, 0, 10], 26, 170],
  [2.0, 'o', -28, 35, 900, [0, 0, 10], 26, 170],
  [10.0, 'o', -18, 32, 800, [0, 0, 10], 26, 170],
  [18.0, 'o', -20, 48, 320, [0, 0, 10], 26, 170],
  [24.0, 'o', -10, 48, 320, [0, 0, 12], 26, 0],
  [32.0, 'o', 10, 48, 300, [0, 0, 12], 26, 170],
  [44.0, 'l', [80, -60, 80], [0, 13, 17], 36, 0],
  [54.0, 'o', 0, 48, 280, [0, 0, 10], 26, 0],
  [64.0, 'o', 22, 35, 800, [0, 0, 10], 26, -230],
  [75.0, 'o', 32, 35, 800, [0, 0, 10], 26, -230],
];

export const VO = [
  {
    id: 'v01', t: 2.0,
    subSplits: [
      { text: 'Good engineering doesn\'t rely on humans never making mistakes—' },
      { tRel: 3.36, text: 'it assumes humans will make mistakes and builds hardware that catches them.' },
    ],
  },
  {
    id: 'v02', t: 10.0,
    subSplits: [
      { text: 'Among the NTSB\'s nineteen new safety recommendations, eight went directly to Boeing,' },
      { tRel: 4.46, text: 'including an urgent push to finish redesigning the mid-exit door plug.' },
    ],
  },
  {
    id: 'v03', t: 22.0,
    subSplits: [
      { text: 'Working with Spirit AeroSystems,' },
      { tRel: 2.46, text: 'Boeing developed a hardware modification adding two secondary retention devices—' },
    ],
  },
  {
    id: 'v04', t: 32.0,
    subSplits: [
      { text: 'so the plug physically cannot creep upward' },
      { tRel: 2.34, text: 'even if the primary bolts are left out,' },
    ],
  },
  {
    id: 'v05', t: 52.0,
    subSplits: [
      { text: 'and cannot be closed unnoticed during factory assembly—' },
      { tRel: 2.72, text: 'with fleet-wide rollout slated to begin in 2026.' },
    ],
  },
];
