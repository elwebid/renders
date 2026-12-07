// Cell geometry builders (three.js r170). Everything is built from primitives in
// code — no CAD, no textures: the only published numbers are the 18650 form
// factor (18 mm diameter x 65 mm height) and the layer order/materials from
// FACTS-verified.md. The jelly-roll is three unspooled concentric sheets
// (anode / separator / cathode), not a literal spiral, so each layer reads at
// phone size. No brand marks anywhere.
import * as THREE from 'three';

const shadowy = m => { m.castShadow = true; m.receiveShadow = true; return m; };

// A sheet: an open-ended cylinder (the unspooled foil) with a foil rim top and
// bottom so the layer reads as a coated sheet, not a solid tube.
export function sheet(r, h, y0, mat, rimMat, rimR = 0.15) {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64, 1, true), mat);
  wall.position.y = y0 + h / 2; g.add(shadowy(wall));
  for (const y of [y0 + 0.8, y0 + h - 0.8]) {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r + rimR, r + rimR, 1.6, 64, 1, true), rimMat);
    rim.position.y = y; g.add(shadowy(rim));
  }
  return g;
}

// The steel can: sleeve + crimped top cap + positive-terminal nub.
export function can(mat, capMat) {
  const g = new THREE.Group();
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 58, 64, 1, true), mat);
  sleeve.position.y = 33; g.add(shadowy(sleeve));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 2, 64), capMat);
  cap.position.y = 63; g.add(shadowy(cap));
  const nub = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 2.5, 32), capMat);
  nub.position.y = 65.2; g.add(shadowy(nub));
  return g;
}

// Bottom of the cell, stays on the floor.
export function base(mat) {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 4, 64), mat);
  disc.position.y = 2; g.add(shadowy(disc));
  return g;
}

// Whittingham's lithium-metal anode as it was: a bright metallic sleeve at the
// anode's place, shown only while the voice tells that part of the story, then
// gone. It occludes the graphite anode (r 5.05 > 5.0) while opaque.
export function metalSleeve(mat) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(5.05, 5.05, 52, 48, 1, true), mat);
  m.position.y = 30; m.castShadow = true;
  const g = new THREE.Group(); g.add(m); return g;
}
