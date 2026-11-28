import { clamp, lerp } from '../math';
import { ARR, DEP, ease, PLAN0, PLAN1, seg } from '../timeline';

/** Kích thước khung hình gốc của hải đồ (đơn vị vẽ) và kích thước toàn tấm hải đồ. */
export const VIEW_W = 1600;
export const VIEW_H = 900;
export const CHART_W = 3200;
export const CHART_H = 1800;

export type Point = [number, number];

export interface IslandDef {
  x: number;
  y: number;
  /** Bán kính danh nghĩa của đảo. */
  R: number;
  seed: number;
  /** Điểm neo tàu cạnh đảo. */
  wp: Point;
  /** Nhãn nằm trên (-1) hay dưới (1) đảo. */
  lp: -1 | 1;
  /** Lệch ngang của nhãn. */
  lx?: number;
  /** Điểm ngắm máy quay theo trục dọc khi dừng ở đảo (xem camera-path). */
  focusY?: number;
}

/** Vị trí 5 hòn đảo theo thứ tự chặng; nhãn chữ lấy từ nội dung theo ngôn ngữ. */
export const ISLANDS: IslandDef[] = [
  { x: 980, y: 820, R: 120, seed: 11, wp: [960, 985], lp: -1 },
  { x: 1440, y: 1230, R: 95, seed: 23, wp: [1500, 1390], lp: -1 },
  { x: 1960, y: 640, R: 105, seed: 37, wp: [1940, 810], lp: -1 },
  { x: 2440, y: 1290, R: 125, seed: 41, wp: [2470, 1120], lp: 1, focusY: 0.85 },
  { x: 2480, y: 600, R: 115, seed: 59, wp: [2690, 690], lp: -1, lx: -70, focusY: 1.5 },
];

/** Các điểm tàu đi qua: cảng nhà, 5 đảo, ngôi sao định hướng. */
export const WP: Point[] = [[540, 1400] as Point].concat(
  ISLANDS.map((i) => i.wp),
  [[2710, 335]],
);
/** Số điểm mẫu trên mỗi đoạn Catmull-Rom. */
export const NS = 80;

const catmullRom = (a: number, b: number, c: number, d: number, u: number): number =>
  0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);

function sampleRoute(): { points: Point[]; lengths: number[] } {
  const n = WP.length;
  const points: Point[] = [];
  for (let s = 0; s < n - 1; s++) {
    const p0 = WP[Math.max(s - 1, 0)]!;
    const p1 = WP[s]!;
    const p2 = WP[s + 1]!;
    const p3 = WP[Math.min(s + 2, n - 1)]!;
    for (let k = 0; k < NS; k++) {
      const u = k / NS;
      points.push([catmullRom(p0[0], p1[0], p2[0], p3[0], u), catmullRom(p0[1], p1[1], p2[1], p3[1], u)]);
    }
  }
  const last = WP[n - 1]!;
  points.push([last[0], last[1]]);
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    lengths.push(lengths[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return { points, lengths };
}

const sampled = sampleRoute();
/** Điểm mẫu của tuyến đường và độ dài cộng dồn tới từng điểm. */
export const RP: Point[] = sampled.points;
export const RL: number[] = sampled.lengths;
export const RTOT = RL[RL.length - 1]!;

export interface RoutePos {
  x: number;
  y: number;
  /** Góc hướng đi (radian). */
  a: number;
  /** Chỉ số điểm mẫu ngay trước vị trí. */
  i: number;
}

/** Vị trí trên tuyến đường theo quãng đường d (tìm nhị phân trên độ dài cộng dồn). */
export function posAt(distance: number): RoutePos {
  const d = clamp(distance, 0, RTOT);
  let lo = 0;
  let hi = RL.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (RL[m]! <= d) lo = m;
    else hi = m;
  }
  const a = RP[lo]!;
  const b = RP[hi]!;
  const u = (d - RL[lo]!) / Math.max(1e-6, RL[hi]! - RL[lo]!);
  return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), a: Math.atan2(b[1] - a[1], b[0] - a[0]), i: lo };
}

/** Vẽ đoạn tuyến đường từ quãng đường d0 tới d1 (nét do người gọi đặt sẵn). */
export function strokeRoute(g: CanvasRenderingContext2D, d0: number, d1: number): void {
  if (d1 <= d0) return;
  const a = posAt(d0);
  const b = posAt(d1);
  g.beginPath();
  g.moveTo(a.x, a.y);
  for (let i = a.i + 1; i <= b.i; i++) g.lineTo(RP[i]![0], RP[i]![1]);
  g.lineTo(b.x, b.y);
  g.stroke();
}

/** Tỉ lệ tuyến đường bút lông đã vạch tại thời điểm t. */
export const planAt = (t: number): number => ease(seg(t, PLAN0, PLAN1));

/** Quãng đường tàu đã đi tại thời điểm t: chạy giữa DEP[i-1] và ARR[i], đứng yên khi neo ở đảo. */
export function shipD(t: number): number {
  if (t <= DEP[0]) return 0;
  for (let i = 1; i < ARR.length; i++) {
    if (t < ARR[i]!) return lerp(RL[(i - 1) * NS]!, RL[i * NS]!, ease(seg(t, DEP[i - 1]!, ARR[i]!)));
    if (t <= DEP[i]!) return RL[i * NS]!;
  }
  return RTOT;
}

/** Tàu đang di chuyển (so với 0,05 s phim sau). */
export const isShipMoving = (t: number): boolean => Math.abs(shipD(t + 0.05) - shipD(t)) > 0.01;
