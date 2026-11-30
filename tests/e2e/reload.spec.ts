import { expect, test } from '@playwright/test';

const CHAPTER = 'grid-digitization';

test('tải lại trang luôn về đầu trang', async ({ page }) => {
  await page.goto('/vi/');
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight / 2, behavior: 'instant' }));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await page.reload({ waitUntil: 'load' });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test('tải lại trang có #chặng cũng về đầu trang và bỏ #chặng', async ({ page }) => {
  await page.goto(`/vi/#${CHAPTER}`);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await page.reload({ waitUntil: 'load' });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  expect(new URL(page.url()).hash).toBe('');
});

test('mở link có #chặng (không phải tải lại) vẫn nhảy tới chặng', async ({ page }) => {
  await page.goto(`/vi/#${CHAPTER}`);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});
