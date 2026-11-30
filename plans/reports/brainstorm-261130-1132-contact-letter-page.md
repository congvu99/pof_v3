# Brainstorm: trang liên hệ dạng phong thư

Ngày: 2026-11-30 · Nhánh lúc brainstorm: `feat/page-loader-scroll-reveal`

## Quyết định đã chốt với người dùng

- Kênh gửi: dịch vụ form bên thứ ba (đề xuất Web3Forms), không dựng backend riêng.
- Vị trí: trang riêng cho cả hai ngôn ngữ, `/vi/lien-he/` và `/en/contact/`.

## Bằng chứng từ repo

- Site tĩnh: `astro.config.mjs` (`output: 'static'`), Nginx phục vụ, không có backend.
- CSP chặn kết nối ra ngoài: `deploy/security-headers.conf:9` (`connect-src 'self'`, `form-action 'self'`).
- Liên hệ hiện tại: `src/components/Finale.astro` (nút `mailto:`), `src/components/ContactBlock.astro`, dữ liệu ở `src/content/contact.ts`.
- Phong cách: token màu, font ở `src/styles/global.css` (`parchment`, `paper`, `ink`, `gold`, `brass`, `route` #8f2a1b), Cormorant Garamond + Be Vietnam Pro, `.kicker`, `.btn-gold`, `.btn-outline`, `.text-shadow-film`.
- Tài sản có sẵn: `public/posters/contact.avif|webp`, `PageLoader.astro` (la bàn SVG), `FilmOverlay.astro` (letterbox).
- Chuỗi UI hai ngôn ngữ: `src/i18n/ui.ts`.

## Contract

**Outcome:** Khách mở trang liên hệ thấy một lá thư giấy da trên nền poster contact, có viền letterbox. Khách viết tên, email và nội dung, rồi bấm gửi. Lá thư gấp ba, trượt vào phong bì, nắp phong bì đóng lại, con dấu sáp đỏ (chữ V.C.C) ép xuống, rồi phong bì bay đi. Cuối cùng hiện thẻ cảm ơn theo kiểu title card của phim. Thư thật sự đến hộp mail của chủ site.

**Constraints:**
- Không thêm thư viện. Dùng Astro page, TypeScript thuần, CSS 3D transform và Web Animations API. Không dùng React, không tải three.js trên trang này.
- Song ngữ vi và en. Mọi chuỗi hiển thị đặt trong `src/i18n/ui.ts`.
- Access key Web3Forms đọc từ biến build `PUBLIC_WEB3FORMS_KEY`, không hardcode. Dockerfile cần nhận build arg này. Key của Web3Forms được thiết kế để công khai, nhưng vẫn để ngoài source code.
- CSP chỉ nới đúng `connect-src` thêm `https://api.web3forms.com`, gửi bằng `fetch`, giữ nguyên `form-action 'self'`.
- Không log nội dung thư, email hay số điện thoại của khách.
- Chạy được bằng bàn phím. Lỗi validate gắn `aria-describedby`, kết quả gửi được thông báo qua `aria-live`. Bố cục dùng được ở màn 360px.
- Gửi request và chạy hiệu ứng song song. Thẻ cảm ơn chỉ hiện khi cả request thành công và hiệu ứng đã xong. Nếu request lỗi, phong bì mở lại, lá thư trải ra với nội dung còn nguyên, kèm dòng báo lỗi và nút thử lại.
- Chống spam: honeypot `botcheck` có sẵn của Web3Forms, khoá nút gửi khi đang gửi. Chưa dùng hCaptcha.

**Non-goals:**
- Không làm backend hay endpoint SMTP riêng.
- Không có cảnh 3D trên trang liên hệ.
- Không đính kèm file, không lưu lịch sử thư.
- Không đổi nội dung CV. Section Finale chỉ đổi nút "Liên hệ" để dẫn sang trang mới, khối email và điện thoại giữ nguyên.

**Acceptance criteria:**
1. `/vi/lien-he/` và `/en/contact/` build ra HTML tĩnh. Nút chuyển ngôn ngữ dẫn đúng sang trang tương ứng. Hai trang có trong sitemap.
2. Nút "Liên hệ" ở Finale và ở TopBar dẫn sang trang liên hệ đúng ngôn ngữ.
3. Validate phía client: tên bắt buộc, email đúng định dạng, nội dung từ 10 ký tự. Khi sai thì hiệu ứng không chạy và focus nhảy tới ô lỗi đầu tiên.
4. Gửi thành công chạy đủ chuỗi gấp thư, vào phong bì, đóng nắp, đóng dấu sáp, bay đi, rồi hiện thẻ cảm ơn. Chuỗi kéo dài khoảng 3–4 giây.
5. Gửi lỗi (mạng hỏng hoặc API trả lỗi) thì thư không mất nội dung và hiện thông báo lỗi.
6. E2E Playwright chặn request Web3Forms bằng `page.route` để kiểm cả nhánh thành công lẫn nhánh lỗi. Không gửi thư thật trong test.
7. `npm run check`, `npm run lint`, `npm test`, `npm run test:e2e` và `npm run build` đều pass, không có warning mới.
8. Header CSP của Nginx cho phép `api.web3forms.com` trong `connect-src`. README và hướng dẫn deploy ghi rõ biến `PUBLIC_WEB3FORMS_KEY`.

## Hướng thiết kế đã chọn

- Bố cục: nền là poster `contact` có lớp tối, letterbox giống trang chính. Ở giữa là tờ giấy `paper`, có vân giấy (gradient), mép hơi ố. Tiêu đề viết bằng Cormorant, ví dụ "Gửi người giữ hải đồ,". Các ô nhập là dòng kẻ mực `ink`, không có khung. Chữ ký kèm la bàn nhỏ lấy lại từ SVG của PageLoader.
- Hiệu ứng khi trang mở: lá thư trượt lên và mở ra. Mỗi dòng xuất hiện lần lượt theo đúng nhịp của ScrollReveal hiện có.
- Chuỗi gửi (WAAPI, mỗi bước chờ `finished`):
  1. Lá thư gấp làm ba (`rotateX` hai nếp).
  2. Lá thư thu nhỏ và trượt vào phong bì.
  3. Nắp phong bì xoay đóng.
  4. Dấu sáp (SVG màu `route`, có viền loang) rơi xuống, ép vào thư, có rung nhẹ.
  5. Phong bì nghiêng và bay ra xa về phía chân trời rồi mờ dần.
  6. Thẻ cảm ơn hiện ra theo kiểu title card: dòng `.kicker` phía trên, lời cảm ơn bằng serif, nút "Về hải trình" và nút "Viết thư khác".
- `prefers-reduced-motion`: README cố ý chạy cảnh 3D cả khi bật tuỳ chọn này, vì Windows Server tắt hiệu ứng mặc định. Trang liên hệ đề xuất làm theo cùng quyết định đó, nhưng rút chuỗi gửi còn khoảng 1 giây (chỉ fade và đóng dấu).

## Trade-offs

- **Web3Forms (đã chọn):** dựa nhiều nhất vào giả định dịch vụ còn hoạt động và gói miễn phí (250 thư/tháng) đủ dùng. Hỏng đầu tiên khi dịch vụ đổi API, ngừng gói miễn phí hoặc bị spam vượt hạn mức. Đổi sang dịch vụ khác rẻ, vì chỉ phải sửa endpoint, payload và CSP trong một module gửi.
- **Endpoint riêng trên VPS:** dựa vào giả định có tài khoản SMTP ổn định và có người bảo trì thêm một service. Hỏng đầu tiên khi bị lộ hoặc thu hồi mật khẩu SMTP, hoặc bot spam endpoint mà chưa có rate limit. Người dùng không chọn hướng này.
- **mailto:** dựa vào giả định máy khách có app mail. Hỏng ngay với người dùng webmail, và khi đó thông báo cảm ơn sẽ sai sự thật. Đã loại.

Better approaches: none - hướng đề xuất trùng với lựa chọn của người dùng (site tĩnh, CSP chỉ cho `self`, VPS chưa có service nào gửi mail).

## Rủi ro còn mở

- Chưa có access key Web3Forms. Key phải đăng ký bằng email nhận thư của chủ site, nên người dùng tự làm.
- Gói miễn phí của Web3Forms có thể đã đổi. Cần xem lại giới hạn hiện tại khi lập plan.
