// Entry point for Episode 5, Scene 4 ("Flaw #3: The Broken Feedback Loop")
import { clamp } from '/core/lib.js';
import { DUR, buildEvents } from './timeline.js';
import { makePhosphor } from './phosphor.js';
import { createScene } from './draw.js';

const W = 1920;
const H = 1080;

const params = new URLSearchParams(location.search);
const NO_GL = params.get('nogl') === '1';
const NO_SUB = params.get('nosub') === '1';

const outCanvas = document.getElementById('out');
const mkLayer = () => {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  return c;
};
const chA = mkLayer();
const chB = mkLayer();
const chSub = mkLayer();
const ctxA = chA.getContext('2d');
const ctxB = chB.getContext('2d');
const ctxSub = chSub.getContext('2d');

const phosphor = NO_GL ? null : makePhosphor(outCanvas);
const glyphData = await fetch('src/glyphs.json').then(r => {
  if (!r.ok) throw new Error('Failed to load src/glyphs.json: ' + r.status);
  return r.json();
});
await document.fonts.ready;

const scene = createScene(glyphData);

window.DUR = DUR;
window.EV = buildEvents();
window.TEXTS = t => scene.getTexts(t);
window.render = t => {
  if (NO_GL) return;
  const tc = clamp(t, 0, DUR);
  scene.renderScene(ctxA, ctxB, ctxSub, tc, NO_SUB);
  if (phosphor) {
    const powerOn = tc < 0.45 ? clamp(tc / 0.45) : 1.0;
    phosphor.render(chA, chB, chSub, {
      frame: Math.round(tc * 24),
      powerOn,
      hasSubs: !NO_SUB,
    });
  }
};

window.render(0);
window.READY = true;
