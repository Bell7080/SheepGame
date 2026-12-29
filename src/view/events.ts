// 전투가 아닌 칸들. 각 함수는 볼일이 끝나면 돌아온다. 무대 그림은 scenes.ts, 대사는 lines.ts.
import { FIRE_REST, LEAVE_COST, MAX_ITEMS, MIN_DECK, PRICES, type Run } from '../sim/run';
import { CARDS, FEED, ITEMS, MEALS, RELICS, TIERS, tierOf, type SnackId } from '../sim/cards';
import type { Card, ItemId, NodeKind, RelicId } from '../sim/types';
import type { Sound } from '../audio/sound';
import { icon } from '../art/icons';
import { air, piece, stand } from '../art/portraits';
import { anim, button, clock, el, wait, tip, rich } from './dom';
import { cardEl, describe, itemTag, relicTag } from './card';
import { LEAVE, eventLine, pick, SENDOFF } from './lines';
import { burst, diorama } from './scenes';
import { herd, type Stage } from './stage';

export type Option = { html: string; tip?: string; off?: boolean };
/** 들판에 선 양들 중 하나 고르기. note는 팻말 밑에 붙는 한 줄. 건너뛰면 null */
export function pickCard(st: Stage, box: HTMLElement, cards: readonly Card[], skip = '', note?: (c: Card) => string): Promise<Card | null> {
  return new Promise(done => {
    const g = cards.length > 4 ? herd(cards.length, Math.min(960, box.clientWidth || 960), 366) : el('div', 'row deal');
    cards.forEach((c, i) => {
      const e = st.explain(cardEl(c), c); e.classList.add('choice'); e.style.setProperty('--i', String(i)); e.tabIndex = 0; e.setAttribute('role', 'button');
      e.addEventListener('click', () => done(c)); e.addEventListener('keydown', k => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); done(c); } });
      if (note) e.append(el('span', 'note', note(c))); g.append(e);
    });
    box.replaceChildren(g); if (skip) box.append(button(skip, 'small', () => done(null)));
  });
}
export function options(list: Option[], cls: string, done: (i: number) => void): HTMLElement {
  const r = el('div', cls); list.forEach((o, i) => { const b = button(o.html, 'big', () => done(i)); b.disabled = !!o.off; b.style.setProperty('--i', String(i)); if (o.tip) b.dataset.tip = o.tip; r.append(b); }); return r;
}
const pickOne = (box: HTMLElement, list: Option[], cls = 'row deal'): Promise<number> => new Promise(done => box.replaceChildren(options(list, cls, done)));
/** 땅에 놓인 물건: 테두리 없는 아이콘과 팻말. 아이콘을 두른 빛의 색이 등급이다 */
const disc = (id: ItemId | RelicId, t: number): string => `<i class="disc sticker t${t}" style="--drop:${air(id)}">${icon(id)}</i>`;
export const itemFace = (id: ItemId, extra = ''): Option => ({ html: `${disc(id, ITEMS[id].tier)}<span class="sign">${itemTag(ITEMS[id].tier)}<b>${ITEMS[id].name}</b><small>${rich(ITEMS[id].text)}</small></span>${extra}` });
export const relicFace = (id: RelicId, extra = ''): Option => ({ html: `${disc(id, RELICS[id].tier)}<span class="sign">${relicTag(RELICS[id].tier)}<b>${RELICS[id].name}</b><small>${rich(RELICS[id].text)}</small></span>${extra}` });
async function showOff(st: Stage, box: HTMLElement, c: Card): Promise<void> { const r = el('div', 'row'), e = st.explain(cardEl(c), c); e.classList.add('glad'); r.append(e); box.replaceChildren(r); if (clock.speed) burst(r); await wait(1200); }

