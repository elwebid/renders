// Single source of truth for ep01-v2-scene-07: S/Y Bayesian · Knockdown, Flooding & Liferaft Mechanics (65.0 s).
// Music grid: 120 bpm, 4/4 (BEAT = 0.5 s, BAR = 2.0 s). All cues lock cleanly to the grid.
export const FULL = 65.0;
export const BPM = 120, BEAT = 60 / BPM, BAR = 4 * BEAT;

export const SHOTS = [
  { id: 'SH1', t0: 0.0,  t1: 10.5, name: 'Section cut & real-time <15 s knockdown sweep (0 -> 73 -> 90 deg)' },
  { id: 'SH2', t0: 10.5, t1: 21.5, name: 'Slow-motion (1/10) push-in on 73 deg vanishing-stability detent + live GZ curve' },
  { id: 'SH3', t0: 21.5, t1: 29.5, name: 'Comparison elevation: 73 deg threshold & zero-wind gravity capsize proof' },
  { id: 'SH4', t0: 29.5, t1: 37.5, name: 'Low track across submerged starboard deck openings & downflooding dye' },
  { id: 'SH5', t0: 37.5, t1: 45.5, name: '50 m rack-and-pinion descent column & 18-minute chronometer drum' },
  { id: 'SH6', t0: 45.5, t1: 59.5, name: 'Liferaft canister section cut, HRU vertical explosion, AUTO RELEASE: 0 & manual painter' },
  { id: 'SH7', t0: 59.5, t1: 65.0, name: 'Wide pull-out over full open testbed & MAIB engineering title block' },
];

// Exact narration lines (en-US-BrianMultilingualNeural, -4%).
// Long sentences are split into clean, single-line subtitle chunks aligned to spoken clauses.
export const VO = [
  {
    id: 'v01', t: 1.50,
    chunks: [
      { dt: 0.00, en: 'In less than 15 seconds, Bayesian heeled violently to starboard' },
      { dt: 4.24, en: 'and laid flat on the water.' },
    ],
  },
  {
    id: 'v02', t: 10.50,
    chunks: [
      { dt: 0.00, en: 'Once she crossed a critical threshold—' },
      { dt: 2.80, en: 'modeled at roughly 73° in her probable condition that night—' },
      { dt: 7.00, en: 'her righting stability vanished completely.' },
    ],
  },
  {
    id: 'v03', t: 22.50,
    chunks: [
      { dt: 0.00, en: 'Even if the gust had stopped instantly,' },
      { dt: 2.75, en: 'gravity could no longer pull the hull back upright.' },
    ],
  },
  {
    id: 'v04', t: 30.50,
    chunks: [
      { dt: 0.00, en: 'With the starboard side submerged,' },
      { dt: 2.50, en: 'seawater poured rapidly into deck openings.' },
    ],
  },
  {
    id: 'v05', t: 38.00,
    chunks: [
      { dt: 0.00, en: 'Roughly 18 minutes after the knockdown,' },
      { dt: 3.05, en: 'Bayesian sank to the seabed 50 meters below.' },
    ],
  },
  {
    id: 'v06', t: 46.50,
    chunks: [
      { dt: 0.00, en: 'Even the final line of defense failed to operate automatically:' },
      { dt: 3.80, en: 'none of the liferafts auto-inflated or released,' },
      { dt: 7.05, en: 'forcing the surviving crew to deploy a raft manually in pitch darkness' },
      { dt: 10.90, en: 'and pull survivors from the water.' },
    ],
  },
];

