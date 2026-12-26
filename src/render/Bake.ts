import * as THREE from 'three';

/**
 * 自然物（空・土・草・アスファルト）の素材を、起動時に一度だけ GPU で焼き込む。
 * 毎フレームの描画は焼いた結果を読むだけなので、模様を細かくしても描画の重さはほとんど変わらない。画像ファイルは使わない。
 */

/** 霞んだ地平線の色（リニア）。空の焼き込みと霧の両方で使い、地面と空の境目をなじませる */
export const HAZE = new THREE.Color(0.47, 0.59, 0.73);

const NOISE_LIB = /* glsl */ `
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  // 周期 per で繰り返す値ノイズ（タイルの継ぎ目が出ない）
  float vnoise(vec2 p, float per) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    vec2 a = mod(i, per), b = mod(i + 1.0, per);
    return mix(mix(hash(a), hash(vec2(b.x, a.y)), f.x), mix(hash(vec2(a.x, b.y)), hash(b), f.x), f.y);
  }
  float fbm(vec2 p, float per, int oct) {
    float s = 0.0, a = 0.5, n = 0.0;
    for (int i = 0; i < 8; i++) {
      if (i >= oct) break;
      s += a * vnoise(p + float(i) * 17.0, per);
      n += a; a *= 0.5; p *= 2.0; per *= 2.0;
    }
    return s / n;
  }
  // 小石：x = 石の盛り上がり、y = 石ごとの乱数
  vec2 pebbles(vec2 p, float per, float keep) {
    vec2 i = floor(p), f = fract(p);
    vec2 best = vec2(0.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 c = mod(i + vec2(x, y), per);
      float r = hash(c + 3.7);
      if (r > keep) continue;
      vec2 o = vec2(x, y) + 0.2 + 0.6 * vec2(hash(c), hash(c + 9.1)) - f;
      float a = hash(c + 5.3) * 6.283;
      o = vec2(cos(a) * o.x + sin(a) * o.y, -sin(a) * o.x + cos(a) * o.y) * vec2(1.0, 1.35);
      float h = 1.0 - dot(o, o) / pow(0.2 + 0.28 * hash(c + 1.9), 2.0);
      if (h > best.x) best = vec2(h, hash(c + 7.7));
    }
    return vec2(sqrt(max(best.x, 0.0)), best.y);
  }
`;

const NOISE_FRAG = /* glsl */ `
  varying vec2 vUv;
  void main() {
    gl_FragColor = vec4(fbm(vUv * 8.0, 8.0, 6), fbm(vUv * 8.0 + 31.0, 8.0, 6), fbm(vUv * 16.0 + 57.0, 16.0, 5), fbm(vUv * 4.0 + 11.0, 4.0, 7));
  }
`;

