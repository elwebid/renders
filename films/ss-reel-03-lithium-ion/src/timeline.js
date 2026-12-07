// Silicon Sagas Reel 03 — The lithium-ion battery. The single timeline (seconds).
// Picture, voice, score, subtitles and checks all read this file.
// Units: millimetres, Y up, floor at y = 0. The hero cell is a generic modern
// 18650 (18 mm diameter x 65 mm height); layers lift on the vertical axis.
//
// VO: EXACT timings from vo/timeline.json (Edge TTS en-US-BrianMultilingualNeural,
// +15%), delivered 2026-12-07. The nine lines total 26.83 s of speech with
// 0.16-0.40 s gaps between them; the last line ends at 29.27 s. Picture beats
// follow these starts, NOT the treatment's estimated beat table (Yoshino
// 13.646, Sony 17.918 run earlier than the table). `say` is the TTS spelling
// from tts/lines.json ("Goodnuff", "Handy cam"); `en` is the subtitle/display
// text with real names and digits. First names and "at Oxford" were dropped
// from the voice — Oxford and the full names live on screen as labels.
export const DUR = 30;

export const T = {
  hook: 0, explode: 2.5, labelsIn: 3.0,
  metalIn: 2.6, spark: 7.2, metalOut: 9.4, labelsOut: 9.5,
  cathode: 9.876, dive: 14.2, diveOut: 17.6,
  close: 18.5, sony: 18.2, nobel: 21.3, dims: 22.5, dimsOut: 26.0,
  loop: 23.628, card: 26.12, cardOut: 29.7, end: 30,
};

// narration: id, start, measured duration, spoken text, shown text
export const VO = [
  { id: 'v01', t: 0.20, dur: 2.06, say: 'This battery took twenty years to invent.', en: 'This battery took twenty years to invent.' },
  { id: 'v02', t: 2.66, dur: 3.619, say: 'Early seventies, Whittingham built the first rechargeable lithium battery.', en: 'Early seventies, Whittingham built the first rechargeable lithium battery.' },
  { id: 'v03', t: 6.439, dur: 3.037, say: 'Lithium metal could short-circuit. Exxon never sold it.', en: 'Lithium metal could short-circuit. Exxon never sold it.' },
  { id: 'v04', t: 9.876, dur: 3.37, say: 'Nineteen eighty, Goodnuff swapped in a cathode. Four volts.', en: 'In 1980, Goodenough swapped in a cathode. 4 V.' },
  { id: 'v05', t: 13.646, dur: 3.872, say: 'Nineteen eighty-five, Yoshino swapped in carbon. Only ions shuttle.', en: 'In 1985, Yoshino swapped in carbon. Only ions shuttle.' },
  { id: 'v06', t: 17.918, dur: 3.033, say: 'Sony sold the first in nineteen ninety-one, in a Handy cam.', en: 'Sony sold the first in 1991, in a Handycam.' },
  { id: 'v07', t: 21.111, dur: 2.357, say: 'Three shared the twenty nineteen Nobel Prize.', en: 'Three shared the 2019 Nobel Prize.' },
  { id: 'v08', t: 23.628, dur: 2.332, say: 'It powers phones, laptops, earbuds.', en: 'It powers phones, laptops, earbuds.' },
  { id: 'v09', t: 26.12, dur: 3.15, say: 'What was the first gadget you owned that never needed a battery swap?', en: 'What was the first gadget you owned that never needed a battery swap?' },
];

// explode: each layer leaves at its own time (top first), returns bottom first.
// Closed spans (y): base 0-2.5, sheets 4-56, can sleeve 4-62, cap 62-64, nub to 66.5.
// OFF is the exploded lift; sheets are 52 tall so the staggered tops read as a staircase.
export const LAYERS = ['base', 'anode', 'separator', 'cathode', 'can'];
export const OFF = { base: 0, anode: 0, separator: 20, cathode: 46, can: 88 };
export const UP = { can: 2.5, cathode: 2.65, separator: 2.8, anode: 2.95, base: 99 };
export const DOWN = { anode: 18.5, separator: 19.5, cathode: 20.5, can: 21.5, base: 99 };
export const UPDUR = 1.4, DOWNDUR = 1.0;
// extra lift for the dive: separator and everything above rise 22 mm more,
// opening the room the camera dives into to watch the ions
export const GAP = { lift: 22, open: [13.6, 14.6], close: [17.6, 18.6], layers: ['separator', 'cathode', 'can'] };

// on-screen labels: [id, t0, t1]; anchors and words live in overlay.js
export const LBL = {
  layers: { t0: T.labelsIn, step: 0.16, t1: T.labelsOut },
  metal: [3.2, 9.4],
  cathode: [10.1, 14.4],
  dimV: [10.8, 14.4],          // 2.4 V -> 4 V, drawn on the cathode layer
  carbon: [14.3, 17.5],        // CARBON - 1985 - METAL GONE (dive macro)
  ions: [14.9, 17.5],          // IONS - SHUTTLE, NEVER METAL (dive macro)
  sony: [18.2, 20.9],          // SONY - 1991 - HANDYCAM stamp
  nobel: [21.3, 23.5],         // NOBEL PRIZE - 2019 stamp
  dimH: [22.5, 26.0],          // 65 MM (height, on the closed cell)
  dimD: [22.5, 26.0],          // 18 MM dia (on the closed cell)
};

// camera: [t, mode, ...] — 'orbit' keys: [t, 'o', az deg, el deg, dist, target{x,y,h}, fov, shiftX];
// 'look' keys: [t, 'l', eye{x,y,h}, target{x,y,h}, fov, shiftX]. Azimuth increases
// steadily (~12 deg/s) so the 30 s orbit closes exactly one full turn: az -28 at
// t=0 and az 332 at t=30 are the same eye, which is what makes the loop seamless.
// The dive eyes sit at az ~150 deg, on the orbit's path at that time.
export const CAM = [
  [0.0, 'o', -28, 16, 220, [0, 40, 0], 30, 0],
  [2.5, 'o', 2, 15, 280, [0, 48, 0], 30, 0],
  [5.0, 'o', 32, 14, 380, [0, 70, 0], 30, 0],
  [9.0, 'o', 80, 13, 400, [0, 78, 0], 30, 0],
  [11.0, 'o', 104, 12, 320, [0, 78, 0], 30, 0],
  [13.6, 'o', 139, 11, 190, [0, 78, 0], 31, 0],
  [14.8, 'l', [42, 58, -74], [0, 32, 0], 32, 0],
  [16.2, 'l', [36, 46, -68], [0, 28, 0], 32, 0],
  [17.6, 'l', [44, 54, -72], [0, 35, 0], 32, 0],
  [19.5, 'o', 185, 14, 360, [0, 70, 0], 30, 0],
  [22.5, 'o', 221, 15, 300, [0, 50, 0], 30, 0],
  [26.1, 'o', 263, 16, 220, [0, 40, 0], 30, 0],
  [27.5, 'o', 281, 16, 220, [0, 40, 0], 30, 0],
  [28.5, 'o', 305, 16, 220, [0, 40, 0], 30, 0],
  [30.0, 'o', 332, 16, 220, [0, 40, 0], 30, 0],
];
