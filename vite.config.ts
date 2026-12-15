import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Served from https://cooper-berube.github.io/nook/ on GitHub Pages.
  base: '/nook/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'nook — reading shelf',
        short_name: 'nook',
        description: 'Track your reading and watch your shelf grow.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f3ecdf',
        theme_color: '#f3ecdf',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        runtimeCaching: [
          {
            // Covers that could not be stored on the device (for example,
            // because of CORS) are kept in the service worker cache instead.
            urlPattern: ({ url }) =>
              url.hostname === 'covers.openlibrary.org' ||
              url.hostname.endsWith('archive.org'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'book-covers',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 500 },
            },
          },
        ],
      },
    }),
  ],
  server: { host: true },
  test: { include: ['src/**/*.test.ts'] },
});
