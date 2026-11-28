import {
  BufferAttribute,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  TorusGeometry,
  type BufferGeometry,
  type ColorRepresentation,
  type Material,
} from 'three';
import { clamp, lerp, TAU } from '../math';
import { ease, PLAN0, PLAN1, seg } from '../timeline';
import { lathe } from './candle';
import { INK_LEVEL } from './desk-items';

/*
 * Bút lông: cán trúc có đốt, khâu sừng, chùm lông thon nhọn đẫm mực ở đầu.
 * Gốc toạ độ đặt tại đầu bút để dễ đặt bút chạm mặt giấy.
 */

const TUFT_LEN = 5.6;
const HAIR = [0.56, 0.43, 0.27] as const;
const INKED = [0.012, 0.012, 0.018] as const;
/** Bước lượng tử hoá độ ngấm mực, tránh cập nhật màu đỉnh mỗi khung hình. */
const INK_STEPS = 20;
const BRUSH_SCALE = 1.2;

/** Các mốc t của động tác bút: nhấc khỏi nghiên, chấm mực hai lần, vạch tuyến, gác lại lên mép nghiên. */
const LIFT_START = 14;
const DIP_START = 14.6;
const DIP_END = 15.3;
const INK_SOAKED = 15.25;
const REST_AGAIN = 19.5;
/** Độ cao đầu bút khi lướt trên mặt giấy. */
const PAPER_Y = 0.15;

export type Vec3 = [number, number, number];

/** Toạ độ trên mặt bàn (x, z) của một điểm trên hải đồ. */
export type PlanePoint = { x: number; z: number };

export interface BrushPath {
  /** Điểm đầu tuyến đường. */
  routeStart: PlanePoint;
  /** Vị trí ngòi bút đang vạch tuyến. */
  routeTip: PlanePoint;
  /** Điểm cuối tuyến đường. */
  routeEnd: PlanePoint;
}

const arc = (a: Vec3, b: Vec3, f: number, lift: number): Vec3 => [
  lerp(a[0], b[0], f),
  lerp(a[1], b[1], f) + Math.sin(Math.PI * f) * lift,
  lerp(a[2], b[2], f),
];

export class Brush {
  readonly group = new Group();
  private readonly body = new Group();
  private readonly tuftGeo: BufferGeometry;
  private readonly tuftColors: Float32Array;
  private inkedLevel = -1;
  private readonly rest: Vec3;
  private readonly dip: Vec3;

