// Episode 3, Scene 5 — September 18–19, 2023 in Renton (archive-lighttable).
// Canvas 2D. World units: 2 texture px per world unit (pages 1700x2200 px -> 850x1100).
// The table is ~4000x2800, centred on (0,0). Camera: centre, zoom, roll (deg).
export const BPM = 96, BEAT = 60 / BPM, DUR = 85.0;

export const T = {
  start: 0.0, lightOn: 0.67,
  claim: 2.0, sat: 9.0, bolts: 24.0, rule: 34.0, never: 46.0,
  fig: 54.0, shift: 62.0, compare: 66.0, index: 78.0, card: 81.0, end: 85.0,
};

// Voice starts (durations from voice/dur.json: 2.631, 7.074, 7.498, 6.177, 7.291,
// 3.586, 4.257, 5.066, 6.191; total 49.771 s). Splits at real word starts (words.json).
export const VO = [
  { id: 'v01', t: 2.0, subSplits: [{ text: 'How do four bolts vanish on a brand-new airliner?' }] },
  { id: 'v02', t: 7.0, subSplits: [
    { text: 'The NTSB traced the chain back three and a half months before the accident,' },
    { text: 'to Boeing\u2019s final assembly factory in Renton, Washington.', tRel: 3.82 },
  ] },
  { id: 'v03', t: 17.0, subSplits: [
    { text: 'On September 18, 2023, workers needed to repair damaged rivets' },
    { text: 'on the fuselage frame delivered by Spirit AeroSystems.', tRel: 4.54 },
  ] },
  { id: 'v04', t: 27.0, subSplits: [
    { text: 'To reach those rivets, the left mid-exit door plug had to be opened' },
    { text: '\u2014 removing the four vertical retention bolts.', tRel: 4.06 },
  ] },
  { id: 'v05', t: 36.0, subSplits: [
    { text: 'Under Boeing\u2019s rules, removing a part requires formal removal documentation' },
    { text: 'so quality inspectors verify its reinstallation.', tRel: 4.54 },
  ] },
  { id: 'v06', t: 46.0, subSplits: [{ text: 'On September 18, that removal paperwork was never created.' }] },
  { id: 'v07', t: 52.0, subSplits: [{ text: 'The next day, September 19, the plug was closed without the four bolts.' }] },
  { id: 'v08', t: 59.0, subSplits: [
    { text: 'Because the computer system never knew the plug had been opened,' },
    { text: 'no inspection sign-off triggered.', tRel: 3.50 },
  ] },
  { id: 'v09', t: 67.0, subSplits: [
    { text: 'The interior cabin wall went up, hiding the empty holes,' },
    { text: 'and N704AL rolled out the factory doors.', tRel: 3.56 },
  ] },
];

// Camera keys: [t, [cx, cy], zoom, rollDeg]
// Per-beat centres: the camera HOLDS on each page through its dive (a glide
// during a dive puts the lens off-screen), and the centre is chosen so the
// dive's lit line lands with the lens fully on frame (lens R=280).
export const CAM = [
  [0.0, [0, 0], 0.38, 0],
  [2.0, [-1100, -650], 0.75, -2],
  [8.0, [-1100, -650], 1.10, -2],
  [10.0, [1100, -750], 0.75, 1],
  [17.0, [1100, -750], 1.10, 1],
  [24.0, [1100, -750], 1.10, 1],
  [34.0, [-1100, -650], 1.10, -2],
  [45.0, [-1100, -650], 1.10, -2],
  [47.0, [550, 200], 0.85, -1],
  [53.0, [550, 200], 0.85, -1],
  [55.0, [-1150, 420], 1.10, 1],
  [62.0, [-1150, 420], 1.10, 1],
  [64.0, [1100, 700], 1.10, -1],
  [66.0, [1100, 700], 1.10, -1],
  [70.0, [0, 0], 0.60, 0],
  [78.0, [0, 0], 0.38, 0],
  [85.0, [0, 0], 0.38, 0],
];

