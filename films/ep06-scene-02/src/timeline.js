// Single source of truth for films/ep06-scene-02/ ("Western Lake Erie: Empty Water Ahead")
// 75.000 s · 1920x1080 · 24 fps · 80 BPM (BEAT = 0.750 s, BAR = 3.000 s, 25 bars exact)
// Synced verbatim to en-US-BrianMultilingualNeural (+2%) voiceover clips (Whisper small.en: 0 mismatches)
export const DUR = 75.0;
export const BPM = 80;
export const BEAT = 60 / BPM; // 0.750 s
export const BAR = 4 * BEAT;  // 3.000 s

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ss = x => x * x * (3 - 2 * x);
export const eo = x => 1 - Math.pow(1 - x, 3);
export const eio = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const lerp = (a, b, k) => a + (b - a) * k;

// Exact voiceover clips (active speech = 66.907 s inside 75.000 s; two real near-silences!)
//   v01: 5.866  v02: 5.607  v03: 9.129  v04: 10.859  v05: 2.950
//   v06: 5.994  v07: 3.805  v08: 6.671  v09:  8.368  v10: 3.142  v11: 4.516
export const VO = [
  { id: 'v01', t: 0.250,  dur: 5.866,  text: "Six miles east-southeast of Monroe, Michigan, western Lake Erie is only 16 feet deep." },
  { id: 'v02', t: 6.500,  dur: 5.607,  text: "Too shallow for giant lake freighters, but prime cruising water for fast recreational boats." },
  { id: 'v03', t: 12.650, dur: 9.129,  text: "That afternoon, a veteran captain with over 60 years on the water left Safe Harbor Toledo Beach in his 45-foot Prestige Flybridge with his nephew aboard." },
  { id: 'v04', t: 22.200, dur: 10.859, text: "Around 6:00 PM, he cruised out toward the Toledo Harbor Channel, paused to watch an inbound freighter pass, and then turned southwest on a 240-degree heading back toward his marina." },
  { id: 'v05', t: 33.450, dur: 2.950,  text: "He steered by hand at 25 miles per hour." },
  // Near-Silence #1 across "..." pivot: 36.400 -> 37.850 (1.450 s)
  { id: 'v06', t: 37.850, dur: 5.994,  text: "The skies were partly cloudy with eight miles of visibility, sunset still more than an hour away." },
  { id: 'v07', t: 44.300, dur: 3.805,  text: "West winds blew at 18 knots, kicking up three-foot chop." },
  { id: 'v08', t: 48.600, dur: 6.671,  text: "Directly ahead sat site WE08, where NOAA had stationed a robot boat to sample toxic algal blooms." },
  { id: 'v09', t: 55.700, dur: 8.368,  text: "The charted WLE08 marker buoy was not even in the water yet, and the nearest flagged NOAA buoy sat 275 yards away." },
  // Near-Silence #2 before empty-water reveal: 64.068 -> 65.250 (1.182 s)
  { id: 'v10', t: 65.250, dur: 3.142,  text: "Ahead of the yacht, the water looked completely empty." },
  { id: 'v11', t: 69.000, dur: 4.516,  text: "Because the robot boat was built in a way that practically guaranteed nobody would see it." },
];

// External SRT cues ONLY (ZERO burned-in bottom captions in the rendered video!)
export const SUBS = [
  { t0: 0.20,  t1: 3.55,  text: "Six miles east-southeast of Monroe, Michigan," },
  { t0: 3.58,  t1: 6.22,  text: "western Lake Erie is only 16 feet deep." },
  { t0: 6.46,  t1: 12.22, text: "Too shallow for giant lake freighters, but prime cruising water for fast recreational boats." },
  { t0: 12.60, t1: 16.95, text: "That afternoon, a veteran captain with over 60 years on the water" },
  { t0: 16.98, t1: 21.92, text: "left Safe Harbor Toledo Beach in his 45-foot Prestige Flybridge with his nephew aboard." },
  { t0: 22.16, t1: 26.25, text: "Around 6:00 PM, he cruised out toward the Toledo Harbor Channel," },
  { t0: 26.28, t1: 29.15, text: "paused to watch an inbound freighter pass," },
  { t0: 29.18, t1: 33.18, text: "and then turned southwest on a 240-degree heading back toward his marina." },
  { t0: 33.40, t1: 36.55, text: "He steered by hand at 25 miles per hour." },
  { t0: 37.80, t1: 43.96, text: "The skies were partly cloudy with eight miles of visibility, sunset still more than an hour away." },
  { t0: 44.25, t1: 48.24, text: "West winds blew at 18 knots, kicking up three-foot chop." },
  { t0: 48.55, t1: 55.38, text: "Directly ahead sat site WE08, where NOAA had stationed a robot boat to sample toxic algal blooms." },
  { t0: 55.65, t1: 60.15, text: "The charted WLE08 marker buoy was not even in the water yet," },
  { t0: 60.18, t1: 64.22, text: "and the nearest flagged NOAA buoy sat 275 yards away." },
  { t0: 65.20, t1: 68.55, text: "Ahead of the yacht, the water looked completely empty." },
  { t0: 68.96, t1: 73.75, text: "Because the robot boat was built in a way that practically guaranteed nobody would see it." },
];

