---
title: "Trang liên hệ dạng phong thư"
description: "Thêm trang /vi/lien-he/ và /en/contact/ dạng trang sổ hải trình, gửi qua Web3Forms, có chuỗi hiệu ứng gấp thư, đóng dấu sáp, bay đi và thẻ cảm ơn."
status: in-review
priority: P2
effort: 16h
branch: feat/contact-letter-page
tags: [feature, frontend, infra]
blockedBy: []
blocks: []
created: 2026-11-30
---

# Trang liên hệ dạng phong thư

## Overview

Thêm trang liên hệ cho cả hai ngôn ngữ, theo phong cách "Hải trình". Khách viết thư trên một trang sổ hải trình kẻ ô. Khi bấm gửi, thư gấp làm ba, vào phong bì, nắp đóng, dấu sáp đỏ ép xuống, phong bì bay đi, rồi hiện thẻ cảm ơn kiểu title card. Thư gửi qua Web3Forms. Site vẫn tĩnh, không thêm thư viện.

Nguồn quyết định: [báo cáo brainstorm](../reports/brainstorm-261130-1132-contact-letter-page.md). Người dùng đã chốt hai điều: dùng dịch vụ form (Web3Forms), và làm trang riêng `/vi/lien-he/`, `/en/contact/`.

Scope Challenge: HOLD SCOPE. Tái dùng token màu và font ở `global.css`, `.kicker`, `.btn-*`, SVG la bàn của `PageLoader.astro`, `LanguageSwitch`, `TopBar`, `ContactBlock`, poster `contact`. Khoảng 18 file chạm tới. Số file vượt 8 vì có hai route, các prop tuỳ chọn ở layout dùng chung và cấu hình deploy. Không tạo service hay abstraction mới ngoài một module gửi thư.

## Goals

| # | Goal | Priority |
|---|------|----------|
| 1 | Trang liên hệ song ngữ build tĩnh, có trong sitemap, liên kết từ TopBar và Finale | P1 |
| 2 | Thư thật sự tới hộp mail qua Web3Forms. Lỗi không làm mất nội dung đã viết | P1 |
| 3 | Chuỗi hiệu ứng gấp, đóng dấu, bay đi và thẻ cảm ơn đúng phong cách trang | P1 |
| 4 | E2E phủ nhánh thành công, nhánh lỗi và validate. Tài liệu deploy có biến key mới | P2 |

## Phases

| # | Phase | Status |
|---|-------|--------|
| 1 | [Phase 1: Start](./phase-01-start.md) | Done |
| 2 | [Phase 2: Letter page and form](./phase-02-letter-page-and-form.md) | Done |
| 3 | [Phase 3: Send animation sequence](./phase-03-send-animation-sequence.md) | Done |
| 4 | [Phase 4: Tests and docs](./phase-04-tests-and-docs.md) | Done |

Phase 1 dựng route, cấu hình key và CSP. Phase 2 làm trang, lá thư, validate và module gửi. Phase 3 làm chuỗi hiệu ứng và nối với request. Phase 4 viết test và tài liệu. Các phase chạy tuần tự.

## Ràng buộc

- Không thêm dependency. Dùng Astro, TypeScript thuần, CSS 3D, Web Animations API và WebGL thuần cho nền biển. Không tải React hay three.js trên trang này.
- Key đọc qua `astro:env` (`PUBLIC_WEB3FORMS_KEY`, tuỳ chọn), không hardcode. CSP chỉ thêm `https://api.web3forms.com` vào `connect-src`.
- Không log hay hiển thị lại nội dung thư, email hay tên khách. Thông báo lỗi dùng chuỗi cố định trong `ui.ts`.
- Các component dùng chung (`BaseLayout`, `TopBar`, `LanguageSwitch`) chỉ được thêm prop tuỳ chọn có giá trị mặc định giữ nguyên hành vi cũ. Mỗi component hiện chỉ có một nơi gọi là `src/pages/[lang]/index.astro`.

## Success Criteria

- [x] `/vi/lien-he/` và `/en/contact/` trả 200, `lang` đúng. Chuyển ngôn ngữ dẫn sang trang liên hệ của ngôn ngữ kia. Cả hai trang có trong `sitemap-0.xml`.
- [x] Nút "Liên hệ" ở TopBar và Finale dẫn sang trang liên hệ cùng ngôn ngữ.
- [x] Nhập sai thì hiệu ứng không chạy, focus nhảy tới ô lỗi đầu tiên, lỗi gắn qua `aria-describedby`.
- [x] Gửi thành công chạy đủ chuỗi hiệu ứng trong khoảng 3–4 giây rồi hiện thẻ cảm ơn. Thẻ cảm ơn nhận focus và được thông báo qua `aria-live`.
- [x] Gửi lỗi thì hiệu ứng chạy ngược lại, form còn nguyên nội dung và hiện lỗi kèm đường `mailto` dự phòng.
- [x] `npm run check`, `npm run lint`, `npm test`, `npm run test:e2e`, `npm run build` đều pass, không có warning mới.
- [~] Header CSP mới được áp trong nginx. README và `docs/deployment-vps-guide.html` có hướng dẫn biến `PUBLIC_WEB3FORMS_KEY`.

