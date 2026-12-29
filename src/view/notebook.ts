// 지금까지 열린 양. 브라우저에 저장된다. 보여 주는 것은 dex.ts.
import { CARDS } from '../sim/cards';
import type { Run } from '../sim/run';
import { UNLOCKS } from '../sim/unlock';
import { portrait } from '../art/portraits';
import { el } from './dom';
import type { Stage } from './stage';

const KEY = 'sheep-night.open';
export const loadOpen = (): Set<string> => { try { return new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]); } catch { return new Set(); } };
export const saveOpen = (s: ReadonlySet<string>): void => { try { localStorage.setItem(KEY, JSON.stringify([...s])); } catch { /* 저장이 막혀도 이번에 연 양은 창을 닫을 때까지 남는다 */ } };

/** 조건을 채웠으면 저장하고 위쪽에 알린다. 진행은 멈추지 않는다 */
export function announce(st: Stage, run: Run): void {
  const got = run.unlock(); if (!got.length) return; saveOpen(run.known);
  got.forEach((id, i) => { const t = el('div', 'toast'); t.append(portrait(id), el('span', '', `<small>새 양이 열렸다!</small><b>${CARDS[id].name}</b>`)); t.style.animationDelay = i * 3.2 + 's'; t.addEventListener('animationend', () => t.remove()); st.root.append(t); });
}
