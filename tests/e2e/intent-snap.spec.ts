import { expect, test, type Page } from '@playwright/test';

/** Sai số khi so vị trí cuộn với điểm đọc. */
const TOLERANCE_PX = 4;
/** Đủ cho hẹn giờ lặng (120ms) + trượt (800ms) + khoảng dư; chờ đích cho phép gấp 5 vì WebGL phần mềm làm rAF chậm. */
const SETTLE_MS = 1600;
/** Một nấc chuột. */
const NOTCH_PX = 120;
/** Chuỗi quán tính khoảng 1s, dài hơn hẹn giờ lặng cộng thời gian trượt. */
const INERTIA_EVENTS = 60;
const FRAME_MS = 16;
/** Chiều cao màn hình laptop thấp, nơi khung Kỹ năng không vừa ngay ở điểm đọc đầu. */
const SHORT_VIEWPORT_H = 720;
/** Thanh trên cố định (4rem); đầu khung chữ phải nằm dưới mức này. */
const TOP_BAR_PX = 64;
/** Dải letterbox dưới đáy của FilmOverlay (9svh). */
const LETTERBOX_RATIO = 0.09;
/** Chiều cao màn hình cho điểm đọc lẻ pixel (ngưỡng 3% không chia hết). */
const FRACTIONAL_VIEWPORT_H = 730;
/** Phần màn hình phía trên mép section ở điểm đọc; khớp ENTER_LINE của ScrollTimeline. */
const ENTER_LINE = 0.03;
/** Màn chờ rút chậm nhất sau MAX_WAIT_MS (7s) của PageLoader, cộng phần dư. */
const PAGE_READY_TIMEOUT_MS = 12_000;

test.use({ viewport: { width: 1440, height: 900 } });

/** Tính điểm đọc từ các [data-scene-hold] trên trang, cùng công thức với ScrollTimeline. */
function readingPoints(page: Page): Promise<number[]> {
  return page.evaluate((line) => {
    const vh = window.innerHeight;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
    const points: number[] = [];
    for (const section of document.querySelectorAll<HTMLElement>('main [data-scene-hold]')) {
      const top = section.getBoundingClientRect().top + window.scrollY;
      const previous = points[points.length - 1] ?? 0;
      points.push(Math.max(previous, Math.min(maxScroll, top - vh * line), 0));
    }
    return points;
  }, ENTER_LINE);
}

const scrollY = (page: Page): Promise<number> => page.evaluate(() => window.scrollY);

const skillsIndexOf = (page: Page): Promise<number> =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll('main [data-scene-hold]')).findIndex((s) => s.id === 'skills'),
  );

/** Mép trên, mép dưới khung Kỹ năng & học vấn theo toạ độ màn hình. */
const skillsPanelBox = (page: Page): Promise<{ top: number; bottom: number }> =>
  page.evaluate(() => {
    const rect = document.querySelector('#skills .skills-panel')!.getBoundingClientRect();
    return { top: rect.top, bottom: rect.bottom };
  });

async function openPage(page: Page): Promise<void> {
  await page.goto('/vi/', { waitUntil: 'load' });
  await expect(page.locator('html')).toHaveClass(/page-ready/, { timeout: PAGE_READY_TIMEOUT_MS });
  await page.mouse.move(720, 450);
}

async function jumpTo(page: Page, top: number): Promise<void> {
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
  await expect.poll(() => scrollY(page)).toBeCloseTo(top, -1);
}

async function expectSettledAt(page: Page, target: number): Promise<void> {
  await expect
    .poll(async () => Math.abs((await scrollY(page)) - target), { timeout: SETTLE_MS * 5 })
    .toBeLessThanOrEqual(TOLERANCE_PX);
  // đứng yên tại đích, không trượt tiếp
  await page.waitForTimeout(SETTLE_MS / 2);
  expect(Math.abs((await scrollY(page)) - target)).toBeLessThanOrEqual(TOLERANCE_PX);
}

/** Dừng ở điểm đọc và đã qua ngưỡng đổi cảnh của stage (enter <= scrollY), để phim chiếu đúng chặng. */
async function expectSettledOnReadingPoint(page: Page, point: number): Promise<void> {
  await expectSettledAt(page, point);
  expect(await scrollY(page)).toBeGreaterThanOrEqual(point);
}

