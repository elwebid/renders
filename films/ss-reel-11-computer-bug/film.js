// The first computer bug — Silicon Sagas Reel 11. Halftone Dossier, 1080x1920.
// Cream case-file paper, halftone dot shading, exhibit chips, rubber stamps,
// misregistered Anton headlines, navy caption bar. All exhibits code-drawn.
import { clamp, lerp, seg, E, snap } from './ease.js';
export const W = 1080, H = 1920, DUR = 30;
const PAPER = '#FFF6E8', INK = '#17365D', TEAL = '#0E8C7F', RED = '#D92B2B',
  YEL = '#FFD21F', COB = '#2B5FCE', CREAM2 = '#FFFDF6', DOT = '#BFE3DC';
const HOME = 28.85;
const CARDS = [0, 2.17, 7.24, 10.07, 13.48, 15.65, 18.64, 21.97, 26.20, HOME];
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 2.17, kw: 'moth.', text: 'The first computer bug was a real moth.' },
  { id: 'v2', t: 2.17, end: 7.24, kw: '1947,', text: "On 9 September 1947, Harvard's Mark II relay computer malfunctioned during a test." },
  { id: 'v3', t: 7.24, end: 10.07, kw: 'Relay', text: 'Operators traced the fault to Relay 70, Panel F.' },
  { id: 'v4', t: 10.07, end: 13.48, kw: 'contacts,', text: 'A moth was trapped between the contacts, so the relay could not close.' },
  { id: 'v5', t: 13.48, end: 15.65, kw: 'logbook.', text: 'They removed it and taped it into the logbook.' },
  { id: 'v6', t: 15.65, end: 18.64, kw: 'bug', text: 'Beside it, they wrote: First actual case of bug being found.' },
  { id: 'v7', t: 18.64, end: 21.97, kw: 'famous.', text: 'Grace Hopper worked with the team, and she later made the story famous.' },
  { id: 'v8', t: 21.97, end: 26.20, kw: '1878.', text: 'But engineers already called faults bugs. Edison used the word in 1878.' },
  { id: 'v9', t: 26.20, end: HOME, kw: 'strangest', text: 'What was the strangest bug you ever had to track down?' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));
