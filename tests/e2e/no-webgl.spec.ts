import { expect, test } from '@playwright/test';
import { collectEngineRequests, expectStaticContent } from './fallback-helpers';

test.use({ launchOptions: { args: ['--disable-webgl', '--disable-webgl2'] } });

test('không có WebGL: không tải engine, giữ poster và nội dung', async ({ page }) => {
  expect(await collectEngineRequests(page)).toEqual([]);
  await expectStaticContent(page);
});
