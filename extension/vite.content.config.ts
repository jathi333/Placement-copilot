import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    target: 'es2020',
    sourcemap: false,
    minify: true,
    lib: {
      entry: resolve(__dirname, 'src/content/jd-extractor.ts'),
      name: 'PlacementCopilotJDExtractor',
      formats: ['iife'],
      fileName: () => 'content/jd-extractor.js',
    },
    rollupOptions: {
      output: {
        extend: true,
        footer: '\nPlacementCopilotJDExtractor.extractJobDescription();',
      },
    },
  },
});
