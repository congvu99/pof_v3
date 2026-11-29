---
title: "Phase 4: VPS deployment guide"
status: completed
---

# Phase 4: VPS deployment guide

## Overview

Viết `docs/deployment-vps-guide.html`, dùng lại khung HTML/CSS/JS của `D:\project\eng\docs\deployment-vps-guide.html` (mục lục dính, ô thông số lưu localStorage, nhãn WINDOWS/SERVER/FILE, nút Copy, sáng/tối). Nội dung viết lại cho site tĩnh: bỏ DB, backup, Gemini, người dùng cũ.

## Requirements

- [x] Ô thông số: `IP` (62.171.135.240), `DOMAIN` (victorvu-my-portfolio.info), `DUCKDNS` (pof.congvu.duckdns.org), `REPO` (https://github.com/congvu99/pof_v3.git). Đổi `STORAGE_KEY` thành `pof-vps-vars`.
- [x] Điều kiện trước: trỏ tới hướng dẫn BookSnap chương 1–5 (SSH key, firewall, Docker, Caddy dùng chung + mạng `web`, `/srv/apps` thuộc `deploy`).
- [x] Chương:
  0. Tổng thể: sơ đồ Người dùng → Caddy → `pof:8080` (nginx, không mở cổng); bảng: site tĩnh, không có dữ liệu cần backup.
  1. Repo đã sẵn sàng: bảng `Dockerfile`, `compose.yml`, `deploy/deploy.sh`, `deploy/pof.caddy`, `deploy/nginx.conf`, `deploy/security-headers.conf`, `.gitattributes`.
  2. Clone: `cd /srv/apps && git clone --depth 1 … pof`, kiểm `ls`, cảnh báo chạy bằng user `deploy`; khối "làm lại từ đầu".
  3. Chạy: `bash deploy/deploy.sh`, `docker compose ps` (healthy), log mong đợi; thời gian build lần đầu.
  4. DNS + Caddy: hạ TTL, A record `@` và `www` → IP, kiểm `nslookup` từ Windows; `cp deploy/pof.caddy /srv/caddy/conf/sites/pof.caddy`, validate, reload; kiểm bằng `curl.exe` (200 + CSP/HSTS cho `/vi/`, 301 cho `/`, 301 cho DuckDNS và `www`, 404 cho `/package.json`); `ss -tlnp` không có 8080; checklist mở trình duyệt.
  5. Cập nhật & vận hành: lệnh một dòng từ Windows; bảng output của script (`deploy ok`, `already at`, `FAILED … rolled back`, `deploy khác đang chạy`); bảng lệnh hay dùng; sửa `pof.caddy` thì phải `cp` + reload lại; monitor UptimeRobot gọi `/healthz` qua tên miền.
  6. Quay về bản cũ bằng tay: `docker images pof` → `IMAGE_TAG=<tag> docker compose up -d --no-build web`.
  7. Xử lý sự cố: 502 (alias/mạng `web`), lỗi chứng chỉ (DNS chưa trỏ), `docker.sock` permission, `network web not found`, `$'\r'`, `Not possible to fast-forward`, build OOM (`docker stats`, `free -h`), container không lên do `read_only`, đầy ổ đĩa.
  - Câu hỏi còn mở (nếu còn).
- [x] Đúng contract artifact: `<title>` 2–4 chữ, token màu trên `:root` + dark mode, không script ngoài, rộng 390px không cuộn ngang, mọi `localStorage` bọc try/catch.

## Implementation Steps

1. Copy khung từ tài liệu LingoBrain, giữ nguyên CSS/JS, đổi khoá và ô thông số.
2. Viết lại nội dung các chương theo danh sách trên; mọi lệnh khớp tên file/service/alias của phase 2–3.
3. Render kiểm tra bằng Playwright (Chromium đã cài cho e2e): chụp 1280px và 390px, kiểm `document.documentElement.scrollWidth <= innerWidth`.

## Todo

- [x] Khung + ô thông số
- [x] Chương 0–7
- [x] Render kiểm tra 2 cỡ màn

## Success Criteria

- Mọi tên trong lệnh (`web`, `pof`, `pof:8080`, `/srv/apps/pof`, `.deployed-tag`) khớp file thật trong repo (grep đối chiếu).
- Ảnh chụp 2 cỡ màn không vỡ bố cục; đổi ô thông số thì lệnh cập nhật.
