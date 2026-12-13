import * as THREE from 'three';
import type { FlightSession, FlightFrame } from '../sim/FlightSession';
import { buildGliderFromFold, PRESETS, PRESET_IDS, PRESET_RECIPES, type FoldRecipe, type GliderAeroModel, type PresetId } from '../sim/GliderModel';
import { recipeKey } from '../sim/OrigamiFold';
import { CLASSROOM_WINDOW, type StageSpec } from '../sim/Stage';
import type { V3 } from '../sim/vec';
import { AirViz } from './AirViz';
import { cardboardBox, cardboardIncinerator, cardboardTree, cardboardVent, schoolFrontTexture } from './Cardboard';
import { PostFx } from './PostFx';
import { GliderMesh } from './GliderMesh';
import { makeDotTexture, makeGroundTexture, makePaperTexture } from './Textures';

export type GfxQuality = 'high' | 'low';

const CHALK = 0xf4f1ea;
const PHYSICS = 0x4cc9f0;
const DUST_COUNT_HIGH = 900;
/** 太陽の向き（地面から見た太陽の方向。午後、校庭の正面右手から。校舎の正面と店の正面に日が当たる） */
const SUN_DIR = new THREE.Vector3(0.32, 0.74, 0.58).normalize();
const SHADOW_SPAN = 34;

/** 空のドーム：天頂の青 → 地平線の霞、太陽のまわりのにじみ（霧の影響は受けない） */
function makeSkyDome(sunDir: THREE.Vector3): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { uSun: { value: sunDir.clone() } },
    vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }`,
    fragmentShader: `
      uniform vec3 uSun; varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, -0.2, 1.0);
        vec3 zenith = vec3(0.05, 0.19, 0.55);
        vec3 horizon = vec3(0.74, 0.71, 0.62);
        vec3 col = mix(horizon, zenith, pow(max(h, 0.0), 0.55));
        float s = max(dot(normalize(vDir), uSun), 0.0);
        col += vec3(1.0, 0.86, 0.62) * (pow(s, 8.0) * 0.25 + pow(s, 600.0) * 2.5);
        if (h < 0.0) col = mix(horizon, vec3(0.25, 0.3, 0.18), clamp(-h * 4.0, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), mat);
  m.renderOrder = -10;
  m.frustumCulled = false;
  return m;
}

const DUST_COUNT_LOW = 400;

/**
 * 3D 表示：窓辺の肩越し視点（構え）→ チェイスカメラ（飛行）→ 着地点の周回（結果）。
 * 空気の場は「チョーク粉」の粒で見せる：粒は空間パケット格子の流れに乗って動くので、サーマルが立ち昇って見える。
 */
export class Scene3D {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene = new THREE.Scene();
  public readonly camera = new THREE.PerspectiveCamera(62, 1, 0.05, 1500);
  private readonly gliders = new Map<string, GliderMesh>();
  private readonly ghosts = new Map<string, GliderMesh>();
  private readonly paperMat: THREE.MeshStandardMaterial;
  private readonly ghostMat: THREE.MeshBasicMaterial;
  private activeGliderKey: string | null = null;
  private activeGhostKey: string | null = null;
  private readonly shadow: THREE.Mesh;
  private readonly dust: THREE.Points;
  private readonly dustPos: Float32Array;
  private readonly dustLife: Float32Array;
  private readonly rings: { mesh: THREE.Mesh; srcIndex: number; phase: number }[] = [];
  private readonly smoke: THREE.Points;
  private readonly smokePos: Float32Array;
  private readonly smokeAge: Float32Array;
  private readonly wakePts: THREE.LineSegments;
  private readonly wakePos: Float32Array;
  private readonly wakeCol: Float32Array;
  private readonly airViz = new AirViz();
  private readonly sun: THREE.DirectionalLight;
  private readonly sky: THREE.Mesh;
  private readonly post: PostFx;
  private shadowSpan = 0;
  private time = 0;
  /** 投擲前の気流ビュー（俯瞰＋ステージ全体の風の矢印） */
  public airView = false;
  /** 折り紙フェーズのプレビュー表示（機体をクローズアップして観察） */
  public origamiView = false;
  /** 折り紙フェーズでの機体回転角（rad） */
  public origamiYaw = 0.55;
  public origamiPitch = 0.22;
  /** 気流ビューの俯瞰カメラ：回転（rad）と寄り（1 = 標準） */
  public viewYaw = 0;
  public viewZoom = 1;
  private readonly camPos = new THREE.Vector3();
  private readonly camLook = new THREE.Vector3();
  private orbit = 0;
  private readonly tmpV: V3 = [0, 0, 0];

