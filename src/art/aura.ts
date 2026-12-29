// 특식을 먹은 양의 불꽃 고리와 그 앞에서 떠오르는 작은 낙서. 그림은 art-src/ui.
import { ui } from './ui';
/** 먹은 특식의 불꽃 고리. 둘 넘게 먹었으면 안쪽에 둘째 색을 한 겹 더 두른다 */
export const flames = (first: number, second?: number): string => `<img class="ring" src="${ui('aura-' + first)}" alt="">${second === undefined ? '' : `<img class="ring in" src="${ui('aura-' + second)}" alt="">`}`;
/** 떠오르는 낙서. 매운맛은 별, 든든한 맛은 하트, 불맛은 작은 불 */
export const bit = (meal: number): string => `<img src="${ui(['star', 'heart', 'fire'][meal])}" alt="">`;
