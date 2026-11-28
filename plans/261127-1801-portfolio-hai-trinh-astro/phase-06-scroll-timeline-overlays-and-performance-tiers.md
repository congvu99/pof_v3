---
phase: 6
title: "Scroll timeline overlays and performance tiers"
status: completed
priority: P1
effort: "1.5d"
dependencies: [5]
---

# Phase 6: Scroll timeline overlays and performance tiers

## Goal
Nối thanh cuộn với timeline, đặt các section chữ thật lên trên canvas, thêm lớp hiệu ứng điện ảnh và cơ chế tự hạ chất lượng.

## Files to Create / Modify
- Create: `src/cinematic/scroll-sync.ts` (ánh xạ vị trí cuộn của từng `<section>` sang khoảng `t`)
- Create: `src/cinematic/quality.ts` (phát hiện WebGL2, `prefers-reduced-motion`, đo fps, chọn bậc chất lượng)
- Create: `src/components/FilmOverlay.astro` (letterbox, hạt phim, vignette, phụ đề)
- Create: `scripts/capture-posters.mjs` (dùng Playwright mở trang dev `?t=` và xuất poster AVIF/WebP cho từng chặng)
- Modify: `src/pages/[lang]/index.astro`, `src/components/CinematicStage.tsx`, `src/components/ChapterSection.astro`

## Tasks & Steps
- [x] Canvas `position: sticky` phía sau; mỗi chặng ứng với một khoảng `t` (ví dụ dự án 1 ứng với quanh `ARR[1]` tới `DEP[1]`). Cuộn giữa hai chặng thì `t` chạy qua đoạn tàu di chuyển.
- [x] Làm mượt `t` bằng nội suy theo thời gian (không đổi cuộn gốc của trình duyệt), để tàu không giật khi cuộn bằng con lăn.
- [x] Khi cảnh 3D chạy, poster nền của section được ẩn; khi không chạy, poster hiện lại. Không bao giờ ẩn chữ.
- [x] Bậc chất lượng: cao (bóng 2048, bloom, phản chiếu nước); trung bình (bóng 1024, bloom nhẹ, `devicePixelRatio` tối đa 1.5); thấp (không bloom, không phản chiếu, pixel ratio 1); tắt (poster tĩnh). Tự hạ một bậc nếu fps trung bình dưới 45 trong 2 giây đầu.
- [x] `prefers-reduced-motion` hoặc không có WebGL: không tải engine, chỉ dùng poster.
- [x] Tạm dừng vòng lặp render khi tab ẩn hoặc canvas ra khỏi màn hình.
- [x] Chạy `scripts/capture-posters.mjs` trên máy local, thay poster tạm ở `public/posters/` bằng ảnh từ engine thật.

## Verification
- Cuộn hết trang ở `/vi/` và `/en/`: mỗi chặng hiện đúng cảnh, đổi ngôn ngữ giữ chặng.
- Đo fps bằng Chrome DevTools Performance trên Intel UHD 630 ở 1280×740: bậc mặc định ≥ 50 fps.
- Giả lập reduced-motion và tắt WebGL (`--disable-webgl`): không có request tải chunk engine.

## Risks
- Cuộn trên iOS Safari làm thay đổi chiều cao khung nhìn: dùng `svh`/`dvh`, không dùng `100vh`.
