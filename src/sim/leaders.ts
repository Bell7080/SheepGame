// 지역과 적 리더. 전투 칸마다 리더 한 명이 기다린다. 첫 지역의 리더는 늑대왕이 사장인 경쟁 회사 '늑대왕배송'의 직원들이다.
import type { Cast } from './map';
import type { Leader } from './types';

export const BOY = { id: 'boy', name: '양치기 소년', hp: 20 };
const rep = (s: string): string[] => s.split(' ').flatMap(x => { const [id, n] = x.split('*'); return Array<string>(Number(n ?? 1)).fill(id); });

/** 하는 일을 따로 적지 않은 리더(둘째, 셋째 지역)의 기본 */
const crew = (heavy: string, mate: string): Pick<Leader, 'open' | 'heavy' | 'plan'> => ({ open: ['kit', 'kit'], heavy, plan: [{ name: '떼로 나오기', units: ['kit', 'kit'] }, { name: '기합 넣기', cheer: [1, 0] }, { name: '덩치 부르기', units: [mate] }] });
const PLAN: Record<string, Pick<Leader, 'open' | 'heavy' | 'plan' | 'rage' | 'later'>> = {
  rookie: { open: rep('pup*2'), heavy: 'wolf', plan: [{ name: '같이 놀자!', units: rep('pup kit') }, { name: '메롱', cheer: [1, 0] }, { name: '친구 불러오기', units: rep('pup*2 kit') }] },
  crow: { open: rep('chick*2'), heavy: 'owl', plan: [{ name: '까악까악', units: rep('chick*2') }, { name: '구령 맞추기', cheer: [1, 0] }, { name: '순찰조 투입', units: rep('chick crow') }],
    later: [
      { open: rep('chick*2 crow'), plan: [{ name: '순찰조 투입', units: rep('chick crow') }, { name: '도로 공사', units: rep('piglet chick') }, { name: '구령 맞추기', cheer: [1, 0] }] },
      { open: rep('crow piglet'), heavy: 'wolf', plan: [{ name: '집중 단속', units: rep('crow*2') }, { name: '도로 폐쇄', units: rep('boar') }, { name: '큰 구령', cheer: [1, 0] }] },
    ] },
  weasel: { open: rep('ferret*2'), heavy: 'fox', plan: [{ name: '판돈 올리기', units: rep('ferret*2') }, { name: '밑장 확인', draw: 1 }, { name: '올인', units: rep('ferret weasel ferret') }],
    later: [
      { open: rep('ferret*2 weasel'), plan: [{ name: '판돈 두 배', units: rep('ferret*3') }, { name: '판 뒤엎기', units: rep('piglet'), draw: 1 }, { name: '올인', units: rep('weasel fox') }] },
      { open: rep('ferret weasel piglet'), heavy: 'wolf', plan: [{ name: '큰판', units: rep('weasel ferret*2') }, { name: '상 뒤엎기', units: rep('boar') }, { name: '전 재산', units: rep('fox*2') }] },
    ] },
  cat: { open: rep('hoglet kitten'), heavy: 'cat', plan: [{ name: '우르르', units: rep('kitten*2') }, { name: '하품', heal: 2, units: rep('hoglet') }, { name: '우르르르', units: rep('kitten*3') }],
    later: [
      { open: rep('hedgehog kitten*2'), plan: [{ name: '우르르르', units: rep('kitten*3') }, { name: '쿵쿵 하품', heal: 2, units: rep('piglet') }, { name: '교대 근무', units: rep('hedgehog kitten') }] },
      { open: rep('hedgehog*2 kitten'), heavy: 'bear', plan: [{ name: '대이동', units: rep('kitten*4') }, { name: '층간 소음', heal: 3, units: rep('boar') }, { name: '전원 출근', units: rep('cat kitten') }] },
    ] },
  fox: { open: rep('kit*2'), heavy: 'fox', plan: [{ name: '눈짓', units: rep('kit') }, { name: '슬쩍하기', draw: 1, units: rep('kit') }, { name: '꼬리 치기', units: rep('weasel kit') }],
    later: [
      { open: rep('kit weasel'), plan: [{ name: '슬쩍하기', draw: 1, units: rep('kit') }, { name: '망보기', units: rep('weasel kit') }, { name: '한탕', units: rep('fox kit') }] },
      { open: rep('fox kit'), plan: [{ name: '슬쩍하기', draw: 1, units: rep('kit*2') }, { name: '망보기', units: rep('fox') }, { name: '크게 한탕', units: rep('fox*2') }] },
    ] },
  snake: { open: rep('snake'), heavy: 'owl', plan: [{ name: '흉한 점괘', units: rep('chick kit') }, { name: '수정 구슬', draw: 1, units: rep('chick') }, { name: '뱀 풀기', units: rep('snake') }],
    later: [
      { open: rep('snake kit'), plan: [{ name: '흉한 점괘', units: rep('snake chick') }, { name: '두꺼비 부적', units: rep('toad') }, { name: '수정 구슬', draw: 1, units: rep('snake') }] },
      { open: rep('snake toad'), plan: [{ name: '대흉', units: rep('snake*2') }, { name: '두꺼비 부적', heal: 2, units: rep('toad') }, { name: '정해진 운명', units: rep('owl snake') }] },
    ] },
  boar: { open: rep('piglet'), heavy: 'boar', plan: [{ name: '밀어붙이기', units: rep('kit hoglet') }, { name: '콧김', cheer: [1, 0] }, { name: '새끼들 집합', units: rep('piglet kit') }],
    later: [
      { open: rep('piglet hedgehog'), plan: [{ name: '밀어붙이기', units: rep('piglet kit') }, { name: '콧김', cheer: [1, 0] }, { name: '덩치 자랑', units: rep('boar') }] },
      { open: rep('boar'), plan: [{ name: '밀어붙이기', units: rep('piglet*2') }, { name: '뜨거운 콧김', cheer: [1, 1] }, { name: '산사태', units: rep('boar piglet') }] },
    ] },
  // 여기부터 엘리트 전용. 중턱부터 나오므로 바탕이 중턱이고, later의 둘째가 끝자락이다
  mary: { open: rep('fox kit'), heavy: 'owl', plan: [{ name: '홍차 한 잔', heal: 3, units: rep('kit*2') }, { name: '단골손님', units: rep('owl') }, { name: '다과회', heal: 3, units: rep('fox') }],
    later: [{}, { open: rep('fox crow'), plan: [{ name: '홍차 한 잔', heal: 4, units: rep('fox') }, { name: '단골손님', units: rep('owl crow') }, { name: '다과회', heal: 4, units: rep('fox*2') }] }] },
  gate: { open: rep('toad pup'), heavy: 'wolf', plan: [{ name: '신분 확인', units: rep('toad pup') }, { name: '줄 세우기', units: rep('pup*2') }, { name: '출입 통제', units: rep('toad hedgehog') }],
    later: [{}, { open: rep('toad*2'), plan: [{ name: '신분 확인', units: rep('toad pup*2') }, { name: '줄 세우기', units: rep('pup*3') }, { name: '전면 통제', units: rep('bear') }] }] },
  manager: { open: rep('pup*2'), heavy: 'wolf', plan: [{ name: '업무 지시', cheer: [1, 0], units: rep('pup*2') }, { name: '야근 결재', units: rep('pup*2') }, { name: '성과 압박', cheer: [1, 1] }],
    later: [{}, { open: rep('pup*3'), plan: [{ name: '업무 지시', cheer: [1, 0], units: rep('wolf') }, { name: '야근 결재', units: rep('wolf pup') }, { name: '성과 압박', cheer: [2, 1] }] }] },
  bear: { open: rep('hedgehog hoglet'), heavy: 'bear', plan: [{ name: '꼭 껴안기', heal: 2, units: rep('hoglet') }, { name: '앞발 짝짜꿍', units: rep('boar') }, { name: '어흥 놀이', cheer: [1, 0] }],
    later: [{}, { open: rep('hedgehog*2'), plan: [{ name: '꼭 껴안기', heal: 2, units: rep('hedgehog') }, { name: '앞발 짝짜꿍', units: rep('boar') }, { name: '곰 세 마리', units: rep('bear') }] }] },
  // 양치기를 바로 때리는 일은 하지 않는다(응태). 하수인의 수와 땅 구르기로 몰아붙인다
  king: { open: rep('pup*2 wolf'), heavy: 'wolf', plan: [{ name: '새벽 배송조', units: rep('pup*3') }, { name: '성과급', cheer: [1, 1], units: rep('wolf') }, { name: '당일 배송', units: rep('wolf piglet') }, { name: '단체 출근', units: rep('bear pup*2') }],
    rage: [{ name: '별점 테러', units: rep('boar wolf') }, { name: '전 직원 야근', units: rep('bear wolf') }, { name: '특별 상여금', cheer: [2, 1] }] },
};
const LIST: Leader[] = ([
  // 신입 늑대, 까마귀, 족제비, 고양이, 여우, 늑대왕(호랑이)은 팀원 그림. 이름은 임시
  { id: 'rookie', name: '신입 늑대', bulk: 0, gang: rep('wolf kit'), style: '장난치듯 떼로 몰려온다.', deck: rep('kit*4 weasel*2 fox*2 wolf*2'), hello: '어, 양이다! 도시락이 걸어왔네?' },
  { id: 'crow', name: '까마귀 반장', bulk: 0, gang: rep('crow kit'), style: '하늘로 넘어와 양치기만 노린다.', deck: rep('kit*3 crow*5 weasel hedgehog'), hello: '삑. 여기부터 늑대왕배송 구역입니다. 통행증이요.' },
  { id: 'weasel', name: '족제비 타짜', bulk: -1, gang: rep('weasel fox'), style: '몸은 약하지만 때리고도 안 다친다.', deck: rep('kit*3 weasel*5 fox hedgehog'), hello: '한 판 하시죠. 지시면 양은 저희가 배송합니다. 밑장은 안 빼요.' },
  { id: 'cat', name: '졸린 고양이', bulk: 1, gang: rep('hedgehog*2 kitten'), style: '하품하며 버티다가 긴 다리로 두 번 찬다.', deck: rep('kit*3 hedgehog*4 toad cat*2'), hello: '…퇴근 10분 전인데요. 양만 두고 가 주세요.' },
  { id: 'fox', name: '여우 대도', bulk: 0, gang: rep('fox weasel'), style: '쓰러뜨릴수록 사나워지는 도둑 떼.', deck: rep('kit*3 fox*4 weasel*2 crow'), hello: '네 양, 이미 절반은 내 거야. 나머지도 줘.', trick: 'pack', trickLine: '얘들아, 짐 싸라. 몽땅 들고 튄다!' },
  { id: 'snake', name: '뱀 점쟁이', bulk: -2, gang: rep('snake toad'), style: '약골이지만 독니에 닿으면 큰 양도 쓰러진다.', deck: rep('kit*2 snake*4 toad*3 hedgehog owl'), hello: '점괘가 나왔쓰. 너는 오늘 진다쓰.' },
  { id: 'boar', name: '멧돼지 두목', bulk: 2, gang: rep('boar weasel'), style: '꾀는 없고 힘만 세다.', deck: rep('kit*3 boar*4 weasel*3 hedgehog'), hello: '으하하! 비켜 가는 법은 안 배웠다!' },
  { id: 'mary', name: '마담 메리', bulk: 0, gang: rep('owl fox'), style: '차를 마시며 체력을 되찾고 웃으며 버틴다.', deck: rep('kit*2 owl*2 fox*3 crow*3 cat'), hello: '어머, 이렇게 귀여운 손님이. 양은 두고 가렴.' },
  { id: 'bear', name: '껴안는 곰', bulk: 0, gang: rep('bear boar'), style: '크고 느린 덩치들. 초반이 기회다.', deck: rep('kit*2 bear*3 boar*3 hedgehog*3 toad'), hello: '와, 양이다! 안아 봐도 돼? 살살 할게. 아마도!', trick: 'roar', trickLine: '이제 진짜 꽉 안는다! 어흥!!' },
  { id: 'gate', name: '문지기 늑대', bulk: 2, gang: rep('toad wolf'), style: '막아서고 또 막아선다.', deck: rep('kit*2 toad*4 wolf*3 hedgehog*2 bear'), hello: '여기부터는 회원제입니다, 손님.' },
  { id: 'manager', name: '하이에나 과장님', bulk: -1, gang: rep('wolf weasel'), style: '부하를 계속 키운다. 오래 끌면 진다.', deck: rep('kit*3 wolf*4 weasel*3 fox owl'), hello: '퇴근은 이 양들만 정리하고 하겠네.' },
  // 늑대들의 왕이라 늑대왕이다. 늑대라고 한 적은 없다. 최종 보스는 호랑이(응태)
  { id: 'king', name: '늑대왕 호랑이', bulk: 0, gang: rep('wolf bear'), style: '서로 힘을 올려 주는 늑대 무리를 부린다.', deck: rep('kit*2 wolf*5 bear*2 owl snake*2 fox'), hello: '내가 늑대왕이다. 늑대들의 왕.', trick: 'steal', trickLine: '팔짱은 여기까지. 제일 통통한 놈, 내가 데려가마.' },
] as Omit<Leader, 'open' | 'heavy' | 'plan' | 'rage' | 'later'>[]).map(l => ({ ...l, ...(PLAN[l.id] ?? crew(l.gang[0], l.gang[1])) }));
export const LEADERS: Record<string, Leader> = Object.fromEntries(LIST.map(l => [l.id, l]));
/** 단계에 맞춰 세진 리더. 0은 처음 그대로 */
export const atStage = (l: Leader, stage: number): Leader => (l.later ?? []).slice(0, stage).reduce<Leader>((a, x) => ({ ...a, ...x }), l);
/** 첫 전투에서 늘 만나는 리더(임시로 고정, 응태). 뒤에서는 나오지 않는다 */
export const FIRST_FOE = 'rookie';
/** foes의 main은 자주, guest는 가끔 나온다. 첫 지역의 main은 팀원 그림이 있는 리더들이다(응태). elites는 새로 디자인할 때까지 쓰는 임시 얼굴이다(응태) */
interface Region { name: string; tint: string; foes: Cast; elites: readonly string[]; boss: string }
const ALL_REGIONS: readonly Region[] = [
  { name: '달맞이 초원', tint: 'meadow', foes: { main: ['crow', 'weasel', 'cat', 'fox'], guest: ['snake', 'boar'] }, elites: ['mary', 'gate', 'manager', 'bear'], boss: 'king' },
  { name: '안개 숲', tint: 'forest', foes: { main: ['snake', 'boar', 'mary'], guest: [] }, elites: ['snake', 'boar', 'mary'], boss: 'bear' },
  { name: '눈 덮인 고개', tint: 'snow', foes: { main: ['gate', 'manager', 'boar'], guest: [] }, elites: ['gate', 'manager', 'boar'], boss: 'fox' },
];
/** 그림이 없어 잠시 쉬는 리더: 마담 메리, 문지기 늑대(응태). 그림이 오면 여기서 이름을 빼면 다시 나온다 */
const RESTING: readonly string[] = ['mary', 'gate'];
const awake = (ids: readonly string[]): string[] => ids.filter(id => !RESTING.includes(id));
export const REGIONS: readonly Region[] = ALL_REGIONS.map(r => ({ ...r, foes: { main: awake(r.foes.main), guest: awake(r.foes.guest) }, elites: awake(r.elites) }));
/** 이번에 완성하는 지역 수. 3으로 바꾸면 만들어 둔 둘째, 셋째 지역까지 이어진다 */
export const PLAY_REGIONS: number = 1;
/** 지역마다 리더의 바탕 체력. 여기에 리더마다 다른 몸집(bulk)을 더한다. 첫 줄, 보스 바로 앞줄, 보스. 사이는 고르게 는다 */
export const FOE_HP = [[5, 9, 75], [9, 12, 15], [12, 15, 19]] as const;
/** 사나운 리더(엘리트)는 REGIONS의 elites에서 나온다. 체력이 더 많고, 먼저 깔린 하수인에 강한 짐승(heavy)을 하나 더 세운다 */
export const ELITE_HP = 1;
