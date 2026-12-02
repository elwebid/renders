// Episode 3, Scene 3: "How a Door Plug Locks — And Escapes"
// Single source of truth for timeline, beats, voiceover, subtitles, labels, dimensions, camera keys, and audio events.
// 100 BPM, 4/4: 1 beat = 0.600 s exact (matches both 0.600 s "..." pauses!), 1 bar = 2.400 s, 37.5 bars = 90.000 s.

export const FPS = 24;
export const BPM = 100;
export const BEAT = 60 / BPM;       // 0.600 s
export const BAR = 4 * BEAT;        // 2.400 s
export const DUR = 90.0;
export const b = (bar, beat = 0) => +((bar - 1) * BAR + beat * BEAT).toFixed(4);

// Verified measured speech durations from voice/wav/dur.json (en-US-BrianMultilingualNeural)
export const VO = [
  { id: 'v01', t: 0.600,  dur: 6.444, text: "A mid-exit door plug fills an optional emergency exit that lower-density airlines like Alaska don't use," },
  { id: 'v02', t: 7.700,  dur: 3.561, text: "hidden behind a normal cabin wall at Row 26." },
  { id: 'v03', t: 14.400, dur: 2.794, text: "And here is why it didn't blow out on Flight One." },
  { id: 'v04', t: 18.000, dur: 3.711, text: "A plug door is slightly wider than the hole in the fuselage." },
  { id: 'v05', t: 22.800, dur: 5.240, text: "In flight, cabin air pressure slams it outward against twelve steel stop pads..." },
  // Exact 0.600 s pause at "..." (28.040 -> 28.640 s) — Near-Silence #1
  { id: 'v06', t: 28.640, dur: 2.714, text: "locking it tighter the higher the plane climbs." },
  { id: 'v07', t: 32.400, dur: 2.915, text: "Cabin pressure alone can never push it straight out." },
  { id: 'v08', t: 37.200, dur: 2.896, text: "There is only one way a door plug can escape:" },
  { id: 'v09', t: 40.900, dur: 5.240, text: "it has to slide straight upward first, lifting its fittings clear of those twelve pads." },
  { id: 'v10', t: 49.200, dur: 4.096, text: "Stopping that upward slide is the only job of four small bolts—" },
  { id: 'v11', t: 54.200, dur: 3.863, text: "two upper guide-track bolts, and two lower arrestor bolts." },
  { id: 'v12', t: 61.800, dur: 5.773, text: "With all four missing, every takeoff, landing, and pressurization cycle ratcheted the panel upward—" },
  { id: 'v13', t: 68.800, dur: 5.215, text: "fraction of a millimeter by fraction of a millimeter—for 153 flights..." },
  // Exact 0.600 s pause at "..." (74.015 -> 74.615 s) — Near-Silence #2
  { id: 'v14', t: 74.615, dur: 2.729, text: "until Flight 154 cleared the lip." },
  { id: 'v15', t: 80.400, dur: 5.790, text: "Which raises an even bigger question: how do four bolts vanish inside a Boeing factory?" },
];

// Build synchronized single-language English subtitle cues.
// Each cue holds >= max(1.8 s, speech + 0.6 s) and never overlaps the next cue.
export const SUBS = VO.map((v, i) => {
  const next = VO[i + 1];
  const t0 = +(Math.max(0, v.t - 0.08)).toFixed(3);
  const needEnd = Math.max(t0 + 1.85, v.t + v.dur + 0.56);
  const hardLimit = next ? +(next.t - 0.08).toFixed(3) : 89.20;
  // On exact 0.600 s ellipsis pauses, end cleanly right before the next cue enters (t0 gives 0.08 lead + 0.52 tail = speech + 0.600 s)
  const t1 = +(Math.min(needEnd, hardLimit)).toFixed(3);
  // Tidy line split for any line > 62 chars so single-line width stays well inside 1440 px
  const lines = splitSub(v.text);
  return { id: v.id, t0, t1, text: v.text, lines };
});

