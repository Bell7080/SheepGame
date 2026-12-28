// 양 수첩: 새 양을 여는 조건과 지금까지 열린 양. 열린 양은 브라우저에 저장된다.
import { CARDS } from '../sim/cards';
import type { Run } from '../sim/run';
import { UNLOCKS } from '../sim/unlock';
import { portrait } from '../art/portraits';
import { button, el } from './dom';
import type { Stage } from './stage';

const KEY = 'sheep-night.open';
export const loadOpen = (): Set<string> => { try { return new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]); } catch { return new Set(); } };
export const saveOpen = (s: ReadonlySet<string>): void => { try { localStorage.setItem(KEY, JSON.stringify([...s])); } catch { /* 저장이 막혀도 이번에 연 양은 창을 닫을 때까지 남는다 */ } };
export const openCount = (s: ReadonlySet<string>): string => `${UNLOCKS.filter(u => s.has(u.id)).length}/${UNLOCKS.length}`;

export function notebook(st: Stage, known: ReadonlySet<string>): void {
  const o = el('div', 'overlay notebook', '<h2>양 수첩</h2>'), g = el('div', 'pages');
  for (const u of UNLOCKS) { const on = known.has(u.id), e = el('div', on ? 'page on' : 'page'); e.append(portrait(u.id), el('b', '', on ? CARDS[u.id].name : '???'), el('span', '', on ? CARDS[u.id].quip ?? '' : u.text)); g.append(e); }
  o.append(g, el('p', 'aside', '조건을 채우면 그 양이 길에서 나오기 시작한다.'), button('덮는다', '', () => o.remove())); st.root.append(o);
}
/** 조건을 채웠으면 저장하고 위쪽에 알린다. 진행은 멈추지 않는다 */
export function announce(st: Stage, run: Run): void {
  const got = run.unlock(); if (!got.length) return; saveOpen(run.known);
  got.forEach((id, i) => { const t = el('div', 'toast'); t.append(portrait(id), el('span', '', `<small>새 양이 열렸다!</small><b>${CARDS[id].name}</b>`)); t.style.animationDelay = i * 3.2 + 's'; t.addEventListener('animationend', () => t.remove()); st.root.append(t); });
}
