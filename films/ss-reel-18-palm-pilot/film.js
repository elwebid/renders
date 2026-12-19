// The Palm Pilot — Silicon Sagas Reel 18. Instruction Manual Art:
// off-white paper, true isometric line art (engine/iso.js copied from the
// style demo, Rule 2 native engine), white parts in three values, safety
// yellow = the new part in each step, step numbers, dotted guides, flat
// arrows, do/don't box, magnifier circle, parts counts. Portrait 1080x1920.
// Story: wooden block in a shirt pocket -> pretend notes with a chopstick ->
// Pilot, March 1996, $299 -> you learned Graffiti -> one stroke per letter ->
// 128 KB + one HotSync button -> about a million in 18 months -> loop home.
import { PAL, makeView, box, cyl, poly3, planeArrow, dashed, setLW, cross } from './engine/iso.js';
import { clamp, lerp, seg, E } from './ease.js';
export const W = 1080, H = 1920, DUR = 30;
const HOME = 28.0;
const CARDS = [0, 3.25, 7.15, 12.2, 15.85, 19.25, 23.9, HOME];
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 3.25, text: 'This computer started as a block of wood in a shirt pocket.' },
  { id: 'v2', t: 3.40, end: 7.15, text: 'Jeff Hawkins carried it, tapping pretend notes with a chopstick.' },
  { id: 'v3', t: 7.30, end: 12.20, text: 'The real Pilot arrived in March 1996, for $299.' },
  { id: 'v4', t: 12.35, end: 15.85, text: 'It did not learn your handwriting. You learned Graffiti instead.' },
  { id: 'v5', t: 16.00, end: 19.25, text: 'One simplified stroke per letter, written in a box.' },
  { id: 'v6', t: 19.40, end: 23.90, text: '128 kilobytes inside, one HotSync button for your PC.' },
  { id: 'v7', t: 24.05, end: HOME, text: 'About a million sold in eighteen months. The wooden block had worked.' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));

const g = document.getElementById('stage').getContext('2d');
const INK = PAL.ink, GREY = '#6B6862', YEL = '#F2C230', BLUE = PAL.blue, RED = PAL.red;
const WOOD = { top: '#EFD3A0', z: '#E3BE82', x: '#D3A968' };
const SCREEN = { top: '#DCE8D8', z: '#C4D6BE', x: '#AFC6A8' };

// paper fibres, deterministic, travel with nothing (printed stock)
const fibres = [];
{ let s = 1996; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) fibres.push([rnd() * W, rnd() * H, rnd() * 6.28, 4 + rnd() * 9]); }
function paper() {
  g.fillStyle = PAL.paper; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(120,110,90,.13)'; g.lineWidth = 1.4;
  for (const [x, y, a, l] of fibres) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
}

