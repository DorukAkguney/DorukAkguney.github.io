import { defineConfig } from 'vite';

// Tek sayfalık site. Yollar göreli, GitHub Pages'te kökte de alt klasörde de çalışır.
export default defineConfig({
  base: './',
  build: { target: 'es2022' },
  worker: { format: 'es' },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
});
