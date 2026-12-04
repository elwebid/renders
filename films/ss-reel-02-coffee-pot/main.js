const cv = document.getElementById('c'), ctx = cv.getContext('2d');

// ---------- subtitles ----------
// Safe zone: nothing above y=288 or below y=1440; baseline ~1380. English only, serif italic
// over a paper-coloured halo. No second-language line.
function wrap(txt, maxW) {
  if (ctx.measureText(txt).width <= maxW) return [txt];
  const words = txt.split(' '); let best = null;
  for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '), m = Math.max(ctx.measureText(a).width, ctx.measureText(b).width); if (!best || m < best[0]) best = [m, a, b]; }
  return [best[1], best[2]];
}
function drawSubs(t) {
  for (let i = 0; i < VO.length; i++) {
    const [id, s, d, en] = VO[i];
    if (id === 'v08') continue; // closing question lives on the end card (drawEnd) — never subtitle it too
    // Clamp the fade-out so it ends before the next VISIBLE line fades in: the voice gaps are
    // 0.25 s but the fade tail (+0.45) overhangs 0.6 s, so unclamped every boundary
    // draws two subtitles on top of each other for ~0.35 s. (build.sh's .srt step gets
    // the same cut from core/render/srt.py, which clips each cue at the next cue's start.)
    // Only a line that is actually drawn bounds the tail — v08 is suppressed, so v07
    // keeps its full +0.45 tail and the .srt matches the screen exactly.
    const next = VO.slice(i + 1).find(([nid]) => nid !== 'v08');
    const end = next ? next[1] - .15 : s + d + .45;
    const f = fade2(t, s - .15, end, .25, .35); if (f <= 0) continue;
    ctx.save(); ctx.globalAlpha = f; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = rgba(PAPER, 1); ctx.shadowBlur = 18;
    ctx.font = 'italic 500 36px "Cormorant Garamond"'; const lines = wrap(en, 880);
    const y0 = lines.length > 1 ? 1342 : 1380;
    for (let k = 0; k < 2; k++) { ctx.fillStyle = INK; lines.forEach((ln, i) => ctx.fillText(ln, 540, y0 + i * 42)); }
    ctx.restore();
  }
}

// ---------- title ----------
function drawTitle(t) {
  const a = ss(seg(t, .3, 1.0)) * (1 - ss(seg(t, 2.6, 3.4))); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = rgba(PAPER, 1); ctx.shadowBlur = 16;
  ctx.font = '600 58px "Cormorant Garamond"'; ctx.fillStyle = INK;
  ctx.fillText('THE FIRST WEBCAM', 540, 400);
  ctx.fillText('WATCHED COFFEE', 540, 470);
  ctx.restore();
}

// ---------- end card + loop ----------
// The loop returns to a fresh steaming coffee pot, full size at the same screen position as
// Frame 1's hero pot. It fades in, then settles back to a faint ghost (steam gone) so the
// final frame is paper + faint pot, matching Frame 1, and the cut back to Frame 1 is seamless.
function drawEnd(t) {
  if (t < 24.2) return;
  const pa = ss(seg(t, 25.0, 26.5)) * (1 - .78 * ss(seg(t, 28.5, 30)));
  if (pa > 0) {
    ctx.save(); ctx.globalAlpha = pa; ctx.translate(540, 950);
    ctx.drawImage(POT.spr.cv, POT.spr.x0, POT.spr.y0);
    const sa = pa * (1 - ss(seg(t, 29.2, 30))) * (.4 + .2 * Math.sin(t * 1.3)); // steam fades out before the loop point
    if (sa > 0) {
      ctx.globalAlpha = sa;
      for (let i = 0; i < STEAM.length; i++) {
        ctx.setTransform(1, 0, .02 * Math.sin(t * .9 + i * 2), 1, 540 + 6 * Math.sin(t * .7 + i * 1.7), 950);
        drawS(ctx, STEAM[i]);
      }
    }
    ctx.restore();
  }
  const q = ss(seg(t, 25.0, 26.0)) * (1 - ss(seg(t, 28.8, 29.6)));
  if (q > 0) {
    ctx.save(); ctx.globalAlpha = q; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = rgba(PAPER, 1); ctx.shadowBlur = 16;
    ctx.font = 'italic 500 46px "Cormorant Garamond"'; ctx.fillStyle = INK;
    ctx.fillText('What would you point a live camera at?', 540, 1060);
    ctx.restore();
  }
}

// final fade: the sheet washes back to paper from 25 s, so the loop beat is just the fresh
// pot and the question on clean paper (the loop pot and question are drawn over it)
function drawEndMist(t) {
  const c = eio(seg(t, 25.0, 28.5)); if (c <= 0) return;
  ctx.save(); ctx.globalAlpha = 1.0 * c; ctx.drawImage(PAPER_IMG, 0, 0); ctx.restore();
}

// ---------- main render ----------
let PAPER_IMG;
function render(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0;
  ctx.drawImage(PAPER_IMG, 0, 0);
  drawSheet(t);
  if (t < 3.5) drawTitle(t);
  drawEndMist(t);
  drawEnd(t);
  drawSubs(t);
}
window.render = render;

(async () => {
  PAPER_IMG = new Image(); PAPER_IMG.src = 'paper.jpg'; await PAPER_IMG.decode();
  await Promise.all(['600 58px "Cormorant Garamond"', 'italic 500 46px "Cormorant Garamond"', 'italic 500 36px "Cormorant Garamond"', '500 30px Caveat', '600 30px Caveat', '400 15px "IBM Plex Mono"', '400 20px "IBM Plex Mono"'].map(f => document.fonts.load(f, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 £,.—’·×')));
  build();
  window.READY = true;
})();
