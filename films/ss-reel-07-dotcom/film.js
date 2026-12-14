// The dot-com bubble — Silicon Sagas Reel 07. Spreadsheet Film, portrait 1080x1920.
// One white sheet inside the safe zone: cells are the pixels, the formula bar
// speaks each beat, conditional formatting paints green = up / red = down,
// the selected cell (marching ants) is the hero, subtitles are a cell comment.
import { clamp, lerp, seg, E, snap, lin } from './ease.js';

export const W = 1080, H = 1920, DUR = 30;
const C = {
  bg: '#F4F4F1', sheet: '#FFFFFF', ink: '#17120A', mute: '#6E6A5E',
  shell: '#ECEBE6', shell2: '#F1F0EB', grid: '#DAD9D3', gridD: 'rgba(23,18,10,.35)',
  lime: '#B8F25A', green: '#4FBF3A', greenD: '#2E7D1E', red: '#E8382D',
  redSoft: '#FFD9D4', amber: '#FFB21F', indigo: '#2A2F6C', note: '#FFF4C7',
  pale: '#E7F6DC', greyCell: '#E3E1DA',
};
// shell geometry (settled content y 320-1428, inside top 15% / bottom 25%)
const SX = 36, SW = 1008, SY = 320;              // shell x, width, top
const GX = 96, GY = 486, GW = 948, GH = 700;     // grid area
const COLW = GW / 8, ROWH = 50;
const BEATS = [
  { t: 0,     cell: 'B2', formula: '=MAX(nasdaq_2000)' },
  { t: 4.05,  cell: 'C5', formula: '=CLOSE(NETSCAPE, day_one)' },
  { t: 7.98,  cell: 'B8', formula: '=SUM(pets_com_ipo)' },
  { t: 12.16, cell: 'D11', formula: '=PRICE(pets_com, nov_2000)' },
  { t: 16.19, cell: 'B14', formula: '=CHANGE(nasdaq, peak, trough)' },
  { t: 20.02, cell: 'C17', formula: '=SUM(market_value_lost)' },
  { t: 22.32, cell: 'B20', formula: '=FILTER(companies, survived)' },
  { t: 24.47, cell: 'B23', formula: '=ASK(viewer)' },
  { t: 28.60, cell: 'B2', formula: '=MAX(nasdaq_2000)' },
];
const HOME = 28.60;
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 4.05, text: 'The Nasdaq peaked at 5,048 on 10 March 2000.' },
  { id: 'v2', t: 4.05, end: 7.98, text: 'Netscape listed at $28 in 1995, with no profit.' },
  { id: 'v3', t: 7.98, end: 12.16, text: 'Pets.com raised $82.5 million in February 2000.' },
  { id: 'v4', t: 12.16, end: 16.19, text: 'Nine months later it shut, down from $11 to 19 cents.' },
  { id: 'v5', t: 16.19, end: 20.02, text: 'By October 2002 it was down 78% from its peak.' },
  { id: 'v6', t: 20.02, end: 22.32, text: 'About $5 trillion had vanished.' },
  { id: 'v7', t: 22.32, end: 24.47, text: 'Amazon and eBay came through the fall.' },
  { id: 'v8', t: 24.47, end: 28.60, text: 'Which dot-com did you use, and when did you last think of it?' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));

