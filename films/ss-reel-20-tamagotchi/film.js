// The Tamagotchi — Silicon Sagas Reel 20. Instruction Manual Art:
// off-white paper, true isometric line art (engine/iso.js copied from the
// style demo, Rule 2 native engine), white parts, safety yellow = the new
// part, parts boxes, dotted guides, leader lines, do/don't box. Portrait
// 1080x1920, 30 s. Signature format (2026-12-19 review): hook claim as big
// Anton text frame 1 at Reel 19 positions, egg large, either/or question
// spoken and shown at 21.15 s before the payoff, series-promise end card
// morphing back into the hook frame.
// Story: could die in class -> Japan Nov 1996 -> egg, screen, 3 buttons ->
// you raised it -> beeped, no pause -> banned at school, parents on duty ->
// question -> 10M in a year, 82M by 2017 -> end card -> loop home.
import { PAL, makeView, box, blob, dashed, setLW, cross, tick } from './engine/iso.js';
import { clamp, lerp, seg, E } from './ease.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 3.05, 6.85, 10.35, 13.85, 17.80, 21.15, 23.70, 27.90];
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 3.05, text: 'The Tamagotchi could die while you were in class.' },
  { id: 'v2', t: 3.05, end: 6.85, text: 'Bandai released it in Japan in November 1996.' },
  { id: 'v3', t: 6.85, end: 10.35, text: 'An egg on a keychain, with a tiny screen and three buttons.' },
  { id: 'v4', t: 10.35, end: 13.85, text: 'You fed it, cleaned up after it, and even gave it medicine.' },
  { id: 'v5', t: 13.85, end: 17.80, text: 'It beeped for attention at all hours. There was no pause button.' },
  { id: 'v6', t: 17.80, end: 21.15, text: 'Some schools banned them, so parents got stuck with daytime care.' },
  { id: 'v7', t: 21.15, end: 23.70, text: 'Team Tamagotchi or team Giga Pets?' },
  { id: 'v8', t: 23.70, end: 27.90, text: '10 million in under a year. Over 82 million by 2017.' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));

const g = document.getElementById('stage').getContext('2d');
const INK = PAL.ink, GREY = '#6B6862', YEL = '#F2C230', BLUE = PAL.blue, RED = PAL.red;
const SCREEN = '#DCE8D8', SCREEN_SICK = '#E9E7C9';
const bob = t => Math.sin(Math.PI * t);            // period 2 s, loop-safe

// paper fibres, deterministic printed stock
const fibres = [];
{ let s = 2026; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) fibres.push([rnd() * W, rnd() * H, rnd() * 6.28, 4 + rnd() * 9]); }
function paper() {
  g.fillStyle = PAL.paper; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(120,110,90,.13)'; g.lineWidth = 1.4;
  for (const [x, y, a, l] of fibres) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
}

// ---------- type (signature Anton headlines, Reel 19 positions) ----------
function headline(str, y, size, p, shadow = true) {
  if (p <= 0) return;
  g.save(); g.globalAlpha = clamp(p * 1.6);
  g.font = `${size}px Anton`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const x = 540 + (1 - E(p)) * 26;
  if (shadow) { g.fillStyle = YEL; g.fillText(str, x + 9, y + 9); }
  g.fillStyle = INK; g.fillText(str, x, y); g.restore();
}
function slip(str, x, y, size, p, tilt = -0.03) {
  if (p <= 0) return;
  g.save(); g.font = `${size}px ArchivoBlack`;
  const w = g.measureText(str).width + 64, h = size * 1.72;
  const sx = x - (1 - E(p)) * 700;
  g.translate(sx, y); g.rotate(tilt);
  g.fillStyle = YEL; g.fillRect(-w / 2 + 14, -h / 2 + 14, w, h);
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 6;
  g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.fill(); g.stroke();
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(str, 0, size * .04); g.restore();
}
function label(str, x, y, p, align = 'center', col = INK, size = 30) {
  if (p <= 0) return;
  g.save(); g.globalAlpha = clamp(p * 1.6);
  g.font = `400 ${size}px NotoSansMono`; g.textAlign = align; g.textBaseline = 'middle';
  g.fillStyle = col; g.fillText(str, x, y); g.restore();
}
function stepChip(n, p) {
  if (p <= 0) return;
  g.save(); g.globalAlpha = clamp(p * 1.6);
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 4;
  g.beginPath(); g.arc(982, 392, 40, 0, 7); g.fill(); g.stroke();
  g.font = '700 48px Archivo'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = INK; g.fillText(String(n), 982, 396); g.restore();
}
function partsBox(x, y, count, p, drawIcon) {
  if (p <= 0) return;
  g.save(); g.globalAlpha = clamp(p * 1.6);
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 3.5;
  g.beginPath(); g.roundRect(x, y, 196, 118, 10); g.fill(); g.stroke();
  drawIcon(x + 58, y + 59);
  g.font = '600 46px Archivo'; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillStyle = INK; g.fillText(count, x + 112, y + 62); g.restore();
}

