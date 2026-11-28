import { ColorManagement } from 'three';

/*
 * Cảnh được chỉnh màu trên three r128, khi mã hex của vật liệu và đèn còn được hiểu là giá trị tuyến tính.
 * Tắt quản lý màu để giữ nguyên nghĩa đó; texture vẽ bằng canvas vẫn khai báo SRGBColorSpace để GPU giải mã.
 * Module này phải được import trước mọi module tạo Color.
 */
ColorManagement.enabled = false;
