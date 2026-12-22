// Bright-studio PBR schematic models for films/ep06-scene-04/ (units: feet; bow toward -X; waterline y = 0).
// Verified dimensions from NTSB MIR-26-32 Table 2 & Figs. 6–10:
//   SeaTrac SP-48: LOA 15.9 ft, beam 4.6 ft, draft 1.4 ft, freeboard ~1 ft, fwd mast ~26 in, antenna ~3.6 ft,
//     6.75 kWh LiFePO4 batteries, undamaged ESP canister, 1 x 1,000 W brushless motor + weedless propeller.
//   Prestige 450 Flybridge: LOA 45.0 ft, beam 14.0 ft, 2 x 435 hp Volvo Penta IPS 600 forward-facing
//     counter-rotating bronze propellers in steerable azimuthing pods.
// Hull lines, superstructure contours, PCB trace layouts, and pod housings are scale 3D schematic models
// (no unsourced measurements printed on screen).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- Procedural CanvasTextures ----------
function makeSolarTex() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 384;
  const c = cv.getContext('2d');
  c.fillStyle = '#182436'; c.fillRect(0, 0, 512, 384);
  const cols = 6, rows = 4, cw = 512 / cols, ch = 384 / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const g = c.createLinearGradient(i * cw, j * ch, (i + 1) * cw, (j + 1) * ch);
    g.addColorStop(0, '#16243a'); g.addColorStop(0.5, '#1f324d'); g.addColorStop(1, '#142034');
    c.fillStyle = g;
    c.fillRect(i * cw + 3, j * ch + 3, cw - 6, ch - 6);
    c.strokeStyle = 'rgba(205,222,240,0.45)'; c.lineWidth = 1;
    for (let k = 1; k <= 3; k++) {
      c.beginPath(); c.moveTo(i * cw + k * cw / 4, j * ch + 3); c.lineTo(i * cw + k * cw / 4, (j + 1) * ch - 3); c.stroke();
    }
    c.strokeStyle = 'rgba(220,235,250,0.18)';
    for (let r = 1; r <= 7; r++) {
      c.beginPath(); c.moveTo(i * cw + 3, j * ch + r * ch / 8); c.lineTo((i + 1) * cw - 3, j * ch + r * ch / 8); c.stroke();
    }
  }
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  return tx;
}

function makeSternTex() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 384;
  const c = cv.getContext('2d');
  c.fillStyle = '#f2bf18'; c.fillRect(0, 0, 1024, 384);
  c.fillStyle = '#d9a40e'; c.fillRect(0, 0, 1024, 24);
  c.fillStyle = '#181b1f';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '700 84px "Plex Sans", sans-serif';
  c.fillText('UNCREWED', 512, 128);
  c.fillText('SURFACE VESSEL', 512, 232);
  c.fillStyle = 'rgba(24,27,31,0.55)';
  c.font = '600 32px "Plex Mono", monospace';
  c.fillText('SP-48', 512, 326);
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  return tx;
}

function makeWoodTex() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
  const c = cv.getContext('2d');
  c.fillStyle = '#7e5936'; c.fillRect(0, 0, 512, 512);
  const n = 16, ph = 512 / n;
  for (let i = 0; i < n; i++) {
    const shade = ((i * 37) % 19) - 9;
    c.fillStyle = `rgb(${132 + shade}, ${93 + Math.round(shade * 0.7)}, ${56 + Math.round(shade * 0.45)})`;
    c.fillRect(0, i * ph + 3, 512, ph - 5);
    c.fillStyle = '#2a221b';
    c.fillRect(0, i * ph, 512, 3);
    c.fillStyle = 'rgba(255,235,200,0.06)';
    for (let s = 0; s < 5; s++) {
      c.fillRect((i * 83 + s * 107) % 440, i * ph + 5 + s * 4, 65, 1.5);
    }
  }
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(3, 2);
  tx.anisotropy = 4;
  return tx;
}

function makeChartTex() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 320;
  const c = cv.getContext('2d');
  // Shallow Lake Erie chart palette: no target vessel icons (empty water!)
  c.fillStyle = '#0e283c'; c.fillRect(0, 0, 512, 320);
  c.fillStyle = '#18405c';
  c.beginPath(); c.ellipse(260, 175, 210, 115, -0.15, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(130,195,230,0.35)'; c.lineWidth = 2;
  for (let r = 60; r <= 180; r += 40) {
    c.beginPath(); c.ellipse(260, 175, r * 1.2, r * 0.65, -0.15, 0, Math.PI * 2); c.stroke();
  }
  c.fillStyle = '#334d39';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(130, 0); c.lineTo(95, 95); c.lineTo(42, 165); c.lineTo(0, 215); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 1.5;
  for (let x = 64; x < 512; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 320); c.stroke(); }
  for (let y = 64; y < 320; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke(); }
  // Course line (no AIS target marker!)
  c.strokeStyle = '#ff6d3d'; c.lineWidth = 4; c.setLineDash([12, 8]);
  c.beginPath(); c.moveTo(430, 90); c.lineTo(145, 235); c.stroke(); c.setLineDash([]);
  c.fillStyle = '#e5f2fa';
  c.beginPath(); c.moveTo(270, 172); c.lineTo(298, 150); c.lineTo(290, 178); c.closePath(); c.fill();
  c.fillStyle = '#8ad4ff'; c.font = '600 22px "Plex Mono", monospace';
  c.fillText('AIS: NO DATA', 28, 294);
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  return tx;
}