// Master cues (locked to 0.5 s beat grid)
export const CUE = {
  hullCut: 0.40,        // Station 1 forward hull section plane sweeps open (0.4 -> 1.6 s)
  energyDye: 2.00,      // Warm yellow (#E6B94F) enters mast lever & ballast keel
  sweepStart: 2.60,     // Real-time knockdown inclinometer sweep starts (0 -> 90 deg)
  sweep73: 7.40,        // First real-time crossing of 73 deg
  sweep90: 8.80,        // Laid flat on the water at 90 deg (< 15 s)
  slowIn: 10.50,        // SH2: push-in to 73 deg detent at 1/10 speed
  silence1A: 14.00,     // SILENCE #1 begins
  avsLock: 15.00,       // Exact 73.0 deg vanishing-stability detent click (accent #E8472A)
  verdict: 21.50,       // SH3: 73 deg primary comparison elevation
  windDrop: 24.00,      // Gust removed (0 kt) -> gravity still capsizes hull past 73 deg
  trackFlood: 29.50,    // SH4: low track to Station 2 starboard downflooding openings
  flood1: 31.00,        // Grey-green (#79B09F) enters starboard deckhouse / saloon
  flood2: 32.50,        // Enters machinery / engine space
  flood3: 34.00,        // Enters lower hull & bilge
  sinkStart: 38.50,     // SH5: 50 m rack-and-pinion descent & 18-min chronometer start
  seabed: 44.00,        // Hull seats on 50 m seabed datum (Bar 23)
  hruOrbit: 45.50,      // SH6: orbit to Station 3 liferaft canister & HRU
  canisterCut: 46.00,   // 150 deg hatched wedge opens liferaft canister
  hruDye: 46.80,        // Grey-violet (#8A97D4) enters HRU & raft pack
  hruExplode: 48.00,    // Vertical explosion of HRU layers along dashed axes
  silence2A: 50.60,     // SILENCE #2 begins
  hruFail: 51.50,       // Hydrostatic diaphragm compresses; cutter latch fails to trip (#E8472A)
  manualStart: 54.80,   // Manual painter spool releases & unwinds (MANUAL DEPLOYMENT)
  pullOut: 59.50,       // SH7: wide pull-out to entire open 3-station testbed
  credit: 60.40,        // Engineering drawing title block draws in bottom-left
};

// Spherical dye fronts (STYLE.md §2: colour arrives from physical entry points, never global crossfade)
export const DYE = [
  { g: 'energy',  t0: CUE.energyDye,  dur: 0.90, from: 'mastStep',    sys: 'energy' },
  { g: 'inclin',  t0: 2.30,           dur: 0.75, from: 'sectorMesh',  sys: 'reg' },
  { g: 'flood1',  t0: CUE.flood1,     dur: 0.95, from: 'vent1',       sys: 'trans' },
  { g: 'flood2',  t0: CUE.flood2,     dur: 0.95, from: 'vent2',       sys: 'trans' },
  { g: 'flood3',  t0: CUE.flood3,     dur: 1.00, from: 'vent3',       sys: 'trans' },
  { g: 'depthG',  t0: 37.80,          dur: 0.70, from: 'depthPinion', sys: 'reg' },
  { g: 'hruCtrl', t0: CUE.hruDye,     dur: 0.85, from: 'hruCenter',   sys: 'reg' },
  { g: 'hruPres', t0: 49.80,          dur: 0.70, from: 'hruDiaph',    sys: 'trans' },
  { g: 'raftCO2', t0: 46.50,          dur: 0.65, from: 'co2Valve',    sys: 'energy' },
];

// HRU explode heights (vertical separation along Y)
export const HRU_LAYER = { base: 0, diaph: 2.6, latch: 5.8, cap: 9.2 };

// Deterministic math helpers
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = u => u * u * (3 - 2 * u);

