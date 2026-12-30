import { defineConfig } from 'vite';
export default defineConfig({ root: 'review', server: { strictPort: true, host: '127.0.0.1', port: 5198 }, define: { 'process.env.NODE_ENV': JSON.stringify('development') } });