  constructor(canvas: HTMLCanvasElement, private stage: StageSpec, public readonly quality: GfxQuality) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: quality === 'high', powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'high' ? 2 : 1.25));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    // 太陽の影：PCF ＋ radius でふちをぼかした影。影の範囲は見ている場所に追従させる
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    // 空：天頂の青 → 地平線の霞、太陽のまわりの光
    this.sky = makeSkyDome(SUN_DIR);
    this.scene.add(this.sky);
    this.scene.fog = new THREE.Fog(0xd9d6cc, 160, 820);

    // 空の照り返しと地面の照り返し（土色）
    this.scene.add(new THREE.HemisphereLight(0xd6e6ff, 0x8a6e4e, 0.6));
    this.sun = new THREE.DirectionalLight(0xfff0d8, 3.1);
    this.sun.castShadow = true;
    const sm = quality === 'high' ? 2048 : 1024;
    this.sun.shadow.mapSize.set(sm, sm);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.sun.shadow.radius = 3;
    this.setShadowSpan(SHADOW_SPAN);
    this.scene.add(this.sun, this.sun.target);
    // 逆光側を少し持ち上げる弱い補助光（影は落とさない）
    const fill = new THREE.DirectionalLight(0xbfd4ff, 0.35);
    fill.position.set(80, 40, -120);
    this.scene.add(fill);

    this.post = new PostFx(this.renderer, this.scene, this.camera, quality === 'high');

    this.buildGround();
    this.buildObstacles();
    this.buildHeatSources();

    // 機体（自機・ゴースト）：代表7形状を事前生成し、カスタム折りはオンデマンド生成してキャッシュ
    const paperTex = makePaperTexture();
    this.paperMat = new THREE.MeshStandardMaterial({ map: paperTex, side: THREE.DoubleSide, roughness: 0.85, emissive: 0x222018 });
    this.ghostMat = new THREE.MeshBasicMaterial({ color: PHYSICS, side: THREE.DoubleSide, transparent: true, opacity: 0.35, depthWrite: false });
    for (const id of PRESET_IDS) {
      this.ensureGliderMesh(PRESETS[id], false);
      this.ensureGliderMesh(PRESETS[id], true);
    }

    // 影（地面に落ちる丸い影：高さが分かるように）
    this.shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.18, 20),
      new THREE.MeshBasicMaterial({ color: 0x2a2016, transparent: true, opacity: 0.2, depthWrite: false }),
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.scene.add(this.shadow);

    // チョーク粉（空気の流れの見える化）
    const dotTex = makeDotTexture();
    const n = quality === 'high' ? DUST_COUNT_HIGH : DUST_COUNT_LOW;
    this.dustPos = new Float32Array(n * 3);
    this.dustLife = new Float32Array(n);
    for (let i = 0; i < n; i++) this.respawnDust(i, true);
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(this.dustPos, 3));
    this.dust = new THREE.Points(
      dg,
      new THREE.PointsMaterial({ color: PHYSICS, size: 0.35, map: dotTex, alphaTest: 0.05, sizeAttenuation: true, transparent: true, opacity: 0.7, depthWrite: false }),
    );
    this.dust.frustumCulled = false;
    this.scene.add(this.dust);

    this.scene.add(this.airViz.lines);

    // 翼端渦（後流）：自機は白、ゴーストは青のチョーク線で、時間とともに薄れる
    const wn = 900 * 2;
    this.wakePos = new Float32Array(wn * 3);
    this.wakeCol = new Float32Array(wn * 3);
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.BufferAttribute(this.wakePos, 3));
    wg.setAttribute('color', new THREE.BufferAttribute(this.wakeCol, 3));
    wg.setDrawRange(0, 0);
    this.wakePts = new THREE.LineSegments(
      wg,
      new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    this.wakePts.frustumCulled = false;
    this.scene.add(this.wakePts);

    // 焼却炉の煙
    const sn = 160;
    this.smokePos = new Float32Array(sn * 3);
    this.smokeAge = new Float32Array(sn);
    for (let i = 0; i < sn; i++) this.smokeAge[i] = Math.random() * 12;
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(this.smokePos, 3));
    this.smoke = new THREE.Points(
      sg,
      new THREE.PointsMaterial({ color: 0x9c958a, size: 2.6, map: dotTex, alphaTest: 0.02, sizeAttenuation: true, transparent: true, opacity: 0.45, depthWrite: false }),
    );
    this.smoke.frustumCulled = false;
    this.scene.add(this.smoke);
  }

  /** ステージ切り替え（世界は共通なので、投げる場所と空気の参照だけ変わる） */
  public setStage(stage: StageSpec): void {
    this.stage = stage;
    for (let i = 0; i < this.dustLife.length; i++) this.respawnDust(i, true, stage.launch);
  }

  public resize(w: number, h: number): void {
    this.renderer.setSize(w, h, false);
    this.post.setSize(w, h, this.renderer.getPixelRatio());
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 1 ? 74 : 62;
    this.camera.updateProjectionMatrix();
  }

  private ensureGliderMesh(model: GliderAeroModel, isGhost: boolean): GliderMesh {
    const map = isGhost ? this.ghosts : this.gliders;
    const existing = map.get(model.recipeKey);
    if (existing) return existing;
    const mesh = isGhost
      ? new GliderMesh(model, this.ghostMat, PHYSICS, 0.5)
      : new GliderMesh(model, this.paperMat, 0x8a8478);
    mesh.group.visible = false;
    if (!isGhost) {
      mesh.group.traverse((c) => { if ((c as THREE.Mesh).isMesh) c.castShadow = true; });
    }
    this.scene.add(mesh.group);
    map.set(model.recipeKey, mesh);
    return mesh;
  }

  public render(
    session: FlightSession,
    dt: number,
    ghost: FlightFrame | null,
    ghostPreset: PresetId | null,
    ghostRecipe?: FoldRecipe | null,
  ): void {
    const b = session.body;
    const gm = this.ensureGliderMesh(b.model, false);
    if (this.activeGliderKey !== b.model.recipeKey) {
      if (this.activeGliderKey) {
        const prev = this.gliders.get(this.activeGliderKey);
        if (prev) prev.group.visible = false;
      }
      this.activeGliderKey = b.model.recipeKey;
    }
    gm.group.visible = true;
    gm.group.position.set(b.pos[0], b.pos[1], b.pos[2]);
    gm.group.quaternion.set(b.quat[1], b.quat[2], b.quat[3], b.quat[0]);
    gm.setElevator(b.elevator);
    gm.setFlex(b.wingFlex, b.wingTwist);

    const gRecipe = ghostRecipe ?? (ghostPreset ? PRESET_RECIPES[ghostPreset] : null);
    const gKey = ghost && gRecipe && session.phase !== 'aim' ? recipeKey(gRecipe) : null;
    if (this.activeGhostKey && this.activeGhostKey !== gKey) {
      const prevG = this.ghosts.get(this.activeGhostKey);
      if (prevG) prevG.group.visible = false;
      this.activeGhostKey = null;
    }
    if (ghost && gRecipe && gKey) {
      const gModel = buildGliderFromFold(gRecipe);
      const g = this.ensureGliderMesh(gModel, true);
      g.group.visible = true;
      this.activeGhostKey = gKey;
      g.group.position.set(ghost.pos[0], ghost.pos[1], ghost.pos[2]);
      g.group.quaternion.set(ghost.quat[1], ghost.quat[2], ghost.quat[3], ghost.quat[0]);
      g.setElevator(ghost.elevator);
      g.setFlex(0, 0);
    }
    this.shadow.position.set(b.pos[0], this.groundHeightAt(b.pos) + 0.02, b.pos[2]);
    const h = Math.max(0, b.pos[1] - this.groundHeightAt(b.pos));
    // 本物の影は高いと小さくなるので、高さの手がかりとして薄い丸影も残す（高いほど広く薄く）
    (this.shadow.material as THREE.MeshBasicMaterial).opacity = Math.min(0.22, 0.03 + h * 0.02) / (1 + h * 0.08);
    this.shadow.scale.setScalar(1 + h * 0.05);

    this.updateWake(session);
    const fog = this.scene.fog as THREE.Fog;
    fog.near = this.airView && session.phase === 'aim' ? 380 : 120;
    fog.far = this.airView && session.phase === 'aim' ? 1100 : 700;
    if (this.airView && session.phase === 'aim') {
      const l = this.stage.launch;
      this.airViz.updateField(session, [3, 10, 20], l[0] - 6, l[0] + 170, -54, 54, 9);
    } else if (session.replayFrames && session.phase !== 'aim') {
      this.airViz.updateNear(session);
    } else {
      this.airViz.hide();
    }
    this.updateDust(session, dt);
    this.updateSmoke(session, dt);
    this.updateRings(session, dt);
    this.updateCamera(session, dt);
    this.updateSun(session);
    this.sky.position.copy(this.camera.position);
    this.time += dt;
    this.post.render({ time: this.time, grade: [1.02, 1.0, 0.96], vignette: 0.28, aberration: 0, desat: 0 });
  }

  private groundHeightAt(p: V3): number {
    let y = 0;
    for (const o of this.stage.obstacles) {
      if (p[0] > o.min[0] && p[0] < o.max[0] && p[2] > o.min[2] && p[2] < o.max[2] && p[1] >= o.max[1] - 0.3) y = Math.max(y, o.max[1]);
    }
    return y;
  }

  private readonly chaseDir = new THREE.Vector3(1, 0, 0);
  private chaseLift = 0;
  private chaseBlend = 0;

  private updateCamera(s: FlightSession, dt: number): void {
    const b = s.body;
    const k = 1 - Math.exp(-dt * (s.phase === 'flight' ? 7 : 2.5));
    const target = new THREE.Vector3();
    const look = new THREE.Vector3();
    if (s.phase === 'aim' && this.origamiView) {
      // 折り紙フェーズ：手元の機体をクローズアップし、斜め上からゆっくり周回して形状・折り重なりを見せる
      this.origamiYaw += dt * 0.28;
      const c = b.pos;
      const dist = 0.56;
      const pitch = Math.max(-0.35, Math.min(1.05, this.origamiPitch));
      const horiz = dist * Math.cos(pitch);
      target.set(
        c[0] + Math.cos(this.origamiYaw) * horiz,
        c[1] + Math.sin(pitch) * dist + 0.04,
        c[2] + Math.sin(this.origamiYaw) * horiz,
      );
      look.set(c[0], c[1] - 0.03, c[2]);
      this.camPos.lerp(target, 1 - Math.exp(-dt * 10));
      this.camLook.lerp(look, 1 - Math.exp(-dt * 10));
      this.chaseBlend = 0;
    } else if (s.phase === 'aim' && this.airView) {
      // 気流ビュー：コースを斜め上から見下ろす（ドラッグで回す、ホイールで寄る）
      const l = this.stage.launch;
      const cx = l[0] + 60;
      const r = 105 * this.viewZoom;
      target.set(cx - Math.cos(this.viewYaw) * r, 48 * this.viewZoom + 6, l[2] + Math.sin(this.viewYaw) * r);
      look.set(cx, 4, l[2]);
      this.camPos.lerp(target, 1 - Math.exp(-dt * 6));
      this.camLook.lerp(look, 1 - Math.exp(-dt * 6));
      this.chaseBlend = 0;
    } else if (s.phase === 'aim') {
      // 窓辺の肩越し視点：手元の機体と校庭が両方見える
      const l = this.stage.launch;
      target.set(l[0] - 1.25, l[1] + 0.45, l[2] - 0.35);
      const fx = Math.cos(s.yaw);
      const fz = -Math.sin(s.yaw);
      look.set(l[0] + fx * 12, l[1] - 1.2 + Math.sin(s.elevation) * 4, l[2] + fz * 12);
      this.orbit = 0;
      this.chaseBlend = 0;
      this.chaseDir.set(fx, 0, fz);
      this.chaseLift = l[1] + 0.22;
      this.camPos.copy(target);
      this.camLook.copy(look);
    } else if (s.phase === 'flight') {
      // 位置は機体に固定し（速いと置いていかれないように）、向きだけをなめらかに追う
      const v = b.vel;
      const hv = Math.hypot(v[0], v[2]);
      if (hv > 0.3) {
        this.chaseDir.lerp(new THREE.Vector3(v[0] / hv, 0, v[2] / hv), 1 - Math.exp(-dt * 4));
        this.chaseDir.normalize();
      }
      const dir = this.chaseDir;
      // リプレイは斜め後ろから少し離れて、機体のまわりの気流の矢印が見えるように
      const rp = !!s.replayFrames;
      const back = rp ? 1.5 : 0.8;
      const side = rp ? 0.75 : 0;
      this.chaseLift += (b.pos[1] + (rp ? 0.55 : 0.22) - this.chaseLift) * (1 - Math.exp(-dt * 6));
      target.set(b.pos[0] - dir.x * back - dir.z * side, this.chaseLift, b.pos[2] - dir.z * back + dir.x * side);
      look.set(b.pos[0] + dir.x * (rp ? 0.1 : 2.0), b.pos[1] - (rp ? 0.1 : 0.05), b.pos[2] + dir.z * (rp ? 0.1 : 2.0));
      // 構えからの切り替え直後だけ短く寄せる
      this.chaseBlend = Math.min(1, this.chaseBlend + dt * 2.5);
      const kk = this.chaseBlend >= 1 ? 1 : k;
      this.camPos.lerp(target, kk);
      this.camLook.lerp(look, kk);
    } else {
      this.orbit += dt * 0.35;
      target.set(b.pos[0] - Math.cos(this.orbit) * 2.6, b.pos[1] + 1.2, b.pos[2] + Math.sin(this.orbit) * 2.6);
      look.set(b.pos[0], b.pos[1] + 0.1, b.pos[2]);
      this.camPos.lerp(target, k);
      this.camLook.lerp(look, k);
    }
    // 地面・屋根に潜らない
    this.camPos.y = Math.max(this.camPos.y, this.groundHeightAt([this.camPos.x, this.camPos.y, this.camPos.z]) + 0.25);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  /** 太陽：見ている場所（機体・投げる場所・俯瞰の中心）に影の範囲を合わせる */
  private updateSun(s: FlightSession): void {
    const f = new THREE.Vector3();
    let span = SHADOW_SPAN;
    if (this.airView && s.phase === 'aim') {
      f.set(this.stage.launch[0] + 60, 0, this.stage.launch[2]);
      span = 130;
    } else if (s.phase === 'aim') {
      const l = this.stage.launch;
      f.set(l[0] + 14, Math.max(0, l[1] - 6), l[2]);
    } else {
      const b = s.body.pos;
      f.set(b[0] + 6, Math.max(0, b[1] - 4), b[2]);
    }
    if (span !== this.shadowSpan) this.setShadowSpan(span);
    // 影がちらつかないよう、影のテクセル単位に位置を丸める
    const texel = (this.shadowSpan * 2) / this.sun.shadow.mapSize.x;
    f.x = Math.round(f.x / texel) * texel;
    f.z = Math.round(f.z / texel) * texel;
    this.sun.target.position.copy(f);
    this.sun.position.copy(f).addScaledVector(SUN_DIR, 160);
  }

  private setShadowSpan(span: number): void {
    this.shadowSpan = span;
    const c = this.sun.shadow.camera;
    c.left = -span;
    c.right = span;
    c.top = span;
    c.bottom = -span;
    c.near = 10;
    c.far = 420;
    c.updateProjectionMatrix();
  }

  private updateWake(s: FlightSession): void {
    // 同じ機体・同じ翼端の小片を順につないで、渦の筋を線で描く
    const puffs = s.wake.puffs;
    const last: (number | undefined)[] = [undefined, undefined, undefined, undefined];
    const max = this.wakePos.length / 3;
    let v = 0;
    const put = (i: number, p: (typeof puffs)[number]): void => {
      this.wakePos[i * 3] = p.pos[0];
      this.wakePos[i * 3 + 1] = p.pos[1];
      this.wakePos[i * 3 + 2] = p.pos[2];
      const k = 0.6 * Math.max(0, 1 - p.age / 3);
      const c = p.source === 1 ? [0.3, 0.79, 0.94] : [0.96, 0.95, 0.92];
      this.wakeCol[i * 3] = c[0] * k;
      this.wakeCol[i * 3 + 1] = c[1] * k;
      this.wakeCol[i * 3 + 2] = c[2] * k;
    };
    for (let i = 0; i < puffs.length && v + 2 <= max; i++) {
      const p = puffs[i];
      const key = p.source * 2 + p.side;
      const j = last[key];
      last[key] = i;
      if (j === undefined) continue;
      const q = puffs[j];
      if (q.age - p.age > 0.1 || q.age < 0.15) continue;
      put(v++, q);
      put(v++, p);
    }
    const g = this.wakePts.geometry;
    g.setDrawRange(0, v);
    (g.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (g.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  }

  private respawnDust(i: number, anywhere: boolean, near?: V3): void {
    const st = this.stage;
    let x: number;
    let y: number;
    let z: number;
    const r = Math.random();
    if (!anywhere && near && r < 0.45) {
      x = near[0] + 4 + Math.random() * 40;
      y = Math.max(0.5, near[1] + (Math.random() - 0.5) * 16);
      z = near[2] + (Math.random() - 0.5) * 40;
    } else if (r < 0.85) {
      // 近くの熱源ほど粉を多く（遠くの熱源は見えないので）
      const cx = near ? near[0] : st.launch[0];
      const nearby = st.heatSources.filter((h) => Math.abs(h.pos[0] - cx) < 170);
      const list = nearby.length ? nearby : st.heatSources;
      const s = list[Math.floor(Math.random() * list.length)];
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random()) * s.radius * 1.3;
      x = s.pos[0] + Math.cos(a) * d;
      z = s.pos[2] + Math.sin(a) * d;
      y = s.pos[1] + Math.random() * 3;
    } else {
      x = (near ? near[0] : st.launch[0]) - 40 + Math.random() * 240;
      y = 0.5 + Math.random() * 25;
      z = (Math.random() - 0.5) * 120;
    }
    this.dustPos[i * 3] = x;
    this.dustPos[i * 3 + 1] = y;
    this.dustPos[i * 3 + 2] = z;
    this.dustLife[i] = 4 + Math.random() * 10;
  }

  private updateDust(s: FlightSession, dt: number): void {
    const n = this.dustLife.length;
    const p = this.dustPos;
    const u = this.tmpV;
    for (let i = 0; i < n; i++) {
      this.dustLife[i] -= dt;
      const pos: V3 = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
      s.air.sample(pos, u);
      // チョーク粉は空気より少し重い：流れに乗りつつゆっくり沈む
      p[i * 3] += u[0] * dt;
      p[i * 3 + 1] += (u[1] - 0.15) * dt;
      p[i * 3 + 2] += u[2] * dt;
      if (this.dustLife[i] <= 0 || p[i * 3 + 1] < 0 || p[i * 3 + 1] > 120) this.respawnDust(i, false, s.body.pos);
    }
    (this.dust.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  private updateSmoke(s: FlightSession, dt: number): void {
    const src = this.stage.heatSources.find((h) => h.kind === 'incinerator');
    if (!src) return;
    const n = this.smokeAge.length;
    const p = this.smokePos;
    const u = this.tmpV;
    for (let i = 0; i < n; i++) {
      this.smokeAge[i] += dt;
      if (this.smokeAge[i] > 12) {
        this.smokeAge[i] = 0;
        p[i * 3] = src.pos[0] + (Math.random() - 0.5) * 0.8;
        p[i * 3 + 1] = 7.5;
        p[i * 3 + 2] = src.pos[2] + (Math.random() - 0.5) * 0.8;
      }
      s.air.sample([p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], u);
      p[i * 3] += u[0] * dt + (Math.random() - 0.5) * 0.05;
      p[i * 3 + 1] += u[1] * dt + 0.25 * dt;
      p[i * 3 + 2] += u[2] * dt + (Math.random() - 0.5) * 0.05;
    }
    (this.smoke.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  /** サーマルの輪：熱源の上で、格子の上昇気流が強い高さにゆっくり昇る輪を出す */
  private updateRings(s: FlightSession, dt: number): void {
    const u = this.tmpV;
    for (const r of this.rings) {
      const src = this.stage.heatSources[r.srcIndex];
      r.phase = (r.phase + dt * 0.06) % 1;
      const y = src.pos[1] + 2 + r.phase * 34;
      s.air.sample([src.pos[0], y, src.pos[2]], u);
      const strength = Math.max(0, Math.min(1, (u[1] - 0.3) / 1.6));
      r.mesh.position.set(src.pos[0], y, src.pos[2]);
      const sc = src.radius * (0.7 + r.phase * 0.5);
      r.mesh.scale.set(sc, sc, sc);
      const fade = Math.sin(r.phase * Math.PI);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = 0.45 * strength * fade;
    }
  }

  private buildGround(): void {
    const tex = makeGroundTexture();
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
    yard.rotation.x = -Math.PI / 2;
    yard.position.set(200, 0, 0);
    yard.receiveShadow = true;
    this.scene.add(yard);
    // 商店街の通り（アスファルト）とセンターライン
    const street = new THREE.Mesh(new THREE.PlaneGeometry(180, 200), new THREE.MeshStandardMaterial({ color: 0x8c877d, roughness: 0.9 }));
    street.rotation.x = -Math.PI / 2;
    street.position.set(390, 0.015, 0);
    street.receiveShadow = true;
    this.scene.add(street);
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(180, 0.4), new THREE.MeshStandardMaterial({ color: CHALK, roughness: 0.8 }));
    lane.rotation.x = -Math.PI / 2;
    lane.position.set(390, 0.03, 0);
    lane.receiveShadow = true;
    this.scene.add(lane);
    const field = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ color: 0x7d8f5a, roughness: 1 }));
    field.rotation.x = -Math.PI / 2;
    field.position.set(200, -0.05, 0);
    field.receiveShadow = true;
    this.scene.add(field);
  }

  private buildObstacles(): void {
    let shopIdx = 0;
    for (const o of this.stage.obstacles) {
      if (o.kind === 'school') {
        // 校舎：正面の壁だけ別に作り、投げる窓をくり抜く（印刷した正面の絵を位置どおりに貼る）
        const l = CLASSROOM_WINDOW;
        const x0 = o.max[0] - 0.3;
        const x1 = o.max[0];
        const hole = { y0: l[1] - 1.4, y1: l[1] + 1.4, z0: l[2] - 1.6, z1: l[2] + 1.6 };
        const frontMat = new THREE.MeshStandardMaterial({ map: schoolFrontTexture(o.max[2] - o.min[2], o.max[1] - o.min[1]), roughness: 0.93 });
        const edgeMat = new THREE.MeshStandardMaterial({ color: 0x8a6239, roughness: 1 });
        const parts: [V3, V3][] = [
          [[x0, 0, o.min[2]], [x1, hole.y0, o.max[2]]],
          [[x0, hole.y1, o.min[2]], [x1, o.max[1], o.max[2]]],
          [[x0, hole.y0, o.min[2]], [x1, hole.y1, hole.z0]],
          [[x0, hole.y0, hole.z1], [x1, hole.y1, o.max[2]]],
        ];
        for (const [a, b] of parts) {
          const geo = new THREE.BoxGeometry(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
          // +x 面（正面）の UV を壁全体の位置に合わせる（窓の絵がずれないように）
          const uv = geo.attributes.uv as THREE.BufferAttribute;
          const pos = geo.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < 4; i++) {
            const z = pos.getZ(i) + (a[2] + b[2]) / 2;
            const y = pos.getY(i) + (a[1] + b[1]) / 2;
            uv.setXY(i, (o.max[2] - z) / (o.max[2] - o.min[2]), y / (o.max[1] - o.min[1]));
          }
          const m = new THREE.Mesh(geo, [frontMat, edgeMat, edgeMat, edgeMat, edgeMat, edgeMat]);
          m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
          m.castShadow = true;
          m.receiveShadow = true;
          this.scene.add(m);
        }
        this.scene.add(cardboardBox([o.min[0], 0, o.min[2]], [o.min[0] + 18, o.max[1], o.max[2]], 'school'));
        // 教室の床と窓枠（手元の雰囲気）
        const floor = new THREE.Mesh(new THREE.BoxGeometry(4, 0.15, 6), new THREE.MeshStandardMaterial({ color: 0x9a7650, roughness: 0.8 }));
        floor.position.set(x0 - 2, hole.y0 - 0.075, 0);
        floor.receiveShadow = true;
        const sill = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 3.2), new THREE.MeshStandardMaterial({ color: 0xece5d6, roughness: 0.6 }));
        sill.position.set(x0 - 0.22, hole.y0 + 0.04, 0);
        sill.receiveShadow = true;
        this.scene.add(floor, sill);
      } else if (o.kind === 'tree') {
        this.scene.add(cardboardTree(o.min, o.max));
      } else if (o.kind === 'gym') {
        this.scene.add(cardboardBox(o.min, o.max, 'gym'));
      } else if (o.kind === 'podium') {
        this.scene.add(cardboardBox(o.min, o.max, 'podium'));
      } else if (o.kind === 'shop') {
        this.scene.add(cardboardBox(o.min, o.max, 'shop', shopIdx++));
      } else {
        this.scene.add(cardboardBox(o.min, o.max, 'plain'));
      }
    }
  }

  private buildHeatSources(): void {
    this.stage.heatSources.forEach((s, idx) => {
      if (s.kind === 'incinerator') {
        this.scene.add(cardboardIncinerator(s.pos));
      } else if (s.kind === 'asphalt') {
        const pad = new THREE.Mesh(new THREE.CircleGeometry(s.radius * 0.9, 40), new THREE.MeshStandardMaterial({ color: 0x4b4b50, roughness: 0.55 }));
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(s.pos[0], 0.04, s.pos[2]);
        pad.receiveShadow = true;
        this.scene.add(pad);
      } else if (s.kind === 'vent') {
        this.scene.add(cardboardVent(s.pos));
      }
      for (let k = 0; k < 3; k++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1, 0.035, 6, 40),
          new THREE.MeshBasicMaterial({ color: PHYSICS, transparent: true, opacity: 0, depthWrite: false }),
        );
        ring.rotation.x = Math.PI / 2;
        this.scene.add(ring);
        this.rings.push({ mesh: ring, srcIndex: idx, phase: k / 3 });
      }
    });
  }
}
