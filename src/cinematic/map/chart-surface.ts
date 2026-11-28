import { SRGBColorSpace, Texture, type MeshStandardMaterial } from 'three';
import type { ChartCamera } from './camera-path';
import { ChartCanvas, CHART_TEX_W } from './chart-canvas';

/**
 * Bản nhỏ của hải đồ khi máy quay đang chạy: vẽ và tải lên GPU một canvas 2048 px mỗi khung làm card đồ họa
 * tích hợp tụt còn ~17 fps; lúc chuyển động mắt không nhận ra độ mờ, dừng lại thì vẽ lại bản nét.
 */
const MOVING_TEX_W = 1024;
/** Khi đứng yên, hải đồ chỉ vẽ lại theo nhịp này (giây) cho sóng và ngọn hải đăng. */
const IDLE_REDRAW = 0.25;

interface Layer {
  chart: ChartCanvas;
  texture: Texture;
}

function createLayer(labels: string[], width: number, anisotropy: number): Layer {
  const chart = new ChartCanvas(labels, width);
  const texture = new Texture(chart.canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return { chart, texture };
}

/** Mặt hải đồ trên bàn: chọn bản nét hoặc bản nhỏ tùy máy quay đứng yên hay đang chạy. */
export class ChartSurface {
  private readonly sharp: Layer;
  private readonly moving: Layer;
  private material: MeshStandardMaterial | null = null;
  private last = { t: Number.NaN, x: 0, y: 0, z: 0, at: -1 };
  private sharpIsCurrent = false;

  constructor(labels: string[], anisotropy: number) {
    this.sharp = createLayer(labels, CHART_TEX_W, anisotropy);
    this.moving = createLayer(labels, MOVING_TEX_W, anisotropy);
  }

  /** Texture ban đầu cho vật liệu mặt giấy; gọi bind() sau khi tạo vật liệu. */
  get texture(): Texture {
    return this.sharp.texture;
  }

  bind(material: MeshStandardMaterial): void {
    this.material = material;
  }

  setLabels(labels: string[]): void {
    this.sharp.chart.setLabels(labels);
    this.moving.chart.setLabels(labels);
    this.last.at = -1;
  }

  update(t: number, now: number, cam: ChartCamera): void {
    const L = this.last;
    const changed = t !== L.t || cam.x !== L.x || cam.y !== L.y || cam.z !== L.z;
    if (changed) {
      this.paint(this.moving, t, now, cam);
      this.sharpIsCurrent = false;
    } else if (!this.sharpIsCurrent || L.at < 0 || now - L.at >= IDLE_REDRAW) {
      this.paint(this.sharp, t, now, cam);
      this.sharpIsCurrent = true;
    } else {
      return;
    }
    this.last = { t, x: cam.x, y: cam.y, z: cam.z, at: now };
  }

  private paint(layer: Layer, t: number, now: number, cam: ChartCamera): void {
    layer.chart.draw(t, now, cam);
    layer.texture.needsUpdate = true;
    if (this.material && this.material.map !== layer.texture) this.material.map = layer.texture;
  }

  dispose(): void {
    this.sharp.texture.dispose();
    this.moving.texture.dispose();
  }
}
