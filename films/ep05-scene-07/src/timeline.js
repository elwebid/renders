// Single source of truth for Episode 5, Scene 7: "The Presence of Margin"
// 34.50 s (828 frames @ 24 fps, strictly < 35 s), 104 BPM E Minor -> Open E-add9
// Synchronized exactly to measured en-US-BrianMultilingualNeural (+10%) dur.json & words.json.

export const W = 1920;
export const H = 1080;
export const FPS = 24;
export const BPM = 104;
export const BEAT = 60 / BPM; // ~0.5769 s
export const FILM_DUR = 34.50;
export const DUR = FILM_DUR;

// Measured VO clips (from voice/wav/dur.json + Whisper words.json)
export const VO = [
  { id: 'v01', t: 0.250,  dur: 3.648, text: "Safety isn't the absence of failure—it's the presence of margin." },
  // Near-Silence #1: 3.950 -> 4.850 s (0.900 s) + Zero-VO Manifesto Flash (4.850 -> 9.550 s)
  { id: 'v02', t: 9.850,  dur: 6.045, text: 'If you want the full second-by-second reconstructions of Bayesian, Dali, Flight 1282, or Titan,' },
  { id: 'v03', t: 16.750, dur: 2.998, text: 'the complete Season 1 playlist is right here on screen.' },
  // Near-Silence #2: 19.850 -> 20.800 s (0.950 s)
  { id: 'v04', t: 21.400, dur: 1.712, text: 'Subscribe to Zero Margin,' },
  { id: 'v05', t: 23.350, dur: 8.402, text: 'and drop a closed NTSB, MAIB, AAIB, or ATSB report in the comments for Season 2.' },
];

// Single-line English subtitle cues (zero overlaps, every cue >= 1.98 s, absent in S2 Manifesto)
export const SUBS = [
  { t0: 0.150,  t1: 4.500,  text: "Safety isn't the absence of failure—it's the presence of margin." },
  { t0: 9.750,  t1: 12.300, text: 'If you want the full second-by-second reconstructions' },
  { t0: 12.320, t1: 16.350, text: 'of Bayesian, Dali, Flight 1282, or Titan,' },
  { t0: 16.650, t1: 20.350, text: 'the complete Season 1 playlist is right here on screen.' },
  { t0: 21.300, t1: 23.280, text: 'Subscribe to Zero Margin,' },
  { t0: 23.300, t1: 30.220, text: 'and drop a closed NTSB, MAIB, AAIB, or ATSB report' },
  { t0: 30.240, t1: 32.350, text: 'in the comments for Season 2.' },
];

// Master key cue timestamps (seconds, locked to Whisper words.json)
export const T = {
  dur: FILM_DUR,
  srcIn: 0.850,

  // Shot 1: Margin Datum Chamber (0.00 -> 4.85 s)
  absence: 1.230,   // "absence" (v01 @ 0.25 + 0.98)
  margin: 3.390,    // "margin." (v01 @ 0.25 + 3.14)
  hush1_0: 3.950,   // Near-Silence #1 start (0.90 s hush)
  hush1_1: 4.850,   // Near-Silence #1 end

  // Shot 2: Zero-VO Flash Manifesto (4.85 -> 9.55 s = 4.70 s)
  c2: 4.850,        // hard cut out of Near-Silence #1 (+ L-cut ring)
  manif1: 4.900,    // "SAFETY ISN'T THE ABSENCE OF FAILURE." (held 4.23 s >= 3.57 s)
  manifPing: 5.200, // soft manifesto radial ping
  manif2: 5.360,    // "IT'S THE PRESENCE OF MARGIN." (held 3.79 s >= 3.10 s)
  manifSub: 5.720,  // "ZERO MARGIN · SEASON 01" (held 3.45 s >= 2.77 s)
  jCut1: 9.150,     // J-cut #1 rising radar sweep swell

  // Shot 3: Four-Case Precision Radar Lineup (9.55 -> 16.45 s = 6.90 s)
  c3: 9.550,        // live 2-renderer scan wipe (0.42 s)
  bay1: 12.370,     // "Bayesian" (v02 @ 9.85 + 2.52)
  bay2: 13.450,     // "Dali" (v02 @ 9.85 + 3.60)
  bay3: 14.230,     // "Flight 1282" (v02 @ 9.85 + 4.38)
  bay4: 15.350,     // "Titan" (v02 @ 9.85 + 5.50)

  // Shot 4: High-Horizon Season 1 Fleet & End-Screen Void (16.45 -> 21.15 s = 4.70 s)
  c4: 16.450,       // live 2-renderer scan wipe (0.42 s)
  hush2_0: 19.850,  // Near-Silence #2 start (0.95 s hush)
  hush2_1: 20.800,  // Near-Silence #2 end
  jCut2: 20.750,    // J-cut #2 upper-band rescan swell

  // Shot 5: Upper-Band Rescan Rewrite & Season 2 Docket (21.15 -> 34.50 s = 13.35 s)
  c5: 21.150,       // upper-band rescan wave (y = 0..404 px only)
  ag1: 24.050,      // "NTSB" (v05 @ 23.35 + 0.70)
  ag2: 25.570,      // "MAIB" (v05 @ 23.35 + 2.22)
  ag3: 27.070,      // "AAIB" (v05 @ 23.35 + 3.72)
  ag4: 29.010,      // "ATSB" (v05 @ 23.35 + 5.66)
  finalPing: 31.850,// final quad-fleet radial ping right after v05 ends
};