function font(g, weight, size) { g.font = `${weight} ${size}px Archivo`; g.letterSpacing = '0px'; }
const tw = (g, s) => g.measureText(s).width;
function beatAt(t) { let i = 0; BEATS.forEach((b, j) => { if (t >= b.t) i = j; }); return i; }
// reveal: rise into place with the precise ease (p 0..1)
function reveal(g, s, x, y, size, p) {
  if (p <= 0) return;
  g.save(); g.beginPath(); g.rect(x - 4, y - size * 1.05, tw(g, s) + 12, size * 1.35); g.clip();
  g.fillText(s, x, y + (1 - p) * size * 1.05); g.restore();
}
function cellRect(g, x, y, w, h, fill) {
  g.fillStyle = fill; g.fillRect(x, y, w, h);
  g.strokeStyle = C.gridD; g.lineWidth = 1.5; g.strokeRect(x + .75, y + .75, w - 1.5, h - 1.5);
}
// selected cell: thick ink border + marching ants + fill handle
function selection(g, x, y, w, h, t) {
  g.strokeStyle = C.ink; g.lineWidth = 4; g.strokeRect(x + 2, y + 2, w - 4, h - 4);
  g.save(); g.setLineDash([9, 7]); g.lineDashOffset = -((t % 1) * 16);
  g.strokeStyle = '#FFFFFF'; g.lineWidth = 2; g.strokeRect(x + 2, y + 2, w - 4, h - 4); g.restore();
  g.fillStyle = C.ink; g.fillRect(x + w - 9, y + h - 9, 14, 14);
}
// staircase of wide cells; dir +1 rising to the right, -1 falling. paint: 0..1 sweep
function stairs(g, x, yBase, w, hMax, n, dir, cols, paint, hiIdx) {
  const cw = w / n, ch = 34;
  for (let i = 0; i < n; i++) {
    const u = dir > 0 ? i / (n - 1) : 1 - i / (n - 1);
    const rows = 1 + Math.round(u * (hMax / ch - 1));
    for (let r = 0; r < rows; r++) {
      const order = (i * 2 + r) / (n * 2 + 6);
      if (paint < order) continue;
      const flash = paint - order < .04;
      cellRect(g, x + i * cw, yBase - (r + 1) * ch, cw, ch,
        flash ? '#FFFFFF' : (i === hiIdx && r === rows - 1 ? C.amber : cols[Math.min(cols.length - 1, Math.floor(u * cols.length))]));
    }
  }
}
const GREENS = ['#DFF5C8', '#B8F25A', '#7ED957', '#4FBF3A', '#2E7D1E'];
const REDS = ['#FFE3DE', '#FFB3A7', '#FF7A6B', '#E8382D', '#B71E14'];

