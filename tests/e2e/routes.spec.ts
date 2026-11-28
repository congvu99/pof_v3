import { expect, test } from '@playwright/test';

const LOCALES = [
  { path: '/vi/', lang: 'vi', other: '/en/', cv: 'Tải CV', contact: 'Liên hệ' },
  { path: '/en/', lang: 'en', other: '/vi/', cv: 'Download CV', contact: 'Get in touch' },
] as const;
const CHAPTER = 'grid-digitization';

for (const locale of LOCALES) {
  test(`${locale.path} trả 200, đúng ngôn ngữ và có đủ section`, async ({ page }) => {
    const response = await page.goto(locale.path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', new RegExp(`^${locale.lang}`));
    await expect(page.locator('h1')).toHaveCount(1);
    expect(await page.locator('[data-scene-section]').count()).toBeGreaterThanOrEqual(10);
  });

  test(`${locale.path} đổi ngôn ngữ giữ #chặng`, async ({ page }) => {
    await page.goto(`${locale.path}#${CHAPTER}`);
    const switcher = page.locator('[data-lang-switch]').first();
    await expect(switcher).toHaveAttribute('href', new RegExp(`${locale.other}#${CHAPTER}$`));
    await switcher.click();
    await expect(page).toHaveURL(new RegExp(`${locale.other}#${CHAPTER}$`));
  });

  test(`${locale.path} Tải CV và Liên hệ luôn trong khung nhìn`, async ({ page }) => {
    await page.goto(`${locale.path}#${CHAPTER}`);
    const header = page.locator('header');
    await expect(header.getByRole('link', { name: locale.cv })).toBeInViewport();
    await expect(header.getByRole('link', { name: locale.contact })).toBeInViewport();
  });
}

test('CV PDF tải được', async ({ page, request }) => {
  await page.goto('/vi/');
  const href = await page.locator('header a[download]').getAttribute('href');
  expect(href).toBeTruthy();
  const response = await request.get(href!);
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('pdf');
});

test('đường dẫn lạ trả trang 404 song ngữ', async ({ page }) => {
  const response = await page.goto('/khong-co-trang-nay/');
  expect(response?.status()).toBe(404);
  await expect(page.locator('a[href="/vi/"]')).toBeVisible();
  await expect(page.locator('a[href="/en/"]')).toBeVisible();
});
