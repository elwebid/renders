// The Missing Record: Boeing Renton Assembly Line (NTSB AIR-25-04) — single-source timeline.
// 96 BPM, 4/4 -> BEAT = 0.625 s, BAR = 2.500 s, 34 bars = 136 beats = 85.000 s exact.
// Every visual key action in HIT sits on a beat or half-beat (0.0 ms error), except two intentional
// breaths (hush1 for the exact 0.600 s pause at "On September 18..." and suck2 before the 2.5D cabin push).
export const BPM = 96;
export const BEAT = 60 / BPM;       // 0.625 s
export const DUR = 85.0;            // 136 beats = 34 bars exact
export const b = n => +(n * BEAT).toFixed(4);

export const HIT = {
  // Beat 1: Opening macro on AIR-25-04 cover -> 3.5-month rewind trace to Renton (0.00 - 6.25 s)
  start:       b(0),                //  0.000  illuminated cover macro (Jan 5, 2024)
  rewindStart: b(2),                //  1.250  pull back & crimson 3.5-month rewind trace leftward
  rentonReach: b(8),                //  5.000  arrive on §1.11.2 Boeing Renton assembly line

  // Beat 2: Spirit AeroSystems fuselage arrival & Flow Days 1-10 (6.25 - 11.875 s)
  spiritLine:  b(11),               //  6.875  "arrived at Boeing's 737 production facility in Renton on August 31, 2023"
  flowTrack:   b(13),               //  8.125  Figure 16 "Fuselage enters facility" ring + Flow Days 1 -> 10 trace

  // Beat 3: Loupe Dive 1 — Five damaged rivets on Spirit fuselage (11.875 - 18.125 s)
  drop1:       b(19),               // 11.875  loupe drops on p060 lower (NCR/NCO "Damaged Rivets")
  dive1:       b(20),               // 12.500  push into lens
  rivetsLit:   b(21),               // 13.125  "Damaged Rivets" + "five discrepant rivets" illuminates
  rivetsCard:  b(23),               // 14.375  reading card: 5 DAMAGED RIVETS · FWD EDGE FRAME
  rise1:       b(27),               // 16.875  rise out of Dive 1
  lift1:       b(28),               // 17.500  loupe lifts

  // Beat 4: Loupe Dive 2 — Left MED plug unbolted & opened (18.125 - 25.000 s)
  drop2:       b(30),               // 18.750  loupe drops on p031 Figure 6 (Open MED Plug)
  dive2:       b(31),               // 19.375  push into Figure 6
  boltPins:    b(32),               // 20.000  4 bolt-removal pins snap onto 2 upper guide + 2 lower hinge
  openCard:    b(33),               // 20.625  reading card: LEFT MED PLUG OPENED · 4 BOLTS REMOVED
  rise2:       b(38),               // 23.750  rise out of Dive 2
  lift2:       b(39),               // 24.375  loupe lifts

  // Beats 5-6: Loupe Dive 3 — Boeing BPI Mandatory Parts-Removal Record & QA Interlock (25.000 - 38.125 s)
  drop3:       b(41),               // 25.625  loupe drops on p059 §1.11.2.1.1
  dive3:       b(42),               // 26.250  push into BPI text
  bpiRule:     b(43),               // 26.875  "required the initiation of a removal record" lights
  bpiCmes:     b(47),               // 29.375  "record in CMES that a previously accepted installation was disturbed"
  bpiQA:       b(51),               // 31.875  lens tracks down to "final quality assurance signoff"
  interlock:   b(52),               // 32.500  interlock card: OPEN PLUG -> CMES RECORD -> QA VERIFICATION
  rise3:       b(58),               // 36.250  rise out of Dive 3
  lift3:       b(59),               // 36.875  loupe lifts

  // Beat 7: Loupe Dive 4 (THE TURN) — 0.600 s silence + RED STAMP: NO REMOVAL RECORD (38.125 - 45.625 s)
  drop4:       b(61),               // 38.125  loupe drops on p060 top ("No removal record... identified in CMES")
  dive4:       b(62),               // 38.750  tight push into verbatim CMES sentence
  noRecLit:    b(63),               // 39.375  sentence illuminates cleanly
  hush1:       40.650,              // 40.650  Near-Silence #1 (locks to exact 0.600 s pause after "On September 18...")
  redStamp:    b(66),               // 41.250  RED STAMP SLAMS: NO REMOVAL RECORD (downbeat!)
  rise4:       b(72),               // 45.000  rise out of Dive 4
  lift4:       b(73),               // 45.625  loupe lifts

  // Beat 8: Sept 19 Closure With Zero Bolts — Figure 17 Timeline + Loupe Dive 5 (Figure 13 Empty Bolt Holes) (45.625 - 52.500 s)
  fig17Sweep:  b(74),               // 46.250  Figure 17 timeline sweeps OPEN -> SEPT 19 1839 CLOSED
  drop5:       b(78),               // 48.750  loupe drops on glass negative plate_holes (NTSB Fig 13)
  develop1:    b(79),               // 49.375  negative -> positive develop front reveals empty arrestor bores
  dive5:       b(80),               // 50.000  push into macro holes + crimson target rings + 0 OF 4 BOLTS card
  rise5:       b(84),               // 52.500  rise out of Dive 5
  lift5:       b(85),               // 53.125  loupe lifts

  // Beat 9: Computer Blind Spot — Zero QA Inspection Triggered (Two Records Side by Side) (52.500 - 59.375 s)
  execLit:     b(87),               // 54.375  p011 Exec Summary "closed without its securing bolts... no QA inspection"
  compare:     b(88),               // 55.000  two records side by side (CMES vs. QUALITY ASSURANCE)
  strikeQA:    b(92),               // 57.500  crimson strike across QA SIGN-OFF -> ZERO INSPECTIONS TRIGGERED
  compOut:     b(96),               // 60.000  comparison clears, glide across p066

  // Beats 10-11: Interior Sidewalls + Signature 2.5D Row 26 Cabin Photograph Space (59.375 - 71.875 s)
  sidewallLit: b(97),               // 60.625  p066 "Install [Left] Interior Sidewalls ... completed Sept 19, 2023"
  cropCabin:   b(99),               // 61.875  crimson 16:9 crop corners on Row 26 negative (plate_cabin)
  drop6:       b(100),              // 62.500  loupe drops on Row 26 negative
  develop2:    b(101),              // 63.125  negative -> positive develop wave
  suck2:       63.600,              // 63.600  Near-Silence #2 (breath before 2.5D cabin arrival)
  dive6:       b(102),              // 63.750  wide push: lens rim expands past viewport edges
  enterCabin:  b(104),              // 65.000  SIGNATURE ARRIVAL inside 2.5D Row 26 cabin photograph
  wallClose:   b(106),              // 66.250  interior cabin sidewall panel descends over 4 empty bolt holes
  wallSealed:  b(110),              // 68.750  panel locked -> 4 BOLTS NEVER LOCATED · SEALED OUT OF SIGHT
  rise6:       b(113),              // 70.625  rise out of 2.5D photograph
  lift6:       b(115),              // 71.875  loupe lifts

  // Beat 12: Second Blind Spot — Cockpit Voice Recorder Overwritten (Loupe Dive 7) (71.875 - 78.750 s)
  drop7:       b(118),              // 73.750  loupe drops on p124 (§2.6.3.1 CVR)
  dive7:       b(119),              // 74.375  push into §2.6.3.1
  cvrLit:      b(120),              // 75.000  "audio for the accident flight had been overwritten" lights crimson
  blindSpot2:  b(125),              // 78.125  BLIND SPOT #2 · 2-HOUR CVR OVERWRITTEN locks with v13
  rise7:       b(126),              // 78.750  rise out of Dive 7
  lift7:       b(127),              // 79.375  loupe lifts

  // Beat 13: Full-Table Custody Pull-Back, Evidence Index & Glass Dimming Close (78.750 - 85.000 s)
  index:       b(128),              // 80.000  full-table custody thread + 7 tags fly into Evidence Index
  endCard:     b(129),              // 80.625  clean closing documentary title card (held 4.375 s >= 4.0 s)
  lightOff:    b(133),              // 83.125  light table ballast clicks softly off; crimson blind spots hold to 85.0
};

