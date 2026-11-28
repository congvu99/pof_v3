import {
  BufferGeometry,
  ConeGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  type Vector3,
} from 'three';
import { rng, TAU } from '../math';

const GULL_COUNT = 12;
/** Mấy con đầu bay gần máy quay, số còn lại lượn quanh cột buồm. */
const NEAR_COUNT = 4;

interface Gull {
  root: Group;
  left: Mesh;
  right: Mesh;
  /** Bốn số ngẫu nhiên cố định quyết định quỹ đạo và nhịp vỗ cánh. */
  seed: [number, number, number, number];
}

function buildGull(geo: BufferGeometry, body: ConeGeometry, mat: MeshBasicMaterial): Omit<Gull, 'seed'> {
  const root = new Group();
  const left = new Mesh(geo, mat);
  const right = new Mesh(geo, mat);
  right.scale.x = -1;
  const torso = new Mesh(body, mat);
  torso.rotation.x = Math.PI / 2;
  root.add(left, right, torso);
  return { root, left, right };
}

/** Đàn hải âu dạng bóng đen lượn trên nền trời. */
export class Gulls {
  readonly group = new Group();
  private readonly gulls: Gull[] = [];

  constructor() {
    const mat = new MeshBasicMaterial({ color: 0x14151c, side: DoubleSide });
    const wing = new BufferGeometry();
    wing.setAttribute(
      'position',
      new Float32BufferAttribute([0, 0, -0.35, 0, 0, 0.45, 1.7, 0.12, -0.5, 1.7, 0.12, 0.25, 3.3, 0, -0.95], 3),
    );
    wing.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
    const body = new ConeGeometry(0.28, 1.7, 5);
    const r = rng(3);
    for (let i = 0; i < GULL_COUNT; i++) {
      const gull = { ...buildGull(wing, body, mat), seed: [r(), r(), r(), r()] as Gull['seed'] };
      this.group.add(gull.root);
      this.gulls.push(gull);
    }
  }

  update(now: number, camera: Vector3, ship: Vector3): void {
    this.gulls.forEach((g, i) => {
      const [a, b, c, d] = g.seed;
      const near = i < NEAR_COUNT;
      const ang = now * (0.16 + b * 0.16) + a * TAU;
      const rad = near ? 16 + c * 14 : 26 + c * 46;
      const cx = near ? camera.x + 6 + (a - 0.5) * 30 : ship.x;
      const cz = near ? -44 - d * 40 : ship.z;
      const cy = near ? 9 + d * 9 : 30 + d * 22;
      g.root.position.set(
        cx + Math.cos(ang) * rad,
        cy + Math.sin(now * 0.7 + a * 9) * 2.4,
        cz + Math.sin(ang) * rad * 0.6,
      );
      g.root.rotation.set(0, -ang + Math.PI / 2, Math.sin(ang) * 0.3);
      g.root.scale.setScalar(near ? 0.75 : 1.25);
      const flap = Math.sin(now * (5 + b * 3) + a * 20) * 0.55;
      g.left.rotation.z = flap;
      g.right.rotation.z = -flap;
    });
  }
}