## Rủi ro

- Người dùng chưa có key Web3Forms. Không có key thì trang vẫn build, nhưng gửi sẽ đi vào nhánh lỗi kèm `mailto`. Phase 1 quy định rõ hành vi này.
- Trường honeypot `botcheck` của Web3Forms chưa xác minh được từ tài liệu chính thức [UNVERIFIED]. Phase 2 phải đọc tài liệu Web3Forms trước khi dùng.
- `BaseLayout.astro` đang có thay đổi chưa commit trên nhánh `feat/page-loader-scroll-reveal`. Đã chốt cách xử lý ở Validation Log.

## Validation Log

### Session 1 — 2026-11-30

Verification Results: 0 claim sai, 1 claim chưa xác minh (honeypot `botcheck` của Web3Forms). Phase 2 phải đọc tài liệu chính thức trước khi dùng. Đã xác minh: CSP ở `deploy/security-headers.conf:9`; `BaseLayout`, `TopBar` và `LanguageSwitch` mỗi cái chỉ có một nơi gọi (`src/pages/[lang]/index.astro`); vitest nhận `tests/unit/**`; `docs/deployment-vps-guide.html:168` ghi "Không cần file .env"; endpoint Web3Forms là `POST https://api.web3forms.com/submit` dạng JSON, gói miễn phí 250 thư mỗi tháng.

Quyết định:
1. `prefers-reduced-motion`: **luôn chạy đủ chuỗi hiệu ứng**, giống quyết định đã có cho cảnh 3D. Không làm nhánh rút gọn.
2. Nhánh: commit `BaseLayout.astro` và `tests/e2e/reload.spec.ts` vào `feat/page-loader-scroll-reveal`, rồi tách `feat/contact-letter-page` từ nhánh đó.
3. Thẻ cảm ơn: có tên khách, không hứa thời gian hồi âm. Ví dụ: "Cảm ơn {tên}. Lá thư đã lên đường, tôi sẽ hồi âm sớm."

### Session 2 — 2026-11-30 (chốt thiết kế)

Người dùng xem bản xem trước 3 hướng và chọn **hướng B (Sổ hải trình)**, kèm hai điều chỉnh:
4. Bỏ thuyền giấy. Đóng dấu xong, phong bì bay thẳng lên góc trên bên phải (giống hướng A), có vệt vàng.
5. Chữ trên trang viết gọn, dễ hiểu, không hoa mĩ. Chuỗi vi chốt: kicker "Liên hệ", lời chào "Gửi Vũ Chí Công,", nhãn "Tên của bạn", "Email", "Nội dung", nhãn phong bì "Gửi: Vũ Chí Công", thẻ cảm ơn kicker "Đã gửi thư", tiêu đề "Cảm ơn {tên}.", dòng "Tôi đã nhận được thư và sẽ trả lời sớm.", dấu "Đã gửi".

6. Nền biển gợn sóng liên tục như banner trang chủ. Làm bằng một shader WebGL nhỏ (khoảng 3KB) lấy mẫu poster `contact` và làm lệch phần dưới đường chân trời theo sóng. Không tải three.js. Không có WebGL thì giữ poster tĩnh.

Công thêm khoảng 1 giờ cho giấy kẻ ô, phong bì kraft và dấu "Đã gửi", và khoảng 1 giờ cho nền biển. Tổng 16h.

Whole-plan sweep: các link phase hợp lệ (`g1 plan validate` báo hợp lệ). Phase 1 và phase 3 đã cập nhật theo quyết định. Khuyến nghị: có thể bắt đầu làm.

## Kết quả thực hiện — 2026-11-30

- Code xong 4 phase, chưa commit (chờ người dùng duyệt). Chỉ commit `c20848f` (reload về đầu trang) theo Validation Session 1.
- Cổng kiểm tra pass: check, lint, test (70), test:e2e (48 pass, 2 skip có sẵn; chạy bằng `PW_CHANNEL=chrome` vì máy chưa cài trình duyệt Playwright), build.
- Nhánh thành công đo được khoảng 3,9 giây (API trả ngay).
- CSP đã sửa trong `deploy/security-headers.conf`, chưa kiểm trên nginx thật. Chưa chạy `docker build` vì máy không có docker. Chưa thử với key thật.
- Review độc lập: đã sửa 1 lỗi high (nhánh lỗi hiệu ứng không chờ kết quả gửi) và 2 lỗi medium (`$` trong tên, mất focus).
