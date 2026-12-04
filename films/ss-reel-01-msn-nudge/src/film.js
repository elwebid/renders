// Silicon Sagas Reel 01 — MSN Nudge (33.4 s, native vertical 9:16). Tabletop App Flythrough, adapted to vertical.
// One take down a sunlit desk: the hook chat window, messenger cards (ICQ 1996, AIM 1997, MSN 22 July 1999),
// a glowing Hotmail envelope, the contact list, the 330M counter, the Skype card, and back to the lone chat window
// framed to match Frame 1 so the loop is clean. The voice-over clock is in vo.js; every action is cued to its words.
import * as THREE from 'three';
import { card, dotPatch, pill, rbox } from './world.js';
import { makeMonster } from './voxel.js';
import * as K from './cards.js';
import { clamp, lerp, seg, ss, eo, ei, eio, back, hash, V, arc, pop, beatBounce, squash, hops } from './anim.js';
import { VO, DUR as VDUR, CREDIT_T } from './vo.js';

export const DUR = VDUR;
export const END = { credit: CREDIT_T };   // past the end: a user's film carries no sign-off
export { VO };
const C = K.COL, TOP = .005, YAX = V(0, 1, 0);

// ── timeline (film seconds; cued to the words of the voice-over, +15% voice, DUR 33.433) ──
export const T = {
  click: 0.2, shake1: [0.2, 1.1], title: [0.25, 3.0],
  route: [3.4, 11.3], msnStamp: 9.8, envFly: [10.7, 11.6], envTaps: [11.7, 11.9],
  dots: [11.8, 12.3, 12.7, 13.2, 13.6],
  whipBack: [13.4, 14.0], badge: 15.2, buzz1: 16.1, buzz2: 16.9, statusFlip: 18.1,
  counter: [20.7, 22.9], skypeIn: 25.7, signout: [25.5, 28.3], logoff: 26.4,
  question: [29.5, 33.1], qFade: [33.13, 33.433],
};
// every glyph the page draws (font subset + loading; English only, no CJK)
export const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,;:!?—…\'"()/$+-%·×→←✓≈ ';

// ── the desk (vertical: the route runs top-to-bottom down the mat) ──
export const MAT = [1.1, 4.0];   // long enough that the frame bottom stays on paper at the counter / Skype keys (z −2.0 to +2.0)
export const CARDS = {
  chatWin: { c: V(0, 0, -.85), w: .40, h: .48, yaw: .02 },
  icq: { c: V(-.24, 0, -.35), w: .30, h: .22, yaw: -.08 },
  aim: { c: V(.24, 0, -.10), w: .30, h: .22, yaw: .08 },
  msn: { c: V(-.20, 0, .20), w: .40, h: .30, yaw: -.03 },
  hotmail: { c: V(.26, 0, .22), w: .26, h: .18, yaw: .05 },
  contacts: { c: V(0, 0, .52), w: .48, h: .34, yaw: .01 },
  counter: { c: V(-.16, 0, .86), w: .46, h: .28, yaw: -.02 },
  skype: { c: V(.20, 0, 1.08), w: .42, h: .26, yaw: .04 },
};
export const at = (n, u, v, y = TOP) => { const d = CARDS[n]; return V(u / 1000 - d.w / 2, y, v / 1000 - d.h / 2).applyAxisAngle(YAX, d.yaw).add(d.c); };
const onPaper = p => V(p.x, 0, p.z);

// ── pixel art: the cursor hero (arrow; outline #333 so it is NOT an eye — eyes are lum < .02) and the Hotmail envelope ──
const CURSOR = [
  'KK......', 'KWK.....', 'KWWK....', 'KWWWK...', 'KWWWWK..', 'KWWWWWK.', 'KWWWWWWK', 'KWWWWK..', 'KWWK.K..', 'KWK..K..', 'KK....K.'];
const ENVELOPE = [
  'AAAAAAAAAAAA', 'AYYYYYYYYYYA', 'AYWWWWWWWWYA', 'AYYWYYYYWWYA', 'AYYYWYYWYYYA', 'AYYYYYWYYYYA', 'AYYYYYYYYYYA', 'AAAAAAAAAAAA'];
