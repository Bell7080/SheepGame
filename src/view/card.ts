// 하수인을 보여 주는 네 가지 모습. unitEl은 판 위의 낙서, handEl은 손에 든 원화, cardEl은 영입과 양 떼 보기의 원화+낙서, peekEl은 크게 보기.
import { CARDS, MEALS, SIGILS, SNACKS, TIERS, WHEN, priceOf, tierOf, total, type SnackId } from '../sim/cards';
import type { Card, Price, SigilId, Tier, Unit } from '../sim/types';
import { icon, rich } from '../art/icons';
import { MEAL_COLOR, artwork, fatness, plump } from '../art/portraits';
import { bit, flames } from '../art/aura';
import { el, tip } from './dom';

const badges = (c: Card | Unit, power = c.power): HTMLElement[] => { const d = CARDS[c.id], p = el('div', 'c-pow', String(power)), h = el('div', 'c-hp', String(Math.max(0, c.hp))); p.classList.toggle('up', power > d.power); h.classList.toggle('up', c.hp > d.hp); return [p, h]; };
const marks = (c: Card | Unit): HTMLElement => { const e = el('div', 'c-sig', c.sigils.map(s => `<i>${icon(s)}</i>`).join('')); e.classList.toggle('many', c.sigils.length > 2); return e; };
const chip = (kind: string, id: 'snack' | `snack${SnackId}`, n: number): string => `<i data-snack="${kind}">${icon(id)}<b>${n}</b></i>`;
/** 부르는 데 드는 간식. data-snack은 전투에서 모자란 간식을 표시할 때 찾는다 */
export const priceTag = (p: Price): string => p.snacks.map((n, i) => (n ? chip(String(i), `snack${i as SnackId}`, n) : '')).join('') + (p.any ? chip('any', 'snack', p.any) : '');
const priceText = (p: Price): string => p.snacks.map((n, i) => (n ? `${SNACKS[i]} ${n}` : '')).filter(Boolean).join(', ') || `아무 간식 ${p.any}`;
const cost = (c: Card): HTMLElement => el('div', 'c-cost', priceTag(priceOf(c)));

/** 등급 딱지 */
export const tierTag = (t: Tier): string => `<u class="tier t${t}">${TIERS[t]}</u>`;
/** 소모 아이템의 등급 딱지. 유물과 헷갈리지 않게 '소모'를 붙인다(응태) */
export const itemTag = (t: Tier): string => `<u class="tier t${t}">소모 · ${TIERS[t]}</u>`;
/** 유물의 등급 딱지 */
export const relicTag = (t: Tier): string => `<u class="tier t${t}">유물 · ${TIERS[t]}</u>`;

/** 특기 한 줄: 이름, 힘을 내는 때, 하는 일 */
export const whenTag = (s: SigilId): string => `<u class="when w-${SIGILS[s].when}">${WHEN[SIGILS[s].when]}</u>`;
export const sigilLine = (s: SigilId): string => `<li>${icon(s)}<span><b>${SIGILS[s].name}</b>${whenTag(s)}<em>${rich(SIGILS[s].text)}</em></span></li>`;

/** 불꽃은 특식 색을 파스텔로 옅게 해서 양이 묻히지 않게 한다 */
const AURA_COLOR = ['#ffdc6e', '#ff9da6', '#ffae66'] as const;
/** 먹인 특식 색의 불꽃 낙서. 많이 먹을수록 혀가 길고 낙서가 많이 떠오른다 */
function aura(e: HTMLElement, c: Card | Unit): void {
  const n = total(c.fed); if (!n) return;
  const a = el('div', 'aura'), ate = c.fed.flatMap((k, i) => (k ? [i] : [])), m = Math.min(5, n);
  a.innerHTML = flames(m, AURA_COLOR[ate[0]], ate[1] === undefined ? '#fff6dc' : AURA_COLOR[ate[1]]);
  a.style.setProperty('--n', String(m)); a.style.setProperty('--fat', String(fatness(c.fed)));
  for (let i = 0; i <= m; i++) { const k = ate[i % ate.length], s = el('i', '', bit(k, MEAL_COLOR[k])); s.style.setProperty('--i', String(i)); a.append(s); } e.append(a);
}
const fedText = (c: Card | Unit): string => { const n = total(c.fed); return n ? `먹인 특식 ${n}번: ${c.fed.flatMap((k, i) => (k ? [`${MEALS[i]} ${k}`] : [])).join(', ')}` : ''; };