// High-res procedural green/gold ENIG PCB (color, bump, roughness) per styles/teardown/STYLE.md §2
function paintPCB(kind = 'ais') {
  const W = 640, H = 480;
  const col = document.createElement('canvas'); col.width = W; col.height = H;
  const bmp = document.createElement('canvas'); bmp.width = W; bmp.height = H;
  const rgh = document.createElement('canvas'); rgh.width = W; rgh.height = H;
  const cc = col.getContext('2d'), bc = bmp.getContext('2d'), rc = rgh.getContext('2d');

  // Deep emerald solder mask base (slightly richer contrast under bright studio key)
  cc.fillStyle = '#094727'; cc.fillRect(0, 0, W, H);
  bc.fillStyle = '#404040'; bc.fillRect(0, 0, W, H);
  rc.fillStyle = '#808080'; rc.fillRect(0, 0, W, H);

  // Raised copper ground pours (slightly lighter green under mask)
  const pours = kind === 'ais'
    ? [[28, 28, 260, 190], [320, 28, 290, 180], [28, 250, 210, 200], [270, 240, 340, 210]]
    : [[26, 26, 588, 120], [26, 170, 270, 280], [320, 170, 294, 280]];
  for (const [x, y, w, h] of pours) {
    cc.fillStyle = '#187c49'; cc.fillRect(x, y, w, h);
    bc.fillStyle = '#707070'; bc.fillRect(x, y, w, h);
    rc.fillStyle = '#5a5a5a'; rc.fillRect(x, y, w, h);
  }

  // White silkscreen border
  cc.strokeStyle = 'rgba(240,242,238,0.88)'; cc.lineWidth = 4;
  cc.strokeRect(16, 16, W - 32, H - 32);

  // Copper trace buses (45-deg miters)
  const traces = kind === 'ais'
    ? [
        [[80, 120], [180, 120], [220, 160], [340, 160], [370, 190], [510, 190]],
        [[80, 142], [170, 142], [210, 182], [330, 182], [360, 212], [510, 212]],
        [[80, 164], [160, 164], [200, 204], [320, 204], [350, 234], [510, 234]],
        [[180, 340], [250, 340], [290, 300], [420, 300]],
        [[180, 365], [262, 365], [302, 325], [420, 325]],
        [[300, 80], [300, 250], [330, 280], [460, 280]],
        [[460, 110], [560, 110], [590, 140], [590, 360]],
      ]
    : [
        [[60, 90], [560, 90]], [[60, 116], [560, 116]],
        [[100, 220], [250, 220], [290, 260], [520, 260]],
        [[100, 248], [240, 248], [280, 288], [520, 288]],
        [[100, 276], [230, 276], [270, 316], [520, 316]],
        [[160, 360], [460, 360]], [[160, 388], [460, 388]],
      ];
  for (const pts of traces) {
    for (const [ctx, colStr, lw] of [[cc, '#31a867', 8], [bc, '#c4c4c4', 8], [rc, '#404040', 8]]) {
      ctx.strokeStyle = colStr; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
    }
  }

  // Gold ENIG pads + mounting holes
  const drawPad = (x, y, w, h) => {
    cc.fillStyle = '#dcb557'; cc.fillRect(x - w / 2, y - h / 2, w, h);
    bc.fillStyle = '#f0f0f0'; bc.fillRect(x - w / 2, y - h / 2, w, h);
    rc.fillStyle = '#282828'; rc.fillRect(x - w / 2, y - h / 2, w, h);
  };
  for (let i = 0; i < 8; i++) {
    drawPad(76 + i * 24, 424, 14, 24);
    drawPad(404 + i * 24, 424, 14, 24);
  }
  for (let i = 0; i < 10; i++) drawPad(585, 86 + i * 28, 22, 12);

  // Via array with drilled centers
  for (let i = 0; i < 18; i++) {
    const vx = 52 + ((i * 97) % 520), vy = 52 + ((i * 61) % 340);
    cc.fillStyle = '#dcb557'; cc.beginPath(); cc.arc(vx, vy, 7, 0, Math.PI * 2); cc.fill();
    cc.fillStyle = '#09110d'; cc.beginPath(); cc.arc(vx, vy, 3.2, 0, Math.PI * 2); cc.fill();
    bc.fillStyle = '#e5e5e5'; bc.beginPath(); bc.arc(vx, vy, 7, 0, Math.PI * 2); bc.fill();
    bc.fillStyle = '#080808'; bc.beginPath(); bc.arc(vx, vy, 3.2, 0, Math.PI * 2); bc.fill();
    rc.fillStyle = '#242424'; rc.beginPath(); rc.arc(vx, vy, 7, 0, Math.PI * 2); rc.fill();
  }
  // Corner mounting holes
  for (const [hx, hy] of [[38, 38], [W - 38, 38], [38, H - 38], [W - 38, H - 38]]) {
    cc.fillStyle = '#dcb557'; cc.beginPath(); cc.arc(hx, hy, 18, 0, Math.PI * 2); cc.fill();
    cc.fillStyle = '#15191d'; cc.beginPath(); cc.arc(hx, hy, 10, 0, Math.PI * 2); cc.fill();
  }

  // Plain technical silkscreen labels (zero trademarks)
  cc.fillStyle = 'rgba(244,246,242,0.92)';
  cc.font = '600 22px "Plex Mono", monospace';
  if (kind === 'ais') {
    cc.fillText('AIS-B TX', 48, 72);
    cc.fillText('GNSS', 345, 72);
    cc.fillText('RF 162MHz', 415, 392);
    cc.strokeRect(335, 92, 185, 130);
    cc.strokeRect(102, 232, 130, 110);
  } else {
    cc.fillText('PWR / AUTOPILOT', 44, 68);
    cc.fillText('CAN BUS', 460, 412);
    cc.fillText('MOTOR DRV', 60, 412);
  }

  const map = new THREE.CanvasTexture(col); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const bumpMap = new THREE.CanvasTexture(bmp); bumpMap.anisotropy = 4;
  const roughnessMap = new THREE.CanvasTexture(rgh); roughnessMap.anisotropy = 4;
  return new THREE.MeshPhysicalMaterial({ map, bumpMap, bumpScale: 0.015, roughnessMap, roughness: 0.55, metalness: 0.25, clearcoat: 0.45, clearcoatRoughness: 0.25 });
}

