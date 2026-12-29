import { build } from 'esbuild';
import * as sass from 'sass';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const output = resolve(root, 'temp', 'ux-review');
await mkdir(output, { recursive: true });
await build({
  entryPoints: [resolve(root, 'ux-review', 'index.tsx')],
  bundle: true, outfile: resolve(output, 'app.js'), sourcemap: true,
  loader: { '.svg': 'file', '.gif': 'file', '.png': 'file', '.ttf': 'file' },
  assetNames: 'assets/[name]-[hash]', define: { 'process.env.NODE_ENV': '"development"' },
  plugins: [{
    name: 'review-scss',
    setup(builder) {
      builder.onLoad({ filter: /\.module\.scss$/ }, async args => {
        const result = sass.compile(args.path, { style: 'expanded' });
        return { contents: result.css, loader: 'local-css', resolveDir: dirname(args.path) };
      });
    }
  }]
});
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Closing Bell - LOCAL FIXTURE REVIEW</title><link rel="icon" href="data:,"><link rel="stylesheet" href="app.css"><style>html,body{margin:0;background:#11101a}#root{min-height:100vh}.review-label{position:fixed;bottom:2px;right:4px;z-index:99;font:9px monospace;color:#ddd;background:#292333;padding:3px 6px;pointer-events:none}</style></head><body><div id="root"></div><aside class="review-label">LOCAL FIXTURE REVIEW - simulated REST, NOT tenant validation</aside><script src="app.js"></script></body></html>`;
await writeFile(resolve(output, 'index.html'), html);
if (process.argv.includes('--build-only')) process.exit(0);
const types = { '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.gif': 'image/gif', '.png': 'image/png', '.ttf': 'font/ttf', '.html': 'text/html' };
const server = createServer(async (request, response) => {
  try {
    const path = resolve(output, '.' + decodeURIComponent(new URL(request.url, 'http://localhost').pathname === '/' ? '/index.html' : new URL(request.url, 'http://localhost').pathname));
    if (!path.startsWith(output + sep)) { response.writeHead(403); response.end('Forbidden'); return; }
    const body = await readFile(path);
    response.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(body);
  } catch (error) {
    if (error.code !== 'ENOENT') console.error(error);
    response.writeHead(error.code === 'ENOENT' ? 404 : 500); response.end('Review asset unavailable');
  }
});
server.listen(4317, '127.0.0.1', () => console.log('Local fixture review ready: http://127.0.0.1:4317 (not SharePoint validation)'));
