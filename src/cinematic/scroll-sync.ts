/*
 * Ánh xạ vị trí cuộn sang mốc phim cần phát tới. Mỗi section khai báo data-scene-hold; khi mép trên
 * section chạm giữa màn hình thì section đó là "cảnh đang chiếu" và phim phát tới mốc hold của nó.
 * Không nội suy theo pixel: cuộn chỉ chọn cảnh, còn phim tự chạy theo thời gian thực như xem phim.
 */

interface Anchor {
  scroll: number;
  hold: number;
}

/** Phần chiều cao màn hình tính từ đỉnh, nơi mép trên section được coi là "đang vào cảnh". */
const ENTRY_LINE = 0.5;

export class ScrollTimeline {
  private anchors: Anchor[] = [];

  constructor(private readonly sections: HTMLElement[]) {
    this.measure();
  }

  /** Đo lại vị trí các section; gọi khi đổi kích thước cửa sổ hoặc nội dung đổi chiều cao. */
  measure(): void {
    const vh = window.innerHeight;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
    const anchors: Anchor[] = [];
    for (const section of this.sections) {
      const hold = Number(section.dataset.sceneHold);
      if (!Number.isFinite(hold)) continue;
      const top = section.getBoundingClientRect().top + window.scrollY;
      const prev = anchors[anchors.length - 1];
      // giữ các mốc tăng dần; section cuối quá thấp vẫn với tới được khi cuộn hết trang
      const scroll = Math.max(prev ? prev.scroll : 0, Math.min(maxScroll, top - vh * ENTRY_LINE), 0);
      anchors.push({ scroll, hold });
    }
    this.anchors = anchors;
  }

  /** Mốc phim của section đang chiếu tại vị trí cuộn scrollY; trả null khi trang không có section nào. */
  holdAt(scrollY: number): number | null {
    let current: Anchor | undefined;
    for (const anchor of this.anchors) {
      if (anchor.scroll > scrollY) break;
      current = anchor;
    }
    return (current ?? this.anchors[0])?.hold ?? null;
  }
}