function splitSub(s) {
  if (s.length <= 64) return [s];
  const mid = Math.floor(s.length / 2);
  let best = -1, bestD = 999;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === ' ') {
      const d = Math.abs(i - mid);
      // Slight preference for splitting after punctuation (comma, colon, em-dash)
      const bonus = /[,:—]/.test(s[i - 1] || '') ? -8 : 0;
      if (d + bonus < bestD) { bestD = d + bonus; best = i; }
    }
  }
  if (best < 0) return [s];
  return [s.slice(0, best), s.slice(best + 1)];
}

// Key structural & mechanical timestamps (seconds)
export const T = {
  // Beat 1: Plug vs Active Emergency Exit Door (0.0 -> 7.2)
  start:        0.00,
  activeSplit:  1.20,   // Active door splits outboard along +X
  activeGone:   5.80,   // Active door clears out; MED plug seats flush

  // Beat 2: Orbit to Cabin Interior + Row 26 Wall Peel (7.2 -> 14.4)
  orbitCabin:   7.20,
  wallPeel:    10.20,   // Row 26 cabin wall & thermal blanket explode inboard (-X)
  wallGone:    14.10,   // Cabin wall & blanket dissolve cleanly out of frame

  // Beat 3: Exploded Overlap Profile — Wider Than the Hole (14.4 -> 22.8)
  profileStart: 14.40,
  plugInspect:  16.80,  // Plug offsets slightly inboard (-X) to show flange wider than hole
  dimsIn:       17.60,  // Perspective dimension lines draw across opening vs plug span
  dimsOut:      22.50,

  // Beat 4: 12 Machined Steel Stop Pads Wave (22.8 -> 28.04)
  padsStart:    22.80,
  padWave:      24.20,  // 12 stop pads pulse sequentially 01..12
  plugSeat:     26.10,  // Plug slams outboard into crisp steel-on-steel seat contact

  // Pause 1: Exact 0.600 s pause & Near-Silence #1 (28.040 -> 28.640)
  sil1A:        28.040,
  sil1B:        28.640,

  // Beat 5: Outward Cabin Pressure Clamping Shut (28.64 -> 36.8)
  pressureOn:   28.640, // Outward cyan pressure vectors surge + stop pads glow amber clamp
  pushTest:     33.00,  // Outward mechanical push attempt rebounds solidly against 12 pads
  pressureOff:  36.40,

  // Beat 6: Only Escape Path — Slide Straight Upward (36.8 -> 48.6)
  escapeStart:  36.80,
  slideUpA:     41.20,  // Plug translates straight +Y (upward) along guide rails
  slideClear:   43.80,  // All 12 plug fittings completely clear the 12 fuselage stop pads
  slideDown:    46.00,  // Plug settles cleanly back down to seated position

  // Beat 7 & 8: Macro Dive Inside — 4 Empty Crimson Bolt Holes (48.6 -> 61.6)
  diveIn:       48.60,  // Camera dives inside hardware bay; practical interior fill ramps up
  upperStop:    50.40,  // Rock-still macro on 2 upper guide-track bolt bores
  upperPull:    51.60,  // 2 upper ghost bolts slide out and dissolve -> empty crimson bores
  lowerGlide:   54.00,  // Vertical crane glide down frame to 2 lower arrestor bolt bores
  lowerStop:    55.40,  // Rock-still macro on 2 lower arrestor bolt bores
  lowerPull:    56.20,  // 2 lower ghost bolts slide out and dissolve -> empty crimson bores
  fourReveal:   58.20,  // Pull slightly back framing all 4 empty crimson bolt holes together

  // Beat 9 & 10: 153-Cycle Upward Ratchet Creep (61.6 -> 74.015)
  creepStart:   61.80,  // Side elevation of stop-pad lip + live cycle counter & vernier gauge
  creepMid:     68.40,  // Cycle 085 -> accelerating climb 086..153
  creepHold:    74.015, // Cycle 153 frozen at 97% lip height (hair's breadth from clearing)

  // Pause 2: Exact 0.600 s pause & Near-Silence #2 (74.015 -> 74.615)
  sil2A:        74.015,
  sil2B:        74.615,

  // Beat 11: Flight 154 Lip Clearance & Explosive Separation (74.615 -> 80.6)
  f154Clear:    74.615, // Final upward slip clears the steel lip (100% -> 114%)
  f154Blowout:  75.55,  // Violent outward pressure blast ejects the 63-lb plug along +X
  pullBack:     76.20,  // Fast axial pull-back & exterior studio orbit

  // Beat 12: Austere Exploded Stillness & Factory Question (80.6 -> 90.0)
  endingCard:   81.20,
  end:          90.00,
};