const back = p => { p = clamp(p); const c = 1.9; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
function font(g, fam, size, ls = '0px') { g.font = `${size}px ${fam}`; try { g.letterSpacing = ls; } catch (e) {} }
const tw = (g, s) => g.measureText(s).width;
function fitA(g, s, maxW, base) { let size = base; font(g, 'Anton', size); while (tw(g, s) > maxW && size > 30) { size -= 4; font(g, 'Anton', size); } return size; }
function rect(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); }
function rrect(g, x, y, w, h, r, col) { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
function disc(g, x, y, r, col) { if (r <= 0) return; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function line(g, x1, y1, x2, y2, col, w = 5) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
function outline(g, x, y, w, h, col = INK, lw = 7) { g.strokeStyle = col; g.lineWidth = lw; g.strokeRect(x, y, w, h); }
// halftone dots in a rect, rotated grid, density fn(u,v)->0..1
function halftone(g, x, y, w, h, col, step, angle, dens) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.translate(x + w / 2, y + h / 2); g.rotate(angle);
  const R = Math.hypot(w, h) / 2; g.fillStyle = col; g.beginPath();
  for (let gy = -R; gy < R; gy += step) for (let gx = -R; gx < R; gx += step) {
    const px = x + w / 2 + gx * Math.cos(angle) - gy * Math.sin(angle);
    const py = y + h / 2 + gx * Math.sin(angle) + gy * Math.cos(angle);
    const d = dens(clamp((px - x) / w), clamp((py - y) / h));
    const r = d * step * 0.46; if (r < 0.8) continue;
    g.moveTo(gx + r, gy); g.arc(gx, gy, r, 0, 7);
  }
  g.fill(); g.restore();
}
function headline(g, s, x, y, size, col, p, align = 'center') {
  if (p <= 0) return; size = fitA(g, s, 950, size); font(g, 'Anton', size);
  const w = tw(g, s), x0 = align === 'center' ? x - w / 2 : x;
  const dy = (1 - back(p)) * 46, sc = 0.82 + 0.18 * back(p);
  g.save(); g.translate(x0 + w / 2, y); g.scale(sc, sc); g.translate(-w / 2, dy);
  g.fillStyle = COB; g.globalAlpha = 0.85; g.fillText(s, 8, 8);
  g.globalAlpha = 1; g.fillStyle = col; g.fillText(s, 0, 0); g.restore();
}
function chip(g, s, x, y, p, bg = INK, fg = YEL, size = 34, align = 'center') {
  if (p <= 0) return; font(g, 'ArchivoBlack', size, '2px');
  const w = tw(g, s) + 44, h = size + 30;
  const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  g.save(); g.translate(x0 + w / 2, y); g.scale(back(p), back(p));
  rrect(g, -w / 2 + 6, -h / 2 + 6, w, h, 14, COB);
  rrect(g, -w / 2, -h / 2, w, h, 14, bg);
  g.fillStyle = fg; g.fillText(s, -tw(g, s) / 2, size * 0.36); g.restore();
}
function stamp(g, s, x, y, p, size = 54, rot = -0.14, fade = 1) {
  if (p <= 0) return; font(g, 'ArchivoBlack', size, '2px');
  const lines = s.split('\n'), w = Math.max(...lines.map(l => tw(g, l))) + 56;
  const h = lines.length * size * 1.18 + 40;
  const sc = p < 1 ? lerp(2.6, 1, E(p)) : 1;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(sc, sc);
  g.globalAlpha = 0.93 * clamp(p * 3) * fade;
  g.strokeStyle = RED; g.lineWidth = 7; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 16); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.roundRect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24, 10); g.stroke();
  g.fillStyle = RED;
  lines.forEach((l, i) => g.fillText(l, -tw(g, l) / 2, (i - (lines.length - 1) / 2) * size * 1.18 + size * 0.36));
  // ink speckles (deterministic)
  g.fillStyle = PAPER;
  for (let i = 0; i < 26; i++) { const a = i * 2.399, r = (i % 7) / 7; disc(g, Math.cos(a) * w * 0.44 * r, Math.sin(a) * h * 0.4 * r, 2.4, PAPER); }
  g.restore();
}
function moth(g, x, y, s, flap, p = 1) {
  if (p <= 0) return;
  g.save(); g.translate(x, y); g.scale(s * back(p), s * back(p));
  const fa = 0.30 * flap; // wing lift
  for (const dir of [-1, 1]) {
    g.save(); g.scale(dir, 1);
    // upper wing
    g.save(); g.rotate(-0.42 - fa);
    g.beginPath(); g.ellipse(150, -52, 168, 92, -0.25, 0, 7);
    g.fillStyle = '#FFE9A8'; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
    g.clip(); halftone(g, 0, -170, 330, 240, TEAL, 26, 0.4, (u, v) => 0.55 * u);
    g.restore();
    g.save(); g.rotate(-0.42 - fa);
    disc(g, 205, -78, 30, TEAL); disc(g, 205, -78, 14, INK); disc(g, 120, -30, 17, RED);
    g.restore();
    // lower wing
    g.save(); g.rotate(0.5 + fa * 0.7);
    g.beginPath(); g.ellipse(118, 66, 128, 70, 0.35, 0, 7);
    g.fillStyle = DOT; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
    g.clip(); halftone(g, 0, -10, 260, 190, COB, 26, -0.35, (u, v) => 0.5 * u);
    g.restore();
    g.save(); g.rotate(0.5 + fa * 0.7); disc(g, 150, 82, 18, TEAL); g.restore();
    // legs
    line(g, 18, 40, 74, 128, INK, 7); line(g, 16, 78, 60, 158, INK, 7);
    g.restore();
  }
  // body + head
  g.beginPath(); g.ellipse(0, 26, 42, 118, 0, 0, 7);
  g.fillStyle = TEAL; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  for (let i = 0; i < 4; i++) line(g, -34, 8 + i * 34, 34, 8 + i * 34, INK, 5);
  disc(g, 0, -104, 40, INK);
  disc(g, -15, -112, 9, PAPER); disc(g, 15, -112, 9, PAPER);
  disc(g, -13, -110, 4, INK); disc(g, 17, -110, 4, INK);
  for (const dir of [-1, 1]) {
    g.strokeStyle = INK; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(dir * 14, -136);
    g.quadraticCurveTo(dir * 74, -206, dir * 128, -196 + flap * 10); g.stroke();
    disc(g, dir * 132, -196 + flap * 10, 13, RED);
  }
  g.restore();
}
const bob = t => Math.cos(2 * Math.PI * t / (30 / 14));
const flapAt = t => Math.cos(2 * Math.PI * t * 0.9);
function paperBg(g, t, idx) {
  rect(g, 0, 0, W, H, PAPER);
  halftone(g, 0, 0, W, 300, DOT, 30, 0.32, (u, v) => 0.75 * (1 - v));
  halftone(g, 0, 1500, W, 420, DOT, 30, -0.28, (u, v) => 0.75 * v);
  halftone(g, 0, 300, 90, 1200, '#FFE9A8', 30, 0.5, (u, v) => 0.5 * (1 - u));
  halftone(g, 990, 300, 90, 1200, '#FFE9A8', 30, -0.5, (u, v) => 0.5 * u);
  // fold + HUD (essential zone top edge)
  line(g, 540, 0, 540, H, '#F1E3C8', 3);
  const shown = idx >= 9 ? 0 : idx;
  chip(g, 'CASE FILE · 1947', 70, 344, 1, INK, PAPER, 25, 'left');
  chip(g, `EXHIBIT ${shown + 1} / 9`, 1010, 344, 1, TEAL, PAPER, 25, 'right');
}
function cardHook(g, t, lt, home) {
  const bp = home ? 1 - 0.45 * E(seg(lt, 0.15, 1.15)) : 0.55 + 0.45 * E(seg(lt, 0, 0.8));
  headline(g, 'THE FIRST', 540, 532, 124, INK, bp);
  headline(g, 'BUG', 540, 748, 212, TEAL, clamp(bp * 1.15 - 0.08));
  moth(g, 500, 972 + bob(t) * 8, 0.98, flapAt(t), bp);
  chip(g, '1947', 540, 1206, clamp(bp * 1.2 - 0.15), YEL, INK, 46);
  if (home) stamp(g, 'REAL MOTH', 782, 806, 1, 52, -0.15, 1 - seg(lt, 0.05, 0.45));
  else stamp(g, 'REAL MOTH', 782, 806, seg(lt, 0.85, 0.97), 52, -0.15);
}
function relayCell(g, x, y, w, h, lit, col = TEAL) {
  rrect(g, x, y, w, h, 10, CREAM2); outline(g, x, y, w, h, INK, 5);
  disc(g, x + w / 2, y + h / 2, Math.min(w, h) * 0.24, lit ? col : DOT);
  disc(g, x + w / 2, y + h / 2, Math.min(w, h) * 0.1, INK);
}
function cardMark(g, t, lt) {
  headline(g, '9 SEP 1947', 540, 540, 158, INK, seg(lt, 0.05, 0.5));
  chip(g, 'HARVARD MARK II', 540, 618, seg(lt, 0.3, 0.65), TEAL, PAPER, 36);
  const p = back(seg(lt, 0.45, 0.95));
  g.save(); g.translate(540, 940); g.scale(p, p); g.translate(-540, -940);
  rrect(g, 190, 680, 700, 520, 18, CREAM2); outline(g, 190, 680, 700, 520, INK, 9);
  halftone(g, 190, 680, 700, 90, DOT, 26, 0.4, () => 0.6);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
    const lit = Math.sin(lt * 6 + r * 2 + c * 1.3) > 0.2;
    relayCell(g, 228 + c * 106, 800 + r * 92, 84, 68, lit, (r === 1 && c === 4 && lt > 2.6) ? RED : TEAL);
  }
  g.restore();
  const fault = lt > 2.6 && Math.sin(t * 9) > -0.2;
  disc(g, 828, 724, 30, fault ? RED : '#F3B8B8'); g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.arc(828, 724, 32, 0, 7); g.stroke();
  chip(g, lt > 2.6 ? 'MALFUNCTION' : 'TEST RUNNING', 540, 1238, seg(lt, 0.8, 1.1), lt > 2.6 ? RED : INK, PAPER, 32);
}
function cardRelay(g, t, lt) {
  headline(g, 'RELAY 70', 540, 540, 176, INK, seg(lt, 0.05, 0.5));
  chip(g, 'PANEL F', 540, 618, seg(lt, 0.3, 0.65), RED, PAPER, 38);
  const zoom = 0.9 + 0.1 * E(seg(lt, 0.5, 1.6));
  g.save(); g.translate(540, 950); g.scale(zoom, zoom); g.translate(-540, -950);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
    const x = 132 + c * 118, y = 690 + r * 104, hot = (r === 2 && c === 4);
    relayCell(g, x, y, 96, 82, hot, RED);
    font(g, 'Archivo', 24); g.fillStyle = INK;
    const n = String(52 + r * 7 + c); g.fillText(n, x + 10, y + 30);
    if (hot && lt > 0.9) {
      const pulse = 1 + 0.06 * Math.sin(t * 8);
      g.strokeStyle = RED; g.lineWidth = 9;
      g.beginPath(); g.roundRect(x - 12 * pulse, y - 12 * pulse, 96 + 24 * pulse, 82 + 24 * pulse, 16); g.stroke();
      moth(g, x + 48, y + 44, 0.16, flapAt(t) * 0.4, seg(lt, 1.1, 1.5));
      chip(g, '70', x + 48, y - 26, seg(lt, 1.2, 1.55), RED, PAPER, 30);
    }
  }
  g.restore();
}
function cardTrapped(g, t, lt) {
  headline(g, 'TRAPPED', 540, 540, 176, RED, seg(lt, 0.05, 0.5));
  const tryClose = (Math.sin(lt * 3.4) * 0.5 + 0.5) * 26; // contacts strain, blocked
  const gap = 118 - tryClose;
  for (const dir of [-1, 1]) {
    const cy = 920 + dir * gap;
    rrect(g, 280, dir < 0 ? cy - 150 : cy, 520, 150, 16, dir < 0 ? DOT : '#FFE9A8');
    outline(g, 280, dir < 0 ? cy - 150 : cy, 520, 150, INK, 8);
    halftone(g, 280, dir < 0 ? cy - 150 : cy, 520, 150, dir < 0 ? TEAL : COB, 28, dir * 0.4, (u, v) => 0.35);
    disc(g, 540, cy + (dir < 0 ? 6 : -6), 34, INK); disc(g, 540, cy + (dir < 0 ? 6 : -6), 15, YEL);
    // arrow pushing in
    const ay = 920 + dir * (gap + 178);
    line(g, 540, ay, 540, ay - dir * 42, RED, 12);
    g.fillStyle = RED; g.beginPath();
    g.moveTo(540, ay - dir * 70); g.lineTo(512, ay - dir * 34); g.lineTo(568, ay - dir * 34); g.closePath(); g.fill();
  }
  moth(g, 540, 920, 0.62, flapAt(t) * 0.35, seg(lt, 0.35, 0.8));
  chip(g, 'COULD NOT CLOSE', 540, 1236, seg(lt, 1.4, 1.75), INK, YEL, 32);
}
function cardLogbook(g, t, lt) {
  headline(g, 'THE LOGBOOK', 540, 540, 150, INK, seg(lt, 0.05, 0.5));
  const p = back(seg(lt, 0.4, 0.9));
  g.save(); g.translate(540, 940); g.rotate(-0.022); g.scale(p, p); g.translate(-540, -940);
  rrect(g, 170, 660, 740, 540, 10, CREAM2); outline(g, 170, 660, 740, 540, INK, 8);
  for (let i = 0; i < 6; i++) line(g, 215, 740 + i * 76, 865, 740 + i * 76, DOT, 4);
  line(g, 262, 660, 262, 1200, '#F3B8B8', 4);
  font(g, 'Archivo', 40); g.fillStyle = INK;
  g.fillText('1545  RELAY #70 PANEL F', 292, 728);
  g.fillText('(MOTH) IN RELAY', 292, 1128);
  moth(g, 540, 952, 0.56, 0.12, seg(lt, 0.7, 1.05));
  const tape = back(seg(lt, 1.05, 1.4));
  if (tape > 0) {
    g.save(); g.translate(540, 884); g.rotate(-0.06); g.scale(tape, 1);
    g.globalAlpha = 0.85; rect(g, -230, -28, 460, 56, YEL); g.globalAlpha = 1;
    outline(g, -230, -28, 460, 56, INK, 4); g.restore();
  }
  g.restore();
  chip(g, 'EXHIBIT · DRAWN', 540, 1238, seg(lt, 1.5, 1.85), TEAL, PAPER, 28);
}
function cardQuote(g, t, lt) {
  chip(g, 'WRITTEN BESIDE IT', 540, 478, seg(lt, 0.05, 0.4), INK, PAPER, 34);
  headline(g, 'FIRST ACTUAL', 540, 642, 132, INK, seg(lt, 0.25, 0.65));
  headline(g, 'CASE OF BUG', 540, 792, 132, TEAL, seg(lt, 0.55, 0.95));
  headline(g, 'BEING FOUND.', 540, 942, 132, INK, seg(lt, 0.85, 1.25));
  const uw = 760 * E(seg(lt, 1.35, 2.0));
  rect(g, 160, 992, uw, 18, YEL); outline(g, 160, 992, Math.max(uw, 1), 18, INK, 3);
  stamp(g, 'LOGGED', 760, 1120, seg(lt, 2.0, 2.12), 50, 0.12);
}
function cardHopper(g, t, lt) {
  headline(g, 'GRACE', 540, 548, 140, INK, seg(lt, 0.05, 0.5));
  headline(g, 'HOPPER', 540, 704, 140, TEAL, seg(lt, 0.25, 0.7));
  chip(g, 'WORKED WITH THE TEAM', 540, 768, seg(lt, 0.55, 0.9), INK, PAPER, 32);
  // speech bubble carrying the moth story to listeners (no likeness)
  const p = back(seg(lt, 0.9, 1.35));
  g.save(); g.translate(420, 985); g.scale(p, p); g.translate(-420, -985);
  rrect(g, 150, 860, 540, 250, 36, CREAM2); outline(g, 150, 860, 540, 250, INK, 8);
  g.fillStyle = CREAM2; g.beginPath(); g.moveTo(250, 1106); g.lineTo(210, 1180); g.lineTo(340, 1106); g.closePath(); g.fill();
  line(g, 250, 1106, 210, 1180, INK, 7); line(g, 210, 1180, 340, 1106, INK, 7);
  moth(g, 305, 985, 0.38, flapAt(t) * 0.5, 1);
  font(g, 'ArchivoBlack', 40); g.fillStyle = INK;
  g.fillText('THE MOTH', 448, 968); g.fillText('STORY', 448, 1024);
  g.restore();
  for (let i = 0; i < 3; i++) {
    const lp = seg(lt, 1.5 + i * 0.28, 1.85 + i * 0.28);
    if (lp > 0) {
      const x = 872, y = 888 + i * 112;
      line(g, 700, 985, x - 44, y, COB, 6);
      disc(g, x, y, 42 * back(lp), i === 1 ? YEL : DOT);
      g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 42 * back(lp), 0, 7); g.stroke();
      disc(g, x - 13, y - 6, 6, INK); disc(g, x + 13, y - 6, 6, INK);
    }
  }
  chip(g, 'SHE TOLD THE STORY', 540, 1236, seg(lt, 2.2, 2.55), RED, PAPER, 32);
}
function cardEdison(g, t, lt) {
  headline(g, '1878', 540, 590, 230, TEAL, seg(lt, 0.05, 0.55));
  chip(g, 'EDISON · “BUGS”', 540, 668, seg(lt, 0.4, 0.75), INK, YEL, 38);
  const tp = E(seg(lt, 0.9, 2.2));
  line(g, 150, 940, 150 + 780 * tp, 940, INK, 10);
  disc(g, 150, 940, 26, RED); disc(g, 930, 940, 26, TEAL);
  font(g, 'ArchivoBlack', 44); g.fillStyle = INK;
  g.fillText('1878', 92, 1030);
  if (tp > 0.85) g.fillText('1947', 862, 1030);
  chip(g, 'BUG = A FAULT', 300, 830, seg(lt, 1.1, 1.45), YEL, INK, 36);
  moth(g, 930, 830 + bob(t) * 6, 0.34, flapAt(t), seg(lt, 2.0, 2.4));
  stamp(g, 'THE WORD\nCAME FIRST', 540, 1150, seg(lt, 2.7, 2.82), 48, -0.1);
}
function cardQuestion(g, t, lt) {
  headline(g, 'WHAT WAS THE', 540, 560, 128, INK, seg(lt, 0.05, 0.5));
  headline(g, 'STRANGEST BUG', 540, 700, 128, RED, seg(lt, 0.25, 0.7));
  headline(g, 'YOU TRACKED DOWN?', 540, 840, 128, INK, seg(lt, 0.45, 0.9));
  moth(g, 470, 1055 + bob(t) * 7, 0.55, flapAt(t), seg(lt, 0.7, 1.1));
  const mp = back(seg(lt, 1.15, 1.55));
  if (mp > 0) {
    g.save(); g.translate(620, 1020); g.scale(mp, mp);
    g.strokeStyle = INK; g.lineWidth = 16; g.beginPath(); g.arc(0, 0, 118, 0, 7); g.stroke();
    line(g, 84, 84, 196, 196, INK, 26); g.restore();
  }
}
const DRAW = [cardHook, cardMark, cardRelay, cardTrapped, cardLogbook, cardQuote,
  cardHopper, cardEdison, cardQuestion, (g, t, lt) => cardHook(g, t, lt, true)];