/** 네모난 단추 대신 글자와 수치만으로 고르는 자리. 올리면 커지고 밑줄이 그어진다 */
function treat(name: string, lines: string, on: () => void, off = false): HTMLButtonElement {
  const b = el('button', 'treat', `<b>${name}</b><span>${lines}</span>`); b.type = 'button'; b.disabled = off; b.addEventListener('click', on); return b;
}
/** 아이콘과 바뀌는 수치 한 줄 */
const change = (cls: 'pow' | 'hp', now: number, d: number): string => (d ? `<i class="stat ${cls}"><u></u>${now}<s></s><em class="${d < 0 ? 'less' : ''}">${now + d}</em></i>` : '');
/** 한 마리를 골라 특식을 먹인다. 전투에서 쓰는 간식과 헷갈리지 않게 수치만 보여 준다. greedy면 한 번 더 먹일 수 있지만 절반은 배탈이 나서 달아난다. 아무도 안 먹이면 false */
export async function feed(st: Stage, run: Run, box: HTMLElement, snd: Sound, greedy = true, skip = '그냥 지나간다'): Promise<boolean> {
  const c = await pickCard(st, box, run.deck, skip); if (!c) return false;
  for (let n = 0; n < (greedy ? 2 : 1); n++) {
    const i = await new Promise<number>(done => {
      const big = st.explain(cardEl(c), c), menu = el('div', 'treats'); big.classList.add('star');
      MEALS.forEach((name, k) => menu.append(treat(name, change('pow', c.power, FEED[k].power) + change('hp', c.hp, FEED[k].hp), () => done(k), !run.canFeed(c, k as SnackId))));
      box.replaceChildren(big, menu, button(n ? '그만 먹인다' : greedy ? '그냥 간다' : skip, 'pass', () => done(3)));
    });
    if (i === 3) return n > 0;
    snd.ui('munch');
    if (!run.feed(c, i as SnackId, n > 0)) {
      st.mood('shock'); st.say('꾸르륵… 배탈이 났다!'); const e = box.querySelector<HTMLElement>('.card')!; box.querySelectorAll('.treats,.pass').forEach(x => x.remove());
      await anim(e, [{ transform: 'none' }, { transform: 'translateY(-60px) rotate(-10deg)', offset: 0.25 }, { transform: 'translateX(-60px) rotate(8deg)', offset: 0.45 }, { transform: 'translateX(-760px) rotate(-14deg)' }], 900, { easing: 'ease-in', fill: 'forwards' });
      box.replaceChildren(); st.hud(run); st.mood('grin'); st.say('양이 배를 움켜쥐고 달아났다. 분실 신고할게요.'); await wait(1700); return true;
    }
    if (greedy) { st.mood('kind'); st.say(n ? '배짱이 두둑하네요. 배도 두둑하고.' : '냠냠. 옆으로 자랐네요.'); } await showOff(st, box, c);
    if (greedy && !n) { st.mood('grin'); st.say('더 먹일래요? 이번엔 반반이에요. 배탈 나면 달아나요.'); }
  }
  return true;
}

/** 퀵 보따리상. 보따리 위에 양 셋, 유물 셋, 소모 아이템 셋을 늘어놓는다. 산 자리는 빈다 */
async function shop(st: Stage, run: Run, box: HTMLElement, snd: Sound, talk: () => void): Promise<void> {
  const stock = run.wares(), tag = (n: number) => `${icon('hay')}${n}`; let out: () => void = () => {}, sent = false;
  interface Ware { e: HTMLButtonElement; cost: number; block: () => string; tip: string }
  const wares: Ware[] = [], left = new Promise<void>(done => { out = done; });
  const fresh = () => { for (const w of wares) { const why = w.e.classList.contains('gone') ? '' : w.block() || (run.hay < w.cost ? `짚이 ${w.cost - run.hay}개 모자란다.` : ''); w.e.classList.toggle('poor', !!why); w.e.dataset.tip = w.tip + (why ? `<em class="why">${why}</em>` : ''); } };
  const put = (row: HTMLElement, face: (HTMLElement | string)[], cost: number, tip: string, buy: () => string | void | Promise<string | void>, block = () => '') => {
    const e = el('button', 'ware'); e.type = 'button'; e.append(...face.map(f => (typeof f === 'string' ? el('b', '', f) : f)), el('em', '', tag(cost))); const w: Ware = { e, cost, tip, block }; wares.push(w); row.append(e); e.style.setProperty('--i', String(wares.length));
    e.addEventListener('click', () => void (async () => {
      if (e.classList.contains('gone')) return; if (e.classList.contains('poor')) { void anim(e, [{ translate: '0' }, { translate: '-7px 0' }, { translate: '7px 0' }, { translate: '0' }], 220); return; }
      const said = await buy(); if (said === undefined) return; run.spend(cost); snd.ui('coin'); e.classList.add('gone'); st.hud(run); st.say(said || '좋은 물건이에요. 환불은 안 돼요.'); st.hint(''); fresh();
    })());
  };
  const flock = el('div', 'wares sheep', '<span class="kind">양</span>'), relics = el('div', 'wares', '<span class="kind">유물</span>'), items = el('div', 'wares', '<span class="kind">소모 아이템</span>'), art = (cls: string, id: ItemId | RelicId) => el('i', `disc sticker ${cls}`, icon(id));
  for (const c of stock.sheep) { const card = cardEl(c); put(flock, [card], PRICES.sheep[tierOf(c.id)], describe(c), () => { run.recruit(c); snd.ui('baa'); return tierOf(c.id) ? '귀한 양이에요. 흔들리지 않게 모셔 가요.' : '튼튼한 양이에요. 많이 먹어요.'; }); }
  for (const id of stock.relics) put(relics, [art(`t${RELICS[id].tier}`, id), RELICS[id].name], PRICES.relic[RELICS[id].tier], tip(RELICS[id].name, RELICS[id].text, relicTag(RELICS[id].tier)), () => run.addRelic(id));
  for (const id of stock.items) put(items, [art(`t${ITEMS[id].tier}`, id), ITEMS[id].name], PRICES.item[ITEMS[id].tier], tip(ITEMS[id].name, ITEMS[id].text, itemTag(ITEMS[id].tier)), () => { run.addItem(id); return ''; }, () => (run.items.length >= MAX_ITEMS ? '소모 아이템 칸이 가득 찼다.' : ''));
  const send = el('div', 'wares send'); put(send, [stand('dazed', piece('n_send', 150), 0.85), '양 먼저 보내기'], LEAVE_COST, tip('양 먼저 보내기', '한 마리를 양 떼에서 뺀다.'), async () => {
    const rug = [...box.children]; st.say('누구를 먼저 보낼까요?'); box.classList.add('sending'); const c = await pickCard(st, box, run.deck, '그만둔다'); box.classList.remove('sending'); box.replaceChildren(...rug); if (!c) { talk(); return undefined; }
    sent = true; run.drop(c); return `${CARDS[c.id].name}, 퀵으로 먼저 보냈어요. 도착하면 문자 갈 거예요.`;
  }, () => (sent || run.canLeave ? '' : `양이 ${MIN_DECK}마리뿐이라 보낼 수 없다.`));
  box.replaceChildren(flock, relics, items, send, button('길을 나선다', 'go', () => out())); fresh(); talk(); await left;
}

