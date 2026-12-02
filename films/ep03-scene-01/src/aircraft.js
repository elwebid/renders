// High-detail procedural Boeing 737-9 MAX (N704AL) for Radar Sweep Documentary
// True nominal proportions (1 unit = 1 meter):
//   Fuselage length 42.16 m (-21.08 nose to +21.08 tail APU), width 3.76 m (rx=1.88, ry=1.96)
//   Wingspan 35.9 m (z = +/-17.95 m) with 25-deg sweep, flap fairings, Split-Scimitar winglets
//   Twin CFM LEAP-1B underwing engines with fan blades, pylons & serrated rear chevrons
//   Tall swept vertical stabilizer (12.3 m overall height) with 737 dorsal fin fillet + horizontal tail
//   Carved port-side (+Z) Mid-Cabin Door Plug aperture at Row 26 (x = 4.55..5.45) with
//     12 schematic stop pads, interior rib recess, animated 63-lb warm-accent door plug (with 26A window),
//     6 wireframe motion-echo ghosts, 4 pulsing crimson bolt-hole markers, and radar range rings.
import * as THREE from 'three';
import { surfMat, lineMat, ghostMat, boltMarkerMat, addEdges } from './shaders.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export const PLUG = {
  x0: 4.54,
  x1: 5.46,
  xc: 5.00,
  a0: -0.34, // lower sill angle on port (+Z) wall
  a1: 0.45,  // upper header angle on port (+Z) wall
  ac: 0.055,
  rx: 1.88,
  ry: 1.96,
};

// Boeing 737-9 MAX fuselage cross-section envelope at longitudinal station x (-21.08 .. +21.08)
export function fuseProfile(x) {
  if (x < -15.4) {
    const u = Math.max(0, Math.min(1, (x + 21.08) / 5.68));
    const r = Math.pow(Math.sin(u * Math.PI * 0.5), 0.66);
    // Subtle flat-cheek cockpit brow sculpting around u=0.55..0.85
    return {
      rx: Math.max(0.04, 1.88 * r),
      ry: Math.max(0.04, 1.96 * r),
      yc: -0.44 * Math.pow(1 - u, 1.75),
    };
  }
  if (x <= 10.6) {
    return { rx: 1.88, ry: 1.96, yc: 0.0 };
  }
  const u = Math.max(0, Math.min(1, (x - 10.6) / 10.48));
  const s = 1 - Math.pow(u, 1.52);
  return {
    rx: Math.max(0.14, 1.88 * s),
    ry: Math.max(0.18, 1.96 * s),
    yc: 0.72 * Math.pow(u, 1.42),
  };
}

// Point on port (+Z) fuselage skin at (x, a); a=0 -> +Z, a=+PI/2 -> +Y crown
export function skinPt(x, a, rOff = 0) {
  const f = fuseProfile(x);
  return V3(x, f.yc + (f.ry + rOff) * Math.sin(a), (f.rx + rOff) * Math.cos(a));
}

