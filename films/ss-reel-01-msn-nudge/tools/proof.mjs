// Local proof render of a frame range (the closing hold / loop return): same page
// pipeline as tools/stills.mjs, but screenshots are piped to ffmpeg as a video so the
// motion can be checked. Usage: node tools/proof.mjs <f0> <f1> [--fps 30] [--out out/proof.mp4]
// Frames are 0-based at 30 fps: f=960 is t=32.0 s, f=1002 is t=33.4 s.
import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process';
import { openDemo, closeServer, requireDemo, takeSize, glLost, GL_LOST_HELP } from '/home/hatch/workspace/bayesian-ep01/lemo-opuscar/core/render/page.mjs';
const args = process.argv.slice(2);
const take = k => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : null; };
const { w, h } = takeSize(['--size', '1080x1920']);
const fps = +take('--fps') || 30, out = take('--out') || '/home/hatch/workspace/ss-reel-01-msn-nudge/out/proof-close.mp4';
const dir = '/home/hatch/workspace/ss-reel-01-msn-nudge';
requireDemo(dir);
const f0 = +args[0], f1 = +args[1];
if (!Number.isInteger(f0) || !Number.isInteger(f1) || f1 < f0) { console.error('usage: node tools/proof.mjs <f0> <f1> [--fps 30] [--out out/proof.mp4]'); process.exit(2); }
const tmp = fs.mkdtempSync('/tmp/ss01-proof-');
const { browser, page } = await openDemo(dir, { w, h, q: '', warnings: true });
for (let f = f0; f <= f1; f++) {
  const t0 = Date.now();
  await page.evaluate(t => window.render(t), f / fps);
  const fp = path.join(tmp, `f${String(f).padStart(4, '0')}.jpg`);
  await page.screenshot({ path: fp, type: 'jpeg', quality: 92, timeout: 600000 });
  const lost = await glLost(page);
  if (lost) { console.error(`WebGL context (${lost}) lost at frame ${f}: ${GL_LOST_HELP}`); process.exit(1); }
  console.log(`frame ${f} t=${(f / fps).toFixed(3)} ${Date.now() - t0}ms`);
}
await browser.close(); closeServer();
await new Promise((res, rej) => {
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(tmp, 'f%04d.jpg'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', out]);
  ff.on('error', rej); ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg exit ' + c)));
});
fs.rmSync(tmp, { recursive: true, force: true });
console.log('proof written:', out, `frames ${f0}..${f1}`);
