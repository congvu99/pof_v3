---
title: "Phase 1: Start"
status: completed
---

# Phase 1: Start — mốc kiểm tra trước khi sửa

## Overview

Xác nhận repo đang xanh trước khi đụng tới deploy. `Dockerfile` chạy `npm ci` + `npm run build` trên VPS, nên build cục bộ pass là điều kiện để build trên server pass.

## Requirements

- [x] Ghi lại kết quả 4 lệnh kiểm tra làm mốc so sánh cho phase 5.

## Implementation Steps

1. `npm run check`
2. `npm run lint`
3. `npm test`
4. `npm run build` — ghi lại dung lượng `dist/` (ước lượng thời gian build và image trong tài liệu).

## Todo

- [x] Chạy 4 lệnh, lưu output tóm tắt vào báo cáo của cook.

## Success Criteria

Cả 4 lệnh pass. Nếu đỏ: dừng, báo người dùng, không sang phase 2 (lỗi có sẵn, không thuộc phạm vi plan).
