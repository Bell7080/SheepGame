// 하수인을 보여 주는 네 가지 모습. unitEl은 판 위의 낙서, handEl은 손에 든 원화, cardEl은 영입과 양 떼 보기의 원화+낙서, peekEl은 크게 보기.
import { CARDS, MEALS, SIGILS, SNACKS, TIERS, priceOf, tierOf, total, type SnackId } from '../sim/cards';
import type { Card, Price, Tier, Unit } from '../sim/types';
import { icon } from '../art/icons';
import { artwork, fatness, plump, shadow } from '../art/portraits';
import { bit, flames } from '../art/aura';
import { el, rich, tip } from './dom';

const badges = (c: Card | Unit, power = c.power): HTMLElement[] => { const d = CARDS[c.id], p = el('div', 'c-pow', String(power)), h = el('div', 'c-hp', String(Math.max(0, c.hp))); p.classList.toggle('up', power > d.power); h.classList.toggle('up', c.hp > d.hp); for (const n of [p, h]) n.classList.toggle('two', n.textContent!.length > 1); return [p, h]; };
const marks = (c: Card | Unit): HTMLElement => { const e = el('div', 'c-sig', c.sigils.map(s => `<i>${icon(s)}</i>`).join('')); e.classList.toggle('many', c.sigils.length > 2); return e; };
const chip = (kind: string, id: 'snack' | `snack${SnackId}`, n: number): string => `<i data-snack="${kind}">${icon(id)}<b>${n}</b></i>`;
/** 부르는 데 드는 간식. data-snack은 전투에서 모자란 간식을 표시할 때 찾는다 */
export const priceTag = (p: Price): string => p.snacks.map((n, i) => (n ? chip(String(i), `snack${i as SnackId}`, n) : '')).join('') + (p.any ? chip('any', 'snack', p.any) : '');
const priceText = (p: Price): string => p.snacks.map((n, i) => (n ? `${SNACKS[i]} ${n}` : '')).filter(Boolean).join(', ') || `아무 간식 ${p.any}`;
const cost = (c: Card): HTMLElement => el('div', 'c-cost', priceTag(priceOf(c)));

/** 이름표. 넉 자부터는 칼과 심장에 가리지 않게 글자를 줄인다 */
const tag = (name: string): HTMLElement => el('div', name.length > 3 ? 'c-name long' : 'c-name', name);
/** 등급 딱지 */
export const tierTag = (t: Tier): string => `<u class="tier t${t}">${TIERS[t]}</u>`;
/** 소모 아이템의 등급 딱지. 유물과 헷갈리지 않게 '소모'를 붙인다(응태) */
export const itemTag = (t: Tier): string => `<u class="tier t${t}">소모 · ${TIERS[t]}</u>`;
/** 유물의 등급 딱지 */
export const relicTag = (t: Tier): string => `<u class="tier t${t}">유물 · ${TIERS[t]}</u>`;

/** 먹인 특식 색의 불꽃 고리. 많이 먹을수록 고리가 커지고 낙서가 많이 떠오른다 */
function aura(e: HTMLElement, c: Card | Unit): void {
  const n = total(c.fed); if (!n) return;
  const a = el('div', 'aura'), ate = c.fed.flatMap((k, i) => (k ? [i] : [])), m = Math.min(5, n);
  a.innerHTML = flames(ate[0], ate[1]);
  a.style.setProperty('--n', String(m)); a.style.setProperty('--fat', String(fatness(c.fed)));
  for (let i = 0; i <= m; i++) { const k = ate[i % ate.length], s = el('i', '', bit(k)); s.style.setProperty('--i', String(i)); a.append(s); } e.append(a);
}
const fedText = (c: Card | Unit): string => { const n = total(c.fed); return n ? `먹인 특식 ${n}번: ${c.fed.flatMap((k, i) => (k ? [`${MEALS[i]} ${k}`] : [])).join(', ')}` : ''; };