function cardAtTime(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c) i = j; }); return i; }
function drawCard(g, t, idx) { paperBg(g, t, idx); DRAW[idx](g, t, t - CARDS[idx]); }
function dotWipe(g, p, col) {
  const step = 92;
  g.fillStyle = col; g.beginPath();
  for (let y = step / 2; y < H; y += step) for (let x = step / 2; x < W; x += step) {
    const delay = (x / W + y / H) / 2 * 0.45;
    const lp = clamp((p - delay) / 0.55);
    const r = E(lp) * step * 0.72; if (r < 1) continue;
    g.moveTo(x + r, y); g.arc(x, y, r, 0, 7);
  }
  g.fill();
}
function drawCue(g, t) {
  const cue = CUES.find(c => t >= c.t - 0.05 && t < c.end);
  rrect(g, 42, 1278, 1008, 156, 26, COB);
  rrect(g, 36, 1272, 1008, 156, 26, INK);
  if (!cue) return;
  const words = cue.text.split(' '), times = WORDS[cue.id] || words.map((_, i) => i * 0.3);
  font(g, 'Archivo', 42); g.font = '700 42px Archivo';
  const lines = []; let cur = [];
  for (const w of words) { if (tw(g, [...cur, w].join(' ')) > 920 && cur.length) { lines.push(cur); cur = [w]; } else cur.push(w); }
  if (cur.length) lines.push(cur);
  let idx = 0;
  lines.forEach((lineWords, li) => {
    let x = 84; const y = lines.length === 1 ? 1366 : 1338 + li * 56;
    for (const w of lineWords) {
      const p = snap(t, cue.t + (times[idx] ?? idx * 0.3) + 0.12, 0.12);
      if (p > 0) {
        g.save(); g.globalAlpha = p;
        g.fillStyle = w === cue.kw ? YEL : PAPER;
        g.fillText(w, x, y + (1 - p) * 14); g.restore();
      }
      x += tw(g, w + ' '); idx++;
    }
  });
}
export function renderFilm(g, t, opt = {}) {
  g.setTransform(1, 0, 0, 1, 0, 0); rect(g, 0, 0, W, H, PAPER); g.textBaseline = 'alphabetic';
  const idx = cardAtTime(t);
  const p = idx === 0 ? 1 : seg(t, CARDS[idx], CARDS[idx] + 0.44);
  if (p < 1 && idx > 0) {
    if (p < 0.5) { drawCard(g, t, idx - 1); dotWipe(g, p * 2, TEAL); }
    else { drawCard(g, t, idx); dotWipe(g, 1 - (p - 0.5) * 2, TEAL); }
  } else drawCard(g, t, idx);
  if (!opt.nosub) drawCue(g, t);
}
export function buildEvents() {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  CARDS.slice(1, 9).forEach(c => { add(c, 'slide', { g: 0.7 }); add(c + 0.44, 'hit', { g: 0.6 }); });
  add(HOME, 'slide', { g: 0.5 });
  add(0.97, 'stamp', { g: 1 });            // REAL MOTH
  for (let i = 0; i < 6; i++) add(2.9 + i * 0.42, 'relay', { g: 0.7, n: i });
  add(4.77, 'buzz', { g: 0.9 });           // malfunction (2.17+2.6)
  for (let i = 0; i < 5; i++) add(8.0 + i * 0.3, 'relay', { g: 0.6, n: i + 2 });
  add(8.35, 'ding', { g: 0.7 });           // relay 70 ring
  add(11.2, 'relay', { g: 0.9 }); add(12.1, 'relay', { g: 0.9 }); add(13.0, 'relay', { g: 0.9 });
  add(14.53, 'tape', { g: 1 });            // tape strip lands 13.48+1.05
  add(17.0, 'pencil', { g: 0.8 }); add(17.65, 'stamp', { g: 0.9 }); // LOGGED 15.65+2.0
  add(20.2, 'pop', { g: 0.7, n: 4 }); add(20.5, 'pop', { g: 0.6, n: 7 });
  add(24.67, 'stamp', { g: 1 });           // THE WORD CAME FIRST 21.97+2.7
  add(27.35, 'ding', { g: 0.6 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
