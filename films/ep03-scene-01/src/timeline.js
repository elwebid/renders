// Episode 3, Scene 1 (REDO) — "Four Missing Bolts" (45.00 s)
// dark-documentary, three.js per §10. Narration at 0.2 s (Rule 8).
// VO starts: v01 0.2, v02 9.8, v03 20.2, v04 27.5.
// Subtitle splits at real word starts (voice/words.json, tRel = word t0 + 0.6).
// v04 re-timed 2026-12-02 after the comma-form AIR fix (v04 14.821 → 12.325 s):
// investigators 4.12, what 7.46, and 9.92 (rel). The "..." pauses are inside
// the lines: v01 factory…/and (4.58–5.32 rel), v04 case…/what (6.98–7.46 rel)
// and months…/and (9.30–9.92 rel).
export const BPM = 96;
export const BEAT = 60 / BPM, BAR = 4 * BEAT;
export const DUR = 45.0;
export const T = {
  wake: 0.0, ignite: 0.2, title: 4.0, count153: 6.2, alt: 13.0,
  tear: 17.64, ping: 19.0, bolts: 21.0, air: 27.5,
  q1: 35.56, q2: 38.02, card: 43.0, end: 45.0,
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
    { text: 'investigators solved the strangest paradox of the entire case:', tRel: 4.72 },
    { text: 'what held an unbolted door shut for two months...', tRel: 8.06 },
    { text: 'and why did it suddenly let go on Flight 154?', tRel: 10.52 },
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
  // Keyframed in main.js (camAt): whole-body establishing shot, then a steady
  // push-in to the plug station — [t, azimuth, horizontal radius, height, fov, lookY].
  // 0 s: az 0.42, rad 2800, h 650, fov 36 (whole aircraft, sky around it).
  // 17.64 s (tear): az 0.32, rad 1600, h 520, fov 30, lookY 80 (close on the plug).
  // 45 s: az 0.28, rad 1650, h 550, fov 30 (eased back for the end card).
];
