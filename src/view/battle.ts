// 탑뷰 전투판. Battle의 행동을 부르고 돌려받은 Ev를 차례로 연출한 뒤 규칙의 상태와 맞춘다(sync).
import { CARDS, ITEMS, RELICS, DRAW_PRICE, TARGET, canPay, priceOf, total } from '../sim/cards';
import type { Battle } from '../sim/battle';
import type { Run } from '../sim/run';
import { PLAY_REGIONS } from '../sim/leaders';
import { LEADER, type Card, type Ev, type ItemId, type RelicId, type Side, type Snacks, type Unit } from '../sim/types';
import type { Sound } from '../audio/sound';
import { icon } from '../art/icons';
import { face, has, plump, portrait, stand } from '../art/portraits';
import { board } from '../art/scenes';
import { grow } from './meadow';
import { RAINBOW } from '../sim/dice';
import { Fx, anim, button, clock, el, wait, tip } from './dom';
import { PEEK_W, fitPeek, handEl, peekEl, priceTag, refreshUnit, unitEl } from './card';
import { DiceView } from './dice';
import type { Stage } from './stage';
import { FOE_LINES, type Cue } from './foes';
import type { Coach, Deed } from './guide';
import { Rival } from './rival';
import { Gate } from './gate';
import { finisher } from './finisher';
import { act, warm } from '../rig/live';
import { hop, talkBox, typeOut, type Say, type Typing } from './talk';

interface Pt { x: number; y: number }
/** 무대(1280×720) 좌표. 줄은 하수인 한가운데 y */
const ROW: Record<Side, number> = { e: 218, p: 372 }, HERO: Record<Side, Pt> = { e: { x: 640, y: 82 }, p: { x: 640, y: 498 } }, GAP = 150;
const HAND_Y = 644, GATE: Pt = { x: 1214, y: 658 };
/** 손패는 하단에 나란히 선다(응태). 카드 한 장의 너비(칼과 심장까지)와 사이, 주사위 판과 문 사이의 빈자리. 다 못 들어가면 겹치지 않고 함께 작아진다 */
const HAND = { w: 130, gap: 12, left: 260, right: 1150 };
/** 리더마다 한 글자를 말하는 시간. 적지 않으면 52 */
const PACE: Record<string, number> = { rookie: 68, weasel: 66, cat: 108, king: 100, crow: 76, fox: 94, bear: 104, manager: 90, snake: 90 };
/** 싸우는 중의 한마디 사이에 두는 시간, 내 차례에 이만큼 가만히 있으면 말을 건다 */
const MOOD: Partial<Record<Cue, string>> = { fuse: 'joy', greed: 'joy', idle: 'joy', fat: 'fear', low: 'rage' };
const FAST = 3, QUIET = 5000, IDLE = 25000;
/** 손의 양을 이 시간(ms) 안에 다시 누르면 두 번 누른 것으로 친다 */
const TWICE = 450;
/** 끌던 양을 이보다 아래에 놓으면 손으로 되돌린다 */
const HOME_Y = 570;
/** 차례 처음의 주사위가 다 끝났음을 알리는 일들 */
const AFTER_DICE: readonly Ev['t'][] = ['draw', 'recycle', 'burn', 'quake', 'cold', 'over'];
type Held = { k: 'card'; card: Card } | { k: 'unit'; uid: number } | { k: 'item'; id: ItemId; slot: number } | null;

/** 효과가 판 위에서 일어나는 유물. 주사위 판이 가리지 않게 먼저 접고, 효과가 보일 때 알림을 띄운다(응태) */
const ON_FIELD: readonly RelicId[] = ['popgun', 'cracker', 'rope', 'stroller', 'woolly', 'twins'];
export class BattleView {
  /** 화면이 알고 있는 하수인. 연출 중에는 규칙보다 늦게 따라간다 */
  private readonly rows: Record<Side, Unit[]> = { p: [], e: [] };
  private readonly els = new Map<number, HTMLElement>();
  private cards: Card[] = []; private readonly faces = new Map<number, HTMLElement>();
  private readonly hp: Record<Side, number>; private readonly count: Record<Side, number> = { p: 0, e: 0 };
  private readonly ground = el('div', 'ground2'); private readonly hand = el('div', 'hand');
  private readonly heroes = {} as Record<Side, HTMLElement>;
  private readonly pocket = el('div', 'purse g-p');
  /** 내 양 떼(덱)의 문. coming은 이어서 문을 나설 양의 수로, 손의 자리를 미리 비워 둔다 */
  private readonly gate = new Gate(); private coming = 0;
  /** 적 리더의 손과 먹이. extra는 이번 차례의 정해진 행동에 드는 먹이, waves는 그 행동으로 놓을 하수인의 수 */
  private readonly rival: Rival; private extra = 0; private waves = 0; private next: Ev[] = [];
  private readonly speech = el('div', 'speech'); private readonly intent = el('div', 'intent'); private readonly banner = el('div', 'banner');
  /** 이번 차례에 낸 양을 끌 때 손 자리에 뜨는 표시, 지금 그 위에 있는지 */
  private readonly home = el('div', 'homezone', '손패로 되돌리기'); private homing = false;
  /** 내 차례의 첫 주사위는 직접 던진다. lucky는 딱 맞춘 덤이 남았는지 */
  /** 간식이 튀어나올 자리(유물 알림, 게이지 덤)와, 유물이 얹어 줘서 알림에서 날아갈 간식 */
  private readonly springs = new WeakMap<Ev, Element | Pt>(); private owed: number[] = [];
  private toThrow = false; private lucky = false;
  private readonly gap = el('div', 'gap'); private readonly ghost = el('div', 'ghost');
  /** 간식을 내고 한 장 더 뽑는 단추. 내 리더 옆에 있다 */
  private readonly more = button('', 'more', () => this.fetch());
  /** 끌고 있는 양을 놓으면 합쳐질 판 위의 양. 없으면 0 */
  private onto = 0;
  private readonly arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  private readonly bell: HTMLButtonElement; private readonly fx = new Fx();
  private hooking = false;
  private readonly tray: DiceView; private held: Held = null; private drag: { x: number; y: number; moved: boolean; twice?: boolean } | null = null; private tap = { uid: 0, at: 0 }; private at = 0;
  private peek: HTMLElement | null = null; private peekFor = 0; 
  private typing: Typing | null = null; private spokeAt = 0; private readonly told: Partial<Record<Cue, number>> = {}; private boring = 0;
  private quiet: () => void = () => {};
  /** 리더를 마지막으로 때린 하수인의 id. 아이템이나 추위로 쓰러지면 비어 있다 */
  private striker = ''; private cut = false;
  busy = true; private done!: () => void; private left = false;

  constructor(private readonly st: Stage, private readonly run: Run, readonly b: Battle, private readonly snd: Sound, private readonly coach: Coach | null = null) {
    this.tray = new DiceView(b.dice, snd);
    this.rival = new Rival(() => this.st.scene, b.foe.id, () => snd.ui('tick')); snd.foe = b.foe.id; this.hp = { p: b.p.hp, e: b.e.hp }; this.bell = button('턴 종료', 'endturn', () => void this.end());
  }

  async play(): Promise<void> {
    const s = await this.st.swap('battle'), fin = new Promise<void>(r => (this.done = r)); this.st.drawable = () => { const { deck, gone } = this.b.p; return [...(deck.length ? deck : gone)].sort((a, c) => a.id.localeCompare(c.id)); }; this.st.hud(this.run, !!this.coach);
    for (const k of ['e', 'p'] as const) {
      const h = el('div', `leader s-${k}`), id = k === 'e' ? this.b.foe.id : 'boy';
      h.dataset.uid = String(LEADER[k]); h.append(face(id), el('div', 'l-hp', String(this.hp[k]))); h.style.left = HERO[k].x + 'px'; h.style.top = HERO[k].y + 'px';
      if (k === 'e') h.append(el('div', 'l-name', this.b.foe.name));
      this.heroes[k] = h; this.els.set(LEADER[k], h);
    }
    this.more.innerHTML = `<b>한 장 더</b>${priceTag(DRAW_PRICE)}`; this.more.dataset.tip = tip('한 장 더', `아무 간식 ${DRAW_PRICE.any}개를 내고 {양} 1마리를 뽑는다.`);
    this.arrow.setAttribute('class', 'arrow'); this.arrow.setAttribute('viewBox', '0 0 1280 720');
    const lawn = board(this.run.region); if (lawn.classList.contains('t-meadow')) grow(lawn);
    s.append(lawn, this.ground, this.heroes.e, this.heroes.p, this.rival.bones, this.pocket, this.gate.el, this.more, this.bell, this.gap, this.home, this.hand, this.arrow, this.ghost, this.tray.el, this.fx.el, this.intent, this.speech, this.banner);
    this.listen(s); this.st.onItem = i => this.useItem(i); this.snacks([0, 0, 0]); this.rival.set(0); this.pile();
    if (this.coach) { this.coach.onNext = () => this.glow(); this.coach.slot = () => ({ x: this.rows.p.length ? this.xOf('p', this.rows.p.length) : 640, y: ROW.p }); s.append(button('튜토리얼 건너뛰기', 'shut skip', () => this.leave())); }
    void anim(this.heroes.e, [{ transform: 'translate(-50%,-50%) scale(2.2)', opacity: 0 }, { transform: 'translate(-50%,-50%)', opacity: 1 }], 520);
    await wait(420); await this.speak(FOE_LINES[this.b.foe.id]?.hello ?? (this.b.foe.hello ? [this.b.foe.hello] : []));
    await this.show(this.b.start()); await fin;
  }