// ---------- the one egg model (state table in BUILD-NOTES) ----------
// Upright egg: hull of spheres along the vertical axis through the iso
// engine's blob(); screen, pixel pet, buttons and keychain ring are the
// manual's printed detail on the front face.
const PETS = {
  happy:  ['..XXXXX..', '.XXXXXXX.', 'XooXXXooX', 'XXXXXXXXX', 'XXXoooXXX', '.XXXXXXX.', '..XX.XX..'],
  hungry: ['..XXXXX..', '.XXXXXXX.', 'XooXXXooX', 'XXXoooXXX', 'XXXoooXXX', '.XXXXXXX.', '..XX.XX..'],
  sick:   ['..XXXXX..', '.XXXXXXX.', 'XXxXXXxXX', 'XXXXXXXXX', 'XXmXmXmXX', '.XXXXXXX.', '..XX.XX..'],
};
function pet(cx, cy, px, state, screenCol) {
  const map = PETS[state], w = map[0].length * px, h = map.length * px;
  for (let r = 0; r < map.length; r++) for (let c = 0; c < map[r].length; c++) {
    const ch = map[r][c]; if (ch === '.') continue;
    const x = cx - w / 2 + c * px, y = cy - h / 2 + r * px;
    if (ch === 'X') { g.fillStyle = INK; g.fillRect(x, y, px - 1, px - 1); }
    else if (ch === 'x') {
      g.strokeStyle = screenCol; g.lineWidth = Math.max(2, px * .28); g.lineCap = 'round';
      g.beginPath(); g.moveTo(x + 2, y + 2); g.lineTo(x + px - 3, y + px - 3);
      g.moveTo(x + px - 3, y + 2); g.lineTo(x + 2, y + px - 3); g.stroke();
    } else { g.fillStyle = screenCol; g.fillRect(x, y, px - 1, px - 1); }
  }
}
function egg(cx, cy, w, o = {}) {
  const { fill = '#FFFFFF', state = 'happy', lit = -1, ring = true, sick = false } = o;
  const h = w * 1.44, s = w / 7.8;  // blob hull: true height 1.44w
  if (ring) { // keychain ring + links above the egg
    g.save(); g.strokeStyle = INK; g.lineWidth = Math.max(4, w * .016);
    g.beginPath(); g.arc(cx, cy - h / 2 - w * .085, w * .082, 0, 7); g.stroke();
    g.beginPath(); g.arc(cx, cy - h / 2 - w * .01, w * .04, 0, 7); g.stroke();
    g.restore();
  }
  const v = makeView({ cx, cy, s, az: 45, el: 35.264 });
  const sph = [];
  for (let i = 0; i <= 10; i++) {
    const yy = -4.75 + i * .95;                       // cm, -4.75..4.75
    const r = 3.9 * Math.sqrt(Math.max(.02, 1 - (yy / 5.3) ** 2)) * (1 - .13 * (yy / 5));
    sph.push([[0, yy, 0], r]);
  }
  setLW(Math.max(3.4, w * .013));
  blob(v, sph, fill);
  v.flush(g);
  // screen
  const sw = w * .54, sh = h * .32, sy = cy - h * .085, scol = sick ? SCREEN_SICK : SCREEN;
  g.save();
  g.fillStyle = scol; g.strokeStyle = INK; g.lineWidth = Math.max(3.4, w * .013);
  g.beginPath(); g.roundRect(cx - sw / 2, sy - sh / 2, sw, sh, w * .06); g.fill(); g.stroke();
  pet(cx, sy + sh * .04, sw / 11, state, scol);
  // three buttons
  for (let i = 0; i < 3; i++) {
    const bx = cx + (i - 1) * w * .21, by = cy + h * .30;
    g.fillStyle = i === lit ? YEL : '#ECE8DF';
    g.beginPath(); g.arc(bx, by, w * .058, 0, 7); g.fill(); g.stroke();
  }
  g.restore();
  return { top: cy - h / 2, bottom: cy + h / 2, h };
}
function beepRings(cx, cy, t, maxR = 120, col = BLUE) {
  for (const side of [-1, 1]) for (let k = 0; k < 2; k++) {
    const u = ((t / 1.5 + k / 2) % 1), r = 26 + u * maxR;
    g.save(); g.globalAlpha = .9 * (1 - u * .75);
    g.strokeStyle = col; g.lineWidth = 10 - u * 4; g.lineCap = 'round';
    g.beginPath();
    const a0 = side < 0 ? Math.PI * .70 : -Math.PI * .30;
    g.arc(cx + side * 185, cy, r, a0, a0 + Math.PI * .60); g.stroke(); g.restore();
  }
}
function leader(x0, y0, x1, y1, p) {
  if (p <= 0) return;
  dashed(g, [x0, y0], [x1, y1], { lw: 3.5, dash: [2, 11], p: E(p) });
  g.save(); g.fillStyle = INK;
  g.beginPath(); g.arc(x1, y1, 7, 0, 7); g.fill(); g.restore();
}

