# syntax=docker/dockerfile:1

# ---- Build: dựng site tĩnh ra dist/ ----
FROM node:22-alpine AS build
WORKDIR /app

# Chép manifest trước để lớp npm ci được cache khi mã nguồn đổi.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# Key Web3Forms nhúng vào bundle lúc build (key công khai). Đổi key thì phải build lại image.
ARG PUBLIC_WEB3FORMS_KEY=""
ENV PUBLIC_WEB3FORMS_KEY=$PUBLIC_WEB3FORMS_KEY
RUN npm run build

# ---- Runtime: Nginx chỉ phục vụ file tĩnh, chạy bằng user không phải root ----
# Nhánh stable của nginx luôn còn được vá bảo mật; CI dựng lại image mỗi lần nên tự nhận bản vá mới.
FROM nginx:stable-alpine AS runtime

COPY deploy/nginx.conf /etc/nginx/nginx.conf
COPY deploy/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html

# Cấu hình nginx.conf ghi pid và thư mục tạm vào /tmp nên user nginx không cần quyền ghi thêm.
USER nginx
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
