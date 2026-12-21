// Subtitle single-line width check, measured in the page with the real fonts (Inter 500 32 px).
// usage (from the library root): node films/ep05-scene-03/tools/subcheck.mjs films/ep05-scene-03
import path from 'path';
const LIB = process.env.LIB || path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const { openDemo, closeServer } = await import(path.join(LIB, 'core/render/page.mjs'));
const dir = path.resolve(process.argv[2] || '.');
const { browser, page } = await openDemo(dir, { q: 'nogl=1' });
const r = await page.evaluate(() => window.SUBCHECK);
await browser.close(); closeServer();
console.log(`safe width ${r.safe}px`);
for (const c of r.cues) {
  console.log(`${c.ok ? 'OK  ' : 'WIDE'} ${c.id.padEnd(4)} max ${String(c.maxW).padStart(4)}px  ${c.lines.join(' / ')}`);
}
console.log(r.ok ? 'all subtitle lines fit within safe width' : 'some subtitle lines are too wide');
process.exit(r.ok ? 0 : 1);
