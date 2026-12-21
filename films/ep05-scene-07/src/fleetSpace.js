// Shared procedural 3D builders for the 4 closed Season 1 investigations +
// Space #2: Four-Case Precision Radar Lineup (Shot 3)
//   Bay 1 (x = -5.4): Bayesian (56 m sloop, 72 m mast) — UK MAIB 22/2026
//   Bay 2 (x = -1.8): MV Dali (300 m containership) — NTSB MIR-25-40
//   Bay 3 (x = +1.8): Flight 1282 (Boeing 737-9 MAX, Row 26 door plug) — NTSB AIR-25-04
//   Bay 4 (x = +5.4): OceanGate Titan (6.7 m submersible) — NTSB MIR-25-36
import * as THREE from 'three';
import { makeUniforms, sonarSurfMat, sonarLineMat, ghostMat, crackGlowMat, addEdges } from './shaders.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, k) => a + (b - a) * k;

export const BAY_XS = [-5.4, -1.8, 1.8, 5.4];

// ================= 1. BAYESIAN (56 m Sloop, 72 m Bare Mast) =================
export function buildBayesian(surfMat, lineMat) {
  const root = new THREE.Group();
  const hullSurf = surfMat({ base: 0.068, gain: 1.0, strictScan: false });
  const sparSurf = surfMat({ base: 0.098, gain: 1.25, strictScan: false });

  const stations = [
    [-28.0, 4.15, 3.35, 3.60, 0.35, -0.55],
    [-24.0, 4.85, 3.40, 4.35, 0.20, -1.65],
    [-18.0, 5.45, 3.48, 4.95, 0.10, -2.75],
    [-10.0, 5.75, 3.58, 5.30, 0.05, -3.55],
    [ -2.0, 5.72, 3.70, 5.25, 0.05, -3.85],
    [  6.0, 5.35, 3.88, 4.75, 0.12, -3.70],
    [ 14.0, 4.35, 4.12, 3.55, 0.25, -3.20],
    [ 21.0, 2.75, 4.45, 1.90, 0.45, -2.40],
    [ 25.5, 1.25, 4.72, 0.65, 0.68, -1.25],
    [ 28.0, 0.08, 4.95, 0.05, 0.85,  0.10],
  ];
  const sampleSection = st => {
    const [z, hb, dy, cb, cy, ky] = st;
    const side = [
      [-hb, dy], [-hb * 0.99, dy - (dy - cy) * 0.35], [-hb * 0.96, dy - (dy - cy) * 0.68],
      [-cb, cy], [-cb * 0.80, cy - (cy - ky) * 0.45], [-cb * 0.42, ky + (cy - ky) * 0.18], [-cb * 0.14, ky + (cy - ky) * 0.03],
    ];
    const pts = side.map(([x, y]) => [x, y, z]);
    pts.push([0, ky, z]);
    for (let i = side.length - 1; i >= 0; i--) pts.push([-side[i][0], side[i][1], z]);
    return pts;
  };
  const pos = [], idx = [], profilePts = 15, nS = stations.length;
  for (const st of stations) for (const p of sampleSection(st)) pos.push(p[0], p[1], p[2]);
  for (let s = 0; s < nS - 1; s++) {
    for (let j = 0; j < profilePts - 1; j++) {
      const a = s * profilePts + j, b = (s + 1) * profilePts + j, c = b + 1, d = a + 1;
      idx.push(a, b, d, b, c, d);
    }
  }
  const db = pos.length / 3;
  for (const st of stations) pos.push(-st[1], st[2], st[0], 0, st[2] + 0.18, st[0], st[1], st[2], st[0]);
  for (let s = 0; s < nS - 1; s++) {
    const i0 = db + s * 3, i1 = db + (s + 1) * 3;
    idx.push(i0, i0 + 1, i1, i0 + 1, i1 + 1, i1, i0 + 1, i0 + 2, i1 + 1, i0 + 2, i1 + 2, i1 + 1);
  }
  const hGeo = new THREE.BufferGeometry();
  hGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  hGeo.setIndex(idx);
  hGeo.computeVertexNormals();
  const hullMesh = new THREE.Mesh(hGeo, hullSurf);
  root.add(hullMesh);
  addEdges(hullMesh, lineMat(0.95), 24);

  const keel = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.8, 8.2), hullSurf);
  keel.position.set(0, -5.2, -1.5);
  root.add(keel); addEdges(keel, lineMat(0.85), 24);
  const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.52, 9.2, 12), hullSurf);
  bulb.rotation.x = Math.PI / 2; bulb.position.set(0, -7.2, -1.4);
  root.add(bulb); addEdges(bulb, lineMat(0.85), 24);

  const deckhouse = new THREE.Mesh(new THREE.BoxGeometry(7.6, 2.55, 22.5), hullSurf);
  deckhouse.position.set(0, 4.90, -5.0);
  root.add(deckhouse); addEdges(deckhouse, lineMat(1.15), 24);
  const flyDeck = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.55, 15.5), hullSurf);
  flyDeck.position.set(0, 6.40, -6.5);
  root.add(flyDeck); addEdges(flyDeck, lineMat(1.1), 24);

  const MAST_Z = 5.0, MAST_BASE_Y = 3.85, MAST_H = 71.5, MAST_TOP_Y = MAST_BASE_Y + MAST_H;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.62, MAST_H, 12, 1), sparSurf);
  mast.position.set(0, MAST_BASE_Y + MAST_H / 2, MAST_Z);
  root.add(mast); addEdges(mast, lineMat(1.3), 20);

  const boom = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.90, 23.5), sparSurf);
  boom.position.set(0, 8.5, MAST_Z - 11.75 - 0.3);
  root.add(boom); addEdges(boom, lineMat(1.2), 24);

  const rig = [];
  const push = (a, b) => rig.push(a, b);
  const spreaders = [{ y: 18, s: 5.5 }, { y: 30, s: 4.8 }, { y: 42.5, s: 4.0 }, { y: 54.5, s: 3.1 }, { y: 65.5, s: 2.1 }];
  let pP = V3(5.35, 3.82, MAST_Z - 1.5), pS = V3(-5.35, 3.82, MAST_Z - 1.5);
  for (const sp of spreaders) {
    const c = V3(0, sp.y, MAST_Z), tP = V3(sp.s, sp.y + 0.35, MAST_Z - 0.9), tS = V3(-sp.s, sp.y + 0.35, MAST_Z - 0.9);
    push(c, tP); push(c, tS); push(pP, tP); push(pS, tS);
    pP = tP; pS = tS;
  }
  const mTop = V3(0, MAST_TOP_Y, MAST_Z);
  push(pP, mTop); push(pS, mTop);
  push(mTop, V3(0, 4.95, 27.6));
  push(mTop, V3(3.8, 3.45, -27.5));
  push(mTop, V3(-3.8, 3.45, -27.5));
  root.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rig), lineMat(1.1)));

  return { root, faultLocal: V3(0, 22.0, MAST_Z) };
}

