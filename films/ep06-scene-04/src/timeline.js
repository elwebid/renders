// Single source of truth for films/ep06-scene-04/ ("Three Layers, All Failed")
// 80.000 s · 1920x1080 · 24 fps · 96 BPM (BEAT = 0.625 s, BAR = 2.500 s, 32 bars exact)
// Narration: user recording voice/user_vo.mp3 (70.191 s), sliced ONLY at 5 verified -88 dBFS
// silence windows into 6 unaltered takes (no time-stretch, no pitch shift).
export const DUR = 80.0;
export const BPM = 96;
export const BEAT = 60 / BPM;
export const BAR = 4 * BEAT;

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const eo = x => 1 - Math.pow(1 - clamp(x), 3);
export const ei = x => Math.pow(clamp(x), 3);
export const eio = x => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const lerp = (a, b, k) => a + (b - a) * k;

// Verified -88 dBFS cut points inside voice/user_vo.mp3: film_time = src_time + off
export const TAKES = [
  { id: 't1', src0: 0.000,  src1: 9.945,  off: 0.200 }, // film  0.200..10.145
  { id: 't2', src0: 9.945,  src1: 32.995, off: 1.300 }, // film 11.245..34.295
  { id: 't3', src0: 32.995, src1: 44.315, off: 2.500 }, // film 35.495..46.815
  { id: 't4', src0: 44.315, src1: 52.385, off: 4.300 }, // film 48.615..56.685
  { id: 't5', src0: 52.385, src1: 64.915, off: 6.200 }, // film 58.585..71.115
  { id: 't6', src0: 64.915, src1: 70.191, off: 8.700 }, // film 73.615..78.891
];
export const VO_DUR = 70.191;

// External SRT ONLY (NO burned-in bottom captions on rendered video).
// Exact script wording aligned to Whisper word timestamps + take offsets.
export const SUBS = [
  { t0: 0.20,  t1: 3.95,  text: 'Maritime collision rules rely on three layers of perception:' },
  { t0: 4.24,  t1: 6.55,  text: 'sight, electronics, and sound.' },
  { t0: 6.70,  t1: 10.10, text: 'On August 10, all three failed at once.' },
  { t0: 11.72, t1: 12.88, text: 'First, electronics.' },
  { t0: 12.92, t1: 18.00, text: 'The robot boat carried a Class B AIS transmitter broadcasting its GPS position.' },
  { t0: 18.08, t1: 21.85, text: 'That works great for commercial freighters, which carry Class A receivers.' },
  { t0: 21.96, t1: 25.05, text: 'Recreational motorboats do not have to carry AIS,' },
  { t0: 25.14, t1: 27.95, text: 'and the Prestige 450 did not have it.' },
  { t0: 28.04, t1: 29.36, text: 'The yacht did have radar,' },
  { t0: 29.36, t1: 34.45, text: 'though the owner kept his radar dome hinged down so he could fit into his covered marina slip.' },
  { t0: 35.60, t1: 39.12, text: 'Yet the NTSB found that even if his radar had been spinning,' },
  { t0: 39.20, t1: 42.70, text: 'the small fiberglass robot boat carried no radar reflector,' },
  { t0: 42.78, t1: 46.75, text: 'and NOAA staff did not even know if it showed up on radar at all.' },
  { t0: 49.04, t1: 50.00, text: 'Next, sound.' },
  { t0: 50.08, t1: 52.88, text: 'Powered by a silent 1,000-watt electric motor,' },
  { t0: 52.96, t1: 56.90, text: 'the USV carried no horn or whistle to warn an approaching boat.' },
  { t0: 58.62, t1: 62.90, text: "At 7:12 PM, the yacht's forward-facing Volvo Penta propeller pods" },
  { t0: 62.90, t1: 66.86, text: 'caught the robot boat dead on, splitting the fiberglass hull in two' },
  { t0: 66.86, t1: 71.25, text: 'and causing $286,000 in combined damage.' },
  { t0: 73.78, t1: 76.02, text: 'So if the yacht captain could not see it,' },
  { t0: 76.10, t1: 79.35, text: 'why did the robot boat not simply steer out of the way?' },
];

