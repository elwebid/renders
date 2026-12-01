// Episode 3, Scene 7 — The Overwritten Black Box (archive-lighttable).
// Canvas 2D. World units: 2 texture px per world unit (pages 1700x2200 px -> 850x1100).
// The table is ~4000x2800, centred on (0,0). Camera: centre, zoom, roll (deg).
export const BPM = 96, BEAT = 60 / BPM, DUR = 65.0;

export const T = {
  start: 0.0, lightOn: 0.67,
  claim: 2.0, overwrite: 10.0, lost: 24.0, demand: 32.0,
  compare: 48.0, index: 56.0, card: 61.0, end: 65.0,
};

// Voice starts (durations from voice/dur.json: 5.715, 11.627, 5.299, 12.044;
// total 34.685 s). Splits at real word starts (words.json).
export const VO = [
  { id: 'v01', t: 2.0, subSplits: [{ text: 'Just like the Dali investigation, Flight 1282 exposed a frustrating black-box blind spot.' }] },
  { id: 'v02', t: 10.0, subSplits: [
    { text: 'Because the aircraft\u2019s Cockpit Voice Recorder was only required to store two hours of audio\u2014' },
    { text: 'and power remained on after landing without the breaker being pulled in time\u2014', tRel: 4.84 },
    { text: 'the entire audio recording of the emergency was overwritten.', tRel: 8.72 },
  ] },
  { id: 'v03', t: 24.0, subSplits: [{ text: 'Investigators lost firsthand cockpit audio of how the crew communicated over the roaring decompression.' }] },
  { id: 'v04', t: 32.0, subSplits: [
    { text: 'In AIR-25-04, the NTSB sharply reiterated its years-long demand' },
    { text: 'that the FAA mandate 25-hour cockpit voice recorders not only on new airliners,', tRel: 4.84 },
    { text: 'but retrofitted across the existing commercial fleet.', tRel: 9.72 },
  ] },
];

// Camera keys: [t, [cx, cy], zoom, rollDeg]
// The camera HOLDS on each page through its dive — a glide during a dive
// puts the lens off-screen (caught in round-1 stills: the camera was gliding
// p38→p124 during d2, so the lens flew to the top of the frame). And the
// centre is chosen so the dive's lit line lands with the lens fully on frame
// (lens R=280). Two pages need a lower zoom: p37 and p124 carry their lit
// lines near the BOTTOM of the page, 800+ world units below their tags, so
// at zoom 1.10 the tag and the lens cannot both be on frame — those dives
// hold at zoom 0.75 with the centre between the tag and the line (p37:
// [-1100,-400]; p124: [-1150,720]). p127's lines are near the TOP of the
// page, so its centre sits above the line ([1100,450], zoom 0.85).
export const CAM = [
  [0.0, [0, 0], 0.38, 0],
  [2.0, [-1100, -400], 0.75, -2],
  [6.0, [-1100, -400], 0.75, -2],
  [9.0, [-1100, -400], 0.75, -2],
  [13.0, [1100, -750], 0.75, 1],
  [17.0, [1100, -750], 1.10, 1],
  [22.0, [1100, -750], 1.10, 1],
  [26.0, [-1150, 720], 0.75, 1],
  [30.0, [-1150, 720], 0.75, 1],
  [31.0, [-1150, 720], 0.75, 1],
  [35.0, [1100, 450], 0.75, -1],
  [39.0, [1100, 450], 0.85, -1],
  [45.0, [1100, 450], 0.85, -1],
  [47.0, [0, 0], 0.60, 0],
  [56.0, [0, 0], 0.38, 0],
  [65.0, [0, 0], 0.38, 0],
];

// Paper objects on the table: centre (world), rotation (deg), texture file.
// Texture 1700x2200 px -> 850x1100 world. Page numbers are the NTSB PDF pages.
export const PAGES = {
  p37: { c: [-1100, -500], r: -3, file: 'assets/p-037.png', tag: '01', name: 'THE 2-HOUR LOOP', id: 'AIR-25-04 · p. 23' },
  p38: { c: [1100, -550], r: 2, file: 'assets/p-038.png', tag: '02', name: 'THE OVERWRITE', id: 'AIR-25-04 · p. 24' },
  p124: { c: [-1050, 750], r: 1.5, file: 'assets/p-124.png', tag: '03', name: 'WHAT WAS LOST', id: 'AIR-25-04 · p. 110' },
  p127: { c: [1100, 650], r: -2, file: 'assets/p-127.png', tag: '04', name: 'THE DEMAND', id: 'AIR-25-04 · p. 113', tagAt: [-425, 0] },
};

