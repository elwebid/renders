// Single source of truth for Episode 3, Scene 8: "One Flight of Physics"
// 34.50 s (828 frames @ 24 fps, strictly < 35 s), 100 BPM C Minor (BEAT = 0.600 s)
// Synchronized exactly to measured en-US-BrianMultilingualNeural (+10%) durations.

export const W = 1920;
export const H = 1080;
export const FPS = 24;
export const BPM = 100;
export const BEAT = 60 / BPM; // 0.600 s (exact 1-beat pause on "153 flights...")
export const FILM_DUR = 34.50;

// Measured VO clips (from voice/wav/dur.json + Whisper words.json)
export const VO = [
  { id: 'v01', t: 0.200, dur: 4.011, text: 'Two strokes of pure luck prevented a tragedy on Flight 1282:' },
  { id: 'v02', t: 4.450, dur: 2.043, text: 'seat 26A was empty,' },
  { id: 'v03', t: 6.750, dur: 5.018, text: 'and the plug cleared its pads at 14,830 feet instead of 35,000.' },
  { id: 'v04', t: 12.250, dur: 2.700, text: 'Physics bought Boeing 153 flights...' },
  // Exact 0.600 s ellipsis pause (Near-Silence #1): 14.950 -> 15.550 s
  { id: 'v05', t: 15.550, dur: 2.790, text: 'until millimeter creep spent the last of the margin.' },
  // Zero-VO Closing Thesis Flash: 18.600 -> 22.800 s (4.20 s)
  { id: 'v06', t: 23.000, dur: 3.712, text: 'Next, we go 3,346 meters underwater—' },
  { id: 'v07', t: 26.860, dur: 5.904, text: 'where NTSB forensics proved the OceanGate Titan hull was already splitting apart eight dives before it imploded.' },
];

// Single-line English subtitle cues (synced to VO + words.json; v07 split cleanly at 29.78 s)
// Every cue <= 63 chars, held >= 2.30 s, zero overlap, absent during Closing Thesis (18.60-22.80 s)
export const SUBS = [
  { t0: 0.080, t1: 4.380, text: 'Two strokes of pure luck prevented a tragedy on Flight 1282:' },
  { t0: 4.420, t1: 6.720, text: 'seat 26A was empty,' },
  { t0: 6.740, t1: 12.100, text: 'and the plug cleared its pads at 14,830 feet instead of 35,000.' },
  { t0: 12.160, t1: 15.460, text: 'Physics bought Boeing 153 flights...' },
  { t0: 15.500, t1: 18.560, text: 'until millimeter creep spent the last of the margin.' },
  { t0: 22.900, t1: 26.800, text: 'Next, we go 3,346 meters underwater—' },
  { t0: 26.820, t1: 29.780, text: 'where NTSB forensics proved the OceanGate Titan hull' },
  { t0: 29.800, t1: 33.400, text: 'was already splitting apart eight dives before it imploded.' },
];

// Master key cue timestamps (seconds)
export const T = {
  // Shot 1: Cabin Row 26 (0.00 - 6.75 s)
  s1Start: 0.00,
  srcIn: 0.35,
  seatPing: 4.45,        // "seat 26A was empty,"
  jCutWind: 6.40,        // J-cut #1: climb wind + LEAP-1B drone precede S2 wipe

  // Shot 2: Exterior Climbing 737-9 MAX (6.75 - 12.15 s)
  c2: 6.75,              // live scan wipe into S2
  plugClear: 7.40,       // "plug cleared its pads"
  alt14830: 8.45,        // "14,830 feet" crimson lock
  alt35000: 10.20,       // "instead of 35,000" cruise comparison highlight

  // Shot 3: Macro 3D Stop-Pad Creep Chamber (12.15 - 18.60 s)
  c3: 12.15,             // live scan wipe into S3
  creepStart: 12.35,
  pause1Start: 14.95,    // Exact 0.600 s Near-Silence #1 ("153 flights...")
  pause1Click: 15.05,
  pause1Ping: 15.20,
  pause1End: 15.55,
  padRelease: 17.55,     // Flight 154 clears top lip -> MARGIN: 0!
  pause2Start: 18.35,    // Near-Silence #2 begins right after "margin."

  // Shot 4: Closing Thesis Flash (18.60 - 22.80 s, zero VO)
  c4: 18.60,             // hard cut into dark breach freeze
  thesis1: 18.65,        // "153 FLIGHTS OF LUCK." (writes 18.65 -> 19.05, held 3.70 s)
  thesisPing: 18.95,     // radial ping on breach silhouette
  thesis2: 19.20,        // "ONE FLIGHT OF PHYSICS." (writes 19.20 -> 19.65, held 3.10 s)
  thesisSub: 19.35,      // "NTSB AIR-25-04"
  jCutDeep: 22.35,       // J-cut #2: abyssal hydrostatic rumble + low sonar ping

  // Shot 5: Episode 4 (OceanGate Titan at 3,346 m) + Clean End-Screen Space (22.80 - 34.50 s)
  c5: 22.80,             // hard vertical sonar cut straight to 3,346 m underwater
  titanPing1: 23.10,     // first abyssal sonar ping
  titanDelamScan: 28.90, // second sonar scan exposing Dive 80 hull delamination
  titanCrack: 30.10,     // "already splitting apart" composite acoustic snap
  titanBuckle: 31.10,    // "eight dives before it imploded" inward buckling echoes
  titanPingEnd: 32.95,   // final low sonar ping
  fadeOut: 34.05,        // subtle tail dip (never hard black-frame cut)
};

