// 모험 한 판: 지도, 덱, 체력(전투 뒤에도 이어진다), 짚(돈), 칸마다 일어나는 일.
import { FEED, ITEMS, RECRUITS, RELICS, SNACKS, STARTER, makeCard, type SnackId } from './cards';
import { MAX_PIP, PLAIN, diceOf } from './dice';
import { Battle } from './battle';
import { BOY, ELITE_HP, FIRST_FOE, FOE_HP, LEADERS, PLAY_REGIONS, REGIONS, atStage } from './leaders';
import { ROWS, drawMap, seat } from './map';
import { Rng } from './rng';
import { UNLOCKS, blank, isLocked, noteBattle, noteMeal } from './unlock';
import type { Card, ItemId, Loot, MapNode, NodeKind, RelicId, Tier } from './types';

export const MAX_ITEMS = 3;
/** 상인이 남겨 두는 양의 수, 한 마리 맡기는 값 */
export const MIN_DECK = 5, LEAVE_COST = 2;
/** 일반, 고급, 희귀가 나올 확률(%). road는 길과 보통 전투, elite는 사나운 리더, shop은 퀵 보따리상 */
type Odds = readonly [number, number, number];
export const ODDS: Record<'road' | 'elite' | 'shop', Odds> = { road: [60, 30, 10], elite: [35, 45, 20], shop: [30, 45, 25] };
/** 상인이 받는 값. 등급 차례 */
export const PRICES = { sheep: [3, 4, 6], relic: [5, 6, 8], item: [2, 3, 4] } as const;
/** 무릎 담요로 차는 체력 */
const BLANKET = 3;
/** 모닥불에서 쉬면 차는 체력, 보스를 넘으면 느는 최대 체력과 차는 체력 */
export const FIRE_REST = 12, BOSS_MAX = 3, BOSS_REST = 10;
/** 적이 한 단계 세지는 줄(0부터). 단계마다 나오는 하수인은 leaders.ts의 later */
export const STEPS: readonly number[] = [4, 8];
export const stageOf = (row: number): number => STEPS.filter(r => row >= r).length;
/** 미지의 칸에서 나오는 일. 같은 것이 여러 번이면 그만큼 자주 나온다 */
const SECRET: readonly NodeKind[] = ['feast', 'feast', 'feast', 'gift', 'gift', 'battle'];

export class Run {
  readonly rng: Rng;
  deck: Card[] = STARTER.map(makeCard);
  /** 소모 아이템. 전투에서 쓰면 사라진다 */
  items: ItemId[] = ['shears'];
  /** 유물. 배달이 끝날 때까지 이어진다 */
  relics: RelicId[] = [];
  /** 색연필로 음식 주사위의 면마다 더 그린 점 */
  readonly extra: number[][] = PLAIN.map(d => [...d]);
  hay = 0;
  /** 양치기의 체력. 전투가 끝나도 그대로 이어지고 0이 되면 모험이 끝난다 */
  hp = BOY.hp;
  maxHp = BOY.hp;
  region = 0;
  /** 몇 번째 배달인지. 지면 하나 는다. 이야기에만 쓴다 */
  trip = 1;
  map: MapNode[] = [];
  /** 지금 서 있는 칸. 지역에 막 들어서면 -1 */
  at = -1;
  fights = 0;
  /** 방금 이긴 전투 뒤에 힘을 낸 유물. 지도에서 알린다 */
  woke: RelicId[] = [];
  done: null | 'win' | 'lose' = null;

  readonly tally = blank();
  /** 이번 배달에서 새로 열린 양 */
  readonly opened: string[] = [];
  /** known: 지금까지 열린 양. 배달이 끝나도 남아서 다음 배달로 넘어간다 */
  constructor(readonly seed: number, readonly known: Set<string> = new Set()) { this.rng = new Rng(seed); this.buildMap(); }

