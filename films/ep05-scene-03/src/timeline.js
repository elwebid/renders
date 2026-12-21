// Episode 5, Scene 3: "Flaw #2: The Unlogged Micro-Defect"
// Single source of truth for timeline, beats, VO, subtitles, labels, camera keys, and audio events.
// 100 BPM, 4/4: 1 beat = 0.600 s exact (matches the exact 0.600 s "..." pause!), 1 bar = 2.400 s, 37.5 bars = 90.000 s.

export const FPS = 24;
export const BPM = 100;
export const BEAT = 60 / BPM;       // 0.600 s
export const BAR = 4 * BEAT;        // 2.400 s
export const DUR = 90.0;

// Exact measured speech durations from voice/wav/dur.json (en-US-BrianMultilingualNeural, -5% rate)
export const VO = [
  { id: 'v01', t: 0.600,  dur: 4.866, text: "Flaw number two shatters the myth that mega-disasters start with mega-failures." },
  { id: 'v02', t: 6.600,  dur: 8.473, text: "On the MV Dali, a white silicone wire label sat millimeters too close to the tip of Wire 1 in Terminal Block 381" },
  { id: 'v03', t: 15.800, dur: 2.509, text: "until engine vibration shook it free." },
  { id: 'v04', t: 24.600, dur: 5.720, text: "On Flight 1282, four bolts vanished during an undocumented Renton repair—" },
  { id: 'v05', t: 31.200, dur: 5.973, text: "letting the door plug creep upward millimeter by millimeter across 153 normal flights" },
  { id: 'v06', t: 39.800, dur: 2.920, text: "before blowing out on Flight 154." },
  { id: 'v07', t: 46.800, dur: 4.066, text: "And on Titan, tiny inter-layer voids split open on Dive 80," },
  { id: 'v08', t: 53.400, dur: 3.357, text: "grinding adhesive dust across seven more dives" },
  { id: 'v09', t: 59.400, dur: 3.996, text: "before buckling at 3,346 meters." },
  { id: 'v10', t: 66.000, dur: 5.632, text: "When a micro-defect goes unlogged, normal operation doesn't prove a machine is safe..." },
  // Exact 0.600 s acoustic pause at "..." (71.632 -> 72.232 s) — Near-Silence #2
  { id: 'v11', t: 72.232, dur: 2.097, text: "it just spends the remaining margin." },
  { id: 'v12', t: 77.600, dur: 2.883, text: "Even then, all four disasters could have been caught—" },
  { id: 'v13', t: 82.600, dur: 3.360, text: "if Flaw number three hadn't broken the warning systems." },
];

function splitSub(s) {
  if (s.length <= 62) return [s];
  const mid = Math.floor(s.length / 2);
  let best = -1, bestD = 999;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === ' ') {
      const d = Math.abs(i - mid);
      const bonus = /[,:—]/.test(s[i - 1] || '') ? -8 : 0;
      if (d + bonus < bestD) { bestD = d + bonus; best = i; }
    }
  }
  return best < 0 ? [s] : [s.slice(0, best), s.slice(best + 1)];
}

export const SUBS = VO.map((v, i) => {
  const next = VO[i + 1];
  // Tight boundary specifically on v10 -> v11 so v10 holds dur + 0.67 s across the exact 0.600 s pause with zero overlap
  const t0 = i === 10 ? +(v.t - 0.005).toFixed(3) : +(Math.max(0, v.t - 0.08)).toFixed(3);
  const needEnd = Math.max(t0 + 1.85, v.t + v.dur + 0.62);
  const hardLimit = i === 9 ? +(next.t - 0.010).toFixed(3) : (next ? +(next.t - 0.08).toFixed(3) : 89.20);
  const t1 = +(Math.min(needEnd, hardLimit)).toFixed(3);
  return { id: v.id, t0, t1, text: v.text, lines: splitSub(v.text) };
});