// ---------- materials ----------
const phys = (o) => new THREE.MeshPhysicalMaterial(o);
export const MAT = {
  yellow: phys({ color: '#f2bf18', roughness: 0.38, clearcoat: 0.65, clearcoatRoughness: 0.20 }),
  innerHull: phys({ color: '#e9e2cf', roughness: 0.72, clearcoat: 0.08 }),
  rib: phys({ color: '#cbc4b2', roughness: 0.78 }),
  foam: phys({ color: '#efe1bc', roughness: 0.92 }),
  wireRed: phys({ color: '#cc3322', roughness: 0.6 }),
  wireBlk: phys({ color: '#26292e', roughness: 0.65 }),
  deckWhite: phys({ color: '#ededE9', roughness: 0.48, clearcoat: 0.2 }),
  solar: phys({ map: makeSolarTex(), roughness: 0.20, metalness: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.06 }),
  frame: phys({ color: '#cfd4d9', roughness: 0.32, metalness: 0.68 }),
  mast: phys({ color: '#8f969e', roughness: 0.34, metalness: 0.80 }),
  darkGrey: phys({ color: '#3b4149', roughness: 0.48, metalness: 0.25 }),
  black: phys({ color: '#272c33', roughness: 0.52, metalness: 0.15 }),
  battery: phys({ color: '#2e353f', roughness: 0.45, clearcoat: 0.2 }),
  batteryCap: phys({ color: '#d87a24', roughness: 0.5 }),
  esp: phys({ color: '#e0e3e0', roughness: 0.35, metalness: 0.45 }),
  aisBox: phys({ color: '#2a313a', roughness: 0.42, metalness: 0.35, clearcoat: 0.35 }),
  aisLid: phys({ color: '#454e59', roughness: 0.36, metalness: 0.50 }),
  rfCan: phys({ color: '#b7bec6', roughness: 0.26, metalness: 0.90 }),
  gold: phys({ color: '#d9b154', roughness: 0.25, metalness: 0.92 }),
  aisLed: phys({ color: '#22ff66', roughness: 0.2, emissive: '#22ff66', emissiveIntensity: 0.0 }),
  aisPcb: paintPCB('ais'),
  mainPcb: paintPCB('main'),
  stern: phys({ map: makeSternTex(), roughness: 0.42, clearcoat: 0.55 }),
  lantern: phys({ color: '#f5f6f3', roughness: 0.16, clearcoat: 1.0 }),
  flag: phys({ color: '#f4c21a', roughness: 0.68, side: THREE.DoubleSide }),
  motor: phys({ color: '#5f6770', roughness: 0.36, metalness: 0.78 }),
  prop: phys({ color: '#3a4048', roughness: 0.32, metalness: 0.68, side: THREE.DoubleSide }),
  // Prestige 450 high-contrast bright studio materials
  gel: phys({ color: '#f0f0ec', roughness: 0.28, clearcoat: 0.85, clearcoatRoughness: 0.14 }),
  gelTrim: phys({ color: '#cfd4da', roughness: 0.38, clearcoat: 0.45 }),
  flySole: phys({ color: '#353c45', roughness: 0.72, metalness: 0.05 }),
  archGrey: phys({ color: '#78808b', roughness: 0.35, metalness: 0.48, clearcoat: 0.35 }),
  radomeTop: phys({ color: '#f2f3f5', roughness: 0.28, clearcoat: 0.82 }),
  radomeBand: phys({ color: '#252b33', roughness: 0.42, metalness: 0.25 }),
  antifoul: phys({ color: '#24344a', roughness: 0.56 }),
  glass: phys({ color: '#1f2b38', roughness: 0.09, metalness: 0.35, clearcoat: 1.0 }),
  teak: phys({ map: makeWoodTex(), roughness: 0.66, clearcoat: 0.08 }),
  steel: phys({ color: '#c8cdd3', roughness: 0.22, metalness: 0.94 }),
  podBody: phys({ color: '#716e69', roughness: 0.34, metalness: 0.78 }),
  podRing: phys({ color: '#4c5158', roughness: 0.38, metalness: 0.72 }),
  bronze: phys({ color: '#c98c52', roughness: 0.22, metalness: 0.94, side: THREE.DoubleSide }),
  bronzeDark: phys({ color: '#b47842', roughness: 0.25, metalness: 0.94, side: THREE.DoubleSide }),
  chart: phys({ map: makeChartTex(), roughness: 0.15, emissive: '#1e4a70', emissiveIntensity: 0.55 }),
  vhfScreen: phys({ color: '#132638', roughness: 0.12, emissive: '#38bdf8', emissiveIntensity: 0.75 }),
};

// ---------- geometry helpers ----------
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cyl = (r0, r1, h, x = 0, y = 0, z = 0, s = 24) => new THREE.CylinderGeometry(r1, r0, h, s).translate(x, y + h / 2, z);
function rod(a, b, r0, r1 = r0, seg = 14) {
  const va = V3(...a), vb = V3(...b), dir = vb.clone().sub(va), len = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir.normalize()));
  return g.translate((va.x + vb.x) / 2, (va.y + vb.y) / 2, (va.z + vb.z) / 2);
}
function mesh(geos, mat, cast = true) {
  const gs = (Array.isArray(geos) ? geos : [geos]).map(g => (g.index ? g.toNonIndexed() : g));
  gs.forEach(g => {
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  });
  const m = new THREE.Mesh(gs.length > 1 ? mergeGeometries(gs) : gs[0], mat);
  m.castShadow = cast; m.receiveShadow = true;
  return m;
}
function hullSkin(x0, x1, nx, ringAt, nr, flip = false) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= nx; i++) {
    const x = x0 + (x1 - x0) * i / nx, ring = ringAt(x, nr);
    for (let j = 0; j < ring.length; j++) {
      pos.push(x, ring[j][0], ring[j][1]);
      uv.push(i / nx, j / nr);
    }
  }
  const W = nr + 1;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nr; j++) {
    const a = i * W + j, b = a + 1, c = a + W, d = c + 1;
    if (!flip) idx.push(a, c, b, b, c, d);
    else idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function gunwaleRim(x0, x1, nx, outerRing, innerRing) {
  const pos = [], idx = [];
  for (let i = 0; i <= nx; i++) {
    const x = x0 + (x1 - x0) * i / nx;
    const ro = outerRing(x, 2), ri = innerRing(x, 2);
    // port top (j=0) and starboard top (j=last)
    pos.push(x, ro[0][0], ro[0][1], x, ri[0][0], ri[0][1], x, ro[ro.length - 1][0], ro[ro.length - 1][1], x, ri[ri.length - 1][0], ri[ri.length - 1][1]);
  }
  for (let i = 0; i < nx; i++) {
    const b = i * 4;
    // port rim (+Y normal)
    idx.push(b + 0, b + 1, b + 4, b + 1, b + 5, b + 4);
    // starboard rim (+Y normal)
    idx.push(b + 2, b + 6, b + 3, b + 3, b + 6, b + 7);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function capAt(x, ring, flip) {
  const shape = new THREE.Shape(ring.map(([y, z]) => new THREE.Vector2(z, y)));
  const g = new THREE.ShapeGeometry(shape);
  g.rotateY(flip ? Math.PI / 2 : -Math.PI / 2);
  g.translate(x, 0, 0);
  return g;
}
function deckPlate(x0, x1, y, hbf, thick = 0.08, n = 24) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; pts.push(new THREE.Vector2(x, -hbf(x))); }
  for (let i = n; i >= 0; i--) { const x = x0 + (x1 - x0) * i / n; pts.push(new THREE.Vector2(x, hbf(x))); }
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: thick, bevelEnabled: false });
  g.rotateX(Math.PI / 2);
  g.translate(0, y, 0);
  return g;
}

