// Silicon Sagas — The Buzz That Ruled the 2000s (Yahoo Messenger 1998-2018)
// Native 9:16 (1080x1920) 30fps Tabletop App Flythrough in warm cream (#FAF7F2), plum (#6001D2), and classic yellow smiley (#F59E0B).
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

// Beat timestamps driven by Whisper-verified VO clock
export const T = {
  click: BEATS.hookClick,            // 0.03s Frame-1 CTRL+G press
  buzzShake1: 0.03,
  buzzWord: BEATS.buzzWord,          // ~3.23s spoken "BUZZ"
  launchStart: BEATS.launchStart,    // ~3.90s
  stamp1998: BEATS.stamp1998,        // ~4.17s
  buddyPop: 7.20,
  statMusic: 7.70,
  statBrb: 8.05,
  statInv: 8.40,
  loudBuzz: BEATS.loudBuzz,          // ~10.88s
  tabsPop: 9.85,
  scaleStart: BEATS.scaleStart,      // ~12.71s
  cnt6bStart: 12.60,
  cnt6bLock: 13.70,                  // locks onto "6 BILLION+ MESSAGES / MONTH (2001)"
  cnt122Start: 14.00,
  cnt122Lock: 15.20,                 // locks onto "122.6M PEAK USERS"
  teensStart: BEATS.teensStart,      // ~18.60s
  oilFlip: BEATS.oilFlip,            // ~20.55s right after 0.52s ellipsis pause!
  farewellFocus: 22.40,
  signoutTone: BEATS.signoutTone,    // ~23.30s
  buddySleep: 24.10,
  loopStart: BEATS.loopStart,        // ~25.38s
};

export const MAT = [3.24, 3.24];

export const CARDS = {
  chatMain:   { c: V(0.00, 0, 1.12),   w: 0.44, h: 0.42, yaw: -0.02 },
  launchCard: { c: V(0.68, 0.024, 0.44), w: 0.44, h: 0.25, yaw: 0.05 },
  buddyCard:  { c: V(0.76, 0, -0.26),  w: 0.42, h: 0.52, yaw: -0.04 },
  scaleCard:  { c: V(0.04, 0, -0.96),  w: 0.46, h: 0.52, yaw: 0.02 },
  farewell:   { c: V(-0.76, 0, -0.01), w: 0.44, h: 0.23, yaw: -0.02 },
};

const FLIP_BASE = { x: -0.78, z: [-0.54, -0.39, -0.24], w: 0.44, h: 0.142, thick: 0.008, yaw: 0.03 };

export const at = (n, u, v, y = TOP) => {
  const d = CARDS[n];
  return V(u / 1000 - d.w / 2, y, v / 1000 - d.h / 2)
    .applyAxisAngle(YAX, d.yaw)
    .add(d.c);
};

// ── Original pixel-art voxel cast (16x16 Yellow Smiley Buddy + 12x14 Gold Oil Drop) ──
const SMILEY_ART = [
  '.....YYYYYY.....',
  '...YYYYYYYYYY...',
  '..YYYGGYYGGYYY..',
  '..YYGGGGGGGGYY..',
  '..YYGGKKGGKKYY..',
  '..YYGGKKGGKKYY..',
  '..YYYYYYYYYYYY..',
  '..YYKYYYYYYKYY..',
  '...YYKKKKKKYY...',
  '....YYYYYYYY....',
  '....PPPPPPPP....',
  '..PPPPWWWWPPPP..',
  '..PPPYYYYYYPPP..',
  '...PPPPPPPPPP...',
  '...PPP....PPP...',
  '...KKK....KKK...',
];
const SMILEY_PAL = { Y: '#F59E0B', G: '#FDE68A', W: '#FFFDF9', P: '#6001D2', K: '#0d0d0d' };

const OIL_ART = [
  '.....GG.....',
  '....GGGG....',
  '....GWWG....',
  '...GGGGGG...',
  '..GGGGGGGG..',
  '..GGKKKKGG..',
  '.GGGKKKKGGG.',
  '.GGGGGGGGGG.',
  '.GGGGGGGGGG.',
  '.GGGGGGGGGG.',
  '..GGGGGGGG..',
  '...GGGGGG...',
];
const OIL_PAL = { G: '#F59E0B', W: '#FEF3C7', K: '#191C28' };

const toArt = (rows, pal) => {
  const cells = [];
  rows.forEach((r, j) =>
    [...r].forEach((ch, i) => {
      if (ch !== '.') cells.push([i, j, pal[ch]]);
    })
  );
  return { w: rows[0].length, h: rows.length, cells };
};

