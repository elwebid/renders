// The Segway — Silicon Sagas Reel 12. Isometric Infographic (fallback from
// transit-map: its engine is WebGL on a near-black table, not bright Canvas 2D).
// Pale ground, floating iso board with strata, three-tone blocks, route line,
// label pins, Isotype sales grid. All props code-drawn. 1080x1920.
import { clamp, lerp, seg, E, snap } from './ease.js';
import { Iso, tri, ring } from './engine.js';
export const W = 1080, H = 1920, DUR = 30;
const BG = '#EAF4EE', INK = '#21303A', PAPER = '#FFFDF4', CORAL = '#E4573D',
  TEAL = '#15917B', BLUE = '#3E7CB1', MUST = '#E9B44C', GREEN = '#6FA85C',
  GREY = '#B9C4BC', SKIN = '#C98B62';
const HOME = 28.60;
const CARDS = [0, 3.16, 6.55, 9.16, 11.37, 15.55, 18.59, 22.25, 26.38, HOME];
let WORDS = {}, LINES = [];
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 3.16, kw: 'walking.', text: 'Meant to replace walking. Almost nobody bought one.' },
  { id: 'v2', t: 3.16, end: 6.55, kw: 'Segway.', text: "Lean forward to go, back to stop. Dean Kamen's Segway." },
  { id: 'v3', t: 6.55, end: 9.16, kw: 'iBOT', text: 'It grew from his iBOT self-balancing wheelchair.' },
  { id: 'v4', t: 9.16, end: 11.37, kw: 'Ginger,', text: 'For months, it hid as Ginger, and IT.' },
  { id: 'v5', t: 11.37, end: 15.55, kw: '2001.', text: '3 December 2001. Bryant Park, New York.' },
  { id: 'v6', t: 15.55, end: 18.59, kw: '$5,000,', text: 'Price: about $5,000, for trips people could walk.' },
  { id: 'v7', t: 18.59, end: 22.25, kw: '6,000.', text: 'Hope: 100,000 sales. By 2003, 6,000.' },
  { id: 'v8', t: 22.25, end: 26.38, kw: '2020.', text: 'Production ended in 2020. E-scooters kept the balance idea.' },
  { id: 'v9', t: 26.38, end: HOME, kw: 'wild?', text: 'Where did you first see one in the wild?' },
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
function headline(g, s, x, y, size, col, p) {
  if (p <= 0) return; size = fitA(g, s, 950, size); font(g, 'Anton', size);
  const w = tw(g, s), dy = (1 - back(p)) * 42, sc = 0.84 + 0.16 * back(p);
  g.save(); g.translate(x, y); g.scale(sc, sc); g.translate(-w / 2, dy);
  g.fillStyle = TEAL; g.globalAlpha = 0.55; g.fillText(s, 7, 7);
  g.globalAlpha = 1; g.fillStyle = col; g.fillText(s, 0, 0); g.restore();
}
function chip(g, s, x, y, p, bg = INK, fg = PAPER, size = 34) {
  if (p <= 0) return; font(g, 'ArchivoBlack', size, '2px');
  const w = tw(g, s) + 48, h = size + 30;
  g.save(); g.translate(x, y); g.scale(back(p), back(p));
  rrect(g, -w / 2 + 6, -h / 2 + 7, w, h, 14, TEAL);
  rrect(g, -w / 2, -h / 2, w, h, 14, bg);
  g.fillStyle = fg; g.fillText(s, -tw(g, s) / 2, size * 0.36); g.restore();
}
function pin(g, x, y, tx, ty, s, p, col = INK, size = 36) {
  if (p <= 0) return;
  g.save(); g.globalAlpha = clamp(p * 2);
  line(g, x, y, tx, ty, INK, 3); line(g, tx, ty, tx + (tx < x ? -34 : 34), ty, INK, 3);
  disc(g, x, y, 9, PAPER); g.strokeStyle = INK; g.lineWidth = 3;
  g.beginPath(); g.arc(x, y, 9, 0, 7); g.stroke(); disc(g, x, y, 3.5, CORAL);
  font(g, 'ArchivoBlack', size, '1px');
  const w = tw(g, s), x0 = tx < x ? tx - 44 - w : tx + 44;
  g.lineJoin = 'round'; g.strokeStyle = 'rgba(234,244,238,.94)'; g.lineWidth = 9;
  g.strokeText(s, x0, ty + size * 0.36);
  g.fillStyle = col; g.fillText(s, x0, ty + size * 0.36); g.restore();
}
const cyc = (t, n) => Math.cos(2 * Math.PI * n * t / 30);
const syc = (t, n) => Math.sin(2 * Math.PI * n * t / 30);
function board(g, t, k) {
  const iso = new Iso(g, W, H); iso.cam = { x: 0, y: 0, z: 0.7, k };
  iso.box(-9, -9, -2.6, 18, 18, 0.8, tri('#C9A874'));
  iso.box(-9, -9, -1.8, 18, 18, 0.8, tri('#A8C3A0'));
  iso.box(-9, -9, -1.0, 18, 18, 1.0, tri('#FBF4E6'));
  const B = [[-8, -8, 3.4, 3, 4.6, BLUE], [-4.2, -8.4, 2.6, 2.6, 3.2, MUST],
    [4.6, -8.2, 3.2, 3, 5.2, TEAL], [0.4, -8.6, 2.4, 2.4, 2.6, CORAL],
    [-8.4, -3.8, 2.6, 2.8, 2.8, MUST], [6.2, -4.4, 2.4, 2.6, 3.4, BLUE]];
  for (const [x, y, w, d, h, c] of B) {
    iso.box(x, y, 0, w, d, h, tri(c), { decal: (I) => {
      for (let r = 0; r < Math.floor(h); r++) for (let cc = 0; cc < 2; cc++) {
        const p1 = I.L(x + w, y + 0.5 + cc * (d - 1), 0.6 + r * 0.95);
        rect(g, p1[0] - 7, p1[1] - 9, 14, 18, 'rgba(255,253,244,.85)');
      }
    }});
  }
  iso.flat([[-8.6, 2.5], [-2.5, 2.5], [-2.5, 8.6], [-8.6, 8.6]], 0.02, '#BFE0B4');
  iso.flat([[2.5, 3.5], [8.6, 3.5], [8.6, 8.6], [2.5, 8.6]], 0.02, '#D8E8CE');
  const rp = [[-8, 6.5, 0.06], [-3, 6.5, 0.06], [-3, 1.5, 0.06], [3, 1.5, 0.06], [3, 6.8, 0.06], [8, 6.8, 0.06]];
  iso.line3(rp, CORAL, 7, { dash: [16, 12], off: -t * 60, layer: 1, bias: -40 });
  const trees = [[-7, 4], [-5.4, 7.4], [-3.6, 4.6], [5.6, 5.2], [7.4, 7.6], [4.2, 7.8]];
  trees.forEach(([x, y], i) => {
    const sw = 0.12 * cyc(t, 14 + i);
    iso.cyl(x, y, 0, 0.16, 0.9, tri('#8A6A4A'));
    iso.sphere(x + sw, y, 1.95, 1.05, tri(i % 2 ? GREEN : TEAL));
  });
  iso.flush();
  return iso;
}
function wheel(g, x, y, r, spin, tyre = INK) {
  g.strokeStyle = tyre; g.lineWidth = r * 0.34; g.beginPath(); g.arc(x, y, r * 0.82, 0, 7); g.stroke();
  for (let i = 0; i < 6; i++) {
    const a = spin + i * Math.PI / 3;
    line(g, x, y, x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66, GREY, r * 0.09);
  }
  disc(g, x, y, r * 0.2, CORAL); disc(g, x, y, r * 0.09, PAPER);
}
function segway(g, x, y, s, lean, spin, o = {}) {
  const body = o.body || CORAL, pants = o.pants || INK, skin = o.skin || SKIN;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(33,48,58,.16)';
  g.beginPath(); g.ellipse(10, 6, 150, 20, 0, 0, 7); g.fill();
  wheel(g, 52, -66, 66, spin, o.tyre || '#3A4A54');
  g.save(); g.translate(0, -118); g.rotate(lean); g.translate(0, 118);
  line(g, 40, -118, 84, -360, INK, 17);
  line(g, 84, -360, 128, -360, INK, 15);
  disc(g, 84, -360, 14, CORAL);
  line(g, -52, -140, -26, -272, pants, 34);
  line(g, 38, -140, 20, -272, pants, 34);
  line(g, -26, -272, -4, -424, body, 62);
  line(g, 4, -400, 92, -362, body, 27);
  disc(g, 96, -362, 15, skin);
  disc(g, 2, -484, 42, skin);
  g.fillStyle = TEAL; g.beginPath(); g.arc(2, -492, 44, Math.PI, 0); g.fill();
  rect(g, 2, -500, 62, 13, TEAL);
  g.restore();
  wheel(g, -14, -72, 72, spin, o.tyre || INK);
  rrect(g, -118, -142, 236, 30, 14, INK);
  rrect(g, -118, -142, 236, 13, 7, TEAL);
  disc(g, -14, -72, 15, INK);
  g.restore();
}
function walker(g, x, y, s, ph, col = BLUE) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const sw = Math.sin(ph) * 42;
  line(g, 0, -190, sw, 0, INK, 30); line(g, 0, -190, -sw, 0, INK, 30);
  line(g, 0, -190, 8, -330, col, 54);
  line(g, 6, -310, -sw * 0.8, -205, col, 24); line(g, 6, -310, sw * 0.8, -205, col, 24);
  disc(g, 12, -388, 40, SKIN);
  g.fillStyle = MUST; g.beginPath(); g.arc(12, -396, 42, Math.PI, 0); g.fill();
  g.restore();
}
function bg(g, t, idx) {
  rect(g, 0, 0, W, H, BG);
  g.fillStyle = 'rgba(21,145,123,.20)';
  for (let r = 0; r < 24; r++) for (let c = 0; c < 14; c++) {
    const x = 40 + c * 80 + (r % 2) * 40, y = 40 + r * 80;
    g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
  }
  chip(g, 'SEGWAY · 2001', 196, 356, 1, INK, PAPER, 25);
  chip(g, `${(idx >= 9 ? 0 : idx) + 1} / 9`, 972, 356, 1, TEAL, PAPER, 25);
}
function cardHook(g, t, lt, home) {
  const bp = home ? 1 - 0.45 * E(seg(lt, 0.15, 1.15)) : 0.55 + 0.45 * E(seg(lt, 0, 0.8));
  headline(g, 'REPLACE', 540, 500, 150, INK, bp);
  headline(g, 'WALKING?', 540, 648, 150, CORAL, clamp(bp * 1.15 - 0.08));
  board(g, t, 25 + 3 * bp);
  const x = 520 + 46 * syc(t, 14), lean = 0.10 + 0.05 * cyc(t, 14);
  segway(g, x, 1160 + 5 * cyc(t, 14), 0.92, lean, 2 * Math.PI * 14 * t / 30);
  walker(g, 196, 1166, 0.62, 2 * Math.PI * 14 * t / 30);
  const tagP = home ? 1 - seg(lt, 0.05, 0.45) : seg(lt, 0.85, 1.05);
  if (tagP > 0) chip(g, 'ALMOST NOBODY BOUGHT ONE', 540, 1212, tagP, CORAL, PAPER, 32);
}
function cardLean(g, t, lt) {
  headline(g, 'LEAN TO GO', 540, 520, 140, INK, seg(lt, 0.05, 0.5));
  board(g, t, 27 + 3 * E(seg(lt, 0.4, 2.4)));
  const rock = Math.sin(lt * 2.4) * 0.16;
  segway(g, 540, 1170, 1.02, rock, lt * 2.2);
  pin(g, 480, 1072, 420, 850, 'TWO WHEELS', seg(lt, 0.7, 1.1));
  pin(g, 620, 740, 720, 660, 'LEAN = GO', seg(lt, 1.3, 1.7), CORAL);
  chip(g, 'LEAN BACK = STOP', 540, 1212, seg(lt, 2.0, 2.35), INK, MUST, 34);
}
function cardIbot(g, t, lt) {
  headline(g, 'FROM A', 540, 500, 132, INK, seg(lt, 0.05, 0.5));
  headline(g, 'WHEELCHAIR', 540, 640, 132, TEAL, seg(lt, 0.25, 0.7));
  board(g, t, 26 + 3 * E(seg(lt, 0.4, 2.2)));
  const x = 430, y = 1170, s = 0.95, bal = Math.sin(lt * 2.0) * 0.05;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(33,48,58,.16)'; g.beginPath(); g.ellipse(10, 6, 150, 20, 0, 0, 7); g.fill();
  wheel(g, 52, -92, 92, lt * 1.4, '#3A4A54');
  g.save(); g.translate(0, -160); g.rotate(bal); g.translate(0, 160);
  rrect(g, -118, -360, 40, 220, 16, BLUE);
  rrect(g, -118, -215, 220, 36, 14, INK);
  line(g, -90, -300, 40, -300, BLUE, 16);
  line(g, 60, -190, 118, -190, INK, 30);
  line(g, 118, -190, 118, -60, INK, 28);
  line(g, -30, -205, -16, -392, MUST, 60);
  line(g, -12, -362, 78, -268, MUST, 26);
  disc(g, 82, -264, 15, SKIN);
  disc(g, -8, -452, 42, SKIN);
  g.fillStyle = CORAL; g.beginPath(); g.arc(-8, -460, 44, Math.PI, 0); g.fill();
  g.restore();
  wheel(g, 0, -100, 100, lt * 1.4, INK);
  g.restore();
  const ap = E(seg(lt, 1.1, 1.7));
  if (ap > 0) {
    line(g, 640, 920, 640 + 130 * ap, 920, CORAL, 13);
    g.fillStyle = CORAL; g.beginPath();
    g.moveTo(640 + 130 * ap + 34, 920); g.lineTo(640 + 130 * ap, 894);
    g.lineTo(640 + 130 * ap, 946); g.closePath(); g.fill();
  }
  segway(g, 872, 1170, 0.58, 0.08, lt * 3, {});
  chip(g, 'iBOT · SELF-BALANCING', 540, 1212, seg(lt, 1.5, 1.85), INK, PAPER, 34);
}
function cardSecret(g, t, lt) {
  headline(g, 'CODENAME', 540, 520, 140, INK, seg(lt, 0.05, 0.5));
  board(g, t, 26 + 3 * E(seg(lt, 0.4, 2.0)));
  const p = back(seg(lt, 0.4, 0.9));
  g.save(); g.translate(540, 1170); g.scale(p, p);
  g.fillStyle = 'rgba(33,48,58,.16)'; g.beginPath(); g.ellipse(0, 8, 260, 26, 0, 0, 7); g.fill();
  g.beginPath();
  g.moveTo(-250, 0); g.quadraticCurveTo(-238, -300, -120, -380);
  g.quadraticCurveTo(-40, -560, 60, -520); g.quadraticCurveTo(150, -470, 168, -300);
  g.quadraticCurveTo(230, -160, 250, 0); g.closePath();
  g.fillStyle = PAPER; g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke();
  g.save(); g.clip();
  g.fillStyle = 'rgba(62,124,177,.18)';
  g.beginPath(); g.moveTo(40, -540); g.quadraticCurveTo(150, -470, 168, -300);
  g.quadraticCurveTo(230, -160, 250, 0); g.lineTo(90, 0);
  g.quadraticCurveTo(110, -300, 40, -540); g.fill();
  g.restore();
  g.strokeStyle = 'rgba(33,48,58,.35)'; g.lineWidth = 5;
  for (const fx of [-150, -60, 130]) { g.beginPath(); g.moveTo(fx, -330); g.quadraticCurveTo(fx - 18, -160, fx - 30, -6); g.stroke(); }
  line(g, -250, -4, 250, -4, INK, 8);
  font(g, 'Anton', 190); g.fillStyle = CORAL;
  g.fillText('?', -52, -190);
  g.restore();
  const swing = Math.sin(lt * 2.6) * 0.08;
  for (const [s, x, col] of [['GINGER', 250, CORAL], ['IT', 840, TEAL]]) {
    g.save(); g.translate(x, 760); g.rotate(swing);
    line(g, 0, 0, 0, 54, INK, 4);
    chip(g, s, 0, 96, seg(lt, 0.9, 1.3), col, PAPER, 40);
    g.restore();
  }
  chip(g, 'MONTHS OF SECRECY', 540, 1212, seg(lt, 1.5, 1.85), INK, MUST, 34);
}
function cardLaunch(g, t, lt) {
  headline(g, '3 DEC 2001', 540, 520, 150, INK, seg(lt, 0.05, 0.5));
  board(g, t, 25 + 4 * E(seg(lt, 0.4, 2.6)));
  const iso = new Iso(g, W, H); iso.cam = { x: 0, y: 0, z: 0.7, k: 29 };
  iso.box(-3.4, 2.2, 0, 6.8, 3.4, 0.55, tri(MUST)); iso.flush();
  const rp = back(seg(lt, 0.7, 1.2));
  segway(g, 560, 1130, 0.9 * rp, 0.07, lt * 2.6);
  for (let i = 0; i < 7; i++) {
    const x = 170 + i * 122, bob = Math.abs(Math.sin(lt * 5 + i)) * 14 * seg(lt, 1.2, 1.6);
    disc(g, x, 1218 - bob, 26, [CORAL, TEAL, BLUE, MUST][i % 4]);
    disc(g, x, 1182 - bob, 15, SKIN);
  }
  chip(g, 'BRYANT PARK · NEW YORK', 540, 668, seg(lt, 0.45, 0.8), TEAL, PAPER, 34);
  pin(g, 660, 840, 760, 770, 'UNVEILED', seg(lt, 1.5, 1.9), CORAL);
}
function cardPrice(g, t, lt) {
  headline(g, 'ABOUT', 540, 500, 120, INK, seg(lt, 0.05, 0.5));
  headline(g, '$5,000', 540, 648, 180, CORAL, seg(lt, 0.25, 0.7));
  board(g, t, 26 + 3 * E(seg(lt, 0.4, 2.2)));
  segway(g, 400, 1170, 0.92, 0.05, lt * 1.2);
  const p = back(seg(lt, 0.8, 1.25)), sw = Math.sin(lt * 2.8) * 0.07;
  g.save(); g.translate(520, 830); g.rotate(sw); g.scale(p, p);
  line(g, 0, 0, 60, 70, INK, 4);
  g.save(); g.translate(60, 70); g.rotate(0.32);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(300, 0); g.lineTo(360, 80);
  g.lineTo(300, 160); g.lineTo(0, 160); g.closePath();
  g.fillStyle = MUST; g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke();
  disc(g, 42, 80, 17, PAPER); g.strokeStyle = INK; g.lineWidth = 5;
  g.beginPath(); g.arc(42, 80, 17, 0, 7); g.stroke();
  font(g, 'Anton', 86); g.fillStyle = INK; g.fillText('$5,000', 84, 112);
  g.restore(); g.restore();
  walker(g, 950, 1170, 0.62, lt * 7, TEAL);
  chip(g, 'WALKABLE', 868, 1212, seg(lt, 1.6, 1.95), TEAL, PAPER, 30);
  chip(g, 'CITIES RESTRICTED IT', 400, 1212, seg(lt, 2.1, 2.45), INK, PAPER, 32);
}
function miniSeg(g, x, y, s, lit, pop) {
  g.save(); g.translate(x, y); g.scale(s * pop, s * pop);
  const c = lit ? CORAL : '#A9BDB0', ink = lit ? INK : '#7E968A';
  g.strokeStyle = ink; g.lineWidth = 9;
  g.beginPath(); g.arc(0, 16, 20, 0, 7); g.stroke();
  line(g, -30, -8, 30, -8, ink, 10);
  line(g, 16, -8, 28, -42, ink, 8);
  line(g, -4, -8, 2, -38, c, 17);
  disc(g, 4, -54, 12, lit ? SKIN : '#A9BDB0');
  g.restore();
}
function cardSales(g, t, lt) {
  headline(g, '100,000 HOPED', 540, 512, 128, INK, seg(lt, 0.05, 0.5));
  const litP = seg(lt, 1.7, 2.5);
  for (let i = 0; i < 100; i++) {
    const c = i % 10, r = (i / 10) | 0;
    const x = 132 + c * 92, y = 652 + r * 56;
    const pop = back(seg(lt, 0.35 + i * 0.011, 0.6 + i * 0.011));
    const lit = i < 6 && litP > i / 6;
    miniSeg(g, x, y, 0.58, lit, Math.max(pop, 0.001));
  }
  if (litP > 0.4) { g.save(); g.strokeStyle = CORAL; g.lineWidth = 5; g.setLineDash([14, 10]);
    g.beginPath(); g.ellipse(132 + 2.5 * 92, 640, 292, 62, 0, 0, 7); g.stroke(); g.restore(); }
  chip(g, 'EACH ICON = 1,000', 300, 1212, seg(lt, 0.9, 1.25), INK, PAPER, 30);
  chip(g, '6,000 BY 2003', 800, 1212, seg(lt, 2.4, 2.75), CORAL, PAPER, 34);
}
function cardEnd(g, t, lt) {
  headline(g, 'ENDED 2020', 540, 520, 140, INK, seg(lt, 0.05, 0.5));
  board(g, t, 26 + 3 * E(seg(lt, 0.4, 2.4)));
  segway(g, 270, 1160, 0.74, 0, 0, { body: GREY, pants: '#8FA398', skin: '#D8CFC2', tyre: '#8FA398' });
  chip(g, 'SEGWAY PT', 240, 1212, seg(lt, 0.7, 1.05), INK, PAPER, 30);
  const x = 720 + 24 * Math.sin(lt * 1.8), y = 1170;
  g.save(); g.translate(x, y);
  g.fillStyle = 'rgba(33,48,58,.16)'; g.beginPath(); g.ellipse(0, 6, 170, 20, 0, 0, 7); g.fill();
  wheel(g, -120, -42, 42, lt * 6); wheel(g, 130, -42, 42, lt * 6);
  rrect(g, -130, -74, 270, 22, 11, INK);
  line(g, 118, -66, 92, -330, INK, 16); line(g, 58, -330, 128, -330, INK, 14);
  line(g, -60, -74, -30, -250, INK, 32); line(g, 40, -74, -6, -250, INK, 32);
  line(g, -18, -250, 2, -420, TEAL, 58);
  line(g, 0, -398, 92, -332, TEAL, 25);
  disc(g, 8, -482, 40, SKIN);
  g.fillStyle = CORAL; g.beginPath(); g.arc(8, -490, 42, Math.PI, 0); g.fill();
  g.restore();
  const hx = 560, hy = 1246 + 4 * Math.sin(lt * 3);
  rrect(g, hx - 110, hy - 34, 220, 30, 15, CORAL);
  disc(g, hx - 104, hy - 18, 26, INK); disc(g, hx + 104, hy - 18, 26, INK);
  line(g, hx - 44, hy - 34, hx - 30, hy - 150, INK, 26);
  line(g, hx + 44, hy - 34, hx + 30, hy - 150, INK, 26);
  line(g, hx, hy - 150, hx, hy - 262, BLUE, 52);
  disc(g, hx, hy - 318, 36, SKIN);
  chip(g, 'BALANCE LIVES ON', 540, 662, seg(lt, 1.6, 1.95), TEAL, PAPER, 34);
}
function cardQuestion(g, t, lt) {
  headline(g, 'WHERE DID YOU', 540, 500, 124, INK, seg(lt, 0.05, 0.5));
  headline(g, 'FIRST SEE ONE?', 540, 640, 124, CORAL, seg(lt, 0.25, 0.7));
  board(g, t, 26 + 3 * E(seg(lt, 0.4, 2.0)));
  const x = 540 + 60 * Math.sin(lt * 1.6);
  segway(g, x, 1166, 0.94, 0.09, lt * 4);
  ring(g, x, 930, 248, seg(lt, 0.8, 1.3), lt, null, { color: TEAL, lw: 4 });
  chip(g, 'IN THE WILD', 270, 712, seg(lt, 0.9, 1.25), TEAL, PAPER, 32);
  walker(g, 190, 1170, 0.6, lt * 6, MUST);
  walker(g, 910, 1170, 0.6, lt * 6 + 2, BLUE);
}
const DRAW = [cardHook, cardLean, cardIbot, cardSecret, cardLaunch, cardPrice,
  cardSales, cardEnd, cardQuestion, (g, t, lt) => cardHook(g, t, lt, true)];