// ---------- type ----------
function headline(str, y, size, p, col = INK) {
  if (p <= 0) return;
  g.save(); g.globalAlpha = clamp(p * 1.6);
  g.font = `700 ${size}px Archivo`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = col; g.fillText(str, 560, y + (1 - E(p)) * 30); g.restore();
}
function label(str, x, y, p, align = 'center', col = INK, size = 30) {
  if (p <= 0) return;
  g.save(); g.globalAlpha = clamp(p * 1.6);
  g.font = `400 ${size}px NotoSansMono`; g.textAlign = align; g.textBaseline = 'middle';
  g.fillStyle = col; g.fillText(str, x, y); g.restore();
}
function stepNum(n, p) {
  if (p <= 0) return;
  g.save(); g.globalAlpha = clamp(p * 1.6);
  g.font = '700 92px Archivo'; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillStyle = INK; g.fillText(String(n), 70, 402); g.restore();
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
function tickMark(x, y, s, p) {
  if (p <= 0) return;
  g.save(); g.strokeStyle = BLUE; g.lineWidth = 11; g.lineCap = 'round'; g.lineJoin = 'round';
  g.globalAlpha = clamp(p * 1.6);
  g.beginPath(); g.moveTo(x - s * .5, y + s * .05);
  g.lineTo(x - s * .16, y + s * .38); g.lineTo(x + s * .52, y - s * .42); g.stroke(); g.restore();
}

// ---------- the one device model (state table in BUILD-NOTES) ----------
// Lying flat on the page, true isometric: x = width 8, z = length 13, y = thickness.
// Screen + Graffiti box + four buttons are printed on the top face.
function device(v, o = {}) {
  const { dx = 0, dy = 0, dz = 0, pal = PAL.part, screen = true, graffiti = true,
          buttons = true, grain = false, lit = -1, bias = 0 } = o;
  const X = 8, Z = 13, T = 1.7;
  box(v, [dx, dy, dz], [dx + X, dy + T, dz + Z], pal, { bias });
  const top = dy + T + .02;
  if (grain) { // wood grain lines along the length
    for (let i = 1; i <= 4; i++) {
      const gx = dx + i * X / 5;
      poly3(v, [[gx, top, dz + .7], [gx + .14, top, dz + .7], [gx + .14, top, dz + Z - .7], [gx, top, dz + Z - .7]],
        '#C79A55', { lw: 0, bias: bias + 5 });
    }
  }
  if (screen) {
    poly3(v, [[dx + .9, top, dz + .9], [dx + X - .9, top, dz + .9],
              [dx + X - .9, top, dz + 8.6], [dx + .9, top, dz + 8.6]],
      SCREEN.top, { lw: 3.2, bias: bias + 5 });
    // calendar rows on the screen
    for (let i = 0; i < 5; i++) {
      const rz = dz + 1.6 + i * 1.35;
      poly3(v, [[dx + 1.5, top + .01, rz], [dx + X - 1.5 - (i % 2) * 1.6, top + .01, rz],
                [dx + X - 1.5 - (i % 2) * 1.6, top + .01, rz + .42], [dx + 1.5, top + .01, rz + .42]],
        '#8FA88A', { lw: 0, bias: bias + 6 });
    }
  }
  if (graffiti) {
    poly3(v, [[dx + .9, top, dz + 9.3], [dx + X - .9, top, dz + 9.3],
              [dx + X - .9, top, dz + 11.1], [dx + .9, top, dz + 11.1]],
      '#FFFFFF', { lw: 3.2, bias: bias + 5 });
    poly3(v, [[dx + X / 2 - .07, top + .01, dz + 9.3], [dx + X / 2 + .07, top + .01, dz + 9.3],
              [dx + X / 2 + .07, top + .01, dz + 11.1], [dx + X / 2 - .07, top + .01, dz + 11.1]],
      '#9C988F', { lw: 0, bias: bias + 6 });
  }
  if (buttons) {
    for (let i = 0; i < 4; i++) {
      const bx = dx + 1.55 + i * 1.65, bz = dz + 11.95, pts = [];
      for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; pts.push([bx + Math.cos(a) * .62, top, bz + Math.sin(a) * .42]); }
      poly3(v, pts, i === lit ? YEL : '#FFFFFF', { lw: 3, bias: bias + 5 });
    }
  }
}
function chopstick(v, tip, lift, bias = 5) {
  const dir = [3.4, 5.2 + lift, -2.2];
  cyl(v, tip, [tip[0] + dir[0], tip[1] + dir[1], tip[2] + dir[2]], .3,
    { top: '#E8C88F', z: '#D9B26E', x: '#C79A55' }, { bias });
}
function pocket(cx, cy, p) {
  if (p <= 0) return;
  g.save(); g.globalAlpha = clamp(p * 1.4);
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 4;
  g.beginPath();
  g.moveTo(cx - 330, cy - 120); g.lineTo(cx + 330, cy - 120);
  g.lineTo(cx + 330, cy + 210); g.lineTo(cx, cy + 330); g.lineTo(cx - 330, cy + 210);
  g.closePath(); g.fill(); g.stroke();
  g.setLineDash([3, 10]); g.lineCap = 'round'; g.lineWidth = 3;
  g.beginPath();
  g.moveTo(cx - 302, cy - 92); g.lineTo(cx + 302, cy - 92);
  g.lineTo(cx + 302, cy + 196); g.lineTo(cx, cy + 300); g.lineTo(cx - 302, cy + 196);
  g.closePath(); g.stroke();
  g.setLineDash([]);
  g.beginPath(); g.moveTo(cx - 330, cy - 120); g.lineTo(cx + 330, cy - 120);
  g.lineWidth = 10; g.stroke(); g.restore();
}