// ---------- captions + source strip (safe zone: bottom edge 1414) ----------
function drawCue(t) {
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 3;
  g.beginPath(); g.roundRect(150, 300, 780, 34, 8); g.fill(); g.stroke();
  g.font = '400 25px NotoSansMono'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = INK;
  g.fillText('Sources: Bandai histories · Smithsonian', 540, 318);
  const cue = CUES.find(c => t >= c.t - .05 && t < c.end);
  g.fillStyle = YEL; g.beginPath(); g.roundRect(50, 1286, 1008, 142, 14); g.fill();
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 3;
  g.beginPath(); g.roundRect(36, 1272, 1008, 142, 14); g.fill(); g.stroke();
  if (!cue) return;
  const words = cue.text.split(' '), times = WORDS[cue.id] || words.map((_, i) => i * .3);
  g.font = '650 43px Archivo'; g.textAlign = 'left';
  const lines = []; let cur = [];
  for (const w of words) {
    if (g.measureText([...cur, w].join(' ')).width > 920 && cur.length) { lines.push(cur); cur = [w]; }
    else cur.push(w);
  }
  if (cur.length) lines.push(cur);
  let idx = 0; g.fillStyle = INK;
  lines.forEach((lineWords, li) => {
    let x = 78; const y = lines.length === 1 ? 1346 : 1318 + li * 56;
    for (const w of lineWords) {
      if (t >= cue.t + (times[idx] ?? idx * .3)) g.fillText(w, x, y);
      x += g.measureText(w + ' ').width; idx++;
    }
  });
}

function hookFrame(t, mode, p) {
  // mode 'hook': big claim; 'end': series promise morphing back to hook.
  // Egg, rings and bob run on absolute t (periods divide 30 s) so the
  // final frame lands on frame 0.
  const cy = 992 + bob(t) * 3;
  g.save(); g.strokeStyle = '#CFCBC2'; g.lineWidth = 3; g.setLineDash([3, 14]); g.lineCap = 'round';
  g.beginPath(); g.arc(540, 992, 255, 0, 7); g.stroke(); g.restore();
  egg(540, cy, 372, { fill: '#F7D35A', state: 'hungry', ring: false });
  beepRings(540, 935, t, 115);
  const hookText = hp => {
    headline('THE TAMAGOTCHI', 438, 112, hp);
    headline('COULD DIE WHILE', 572, 128, hp);
    headline('YOU WERE IN CLASS', 692, 80, hp);
  };
  if (mode === 'hook') hookText(1);
  else {
    const out = E(seg(p, 0, .55));            // promise slides up and out
    g.save(); g.translate(0, -out * 840);
    headline('FORGOTTEN TECH,', 438, 112, 1);
    headline('TWICE A DAY', 572, 128, 1);
    slip('FOLLOW SILICON SAGAS', 540, 712, 50, 1, -.03);
    g.restore();
    const hp = seg(p, .35, 1);                // hook claim prints back in
    if (hp > 0) hookText(hp);
  }
}

