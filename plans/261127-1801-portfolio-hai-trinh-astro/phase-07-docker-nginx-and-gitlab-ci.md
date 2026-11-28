---
phase: 7
title: "Docker Nginx and GitLab CI"
status: in-review
priority: P2
effort: "0.5d"
dependencies: [3]
---

# Phase 7: Docker Nginx and GitLab CI

## Goal
Đóng gói bản build thành image Nginx chạy được ở local và chuẩn bị pipeline GitLab CI; bước deploy để chạy tay và chỉ dùng khi người dùng cho phép.

## Files to Create / Modify
- Create: `Dockerfile` (multi-stage: `node:22-alpine` build → `nginx:1.27-alpine` phục vụ `dist/`)
- Create: `.dockerignore`
- Create: `deploy/nginx.conf` (gzip/brotli nếu có, cache dài cho `/_astro/*` có hash, không cache HTML, chuyển `/` sang `/vi/`, trang 404 theo ngôn ngữ)
- Create: `deploy/security-headers.conf` (CSP chỉ `self`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`)
- Create: `.gitlab-ci.yml` (stages: `check`, `test`, `build`, `image`, `deploy`)

## Tasks & Steps
- [x] Dockerfile dùng `npm ci`, chạy `npm run build`, chỉ chép `dist/` sang image Nginx; chạy Nginx bằng user không phải root.
- [ ] CSP phải cho phép worker và blob nếu three.js cần; kiểm tra console không có lỗi CSP.
- [x] `.gitlab-ci.yml`: job `deploy` để `when: manual`, chỉ trên nhánh chính, đọc thông tin VPS từ biến CI được bảo vệ. Không có bí mật nào trong repo.
- [x] Ghi vào `README.md` cách build và chạy image ở local.

## Verification
- `docker build -t pof:local .` rồi `docker run -p 8080:8080 pof:local`; mở `http://localhost:8080/` chuyển sang `/vi/`, tài nguyên có header cache đúng.
- `curl -I` kiểm tra security header.
- Không chạy job deploy; không push lên remote khi chưa được cho phép.

## Risks
- Máy dev là Windows Server 2019: Docker Desktop có thể không có sẵn. Nếu không chạy được Docker ở local, ghi rõ là chưa kiểm tra và nhờ người dùng chạy trên VPS.
