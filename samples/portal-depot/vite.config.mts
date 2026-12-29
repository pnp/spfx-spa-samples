import { defineConfig } from 'vite';

export default defineConfig({
  root: 'preview',
  base: './',
  publicDir: false,
  assetsInclude: ['**/RobotoCondensed-LICENSE.txt'],
  server: { fs: { allow: ['..'] } },
  build: { outDir: '../preview-dist', emptyOutDir: true }
});
