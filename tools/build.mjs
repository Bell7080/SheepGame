// TypeScript를 번들해 index.html 한 파일에 넣는다. 결과: dist/index.html
import { build } from 'esbuild';
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';

async function make() {
  const r = await build({ entryPoints: ['src/main.ts'], bundle: true, write: false, target: 'es2020', format: 'iife', charset: 'utf8' });
  const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  const html = readFileSync('src/index.html', 'utf8')
    .replace('/*__CSS__*/', () => readdirSync('src/styles').sort().map(f => readFileSync('src/styles/' + f, 'utf8')).join('\n'))
    .replace('/*__JS__*/', () => js);
  mkdirSync('dist', { recursive: true });
  writeFileSync('dist/index.html', html);
  return html;
}
const html = await make();
console.log('dist/index.html', (html.length / 1024).toFixed(0) + 'KB');
if (process.argv.includes('--serve')) {
  createServer(async (_q, s) => {
    s.setHeader('content-type', 'text/html; charset=utf-8');
    try { s.end(await make()); } catch (e) { s.end('<pre>' + String(e) + '</pre>'); }
  }).listen(5173, () => console.log('http://localhost:5173  (새로고침하면 다시 빌드)'));
}
