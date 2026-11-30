---
title: "Phase 1: Start"
status: done
priority: P1
effort: "2h"
dependencies: []
---

# Phase 1: Start — route, key gửi thư, CSP

## Goal

Có hai route trang liên hệ rỗng nhưng đúng layout, các liên kết dẫn tới đúng chỗ, và cấu hình key, CSP, Docker sẵn sàng cho việc gửi thư.

## Context

- Site tĩnh: `astro.config.mjs` (`output: 'static'`, `trailingSlash: 'always'`). Sitemap đang lọc theo `/\/(vi|en)\/$/`, nên phải mở rộng.
- `BaseLayout.astro` ghi cứng canonical và hreflang là `/${locale}/`. `LanguageSwitch.astro` ghi cứng `/${target}/`. `TopBar.astro` dùng anchor `#...` tương đối và nút "Liên hệ" trỏ `#contact`. `Finale.astro` có nút `mailto:`.
- CSP nằm ở `deploy/security-headers.conf:9`, được include trong mọi `location` của `deploy/nginx.conf`.
- `deploy/deploy.sh:18` chạy `docker compose build web` trên VPS. Compose tự đọc `.env` nằm cạnh `compose.yml` để thay biến.

## Files

- Create: `src/pages/[lang]/[contact].astro`. `getStaticPaths` trả `{ lang: 'vi', contact: 'lien-he' }` và `{ lang: 'en', contact: 'contact' }`, lấy từ `contactPath()`. Phase 1 chỉ dựng khung trang, nội dung thêm ở phase 2.
- Modify: `src/i18n/ui.ts`. Thêm `CONTACT_SLUGS: Record<Locale, string>`, hàm `contactPath(locale)` trả `/vi/lien-he/` hoặc `/en/contact/`, và các chuỗi giao diện của trang liên hệ (xem phase 2).
- Modify: `src/layouts/BaseLayout.astro`. Thêm prop tuỳ chọn `paths?: Record<Locale, string>`, mặc định `/${l}/`, dùng cho canonical và `hreflang`.
- Modify: `src/components/LanguageSwitch.astro`. Thêm prop tuỳ chọn `targetPath`, mặc định `/${target}/`. Script giữ `#chặng` vẫn chạy như cũ, vì trang liên hệ không có `[data-scene-section]` nên script tự bỏ qua.
- Modify: `src/components/TopBar.astro`. Thêm prop tuỳ chọn `anchorBase` (mặc định `''`) đặt trước mọi `#anchor`, để trên trang liên hệ các link thành `/vi/#experience`. Nút "Liên hệ" đổi sang `contactPath(locale)`. Thêm prop tuỳ chọn `languagePath` để truyền xuống `LanguageSwitch`.
- Modify: `src/components/Finale.astro`. Nút "Liên hệ" đổi sang `contactPath(locale)`. Khối `ContactBlock` (email, điện thoại) giữ nguyên.
- Modify: `astro.config.mjs`. Lọc sitemap thêm hai đường dẫn liên hệ. Khai báo `env.schema` với `PUBLIC_WEB3FORMS_KEY: envField.string({ context: 'client', access: 'public', optional: true })`.
- Modify: `deploy/security-headers.conf`. `connect-src 'self' https://api.web3forms.com`, kèm comment giải thích lý do.
- Modify: `Dockerfile`. Thêm `ARG PUBLIC_WEB3FORMS_KEY` và `ENV` ở tầng build, trước `npm run build`.
- Modify: `compose.yml`. Thêm `build.args.PUBLIC_WEB3FORMS_KEY: ${PUBLIC_WEB3FORMS_KEY:-}`.
- Modify: `playwright.config.ts`. Thêm `webServer.env.PUBLIC_WEB3FORMS_KEY` là một chuỗi giả dành cho E2E. Test luôn chặn request bằng `page.route`.

## Tasks & Steps

<!-- Updated: Validation Session 1 - chốt cách xử lý nhánh -->
- [ ] Commit `src/layouts/BaseLayout.astro` và `tests/e2e/reload.spec.ts` vào `feat/page-loader-scroll-reveal`. Đây là commit riêng cho tính năng reload về đầu trang. Sau đó tách `feat/contact-letter-page` từ nhánh này.
- [ ] Thêm `contactPath` cùng các chuỗi vào `ui.ts`, và thêm prop tuỳ chọn cho `BaseLayout`, `LanguageSwitch`, `TopBar`.
- [ ] Tạo route `[lang]/[contact].astro` dùng `BaseLayout` (truyền `paths`) và `TopBar` (truyền `anchorBase`, `languagePath`).
- [ ] Đổi liên kết "Liên hệ" ở `TopBar` và `Finale`.
- [ ] Sửa sitemap filter, `env.schema`, CSP, `Dockerfile`, `compose.yml`, `playwright.config.ts`.
- [ ] Kiểm xem `astro:env` của Astro 7 có còn API `envField` như trên không (`npm run check`). Nếu khác thì dùng `import.meta.env.PUBLIC_WEB3FORMS_KEY` kèm khai báo kiểu trong `src/env.d.ts`.

## Verification

- `npm run check` và `npm run lint` sạch.
- `npm run build`: có `dist/vi/lien-he/index.html` và `dist/en/contact/index.html`. `dist/sitemap-0.xml` chứa cả hai đường dẫn.
- `dist/vi/index.html` không đổi gì ngoài href của nút "Liên hệ". So bằng `git diff --no-index` với bản build trước khi sửa.
- `docker build --build-arg PUBLIC_WEB3FORMS_KEY=x .` chạy được. Không chạy deploy.

## Risks

- Đổi canonical hay hreflang của trang chính là hỏng SEO. Đã giảm rủi ro bằng giá trị mặc định giữ nguyên, và kiểm bằng diff `dist/vi/index.html`.
- Key nằm trong bundle client. Web3Forms thiết kế key để công khai, nên chấp nhận được, và vẫn không commit key vào repo.