// Paper objects on the table: centre (world), rotation (deg), texture file.
// Texture 1700x2200 px -> 850x1100 world. Page numbers are the NTSB PDF pages.
export const PAGES = {
  p11: { c: [-1100, -500], r: -3, file: 'assets/p11-011.png', tag: '01', name: 'EXECUTIVE SUMMARY', id: 'AIR-25-04 · p. 11' },
  p62: { c: [1100, -550], r: 2, file: 'assets/p-062.png', tag: '02', name: 'SEPT 18 · SAT ENTRIES', id: 'AIR-25-04 · p. 62' },
  p63: { c: [-1050, 750], r: 1.5, file: 'assets/p-063.png', tag: '03', name: 'FIGURE 17 · TIMELINE', id: 'AIR-25-04 · p. 63' },
  p64: { c: [1100, 650], r: -2, file: 'assets/p-064.png', tag: '04', name: 'THE FINDING', id: 'AIR-25-04 · p. 64' },
  blank: { c: [0, 150], r: 0, file: null, tag: '05', name: 'REMOVAL RECORD', id: 'NEVER CREATED' },
};

// Lit lines: [x0, y0, x1, y1] in TEXTURE px (1700x2200). y0/y1 bracket one text row.
export const LIT = [
  // p11, "removal record was generated. The left MED plug was subsequently closed without" (row y=215pt)
  { page: 'p11', box: [200, 597, 1353, 633], t0: 3.0, t1: 8.0 },
  // p62, "If removal needed, a removal needs / to [be] written first." (rows y=102,116pt)
  { page: 'p62', box: [200, 283, 1397, 358], t0: 18.0, t1: 24.0 },
  // p62, "A SAT entry on September 18, 2023, at 0700" (row y=358pt)
  { page: 'p62', box: [300, 994, 1400, 1030], t0: 19.5, t1: 24.0 },
  // p62, "the door is being opened by mechanic" (row y=387pt)
  { page: 'p62', box: [200, 1075, 1361, 1111], t0: 21.0, t1: 24.0 },
  // p62, "1053 on September 18, 2023, and remained open until at least 1709 on September" (row y=458pt)
  { page: 'p62', box: [200, 1272, 1294, 1308], t0: 25.0, t1: 33.0 },
  // p11, "accepted installation, required the generation of a removal record" (row y=157pt)
  { page: 'p11', box: [200, 436, 1461, 472], t0: 37.0, t1: 45.0 },
  // p64, "removal record was not generated." (row y=87pt)
  { page: 'p64', box: [200, 242, 1425, 278], t0: 47.0, t1: 54.0 },
  // p64, "second shift operations that day, when no door team members were on duty." (row y=572pt)
  { page: 'p64', box: [200, 1589, 1378, 1625], t0: 63.0, t1: 66.0 },
];

// Loupe dives: world point the lens sits on, land/lift times, lens-centre track (world).
// The lens interior shows the world at 2.5x the camera zoom, centred on ic(t).
export const DIVES = [
  { id: 'd1', lw: [-1137, -742], tDrop: 2.5, tLift: 8.0,
    keysC: [[3.0, [-1137, -742]], [8.0, [-1137, -742]]] },
  // d2 visits each lit line as it lights: the quote first (world (1074,-940)),
  // then the SAT entry, the door-opened line, then the 1053–1709 line.
  { id: 'd2', lw: [1074, -940], tDrop: 10.5, tLift: 24.0,
    keysC: [[10.5, [1074, -940]], [18.0, [1074, -940]], [19.5, [1100, -594]], [21.0, [1065, -554]], [24.0, [1049, -455]]] },
  { id: 'd3', lw: [-1100, -823], tDrop: 35.0, tLift: 45.0,
    keysC: [[35.0, [-1100, -823]], [45.0, [-1100, -823]]] },
  { id: 'd4', lw: [1100, 230], tDrop: 47.0, tLift: 54.0,
    keysC: [[47.0, [1100, 230]], [54.0, [1100, 230]]] },
  { id: 'd5', lw: [-1155, 416], tDrop: 55.0, tLift: 62.0,
    keysC: [[55.0, [-1155, 416]], [62.0, [-1155, 416]]] },
  // d6 drops at 64 (camera lands on p64 at 64 after the 62–64 glide), lifts 66.5.
  { id: 'd6', lw: [1100, 903], tDrop: 64.0, tLift: 66.5,
    keysC: [[64.0, [1100, 903]], [66.5, [1100, 903]]] },
];

