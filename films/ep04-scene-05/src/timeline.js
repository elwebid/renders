// Single source of truth for Episode 4, Scene 5 ("The Machine Was Screaming")
// 85.0 s · 24 fps · 84 BPM (beat = 0.7143 s) · D minor
export const DUR = 85.0;
export const FPS = 24;
export const BPM = 84;
export const BEAT = 60 / BPM;

export const VO = [
  { id: 'v01', t: 0.700,  dur: 10.416, text: "OceanGate promised passengers its Real-Time Monitoring System—strain gauges and acoustic sensors listening for snapping fibers—would give early warning long before failure." },
  { id: 'v02', t: 15.400, dur: 1.570,  text: "Look at the actual data." },
  { id: 'v03', t: 20.600, dur: 4.714,  text: "Before Dive 80, the hull's strain response was smooth and predictable." },
  { id: 'v04', t: 32.400, dur: 2.146,  text: "After that loud bang on Dive 80..." },
  // Exact 0.600 s acoustic silence gap between v04 end (34.445s) and v05 onset (35.045s)
  { id: 'v05', t: 35.015, dur: 2.126,  text: "the baseline shifted permanently." },
  { id: 'v06', t: 47.400, dur: 7.305,  text: "Strain gauges began showing abnormal, non-linear spikes even at shallow depths across multiple spots on the hull." },
  { id: 'v07', t: 62.200, dur: 3.309,  text: "The machine was screaming that its layers had separated." },
  { id: 'v08', t: 70.000, dur: 8.395,  text: "Yet the NTSB concluded OceanGate's analysis of its own data was fundamentally flawed—and instead of retiring the hull, they kept diving." },
];

export const SUBS = [
  { t0: 0.65,  t1: 4.48,  text: "OceanGate promised passengers its Real-Time Monitoring System—" },
  { t0: 4.52,  t1: 8.05,  text: "strain gauges and acoustic sensors listening for snapping fibers—" },
  { t0: 8.09,  t1: 12.20, text: "would give early warning long before failure." },
  { t0: 15.35, t1: 17.85, text: "Look at the actual data." },
  { t0: 20.55, t1: 26.20, text: "Before Dive 80, the hull's strain response was smooth and predictable." },
  { t0: 32.35, t1: 34.95, text: "After that loud bang on Dive 80..." },
  { t0: 35.00, t1: 37.90, text: "the baseline shifted permanently." },
  { t0: 47.35, t1: 51.24, text: "Strain gauges began showing abnormal, non-linear spikes" },
  { t0: 51.28, t1: 55.60, text: "even at shallow depths across multiple spots on the hull." },
  { t0: 62.15, t1: 66.25, text: "The machine was screaming that its layers had separated." },
  { t0: 69.95, t1: 75.34, text: "Yet the NTSB concluded OceanGate's analysis of its own data was fundamentally flawed—" },
  { t0: 75.38, t1: 79.80, text: "and instead of retiring the hull, they kept diving." },
];

export const T = {
  // B01-B02: RTM schematic
  ignite: 0.0,
  titleWrite0: 0.50,
  titleWrite1: 2.80,
  aePing1: 6.80,
  aePing2: 7.45,
  aePing3: 8.15,
  promiseTag: 12.20,

  // B03: Text into geometry -> axes & formula
  morph0: 15.20,
  morph1: 18.00,
  formula0: 17.60,

  // B04-B05: Pre-Dive 80 clean linear sweep
  preSweep0: 20.20,
  preSweep1: 26.40,
  preStack0: 26.50,
  preStack1: 32.10,

  // B06: Dive 80 acoustic bang -> vertical RED line -> exact 0.600 s silence
  dive80Bang: 33.20,
  silence1_0: 34.35,
  silence1_1: 35.04,
  postShiftDraw: 35.05,

  // B07: STOP -> 6.5x knob-zoom -> CH2 Amber delta cursors
  stop1: 38.45,
  diveZoom0: 38.60,
  diveZoom1: 41.20,
  cursors: 41.40,
  formulaMutate: 41.80,

  // B08: Shallow-depth non-linear spikes
  pullShallow0: 45.80,
  pullShallow1: 48.00,
  run2: 48.00,
  spikeSweep0: 48.20,
  spikeSweep1: 52.40,

  // B09-B10: Match cut -> 4-channel matrix -> 5-ply delamination scream
  matchCut: 52.75,
  multiSpotsBeat: 59.20,
  delamPush0: 62.00,
  delamPush1: 65.50,
  delamPeel0: 62.60,
  delamPeel1: 66.20,

  // B11-B13: Silence #2 -> panoramic pull-back -> flawed fit -> Dives 81-88 -> RED STAMP
  stop2: 68.50,
  pullFinal0: 68.50,
  pullFinal1: 71.80,
  silence2_1: 70.00,
  flawedFit0: 71.50,
  dives81_88_0: 73.80,
  dives81_88_1: 77.60,
  stampHit: 77.70,
};

