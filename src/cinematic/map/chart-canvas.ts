import { rng, TAU } from '../math';
import { ARR, backOut, easeOut, seg } from '../timeline';
import type { ChartCamera } from './camera-path';
import {
  blob,
  createCanvas,
  hill,
  house,
  INK,
  inkA,
  makePaperPattern,
  pine,
  seaA,
  SERIF,
  smoothClosed,
  starPath,
  text,
  type Ctx,
} from './chart-ink';
import {
  CHART_H,
  CHART_W,
  ISLANDS,
  isShipMoving,
  NS,
  planAt,
  posAt,
  RL,
  RTOT,
  shipD,
  strokeRoute,
  VIEW_H,
  VIEW_W,
  WP,
  type IslandDef,
  type Point,
} from './route';

/** Bề rộng canvas hải đồ (dán lên mặt giấy trong cảnh 3D); chiều cao theo tỉ lệ khung 16:9. */
export const CHART_TEX_W = 2048;

/** Lề khung hải đồ: viền ngoài và viền trong. */
const FRAME_OUTER = 56;
const FRAME_INNER = 84;
const LABEL_MAX_W = 560;

/** Nhãn biển: [x, y, cỡ chữ, góc xoay, giãn chữ, độ đậm, nội dung] — tên công nghệ giữ nguyên văn CV. */
const SEA_LABELS: [number, number, number, number, number, number, string][] = [
  [1700, 985, 50, -0.07, 14, 0.3, '.NET CORE'],
  [1190, 1150, 27, 0.1, 5, 0.5, 'SQL Server'],
  [2150, 395, 27, -0.12, 5, 0.5, 'Docker · Jenkins · GitLab CI'],
  [1960, 1500, 27, 0.06, 5, 0.5, 'ReactJS'],
  [1500, 520, 27, 0.08, 5, 0.5, 'Oracle'],
];
const ROSE: Point = [640, 540];
const LAND = smoothClosed([
  [-80, 940],
  [170, 990],
  [330, 1080],
  [430, 1220],
  [410, 1320],
  [330, 1392],
  [410, 1476],
  [540, 1590],
  [690, 1710],
  [770, 1900],
  [-80, 1900],
]);
/** Gợn sóng vẽ tay rải trên mặt biển: [x, y, cỡ, pha]. */
const WAVE_MARKS: [number, number, number, number][] = (() => {
  const r = rng(5);
  const marks: [number, number, number, number][] = [];
  for (let i = 0; i < 230; i++)
    marks.push([110 + r() * (CHART_W - 220), 110 + r() * (CHART_H - 220), 0.7 + r() * 0.7, r() * TAU]);
  return marks;
})();

interface IslandShape extends IslandDef {
  outer: Path2D;
  inner: Path2D;
}

const ISLAND_SHAPES: IslandShape[] = ISLANDS.map((I) => {
  const p = blob(I.seed, I.R);
  return { ...I, outer: smoothClosed(p), inner: smoothClosed(p.map((q): Point => [q[0] * 0.74, q[1] * 0.72 - 4])) };
});

/* Phần vẽ phẳng trên hải đồ của từng đảo; hình khối chính nằm ở các lớp giấy dựng (pop-up-art). */
type IslandIcon = (g: Ctx, now: number) => void;
const noIcon: IslandIcon = () => undefined;

