// 욕심쟁이 봇으로 완주율을 잰다: npm run bot -- 300
// 뒤에 cards를 붙이면 양마다 '양 떼에 있던 판'의 완주율도 보여 준다.
import { LEAVE_COST, ODDS, PRICES, Run, stageOf } from '../src/sim/run';
import { CARDS, RELICS, TARGET, costOf, total } from '../src/sim/cards';
import { think } from '../src/sim/battle';
import { everything } from '../src/sim/unlock';
import type { Battle } from '../src/sim/battle';
import type { SnackId } from '../src/sim/cards';
import type { Card } from '../src/sim/types';
const val = (c: Card) => c.power * 1.1 + c.hp + c.sigils.length * 1.6 - costOf(c) * 1.6;
const pick = (a: Card[]) => a.reduce((m, c) => (val(c) > val(m) ? c : m));
const eat = (r: Run) => { const c = r.deck.reduce((a, x) => (val(x) > val(a) ? x : a)); r.feed(c, c.power < c.hp ? 0 : 1, false); };
/** 갈고리 지팡이: 가장 모자란 간식의 주사위 */
const hookAt = (b: Battle): SnackId => b.p.snacks.indexOf(Math.min(...b.p.snacks)) as SnackId;
/** 아이템 하나를 쓴다. 고르는 아이템은 힘이 가장 센 하수인에게 쓴다. 쓸 것이 없으면 false */
const spend = (r: Run, b: Battle): boolean => { const id = r.items.find(i => !b.itemBlock(i)); if (!id) return false; const row = TARGET[id] === 'foe' ? b.e.board : b.p.board; r.items.splice(r.items.indexOf(id), 1); b.useItem(id, [...row].sort((x, y) => y.power - x.power)[0]?.uid); return true; };
/** 보스를 이겼을 때: 그 판의 전투 수, 남은 체력 */
const ends: number[] = [], bags: number[] = [];
let steps = 0, saved = 0, bells = 0; const met: Record<string, number> = {};
const owned: Record<string, [number, number]> = {};
const N = Number(process.argv[2] ?? 200), reach = [0, 0, 0, 0], tally: Record<string, { n: number; lost: number; turns: number; hp: number }> = {}, held: Record<string, [number, number]> = {};
for (let i = 0; i < N; i++) {
  const r = new Run(i * 7919 + 1, process.argv.includes('all') ? everything() : new Set()); r.addRelic(r.relicOffers()[0]);
  while (!r.done) {
    const low = r.hp < r.maxHp * 0.5, ways = r.open.filter(i => !low || r.map[i].kind !== 'elite'), rest = low ? r.open.filter(i => r.map[i].kind === 'fire') : [];
    const n = r.enter(r.rng.pick(rest.length ? rest : ways.length ? ways : r.open));
    if (n.kind === 'battle' || n.kind === 'elite' || n.kind === 'boss') {
      if (n.kind === 'boss') bags.push(r.relics.length); const b = r.fight(n.kind), tag = `${r.region + 1}-${stageOf(n.row) + 1} ${n.kind} ${b.foe.name}`; b.start(); let spent = 0;
      while (!b.over) {
        if (b.canHook()) { b.hook(hookAt(b)); if (b.over) break; }
        if (b.side === 'p' && spent < b.turn && b.turn > 1 && (n.kind === 'boss' || r.items.length > 2 || b.p.hp < 9)) { spent = b.turn; if (spend(r, b) && b.over) break; }
        const a = think(b); if (a) b.act(a); else { if (b.side === 'p') { saved += total(b.p.snacks); bells++; } b.end(); }
        if (b.turn > 60) throw new Error('끝나지 않는 전투');
      }
      const t = (tally[tag] ??= { n: 0, lost: 0, turns: 0, hp: 0 }); if (n.kind === 'boss' && b.over.win) ends.push(r.fights + 1, b.p.hp); t.n++; t.turns += b.turn; t.hp += Math.max(0, b.p.hp); if (!b.over.win) t.lost++;
      const loot = r.finish(b, n.kind); if (loot && !r.done) { r.hay += loot.hay; r.recruit(pick(loot.sheep)); r.addItem(loot.items[0]); eat(r); if (loot.relics.length) r.addRelic(loot.relics[0]); }
    } else if (n.kind === 'fire' && r.hp < r.maxHp * 0.65) r.rest();
    else if (n.kind === 'fire' || n.kind === 'feast') eat(r);
    else if (n.kind === 'gift') r.addRelic(r.relicOffers()[0]);
    else if (n.kind === 'shop') { if (r.canLeave && r.spend(LEAVE_COST)) r.drop(r.deck.reduce((a, x) => (val(x) < val(a) ? x : a))); const id = r.relicOffers(ODDS.shop)[0]; if (id && r.spend(PRICES.relic[RELICS[id].tier])) r.addRelic(id); }
  }
  r.unlock(); for (const id of r.opened) met[id] = (met[id] ?? 0) + 1; steps += r.fights;
  reach[r.done === 'win' ? 3 : r.region]++;
  for (const id of new Set(r.deck.map(c => c.id))) { const h = (held[id] ??= [0, 0]); h[0]++; if (r.done === 'win') h[1]++; }
  for (const id of r.relics) { const h = (owned[id] ??= [0, 0]); h[0]++; if (r.done === 'win') h[1]++; }
}
const pct = (a: number, b: number) => (a / Math.max(1, b) * 100).toFixed(0).padStart(3) + '%';
console.log('조건을 채운 판', Object.entries(met).map(([id, n]) => `${CARDS[id].name} ${(n / N * 100).toFixed(0)}%`).join(', '), ' 전투', (steps / N).toFixed(1), ' 차례마다 남긴 간식', (saved / bells).toFixed(1));
const fights = ends.filter((_, i) => i % 2 === 0), left = ends.filter((_, i) => i % 2).sort((a, b) => a - b), under = (k: number) => pct(left.filter(h => h <= k).length, left.length);
console.log(`완주한 판의 전투 ${Math.min(...fights)}~${Math.max(...fights)}번  보스 뒤 남은 체력 가운데값 ${left[left.length >> 1]}, 3 이하 ${under(3)}, 6 이하 ${under(6)}, 10 이하 ${under(10)}`);
console.log(`보스 앞 유물 평균 ${(bags.reduce((a, b) => a + b, 0) / bags.length).toFixed(1)}개, ${Math.min(...bags)}~${Math.max(...bags)}개`);
console.log(`${N}판  완주 ${(reach[3] / N * 100).toFixed(1)}%  끝난 지역 ${reach.join('/')}(마지막은 완주)`);
for (const k of Object.keys(tally).sort()) { const t = tally[k]; console.log(`${k.padEnd(20)} ${String(t.n).padStart(4)}번  진 비율 ${pct(t.lost, t.n)}  ${(t.turns / t.n).toFixed(1)}차례  남은 체력 ${(t.hp / t.n).toFixed(1)}`); }
if (process.argv[3] === 'cards') for (const [id, [n, w]] of Object.entries(held).sort((a, b) => b[1][1] / b[1][0] - a[1][1] / a[1][0])) console.log(pct(w, n), String(n).padStart(5), CARDS[id].name);
if (process.argv[3] === 'relics') for (const [id, [n, w]] of Object.entries(owned).sort((a, b) => b[1][1] / b[1][0] - a[1][1] / a[1][0])) console.log(pct(w, n), String(n).padStart(5), RELICS[id as keyof typeof RELICS].name);
