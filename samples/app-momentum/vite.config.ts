import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  root:'review',
  resolve:{alias:{MomentumSinglePageApplicationStrings:resolve(__dirname,'review/strings.ts')}},
  server:{host:'127.0.0.1',port:5287,strictPort:true,fs:{allow:[resolve(__dirname)]}}
});
