// The Unforecast Downburst (ep01-v2-scene-05) — Single source of truth timeline.
// 75 BPM, 4/4 -> 1 beat = 0.80 s, 1 bar = 3.20 s, DUR = 70.00 s (87.5 beats).
// film.js, tools/export.mjs, tools/cuecheck.mjs, and mix.py all read this exact grid.
export const BPM = 75, BEAT = 60 / BPM, DUR = 70.0;
export const b = n => +(n * BEAT).toFixed(4);

// Key visual & musical hits (seconds). Every hit sits on a beat or half-beat except hush1/hush2 breaths.
export const HIT = {
  lift0: b(3),          // 2.400  opening loupe lifts off Porticello / Lipari Sea plate
  drop1: b(6),          // 4.800  loupe drops onto MetArea III bulletin (DOC-01)
  dive1: b(6.5),        // 5.200  push into DOC-01 lens interior
  lineSea: b(8),        // 6.400  "SMOOTH TO SLIGHT SEAS" lights up
  lineStorm: b(11),     // 8.800  "THUNDERSTORMS" lights up
  lineWind: b(14.5),    // 11.600 "BEAUFORT FORCE 3-5 (GUSTS TO FORCE 6)" lights up
  pullCast: b(16),      // 12.800 forecast reading card lifts out to the right
  rise1: b(20.5),       // 16.400 rise out of DOC-01 lens
  lift1: b(22),         // 17.600 loupe lifts off DOC-01; glide right across Lipari Sea
  sectorOn: b(25),      // 20.000 Lipari Sea / MetArea III sector bracket lights on PLATE-01
  maibAcc: b(29),       // 23.200 DOC-02 "broadly accurate for general weather pattern" lights
  maibDown: b(39),      // 31.200 DOC-02 "localized convective downburst" lights
  ringDown: b(40),      // 32.000 orange ring locks onto "convective downburst"
  hush1: 34.40,         // 34.400 Silence 1 begins (1.60 s breath before hurricane contrast)
  hurrHold: b(45),      // 36.000 wide synoptic hurricane plate (PLATE-03) scale callout
  drop2: b(48),         // 38.400 loupe drops onto NOAA marine rain-shaft negative (PLATE-04)
  develop: b(48.5),     // 38.800 negative -> positive luminous develop front
  dive2: b(49.5),       // 39.600 signature push through loupe into marine downburst photo space
  enter: b(51.5),       // 41.200 full-frame inside NOAA marine downburst photograph space
  vecPlunge: b(51.5),   // 41.200 Stage 01: vertical rain-cooled plunge arrows descend
  vecImpact: b(55.5),   // 44.400 Stage 02: sea-surface impact shock ring ("slams into the water")
  vecJet: b(57.5),      // 46.000 Stage 03: tight horizontal outflow jet ("explodes outward")
  rise2: b(66),         // 52.800 rise out of photograph space
  lift2: b(67.5),       // 54.000 loupe lifts off PLATE-04
  hush2: 55.20,         // 55.200 Silence 2 begins (1.60 s hush before warning verdict)
  compare: b(71),       // 56.800 two records side by side: MetArea III forecast vs Lipari Sea warning
  verdict: b(73.5),     // 58.800 "NONE ISSUED" strikes in signal orange with low D chord
  pullBack: b(78),      // 62.400 pull back to full brushed-aluminium light table
  index: b(79),         // 63.200 archive index rows fly off table objects
  endCard: b(81),       // 64.800 left-aligned MAIB documentation card (held 5.20 s)
  dimTable: b(85.5),    // 68.400 light table dims gently leaving NONE ISSUED & card luminous
};

// Narration placements (en-US-BrianMultilingualNeural, -4%); durations read from voice/out/dur.json
export const VOICE = [
  { id: 'v01', t: b(1),    text: 'Before midnight on August 18, the Mediterranean off Porticello was calm—smooth to slight seas under a general forecast of thunderstorms and moderate north-westerly breezes, Beaufort force 3 to 5, with occasional gusts to force 6.' },
  { id: 'v02', t: b(24),   text: "According to the MAIB's meteorological analysis, the forecasts for MetArea III were broadly accurate for the general weather pattern." },
  { id: 'v03', t: b(36),   text: 'What they did not—and practically could not—pinpoint was a localized convective downburst.' },
  { id: 'v04', t: b(45),   text: 'Unlike a wide hurricane that builds over days, a downburst happens when rain-cooled air plunges vertically out of a storm cell, slams into the water, and explodes outward in a tight, horizontal jet.' },
  { id: 'v05', t: b(71),   text: 'No specific severe wind warning was issued for the Lipari Sea that night.' },
];

// Single-language English burned-in subtitles: concise single lines (< 1480 px at IBM Plex Sans 500 32 px),
// split at natural spoken clause pauses using Whisper words.json timestamps.
export const SUBS = [
  { id: 'S1a', line: 'v01', en: 'Before midnight on August 18, the Mediterranean off Porticello was calm—' },
  { id: 'S1b', line: 'v01', from: 'smooth', en: 'smooth to slight seas under a general forecast of thunderstorms' },
  { id: 'S1c', line: 'v01', from: 'moderate', en: 'and moderate north-westerly breezes, Beaufort force 3 to 5,' },
  { id: 'S1d', line: 'v01', from: 'with', en: 'with occasional gusts to force 6.' },
  { id: 'S2a', line: 'v02', en: "According to the MAIB's meteorological analysis," },
  { id: 'S2b', line: 'v02', from: 'forecasts', en: 'the forecasts for MetArea III were broadly accurate for the general weather pattern.' },
  { id: 'S3',  line: 'v03', en: 'What they did not—and practically could not—pinpoint was a localized convective downburst.' },
  { id: 'S4a', line: 'v04', en: 'Unlike a wide hurricane that builds over days,' },
  { id: 'S4b', line: 'v04', from: 'downburst', en: 'a downburst happens when rain-cooled air plunges vertically out of a storm cell,' },
  { id: 'S4c', line: 'v04', from: 'slams', en: 'slams into the water, and explodes outward in a tight, horizontal jet.' },
  { id: 'S5',  line: 'v05', en: 'No specific severe wind warning was issued for the Lipari Sea that night.' },
];
