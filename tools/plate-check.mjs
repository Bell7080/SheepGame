// 원화가 이름표 아래로 나오지 않는지 재는 점검: npm run build 후 node tools/plate-check.mjs [사진 앞이름]. playwright가 있어야 한다.
// 이름표와 숫자를 숨기고 원화만 남겨, 이름표 가운데보다 아래에 칠해진 점이 있으면 그 양의 이름을 적고 1로 끝난다.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), dist = path.resolve('dist'), out = process.argv[2], TYPE = { '.html': 'text/html', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const s = http.createServer((q, r) => fs.readFile(path.join(dist, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(q.url)] ?? (q.url === '/' ? 'text/html' : 'application/octet-stream') }); r.end(b); })).listen(0);
const b = await chromium.launch(), bad = [], ids = [...fs.readFileSync('tools/atlas.py', 'utf8').match(/^TEAM_ART = (.*)$/m)[1].matchAll(/'(\w+)':/g)].map(m => m[1]);
const one = async kind => {
  const g = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 }); await g.goto(`http://localhost:${s.address().port}/`); await g.waitForFunction(() => window.__game && document.querySelector('.start'));
  await g.evaluate(([kind, ids]) => {
    const k = document.createElement('div'); k.id = 'kit'; k.style.cssText = 'position:absolute;inset:0;z-index:999;background:#0a5'; document.getElementById('stage').append(k);
    ids.forEach((id, i) => { const e = __game.forms[kind](__game.card(id)), x = 60 + (i % 6) * 205, y = 30 + Math.floor(i / 6) * 235; e.classList.add('can'); e.style.position = 'absolute'; e.style.left = x + (kind === 'handEl' ? 56 : 0) + 'px'; e.style.top = y + (kind === 'handEl' ? 74 : 0) + 'px'; k.append(e); });
  }, [kind, ids]);
  await g.waitForFunction(n => document.querySelectorAll('#kit .artwork.alive').length === n, ids.length, { timeout: 15000 }).catch(() => console.log(kind, '관절 그림이 다 뜨지 않아 정지 그림으로 잰다'));
  if (out) await g.screenshot({ path: `${out}-${kind}.png` });
  const at = await g.evaluate(() => [...document.querySelectorAll('#kit>*')].map(e => { const p = e.querySelector('.c-name').getBoundingClientRect(); return [e.dataset.id, p.left - 60, p.top + p.height / 2, p.width + 120]; }));
  await g.addStyleTag({ content: '#kit>*>:not(.artwork),#kit>*::before{visibility:hidden!important}' });
  for (let n = 0; n < 4; n++) {
    await g.waitForTimeout(400); const shot = (await g.screenshot()).toString('base64');
    bad.push(...await g.evaluate(async ([shot, at, kind]) => { const i = new Image(); i.src = 'data:image/png;base64,' + shot; await i.decode(); const c = new OffscreenCanvas(2560, 1440).getContext('2d'); c.drawImage(i, 0, 0);
      return at.filter(([, x, y, w]) => { const d = c.getImageData(x * 2, Math.ceil(y * 2), w * 2, 90).data; for (let p = 0; p < d.length; p += 4) if (Math.abs(d[p]) + Math.abs(d[p + 1] - 170) + Math.abs(d[p + 2] - 85) > 90) return true; return false; }).map(a => kind + ' ' + a[0]); }, [shot, at, kind]));
  }
  await g.close();
};
await Promise.all(['handEl', 'cardEl'].map(one)); await b.close(); s.close();
const list = [...new Set(bad)]; console.log(list.length ? '이름표 아래로 나온 그림: ' + list.join(', ') : `이름표 아래로 나온 그림 없음 (${ids.length}마리)`); process.exit(list.length ? 1 : 0);