export const SHOTS = [
  { id: 'S1', t0: 0.000, t1: T.c2 },
  { id: 'S2', t0: T.c2,  t1: T.c3 },
  { id: 'S3', t0: T.c3,  t1: T.c4 },
  { id: 'S4', t0: T.c4,  t1: T.c5 },
  { id: 'S5', t0: T.c5,  t1: FILM_DUR + 1 },
];

// Live 2-renderer scan wipes at S2->S3 and S3->S4 (S1->S2 is hard cut; S4->S5 is upper-band rescan)
export const WIPES = [
  { t: T.c3, d: 0.42 },
  { t: T.c4, d: 0.42 },
];

export const SOURCE_CREDIT = 'UK MAIB 22/2026 (© Crown copyright, 2026) · NTSB MIR-25-40 · AIR-25-04 · MIR-25-36';

export function clamp(x, a = 0, b = 1) { return Math.min(b, Math.max(a, x)); }
export function seg(t, a, b) { return clamp((t - a) / (b - a)); }
export function eo(x) { return 1 - Math.pow(1 - x, 3); }
export function eio(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
export function lerp(a, b, k) { return a + (b - a) * k; }

export function shotAt(t) {
  return SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
}

export function buildEvents() {
  const ev = [
    // Shot 1: Margin Datum Chamber
    { t: 0.04, type: 'coldopen' },
    { t: 0.58, type: 'ping', k: 0, pan: -0.35 },
    { t: 1.73, type: 'ping', k: 1, pan: 0.10 },
    { t: T.absence, type: 'load_pulse' },
    { t: T.margin, type: 'margin_ping' },
    { t: T.hush1_0, type: 'hush1' },

    // Shot 2: Zero-VO Manifesto Flash
    { t: T.c2, type: 'cut_manifesto' },
    { t: T.manif1, type: 'manif1', pan: -0.05 },
    { t: T.manifPing, type: 'manif_ping' },
    { t: T.manif2, type: 'manif2', pan: 0.05 },
    { t: T.jCut1, type: 'jcut_fleet' },

    // Shot 3: Four-Case Precision Radar Lineup
    { t: T.c3, type: 'wipe', id: 's2_s3' },
    { t: T.bay1, type: 'bay_ping', k: 0, pan: -0.55 },
    { t: T.bay2, type: 'bay_ping', k: 1, pan: -0.18 },
    { t: T.bay3, type: 'bay_ping', k: 2, pan: 0.18 },
    { t: T.bay4, type: 'bay_ping', k: 3, pan: 0.55 },

    // Shot 4: High-Horizon Season 1 Fleet
    { t: T.c4, type: 'wipe', id: 's3_s4' },
    { t: T.hush2_0, type: 'hush2' },
    { t: T.jCut2, type: 'jcut_rescan' },

    // Shot 5: Season 2 Docket Rewrite
    { t: T.c5, type: 'rescan' },
    { t: T.ag1, type: 'agency_tick', k: 0, pan: 0.25 },
    { t: T.ag2, type: 'agency_tick', k: 1, pan: 0.35 },
    { t: T.ag3, type: 'agency_tick', k: 2, pan: 0.45 },
    { t: T.ag4, type: 'agency_tick', k: 3, pan: 0.55 },
    { t: T.finalPing, type: 'final_ping' },
  ];

  for (const v of VO) {
    ev.push({ t: v.t, type: 'vo', id: v.id, dur: v.dur, text: v.text });
  }
  ev.sort((a, b) => a.t - b.t);
  return ev;
}
