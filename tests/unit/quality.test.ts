import { describe, expect, it, vi } from 'vitest';
import { QUALITY_TIERS, QualityProbe } from '../../src/cinematic/quality';

const FRAME_60 = 1 / 60;
const FRAME_30 = 1 / 30;

function feed(probe: QualityProbe, dt: number, seconds: number): void {
  for (let s = 0; s < seconds; s += dt) probe.sample(dt);
}

describe('QualityProbe', () => {
  it('giữ nguyên bậc khi máy chạy đủ 60 fps', () => {
    const apply = vi.fn();
    const probe = new QualityProbe(0, apply);
    feed(probe, FRAME_60, 10);
    expect(apply).not.toHaveBeenCalled();
    expect(probe.currentTier).toBe(0);
  });

  it('hạ một bậc khi fps dưới ngưỡng, kể cả lúc cảnh nặng đến muộn', () => {
    const apply = vi.fn();
    const probe = new QualityProbe(0, apply);
    feed(probe, FRAME_60, 6);
    feed(probe, FRAME_30, 2.5);
    expect(apply).toHaveBeenCalledTimes(1);
    expect(apply).toHaveBeenLastCalledWith(QUALITY_TIERS[1]);
  });

  it('không hạ quá bậc thấp nhất', () => {
    const apply = vi.fn();
    const probe = new QualityProbe(0, apply);
    feed(probe, FRAME_30, 30);
    expect(probe.currentTier).toBe(QUALITY_TIERS.length - 1);
    expect(apply).toHaveBeenCalledTimes(QUALITY_TIERS.length - 1);
  });
});
