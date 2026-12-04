// Stills for this film: same as core/render/still.mjs, but the screenshot timeout is raised to 180 s.
// SwiftShader's ReadPixels stall makes a 1080x1920 screenshot take ~50 s, over Playwright's 30 s default.
// Usage: node tools/stills.mjs <t> [<t> ...] [--q 'k=v&..'] [--prefix r1_] [--out dir] [--size 1080x1920]
import fs from 'fs'; import path from 'path';
import { openDemo, closeServer, requireDemo, takeSize, glLost, GL_LOST_HELP } from '/home/hatch/workspace/bayesian-ep01/lemo-opuscar/core/render/page.mjs';
const args = process.argv.slice(2);
const take = k => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : null; };
const { w, h } = takeSize(args), out = take('--out'), q = take('--q') || '', prefix = take('--prefix') || 't_';
const dir = '/home/hatch/workspace/ss-reel-01-msn-nudge';
requireDemo(dir);
const times = args;
if (!times.length) { console.error('usage: node tools/stills.mjs <t> [<t> ...]'); process.exit(2); }
const outDir = out || path.join(dir, 'stills'); fs.mkdirSync(outDir, { recursive: true });
const { browser, page } = await openDemo(dir, { w, h, q, warnings: true });
for (const ts of times) {
  const t0 = Date.now();
  await page.evaluate(t => window.render(t), parseFloat(ts));
  const f = path.join(outDir, `${prefix}${ts}.jpg`);
  await page.screenshot({ path: f, type: 'jpeg', quality: 92, timeout: 180000 }); console.log(f, Date.now() - t0 + 'ms');
  const lost = await glLost(page);
  if (lost) { fs.rmSync(f, { force: true }); console.error(`the WebGL context (${lost}) was lost by t = ${ts} s: ${GL_LOST_HELP}`); process.exit(1); }
}
await browser.close(); closeServer();
