// Probe: time window.render(t) at a given ?post quality, with a long timeout.
// Usage: node tools/probe-post.mjs <post> <t1> [t2 ...]
import path from 'path';
const LIB = process.env.LIB || path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const { openDemo, closeServer } = await import(path.join(LIB, 'core/render/page.mjs'));
const dir = path.resolve('.');
const post = process.argv[2];
const ts = process.argv.slice(3).map(Number);
const { browser, page } = await openDemo(dir, { q: `post=${post}`, gl: true });
for (const t of ts) {
  const t0 = Date.now();
  await page.evaluate(tt => window.render(tt), t, { timeout: 300000 });
  console.log(`post=${post} t=${t} render ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}
await browser.close();
closeServer();