// ====================================================================================
// SeaTrac SP-48 (Double-walled fiberglass hull tub + real internal bay + exploding AIS PCB)
// ====================================================================================
export const USV = { LOA: 15.9, X0: -7.95, X1: 7.95, SPLIT: 0.4, DECK: 1.0 };
function usvHB(x) {
  if (x <= -7.95) return 0.06;
  if (x < -4.0) { const u = (x + 7.95) / 3.95; return 0.06 + 2.24 * Math.pow(Math.sin(u * Math.PI / 2), 0.8); }
  if (x <= 5.8) return 2.3;
  const u = (x - 5.8) / 2.15; return 2.3 - 0.14 * u * u;
}
function usvKeel(x) {
  if (x < -4.8) { const u = (x + 7.95) / 3.15; return -0.22 - 0.36 * Math.sin(u * Math.PI / 2); }
  if (x <= 4.8) return -0.58;
  return -0.58 + 0.24 * (x - 4.8) / 3.15;
}
function usvRing(x, nr, inset = 0) {
  const hb = Math.max(0.03, usvHB(x) - inset);
  const ky = usvKeel(x) + inset * 0.9;
  const yT = USV.DECK;
  const n = 3.2, r = [];
  for (let j = 0; j <= nr; j++) {
    const th = Math.PI - Math.PI * j / nr, c = Math.cos(th), s = Math.sin(th);
    r.push([yT - (yT - ky) * Math.pow(Math.abs(s), 2 / n), hb * Math.sign(c) * Math.pow(Math.abs(c), 2 / n)]);
  }
  return r;
}
const usvOuterRing = (x, nr) => usvRing(x, nr, 0);
const usvInnerRing = (x, nr) => usvRing(x, nr, 0.16);

