import { Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry, type CanvasTexture } from 'three';
import { rng } from '../math';
import { paintTexture } from '../three-utils';

/** Khoảng cách từ máy quay tới lớp mây, nằm trong vòm trời. */
const CLOUD_DISTANCE = 7000;
/** Tốc độ trôi của mây theo phương vị (radian mỗi giây), lớp sau trôi nhanh hơn một chút. */
const DRIFT_SPEED = 0.0016;
const DRIFT_STEP = 0.2;

/** Đám mây: phương vị (rad), độ cao (độ), bề rộng, độ đậm. */
const CLOUD_DEFS: [number, number, number, number][] = [
  [-0.95, 9, 2300, 1],
  [-0.42, 13, 2700, 1.3],
  [-0.05, 7, 2200, 0.8],
  [0.52, 11, 2500, 1.2],
  [0.86, 6.5, 2000, 0.9],
  [0.2, 17, 3300, 1.5],
  [-0.7, 19, 3600, 1.7],
];

/** Mây tích bằng nhiều đốm mờ, tô dải màu tím than ở đỉnh sang cam ở chân như được nắng sớm rọi từ dưới. */
function makeCloudTexture(): CanvasTexture {
  return paintTexture(512, 256, (g) => {
    const r = rng(77);
    for (let i = 0; i < 150; i++) {
      const x = 60 + r() * 392;
      const y = 128 + (r() - 0.5) * 90 * (1 - Math.abs(x - 256) / 300);
      const rad = 18 + r() * 52;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, 'rgba(255,255,255,.11)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    g.globalCompositeOperation = 'source-in';
    const lg = g.createLinearGradient(0, 60, 0, 200);
    lg.addColorStop(0, '#6a5a78');
    lg.addColorStop(0.55, '#d98a68');
    lg.addColorStop(1, '#ffc27a');
    g.fillStyle = lg;
    g.fillRect(0, 0, 512, 256);
  });
}

interface Cloud {
  mesh: Mesh;
  azimuth: number;
  elevation: number;
}

export class Clouds {
  readonly group = new Group();
  private readonly clouds: Cloud[];

  constructor() {
    const texture = makeCloudTexture();
    this.clouds = CLOUD_DEFS.map(([azimuth, elevationDeg, width, opacity]) => {
      const mesh = new Mesh(
        new PlaneGeometry(width, width * 0.42),
        new MeshBasicMaterial({
          map: texture,
          transparent: true,
          depthWrite: false,
          fog: false,
          opacity: Math.min(1, opacity * 0.8),
          color: new Color(1.5, 1.5, 1.5),
        }),
      );
      this.group.add(mesh);
      return { mesh, azimuth, elevation: (elevationDeg * Math.PI) / 180 };
    });
    this.update(0);
  }

  update(now: number): void {
    this.clouds.forEach((c, i) => {
      const a = c.azimuth + now * DRIFT_SPEED * (1 + i * DRIFT_STEP);
      const flat = CLOUD_DISTANCE * Math.cos(c.elevation);
      c.mesh.position.set(Math.sin(a) * flat, Math.sin(c.elevation) * CLOUD_DISTANCE, -Math.cos(a) * flat);
      c.mesh.lookAt(0, 0, 0);
    });
  }
}
