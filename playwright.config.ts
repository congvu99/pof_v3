import { defineConfig, devices } from '@playwright/test';

const PORT = 4330;
const BASE_URL = `http://127.0.0.1:${PORT}`;

/**
 * E2E chạy trên bản build thật (astro preview), không phải dev server.
 * PW_CHANNEL=chrome để dùng Chrome đã cài khi chưa tải trình duyệt của Playwright.
 */
const E2E_WORKERS = 2;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // WebGL chạy bằng swiftshader trên CPU: quá 2 trình duyệt song song thì khung hình nghẽn, thao tác click hết giờ chờ.
  workers: E2E_WORKERS,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'line' : 'list',
  use: {
    baseURL: BASE_URL,
    channel: process.env.PW_CHANNEL,
    // Cho phép WebGL phần mềm khi chạy headless để kiểm được cả nhánh có cảnh 3D.
    launchOptions: { args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-gl=angle'] },
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 375, height: 812 } } },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --host 127.0.0.1 --port ${PORT}`,
    url: `${BASE_URL}/vi/`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    // Key giả: mọi test trang liên hệ chặn request tới Web3Forms bằng page.route, không gửi thư thật.
    env: { PUBLIC_WEB3FORMS_KEY: 'e2e-test-key' },
  },
});