const lighthouseBeams: IslandIcon = (g, now) => {
  g.save();
  g.translate(10, 8);
  g.rotate(-now * 0.9);
  for (let k = 0; k < 2; k++) {
    const gr = g.createLinearGradient(0, 0, 330, 0);
    gr.addColorStop(0, 'rgba(255,214,130,.5)');
    gr.addColorStop(1, 'rgba(255,214,130,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(330, -66);
    g.lineTo(330, 66);
    g.closePath();
    g.fill();
    g.rotate(Math.PI);
  }
  g.restore();
};

const signalRings: IslandIcon = (g, now) => {
  g.lineWidth = 2.4;
  for (let k = 0; k < 3; k++) {
    const p = (now * 0.5 + k / 3) % 1;
    g.strokeStyle = `rgba(143,42,27,${((1 - p) * 0.55).toFixed(3)})`;
    g.beginPath();
    g.arc(16, 6, 14 + p * 130, 0, TAU);
    g.stroke();
  }
};

const treasureTrail: IslandIcon = (g) => {
  g.strokeStyle = INK.route;
  g.lineWidth = 2.2;
  g.setLineDash([4, 8]);
  g.beginPath();
  g.moveTo(86, -30);
  g.quadraticCurveTo(70, 4, 34, 14);
  g.stroke();
  g.setLineDash([]);
  g.lineWidth = 6;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(74, -44);
  g.lineTo(100, -18);
  g.moveTo(100, -44);
  g.lineTo(74, -18);
  g.stroke();
  g.lineCap = 'butt';
};

const ISLAND_ICONS: IslandIcon[] = [noIcon, lighthouseBeams, signalRings, treasureTrail, noIcon];

/** Hải đồ vẽ bằng canvas 2D; nhãn đảo đổi theo ngôn ngữ mà không phải dựng lại cảnh. */
export class ChartCanvas {
  readonly canvas: HTMLCanvasElement;
  private readonly g: Ctx;
  private readonly paper: CanvasPattern;
  private labels: string[] = [];
  private readonly texScale: number;

  /** width: bề rộng canvas (điểm ảnh); bản nhỏ dùng khi máy quay đang chạy để vẽ và tải lên GPU nhanh. */
  constructor(labels: string[], width = CHART_TEX_W) {
    [this.canvas, this.g] = createCanvas(width, Math.round((width * VIEW_H) / VIEW_W));
    this.texScale = width / VIEW_W;
    this.paper = makePaperPattern(this.g);
    this.setLabels(labels);
  }

  setLabels(labels: string[]): void {
    this.labels = labels;
  }

  draw(t: number, now: number, cam: ChartCamera): void {
    const g = this.g;
    g.setTransform(this.texScale, 0, 0, this.texScale, 0, 0);
    g.globalAlpha = 1;
    g.setLineDash([]);
    g.translate(VIEW_W * 0.5, VIEW_H * 0.5);
    g.scale(cam.z, cam.z);
    g.translate(-cam.x, -cam.y);
    const view = {
      x0: cam.x - (VIEW_W * 0.5) / cam.z,
      x1: cam.x + (VIEW_W * 0.5) / cam.z,
      y0: cam.y - (VIEW_H * 0.5) / cam.z,
      y1: cam.y + (VIEW_H * 0.5) / cam.z,
    };
    this.drawSheet(view);
    this.drawWaveMarks(now, view);
    this.drawHomeLand();
    this.drawSeaLabels(t);
    this.drawRose(t);
    this.drawMonster(t, now);
    ISLAND_SHAPES.forEach((I, i) => this.drawIsland(I, i, t, now));
    this.drawRoute(t, now);
    this.drawStar(t, now);
  }

  private drawSheet(view: { x0: number; x1: number; y0: number; y1: number }): void {
    const g = this.g;
    const innerW = CHART_W - FRAME_INNER * 2;
    const innerH = CHART_H - FRAME_INNER * 2;
    g.fillStyle = this.paper;
    g.fillRect(view.x0 - 20, view.y0 - 20, view.x1 - view.x0 + 40, view.y1 - view.y0 + 40);
    g.fillStyle = seaA(0.14);
    g.fillRect(FRAME_INNER, FRAME_INNER, innerW, innerH);
    // đường hướng gió toả ra từ hai hoa gió, như hải đồ portolan
    g.save();
    g.beginPath();
    g.rect(FRAME_INNER, FRAME_INNER, innerW, innerH);
    g.clip();
    g.strokeStyle = inkA(0.17);
    g.lineWidth = 1.1;
    g.beginPath();
    for (const [hx, hy] of [ROSE, [2260, 1500] as Point]) {
      for (let k = 0; k < 16; k++) {
        const an = (k / 16) * TAU;
        g.moveTo(hx, hy);
        g.lineTo(hx + Math.cos(an) * 3600, hy + Math.sin(an) * 3600);
      }
    }
    g.stroke();
    g.restore();
    g.strokeStyle = INK.ink;
    g.lineWidth = 4;
    g.strokeRect(FRAME_OUTER, FRAME_OUTER, CHART_W - FRAME_OUTER * 2, CHART_H - FRAME_OUTER * 2);
    g.lineWidth = 1.5;
    g.strokeRect(FRAME_INNER, FRAME_INNER, innerW, innerH);
    this.drawScaleBars();
  }

  /** Thước chia độ đen trắng xen kẽ quanh viền hải đồ. */
  private drawScaleBars(): void {
    const g = this.g;
    const STEP = 96;
    const BAR = 20;
    g.fillStyle = inkA(0.72);
    for (let x = FRAME_INNER, k = 0; x < CHART_W - FRAME_INNER; x += STEP, k++) {
      if (k % 2) continue;
      const w = Math.min(STEP, CHART_W - FRAME_INNER - x);
      g.fillRect(x, 60, w, BAR);
      g.fillRect(x, CHART_H - 80, w, BAR);
    }
    for (let y = FRAME_INNER, k = 0; y < CHART_H - FRAME_INNER; y += STEP, k++) {
      if (k % 2) continue;
      const h = Math.min(STEP, CHART_H - FRAME_INNER - y);
      g.fillRect(60, y, BAR, h);
      g.fillRect(CHART_W - 80, y, BAR, h);
    }
  }

  private drawWaveMarks(now: number, view: { x0: number; x1: number; y0: number; y1: number }): void {
    const g = this.g;
    g.lineWidth = 1.6;
    g.lineCap = 'round';
    for (const [mx, my, s, ph] of WAVE_MARKS) {
      if (mx < view.x0 - 40 || mx > view.x1 + 40 || my < view.y0 - 20 || my > view.y1 + 20) continue;
      const x = mx + Math.sin(now * 0.8 + ph) * 8;
      const y = my + Math.cos(now * 0.6 + ph) * 3;
      g.strokeStyle = inkA(0.22 + 0.12 * Math.sin(now * 1.1 + ph));
      g.beginPath();
      g.moveTo(x - 16 * s, y);
      g.quadraticCurveTo(x - 8 * s, y - 9 * s, x, y);
      g.quadraticCurveTo(x + 8 * s, y - 9 * s, x + 16 * s, y);
      g.stroke();
    }
    g.lineCap = 'butt';
  }

  /** Đất liền nơi có cảng nhà AMITECH. */
  private drawHomeLand(): void {
    const g = this.g;
    g.save();
    g.beginPath();
    g.rect(FRAME_INNER, FRAME_INNER, CHART_W - FRAME_INNER * 2, CHART_H - FRAME_INNER * 2);
    g.clip();
    g.lineJoin = 'round';
    g.strokeStyle = seaA(0.1);
    for (const w of [110, 60, 26]) {
      g.lineWidth = w;
      g.stroke(LAND);
    }
    g.fillStyle = INK.land;
    g.fill(LAND);
    g.strokeStyle = INK.ink;
    g.lineWidth = 3;
    g.stroke(LAND);
    hill(g, 150, 1130, 52);
    hill(g, 160, 1560, 56);
    hill(g, 330, 1650, 44);
    hill(g, 500, 1720, 36);
    pine(g, 120, 1300, 1.3);
    pine(g, 230, 1340, 1.2);
    pine(g, 250, 1500, 1.25);
    pine(g, 420, 1620, 1.1);
    pine(g, 150, 1700, 1.3);
    house(g, 330, 1350, 1.4);
    house(g, 366, 1368, 1.2, INK.gold);
    house(g, 300, 1376, 1.2, INK.greenDark);
    house(g, 352, 1320, 1.1);
    // cầu tàu
    g.strokeStyle = INK.hullDark;
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(378, 1392);
    g.lineTo(470, 1402);
    g.stroke();
    g.lineWidth = 2;
    g.beginPath();
    for (let k = 0; k < 5; k++) {
      g.moveTo(390 + k * 18, 1388);
      g.lineTo(390 + k * 18, 1410);
    }
    g.stroke();
    g.restore();
    text(g, 'AMITECH', 320, 1224, `700 38px ${SERIF}`, INK.ink, 'center', 6);
    text(g, 'Senior Fullstack Developer · 6.2021', 320, 1264, `italic 600 21px ${SERIF}`, inkA(0.9));
  }

  private drawSeaLabels(t: number): void {
    const g = this.g;
    const shown = seg(t, 13.8, 15.6);
    if (shown <= 0) return;
    for (const [x, y, size, rot, spacing, alpha, label] of SEA_LABELS) {
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.globalAlpha = shown * alpha;
      text(g, label, 0, 0, `italic 600 ${size}px ${SERIF}`, INK.ink, 'center', spacing);
      g.restore();
    }
  }

  private drawRose(t: number): void {
    const a = seg(t, 13.2, 15);
    if (a <= 0) return;
    const g = this.g;
    const R = 150;
    g.save();
    g.translate(ROSE[0], ROSE[1]);
    g.globalAlpha = a;
    g.rotate((1 - backOut(a)) * -1.6);
    g.strokeStyle = INK.ink;
    g.lineWidth = 2.2;
    g.beginPath();
    g.arc(0, 0, R, 0, TAU);
    g.stroke();
    g.lineWidth = 1;
    g.beginPath();
    g.arc(0, 0, R * 0.9, 0, TAU);
    g.moveTo(R * 0.5, 0);
    g.arc(0, 0, R * 0.5, 0, TAU);
    g.stroke();
    g.beginPath();
    for (let k = 0; k < 72; k++) {
      const an = (k / 72) * TAU;
      const r0 = k % 9 === 0 ? R * 0.84 : R * 0.9;
      g.moveTo(Math.cos(an) * r0, Math.sin(an) * r0);
      g.lineTo(Math.cos(an) * R, Math.sin(an) * R);
    }
    g.stroke();
    for (let k = 0; k < 8; k++) this.rosePoint((k * TAU) / 8 + TAU / 16, R * 0.52, 9, INK.paper, inkA(0.75));
    for (let k = 0; k < 4; k++) this.rosePoint((k * TAU) / 4 + TAU / 8, R * 0.8, 15, INK.gold, INK.paper);
    for (let k = 0; k < 4; k++) this.rosePoint((k * TAU) / 4, R * 1.14, 20, INK.ink, k === 0 ? INK.route : INK.paper);
    g.fillStyle = INK.gold;
    g.beginPath();
    g.arc(0, 0, 9, 0, TAU);
    g.fill();
    g.strokeStyle = INK.ink;
    g.lineWidth = 1.3;
    g.stroke();
    text(g, 'N', 0, -R * 1.33, `700 40px ${SERIF}`, INK.ink);
    g.restore();
  }

  /** Một cánh hoa gió gồm nửa tối và nửa sáng. */
  private rosePoint(angle: number, len: number, width: number, left: string, right: string): void {
    const g = this.g;
    g.save();
    g.rotate(angle);
    for (const [side, color] of [
      [-1, left],
      [1, right],
    ] as const) {
      g.beginPath();
      g.moveTo(0, -len);
      g.lineTo(side * width, -width);
      g.lineTo(0, 0);
      g.closePath();
      g.fillStyle = color;
      g.fill();
      g.strokeStyle = INK.ink;
      g.lineWidth = 1;
      g.stroke();
    }
    g.restore();
  }

  /** Thuỷ quái vùng chưa khám phá: ẩn dụ cho RAG · Vector Database đang nghiên cứu. */
  private drawMonster(t: number, now: number): void {
    const shown = seg(t, 14, 15.4);
    if (shown <= 0) return;
    const g = this.g;
    g.globalAlpha = shown;
    g.strokeStyle = inkA(0.4);
    g.lineWidth = 2;
    g.setLineDash([3, 12]);
    g.beginPath();
    g.moveTo(3116, 420);
    g.quadraticCurveTo(3010, 470, 3060, 560);
    g.quadraticCurveTo(3100, 640, 3116, 700);
    g.stroke();
    g.setLineDash([]);
    const b = Math.sin(now * 1.2) * 5;
    g.save();
    g.translate(2930, 1010);
    g.strokeStyle = INK.ink;
    g.lineWidth = 2.4;
    g.fillStyle = seaA(0.5);
    g.lineJoin = 'round';
    for (let k = 0; k < 3; k++) {
      const cx = k * 78;
      const r = 36 - k * 7;
      const yy = Math.sin(now * 1.2 + k * 0.9) * 5;
      g.beginPath();
      g.arc(cx, yy, r, Math.PI, TAU);
      g.closePath();
      g.fill();
      g.stroke();
      g.strokeStyle = inkA(0.5);
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(cx - r - 10, yy + 5);
      g.quadraticCurveTo(cx, yy + 13, cx + r + 10, yy + 5);
      g.stroke();
      g.strokeStyle = INK.ink;
      g.lineWidth = 2.4;
    }
    g.beginPath();
    g.moveTo(-60, b + 4);
    g.quadraticCurveTo(-84, -40 + b, -70, -78 + b);
    g.quadraticCurveTo(-58, -104 + b, -30, -96 + b);
    g.quadraticCurveTo(-8, -88 + b, -14, -72 + b);
    g.quadraticCurveTo(-42, -70 + b, -46, -52 + b);
    g.quadraticCurveTo(-48, -22 + b, -34, b + 4);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = INK.ink;
    g.beginPath();
    g.arc(-38, -84 + b, 3.2, 0, TAU);
    g.fill();
    g.fillStyle = seaA(0.5);
    g.beginPath();
    g.moveTo(214, 4 - b);
    g.quadraticCurveTo(232, -30 - b, 258, -44 - b);
    g.quadraticCurveTo(250, -22 - b, 262, -8 - b);
    g.quadraticCurveTo(240, -8 - b, 232, 6 - b);
    g.closePath();
    g.fill();
    g.stroke();
    text(g, 'RAG · Vector Database', 86, 60, `italic 600 27px ${SERIF}`, inkA(0.85));
    g.restore();
    g.globalAlpha = 1;
  }

  private drawIsland(I: IslandShape, idx: number, t: number, now: number): void {
    const g = this.g;
    const arrival = ARR[idx + 1]!;
    const reveal = seg(t, arrival - 0.5, arrival + 1.3);
    const known = seg(t, 13.6 + idx * 0.4, 14.8 + idx * 0.4);
    g.save();
    g.translate(I.x, I.y);
    // đảo chưa tới: chỉ là đường viền chấm và dấu hỏi
    if (reveal < 1 && known > 0) {
      g.globalAlpha = known * (1 - reveal) * 0.75;
      g.strokeStyle = INK.ink;
      g.lineWidth = 2;
      g.setLineDash([5, 9]);
      g.stroke(I.outer);
      g.setLineDash([]);
      text(g, '?', 0, 4, `italic 600 70px ${SERIF}`, inkA(0.55));
      g.globalAlpha = 1;
    }
    if (reveal > 0) {
      this.drawRevealedIsland(I, idx, reveal, now);
      this.drawIslandLabel(I, idx, reveal);
    }
    g.restore();
  }

  /** Mực loang ra từ tâm đảo khi tàu cập bến. */
  private drawRevealedIsland(I: IslandShape, idx: number, reveal: number, now: number): void {
    const g = this.g;
    const rr = I.R * 2.5 * easeOut(reveal);
    g.save();
    g.beginPath();
    for (let k = 0; k <= 40; k++) {
      const an = (k / 40) * TAU;
      const r2 = rr * (1 + 0.07 * Math.sin(an * 6 + I.seed) + 0.04 * Math.sin(an * 11));
      g.lineTo(Math.cos(an) * r2, Math.sin(an) * r2 * 0.86);
    }
    g.closePath();
    g.clip();
    const gr = g.createRadialGradient(0, 0, I.R * 0.5, 0, 0, I.R * 2.1);
    gr.addColorStop(0, seaA(0.5));
    gr.addColorStop(1, seaA(0));
    g.fillStyle = gr;
    g.fillRect(-I.R * 2.6, -I.R * 2.6, I.R * 5.2, I.R * 5.2);
    g.lineWidth = 1.2;
    for (let k = 1; k <= 4; k++) {
      g.save();
      g.scale(1 + k * 0.11, 1 + k * 0.145);
      g.strokeStyle = inkA(0.36 - k * 0.07);
      g.setLineDash([12, 6 + k * 5]);
      g.stroke(I.outer);
      g.restore();
    }
    g.setLineDash([]);
    g.fillStyle = INK.land;
    g.fill(I.outer);
    g.fillStyle = INK.green;
    g.globalAlpha = 0.8;
    g.fill(I.inner);
    g.globalAlpha = 1;
    g.strokeStyle = INK.ink;
    g.lineWidth = 2.6;
    g.stroke(I.outer);
    g.strokeStyle = inkA(0.3);
    g.lineWidth = 1;
    g.stroke(I.inner);
    ISLAND_ICONS[idx]?.(g, now);
    g.restore();
  }

  private drawIslandLabel(I: IslandShape, idx: number, reveal: number): void {
    const shown = seg(reveal, 0.55, 1);
    const label = this.labels[idx];
    if (shown <= 0 || !label) return;
    const g = this.g;
    const ly = I.lp * (I.R * 0.8 + (I.lp < 0 ? 84 : 66));
    const lx = I.lx ?? 0;
    let size = 30;
    g.font = `700 ${size}px ${SERIF}`;
    g.letterSpacing = '3px';
    let tw = g.measureText(label).width;
    if (tw > LABEL_MAX_W) {
      size = Math.floor((size * LABEL_MAX_W) / tw);
      g.font = `700 ${size}px ${SERIF}`;
      tw = g.measureText(label).width;
    }
    // chữ hiện dần từ trái sang như đang được viết
    g.save();
    g.beginPath();
    g.rect(lx - tw / 2 - 10, ly - 26, (tw + 20) * shown, 52);
    g.clip();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 7;
    g.strokeStyle = INK.paper;
    g.lineJoin = 'round';
    g.strokeText(label, lx, ly);
    g.fillStyle = INK.ink;
    g.fillText(label, lx, ly);
    g.restore();
    g.letterSpacing = '0px';
  }

  private drawRoute(t: number, now: number): void {
    const g = this.g;
    const plan = planAt(t) * RTOT;
    const d = shipD(t);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    // nét mực bút lông: còn ướt và đậm ở sát đầu bút, khô nhạt dần về sau
    g.setLineDash([]);
    g.strokeStyle = inkA(0.5);
    g.lineWidth = 4.2;
    strokeRoute(g, d, plan);
    if (plan > 0 && plan < RTOT) {
      g.strokeStyle = inkA(0.85);
      g.lineWidth = 6.5;
      strokeRoute(g, Math.max(d, plan - 150), plan);
      const wet = posAt(plan);
      g.fillStyle = inkA(0.9);
      g.beginPath();
      g.arc(wet.x, wet.y, 6, 0, TAU);
      g.fill();
    }
    g.strokeStyle = INK.route;
    g.lineWidth = 5.5;
    g.setLineDash([18, 12]);
    strokeRoute(g, 0, d);
    g.setLineDash([]);
    WP.forEach((p, i) => {
      const at = RL[i * NS]!;
      if (at > plan + 1) return;
      const done = at <= d + 1;
      g.fillStyle = done ? INK.route : INK.paper;
      g.strokeStyle = INK.ink;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(p[0], p[1], done ? 9 : 7, 0, TAU);
      g.fill();
      g.stroke();
    });
    if (isShipMoving(t)) this.drawWake(d, now);
    g.lineCap = 'butt';
  }

  /** Vệt sóng sau đuôi tàu khi tàu đang chạy. */
  private drawWake(d: number, now: number): void {
    const g = this.g;
    g.strokeStyle = INK.white;
    g.lineWidth = 3;
    for (let k = 1; k <= 6; k++) {
      const q = posAt(d - k * 22 - ((now * 34) % 22));
      const pa = q.a + Math.PI / 2;
      const wd = 8 + k * 5;
      g.globalAlpha = 0.8 - k * 0.12;
      g.beginPath();
      g.moveTo(q.x + Math.cos(pa) * wd, q.y + Math.sin(pa) * wd);
      g.quadraticCurveTo(
        q.x + Math.cos(q.a) * 10,
        q.y + Math.sin(q.a) * 10,
        q.x - Math.cos(pa) * wd,
        q.y - Math.sin(pa) * wd,
      );
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  /** Ngôi sao dẫn đường Solution Architect ở góc hải đồ. */
  private drawStar(t: number, now: number): void {
    const a = seg(t, 66.4, 68.6);
    if (a <= 0) return;
    const g = this.g;
    const x = 3030;
    const y = 196;
    const twinkle = 0.5 + 0.5 * Math.sin(now * 3);
    const pts: Point[] = [
      [2800, 250],
      [2850, 170],
      [2920, 205],
      [2955, 130],
      [x, y],
    ];
    g.save();
    g.globalAlpha = a;
    g.strokeStyle = inkA(0.5);
    g.lineWidth = 1.4;
    g.setLineDash([4, 6]);
    g.beginPath();
    pts.forEach((p) => g.lineTo(p[0], p[1]));
    g.stroke();
    g.setLineDash([]);
    pts.slice(0, 4).forEach((p, i) => {
      g.fillStyle = INK.gold;
      starPath(g, p[0], p[1], 7 + 2 * Math.sin(now * 2 + i), 4, 0.35);
      g.fill();
      g.strokeStyle = INK.ink;
      g.lineWidth = 1;
      g.stroke();
    });
    const gr = g.createRadialGradient(x, y, 0, x, y, 150);
    gr.addColorStop(0, `rgba(255,214,120,${0.7 + 0.25 * twinkle})`);
    gr.addColorStop(1, 'rgba(255,214,120,0)');
    g.fillStyle = gr;
    g.fillRect(x - 150, y - 150, 300, 300);
    g.fillStyle = INK.gold;
    starPath(g, x, y, 44 * backOut(a) + 4 * twinkle, 8, 0.36, now * 0.15);
    g.fill();
    g.strokeStyle = INK.ink;
    g.lineWidth = 1.7;
    g.stroke();
    g.fillStyle = INK.paper;
    starPath(g, x, y, 15, 4, 0.4, now * 0.15);
    g.fill();
    text(g, 'SOLUTION ARCHITECT', x - 92, y + 80, `700 24px ${SERIF}`, INK.ink, 'center', 3);
    g.restore();
  }
}
