// 양과 들짐승, 특기, 물건 데이터. 숫자 조절은 여기와 leaders.ts에서 한다.
import type { Card, CardDef, ItemId, Price, RelicId, SigilId, Snacks, Tier } from './types';

const LIST: CardDef[] = [
  { id: 'lamb', name: '아기 양', cost: 2, any: 2, power: 1, hp: 1, kind: 'sheep', quip: '저 아직 수습인데요…' },
  { id: 'cloud', name: '양털', cost: 2, snacks: [0, 0, 2], power: 1, hp: 2, sigils: ['chime'], kind: 'sheep', quip: '둥둥. 친구도 데려왔어.' },
  { id: 'dazed', name: '양', cost: 2, snacks: [2, 0, 0], power: 3, hp: 3, kind: 'sheep', quip: '…양인데요. 그냥 양.' },
  { id: 'flipped', name: '네모모양', cost: 2, snacks: [0, 2, 0], power: 1, hp: 5, sigils: ['watch'], kind: 'sheep', quip: '각 잡고 서 있을게.' },
  { id: 'pot', name: '보양', cost: 3, snacks: [1, 3, 0], power: 3, hp: 4, sigils: ['watch', 'thick'], kind: 'sheep', tier: 1, quip: '몸보신은 내가 시켜 줄게. 뜨끈하게.' },
  { id: 'sulky', name: '앙?', cost: 3, snacks: [0, 1, 2], power: 2, hp: 3, sigils: ['poke'], kind: 'sheep', quip: '앙? 뭘 봐.' },
  { id: 'longneck', name: '공중부양', cost: 3, snacks: [2, 0, 1], power: 5, hp: 3, sigils: ['fly'], kind: 'sheep', tier: 1, quip: '어, 어어? 발이 안 닿아!' },
  { id: 'ram', name: '뿔양', cost: 3, snacks: [1, 0, 2], power: 3, hp: 2, sigils: ['charge'], kind: 'sheep', quip: '뿔났어. 비켜.' },
  { id: 'potato', name: '토양', cost: 3, snacks: [0, 3, 1], power: 3, hp: 4, sigils: ['split'], kind: 'sheep', tier: 1, quip: '나를 심으면 둘이 나와.' },
  { id: 'nanny', name: '찬양', cost: 3, snacks: [1, 2, 1], power: 2, hp: 4, sigils: ['call', 'lull'], kind: 'sheep', tier: 1, quip: '믿으세요. 양을 믿으세요.' },
  { id: 'yam', name: '돼지양', cost: 3, snacks: [2, 1, 0], power: 2, hp: 5, sigils: ['grow', 'pierce'], kind: 'sheep', tier: 1, quip: '한 입만 더. 진짜 한 입만.' },
  { id: 'bomber', name: '태양', cost: 3, snacks: [1, 0, 2], power: 4, hp: 2, sigils: ['bomb'], kind: 'sheep', tier: 1, quip: '너무 가까이 오면 데어요.' },
  { id: 'corn', name: '동양', cost: 4, snacks: [2, 1, 2], power: 5, hp: 6, sigils: ['flock'], kind: 'sheep', tier: 2, quip: '호호, 다 같이 힘내 보아요.' },
  { id: 'black', name: '문양', cost: 4, snacks: [2, 2, 0], power: 3, hp: 7, sigils: ['venom'], kind: 'sheep', tier: 2, quip: '이 문양에 걸고 맹세한다.' },
  { id: 'longleg', name: '모델양', cost: 5, snacks: [2, 0, 3], power: 5, hp: 6, sigils: ['fork'], kind: 'sheep', tier: 2, quip: '한 걸음이면 두 번 차지.' },
  { id: 'giant', name: '털찐양', cost: 7, snacks: [2, 3, 2], power: 8, hp: 10, sigils: ['watch', 'pierce'], kind: 'sheep', tier: 2, quip: '살 아니야. 털이야.' },
  { id: 'west', name: '서양', cost: 3, snacks: [1, 1, 1], power: 2, hp: 3, sigils: ['lead'], kind: 'sheep', tier: 1, quip: '춤은 제가 이끌게요.' },
  { id: 'ocean', name: '해양', cost: 4, snacks: [1, 1, 2], power: 2, hp: 4, sigils: ['quake'], kind: 'sheep', tier: 2, quip: '파도 온다! 꽉 잡아!' },
  { id: 'pacific', name: '태평양', cost: 4, snacks: [1, 3, 0], power: 2, hp: 7, sigils: ['watch', 'thorn'], kind: 'sheep', tier: 1, quip: '넓게 생각해. 바다처럼.' },

  { id: 'scarecrow', name: '허수아비', cost: 1, power: 0, hp: 5, sigils: ['watch'], kind: 'thing' },

  // 떼로 몰려나오는 꼬마들. 그림은 어른 것을 작게 줄여 쓴다(portraits.ts의 SMALL)
  { id: 'chick', name: '꼬마 까마귀', cost: 1, power: 1, hp: 1, kind: 'beast' },
  { id: 'ferret', name: '꼬마 족제비', cost: 1, power: 1, hp: 1, sigils: ['charge'], kind: 'beast' },
  { id: 'kitten', name: '꼬마 고양이', cost: 1, power: 1, hp: 1, kind: 'beast' },
  { id: 'hoglet', name: '꼬마 고슴도치', cost: 1, power: 1, hp: 2, kind: 'beast' },
  { id: 'piglet', name: '꼬마 멧돼지', cost: 2, power: 1, hp: 3, sigils: ['quake'], kind: 'beast' },
  { id: 'pup', name: '꼬마 늑대', cost: 1, power: 1, hp: 2, kind: 'beast' },

  { id: 'kit', name: '새끼 여우', cost: 1, power: 2, hp: 1, kind: 'beast' },
  { id: 'crow', name: '까마귀', cost: 2, power: 2, hp: 2, sigils: ['fly'], kind: 'beast' },
  { id: 'weasel', name: '족제비', cost: 2, power: 2, hp: 1, sigils: ['charge'], kind: 'beast' },
  { id: 'hedgehog', name: '고슴도치', cost: 2, power: 1, hp: 3, sigils: ['thorn'], kind: 'beast' },
  { id: 'snake', name: '뱀', cost: 3, power: 1, hp: 3, sigils: ['venom'], kind: 'beast' },
  { id: 'fox', name: '여우', cost: 3, power: 3, hp: 3, sigils: ['brave'], kind: 'beast' },
  { id: 'toad', name: '두꺼비', cost: 3, power: 1, hp: 5, sigils: ['watch'], kind: 'beast' },
  { id: 'boar', name: '멧돼지', cost: 4, power: 3, hp: 5, sigils: ['quake'], kind: 'beast' },
  { id: 'owl', name: '올빼미', cost: 4, power: 3, hp: 3, sigils: ['fly', 'chime'], kind: 'beast' },
  { id: 'wolf', name: '늑대', cost: 4, power: 3, hp: 4, sigils: ['lead'], kind: 'beast' },
  { id: 'cat', name: '다리 긴 고양이', cost: 5, power: 3, hp: 5, sigils: ['fork'], kind: 'beast' },
  { id: 'bear', name: '곰', cost: 6, power: 5, hp: 7, sigils: ['watch', 'pierce'], kind: 'beast' },
];
export const CARDS: Record<string, CardDef> = Object.fromEntries(LIST.map(c => [c.id, c]));
export const RECRUITS = LIST.filter(c => c.kind === 'sheep' && c.id !== 'lamb');
/** 처음 양 떼는 네 종뿐이다. 특기는 막아서기와 선빵만 익히면 된다. 나머지는 길에서 만난다 */
export const STARTER = ['lamb', 'lamb', 'lamb', 'dazed', 'dazed', 'dazed', 'flipped', 'flipped', 'ram', 'ram'];

