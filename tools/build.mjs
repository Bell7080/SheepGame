// TypeScript를 번들해 index.html 한 파일에 넣는다. 컷씬 영상, 관절 그림, 초원 전투판 그림만 따로 둔다. 결과: dist/index.html, dist/cut/*.mp4, dist/rig/*, dist/board/*
import { build } from 'esbuild';
import { cpSync, createReadStream, existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';

async function make() {
  const r = await build({ entryPoints: ['src/main.ts'], bundle: true, write: false, target: 'es2020', format: 'iife', charset: 'utf8' });
  const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  const html = readFileSync('src/index.html', 'utf8')
    .replace('/*__CSS__*/', () => readdirSync('src/styles').sort().map(f => readFileSync('src/styles/' + f, 'utf8')).join('\n'))
    .replace('/*__JS__*/', () => js);
  mkdirSync('dist', { recursive: true });
  writeFileSync('dist/index.html', html);
  cpSync('art-src/cut', 'dist/cut', { recursive: true });
  cpSync('art-src/rig', 'dist/rig', { recursive: true });
  cpSync('art-src/bg', 'dist/bg', { recursive: true, filter: f => !/bg[\\/]src/.test(f) });
  cpSync('art-src/ui/parts', 'dist/ui', { recursive: true });
  cpSync('art-src/campfire/parts', 'dist/campfire', { recursive: true });
  cpSync('art-src/board/meadow', 'dist/board', { recursive: true });
  return html;
}
const html = await make();
console.log('dist/index.html', (html.length / 1024).toFixed(0) + 'KB');
if (process.argv.includes('--serve')) {
  createServer(async (q, s) => {
    const cut = /^\/cut\/(\w+\.mp4)$/.exec(q.url ?? '');
    if (cut) {
      const f = 'art-src/cut/' + cut[1]; if (!existsSync(f)) { s.statusCode = 404; return s.end(); }
      const size = statSync(f).size, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range ?? ''), a = m ? +m[1] : 0, b = m?.[2] ? Math.min(+m[2], size - 1) : size - 1;
      s.writeHead(m ? 206 : 200, { 'content-type': 'video/mp4', 'accept-ranges': 'bytes', 'content-length': b - a + 1, ...(m && { 'content-range': `bytes ${a}-${b}/${size}` }) });
      return createReadStream(f, { start: a, end: b }).pipe(s);
    }
    const rig = /^\/rig\/([\w.@]+)$/.exec(q.url ?? ''); if (rig) { const f = 'art-src/rig/' + rig[1]; if (!existsSync(f)) { s.statusCode = 404; return s.end(); } s.setHeader('content-type', f.endsWith('json') ? 'application/json' : 'image/webp'); return createReadStream(f).pipe(s); }
    const bg = /^\/bg\/(\w+\/[\w-]+\.png)$/.exec(q.url ?? ''); if (bg) { const f = 'art-src/bg/' + bg[1]; if (!existsSync(f)) { s.statusCode = 404; return s.end(); } s.setHeader('content-type', 'image/png'); return createReadStream(f).pipe(s); }
    const lawn = /^\/board\/([\w.-]+\.webp)$/.exec(q.url ?? ''); if (lawn) { const f = 'art-src/board/meadow/' + lawn[1]; if (!existsSync(f)) { s.statusCode = 404; return s.end(); } s.setHeader('content-type', 'image/webp'); return createReadStream(f).pipe(s); }
    const ui = /^\/ui\/([\w-]+\.(png|webp))$/.exec(q.url ?? ''); if (ui) { const f = 'art-src/ui/parts/' + ui[1]; if (!existsSync(f)) { s.statusCode = 404; return s.end(); } s.setHeader('content-type', 'image/' + ui[2]); return createReadStream(f).pipe(s); }
    const fire = /^\/campfire\/([\w-]+\.(png|webp))$/.exec(q.url ?? ''); if (fire) { const f = 'art-src/campfire/parts/' + fire[1]; if (!existsSync(f)) { s.statusCode = 404; return s.end(); } s.setHeader('content-type', 'image/' + fire[2]); return createReadStream(f).pipe(s); }
    s.setHeader('content-type', 'text/html; charset=utf-8');
    try { s.end(await make()); } catch (e) { s.end('<pre>' + String(e) + '</pre>'); }
  }).listen(5173, () => console.log('http://localhost:5173  (새로고침하면 다시 빌드)'));
}
