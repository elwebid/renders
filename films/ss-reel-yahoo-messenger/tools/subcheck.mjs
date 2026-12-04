// Check subtitle line widths/counts AND verify all TEXTS(t) boxes stay inside Facebook Reels center-vertical safe zone (y in [288, 1440]).
// Usage: node films/ss-reel-yahoo-messenger/tools/subcheck.mjs films/ss-reel-yahoo-messenger
import path from 'path';

const LIB = process.env.LIB || path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const { openDemo, closeServer } = await import(path.join(LIB, 'core/render/page.mjs'));
const dir = path.resolve(process.argv[2] || '.');
const { browser, page } = await openDemo(dir, { w: 1080, h: 1920, q: 'nogl=1', gl: false });

const res = await page.evaluate(() => {
  const sc = window.SUBCHECK;
  const safeViolations = [];
  const step = 0.05;
  for (let t = 0; t <= window.DUR; t += step) {
    window.render(t);
    for (const b of window.TEXTS(t) || []) {
      if (b.pass) continue;
      if (b.y0 < 288 || b.y1 > 1440 || b.x0 < 20 || b.x1 > 1060) {
        safeViolations.push({
          t: +t.toFixed(2),
          id: b.id,
          text: b.text,
          box: [Math.round(b.x0), Math.round(b.y0), Math.round(b.x1), Math.round(b.y1)],
        });
      }
    }
  }
  return { sc, safeViolations };
});

await browser.close();
closeServer();

const { sc, safeViolations } = res;
console.log(`safe width ${sc.safe}px (max 2 lines per cue, never clipped)`);
for (const c of sc.cues) {
  console.log(`${c.ok ? 'OK  ' : 'WIDE'} ${c.id.padEnd(5)} maxW ${String(c.maxW).padStart(4)}px (${c.lines.length}L)  ${c.lines.join(' / ')}`);
}
if (safeViolations.length) {
  console.log(`SAFE-ZONE VIOLATIONS (${safeViolations.length}):`);
  const seen = new Set();
  for (const v of safeViolations) {
    const k = `${v.id}:${v.text}`;
    if (!seen.has(k)) {
      seen.add(k);
      console.log(`  FAIL t=${v.t}s ${v.id} box=[${v.box.join(',')}] ${JSON.stringify(v.text)}`);
    }
  }
} else {
  console.log('Reels safe zone [y: 288..1440]: ALL TEXTS OK');
}

const ok = sc.ok && safeViolations.length === 0;
console.log(ok ? 'subcheck OK' : 'subcheck FAILED');
process.exit(ok ? 0 : 1);
