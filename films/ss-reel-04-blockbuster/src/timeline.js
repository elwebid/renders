// Silicon Sagas Reel 04 — Blockbuster. The single timeline (seconds).
// Picture, voice, labels, subtitles and checks all read this file.
// Units: studs (1 stud = 8 mm), Y up, desk at y = 0, baseplate top y = 0.3.
// 1080x1920, 30 fps, DUR = 30 s (900 frames). Animation steps at 12 fps
// (stop-motion "on twos"); camera, focus and flying bricks move on ones.
//
// VO: MEASURED timings from vo/timeline.json (Edge TTS
// en-US-BrianMultilingualNeural, delivered 2026-12-09 by the VO agent).
// The VO agent delivered 7 lines (v02 dropped "It looked obvious then.";
// v03 merges the stores + late-fees lines into one 6.4 s line). Picture
// beats (T) are fixed by the treatment's beat table and do NOT move with
// the voice; the label windows below are synced to the measured line
// starts instead. `say` is the TTS spelling; `en` is the subtitle/display
// text (digits on screen, per the treatment).
export const DUR = 30;
export const ANIM_FPS = 12;
export const q = t => Math.floor(t * ANIM_FPS + 1e-6) / ANIM_FPS;      // step time (12 fps)
export const qc = t => Math.ceil(t * ANIM_FPS - 1e-6) / ANIM_FPS;      // first stepped frame at/after t

export const T = {
  // picture beats (treatment beat table — fixed)
  hook: 0,            // store assembling, envelope held out, title
  peak: 3,            // shelves fill, row multiplies, coin stack grows
  fall: 9,            // music cuts; stores topple one by one
  scatterEnd: 13.5,   // all bricks settled; customer small and alone
  rebuild: 15,        // scattered bricks reassemble into the red envelope
  slide: 18,          // envelope slides away across the desk
  reveal: 21,         // pull back: one store left, window glowing warm
  loop: 26,           // camera returns to the frame-1 pose; question
  loopSettle: 28.5,   // camera exactly at the frame-1 pose from here on
  end: 30,
  // label windows [t0, t1] (2D overlay) — synced to the MEASURED voice.
  // The voice's peak content runs to ~14 s, so the fact labels bracket the
  // spoken phrase, not the picture beat (the picture leads the voice by
  // ~1–2 s in the middle; see BUILD-NOTES.md).
  title: [0.4, 3.0],        // THE STORE THAT SAID NO TO NETFLIX
  offer: [0.5, 3.0],        // $50M OFFER · 2000 (envelope held out)
  stores: [7.5, 10.5],      // 9,094 STORES · PEAK 2004 ("9,000 stores" spoken ~10.1 s)
  fees: [8.0, 11.5],        // $800M LATE FEES · 2000 ("late fees" spoken ~11.5 s)
  bankrupt: [14.5, 17.0],   // BANKRUPT · 23 SEPTEMBER 2010 (v04 starts 14.361)
  sold: [17.5, 21.0],       // SOLD · $320M · 2011 (v05 starts 17.557)
  oneStore: [23.0, 26.0],   // ONE STORE LEFT · BEND, OREGON (v06 starts 22.834)
  question: [26.0, 29.7],   // What was your Friday night ritual?
  // collapse choreography
  tipDur: 0.6,        // one store tipping over
  tipGap: 0.35,       // stagger between stores
  scatterDur: 0.8,    // bricks arcing to their scattered rest spots
  // envelope build / slide
  envBuild: 3.0,      // 15.0–18.0 bricks fly to envelope slots
  envSlide: 3.0,      // 18.0–21.0 envelope slides off frame right
  // store rebuild (one store left)
  rebuildDur: 3.0,    // 21.0–24.0 bricks fly back to hero slots
  glowIn: [23.0, 24.0],   // warm window glow fades in
  glowOut: [27.0, 29.0],  // …and back out, so frame 899 matches frame 0 light
};

// narration: MEASURED from vo/timeline.json. Last line ends 28.88 s.
export const VO = [
  { id: 'v01', t: 0.20, dur: 5.555, say: 'In 2000, Netflix founders say they offered to sell Netflix to Blockbuster for fifty million dollars.', en: "In 2000, Netflix's founders say they offered to sell Netflix to Blockbuster for $50 million." },
  { id: 'v02', t: 5.915, dur: 1.25, say: 'Blockbuster said no.', en: 'Blockbuster said no.' },
  { id: 'v03', t: 7.565, dur: 6.396, say: 'Blockbuster was the giant of home video, heading for nine thousand stores, with late fees bringing in about eight hundred million a year.', en: 'Blockbuster was the giant of home video, heading for 9,000 stores, with late fees bringing in about $800 million a year.' },
  { id: 'v04', t: 14.361, dur: 3.036, say: 'Ten years later, Blockbuster filed for bankruptcy.', en: 'Ten years later, Blockbuster filed for bankruptcy.' },
  { id: 'v05', t: 17.557, dur: 4.877, say: 'What was left sold for about three hundred and twenty million, less than a single year of late fees.', en: 'What was left sold for about $320 million, less than a single year of late fees.' },
  { id: 'v06', t: 22.834, dur: 3.19, say: 'Today one store is still open in Bend, Oregon.', en: 'Today one store is still open in Bend, Oregon.' },
  { id: 'v07', t: 26.184, dur: 2.696, say: 'What was your Friday night ritual, and what did you rent first?', en: 'What was your Friday night ritual, and what did you rent first?' },
];

export const CAM = [
  // [t, key, pos, look, fov, aper] — monotone-cubic track (lib.track),
  // closing exactly one orbit (az −28° at t = 0, 332° at t = 30) for the loop.
  [0.0, 'p', [0, 20, 88], [0, 6, 0], 40, 700],
  [3.0, 'p', [4, 21, 84], [0, 6, 0], 40, 700],
  [6.0, 'p', [14, 24, 96], [-2, 6, -4], 40, 700],
  [9.0, 'p', [22, 26, 106], [-4, 6, -6], 38, 650],
  [12.0, 'p', [0, 8, 82], [-10, 4, 7], 38, 650],
  [15.0, 'p', [-4, 8, 74], [-10, 3, 8], 38, 650],
  [18.0, 'p', [-6, 10, 62], [8, 2, 0], 38, 650],
  [21.0, 'p', [8, 20, 95], [0, 2, 0], 38, 650],
  [24.0, 'p', [0, 55, 165], [0, 2, -4], 36, 450],
  [26.0, 'p', [0, 42, 140], [0, 4, -2], 38, 550],
  [28.5, 'p', [0, 20, 88], [0, 6, 0], 40, 700],
  [30.0, 'p', [0, 20, 88], [0, 6, 0], 40, 700],
];

// the frame-1 pose (the loop target; camera returns to exactly this pose)
export const CAM0 = CAM[0];
