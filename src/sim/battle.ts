// 리더 대 리더 전투. 화면을 모른다. 행동을 하면 일어난 일(Ev)을 돌려준다.
import { BASKET_MAX, CARDS, SNACK_MAX, TALENT_COST, TALENT_PRICE, TARGET, DRAW_PRICE, canPay, costOf, makeCard, newUid, pay, priceOf, total } from './cards';
import { BOY } from './leaders';
import type { Rng } from './rng';
import { LAMB, PLAIN, RAINBOW, cast, combo, diceOf, type Die, type Extra, type Rolled } from './dice';
import { LEADER, type Card, type Ev, type ItemId, type Leader, type RelicId, type Side, type Price, type SigilId, type Snacks, type TalentId, type Unit, type Wave } from './types';

export const MAX_BOARD = 6, MAX_HAND = 8, MAX_FOOD = 6;
/** 이 차례부터 양쪽 리더가 추위에 떤다. 끝나지 않는 전투를 막는다 */
const COLD_AT = 14;
/** 양치기는 snacks로, 적 리더는 차례마다 하나씩 느는 food로 값을 치른다 */
export interface Camp { hp: number; maxHp: number; snacks: Snacks; food: number; maxFood: number; deck: Card[]; hand: Card[]; gone: Card[]; board: Unit[]; talent: TalentId; ready: boolean }
export type Act = { k: 'play'; card: number; at: number } | { k: 'move'; uid: number; to: number } | { k: 'talent' } | { k: 'fetch' }
  /** 손의 양(card)이나 판의 양(uid)을 판의 같은 양 onto에 합친다 */
  | { k: 'stack'; card: number; onto: number } | { k: 'merge'; uid: number; onto: number };
const other = (s: Side): Side => (s === 'p' ? 'e' : 'p');

/** 한 번 돌격할 때 들이받는 횟수 */
const runs = (sigils: readonly SigilId[]): number => (sigils.includes('fork') ? 2 : 1);

export class Battle {
  readonly p: Camp; readonly e: Camp;
  turn = 0; side: Side = 'p';
  over: null | { win: boolean; extra: number } = null;
  tricked = false; private rageAt = 0; private frozen = false;
  /** 갈고리 지팡이를 이번 차례에 썼는가 */
  private hooked = true;
  private ev: Ev[] = [];
  /** 새 양을 여는 조건에 쓰는 기록: 종을 칠 때 함께 선 아기 양 수, 돌격 한 번에 깎은 리더 체력 */
  readonly feat = { lambs: 0, blow: 0 };

  constructor(deck: readonly Card[], readonly foe: Leader, private rng: Rng, readonly elite = false, hp: number = BOY.hp, foeHp = 10, maxHp = hp, readonly relics: readonly RelicId[] = [], readonly extra: Extra = PLAIN, from?: Battle) {
    if (from) {
      const camp = (c: Camp): Camp => ({ ...c, snacks: [...c.snacks], deck: [...c.deck], hand: [...c.hand], gone: [...c.gone], board: c.board.map(u => ({ ...u, sigils: [...u.sigils], packed: [...u.packed] })) });
      this.p = camp(from.p); this.e = camp(from.e); this.turn = from.turn; this.side = from.side; this.over = from.over; this.tricked = from.tricked; this.rageAt = from.rageAt; this.frozen = from.frozen; this.hooked = from.hooked; return;
    }
    const camp = (hp: number, maxHp: number, cards: readonly Card[], talent: TalentId): Camp => ({ hp, maxHp, snacks: [0, 0, 0], food: 0, maxFood: 0, deck: rng.shuffle([...cards]), hand: [], gone: [], board: [], talent, ready: true });
    this.p = camp(hp, maxHp, deck, 'baa'); this.e = camp(foeHp, foeHp, foe.deck.map(makeCard), foe.talent);
  }
  clone(): Battle { return new Battle([], this.foe, this.rng.clone(), this.elite, 0, 0, 0, this.relics, this.extra, this); }
  has(r: RelicId): boolean { return this.relics.includes(r); }
  get snackMax(): number { return this.has('basket') ? BASKET_MAX : SNACK_MAX; }
  camp(s: Side): Camp { return s === 'p' ? this.p : this.e; }
  find(uid: number): Unit | undefined { return this.p.board.find(u => u.uid === uid) ?? this.e.board.find(u => u.uid === uid); }
  powerOf(u: Unit): number {
    const row = this.camp(u.side).board, i = row.indexOf(u);
    return Math.max(0, u.power + [row[i - 1], row[i + 1]].filter(n => n?.sigils.includes('lead')).length);
  }

