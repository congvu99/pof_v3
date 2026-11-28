import { TAU } from '../math';
import { createCanvas, hill, house, INK, palm, pine, type Ctx } from './chart-ink';

/*
 * Hình vẽ cho các lớp giấy dựng: gốc toạ độ là chân lớp giấy, trục y âm hướng lên.
 * Mỗi đảo gồm 3 lớp xếp từ sau ra trước.
 */

/** Kích thước lớp giấy theo đơn vị bản đồ; POP_GROUND là phần giấy thừa dưới chân. */
export const POP_W = 320;
export const POP_H = 250;
export const POP_GROUND = 8.75;
/** Thu nhỏ để công trình cao nhất (hải đăng, cần cẩu) vẫn nằm trọn trong khung hình cận cảnh. */
export const POP_FIT = 0.68;
/** Thu thấp hải đăng để mái đèn không chạm mép trên khung hình. */
export const LIGHTHOUSE_FIT = 0.85;

export interface PopLayer {
  /** Khoảng lệch so với tâm đảo theo trục sâu (đơn vị bản đồ). */
  z: number;
  draw: (g: Ctx) => void;
}

function flagPole(g: Ctx, x: number, height: number, color: string, droop: number): void {
  g.strokeStyle = INK.ink;
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(x, 0);
  g.lineTo(x, -height);
  g.stroke();
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, -height);
  g.lineTo(x + 22, -height + 7 + droop);
  g.lineTo(x, -height + 15);
  g.closePath();
  g.fill();
  g.lineWidth = 1.2;
  g.stroke();
}

function rock(g: Ctx, x: number, w: number, h: number): void {
  g.fillStyle = INK.rock;
  g.strokeStyle = INK.ink;
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(x - w, 0);
  g.quadraticCurveTo(x - w * 0.7, -h, x - w * 0.1, -h * 0.9);
  g.quadraticCurveTo(x + w * 0.6, -h * 1.1, x + w, 0);
  g.closePath();
  g.fill();
  g.stroke();
}

function crate(g: Ctx, x: number, y: number, color: string): void {
  g.fillStyle = color;
  g.fillRect(x, y, 36, 18);
  g.strokeStyle = INK.ink;
  g.lineWidth = 1.2;
  g.strokeRect(x, y, 36, 18);
  g.lineWidth = 0.8;
  g.beginPath();
  for (let k = 1; k < 5; k++) {
    g.moveTo(x + k * 7.2, y + 2);
    g.lineTo(x + k * 7.2, y + 16);
  }
  g.stroke();
}

function drawLighthouse(g: Ctx): void {
  g.save();
  g.scale(LIGHTHOUSE_FIT, LIGHTHOUSE_FIT);
  g.beginPath();
  g.moveTo(-9, 0);
  g.lineTo(25, 0);
  g.lineTo(18, -100);
  g.lineTo(-2, -100);
  g.closePath();
  g.fillStyle = INK.white;
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = INK.route;
  for (let k = 0; k < 3; k++) g.fillRect(-20, -84 + k * 32, 60, 15);
  g.restore();
  g.strokeStyle = INK.ink;
  g.lineWidth = 1.5;
  g.stroke();
  g.fillStyle = INK.hullDark;
  g.fillRect(-7, -106, 30, 6);
  g.fillStyle = '#ffd27a';
  g.fillRect(-1, -124, 18, 18);
  g.strokeRect(-1, -124, 18, 18);
  g.fillStyle = INK.route;
  g.beginPath();
  g.moveTo(-6, -124);
  g.lineTo(8, -142);
  g.lineTo(22, -124);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
}

function drawTower(g: Ctx): void {
  g.strokeStyle = INK.ink;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-6, 0);
  g.lineTo(12, -124);
  g.lineTo(30, 0);
  g.stroke();
  g.lineWidth = 1.2;
  g.beginPath();
  for (let k = 0; k < 4; k++) {
    const y0 = -k * 30;
    const y1 = y0 - 30;
    const w0 = 18 * (1 - k * 0.24);
    const w1 = 18 * (1 - (k + 1) * 0.24);
    g.moveTo(12 - w0, y0);
    g.lineTo(12 + w1, y1);
    g.moveTo(12 + w0, y0);
    g.lineTo(12 - w1, y1);
    g.moveTo(12 - w0, y0);
    g.lineTo(12 + w0, y0);
  }
  g.stroke();
  g.fillStyle = INK.route;
  g.beginPath();
  g.arc(12, -128, 7, 0, TAU);
  g.fill();
  g.stroke();
}

function drawClinic(g: Ctx): void {
  house(g, -52, 0, 1.9, INK.white);
  g.fillStyle = INK.route;
  g.fillRect(-54.5, -18, 5, 13);
  g.fillRect(-58.5, -14, 13, 5);
  house(g, 38, 0, 1.15);
}

function drawChest(g: Ctx): void {
  g.save();
  g.scale(1.2, 1.2);
  g.translate(-9, 0);
  g.fillStyle = '#6a4222';
  g.strokeStyle = INK.ink;
  g.lineWidth = 1.2;
  g.fillRect(-18, -28, 54, 28);
  g.strokeRect(-18, -28, 54, 28);
  g.beginPath();
  g.moveTo(-18, -28);
  g.lineTo(-18, -38);
  g.quadraticCurveTo(9, -58, 36, -38);
  g.lineTo(36, -28);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = INK.gold;
  g.fillRect(-18, -19, 54, 5);
  g.fillRect(5, -46, 8, 46);
  g.strokeRect(-18, -28, 54, 28);
  g.fillStyle = '#3f7a56';
  g.beginPath();
  g.moveTo(9, -25);
  g.lineTo(15, -17);
  g.lineTo(9, -9);
  g.lineTo(3, -17);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
}