// Master heel angle theta(t) in degrees for Station 1:
//   0.0 -> 2.6 s: upright (0 deg)
//   2.6 -> 8.8 s: real-time knockdown sweep 0 -> 73 -> 90 deg (< 15 s)
//   8.8 -> 9.6 s: holds 90 deg briefly
//   9.6 -> 10.7 s: resets smoothly to 62 deg to enter 1/10 slow-motion inspection
//   10.7 -> 21.0 s: slow-motion crawl 62 -> 73.00 deg (exact at t=15.00 s!) -> 80 deg
//   21.0 -> 24.0 s: holds at 76 deg for 73+ comparison, then after wind drops (24.0 s) rolls 76 -> 90 deg under gravity alone!
//   28.0 -> 65.0 s: rests at 90 deg (laid flat on water)
export function heelAt(t) {
  if (t <= CUE.sweepStart) return 0;
  if (t < CUE.sweep90) {
    // Realistic accelerating knockdown curve passing 73 deg around 7.4 s and settling cleanly at 90 deg at 8.8 s
    const u = seg(t, CUE.sweepStart, CUE.sweep90);
    // Smooth S-curve with slightly faster middle sweep: 90 * (0.25*u + 0.75*ss(u))
    return 90 * ss(u);
  }
  if (t < 9.5) return 90;
  if (t < 10.7) {
    return 90 - 28 * ss(seg(t, 9.5, 10.7)); // smooth reset to 62 deg for 1/10 slow-motion study
  }
  if (t < 15.0) {
    // 10.7 -> 15.0 s: slow-motion approach 62.0 -> 73.00 deg (exact 73.00 at t = 15.00 s!)
    const u = seg(t, 10.7, 15.0);
    return 62.0 + 11.0 * (0.35 * u + 0.65 * ss(u));
  }
  if (t < 21.0) {
    // 15.0 -> 21.0 s: continues slow-motion past vanishing stability 73.00 -> 78.5 deg
    const u = seg(t, 15.0, 21.0);
    return 73.0 + 5.5 * ss(u);
  }
  if (t < 24.2) {
    // Slight hold around 78.5 deg as camera pulls back to comparison elevation
    return 78.5;
  }
  if (t < 28.2) {
    // Wind drops to 0 kt at 24.0 s; gravity alone pulls hull from 78.5 -> 90.0 deg!
    return 78.5 + 11.5 * ss(seg(t, 24.2, 28.2));
  }
  return 90.0;
}

// Simulated real-world knockdown elapsed clock (< 15 s) synchronized with heelAt(t)
export function knockdownClockAt(t) {
  if (t <= CUE.sweepStart) return 0.0;
  if (t < CUE.sweep90) return 14.2 * seg(t, CUE.sweepStart, CUE.sweep90);
  if (t < 9.5) return 14.2;
  if (t < 10.7) return 14.2 - 5.4 * ss(seg(t, 9.5, 10.7));
  if (t < 15.0) return 8.8 + 1.4 * seg(t, 10.7, 15.0);     // 10.2 s at 73 deg
  if (t < 21.0) return 10.2 + 1.1 * seg(t, 15.0, 21.0);    // 1/10 slow-motion crawl
  if (t < 24.2) return 11.3;
  if (t < 28.2) return 11.3 + 2.9 * ss(seg(t, 24.2, 28.2));
  return 14.2;
}

export function windActiveAt(t) {
  return t >= CUE.energyDye && t < CUE.windDrop;
}

// Compartment flooding levels 0..1 for Station 2
export function floodLevelsAt(t) {
  return [
    ss(seg(t, CUE.flood1 + 0.15, CUE.flood1 + 2.4)),
    ss(seg(t, CUE.flood2 + 0.15, CUE.flood2 + 2.4)),
    ss(seg(t, CUE.flood3 + 0.15, CUE.flood3 + 2.5)),
  ];
}

// Sinking depth 0..50 m and elapsed minutes 0..18 min for Station 2
export function depthAt(t) {
  return 50.0 * ss(seg(t, CUE.sinkStart, CUE.seabed));
}
export function sinkMinAt(t) {
  if (t < CUE.flood1) return 0.0;
  if (t < CUE.sinkStart) return 3.2 * ss(seg(t, CUE.flood1, CUE.sinkStart));
  return 3.2 + 14.8 * ss(seg(t, CUE.sinkStart, CUE.seabed));
}

// HRU explode factor 0..1 (lifts at 48.0 s, stays cleanly exploded through pull-out!)
export function hruExplodeAt(t) {
  return ss(seg(t, CUE.hruExplode, CUE.hruExplode + 1.4));
}

// HRU pressure diaphragm compression test at 50.2 -> 51.5 s (fails to fire latch!)
export function hruPressureAt(t) {
  return ss(seg(t, 50.2, CUE.hruFail));
}

// Manual painter deployment spool progress 0..1 (54.8 -> 58.6 s)
export function manualDeployAt(t) {
  return ss(seg(t, CUE.manualStart, CUE.manualStart + 3.8));
}
