// Single source of truth for films/ep06-scene-02/ ("Western Lake Erie: Empty Water Ahead")
// 75.000 s · 1920x1080 · 24 fps · 80 BPM (BEAT = 0.750 s, BAR = 3.000 s, 25 bars exact)
// Synced verbatim to user-uploaded voiceover voice/user_vo.mp3 (74.031 s placed at t = 0.250 s)
export const DUR = 75.0;
export const BPM = 80;
export const BEAT = 60 / BPM; // 0.750 s
export const BAR = 4 * BEAT;  // 3.000 s
export const VO_OFFSET = 0.250;
export const VO_DUR = 74.031;

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ss = x => x * x * (3 - 2 * x);
export const eo = x => 1 - Math.pow(1 - x, 3);
export const eio = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const lerp = (a, b, k) => a + (b - a) * k;

// Full single-track user narration reference (t_mp3 + 0.250 s)
export const VO = [
  { id: 'user_vo', t: VO_OFFSET, dur: VO_DUR, file: 'voice/user_vo.mp3', text: "User-uploaded narration (74.031 s)" },
];

// External SRT cues ONLY (ZERO burned-in bottom captions in the rendered video!)
// Exact Whisper word/sentence timestamps from user_vo.mp3 shifted by VO_OFFSET (+0.250 s)
export const SUBS = [
  { t0: 0.25,  t1: 5.95,  text: "Six miles east-southeast of Monroe, Michigan, western Lake Erie is only 16 feet deep." },
  { t0: 6.45,  t1: 11.30, text: "Too shallow for giant lake freighters, but prime cruising water for fast recreational boats." },
  { t0: 12.15, t1: 17.21, text: "That afternoon, a veteran captain with over 60 years on the water left Safe Harbor Toledo" },
  { t0: 17.21, t1: 21.25, text: "Beach in his 45-foot Prestige Flybridge with his nephew aboard." },
  { t0: 21.85, t1: 26.45, text: "Around 6:00 PM, he cruised out toward the Toledo Harbor Channel, paused to watch an" },
  { t0: 26.55, t1: 32.15, text: "inbound freighter pass, and then turned southwest on a 240-degree heading back toward his marina." },
  { t0: 32.85, t1: 35.80, text: "He steered by hand at 25 miles per hour." },
  { t0: 36.90, t1: 40.05, text: "The skies were partly cloudy with eight miles of visibility," },
  { t0: 40.45, t1: 42.45, text: "sunset still more than an hour away." },
  { t0: 43.20, t1: 46.45, text: "West winds blew at 18 knots, kicking up three-foot chop." },
  { t0: 47.20, t1: 54.65, text: "Directly ahead sat site WE08, where NOAA had stationed a robot boat to sample toxic algal blooms." },
  { t0: 55.15, t1: 61.05, text: "The charted WLE08 marker buoy was not even in the water yet," },
  { t0: 61.50, t1: 65.50, text: "and the nearest flagged NOAA buoy sat 275 yards away." },
  { t0: 66.30, t1: 68.90, text: "Ahead of the yacht, the water looked completely empty." },
  { t0: 69.55, t1: 74.35, text: "Because the robot boat was built in a way that practically guaranteed nobody would see it." },
];

// Visual beats & cue timestamps locked directly to user_vo.mp3 (+0.250 s)
export const T = {
  // Beat 1 (0.00 -> 6.15): Bright daytime basin dive; Monroe -> WE08 6-mile range ribbon
  b1Range0: 0.40,
  b1Depth: 4.35,     // "16 feet deep" spoken ~4.5-5.8 s

  // Beat 2 (6.15 -> 11.95): Bathymetric cross-section cut (16-ft basin vs 28-ft Toledo Harbor Channel)
  b2Cut0: 6.15,
  b2CutClose: 11.35,

  // Beat 3 (11.95 -> 21.55): Marina departure track + fig01_vessels.png left inset (45-ft Prestige Flybridge)
  b3Track0: 15.10,
  b3Inset0: 17.05,   // "45-foot Prestige Flybridge" spoken ~17.5-19.7 s
  b3Inset1: 21.55,

  // Beat 4 (21.55 -> 28.45): Toledo Harbor Channel ignites NE->SW + inbound freighter + yacht idle
  b4ChIgnite: 23.40,
  b4Idle0: 25.10,

  // Beat 5 (28.45 -> 35.85): Yacht turns port onto 240 deg SW heading vector through WE08 at 25 MPH
  b5Turn: 28.30,
  b5Vec0: 28.70,
  b5Speed: 33.70,

  // Near-Silence #1 across natural pause (35.71 -> 36.93)
  hush1_0: 35.75,
  hush1_1: 36.88,

  // Beat 6 (36.70 -> 42.85): Daylight broken-cloud shadows + 8-mile visibility arc + sunset 8:39 PM
  b6Vis0: 36.90,
  b6VisArc: 38.00,

  // Beat 7 (42.85 -> 47.45): Wind streamlines (18 kts west, gusts 23) + rolling 3-ft chop overlay
  b7Wind0: 42.90,
  b7Wave0: 44.60,

  // Beat 8 (47.45 -> 54.95): Site WE08 hold circle + algal bloom contours + fig01_vessels.png right inset
  b8We08: 47.25,
  b8Inset0: 50.20,
  b8Inset1: 54.90,

  // Beat 9 (54.95 -> 65.55): Missing WLE08 coral X + 275-yard orange-flagged NOAA buoy ruler
  b9Missing0: 55.20,
  b9Buoy0: 60.90,    // "nearest flagged NOAA buoy sat 275 yards away" ~61.55 -> 65.43 s

  // Near-Silence #2 before empty-water reveal (65.43 -> 66.35)
  hush2_0: 65.45,
  hush2_1: 66.28,

  // Beat 10 (65.55 -> 69.35): Low SE open-water empty-water sightline skimming sunlit 3-ft chop
  b10Empty: 65.65,

  // Beat 11 (69.35 -> 75.00): Full side-by-side fig01_vessels.png scale reveal held through 75.000 s
  b11Split0: 69.35,
};

export const SHOTS = [
  { id: 'B1',  t0: 0.00,  t1: 6.15 },
  { id: 'B2',  t0: 6.15,  t1: 11.95 },
  { id: 'B3',  t0: 11.95, t1: 21.55 },
  { id: 'B4',  t0: 21.55, t1: 28.45 },
  { id: 'B5',  t0: 28.45, t1: 35.85 },
  { id: 'B6',  t0: 35.85, t1: 42.85 },
  { id: 'B7',  t0: 42.85, t1: 47.45 },
  { id: 'B8',  t0: 47.45, t1: 54.95 },
  { id: 'B9',  t0: 54.95, t1: 65.55 },
  { id: 'B10', t0: 65.55, t1: 69.35 },
  { id: 'B11', t0: 69.35, t1: DUR + 1.0 },
];
