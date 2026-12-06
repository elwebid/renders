// WebGL2 Phosphor Post-Pass porting styles/oscilloscope-math/demo/post.py 1:1
// Channels:
//   chA (RGB): R = TR beam (#4DFF88), G = UI graticule & text (#8DFFB0), B = HOT core (#E6FFEC)
//   chB (RGB): R = AMB CH2 (#FFB547), G = RED fault/stamp (#FF3B30), B = SCRIM darkener behind subtitles
//   chSub (RGBA): un-bloomed crisp subtitle text drawn over the scrim
const VS = `#version 300 es
in vec2 p;
out vec2 uv;
void main() {
  uv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

// Build pre-bloom source energy and base light buffer in one pass
const PRE = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 o;
uniform sampler2D chA, chB;
const vec3 P_TR  = vec3(0.30196, 1.00000, 0.53333); // #4DFF88
const vec3 P_UI  = vec3(0.55294, 1.00000, 0.69020); // #8DFFB0
const vec3 P_HOT = vec3(0.90196, 1.00000, 0.92549); // #E6FFEC
const vec3 P_AMB = vec3(1.00000, 0.70980, 0.27843); // #FFB547
const vec3 P_RED = vec3(1.00000, 0.23137, 0.18824); // #FF3B30
void main() {
  vec3 a = texture(chA, uv).rgb;
  vec3 b = texture(chB, uv).rgb;
  vec3 src = a.r * P_TR * 1.0
           + a.b * P_HOT * 1.3
           + a.g * P_UI * 0.22
           + b.r * P_AMB * 0.90
           + b.g * P_RED * 1.15;
  float scrim = clamp(b.b, 0.0, 1.0);
  src *= mix(1.0, 0.35, scrim);
  o = vec4(src, 1.0);
}`;

const DOWN = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 o;
uniform sampler2D src;
uniform vec2 px;
void main() {
  vec3 c = texture(src, uv).rgb * 0.25
    + (texture(src, uv + px * vec2( 1.0,  1.0)).rgb
     + texture(src, uv + px * vec2(-1.0,  1.0)).rgb
     + texture(src, uv + px * vec2( 1.0, -1.0)).rgb
     + texture(src, uv + px * vec2(-1.0, -1.0)).rgb) * 0.1875;
  o = vec4(c, 1.0);
}`;

const BLUR = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 o;
uniform sampler2D src;
uniform vec2 dir;
uniform float sigma;
void main() {
  // 9-tap Gaussian scaled by sigma/1.5 so weights match post.py pyramid widths
  float s = max(0.6, sigma / 1.45);
  float w0 = 0.2270270270;
  float w1 = 0.1945945946;
  float w2 = 0.1216216216;
  float w3 = 0.0540540541;
  float w4 = 0.0162162162;
  vec3 c = texture(src, uv).rgb * w0;
  c += (texture(src, uv + dir * (1.0 * s)).rgb + texture(src, uv - dir * (1.0 * s)).rgb) * w1;
  c += (texture(src, uv + dir * (2.0 * s)).rgb + texture(src, uv - dir * (2.0 * s)).rgb) * w2;
  c += (texture(src, uv + dir * (3.0 * s)).rgb + texture(src, uv - dir * (3.0 * s)).rgb) * w3;
  c += (texture(src, uv + dir * (4.0 * s)).rgb + texture(src, uv - dir * (4.0 * s)).rgb) * w4;
  o = vec4(c, 1.0);
}`;

const COMP = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 o;
uniform sampler2D chA, chB, chSub, b0, b1, b2, b3;
uniform vec2 res;
uniform float frame, powerOn, hasSubs;

