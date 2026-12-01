/*
 * Snap theo ý định: người xem cuộn tự nhiên, khi cử chỉ wheel dừng thì trang đoán hướng rồi trượt mượt
 * tới điểm đọc kế tiếp hoặc trước đó. Không chặn cuộn gốc (không preventDefault), nên bàn phím, link neo,
 * Ctrl+F và kéo thanh cuộn giữ nguyên hành vi.
 */
import { clamp } from './math';

/** Wheel lặng chừng này thì coi như cử chỉ đã kết thúc; ngắn hơn nữa thì một nấc chuột bị tách đôi. */
const GESTURE_IDLE_MS = 120;
/** Thời gian mỗi lần trượt, đủ chậm để mắt theo kịp cảnh nhưng không làm người xem phải chờ. */
const SNAP_DURATION_MS = 800;
/** Sau khi trượt, wheel phải im chừng này mới nhận cử chỉ mới; nuốt phần quán tính trackpad còn sót. */
const INERTIA_QUIET_MS = 200;
/** Cuộn ít hơn ngưỡng này coi là chạm nhẹ, chỉ trả về điểm đọc gần nhất; một nấc chuột khoảng 100px. */
const INTENT_THRESHOLD_PX = 40;
/** Đứng cách điểm đọc trong phạm vi này coi như đang ở điểm đó (làm tròn subpixel khi cuộn). */
const POINT_TOLERANCE_PX = 2;
/** Dừng vượt điểm đọc chừng này để chắc chắn đã qua ngưỡng đổi cảnh; mắt không thấy được 1px. */
const PAST_THRESHOLD_PX = 1;
/** Chiều cao một dòng khi wheel báo theo dòng (Firefox). */
const LINE_HEIGHT_PX = 16;
/** Chỉ snap trên desktop. Không xét prefers-reduced-motion: nhiều máy Windows tắt hiệu ứng sẵn, người xem không chủ động chọn. */
const SNAP_MEDIA = '(min-width: 768px)';

export const easeInOutCubic = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Chọn điểm đọc đích cho một cử chỉ cuộn từ `startY` tới `endY`.
 * Trả null khi không cần trượt: đứng yên, hoặc đã ở/qua điểm đọc cuối mà vẫn cuộn xuống (cuộn tự do).
 */
export function pickTarget(points: number[], startY: number, endY: number, threshold: number): number | null {
  const delta = endY - startY;
  if (points.length === 0 || delta === 0) return null;
  const last = points[points.length - 1];
  // Qua điểm đọc cuối (Finale) thì phần còn lại của trang cuộn tự do.
  if (delta > 0 && startY >= last - POINT_TOLERANCE_PX) return null;
  if (Math.abs(delta) < threshold) {
    return points.reduce((best, point) => (Math.abs(point - endY) < Math.abs(best - endY) ? point : best));
  }
  if (delta > 0) return points.find((point) => point > startY + POINT_TOLERANCE_PX) ?? null;
  const above = points.filter((point) => point < startY - POINT_TOLERANCE_PX);
  return above.length > 0 ? above[above.length - 1] : null;
}

/**
 * Vị trí cuộn cho một khung hình trượt. Wheel cùng hướng trong lúc trượt bị bỏ qua về ý định nhưng trình
 * duyệt vẫn cuộn gốc, đẩy trang đi trước đường trượt; kéo về `eased` làm trang giật lùi. Giữ chỗ xa hơn
 * theo hướng trượt, không vượt đích.
 */
export function aheadOnPath(eased: number, current: number, target: number, direction: number): number {
  if (direction > 0) return Math.min(target, Math.max(eased, current));
  if (direction < 0) return Math.max(target, Math.min(eased, current));
  return eased;
}

/**
 * Vị trí bắt đầu một cử chỉ wheel. Listener passive chạy sau khi compositor đã cuộn gốc, nên khi trình duyệt
 * tắt cuộn mượt thì scrollY lúc nhận wheel đầu đã vượt thêm cả nấc, bỏ lỡ điểm dừng gần hơn một nấc. Dùng
 * vị trí đứng yên gần nhất nếu quãng lệch giải thích được bằng chính nấc này; lệch xa hơn là vị trí đó đã cũ.
 */
export function gestureOrigin(current: number, restY: number | null, firstDelta: number): number {
  if (restY === null || Math.abs(current - restY) > Math.abs(firstDelta) + POINT_TOLERANCE_PX) return current;
  return restY;
}

type SnapState = 'idle' | 'gesture' | 'snapping' | 'settling';

/** Phần DOM của snap: nghe wheel, phát hiện hết cử chỉ, trượt bằng rAF và tự bật/tắt theo media query. */
export class IntentSnap {
  private state: SnapState = 'idle';
  private startY = 0;
  /** Vị trí cuộn lúc trang đứng yên gần nhất; null khi chưa biết hoặc đang trượt. */
  private restY: number | null = null;
  /** Tổng quãng wheel của cử chỉ; dùng thay scrollY vì cuộn gốc còn đang trượt khi hẹn giờ lặng hết. */
  private gestureDelta = 0;
  private snapDirection = 0;
  private lastWheelAt = 0;
  private idleTimer = 0;
  private frame = 0;
  private measureFrame = 0;
  private readonly media = window.matchMedia(SNAP_MEDIA);