export const T = {
  // Station 1: MV Dali (0.0 -> 18.6 s)
  daliCoverOpen: 6.000,
  daliVibStart: 12.600,
  daliHotspotOn: 12.800,
  daliWireFree: 16.200,

  // Station 2: Flight 1282 (18.6 -> 44.4 s)
  fWallPeel: 19.200,
  fBoltsOut: 24.600,
  fCreepStart: 31.200,
  fCreepEnd: 37.800,
  sil1A: 38.600,       // Near-Silence #1 before Flight 154 blowout
  sil1B: 39.780,
  fBlowout: 39.800,

  // Station 3: Titan (44.4 -> 65.4 s)
  tRingsSlide: 44.800,
  tCutPeel: 46.200,
  tCutHide: 48.200,     // cleanly hide peeled L3-L5 arcs after peel-out so L1/L2 void seam is 100% unobstructed!
  tDive80Split: 51.600,
  tDustStart: 53.000,
  tDustEnd: 58.200,
  tHydroIn: 58.400,
  tBuckleSnap: 61.400,

  // Wide 3-Specimen Synthesis & Closing (65.4 -> 90.0 s)
  marginIn: 66.200,
  sil2A: 71.632,       // Near-Silence #2 — exact 0.600 s pause at "..."
  sil2B: 72.232,
  marginDrain: 72.250,
  scanIn: 77.800,
  scanFracture: 83.800,
  endPlate: 84.000,
};

// Every label stays fully visible >= chars/15 + 1.5 s (verified by readcheck.mjs)
export const LBL = {
  hookBadge:   [0.30,  5.50],
  daliBlock:   [6.20,  12.20],
  daliLabel:   [6.60,  12.20],
  daliDim:     [7.40,  12.20],
  daliNoIR:    [12.80, 18.40],
  daliLoose:   [13.20, 18.40],
  fRenton:     [19.00, 24.40],
  fBolts:      [24.80, 30.90],
  fPads:       [25.10, 30.90],
  fCreep:      [31.40, 37.60],
  fBlow:       [39.90, 45.60],
  tVoids:      [46.00, 51.40],
  tWall:       [46.30, 51.40],
  tDive80:     [51.80, 57.90],
  tDust:       [52.10, 57.90],
  tBuckle:     [58.40, 64.60],
  triadLabels: [65.80, 71.50],
  marginBadge: [72.30, 77.90],
  warnBadge:   [78.20, 83.80],
  endPlate:    [84.00, 89.95],
};

// Continuous monotone-cubic camera keys across all 3 stations on one studio floor
// Dali center: (-260, 75, 0) | Flight 1282 center: (0, 88, 0) | Titan center: (260, 72, 0)
export const CAM = [
  // Beat 1: Studio triad hero sweep (all 3 specimens lit together)
  [0.00,  'o', -14, 17, 940, [0, 72, 0], 30, 0],
  [3.60,  'o',   4, 15, 880, [-45, 74, 0], 30, 0],
  // Beat 2: Continuous dolly into Station 1 (MV Dali Terminal Block 381)
  [6.00,  'l', [-118, 108, 198], [-260, 68, 18], 28, 125],
  [10.20, 'l', [-124, 100, 178], [-260, 72, 22], 28, 125],
  [12.40, 'l', [-138, 92, 154],  [-260, 70, 24], 28, 115],
  // Beat 3: Extreme macro inside Wire 1 clamp throat (thermal hotspot -> shake free)
  [13.40, 'l', [-166, 86, 118],  [-260, 68, 26], 26, 95],
  [16.20, 'l', [-164, 94, 128],  [-260, 76, 26], 26, 95],
  [18.40, 'l', [-155, 106, 168], [-250, 78, 20], 28, 80],
  // Beat 4: Continuous rail dolly Station 1 -> Station 2 (Row 26 peel)
  [20.40, 'l', [135, 120, 285],  [-4, 86, 10], 31, 110],
  [24.40, 'l', [145, 118, 262],  [-4, 88, 8],  31, 115],
  // Beat 5: 4 Missing Bolts + 12 Steel Stop Pads (framed cleanly to show ALL 4 crimson bores above subtitle!)
  [26.20, 'l', [132, 114, 255],  [-4, 86, 4],  32, 115],
  [30.80, 'l', [128, 118, 248],  [-4, 88, 4],  32, 115],
  // Beat 6: Oblique macro on upper stop pad & fitting lip (153-flight creep)
  [32.20, 'l', [98, 134, 128],   [22, 118, -14], 26, 90],
  [37.80, 'l', [96, 138, 124],   [22, 122, -14], 26, 90],
  // Beat 7: Near-Silence #1 -> Flight 154 Blowout whip pull
  [39.80, 'l', [102, 136, 138],  [18, 120, -10], 27, 90],
  [41.40, 'l', [168, 134, 285],  [-6, 96, 0],    30, 115],
  [44.40, 'l', [188, 132, 305],  [18, 92, 0],    30, 110],
  // Beat 8: Continuous rail dolly Station 2 -> Station 3 (Titan 5-layer cutaway)
  [46.20, 'l', [315, 134, 288],  [258, 72, 12],  30, 115],
  [51.40, 'l', [322, 130, 262],  [258, 76, 14],  29, 115],
  // Beat 9: Macro dive into Layer 1/2 gap (Dive 80 split + 160 dust particles, completely unobstructed!)
  [52.40, 'l', [325, 134, 212],  [260, 82, 18],  30, 110],
  [57.80, 'l', [316, 130, 202],  [258, 82, 18],  30, 110],
  // Beat 10: Hydrostatic compression & Dive 88 local buckling collapse at 3,346 m
  [59.00, 'l', [312, 128, 240],  [260, 74, 10],  29, 110],
  [61.40, 'l', [308, 124, 224],  [260, 74, 12],  29, 110],
  [64.80, 'l', [318, 130, 252],  [255, 74, 8],   29, 100],
  // Beat 11: Signature Crane Pull-Back revealing all 3 failed specimens side-by-side
  [66.40, 'o',   0, 18, 980, [0, 70, 0], 30, 0],
  [71.60, 'o',   4, 17, 940, [0, 68, 0], 30, 0],
  // Beat 12: Near-Silence #2 -> floor Margin Exhaustion Bars drain to 0%
  [72.60, 'o',   6, 19, 920, [0, 62, 18], 30, 0],
  [77.80, 'o',  14, 18, 925, [0, 62, 18], 30, -40],
  // Beat 13: Diagnostic warning scan rings orbit & shift left space clear
  [79.20, 'o',  18, 19, 1020, [0, 72, 0], 30, -155],
  [83.80, 'o',  24, 18, 1080, [0, 74, 0], 30, -210],
  // Beat 14: Fractured crimson rings + austere left closing plate (3 specimens framed right!)
  [85.00, 'o',  27, 17, 1140, [0, 74, 0], 30, -225],
  [90.00, 'o',  31, 16, 1160, [0, 74, 0], 30, -225],
];