function drawCrane(g: Ctx): void {
  g.save();
  // thu thấp cần cẩu để không chạm mép trên khung hình
  g.scale(0.68, 0.68);
  g.strokeStyle = INK.ink;
  g.lineWidth = 3.4;
  g.beginPath();
  g.moveTo(70, 0);
  g.lineTo(70, -126);
  g.moveTo(90, -106);
  g.lineTo(-30, -126);
  g.stroke();
  g.lineWidth = 1.3;
  g.beginPath();
  g.moveTo(70, -144);
  g.lineTo(-30, -126);
  g.moveTo(70, -144);
  g.lineTo(90, -106);
  g.moveTo(70, -144);
  g.lineTo(70, -126);
  for (let k = 0; k < 4; k++) {
    g.moveTo(62, -k * 31);
    g.lineTo(78, -31 - k * 31);
    g.moveTo(78, -k * 31);
    g.lineTo(62, -31 - k * 31);
  }
  g.moveTo(-8, -124);
  g.lineTo(-8, -74);
  g.stroke();
  crate(g, -26, -74, INK.wash);
  g.restore();
}

function drawSlipway(g: Ctx): void {
  g.strokeStyle = INK.hullDark;
  g.lineWidth = 3.4;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-96, -4);
  g.quadraticCurveTo(-44, 5, 10, -8);
  g.stroke();
  g.lineWidth = 2.4;
  for (let k = 0; k < 7; k++) {
    const x = -88 + k * 15;
    const y = -2 + Math.sin((k / 6) * Math.PI) * 4;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x - 5, y - 18, x + 2, y - 34);
    g.stroke();
  }
  g.lineCap = 'butt';
  crate(g, 40, -18, INK.route);
  crate(g, 46, -36, INK.gold);
  crate(g, 78, -18, INK.wash);
}

const FLAG_COLORS = [INK.route, INK.gold, INK.wash, INK.greenDark, INK.roof];

/** Lớp giấy dựng của 5 đảo, theo thứ tự chặng. */
export const POP_LAYERS: PopLayer[][] = [
  [
    { z: -34, draw: (g) => (hill(g, -60, 0, 46), hill(g, 34, 0, 62)) },
    { z: 4, draw: (g) => FLAG_COLORS.forEach((c, i) => flagPole(g, -66 + i * 30, 62 + (i % 2) * 16, c, (i % 2) * 3)) },
    { z: 40, draw: (g) => (pine(g, -98, 0, 1.3), pine(g, -28, 0, 1.55), pine(g, 78, 0, 1.25), pine(g, 110, 0, 1)) },
  ],
  [
    { z: -32, draw: (g) => (hill(g, -62, 0, 44), house(g, -14, 0, 1.3), pine(g, 74, 0, 1.25)) },
    { z: 6, draw: drawLighthouse },
    { z: 38, draw: (g) => (rock(g, -20, 34, 22), rock(g, 34, 26, 16), pine(g, -92, 0, 0.95)) },
  ],
  [
    { z: -32, draw: (g) => (hill(g, 46, 0, 52), pine(g, 98, 0, 1.15), pine(g, -100, 0, 1.05)) },
    { z: 4, draw: drawTower },
    { z: 40, draw: drawClinic },
  ],
  [
    { z: -32, draw: (g) => (hill(g, -24, 0, 40), palm(g, -108, 0, 1.5, 0.4)) },
    { z: 6, draw: drawChest },
    { z: 40, draw: (g) => (palm(g, 96, 0, 1.2, -0.5), rock(g, -70, 20, 12)) },
  ],
  [
    { z: -32, draw: (g) => (hill(g, -98, 0, 38), house(g, -58, 0, 1.5, INK.greenDark)) },
    { z: 4, draw: drawCrane },
    { z: 40, draw: drawSlipway },
  ],
];

const POP_TEX_W = 512;
const POP_TEX_H = 400;
/** Bề rộng viền giấy trắng ngà quanh hình cắt. */
const CUT_MARGIN = 7;

/** Vẽ một lớp giấy cắt ra canvas: hình vẽ nằm trên nền giấy trắng ngà viền rộng, phần còn lại trong suốt. */
export function makePopCanvas(draw: (g: Ctx) => void): HTMLCanvasElement {
  const [art, g] = createCanvas(POP_TEX_W, POP_TEX_H);
  g.translate(POP_TEX_W / 2, POP_TEX_H - 14);
  g.scale(2.08, 2.08);
  g.lineJoin = 'round';
  draw(g);
  const [out, o] = createCanvas(POP_TEX_W, POP_TEX_H);
  // vẽ lệch 16 hướng rồi tô đặc để được viền giấy bao quanh hình
  for (let k = 0; k < 16; k++)
    o.drawImage(art, Math.cos((k / 16) * TAU) * CUT_MARGIN, Math.sin((k / 16) * TAU) * CUT_MARGIN);
  o.globalCompositeOperation = 'source-in';
  o.fillStyle = '#efe3c2';
  o.fillRect(0, 0, POP_TEX_W, POP_TEX_H);
  o.globalCompositeOperation = 'source-over';
  o.drawImage(art, 0, 0);
  return out;
}
