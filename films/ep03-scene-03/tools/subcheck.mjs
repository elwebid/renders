// Subtitle single-line width verification (measured with real Plex Sans 500 30px, the subtitle font).
import path from 'path';
const LIB = process.env.LIB || path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const { openDemo, closeServer } = await import(path.join(LIB, 'core/render/page.mjs'));
const dir = path.resolve(process.argv[2] || '.');
const { browser, page } = await openDemo(dir, { q: 'nogl=1', gl: false });
const r = await page.evaluate(() => window.SUBCHECK);
await browser.close();
closeServer();
console.log(`safe width ${r.safe}px (single-line English subtitles)`);
for (const c of r.cues) {
  console.log(`${c.ok ? 'OK  ' : 'WIDE'} ${c.id.padEnd(6)} ${String(c.we).padStart(4)}px  ${c.en}`);
}
process.exit(r.ok ? 0 : 1);
