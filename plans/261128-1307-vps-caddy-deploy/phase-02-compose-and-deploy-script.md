---
title: "Phase 2: Compose and deploy script"
status: completed
---

# Phase 2: Compose and deploy script

## Overview

Thêm `compose.yml` và `deploy/deploy.sh` theo mẫu `D:\project\eng\compose.yml` + `D:\project\eng\deploy\deploy.sh`, bỏ phần DB/backup. Container vào mạng ngoài `web` với alias `pof`, không mở cổng ra host.

## Requirements

- [x] `compose.yml` (tạo mới):
  - `name: pof`; một service `web`: `build: .`, `image: pof:${IMAGE_TAG:-latest}`, `restart: unless-stopped`.
  - Cứng hoá: `read_only: true`, `tmpfs: [/tmp]` (nginx.conf đã đặt pid + thư mục tạm ở `/tmp`), `cap_drop: [ALL]`, `security_opt: [no-new-privileges:true]`, `mem_limit: 128m`.
  - `networks.web.aliases: [pof]`; `networks.web.external: true`. Không có `ports`.
  - Healthcheck đã có trong `Dockerfile`, không lặp lại.
- [x] `deploy/deploy.sh` (tạo mới), bash, `set -euo pipefail`:
  - `flock` trên `/tmp/pof-deploy.lock` → báo `deploy khác đang chạy`.
  - `git pull --ff-only`; `TAG=$(git rev-parse --short HEAD)`; `PREV` đọc từ `.deployed-tag`; trùng tag và không có `FORCE` → `already at …`.
  - `IMAGE_TAG=$TAG docker compose build web` → `up -d --no-build`.
  - Đợi tối đa ~60 giây: `docker compose exec -T web wget -q -O /dev/null http://127.0.0.1:8080/healthz`.
  - Thành công: ghi `.deployed-tag`, tag `pof:latest`, xoá image không phải `latest|TAG|PREV`, in `deploy ok: $TAG`.
  - Thất bại: in 60 dòng log, có `PREV` → `IMAGE_TAG=$PREV docker compose up -d --no-build web` + `deploy FAILED ($TAG), rolled back to $PREV`; không có → báo chưa có bản cũ. `exit 1`.
  - Comment đầu file giải thích luồng và cách dùng (giống bản LingoBrain).
- [x] `.gitignore` thêm `.deployed-tag`.
- [x] `.dockerignore` thêm `compose.yml`, `docs`, `.deployed-tag` (không cần trong build context).

## Implementation Steps

1. Viết `compose.yml`.
2. Viết `deploy/deploy.sh` (LF, đã được `.gitattributes` ép).
3. Cập nhật `.gitignore`, `.dockerignore`.

## Todo

- [x] compose.yml
- [x] deploy/deploy.sh
- [x] .gitignore, .dockerignore

## Success Criteria

- `bash -n deploy/deploy.sh` không lỗi.
- Parse `compose.yml` bằng Node (`yaml` có sẵn trong `node_modules` hoặc tương đương): có `services.web`, không có `ports`, `networks.web.external === true`.
- `git ls-files --eol deploy/deploy.sh` cho thấy `i/lf`.

## Risk

- Entrypoint của `nginx:stable-alpine` thử sửa `/etc/nginx/conf.d/default.conf` khi khởi động. Với `read_only` + user `nginx`, script chỉ in cảnh báo rồi chạy tiếp, và `nginx.conf` của repo không include `conf.d`. Nếu thực tế container không lên → tài liệu chương sự cố ghi cách thử bỏ `read_only`. Chỉ kiểm được trên VPS.
- `mem_limit: 128m` chỉ áp cho runtime nginx, không áp cho bước build.