/** 영입, 모닥불, 양 떼 보기에 서는 양. 원화 앞에 판 위 모습이 작게 선다. */
export function cardEl(c: Card): HTMLElement {
  const d = CARDS[c.id], e = el('div', `card k-${d.kind} t${tierOf(c.id)}`); e.dataset.uid = String(c.uid); e.dataset.id = c.id;
  aura(e, c); const mini = plump(c.id, c.fed); mini.classList.add('mini');
  e.append(artwork(c.id), mini, tag(d.name), marks(c), ...badges(c), cost(c)); if (d.kind === 'sheep') e.insertAdjacentHTML('beforeend', tierTag(tierOf(c.id))); return e;
}
export function handEl(c: Card): HTMLElement {
  const e = el('div', `hcard t${tierOf(c.id)}`); aura(e, c); e.dataset.uid = String(c.uid); e.dataset.id = c.id;
  e.append(artwork(c.id), tag(CARDS[c.id].name), ...badges(c), cost(c)); return e;
}
export function unitEl(u: Unit, power: number): HTMLElement {
  const e = el('div', 'unit s-' + u.side); e.dataset.uid = String(u.uid); e.dataset.id = u.id;
  aura(e, u); e.append(el('div', 'u-wall'), shadow(u.id, fatness(u.fed) * (u.n > 1 ? 1.15 : 1)));
  // 합친 양은 뒤에 한 마리씩 더 겹쳐 서고 덩치도 커진다
  if (u.n > 1) { e.classList.add('pack'); e.style.setProperty('--big', String(Math.min(1.3, 1 + (u.n - 1) * 0.1))); for (let i = Math.min(3, u.n) - 1; i > 0; i--) { const m = plump(u.id, u.fed); m.classList.add('mate', 'm' + i); e.append(m); } e.append(el('div', 'u-n', '×' + u.n)); }
  e.append(plump(u.id, u.fed), el('div', 'u-wool'), marks(u), ...badges(u, power)); refreshUnit(e, u, power); return e;
}
export function refreshUnit(e: HTMLElement, u: Unit, power: number): void {
  e.className = e.className.replace(/s-[pe]/, 's-' + u.side); const [p, h] = badges(u, power); if (u.hp < u.maxHp) { h.classList.remove('up'); h.classList.add('down'); }
  e.querySelector('.c-pow')!.replaceWith(p); e.querySelector('.c-hp')!.replaceWith(h); e.querySelector('.c-sig')!.replaceWith(marks(u));
  e.classList.toggle('wall', u.sigils.includes('watch')); e.classList.toggle('shielded', u.shield);
}
/** 크게 보기 카드의 너비. 특기가 있든 없든 모두 같은 크기다(styles/20-card.css의 .peek) */
export const PEEK_W = 226;
/** 글이 길면 카드를 늘리지 않고 글자를 줄여 맞춘다. 화면에 붙인 뒤 부른다 */
export function fitPeek(e: HTMLElement): void { const t = e.querySelector<HTMLElement>('.peek-text')!; for (let z = 1; z > 0.6 && t.scrollHeight > t.clientHeight + 1; z -= 0.04) t.style.setProperty('--z', z.toFixed(2)); }
/** 크게 보기: 등급 색 그림 칸 위로 튀어나온 원화, 판 위의 실물, 양털 이름표, 특기. 자리가 남는 양만 한마디를 한다 */
export function peekEl(c: Card | Unit, power = c.power): HTMLElement {
  const d = CARDS[c.id], e = el('div', `peek k-${d.kind} t${tierOf(c.id)}`), pic = el('div', 'peek-pic'); pic.append(artwork(c.id));
  if (d.kind === 'sheep') { const m = plump(c.id, c.fed); m.classList.add('mini'); pic.append(m); pic.insertAdjacentHTML('beforeend', tierTag(tierOf(c.id))); }
  pic.append(...badges(c, power)); if (!('side' in c)) pic.append(cost(c));
  const title = d.name + ('n' in c && c.n > 1 ? ` ×${c.n}` : ''), name = el('div', 'c-name', title); name.classList.toggle('long', title.length > 6); e.append(pic, name);
  const text = el('div', 'peek-text'); e.append(text);
  if (c.sigils.length) text.append(el('ul', '', c.sigils.map(s => `<li>${icon(s)}<span><b>${SIGILS[s].name}</b> ${rich(SIGILS[s].text)}</span></li>`).join('')));
  if (total(c.fed)) text.append(el('div', 'fed', fedText(c))); if (d.quip && c.sigils.length < 2 && !total(c.fed)) text.append(el('p', '', `“${d.quip}”`)); return e;
}
/** 설명 문장. 화면 아래 설명칸에 쓴다. */
export function describe(c: Card | Unit): string {
  const d = CARDS[c.id];
  return tip(d.name, c.sigils.map(s => `${icon(s)}<b>${SIGILS[s].name}</b> ${SIGILS[s].text}`).join('</p><p>'), d.kind === 'sheep' ? tierTag(tierOf(c.id)) : '');
}