  /** ink: vị trí nghiên mực trên mặt bàn (x, z). */
  constructor(brass: Material, ink: [number, number]) {
    this.rest = [ink[0] + 5, 2.1, ink[1] + 0.6];
    this.dip = [ink[0], 5.4, ink[1]];
    this.group.add(this.body);
    this.tuftGeo = lathe(
      [
        [0.02, 0],
        [0.2, 0.6],
        [0.58, 1.8],
        [0.88, 3.2],
        [0.94, 4.2],
        [0.8, 5.2],
        [0.72, TUFT_LEN],
      ],
      18,
    );
    this.tuftColors = new Float32Array(this.tuftGeo.attributes.position!.count * 3);
    this.tuftGeo.setAttribute('color', new BufferAttribute(this.tuftColors, 3));
    this.setInked(0);
    const tuft = new Mesh(this.tuftGeo, new MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }));
    tuft.castShadow = true;
    this.body.add(tuft);
    this.buildHandle(brass);
    this.group.scale.setScalar(BRUSH_SCALE);
  }

  private part(geo: BufferGeometry, mat: Material, y: number): Mesh {
    const mesh = new Mesh(geo, mat);
    mesh.position.y = y;
    mesh.castShadow = true;
    this.body.add(mesh);
    return mesh;
  }

  private buildHandle(brass: Material): void {
    const mat = (color: ColorRepresentation, roughness: number): MeshStandardMaterial =>
      new MeshStandardMaterial({ color, roughness });
    const horn = mat(0x1c110a, 0.35);
    const node = mat(0x4e3114, 0.6);
    this.part(new CylinderGeometry(0.8, 0.8, 0.32, 16), brass, 5.7);
    this.part(new CylinderGeometry(0.62, 0.76, 1.7, 16), horn, 6.7);
    this.part(new CylinderGeometry(0.52, 0.6, 17, 14), mat(0x7c4f22, 0.5), 16.05);
    for (const y of [10.4, 14.8, 19.4]) this.part(new CylinderGeometry(0.67, 0.67, 0.24, 14), node, y);
    this.part(new CylinderGeometry(0.58, 0.58, 1.1, 14), horn, 25.1);
    this.part(new TorusGeometry(0.62, 0.1, 6, 16), mat(0x8e2a1c, 0.6), 26.1).castShadow = false;
  }

  /** Tô màu chùm lông: mực ngấm từ đầu bút lên dần theo level (0 = lông sạch, 1 = đẫm mực). */
  private setInked(level: number): void {
    const q = Math.round(level * INK_STEPS) / INK_STEPS;
    if (q === this.inkedLevel) return;
    this.inkedLevel = q;
    const front = q * 0.98 - 0.2;
    const pos = this.tuftGeo.attributes.position!;
    for (let i = 0; i < pos.count; i++) {
      const f = ease(clamp((pos.getY(i) / TUFT_LEN - front) / 0.2));
      for (let k = 0; k < 3; k++) this.tuftColors[i * 3 + k] = lerp(INKED[k]!, HAIR[k]!, f);
    }
    this.tuftGeo.attributes.color!.needsUpdate = true;
  }

  /** Vị trí đầu bút và độ nằm (1 = gác trên nghiên, 0 = cầm dựng) tại t. */
  private pose(t: number, now: number, path: BrushPath): { tip: Vec3; lay: number } {
    if (t >= LIFT_START && t < DIP_START) {
      const f = ease(seg(t, LIFT_START, DIP_START));
      return { tip: arc(this.rest, this.dip, f, 2.5), lay: 1 - f };
    }
    if (t >= DIP_START && t < DIP_END) {
      // chấm mực hai lần, đầu bút xoay vòng nhỏ trong nghiên
      const dip = 0.5 - 0.5 * Math.cos(((t - DIP_START) / (DIP_END - DIP_START)) * TAU * 2);
      const tip: Vec3 = [
        this.dip[0] + Math.sin(t * 9) * 0.8 * dip,
        lerp(this.dip[1], INK_LEVEL + 0.2, dip),
        this.dip[2] + Math.cos(t * 9) * 0.8 * dip,
      ];
      return { tip, lay: 0 };
    }
    if (t >= DIP_END && t < PLAN0) {
      const s = path.routeStart;
      return { tip: arc(this.dip, [s.x, PAPER_Y, s.z], ease(seg(t, DIP_END, PLAN0)), 5), lay: 0 };
    }
    if (t >= PLAN0 && t < PLAN1) {
      const q = path.routeTip;
      return { tip: [q.x, PAPER_Y + Math.abs(Math.sin(now * 13)) * 0.14, q.z], lay: 0 };
    }
    if (t >= PLAN1 && t < REST_AGAIN) {
      const e = path.routeEnd;
      const f = ease(seg(t, PLAN1, REST_AGAIN));
      return { tip: arc([e.x, PAPER_Y, e.z], this.rest, f, 7), lay: f };
    }
    return { tip: this.rest, lay: 1 };
  }

  update(t: number, now: number, path: BrushPath): void {
    const { tip, lay } = this.pose(t, now, path);
    this.group.position.set(tip[0], tip[1], tip[2]);
    this.body.rotation.set(lerp(0.32, 0, lay), 0, lerp(-0.5, -1.63, lay));
    this.setInked(seg(t, DIP_START, INK_SOAKED));
  }
}