function cardAtTime(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c) i = j; }); return i; }
function drawCard(g, t, idx) { bg(g, t, idx); DRAW[idx](g, t, t - CARDS[idx]); }
function drawCue(g, t) {
  const cue = CUES.find(c => t >= c.t - 0.05 && t < c.end);
  rrect(g, 42, 1278, 1008, 156, 26, TEAL);
  rrect(g, 36, 1272, 1008, 156, 26, INK);
  if (!cue) return;
  const words = cue.text.split(' '), times = WORDS[cue.id] || words.map((_, i) => i * 0.3);
  g.font = '700 42px Archivo'; try { g.letterSpacing = '0px'; } catch (e) {}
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
        g.fillStyle = w === cue.kw ? MUST : PAPER;
        g.fillText(w, x, y + (1 - p) * 14); g.restore();
      }
      x += tw(g, w + ' '); idx++;
    }
  });
}
export function renderFilm(g, t, opt = {}) {
  g.setTransform(1, 0, 0, 1, 0, 0); rect(g, 0, 0, W, H, BG); g.textBaseline = 'alphabetic';
  const idx = cardAtTime(t);
  const p = idx === 0 ? 1 : seg(t, CARDS[idx], CARDS[idx] + 0.44);
  if (p < 1 && idx > 0) {
    drawCard(g, t, idx - 1);
    const edge = -260 + p * (W + 620);
    g.save(); g.beginPath();
    g.moveTo(-80, 0); g.lineTo(edge - 180, 0); g.lineTo(edge + 180, H); g.lineTo(-80, H);
    g.closePath(); g.clip(); drawCard(g, t, idx); g.restore();
    line(g, edge - 180, 0, edge + 180, H, CORAL, 14);
  } else drawCard(g, t, idx);
  if (!opt.nosub) drawCue(g, t);
}
export function buildEvents() {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  CARDS.slice(1, 9).forEach(c => { add(c, 'slide', { g: 0.7 }); add(c + 0.44, 'hit', { g: 0.6 }); });
  add(HOME, 'slide', { g: 0.5 });
  add(0.95, 'chime', { g: 1 });
  add(3.86, 'pop', { g: 0.7, n: 4 });
  add(4.46, 'ding', { g: 0.7 });
  add(7.65, 'pop', { g: 0.7, n: 7 });
  add(10.06, 'pop', { g: 0.8, n: 2 });
  add(12.07, 'chime', { g: 1 });
  for (let i = 0; i < 5; i++) add(12.6 + i * 0.18, 'pop', { g: 0.45, n: i + 3 });
  add(16.35, 'coin', { g: 1 });
  add(17.15, 'ding', { g: 0.6 });
  for (let i = 0; i < 8; i++) add(19.0 + i * 0.14, 'tick', { g: 0.55, n: i });
  add(20.35, 'thud', { g: 1 });
  add(22.95, 'pop', { g: 0.6, n: 0 });
  add(23.85, 'chime', { g: 0.8 });
  add(27.18, 'ding', { g: 0.7 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
