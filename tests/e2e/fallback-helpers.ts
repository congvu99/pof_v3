import { expect, type Page } from '@playwright/test';

/** Chunk engine three.js; bản dự phòng không được tải nó. */
const ENGINE_CHUNK = /\/_astro\/engine\.[\w-]+\.js/;
/** Đợi sau sự kiện load đủ lâu để engine (nếu có) bắt đầu tải. */
const SETTLE_MS = 2500;

/** Mở /vi/ và trả về các request tới chunk engine. */
export async function collectEngineRequests(page: Page): Promise<string[]> {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (ENGINE_CHUNK.test(request.url())) requests.push(request.url());
  });
  await page.goto('/vi/', { waitUntil: 'load' });
  await page.waitForTimeout(SETTLE_MS);
  return requests;
}

/** Trang vẫn đủ poster và nội dung khi không có cảnh 3D. */
export async function expectStaticContent(page: Page): Promise<void> {
  await expect(page.locator('html')).not.toHaveClass(/cinematic-on/);
  await expect(page.locator('#top .scene-poster')).toBeVisible();
  await expect(page.locator('#contact')).toContainText('Hải trình còn tiếp diễn');
}