const toArt = (rows, pal) => { const cells = []; rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') cells.push([i, j, pal[ch]]); })); return { w: rows[0].length, h: rows.length, cells }; };

// ── the MSN chat window (400 × 480 canvas px; the top of the screen points away from the camera) ──
function drawChat(c, st) {
  const w = 400, h = 480;
  c.clearRect(0, 0, w, h);
  // window body
  c.fillStyle = '#fbfdff'; K.rr(c, 0, 0, w, h, 14); c.fill();
  // title bar: Messenger teal
  c.fillStyle = C.accent; K.rr(c, 0, 0, w, 42, 14); c.fill(); c.fillRect(0, 28, w, 14);
  K.txt(c, 'MSN Messenger', 16, 22, { size: 19, wt: 700, font: K.SANS, col: '#fff' });
  for (let i = 0; i < 3; i++) { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2; c.beginPath(); c.arc(348 + i * 18, 21, 5, 0, 7); c.stroke(); }
  // status strip: avatar, name, status
  c.fillStyle = C.accent; c.beginPath(); c.arc(30, 61, 12, 0, 7); c.fill();
  K.txt(c, 'Y', 30, 62, { size: 16, wt: 800, font: K.SANS, col: '#fff', align: 'center' });
  K.txt(c, 'You', 50, 56, { size: 17, wt: 700, font: K.SANS });
  c.fillStyle = st.status === 'online' ? C.green : '#9a938a'; c.beginPath(); c.arc(54, 70, 4, 0, 7); c.fill();
  K.txt(c, st.status === 'online' ? 'Online' : 'Appear Offline', 64, 70, { size: 13, wt: 600, col: C.mute });
  c.fillStyle = C.line; c.fillRect(16, 80, w - 32, 2);
  // chat thread
  const bub = (txt, mine, y) => { c.font = `600 17px ${K.SANS}`; const tw = c.measureText(txt).width + 24; const x = mine ? w - 20 - tw : 20;
    c.fillStyle = mine ? C.accent : '#e8ecf3'; K.rr(c, x, y, tw, 36, 14); c.fill();
    K.txt(c, txt, x + 12, y + 19, { size: 17, wt: 600, font: K.SANS, col: mine ? '#fff' : C.ink }); };
  bub('hey, you there?', false, 96);
  bub('watch this', true, 142);
  bub('what was that?!', false, 188);
  c.fillStyle = C.mute; K.txt(c, '— You sent a Nudge —', w / 2, 252, { size: 14, wt: 600, align: 'center' });
  // Nudge button (the cursor's target)
  c.fillStyle = st.nudge ? '#0a5656' : C.accent; K.rr(c, 288, 330, 96, 38, 19); c.fill();
  K.txt(c, 'NUDGE', 336, 350, { size: 18, wt: 800, font: K.SANS, col: '#fff', align: 'center' });
  if (st.nudge) { c.strokeStyle = C.accent; c.lineWidth = 3; c.beginPath(); c.moveTo(280, 338); c.lineTo(272, 349); c.moveTo(392, 338); c.lineTo(400, 349); c.stroke(); }
  // input bar with a blinking text cursor
  c.fillStyle = '#eef1f6'; K.rr(c, 16, 384, 368, 44, 16); c.fill();
  K.txt(c, 'Type a message...', 30, 407, { size: 16, wt: 500, font: K.SANS, col: '#9a938a' });
  if (st.blink) { c.fillStyle = C.accent; c.fillRect(196, 396, 3, 20); }
  // status bar (bottom of the window)
  c.fillStyle = C.line; c.fillRect(16, 440, w - 32, 2);
  c.fillStyle = st.status === 'online' ? C.green : '#9a938a'; c.beginPath(); c.arc(24, 460, 5, 0, 7); c.fill();
  K.txt(c, st.status === 'online' ? 'Online' : 'Appear Offline', 36, 460, { size: 14, wt: 600, col: C.mute });
  K.txt(c, '3 friends online', w - 16, 460, { size: 14, wt: 600, col: C.mute, align: 'right' });
}

// ── the messenger cards ──
function drawIcq(c, st) {
  K.cardBase(c, 300, 220, 'ICQ', null, { headH: 64 });
  K.txt(c, 'ICQ', 28, 140, { size: 66, wt: 800, font: K.SANS, col: C.ink });
  K.txt(c, '1996', 28, 190, { size: 26, wt: 600, col: C.mute });
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; c.fillStyle = '#7cc24a'; c.beginPath(); c.arc(238 + Math.cos(a) * 16, 118 + Math.sin(a) * 16, 11, 0, 7); c.fill(); }
  c.fillStyle = '#f2c14e'; c.beginPath(); c.arc(238, 118, 10, 0, 7); c.fill();
}
function drawAim(c, st) {
  K.cardBase(c, 300, 220, 'AIM', null, { headH: 64 });
  K.txt(c, 'AIM', 28, 140, { size: 66, wt: 800, font: K.SANS, col: C.ink });
  K.txt(c, '1997', 28, 190, { size: 26, wt: 600, col: C.mute });
  c.fillStyle = '#f2c14e'; c.beginPath(); c.arc(238, 118, 26, 0, 7); c.fill();
  K.txt(c, 'A', 238, 120, { size: 34, wt: 800, font: K.SANS, col: C.ink, align: 'center' });
}
function drawMsn(c, st) {
  K.cardBase(c, 400, 300, 'MSN MESSENGER', null, { headH: 64 });
  // butterfly: two wings, teal and sky
  c.fillStyle = C.accent; c.beginPath(); c.ellipse(168, 150, 42, 58, -.5, 0, 7); c.fill();
  c.fillStyle = C.sky; c.beginPath(); c.ellipse(232, 150, 42, 58, .5, 0, 7); c.fill();
  c.fillStyle = C.ink; c.fillRect(196, 96, 8, 108);
  K.txt(c, '22 JULY 1999', 200, 258, { size: 24, wt: 700, col: C.mute, align: 'center' });
  if (st.stamp) {   // the date stamp snaps in: a white box first, so the text reads over the butterfly wings
    c.save(); c.translate(200, 150); c.rotate(-.12);
    c.fillStyle = 'rgba(253,251,247,.94)'; K.rr(c, -128, -34, 256, 68, 10); c.fill();
    c.strokeStyle = C.accent; c.lineWidth = 4;
    K.rr(c, -128, -34, 256, 68, 10); c.stroke();
    K.txt(c, '22 JULY 1999', 0, 2, { size: 26, wt: 800, col: C.accent, align: 'center' }); c.restore();
  }
}
function drawHotmail(c, st) {
  c.clearRect(0, 0, 260, 180);
  if (st.glow > 0) { const g = c.createRadialGradient(130, 90, 8, 130, 90, 110); g.addColorStop(0, `rgba(245,185,66,${.5 * st.glow})`); g.addColorStop(1, 'rgba(245,185,66,0)'); c.fillStyle = g; c.fillRect(0, 0, 260, 180); }
  c.fillStyle = '#f5b942'; K.rr(c, 50, 48, 160, 96, 8); c.fill();
  c.strokeStyle = '#d98a1f'; c.lineWidth = 3; c.beginPath(); c.moveTo(50, 52); c.lineTo(130, 104); c.lineTo(210, 52); c.stroke();
  K.txt(c, 'Hotmail', 130, 168, { size: 20, wt: 700, col: C.ink, align: 'center' });
}
const NAMES = ['Alex', 'Sam', 'Priya', 'Tom', 'Mia'];
const AVC = ['#38BDF8', '#f2c14e', '#3fa57a', '#e8836b', '#8a5a9e'];
function drawContacts(c, st) {
  K.cardBase(c, 480, 340, 'CONTACTS', null, { headH: 64 });
  K.txt(c, 'online now', 400, 34, { size: 16, wt: 600, col: C.mute, align: 'right' });
  NAMES.forEach((n, i) => {
    const y = 96 + i * 46;
    c.fillStyle = AVC[i]; c.beginPath(); c.arc(52, y, 15, 0, 7); c.fill();
    K.txt(c, n[0], 52, y + 1, { size: 17, wt: 800, font: K.SANS, col: '#fff', align: 'center' });
    K.txt(c, n, 78, y + 1, { size: 19, wt: 600, font: K.SANS });
    c.fillStyle = i < st.dots ? C.green : '#c9c2b8'; c.beginPath(); c.arc(440, y, 8, 0, 7); c.fill();
    K.txt(c, i < st.dots ? 'online' : 'away', 420, y + 1, { size: 14, wt: 600, col: C.mute, align: 'right' });
  });
}
function drawCounter(c, st) {
  K.cardBase(c, 460, 280, 'MONTHLY USERS', null, { headH: 64 });
  const big = st.count >= 330 ? '330M+' : String(st.count);
  K.txt(c, big, 230, 158, { size: 92, wt: 800, font: K.SANS, col: C.accent, align: 'center' });
  K.txt(c, 'PEOPLE A MONTH · 2009', 230, 226, { size: 22, wt: 600, col: C.mute, align: 'center' });
}
function drawSkype(c, st) {
  K.cardBase(c, 420, 260, 'SKYPE', null, { headH: 64 });
  K.txt(c, '2011', 28, 140, { size: 58, wt: 800, font: K.SANS, col: C.ink });
  K.txt(c, '$8.5B', 28, 200, { size: 44, wt: 800, font: K.SANS, col: C.accent });
  K.txt(c, 'Microsoft buys Skype', 28, 238, { size: 19, wt: 600, col: C.mute });
  c.fillStyle = C.sky; c.beginPath(); c.arc(352, 150, 34, 0, 7); c.fill();
  K.txt(c, 'S', 352, 152, { size: 40, wt: 800, font: K.SANS, col: '#fff', align: 'center' });
}

