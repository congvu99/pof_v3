# Báo cáo nghiệm thu: Portfolio Hải trình (Astro)

Plan: `plans/261127-1801-portfolio-hai-trinh-astro/plan.md`. Ngày 2026-11-27. Phạm vi atoz: tới trước git/deploy.

## Kết quả theo tiêu chí

| Tiêu chí | Kết quả |
|---|---|
| Build sạch | Đạt. `npm run build`: 4 trang, không warning. |
| /vi/, /en/, đổi ngôn ngữ giữ #chặng | Đạt (e2e desktop + mobile). |
| Nội dung khớp CV | Đạt (unit test nội dung ở phase 2 pass). |
| Engine tải trễ, ~50 fps trên UHD 630 | **Một phần.** Tải sau `load`, chỉ khi rộng ≥768px. Đứng yên ~56 fps; cuộn hải đồ liên tục 36–46 fps (xem bảng). |
| Fallback no-WebGL / reduced-motion / 375px | Đạt (e2e `no-webgl`, `fallback`, `responsive`). |
| Lighthouse mobile | Đạt. Trung vị /vi/ và /en/: Perf 98, A11y 100, SEO 100, LCP ~2,27 s, CLS ≤0,001. |
| Tải CV + Liên hệ ≤1 lần bấm | Đạt (e2e: luôn trong khung nhìn từ chặng giữa trang). |
| Docker build/run | **Chưa kiểm** (máy không có Docker). |

## Đã xác minh (lệnh chạy lần cuối, 21:00–21:14)

- `npx prettier --check .`: sạch. `npx astro check`: 0 lỗi, 0 cảnh báo, 0 gợi ý. `npx eslint .`: sạch.
- `npx vitest run`: 3 file, 49 test pass. Mới thêm `tests/unit/scroll-sync.test.ts` và `tests/unit/quality.test.ts`.
- `PW_CHANNEL=chrome npx playwright test`: 25 pass, 1 skip. Chạy lặp 3 lần với 2 worker: 75 pass.
- Lighthouse CI (`lighthouserc.json`, mobile, 3 lượt/URL): assertion đạt. Một lượt /vi/ có TBT ~1 s, nguồn "Unattributable" (nhiễu máy ảo); 5/6 lượt cùng bản build có TBT 0.
- Poster chụp lại từ engine thật (có DOF trong shader), 10 cảnh × avif/webp, 23–45 KB mỗi file.
- Rà dữ liệu cá nhân bằng script: email/SĐT chỉ có ở `src/content/contact.ts` (không tính PDF CV và thư mục build).

### FPS đo ở 1280×740, UHD 630 trên VM, Chrome headless

| Tình huống | Bậc | FPS |
|---|---|---|
| Đứng yên | t0 | ~56 |
| Cuộn hải đồ liên tục | t0 | ~36 |
| Cuộn hải đồ liên tục | t1 | ~39 |
| Cuộn hải đồ liên tục | t2 | ~46 |

Giới hạn ở GPU (JS chỉ 1–2 ms/khung). QualityProbe sẽ tự hạ bậc khi dưới 45 fps trong cửa sổ 2 s.

## Sửa trong lượt cuối

- E2E chập chờn: test "đổi ngôn ngữ giữ #chặng" trên desktop hết giờ ở bước chờ nút "stable".
  - Nguyên nhân: nhiều trình duyệt chạy WebGL bằng swiftshader cùng lúc làm nghẽn CPU. Chạy 1 worker thì 16/16 pass.
  - Cách sửa: `playwright.config.ts` đặt `workers: 2`.
- `CinematicStage.tsx`:
  - context WebGL dùng để kiểm hỗ trợ được trả lại ngay (`WEBGL_lose_context`);
  - resize gom về tối đa một lần mỗi khung hình (rAF), hủy frame chờ khi unmount.
- `LanguageSwitch.astro`: aria-label có thêm mã ngôn ngữ đang hiện trên nút (WCAG 2.5.3), ví dụ "Switch to English (EN)".

## Chưa kiểm tra / không sửa

- `docker build`, `docker run`, header Nginx (CSP, HSTS) trên container thật, `deploy/deploy-container.sh`: máy không có Docker.
- Job GitLab CI chưa chạy thật (chưa có repo).
- FPS chưa đo trên máy thật có GPU rời, Safari/iOS, Firefox.
- CSP còn `'unsafe-inline'` cho script và style. Lý do: Astro sinh script inline cho island, nội dung đổi theo build. Đã ghi trong `deploy/security-headers.conf`.
- Idle chưa giới hạn 30 fps: chưa sửa, xem câu hỏi mở.

## Lệch so với plan (đã ghi vào Decisions của hợp đồng)

- Runtime image: `nginx:stable-alpine` thay cho `nginx:1.27-alpine`.
- Bậc chất lượng: 3 bậc (pixel ratio, kích thước bóng, bloom), đo liên tục chứ không chỉ trong 2 giây đầu; chỉ hạ, không nâng.
- DOF làm trong GradePass (shader), không làm bằng CSS.
- Hải đồ dùng texture 2048 px khi đứng yên và 1024 px khi máy quay đang chạy.
- Font chỉ nạp subset latin và vietnamese.
- Canvas dùng `position: fixed` thay cho `sticky`.

## Câu hỏi còn mở

1. Mục tiêu ≥50 fps khi cuộn hải đồ trên UHD 630 chưa đạt (36–46 fps). Có thể chấp nhận mức này kèm cơ chế tự hạ bậc không? Nếu không, cần giảm thêm hiệu ứng (bỏ bóng trên hải đồ, render hải đồ ở độ phân giải thấp hơn).
2. Khi đứng yên có giới hạn còn 30 fps để tiết kiệm pin laptop không?
3. HSTS `includeSubDomains`: mọi subdomain của victorvu-my-portfolio.info đều có HTTPS chưa? Nếu chưa, bỏ cờ này trước khi deploy.