// ── Card 1: Retro 2000s Yahoo Messenger Chat Window (Beat 1 Hook + Beat 5 Loop) ──
function drawChatMain(c, st) {
  const w = 440;
  const h = 420;
  K.winChrome(c, w, h, 'Yahoo! Messenger — skater_99', {
    bar: C.accent,
    barTop: C.plumDark,
    accentLine: C.smiley,
    barH: 40,
    titleSize: 15,
  });

  // Toolbar strip (Buzz!, Smileys, Audibles)
  c.fillStyle = C.faint;
  c.fillRect(10, 42, w - 20, 34);
  c.fillStyle = C.line;
  c.fillRect(10, 76, w - 20, 2);

  // Highlighted Buzz! button when buzzing
  const bz = st.buzz > 0;
  c.fillStyle = bz ? '#FEE2E2' : '#FFFDF9';
  K.rr(c, 20, 46, 86, 26, 7);
  c.fill();
  c.strokeStyle = bz ? C.red : '#B8A8CF';
  c.lineWidth = bz ? 2.2 : 1.5;
  K.rr(c, 20, 46, 86, 26, 7);
  c.stroke();
  K.drawBuzzBolt(c, 35, 59, 14, bz ? C.red : C.accent);
  K.txt(c, 'BUZZ!', 46, 59, { size: 13, wt: 800, font: K.SANS, col: bz ? C.red : C.accent });

  // Mini toolbar pills
  K.drawSmiley(c, 130, 59, 9, { online: true });
  K.txt(c, 'Smiles', 145, 59, { size: 13, wt: 600, font: K.SANS, col: C.mute });
  K.drawMusicNote(c, 212, 59, 13, C.accent);
  K.txt(c, 'Audibles', 226, 59, { size: 13, wt: 600, font: K.SANS, col: C.mute });
  K.txt(c, 'Online', w - 24, 59, { size: 12, wt: 600, font: K.MONO, col: C.green, align: 'right' });

  // Chat log background
  c.fillStyle = '#FFFFFF';
  K.rr(c, 18, 86, w - 36, 232, 10);
  c.fill();
  c.strokeStyle = C.line;
  c.lineWidth = 2;
  K.rr(c, 18, 86, w - 36, 232, 10);
  c.stroke();

  if (st.loopPrompt) {
    // Beat 5 clean waiting chat log (ready to loop into Frame 1)
    K.txt(c, 'skater_99 (8:42 PM):', 32, 114, { size: 14, wt: 700, font: K.SANS, col: C.accent });
    K.txt(c, 'you still awake? check this out...', 32, 142, { size: 18, wt: 600, font: K.SANS, col: C.ink });
    K.txt(c, 'pop_punk_04 (8:43 PM):', 32, 184, { size: 14, wt: 700, font: K.SANS, col: C.smiley });
    K.txt(c, 'yeah!! hit me with a buzz', 32, 212, { size: 18, wt: 600, font: K.SANS, col: C.ink });
    K.txt(c, 'Press CTRL + G to send a BUZZ...', 32, 266, { size: 14, wt: 500, font: K.MONO, col: C.mute });
  } else {
    K.txt(c, 'skater_99 (8:42 PM):', 32, 112, { size: 14, wt: 700, font: K.SANS, col: C.accent });
    K.txt(c, 'hey!! u there?? answer pls', 32, 138, { size: 18, wt: 600, font: K.SANS, col: C.ink });

    if (bz) {
      // Bold red BUZZ!!! flash banner inside chat log
      const pulse = st.flash ? 1 : 0.85;
      c.fillStyle = `rgba(220, 38, 38, ${0.12 * pulse})`;
      K.rr(c, 28, 162, w - 56, 86, 12);
      c.fill();
      c.strokeStyle = C.red;
      c.lineWidth = 3;
      K.rr(c, 28, 162, w - 56, 86, 12);
      c.stroke();
      K.drawBuzzBolt(c, 64, 205, 34, C.red);
      K.txt(c, 'BUZZ!!!', w / 2 + 12, 206, { size: 46, wt: 800, font: K.SANS, col: C.red, align: 'center', ls: 3 });
      K.drawBuzzBolt(c, w - 64, 205, 34, C.red);
      K.txt(c, '<skater_99> sent you a BUZZ!', 32, 278, { size: 15, wt: 700, font: K.MONO, col: C.red });
    } else {
      K.txt(c, 'pop_punk_04 (8:43 PM):', 32, 178, { size: 14, wt: 700, font: K.SANS, col: C.smiley });
      K.txt(c, 'yeah!! hit me with a buzz', 32, 204, { size: 18, wt: 600, font: K.SANS, col: C.ink });
      K.txt(c, 'Press CTRL + G to send a BUZZ...', 32, 266, { size: 14, wt: 500, font: K.MONO, col: C.mute });
    }
  }

  // Input compose box with blinking plum cursor caret
  c.fillStyle = '#FFFDF9';
  K.rr(c, 18, 330, w - 122, 68, 10);
  c.fill();
  c.strokeStyle = bz ? C.red : C.accent;
  c.lineWidth = 2.2;
  K.rr(c, 18, 330, w - 122, 68, 10);
  c.stroke();

  if (st.caret) {
    c.fillStyle = C.accent;
    c.fillRect(34, 349, 4, 30);
  }
  if (!bz && !st.loopPrompt) {
    K.txt(c, 'CTRL+G', 46, 364, { size: 15, wt: 600, font: K.MONO, col: '#B2A8C2' });
  } else if (st.loopPrompt) {
    K.txt(c, 'Type a message...', 46, 364, { size: 16, wt: 500, font: K.SANS, col: '#9B92AC' });
  }

  // Plum Send button
  c.fillStyle = bz ? C.red : C.accent;
  K.rr(c, w - 94, 330, 76, 68, 12);
  c.fill();
  K.txt(c, 'Send', w - 56, 364, { size: 18, wt: 800, font: K.SANS, col: '#FFFDF9', align: 'center' });
}

// ── Card 2a: Floating Launch Timeline Card (Beat 2a) ──
function drawLaunchCard(c) {
  const w = 440;
  const h = 250;
  K.cardBase(c, w, h, 'launch milestone', null, { headH: 60, tagSize: 16, tagCol: C.smiley });
  c.fillStyle = C.plumSoft;
  K.rr(c, 26, 78, 388, 66, 12);
  c.fill();
  K.txt(c, '9 MARCH 1998', 220, 112, { size: 34, wt: 600, font: K.MONO, col: C.accent, align: 'center', ls: 2 });

  K.drawSmiley(c, 58, 186, 22, { online: true });
  K.txt(c, 'YAHOO MESSENGER', 96, 178, { size: 28, wt: 800, font: K.SANS, col: C.ink });
  K.txt(c, 'Born as Yahoo Pager · Instant ID hangout', 96, 210, { size: 15, wt: 500, font: K.SANS, col: C.mute });
}

// ── Card 2b: Glowing Yellow Smiley Buddy List (Beat 2b) ──
function drawBuddyCard(c, st) {
  const w = 420;
  const h = 520;
  K.winChrome(c, w, h, 'Yahoo! Buddy List', {
    bar: C.accent,
    barTop: C.plumDark,
    accentLine: C.smiley,
    barH: 42,
    titleSize: 16,
  });

  // Glowing golden smiley profile header
  c.fillStyle = C.goldSoft;
  K.rr(c, 18, 54, w - 36, 74, 14);
  c.fill();
  c.strokeStyle = C.smiley;
  c.lineWidth = 2.5;
  K.rr(c, 18, 54, w - 36, 74, 14);
  c.stroke();
  K.drawSmiley(c, 56, 91, 24, { online: true });
  K.txt(c, 'my_yahoo_id', 94, 79, { size: 20, wt: 800, font: K.SANS, col: C.ink });
  K.txt(c, 'Available · 2000s Hangout', 94, 105, { size: 13, wt: 600, font: K.MONO, col: C.accent });

  // Buddy rows
  K.tag(c, 'online friends (5)', 22, 152, 14, C.accent, C.mute);
  const rows = [
    ['skater_99', 'Listening to: Linkin Park', 1],
    ['dj_sunny2k', 'BRB — grabbin snacks', 1],
    ['pixel_kat', 'Invisible mode ON', 0],
    ['neon_mike', 'In #2000s-Pop room', 1],
    ['sarah_vibe', 'BUZZ me if online!', 1],
  ];
  rows.forEach(([name, status, on], idx) => {
    const ry = 180 + idx * 62;
    const popOn = st.popCount > idx;
    c.fillStyle = idx === 4 && st.buzzFlash ? '#FEE2E2' : '#FAF7F2';
    K.rr(c, 18, ry, w - 36, 52, 10);
    c.fill();
    c.strokeStyle = idx === 4 && st.buzzFlash ? C.red : C.line;
    c.lineWidth = 1.6;
    K.rr(c, 18, ry, w - 36, 52, 10);
    c.stroke();

    K.drawSmiley(c, 44, ry + 26, 13, { online: popOn && on });
    K.txt(c, name, 68, ry + 18, { size: 17, wt: 700, font: K.SANS, col: C.ink });
    K.txt(c, status, 68, ry + 38, { size: 12, wt: 500, font: K.SANS, col: idx === 4 && st.buzzFlash ? C.red : C.mute });
  });
}

