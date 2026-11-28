---
status: done
skill: g1:atoz
gate: 3
updated: 2026-11-27T21:20:00+07:00
---

# atoz contract

## Objective
Hoàn thành toàn bộ plan `plan.md` (8 phase): portfolio Astro song ngữ, engine 3D chạy theo cuộn, Docker + Nginx + GitLab CI; tuân thủ thiết kế bản xem thử, tối ưu mọi thiết bị.

## Done means
Theo mục tiêu chí nghiệm thu của plan.md: build sạch; /vi/ /en/ + đổi ngôn ngữ giữ #chặng; nội dung khớp CV; engine tải trễ, ~50 fps; fallback no-WebGL / reduced-motion / 375px không cuộn ngang; Lighthouse mobile Perf ≥85, A11y ≥95, SEO ≥95, LCP <2,5s; Tải CV + Liên hệ ≤1 lần bấm; Dockerfile build/run được (máy không có Docker → ghi rõ chưa kiểm).

## Out of scope
git init, commit, push, PR, deploy (người dùng tự làm).

## Constraints
- Email/SĐT chỉ ở src/content/contact.ts và trang build; không ghi vào log, báo cáo.
- Không bí mật trong repo; deploy CI đọc biến CI được bảo vệ.
- Senior coding standard; tên dự án và thuật ngữ giữ nguyên CV.

## Defaults (gate 2)
- Trang dev /dev/stage/ không vào build.
- Island client:media (min-width: 768px); màn hẹp dùng poster.
- Bậc chất lượng tự hạ khi fps < 45 trong 2 giây đầu.
- Docker node:22-alpine → nginx:1.27-alpine, non-root, cổng 8080; deploy CI when: manual.

## Authority
- Người dùng cho phép tự chạy tới khi xong (tin nhắn /g1:atoz 2026-11-27).

## Decisions
- Bỏ câu hỏi Confirm ở gate 1 vì người dùng yêu cầu tự động và plan đã duyệt.
- three r187: ColorManagement tắt, tone map ACES làm trong pass riêng trước bloom, đèn quy đổi từ chế độ cũ.
- Runtime Docker đổi sang `nginx:stable-alpine` (nhận bản vá bảo mật theo nhánh stable).
- DOF tilt-shift làm trong GradePass bằng shader thay cho lớp CSS (mờ theo vị trí trong khung hình 3D, không phủ lên chữ).
- Hải đồ dùng 2 độ phân giải: 2048 px khi đứng yên, 1024 px khi máy quay chạy (vẽ lại + upload 2048 px mỗi khung làm tụt còn ~17 fps).
- QualityProbe đo liên tục theo cửa sổ 2 s, chỉ hạ bậc (cảnh nặng có thể đến muộn khi cuộn tới hải đồ).
- Font chỉ nạp subset latin + vietnamese (LCP 2,87 s → ~2,27 s).
- Playwright giới hạn 2 worker: swiftshader nghẽn CPU khi chạy song song nhiều hơn.

## Result
Xong tới trước git/deploy. Báo cáo: `plans/reports/acceptance-261127-2114-portfolio-hai-trinh.md`. Chưa đạt: ≥50 fps khi cuộn hải đồ trên UHD 630; chưa kiểm Docker.
