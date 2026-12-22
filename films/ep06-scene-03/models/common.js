// Shared geometry helpers & Line-Art Cutaway shaders (styles/hardcore-info/STYLE.md).
// Three ink tiers (silhouette, occlusion, crease) + 4th diagrammatic tier (alpha = 0.5, near-paper fill).
// Supports canvas textures (uMap/uHasMap), animated #FF4D1A accent path with drain, 45° section hatching,
// and daylight water cutaway tint (uKind = 6).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export const ACC_HEX = 0xff4d1a;

export function ensureAttrs(g) {
  g = g.index ? g.toNonIndexed() : g;
  const n = g.attributes.position.count;
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (!g.attributes.aS) g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n), 1));
  if (!g.attributes.aR) g.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(n), 1));
  if (!g.attributes.aFace) g.setAttribute('aFace', new THREE.BufferAttribute(new Float32Array(n), 1));
  for (const k of Object.keys(g.attributes)) {
    if (!['position', 'normal', 'uv', 'aS', 'aR', 'aFace'].includes(k)) g.deleteAttribute(k);
  }
  return g;
}

export function addGroup(group, geos, mat) {
  if (!geos || !geos.length) return null;
  const gs = geos.map(ensureAttrs);
  const g = mergeGeometries(gs, false);
  const mesh = new THREE.Mesh(g, mat);
  group.add(mesh);
  return mesh;
}

export function rrPath(P, w, h, r, cx = 0, cy = 0) {
  const x = cx - w / 2, y = cy - h / 2;
  r = Math.min(r, w / 2, h / 2);
  P.moveTo(x + r, y);
  P.lineTo(x + w - r, y);
  P.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  P.lineTo(x + w, y + h - r);
  P.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  P.lineTo(x + r, y + h);
  P.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  P.lineTo(x, y + r);
  P.absarc(x + r, y + r, r, Math.PI, 1.5 * Math.PI);
  return P;
}

export const rr = (w, h, r, cx = 0, cy = 0) => rrPath(new THREE.Shape(), w, h, r, cx, cy);
export const rrHole = (w, h, r, cx = 0, cy = 0) => rrPath(new THREE.Path(), w, h, r, cx, cy);

export function slab(shape, depth, y0 = 0, seg = 16) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: seg });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  return g;
}

export const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
export const boxC = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
export const cyl = (r, h, x = 0, y = 0, z = 0, s = 18) => new THREE.CylinderGeometry(r, r, h, s).translate(x, y + h / 2, z);
export const cylT = (r0, r1, h, x = 0, y = 0, z = 0, s = 18) => new THREE.CylinderGeometry(r1, r0, h, s).translate(x, y + h / 2, z);
export const cylX = (r, len, x = 0, y = 0, z = 0, s = 16) => new THREE.CylinderGeometry(r, r, len, s).rotateZ(Math.PI / 2).translate(x, y, z);

export function rod(a, b, r0, r1 = r0, seg = 10) {
  const va = V3(...a), vb = V3(...b);
  const dir = vb.clone().sub(va), len = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir.normalize()));
  g.translate((va.x + vb.x) / 2, (va.y + vb.y) / 2, (va.z + vb.z) / 2);
  return g;
}

export function ring(r0, r1, h, x = 0, y = 0, z = 0, seg = 40) {
  const s = new THREE.Shape();
  s.absarc(0, 0, r1, 0, Math.PI * 2);
  const p = new THREE.Path();
  p.absarc(0, 0, r0, 0, Math.PI * 2, true);
  s.holes.push(p);
  return slab(s, h, y, seg).translate(x, 0, z);
}

export function setS(g, fn) {
  const p = g.attributes.position, a = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) a[i] = fn(p.getX(i), p.getY(i), p.getZ(i));
  g.setAttribute('aS', new THREE.BufferAttribute(a, 1));
  return g;
}

