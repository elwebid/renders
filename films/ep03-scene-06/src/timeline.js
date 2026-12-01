// Episode 3, Scene 6: "Twenty Minutes in the Sky" — 80 s, dark-documentary.
// Radar scope (left) + altitude-profile trace (right), one flight clock.
// Voice: Brian +10%. Durations: v01 7.228, v02 13.245, v03 12.523, v04 6.945, v05 12.466.
export const BPM = 96;
export const BEAT = 60 / BPM;
export const BAR = BEAT * 4;
export const DUR = 80.0;

export const T = {
  wake: 0.0, title: 2.0, takeoff: 8.0,
  sep: 15.5, peak: 34.0, apDown: 44.0,
  below10k: 55.0, turn: 56.0, warnClear: 57.0, land: 63.0,
  card: 72.0, end: 80.0,
};

// Flight keyframes: [film t, flight seconds after 17:07:00, altitude ft].
// Altitudes are the report's timed points; segments between them are
// straight-line interpolation (see FACTS.md — NOT a recorded profile).
export const KEYS = [
  [8.0, 0, 0],        // 17:07:00 takeoff
  [15.5, 360, 14830], // ~17:13 plug separates
  [34.0, 401, 16320], // 17:13:41 max altitude
  [44.0, 416, 15800], // 17:13:56 autopilot 23,000 -> 10,000 (descending)
  [55.0, 600, 10000], // 17:17:00 below 10,000 ft
  [57.0, 665, 9050],  // 17:18:05 cabin-alt warning clears (10.48 psi)
  [63.0, 1186, 0],    // 17:26:46 landing Runway 28L
];
export const FLIGHT_END = 1186; // 17:07:00 -> 17:26:46 = 19 min 46 s
export const TURN_FT = 596;     // 17:16:56 left turn north back to PDX

export const VO = [
  { id: 'v01', t: 2.0, subSplits: [
    { text: 'On January 5, Flight 1282 departed Portland at 5:07 p.m.' },
    { text: 'bound for Ontario, California.', tRel: 4.86 },
  ]},
  { id: 'v02', t: 11.0, subSplits: [
    { text: 'Just six minutes later, climbing through 14,830 feet,' },
    { text: 'the door plug departed the fuselage—', tRel: 3.96 },
    { text: "later found intact in a Portland schoolteacher's backyard,", tRel: 5.98 },
    { text: 'giving NTSB metallurgists unmistakable proof the four bolts were never there during flight.', tRel: 8.84 },
  ]},
  { id: 'v03', t: 27.0, subSplits: [
    { text: 'The cockpit door flew open from the pressure surge, wind deafened the flight deck,' },
    { text: 'and the aircraft peaked at 16,320 feet at 5:13 and 41 seconds', tRel: 4.48 },
    { text: 'before the pilots initiated an immediate emergency descent.', tRel: 9.52 },
  ]},
  { id: 'v04', t: 43.0, subSplits: [
    { text: 'Fifteen seconds later, they dialed the autopilot down from 23,000 feet', },
    { text: 'to 10,000 feet—breathable air.', tRel: 4.36 },
  ]},
  { id: 'v05', t: 53.0, subSplits: [
    { text: 'By 5:17, the jet passed below 10,000 feet, turned north back to Portland,' },
    { text: 'and touched down safely on Runway 28 Left', tRel: 5.50 },
    { text: 'at 5:26 and 46 seconds—less than twenty minutes after takeoff.', tRel: 7.90 },
  ]},
];

// Radar scope geometry (screen px). Centre PDX, scope radius 350.
// Outbound leg heads south-west (bound for Ontario, CA); the return
// leg comes back from the turn point to PDX from the south.
export const RADAR = {
  cx: 520, cy: 560, r: 350,
  outAngle: Math.PI * 0.78,   // south-west outbound (screen angle, y down)
  turnFrac: 0.62,             // turn point at 62% of scope radius
};

// Altitude trace geometry (screen px). x: 17:07 -> 17:27 (20 min).
// y: 0 -> 24,000 ft. The 10,000 ft threshold is the breathable-air line.
export const TRACE = {
  x0: 1020, x1: 1840, y0: 920, y1: 500,
  maxAlt: 24000, thresh: 10000,
  t0: 0, t1: 1200, // flight seconds shown (17:07:00 -> 17:27:00)
};

// Readings written by the scan (screen-space cards, upper right).
// The big line's font size sets the plate top (see main.js) — keep the
// longest big line short: the autopilot card uses 64 px, not 118 px.
export const READS = [
  { id: 'takeoff', t0: 8.0, t1: 15.5, x: 1020, y: 200, lines: [
    ['500 26px "Plex Sans"', 'TAKEOFF · PORTLAND (PDX)', '#EEF2F6'],
    ['400 20px "Plex Mono"', '17:07 PST · BOUND FOR ONTARIO, CA', '#96A2B0'],
  ]},
  { id: 'sep', t0: 15.5, t1: 27.0, x: 1020, y: 200, lines: [
    ['500 118px "Plex Mono"', '14,830', '#F2C48D'],
    ['500 26px "Plex Sans"', 'FT · THE DOOR PLUG DEPARTED', '#EEF2F6'],
    ['400 20px "Plex Mono"', 'RECOVERED INTACT · A PORTLAND BACKYARD', '#96A2B0'],
  ]},
  { id: 'peak', t0: 34.0, t1: 44.0, x: 1020, y: 200, lines: [
    ['500 118px "Plex Mono"', '16,320', '#EEF2F6'],
    ['500 26px "Plex Sans"', 'FT · MAX ALTITUDE · 17:13:41', '#EEF2F6'],
    ['400 20px "Plex Mono"', 'EMERGENCY DESCENT BEGINS', '#FF8C78'],
  ]},
  { id: 'ap', t0: 44.0, t1: 55.0, x: 1020, y: 200, lines: [
    ['500 26px "Plex Sans"', 'AUTOPILOT TARGET', '#EEF2F6'],
    ['500 64px "Plex Mono"', '23,000 → 10,000 FT', '#EEF2F6'],
    ['400 20px "Plex Mono"', '17:13:56 · BREATHABLE AIR', '#96A2B0'],
  ]},
  { id: 'land', t0: 63.0, t1: 72.0, x: 1020, y: 200, lines: [
    ['500 118px "Plex Mono"', '17:26:46', '#EEF2F6'],
    ['500 26px "Plex Sans"', 'RUNWAY 28 LEFT · PORTLAND', '#EEF2F6'],
    ['400 20px "Plex Mono"', '19 MIN 46 S AFTER TAKEOFF', '#96A2B0'],
  ]},
];

export const ENDCARD = {
  t0: 72.0,
  title: 'TWENTY MINUTES',
  title2: 'IN THE SKY',
  sub: '17:07 — 17:26:46 PST · JANUARY 5, 2024',
  src: 'SOURCE: NTSB AIR-25-04 (JUN 2025)',
};
