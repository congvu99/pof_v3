import { CHAPTER_IDS, SECTION_IDS } from '../content/types';
import { ARR, DEP, PLAN1, T_END, T_HERO, T_MAP0, T_MAP1 } from './timeline';

/** Khoảng t của đoạn phim ứng với từng section HTML, theo thứ tự từ trên xuống. */
export interface SceneRange {
  id: string;
  from: number;
  to: number;
  /**
   * Khoảnh khắc phim dừng ngắm khi người xem đang ở section này: phim phát tới đây rồi giữ,
   * để cảnh không bao giờ đứng hình giữa một chuyển động (tàu đang chạy, đảo đang bật).
   */
  hold: number;
}

/** Đảo bật dựng xong sau khi tàu cập bến chừng này giây phim (khớp ảnh t26, t35... của bản xem thử). */
const ISLAND_SETTLE = 3;
/** Chờ thêm sau khi bút lông vạch xong tuyến đường để nét mực kịp hiện rõ. */
const ROUTE_SETTLE = 0.5;
/** Máy quay kéo ra khỏi hải đồ, khung đã duyệt trong bản xem thử (ảnh t76). */
const T_SKILLS_HOLD = 76;
/** Màn kết đã hiện đủ tiêu đề và nút, khung đã duyệt trong bản xem thử (ảnh t85). */
const T_FINALE_HOLD = 85;

/*
 * Mỗi chặng dự án bắt đầu lúc tàu rời đảo trước (DEP[i-1]) và kết thúc lúc rời đảo hiện tại (DEP[i]):
 * nửa đầu section là đoạn tàu chạy, nửa sau là lúc đảo bật dựng và máy quay dừng ngắm.
 */
const chapterRanges: SceneRange[] = CHAPTER_IDS.map((id, i) => ({
  id,
  from: DEP[i] ?? 0,
  to: DEP[i + 1] ?? T_MAP1,
  hold: (ARR[i + 1] ?? T_MAP1) + ISLAND_SETTLE,
}));

export const SCENE_RANGES: SceneRange[] = [
  { id: SECTION_IDS.top, from: T_HERO, to: T_MAP0, hold: T_HERO },
  { id: SECTION_IDS.experience, from: T_MAP0, to: DEP[0], hold: PLAN1 + ROUTE_SETTLE },
  ...chapterRanges,
  { id: SECTION_IDS.skills, from: DEP[DEP.length - 1] ?? T_MAP1, to: T_MAP1, hold: T_SKILLS_HOLD },
  { id: SECTION_IDS.contact, from: T_MAP1, to: T_END, hold: T_FINALE_HOLD },
];

export function sceneRangeOf(id: string): SceneRange {
  const range = SCENE_RANGES.find((r) => r.id === id);
  if (!range) throw new Error(`Không có khoảng cảnh cho section "${id}"`);
  return range;
}