/** 出力は rgb = sqrt(反射率)（8bit でも暗部が潰れないように）、a = 高さ */
const TILE_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform int uKind;
  vec4 dirt(vec2 uv) {
    float m = fbm(uv * 6.0, 6.0, 7), d = fbm(uv * 22.0 + 4.0, 22.0, 5), grit = vnoise(uv * 300.0, 300.0);
    vec3 c = mix(vec3(0.29, 0.20, 0.115), vec3(0.42, 0.305, 0.185), smoothstep(0.1, 0.9, m));
    c *= 0.82 + 0.36 * d;
    c *= 0.86 + 0.28 * grit;
    float h = 0.35 * m + 0.25 * d + 0.06 * grit;
    vec2 p1 = pebbles(uv * 64.0, 64.0, 0.12), p2 = pebbles(uv * 130.0, 130.0, 0.4);
    vec3 stone1 = mix(vec3(0.30, 0.26, 0.21), vec3(0.62, 0.56, 0.47), p1.y);
    vec3 stone2 = mix(vec3(0.24, 0.19, 0.14), vec3(0.66, 0.58, 0.46), p2.y);
    c = mix(c, stone2, smoothstep(0.0, 0.4, p2.x) * 0.75);
    c = mix(c, stone1, smoothstep(0.0, 0.5, p1.x) * 0.6);
    h += 0.10 * p2.x + 0.24 * p1.x;
    return vec4(c, h);
  }
  vec4 grass(vec2 uv) {
    vec3 c = vec3(0.035, 0.045, 0.015);
    float h = 0.0;
    // 向きと長さがばらばらの葉を、下から上へ重ねる
    for (int l = 0; l < 9; l++) {
      float fl = float(l), n = 26.0;
      vec2 p = uv * n + vec2(fl * 0.37, fl * 0.61), i = floor(p), f = fract(p);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 cc = mod(i + vec2(x, y), n) + fl * 41.0;
        vec2 o = f - vec2(x, y) - vec2(hash(cc), hash(cc + 2.2));
        float a = hash(cc + 4.4) * 6.283, len = 0.45 + 0.5 * hash(cc + 6.1);
        vec2 q = vec2(cos(a) * o.x + sin(a) * o.y, -sin(a) * o.x + cos(a) * o.y);
        q.y += q.x * q.x * (hash(cc + 8.0) - 0.5);
        float t = clamp(q.x / len, 0.0, 1.0);
        float w = 0.05 * (1.0 - t);
        if (q.x > 0.0 && q.x < len && abs(q.y) < w) {
          float k = hash(cc + 1.3);
          vec3 b = mix(vec3(0.085, 0.14, 0.03), vec3(0.24, 0.33, 0.085), k);
          b = mix(b, vec3(0.42, 0.37, 0.17), step(0.88, hash(cc + 3.1)));
          c = b * (0.35 + 0.13 * fl * 0.6 + 0.35 * t) * (0.8 + 0.4 * smoothstep(-w, w, q.y));
          h = (fl + t) / 10.0;
        }
      }
    }
    return vec4(c, h);
  }
  vec4 asphalt(vec2 uv) {
    float m = fbm(uv * 5.0, 5.0, 5);
    vec3 c = vec3(0.062, 0.062, 0.066) * (0.75 + 0.5 * m);
    vec2 p1 = pebbles(uv * 110.0, 110.0, 0.9), p2 = pebbles(uv * 60.0, 60.0, 0.6);
    vec3 s1 = mix(vec3(0.07), vec3(0.26, 0.25, 0.235), p1.y * p1.y);
    vec3 s2 = mix(vec3(0.08), vec3(0.30, 0.29, 0.28), p2.y * p2.y);
    c = mix(c, s1, smoothstep(0.1, 0.6, p1.x) * 0.8);
    c = mix(c, s2, smoothstep(0.1, 0.6, p2.x) * 0.8);
    return vec4(c, 0.2 * m + 0.35 * p1.x + 0.4 * p2.x);
  }
  void main() {
    vec4 t = uKind == 0 ? dirt(vUv) : uKind == 1 ? grass(vUv) : asphalt(vUv);
    gl_FragColor = vec4(sqrt(clamp(t.rgb, 0.0, 1.0)), clamp(t.a, 0.0, 1.0));
  }
`;

const NORMAL_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform highp sampler2DArray uSrc;
  uniform float uLayer, uTexel, uStrength;
  float H(vec2 o) { return texture(uSrc, vec3(vUv + o * uTexel, uLayer)).a; }
  void main() {
    vec2 d = vec2(H(vec2(1, 0)) - H(vec2(-1, 0)), H(vec2(0, 1)) - H(vec2(0, -1))) * uStrength;
    gl_FragColor = vec4(normalize(vec3(-d, 1.0)) * 0.5 + 0.5, 1.0);
  }
`;

