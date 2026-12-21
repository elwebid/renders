// Single source of truth for Episode 5, Scene 4 ("Flaw #3: The Broken Feedback Loop")
// 90.000 s · 24 fps · 90 BPM (beat = 0.6667 s, bar = 2.6667 s) · E minor
// All VO start times & durations match measured en-US-BrianMultilingualNeural clips (voice/wav/dur.json).
export const DUR = 90.0;
export const FPS = 24;
export const BPM = 90;
export const BEAT = 60 / BPM;

export const VO = [
  { id: 'v01', t: 0.700,  dur: 2.580, text: "Flaw number three is the most alarming:" },
  { id: 'v02', t: 4.400,  dur: 4.976, text: "when a system tries to warn operators—or record what went wrong—the feedback loop breaks." },
  { id: 'v03', t: 13.800, dur: 6.093, text: "Titan's strain gauges captured permanent post-Dive 80 shifts, yet flawed analysis missed them." },
  { id: 'v05', t: 26.200, dur: 4.145, text: "On the Dali, Manual breaker mode burned forty-eight critical seconds" },
  { id: 'v06', t: 35.400, dur: 4.119, text: "while road workers on the bridge had no rapid evacuation alarm." },
  { id: 'v07', t: 42.600, dur: 3.678, text: "On Bayesian, forecasts carried no downburst alert" },
  { id: 'v08', t: 48.600, dur: 2.437, text: "and zero liferafts auto-inflated." },
  { id: 'v09', t: 56.200, dur: 6.211, text: "Even afterward, Flight 1282's cockpit audio was wiped by a two-hour recorder loop," },
  { id: 'v10', t: 68.200, dur: 6.775, text: "and the Dali's VDR mashed bridge microphones into one monoaural track while never recording the engine-room phone." },
  { id: 'v11', t: 81.400, dur: 2.915, text: "So how do engineers actually break this cycle?" },
];

export const SUBS = [
  { t0: 0.65,  t1: 3.95,  text: "Flaw number three is the most alarming:" },
  { t0: 4.35,  t1: 7.98,  text: "when a system tries to warn operators—or record what went wrong—" },
  { t0: 8.02,  t1: 10.25, text: "the feedback loop breaks." },
  { t0: 13.75, t1: 17.65, text: "Titan's strain gauges captured permanent post-Dive 80 shifts," },
  { t0: 17.75, t1: 20.65, text: "yet flawed analysis missed them." },
  { t0: 26.15, t1: 31.10, text: "On the Dali, Manual breaker mode burned 48 critical seconds" },
  { t0: 35.35, t1: 40.30, text: "while road workers on the bridge had no rapid evacuation alarm." },
  { t0: 42.55, t1: 47.00, text: "On Bayesian, forecasts carried no downburst alert" },
  { t0: 48.55, t1: 51.80, text: "and zero liferafts auto-inflated." },
  { t0: 56.15, t1: 59.95, text: "Even afterward, Flight 1282's cockpit audio" },
  { t0: 60.00, t1: 63.25, text: "was wiped by a 2-hour recorder loop," },
  { t0: 68.15, t1: 72.55, text: "and the Dali's VDR mashed bridge microphones into one monoaural track" },
  { t0: 72.60, t1: 75.75, text: "while never recording the engine-room phone." },
  { t0: 81.35, t1: 85.20, text: "So how do engineers actually break this cycle?" },
];

export const T = {
  // V1: Closed-loop control bus (0..12.6 s)
  ignite: 0.0,
  titleWrite0: 0.55,
  titleWrite1: 2.85,
  formula1: 1.40,
  loopBreak: 8.95,      // H(s) -> 0 snap right on "breaks"
  morph0: 11.40,
  morph1: 12.75,

  // V2: Titan post-Dive 80 strain shift (12.75..25.0 s)
  titanSweep0: 13.00,
  titanSweep1: 17.40,
  dive80: 15.80,
  stop1: 17.50,
  diveZoom0: 17.65,
  diveZoom1: 19.75,
  flawedFit: 18.20,
  cursors1: 19.20,

  // V3: Dali Manual breaker penalty + Key Bridge no-alarm gap (25.0..41.5 s)
  daliCut: 25.00,
  breakerRun0: 25.60,
  breakerDrop: 26.30,   // tBus = 0.0 s (Blackout 1)
  breakerAuto: 27.10,   // tBus = 10.0 s
  breakerMan: 30.80,    // tBus = 58.0 s
  daliStop: 31.35,
  bridgePan0: 34.60,
  bridgePan1: 36.20,
  alarmGap: 36.20,

  // V4: Bayesian downburst alert + zero auto-inflated liferafts (41.5..55.6 s)
  bayesCut: 41.50,
  windRun0: 42.10,
  windBurst: 44.20,
  windPeak: 46.80,
  polarShift0: 47.40,
  polarShift1: 49.00,
  heelCliff: 49.40,
  sil1A: 54.20,
  sil1B: 55.60,

  // V5: Flight 1282 2-hr CVR loop overwritten vs 25-hr NTSB demand (55.6..67.0 s)
  cvrCut: 55.60,
  cvrWipe: 59.80,
  cvrPull0: 62.00,
  cvrPull1: 64.50,

  // V6: Dali 4-mic mono VDR + unrecorded engine-room phone (67.0..79.4 s)
  vdrCut: 67.00,
  monoSum: 69.20,
  phoneTilt0: 72.30,
  phoneTilt1: 74.00,
  phoneCut: 74.00,
  sil2A: 79.40,
  sil2B: 80.80,

  // V7: Panoramic 4-Case Broken Feedback Matrix + Closing Question (79.6..90.0 s)
  matrixCut: 79.60,
  matrixLock: 82.40,
  title2Write0: 81.60,
  title2Write1: 84.00,
};