// ---------- panels (merged-cell stages inside the grid) ----------
function panelBase(g) { g.fillStyle = C.sheet; g.fillRect(GX, GY, GW, GH); }
function head(g, left, right, t0, t) {
  font(g, 700, 34); g.fillStyle = C.ink;
  reveal(g, left, GX + 36, GY + 66, 34, snap(t, t0 + .9, .25));
  font(g, 600, 30); g.fillStyle = C.mute;
  reveal(g, right, GX + GW - 36 - tw(g, right), GY + 66, 30, snap(t, t0 + 1.0, .25));
  g.fillStyle = C.ink; g.fillRect(GX + 36, GY + 86, GW - 72, 3);
}
function bigNum(g, s, y, size, color, t0, t, delay = 1.05) {
  font(g, 800, size); g.fillStyle = color;
  const x = GX + (GW - tw(g, s)) / 2;
  const p = snap(t, t0 + delay, .3);
  if (p <= 0) return;
  g.save(); g.translate(GX + GW / 2, y - size * .36);
  const sc = 1 + .18 * (1 - p); g.scale(sc, sc); g.translate(-(GX + GW / 2), -(y - size * .36));
  g.fillText(s, x, y); g.restore();
}
// B1 cover / peak. Complete at t=0 (loop state); highlight cell rides the stairs.
function drawCover(g, t, t0, fresh) {
  panelBase(g);
  font(g, 800, 58); g.fillStyle = C.ink;
  g.fillText('NASDAQ', GX + 36, GY + 78);
  font(g, 700, 40); g.fillStyle = C.greenD;
  const d = '10 MAR 2000'; g.fillText(d, GX + GW - 36 - tw(g, d), GY + 78);
  g.fillStyle = C.ink; g.fillRect(GX + 36, GY + 98, GW - 72, 3);
  font(g, 800, 238); g.fillStyle = C.ink;
  const s = '5,048'; g.fillText(s, GX + (GW - tw(g, s)) / 2, GY + 348);
  font(g, 700, 38); g.fillStyle = C.mute;
  const sub = 'THE PEAK'; g.fillText(sub, GX + (GW - tw(g, sub)) / 2, GY + 408);
  // rising staircase, highlight on a 2 s triangle (same phase at t=0 and t=30)
  const u = (t % 2) / 2, tri = u < .5 ? u * 2 : 2 - u * 2;
  const hi = Math.round(tri * 11);
  stairs(g, GX + 36, GY + GH - 28, GW - 72, 196, 12, 1, GREENS, 1, hi);
  // selected peak cell at the top of the stairs
  const cw = (GW - 72) / 12;
  selection(g, GX + 36 + 11 * cw, GY + GH - 28 - 6 * 34, cw, 34, t);
  font(g, 700, 30); g.fillStyle = C.greenD;
  g.fillText('PEAK', GX + 36 + 11 * cw - tw(g, 'PEAK') - 14, GY + GH - 28 - 6 * 34 + 28);
}
// B2 Netscape
function drawNetscape(g, t, t0) {
  panelBase(g); head(g, 'NETSCAPE', '1995', t0, t);
  const rows = [
    ['LISTED', '$28', C.ink, 28], ['DAY ONE CLOSE', '$58.25', C.greenD, 58.25], ['PROFIT', '$0', C.red, 0],
  ];
  rows.forEach((r, i) => {
    const y = GY + 190 + i * 168, p = snap(t, t0 + 1.05 + i * .35, .3);
    if (p <= 0) return;
    font(g, 700, 36); g.fillStyle = C.mute; reveal(g, r[0], GX + 36, y, 36, p);
    font(g, 800, 104); g.fillStyle = r[2];
    reveal(g, r[1], GX + GW - 36 - tw(g, r[1]), y + 26, 104, p);
    // bar of cells under the row, length in proportion to the price
    const n = Math.round(r[3] / 58.25 * 12);
    for (let k = 0; k < n; k++) {
      if (t < t0 + 1.2 + i * .35 + k * .04) continue;
      cellRect(g, GX + 36 + k * 62, y + 44, 62, 30, i === 1 ? C.green : C.lime);
    }
    if (i === 2) { // profit row: one empty red-outlined cell
      g.strokeStyle = C.red; g.lineWidth = 3; g.strokeRect(GX + 37.5, y + 45.5, 59, 27);
    }
  });
}
// paw print as painted cells
const PAW = ['.XX.XX..XX.XX.', '.XX.XX..XX.XX.', '..............', '.....XXXX.....', '....XXXXXX....', '.....XXXX.....'];
function drawPets(g, t, t0) {
  panelBase(g); head(g, 'PETS.COM', 'FEB 2000', t0, t);
  bigNum(g, '$82.5M', GY + 330, 196, C.greenD, t0, t);
  font(g, 700, 40); g.fillStyle = C.mute;
  const s = 'RAISED AT THE IPO'; reveal(g, s, GX + (GW - tw(g, s)) / 2, GY + 402, 40, snap(t, t0 + 1.35, .25));
  const cw = 56, ch = 36, x0 = GX + (GW - 14 * cw) / 2, y0 = GY + 440;
  PAW.forEach((row, r) => [...row].forEach((ch2, c) => {
    if (ch2 !== 'X') return;
    if (t < t0 + 1.5 + (r * 14 + c) * .015) return;
    cellRect(g, x0 + c * cw, y0 + r * ch, cw, ch, C.amber);
  }));
}
function drawShutdown(g, t, t0) {
  panelBase(g); head(g, 'PETS.COM', 'NOV 2000', t0, t);
  font(g, 800, 150); g.fillStyle = C.ink;
  const s = '$11 to 19¢', p = snap(t, t0 + 1.05, .3);
  if (p > 0) { g.save(); g.globalAlpha = p; g.fillText(s, GX + (GW - tw(g, s)) / 2, GY + 300); g.restore(); }
  stairs(g, GX + 36, GY + GH - 28, GW - 72, 196, 12, -1, REDS, seg(t, t0 + 1.2, t0 + 2.2), -1);
  // CLOSED stamp
  const sp = snap(t, t0 + 2.3, .18);
  if (sp > 0) {
    g.save(); g.translate(GX + GW / 2, GY + 452); g.rotate(-.1);
    const sc = 1.6 - .6 * sp; g.scale(sc, sc); g.globalAlpha = sp;
    g.strokeStyle = C.red; g.lineWidth = 7; g.strokeRect(-250, -62, 500, 124);
    font(g, 800, 92); g.fillStyle = C.red;
    g.fillText('CLOSED', -tw(g, 'CLOSED') / 2, 34); g.restore();
  }
}
function drawFall(g, t, t0) {
  panelBase(g); head(g, 'NASDAQ', 'OCT 2002', t0, t);
  bigNum(g, '-78%', GY + 330, 252, C.red, t0, t);
  font(g, 700, 52); g.fillStyle = C.ink;
  const s = '5,048 to 1,114'; reveal(g, s, GX + (GW - tw(g, s)) / 2, GY + 420, 52, snap(t, t0 + 1.4, .25));
  stairs(g, GX + 36, GY + GH - 28, GW - 72, 196, 12, -1, REDS, seg(t, t0 + 1.1, t0 + 2.6), -1);
}
function drawTrillion(g, t, t0) {
  panelBase(g); head(g, 'MARKET VALUE', '2000-2002', t0, t);
  bigNum(g, '$5 TRILLION', GY + 320, 122, C.ink, t0, t);
  font(g, 700, 44); g.fillStyle = C.red;
  const s = 'GONE'; reveal(g, s, GX + (GW - tw(g, s)) / 2, GY + 404, 44, snap(t, t0 + 1.35, .25));
  // ten cells sweep from green to grey, one by one
  const cw = (GW - 72) / 10;
  for (let i = 0; i < 10; i++) {
    const gone = t > t0 + 1.5 + i * .12;
    cellRect(g, GX + 36 + i * cw, GY + 500, cw, 92, gone ? C.greyCell : C.lime);
    font(g, 800, 54); g.fillStyle = gone ? C.mute : C.greenD;
    const ch = gone ? '0' : '$'; g.fillText(ch, GX + 36 + i * cw + (cw - tw(g, ch)) / 2, GY + 566);
  }
}
function drawSurvivors(g, t, t0) {
  panelBase(g); head(g, 'WHO CAME THROUGH', '2002', t0, t);
  const rows = [
    ['PETS.COM', 'CLOSED 2000', C.red, C.redSoft], ['WEBVAN', 'CLOSED 2001', C.red, C.redSoft],
    ['AMAZON', 'STILL HERE', C.greenD, C.pale], ['EBAY', 'STILL HERE', C.greenD, C.pale],
  ];
  rows.forEach((r, i) => {
    const y = GY + 140 + i * 132, p = snap(t, t0 + .55 + i * .22, .3);
    if (p <= 0) return;
    g.save(); g.globalAlpha = p;
    cellRect(g, GX + 36, y, GW - 72, 104, r[3]);
    font(g, 800, 62); g.fillStyle = C.ink; g.fillText(r[0], GX + 66, y + 72);
    font(g, 700, 40); g.fillStyle = r[2];
    g.fillText(r[1], GX + GW - 66 - tw(g, r[1]), y + 68);
    g.restore();
  });
}
function drawQuestion(g, t, t0) {
  panelBase(g);
  const p = snap(t, t0 + .9, .35);
  cellRect(g, GX + 36, GY + 90, GW - 72, 430, C.amber);
  if (p > 0) {
    g.save(); g.globalAlpha = p;
    font(g, 800, 96); g.fillStyle = C.ink;
    ['Which dot-com', 'did you use?'].forEach((s, i) =>
      g.fillText(s, GX + (GW - tw(g, s)) / 2, GY + 268 + i * 118));
    g.restore();
  }
  font(g, 700, 36); g.fillStyle = C.mute;
  const s = 'SILICON SAGAS'; reveal(g, s, GX + (GW - tw(g, s)) / 2, GY + 616, 36, snap(t, t0 + 1.5, .25));
}
const PANELS = [drawCover, drawNetscape, drawPets, drawShutdown, drawFall, drawTrillion, drawSurvivors, drawQuestion, drawCover];