/** 空：大気の色 → 積雲（薄い層を数段だけ進んで厚みと陰を出す）→ 遠い山並み。a = 雲や山が太陽を隠す量 */
const SKY_FRAG = /* glsl */ `
  varying vec3 vDir;
  uniform sampler2D uNoise;
  uniform vec3 uSun, uHaze;
  uniform int uSteps;
  float cover(vec2 p) {
    float big = textureLod(uNoise, p * 0.045 + 0.13, 0.0).a, mid = textureLod(uNoise, p * 0.16, 0.0).r;
    return smoothstep(0.50, 0.80, big * 0.62 + mid * 0.38 + 0.06);
  }
  float dens(vec3 p) {
    float c = cover(p.xz);
    if (c < 0.02 || p.y > c * 1.3) return 0.0;
    // 底は平ら、上はもくもくと盛り上がる
    float top = c * (0.55 + 0.75 * textureLod(uNoise, p.xz * 0.33 + 0.4, 0.5).g);
    float e = textureLod(uNoise, p.xz * 0.62 + p.y * vec2(0.37, 0.21), 1.0).b * 0.6 + textureLod(uNoise, p.xz * 1.5 - p.y * vec2(0.5, 0.9), 2.5).g * 0.4;
    float d = min(top - p.y, 0.25) - (1.0 - smoothstep(0.0, 0.1, p.y)) * 0.12;
    return clamp((d - (e - 0.32) * 0.62) * 3.6, 0.0, 1.0);
  }
  float ridge(float a, float f, float s) {
    vec2 u = vec2(a / 6.28318 * f, s);
    return texture2D(uNoise, u).r * 0.62 + texture2D(uNoise, u * vec2(4.0, 1.0) + 0.2).g * 0.28 + texture2D(uNoise, u * vec2(16.0, 1.0) + 0.7).b * 0.1;
  }
  void main() {
    vec3 d = normalize(vDir);
    float h = max(d.y, 0.0), s = max(dot(d, uSun), 0.0);
    vec3 col = mix(uHaze, vec3(0.075, 0.205, 0.56), 1.0 - exp(-h * 3.4));
    col = mix(col, vec3(0.045, 0.13, 0.42), smoothstep(0.35, 1.0, h));
    vec3 glow = vec3(1.0, 0.93, 0.80) * (pow(s, 6.0) * 0.10 + pow(s, 48.0) * 0.28 + pow(s, 400.0) * 0.8);
    col += glow;
    float hide = 0.0;
    // 高いところの薄い筋雲
    if (d.y > 0.0) {
      vec2 q = d.xz / (d.y + 0.18);
      float ci = texture2D(uNoise, q * vec2(0.05, 0.19) + texture2D(uNoise, q * 0.05).rg * 0.12).r * 0.6 + texture2D(uNoise, q * vec2(0.13, 0.5)).g * 0.4;
      ci = smoothstep(0.50, 0.85, ci) * smoothstep(0.02, 0.35, d.y) * 0.45;
      col = mix(col, vec3(0.92, 0.95, 1.0), ci);
      hide = ci * 0.4;
    }
    if (d.y > 0.012) {
      float t0 = 1.0 / (d.y + 0.02), dt = 1.1 / (d.y + 0.10) / float(uSteps);
      vec3 p0 = d * t0;
      p0.y = 0.0;
      float T = 1.0;
      vec3 acc = vec3(0.0);
      float phase = 0.85 + 0.9 * pow(s, 10.0);
      for (int i = 0; i < 64; i++) {
        if (i >= uSteps || T < 0.02) break;
        vec3 p = p0 + d * dt * (float(i) + hash(gl_FragCoord.xy));
        float den = dens(p);
        if (den > 0.001) {
          float sh = dens(p + uSun * 0.12) * 1.5 + dens(p + uSun * 0.36) * 2.4;
          float lit = exp(-sh * 0.85);
          vec3 c = mix(vec3(0.36, 0.45, 0.60) * (0.62 + 0.5 * clamp(p.y, 0.0, 1.0)), vec3(1.18, 1.12, 1.02) * phase, lit);
          float a = 1.0 - exp(-den * dt * 11.0);
          acc += T * a * c;
          T *= 1.0 - a;
        }
      }
      // 遠い雲ほど霞に溶ける
      float far = exp(-max(t0 - 2.0, 0.0) * 0.10);
      col = mix(col, acc + col * T, far);
      hide = max(hide, (1.0 - T) * far);
    }
    // 山並み（奥ほど青く霞む）
    float az = atan(d.z, d.x), el = d.y;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float top = i == 0 ? 0.035 + 0.13 * pow(ridge(az, 2.0, 0.11), 1.6) : i == 1 ? 0.012 + 0.10 * pow(ridge(az, 3.0, 0.47), 1.7) : 0.004 + 0.062 * pow(ridge(az, 4.0, 0.83), 1.5);
      float m = smoothstep(top + 0.0012, top - 0.0012, el);
      if (m > 0.0) {
        // 斜面の向き（尾根と谷）で日なたと日かげを作る
        vec2 g = vec2(az * 7.0 + fi * 3.0 + (top - el) * 16.0, el * 9.0);
        float slope = texture2D(uNoise, g * 0.32).r - texture2D(uNoise, g * 0.32 + vec2(0.012, 0.004)).r;
        float tree = texture2D(uNoise, vec2(az * 9.0, el * 14.0)).b;
        vec3 forest = mix(vec3(0.030, 0.058, 0.022), vec3(0.085, 0.125, 0.042), clamp(0.5 + slope * 9.0, 0.0, 1.0)) * (0.65 + 0.7 * tree);
        float haze = i == 0 ? 0.68 : i == 1 ? 0.42 : 0.22;
        float foot = smoothstep(0.03, 0.0, el);
        haze = mix(haze, 1.0, foot);
        col = mix(col, mix(forest, uHaze * mix(vec3(0.74, 0.85, 1.0), vec3(1.0), foot), haze), m);
        hide = max(hide, m);
      }
    }
    if (d.y < 0.0) col = mix(uHaze, vec3(0.30, 0.25, 0.17), smoothstep(0.0, 0.25, -d.y));
    gl_FragColor = vec4(col, hide);
  }
`;

const FSQ_VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/** 地面タイルの重ね順（テクスチャ配列の層番号）と、法線の強さ */
const TILE_STRENGTH = [2.6, 1.6, 2.0]; // 土・草・アスファルト

