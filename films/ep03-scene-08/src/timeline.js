// Scene 8 — Systemic Failure: Boeing & FAA (80.0 s, 1920x1080, 24 fps)
// Visual Investigation, Canvas 2D. Voice: Brian +10%.
// v01 11.0, v02 9.734, v03 8.861, v04 14.71 (dur.json). Total speech 44.305 s.
export const BPM = 96;
export const BEAT = 60 / BPM;
export const BAR = BEAT * 4;
export const DUR = 80.0;
export const T = {
  start: 0.0,
  title: 2.0,
  boeing: 10.0,
  faa: 30.0,
  count: 46.0,
  fallout: 58.0,
  card: 74.0,
  end: 80.0,
  // Boeing highlight wipes (voice-driven)
  hlBoeing: 14.0,   // v02: "failure to provide adequate training, guidance, and oversight"
  hlParts: 22.0,    // v02: "parts-removal process"
  // FAA highlight wipe
  hlFAA: 30.0,      // v03: "ineffective ... surveillance and audit planning"
  // recommendation dots (one per 0.35 s from 47.0)
  dotsStart: 47.0,
  // fallout cards (one per 1.2 s from 58.0)
  card1: 58.0, card2: 59.2, card3: 60.4,
};
// Voice starts. Splits from voice/words.json (word-start times, tRel).
// v01: "Chair" 4.52, "of" 7.82. v02: "specifically" 4.70 (2 cues — the 3rd
// would be 1.55 s, under the 1.8 s floor). v03: "citing" 3.96, "that" 6.20.
// v04: "The" 2.22, "Boeing" 4.64, "and" 8.58, "through" 11.04.
export const VO = [
  { id: 'v01', t: 2.0, subSplits: [{ text: 'When the NTSB issued its probable cause on June 24, 2025,', tRel: 0 }, { text: 'Chair Jennifer Homendy stressed that Flight 1282 was not the story', tRel: 4.52 }, { text: 'of one forgetful mechanic—it was an institutional collapse.', tRel: 7.82 }] },
  { id: 'v02', t: 14.0, subSplits: [{ text: "The board blamed Boeing's inadequate training, guidance, and oversight—", tRel: 0 }, { text: 'specifically its failure to fix repetitive, well-documented breakdowns in its parts-removal process.', tRel: 4.70 }] },
  { id: 'v03', t: 30.0, subSplits: [{ text: 'And it named the Federal Aviation Administration as a contributing factor,', tRel: 0 }, { text: 'citing ineffective surveillance and audit planning', tRel: 3.96 }, { text: 'that failed to force Boeing to close those known gaps.', tRel: 6.20 }] },
  { id: 'v04', t: 58.0, subSplits: [{ text: 'The fallout reshaped the industry:', tRel: 0 }, { text: 'The FAA grounded the MAX 9 fleet,', tRel: 2.22 }, { text: 'Boeing paid roughly 443 million dollars in airline compensation,', tRel: 4.64 }, { text: 'and moved to bring fuselage manufacturing back in-house', tRel: 8.58 }, { text: 'through a 4.7-billion-dollar acquisition of Spirit AeroSystems.', tRel: 11.04 }] },
];
// Probable-cause paragraph crop on p-136.png (1700x2200 @200dpi).
// Paragraph (from pdftotext -bbox, pt x 2.7778): x 200-1478, y 1239-1683.
// The crop's right edge is 22 px past the text's right margin (1478) so the
// last word of each line is not cut by the panel border (caught in r1).
export const CAUSE_CROP = { sx: 200, sy: 1239, sw: 1300, sh: 444 };
// Highlight bands, in crop-relative fractions (y0,y1 of the crop height).
// Boeing line "failure to provide adequate training, guidance, and oversight":
// tex y 1322-1400 -> (83-161)/444. "parts removal process": tex y 1403-1442
// -> (164-203)/444. FAA "ineffective ... surveillance and audit planning":
// tex y 1522-1603 -> (283-364)/444.
export const HL = {
  boeing: { y0: 83 / 444, y1: 161 / 444 },
  parts: { y0: 164 / 444, y1: 203 / 444 },
  faa: { y0: 283 / 444, y1: 364 / 444 },
};
