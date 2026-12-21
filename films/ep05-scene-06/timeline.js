// Three Links · Four Closed Reports (ep05-scene-06) — Single source of truth timeline.
// 80 BPM, 4/4 -> BEAT = 0.750 s (18 frames @ 24 fps), BAR = 3.000 s (72 frames), 20 bars = 80 beats = 60.000 s exact.
export const BPM = 80, BEAT = 60 / BPM, DUR = 60.0;
export const b = n => +(n * BEAT).toFixed(4);

// Every key action sits strictly on a beat or half-beat (0.0 ms error), except hush1 & hush2 (acoustic breaths).
export const HIT = {
  lift0: b(0.5),         // 0.375  opening loupe lifts off the glass
  tags: b(2),            // 1.500  4 report header catalogue strips start snapping in (+0.75 s each: 1.50, 2.25, 3.00, 3.75)
  rails: b(7),           // 5.250  3 blank flaw alignment rails etch across glass
  flawRows: b(13),       // 9.750  3 flaw row headers & 12 empty sockets lock (9.75, 10.875, 12.00)
  drop1: b(19),          // 14.250 loupe drops onto Flaw 01 exhibits (ex4_loder -> ex2_p073)
  dive1: b(20),          // 15.000 push into Dive 1
  lit1a: b(21),          // 15.750 ex4_loder verbatim line lights ("never been assessed at anchor with her sails down")
  lit1b: b(23),          // 17.250 ex2_p073 Finding #5 lights ("did not perform adequate testing, including cycle life")
  rise1: b(26),          // 19.500 rise out of Dive 1 to Row 1 quad sweep
  r1c1: b(28),           // 21.000 Row 1 checkmark badge 1 (AIR-25-04)
  r1c2: b(29),           // 21.750 Row 1 checkmark badge 2 (MIR-25-36)
  r1c3: b(30),           // 22.500 Row 1 checkmark badge 3 (MIR-25-40)
  r1c4: b(31),           // 23.250 Row 1 checkmark badge 4 (MAIB 22/2026)
  r1Lock: b(32),         // 24.000 4 / 4 ✓ tally locks
  drop2: b(34),          // 25.500 loupe drops onto Flaw 02 (ex1_p060 + plate_holes glass negative)
  dev2: b(35),           // 26.250 plate_holes negative -> positive develop wave
  dive2: b(36),          // 27.000 push into Dive 2
  lit2: b(36.5),         // 27.375 ex1_p060 "No removal record" lights
  rise2: b(38),          // 28.500 rise out of Dive 2 to Row 2 quad sweep
  r2c1: b(39),           // 29.250 Row 2 checkmark badge 1 (AIR-25-04)
  r2c2: b(40),           // 30.000 Row 2 checkmark badge 2 (MIR-25-36)
  r2c3: b(41),           // 30.750 Row 2 checkmark badge 3 (MIR-25-40)
  r2c4: b(42),           // 31.500 Row 2 checkmark badge 4 (MAIB 22/2026 -> 8/12)
  drop3: b(44),          // 33.000 loupe drops onto Flaw 03 (ex3_p018 + plate_bridge glass negative)
  dev3: b(45),           // 33.750 plate_bridge negative -> positive develop wave (Dali night helm)
  dive3: b(46),          // 34.500 push into Dive 3
  lit3a: b(47),          // 35.250 ex3_p018 unrecorded electric phone lights
  lit3b: b(48.5),        // 36.375 ex3_p018 parametric VDR gaps light
  rise3: b(50),          // 37.500 rise out of Dive 3 to full 4-report quad
  r3c1: b(52),           // 39.000 Row 3 checkmark badge 1 (AIR-25-04)
  r3c2: b(53),           // 39.750 Row 3 checkmark badge 2 (MIR-25-36)
  r3c3: b(54),           // 40.500 Row 3 checkmark badge 3 (MIR-25-40)
  r3c4: b(55),           // 41.250 Row 3 checkmark badge 4 (MAIB 22/2026 -> 12/12)
  hush1: 41.4,           // Near-Silence #1 before 12/12 convergence lock (off-grid breath by design)
  fullLock: b(56),       // 42.000 4 vertical 3-link disaster chains ignite (12 / 12 ✓)
  drop4: b(62),          // 46.500 loupe drops onto central Row-2 convergence link
  dive4: b(63),          // 47.250 magnify central link inside lens
  hush2: 48.75,          // Near-Silence #2 on "..." pause before link breaks (off-grid breath by design)
  breakLink: b(66),      // 49.500 signature shear slash snaps central link & decouples all 4 chains
  lift4: b(70),          // 52.500 loupe lifts; pull back to full brushed-aluminum table frame
  endCard: b(72),        // 54.000 closing documentary title plate (holds 6.0 s >= 4.0 s)
  dimDown: b(73),        // 54.750 light table gently dims (1.0 -> 0.62)
};

// Exact verbatim voiceover (60 words, en-US-BrianMultilingualNeural, rate "-5%")
export const VO = [
  {
    id: 'v01',
    t: 0.75,
    rate: '-5%',
    text: 'Put all four reports on one light table, and the pattern is unmistakable.',
    say: 'Put all four reports on one light table, and the pattern is unmistakable.',
    subs: [
      { frac: 0.0, text: 'Put all four reports on one light table, and the pattern is unmistakable.' },
    ],
  },
  {
    id: 'v02',
    t: 9.0,
    rate: '-5%',
    text: 'Every single disaster needed all three flaws lining up at once:',
    say: 'Every single disaster needed all three flaws lining up at once:',
    subs: [
      { frac: 0.0, text: 'Every single disaster needed all three flaws lining up at once:' },
    ],
  },
  {
    id: 'v03',
    t: 15.0,
    rate: '-5%',
    text: 'an untested real-world operating state,',
    say: 'an untested real-world operating state,',
    subs: [
      { frac: 0.0, text: 'an untested real-world operating state,' },
    ],
  },
  {
    id: 'v04',
    t: 24.75,
    rate: '-5%',
    text: 'an unlogged defect quietly spending the margin,',
    say: 'an unlogged defect quietly spending the margin,',
    asr: 'An unlocked defect quietly spending the margin.',
    subs: [
      { frac: 0.0, text: 'an unlogged defect quietly spending the margin,' },
    ],
  },
  {
    id: 'v05',
    t: 33.0,
    rate: '-5%',
    text: 'and a warning or recording loop that failed right when seconds mattered.',
    say: 'and a warning or recording loop that failed right when seconds mattered.',
    subs: [
      { frac: 0.0, text: 'and a warning or recording loop that failed right when seconds mattered.' },
    ],
  },
  {
    id: 'v06',
    t: 46.8,
    rate: '-5%',
    text: 'Break any one of those three links...',
    say: 'Break any one of those three links.',
    subs: [
      { frac: 0.0, text: 'Break any one of those three links...' },
    ],
  },
  {
    id: 'v07',
    t: 49.65,
    rate: '-5%',
    text: 'and the catastrophe never happens.',
    say: 'and the catastrophe never happens.',
    subs: [
      { frac: 0.0, text: 'and the catastrophe never happens.' },
    ],
  },
];
