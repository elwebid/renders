// Single source of truth for films/ep06-scene-01/ ("Vanished in Plain Sight")
// 47.500 s · 1920x1080 · 24 fps · 108 BPM (BEAT = 0.5556 s)
// Synced word-for-word to user-provided studio voiceover (46.602 s, placed at VO_OFFSET = 0.055 s)
export const DUR = 47.5;
export const BPM = 108;
export const BEAT = 60 / BPM; // 0.5555556 s
export const VO_OFFSET = 0.055; // speech_start 0.145 s -> exact 0.200 s opening!

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ss = x => x * x * (3 - 2 * x);
export const eo = x => 1 - Math.pow(1 - x, 3);
export const eio = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const lerp = (a, b, k) => a + (b - a) * k;

// Continuous user-provided voiceover reference (loaded privately from out/user_vo.wav in mix.py)
export const VO = [
  { id: 'user_vo', t: VO_OFFSET, dur: 46.602, text: 'User-provided narration (audio/ep06-scene-01-vo.mp3)' },
];

// External SRT cues ONLY (NO burned-in bottom captions in video!) — synced to user VO (+0.055 s)
export const SUBS = [
  { t0: 0.18,  t1: 5.10,  text: "At 7:12 PM on August 10, 2024, in broad daylight on Lake Erie," },
  { t0: 5.36,  t1: 12.22, text: "a 45-foot luxury yacht cruising at 25 miles per hour slammed into something completely invisible." },
  { t0: 12.74, t1: 15.46, text: "The sudden jolt threw the captain straight off the helm." },
  { t0: 15.80, t1: 20.00, text: "When his nephew leaned over the side, he saw a two-foot square of solar panels" },
  { t0: 20.02, t1: 22.52, text: "jammed deep inside their starboard propeller pod." },
  { t0: 22.92, t1: 29.12, text: "They had just split a $186,000 federal government robot boat clean in two." },
  { t0: 29.80, t1: 32.86, text: "And here's the part investigators could barely believe:" },
  { t0: 33.34, t1: 38.84, text: "the NOAA pilot assigned to watch that boat from home had no idea it had been hit," },
  { t0: 38.86, t1: 43.26, text: "until the U.S. Coast Guard called his phone 34 minutes later." },
  { t0: 43.50, t1: 46.75, text: "How does a government drone boat vanish in plain sight?" },
];

// Visual, narrative & audio cue timestamps locked to exact word timings of user VO (+0.055 s)
export const T = {
  // S1: 0.00 -> 5.30 (Frame 1 immediate motion thumbnail match: broad daylight Lake Erie)
  s2: 5.30,          // Low wave-crest sightline ("a 45-foot luxury yacht..." at 5.42 s)
  s3: 12.20,         // HARD CUT ON IMPACT (right after "invisible." at 12.18 s, into 0.62 s pause before v03!)
  s4: 15.70,         // Space #2: Underwater Volvo Penta IPS pods ("When his nephew leaned over..." at 15.86 s)
  s5: 22.00,         // EXACT 0:22 CLEAN CUT -> assets/fig04_conjoined.png (on "propeller pod." at 21.72–22.44 s)
  s5Hero: 24.00,     // Punches "$186,000 USV SPLIT IN TWO" right on spoken "$186,000" (24.10 s)
  hush1_0: 29.06,    // Near-Silence #1 across exact 0.80 s natural pause (29.06 -> 29.86 s)
  hush1_1: 29.85,
  s6: 30.00,         // EXACT 0:30 CLEAN CUT -> assets/fig05_haulout.png (right on "here's the part"!)
  s7: 34.40,         // Space #3: NOAA pilot's dark home workstation (before "watch that boat from home" at 35.15–36.48 s)
  deskMove0: 39.55,  // Fast lateral track onto smartphone
  deskMove1: 40.30,
  callStart: 40.33,  // Coral-red Coast Guard call ring & buzz right on spoken "called" (40.34 s)
  silentLabel: 40.15,// "34 MINUTES SILENT" holds 40.15 -> 43.16 s (3.01 s)
  hush2_0: 43.24,    // Near-Silence #2 before closing question ("How" at ~43.5 s)
  hush2_1: 43.78,
  s8: 43.30,         // Bookend return to broad-daylight choppy Lake Erie
  finalPing: 44.10,  // Final radial sonar ping as USV drops behind wave crest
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

// Live two-renderer scan wipes between 3D shots (HARD CUT on impact at 12.20 & archival cuts at 22.00 / 30.00!)
export const WIPES = [
  { t: T.s2, d: 0.44 }, // S1 -> S2
  { t: T.s4, d: 0.44 }, // S3 -> S4
  { t: T.s7, d: 0.44 }, // S6 -> S7
  { t: T.s8, d: 0.44 }, // S7 -> S8
];

export const shotAt = t => SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
