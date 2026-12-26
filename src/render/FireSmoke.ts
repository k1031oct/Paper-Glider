import * as THREE from 'three';
import { HAZE } from './Bake';

/** 炎：縦の板をカメラに向け、昇っていくノイズで輪郭を削る（加算合成） */
export class Flame {
  public readonly mesh: THREE.Mesh;
  private readonly u: Record<string, THREE.IUniform>;

  constructor(noise: THREE.Texture, pos: THREE.Vector3, width: number, height: number, seed: number, front = 0) {
    this.u = {
      uNoise: { value: noise },
      uTime: { value: 0 },
      uSize: { value: new THREE.Vector2(width, height) },
      uSeed: { value: seed },
      uFront: { value: front },
      uLean: { value: new THREE.Vector2() },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        uniform vec2 uSize, uLean; uniform float uFront; varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 c = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          vec3 toCam = cameraPosition - c; toCam.y = 0.0;
          vec3 f = normalize(toCam + vec3(1e-4, 0.0, 0.0));
          vec3 right = vec3(f.z, 0.0, -f.x);
          // 炉の丸い壁にめり込まないよう、少し手前に出す
          vec3 p = c + f * uFront + right * position.x * uSize.x + vec3(0.0, uv.y * uSize.y, 0.0);
          p.xz += uLean * uv.y * uv.y * uSize.y;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uNoise; uniform float uTime, uSeed; varying vec2 vUv;
        void main() {
          vec2 p = vec2(vUv.x * 2.0 - 1.0, vUv.y);
          float t = uTime + uSeed * 7.0;
          float n1 = texture2D(uNoise, vec2(p.x * 0.10 + uSeed, p.y * 0.13 - t * 0.16)).r - 0.5;
          float n2 = texture2D(uNoise, vec2(p.x * 0.26 - uSeed, p.y * 0.28 - t * 0.37)).g - 0.5;
          p.x += (n1 * 1.5 + n2 * 0.7) * (0.15 + p.y);
          // 根元が太く、先が細くちぎれる
          float w = mix(0.66, 0.10, pow(p.y, 0.7)) * smoothstep(0.0, 0.10, p.y + 0.04);
          float body = 1.0 - abs(p.x) / max(w, 0.01);
          // 横にいくつかの舌に分かれて、それぞれ高さがゆれる
          float tongue = texture2D(uNoise, vec2(vUv.x * 0.34 + uSeed, p.y * 0.05 - t * 0.11)).b - 0.5;
          float tear = (n2 + n1 * 0.6) * 2.4 * p.y + tongue * 2.6 * (0.25 + p.y);
          float k = clamp(body * 0.95 + tear - p.y * 0.62 + 0.10, 0.0, 1.0);
          k *= smoothstep(1.0, 0.72, vUv.y) * smoothstep(1.0, 0.7, abs(vUv.x * 2.0 - 1.0)) * smoothstep(0.0, 0.12, vUv.y);
          // 温度の色：暗い赤 → 橙 → 黄白
          vec3 c = vec3(1.1, 0.17, 0.012) * smoothstep(0.02, 0.35, k) + vec3(1.1, 0.50, 0.05) * smoothstep(0.25, 0.75, k) + vec3(0.7, 0.75, 0.32) * smoothstep(0.65, 1.0, k);
          // 火の粉
          vec2 g = vec2(vUv.x * 9.0, vUv.y * 7.0 - t * 1.7); vec2 id = floor(g);
          float r = fract(sin(dot(id, vec2(41.3, 289.1)) + uSeed) * 43758.5);
          vec2 q = fract(g) - vec2(0.2 + 0.6 * r, 0.5);
          c += vec3(3.0, 1.1, 0.2) * step(0.90, r) * smoothstep(0.10, 0.0, length(q * vec2(1.0, 1.3))) * smoothstep(1.0, 0.5, vUv.y);
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    this.mesh.position.copy(pos);
    this.mesh.frustumCulled = false;
  }

  public update(time: number, windX: number, windZ: number): void {
    this.u.uTime.value = time;
    this.u.uLean.value.set(windX, windZ).multiplyScalar(0.18).clampLength(0, 0.4);
  }
}

/** 煙：1 粒ごとに広がり・薄れ・回転し、日の当たる側が明るい */
export function makeSmokeMaterial(noise: THREE.Texture, sunDir: THREE.Vector3): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uNoise: { value: noise }, uSun: { value: sunDir }, uViewH: { value: 720 }, uHaze: { value: HAZE } },
    vertexShader: /* glsl */ `
      attribute float aAge; attribute float aSeed;
      uniform float uViewH; uniform vec3 uSun;
      varying float vAge, vSeed, vFade, vFar; varying vec3 vSunV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vAge = aAge; vSeed = aSeed;
        float size = 0.9 + 4.6 * pow(clamp(aAge / 12.0, 0.0, 1.0), 0.75) * (0.75 + 0.5 * aSeed);
        float px = size * uViewH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.1);
        gl_PointSize = min(px, uViewH * 0.4);
        // カメラのすぐ前では薄くして、画面をふさがない
        vFade = smoothstep(0.5, 6.0, -mv.z);
        vFar = 1.0 - exp(mv.z * 0.0022);
        vSunV = (viewMatrix * vec4(uSun, 0.0)).xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uNoise; uniform vec3 uHaze;
      varying float vAge, vSeed, vFade, vFar; varying vec3 vSunV;
      void main() {
        vec2 q = vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y) * 2.0 - 1.0;
        float r2 = dot(q, q);
        if (r2 > 1.0) discard;
        float a = vSeed * 6.283 + vAge * (vSeed - 0.5) * 0.5;
        vec2 rq = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
        vec4 n = texture2D(uNoise, rq * 0.11 + vSeed * 7.3 + vAge * 0.004);
        float puff = n.r * 0.65 + n.b * 0.35;
        float alpha = smoothstep(0.0, 0.5, (1.0 - r2) * 0.85 + (puff - 0.62) * 1.5);
        alpha *= smoothstep(0.0, 0.35, vAge) * pow(max(1.0 - vAge / 12.0, 0.0), 1.3) * 0.6 * vFade;
        vec3 nrm = normalize(vec3(q + (n.rg - 0.5) * 1.6, sqrt(1.0 - r2) + 0.25));
        float lit = 0.5 + 0.5 * dot(nrm, normalize(vSunV));
        vec3 c = mix(vec3(0.11, 0.115, 0.13), vec3(0.46, 0.44, 0.42), lit * lit);
        // 出たては煤で黒っぽい
        c *= mix(0.45, 1.0, smoothstep(0.0, 3.5, vAge));
        gl_FragColor = vec4(mix(c, uHaze, vFar), alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
