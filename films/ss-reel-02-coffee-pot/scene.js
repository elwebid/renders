// ---------- Silicon Sagas Reel 02: The First Webcam (30 s, 1080x1920, 30 fps) ----------
// Watercolor Brush, native vertical: one locked sheet, a slow tilt down it.
// The coffee pot is a specimen plate; stamps, a monitor and a globe wash arrive as the story unfolds.
// RULING REVERSED (Firman, 4 Dec 2026, 15:22 SGT): use three fingers, then render.
// The goodbye beat now shows three fingers pressing the power switch, per Cambridge's
// own switch-off page: the last picture shows the fingers of Daniel Gordon, Martyn
// Johnson and Quentin Stafford-Fraser pressing the power-off switch on the Acorn
// Archimedes, 10:54 local (09:54 UTC), Wednesday 22 August 2001. The earlier ruling
// against "three fingers" no longer stands.
// Facts per FACTS-verified.md: 1991 setup was an internal lab-network camera (not a webcam on
// the web until Nov 1993); no "downstairs" (researchers trekked across a multi-floor building);
// the sold pot was the last, longest-serving Krups pot — that qualifier lives in the narration,
// the stamp itself stays short.
//
// SFX cues for the mix stage (no audio is rendered here): shutter click ~0.4 s, coffee-drip
// click ~0.8 s, brush rustle on each painting-in, pencil scratch on the hand note, soft
// mechanical tick at 15.3 / 16.5 / 17.7 s (monitor refresh), toggle-switch click ~22 s,
// stamp thump at 24.6 s.

// ---------- timeline ----------
const DUR = 30; window.DUR = DUR;
const VO = [ // id, start, duration, English, '' (no second-language line)
  // FINAL VOICE (2026-12-04): Edge TTS en-US-BrianMultilingualNeural, speed 1.15.
  // Starts/durations measured from vo/timeline.json; display text from lines.json
  // `text` fields (digits, no em dashes). The `say` fields are pronunciation-only
  // and must never appear on screen. Gaps between lines are 0.25 s throughout.
  ['v01', 0.2, 3.379, 'The world\'s first webcam... was built from pure laziness.', ''],
  ['v02', 3.829, 4.776, 'In 1991, researchers walked to the Trojan Room, finding the pot empty.', ''],
  ['v03', 8.855, 2.769, 'Stafford-Fraser and Jardetzky pointed a camera at it.', ''],
  ['v04', 11.874, 3.871, 'It sent a grainy 128-by-128 picture three times a minute.', ''],
  ['v05', 15.995, 2.289, 'November 1993, it hit the web.', ''],
  ['v06', 18.534, 3.734, 'Almost ten years later it switched off, 09:54 UTC.', ''],
  ['v07', 22.518, 4.802, 'The last, longest-serving Krups pot sold on eBay for 3,350 pounds.', ''],
  ['v08', 27.57, 1.674, 'What would you point a live camera at?', ''],
];
window.VO = VO;

// ---------- palette (Silicon Sagas warm sunlit, mapped onto the style) ----------
const COFFEE = '#3d2b1f', AMBER = '#B45309', GLASS = '#6b4a2f', TEAL = '#0D6E6E',
      VERM = '#c8442a', LIGHT = '#f3e2c8', SKIN = '#c99a72', BEIGE = '#e8dcc8';

// ---------- camera: locked sheet, one slow vertical tilt down it ----------
// Sheet world: x 0–1080, y 0–2620. The frame (1080x1920) slides from y 0 to y 700.
const camYf = monotone([[0, 0], [3, 0], [9, 90], [14, 220], [19, 380], [24, 520], [27, 620], [30, 700]]);

// ---------- world ----------
let BG = null, GRIDCV = null, STAMP_CAM = null, STAMP_DATE = null, STAMP_PRICE = null;
const POT = {}, CAM = {}, FIG = {}, MON = {}, GLOBE = {}, HAND = {};
let STEAM = [];

