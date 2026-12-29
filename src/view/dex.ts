// 도감: 양, 들짐승, 특기, 강화, 유물, 소모 아이템. 왼쪽에서 누르면 오른쪽에 설명이 크게 나온다. 글과 수치는 모두 sim/cards.ts에서 온다.
import { CARDS, FEED, ITEMS, MEALS, RELICS, SIGILS, TARGET, makeCard, tierOf, type SnackId } from '../sim/cards';
import { LEADERS, REGIONS } from '../sim/leaders';
import type { ItemId, RelicId, SigilId, Snacks, Tier } from '../sim/types';
import { UNLOCKS, isLocked } from '../sim/unlock';
import { icon, rich, type IconId } from '../art/icons';
import { face, plump, portrait } from '../art/portraits';
import { itemTag, peekEl, relicTag, sigilLine, whenTag } from './card';
import { button, el } from './dom';
import type { Stage } from './stage';

interface Entry { name: string; tier: Tier; art: () => Element; page: () => HTMLElement; off?: boolean }
const all = Object.values(CARDS), used = (Object.keys(SIGILS) as SigilId[]).filter(s => all.some(c => c.sigils?.includes(s)));
const byTier = <T extends string>(o: Record<T, { tier: Tier }>): T[] => (Object.keys(o) as T[]).sort((a, b) => o[a].tier - o[b].tier);
const sticker = (id: IconId, t: Tier): HTMLElement => el('i', `disc sticker t${t}`, icon(id));

/** 하수인이 아닌 것의 설명. 크게 보기와 같은 종이에 그린다 */
function sheet(tier: Tier, art: Element, tag: string, name: string, text: string, more = ''): HTMLElement {
  const e = el('div', `peek t${tier}`), pic = el('div', 'peek-pic'), n = el('div', 'c-name', name); pic.append(art); pic.insertAdjacentHTML('beforeend', tag); n.classList.toggle('long', name.length > 6);
  e.append(pic, n, el('div', 'does', rich(text))); if (more) e.append(el('p', '', more)); return e;
}
/** 큰 그림을 작게 다시 그려 선이 깨지지 않게 한다 */
function small(c: HTMLCanvasElement): HTMLCanvasElement { const s = el('canvas'), g = s.getContext('2d')!; s.width = 160; s.height = Math.round(160 * c.height / c.width); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, s.width, s.height); return s; }
/** 작은 그림들을 이름과 함께 늘어놓는다 */
const row = (title: string, list: { art: HTMLCanvasElement; name: string }[]): HTMLElement => { const r = el('div', 'dex-row', `<b>${title}</b>`), g = el('div'); for (const x of list) { const i = el('i', '', `<small>${x.name}</small>`); i.prepend(small(x.art)); g.append(i); } r.append(g); return r; };
/** 이 하수인을 부르거나 손에 드는 첫 지역의 리더 */
const bosses = (id: string): string[] => { const r = REGIONS[0]; return ['rookie', ...r.foes.main, ...r.foes.guest, ...r.elites, r.boss].filter(l => { const x = LEADERS[l], ps = [x, ...(x.later ?? [])]; return x.deck.includes(id) || ps.some(p => p.open?.includes(id) || p.heavy === id && (r.elites.includes(l) || l === r.boss) || p.plan?.some(w => w.units?.includes(id))) || !!x.rage?.some(w => w.units?.includes(id)); }); };