function stage(t, idx, lt) {
  if (idx === 0) {                                     // hook
    hookFrame(t, 'hook', 1);
    slip('IT NEEDED YOU', 248, 792, 42, seg(lt, .35, .8), -.05);
  } else if (idx === 1) {                              // Japan, Nov 1996
    stepChip(1, seg(lt, 0, .4));
    headline('NOVEMBER 1996', 458, 124, seg(lt, .05, .45));
    slip('JAPAN FIRST · AMERICA MAY 1997', 540, 612, 38, seg(lt, .5, .95), -.02);
    const p = E(seg(lt, .7, 1.9));
    // iso crate the egg slides out of, along a dotted guide
    const v = makeView({ cx: 265, cy: 1110, s: 27, az: 45, el: 35.264 });
    setLW(4.2);
    box(v, [-5, 0, -5], [5, 6.5, 5], PAL.part);
    box(v, [-5.4, 6.5, -5.4], [5.4, 7.3, 5.4], PAL.metal);
    v.flush(g);
    dashed(g, [455, 1000], [455 + 95 * p, 1000], { lw: 4, dash: [2, 12] });
    g.save(); g.fillStyle = INK;                       // flat arrow head
    const ax = 455 + 110 * p;
    g.beginPath(); g.moveTo(ax, 1000); g.lineTo(ax - 34, 977); g.lineTo(ax - 34, 1023);
    g.closePath(); g.fill(); g.restore();
    egg(lerp(455, 700, p), 1000 + bob(t) * 3 - Math.sin(p * Math.PI) * 46, 340,
      { fill: p < .55 ? '#F7D35A' : '#FFFFFF', state: 'happy' });
    if (lt > 2.1) beepRings(700, 950, t, 90);
    partsBox(70, 700, '1×', seg(lt, 1.2, 1.6), (x, y) => {
      g.fillStyle = '#F7D35A'; g.strokeStyle = INK; g.lineWidth = 3;
      g.beginPath(); g.ellipse(x, y, 26, 34, 0, 0, 7); g.fill(); g.stroke();
    });
  } else if (idx === 2) {                              // anatomy
    stepChip(2, seg(lt, 0, .4));
    headline('THREE BUTTONS', 458, 132, seg(lt, .05, .45));
    const lit = lt < 1.1 ? -1 : lt < 1.7 ? 0 : lt < 2.3 ? 1 : 2;
    egg(540, 992 + bob(t) * 3, 372, { fill: '#FFFFFF', state: 'happy', lit });
    label('KEYCHAIN RING', 195, 788, seg(lt, .6, 1.0), 'center', INK, 29);
    leader(305, 792, 508, 715, seg(lt, .6, 1.0));
    label('TINY SCREEN', 880, 905, seg(lt, 1.1, 1.5), 'center', INK, 29);
    leader(790, 920, 648, 950, seg(lt, 1.1, 1.5));
    label('3 BUTTONS', 875, 1175, seg(lt, 1.7, 2.1), 'center', INK, 29);
    leader(790, 1162, 632, 1152, seg(lt, 1.7, 2.1));
    partsBox(70, 1080, '3×', seg(lt, 2.2, 2.6), (x, y) => {
      g.fillStyle = YEL; g.strokeStyle = INK; g.lineWidth = 3;
      g.beginPath(); g.arc(x, y, 24, 0, 7); g.fill(); g.stroke();
    });
  } else if (idx === 3) {                              // you raised it
    stepChip(3, seg(lt, 0, .4));
    headline('YOU RAISED IT', 458, 132, seg(lt, .05, .45));
    egg(540, 975 + bob(t) * 3, 330, { fill: '#FFFFFF', state: 'happy' });
    const chips = [
      ['FEED', 172, 822], ['CLEAN', 908, 822], ['PLAY', 172, 1142], ['MEDICINE', 908, 1142],
    ];
    chips.forEach(([name, x, y], i) => {
      const p = seg(lt, .5 + i * .62, .95 + i * .62);
      if (p <= 0) return;
      g.save(); g.globalAlpha = clamp(p * 1.6);
      g.translate(0, (1 - E(p)) * 36);
      g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 4;
      g.beginPath(); g.roundRect(x - 108, y - 78, 216, 156, 14); g.fill(); g.stroke();
      g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
      if (i === 0) {                                   // bowl
        g.beginPath(); g.arc(x, y - 28, 42, .15 * Math.PI, .85 * Math.PI); g.stroke();
        g.beginPath(); g.moveTo(x - 46, y - 28); g.lineTo(x + 46, y - 28); g.stroke();
        g.fillStyle = YEL; g.beginPath(); g.arc(x, y - 44, 13, 0, 7); g.fill(); g.stroke();
      } else if (i === 1) {                            // sparkles
        for (const [dx, dy, r] of [[-26, -46, 17], [24, -30, 13], [0, -8, 10]]) {
          g.beginPath();
          g.moveTo(x + dx, y + dy - r); g.lineTo(x + dx + r * .3, y + dy - r * .3);
          g.lineTo(x + dx + r, y + dy); g.lineTo(x + dx + r * .3, y + dy + r * .3);
          g.lineTo(x + dx, y + dy + r); g.lineTo(x + dx - r * .3, y + dy + r * .3);
          g.lineTo(x + dx - r, y + dy); g.lineTo(x + dx - r * .3, y + dy - r * .3);
          g.closePath(); g.fillStyle = YEL; g.fill(); g.stroke();
        }
      } else if (i === 2) {                            // ball
        g.fillStyle = '#FFFFFF';
        g.beginPath(); g.arc(x, y - 30, 36, 0, 7); g.fill(); g.stroke();
        g.beginPath(); g.arc(x, y - 30, 36, -.4, 1.2); g.stroke();
        g.beginPath(); g.moveTo(x - 36, y - 18); g.quadraticCurveTo(x, y - 44, x + 36, y - 18); g.stroke();
      } else {                                         // medicine cross
        g.fillStyle = '#FFFFFF';
        g.beginPath(); g.arc(x, y - 30, 38, 0, 7); g.fill(); g.stroke();
        g.fillStyle = RED;
        g.fillRect(x - 9, y - 56, 18, 52); g.fillRect(x - 26, y - 39, 52, 18);
      }
      g.font = '400 29px NotoSansMono'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = INK; g.fillText(name, x, y + 44);
      g.restore();
      tick(g, x + 82, y - 58, 44, 8);
    });
  } else if (idx === 4) {                              // beeped, no pause
    stepChip(4, seg(lt, 0, .4));
    headline('NO PAUSE BUTTON', 458, 118, seg(lt, .05, .45));
    slip('IT BEEPED AT ALL HOURS', 540, 612, 40, seg(lt, .45, .9), -.02);
    egg(540, 992 + bob(t) * 2, 372, { fill: '#FFFFFF', state: 'sick', sick: true });
    beepRings(540, 950, t, 115);
    // clock, hands racing
    g.save(); g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 5;
    g.beginPath(); g.arc(185, 845, 82, 0, 7); g.fill(); g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      g.beginPath(); g.moveTo(185 + Math.cos(a) * 66, 845 + Math.sin(a) * 66);
      g.lineTo(185 + Math.cos(a) * 76, 845 + Math.sin(a) * 76); g.stroke();
    }
    const ha = -Math.PI / 2 + t * 2.4, ma = -Math.PI / 2 + t * 9.6;
    g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.moveTo(185, 845); g.lineTo(185 + Math.cos(ha) * 42, 845 + Math.sin(ha) * 42); g.stroke();
    g.lineWidth = 6;
    g.beginPath(); g.moveTo(185, 845); g.lineTo(185 + Math.cos(ma) * 62, 845 + Math.sin(ma) * 62); g.stroke();
    g.restore();
    label('ALL HOURS', 185, 968, seg(lt, .8, 1.2), 'center', GREY, 27);
    // pause symbol, crossed out
    const pp = seg(lt, 2.0, 2.4);
    if (pp > 0) {
      g.save(); g.globalAlpha = clamp(pp * 1.6);
      g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 5;
      g.beginPath(); g.arc(895, 1120, 84, 0, 7); g.fill(); g.stroke();
      g.fillStyle = INK;
      g.fillRect(862, 1072, 24, 96); g.fillRect(904, 1072, 24, 96);
      g.restore();
      if (lt > 2.45) cross(g, 895, 1120, 190, 15);
    }
  } else if (idx === 5) {                              // banned at school
    stepChip(5, seg(lt, 0, .4));
    headline('BANNED AT SCHOOL', 458, 116, seg(lt, .05, .45));
    const p = seg(lt, .45, .9);
    if (p > 0) {
      g.save(); g.globalAlpha = clamp(p * 1.6);
      g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 4;
      g.beginPath(); g.roundRect(90, 680, 900, 540, 18); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(540, 680); g.lineTo(540, 1220); g.stroke();
      g.restore();
      // left: desk + egg (school), right: house + egg (home)
      g.save(); g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(170, 1060); g.lineTo(460, 1060); g.stroke();
      g.beginPath(); g.moveTo(205, 1060); g.lineTo(205, 1145); g.moveTo(425, 1060); g.lineTo(425, 1145); g.stroke();
      g.beginPath(); g.moveTo(640, 950); g.lineTo(765, 845); g.lineTo(890, 950); g.stroke();
      g.beginPath(); g.moveTo(675, 930); g.lineTo(675, 1145); g.lineTo(855, 1145); g.lineTo(855, 930); g.stroke();
      g.restore();
      egg(315, 930, 195, { fill: '#FFFFFF', state: 'hungry' });
      egg(765, 990, 195, { fill: '#F7D35A', state: 'happy' });
      label('SCHOOL', 315, 1178, seg(lt, .8, 1.2), 'center', GREY, 30);
      label('HOME', 765, 1178, seg(lt, 1.4, 1.8), 'center', INK, 30);
      if (lt > 1.25) cross(g, 452, 745, 92, 14);
      if (lt > 1.95) tick(g, 902, 745, 96, 14);
    }
    label('PARENTS ON DAY DUTY', 540, 1252, seg(lt, 2.2, 2.6), 'center', INK, 28);
  } else if (idx === 6) {                              // either/or question
    headline('TEAM TAMAGOTCHI', 448, 104, seg(lt, .02, .3));
    headline('OR TEAM', 568, 92, seg(lt, .15, .43));
    headline('GIGA PETS?', 692, 128, seg(lt, .28, .56));
    egg(300, 1000 + bob(t) * 4, 310, { fill: '#F7D35A', state: 'happy', ring: false });
    egg(780, 1000 - bob(t) * 4, 310, { fill: '#FFFFFF', state: 'happy', ring: false });
    label('TAMAGOTCHI', 300, 1250, seg(lt, .5, .9), 'center', INK, 28);
    label('GIGA PETS', 780, 1250, seg(lt, .65, 1.05), 'center', GREY, 28);
  } else if (idx === 7) {                              // payoff: sales
    stepChip(6, seg(lt, 0, .4));
    const n1 = 10000000 * E(seg(lt, .3, 1.9));
    const n = lt < 2.3 ? n1 : 10000000 + 72000000 * E(seg(lt, 2.3, 3.7));
    headline(Math.round(n).toLocaleString('en-GB'), 458, 118, seg(lt, .05, .4));
    if (lt < 2.3) slip('IN UNDER A YEAR', 540, 612, 42, seg(lt, .5, .95), -.02);
    else slip('SOLD BY 2017', 540, 612, 42, seg(lt, 2.3, 2.75), -.02);
    for (let i = 0; i < 15; i++) {
      const gx = 190 + (i % 5) * 175, gy = 825 + ((i / 5) | 0) * 168;
      const p = E(seg(lt, .35 + i * .17, .65 + i * .17));
      if (p <= 0) continue;
      egg(gx, gy - (1 - p) * 60, 108, {
        fill: i === 14 ? '#F7D35A' : '#FFFFFF', state: 'happy', ring: false,
      });
    }
  } else if (idx === 8) {                              // end card -> loop
    hookFrame(t, 'end', seg(lt, 1.0, 1.75));
  }
}

