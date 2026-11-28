---
phase: 1
title: "Project setup"
status: completed
priority: P1
effort: "0.5d"
dependencies: []
---

# Phase 1: Project setup

## Goal
Khởi tạo dự án Astro tĩnh có React, Tailwind, TypeScript strict, định tuyến song ngữ và các lệnh kiểm tra chất lượng.

## Files to Create / Modify
- Create: `package.json`, `package-lock.json`, `astro.config.mjs`, `tsconfig.json`
- Create: `src/styles/global.css` (Tailwind v4 qua `@tailwindcss/vite`, token màu và chữ lấy từ bản xem thử)
- Create: `src/pages/index.astro` (chuyển hướng sang `/vi/`), `src/pages/[lang]/index.astro` (trang rỗng tạm)
- Create: `eslint.config.js`, `.prettierrc`, `.editorconfig`, `.gitignore`, `.nvmrc` (Node 22 LTS)
- Create: `README.md` (cách chạy, build, cấu trúc thư mục)

## Tasks & Steps
- [x] Tạo dự án bằng `npm create astro@latest` (template minimal, TypeScript strict) ngay trong `D:\project\pof`, không xoá thư mục `plans/`.
- [x] Thêm `@astrojs/react`, `react`, `react-dom`, `tailwindcss`, `@tailwindcss/vite`. Ghim phiên bản chính xác trong `package.json`.
- [x] Bật `output: 'static'` và i18n của Astro: `locales: ['vi', 'en']`, `defaultLocale: 'vi'`, `routing.prefixDefaultLocale: true`.
- [x] Khai báo token trong `global.css`: màu mực, giấy, vàng đồng, đỏ tuyến đường, nền tối; font Cormorant Garamond và Be Vietnam Pro tự host qua `@fontsource` (có subset tiếng Việt), không gọi Google Fonts lúc chạy.
- [x] Thêm script: `dev`, `build`, `preview`, `check` (`astro check`), `lint`, `format`.
- [x] `git init` và tạo nhánh `feat/portfolio-hai-trinh`. Chỉ commit khi người dùng cho phép; commit không ghi công AI.

## Verification
- `npm run check` và `npm run lint` không lỗi.
- `npm run build` sinh `dist/vi/index.html` và `dist/en/index.html`.
- Mở `dist/index.html`, thấy chuyển sang `/vi/`.

## Risks
- Tailwind v4 cấu hình khác v3: theo tài liệu tích hợp Astro hiện hành, tra bằng `/g1:docs-seeker` nếu cần.
