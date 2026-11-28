import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Points,
  PointsMaterial,
  type Texture,
  type Vector3,
} from 'three';
import { rng } from '../math';

const GLINT_COUNT = 260;
/** Đốm tắt được giấu xuống dưới mặt nước thay vì đổi độ trong, để giữ một draw call. */
const HIDDEN_Y = -5;
const LIT_Y = 0.35;
const LIT_THRESHOLD = 0.55;

/** Ánh lấp lánh trên mặt nước dọc vệt nắng, chớp tắt ngẫu nhiên. */
export class Glints {
  readonly points: Points;
  private readonly positions = new Float32Array(GLINT_COUNT * 3);
  private readonly seeds: [number, number, number, number][] = [];

  constructor(glow: Texture) {
    const r = rng(17);
    for (let i = 0; i < GLINT_COUNT; i++) this.seeds.push([r(), r(), r(), r()]);
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(this.positions, 3));
    this.points = new Points(
      geo,
      new PointsMaterial({
        map: glow,
        size: 1.1,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        color: new Color(2.4, 1.6, 0.8),
        fog: false,
      }),
    );
    this.points.frustumCulled = false;
  }

  update(now: number, camera: Vector3, sunDir: Vector3): void {
    const len = Math.hypot(sunDir.x, sunDir.z);
    const hx = sunDir.x / len;
    const hz = sunDir.z / len;
    this.seeds.forEach(([a, b, c, d], i) => {
      const dist = 30 + b * b * 420;
      const side = (a - 0.5) * (10 + dist * 0.16);
      const lit = Math.sin(now * (3 + c * 5) + d * 40) > LIT_THRESHOLD;
      this.positions.set(
        [camera.x + hx * dist - hz * side, lit ? LIT_Y : HIDDEN_Y, camera.z + hz * dist + hx * side],
        i * 3,
      );
    });
    this.points.geometry.attributes.position!.needsUpdate = true;
  }
}
