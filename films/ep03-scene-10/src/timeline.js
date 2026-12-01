// Episode 3, Scene 10: "Closing Bookend" — 55 s, dark-documentary.
// The Portland radar returns (the bookend); two lucks, the physics,
// the thesis, the Titan teaser, then 12 s of clean negative space.
// Voice: Brian +10%. Durations: v01 7.829, v02 7.470, v03 5.293, v04 3.349,
// v05 6.357, v06 4.843, v07 1.589. Total 36.730 s.
export const BPM = 96;
export const BEAT = 60 / BPM;
export const BAR = BEAT * 4;
export const DUR = 55.0;

export const T = {
  wake: 0.0, title: 2.0,
  luck1: 8.0, luck2: 13.0, physics: 21.0,
  thesis: 28.0, teaser: 28.5,
  card: 43.0, end: 55.0,
};

// Flight keyframes (the bookend replays the flight's endpoints only —
// the track is already flown, drawn dimmed as a ghost of the flight).
// [film t, flight seconds after 17:07:00, altitude ft].
export const KEYS = [
  [0.0, 0, 0],        // 17:07:00 takeoff
  [2.0, 360, 14830],  // ~17:13 plug separates
  [4.0, 401, 16320],  // 17:13:41 max altitude
  [6.0, 1186, 0],     // 17:26:46 landing Runway 28L
];
export const FLIGHT_END = 1186;
export const TURN_FT = 596;

export const VO = [
  { id: 'v01', t: 2.0, subSplits: [
    { text: 'On Alaska Airlines Flight 1282,' },
    { text: 'two strokes of pure luck prevented a tragedy: seat 26A happened to be empty,', tRel: 3.00 },
  ]},
  { id: 'v02', t: 10.5, subSplits: [
    { text: 'and the plug gave way at 14,830 feet instead of 35,000 feet—', },
    { text: 'where explosive decompression would have been far deadlier.', tRel: 4.82 },
  ]},
  { id: 'v03', t: 18.5, subSplits: [
    { text: 'Physics kept a brand-new airliner intact for' },
    { text: '153 flights without four essential bolts—', tRel: 2.36 },
  ]},
  { id: 'v04', t: 24.5, subSplits: [
    { text: 'until millimeter-by-millimeter creep erased the final margin.' },
  ]},
  { id: 'v05', t: 28.5, subSplits: [
    { text: "Next on Zero Margin, we examine the NTSB's" },
    { text: 'forensic materials findings on the OceanGate Titan submersible—', tRel: 3.16 },
  ]},
  { id: 'v06', t: 35.5, subSplits: [
    { text: 'and why investigators proved its carbon-fiber hull was already coming apart on Dive 80.' },
  ]},
  { id: 'v07', t: 41.0, subSplits: [
    { text: "Subscribe so you don't miss it." },
  ]},
];

// Radar scope geometry (screen px). Same scope as Scene 6 — the bookend.
export const RADAR = {
  cx: 520, cy: 560, r: 350,
  outAngle: Math.PI * 0.78,   // south-west outbound (screen angle, y down)
  turnFrac: 0.62,             // turn point at 62% of scope radius
};

// Reading cards (right side, x=1020). The big line's font size sets the
// plate top (see main.js) — keep the longest big line short.
export const READS = [
  { id: 'luck1', t0: 8.0, t1: 14.0, x: 1020, y: 200, lines: [
    ['500 118px "Plex Mono"', '26A', '#F2C48D'],
    ['500 26px "Plex Sans"', 'SEAT 26A · EMPTY', '#EEF2F6'],
    ['400 20px "Plex Mono"', 'THE SEAT NEXT TO THE PLUG HAD NO ONE IN IT', '#96A2B0'],
  ]},
  { id: 'luck2', t0: 13.0, t1: 20.0, x: 1020, y: 200, lines: [
    ['500 118px "Plex Mono"', '14,830', '#F2C48D'],
    ['500 26px "Plex Sans"', 'FT · NOT 35,000 FT', '#EEF2F6'],
    ['400 20px "Plex Mono"', 'THE PLUG FAILED LOW, NOT AT CRUISE', '#96A2B0'],
  ]},
  { id: 'physics', t0: 21.0, t1: 28.0, x: 1020, y: 200, lines: [
    ['500 118px "Plex Mono"', '153', '#EEF2F6'],
    ['500 26px "Plex Sans"', 'FLIGHTS · WITHOUT FOUR ESSENTIAL BOLTS', '#EEF2F6'],
    ['400 20px "Plex Mono"', 'MILLIMETER-BY-MILLIMETER CREEP ERASED THE MARGIN', '#96A2B0'],
  ]},
];

// The closing thesis (large, right side).
export const THESIS = {
  t0: 28.0, t1: 35.0,
  line1: '153 FLIGHTS OF LUCK.',
  line2: 'ONE FLIGHT OF PHYSICS.',
  x: 1020, y: 260,
};

// The next-episode teaser card.
export const TEASER = {
  t0: 28.5, t1: 43.0,
  head: 'NEXT ON ZERO MARGIN',
  title: 'OCEANGATE TITAN',
  sub: 'DIVE 80 · THE HULL WAS ALREADY COMING APART',
  x: 1020, y: 560,
};

// The clean end frame (43–55): source credit + subscribe only.
// Everything else fades out; the frame is otherwise empty dark.
export const ENDCARD = {
  t0: 43.0,
  sub: 'SUBSCRIBE',
  src: 'SOURCE: NTSB AVIATION INVESTIGATION REPORT AIR-25-04 (DCA24MA063)',
};