// ================= 2. MV DALI (300 m Containership) =================
export function buildDali(surfMat, lineMat) {
  const root = new THREE.Group();
  const hullSurf = surfMat({ base: 0.068, gain: 1.0, strictScan: false });
  const boxSurf = surfMat({ base: 0.052, gain: 0.88, strictScan: false });
  const towerSurf = surfMat({ base: 0.098, gain: 1.25, strictScan: false });

  const stations = [
    [-150, 17.0, 17.5,  8.0,  2.0], [-132, 22.0, 17.5, 16.0, 0.5], [-100, 24.0, 17.5, 22.5, 0.0],
    [   0, 24.0, 17.5, 23.0,  0.0], [  85, 23.5, 17.5, 21.5, 0.0], [ 115, 18.5, 18.5, 13.5, 0.5],
    [ 136,  9.0, 20.5,  4.8,  1.0], [ 150,  0.8, 22.5,  1.2, 1.5],
  ];
  const pos = [], idx = [];
  for (const [x, hb, dy, cb, ky] of stations) pos.push(x, dy, -hb, x, 2.0, -cb, x, ky, 0, x, 2.0, cb, x, dy, hb);
  const nS = stations.length;
  for (let s = 0; s < nS - 1; s++) for (let j = 0; j < 4; j++) {
    const a = s * 5 + j, b = (s + 1) * 5 + j, c = b + 1, d = a + 1;
    idx.push(a, b, d, b, c, d);
  }
  const db = pos.length / 3;
  for (const [x, hb, dy] of stations) pos.push(x, dy, -hb, x, dy, hb);
  for (let s = 0; s < nS - 1; s++) {
    const a = db + s * 2, b = db + (s + 1) * 2;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const hullGeo = new THREE.BufferGeometry();
  hullGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  hullGeo.setIndex(idx);
  hullGeo.computeVertexNormals();
  const hullMesh = new THREE.Mesh(hullGeo, hullSurf);
  root.add(hullMesh); addEdges(hullMesh, lineMat(1.15), 18);

  const bays = [
    [-136, 20, 14, 38], [-110, 22, 16, 40],
    [ -36, 28, 20, 42], [  -4, 28, 22, 42], [  28, 28, 22, 42],
    [  60, 28, 20, 42], [  92, 26, 17, 38], [ 118, 18, 12, 28],
  ];
  for (const [bx, bw, bh, bd] of bays) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), boxSurf);
    m.position.set(bx, 17.5 + bh / 2, 0);
    root.add(m); addEdges(m, lineMat(0.95), 22);
  }

  const tower = new THREE.Mesh(new THREE.BoxGeometry(24, 30, 34), towerSurf);
  tower.position.set(-72, 32.5, 0);
  root.add(tower); addEdges(tower, lineMat(1.3), 22);
  const wings = new THREE.Mesh(new THREE.BoxGeometry(8, 4.2, 49), towerSurf);
  wings.position.set(-66, 46.5, 0);
  root.add(wings); addEdges(wings, lineMat(1.3), 22);
  const funnel = new THREE.Mesh(new THREE.BoxGeometry(10, 13, 8), towerSurf);
  funnel.position.set(-86, 42.0, 0);
  root.add(funnel); addEdges(funnel, lineMat(1.15), 22);
  const mastPts = [
    V3(-66, 48.6, 0), V3(-66, 62.0, 0),
    V3(-66, 56.5, -5.5), V3(-66, 56.5, 5.5),
    V3(144, 22.0, 0), V3(144, 37.0, 0),
  ];
  root.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(mastPts), lineMat(1.2)));

  return { root, faultLocal: V3(-72, 26.0, 18.0) };
}