// Lit lines: [x0, y0, x1, y1] in TEXTURE px (1700x2200). y0/y1 bracket one text row.
// PDF points x 2.7778 (1700/612); line boxes from pdftotext -bbox, verified.
export const LIT = [
  // p37, "The airplane was equipped with an L3Harris FA2100 CVR designed to record a /
  // minimum of 120 minutes of digital audio stored on solid-state memory modules."
  { page: 'p37', box: [200, 1572, 1494, 1653], t0: 3.0, t1: 8.0 },
  // p37, footnote 28: "CVR that records, at minimum, the last 2 hours of aircraft operation."
  { page: 'p37', box: [200, 1850, 1372, 1883], t0: 5.5, t1: 8.0 },
  // p38, "the airplane to pull the CVR circuit breaker, the audio for the accident flight had been /
  // overwritten."
  { page: 'p38', box: [200, 483, 1492, 564], t0: 13.0, t1: 21.0 },
  // p38, §1.8.2: "recording a minimum of 25 hours of flight data in a digital format using solid-state"
  { page: 'p38', box: [200, 694, 1439, 775], t0: 17.0, t1: 21.0 },
  // p124, "the CVR circuit breaker for the accident airplane's 2-hour CVR, the audio for the /
  // accident flight had been overwritten. As a result, the NTSB was unable to fully"
  { page: 'p124', box: [200, 1603, 1400, 1683], t0: 25.0, t1: 29.0 },
  // p124, "evaluate some flight deck environment events associated with the rapid"
  { page: 'p124', box: [200, 1683, 1286, 1725], t0: 27.0, t1: 29.0 },
  // p127, "Require all newly manufactured airplanes that must have a CVR be fitted /
  // with a CVR capable of recording the last 25 hours of audio. (A-18-30)"
  { page: 'p127', box: [300, 242, 1392, 322], t0: 34.0, t1: 44.0 },
  // p127, "Require retrofit of all CVRs on all airplanes required to carry both a CVR /
  // and a flight data recorder with a CVR capable of recording the last / 25 hours of audio. (A-24-9)"
  { page: 'p127', box: [300, 356, 1381, 478], t0: 38.0, t1: 44.0 },
];

// Loupe dives: world point the lens sits on, land/lift times, lens-centre track (world).
// Lens centres from (texture centre - [850,1100]) / 2, rotated by the page rotation,
// added to the page centre (same construction as Scene 5's d2).
export const DIVES = [
  // d1 visits the 120-minutes block, then the footnote-28 2-hour rule.
  { id: 'd1', lw: [-1088, -244], tDrop: 2.5, tLift: 8.0,
    keysC: [[2.5, [-1088, -244]], [5.0, [-1088, -244]], [5.5, [-1112, -116]], [8.0, [-1112, -116]]] },
  // d2 visits the overwritten sentence, then the FDR's 25 hours.
  { id: 'd2', lw: [1108, -838], tDrop: 10.5, tLift: 21.0,
    keysC: [[10.5, [1108, -838]], [16.0, [1108, -838]], [17.0, [1091, -733]], [21.0, [1091, -733]]] },
  // d3 visits the overwritten/unable lines, then the "evaluate some flight deck" line.
  { id: 'd3', lw: [-1082, 1021], tDrop: 24.5, tLift: 29.0,
    keysC: [[24.5, [-1082, 1021]], [27.0, [-1082, 1021]], [27.5, [-1111, 1050]], [29.0, [-1111, 1050]]] },
  // d4 visits A-18-30, then A-24-9.
  { id: 'd4', lw: [1084, 241], tDrop: 32.5, tLift: 44.0,
    keysC: [[32.5, [1084, 241]], [37.0, [1084, 241]], [38.0, [1083, 309]], [44.0, [1083, 309]]] },
];

