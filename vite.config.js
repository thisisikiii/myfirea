import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// DEVICE=http://192.168.100.1 npm run dev  -> proxies /api to the real MiFi
// VITE_MOCK=1 npm run dev                  -> fully offline, in-browser mock backend
const device = process.env.DEVICE;

export default defineConfig({
  plugins: [preact()],
  base: './', // relative asset paths: works from the device webroot and from GitHub Pages
  server: device ? { proxy: { '/api': { target: device, changeOrigin: true } } } : {},
  build: {
    target: 'es2019',          // MiFi is accessed from phones; keep syntax conservative
    assetsInlineLimit: 0,
    cssCodeSplit: false,
    reportCompressedSize: true,
    rollupOptions: { output: { manualChunks: undefined } },
  },
});