export function buildUSV() {
  const root = new THREE.Group();
  const parts = [];
  const fractureGroups = [];
  const part = (name, half, layer) => { const g = new THREE.Group(); g.name = name; g.userData = { half, layer }; root.add(g); parts.push(g); return g; };
  const S = USV.SPLIT;

  // --- Double-walled thick fiberglass hull halves (outer yellow + inner cream liner + gunwale rim + ribs) ---
  for (const [half, x0, x1] of [['F', USV.X0, S], ['B', S, USV.X1]]) {
    const g = part('hull' + half, half, 'hull');
    const nx = Math.max(8, Math.round((x1 - x0) / 0.35));
    // Outer skin (normal out)
    g.add(mesh(hullSkin(x0, x1, nx, usvOuterRing, 28, false), MAT.yellow));
    // Inner recessed fiberglass tub liner (normal in — ZERO backface holes!)
    g.add(mesh(hullSkin(x0, x1, nx, usvInnerRing, 28, true), MAT.innerHull, false));
    // Flat gunwale rim capping wall thickness
    g.add(mesh(gunwaleRim(x0, x1, nx, usvOuterRing, usvInnerRing), MAT.deckWhite));
    // Inner flat bay floor plate (inset cleanly inside curved outer bottom chine — zero bleed-through!)
    g.add(mesh(deckPlate(x0 + (half === 'F' ? 1.85 : 0.04), x1 - (half === 'B' ? 0.40 : 0.04), -0.18, x => Math.max(0.04, usvHB(x) - 0.62), 0.05, nx), MAT.rib, false));

    // Transverse structural stiffening ribs inside the equipment bay (tapered clear of curved lower chine)
    const ribXs = half === 'F' ? [-4.6, -2.5, -0.6] : [2.2, 4.4, 6.4];
    for (const rx of ribXs) {
      const rhb = Math.max(0.18, usvHB(rx) - 0.56);
      g.add(mesh(box(0.09, 0.82, rhb * 1.92, rx, 0.44, 0), MAT.rib, false));
    }

    // Solid aft transom with crisp "UNCREWED SURFACE VESSEL" stencil texture
    if (half === 'B') {
      g.add(mesh(capAt(x1, usvOuterRing(x1, 28), false), MAT.yellow));
      const tr = new THREE.Mesh(new THREE.PlaneGeometry(4.02, 1.24), MAT.stern);
      tr.rotation.y = Math.PI / 2;
      tr.position.set(x1 + 0.015, 0.34, 0);
      g.add(tr);
    }

    // Rub rail around outer sheer
    const rail = [];
    for (let i = 0; i < nx; i++) {
      const xa = x0 + (x1 - x0) * i / nx, xb = x0 + (x1 - x0) * (i + 1) / nx;
      rail.push(rod([xa, 0.94, usvHB(xa) + 0.035], [xb, 0.94, usvHB(xb) + 0.035], 0.055));
      rail.push(rod([xa, 0.94, -usvHB(xa) - 0.035], [xb, 0.94, -usvHB(xb) - 0.035], 0.055));
    }
    g.add(mesh(rail, MAT.black));

    // Fracture bulkhead + foam core + severed wiring stubs (hidden until splitK > 0)
    const fg = new THREE.Group();
    const sx = half === 'F' ? x1 - 0.01 : x0 + 0.01;
    const sgn = half === 'F' ? 1 : -1;
    fg.add(mesh(capAt(sx, usvOuterRing(sx, 28), half !== 'F'), MAT.foam, false));
    fg.add(mesh(box(0.08, 0.72, 2.8, sx + sgn * 0.02, 0.16, 0), MAT.rib, false));
    // Severed fiberglass deck edge + red/black cables hanging out
    fg.add(mesh([
      rod([sx, 0.45, -0.7], [sx + sgn * 0.55, 0.25, -0.82], 0.035),
      rod([sx, 0.38, -0.45], [sx + sgn * 0.68, 0.10, -0.50], 0.032),
      rod([sx, 0.52,  0.65], [sx + sgn * 0.48, 0.30,  0.76], 0.035),
    ], MAT.wireRed));
    fg.add(mesh([
      rod([sx, 0.32,  0.30], [sx + sgn * 0.60, 0.04,  0.38], 0.036),
      rod([sx, 0.28, -0.22], [sx + sgn * 0.52, -0.02, -0.18], 0.032),
    ], MAT.wireBlk));
    fg.visible = false;
    g.add(fg);
    fractureGroups.push(fg);
  }

  // --- Internal bay sub-assemblies (LiFePO4 battery bank, intact ESP canister, main autopilot PCB) ---
  const batF = part('batF', 'F', 'internals');
  for (let i = 0; i < 4; i++) {
    const bx = -3.65 + i * 0.85;
    batF.add(mesh(box(0.72, 0.62, 1.55, bx, 0.02, (i % 2 ? -0.45 : 0.45)), MAT.battery));
    batF.add(mesh(box(0.18, 0.08, 0.22, bx, 0.37, (i % 2 ? -0.9 : 0.9)), MAT.batteryCap));
  }
  batF.add(mesh(box(3.3, 0.06, 0.16, -2.35, 0.36, 0), MAT.frame));

  const espB = part('espB', 'B', 'internals');
  // Cylindrical Environmental Sample Processor (MIR-26-32 Fig. 6 — survived undamaged!)
  espB.add(mesh([
    cyl(0.58, 0.58, 1.05, 1.35, -0.28, 0, 28),
    cyl(0.66, 0.66, 0.09, 1.35, 0.72, 0, 28),
    cyl(0.66, 0.66, 0.09, 1.35, -0.26, 0, 28),
  ], MAT.esp));
  espB.add(mesh([cyl(0.59, 0.59, 0.05, 1.35, 0.16, 0, 28), cyl(0.59, 0.59, 0.05, 1.35, 0.44, 0, 28)], MAT.black));

  const pcbB = part('pcbB', 'B', 'internals');
  pcbB.add(mesh(box(2.0, 0.06, 1.55, 3.6, 0.05, 0), MAT.mainPcb));
  pcbB.add(mesh([box(0.45, 0.16, 0.45, 3.1, 0.16, -0.3), box(0.32, 0.20, 0.60, 4.1, 0.18, 0.35)], MAT.darkGrey));
  pcbB.add(mesh(box(0.55, 0.14, 0.35, 3.65, 0.15, -0.45), MAT.rfCan));

  // --- Deck + 6 dark solar panels (sight layer) ---
  const panelRows = [[-4.35, -0.95], [-0.65, 2.95], [3.25, 6.7]];
  for (const [half, x0, x1] of [['F', -7.9, S], ['B', S, 7.92]]) {
    const g = part('deck' + half, half, 'deck');
    g.add(mesh(deckPlate(x0, x1, USV.DECK + 0.12, x => usvHB(x) * 0.985, 0.11), MAT.deckWhite));
    for (const [r0, r1] of panelRows) {
      const a = Math.max(r0, x0), b = Math.min(r1, x1);
      if (b - a < 0.3) continue;
      for (const [z0, z1] of [[-2.08, -0.28], [0.28, 2.08]]) {
        const w = b - a, d = z1 - z0, cx = (a + b) / 2, cz = (z0 + z1) / 2;
        g.add(mesh(box(w, 0.09, d, cx, USV.DECK + 0.16, cz), MAT.frame));
        const pg = new THREE.PlaneGeometry(w - 0.12, d - 0.12);
        pg.rotateX(-Math.PI / 2); pg.translate(cx, USV.DECK + 0.212, cz);
        g.add(mesh(pg, MAT.solar, false));
      }
    }
    // Centerline deck conduit strip
    g.add(mesh(box(x1 - x0 - 0.36, 0.07, 0.40, (x0 + x1) / 2, USV.DECK + 0.155, 0), MAT.darkGrey));
    if (half === 'F') g.add(mesh(box(0.55, 0.14, 0.22, -6.95, USV.DECK + 0.19, 0), MAT.steel));
  }

  // --- Forward 26-in mast (electronics layer) ---
  const mast = part('mast', 'F', 'mast');
  const mb = [-5.1, USV.DECK + 0.12, 0], mt = [-4.7, USV.DECK + 2.29, 0];
  mast.add(mesh([
    rod(mb, mt, 0.17, 0.125), cyl(0.32, 0.32, 0.12, -5.1, USV.DECK + 0.12, 0),
    rod([-4.76, 2.95, -1.02], [-4.76, 2.95, 1.02], 0.055),
  ], MAT.mast));
  mast.add(mesh([
    rod([-4.76, 2.80, -0.96], [-4.76, 4.62, -0.96], 0.055, 0.04),
    rod([-4.76, 2.80,  0.96], [-4.76, 4.62,  0.96], 0.055, 0.04),
    rod([-4.68, 3.85, 0], [-4.68, 5.10, 0], 0.022, 0.012, 8),
  ], MAT.black));
  mast.add(mesh([cyl(0.17, 0.17, 0.26, -4.68, 3.37, 0), cyl(0.11, 0.11, 0.28, -4.68, 3.60, 0)], MAT.lantern));
  // Small yellow visibility flag (~2.5 ft above waterline)
  const flagG = new THREE.PlaneGeometry(1.12, 0.72, 6, 3).translate(0.56, 0, 0);
  const flag = new THREE.Mesh(flagG, MAT.flag);
  flag.position.set(-4.82, 2.52, 0.02); flag.castShadow = true;
  mast.add(flag);

  // Aft GLERL mast + GPS dome
  const aftMast = part('aftMast', 'B', 'mast');
  aftMast.add(mesh([
    rod([6.15, 1.12, 0], [6.15, 4.12, 0], 0.055, 0.045),
    cyl(0.19, 0.19, 0.12, 6.15, 4.12, 0),
    cyl(0.055, 0.055, 0.65, 5.25, 1.12, 0),
  ], MAT.mast));
  aftMast.add(mesh(cyl(0.32, 0.26, 0.15, 5.25, 1.77, 0), MAT.radomeTop));
  aftMast.add(mesh(cyl(0.32, 0.32, 0.05, 5.25, 1.72, 0), MAT.radomeBand));

  // Mast base electronics enclosure (recessed pocket on top for AIS box)
  const ebox = part('ebox', 'F', 'mast');
  ebox.add(mesh(box(1.22, 0.50, 1.02, -5.72, USV.DECK + 0.39, 0), MAT.darkGrey));

  // --- Two-piece exploding Class B AIS transponder (base + painted RF/GPS PCB + separate lid + SMA + TX LED) ---
  const aisBase = part('ais', 'F', 'ais');
  aisBase.add(mesh(box(1.06, 0.22, 0.80, 0, -0.05, 0), MAT.aisBox));
  // Recessed emerald/gold RF/GPS PCB on top
  aisBase.add(mesh(box(0.96, 0.035, 0.70, 0, 0.075, 0), MAT.aisPcb, false));
  // 3D SMD modules sitting directly on the PCB
  aisBase.add(mesh(box(0.28, 0.065, 0.22, 0.18, 0.125, -0.10), MAT.rfCan)); // shielded GPS can
  aisBase.add(mesh(box(0.18, 0.04, 0.18, -0.18, 0.112, 0.08), MAT.black)); // RF transceiver QFN
  aisBase.add(mesh([cyl(0.045, 0.045, 0.12, -0.34, 0.09, -0.32), cyl(0.045, 0.045, 0.12, -0.18, 0.09, -0.32)], MAT.gold)); // SMA jacks
  aisBase.add(mesh(box(0.22, 0.06, 0.14, 0.24, 0.12, 0.20), MAT.darkGrey)); // power terminal header
  // Glowing green TX LED (bloom threshold = 2.05, driven > 3.0 while transmitting)
  const aisLed = mesh(new THREE.SphereGeometry(0.048, 16, 12).translate(-0.34, 0.12, 0.22), MAT.aisLed, false);
  aisBase.add(aisLed);
  aisBase.userData.base = V3(-5.72, USV.DECK + 0.76, 0);
  aisBase.userData.led = aisLed;

  const aisLid = part('aisLid', 'F', 'aisLid');
  aisLid.add(mesh(box(1.06, 0.08, 0.80, 0, 0.14, 0), MAT.aisLid));
  aisLid.add(mesh([box(0.88, 0.025, 0.06, 0, 0.185, -0.18), box(0.88, 0.025, 0.06, 0, 0.185, 0.0), box(0.88, 0.025, 0.06, 0, 0.185, 0.18)], MAT.darkGrey)); // cooling ribs
  aisLid.userData.base = V3(-5.72, USV.DECK + 0.76, 0);

  // --- Stern 1,000 W brushless electric motor pod + weedless prop ---
  const motor = part('motor', 'B', 'motor');
  motor.add(mesh([
    cyl(0.22, 0.26, 0.10, 6.2, -0.62, 0, 18),
    rod([6.2, -0.58, 0], [6.2, -1.06, 0], 0.095),
    rod([5.45, -1.14, 0], [6.95, -1.14, 0], 0.19, 0.19, 28),
  ], MAT.motor));
  motor.add(mesh(new THREE.SphereGeometry(0.19, 20, 14).translate(5.45, -1.14, 0), MAT.motor));
  motor.add(mesh([box(0.75, 0.04, 0.68, 6.55, -0.76, 0)], MAT.darkGrey)); // deflector fin
  const blades = [];
  for (let k = 0; k < 3; k++) {
    const b = new THREE.BoxGeometry(0.035, 0.44, 0.21).translate(0, 0.27, 0);
    b.rotateY(0.48); b.rotateX(k * 2.094); b.translate(7.10, -1.14, 0);
    blades.push(b);
  }
  motor.add(mesh([...blades, rod([6.94, -1.14, 0], [7.22, -1.14, 0], 0.08, 0.03)], MAT.prop));

  return { root, parts, fractureGroups, byName: Object.fromEntries(parts.map(p => [p.name, p])) };
}

