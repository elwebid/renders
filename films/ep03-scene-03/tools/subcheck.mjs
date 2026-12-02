// Check rendered subtitle pixel widths using the real loaded Inter font.
// Usage: node films/ep03-scene-03/tools/subcheck.mjs films/ep03-scene-03
import path from 'path';
import { openDemo, closeServer } from '../../../core/render/page.mjs';

const dir = path.resolve(process.argv[2] || 'films/ep03-scene-03');
const { browser, page } = await openDemo(dir, { q: 'nogl=1', gl: false });
const res = await page.evaluate(() => window.SUBCHECK);
await browser.close();
closeServer();

let widest = 0;
for (const c of res.cues) {
  widest = Math.max(widest, c.maxW);
  if (!c.ok) console.error(`OVERFLOW ${c.id}: ${c.maxW}px > ${res.safe}px | ${c.lines.join(' / ')}`);
}
console.log(`subcheck: ${res.cues.length} cues · widest ${widest}px / ${res.safe}px · ${res.ok ? 'OK' : 'FAIL'}`);
process.exit(res.ok ? 0 : 1);
