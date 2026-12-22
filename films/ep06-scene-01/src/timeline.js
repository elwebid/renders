// Single source of truth for films/ep06-scene-01/ ("Vanished in Plain Sight")
// 45.000 s · 1920x1080 · 24 fps · 108 BPM (BEAT = 0.5556 s)
// Word-for-word narration synced to measured en-US-BrianMultilingualNeural (+4%) clips
export const DUR = 45.0;
export const BPM = 108;
export const BEAT = 60 / BPM; // 0.5555556 s

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ss = x => x * x * (3 - 2 * x);
export const eo = x => 1 - Math.pow(1 - x, 3);
export const eio = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const lerp = (a, b, k) => a + (b - a) * k;

// Exact voiceover clips (0.200 s lead-in; 0.70–0.74 s dramatic pauses before key reveals!)
//   v01: 5.964  v02: 5.948  v03: 2.375  v04: 6.912  v05: 5.306  v06: 3.135  v07: 7.907  v08: 2.919
export const VO = [
  { id: 'v01', t: 0.200,  dur: 5.964, text: "At 7:12 PM on August 10, 2024, in broad daylight on Lake Erie," },
  { id: 'v02', t: 6.350,  dur: 5.948, text: "a 45-foot luxury yacht cruising at 25 miles per hour slammed into something completely invisible." },
  { id: 'v03', t: 13.000, dur: 2.375, text: "The sudden jolt threw the captain off the helm." },
  { id: 'v04', t: 15.600, dur: 6.912, text: "When his nephew looked over the side, he saw a two-foot square of solar panels jammed deep inside their starboard propeller pod." },
  { id: 'v05', t: 22.800, dur: 5.306, text: "They had just split a 186,000-dollar federal government robot boat clean in two." },
  { id: 'v06', t: 28.850, dur: 3.135, text: "And here is the part investigators could barely believe:" },
  { id: 'v07', t: 32.250, dur: 7.907, text: "the NOAA pilot assigned to watch that boat from home had no idea it had been hit, until the U.S. Coast Guard called his phone 34 minutes later." },
  { id: 'v08', t: 40.880, dur: 2.919, text: "How does a government drone boat vanish in plain sight?" },
];

// External SRT cues ONLY (NO burned-in bottom captions in video!)
export const SUBS = [
  { t0: 0.16,  t1: 6.20,  text: "At 7:12 PM on August 10, 2024, in broad daylight on Lake Erie," },
  { t0: 6.30,  t1: 12.40, text: "a 45-foot luxury yacht cruising at 25 miles per hour slammed into something completely invisible." },
  { t0: 12.95, t1: 15.48, text: "The sudden jolt threw the captain off the helm." },
  { t0: 15.56, t1: 19.65, text: "When his nephew looked over the side, he saw a two-foot square of solar panels" },
  { t0: 19.68, t1: 22.62, text: "jammed deep inside their starboard propeller pod." },
  { t0: 22.75, t1: 28.20, text: "They had just split a $186,000 federal government robot boat clean in two." },
  { t0: 28.80, t1: 32.08, text: "And here is the part investigators could barely believe:" },
  { t0: 32.20, t1: 36.45, text: "the NOAA pilot assigned to watch that boat from home had no idea it had been hit," },
  { t0: 36.48, t1: 40.28, text: "until the U.S. Coast Guard called his phone 34 minutes later." },
  { t0: 40.84, t1: 44.30, text: "How does a government drone boat vanish in plain sight?" },
];

// Visual, narrative & audio cue timestamps
export const T = {
  // S1: 0.00 -> 6.15 (Frame 1 immediate motion thumbnail match: broad daylight Lake Erie)
  s2: 6.15,          // Low wave-crest sightline (USV hiding in 3-ft wave trough)
  s3: 12.35,         // HARD CUT ON IMPACT (0.702 s dramatic pause 12.298 -> 13.000 before v03!)
  s4: 15.50,         // Space #2: Underwater Volvo Penta IPS pods w/ jammed 2-ft solar panel
  s5: 22.00,         // EXACT 0:22 CLEAN CUT -> assets/fig04_conjoined.png
  s5Hero: 23.85,     // Punches "$186,000 USV SPLIT IN TWO" right on spoken "$186,000" (23.92 s)
  hush1_0: 28.12,    // Near-Silence #1 across "..." pause (28.106 -> 28.850)
  hush1_1: 28.86,
  s6: 30.00,         // EXACT 0:30 CLEAN CUT -> assets/fig05_haulout.png
  s7: 33.80,         // Space #3: NOAA pilot's dark home workstation (before "from home" at 34.35 s)
  deskMove0: 37.35,  // Fast lateral track onto smartphone
  deskMove1: 38.05,
  callStart: 38.03,  // Coral-red Coast Guard call ring right on spoken "called" (38.03 s)
  silentLabel: 37.45,// "34 MINUTES SILENT" holds 37.45 -> 40.66 s (3.21 s)
  hush2_0: 40.16,    // Near-Silence #2 before closing question (40.157 -> 40.880)
  hush2_1: 40.88,
  s8: 40.80,         // Bookend return to broad-daylight choppy Lake Erie
  finalPing: 41.60,  // Final radial sonar ping as USV drops behind wave crest
};

export const SHOTS = [
  { id: 'S1', t0: 0.00,  t1: T.s2 },
  { id: 'S2', t0: T.s2,  t1: T.s3 },
  { id: 'S3', t0: T.s3,  t1: T.s4 },
  { id: 'S4', t0: T.s4,  t1: T.s5 },
  { id: 'S5', t0: T.s5,  t1: T.s6 },
  { id: 'S6', t0: T.s6,  t1: T.s7 },
  { id: 'S7', t0: T.s7,  t1: T.s8 },
  { id: 'S8', t0: T.s8,  t1: DUR + 1.0 },
];

// Live two-renderer scan wipes between 3D shots (HARD CUT on impact at 12.35 & archival cuts at 22.00 / 30.00!)
export const WIPES = [
  { t: T.s2, d: 0.44 }, // S1 -> S2
  { t: T.s4, d: 0.44 }, // S3 -> S4
  { t: T.s7, d: 0.44 }, // S6 -> S7
  { t: T.s8, d: 0.44 }, // S7 -> S8
];

export const shotAt = t => SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
