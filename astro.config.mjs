// @ts-check
import { defineConfig, envField } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://victorvu-my-portfolio.info',
  output: 'static',
  trailingSlash: 'always',
  i18n: {
    locales: ['vi', 'en'],
    defaultLocale: 'vi',
    routing: { prefixDefaultLocale: true, redirectToDefaultLocale: false },
  },
  env: {
    schema: {
      // Key công khai của Web3Forms (dịch vụ thiết kế key để nằm ở client). Không có key thì trang liên hệ
      // vẫn build, nhưng gửi thư sẽ báo lỗi kèm đường mailto dự phòng.
      PUBLIC_WEB3FORMS_KEY: envField.string({ context: 'client', access: 'public', optional: true }),
    },
  },
  integrations: [
    react(),
    sitemap({
      // Chỉ đưa trang chủ và trang liên hệ của hai ngôn ngữ vào sitemap; trang gốc chỉ chuyển hướng,
      // trang thử engine không có ở bản build. Slug liên hệ trùng CONTACT_SLUGS trong src/i18n/ui.ts.
      filter: (page) => /\/(vi|en)\/$|\/vi\/lien-he\/$|\/en\/contact\/$/.test(page),
      i18n: { defaultLocale: 'vi', locales: { vi: 'vi-VN', en: 'en-US' } },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    build: {
      // Chunk engine (three.js) ~640 kB chưa nén, ~160 kB gzip; chỉ tải trễ trên màn rộng sau sự kiện load.
      chunkSizeWarningLimit: 700,
    },
  },
});
