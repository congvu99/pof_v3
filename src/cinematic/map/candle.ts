import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Vector2,
  type BufferGeometry,
  type Material,
  type Texture,
} from 'three';
import { rng, TAU } from '../math';
import { createCanvas } from './chart-ink';

/** Hồ sơ tiện (lathe) dạng cặp [bán kính, độ cao]. */
export const lathe = (pts: [number, number][], segments: number): LatheGeometry =>
  new LatheGeometry(
    pts.map(([x, y]) => new Vector2(x, y)),
    segments,
  );

export type Instance = [number, number, number, number, number, number];

/** Nhiều bản sao cùng geometry, mỗi bản có vị trí và tỉ lệ riêng. */
export function instancedMesh(geo: BufferGeometry, mat: Material, list: Instance[]): InstancedMesh {
  const mesh = new InstancedMesh(geo, mat, list.length);
  const dummy = new Object3D();
  list.forEach((q, i) => {
    dummy.position.set(q[0], q[1], q[2]);
    dummy.scale.set(q[3], q[4], q[5]);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.castShadow = true;
  return mesh;
}

/** Đáy cây nến nằm trên đĩa đồng ở độ cao này. */
const WAX_BASE = 2.4;
/** Miệng nến bắt đầu lõm lệch từ độ cao này (tính từ đáy nến). */
const RIM_START = 2.9;
const FLAME_W = 2.3;
const FLAME_H = 5;
const HALO_OPACITY = 0.5;

function makeFlameTexture(): CanvasTexture {
  const [canvas, g] = createCanvas(64, 128);
  g.filter = 'blur(2.5px)';
  g.beginPath();
  g.moveTo(32, 6);
  g.bezierCurveTo(44, 42, 54, 74, 50, 96);
  g.bezierCurveTo(47, 120, 17, 120, 14, 96);
  g.bezierCurveTo(10, 74, 20, 42, 32, 6);
  g.closePath();
  const gr = g.createLinearGradient(0, 6, 0, 118);
  gr.addColorStop(0, 'rgba(255,150,40,0)');
  gr.addColorStop(0.18, 'rgba(255,170,60,.9)');
  gr.addColorStop(0.55, 'rgba(255,232,170,1)');
  gr.addColorStop(0.86, 'rgba(255,190,90,1)');
  gr.addColorStop(1, 'rgba(90,130,255,.9)');
  g.fillStyle = gr;
  g.fill();
  g.beginPath();
  g.ellipse(32, 88, 9, 20, 0, 0, TAU);
  g.fillStyle = 'rgba(255,255,240,.95)';
  g.fill();
  return new CanvasTexture(canvas);
}

/** Thân nến đã cháy còn một nửa, miệng lõm lệch. */
function buildWax(mat: Material): Mesh {
  const wax = new Mesh(
    lathe(
      [
        [0, 0],
        [1.95, 0],
        [2.02, 0.5],
        [1.86, 3],
        [1.98, 4.2],
        [1.72, 4.7],
        [1.2, 4.5],
        [0.55, 4.05],
        [0, 3.95],
      ],
      30,
    ),
    mat,
  );
  wax.position.y = WAX_BASE;
  const pos = wax.geometry.attributes.position!;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y <= RIM_START) continue;
    const an = Math.atan2(pos.getZ(i), pos.getX(i));
    pos.setY(i, y + ((y - RIM_START) / 1.8) * (0.6 * Math.sin(an * 2 + 0.6) + 0.3 * Math.sin(an * 5 + 1)));
  }
  wax.geometry.computeVertexNormals();
  return wax;
}