function washPoly(c, pts, fill, a, passes = 3, jit = 5) {
  for (let p = 0; p < passes; p++) {
    c.beginPath(); pts.forEach(([x, y], i) => { const yy = y + (i % 3 === 0 ? rnd(-jit, jit) : 0); i ? c.lineTo(x, yy) : c.moveTo(x, yy); });
    c.closePath(); c.globalAlpha = a / passes * 1.6; c.fillStyle = fill; c.fill();
  }
  c.globalAlpha = 1;
}
const circlePts = (cx, cy, r, n = 14) => { const p = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; };
const ellipsePts = (cx, cy, rx, ry, n = 20) => { const p = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; };

// background washes for the whole tall sheet (extended well below the frame, fading to paper)
function buildBG() {
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 2800;
  const c = cv.getContext('2d');
  c.fillStyle = PAPER; c.fillRect(0, 0, 1080, 2800);
  let g = c.createLinearGradient(0, 0, 0, 900); // warm afternoon light at the top
  g.addColorStop(0, rgba(LIGHT, .85)); g.addColorStop(1, rgba(LIGHT, 0));
  c.fillStyle = g; c.fillRect(0, 0, 1080, 900);
  washPoly(c, [[0, 950], [300, 930], [600, 945], [900, 928], [1080, 942], [1080, 1300], [0, 1300]], '#b49a7c', .4); // table band
  g = c.createLinearGradient(0, 1000, 0, 1350);
  g.addColorStop(0, rgba(PAPER, 0)); g.addColorStop(1, rgba(PAPER, .8));
  c.fillStyle = g; c.fillRect(0, 1000, 1080, 350);
  washPoly(c, [[0, 1650], [400, 1620], [800, 1660], [1080, 1630], [1080, 2100], [0, 2100]], '#d9b98a', .22); // soft amber low on the sheet
  g = c.createLinearGradient(0, 2050, 0, 2400);
  g.addColorStop(0, rgba(PAPER, 0)); g.addColorStop(1, rgba(PAPER, .9));
  c.fillStyle = g; c.fillRect(0, 2050, 1080, 350);
  return cv;
}

// the 128x128 image as a coarse pixel block: 16x16 cells over the pot silhouette
function buildGrid() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const c = cv.getContext('2d'), cell = 16;
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
    const wx = 412 + (i + .5) * cell, wy = 620 + (j + .5) * cell; // grid covers world x 412–668, y 620–876
    const lx = wx - 540, ly = wy - 950; // pot-local: base (540,950), y negative up
    const halfW = 150 + (390 + ly) / 390 * 40; // trapezoid half-width at this height
    let v = 250; // paper
    if (ly > -390 && ly < 0 && Math.abs(lx) < halfW) v = ly > -260 ? 70 + hash(i * 7 + j * 13) * 50 : 150 + hash(i * 3 + j * 11) * 50;
    const g = Math.round(v);
    c.fillStyle = `rgb(${g},${Math.round(g * .96)},${Math.round(g * .92)})`;
    c.fillRect(i * cell, j * cell, cell, cell);
  }
  return cv;
}

