---
phase: 5
title: "Chart table scene and pop-up islands"
status: completed
priority: P1
effort: "1.5d"
dependencies: [4]
---

# Phase 5: Chart table scene and pop-up islands

## Goal
Chuyển cảnh bàn hải đồ: bản đồ canvas 2D, tuyến đường, tàu nhỏ, đảo giấy gấp bật dựng, bút lông chấm mực, nến cháy dở, la bàn, nghiên mực.

## Files to Create / Modify
- Create: `src/cinematic/map/route.ts` (`WP`, Catmull-Rom, `posAt`, `strokeRoute`, `shipD`)
- Create: `src/cinematic/map/camera-path.ts` (`camAt`, `FOCUS`, `focusY` từng đảo)
- Create: `src/cinematic/map/chart-canvas.ts` (vẽ hải đồ 2D: giấy, viền, nhãn đảo, nét mực ướt)
- Create: `src/cinematic/map/pop-up-art.ts` (hình vẽ 3 lớp giấy cho mỗi đảo, `makePopTexture`, `POP_FIT`, `LIGHTHOUSE_FIT`)
- Create: `src/cinematic/map/pop-up-islands.ts` (bản lề, bóng đổ, hiệu ứng hải đăng, vòng sóng, ánh lấp lánh)
- Create: `src/cinematic/map/table-props.ts` (nến, la bàn, nghiên mực, gợn mực, bút lông, `setInked`)
- Create: `src/cinematic/map/map-scene.ts`

## Tasks & Steps
- [x] Nhãn chữ trên hải đồ lấy từ `getContent(locale)` thay vì hằng số trong engine, để đổi ngôn ngữ vẽ lại đúng nhãn mà không dựng lại cảnh. Tên dự án vẫn nguyên văn CV.
- [x] `makePopTexture` không đổi biến `ctx` toàn cục như bản xem thử: truyền context vẽ vào từng hàm vẽ.
- [x] Chỉ vẽ lại canvas hải đồ khi `t` hoặc khung camera thay đổi, không vẽ mỗi khung hình khi đứng yên (giảm tải GPU khi người xem dừng cuộn).
- [x] Sửa ba điểm còn chưa đẹp của bản xem thử: sáp đọng dưới đĩa nến tối và dẹt hơn; chân đảo DevOps không chạm dòng chữ trên tiêu đề; vòng sóng đảo "Phần mềm Khai báo Bảo lãnh Viện phí" không bị cắt ở mép trên.

## Verification
- Trang thử dev `?t=` chụp ở 14.9, 17, 26, 35, 44, 53, 62, 71, 76; so với ảnh cùng tên trong `assets/reference-shots/`.
- Kiểm tra ba điểm sửa ở trên bằng ảnh chụp.
- Console không lỗi; `npm run check` không lỗi.

## Risks
- Bóng đổ của lớp giấy alpha-test cần `customDepthMaterial`; kiểm tra lại cú pháp ở three.js bản mới.