// Anchored 3D label & dimension windows (every window satisfies readcheck: letters/15 + 1.5 s)
export const LBL = {
  // Beat 1: Plug vs Active Exit (short, crisp labels)
  active:   [0.95,  5.60],
  plugInit: [1.90,  6.70],
  // Beat 2: Exploded Row 26 cabin layers (column on right side)
  layers:   { t0: 10.20, step: 0.14, t1: 14.55 },
  // Beat 3: Perspective dimensions (Wider than the hole)
  dimHole:  [17.50, 22.40],
  dimPlug:  [18.20, 22.40],
  // Beat 4: 12 Steel Stop Pads
  pads:     [23.30, 28.00],
  // Beat 5: Outward Pressure Clamp
  pressure: [28.90, 36.20],
  locked:   [32.30, 36.40],
  // Beat 6: Upward Escape Path
  upAxis:   [37.70, 46.80],
  cleared:  [42.10, 46.80],
  // Beat 7 & 8: 4 Empty Crimson Bolt Holes
  upperB:   [49.40, 54.00],
  lowerB:   [54.30, 58.65],
  allFour:  [57.85, 61.90],
  // Beat 9 & 10: 153-Cycle Creep
  creepHud: [62.20, 74.00],
  // Beat 11: Flight 154 Release
  f154Tag:  [76.35, 80.60],
  // Beat 12: Austere Final Diagnostic Plate
  endPlate: [81.40, 89.80],
};

