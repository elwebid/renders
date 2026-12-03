// Single source of truth for Episode 4, Scene 1 ("Eight Dives Earlier")
// 45.0 s · 24 fps · 100 BPM (1 beat = 0.60 s = exact ellipsis pause duration!)
export const DUR = 45.0;
export const BPM = 100;
export const BEAT = 60 / BPM; // 0.60 s

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ss = x => x * x * (3 - 2 * x);
export const eo = x => 1 - Math.pow(1 - x, 3);
export const eio = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const lerp = (a, b, k) => a + (b - a) * k;

// Exact voice clips locked to measured en-US-BrianMultilingualNeural (+14%) wav durations:
//   v01: 2.840  v02: 2.460  v03: 10.209  v04: 10.198  v05: 2.072  v06: 5.333  v07: 6.580
//   Start at 0.200 s (no silent intro); exact 0.600 s pause at "..."!
export const VO = [
  { id: 'v01', t: 0.200,  dur: 2.840,  text: "The OceanGate Titan didn't start failing on Dive 88..." },
  { id: 'v02', t: 3.640,  dur: 2.460,  text: "it was already splitting apart eight dives earlier." },
  { id: 'v03', t: 6.500,  dur: 10.209, text: "At 10:47 and 27 seconds on June 18, 2023, Titan sent its final message from 3,341 meters down: 'dropped two wts.'" },
  { id: 'v04', t: 17.060, dur: 10.198, text: "Six seconds later, at 10,978 feet, its tracking ping vanished under 4,800 pounds per square inch of ocean pressure, killing all five people aboard." },
  { id: 'v05', t: 28.050, dur: 2.072,  text: "Headlines blamed the game controller." },
  { id: 'v06', t: 31.250, dur: 5.333,  text: "But when the NTSB released its final report, MIR-25-36," },
  { id: 'v07', t: 37.200, dur: 6.580,  text: "lab testing of the wreckage revealed a far more chilling physical smoking gun—hidden between the hull's five carbon-fiber layers." },
];

// Single-line English subtitle cues (burned in + exported identically to subtitles_en.srt)
export const SUBS = [
  { t0: 0.14,  t1: 3.44,  text: "The OceanGate Titan didn't start failing on Dive 88..." },
  { t0: 3.58,  t1: 6.40,  text: "it was already splitting apart eight dives earlier." },
  { t0: 6.45,  t1: 11.20, text: "At 10:47 and 27 seconds on June 18, 2023," },
  { t0: 11.25, t1: 16.90, text: "Titan sent its final message from 3,341 meters down: 'dropped two wts.'" },
  { t0: 17.00, t1: 20.55, text: "Six seconds later, at 10,978 feet," },
  { t0: 20.60, t1: 25.35, text: "its tracking ping vanished under 4,800 pounds per square inch of ocean pressure," },
  { t0: 25.40, t1: 27.72, text: "killing all five people aboard." },
  { t0: 27.95, t1: 30.80, text: "Headlines blamed the game controller." },
  { t0: 31.18, t1: 37.00, text: "But when the NTSB released its final report, MIR-25-36," },
  { t0: 37.14, t1: 41.28, text: "lab testing of the wreckage revealed a far more chilling physical smoking gun—" },
  { t0: 41.32, t1: 44.65, text: "hidden between the hull's five carbon-fiber layers." },
];

// Key narrative, visual & musical cue timestamps
export const T = {
  // Shot 1: Cold Open (0.00 -> 3.64) — Frame 1 IN MOTION matching thumbnail
  rewind0: 3.040,   // exact 0.600 s ellipsis pause: reverse sonar scan Dive 88 -> Dive 80
  rewind1: 3.640,

  // Shot 2: Dive 80 Origin (3.64 -> 9.20) — side tracking orbit, counter 88 -> 80
  s2: 3.640,
  diveCount0: 3.70,
  diveCount1: 5.35,

  // Shot 3: "Dropped Two Wts" at 3,341 M (9.20 -> 17.00) — live scan wipe in, low under-skid chase
  s3: 9.20,
  dropWts: 15.60,   // "dropped two weights" at 15.76 s: twin ballast drop + warm amber acoustic uplink!

  // Shot 4: 4,800 PSI Hydrostatic Compression & Implosion (17.00 -> 27.80) — live scan wipe in, handheld
  s4: 17.00,
  cd0: 17.20,       // 6-second countdown 10:47:27 -> 10:47:33 NDT
  cd1: 21.38,
  pingLost: 21.38,  // "vanished" at 21.38 s
  implode: 22.85,   // "4,800 pounds per square inch" -> instantaneous 3-lobe wireframe implosion!
  hush1_0: 24.95,   // Near-Silence #1 across "killing all five people aboard."
  hush1_1: 27.75,

  // Shot 5: Space #2 — Unbranded 3D Wireless Gamepad Evidence Turntable (27.80 -> 31.10) — hard contrast cut
  s5: 27.80,
  dismiss: 29.85,   // crimson dismissal strike before MIR-25-36 wipe

  // Shot 6: Space #3 — Macro 5-Layer Carbon-Fiber Wall Lab Specimen (31.10 -> 45.00) — live scan wipe in
  s6: 31.10,
  ctSweep0: 33.85,  // ultrasonic CT beam sweeps specimen on "MIR-25-36"
  ctSweep1: 36.45,
  hush2_0: 36.55,   // Near-Silence #2 breath right before "smoking gun"
  delamOpen: 39.85, // 5 carbon-fiber layers physically separate radially exposing glowing crack!
  finalPing: 41.35, // deep ultrasonic radial ping on "hidden between the hull's five carbon-fiber layers."
  fade0: 44.35,     // gentle breath at very end (never black frames!)
};

export const SHOTS = [
  { id: 'S1', t0: 0.00,  t1: T.s2 },
  { id: 'S2', t0: T.s2,  t1: T.s3 },
  { id: 'S3', t0: T.s3,  t1: T.s4 },
  { id: 'S4', t0: T.s4,  t1: T.s5 },
  { id: 'S5', t0: T.s5,  t1: T.s6 },
  { id: 'S6', t0: T.s6,  t1: DUR + 1.0 },
];

// Live two-renderer radar scan wipes (1 px bright leading edge)
export const WIPES = [
  { t: T.s3, d: 0.46 }, // S2 -> S3 (Dive 80 side orbit -> Low under-skid 3,341 m chase)
  { t: T.s4, d: 0.46 }, // S3 -> S4 (Ballast release -> Tight handheld 4,800 psi compression)
  { t: T.s6, d: 0.48 }, // S5 -> S6 (Gamepad evidence chamber -> Macro 5-layer lab specimen)
];

export const shotAt = t => SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
