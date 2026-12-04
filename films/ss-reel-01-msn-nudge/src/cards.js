// Silicon Sagas warm sunlit tabletop card drawing helpers (Canvas 2D at 1000 px = 1 world unit).
import { hash } from '/core/lib.js';

export const COL = {
  paper: '#FAF7F2',
  dot: '#DDD5C8',
  card: '#FFFDF9',
  ink: '#162226',
  mute: '#5E7278',
  line: '#D7E0E2',
  faint: '#F1EDE6',
  accent: '#0D6E6E',
  sky: '#38BDF8',
  green: '#22C55E',
  amber: '#F59E0B',
  skype: '#0EA5E9',
  red: '#DC2626',
  chrome90: '#D4CFC7',
  chromeBlue: '#1B5E7A',
};

export const MONO = 'PM, monospace';
export const SANS = 'IS, sans-serif';

export function canvas(w, h, s = 2) {
  const c = document.createElement('canvas');
  c.width = w * s;
  c.height = h * s;
  const x = c.getContext('2d');
  x.scale(s, s);
  return [c, x];
}

export const rr = (c, x, y, w, h, r) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
};

export function txt(c, s, x, y, o = {}) {
  c.font = `${o.wt || 500} ${o.size || 20}px ${o.font || MONO}`;
  c.fillStyle = o.col || COL.ink;
  c.textAlign = o.align || 'left';
  c.textBaseline = o.baseline || 'middle';
  c.letterSpacing = (o.ls || 0) + 'px';
  c.fillText(s, x, y);
  c.letterSpacing = '0px';
  return c.measureText(s).width;
}

export function tag(c, s, x, y, size = 18, col = COL.accent, ink = COL.ink) {
  c.fillStyle = col;
  c.fillRect(x, y - size * 0.45, size * 0.9, size * 0.9);
  txt(c, s.toUpperCase(), x + size * 1.45, y + 1, { size, col: ink, wt: 600, ls: size * 0.16 });
}

export function grain(c, w, h, seed = 1, n = null, dark = 'rgba(22,34,38,.03)', light = 'rgba(255,253,249,.45)') {
  n = n || Math.round(w * h / 60);
  for (let i = 0; i < n; i++) {
    const x = hash(i * 1.37 + seed) * w;
    const y = hash(i * 2.11 + seed * 3.7) * h;
    const r = 0.6 + hash(i * 5.3 + seed) * 1.1;
    c.fillStyle = hash(i * 7.7 + seed) < 0.5 ? dark : light;
    c.fillRect(x, y, r, r);
  }
}

export function cardBase(c, w, h, label, sub, o = {}) {
  const bg = o.bg || COL.card;
  const ink = o.ink || COL.ink;
  const subCol = o.sub || COL.mute;
  c.clearRect(0, 0, w, h);
  c.fillStyle = bg;
  rr(c, 0, 0, w, h, 16);
  c.fill();
  c.save();
  rr(c, 0, 0, w, h, 16);
  c.clip();
  grain(c, w, h, w * 0.37 + h);
  c.restore();
  c.strokeStyle = o.rule || COL.line;
  c.lineWidth = 3;
  rr(c, 1.5, 1.5, w - 3, h - 3, 15);
  c.stroke();
  if (label) {
    tag(c, label, 26, 34, o.tagSize || 17, o.tagCol || COL.accent, ink);
    if (sub) txt(c, sub, 26, 64, { size: o.subSize || 20, wt: 700, font: SANS, col: subCol });
    c.fillStyle = o.rule || COL.line;
    c.fillRect(20, o.headH || 88, w - 40, 2);
  }
}

// Authentic crisp 2000s / late-90s desktop window chrome card
export function winChrome(c, w, h, title, o = {}) {
  const bg = o.bg || COL.card;
  const bar = o.bar || COL.accent;
  const barTop = o.barTop || bar;
  const barH = o.barH || 42;
  const r = o.radius || 14;
  c.clearRect(0, 0, w, h);
  c.fillStyle = bg;
  rr(c, 0, 0, w, h, r);
  c.fill();
  c.save();
  rr(c, 0, 0, w, h, r);
  c.clip();
  grain(c, w, h, w * 0.29 + h);
  // Title bar gradient
  const grad = c.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, barTop);
  grad.addColorStop(1, bar);
  c.fillStyle = grad;
  c.fillRect(0, 0, w, barH);
  // Subtle bottom highlight under title bar
  c.fillStyle = o.accentLine || COL.sky;
  c.fillRect(0, barH - 3, w, 3);
  c.restore();

  // Outer crisp window border
  c.strokeStyle = o.border || '#9CB0B4';
  c.lineWidth = 3;
  rr(c, 1.5, 1.5, w - 3, h - 3, r - 1);
  c.stroke();

  // Title text
  if (o.dotCol) {
    c.fillStyle = o.dotCol;
    c.beginPath();
    c.arc(22, barH / 2, 7, 0, Math.PI * 2);
    c.fill();
    txt(c, title, 38, barH / 2 + 1, { size: o.titleSize || 17, wt: 700, font: SANS, col: o.titleCol || '#FFFDF9' });
  } else {
    txt(c, title, 18, barH / 2 + 1, { size: o.titleSize || 17, wt: 700, font: SANS, col: o.titleCol || '#FFFDF9' });
  }

  // Minimize / Maximize / Close square buttons
  const bs = 22;
  const by = (barH - bs) / 2;
  const btns = ['_', '□', '×'];
  for (let i = 0; i < 3; i++) {
    const bx = w - 14 - (3 - i) * (bs + 6) + 6;
    c.fillStyle = i === 2 ? (o.closeBg || '#E25A53') : (o.btnBg || 'rgba(255,253,249,0.22)');
    rr(c, bx, by, bs, bs, 4);
    c.fill();
    c.strokeStyle = 'rgba(255,253,249,0.45)';
    c.lineWidth = 1.5;
    rr(c, bx, by, bs, bs, 4);
    c.stroke();
    txt(c, btns[i], bx + bs / 2, by + bs / 2 + (i === 0 ? -2 : 0), {
      size: i === 2 ? 16 : 14,
      wt: 700,
      font: MONO,
      col: o.btnInk || '#FFFDF9',
      align: 'center',
    });
  }
}

export function dotTile(px = 1024, n = 8, r = 6.2) {
  const [c, x] = canvas(px, px, 1);
  x.fillStyle = COL.paper;
  x.fillRect(0, 0, px, px);
  grain(x, px, px, 7, 24000, 'rgba(22,34,38,.02)', 'rgba(255,253,249,.26)');
  const st = px / n;
  x.fillStyle = COL.dot;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      x.beginPath();
      x.arc((i + 0.5) * st, (j + 0.5) * st, r, 0, Math.PI * 2);
      x.fill();
    }
  }
  return c;
}

export function tick(c, x, y, s, col, lw = 6) {
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(x - s * 0.45, y);
  c.lineTo(x - s * 0.12, y + s * 0.32);
  c.lineTo(x + s * 0.5, y - s * 0.38);
  c.stroke();
}

export function cross(c, x, y, s, col, lw = 6) {
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x - s / 2, y - s / 2);
  c.lineTo(x + s / 2, y + s / 2);
  c.moveTo(x + s / 2, y - s / 2);
  c.lineTo(x - s / 2, y + s / 2);
  c.stroke();
}