// ====================================================================================
// Prestige 450 Flybridge (high-contrast dark flybridge sole, titanium arch, 2-tone radome, IPS 600 bronze pods)
// ====================================================================================
export const YACHT = { LOA: 45.0, BEAM: 14.0 };
function yHB(x) {
  const u = (x + 22.5) / 45;
  if (u < 0.42) return 0.28 + 6.72 * Math.pow(Math.sin(u / 0.42 * Math.PI / 2), 0.7);
  return 7.0 - 0.35 * Math.pow((u - 0.42) / 0.58, 2);
}
function ySheer(x) { const u = (x + 22.5) / 45; return 5.6 - 1.6 * u + 0.9 * Math.pow(1 - u, 4); }
function yKeel(x) { const u = (x + 22.5) / 45; return u < 0.25 ? 1.2 - 4.0 * Math.sin(u / 0.25 * Math.PI / 2) : -2.8 + 0.6 * (u - 0.25); }
function yRing(x, nr) {
  const hb = yHB(x), ky = yKeel(x), yT = ySheer(x), r = [];
  for (let j = 0; j <= nr; j++) {
    const th = Math.PI - Math.PI * j / nr, c = Math.cos(th), s = Math.sin(th);
    const zz = hb * Math.sign(c) * Math.pow(Math.abs(c), 0.75);
    const yy = yT - (yT - ky) * Math.pow(Math.abs(s), 1.6);
    r.push([yy, zz]);
  }
  return r;
}

