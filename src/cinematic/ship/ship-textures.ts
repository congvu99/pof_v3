import { RepeatWrapping, type CanvasTexture } from 'three';
import type { Ctx } from '../map/chart-ink';
import { rng, TAU } from '../math';
import { paintTexture } from '../three-utils';

export interface ShipTextures {
  hull: CanvasTexture;
  sail: CanvasTexture;
  crest: CanvasTexture;
}

const ANISOTROPY = 4;
const PLANK_ROWS = 16;

function paintHull(g: Ctx, w: number, h: number, r: () => number): void {
  g.fillStyle = '#553319';
  g.fillRect(0, 0, w, h);
  // vân gỗ
  for (let k = 0; k < 800; k++) {
    g.strokeStyle = `rgba(${r() > 0.5 ? '20,10,4' : '132,86,44'},${(0.06 + r() * 0.13).toFixed(3)})`;
    g.lineWidth = 0.6 + r() * 1.6;
    const x = r() * w;
    const y = r() * h;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 20 + r() * 70, y + (r() - 0.5) * 2);
    g.stroke();
  }
  // ván ghép so le và đinh tán
  const rh = h / PLANK_ROWS;
  for (let k = 0; k < PLANK_ROWS; k++) {
    g.fillStyle = 'rgba(12,6,2,.8)';
    g.fillRect(0, k * rh - 1, w, 2.2);
    for (let x = (k % 2) * 38 + r() * 18; x < w; x += 76 + r() * 12) {
      g.fillStyle = 'rgba(12,6,2,.8)';
      g.fillRect(x, k * rh, 1.6, rh);
      g.fillStyle = 'rgba(196,156,96,.55)';
      g.fillRect(x + 4, k * rh + rh / 2 - 1, 2, 2);
      g.fillRect(x - 6, k * rh + rh / 2 - 1, 2, 2);
    }
  }
  // nẹp mạn và dải hắc ín quanh mớn nước
  g.fillStyle = 'rgba(18,9,3,.82)';
  for (const v of [0.1, 0.2, 0.8, 0.9]) g.fillRect(0, v * h - 5, w, 10);
  const tar = g.createLinearGradient(0, 0, 0, h);
  tar.addColorStop(0.24, 'rgba(8,5,3,0)');
  tar.addColorStop(0.36, 'rgba(8,5,3,.6)');
  tar.addColorStop(0.64, 'rgba(8,5,3,.6)');
  tar.addColorStop(0.76, 'rgba(8,5,3,0)');
  g.fillStyle = tar;
  g.fillRect(0, 0, w, h);
}

function paintCloth(g: Ctx, w: number, h: number, r: () => number): void {
  g.fillStyle = '#e6d6b0';
  g.fillRect(0, 0, w, h);
  for (let k = 0; k < 60; k++) {
    const x = r() * w;
    const y = r() * h;
    const rad = 20 + r() * 60;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(120,90,50,${(0.03 + r() * 0.07).toFixed(3)})`);
    gr.addColorStop(1, 'rgba(120,90,50,0)');
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // đường may các tấm vải và viền buồm
  g.strokeStyle = 'rgba(90,64,34,.5)';
  g.lineWidth = 1.6;
  for (let k = 1; k < 8; k++) {
    g.beginPath();
    g.moveTo((k * w) / 8, 0);
    g.lineTo((k * w) / 8, h);
    g.stroke();
  }
  g.strokeStyle = 'rgba(90,64,34,.35)';
  g.lineWidth = 1;
  for (let k = 1; k < 4; k++) {
    g.beginPath();
    g.moveTo(0, (k * h) / 4);
    g.lineTo(w, (k * h) / 4);
    g.stroke();
  }
  g.strokeStyle = 'rgba(60,40,20,.7)';
  g.lineWidth = 6;
  g.strokeRect(2, 2, w - 4, h - 4);
}

/** Huy hiệu hoa gió in trên buồm lớn. */
function paintCrest(g: Ctx, w: number, h: number, r: () => number): void {
  paintCloth(g, w, h, r);
  g.translate(w / 2, h * 0.52);
  g.fillStyle = 'rgba(132,38,24,.8)';
  g.strokeStyle = 'rgba(132,38,24,.8)';
  g.lineWidth = 7;
  g.beginPath();
  g.arc(0, 0, 84, 0, TAU);
  g.stroke();
  for (let k = 0; k < 8; k++) {
    g.save();
    g.rotate((k / 8) * TAU);
    const len = k % 2 ? 44 : 74;
    g.beginPath();
    g.moveTo(0, -len);
    g.lineTo(-13, -13);
    g.lineTo(0, 0);
    g.lineTo(13, -13);
    g.closePath();
    g.fill();
    g.restore();
  }
}

/** Tạo texture cho một con tàu. Mỗi tàu có bộ riêng để giải phóng độc lập khi rời trang. */
export function createShipTextures(): ShipTextures {
  const r = rng(21);
  const hull = paintTexture(512, 256, (g, w, h) => paintHull(g, w, h, r));
  hull.wrapS = RepeatWrapping;
  const sail = paintTexture(256, 256, (g, w, h) => paintCloth(g, w, h, r));
  const crest = paintTexture(256, 256, (g, w, h) => paintCrest(g, w, h, r));
  for (const texture of [hull, sail, crest]) texture.anisotropy = ANISOTROPY;
  return { hull, sail, crest };
}