export function build(ctx) {
  const { world, ev } = ctx, scene = world.scene;
  ctx.fx = { flash: 0 };
  const mat = (col, r = .5, extra = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: r, ...extra });

  // cards
  const cv = {}, cd = {}, state = {};
  const mk = (n, draw, init, thick) => { const d = CARDS[n], [c, x] = K.canvas(d.w * 1000, d.h * 1000, 3.4); cv[n] = x; draw(x, init); state[n] = JSON.stringify(init); const g = card(world, c, d.w, d.h, thick); g.position.copy(d.c); g.rotation.y = d.yaw; scene.add(g); cd[n] = g; };
  const re = (n, draw, st) => { const k = JSON.stringify(st); if (k === state[n]) return; state[n] = k; draw(cv[n], st); cd[n].userData.redraw(); };
  const PH = .009;
  mk('chatWin', drawChat, { status: 'online', nudge: 0, blink: 0 }, PH);
  mk('icq', drawIcq, {}, PH); mk('aim', drawAim, {}, PH); mk('msn', drawMsn, { stamp: 0 }, PH);
  mk('hotmail', drawHotmail, { glow: 0 }, PH); mk('contacts', drawContacts, { dots: 0 }, PH);
  mk('counter', drawCounter, { count: 0 }, PH); mk('skype', drawSkype, {}, PH);

  // desk props (edges of the mat, out of the route's way): a pen, a sticky-note pad, a mug, earbuds
  {
    const pen = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(.0065, .0065, .15, 20), mat('#2a3042', .35)); body.rotation.z = Math.PI / 2; pen.add(body);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(.0065, .02, 20), mat('#c9ccd4', .3, { metalness: .6 })); tip.rotation.z = -Math.PI / 2; tip.position.x = .085; pen.add(tip);
    pen.position.set(-.48, .0065, -1.25); pen.rotation.y = .7; pen.traverse(o => o.castShadow = true); scene.add(pen);
    for (let i = 0; i < 4; i++) { const n = new THREE.Mesh(rbox(.11, .0016, .11, .002), mat(i === 3 ? '#f4d27a' : '#f2c14e', .85)); n.position.set(.46, .0008 + i * .0016, -1.22); n.rotation.y = .25 + i * .03; n.castShadow = n.receiveShadow = true; scene.add(n); }
    const mug = new THREE.Group(); const cup = new THREE.Mesh(new THREE.CylinderGeometry(.052, .048, .1, 40, 1, true), mat('#f3efe7', .45, { side: THREE.DoubleSide })); cup.position.y = .05; mug.add(cup);
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(.048, 40), mat('#f3efe7', .45)); bottom.rotation.x = -Math.PI / 2; bottom.position.y = .002; mug.add(bottom);
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(.049, 40), mat('#6b4a32', .25)); coffee.rotation.x = -Math.PI / 2; coffee.position.y = .085; mug.add(coffee);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(.026, .007, 12, 24, Math.PI), mat('#f3efe7', .45)); handle.rotation.z = -Math.PI / 2; handle.position.set(.052, .05, 0); mug.add(handle);
    mug.position.set(.44, 0, 1.24); mug.rotation.y = 2.4; mug.traverse(o => o.castShadow = o.receiveShadow = true); scene.add(mug);
    const bud = x => { const g = new THREE.Group(); const head = new THREE.Mesh(new THREE.SphereGeometry(.012, 20, 14), mat('#fbfbfb', .3)); head.scale.set(1, .8, 1); head.position.y = .01; g.add(head);
      const stem = new THREE.Mesh(new THREE.CapsuleGeometry(.0045, .03, 6, 12), mat('#fbfbfb', .3)); stem.rotation.z = Math.PI / 2; stem.position.set(.022, .006, 0); g.add(stem); g.position.copy(x); g.traverse(o => o.castShadow = true); scene.add(g); return g; };
    const b1 = bud(V(-.46, 0, 1.18)), b2 = bud(V(-.4, 0, 1.26)); b1.rotation.y = .6; b2.rotation.y = 2.2;
    const wire = new THREE.CatmullRomCurve3([V(-.46, .004, 1.18), V(-.38, .003, 1.12), V(-.32, .003, 1.2), V(-.38, .003, 1.3), V(-.4, .004, 1.26)]);
    const wm = new THREE.Mesh(new THREE.TubeGeometry(wire, 60, .0018, 6), mat('#fbfbfb', .35)); wm.castShadow = true; scene.add(wm);
  }

  // soft window light on the desk (warm, additive, under the cards)
  { const [c, x] = K.canvas(512, 512, 1); x.filter = 'blur(26px)'; x.fillStyle = 'rgba(255,236,205,1)';
    for (const [a, b] of [[60, 60], [270, 60], [60, 270], [270, 270]]) x.fillRect(a, b, 180, 180); x.filter = 'none';
    const lm = new THREE.MeshBasicMaterial({ map: world.tex(c), transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    for (const [px, pz, s, r] of [[-.1, -.6, 1.0, .5], [.15, .7, .9, .5]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * .8), lm); m.rotation.set(-Math.PI / 2, 0, r); m.position.set(px, .0003, pz); m.renderOrder = 1; scene.add(m); } }

  // the route: teal dots down the desk through the stops
  const ROUTE = [at('chatWin', 200, 470, 0), at('icq', 150, 110, 0), at('aim', 150, 110, 0), at('msn', 200, 150, 0), at('hotmail', 130, 90, 0), at('contacts', 240, 170, 0), at('counter', 230, 140, 0), at('skype', 210, 130, 0)];
  const route = new THREE.CatmullRomCurve3(ROUTE.map(p => V(p.x, .0016, p.z)));
  const NR = 90, rp = [...Array(NR)].map((_, k) => route.getPointAt((k + .5) / NR));
  const under = (x, z, pad = .012) => Object.values(CARDS).some(d => { const q = V(x - d.c.x, 0, z - d.c.z).applyAxisAngle(YAX, -d.yaw); return Math.abs(q.x) < d.w / 2 + pad && Math.abs(q.z) < d.h / 2 + pad; });
  const routeIdx = rp.map((p, k) => under(p.x, p.z) ? -1 : k).filter(k => k >= 0);
  const dotGeo = new THREE.CylinderGeometry(.0068, .0068, .0026, 18);
  const routeMesh = new THREE.InstancedMesh(dotGeo, new THREE.MeshStandardMaterial({ color: C.accent, roughness: .45, emissive: C.accent, emissiveIntensity: 0 }), routeIdx.length); routeMesh.castShadow = true; scene.add(routeMesh);
  const envTrail = new THREE.InstancedMesh(new THREE.SphereGeometry(.0055, 12, 8), new THREE.MeshStandardMaterial({ color: C.amber, roughness: .4, emissive: C.amber, emissiveIntensity: .25 }), 24); scene.add(envTrail);

  // impact rings: a thin teal ring spreads over the paper from the chat window (nudge) and the Skype card (sign-out)
  const RIP = [{ t: T.click, x: CARDS.chatWin.c.x, z: CARDS.chatWin.c.z, amp: .012, speed: .7 }, { t: T.buzz1, x: CARDS.chatWin.c.x, z: CARDS.chatWin.c.z, amp: .014, speed: .8 }, { t: T.buzz2, x: CARDS.chatWin.c.x, z: CARDS.chatWin.c.z, amp: .014, speed: .8 }];
  const rings = RIP.map(r => { const m = new THREE.Mesh(new THREE.RingGeometry(.97, 1, 96), new THREE.MeshBasicMaterial({ color: C.accent, transparent: true, depthWrite: false, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(r.x, .0006, r.z); m.renderOrder = 2; scene.add(m); return { m, r }; });

  // camera-facing pills: the hook title (two lines), the 2004 badge, the 2013 sign-out, the closing question
  const mkPill = (text, o) => { const m = pill(world, text, o); m.renderOrder = 3; m.castShadow = false; return m; };
  const title1 = mkPill('THE NUDGE THAT', { h: .042, size: 44, font: K.SANS, wt: 800 });
  const title2 = mkPill('SHOOK A GENERATION', { h: .042, size: 44, font: K.SANS, wt: 800 });
  const badge = mkPill('2004 — NUDGE ADDED', { h: .036, size: 40, font: K.SANS, wt: 800 });
  const signout = mkPill('2013 — SIGNED OUT', { h: .036, size: 40, bg: C.ink, font: K.SANS, wt: 800 });
  const question = mkPill('What was your MSN display name?', { h: .034, size: 36, font: K.SANS, wt: 800 });
  const titlePos = V(0, .17, -1.02), titlePos2 = V(0, .115, -1.02);
  const badgePos = V(0, .07, -.78), signoutPos = V(.2, .08, 1.08), questionPos = V(0, .03, -.80);

  // cast: the cursor hero and the Hotmail envelope
  const cursor = makeMonster(toArt(CURSOR, { W: '#ffffff', K: '#333333' }), .009, 'cursor', .9);
  const envelope = makeMonster(toArt(ENVELOPE, { A: '#d98a1f', Y: '#f5b942', W: '#fff8e7' }), .008, 'envelope', .9);
  scene.add(cursor.root, envelope.root);

  // places
  const PL = {
    // waypoints are TIP targets: the cursor's hotspot is the arrow tip (top-left cell),
    // so the tip lands on the button / card / input box and the label stays readable.
    // nudgeBtn tip sits on the button's bottom-left (canvas 302,366): the sprite hangs
    // DOWN from its tip on screen, so a tip whose screen y sits below the label band
    // leaves "NUDGE" fully clear — a tip at label height puts the arrow's edge column
    // over the "N" no matter how far left it goes (the button's left edge and the "N"
    // are only ~18 canvas px apart). (r6/r7/r8: tips at 296/304/290, label height —
    // the "N"'s left stroke stayed behind the column.)
    nudgeBtn: at('chatWin', 302, 366, PH + .005), inputPos: at('chatWin', 220, 406, PH + .005),
    icqPos: at('icq', 150, 110, PH), aimPos: at('aim', 150, 110, PH), msnPos: at('msn', 340, 60, PH),
    hotmailPos: at('hotmail', 230, 30, PH), contactsPos: at('contacts', 240, 170, PH),
    counterPos: at('counter', 410, 50, PH), skypePos: at('skype', 360, 50, PH),
    envFrom: at('msn', 200, 150, .06), envTo: at('contacts', 400, 60, PH + .04),
  };
  // Continuous presence: flat low glides (h .015–.02, ~1.1 s each) instead of high
  // teleport hops, so the eye can follow the cursor between stops. The last hop is
  // the loop return: during the closing hold (32.1–33.0) the cursor glides back from
  // the input box to the NUDGE button, so frame 1002 matches frame 1. It ends at
  // 33.0 (not 33.4) so the landing squash has settled before the cut.
  const cursorHops = [
    { t0: 3.7, t1: 4.9, from: PL.nudgeBtn, to: PL.icqPos, h: .015 },
    { t0: 5.9, t1: 7.0, from: PL.icqPos, to: PL.aimPos, h: .015 },
    { t0: 8.4, t1: 9.5, from: PL.aimPos, to: PL.msnPos, h: .015 },
    { t0: 9.8, t1: 10.9, from: PL.msnPos, to: PL.hotmailPos, h: .015 },
    { t0: 11.4, t1: 12.5, from: PL.hotmailPos, to: PL.contactsPos, h: .015 },
    { t0: 13.6, t1: 14.8, from: PL.contactsPos, to: PL.nudgeBtn, h: .02 },
    { t0: 20.5, t1: 21.7, from: PL.nudgeBtn, to: PL.counterPos, h: .02 },
    { t0: 25.5, t1: 26.7, from: PL.counterPos, to: PL.skypePos, h: .02 },
    { t0: 27.9, t1: 29.1, from: PL.skypePos, to: PL.inputPos, h: .02 },
    { t0: 32.1, t1: 33.0, from: PL.inputPos, to: PL.nudgeBtn, h: .02 },
  ];

  // vibration marks either side of the chat window during the shakes
  const vib = [-1, 1].flatMap(sd => [0, 1].map(n => { const m = new THREE.Mesh(new THREE.TorusGeometry(.05 + n * .025, .0035, 8, 24, 1.2), mat(C.accent, .4)); m.rotation.set(-Math.PI / 2, 0, sd > 0 ? -.6 : Math.PI - .6); m.position.copy(at('chatWin', sd > 0 ? 420 : -20, 240, .01)); scene.add(m); return { m, sd, n }; }));

  // ── text in the world meant to be read: [id, text, t0, t1, corners()] ──
  const uv = (n, u0, v0, u1, v1, y = TOP) => () => [at(n, u0, v0, y), at(n, u1, v0, y), at(n, u0, v1, y), at(n, u1, v1, y)];
  const pillBox = m => () => { m.updateMatrixWorld(); const hw = m.w / 2, hh = m.geometry.parameters.height / 2; return [[-hw, -hh], [hw, -hh], [-hw, hh], [hw, hh]].map(([x, y]) => V(x, y, 0).applyMatrix4(m.matrixWorld)); };
  ctx.read = [
    ['title1', 'THE NUDGE THAT', T.title[0], T.title[1], pillBox(title1)],
    ['title2', 'SHOOK A GENERATION', T.title[0], T.title[1], pillBox(title2)],
    ['msn-date', '22 JULY 1999', T.msnStamp, 13.4, uv('msn', 72, 116, 328, 184, PH), true],
    ['badge', '2004 — NUDGE ADDED', T.badge, 19.0, pillBox(badge)],
    ['counter-num', '330M+', T.counter[1], 25.3, uv('counter', 60, 90, 400, 210, PH)],
    ['counter-label', 'PEOPLE A MONTH · 2009', 20.3, 25.3, uv('counter', 80, 205, 380, 245, PH)],
    ['skype-year', '2011', T.skypeIn, 28.0, uv('skype', 20, 85, 210, 150, PH)],
    ['skype-price', '$8.5B', T.skypeIn, 28.0, uv('skype', 20, 160, 230, 210, PH)],
    ['signout', '2013 — SIGNED OUT', T.signout[0], T.signout[1], pillBox(signout)],
    ['question', 'What was your MSN display name?', T.question[0], T.question[1], pillBox(question)],
  ];

  // ── sound events ──
  ev.push({ t: T.click, type: 'nudge' }, { t: T.click + .02, type: 'shake' },
    ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ t: T.route[0] + i * .85, type: 'dot', k: i })),
    { t: T.msnStamp, type: 'stamp' }, { t: T.envFly[0], type: 'fly' }, ...T.envTaps.map(t => ({ t, type: 'tap' })),
    ...T.dots.map((t, i) => ({ t, type: 'chime', k: i })),
    { t: T.badge, type: 'badge', k: 0 }, { t: T.buzz1, type: 'nudge' }, { t: T.buzz1 + .02, type: 'shake' },
    { t: T.buzz2, type: 'nudge' }, { t: T.buzz2 + .02, type: 'shake' }, { t: T.statusFlip, type: 'flip' },
    ...[...Array(12)].map((_, i) => ({ t: T.counter[0] + i * .18, type: 'tick', k: i })),
    { t: T.counter[1], type: 'badge', k: 1 }, { t: T.skypeIn, type: 'badge', k: 2 },
    { t: T.logoff, type: 'logoff' }, { t: T.question[0], type: 'badge', k: 3 });
  for (const h of cursorHops) ev.push({ t: h.t0, type: 'hop' }, { t: h.t1, type: 'land', v: .5 });

  // subjects for the camera
  Object.assign(ctx.subj, {
    chat: () => CARDS.chatWin.c.clone().setY(.02), icq: () => CARDS.icq.c.clone().setY(.02), aim: () => CARDS.aim.c.clone().setY(.02),
    msn: () => CARDS.msn.c.clone().setY(.02), hotmail: () => CARDS.hotmail.c.clone().setY(.02), contacts: () => CARDS.contacts.c.clone().setY(.02),
    counter: () => CARDS.counter.c.clone().setY(.02), skype: () => CARDS.skype.c.clone().setY(.02),
    cursor: () => cursor.root.position.clone().add(V(0, .03, 0)),
    wide: () => V(0, 0, .1), final: () => CARDS.chatWin.c.clone().setY(.02),
  });

  // ── per frame ──
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  return t => {
    // chat window: status flips at 18.1; the Nudge button presses at the clicks; the input cursor blinks in the final hold
    const nudge = (t > T.click - .05 && t < T.click + .25) || (t > T.badge && t < T.badge + .3) ? 1 : 0;
    const blink = t >= T.question[0] ? (Math.floor(t / .53) % 2 === 0 ? 1 : 0) : 0;
    re('chatWin', drawChat, { status: t >= T.statusFlip ? 'offline' : 'online', nudge, blink });
    re('msn', drawMsn, { stamp: t >= T.msnStamp ? 1 : 0 });
    re('hotmail', drawHotmail, { glow: t >= T.msnStamp ? Math.min(1, eo(seg(t, T.msnStamp, T.msnStamp + .8))) * (1 - ss(seg(t, T.envFly[0], T.envFly[0] + .4))) : 0 });
    re('contacts', drawContacts, { dots: T.dots.filter(d => t >= d).length });
    re('counter', drawCounter, { count: t < T.counter[0] ? 0 : t >= T.counter[1] ? 330 : Math.round(330 * eo(seg(t, T.counter[0], T.counter[1]))) });

    // route dots: drawn 3.0–10.0 as the camera passes, glowing in the final return,
    // then faded out during the closing hold (32.1–33.4) so the loop point matches frame 1
    const dotsFade = 1 - ss(seg(t, 32.1, 33.4));
    routeIdx.forEach((k, j) => {
      const s = back(seg(t, T.route[0] + j / routeIdx.length * (T.route[1] - T.route[0]), T.route[0] + j / routeIdx.length * (T.route[1] - T.route[0]) + .15), 2);
      m4.compose(rp[k], q.identity(), V(1, 1, 1).multiplyScalar(Math.max(1e-4, s * dotsFade))); routeMesh.setMatrixAt(j, m4);
    });
    routeMesh.instanceMatrix.needsUpdate = true;
    routeMesh.material.emissiveIntensity = t > 27.8 ? .45 * dotsFade : 0;

    // pills: title (hook only), badge, sign-out fade, closing question (fades out at the loop point)
    const show = (m, p, t0, t1, fadeOut = 0) => { const a = back(seg(t, t0, t0 + .25), 2.2) * (fadeOut ? 1 - ss(seg(t, t1 - fadeOut, t1)) : (t < t1 ? 1 : 0)); m.visible = t >= t0 && t < t1 && a > .01; m.scale.setScalar(Math.max(.001, a)); m.position.copy(p); m.face(ctx.camera); };
    show(title1, titlePos, T.title[0], T.title[1]); show(title2, titlePos2, T.title[0], T.title[1]);
    show(badge, badgePos, T.badge, 19.0);
    show(signout, signoutPos, T.signout[0], T.signout[1], .5);
    show(question, questionPos, T.question[0], T.question[1], .3);

    // the chat window jolts on the nudge clicks and the double buzz
    { let j = 0; for (const tr of [T.click, T.buzz1, T.buzz2]) { const d = t - tr; if (d > 0 && d < .35) j += .004 * Math.sin(d * 55) * (1 - d / .35); } cd.chatWin.position.x = CARDS.chatWin.c.x + j; }

    // the cursor: clicks the Nudge button at Frame 1, then glides the route, and rests
    // in the input box at the end before gliding back to the button for the loop.
    // h.pos is the TIP target, not the root: the arrow's hotspot is its top-left cell
    // (CURSOR art row 0, col 0). The model root is the sprite's FEET (the mesh is
    // centred in spinG, which sits H_/2 above the root), so the tip floats .099 above
    // the root at local ground offset (-.0315, +.0191) after the .3 yaw — and a point
    // that high reads shifted away from the camera by tipH/tan(el). The root is
    // shifted toward the camera by that amount (minus the tip's ground offset) so the
    // projected tip lands exactly on the waypoint. The orientation stays up-left
    // (the standard pointer); only the placement moves.
    {
      const h = hops(t, cursorHops, PL.nudgeBtn);
      let sqPulse = 1;
      for (const tc of [T.click, T.badge + .05]) { const d = t - tc; if (d > 0 && d < .25) sqPulse = 1 - .3 * Math.sin(Math.PI * d / .25); }
      // the end bounce stops at 32.1, so the cursor is at rest (sq 1, y 0) through the
      // return hop and at the loop point, matching frame 1
      const wait = t > 0.6 && t < 3.7 ? beatBounce(t, .6, 3.6, .008) : t > 28.5 && t < 32.1 ? beatBounce(t, 28.6, 32.1, .006) : { y: 0, sq: 1 };
      const sq = squash(t, h.lands, h.takeoffs, h.air) * wait.sq * sqPulse;
      const sxz = 1 / Math.sqrt(Math.max(.2, sq));
      const pos = h.pos.clone(); pos.y += wait.y;
      const tipH = pos.y + .099 * sq - .005;
      const cam = ctx.camera.position, dx = cam.x - pos.x, dz = cam.z - pos.z, dh = Math.hypot(dx, dz) || 1;
      const el = Math.atan2(cam.y - pos.y, dh), sh = tipH / Math.max(.2, Math.tan(el));
      pos.x += dx / dh * sh + .0315 * sxz; pos.z += dz / dh * sh - .0191 * sxz;
      cursor.set({ pos, vis: true, e: 1, hinge: 1, sq, yaw: .3 });
      cursor.blink(false);
    }
    // the envelope: rises from the MSN card, flies to the contacts card leaving a trail, taps twice, rests there
    {
      const f = seg(t, ...T.envFly);
      let pos = PL.envFrom.clone().lerp(PL.envTo, eio(f)); pos.y += .22 * arc(f);
      for (const tp of T.envTaps) { const d = t - tp; if (d > 0 && d < .2) pos.y -= .03 * Math.sin(Math.PI * d / .2); }
      const popIn = pop(t, T.envFly[0], .4, .05);
      envelope.set({ pos, vis: t >= T.envFly[0], e: popIn.e, hinge: popIn.hinge, sq: popIn.sq, yaw: .2 });
      envelope.blink(false);
      for (let k = 0; k < 24; k++) { const u = (k + .5) / 24, p = PL.envFrom.clone().lerp(PL.envTo, eio(u)); p.y += .22 * arc(u);
        const on = t >= T.envFly[0] + u * .7 && t < T.envTaps[1] + 1.0 ? 1 - ss(seg(t, T.envTaps[1] + .6, T.envTaps[1] + 1.0)) : 0;
        m4.compose(p, q.identity(), V(1, 1, 1).multiplyScalar(Math.max(1e-4, on * (.6 + .4 * u)))); envTrail.setMatrixAt(k, m4); }
      envTrail.instanceMatrix.needsUpdate = true;
    }
    // vibration marks beside the chat window during the shakes
    vib.forEach(({ m, sd, n }) => { let on = false, d = 0;
      for (const tr of [T.click, T.buzz1, T.buzz2]) { const dd = t - tr - n * .08; if (dd > 0 && dd < .9) { on = true; d = dd; } }
      m.visible = on; if (on) { m.scale.setScalar(.8 + .5 * d); m.position.copy(at('chatWin', sd > 0 ? 420 + d * 40 : -20 - d * 40, 240, .01)); } });
    // impact rings
    rings.forEach(({ m, r }) => { const d = t - r.t, on = d > 0 && d < 1.1; m.visible = on; if (on) { const s = .2 + d * .55; m.scale.setScalar(s); m.material.opacity = .55 * (1 - d / 1.1); } });
  };
}