/** 영입, 모닥불, 양 떼 보기에 서는 양. 원화 앞에 판 위 모습이 작게 선다. */
export function cardEl(c: Card): HTMLElement {
  const d = CARDS[c.id], e = el('div', `card k-${d.kind} t${tierOf(c.id)}`); e.dataset.uid = String(c.uid); e.dataset.id = c.id;
  aura(e, c); const mini = plump(c.id, c.fed); mini.classList.add('mini');
  e.append(artwork(c.id), mini, el('div', 'c-name', d.name), marks(c), ...badges(c), cost(c)); if (d.kind === 'sheep') e.insertAdjacentHTML('beforeend', tierTag(tierOf(c.id))); return e;
}
export function handEl(c: Card): HTMLElement {
  const e = el('div', `hcard t${tierOf(c.id)}`); aura(e, c); e.dataset.uid = String(c.uid); e.dataset.id = c.id;
  e.append(artwork(c.id), el('div', 'c-name', CARDS[c.id].name), ...badges(c), cost(c)); return e;
}
export function unitEl(u: Unit, power: number): HTMLElement {
  const e = el('div', 'unit s-' + u.side); e.dataset.uid = String(u.uid); e.dataset.id = u.id;
  aura(e, u); e.append(el('div', 'u-wall'), el('div', 'u-shadow'));
  // 합친 양은 뒤에 한 마리씩 더 겹쳐 서고 덩치도 커진다
  if (u.n > 1) { e.classList.add('pack'); e.style.setProperty('--big', String(Math.min(1.3, 1 + (u.n - 1) * 0.1))); for (let i = Math.min(3, u.n) - 1; i > 0; i--) { const m = plump(u.id, u.fed); m.classList.add('mate', 'm' + i); e.append(m); } e.append(el('div', 'u-n', '×' + u.n)); }
  e.append(plump(u.id, u.fed), el('div', 'u-wool'), marks(u), ...badges(u, power)); refreshUnit(e, u, power); return e;
}
export function refreshUnit(e: HTMLElement, u: Unit, power: number): void {
  e.className = e.className.replace(/s-[pe]/, 's-' + u.side); const [p, h] = badges(u, power); if (u.hp < u.maxHp) { h.classList.remove('up'); h.classList.add('down'); }
  e.querySelector('.c-pow')!.replaceWith(p); e.querySelector('.c-hp')!.replaceWith(h); e.querySelector('.c-sig')!.replaceWith(marks(u));
  e.classList.toggle('wall', u.sigils.includes('watch')); e.classList.toggle('shielded', u.shield);
}
/** 크게 보기: 등급 색 그림 칸의 원화, 판 위의 실물, 양털 이름표, 특기, 한마디. 쓰임새 한 줄은 특기가 없을 때와 도감(full)에서만 보여 싸울 때 글이 길지 않게 한다 */
export function peekEl(c: Card | Unit, power = c.power, full = false): HTMLElement {
  const d = CARDS[c.id], e = el('div', `peek k-${d.kind} t${tierOf(c.id)}`), pic = el('div', 'peek-pic'); pic.append(artwork(c.id));
  if (d.kind === 'sheep') { const m = plump(c.id, c.fed); m.classList.add('mini'); pic.append(m); pic.insertAdjacentHTML('beforeend', tierTag(tierOf(c.id))); }
  pic.append(...badges(c, power)); if (!('side' in c)) pic.append(cost(c));
  const title = d.name + ('n' in c && c.n > 1 ? ` ×${c.n}` : ''), name = el('div', 'c-name', title); name.classList.toggle('long', title.length > 6); e.append(pic, name);
  if (d.note && (full || !c.sigils.length)) e.append(el('div', 'note1', d.note));
  if (c.sigils.length) e.append(el('ul', '', c.sigils.map(sigilLine).join('')));
  if (total(c.fed)) e.append(el('div', 'fed', fedText(c))); if (d.quip) e.append(el('p', '', `“${d.quip}”`)); return e;
}
/** 설명 문장. 화면 아래 설명칸에 쓴다. */
export function describe(c: Card | Unit): string {
  const d = CARDS[c.id];
  return tip(d.name, c.sigils.map(s => `${icon(s)}<b>${SIGILS[s].name}</b>${whenTag(s)} ${SIGILS[s].text}`).join('</p><p>') || d.note, d.kind === 'sheep' ? tierTag(tierOf(c.id)) : '');
}