// the hero: a glass pot with coffee, painted from strokes. Local coords, origin at the
// base centre, y negative up. Body top y -390 (world 560), base y 0 (world 950).
function potStrokes() {
  const S = [];
  for (let k = 0; k < 18; k++) { // coffee fill: closely stacked horizontal washes, dark at the bottom
    const y = -262 + k * 15, halfW = 150 + (390 + y) / 390 * 40 - 12;
    S.push(mk(qcurve(-halfW, y, halfW, y, 0, 6), 22, k < 10 ? AMBER : COFFEE, { prof: 'even', nb: 0, a: .38 }));
  }
  S.push(mk(qcurve(-138, -260, 138, -260, 0, 6), 2.5, INK2, { prof: 'even', nb: 0, a: .5 })); // meniscus
  S.push(mk(qcurve(-150, -390, -190, 0, 6, 8), 14, GLASS, { prof: 'even', nb: 3, a: .35 })); // glass sides
  S.push(mk(qcurve(150, -390, 190, 0, -6, 8), 14, GLASS, { prof: 'even', nb: 3, a: .35 }));
  S.push(mk(qcurve(-190, 0, 190, 0, -4, 8), 12, GLASS, { prof: 'even', nb: 3, a: .35 })); // glass base
  S.push(mk(qcurve(-150, -390, 150, -390, 2, 8), 10, GLASS, { prof: 'even', nb: 3, a: .4 })); // rim
  S.push(mk(qcurve(-120, -360, -160, -40, 4, 8), 7, PAPER, { prof: 'even', nb: 0, a: .75 })); // glass highlight
  S.push(mk(qcurve(-152, -388, -192, -2, 6, 8), 3, INK2, { prof: 'even', nb: 0, a: .6 })); // ink edges
  S.push(mk(qcurve(152, -388, 192, -2, -6, 8), 3, INK2, { prof: 'even', nb: 0, a: .6 }));
  S.push(mk(qcurve(-150, -315, -190, -270, -8, 5), 9, GLASS, { prof: 'even', nb: 0, a: .35 })); // spout, small
  S.push(mk(qcurve(150, -330, 235, -180, 30, 10), 11, INK2, { prof: 'even', nb: 2, a: .8 })); // handle loop
  S.push(mk(qcurve(235, -180, 150, -110, -20, 8), 10, INK2, { prof: 'even', nb: 2, a: .8 }));
  S.push(mk(qcurve(-150, -390, 150, -390, -38, 10), 12, INK2, { prof: 'even', nb: 2, a: .75 })); // lid dome
  S.push(mk(qcurve(-8, -428, 8, -428, -6, 4), 10, INK2, { prof: 'even', nb: 0, a: .8 })); // lid knob
  return S;
}
function steamStrokes() {
  const S = [];
  for (const [x0, bend] of [[-60, 26], [0, -20], [60, 22]])
    S.push(mk(qcurve(x0, -440, x0 + 18, -560, bend, 10), 5, AMBER, { prof: 'tip', nb: 0, a: .4 }));
  return S;
}

// small tripod camera beside the pot. Local coords, origin at the tripod feet, y negative up.
function camStrokes() {
  const S = [];
  for (const y of [-300, -280, -260]) S.push(mk(qcurve(-50, y, 50, y, 0, 4), 18, TEAL, { prof: 'even', nb: 0, a: .35 })); // teal body wash
  S.push(mk(qcurve(-55, -320, 55, -320, 0, 4), 8, INK2, { prof: 'even', nb: 0, a: .85 })); // body box
  S.push(mk(qcurve(-55, -240, 55, -240, 0, 4), 8, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(-55, -320, -55, -240, 0, 4), 8, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(55, -320, 55, -240, 0, 4), 8, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(-20, -320, 20, -320, -12, 4), 8, INK2, { prof: 'even', nb: 0, a: .85 })); // viewfinder bump
  S.push(mk(circlePts(-58, -280, 20), 6, INK2, { prof: 'even', nb: 0, a: .9 })); // lens
  S.push(mk(circlePts(-58, -280, 9), 5, TEAL, { prof: 'even', nb: 0, a: .9 }));
  S.push(mk(circlePts(40, -300, 4), 3, TEAL, { prof: 'even', nb: 0, a: .9 })); // record light
  S.push(mk(qcurve(0, -240, -70, 0, -8, 6), 7, INK2, { prof: 'even', nb: 0, a: .85 })); // tripod legs
  S.push(mk(qcurve(0, -240, 0, 0, 0, 4), 7, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(0, -240, 70, 0, 8, 6), 7, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(-78, 0, -62, 0, 0, 3), 4, INK2, { prof: 'even', nb: 0, a: .7 })); // feet
  S.push(mk(qcurve(62, 0, 78, 0, 0, 3), 4, INK2, { prof: 'even', nb: 0, a: .7 }));
  return S;
}

