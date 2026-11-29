// The Missing Red Line (ep01-v2-scene-08) — single timeline source of truth.
// 72 BPM, one beat = 5/6 s (0.8333 s), DUR = 90.0 s (108 beats).
// film.js (picture), tools/export.mjs (cues & timeline.json) and mix.py (score & foley) all read this file.
export const BPM = 72, BEAT = 60 / BPM, DUR = 90.0;
export const b = n => +(n * BEAT).toFixed(4);

// Key actions on the 72 BPM beat / half-beat grid (hush1, hush2 are deliberate off-grid breaths)
export const HIT = {
  open:       b(0),      //  0.000  inside loupe on PLATE-01 (Porticello Tyrrhenian glass negative)
  lift0:      b(2),      //  1.667  loupe lifts off PLATE-01 -> reveal backlit forensic light table
  doc1In:     b(4),      //  3.333  camera glides onto DOC-01 (Early Inquiry Dossier)
  litBuilder: b(6.5),    //  5.417  "Builders insisted the yacht was safe if operated properly" lights
  litPros:    b(11.5),   //  9.583  "Local prosecutors examined the crew" lights
  drop1:      b(17),     // 14.167  loupe drops onto DOC-02 (Wolfson Unit Report 2980mp-ms Rev 9)
  dive1:      b(18),     // 15.000  push into Wolfson Unit Report cover
  litWolf1:   b(20.5),   // 17.083  "UNIVERSITY OF SOUTHAMPTON / WOLFSON UNIT" lights
  litWolf2:   b(23),     // 19.167  "REPORT 2980mp-ms · REV 9 · MARCH 2026" lights + card lifts out
  rise1:      b(28),     // 23.333  rise out of Wolfson cover, glide toward DOC-03
  drop2:      b(33),     // 27.500  loupe drops onto DOC-03 (Approved Stability Information Booklet)
  dive2:      b(34),     // 28.333  push into Stability Booklet table
  litBook1:   b(38),     // 31.667  "Under sail, centreboard DOWN" lights
  pull84:     b(41),     // 34.167  "84.3° – 92.3°" ringed & lifts into reading card
  trackBlank: b(49),     // 40.833  track down inside lens to unassessed At Anchor row
  litBlank:   b(52),     // 43.333  "Sails furled, centreboard RAISED — NOT ASSESSED" lights & stamps
  rise2:      b(56.5),   // 47.083  rise out of Stability Booklet, glide left to central GZ vellum plate
  drop3:      b(60),     // 50.000  loupe drops onto DOC-04 (Wolfson Unit GZ Statical Stability Plate)
  dive3:      b(61),     // 50.833  SIGNATURE PUSH into illuminated translucent GZ plot space
  gzReady:    b(63.5),   // 52.917  certified curve (84.3°-92.3°) settled on grid
  gzCollapse: b(66.5),   // 55.417  margin collapse: curve contracts to 73° AVS right on "collapsed"
  gzGust:     b(69),     // 57.500  beam gust > 63 knots wind-heeling lever sweeps across GZ plot
  gzCapsize:  b(72.5),   // 60.417  heel angle breaches 73° vanishing stability red line right on "73 degrees"
  hush1:      b(78.8),   // 65.667  real silence #1 (off-grid breath): hold breached GZ plot
  rise3:      b(82),     // 68.333  rise out of GZ plot, glide down-left to DOC-05 (MAIB Report 22/2026)
  drop4:      b(84),     // 70.000  loupe drops onto DOC-05 (Chief Inspector Rob Loder quote)
  dive4:      b(85),     // 70.833  push into verbatim quote
  litQ1:      b(86),     // 71.667  quote line 1 lights
  litQ2:      b(87.5),   // 72.917  quote line 2 lights
  litQ3:      b(89),     // 74.167  quote line 3 lights
  compare:    b(90),     // 75.000  side-by-side verdict cards appear (84.3-92.3 vs 73 / >63 kt)
  hush2:      b(92.6),   // 77.167  real silence #2 (off-grid breath before the red-line strike)
  verdict:    b(93.5),   // 77.917  84.3°-92.3° struck in signal red; "RED LINE NEVER PRINTED"
  rise4:      b(96),     // 80.000  loupe lifts, grand pullback over full light table
  tableDim:   b(100),    // 83.333  light table backlight dims off; 73° red line remains luminous
  endCard:    b(101.5),  // 84.583  closing archival title slate (5.4 s hold to 90.0 s)
};

// Narration (en-US-BrianMultilingualNeural, -4%); exact verbatim brief script
export const VOICE = [
  { id: 'v01', t: 3.50,  text: 'In the months after the sinking, builders insisted the yacht was safe if operated properly, while local prosecutors examined the crew.' },
  { id: 'v02', t: 15.20, text: "The UK MAIB commissioned the Wolfson Unit at the University of Southampton to rebuild Bayesian's exact physics." },
  { id: 'v03', t: 28.40, text: 'Under the rules used when Bayesian was certified, her approved Stability Information Booklet calculated vanishing stability between 84 and 92 degrees—but only under sail, with the centerboard down.' },
  { id: 'v04', t: 41.40, text: 'It never modeled sitting at anchor with sails furled and centerboard raised.' },
  { id: 'v05', t: 53.00, text: 'When the Wolfson Unit ran those numbers, the margin collapsed: a beam gust above 63 knots was enough to push her past 73 degrees into an unrecoverable capsize.' },
  { id: 'v06', t: 70.20, text: 'As Chief Inspector Rob Loder concluded, the crew did not ignore a red line in the manual—the red line was never printed in the manual.' },
];

// Single-line English subtitles (<= 1520 px at IBM Plex Sans 500 32px; every cue >= 1.8 s)
export const SUBS = [
  { id: 'S1a', line: 'v01', en: 'In the months after the sinking, builders insisted the yacht was safe if operated properly,' },
  { id: 'S1b', line: 'v01', from: 'while', en: 'while local prosecutors examined the crew.' },
  { id: 'S2a', line: 'v02', en: 'The UK MAIB commissioned the Wolfson Unit at the University of Southampton' },
  { id: 'S2b', line: 'v02', from: 'to', en: "to rebuild Bayesian's exact physics." },
  { id: 'S3a', line: 'v03', en: 'Under the rules used when Bayesian was certified,' },
  { id: 'S3b', line: 'v03', from: 'her', en: 'her approved Stability Information Booklet calculated vanishing stability' },
  { id: 'S3c', line: 'v03', from: 'between', en: 'between 84 and 92 degrees—but only under sail, with the centerboard down.' },
  { id: 'S4a', line: 'v04', en: 'It never modeled sitting at anchor with sails furled and centerboard raised.' },
  { id: 'S5a', line: 'v05', en: 'When the Wolfson Unit ran those numbers, the margin collapsed:' },
  { id: 'S5b', line: 'v05', from: 'a', en: 'a beam gust above 63 knots was enough to push her past 73 degrees' },
  { id: 'S5c', line: 'v05', from: 'into', en: 'into an unrecoverable capsize.' },
  { id: 'S6a', line: 'v06', en: 'As Chief Inspector Rob Loder concluded,' },
  { id: 'S6b', line: 'v06', from: 'the', nth: 1, en: 'the crew did not ignore a red line in the manual—' },
  { id: 'S6c', line: 'v06', from: 'the', nth: 3, en: 'the red line was never printed in the manual.' },
];
