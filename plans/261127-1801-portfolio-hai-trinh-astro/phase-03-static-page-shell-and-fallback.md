---
phase: 3
title: "Static page shell and fallback"
status: completed
priority: P1
effort: "1d"
dependencies: [2]
---

# Phase 3: Static page shell and fallback

## Goal
Dựng trang HTML đầy đủ, đẹp và dùng được hoàn toàn khi không có 3D; đây vừa là bản dự phòng vừa là lớp chữ nằm trên cảnh điện ảnh sau này.

## Files to Create / Modify
- Create: `src/layouts/BaseLayout.astro` (meta, `hreflang`, Open Graph, `lang`, font preload)
- Create: `src/components/TopBar.astro` (tên, điều hướng chặng, nút đổi ngôn ngữ, nút "Tải CV" cố định)
- Create: `src/components/TitleCard.astro`, `ChapterSection.astro`, `Finale.astro`, `ContactBlock.astro`
- Create: `src/components/LanguageSwitch.astro` (giữ `#id` chặng đang xem khi đổi `/vi/` ↔ `/en/`)
- Create: `public/posters/` (ảnh poster từng chặng, tạm dùng ảnh trong `assets/reference-shots/`, thay bằng ảnh chụp từ engine thật ở phase 6)
- Modify: `src/pages/[lang]/index.astro`

## Tasks & Steps
- [x] Mỗi chặng là một `<section id="{chapter-id}">` cao tối thiểu một màn hình, bố cục chữ bên trái giống bản xem thử: nhãn chặng, tên dự án, mô tả, số liệu lớn, dòng công nghệ.
- [x] Nền mỗi chặng là ảnh poster (`<img>` có `width`, `height`, `loading="lazy"` trừ ảnh đầu, `alt` mô tả cảnh). Ảnh đầu trang là ứng viên LCP, phải nhỏ hơn 120 KB (AVIF/WebP).
- [x] Thanh trên cùng luôn có "Tải CV" và "Liên hệ" để đạt tiêu chí một lần bấm.
- [x] Đổi ngôn ngữ: link tới cùng `#id` ở ngôn ngữ kia; script nhỏ cập nhật `href` theo chặng đang hiển thị (IntersectionObserver).
- [x] Hỗ trợ phím Tab, focus hiển thị rõ, tương phản chữ trên nền ít nhất 4,5:1 (dùng lớp phủ tối như bản xem thử).
- [x] Bố cục 375px: chữ xếp dọc, poster cắt theo `object-position` để tàu và đảo vẫn trong khung, không cuộn ngang.
<!-- Updated: Validation Session 1 - tên miền, liên hệ, cuộn theo chặng -->
- [x] SEO: `title`, `description` theo ngôn ngữ, `canonical`, `alternate hreflang`, `sitemap` qua `@astrojs/sitemap` với `site: 'https://victorvu-my-portfolio.info'`.
- [x] `ContactBlock` hiện email (`mailto:`) và số điện thoại (`tel:`) như người dùng đã chọn. Chép file CV PDF vào `public/cv/` với tên không dấu, mô tả rõ (ví dụ `vu-chi-cong-cv.pdf`), nút "Tải CV" trỏ tới file này.
- [x] Bố cục section được thiết kế cho chế độ cảnh chạy theo thanh cuộn ở phase 6 (người dùng đã chọn): mỗi chặng đủ cao để tàu đi xong đoạn đường tới đảo.

## Verification
- `npm run build` rồi `npm run preview`, kiểm tra `/vi/` và `/en/` ở 1280px và 375px.
- Tắt JavaScript trong trình duyệt: toàn bộ nội dung và nút vẫn hoạt động.
- `npm run check` và `npm run lint` không lỗi.

## Risks
- Ảnh tham chiếu hiện chụp ở 1280×740 có letterbox: cắt bỏ viền đen khi xuất poster.