export const SHOTS = [
  { id: 'V1', t0: 0.00,       t1: T.morph0,    name: 'Closed-loop feedback bus snaps open (H(s) -> 0)' },
  { id: 'V2', t0: T.morph0,   t1: T.daliCut,   name: 'Titan post-Dive 80 shift & 5.2x knob zoom' },
  { id: 'V3', t0: T.daliCut,  t1: T.bayesCut,  name: 'Dali 48 s Manual breaker penalty & missing bridge alarm' },
  { id: 'V4', t0: T.bayesCut, t1: T.cvrCut,    name: 'Bayesian missing downburst alert & 0 auto-inflated liferafts' },
  { id: 'V5', t0: T.cvrCut,   t1: T.vdrCut,    name: 'Flight 1282 2-hr CVR overwrite vs 25-hr NTSB demand' },
  { id: 'V6', t0: T.vdrCut,   t1: T.matrixCut, name: 'Dali monoaural VDR collapse & unrecorded engine-room phone' },
  { id: 'V7', t0: T.matrixCut, t1: DUR,        name: '4-Case Broken Feedback Matrix & closing question' },
];

export function buildEvents() {
  const ev = [
    { type: 'ignite', t: 0.0 },
    { type: 'loop_break', t: T.loopBreak },
    { type: 'morph', t: T.morph0, d: T.morph1 - T.morph0 },
    { type: 'run', t: T.titanSweep0 },
    { type: 'dive80', t: T.dive80 },
    { type: 'stop', t: T.stop1 },
    { type: 'dive_zoom', t: T.diveZoom0, d: T.diveZoom1 - T.diveZoom0 },
    { type: 'cursor', t: T.cursors1 },
    { type: 'cursor', t: T.flawedFit },

    { type: 'matchcut', t: T.daliCut },
    { type: 'breaker_drop', t: T.breakerDrop },
    { type: 'breaker_auto', t: T.breakerAuto },
    { type: 'breaker_man', t: T.breakerMan },
    { type: 'stop', t: T.daliStop },
    { type: 'cursor', t: T.daliStop + 0.15 },
    { type: 'alarm_gap', t: T.alarmGap },

    // J-cut wind swell begins softly before visual cut to Bayesian
    { type: 'wind_jcut', t: 40.80, d: 1.50 },
    { type: 'matchcut', t: T.bayesCut },
    { type: 'wind_burst', t: T.windBurst, d: 2.80 },
    { type: 'heel_cliff', t: T.heelCliff },
    { type: 'cursor', t: 49.80 },

    // Silence #1
    { type: 'stop', t: T.sil1A },

    { type: 'matchcut', t: T.cvrCut },
    { type: 'cvr_wipe', t: T.cvrWipe, d: 2.20 },
    { type: 'pull', t: T.cvrPull0, d: T.cvrPull1 - T.cvrPull0 },
    { type: 'cursor', t: 63.20 },

    // J-cut alarm buzz tone enters before Dali VDR cut
    { type: 'vdr_jcut', t: 66.40, d: 1.20 },
    { type: 'matchcut', t: T.vdrCut },
    { type: 'mono_sum', t: T.monoSum, d: 2.40 },
    { type: 'phone_cut', t: T.phoneCut },

    // Silence #2
    { type: 'stop', t: T.sil2A },

    { type: 'pull', t: T.matrixCut, d: T.matrixLock - T.matrixCut },
    { type: 'matrix_lock', t: T.matrixLock },
  ];

  // Glyph ticks for opening & closing beam-traced titles
  const t1Len = 'The Broken Feedback Loop'.length;
  for (let i = 0; i < t1Len; i++) {
    ev.push({
      type: 'glyph',
      t: T.titleWrite0 + ((T.titleWrite1 - T.titleWrite0 - 0.3) * i) / (t1Len - 1),
      pan: -0.5 + (1.0 * i) / (t1Len - 1),
    });
  }
  const t2Len = 'How do engineers break this cycle?'.length;
  for (let i = 0; i < t2Len; i++) {
    ev.push({
      type: 'glyph',
      t: T.title2Write0 + ((T.title2Write1 - T.title2Write0 - 0.3) * i) / (t2Len - 1),
      pan: -0.5 + (1.0 * i) / (t2Len - 1),
    });
  }

  // Knob detents during 5.2x Titan zoom dive
  for (let i = 0; i < 5; i++) {
    ev.push({ type: 'detent', t: T.diveZoom0 + 0.32 + i * 0.36, pan: 0.0 });
  }

  // Dali outage clock ticks marking 48 lost seconds
  for (let i = 0; i < 6; i++) {
    ev.push({ type: 'detent', t: T.breakerAuto + 0.55 + i * 0.55, pan: -0.15 + i * 0.06 });
  }

  return ev.sort((a, b) => a.t - b.t);
}
