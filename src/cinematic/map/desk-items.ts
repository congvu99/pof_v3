import {
  BoxGeometry,
  CircleGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  type CanvasTexture,
  type Material,
} from 'three';
import { TAU } from '../math';
import { vis } from '../timeline';
import { paintTexture } from '../three-utils';
import { INK } from './chart-ink';
import { lathe } from './candle';

function makeCompassFace(): CanvasTexture {
  return paintTexture(256, 256, (g) => {
    g.fillStyle = '#e6d6ac';
    g.fillRect(0, 0, 256, 256);
    g.translate(128, 128);
    g.strokeStyle = INK.ink;
    g.fillStyle = INK.ink;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, 0, 118, 0, TAU);
    g.stroke();
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(0, 0, 96, 0, TAU);
    g.stroke();
    // vạch chia độ, cứ 9 vạch có một vạch dài
    for (let k = 0; k < 72; k++) {
      g.save();
      g.rotate((k / 72) * TAU);
      g.lineWidth = k % 9 === 0 ? 3 : 1.2;
      g.beginPath();
      g.moveTo(0, -118);
      g.lineTo(0, k % 9 === 0 ? -98 : -108);
      g.stroke();
      g.restore();
    }
    // hoa gió 8 cánh: nửa tô đặc, nửa chỉ viền
    for (let k = 0; k < 8; k++) {
      g.save();
      g.rotate((k / 8) * TAU);
      const len = k % 2 ? 54 : 88;
      g.beginPath();
      g.moveTo(0, -len);
      g.lineTo(-11, -11);
      g.lineTo(0, 0);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(0, -len);
      g.lineTo(11, -11);
      g.lineTo(0, 0);
      g.closePath();
      g.stroke();
      g.restore();
    }
  });
}

/** La bàn đồng, kim rung nhẹ. */
export class Compass {
  readonly group = new Group();
  private readonly needle: Mesh;

  constructor(brass: Material) {
    const body = new Mesh(
      lathe(
        [
          [0, 0],
          [6.2, 0],
          [6.6, 0.4],
          [6.6, 1.7],
          [6.2, 2.1],
          [5.7, 2.1],
          [5.7, 1.8],
          [0, 1.8],
        ],
        44,
      ),
      brass,
    );
    body.castShadow = true;
    const face = new Mesh(
      new CircleGeometry(5.65, 44),
      new MeshStandardMaterial({ map: makeCompassFace(), roughness: 0.6 }),
    );
    face.rotation.x = -Math.PI / 2;
    face.position.y = 1.83;
    this.needle = new Mesh(
      new BoxGeometry(9.4, 0.16, 0.7),
      new MeshStandardMaterial({ color: 0x8e2a1c, roughness: 0.4 }),
    );
    this.needle.position.y = 2;
    this.group.add(body, face, this.needle);
  }

  update(now: number): void {
    this.needle.rotation.y = 0.9 + Math.sin(now * 1.3) * 0.07 + Math.sin(now * 3.1) * 0.02;
  }
}

/** Độ cao mặt mực trong nghiên. */
export const INK_LEVEL = 1.32;
/** Khoảng t bút chấm mực: gợn sóng lan trên mặt mực. */
const DIP_START = 14.6;
const DIP_PERIOD = 0.7;
const RIPPLE_FROM = 14.65;
const RIPPLE_TO = 16.1;

/** Nghiên mực và thỏi mực; mặt mực gợn sóng mỗi lần đầu bút chạm xuống. */
export class Inkstone {
  readonly group = new Group();
  private readonly ripples: Mesh<RingGeometry, MeshBasicMaterial>[];

  constructor(brass: Material) {
    const stoneMat = new MeshStandardMaterial({ color: 0x1b1a1c, roughness: 0.5, metalness: 0.1 });
    const stone = new Mesh(
      lathe(
        [
          [0, 0],
          [5.4, 0],
          [5.8, 0.4],
          [5.8, 1.5],
          [5.3, 1.8],
          [4.7, 1.8],
          [4.4, 1.2],
          [0, 1],
        ],
        40,
      ),
      stoneMat,
    );
    stone.castShadow = stone.receiveShadow = true;
    const pool = new Mesh(
      new CircleGeometry(4.5, 40),
      new MeshStandardMaterial({ color: 0x030304, roughness: 0.06, metalness: 0.6 }),
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = INK_LEVEL;
    const stick = new Mesh(new BoxGeometry(5.6, 0.9, 1.3), stoneMat);
    stick.position.set(-8.6, 0.45, 2.4);
    stick.rotation.y = 0.5;
    stick.castShadow = true;
    const band = new Mesh(new BoxGeometry(1, 0.94, 1.34), brass);
    band.position.set(-7.2, 0.45, 1.64);
    band.rotation.y = 0.5;
    this.group.add(stone, pool, stick, band);
    this.ripples = [0, 1].map(() => {
      const m = new Mesh(
        new RingGeometry(0.93, 1, 40),
        new MeshBasicMaterial({ color: 0x3a3a44, transparent: true, opacity: 0, depthWrite: false }),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.y = INK_LEVEL + 0.03;
      this.group.add(m);
      return m;
    });
  }

  update(t: number): void {
    const on = vis(t, RIPPLE_FROM, RIPPLE_TO, 0.25);
    this.ripples.forEach((m, k) => {
      const p = ((((t - DIP_START) / DIP_PERIOD + k * 0.5) % 1) + 1) % 1;
      m.visible = on > 0;
      m.scale.setScalar(0.7 + p * 3.6);
      m.material.opacity = on * (1 - p) * 0.55;
    });
  }
}
