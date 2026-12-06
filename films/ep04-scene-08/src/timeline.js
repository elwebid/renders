// Single source of truth for Episode 4, Scene 8: "The Warning on Dive 80"
// 34.50 s (828 frames @ 24 fps, strictly < 35 s), 100 BPM F Minor (BEAT = 0.600 s)
// Synchronized exactly to measured en-US-BrianMultilingualNeural (+14%) dur.json & words.json.

export const W = 1920;
export const H = 1080;
export const FPS = 24;
export const BPM = 100;
export const BEAT = 60 / BPM; // 0.600 s (exact 1-beat pause on "strain gauges—")
export const FILM_DUR = 34.50;
export const DUR = FILM_DUR;

// Measured VO clips (from voice/wav/dur.json + Whisper words.json)
export const VO = [
  { id: 'v01', t: 0.200,  dur: 1.799, text: "Titan wasn't an ocean mystery." },
  { id: 'v02', t: 2.250,  dur: 2.961, text: 'Its hull warned the operators with a loud bang on Dive 80' },
  { id: 'v03', t: 5.800,  dur: 2.470, text: 'and permanent shifts in its own strain gauges—' },
  // Near-Silence #1 (exact 0.600 s = 1 beat): 8.300 -> 8.900 s
  { id: 'v04', t: 9.450,  dur: 3.747, text: 'and flawed analysis kept it diving until the safety margin hit zero.' },
  // Near-Silence #2 (13.350 -> 15.150 s) + Zero-VO Closing Thesis Flash (15.150 -> 19.650 s)
  { id: 'v05', t: 19.900, dur: 2.729, text: 'Next, we put all four closed reports side by side—' },
  { id: 'v06', t: 22.900, dur: 2.895, text: 'Bayesian, Dali, Flight 1282, and Titan—' },
  { id: 'v07', t: 26.300, dur: 4.250, text: 'to expose the exact three engineering flaws repeating across every single one.' },
];

// Single-line English subtitle cues (synced to VO + words.json; absent during S4 Closing Thesis)
// Every cue <= 68 chars, held >= 2.07 s, zero overlaps
export const SUBS = [
  { t0: 0.080,  t1: 2.150,  text: "Titan wasn't an ocean mystery." },
  { t0: 2.200,  t1: 5.550,  text: 'Its hull warned the operators with a loud bang on Dive 80' },
  { t0: 5.720,  t1: 8.850,  text: 'and permanent shifts in its own strain gauges—' },
  { t0: 9.350,  t1: 13.850, text: 'and flawed analysis kept it diving until the safety margin hit zero.' },
  { t0: 19.750, t1: 22.800, text: 'Next, we put all four closed reports side by side—' },
  { t0: 22.840, t1: 26.150, text: 'Bayesian, Dali, Flight 1282, and Titan—' },
  { t0: 26.200, t1: 28.600, text: 'to expose the exact three engineering flaws' },
  { t0: 28.620, t1: 31.600, text: 'repeating across every single one.' },
];

// Master key cue timestamps (seconds)
export const T = {
  // Shot 1: Abyssal Titan — Dive 80 Bang (0.00 -> 5.65 s)
  s1Start: 0.00,
  srcIn: 0.85,
  bang: 4.00,       // "loud bang" (v02 @ 2.25 + 1.76 = 4.01 s)

  // Shot 2: Macro 5-Layer Wall & Bonded Strain-Gauge Array (5.65 -> 9.45 s)
  c2: 5.65,         // live scan wipe into S2
  shift: 6.30,      // "permanent shifts" (v03 @ 5.80 + 0.50 = 6.30 s)
  hush1_0: 8.30,    // Near-Silence #1 start (exact 0.600 s pause)
  hush1_1: 8.90,    // Near-Silence #1 end
  jCut1: 9.12,      // J-cut #1: abyssal hydrostatic pressure swell before S3 wipe

  // Shot 3: Dive 80 -> 88 Margin Collapse & Implosion (9.45 -> 15.15 s)
  c3: 9.45,         // live scan wipe back into Space #1
  diveCount0: 9.75, // Dive 80 -> 88 rapid counter start
  diveCount1: 12.25,// Reaches Dive 88
  zero: 12.70,      // "zero." (v04 @ 9.45 + 3.22 = 12.67 s) -> MARGIN: 0 + 3-lobe implosion
  hush2_0: 13.35,   // Near-Silence #2 start
  hush2_1: 15.15,   // Near-Silence #2 end

  // Shot 4: Zero-VO Closing Thesis Flash (15.15 -> 19.65 s = 4.50 s)
  c4: 15.15,        // hard cut (+ L-cut composite resonance ring across cut)
  thesis1: 15.20,   // "THE WARNING HAPPENED ON DIVE 80." (writes 15.20 -> 15.56, held 4.08 s)
  thesisPing: 15.55,// radial ping on implosion echo
  thesis2: 15.75,   // "THE DATA WAS MISREAD." (writes 15.75 -> 16.08, held 3.56 s)
  thesisSub: 16.05, // "MIR-25-36 · CG1788361" (held 3.26 s)
  jCut2: 19.30,     // J-cut #2: quad-radar survey sweep swell before S5 cut

  // Shot 5: Episode 5 Bridge — 4 Closed Reports Side-by-Side (19.65 -> 34.50 s)
  c5: 19.65,        // hard vertical sonar cut into Space #4
  bay1: 22.90,      // "Bayesian" (v06 @ 22.90 + 0.00)
  bay2: 23.30,      // "Dali" (v06 @ 22.90 + 0.38)
  bay3: 24.12,      // "Flight 1282" (v06 @ 22.90 + 1.22)
  bay4: 25.28,      // "Titan" (v06 @ 22.90 + 2.38)
  flaw1: 27.40,     // "three" (v07 @ 26.30 + 1.10)
  flaw2: 27.82,     // "engineering" (v07 @ 26.30 + 1.50)
  flaw3: 28.22,     // "flaws" (v07 @ 26.30 + 1.92)
  finalPing: 30.70, // final quad-bay radial ping after v07 finishes
};

