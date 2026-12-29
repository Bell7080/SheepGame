// 양과 들짐승, 특기, 물건 데이터. 숫자 조절은 여기와 leaders.ts에서 한다.
import type { Card, CardDef, ItemId, Price, RelicId, SigilId, Snacks, Tier } from './types';

const LIST: CardDef[] = [
  { id: 'lamb', name: '아기 양', note: '아무 간식이나 잘 먹는 막내.', cost: 2, any: 2, power: 1, hp: 1, kind: 'sheep', quip: '저 아직 수습인데요…' },
  { id: 'dazed', name: '양', note: '특기는 없지만 힘도 체력도 든든하다.', cost: 2, snacks: [2, 0, 0], power: 3, hp: 3, kind: 'sheep', quip: '…양인데요. 그냥 양.' },
  { id: 'flipped', name: '네모모양', note: '힘은 약해도 앞에서 오래 버틴다.', cost: 2, snacks: [0, 2, 0], power: 1, hp: 5, sigils: ['watch'], kind: 'sheep', quip: '각 잡고 서 있을게.' },
  { id: 'pot', name: '보양', note: '첫 피해를 털로 막고 앞을 지킨다.', cost: 3, snacks: [1, 3, 0], power: 3, hp: 4, sigils: ['watch', 'thick'], kind: 'sheep', tier: 1, quip: '몸보신은 내가 시켜 줄게. 뜨끈하게.' },
  { id: 'sulky', name: '앙?', note: '나서자마자 침부터 뱉는다.', cost: 3, snacks: [0, 1, 2], power: 2, hp: 3, sigils: ['poke'], kind: 'sheep', quip: '앙? 뭘 봐.' },
  { id: 'longneck', name: '공중부양', note: '줄을 넘어 리더만 노린다.', cost: 3, snacks: [2, 0, 1], power: 5, hp: 3, sigils: ['fly'], kind: 'sheep', tier: 1, quip: '어, 어어? 발이 안 닿아!' },
  { id: 'ram', name: '뿔양', note: '때리고도 다치지 않는다.', cost: 3, snacks: [1, 0, 2], power: 3, hp: 2, sigils: ['charge'], kind: 'sheep', quip: '뿔났어. 비켜.' },
  { id: 'potato', name: '토양', note: '쓰러져도 아기 둘이 자리를 잇는다.', cost: 3, snacks: [0, 3, 1], power: 3, hp: 4, sigils: ['split'], kind: 'sheep', tier: 1, quip: '나를 심으면 둘이 나와.' },
  { id: 'nanny', name: '찬양', note: '아기 양을 데려오고 양치기를 달랜다.', cost: 3, snacks: [1, 2, 1], power: 2, hp: 4, sigils: ['call', 'lull'], kind: 'sheep', tier: 1, quip: '믿으세요. 양을 믿으세요.' },
  { id: 'yam', name: '돼지양', note: '일찍 세울수록 크게 자란다.', cost: 3, snacks: [2, 1, 0], power: 2, hp: 5, sigils: ['grow', 'pierce'], kind: 'sheep', tier: 1, quip: '한 입만 더. 진짜 한 입만.' },
  { id: 'bomber', name: '태양', note: '쓰러지면서 적 하수인을 다 태운다.', cost: 3, snacks: [1, 0, 2], power: 4, hp: 2, sigils: ['bomb'], kind: 'sheep', tier: 1, quip: '너무 가까이 오면 데어요.' },
  { id: 'corn', name: '동양', note: '양이 많을 때 내면 모두 세진다.', cost: 4, snacks: [2, 1, 2], power: 5, hp: 6, sigils: ['flock'], kind: 'sheep', tier: 2, quip: '호호, 다 같이 힘내 보아요.' },
  { id: 'black', name: '문양', note: '아무리 큰 적도 스치면 쓰러진다.', cost: 4, snacks: [2, 2, 0], power: 3, hp: 7, sigils: ['venom'], kind: 'sheep', tier: 2, quip: '이 문양에 걸고 맹세한다.' },
  { id: 'longleg', name: '모델양', note: '힘을 키우면 두 배로 이득이다.', cost: 5, snacks: [2, 0, 3], power: 5, hp: 6, sigils: ['fork'], kind: 'sheep', tier: 2, quip: '한 걸음이면 두 번 차지.' },
  { id: 'giant', name: '털찐양', note: '비싸지만 막고 뚫고 다 한다.', cost: 7, snacks: [2, 3, 2], power: 8, hp: 10, sigils: ['watch', 'pierce'], kind: 'sheep', tier: 2, quip: '살 아니야. 털이야.' },
  { id: 'west', name: '서양', note: '가운데 세우면 양옆이 세진다.', cost: 3, snacks: [1, 1, 1], power: 2, hp: 3, sigils: ['lead'], kind: 'sheep', tier: 1, quip: '춤은 제가 이끌게요.' },
  { id: 'ocean', name: '해양', note: '놔두면 적 줄이 저절로 무너진다.', cost: 4, snacks: [1, 1, 2], power: 2, hp: 4, sigils: ['quake'], kind: 'sheep', tier: 2, quip: '파도에 휩쓸려 볼래요?' },
  { id: 'pacific', name: '태평양', note: '앞에서 버티며 덤빈 적을 찌른다.', cost: 4, snacks: [1, 3, 0], power: 2, hp: 7, sigils: ['watch', 'thorn'], kind: 'sheep', tier: 1, quip: '둥둥. 태평하다, 태평해.' },

  { id: 'scarecrow', name: '허수아비', note: '때리진 못해도 앞에서 맞아 준다.', cost: 1, power: 0, hp: 5, sigils: ['watch'], kind: 'thing' },

  // 떼로 몰려나오는 꼬마들. 그림도 따로 있다
  { id: 'chick', name: '꼬마 까마귀', note: '약하지만 떼로 몰려온다.', cost: 1, power: 1, hp: 1, kind: 'beast' },
  { id: 'ferret', name: '꼬마 족제비', note: '약해도 때리고 안 다친다.', cost: 1, power: 1, hp: 1, sigils: ['charge'], kind: 'beast' },
  { id: 'kitten', name: '꼬마 고양이', note: '약하지만 우르르 나온다.', cost: 1, power: 1, hp: 1, kind: 'beast' },
  { id: 'hoglet', name: '꼬마 고슴도치', note: '꼬마치고는 잘 버틴다.', cost: 1, power: 1, hp: 2, kind: 'beast' },
  { id: 'piglet', name: '꼬마 멧돼지', note: '놔두면 양 떼가 모두 다친다.', cost: 2, power: 1, hp: 3, sigils: ['quake'], kind: 'beast' },
  { id: 'pup', name: '꼬마 늑대', note: '늑대 옆에 서면 무서워진다.', cost: 1, power: 1, hp: 2, kind: 'beast' },

  { id: 'kit', name: '새끼 여우', note: '세게 때리지만 한 대면 쓰러진다.', cost: 1, power: 2, hp: 1, kind: 'beast' },
  { id: 'crow', name: '까마귀', note: '양을 넘어 양치기를 쫀다.', cost: 2, power: 2, hp: 2, sigils: ['fly'], kind: 'beast' },
  { id: 'weasel', name: '족제비', note: '치고 빠진다. 체력은 하나뿐.', cost: 2, power: 2, hp: 1, sigils: ['charge'], kind: 'beast' },
  { id: 'hedgehog', name: '고슴도치', note: '들이받으면 따갑다. 선빵으로 잡자.', cost: 2, power: 1, hp: 3, sigils: ['thorn'], kind: 'beast' },
  { id: 'snake', name: '뱀', note: '닿으면 큰 양도 쓰러진다.', cost: 3, power: 1, hp: 3, sigils: ['venom'], kind: 'beast' },
  { id: 'fox', name: '여우', note: '하나 쓰러뜨릴 때마다 사나워진다.', cost: 3, power: 3, hp: 3, sigils: ['brave'], kind: 'beast' },
  { id: 'toad', name: '두꺼비', note: '앞을 막고 오래 버틴다.', cost: 3, power: 1, hp: 5, sigils: ['watch'], kind: 'beast' },
  { id: 'boar', name: '멧돼지', note: '놔두면 양 떼가 모두 다친다. 덩치도 크다.', cost: 4, power: 3, hp: 5, sigils: ['quake'], kind: 'beast' },
  { id: 'owl', name: '올빼미', note: '양치기를 노리고 친구도 부른다.', cost: 4, power: 3, hp: 3, sigils: ['fly', 'chime'], kind: 'beast' },
  { id: 'wolf', name: '늑대', note: '양옆 짐승을 세게 만든다.', cost: 4, power: 3, hp: 4, sigils: ['lead'], kind: 'beast' },
  { id: 'cat', name: '고양이', note: '긴 다리로 두 번 찬다.', cost: 5, power: 3, hp: 5, sigils: ['fork'], kind: 'beast' },
  { id: 'bear', name: '곰', note: '막고 뚫는 가장 큰 덩치.', cost: 6, power: 5, hp: 7, sigils: ['watch', 'pierce'], kind: 'beast' },
];
export const CARDS: Record<string, CardDef> = Object.fromEntries(LIST.map(c => [c.id, c]));
export const RECRUITS = LIST.filter(c => c.kind === 'sheep' && c.id !== 'lamb');
/** 처음 양 떼는 네 종뿐이다. 특기는 막아서기와 선빵만 익히면 된다. 나머지는 길에서 만난다 */
export const STARTER = ['lamb', 'lamb', 'lamb', 'dazed', 'dazed', 'dazed', 'flipped', 'flipped', 'ram', 'ram'];

