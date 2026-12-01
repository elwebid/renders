// Episode 3, Scene 1 — The Door Plug (45.00 s, 96 BPM, 4/4)
// 1 beat = 0.625 s, 1 bar = 2.50 s, 18 bars = 45.00 s exact.
// Picture, voice, score, foley, subtitles, and readcheck all read this file.
export const BPM = 96;
export const BEAT = 60 / BPM;   // 0.625 s
export const BAR = 4 * BEAT;    // 2.50 s
export const b = (bar, beat = 0) => +((bar - 1) * BAR + beat * BEAT).toFixed(4);

export const T = {
  start: 0.0,
  ign: 0.2,                  // 0.20 s — the scan ignites
  sweep0: 0.25,              // 0.25 s — the opening sweep starts (8 beats, surging)
  title: 4.2,                // 4.20 s — title writes in by the scan bar
  climbEnd: 14.431,          // 14.43 s — v01 ends; altitude reaches 14,830 ft
  sil1Start: 14.55,          // 14.55 s — Silence 1 begins (bed drops away)
  event: 15.5,               // 15.50 s — HARD CUT: plug separation (v02 starts)
  eventEnd: 22.003,          // 22.00 s — v02 ends; plug is gone, ping fading
  seatIn: 23.0,              // 23.00 s — seat strip writes in (v03 starts)
  seatEnd: 29.088,           // 29.09 s — v03 ends
  sil2Start: 29.2,           // 29.20 s — Silence 2 begins (beat before the report)
  compare: 30.0,             // 30.00 s — comparison panel writes in (v04 starts)
  card: 43.0,                // 43.00 s — end card writes in (fully written by ~43.8)
  fadeOut: 44.5,             // 44.50 s — picture sinks to black
  end: 45.0,
};

export const DUR = 45.0;

export const VO = [
  {
    id: 'v01', t: 0.75,
    subSplits: [
      { text: 'Six minutes after taking off from Portland on January 5, 2024,' },
      { tRel: 5.4, text: 'a two-month-old Boeing 737 MAX 9 was climbing cleanly' },
      { tRel: 9.3, text: 'through 14,830 feet with 177 people on board.' },
    ],
  },
  {
    id: 'v02', t: 15.5,
    subSplits: [
      { text: 'Without warning, a 63-pound section of the fuselage wall' },
      { tRel: 3.58, text: 'right beside Row 26 tore open into the night sky.' },
    ],
  },
  {
    id: 'v03', t: 23.0,
    subSplits: [
      { text: 'Remarkably, every single person survived — in large part' },
      { tRel: 2.77, text: 'because seat 26A, right next to the hole, was empty.' },
    ],
  },
  {
    id: 'v04', t: 30.0,
    subSplits: [
      { text: 'On June 24, 2025, the NTSB adopted its final report, AIR-25-04 —' },
      { tRel: 5.36, text: 'and answered a baffling question: if four critical bolts were missing from day one,' },
      { tRel: 10.72, text: 'how did this jet fly 153 times before the wall blew out?' },
    ],
  },
];