  private buildMap(): void {
    const here = REGIONS[this.region]; this.at = -1; this.fights = 0; this.map = drawMap(this.rng); seat(this.map, this.rng, here.foes, here.elites);
    for (const n of this.map) if (n.kind === 'boss') n.foe = here.boss; else if (n.row === 0 && this.region === 0) n.foe = FIRST_FOE;
  }
  /** 지금 갈 수 있는 칸 */
  get open(): number[] { return this.at < 0 ? this.map.filter(n => n.row === 0).map(n => n.id) : this.map[this.at].next; }
  enter(id: number): MapNode { if (!this.open.includes(id)) throw new Error('갈 수 없는 칸'); this.at = id; const n = this.map[id]; if (n.kind === 'mystery') n.kind = this.rng.pick(SECRET); return n; }

  // ───── 전투 ─────
  /** 지금 선 칸의 리더와 싸운다. STEPS의 줄을 넘을 때마다 더 강한 하수인이 더 많이 나온다 */
  fight(kind: NodeKind): Battle {
    const n = this.map[this.at], foe = atStage(LEADERS[n.foe!], stageOf(n.row));
    // 비장의 수는 보통 전투에서는 쓰지 않는다
    return new Battle(this.deck, kind === 'elite' || kind === 'boss' ? foe : { ...foe, trick: undefined }, this.rng, kind === 'elite', this.hp, this.foeHp(n), this.maxHp, [...this.relics], this.extra.map(d => [...d]));
  }
  /** 이 칸 리더의 체력. 깊이 들어갈수록 커진다 */
  foeHp(n: MapNode): number { const [low, high, boss] = FOE_HP[this.region]; return n.kind === 'boss' ? boss : Math.round(low + (high - low) * n.row / (ROWS - 1)) + (n.kind === 'elite' ? ELITE_HP : 0) + LEADERS[n.foe!].bulk; }
  /** 전투 결과를 반영한다. 남은 체력을 그대로 들고 나온다. 돌려주는 값은 보상 창에 놓을 것, 졌으면 null */
  finish(b: Battle, kind: NodeKind): Loot | null {
    this.fights++; this.woke = []; noteBattle(this.tally, b);
    this.hp = Math.max(b.over?.win ? 1 : 0, b.p.hp); // 함께 쓰러지면 내가 이기고 1이 남는다
    if (!b.over?.win) { this.done = 'lose'; return null; }
    const odds = kind === 'elite' ? ODDS.elite : ODDS.road, loot: Loot = { hay: 2 + b.over.extra + (kind === 'elite' ? 3 : 0) + (kind === 'boss' ? 5 : 0), sheep: this.offers(odds), items: this.gifts(odds), relics: kind === 'elite' ? this.relicOffers(ODDS.elite) : [] };
    if (this.relics.includes('marker') && (loot.drew = this.drawPip())) this.woke.push('marker');
    if (this.relics.includes('blanket') && this.rest(BLANKET)) this.woke.push('blanket');
    if (kind === 'boss') { this.maxHp += BOSS_MAX; this.rest(BOSS_REST); if (this.region + 1 >= PLAY_REGIONS) this.done = 'win'; else { this.region++; this.buildMap(); } }
    return loot;
  }
  /** 체력을 채운다. 돌려주는 값은 실제로 찬 양 */
  rest(n: number = FIRE_REST): number { const d = Math.min(n, this.maxHp - this.hp); this.hp += d; return d; }