const vec3 BG    = vec3(0.00392, 0.01569, 0.00784); // #010402
const vec3 AMBI  = vec3(0.04314, 0.14118, 0.07059); // #0B2412
const vec3 P_TR  = vec3(0.30196, 1.00000, 0.53333); // #4DFF88
const vec3 P_UI  = vec3(0.55294, 1.00000, 0.69020); // #8DFFB0
const vec3 P_HOT = vec3(0.90196, 1.00000, 0.92549); // #E6FFEC
const vec3 P_AMB = vec3(1.00000, 0.70980, 0.27843); // #FFB547
const vec3 P_RED = vec3(1.00000, 0.23137, 0.18824); // #FF3B30

float h2(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233)) + frame * 17.31) * 43758.5453);
}

vec3 shoulder(vec3 x) {
  float k = 0.78;
  vec3 over = max(x - k, 0.0);
  vec3 s = k + (1.0 - k) * (1.0 - exp(-over / (1.0 - k)));
  return mix(x, s, step(vec3(k), x));
}

void main() {
  // Power-on CRT ignition sweep from bright horizontal center line (never blank black frame 0)
  vec2 q = uv;
  float pw = clamp(powerOn, 0.22, 1.0);
  float sy = mix(0.24, 1.0, smoothstep(0.0, 1.0, pw));
  q = vec2(uv.x, 0.5 + (uv.y - 0.5) / sy);
  float inBounds = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);

  vec2 px = vec2(uv.x * res.x, (1.0 - uv.y) * res.y);
  float rc = length(vec2(px.x - 960.0, (px.y - 580.0) * 1.15));
  float amb = pow(clamp(1.0 - rc / 1150.0, 0.0, 1.0), 1.8);
  vec3 screenCol = BG + AMBI * amb * 0.55;

  vec3 a = texture(chA, clamp(q, 0.0, 1.0)).rgb * inBounds;
  vec3 b = texture(chB, clamp(q, 0.0, 1.0)).rgb * inBounds;

  vec3 light = a.r * P_TR
             + a.g * P_UI * 0.92
             + a.b * P_HOT
             + b.r * P_AMB
             + b.g * P_RED;

  vec3 bl = texture(b0, clamp(q, 0.0, 1.0)).rgb * 0.50
          + texture(b1, clamp(q, 0.0, 1.0)).rgb * 0.42
          + texture(b2, clamp(q, 0.0, 1.0)).rgb * 0.30
          + texture(b3, clamp(q, 0.0, 1.0)).rgb * 0.20;

  // Attenuate traces + bloom behind bottom-left subtitle scrim so words remain razor-sharp
  float scrim = clamp(b.b, 0.0, 1.0);
  vec3 outCol = screenCol + (light + bl * 0.95) * mix(1.0, 0.24, scrim);

  // Ignition core flash line during initial warm-up
  if (powerOn < 1.0) {
    float ig = (1.0 - powerOn) * exp(-abs(uv.y - 0.5) * 85.0);
    outCol += P_HOT * ig * 0.55;
  }

  // Piled-up light saturates softly toward white
  float lum = max(outCol.r, max(outCol.g, outCol.b));
  outCol += max(lum - 0.90, 0.0) * 0.30;

  float rv = length(vec2(px.x - 960.0, (px.y - 540.0) * 1.35));
  float vig = 1.0 - 0.55 * pow(clamp((rv - 620.0) / 700.0, 0.0, 1.0), 1.6);
  outCol = shoulder(outCol) * vig;

  // Crisp un-bloomed subtitles composited on glass after scrim attenuation
  if (hasSubs > 0.5) {
    vec4 sub = texture(chSub, uv);
    outCol = mix(outCol, sub.rgb, sub.a);
  }

  // Deterministic 8-bit dither preventing dark glow banding
  outCol += (h2(px) - 0.5) * (1.6 / 255.0);
  o = vec4(clamp(outCol, 0.0, 1.0), 1.0);
}`;

export function makePhosphor(outCanvas) {
  const gl = outCanvas.getContext('webgl2', {
    preserveDrawingBuffer: true,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  });
  if (!gl) throw new Error('WebGL2 context unavailable');

  const W = outCanvas.width;
  const H = outCanvas.height;

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error('Shader compile failed: ' + gl.getShaderInfoLog(sh));
    }
    return sh;
  };
  const link = fsSrc => {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, VS));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fsSrc));
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error('Program link failed: ' + gl.getProgramInfoLog(p));
    }
    return p;
  };

  const P = { pre: link(PRE), down: link(DOWN), blur: link(BLUR), comp: link(COMP) };
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const mkTex = (w, h) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const mkFbo = (w, h) => {
    const t = mkTex(w, h);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  };

  const tA = mkTex(W, H);
  const tB = mkTex(W, H);
  const tSub = mkTex(W, H);
  const pyramid = [
    { ds: 2, sigma: 1.2 },
    { ds: 4, sigma: 2.0 },
    { ds: 8, sigma: 2.6 },
    { ds: 16, sigma: 3.0 },
  ].map(({ ds, sigma }) => ({
    sigma,
    a: mkFbo(Math.ceil(W / ds), Math.ceil(H / ds)),
    b: mkFbo(Math.ceil(W / ds), Math.ceil(H / ds)),
  }));

  const U = (prog, name) => gl.getUniformLocation(prog, name);
  const bind = (unit, tex) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
  };
  const upload = (tex, canvas) => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  };
  const drawQuad = target => {
    if (target) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.f);
      gl.viewport(0, 0, target.w, target.h);
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  function render(chA, chB, chSub, { frame = 0, powerOn = 1.0, hasSubs = true } = {}) {
    upload(tA, chA);
    upload(tB, chB);
    if (hasSubs && chSub) upload(tSub, chSub);

    gl.useProgram(P.pre);
    bind(0, tA);
    bind(1, tB);
    gl.uniform1i(U(P.pre, 'chA'), 0);
    gl.uniform1i(U(P.pre, 'chB'), 1);
    drawQuad(pyramid[0].a);

    for (let i = 0; i < pyramid.length; i++) {
      const lv = pyramid[i];
      if (i > 0) {
        gl.useProgram(P.down);
        bind(0, pyramid[i - 1].a.t);
        gl.uniform1i(U(P.down, 'src'), 0);
        gl.uniform2f(U(P.down, 'px'), 1 / pyramid[i - 1].a.w, 1 / pyramid[i - 1].a.h);
        drawQuad(lv.a);
      }
      gl.useProgram(P.blur);
      gl.uniform1i(U(P.blur, 'src'), 0);
      gl.uniform1f(U(P.blur, 'sigma'), lv.sigma);
      bind(0, lv.a.t);
      gl.uniform2f(U(P.blur, 'dir'), 1 / lv.a.w, 0);
      drawQuad(lv.b);
      bind(0, lv.b.t);
      gl.uniform2f(U(P.blur, 'dir'), 0, 1 / lv.a.h);
      drawQuad(lv.a);
    }

    const p = P.comp;
    gl.useProgram(p);
    bind(0, tA);
    bind(1, tB);
    bind(2, tSub);
    for (let i = 0; i < 4; i++) bind(3 + i, pyramid[i].a.t);
    gl.uniform1i(U(p, 'chA'), 0);
    gl.uniform1i(U(p, 'chB'), 1);
    gl.uniform1i(U(p, 'chSub'), 2);
    gl.uniform1i(U(p, 'b0'), 3);
    gl.uniform1i(U(p, 'b1'), 4);
    gl.uniform1i(U(p, 'b2'), 5);
    gl.uniform1i(U(p, 'b3'), 6);
    gl.uniform2f(U(p, 'res'), W, H);
    gl.uniform1f(U(p, 'frame'), frame);
    gl.uniform1f(U(p, 'powerOn'), powerOn);
    gl.uniform1f(U(p, 'hasSubs'), hasSubs && chSub ? 1.0 : 0.0);
    drawQuad(null);
  }

  return { render };
}