export const SIGILS: Record<SigilId, { name: string; text: string }> = {
  watch: { name: '막아서기', text: '이 하수인부터 들이받게 한다.' },
  pierce: { name: '뚫고 가기', text: '쓰러뜨리고 남은 힘이 리더에게 간다.' },
  charge: { name: '선빵', text: '반격을 받지 않는다.' },
  fly: { name: '넘겨보기', text: '리더를 바로 들이받는다.' },
  thick: { name: '두꺼운 털', text: '첫 피해를 막는다.' },
  thorn: { name: '가시', text: '들이받은 상대에게 피해 2.' },
  venom: { name: '독니', text: '피해를 주면 바로 쓰러뜨린다.' },
  fork: { name: '두 번 차기', text: '두 번 들이받는다.' },
  grow: { name: '무럭무럭', text: '내 차례마다 힘 +1, 체력 +1.' },
  lead: { name: '대장', text: '양옆 아군 힘 +1.' },
  brave: { name: '기세', text: '쓰러뜨릴 때마다 힘 +1.' },
  chime: { name: '친구 부르기', text: '나설 때 한 마리 뽑기.' },
  call: { name: '아기 돌보기', text: '나설 때 옆에 아기 하나.' },
  lull: { name: '자장가', text: '나설 때 리더 체력 +3.' },
  flock: { name: '덕담', text: '나설 때 다른 아군 모두 힘 +1.' },
  poke: { name: '침 뱉기', text: '나설 때 무작위 적에게 피해 2.' },
  bomb: { name: '폭탄', text: '쓰러질 때 적 모두에게 피해 2.' },
  split: { name: '새싹', text: '쓰러질 때 아기 둘.' },
  quake: { name: '땅 구르기', text: '자기 차례가 올 때마다 상대 하수인 모두에게 피해 1.' },
  dream: { name: '꿈결', text: '쓰러지면 손으로 돌아온다.' },
};
export const TIERS = ['일반', '고급', '희귀'] as const;
export const tierOf = (id: string): Tier => CARDS[id]?.tier ?? 0;
export const ITEMS: Record<ItemId, { name: string; tier: Tier; text: string }> = {
  shears: { name: '큰 가위', tier: 2, text: '적 하나를 쓰러뜨린다.' },
  pebble: { name: '조약돌', tier: 0, text: '적 리더에게 피해 4.' },
  whistle: { name: '호루라기', tier: 1, text: '아기 양 둘을 세운다.' },
  pouch: { name: '간식 봉지', tier: 0, text: '간식을 종류마다 1개씩.' },
  hourglass: { name: '모래시계', tier: 2, text: '적이 다음 차례에 돌격 못 한다.' },
  scarecrow: { name: '허수아비', tier: 1, text: '막아서는 허수아비. 체력 5.' },
  salt: { name: '소금 덩이', tier: 1, text: '내 양 모두 힘 +1.' },
  yarn: { name: '털실 뭉치', tier: 1, text: '두 마리 뽑기.' },
  yams: { name: '고구마 두 개', tier: 0, text: '고구마 +2.' },
  spuds: { name: '감자 두 개', tier: 0, text: '감자 +2.' },
  cobs: { name: '옥수수 두 개', tier: 0, text: '옥수수 +2.' },
  token: { name: '뽑기 동전', tier: 1, text: '주사위를 한 번 더 굴린다.' },
  lunch: { name: '도시락', tier: 1, text: '양 하나 힘 +2, 체력 +2.' },
  lid: { name: '냄비 뚜껑', tier: 0, text: '양 하나의 다음 피해를 막는다.' },
  coffee: { name: '진한 커피', tier: 2, text: '양 하나가 한 번 더 들이받는다.' },
  pepper: { name: '후추', tier: 1, text: '적 하나 힘 -3.' },
  parcel: { name: '반송 스티커', tier: 2, text: '적 하나를 손으로 돌려보낸다.' },
  bandage: { name: '반창고', tier: 0, text: '내 체력 +5.' },
};
/** 하수인을 골라서 쓰는 아이템: 적(foe) 또는 내 양(ally) */
export const TARGET: Partial<Record<ItemId, 'foe' | 'ally'>> = { shears: 'foe', pepper: 'foe', parcel: 'foe', lunch: 'ally', lid: 'ally', coffee: 'ally' };
export const RELICS: Record<RelicId, { name: string; tier: Tier; text: string }> = {
  spoon: { name: '큰 숟가락', tier: 0, text: '고구마 주사위 모든 눈 +1.' },
  sticks: { name: '나무젓가락', tier: 0, text: '감자 주사위 모든 눈 +1.' },
  honey: { name: '꿀단지', tier: 0, text: '옥수수 주사위 모든 눈 +1.' },
  marker: { name: '색연필', tier: 1, text: '이길 때마다 무작위 눈 하나 +1.' },
  clover: { name: '네 잎 토끼풀', tier: 1, text: '주사위마다 가장 큰 눈 +1.' },
  boot: { name: '낡은 장화', tier: 0, text: '가장 작게 나온 주사위를 한 번 더.' },
  crook: { name: '갈고리 지팡이', tier: 1, text: '차례마다 주사위 하나를 골라 한 번 더.' },
  coin: { name: '구멍 난 동전', tier: 2, text: '차례마다 두 번 굴린다.' },
  patch: { name: '해적 안대', tier: 1, text: '트리플이면 간식 2배.' },
  popgun: { name: '콩알 딱총', tier: 1, text: '눈 3 이상마다 적 리더에게 피해 1.' },
  rainbow: { name: '무지개 주사위', tier: 2, text: '주사위 +1. 가장 모자란 간식을 준다.' },
  woolly: { name: '양 주사위', tier: 1, text: '주사위 +1. 가끔 아기 양이 나온다.' },
  stroller: { name: '쌍둥이 유모차', tier: 2, text: '더블이면 아기 양 하나, 트리플이면 둘.' },
  rope: { name: '긴 줄넘기', tier: 1, text: '1, 2, 3이 나오면 한 장 더 뽑기.' },
  cracker: { name: '생일 폭죽', tier: 1, text: '적 리더에게 더블이면 피해 1, 트리플이면 3.' },
  basket: { name: '큰 바구니', tier: 0, text: '간식 18개까지. 시작할 때 1개씩.' },
  twins: { name: '쌍방울', tier: 2, text: '차례마다 두 마리 뽑기.' },
  comb: { name: '참빗', tier: 2, text: '아기 양 힘 +1, 체력 +1.' },
  blanket: { name: '무릎 담요', tier: 0, text: '이길 때마다 체력 +3.' },
};