// a researcher pausing beside the pot: small, no face detail, a minor element on the sheet.
// Local coords, origin at the feet = world (280, 950).
function figureStrokes() {
  const S = [];
  S.push(mk(circlePts(0, -186, 14), 4, INK2, { prof: 'even', nb: 0, a: .9 })); // head, no face
  S.push(mk(qcurve(-10, -172, 10, -172, -4, 4), 8, TEAL, { prof: 'even', nb: 0, a: .8 })); // scarf
  S.push(mk(qcurve(-28, -165, 28, -165, -6, 4), 9, INK2, { prof: 'even', nb: 0, a: .8 })); // shoulders
  S.push(mk(qcurve(-28, -165, -38, 0, 4, 8), 10, INK2, { prof: 'even', nb: 0, a: .8 })); // long coat
  S.push(mk(qcurve(28, -165, 38, 0, -4, 8), 10, INK2, { prof: 'even', nb: 0, a: .8 }));
  S.push(mk(qcurve(0, -160, 0, -10, 0, 6), 22, INK, { prof: 'even', nb: 0, a: .22 })); // coat wash, one vertical stroke (no horizontal bars: they read as grey pills)
  S.push(mk(qcurve(-38, 0, 38, 0, 0, 4), 8, INK2, { prof: 'even', nb: 0, a: .8 })); // hem
  S.push(mk(qcurve(-28, -150, -40, -90, -6, 5), 9, INK2, { prof: 'even', nb: 0, a: .8 })); // arm down
  S.push(mk(qcurve(28, -150, 68, -110, 10, 5), 9, INK2, { prof: 'even', nb: 0, a: .8 })); // arm out, pausing
  S.push(mk(qcurve(-20, 0, -8, 0, 0, 3), 6, INK2, { prof: 'even', nb: 0, a: .7 })); // shoes
  S.push(mk(qcurve(8, 0, 20, 0, 0, 3), 6, INK2, { prof: 'even', nb: 0, a: .7 }));
  return S;
}

// small beige desktop monitor showing the tiny feed. Local coords, origin = world (540, 1280).
// Screen (local x -100..100, y -140..60) is filled in render() with the pixel grid.
function monitorStrokes() {
  const S = [];
  for (let k = 0; k < 14; k++) { // beige panel wash: closely stacked so it reads solid, not barred
    const y = -140 + k * 22;
    S.push(mk(qcurve(-240, y, 240, y, 0, 6), 28, BEIGE, { prof: 'even', nb: 0, a: .5 }));
  }
  S.push(mk(qcurve(-250, -160, 250, -160, 0, 4), 6, INK2, { prof: 'even', nb: 0, a: .85 })); // panel edges
  S.push(mk(qcurve(-250, 160, 250, 160, 0, 4), 6, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(-250, -160, -250, 160, 0, 4), 6, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(250, -160, 250, 160, 0, 4), 6, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(-100, -140, 100, -140, 0, 4), 5, INK2, { prof: 'even', nb: 0, a: .9 })); // screen bezel
  S.push(mk(qcurve(-100, 60, 100, 60, 0, 4), 5, INK2, { prof: 'even', nb: 0, a: .9 }));
  S.push(mk(qcurve(-100, -140, -100, 60, 0, 4), 5, INK2, { prof: 'even', nb: 0, a: .9 }));
  S.push(mk(qcurve(100, -140, 100, 60, 0, 4), 5, INK2, { prof: 'even', nb: 0, a: .9 }));
  S.push(mk(qcurve(0, 160, 0, 195, 0, 3), 14, INK2, { prof: 'even', nb: 0, a: .85 })); // stand
  S.push(mk(qcurve(-70, 195, 70, 195, 0, 3), 10, INK2, { prof: 'even', nb: 0, a: .85 }));
  return S;
}

// the globe wash, November 1993. Local coords, origin = world (540, 1500).
function globeStrokes() {
  const S = [];
  S.push(mk(circlePts(0, 0, 85, 28), 6, INK2, { prof: 'even', nb: 0, a: .9 }));
  S.push(mk(ellipsePts(0, 0, 38, 85, 36), 5, INK2, { prof: 'even', nb: 0, a: .7 }));
  S.push(mk(ellipsePts(0, 0, 85, 38, 36), 5, INK2, { prof: 'even', nb: 0, a: .7 }));
  S.push(mk(qcurve(-50, -25, -8, -45, 8, 5), 7, TEAL, { prof: 'leaf', nb: 0, a: .5 })); // land hints
  S.push(mk(qcurve(15, 25, 55, 8, -8, 5), 7, TEAL, { prof: 'leaf', nb: 0, a: .5 }));
  S.push(mk(qcurve(-15, 45, 25, 55, 6, 4), 5, TEAL, { prof: 'leaf', nb: 0, a: .45 }));
  return S;
}

