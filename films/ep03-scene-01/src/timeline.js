// Episode 3, Scene 1 (REDO) — "Four Missing Bolts" (45.00 s)
// dark-documentary, three.js per §10. Narration at 0.2 s (Rule 8).
// VO starts: v01 0.2, v02 9.8, v03 20.2, v04 27.5.
// Subtitle splits at real word starts (voice/words.json, tRel = word t0 + 0.6).
// The "..." pauses are inside the lines: v01 factory…/and (4.58–5.32 rel),
// v04 case…/what (9.26–9.82 rel) and months…/and (11.72–12.38 rel).
export const BPM = 96;
export const BEAT = 60 / BPM, BAR = 4 * BEAT;
export const DUR = 45.0;
export const T = {
  wake: 0.0, ignite: 0.2, title: 4.0, count153: 6.2, alt: 13.0,
  tear: 17.64, ping: 19.0, bolts: 21.0, air: 27.5,
  q1: 37.9, q2: 40.5, card: 43.0, end: 45.0,
};
export const VO = [
  { id: 'v01', t: 0.2, subSplits: [
    { text: 'Four critical bolts were missing from this brand-new Boeing 737 the day it left the factory...', tRel: 0.0 },
    { text: 'and yet it flew 153 normal flights without a single warning.', tRel: 5.92 },
  ] },
  { id: 'v02', t: 9.8, subSplits: [
    { text: 'Then, six minutes after takeoff from Portland at 14,830 feet,', tRel: 0.0 },
    { text: 'a 63-pound section of the cabin wall tore straight off beside Row 26.', tRel: 5.8 },
  ] },
  { id: 'v03', t: 20.2, subSplits: [
    { text: 'Every single one of the 177 people on board survived—', tRel: 0.0 },
    { text: 'largely because seat 26A was empty.', tRel: 4.88 },
  ] },
  { id: 'v04', t: 27.5, subSplits: [
    { text: 'When the NTSB released its final report, AIR-25-04,', tRel: 0.0 },
    { text: 'investigators solved the strangest paradox of the entire case:', tRel: 7.26 },
    { text: 'what held an unbolted door shut for two months...', tRel: 10.42 },
    { text: 'and why did it suddenly let go on Flight 154?', tRel: 12.98 },
  ] },
];
// Readings drawn by the overlay (id, t0, t1, x, y, lines: [font, text, colour]).
// Big numbers are thin Plex Sans; labels are Plex Mono, all caps, tracked.
export const READS = [
  { id: 'count153', t0: T.count153, t1: 12.0, x: 1180, y: 300, lines: [
    ['200 120px "Plex Sans"', '153', '#EEF2F6'],
    ['400 17px "Plex Mono"', 'FLIGHTS · WITHOUT FOUR ESSENTIAL BOLTS', '#C4CED8'],
  ] },
  { id: 'alt', t0: T.alt, t1: 17.0, x: 1180, y: 300, lines: [
    ['200 120px "Plex Sans"', '14,830', '#EEF2F6'],
    ['400 17px "Plex Mono"', 'FT · SIX MINUTES AFTER TAKEOFF', '#C4CED8'],
  ] },
  { id: 'plug', t0: T.tear, t1: 21.0, x: 1180, y: 300, lines: [
    ['200 96px "Plex Sans"', '63 LB', '#EEF2F6'],
    ['400 17px "Plex Mono"', 'MID-CABIN DOOR PLUG · ROW 26', '#C4CED8'],
  ] },
  { id: 'surv', t0: T.bolts, t1: 27.0, x: 1180, y: 300, lines: [
    ['200 96px "Plex Sans"', '177', '#EEF2F6'],
    ['400 17px "Plex Mono"', 'ABOARD · 0 FATALITIES', '#C4CED8'],
    ['400 17px "Plex Mono"', 'SEAT 26A · EMPTY', '#F2C48D'],
  ] },
  { id: 'air', t0: T.air, t1: 36.0, x: 1180, y: 300, lines: [
    ['200 96px "Plex Sans"', 'AIR-25-04', '#EEF2F6'],
    ['400 17px "Plex Mono"', 'NTSB FINAL REPORT · JUN 2025', '#C4CED8'],
  ] },
];
export const ENDCARD = {
  t0: T.card,
  q1: 'WHAT HELD AN UNBOLTED DOOR SHUT FOR TWO MONTHS?',
  q2: 'AND WHY DID IT SUDDENLY LET GO ON FLIGHT 154?',
  src: 'FORENSIC RECONSTRUCTION · NTSB AIR-25-04',
};
export const CAM = [
  // [t, mode, ...] — pure translation dolly, fixed orientation (stars stay put).
  // eye and target both drift along FWD; FOV narrows 34 -> 30 for the push-in.
  [0.0, 'd', 300, 260, 640, 0, 0, 0, 34],
  [45.0, 'd', 300, 260, 640, 0, 0, 0, 30],
];
