import { afterEach, describe, expect, it, vi } from 'vitest';
import { ScrollTimeline } from '../../src/cinematic/scroll-sync';

const VIEWPORT_H = 1000;

/** Giả lập section: chỉ cần data-scene-hold và vị trí mép trên trong trang. */
function fakeSection(top: number, hold: number): HTMLElement {
  return {
    dataset: { sceneHold: String(hold) },
    getBoundingClientRect: () => ({ top }) as DOMRect,
  } as unknown as HTMLElement;
}

function stubPage(pageHeight: number): void {
  vi.stubGlobal('window', { innerHeight: VIEWPORT_H, scrollY: 0 });
  vi.stubGlobal('document', { documentElement: { scrollHeight: pageHeight } });
}

describe('ScrollTimeline', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('đầu trang: phim dừng ở mốc của section đầu', () => {
    stubPage(4000);
    const timeline = new ScrollTimeline([fakeSection(0, 4.6), fakeSection(1000, 19)]);
    expect(timeline.holdAt(0)).toBe(4.6);
  });

  it('chọn section có mép trên đã qua giữa màn hình, không nội suy theo pixel', () => {
    stubPage(4000);
    const timeline = new ScrollTimeline([fakeSection(0, 4.6), fakeSection(1500, 19), fakeSection(2500, 26)]);
    // mốc thứ hai ở scroll = 1500 - 500 = 1000, mốc thứ ba ở 2000
    expect(timeline.holdAt(999)).toBe(4.6);
    expect(timeline.holdAt(1000)).toBe(19);
    expect(timeline.holdAt(1999)).toBe(19);
    expect(timeline.holdAt(2000)).toBe(26);
  });

  it('section cuối quá thấp vẫn được chọn khi cuộn hết trang', () => {
    stubPage(3000);
    const timeline = new ScrollTimeline([fakeSection(0, 4.6), fakeSection(2900, 85)]);
    // mép trên 2900 - 500 vượt maxScroll 2000, nên mốc bị kéo về 2000
    expect(timeline.holdAt(2000)).toBe(85);
    expect(timeline.holdAt(99999)).toBe(85);
  });

  it('bỏ qua section không có mốc hợp lệ; trang không có section trả null', () => {
    stubPage(2000);
    const broken = { dataset: {}, getBoundingClientRect: () => ({ top: 0 }) } as unknown as HTMLElement;
    const timeline = new ScrollTimeline([fakeSection(0, 4.6), broken, fakeSection(800, 19)]);
    expect([0, 299, 300, 1000].map((y) => timeline.holdAt(y))).toEqual([4.6, 4.6, 19, 19]);
    expect(new ScrollTimeline([]).holdAt(0)).toBeNull();
  });
});
