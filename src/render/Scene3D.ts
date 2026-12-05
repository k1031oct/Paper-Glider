import * as THREE from 'three';
import type { FlightSession, FlightFrame } from '../sim/FlightSession';
import { PRESETS, type PresetId } from '../sim/GliderModel';
import { CLASSROOM_WINDOW, type StageSpec } from '../sim/Stage';
import type { V3 } from '../sim/vec';
import { AirViz } from './AirViz';
import { GliderMesh } from './GliderMesh';
import { makeDotTexture, makeFacadeTexture, makeGroundTexture, makePaperTexture, makeSkyTexture } from './Textures';

export type GfxQuality = 'high' | 'low';

const CHALK = 0xf4f1ea;
const PHYSICS = 0x4cc9f0;
const DUST_COUNT_HIGH = 900;
const SHOP_COLORS = [0xd8b48a, 0xc9a2a0, 0xb8c4a2, 0xe0cfa0, 0xa9b8c9, 0xd6a77a, 0xc2b2d0, 0xd8b48a, 0xb0a090];
const DUST_COUNT_LOW = 400;

/**
 * 3D 表示：窓辺の肩越し視点（構え）→ チェイスカメラ（飛行）→ 着地点の周回（結果）。
 * 空気の場は「チョーク粉」の粒で見せる：粒は空間パケット格子の流れに乗って動くので、サーマルが立ち昇って見える。
 */
export class Scene3D {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene = new THREE.Scene();
  public readonly camera = new THREE.PerspectiveCamera(62, 1, 0.05, 1500);
  private readonly gliders: Record<PresetId, GliderMesh>;
  private readonly ghosts: Record<PresetId, GliderMesh>;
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
  /** 投擲前の気流ビュー（俯瞰＋ステージ全体の風の矢印） */
  public airView = false;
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
    this.renderer.toneMappingExposure = 1.05;

    const sky = makeSkyTexture();
    this.scene.background = sky;
    this.scene.fog = new THREE.Fog(0xe6dccb, 120, 700);

    this.scene.add(new THREE.HemisphereLight(0xf2f6ff, 0x6b5a44, 1.35));
    const sun = new THREE.DirectionalLight(0xfff0d8, 1.6);
    sun.position.set(-120, 160, 80);
    this.scene.add(sun);

    this.buildGround();
    this.buildObstacles();
    this.buildHeatSources();

    // 機体（自機・ゴースト）
    const paperTex = makePaperTexture();
    const paperMat = new THREE.MeshStandardMaterial({ map: paperTex, side: THREE.DoubleSide, roughness: 0.85, emissive: 0x222018 });
    const ghostMat = new THREE.MeshBasicMaterial({ color: PHYSICS, side: THREE.DoubleSide, transparent: true, opacity: 0.35, depthWrite: false });
    this.gliders = {
      dart: new GliderMesh(PRESETS.dart, paperMat, 0x8a8478),
      glide: new GliderMesh(PRESETS.glide, paperMat, 0x8a8478),
    };
    this.ghosts = {
      dart: new GliderMesh(PRESETS.dart, ghostMat, PHYSICS, 0.5),
      glide: new GliderMesh(PRESETS.glide, ghostMat, PHYSICS, 0.5),
    };
    for (const m of [...Object.values(this.gliders), ...Object.values(this.ghosts)]) {
      m.group.visible = false;
      this.scene.add(m.group);
    }

