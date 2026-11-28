/*
 * Chụp poster tĩnh cho từng section từ engine thật, qua trang thử /dev/stage/ của dev server.
 * Chạy: npm run dev (cửa sổ khác), rồi: npm run posters [-- http://127.0.0.1:4321]
 * Ghi đè public/posters/<id>.avif và <id>.webp.
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import sharp from 'sharp';

const BASE_URL = process.argv[2] ?? process.env.POSTER_BASE_URL ?? 'http://127.0.0.1:4321';
const OUT_DIR = path.resolve('public/posters');
const WIDTH = 1600;
const HEIGHT = 900;
const READY_TIMEOUT_MS = 60_000;
/** Chất lượng nén: poster nằm dưới lớp phủ tối nên nén mạnh vẫn không lộ khối. */
const AVIF_QUALITY = 50;
const WEBP_QUALITY = 72;
/** Nhãn trên hải đồ theo tiếng Việt, ngôn ngữ mặc định của site. */
const POSTER_LANG = 'vi';

/** Mốc t của khung hình đại diện cho từng section (khớp ảnh trong bản xem thử). */
const POSTERS = [
  { id: 'top', t: 4.6 },
  { id: 'experience', t: 17 },
  { id: 'ghg-inventory', t: 26 },
  { id: 'grid-digitization', t: 35 },
  { id: 'hospital-guarantee', t: 44 },
  { id: 'green-ruby', t: 53 },
  { id: 'devops', t: 62 },
  { id: 'architect', t: 71 },
  { id: 'skills', t: 76 },
  { id: 'contact', t: 85 },
];

async function capture(page, { id, t }) {
  const url = `${BASE_URL}/dev/stage/?t=${t}&lang=${POSTER_LANG}&w=${WIDTH}&h=${HEIGHT}`;
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForSelector('body[data-ready]', { timeout: READY_TIMEOUT_MS });
  // thanh công cụ của dev server nằm đè lên canvas
  await page.addStyleTag({ content: 'astro-dev-toolbar { display: none !important; }' });
  const png = await page.locator('#stage').screenshot({ type: 'png' });
  const image = sharp(png).resize(WIDTH, HEIGHT);
  await image
    .clone()
    .avif({ quality: AVIF_QUALITY })
    .toFile(path.join(OUT_DIR, `${id}.avif`));
  await image
    .clone()
    .webp({ quality: WEBP_QUALITY })
    .toFile(path.join(OUT_DIR, `${id}.webp`));
  console.log(`poster ${id} (t=${t})`);
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  // POSTER_BROWSER_CHANNEL=chrome để dùng Chrome đã cài khi chưa tải trình duyệt của Playwright.
  const browser = await chromium.launch({
    channel: process.env.POSTER_BROWSER_CHANNEL,
    args: ['--ignore-gpu-blocklist', '--use-gl=angle', '--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
    for (const poster of POSTERS) await capture(page, poster);
  } finally {
    await browser.close();
  }
}

await main();