// Reading cards (screen space): [x, y] top-left, lines, t0, t1.
export const READS = [
  { id: 'r-claim', x: 1240, y: 300, t0: 4.0, t1: 8.0, lines: [
    ['500 26px "Plex Sans"', 'WITHOUT THE REQUIRED', 'rgba(250,250,247,0.95)'],
    ['500 26px "Plex Sans"', 'REMOVAL RECORD', 'rgba(250,250,247,0.95)'],
    ['400 20px "Plex Mono"', 'NTSB AIR-25-04 · EXECUTIVE SUMMARY', 'rgba(250,250,247,0.6)'],
  ] },
  { id: 'r-bolts', x: 1240, y: 300, t0: 27.0, t1: 33.0, lines: [
    ['500 118px "Plex Mono"', '4', '#ff5a1f'],
    ['500 26px "Plex Sans"', 'VERTICAL RETENTION BOLTS', 'rgba(250,250,247,0.95)'],
    ['400 20px "Plex Mono"', 'REMOVED TO OPEN THE PLUG', 'rgba(250,250,247,0.6)'],
  ] },
  { id: 'r-rule', x: 1240, y: 300, t0: 38.0, t1: 45.0, lines: [
    ['500 26px "Plex Sans"', 'A REMOVAL RECORD DOCUMENTS', 'rgba(250,250,247,0.95)'],
    ['500 26px "Plex Sans"', 'WHAT WAS REMOVED — SO IT IS', 'rgba(250,250,247,0.95)'],
    ['500 26px "Plex Sans"', 'REINSTALLED', 'rgba(250,250,247,0.95)'],
    ['400 20px "Plex Mono"', 'BOEING BUSINESS PROCESS INSTRUCTION', 'rgba(250,250,247,0.6)'],
  ] },
  { id: 'r-never', x: 1240, y: 300, t0: 48.0, t1: 54.0, lines: [
    ['500 118px "Plex Mono"', '0', '#ff5a1f'],
    ['500 26px "Plex Sans"', 'REMOVAL RECORDS CREATED', 'rgba(250,250,247,0.95)'],
    ['400 20px "Plex Mono"', 'SEPT 18, 2023', 'rgba(250,250,247,0.6)'],
  ] },
  { id: 'r-open', x: 1240, y: 300, t0: 56.0, t1: 62.0, lines: [
    ['500 74px "Plex Mono"', '1053–1709', '#ff5a1f'],
    ['500 26px "Plex Sans"', 'PLUG OPEN · SEPT 18 → SEPT 19', 'rgba(250,250,247,0.95)'],
    ['400 20px "Plex Mono"', 'FIGURE 17 · NTSB AIR-25-04', 'rgba(250,250,247,0.6)'],
  ] },
  { id: 'r-closed', x: 1240, y: 300, t0: 63.0, t1: 66.5, lines: [
    ['500 26px "Plex Sans"', 'CLOSED — SECOND SHIFT', 'rgba(250,250,247,0.95)'],
    ['500 26px "Plex Sans"', 'NO DOOR TEAM ON DUTY', 'rgba(250,250,247,0.95)'],
    ['400 20px "Plex Mono"', 'SEPT 19, 2023 · 1839–2256', 'rgba(250,250,247,0.6)'],
  ] },
];

// Two records, held side by side (screen space), t 66–78.
export const COMPARE = {
  t0: 66.0, t1: 78.0,
  left: { head: 'SEPT 18, 2023', big: 'OPENED', sub: 'plug opened · 4 bolts removed', id: 'AIR-25-04 · p. 62' },
  right: { head: 'SEPT 19, 2023', big: 'CLOSED', sub: 'plug closed · 0 bolts reinstalled', id: 'AIR-25-04 · p. 64' },
  verdict: 'THE PAPERWORK WAS NEVER CREATED',
};

// Index rows (table becomes the index), t 78–82.
export const INDEX = {
  t0: 78.0,
  rows: [
    ['01', 'EXECUTIVE SUMMARY', 'p. 11', 'WITHOUT THE REQUIRED REMOVAL RECORD'],
    ['02', 'SEPT 18 · SAT ENTRIES', 'p. 62', '“A REMOVAL NEEDS TO BE WRITTEN FIRST”'],
    ['03', 'FIGURE 17 · TIMELINE', 'p. 63', 'OPEN 1053 SEPT 18 → 1709 SEPT 19'],
    ['04', 'THE FINDING', 'p. 64', 'REMOVAL RECORD WAS NOT GENERATED'],
    ['05', 'REMOVAL RECORD', '—', 'NEVER CREATED'],
  ],
};

export const ENDCARD = { t0: 81.0, title: 'THE MISSING', title2: 'PAPERWORK', sub: 'SEPTEMBER 18–19, 2023 · RENTON', src: 'SOURCE: NTSB AIR-25-04 (JUN 2025)' };
