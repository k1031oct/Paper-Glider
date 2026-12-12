import * as THREE from 'three';
import type { GliderAeroModel } from '../sim/GliderModel';

/**
 * 空力パネルから紙飛行機のメッシュを作る（見た目と物理が同じ面を共有する）。
 * エレベーター面はヒンジを軸に回せるよう別のピボットに入れる。
 */
export class GliderMesh {
  public readonly group = new THREE.Group();
  private readonly elevators: { pivot: THREE.Group; axis: THREE.Vector3 }[] = [];
  private readonly wingFlexNodes: { pivot: THREE.Group; side: number; spanFrac: number }[] = [];
  private readonly bendAxis = new THREE.Vector3(1, 0, 0);
  private readonly twistAxis = new THREE.Vector3(0, 0, 1);
  private readonly tmpBendQ = new THREE.Quaternion();
  private readonly tmpTwistQ = new THREE.Quaternion();

  constructor(model: GliderAeroModel, material: THREE.Material, edgeColor: number, edgeOpacity = 0.6) {
    const edgeMat = new THREE.LineBasicMaterial({ color: edgeColor, transparent: true, opacity: edgeOpacity });
    const halfSpan = Math.max(1e-4, model.rigidity.halfSpan);
    for (const p of model.panels) {
      const pts = p.polygon.map((v) => new THREE.Vector3(v[0], v[1], v[2]));
      const pivot = new THREE.Group();
      let offset = new THREE.Vector3();
      if (p.part === 'elevator' && p.hinge) {
        offset = new THREE.Vector3(...p.hinge.point);
        pivot.position.copy(offset);
        this.elevators.push({ pivot, axis: new THREE.Vector3(...p.hinge.axis) });
      }
      const local = pts.map((v) => v.clone().sub(offset));
      const pos: number[] = [];
      const uv: number[] = [];
      for (let i = 1; i + 1 < local.length; i++) {
        for (const v of [local[0], local[i], local[i + 1]]) {
          pos.push(v.x, v.y, v.z);
          uv.push((v.x + offset.x) * 6, (v.z + offset.z) * 6);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, material);
      pivot.add(mesh);
      const loop = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(local), edgeMat);
      pivot.add(loop);

      if (p.part !== 'keel') {
        const flexPivot = new THREE.Group();
        flexPivot.add(pivot);
        this.group.add(flexPivot);
        const side = p.centroid[2] >= 0 ? 1 : -1;
        const spanFrac = Math.min(1, Math.abs(p.centroid[2]) / halfSpan);
        this.wingFlexNodes.push({ pivot: flexPivot, side, spanFrac });
      } else {
        this.group.add(pivot);
      }
    }
  }

  public setElevator(angle: number): void {
    for (const e of this.elevators) e.pivot.quaternion.setFromAxisAngle(e.axis, -angle);
  }

  /** 翼の曲げたわみ角・ねじり角を3Dメッシュへ反映する */
  public setFlex(flexRad: number, twistRad: number): void {
    for (const node of this.wingFlexNodes) {
      this.tmpBendQ.setFromAxisAngle(this.bendAxis, -node.side * flexRad * node.spanFrac);
      this.tmpTwistQ.setFromAxisAngle(this.twistAxis, twistRad * node.spanFrac);
      node.pivot.quaternion.copy(this.tmpBendQ).multiply(this.tmpTwistQ);
    }
  }
}