// ---------- captions + source strip (safe zone: bottom edge 1414) ----------
function drawCue(t) {
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 3;
  g.beginPath(); g.roundRect(150, 296, 780, 38, 8); g.fill(); g.stroke();
  g.font = '400 25px NotoSansMono'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = INK;
  g.fillText('Sources: Computer History Museum · Palm histories', 540, 316);
  const cue = CUES.find(c => t >= c.t - .05 && t < c.end);
  g.fillStyle = YEL; g.beginPath(); g.roundRect(50, 1286, 980, 142, 14); g.fill();
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 3;
  g.beginPath(); g.roundRect(36, 1272, 980, 142, 14); g.fill(); g.stroke();
  if (!cue) return;
  const words = cue.text.split(' '), times = WORDS[cue.id] || words.map((_, i) => i * .3);
  g.font = '650 43px Archivo'; g.textAlign = 'left';
  const lines = []; let cur = [];
  for (const w of words) {
    if (g.measureText([...cur, w].join(' ')).width > 900 && cur.length) { lines.push(cur); cur = [w]; }
    else cur.push(w);
  }
  if (cur.length) lines.push(cur);
  let idx = 0; g.fillStyle = INK;
  lines.forEach((lineWords, li) => {
    let x = 78; const y = lines.length === 1 ? 1344 : 1316 + li * 56;
    for (const w of lineWords) {
      if (t >= cue.t + (times[idx] ?? idx * .3)) g.fillText(w, x, y);
      x += g.measureText(w + ' ').width; idx++;
    }
  });
}

function cardAtTime(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c) i = j; }); return i; }
const view = (cy, s) => makeView({ cx: 540, cy, s, az: 45, el: 35.264 });