// Three fingers pressing the power switch. Simple painted hand, no photoreal.
// Local coords, origin at the switch plate centre = world (300, 1560); the hand reaches in from the left.
// The three fingers are separate strokes with paper gaps between them, and each fingertip
// lands on the rocker (local x -15..15), so the hand reads as pressing, not hovering.
function handStrokes() {
  const S = [];
  S.push(mk(qcurve(-45, -60, 45, -60, 0, 4), 6, INK2, { prof: 'even', nb: 0, a: .85 })); // switch plate
  S.push(mk(qcurve(-45, 60, 45, 60, 0, 4), 6, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(-45, -60, -45, 60, 0, 4), 6, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(45, -60, 45, 60, 0, 4), 6, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(-15, -5, 15, -5, 0, 3), 30, INK2, { prof: 'even', nb: 0, a: .5 })); // rocker
  S.push(mk(qcurve(-15, -22, 15, -22, 0, 3), 3, INK2, { prof: 'even', nb: 0, a: .8 }));
  S.push(mk(qcurve(-240, -70, -130, -25, 8, 8), 30, SKIN, { prof: 'even', nb: 0, a: .5 })); // forearm
  S.push(mk(qcurve(-240, -45, -130, -5, 8, 8), 22, SKIN, { prof: 'even', nb: 0, a: .55 }));
  S.push(mk(qcurve(-238, -78, -238, -38, 0, 3), 20, TEAL, { prof: 'even', nb: 0, a: .8 })); // cuff
  S.push(mk(qcurve(-140, -45, -95, -5, 12, 6), 24, SKIN, { prof: 'even', nb: 0, a: .6 })); // palm
  S.push(mk(qcurve(-145, -15, -100, 15, 8, 6), 22, SKIN, { prof: 'even', nb: 0, a: .6 }));
  S.push(mk(qcurve(-130, -50, -90, -40, 4, 4), 18, SKIN, { prof: 'even', nb: 0, a: .55 }));
  // Three separate fingers, fanned from the palm and converging only at the rocker.
  // Centrelines stay about 20 apart until near the tips. Each finger keeps near full
  // width along its length (even profile, blunt tip) so it reads as a finger, not a
  // spike, and each tip lands on the rocker.
  S.push(mk(qcurve(-118, -36, 8, -14, 2, 6), 15, SKIN, { prof: 'even', nb: 0, a: .92 })); // index finger, tip on the rocker
  S.push(mk(qcurve(-112, -8, 12, -2, 2, 6), 15, SKIN, { prof: 'even', nb: 0, a: .92 })); // middle finger, tip on the rocker
  S.push(mk(qcurve(-108, 20, 6, 9, 0, 6), 14, SKIN, { prof: 'even', nb: 0, a: .92 })); // ring finger, tip on the rocker
  // Thin ink lines in the gaps between the fingers, so the three stay readable as three.
  S.push(mk(qcurve(-90, -22, -10, -8, 2, 5), 2, INK2, { prof: 'even', nb: 0, a: .45 })); // gap line, index and middle
  S.push(mk(qcurve(-88, 6, -10, 4, 0, 5), 2, INK2, { prof: 'even', nb: 0, a: .45 })); // gap line, middle and ring
  S.push(mk(qcurve(-128, 14, -96, 40, -4, 5), 13, SKIN, { prof: 'even', nb: 0, a: .85 })); // thumb, curled below the palm, clear of the three fingers
  return S;
}

// stamps, pre-rendered (text cannot be a stroke). Vermilion is reserved for the price stamp.
function textStamp(lines, w, h, col, px) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  withSeed(31, () => {
    c.translate(w / 2, h / 2); c.rotate(-.05);
    c.strokeStyle = rgba(col, .9); c.lineWidth = 4; c.strokeRect(-w / 2 + 12, -h / 2 + 10, w - 24, h - 20);
    c.lineWidth = 1.6; c.strokeRect(-w / 2 + 20, -h / 2 + 18, w - 40, h - 36);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = rgba(col, .92);
    lines.forEach((ln, i) => {
      c.font = `400 ${ln.px || px}px "IBM Plex Mono"`;
      c.fillText(ln.t, 0, (i - (lines.length - 1) / 2) * (px + 14));
    });
  });
  return cv;
}

