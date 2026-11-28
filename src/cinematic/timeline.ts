import { clamp } from './math';

/*
 * Dòng thời gian của đoạn phim, đơn vị giây "phim" (t). Thanh cuộn chọn cảnh, phim phát theo t;
 * file này không phụ thuộc three.js và được dùng cả ở trang tĩnh.
 */

/** Hết cảnh biển mở đầu, chuyển sang bàn hải đồ. */
export const T_MAP0 = 9.2;
/** Hết bàn hải đồ, quay lại cảnh biển kết. */
export const T_MAP1 = 79;
/** Cuối phim. */
export const T_END = 90;
/** Buồm căng xong ở cảnh mở đầu: mốc t khi người xem đứng ở đầu trang. */
export const T_HERO = 4.6;

/** Bút lông vạch tuyến đường trên hải đồ trong khoảng này. */
export const PLAN0 = 15.9;
export const PLAN1 = 18.5;

/** Thời điểm tàu cập đảo (ARR) và rời đảo (DEP); chỉ số 0 là cảng nhà, 1..5 là các đảo, 6 là ngôi sao định hướng. */
export const ARR = [20, 23, 32, 41, 50, 59, 68] as const;
export const DEP = [20, 29, 38, 47, 56, 65, 74] as const;

export const seg = (t: number, a: number, b: number): number => clamp((t - a) / (b - a));
export const ease = (t: number): number => t * t * (3 - 2 * t);
export const easeOut = (t: number): number => 1 - Math.pow(1 - t, 3);
export const backOut = (t: number): number => {
  const c = 1.70158;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
/** Độ hiện của một phần tử xuất hiện trong [a, b], mờ vào và mờ ra trong khoảng f. */
export const vis = (t: number, a: number, b: number, f = 0.6): number =>
  Math.min(seg(t, a, a + f), 1 - seg(t, b - f, b));
/** Đỉnh tam giác quanh c với nửa bề rộng h, dùng cho các lần chớp đen chuyển cảnh. */
export const dip = (t: number, c: number, h: number): number => clamp(1 - Math.abs(t - c) / h);
