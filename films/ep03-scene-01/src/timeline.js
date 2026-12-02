// Single source of truth for Episode 3, Scene 1 ("Four Missing Bolts")
// 45.0 s · 24 fps · 100 BPM (1 beat = 0.60 s = exact ellipsis pause duration!)
export const DUR = 45.0;
export const BPM = 100;
export const BEAT = 60 / BPM; // 0.60 s

// Exact voice clips locked to measured en-US-BrianMultilingualNeural (+10%) wav durations:
//   v01: 5.241  v02: 3.962  v03: 5.149  v04: 4.401  v05: 6.576  v06: 8.714  v07: 2.679  v08: 2.823
//   Start at 0.200 s (no silent intro); exact 0.600 s pauses at both "..." ellipses!
export const VO = [
  { id: 'v01', t: 0.200, dur: 5.241, text: 'Four critical bolts were missing from this brand-new Boeing 737 the day it left the factory...' },
  { id: 'v02', t: 6.041, dur: 3.962, text: 'and yet it flew 153 normal flights without a single warning.' },
  { id: 'v03', t: 10.383, dur: 5.149, text: 'Then, six minutes after takeoff from Portland at 14,830 feet,' },
  { id: 'v04', t: 15.682, dur: 4.401, text: 'a 63-pound section of the cabin wall tore straight off beside Row 26.' },
  { id: 'v05', t: 20.563, dur: 6.576, text: 'Every single one of the 177 people on board survived—largely because seat 26A was empty.' },
  { id: 'v06', t: 27.689, dur: 8.714, text: 'When the NTSB released its final report, AIR-25-04, investigators solved the strangest paradox of the entire case:' },
  { id: 'v07', t: 36.623, dur: 2.679, text: 'what held an unbolted door shut for two months...' },
  { id: 'v08', t: 39.902, dur: 2.823, text: 'and why did it suddenly let go on Flight 154?' },
];

// Single-line English subtitle cues (burned in + exported identically to subtitles_en.srt)
export const SUBS = [
  { t0: 0.12,  t1: 5.96,  text: 'Four critical bolts were missing from this brand-new Boeing 737 the day it left the factory...' },
  { t0: 6.00,  t1: 10.32, text: 'and yet it flew 153 normal flights without a single warning.' },
  { t0: 10.35, t1: 15.64, text: 'Then, six minutes after takeoff from Portland at 14,830 feet,' },
  { t0: 15.67, t1: 20.44, text: 'a 63-pound section of the cabin wall tore straight off beside Row 26.' },
  { t0: 20.50, t1: 27.42, text: 'Every single one of the 177 people on board survived—largely because seat 26A was empty.' },
  { t0: 27.58, t1: 33.08, text: 'When the NTSB released its final report, AIR-25-04,' },
  { t0: 33.10, t1: 36.58, text: 'investigators solved the strangest paradox of the entire case:' },
  { t0: 36.60, t1: 39.84, text: 'what held an unbolted door shut for two months...' },
  { t0: 39.87, t1: 44.50, text: 'and why did it suddenly let go on Flight 154?' },
];

// Key narrative & musical cue timestamps
export const T = {
  // Shot 1: Cold Open (0.0 -> 5.95) — Frame 1 IN MOTION matching thumbnail
  titleIn: 0.15,
  rewind0: 5.38,  // 0.60 s ellipsis #1: reverse radar scan sweeps tail -> nose, closing plug back flush!
  rewind1: 6.04,

  // Shot 2: 153 Normal Flights (5.95 -> 10.25) — smooth side tracking profile
  s2: 5.95,
  count0: 6.20,   // odometer 001 -> 153 locked to "153 normal flights"
  count1: 8.15,

  // Shot 3: Portland Climb to 14,830 ft (10.25 -> 15.65) — live scan wipe in, low underwing chase
  s3: 10.25,
  altReach: 13.85, // climb trace crosses 14,830 FT threshold on "14,830 feet"

  // Shot 4: The Blowout Close-Up (15.65 -> 20.45) — hard cut on impact, handheld shake
  s4: 15.65,
  tear0: 17.55,   // "tore straight off" (word at 17.80): plug translates up & rips radially outward!
  tearPeak: 18.25,

  // Shot 5: 3D Cabin Interior Cutaway (20.45 -> 27.50) — live scan wipe into Space #2
  s5: 20.45,
  seat26A: 24.90, // lateral track locks on hollow warm Seat 26A beside open breach ("seat 26A was empty" at 25.42)
  hush1_0: 25.40, // Near-Silence #1
  hush1_1: 27.45,

  // Shot 6: Forensic Doorframe Orbit -> Paradox Pull-Back (27.50 -> 45.00) — live scan wipe back outside
  s6: 27.50,
  bolt1: 28.10,   // 4 crimson bolt-hole reticles lock on sequentially on the beat
  bolt2: 28.70,
  bolt3: 29.30,
  bolt4: 29.90,
  reportIn: 30.20, // "AIR-25-04" spoken at 30.43
  pull0: 34.80,   // begin grand pull-back and up to whole climbing 737 silhouette
  hush2_0: 39.25, // Near-Silence #2 on exact 0.60 s ellipsis #2!
  finalPing: 39.65, // Deep radial ping blooms across the entire aircraft & terrain
  q1In: 36.60,    // closing paradox line 1 ("what held an unbolted door shut for two months...")
  q2In: 39.85,    // closing paradox line 2 ("and why did it suddenly let go on Flight 154?")
  fade0: 44.35,   // subtle breath at very end (never black frames!)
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
  { t: T.s3, d: 0.46 }, // S2 -> S3 (Cruise -> Low PDX climb chase)
  { t: T.s5, d: 0.48 }, // S4 -> S5 (Exterior blowout -> 3D Cabin Row 26A interior)
  { t: T.s6, d: 0.48 }, // S5 -> S6 (Interior -> Exterior forensic bolt-hole orbit)
];

export const shotAt = t => SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
