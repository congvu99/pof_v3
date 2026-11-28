import { rng, TAU } from '../math';
import type { Point } from './route';

/** Bảng màu mực và giấy của hải đồ. */
export const INK = {
  paper: '#dcc592',
  stain: '112,74,32',
  ink: '#2a1b0e',
  inkRGB: '42,27,14',
  seaRGB: '86,108,98',
  land: '#d2b87c',
  green: '#bfa76c',
  greenDark: '#6a5830',
  route: '#8f2a1b',
  gold: '#a8802f',
  white: '#e9dab2',
  rock: '#ae9a70',
  hullDark: '#3a2313',
  roof: '#7c5a34',
  wash: '#857650',
} as const;

export const SERIF = '"Cormorant Garamond", Georgia, serif';
export const inkA = (a: number): string => `rgba(${INK.inkRGB},${a})`;
export const seaA = (a: number): string => `rgba(${INK.seaRGB},${a})`;

export type Ctx = CanvasRenderingContext2D;

export function createCanvas(width: number, height: number): [HTMLCanvasElement, Ctx] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('Trình duyệt không hỗ trợ canvas 2D');
  return [canvas, g];
}

/** Đường cong khép kín đi qua trung điểm các cạnh, cho viền đảo mềm như nét vẽ tay. */
export function smoothClosed(pts: Point[]): Path2D {
  const p = new Path2D();
  const n = pts.length;
  const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let m = mid(pts[n - 1]!, pts[0]!);
  p.moveTo(m[0], m[1]);
  for (let i = 0; i < n; i++) {
    m = mid(pts[i]!, pts[(i + 1) % n]!);
    p.quadraticCurveTo(pts[i]![0], pts[i]![1], m[0], m[1]);
  }
  p.closePath();
  return p;
}

/** Hình đảo méo ngẫu nhiên theo seed. */
export function blob(seed: number, R: number, n = 18, irregularity = 0.36): Point[] {
  const r = rng(seed);
  const pts: Point[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const rr = R * (1 + (r() - 0.5) * irregularity);
    pts.push([Math.cos(a) * rr * 1.25, Math.sin(a) * rr * 0.8]);
  }
  return pts;
}

export function text(
  g: Ctx,
  str: string,
  x: number,
  y: number,
  font: string,
  color: string,
  align: CanvasTextAlign = 'center',
  letterSpacing = 0,
): void {
  g.font = font;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.letterSpacing = `${letterSpacing}px`;
  g.fillText(str, x, y);
  g.letterSpacing = '0px';
}

export function pine(g: Ctx, x: number, y: number, s: number): void {
  g.fillStyle = INK.greenDark;
  g.strokeStyle = INK.ink;
  g.lineWidth = 1.1;
  for (let k = 0; k < 3; k++) {
    const w = (15 - k * 3.4) * s;
    const yy = y - k * 10 * s;
    g.beginPath();
    g.moveTo(x - w, yy);
    g.lineTo(x, yy - 18 * s);
    g.lineTo(x + w, yy);
    g.closePath();
    g.fill();
    g.stroke();
  }
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x, y + 6 * s);
  g.stroke();
}

export function palm(g: Ctx, x: number, y: number, s: number, sway: number): void {
  g.strokeStyle = INK.ink;
  g.lineWidth = 2.6 * s;
  g.lineCap = 'round';
  const tx = x + 10 * s + sway * 4;
  const ty = y - 44 * s;
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + 2 * s, y - 24 * s, tx, ty);
  g.stroke();
  g.strokeStyle = INK.greenDark;
  g.lineWidth = 3.4 * s;
  for (let k = 0; k < 6; k++) {
    const a = -Math.PI + (k * Math.PI) / 5 + sway * 0.08;
    const l = 24 * s;
    g.beginPath();
    g.moveTo(tx, ty);
    g.quadraticCurveTo(
      tx + Math.cos(a) * l * 0.7,
      ty + Math.sin(a) * l * 0.9 - 6 * s,
      tx + Math.cos(a) * l,
      ty + Math.sin(a) * l * 0.5 + 6 * s,
    );
    g.stroke();
  }
  g.lineCap = 'butt';
}

