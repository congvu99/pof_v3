---
title: "Deploy pof lên VPS dùng chung Caddy"
description: "Thêm compose + script deploy kiểu LingoBrain, cấu hình Caddy cho victorvu-my-portfolio.info, viết docs/deployment-vps-guide.html, bỏ GitLab CI."
status: in-review
priority: P1
effort: 4h
branch: main
tags: [infra, docs]
blockedBy: []
blocks: []
created: 2026-11-28
---

# Deploy pof lên VPS dùng chung Caddy

## Overview

Đưa portfolio tĩnh (Astro → nginx trong Docker) lên VPS đang chạy BookSnap và LingoBrain, dùng chung Caddy qua mạng Docker `web`. Vận hành giống LingoBrain: `git pull` → build trên VPS → kiểm `/healthz` → lỗi thì tự quay về bản cũ. Kèm tài liệu HTML cùng phong cách `D:\project\eng\docs\deployment-vps-guide.html`.

Nguồn quyết định: [báo cáo brainstorm](../reports/brainstorm-261128-1258-vps-caddy-deploy.md). Người dùng đã chốt: tên miền chính `victorvu-my-portfolio.info`, `www.` và `pof.congvu.duckdns.org` chuyển 301 về tên miền chính; build trên VPS (≥ 4 GB RAM); xoá `.gitlab-ci.yml` + `deploy/deploy-container.sh`.

## Goals

| # | Goal | Priority |
|---|------|----------|
| 1 | Repo có `compose.yml`, `deploy/deploy.sh`, `deploy/pof.caddy` chạy được trên VPS dùng chung Caddy | P1 |
| 2 | `docs/deployment-vps-guide.html` hướng dẫn từ clone tới HTTPS, cập nhật, rollback, xử lý sự cố | P1 |
| 3 | Không còn tài liệu/pipeline GitLab gây hiểu nhầm; README trỏ sang tài liệu mới | P2 |

## Phases

| # | Phase | Status |
|---|-------|--------|
| 1 | [Phase 1: Start](./phase-01-start.md) | Pending |
| 2 | [Phase 2: Compose and deploy script](./phase-02-compose-and-deploy-script.md) | Pending |
| 3 | [Phase 3: Caddy and domain config](./phase-03-caddy-and-domain-config.md) | Pending |
| 4 | [Phase 4: VPS deployment guide](./phase-04-vps-deployment-guide.md) | Pending |
| 5 | [Phase 5: Cleanup and README](./phase-05-cleanup-and-readme.md) | Pending |

## Ràng buộc

- Agent không SSH, không deploy lên VPS. Các bước trên server do người dùng chạy theo tài liệu.
- Máy dev không có Docker: kiểm cục bộ bằng `bash -n`, parse YAML, render HTML; phần chạy container chỉ kiểm được trên VPS.
- Không đổi nội dung CV (mục GitLab CI trong `src/content/*` là kinh nghiệm thật, không liên quan pipeline).
- Không có bí mật nào trong repo; site tĩnh nên không cần `.env`.

## Success Criteria

- [ ] `bash -n deploy/deploy.sh` không lỗi; `compose.yml` parse được và không có khoá `ports`.
- [ ] `deploy/pof.caddy` có block tên miền chính `reverse_proxy pof:8080` và block 301 cho `www.` + DuckDNS.
- [ ] `docs/deployment-vps-guide.html` render ở 1280px và 390px không cuộn ngang, nút Copy và ô thông số hoạt động.
- [ ] `npm run check`, `npm run lint`, `npm test`, `npm run build` vẫn pass.
- [ ] Trên VPS (người dùng chạy): `curl -sI https://victorvu-my-portfolio.info/vi/` → 200 kèm CSP + HSTS; DuckDNS → 301; `ss -tlnp` không thấy 8080.

<!-- slug: vps-caddy-deploy -->