  /** 튜토리얼에서는 지금 배우는 것만 할 수 있다 */
  private may(k: Deed, card?: string): boolean { return !this.coach || this.coach.may(k, card); }
  private mayUse(c: Card): boolean { return this.b.canPlay(c) && this.may('play', c.id) || this.b.canStack(c) && this.may('stack', c.id); }
  /** 튜토리얼을 그만둔다. 남은 연출은 버린다 */
  private leave(): void { if (this.left) return; this.left = true; this.busy = true; this.coach?.hide(); clearTimeout(this.boring); this.hush(); this.quiet(); this.tray.drop(); this.st.onItem = null; this.done(); }

  // ───── 좌표 ─────
  private xOf(side: Side, i: number, n = this.rows[side].length): number { return 640 + (i - (n - 1) / 2) * GAP; }
  private pos(uid: number): Pt {
    if (uid === LEADER.p) return HERO.p; if (uid === LEADER.e) return HERO.e;
    for (const s of ['p', 'e'] as const) { const i = this.rows[s].findIndex(u => u.uid === uid); if (i >= 0) return { x: this.xOf(s, i), y: ROW[s] }; } return { x: 640, y: 300 };
  }
  private stagePt(e: PointerEvent): Pt { const r = this.st.root.getBoundingClientRect(), k = r.width / 1280; return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }; }
  private power(u: Unit): number { const r = this.rows[u.side], i = r.indexOf(u); return Math.max(0, u.power + [r[i - 1], r[i + 1]].filter(n => n?.sigils.includes('lead')).length); }
  private unit(uid: number): Unit | undefined { return this.rows.p.find(u => u.uid === uid) ?? this.rows.e.find(u => u.uid === uid); }

  // ───── 그리기 ─────
  private layout(): void {
    for (const s of ['p', 'e'] as const) this.rows[s].forEach((u, i) => { const e = this.els.get(u.uid); if (!e) return; e.style.left = this.xOf(s, i) + 'px'; e.style.top = ROW[s] + 'px'; refreshUnit(e, u, this.power(u)); });
    const n = this.cards.length + this.coming, all = n * (HAND.w + HAND.gap) - HAND.gap, k = Math.min(1, (HAND.right - HAND.left) / Math.max(1, all)), step = (HAND.w + HAND.gap) * k, mid = Math.max(640, HAND.left + (all * k) / 2);
    this.cards.forEach((c, i) => { let e = this.faces.get(c.uid); if (!e) { e = handEl(c); this.faces.set(c.uid, e); this.hand.append(e); } e.style.left = mid + (i - (n - 1) / 2) * step + 'px'; e.style.top = HAND_Y + 'px'; e.style.setProperty('--k', k.toFixed(3)); e.style.zIndex = String(i + 1); });
  }
  private snacks(now: Snacks): void {
    this.pocket.innerHTML = now.map((n, i) => `<i class="${n ? '' : 'used'}">${icon(`snack${i as 0 | 1 | 2}`)}<b>${n}</b></i>`).join('');
    this.pocket.dataset.tip = tip(`간식 ${total(now)}개`, '양을 소환할 때 쓴다. 남은 간식은 다음 턴에도 쓴다.');
  }
  /** 받은 간식이 from에서 하나씩 뾰봉 튀어나와 주머니로 뽁뽁 들어간다(응태). had는 받기 전의 수 */
  private async fly(list: readonly { k: number; by: Element | Pt }[], had: Snacks, ms = 620): Promise<void> {
    if (!clock.speed || !list.length) return; const r = this.st.root.getBoundingClientRect(), z = r.width / 1280, gap = Math.min(ms * 0.13, ms * 1.2 / list.length), nth = new Map<Element | Pt, number>();
    const note = (e: Element | Pt): boolean => e instanceof Element && e.classList.contains('proc'); // 유물 알림에서는 글을 가리지 않게 오른쪽 가장자리에서 바깥으로 나온다
    const mid = (e: Element): Pt => { const b = e.getBoundingClientRect(); if (note(e)) return { x: (b.right - r.left) / z + 14, y: (b.top + b.height / 2 - r.top) / z + 24 }; return { x: (b.left + b.width / 2 - r.left) / z, y: (b.top + b.height / 2 - r.top) / z }; };
    await Promise.all(list.map(async ({ k, by }, i) => {
      const n = nth.get(by) ?? 0; nth.set(by, n + 1); const a = by instanceof Element ? mid(by) : by, to = mid(this.pocket.children[k].firstElementChild!), x = a.x - to.x, y = a.y - to.y, side = note(by) ? 16 + n * 13 : (n % 2 ? 1 : -1) * (14 + n * 7);
      const e = el('i', 'morsel', icon(`snack${k as 0 | 1 | 2}`)), at = (tx: number, ty: number, s: number, deg = 0): string => `translate(${tx}px,${ty}px) scale(${s}) rotate(${deg}deg)`; e.style.left = to.x + 'px'; e.style.top = to.y + 'px'; this.st.root.append(e);
      await anim(e, [{ transform: at(x, y, 0.2), easing: 'ease-out' }, { transform: at(x + side, y - 58, 1.35, side), offset: 0.34, easing: 'ease-in-out' }, { transform: at(x + side, y - 48, 1.1, side), offset: 0.46, easing: 'ease-in' }, { transform: at(0, 0, 0.8) }], ms, { easing: 'linear', delay: i * gap / clock.speed, fill: 'backwards' });
      e.remove(); if (this.left) return; const slot = this.pocket.children[k]; had[k]++; slot.className = ''; slot.querySelector('b')!.textContent = String(had[k]); this.snd.ui('tick'); void anim(slot, [{ scale: '1' }, { scale: '1.4' }, { scale: '1' }], 170);
    }));
  }
  /** 주사위마다 나온 간식을 날린다. 안대가 얹어 준 몫은 남겨 뒀다가 안대 알림에서 날린다 */
  private async harvest(e: Extract<Ev, { t: 'roll' }>): Promise<void> {
    if (!clock.speed) { this.snacks(e.now); return; }
    const had = [...e.now] as Snacks, list: { k: number; by: Element | Pt }[] = []; for (const k of e.got) had[k]--; let at = 0; this.owed = [];
    for (const d of [...e.dice.filter(d => d.id < 3), ...e.dice.filter(d => d.id === RAINBOW)]) { const mine = e.got.slice(at, at += d.value * (e.double ? 2 : 1)), by = this.tray.source(d.id) ?? { x: 640, y: 290 }; list.push(...mine.slice(0, d.value).map(k => ({ k, by }))); this.owed.push(...mine.slice(d.value)); }
    await this.fly(list, had, this.tray.ms(620)); if (!this.owed.length) this.snacks(e.now);
  }
  private pile(): void {
    const n = this.b.p.deck.length; this.gate.set(n); this.gate.el.dataset.tip = tip(`남은 양 ${n}마리`, `턴마다 {양}을 ${this.b.has('twins') ? 2 : 1}마리씩 뽑는다.`);
  }
  /** 이어질 정해진 행동이 세울 하수인들 */
  private brought(): Unit[] { const out: Unit[] = []; for (const x of this.next) { if (x.t === 'draw' || x.t === 'play' || x.t === 'rush') break; if (x.t === 'summon' && x.side === 'e') out.push(x.unit); } return out; }
  /** 적 리더가 다음 차례에 할 일을 옆에 띄운다 */
  private tell(on: boolean): void {
    this.intent.classList.toggle('on', on); if (!on) return; const w = this.b.plan;
    const does = [w.units ? `${w.units.map(id => CARDS[id].name).join(', ')} 소환.` : '', w.cheer ? `모든 적 하수인이 {공격력}+${w.cheer[0]}${w.cheer[1] ? `, {체력}+${w.cheer[1]}` : ''}을 얻는다.` : '', w.heal ? `적 리더가 {체력}${w.heal}${w.heal === 3 ? '을' : '를'} 회복한다.` : '', w.draw ? '다음에 소환할 하수인을 하나 더 준비한다.' : ''].filter(Boolean).join(' ');
    this.intent.innerHTML = '<small>다음</small>'; this.intent.append(...(w.units ?? []).map(id => portrait(id))); if (w.cheer) this.intent.insertAdjacentHTML('beforeend', `<u class="star"></u><b>+${w.cheer[0]}</b>`); if (w.heal) this.intent.insertAdjacentHTML('beforeend', `${icon('hp')}<b>+${w.heal}</b>`); this.intent.append(w.name); this.intent.dataset.tip = tip(w.name, does);
  }
  /** 연출이 끝나면 규칙의 상태와 똑같이 맞춘다 */
  private sync(): void {
    const copy = (u: Unit): Unit => ({ ...u, sigils: [...u.sigils] });
    for (const s of ['p', 'e'] as const) { this.rows[s] = this.b.camp(s).board.map(copy); this.hp[s] = this.b.camp(s).hp; this.count[s] = this.b.camp(s).hand.length; this.heroes[s].querySelector('.l-hp')!.textContent = String(Math.max(0, this.hp[s])); }
    this.snacks(this.b.p.snacks); this.rival.set(this.b.e.food);
    const live = new Set([...this.rows.p, ...this.rows.e].map(u => u.uid));
    for (const [uid, e] of this.els) if (uid > 0 && !live.has(uid)) { e.remove(); this.els.delete(uid); }
    for (const u of [...this.rows.p, ...this.rows.e]) if (!this.els.has(u.uid)) this.addUnit(u);
    this.cards = [...this.b.p.hand]; const keep = new Set(this.cards.map(c => c.uid)); for (const [uid, e] of this.faces) if (!keep.has(uid)) { e.remove(); this.faces.delete(uid); }
    this.layout(); this.pile(); this.glow();
  }
  private addUnit(u: Unit): HTMLElement { if (u.side === 'p') warm('g_' + u.id); const e = unitEl(u, this.power(u)); this.els.set(u.uid, e); this.ground.append(e); return e; }
  /** 지금 할 수 있는 일에 빛을 켠다 */
  private glow(): void {
    const mine = !this.busy && !this.b.over, h = this.held; let any = false;
    for (const c of this.cards) { const e = this.faces.get(c.uid)!, ok = mine && this.mayUse(c); any ||= ok; e.classList.toggle('can', ok); for (const x of e.querySelectorAll<HTMLElement>('[data-snack]')) { const k = x.dataset.snack!, p = priceOf(c); x.classList.toggle('lack', k === 'any' ? !canPay(this.b.p.snacks, p) : this.b.p.snacks[Number(k)] < p.snacks[Number(k)]); } e.classList.toggle('picked', h?.k === 'card' && h.card === c); }
    const after = mine && this.b.p.board.length ? this.b.forecast() : null, live = after && new Set([...after.p.board, ...after.e.board].map(u => u.uid)); let no = 0;
    const hit = new Set(mine && h?.k === 'item' ? this.b.camp(TARGET[h.id] === 'ally' ? 'p' : 'e').board.map(u => u.uid) : []); this.st.pickSlot(h?.k === 'item' ? h.slot : -1);
    for (const [uid, e] of this.els) { e.classList.toggle('mine', mine && this.may('move') && this.unit(uid)?.side === 'p'); e.classList.toggle('doomed', uid > 0 && !!live && !live.has(uid)); delete e.dataset.no; e.classList.toggle('target', hit.has(uid)); e.classList.toggle('picked', h?.k === 'unit' && h.uid === uid); }
    // 들고 있는 양과 합칠 수 있는 양
    const twin = !mine ? '' : h?.k === 'card' && this.b.canStack(h.card) ? h.card.id : h?.k === 'unit' ? this.unit(h.uid)?.id : '';
    for (const u of this.rows.p) this.els.get(u.uid)?.classList.toggle('twin', !!twin && u.id === twin && !(h?.k === 'unit' && h.uid === u.uid));
    const more = mine && !this.b.fetchBlock && this.may('fetch'); any ||= more; this.more.disabled = !more;
    // 돌격할 차례를 미리 보여 준다
    if (mine) for (const u of this.b.p.board) if (u.acts > 0 && this.b.powerOf(u) > 0) this.els.get(u.uid)!.dataset.no = String(++no);
    this.bell.disabled = !mine || !this.may('end'); this.bell.classList.toggle('charge', mine && no > 0); this.bell.classList.toggle('idle', !this.bell.disabled && !any); this.bell.innerHTML = mine ? `<b>${no ? '돌격!' : '턴 종료'}</b>` : this.st.root.dataset.turn === 'e' ? '<b>적의 턴</b><small>누르고 있으면 빨리</small>' : '<b>…</b>';
    this.st.root.classList.toggle('placing', h?.k === 'card'); this.st.root.classList.toggle('aiming', mine && h?.k === 'item'); if (h?.k !== 'card') this.gap.classList.remove('on');
    if (h?.k !== 'item') this.arrow.replaceChildren();
  }

  // ───── 입력 ─────
  private listen(s: HTMLElement): void {
    // 적의 턴에 누르고 있으면 연출이 빨라진다
    const slow = () => { if (clock.speed === FAST) clock.speed = 1; }; s.addEventListener('pointerdown', () => { if (this.busy && this.st.root.dataset.turn === 'e' && clock.speed === 1) clock.speed = FAST; });
    for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, slow); this.quiet = () => { slow(); for (const k of ['pointerup', 'pointercancel', 'blur']) removeEventListener(k, slow); };
    const of = (e: Event, q: string) => (e.target as HTMLElement).closest<HTMLElement>(q);
    s.addEventListener('pointerdown', e => {
      if (this.busy || e.button) return; const p = this.stagePt(e), c = of(e, '.hcard'), u = of(e, '.unit,.leader');
      if (c) { const card = this.cards.find(x => x.uid === Number(c.dataset.uid))!; this.look(0); const twice = this.tap.uid === card.uid && e.timeStamp - this.tap.at < TWICE; this.tap = { uid: card.uid, at: e.timeStamp };
        if (this.held?.k === 'card' && this.held.card === card) { if (!twice) return this.drop(); this.drag = { ...p, moved: false, twice }; return; }
        if (!this.b.canPlay(card) && !this.b.canStack(card)) { this.snd.ui('no'); void anim(c, [{ translate: '0 0' }, { translate: '-7px 0' }, { translate: '7px 0' }, { translate: '0 0' }], 200); this.st.hint(canPay(this.b.p.snacks, priceOf(card)) ? '필드가 가득 찼다. 같은 양끼리 합치면 자리가 난다.' : '간식이 부족하다.'); return this.drop(); }
        if (!this.mayUse(card)) { this.snd.ui('no'); return this.drop(); }
        this.held = { k: 'card', card }; this.drag = { ...p, moved: false }; this.snd.ui('pick'); this.glow(); return; }
      if (u) { const uid = Number(u.dataset.uid); if (u.classList.contains('target')) return void this.hit(uid);
        if (this.held?.k !== 'card' && this.unit(uid)?.side === 'p' && this.may('move')) { this.held = { k: 'unit', uid }; this.drag = { ...p, moved: false }; this.snd.ui('tick'); this.glow(); return; } }
      if (this.held?.k === 'card' && p.y > 150 && p.y < 560) { this.spot(p); return void this.place(this.held.card); }
      if (this.held && !of(e, 'button')) this.drop();
    });
    s.addEventListener('pointermove', e => {
      const p = this.stagePt(e); if (this.drag && Math.hypot(p.x - this.drag.x, p.y - this.drag.y) > 14) this.drag.moved = true;
      if (this.held?.k === 'card') { this.spot(p); if (this.drag?.moved) this.carry(p); } else if (this.held?.k === 'unit') { if (this.drag?.moved) { this.line(this.held.uid, p); this.homeward(this.held.uid, p); } } else if (this.held) this.aim(p);
    });
    const up = (e: PointerEvent): void => {
      const d = this.drag; this.drag = null; this.ghost.classList.remove('on'); if (d?.twice && !d.moved && !this.busy && this.held?.k === 'card') return void this.send(this.held.card); if (this.held?.k === 'unit' && !d?.moved) return this.drop(); if (!d?.moved || this.busy) return; const p = this.stagePt(e);
      if (this.held?.k === 'card') { if (p.y > 150 && p.y < 570) void this.place(this.held.card); else this.drop(); }
      else if (this.held?.k === 'unit') { const uid = this.held.uid; if (p.y > HOME_Y) return void this.takeBack(uid); this.home.classList.remove('on'); const onto = this.onto; this.held = null; this.mark(0); this.els.get(uid)!.style.transition = ''; void this.show(onto ? this.b.merge(uid, onto) : this.b.move(uid, this.at)); }
    };
    s.addEventListener('pointerup', up); s.addEventListener('pointercancel', () => { this.drag = null; this.drop(); });
    s.addEventListener('contextmenu', e => { e.preventDefault(); this.drop(); });
    s.addEventListener('pointerover', e => { if (this.drag || e.pointerType === 'touch' && this.held) return; const x = of(e, '.unit,.hcard'); this.look(x ? Number(x.dataset.uid) : 0, x?.classList.contains('hcard')); });
    s.addEventListener('pointerleave', () => this.look(0));
  }
  private drop(): void { this.mark(0); this.homeOff(); if (this.held?.k === 'unit') { this.els.get(this.held.uid)!.style.transition = ''; this.layout(); } const item = this.held?.k === 'item'; this.held = null; this.drag = null; this.ghost.classList.remove('on'); this.glow(); if (item) this.coach?.back(); }
  /** 합쳐질 양을 표시한다 */
  private mark(uid: number): void { if (uid === this.onto) return; this.els.get(this.onto)?.classList.remove('join'); this.onto = uid; this.els.get(uid)?.classList.add('join'); if (uid) this.snd.ui('tick'); }
  /** 지금 가리키는 자리에 있는, id와 같은 내 양 */
  private twinAt(p: Pt, id: string, not = 0): number { const i = this.rows.p.findIndex((u, i) => u.uid !== not && u.id === id && Math.abs(p.x - this.xOf('p', i)) < 46 && Math.abs(p.y - ROW.p) < 90); return i < 0 ? 0 : this.rows.p[i].uid; }
  /** 놓을 자리를 벌려 보여 준다 */
  private spot(p: Pt): void {
    const n = this.rows.p.length; this.at = Math.max(0, Math.min(n, Math.round((p.x - 640) / GAP + n / 2))); const c = this.held?.k === 'card' ? this.held.card : null; this.mark(c && this.b.canStack(c) ? this.twinAt(p, c.id) : 0);
    const on = p.y > 150 && p.y < 570 && !this.onto && !!c && this.b.canPlay(c); this.gap.classList.toggle('on', on);
    this.gap.style.left = 640 + (this.at - n / 2) * GAP + 'px'; this.gap.style.top = ROW.p + 'px';
    this.rows.p.forEach((u, i) => { this.els.get(u.uid)!.style.left = (on ? this.xOf('p', i + (i >= this.at ? 1 : 0), n + 1) : this.xOf('p', i)) + 'px'; });
  }
  /** 끌고 있는 내 하수인이 들어갈 자리를 비워 준다 */
  private line(uid: number, p: Pt): void {
    const rest = this.rows.p.filter(u => u.uid !== uid), n = rest.length + 1, e = this.els.get(uid)!; this.look(0);
    this.at = Math.max(0, Math.min(n - 1, Math.round((p.x - 640) / GAP + (n - 1) / 2)));
    this.mark(this.twinAt(p, this.unit(uid)!.id, uid)); const at = this.onto ? this.rows.p.findIndex(u => u.uid === uid) : this.at;
    rest.forEach((u, i) => { this.els.get(u.uid)!.style.left = this.xOf('p', i + (i >= at ? 1 : 0), n) + 'px'; });
    e.style.transition = 'none'; e.style.left = p.x + 'px'; e.style.top = Math.max(300, Math.min(440, p.y)) + 'px';
  }
  /** 끌고 있는 양이 손 자리까지 내려오면 손으로 되돌릴 채비를 한다 */
  private homeward(uid: number, p: Pt): void {
    const ok = !this.b.takeBlock(uid), on = ok && p.y > HOME_Y, u = this.unit(uid)!; this.home.classList.toggle('on', ok); this.home.classList.toggle('hot', on); this.els.get(uid)!.style.opacity = on ? '0' : '';
    if (on) { this.mark(0); this.carry(p, u); } else this.ghost.classList.remove('on');
    if (on !== this.homing) { this.homing = on; if (on) this.snd.ui('tick'); }
  }
  private homeOff(): void { this.homing = false; this.home.classList.remove('on', 'hot'); this.ghost.classList.remove('on'); if (this.held?.k === 'unit') this.els.get(this.held.uid)!.style.opacity = ''; }
  /** 이번 차례에 낸 양을 손으로 되돌린다. 안 되면 까닭을 알려 주고 제자리에 둔다 */
  private takeBack(uid: number): void {
    const why = this.b.takeBlock(uid); this.drop(); if (why) { this.snd.ui('no'); this.st.hint(why); return; }
    this.snd.ui('pick'); void this.show(this.b.takeBack(uid));
  }
  private carry(p: Pt, c: Card | Unit | null = this.held?.k === 'card' ? this.held.card : null): void { if (!c) return; if (this.ghost.dataset.id !== String(c.uid)) { this.ghost.dataset.id = String(c.uid); this.ghost.replaceChildren(plump(c.id, c.fed)); } this.ghost.classList.add('on'); this.ghost.style.left = p.x + 'px'; this.ghost.style.top = p.y + 'px'; }
  private aim(p: Pt): void {
    this.arc(this.st.slotAt(this.held?.k === 'item' ? this.held.slot : 0), p);
  }
  /** 굽은 화살표 */
  private arc(from: Pt, p: Pt): void {
    const mx = (from.x + p.x) / 2 - 60, my = Math.max(from.y, p.y) - 20, a = Math.atan2(p.y - my, p.x - mx), h = (d: number) => `${p.x - Math.cos(a + d) * 30},${p.y - Math.sin(a + d) * 30}`;
    this.arrow.innerHTML = `<path d="M${from.x},${from.y} Q${mx},${my} ${p.x},${p.y}" class="o"/><path d="M${from.x},${from.y} Q${mx},${my} ${p.x},${p.y}"/><polygon points="${p.x},${p.y} ${h(0.5)} ${h(-0.5)}"/>`;
  }
  /** 크게 보기. 판 위의 낙서에 올리면 원화가 뜬다. */
  private look(uid: number, inHand = false): void {
    if (uid === this.peekFor || this.coach || inHand && this.busy) return; // 튜토리얼의 말과 구르는 주사위를 가리지 않는다
    this.peekFor = uid; this.peek?.remove(); this.peek = null; if (!uid) return;
    const c = inHand ? this.cards.find(x => x.uid === uid) : this.unit(uid); if (!c) return; const e = peekEl(c, inHand ? c.power : this.power(c as Unit)); e.style.visibility = 'hidden'; this.st.scene.append(e); this.peek = e;
    const x = inHand ? parseFloat(this.faces.get(uid)!.style.left) : this.pos(uid).x, w = PEEK_W; fitPeek(e);
    if (inHand) { e.style.left = Math.max(10, Math.min(1270 - w, x - w / 2)) + 'px'; e.style.bottom = '158px'; } else { e.style.left = (x > 700 ? x - w - 84 : x + 84) + 'px'; e.style.top = Math.max(56, Math.min(708 - e.offsetHeight, this.pos(uid).y - e.offsetHeight / 2)) + 'px'; e.classList.add('slow'); }
    e.style.visibility = '';
  }

  // ───── 행동 ─────
  /** 손의 양을 두 번 누르면 맨 오른쪽에 나선다. 새로 설 수 없으면 같은 양 가운데 맨 왼쪽에 합친다 */
  private send(c: Card): void {
    this.gap.classList.remove('on'); const twin = this.b.canPlay(c) && this.may('play', c.id) ? 0 : this.rows.p.find(u => u.id === c.id)?.uid ?? 0;
    this.mark(twin && this.b.canStack(c) ? twin : 0); this.tap = { uid: 0, at: 0 }; void this.place(c);
  }
  private async place(c: Card): Promise<void> {
    const onto = this.onto; this.mark(0); if (onto && this.may('stack', c.id)) { this.held = null; this.gap.classList.remove('on'); this.coach?.did('stack'); return this.show(this.b.stack(c, onto)); }
    if (!this.b.canPlay(c) || !this.may('play', c.id)) { this.snd.ui('no'); this.st.hint('빛나는 같은 양 위에 놓으면 합쳐진다.'); return this.drop(); }
    const at = this.gap.classList.contains('on') ? this.at : this.rows.p.length; this.held = null; this.gap.classList.remove('on'); this.coach?.did('play'); await this.show(this.b.play(c, at)); }
  private async hit(uid: number): Promise<void> {
    const h = this.held; this.held = null; this.drag = null;
    if (h?.k === 'item') await this.spendItem(h.slot, uid);
  }
  private fetch(): void { if (!this.busy && !this.b.fetchBlock && this.may('fetch')) { this.drop(); this.coach?.did('fetch'); this.quip('greed', 2200); void this.show(this.b.fetch()); } }
  /** 위쪽 줄의 아이템 칸을 눌렀다. 고를 상대가 필요하면 고르게 하고, 아니면 바로 쓴다 */
  private useItem(slot: number): void {
    const id = this.run.items[slot]; if (this.busy || this.b.over || !id) return;
    if (this.held?.k === 'item' && this.held.slot === slot) return this.drop();
    if (!this.may('item')) { this.snd.ui('no'); return; }
    const why = this.b.itemBlock(id); if (why) { this.drop(); this.snd.ui('no'); this.st.hint(why); return; }
    if (TARGET[id]) { this.drop(); this.held = { k: 'item', id, slot }; this.snd.ui('tick'); this.glow(); this.st.hint(`<b>${ITEMS[id].name}</b> ${TARGET[id] === 'foe' ? '적 하수인을' : '아군을'} 하나 고른다.`); this.coach?.did('item'); this.coach?.point(); return; }
    this.held = null; void this.spendItem(slot);
  }
  private async spendItem(slot: number, target?: number): Promise<void> { const from = this.st.slotAt(slot), [id] = this.run.items.splice(slot, 1); this.coach?.did('target'); this.st.hud(this.run, !!this.coach); this.st.hint(''); const evs = this.b.useItem(id, target); for (const x of evs) this.springs.set(x, from); await this.show(evs); }
  private async end(): Promise<void> { if (this.busy || !this.may('end')) return; this.coach?.did('end'); this.held = null; this.snd.ui('bell'); await this.show(this.b.end()); }

  // ───── 연출 ─────
  private readonly voice: Say = beat => this.snd.murmur(this.b.foe.id, beat);
  private get pace(): number { return PACE[this.b.foe.id] ?? 78; }
  /** 큰 대사 상자. 눌러서 넘길 때까지 기다린다 */
  private async speak(lines: readonly string[], mood?: string): Promise<void> { this.hush(); await talkBox(this.st.scene, { id: this.b.foe.id, name: this.b.foe.name, pace: this.pace, voice: this.voice }, lines, mood); }
  private hush(): void { this.typing?.stop(); this.typing = null; this.speech.classList.remove('on'); }
  /** 싸우는 중의 한마디. 조작을 막지 않고 저절로 사라진다. 너무 자주 떠들지 않는다 */
  private quip(cue: Cue, gap = QUIET): void {
    const list = FOE_LINES[this.b.foe.id]?.[cue], now = performance.now(); if (!list || !clock.speed || (cue !== 'low' && now - this.spokeAt < gap)) return;
    const n = this.told[cue] ?? Math.floor(Math.random() * list.length); this.told[cue] = n + 1; this.spokeAt = now; this.hush();
    const face = this.heroes.e.querySelector('.face'); let i = 0; this.speech.classList.add('on'); hop(face, true); if (MOOD[cue]) act(face, MOOD[cue]!, 2200);
    void anim(this.speech, [{ transform: 'scale(.6)' }, { transform: 'none' }], 240);
    const t = (this.typing = typeOut(this.speech, list[n % list.length], this.pace, beat => { this.voice(beat); if (i++ % 2 === 0) hop(face); }));
    void t.done.then(() => setTimeout(() => { if (this.typing === t) this.hush(); }, 1500));
  }
  private async call(text: string, cls = ''): Promise<void> { this.banner.textContent = text; this.banner.className = 'banner on ' + cls; await anim(this.banner, [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.08)', opacity: 1, offset: 0.25 }, { transform: 'translate(-50%,-50%)', opacity: 1, offset: 0.75 }, { transform: 'translate(-50%,-50%) scale(1.1)', opacity: 0 }], 640, { easing: 'ease-out' }); this.banner.className = 'banner'; }
  /** 마지막으로 들이받은 방향. 맞은 쪽이 이리로 밀린다 */
  private push: Pt = { x: 0, y: 0 };
  /** 만화의 소리 글자. 삐뚤게 튀어나와 두어 번 떨다가 사라진다 */
  private pow(p: Pt, text: string, big: boolean): void {
    if (!clock.speed) return; const e = el('div', 'num pow' + (big ? ' big' : ''), text), r = (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 8), f = (k: number, a: number): string => `translate(-50%,-50%) rotate(${a}deg) scale(${k})`; e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; this.st.scene.append(e);
    void anim(e, [{ transform: f(0.3, r * 2) }, { transform: f(1.35, r), offset: 0.18 }, { transform: f(1, r - 4), offset: 0.34 }, { transform: f(1.05, r + 4), offset: 0.5 }, { transform: f(1, r - 2), offset: 0.7, opacity: 1 }, { transform: f(0.8, r), opacity: 0 }], 520, { easing: 'linear' }).then(() => e.remove());
  }
  private num(p: Pt, text: string, cls: string): void { if (!clock.speed) return; const e = el('div', 'num ' + cls, text); e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; this.st.scene.append(e); void anim(e, [{ transform: 'translate(-50%,-50%) scale(.4)' }, { transform: 'translate(-50%,-50%) scale(1.25)', offset: 0.2 }, { transform: 'translate(-50%,-50%) scale(1)', offset: 0.7, opacity: 1 }, { transform: 'translate(-50%,-90%)', opacity: 0 }], 900, { easing: 'ease-out' }).then(() => e.remove()); }
  private async show(evs: Ev[]): Promise<void> {
    this.busy = true; this.coach?.hide(); this.waves = 0; this.extra = 0; this.rival.fresh(); clearTimeout(this.boring); this.look(0); this.glow(); this.layout(); if (evs.some(e => e.t === 'turn')) this.tell(false);
    for (let i = 0; !this.left; i++) {
      if (this.hooking && (i >= evs.length || AFTER_DICE.includes(evs[i].t)) && !evs.slice(i).some(x => x.t === 'roll')) { await this.again(evs, i); if (this.left) return; }
      if (i >= evs.length) break;
      const e = evs[i], _ = (this.next = evs.slice(i + 1)), soft = (x?: Ev) => x?.t === 'hurt' || x?.t === 'shield' || x?.t === 'buff'; this.snd.play(e); if (['turn', 'draw', 'recycle', 'over', 'burn'].includes(e.t) || (e.t === 'summon' && e.side === 'p') || (e.t === 'relic' && ON_FIELD.includes(e.id))) await this.tray.close(); await this.step(e); if (this.lucky && e.t === 'roll') this.bonus(evs, i); if (soft(e) && !soft(evs[i + 1])) await wait(280);
    }
    if (this.left) return; await this.tray.close();
    void this.gate.close(); this.busy = false; this.sync(); this.tell(!this.b.over); if (!this.b.over) { this.coach?.point(); this.boring = window.setTimeout(() => { if (this.speech.isConnected && !this.busy) this.quip('idle'); }, IDLE); }
    if (this.b.over) { this.busy = true; this.glow(); await this.finale(); }
  }
  /** 갈고리 지팡이: 이번 차례에 구를 것이 다 구른 뒤, 그 자리에서 하나 더 굴릴 주사위를 고른다. 고르면 그 일을 at번째에 끼워 넣는다 */
  private async again(evs: Ev[], at: number): Promise<void> {
    this.hooking = false; if (!this.b.canHook()) return; this.st.proc('crook', true); this.snd.ui('pop'); const kind = await this.tray.choose(); if (this.left) return; this.st.letGo('crook', kind === null); if (kind === null) { this.b.passHook(); return; }
    const more = this.b.hook(kind); if (this.b.over) evs.length = at; evs.splice(at, 0, ...more);
  }
  /** 딱 맞춰 던진 덤을 마지막 주사위 뒤에 끼워 넣는다 */
  private bonus(evs: Ev[], from: number): void {
    this.lucky = false; const more = this.b.luck(); if (!more.some(x => x.t === 'snack' && x.got?.length)) return;
    let at = from; evs.forEach((x, k) => { if (k > at && x.t === 'roll') at = k; }); evs.splice(at + 1, 0, ...more); for (const x of more) this.springs.set(x, { x: 640, y: 150 }); this.num({ x: 640, y: 128 }, '딱 맞췄다! 간식 +1', 'name');
  }
  /** 문이 열리고 양이 슉 튀어나와, 손에 닿는 순간 카드가 된다 */
  private async leap(c: Card): Promise<void> {
    const f = this.faces.get(c.uid)!; if (!clock.speed) return; f.style.opacity = '0'; await this.gate.open(); const x = parseFloat(f.style.left);
    await this.vault(plump(c.id, c.fed), { x, y: HAND_Y });
    f.style.opacity = ''; this.fx.puff(x, HAND_Y + 20, 6, '#fff', { r: 9 }); await anim(f, [{ scale: '.6' }, { scale: '1.1', offset: 0.55 }, { scale: '1' }], 200);
  }
  /** 열린 문에서 양이 뛰어올라 to에 내려앉는다. 손패로 오는 양과 바로 소환되는 아기 양이 같은 길로 온다(응태) */
  private async vault(body: HTMLElement, to: Pt): Promise<void> {
    const dx = GATE.x - to.x, dy = GATE.y + 9 - to.y, m = el('div', 'leaper'), at = (tx: number, ty: number, more: string): string => `translate(calc(-50% + ${tx}px),calc(-50% + ${ty}px)) ${more}`;
    m.append(body); m.style.left = to.x + 'px'; m.style.top = to.y + 'px'; this.st.scene.append(m); this.gate.bump(); this.snd.ui('tick');
    if (clock.speed) this.fx.puff(GATE.x - 6, GATE.y + 34, 7, '#fff3e2', { flat: 0.4, up: 14, r: 10 });
    await anim(m, [{ transform: at(dx, dy, 'scale(.4)'), easing: 'ease-out' }, { transform: at(dx - 14, dy + 12, 'scale(1.15,.82)'), offset: 0.24, easing: 'ease-out' }, { transform: at(dx * 0.5, Math.min(dy, 0) - 118, 'scale(.96,1.08) rotate(-13deg)'), offset: 0.62, easing: 'ease-in' }, { transform: at(0, 0, 'scale(1.05,.95) rotate(4deg)') }], 470, { easing: 'linear' });
    m.remove();
  }
  private async step(e: Ev): Promise<void> {
    const node = 'uid' in e ? this.els.get(e.uid) : undefined, at = 'uid' in e ? this.pos(e.uid) : { x: 640, y: 300 };
    switch (e.t) {
      case 'turn': this.toThrow = this.hooking = e.side === 'p'; this.st.root.dataset.turn = e.side; this.glow(); await this.call(e.side === 'p' ? '내 턴' : '적의 턴', 'b-' + e.side); break;
      case 'snack': {
        if (!e.got?.length) { this.snacks(e.now); break; }
        // 받은 간식을 하나씩 주머니에 넣는다
        const now = [...e.now] as Snacks, by = this.springs.get(e); for (const k of e.got) now[k]--;
        if (by) { this.snacks(now); await this.fly(e.got.map(k => ({ k, by })), now); this.snacks(e.now); break; }
        for (const k of e.got) { now[k]++; this.snacks(now); this.snd.ui('tick'); await anim(this.pocket.children[k], [{ translate: '0 -34px', scale: '1.5' }, { translate: '0 0', scale: '1' }], 170); }
        break;
      }
      case 'roll': if (this.toThrow) { this.toThrow = false; this.lucky = await this.tray.aim(); if (this.left) return; } await this.tray.roll(e, () => this.harvest(e)); break;
      case 'relic': {
        // 알림이 뽁 하고 부푼 다음에 힘을 낸다. 간식을 주는 유물이면 그 알림에서 간식이 날아간다(응태)
        if (e.id === 'crook') break; if (this.next.some(x => x.t === 'turn' && x.side === 'p')) await wait(450); // 전투를 여는 유물은 판이 다 깔린 것을 본 다음, 손대기 전에(응태)
        const note = this.st.proc(e.id), then = this.next[0]; await wait(300); this.snd.ui('pop');
        if (note && then?.t === 'snack') this.springs.set(then, note);
        if (note && e.id === 'patch' && this.owed.length) { const had = [...this.b.p.snacks] as Snacks; [...this.pocket.children].forEach((s, k) => { had[k] = Number(s.textContent); }); const got = this.owed; this.owed = []; await this.fly(got.map(k => ({ k, by: note })), had); this.snacks(had); break; }
        await wait(e.id === 'boot' || e.id === 'coin' ? 320 : 160); break;
      }
      case 'food': {
        if (!this.waves && this.next.some(x => x.t === 'wave')) {
          // 차례 처음: 정해진 행동에 드는 만큼을 얹어 한꺼번에 받는 것처럼 보여 준다
          const w = this.brought(); this.waves = w.length; this.extra = w.reduce((n, u) => n + CARDS[u.id].cost, 0) || 1; this.rival.set(0); await this.rival.earn(Math.min(12, e.now + this.extra));
        } else this.rival.set(e.now + this.extra);
        break;
      }
      case 'draw': {
        if (e.side === 'e') break; // 적은 패를 쥐지 않는다. 무엇을 데려올지는 규칙만 안다
        const rest = this.next.findIndex(x => x.t !== 'draw' || x.side !== 'p'); this.coming = rest < 0 ? this.next.length : rest;
        this.count.p++; this.cards.push(e.card); this.layout(); const land = this.leap(e.card), more = this.coming; this.coming = 0; await (more ? wait(330) : land.then(() => { void this.gate.close(); })); break;
      }
      case 'burn': if (e.side === 'p') { this.st.hint(`손패가 가득 차서 ${CARDS[e.card.id].name}이 돌아갔다.`); await wait(300); } break;
      case 'recycle': if (e.side === 'p') { await this.gate.open(); this.gate.bump(); this.num({ x: GATE.x - 30, y: GATE.y - 66 }, '돌아왔다!', 'good'); await wait(260); } break;
      case 'play': case 'summon': {
        const u: Unit = { ...e.unit, sigils: [...e.unit.sigils] }; let from: Pt = { x: this.pos(LEADER[e.side]).x, y: HERO[e.side].y };
        const foe = e.side === 'e' && (e.t === 'play' || this.waves > 0), low = CARDS[u.id].cost;
        if (foe) { const w = e.t === 'summon', n = this.rows.e.length; if (w) { this.waves--; this.extra -= low; } hop(this.heroes.e.querySelector('.face')); await this.rival.put({ x: this.xOf('e', e.at, n + 1), y: ROW.e - 11 }, portrait(u.id), w ? low : 0, u.power >= 5); }
        if (e.t === 'play') { this.count[e.side]--; if (e.side === 'p') { const f = this.faces.get(e.card.uid); if (f) from = { x: parseFloat(f.style.left), y: HAND_Y }; f?.remove(); this.faces.delete(e.card.uid); this.cards = this.cards.filter(c => c.uid !== e.card.uid); } this.pile(); }
        this.rows[e.side].splice(e.at, 0, u); const x = this.addUnit(u); this.layout(); const p = this.pos(u.uid), big = u.power >= 5;
        if (foe) { this.fx.puff(p.x, p.y + 46, big ? 16 : 10, '#fff3e2', { flat: 0.35, up: 10 }); this.shake(big ? 8 : 2); void anim(x, [{ transform: 'translate(-50%,-50%) scale(1.3,.6)' }, { transform: 'translate(-50%,-62%) scale(.9,1.18)' }, { transform: 'translate(-50%,-50%)' }], 230); await wait(big ? 200 : 90); break; }
        if (e.t === 'summon' && e.side === 'p' && u.id === 'lamb' && clock.speed) {
          x.style.visibility = 'hidden'; await this.gate.open(); await this.vault(plump(u.id, [0, 0, 0]), p); x.style.visibility = ''; this.fx.puff(p.x, p.y + 46, 8, '#fff3e2', { flat: 0.35, up: 10 });
          const more = this.next[0]; if (!(more?.t === 'summon' && more.side === 'p') && more?.t !== 'draw') void this.gate.close();
          await anim(x, [{ transform: 'translate(-50%,-50%) scale(1.2,.7)' }, { transform: 'translate(-50%,-58%) scale(.94,1.1)' }, { transform: 'translate(-50%,-50%)' }], 200); break;
        }
        await anim(x, [{ transform: `translate(calc(-50% + ${from.x - p.x}px),calc(-50% + ${from.y - p.y}px)) scale(.5)`, opacity: 0.3 }, { transform: 'translate(-50%,-85%) scale(1.25)', opacity: 1, offset: 0.65 }, { transform: 'translate(-50%,-50%) scale(1.16,.8)', offset: 0.85 }, { transform: 'translate(-50%,-50%)' }], e.t === 'summon' ? 300 : 420, { easing: 'ease-in-out' });
        this.fx.puff(p.x, p.y + 46, big ? 14 : 8, '#fff3e2', { flat: 0.35, up: 10 }); if (big) this.shake(7); await wait(e.t === 'summon' ? 50 : 140); break;
      }
      case 'wave': if (!this.told.wave || Math.random() < 0.4) this.quip('wave'); {
        // 하수인을 세우지 않는 행동은 손으로 판을 톡톡 두드린다
        if (!this.brought().length) { this.extra = 0; await this.rival.put({ x: 775, y: 196 }, null, 1); }
        act(this.heroes.e, 'attack', 260); this.num({ x: 640, y: 158 }, e.name.replace(/!$/, '') + '!', 'name'); void anim(this.heroes.e, [{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(-50%,-50%) scale(1.16)' }, { transform: 'translate(-50%,-50%)' }], 320); await wait(320); break;
      }
      case 'rush': act(this.heroes[e.side], e.side === 'p' ? 'attack' : 'rage', e.side === 'p' ? 500 : 1300); await this.call('돌격!', 'b-' + e.side); break;
      case 'move': { const u = this.unit(e.uid)!, row = this.rows[u.side]; row.splice(row.indexOf(u), 1); row.splice(e.to, 0, u); this.layout(); await wait(160); break; }
      case 'merge': {
        // 합쳐질 양이 날아와 쏙 들어가고, 남은 양이 부풀어 오른다
        const u = this.unit(e.uid), p = this.pos(e.uid); if (!u || !node) break; let mover: HTMLElement | undefined, from: Pt = p;
        if (e.from) { from = this.pos(e.from); mover = this.els.get(e.from); this.els.delete(e.from); this.rows[u.side] = this.rows[u.side].filter(x => x.uid !== e.from); if (u.side === 'e') { this.quip('fuse', 2200); await this.rival.think(260); } else if (Math.random() < 0.5) this.quip('fat'); }
        else if (e.card) { if (Math.random() < 0.5) this.quip('fat'); const f = this.faces.get(e.card.uid); if (f) from = { x: parseFloat(f.style.left), y: HAND_Y }; f?.remove(); this.faces.delete(e.card.uid); this.cards = this.cards.filter(c => c !== e.card && c.uid !== e.card!.uid); this.count.p--; mover = el('div', 'unit s-p'); mover.append(plump(e.card.id, e.card.fed)); mover.style.left = p.x + 'px'; mover.style.top = p.y + 'px'; this.ground.append(mover); }
        if (mover) { if (e.from) { from = { x: parseFloat(mover.style.left), y: parseFloat(mover.style.top) }; mover.style.transition = 'none'; mover.style.left = p.x + 'px'; mover.style.top = p.y + 'px'; } mover.style.zIndex = '12'; await anim(mover, [{ transform: `translate(calc(-50% + ${from.x - p.x}px),calc(-50% + ${from.y - p.y}px))` }, { transform: 'translate(-50%,-95%) scale(1.1)', offset: 0.6 }, { transform: 'translate(-50%,-50%) scale(.5)', opacity: 0.4 }], 340, { easing: 'ease-in' }); mover.remove(); }
        Object.assign(u, e.unit, { sigils: [...e.unit.sigils] }); const fresh = this.addUnit(u); node.remove(); fresh.style.transition = 'none'; this.layout(); void fresh.offsetWidth; fresh.style.transition = '';
        const q = this.pos(e.uid); this.num({ x: q.x, y: q.y - 70 }, '합체!', 'name'); this.fx.stars(q.x, q.y, 8); this.fx.puff(q.x, q.y + 46, 10, '#fff3e2', { flat: 0.35, up: 10 });
        await anim(fresh, [{ transform: 'translate(-50%,-50%) scale(.8,1.25)' }, { transform: 'translate(-50%,-50%) scale(1.35,.8)', offset: 0.4 }, { transform: 'translate(-50%,-58%) scale(.95,1.12)', offset: 0.7 }, { transform: 'translate(-50%,-50%)' }], 360); break;
      }
      case 'attack': {
        const t = this.pos(e.target); if (!node) break; const foe = this.unit(e.uid)?.side === 'e';
        if (foe) {
          // 하수인을 들썩이고, 화살표로 겨냥한 다음 들이받는다
          node.style.zIndex = '20'; await anim(node, [{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(-50%,-60%) scale(1.14)' }], 130); node.style.transform = 'translate(-50%,-60%) scale(1.14)';
          this.snd.ui('tick'); if (clock.speed) this.arc({ x: at.x, y: at.y }, t); this.els.get(e.target)?.classList.add('aimed'); await this.rival.think(e.target === LEADER.p ? 340 : 230); this.arrow.replaceChildren(); this.els.get(e.target)?.classList.remove('aimed'); node.style.transform = '';
        }
        // 뒤로 물러나 납작하게 웅크렸다가, 길쭉해지며 날아가 박고, 잠깐 멈췄다가 튕겨 나온다
        const far = Math.hypot(t.x - at.x, t.y - at.y) || 1, ux = (t.x - at.x) / far, uy = (t.y - at.y) / far, dx = ux * (far - 46), dy = uy * (far - 46), power = this.unit(e.uid) ? this.power(this.unit(e.uid)!) : 1, many = this.rows.p.length + this.rows.e.length > 6;
        const put = (x: number, y: number, more = ''): string => `translate(calc(-50% + ${x}px),calc(-50% + ${y}px)) ${more}`, lean = Math.max(-16, Math.min(16, ux * 26)); node.style.zIndex = '20'; this.push = { x: ux, y: uy }; act(node, 'attack', many ? 240 : 330); this.striker = this.unit(e.uid)?.id ?? '';
        await anim(node, [{ transform: put(0, 0) }, { transform: put(-ux * 20, -uy * 20 + 8, `scale(1.2,.76) rotate(${-lean * 0.5}deg)`), offset: 0.6 }, { transform: put(-ux * 25, -uy * 25 + 9, `scale(1.25,.7) rotate(${-lean * 0.6}deg)`) }], many ? 130 : 190, { easing: 'ease-out' });
        this.snd.dash(e.uid, power); if (clock.speed) { this.fx.puff(at.x - ux * 24, at.y + 44, 5, '#fff3e2', { flat: 0.35, up: 16, r: 10 }); this.fx.streak(at, t, many ? 3 : 4); }
        await anim(node, [{ transform: put(-ux * 25, -uy * 25 + 9, 'scale(1.25,.7)') }, { transform: put(dx * 0.6, dy * 0.6, `scale(.84,1.24) rotate(${lean}deg)`), offset: 0.6 }, { transform: put(dx, dy, `scale(.95,1.1) rotate(${lean}deg)`) }], many ? 110 : 140, { easing: 'ease-in' });
        if (this.next.slice(0, Math.max(0, this.next.findIndex(x => x.t === 'attack' || x.t === 'over')) || 99).some(x => x.t === 'hurt' && x.uid === e.target && e.target < 0 && x.hp <= 0)) await this.finish(e.target === LEADER.e);
        const cx = t.x - ux * 30, cy = t.y - uy * 30, big = power >= 6, word = power <= 2 ? '콩!' : big ? '쾅!' : '퍽!';
        this.fx.boom(cx, cy, big ? 106 : power <= 2 ? 58 : 78); this.pow({ x: cx + (at.x <= t.x ? -1 : 1) * (big ? 76 : 60), y: cy - 34 }, word, big); if (big) this.shake(10); else if (power > 2) this.shake(4);
        void anim(node, [{ transform: put(dx, dy, `scale(1.22,.78) rotate(${lean}deg)`), easing: 'linear' }, { transform: put(dx, dy, `scale(1.16,.84) rotate(${lean}deg)`), offset: 0.24, easing: 'ease-out' }, { transform: put(dx * 0.4, dy * 0.4 - 26, `scale(.94,1.08) rotate(${-lean}deg)`), offset: 0.62, easing: 'ease-in' }, { transform: put(0, 0, 'scale(1.14,.86)'), offset: 0.86 }, { transform: put(0, 0) }], 380).then(() => { node.style.zIndex = ''; }); break;
      }
      case 'poke': { act(node, 'attack', 160); this.striker = this.unit(e.uid)?.id ?? ''; const t = this.pos(e.target), d = el('div', 'spit'); this.st.scene.append(d); await anim(d, [{ left: at.x + 'px', top: at.y + 'px' }, { left: (at.x + t.x) / 2 + 'px', top: Math.min(at.y, t.y) - 40 + 'px' }, { left: t.x + 'px', top: t.y + 'px' }], 300, { easing: 'linear' }); d.remove(); break; }
      case 'quake': {
        if (!node) break; act(node, 'attack', 460); void anim(node, [{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(-50%,-105%) scale(.94,1.1)', offset: 0.55, easing: 'ease-in' }, { transform: 'translate(-50%,-46%) scale(1.18,.8)', offset: 0.75 }, { transform: 'translate(-50%,-50%)' }], 620); this.num({ x: at.x, y: at.y - 60 }, '쿵!', 'name'); await wait(460);
        const row = this.unit(e.uid)?.side === 'e' ? 'p' : 'e'; this.shake(12); for (const u of this.rows[row]) { const t = this.pos(u.uid); this.fx.boom(t.x, t.y + 34, 56); } await wait(120); break;
      }
      case 'burst': this.fx.boom(640, 305, 190); this.shake(12); await wait(160); break;
      case 'hurt': {
        if (e.uid < 0 && e.hp <= 0) await this.finish(e.uid === LEADER.e); act(e.uid < 0 ? this.heroes[e.uid === LEADER.p ? 'p' : 'e'] : node, 'hit');
        const u = this.unit(e.uid); if (u) { u.hp = e.hp; if (node) refreshUnit(node, u, this.power(u)); } else { const s: Side = e.uid === LEADER.p ? 'p' : 'e'; this.hp[s] = e.hp; this.heroes[s].querySelector('.l-hp')!.textContent = String(Math.max(0, e.hp)); this.shake(Math.min(12, 3 + e.dmg)); if (s === 'e' && e.hp > 0) { if (!this.told.low && e.hp <= this.b.e.maxHp * 0.35) this.quip('low'); else if (Math.random() < 0.6) this.quip('hurt'); } }
        this.num(at, '-' + e.dmg, 'bad'); this.fx.stars(at.x, at.y, Math.min(9, 2 + e.dmg)); if (node) { node.classList.add('ouch'); setTimeout(() => node.classList.remove('ouch'), 260); const k = Math.min(30, 10 + e.dmg * 3), { x, y } = this.push; void anim(node.querySelector('.live:not(.mate)')!, [{ transform: 'none' }, { transform: `translate(${x * k}px,${y * k}px) scale(1.3,.66) rotate(${x * 14}deg)`, offset: 0.25 }, { transform: `translate(${x * k * 0.4}px,${y * k * 0.4 - 8}px) scale(.84,1.2) rotate(${-x * 8}deg)`, offset: 0.6 }, { transform: 'none' }], 340, { easing: 'ease-out' }); } this.push = { x: 0, y: 0 }; break;
      }
      case 'heal': { const s: Side = e.uid === LEADER.p ? 'p' : 'e'; this.hp[s] = e.hp; this.heroes[s].querySelector('.l-hp')!.textContent = String(e.hp); this.num(at, '+' + e.n, 'good'); await wait(260); break; }
      case 'shield': { const u = this.unit(e.uid); if (u && node) { u.shield = false; refreshUnit(node, u, this.power(u)); } this.fx.puff(at.x, at.y, 10, '#ffffff'); break; }
      case 'buff': { const u = this.unit(e.uid); if (u && node) { Object.assign(u, e.unit, { sigils: [...e.unit.sigils] }); this.layout(); void anim(node, [{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(-50%,-62%) scale(1.14)' }, { transform: 'translate(-50%,-50%)' }], 280); } break; }
      case 'die': {
        act(node, 'hit');
        this.rows[e.side] = this.rows[e.side].filter(u => u.uid !== e.uid); this.els.delete(e.uid); this.fx.puff(at.x, at.y, 12, '#fff'); if (!node) break;
        void anim(node, [{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: 'translate(-50%,-90%) rotate(25deg)', opacity: 1, offset: 0.35 }, { transform: `translate(-50%,-50%) translate(${(at.x < 640 ? -1 : 1) * 160}px,120px) rotate(220deg) scale(.4)`, opacity: 0 }], 460, { easing: 'ease-in' }).then(() => node.remove()); await wait(240); this.layout(); break;
      }
      case 'return': {
        const u = this.unit(e.uid); if (!u || !node) break; this.rows[u.side] = this.rows[u.side].filter(x => x.uid !== e.uid); this.els.delete(e.uid);
        if (e.undo) { node.remove(); this.count.p++; this.cards.push(e.card!); this.layout(); await anim(this.faces.get(e.card!.uid)!, [{ scale: '.6' }, { scale: '1.08', offset: 0.6 }, { scale: '1' }], 220); break; }
        this.num(at, '반송!', 'name');
        await anim(node, [{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(-50%,-70%) scale(1.15)', offset: 0.35 }, { transform: `translate(calc(-50% + ${640 - at.x}px),calc(-50% + ${HERO[e.side].y - at.y}px)) scale(.3)`, opacity: 0 }], 520, { easing: 'ease-in' });
        node.remove(); if (e.kept && e.card) { this.count[e.side]++; if (e.side === 'p') this.cards.push(e.card); } this.layout(); this.pile(); break;
      }
      case 'back': this.count.p++; this.cards.push(e.card); this.layout(); break;
      case 'item': this.striker = ''; act(this.heroes.p, 'joy', 1400); this.num({ x: 640, y: 300 }, ITEMS[e.id].name, 'name'); await wait(380); break;
      case 'freeze': this.num({ x: 640, y: ROW.e }, '멈춰!', 'name'); await wait(300); break;
      case 'phase': this.st.root.classList.add('rage'); this.shake(12); void anim(this.heroes.e, [{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(-50%,-50%) scale(1.7)' }, { transform: 'translate(-50%,-50%)' }], 700); await wait(500); await this.speak([e.line], 'rage'); break;
      case 'turncoat': { const u = this.rows.p.find(x => x.uid === e.uid); if (!u) break; this.rows.p = this.rows.p.filter(x => x !== u); u.side = 'e'; this.rows.e.splice(e.at, 0, u); this.layout(); await wait(520); break; }
      case 'cold': this.striker = ''; act(this.heroes.p, 'fear', 1500); act(this.heroes.e, 'fear', 1500); this.num({ x: 640, y: 300 }, '새벽 추위가 스민다', 'name'); await wait(500); break;
    }
  }
  /** 막타 컷씬. 한 판에 한 번. 막타를 친 하수인이 없으면(아이템, 추위) 리더끼리 보여 준다 */
  private async finish(win: boolean): Promise<void> {
    if (this.cut || !this.next.some(x => x.t === 'over')) return; this.cut = true; this.hush(); const foe = this.b.foe, sheep = win && this.striker && has('g_' + this.striker) ? this.striker : '';
    await finisher(this.st.root, this.snd, win ? { by: sheep ? 'g_' + sheep : 'l_boy', name: sheep ? CARDS[sheep].name : '양치기', to: 'l_' + foe.id, win } : { by: 'l_' + foe.id, name: foe.name, to: 'l_boy', win });
  }
  private shake(n: number): void { const k = n + 'px'; void anim(this.st.scene, [{ translate: '0 0' }, { translate: `${k} -${k}` }, { translate: `-${k} ${k}` }, { translate: `${k} 0` }, { translate: '0 0' }], 240, { easing: 'linear' }); }
  private async finale(): Promise<void> {
    this.hush(); const says = FOE_LINES[this.b.foe.id]?.[this.b.over!.win ? 'lose' : 'win']; if (says) { await wait(350); await this.speak(says, this.b.over!.win ? 'fear' : 'joy'); }
    const win = this.b.over!.win, h = this.heroes[win ? 'e' : 'p'], p = HERO[win ? 'e' : 'p']; this.st.root.classList.remove('rage'); this.fx.boom(p.x, p.y, 150); this.fx.stars(p.x, p.y, 18); this.shake(14);
    await anim(h, [{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(-50%,-50%) rotate(-14deg) scale(1.15)', offset: 0.3 }, { transform: 'translate(-50%,60%) rotate(40deg) scale(.4)', opacity: 0 }], 900, { easing: 'ease-in', fill: 'forwards' });
    this.st.onItem = null; this.quiet();
    // 보상이 남았으면 이긴 것만 짧게 알리고 보상 창(reward.ts)으로 넘긴다
    if (win && !(this.b.foe.trick && this.run.region + 1 >= PLAY_REGIONS)) { await this.call('승리!', 'b-p'); return this.done(); }
    const o = el('div', 'result ' + (win ? 'win' : 'lose')), herd = el('div', 'cheer'); for (const id of (win ? this.b.p.board : this.b.e.board).slice(0, 6).map(u => u.id)) herd.append(stand(id));
    o.append(el('h2', '', win ? '승리!' : '패배'), herd, el('p', '', win ? `${this.b.foe.name}이 도망쳤다. 이제 고객님 댁이다.` : '양치기 소년이 쓰러졌다. 오늘 밤은 여기까지.'), button(win ? '배달 마치기' : '끝내기', 'shut', () => this.done())); this.st.scene.append(o);
  }
}