// Monotone cubic camera keyframes:
// 'o' orbit: [t, 'o', azDeg, elDeg, dist, [tx, ty, tz], fov, shiftX]
// 'l' look:  [t, 'l', [ex, ey, ez], [tx, ty, tz], fov, shiftX]
// World coords (1 unit = 10 mm): +X outboard (sky), -X inboard (cabin), +Y up, +Z forward, -Z aft.
// Note: az=0 looks from +Z; az=90 looks from +X (directly at exterior skin); az=270 (-90) looks from -X (directly at cabin interior).
export const CAM = [
  // Beat 1: Exterior 3/4 hero — Active Emergency Exit splitting from MED plug
  [0.00,  'o',  52,  14, 335, [ 10,   2,   0], 26, -40],
  [3.60,  'o',  64,  11, 312, [  8,   2,   0], 26,  60],
  [6.80,  'o',  84,   9, 298, [  0,   2,   0], 26,  40],

  // Beat 2: Continuous orbit around forward edge into Cabin Interior (Row 26 wall peel — wide enough for all 4 layers!)
  [8.60,  'o', 148,   8, 336, [-16,   0,   0], 26,  20],
  [10.20, 'o', 214,   8, 354, [-24,   0,   0], 26,  90],
  [12.20, 'o', 224,  11, 384, [-26,   0,   0], 26, 150],
  [14.20, 'o', 220,  14, 368, [-18,   0,   0], 26, 130],

  // Beat 3: Clean interior-high 3/4 framing BOTH cutout & wider inboard-offset plug + unclipped perspective dimensions!
  [16.20, 'o', 214,  18, 344, [ -6,  14,   0], 26,  30],
  [18.60, 'o', 206,  21, 336, [ -6,  16,   0], 26,  10],
  [21.60, 'o', 204,  16, 326, [ -6,  10,   0], 26,  20],

  // Beat 4: Sweep into clean interior 3/4 framing all 12 Steel Stop Pads (6 FWD + 6 AFT)
  [23.80, 'o', 236,   7, 294, [ -4,   2,   2], 26,  95],
  [26.20, 'o', 228,   5, 268, [ -4,   4,  10], 26,  85],
  [28.04, 'o', 224,   4, 248, [ -4,   4,  12], 26,  70],
  // Pause 1: Rock-still hold during exact 0.600 s silence
  [28.64, 'o', 224,   4, 248, [ -4,   4,  12], 26,  70],

  // Beat 5: Outward Cabin Pressure Clamping It Tighter (wide enough to read all 15 cyan vectors + 12 glowing pads)
  [30.60, 'o', 240,  10, 298, [ -8,   0,   0], 26,  60],
  [33.40, 'o', 248,   8, 292, [ -6,   0,   0], 26,  45],
  [36.40, 'o', 240,   6, 278, [ -4,   6,   6], 26,  50],

  // Beat 6: Clean unobstructed interior elevation inside rib bay for Upward-Only Escape Path (ZERO rib occlusion!)
  [38.40, 'o', 234,   3, 224, [ -4,  18,  20], 26,  75],
  [41.20, 'o', 230,   3, 212, [ -4,  20,  22], 26,  75],
  [44.20, 'o', 230,   4, 212, [ -4,  25,  22], 26,  75],
  [46.80, 'o', 234,   5, 222, [ -4,  18,  18], 26,  55],

  // Beat 7: Dive inside the hardware bay — Macro on 2 EXPOSED Upper Guide-Track Crimson Bolt Holes (Y=+62.5)
  [49.40, 'l', [-118,  70,  64], [ -9,  61,   8], 28,  15],
  [50.60, 'l', [-108,  66,  50], [ -9,  61,   2], 28,  25],
  [53.80, 'l', [-108,  65,  46], [ -9,  61,   0], 28,  25],

  // Beat 8: Vertical crane glide down to 2 EXPOSED Lower Arrestor Crimson Bolt Holes -> Pull back to frame ALL 4 cleanly!
  [55.20, 'l', [-110, -54,  50], [ -9, -61,   2], 28,  25],
  [57.80, 'l', [-110, -56,  46], [ -9, -61,   0], 28,  25],
  [59.60, 'o', 256,   2, 342, [ -6,  -2,   0], 26,  65],
  [61.60, 'o', 246,   3, 326, [ -6,   4,   6], 26,  65],

  // Beat 9 & 10: Signature Shot — Clear oblique cutaway profile showing Dark Fuselage Stop Pad + Climbing Silver Plug Fitting!
  [63.20, 'l', [ -56,  29, 124], [ -3,  25,  31], 26,  75],
  [68.40, 'l', [ -48,  30, 114], [ -3,  27,  31], 26,  68],
  [71.60, 'l', [ -40,  31, 102], [ -3,  28,  31], 26,  58],
  [74.015,'l', [ -36,  32,  95], [ -3,  29,  31], 26,  52],
  // Pause 2: Frozen macro hold during exact 0.600 s silence at Cycle 153
  [74.615,'l', [ -36,  32,  95], [ -3,  29,  31], 26,  52],

  // Beat 11: Flight 154 Lip Clearance -> Smooth forward +Z exterior arc tracking explosive outward blowout (zero wall clipping!)
  [75.55, 'l', [ -38,  30, 148], [  6,  22,  24], 26,  20],
  [76.80, 'l', [  45,  42, 265], [ 24,  12,   8], 26, -20],
  [78.60, 'l', [ 185,  72, 295], [ 26,   6,   0], 26, -100],
  [80.60, 'o',  52,  14, 392, [ 24,   4,   0], 26, -155],

  // Beat 12: Austere high 3/4 studio drift — detached plug & bare 12 pads + 4 glowing crimson bores
  [85.20, 'o',  38,  13, 404, [ 22,   3,   0], 26, -185],
  [90.00, 'o',  26,  12, 414, [ 22,   3,   0], 26, -195],
];

