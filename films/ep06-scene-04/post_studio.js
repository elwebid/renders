// Fast bright-studio WebGL2 post-processing stack matching styles/teardown/STYLE.md §2:
// 2x MSAA PBR render -> 8-tap screen-space contact AO -> physical CoC depth of field (early-out on sharp pixels)
// -> half-res high-threshold emitter bloom -> gentle studio grade & vignette -> OutputPass.
// Tuned for feet-scale studio world (near=0.35, far=320, z ~ 4..80 ft).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const cocAoShader = {
  uniforms: {
    tColor: { value: null },
    tDepth: { value: null },
    res: { value: new THREE.Vector2(1920, 1080) },
    focus: { value: 22.0 },
    aper: { value: 20.0 },
    maxCoc: { value: 6.0 },
    near: { value: 0.35 },
    far: { value: 320.0 },
    aoAmt: { value: 0.38 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `
    #include <packing>
    varying vec2 vUv;
    uniform sampler2D tColor, tDepth;
    uniform vec2 res;
    uniform float focus, aper, maxCoc, near, far, aoAmt;

    float viewZ(vec2 uv) {
      float d = texture2D(tDepth, uv).x;
      return -perspectiveDepthToViewZ(d, near, far);
    }

    void main() {
      vec3 col = texture2D(tColor, vUv).rgb;
      float d0 = texture2D(tDepth, vUv).x;
      if (d0 >= 0.99995) {
        gl_FragColor = vec4(col, 0.0);
        return;
      }
      float z = -perspectiveDepthToViewZ(d0, near, far);
      float c = clamp(aper * (1.0 / max(focus, 1.0) - 1.0 / max(z, 0.4)), -maxCoc, maxCoc);

      if (aoAmt > 0.001) {
        float occ = 0.0;
        float rad = clamp(180.0 / max(z, 5.0), 3.0, 13.0);
        float zRange = clamp(z * 0.055, 0.25, 2.4);
        for (int i = 0; i < 8; i++) {
          float ang = float(i) * 0.78539816 + 0.39;
          float rr = (mod(float(i), 2.0) < 0.5) ? rad : rad * 0.50;
          vec2 off = vec2(cos(ang), sin(ang)) * rr / res;
          float zs = viewZ(vUv + off);
          float dz = z - zs;
          if (dz > 0.025 && dz < zRange) {
            occ += smoothstep(0.025, zRange * 0.58, dz) * (1.0 - smoothstep(zRange * 0.58, zRange, dz));
          }
        }
        col *= 1.0 - aoAmt * clamp(occ * 0.23, 0.0, 0.58);
      }

      gl_FragColor = vec4(col, c);
    }
  `,
};

const dofGatherShader = {
  uniforms: {
    tIn: { value: null },
    res: { value: new THREE.Vector2(1920, 1080) },
    maxCoc: { value: 6.0 },
  },
  vertexShader: cocAoShader.vertexShader,
  fragmentShader: `
    varying vec2 vUv;
    uniform sampler2D tIn;
    uniform vec2 res;
    uniform float maxCoc;

    void main() {
      vec4 c0 = texture2D(tIn, vUv);
      float a0 = abs(c0.a);
      if (maxCoc < 0.5 || a0 < 0.45) {
        gl_FragColor = vec4(c0.rgb, 1.0);
        return;
      }
      vec3 acc = c0.rgb / (a0 * a0 + 1.0);
      float wsum = 1.0 / (a0 * a0 + 1.0);
      const int N = 20;
      float rMax = min(maxCoc, a0 * 1.35 + 1.8);
      for (int i = 0; i < N; i++) {
        float r = rMax * sqrt((float(i) + 0.5) / float(N));
        float th = float(i) * 2.39996;
        vec2 off = vec2(cos(th), sin(th)) * r / res;
        vec4 s = texture2D(tIn, vUv + off);
        float sa = abs(s.a);
        if (s.a > c0.a) sa = min(sa, max(a0, 0.0));
        float w = smoothstep(r - 1.1, r + 0.5, sa) / (sa * sa + 1.0);
        acc += s.rgb * w;
        wsum += w;
      }
      gl_FragColor = vec4(acc / wsum, 1.0);
    }
  `,
};

class StudioDofPass extends Pass {
  constructor(scene, camera, w, h, o = {}) {
    super();
    this.scene = scene;
    this.camera = camera;
    this.needsSwap = true;
    this.rt = new THREE.WebGLRenderTarget(w, h, {
      samples: o.samples ?? 2,
      type: THREE.HalfFloatType,
      depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType),
    });
    this.rtC = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
    this.coc = new FullScreenQuad(new THREE.ShaderMaterial(cocAoShader));
    this.coc.material.uniforms.res.value.set(w, h);
    this.gat = new FullScreenQuad(new THREE.ShaderMaterial(dofGatherShader));
    this.gat.material.uniforms.res.value.set(w, h);
    this.focus = 22.0;
    this.aper = 20.0;
    this.maxCoc = 6.0;
    this.aoAmt = o.aoAmt ?? 0.38;
  }

  render(renderer, writeBuffer) {
    renderer.setRenderTarget(this.rt);
    renderer.clear();
    renderer.render(this.scene, this.camera);

    const u = this.coc.material.uniforms;
    u.tColor.value = this.rt.texture;
    u.tDepth.value = this.rt.depthTexture;
    u.focus.value = this.focus;
    u.aper.value = this.aper;
    u.maxCoc.value = this.maxCoc;
    u.near.value = this.camera.near;
    u.far.value = this.camera.far;
    u.aoAmt.value = this.aoAmt;
    renderer.setRenderTarget(this.rtC);
    this.coc.render(renderer);

    const g = this.gat.material.uniforms;
    g.tIn.value = this.rtC.texture;
    g.maxCoc.value = this.maxCoc;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.gat.render(renderer);
  }
}

const vignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    amt: { value: 0.14 },
    warm: { value: 0.03 },
    contrast: { value: 0.05 },
    sat: { value: 1.04 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform float amt, warm, contrast, sat;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = vUv - 0.5;
      d.x *= 1.15;
      float v = 1.0 - amt * smoothstep(0.32, 0.90, length(d));
      c.rgb *= v;
      c.rgb *= mix(vec3(1.0), vec3(1.04, 1.01, 0.96), warm);
      float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb = mix(vec3(l), c.rgb, sat);
      c.rgb = c.rgb * (1.0 + contrast) / (1.0 + contrast * c.rgb / (c.rgb + 0.75));
      gl_FragColor = c;
    }
  `,
};

export function makeStudioPost(renderer, scene, camera, w, h, o = {}) {
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }));
  const dof = new StudioDofPass(scene, camera, w, h, o);
  const bloom = new UnrealBloomPass(new THREE.Vector2(Math.round(w / 2), Math.round(h / 2)), 0.22, 0.25, 2.05);
  const vig = new ShaderPass(vignetteShader);
  const out = new OutputPass();
  composer.addPass(dof);
  composer.addPass(bloom);
  composer.addPass(vig);
  composer.addPass(out);
  return { composer, dof, bloom, vig };
}

export function makeStudioBackdropTex() {
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 576;
  const c = cv.getContext('2d');
  const g = c.createRadialGradient(512, 240, 40, 512, 310, 680);
  g.addColorStop(0.0, '#fbfaf7');
  g.addColorStop(0.55, '#eceee9');
  g.addColorStop(1.0, '#cbd0d8');
  c.fillStyle = g;
  c.fillRect(0, 0, 1024, 576);
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.needsUpdate = true;
  return tx;
}