export async function playEvent(st: Stage, run: Run, kind: NodeKind, snd: Sound, start = false): Promise<void> {
  const s = await st.swap('event e-' + kind), box = el('div', 'box'); s.append(diorama(kind, run.region), box); st.hud(run); st.mood('calm');
  const talk = () => st.say(start ? SENDOFF : eventLine(kind)), leave = async () => { box.replaceChildren(); st.mood('bored'); st.say(pick(LEAVE)); await wait(900); };
  switch (kind) {
    case 'fire': {
      talk(); const way = await new Promise<number>(done => { const r = el('div', 'treats'), up = Math.min(FIRE_REST, run.maxHp - run.hp); r.append(treat('쉰다', up ? change('hp', run.hp, up) : '<small>체력이 가득하다</small>', () => done(0)), treat('양을 먹인다', '<small>힘이나 체력을 키운다</small>', () => done(1))); box.replaceChildren(r); });
      if (!way) { run.rest(); snd.ui('up'); st.hud(run); st.mood('kind'); st.say('눈 좀 붙여요. 고객님껜 비밀로 할게요.'); box.replaceChildren(); await wait(1700); break; }
      if (!(await feed(st, run, box, snd))) await leave(); break;
    }
    case 'feast': talk(); if (!(await feed(st, run, box, snd))) await leave(); break;
    case 'shop': await shop(st, run, box, snd, talk); break;
    case 'gift': {
      const g = run.relicOffers(); if (!g.length) { st.say('유물은 다 모았네요. 근데 이 안에 양이 숨어 있었어요.'); const c = await pickCard(st, box, run.offers().slice(0, 1), '그냥 지나간다'); if (!c) { await leave(); break; } run.recruit(c); snd.ui('baa'); st.hud(run); await showOff(st, box, c); break; }
      talk(); const i = await pickOne(box, g.map(id => relicFace(id))); const drew = run.addRelic(g[i]); snd.ui('coin'); st.hud(run); st.mood('kind'); st.say(`${RELICS[g[i]].name}. ${drew.replace(/\[(\d)\]/g, '$1') || '배달 끝날 때까지 갖고 다녀요.'}`);
      box.querySelectorAll('.big').forEach((b, n) => b.classList.add(n === i ? 'glad' : 'fade')); await wait(1200); break;
    }
  }
}