export const SHOTS = [
  { id: 'S1', t0: 0.00,  t1: T.c2 },
  { id: 'S2', t0: T.c2,  t1: T.c3 },
  { id: 'S3', t0: T.c3,  t1: T.c4 },
  { id: 'S4', t0: T.c4,  t1: T.c5 },
  { id: 'S5', t0: T.c5,  t1: FILM_DUR + 1 },
];

// Live 2-renderer scan wipes between S1->S2 and S2->S3 (S3->S4 is hard cut; S4->S5 is hard vertical sonar cut)
export const WIPES = [
  { t: T.c2, d: 0.40 },
  { t: T.c3, d: 0.40 },
];

export const SOURCE_CREDIT = 'Sources: NTSB MIR-25-36 · USCG MBI CG1788361';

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
export const lerp = (a, b, k) => a + (b - a) * k;
export const wob = (t, f, s) =>
  Math.sin(t * f + s) * 0.6 +
  Math.sin(t * f * 2.31 + s * 1.7) * 0.3 +
  Math.sin(t * f * 4.7 + s * 0.3) * 0.1;

export function shotAt(t) {
  return SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
}

export function buildEvents() {
  const ev = [
    // S1: Dive 80 Bang
    { t: 0.04, type: 'coldopen' },
    { t: 0.64, type: 'ping', k: 0, pan: -0.35 },
    { t: 1.84, type: 'ping', k: 1, pan: 0.05 },
    { t: 3.04, type: 'ping', k: 2, pan: 0.30 },
    { t: T.bang, type: 'dive80_bang', pan: -0.10 },

    // S2: Macro Strain Gauges
    { t: T.c2, type: 'wipe', id: 's1_s2' },
    { t: T.shift, type: 'strain_shift', pan: 0.10 },
    { t: T.hush1_0, type: 'hush1' },
    { t: 8.55, type: 'ping_hi', pan: 0.15 },
    { t: T.jCut1, type: 'jcut_pressure' },

    // S3: Dive 80 -> 88 Margin Collapse
    { t: T.c3, type: 'wipe', id: 's2_s3' },
    { t: T.zero, type: 'implode' },
    { t: T.hush2_0, type: 'hush2' },

    // S4: Closing Thesis Flash (Zero VO)
    { t: T.c4, type: 'cut_thesis' },
    { t: T.thesis1, type: 'thesis1', pan: 0.05 },
    { t: T.thesisPing, type: 'thesisping', pan: -0.25 },
    { t: T.thesis2, type: 'thesis2', pan: 0.05 },
    { t: T.jCut2, type: 'jcut_quad' },

    // S5: Episode 5 Bridge (Four Closed Reports)
    { t: T.c5, type: 'quad_cut' },
    { t: T.bay1, type: 'bay_ping', k: 0, pan: -0.55 },
    { t: T.bay2, type: 'bay_ping', k: 1, pan: -0.18 },
    { t: T.bay3, type: 'bay_ping', k: 2, pan: 0.18 },
    { t: T.bay4, type: 'bay_ping', k: 3, pan: 0.55 },
    { t: T.flaw1, type: 'flaw_lock', k: 0, pan: -0.20 },
    { t: T.flaw2, type: 'flaw_lock', k: 1, pan: 0.00 },
    { t: T.flaw3, type: 'flaw_lock', k: 2, pan: 0.20 },
    { t: T.finalPing, type: 'final_ping' },
  ];

  // 9 rapid dive-cycle telemetry ticks across Dive 80 -> 88 (S3)
  for (let i = 0; i < 9; i++) {
    ev.push({ t: +(lerp(T.diveCount0, T.diveCount1, i / 8)).toFixed(3), type: 'dive_tick', k: i });
  }

  for (const v of VO) {
    ev.push({ t: v.t, type: 'vo', id: v.id, dur: v.dur, text: v.text });
  }
  ev.sort((a, b) => a.t - b.t);
  return ev;
}
