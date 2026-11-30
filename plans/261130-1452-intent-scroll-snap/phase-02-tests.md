---
phase: 2
title: "Kiểm thử unit và e2e"
status: completed
effort: 2h
---

# Phase 2: Kiểm thử

## Context

- Unit test dùng Vitest. Mẫu tham khảo: `tests/unit/scroll-sync.test.ts`.
- E2E dùng Playwright. Mẫu tham khảo: `tests/e2e/reload.spec.ts` và `tests/e2e/fallback-helpers.ts`.

## Requirements

- Tạo `tests/unit/intent-snap.test.ts` cho `pickTarget`, gồm các ca:
  - xuống 1 chặng,
  - lên 1 chặng,
  - cuộn dưới ngưỡng thì về điểm gần nhất,
  - cuộn lớn vượt 2 điểm vẫn chỉ đi 1 chặng,
  - đang ở điểm cuối mà cuộn xuống thì trả `null`,
  - đang ở trên điểm đầu.
- Unit test cho `readingPoints()` trong `tests/unit/scroll-sync.test.ts`.
- Tạo `tests/e2e/intent-snap.spec.ts`, viewport 1440×900:
  - Dùng `page.mouse.wheel(0, 120)` một lần, chờ ổn định, rồi kiểm `scrollY` khớp điểm đọc kế tiếp (sai số ±4px).
  - Gửi một chuỗi khoảng 15 sự kiện wheel giảm dần để mô phỏng quán tính, rồi kiểm chỉ đi 1 chặng.
  - Wheel lên thì về chặng trước.
  - Tại Finale, wheel xuống thì không bị kéo ngược.
  - Với `emulateMedia({ reducedMotion: 'reduce' })` thì không snap.
  - Viewport 390×844 thì không snap.
  - Điểm đọc lấy trên trang qua `[data-scene-hold]`, không hardcode giá trị.

## Validation

`npm test` và `npx playwright test tests/e2e/intent-snap.spec.ts` phải pass. Sau đó chạy toàn bộ `npm run test:e2e` để chắc không hồi quy `reload.spec.ts` và `fallback.spec.ts`.

## Risks

Playwright `mouse.wheel` không tái hiện đúng quán tính thật. Vẫn phải kiểm tay trên trackpad thật và ghi kết quả vào báo cáo cook.
