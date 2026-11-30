---
title: "Phase 4: Tests and docs"
status: done
priority: P2
effort: "3h"
dependencies: [3]
---

# Phase 4: Tests and docs

## Goal

Có test tự động cho validate, gửi thư và route. Tài liệu ghi rõ cách cấu hình key, và toàn bộ cổng kiểm tra đều pass.

## Files

- Create: `tests/unit/letter-validation.test.ts`. Kiểm biên (9, 10, 5000 và 5001 ký tự), email sai, tên rỗng hoặc chỉ có khoảng trắng.
- Create: `tests/unit/send-letter.test.ts`. Giả lập `fetch` bằng `vi.stubGlobal` để kiểm các trường hợp: thành công, `success: false`, lỗi mạng, timeout và thiếu key (trả `not-configured`, không gọi `fetch`).
- Create: `tests/e2e/contact.spec.ts`. Mọi test chặn `https://api.web3forms.com/submit` bằng `page.route`, không gửi thư thật.
  - Hai ngôn ngữ đều trả 200, `lang` đúng, link chuyển ngôn ngữ trỏ đúng trang liên hệ kia.
  - Nút "Liên hệ" ở header của `/vi/` dẫn tới `/vi/lien-he/`.
  - Bấm gửi khi form rỗng: không có request nào, ô lỗi đầu tiên được focus.
  - Nhánh thành công: route trả `{ success: true }`, thẻ cảm ơn hiện trong 8 giây và chứa tên đã nhập. Body request có đúng các trường cần thiết.
  - Nhánh lỗi: route trả 500, form hiện lại với nội dung còn nguyên, có thông báo lỗi và link `mailto`.
  - "Viết thư khác" đưa form về trạng thái trống.
- Modify: `tests/e2e/routes.spec.ts`. Chỉ khi cần: test "Liên hệ trong khung nhìn" vẫn dùng được vì chỉ đổi href. Không sửa nếu vẫn pass.
- Modify: `README.md`. Thêm trang liên hệ vào mô tả, thêm biến `PUBLIC_WEB3FORMS_KEY` (lấy ở đâu, đặt vào `.env` khi chạy máy hoặc `.env` cạnh `compose.yml` trên VPS), và ghi chú CSP.
- Modify: `docs/deployment-vps-guide.html`. Sửa dòng "Không cần file `.env`" (dòng 168) thành hướng dẫn tạo `.env` có `PUBLIC_WEB3FORMS_KEY` trên VPS, và ghi rõ phải build lại image khi đổi key.

## Tasks & Steps

- [ ] Viết hai file unit test và chạy `npm test`.
- [ ] Viết `contact.spec.ts`. Chạy trước `npx playwright test contact`, sau đó mới chạy cả bộ.
- [ ] Mobile project (Pixel 7, 375px): kiểm không có cuộn ngang (`scrollWidth <= clientWidth`) trên trang liên hệ.
- [ ] Cập nhật README và hướng dẫn deploy, rồi đối chiếu lệnh trong tài liệu với `compose.yml` và `Dockerfile` thật.
- [ ] Chạy đủ cổng kiểm tra: `npm run check`, `npm run lint`, `npm test`, `npm run test:e2e`, `npm run build`.
- [ ] Chạy `/g1:code-review` trên diff của nhánh trước khi tạo PR.

## Verification

- Ghi output của 5 lệnh kiểm tra vào báo cáo hoàn thành.
- Kiểm thủ công một lần với key thật của người dùng trên dev server (người dùng tự nhập key vào `.env`). Thư phải tới hộp mail. Agent không tự gửi thư thật.

## Không làm

- Không deploy lên VPS. Người dùng tự chạy `deploy/deploy.sh` sau khi merge.
