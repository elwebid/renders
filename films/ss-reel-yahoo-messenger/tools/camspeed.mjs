// LIB=/home/firman/lemo-opuscar node films/ss-reel-yahoo-messenger/tools/camspeed.mjs [out.json]
import fs from 'fs';
import path from 'path';

const LIB = process.env.LIB || path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const { openDemo, closeServer } = await import(path.join(LIB, 'core/render/page.mjs'));
const dir = decodeURIComponent(new URL('..', import.meta.url).pathname).replace(/\/$/, '');
const { browser, page } = await openDemo(dir, { w: 1080, h: 1920, q: 'nogl=1', gl: false });

const out = await page.evaluate(() => {
  const r = [];
  let prev = null;
  for (let f = 0; f <= Math.round(window.DUR * 30); f++) {
    const t = f / 30;
    const d = window.DBG(t);
    const c = d.cam;
    const g = d.tg;
    const v = [g[0] - c[0], g[1] - c[1], g[2] - c[2]];
    const L = Math.hypot(...v);
    const u = v.map(x => x / L);
    if (prev) {
      const dot = Math.min(1, Math.max(-1, u[0] * prev.u[0] + u[1] * prev.u[1] + u[2] * prev.u[2]));
      const ang = Math.acos(dot) * 30;
      const tr = (Math.hypot(c[0] - prev.c[0], c[1] - prev.c[1], c[2] - prev.c[2]) * 30) / L;
      r.push([+t.toFixed(3), +ang.toFixed(3), +tr.toFixed(3)]);
    }
    prev = { u, c };
  }
  return r;
});

fs.writeFileSync(process.argv[2] || path.join(dir, 'out/camspeed.json'), JSON.stringify(out));
console.log(
  'frames',
  out.length,
  'max ang',
  Math.max(...out.map(x => x[1])).toFixed(2),
  'max tr',
  Math.max(...out.map(x => x[2])).toFixed(2)
);
await browser.close();
closeServer();
