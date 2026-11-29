// S/Y Bayesian — High-detail 6-assembly PBR Exploded Teardown model (1:1 true metres).
// Verified published dimensions (UK MAIB Report No. 22/2026):
//   LOA = 55.9 m, Beam = 11.5 m, Single hollow aluminium mast = 72.25 m above waterline.
// World vertical datum: Y = 0 is studio floor; Waterline WL = 11.30 m (lowered centreboard rests at Y = 1.50 m).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp } from '/core/lib.js';

export const LOA = 55.9;
export const HALF_L = LOA / 2;       // 27.95 m
export const BEAM = 11.5;
export const HALF_B = BEAM / 2;      // 5.75 m
export const WL = 11.30;             // Waterline height above studio floor Y = 0
export const MAST_X = 5.80;          // Forward of wheelhouse, directly over structural keel trunk
export const MAST_H = 72.25;         // Masthead height above waterline (world Y = WL + 72.25 = 83.55 m)
export const CB_STROKE = 5.75;       // Vertical hydraulic retraction stroke into hull trunk

function shadowy(m) { m.castShadow = true; m.receiveShadow = true; return m; }

function cleanGeom(g) {
  const o = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(o.attributes)) {
    if (k !== 'position' && k !== 'normal' && k !== 'uv') o.deleteAttribute(k);
  }
  if (!o.attributes.uv) {
    o.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(o.attributes.position.count * 2), 2));
  }
  // Repair any zero-length normals (prevents NaN tiles after bloom, per STYLE.md §9)
  const n = o.attributes.normal;
  if (n) {
    for (let i = 0; i < n.count; i++) {
      if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) < 0.5) n.setXYZ(i, 0, 1, 0);
    }
  }
  return o;
}

function addMerged(group, geos, mat, shadow = true) {
  if (!geos || !geos.length) return null;
  const g = mergeGeometries(geos.map(cleanGeom));
  const m = new THREE.Mesh(g, mat);
  if (shadow) shadowy(m);
  group.add(m);
  return m;
}

function box(w, h, d, x, y, z) {
  return new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
}

function rod(a, b, r0, r1 = r0, seg = 10) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va), len = dir.length();
  if (len < 1e-4) return new THREE.BoxGeometry(0.01, 0.01, 0.01);
  const g = new THREE.CylinderGeometry(r1, r0, len, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  g.translate((va.x + vb.x) / 2, (va.y + vb.y) / 2, (va.z + vb.z) / 2);
  return g;
}

// ---------- Parametric Perini Navi 56m Hull Functions ----------
export function hullHalfBeam(x) {
  const u = clamp((x + HALF_L) / LOA, 0, 1);
  if (u <= 0.44) {
    const s = u / 0.44;
    return HALF_B * (0.66 + 0.34 * Math.pow(Math.sin(s * Math.PI * 0.5), 0.85));
  }
  const s = (u - 0.44) / 0.56;
  return HALF_B * Math.pow(Math.max(0, 1 - s), 1.15) * (1 + 0.25 * s);
}

export function hullSheerY(x) {
  const u = clamp((x + HALF_L) / LOA, 0, 1);
  return WL + 2.25 + 0.25 * u + 1.30 * Math.pow(Math.max(0, u - 0.38) / 0.62, 2.0);
}

export function hullKeelY(x) {
  const u = clamp((x + HALF_L) / LOA, 0, 1);
  if (u < 0.16) return WL - lerp(0.45, 2.05, Math.sin((u / 0.16) * Math.PI * 0.5));
  if (u < 0.72) return WL - 2.05 - 0.25 * Math.sin(((u - 0.16) / 0.56) * Math.PI);
  return lerp(WL - 2.05, hullSheerY(x) - 0.15, Math.pow((u - 0.72) / 0.28, 1.72));
}