// Visual beats & word-locked cue timestamps (distinct visual beat every 4.7-7.6 s)
export const T = {
  // Beat 1 (0.00 -> 6.30): Bright daytime basin dive; Monroe -> WE08 6-mile range ribbon
  b1Range0: 0.45,
  b1Depth: 4.55,     // "16 feet deep" spoken at 4.99 s

  // Beat 2 (6.30 -> 12.60): Bathymetric cross-section cut (16-ft basin vs 28-ft Toledo Harbor Channel)
  b2Cut0: 6.45,
  b2CutClose: 12.15,

  // Beat 3 (12.60 -> 21.85): Marina departure track + fig01_vessels.png left inset (45-ft Prestige Flybridge)
  b3Track0: 15.80,   // route leaves Safe Harbor Toledo Beach as captain is introduced
  b3Inset0: 17.55,   // "45-foot Prestige Flybridge" spoken at 18.69 s
  b3Inset1: 21.95,

  // Beat 4 (21.85 -> 29.10): Toledo Harbor Channel ignites NE->SW + inbound freighter + yacht idle
  b4ChIgnite: 24.10, // "Toledo Harbor Channel" spoken at 24.72 s
  b4Idle0: 26.10,    // "paused to watch an inbound freighter pass"

  // Beat 5 (29.10 -> 36.45): Yacht turns port onto 240 deg SW heading vector through WE08 at 25 MPH
  b5Turn: 29.20,     // "turned southwest" spoken at 29.10 s
  b5Vec0: 29.70,     // 240 deg SW heading vector & compass arc ignite
  b5Speed: 34.40,    // "25 miles per hour" spoken at 34.73 s

  // Near-Silence #1 across "..." pause (36.40 -> 37.85)
  hush1_0: 36.42,
  hush1_1: 37.82,

  // Beat 6 (37.85 -> 44.10): Daylight broken-cloud shadows + 8-mile visibility arc + sunset 8:39 PM
  b6Vis0: 38.05,
  b6VisArc: 39.20,   // "eight miles of visibility" spoken at 39.49 s

  // Beat 7 (44.10 -> 49.00): Wind streamlines (18 kts west, gusts 23) + rolling 3-ft chop overlay
  b7Wind0: 44.15,    // "West winds blew at 18 knots"
  b7Wave0: 46.15,    // "kicking up three-foot chop"

  // Beat 8 (49.00 -> 55.60): Site WE08 hold circle + algal bloom contours + fig01_vessels.png right inset
  b8We08: 49.15,     // "site WE08" spoken at 49.56 s
  b8Inset0: 51.80,   // "robot boat" spoken at 52.86 s
  b8Inset1: 55.65,

  // Beat 9 (55.60 -> 64.10): Missing WLE08 coral X + 275-yard orange-flagged NOAA buoy ruler
  b9Missing0: 56.10, // "WLE08 marker buoy" spoken at 56.48 s
  b9Buoy0: 60.20,    // "nearest flagged NOAA buoy sat 275 yards away"

  // Near-Silence #2 before empty-water reveal (64.07 -> 65.25)
  hush2_0: 64.08,
  hush2_1: 65.22,

  // Beat 10 (65.25 -> 69.00): Low 240 deg SW empty-water sightline skimming sunlit 3-ft chop
  b10Empty: 65.10,

  // Beat 11 (69.00 -> 75.00): Full side-by-side fig01_vessels.png scale reveal held through 75.000 s
  b11Split0: 69.00,
};

export const SHOTS = [
  { id: 'B1',  t0: 0.00,  t1: 6.30 },
  { id: 'B2',  t0: 6.30,  t1: 12.60 },
  { id: 'B3',  t0: 12.60, t1: 21.85 },
  { id: 'B4',  t0: 21.85, t1: 29.10 },
  { id: 'B5',  t0: 29.10, t1: 36.45 },
  { id: 'B6',  t0: 36.45, t1: 44.10 },
  { id: 'B7',  t0: 44.10, t1: 49.00 },
  { id: 'B8',  t0: 49.00, t1: 55.60 },
  { id: 'B9',  t0: 55.60, t1: 64.10 },
  { id: 'B10', t0: 64.10, t1: 69.00 },
  { id: 'B11', t0: 69.00, t1: DUR + 1.0 },
];