// ---------- shell ----------
function drawShell(g, t, beat) {
  const b = BEATS[beat];
  // window frame
  g.strokeStyle = '#C9C7BF'; g.lineWidth = 2; g.strokeRect(SX + 1, SY + 1, SW - 2, 926);
  // title bar
  g.fillStyle = C.shell; g.fillRect(SX, SY, SW, 60);
  ['#E8382D', '#FFB21F', '#4FBF3A'].forEach((col, i) => {
    g.fillStyle = col; g.beginPath(); g.arc(SX + 36 + i * 36, SY + 30, 11, 0, 7); g.fill();
  });
  font(g, 600, 30); g.fillStyle = C.ink;
  const title = 'dot-com-bubble.sheet';
  g.fillText(title, SX + (SW - tw(g, title)) / 2, SY + 40);
  font(g, 600, 26); g.fillStyle = C.mute;
  g.fillText('1995-2002', SX + SW - 36 - tw(g, '1995-2002'), SY + 39);
  // formula bar: name box + fx + typed formula
  const fy = SY + 60;
  g.fillStyle = C.sheet; g.fillRect(SX, fy, SW, 64);
  g.strokeStyle = C.grid; g.lineWidth = 1.5;
  g.strokeRect(SX + 16.5, fy + 10.5, 96, 43);
  font(g, 700, 30); g.fillStyle = C.ink;
  g.fillText(b.cell, SX + 16 + (96 - tw(g, b.cell)) / 2, fy + 42);
  font(g, 700, 32); g.fillStyle = C.mute; g.fillText('fx', SX + 140, fy + 43);
  const typed = (beat === 0 || beat === 8) ? b.formula
    : b.formula.slice(0, Math.floor(seg(t, b.t + .1, b.t + .9) * b.formula.length));
  font(g, 600, 36); g.fillStyle = C.indigo;
  g.fillText(typed, SX + 196, fy + 44);
  if ((t % 1) < .55) { g.fillStyle = C.ink; g.fillRect(SX + 200 + tw(g, typed), fy + 14, 3, 38); }
  g.fillStyle = C.grid; g.fillRect(SX, fy + 63, SW, 1.5);
  // column headers + row numbers
  g.fillStyle = C.shell2; g.fillRect(SX, GY - 42, SW, 42);
  g.fillRect(SX, GY, GX - SX, GH);
  font(g, 600, 26); g.fillStyle = C.mute;
  for (let i = 0; i < 8; i++) {
    const ch = 'ABCDEFGH'[i];
    g.fillText(ch, GX + i * COLW + (COLW - tw(g, ch)) / 2, GY - 12);
    g.strokeStyle = C.grid; g.lineWidth = 1;
    g.strokeRect(GX + i * COLW + .5, GY - 41.5, COLW - 1, 41);
  }
  for (let r = 0; r < 14; r++) {
    const n = String(r + 1 + beat * 3);
    g.fillText(n, SX + (GX - SX - tw(g, n)) / 2, GY + r * ROWH + 34);
    g.strokeStyle = C.grid; g.strokeRect(SX + .5, GY + r * ROWH + .5, GX - SX - 1, ROWH - 1);
  }
  // status / tab bar
  const ty = GY + GH;
  g.fillStyle = C.shell; g.fillRect(SX, ty, SW, 62);
  g.fillStyle = C.sheet; g.fillRect(SX + 24, ty + 10, 170, 42);
  g.strokeStyle = C.grid; g.strokeRect(SX + 24.5, ty + 10.5, 169, 41);
  font(g, 700, 28); g.fillStyle = C.ink; g.fillText('nasdaq', SX + 52, ty + 40);
  font(g, 600, 26); g.fillStyle = C.mute;
  const st = beat === 0 || beat === 8 ? 'Peak: 5,048' : 'Ready';
  g.fillText(st, SX + SW - 36 - tw(g, st), ty + 40);
}
function drawGridLines(g) {
  g.strokeStyle = C.grid; g.lineWidth = 1; g.beginPath();
  for (let i = 0; i <= 8; i++) { g.moveTo(GX + i * COLW + .5, GY); g.lineTo(GX + i * COLW + .5, GY + GH); }
  for (let r = 0; r <= 14; r++) { g.moveTo(GX, GY + r * ROWH + .5); g.lineTo(GX + GW, GY + r * ROWH + .5); }
  g.stroke();
}
// subtitle: pale-yellow cell comment, word reveal on whisper times
function drawCue(g, t) {
  const cue = CUES.find(c => t >= c.t - .05 && t < c.end);
  g.fillStyle = C.note; g.fillRect(SX, 1272, SW, 156);
  g.strokeStyle = C.ink; g.lineWidth = 2.5; g.strokeRect(SX + 1.25, 1273.25, SW - 2.5, 153.5);
  g.fillStyle = C.red; g.beginPath();
  g.moveTo(SX + SW - 44, 1272); g.lineTo(SX + SW, 1272); g.lineTo(SX + SW, 1316); g.closePath(); g.fill();
  if (!cue) return;
  const words = cue.text.split(' '), times = WORDS[cue.id] || words.map((_, i) => i * .3);
  font(g, 700, 42);
  // wrap into <=2 lines
  const lines = []; let cur = [];
  for (const w of words) {
    if (tw(g, [...cur, w].join(' ')) > SW - 110 && cur.length) { lines.push(cur); cur = [w]; }
    else cur.push(w);
  }
  if (cur.length) lines.push(cur);
  let idx = 0;
  lines.forEach((line, li) => {
    let x = SX + 40; const y = lines.length === 1 ? 1366 : 1338 + li * 56;
    for (const w of line) {
      const wt = cue.t + (times[idx] ?? idx * .3);
      const p = snap(t, wt + .12, .12);
      if (p > 0) { g.fillStyle = C.ink; reveal(g, w, x, y, 42, p); }
      x += tw(g, w + ' '); idx++;
    }
  });
}

