// 간식 주사위. 음식마다 자기 색 주사위가 하나씩 있고, 눈은 1, 2, 3이 두 면씩이라 굴리면 적어도 하나는 받는다. 화면도 전투도 모른다.
import type { SnackId } from './cards';
import type { Rng } from './rng';
import type { RelicId } from './types';

/** 0 고구마, 1 감자, 2 옥수수, 3 무지개(가장 모자란 간식), 4 양(아기 양) */
export type DieId = SnackId | 3 | 4;
export const RAINBOW = 3, LAMB = 4;
export interface Die { id: DieId; faces: readonly number[] }
/** face는 위로 나온 면의 번호, value는 그 면의 눈 */
export interface Rolled extends Die { face: number; value: number }
export const FACES: readonly number[] = [1, 1, 2, 2, 3, 3];
/** 양 주사위는 여섯 면 중 두 면에만 양이 있다 */
export const LAMB_FACES: readonly number[] = [1, 0, 0, 1, 0, 0];
/** 한 가지 주사위의 모든 눈을 1씩 올리는 유물. 고구마, 감자, 옥수수 차례 */
export const SWEET: readonly RelicId[] = ['spoon', 'sticks', 'honey'];
/** 유물로 올릴 수 있는 가장 큰 눈 */
export const MAX_PIP = 6;
/** 음식 주사위마다 면 여섯 개에 더 그린 점. 색연필이 하나씩 늘린다 */
export type Extra = readonly (readonly number[])[];
export const PLAIN: Extra = [0, 1, 2].map(() => [0, 0, 0, 0, 0, 0]);

/** 지금 가진 유물로 굴리는 주사위들 */
export function diceOf(has: (r: RelicId) => boolean, extra: Extra = PLAIN): Die[] {
  const top = (list: number[]): number[] => { const m = Math.max(...list); return list.map(v => Math.min(MAX_PIP, v === m && has('clover') ? v + 1 : v)); };
  const out: Die[] = ([0, 1, 2] as const).map(id => ({ id, faces: top(FACES.map((f, i) => f + extra[id][i] + (has(SWEET[id]) ? 1 : 0))) }));
  if (has('rainbow')) out.push({ id: RAINBOW, faces: top([...FACES]) });
  if (has('woolly')) out.push({ id: LAMB, faces: LAMB_FACES });
  return out;
}
export const cast = (d: Die, rng: Rng): Rolled => { const face = rng.int(6); return { ...d, face, value: d.faces[face] }; };
/** 함께 굴린 눈의 짝: 셋 이상 같으면 트리플, 둘이 같으면 더블, 1·2·3처럼 이어지면 줄줄이. 양 주사위는 세지 않는다 */
export interface Combo { triple: boolean; double: boolean; run: boolean }
export function combo(list: readonly Rolled[]): Combo {
  const v = list.filter(d => d.id !== LAMB).map(d => d.value), same = Math.max(...[1, 2, 3, 4, 5, 6].map(n => v.filter(x => x === n).length));
  return { triple: same >= 3, double: same === 2, run: v.some(n => v.includes(n + 1) && v.includes(n + 2)) };
}