export function buildYacht() {
  const root = new THREE.Group();
  const hull = new THREE.Group(); hull.name = 'yHull'; root.add(hull);
  hull.add(mesh(hullSkin(-22.5, 22.5, 56, yRing, 32, false), MAT.gel));
  hull.add(mesh(capAt(22.5, yRing(22.5, 32), false), MAT.gel));

  // Hull portlight windows + dark antifouling boot stripe
  const stripe = [];
  for (let i = 0; i < 30; i++) {
    const xa = -18.5 + i * 1.35, xb = xa + 1.35;
    for (const sgn of [-1, 1]) stripe.push(rod([xa, 0.35, sgn * (yHB(xa) * 0.94)], [xb, 0.35, sgn * (yHB(xb) * 0.94)], 0.16, 0.16, 6));
  }
  hull.add(mesh(stripe, MAT.antifoul));
  hull.add(mesh([box(6.5, 0.95, 13.7, -3.5, 2.55, 0), box(4.2, 0.85, 13.9, 6.2, 2.25, 0)], MAT.glass));

  // Teak main deck & swim platform
  hull.add(mesh(deckPlate(-22.2, 22.4, 4.6, x => yHB(x) * 0.95, 0.2), MAT.teak));
  // Saloon superstructure + wraparound tinted glass + white mullions
  hull.add(mesh([box(19.2, 3.6, 11.2, 4.5, 6.4, 0), box(6.2, 2.6, 9.2, -7.5, 5.9, 0)], MAT.gel));
  hull.add(mesh([box(17.8, 1.65, 11.28, 4.5, 6.85, 0), box(5.8, 1.25, 9.26, -7.4, 6.35, 0), box(0.3, 1.65, 9.5, -5.0, 6.85, 0)], MAT.glass));
  hull.add(mesh([box(0.28, 1.72, 11.34, 0.0, 6.85, 0), box(0.28, 1.72, 11.34, 7.8, 6.85, 0)], MAT.gel));

  // Flybridge deck: warm teak border + HIGH-CONTRAST dark charcoal non-skid sole!
  hull.add(mesh(box(18.6, 0.42, 12.0, 5.4, 8.38, 0), MAT.gelTrim));
  hull.add(mesh(box(17.8, 0.08, 11.2, 5.4, 8.62, 0), MAT.flySole));
  hull.add(mesh(box(16.6, 0.06, 0.55, 5.4, 8.65, -5.1), MAT.teak));
  hull.add(mesh(box(16.6, 0.06, 0.55, 5.4, 8.65,  5.1), MAT.teak));

  // Flybridge stainless railing
  const rail = [];
  for (const z of [-5.6, 5.6]) rail.push(rod([-3.4, 10.55, z], [14.2, 10.55, z], 0.08));
  rail.push(rod([-3.4, 10.55, -5.6], [-3.4, 10.55, 5.6], 0.08));
  for (let x = -3.4; x <= 14.3; x += 3.5) for (const z of [-5.6, 5.6]) rail.push(rod([x, 8.62, z], [x, 10.55, z], 0.055));
  hull.add(mesh(rail, MAT.steel));

  // Helm console binnacle (dark charcoal dashboard + stainless wheel + throttles + physical empty AIS bracket!)
  hull.add(mesh(box(3.4, 1.75, 6.4, -1.3, 9.52, 0.0), MAT.gel));
  hull.add(mesh(box(3.1, 0.24, 6.0, -1.3, 10.42, 0.0), MAT.darkGrey));
  // Stainless helm wheel & twin throttle levers
  hull.add(mesh(new THREE.TorusGeometry(0.55, 0.055, 10, 28).rotateY(Math.PI / 2).rotateZ(0.35).translate(-0.1, 10.1, -1.1), MAT.steel));
  hull.add(mesh([rod([-1.1, 10.54, 0.15], [-0.95, 11.05, 0.15], 0.04), rod([-1.1, 10.54, 0.35], [-0.95, 11.05, 0.35], 0.04)], MAT.steel));
  // Helm seat behind wheel
  hull.add(mesh([box(1.8, 0.35, 2.2, 1.7, 9.55, -1.0), box(0.35, 1.5, 2.2, 2.45, 10.35, -1.0)], MAT.gelTrim));
  hull.add(mesh(cyl(0.18, 0.18, 0.85, 1.7, 8.65, -1.0, 16), MAT.steel));
  // Physical EMPTY AIS mounting plate on starboard side of console (4 open corner standoffs)
  hull.add(mesh(box(1.02, 0.06, 0.72, -1.5, 10.56, 2.2), MAT.podRing));
  hull.add(mesh([
    cyl(0.05, 0.05, 0.12, -1.9, 10.58, 1.92), cyl(0.05, 0.05, 0.12, -1.1, 10.58, 1.92),
    cyl(0.05, 0.05, 0.12, -1.9, 10.58, 2.48), cyl(0.05, 0.05, 0.12, -1.1, 10.58, 2.48),
  ], MAT.steel));

  // --- Titanium-grey Hinged Radar Arch + Two-Tone Radome (pivots cleanly ABOVE dark flybridge sole!) ---
  const arch = new THREE.Group(); arch.name = 'arch'; root.add(arch);
  arch.position.set(9.4, 8.95, 0);
  arch.add(mesh([
    rod([0, 0, -4.6], [0.75, 3.75, -3.5], 0.25, 0.20, 18),
    rod([0, 0,  4.6], [0.75, 3.75,  3.5], 0.25, 0.20, 18),
    rod([0.75, 3.75, -3.55], [0.75, 3.75, 3.55], 0.24, 0.24, 18),
    box(1.6, 0.24, 2.4, 0.75, 3.72, 0), // radar mounting shelf
  ], MAT.archGrey));
  // Two-tone radome: dark charcoal base pedestal + equatorial contrast band + pearl-white dome cap!
  arch.add(mesh([
    cyl(0.62, 0.56, 0.34, 0.75, 3.84, 0, 32), // pedestal collar
    cyl(1.30, 1.30, 0.22, 0.75, 4.18, 0, 40), // dark contrast band
  ], MAT.radomeBand));
  arch.add(mesh([
    cyl(1.28, 1.24, 0.44, 0.75, 4.40, 0, 40),
    new THREE.SphereGeometry(1.24, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.42).scale(1, 0.22, 1).translate(0.75, 4.82, 0),
  ], MAT.radomeTop));
  // Machined stainless hinge clevis brackets & pivot pins (elevated stanchions clear folded radome above deck)
  hull.add(mesh([
    box(0.84, 0.68, 0.96, 9.4, 8.95, -4.6),
    box(0.84, 0.68, 0.96, 9.4, 8.95,  4.6),
    rod([9.4, 8.95, -5.25], [9.4, 8.95, -3.95], 0.12),
    rod([9.4, 8.95,  3.95], [9.4, 8.95,  5.25], 0.12),
  ], MAT.steel));

  // --- Helm electronics pod (explodes up cleanly from dark dashboard) ---
  const helm = new THREE.Group(); helm.name = 'helm'; root.add(helm);
  const plotter = new THREE.Group(); plotter.name = 'plotter';
  plotter.add(mesh(box(1.95, 1.25, 0.24, 0, 0, 0), MAT.black), mesh(box(1.76, 1.06, 0.03, 0, 0, 0.13), MAT.chart, false));
  const vhf = new THREE.Group(); vhf.name = 'vhf';
  vhf.add(mesh(box(1.05, 0.48, 0.68, 0, 0, 0), MAT.black), mesh(box(0.50, 0.20, 0.03, -0.18, 0.04, 0.35), MAT.vhfScreen, false));
  const rcu = new THREE.Group(); rcu.name = 'radarUnit';
  rcu.add(mesh(box(1.02, 0.46, 0.66, 0, 0, 0), MAT.darkGrey));
  rcu.add(mesh([box(0.9, 0.06, 0.70, 0, 0.25, 0), cyl(0.05, 0.05, 0.14, 0.32, 0.24, 0)], MAT.gold));
  helm.add(plotter, vhf, rcu);
  helm.userData.base = {
    plotter:   V3(-1.3, 11.2, -1.0),
    vhf:       V3(-1.5, 10.9, -3.1),
    radarUnit: V3(-1.5, 10.9,  0.65),
    slot:      V3(-1.5, 10.9,  2.20),
  };

  // --- Twin Volvo Penta IPS 600 forward-facing counter-rotating bronze pods ---
  const pods = new THREE.Group(); pods.name = 'pods'; root.add(pods);
  const podList = [];
  for (const z of [-3.4, 3.4]) {
    const p = new THREE.Group(); p.position.set(8.0, -2.1, z);
    // Hull mounting flange ring
    p.add(mesh([cyl(1.18, 1.24, 0.26, 0, -0.16, 0, 36)], MAT.podRing));
    // Hydrofoil steerable strut + torpedo drive housing + skeg
    const foil = new THREE.Shape([new THREE.Vector2(-1.08, 0), new THREE.Vector2(1.40, 0), new THREE.Vector2(1.08, -2.15), new THREE.Vector2(-0.55, -2.15)]);
    const fg = new THREE.ExtrudeGeometry(foil, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.11, bevelSize: 0.08, bevelSegments: 2 }).translate(0, 0, -0.21);
    p.add(mesh([
      fg,
      rod([-0.98, -2.35, 0], [1.75, -2.35, 0], 0.46, 0.36, 30),
      new THREE.SphereGeometry(0.46, 22, 14).translate(-0.98, -2.35, 0),
      box(1.55, 1.02, 0.16, 1.1, -3.05, 0),
    ], MAT.podBody));
    // Counter-rotating forward-facing bronze propellers (4-blade front + 5-blade rear, prominent radius)
    const propGroups = [];
    for (const [dx, nb, rad, sgn, bmat] of [[-1.58, 4, 1.15, 1, MAT.bronze], [-2.18, 5, 1.00, -1, MAT.bronzeDark]]) {
      const pg = new THREE.Group(); pg.position.set(dx, -2.35, 0);
      const bl = [];
      for (let k = 0; k < nb; k++) {
        const s = new THREE.Shape();
        s.moveTo(0, 0.14);
        s.quadraticCurveTo(0.40, rad * 0.56, 0.08, rad);
        s.quadraticCurveTo(-0.28, rad * 0.62, -0.14, 0.14);
        s.closePath();
        const g = new THREE.ShapeGeometry(s, 10);
        g.rotateY(Math.PI / 2 + sgn * 0.52);
        g.rotateX(k * Math.PI * 2 / nb);
        bl.push(g);
      }
      pg.add(mesh([...bl, rod([-0.26, 0, 0], [0.26, 0, 0], 0.19, 0.24, 22)], bmat));
      p.add(pg); propGroups.push(pg);
    }
    // Stainless nose spinner pointing toward -X (forward!)
    p.add(mesh(rod([-2.52, -2.35, 0], [-2.18, -2.35, 0], 0.06, 0.16, 16), MAT.steel));
    p.userData.props = propGroups;
    pods.add(p); podList.push(p);
  }

  return { root, hull, arch, helm, pods, podList, yHB, ySheer };
}
