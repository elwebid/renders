// Continuous one-take vertical 9:16 camera rig with seamless Frame-0 <-> Frame-900 loop drift attenuation.
import { track, vnoise, clamp, seg } from '/core/lib.js';
import { V } from './anim.js';
import { W, H } from './world.js';

const ln = Math.log;

export function makeRig(ctx, camera, KEYS, SHAKES) {
  const keys = KEYS.map(k => ({ t: k[0], tg: k[1], off: k[6], ease: k[7]?.ease }));
  const orb = track(KEYS.map(k => [k[0], [ln(k[2]), k[3], k[4], k[5]]]));
  const ev = (k, t) =>
    typeof k.tg === 'string'
      ? ctx.subj[k.tg](t).clone().add(k.off || V(0, 0, 0))
      : k.tg.clone();

  function target(t) {
    const n = keys.length;
    if (t <= keys[0].t) return ev(keys[0], t);
    if (t >= keys[n - 1].t) return ev(keys[n - 1], t);
    let i = 0;
    while (t > keys[i + 1].t) i++;
    const a = keys[i];
    const b = keys[i + 1];
    const h = b.t - a.t;
    const u = (t - a.t) / h;
    const pa = ev(a, t);
    const pb = ev(b, t);
    const tan = j => {
      const p = keys[Math.max(0, j - 1)];
      const q = keys[Math.min(n - 1, j + 1)];
      if (p === q || keys[j].ease) return V(0, 0, 0);
      return ev(q, t).sub(ev(p, t)).multiplyScalar(1 / (q.t - p.t));
    };
    const ma = tan(i).multiplyScalar(h * 0.85);
    const mb = tan(i + 1).multiplyScalar(h * 0.85);
    const u2 = u * u;
    const u3 = u2 * u;
    return pa
      .multiplyScalar(2 * u3 - 3 * u2 + 1)
      .add(ma.multiplyScalar(u3 - 2 * u2 + u))
      .add(pb.multiplyScalar(-2 * u3 + 3 * u2))
      .add(mb.multiplyScalar(u3 - u2));
  }

  function apply(t, jx = 0, jy = 0) {
    const tg = target(t);
    const [ld, az, el, fov] = orb(t);
    const d = Math.exp(ld);
    const driftEnv = seg(t, 0, 0.35) * (1 - seg(t, 29.65, 30.0));
    const n = k => (vnoise(t * 1.25 + k * 17.3) - 0.5) * driftEnv;

    const pos = tg.clone().add(
      V(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).multiplyScalar(d)
    );
    pos.add(V(n(1), n(2), n(3)).multiplyScalar(d * 0.0055));

    let sh = 0;
    let freq = 91;
    for (const item of SHAKES) {
      const [ts, a, dk, fr] = item;
      const dt = t - ts;
      if (dt > 0 && dt < 1.1) {
        const cur = a * Math.exp(-dt * dk);
        if (cur > sh) freq = fr || 91;
        sh += cur;
      }
    }
    if (sh > 1e-5) {
      pos.add(V(Math.sin(t * freq) * 1.35, Math.sin(t * (freq * 0.83) + 1.1) * 0.55, Math.sin(t * (freq * 0.91) + 2.2) * 0.8).multiplyScalar(sh));
      tg.add(V(Math.sin(t * (freq * 0.77)) * 1.1, Math.sin(t * (freq * 0.81)) * 0.65, 0).multiplyScalar(sh * 0.6));
    }

    ctx.world.scene.fog.density = 0.068 / Math.max(1, d * 0.9);
    camera.position.copy(pos);
    camera.fov = fov;
    camera.up.set(0, 1, 0);
    camera.lookAt(tg);

    const daz = (orb(t + 0.05)[1] - orb(t - 0.05)[1]) / 0.1;
    camera.rotateZ(n(4) * 0.008 + clamp(daz * -0.036, -0.11, 0.11));
    // Shift optical center +120px downward so hero subjects frame cleanly above subtitles inside the 9:16 Reels safe zone
    camera.setViewOffset(W, H, jx, jy + 120, W, H);
    camera.updateProjectionMatrix();
    return { tg, d };
  }

  return { apply, target };
}
