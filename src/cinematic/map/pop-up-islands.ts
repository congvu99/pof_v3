import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshDepthMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RGBADepthPacking,
  RingGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  type Texture,
} from 'three';
import { lerp } from '../math';
import { ARR, backOut, seg } from '../timeline';
import { createCanvas } from './chart-ink';
import { LIGHTHOUSE_FIT, makePopCanvas, POP_GROUND, POP_H, POP_LAYERS, POP_W } from './pop-up-art';

/*
 * Đảo giấy gấp: mỗi đảo là 3 lớp giấy cắt, bản lề ở chân, bật dựng lên khi tàu cập bến.
 * Toạ độ trong nhóm tính theo đơn vị bản đồ; map-scene đặt vị trí và tỉ lệ theo camera hải đồ.
 */

const LAYER_LIFT = 1.2;
const LAYER_STAGGER = 0.16;
/** Lớp giấy nằm hơi ngả về sau khi dựng xong, không đứng thẳng tuyệt đối. */
const STAND_ANGLE = -0.1;
/** Hiệu ứng đặc trưng của đảo chỉ chạy khi các lớp đã dựng gần xong. */
const FX_READY = 0.9;
/** Đảo hiện khi tiến trình bật dựng vượt mức này. */
export const POP_VISIBLE = 0.12;

type IslandFx = (now: number, up: boolean) => void;

interface PopIsland {
  group: Group;
  layers: Mesh[];
  fx?: IslandFx;
}

const fxMaterial = (color: Color) => ({
  transparent: true,
  depthWrite: false,
  blending: AdditiveBlending,
  side: DoubleSide,
  color,
});

function makeBeamTexture(): CanvasTexture {
  const [canvas, g] = createCanvas(256, 64);
  for (const dir of [-1, 1]) {
    const gr = g.createLinearGradient(128, 0, 128 + dir * 128, 0);
    gr.addColorStop(0, 'rgba(255,255,255,.85)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(128, 32);
    g.lineTo(128 + dir * 128, 0);
    g.lineTo(128 + dir * 128, 64);
    g.closePath();
    g.fill();
  }
  return new CanvasTexture(canvas);
}

/** Hải đăng: đèn và hai luồng sáng quét trong không khí. */
function lighthouseFx(island: PopIsland, glow: Texture): IslandFx {
  const beam = new Mesh(
    new PlaneGeometry(560, 120),
    new MeshBasicMaterial({ map: makeBeamTexture(), ...fxMaterial(new Color(1.5, 1.1, 0.55)) }),
  );
  beam.rotation.x = -Math.PI / 2;
  const pivot = new Group();
  pivot.add(beam);
  pivot.position.set(10.4 * LIGHTHOUSE_FIT, 150 * LIGHTHOUSE_FIT, -9);
  const lamp = new Sprite(new SpriteMaterial({ map: glow, ...fxMaterial(new Color(2.2, 1.6, 0.7)) }));
  lamp.scale.setScalar(70);
  lamp.position.copy(pivot.position);
  island.group.add(pivot, lamp);
  return (now, up) => {
    pivot.visible = lamp.visible = up;
    pivot.rotation.y = now * 0.9;
  };
}

/** Tháp tín hiệu: các vòng sóng lan ra từ đỉnh tháp, giới hạn bán kính để không chạm mép khung hình. */
function signalFx(island: PopIsland): IslandFx {
  const rings = [0, 1, 2].map(() => {
    const m = new Mesh(new RingGeometry(0.93, 1, 56), new MeshBasicMaterial(fxMaterial(new Color(2.2, 0.55, 0.3))));
    m.position.set(15.6, 166, -12);
    island.group.add(m);
    return m;
  });
  return (now, up) =>
    rings.forEach((m, k) => {
      const p = (now * 0.5 + k / 3) % 1;
      m.visible = up;
      m.scale.setScalar(10 + p * 80);
      m.material.opacity = (1 - p) * 0.8;
    });
}

/** Rương báu: ánh lấp lánh. */
function treasureFx(island: PopIsland, glow: Texture): IslandFx {
  const sparks = [0, 1, 2, 3].map((k) => {
    const s = new Sprite(new SpriteMaterial({ map: glow, ...fxMaterial(new Color(2, 1.5, 0.6)) }));
    s.position.set(-26 + k * 20, 78 + (k % 2) * 20, 10);
    island.group.add(s);
    return s;
  });
  return (now, up) =>
    sparks.forEach((s, k) => {
      const p = 0.5 + 0.5 * Math.sin(now * 3.2 + k * 1.7);
      s.visible = up;
      s.scale.setScalar(10 + 26 * p);
      s.material.opacity = 0.35 + 0.65 * p;
    });
}

function buildIsland(geo: PlaneGeometry, index: number): PopIsland {
  const group = new Group();
  const layers = POP_LAYERS[index]!.map((def, k) => {
    const texture = new CanvasTexture(makePopCanvas(def.draw));
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    const mesh = new Mesh(
      geo,
      new MeshStandardMaterial({
        map: texture,
        alphaTest: 0.5,
        side: DoubleSide,
        roughness: 0.92,
        emissive: 0xffffff,
        emissiveMap: texture,
        emissiveIntensity: 0.1,
      }),
    );
    // bóng đổ theo hình cắt chứ không theo cả tấm chữ nhật
    mesh.customDepthMaterial = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map: texture, alphaTest: 0.5 });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.set(0, 1 + k * LAYER_LIFT, def.z);
    group.add(mesh);
    return mesh;
  });
  group.visible = false;
  return { group, layers };
}

export class PopUpIslands {
  readonly group = new Group();
  private readonly islands: PopIsland[];

  constructor(glow: Texture) {
    const geo = new PlaneGeometry(POP_W, POP_H);
    geo.translate(0, POP_H / 2 - POP_GROUND, 0);
    this.islands = POP_LAYERS.map((_, i) => buildIsland(geo, i));
    this.islands[1]!.fx = lighthouseFx(this.islands[1]!, glow);
    this.islands[2]!.fx = signalFx(this.islands[2]!);
    this.islands[3]!.fx = treasureFx(this.islands[3]!, glow);
    this.islands.forEach((island) => this.group.add(island.group));
  }

  get count(): number {
    return this.islands.length;
  }

  /** Tiến trình bật dựng của đảo i tại t: bắt đầu ngay trước khi tàu cập bến. */
  static reveal(t: number, i: number): number {
    const arrive = ARR[i + 1]!;
    return seg(t, arrive - 0.5, arrive + 1.3);
  }

  /** Đặt đảo i; visible = false khi đảo nằm ngoài khung hình hoặc chưa tới lượt. */
  place(i: number, visible: boolean, x: number, z: number, scale: number): Group {
    const group = this.islands[i]!.group;
    group.visible = visible;
    if (visible) {
      group.position.set(x, 0.05, z);
      group.scale.setScalar(scale);
    }
    return group;
  }

  /** Từng lớp bật dựng lệch nhịp nhau. */
  animate(i: number, t: number, now: number): void {
    const island = this.islands[i]!;
    if (!island.group.visible) return;
    const rev = PopUpIslands.reveal(t, i);
    island.layers.forEach((m, k) => {
      const f = backOut(seg(rev, 0.2 + k * LAYER_STAGGER, 0.68 + k * LAYER_STAGGER));
      m.rotation.x = lerp(-Math.PI / 2, STAND_ANGLE, f);
    });
    island.fx?.(now, rev > FX_READY);
  }
}