let uid = 1;
export const newUid = (): number => uid++;
export function makeCard(id: string): Card { const d = CARDS[id]; return { uid: newUid(), id, power: d.power, hp: d.hp, sigils: [...(d.sigils ?? [])], fed: [0, 0, 0] }; }
export const costOf = (c: Card): number => CARDS[c.id].cost;

export const SNACKS = ['고구마', '감자', '옥수수'] as const;
/** 모험 중에 먹였을 때 느는 힘과 체력. SNACKS와 같은 차례 */
/** 양을 키우는 특식의 이름. 전투에서 쓰는 간식(고구마, 감자, 옥수수)과는 다른 것이고 재화도 들지 않는다 */
export const MEALS = ['매운맛', '든든한 맛', '불맛'] as const;
export const FEED = [{ power: 1, hp: 0 }, { power: 0, hp: 2 }, { power: 2, hp: -1 }] as const;
export type SnackId = 0 | 1 | 2;
/** 주머니에 담아 둘 수 있는 간식 수. 큰 바구니가 있으면 BASKET_MAX */
export const SNACK_MAX = 12, BASKET_MAX = 18;
/** 간식을 내고 한 장 더 뽑는 값 */
export const DRAW_PRICE: Price = { snacks: [0, 0, 0], any: 3 };
export function priceOf(c: { id: string }): Price { const s = CARDS[c.id].snacks; return s ? { snacks: s, any: 0 } : { snacks: [0, 0, 0], any: CARDS[c.id].any ?? 1 }; }
export const total = (s: Snacks): number => s[0] + s[1] + s[2];
export const canPay = (have: Snacks, p: Price): boolean => p.snacks.every((n, i) => have[i] >= n) && total(have) - total(p.snacks) >= p.any;
/** 값을 치르고 남은 간식. 아무거나 되는 값은 가장 많은 간식부터 낸다 */
export function pay(have: Snacks, p: Price): Snacks {
  const left = have.map((n, i) => n - p.snacks[i]) as Snacks;
  for (let k = 0; k < p.any; k++) left[left.indexOf(Math.max(...left))]--;
  return left;
}
