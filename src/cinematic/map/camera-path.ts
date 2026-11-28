import { lerp } from '../math';
import { ARR, DEP, ease, seg } from '../timeline';
import { CHART_H, CHART_W, ISLANDS, posAt, shipD, WP, type Point } from './route';

/** Khung camera trên hải đồ 2D: tâm (x, y), độ phóng z, mức cận cảnh k và mức dừng ngắm đảo dw. */
export interface ChartCamera {
  x: number;
  y: number;
  z: number;
  k: number;
  dw: number;
}

/** Cảng nhà, nơi máy quay mở màn trước khi bút lông vạch tuyến. */
const HOME: Point = [470, 1370];
/** Điểm ngắm mặc định khi dừng ở đảo: nằm giữa tâm đảo và chỗ tàu neo. */
const FOCUS_Y = 0.45;
/** Lệch ngang tối đa của điểm ngắm, chừa chỗ bên trái khung cho chữ. */
const FOCUS_SHIFT_MAX = 170;
const FOCUS_SHIFT_BASE = 150;

/*
 * Điểm ngắm khi dừng ở từng đảo. focusY chỉnh riêng cho đảo mà các lớp giấy dựng che tàu hoặc đè lên chữ.
 * Phần tử cuối là ngôi sao định hướng.
 */
export const FOCUS: Point[] = ISLANDS.map((I): Point => [
  lerp(I.x, I.wp[0], 0.4),
  lerp(I.y, I.wp[1], I.focusY ?? FOCUS_Y),
]).concat([[2985, 345]]);

/** Khung camera trên hải đồ tại thời điểm t. */
export function camAt(t: number): ChartCamera {
  const sp = posAt(shipD(t));
  let fx = sp.x;
  let fy = sp.y;
  let dw = 0;
  for (let i = 1; i < ARR.length; i++) {
    const f = Math.min(seg(t, ARR[i]! - 0.3, ARR[i]! + 1.3), 1 - seg(t, DEP[i]! - 1.1, DEP[i]! + 0.3));
    if (f > 0) {
      const focus = FOCUS[i - 1]!;
      dw = ease(f);
      fx = lerp(sp.x, focus[0] - Math.min(FOCUS_SHIFT_MAX, FOCUS_SHIFT_BASE - (WP[i]![0] - focus[0])), dw);
      fy = lerp(sp.y, focus[1], dw);
    }
  }
  let fz = lerp(1.15, 1.42, dw);
  // kh: cận cảnh cảng nhà lúc mở màn; kf: bám theo tàu trong suốt hải trình rồi lùi ra toàn cảnh ở cuối.
  const kh = 1 - ease(seg(t, 12.8, 14.6));
  const kf = ease(seg(t, 18.6, 20.2)) * (1 - ease(seg(t, 74, 77.4)));
  const k = Math.max(kh, kf);
  if (kh > 0) {
    fx = HOME[0];
    fy = HOME[1];
    fz = 1.3;
  }
  return {
    x: lerp(CHART_W / 2, fx, k),
    y: lerp(CHART_H / 2, fy, k),
    z: Math.exp(lerp(Math.log(0.5), Math.log(fz), k)),
    k,
    dw,
  };
}
