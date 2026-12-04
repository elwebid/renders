// Native 9:16 (1080x1920) sunlit desktop world: warm cream dotted paper mat on light oak desk, card & pill builders.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as K from './cards.js';

export const W = 1080, H = 1920, D = 0.03;

export function makeWorld(opt = {}) {
  const nogl = Boolean(opt.nogl);
  let renderer = null;
  let ANISO = 1;
  if (!nogl) {
    renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(W, H);
    document.body.prepend(renderer.domElement);
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.localClippingEnabled = true;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    ANISO = renderer.capabilities.getMaxAnisotropy();
  }

  const scene = new THREE.Scene();
  const HAZE = new THREE.Color(opt.haze || K.COL.paper).multiplyScalar(0.97);
  scene.background = HAZE;
  scene.fog = new THREE.FogExp2(HAZE, 0.068);
  const camera = new THREE.PerspectiveCamera(48, W / H, 0.005, 80);

  if (!nogl) {
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.24;
  }

  const hemi = new THREE.HemisphereLight(0xD8E4FA, 0xF8ECDC, 0.78);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xFFE0B5, 3.45);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00012;
  sun.shadow.normalBias = 0.0006;
  scene.add(sun, sun.target);

  const SUNDIR = new THREE.Vector3(-2.15, 0.86, -1.18).normalize();

  const tex = cv => {
    if (nogl || !cv) return null;
    const x = new THREE.CanvasTexture(cv);
    x.colorSpace = THREE.SRGBColorSpace;
    x.anisotropy = ANISO;
    return x;
  };

  if (!opt.mat) {
    const t = nogl ? null : tex(K.dotTile());
    if (t) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(60 / (8 * D), 60 / (8 * D));
    }
    const desk = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.MeshStandardMaterial({ map: t, color: nogl ? K.COL.paper : 0xffffff, roughness: 0.92 })
    );
    desk.rotation.x = -Math.PI / 2;
    desk.receiveShadow = true;
    scene.add(desk);
  } else {
    const [mw, mh] = opt.mat;
    const t = nogl ? null : tex(K.dotTile());
    if (t) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(mw / (8 * D), mh / (8 * D));
    }
    const mat = new THREE.Mesh(
      new RoundedBoxGeometry(mw, 0.003, mh, 2, 0.0014),
      [0, 1, 2, 3, 4, 5].map(i =>
        new THREE.MeshStandardMaterial(
          i === 2
            ? { map: t, color: nogl ? K.COL.paper : 0xffffff, roughness: 0.92 }
            : { color: K.COL.paper, roughness: 0.92 }
        )
      )
    );
    mat.position.y = -0.0015;
    mat.receiveShadow = true;
    mat.castShadow = true;
    scene.add(mat);

    const wt = nogl ? null : tex(woodTile());
    if (wt) {
      wt.wrapS = wt.wrapT = THREE.RepeatWrapping;
      wt.repeat.set(30 / 2.4, 30 / 2.4);
    }
    const desk = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      new THREE.MeshStandardMaterial({ map: wt, color: nogl ? '#DECBB3' : 0xffffff, roughness: 0.64 })
    );
    desk.rotation.x = -Math.PI / 2;
    desk.position.y = -0.003;
    desk.receiveShadow = true;
    scene.add(desk);
  }

  return { renderer, scene, camera, sun, hemi, SUNDIR, ANISO, tex, nogl };
}

