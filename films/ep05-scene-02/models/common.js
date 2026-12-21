// Shared geometry helpers & Line-Art Cutaway shaders (styles/hardcore-info/STYLE.md).
// Three ink tiers (silhouette, occlusion, crease) + 4th diagrammatic tier (alpha = 0.5, near-paper fill).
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

// ---------- Line-Art Cutaway Shader ----------
const VS = `
#include <clipping_planes_pars_vertex>
attribute float aS;
attribute float aR;
attribute float aFace;
varying vec3 vN;
varying vec3 vWN;
varying float vVZ;
varying vec3 vWP;
varying float vS;
varying float vR;
varying float vFace;
void main(){
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vWN = normalize(mat3(modelMatrix) * normal);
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
uniform float uTrace;
uniform float uCrack;
varying vec3 vN;
varying vec3 vWN;
varying float vVZ;
varying vec3 vWP;
varying float vS;
varying float vR;
varying float vFace;

float hatch(float period){
  float h = mod(gl_FragCoord.x + gl_FragCoord.y, period);
  return smoothstep(0.55, 1.45, h) * (1.0 - smoothstep(2.35, 3.25, h));
}

void main(){
  #include <clipping_planes_fragment>

  // Discard unlit crack/seam ribbons cleanly in BOTH passes (no ghost outlines!)
  if(uKind > 8.5 && vS > uCrack){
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

  // Kind 3: animated accent path along aS in [0, uPath) (strictly off when uPath <= 0.001!)
  if(uKind > 2.5 && uKind < 3.5){
    if(uPath > 0.001 && vS < uPath){
      float head = smoothstep(0.07, 0.0, uPath - vS) * step(uPath, 0.995);
      col = mix(uColor, vec3(1.0, 0.72, 0.55), head * 0.55);
      lit = true;
    } else {
      col = uColor0;
    }
  }

  // Kind 8: solid always-on accent (used strictly for unmodeled failure paths)
  if(uKind > 7.5 && uKind < 8.5){
    col = acc;
    lit = true;
  }

  // Kind 9: crack/flaw ribbon
  if(uKind > 8.5){
    float head = smoothstep(0.09, 0.0, uCrack - vS) * step(uCrack, 0.99);
    col = mix(acc, vec3(1.0, 0.72, 0.55), head * 0.60);
    lit = true;
  }

  // Optional ring trace sweep (aR = 1 + param)
  if(vR > 0.5 && uTrace > -0.5){
    float d = abs((vR - 1.0) - uTrace);
    float k = smoothstep(0.08, 0.015, d);
    if(k > 0.0){
      col = mix(col, acc, k);
      lit = lit || k > 0.5;
    }
  }

  // 45° screen-space cross-section hatching on explicit cut faces (vFace == 1) or clipped back faces
  bool isCut = (vFace > 0.5 && vFace < 1.5) || (!gl_FrontFacing);
  if(isCut && uKind < 8.5 && abs(uKind - 5.0) > 0.5){
    vec3 c;
    if(lit){
      c = col;
    } else if(uKind > 6.5 && uKind < 7.5){
      c = mix(vec3(0.84), vec3(0.40), hatch(6.5));   // composite / dense ply tight hatch
    } else if(uKind > 3.5 && uKind < 4.5){
      c = mix(vec3(0.90), vec3(0.56), hatch(6.0));   // secondary insulator/laminate lighter hatch
    } else {
      c = mix(vec3(0.92), vec3(0.36), hatch(9.5));   // primary metal/concrete hatch
    }
    gl_FragColor = vec4(c, 1.0);
    return;
  }

  vec3 n = normalize(vWN);
  vec3 L = normalize(vec3(-0.35, 1.0, 0.55));
  float d = max(dot(n, L), 0.0);
  float tone = 0.84 + 0.16 * d + 0.03 * n.y;

  if(uKind > 0.5 && uKind < 1.5){
    float s = 0.5 + 0.5 * sin((vWP.x - vWP.y * 1.1) * 0.07);
    col *= mix(0.92, 1.0, s);
  }
  if(uKind > 3.5 && uKind < 4.5 && !lit && vFace < 0.5){
    col = mix(vec3(0.88), vec3(0.60), hatch(8.0));
    tone = 1.0;
  }
  if(lit) tone = 0.94 + 0.06 * d;

  // Kind 5: 4th diagrammatic tier (alpha = 0.5 signals lighter grey thin ink in edgeMat)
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
      uCrack: opts.crack ?? { value: 1 },
      uColor: { value: new THREE.Color(hex) },
      uColor0: { value: new THREE.Color(hex0) },
      uKind: { value: kind },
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
    mid:     makeMat(U, 0xbcbcb8),
    dark:    makeMat(U, 0x4a4a49),
    glass:   makeMat(U, 0xeef0ec, { kind: 1 }),
    plastic: makeMat(U, 0xc8c8c3, { kind: 4 }),
    diag:    makeMat(U, 0xf9f8f4, { kind: 5 }),   // 4th diagrammatic tier: PAPER MODEL assumptions
    ply:     makeMat(U, 0xe8e8e4, { kind: 7 }),   // composite tight hatch
    plyAlt:  makeMat(U, 0xd6d6d2, { kind: 7 }),   // alternating cure ply shade
    accSolid: makeMat(U, ACC_HEX, { kind: 8 }),
  };
}
