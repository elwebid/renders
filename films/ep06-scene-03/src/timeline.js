// Single source of truth for films/ep06-scene-03/ ("Hidden by Design: The SeaTrac SP-48")
// 60.000 s · 1920x1080 · 24 fps · 100 BPM (BEAT = 0.600 s, BAR = 2.400 s, 25 bars exact)
// Synced verbatim to user-uploaded narration voice/user_vo.mp3 (59.402 s placed at t = 0.200 s)
export const DUR = 60.0;
export const BPM = 100;
export const BEAT = 60 / BPM; // 0.600 s
export const BAR = 4 * BEAT;  // 2.400 s
export const VO_OFFSET = 0.200;
export const VO_DUR = 59.402;

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ss = x => x * x * (3 - 2 * x);
export const eo = x => 1 - Math.pow(1 - x, 3);
export const ei = x => x * x * x;
export const eio = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const lerp = (a, b, k) => a + (b - a) * k;

export const VO = [
  { id: 'user_vo', t: VO_OFFSET, dur: VO_DUR, file: 'voice/user_vo.mp3', text: 'User-uploaded narration (59.402 s)' },
];

// External SRT cues ONLY (NO burned-in bottom captions on rendered video)
// Exact spoken transcript aligned to Whisper word timestamps + VO_OFFSET (+0.200 s)
export const SUBS = [
  { t0: 0.20,  t1: 3.00,  text: 'On paper, the NOAA vessel sounded easy to spot.' },
  { t0: 3.45,  t1: 8.80,  text: 'The SeaTrac SP-48 was nearly 16 feet long, roughly the length of a small skiff,' },
  { t0: 9.00,  t1: 13.15, text: 'painted bright yellow with "UNCREWED SURFACE VESSEL" stenciled across the stern.' },
  { t0: 13.95, t1: 16.65, text: 'In the water, it was a completely different story.' },
  { t0: 17.25, t1: 18.40, text: 'Look at the side profile.' },
  { t0: 18.80, t1: 21.40, text: 'Only one foot of hull sat above the waterline.' },
  { t0: 21.80, t1: 26.30, text: 'Almost the entire top deck was covered in dark solar panels that hid the yellow paint' },
  { t0: 26.30, t1: 28.50, text: 'and blended straight into dark lake water.' },
  { t0: 28.50, t1: 33.48, text: 'In three-foot waves, the entire craft dropped out of sight inside every trough.' },
  { t0: 34.20, t1: 36.08, text: 'So why not bolt on a taller mast?' },
  { t0: 36.90, t1: 39.72, text: "SeaTrac's co-founder gave investigators a blunt answer." },
  { t0: 40.05, t1: 45.50, text: 'A taller mast would cast a shadow across the solar panels and hurt the power the boat could harvest during the day.' },
  { t0: 45.95, t1: 48.80, text: 'So the forward mast stood just 26 inches tall,' },
  { t0: 48.95, t1: 52.42, text: 'with a small yellow flag barely two and a half feet above the water.' },
  { t0: 53.05, t1: 56.10, text: 'Even if the captain looked right at it, there was a second problem.' },
  { t0: 56.10, t1: 59.35, text: 'Neither electronics nor sound could save them.' },
];

// All visual beats, photo plates, magnifier, animations, and audio hits
export const T = {
  // B1 (0.00 -> 6.60): Horizontal 15.9 FT ruler drawn first + section sweep reveals 3D SP-48
  ruler0: 0.05,
  sweep0: 0.35,
  sweep1: 2.55,
  spec1: [0.40, 6.20],

  // B2 (6.60 -> 13.30): Stern stencil orbit -> wide side-by-side 45.0 FT Prestige vs 15.9 FT SP-48
  stern0: 6.60,
  stencilLbl: [6.75, 10.10],
  yachtIn: [8.85, 9.95],
  scaleLbl: [9.15, 13.05],
  yachtOut: [13.10, 13.85],

  // Near-Silence #1 (between "stern." 13.10 and "In the water" 14.00)
  hush1_0: 13.12,
  hush1_1: 13.98,

  // B3 (13.30 -> 18.50): Side profile + real NOAA profile photo fig10_usv_profile.png
  profileLock: 13.95,
  fig10In: 14.05,
  fig10Out: 18.55,
  b3Lbl: [14.10, 18.25],

  // B4 (18.50 -> 23.20): Circular magnifier cross-section showing 1 FOOT freeboard vs 1.4 FT draft
  magIn: 18.55,
  magOut: 22.95,
  freeboardLbl: [18.60, 22.85],

  // B5 (23.20 -> 28.60): Top-down view showing 6 dark solar panels hiding the yellow hull
  topDown0: 23.20,
  solarLbl: [23.35, 28.35],
  hidesLbl: [24.55, 28.35],

  // B6 (28.60 -> 34.10): 3-ft waves swallowing 1-ft freeboard + real SeaTrac chop photo fig15_usv_waves.png
  wavesIn: 28.55,
  wavesOut: 34.05,
  waveLbl: [28.70, 33.90],
  fig15In: 29.95,
  fig15Out: 33.95,
  fig15Lbl: [30.05, 33.85],

  // B7 (34.10 -> 40.30): Ghost 8 FT tall mast rises -> Near-Silence #2 -> solar deck lifts (exploded)
  tallMastIn: [34.25, 35.60],
  whyLbl: [34.30, 39.90],
  hush2_0: 36.06,
  hush2_1: 36.92,
  explode0: 37.00,
  explode1: 38.40,

  // B8 (40.30 -> 46.10): #FF4D1A solar-to-1,000W motor power bus + tall mast shadow drains power
  powerFlow0: 38.50,
  shadowSweep0: 40.30,
  shadowSweep1: 44.80,
  shadowLbl: [40.40, 45.80],
  motorLbl: [40.60, 45.80],

  // B9 (46.10 -> 52.90): Deck closes -> close-up forward mast (26 IN), highest antenna (3.6 FT), flag (2.5 FT)
  tallMastOut: [45.80, 46.50],
  closeDeck0: 46.00,
  closeDeck1: 47.00,
  mastLbl: [46.15, 52.55],
  antLbl: [46.75, 52.55],
  flagLbl: [48.70, 52.55],

  // Near-Silence #3 (before "Even if the captain looked right at it...")
  hush3_0: 52.42,
  hush3_1: 53.08,

  // B10 (52.90 -> 60.00): 3-ft chop returns; radar/AIS arcs cross out & sound waves flatline
  waves2In: 53.10,
  probLbl: [53.20, 60.00],
  elecFail0: 56.10,
  soundFail0: 57.65,
  failLbl: [56.15, 60.00],
};

export const SHOTS = [
  { id: 'B1',  t0: 0.00,  t1: 6.60 },
  { id: 'B2',  t0: 6.60,  t1: 13.30 },
  { id: 'B3',  t0: 13.30, t1: 18.50 },
  { id: 'B4',  t0: 18.50, t1: 23.20 },
  { id: 'B5',  t0: 23.20, t1: 28.60 },
  { id: 'B6',  t0: 28.60, t1: 34.10 },
  { id: 'B7',  t0: 34.10, t1: 40.30 },
  { id: 'B8',  t0: 40.30, t1: 46.10 },
  { id: 'B9',  t0: 46.10, t1: 52.90 },
  { id: 'B10', t0: 52.90, t1: DUR },
];
