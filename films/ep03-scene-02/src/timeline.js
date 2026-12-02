// Episode 3, Scene 2 (REDO) — "Twenty Minutes in the Sky" (75.00 s)
// dark-documentary, three.js per §10. Narration at 0.2 s (Rule 8).
// VO starts: v01 0.2, v02 8.5, v03 18.5, v04 25.5, v05 34.5, v06 47.0, v07 56.0, v08 68.0.
// Subtitle splits at real word starts (voice/words.json, tRel = word t0 + 0.6).
// Key word timings (rel): v02 "14" 2.24, "blast" 5.36; v03 "peaked" 3.56, "16" 4.06;
// v04 "autopilot" 3.22, "10" 5.60; v05 "N704AL" 3.28, "runway" 5.50, "8" 7.14;
// v06 "backyard" 4.16, "paint" 5.42; v07 "They" 3.08; v08 "153" 2.24.
// T.card (72.0) sits AFTER v08 ends (71.12) — the end-card question is spoken
// during the card, so the cue cap must not cut it (the v1 Scene 10 trap).
export const BPM = 96;
export const BEAT = 60 / BPM, BAR = 4 * BEAT;
export const DUR = 75.0;
export const T = {
  wake: 0.0, ignite: 0.2, title: 2.0, takeoff: 2.0,
  alt14830: 10.74, blow: 13.86, peak: 22.56, auto: 28.72, alt10000: 31.1,
  turn: 36.0, land: 40.0, wipe: 45.0, found: 51.16, marks: 52.42, never: 56.0,
  q1: 68.0, card: 72.0, end: 75.0,
};
export const VO = [
  { id: 'v01', t: 0.2, subSplits: [
    { text: 'At 5:07 p.m., Alaska Airlines Flight 1282', tRel: 0.0 },
    { text: 'climbed out of Portland bound for California.', tRel: 4.58 },
  ] },
  { id: 'v02', t: 8.5, subSplits: [
    { text: 'Six minutes later, passing 14,830 feet,', tRel: 0.0 },
    { text: 'the decompression blast ripped open the flight-deck door', tRel: 4.76 },
    { text: 'and drowned the cockpit in roaring wind.', tRel: 7.22 },
  ] },
  { id: 'v03', t: 18.5, subSplits: [
    { text: 'At 5:13 and 41 seconds,', tRel: 0.0 },
    { text: 'the jet peaked at 16,320 feet.', tRel: 3.32 },
  ] },
  { id: 'v04', t: 25.5, subSplits: [
    { text: 'Fifteen seconds later,', tRel: 0.0 },
    { text: 'the pilots twisted the autopilot down from 23,000 feet', tRel: 2.24 },
    { text: 'to 10,000—racing for breathable air.', tRel: 5.34 },
  ] },
  { id: 'v05', t: 34.5, subSplits: [
    { text: 'By 5:26 and 46 seconds,', tRel: 0.0 },
    { text: 'they put N704AL safely back on Runway 28 Left with only eight minor injuries.', tRel: 3.06 },
  ] },
  { id: 'v06', t: 47.0, subSplits: [
    { text: 'That night, the missing panel was found intact in a Portland schoolteacher\'s backyard...', tRel: 0.0 },
    { text: 'and the paint marks on its frame proved something impossible.', tRel: 4.92 },
  ] },
  { id: 'v07', t: 56.0, subSplits: [
    { text: 'Those four bolts didn\'t snap in midair. They were never installed at all.', tRel: 0.0 },
  ] },
  { id: 'v08', t: 68.0, subSplits: [
    { text: 'So how did the door stay shut for 153 flights?', tRel: 0.0 },
  ] },
];
// Readings drawn by the overlay (id, t0, t1, x, y, lines: [font, text, colour]).
// Big numbers are thin Plex Sans; labels are Plex Mono, all caps, tracked.
export const READS = [
  { id: 'takeoff', t0: T.takeoff, t1: 10.0, x: 1180, y: 300, lines: [
    ['200 96px "Plex Sans"', '17:07', '#EEF2F6'],
    ['400 17px "Plex Mono"', 'TAKEOFF · PDX · N704AL', '#C4CED8'],
    ['400 17px "Plex Mono"', '510 FLIGHT HOURS IN SERVICE', '#C4CED8'],
  ] },
  { id: 'alt14830', t0: T.alt14830, t1: 14.2, x: 1180, y: 300, lines: [
    ['200 120px "Plex Sans"', '14,830', '#EEF2F6'],
    ['400 17px "Plex Mono"', 'FT · SIX MINUTES AFTER TAKEOFF', '#C4CED8'],
  ] },
  { id: 'peak', t0: T.peak, t1: 28.0, x: 1180, y: 300, lines: [
    ['200 120px "Plex Sans"', '16,320', '#EEF2F6'],
    ['400 17px "Plex Mono"', 'FT · PEAK ALTITUDE · 17:13:41', '#C4CED8'],
  ] },
  { id: 'auto', t0: T.auto, t1: 34.0, x: 1180, y: 300, lines: [
    ['200 120px "Plex Sans"', '10,000', '#EEF2F6'],
    ['400 17px "Plex Mono"', 'FT · AUTOPILOT · 17:13:56', '#C4CED8'],
    ['400 17px "Plex Mono"', 'RACING FOR BREATHABLE AIR', '#C4CED8'],
  ] },
  { id: 'land', t0: T.land, t1: 45.0, x: 1180, y: 300, lines: [
    ['200 96px "Plex Sans"', '17:26:46', '#EEF2F6'],
    ['400 17px "Plex Mono"', 'RUNWAY 28L · SAFE TOUCHDOWN', '#C4CED8'],
    ['400 17px "Plex Mono"', '8 MINOR INJURIES · 0 FATALITIES', '#C4CED8'],
  ] },
  { id: 'found', t0: T.found, t1: T.never, x: 1180, y: 300, lines: [
    ['200 96px "Plex Sans"', 'FOUND INTACT', '#EEF2F6'],
    ['400 17px "Plex Mono"', 'PORTLAND SCHOOLTEACHER\'S BACKYARD', '#C4CED8'],
  ] },
  { id: 'never', t0: T.never, t1: 68.0, x: 1180, y: 300, lines: [
    ['200 72px "Plex Sans"', 'NEVER INSTALLED', '#EEF2F6'],
    ['400 17px "Plex Mono"', 'THE FOUR BOLTS · PAINT MARKS ON THE FRAME', '#C4CED8'],
  ] },
];
export const ENDCARD = {
  t0: T.q1,
  q1: 'SO HOW DID THE DOOR STAY SHUT FOR 153 FLIGHTS?',
  src: 'FORENSIC RECONSTRUCTION · NTSB AIR-25-04',
};
export const CAM = [
  // Keyframed in main.js (camAt): wide on the whole path, push in to the
  // blowout and the peak, pull back for the landing, low push on the backyard.
  // [t, camX, camY, camZ, lookX, lookY, lookZ, fov].
];
