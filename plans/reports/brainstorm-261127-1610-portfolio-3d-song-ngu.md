# Brainstorm: Portfolio cá nhân 3D tương tác, song ngữ

Ngày: 2026-11-27. Nguồn nội dung: CV PDF tại `C:\Users\Administrator\Pictures\a3b4e95ccdce0680db7b2b2654aec4f0.pdf` (2 trang). Thư mục `D:\project\pof` đang trống, chưa có git, chưa có README.

## Quyết định người dùng đã chốt

| Hạng mục | Lựa chọn |
|---|---|
| Đối tượng ưu tiên | Nhà tuyển dụng (Senior / Tech Lead / Solution Architect) |
| Phong cách | Tương tác mạnh, hiệu ứng 3D |
| Ngôn ngữ | Song ngữ Việt và Anh |
| Công nghệ | Astro + React + Tailwind |

Lưu ý: tôi đã đề xuất phong cách "Blueprint kỹ thuật", người dùng chọn 3D. Giữ nguyên lựa chọn 3D, không tự đổi lại.

## Outcome

Một website portfolio tĩnh, song ngữ VI/EN, mở ra là thấy ngay một cảnh 3D tương tác mô phỏng "hệ thống đang chạy", sau đó dẫn nhà tuyển dụng qua 5 case study có số liệu và kết thúc bằng nút tải CV, liên hệ. Người xem rời trang phải nhớ được ba điều: người này thiết kế hệ thống thanh toán không trừ tiền hai lần, tối ưu báo cáo nhanh hơn 50–70%, và tự vận hành hạ tầng CI/CD của riêng mình.

## Hướng thiết kế đề xuất: "Hệ thống chuyển động"

3D không phải vật trang trí chung chung mà chính là kiến trúc hệ thống được dựng thành không gian. Điều này giữ được ấn tượng thị giác người dùng muốn, đồng thời vẫn nói đúng thông điệp Solution Architect.

- **Hero:** một mạng node 3D (client, API, hàng đợi, cơ sở dữ liệu, cổng thanh toán) với các gói tin chạy qua; di chuột làm cảnh nghiêng theo, cuộn trang thì camera bay vào.
- **Mỗi dự án là một cảnh toàn màn hình**, hình ảnh lấy từ đúng nghiệp vụ của dự án:
  1. Kiểm kê Khí nhà kính: các cột dữ liệu từ nhiều bộ ngành hội tụ về một báo cáo, đồng hồ thời gian tổng hợp giảm 50–70%.
  2. Số hóa Lưới điện Hải Phòng: lưới điện phát sáng trên mặt bản đồ nghiêng 3D.
  3. Bảo lãnh Viện phí: các hệ thống y tế bên ngoài đồng bộ real-time qua một API Gateway, xung tín hiệu WebSocket.
  4. Green Ruby: gói tin thanh toán đi qua lớp idempotency, bản trùng bị chặn lại, trạng thái booking và payment luôn khớp.
  5. Hạ tầng DevOps tự vận hành: băng chuyền code → build → test → deploy → monitor. Chính website này được deploy bằng pipeline đó.
- **Nội dung chữ là HTML thật** nằm phía trên lớp 3D, để máy tìm kiếm đọc được, để đọc được khi 3D tắt, và để chuyển ngôn ngữ không phải dựng lại cảnh.
- **Các mục còn lại:** kỹ năng theo nhóm, định hướng (Solution Architect, AI-driven development, RAG), học vấn, liên hệ.

## Constraints

- Mọi số liệu, tên dự án, vai trò chỉ lấy từ CV. Không bịa số liệu, lời chứng thực, logo khách hàng.
- Dự án cơ quan nhà nước có thể vướng bảo mật: chỉ dùng hình minh họa trừu tượng, không dùng ảnh chụp màn hình hay dữ liệu thật cho tới khi người dùng xác nhận được phép.
- Nhà tuyển dụng thường mở trên laptop văn phòng yếu và chỉ xem 30–60 giây: nội dung chính phải hiện trong khoảng 2 giây, 3D tải sau, nút "Tải CV" luôn trong tầm nhìn.
- Bắt buộc có bản dự phòng tĩnh khi thiết bị không có WebGL, màn hình nhỏ, hoặc người dùng bật `prefers-reduced-motion`.
- Số điện thoại và email là dữ liệu cá nhân: không ghi vào log, không đưa vào báo cáo; việc hiển thị công khai trên web chờ người dùng quyết định.
- Deploy lên VPS chỉ thực hiện khi người dùng cho phép rõ ràng từng thao tác.

## Non-goals

- Blog, CMS, trang quản trị, cơ sở dữ liệu, API backend riêng.
- Thiết kế lại file CV PDF.
- Trang dịch vụ, bảng giá cho khách thuê dự án (đối tượng ưu tiên là nhà tuyển dụng).
- Tự động deploy, cấu hình DNS, Cloudflare khi chưa được yêu cầu.