// Deterministic sound & visual cue event generator (exported to events.json for mix.py)
export function buildEvents() {
  const ev = [];
  // Beat 1: Active door split & plug seat
  ev.push({ t: 0.20, type: 'sweep' });
  ev.push({ t: T.activeSplit, type: 'activeSplit' });
  ev.push({ t: 4.90, type: 'plugClick' });

  // Beat 2: Row 26 cabin wall & insulation peel
  ev.push({ t: T.wallPeel, type: 'wallPeel' });
  ev.push({ t: T.wallPeel + 0.35, type: 'foilPeel' });

  // Beat 3: Exploded overlap & perspective dimensions
  ev.push({ t: T.plugInspect, type: 'slideSoft' });
  ev.push({ t: LBL.dimHole[0], type: 'dim', id: 'dimHole' });
  ev.push({ t: LBL.dimPlug[0], type: 'dim', id: 'dimPlug' });

  // Beat 4: 12 steel stop pads sequential wave (6 FWD + 6 AFT) + heavy seat lock
  for (let i = 0; i < 12; i++) {
    const isFwd = i < 6;
    ev.push({ t: +(T.padWave + i * 0.13).toFixed(3), type: 'padPing', n: i, pan: isFwd ? -0.45 : 0.45 });
  }
  ev.push({ t: T.plugSeat, type: 'seatClank' });

  // Beat 5: First hit after Near-Silence #1 -> heavy pressure clamp + outward push test rebound
  ev.push({ t: T.pressureOn, type: 'clampLock' });
  ev.push({ t: T.pressureOn + 0.15, type: 'pressureSwell', dur: 6.5 });
  ev.push({ t: T.pushTest, type: 'pushBlock' });
  ev.push({ t: T.pushTest + 1.15, type: 'pushBlock' });

  // Beat 6: Upward-only escape demonstration
  ev.push({ t: T.slideUpA, type: 'slideUp' });
  ev.push({ t: T.slideClear, type: 'clearChime' });
  ev.push({ t: T.slideDown, type: 'slideDown' });
  ev.push({ t: T.slideDown + 1.05, type: 'seatSoft' });

  // Beat 7 & 8: Dive inside -> 4 empty crimson bolt holes
  ev.push({ t: T.diveIn - 0.35, type: 'dive' }); // J-cut swoosh before camera enters bay
  ev.push({ t: T.upperStop, type: 'borePing', n: 0, pan: -0.35 });
  ev.push({ t: T.upperPull, type: 'boltVanish', n: 0, pan: -0.35 });
  ev.push({ t: T.upperPull + 0.45, type: 'boltVanish', n: 1, pan: 0.35 });
  ev.push({ t: T.lowerGlide, type: 'travel' });
  ev.push({ t: T.lowerStop, type: 'borePing', n: 2, pan: -0.35 });
  ev.push({ t: T.lowerPull, type: 'boltVanish', n: 2, pan: -0.35 });
  ev.push({ t: T.lowerPull + 0.45, type: 'boltVanish', n: 3, pan: 0.35 });
  ev.push({ t: T.fourReveal, type: 'fourHit' });

  // Beat 9 & 10: 153-cycle upward ratchet clicks (accelerating across 62.2 -> 73.95 s)
  const ratchetCount = 34;
  for (let i = 0; i < ratchetCount; i++) {
    const u = i / (ratchetCount - 1);
    // Ease-in acceleration: slower spaced cycles at first, tighter rapid ratchet approaching 153
    const rt = 62.20 + (73.85 - 62.20) * Math.pow(u, 0.78);
    ev.push({ t: +rt.toFixed(3), type: 'ratchet', u: +u.toFixed(3), pan: (i % 2 === 0 ? -0.22 : 0.22) });
  }
  ev.push({ t: 62.40, type: 'cycleBed', dur: 11.4 });

  // Beat 11: First hit after Near-Silence #2 -> Flight 154 lip clearance + explosive blowout!
  ev.push({ t: T.f154Clear, type: 'lipClear' });
  ev.push({ t: T.f154Blowout, type: 'blowout' });
  ev.push({ t: T.pullBack, type: 'pull' });

  // Beat 12: Austere ending diagnostic hit
  ev.push({ t: T.endingCard, type: 'endTone' });

  // Subtle label draw ticks
  for (const [id, win] of Object.entries(LBL)) {
    if (id === 'layers') {
      for (let i = 0; i < 4; i++) ev.push({ t: +(win.t0 + i * win.step).toFixed(3), type: 'label', id: 'layer' + i });
    } else if (!id.startsWith('dim')) {
      ev.push({ t: win[0], type: 'label', id });
    }
  }

  ev.sort((a, b) => a.t - b.t);
  return ev;
}
