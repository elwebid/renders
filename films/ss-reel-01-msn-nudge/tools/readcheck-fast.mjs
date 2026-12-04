// Fast reading-time check for this film: same rules as core/render/readcheck.mjs (step 0.1, latin 15 cps, pad 1.5, min 1.5),
// but it does NOT call window.render(t): the text boxes come from window.TEXTS(t), which only needs the film update and the
// camera math (applyAt), never the pixels. On SwiftShader the full readcheck renders every sample and takes ~20 min;
// this runs in under a minute and checks exactly the same boxes.
// Usage: node tools/readcheck-fast.mjs [--step 0.1]
import { openDemo, closeServer, requireDemo, takeSize } from '/home/hatch/workspace/bayesian-ep01/lemo-opuscar/core/render/page.mjs';
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const STEP = +opt('--step', 0.1), LATIN = 15, CJK = 4.5, PAD = 1.5, MIN = 1.5;
const dir = '/home/hatch/workspace/ss-reel-01-msn-nudge';
requireDemo(dir);
const { w: VW, h: VH } = takeSize(['--size', '1080x1920']);
const { browser, page } = await openDemo(dir, { w: VW, h: VH, q: 'n=1', gl: false });
const res = await page.evaluate(({ STEP }) => {
  if (typeof window.TEXTS !== 'function') return { noTexts: true };
  if (!(window.DUR > 0)) return { noDur: true };
  const W = innerWidth, H = innerHeight, seen = {}, partial = {}, passing = {};
  for (let t = 0; t <= window.DUR; t += STEP) {
    const vis = new Set();
    for (const b of window.TEXTS(t) || []) {
      b.id = String(b.id);
      const key = b.id + '\u0000' + b.text;
      if (b.pass) { passing[key] ??= { id: b.id, text: b.text, t0: t }; continue; }
      if (!(b.x0 >= 0 && b.y0 >= 0 && b.x1 <= W && b.y1 <= H)) { partial[key] ??= { id: b.id, text: b.text, t0: t }; continue; }
      vis.add(key);
      const s = seen[key] ??= { id: b.id, text: b.text, t0: t, run: 0, done: false };
      if (!s.done) s.run = Math.min(t + STEP, window.DUR) - s.t0;
    }
    for (const k in seen) if (!vis.has(k)) seen[k].done = true;
  }
  for (const k in partial) if (seen[k]) delete partial[k];
  return { seen: Object.values(seen), partial: Object.values(partial), passing: Object.values(passing) };
}, { STEP });
await browser.close(); closeServer();
if (res.noTexts || res.noDur || (!res.seen.length && !res.partial.length && !res.passing.length)) { console.error('readcheck-fast: NOT CHECKED'); process.exit(2); }
const isCJK = ch => /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(ch);
const need = text => { let cjk = 0, other = 0; for (const ch of text) { if (/\s/.test(ch)) continue; isCJK(ch) ? cjk++ : other++; } return Math.max(MIN, cjk / CJK + other / LATIN + PAD); };
let bad = 0;
for (const s of res.seen) {
  const n = need(s.text), ok = s.run >= n - 1e-6; if (!ok) bad++;
  console.log(`${ok ? 'OK ' : 'BAD'} ${s.id.padEnd(18)} at ${s.t0.toFixed(2)}s  ${String([...s.text].filter(c => !/\s/.test(c)).length).padStart(3)} chars  need ${n.toFixed(2)}s  got ${s.run.toFixed(2)}s  ${JSON.stringify(s.text.slice(0, 24))}`);
}
for (const s of res.partial) { bad++; console.log(`BAD ${s.id.padEnd(18)} at ${s.t0.toFixed(2)}s  never fully visible (its box is outside the frame)  ${JSON.stringify(s.text.slice(0, 24))}`); }
for (const s of res.passing) console.log(`--  ${s.id.padEnd(18)} at ${s.t0.toFixed(2)}s  passing (pass: true), not timed  ${JSON.stringify(s.text.slice(0, 24))}`);
process.exit(bad ? 1 : 0);
