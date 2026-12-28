// 새 양 열기: 배달하다가 조건을 채우면 그 양이 길에서 나오기 시작한다. 조건은 여기서만 고친다.
import type { Battle } from './battle';
import type { Card } from './types';

/** 한 배달 동안 세는 것들 */
export interface Tally { yams: number; upset: number; meals: number; lambs: number; blow: number; low: number }
export const blank = (): Tally => ({ yams: 0, upset: 0, meals: 0, lambs: 0, blow: 0, low: 99 });
export interface Unlock { id: string; text: string; ok: (t: Tally) => boolean }
export const UNLOCKS: readonly Unlock[] = [
  { id: 'yam', text: '한 배달에서 매운맛을 네 번 먹이기', ok: t => t.yams >= 4 },
  { id: 'nanny', text: '판에 아기 양 네 마리를 함께 세우고 종 치기', ok: t => t.lambs >= 4 },
  { id: 'bomber', text: '돌격 한 번에 리더 체력을 15 넘게 깎기', ok: t => t.blow > 15 },
  { id: 'black', text: '욕심내서 더 먹이다가 배탈 난 양 놓치기', ok: t => t.upset >= 1 },
  { id: 'longleg', text: '체력 5 이하로 간신히 이기기', ok: t => t.low <= 5 },
  { id: 'giant', text: '한 마리를 다섯 번 먹이기', ok: t => t.meals >= 5 },
];
export const isLocked = (id: string, open: ReadonlySet<string>): boolean => !open.has(id) && UNLOCKS.some(u => u.id === id);
export const everything = (): Set<string> => new Set(UNLOCKS.map(u => u.id));
/** 전투가 끝났을 때 */
export function noteBattle(t: Tally, b: Battle): void { t.lambs = Math.max(t.lambs, b.feat.lambs); t.blow = Math.max(t.blow, b.feat.blow); if (b.over?.win) t.low = Math.min(t.low, Math.max(1, b.p.hp)); }
export function noteMeal(t: Tally, c: Card, yam: boolean): void { if (yam) t.yams++; t.meals = Math.max(t.meals, c.fed[0] + c.fed[1] + c.fed[2]); }