// ── Card 3: Scale Peak Card (Beat 3) ──
function drawScaleCard(c, st) {
  const w = 460;
  const h = 520;
  K.cardBase(c, w, h, 'global scale peak', 'Messages & Monthly Users', { headH: 86, tagCol: C.accent });

  // Top Metric Box: 6 BILLION+ MESSAGES / MONTH (2001)
  c.fillStyle = C.plumSoft;
  K.rr(c, 22, 100, w - 44, 120, 14);
  c.fill();
  c.strokeStyle = C.accent;
  c.lineWidth = 2.4;
  K.rr(c, 22, 100, w - 44, 120, 14);
  c.stroke();

  K.txt(c, st.msgMain || '0.0 BILLION+', w / 2, 142, { size: 40, wt: 800, font: K.SANS, col: C.accent, align: 'center' });
  K.txt(c, st.msgSub || 'MESSAGES / MONTH (2001)', w / 2, 188, { size: 18, wt: 600, font: K.MONO, col: C.ink, align: 'center', ls: 1 });

  // Middle Chart Footprint (5 bars rise out of these pads)
  c.fillStyle = '#F7F3FB';
  K.rr(c, 22, 236, w - 44, 132, 12);
  c.fill();
  c.strokeStyle = C.line;
  c.lineWidth = 1.8;
  K.rr(c, 22, 236, w - 44, 132, 12);
  c.stroke();

  const yrs = ['1998', '2001', '2004', '2007', 'PEAK'];
  yrs.forEach((yr, i) => {
    const bx = 68 + i * 81;
    c.fillStyle = '#E6DFEF';
    K.rr(c, bx - 18, 258, 36, 74, 8);
    c.fill();
    K.txt(c, yr, bx, 350, { size: 13, wt: 600, font: K.MONO, col: i === 4 ? C.accent : C.mute, align: 'center' });
  });

  // Bottom Metric Box: 122.6M PEAK USERS
  c.fillStyle = C.goldSoft;
  K.rr(c, 22, 384, w - 44, 114, 14);
  c.fill();
  c.strokeStyle = C.smiley;
  c.lineWidth = 2.6;
  K.rr(c, 22, 384, w - 44, 114, 14);
  c.stroke();

  K.drawSmiley(c, 64, 441, 22, { online: true });
  K.txt(c, st.usrMain || '0.0M', 100, 426, { size: 42, wt: 800, font: K.SANS, col: C.ink });
  K.txt(c, 'PEAK USERS', 102, 468, { size: 20, wt: 600, font: K.MONO, col: '#92400E', ls: 2 });
}

// ── Card 4a Front: Teen Chat Rooms (before 180° flip) ──
function drawFlipFront(c, idx, dimmed) {
  const w = 440;
  const h = 142;
  const bg = dimmed ? '#EDEAE4' : C.pastels[idx % C.pastels.length];
  K.cardBase(c, w, h, null, null, { bg, rule: dimmed ? '#CBC4BA' : '#C8BFE0', radius: 14 });
  const rooms = [
    ['#Teen-Chat-2000s', 'Rooms emptying out...', 'AWAY'],
    ['#Music-Lounge', 'Teens logging off', '0 ACTIVE'],
    ['#After-School', 'Status: Idle...', 'OFFLINE'],
  ];
  const [name, desc, badge] = rooms[idx];
  K.drawSmiley(c, 42, h / 2, 18, { online: !dimmed, mood: dimmed ? 'sleep' : 'happy' });
  K.txt(c, name, 76, 52, { size: 23, wt: 800, font: K.SANS, col: dimmed ? C.mute : C.ink });
  K.txt(c, desc, 76, 92, { size: 16, wt: 500, font: K.SANS, col: C.mute });

  c.fillStyle = dimmed ? '#DDD7CE' : '#FFFDF9';
  K.rr(c, w - 122, 48, 102, 44, 10);
  c.fill();
  K.txt(c, badge, w - 71, 70, { size: 14, wt: 600, font: K.MONO, col: dimmed ? '#7B7485' : C.accent, align: 'center' });
}

// ── Card 4a Back: Sleek Commodity Desk Ticker Cards (after 180° flip) ──
function drawFlipBack(c, idx) {
  const w = 440;
  const h = 142;
  K.cardBase(c, w, h, null, null, { bg: C.slate, rule: C.smiley, dark: true, radius: 14 });

  if (idx === 0) {
    // Card 0: Headline verification stamp
    c.fillStyle = C.smiley;
    K.rr(c, 22, 22, 84, 30, 8);
    c.fill();
    K.txt(c, '2016', 64, 37, { size: 18, wt: 700, font: K.MONO, col: C.slate, align: 'center' });
    K.drawOilDrop(c, w - 40, 38, 22, C.smiley);
    K.txt(c, 'ENERGY DESK', 120, 37, { size: 15, wt: 600, font: K.MONO, col: C.gold, ls: 2 });
    K.txt(c, 'STILL USED BY', 24, 80, { size: 22, wt: 700, font: K.SANS, col: C.slateMute });
    K.txt(c, 'GLOBAL OIL TRADERS', 24, 114, { size: 29, wt: 800, font: K.SANS, col: C.slateInk, ls: 0.5 });
  } else if (idx === 1) {
    K.txt(c, 'COMMODITY TICKER · LIVE', 24, 30, { size: 14, wt: 600, font: K.MONO, col: C.gold, ls: 2 });
    c.fillStyle = C.slateCard;
    K.rr(c, 22, 52, 190, 68, 10);
    c.fill();
    K.txt(c, 'WTI CRUDE', 34, 72, { size: 13, wt: 600, font: K.MONO, col: C.slateMute });
    K.txt(c, '$48.20  +1.4%', 34, 100, { size: 18, wt: 700, font: K.MONO, col: '#4ADE80' });

    c.fillStyle = C.slateCard;
    K.rr(c, 226, 52, 192, 68, 10);
    c.fill();
    K.txt(c, 'BRENT SEA', 238, 72, { size: 13, wt: 600, font: K.MONO, col: C.slateMute });
    K.txt(c, '$50.15  +1.8%', 238, 100, { size: 18, wt: 700, font: K.MONO, col: C.gold });
  } else {
    K.txt(c, 'LDN_OIL_DESK  ·  YAHOO IM', 24, 32, { size: 14, wt: 600, font: K.MONO, col: C.gold, ls: 1.5 });
    K.txt(c, 'BID 50K BBL OCT BRENT', 24, 74, { size: 24, wt: 800, font: K.SANS, col: C.slateInk });
    K.txt(c, 'DEAL CLOSED ON MESSENGER', 24, 110, { size: 15, wt: 600, font: K.MONO, col: '#4ADE80' });
    K.tick(c, w - 42, 92, 22, '#4ADE80', 5);
  }
}

// ── Card 4b: Warm 2018 Farewell Card ──
function drawFarewellCard(c) {
  const w = 440;
  const h = 230;
  K.cardBase(c, w, h, 'status: signed out', null, { bg: '#FFFBF2', headH: 56, tagSize: 15, tagCol: '#9CA3AF', rule: '#DFD2BD' });
  K.drawSmiley(c, 64, 114, 26, { online: false, mood: 'sleep' });
  K.txt(c, '17 JULY 2018', 112, 108, { size: 34, wt: 700, font: K.MONO, col: C.accent, ls: 1.5 });
  K.txt(c, 'SIGNED OFF AFTER 20 YEARS', 220, 184, { size: 25, wt: 800, font: K.SANS, col: C.ink, align: 'center' });
}

