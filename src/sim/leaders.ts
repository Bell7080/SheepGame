// 지역과 적 리더. 전투 칸마다 리더 한 명이 기다린다. 첫 지역의 리더는 늑대왕이 사장인 경쟁 회사 '늑대왕배송'의 직원들이다.
import type { Leader } from './types';

export const BOY = { id: 'boy', name: '양치기 소년', hp: 20 };
const rep = (s: string): string[] => s.split(' ').flatMap(x => { const [id, n] = x.split('*'); return Array<string>(Number(n ?? 1)).fill(id); });

/** 하는 일을 따로 적지 않은 리더(둘째, 셋째 지역)의 기본 */
const crew = (heavy: string, mate: string): Pick<Leader, 'open' | 'heavy' | 'plan'> => ({ open: ['kit', 'kit'], heavy, plan: [{ name: '떼로 나오기', units: ['kit', 'kit'] }, { name: '기합 넣기', cheer: [1, 0] }, { name: '덩치 부르기', units: [mate] }] });
const PLAN: Record<string, Pick<Leader, 'open' | 'heavy' | 'plan' | 'rage'>> = {
  rookie: { open: rep('pup*2'), heavy: 'wolf', plan: [{ name: '같이 놀자!', units: rep('pup kit') }, { name: '메롱', cheer: [1, 0] }, { name: '친구 불러오기', units: rep('pup*2 kit') }] },
  crow: { open: rep('chick*2'), heavy: 'owl', plan: [{ name: '까악까악', units: rep('chick*2') }, { name: '구령 맞추기', cheer: [1, 0] }, { name: '순찰조 투입', units: rep('chick crow') }] },
  weasel: { open: rep('ferret*2'), heavy: 'fox', plan: [{ name: '판돈 올리기', units: rep('ferret*2') }, { name: '밑장 확인', draw: 1 }, { name: '올인', units: rep('ferret weasel ferret') }] },
  cat: { open: rep('hoglet kitten'), heavy: 'cat', plan: [{ name: '우르르', units: rep('kitten*2') }, { name: '하품', heal: 2, units: rep('hoglet') }, { name: '우르르르', units: rep('kitten*3') }] },
  // 하수인을 지나 바로 들어오는 재촉 전화 때문에 오래 끌 수 없다. 언제 오는지는 한 차례 전에 보인다
  king: { open: rep('pup*2 wolf'), heavy: 'wolf', plan: [{ name: '새벽 배송조', units: rep('pup*3') }, { name: '재촉 전화', hit: 4 }, { name: '당일 배송', units: rep('wolf*2') }, { name: '단체 출근', units: rep('pup*3'), hit: 3 }],
    rage: [{ name: '별점 테러', hit: 5 }, { name: '전 직원 야근', units: rep('wolf*2'), hit: 3 }] },
};
const LIST: Leader[] = ([
  // 팀원 그림. 이름과 재주는 임시
  { id: 'rookie', name: '신입 늑대', bulk: 0, talent: 'copy', gang: rep('wolf kit'), style: '장난치듯 떼로 몰려오고 양을 슬쩍 따라 한다.', deck: rep('kit*4 weasel*2 fox*2 wolf*2'), hello: '어, 양이다! 도시락이 걸어왔네?' },
  { id: 'crow', name: '까마귀 반장', bulk: 0, talent: 'peck', gang: rep('crow kit'), style: '하늘로 넘어와 양치기만 노린다.', deck: rep('kit*3 crow*5 weasel hedgehog'), hello: '삑. 여기부터 늑대왕배송 구역입니다. 통행증이요.' },
  { id: 'weasel', name: '족제비 타짜', bulk: -1, talent: 'deal', gang: rep('weasel fox'), style: '몸은 약하지만 때리고도 안 다친다.', deck: rep('kit*3 weasel*5 fox hedgehog'), hello: '한 판 하시죠. 지시면 양은 저희가 배송합니다. 밑장은 안 빼요.' },
  { id: 'cat', name: '다리 긴 고양이', bulk: 1, talent: 'nap', gang: rep('hedgehog cat'), style: '느긋하게 버티다가 긴 다리로 두 번 찬다.', deck: rep('kit*3 hedgehog*4 toad cat*2'), hello: '…퇴근 10분 전인데요. 양만 두고 가 주세요.' },
  { id: 'fox', name: '여우 대도', bulk: 0, talent: 'copy', gang: rep('fox weasel'), style: '쓰러뜨릴수록 사나워지는 도둑 떼.', deck: rep('kit*3 fox*4 weasel*2 crow'), hello: '네 양, 이미 절반은 내 거야. 나머지도 줘.', trick: 'pack', trickLine: '얘들아, 짐 싸라. 몽땅 들고 튄다!' },
  { id: 'snake', name: '뱀 점쟁이', bulk: -2, talent: 'brew', gang: rep('snake toad'), style: '약골이지만 독니에 닿으면 큰 양도 쓰러진다.', deck: rep('kit*2 snake*4 toad*3 hedgehog owl'), hello: '점괘가 나왔쓰. 너는 오늘 진다쓰.' },
  { id: 'boar', name: '멧돼지 두목', bulk: 2, talent: 'snort', gang: rep('boar weasel'), style: '꾀는 없고 힘만 세다.', deck: rep('kit*3 boar*4 weasel*3 hedgehog'), hello: '으하하! 비켜 가는 법은 안 배웠다!' },
  { id: 'mary', name: '마담 메리', bulk: 0, talent: 'charm', gang: rep('owl fox'), style: '힘을 빼앗고 머리 위로 넘어온다.', deck: rep('kit*2 owl*2 fox*3 crow*3 cat'), hello: '어머, 이렇게 귀여운 손님이. 양은 두고 가렴.' },
  { id: 'bear', name: '잠 못 드는 곰', bulk: 0, talent: 'toss', gang: rep('bear boar'), style: '크고 느린 덩치들. 초반이 기회다.', deck: rep('kit*2 bear*3 boar*3 hedgehog*3 toad'), hello: '사흘째 못 잤어. 매애 소리 한 번만 더 내 봐.', trick: 'roar', trickLine: '시끄러워어어어!!' },
  { id: 'gate', name: '문지기 늑대', bulk: 2, talent: 'bolt', gang: rep('toad wolf'), style: '막아서고 또 막아선다.', deck: rep('kit*2 toad*4 wolf*3 hedgehog*2 bear'), hello: '여기부터는 회원제입니다, 손님.' },
  { id: 'manager', name: '늑대 과장님', bulk: -1, talent: 'overtime', gang: rep('wolf weasel'), style: '부하를 계속 키운다. 오래 끌면 진다.', deck: rep('kit*3 wolf*4 weasel*3 fox owl'), hello: '퇴근은 이 양들만 정리하고 하겠네.' },
  { id: 'king', name: '늑대왕', bulk: 0, talent: 'howl', gang: rep('wolf bear'), style: '서로 힘을 올려 주는 늑대 무리.', deck: rep('kit*2 wolf*5 bear*2 owl snake*2 fox'), hello: '늑대왕배송 사장입니다. 그 양, 저희가 가로채겠습니다.', trick: 'steal', trickLine: '제일 통통한 한 마리, 저희 쪽으로 접수했습니다.' },
] as Omit<Leader, 'open' | 'heavy' | 'plan' | 'rage'>[]).map(l => ({ ...l, ...(PLAN[l.id] ?? crew(l.gang[0], l.gang[1])) }));
export const LEADERS: Record<string, Leader> = Object.fromEntries(LIST.map(l => [l.id, l]));
/** 첫 전투에서 늘 만나는 리더(임시로 고정, 응태). 뒤에서는 나오지 않는다 */
export const FIRST_FOE = 'rookie';
export const REGIONS = [
  { name: '달맞이 초원', tint: 'meadow', foes: ['crow', 'weasel', 'cat'], boss: 'king' },
  { name: '안개 숲', tint: 'forest', foes: ['snake', 'boar', 'mary'], boss: 'bear' },
  { name: '눈 덮인 고개', tint: 'snow', foes: ['gate', 'manager', 'boar'], boss: 'fox' },
] as const;
/** 이번에 완성하는 지역 수. 3으로 바꾸면 만들어 둔 둘째, 셋째 지역까지 이어진다 */
export const PLAY_REGIONS: number = 1;
/** 지역마다 리더의 바탕 체력. 여기에 리더마다 다른 몸집(bulk)을 더한다. 첫 줄, 보스 바로 앞줄, 보스. 사이는 고르게 는다 */
export const FOE_HP = [[8, 22, 80], [9, 12, 15], [12, 15, 19]] as const;
/** 사나운 리더는 체력이 더 많고, 먼저 깔린 하수인에 강한 짐승(heavy)을 하나 더 세운다 */
export const ELITE_HP = 1;
