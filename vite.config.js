import { fileURLToPath } from 'node:url';
import tailwind from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// "npm run build" runs this twice: once for the browser, once (--ssr) for the page HTML that the server sends.
export default defineConfig(({ isSsrBuild }) => ({
  root: 'web',
  plugins: [react(), tailwind()],
  resolve: { alias: { '@': fileURLToPath(new URL('./web/src', import.meta.url)) } },
  ssr: { noExternal: true },
  build: isSsrBuild
    ? { outDir: '../dist-server', emptyOutDir: true, copyPublicDir: false }
    : { outDir: '../dist', emptyOutDir: true, manifest: true, chunkSizeWarningLimit: 900, rollupOptions: { input: ['web/src/site/main.jsx', 'web/src/admin/main.jsx'] } },
}));
