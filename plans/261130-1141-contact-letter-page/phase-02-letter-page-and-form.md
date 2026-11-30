---
title: "Phase 2: Letter page and form"
status: done
priority: P1
effort: "6h"
dependencies: [1]
---

# Phase 2: Letter page and form

## Goal

Trang liên hệ hiển thị lá thư dạng trang sổ hải trình có form dùng được. Form validate ở client và gửi được qua Web3Forms. Phase này chưa có hiệu ứng gấp thư.

## Thiết kế

<!-- Updated: Validation Session 2 - biển gợn sóng như banner -->
- Nền biển gợn sóng: `<canvas>` WebGL đặt `fixed` phủ màn hình, vẽ poster `contact` bằng một fragment shader. Phần trên đường chân trời giữ nguyên ảnh. Phần dưới lấy mẫu lệch theo tổng ba sóng sin, với khoảng cách `z = 1/d` để dải sóng dày dần về phía chân trời, kèm ánh nắng lấp lánh nhẹ trên ngọn sóng. Bản xem trước: `contact-letter-b-sea-8e41.html`.
  - Hằng có tên: vị trí chân trời của poster (0.559), tỉ lệ ảnh, DPR tối đa 1.5, các hệ số sóng.
  - Dừng vòng `requestAnimationFrame` khi tab ẩn (`visibilitychange`). Không có WebGL hoặc shader lỗi: giữ poster tĩnh làm nền CSS, không báo lỗi ra màn hình.
  - Theo quyết định `prefers-reduced-motion` ở Session 1, sóng vẫn chạy.
- Lớp ảnh dự phòng dưới canvas: `<picture>` của `/posters/contact.avif|webp`, đặt `fixed` phủ màn hình, có lớp tối, vignette (`radial-gradient` giống `.film-vignette`) và hai dải letterbox tĩnh cao `9svh`. Không dùng `SceneSection`, vì `data-scene-section` sẽ kích hoạt script hash của `LanguageSwitch`.
<!-- Updated: Validation Session 2 - chốt hướng B, chữ gọn -->
- Lá thư (`.letter`) là một trang sổ hải trình: nền `--color-paper`, lưới ô mờ bằng hai `repeating-linear-gradient`, lề đỏ đôi bên trái màu `--color-route`, mép ố (`box-shadow inset` màu `brass`), rộng tối đa khoảng 36rem, có `perspective` ở khối cha. Chữ màu `--color-ink`.
  - Dòng đầu trang: "Sổ hải trình" bên trái, toạ độ bên phải, chữ nhỏ viết hoa, có gạch chân mảnh.
  - Đầu thư: dòng `.kicker` ("Liên hệ"), lời chào bằng Cormorant nghiêng ("Gửi Vũ Chí Công,"). Chữ viết gọn, không hoa mĩ.
  - Các ô "Tên của bạn", "Email" và "Nội dung" trông như dòng kẻ mực: chỉ có viền dưới, không khung, nhãn nhỏ viết hoa. `textarea` có các dòng kẻ ngang bằng `repeating-linear-gradient`, căn đúng `line-height`.
  - Cuối thư: "Trân trọng," cùng la bàn nhỏ. SVG la bàn trong `PageLoader.astro` được tách thành `src/components/CompassRose.astro` để dùng ở cả hai nơi, đây là lần dùng thứ hai.
  - Nút gửi `.btn-gold` ("Niêm phong & gửi").
- Bên dưới lá thư là dòng "Hoặc viết thẳng tới" kèm `ContactBlock`, tái dùng component có sẵn.
- Không có JS (`html.no-js`): ẩn form, chỉ hiện `ContactBlock`. Lý do là CSP `form-action 'self'` không cho POST thẳng tới Web3Forms.

## Files

