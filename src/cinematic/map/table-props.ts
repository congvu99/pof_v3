import {
  AdditiveBlending,
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  Color,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  Points,
  PointsMaterial,
  RepeatWrapping,
  SpotLight,
  type CanvasTexture,
  type Scene,
  type Texture,
} from 'three';
import { rng } from '../math';
import { convertLegacyIntensity, legacyIntensity, paintTexture } from '../three-utils';

const TABLE_SIZE = 700;
const WOOD_REPEAT = 5;

function makeWoodTexture(): CanvasTexture {
  const texture = paintTexture(512, 512, (g) => {
    const r = rng(12);
    g.fillStyle = '#3a2415';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 520; i++) {
      g.strokeStyle = `rgba(${r() > 0.5 ? '18,9,3' : '96,60,30'},${0.05 + r() * 0.12})`;
      g.lineWidth = 0.6 + r() * 2.4;
      const y = r() * 512;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(170, y + (r() - 0.5) * 14, 340, y + (r() - 0.5) * 14, 512, y);
      g.stroke();
    }
    // khe ghép giữa các tấm ván
    for (let k = 1; k < 4; k++) {
      g.fillStyle = 'rgba(8,4,1,.6)';
      g.fillRect(0, k * 128 - 1.5, 512, 3);
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(WOOD_REPEAT, WOOD_REPEAT);
  return texture;
}

/** Mặt bàn gỗ dưới tấm hải đồ. */
export function createTable(): Mesh {
  const table = new Mesh(
    new PlaneGeometry(TABLE_SIZE, TABLE_SIZE),
    new MeshStandardMaterial({ map: makeWoodTexture(), roughness: 0.6, metalness: 0.05 }),
  );
  table.rotation.x = -Math.PI / 2;
  table.position.y = -0.25;
  table.receiveShadow = true;
  return table;
}

/*
 * Cường độ đèn theo bản xem thử (three r128) đổi sang đơn vị vật lý của bản mới,
 * giữ độ sáng bằng cũ ở khoảng cách tới vùng chính của cảnh.
 */
const LAMP_POWER = convertLegacyIntensity({
  intensity: 1.9,
  distance: 460,
  decay: 1.1,
  referenceDistance: 115,
  newDecay: 0.4,
});
const LAMP_DECAY = 0.4;
const WARM_POWER = convertLegacyIntensity({
  intensity: 1.7,
  distance: 190,
  decay: 1.5,
  referenceDistance: 30,
  newDecay: 0.5,
});
const WARM_DECAY = 0.5;
/** Độ nhạy của đèn chính và ánh nến với dao động ngọn lửa. */
const LAMP_FLICKER = 0.6;
const WARM_FLICKER = 2.2;
export const SHADOW_MAP_SIZE = 2048;

/** Đèn chính đặt phía trước bên trái để mặt giấy dựng hướng về máy quay được rọi sáng, bóng đổ dài ra sau. */
export class TableLights {
  readonly lamp = new SpotLight(0xffc48c, LAMP_POWER, 460, 0.8, 1, LAMP_DECAY);
  private readonly warm = new PointLight(0xff8a3c, WARM_POWER, 190, WARM_DECAY);

  constructor(scene: Scene, candle: [number, number]) {
    const lamp = this.lamp;
    lamp.position.set(-70, 62, 58);
    lamp.target.position.set(6, 0, -10);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
    lamp.shadow.camera.near = 20;
    lamp.shadow.camera.far = 340;
    lamp.shadow.bias = -0.0012;
    lamp.shadow.radius = 4;
    this.warm.position.set(candle[0], 16, candle[1]);
    scene.add(lamp, lamp.target, this.warm, new AmbientLight(0x26344a, legacyIntensity(0.6)));
  }

  /** Bóng đổ có thể tắt ở bậc chất lượng thấp. */
  setShadows(enabled: boolean): void {
    this.lamp.castShadow = enabled;
  }

  update(flick: number): void {
    this.lamp.intensity = LAMP_POWER * (1 + flick * LAMP_FLICKER);
    this.warm.intensity = WARM_POWER * (1 + flick * WARM_FLICKER);
  }
}

/** Độ dao động ánh nến: tổng ba sóng sin lệch nhịp cho cảm giác chập chờn tự nhiên. */
export const candleFlicker = (now: number): number =>
  0.07 * Math.sin(now * 9.3) + 0.05 * Math.sin(now * 23.7) + 0.04 * Math.sin(now * 4.1);

const DUST_COUNT = 220;
/** Bụi trôi sang phải rồi quay vòng về mép trái của vùng này. */
const DUST_HALF_WIDTH = 65;

/** Bụi lơ lửng trong luồng sáng của đèn. */
export class Dust {
  readonly points: Points;
  private readonly positions = new Float32Array(DUST_COUNT * 3);

  constructor(glow: Texture) {
    const r = rng(9);
    for (let i = 0; i < DUST_COUNT; i++) {
      this.positions[i * 3] = (r() - 0.5) * 130;
      this.positions[i * 3 + 1] = 2 + r() * 42;
      this.positions[i * 3 + 2] = -55 + r() * 100;
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(this.positions, 3));
    this.points = new Points(
      geo,
      new PointsMaterial({
        map: glow,
        size: 0.85,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: AdditiveBlending,
        color: new Color(1.6, 1.15, 0.7),
      }),
    );
  }

  /** dtScale: số khung hình 60 fps tương ứng với khoảng thời gian vừa trôi, để bụi trôi đều ở mọi tốc độ khung hình. */
  update(now: number, dtScale: number): void {
    const p = this.positions;
    for (let i = 0; i < DUST_COUNT; i++) {
      p[i * 3] = p[i * 3]! + (0.012 + 0.008 * Math.sin(now + i)) * dtScale;
      p[i * 3 + 1] = p[i * 3 + 1]! + 0.006 * Math.sin(now * 0.6 + i * 1.7) * dtScale;
      if (p[i * 3]! > DUST_HALF_WIDTH) p[i * 3] = -DUST_HALF_WIDTH;
    }
    this.points.geometry.attributes.position!.needsUpdate = true;
  }
}
