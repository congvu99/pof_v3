import type { RenderSettings } from './engine';

/**
 * Các bậc chất lượng, từ cao xuống thấp. Bậc giữa giảm số điểm ảnh vẽ; bậc thấp bỏ thêm bóng đổ và bloom.
 * Số đo trên Intel UHD 630 ở 1280×740 khi cảnh hải đồ chạy liên tục: ~36, ~39, ~46 fps.
 */
export const QUALITY_TIERS: readonly RenderSettings[] = [
  { pixelRatioCap: 1.5, maxRenderWidth: 1600, shadows: true, bloom: true },
  { pixelRatioCap: 1, maxRenderWidth: 1120, shadows: true, bloom: true },
  { pixelRatioCap: 1, maxRenderWidth: 960, shadows: false, bloom: false },
];

/** Máy ít nhân hoặc ít bộ nhớ bắt đầu ở bậc giữa. */
const LOW_END_CORES = 4;
const LOW_END_MEMORY_GB = 4;
/** Đo fps trung bình theo từng cửa sổ; cửa sổ nào dưới ngưỡng thì hạ một bậc. */
const WINDOW_SECONDS = 2;
const MIN_FPS = 45;
/** Bỏ qua các khung hình đầu và ngay sau khi đổi bậc vì còn biên dịch shader, cấp phát lại bộ đệm. */
const WARMUP_FRAMES = 10;

export function initialTier(): number {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency ?? LOW_END_CORES + 1;
  const memory = nav.deviceMemory ?? LOW_END_MEMORY_GB + 1;
  return cores <= LOW_END_CORES || memory <= LOW_END_MEMORY_GB ? 1 : 0;
}

/**
 * Theo dõi fps suốt phiên (cảnh hải đồ nặng hơn đoạn mở đầu nhiều) và hạ bậc khi máy không theo kịp.
 * Chỉ hạ, không nâng lại, để hình không nhảy qua lại giữa hai bậc.
 */
export class QualityProbe {
  private frames = 0;
  private elapsed = 0;
  private warmup = WARMUP_FRAMES;

  constructor(
    private tier: number,
    private readonly apply: (settings: RenderSettings) => void,
  ) {}

  get settings(): RenderSettings {
    return QUALITY_TIERS[this.tier]!;
  }

  get currentTier(): number {
    return this.tier;
  }

  /** Gọi mỗi khung hình với dt (giây). */
  sample(dt: number): void {
    if (this.tier >= QUALITY_TIERS.length - 1) return;
    if (this.warmup > 0) {
      this.warmup--;
      return;
    }
    this.frames++;
    this.elapsed += dt;
    if (this.elapsed < WINDOW_SECONDS) return;
    const fps = this.frames / this.elapsed;
    this.frames = 0;
    this.elapsed = 0;
    if (fps >= MIN_FPS) return;
    this.tier++;
    this.warmup = WARMUP_FRAMES;
    this.apply(this.settings);
  }
}