// All visual beats, label windows, mechanical motions, and audio hits (film seconds)
export const T = {
  // Shot 1: Closed SP-48 bright studio hero orbit (0.0 -> 4.2)
  nameUSV: [0.45, 4.10],

  // Shot 2: Wave lift of three perception layers + internal bay reveal (4.2 -> 11.2)
  lift0: 4.20,
  lift1: 6.20,
  tags: [4.80, 10.95],
  strike: 7.00,
  date: [7.15, 10.95],

  // Shot 3: Rise to forward mast; AIS box + lid explode exposing painted PCB (11.2 -> 17.9)
  rise0: 11.20,
  aisOut0: 12.40,
  aisOut1: 13.70,
  aisLid0: 13.05,
  aisLid1: 14.35,
  aisLbl: [12.50, 17.75],
  rings0: 13.30,
  rings1: 26.80,

  // Shot 4: Fast truck right to Prestige 450 flybridge helm pod (17.9 -> 28.0)
  truck0: 17.90,
  truck1: 21.00,
  classA: [18.00, 21.55],
  helmOut0: 21.80,
  helmOut1: 23.20,
  yachtLbl: [21.65, 28.05],
  slotLbl: [24.20, 28.35],

  // Shot 5: Radar arch hinges down 82° aft (28.0 -> 35.0)
  arch0: 28.20,
  hinge0: 29.40,
  hinge1: 31.20,
  radarLbl: [29.55, 34.80],

  // Shot 6: Orbit back to SP-48 mast; hypothetical sweep + missing reflector (35.0 -> 46.4)
  back0: 34.90,
  back1: 37.80,
  sweep: [35.40, 39.20],
  sweepLbl: [35.50, 39.00],
  reflLbl: [39.10, 46.20],
  query: [42.80, 46.25],

  // Near-Silence #1 (room tone only, before "Next, sound.")
  hush1: [46.40, 48.90],

  // Shot 7: Dive to stern 1,000 W motor + flatline + horn ghost on mast (48.9 -> 58.3)
  dive0: 48.20,
  dive1: 50.20,
  motorOut0: 49.00,
  motorOut1: 50.40,
  motorLbl: [49.15, 53.50],
  flat: [49.40, 53.55],
  tiltHorn0: 52.20,
  hornLbl: [52.80, 58.15],

  // Shot 8 & 9: SP-48 closes; IPS 600 forward-facing pod reveal + hull split (58.3 -> 66.85)
  close0: 57.60,
  close1: 58.95,
  timeLbl: [58.55, 66.55],
  podLbl: [58.90, 66.40],
  podsIn0: 58.40,
  impact: 63.15,
  drop0: 62.75,

  // Shot 10-12: 3-beat collision-free NTSB archival evidence finale (66.85 -> 80.00)
  fig07: 66.85,
  totalLbl: [66.95, 79.85],
  fig06: 71.20,
  board: 75.60,

  // Near-Silence #2 (room tone only, before final question)
  hush2: [70.90, 73.60],
};

export const SHOTS = [
  [0.00,  'S1: Bright studio full low 3/4 bow, SP-48 closed, slow orbit'],
  [4.20,  'S2: Wide 3/4 high, wave lift of 3 perception layers + internal bay'],
  [11.20, 'S3: Rise to forward mast, AIS box + lid explode revealing PCB'],
  [17.90, 'S4: Fast truck right to Prestige 450 helm pod + empty AIS slot'],
  [28.20, 'S5: Slow push on titanium radar arch hinging down 82 deg aft'],
  [34.90, 'S6: Orbit back to SP-48 mast, ghost sweep, octahedral reflector slot'],
  [48.20, 'S7: Dive to stern 1,000 W motor + flatline, tilt to Rule 33 horn slot'],
  [58.30, 'S8: Low 3/4 front-quarter reveal of lifted hull & twin bronze IPS pods'],
  [62.90, 'S9: Grazing waterline macro, forward-facing blades split SP-48 at 7:12 PM'],
  [66.85, 'S10: Full-width NTSB fig07_pod_damage.png + TOTAL DAMAGE banner'],
  [71.20, 'S11: Full-width NTSB fig06_usv_damage.png (Near-Silence #2)'],
  [75.60, 'S12: Stacked 2-up studio evidence board holding open question'],
];
