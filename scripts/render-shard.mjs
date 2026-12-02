#!/usr/bin/env node
// Sharded Lemo-Opuscar video renderer built on $LIB/core/render/page.mjs.
// Usage:
//   node render-shard.mjs <demoDir> [--lib /path/to/lemo-opuscar] [--fps 24] [--workers 4]
//     [--size 1920x1080] [--crf 14] [--jpeg-quality 95] [--q 'k=v']
//     [--shard 1/8 | --start 0 --end 143] [--out seg-01.mp4] [--meta seg-01.json]
//
// Does not require patching upstream lemo-opuscar: imports page.mjs directly from --lib (or $LIB / cwd).

import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { spawn, execFileSync } from 'child_process';

const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : d;
};

const dir = args[0];
if (!dir || dir.startsWith('--')) {
  console.error('usage: node render-shard.mjs <demoDir> [--lib <lemo-opuscar>] [--shard i/n | --start a --end b] [--fps 24] [--workers 4] [--crf 14] [--out seg.mp4] [--meta seg.json]');
  process.exit(2);
}

const libDir = path.resolve(opt('--lib', process.env.LIB || process.cwd()));
const pageModPath = path.join(libDir, 'core', 'render', 'page.mjs');
if (!fs.existsSync(pageModPath)) {
  console.error(`cannot find ${pageModPath}; pass --lib <path-to-lemo-opuscar> or set LIB`);
  process.exit(2);
}

const { openDemo, closeServer, requireDemo, takeSize, GL_LOST_HELP, glLost } =
  await import(pathToFileURL(pageModPath).href);

const { w: W, h: H } = takeSize(args);
requireDemo(dir);

const FPS = Number(opt('--fps', 24));
const WK = Number(opt('--workers', 4));
const CRF = Number(opt('--crf', 14));
const JQ = Number(opt('--jpeg-quality', 95));
const Q = opt('--q', '');
const shardArg = opt('--shard', '');
const startArg = opt('--start', '');
const endArg = opt('--end', '');
const metaPath = opt('--meta', '');

if (!(FPS > 0) || !Number.isInteger(WK) || WK < 1) {
  console.error('bad --fps / --workers: fps must be > 0, workers an integer >= 1');
  process.exit(2);
}
if (!(CRF >= 0 && CRF <= 51)) {
  console.error('bad --crf: must be 0..51');
  process.exit(2);
}
if (!(JQ >= 1 && JQ <= 100)) {
  console.error('bad --jpeg-quality: must be 1..100');
  process.exit(2);
}
if (shardArg && (startArg !== '' || endArg !== '')) {
  console.error('use either --shard i/n or --start/--end, not both');
  process.exit(2);
}

const out = path.resolve(opt('--out', path.join(dir, 'out', 'video.mp4')));
const outDir = path.dirname(out);
const base = path.basename(out, path.extname(out));
fs.mkdirSync(outDir, { recursive: true });

let segDir = null;
let cleaned = false;
const procs = new Set();
const cleanup = () => {
  if (cleaned) return;
  cleaned = true;
  for (const p of procs) p.kill('SIGKILL');
  try {
    if (segDir) fs.rmSync(segDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  } catch (e) {
    console.error(`could not remove ${segDir} (${e.code})`);
  }
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    cleanup();
    process.exit(128 + (sig === 'SIGINT' ? 2 : 15));
  });
}
const fail = msg => {
  console.error(msg);
  cleanup();
  closeServer();
  process.exit(1);
};

// Prefer DUR from the scene's timeline.json: probing it through the page opens
// a browser whose GPU process lingers, and the worker browsers' screenshots
// then starve past Playwright's 30 s timeout on SwiftShader. Fall back to the
// page probe only when no usable DUR is on disk.
let DUR = NaN;
try {
  const tlj = JSON.parse(fs.readFileSync(path.join(dir, 'timeline.json'), 'utf8'));
  DUR = Number(tlj.DUR ?? tlj.end);
} catch {}
if (!(DUR > 0)) {
  const probe = await openDemo(dir, { w: W, h: H, q: Q });
  DUR = await probe.page.evaluate(() => window.DUR);
  await probe.browser.close();
}
if (!(DUR > 0)) fail(`window.DUR must be a positive number of seconds (got ${DUR})`);

const TOTAL = Math.round(DUR * FPS);

// Compute half-open [rangeStart, rangeEnd)
let rangeStart = 0;
let rangeEnd = TOTAL;
if (shardArg) {
  const m = /^(\d+)\/(\d+)$/.exec(shardArg);
  if (!m) fail(`bad --shard "${shardArg}": expected i/n (1-indexed, e.g. 1/8)`);
  const idx = Number(m[1]);
  const count = Number(m[2]);
  if (idx < 1 || count < 1 || idx > count) {
    fail(`bad --shard "${shardArg}": need 1 <= i <= n`);
  }
  const perShard = Math.ceil(TOTAL / count);
  rangeStart = (idx - 1) * perShard;
  rangeEnd = Math.min(TOTAL, idx * perShard);
} else if (startArg !== '' || endArg !== '') {
  const s = startArg === '' ? 0 : Number(startArg);
  const e = endArg === '' ? TOTAL - 1 : Number(endArg);
  if (!Number.isInteger(s) || !Number.isInteger(e) || s < 0 || e < s) {
    fail(`bad --start/--end (${startArg}, ${endArg}): need integers 0 <= start <= end`);
  }
  rangeStart = Math.min(s, TOTAL);
  rangeEnd = Math.min(TOTAL, e + 1); // --end is inclusive
}