function build() {
  BG = withSeed(11, buildBG);
  GRIDCV = withSeed(12, buildGrid);
  POT.S = withSeed(13, potStrokes); POT.spr = sprite(POT.S);
  STEAM = withSeed(14, steamStrokes);
  CAM.S = withSeed(15, camStrokes); CAM.spr = sprite(CAM.S);
  FIG.S = withSeed(19, figureStrokes); FIG.spr = sprite(FIG.S);
  MON.S = withSeed(20, monitorStrokes); MON.spr = sprite(MON.S);
  GLOBE.S = withSeed(21, globeStrokes); GLOBE.spr = sprite(GLOBE.S);
  HAND.S = withSeed(22, handStrokes); HAND.spr = sprite(HAND.S);
  STAMP_CAM = withSeed(23, () => textStamp([{ t: 'CAMBRIDGE · 1991' }], 300, 84, INK, 26));
  STAMP_DATE = withSeed(24, () => textStamp([{ t: '22 AUG 2001 · 09:54 UTC' }], 400, 84, INK, 24));
  STAMP_PRICE = withSeed(25, () => textStamp([{ t: 'SOLD ON EBAY', px: 20 }, { t: '£3,350', px: 52 }], 320, 190, VERM, 52));
}

// ---------- annotations (handwritten) ----------
function hand(txt, x, y, p, o = {}) {
  if (p <= 0) return;
  ctx.save(); ctx.font = `${o.w || 500} ${o.size || 30}px Caveat`; ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(txt).width, x0 = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
  ctx.beginPath(); ctx.rect(x0 - 6, y - 40, (w + 12) * eo(p), 80); ctx.clip();
  ctx.shadowColor = rgba(PAPER, .95); ctx.shadowBlur = 12; ctx.fillStyle = rgba(o.col || INK, (o.a ?? .9)); ctx.fillText(txt, x, y); ctx.fillText(txt, x, y);
  ctx.restore();
}
function leader(x0, y0, x1, y1, p, bend = 20, a = .75) {
  if (p <= 0) return;
  const pts = qcurve(x0, y0, x1, y1, bend, 16), m = Math.max(1, Math.round(16 * clamp(p)));
  ctx.beginPath(); for (let i = 0; i <= m; i++) i ? ctx.lineTo(pts[i][0], pts[i][1]) : ctx.moveTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = rgba(INK, a); ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.stroke();
  if (p >= 1) { ctx.beginPath(); ctx.arc(x1, y1, 3, 0, 7); ctx.fillStyle = rgba(INK, a); ctx.fill(); }
}
const fade2 = (t, a, b, fi = .5, fo = .5) => ss(seg(t, a, a + fi)) * (1 - ss(seg(t, b - fo, b)));
function note(t, t0, t1, ax, ay, lx_, ly_, txt, o = {}) {
  const f = 1 - ss(seg(t, t1 - .5, t1)); if (t < t0 || f <= 0) return;
  ctx.globalAlpha = f;
  leader(lx_ + (o.lead ?? 0), ly_ + 18, ax, ay, seg(t, t0, t0 + .6), o.bend ?? 18);
  hand(txt, lx_, ly_, seg(t, t0 + .3, t0 + 1.3), o);
  ctx.globalAlpha = 1;
}
function mono(txt, x, y, p, size = 20, align = 'left') {
  if (p <= 0) return;
  ctx.save(); ctx.font = `400 ${size}px "IBM Plex Mono"`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.shadowColor = rgba(PAPER, .95); ctx.shadowBlur = 10; ctx.fillStyle = rgba(INK, .85 * p);
  ctx.fillText(txt, x, y); ctx.fillText(txt, x, y); ctx.restore();
}

