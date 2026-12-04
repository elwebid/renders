// Silicon Sagas warm sunlit tabletop card drawing helpers — Yahoo Messenger palette (#FAF7F2 cream, #6001D2 plum, #F59E0B yellow smiley).
import { hash } from '/core/lib.js';

export const COL = {
  paper: '#FAF7F2',
  dot: '#DDD4C8',
  card: '#FFFDF9',
  ink: '#1B1528',
  mute: '#635B73',
  line: '#DFD8E8',
  faint: '#F4F0F8',
  accent: '#6001D2',
  plumDark: '#440196',
  plumSoft: '#EDE9FE',
  smiley: '#F59E0B',
  gold: '#FCD34D',
  goldSoft: '#FEF3C7',
  red: '#DC2626',
  green: '#16A34A',
  slate: '#191C28',
  slateCard: '#232738',
  slateInk: '#F8FAFC',
  slateMute: '#94A3B8',
  pastels: ['#EDE9FE', '#FEF3C7', '#DCFCE7', '#FFEDD5', '#E0F2FE'],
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

export function grain(c, w, h, seed = 1, n = null, dark = 'rgba(27,21,40,.03)', light = 'rgba(255,253,249,.45)') {
  n = n || Math.round((w * h) / 60);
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
  rr(c, 0, 0, w, h, o.radius || 16);
  c.fill();
  c.save();
  rr(c, 0, 0, w, h, o.radius || 16);
  c.clip();
  grain(c, w, h, w * 0.37 + h, null, o.dark ? 'rgba(0,0,0,.08)' : undefined, o.dark ? 'rgba(255,255,255,.04)' : undefined);
  c.restore();
  c.strokeStyle = o.rule || COL.line;
  c.lineWidth = 3;
  rr(c, 1.5, 1.5, w - 3, h - 3, (o.radius || 16) - 1);
  c.stroke();
  if (label) {
    tag(c, label, 26, 34, o.tagSize || 17, o.tagCol || COL.accent, ink);
    if (sub) txt(c, sub, 26, 64, { size: o.subSize || 20, wt: 700, font: SANS, col: subCol });
    c.fillStyle = o.rule || COL.line;
    c.fillRect(20, o.headH || 88, w - 40, 2);
  }
}

// Early-2000s Yahoo Messenger desktop window chrome (plum title bar + classic yellow smiley accent line)
export function winChrome(c, w, h, title, o = {}) {
  const bg = o.bg || COL.card;
  const bar = o.bar || COL.accent;
  const barTop = o.barTop || COL.plumDark;
  const barH = o.barH || 42;
  const r = o.radius || 14;
  c.clearRect(0, 0, w, h);
  c.fillStyle = bg;
  rr(c, 0, 0, w, h, r);
  c.fill();
  c.save();
  rr(c, 0, 0, w, h, r);
  c.clip();
  grain(c, w, h, w * 0.29 + h, null, o.dark ? 'rgba(0,0,0,.08)' : undefined, o.dark ? 'rgba(255,255,255,.03)' : undefined);

  const grad = c.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, bar);
  grad.addColorStop(1, barTop);
  c.fillStyle = grad;
  c.fillRect(0, 0, w, barH);

  // Classic yellow smiley trim line under title bar
  c.fillStyle = o.accentLine || COL.smiley;
  c.fillRect(0, barH - 3, w, 3);
  c.restore();

  c.strokeStyle = o.border || '#B8A8CF';
  c.lineWidth = 3;
  rr(c, 1.5, 1.5, w - 3, h - 3, r - 1);
  c.stroke();

  if (o.smileyDot !== false) {
    drawSmiley(c, 22, barH / 2 - 1, 10, { online: o.online !== false });
    txt(c, title, 40, barH / 2, { size: o.titleSize || 16, wt: 700, font: SANS, col: o.titleCol || '#FFFDF9' });
  } else {
    txt(c, title, 18, barH / 2, { size: o.titleSize || 16, wt: 700, font: SANS, col: o.titleCol || '#FFFDF9' });
  }

  // Minimize / Maximize / Close square buttons
  const bs = 21;
  const by = (barH - bs) / 2 - 1;
  const btns = ['_', '□', '×'];
  for (let i = 0; i < 3; i++) {
    const bx = w - 12 - (3 - i) * (bs + 5) + 5;
    c.fillStyle = i === 2 ? (o.closeBg || '#E25A53') : (o.btnBg || 'rgba(255,253,249,0.22)');
    rr(c, bx, by, bs, bs, 4);
    c.fill();
    c.strokeStyle = 'rgba(255,253,249,0.45)';
    c.lineWidth = 1.4;
    rr(c, bx, by, bs, bs, 4);
    c.stroke();
    txt(c, btns[i], bx + bs / 2, by + bs / 2 + (i === 0 ? -2 : 0), {
      size: i === 2 ? 15 : 13,
      wt: 700,
      font: MONO,
      col: o.btnInk || '#FFFDF9',
      align: 'center',
    });
  }
}

