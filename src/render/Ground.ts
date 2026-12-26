import * as THREE from 'three';
import type { BoxObstacle } from '../sim/Stage';
import type { NatureBake } from './Bake';

/** 校庭の土と草地の境目（z の絶対値）。シェーダーの式と同じもの（草むらを置く場所を合わせる） */
export function grassEdge(x: number): number {
  return 62 + 4 * Math.sin(x * 0.071) + 2.5 * Math.sin(x * 0.19 + 1) + 1.2 * Math.sin(x * 0.53 + 2);
}

/** 建物の足もとの陰（物が地面に接して見えるように）。x -50..500、z -70..70 */
function makeContactTexture(obstacles: readonly BoxObstacle[]): THREE.DataTexture {
  const W = 550;
  const H = 140;
  const data = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const x = -50 + i + 0.5;
      const z = -70 + j + 0.5;
      let k = 1;
      for (const o of obstacles) {
        if (o.kind === 'tree' || o.kind === 'podium') continue;
        const dx = Math.max(o.min[0] - x, 0, x - o.max[0]);
        const dz = Math.max(o.min[2] - z, 0, z - o.max[2]);
        k *= 1 - 0.55 * Math.exp(-Math.hypot(dx, dz) / 1.8);
      }
      data[j * W + i] = Math.round(k * 255);
    }
  }
  const t = new THREE.DataTexture(data, W, H, THREE.RedFormat);
  t.unpackAlignment = 1;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** 空から地面に届く明かり（焼いた空の平均の色 × 環境光の強さ） */
const SKY_AMBIENT = new THREE.Color(0.17, 0.205, 0.26);

const GROUND_LIB = /* glsl */ `
  varying vec2 vGround;
  uniform sampler2D gNoise, gContact;
  uniform highp sampler2DArray gTiles, gTileNormals;
  uniform vec3 gAmbient;
  uniform vec3 gFire; // x, z, 明るさ
  float gLayer; // 0 = 土、1 = 草、2 = アスファルト・歩道
  float gPaint, gBump;
  float band(float d, float w, float aa) { return (1.0 - smoothstep(w - aa, w + aa, abs(d))) * min(1.0, w / aa); }
  float ring(vec2 p, vec2 r) { vec2 q = p / r; float f = length(q); return (f - 1.0) / max(length(q / r) / max(f, 1e-4), 1e-4); }
`;

