// Google Glass — Silicon Sagas Reel 34. Pop Art, portrait 1080x1920, 30 s.
// Native pop-art print engine (engine/pop.js, WebGL2 Ben-Day plates) copied
// unchanged from Reel 31 (Rule 2, no downgrade; core/ and styles/ untouched).
// Signature format: big hook claim frame 1 (Anton 438/572/692, yellow offset
// shadow), large smart glasses in motion with a NO GLASSES sign, either/or
// question card spoken and shown at 21.15 s before the payoff, series-promise
// end card 27.90-30.0 s morphing back into the hook frame (motion phase-locked
// to frame 0, loop lands clean).
// Story: banned from bars before most could buy it -> $1,500 tiny screen 2013
// -> OK Glass photos/video/directions -> camera, no clear recording sign ->
// bars and restaurants turned wearers away -> public sales ended 2015 ->
// question -> survived at work until sales ended 2023.
// Generic smart-glasses/person/bar/factory/hospital imagery only, plain
// typography, no logos or wordmarks, stylised print art, never a real photo.
import { clamp, lerp, seg, E } from './ease.js';
import { createPop, T, rectPts, ellipsePts } from './engine/pop.js';
export const W = 1080, H = 1920, DUR = 30;
const CARDS = [0, 3.15, 7.32, 10.54, 13.75, 17.35, 21.15, 23.35, 27.90];
let WORDS = {}, LINES = [], pop = null;
export function setWords(w) { WORDS = w || {}; }
export function setLines(lines) { LINES = lines; }
export function setScore() {}
const CUES = [
  { id: 'v1', t: 0.20, end: 3.15, text: 'Google Glass was banned from bars before most people could buy it.' },
  { id: 'v2', t: 3.15, end: 7.32, text: 'In 2013, early buyers paid 1,500 dollars for a tiny screen above one eye.' },
  { id: 'v3', t: 7.32, end: 10.54, text: 'Say OK Glass, and it could take photos, record video, or show directions.' },
  { id: 'v4', t: 10.54, end: 13.75, text: 'That camera pointed wherever you looked, with no clear sign it was recording.' },
  { id: 'v5', t: 13.75, end: 17.35, text: 'Bars and restaurants started turning wearers away, worried about secret filming.' },
  { id: 'v6', t: 17.35, end: 21.15, text: 'Google ended public sales in 2015, less than two years after launch.' },
  { id: 'v7', t: 21.15, end: 23.35, text: 'Camera glasses or phone camera?' },
  { id: 'v8', t: 23.35, end: 27.90, text: 'Glass survived at work in factories and hospitals, until Google ended sales in 2023.' },
];
export const subs = () => CUES.map(c => ({ t0: c.t, t1: c.end, text: c.text }));

