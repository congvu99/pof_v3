import { clamp } from '../math';
import { ease } from '../timeline';

/*
 * Hình dáng thân tàu carrack theo tham số u chạy dọc thân từ đuôi (0) tới mũi (1).
 * Đơn vị là đơn vị cảnh biển; tàu dài 2 * HULL_HALF_LENGTH.
 */

export const HULL_HALF_LENGTH = 20;
/** Số mặt cắt dọc thân và số đỉnh trên mỗi mặt cắt. */
export const HULL_SECTIONS = 40;
export const HULL_RING = 12;
/** Độ cao chân cột buồm. */
export const MAST_BASE = 3;

export const xAt = (u: number): number => -HULL_HALF_LENGTH + u * 2 * HULL_HALF_LENGTH;
export const uAt = (x: number): number => (x + HULL_HALF_LENGTH) / (2 * HULL_HALF_LENGTH);

/** Nửa bề ngang thân: phình dần tới 62% chiều dài rồi thon nhọn về mũi. */
export const widthAt = (u: number): number =>
  Math.max(
    0.08,
    u < 0.62
      ? 3.6 + 2.2 * ease(u / 0.62)
      : 5.8 * Math.pow(Math.max(0, Math.cos(((u - 0.62) / 0.38) * (Math.PI / 2))), 0.6),
  );

/** Độ sâu đáy tàu dưới mặt nước. */
export const depthAt = (u: number): number => 2.2 + 1.8 * Math.sin(Math.PI * clamp(u * 1.04));

/** Mép boong: võng ở giữa, nhô cao ở lầu lái (2 tầng) và lầu mũi. */
export const heightAt = (u: number): number =>
  3.2 +
  2.6 * Math.pow(2 * u - 1, 2) +
  4.2 * (1 - clamp((u - 0.3) / 0.03)) +
  2.6 * (1 - clamp((u - 0.13) / 0.02)) +
  2.4 * clamp((u - 0.78) / 0.03);

/** Bề ngang của mạn tàu tại độ cao y, dùng để gắn khiên và cửa sổ sát vào vỏ. */
export function sideZ(u: number, y: number): number {
  const s = Math.pow(clamp((heightAt(u) - y) / (heightAt(u) + depthAt(u))), 1 / 1.5);
  return widthAt(u) * Math.pow(Math.sqrt(1 - s * s), 0.55);
}

/** Dựng lưới thân tàu từ các mặt cắt ngang hình bầu, khép đáy ở đuôi. */
export function hullMeshData(): { positions: number[]; uvs: number[]; indices: number[] } {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= HULL_SECTIONS; i++) {
    const u = i / HULL_SECTIONS;
    const w = widthAt(u);
    const d = depthAt(u);
    const h = heightAt(u);
    for (let j = 0; j <= HULL_RING; j++) {
      const a = (j / HULL_RING) * Math.PI;
      const c = Math.cos(a);
      const s = Math.max(0, Math.sin(a));
      positions.push(xAt(u), h - (h + d) * Math.pow(s, 1.5), w * Math.sign(c) * Math.pow(Math.abs(c), 0.55));
      uvs.push(u * 3, j / HULL_RING);
    }
  }
  const row = HULL_RING + 1;
  for (let i = 0; i < HULL_SECTIONS; i++) {
    for (let j = 0; j < HULL_RING; j++) {
      const a = i * row + j;
      const c = a + row;
      indices.push(a, c, a + 1, a + 1, c, c + 1);
    }
    // mặt boong nối hai mép mạn
    const a = i * row;
    const b = a + HULL_RING;
    const c = (i + 1) * row;
    indices.push(a, b, c, b, c + HULL_RING, c);
  }
  for (let j = 1; j < HULL_RING; j++) indices.push(0, j, j + 1);
  return { positions, uvs, indices };
}
