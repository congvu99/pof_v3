---
title: "Portfolio Hải trình: Astro + React + Tailwind song ngữ"
description: "Dựng site portfolio tĩnh song ngữ VI/EN theo phong cách điện ảnh hải trình đã duyệt, chạy được bằng Docker + Nginx."
status: in-review
priority: P1
effort: 8d
branch: feat/portfolio-hai-trinh
tags: [feature, frontend, infra]
blockedBy: []
blocks: []
created: 2026-11-27
---

# Portfolio Hải trình: Astro + React + Tailwind song ngữ

## Overview

Dựng site portfolio tĩnh song ngữ VI/EN theo phong cách điện ảnh hải trình người dùng đã duyệt ngày 2026-11-27. Nội dung chữ là HTML thật, đọc được khi không có WebGL. Cảnh điện ảnh (biển, bàn hải đồ, tàu carrack, đảo giấy gấp bật dựng, bút lông, nến) chạy theo thanh cuộn phía sau nội dung. Bản xem thử tham chiếu nằm ở [assets/hai-trinh-preview-reference.html](./assets/hai-trinh-preview-reference.html), ảnh chụp đối chiếu ở `assets/reference-shots/`.

Nguồn quyết định: [báo cáo brainstorm](../reports/brainstorm-261127-1610-portfolio-3d-song-ngu.md). Đối tượng là nhà tuyển dụng; stack Astro + React + Tailwind; song ngữ VI/EN; triển khai Docker + Nginx trên VPS qua GitLab CI, nhưng chỉ deploy khi người dùng cho phép rõ ràng.

## Quyết định kiến trúc

- **Engine 3D viết bằng three.js thuần (TypeScript), bọc trong một React island, không dùng React Three Fiber.** Bản xem thử đã được dựng và kiểm chứng bằng three.js imperative với timeline là hàm thuần của `t`. Chuyển sang R3F nghĩa là viết lại toàn bộ và không có lợi gì cho một canvas duy nhất. Đây là điểm khác với phương án A trong báo cáo brainstorm (R3F + GSAP).
- **Không dùng GSAP.** Thanh cuộn chọn cảnh: mỗi section có mốc `hold`, và engine phát phim theo thời gian thực (1×, tua nhanh khi đích ở xa) tới mốc đó. Cách này thay cho việc ánh xạ thẳng pixel sang `t`, vì người dùng phản hồi ngày 2026-11-28 rằng ánh xạ thẳng làm cảnh đứng hình như ảnh tĩnh mỗi khi ngừng cuộn.
- **Nội dung là module TypeScript có kiểu chung `CvContent`** (`vi.ts`, `en.ts`). Trình biên dịch buộc hai ngôn ngữ có đủ trường giống nhau. Tên dự án và thuật ngữ kỹ thuật giữ nguyên văn như CV.
- **three.js lấy từ npm, ghim phiên bản chính xác.** Phải chuyển API từ r128 sang bản hiện tại (color space, đơn vị cường độ đèn) và chỉnh lại ánh sáng cho tới khi khớp ảnh tham chiếu.

## Phases

| # | Phase | Status |
|---|-------|--------|
| 1 | [Phase 1: Project setup](./phase-01-project-setup.md) | Completed |
| 2 | [Phase 2: Bilingual CV content](./phase-02-bilingual-cv-content.md) | Completed |
| 3 | [Phase 3: Static page shell and fallback](./phase-03-static-page-shell-and-fallback.md) | Completed |
| 4 | [Phase 4: Cinematic engine core and sea scene](./phase-04-cinematic-engine-core-and-sea-scene.md) | Completed |
| 5 | [Phase 5: Chart table scene and pop-up islands](./phase-05-chart-table-scene-and-pop-up-islands.md) | Completed |
| 6 | [Phase 6: Scroll timeline overlays and performance tiers](./phase-06-scroll-timeline-overlays-and-performance-tiers.md) | Completed |
| 7 | [Phase 7: Docker Nginx and GitLab CI](./phase-07-docker-nginx-and-gitlab-ci.md) | In review |
| 8 | [Phase 8: Verification and release readiness](./phase-08-verification-and-release-readiness.md) | In review |

Thứ tự phụ thuộc: 1 → 2 → 3 → 4 → 5 → 6 → 8. Phase 7 chỉ cần phase 3 xong là làm được.

## Success Criteria

- [x] `npm run build` không lỗi, không warning; đầu ra là trang tĩnh trong `dist/`.
- [x] Có `/vi/` và `/en/`; nút đổi ngôn ngữ giữ nguyên mục đang xem.
- [x] Đủ 5 chặng (4 dự án + Self-hosted DevOps Infrastructure) cùng phần kinh nghiệm, định hướng, học vấn; mọi tên, số liệu, thuật ngữ khớp CV 100%.
- [ ] Cảnh điện ảnh tải trễ, không chặn nội dung đầu trang; đạt khoảng 50 fps trở lên ở bậc chất lượng mặc định trên Intel UHD 630.
- [x] Không có WebGL hoặc rộng 375px: nội dung đọc được đầy đủ, không cuộn ngang. Bật reduced-motion vẫn chạy cảnh 3D (người dùng chọn ngày 2026-11-28, vì máy tắt "Show animations" chỉ thấy ảnh tĩnh).
- [x] Lighthouse di động: Performance ≥ 85, Accessibility ≥ 95, SEO ≥ 95, LCP < 2,5 s.
- [x] Từ mọi chặng tới được "Tải CV" và "Liên hệ" trong tối đa một lần bấm.
- [ ] `docker build` và `docker run` phục vụ đúng bản build ở máy local.

## Ngoài phạm vi

Blog, CMS, backend, cơ sở dữ liệu; thiết kế lại file CV; trang dịch vụ, bảng giá; tự deploy, cấu hình DNS hoặc Cloudflare khi chưa được yêu cầu.

## Rủi ro chính

| Rủi ro | Cách xử lý |
|---|---|
| Ánh sáng lệch khi lên three.js mới | So từng cảnh với `assets/reference-shots/`, chỉnh tới khi khớp |
| Máy yếu không đạt 50 fps | Bậc chất lượng tự hạ, poster tĩnh cho bậc thấp nhất |
| Bundle 3D làm chậm LCP | Tải động sau khi trang đã hiển thị, ngân sách JS cho engine ≤ 250 KB gzip |
| Email, số điện thoại công khai bị thu thập để spam | Người dùng đã chọn hiển thị; chỉ đưa vào nội dung trang, không ghi vào log, báo cáo, commit message |

## Validation Log

### Session 1 (2026-11-27)
Đã hỏi 4 câu. Kiểm tra cấu trúc bằng `g1 plan validate`: hợp lệ.

| Câu hỏi | Quyết định |
|---|---|
| Cảnh điện ảnh chạy thế nào | Theo thanh cuộn; mỗi chặng là section HTML thật |
| Số năm kinh nghiệm | "5+ năm" (6.2021 tới 11.2026), thay cho "4+ năm" trong CV |
| Liên hệ công khai | Hiện đủ email và số điện thoại trên trang; file CV PDF cho tải về |
| Tên miền | Giữ `victorvu-my-portfolio.info` cho `site`, canonical, sitemap, Open Graph |

Đã cập nhật phase 2, 3, 8 theo các quyết định trên. Câu hỏi còn mở: tên dự án tiếng Anh chính thức, ảnh chân dung, link LinkedIn/GitHub, bản CV tiếng Anh, quyền công khai tên cơ quan nhà nước (hiện dùng nguyên văn như CV).

<!-- slug: portfolio-hai-trinh-astro -->