  // ───── 할 수 있는 일 ─────
  private afford(s: Side, p: Price, food: number): boolean { const m = this.camp(s); return s === 'p' ? canPay(m.snacks, p) : m.food >= food; }
  private charge(s: Side, p: Price, food: number): void {
    const m = this.camp(s); if (s === 'p') { m.snacks = pay(m.snacks, p); this.pocket(); } else { m.food -= food; this.ev.push({ t: 'food', now: m.food, max: m.maxFood }); }
  }
  canPlay(c: Card): boolean { const m = this.camp(this.side); return !this.over && this.afford(this.side, priceOf(c), costOf(c)) && m.board.length < MAX_BOARD; }
  /** 손의 양을 판의 같은 양에 바로 합칠 수 있는가. 자리가 없어도 된다 */
  canStack(c: Card, onto?: Unit): boolean { return !this.over && this.side === 'p' && this.afford('p', priceOf(c), costOf(c)) && this.p.board.some(u => u.id === c.id && (!onto || u === onto)); }
  /** 간식으로 양 떼에서 한 마리를 더 데려올 수 없는 까닭. 되면 빈 글 */
  get fetchBlock(): string {
    const m = this.p; if (this.over || this.side !== 'p') return '내 차례가 아니다.';
    return !canPay(m.snacks, DRAW_PRICE) ? '간식이 모자란다.' : m.hand.length >= MAX_HAND ? '손이 가득 찼다.' : !m.deck.length && !m.gone.length ? '남은 양이 없다.' : '';
  }
  canTalent(): boolean { const m = this.camp(this.side); return !this.over && m.ready && this.afford(this.side, TALENT_PRICE, TALENT_COST) && !(['baa', 'howl'].includes(m.talent) && m.board.length >= MAX_BOARD) && !(['brew', 'snort', 'bolt', 'overtime'].includes(m.talent) && !m.board.length) && !(m.talent === 'charm' && !this.camp(other(this.side)).board.length); }
  /** 돌격할 때 들이받을 상대: 막아서는 하수인, 없으면 맨 왼쪽 하수인, 그마저 없으면 리더 */
  aim(u: Unit): number {
    const foe = other(u.side), row = this.camp(foe).board; if (u.sigils.includes('fly') || !row.length) return LEADER[foe];
    return (row.find(f => f.sigils.includes('watch')) ?? row[0]).uid;
  }