// ================= 3. BOEING 737-9 MAX FLIGHT 1282 =================
export function buildFlight1282(surfMat, lineMat) {
  const root = new THREE.Group();
  const skinMat = surfMat({ base: 0.074, gain: 1.08, strictScan: false });
  const wingMat = surfMat({ base: 0.064, gain: 0.96, strictScan: false });
  const warmMat = surfMat({ base: 0.145, gain: 1.25, warm: 0.95, strictScan: false });

  const fuseProfile = x => {
    if (x < -15.4) {
      const u = clamp((x + 21.08) / 5.68);
      const r = Math.pow(Math.sin(u * Math.PI * 0.5), 0.66);
      return { rx: Math.max(0.05, 1.88 * r), ry: Math.max(0.05, 1.96 * r), yc: -0.44 * Math.pow(1 - u, 1.75) };
    }
    if (x <= 10.6) return { rx: 1.88, ry: 1.96, yc: 0.0 };
    const u = clamp((x - 10.6) / 10.48);
    const s = 1 - Math.pow(u, 1.52);
    return { rx: Math.max(0.14, 1.88 * s), ry: Math.max(0.18, 1.96 * s), yc: 0.72 * Math.pow(u, 1.42) };
  };

  {
    const xs = [-21.08, -19.5, -17.8, -15.4, -10.5, -5.0, 0.0, 4.54, 5.46, 10.6, 14.5, 18.0, 21.08];
    const angles = [];
    for (let i = 0; i <= 32; i++) angles.push(-Math.PI + (2 * Math.PI * i) / 32);
    const NX = xs.length, NA = angles.length;
    const pos = [], idx = [];
    for (let ix = 0; ix < NX; ix++) {
      const f = fuseProfile(xs[ix]);
      for (let ia = 0; ia < NA; ia++) {
        const a = angles[ia];
        pos.push(xs[ix], f.yc + f.ry * Math.sin(a), f.rx * Math.cos(a));
      }
    }
    for (let ix = 0; ix < NX - 1; ix++) {
      const xm = 0.5 * (xs[ix] + xs[ix + 1]);
      for (let ia = 0; ia < NA - 1; ia++) {
        const am = 0.5 * (angles[ia] + angles[ia + 1]);
        if (xm > 4.54 && xm < 5.46 && am > -0.35 && am < 0.45) continue;
        const p00 = ix * NA + ia, p10 = (ix + 1) * NA + ia, p11 = p10 + 1, p01 = p00 + 1;
        idx.push(p00, p10, p11, p00, p11, p01);
      }
    }
    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    fGeo.setIndex(idx);
    fGeo.computeVertexNormals();
    const fMesh = new THREE.Mesh(fGeo, skinMat);
    root.add(fMesh); addEdges(fMesh, lineMat(0.85), 26);

    const plug = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.42, 0.14), warmMat);
    plug.position.set(5.05, 0.25, 2.38);
    plug.rotation.y = 0.35;
    root.add(plug); addEdges(plug, lineMat(1.35, 'WARM'), 20);
  }

  const mkWing = (stations, mirror) => {
    const sgn = mirror ? -1 : 1;
    const pos = [], idx = [];
    for (let i = 0; i < stations.length; i++) {
      const st = stations[i];
      pos.push(st.xLE, st.y, st.z * sgn, st.xLE + st.chord * 0.35, st.y + st.thick, st.z * sgn,
        st.xLE + st.chord, st.y, st.z * sgn, st.xLE + st.chord * 0.35, st.y - st.thick * 0.65, st.z * sgn);
    }
    for (let s = 0; s < stations.length - 1; s++) {
      for (let j = 0; j < 4; j++) {
        const jn = (j + 1) % 4;
        const a = s * 4 + j, b = (s + 1) * 4 + j, c = (s + 1) * 4 + jn, d = s * 4 + jn;
        if (!mirror) idx.push(a, b, c, a, c, d);
        else idx.push(a, c, b, a, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, wingMat);
    root.add(m); addEdges(m, lineMat(1.0), 22);
  };
  const wingSt = [
    { z: 1.55, xLE: -5.8, chord: 7.4, y: -1.08, thick: 0.42 },
    { z: 5.50, xLE: -3.85, chord: 5.25, y: -0.72, thick: 0.30 },
    { z: 13.5, xLE: 0.05, chord: 2.55, y: 0.10, thick: 0.16 },
    { z: 17.6, xLE: 2.15, chord: 1.48, y: 0.52, thick: 0.10 },
    { z: 18.1, xLE: 3.35, chord: 0.62, y: 2.65, thick: 0.06 },
  ];
  mkWing(wingSt, false);
  mkWing(wingSt, true);

  for (const sgn of [-1, 1]) {
    const nac = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.85, 3.6, 16), wingMat);
    nac.rotation.z = Math.PI / 2;
    nac.position.set(-3.75, -1.72, 5.45 * sgn);
    root.add(nac); addEdges(nac, lineMat(1.05), 24);
  }

  {
    const fPos = [
      10.6, 1.55, 0,  20.2, 1.55, 0,  20.2, 1.55, 0.28,  10.6, 1.55, 0.28,
      19.4, 8.65, 0,  21.5, 8.65, 0,  21.5, 8.65, 0.12,  19.4, 8.65, 0.12,
    ];
    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
    fGeo.setIndex([0, 1, 5, 0, 5, 4, 2, 6, 7, 2, 7, 3, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5]);
    fGeo.computeVertexNormals();
    const fin = new THREE.Mesh(fGeo, wingMat);
    root.add(fin); addEdges(fin, lineMat(1.15), 20);

    const htSt = [
      { z: 0.55, xLE: 16.0, chord: 4.15, y: 0.82, thick: 0.20 },
      { z: 7.18, xLE: 19.85, chord: 1.38, y: 1.42, thick: 0.09 },
    ];
    mkWing(htSt, false);
    mkWing(htSt, true);
  }

  return { root, faultLocal: V3(5.0, 0.25, 1.95) };
}

