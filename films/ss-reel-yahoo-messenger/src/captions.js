// DOM burned-in captions (#sub) and centered safe-zone kinetic titles (#ktitle) for 1080x1920 Facebook Reels.
import { seg, eo, back, clamp } from '/core/lib.js';

// Split subtitle cleanly into <= 2 balanced lines for 840px max container width
export function splitLines(text, maxChars = 33) {
  if (text.length <= maxChars) return [text];
  const words = text.split(' ');
  let best = [text];
  let bestDiff = 1e9;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const diff = Math.abs(a.length - b.length) + (Math.max(a.length, b.length) > maxChars ? 24 : 0);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = [a, b];
    }
  }
  return best;
}

export function makeSubs(VO, BEATS, DUR) {
  const subEl = document.getElementById('sub');
  const ktEl = document.getElementById('ktitle');
  const ktMain = ktEl.querySelector('.kt-main');
  const ktEye = ktEl.querySelector('.kt-eyebrow');
  const Q = new URLSearchParams(location.search);
  const cleanSub = Q.has('nosub');
  const cleanTitle = Q.has('noktitle');

  let curSub = -2;
  let curKt = '';

  function render(t) {
    // 1. Subtitles
    if (cleanSub) {
      subEl.style.display = 'none';
    } else {
      let idx = -1;
      for (let k = 0; k < VO.length; k++) {
        const nextStart = VO[k + 1] ? VO[k + 1].t0 - 0.06 : DUR - 0.18;
        const holdEnd = Math.min(nextStart, Math.max(VO[k].t1 + 0.32, VO[k].t0 + 1.85));
        if (t >= VO[k].t0 - 0.08 && t < holdEnd) {
          idx = k;
          break;
        }
      }
      if (idx !== curSub) {
        curSub = idx;
        if (idx >= 0) {
          const lines = splitLines(VO[idx].text);
          subEl.innerHTML = lines.map(l => `<div class="line">${l}</div>`).join('');
        }
      }
      if (idx >= 0) {
        const nextStart = VO[idx + 1] ? VO[idx + 1].t0 - 0.06 : DUR - 0.18;
        const holdEnd = Math.min(nextStart, Math.max(VO[idx].t1 + 0.32, VO[idx].t0 + 1.85));
        const a = Math.min(eo(seg(t, VO[idx].t0 - 0.08, VO[idx].t0 + 0.04)), 1 - seg(t, holdEnd - 0.12, holdEnd));
        subEl.style.opacity = String(clamp(a, 0, 1));
        subEl.style.display = a > 0.01 ? 'flex' : 'none';
      } else {
        subEl.style.display = 'none';
      }
    }

    // 2. Centered kinetic titles inside Reels safe zone (Beat 1 BUZZ hook & Beat 5 loop prompt)
    if (cleanTitle) {
      ktEl.style.display = 'none';
      return;
    }

    const b1Start = 0.02;
    const b1End = Math.max(3.60, BEATS.hookTitleEnd || 3.60);
    const b5Start = BEATS.loopTitleStart ?? 25.35;
    const b5End = 29.70;

    let ktState = null;
    if (t >= b1Start && t < b1End) {
      const pIn = back(seg(t, b1Start, b1Start + 0.22), 1.4);
      const pOut = 1 - seg(t, b1End - 0.22, b1End);
      // Violent BUZZ rattle synced to Frame-1 CTRL+G strike (0.03s) + spoken "BUZZ" echo
      const dt1 = t - 0.03;
      const sh1 = dt1 > 0 && dt1 < 0.78 ? Math.exp(-dt1 * 4.4) : 0;
      const dt2 = t - (BEATS.buzzWord || 2.8);
      const sh2 = dt2 > 0 && dt2 < 0.45 ? 0.55 * Math.exp(-dt2 * 5.8) : 0;
      const sh = Math.max(sh1, sh2);
      const dx = sh ? Math.sin(t * 96) * 20 * sh : 0;
      const dy = sh ? Math.cos(t * 79) * 10 * sh : 0;
      const rot = sh ? Math.sin(t * 89) * 1.45 * sh : 0;
      ktState = {
        id: 'ktitle-1',
        eye: 'CTRL + G  ·  BUZZ!!!',
        text: 'THE BUZZ THAT RULED THE 2000s',
        opacity: clamp(Math.min(seg(t, b1Start, b1Start + 0.06), pOut), 0, 1),
        tx: dx,
        ty: dy + (1 - pIn) * 14,
        scale: 0.92 + 0.08 * pIn,
        rot,
      };
    } else if (t >= b5Start && t < b5End) {
      const pIn = back(seg(t, b5Start, b5Start + 0.26), 1.3);
      const pOut = 1 - seg(t, b5End - 0.22, b5End);
      ktState = {
        id: 'ktitle-5',
        eye: '',
        text: 'Who was the first person you ever buzzed?',
        opacity: clamp(Math.min(seg(t, b5Start, b5Start + 0.14), pOut), 0, 1),
        tx: 0,
        ty: (1 - pIn) * 18,
        scale: 0.94 + 0.06 * pIn,
        rot: 0,
      };
    }

    if (ktState && ktState.opacity > 0.01) {
      if (curKt !== ktState.id) {
        curKt = ktState.id;
        ktMain.textContent = ktState.text;
        if (ktState.eye) {
          ktEye.textContent = ktState.eye;
          ktEye.style.display = 'block';
        } else {
          ktEye.style.display = 'none';
        }
      }
      ktEl.style.display = 'flex';
      ktEl.style.opacity = String(ktState.opacity);
      ktEl.style.transform = `translate(calc(-50% + ${ktState.tx.toFixed(1)}px), ${ktState.ty.toFixed(1)}px) scale(${ktState.scale.toFixed(3)}) rotate(${ktState.rot.toFixed(2)}deg)`;
    } else {
      ktEl.style.display = 'none';
      curKt = '';
    }
  }

  function texts(t) {
    const out = [];
    if (!cleanTitle && ktEl.style.display !== 'none' && curKt) {
      const r = ktEl.getBoundingClientRect();
      out.push({
        id: curKt,
        text: ktMain.textContent.trim(),
        x0: r.left,
        y0: r.top,
        x1: r.right,
        y1: r.bottom,
      });
    }
    return out;
  }

  return { render, texts };
}

export function computeSubCheck(VO) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = '700 38px IS, sans-serif';
  const safe = 776; // 840px max-width minus 64px horizontal padding
  const cues = VO.map(v => {
    const lines = splitLines(v.text);
    const widths = lines.map(l => Math.ceil(ctx.measureText(l).width));
    const maxW = Math.max(...widths);
    return {
      id: v.id,
      lines,
      maxW,
      ok: lines.length <= 2 && maxW <= safe,
    };
  });
  return {
    safe,
    ok: cues.every(x => x.ok),
    cues,
  };
}