  // ───── 행동 ─────
  start(): Ev[] {
    return this.log(() => {
      for (const s of ['p', 'e'] as const) for (let i = 0; i < 3; i++) this.draw(s);
      // 적은 먼저 판을 깔고 기다린다. 사나운 리더는 강한 짐승을 하나 더 세운다
      for (const id of [...this.foe.open, ...(this.elite ? [this.foe.heavy] : [])]) this.put('e', id, this.e.board.length);
      if (this.has('basket')) { this.ev.push({ t: 'relic', id: 'basket' }); this.earn([0, 1, 2]); }
      this.begin('p');
    });
  }
  /** 지금 굴리는 주사위들. 유물이 눈을 바꾸거나 주사위를 더한다 */
  get dice(): Die[] { return diceOf(r => this.has(r), this.extra); }
  /** 갈고리 지팡이로 주사위 하나를 더 굴릴 수 있는가 */
  canHook(): boolean { return !this.over && this.side === 'p' && !this.hooked && this.has('crook'); }
  /** 음식 주사위 하나를 골라 한 번 더 굴린다 */
  hook(kind: 0 | 1 | 2): Ev[] {
    return this.log(() => { if (!this.canHook()) throw new Error('더 굴릴 수 없다'); this.hooked = true; this.ev.push({ t: 'relic', id: 'crook' }); this.toss([this.dice[kind]], true); this.settle(); });
  }
  play(c: Card, at: number): Ev[] {
    return this.log(() => {
      if (!this.canPlay(c)) throw new Error('낼 수 없다'); const s = this.side, m = this.camp(s);
      m.hand.splice(m.hand.indexOf(c), 1); this.charge(s, priceOf(c), costOf(c));
      const u = this.put(s, c.id, at, c)!; for (const k of c.sigils) this.enter(u, k); this.settle();
    });
  }
  /** 손의 양을 내면서 판의 같은 양에 합친다. 값과 나설 때 효과는 그냥 낼 때와 같다 */
  stack(c: Card, onto: number): Ev[] {
    return this.log(() => {
      const u = this.p.board.find(x => x.uid === onto); if (!u || !this.canStack(c, u)) throw new Error('합칠 수 없다');
      this.p.hand.splice(this.p.hand.indexOf(c), 1); this.charge('p', priceOf(c), costOf(c)); this.join(u, this.unitOf('p', c.id, c), { card: c });
      for (const k of c.sigils) this.enter(u, k); this.settle();
    });
  }
  /** 판 위의 같은 양 둘을 onto 자리에서 하나로 합친다. 값은 들지 않는다 */
  merge(uid: number, onto: number): Ev[] {
    return this.log(() => {
      const row = this.p.board, a = row.find(x => x.uid === uid), u = row.find(x => x.uid === onto); if (this.over || this.side !== 'p' || !a || !u || a === u || a.id !== u.id) throw new Error('합칠 수 없다');
      row.splice(row.indexOf(a), 1); this.join(u, a, { from: uid });
    });
  }
  /** 간식을 내고 양 떼에서 한 마리를 더 데려온다 */
  fetch(): Ev[] { return this.log(() => { if (this.fetchBlock) throw new Error('데려올 수 없다'); this.charge('p', DRAW_PRICE, 0); this.draw('p'); }); }
  /** 내 하수인을 줄의 to번째 자리로 옮긴다. 값은 들지 않는다 */
  move(uid: number, to: number): Ev[] {
    return this.log(() => {
      const row = this.camp(this.side).board, i = row.findIndex(u => u.uid === uid); if (i < 0 || this.over) throw new Error('옮길 수 없다');
      const [u] = row.splice(i, 1); to = Math.max(0, Math.min(row.length, to)); row.splice(to, 0, u); this.ev.push({ t: 'move', uid, to });
    });
  }
  talent(): Ev[] {
    return this.log(() => {
      if (!this.canTalent()) throw new Error('재주를 쓸 수 없다'); const s = this.side, m = this.camp(s), f = this.camp(other(s)); m.ready = false; this.charge(s, TALENT_PRICE, TALENT_COST);
      const best = (row: Unit[]) => row.reduce<Unit | undefined>((a, u) => (!a || this.powerOf(u) > this.powerOf(a) ? u : a), undefined), mark = (target?: number) => this.ev.push({ t: 'talent', side: s, id: m.talent, target });
      const buff = (u: Unit | undefined, fn: (u: Unit) => void) => { mark(u?.uid); if (u) { fn(u); this.glow(u); } };
      switch (m.talent) {
        case 'baa': mark(); this.put(s, 'lamb', m.board.length); break;
        case 'howl': mark(); this.put(s, 'kit', m.board.length); break;
        case 'peck': { const t = this.rng.pick([...f.board.map(u => u.uid), LEADER[other(s)]]); mark(t); this.strike(t, 1); break; }
        case 'deal': mark(); this.draw(s); break;
        case 'nap': mark(); this.heal(s, 3); break;
        case 'copy': { mark(); const pool = [...f.deck, ...f.hand, ...f.gone]; if (pool.length) this.take(s, { ...this.rng.pick(pool), uid: newUid() }); break; }
        case 'brew': buff(this.rng.pick(m.board), u => { if (!u.sigils.includes('venom')) u.sigils.push('venom'); }); break;
        case 'snort': buff(this.rng.pick(m.board), u => { u.power += 2; }); break;
        case 'charm': buff(best(f.board), u => { u.power = Math.max(0, u.power - 2); }); break;
        case 'toss': { mark(); const l = [...f.board]; if (l.length) this.hit(this.rng.pick(l), 2); else this.hitLeader(other(s), 1); break; }
        case 'bolt': buff(this.rng.pick(m.board), u => { u.shield = true; }); break;
        case 'overtime': buff(this.rng.pick(m.board), u => { u.power++; u.hp++; u.maxHp++; }); break;
      }
      this.settle();
    });
  }
  /** 지금 이 아이템을 못 쓰는 까닭. 쓸 수 있으면 빈 글 */
  itemBlock(id: ItemId): string {
    if (TARGET[id] === 'foe' && !this.e.board.length) return '고를 적 하수인이 없다.';
    if (TARGET[id] === 'ally' && !this.p.board.length) return '먼저 양을 판에 세운다.';
    if ((id === 'whistle' || id === 'scarecrow') && this.p.board.length >= MAX_BOARD) return '판이 가득 찼다.';
    if (id === 'salt' && !this.p.board.length) return '먼저 양을 판에 세운다.';
    if (id === 'bandage' && this.p.hp >= this.p.maxHp) return '체력이 가득하다.';
    if (['yams', 'spuds', 'cobs', 'pouch', 'token'].includes(id) && total(this.p.snacks) >= this.snackMax) return '간식 주머니가 가득 찼다.';
    return '';
  }
  /** target은 TARGET에 따라 고른 하수인 */
  useItem(id: ItemId, target = 0): Ev[] {
    return this.log(() => {
      if (this.over || this.itemBlock(id)) throw new Error('쓸 수 없는 아이템');
      const m = this.p, u = this.find(target); if (TARGET[id] && u?.side !== (TARGET[id] === 'foe' ? 'e' : 'p')) throw new Error('고를 수 없는 하수인'); this.ev.push({ t: 'item', id });
      switch (id) {
        case 'shears': u!.hp = 0; u!.shield = false; break;
        case 'lunch': u!.power += 2; u!.hp += 2; u!.maxHp += 2; this.glow(u!); break;
        case 'lid': u!.shield = true; this.glow(u!); break;
        case 'coffee': u!.acts++; this.glow(u!); break;
        case 'pepper': u!.power = Math.max(0, u!.power - 3); this.glow(u!); break;
        case 'parcel': this.sendBack(u!); break;
        case 'bandage': this.heal('p', 5); break;
        case 'pebble': this.hitLeader('e', 4); break;
        case 'whistle': this.put('p', 'lamb', m.board.length); this.put('p', 'lamb', m.board.length); break;
        case 'pouch': this.earn([0, 1, 2]); break;
        case 'yams': this.earn([0, 0]); break;
        case 'spuds': this.earn([1, 1]); break;
        case 'cobs': this.earn([2, 2]); break;
        case 'token': this.toss(this.dice); break;
        case 'hourglass': this.frozen = true; this.ev.push({ t: 'freeze' }); break;
        case 'scarecrow': this.put('p', 'scarecrow', m.board.length); break;
        case 'salt': for (const u of m.board) { u.power++; this.glow(u); } break;
        case 'yarn': this.draw('p'); this.draw('p'); break;
      }
      this.settle();
    });
  }
  /** 내 차례를 마친다. 상대 차례가 다 지나고 다시 내 차례가 될 때까지의 일을 돌려준다. */
  end(): Ev[] {
    const before = this.e.hp; this.feat.lambs = Math.max(this.feat.lambs, this.p.board.reduce((n, u) => n + (u.id === 'lamb' ? u.n : 0), 0));
    const out: Ev[] = this.rush(); this.feat.blow = Math.max(this.feat.blow, before - this.e.hp); if (!this.over) out.push(...this.log(() => this.begin('e')));
    for (let n = 0; n < 40 && !this.over; n++) { const a = think(this); if (!a) break; out.push(...this.act(a)); }
    if (!this.over) out.push(...this.log(() => this.pair()), ...this.rush());
    if (!this.over) out.push(...this.log(() => { this.frozen = false; this.begin('p'); }));
    return out;
  }
  /** 지금 차례인 쪽이 왼쪽부터 한 마리씩 들이받는다 */
  rush(): Ev[] {
    return this.log(() => {
      const row = [...this.camp(this.side).board]; if (this.side === 'e' && this.frozen || !row.some(u => u.acts > 0 && this.powerOf(u) > 0)) return;
      this.ev.push({ t: 'rush', side: this.side });
      for (const u of row) while (!this.over && u.acts > 0 && u.hp > 0 && u.side === this.side && this.powerOf(u) > 0) this.ram(u);
    });
  }
  /** 지금 종을 치면 어떻게 될지 미리 본다. 이 전투는 바뀌지 않는다 */
  forecast(): Battle { const b = this.clone(); b.rush(); return b; }
  act(a: Act): Ev[] { return a.k === 'play' ? this.play(this.camp(this.side).hand.find(c => c.uid === a.card)!, a.at) : a.k === 'stack' ? this.stack(this.p.hand.find(c => c.uid === a.card)!, a.onto) : a.k === 'merge' ? this.merge(a.uid, a.onto) : a.k === 'move' ? this.move(a.uid, a.to) : a.k === 'fetch' ? this.fetch() : this.talent(); }
  /** 할 수 있는 일을 모두 늘어놓는다. 적 리더는 줄을 고르지 않고 오른쪽 끝에 세우기만 한다 */
  acts(): Act[] {
    const m = this.camp(this.side), out: Act[] = [], seen = new Set<string>();
    for (const c of m.hand) { const key = `${c.id},${c.power},${c.hp},${c.sigils}`; if (seen.has(key) || !this.canPlay(c)) continue; seen.add(key); for (let at = this.side === 'p' ? 0 : m.board.length; at <= m.board.length; at++) out.push({ k: 'play', card: c.uid, at }); }
    if (this.side === 'p') m.board.forEach((u, i) => { for (let to = 0; to < m.board.length; to++) if (to !== i) out.push({ k: 'move', uid: u.uid, to }); });
    if (this.side === 'p') {
      for (const u of m.board) { for (const c of m.hand) if (this.canStack(c, u)) out.push({ k: 'stack', card: c.uid, onto: u.uid }); for (const a of m.board) if (a !== u && a.id === u.id) out.push({ k: 'merge', uid: a.uid, onto: u.uid }); }
      if (!this.fetchBlock) out.push({ k: 'fetch' });
    }
    if (this.canTalent()) out.push({ k: 'talent' });
    return out;
  }