// ---------- drawing ----------
function drawPot(t, cy) {
  const X = 540, Y = 950 - cy; // hero pot base, world (540, 950)
  const fade = 1 - .9 * ss(seg(t, 19.5, 23)); // goodbye: the pot fades toward paper
  const p = seg(t, 0, 5.5);
  ctx.save(); ctx.translate(X, Y); ctx.globalAlpha = fade;
  if (p < 1) {
    ctx.globalAlpha = fade * .18; ctx.drawImage(POT.spr.cv, POT.spr.x0, POT.spr.y0); // faint underdrawing (Frame 1)
    ctx.globalAlpha = fade; drawList(ctx, POT.S, p);
  } else ctx.drawImage(POT.spr.cv, POT.spr.x0, POT.spr.y0);
  if (t < 19.5 && p > .3) { // steam wisps, swaying gently while the pot is hot
    ctx.globalAlpha = fade * (.4 + .2 * Math.sin(t * 1.3));
    for (let i = 0; i < STEAM.length; i++) {
      ctx.setTransform(1, 0, .02 * Math.sin(t * .9 + i * 2), 1, X + 6 * Math.sin(t * .7 + i * 1.7), Y);
      drawS(ctx, STEAM[i]);
    }
  }
  ctx.restore();
  // the 128x128 image: a pixel block at the hook, then refresh blips (~three a minute)
  const hook = t < 2.2 ? ss(seg(t, 0, .4)) * (1 - ss(seg(t, 1.2, 2.2))) : 0;
  const blip = [13.0, 15.2, 17.4].some(b => t >= b && t < b + .3);
  if (hook > 0 || blip) {
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = blip ? .9 : hook;
    ctx.drawImage(GRIDCV, 412, 620 - cy, 256, 256);
    ctx.strokeStyle = rgba(INK, .7 * ctx.globalAlpha); ctx.lineWidth = 2; ctx.strokeRect(412, 620 - cy, 256, 256);
    ctx.restore();
  }
}
function drawCam(t, cy) {
  const p = seg(t, 4, 8);
  if (p <= 0) return;
  ctx.save(); ctx.translate(850, 950 - cy);
  if (p < 1) drawList(ctx, CAM.S, p); else ctx.drawImage(CAM.spr.cv, CAM.spr.x0, CAM.spr.y0);
  ctx.restore();
}
function drawFigure(t, cy) {
  const p = seg(t, 3.5, 6.5);
  if (p <= 0) return;
  ctx.save(); ctx.translate(280, 950 - cy);
  if (p < 1) drawList(ctx, FIG.S, p); else ctx.drawImage(FIG.spr.cv, FIG.spr.x0, FIG.spr.y0);
  ctx.restore();
}
function drawCamStamp(t, cy) {
  const a = ss(seg(t, 4.5, 5.0)); if (a <= 0) return;
  const pop = 1 + .12 * (1 - eo(seg(t, 4.5, 5.1)));
  ctx.save(); ctx.translate(760, 400 - cy); ctx.rotate(-.05); ctx.scale(pop, pop);
  ctx.globalAlpha = a; ctx.drawImage(STAMP_CAM, -150, -42); ctx.restore();
}
// split vertical wash: live pot above, beige monitor below, its tiny feed refreshing
function drawMonitor(t, cy) {
  const p = seg(t, 13, 15);
  if (p <= 0) return;
  const fade = 1 - ss(seg(t, 17, 18.5)); // expands into the globe wash
  ctx.save(); ctx.translate(540, 1280 - cy); ctx.globalAlpha = fade;
  if (p < 1) drawList(ctx, MON.S, p); else ctx.drawImage(MON.spr.cv, MON.spr.x0, MON.spr.y0);
  if (p >= 1) {
    let jx = 0, ja = 1; // soft mechanical tick: the feed flickers as it refreshes
    for (const tk of [15.3, 16.5, 17.7]) if (t >= tk && t < tk + .25) { jx = (hash(tk * 13) - .5) * 6; ja = .55 + .45 * ((t - tk) / .25); }
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = fade * ja;
    ctx.drawImage(GRIDCV, -100 + jx, -140, 200, 200);
    ctx.restore();
    ctx.globalAlpha = fade; mono('128 × 128 PX · 3× / MIN', 0, 115, 1, 20, 'center');
  }
  ctx.restore();
}
function drawGlobe(t, cy) {
  const p = seg(t, 17, 19);
  if (p <= 0) return;
  const gf = 1 - ss(seg(t, 22, 24)); // the globe leaves before the goodbye/loop beats
  if (gf <= 0) return;
  const sc = 1 + .12 * (1 - eo(p));
  ctx.save(); ctx.translate(540, 1500 - cy); ctx.scale(sc, sc); ctx.globalAlpha = gf;
  if (p < 1) drawList(ctx, GLOBE.S, p); else ctx.drawImage(GLOBE.spr.cv, GLOBE.spr.x0, GLOBE.spr.y0);
  ctx.restore();
  mono('NOV 1993 · WORLD WIDE WEB', 540, 1640 - cy, ss(seg(t, 17.5, 18.5)) * gf, 22, 'center');
}
// goodbye vignette: three fingers pressing the power switch, stamped with the switch-off time
function drawHand(t, cy) {
  const p = seg(t, 20, 22.5);
  if (p <= 0) return;
  const fade = 1 - ss(seg(t, 23.5, 25)); // dissolves into the price-tag wash
  ctx.save(); ctx.translate(300, 1560 - cy); ctx.globalAlpha = fade;
  if (p < 1) drawList(ctx, HAND.S, p); else ctx.drawImage(HAND.spr.cv, HAND.spr.x0, HAND.spr.y0);
  ctx.restore();
}
function drawDateStamp(t, cy) {
  const a = ss(seg(t, 21.5, 22.0)) * (1 - ss(seg(t, 23.5, 25))); if (a <= 0) return;
  const pop = 1 + .12 * (1 - eo(seg(t, 21.5, 22.1)));
  ctx.save(); ctx.translate(300, 1740 - cy); ctx.rotate(-.05); ctx.scale(pop, pop);
  ctx.globalAlpha = a; ctx.drawImage(STAMP_DATE, -200, -42); ctx.restore();
}
function drawPriceStamp(t, cy) {
  const a = ss(seg(t, 24.6, 25.0)) * (1 - ss(seg(t, 25.8, 27.0))); if (a <= 0) return; // thump in, then leaves for the loop
  const pop = 1 + .16 * (1 - eo(seg(t, 24.6, 25.2))); // thump in, glowing
  ctx.save(); ctx.translate(770, 1780 - cy);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 260);
  g.addColorStop(0, rgba('#e8a34c', .22 * a)); g.addColorStop(1, rgba('#e8a34c', 0));
  ctx.fillStyle = g; ctx.fillRect(-260, -260, 520, 520);
  ctx.rotate(-.06); ctx.scale(pop, pop);
  ctx.globalAlpha = a; ctx.drawImage(STAMP_PRICE, -160, -95); ctx.restore();
}
function drawMistGoodbye(t) {
  const c = eio(seg(t, 18.8, 19.8)) * (1 - ss(seg(t, 20.0, 21.0))); if (c <= 0) return; // brief veil as the pot fades; gone before the hand arrives
  for (const [lift, a] of [[120, .35], [0, .4]]) {
    const top = 1920 - c * 2100 - lift;
    ctx.save(); ctx.beginPath(); ctx.moveTo(-10, 1930);
    for (let x = -10; x <= 1120; x += 40) ctx.lineTo(x, top + (vnoise(x * .006 + lift) - .5) * 160 + Math.sin(x * .01 + t) * 12);
    ctx.lineTo(1090, 1930); ctx.closePath(); ctx.clip();
    ctx.globalAlpha = a; ctx.drawImage(PAPER_IMG, 0, 0); ctx.restore();
  }
}
function drawNotes(t, cy) {
  note(t, 6.5, 13, 500, 955 - cy, 150, 1095 - cy, 'tired of the empty-pot walk', { lead: 290, size: 34 });
}

function drawSheet(t) {
  const cy = camYf(t);
  ctx.save();
  const wr = eio(seg(t, 0, 1.4)); // brush-edge wipe reveal at the open
  if (wr < 1) {
    const R = lerp(-150, 1230, wr);
    ctx.beginPath(); ctx.moveTo(-10, -10);
    for (let y = -10; y <= 1930; y += 40) ctx.lineTo(R + (vnoise(y * .02) - .5) * 160, y);
    ctx.lineTo(-10, 1930); ctx.closePath(); ctx.clip();
  }
  ctx.drawImage(BG, 0, -cy);
  drawPot(t, cy);
  drawCam(t, cy);
  drawFigure(t, cy);
  drawCamStamp(t, cy);
  drawMonitor(t, cy);
  drawGlobe(t, cy);
  drawHand(t, cy);
  drawDateStamp(t, cy);
  drawPriceStamp(t, cy);
  ctx.restore();
  drawNotes(t, cy);
  drawMistGoodbye(t);
}
