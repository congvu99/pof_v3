// @ts-check
import { defineConfig } from 'astro/config';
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
  integrations: [
    react(),
    sitemap({
      // Chỉ đưa hai trang ngôn ngữ vào sitemap; trang gốc chỉ chuyển hướng, trang thử engine không có ở bản build.
      filter: (page) => /\/(vi|en)\/$/.test(page),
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