// ================= 4. OCEANGATE TITAN (6.7 m Submersible) =================
export function buildMiniTitan(surfMat, lineMat) {
  const root = new THREE.Group();
  const hullCF = surfMat({ base: 0.078, gain: 1.08, filament: true, useLocalXZ: true, strictScan: false });
  const titanium = surfMat({ base: 0.102, gain: 1.15, strictScan: false });
  const darkFrame = surfMat({ base: 0.052, gain: 0.88, strictScan: false });

  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 2.54, 28), hullCF);
  cyl.rotation.z = Math.PI / 2;
  root.add(cyl); addEdges(cyl, lineMat(0.95), 24);

  for (const sgn of [-1, 1]) {
    const xr = sgn * 1.27;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.066, 10, 28), titanium);
    collar.rotation.y = Math.PI / 2; collar.position.set(xr, 0, 0);
    root.add(collar); addEdges(collar, lineMat(1.2), 24);
    const hemi = new THREE.Mesh(new THREE.SphereGeometry(0.72, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), titanium);
    hemi.rotation.z = sgn < 0 ? Math.PI / 2 : -Math.PI / 2; hemi.position.set(xr, 0, 0);
    root.add(hemi); addEdges(hemi, lineMat(0.95), 24);
  }

  const vp = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 0.16, 20), titanium);
  vp.rotation.z = Math.PI / 2; vp.position.set(-2.00, 0, 0);
  root.add(vp); addEdges(vp, lineMat(1.15), 22);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.72, 2.15, 24), darkFrame);
  tail.rotation.z = -Math.PI / 2; tail.position.set(2.35, 0.05, 0);
  root.add(tail); addEdges(tail, lineMat(0.95), 22);

  for (const sgn of [-1, 1]) {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 4.3, 8), darkFrame);
    skid.rotation.z = Math.PI / 2; skid.position.set(0.35, -1.04, 0.88 * sgn);
    root.add(skid); addEdges(skid, lineMat(0.95), 24);
    const thr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.28, 14, 1, true), titanium);
    thr.position.set(0.18, -0.16, 1.10 * sgn);
    root.add(thr); addEdges(thr, lineMat(1.15), 22);
  }

  const crackMat = crackGlowMat();
  const cMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.24, 12, 1), crackMat);
  cMesh.position.set(-0.22, 0.48, 0.56);
  cMesh.rotation.x = -0.68;
  root.add(cMesh);

  return { root, crackMat, faultLocal: V3(-0.22, 0.48, 0.56) };
}