/** 특기가 힘을 내는 때. 설명 앞에 색 딱지로 붙는다 */
export const WHEN = { always: '늘', enter: '나설 때', rush: '돌격할 때', guard: '맞을 때', turn: '차례마다', fall: '쓰러질 때' } as const;
export type When = keyof typeof WHEN;
/** text의 {pow+1}, {hp+2}, {dmg2}, {draw1}, {s0+1} 같은 표시는 화면에서 아이콘과 수치가 된다(art/icons.ts의 rich). more는 도감에만 나오는 자세한 규칙 */
export const SIGILS: Record<SigilId, { name: string; when: When; text: string; more?: string }> = {
  watch: { name: '막아서기', when: 'always', text: '상대가 이 하수인부터 들이받는다.', more: '넘겨보기는 못 막는다.' },
  pierce: { name: '뚫고 가기', when: 'rush', text: '쓰러뜨리고 남은 힘만큼 리더도 다친다.', more: '상대의 털이 막으면 뚫지 못한다.' },
  charge: { name: '선빵', when: 'rush', text: '반격을 받지 않는다.', more: '가시에도 안 찔린다. 맞을 때는 똑같이 다친다.' },
  fly: { name: '넘겨보기', when: 'rush', text: '하수인을 넘어 리더를 들이받는다.', more: '막아서기도 넘는다.' },
  thick: { name: '두꺼운 털', when: 'guard', text: '처음 받는 피해를 한 번 막는다.', more: '독니도 막는다.' },
  thorn: { name: '가시', when: 'guard', text: '들이받은 상대에게 {dmg2}', more: '반격에 더해진다. 선빵에는 안 통한다.' },
  venom: { name: '독니', when: 'always', text: '다치게 한 하수인을 바로 쓰러뜨린다.', more: '반격으로도 통한다. 리더에게는 힘만큼만 아프다.' },
  fork: { name: '두 번 차기', when: 'rush', text: '두 번 들이받는다.', more: '반격도 두 번 받는다.' },
  grow: { name: '무럭무럭', when: 'turn', text: '{pow+1} {hp+1}', more: '이번 전투 동안만 자란다.' },
  lead: { name: '대장', when: 'always', text: '바로 양옆 아군 {pow+1}', more: '자리를 옮기면 새 옆자리에 붙는다.' },
  brave: { name: '기세', when: 'rush', text: '쓰러뜨릴 때마다 {pow+1}', more: '반격으로 쓰러뜨린 것은 안 센다.' },
  chime: { name: '친구 부르기', when: 'enter', text: '{draw1}', more: '손에서 낼 때만. 불려 나오면 안 한다.' },
  call: { name: '아기 돌보기', when: 'enter', text: '옆에 아기 양 하나를 세운다.', more: '판에 빈자리가 있어야 한다.' },
  lull: { name: '자장가', when: 'enter', text: '우리 리더 {hp+3}', more: '최대 체력까지만 찬다.' },
  flock: { name: '덕담', when: 'enter', text: '다른 아군 모두 {pow+1}', more: '이번 전투 동안 이어진다.' },
  poke: { name: '침 뱉기', when: 'enter', text: '무작위 적에게 {dmg2}', more: '적 리더가 맞을 수도 있다.' },
  bomb: { name: '폭탄', when: 'fall', text: '적 하수인 모두에게 {dmg2}', more: '적 리더는 안 다친다.' },
  split: { name: '새싹', when: 'fall', text: '그 자리에 아기 양 둘이 나온다.', more: '빈자리가 모자라면 하나만 나온다.' },
  quake: { name: '땅 구르기', when: 'turn', text: '상대 하수인 모두에게 {dmg1}', more: '나온 차례에는 안 한다. 리더는 안 다친다.' },
  dream: { name: '꿈결', when: 'fall', text: '손으로 돌아온다.' },
};
export const TIERS = ['일반', '고급', '희귀'] as const;
export const tierOf = (id: string): Tier => CARDS[id]?.tier ?? 0;
export const ITEMS: Record<ItemId, { name: string; tier: Tier; text: string; more?: string }> = {
  shears: { name: '큰 가위', tier: 2, text: '적 하수인 하나를 바로 쓰러뜨린다.', more: '두꺼운 털도 소용없다.' },
  pebble: { name: '조약돌', tier: 0, text: '적 리더에게 {dmg4}', more: '막아서기도 못 막는다.' },
  whistle: { name: '호루라기', tier: 1, text: '아기 양 둘을 세운다.', more: '빈자리가 하나면 한 마리만 온다.' },
  pouch: { name: '간식 봉지', tier: 0, text: '{s0+1} {s1+1} {s2+1}' },
  hourglass: { name: '모래시계', tier: 2, text: '적이 다음 차례에 돌격하지 못한다.', more: '하수인은 그대로 부른다.' },
  scarecrow: { name: '허수아비', tier: 1, text: '막아서는 허수아비를 세운다. {hp5}', more: '힘이 없어 반격은 못 한다.' },
  salt: { name: '소금 덩이', tier: 1, text: '내 양 모두 {pow+1}', more: '이번 전투 동안 이어진다.' },
  yarn: { name: '털실 뭉치', tier: 1, text: '{draw2}' },
  yams: { name: '고구마 두 개', tier: 0, text: '{s0+2}' },
  spuds: { name: '감자 두 개', tier: 0, text: '{s1+2}' },
  cobs: { name: '옥수수 두 개', tier: 0, text: '{s2+2}' },
  token: { name: '뽑기 동전', tier: 1, text: '주사위를 모두 한 번 더 굴린다.', more: '유물의 효과도 다시 받는다.' },
  lunch: { name: '도시락', tier: 1, text: '내 양 하나 {pow+2} {hp+2}', more: '이번 전투 동안 이어진다.' },
  lid: { name: '냄비 뚜껑', tier: 0, text: '내 양 하나가 다음 피해를 한 번 막는다.' },
  coffee: { name: '진한 커피', tier: 2, text: '내 양 하나가 한 번 더 들이받는다.', more: '이번 차례에만.' },
  pepper: { name: '후추', tier: 1, text: '적 하수인 하나 {pow-3}', more: '이번 전투 동안. 힘은 0까지 준다.' },
  parcel: { name: '반송 스티커', tier: 2, text: '적 하수인 하나를 손으로 돌려보낸다.', more: '리더가 불러낸 하수인은 아예 사라진다.' },
  bandage: { name: '반창고', tier: 0, text: '양치기 {hp+5}', more: '최대 체력까지만 찬다.' },
};
/** 하수인을 골라서 쓰는 아이템: 적(foe) 또는 내 양(ally) */
export const TARGET: Partial<Record<ItemId, 'foe' | 'ally'>> = { shears: 'foe', pepper: 'foe', parcel: 'foe', lunch: 'ally', lid: 'ally', coffee: 'ally' };
export const RELICS: Record<RelicId, { name: string; tier: Tier; text: string; more?: string }> = {
  spoon: { name: '큰 숟가락', tier: 0, text: '{s0} 고구마 주사위의 모든 눈 +1', more: '눈은 6까지 커진다.' },
  sticks: { name: '나무젓가락', tier: 0, text: '{s1} 감자 주사위의 모든 눈 +1', more: '눈은 6까지 커진다.' },
  honey: { name: '꿀단지', tier: 0, text: '{s2} 옥수수 주사위의 모든 눈 +1', more: '눈은 6까지 커진다.' },
  marker: { name: '색연필', tier: 1, text: '이길 때마다 무작위 눈 하나 +1', more: '얻자마자 한 번 그린다.' },
  clover: { name: '네 잎 토끼풀', tier: 1, text: '주사위마다 가장 큰 눈 +1', more: '같은 눈이 여럿이면 모두 커진다.' },
  boot: { name: '낡은 장화', tier: 0, text: '가장 작은 눈이 나온 주사위를 한 번 더 굴린다.', more: '차례마다 하나만.' },
  crook: { name: '갈고리 지팡이', tier: 1, text: '차례마다 주사위 하나를 골라 한 번 더 굴린다.', more: '이미 받은 간식은 그대로 둔다.' },
  coin: { name: '구멍 난 동전', tier: 2, text: '차례마다 주사위를 두 번 굴린다.' },
  patch: { name: '해적 안대', tier: 1, text: '트리플이면 간식 2배', more: '트리플: 같은 눈 셋.' },
  popgun: { name: '콩알 딱총', tier: 1, text: '눈 3 이상마다 적 리더에게 {dmg1}' },
  rainbow: { name: '무지개 주사위', tier: 2, text: '주사위 하나 더. 가장 모자란 간식을 준다.', more: '콤보에도 함께 센다.' },
  woolly: { name: '양 주사위', tier: 1, text: '주사위 하나 더. 가끔 아기 양이 나온다.', more: '여섯 면 중 두 면이 양이다.' },
  stroller: { name: '쌍둥이 유모차', tier: 2, text: '더블이면 아기 양 하나, 트리플이면 둘', more: '더블: 같은 눈 둘. 트리플: 셋.' },
  rope: { name: '긴 줄넘기', tier: 1, text: '1, 2, 3처럼 이어지면 {draw1}' },
  cracker: { name: '생일 폭죽', tier: 1, text: '적 리더에게 더블이면 {dmg1}, 트리플이면 {dmg3}', more: '더블: 같은 눈 둘. 트리플: 셋.' },
  basket: { name: '큰 바구니', tier: 0, text: '간식을 18개까지 담는다. 전투 시작에 {s0+1} {s1+1} {s2+1}', more: '원래는 12개까지.' },
  twins: { name: '쌍방울', tier: 2, text: '차례마다 {draw2}', more: '원래는 한 마리.' },
  comb: { name: '참빗', tier: 2, text: '아기 양 모두 {pow+1} {hp+1}', more: '불려 나온 아기 양도 세진다.' },
  blanket: { name: '무릎 담요', tier: 0, text: '이길 때마다 양치기 {hp+3}', more: '최대 체력까지만 찬다.' },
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