// ── Crisp vector icons (no emojis, always sharp in Instrument Sans / IBM Plex Mono) ──
export function drawSmiley(c, x, y, r, o = {}) {
  const online = o.online !== false;
  c.save();
  const grad = c.createRadialGradient(x - r * 0.28, y - r * 0.28, r * 0.1, x, y, r);
  if (online) {
    grad.addColorStop(0, '#FDE68A');
    grad.addColorStop(0.55, '#F59E0B');
    grad.addColorStop(1, '#D97706');
  } else {
    grad.addColorStop(0, '#E2DCE9');
    grad.addColorStop(1, '#9CA3AF');
  }
  c.fillStyle = grad;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = online ? '#92400E' : '#6B7280';
  c.lineWidth = Math.max(1.4, r * 0.12);
  c.stroke();

  // Eyes
  c.fillStyle = '#1B1528';
  if (o.mood === 'sleep') {
    c.strokeStyle = '#4B5563';
    c.lineWidth = Math.max(1.4, r * 0.13);
    c.beginPath();
    c.arc(x - r * 0.34, y - r * 0.12, r * 0.16, 0.1, Math.PI - 0.1);
    c.stroke();
    c.beginPath();
    c.arc(x + r * 0.34, y - r * 0.12, r * 0.16, 0.1, Math.PI - 0.1);
    c.stroke();
  } else {
    c.beginPath();
    c.arc(x - r * 0.34, y - r * 0.20, r * 0.13, 0, Math.PI * 2);
    c.arc(x + r * 0.34, y - r * 0.20, r * 0.13, 0, Math.PI * 2);
    c.fill();
  }

  // Mouth
  c.strokeStyle = online ? '#1B1528' : '#4B5563';
  c.lineWidth = Math.max(1.5, r * 0.14);
  c.lineCap = 'round';
  c.beginPath();
  if (o.mood === 'sleep') {
    c.moveTo(x - r * 0.24, y + r * 0.34);
    c.lineTo(x + r * 0.24, y + r * 0.34);
  } else {
    c.arc(x, y + r * 0.05, r * 0.48, 0.2 * Math.PI, 0.8 * Math.PI);
  }
  c.stroke();
  c.restore();
}

export function drawMusicNote(c, x, y, s, col) {
  c.save();
  c.fillStyle = col;
  c.strokeStyle = col;
  c.lineWidth = Math.max(2, s * 0.12);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.ellipse(x - s * 0.25, y + s * 0.28, s * 0.18, s * 0.13, -0.35, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.ellipse(x + s * 0.22, y + s * 0.18, s * 0.18, s * 0.13, -0.35, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(x - s * 0.10, y + s * 0.25);
  c.lineTo(x - s * 0.10, y - s * 0.32);
  c.lineTo(x + s * 0.37, y - s * 0.42);
  c.lineTo(x + s * 0.37, y + s * 0.15);
  c.stroke();
  c.restore();
}

export function drawClockIcon(c, x, y, s, col) {
  c.save();
  c.strokeStyle = col;
  c.lineWidth = Math.max(2, s * 0.13);
  c.lineCap = 'round';
  c.beginPath();
  c.arc(x, y, s * 0.44, 0, Math.PI * 2);
  c.stroke();
  c.beginPath();
  c.moveTo(x, y - s * 0.26);
  c.lineTo(x, y);
  c.lineTo(x + s * 0.22, y + s * 0.12);
  c.stroke();
  c.restore();
}

export function drawGhostEye(c, x, y, s, col) {
  c.save();
  c.strokeStyle = col;
  c.fillStyle = col;
  c.lineWidth = Math.max(2, s * 0.12);
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x - s * 0.48, y);
  c.quadraticCurveTo(x, y - s * 0.38, x + s * 0.48, y);
  c.quadraticCurveTo(x, y + s * 0.38, x - s * 0.48, y);
  c.stroke();
  c.beginPath();
  c.arc(x, y, s * 0.13, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(x - s * 0.38, y + s * 0.32);
  c.lineTo(x + s * 0.38, y - s * 0.32);
  c.stroke();
  c.restore();
}

export function drawBuzzBolt(c, x, y, s, col) {
  c.save();
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(x + s * 0.14, y - s * 0.52);
  c.lineTo(x - s * 0.34, y + s * 0.06);
  c.lineTo(x + s * 0.02, y + s * 0.06);
  c.lineTo(x - s * 0.14, y + s * 0.54);
  c.lineTo(x + s * 0.36, y - s * 0.06);
  c.lineTo(x - s * 0.01, y - s * 0.06);
  c.closePath();
  c.fill();
  c.restore();
}

export function drawOilDrop(c, x, y, s, col) {
  c.save();
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(x, y - s * 0.48);
  c.bezierCurveTo(x + s * 0.38, y - s * 0.02, x + s * 0.38, y + s * 0.42, x, y + s * 0.46);
  c.bezierCurveTo(x - s * 0.38, y + s * 0.42, x - s * 0.38, y - s * 0.02, x, y - s * 0.48);
  c.fill();
  c.restore();
}

export function dotTile(px = 1024, n = 8, r = 6.2) {
  const [c, x] = canvas(px, px, 1);
  x.fillStyle = COL.paper;
  x.fillRect(0, 0, px, px);
  grain(x, px, px, 7, 24000, 'rgba(27,21,40,.02)', 'rgba(255,253,249,.26)');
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
