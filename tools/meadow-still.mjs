// 초원 전투판의 정지 그림(art-src/board-meadow.png)을 다시 찍는다. WebGL이 없는 브라우저와 '움직임 줄이기'에서 쓴다.
// npm run dev를 켜 둔 채 npm i --no-save puppeteer-core 후 node tools/meadow-still.mjs, 이어서 python3 tools/atlas.py
import { writeFileSync } from 'node:fs';
import p from 'puppeteer-core';
const b = await p.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--enable-unsafe-swiftshader'], headless: true }), g = await b.newPage();
await g.goto('http://localhost:5173/'); await g.waitForFunction(() => window.__game); const u = await g.evaluate(() => __game.meadowStill());
if (!u) throw new Error('WebGL을 켤 수 없다'); writeFileSync('art-src/board-meadow.png', Buffer.from(u.split(',')[1], 'base64')); console.log('art-src/board-meadow.png'); 
const s = await g.evaluate(() => __game.meadowStill(true)); writeFileSync('/tmp/shop-still.png', Buffer.from(s.split(',')[1], 'base64')); // 보따리상 바닥. cwebp -q 88 /tmp/shop-still.png -o art-src/board/meadow/shop-still.webp
await b.close();
