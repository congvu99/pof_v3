# Hải trình · Portfolio Vũ Chí Công

Portfolio song ngữ (`/vi/`, `/en/`) phong cách điện ảnh: con tàu ra khơi lúc bình minh, rồi máy quay lướt trên tấm hải đồ qua từng dự án. Cảnh 3D chạy theo thanh cuộn; mọi nội dung CV là HTML thật nên đọc được cả khi không có WebGL.

Stack: Astro 7 (site tĩnh) · React island · Tailwind CSS 4 · three.js r187 (TypeScript thuần) · Nginx · Docker · Caddy (reverse proxy dùng chung trên VPS).

## Chạy ở máy

Yêu cầu Node ≥ 22.12 (xem `.nvmrc`).

```bash
npm ci
npm run dev          # http://localhost:4321/vi/
```

| Lệnh               | Việc                                                                    |
| ------------------ | ----------------------------------------------------------------------- |
| `npm run dev`      | Dev server, có trang thử engine `/dev/stage/?t=26&lang=vi&w=1600&h=900` |
| `npm run build`    | Dựng site tĩnh ra `dist/`                                               |
| `npm run preview`  | Phục vụ `dist/` để kiểm tra bản build                                   |
| `npm run check`    | Kiểm tra kiểu (`astro check`)                                           |
| `npm run lint`     | ESLint                                                                  |
| `npm test`         | Unit test (Vitest): đối chiếu nội dung với CV                           |
| `npm run test:e2e` | E2E (Playwright), tự build và chạy preview                              |
| `npm run posters`  | Chụp lại poster tĩnh từ engine (cần `npm run dev` đang chạy)            |

Chụp poster dùng trình duyệt của Playwright (`npx playwright install chromium`), hoặc Chrome đã cài: `POSTER_BROWSER_CHANNEL=chrome npm run posters -- http://127.0.0.1:4321`.

## Cấu trúc

```
src/
  content/       Nội dung CV vi/en (nguồn duy nhất), contact.ts giữ thông tin liên hệ
  i18n/          Chuỗi giao diện
  components/    Section HTML, TopBar, FilmOverlay, CinematicStage (React island)
  cinematic/     Engine three.js: sea/ (cảnh biển), map/ (bàn hải đồ, đảo giấy), ship/, post/ (hậu kỳ)
  pages/         [lang]/index.astro, 404, trang gốc chuyển sang /vi/
public/          Poster AVIF/WebP, CV PDF, favicon
deploy/          nginx.conf, security-headers.conf, deploy.sh (deploy trên VPS), pof.caddy (site Caddy)
docs/            deployment-vps-guide.html (hướng dẫn deploy VPS)
scripts/         capture-posters.mjs
tests/           content/ (Vitest), e2e/ (Playwright)
```

## Cách cảnh 3D được tải

- Màn ≥ 768px, có WebGL2: sau sự kiện `load` mới tải chunk engine (~160 kB gzip). Cố ý chạy cả khi bật `prefers-reduced-motion`, vì Windows Server, máy remote thường tắt hiệu ứng mặc định.
- Màn hẹp hoặc không có WebGL2: chỉ dùng poster tĩnh, không tải React và three.js.
- Cuộn chỉ chọn cảnh; phim tự phát theo thời gian thực tới mốc dừng ngắm của section đó.
- Bậc chất lượng tự hạ một lần nếu fps trung bình dưới 45 trong 2 giây đầu; tab ẩn thì dừng vẽ.

## Docker

```bash
docker build -t pof .
docker run --rm -p 8080:8080 pof     # http://localhost:8080/vi/
```

Image hai tầng: `node:22-alpine` dựng site, `nginx:stable-alpine` phục vụ, chạy bằng user `nginx`, cổng 8080, có `/healthz`.

## Triển khai (VPS + Caddy)

Chạy trên VPS dùng chung Caddy với các app khác. Container `pof` chỉ vào mạng Docker `web` (alias `pof`), không mở cổng ra host; Caddy lo HTTPS cho `victorvu-my-portfolio.info`, còn `www.` và `pof.congvu.duckdns.org` chuyển 301 về tên miền chính (`deploy/pof.caddy`).

Phát hành bản mới sau khi push:

```bash
ssh vps "cd /srv/apps/pof && bash deploy/deploy.sh"
```

`deploy/deploy.sh`: `git pull` → build image (tag = commit) → thay container → đợi `/healthz` → lỗi thì quay về bản trước. Cài đặt lần đầu, DNS, rollback và xử lý sự cố: [docs/deployment-vps-guide.html](docs/deployment-vps-guide.html).