function stage(t, idx, lt) {
  setLW(4.2);
  if (idx === 0 || idx === 7) {                        // hook / loop home
    const p = idx === 0 ? seg(lt, 0, 1.7) : 1 - seg(lt, .3, 2.0);
    const bob = Math.sin(Math.PI * lt) * 6;            // 0 at lt 0 and lt 2: loop closes
    stepNum(1, seg(p, 0, .4));
    headline('A BLOCK OF WOOD', 478, 92, seg(p, .05, .5));
    label('IN A SHIRT POCKET', 560, 566, seg(p, .35, .7), 'center', GREY, 30);
    pocket(560, 990, seg(p, .15, .55));
    const v = view(880 + bob, 46);
    // dotted guide + flat arrow: the block slides down toward the pocket
    const drop = lerp(3.4, .6, E(p));
    dashed(g, [540, 640], [540, 640 + 90 * E(seg(p, .2, .6))], { lw: 4, dash: [2, 12] });
    device(v, { dx: -4, dy: drop, dz: -6.5, pal: WOOD, screen: false, graffiti: false, buttons: false, grain: true });
    v.flush(g);
    partsBox(70, 632, '1×', seg(p, .45, .8), (x, y) => {
      g.fillStyle = WOOD.top; g.strokeStyle = INK; g.lineWidth = 3;
      g.beginPath(); g.roundRect(x - 34, y - 26, 68, 52, 5); g.fill(); g.stroke();
    });
  } else if (idx === 1) {                              // pretend notes
    stepNum(2, seg(lt, 0, .4));
    headline('PRETEND NOTES', 478, 104, seg(lt, .05, .5));
    label('JEFF HAWKINS · PALM COMPUTING, 1992', 560, 566, seg(lt, .4, .8), 'center', GREY, 26);
    const v = view(910, 50);
    device(v, { dx: -4, dy: 0, dz: -6.5, pal: WOOD, screen: false, graffiti: false, buttons: false, grain: true });
    // pretend note lines appear on the block, one per tap
    for (let i = 0; i < 4; i++) {
      const p = seg(lt, .8 + i * .65, 1.1 + i * .65);
      if (p > 0) poly3(v, [[-2.6, 1.74, -4.6 + i * 2.2], [lerp(-2.6, 2.4 - (i % 2), E(p)), 1.74, -4.6 + i * 2.2],
                           [lerp(-2.6, 2.4 - (i % 2), E(p)), 1.74, -4.05 + i * 2.2], [-2.6, 1.74, -4.05 + i * 2.2]],
        '#8A6B35', { lw: 0, bias: 5 });
    }
    const tap = Math.abs(Math.sin((lt - .5) * Math.PI / .65));
    const lift = lt < .5 ? 2.2 : tap * 1.5;
    chopstick(v, [1.2, 1.8 + lift * .4, -1.5], lift);
    v.flush(g);
    label('A CHOPSTICK FOR A STYLUS', 540, 1212, seg(lt, 2.6, 3.1), 'center', INK, 30);
  } else if (idx === 2) {                              // the real Pilot, $299
    stepNum(3, seg(lt, 0, .4));
    headline('$299', 478, 180, seg(lt, .05, .5));
    label('PILOT 1000 · MARCH 1996', 560, 584, seg(lt, .45, .85), 'center', GREY, 30);
    const v = view(950, 48);
    const p = E(seg(lt, .7, 2.0));
    if (p < 1) device(v, { dx: lerp(-4, -16, p), dy: 0, dz: -6.5, pal: WOOD, screen: false, graffiti: false, buttons: false, grain: true, bias: -2 });
    device(v, { dx: lerp(5, -4, p), dy: lerp(1.2, 0, p), dz: -6.5, pal: PAL.neu, bias: 1 });
    v.flush(g);
    label('160 × 160 SCREEN', 150, 1160, seg(lt, 2.6, 3.1), 'left', INK, 28);
    label('128 KB RAM', 930, 1160, seg(lt, 3.1, 3.6), 'right', GREY, 28);
    label('WEEKS ON 2× AAA', 540, 1218, seg(lt, 3.8, 4.3), 'center', INK, 28);
  } else if (idx === 3) {                              // do / don't: Graffiti
    stepNum(4, seg(lt, 0, .4));
    headline('YOU LEARNED IT', 478, 104, seg(lt, .05, .5));
    label('GRAFFITI, NOT HANDWRITING', 560, 566, seg(lt, .4, .8), 'center', GREY, 30);
    const p = seg(lt, .5, 1.0);
    if (p > 0) {
      g.save(); g.globalAlpha = clamp(p * 1.6);
      g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 4;
      g.beginPath(); g.roundRect(90, 640, 900, 500, 18); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(540, 640); g.lineTo(540, 1140); g.stroke();
      // left: ordinary handwriting scribble, red cross
      g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = 'round';
      for (let r = 0; r < 3; r++) {
        g.beginPath();
        for (let i = 0; i <= 40; i++) {
          const x = 150 + i * 8, y = 760 + r * 110 + Math.sin(i * 1.4 + r) * 26 * seg(lt, .8, 1.8);
          i ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
      }
      // right: single-stroke letters
      const strokes = [
        [[650, 830], [700, 720], [750, 830], [725, 780], [675, 780]],       // A
        [[800, 720], [800, 830], [860, 830]],                                // L
        [[930, 720], [880, 830], [980, 830]],                                // V-ish
      ];
      g.lineWidth = 9; g.lineJoin = 'round';
      strokes.forEach((pts, si) => {
        const sp = seg(lt, 1.6 + si * .45, 2.1 + si * .45);
        if (sp <= 0) return;
        g.beginPath();
        const n = Math.max(2, Math.ceil(pts.length * sp));
        pts.slice(0, n).forEach((pt, i) => i ? g.lineTo(pt[0], pt[1]) : g.moveTo(pt[0], pt[1]));
        g.stroke();
      });
      g.restore();
      if (lt > 2.2) cross(g, 462, 702, 70, 13);
      tickMark(928, 702, 76, seg(lt, 2.9, 3.3));
    }
    label('ORDINARY WRITING', 315, 1206, seg(lt, 1.2, 1.6), 'center', GREY, 27);
    label('ONE-STROKE LETTERS', 765, 1206, seg(lt, 2.4, 2.8), 'center', INK, 27);
  } else if (idx === 4) {                              // magnifier: one stroke each
    stepNum(5, seg(lt, 0, .4));
    headline('ONE STROKE EACH', 478, 96, seg(lt, .05, .5));
    label('WRITTEN IN THE BOX', 560, 566, seg(lt, .4, .8), 'center', GREY, 30);
    const v = view(1000, 40);
    device(v, { dx: -4, dy: 0, dz: -6.5, pal: PAL.part });
    v.flush(g);
    // magnifier circle over the Graffiti box, redrawn big
    const mp = E(seg(lt, .6, 1.3));
    if (mp > 0) {
      const cx = 540, cy = 862, r = 242 * mp;
      g.save();
      g.strokeStyle = INK; g.lineWidth = 5;
      g.beginPath(); g.moveTo(690, 1060); g.lineTo(cx + r * .62, cy + r * .78); g.stroke();
      g.fillStyle = '#FFFFFF';
      g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
      g.lineWidth = 6; g.stroke();
      g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip();
      // the box inside, split in two, strokes drawn by a stylus
      g.strokeStyle = '#9C988F'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx, cy + r); g.stroke();
      g.strokeStyle = INK; g.lineWidth = 13; g.lineCap = 'round'; g.lineJoin = 'round';
      const letters = [
        [[cx - 150, cy + 90], [cx - 95, cy - 100], [cx - 40, cy + 90], [cx - 68, cy + 25], [cx - 122, cy + 25]],
        [[cx + 55, cy - 100], [cx + 55, cy + 90], [cx + 150, cy + 90]],
      ];
      letters.forEach((pts, li) => {
        const sp = seg(lt, 1.2 + li * .9, 2.0 + li * .9);
        if (sp <= 0) return;
        // partial polyline by length
        let total = 0; const lens = [];
        for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i-1][0], pts[i][1] - pts[i-1][1]); lens.push(l); total += l; }
        let remain = total * E(sp);
        g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
        let tip = pts[0];
        for (let i = 1; i < pts.length && remain > 0; i++) {
          const l = lens[i - 1];
          if (remain >= l) { g.lineTo(pts[i][0], pts[i][1]); tip = pts[i]; remain -= l; }
          else { const f = remain / l; tip = [lerp(pts[i-1][0], pts[i][0], f), lerp(pts[i-1][1], pts[i][1], f)]; g.lineTo(tip[0], tip[1]); remain = 0; }
        }
        g.stroke();
        if (sp < 1) { // stylus at the tip
          g.strokeStyle = '#6B6862'; g.lineWidth = 15;
          g.beginPath(); g.moveTo(tip[0], tip[1]); g.lineTo(tip[0] + 120, tip[1] - 210); g.stroke();
          g.strokeStyle = INK; g.lineWidth = 13;
        }
      });
      g.restore();
    }
    label('ABOUT 40 WORDS A MINUTE', 540, 1212, seg(lt, 2.7, 3.15), 'center', INK, 30);
  } else if (idx === 5) {                              // 128 KB + HotSync cradle
    stepNum(6, seg(lt, 0, .4));
    headline('128 KB', 478, 170, seg(lt, .05, .5));
    label('ONE HOTSYNC BUTTON', 560, 584, seg(lt, .45, .85), 'center', GREY, 30);
    const v = view(905, 38);
    // cradle under the device
    box(v, [-5.2, -1.3, 4.6], [5.2, -.15, 8.8], PAL.metal, { bias: -1 });
    const press = seg(lt, 1.6, 1.85) * (1 - seg(lt, 2.1, 2.4));
    device(v, { dx: -4, dy: .1 - press * .25, dz: -6.5, pal: PAL.part, lit: press > .4 ? 1 : -1, bias: 1 });
    // PC box to the right, data dots travel along a dotted guide
    box(v, [7.5, 0, -7], [13.5, 5.5, -2], PAL.part, { bias: 0 });
    poly3(v, [[8.2, 5.52, -6.3], [12.8, 5.52, -6.3], [12.8, 5.52, -2.7], [8.2, 5.52, -2.7]],
      SCREEN.top, { lw: 3.2, bias: .02 });
    v.flush(g);
    const a = [640, 980], b = [855, 790];
    dashed(g, a, b, { lw: 4, dash: [2, 12] });
    for (let i = 0; i < 5; i++) {
      const p = seg(lt, 2.0 + i * .28, 2.55 + i * .28);
      if (p <= 0 || p >= 1) continue;
      g.fillStyle = BLUE;
      g.beginPath(); g.arc(lerp(a[0], b[0], E(p)), lerp(a[1], b[1], E(p)), 11, 0, 7); g.fill();
    }
    if (press > .4) { // click mark
      g.save(); g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const an = i / 6 * Math.PI * 2 + .4;
        g.beginPath();
        g.moveTo(455 + Math.cos(an) * 34, 985 + Math.sin(an) * 22);
        g.lineTo(455 + Math.cos(an) * 54, 985 + Math.sin(an) * 36); g.stroke();
      }
      g.restore();
    }
    label('SYNCED WITH YOUR PC', 540, 1212, seg(lt, 3.0, 3.45), 'center', INK, 30);
  } else if (idx === 6) {                              // a million in 18 months
    stepNum(7, seg(lt, 0, .4));
    const cp = E(seg(lt, .4, 2.6));
    const n = Math.round(1000000 * cp);
    headline(n.toLocaleString('en-GB'), 478, 140, seg(lt, .05, .45));
    label('SOLD IN 18 MONTHS', 560, 574, seg(lt, .45, .85), 'center', GREY, 30);
    const v = view(855, 10.5);
    for (let i = 0; i < 20; i++) {
      const gx = -19 + (i % 5) * 9.5, gz = -21 + ((i / 5) | 0) * 14;
      const p = E(seg(lt, .35 + i * .09, .7 + i * .09));
      if (p <= 0) continue;
      device(v, { dx: gx - 3.2, dy: (1 - p) * 5, dz: gz - 5.2,
        pal: i === 19 ? PAL.neu : PAL.part, screen: true, graffiti: false, buttons: false, bias: i * .01 });
    }
    v.flush(g);
    label('ABOUT TWO-THIRDS OF THE MARKET BY 1997', 540, 1212, seg(lt, 3.1, 3.55), 'center', GREY, 27);
  }
}

