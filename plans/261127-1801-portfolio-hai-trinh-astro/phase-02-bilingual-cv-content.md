---
phase: 2
title: "Bilingual CV content"
status: completed
priority: P1
effort: "0.5d"
dependencies: [1]
---

# Phase 2: Bilingual CV content

## Goal
Đưa toàn bộ nội dung CV vào hai module có kiểu dữ liệu chung, giữ nguyên văn tên dự án và thuật ngữ, kèm kiểm thử đối chiếu với CV.

## Files to Create / Modify
- Create: `src/content/types.ts` (kiểu `CvContent`, `Chapter`, `Locale`)
- Create: `src/content/vi.ts`, `src/content/en.ts`
- Create: `src/content/index.ts` (`getContent(locale)`)
- Create: `src/i18n/ui.ts` (chuỗi giao diện: nút, nhãn điều hướng, phụ đề cảnh)
- Create: `tests/content/cv-facts.test.ts`, `vitest.config.ts`

## Tasks & Steps
- [x] Định nghĩa `CvContent`: hồ sơ (tên, vai trò, tóm tắt), kinh nghiệm, 5 chặng (4 dự án + Self-hosted DevOps Infrastructure), định hướng, kỹ năng, học vấn, liên hệ. Mỗi chặng có `id` cố định (`ghg-inventory`, `grid-digitization`, `hospital-guarantee`, `green-ruby`, `devops`, `architect`) để nối với cảnh 3D và giữ vị trí khi đổi ngôn ngữ.
- [x] Chép nội dung từ CV và từ bản xem thử `assets/hai-trinh-preview-reference.html` (đã khớp CV). Tên dự án, cơ quan, công nghệ, số liệu giữ đúng nguyên văn CV ở cả hai ngôn ngữ. Bản EN chỉ dịch phần mô tả; tên dự án giữ tiếng Việt cho tới khi người dùng đưa tên tiếng Anh chính thức.
<!-- Updated: Validation Session 1 - hiển thị email và số điện thoại; dùng "5+ năm" -->
- [x] Người dùng đã đồng ý hiển thị email và số điện thoại: lấy từ CV, đặt ở một chỗ duy nhất (`profile.contact`) để cả hai ngôn ngữ dùng chung. Không in giá trị này ra log, báo cáo hay commit message.
- [x] Số năm kinh nghiệm ghi "5+ năm" / "5+ years" (người dùng chốt), khác chữ "4+ năm" trong CV; test đối chiếu loại trừ riêng chuỗi này.
- [x] Viết test Vitest: danh sách chuỗi nguyên văn lấy từ CV (tên dự án, "50–70%", "gần 0%", tên công nghệ) phải có mặt đúng ở `vi.ts`; `en.ts` giữ cùng tên dự án và cùng số liệu.

## Verification
- `npm run check` báo lỗi nếu `en.ts` thiếu trường so với `vi.ts`.
- `npx vitest run tests/content` pass.
- Tự đối chiếu bằng mắt từng con số với CV PDF, ghi kết quả vào báo cáo phase.

## Risks
- Tên dự án tiếng Anh chính thức chưa có: bản EN giữ tên tiếng Việt cho tới khi người dùng cung cấp.
