---
phase: 1
title: "Module snap theo ý định và gắn vào trang"
status: completed
effort: 4h
---

# Phase 1: Module snap theo ý định

## Context

- `src/cinematic/scroll-sync.ts`: `ScrollTimeline.measure()` tính `enter` cho từng section có `data-scene-hold`.
- `src/components/CinematicStage.tsx:55-110`: stage chỉ mount khi ≥768px và có WebGL. Snap không được phụ thuộc vào stage.
- `src/components/ScrollReveal.astro`: mẫu component chỉ có script, dùng `onPageReady`.
- `src/styles/global.css:24`: `scroll-behavior: smooth` trên `html`.

## Requirements

- Thêm phương thức công khai `readingPoints(): number[]` vào `ScrollTimeline`, trả về danh sách `enter` theo thứ tự. Đây là thay đổi cộng thêm, hành vi cũ giữ nguyên. Nơi gọi duy nhất hiện có là `CinematicStage.tsx`.
- Tạo module mới `src/cinematic/intent-snap.ts`. Phần logic quyết định là hàm thuần, tách khỏi DOM để test unit được:
  - `pickTarget(points, startY, endY, threshold): number`. Nếu `|endY - startY| < threshold` thì trả điểm gần nhất. Nếu không, trả điểm kế tiếp theo hướng tính từ `startY`. Nếu đang ở hoặc đã qua điểm cuối và cuộn xuống thì trả `null`, tức cuộn tự do (Finale).
  - `easeInOutCubic(t)`. Trước khi viết, tìm trong `src/cinematic/math.ts`. Nếu đã có thì dùng lại.
- Lớp `IntentSnap` chịu phần DOM:
  - Nghe `wheel` với `passive: true`. Ghi `startY` ở sự kiện đầu tiên của cử chỉ. Mỗi sự kiện đặt lại hẹn giờ lặng `GESTURE_IDLE_MS` (khoảng 120ms). Khi hẹn giờ hết thì gọi `pickTarget` rồi trượt tới đích.
  - Trượt bằng `requestAnimationFrame` trong `SNAP_DURATION_MS` (800ms), gọi `window.scrollTo({ top, behavior: 'instant' })`.
  - Khoá cử chỉ: trong lúc trượt, bỏ qua wheel. Sau khi trượt xong, chỉ nhận cử chỉ mới khi wheel đã lặng `INERTIA_QUIET_MS` (khoảng 200ms). Mục đích là nuốt phần quán tính còn lại.
  - Huỷ trượt khi người dùng chủ động thao tác: `keydown`, `mousedown`, `touchstart`, hoặc wheel ngược hướng với cú snap.
  - Đo lại mốc khi `resize` (gom theo rAF) và khi `load`.
  - Bật hoặc tắt theo `matchMedia('(min-width: 768px) and (prefers-reduced-motion: no-preference)')`, có lắng nghe khi giá trị đổi.
- Tạo component `src/components/IntentSnap.astro`, chỉ chứa script: lấy các `[data-scene-hold]` trong `main`, tạo `ScrollTimeline` và `IntentSnap` trong `onPageReady`. Gắn component vào `src/pages/[lang]/index.astro`, cạnh `ScrollReveal`.
- Đặt constant ở đầu module, có comment ngắn tiếng Việt giải thích vì sao chọn giá trị đó. Không dùng số ma thuật.

## Files

- Sửa: `src/cinematic/scroll-sync.ts`, `src/pages/[lang]/index.astro`
- Tạo mới: `src/cinematic/intent-snap.ts`, `src/components/IntentSnap.astro`

## Steps

1. Tìm `ease` và `clamp` trong `src/cinematic/math.ts` để dùng lại.
2. Thêm `readingPoints()` vào `ScrollTimeline`.
3. Viết `pickTarget` và `IntentSnap`.
4. Viết component và gắn vào trang.
5. Chạy `npm run dev` và kiểm thử tay: lăn chuột, vuốt trackpad, Finale, resize, reduced-motion.

## Validation

`npm run lint && npm run check && npm run build` phải sạch, không có warning.

## Risks

- Stage và IntentSnap mỗi bên tạo một `ScrollTimeline`, nên phép đo bị nhân đôi. Chi phí không đáng kể (khoảng 8 section), chấp nhận để giữ hai phần độc lập.
- Có ý kiến cho rằng bàn phím cũng nên snap. Hiện nằm ngoài phạm vi. Ghi nhận nếu người dùng yêu cầu sau.
