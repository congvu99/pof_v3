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

  it('cuộn xuống: chỉ đổi cảnh khi mép trên section đã lên gần đỉnh, chữ hiện đủ', () => {
    stubPage(4000);
    const timeline = new ScrollTimeline([fakeSection(0, 4.6), fakeSection(1500, 19), fakeSection(2500, 26)]);
    // ngưỡng xuống: 1500 - 30 = 1470 và 2500 - 30 = 2470; qua giữa màn hình (1000) chưa đủ
    expect(timeline.holdAt(1000)).toBe(4.6);
    expect(timeline.holdAt(1469)).toBe(4.6);
    expect(timeline.holdAt(1470)).toBe(19);
    expect(timeline.holdAt(2469)).toBe(19);
    expect(timeline.holdAt(2470)).toBe(26);
  });

  it('cuộn lên: giữ cảnh tới khi mép trên section tụt quá giữa màn hình', () => {
    stubPage(4000);
    const timeline = new ScrollTimeline([fakeSection(0, 4.6), fakeSection(1500, 19), fakeSection(2500, 26)]);
    expect(timeline.holdAt(2470)).toBe(26);
    // ngưỡng lên: 2500 - 500 = 2000 và 1500 - 500 = 1000
    expect(timeline.holdAt(2001)).toBe(26);
    expect(timeline.holdAt(1999)).toBe(19);
    expect(timeline.holdAt(1001)).toBe(19);
    expect(timeline.holdAt(999)).toBe(4.6);
  });

  it('mở trang giữa chừng: chọn section có chữ đã hiện đủ', () => {
    stubPage(4000);
    const timeline = new ScrollTimeline([fakeSection(0, 4.6), fakeSection(1500, 19), fakeSection(2500, 26)]);
    expect(timeline.holdAt(2200)).toBe(19);
  });

  it('section cuối quá thấp vẫn được chọn khi cuộn hết trang', () => {
    stubPage(3000);
    const timeline = new ScrollTimeline([fakeSection(0, 4.6), fakeSection(2900, 85)]);
    // mép trên 2900 - 30 vượt maxScroll 2000, nên mốc bị kéo về 2000
    expect(timeline.holdAt(2000)).toBe(85);
    expect(timeline.holdAt(99999)).toBe(85);
  });

  it('bỏ qua section không có mốc hợp lệ; trang không có section trả null', () => {
    stubPage(2000);
    const broken = { dataset: {}, getBoundingClientRect: () => ({ top: 0 }) } as unknown as HTMLElement;
    const timeline = new ScrollTimeline([fakeSection(0, 4.6), broken, fakeSection(800, 19)]);
    expect([0, 769, 770, 1000].map((y) => timeline.holdAt(y))).toEqual([4.6, 4.6, 19, 19]);
    expect(new ScrollTimeline([]).holdAt(0)).toBeNull();
  });
});

describe('ScrollTimeline.readingPoints', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('trả mốc vào của từng section theo thứ tự, kéo về maxScroll khi section quá thấp', () => {
    stubPage(4000);
    const timeline = new ScrollTimeline([fakeSection(0, 4.6), fakeSection(1500, 19), fakeSection(3990, 85)]);
    // 1500 - 30 = 1470; 3990 - 30 vượt maxScroll 3000
    expect(timeline.readingPoints()).toEqual([0, 1470, 3000]);
  });
});
