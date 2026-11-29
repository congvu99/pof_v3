---
title: "Phase 5: Cleanup and README"
status: completed
---

# Phase 5: Cleanup and README

## Overview

Bỏ đường deploy GitLab không còn dùng (repo ở GitHub) và cập nhật README cho khớp cách deploy mới.

## Requirements

- [x] Xoá `.gitlab-ci.yml` và `deploy/deploy-container.sh`.
- [x] `.dockerignore`: bỏ dòng `.gitlab-ci.yml`.
- [x] README:
  - Dòng Stack: thay "GitLab CI" bằng "Caddy (reverse proxy dùng chung)".
  - Thay mục "Triển khai (GitLab CI)" bằng mục ngắn "Triển khai (VPS + Caddy)": luồng `deploy/deploy.sh`, lệnh một dòng từ Windows, link `docs/deployment-vps-guide.html`. Bỏ bảng biến CI.
  - Cây thư mục: `deploy/` liệt kê `nginx.conf, security-headers.conf, deploy.sh, pof.caddy`; thêm `docs/`.
- [x] Không sửa plan cũ `261127-1801-*` (bản ghi lịch sử) và không sửa nội dung CV.

## Implementation Steps

1. `git rm .gitlab-ci.yml deploy/deploy-container.sh`.
2. Sửa `.dockerignore`, README.
3. Chạy lại 4 lệnh của phase 1; grep `gitlab-ci.yml\|deploy-container` ngoài `plans/` phải rỗng.

## Todo

- [x] Xoá 2 file
- [x] .dockerignore, README
- [x] Chạy lại kiểm tra

## Success Criteria

- `npm run check`, `npm run lint`, `npm test`, `npm run build` pass giống mốc phase 1.
- Không còn tham chiếu tới `.gitlab-ci.yml`/`deploy-container.sh` ngoài `plans/`.
- Không commit/push khi người dùng chưa yêu cầu.
