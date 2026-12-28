// 양의 값어치를 잰다: npx esbuild로 묶어 `node dist/value.mjs 60` 처럼 돌린다. 시작 양 떼에서 아기 양 셋을 빼고 그 자리에 재고 싶은 양 셋을 넣어 같은 판들을 싸우게 한다.
import { CARDS, RECRUITS, STARTER, makeCard, total } from '../src/sim/cards';
import { Battle, think } from '../src/sim/battle';
import { LEADERS } from '../src/sim/leaders';
import { Rng } from '../src/sim/rng';
const N = Number(process.argv[2] ?? 40), only = process.argv[3]?.split(','), HP = 34, base = [...STARTER.slice(3)];
function test(id: string) {
  let win = 0, left = 0, turns = 0, played = 0, seen = 0, wait = 0, spare = 0, full = 0, plays = 0, hand = 0;
  for (let i = 0; i < N; i++) for (const foe of ['rookie', 'crow', 'weasel', 'cat', 'king']) {
    const b = new Battle([...base, id, id, id].map(makeCard), LEADERS[foe], new Rng(i * 7919 + 13), false, 20, HP), since = new Map<number, number>(); b.start();
    while (!b.over && b.turn < 30) {
      for (const c of b.p.hand) if (c.id === id && !since.has(c.uid)) { since.set(c.uid, b.turn); seen++; }
      const a = think(b);
      if (a) { if (a.k === 'play') { plays++; const c = b.p.hand.find(c => c.uid === a.card)!; if (c.id === id) { played++; wait += b.turn - since.get(c.uid)!; since.delete(c.uid); } } b.act(a); }
      else { spare += total(b.p.snacks); hand += b.p.hand.length; full += Number(total(b.p.snacks) >= 12); turns++; b.end(); }
    }
    if (b.over?.win) { win++; left += b.p.hp; }
  }
  const k = N * 5; return { id, win: win / k * 100, left: left / k, turns: turns / k, use: played / Math.max(1, seen) * 100, wait: wait / Math.max(1, played), spare: spare / turns, hand: hand / turns, plays: plays / turns, full: full / turns * 100 };
}
for (const id of only ?? ['lamb', ...RECRUITS.map(c => c.id)]) { const r = test(id), c = CARDS[id]; console.log(`${c.name}\t${(c.snacks ?? [`아무거나${c.any ?? 1}`]).join('')}\t${c.power}/${c.hp} ${c.sigils ?? ''}\t이김 ${r.win.toFixed(0)}%\t남은체력 ${r.left.toFixed(1)}\t${r.turns.toFixed(1)}차례\t냄 ${r.use.toFixed(0)}%\t기다림 ${r.wait.toFixed(1)}\t남는 간식 ${r.spare.toFixed(1)}\t손 ${r.hand.toFixed(1)}\t차례당 ${r.plays.toFixed(2)}장`); }