export class NatureBake {
  public readonly noise: THREE.Texture;
  /** 土・草・アスファルトを 1 つの配列にまとめる（1 画素につき 1 層だけ読めば済む） */
  public readonly tiles: THREE.Texture;
  public readonly tileNormals: THREE.Texture;
  public readonly sky: THREE.CubeTexture;
  private readonly noiseRT: THREE.WebGLRenderTarget;
  private readonly tileRT: THREE.WebGLArrayRenderTarget;
  private readonly tileNormalRT: THREE.WebGLArrayRenderTarget;
  private readonly skyRT: THREE.WebGLCubeRenderTarget;

  constructor(private readonly renderer: THREE.WebGLRenderer, private readonly sunDir: THREE.Vector3, private readonly high: boolean) {
    const aniso = Math.min(high ? 4 : 2, renderer.capabilities.getMaxAnisotropy());
    const opts: THREE.RenderTargetOptions = {
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.RepeatWrapping,
    };
    const ns = high ? 512 : 256;
    this.noiseRT = new THREE.WebGLRenderTarget(ns, ns, opts);
    const ts = high ? 1024 : 512;
    this.tileRT = new THREE.WebGLArrayRenderTarget(ts, ts, TILE_STRENGTH.length, { ...opts, anisotropy: aniso });
    this.tileNormalRT = new THREE.WebGLArrayRenderTarget(ts, ts, TILE_STRENGTH.length, opts);
    this.skyRT = new THREE.WebGLCubeRenderTarget(high ? 768 : 512, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.noise = this.noiseRT.texture;
    this.tiles = this.tileRT.texture;
    this.tileNormals = this.tileNormalRT.texture;
    this.sky = this.skyRT.texture;
    this.run();
  }

  /** 焼き込み（起動時と、GPU の内容が失われて復帰したとき） */
  public run(): void {
    const r = this.renderer;
    const prevTarget = r.getRenderTarget();
    const scene = new THREE.Scene();
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    quad.frustumCulled = false;
    scene.add(quad);
    const pass = (target: THREE.WebGLRenderTarget, frag: string, uniforms: Record<string, THREE.IUniform>, layer = 0): void => {
      const mat = new THREE.ShaderMaterial({ vertexShader: FSQ_VERT, fragmentShader: NOISE_LIB + frag, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
      quad.material = mat;
      r.setRenderTarget(target, layer);
      r.render(scene, cam);
      mat.dispose();
    };
    pass(this.noiseRT, NOISE_FRAG, {});
    TILE_STRENGTH.forEach((_, kind) => pass(this.tileRT, TILE_FRAG, { uKind: { value: kind } }, kind));
    TILE_STRENGTH.forEach((strength, kind) =>
      pass(this.tileNormalRT, NORMAL_FRAG, { uSrc: { value: this.tiles }, uLayer: { value: kind }, uTexel: { value: 1 / this.tileRT.width }, uStrength: { value: strength } }, kind),
    );
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
      uniforms: { uNoise: { value: this.noise }, uSun: { value: this.sunDir }, uHaze: { value: HAZE }, uSteps: { value: this.high ? 26 : 13 } },
      vertexShader: `varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: NOISE_LIB + SKY_FRAG,
    });
    const box = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), skyMat);
    const skyScene = new THREE.Scene();
    skyScene.add(box);
    new THREE.CubeCamera(0.1, 10, this.skyRT).update(r, skyScene);
    skyMat.dispose();
    box.geometry.dispose();
    quad.geometry.dispose();
    r.setRenderTarget(prevTarget);
  }
}

/** 空のドーム：焼いた空を貼り、太陽の円だけ毎フレーム描く（霧の影響は受けない） */
export function makeSkyDome(sky: THREE.CubeTexture, sunDir: THREE.Vector3): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { uSky: { value: sky }, uSun: { value: sunDir.clone() } },
    vertexShader: `varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }`,
    fragmentShader: /* glsl */ `
      uniform samplerCube uSky; uniform vec3 uSun; varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        // キューブマップは左右が反転した座標系。焼き込みのざらつきを 1 段ぼかしてならす
        vec4 s = textureCube(uSky, vec3(-d.x, d.yz), 1.0);
        float sun = smoothstep(0.99985, 0.99995, dot(d, uSun)) * (1.0 - s.a);
        gl_FragColor = vec4(s.rgb + vec3(9.0, 8.2, 6.8) * sun, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), mat);
  // 不透明な物をすべて描いたあと、残った画素だけに描く
  m.renderOrder = 2;
  m.frustumCulled = false;
  return m;
}