- Create: `src/components/contact/ContactLetter.astro`. Chứa markup lá thư, form, phong bì và dấu sáp (phong bì, dấu sáp ẩn sẵn, dùng ở phase 3), và thẻ cảm ơn (ẩn).
- Create: `src/components/contact/WaxSeal.astro`. SVG dấu sáp: viền loang không đều, màu `--color-route`, vòng trong nổi, chữ V.C.C bằng serif.
- Create: `src/scripts/contact/sea-ripple.ts`. Shader biển gợn sóng như mô tả ở mục Thiết kế. Hàm `startSeaRipple(canvas, posterUrl)` trả về hàm dừng.
- Create: `src/components/CompassRose.astro`. Tách từ `PageLoader.astro`, giữ nguyên markup và class để màn chờ không đổi.
- Modify: `src/components/PageLoader.astro`. Dùng `CompassRose`.
- Create: `src/scripts/contact/letter-validation.ts`. Hàm thuần `validateLetter(fields): FieldError[]` với luật: tên bắt buộc và tối đa 100 ký tự; email đúng định dạng; nội dung từ 10 đến 5000 ký tự. Các giới hạn số đặt thành hằng có tên.
- Create: `src/scripts/contact/send-letter.ts`. Hàm `sendLetter(letter, { accessKey, signal })` gửi `POST https://api.web3forms.com/submit` dạng JSON, gồm `access_key`, `name`, `email`, `message`, `subject`, `from_name` và trường honeypot. Kết quả trả về `{ ok: true } | { ok: false, reason: 'network' | 'rejected' | 'not-configured' }`. Timeout 15 giây qua `AbortSignal.timeout`. Endpoint là hằng ở một chỗ duy nhất.
- Create: `src/scripts/contact/contact-page.ts`. Nối các phần với nhau: bắt submit, chạy validate, hiện lỗi, gọi `sendLetter`. Phase 3 sẽ chèn chuỗi hiệu ứng vào giữa.
- Modify: `src/pages/[lang]/[contact].astro`. Ghép nền, `ContactLetter` và script.
- Modify: `src/i18n/ui.ts`. Chuỗi vi và en cho: tiêu đề và mô tả meta, kicker, lời chào, các nhãn, placeholder, nút gửi, lỗi từng ô, trạng thái "đang gửi", lỗi gửi, dòng `mailto` dự phòng, các dòng của thẻ cảm ơn, nút "Về hải trình" và "Viết thư khác".

## Tasks & Steps

- [ ] Đọc tài liệu Web3Forms (`docs.web3forms.com`) để xác nhận payload, dạng response (`success`, `message`) và tên trường honeypot. Ghi lại nguồn vào comment đầu file `send-letter.ts`.
- [ ] Tách `CompassRose.astro`, rồi kiểm màn chờ vẫn giống trước (chụp so sánh `/vi/`).
- [ ] Dựng `ContactLetter.astro` với form `novalidate`. Mỗi ô có `<label>` thật, một `<p id>` để báo lỗi, `autocomplete` đúng (`name`, `email`) và `maxlength`.
- [ ] Viết `letter-validation.ts` dạng hàm thuần, để unit test được.
- [ ] Viết `send-letter.ts`. Không có key thì trả `not-configured` ngay, không gửi request.
- [ ] Viết `contact-page.ts`. Khi nhập sai: đặt `aria-invalid`, nối `aria-describedby`, focus vào ô lỗi đầu tiên. Khi đang gửi: khoá nút và đặt `aria-busy`. Có vùng `aria-live="polite"` để báo trạng thái.
- [ ] Hiệu ứng mở trang: lá thư trượt lên và từng dòng hiện lần lượt. Tái dùng nhịp của `ScrollReveal` (90ms mỗi phần tử, cùng easing) bằng class CSS cục bộ, không gắn `data-reveal`, vì không cần observer.
- [ ] Kiểm ở màn 360px: lá thư co theo màn hình, nút không tràn ngang.

## Verification

- `npm run check` và `npm run lint`.
- `npm run dev`, mở `/vi/lien-he/`. Bỏ trống rồi bấm gửi thì thấy lỗi và focus nhảy đúng ô. Nhập đủ rồi bấm gửi: khi không có key thì hiện lỗi kèm `mailto`.
- Tab hết trang bằng bàn phím: thứ tự focus hợp lý, viền focus vàng hiện rõ.

## Security

- Chỉ hiển thị lại các chuỗi cố định. Không đưa `message` từ API ra giao diện.
- Không `console.log` dữ liệu form.
- Honeypot ẩn bằng CSS ngoài khung nhìn, có `tabindex="-1"` và `autocomplete="off"`.