  /** `readPoints` trả điểm đọc hiện tại; `remeasure` đo lại khi kích thước trang đổi. */
  constructor(
    private readonly readPoints: () => number[],
    private readonly remeasure: () => void,
  ) {
    this.media.addEventListener('change', this.applyMedia);
    this.applyMedia();
  }

  private readonly applyMedia = (): void => {
    if (this.media.matches) this.attach();
    else this.detach();
  };

  private attach(): void {
    window.addEventListener('wheel', this.onWheel, { passive: true });
    window.addEventListener('scrollend', this.onScrollEnd, { passive: true });
    window.addEventListener('resize', this.onResize);
    window.addEventListener('load', this.onResize);
    for (const type of ['keydown', 'mousedown', 'touchstart'] as const) {
      window.addEventListener(type, this.cancel, { passive: true });
    }
  }

  private detach(): void {
    this.cancel();
    window.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('scrollend', this.onScrollEnd);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('load', this.onResize);
    for (const type of ['keydown', 'mousedown', 'touchstart'] as const) {
      window.removeEventListener(type, this.cancel);
    }
  }

  private readonly onResize = (): void => {
    cancelAnimationFrame(this.measureFrame);
    this.measureFrame = requestAnimationFrame(this.remeasure);
  };

  /** Ghi vị trí đứng yên sau mọi kiểu cuộn (bàn phím, thanh cuộn, quán tính sót) trừ lúc cử chỉ hay lần trượt còn chạy. */
  private readonly onScrollEnd = (): void => {
    if (this.state === 'idle' || this.state === 'settling') this.restY = window.scrollY;
  };

  private readonly onWheel = (event: WheelEvent): void => {
    // Ctrl + wheel là phóng to; wheel ngang không phải ý định đổi chặng.
    if (event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    const now = performance.now();
    const quietFor = now - this.lastWheelAt;
    this.lastWheelAt = now;
    const delta = this.normalizeDelta(event);
    if (this.state === 'snapping') {
      // Cuộn ngược hướng là người xem giành lại tay lái; cùng hướng là quán tính, bỏ qua.
      if (Math.sign(delta) === -this.snapDirection) this.cancel();
      else return;
    }
    if (this.state === 'settling' && quietFor < INERTIA_QUIET_MS) return;
    if (this.state !== 'gesture') {
      this.state = 'gesture';
      this.startY = gestureOrigin(window.scrollY, this.restY, delta);
      this.gestureDelta = 0;
    }
    this.gestureDelta += delta;
    clearTimeout(this.idleTimer);
    this.idleTimer = window.setTimeout(this.finishGesture, GESTURE_IDLE_MS);
  };

  private normalizeDelta(event: WheelEvent): number {
    if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) return event.deltaY * LINE_HEIGHT_PX;
    if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) return event.deltaY * window.innerHeight;
    return event.deltaY;
  }

  private readonly finishGesture = (): void => {
    const endY = this.startY + this.gestureDelta;
    const target = pickTarget(this.readPoints(), this.startY, endY, INTENT_THRESHOLD_PX);
    if (target === null || Math.abs(target - window.scrollY) <= POINT_TOLERANCE_PX) {
      this.state = 'idle';
      return;
    }
    this.glideTo(target);
  };

  private glideTo(point: number): void {
    const from = window.scrollY;
    // Điểm đọc thường lẻ pixel và trình duyệt làm tròn vị trí cuộn, có thể dừng hụt ngưỡng đổi cảnh của
    // stage (enter <= scrollY) khiến phim vẫn chiếu chặng trước. Làm tròn lên rồi vượt thêm một chút.
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const target = Math.min(maxScroll, Math.ceil(point) + PAST_THRESHOLD_PX);
    const startedAt = performance.now();
    this.state = 'snapping';
    // Vị trí đứng yên cũ không còn đúng khi trang đã rời đi; bị huỷ giữa chừng thì cử chỉ sau lấy scrollY.
    this.restY = null;
    this.snapDirection = Math.sign(target - from);
    const step = (now: number): void => {
      const progress = clamp((now - startedAt) / SNAP_DURATION_MS);
      const eased = from + (target - from) * easeInOutCubic(progress);
      // 'instant' để không cộng dồn với scroll-behavior: smooth trên html.
      window.scrollTo({ top: aheadOnPath(eased, window.scrollY, target, this.snapDirection), behavior: 'instant' });
      if (progress < 1) {
        this.frame = requestAnimationFrame(step);
        return;
      }
      this.state = 'settling';
      this.restY = window.scrollY;
    };
    this.frame = requestAnimationFrame(step);
  }

  private readonly cancel = (): void => {
    clearTimeout(this.idleTimer);
    cancelAnimationFrame(this.frame);
    this.state = 'idle';
  };
}

/** Gộp và sắp tăng dần các điểm dừng, bỏ điểm trùng nhau trong phạm vi làm tròn. */
export function mergeStops(stops: number[]): number[] {
  const sorted = [...stops].sort((a, b) => a - b);
  return sorted.filter((stop, i) => i === 0 || stop - sorted[i - 1] > POINT_TOLERANCE_PX);
}
