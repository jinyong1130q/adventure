import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' : Electron이 file:// 로 index.html 을 열기 때문에 상대 경로가 필요합니다.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      // file:// 로 열 때 불필요한 CORS 검사를 피하려고 crossorigin 속성을 뺍니다.
      name: 'strip-crossorigin',
      transformIndexHtml: (html: string) => html.replace(/ crossorigin/g, ''),
    },
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
} as never);