const bob = t => Math.sin(Math.PI * t);            // period 2 s, loop-safe
function rrect(x, y, w, h, r) {
  const pts = [], n = 6;
  for (const [cx, cy, a0] of [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]])
    for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI / 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return pts;
}
const disc = (x, y, r) => ellipsePts(x, y, r, r, 64);
function ground(ink, dotInk) {
  pop.fill(rectPts(-60, -60, W + 120, H + 120), ink);
  if (dotInk) {
    pop.over(rectPts(-60, -60, W + 120, 310), dotInk);
    pop.over(rectPts(-60, 1430, W + 120, 550), dotInk);
  }
}
function headline(str, x, y, size, fill, shadowInk, p, align = 'center') {
  if (p <= 0) return;
  const dx = (1 - E(p)) * 26;
  pop.text(str, x + dx, y, { size, font: 'Anton', fill, outline: Math.max(8, size * .09), align,
    shadow: shadowInk ? { dx: 9, dy: 9, ink: shadowInk } : null });
}
function slip(str, x, y, size, p, tilt = -0.035, blockInk = T.red) {
  if (p <= 0) return;
  const w = pop.measure(str, { size, font: 'ArchivoBlack' }) + 64, h = size * 1.72;
  const sx = x - (1 - E(p)) * 700;
  pop.save(); pop.translate(sx, y); pop.rotate(tilt);
  pop.fill(rectPts(-w / 2 + 14, -h / 2 + 14, w, h), blockInk);
  pop.fill(rectPts(-w / 2, -h / 2, w, h), T.paper);
  pop.outline(rectPts(-w / 2, -h / 2, w, h), 7, { closed: true });
  pop.text(str, 0, size * .04, { size, font: 'ArchivoBlack' });
  pop.restore();
}
function star(x, y, s, ink, tilt = 0) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * .45 : s;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  pop.save(); pop.translate(x, y); pop.rotate(tilt);
  pop.shape(pts, ink, Math.max(4, s * .10), { closed: true });
  pop.restore();
}
// generic smart glasses, front view: thick brow band, clear lenses, small
// display prism above the right lens, camera dot on the band beside it.
function glasses(x, y, w, o = {}) {
  const band = o.band || T.blue, lw = w * .40, lh = w * .30, gap = w * .07;
  pop.save(); pop.translate(x, y); pop.rotate(o.tilt || 0);
  pop.line([[-w * .47, -lh * .28], [-w * .58, -lh * .52]], Math.max(8, w * .045));
  pop.line([[w * .47, -lh * .28], [w * .58, -lh * .52]], Math.max(8, w * .045));
  for (const s of [-1, 1]) {
    const cx = s * (gap / 2 + lw / 2);
    pop.fill(rrect(cx - lw / 2, -lh / 2, lw, lh, lh * .32), { b: .16 });
    pop.outline(rrect(cx - lw / 2, -lh / 2, lw, lh, lh * .32), Math.max(7, w * .030), { closed: true });
    pop.line([[cx - lw * .30, lh * .30], [cx - lw * .02, -lh * .30]], Math.max(5, w * .018));
    pop.line([[cx + lw * .02, lh * .30], [cx + lw * .26, -lh * .30]], Math.max(4, w * .012));
  }
  pop.shape(rrect(-w * .50, -lh * .62, w, lh * .30, lh * .14), band, Math.max(7, w * .028), { closed: true });
  pop.fill(rrect(-gap * .9, -lh * .30, gap * 1.8, lh * .16, 8), band);
  pop.outline(rrect(-gap * .9, -lh * .30, gap * 1.8, lh * .16, 8), Math.max(4, w * .014), { closed: true });
  const px = gap / 2 + lw * .62, py = -lh * .86, pw = w * .24, ph = w * .15;
  pop.shape(rrect(px - pw / 2, py - ph / 2, pw, ph, 12), T.paper, Math.max(6, w * .024), { closed: true });
  pop.fill(rrect(px - pw * .40, py - ph * .36, pw * .80, ph * .72, 8), { b: .55 });
  pop.outline(rrect(px - pw * .40, py - ph * .36, pw * .80, ph * .72, 8), Math.max(4, w * .014), { closed: true });
  if (o.screen !== false) {
    const arrow = [[px - pw * .26, py + ph * .10], [px + pw * .02, py + ph * .10], [px + pw * .02, py + ph * .28],
              [px + pw * .30, py], [px + pw * .02, py - ph * .28], [px + pw * .02, py - ph * .10], [px - pw * .26, py - ph * .10]];
    pop.fill(arrow, T.yellow);
    pop.outline(arrow, 3, { closed: true });
  }
  const camX = px - pw * .78, camY = -lh * .47, camR = Math.max(9, w * .038);
  pop.fill(disc(camX, camY, camR), T.paper);
  pop.outline(disc(camX, camY, camR), Math.max(5, w * .018), { closed: true });
  pop.fill(disc(camX, camY, camR * .48), { b: .9 });
  pop.fill(disc(camX - camR * .18, camY - camR * .18, camR * .16), T.paper);
  pop.restore();
  return { camX: x + camX, camY: y + camY, prismX: x + px, prismY: y + py };
}
// generic person bust wearing the glasses
function person(x, y, s, o = {}) {
  const skin = o.skin || { r: .55, y: .38 };
  pop.save(); pop.translate(x, y); pop.rotate(o.tilt || 0);
  pop.shape([[-s * .62, s * .95], [-s * .52, s * .42], [-s * .20, s * .30], [s * .20, s * .30],
             [s * .52, s * .42], [s * .62, s * .95]], o.shirt || T.red, Math.max(6, s * .035), { closed: true });
  pop.fill([[-s * .16, s * .32], [0, s * .58], [s * .16, s * .32], [s * .10, s * .30], [-s * .10, s * .30]], T.paper);
  pop.fill(rrect(-s * .13, s * .12, s * .26, s * .26, 10), skin);
  pop.outline(rrect(-s * .13, s * .12, s * .26, s * .26, 10), Math.max(4, s * .02), { closed: true });
  pop.fill(disc(0, -s * .28, s * .46), skin);
  pop.outline(disc(0, -s * .28, s * .46), Math.max(6, s * .032), { closed: true });
  if (!o.noHair) {
    pop.line(ellipsePts(0, -s * .34, s * .42, s * .36, 48, Math.PI * 1.05, Math.PI * 1.95), Math.max(10, s * .15));
  }
  for (const sd of [-1, 1]) {
    pop.fill(disc(sd * s * .46, -s * .24, s * .09), skin);
    pop.outline(disc(sd * s * .46, -s * .24, s * .09), Math.max(4, s * .018), { closed: true });
  }
  for (const sd of [-1, 1]) pop.fill(disc(sd * s * .17, -s * .26, s * .035), { b: .9 });
  pop.line([[0, -s * .20], [-s * .03, -s * .06], [s * .04, -s * .06]], Math.max(4, s * .02));
  if (o.mouth === 'flat') pop.line([[-s * .13, s * .08], [s * .13, s * .08]], Math.max(5, s * .026));
  else if (o.mouth === 'o') { pop.fill(disc(0, s * .08, s * .07), T.red); pop.outline(disc(0, s * .08, s * .07), Math.max(4, s * .02), { closed: true }); }
  else pop.line(ellipsePts(0, s * .02, s * .16, s * .11, 32, Math.PI * .15, Math.PI * .85), Math.max(5, s * .026));
  pop.restore();
  if (o.glasses !== false) glasses(x, y - s * .30, s * 1.02, { band: o.band || T.blue, tilt: o.tilt || 0 });
}
function noGlassesSign(x, y, r, tilt = 0) {
  pop.save(); pop.translate(x, y); pop.rotate(tilt);
  pop.fill(disc(0, 0, r), T.paper);
  pop.outline(disc(0, 0, r), r * .16, { closed: true });
  glasses(0, r * .06, r * 1.28, { band: T.blue, screen: false });
  pop.line([[-r * .70, r * .70], [r * .70, -r * .70]], r * .17);
  pop.restore();
}
function priceTag(x, y, w, str, tilt, ink = T.yellow) {
  const h = w * .52;
  pop.save(); pop.translate(x, y); pop.rotate(tilt);
  pop.shape([[-w / 2, -h / 2], [w * .28, -h / 2], [w / 2, 0], [w * .28, h / 2], [-w / 2, h / 2]], ink, 8, { closed: true });
  pop.fill(disc(-w * .36, 0, w * .055), T.paper);
  pop.outline(disc(-w * .36, 0, w * .055), 5, { closed: true });
  pop.text(str, w * .02, h * .02, { size: w * .30, font: 'Anton', fill: T.red });
  pop.restore();
}
function hookFrame(t, mode, p, te = t) {
  ground(T.paper, { b: .22 });
  pop.fill(disc(540, 1005, 370), T.yellow);
  pop.fill(disc(540, 1005, 300), T.red);
  pop.fill(disc(540, 1005, 238), T.paper);
  glasses(505, 1012 + bob(te) * 6, 800, { band: T.blue, tilt: -.03 + bob(te + .5) * .012 });
  noGlassesSign(878, 1148 + bob(te + 1) * 5, 104, .06);
  star(185, 800 + bob(te) * 8, 44, T.red, -.1);
  star(905, 800 + bob(te + 1) * 8, 38, T.blue, .12);
  star(170, 1150 + bob(te + .5) * 8, 34, T.yellow, .05);
  if (mode === 'hook') {
    headline('BANNED BEFORE', 540, 438, 126, T.blue, T.yellow, p);
    headline('YOU COULD', 540, 572, 128, T.red, T.yellow, p);
    headline('BUY IT', 540, 692, 138, T.blue, T.yellow, p);
  } else {
    const out = E(seg(p, 0, .55));
    pop.save(); pop.translate(0, -out * 840);
    headline('FORGOTTEN TECH,', 540, 438, 112, T.blue, T.yellow, 1);
    headline('TWICE A DAY', 540, 572, 128, T.red, T.yellow, 1);
    slip('FOLLOW SILICON SAGAS', 540, 700, 50, 1, -.03, T.blue);
    pop.restore();
    const hp = seg(p, .35, 1);
    if (hp > 0) {
      headline('BANNED BEFORE', 540, 438, 126, T.blue, T.yellow, hp);
      headline('YOU COULD', 540, 572, 128, T.red, T.yellow, hp);
      headline('BUY IT', 540, 692, 138, T.blue, T.yellow, hp);
    }
  }
}
function cardHook(t, lt) {
  hookFrame(t, 'hook', 1);
  slip('AT THE BAR DOOR', 345, 1218, 40, seg(lt, .9, 1.35), -.05, T.blue);
}
function cardPrice(t, lt) {
  ground(T.blue, { y: .24 });
  headline('$1,500', 540, 458, 168, T.yellow, T.red, seg(lt, .05, .45));
  slip('EARLY BUYERS · 2013', 540, 592, 42, seg(lt, .5, .95), -.03, T.red);
  person(430, 965 + bob(t) * 4, 330, { shirt: T.red, band: T.yellow });
  const zp = E(seg(lt, 1.5, 2.1));
  if (zp > 0) {
    pop.save(); pop.translate(800, 845 + bob(t + .5) * 5); pop.rotate(.03);
    pop.fill(disc(0, 0, 168 * zp), T.paper);
    pop.outline(disc(0, 0, 168 * zp), 9, { closed: true });
    if (zp > .6) {
      pop.shape(rrect(-118, -78, 236, 150, 18), { b: .55 }, 8, { closed: true });
      const arrow = [[-72, 20], [6, 20], [6, 52], [72, 0], [6, -52], [6, -20], [-72, -20]];
      pop.fill(arrow, T.yellow);
      pop.outline(arrow, 5, { closed: true });
      pop.fill(rrect(-88, 88, 176, 26, 10), T.red);
      pop.outline(rrect(-88, 88, 176, 26, 10), 5, { closed: true });
    }
    pop.restore();
    pop.line([[672, 930], [585, 800]], 7);
  }
  priceTag(228, 1205, 285, '$1,500', -.10);
  slip('TINY SCREEN, ABOVE ONE EYE', 695, 1218, 34, seg(lt, 2.2, 2.65), -.03, T.blue);
}
function tile(x, y, w, p, ink, drawIcon, label) {
  if (p <= 0) return;
  const yy = y + (1 - E(p)) * -160;
  pop.save(); pop.translate(x, yy); pop.rotate((x - 540) * .00004);
  pop.fill(rrect(-w / 2 + 13, -w / 2 + 13, w, w, 26), ink);
  pop.shape(rrect(-w / 2, -w / 2, w, w, 26), T.paper, 9, { closed: true });
  drawIcon(w);
  pop.text(label, 0, w * .40, { size: 40, font: 'ArchivoBlack', fill: T.red });
  pop.restore();
}
function cardOkGlass(t, lt) {
  ground(T.yellow, { r: .26 });
  headline('OK GLASS', 540, 458, 160, T.blue, T.red, seg(lt, .05, .45));
  slip('SAY IT OUT LOUD', 540, 592, 44, seg(lt, .5, .95), -.03, T.blue);
  glasses(540, 812 + bob(t) * 5, 520, { band: T.red });
  tile(205, 1055, 300, seg(lt, .8, 1.25), T.blue, w => {
    pop.shape(rrect(-92, -62, 184, 128, 18), T.blue, 8, { closed: true });
    pop.fill(rrect(-38, -96, 76, 36, 10), T.blue);
    pop.outline(rrect(-38, -96, 76, 36, 10), 6, { closed: true });
    pop.fill(disc(0, 2, 44), T.paper); pop.outline(disc(0, 2, 44), 7, { closed: true });
    pop.fill(disc(0, 2, 22), { b: .55 }); pop.outline(disc(0, 2, 22), 5, { closed: true });
    pop.fill(disc(68, -38, 11), T.yellow); pop.outline(disc(68, -38, 11), 4, { closed: true });
  }, 'PHOTOS');
  tile(540, 1055, 300, seg(lt, 1.25, 1.7), T.red, w => {
    pop.shape(rrect(-108, -58, 150, 116, 18), T.red, 8, { closed: true });
    pop.fill([[42, -34], [108, -72], [108, 72], [42, 34]], T.red);
    pop.outline([[42, -34], [108, -72], [108, 72], [42, 34]], 7, { closed: true });
    pop.fill(disc(-58, -30, 15), T.paper); pop.outline(disc(-58, -30, 15), 5, { closed: true });
    pop.fill([[-38, -34], [14, 0], [-38, 34]], T.paper);
    pop.outline([[-38, -34], [14, 0], [-38, 34]], 5, { closed: true });
  }, 'VIDEO');
  tile(875, 1055, 300, seg(lt, 1.7, 2.15), T.blue, w => {
    pop.fill(rrect(-100, -88, 200, 150, 16), { b: .30 });
    pop.outline(rrect(-100, -88, 200, 150, 16), 7, { closed: true });
    pop.line([[-100, -30], [100, -30]], 6);
    pop.line([[-34, -88], [-34, 62]], 6);
    pop.line([[42, -88], [42, 62]], 6);
    pop.fill(pop.ribbon([[-78, 44], [-34, -30], [42, -30], [66, -66]], 17, { taper: .25, tmin: .6 }), T.red);
    pop.fill(disc(70, -70, 20), T.red); pop.outline(disc(70, -70, 20), 6, { closed: true });
    pop.fill(disc(70, -70, 8), T.paper);
  }, 'DIRECTIONS');
}
function cardCamera(t, lt) {
  ground(T.paper, { b: .22 });
  headline('NO CLEAR SIGN', 540, 458, 130, T.red, T.yellow, seg(lt, .05, .45));
  slip('THAT IT WAS RECORDING', 540, 592, 42, seg(lt, .5, .95), -.03, T.blue);
  const g = glasses(470, 900 + bob(t) * 5, 760, { band: T.blue, tilt: -.02 });
  const sp = seg(lt, 1.0, 1.7);
  if (sp > 0) {
    for (const dy of [-90, 0, 90]) {
      for (let i = 0; i < 7; i++) {
        const a = i / 7, b = a + .055;
        if (b > sp) break;
        pop.line([[lerp(g.camX, 905, a), lerp(g.camY, 1010 + dy, a)],
                  [lerp(g.camX, 905, b), lerp(g.camY, 1010 + dy, b)]], 6);
      }
    }
  }
  person(900, 1022 + bob(t + .5) * 4, 195, { shirt: { b: .45 }, glasses: false, mouth: 'o' });
  const mp = E(seg(lt, 1.8, 2.4));
  if (mp > 0) {
    pop.save(); pop.translate(262, 1118); pop.rotate(-.05);
    pop.line([[95, 95], [185, 185]], 30);
    pop.fill(disc(0, 0, 114 * mp), T.paper);
    pop.outline(disc(0, 0, 114 * mp), 11, { closed: true });
    if (mp > .6) {
      pop.fill(disc(0, 0, 52), T.paper); pop.outline(disc(0, 0, 52), 9, { closed: true });
      pop.fill(disc(0, 0, 27), { b: .9 });
      pop.fill(disc(-10, -10, 9), T.paper);
      pop.text('?', 78, -72, { size: 84, font: 'Anton', fill: T.red });
    }
    pop.restore();
  }
  slip('JUST A TINY CAMERA DOT', 685, 1218, 36, seg(lt, 2.35, 2.8), -.03, T.red);
}
function cardBans(t, lt) {
  ground({ b: .38 }, { y: .24 });
  headline('BARS SAID NO', 540, 458, 146, T.yellow, T.red, seg(lt, .05, .45));
  slip('RESTAURANTS TOO', 540, 592, 44, seg(lt, .5, .95), -.03, T.red);
  pop.save(); pop.translate(690, 985);
  pop.shape(rrect(-215, -300, 430, 560, 18), T.paper, 11, { closed: true });
  pop.fill(rrect(-170, -255, 340, 250, 14), { b: .30 });
  pop.outline(rrect(-170, -255, 340, 250, 14), 7, { closed: true });
  pop.line([[0, -255], [0, -5]], 7);
  pop.fill(rrect(-170, 35, 340, 180, 14), T.yellow);
  pop.outline(rrect(-170, 35, 340, 180, 14), 7, { closed: true });
  pop.fill(disc(150, 125, 17), T.red); pop.outline(disc(150, 125, 17), 6, { closed: true });
  pop.restore();
  const signP = E(seg(lt, .7, 1.2));
  if (signP > 0) noGlassesSign(690, 855 + bob(t) * 4, 128 * signP, Math.sin(t * 2) * .03);
  const walk = E(seg(lt, 1.3, 2.6));
  person(lerp(430, 265, walk), 1005 + Math.abs(bob(t * 2)) * -6, 265,
    { shirt: T.red, band: T.blue, mouth: 'flat', tilt: -.04 });
  if (walk > .15) {
    pop.fill(pop.ribbon([[455, 725], [330, 688], [215, 725]], 20, { taper: .25, tmin: .6 }), T.yellow);
    pop.fill([[215, 725], [278, 690], [272, 762]], T.yellow);
    pop.outline([[215, 725], [278, 690], [272, 762]], 5, { closed: true });
  }
  slip('WORRIED ABOUT SECRET FILMING', 540, 1235, 36, seg(lt, 2.5, 2.95), -.03, T.blue);
}
function cardSalesEnd(t, lt) {
  ground(T.blue, { y: .24 });
  headline('SALES ENDED', 540, 458, 148, T.yellow, T.red, seg(lt, .05, .45));
  slip('PUBLIC SALES · 2015', 540, 592, 44, seg(lt, .5, .95), -.03, T.red);
  pop.save(); pop.translate(540, 980);
  pop.shape(rrect(-360, -250, 720, 470, 20), T.paper, 11, { closed: true });
  pop.fill(rrect(-360, -250, 720, 74, 20), T.red);
  pop.text('FOR SALE', 0, -212, { size: 52, font: 'ArchivoBlack', fill: T.paper });
  glasses(0, 30 + bob(t) * 4, 560, { band: T.blue });
  const shut = E(seg(lt, 1.2, 2.5));
  if (shut > 0) {
    const sh = 470 * shut;
    pop.save(); pop.clip(rectPts(-360, -250, 720, 470));
    pop.fill(rectPts(-360, -250, 720, sh), { b: .30 });
    for (let i = 0; i < 9; i++) pop.line([[-360, -250 + i * 56], [360, -250 + i * 56]], 6);
    pop.fill(rrect(-360, -250 + sh - 34, 720, 34, 8), T.yellow);
    pop.outline(rrect(-360, -250 + sh - 34, 720, 34, 8), 6, { closed: true });
    pop.restore();
    pop.outline(rrect(-360, -250, 720, 470, 20), 11, { closed: true });
  }
  pop.restore();
  priceTag(202, 762, 262, '$1,500', -.14);
  pop.line([[92, 815], [312, 710]], 13);
  slip('UNDER TWO YEARS AFTER LAUNCH', 540, 1235, 36, seg(lt, 2.7, 3.15), -.03, T.blue);
}
function cardQuestion(t, lt) {
  ground(T.paper, { b: .22 });
  pop.fill(rectPts(-60, 760, 600, 700), T.yellow);
  pop.fill(rectPts(540, 760, 600, 700), { b: .38 });
  headline('CAMERA GLASSES', 540, 448, 112, T.red, T.yellow, seg(lt, .02, .26));
  headline('OR', 540, 568, 92, T.blue, T.yellow, seg(lt, .13, .37));
  headline('PHONE CAMERA?', 540, 692, 112, T.blue, T.yellow, seg(lt, .24, .48));
  glasses(270, 1002 + bob(t) * 6, 500, { band: T.blue, tilt: -.04 });
  pop.save(); pop.translate(800, 990 + bob(t + 1) * 5); pop.rotate(.04);
  pop.shape(rrect(-130, -255, 260, 510, 36), T.paper, 11, { closed: true });
  pop.fill(rrect(-104, -200, 208, 380, 20), { b: .30 });
  pop.outline(rrect(-104, -200, 208, 380, 20), 6, { closed: true });
  pop.fill(disc(0, -95, 74), T.paper); pop.outline(disc(0, -95, 74), 9, { closed: true });
  pop.fill(disc(0, -95, 42), { b: .55 }); pop.outline(disc(0, -95, 42), 6, { closed: true });
  pop.fill(disc(-16, -112, 13), T.paper);
  pop.fill(disc(58, -168, 13), T.yellow); pop.outline(disc(58, -168, 13), 5, { closed: true });
  pop.fill(rrect(-58, 60, 116, 30, 12), T.red);
  pop.outline(rrect(-58, 60, 116, 30, 12), 5, { closed: true });
  pop.fill(disc(0, 222, 17), { b: .45 }); pop.outline(disc(0, 222, 17), 5, { closed: true });
  pop.restore();
  star(120, 800, 42, T.red, -.08);
  star(960, 800, 42, T.blue, .08);
  slip('PICK ONE', 500, 1218, 46, seg(lt, .42, .72), -.03, T.red);
}
function cardWork(t, lt) {
  ground(T.paper, { b: .22 });
  pop.fill(rectPts(-60, 740, 600, 720), { b: .30 });
  pop.fill(rectPts(540, 740, 600, 720), T.yellow);
  headline('GLASS WENT', 540, 448, 132, T.blue, T.yellow, seg(lt, .05, .35));
  headline('TO WORK', 540, 580, 132, T.red, T.yellow, seg(lt, .2, .5));
  const wp = E(seg(lt, .5, 1.1));
  if (wp > 0) {
    pop.save(); pop.translate(0, (1 - wp) * 160);
    person(272, 990 + bob(t) * 4, 270, { shirt: T.blue, band: T.red, noHair: true });
    pop.save(); pop.translate(272, 990 - 270 * .62 + bob(t) * 4);
    pop.fill(ellipsePts(0, 0, 150, 92, 48, Math.PI, Math.PI * 2), T.yellow);
    pop.outline(ellipsePts(0, 0, 150, 92, 48, Math.PI, Math.PI * 2), 8, { closed: false });
    pop.shape(rrect(-168, -16, 336, 34, 14), T.yellow, 8, { closed: true });
    pop.restore();
    pop.save(); pop.translate(105, 782); pop.rotate(t * .5);
    for (let i = 0; i < 8; i++) {
      pop.save(); pop.rotate(i * Math.PI / 4);
      pop.fill(rrect(-17, -78, 34, 42, 8), T.paper);
      pop.outline(rrect(-17, -78, 34, 42, 8), 5, { closed: true });
      pop.restore();
    }
    pop.fill(disc(0, 0, 52), T.paper); pop.outline(disc(0, 0, 52), 7, { closed: true });
    pop.fill(disc(0, 0, 22), { b: .38 }); pop.outline(disc(0, 0, 22), 5, { closed: true });
    pop.restore();
    pop.shape(rrect(360, 1130, 150, 105, 12), T.paper, 8, { closed: true });
    pop.line([[435, 1130], [435, 1235]], 6);
    pop.restore();
  }
  const hp = E(seg(lt, .85, 1.45));
  if (hp > 0) {
    pop.save(); pop.translate(0, (1 - hp) * 160);
    person(808, 990 + bob(t + 1) * 4, 270, { shirt: { b: .45 }, band: T.blue, noHair: true,
      skin: { r: .38, y: .26 } });
    pop.save(); pop.translate(808, 990 - 270 * .66 + bob(t + 1) * 4);
    pop.shape(rrect(-118, -58, 236, 84, 20), T.paper, 8, { closed: true });
    pop.fill(rrect(-16, -44, 32, 56, 6), T.red);
    pop.fill(rrect(-28, -32, 56, 32, 6), T.red);
    pop.restore();
    pop.fill(rrect(612, 1120, 34, 96, 8), T.red);
    pop.fill(rrect(581, 1151, 96, 34, 8), T.red);
    pop.outline(rrect(612, 1120, 34, 96, 8), 5, { closed: true });
    pop.outline(rrect(581, 1151, 96, 34, 8), 5, { closed: true });
    pop.restore();
  }
  slip('FACTORIES + HOSPITALS', 540, 682, 42, seg(lt, 1.3, 1.75), -.03, T.red);
  const endP = seg(lt, 2.75, 3.2);
  if (endP > 0) slip('SALES ENDED IN 2023', 540, 1235, 42, endP, -.03, T.blue);
}
function cardEnd(t, lt) {
  const p = seg(lt, 0.95, 1.75);
  const te = lerp(t, 30, E(p));
  hookFrame(t, 'end', p, te);
}
const DRAW = [cardHook, cardPrice, cardOkGlass, cardCamera, cardBans, cardSalesEnd, cardQuestion, cardWork, cardEnd];
function cardAtTime(t) { let i = 0; CARDS.forEach((c, j) => { if (t >= c) i = j; }); return i; }