export function build(ctx) {
  const { world, ev } = ctx;
  const scene = world.scene;
  ctx.fx = { flash: 0 };

  const mat = (col, r = 0.5, extra = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: r, ...extra });

  // Cards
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

  mk('chatMain', drawChatMain, { buzz: 0, flash: 0, caret: 1, loopPrompt: 0 }, 0.008);
  mk('launchCard', drawLaunchCard, {}, 0.007);
  mk('buddyCard', drawBuddyCard, { popCount: 0, buzzFlash: 0 }, 0.007);
  mk('scaleCard', drawScaleCard, { msgMain: '0.0 BILLION+', msgSub: 'MESSAGES / MONTH (2001)', usrMain: '0.0M' }, 0.007);
  mk('farewell', drawFarewellCard, {}, 0.007);

  // 3 Double-Sided Flipping Cards (Teen Chat Front <-> 2016 Oil-Trader Back)
  const flipCards = FLIP_BASE.z.map((zPos, idx) => {
    const [fc, fx] = K.canvas(FLIP_BASE.w * 1000, FLIP_BASE.h * 1000, 3.2);
    const [bc, bx] = K.canvas(FLIP_BASE.w * 1000, FLIP_BASE.h * 1000, 3.2);
    drawFlipFront(fx, idx, false);
    drawFlipBack(bx, idx);
    const g = card(world, fc, FLIP_BASE.w, FLIP_BASE.h, FLIP_BASE.thick, bc);
    g.position.set(FLIP_BASE.x, 0, zPos);
    g.rotation.y = FLIP_BASE.yaw;
    scene.add(g);
    return { g, fx, idx, dimState: false, zPos };
  });

  // 3D Mechanical CTRL + G Keycaps docked below chatMain
  const keyDock = new THREE.Group();
  keyDock.position.copy(at('chatMain', 220, 466, 0));
  keyDock.rotation.y = CARDS.chatMain.yaw;
  scene.add(keyDock);

  const mkKey = (label, xOff, w) => {
    const g = new THREE.Group();
    g.position.set(xOff, 0, 0);
    const base = new THREE.Mesh(rbox(w + 0.012, 0.010, 0.072, 0.004), mat('#D7CFE2', 0.72));
    base.position.y = 0.005;
    base.castShadow = base.receiveShadow = true;
    g.add(base);

    const cap = new THREE.Group();
    const body = new THREE.Mesh(rbox(w, 0.022, 0.060, 0.006), mat('#FFFDF9', 0.42));
    body.position.y = 0.016;
    body.castShadow = body.receiveShadow = true;
    cap.add(body);

    const [kc, kx] = K.canvas(Math.round(w * 1000), 60, 3);
    kx.fillStyle = '#FFFDF9';
    K.rr(kx, 0, 0, Math.round(w * 1000), 60, 8);
    kx.fill();
    kx.strokeStyle = C.accent;
    kx.lineWidth = 3;
    K.rr(kx, 3, 3, Math.round(w * 1000) - 6, 54, 6);
    kx.stroke();
    K.txt(kx, label, (w * 1000) / 2, 31, { size: 26, wt: 700, font: K.MONO, col: C.accent, align: 'center' });
    const top = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.90, 0.052),
      new THREE.MeshStandardMaterial({ map: world.tex(kc), roughness: 0.55, transparent: true })
    );
    top.rotation.x = -Math.PI / 2;
    top.position.y = 0.0273;
    cap.add(top);

    g.add(cap);
    keyDock.add(g);
    return { g, cap };
  };
  const keyCtrl = mkKey('CTRL', -0.084, 0.105);
  const keyG = mkKey('G', 0.072, 0.074);
  const keyPlus = pill(world, '+', { bg: C.smiley, fg: C.ink, h: 0.026, size: 36, font: K.MONO, wt: 700 });

  // 3D Chat-Room Tabs popping out from buddyCard's right edge
  const tabDefs = ['#2000s-Pop', '#Teen-Chat', '#Late-Night'];
  const chatTabs = tabDefs.map((label, idx) => {
    const [tc, tx] = K.canvas(180, 56, 3);
    tx.fillStyle = idx === 1 ? C.smiley : C.accent;
    K.rr(tx, 0, 0, 180, 56, 12);
    tx.fill();
    K.txt(tx, label, 90, 28, { size: 22, wt: 700, font: K.SANS, col: idx === 1 ? C.ink : '#FFFDF9', align: 'center' });
    const m = card(world, tc, 0.16, 0.050, 0.005);
    m.rotation.y = CARDS.buddyCard.yaw;
    scene.add(m);
    return { m, idx };
  });

  // 3 Custom Status Bubbles around buddyCard (castShadow disabled per STYLE.md)
  const mkStatusBubble = (text, iconFn, bgCol, fgCol, iconCol) => {
    const [cvB, cxB] = K.canvas(260, 68, 3);
    cxB.fillStyle = bgCol;
    K.rr(cxB, 4, 4, 252, 60, 30);
    cxB.fill();
    cxB.strokeStyle = C.accent;
    cxB.lineWidth = 3;
    K.rr(cxB, 5.5, 5.5, 249, 57, 29);
    cxB.stroke();
    iconFn(cxB, 34, 34, 22, iconCol);
    K.txt(cxB, text, 56, 35, { size: 22, wt: 700, font: K.SANS, col: fgCol });
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.21, 0.055),
      new THREE.MeshStandardMaterial({ map: world.tex(cvB), transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, roughness: 0.65 })
    );
    mesh.castShadow = false;
    mesh.face = cam => mesh.quaternion.copy(cam.quaternion);
    scene.add(mesh);
    return mesh;
  };
  const bblMusic = mkStatusBubble('Listening to...', K.drawMusicNote, '#FFFDF9', C.ink, C.accent);
  const bblBrb = mkStatusBubble('BRB', K.drawClockIcon, C.goldSoft, C.ink, '#B45309');
  const bblInv = mkStatusBubble('Invisible', K.drawGhostEye, C.plumSoft, C.accent, C.accent);

  // Soft warm afternoon 4-pane window light patches under the cards
  {
    const [wc, wx] = K.canvas(512, 512, 1);
    wx.filter = 'blur(26px)';
    wx.fillStyle = 'rgba(255, 232, 185, 1)';
    for (const [ax, ay] of [[58, 58], [268, 58], [58, 268], [268, 268]]) wx.fillRect(ax, ay, 184, 184);
    wx.filter = 'none';
    const lm = new THREE.MeshBasicMaterial({ map: world.tex(wc), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    for (const [px, pz, s, r] of [[0.06, 0.95, 1.15, 0.42], [0.72, -0.05, 1.10, 0.48], [-0.42, -0.58, 1.25, 0.35]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * 0.8), lm);
      m.rotation.set(-Math.PI / 2, 0, r);
      m.position.set(px, 0.0003, pz);
      m.renderOrder = 1;
      scene.add(m);
    }
  }

  // Tactile sunlit desk props around the edges
  {
    const pen = new THREE.Group();
    const pBody = new THREE.Mesh(new THREE.CylinderGeometry(0.0068, 0.0068, 0.16, 20), mat(C.accent, 0.35));
    pBody.rotation.z = Math.PI / 2;
    pen.add(pBody);
    const pTip = new THREE.Mesh(new THREE.ConeGeometry(0.0068, 0.022, 20), mat('#D5DCE4', 0.3, { metalness: 0.6 }));
    pTip.rotation.z = -Math.PI / 2;
    pTip.position.x = 0.091;
    pen.add(pTip);
    pen.position.set(-0.46, 0.0068, 1.32);
    pen.rotation.y = 0.62;
    pen.traverse(o => (o.castShadow = true));
    scene.add(pen);

    for (let i = 0; i < 4; i++) {
      const n = new THREE.Mesh(rbox(0.11, 0.0018, 0.11, 0.002), mat(i === 3 ? '#FCD34D' : C.smiley, 0.84));
      n.position.set(0.48, 0.0009 + i * 0.0018, 1.24);
      n.rotation.y = -0.22 + i * 0.03;
      n.castShadow = n.receiveShadow = true;
      scene.add(n);
    }

    const mug = new THREE.Group();
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.10, 36, 1, true), mat('#FFF9EE', 0.45, { side: THREE.DoubleSide }));
    cup.position.y = 0.05;
    mug.add(cup);
    const bot = new THREE.Mesh(new THREE.CircleGeometry(0.048, 36), mat('#FFF9EE', 0.45));
    bot.rotation.x = -Math.PI / 2;
    bot.position.y = 0.002;
    mug.add(bot);
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.049, 36), mat('#5C3A21', 0.25));
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.y = 0.085;
    mug.add(coffee);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.007, 12, 24, Math.PI), mat('#FFF9EE', 0.45));
    handle.rotation.z = -Math.PI / 2;
    handle.position.set(0.052, 0.05, 0);
    mug.add(handle);
    mug.position.set(1.18, 0, 0.16);
    mug.rotation.y = 2.1;
    mug.traverse(o => (o.castShadow = o.receiveShadow = true));
    scene.add(mug);

    const er = new THREE.Mesh(rbox(0.054, 0.014, 0.024, 0.004), mat('#F9A8D4', 0.72));
    er.position.set(-0.36, 0.007, -0.78);
    er.rotation.y = 0.44;
    er.castShadow = true;
    scene.add(er);
  }

  // Plum dotted route connecting stations counter-clockwise
  const ROUTE = [
    at('chatMain', 440, 220, 0),
    V(0.46, 0, 0.72),
    at('launchCard', 220, 260, 0),
    at('launchCard', 380, 0, 0),
    at('buddyCard', 200, 520, 0),
    at('buddyCard', 210, 0, 0),
    V(0.46, 0, -0.78),
    at('scaleCard', 460, 240, 0),
    at('scaleCard', 0, 260, 0),
    V(-0.44, 0, -0.72),
    V(-0.78, 0, -0.58),
  ];
  const route = new THREE.CatmullRomCurve3(ROUTE.map(p => V(p.x, 0.0018, p.z)));
  const NR = 110;
  const rp = [...Array(NR)].map((_, k) => route.getPointAt((k + 0.5) / NR));
  const dotGeo = new THREE.CylinderGeometry(0.0066, 0.0066, 0.0024, 16);
  const routeMesh = new THREE.InstancedMesh(
    dotGeo,
    new THREE.MeshStandardMaterial({ color: C.accent, roughness: 0.45, emissive: C.accent, emissiveIntensity: 0.15 }),
    NR
  );
  routeMesh.castShadow = true;
  scene.add(routeMesh);

  // Comic BUZZ motion arcs + lightning bolts + impact ring around chatMain
  const buzzArcs = [-1, 1].flatMap(sd =>
    [0, 1, 2].map(n => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.045 + n * 0.025, 0.0042, 8, 24, 1.35), mat(n === 1 ? C.smiley : C.red, 0.35));
      m.rotation.set(-Math.PI / 2, 0, sd > 0 ? -0.68 : Math.PI - 0.68);
      m.position.copy(at('chatMain', sd > 0 ? 470 : -30, 210, 0.015));
      scene.add(m);
      return { m, sd, n };
    })
  );
  const buzzRing = new THREE.Mesh(
    new THREE.RingGeometry(0.97, 1.0, 96),
    new THREE.MeshBasicMaterial({ color: C.red, transparent: true, depthWrite: false, fog: false })
  );
  buzzRing.rotation.x = -Math.PI / 2;
  buzzRing.position.set(CARDS.chatMain.c.x, 0.0008, CARDS.chatMain.c.z);
  buzzRing.renderOrder = 2;
  scene.add(buzzRing);

  const scaleRing = new THREE.Mesh(
    new THREE.RingGeometry(0.97, 1.0, 96),
    new THREE.MeshBasicMaterial({ color: C.smiley, transparent: true, depthWrite: false, fog: false })
  );
  scaleRing.rotation.x = -Math.PI / 2;
  scaleRing.position.set(CARDS.scaleCard.c.x, 0.0008, CARDS.scaleCard.c.z);
  scaleRing.renderOrder = 2;
  scene.add(scaleRing);

  // 36 Cascading pastel paper message cards (Beat 3)
  const CASCADE_N = 36;
  const msgCards = [...Array(CASCADE_N)].map((_, k) => {
    const col = C.pastels[k % C.pastels.length];
    const [mc, mx] = K.canvas(120, 72, 1.5);
    mx.fillStyle = col;
    K.rr(mx, 0, 0, 120, 72, 10);
    mx.fill();
    mx.strokeStyle = k % 3 === 0 ? C.accent : '#C9BFD8';
    mx.lineWidth = 3;
    K.rr(mx, 2, 2, 116, 68, 9);
    mx.stroke();
    mx.fillStyle = k % 2 === 0 ? C.accent : C.smiley;
    K.rr(mx, 12, 16, 48, 10, 4);
    mx.fill();
    mx.fillStyle = '#9D93AE';
    K.rr(mx, 12, 36, 92, 8, 4);
    mx.fill();
    K.rr(mx, 12, 50, 68, 8, 4);
    mx.fill();
    const m = card(world, mc, 0.090, 0.054, 0.003);
    scene.add(m);
    return {
      m,
      phase: k / CASCADE_N,
      lane: (hash(k * 3.7) - 0.5) * 0.22,
      rotY: (hash(k * 5.9) - 0.5) * 0.65,
      hAmp: 0.05 + hash(k * 9.1) * 0.08,
    };
  });

  // 5 Extruded 3D Bars on scaleCard
  const barTargets = [0.016, 0.036, 0.056, 0.072, 0.095];
  const barCols = ['#9333EA', '#7C3AED', C.accent, C.accent, C.smiley];
  const bars = barTargets.map((th, i) => {
    const m = new THREE.Mesh(
      rbox(0.032, 1.0, 0.032, 0.005),
      mat(barCols[i], 0.42, i === 4 ? { emissive: C.smiley, emissiveIntensity: 0.16 } : {})
    );
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    return { m, th, i };
  });

  // Voxel Cast: Yellow Smiley Buddy & Gold Oil Drop
  const smileyBuddy = makeMonster(toArt(SMILEY_ART, SMILEY_PAL), 0.0066, 'smiley', 0.9);
  const oilDrop = makeMonster(toArt(OIL_ART, OIL_PAL), 0.0062, 'oil', 0.9);
  scene.add(smileyBuddy.root, oilDrop.root);

  // Key spatial anchor positions
  const PL = {
    buddyStart: at('buddyCard', 475, 455, 0),
    scaleCrest: at('scaleCard', 392, 295, TOP + 0.096),
    twistWatch: V(-0.48, 0, -0.39),
    farewellRest: V(-0.47, 0, -0.01),
    oilSpot: V(-0.48, 0, -0.39),
  };

  // ── Verified On-Screen Texts for readcheck.mjs & Facebook Reels Safe-Zone Subcheck ──
  const uv = (n, u0, v0, u1, v1, y = TOP) => () => [
    at(n, u0, v0, y),
    at(n, u1, v0, y),
    at(n, u0, v1, y),
    at(n, u1, v1, y),
  ];
  const planeBox = (mesh, w, h) => () => {
    mesh.updateMatrixWorld();
    const hw = w / 2;
    const hh = h / 2;
    return [V(-hw, -hh, 0), V(hw, -hh, 0), V(-hw, hh, 0), V(hw, hh, 0)].map(p => p.applyMatrix4(mesh.matrixWorld));
  };
  const flipBox = (fc, u0, v0, u1, v1) => () => {
    fc.g.updateMatrixWorld();
    const hw = FLIP_BASE.w / 2;
    const hh = FLIP_BASE.h / 2;
    const y = FLIP_BASE.thick / 2;
    return [
      V(u0 / 1000 - hw, y, v0 / 1000 - hh),
      V(u1 / 1000 - hw, y, v0 / 1000 - hh),
      V(u0 / 1000 - hw, y, v1 / 1000 - hh),
      V(u1 / 1000 - hw, y, v1 / 1000 - hh),
    ].map(p => p.applyMatrix4(fc.g.matrixWorld));
  };

  ctx.read = [
    ['launch', '9 MARCH 1998 — YAHOO MESSENGER', 3.70, 7.02, uv('launchCard', 24, 70, 416, 224, TOP)],
    ['stat-music', 'Listening to...', T.statMusic + 0.25, 11.75, planeBox(bblMusic, 0.21, 0.055)],
    ['stat-brb', 'BRB', T.statBrb + 0.25, 11.75, planeBox(bblBrb, 0.21, 0.055)],
    ['stat-inv', 'Invisible', T.statInv + 0.25, 11.75, planeBox(bblInv, 0.21, 0.055)],
    ['cnt-6b', '6 BILLION+ MESSAGES / MONTH (2001)', T.cnt6bLock + 0.05, 18.00, uv('scaleCard', 26, 104, 434, 214, TOP)],
    ['cnt-122m', '122.6M PEAK USERS', T.cnt122Lock + 0.05, 18.00, uv('scaleCard', 34, 388, 424, 492, TOP)],
    ['oil-2016', '2016: STILL USED BY GLOBAL OIL TRADERS', T.oilFlip + 0.40, 24.75, flipBox(flipCards[0], 20, 18, 420, 132)],
    ['bye-date', '17 JULY 2018', 22.45, 25.50, uv('farewell', 96, 80, 360, 140, TOP)],
    ['bye-sub', 'SIGNED OFF AFTER 20 YEARS', 22.45, 25.50, uv('farewell', 30, 154, 410, 212, TOP)],
  ];

  // ── Sound Events (foley.py reads these exact timestamps) ──
  ev.push(
    { t: 0.02, type: 'key_press' },
    { t: 0.03, type: 'buzz_rattle', amp: 1.0 },
    { t: T.buzzWord, type: 'buzz_rattle', amp: 0.65 },
    { t: T.stamp1998, type: 'stamp_pop' },
    { t: T.buddyPop, type: 'smiley_pop' },
    { t: T.statMusic, type: 'status_chime', k: 0 },
    { t: T.statBrb, type: 'status_chime', k: 1 },
    { t: T.statInv, type: 'status_chime', k: 2 },
    { t: T.tabsPop, type: 'tab_pop', k: 0 },
    { t: T.tabsPop + 0.24, type: 'tab_pop', k: 1 },
    { t: T.tabsPop + 0.48, type: 'tab_pop', k: 2 },
    { t: T.loudBuzz, type: 'buzz_rattle', amp: 0.50 },
    ...[0, 1, 2, 3, 4, 5].map(k => ({ t: T.scaleStart + k * 0.22, type: 'cascade_tick', k })),
    ...[0, 1, 2, 3, 4, 5].map(k => ({ t: T.cnt6bStart + k * 0.16, type: 'counter_tick', k })),
    { t: T.cnt122Lock, type: 'peak_chime' },
    { t: T.oilFlip, type: 'card_flip', k: 0 },
    { t: T.oilFlip + 0.11, type: 'card_flip', k: 1 },
    { t: T.oilFlip + 0.22, type: 'card_flip', k: 2 },
    { t: T.oilFlip + 0.42, type: 'ticker_click' },
    { t: T.signoutTone, type: 'signout_chime' },
    { t: T.buddySleep, type: 'buddy_sleep' },
    { t: 26.80, type: 'caret_tick' },
    { t: 28.00, type: 'caret_tick' }
  );

  // Camera Subjects
  Object.assign(ctx.subj, {
    chatMain: () => V(CARDS.chatMain.c.x, 0.02, CARDS.chatMain.c.z - 0.005),
    launchCard: () => V(CARDS.launchCard.c.x, 0.025, CARDS.launchCard.c.z),
    buddyCard: () => V(CARDS.buddyCard.c.x + 0.065, 0.025, CARDS.buddyCard.c.z + 0.01),
    scaleCard: () => V(CARDS.scaleCard.c.x, 0.03, CARDS.scaleCard.c.z + 0.02),
    flipFocus: () => V(FLIP_BASE.x, 0.025, -0.39),
    farewellFocus: () => V(-0.76, 0.02, -0.22),
  });

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();

  return t => {
    // 1. Subtle warm afternoon sun dusk modulation during Beat 4b farewell (restored cleanly by t=27s for loop)
    const duskEnv = seg(t, 22.3, 23.4) * (1 - seg(t, 25.4, 26.8));
    world.sun.intensity = 3.45 - 0.85 * duskEnv;
    world.hemi.intensity = 0.78 - 0.14 * duskEnv;
    ctx.fx.flash = t >= 0.03 && t < 0.24 ? (1 - seg(t, 0.03, 0.24)) * 0.18 : 0;

    // 2. chatMain window: Beat 1 violent BUZZ rattle & Beat 5 clean blinking caret (identical pre-buzz text at t=0 and t=30)
    const inBeat5 = t >= T.loopStart;
    const bz1 = t >= 0.03 && t < 3.45 ? 1 : 0;
    const bz2 = Math.abs(t - T.buzzWord) < 0.30 ? 1 : 0;
    const isBuzz = !inBeat5 && (bz1 || bz2);
    const caretOn = t < 0.03 || t > 29.65 || Math.floor(t * 2.0) % 2 === 0 ? 1 : 0;
    re('chatMain', drawChatMain, {
      buzz: isBuzz ? 1 : 0,
      flash: t >= 0.03 && t < 0.45 ? 1 : 0,
      caret: caretOn,
      loopPrompt: 0,
    });

    // Physical rattle of chatMain card & CTRL+G keycaps
    const sh1 = t > 0.03 && t < 0.88 ? Math.exp(-(t - 0.03) * 4.2) : 0;
    const sh2 = t > T.buzzWord && t < T.buzzWord + 0.48 ? 0.55 * Math.exp(-(t - T.buzzWord) * 5.6) : 0;
    const sh = Math.max(sh1, sh2);
    cd.chatMain.position.set(
      CARDS.chatMain.c.x + (sh ? Math.sin(t * 104) * 0.016 * sh : 0),
      sh ? Math.abs(Math.sin(t * 82)) * 0.005 * sh : 0,
      CARDS.chatMain.c.z + (sh ? Math.cos(t * 92) * 0.008 * sh : 0)
    );
    cd.chatMain.rotation.y = CARDS.chatMain.yaw + (sh ? Math.sin(t * 98) * 0.038 * sh : 0);

    // Keycaps CTRL + G depress sharply on Frame 1 (0.03s) and rebound cleanly before loop end
    const kDown1 = seg(t, 0.00, 0.035) * (1 - eo(seg(t, 0.18, 0.42)));
    const kDown2 = seg(t, T.buzzWord - 0.04, T.buzzWord) * (1 - eo(seg(t, T.buzzWord + 0.12, T.buzzWord + 0.32)));
    const pCtrl = clamp(Math.max(kDown1, kDown2 * 0.7), 0, 1);
    const pG = clamp(Math.max(seg(t, 0.005, 0.04) * (1 - eo(seg(t, 0.20, 0.44))), kDown2), 0, 1);
    keyCtrl.cap.position.y = -0.008 * pCtrl;
    keyG.cap.position.y = -0.008 * pG;
    keyPlus.position.copy(at('chatMain', 222, 466, 0.025));
    keyPlus.face(ctx.camera);

    // Buzz shockwave & 3D comic motion arcs
    const bd = t - 0.03;
    const brOn = bd > 0 && bd < 1.05;
    buzzRing.visible = brOn;
    if (brOn) {
      const s = 0.22 + bd * 0.52;
      buzzRing.scale.setScalar(s);
      buzzRing.material.opacity = 0.62 * (1 - bd / 1.05);
    }
    buzzArcs.forEach(({ m, sd, n }) => {
      const d1 = t - 0.03 - n * 0.06;
      const d2 = t - T.buzzWord - n * 0.05;
      const d = d1 > 0 && d1 < 0.85 ? d1 : d2 > 0 && d2 < 0.55 ? d2 : -1;
      const on = d > 0;
      m.visible = on;
      if (on) {
        m.scale.setScalar(0.85 + d * 0.65);
        m.position.copy(at('chatMain', sd > 0 ? 465 + d * 34 : -25 - d * 34, 210, 0.015));
      }
    });

    // 3. Launch card gentle hover bob
    cd.launchCard.position.y = CARDS.launchCard.c.y + Math.sin(t * 2.2) * 0.003;

    // 4. Buddy card: staggered friend pops + status bubbles + chat tabs
    const popCount = [7.4, 7.65, 7.9, 8.15, 8.4].filter(tp => t >= tp).length;
    re('buddyCard', drawBuddyCard, {
      popCount,
      buzzFlash: Math.abs(t - T.loudBuzz) < 0.45 ? 1 : 0,
    });

    const popScale = (t0, tEnd) => {
      if (t < t0 || t >= tEnd) return 0;
      const pIn = back(seg(t, t0, t0 + 0.26), 2.1);
      const pOut = 1 - ss(seg(t, tEnd - 0.22, tEnd));
      return Math.max(0.001, pIn * pOut);
    };

    const setBbl = (m, t0, u, v, y) => {
      const s = popScale(t0, 12.15);
      m.visible = s > 0.01;
      if (m.visible) {
        m.scale.setScalar(s);
        m.position.copy(at('buddyCard', u, v, y));
        m.face(ctx.camera);
      }
    };
    // Placed along safe outer margins of buddyCard so they never cover buddy rows or right-hand chat tabs
    setBbl(bblMusic, T.statMusic, 95, -44, 0.036);
    setBbl(bblBrb, T.statBrb, 330, -44, 0.036);
    setBbl(bblInv, T.statInv, 215, -112, 0.040);

    chatTabs.forEach(({ m, idx }) => {
      const t0 = T.tabsPop + idx * 0.22;
      const slide = back(seg(t, t0, t0 + 0.28), 1.6);
      const vis = t >= t0 && t < 12.85;
      m.visible = vis;
      if (vis) {
        const base = at('buddyCard', 405 + 78 * slide, 185 + idx * 82, 0.004);
        m.position.copy(base);
      }
    });

    // 5. Scale card: counters lock onto verified data + 5 rising 3D bars + 36 cascading pastel message cards
    const p6 = eo(seg(t, T.cnt6bStart, T.cnt6bLock));
    const bVal = (6.0 * p6).toFixed(1);
    const p122 = eo(seg(t, T.cnt122Start, T.cnt122Lock));
    const uVal = (122.6 * p122).toFixed(1);
    re('scaleCard', drawScaleCard, {
      msgMain: t >= T.cnt6bLock ? '6 BILLION+' : `${bVal} BILLION+`,
      msgSub: 'MESSAGES / MONTH (2001)',
      usrMain: t >= T.cnt122Lock ? '122.6M' : `${uVal}M`,
    });

    const srD = t - T.cnt122Lock;
    scaleRing.visible = srD > 0 && srD < 1.1;
    if (scaleRing.visible) {
      scaleRing.scale.setScalar(0.20 + srD * 0.52);
      scaleRing.material.opacity = 0.58 * (1 - srD / 1.1);
    }

    bars.forEach(({ m, th, i }) => {
      const grow = back(seg(t, T.scaleStart + i * 0.14, T.scaleStart + 0.55 + i * 0.14), 1.3);
      const hCur = Math.max(0.002, th * clamp(grow, 0.02, 1.15));
      const base = at('scaleCard', 68 + i * 81, 295, TOP);
      m.position.set(base.x, TOP + hCur / 2, base.z);
      m.scale.set(1, hCur, 1);
      m.rotation.y = CARDS.scaleCard.yaw;
      m.visible = t >= T.scaleStart - 0.5;
    });

    // 36 Cascading pastel message cards flowing in dual perimeter streams AROUND scaleCard (never obscuring counters!)
    const casOn = t >= T.scaleStart - 1.2 && t < T.teensStart + 1.0;
    msgCards.forEach((mc, idx) => {
      mc.m.visible = casOn;
      if (!casOn) return;
      const u = ((t * 0.25 + mc.phase) % 1.0);
      const streamA = idx % 2 === 0;
      let pos;
      if (streamA) {
        const p0 = V(0.54, 0.03, -0.62);
        const p1 = V(0.28, 0.09, -1.24);
        const p2 = V(-0.26, 0.07, -1.24);
        const p3 = V(-0.31, 0.02, -0.64);
        pos = u < 0.34
          ? p0.clone().lerp(p1, u / 0.34)
          : u < 0.68
            ? p1.clone().lerp(p2, (u - 0.34) / 0.34)
            : p2.clone().lerp(p3, (u - 0.68) / 0.32);
      } else {
        const p0 = V(0.36, 0.02, -0.58);
        const p1 = V(0.36, 0.07, -1.10);
        const p2 = V(-0.04, 0.09, -1.32);
        const p3 = V(-0.34, 0.03, -1.04);
        pos = u < 0.34
          ? p0.clone().lerp(p1, u / 0.34)
          : u < 0.68
            ? p1.clone().lerp(p2, (u - 0.34) / 0.34)
            : p2.clone().lerp(p3, (u - 0.68) / 0.32);
      }
      pos.x += mc.lane * 0.22;
      pos.y += Math.sin(u * Math.PI) * mc.hAmp;
      mc.m.position.copy(pos);
      mc.m.rotation.set(Math.sin(u * 6 + mc.phase * 9) * 0.16, mc.rotY, Math.cos(u * 5) * 0.12);
      const fade = Math.min(seg(u, 0, 0.08), 1 - seg(u, 0.90, 1.0));
      mc.m.scale.setScalar(Math.max(0.001, fade));
    });

    // 6. Dotted plum route draw-on and smooth Beat 5 fade-out for zero-seam loop
    const routeFade = 1 - ss(seg(t, 25.4, 26.5));
    routeMesh.visible = t >= 3.0 && routeFade > 0.01;
    for (let k = 0; k < NR; k++) {
      const s = seg(t, 3.1 + (k / NR) * 2.2, 3.3 + (k / NR) * 2.2) * routeFade;
      m4.compose(rp[k], q.identity(), V(1, 1, 1).multiplyScalar(Math.max(1e-4, s)));
      routeMesh.setMatrixAt(k, m4);
    }
    routeMesh.instanceMatrix.needsUpdate = true;

    // Beat 4b farewell card hidden until Beat 4a finishes, sliding cleanly in at t = 22.05..22.45
    const fwIn = eo(seg(t, 22.05, 22.45));
    const fwOut = 1 - ss(seg(t, 25.55, 26.05));
    const fwSc = Math.max(0.001, fwIn * fwOut);
    cd.farewell.visible = fwSc > 0.01;
    cd.farewell.scale.setScalar(fwSc);
    cd.farewell.position.set(CARDS.farewell.c.x, (1 - fwIn) * 0.06, CARDS.farewell.c.z);

    // 7. Beat 4a: Teen Chat Room cards dim during 0.52s ellipsis pause, then 180° 3D flip into 2016 Oil-Trader Cards
    const isDim = t >= T.teensStart + 0.65 && t < T.oilFlip + 0.5;
    flipCards.forEach(fc => {
      if (isDim !== fc.dimState) {
        fc.dimState = isDim;
        drawFlipFront(fc.fx, fc.idx, isDim);
        fc.g.userData.redraw();
      }
      const f0 = T.oilFlip + fc.idx * 0.11;
      const p = seg(t, f0, f0 + 0.36);
      const e = eio(p);
      fc.g.rotation.x = Math.PI * e;
      fc.g.position.y = FLIP_BASE.thick * e + 0.095 * arc(p);
      fc.g.position.z = fc.zPos;
    });

    // Gold Oil-Drop Voxel pops beside flipped commodity cards (tilted back toward 62° camera)
    const oilPop = pop(t, T.oilFlip + 0.34, 0.36, 0.045);
    const oilOut = 1 - ss(seg(t, 24.4, 24.8));
    oilDrop.set({
      pos: PL.oilSpot.clone().add(V(0, oilPop.y, 0)),
      vis: t >= T.oilFlip + 0.32 && oilOut > 0.02,
      e: oilPop.e,
      hinge: oilPop.hinge,
      sq: oilPop.sq,
      tiltX: -0.45,
      scale: oilOut,
      yaw: 0.20,
    });

    // 8. Hero Yellow Smiley Voxel Buddy: pops on buddyCard -> hops to scaleCard -> watches oil twist -> reverse-pops flat on farewell
    const pSmiley = pop(t, T.buddyPop, 0.42, 0.055);
    const b1 = t > T.buddyPop + 0.5 && t < 12.2 ? beatBounce(t, T.buddyPop + 0.5, 12.2, 0.014) : { y: 0, sq: 1 };
    let sPos = PL.buddyStart.clone();
    let sAir = null;
    if (t >= 12.2 && t < 13.4) {
      const hp = seg(t, 12.2, 13.4);
      sPos = PL.buddyStart.clone().lerp(PL.scaleCrest, eio(hp));
      sPos.y += 0.14 * arc(hp);
      sAir = hp;
    } else if (t >= 13.4 && t < 18.2) {
      const bb = beatBounce(t, 13.4, 18.2, 0.014);
      sPos = PL.scaleCrest.clone();
      sPos.y += bb.y;
    } else if (t >= 18.2 && t < 19.2) {
      const hp = seg(t, 18.2, 19.2);
      sPos = PL.scaleCrest.clone().lerp(PL.twistWatch, eio(hp));
      sPos.y += 0.12 * arc(hp);
      sAir = hp;
    } else if (t >= 19.2 && t < 22.8) {
      sPos = PL.twistWatch.clone();
    } else if (t >= 22.8 && t < 23.8) {
      const hp = seg(t, 22.8, 23.8);
      sPos = PL.twistWatch.clone().lerp(PL.farewellRest, eio(hp));
      sPos.y += 0.09 * arc(hp);
      sAir = hp;
    } else if (t >= 23.8) {
      sPos = PL.farewellRest.clone();
    }

    // Reverse-pop flat into printed sticker on 17 July 2018 farewell
    const sleepFlat = ss(seg(t, T.buddySleep, T.buddySleep + 0.45));
    const buddyEndFade = 1 - ss(seg(t, 25.45, 25.85));
    smileyBuddy.set({
      pos: sPos.clone().add(V(0, pSmiley.y + b1.y, 0)),
      vis: t >= T.buddyPop && buddyEndFade > 0.02,
      e: Math.min(pSmiley.e, 1 - 0.85 * sleepFlat),
      hinge: Math.min(pSmiley.hinge, 1 - sleepFlat),
      sq: squash(t, [13.4, 19.2, 23.8], [12.2, 18.2, 22.8], sAir) * pSmiley.sq * b1.sq,
      tiltX: -0.48 * (1 - sleepFlat),
      scale: buddyEndFade,
      yaw: t > 18.2 ? -0.14 : 0.12,
    });
    smileyBuddy.blink((t % 2.4) < 0.12 || sleepFlat > 0.6);
  };
}
