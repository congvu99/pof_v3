---
phase: 4
title: "Cinematic engine core and sea scene"
status: completed
priority: P1
effort: "1.5d"
dependencies: [3]
---

# Phase 4: Cinematic engine core and sea scene

## Goal
Chuyển phần lõi engine và cảnh biển từ bản xem thử sang module TypeScript dùng three.js từ npm, chạy trong một React island tải trễ.

## Files to Create / Modify
- Create: `src/cinematic/engine.ts` (renderer, composer, vòng lặp, `setTime(t)`, `resize`, `dispose`)
- Create: `src/cinematic/timeline.ts` (hằng số thời gian `T_MAP0`, `T_MAP1`, `T_END`, `ARR`, `DEP`, các hàm `seg`, `ease`, `vis`, `backOut`)
- Create: `src/cinematic/math.ts` (`clamp`, `lerp`, `rng`)
- Create: `src/cinematic/post/grade-pass.ts` (chromatic aberration, gamma, contrast, tách màu bóng tối và vùng sáng)
- Create: `src/cinematic/sea/sky-dome.ts`, `sea/water.ts`, `sea/clouds.ts`, `sea/gulls.ts`, `sea/glints.ts`, `sea/sea-scene.ts`
- Create: `src/cinematic/ship/ship-textures.ts`, `ship/build-ship.ts` (carrack, `BRACE_SEA`, `BRACE_MAP`)
- Create: `src/components/CinematicStage.tsx` (island: tạo canvas, import động engine, dọn dẹp khi rời trang)

## Tasks & Steps
- [x] Thêm `three` và `@types/three`, ghim phiên bản chính xác. Import `EffectComposer`, `RenderPass`, `ShaderPass`, `UnrealBloomPass`, `Water` từ `three/examples/jsm/...`.
- [x] Chuyển API r128: `texture.encoding = sRGBEncoding` → `texture.colorSpace = SRGBColorSpace`; `renderer.outputEncoding` → `outputColorSpace`; tone mapping giữ ACES. Cường độ đèn tính theo đơn vị vật lý ở bản mới, nên phải chỉnh lại đèn và exposure.
- [x] Tách code theo đúng ranh giới chức năng ở bản xem thử; mỗi file một việc, hằng số đặt tên rõ, không số ma thuật trong logic; comment giải thích lý do bằng tiếng Việt như bản xem thử.
- [x] Engine nhận `t` từ bên ngoài (`setTime`) và vẫn có đồng hồ `now` chạy tự do cho sóng, cờ, chim. Không tự phát timeline.
- [x] `CinematicStage.tsx` dùng `client:only="react"` hoặc import động sau sự kiện `load`, để mã three.js không nằm trong JS ban đầu.
- [x] Dọn dẹp đầy đủ khi unmount: `renderer.dispose()`, giải phóng geometry, material, texture, render target, gỡ listener.

## Verification
- Trang thử `src/pages/dev/sea.astro` (chỉ có ở chế độ dev, không vào bản build) hỗ trợ `?t=4`: chụp màn hình và so với `assets/reference-shots/t4.png` và `t85.png`; tàu, mặt trời, phản chiếu, tia nắng phải tương đương.
- Console không lỗi, không cảnh báo của three.js.
- `npm run build` kiểm tra kích thước chunk engine; mục tiêu ≤ 250 KB gzip tính cả three.js.

## Risks
- Khác biệt ánh sáng giữa r128 và bản mới: dành thời gian chỉnh, so ảnh từng cảnh.
- `Water` của examples có thể đổi tham số: đọc mã nguồn bản đã ghim trước khi chuyển.