function buildLoftedHullShell(yFrac0, yFrac1, nX = 48, nV = 12) {
  const rings = [];
  for (let i = 0; i <= nX; i++) {
    const x = lerp(-HALF_L, HALF_L, i / nX);
    const hb = hullHalfBeam(x), yBot = hullKeelY(x), yTop = hullSheerY(x);
    const u = (x + HALF_L) / LOA;
    const flare = u > 0.65 ? 0.13 * ((u - 0.65) / 0.35) : 0.035;
    const ring = [];
    // Starboard side (bottom -> top)
    for (let j = 0; j <= nV; j++) {
      const s = lerp(yFrac0, yFrac1, j / nV);
      const y = lerp(yBot, yTop, s);
      const bFrac = s < 0.52
        ? Math.pow(Math.sin((s / 0.52) * Math.PI * 0.5), 0.72) * (1 - flare)
        : lerp(1 - flare, 1.0, (s - 0.52) / 0.48);
      ring.push([x, y, hb * bFrac]);
    }
    rings.push(ring);
  }
  const makeSide = sign => {
    const pos = [], idx = [], uv = [];
    const m = nV + 1;
    for (let i = 0; i <= nX; i++) {
      for (let j = 0; j <= nV; j++) {
        const [x, y, z] = rings[i][j];
        pos.push(x, y, sign * z);
        uv.push(i / nX * 4, j / nV);
      }
    }
    for (let i = 0; i < nX; i++) {
      for (let j = 0; j < nV; j++) {
        const a = i * m + j, b = a + 1, c = (i + 1) * m + j, d = c + 1;
        if (sign > 0) idx.push(a, c, b, b, c, d);
        else idx.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  return mergeGeometries([makeSide(1), makeSide(-1)]);
}

// Teak main deck following exact sheer & hull beam profile
function buildTeakDeckGeom(nX = 44) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= nX; i++) {
    const x = lerp(-HALF_L + 0.3, HALF_L - 0.4, i / nX);
    const hb = Math.max(0.05, hullHalfBeam(x) - 0.24);
    const y = hullSheerY(x) - 0.12;
    pos.push(x, y, hb, x, y + 0.08, 0, x, y, -hb);
    const u = (x + HALF_L) / LOA * 5.0;
    uv.push(u, 1, u, 0.5, u, 0);
  }
  for (let i = 0; i < nX; i++) {
    const a = i * 3, b = a + 1, c = a + 2;
    const a2 = a + 3, b2 = a + 4, c2 = a + 5;
    idx.push(a, b, a2, b, b2, a2, b, c, b2, c, c2, b2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Smooth tapered elliptical airfoil loft for the 72.25 m hollow aluminium mast
function buildAirfoilMastGeom(yBot, yTop, rxBot, rzBot, rxTop, rzTop, nSegY = 26, nAng = 24) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nSegY; j++) {
    const t = j / nSegY;
    const y = lerp(yBot, yTop, t);
    const taper = 1 - 0.58 * Math.pow(t, 1.15);
    const rx = lerp(rxBot, rxTop, 1 - taper / 1.0) * (1 - 0.05 * t) + rxBot * 0.0;
    const rxC = lerp(rxBot, rxTop, Math.pow(t, 1.1));
    const rzC = lerp(rzBot, rzTop, Math.pow(t, 1.1));
    for (let i = 0; i <= nAng; i++) {
      const a = (i / nAng) * Math.PI * 2;
      // Subtle teardrop airfoil: fuller forward (+X), slightly pinched trailing luff groove (-X)
      const ca = Math.cos(a), sa = Math.sin(a);
      const pinch = ca < 0 ? 1 - 0.16 * (-ca) : 1.0;
      pos.push(MAST_X + rxC * ca, y, rzC * sa * pinch);
      uv.push(i / nAng, t * 6);
    }
  }
  const stride = nAng + 1;
  for (let j = 0; j < nSegY; j++) {
    for (let i = 0; i < nAng; i++) {
      const a = j * stride + i, b = a + 1, c = (j + 1) * stride + i, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  // Top & bottom caps
  const botCenter = pos.length / 3;
  pos.push(MAST_X, yBot, 0); uv.push(0.5, 0);
  for (let i = 0; i < nAng; i++) idx.push(botCenter, i + 1, i);
  const topCenter = pos.length / 3;
  pos.push(MAST_X, yTop, 0); uv.push(0.5, 1);
  const topRow = nSegY * stride;
  for (let i = 0; i < nAng; i++) idx.push(topCenter, topRow + i, topRow + i + 1);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Smooth NACA hydrofoil blade for the retractable centreboard
function buildHydrofoilGeom(chord, thick, height, xCenter, yBot) {
  const n = 22;
  const shape = new THREE.Shape();
  for (let i = 0; i <= n; i++) {
    const u = i / n; // 0 = leading edge (+X), 1 = trailing edge (-X)
    const yt = 5 * thick * (0.2969 * Math.sqrt(u) - 0.1260 * u - 0.3516 * u * u + 0.2843 * u * u * u - 0.1015 * Math.pow(u, 4));
    const px = xCenter + (0.5 - u) * chord;
    if (i === 0) shape.moveTo(px, yt);
    else shape.lineTo(px, yt);
  }
  for (let i = n; i >= 0; i--) {
    const u = i / n;
    const yt = 5 * thick * (0.2969 * Math.sqrt(u) - 0.1260 * u - 0.3516 * u * u + 0.2843 * u * u * u - 0.1015 * Math.pow(u, 4));
    const px = xCenter + (0.5 - u) * chord;
    shape.lineTo(px, -yt);
  }
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, yBot, 0);
  return g;
}

export function buildBayesian(M) {
  const L = {
    centreboard: new THREE.Group(),
    trunk: new THREE.Group(),
    hull: new THREE.Group(),
    superstructure: new THREE.Group(),
    mast: new THREE.Group(),
    rigging: new THREE.Group(),
  };

  // =========================================================================
  // 1. HULL SHELL & TEAK DECK (55.9 m × 11.5 m Perini Navi Aluminium Hull)
  // =========================================================================
  // Upper navy topsides (yFrac 0.44 -> 1.0) & lower anti-fouling hull (0.0 -> 0.44)
  L.hull.add(shadowy(new THREE.Mesh(buildLoftedHullShell(0.45, 1.0, 48, 10), M.hullNavy)));
  L.hull.add(shadowy(new THREE.Mesh(buildLoftedHullShell(0.0, 0.43, 48, 10), M.hullLower)));
  L.hull.add(shadowy(new THREE.Mesh(buildLoftedHullShell(0.43, 0.45, 48, 2), M.bootStripe)));

  // Stern transom closure plate + recessed swim platform steps
  {
    const hb = hullHalfBeam(-HALF_L), yBot = hullKeelY(-HALF_L), yTop = hullSheerY(-HALF_L);
    const ts = new THREE.Shape();
    ts.moveTo(-hb * 0.94, yTop);
    ts.lineTo(hb * 0.94, yTop);
    ts.quadraticCurveTo(hb * 0.96, yBot + 0.5, hb * 0.65, yBot);
    ts.lineTo(-hb * 0.65, yBot);
    ts.quadraticCurveTo(-hb * 0.96, yBot + 0.5, -hb * 0.94, yTop);
    const tg = new THREE.ExtrudeGeometry(ts, { depth: 0.45, bevelEnabled: false });
    tg.rotateY(-Math.PI / 2);
    tg.translate(-HALF_L + 0.45, 0, 0);
    L.hull.add(shadowy(new THREE.Mesh(tg, M.hullNavy)));
    // Teak swim steps at stern
    for (let s = 0; s < 3; s++) {
      L.hull.add(shadowy(new THREE.Mesh(box(0.55, 0.14, 4.4, -HALF_L - 0.12 - s * 0.25, WL + 0.35 + s * 0.42, 0), M.teak)));
    }
  }

  // Teak main deck
  L.hull.add(shadowy(new THREE.Mesh(buildTeakDeckGeom(44), M.teak)));

  // Internal structural keel-bay framing visible from underneath when hull lifts above trunk!
  {
    const ribs = [];
    for (let x = -14; x <= 18; x += 2.2) {
      const hb = hullHalfBeam(x) * 0.72;
      ribs.push(box(0.24, 0.95, hb * 2, x, hullKeelY(x) + 0.35, 0));
    }
    // Longitudinal girder rails flanking the keel trunk slot (x = 0.5 to 10.5)
    for (const s of [-1, 1]) {
      ribs.push(box(14.0, 1.4, 0.36, MAST_X - 0.5, WL - 2.15, s * 1.48));
    }
    // Fixed shallow keel skeg / stub aft & forward of the trunk slot
    ribs.push(box(12.0, 1.45, 2.1, -6.5, WL - 3.35, 0));
    addMerged(L.hull, ribs, M.hullInterior);
  }

  // Bulwark teak caprails, hull portlights, stainless stanchions & lifelines, bow anchors
  {
    const caps = [], rails = [], glassParts = [], darks = [];
    for (const s of [-1, 1]) {
      for (let i = 0; i < 36; i++) {
        const x0 = lerp(-HALF_L + 0.8, HALF_L - 0.9, i / 36);
        const x1 = lerp(-HALF_L + 0.8, HALF_L - 0.9, (i + 1) / 36);
        const z0 = s * (hullHalfBeam(x0) - 0.12), z1 = s * (hullHalfBeam(x1) - 0.12);
        const y0 = hullSheerY(x0) + 0.06, y1 = hullSheerY(x1) + 0.06;
        caps.push(rod([x0, y0, z0], [x1, y1, z1], 0.12, 0.12, 8));
        if (i % 2 === 0) {
          rails.push(rod([x0, y0, z0], [x0, y0 + 0.95, z0], 0.032, 0.028, 6));
        }
        rails.push(rod([x0, y0 + 0.92, z0], [x1, y1 + 0.92, z1], 0.028, 0.028, 6));
        rails.push(rod([x0, y0 + 0.48, z0], [x1, y1 + 0.48, z1], 0.018, 0.018, 6));
      }
      // Rectangular Perini Navi hull windows along topsides
      for (let k = 0; k < 6; k++) {
        const wx = -15.5 + k * 5.2;
        const wz = s * (hullHalfBeam(wx) - 0.04);
        const wy = hullSheerY(wx) - 1.15;
        glassParts.push(box(1.65, 0.56, 0.22, wx, wy, wz));
      }
      // Recessed stainless anchor pockets & flukes near bow
      const ax = 21.8, az = s * (hullHalfBeam(ax) - 0.06), ay = hullSheerY(ax) - 0.95;
      rails.push(box(0.85, 0.95, 0.24, ax, ay, az));
      darks.push(box(0.55, 0.65, 0.18, ax, ay + 0.12, az - s * 0.04));
    }
    // Foredeck flush hatches & anchor windlasses
    for (let hx of [14.5, 18.8, 22.4]) {
      darks.push(box(1.5, 0.16, 1.8, hx, hullSheerY(hx) - 0.06, 0));
    }
    // Twin stainless rudders aft
    addMerged(L.hull, [box(1.65, 2.65, 0.24, -22.2, WL - 3.65, 0)], M.hullLower);
    addMerged(L.hull, caps, M.teak);
    addMerged(L.hull, rails, M.stainless);
    addMerged(L.hull, glassParts, M.glass);
    addMerged(L.hull, darks, M.darkHardware);
  }

  // =========================================================================
  // 2. SUPERSTRUCTURE (Deckhouse, Saloon, Wheelhouse & Flying Bridge)
  // =========================================================================
  {
    const whites = [], glasses = [], teaks = [], steels = [], darks = [];
    const deckBase = WL + 2.38;

    // Main saloon deckhouse (aft-to-midship sculpted Perini profile)
    whites.push(box(20.5, 2.55, 7.6, -6.2, deckBase, 0));
    // Forward tapered wheelhouse brow
    whites.push(box(6.4, 2.35, 6.4, 5.4, deckBase, 0));
    // Sculpted aft cockpit overhang roof
    whites.push(box(8.5, 0.36, 7.8, -19.2, deckBase + 2.25, 0));
    // Structural overhang side pillars
    for (const s of [-1, 1]) {
      whites.push(rod([-16.2, deckBase, s * 3.6], [-18.2, deckBase + 2.28, s * 3.65], 0.22, 0.18, 8));
      whites.push(rod([-22.0, deckBase, s * 3.5], [-22.8, deckBase + 2.28, s * 3.55], 0.18, 0.16, 8));
    }
    // Continuous dark wraparound saloon & bridge glazing
    glasses.push(box(18.6, 1.32, 7.72, -5.8, deckBase + 0.78, 0));
    glasses.push(box(5.6, 1.15, 6.54, 5.6, deckBase + 0.85, 0));
    // Angled forward bridge windshield
    glasses.push(box(0.35, 1.25, 5.9, 8.62, deckBase + 0.82, 0));

    // Upper flying bridge deck + teak sole + helm console + twin steering wheels
    const flyY = deckBase + 2.55;
    whites.push(box(15.2, 0.42, 6.4, -7.2, flyY, 0));
    teaks.push(box(14.2, 0.10, 5.8, -7.2, flyY + 0.38, 0));
    // Flybridge windscreen & helm coaming
    whites.push(box(3.2, 0.92, 4.6, -0.4, flyY + 0.42, 0));
    glasses.push(box(0.28, 0.78, 4.3, 1.22, flyY + 0.92, 0));
    // Twin steering pedestals + helm wheels
    for (const s of [-1, 1]) {
      darks.push(box(0.55, 0.95, 0.55, -0.8, flyY + 0.48, s * 1.15));
      steels.push(new THREE.TorusGeometry(0.48, 0.04, 8, 20).rotateY(Math.PI / 2).translate(-1.15, flyY + 1.25, s * 1.15));
    }
    // Flybridge aft seating & table
    whites.push(box(5.2, 0.65, 1.1, -9.8, flyY + 0.48, 2.2));
    whites.push(box(5.2, 0.65, 1.1, -9.8, flyY + 0.48, -2.2));
    teaks.push(box(3.8, 0.72, 1.4, -9.8, flyY + 0.48, 0));

    // Flybridge stainless perimeter guardrails
    for (const s of [-1, 1]) {
      steels.push(rod([-14.5, flyY + 1.28, s * 3.05], [0.2, flyY + 1.28, s * 3.05], 0.035));
      for (let x = -14.2; x <= 0.2; x += 2.4) {
        steels.push(rod([x, flyY + 0.42, s * 3.05], [x, flyY + 1.28, s * 3.05], 0.03));
      }
    }
    // Radar / satcom domes on aft arch
    whites.push(new THREE.SphereGeometry(0.68, 16, 12).translate(-12.5, flyY + 1.75, 1.65));
    whites.push(new THREE.SphereGeometry(0.68, 16, 12).translate(-12.5, flyY + 1.75, -1.65));
    whites.push(box(0.7, 1.1, 4.8, -12.5, flyY + 0.42, 0));

    // Heavy captive reel winches on side decks
    for (const s of [-1, 1]) {
      for (const wx of [2.0, -3.5, -11.5]) {
        darks.push(new THREE.CylinderGeometry(0.32, 0.36, 0.46, 16).translate(wx, deckBase + 0.24, s * 4.55));
        steels.push(new THREE.CylinderGeometry(0.28, 0.28, 0.50, 16).translate(wx, deckBase + 0.26, s * 4.55));
      }
    }

    addMerged(L.superstructure, whites, M.superWhite);
    addMerged(L.superstructure, glasses, M.glass);
    addMerged(L.superstructure, teaks, M.teak);
    addMerged(L.superstructure, steels, M.stainless);
    addMerged(L.superstructure, darks, M.darkHardware);
  }

  // =========================================================================
  // 3. 72.25 m HOLLOW ALUMINIUM MAST + MASSIVE IN-BOOM FURLER BOOM (ZERO SAILS HOISTED)
  // =========================================================================
  const MAST_TOP = WL + MAST_H;          // 11.30 + 72.25 = 83.55 m
  const MAST_HEEL = WL - 0.6;            // stepped mast heel down to keel trunk step
  const BOOM_Y = WL + 5.75;              // boom gooseneck height above waterline
  const BOOM_LEN = 22.8;                 // massive Perini in-boom furling boom

  {
    // Main 72.25 m tapered hollow airfoil aluminium mast
    L.mast.add(shadowy(new THREE.Mesh(
      buildAirfoilMastGeom(MAST_HEEL, MAST_TOP, 0.92, 0.56, 0.42, 0.25, 28, 24),
      M.aluminium
    )));

    const aluParts = [], darkAlu = [], sails = [], steels = [], accParts = [];

    // Mast deck collar & machined flange ring
    aluParts.push(new THREE.CylinderGeometry(1.18, 1.32, 0.72, 24).scale(1.35, 1, 0.88).translate(MAST_X, WL + 2.9, 0));
    // Masthead crane, navigation light gantry & wind-sensor wand
    aluParts.push(box(2.8, 0.38, 0.42, MAST_X - 0.9, MAST_TOP - 0.38, 0));
    steels.push(rod([MAST_X + 0.3, MAST_TOP, 0], [MAST_X + 0.55, MAST_TOP + 1.65, 0], 0.04, 0.02, 8));
    // Forward radar radome mounted on mast (~20 m up)
    aluParts.push(new THREE.CylinderGeometry(0.68, 0.72, 0.42, 20).translate(MAST_X + 1.15, WL + 22.5, 0));
    darkAlu.push(box(1.1, 0.28, 0.36, MAST_X + 0.6, WL + 22.15, 0));

    // Massive sculpted Park-Avenue / In-Boom furling boom (V-trough walls + floor)
    const boomMidX = MAST_X - 0.9 - BOOM_LEN / 2;
    aluParts.push(box(BOOM_LEN, 0.46, 1.52, boomMidX, BOOM_Y, 0));
    // Starboard & port sloped furling trough side cheeks (open top showing furled sail inside!)
    for (const s of [-1, 1]) {
      const cheek = new THREE.BoxGeometry(BOOM_LEN - 0.4, 1.15, 0.22);
      cheek.rotateX(s * 0.26);
      cheek.translate(boomMidX, BOOM_Y + 0.85, s * 0.78);
      aluParts.push(cheek);
    }
    // Gooseneck heavy machined hinge assembly
    darkAlu.push(box(1.3, 1.35, 1.1, MAST_X - 1.1, BOOM_Y - 0.1, 0));
    // Boom end cap
    darkAlu.push(box(0.55, 1.35, 1.56, MAST_X - 0.9 - BOOM_LEN, BOOM_Y, 0));

    // Tightly furled mainsail mandrel stowed INSIDE the boom trough (proving zero sails hoisted!)
    const furledMain = new THREE.CylinderGeometry(0.46, 0.50, BOOM_LEN - 1.6, 20);
    furledMain.rotateZ(Math.PI / 2);
    furledMain.translate(boomMidX + 0.1, BOOM_Y + 0.82, 0);
    sails.push(furledMain);
    // Furled mandrel end gears
    darkAlu.push(new THREE.CylinderGeometry(0.52, 0.52, 0.35, 18).rotateZ(Math.PI / 2).translate(MAST_X - 1.75, BOOM_Y + 0.82, 0));

    // Heavy twin hydraulic boom-vang strut between mast foot & boom belly
    darkAlu.push(rod([MAST_X - 0.6, WL + 3.4, 0], [MAST_X - 5.6, BOOM_Y + 0.15, 0], 0.24, 0.22, 14));
    steels.push(rod([MAST_X - 3.6, WL + 4.75, 0], [MAST_X - 6.6, BOOM_Y + 0.22, 0], 0.13, 0.13, 12));
    // Subtle #ff6b3d hydraulic collar ring on boom vang
    accParts.push(rod([MAST_X - 3.45, WL + 4.65, 0], [MAST_X - 3.85, WL + 4.86, 0], 0.27, 0.27, 14));

    // Twin headstay furler drums on foredeck with tightly rolled furled foresails (stowed!)
    const bowY = hullSheerY(25.2);
    for (const [fx, topY, rRoll] of [[26.2, MAST_TOP - 1.2, 0.24], [21.6, MAST_TOP - 11.5, 0.20]]) {
      const fy = hullSheerY(fx) + 0.1;
      darkAlu.push(new THREE.CylinderGeometry(0.48, 0.54, 0.65, 18).translate(fx, fy + 0.32, 0));
      // Tightly furled foresail sausage along stay (clearly furled, zero billow)
      sails.push(rod([fx, fy + 0.75, 0], [MAST_X + 0.75, topY, 0], rRoll, rRoll * 0.68, 12));
    }

    addMerged(L.mast, aluParts, M.aluminium);
    addMerged(L.mast, darkAlu, M.aluDark);
    addMerged(L.mast, sails, M.furledSail);
    addMerged(L.mast, steels, M.stainless);
    addMerged(L.mast, accParts, M.accent);
  }

  // =========================================================================
  // 4. STANDING RIGGING & 6-TIER SWEPT SPREADERS (+ Bare-Pole Windage Overlay)
  // =========================================================================
  // Six graduated spreader tiers along the 72.25 m aluminium tower
  const SPREADERS = [
    { y: WL + 16.5, span: 5.55, sweep: 1.05, r: 0.23 },
    { y: WL + 27.2, span: 5.05, sweep: 0.96, r: 0.21 },
    { y: WL + 37.8, span: 4.45, sweep: 0.86, r: 0.19 },
    { y: WL + 48.2, span: 3.75, sweep: 0.74, r: 0.17 },
    { y: WL + 58.2, span: 2.95, sweep: 0.60, r: 0.15 },
    { y: WL + 67.2, span: 2.05, sweep: 0.44, r: 0.13 },
  ];

  const spreaderGroups = []; // animated micro wave fan-out when exploding!
  {
    const rigSteels = [], collars = [], turnbuckles = [];
    const chainX = MAST_X - 1.15;
    const chainZ = HALF_B - 0.55;
    const chainY = hullSheerY(chainX) + 0.1;

    SPREADERS.forEach((sp, idx) => {
      const sg = new THREE.Group();
      const sGeos = [], tipGeos = [];
      for (const s of [-1, 1]) {
        const rootPt = [MAST_X, sp.y, s * 0.42];
        const tipPt = [MAST_X - sp.sweep, sp.y + 0.45, s * sp.span];
        // Airfoil spreader arm (flattened vertical rod)
        const arm = rod(rootPt, tipPt, sp.r, sp.r * 0.62, 10);
        sGeos.push(arm);
        // Machined stainless tip cup
        tipGeos.push(new THREE.CylinderGeometry(sp.r * 0.85, sp.r * 0.85, 0.45, 10).translate(...tipPt));
      }
      // Mast spreader root collar
      sGeos.push(new THREE.CylinderGeometry(0.95 - idx * 0.06, 0.95 - idx * 0.06, 0.52, 18).scale(1.28, 1, 0.84).translate(MAST_X, sp.y, 0));
      addMerged(sg, sGeos, M.spreader);
      addMerged(sg, tipGeos, M.stainless);
      L.rigging.add(sg);
      spreaderGroups.push({ g: sg, idx });
    });

    // Standing rigging rod-stays (miles of standing rigging!)
    for (const s of [-1, 1]) {
      // Deck chainplate & heavy machined turnbuckles
      for (const dx of [-0.7, 0.0, 0.7]) {
        turnbuckles.push(new THREE.CylinderGeometry(0.11, 0.12, 1.35, 10).translate(chainX + dx, chainY + 0.68, s * chainZ));
      }
      // Continuous cap shroud (V1..V6) up through every spreader tip to masthead
      let prev = [chainX, chainY + 1.1, s * chainZ];
      for (const sp of SPREADERS) {
        const tip = [MAST_X - sp.sweep, sp.y + 0.45, s * sp.span];
        rigSteels.push(rod(prev, tip, 0.062, 0.056, 8));
        // Diagonal shroud (D1..D6) from spreader tip back into mast below
        const lowerY = sp === SPREADERS[0] ? chainY + 1.1 : SPREADERS[SPREADERS.indexOf(sp) - 1].y;
        const lowerZ = sp === SPREADERS[0] ? s * (chainZ - 0.35) : s * 0.48;
        const lowerX = sp === SPREADERS[0] ? chainX + 0.65 : MAST_X;
        rigSteels.push(rod(tip, [lowerX, lowerY, lowerZ], 0.048, 0.044, 8));
        // Intermediate shroud back to mast at next spreader root
        const nextY = SPREADERS.indexOf(sp) < SPREADERS.length - 1 ? SPREADERS[SPREADERS.indexOf(sp) + 1].y : MAST_TOP - 0.6;
        rigSteels.push(rod(tip, [MAST_X, nextY, s * 0.38], 0.044, 0.040, 8));
        prev = tip;
      }
      rigSteels.push(rod(prev, [MAST_X, MAST_TOP - 0.45, s * 0.30], 0.052, 0.048, 8));

      // Twin swept backstays from masthead crane to stern quarters
      const sternX = -HALF_L + 1.4, sternZ = s * (hullHalfBeam(sternX) - 0.75), sternY = hullSheerY(sternX) + 0.2;
      rigSteels.push(rod([MAST_X - 1.9, MAST_TOP - 0.35, s * 0.16], [sternX, sternY, sternZ], 0.058, 0.052, 8));
      // Running checkstays from tier 4 spreader root to aft deck
      rigSteels.push(rod([MAST_X - 0.3, SPREADERS[3].y, s * 0.35], [-19.5, hullSheerY(-19.5) + 0.2, s * (hullHalfBeam(-19.5) - 0.6)], 0.044, 0.040, 8));
    }
    // Primary headstay + inner staysail stay + top jumper struts
    rigSteels.push(rod([MAST_X + 0.7, MAST_TOP - 0.6, 0], [27.0, hullSheerY(27.0) + 0.2, 0], 0.068, 0.064, 8));
    rigSteels.push(rod([MAST_X + 0.6, SPREADERS[4].y + 1.2, 0], [22.2, hullSheerY(22.2) + 0.2, 0], 0.054, 0.050, 8));
    rigSteels.push(rod([MAST_X + 0.5, SPREADERS[2].y, 0], [16.5, hullSheerY(16.5) + 0.15, 0], 0.046, 0.044, 8));

    addMerged(L.rigging, rigSteels, M.stainless);
    addMerged(L.rigging, turnbuckles, M.aluDark);
    if (collars.length) addMerged(L.rigging, collars, M.spreader);
  }

  // Subtle Bare-Pole Windage Visualisation attached cleanly to mast/rigging (activates 23.25–35.5 s)
  const windGroup = new THREE.Group();
  {
    // Subtle translucent projected rigid-sail edge sheet hugging the mast & boom
    const mastSheet = new THREE.PlaneGeometry(2.2, MAST_H - 6.0);
    mastSheet.translate(MAST_X - 0.15, WL + 4.0 + (MAST_H - 6.0) / 2, 0);
    windGroup.add(new THREE.Mesh(mastSheet, M.windPlane));

    const boomSheet = new THREE.PlaneGeometry(BOOM_LEN, 1.5);
    boomSheet.translate(MAST_X - 0.9 - BOOM_LEN / 2, BOOM_Y + 0.85, 0);
    windGroup.add(new THREE.Mesh(boomSheet, M.windPlane));

    // Clean sleek horizontal aerodynamic wind-pressure vector arrows impinging on the bare rig
    const arrows = [];
    for (let k = 0; k < 7; k++) {
      const wy = WL + 10.5 + k * 10.0;
      const wLen = 8.2 + (k % 2) * 1.8;
      arrows.push(rod([MAST_X - 0.2, wy, 2.2 + wLen], [MAST_X - 0.2, wy, 2.2], 0.065, 0.065, 8));
      const cone = new THREE.ConeGeometry(0.32, 0.95, 10);
      cone.rotateX(-Math.PI / 2);
      cone.translate(MAST_X - 0.2, wy, 1.8);
      arrows.push(cone);
    }
    addMerged(windGroup, arrows, M.windLine, false);
  }
  L.mast.add(windGroup);

  // =========================================================================
  // 5. INTERNAL HYDRAULIC KEEL TRUNK & GUIDE MECHANISM (Exposed Inside the Gap!)
  // =========================================================================
  const TRUNK_X = MAST_X - 0.6;       // X = 5.20 m (directly below mast step!)
  const TRUNK_BOT = WL - 4.05;        // 7.25 m (raised draft hull bottom!)
  const TRUNK_H = 6.35;               // rises up through lower hull bay to Y = 13.60 m
  {
    const steels = [], chrome = [], brass = [], acc = [];

    // Open-sided structural box-girder casing (cutaway on +Z starboard face so camera sees centreboard sliding UP inside!)
    // Port solid back wall (-Z)
    steels.push(box(9.2, TRUNK_H, 0.36, TRUNK_X, TRUNK_BOT, -1.32));
    // Forward & aft heavy end bulkheads
    steels.push(box(0.42, TRUNK_H, 2.85, TRUNK_X + 4.42, TRUNK_BOT, 0));
    steels.push(box(0.42, TRUNK_H, 2.85, TRUNK_X - 4.42, TRUNK_BOT, 0));
    // Top bolted structural mounting flange + bottom keel-slot rim
    steels.push(box(10.2, 0.42, 3.45, TRUNK_X, TRUNK_BOT + TRUNK_H - 0.42, 0));
    for (const s of [-1, 1]) {
      steels.push(box(9.4, 0.42, 0.46, TRUNK_X, TRUNK_BOT, s * 1.25));
    }
    // Starboard (+Z) skeletal stiffening frame bars (leaves huge clear window to see the centreboard!)
    for (const rx of [TRUNK_X - 4.1, TRUNK_X + 4.1]) {
      steels.push(box(0.32, TRUNK_H, 0.28, rx, TRUNK_BOT, 1.28));
    }
    // External horizontal stiffening ribs on port wall
    for (let r = 0; r < 4; r++) {
      steels.push(box(9.0, 0.22, 0.42, TRUNK_X, TRUNK_BOT + 0.9 + r * 1.55, -1.55));
    }

    // Internal vertical stainless guide rails (front & back edges inside trunk)
    for (const gx of [TRUNK_X - 3.92, TRUNK_X + 3.92]) {
      for (const gz of [-0.62, 0.62]) {
        chrome.push(box(0.18, TRUNK_H - 0.4, 0.16, gx, TRUNK_BOT + 0.2, gz));
      }
    }

    // Twin vertical hydraulic lifting cylinders mounted atop the trunk
    for (const cx of [TRUNK_X - 2.1, TRUNK_X + 2.1]) {
      // Upper hydraulic barrel
      steels.push(new THREE.CylinderGeometry(0.36, 0.36, 3.2, 18).translate(cx, TRUNK_BOT + TRUNK_H + 1.55, 0));
      // Accent #ff6b3d machined travel collar at barrel mouth
      acc.push(new THREE.CylinderGeometry(0.44, 0.44, 0.28, 20).translate(cx, TRUNK_BOT + TRUNK_H + 0.15, 0));
      // Brass pressure manifold & fittings
      brass.push(box(0.68, 0.48, 0.64, cx, TRUNK_BOT + TRUNK_H + 3.05, 0.38));
      brass.push(new THREE.CylinderGeometry(0.16, 0.16, 0.45, 12).rotateX(Math.PI / 2).translate(cx, TRUNK_BOT + TRUNK_H + 0.65, 0.48));
    }
    // Cross-connecting brass hydraulic balance pipe
    brass.push(rod([TRUNK_X - 2.1, TRUNK_BOT + TRUNK_H + 3.15, 0.55], [TRUNK_X + 2.1, TRUNK_BOT + TRUNK_H + 3.15, 0.55], 0.085, 0.085, 10));

    // Mechanical locking-pin housing bosses on upper & lower trunk
    for (const ly of [TRUNK_BOT + 0.75, TRUNK_BOT + TRUNK_H - 0.95]) {
      brass.push(new THREE.CylinderGeometry(0.24, 0.24, 0.55, 14).rotateX(Math.PI / 2).translate(TRUNK_X, ly, 1.32));
    }

    // Hex bolts around top flange
    for (let bx = TRUNK_X - 4.6; bx <= TRUNK_X + 4.6; bx += 1.15) {
      for (const bz of [-1.48, 1.48]) {
        chrome.push(new THREE.CylinderGeometry(0.10, 0.10, 0.16, 6).translate(bx, TRUNK_BOT + TRUNK_H + 0.06, bz));
      }
    }

    addMerged(L.trunk, steels, M.trunkSteel);
    addMerged(L.trunk, chrome, M.stainless);
    addMerged(L.trunk, brass, M.brass);
    addMerged(L.trunk, acc, M.accent);
  }

  // =========================================================================
  // 6. RETRACTABLE BALLASTED CENTREBOARD (Slides UP +5.75 m into Hull Trunk!)
  // =========================================================================
  const CB_BOT_LOWERED = WL - 4.05 - CB_STROKE;  // 1.50 m above studio floor!
  const CB_H = 6.15;
  {
    // Main sculpted hydrofoil blade
    const foil = buildHydrofoilGeom(7.4, 1.12, CB_H, TRUNK_X, CB_BOT_LOWERED + 0.55);
    L.centreboard.add(shadowy(new THREE.Mesh(foil, M.centreboard)));

    const bulbs = [], chrome = [], acc = [];
    // Heavy cast-lead torpedo ballast bulb at foot of centreboard
    const bulbCore = new THREE.CylinderGeometry(0.76, 0.76, 6.4, 24);
    bulbCore.rotateZ(Math.PI / 2);
    bulbCore.scale(1, 0.86, 0.92);
    bulbCore.translate(TRUNK_X, CB_BOT_LOWERED + 0.65, 0);
    bulbs.push(bulbCore);
    // Streamlined nose & tail cones
    const nose = new THREE.SphereGeometry(0.76, 20, 14);
    nose.scale(1.65, 0.86, 0.92);
    nose.translate(TRUNK_X + 3.2, CB_BOT_LOWERED + 0.65, 0);
    bulbs.push(nose);
    const tail = new THREE.ConeGeometry(0.76, 2.2, 20);
    tail.rotateZ(Math.PI / 2);
    tail.scale(1, 0.86, 0.92);
    tail.translate(TRUNK_X - 4.3, CB_BOT_LOWERED + 0.65, 0);
    bulbs.push(tail);

    // Top guide head & stainless hydraulic piston rods extending up into trunk cylinders
    bulbs.push(box(7.6, 0.45, 1.18, TRUNK_X, CB_BOT_LOWERED + CB_H + 0.35, 0));
    for (const cx of [TRUNK_X - 2.1, TRUNK_X + 2.1]) {
      chrome.push(new THREE.CylinderGeometry(0.18, 0.18, 5.8, 16).translate(cx, CB_BOT_LOWERED + CB_H + 3.55, 0));
      acc.push(new THREE.CylinderGeometry(0.28, 0.28, 0.26, 16).translate(cx, CB_BOT_LOWERED + CB_H + 0.88, 0));
    }
    // Guide rail wear shoes at leading & trailing edges
    for (const sx of [TRUNK_X - 3.72, TRUNK_X + 3.72]) {
      chrome.push(box(0.32, 0.75, 1.32, sx, CB_BOT_LOWERED + CB_H + 0.2, 0));
      chrome.push(box(0.32, 0.75, 1.32, sx, CB_BOT_LOWERED + 1.55, 0));
    }
    // Accent horizontal datum band along the heavy lead ballast bulb (makes upward motion unmistakably crisp!)
    acc.push(box(6.6, 0.14, 1.48, TRUNK_X, CB_BOT_LOWERED + 0.62, 0));

    addMerged(L.centreboard, bulbs, M.centreboard);
    addMerged(L.centreboard, chrome, M.stainless);
    addMerged(L.centreboard, acc, M.accent);
  }

  // =========================================================================
  // 7. WORLD-SPACE 3D PHYSICS RIG (CG ↑ & Righting-Leverage Caliper inside Gap)
  // =========================================================================
  const physGroup = new THREE.Group();
  const cgMarker = new THREE.Group();
  const gzBar = new THREE.Group();
  {
    // Vertical brass scale rail standing just starboard (+Z = 2.65 m) beside the keel trunk
    const railX = TRUNK_X + 5.65, railZ = 2.65;
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 8.2, 12), M.brass);
    rail.position.set(railX, TRUNK_BOT + 3.6, railZ);
    physGroup.add(rail);

    // Buoyancy / Metacentric reference datum collar at upper end
    const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 10, 24), M.stainless);
    topRing.position.set(railX, TRUNK_BOT + 7.2, railZ);
    physGroup.add(topRing);

    // Moving glowing #ff6b3d CG sphere + equatorial reticle ring (slides UP as centreboard retracts!)
    const sph = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), M.accentGlow);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.045, 10, 28), M.accentGlow);
    cgMarker.add(sph, ring);
    cgMarker.position.set(railX, TRUNK_BOT + 1.8, railZ);
    physGroup.add(cgMarker);

    // Righting-leverage (GZ) vertical distance sleeve between CG and upper datum (contracts as CG rises!)
    const barMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.0, 12), M.accent);
    gzBar.add(barMesh);
    gzBar.position.set(railX, TRUNK_BOT + 4.5, railZ);
    physGroup.add(gzBar);
  }
  L.trunk.add(physGroup);

  const anchors = {
    mastX: MAST_X,
    mastTop: MAST_TOP,
    boomY: BOOM_Y,
    trunkX: TRUNK_X,
    trunkBot: TRUNK_BOT,
    trunkH: TRUNK_H,
    cbBotLowered: CB_BOT_LOWERED,
    cgRailX: TRUNK_X + 5.65,
    cgRailZ: 2.65,
    cgBaseY: TRUNK_BOT + 1.8,
    cgTopDatumY: TRUNK_BOT + 7.2,
  };

  return { L, spreaderGroups, windGroup, physGroup, cgMarker, gzBar, anchors };
}