function drawCue(t) {
  pop.fill(rectPts(60, 300, 960, 34), T.paper);
  pop.outline(rectPts(60, 300, 960, 34), 4, { closed: true });
  pop.text('Sources: Google', 540, 318, { size: 24, font: 'Archivo', weight: '700' });
  const cue = CUES.find(c => t >= c.t - .05 && t < c.end);
  pop.fill(rectPts(50, 1286, 1008, 142), T.red);
  pop.fill(rectPts(36, 1272, 1008, 142), T.paper);
  pop.outline(rectPts(36, 1272, 1008, 142), 6, { closed: true });
  if (!cue) return;
  const words = cue.text.split(' '), times = WORDS[cue.id] || words.map((_, i) => i * .3);
  const wrap = size => {
    const ls = []; let cur = [];
    for (const w of words) {
      if (pop.measure([...cur, w].join(' '), { size, font: 'Archivo', weight: '700' }) > 920 && cur.length) { ls.push(cur); cur = [w]; }
      else cur.push(w);
    }
    if (cur.length) ls.push(cur);
    return ls;
  };
  let size = 43, lines = wrap(size);
  if (lines.length > 2) { size = 37; lines = wrap(size); }
  if (lines.length > 2) { size = 32; lines = wrap(size); }
  if (lines.length > 2) { size = 28; lines = wrap(size); }
  let idx = 0;
  lines.forEach((lineWords, li) => {
    let x = 78; const y = lines.length === 1 ? 1346 : lines.length === 2 ? 1322 + li * 52 : 1306 + li * 42;
    for (const w of lineWords) {
      if (t >= cue.t + (times[idx] ?? idx * .3)) pop.text(w, x, y, { size, font: 'Archivo', weight: '700', align: 'left' });
      x += pop.measure(w + ' ', { size, font: 'Archivo', weight: '700' }); idx++;
    }
  });
}