  // ───── 안쪽 ─────
  private log(fn: () => void): Ev[] { const keep = this.ev; this.ev = []; fn(); const out = this.ev; this.ev = keep; return out; }
  /** 한 번 들이받는다. 하수인끼리는 서로 힘만큼 다치고, 상대를 쓰러뜨리고 남은 힘은 리더에게 간다 */
  private ram(u: Unit): void {
    const foe = other(u.side), target = this.aim(u), v = this.find(target), p = this.powerOf(u); u.acts--; this.ev.push({ t: 'attack', uid: u.uid, target });
    if (!v) this.hitLeader(foe, p);
    else {
      const back = u.sigils.includes('charge') ? 0 : this.powerOf(v) + (v.sigils.includes('thorn') ? 2 : 0), rest = v.shield ? 0 : p - v.hp; this.hit(v, p, u); this.hit(u, back, v); this.hitLeader(foe, rest);
      if (v.hp <= 0 && u.hp > 0 && u.sigils.includes('brave')) { u.power++; this.glow(u); }
    }
    this.settle();
  }
  private pocket(got?: number[]): void { this.ev.push({ t: 'snack', now: [...this.p.snacks], got }); }
  /** 주머니에 들어가는 만큼만 받고, 실제로 받은 것을 돌려준다 */
  private gather(list: readonly number[]): number[] { const m = this.p, got: number[] = []; for (const k of list) if (total(m.snacks) < this.snackMax) { m.snacks[k]++; got.push(k); } return got; }
  private earn(list: readonly number[]): void { const got = this.gather(list); this.pocket(got); }
  /** 주사위를 굴려 나온 눈만큼 받는다. only면 쟁반의 다른 주사위는 그대로 둔다 */
  private toss(dice: readonly Die[], only = false): Rolled[] {
    const list = dice.map(d => cast(d, this.rng)), c = combo(list), double = this.has('patch') && c.triple, n = double ? 2 : 1, got: number[] = [];
    for (const d of list) if (d.id < 3) got.push(...this.gather(Array<number>(d.value * n).fill(d.id)));
    for (const d of list) if (d.id === RAINBOW) for (let i = 0; i < d.value * n; i++) got.push(...this.gather([this.p.snacks.indexOf(Math.min(...this.p.snacks))]));
    this.ev.push({ t: 'roll', dice: list, got, now: [...this.p.snacks], double, only, combo: c });
    if (double) this.ev.push({ t: 'relic', id: 'patch' });
    const pops = list.filter(d => d.id !== LAMB && d.value >= 3).length; if (pops && this.has('popgun')) { this.ev.push({ t: 'relic', id: 'popgun' }); this.hitLeader('e', pops); }
    // 짝이 맞으면 힘을 내는 유물들
    if (this.has('cracker') && (c.double || c.triple)) { this.ev.push({ t: 'relic', id: 'cracker' }); this.hitLeader('e', c.triple ? 3 : 1); }
    if (this.has('rope') && c.run) { this.ev.push({ t: 'relic', id: 'rope' }); this.draw('p'); }
    if (this.has('stroller') && (c.double || c.triple)) { this.ev.push({ t: 'relic', id: 'stroller' }); for (let i = 0; i < (c.triple ? 2 : 1); i++) this.put('p', 'lamb', this.p.board.length); }
    if (list.some(d => d.id === LAMB && d.value)) this.put('p', 'lamb', this.p.board.length);
    return list;
  }
  /** 차례가 오면 양치기는 주사위를 한 번 굴려 간식을 얻는다. 상대의 먹이는 하나 늘어 가득 찬다 */
  private supply(s: Side): void {
    const m = this.camp(s);
    if (s === 'e') { m.maxFood = Math.min(MAX_FOOD, Math.ceil(this.turn / 2)); m.food = m.maxFood; this.ev.push({ t: 'food', now: m.food, max: m.maxFood }); return; }
    const first = this.toss(this.dice), low = first.find(d => d.id < 3 && d.value === Math.min(...d.faces));
    if (low && this.has('boot')) { this.ev.push({ t: 'relic', id: 'boot' }); this.toss([this.dice[low.id]], true); }
    if (this.has('coin')) { this.ev.push({ t: 'relic', id: 'coin' }); this.toss(this.dice); }
    this.hooked = false;
  }
  private begin(s: Side): void {
    this.side = s; if (s === 'p') this.turn++; const m = this.camp(s);
    this.ev.push({ t: 'turn', side: s, n: this.turn });
    m.ready = true; this.supply(s);
    for (const u of m.board) {
      u.acts = runs(u.sigils);
      if (u.sigils.includes('grow')) { u.power++; u.hp++; u.maxHp++; this.glow(u); }
    }
    if (s === 'p' && this.turn >= COLD_AT) { const d = this.turn - COLD_AT + 1; this.ev.push({ t: 'cold', dmg: d }); this.hitLeader('e', d); this.hitLeader('p', d); this.settle(); }
    this.settle(); if (this.over) return;
    if (s === 'e') { this.wave(); if (this.over) return; }
    this.draw(s); if (s === 'p' && this.has('twins')) { this.ev.push({ t: 'relic', id: 'twins' }); this.draw(s); }
  }
  /** 적 리더가 다음 자기 차례에 할 일 */
  get plan(): Wave {
    const { plan, rage } = this.foe; if (rage && this.tricked) return rage[Math.max(0, this.turn - this.rageAt) % rage.length];
    return plan[Math.max(0, this.turn - 1) % plan.length];
  }
  private wave(): void {
    const w = this.plan, row = this.e.board; this.ev.push({ t: 'wave', name: w.name });
    if (w.cheer && row.length) for (const u of row) { u.power += w.cheer[0]; u.hp += w.cheer[1]; u.maxHp += w.cheer[1]; this.glow(u); }
    if (w.heal) this.heal('e', w.heal);
    if (w.hit) { this.hitLeader('p', w.hit); this.settle(); if (this.over) return; }
    // 응원할 하수인이 없으면 하나를 세운다
    for (const id of w.units ?? (w.cheer && !row.length ? [this.foe.open[0]] : [])) this.put('e', id, row.length);
    for (let i = 0; i < (w.draw ?? 0); i++) this.draw('e');
  }
  private draw(s: Side): void {
    const m = this.camp(s);
    if (!m.deck.length && m.gone.length) { m.deck = this.rng.shuffle(m.gone); m.gone = []; this.ev.push({ t: 'recycle', side: s, n: m.deck.length }); }
    const c = m.deck.pop(); if (c) this.take(s, c);
  }
  private take(s: Side, card: Card): void {
    const m = this.camp(s); if (m.hand.length >= MAX_HAND) { m.gone.push(card); this.ev.push({ t: 'burn', side: s, card }); return; }
    m.hand.push(card); this.ev.push({ t: 'draw', side: s, card });
  }
  private put(s: Side, id: string, at: number, card?: Card): Unit | null {
    const row = this.camp(s).board; if (row.length >= MAX_BOARD) return null;
    const unit = this.unitOf(s, id, card), sigils = unit.sigils;
    at = Math.max(0, Math.min(row.length, at)); row.splice(at, 0, unit); const seen = { ...unit, sigils: [...sigils], packed: [] };
    this.ev.push(card ? { t: 'play', side: s, unit: seen, at, card } : { t: 'summon', side: s, unit: seen, at }); return unit;
  }
  private unitOf(s: Side, id: string, card?: Card): Unit {
    const c = card ?? CARDS[id], sigils = [...(c.sigils ?? [])] as SigilId[];
    const unit: Unit = { uid: newUid(), id, power: c.power, hp: c.hp, maxHp: c.hp, sigils, side: s, fed: card ? card.fed : [0, 0, 0], shield: sigils.includes('thick'), acts: runs(sigils), card, owner: s, n: 1, packed: [] };
    if (s === 'p' && id === 'lamb' && this.has('comb')) { unit.power++; unit.hp++; unit.maxHp++; }
    return unit;
  }
  /** 적도 같은 하수인이 둘이면 돌격하기 전에 한 쌍을 합친다 */
  private pair(): void {
    const row = this.e.board, u = row.find((a, i) => row.some((b, j) => j > i && b.id === a.id)); if (!u) return;
    const a = row.find(b => b !== u && b.id === u.id)!; row.splice(row.indexOf(a), 1); this.join(u, a, { from: a.uid });
  }
  /** a를 u에 합친다. 힘은 더하고 체력은 큰 쪽을 남긴다. 세지만 그만큼 쉽게 쓰러진다. 특기는 겹치지 않게 모은다 */
  private join(u: Unit, a: Unit, how: { from?: number; card?: Card }): void {
    u.power += a.power; u.hp = Math.max(u.hp, a.hp); u.maxHp = Math.max(u.maxHp, a.maxHp); u.n += a.n; u.shield ||= a.shield; u.acts = Math.max(u.acts, a.acts);
    u.fed = u.fed.map((k, i) => k + a.fed[i]) as Snacks; for (const k of a.sigils) if (!u.sigils.includes(k)) u.sigils.push(k);
    if (a.card) { if (u.card) u.packed.push(a.card); else u.card = a.card; } u.packed.push(...a.packed);
    this.ev.push({ t: 'merge', uid: u.uid, unit: { ...u, sigils: [...u.sigils], packed: [] }, ...how });
  }
  /** 판에서 빼서 주인의 손으로 돌려보낸다. 불려 나온 아기는 돌아갈 손이 없어 그냥 사라진다 */
  private sendBack(u: Unit): void {
    const row = this.camp(u.side).board, o = this.camp(u.owner), kept = !!u.card && o.hand.length < MAX_HAND; row.splice(row.indexOf(u), 1);
    o.gone.push(...u.packed); if (u.card) (kept ? o.hand : o.gone).push(u.card); this.ev.push({ t: 'return', uid: u.uid, side: u.owner, card: u.card, kept });
  }
  /** 나설 때 효과 */
  private enter(u: Unit, k: SigilId): void {
    const s = u.side, m = this.camp(s), f = this.camp(other(s));
    if (k === 'chime') this.draw(s);
    if (k === 'call') this.put(s, s === 'p' ? 'lamb' : 'kit', m.board.indexOf(u) + 1);
    if (k === 'lull') this.heal(s, 3);
    if (k === 'flock') for (const a of m.board) if (a !== u) { a.power++; this.glow(a); }
    if (k === 'poke') { const t = this.rng.pick([...f.board.filter(x => x.hp > 0).map(x => x.uid), LEADER[other(s)]]); this.ev.push({ t: 'poke', uid: u.uid, target: t }); this.strike(t, 2); }
  }
  private glow(u: Unit): void { this.ev.push({ t: 'buff', uid: u.uid, unit: { ...u, sigils: [...u.sigils] } }); }
  private strike(uid: number, n: number): void { const u = this.find(uid); if (u) this.hit(u, n); else this.hitLeader(uid === LEADER.p ? 'p' : 'e', n); }
  private hit(u: Unit, n: number, by?: Unit): void {
    if (n <= 0 || u.hp <= 0) return;
    if (u.shield) { u.shield = false; this.ev.push({ t: 'shield', uid: u.uid }); return; }
    u.hp -= n; if (by?.sigils.includes('venom')) u.hp = Math.min(0, u.hp);
    this.ev.push({ t: 'hurt', uid: u.uid, hp: u.hp, dmg: n });
  }
  private hitLeader(s: Side, n: number): void { const m = this.camp(s); if (n <= 0) return; m.hp -= n; this.ev.push({ t: 'hurt', uid: LEADER[s], hp: m.hp, dmg: n }); }
  private heal(s: Side, n: number): void { const m = this.camp(s), d = Math.min(n, m.maxHp - m.hp); if (d > 0) { m.hp += d; this.ev.push({ t: 'heal', uid: LEADER[s], hp: m.hp, n: d }); } }
  /** 쓰러진 하수인을 치우고 뒤따르는 효과와 승패를 정리한다 */
  private settle(): void {
    for (let guard = 0; guard < 30; guard++) {
      const dead = [...this.p.board, ...this.e.board].filter(u => u.hp <= 0); if (!dead.length) break;
      for (const u of dead) {
        const row = this.camp(u.side).board, at = row.indexOf(u); row.splice(at, 1); this.ev.push({ t: 'die', uid: u.uid, side: u.side });
        this.camp(u.owner).gone.push(...u.packed); if (u.card) { const o = this.camp(u.owner); if (u.sigils.includes('dream') && o.hand.length < MAX_HAND) { o.hand.push(u.card); this.ev.push({ t: 'back', uid: u.uid, card: u.card }); } else o.gone.push(u.card); }
        if (u.sigils.includes('split')) for (const d of [0, 1]) this.put(u.side, u.side === 'p' ? 'lamb' : 'kit', at + d);
        if (u.sigils.includes('bomb')) { this.ev.push({ t: 'burst', uid: u.uid }); for (const x of [...this.camp(other(u.side)).board]) this.hit(x, 2); }
      }
    }
    if (this.over) return;
    if (this.e.hp <= 0 || this.p.hp <= 0) { this.over = { win: this.e.hp <= 0, extra: Math.min(5, Math.max(0, -this.e.hp)) }; this.ev.push({ t: 'over', ...this.over }); return; }
    if (this.foe.trick && !this.tricked && this.e.hp <= this.e.maxHp / 2) this.trick();
  }
  private trick(): void {
    this.tricked = true; this.rageAt = this.side === 'e' ? this.turn + 1 : this.turn; this.ev.push({ t: 'phase', id: this.foe.trick!, line: this.foe.trickLine ?? '' });
    if (this.foe.trick === 'steal') {
      const u = this.p.board.reduce<Unit | undefined>((a, x) => (!a || this.powerOf(x) > this.powerOf(a) ? x : a), undefined);
      if (u && this.e.board.length < MAX_BOARD) { this.p.board.splice(this.p.board.indexOf(u), 1); u.side = 'e'; u.acts = 0; this.e.board.push(u); this.ev.push({ t: 'turncoat', uid: u.uid, at: this.e.board.length - 1 }); }
    }
    if (this.foe.trick === 'roar') for (const u of [...this.p.board]) this.hit(u, 1);
    if (this.foe.trick === 'pack') for (let i = 0; i < 2; i++) this.put('e', this.foe.gang[0], this.e.board.length);
    this.settle();
  }
}