export function buildEvents() {
  const ev = [];
  ev.push({ t: 0.15, type: 'sweep' });
  ev.push({ t: T.daliCoverOpen, type: 'coverSlide' });
  ev.push({ t: T.daliVibStart, type: 'vibBuzz' });
  ev.push({ t: T.daliWireFree, type: 'wireFree' });
  ev.push({ t: T.fWallPeel, type: 'wallPeel' });
  for (let i = 0; i < 4; i++) ev.push({ t: +(T.fBoltsOut + i * 0.32).toFixed(3), type: 'boltOut', n: i, pan: -0.25 + i * 0.16 });
  for (let k = 0; k < 14; k++) ev.push({ t: +(T.fCreepStart + (k / 14) * (T.fCreepEnd - T.fCreepStart)).toFixed(3), type: 'ratchet', n: k });
  ev.push({ t: T.sil1A + 0.18, type: 'suck' });
  ev.push({ t: T.fBlowout, type: 'blowout' });
  ev.push({ t: T.tRingsSlide, type: 'ringsSlide' });
  ev.push({ t: T.tCutPeel, type: 'cutPeel' });
  ev.push({ t: T.tDive80Split, type: 'dive80' });
  for (let k = 0; k < 12; k++) ev.push({ t: +(T.tDustStart + k * 0.42).toFixed(3), type: 'dustGrind', pan: 0.12 + (k % 3) * 0.12 });
  ev.push({ t: T.tHydroIn, type: 'hydroIn' });
  ev.push({ t: T.tBuckleSnap, type: 'buckleSnap' });
  ev.push({ t: 65.4, type: 'cranePull' });
  for (let k = 0; k < 8; k++) ev.push({ t: +(T.marginDrain + k * 0.36).toFixed(3), type: 'marginTick', n: k });
  ev.push({ t: T.scanIn, type: 'scanPing', pan: -0.3 });
  ev.push({ t: T.scanIn + 0.4, type: 'scanPing', pan: 0.0 });
  ev.push({ t: T.scanIn + 0.8, type: 'scanPing', pan: 0.3 });
  ev.push({ t: T.scanFracture, type: 'scanFault' });

  for (const [id, v] of Object.entries(LBL)) {
    if (Array.isArray(v)) ev.push({ t: v[0], type: id.includes('Dim') ? 'dim' : 'label', id });
  }
  ev.sort((a, b) => a.t - b.t);
  return ev;
}