const GROUND_COLOR = /* glsl */ `
  vec2 gp = vGround;
  float gAA = max(length(fwidth(gp)) * 0.7, 0.012);
  vec4 nBig = texture2D(gNoise, gp * 0.0041), nMid = texture2D(gNoise, gp * 0.031), nFine = texture2D(gNoise, gp * 0.27);
  float az = abs(gp.y);
  // どこが何の地面か
  float edge = 62.0 + 4.0 * sin(gp.x * 0.071) + 2.5 * sin(gp.x * 0.19 + 1.0) + 1.2 * sin(gp.x * 0.53 + 2.0);
  float ragged = (nMid.r - 0.5) * 22.0 + (nFine.g - 0.5) * 7.0;
  float grassK = smoothstep(-1.5, 1.5, max(az - edge, max(-26.0 - gp.x, gp.x - 292.0)) + ragged);
  // 校庭の中にもまばらに草が生える
  grassK = max(grassK, smoothstep(0.62, 0.70, nMid.g * 0.55 + nFine.r * 0.25 + smoothstep(18.0, 60.0, az) * 0.22) * 0.85);
  bool street = az < 7.5 && gp.x > 292.0;
  bool walk = !street && az < 43.0 && gp.x > 292.0 && gp.x < 470.0;
  bool road = street || abs(az - 103.0) < 2.6 || min(length(gp - vec2(78.0, -10.0)) - 14.4, length(gp - vec2(262.0, -6.0)) - 16.2) + (nFine.b - 0.5) * 0.5 < 0.0;
  bool grass = grassK > 0.5;
  gLayer = road || walk ? 2.0 : grass ? 1.0 : 0.0;
  gBump = walk && !road ? 0.3 : 1.0;

  vec3 gcol = texture(gTiles, vec3(gp * 0.33, gLayer)).rgb;
  gcol *= gcol;
  #ifdef GROUND_HIGH
    // 向きと大きさを変えた 2 枚を混ぜて、同じ模様の繰り返しを見えなくする。
    // 土と草の境目では 2 枚目をもう一方の素材にして、なだらかにつなぐ
    bool seam = !road && !walk && grassK > 0.02 && grassK < 0.98;
    vec3 g2nd = texture(gTiles, vec3(mat2(0.8, 0.6, -0.6, 0.8) * gp * 0.127, seam ? 1.0 - gLayer : gLayer)).rgb;
    gcol = mix(gcol, g2nd * g2nd, seam ? (grass ? 1.0 - grassK : grassK) : 0.25 + 0.4 * nMid.a);
  #endif
  if (walk && !road) {
    // 歩道：コンクリート平板の目地と縁石
    gcol = vec3(0.40, 0.385, 0.355) * (0.72 + 0.5 * nMid.g) * (0.8 + 0.4 * nFine.r) * (0.85 + 2.2 * gcol.r);
    vec2 pv = abs(fract(gp / 0.9) - 0.5) * 0.9;
    gcol *= 1.0 - 0.55 * band(0.45 - max(pv.x, pv.y), 0.012, max(gAA * 0.6, 0.006));
    gcol = mix(gcol, vec3(0.52, 0.51, 0.48), band(az - 7.65, 0.15, gAA));
  } else if (road) {
    gcol *= (0.75 + 0.6 * nMid.r) * 1.25;
    // ひび
    gcol *= 1.0 - 0.45 * (1.0 - smoothstep(0.0, 0.012 + gAA * 0.05, abs(nMid.a - 0.5))) * smoothstep(0.45, 0.6, nBig.a);
  } else if (grass) {
    gcol *= mix(vec3(1.05, 0.98, 0.85), vec3(1.85, 1.45, 1.15), smoothstep(0.3, 0.7, nBig.b * 0.45 + nMid.g * 0.55));
    // 遠くは畑や田んぼの区画に分かれる
    vec2 fc = floor((gp + vec2(17.0, 40.0)) / vec2(74.0, 46.0));
    float fr = fract(sin(dot(fc, vec2(12.7, 78.2))) * 437.5);
    float fields = smoothstep(150.0, 175.0, az) + smoothstep(560.0, 590.0, gp.x);
    gcol *= mix(vec3(1.0), mix(vec3(0.75, 1.02, 0.55), vec3(1.6, 1.35, 0.8), fr), clamp(fields, 0.0, 1.0));
  } else {
    gcol *= mix(vec3(0.84, 0.83, 0.81), vec3(1.12, 1.11, 1.09), smoothstep(0.3, 0.7, nBig.r * 0.5 + nMid.r * 0.5));
    // 湿って暗いところ、草の生えぎわ
    gcol *= mix(vec3(1.0), vec3(0.80, 0.77, 0.74), smoothstep(0.50, 0.74, nBig.g * 0.6 + nMid.b * 0.4));
    gcol *= mix(vec3(1.0), vec3(0.80, 0.80, 0.70), smoothstep(0.1, 0.5, grassK));
  }

  // チョーク（石灰）の線：かすれさせる
  float wear = smoothstep(0.30, 0.52, nFine.r * 0.55 + nMid.b * 0.45) * 0.55 + 0.38;
  vec2 tp = gp - vec2(80.0, -10.0);
  float white = max(band(ring(tp, vec2(45.0, 36.0)), 0.30, gAA), band(ring(tp, vec2(39.0, 30.0)), 0.18, gAA));
  float k10 = floor(gp.x / 10.0 + 0.5), dx = gp.x - k10 * 10.0;
  float inYard = step(5.0, gp.x) * step(gp.x, 285.0);
  float major = 1.0 - step(0.5, abs(k10 / 5.0 - floor(k10 / 5.0 + 0.5)) * 5.0);
  white = max(white, (1.0 - major) * inYard * band(dx, 0.13, gAA) * smoothstep(12.0 + gAA, 12.0 - gAA, az) * 0.8);
  float yellow = major * inYard * band(dx, 0.32, gAA) * smoothstep(40.0 + gAA, 40.0 - gAA, az);
  // 通りの白線（中央は破線、両側は実線）
  float dash = step(fract(gp.x / 10.0), 0.5);
  float lane = float(street) * max(band(az - 6.7, 0.09, gAA), band(gp.y, 0.10, gAA) * mix(dash, 0.5, smoothstep(1.0, 4.0, gAA)));
  white = max(white * wear, lane * (0.55 + 0.4 * wear));
  gcol = mix(gcol, vec3(0.80, 0.79, 0.75), white);
  gcol = mix(gcol, vec3(0.78, 0.50, 0.04), yellow * wear);
  gPaint = max(white, yellow * wear);

  vec2 cuv = (gp + vec2(50.0, 70.0)) / vec2(550.0, 140.0);
  if (cuv.x > 0.0 && cuv.x < 1.0 && cuv.y > 0.0 && cuv.y < 1.0) gcol *= texture2D(gContact, cuv).r;
  diffuseColor.rgb = gcol;
`;