export function renderFilm(t, opt = {}) {
  const idx = cardAtTime(t), lt = t - CARDS[idx];
  paper();
  stage(t, idx, lt);
  if (!opt.nosub) drawCue(t);
}
export function buildEvents() {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  CARDS.slice(1).forEach(c => add(c, 'thud', { g: .8 }));
  add(1.55, 'land', { g: .7 }); add(2.1, 'ding', { g: .5 });            // block settles in pocket
  [4.05, 4.7, 5.35, 6.0].forEach((x, i) => add(x, 'tok', { g: .65, n: i })); // chopstick taps
  add(7.85, 'whoosh', { g: .7 }); add(9.15, 'land', { g: .8 }); add(9.6, 'ding', { g: .55 });
  add(14.65, 'pop', { g: .6, n: 2 }); add(15.35, 'ding', { g: .5 });    // cross, tick
  [17.3, 18.2].forEach((x, i) => add(x, 'tick', { g: .55, n: i }));     // strokes drawn
  add(21.1, 'pop', { g: .8, n: 5 });                                    // HotSync click
  [21.5, 21.85, 22.2].forEach((x, i) => add(x, 'ding', { g: .4, n: i }));
  for (let k = 0; k < 20; k += 2) add(24.35 + k * .09, 'tick', { g: .5, n: k });
  add(26.6, 'ding', { g: .65 }); add(29.3, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
