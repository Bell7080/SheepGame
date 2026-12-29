// 튜토리얼 판. 손패, 주사위, 상대를 모두 정해 두어서 누가 해도 두 차례 만에 똑같이 끝난다. 짚, 체력, 양 떼에는 아무것도 남지 않는다.
import { Battle } from './battle';
import { makeCard } from './cards';
import { Rng } from './rng';
import type { ItemId, Leader } from './types';

/** 늘 고구마 2, 감자 2, 옥수수 1이 나오는 주사위 */
class Loaded extends Rng {
  private n = 0;
  constructor() { super(1); }
  next(): number { return ([2, 3, 1][this.n++ % 3] + 0.5) / 6; }
  rewind(): void { this.n = 0; }
}
const DUMMY: Leader = {
  id: 'scarecrow', name: '연습용 허수아비', bulk: 0, gang: ['chick'], style: '', deck: [], hello: '',
  open: ['chick'], heavy: 'chick', plan: [{ name: '떡하니', units: ['toad'] }],
};
/** 튜토리얼에서 쥐고 있는 소모 아이템. 첫 배달에 들고 나서는 것과 같다 */
export const LESSON_ITEMS: readonly ItemId[] = ['shears'];
/** 첫 차례에는 앞을 막은 까마귀만 쓰러뜨린다. 둘째 차례에는 새로 막아선 두꺼비를 큰 가위로 치우고 합친 양 6과 아기 양 1로 끝낸다 */
const DUMMY_HP = 7;

export function lesson(): Battle {
  const rng = new Loaded(), b = new Battle([], DUMMY, rng, false, undefined, DUMMY_HP);
  // 뒤에서부터 뽑는다: 첫 차례 네 장, 둘째 차례 멍한 양, 한 장 더로 아기 양
  b.p.deck = ['lamb', 'lamb', 'lamb', 'dazed', 'ram', 'flipped', 'dazed', 'flipped'].map(makeCard);
  rng.rewind(); return b;
}
