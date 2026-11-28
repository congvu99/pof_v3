import { expect, test } from '@playwright/test';

const NARROW_WIDTH = 375;

test.describe('màn hẹp 375px', () => {
  test.use({ viewport: { width: NARROW_WIDTH, height: 812 } });

  for (const path of ['/vi/', '/en/']) {
    test(`${path} không cuộn ngang và không tải cảnh 3D`, async ({ page }) => {
      const scripts: string[] = [];
      page.on('request', (request) => {
        if (request.resourceType() === 'script') scripts.push(request.url());
      });
      await page.goto(path, { waitUntil: 'load' });
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth).toBeLessThanOrEqual(NARROW_WIDTH);
      expect(scripts.filter((url) => /engine|three|client\./.test(url))).toEqual([]);
      await expect(page.locator('#top .scene-poster')).toBeVisible();
    });
  }
});