const GROUND_NORMAL = /* glsl */ `
  #ifdef GROUND_HIGH
  {
    vec2 g2 = (texture(gTileNormals, vec3(vGround * 0.33, gLayer)).xy * 2.0 - 1.0) * gBump * (1.0 - 0.6 * gPaint);
    normal = normalize((viewMatrix * vec4(normalize(vec3(g2.x, 1.0, g2.y)), 0.0)).xyz);
  }
  #endif
`;

export interface Ground {
  readonly mesh: THREE.Mesh;
  /** 焼却炉の炎の照り返し（明るさ） */
  setFireGlow(v: number): void;
}

/** 地面：土・草・アスファルト・歩道を 1 枚の面で塗り分ける（重ね描きなし） */
export function makeGround(bake: NatureBake, obstacles: readonly BoxObstacle[], fire: { x: number; z: number } | null, high: boolean): Ground {
  const fireU = { value: new THREE.Vector3(fire?.x ?? 0, fire?.z ?? 0, 0) };
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  // 地面はほぼ上を向いた面なので、環境光は一定の色で足す（高画質のときだけ。低画質は半球光が当たる）
  const ambient = { value: high ? SKY_AMBIENT : new THREE.Color(0, 0, 0) };
  if (high) mat.defines = { ...mat.defines, GROUND_HIGH: '' };
  const contact = makeContactTexture(obstacles);
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, {
      gNoise: { value: bake.noise },
      gTiles: { value: bake.tiles },
      gTileNormals: { value: bake.tileNormals },
      gContact: { value: contact },
      gFire: fireU,
      gAmbient: ambient,
    });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGround;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvGround = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${GROUND_LIB}`)
      .replace('#include <map_fragment>', GROUND_COLOR)
      .replace('#include <normal_fragment_maps>', GROUND_NORMAL)
      .replace(
        '#include <emissivemap_fragment>',
        `totalEmissiveRadiance += diffuseColor.rgb * gAmbient; { vec2 fd = vGround - gFire.xy; totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.36, 0.08) * gFire.z / (0.6 + dot(fd, fd)); }`,
      );
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(200, 0, 0);
  mesh.receiveShadow = true;
  // 建物や木に隠れる画素を塗らずに済むよう、ほかの物のあとに描く
  mesh.renderOrder = 1;
  return { mesh, setFireGlow: (v) => { fireU.value.z = v; } };
}