function woodTile(px = 1024) {
  const [c, x] = K.canvas(px, px, 1);
  const plank = px / 8;
  for (let p = 0; p < 8; p++) {
    const y0 = p * plank;
    const hue = ((p * 37) % 7) / 7;
    x.fillStyle = `rgb(${230 - hue * 9},${211 - hue * 8},${186 - hue * 7})`;
    x.fillRect(0, y0, px, plank);
    for (let g = 0; g < 36; g++) {
      const yy = y0 + (g + 0.5) * plank / 36;
      const a = 0.024 + (((g * 13 + p * 7) % 9) / 9) * 0.045;
      const ph = (g * 1.7 + p) % 6.28;
      const amp = 1.6 + (g % 4);
      x.strokeStyle = `rgba(126,90,56,${a})`;
      x.lineWidth = 1 + (g % 3) * 0.5;
      x.beginPath();
      for (let i = 0; i <= px; i += 32) {
        x.lineTo(i, yy + Math.sin((i / px) * 6.28 * (1 + (p % 3)) + ph) * amp + Math.sin(i / 97 + g) * 0.7);
      }
      x.stroke();
    }
    x.fillStyle = 'rgba(95,68,42,.14)';
    x.fillRect(0, y0, px, 2);
  }
  K.grain(x, px, px, 5, 16000, 'rgba(85,58,32,.035)', 'rgba(255,250,240,.11)');
  return c;
}

export function card(world, cv, w, h, thick = 0.006, backCv = null) {
  const g = new THREE.Group();
  const tex = world.tex(cv);
  const slab = new THREE.Mesh(
    new RoundedBoxGeometry(w, thick, h, 2, thick * 0.42),
    new THREE.MeshStandardMaterial({ color: K.COL.card, roughness: 0.78 })
  );
  slab.position.y = thick / 2;
  slab.castShadow = true;
  slab.receiveShadow = true;
  g.add(slab);

  const top = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: tex, color: tex ? 0xffffff : K.COL.card, roughness: 0.84, transparent: true })
  );
  top.rotation.x = -Math.PI / 2;
  top.position.y = thick + 0.00025;
  top.receiveShadow = true;
  g.add(top);

  let backTex = null;
  if (backCv) {
    backTex = world.tex(backCv);
    const bot = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: backTex, color: backTex ? 0xffffff : K.COL.slateCard, roughness: 0.78, transparent: true })
    );
    bot.rotation.x = Math.PI / 2;
    bot.position.y = -0.00025;
    bot.receiveShadow = true;
    g.add(bot);
  }

  g.userData = {
    tex,
    backTex,
    slab,
    top: thick,
    redraw: () => {
      if (tex) tex.needsUpdate = true;
    },
    redrawBack: () => {
      if (backTex) backTex.needsUpdate = true;
    },
  };
  return g;
}

export const rbox = (w, h, d, r = 0.003) => new RoundedBoxGeometry(w, h, d, 2, r);

// Camera-facing rounded badge pill (castShadow disabled per STYLE.md pitfall so floating labels never grey out card print)
export function pill(world, text, { bg = K.COL.accent, fg = '#FFFDF9', h = 0.032, size = 40, font = K.SANS, wt = 700, line = null } = {}) {
  const ph = size * 2;
  const pad = size * 0.85;
  const [, m] = K.canvas(10, 10);
  m.font = `${wt} ${size}px ${font}`;
  const tw = m.measureText(text).width;
  const pw = Math.ceil(Math.max(tw + pad * 2, ph));
  const [cv, c] = K.canvas(pw + 8, ph + 8, 3);
  if (bg) {
    c.fillStyle = bg;
    K.rr(c, 4, 4, pw, ph, ph / 2);
    c.fill();
  }
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = 5;
    K.rr(c, 6.5, 6.5, pw - 5, ph - 5, ph / 2);
    c.stroke();
  }
  K.txt(c, text, 4 + pw / 2, 4 + ph / 2 + 1, { size, wt, col: fg, align: 'center', font });
  const w = (h * (pw + 8)) / (ph + 8);
  const tex = world.tex(cv);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({
      map: tex,
      color: tex ? 0xffffff : bg,
      transparent: true,
      alphaTest: 0.3,
      side: THREE.DoubleSide,
      roughness: 0.65,
    })
  );
  mesh.castShadow = false;
  mesh.face = cam => mesh.quaternion.copy(cam.quaternion);
  world.scene.add(mesh);
  mesh.w = w;
  return mesh;
}
