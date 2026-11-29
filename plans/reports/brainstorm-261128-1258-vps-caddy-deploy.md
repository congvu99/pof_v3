# Brainstorm: deploy pof lên VPS dùng chung Caddy

Ngày: 2026-11-28. Mẫu tham chiếu: `D:\project\eng\docs\deployment-vps-guide.html` (LingoBrain).

## Hiện trạng (đã xác minh)
- `Dockerfile`: build Astro → nginx user không root, cổng 8080, `/healthz`, CSP/HSTS trong `deploy/security-headers.conf`. Dùng lại được.
- `deploy/deploy-container.sh` bind `127.0.0.1:8080`: Caddy chạy trong Docker, tìm app qua mạng `web` + alias, nên không với tới được → 502.
- `.gitlab-ci.yml`: repo ở GitHub (`congvu99/pof_v3`), pipeline này không bao giờ chạy.
- `astro.config.mjs` `site: https://victorvu-my-portfolio.info` → canonical, sitemap.

## Contract
- **Kết quả:** `docs/deployment-vps-guide.html` cùng phong cách bản LingoBrain, repo có đủ file deploy mà tài liệu nhắc tới.
- **Ràng buộc:** dùng lại Caddy, mạng `web`, user `deploy`, `/srv/apps` sẵn có; app không mở cổng ra host; không có bí mật trong repo; agent không SSH/deploy.
- **Không làm:** đổi giao diện site, CDN/Cloudflare, monitoring ngoài ghi chú UptimeRobot.
- **Xong khi:** `curl -sI https://victorvu-my-portfolio.info/vi/` trả 200 kèm CSP + HSTS; DuckDNS trả 301 sang tên miền chính; `ss -tlnp` không thấy 8080; deploy lại một dòng từ Windows, lỗi thì tự quay về bản cũ.

## Quyết định của người dùng
1. Tên miền: `victorvu-my-portfolio.info` là chính (A record → VPS), `pof.congvu.duckdns.org` 301 sang.
2. Phạm vi: thêm `compose.yml` + `deploy/deploy.sh`, viết doc, cập nhật README, xoá `.gitlab-ci.yml` + `deploy/deploy-container.sh`.
3. VPS ≥ 4 GB RAM → build trên VPS.

## Hướng chọn: A, giống LingoBrain
- `compose.yml`: 1 service `web`, `image: pof:${IMAGE_TAG:-latest}`, mạng ngoài `web` alias `pof`, không có `ports`, `read_only` + tmpfs `/tmp`, `cap_drop: ALL`, `no-new-privileges`, `mem_limit`.
- `deploy/deploy.sh`: flock → `git pull --ff-only` → build tag = commit → `up -d` → đợi `/healthz` → ghi `.deployed-tag`, dọn image cũ; lỗi thì chạy lại tag cũ. Không có bước backup (site tĩnh, không có dữ liệu).
- Caddy `pof.caddy`: block tên miền `.info` (+ `www` redirect) `reverse_proxy pof:8080`; block DuckDNS `redir https://victorvu-my-portfolio.info{uri} permanent`.
- Doc: các chương Tổng thể, Repo sẵn sàng, Clone, Chạy, Tên miền + DNS, Cập nhật, Rollback, Xử lý sự cố. Bỏ các phần DB/backup/Gemini của LingoBrain.

## Trade-offs
- A (đã chọn): phụ thuộc vào việc VPS đủ RAM để `npm ci` + `astro build`. Hỏng đầu tiên nếu RAM bị app khác chiếm → doc thêm bước kiểm `free -h` / `docker stats`.
- B (GitHub Actions → GHCR): thêm secret và registry, không cần khi đã đủ RAM.
- C (build trên Windows): Windows Server 2019 không chạy được Docker Linux.

## Better approaches
Bỏ GitLab CI là cách tốt hơn giữ nguyên: repo ở GitHub nên pipeline đó không chạy và gây hiểu nhầm. Nếu muốn có CI kiểm tra (check/lint/test) thì làm riêng bằng GitHub Actions; không nằm trong phạm vi lần này.

## Rủi ro còn lại
- Caddy chỉ xin được chứng chỉ cho `.info` sau khi A record đã trỏ đúng → doc hướng dẫn hạ TTL rồi kiểm bằng `nslookup` trước.
- HSTS đang có `includeSubDomains`: mọi tên miền con của `.info` đều bị ép HTTPS. Chấp nhận được nếu không có tên miền con nào chạy HTTP.

## Câu hỏi còn mở
- Có dùng `www.victorvu-my-portfolio.info` không? Mặc định: có, redirect 301 về tên miền gốc (cần thêm bản ghi DNS cho `www`).
