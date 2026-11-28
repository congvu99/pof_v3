import { expect, test } from '@playwright/test';
import { collectEngineRequests } from './fallback-helpers';

test.describe('giảm chuyển động', () => {
  test.use({ reducedMotion: 'reduce' });

  // Chủ site chọn luôn chạy phim kể cả khi hệ điều hành tắt hiệu ứng (Windows Server, máy remote).
  test('màn rộng vẫn chạy cảnh 3D, nội dung vẫn đọc được', async ({ page, isMobile }) => {
    test.skip(isMobile, 'màn hẹp luôn dùng poster');
    expect((await collectEngineRequests(page)).length).toBeGreaterThan(0);
    await expect(page.locator('html')).toHaveClass(/cinematic-on/, { timeout: 15_000 });
    await expect(page.locator('#contact')).toContainText('Hải trình còn tiếp diễn');
  });
});

test('màn rộng có WebGL2: tải engine sau load và ẩn poster', async ({ page, isMobile }) => {
  test.skip(isMobile, 'màn hẹp luôn dùng poster');
  expect((await collectEngineRequests(page)).length).toBeGreaterThan(0);
  await expect(page.locator('html')).toHaveClass(/cinematic-on/, { timeout: 15_000 });
});
