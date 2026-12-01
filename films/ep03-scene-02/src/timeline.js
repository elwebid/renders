// Episode 3, Scene 2 — The Record (45.00 s, 96 BPM, 4/4)
// 1 beat = 0.625 s, 1 bar = 2.50 s, 18 bars = 45.00 s exact.
// Picture, voice, score, foley, subtitles, and readcheck all read this file.
export const BPM = 96;
export const BEAT = 60 / BPM;   // 0.625 s
export const BAR = 4 * BEAT;    // 2.50 s
export const b = (bar, beat = 0) => +((bar - 1) * BAR + beat * BEAT).toFixed(4);

export const T = {
  start: 0.0,
  record: 0.0,               // 0.00 s — the record panel cuts in (v01 starts 2.0)
  paperCard: 0.3,            // 0.30 s — paper card typesets in
  dotsStart: 2.0,            // 2.00 s — flight-dots start lighting (v01 starts)
  highlight: 6.86,           // 6.86 s — red highlight wipes over "510 HOURS · 154 FLIGHTS" (voice says "510")
  dotsDone: 8.93,            // 8.93 s — the 154th dot (Flight 1282) lights red
  v01End: 11.904,            // 11.90 s — v01 ends
  people: 14.0,              // 14.00 s — HARD CUT: the people (v02 starts 14.5)
  ringsStart: 15.5,          // 15.50 s — the 8 injured dots turn to red rings, one by one
  ringsDone: 18.0,           // 18.00 s — all 8 rings in
  v02End: 18.278,            // 18.28 s — v02 ends
  contrast: 21.0,            // 21.00 s — HARD CUT: the contrast (v03 starts 21.5)
  leftCol: 21.5,             // 21.50 s — "HID SILENTLY" column cuts in
  rightCol: 24.5,            // 24.50 s — "FAILED" column cuts in
  geometry: 27.5,            // 27.50 s — HARD CUT: the plug-door schematic
  plugIn: 28.8,              // 28.80 s — the plug slides in (voice: "we have to look…")
  pressure: 30.5,            // 30.50 s — cabin-pressure arrows draw
  boltsStart: 31.0,          // 31.00 s — bolt positions marked MISSING, one per 0.75 s
  boltsDone: 34.0,           // 34.00 s — all 4 bolt markers in
  headline: 38.5,            // 38.50 s — HARD CUT: closing headline, held to the end
  card: 38.5,                // 38.50 s — the headline is the end card (export.mjs caps the last cue here)
  fadeOut: 44.5,             // 44.50 s — picture sinks to black
  end: 45.0,
};

export const DUR = 45.0;

export const VO = [
  {
    id: 'v01', t: 2.0,
    subSplits: [
      { text: 'By the night of Flight 1282, registration N704AL had logged' },
      { tRel: 4.86, text: '510 flight hours across 154 flights' },
      { tRel: 8.34, text: "since leaving Boeing's factory." },
    ],
  },
  {
    id: 'v02', t: 14.5,
    subSplits: [
      { text: 'Only seven passengers and one flight attendant suffered minor injuries.' },
    ],
  },
  {
    id: 'v03', t: 21.5,
    subSplits: [
      { text: 'To understand why a missing-bolt defect hid, silently for two months—' },
      { tRel: 4.08, text: 'and why it finally failed six minutes out of Portland—' },
      { tRel: 6.7, text: 'we have to look at the clever geometry of a plug door.' },
    ],
  },
];
