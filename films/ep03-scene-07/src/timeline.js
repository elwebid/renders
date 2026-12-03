// Single source of truth for Episode 3, Scene 7: "Metal That Catches the Mistake" (70.000 s, 24 fps, 120 BPM).
// Read by src/film.js (3D animation, camera, overlay, EV), tools/export_timeline.mjs, tools/make_srt.py, and mix.py.

export const FULL = 70.0;
export const FPS = 24;
export const BPM = 120;
export const BEAT = 60 / BPM;       // 0.500 s
export const BAR = 4 * BEAT;        // 2.000 s (35 bars total)

// 11 visual beats — every single beat strictly 6.0–7.0 s (100% within 5–8 s retention rule)
export const SHOTS = [
  { id: 'B01', t0: 0.0,  t1: 6.0,  name: 'Hook: exploded 737-9 MED plug self-assembling around empty bolt bore' },
  { id: 'B02', t0: 6.0,  t1: 12.0, name: 'Section cut: 45-deg hatched cabin wall cutaway reveals plug bay' },
  { id: 'B03', t0: 12.0, t1: 18.0, name: '19 NTSB recommendations & yellow cabin pressure / upward creep load' },
  { id: 'B04', t0: 18.0, t1: 25.0, name: 'Green primary system: 12 stop pads, guide tracks, 4 tethered bolts' },
  { id: 'B05', t0: 25.0, t1: 31.0, name: 'Violet twin secondary retention devices (forward + aft) engage' },
  { id: 'B06', t0: 31.0, t1: 38.0, name: 'Explode & remove all 4 primary bolts on hanging lanyards (0 of 4)' },
  { id: 'B07', t0: 38.0, t1: 44.5, name: 'Zero-bolt upward creep stress test -> Silence #1 -> 1/20x dead-stop' },
  { id: 'B08', t0: 44.5, t1: 50.5, name: 'Twin-lock verification: 0/4 bolts, 12/12 stop pads safely engaged' },
  { id: 'B09', t0: 50.5, t1: 57.5, name: 'Sidewall interlock test -> Silence #2 -> cabin panel physically blocked' },
  { id: 'B10', t0: 57.5, t1: 63.5, name: 'Secondary lock engaged, 4 bolts home, wall seats flush (A-25-33)' },
  { id: 'B11', t0: 63.5, t1: 70.0, name: '2026 fleet-wide rollout verdict & engineering drawing title block' },
];

// Exact measured durations from voice/wav/dur.json (en-US-BrianMultilingualNeural, Whisper ASR 9/9 OK)
export const VO = [
  { id: 'v01', t: 0.50,  dur: 3.145, subEnd: 4.60,  en: 'Good engineering assumes humans will miss a bolt—' },
  { id: 'v02', t: 6.20,  dur: 2.997, subEnd: 10.50, en: 'and builds metal that catches the mistake anyway.' },
  { id: 'v03', t: 12.50, dur: 3.185, subEnd: 17.20, en: 'Alongside nineteen new safety recommendations,' },
  { id: 'v04', t: 18.50, dur: 5.019, subEnd: 24.60, en: 'Boeing and Spirit AeroSystems redesigned the 737-9 door plug' },
  { id: 'v05', t: 25.40, dur: 2.858, subEnd: 30.10, en: 'to add two secondary retention devices.' },
  { id: 'v06', t: 31.80, dur: 2.828, subEnd: 36.80, en: 'Even if all four primary bolts are left out,' },
  { id: 'v07', t: 42.85, dur: 4.150, subEnd: 49.60, en: 'those secondary locks physically block the panel from creeping upward—' },
  { id: 'v08', t: 53.45, dur: 3.423, subEnd: 57.80, en: 'and prevent workers from closing the wall unnoticed,' },
  { id: 'v09', t: 58.60, dur: 3.678, subEnd: 63.60, en: 'with fleet-wide retrofits beginning in 2026.' },
];

// Master speed curve (1.0 = normal mechanism cadence, 0.05 = 1/20 slow motion at the dead-stop impact)
export const SPEED = [
  [0.0,  1.0],
  [37.5, 1.0],
  [40.4, 0.25],
  [41.0, 0.05],    // 1/20 speed entering Silence #1 & dead-stop impact at 42.400 s
  [43.4, 0.05],
  [44.6, 0.25],
  [50.5, 1.0],
  [70.0, 1.0],
];