export function hill(g: Ctx, x: number, y: number, s: number): void {
  g.fillStyle = INK.green;
  g.strokeStyle = INK.ink;
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(x - s, y);
  g.quadraticCurveTo(x - s * 0.2, y - s * 1.15, x + s * 0.15, y - s * 0.55);
  g.quadraticCurveTo(x + s * 0.5, y - s * 0.95, x + s, y);
  g.closePath();
  g.fill();
  g.stroke();
  g.strokeStyle = inkA(0.45);
  g.lineWidth = 0.9;
  for (let k = 0; k < 6; k++) {
    g.beginPath();
    g.moveTo(x - s * 0.5 + k * s * 0.15, y - s * 0.55);
    g.lineTo(x - s * 0.64 + k * s * 0.15, y - s * 0.1);
    g.stroke();
  }
}

export function house(g: Ctx, x: number, y: number, s: number, roof: string = INK.roof): void {
  g.fillStyle = INK.white;
  g.strokeStyle = INK.ink;
  g.lineWidth = 1.2;
  g.fillRect(x - 9 * s, y - 12 * s, 18 * s, 12 * s);
  g.strokeRect(x - 9 * s, y - 12 * s, 18 * s, 12 * s);
  g.fillStyle = roof;
  g.beginPath();
  g.moveTo(x - 12 * s, y - 12 * s);
  g.lineTo(x, y - 23 * s);
  g.lineTo(x + 12 * s, y - 12 * s);
  g.closePath();
  g.fill();
  g.stroke();
}

/** Tạo đường ngôi sao (chưa tô). */
export function starPath(g: Ctx, x: number, y: number, r: number, points: number, inner: number, rot = 0): void {
  g.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = rot + (i * Math.PI) / points - Math.PI / 2;
    const rr = i % 2 ? r * inner : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
}

/** Họa tiết giấy cũ lặp được: vết ố, xơ giấy và nhiễu hạt. */
export function makePaperPattern(target: Ctx): CanvasPattern {
  const S = 1024;
  const [canvas, g] = createCanvas(S, S);
  const r = rng(7);
  g.fillStyle = INK.paper;
  g.fillRect(0, 0, S, S);
  // vẽ lặp ở 9 ô kề nhau để vết ố nối liền khi họa tiết lặp lại
  const offsets: Point[] = [
    [0, 0],
    [S, 0],
    [-S, 0],
    [0, S],
    [0, -S],
    [S, S],
    [-S, -S],
    [S, -S],
    [-S, S],
  ];
  for (let i = 0; i < 90; i++) {
    const x = r() * S;
    const y = r() * S;
    const rad = 40 + r() * 190;
    const a = 0.02 + r() * 0.05;
    for (const [ox, oy] of offsets) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      gr.addColorStop(0, `rgba(${INK.stain},${a})`);
      gr.addColorStop(1, `rgba(${INK.stain},0)`);
      g.fillStyle = gr;
      g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    }
  }
  g.lineWidth = 0.8;
  for (let i = 0; i < 900; i++) {
    g.strokeStyle = `rgba(${INK.stain},${0.03 + r() * 0.07})`;
    const x = r() * S;
    const y = r() * S;
    const l = 6 + r() * 30;
    const a = r() * TAU;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  const image = g.getImageData(0, 0, S, S);
  const d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * 16;
    d[i] = d[i]! + n;
    d[i + 1] = d[i + 1]! + n;
    d[i + 2] = d[i + 2]! + n;
  }
  g.putImageData(image, 0, 0);
  const pattern = target.createPattern(canvas, 'repeat');
  if (!pattern) throw new Error('Không tạo được họa tiết giấy');
  return pattern;
}