// ================= SPACE #2: FOUR-CASE PRECISION RADAR LINEUP (Shot 3) =================
export function buildFleetSpace() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x010306);

  const u = makeUniforms();
  u.D.value.set(1.0, 0.0, 0.0).normalize();
  u.L.value.set(-0.35, 0.85, 0.40).normalize();

  const Lmid = sonarLineMat(u, 0.92, 'ECHO', true);
  const Ldim = sonarLineMat(u, 0.36, 'SONAR', true);

  // Survey deck grid & 4 calibrated radar pedestals
  {
    const gPts = [];
    for (let x = -9.6; x <= 9.6; x += 0.96) gPts.push(V3(x, 0.0, -3.6), V3(x, 0.0, 3.6));
    for (let z = -3.6; z <= 3.6; z += 0.90) gPts.push(V3(-9.6, 0.0, z), V3(9.6, 0.0, z));
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gPts), Ldim));

    for (const bx of BAY_XS) {
      const pPts = [];
      for (const rad of [0.58, 1.04, 1.48]) {
        for (let i = 0; i < 64; i++) {
          const a0 = (i / 64) * Math.PI * 2, a1 = ((i + 1) / 64) * Math.PI * 2;
          pPts.push(V3(bx + Math.cos(a0) * rad, 0.01, Math.sin(a0) * rad), V3(bx + Math.cos(a1) * rad, 0.01, Math.sin(a1) * rad));
        }
      }
      pPts.push(V3(bx - 1.56, 0.01, 0), V3(bx + 1.56, 0.01, 0), V3(bx, 0.01, -1.56), V3(bx, 0.01, 1.56));
      scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pPts), Lmid));
    }
  }

  const bayUniforms = BAY_XS.map(bx => {
    const bu = makeUniforms();
    bu.D.value.set(1.0, 0.0, 0.0).normalize();
    bu.L.value.set(-0.35, 0.85, 0.40).normalize();
    bu.pingOrigin.value.set(bx, 0.85, 0.0);
    return bu;
  });

  const baySurf = i => opts => sonarSurfMat(bayUniforms[i], opts);
  const bayLine = i => (k, col) => sonarLineMat(bayUniforms[i], k, col, true);

  const bay1 = buildBayesian(baySurf(0), bayLine(0));
  bay1.root.scale.setScalar(0.032);
  bay1.root.position.set(BAY_XS[0], 0.32, 0.0);
  bay1.root.rotation.set(0.0, 0.62, 0.0);
  scene.add(bay1.root);

  const bay2 = buildDali(baySurf(1), bayLine(1));
  bay2.root.scale.setScalar(0.0124);
  bay2.root.position.set(BAY_XS[1], 0.14, 0.0);
  bay2.root.rotation.set(0.0, 0.72, 0.0);
  scene.add(bay2.root);

  const bay3 = buildFlight1282(baySurf(2), bayLine(2));
  bay3.root.scale.setScalar(0.068);
  bay3.root.position.set(BAY_XS[2], 1.12, 0.0);
  bay3.root.rotation.set(0.32, -0.58, 0.22);
  scene.add(bay3.root);

  const bay4 = buildMiniTitan(baySurf(3), bayLine(3));
  bay4.root.scale.setScalar(0.42);
  bay4.root.position.set(BAY_XS[3], 0.88, 0.0);
  bay4.root.rotation.set(0.04, -0.48, -0.10);
  scene.add(bay4.root);

  const bays = [bay1, bay2, bay3, bay4];

  // Sweeping vertical scan plane indicator synchronized across the 4 spoken vessel names
  const sweepMat = new THREE.ShaderMaterial({
    uniforms: { alpha: { value: 0.0 } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float alpha; varying vec2 vUv;
      void main() {
        float beam = exp(-pow((vUv.x - 0.5) * 6.0, 2.0));
        float vfade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
        gl_FragColor = vec4(vec3(0.75, 0.90, 1.0) * beam * vfade * alpha, 1.0);
      }`,
  });
  const sweepPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 3.6), sweepMat);
  sweepPlane.rotation.y = Math.PI / 2;
  sweepPlane.position.y = 1.80;
  scene.add(sweepPlane);

  // Expanding pedestal pulse rings & warm fault nodes
  const ringGeos = BAY_XS.map(bx => {
    const pts = [];
    for (let k = 0; k < 48; k++) {
      const a0 = (k / 48) * Math.PI * 2, a1 = ((k + 1) / 48) * Math.PI * 2;
      pts.push(V3(Math.cos(a0), 0.02, Math.sin(a0)), V3(Math.cos(a1), 0.02, Math.sin(a1)));
    }
    const rm = ghostMat([0.70, 0.86, 1.00]);
    const rl = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), rm);
    rl.position.set(bx, 0.02, 0.0);
    rl.visible = false;
    scene.add(rl);
    return { rl, rm };
  });

  const faultNodes = bays.map(() => {
    const fm = ghostMat([0.95, 0.77, 0.55]);
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), fm);
    node.visible = false;
    scene.add(node);
    return { node, fm };
  });

  function update(t, T) {
    u.time.value = t;
    const floorSw = eo(seg(t, T.c3 - 0.15, T.c3 + 1.15));
    u.S.value = lerp(-9.5, 9.8, floorSw);
    u.BI.value = 1.0 - 0.55 * seg(t, T.c3 + 0.9, T.bay1);
    u.RL.value = 1.0;
    u.EST.value = 1.0;

    const bayTimes = [T.bay1, T.bay2, T.bay3, T.bay4];
    for (let i = 0; i < 4; i++) {
      const bu = bayUniforms[i];
      bu.time.value = t;
      const bt = bayTimes[i];
      const active = t >= bt - 0.10;
      const sw = eo(seg(t, bt - 0.10, bt + 0.58));
      // Before spoken name: calm baseline silhouette (EST=0.38, RL=0.42); on cue: bright scan ignition!
      bu.S.value = active ? lerp(BAY_XS[i] - 1.65, BAY_XS[i] + 1.95, sw) : BAY_XS[i] - 5.0;
      bu.BI.value = active ? (1.25 - 0.55 * seg(t, bt + 0.42, bt + 1.15)) : 0.0;
      bu.RL.value = active ? lerp(0.45, 1.15, seg(t, bt - 0.05, bt + 0.25)) : 0.45;
      bu.EST.value = active ? lerp(0.38, 1.05, seg(t, bt - 0.05, bt + 0.25)) : 0.38;

      const dt = t - bt;
      if (dt >= 0 && dt < 2.2) {
        const pR = 2.0 * (1 - Math.exp(-dt / 0.45));
        const pA = 1.25 * Math.exp(-dt / 0.65) * seg(dt, 0, 0.04);
        ringGeos[i].rl.visible = pA > 0.015;
        ringGeos[i].rl.scale.set(0.35 + pR, 1.0, 0.35 + pR);
        ringGeos[i].rm.uniforms.gA.value = pA * 0.80;
        bu.pingR.value = pR;
        bu.pingA.value = pA;
      } else {
        ringGeos[i].rl.visible = false;
        bu.pingA.value = 0.0;
      }
    }

    bay4.crackMat.uniforms.time.value = t;
    bay4.crackMat.uniforms.cA.value = t >= T.bay4 ? 1.15 * seg(t, T.bay4, T.bay4 + 0.25) : 0.28;

    const spK = seg(t, T.bay1 - 0.16, T.bay4 + 0.52);
    sweepPlane.visible = spK > 0 && spK < 1;
    if (sweepPlane.visible) {
      sweepPlane.position.x = lerp(-7.2, 7.2, spK);
      sweepMat.uniforms.alpha.value = Math.sin(Math.PI * spK) * 0.48;
    }

    bay3.root.rotation.y = -0.60 + 0.12 * Math.sin((t - T.c3) * 0.5);
    bay4.root.rotation.y = -0.46 + 0.14 * Math.sin((t - T.c3) * 0.55);

    scene.updateMatrixWorld(true);
    const faultWorlds = bays.map(b => b.faultLocal.clone().applyMatrix4(b.root.matrixWorld));
    for (let i = 0; i < 4; i++) {
      const fn = faultNodes[i];
      const vis = t >= bayTimes[i];
      fn.node.visible = vis;
      if (vis) {
        fn.node.position.copy(faultWorlds[i]);
        fn.node.scale.setScalar(0.92 + 0.22 * Math.sin(t * 5.2 + i));
        fn.fm.uniforms.gA.value = 0.92 * seg(t, bayTimes[i], bayTimes[i] + 0.28);
      }
    }

    return {
      bayBaseCenters: BAY_XS.map(bx => V3(bx, 0.0, 0.0)),
      bayFrontRims: BAY_XS.map(bx => V3(bx, 0.0, 1.48)),
      faultWorlds,
    };
  }

  function camAt(t, t0, t1) {
    // Move #3: Low oblique lateral tracking dolly moving L -> R across the 4 pedestals
    const k = seg(t, t0, t1);
    const ek = k * k * (3 - 2 * k);
    return {
      pos: V3(lerp(-1.15, 1.10, ek), lerp(1.98, 2.15, ek), lerp(14.1, 14.7, ek)),
      look: V3(lerp(-0.28, 0.32, ek), lerp(0.76, 0.72, ek), 0.0),
      fov: 35.0,
      shake: 0.0,
    };
  }

  return { scene, u, bayUniforms, update, camAt };
}
