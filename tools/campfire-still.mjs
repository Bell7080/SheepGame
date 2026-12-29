// 모닥불 정지 그림(art-src/campfire/parts/still.webp)을 다시 찍는다. WebGL이 없는 브라우저와 '움직임 줄이기'에서 쓴다.
// npm run dev를 켜 둔 채 npm i --no-save puppeteer-core 후 node tools/campfire-still.mjs [크롬 경로], 이어서 python3 tools/campfire.py
import { writeFileSync } from 'node:fs';
import p from 'puppeteer-core';
const b = await p.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--enable-unsafe-swiftshader'], headless: true }), g = await b.newPage();
await g.goto('http://localhost:5173/'); await g.waitForFunction(() => window.__game); const u = await g.evaluate(() => __game.campfireStill());
if (!u) throw new Error('WebGL을 켤 수 없다'); writeFileSync('art-src/campfire/src/still.png', Buffer.from(u.split(',')[1], 'base64')); await b.close();