/** Sáp chảy thành dòng dọc thân nến; sáp đọng trên đĩa và dưới chân đĩa tách riêng, dẹt và sẫm hơn. */
function waxDrips(): { drips: Instance[]; pools: Instance[] } {
  const r = rng(44);
  const drips: Instance[] = [];
  const pools: Instance[] = [];
  for (let k = 0; k < 9; k++) {
    const an = k * 0.72 + r() * 0.3;
    const len = 1.2 + r() * 3.4;
    const top = 6.9 + 0.5 * Math.sin(an * 2 + 0.6);
    const cx = Math.cos(an) * 1.98;
    const cz = Math.sin(an) * 1.98;
    drips.push([cx, top - len / 2, cz, 0.3, len / 2, 0.28], [cx * 1.04, top - len, cz * 1.04, 0.4, 0.5, 0.38]);
    if (len > 3.6) pools.push([cx * 1.5, 2.5, cz * 1.5, 1.1 + r() * 0.6, 0.12, 0.9 + r() * 0.6]);
  }
  for (let k = 0; k < 5; k++) {
    const an = r() * TAU;
    const rad = 2.3 + r() * 1.1;
    pools.push([Math.cos(an) * rad, 0.74, Math.sin(an) * rad, 0.8 + r() * 0.9, 0.1, 0.7 + r() * 0.8]);
  }
  return { drips, pools };
}

/** Cây nến trên đĩa đồng có quai, ngọn lửa và quầng sáng chập chờn. */
export class Candle {
  readonly group = new Group();
  private readonly flame: Sprite;
  private readonly halo: Sprite;

  constructor(brass: Material, glow: Texture) {
    const waxMat = new MeshStandardMaterial({
      color: 0x7e6a44,
      roughness: 0.6,
      emissive: 0x7a3a10,
      emissiveIntensity: 0.1,
    });
    const poolMat = new MeshStandardMaterial({
      color: 0x5a4a2e,
      roughness: 0.5,
      emissive: 0x4a2208,
      emissiveIntensity: 0.06,
    });
    const pan = new Mesh(
      lathe(
        [
          [0, 0],
          [4.6, 0],
          [5.5, 0.5],
          [5.7, 1.2],
          [5.3, 1.2],
          [4.7, 0.65],
          [1.7, 0.65],
          [1.55, 1.7],
          [2.15, 1.9],
          [2.15, 2.4],
          [0, 2.4],
        ],
        36,
      ),
      brass,
    );
    const grip = new Mesh(new TorusGeometry(1.5, 0.28, 8, 22), brass);
    grip.position.set(6.6, 1.3, 0);
    const wax = buildWax(waxMat);
    const { drips, pools } = waxDrips();
    const drop = new SphereGeometry(1, 12, 10);
    const wick = new Mesh(new CylinderGeometry(0.07, 0.09, 1, 6), new MeshBasicMaterial({ color: 0x0a0806 }));
    wick.position.set(0.05, 7, 0);
    wick.rotation.z = -0.18;
    this.flame = new Sprite(
      new SpriteMaterial({
        map: makeFlameTexture(),
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        color: new Color(2.4, 1.9, 1.3),
      }),
    );
    this.flame.center.set(0.5, 0.08);
    this.flame.position.y = 7.35;
    this.flame.scale.set(FLAME_W, FLAME_H, 1);
    this.halo = new Sprite(
      new SpriteMaterial({
        map: glow,
        transparent: true,
        opacity: HALO_OPACITY,
        depthWrite: false,
        blending: AdditiveBlending,
        color: new Color(1.3, 0.62, 0.2),
      }),
    );
    this.halo.scale.setScalar(11);
    this.halo.position.y = 9.4;
    pan.castShadow = wax.castShadow = grip.castShadow = true;
    pan.receiveShadow = true;
    this.group.add(pan, grip, wax, instancedMesh(drop, waxMat, drips), instancedMesh(drop, poolMat, pools));
    this.group.add(wick, this.flame, this.halo);
  }

  /** flick: độ dao động ánh nến (quanh 0) dùng chung với đèn. */
  update(now: number, flick: number): void {
    this.flame.scale.set(FLAME_W * (1 + flick * 0.8), FLAME_H * (1 + flick * 1.8), 1);
    this.flame.material.rotation = Math.sin(now * 6.1) * 0.05;
    this.halo.material.opacity = HALO_OPACITY * (1 + flick * 2);
  }
}