export const SHOTS = [
  { id: 'S1', t0: 0.00,  t1: T.c2 },
  { id: 'S2', t0: T.c2,  t1: T.c3 },
  { id: 'S3', t0: T.c3,  t1: T.c4 },
  { id: 'S4', t0: T.c4,  t1: T.c5 },
  { id: 'S5', t0: T.c5,  t1: FILM_DUR + 1 },
];

// Live 2-renderer scan wipes between S1->S2 and S2->S3 (S3->S4 is hard cut on impact; S4->S5 is hard vertical sonar cut)
export const WIPES = [
  { t: T.c2, d: 0.42 },
  { t: T.c3, d: 0.40 },
];

export const SOURCE_CREDIT = 'Source: NTSB AIR-25-04 (DCA24MA063)';

// Deterministic math & PRNG helpers
export function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ss = x => x * x * (3 - 2 * x);
export const eio = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const eo = x => 1 - Math.pow(1 - x, 3);
export const ei = x => x * x * x;
export const lerp = (a, b, k) => a + (b - a) * k;
export const wob = (t, f, s) =>
  Math.sin(t * f + s) * 0.6 +
  Math.sin(t * f * 2.31 + s * 1.7) * 0.3 +
  Math.sin(t * f * 4.7 + s * 0.3) * 0.1;

export function shotAt(t) {
  return SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
}

// Build mixer & cue events array (single source of truth for mix.py)
export function buildEvents() {
  const ev = [
    // S1: Cabin Row 26
    { t: 0.05, type: 'aislescan', pan: -0.25 },
    { t: 0.35, type: 'labeltick', pan: -0.40 },
    { t: 2.40, type: 'ping', k: 1, pan: 0.10 },
    { t: T.seatPing, type: 'seatping', pan: 0.20 },
    { t: T.jCutWind, type: 'jcut_wind' },

    // S2: Exterior Climbing 737-9 MAX
    { t: T.c2, type: 'wipe', id: 's1_s2' },
    { t: T.plugClear, type: 'plugclear', pan: -0.15 },
    { t: T.alt14830, type: 'alt14830', pan: 0.35 },
    { t: T.alt35000, type: 'alt35000', pan: 0.35 },

    // S3: Macro Stop-Pad Creep
    { t: T.c3, type: 'wipe', id: 's2_s3' },
    { t: T.creepStart, type: 'creep_start' },
    { t: T.pause1Start, type: 'hush1' },
    { t: T.pause1Click, type: 'ratchet_final', pan: 0.05 },
    { t: T.pause1Ping, type: 'ping_hi', pan: 0.15 },
    { t: T.pause1End, type: 'creep_resume' },
    { t: T.padRelease, type: 'pad_release', pan: 0.0 },
    { t: T.pause2Start, type: 'hush2' },

    // S4: Closing Thesis Flash
    { t: T.c4, type: 'cut_thesis' },
    { t: T.thesis1, type: 'thesis1', pan: 0.05 },
    { t: T.thesisPing, type: 'thesisping', pan: -0.20 },
    { t: T.thesis2, type: 'thesis2', pan: 0.05 },
    { t: T.jCutDeep, type: 'jcut_deep' },

    // S5: Episode 4 (Titan at 3,346 m)
    { t: T.c5, type: 'sonar_cut' },
    { t: T.titanPing1, type: 'sonar_ping', k: 1, pan: 0.22 },
    { t: 26.20, type: 'sonar_ping', k: 2, pan: 0.25 },
    { t: T.titanDelamScan, type: 'delam_scan', pan: 0.20 },
    { t: T.titanCrack, type: 'cf_crack', k: 1, pan: 0.24 },
    { t: T.titanCrack + 0.36, type: 'cf_crack', k: 2, pan: 0.20 },
    { t: T.titanCrack + 0.74, type: 'cf_crack', k: 3, pan: 0.28 },
    { t: T.titanBuckle, type: 'buckle_echo', pan: 0.22 },
    { t: T.titanPingEnd, type: 'sonar_ping', k: 3, pan: 0.18 },
  ];

  // Add discrete cyclic creep ticks during 12.40 -> 14.85 (153 cycles accelerated)
  for (let k = 0; k < 14; k++) {
    const tk = +(12.40 + k * 0.175).toFixed(3);
    ev.push({ t: tk, type: 'creep_tick', k, pan: +(-0.08 + 0.16 * (k / 13)).toFixed(2) });
  }
  // Final 4 high-tension creep ticks during 15.70 -> 17.30
  for (let k = 0; k < 4; k++) {
    ev.push({ t: +(15.70 + k * 0.42).toFixed(3), type: 'creep_tick_hi', k, pan: 0.04 });
  }

  for (const v of VO) {
    ev.push({ t: v.t, type: 'vo', id: v.id, dur: v.dur, text: v.text });
  }
  ev.sort((a, b) => a.t - b.t);
  return ev;
}