function unit(id: string, known: ReadonlySet<string>): Entry {
  const d = CARDS[id], off = isLocked(id, known), tier = tierOf(id);
  return { name: off ? '???' : d.name, tier, off, art: () => portrait(id), page: () => {
    if (off) { return sheet(tier, sticker('mystery', tier), '', '???', '아직 못 만난 양', UNLOCKS.find(u => u.id === id)!.text); }
    const e = peekEl(makeCard(id), undefined, true); if (d.kind === 'beast') { e.querySelector('.c-cost')?.remove(); const by = bosses(id); e.append(by.length > 9 ? el('div', 'dex-row', '<b>거의 모든 리더가 데리고 나온다</b>') : row('데리고 나오는 리더', by.map(l => ({ art: face(l), name: LEADERS[l].name })))); } return e;
  } };
}
const sigil = (s: SigilId): Entry => ({ name: SIGILS[s].name, tier: 0, art: () => sticker(s, 0), page: () => {
  const e = sheet(0, sticker(s, 0), '', SIGILS[s].name, SIGILS[s].text, SIGILS[s].more); e.querySelector('.does')!.insertAdjacentHTML('afterbegin', whenTag(s) + '<br>');
  e.append(row('가진 하수인', all.filter(c => c.sigils?.includes(s)).map(c => ({ art: portrait(c.id), name: c.name })))); return e;
} });
const amount = (k: SnackId): string => (['pow', 'hp'] as const).map(x => { const n = x === 'pow' ? FEED[k].power : FEED[k].hp; return n ? `{${x}${n > 0 ? '+' : ''}${n}}` : ''; }).filter(Boolean).join(' ');
const meal = (k: SnackId): Entry => ({ name: MEALS[k], tier: 0, art: () => sticker((['pow', 'hp', 'fire'] as const)[k], 0), page: () => {
  const fed: Snacks = [0, 0, 0]; fed[k] = 3; const e = sheet(0, plump('dazed', fed), '', MEALS[k], amount(k), ['배달이 끝날 때까지 이어진다. 먹일수록 몸이 커진다.', '배달이 끝날 때까지 이어진다. 먹일수록 몸이 커진다.', '배달이 끝날 때까지 이어진다. 체력이 1이면 못 먹는다.'][k]); return e;
} });
const extra = (name: string, id: IconId, text: string, more: string): Entry => ({ name, tier: 0, art: () => sticker(id, 0), page: () => sheet(0, sticker(id, 0), '', name, text, more) });
const use = (id: ItemId): string => `<u class="when ${TARGET[id] === 'foe' ? 'w-rush' : TARGET[id] ? 'w-enter' : 'w-turn'}">${TARGET[id] === 'foe' ? '적 하나 고르기' : TARGET[id] ? '내 양 하나 고르기' : '바로 쓰기'}</u><br>`;

const TABS: { name: string; list: (known: ReadonlySet<string>) => Entry[] }[] = [
  { name: '양', list: k => all.filter(c => c.kind !== 'beast').sort((a, b) => (a.kind === 'thing' ? 9 : a.tier ?? 0) - (b.kind === 'thing' ? 9 : b.tier ?? 0)).map(c => unit(c.id, k)) },
  { name: '들짐승', list: k => all.filter(c => c.kind === 'beast').map(c => unit(c.id, k)) },
  { name: '특기', list: () => used.map(sigil) },
  { name: '강화', list: () => [...([0, 1, 2] as const).map(meal),
    extra('한 번 더 먹이기', 'feast', '한 끼 더 먹인다. 절반은 배탈이 나서 달아난다.', '모닥불과 버려진 도시락에서만 할 수 있다.'),
    extra('합치기', 'recruit', '같은 양 둘을 포갠다. {pow}은 더하고 {hp}은 큰 쪽만 남는다.', '전투가 끝나면 다시 나뉜다. 적도 합친다.')] },
  { name: '유물', list: () => byTier(RELICS).map((id: RelicId) => { const r = RELICS[id]; return { name: r.name, tier: r.tier, art: () => sticker(id, r.tier), page: () => sheet(r.tier, sticker(id, r.tier), relicTag(r.tier), r.name, r.text, r.more) }; }) },
  { name: '소모 아이템', list: () => byTier(ITEMS).map((id: ItemId) => { const r = ITEMS[id]; return { name: r.name, tier: r.tier, art: () => sticker(id, r.tier), page: () => { const e = sheet(r.tier, sticker(id, r.tier), itemTag(r.tier), r.name, r.text, r.more); e.querySelector('.does')!.insertAdjacentHTML('afterbegin', use(id)); return e; } }; }) },
];

export function dex(st: Stage, known: ReadonlySet<string>): void {
  const o = el('div', 'overlay dex'), tabs = el('div', 'dex-tabs'), grid = el('div', 'dex-grid'), side = el('div', 'dex-side'), close = () => { o.remove(); removeEventListener('keydown', key); }, key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
  const mark = (box: HTMLElement, i: number) => [...box.children].forEach((b, n) => { b.classList.toggle('on', n === i); b.setAttribute('aria-pressed', String(n === i)); });
  const open = (t: number): void => {
    mark(tabs, t); const list = TABS[t].list(known), show = (i: number) => { mark(grid, i); const p = list[i].page(); side.replaceChildren(p); for (let z = 1.2; p.offsetHeight * z > 610 && z > 0.9; z -= 0.04) p.style.setProperty('zoom', z.toFixed(2)); };
    grid.replaceChildren(...list.map((x, i) => { const b = el('button', `dex-tile t${x.tier}${x.off ? ' off' : ''}`); b.type = 'button'; b.append(x.art(), el('b', '', x.name)); b.addEventListener('click', () => show(i)); return b; })); grid.scrollTop = 0; show(0);
  };
  TABS.forEach((t, i) => { const b = el('button', 'dex-tab', t.name); b.type = 'button'; b.addEventListener('click', () => open(i)); tabs.append(b); });
  o.append(tabs, grid, side, button('덮는다', 'small', close)); addEventListener('keydown', key); open(0); st.root.append(o);
}