test.describe('snap theo ý định trên desktop', () => {
  test.skip(({ isMobile }) => isMobile, 'chỉ chạy ở project desktop');

  test('một nấc chuột xuống trượt tới điểm đọc kế tiếp', async ({ page }) => {
    await openPage(page);
    const points = await readingPoints(page);
    await jumpTo(page, points[1]);
    await page.mouse.wheel(0, NOTCH_PX);
    await expectSettledOnReadingPoint(page, points[2]);
  });

  test('chuỗi wheel giảm dần như quán tính chỉ đi một chặng', async ({ page }) => {
    await openPage(page);
    const points = await readingPoints(page);
    await jumpTo(page, points[1]);
    // Quán tính thật bắn wheel liên tục mỗi khung hình và kéo dài hơn cả lần trượt. Phát ngay trong trang
    // vì mouse.wheel của Playwright có thể khựng hàng trăm ms giữa hai lần gọi khi máy bận vẽ WebGL.
    await page.evaluate(
      ({ count, frameMs }) =>
        new Promise<void>((resolve) => {
          let i = 0;
          const timer = setInterval(() => {
            window.dispatchEvent(new WheelEvent('wheel', { deltaY: Math.max(1, 180 * (1 - i / count)) }));
            i += 1;
            if (i < count) return;
            clearInterval(timer);
            resolve();
          }, frameMs);
        }),
      { count: INERTIA_EVENTS, frameMs: FRAME_MS },
    );
    await expectSettledOnReadingPoint(page, points[2]);
  });

  test('điểm đọc lẻ pixel: snap dừng đã qua ngưỡng đổi cảnh, cả xuống lẫn lên', async ({ page }) => {
    // 730 * 3% = 21,9px: điểm đọc có phần lẻ, trình duyệt làm tròn vị trí cuộn có thể dừng hụt ngưỡng.
    await page.setViewportSize({ width: 1536, height: FRACTIONAL_VIEWPORT_H });
    await openPage(page);
    const points = await readingPoints(page);
    await jumpTo(page, points[1]);
    await page.mouse.wheel(0, NOTCH_PX);
    await expectSettledOnReadingPoint(page, points[2]);
    await page.mouse.wheel(0, -NOTCH_PX);
    await expectSettledOnReadingPoint(page, points[1]);
  });

  test('wheel lên về điểm đọc trước đó', async ({ page }) => {
    await openPage(page);
    const points = await readingPoints(page);
    await jumpTo(page, points[2]);
    await page.mouse.wheel(0, -NOTCH_PX);
    await expectSettledOnReadingPoint(page, points[1]);
  });

  test('tại điểm đọc cuối, wheel xuống cuộn tự do không bị kéo ngược', async ({ page }) => {
    await openPage(page);
    const points = await readingPoints(page);
    const last = points[points.length - 1];
    await jumpTo(page, last);
    await page.mouse.wheel(0, NOTCH_PX);
    await page.waitForTimeout(SETTLE_MS);
    expect(await scrollY(page)).toBeGreaterThan(last + TOLERANCE_PX);
  });

  test('khối Kỹ năng vừa khung ngay ở điểm đọc, một nấc xuống đi thẳng tới màn kết', async ({ page }) => {
    await openPage(page);
    const points = await readingPoints(page);
    const skillsIndex = await skillsIndexOf(page);
    await jumpTo(page, points[skillsIndex - 1]);
    await page.mouse.wheel(0, NOTCH_PX);
    await expectSettledOnReadingPoint(page, points[skillsIndex]);
    const box = await skillsPanelBox(page);
    expect(box.top).toBeGreaterThanOrEqual(TOP_BAR_PX);
    expect(box.bottom).toBeLessThanOrEqual(page.viewportSize()!.height * (1 - LETTERBOX_RATIO));
    // Không còn điểm dừng phụ ở chân khung: nấc kế tiếp sang thẳng màn kết.
    await page.mouse.wheel(0, NOTCH_PX);
    await expectSettledOnReadingPoint(page, points[skillsIndex + 1]);
  });

  test('khối Kỹ năng cao hơn màn hình: một nấc dừng khi khung chữ nằm trọn trên dải letterbox', async ({ page }) => {
    // Màn hình thấp như laptop: khung Kỹ năng & học vấn không vừa ngay ở điểm đọc đầu section.
    await page.setViewportSize({ width: 1865, height: SHORT_VIEWPORT_H });
    await openPage(page);
    const points = await readingPoints(page);
    const skillsIndex = await skillsIndexOf(page);
    // Tới điểm đọc bằng một lần trượt như người xem thật; điểm dừng chân khung gần hơn một nấc chuột.
    await jumpTo(page, points[skillsIndex - 1]);
    await page.mouse.wheel(0, NOTCH_PX);
    await expectSettledOnReadingPoint(page, points[skillsIndex]);
    const panelBox = (): Promise<{ top: number; bottom: number }> => skillsPanelBox(page);
    expect((await panelBox()).bottom).toBeGreaterThan(SHORT_VIEWPORT_H * (1 - LETTERBOX_RATIO));
    await page.mouse.wheel(0, NOTCH_PX);
    await expect
      .poll(async () => (await panelBox()).bottom, { timeout: SETTLE_MS * 5 })
      .toBeLessThanOrEqual(SHORT_VIEWPORT_H * (1 - LETTERBOX_RATIO));
    await page.waitForTimeout(SETTLE_MS / 2);
    const settled = await panelBox();
    // Đáy khung nằm ngay trên dải letterbox, đầu khung không bị đẩy khỏi màn hình.
    expect(settled.bottom).toBeGreaterThan(SHORT_VIEWPORT_H * 0.8);
    expect(settled.top).toBeGreaterThanOrEqual(0);
    expect(await scrollY(page)).toBeLessThan(points[skillsIndex + 1]);
  });

  test('từ điểm đọc cuối, một nấc xuống tới đáy trang', async ({ page }) => {
    await openPage(page);
    const points = await readingPoints(page);
    await jumpTo(page, points[points.length - 1]);
    await page.mouse.wheel(0, NOTCH_PX);
    const bottom = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
    await expectSettledAt(page, bottom);
  });

  // Chủ dự án chọn snap cả khi hệ điều hành tắt hiệu ứng: nhiều máy Windows tắt sẵn mà người xem không biết.
  test('bật reduced-motion vẫn snap trên desktop', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openPage(page);
    const points = await readingPoints(page);
    await jumpTo(page, points[1]);
    await page.mouse.wheel(0, NOTCH_PX);
    await expectSettledOnReadingPoint(page, points[2]);
  });

  test('viewport hẹp thì không snap', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openPage(page);
    await page.mouse.move(195, 422);
    const points = await readingPoints(page);
    await jumpTo(page, points[1]);
    await page.mouse.wheel(0, NOTCH_PX);
    await page.waitForTimeout(SETTLE_MS);
    expect(Math.abs((await scrollY(page)) - points[2])).toBeGreaterThan(TOLERANCE_PX);
  });
});
