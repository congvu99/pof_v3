---
title: "Phase 3: Caddy and domain config"
status: completed
---

# Phase 3: Caddy and domain config

## Overview

Đặt cấu hình site Caddy trong repo (`deploy/pof.caddy`) để có một nguồn duy nhất; trên server chỉ cần `cp` sang `/srv/caddy/conf/sites/` rồi validate + reload như LingoBrain.

## Requirements

- [x] `deploy/pof.caddy` (tạo mới):
  ```
  victorvu-my-portfolio.info {
  	reverse_proxy pof:8080
  }
  www.victorvu-my-portfolio.info, pof.congvu.duckdns.org {
  	redir https://victorvu-my-portfolio.info{uri} permanent
  }
  ```
  Comment ở đầu file: vì sao không bật `encode` (nginx trong container đã gzip, Caddy không nén lại response đã có `Content-Encoding`), và header bảo mật đến từ `deploy/security-headers.conf`.
- [x] Giữ `site: 'https://victorvu-my-portfolio.info'` trong `astro.config.mjs` (khớp tên miền chính, không sửa).

## Implementation Steps

1. Viết `deploy/pof.caddy` bằng tab (cùng kiểu `lingobrain.caddy`).
2. Đối chiếu nginx: `absolute_redirect off` nên redirect `/` → `/vi/` là tương đối, đúng khi đứng sau Caddy.

## Todo

- [x] deploy/pof.caddy

## Success Criteria

- File có đúng 2 block, alias `pof:8080` khớp `compose.yml` phase 2.
- Kiểm cú pháp chỉ làm được trên VPS: `caddy validate` phải in `Valid configuration` (ghi trong tài liệu).

## Risk

- Caddy xin chứng chỉ cho `.info` và `www.` thất bại nếu DNS chưa trỏ về VPS → lặp lại và có thể chạm rate limit Let's Encrypt. Tài liệu bắt buộc kiểm `nslookup` trước khi reload.
