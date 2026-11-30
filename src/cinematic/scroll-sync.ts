/*
 * Ánh xạ vị trí cuộn sang mốc phim cần phát tới. Mỗi section khai báo data-scene-hold; section đang
 * chiếu quyết định mốc phim. Không nội suy theo pixel: cuộn chỉ chọn cảnh, phim tự chạy theo thời gian
 * thực như xem phim.
 *
 * Chữ của mỗi chặng dính ở đáy một khung cao bằng màn hình, nên chỉ đọc trọn được khi mép trên section
 * đã lên gần đỉnh. Phim đuổi tới mốc chỉ trong vài giây, vì vậy đổi cảnh sớm hơn lúc đó thì tàu cập đảo
 * trong khi chữ còn khuất dưới màn hình. Hai ngưỡng tạo độ trễ: cuộn xuống đổi cảnh khi chữ mới đã hiện
 * đủ, cuộn ngược lên chỉ trả cảnh cũ khi chữ hiện tại đã trôi xuống quá nửa màn hình.
 */

interface Anchor {
  /** Cuộn tới đây (đi xuống) thì section thành cảnh đang chiếu. */
  enter: number;
  /** Cuộn lên dưới mức này thì section nhường lại cho cảnh trước. */
  leave: number;
  hold: number;
}

/** Phần chiều cao màn hình tính từ đỉnh mà mép trên section phải lên tới khi cuộn xuống. */
const ENTER_LINE = 0.03;
/** Phần chiều cao màn hình mà mép trên section phải tụt xuống quá khi cuộn lên. */
const LEAVE_LINE = 0.5;

export class ScrollTimeline {
  private anchors: Anchor[] = [];
  /** Chỉ số cảnh đang chiếu; -1 khi chưa chọn lần nào. */
  private current = -1;

  constructor(private readonly sections: HTMLElement[]) {
    this.measure();
  }

  /** Đo lại vị trí các section; gọi khi đổi kích thước cửa sổ hoặc nội dung đổi chiều cao. */
  measure(): void {
    const vh = window.innerHeight;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
    const anchors: Anchor[] = [];
    // giữ các mốc tăng dần; section cuối quá thấp vẫn với tới được khi cuộn hết trang
    const lineAt = (top: number, line: number, previous: number): number =>
      Math.max(previous, Math.min(maxScroll, top - vh * line), 0);
    for (const section of this.sections) {
      const hold = Number(section.dataset.sceneHold);
      if (!Number.isFinite(hold)) continue;
      const top = section.getBoundingClientRect().top + window.scrollY;
      const prev = anchors[anchors.length - 1];
      anchors.push({
        enter: lineAt(top, ENTER_LINE, prev?.enter ?? 0),
        leave: lineAt(top, LEAVE_LINE, prev?.leave ?? 0),
        hold,
      });
    }
    this.anchors = anchors;
  }

  /** Điểm đọc của từng section theo thứ tự trang: vị trí cuộn mà chữ của section vừa hiện đủ. */
  readingPoints(): number[] {
    return this.anchors.map((anchor) => anchor.enter);
  }

  /** Mốc phim của section đang chiếu tại vị trí cuộn scrollY; trả null khi trang không có section nào. */
  holdAt(scrollY: number): number | null {
    if (this.anchors.length === 0) return null;
    // Cảnh hợp lệ nằm giữa section cuối đã "vào" (ngưỡng xuống) và section cuối chưa "rời" (ngưỡng lên).
    const lowest = this.lastIndexReached(scrollY, (anchor) => anchor.enter);
    const highest = this.lastIndexReached(scrollY, (anchor) => anchor.leave);
    this.current = this.current < 0 ? lowest : Math.min(Math.max(this.current, lowest), highest);
    return this.anchors[this.current]?.hold ?? null;
  }

  private lastIndexReached(scrollY: number, lineOf: (anchor: Anchor) => number): number {
    let index = 0;
    this.anchors.forEach((anchor, i) => {
      if (lineOf(anchor) <= scrollY) index = i;
    });
    return index;
  }
}