export const SHOTS = [
  { id: 'S1', t0: 0.00,         t1: 13.50,        name: 'RTM system schematic & acoustic emission promise' },
  { id: 'S2', t0: 13.50,        t1: T.dive80Bang, name: 'Text-into-geometry axis & pre-Dive 80 linear curve' },
  { id: 'S3', t0: T.dive80Bang, t1: T.pullShallow0, name: 'Vertical red Dive 80 line, 0.600s pause, 6.5x baseline shift dive' },
  { id: 'S4', t0: T.pullShallow0, t1: T.matchCut,   name: 'Non-linear shallow-depth spikes' },
  { id: 'S5', t0: T.matchCut,   t1: T.stop2,      name: '4-channel multi-location matrix & 5-ply delamination scream' },
  { id: 'S6', t0: T.stop2,      t1: DUR,          name: 'Panoramic Dive 1-88 flawed analysis & RED STAMP: HULL KEPT IN SERVICE' },
];

export function buildEvents() {
  const ev = [
    { type: 'ignite', t: 0.0 },
    { type: 'ae_ping', t: 5.10, freq: 1850, pan: -0.3 },
    { type: 'ae_ping', t: 6.80, freq: 2150, pan: 0.2 },
    { type: 'ae_ping', t: 7.45, freq: 2450, pan: -0.2 },
    { type: 'ae_ping', t: 8.15, freq: 2700, pan: 0.3 },
    { type: 'ae_ping', t: 12.20, freq: 1650, pan: 0.0 },
    { type: 'morph', t: T.morph0, d: T.morph1 - T.morph0 },
    { type: 'run', t: T.preSweep0 },
  ];

  // Beam writing title glyphs
  const titleChars = 'Real-Time Monitoring'.length;
  for (let i = 0; i < titleChars; i++) {
    ev.push({
      type: 'glyph',
      t: T.titleWrite0 + ((T.titleWrite1 - T.titleWrite0 - 0.3) * i) / (titleChars - 1),
      pan: -0.5 + (1.0 * i) / (titleChars - 1),
    });
  }

  // Formula glyphs at 17.60
  for (let i = 0; i < 8; i++) {
    ev.push({ type: 'glyph', t: T.formula0 + i * 0.09, pan: -0.6 + i * 0.05 });
  }

  // Pre-Dive 80 repeatability sweep ticks
  for (let i = 0; i < 6; i++) {
    ev.push({ type: 'sweep_tick', t: 21.0 + i * 1.8, pan: -0.4 + i * 0.16 });
  }

  // Dive 80 loud bang + vertical red line + Silence #1
  ev.push({ type: 'dive80_bang', t: T.dive80Bang });
  ev.push({ type: 'stop', t: T.stop1 });
  ev.push({ type: 'dive_zoom', t: T.diveZoom0, d: T.diveZoom1 - T.diveZoom0 });
  for (let i = 0; i < 5; i++) {
    ev.push({ type: 'detent', t: T.diveZoom0 + 0.35 + i * 0.48, pan: 0.0 });
  }
  ev.push({ type: 'cursor', t: T.cursors });
  ev.push({ type: 'glyph', t: T.formulaMutate, pan: -0.5 });

  // Shallow-depth spikes
  ev.push({ type: 'run', t: T.run2 });
  for (const ts of [48.7, 49.4, 50.15, 50.85, 51.65]) {
    ev.push({ type: 'spike', t: ts, pan: -0.35 + (ts - 48.7) * 0.25 });
  }

  // Match cut to 4-channel matrix & delamination cascade
  ev.push({ type: 'matchcut', t: T.matchCut });
  for (let i = 0; i < 4; i++) {
    ev.push({ type: 'spike', t: 54.0 + i * 0.85, pan: -0.4 + i * 0.25 });
  }
  ev.push({ type: 'ae_ping', t: 59.20, freq: 2200, pan: 0.0 });
  ev.push({ type: 'delam_scream', t: T.delamPeel0, d: T.delamPeel1 - T.delamPeel0 });

  // Silence #2 + pull-back + Dives 81..88 + RED STAMP
  ev.push({ type: 'stop', t: T.stop2 });
  ev.push({ type: 'pull', t: T.pullFinal0, d: T.pullFinal1 - T.pullFinal0 });
  ev.push({ type: 'cursor', t: T.flawedFit0 });
  for (let d = 81; d <= 88; d++) {
    ev.push({
      type: 'dive_tick',
      t: T.dives81_88_0 + ((d - 81) / 7) * (T.dives81_88_1 - T.dives81_88_0),
      dive: d,
      pan: -0.2 + ((d - 81) / 7) * 0.6,
    });
  }
  ev.push({ type: 'stamp', t: T.stampHit });

  return ev.sort((a, b) => a.t - b.t);
}