// Reading cards (screen space): [x, y] top-left, lines, t0, t1.
export const READS = [
  { id: 'r-2h', x: 1240, y: 300, t0: 4.0, t1: 8.0, lines: [
    ['500 118px "Plex Mono"', '2', '#ff5a1f'],
    ['500 26px "Plex Sans"', 'HOURS OF AUDIO', 'rgba(250,250,247,0.95)'],
    ['400 20px "Plex Mono"', 'L3HARRIS FA2100 CVR · p. 23', 'rgba(250,250,247,0.6)'],
  ] },
  { id: 'r-over', x: 1240, y: 300, t0: 14.0, t1: 21.0, lines: [
    ['600 64px "Plex Sans"', 'OVERWRITTEN', '#ff5a1f'],
    ['500 26px "Plex Sans"', 'THE EMERGENCY AUDIO WAS LOST', 'rgba(250,250,247,0.95)'],
    ['400 20px "Plex Mono"', 'RECOVERED AUDIO BEGAN 1831:29', 'rgba(250,250,247,0.6)'],
  ] },
  { id: 'r-fdr', x: 1240, y: 620, t0: 18.0, t1: 22.0, lines: [
    ['500 118px "Plex Mono"', '25', '#ff5a1f'],
    ['500 26px "Plex Sans"', 'HOURS OF FLIGHT DATA', 'rgba(250,250,247,0.95)'],
    ['400 20px "Plex Mono"', 'THE FDR KEPT IT ALL · p. 24', 'rgba(250,250,247,0.6)'],
  ] },
  { id: 'r-lost', x: 1240, y: 300, t0: 26.0, t1: 30.0, lines: [
    ['500 26px "Plex Sans"', 'UNABLE TO FULLY', 'rgba(250,250,247,0.95)'],
    ['500 26px "Plex Sans"', 'EVALUATE', 'rgba(250,250,247,0.95)'],
    ['500 26px "Plex Sans"', 'THE FLIGHT-DECK EVENTS', 'rgba(250,250,247,0.95)'],
    ['400 20px "Plex Mono"', 'NTSB AIR-25-04 · p. 110', 'rgba(250,250,247,0.6)'],
  ] },
  { id: 'r-a1830', x: 1240, y: 300, t0: 35.0, t1: 44.0, lines: [
    ['500 118px "Plex Mono"', '25', '#ff5a1f'],
    ['500 26px "Plex Sans"', 'HOURS · NEW AIRLINERS', 'rgba(250,250,247,0.95)'],
    ['400 20px "Plex Mono"', 'RECOMMENDATION A-18-30 · p. 113', 'rgba(250,250,247,0.6)'],
  ] },
  { id: 'r-a249', x: 1240, y: 620, t0: 39.0, t1: 44.0, lines: [
    ['500 118px "Plex Mono"', '25', '#ff5a1f'],
    ['500 26px "Plex Sans"', 'HOURS · RETROFITTED FLEET', 'rgba(250,250,247,0.95)'],
    ['400 20px "Plex Mono"', 'RECOMMENDATION A-24-9 · p. 113', 'rgba(250,250,247,0.6)'],
  ] },
];

// Two records, held side by side (screen space), t 48–56.
export const COMPARE = {
  t0: 48.0, t1: 56.0,
  left: { head: 'AS FLOWN', big: '2 HOURS', sub: 'the CVR loop · L3Harris FA2100', id: 'AIR-25-04 · p. 23' },
  right: { head: 'THE DEMAND', big: '25 HOURS', sub: 'NTSB recommendations A-18-30 + A-24-9', id: 'AIR-25-04 · p. 113' },
  verdict: 'THE LOOP WAS TOO SHORT',
};

// Index rows (table becomes the index), t 56–61.
export const INDEX = {
  t0: 56.0,
  rows: [
    ['01', 'THE 2-HOUR LOOP', 'p. 23', 'L3HARRIS FA2100 · 120 MINUTES'],
    ['02', 'THE OVERWRITE', 'p. 24', 'EMERGENCY AUDIO OVERWRITTEN'],
    ['03', 'WHAT WAS LOST', 'p. 110', 'NTSB UNABLE TO FULLY EVALUATE'],
    ['04', 'THE DEMAND', 'p. 113', '25 HOURS · A-18-30 + A-24-9'],
  ],
};

export const ENDCARD = { t0: 61.0, title: 'THE OVERWRITTEN', title2: 'BLACK BOX', sub: 'JANUARY 5, 2024 · PORTLAND', src: 'SOURCE: NTSB AIR-25-04 (JUN 2025)' };