export function renderFilm(g, t, opt = {}) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
  g.textBaseline = 'alphabetic';
  const beat = beatAt(t), b = BEATS[beat];
  // panel(s): on a beat change the new merged range scrolls up over the old
  g.save(); g.beginPath(); g.rect(GX, GY, GW, GH); g.clip();
  const slide = beat === 0 ? 1 : seg(t, b.t, b.t + .42);
  if (slide < 1 && beat > 0) {
    PANELS[beat - 1](g, t, BEATS[beat - 1].t);
    g.save(); g.translate(0, (1 - E(slide)) * GH);
    PANELS[beat](g, t, b.t); g.restore();
  } else {
    PANELS[beat](g, t, b.t);
  }
  g.restore();
  drawShell(g, t, beat);
  if (!opt.nosub) drawCue(g, t);
}

// ---------- sound events ----------
export function buildEvents() {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  BEATS.slice(1, 8).forEach(b => {
    const n = b.formula.length;
    for (let i = 0; i < n; i++) add(b.t + .1 + (i / n) * .8, 'key', { g: .55 });
    add(b.t + .95, 'enter', { g: 1 });
    add(b.t, 'slide', { g: .5 });
  });
  add(HOME, 'slide', { g: .6 });
  // staircase ticks: cover is already painted; falls tick downward in pitch (mix reads n)
  for (let i = 0; i < 12; i++) add(12.16 + 1.2 + i * .08, 'tick', { g: .6, n: 11 - i });
  for (let i = 0; i < 12; i++) add(16.19 + 1.1 + i * .12, 'tick', { g: .6, n: 11 - i });
  for (let i = 0; i < 10; i++) add(20.02 + 1.5 + i * .12, 'tick', { g: .55, n: 9 - i });
  add(12.16 + 2.3, 'stamp', { g: 1 });
  add(4.05 + 1.4, 'ding', { g: .8 });
  add(22.32 + 1.8, 'ding', { g: .7 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