const expectedFrames = Math.max(0, rangeEnd - rangeStart);
const writeMeta = () => {
  if (!metaPath) return;
  const absMeta = path.resolve(metaPath);
  fs.mkdirSync(path.dirname(absMeta), { recursive: true });
  fs.writeFileSync(
    absMeta,
    JSON.stringify(
      {
        totalFrames: TOTAL,
        fps: FPS,
        duration: DUR,
        startFrame: rangeStart,
        endFrameInclusive: expectedFrames > 0 ? rangeEnd - 1 : -1,
        expectedFrames,
        width: W,
        height: H,
        crf: CRF,
        jpegQuality: JQ,
        shard: shardArg || null,
      },
      null,
      2
    ) + '\n'
  );
};

if (expectedFrames === 0) {
  console.log(`empty shard [${rangeStart}, ${rangeEnd}) for TOTAL=${TOTAL}; skipping ffmpeg`);
  writeMeta();
  closeServer();
  process.exit(0);
}

segDir = fs.mkdtempSync(path.join(outDir, `.${base}_segs-`));
const activeWorkers = Math.min(WK, expectedFrames);
const perWorker = Math.ceil(expectedFrames / activeWorkers);
const t0 = Date.now();
let abort = null;

console.log(
  `rendering frames ${rangeStart}..${rangeEnd - 1} (${expectedFrames}/${TOTAL} frames, ${W}x${H}@${FPS}fps, crf=${CRF}, workers=${activeWorkers})`
);

try {
  await Promise.all(
    [...Array(activeWorkers)].map(async (_, w) => {
      const a = rangeStart + w * perWorker;
      const b = Math.min(rangeEnd, a + perWorker);
      if (a >= b) return;
      const { browser, page } = await openDemo(dir, { w: W, h: H, q: Q });
      const ff = spawn(
        'ffmpeg',
        [
          '-y',
          '-loglevel',
          'error',
          '-f',
          'image2pipe',
          '-framerate',
          String(FPS),
          '-c:v',
          'mjpeg',
          '-i',
          '-',
          '-c:v',
          'libx264',
          '-preset',
          'medium',
          '-crf',
          String(CRF),
          '-pix_fmt',
          'yuv420p',
          `seg_${w}.mp4`,
        ],
        { cwd: segDir, stdio: ['pipe', 'inherit', 'inherit'] }
      );
      procs.add(ff);
      ff.on('close', () => procs.delete(ff));
      let dead = null;
      let done;
      const closed = new Promise(r => {
        done = r;
      });
      ff.on('close', code => done(code));
      ff.on('error', e => {
        dead = e.code === 'ENOENT' ? 'ffmpeg is not installed (or not on PATH)' : e.message;
        done(-1);
      });
      ff.stdin.on('error', () => {
        dead ??= 'ffmpeg closed its input early';
      });
      for (let f = a; f < b && !dead && !abort; f++) {
        await page.evaluate(t => window.render(t), f / FPS);
        const buf = await page.screenshot({ type: 'jpeg', quality: JQ, timeout: 120000 });  // 120 s: on SwiftShader a 1920x1080 capture routinely takes 30-60 s; the 30 s default kills slow-but-healthy frames
        if (dead) break;
        if (!ff.stdin.write(buf)) {
          await Promise.race([new Promise(r => ff.stdin.once('drain', r)), closed]);
        }
        if ((f - a) % 60 === 0) {
          console.log(`w${w} ${f - a}/${b - a}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
        }
        if ((f - a) % 60 === 59 || f === b - 1) {
          const lost = await glLost(page);
          if (lost) {
            abort ??= `the WebGL context (${lost}) was lost during frames ${a}-${f} of worker ${w}: ${GL_LOST_HELP}`;
            break;
          }
        }
      }
      ff.stdin.end();
      const code = await closed;
      await browser.close();
      if (abort) return;
      if (dead || code !== 0) {
        fail(`ffmpeg failed for worker ${w}: ${dead || 'exit code ' + code}`);
      }
    })
  );
} catch (e) {
  fail(`render stopped: ${String(e.message || e).split('\n')[0]}`);
}

if (abort) fail(abort);

const segFiles = [...Array(activeWorkers)]
  .map((_, w) => ({ w, a: rangeStart + w * perWorker }))
  .filter(({ a }) => a < rangeEnd)
  .map(({ w }) => `seg_${w}.mp4`);

if (segFiles.length === 1) {
  fs.renameSync(path.join(segDir, segFiles[0]), out);
} else {
  fs.writeFileSync(path.join(segDir, 'segs.txt'), segFiles.map(f => `file '${f}'`).join('\n'));
  try {
    execFileSync(
      'ffmpeg',
      ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', 'segs.txt', '-c', 'copy', 'merged.mp4'],
      { cwd: segDir, stdio: ['ignore', 'inherit', 'inherit'] }
    );
  } catch {
    fail('ffmpeg could not join worker segments');
  }
  fs.renameSync(path.join(segDir, 'merged.mp4'), out);
}

writeMeta();
cleanup();
console.log(
  'done',
  out,
  `${expectedFrames}/${TOTAL} frames`,
  `${((Date.now() - t0) / 1000).toFixed(0)}s`
);
closeServer();
process.exit(0); // files are on disk; exit explicitly — a lingering browser helper process must not hold the runner