  // ───── 칸에서 하는 일 ─────
  /** 등급을 먼저 뽑고 그 등급에서 하나를 고르기를 n번 한다. 등급이 비면 낮은 쪽부터 가까운 등급에서 고른다 */
  private draws<T>(all: readonly T[], tier: (x: T) => Tier, odds: Odds, n = 3): T[] {
    const left = this.rng.shuffle([...all]), out: T[] = [];
    while (out.length < n && left.length) {
      const r = this.rng.int(100), t = r < odds[0] ? 0 : r < odds[0] + odds[1] ? 1 : 2, order = [t, t - 1, t + 1, t - 2, t + 2], at = order.map(k => left.findIndex(x => tier(x) === k)).find(i => i >= 0)!;
      out.push(...left.splice(at, 1));
    }
    return out;
  }
  /** 새 양 후보 셋 */
  offers(odds: Odds = ODDS.road): Card[] { return this.draws(RECRUITS.filter(c => !isLocked(c.id, this.known)), c => c.tier ?? 0, odds).map(c => makeCard(c.id)); }
  recruit(c: Card): void { this.deck.push(c); }
  canFeed(c: Card, k: SnackId): boolean { return c.hp + FEED[k].hp >= 1; }
  /** 간식을 먹여 키운다. 첫 번째는 안전하고 이어서 먹이면 절반은 배탈이 나서 달아난다 */
  feed(c: Card, k: SnackId, again: boolean): boolean {
    if (again && this.rng.next() < 0.5) { this.drop(c); this.tally.upset++; return false; }
    c.power += FEED[k].power; c.hp += FEED[k].hp; c.fed[k]++; noteMeal(this.tally, c, k === 0); return true;
  }
  /** 조건을 채워 방금 열린 양들. 부르면 바로 열린 것으로 친다 */
  unlock(): string[] { const got = UNLOCKS.filter(u => !this.known.has(u.id) && u.ok(this.tally)).map(u => u.id); got.forEach(id => this.known.add(id)); this.opened.push(...got); return got; }
  /** 상인에게 맡길 수 있는지. 양 떼가 너무 줄면 맡아 주지 않는다 */
  get canLeave(): boolean { return this.deck.length > MIN_DECK; }
  /** 소모 아이템 셋 */
  gifts(odds: Odds = ODDS.road): ItemId[] { return this.draws(Object.keys(ITEMS) as ItemId[], id => ITEMS[id].tier, odds); }
  /** 퀵 보따리상이 펼쳐 놓는 물건: 양 셋, 유물 셋, 소모 아이템 셋 */
  wares(): { sheep: Card[]; relics: RelicId[]; items: ItemId[] } { return { sheep: this.offers(ODDS.shop), relics: this.relicOffers(ODDS.shop), items: this.gifts(ODDS.shop) }; }
  /** 유물을 갖는다. 바로 힘을 내는 것이 있으면 무슨 일이 있었는지 한 줄로 돌려준다 */
  addRelic(id: RelicId): string { this.relics.push(id); return id === 'marker' ? this.drawPip() : ''; }
  /** 무작위 음식 주사위의 무작위 면에 점을 하나 더 그린다 */
  private drawPip(): string {
    const dice = diceOf(r => this.relics.includes(r), this.extra), free = dice.slice(0, 3).flatMap(d => d.faces.map((v, i) => ({ id: d.id, i, v })).filter(x => x.v < MAX_PIP)); if (!free.length) return '';
    const x = this.rng.pick(free); this.extra[x.id][x.i]++; return `{${SNACKS[x.id as SnackId]}} 주사위의 [${x.v}] 하나가 [${x.v + 1}]${[1, 3, 6].includes(x.v + 1) ? '이' : '가'} 됐다!`;
  }
  /** 아직 없는 유물 셋 */
  relicOffers(odds: Odds = ODDS.road): RelicId[] { return this.draws((Object.keys(RELICS) as RelicId[]).filter(r => !this.relics.includes(r)), r => RELICS[r].tier, odds); }
  addItem(id: ItemId): boolean { if (this.items.length >= MAX_ITEMS) return false; this.items.push(id); return true; }
  /** 배낭이 가득 찼을 때 i번째 아이템을 버리고 새것을 넣는다 */
  swapItem(i: number, id: ItemId): void { this.items[i] = id; }
  spend(n: number): boolean { if (this.hay < n) return false; this.hay -= n; return true; }
  drop(c: Card): void { this.deck = this.deck.filter(d => d !== c); }
}
