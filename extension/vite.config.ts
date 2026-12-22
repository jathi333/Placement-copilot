import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { copyFileSync, existsSync, mkdirSync } from 'fs';
import { resolve } from 'path';

function copyPdfWorkerPlugin() {
  return {
    name: 'copy-pdf-worker',
    closeBundle() {
      const src = resolve(__dirname, 'node_modules/pdfjs-dist/build/pdf.worker.min.mjs');
      const destDir = resolve(__dirname, 'dist/assets');
      const dest = resolve(destDir, 'pdf.worker.min.mjs');
      if (existsSync(src)) {
        mkdirSync(destDir, { recursive: true });
        copyFileSync(src, dest);
      } else {
        throw new Error(`PDF.js worker not found at ${src}`);
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), copyPdfWorkerPlugin()],
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      input: {
        sidepanel: resolve(__dirname, 'sidepanel.html'),
      },
      output: {
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
        manualChunks: {
          react: ['react', 'react-dom'],
          pdfjs: ['pdfjs-dist'],
          mammoth: ['mammoth'],
        },
      },
    },
  },
});
