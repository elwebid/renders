// Silicon Sagas Reel 01 — The Nudge That Shook a Generation (1996-2013)
// Native 9:16 (1080x1920) 30fps Tabletop App Flythrough in warm sunlit cream, 2000s chrome, Messenger teal (#0D6E6E), and sky-blue (#38BDF8).
import * as THREE from 'three';
import { card, pill, rbox } from './world.js';
import { makeMonster } from './voxel.js';
import * as K from './cards.js';
import { clamp, lerp, seg, ss, eo, ei, eio, back, hash, V, arc, pop, beatBounce, squash } from './anim.js';
import { VO, DUR as VDUR, BEATS } from './vo.js';

export const DUR = VDUR;
export { VO, BEATS };

const C = K.COL;
const TOP = 0.006;
const YAX = V(0, 1, 0);

// Beat timestamps synced to Brian's Whisper-aligned speech (with explicit overrides for readcheck/visual choreography)
export const T = {
  click: BEATS.hookClick,          // 0.03s Frame-1 Nudge click
  nudgeShake1: 0.03,
  nudgeShake2: 1.32,               // secondary shudder during "entire screen shook"
  originStart: BEATS.originStart,  // ~2.91s
  stamp1999: 6.45,                 // stamps cleanly as camera settles onto msnCard
  hotmailFly: BEATS.hotmailFly,    // ~8.59s
  hotmailDock: BEATS.hotmailDock,  // ~9.34s
  dotsStart: BEATS.dotsStart,      // ~9.80s (7 dots every 0.22s)
  buddyPop: BEATS.buddyPop,        // ~10.60s
  nudgeEra: 12.40,
  badge2004: 12.90,
  dblBuzz1: 14.45,
  dblBuzz2: 14.90,
  statusFlip: 15.10,               // gives "Online" ~2.3s & "Appear Offline" ~2.9s
  scaleStart: 17.55,
  counter0: 17.75,
  counter1: 19.45,                 // freezes cleanly on "330M+ / MONTH (2009)" for 3.1s hold
  skypeDrop: 21.65,
  skypeSlam: 21.95,                // crisp slam onto desk after 0.50s ellipsis pause
  skypeOut: 24.55,
  signedOut: 23.30,
  signedOutTone: BEATS.signedOutTone,
  loopStart: BEATS.loopStart,      // ~25.67s
};

export const MAT = [3.12, 3.12];

export const CARDS = {
  chatMain: { c: V(0.00, 0, 1.08), w: 0.38, h: 0.42, yaw: 0.02 },
  icqCard:  { c: V(-0.78, 0, 0.16), w: 0.33, h: 0.38, yaw: 0.09 },
  aimCard:  { c: V(-0.46, 0.0065, -0.02), w: 0.33, h: 0.38, yaw: -0.06 },
  msnCard:  { c: V(0.16, 0, -0.14), w: 0.42, h: 0.52, yaw: -0.03 },
  hotmail:  { c: V(0.54, 0, -0.22), w: 0.22, h: 0.24, yaw: 0.07 },
  nudgeCard:{ c: V(0.28, 0, -0.82), w: 0.38, h: 0.48, yaw: 0.03 },
  scaleCard:{ c: V(-0.22, 0, -0.90), w: 0.42, h: 0.50, yaw: -0.02 },
  skypeCard:{ c: V(-0.20, 0.007, -0.74), w: 0.36, h: 0.26, yaw: 0.04 },
};

export const at = (n, u, v, y = TOP) => {
  const d = CARDS[n];
  return V(u / 1000 - d.w / 2, y, v / 1000 - d.h / 2)
    .applyAxisAngle(YAX, d.yaw)
    .add(d.c);
};

// ── Original pixel-art voxel sprites (no copyrighted assets) ──
const CURSOR_ART = [
  'K..........',
  'KK.........',
  'KWK........',
  'KWWK.......',
  'KWWWK......',
  'KWWWWK.....',
  'KWWWWWK....',
  'KWWWWWWK...',
  'KWWSWWWWK..',
  'KWWSSKKKK..',
  'KWKWWK.....',
  'KK.KWWK....',
  '...KWWK....',
  '....KK.....',
];
const CURSOR_PAL = { K: '#162226', W: '#FFFDF9', S: '#38BDF8' };

// Original 16x16 Teal/Sky Voxel Buddy with protruding black eyes
const BUDDY_ART = [
  '.....TTTTTT.....',
  '...TTTTTTTTTT...',
  '..TTTTTWWTTTTT..',
  '..TTTTWWWWTTTT..',
  '..TTTWWKKWWTTT..',
  '..TTTWWKKWWTTT..',
  '..TTTTTTTTTTTT..',
  '...TTTTTTTTTT...',
  '....SSSSSSSS....',
  '..SSSSSSSSSSSS..',
  '.SSSTTTTTTTTSSS.',
  '.SSSTTTWWTTTSSS.',
  '..SSTTTTTTTTSS..',
  '...SSSSSSSSSS...',
  '...SSS....SSS...',
  '...KKK....KKK...',
];
const BUDDY_PAL = { T: '#0D6E6E', S: '#38BDF8', W: '#FFFDF9', K: '#0d0d0d' };

// Glowing 14x10 Hotmail Envelope voxel prop
const ENV_ART = [
  'AAAAAAAAAAAAAA',
  'AWWWWWWWWWWWWA',
  'AAWWWWWWWWWWAA',
  'AWAWWWWWWWWWAWA',
  'AWAAWWWWWWAAWA',
  'AWWAAWWWWAAWWA',
  'AWWWAAAAAAWWWA',
  'AWWWWWWWWWWWWA',
  'ASSSSSSSSSSSSA',
  'AAAAAAAAAAAAAA',
];
const ENV_PAL = { A: '#F59E0B', W: '#FFFDF9', S: '#38BDF8' };

const toArt = (rows, pal) => {
  const cells = [];
  rows.forEach((r, j) =>
    [...r].forEach((ch, i) => {
      if (ch !== '.') cells.push([i, j, pal[ch]]);
    })
  );
  return { w: rows[0].length, h: rows.length, cells };
};

// Crisp Canvas 2D vector icons (replaces emoji characters that lack glyphs in InstrumentSans/IBMPlexMono)
function drawBolt(c, x, y, s, col) {
  c.save();
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(x + s * 0.12, y - s * 0.52);
  c.lineTo(x - s * 0.34, y + s * 0.06);
  c.lineTo(x + s * 0.02, y + s * 0.06);
  c.lineTo(x - s * 0.14, y + s * 0.54);
  c.lineTo(x + s * 0.36, y - s * 0.06);
  c.lineTo(x - s * 0.01, y - s * 0.06);
  c.closePath();
  c.fill();
  c.restore();
}

function drawEnvIcon(c, x, y, w, h, col) {
  c.save();
  c.strokeStyle = col;
  c.lineWidth = 2;
  c.lineJoin = 'round';
  c.strokeRect(x - w / 2, y - h / 2, w, h);
  c.beginPath();
  c.moveTo(x - w / 2, y - h / 2);
  c.lineTo(x, y + h * 0.08);
  c.lineTo(x + w / 2, y - h / 2);
  c.stroke();
  c.restore();
}

function drawSmileIcon(c, x, y, r, col) {
  c.save();
  c.strokeStyle = col;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = col;
  c.beginPath();
  c.arc(x - r * 0.32, y - r * 0.2, 1.4, 0, Math.PI * 2);
  c.arc(x + r * 0.32, y - r * 0.2, 1.4, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.arc(x, y + r * 0.05, r * 0.48, 0.15 * Math.PI, 0.85 * Math.PI);
  c.stroke();
  c.restore();
}

function drawClipIcon(c, x, y, col) {
  c.save();
  c.strokeStyle = col;
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x - 4, y + 4);
  c.lineTo(x + 3, y - 5);
  c.arc(x + 5.5, y - 2.5, 3.5, -Math.PI * 0.75, Math.PI * 0.25);
  c.lineTo(x - 2, y + 6.5);
  c.arc(x - 4, y + 4, 2.8, Math.PI * 0.25, Math.PI * 1.25);
  c.lineTo(x + 2, y - 2);
  c.stroke();
  c.restore();
}

