// Verify single-line English subtitle widths (<= 1520 px) & hold durations (>= max(1.8, speech + 0.55 s)) + SRT format.
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEMO = path.resolve(HERE, '..');
const LIB = process.env.LIB || path.resolve(DEMO, '../..');
const { openDemo, closeServer } = await import(path.join(LIB, 'core/render/page.mjs'));

const { browser, page } = await openDemo(DEMO, { w: 1920, h: 1080, q: 'nogl=1' });
const rows = await page.evaluate(() => window.SUBCHECK());
await browser.close();
closeServer();

let bad = 0;
for (const r of rows) {
  if (!r.ok) bad++;
  console.log(`${r.ok ? 'OK ' : 'BAD'} ${r.id}  ${String(r.we).padStart(4)}px  ${r.dur.toFixed(2)}s  ${r.en}`);
}

const srt = process.argv[2] || path.join(DEMO, 'subtitles_en.srt');
if (fs.existsSync(srt)) {
  const blocks = fs.readFileSync(srt, 'utf8').trim().split(/\r?\n\r?\n/);
  for (const b of blocks) {
    const L = b.split(/\r?\n/);
    const txt = L.slice(2);
    if (txt.length !== 1 || !txt[0].trim()) {
      bad++;
      console.log(`BAD srt cue ${L[0]}: ${JSON.stringify(txt)}`);
    }
  }
  console.log(`srt: ${blocks.length} single-line cues checked`);
}

console.log(bad ? `subcheck: ${bad} problems` : `subcheck: OK (${rows.length} single-line English cues <= 1520 px)`);
process.exit(bad ? 1 : 0);