// Narration (en-US-BrianMultilingualNeural, -4%/-5%):
// Exact 0.600 s pause between v06 end (40.755 s) and v07 start (41.355 s).
export const VO = [
  {
    id: 'v01', t: 0.400, rate: '-4%',
    text: "The NTSB traced the mistake three and a half months backward to Boeing's Renton assembly line.",
    say:  "The NTSB traced the mistake three and a half months backward to Boeing's Renton assembly line.",
    asr:  "The NTSB traced the mistake three and a half months backward to Boeing's rent and assembly line.",
    subs: [
      { frac: 0.00, text: 'The NTSB traced the mistake three and a half months backward' },
      { frac: 0.64, text: "to Boeing's Renton assembly line." },
    ],
  },
  {
    id: 'v02', t: 9.375, rate: '-4%',
    text: 'On September 18, 2023, workers had to repair damaged rivets on the fuselage delivered by Spirit AeroSystems—',
    say:  'On September eighteenth, twenty twenty-three, workers had to repair damaged rivets on the fuselage delivered by Spirit AeroSystems,',
    asr:  'On September 18, 2023, workers had to repair damaged rivets on the fuselage delivered by Spirit Aero Systems.',
    subs: [
      { frac: 0.00, text: 'On September 18, 2023, workers had to repair damaged rivets' },
      { frac: 0.625, text: 'on the fuselage delivered by Spirit AeroSystems—' },
    ],
  },
  {
    id: 'v03', t: 18.125, rate: '-4%',
    text: 'so they unbolted and opened the left door plug.',
    say:  'so they unbolted and opened the left door plug.',
    subs: [{ frac: 0.00, text: 'so they unbolted and opened the left door plug.' }],
  },
  {
    id: 'v04', t: 25.000, rate: '-4%',
    text: "Under Boeing's rules, opening that plug requires a formal parts-removal record,",
    say:  "Under Boeing's rules, opening that plug requires a formal parts-removal record,",
    subs: [{ frac: 0.00, text: "Under Boeing's rules, opening that plug requires a formal parts-removal record," }],
  },
  {
    id: 'v05', t: 30.625, rate: '-4%',
    text: 'which automatically flags quality inspectors to verify the bolts go back in.',
    say:  'which automatically flags quality inspectors to verify the bolts go back in.',
    subs: [{ frac: 0.00, text: 'which automatically flags quality inspectors to verify the bolts go back in.' }],
  },
  {
    id: 'v06', t: 39.250, rate: '-4%',
    text: 'On September 18...',
    say:  'On September eighteenth...',
    asr:  'On September 18th',
    subs: [{ frac: 0.00, text: 'On September 18...' }],
  },
  {
    // Exact 0.600 s pause after v06 (39.250 + 1.505 = 40.755 -> +0.600 = 41.355)
    id: 'v07', t: 41.355, rate: '-5%',
    text: 'that record was never created.',
    say:  'that record was never created.',
    subs: [{ frac: 0.00, text: 'that record was never created.' }],
  },
  {
    id: 'v08', t: 47.500, rate: '-4%',
    text: 'The next day, the plug was closed with zero bolts.',
    say:  'The next day, the plug was closed with zero bolts.',
    subs: [{ frac: 0.00, text: 'The next day, the plug was closed with zero bolts.' }],
  },
  {
    id: 'v09', t: 53.750, rate: '-4%',
    text: 'Because the computer system never knew it had been opened,',
    say:  'Because the computer system never knew it had been opened,',
    subs: [{ frac: 0.00, text: 'Because the computer system never knew it had been opened,' }],
  },
  {
    id: 'v10', t: 57.450, rate: '-5%',
    text: 'no inspector ever checked it.',
    say:  'no inspector ever checked it.',
    subs: [{ frac: 0.00, text: 'no inspector ever checked it.' }],
  },
  {
    id: 'v11', t: 65.000, rate: '-4%',
    text: 'The interior cabin wall went up, sealing four empty bolt holes out of sight.',
    say:  'The interior cabin wall went up, sealing four empty bolt holes out of sight.',
    asr:  'The interior cabin wall went up, ceiling for empty bolt holes out of sight.',
    subs: [{ frac: 0.00, text: 'The interior cabin wall went up, sealing four empty bolt holes out of sight.' }],
  },
  {
    id: 'v12', t: 72.500, rate: '-4%',
    text: 'And when investigators went looking for what happened inside the cockpit during the blowout,',
    say:  'And when investigators went looking for what happened inside the cockpit during the blowout,',
    subs: [
      { frac: 0.00, text: 'And when investigators went looking for' },
      { frac: 0.48, text: 'what happened inside the cockpit during the blowout,' },
    ],
  },
  {
    id: 'v13', t: 78.050, rate: '-5%',
    text: 'they hit a second blind spot.',
    say:  'they hit a second blind spot.',
    subs: [{ frac: 0.00, text: 'they hit a second blind spot.' }],
  },
];
