// Brick-built customer (per the treatment: yellow head, blue torso, dark
// legs — a generic brick figure, no trademark silhouette). Legs are 1x1
// columns, torso a 2x2 brick, arms round bricks, head a round 2x2.
// Adapted from the demo's makeAstro rig: same pose API, different build.
import * as THREE from 'three';
import { COL, BRICK, PLATE, brick, plate, mesh, roundGeo, plastic } from './bricks.js';

export const HIP = PLATE + 2 * BRICK;                 // 2.8
export const SHOULDER = HIP + PLATE + 2 * BRICK;      // 5.6
export const ARM_L = 3 * BRICK;                       // 3.6
const DARK = '#2b2b2e';   // dark legs (not the style's black — softer at this scale)

export function makeCustomer() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const legs = [-.5, .5].map(x => {
    const g = new THREE.Group(); g.position.set(x, HIP, 0); body.add(g);
    for (let i = 0; i < 2; i++) { const b = brick(1, 1, DARK); b.position.y = -HIP + PLATE + i * BRICK; g.add(b); }
    const f = plate(1, 2, DARK); f.position.set(0, -HIP, .3); g.add(f);
    return g;
  });
  const hip = plate(2, 2, COL.blue); hip.position.y = HIP; body.add(hip);
  for (let i = 0; i < 2; i++) { const b = brick(2, 2, COL.blue); b.position.y = HIP + PLATE + i * BRICK; body.add(b); }
  // a yellow 1x1 tile on the chest — a plain name-badge shape, no text, no logo
  const badge = plate(1, 1, COL.yellow, { tile: true }); badge.position.set(0, HIP + PLATE + BRICK * 1.2, 1.02); body.add(badge);
  const arms = [-1.5, 1.5].map(x => {
    const g = new THREE.Group(); g.position.set(x, SHOULDER - .1, 0); body.add(g);
    for (let i = 0; i < 3; i++) { const b = mesh(roundGeo(.5), COL.blue); b.position.y = -ARM_L + i * BRICK; g.add(b); }
    const hand = new THREE.Group(); hand.position.y = -ARM_L - .2; g.add(hand);
    const palm = mesh(roundGeo(.5), COL.yellow); palm.position.y = -.3; hand.add(palm);
    return { g, hand };
  });
  const collar = plate(2, 2, COL.blue); collar.position.y = SHOULDER; body.add(collar);
  const head = new THREE.Group(); head.position.set(0, SHOULDER + PLATE, 0); body.add(head);
  const skull = mesh(roundGeo(1, BRICK * 2), COL.yellow); skull.scale.set(1.05, 1, 1.05); head.add(skull);
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#1b2a34', roughness: .3 });
  const eyes = [-.3, .3].map(ex => { const e = new THREE.Mesh(new THREE.SphereGeometry(.14, 16, 12), eyeMat); e.position.set(ex * 1.3, BRICK * 1.05, 1.05); head.add(e); return e; });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(.32, .06, 8, 24, Math.PI * .8), eyeMat);
  smile.position.set(0, BRICK * .55, 1.02); smile.rotation.z = Math.PI + Math.PI * .1; head.add(smile);
  root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });

  // pose: all angles in radians; arm = [forward/back x, side raise z]; legs = [left, right] forward/back swing
  function pose(p) {
    root.position.set(p.x, p.y ?? 0, p.z); root.rotation.y = p.ry ?? 0;
    body.position.y = p.bob ?? 0;
    body.rotation.x = p.lean ?? 0;
    legs[0].rotation.x = p.legs?.[0] ?? 0; legs[1].rotation.x = p.legs?.[1] ?? 0;
    const aL = p.armL ?? [0, 0], aR = p.armR ?? [0, 0];
    arms[0].g.rotation.set(aL[0], 0, -aL[1]); arms[1].g.rotation.set(aR[0], 0, aR[1]);
    head.rotation.set(p.nod ?? 0, p.look ?? 0, p.tilt ?? 0);
    const blink = p.blink ? .15 : 1; eyes.forEach(e => e.scale.set(1, blink, 1));
  }
  return { root, body, arms, head, legs, pose };
}

// walking: φ is the stride phase
export function walkPose(phi, amp = .55) {
  const s = Math.sin(phi);
  return { legs: [s * amp, -s * amp], armL: [-s * amp * .6, .06], armR: [s * amp * .6, .06], bob: Math.abs(Math.cos(phi)) * .18 };
}