## Acceptance criteria

1. `npm run build` chạy xong không lỗi, không warning; đầu ra là trang tĩnh.
2. Có đủ hai bản `/vi/` và `/en/`; nút chuyển ngôn ngữ giữ nguyên vị trí mục đang xem.
3. Cảnh 3D ở hero chạy mượt (khoảng 50 khung hình/giây trở lên) trên laptop tầm trung; mã 3D được tải trễ, không chặn nội dung đầu trang.
4. Tắt WebGL, bật reduced-motion, hoặc mở ở bề rộng 375px: toàn bộ nội dung vẫn đọc được, bố cục không vỡ, không cuộn ngang.
5. Lighthouse bản di động: Performance từ 85, Accessibility từ 95, SEO từ 95; LCP dưới 2,5 giây.
6. Đủ 5 case study, mỗi cái có ba phần: bài toán, cách giải, kết quả kèm số liệu từ CV.
7. Từ bất kỳ mục nào cũng tới được "Tải CV" và "Liên hệ" trong tối đa một lần bấm.
8. Có `Dockerfile` và cấu hình Nginx chạy được bản build ở máy local.
9. Đối chiếu từng con số, tên công nghệ trên web với CV: khớp 100%.

## Trade-offs (cách dựng 3D)

| Phương án | Phụ thuộc nhiều nhất vào | Hỏng đầu tiên khi |
|---|---|---|
| **A. React Three Fiber cho hero + GSAP ScrollTrigger cho các cảnh dự án (đề xuất)** | Máy người xem có GPU đủ dùng | Laptop văn phòng yếu hoặc điện thoại cũ; khắc phục bằng bản dự phòng tĩnh và giảm chất lượng tự động |
| B. Nhúng cảnh dựng sẵn từ Spline | Dịch vụ và runtime của bên thứ ba | Runtime nặng vài MB, khó điều khiển theo dữ liệu, khó đạt chỉ tiêu Lighthouse |
| C. Giả 3D bằng CSS transform + GSAP, không WebGL | Người xem chấp nhận mức "wow" thấp hơn | Không đạt kỳ vọng "hiệu ứng 3D mạnh" người dùng đã chọn |

Trường hợp xấu nhất của A là nhà tuyển dụng mở trên máy yếu: vẫn thấy bản tĩnh đẹp và đủ nội dung. Trường hợp xấu nhất của B là trang tải chậm ngay ở màn hình đầu, đúng lúc quan trọng nhất. Vì vậy chọn A.

Trường hợp thứ hai cho ranh giới nội dung: thêm dự án thứ sáu. Với mô hình mỗi dự án là một file nội dung (hai ngôn ngữ) cộng một "kiểu cảnh" chọn từ thư viện cảnh, thêm dự án chỉ cần thêm file và chọn kiểu cảnh có sẵn; chỉ khi muốn hình ảnh hoàn toàn mới mới phải viết cảnh mới. Phần khung trang, i18n, điều hướng không đổi.

## Better approaches

Phong cách "Blueprint kỹ thuật" nhẹ hơn và ít rủi ro hiệu năng hơn, nhưng người dùng đã chọn 3D. Phương án A ở trên giữ được lựa chọn đó và gộp phần mạnh của blueprint (sơ đồ kiến trúc là nhân vật chính) vào chính cảnh 3D. Chi phí: thêm công dựng bản dự phòng tĩnh.

## Đã xác minh / Chưa kiểm tra

**Đã xác minh**
- Nội dung CV: đã đọc đủ 2 trang.
- `D:\project\pof` trống (Glob không trả về file nào).
- `https://victorvu-my-portfolio.info` trả về HTTP 404 tại thời điểm kiểm tra (một lần fetch).

**Chưa kiểm tra / giả định**
- Chưa thử bản `http://` và `www.` của tên miền trên.
- Chưa đo hiệu năng 3D trên thiết bị thật; các ngưỡng Lighthouse là mục tiêu, chưa phải kết quả.
- Giả định VPS và pipeline GitLab CI trong CV vẫn đang hoạt động.

## Câu hỏi còn mở

1. CV ghi "4+ năm" tính từ 6/2021, nhưng tới 11/2026 là hơn 5 năm. Cập nhật thành "5+ năm" hay CV này là bản cũ và cần bổ sung kinh nghiệm mới?
2. Có được nêu tên cơ quan (Bộ TN&MT, Sở Công Thương Hải Phòng) và dùng ảnh chụp màn hình dự án không, hay chỉ dùng minh họa trừu tượng?
3. Có ảnh chân dung gốc độ phân giải cao, link GitHub, LinkedIn, và bản CV tiếng Anh không?
4. Số điện thoại có hiển thị công khai trên web không? Đề xuất: chỉ hiện email và LinkedIn, số điện thoại để trong file CV.
5. Tên miền `victorvu-my-portfolio.info` đang trả 404: giữ tên miền này hay đổi?