export function renderFilm(cv, t, opt = {}) {
  if (!pop) pop = createPop(cv, { W, H });
  const idx = cardAtTime(t), lt = t - CARDS[idx];
  pop.begin({ x: 540, y: 960, zoom: 1 }, { desk: null });
  DRAW[idx](t, lt);
  if (!opt.nosub) drawCue(t);
  const settle = idx === 0 || idx === 8 ? 1 : E(seg(lt, 0, .38));
  const off = 1 + (1 - settle) * 5;
  pop.present({ cell: 7, off: [[off, -off * .7], [-off * .8, off * .6], [off * .5, off]], offMax: 9, age: .06, rough: .08 });
}
export function buildEvents() {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  CARDS.slice(1, 8).forEach(c => add(c, 'thud', { g: .9 }));
  add(27.90, 'thud', { g: .7 });
  add(0.35, 'pop', { g: .8, n: 2 });
  [0.6, 1.1, 1.6].forEach((x, i) => add(x, 'tick', { g: .45, n: i }));
  add(1.35, 'pop', { g: .7, n: 4 });
  add(3.65, 'pop', { g: .75, n: 4 });
  [4.0, 4.4, 4.8].forEach((x, i) => add(x, 'tick', { g: .5, n: i }));
  add(5.35, 'ding', { g: .6 });
  add(6.5, 'pop', { g: .7, n: 3 });
  add(7.85, 'chirp', { g: .8 });
  [8.35, 8.8, 9.25].forEach((x, i) => add(x, 'pop', { g: .65, n: i + 2 }));
  add(9.9, 'ding', { g: .6 });
  [11.15, 11.5, 11.85].forEach((x, i) => add(x, 'tick', { g: .5, n: i }));
  add(12.45, 'pop', { g: .75, n: 5 });
  add(13.05, 'ding', { g: .55 });
  add(14.5, 'thud', { g: .85 });
  add(15.2, 'whoosh', { g: .55 });
  add(16.5, 'pop', { g: .7, n: 3 });
  add(18.6, 'whoosh', { g: .65 });
  [19.0, 19.4, 19.8].forEach((x, i) => add(x, 'tick', { g: .5, n: 4 - i }));
  add(20.35, 'thud', { g: .85 });
  add(21.45, 'ding', { g: .75 });
  add(22.3, 'pop', { g: .7, n: 4 });
  add(23.95, 'pop', { g: .75, n: 4 });
  add(24.3, 'pop', { g: .75, n: 5 });
  add(25.0, 'ding', { g: .6 });
  add(26.25, 'thud', { g: .8 });
  add(27.2, 'ding', { g: .65 });
  add(29.15, 'loop', { g: .8 });
  LINES.forEach(L => add(L.t, 'voice', { id: L.id }));
  return ev.sort((a, b) => a.t - b.t);
}