function cardAtTime(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c) i = j; }); return i; }

export function renderFilm(t, opt = {}) {
  const idx = cardAtTime(t), lt = t - CARDS[idx];
  paper();
  stage(t, idx, lt);
  if (!opt.nosub) drawCue(t);
}
export function buildEvents() {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  CARDS.slice(1, 8).forEach(c => add(c, 'thud', { g: .85 }));
  add(27.90, 'thud', { g: .7 });
  add(0.85, 'beep', { g: .8 }); add(1.65, 'beep', { g: .8 });       // hook beeps
  add(0.5, 'pop', { g: .75, n: 2 });                                // slip
  add(3.85, 'whoosh', { g: .65 }); add(4.95, 'land', { g: .8 });   // egg slides out
  add(5.35, 'beep', { g: .7 });
  [7.95, 8.55, 9.15].forEach((x, i) => add(x, 'tok', { g: .7, n: i })); // buttons light
  [10.85, 11.47, 12.09, 12.71].forEach((x, i) => add(x, 'pop', { g: .65, n: i + 2 })); // care chips
  [14.35, 15.15, 15.95].forEach(x => add(x, 'beep', { g: .85 }));  // all-hours beeps
  add(16.35, 'pop', { g: .8, n: 5 });                               // pause crossed
  add(19.1, 'pop', { g: .85, n: 3 });                               // school cross
  add(19.8, 'ding', { g: .65 });                                    // home tick
  add(21.55, 'ding', { g: .7 });                                    // question
  for (let k = 0; k < 15; k += 2) add(24.05 + k * .17, 'tick', { g: .5, n: k });
  add(27.45, 'ding', { g: .7 });                                    // counter lands
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
