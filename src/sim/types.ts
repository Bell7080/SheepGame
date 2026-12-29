// 규칙 쪽 공용 타입. 화면(view)은 이 타입과 Ev만 보고 그린다.
import type { Combo, Rolled } from './dice';
export type Side = 'p' | 'e';
export type SigilId = 'pierce' | 'watch' | 'charge' | 'fly' | 'thick' | 'thorn' | 'venom' | 'fork' | 'grow' | 'lead' | 'brave'
  | 'chime' | 'call' | 'lull' | 'flock' | 'poke' | 'bomb' | 'split' | 'dream' | 'quake';

/** 간식 개수: 고구마, 감자, 옥수수 차례 */
export type Snacks = [number, number, number];
/** 부르는 값. any는 아무 간식이나 */
export interface Price { snacks: Snacks; any: number }

export interface CardDef {
  id: string; name: string; power: number; hp: number;
  /** 상대가 낼 때 드는 먹이. 점검용 봇이 값어치를 어림할 때도 쓴다 */
  cost: number;
  /** 양치기가 낼 때 드는 간식. 없으면 아무 간식 any개 */
  snacks?: Snacks;
  /** 아무 간식으로 부르는 양의 값. 적지 않으면 1 */
  any?: number;
  sigils?: readonly SigilId[];
  kind: 'sheep' | 'beast' | 'thing';
  /** 등급. 적지 않으면 일반 */
  tier?: Tier;
  /** 쓰임새 한 줄. 크게 보기와 도감에 쓴다 */
  note?: string;
  /** 원화에 붙는 한마디 */
  quip?: string;
}
/** 양 떼에 들어 있는 한 마리. 강화는 여기에 쌓인다. */
export interface Card { uid: number; id: string; power: number; hp: number; sigils: SigilId[];
  /** 지금까지 먹인 특식. 많이 먹을수록 뚱뚱하게 그린다 */
  fed: Snacks }
/** 판 위의 하수인 */
export interface Unit { uid: number; id: string; power: number; hp: number; maxHp: number; sigils: SigilId[]; side: Side; fed: Snacks;
  shield: boolean;
  /** 이번 돌격에서 들이받을 횟수. 나온 차례에도 돌격한다 */
  acts: number;
  /** 쓰러지면 owner의 양 떼로 돌아갈 카드. 불려 나온 아기 양 등은 없다 */
  card?: Card; owner: Side;
  /** 이번 차례에 손에서 내면서 치른 간식. 돌격하면 지워진다 */
  paid?: Snacks;
  /** 합친 마리 수. 합치지 않았으면 1 */
  n: number;
  /** 합칠 때 들어온 양들의 카드. 쓰러지면 card와 함께 돌아간다 */
  packed: Card[] }
/** 리더도 공격 대상이라 번호를 갖는다 */
export const LEADER: Record<Side, number> = { p: -1, e: -2 };

/** 소모 아이템. 전투에서 한 번 쓰면 사라진다 */
export type ItemId = 'shears' | 'pebble' | 'whistle' | 'pouch' | 'hourglass' | 'scarecrow' | 'salt' | 'yarn' | 'yams' | 'spuds' | 'cobs' | 'token'
  | 'lunch' | 'lid' | 'coffee' | 'pepper' | 'parcel' | 'bandage';
/** 유물. 갖고만 있어도 배달이 끝날 때까지 힘을 낸다 */
export type RelicId = 'coin' | 'spoon' | 'sticks' | 'patch' | 'marker' | 'clover' | 'honey' | 'boot' | 'crook' | 'popgun' | 'basket' | 'twins' | 'comb' | 'blanket' | 'rainbow' | 'woolly' | 'stroller' | 'rope' | 'cracker';
/** 등급: 0 일반, 1 고급, 2 희귀. 양, 유물, 소모 아이템이 함께 쓴다 */
export type Tier = 0 | 1 | 2;
/** 보스가 체력 절반 밑으로 내려가면 한 번 쓰는 비장의 수 */
export type TrickId = 'steal' | 'roar' | 'pack';
/** bulk는 층의 바탕 체력에 더하는 값, gang은 대표로 보여 줄 짐승, style은 싸우는 버릇 한 줄 */
/** 적 리더가 자기 차례마다 차례로 벌이는 일. 다음에 할 일은 내 차례 동안 미리 보인다 */
export interface Wave { name: string; /** 한꺼번에 나오는 하수인 */ units?: readonly string[]; /** 적 하수인 모두가 얻는 힘과 체력 */ cheer?: readonly [number, number]; heal?: number; draw?: number }
export interface Leader { id: string; name: string; bulk: number; gang: readonly string[]; style: string; deck: readonly string[]; hello: string; trick?: TrickId; trickLine?: string
  /** 전투가 시작될 때 먼저 깔려 있는 하수인 */
  open: readonly string[];
  /** 사나운 리더일 때 더 세우는 강한 하수인 */
  heavy: string;
  /** 차례마다 돌아가며 하는 일 */
  plan: readonly Wave[];
  /** 지도의 중턱과 끝자락에서 바뀌는 점. 아래 단계를 덮어쓴다 */
  later?: readonly Partial<Pick<Leader, 'open' | 'heavy' | 'plan'>>[];
  /** 보스가 비장의 수를 쓴 뒤부터 plan 대신 돌아가며 하는 일 */
  rage?: readonly Wave[] }