export function setR(g, fn) {
  const p = g.attributes.position, a = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) a[i] = fn(p.getX(i), p.getY(i), p.getZ(i));
  g.setAttribute('aR', new THREE.BufferAttribute(a, 1));
  return g;
}

export function setFace(g, val) {
  const n = g.attributes.position.count;
  const a = new Float32Array(n);
  a.fill(val);
  g.setAttribute('aFace', new THREE.BufferAttribute(a, 1));
  return g;
}

// Build a watertight 3D loft from a list of YZ cross-section rings positioned along X.
// Each station: { x, pts: [[y, z], ...] } — closed ring in consistent CCW order around +X.
export function loftStations(stations, capStart = true, capEnd = true) {
  const nR = stations[0].pts.length;
  const pos = [];
  const uv = [];
  const pushTri = (a, b, c, ua, ub, uc) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uv.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  };
  const xMin = stations[0].x, xMax = stations[stations.length - 1].x;
  const xSpan = Math.max(1e-5, xMax - xMin);
  for (let s = 0; s < stations.length - 1; s++) {
    const A = stations[s], B = stations[s + 1];
    const u0 = (A.x - xMin) / xSpan, u1 = (B.x - xMin) / xSpan;
    for (let i = 0; i < nR; i++) {
      const j = (i + 1) % nR;
      const v0 = i / nR, v1 = (i + 1) / nR;
      const a0 = [A.x, A.pts[i][0], A.pts[i][1]];
      const a1 = [A.x, A.pts[j][0], A.pts[j][1]];
      const b0 = [B.x, B.pts[i][0], B.pts[i][1]];
      const b1 = [B.x, B.pts[j][0], B.pts[j][1]];
      pushTri(a0, b0, b1, [u0, v0], [u1, v0], [u1, v1]);
      pushTri(a0, b1, a1, [u0, v0], [u1, v1], [u0, v1]);
    }
  }
  if (capStart) {
    const A = stations[0];
    let cy = 0, cz = 0;
    for (const [y, z] of A.pts) { cy += y; cz += z; }
    cy /= nR; cz /= nR;
    for (let i = 0; i < nR; i++) {
      const j = (i + 1) % nR;
      pushTri([A.x, cy, cz], [A.x, A.pts[j][0], A.pts[j][1]], [A.x, A.pts[i][0], A.pts[i][1]], [0.5, 0.5], [0, 1], [0, 0]);
    }
  }
  if (capEnd) {
    const B = stations[stations.length - 1];
    let cy = 0, cz = 0;
    for (const [y, z] of B.pts) { cy += y; cz += z; }
    cy /= nR; cz /= nR;
    for (let i = 0; i < nR; i++) {
      const j = (i + 1) % nR;
      pushTri([B.x, cy, cz], [B.x, B.pts[i][0], B.pts[i][1]], [B.x, B.pts[j][0], B.pts[j][1]], [0.5, 0.5], [1, 0], [1, 1]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// ---------- Line-Art Cutaway Shader ----------
const VS = `
#include <clipping_planes_pars_vertex>
attribute float aS;
attribute float aR;
attribute float aFace;
varying vec3 vN;
varying vec3 vWN;
varying vec2 vUv;
varying float vVZ;
varying vec3 vWP;
varying float vS;
varying float vR;
varying float vFace;
void main(){
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vWN = normalize(mat3(modelMatrix) * normal);
  vUv = uv;
  vVZ = -mvPosition.z;
  vWP = (modelMatrix * vec4(position, 1.0)).xyz;
  vS = aS;
  vR = aR;
  vFace = aFace;
  gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}
`;

const FS = `
#include <clipping_planes_pars_fragment>
uniform float uMode;
uniform vec3 uColor;
uniform vec3 uColor0;
uniform float uKind;
uniform float uPath;
uniform float uDrain;
uniform float uTrace;
uniform float uShadow;
uniform float uOpacity;
uniform sampler2D uMap;
uniform float uHasMap;
varying vec3 vN;
varying vec3 vWN;
varying vec2 vUv;
varying float vVZ;
varying vec3 vWP;
varying float vS;
varying float vR;
varying float vFace;

float hatch(float period, float w){
  float h = mod(gl_FragCoord.x + gl_FragCoord.y, period);
  return smoothstep(0.55, 1.45, h) * (1.0 - smoothstep(1.45 + w, 2.35 + w, h));
}

float hatchRev(float period, float w){
  float h = mod(gl_FragCoord.x - gl_FragCoord.y + 4096.0, period);
  return smoothstep(0.55, 1.45, h) * (1.0 - smoothstep(1.45 + w, 2.35 + w, h));
}

void main(){
  #include <clipping_planes_fragment>

  // Discard completely invisible elements (e.g., hidden shadow wedge)
  if(uOpacity < 0.01){
    discard;
  }

  // Normal + linear depth pass
  if(uMode > 0.5){
    vec3 n = normalize(vN);
    if(!gl_FrontFacing) n = vec3(0.0, 0.0, 1.0);
    gl_FragColor = vec4(n, vVZ);
    return;
  }

  vec3 acc = vec3(1.0, 0.302, 0.102);
  vec3 col = uColor;
  bool lit = false;

  // Kind 3: animated accent path along aS in [uDrain, uPath)
  if(uKind > 2.5 && uKind < 3.5){
    if(uPath > 0.001 && vS >= uDrain && vS < uPath){
      float head = smoothstep(0.075, 0.0, uPath - vS) * step(uPath, 0.995);
      col = mix(uColor, vec3(1.0, 0.72, 0.55), head * 0.55);
      lit = true;
    } else {
      col = uColor0;
    }
  }

  // Kind 8: solid or hatched accent (e.g., tall-mast shadow warning cone)
  if(uKind > 7.5 && uKind < 8.5){
    col = mix(vec3(0.965, 0.953, 0.933), acc, 0.22 + 0.62 * hatchRev(9.0, 2.2));
    lit = true;
  }

  // Kind 9: solid crisp accent highlight (freeboard bar / mast indicator)
  if(uKind > 8.5){
    col = acc;
    lit = true;
  }

  // Kind 6: hydraulic daylight wave cutaway water
  if(uKind > 5.5 && uKind < 6.5){
    if(vFace > 0.5 && vFace < 1.5){
      // Front vertical section slice: crisp 45° engineering hatch on cool paper-tinted water
      col = mix(vec3(0.84, 0.875, 0.895), vec3(0.32, 0.38, 0.42), hatch(11.0, 1.0));
      gl_FragColor = vec4(col, 1.0);
      return;
    } else if(vFace > 1.5){
      // Top surface of water: light crisp daylight slate-white with subtle contour lines
      float crest = clamp((vWP.y + 1.5) / 3.0, 0.0, 1.0);
      float lines = smoothstep(0.95, 0.99, abs(sin(vWP.y * 7.0)));
      col = mix(vec3(0.84, 0.875, 0.895), vec3(0.96, 0.965, 0.96), crest * 0.80);
      col = mix(col, vec3(0.45, 0.50, 0.54), lines * 0.12);
      gl_FragColor = vec4(col, 1.0);
      return;
    }
    col = vec3(0.82, 0.855, 0.88);
    gl_FragColor = vec4(col, 1.0);
    return;
  }

  // 45° screen-space cross-section hatching on explicit cut faces (vFace == 1) or clipped back faces
  // Note: vFace == 2 skips back-face hatching (used for solid top deck surfaces)
  bool isCut = (vFace > 0.5 && vFace < 1.5) || (!gl_FrontFacing && vFace < 1.5);
  if(isCut && uKind < 8.5 && abs(uKind - 5.0) > 0.5 && abs(uKind - 6.0) > 0.5){
    vec3 c;
    if(lit){
      c = col;
    } else if(uKind > 3.5 && uKind < 4.5){
      c = mix(vec3(0.90), vec3(0.54), hatch(6.5, 1.0));   // foam / fiberglass core hatch
    } else {
      c = mix(vec3(0.92), vec3(0.32), hatch(9.5, 1.2));   // primary hull/frame hatch
    }
    gl_FragColor = vec4(c, 1.0);
    return;
  }

  vec3 n = normalize(vWN);
  vec3 L = normalize(vec3(-0.35, 1.0, 0.55));
  float d = max(dot(n, L), 0.0);
  float tone = 0.84 + 0.16 * d + 0.03 * n.y;

  // Kind 1: subtle architectural glass sheen bands (no reflections)
  if(uKind > 0.5 && uKind < 1.5){
    float s = 0.5 + 0.5 * sin((vWP.x * 0.38 - vWP.y * 0.72));
    col *= mix(0.91, 1.0, s);
  }
  if(uKind > 3.5 && uKind < 4.5 && !lit && vFace < 0.5){
    col = mix(vec3(0.88), vec3(0.58), hatch(8.0, 1.0));
    tone = 1.0;
  }
  if(uHasMap > 0.5){
    vec4 m = texture2D(uMap, vUv);
    col = mix(col, m.rgb, m.a);
    tone = 0.96 + 0.04 * d;
  }
  if(lit) tone = 0.94 + 0.06 * d;

  // Kind 5: 4th diagrammatic tier (alpha = 0.5 flags thinner lighter grey ink in edgeMat)
  float alpha = 1.0;
  if(uKind > 4.5 && uKind < 5.5){
    tone = 0.97 + 0.03 * d;
    alpha = 0.5;
  }
  gl_FragColor = vec4(col * min(tone, 1.0), alpha);
}
`;

export function makeMat(U, hex, opts = {}) {
  const kind = opts.kind ?? 0;
  const hex0 = opts.hex0 ?? hex;
  return new THREE.ShaderMaterial({
    uniforms: {
      uMode: U.uMode,
      uTrace: U.uTrace,
      uPath: opts.path ?? { value: 0 },
      uDrain: opts.drain ?? { value: 0 },
      uShadow: opts.shadow ?? { value: 0 },
      uOpacity: opts.opacity ?? { value: 1 },
      uColor: { value: new THREE.Color(hex) },
      uColor0: { value: new THREE.Color(hex0) },
      uKind: { value: kind },
      uMap: { value: opts.map ?? null },
      uHasMap: { value: opts.map ? 1 : 0 },
    },
    vertexShader: VS,
    fragmentShader: FS,
    side: THREE.DoubleSide,
    clipping: true,
  });
}

export function createBaseMats(U) {
  return {
    white:   makeMat(U, 0xfbfbf9),
    metal:   makeMat(U, 0xededea),
    metal2:  makeMat(U, 0xdcdcd8),
    mid:     makeMat(U, 0xbababa),
    hull:    makeMat(U, 0xededeb),   // light warm grey technical hull (matches drafting palette)
    hullSub: makeMat(U, 0xdad9d4),   // lower hull below waterline (slightly darker value step)
    solar:   makeMat(U, 0x323438),   // dark graphite solar panels (real dark material per STYLE.md §3)
    dark:    makeMat(U, 0x3e3f42),   // batteries, windows, motor core
    glass:   makeMat(U, 0xdfe3e5, { kind: 1 }),
    plastic: makeMat(U, 0xc8c8c3, { kind: 4 }),
    diag:    makeMat(U, 0xf9f8f4, { kind: 5 }),   // 4th diagrammatic tier: ghost tall mast
    water:   makeMat(U, 0xdce4e9, { kind: 6 }),   // daylight hydraulic wave cutaway
    accShadow: makeMat(U, ACC_HEX, { kind: 8 }),  // hatched #FF4D1A cast shadow wedge
    accSolid:  makeMat(U, ACC_HEX, { kind: 9 }),  // solid accent indicator
  };
}
