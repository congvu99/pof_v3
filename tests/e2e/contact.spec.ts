import { expect, test, type Page } from '@playwright/test';

/** Mọi test chặn endpoint Web3Forms: không bao giờ gửi thư thật. */
const WEB3FORMS = 'https://api.web3forms.com/submit';
/** Chuỗi hiệu ứng khoảng 3.5 giây; WebGL phần mềm trên CI chậm hơn nên chừa dư. */
const SEQUENCE_TIMEOUT_MS = 8000;

const PAGES = [
  { path: '/vi/lien-he/', lang: 'vi', other: '/en/contact/', home: '/vi/', submit: 'Niêm phong & gửi' },
  { path: '/en/contact/', lang: 'en', other: '/vi/lien-he/', home: '/en/', submit: 'Seal & send' },
] as const;

const LETTER = { name: 'Trần Thị Bình', email: 'binh@example.com', message: 'Xin chào, tôi muốn trao đổi về dự án.' };

async function fillLetter(page: Page): Promise<void> {
  await page.getByLabel('Tên của bạn').fill(LETTER.name);
  await page.getByLabel('Email').fill(LETTER.email);
  await page.getByLabel('Nội dung').fill(LETTER.message);
}

for (const contactPage of PAGES) {
  test(`${contactPage.path} trả 200, đúng ngôn ngữ, đổi ngôn ngữ sang trang liên hệ kia`, async ({ page }) => {
    const response = await page.goto(contactPage.path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', new RegExp(`^${contactPage.lang}`));
    await expect(page.locator('[data-lang-switch]')).toHaveAttribute('href', contactPage.other);
    await expect(page.getByRole('button', { name: contactPage.submit })).toBeVisible();
  });
}

test('nút Liên hệ ở thanh trên trang chủ dẫn tới trang liên hệ', async ({ page }) => {
  await page.goto('/vi/');
  await page.locator('header').getByRole('link', { name: 'Liên hệ' }).click();
  await expect(page).toHaveURL(/\/vi\/lien-he\/$/);
});

test('form rỗng: không gửi request, focus ô lỗi đầu tiên', async ({ page }) => {
  let requests = 0;
  await page.route(WEB3FORMS, (route) => {
    requests += 1;
    return route.fulfill({ json: { success: true } });
  });
  await page.goto('/vi/lien-he/');
  await page.getByRole('button', { name: 'Niêm phong & gửi' }).click();

  const name = page.getByLabel('Tên của bạn');
  await expect(name).toBeFocused();
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  await expect(name).toHaveAttribute('aria-describedby', 'letter-name-error');
  await expect(page.locator('#letter-name-error')).toBeVisible();
  await expect(page.locator('#letter-message-error')).toBeVisible();
  expect(requests).toBe(0);
});

test('gửi thành công: chạy chuỗi hiệu ứng, hiện thẻ cảm ơn có tên, gửi đúng trường', async ({ page }) => {
  const bodies: Record<string, unknown>[] = [];
  await page.route(WEB3FORMS, (route) => {
    bodies.push(route.request().postDataJSON() as Record<string, unknown>);
    return route.fulfill({ json: { success: true, body: { message: 'Email sent successfully!' } } });
  });
  await page.goto('/vi/lien-he/');
  await fillLetter(page);
  await page.getByRole('button', { name: 'Niêm phong & gửi' }).click();

  const title = page.locator('[data-thanks-title]');
  await expect(title).toBeVisible({ timeout: SEQUENCE_TIMEOUT_MS });
  await expect(title).toHaveText(`Cảm ơn ${LETTER.name}.`);
  await expect(title).toBeFocused();
  await expect(page.locator('[data-contact-status]')).toHaveText('Đã gửi thư');
  await expect(page.locator('.fold-proxy')).toHaveCount(0);

  expect(bodies).toHaveLength(1);
  expect(bodies[0]).toMatchObject({
    access_key: 'e2e-test-key',
    name: LETTER.name,
    email: LETTER.email,
    message: LETTER.message,
  });
  expect(bodies[0]).not.toHaveProperty('botcheck');

  await page.getByRole('button', { name: 'Viết thư khác' }).click();
  await expect(page.getByLabel('Tên của bạn')).toHaveValue('');
  await expect(page.getByLabel('Nội dung')).toHaveValue('');
  await expect(page.locator('[data-thanks]')).toBeHidden();
});

test('gửi lỗi: chạy ngược, form còn nguyên nội dung, có lỗi và mailto', async ({ page }) => {
  await page.route(WEB3FORMS, (route) => route.fulfill({ status: 500, body: 'error' }));
  await page.goto('/vi/lien-he/');
  await fillLetter(page);
  const submit = page.getByRole('button', { name: 'Niêm phong & gửi' });
  await submit.click();

  const sendError = page.locator('[data-send-error]');
  await expect(sendError).toBeVisible({ timeout: SEQUENCE_TIMEOUT_MS });
  await expect(sendError.locator('a[href^="mailto:"]')).toBeVisible();
  await expect(submit).toBeFocused();
  await expect(submit).toBeEnabled();
  await expect(page.getByLabel('Tên của bạn')).toHaveValue(LETTER.name);
  await expect(page.getByLabel('Nội dung')).toHaveValue(LETTER.message);
  await expect(page.locator('[data-thanks]')).toBeHidden();
  await expect(page.locator('.fold-proxy')).toHaveCount(0);
});

test('bấm gửi liên tiếp chỉ gửi một request', async ({ page }) => {
  let requests = 0;
  await page.route(WEB3FORMS, (route) => {
    requests += 1;
    return route.fulfill({ json: { success: true } });
  });
  await page.goto('/vi/lien-he/');
  await fillLetter(page);
  const form = page.locator('[data-letter]');
  await form.evaluate((el: HTMLFormElement) => {
    el.requestSubmit();
    el.requestSubmit();
    el.requestSubmit();
  });
  await expect(page.locator('[data-thanks-title]')).toBeVisible({ timeout: SEQUENCE_TIMEOUT_MS });
  expect(requests).toBe(1);
});

test('tên có ký tự $ hiện đúng nguyên văn trong lời cảm ơn', async ({ page }) => {
  await page.route(WEB3FORMS, (route) => route.fulfill({ json: { success: true } }));
  await page.goto('/vi/lien-he/');
  await fillLetter(page);
  await page.getByLabel('Tên của bạn').fill("An $& $' Co");
  await page.getByRole('button', { name: 'Niêm phong & gửi' }).click();
  await expect(page.locator('[data-thanks-title]')).toHaveText("Cảm ơn An $& $' Co.", { timeout: SEQUENCE_TIMEOUT_MS });
});

test('trang liên hệ không cuộn ngang', async ({ page }) => {
  await page.goto('/vi/lien-he/');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
