---
title: "Snap cuộn theo ý định tới điểm đọc từng chặng"
description: "Khi người xem cuộn một nhịp trên desktop, trang đoán hướng rồi trượt mượt tới điểm đọc của chặng kế tiếp hoặc chặng trước, thay vì bắt cuộn hết chiều cao section."
status: completed
priority: P2
effort: 6h
branch: feat/intent-scroll-snap
tags: [feature, frontend, ux]
blockedBy: []
blocks: []
created: 2026-11-30
---

# Snap cuộn theo ý định tới điểm đọc từng chặng

## Overview

Hiện tại mỗi chặng (`SceneSection`) cao 160–240svh và chữ nằm sticky ở đáy khung (`src/components/SceneSection.astro:121-156`). Người xem phải tự cuộn đủ quãng dài mới thấy chữ vào đúng chỗ, và trang không có snap nào. Plan này thêm cơ chế snap theo ý định bằng JS (phương án B trong buổi brainstorm). Người xem vẫn cuộn tự nhiên. Khi cử chỉ kết thúc, trang xét hướng cuộn và trượt mượt tới "điểm đọc" kế tiếp hoặc trước đó, tức mốc `enter` mà `ScrollTimeline` (`src/cinematic/scroll-sync.ts`) đã tính sẵn.

Người dùng đã chốt các điểm sau:
- Chỉ áp dụng trên desktop (≥768px).
- Ở Finale: snap vào điểm đọc, sau đó cuộn tự do xuống cuối trang.
- Mỗi lần trượt khoảng 0,8 giây, easing easeInOutCubic.

## Contract

- **Outcome:** Cuộn một nhịp, ít hay nhiều, đều đưa người xem tới đúng điểm đọc của chặng kế bên, và chuyển động phải mượt.
- **Constraints:**
  - Dùng lại mốc `enter` của `ScrollTimeline`, không tính hai lần.
  - Không thêm thư viện.
  - Không chặn cuộn gốc: không `preventDefault` trên wheel.
  - Snap cả khi `prefers-reduced-motion: reduce` (chủ dự án đổi quyết định ngày 2026-11-30: máy Windows tắt hiệu ứng sẵn làm snap không chạy).
  - Hoạt động cả khi không có WebGL (stage không mount).
  - Bàn phím, link neo và Ctrl+F giữ nguyên hành vi.
- **Non-goals:**
  - Mobile hoặc cảm ứng.
  - Đổi chiều cao section, timeline phim hay trang contact.
  - Snap khi cuộn bằng bàn phím hoặc khi kéo thanh cuộn.
- **Acceptance criteria:**
  1. Lăn 1 nấc chuột ở giữa hai điểm đọc thì trang trượt tới điểm đọc theo hướng cuộn trong khoảng 0,8s ±0,15s.
  2. Một cú vuốt trackpad mạnh có quán tính chỉ đi 1 chặng.
  3. Cuộn lên thì snap về điểm đọc trước đó.
  4. Cuộn rất nhẹ (dưới ngưỡng) thì trả về điểm đọc gần nhất.
  5. Khi ở điểm đọc cuối (Finale) mà cuộn xuống thì cuộn tự do, không bị kéo ngược.
  6. Viewport <768px thì không snap; reduced-motion vẫn snap trên desktop.
  7. `npm run lint`, `npm run check`, `npm test` và các spec Playwright mới đều pass.

## Trade-offs

- **B, snap bằng JS (đã chọn).** Phụ thuộc vào việc phát hiện "cử chỉ kết thúc" qua khoảng lặng wheel. Điểm dễ hỏng nhất là quán tính trackpad macOS kéo dài hơn khoảng lặng. Cách giảm thiểu: sau khi snap, khoá lại cho tới khi wheel im lặng hẳn.
- **A, CSS scroll-snap (loại).** Section cao hơn màn hình làm `mandatory` kẹt, còn `proximity` gần như không ăn.
- **C, chiếm cuộn kiểu fullpage (loại).** Hỏng Ctrl+F và chọn chữ, gây cảm giác giật tay lái.

## Phases

| # | Phase | Status | File |
|---|---|---|---|
| 1 | Module snap theo ý định và gắn vào trang | completed | [phase-01-intent-snap-module.md](phase-01-intent-snap-module.md) |
| 2 | Kiểm thử unit và e2e | completed | [phase-02-tests.md](phase-02-tests.md) |

## Dependencies

Không có. Plan này độc lập với plan contact-letter-page.

## Risks

- Quán tính trackpad gây snap hai lần. Xử lý bằng khoá cử chỉ trong phase 1 và có test ở phase 2.
- `scroll-behavior: smooth` ở `html` cộng dồn với animation rAF. Mọi lệnh `scrollTo` phải dùng `behavior: 'instant'`.
- Chiều cao trang đổi do ảnh hoặc font tải muộn làm mốc lệch. Đo lại khi resize và khi `load`, giống cơ chế `measure()` sẵn có.

## Rollback

Gỡ component `IntentSnap.astro` khỏi `src/pages/[lang]/index.astro`. Phần thêm vào `ScrollTimeline` chỉ là cộng thêm, không đổi hành vi cũ.
