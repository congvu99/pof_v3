---
phase: 8
title: "Verification and release readiness"
status: in-review
priority: P1
effort: "1d"
dependencies: [6, 7]
---

# Phase 8: Verification and release readiness

## Goal
Chứng minh mọi tiêu chí nghiệm thu bằng test tự động, số đo và ảnh chụp trước khi bàn tới deploy.

## Files to Create / Modify
- Create: `playwright.config.ts`, `tests/e2e/routes.spec.ts`, `tests/e2e/fallback.spec.ts`, `tests/e2e/responsive.spec.ts`
- Create: `lighthouserc.json` (ngưỡng di động)
- Create: báo cáo nghiệm thu trong `d:/project/pof/plans/reports/` theo quy ước đặt tên `{type}-{yyMMdd-HHmm}-{slug}.md`

## Tasks & Steps
- [x] E2E: `/vi/` và `/en/` trả 200; đổi ngôn ngữ giữ `#id` chặng; từ mỗi chặng thấy nút "Tải CV" và "Liên hệ" trong khung nhìn.
- [x] E2E bản dự phòng: chạy Chromium với `--disable-webgl` và giả lập `reducedMotion: 'reduce'`; nội dung đủ, không tải chunk engine.
- [x] E2E 375px: `document.documentElement.scrollWidth <= 375`.
- [x] Lighthouse CI di động trên `npm run preview`: Performance ≥ 85, Accessibility ≥ 95, SEO ≥ 95, LCP < 2,5 s.
- [ ] Đo fps trên máy thật ở bậc mặc định, ghi số vào báo cáo.
- [x] Đối chiếu lần cuối nội dung với CV (chạy lại test ở phase 2 và kiểm bằng mắt).
<!-- Updated: Validation Session 1 - email và số điện thoại được phép hiển thị -->
- [x] Rà dữ liệu cá nhân: email và số điện thoại chỉ xuất hiện ở `profile.contact` và trang đã build; không có trong log, báo cáo, commit message.
- [x] Review code bằng `/g1:code-review` trước khi mở PR.

## Verification
- `npm run check && npm run lint && npx vitest run && npx playwright test` đều pass.
- `npx lhci autorun` đạt ngưỡng.
- Báo cáo nghiệm thu tách "Đã xác minh" và "Chưa kiểm tra", có lệnh và kết quả.

## Risks
- Lighthouse chạy giả lập máy yếu, cảnh 3D có thể kéo điểm Performance: engine chỉ tải sau LCP, nếu vẫn thiếu điểm thì hoãn tải engine tới lần cuộn hoặc tương tác đầu tiên.
