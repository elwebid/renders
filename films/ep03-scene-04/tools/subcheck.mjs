// Subtitle single-line width check, measured in the real page with loaded OFL fonts (IBM Plex Sans 500 32 px).
// Every English subtitle cue must fit within SAFE = 1520 px on a single unwrapped line.
// Usage (from library root): node films/ep03-scene-04/tools/subcheck.mjs films/ep03-scene-04
import path from 'path';
const LIB = process.env.LIB || path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const { openDemo, closeServer } = await import(path.join(LIB, 'core/render/page.mjs'));
const dir = path.resolve(process.argv[2] || '.');
const SAFE = 1520;

const { browser, page } = await openDemo(dir);
const r = await page.evaluate((SAFE) => {
  const c = document.createElement('canvas').getContext('2d');
  const cues = window.SUBCHECK_CUES || [];
  const rows = cues.map(q => {
    c.font = '500 32px PS';
    const we = Math.round(c.measureText(q.en).width);
    const ok = we <= SAFE && !/\n/.test(q.en);
    return { id: q.id, en: q.en, we, ok };
  });
  return { n: rows.length, rows, ok: rows.length > 0 && rows.every(x => x.ok) };
}, SAFE);
await browser.close();
closeServer();

console.log(`safe width ${SAFE}px · ${r.n} cues (English: IBM Plex Sans 500 32px, single line)`);
for (const c of r.rows) console.log(`${c.ok ? 'OK  ' : 'WIDE'} ${c.id.padEnd(6)} ${String(c.we).padStart(4)}px   ${c.en}`);
console.log(r.ok ? 'all subtitle lines fit on one line' : 'some lines are too wide (or no cues loaded)');
process.exit(r.ok ? 0 : 1);
