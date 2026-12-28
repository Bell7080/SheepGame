// 배차 담당 양의 말과 고객 후기. 시큰둥한 존댓말로, 짧게.
import type { NodeKind } from '../sim/types';

const MAP = ['어느 길로 갈래요? 제가 가는 건 아니지만.', '고객님이 지금 어디쯤이냐고 물어요.', '아침까지만 가면 돼요. 아침까지만.', '양이 늘어도 배달비는 그대로예요.', '지름길은 없어요. 있었으면 제가 갔죠.', '늑대왕배송은 당일 도착이래요. 대신 양이 줄어서 와요.'];
export const ENTER = '배달 들어왔어요. 양\u00a0떼 한\u00a0묶음, 아침까지. 늑대왕배송이 가로챌 거예요.';
/** 다시 일어났을 때 */
export const AGAIN = ['또 왔네요? 그럴 줄 알았어요. 재배달 갑시다.', '꺾인 줄 알았는데 아니네요. 양들은 이미 줄 섰어요.', '고객님께는 차가 밀린다고 했어요. 다녀오세요.'];
/** 꺾였을 때, 그리고 다시 시작 화면에 섰을 때 */
export const LOSE = ['괜찮아요. 양들은 아직 줄 서 있어요.', '꺾인 건 무릎이지 배달이 아니에요.', '고객님껜 도로 공사라고 할게요.'];
export const REDO = ['다시 나갈 거죠? 송장 새로 뽑았어요.', '아직 아침 아니에요. 갈 수 있어요.'];
const EVENT: Partial<Record<NodeKind, readonly string[]>> = {
  fire: ['휴게소예요. 쉴래요, 양을 먹일래요?', '모닥불에 뭐가 익네요. 누가 먹을래요?'],
  feast: ['누가 도시락을 두고 갔어요. 주운 사람이 임자죠.', '맛있는 냄새 나요. 양들이 벌써 멈췄어요.'],
  shop: ['퀵이요. 보따리 풀었으니 골라요.', '시동 안 껐어요. 천천히, 근데 빨리 골라요.', '짚이면 다 돼요. 영수증은 없어요.'],
  gift: ['주인 없는 배낭이에요. 유물 하나만 챙깁시다.', '분실물 센터는 내일 열어요. 하나만 가져가요.'],
};
export const LOST = ['얼굴이 반쪽이네요. 모닥불 좀 들러요.', '다친 건 산재 처리… 는 안 돼요. 쉬엄쉬엄 가요.'];
export const WON = ['길 뚫렸네요. 다음이요.', '저쪽 회사, 직원 관리가 좀 그렇네요.', '싸움도 잘하네요. 배달비는 그대로예요.', '방금 건 보고서에 안 쓸게요.'];
/** 사장까지 이기고 배달을 마쳤을 때 */
export const DONE = ['배달 완료요. 후기 올라왔어요.', '도착했네요. 저쪽 사장님은 오늘 연차래요.'];
export const LEAVE = ['그냥 가요? 그래요.', '욕심이 없네요. 저는 많은데.', '네, 다음 길이요.'];

/** 배달을 마쳤을 때의 고객 후기. 양들이 먹은 간식 수에 따라 고른다 */
export function review(fed: number): string {
  return pick(fed >= 8 ? ['양을 시켰는데 산이 왔어요. 만족합니다.', '문으로 안 들어와서 벽을 뚫었어요. 또 시킬게요.'] : fed >= 3 ? ['사진보다 통통해요. 재주문할게요.', '양들이 저보다 잘 먹고 왔네요.', '늑대왕배송보다 늦었는데 양이 다 있어요.'] : ['양이 좀 말랐어요. 기사님도 좀 드세요.', '빠르고 조용해요. 양은 시끄러워요.']);
}

const used = new Map<readonly string[], number>();
/** 같은 말이 연달아 나오지 않게 돌아가며 고른다. */
export function pick(list: readonly string[]): string {
  const last = used.get(list), i = last === undefined ? Math.floor(Math.random() * list.length) : (last + 1) % list.length;
  used.set(list, i); return list[i];
}
export const mapLine = (): string => pick(MAP);
export const eventLine = (kind: NodeKind): string => pick(EVENT[kind] ?? ['']);
/** 배달을 나서기 전, 유물 셋 중 하나를 고를 때 */
export const SENDOFF = '출발 전에 하나 챙겨요. 회사 비품이니까 하나만요.';