function drawNoteIcon(c, x, y, col) {
  c.save();
  c.fillStyle = col;
  c.strokeStyle = col;
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(x - 4, y + 5, 3.6, 2.6, -0.3, 0, Math.PI * 2);
  c.ellipse(x + 5, y + 3, 3.6, 2.6, -0.3, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(x - 1, y + 4);
  c.lineTo(x - 1, y - 7);
  c.lineTo(x + 8, y - 9);
  c.lineTo(x + 8, y + 2);
  c.stroke();
  c.restore();
}

// ── Card Face Drawing Functions (Canvas 2D at 1000 px/unit, quantized redraws only) ──

function drawChatMain(c, st) {
  const w = 380, h = 420;
  K.winChrome(c, w, h, 'MSN Messenger — Chat', {
    bar: '#0D6E6E',
    barTop: '#148484',
    accentLine: '#38BDF8',
    dotCol: '#22C55E',
    titleSize: 16,
  });

  // Sub-header status strip
  c.fillStyle = '#ECF6F7';
  c.fillRect(4, 42, w - 8, 34);
  c.fillStyle = C.line;
  c.fillRect(4, 76, w - 8, 2);
  c.fillStyle = '#22C55E';
  c.beginPath();
  c.arc(24, 59, 6, 0, Math.PI * 2);
  c.fill();
  K.txt(c, 'Alex_M <Online>', 38, 60, { size: 14, wt: 600, font: K.SANS, col: C.ink });
  K.txt(c, '1999–2013', w - 20, 60, { size: 12, wt: 600, font: K.MONO, col: C.mute, align: 'right' });

  // Message thread
  c.fillStyle = '#FFFFFF';
  K.rr(c, 16, 88, w - 32, 186, 10);
  c.fill();
  c.strokeStyle = C.line;
  c.lineWidth = 2;
  K.rr(c, 16, 88, w - 32, 186, 10);
  c.stroke();

  K.txt(c, 'Alex_M says:', 30, 112, { size: 13, wt: 600, font: K.MONO, col: C.mute });
  c.fillStyle = '#EEF5F6';
  K.rr(c, 30, 128, 178, 34, 10);
  c.fill();
  K.txt(c, 'hey u still awake??', 42, 146, { size: 16, wt: 600, font: K.SANS, col: C.ink });

  if (st.nudged) {
    c.fillStyle = '#E0F2FE';
    K.rr(c, 30, 174, w - 60, 44, 10);
    c.fill();
    c.strokeStyle = '#38BDF8';
    c.lineWidth = 2;
    K.rr(c, 30, 174, w - 60, 44, 10);
    c.stroke();
    drawBolt(c, 50, 196, 15, '#0D6E6E');
    K.txt(c, 'You just sent a Nudge!', 66, 197, { size: 17, wt: 700, font: K.SANS, col: '#0D6E6E' });
  } else {
    K.txt(c, 'You:', 30, 184, { size: 13, wt: 600, font: K.MONO, col: C.accent });
    c.fillStyle = '#0D6E6E';
    K.rr(c, 30, 200, 198, 34, 10);
    c.fill();
    K.txt(c, 'brb grabbin snacks', 44, 218, { size: 16, wt: 600, font: K.SANS, col: '#FFFDF9' });
  }

  // Toolbar with Nudge button on the right (where 3D cursor clicks at Frame 1)
  c.fillStyle = '#F3F7F8';
  K.rr(c, 16, 286, w - 32, 42, 8);
  c.fill();
  K.txt(c, 'A', 34, 308, { size: 17, wt: 700, font: K.SANS, col: C.mute });
  drawSmileIcon(c, 74, 307, 8.5, C.mute);
  drawClipIcon(c, 112, 307, C.mute);
  drawNoteIcon(c, 150, 307, C.mute);

  // Highlighted Nudge button
  const btnX = 250, btnY = 291, btnW = 102, btnH = 32;
  c.fillStyle = st.btnDown ? '#094E4E' : st.nudged ? '#38BDF8' : '#0D6E6E';
  K.rr(c, btnX, btnY, btnW, btnH, 8);
  c.fill();
  drawBolt(c, btnX + 20, btnY + btnH / 2, 13, '#FFFDF9');
  K.txt(c, 'NUDGE', btnX + 60, btnY + btnH / 2 + 1, {
    size: 13,
    wt: 700,
    font: K.MONO,
    col: '#FFFDF9',
    align: 'center',
  });

  // Bottom message input box with blinking caret
  c.fillStyle = '#FFFFFF';
  K.rr(c, 16, 338, w - 32, 62, 10);
  c.fill();
  c.strokeStyle = st.typing ? '#0D6E6E' : C.line;
  c.lineWidth = 2.5;
  K.rr(c, 16, 338, w - 32, 62, 10);
  c.stroke();

  if (st.promptHint) {
    K.txt(c, 'Display name:', 30, 369, { size: 16, wt: 600, font: K.SANS, col: C.mute });
    if (st.caret) {
      c.fillStyle = C.accent;
      c.fillRect(148, 354, 3, 28);
    }
  } else {
    K.txt(c, 'Type a message...', 30, 369, { size: 16, wt: 500, font: K.SANS, col: '#8BA0A6' });
    if (st.caret) {
      c.fillStyle = C.accent;
      c.fillRect(172, 355, 3, 26);
    }
  }
}

function drawICQ(c) {
  const w = 330, h = 380;
  K.winChrome(c, w, h, 'ICQ 96 · Desktop Client', {
    bar: '#3D4852',
    barTop: '#2E3840',
    accentLine: '#22C55E',
    titleSize: 15,
  });
  // Geometric flower-inspired retro badge (original code art)
  const cx = 66, cy = 112;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    c.fillStyle = i === 0 ? '#DC2626' : '#22C55E';
    c.beginPath();
    c.arc(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18, 10, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#F59E0B';
  c.beginPath();
  c.arc(cx, cy, 9, 0, Math.PI * 2);
  c.fill();

  K.txt(c, 'ICQ 1996', 112, 100, { size: 32, wt: 800, font: K.SANS, col: C.ink });
  K.txt(c, 'UIN #4091822', 112, 134, { size: 15, wt: 600, font: K.MONO, col: C.mute });

  c.fillStyle = C.faint;
  K.rr(c, 24, 172, w - 48, 178, 10);
  c.fill();
  c.strokeStyle = C.line;
  c.lineWidth = 2;
  K.rr(c, 24, 172, w - 48, 178, 10);
  c.stroke();

  const rows = ['● UH-OH! Pager Active', '● Number-Based IDs', '● First Desktop Buzz'];
  rows.forEach((r, idx) => {
    K.txt(c, r, 40, 212 + idx * 46, { size: 17, wt: 600, font: K.SANS, col: idx === 0 ? '#0D6E6E' : C.ink });
  });
}

function drawAIM(c) {
  const w = 330, h = 380;
  K.winChrome(c, w, h, 'AIM · Buddy List', {
    bar: '#C97B0C',
    barTop: '#A86204',
    accentLine: '#F59E0B',
    titleSize: 15,
  });
  // Geometric running figure emblem
  c.fillStyle = '#FEF3C7';
  c.beginPath();
  c.arc(62, 110, 28, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#F59E0B';
  c.beginPath();
  c.arc(64, 96, 8, 0, Math.PI * 2);
  c.fill();
  K.rr(c, 52, 107, 20, 20, 6);
  c.fill();

  K.txt(c, 'AIM 1997', 106, 98, { size: 32, wt: 800, font: K.SANS, col: C.ink });
  K.txt(c, 'SCREEN NAMES', 106, 132, { size: 14, wt: 600, font: K.MONO, col: C.mute, ls: 2 });

  c.fillStyle = '#FFFFFF';
  K.rr(c, 24, 172, w - 48, 178, 10);
  c.fill();
  c.strokeStyle = '#E9D8B4';
  c.lineWidth = 2;
  K.rr(c, 24, 172, w - 48, 178, 10);
  c.stroke();

  const rows = ['▸ Buddies (14)', '   SkaterBoi_98', '   Away Msg: Brb!'];
  rows.forEach((r, idx) => {
    K.txt(c, r, 40, 212 + idx * 46, { size: 17, wt: idx === 0 ? 700 : 600, font: K.SANS, col: idx === 0 ? '#B45309' : C.ink });
  });
}

function drawMSNCard(c, st) {
  const w = 420, h = 520;
  K.winChrome(c, w, h, 'MSN Messenger 1.0', {
    bar: '#0D6E6E',
    barTop: '#0A5555',
    accentLine: '#38BDF8',
    dotCol: '#22C55E',
    titleSize: 16,
  });

  // Top profile + Hotmail integration strip
  c.fillStyle = '#E8F6F7';
  c.fillRect(4, 42, w - 8, 96);
  c.fillStyle = C.line;
  c.fillRect(4, 138, w - 8, 2);

  // Hotmail link indicator
  c.fillStyle = st.hotmailDocked ? '#FEF3C7' : '#FFFDF9';
  K.rr(c, 20, 56, 178, 66, 10);
  c.fill();
  c.strokeStyle = st.hotmailDocked ? '#F59E0B' : '#CBD5E1';
  c.lineWidth = 2.5;
  K.rr(c, 20, 56, 178, 66, 10);
  c.stroke();
  drawEnvIcon(c, 40, 80, 16, 11, st.hotmailDocked ? '#B45309' : C.mute);
  K.txt(c, st.hotmailDocked ? 'HOTMAIL LINKED' : 'HOTMAIL SYNC...', 54, 80, {
    size: 13,
    wt: 700,
    font: K.MONO,
    col: st.hotmailDocked ? '#B45309' : C.mute,
  });
  K.txt(c, st.hotmailDocked ? '1-Click Sign-In' : 'Waiting...', 32, 104, {
    size: 14,
    wt: 600,
    font: K.SANS,
    col: C.ink,
  });

  // Launch date stamp ("22 JULY 1999")
  if (st.stamp > 0.02) {
    c.save();
    const sc = 0.85 + 0.15 * st.stamp;
    c.translate(306, 90);
    c.rotate(-0.04);
    c.scale(sc, sc);
    c.fillStyle = '#0D6E6E';
    K.rr(c, -94, -26, 188, 52, 10);
    c.fill();
    c.strokeStyle = '#38BDF8';
    c.lineWidth = 3;
    K.rr(c, -94, -26, 188, 52, 10);
    c.stroke();
    K.txt(c, '22 JULY 1999', 0, 1, { size: 21, wt: 700, font: K.MONO, col: '#FFFDF9', align: 'center' });
    c.restore();
  }

  // Buddy list header
  K.txt(c, 'ONLINE CONTACTS (7)', 24, 166, { size: 14, wt: 600, font: K.MONO, col: C.accent, ls: 1.5 });

  // 7 contact rows (the 3D voxel status dots sit directly on x=36, y=206+i*42)
  const friends = [
    ['Sarah_99', 'Online'],
    ['Mike_Sk8', 'Listening: Blink'],
    ['Jess_xoxo', 'Online'],
    ['Dan_2000', 'Online'],
    ['Chloe_b', 'Just got home!'],
    ['Sam_G', 'Online'],
    ['Alex_M', 'u there?'],
  ];
  friends.forEach(([name, msg], i) => {
    const ry = 206 + i * 42;
    const on = i < (st.dotsLit || 0);
    c.fillStyle = on ? '#F2FBFB' : '#F8FAFC';
    K.rr(c, 22, ry - 16, w - 130, 34, 8);
    c.fill();
    // Flat circle base under where the 3D green dot pops
    c.fillStyle = on ? '#22C55E' : '#CBD5E1';
    c.beginPath();
    c.arc(40, ry, 7, 0, Math.PI * 2);
    c.fill();
    K.txt(c, name, 58, ry, { size: 17, wt: 700, font: K.SANS, col: on ? C.ink : C.mute });
    K.txt(c, msg, 168, ry, { size: 13, wt: 500, font: K.SANS, col: on ? '#0D6E6E' : '#94A3B8' });
  });

  // Right buddy mascot pad
  c.fillStyle = '#ECF6F7';
  K.rr(c, w - 98, 190, 78, 300, 12);
  c.fill();
  c.strokeStyle = C.line;
  c.lineWidth = 2;
  K.rr(c, w - 98, 190, 78, 300, 12);
  c.stroke();
  K.txt(c, 'AFTER', w - 59, 214, { size: 11, wt: 600, font: K.MONO, col: C.mute, align: 'center' });
  K.txt(c, 'SCHOOL', w - 59, 230, { size: 11, wt: 600, font: K.MONO, col: C.mute, align: 'center' });
}

function drawHotmail(c) {
  const w = 220, h = 240;
  K.cardBase(c, w, h, 'hotmail', 'Webmail', { tagCol: '#F59E0B', headH: 82 });
  c.fillStyle = '#FEF3C7';
  K.rr(c, 24, 100, w - 48, 114, 12);
  c.fill();
  c.strokeStyle = '#F59E0B';
  c.lineWidth = 2.5;
  K.rr(c, 24, 100, w - 48, 114, 12);
  c.stroke();
  K.txt(c, '40M+ INBOXES', w / 2, 192, { size: 14, wt: 700, font: K.MONO, col: '#B45309', align: 'center' });
}

function drawNudgeCard(c, st) {
  const w = 380, h = 480;
  K.winChrome(c, w, h, 'MSN Messenger 7.0', {
    bar: st.offline ? '#3E5056' : '#0D6E6E',
    barTop: st.offline ? '#2D3A3E' : '#095252',
    accentLine: st.offline ? '#94A3B8' : '#38BDF8',
    dotCol: st.offline ? '#94A3B8' : '#22C55E',
    titleSize: 16,
  });

  // Animated green/teal status bar flipping Online -> Appear Offline
  const barY = 56;
  const flipP = st.flipP ?? 0;
  const isOff = flipP > 0.5;
  c.save();
  c.translate(w / 2, barY + 26);
  c.scale(1, Math.max(0.08, Math.abs(Math.cos(flipP * Math.PI))));
  c.fillStyle = isOff ? '#334155' : '#0D6E6E';
  K.rr(c, -168, -24, 336, 48, 12);
  c.fill();
  c.strokeStyle = isOff ? '#94A3B8' : '#38BDF8';
  c.lineWidth = 3;
  K.rr(c, -168, -24, 336, 48, 12);
  c.stroke();

  c.fillStyle = isOff ? '#DC2626' : '#22C55E';
  c.beginPath();
  c.arc(-138, 0, 10, 0, Math.PI * 2);
  c.fill();
  if (isOff) {
    c.fillStyle = '#334155';
    c.beginPath();
    c.arc(-138, 0, 4.5, 0, Math.PI * 2);
    c.fill();
  }
  K.txt(c, 'Status:', -116, 0, { size: 15, wt: 600, font: K.MONO, col: '#CBD5E1' });
  K.txt(c, isOff ? 'Appear Offline' : 'Online', -38, 1, { size: 22, wt: 800, font: K.SANS, col: '#FFFDF9' });
  c.restore();

  // Thread area
  c.fillStyle = '#FFFFFF';
  K.rr(c, 20, 122, w - 40, 268, 12);
  c.fill();
  c.strokeStyle = C.line;
  c.lineWidth = 2;
  K.rr(c, 20, 122, w - 40, 268, 12);
  c.stroke();

  K.txt(c, 'Chloe_b:', 36, 152, { size: 14, wt: 600, font: K.MONO, col: C.mute });
  c.fillStyle = '#EEF5F6';
  K.rr(c, 36, 170, 212, 38, 10);
  c.fill();
  K.txt(c, 'did u see my msg??', 50, 190, { size: 17, wt: 600, font: K.SANS, col: C.ink });

  if (st.buzz >= 1) {
    c.fillStyle = '#E0F2FE';
    K.rr(c, 36, 224, w - 72, 46, 10);
    c.fill();
    c.strokeStyle = '#38BDF8';
    c.lineWidth = 2.5;
    K.rr(c, 36, 224, w - 72, 46, 10);
    c.stroke();
    drawBolt(c, 54, 247, 15, '#0D6E6E');
    K.txt(c, 'Chloe_b sent a Nudge!', 70, 248, { size: 17, wt: 700, font: K.SANS, col: '#0D6E6E' });
  }
  if (st.buzz >= 2) {
    c.fillStyle = '#FEF3C7';
    K.rr(c, 36, 282, w - 72, 46, 10);
    c.fill();
    c.strokeStyle = '#F59E0B';
    c.lineWidth = 2.5;
    K.rr(c, 36, 282, w - 72, 46, 10);
    c.stroke();
    drawBolt(c, 52, 305, 14, '#B45309');
    drawBolt(c, 66, 305, 14, '#B45309');
    K.txt(c, 'Chloe_b sent a Nudge!', 82, 306, { size: 17, wt: 700, font: K.SANS, col: '#B45309' });
  }
  if (isOff) {
    K.txt(c, '• Status set to Appear Offline', 36, 358, { size: 15, wt: 700, font: K.SANS, col: C.mute });
  }

  // Bottom bar
  c.fillStyle = '#F1F5F9';
  K.rr(c, 20, 404, w - 40, 52, 10);
  c.fill();
  drawBolt(c, 42, 430, 14, C.accent);
  K.txt(c, 'NUDGE COOLDOWN: 5s', 56, 431, { size: 14, wt: 600, font: K.MONO, col: C.accent });
}

function drawScaleCard(c, st) {
  const w = 420, h = 500;
  const dim = st.signedOut || 0;
  K.winChrome(c, w, h, dim > 0.5 ? 'Windows Live — Goodbye' : 'MSN Messenger — Global Peak', {
    bar: dim > 0.5 ? '#526268' : '#0D6E6E',
    barTop: dim > 0.5 ? '#3E4C52' : '#0A5555',
    accentLine: dim > 0.5 ? '#94A3B8' : '#38BDF8',
    dotCol: dim > 0.5 ? '#94A3B8' : '#22C55E',
    titleSize: 15,
  });

  // Top big counter panel
  c.fillStyle = dim > 0.5 ? '#EFF2F4' : '#ECF7F8';
  K.rr(c, 22, 58, w - 44, 128, 12);
  c.fill();
  c.strokeStyle = dim > 0.5 ? '#CBD5E1' : '#38BDF8';
  c.lineWidth = 2.5;
  K.rr(c, 22, 58, w - 44, 128, 12);
  c.stroke();

  if (dim > 0.5) {
    c.fillStyle = '#64748B';
    K.rr(c, 42, 80, w - 84, 52, 10);
    c.fill();
    K.txt(c, '2013 — SIGNED OUT', w / 2, 107, { size: 26, wt: 700, font: K.MONO, col: '#FFFDF9', align: 'center' });
    K.txt(c, 'Global Messenger Service Retired', w / 2, 158, { size: 16, wt: 600, font: K.SANS, col: C.mute, align: 'center' });
  } else {
    const val = st.m || 12;
    const label = val >= 330 ? '330M+ / MONTH (2009)' : `${val}M+ / MONTH`;
    K.txt(c, 'MONTHLY ACTIVE USERS', 38, 86, { size: 14, wt: 600, font: K.MONO, col: C.mute, ls: 1.5 });
    K.txt(c, label, 38, 134, { size: 26, wt: 700, font: K.MONO, col: '#0D6E6E' });
  }

  // Bar-chart floor labels (5 3D bars rise right above these x positions!)
  c.fillStyle = '#FFFFFF';
  K.rr(c, 22, 206, w - 44, 266, 12);
  c.fill();
  c.strokeStyle = C.line;
  c.lineWidth = 2;
  K.rr(c, 22, 206, w - 44, 266, 12);
  c.stroke();

  // Horizontal grid lines
  c.strokeStyle = '#E6ECEE';
  c.lineWidth = 1.5;
  for (let g = 0; g < 4; g++) {
    const gy = 248 + g * 48;
    c.beginPath();
    c.moveTo(40, gy);
    c.lineTo(w - 40, gy);
    c.stroke();
  }

  const yrs = ["'99", "'01", "'04", "'07", "'09"];
  yrs.forEach((yr, i) => {
    const bx = 66 + i * 70;
    c.fillStyle = i === 4 ? '#38BDF8' : '#0D6E6E';
    c.fillRect(bx - 16, 418, 32, 8);
    K.txt(c, yr, bx, 446, { size: 16, wt: 600, font: K.MONO, col: i === 4 ? '#0D6E6E' : C.mute, align: 'center' });
  });
}

function drawSkypeCard(c) {
  const w = 360, h = 260;
  K.winChrome(c, w, h, 'Microsoft · Acquisition', {
    bar: '#0EA5E9',
    barTop: '#0284C7',
    accentLine: '#BAE6FD',
    titleSize: 15,
  });

  // Clean geometric cloud-bubble mark (no trademark logo)
  c.fillStyle = '#0EA5E9';
  c.beginPath();
  c.arc(68, 108, 28, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.arc(46, 94, 14, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.arc(90, 122, 14, 0, Math.PI * 2);
  c.fill();
  K.txt(c, 'S', 68, 110, { size: 28, wt: 800, font: K.SANS, col: '#FFFDF9', align: 'center' });

  K.txt(c, 'ACQUISITION', 112, 86, { size: 14, wt: 600, font: K.MONO, col: C.mute, ls: 2 });
  K.txt(c, '2011: SKYPE — $8.5B', 112, 122, { size: 19, wt: 700, font: K.MONO, col: C.ink });

  c.fillStyle = '#F0F9FF';
  K.rr(c, 22, 164, w - 44, 72, 10);
  c.fill();
  c.strokeStyle = '#BAE6FD';
  c.lineWidth = 2;
  K.rr(c, 22, 164, w - 44, 72, 10);
  c.stroke();
  K.txt(c, 'Voice & video consolidation', 40, 192, { size: 16, wt: 700, font: K.SANS, col: '#0369A1' });
  K.txt(c, 'Messenger migration announced', 40, 216, { size: 14, wt: 500, font: K.SANS, col: C.mute });
}

// ── Build Full Scene ──
export function build(ctx) {
  const { world, ev } = ctx;
  const scene = world.scene;
  ctx.fx = { flash: 0 };

  const mat = (col, r = 0.5, extra = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: r, ...extra });

  // 1. Cards
  const cv = {};
  const cd = {};
  const state = {};
  const mk = (n, draw, init, thick = 0.006) => {
    const d = CARDS[n];
    const [c, x] = K.canvas(d.w * 1000, d.h * 1000, 3.2);
    cv[n] = x;
    draw(x, init);
    state[n] = JSON.stringify(init);
    const g = card(world, c, d.w, d.h, thick);
    g.position.copy(d.c);
    g.rotation.y = d.yaw;
    scene.add(g);
    cd[n] = g;
  };
  const re = (n, draw, st) => {
    const k = JSON.stringify(st);
    if (k === state[n]) return;
    state[n] = k;
    draw(cv[n], st);
    cd[n].userData.redraw();
  };

  mk('chatMain', drawChatMain, { nudged: 0, btnDown: 0, caret: 1, promptHint: 0 }, 0.006);
  mk('icqCard', drawICQ, {}, 0.006);
  mk('aimCard', drawAIM, {}, 0.006);
  mk('msnCard', drawMSNCard, { stamp: 0, hotmailDocked: 0, dotsLit: 0 }, 0.006);
  mk('hotmail', drawHotmail, {}, 0.006);
  mk('nudgeCard', drawNudgeCard, { buzz: 0, flipP: 0, offline: 0 }, 0.006);
  mk('scaleCard', drawScaleCard, { m: 12, signedOut: 0 }, 0.006);
  mk('skypeCard', drawSkypeCard, {}, 0.006);

  // 2. Soft Warm Afternoon Window Light & Mullion Shadows across the desk
  {
    const [c, x] = K.canvas(512, 512, 1);
    x.filter = 'blur(22px)';
    x.fillStyle = 'rgba(255, 241, 214, 0.95)';
    for (const [a, b] of [[44, 44], [268, 44], [44, 268], [268, 268]]) x.fillRect(a, b, 200, 200);
    x.filter = 'none';
    const lm = new THREE.MeshBasicMaterial({
      map: world.tex(c),
      color: 0xffffff,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    for (const [px, pz, s, r] of [[0.0, 1.05, 1.35, 0.42], [-0.1, -0.45, 1.55, 0.42]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * 0.9), lm);
      m.rotation.set(-Math.PI / 2, 0, r);
      m.position.set(px, 0.0003, pz);
      m.renderOrder = 1;
      scene.add(m);
    }

    // Soft afternoon window-mullion shadow bars on the paper mat
    const [mc, mx] = K.canvas(512, 512, 1);
    mx.filter = 'blur(18px)';
    mx.fillStyle = 'rgba(38, 54, 62, 0.13)';
    mx.fillRect(236, 0, 42, 512);
    mx.fillRect(0, 236, 512, 42);
    mx.filter = 'none';
    const sm = new THREE.MeshBasicMaterial({
      map: world.tex(mc),
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      fog: false,
    });
    for (const [px, pz, s, r] of [[0.04, 1.08, 1.3, 0.42], [-0.08, -0.42, 1.5, 0.42]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), sm);
      m.rotation.set(-Math.PI / 2, 0, r);
      m.position.set(px, 0.00035, pz);
      m.renderOrder = 1;
      scene.add(m);
    }
  }

  // 3. Tactile Desk Edge Props (depth layers around perimeter, clear of hero cards)
  {
    // Ceramic mug (warm cream + coffee)
    const mug = new THREE.Group();
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.046, 0.096, 32, 1, true), mat('#F5EFE4', 0.45, { side: THREE.DoubleSide }));
    cup.position.y = 0.048;
    mug.add(cup);
    const bot = new THREE.Mesh(new THREE.CircleGeometry(0.046, 32), mat('#F5EFE4', 0.45));
    bot.rotation.x = -Math.PI / 2;
    bot.position.y = 0.002;
    mug.add(bot);
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.047, 32), mat('#6E4930', 0.25));
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.y = 0.082;
    mug.add(coffee);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0065, 10, 20, Math.PI), mat('#F5EFE4', 0.45));
    handle.rotation.z = -Math.PI / 2;
    handle.position.set(0.05, 0.048, 0);
    mug.add(handle);
    mug.position.set(0.84, 0, -0.58);
    mug.rotation.y = 2.3;
    mug.traverse(o => { o.castShadow = true; o.receiveShadow = true; });
    scene.add(mug);

    // Sticky note pad
    for (let i = 0; i < 4; i++) {
      const note = new THREE.Mesh(rbox(0.11, 0.0018, 0.11, 0.002), mat(i === 3 ? '#FDE68A' : '#FCD34D', 0.85));
      note.position.set(-0.98, 0.0009 + i * 0.0018, -0.62);
      note.rotation.y = 0.22 + i * 0.04;
      note.castShadow = note.receiveShadow = true;
      scene.add(note);
    }

    // Retro 3.5" floppy disk slab
    const floppy = new THREE.Group();
    const flBody = new THREE.Mesh(rbox(0.095, 0.004, 0.098, 0.002), mat('#1F3A40', 0.55));
    flBody.position.y = 0.002;
    const flMetal = new THREE.Mesh(rbox(0.052, 0.0015, 0.032, 0.001), mat('#CBD5E1', 0.3, { metalness: 0.7 }));
    flMetal.position.set(0.008, 0.0042, -0.031);
    const flLabel = new THREE.Mesh(rbox(0.068, 0.001, 0.046, 0.001), mat('#FFFDF9', 0.85));
    flLabel.position.set(0, 0.0041, 0.02);
    floppy.add(flBody, flMetal, flLabel);
    floppy.position.set(0.56, 0, 0.78);
    floppy.rotation.y = -0.35;
    floppy.traverse(o => { o.castShadow = true; o.receiveShadow = true; });
    scene.add(floppy);

    // Silver/teal click pen
    const pen = new THREE.Group();
    const pb = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.145, 18), mat('#0D6E6E', 0.35));
    pb.rotation.z = Math.PI / 2;
    const pt = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.02, 18), mat('#CBD5E1', 0.3, { metalness: 0.6 }));
    pt.rotation.z = -Math.PI / 2;
    pt.position.x = 0.082;
    pen.add(pb, pt);
    pen.position.set(-0.56, 0.006, 0.84);
    pen.rotation.y = 0.55;
    pen.traverse(o => { o.castShadow = true; });
    scene.add(pen);
  }

  // 4. Dotted Teal Route & Sky-Blue Hotmail Bridge
  const ROUTE_PTS = [
    at('chatMain', 190, 20, 0),
    V(-0.38, 0, 0.55),
    at('icqCard', 165, 360, 0),
    at('aimCard', 240, 10, 0),
    V(-0.18, 0, -0.22),
    at('msnCard', 20, 260, 0),
    at('msnCard', 380, 40, 0),
    at('nudgeCard', 190, 460, 0),
    at('nudgeCard', 20, 200, 0),
    at('scaleCard', 400, 200, 0),
    at('scaleCard', 210, 480, 0),
    V(-0.22, 0, 0.34),
    at('chatMain', 60, 120, 0),
  ];
  const route = new THREE.CatmullRomCurve3(ROUTE_PTS.map(p => V(p.x, 0.0016, p.z)));
  const NR = 140;
  const rp = [...Array(NR)].map((_, k) => route.getPointAt((k + 0.5) / NR));
  const underCard = (x, z, pad = 0.014) =>
    Object.entries(CARDS).some(([name, d]) => {
      if (name === 'skypeCard') return false;
      const q = V(x - d.c.x, 0, z - d.c.z).applyAxisAngle(YAX, -d.yaw);
      return Math.abs(q.x) < d.w / 2 + pad && Math.abs(q.z) < d.h / 2 + pad;
    });
  const routeIdx = rp.map((p, k) => (underCard(p.x, p.z) ? -1 : k)).filter(k => k >= 0);
  const routeMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.0024, 14),
    new THREE.MeshStandardMaterial({ color: C.accent, roughness: 0.45, emissive: C.accent, emissiveIntensity: 0 }),
    routeIdx.length
  );
  routeMesh.castShadow = true;
  scene.add(routeMesh);

  // Hotmail sky-blue dotted link bridge + flying trail spheres
  const hmBridgePts = [...Array(12)].map((_, k) =>
    at('hotmail', 20, 120, 0.002).lerp(at('msnCard', 380, 90, 0.002), (k + 0.5) / 12)
  );
  const hmBridge = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.0065, 0.0065, 0.0026, 14),
    new THREE.MeshStandardMaterial({ color: C.sky, roughness: 0.35, emissive: C.sky, emissiveIntensity: 0.35 }),
    hmBridgePts.length
  );
  scene.add(hmBridge);

  const envTrail = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.0055, 10, 8),
    new THREE.MeshStandardMaterial({ color: C.amber, roughness: 0.35, emissive: C.sky, emissiveIntensity: 0.25 }),
    20
  );
  scene.add(envTrail);

  // 5. Voxel Cast & 3D UI Elements
  const cursor = makeMonster(toArt(CURSOR_ART, CURSOR_PAL), 0.0056, 'cursor', 0.55);
  const buddy = makeMonster(toArt(BUDDY_ART, BUDDY_PAL), 0.0056, 'buddy', 0.78);
  const envVox = makeMonster(toArt(ENV_ART, ENV_PAL), 0.0055, 'env', 0.9);
  scene.add(cursor.root, buddy.root, envVox.root);

  // 7 real 3D green voxel status dots on msnCard
  const dot3d = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.0082, 0.0082, 0.006, 16),
    new THREE.MeshStandardMaterial({ color: C.green, roughness: 0.35, emissive: C.green, emissiveIntensity: 0.22 }),
    7
  );
  dot3d.castShadow = true;
  scene.add(dot3d);

  // 5 extruded 3D milestone bars on scaleCard (UI rises native move!)
  const barCols = ['#0D6E6E', '#0D6E6E', '#0E8A8A', '#0EA5E9', '#38BDF8'];
  const barHeights = [0.022, 0.044, 0.072, 0.112, 0.165];
  const bars3d = barCols.map(col => {
    const m = new THREE.Mesh(
      rbox(0.032, 1.0, 0.032, 0.004),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, emissive: col, emissiveIntensity: 0.08 })
    );
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  });

  // Sky-blue user data cubes streaming into the 2009 peak
  const PK = 12;
  const userCubes = new THREE.InstancedMesh(
    rbox(0.014, 0.014, 0.014, 0.003),
    new THREE.MeshStandardMaterial({ color: C.sky, roughness: 0.35, emissive: C.sky, emissiveIntensity: 0.25 }),
    PK
  );
  userCubes.castShadow = true;
  scene.add(userCubes);

  // 6. Camera-facing Pill Badges (castShadow = false!)
  const badge2004 = pill(world, '2004 — NUDGE ADDED', { h: 0.034, size: 42, bg: C.accent, fg: '#FFFDF9' });

  // 7. 3D Vibration Motion-Line Arcs & Expanding Teal Impact Rings
  const vibMain = [-1, 1].flatMap(sd =>
    [0, 1].map(n => {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(0.038 + n * 0.022, 0.004, 8, 22, 1.25),
        mat(n === 0 ? C.accent : C.sky, 0.35)
      );
      m.rotation.set(-Math.PI / 2, 0, sd > 0 ? -0.62 : Math.PI - 0.62);
      scene.add(m);
      return { m, sd, n };
    })
  );
  const vibNudge = [-1, 1].flatMap(sd =>
    [0, 1].map(n => {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(0.036 + n * 0.02, 0.0038, 8, 22, 1.25),
        mat(n === 0 ? C.accent : C.sky, 0.35)
      );
      m.rotation.set(-Math.PI / 2, 0, sd > 0 ? -0.62 : Math.PI - 0.62);
      scene.add(m);
      return { m, sd, n };
    })
  );

  const RIPS = [
    { t: T.click, pos: CARDS.chatMain.c, col: C.accent },
    { t: T.stamp1999, pos: CARDS.msnCard.c, col: C.accent },
    { t: T.hotmailDock, pos: at('msnCard', 110, 90, 0), col: C.sky },
    { t: T.dblBuzz1, pos: CARDS.nudgeCard.c, col: C.accent },
    { t: T.dblBuzz2, pos: CARDS.nudgeCard.c, col: C.sky },
    { t: T.skypeSlam, pos: CARDS.skypeCard.c, col: C.skype },
  ];
  const rings = RIPS.map(r => {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.96, 1.0, 72),
      new THREE.MeshBasicMaterial({ color: r.col, transparent: true, depthWrite: false, fog: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(r.pos.x, 0.0007, r.pos.z);
    m.renderOrder = 2;
    scene.add(m);
    return { m, r };
  });

  // 8. Register all Readable On-Screen Texts for readcheck.mjs & subcheck.mjs
  const uv = (n, u0, v0, u1, v1, y = TOP) => () => [
    at(n, u0, v0, y),
    at(n, u1, v0, y),
    at(n, u0, v1, y),
    at(n, u1, v1, y),
  ];
  const pillBox = m => () => {
    m.updateMatrixWorld();
    const hw = m.w / 2;
    const hh = m.geometry.parameters.height / 2;
    return [[-hw, -hh], [hw, -hh], [-hw, hh], [hw, hh]].map(([x, y]) => V(x, y, 0).applyMatrix4(m.matrixWorld));
  };

  ctx.read = [
    ['icq-1996', 'ICQ 1996', 3.7, 6.35, uv('icqCard', 100, 78, 280, 128)],
    ['aim-1997', 'AIM 1997', 3.8, 6.55, uv('aimCard', 95, 76, 275, 126)],
    ['msn-1999', '22 JULY 1999', 7.05, 12.15, uv('msnCard', 208, 60, 404, 120)],
    ['badge-2004', '2004 — NUDGE ADDED', T.badge2004 + 0.2, 17.35, pillBox(badge2004)],
    ['status-on', 'Online', 12.85, T.statusFlip + 0.05, uv('nudgeCard', 142, 60, 260, 102)],
    ['status-off', 'Appear Offline', T.statusFlip + 0.2, 17.70, uv('nudgeCard', 142, 60, 336, 102)],
    ['peak-2009', '330M+ / MONTH (2009)', T.counter1 + 0.05, 22.65, uv('scaleCard', 30, 108, 390, 162)],
    ['skype-2011', '2011: SKYPE — $8.5B', T.skypeSlam + 0.1, 24.7, uv('skypeCard', 108, 98, 344, 146, 0.013)],
    ['signout-2013', '2013 — SIGNED OUT', T.signedOut + 0.15, 25.95, uv('scaleCard', 44, 80, 376, 134)],
  ];

  // 9. Register Sound Events (window.EV)
  ev.push(
    { t: T.click, type: 'cursor_click' },
    { t: T.nudgeShake1, type: 'nudge_buzz', amp: 1.0 },
    { t: T.nudgeShake2, type: 'nudge_buzz', amp: 0.65 },
    { t: T.stamp1999, type: 'stamp', k: 0 },
    { t: T.hotmailFly, type: 'hotmail_fly' },
    { t: T.hotmailDock, type: 'hotmail_dock' },
    ...[0, 1, 2, 3, 4, 5, 6].map(k => ({ t: T.dotsStart + k * 0.22, type: 'online_chime', k })),
    { t: T.buddyPop, type: 'buddy_pop' },
    { t: T.badge2004, type: 'badge_snap' },
    { t: T.dblBuzz1, type: 'nudge_buzz', amp: 0.9 },
    { t: T.dblBuzz2, type: 'nudge_buzz', amp: 0.85 },
    { t: T.statusFlip, type: 'status_flip' },
    ...[...Array(9)].map((_, k) => ({ t: T.counter0 + k * 0.19, type: 'counter_tick', k })),
    { t: T.counter1, type: 'peak_chime' },
    { t: T.skypeSlam, type: 'skype_slam' },
    { t: T.signedOutTone, type: 'logoff_tone' },
    { t: T.signedOut + 0.2, type: 'buddy_sleep' },
    { t: 29.65, type: 'loop_settle' }
  );

  // 10. Camera Subjects
  Object.assign(ctx.subj, {
    chatMain: () => CARDS.chatMain.c.clone().add(V(0, 0.02, 0)),
    icqAim: () => CARDS.icqCard.c.clone().lerp(CARDS.aimCard.c, 0.5).add(V(0, 0.02, 0.04)),
    msnPair: () => CARDS.msnCard.c.clone().lerp(CARDS.hotmail.c, 0.34).add(V(0, 0.02, 0.02)),
    msnCard: () => CARDS.msnCard.c.clone().add(V(0, 0.02, 0.045)),
    nudgeCard: () => CARDS.nudgeCard.c.clone().add(V(0, 0.02, 0.04)),
    scaleCard: () => CARDS.scaleCard.c.clone().add(V(0, 0.03, 0.02)),
    skypeFocus: () => CARDS.scaleCard.c.clone().lerp(CARDS.skypeCard.c, 0.35).add(V(0, 0.03, 0)),
  });

  // ── Per-Frame Deterministic Update(t) ──
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();

  return t => {
    // 1. chatMain (Beat 1 Nudge rattle + Beat 5 clean loop return)
    {
      const nudgeClick = t >= T.click && t < 0.25;
      const nudged = t >= T.click && t < 3.4;
      const inLoop = t >= T.loopStart && t < 29.75;
      const caretOn = Math.floor(t * 2) % 2 === 0;
      re('chatMain', drawChatMain, {
        nudged: nudged ? 1 : 0,
        btnDown: nudgeClick ? 1 : 0,
        caret: caretOn ? 1 : 0,
        promptHint: inLoop ? 1 : 0,
      });

      // Violent Nudge screen rattle on Frame 1 + secondary shudder at 1.32s
      let jx = 0, jz = 0, jyrot = 0;
      for (const [ts, amp] of [[T.nudgeShake1, 0.016], [T.nudgeShake2, 0.008]]) {
        const dt = t - ts;
        if (dt > 0 && dt < 0.85) {
          const env = Math.exp(-dt * 4.8);
          jx += amp * Math.sin(dt * 96) * env;
          jz += amp * 0.55 * Math.cos(dt * 82) * env;
          jyrot += amp * 2.4 * Math.sin(dt * 90) * env;
        }
      }
      cd.chatMain.position.set(CARDS.chatMain.c.x + jx, CARDS.chatMain.c.y, CARDS.chatMain.c.z + jz);
      cd.chatMain.rotation.y = CARDS.chatMain.yaw + jyrot;
    }

    // 2. 3D Voxel Cursor (clicks Nudge icon at t=0.03s, returns cleanly to exact t=0.00s hover pose at t=30.0s!)
    {
      const btnHover = at('chatMain', 324, 366, TOP + 0.020);
      const btnPress = at('chatMain', 324, 366, TOP + 0.004);
      const parkPos = at('chatMain', 352, 406, TOP + 0.022);

      let pos = btnHover.clone();
      let vis = true;
      let sc = 1;

      if (t < 0.22) {
        const p = seg(t, 0.0, 0.04) * (1 - seg(t, 0.14, 0.22));
        pos.lerp(btnPress, eo(p));
      } else if (t < 2.9) {
        const u = ss(seg(t, 0.22, 0.9));
        pos = btnHover.clone().lerp(parkPos, u);
        sc = 1 - ss(seg(t, 2.2, 2.8));
      } else if (t < T.loopStart) {
        vis = false;
      } else {
        const u = ss(seg(t, 27.6, 29.75));
        pos = parkPos.clone().lerp(btnHover, u);
        sc = ss(seg(t, 27.1, 27.8));
      }
      cursor.set({ pos, vis, scale: sc, hinge: 0.18, tiltX: 0, yaw: -0.12 });
    }

    // 3. msnCard & Hotmail bridge
    {
      const stampP = back(seg(t, T.stamp1999, T.stamp1999 + 0.26), 1.8);
      const stampQ = Math.round(clamp(stampP, 0, 1.15) * 16) / 16;
      let dotsLit = 0;
      for (let k = 0; k < 7; k++) if (t >= T.dotsStart + k * 0.22) dotsLit = k + 1;
      re('msnCard', drawMSNCard, {
        stamp: stampQ,
        hotmailDocked: t >= T.hotmailDock ? 1 : 0,
        dotsLit,
      });

      // Hotmail bridge dots
      hmBridgePts.forEach((p, k) => {
        const on = back(seg(t, T.hotmailFly - 0.5 + k * 0.04, T.hotmailFly - 0.3 + k * 0.04), 1.8);
        m4.compose(p, q.identity(), V(1, 1, 1).multiplyScalar(Math.max(1e-4, on)));
        hmBridge.setMatrixAt(k, m4);
      });
      hmBridge.instanceMatrix.needsUpdate = true;

      // 3D Voxel Hotmail Envelope flying arc
      const envStart = at('hotmail', 110, 140, TOP + 0.01);
      const envEnd = at('msnCard', 110, 90, TOP + 0.015);
      const f = seg(t, T.hotmailFly, T.hotmailDock);
      const envP0 = pop(t, T.hotmailFly - 0.55, 0.35, 0.04);
      let ePos = envStart.clone().lerp(envEnd, eio(f));
      ePos.y += 0.16 * arc(f) + envP0.y;
      const eShrink = 1 - ss(seg(t, T.hotmailDock + 0.05, T.hotmailDock + 0.35));
      envVox.set({
        pos: ePos,
        vis: t >= T.hotmailFly - 0.55 && eShrink > 0.01,
        e: envP0.e,
        hinge: envP0.hinge,
        sq: envP0.sq,
        scale: eShrink,
        tiltZ: f > 0 && f < 1 ? 0.25 * Math.sin(f * Math.PI) : 0,
        yaw: 0.05,
      });

      for (let k = 0; k < 20; k++) {
        const u = (k + 0.5) / 20;
        const tp = envStart.clone().lerp(envEnd, eio(u));
        tp.y += 0.16 * arc(u);
        const on = t >= T.hotmailFly + u * (T.hotmailDock - T.hotmailFly) && t < T.hotmailDock + 0.9
          ? 1 - ss(seg(t, T.hotmailDock + 0.4, T.hotmailDock + 0.9))
          : 0;
        m4.compose(tp, q.identity(), V(1, 1, 1).multiplyScalar(Math.max(1e-4, on)));
        envTrail.setMatrixAt(k, m4);
      }
      envTrail.instanceMatrix.needsUpdate = true;

      // 7 real 3D green voxel status dots popping up
      for (let k = 0; k < 7; k++) {
        const dt0 = T.dotsStart + k * 0.22;
        const p = back(seg(t, dt0, dt0 + 0.22), 2.0);
        const dp = at('msnCard', 40, 206 + k * 42, TOP + 0.003);
        m4.compose(dp, q.identity(), V(1, 1 + 0.5 * p, 1).multiplyScalar(Math.max(1e-4, p)));
        dot3d.setMatrixAt(k, m4);
      }
      dot3d.instanceMatrix.needsUpdate = true;
    }

    // 4. nudgeCard (Beat 3: 2004 Nudge Added, double-buzz, Online -> Appear Offline)
    {
      const buzz = t >= T.dblBuzz2 ? 2 : t >= T.dblBuzz1 ? 1 : 0;
      const flipP = Math.round(eio(seg(t, T.statusFlip, T.statusFlip + 0.42)) * 12) / 12;
      re('nudgeCard', drawNudgeCard, { buzz, flipP, offline: flipP > 0.5 ? 1 : 0 });

      let jx = 0, jz = 0;
      for (const ts of [T.dblBuzz1, T.dblBuzz2]) {
        const dt = t - ts;
        if (dt > 0 && dt < 0.45) {
          const env = Math.exp(-dt * 6.5);
          jx += 0.014 * Math.sin(dt * 95) * env;
          jz += 0.007 * Math.cos(dt * 84) * env;
        }
      }
      cd.nudgeCard.position.set(CARDS.nudgeCard.c.x + jx, CARDS.nudgeCard.c.y, CARDS.nudgeCard.c.z + jz);

      // Badge pill: "2004 — NUDGE ADDED"
      const bp = back(seg(t, T.badge2004, T.badge2004 + 0.26), 2.0);
      const bOut = 1 - ss(seg(t, 17.25, 17.55));
      badge2004.visible = t >= T.badge2004 && bOut > 0.01;
      badge2004.scale.setScalar(Math.max(0.001, bp * bOut));
      badge2004.position.copy(at('nudgeCard', 190, -24, 0.025));
      badge2004.face(ctx.camera);
    }

    // 5. scaleCard & skypeCard (Beat 4: 330M+, 3D rising bars, Skype $8.5B, Signed Out)
    {
      const pCount = eo(seg(t, T.counter0, T.counter1));
      const mVal = Math.min(330, Math.round((12 + 318 * pCount) / 8) * 8);
      const outP = ss(seg(t, T.signedOut, T.signedOut + 0.45));
      re('scaleCard', drawScaleCard, {
        m: pCount >= 1 ? 330 : mVal,
        signedOut: outP > 0.5 ? 1 : 0,
      });

      // 5 extruded 3D bars rise out of scaleCard and sink smoothly before Skype card slams down
      const fadeBars = 1 - 0.99 * ss(seg(t, T.skypeDrop - 0.15, T.skypeSlam - 0.03));
      bars3d.forEach((m, i) => {
        const grow = eo(seg(t, T.counter0 + i * 0.22, T.counter0 + i * 0.22 + 0.65));
        const curH = Math.max(0.0015, barHeights[i] * grow * fadeBars);
        const bp = at('scaleCard', 66 + i * 70, 405, TOP);
        m.visible = grow > 0.01 && fadeBars > 0.04;
        m.scale.set(1, curH, 1);
        m.position.set(bp.x, TOP + curH / 2, bp.z);
        m.rotation.y = CARDS.scaleCard.yaw;
      });

      // Sky-blue user cubes streaming along route into the 2009 peak
      for (let k = 0; k < PK; k++) {
        const c0 = T.counter0 + k * 0.14;
        let cp = null;
        let cs = 0;
        if (t > c0 && t < c0 + 1.35) {
          const u = seg(t, c0, c0 + 1.25);
          const idx = Math.floor(lerp(routeIdx.length * 0.56, routeIdx.length * 0.76, u));
          cp = rp[routeIdx[clamp(idx, 0, routeIdx.length - 1)]].clone();
          cp.y += 0.012 + 0.024 * Math.abs(Math.sin(u * 14));
          cs = Math.min(seg(t, c0, c0 + 0.12), 1 - seg(t, c0 + 1.1, c0 + 1.35));
        }
        m4.compose(cp || V(0, -1, 0), q.identity(), V(1, 1, 1).multiplyScalar(Math.max(1e-4, cs)));
        userCubes.setMatrixAt(k, m4);
      }
      userCubes.instanceMatrix.needsUpdate = true;

      // Skype acquisition card drops at 21.65 -> slams at 21.95 -> glides aside at 24.45
      const dropP = ei(seg(t, T.skypeDrop, T.skypeSlam));
      const dAfter = t - T.skypeSlam;
      const bounceY = dAfter > 0 && dAfter < 0.35 ? 0.012 * Math.sin((Math.PI * dAfter) / 0.35) * (1 - dAfter / 0.35) : 0;
      const slideOut = ss(seg(t, T.skypeOut, T.skypeOut + 0.45));
      cd.skypeCard.visible = t >= T.skypeDrop && slideOut < 0.99;
      cd.skypeCard.position.set(
        CARDS.skypeCard.c.x + slideOut * 0.55,
        CARDS.skypeCard.c.y + (1 - dropP) * 0.42 + bounceY,
        CARDS.skypeCard.c.z + slideOut * 0.18
      );
      const sScale = 1 - slideOut * 0.92;
      cd.skypeCard.scale.setScalar(Math.max(0.01, sScale));
    }

    // 6. Voxel Buddy Mascot across Beats 2 -> 3 -> 4
    {
      let bPos = at('msnCard', 360, 380, TOP);
      let vis = false;
      let e = 1, hinge = 1, sq = 1, yaw = -0.15, tiltZ = 0, scale = 1;
      let blink = (t % 2.2) < 0.12;

      if (t >= T.buddyPop && t < 12.65) {
        vis = true;
        const P0 = pop(t, T.buddyPop, 0.4, 0.05);
        const bb = beatBounce(t, T.buddyPop + 0.45, 12.6, 0.014);
        bPos = at('msnCard', 360, 380, TOP).add(V(0, P0.y + bb.y, 0));
        e = P0.e;
        hinge = P0.hinge;
        sq = P0.sq * bb.sq;
        yaw = -0.18;
      } else if (t >= 12.65 && t < 18.45) {
        vis = true;
        const pMove = ss(seg(t, 12.65, 13.0));
        const p1 = at('msnCard', 360, 380, TOP);
        const p2 = at('nudgeCard', 325, 360, TOP);
        bPos = p1.lerp(p2, pMove);
        bPos.y += 0.06 * arc(pMove);
        const bb = beatBounce(t, 13.05, T.statusFlip, 0.011);
        bPos.y += bb.y;
        sq = bb.sq;
        // Double-buzz squint & playful rattle
        for (const ts of [T.dblBuzz1, T.dblBuzz2]) {
          const dt = t - ts;
          if (dt > 0 && dt < 0.4) {
            tiltZ += 0.28 * Math.sin(dt * 42) * Math.exp(-dt * 5);
            blink = true;
          }
        }
        // Ducks playfully on Appear Offline
        const duck = ss(seg(t, T.statusFlip + 0.1, T.statusFlip + 0.5));
        sq *= 1 - 0.32 * duck;
        yaw = -0.15 - 0.45 * duck;
      } else if (t >= 18.45 && t < 26.8) {
        vis = true;
        const pMove = ss(seg(t, 18.45, 18.9));
        const p2 = at('nudgeCard', 325, 360, TOP);
        const p3 = at('scaleCard', 380, 245, TOP);
        bPos = p2.lerp(p3, pMove);
        bPos.y += 0.06 * arc(pMove);
        // Gentle reverse pop when 2013 Signed Out triggers
        const rev = ss(seg(t, T.signedOut + 0.15, T.signedOut + 0.8));
        hinge = 1 - rev;
        e = 1 - 0.85 * rev;
        scale = 1 - ss(seg(t, 26.0, 26.7));
        yaw = 0.12;
      }

      buddy.blink(blink);
      buddy.set({ pos: bPos, vis, e, hinge, sq, yaw, tiltX: -0.36 * clamp(hinge), tiltZ, scale });
    }

    // 7. Route dots draw smoothly from Beat 2 onwards and dim gently in Beat 5
    {
      const loopFade = 1 - ss(seg(t, 26.2, 27.2));
      routeIdx.forEach((k, j) => {
        const appear = back(seg(t, 3.0 + (j / routeIdx.length) * 3.8, 3.2 + (j / routeIdx.length) * 3.8), 1.8);
        const s = appear * loopFade;
        m4.compose(rp[k], q.identity(), V(1, 1, 1).multiplyScalar(Math.max(1e-4, s)));
        routeMesh.setMatrixAt(j, m4);
      });
      routeMesh.instanceMatrix.needsUpdate = true;
      routeMesh.material.emissiveIntensity =
        0.35 * Math.max(0, 1 - Math.abs(t - (T.counter0 + T.counter1) / 2) / 1.4);
    }

    // 8. 3D Vibration Arcs (chatMain Beat 1 & nudgeCard Beat 3) + Expanding Impact Rings
    vibMain.forEach(({ m, sd, n }) => {
      const d = t - T.nudgeShake1 - n * 0.07;
      const d2 = t - T.nudgeShake2 - n * 0.06;
      const active = (d > 0 && d < 0.78) ? d : (d2 > 0 && d2 < 0.55) ? d2 : -1;
      m.visible = active >= 0;
      if (m.visible) {
        m.scale.setScalar(0.85 + 0.65 * active);
        m.position.copy(at('chatMain', sd > 0 ? 412 + active * 46 : -32 - active * 46, 200, 0.012));
      }
    });

    vibNudge.forEach(({ m, sd, n }) => {
      const d1 = t - T.dblBuzz1 - n * 0.05;
      const d2 = t - T.dblBuzz2 - n * 0.05;
      const active = (d1 > 0 && d1 < 0.45) ? d1 : (d2 > 0 && d2 < 0.5) ? d2 : -1;
      m.visible = active >= 0;
      if (m.visible) {
        m.scale.setScalar(0.85 + 0.6 * active);
        m.position.copy(at('nudgeCard', sd > 0 ? 412 + active * 40 : -32 - active * 40, 240, 0.012));
      }
    });

    rings.forEach(({ m, r }) => {
      const d = t - r.t;
      const on = d > 0 && d < 0.95;
      m.visible = on;
      if (on) {
        m.scale.setScalar(0.18 + d * 0.56);
        m.material.opacity = 0.55 * (1 - d / 0.95);
      }
    });
  };
}