// ───── 생각하기: 적 리더와 점검용 봇이 함께 쓴다 ─────
const WORTH: Partial<Record<SigilId, number>> = { watch: 1, fly: 1, thorn: 1, venom: 2.5, fork: 2, grow: 2.5, lead: 1.5, brave: 1, bomb: 1.2, split: 1.6, dream: 1.5 };
export function worth(b: Battle, s: Side): number {
  if (b.over) return b.over.win === (s === 'p') ? 1000 : -1000;
  const side = (x: Side) => { const m = b.camp(x); return m.board.reduce((n, u) => n + b.powerOf(u) * 1.15 + u.hp + (u.shield ? 1.5 : 0) + u.sigils.reduce((k, g) => k + (WORTH[g] ?? 0), 0), 0) + m.hand.length * 1.1 + m.hp * (m.hp < 9 ? 1.1 : 0.75) - (m.hp < 9 ? 3.15 : 0); };
  const foe = other(s), reach = b.camp(foe).board.reduce((n, u) => n + b.powerOf(u), 0) - b.camp(s).board.filter(u => u.sigils.includes('watch')).reduce((n, u) => n + u.hp, 0);
  return side(s) - side(foe) - (reach >= b.camp(s).hp ? 12 : 0);
}
/** 이대로 종을 치고 상대가 맞받아 돌격한 뒤의 형세 */
function ahead(b: Battle, s: Side): number {
  const c = b.forecast(), foe = other(s); if (c.over) return worth(c, s);
  c.side = foe; for (const u of c.camp(foe).board) u.acts = runs(u.sigils); c.rush(); return worth(c, s);
}
/** 가장 나은 다음 행동. 더 나아질 것이 없으면 null */
export function think(b: Battle): Act | null {
  const s = b.side; let best: Act | null = null, top = ahead(b, s) + 0.01;
  for (const a of b.acts()) { const c = b.clone(); c.act(a); const v = ahead(c, s) + (a.k === 'play' || a.k === 'stack' ? 0.4 : a.k === 'move' ? -0.3 : a.k === 'merge' ? (b.p.board.length >= MAX_BOARD ? 2.5 : -1) : 0); if (v > top) { top = v; best = a; } }
  return best;
}