/** 전투에서 일어난 일. 순서대로 재생하면 화면이 된다. 모르는 종류는 무시한다. */
export type Ev =
  | { t: 'turn'; side: Side; n: number }
  /** 내 간식 주머니가 달라졌다. got은 이번에 받은 간식 */
  | { t: 'snack'; now: Snacks; got?: number[] }
  /** 주사위를 굴렸다. got은 주머니에 실제로 들어간 간식, only면 그 주사위만 더 굴린 것 */
  | { t: 'roll'; dice: Rolled[]; got: number[]; now: Snacks; double: boolean; only: boolean; combo: Combo }
  /** 유물이 힘을 냈다 */
  | { t: 'relic'; id: RelicId }
  /** 상대의 먹이 */
  | { t: 'food'; now: number; max: number }
  | { t: 'draw'; side: Side; card: Card }
  /** 우리가 꽉 차서 못 데려온 양 */
  | { t: 'burn'; side: Side; card: Card }
  /** 쓰러졌던 양들이 양 떼로 돌아온다 */
  | { t: 'recycle'; side: Side; n: number }
  /** 손에서 나온 하수인 */
  | { t: 'play'; side: Side; unit: Unit; at: number; card: Card }
  /** 효과로 나온 하수인 */
  | { t: 'summon'; side: Side; unit: Unit; at: number }
  /** 종이 울리고 한쪽 하수인들이 왼쪽부터 돌격한다 */
  /** 적 리더가 이번 차례의 일을 벌인다. 뒤이어 summon, buff 등이 온다 */
  | { t: 'wave'; name: string }
  | { t: 'rush'; side: Side }
  | { t: 'move'; uid: number; to: number }
  /** 같은 양 둘이 uid 자리에서 하나가 된다. from은 판에서 합쳐진 양, card는 손에서 바로 합쳐진 양 */
  | { t: 'merge'; uid: number; unit: Unit; from?: number; card?: Card }
  | { t: 'attack'; uid: number; target: number }
  | { t: 'poke'; uid: number; target: number }
  | { t: 'burst'; uid: number }
  /** 땅 구르기. 뒤이어 상대 하수인마다 hurt가 온다 */
  | { t: 'quake'; uid: number }
  | { t: 'hurt'; uid: number; hp: number; dmg: number }
  | { t: 'heal'; uid: number; hp: number; n: number }
  | { t: 'shield'; uid: number }
  | { t: 'buff'; uid: number; unit: Unit }
  | { t: 'die'; uid: number; side: Side }
  | { t: 'back'; uid: number; card: Card }
  /** 하수인이 주인(side)의 손으로 돌아간다. 손이 차 있거나 카드가 없으면 kept가 false */
  | { t: 'return'; uid: number; side: Side; card?: Card; kept: boolean; /** 내가 내기를 무른 것 */ undo?: boolean }
  | { t: 'item'; id: ItemId }
  | { t: 'freeze' }
  | { t: 'phase'; id: TrickId; line: string }
  /** 내 하수인이 상대 편으로 넘어간다 */
  | { t: 'turncoat'; uid: number; at: number }
  | { t: 'cold'; dmg: number }
  | { t: 'over'; win: boolean; extra: number };

/** 이긴 뒤 보상 창에 오르는 것. 먹이 주기는 늘 있다 */
export interface Loot { hay: number; /** 새 양 후보 셋 */ sheep: Card[]; items: ItemId[]; relics: RelicId[]; /** 색연필이 고친 눈을 알리는 한 줄 */ drew?: string }

export type NodeKind = 'battle' | 'elite' | 'boss' | 'fire' | 'feast' | 'shop' | 'gift' | 'mystery';
/** foe: 전투 칸에서 기다리는 적 리더 */
export interface MapNode { id: number; row: number; x: number; kind: NodeKind; next: number[]; foe?: string }
