// Episode 3, Scene 3 — What a Door Plug Actually Is (75.00 s, 96 BPM, 4/4)
// 1 beat = 0.625 s, 1 bar = 2.50 s, 30 bars = 75.00 s exact.
// Picture, voice, score, foley, subtitles, and readcheck all read this file.
export const BPM = 96;
export const BEAT = 60 / BPM;   // 0.625 s
export const BAR = 4 * BEAT;    // 2.50 s
export const b = (bar, beat = 0) => +((bar - 1) * BAR + beat * BEAT).toFixed(4);

export const T = {
  start: 0.0,
  sweep: 0.0,                // 0.00 s — section sweep starts across the barrel
  sweepEnd: 2.0,             // 2.00 s — sweep done, barrel revealed (v01 starts)
  title: 2.5,                // 2.50 s — "THE MID-CABIN EXIT" writes in
  doorIn: 14.3,              // 14.30 s — active exit door appears (v02 "activate")
  doorOut: 28.1,             // 28.10 s — door lifts out (v03 "fills")
  plugIn: 28.7,              // 28.70 s — plug slides in (v03 "cutout")
  plugSeated: 31.5,          // 31.50 s — plug seated, click (v03 "plug" named 30.96)
  wallIn: 33.4,              // 33.40 s — interior wall + window close over it (v03 "wall")
  exterior: 46.0,            // 46.00 s — pull back to the exterior (v04 starts)
  section: 54.0,             // 54.00 s — section cut through the plug (v05 starts)
  padsStart: 58.5,           // 58.50 s — 12 stop pads light, one per 0.35 s (v05 "twelve" 58.48)
  padsDone: 62.7,            // 62.70 s — all 12 pads lit
  dimIn: 64.0,               // 64.00 s — Ø 3.76 m dimension line draws in
  card: 68.0,                // 68.00 s — title block rules in (end card; also the export cap)
  end: 75.0,
};

export const DUR = 75.0;

export const VO = [
  {
    id: 'v01', t: 2.0,
    subSplits: [
      { text: 'The Boeing 737-9 MAX is built with an optional emergency exit' },
      { tRel: 3.96, text: 'just behind the wings.' },
    ],
  },
  {
    id: 'v02', t: 13.0,
    subSplits: [
      { text: 'High-density budget airlines activate that exit to meet evacuation rules.' },
    ],
  },
  {
    id: 'v03', t: 24.0,
    subSplits: [
      { text: 'Airlines like Alaska, which fly with fewer seats, do not need it—' },
      { tRel: 3.34, text: 'so the manufacturer fills the cutout with a structural panel' },
      { tRel: 5.86, text: 'called a Mid Exit Door plug,' },
      { tRel: 7.88, text: 'then hides it behind a standard interior wall and window.' },
    ],
  },
  {
    id: 'v04', t: 46.0,
    subSplits: [
      { text: 'From the outside, it looks like solid fuselage.' },
    ],
  },
  {
    id: 'v05', t: 54.0,
    subSplits: [
      { text: 'Mechanically, however, it is a hinged plug panel engineered' },
      { tRel: 3.0, text: 'to stay locked against twelve heavy metal stop pads' },
      { tRel: 6.04, text: 'built into the airplane’s frame.' },
    ],
  },
];