// Canonical musical & mechanical cues (seconds, aligned to 120 BPM grid where appropriate)
export const CUE = {
  assemble0:   0.60,     // exploded plug layers glide inward along Z axes
  assemble1:   3.80,     // plug seats firmly onto fuselage jambs
  head1:       0.75,     // "Fail-safe metal."
  wallCut0:    6.20,     // 45-deg world-space hatched section plane sweeps cabin wall
  wallCut1:    7.80,
  wallLift0:   12.20,    // cabin sidewall lifts clear out of frame to expose full bay
  wallLift1:   13.40,
  dyeLoad:     12.80,    // System 1: warm yellow cabin pressure & upward creep load
  recs0:       13.00,    // 19 NTSB safety recommendations cascade (19 ticks over 2.7 s)
  recs1:       15.70,
  dyeHinge:    18.40,    // System 2a: grey-green lower arrestor hinges
  dyePads:     19.20,    // System 2b: 12 steel stop pads & matching plug stop fittings
  dyeTrack:    20.20,    // System 2c: upper guide tracks & rollers
  dyeBolts:    21.20,    // System 2d: 4 primary bolts + curved visual lanyards
  hardCutLock: 25.00,    // hard cut on Beat 51 to symmetrical twin-lock elevation
  dyeSecFwd:   25.40,    // System 3a: grey-violet Secondary Retention Device #1 (Forward)
  dyeSecAft:   26.10,    // System 3b: grey-violet Secondary Retention Device #2 (Aft)
  secEngage0:  27.20,    // both secondary retention cam arms pivot into engaged lock
  secEngage1:  27.80,    // twin lock click!
  boltsOut0:   31.60,    // explode / unscrew & pull all 4 primary bolts out onto hanging lanyards
  boltsOut1:   34.80,    // 0 OF 4 primary bolts installed
  focusOn:     35.20,    // Focus Mode: green primary dims to neutral; yellow load + violet locks pop
  creepStart:  38.00,    // cabin pressurization cycles drive unbolted plug upward (+Y)
  silence1a:   40.80,    // SILENCE #1 begins (1.60 s pure silence in 1/20x slow motion)
  lockImpact:  42.40,    // DEAD-STOP IMPACT: twin secondary jaws slam hard against frame stop blocks!
  verifyHold:  44.80,    // wide pull-back: 0/4 bolts vs 12/12 pads locked comparison
  focusOff:    50.20,    // restore system colours entering cabin wall interlock test
  unlatch0:    50.70,    // Secondary Lock #1 rotates UNENGAGED -> blocker wing swings into cabin
  unlatch1:    51.40,
  silence2a:   51.80,    // SILENCE #2 begins (1.20 s pure silence as sidewall glides in)
  wallHit1:    53.00,    // PHYSICAL COLLISION #1: Row 26 sidewall slams off protruding red blocker!
  wallHit2:    55.40,    // second gentle nudge physically blocked again
  relock0:     57.60,    // Secondary Lock #1 rotates cleanly back to ENGAGED LOCK
  relock1:     58.20,
  boltsIn0:    58.40,    // all 4 primary bolts lift off lanyards & seat home cleanly
  boltsIn1:    59.30,
  wallClose0:  59.40,    // Row 26 sidewall (cut still open!) glides smoothly flush
  wallClose1:  60.60,
  verdict:     63.80,    // "2026" Fleet-wide retrofits verdict headline
  titleBlock:  64.60,    // ruled engineering drawing title block bottom-left (after last sub ends 63.6 s)
};

// Spherical dye fronts: each subsystem takes colour from where mechanical force/signal enters it
export const DYE = [
  { g: 'load',   t0: CUE.dyeLoad,   dur: 0.85, from: 'loadCenter', sys: 'energy' },
  { g: 'hinges', t0: CUE.dyeHinge,  dur: 0.65, from: 'hingeFwd',   sys: 'primary' },
  { g: 'pads',   t0: CUE.dyePads,   dur: 0.90, from: 'padMidFwd',  sys: 'primary' },
  { g: 'tracks', t0: CUE.dyeTrack,  dur: 0.70, from: 'trackFwd',   sys: 'primary' },
  { g: 'bolts',  t0: CUE.dyeBolts,  dur: 0.75, from: 'boltUpFwd',  sys: 'primary' },
  { g: 'secFwd', t0: CUE.dyeSecFwd, dur: 0.65, from: 'secFwdPiv',  sys: 'control' },
  { g: 'secAft', t0: CUE.dyeSecAft, dur: 0.65, from: 'secAftPiv',  sys: 'control' },
];

// 19 NTSB Safety Recommendations (AIR-25-04 §4.1: 11 FAA A-25-15..25 + 8 Boeing A-25-26..33)
export const RECS_19 = [
  // 11 FAA recommendations (A-25-15 .. A-25-25)
  { id: 'A-25-15', org: 'FAA', key: true,  note: 'Retrofit AD' },
  { id: 'A-25-16', org: 'FAA', key: false, note: '' },
  { id: 'A-25-17', org: 'FAA', key: false, note: '' },
  { id: 'A-25-18', org: 'FAA', key: false, note: '' },
  { id: 'A-25-19', org: 'FAA', key: false, note: '' },
  { id: 'A-25-20', org: 'FAA', key: false, note: '' },
  { id: 'A-25-21', org: 'FAA', key: false, note: '' },
  { id: 'A-25-22', org: 'FAA', key: false, note: '' },
  { id: 'A-25-23', org: 'FAA', key: false, note: '' },
  { id: 'A-25-24', org: 'FAA', key: false, note: '' },
  { id: 'A-25-25', org: 'FAA', key: false, note: '' },
  // 8 Boeing recommendations (A-25-26 .. A-25-33)
  { id: 'A-25-26', org: 'BOE', key: true,  note: 'Certify fix' },
  { id: 'A-25-27', org: 'BOE', key: true,  note: 'Retrofit SB' },
  { id: 'A-25-28', org: 'BOE', key: false, note: '' },
  { id: 'A-25-29', org: 'BOE', key: false, note: '' },
  { id: 'A-25-30', org: 'BOE', key: false, note: '' },
  { id: 'A-25-31', org: 'BOE', key: false, note: '' },
  { id: 'A-25-32', org: 'BOE', key: false, note: '' },
  { id: 'A-25-33', org: 'BOE', key: true,  note: 'Escape detect' },
];