    // 影（地面に落ちる丸い影：高さが分かるように）
    this.shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.18, 20),
      new THREE.MeshBasicMaterial({ color: 0x2a2016, transparent: true, opacity: 0.35, depthWrite: false }),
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
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 1 ? 74 : 62;
    this.camera.updateProjectionMatrix();
  }

  public render(session: FlightSession, dt: number, ghost: FlightFrame | null, ghostPreset: PresetId | null): void {
    const b = session.body;
    for (const id of Object.keys(this.gliders) as PresetId[]) {
      this.gliders[id].group.visible = id === session.presetId;
      this.ghosts[id].group.visible = !!ghost && id === ghostPreset && session.phase !== 'aim';
    }
    const gm = this.gliders[session.presetId];
    gm.group.position.set(b.pos[0], b.pos[1], b.pos[2]);
    gm.group.quaternion.set(b.quat[1], b.quat[2], b.quat[3], b.quat[0]);
    gm.setElevator(b.elevator);
    if (ghost && ghostPreset) {
      const g = this.ghosts[ghostPreset];
      g.group.position.set(ghost.pos[0], ghost.pos[1], ghost.pos[2]);
      g.group.quaternion.set(ghost.quat[1], ghost.quat[2], ghost.quat[3], ghost.quat[0]);
      g.setElevator(ghost.elevator);
    }
    this.shadow.position.set(b.pos[0], this.groundHeightAt(b.pos) + 0.02, b.pos[2]);
    const h = Math.max(0, b.pos[1] - this.groundHeightAt(b.pos));
    (this.shadow.material as THREE.MeshBasicMaterial).opacity = 0.4 / (1 + h * 0.12);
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
    this.renderer.render(this.scene, this.camera);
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
    if (s.phase === 'aim' && this.airView) {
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
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(290, 200), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
    yard.rotation.x = -Math.PI / 2;
    yard.position.set(145, 0, 0);
    this.scene.add(yard);
    // 商店街の通り（アスファルト）と歩道
    const street = new THREE.Mesh(new THREE.PlaneGeometry(190, 200), new THREE.MeshStandardMaterial({ color: 0x8f8a80, roughness: 0.95 }));
    street.rotation.x = -Math.PI / 2;
    street.position.set(385, 0, 0);
    this.scene.add(street);
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(190, 0.4), new THREE.MeshBasicMaterial({ color: CHALK }));
    lane.rotation.x = -Math.PI / 2;
    lane.position.set(385, 0.02, 0);
    this.scene.add(lane);
    const field = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ color: 0x7d8f5a, roughness: 1 }));
    field.rotation.x = -Math.PI / 2;
    field.position.set(200, -0.05, 0);
    this.scene.add(field);
  }

  private chalkBox(min: V3, max: V3, mat: THREE.Material): THREE.Group {
    const g = new THREE.Group();
    const size = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
    const geo = new THREE.BoxGeometry(size[0], size[1], size[2]);
    const m = new THREE.Mesh(geo, mat);
    g.add(m);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: CHALK, transparent: true, opacity: 0.7 }));
    g.add(edges);
    g.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    return g;
  }

  private buildObstacles(): void {
    const facade = makeFacadeTexture();
    for (const o of this.stage.obstacles) {
      if (o.kind === 'school') {
        // 校舎：窓のある壁（投げる窓だけ開いている）＋奥の建物
        const wallMat = new THREE.MeshStandardMaterial({ map: facade, roughness: 0.9 });
        facade.repeat.set(10, 1);
        const l = CLASSROOM_WINDOW;
        const x0 = o.max[0] - 0.3;
        const x1 = o.max[0];
        const hole = { y0: l[1] - 1.4, y1: l[1] + 1.4, z0: l[2] - 1.6, z1: l[2] + 1.6 };
        const parts: [V3, V3][] = [
          [[x0, 0, o.min[2]], [x1, hole.y0, o.max[2]]],
          [[x0, hole.y1, o.min[2]], [x1, o.max[1], o.max[2]]],
          [[x0, hole.y0, o.min[2]], [x1, hole.y1, hole.z0]],
          [[x0, hole.y0, hole.z1], [x1, hole.y1, o.max[2]]],
        ];
        for (const [a, b] of parts) this.scene.add(this.chalkBox(a, b, wallMat));
        this.scene.add(this.chalkBox([o.min[0], 0, o.min[2]], [o.min[0] + 18, o.max[1], o.max[2]], new THREE.MeshStandardMaterial({ color: 0xcfc6b4 })));
        // 教室の床と窓枠（手元の雰囲気）
        this.scene.add(this.chalkBox([x0 - 4, hole.y0 - 0.15, -3], [x0, hole.y0, 3], new THREE.MeshStandardMaterial({ color: 0x8a6a48 })));
        this.scene.add(this.chalkBox([x0 - 0.5, hole.y0, -1.6], [x0 + 0.05, hole.y0 + 0.08, 1.6], new THREE.MeshStandardMaterial({ color: 0xe8e2d4 })));
      } else if (o.kind === 'tree') {
        const cx = (o.min[0] + o.max[0]) / 2;
        const cz = (o.min[2] + o.max[2]) / 2;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 3, 8), new THREE.MeshStandardMaterial({ color: 0x6b4a2f }));
        trunk.position.set(cx, 1.5, cz);
        const crown = new THREE.Mesh(new THREE.ConeGeometry((o.max[0] - o.min[0]) / 2 + 1, o.max[1] - 2, 9), new THREE.MeshStandardMaterial({ color: 0x4f7a43, flatShading: true }));
        crown.position.set(cx, 2 + (o.max[1] - 2) / 2, cz);
        this.scene.add(trunk, crown);
      } else {
        const color = o.kind === 'gym' ? 0xb9c2c6 : o.kind === 'podium' ? 0x9a7b55 : SHOP_COLORS[o.id.length + o.min[0] % 5 | 0] ?? 0xd8b48a;
        this.scene.add(this.chalkBox(o.min, o.max, new THREE.MeshStandardMaterial({ color, roughness: 0.85 })));
      }
    }
  }

  private buildHeatSources(): void {
    this.stage.heatSources.forEach((s, idx) => {
      if (s.kind === 'incinerator') {
        const body = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 3, 12), new THREE.MeshStandardMaterial({ color: 0x7a6e62 }));
        body.position.set(s.pos[0], 1.5, s.pos[2]);
        const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 4.5, 10), new THREE.MeshStandardMaterial({ color: 0x5c534a }));
        chimney.position.set(s.pos[0], 5.2, s.pos[2]);
        this.scene.add(body, chimney);
      } else if (s.kind === 'asphalt') {
        const pad = new THREE.Mesh(new THREE.CircleGeometry(s.radius * 0.9, 32), new THREE.MeshStandardMaterial({ color: 0x4b4b50, roughness: 0.6 }));
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(s.pos[0], 0.03, s.pos[2]);
        this.scene.add(pad);
      } else if (s.kind === 'vent') {
        this.scene.add(this.chalkBox([s.pos[0] - 1.5, 0, s.pos[2] - 1.5], [s.pos[0] + 1.5, 2.5, s.pos[2] + 1.5], new THREE.MeshStandardMaterial({ color: 0x9aa3a8 })));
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