// Helper: build custom lofted airfoil wing / stabilizer / fin geometry with outward normals
function buildAirfoilSurface(stations, mirrorZ = false, flipWinding = false) {
  // NACA-inspired closed airfoil profile (22 points around chord u in [0..1])
  const profile = [];
  const NU = 11;
  // Upper surface TE -> LE
  for (let i = 0; i <= NU; i++) {
    const t = 1 - i / NU; // 1 -> 0
    const yt = 5 * 0.115 * (0.2969 * Math.sqrt(Math.max(t, 0)) - 0.1260 * t - 0.3516 * t * t + 0.2843 * t * t * t - 0.1015 * t * t * t * t);
    const yc = 0.018 * Math.sin(Math.PI * t);
    profile.push([t, yc + yt]);
  }
  // Lower surface LE -> TE
  for (let i = 1; i <= NU; i++) {
    const t = i / NU;
    const yt = 5 * 0.115 * (0.2969 * Math.sqrt(Math.max(t, 0)) - 0.1260 * t - 0.3516 * t * t + 0.2843 * t * t * t - 0.1015 * t * t * t * t);
    const yc = 0.018 * Math.sin(Math.PI * t);
    profile.push([t, yc - yt * 0.72]);
  }

  const NP = profile.length;
  const NS = stations.length;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let s = 0; s < NS; s++) {
    const st = stations[s];
    const zSign = mirrorZ ? -1 : 1;
    for (let j = 0; j < NP; j++) {
      const [u, py] = profile[j];
      const x = st.xLE + u * st.chord;
      const y = st.y + py * st.chord * (st.tScale ?? 1.0);
      const z = (st.z + (st.zThick ? py * st.zThick : 0)) * zSign;
      positions.push(x, y, z);
      uvs.push(s / (NS - 1), j / (NP - 1));
    }
  }

  const reverse = mirrorZ !== flipWinding;
  for (let s = 0; s < NS - 1; s++) {
    for (let j = 0; j < NP - 1; j++) {
      const a = s * NP + j;
      const b = (s + 1) * NP + j;
      const c = (s + 1) * NP + (j + 1);
      const d = s * NP + (j + 1);
      if (!reverse) {
        indices.push(a, b, c, a, c, d);
      } else {
        indices.push(a, c, b, a, d, c);
      }
    }
  }
  // Tip cap
  const tipStart = (NS - 1) * NP;
  const tipCenterIdx = positions.length / 3;
  const last = stations[NS - 1];
  positions.push(last.xLE + last.chord * 0.5, last.y, last.z * (mirrorZ ? -1 : 1));
  uvs.push(1, 0.5);
  for (let j = 0; j < NP - 1; j++) {
    const v1 = tipStart + j;
    const v2 = tipStart + j + 1;
    if (!reverse) indices.push(tipCenterIdx, v1, v2);
    else indices.push(tipCenterIdx, v2, v1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Helper: build vertical stabilizer (airfoil section in X-Z plane lofted along +Y)
function buildVerticalFin(stations) {
  const profile = [];
  const NU = 10;
  for (let i = 0; i <= NU; i++) {
    const t = 1 - i / NU;
    const yt = 5 * 0.105 * (0.2969 * Math.sqrt(Math.max(t, 0)) - 0.1260 * t - 0.3516 * t * t + 0.2843 * t * t * t - 0.1015 * t * t * t * t);
    profile.push([t, yt]);
  }
  for (let i = 1; i <= NU; i++) {
    const t = i / NU;
    const yt = 5 * 0.105 * (0.2969 * Math.sqrt(Math.max(t, 0)) - 0.1260 * t - 0.3516 * t * t + 0.2843 * t * t * t - 0.1015 * t * t * t * t);
    profile.push([t, -yt]);
  }
  const NP = profile.length;
  const NS = stations.length;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let s = 0; s < NS; s++) {
    const st = stations[s];
    for (let j = 0; j < NP; j++) {
      const [u, pz] = profile[j];
      const x = st.xLE + u * st.chord;
      const y = st.y;
      const z = pz * st.chord * (st.tScale ?? 1.0);
      positions.push(x, y, z);
      uvs.push(s / (NS - 1), j / (NP - 1));
    }
  }
  for (let s = 0; s < NS - 1; s++) {
    for (let j = 0; j < NP - 1; j++) {
      const a = s * NP + j;
      const b = (s + 1) * NP + j;
      const c = (s + 1) * NP + (j + 1);
      const d = s * NP + (j + 1);
      indices.push(a, c, b, a, d, c);
    }
  }
  // Tip cap
  const tipStart = (NS - 1) * NP;
  const tc = positions.length / 3;
  const last = stations[NS - 1];
  positions.push(last.xLE + last.chord * 0.5, last.y, 0);
  uvs.push(1, 0.5);
  for (let j = 0; j < NP - 1; j++) indices.push(tc, tipStart + j + 1, tipStart + j);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Build curved curved-shell panel mesh matching fuselage skin (used for the 63-lb door plug & inner cavity)
function buildCurvedPlugMesh(x0, x1, a0, a1, rOuter, rInner, nx = 10, na = 14) {
  const positions = [];
  const uvs = [];
  const indices = [];

  const addGrid = (rOff, flip) => {
    const base = positions.length / 3;
    for (let ix = 0; ix <= nx; ix++) {
      const u = ix / nx;
      const x = x0 + (x1 - x0) * u;
      for (let ia = 0; ia <= na; ia++) {
        const v = ia / na;
        const a = a0 + (a1 - a0) * v;
        const p = skinPt(x, a, rOff);
        positions.push(p.x, p.y, p.z);
        uvs.push(u, v);
      }
    }
    const stride = na + 1;
    for (let ix = 0; ix < nx; ix++) {
      for (let ia = 0; ia < na; ia++) {
        const p00 = base + ix * stride + ia;
        const p10 = base + (ix + 1) * stride + ia;
        const p11 = base + (ix + 1) * stride + (ia + 1);
        const p01 = base + ix * stride + (ia + 1);
        if (!flip) indices.push(p00, p10, p11, p00, p11, p01);
        else indices.push(p00, p11, p10, p00, p01, p11);
      }
    }
    return base;
  };

  const outBase = addGrid(rOuter, false);
  const inBase = addGrid(rInner, true);
  const stride = na + 1;

  // Perimeter rim walls closing outer -> inner
  const stitch = (arrO, arrI) => {
    for (let k = 0; k < arrO.length - 1; k++) {
      indices.push(arrO[k], arrI[k], arrI[k + 1], arrO[k], arrI[k + 1], arrO[k + 1]);
    }
  };
  // Forward edge (ix=0)
  stitch([...Array(na + 1)].map((_, ia) => outBase + ia), [...Array(na + 1)].map((_, ia) => inBase + ia));
  // Aft edge (ix=nx)
  stitch([...Array(na + 1)].map((_, ia) => outBase + nx * stride + (na - ia)), [...Array(na + 1)].map((_, ia) => inBase + nx * stride + (na - ia)));
  // Bottom edge (ia=0)
  stitch([...Array(nx + 1)].map((_, ix) => outBase + (nx - ix) * stride), [...Array(nx + 1)].map((_, ix) => inBase + (nx - ix) * stride));
  // Top edge (ia=na)
  stitch([...Array(nx + 1)].map((_, ix) => outBase + ix * stride + na), [...Array(nx + 1)].map((_, ix) => inBase + ix * stride + na));

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildBoeing737(scene, U) {
  const root = new THREE.Group();
  scene.add(root);

  const skinMat = surfMat(U, { base: 0.068, gain: 1.05, rimK: 0.78, ribs: true });
  const wingMat = surfMat(U, { base: 0.060, gain: 0.95, rimK: 0.72, ribs: false });
  const darkMetal = surfMat(U, { base: 0.032, gain: 0.65, rimK: 0.50, side: THREE.DoubleSide });
  const glassMat = surfMat(U, { base: 0.016, gain: 0.45, rimK: 0.90, warm: 0.12 });
  const warmPlugMat = surfMat(U, { base: 0.145, gain: 1.25, rimK: 1.05, warm: 1.0, side: THREE.DoubleSide, doubleRim: true });
  const cavityMat = new THREE.MeshBasicMaterial({ color: 0x020306, side: THREE.DoubleSide });

  const edgeHi = lineMat(U, 1.05, 'ECHO');
  const edgeMid = lineMat(U, 0.70, 'ECHO');
  const edgeLo = lineMat(U, 0.42, 'ECHO');
  const edgeWarm = lineMat(U, 1.30, 'WARM');

  // ================= 1. SCULPTED FUSELAGE WITH CARVED ROW 26 PLUG APERTURE =================
  {
    const xs = [];
    // Dense nose sampling (-21.08 .. -15.4)
    for (let i = 0; i <= 22; i++) xs.push(-21.08 + 5.68 * (i / 22));
    // Mid-body up to PLUG.x0
    for (let i = 1; i <= 26; i++) xs.push(-15.4 + (PLUG.x0 + 15.4) * (i / 26));
    // Exact plug zone (4 slices inside x0..x1)
    for (let i = 1; i <= 4; i++) xs.push(PLUG.x0 + (PLUG.x1 - PLUG.x0) * (i / 4));
    // Aft cylinder to +10.6
    for (let i = 1; i <= 10; i++) xs.push(PLUG.x1 + (10.6 - PLUG.x1) * (i / 10));
    // Aft tailcone taper (+10.6 .. +21.08)
    for (let i = 1; i <= 18; i++) xs.push(10.6 + 10.48 * (i / 18));

    // Exact angle ring including PLUG.a0 and PLUG.a1 on port (+Z) side
    const rawA = [];
    for (let i = 0; i <= 56; i++) rawA.push(-Math.PI + (2 * Math.PI * i) / 56);
    rawA.push(PLUG.a0, PLUG.a1);
    rawA.sort((a, b) => a - b);
    const angles = [];
    for (const a of rawA) {
      if (!angles.length || Math.abs(a - angles[angles.length - 1]) > 0.015) angles.push(a);
    }
    // Snap exact plug boundaries
    const snap = target => {
      let best = 0;
      for (let i = 1; i < angles.length; i++) if (Math.abs(angles[i] - target) < Math.abs(angles[best] - target)) best = i;
      angles[best] = target;
    };
    snap(PLUG.a0);
    snap(PLUG.a1);

    const NX = xs.length;
    const NA = angles.length;
    const pos = [];
    const uv = [];
    const idx = [];

    for (let ix = 0; ix < NX; ix++) {
      const x = xs[ix];
      const f = fuseProfile(x);
      for (let ia = 0; ia < NA; ia++) {
        const a = angles[ia];
        pos.push(x, f.yc + f.ry * Math.sin(a), f.rx * Math.cos(a));
        uv.push((x + 21.08) / 42.16, (a + Math.PI) / (2 * Math.PI));
      }
    }

    for (let ix = 0; ix < NX - 1; ix++) {
      const xm = 0.5 * (xs[ix] + xs[ix + 1]);
      for (let ia = 0; ia < NA - 1; ia++) {
        const am = 0.5 * (angles[ia] + angles[ia + 1]);
        // Carve out Row 26 door plug aperture!
        if (xm > PLUG.x0 + 0.001 && xm < PLUG.x1 - 0.001 && am > PLUG.a0 + 0.001 && am < PLUG.a1 - 0.001) {
          continue;
        }
        const p00 = ix * NA + ia;
        const p10 = (ix + 1) * NA + ia;
        const p11 = (ix + 1) * NA + (ia + 1);
        const p01 = ix * NA + (ia + 1);
        idx.push(p00, p10, p11, p00, p11, p01);
      }
    }

    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    fGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    fGeo.setIndex(idx);
    fGeo.computeVertexNormals();
    const fuseMesh = new THREE.Mesh(fGeo, skinMat);
    root.add(fuseMesh);

    // Subtle longitudinal & station silhouette wireframe rings on nose, mid, and tail
    const ringPts = [];
    const keyX = [-20.4, -19.2, -17.5, -15.4, -11.0, -6.2, -1.5, 2.2, 4.54, 5.46, 8.2, 10.6, 13.8, 17.2, 20.4];
    for (const x of keyX) {
      const f = fuseProfile(x);
      for (let i = 0; i < 48; i++) {
        const a0 = (i / 48) * Math.PI * 2 - Math.PI;
        const a1 = ((i + 1) / 48) * Math.PI * 2 - Math.PI;
        const am = 0.5 * (a0 + a1);
        if (x > PLUG.x0 - 0.05 && x < PLUG.x1 + 0.05 && am > PLUG.a0 && am < PLUG.a1) continue;
        ringPts.push(
          V3(x, f.yc + (f.ry + 0.012) * Math.sin(a0), (f.rx + 0.012) * Math.cos(a0)),
          V3(x, f.yc + (f.ry + 0.012) * Math.sin(a1), (f.rx + 0.012) * Math.cos(a1))
        );
      }
    }
    // Crown & belly spine lines + window belt cheatlines
    for (const a of [Math.PI * 0.5, -Math.PI * 0.5, 0.24, 0.08, -0.35]) {
      for (let ix = 0; ix < NX - 1; ix++) {
        const xm = 0.5 * (xs[ix] + xs[ix + 1]);
        if (xm > PLUG.x0 && xm < PLUG.x1 && a > PLUG.a0 && a < PLUG.a1) continue;
        ringPts.push(skinPt(xs[ix], a, 0.014), skinPt(xs[ix + 1], a, 0.014));
      }
    }
    root.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ringPts), edgeLo));

    // APU tail exhaust nozzle ring
    const apu = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.45, 16, 1, true), darkMetal);
    apu.rotation.z = Math.PI / 2;
    apu.position.set(21.15, 0.72, 0);
    root.add(apu);
    addEdges(apu, edgeMid, 20);
  }

  // ================= 2. 6-PANE BOEING 737 COCKPIT WINDSHIELD & CABIN WINDOWS =================
  {
    const winPts = [];
    const winQuads = [];
    const pushPanel = (p0, p1, p2, p3) => {
      winQuads.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z, p0.x, p0.y, p0.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
      winPts.push(p0, p1, p1, p2, p2, p3, p3, p0);
    };

    // Sculpted 6-pane wrap-around 737 cockpit windows (3 panes per side: front, angled corner, aft side)
    const cockSpecs = [
      // [x0, x1, aBot0, aBot1, aTop0, aTop1] on port (+Z), mirrored to starboard (-Z)
      [-18.65, -18.02, 0.34, 0.26, 0.62, 0.58],
      [-17.96, -17.32, 0.26, 0.23, 0.57, 0.54],
      [-17.26, -16.65, 0.23, 0.25, 0.54, 0.49],
    ];
    for (const sgn of [1, -1]) {
      for (const [x0, x1, ab0, ab1, at0, at1] of cockSpecs) {
        const pt = (x, a) => {
          const p = skinPt(x, a, 0.025);
          p.z *= sgn;
          return p;
        };
        const p0 = pt(x0, ab0), p1 = pt(x1, ab1), p2 = pt(x1, at1), p3 = pt(x0, at0);
        if (sgn > 0) pushPanel(p0, p1, p2, p3);
        else pushPanel(p0, p3, p2, p1);
      }
    }

    // Cabin passenger window belt (port + starboard), naturally skipping entry doors & the Row 26 cutout
    // (Row 26A's window sits directly ON the movable door plug!)
    for (let x = -13.6; x <= 11.8; x += 0.66) {
      // Skip L1/L2 door stations and the Row 26 door plug cutout on port side
      const inPortPlug = x > PLUG.x0 - 0.16 && x < PLUG.x1 + 0.16;
      const a0 = 0.11, a1 = 0.245;
      const hw = 0.145;
      for (const sgn of [1, -1]) {
        if (sgn > 0 && inPortPlug) continue;
        const pt = (xx, aa) => {
          const p = skinPt(xx, aa, 0.018);
          p.z *= sgn;
          return p;
        };
        const p0 = pt(x - hw, a0), p1 = pt(x + hw, a0), p2 = pt(x + hw, a1), p3 = pt(x - hw, a1);
        if (sgn > 0) pushPanel(p0, p1, p2, p3);
        else pushPanel(p0, p3, p2, p1);
      }
    }

    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(winQuads, 3));
    wg.computeVertexNormals();
    root.add(new THREE.Mesh(wg, glassMat));
    root.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(winPts), edgeHi));

    // Forward L1 entry door, twin overwing exits, and aft L2 door panel outlines on port (+Z) side
    const doorOutlines = [];
    const addDoorOutline = (x0, x1, a0, a1) => {
      const steps = 6;
      for (let i = 0; i < steps; i++) {
        const u0 = i / steps, u1 = (i + 1) / steps;
        doorOutlines.push(skinPt(x0 + (x1 - x0) * u0, a0, 0.02), skinPt(x0 + (x1 - x0) * u1, a0, 0.02));
        doorOutlines.push(skinPt(x0 + (x1 - x0) * u0, a1, 0.02), skinPt(x0 + (x1 - x0) * u1, a1, 0.02));
        doorOutlines.push(skinPt(x0, a0 + (a1 - a0) * u0, 0.02), skinPt(x0, a0 + (a1 - a0) * u1, 0.02));
        doorOutlines.push(skinPt(x1, a0 + (a1 - a0) * u0, 0.02), skinPt(x1, a0 + (a1 - a0) * u1, 0.02));
      }
    };
    addDoorOutline(-15.1, -14.22, -0.34, 0.46); // Forward L1 door
    addDoorOutline(-2.45, -1.78, -0.10, 0.34);  // Overwing exit 1
    addDoorOutline(-0.95, -0.28, -0.10, 0.34);  // Overwing exit 2
    addDoorOutline(12.4, 13.25, -0.30, 0.44);   // Aft L2 door
    root.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(doorOutlines), edgeMid));
  }

  // ================= 3. SWEPT MAIN WINGS (35.9m SPAN) + SPLIT-SCIMITAR WINGLETS + FAIRINGS =================
  {
    const wingStations = [
      { z: 1.55, xLE: -5.8, chord: 7.4, y: -1.08, tScale: 1.05 },
      { z: 3.4,  xLE: -4.9, chord: 6.3, y: -0.92, tScale: 1.00 },
      { z: 5.5,  xLE: -3.85, chord: 5.25, y: -0.72, tScale: 0.96 },
      { z: 9.2,  xLE: -2.05, chord: 3.85, y: -0.34, tScale: 0.92 },
      { z: 13.5, xLE: 0.05, chord: 2.55, y: 0.10, tScale: 0.88 },
      { z: 17.55, xLE: 2.15, chord: 1.48, y: 0.52, tScale: 0.85 },
    ];
    for (const mirror of [false, true]) {
      const wGeo = buildAirfoilSurface(wingStations, mirror, false);
      const wMesh = new THREE.Mesh(wGeo, wingMat);
      root.add(wMesh);
      addEdges(wMesh, edgeMid, 24);

      const sgn = mirror ? -1 : 1;
      // Upper Split-Scimitar Winglet blade (+2.25 m tall, swept aft)
      const upWinglet = [
        { z: 17.52, xLE: 2.18, chord: 1.42, y: 0.52, tScale: 0.72 },
        { z: 17.85, xLE: 2.75, chord: 1.05, y: 1.45, tScale: 0.65 },
        { z: 18.08, xLE: 3.42, chord: 0.58, y: 2.78, tScale: 0.58 },
      ];
      const uwGeo = buildAirfoilSurface(upWinglet, mirror, false);
      const uwMesh = new THREE.Mesh(uwGeo, wingMat);
      root.add(uwMesh);
      addEdges(uwMesh, edgeHi, 20);

      // Lower Split-Scimitar Ventral Strake (-0.95 m angled downward)
      const loWinglet = [
        { z: 17.45, xLE: 2.38, chord: 1.05, y: 0.44, tScale: 0.65 },
        { z: 17.78, xLE: 3.02, chord: 0.42, y: -0.46, tScale: 0.55 },
      ];
      const lwGeo = buildAirfoilSurface(loWinglet, mirror, false);
      const lwMesh = new THREE.Mesh(lwGeo, wingMat);
      root.add(lwMesh);
      addEdges(lwMesh, edgeHi, 20);

      // 3 Flap-Track Canoe Fairings tucked snugly under each wing trailing edge
      const fairings = [
        { z: 4.1, x: 1.05, y: -0.92, len: 2.35, r: 0.19 },
        { z: 7.4, x: 1.38, y: -0.58, len: 2.05, r: 0.16 },
        { z: 11.2, x: 2.15, y: -0.22, len: 1.65, r: 0.14 },
      ];
      for (const f of fairings) {
        const fg = new THREE.CylinderGeometry(f.r * 0.45, f.r, f.len, 10);
        fg.rotateZ(Math.PI / 2);
        const fm = new THREE.Mesh(fg, darkMetal);
        fm.position.set(f.x, f.y, f.z * sgn);
        root.add(fm);
        addEdges(fm, edgeLo, 30);
      }
    }

    // Wing-to-body center belly fairing
    const bellyGeo = new THREE.SphereGeometry(1, 24, 14);
    bellyGeo.scale(6.2, 0.85, 2.02);
    const belly = new THREE.Mesh(bellyGeo, wingMat);
    belly.position.set(-1.6, -1.42, 0);
    root.add(belly);
    addEdges(belly, edgeLo, 28);
  }

  // ================= 4. TWIN CFM LEAP-1B ENGINES WITH SERRATED CHEVRONS =================
  {
    // Nacelle profile revolved around X
    const nacPts = [];
    const N = 22;
    for (let i = 0; i <= N; i++) {
      const u = i / N; // 0 = front lip, 1 = rear chevron exit
      const x = -2.2 + u * 3.85;
      let r;
      if (u < 0.12) r = 0.86 + 0.22 * Math.sin((u / 0.12) * Math.PI * 0.5);
      else if (u < 0.65) r = 1.08 + 0.04 * Math.sin(((u - 0.12) / 0.53) * Math.PI);
      else r = 1.08 - 0.22 * Math.pow((u - 0.65) / 0.35, 1.35);
      nacPts.push(new THREE.Vector2(r, x));
    }
    const nacGeo = new THREE.LatheGeometry(nacPts, 32);
    nacGeo.rotateZ(-Math.PI / 2); // Lathe axis Y -> +X
    // Classic subtle 737 flattened bottom lip ("hamster pouch")
    const np = nacGeo.attributes.position;
    for (let i = 0; i < np.count; i++) {
      const y = np.getY(i);
      if (y < -0.55) np.setY(i, -0.55 + (y + 0.55) * 0.72);
    }
    nacGeo.computeVertexNormals();

    for (const sgn of [1, -1]) {
      const eng = new THREE.Group();
      eng.position.set(-3.75, -1.72, 5.45 * sgn);
      root.add(eng);

      const cowl = new THREE.Mesh(nacGeo, wingMat);
      eng.add(cowl);
      addEdges(cowl, edgeMid, 24);

      // Intake metallic ring & dark throat
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.09, 10, 28), skinMat);
      lip.rotation.y = Math.PI / 2;
      lip.position.x = -2.18;
      eng.add(lip);

      const throat = new THREE.Mesh(new THREE.CircleGeometry(0.90, 24), cavityMat);
      throat.rotation.y = -Math.PI / 2;
      throat.position.x = -1.75;
      eng.add(throat);

      // Fan spinner cone + 18 wireframe fan blades inside intake
      const spin = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.55, 16), darkMetal);
      spin.rotation.z = Math.PI / 2;
      spin.position.x = -1.88;
      eng.add(spin);
      const bladePts = [];
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * Math.PI * 2;
        bladePts.push(V3(-1.72, Math.sin(a) * 0.22, Math.cos(a) * 0.22), V3(-1.68, Math.sin(a + 0.16) * 0.88, Math.cos(a + 0.16) * 0.88));
      }
      eng.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(bladePts), edgeHi));

      // Iconic Boeing 737 MAX serrated chevron sawtooth ring at rear bypass nozzle
      const chevPts = [];
      const NC = 14;
      for (let k = 0; k < NC; k++) {
        const a0 = (k / NC) * Math.PI * 2;
        const am = ((k + 0.5) / NC) * Math.PI * 2;
        const a1 = ((k + 1) / NC) * Math.PI * 2;
        const p0 = V3(1.60, Math.sin(a0) * 0.85, Math.cos(a0) * 0.85);
        const pm = V3(2.02, Math.sin(am) * 0.78, Math.cos(am) * 0.78);
        const p1 = V3(1.60, Math.sin(a1) * 0.85, Math.cos(a1) * 0.85);
        chevPts.push(p0, pm, pm, p1);
      }
      eng.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(chevPts), edgeHi));

      // Core exhaust plug cone
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 1.3, 18), darkMetal);
      core.rotation.z = -Math.PI / 2;
      core.position.x = 2.05;
      eng.add(core);
      addEdges(core, edgeMid, 24);

      // Engine-to-wing pylon
      const pyGeo = new THREE.BoxGeometry(3.4, 1.15, 0.36);
      const py = new THREE.Mesh(pyGeo, darkMetal);
      py.position.set(0.85, 0.92, 0);
      py.rotation.z = -0.14;
      eng.add(py);
      addEdges(py, edgeMid, 24);
    }
  }

  // ================= 5. VERTICAL STABILIZER (WITH 737 DORSAL FIN) + HORIZONTAL TAIL =================
  {
    const finStations = [
      { y: 1.55, xLE: 10.6, chord: 9.6, tScale: 0.75 },  // Classic 737 dorsal fin fillet!
      { y: 2.35, xLE: 13.4, chord: 6.9, tScale: 0.82 },  // Fin root above fillet
      { y: 4.50, xLE: 15.6, chord: 5.1, tScale: 0.85 },
      { y: 6.80, xLE: 17.8, chord: 3.4, tScale: 0.85 },
      { y: 8.65, xLE: 19.45, chord: 2.05, tScale: 0.82 },
    ];
    const finGeo = buildVerticalFin(finStations);
    const finMesh = new THREE.Mesh(finGeo, wingMat);
    root.add(finMesh);
    addEdges(finMesh, edgeHi, 22);

    // Rudder hinge seam line on both sides of vertical tail
    const rudPts = [];
    for (const sgn of [1, -1]) {
      rudPts.push(V3(18.6, 2.35, 0.24 * sgn), V3(20.95, 8.6, 0.08 * sgn));
    }
    root.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rudPts), edgeMid));

    // Horizontal stabilizers (14.35 m span)
    const htailStations = [
      { z: 0.55, xLE: 16.0, chord: 4.15, y: 0.82, tScale: 0.90 },
      { z: 3.80, xLE: 17.95, chord: 2.75, y: 1.12, tScale: 0.85 },
      { z: 7.18, xLE: 19.85, chord: 1.38, y: 1.42, tScale: 0.80 },
    ];
    for (const mirror of [false, true]) {
      const htGeo = buildAirfoilSurface(htailStations, mirror, false);
      const htMesh = new THREE.Mesh(htGeo, wingMat);
      root.add(htMesh);
      addEdges(htMesh, edgeMid, 22);
    }

    // Spine VHF/SATCOM antennas
    const ant1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.42, 0.06), darkMetal);
    ant1.position.set(-10.5, 2.15, 0);
    root.add(ant1);
    const ant2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 0.65), darkMetal);
    ant2.position.set(1.8, 2.05, 0);
    root.add(ant2);
    addEdges(ant2, edgeMid, 24);
  }

  // ================= 6. ROW 26 BREACH CAVITY, 12 STOP PADS & 4 CRIMSON BOLT-HOLE MARKERS =================
  // Dark interior pocket directly behind the carved aperture so when the door plug tears away,
  // you see real structural depth, ribs, and a dim Row 26A seatback silhouette inside!
  {
    const cav = new THREE.Mesh(
      buildCurvedPlugMesh(PLUG.x0 - 0.04, PLUG.x1 + 0.04, PLUG.a0 - 0.02, PLUG.a1 + 0.02, -0.32, -0.45, 4, 6),
      cavityMat
    );
    root.add(cav);

    // Structural doorframe jambs (0.24 m deep surround)
    const framePts = [];
    const depths = [0.015, -0.22];
    for (const rOff of depths) {
      const steps = 10;
      for (let i = 0; i < steps; i++) {
        const u0 = i / steps, u1 = (i + 1) / steps;
        framePts.push(skinPt(PLUG.x0 + (PLUG.x1 - PLUG.x0) * u0, PLUG.a0, rOff), skinPt(PLUG.x0 + (PLUG.x1 - PLUG.x0) * u1, PLUG.a0, rOff));
        framePts.push(skinPt(PLUG.x0 + (PLUG.x1 - PLUG.x0) * u0, PLUG.a1, rOff), skinPt(PLUG.x0 + (PLUG.x1 - PLUG.x0) * u1, PLUG.a1, rOff));
        framePts.push(skinPt(PLUG.x0, PLUG.a0 + (PLUG.a1 - PLUG.a0) * u0, rOff), skinPt(PLUG.x0, PLUG.a0 + (PLUG.a1 - PLUG.a0) * u1, rOff));
        framePts.push(skinPt(PLUG.x1, PLUG.a0 + (PLUG.a1 - PLUG.a0) * u0, rOff), skinPt(PLUG.x1, PLUG.a0 + (PLUG.a1 - PLUG.a0) * u1, rOff));
      }
    }
    // Corner depth struts
    for (const x of [PLUG.x0, PLUG.x1]) {
      for (const a of [PLUG.a0, PLUG.a1]) {
        framePts.push(skinPt(x, a, 0.015), skinPt(x, a, -0.22));
      }
    }
    root.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(framePts), edgeHi));

    // Recessed metal jamb beams (solid structural frame around opening)
    const jambGeo = new THREE.BoxGeometry(0.08, 1.50, 0.24);
    for (const x of [PLUG.x0 + 0.03, PLUG.x1 - 0.03]) {
      const jm = new THREE.Mesh(jambGeo, darkMetal);
      const p = skinPt(x, PLUG.ac, -0.10);
      jm.position.copy(p);
      root.add(jm);
    }

    // 12 Schematic Stop Pads (6 forward jamb, 6 aft jamb) — crisp small warm/cold brackets
    const padGeo = new THREE.BoxGeometry(0.07, 0.065, 0.09);
    for (const x of [PLUG.x0 + 0.04, PLUG.x1 - 0.04]) {
      for (let i = 0; i < 6; i++) {
        const a = PLUG.a0 + 0.08 + (PLUG.a1 - PLUG.a0 - 0.16) * (i / 5);
        const pad = new THREE.Mesh(padGeo, darkMetal);
        pad.position.copy(skinPt(x, a, -0.05));
        root.add(pad);
        addEdges(pad, edgeHi, 25);
      }
    }

    // Faint interior Row 26A seatback silhouette visible inside the dark breach
    const seatFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.42), darkMetal);
    seatFrame.position.set(PLUG.x1 - 0.18, -0.15, 1.42);
    seatFrame.rotation.z = -0.14;
    root.add(seatFrame);
    addEdges(seatFrame, edgeLo, 25);
  }

  // 4 Crimson Bolt-Hole Markers (2 upper guide-track + 2 lower arrestor bolt positions)
  const BOLT_COORDS = [
    { id: 'UG-FWD', label: 'UPPER GUIDE FWD',  p: skinPt(PLUG.x0 + 0.11, PLUG.a1 - 0.03, 0.065) },
    { id: 'UG-AFT', label: 'UPPER GUIDE AFT',  p: skinPt(PLUG.x1 - 0.11, PLUG.a1 - 0.03, 0.065) },
    { id: 'LA-FWD', label: 'LOWER ARRESTOR FWD', p: skinPt(PLUG.x0 + 0.11, PLUG.a0 + 0.03, 0.065) },
    { id: 'LA-AFT', label: 'LOWER ARRESTOR AFT', p: skinPt(PLUG.x1 - 0.11, PLUG.a0 + 0.03, 0.065) },
  ];
  const boltMarkers = BOLT_COORDS.map(bc => {
    const mat = boltMarkerMat();
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), mat);
    plane.position.copy(bc.p);
    plane.renderOrder = 6;
    root.add(plane);

    // 3D hollow bolt boss cylinder on the frame edge
    const boss = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 18), darkMetal);
    boss.position.copy(bc.p).setZ(bc.p.z - 0.04);
    boss.rotation.x = Math.PI / 2;
    root.add(boss);

    return { ...bc, mesh: plane, mat, boss };
  });

  // ================= 7. ANIMATED 63-LB MID-CABIN DOOR PLUG + 6 MOTION-ECHO GHOSTS =================
  const plugAnchor = skinPt(PLUG.xc, PLUG.ac, 0);
  const plugGroup = new THREE.Group();
  plugGroup.position.copy(plugAnchor);
  root.add(plugGroup);

  // Build plug mesh in local coordinates centered on plugAnchor so rotations pivot cleanly
  const plugGeo = buildCurvedPlugMesh(PLUG.x0 + 0.015, PLUG.x1 - 0.015, PLUG.a0 + 0.01, PLUG.a1 - 0.01, 0.032, -0.09, 8, 12);
  plugGeo.translate(-plugAnchor.x, -plugAnchor.y, -plugAnchor.z);
  const plugMesh = new THREE.Mesh(plugGeo, warmPlugMat);
  plugGroup.add(plugMesh);
  addEdges(plugMesh, edgeWarm, 22);

  // Row 26A passenger window right inside the door plug!
  {
    const a0 = 0.11, a1 = 0.245, hw = 0.145;
    const p0 = skinPt(PLUG.xc - hw, a0, 0.042).sub(plugAnchor);
    const p1 = skinPt(PLUG.xc + hw, a0, 0.042).sub(plugAnchor);
    const p2 = skinPt(PLUG.xc + hw, a1, 0.042).sub(plugAnchor);
    const p3 = skinPt(PLUG.xc - hw, a1, 0.042).sub(plugAnchor);
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.Float32BufferAttribute([
      p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z,
      p0.x, p0.y, p0.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z,
    ], 3));
    wGeo.computeVertexNormals();
    plugGroup.add(new THREE.Mesh(wGeo, glassMat));
    plugGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([p0, p1, p1, p2, p2, p3, p3, p0]), edgeWarm));
  }

  // Interior vertical & horizontal stiffener beams on the back of the 63-lb plug
  {
    const ribPts = [];
    for (const dx of [-0.30, 0, 0.30]) {
      ribPts.push(V3(dx, -0.66, -0.10), V3(dx, 0.66, -0.10));
    }
    for (const dy of [-0.55, -0.20, 0.18, 0.55]) {
      ribPts.push(V3(-0.38, dy, -0.10), V3(0.38, dy, -0.10));
    }
    plugGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ribPts), edgeWarm));
  }

  // 6 Wireframe Motion-Echo Ghosts trailing behind the tearing door plug
  const plugGhostGeo = new THREE.EdgesGeometry(plugGeo, 18);
  const plugGhosts = [];
  for (let i = 0; i < 6; i++) {
    const gm = ghostMat(i < 2 ? [0.95, 0.77, 0.55] : [0.70, 0.86, 1.00]);
    const gl = new THREE.LineSegments(plugGhostGeo, gm);
    gl.frustumCulled = false;
    root.add(gl);
    plugGhosts.push({ mesh: gl, mat: gm });
  }

  // ================= 8. CONCENTRIC RADAR RANGE RINGS AROUND THE ROW 26 PLUG STATION =================
  // Vertical XY plane rings facing port (+Z) around the aircraft + horizontal radar ring plane below
  const ringGroup = new THREE.Group();
  ringGroup.position.copy(plugAnchor);
  root.add(ringGroup);
  const ringU = { uAlpha: { value: 0.42 }, uPingR: U.pingR, uPingA: U.pingA };
  const ringMat = new THREE.ShaderMaterial({
    uniforms: ringU,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 lp; void main() { lp = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform float uAlpha;
      uniform float uPingR;
      uniform float uPingA;
      varying vec3 lp;
      void main() {
        float r = length(lp);
        float p = uPingA * exp(-pow((r - uPingR) / 2.2, 2.0));
        gl_FragColor = vec4(vec3(0.70, 0.86, 1.0) * (uAlpha + p * 0.9), 1.0);
      }
    `,
  });
  {
    const pts = [];
    for (const rad of [2.4, 5.2, 9.0, 14.5]) {
      const segs = 96;
      for (let i = 0; i < segs; i++) {
        // Dashed subtle ticks on outer rings
        if (rad > 10 && i % 3 === 2) continue;
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        pts.push(V3(Math.cos(a0) * rad, Math.sin(a0) * rad, 0.35), V3(Math.cos(a1) * rad, Math.sin(a1) * rad, 0.35));
      }
    }
    ringGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), ringMat));
  }

  // Pose helper: applies tear progress k in [0..1] to the plug (0 = flush seated, 1 = blown outward & aft)
  function posePlug(obj, k) {
    // Realistic NTSB kinematics: first 16% translates vertically UPWARD off the 12 stop pads,
    // then swings/rips radially outward (+Z) and slightly up/aft into crisp silhouette!
    const up = Math.min(1, k / 0.16);
    const out = Math.max(0, (k - 0.10) / 0.90);
    const oe = 1 - Math.pow(1 - out, 2.0);
    const dy = 0.26 * up + 1.35 * Math.pow(out, 1.25);
    const dz = 4.2 * oe;
    const dx = 2.35 * Math.pow(out, 1.6);
    obj.position.set(plugAnchor.x + dx, plugAnchor.y + dy, plugAnchor.z + dz);
    obj.rotation.set(-0.24 * oe, 0.56 * oe, -0.28 * out);
  }

  function update({
    pitchDeg = 9.5,
    rollDeg = 0,
    tearK = 0,
    plugVisible = true,
    ghostTrail = 0,
    boltAlphas = [1, 1, 1, 1],
    boltScale = 1.0,
    ringAlpha = 0.30,
    t = 0,
    camera = null,
  }) {
    root.rotation.set(rollDeg * Math.PI / 180, 0, -pitchDeg * Math.PI / 180);
    plugGroup.visible = plugVisible;
    posePlug(plugGroup, tearK);

    // Update motion-echo ghosts along trailing k values
    for (let i = 0; i < plugGhosts.length; i++) {
      const lagK = Math.max(0, tearK - (i + 1) * 0.068);
      const show = ghostTrail > 0.01 && tearK > 0.05 && lagK < tearK - 0.01;
      plugGhosts[i].mesh.visible = show;
      if (show) {
        posePlug(plugGhosts[i].mesh, lagK);
        plugGhosts[i].mat.uniforms.gA.value = ghostTrail * 0.42 * Math.pow(0.76, i);
      }
    }

    // Update crimson bolt-hole markers (billboarded toward camera so rings always read crisp!)
    root.updateMatrixWorld(true);
    for (let i = 0; i < boltMarkers.length; i++) {
      const bm = boltMarkers[i];
      const a = boltAlphas[i] ?? 0;
      bm.mesh.visible = a > 0.01;
      if (bm.mesh.visible) {
        const pulse = 0.72 + 0.38 * Math.sin(t * 10.5 + i * 1.15);
        bm.mat.uniforms.uAlpha.value = a;
        bm.mat.uniforms.uPulse.value = pulse;
        bm.mesh.scale.setScalar(boltScale * (0.94 + 0.12 * pulse));
        if (camera) bm.mesh.quaternion.copy(root.quaternion).invert().multiply(camera.quaternion);
      }
    }

    ringU.uAlpha.value = ringAlpha;
    const breachWorld = plugAnchor.clone().applyMatrix4(root.matrixWorld);
    const plugWorld = plugGroup.position.clone().applyMatrix4(root.matrixWorld);
    const boltWorld = boltMarkers.map(b => b.p.clone().applyMatrix4(root.matrixWorld));
    return { breachWorld, plugWorld, boltWorld };
  }

  return { root, plugGroup, boltMarkers, plugAnchor, update };
}
