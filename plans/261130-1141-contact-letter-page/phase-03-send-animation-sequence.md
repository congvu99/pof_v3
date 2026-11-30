---
title: "Phase 3: Send animation sequence"
status: done
priority: P1
effort: "5h"
dependencies: [2]
---

# Phase 3: Send animation sequence

## Goal

Bấm gửi với dữ liệu hợp lệ sẽ chạy chuỗi gấp thư, vào phong bì, đóng nắp, đóng dấu sáp, bay đi rồi hiện thẻ cảm ơn. Nếu gửi lỗi, chuỗi chạy ngược lại và trả form về như trước.

## Luồng điều phối

```
submit hợp lệ
  ├─ bắt đầu sendLetter() (song song)
  └─ sealSequence(): gấp → vào phong bì → đóng nắp → đóng dấu   (~2.4s)
        ↓ chờ request (nếu chưa xong: phong bì "thở" nhẹ, báo "Đang gửi…")
  ├─ ok    → flyAway() (~0.9s) → showThanks()
  └─ lỗi   → reverse các animation đã chạy (tốc độ ×2) → khôi phục form → hiện lỗi + mailto
```

Thẻ cảm ơn chỉ hiện khi request đã thành công và hiệu ứng đã chạy xong.

## Kỹ thuật

- Form thật không đem đi gấp. Hàm `buildFoldProxy(letter)` dựng một bản sao tĩnh:
  - Clone node lá thư, thay từng `input` và `textarea` bằng `<span>` chứa giá trị hiện tại, gán qua `textContent` để không có XSS.
  - Chia bản sao thành 3 tấm (`.fold-panel`) bằng `overflow: hidden`, mỗi tấm dịch `translateY` một phần ba chiều cao.
  - Đặt bản sao đúng vị trí lá thư thật, rồi cho lá thư thật `visibility: hidden` nhưng vẫn giữ trong DOM để khôi phục khi gửi lỗi.
- Các bước dùng WAAPI, `await animation.finished`. Toàn bộ `Animation` được giữ trong một mảng để chạy ngược khi lỗi (`playbackRate = -2`, rồi `play()` theo thứ tự ngược lại).
  1. **Gấp:** tấm dưới `rotateX(180deg)` quanh mép trên của nó, tấm trên `rotateX(-180deg)` quanh mép dưới. Mặt sau là màu giấy tối hơn (`backface-visibility`). Thời lượng khoảng 0.5s mỗi nếp.
  2. **Vào phong bì:** phong bì (thân sau, túi trước, nắp) mờ dần hiện ra bên dưới. Bản sao thu nhỏ theo bề ngang phong bì rồi trượt xuống, nằm giữa thân sau và túi trước.
  3. **Đóng nắp:** nắp tam giác (`clip-path`) `rotateX(180deg → 0)` quanh mép trên.
  4. **Đóng dấu:** `WaxSeal` đi từ `scale(1.8)`, mờ, lệch lên, rồi xuống `scale(0.92)` và về `scale(1)`. Có quầng sáp loang nhẹ (`filter: drop-shadow`) và phong bì rung 2–3px trong 120ms.
<!-- Updated: Validation Session 2 - bỏ thuyền giấy, bay thẳng -->
  5. **Bay đi:** không có thuyền giấy. phong bì nghiêng, dịch về phía trên bên phải (khoảng `translate(45vw, -55vh) rotate(-14deg) scale(0.25)`) và mờ dần, để lại vệt vàng mảnh (pseudo-element gradient `--color-gold`).
  6. **Thẻ cảm ơn:** dùng cùng cách hiện chữ như ScrollReveal. Kicker "Đã gửi thư", tiêu đề serif "Cảm ơn {tên}." (tên gán qua `textContent`), dòng "Tôi đã nhận được thư và sẽ trả lời sớm.", dấu đỏ nghiêng "Đã gửi", và hai nút `.btn-gold` "Về hải trình" (`/vi/`) và `.btn-outline` "Viết thư khác". Sau khi hiện, focus chuyển vào tiêu đề (`tabindex="-1"`).
- "Viết thư khác": xoá bản sao, reset form, hiện lại lá thư với hiệu ứng mở trang.
<!-- Updated: Validation Session 1 - luôn chạy đủ hiệu ứng -->
- `prefers-reduced-motion`: luôn chạy đủ chuỗi, giống quyết định cho cảnh 3D trong README, vì Windows Server và máy remote thường tắt hiệu ứng mặc định. Ghi comment lý do ngay tại chỗ, để người sau không tưởng là quên xử lý.
- Thẻ cảm ơn có tên khách và không hứa thời gian hồi âm. Chữ gọn, không hoa mĩ (xem chuỗi chốt ở Validation Session 2 trong `plan.md`).
- Chỉ animate `transform`, `opacity` và `clip-path`. Gắn `will-change` lúc bắt đầu và bỏ khi xong.
- Các thời lượng là hằng có tên ở đầu `letter-animation.ts`, kèm comment giải thích nhịp.

## Files

- Create: `src/scripts/contact/letter-animation.ts`. Chứa `buildFoldProxy`, `sealSequence`, `waitWhileSending`, `flyAway`, `reverseSequence`, `showThanks`, `resetLetter`.
- Modify: `src/scripts/contact/contact-page.ts`. Chèn luồng điều phối ở trên. Chặn submit lặp lại khi đang chạy.
- Modify: `src/components/contact/ContactLetter.astro`. Markup và CSS của phong bì, tấm gấp, vệt bay và thẻ cảm ơn.

## Tasks & Steps

- [ ] Markup phong bì giấy kraft: thân sau, túi trước, nắp, nhãn "Gửi: Vũ Chí Công" và một con tem nhỏ hình la bàn. Màu kraft lấy từ `paper` pha tối, viền `brass`.
- [ ] Viết `buildFoldProxy`, rồi kiểm với nội dung dài (5000 ký tự): bản sao chỉ lấy đúng chiều cao đang thấy và cắt phần tràn của `textarea`.
- [ ] Viết `sealSequence` và ghi các animation lại để chạy ngược khi cần.
- [ ] Viết `waitWhileSending`: nếu request chưa xong thì chạy vòng "thở" và đặt trạng thái `aria-live`.
- [ ] Viết `flyAway` và `showThanks`, chuyển focus vào thẻ cảm ơn.
- [ ] Viết `reverseSequence`, `resetLetter` và nhánh lỗi. Sau khi chạy ngược, focus về nút gửi và hiện lỗi.
- [ ] Kiểm thủ công ở 1440×900 và 375×812, và trên Chrome cùng Firefox nếu máy có.

## Verification

- Dev server, chặn request trong DevTools để thử cả nhánh thành công lẫn lỗi. Đo tổng thời gian nhánh thành công trong khoảng 3–4 giây bằng `performance.now()` ở chế độ dev, rồi bỏ đoạn log đó trước khi commit.
- DevTools Performance: không có layout thrash trong lúc chạy chuỗi, chỉ có composite.
- Bấm gửi nhiều lần liên tiếp vẫn chỉ gửi một request.

## Risks

- Khi lá thư rất cao, mỗi tấm gấp cũng cao theo, nên hiệu ứng trông kém. Cách xử lý: trước khi gấp, scale bản sao theo chiều cao tối đa khoảng `70svh`.
- Firefox xử lý `backface-visibility` khi có `clip-path` hơi khác. Nếu lỗi thì bỏ `clip-path` trên tấm gấp và dùng `overflow` thay thế.
