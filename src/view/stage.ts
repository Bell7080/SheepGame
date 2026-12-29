// 밤 들판. 모든 장면의 바탕이고, 울타리 너머 배차 담당 양과 말풍선, 상단 표시줄을 맡는다.
import { MAX_ITEMS, type Run } from '../sim/run';
import { CARDS, ITEMS, RELICS, makeCard } from '../sim/cards';
import { LAMB, diceOf } from '../sim/dice';
import { REGIONS } from '../sim/leaders';
import { BACKDROPS } from '../art/backdrops';
import { icon } from '../art/icons';
import { piece } from '../art/portraits';
import { ANY, knowDice, anim, button, clock, el, tip, rich } from './dom';
import { cardEl, describe, fitPeek, itemTag, peekEl, relicTag, tierTag } from './card';
import { typeOut, type Say, type Typing } from './talk';
import { toneLayers } from './tone';
import { scenery, type Sky } from './scenery';
import { Teller, type Mood } from './teller';
import type { Card, RelicId, Unit } from '../sim/types';

/** 배차 담당 양이 한 글자를 말하는 시간 */
const CHAR = 68;

/** 농장 울타리에 걸린 팻말. 누르면 양 떼를 본다 */
function farmSign(n: number, on: () => void): HTMLButtonElement { const b = el('button', 'farm', `<b>내 양 ${n}</b>`); b.type = 'button'; b.addEventListener('click', on); return b; }
/** 양들이 모여 서는 자리(w×h). 다 들어가는 가장 큰 크기로 맞춘다. */
export function herd(n: number, w: number, h: number, most = 1.2, cell = [164, 184]): HTMLElement {
  const g = el('div', 'flock'); let z = most;
  while (z > 0.4 && Math.ceil(n / Math.floor(w / (cell[0] * z))) * cell[1] * z > h) z -= 0.02;
  g.style.width = w + 'px'; g.style.setProperty('--z', z.toFixed(2)); return g;
}

/** 유물 알림이 떠 있는 시간(ms) */
const STAY = 7000;
export class Stage {
  readonly root = document.getElementById('stage')!;
  readonly scene = el('div', 'scene');
  private readonly field = el('div', 'field tabletop');
  private readonly line = el('div', 'line');
  private readonly bar = el('div', 'bar');
  private readonly tipBox = el('div', 'tip');
  private readonly teller = new Teller();
  private readonly veil = el('div', 'veil');
  private seen = { hay: 0, hp: 0, deck: 0 };
  private lag = 0;
  /** 지금 뽑힐 수 있는 양. 전투 화면이 남은 덱으로 바꿔 둔다 */
  drawable: () => readonly Card[] = () => [];
  onSay: Say = () => {};
  private typing: Typing | null = null;
  /** 위쪽 줄의 소모 아이템을 눌렀을 때. 전투 화면이 맡는다 */
  onItem: ((slot: number) => void) | null = null;

  constructor() {
    this.line.setAttribute('role', 'status');
    const hedge = el('div', 'hedge'); hedge.append(piece('p_hedge', 320));
    this.root.append(this.field, this.teller.canvas, hedge, el('div', 'air'), this.scene, this.line, this.bar, this.procs, this.tipBox, ...toneLayers(), this.veil);
    const fit = () => { const k = Math.min(innerWidth / 1280, innerHeight / 720); this.root.style.transform = `translate(-50%,-50%) scale(${k})`; };
    addEventListener('resize', fit); fit();
    // 양을 끌다가 유물 알림 위에서 놓아도 판이 알아듣게 한다
    this.root.addEventListener('pointerdown', e => { if (!this.procs.contains(e.target as Node)) this.procs.classList.add('off'); }, true);
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => this.procs.classList.remove('off'));
    this.root.addEventListener('pointerover', e => {
      const t = e.target as HTMLElement, i = t.closest('[data-tip]') as HTMLElement | null; clearTimeout(this.lag); if (this.tipBox.contains(t)) return;
      // 누를 이름이 든 설명 상자는 손이 건너올 틈을 준다
      if (!i && this.tipBox.matches('.on:has(.who)')) this.lag = window.setTimeout(() => this.hint(''), 260); else this.hint(i?.dataset.tip ?? '', i);
    });
    // 설명문 속 이름을 누르면 카드가 뜬다. 고르는 단추 안에 있어도 단추는 눌리지 않는다
    this.root.addEventListener('click', e => { const w = (e.target as HTMLElement).closest<HTMLElement>('[data-show]'); if (!w) return; e.stopPropagation(); e.preventDefault(); this.hint(''); if (w.dataset.show === ANY) this.deckView(this.drawable(), '뽑을 수 있는 양'); else this.show(w.dataset.show!); }, true);
  }
  ready(): void { this.region(0); this.mood('calm'); }
  /** 배차 담당 양의 자세. 다음에 바꿀 때까지 이어진다. */
  mood(m: Mood): void { this.teller.mood(m); }
  /** 배차 담당 양이 말한다. 글자가 차례로 나타나고 몸이 들썩인다. 빈 글이면 말풍선을 치운다. 다 말하면 끝난다 */
  async say(text: string): Promise<void> {
    this.typing?.stop(); this.line.replaceChildren(); this.teller.talk(0); if (!text) return;
    this.typing = typeOut(this.line, text, CHAR, beat => { this.teller.talk(160); this.onSay(beat); });
    void anim(this.line, [{ opacity: 0, transform: 'translateX(-14px) scale(.94)' }, { opacity: 1, transform: 'none' }], 220);
    await this.typing.done;
  }
  /** 설명 상자를 가리킨 것 바로 아래에 띄운다. 아래가 좁으면 위에 */
  hint(html: string, by: HTMLElement | null = null): void {
    this.tipBox.classList.toggle('on', !!html); if (!html) return; this.tipBox.innerHTML = html; if (!by) return;
    const r = this.root.getBoundingClientRect(), k = r.width / 1280, b = by.getBoundingClientRect(), x = (b.left - r.left) / k, y = (b.top - r.top) / k, w = b.width / k, h = b.height / k, tw = this.tipBox.offsetWidth, th = this.tipBox.offsetHeight;
    const left = x + w / 2 - tw / 2, top = y + h + 12 + th < 712 ? y + h + 12 : y - th - 12;
    Object.assign(this.tipBox.style, { left: Math.max(10, Math.min(1270 - tw, left)) + 'px', top: Math.max(10, Math.min(710 - th, top)) + 'px' });
  }
  /** 힘을 낸 유물이 튀어 오른다 */
  flash(r: RelicId): void { const e = this.bar.querySelector(`[data-relic=${r}]`); if (e) void anim(e, [{ transform: 'none' }, { transform: 'scale(1.7) rotate(-8deg)' }, { transform: 'none' }], 460); }
  private readonly procs = el('div', 'procs');
  /** 알림은 세로 가운데를 기준으로 늘어선다(응태). 하나가 늘거나 줄면 나머지가 새 자리로 미끄러진다 */
  private shift(change: () => void): void {
    const y = (e: HTMLElement) => e.offsetTop, was = new Map(([...this.procs.children] as HTMLElement[]).map(e => [e, y(e)])); change();
    for (const [e, from] of was) if (e.isConnected && Math.abs(from - y(e)) > 1) void anim(e, [{ transform: `translateY(${from - y(e)}px)` }, { transform: 'none' }], 260, { easing: 'ease-out', composite: 'add' });
  }
  /** 유물이 힘을 냈다. 왼쪽 가운데에 유물과 설명이 떠 있다가 STAY 뒤에 사라진다(응태). 누르면 바로 치운다. hold면 letGo를 부를 때까지 시간을 재지 않는다 */
  proc(r: RelicId, hold = false): HTMLElement | null {
    this.flash(r); if (!clock.speed) return null; const d = RELICS[r]; let e = this.procs.querySelector<HTMLElement>(`[data-proc=${r}]:not(.going)`);
    if (e) void anim(e, [{ transform: 'none' }, { transform: 'scale(1.16) rotate(-2deg)' }, { transform: 'none' }], 320);
    else {
      const note = e = el('div', 'proc', `<i class="sticker t${d.tier}">${icon(r)}</i><b>${d.name}</b><p>${rich(d.text)}</p>`); e.dataset.proc = r; e.setAttribute('role', 'button'); e.addEventListener('click', () => this.dismiss(note));
      this.shift(() => this.procs.append(note)); void anim(e, [{ transform: 'translateX(-120%)' }, { transform: 'none', offset: 0.45 }, { transform: 'scale(1.16) rotate(-2deg)', offset: 0.72 }, { transform: 'none' }], 480, { easing: 'ease-out' });
      const all = this.procs.querySelectorAll<HTMLElement>('.proc:not(.going)'); if (all.length > 4) this.dismiss(all[0]);
    }
    clearTimeout(Number(e.dataset.timer)); if (!hold) this.letGo(r); return e;
  }
  /** 지금부터 STAY 뒤에 치운다. now면 바로 치운다 */
  letGo(r: RelicId, now = false): void { const e = this.procs.querySelector<HTMLElement>(`[data-proc=${r}]:not(.going)`); if (!e) return; if (now) return this.dismiss(e); clearTimeout(Number(e.dataset.timer)); e.dataset.timer = String(window.setTimeout(() => this.dismiss(e), STAY)); }
  private dismiss(e: HTMLElement): void { if (e.classList.contains('going')) return; clearTimeout(Number(e.dataset.timer)); e.classList.add('going'); void anim(e, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(-60px)', opacity: 0 }], 380).then(() => this.shift(() => e.remove())); }
  /** 카드에 올리면 설명이 뜨게 한다. */
  explain(e: HTMLElement, c: Card | Unit): HTMLElement { e.dataset.tip = describe(c); return e; }
region(i: number): void { const t = REGIONS[i].tint; this.root.dataset.region = t; if (t === 'meadow') this.sky('night'); else { this.now = null; this.field.replaceChildren(); this.field.style.backgroundImage = `url(${BACKDROPS[t]})`; } }
  private now: Sky | null = null;
  /** 여러 장을 겹친 배경으로 바꾼다. 다음에 바꿀 때까지 이어진다 */
  sky(name: Sky): void { if (this.now === name) return; this.now = name; this.field.style.backgroundImage = ''; this.field.replaceChildren(scenery(name)); }
  /** lesson이면 튜토리얼이라 소모 아이템 칸만 보여 준다 */
  hud(run: Run | null, lesson = false): void {
    this.bar.replaceChildren(); if (!run) { this.seen = { hay: 0, hp: 0, deck: 0 }; return; }
    if (this.root.dataset.scene !== 'battle') this.drawable = () => run.deck;
    knowDice(diceOf(r => run.relics.includes(r), run.extra).filter(d => d.id !== LAMB).map(d => d.faces));
    if (lesson) { const left = el('div', 'bar-l'); left.append(this.pack(run)); this.bar.append(left); return; }
    const life = el('span', 'life', `${icon('hp')}<b>${run.hp}</b><small>/${run.maxHp}</small>`); life.dataset.tip = tip('체력', '0이 되면 패배한다. 전투가 끝나도 회복되지 않는다.'); life.classList.toggle('low', run.hp <= run.maxHp * 0.35);
    const dh = this.seen.deck ? run.hp - this.seen.hp : 0; if (dh) life.append(el('em', dh > 0 ? 'gain' : 'gain down', (dh > 0 ? '+' : '') + dh));
    const hay = el('span', 'hay', `${icon('hay')}<b>${run.hay}</b>`); hay.dataset.tip = tip('짚', '상점에서 쓰는 재화.');
    const deck = farmSign(run.deck.length, () => this.deckView(run.deck)), left = el('div', 'bar-l');
    // 전투에서는 양치기 옆 하트가 체력을 보여 주므로 위쪽에는 적지 않는다
    if (this.root.dataset.scene !== 'battle') left.append(life);
    left.append(hay, this.pack(run)); this.bar.append(left, deck);
    const shelf = el('div', 'relics', run.relics.map(r => `<i class="sticker t${RELICS[r].tier}" data-relic="${r}">${icon(r)}</i>`).join('')); shelf.querySelectorAll<HTMLElement>('i').forEach((e, i) => { const r = RELICS[run.relics[i]]; e.dataset.tip = tip(r.name, r.text, relicTag(r.tier)); }); this.bar.append(shelf);
    const d = run.hay - this.seen.hay; if (d) { const p = el('em', d > 0 ? 'gain' : 'gain down', (d > 0 ? '+' : '') + d); hay.append(p); }
    if (this.seen.deck && this.seen.deck !== run.deck.length) void anim(deck, [{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], 340);
    this.seen = { hay: run.hay, hp: run.hp, deck: run.deck.length };
  }
  /** 소모 아이템 칸 세 개. 빈 칸도 보여 준다 */
  private pack(run: Run): HTMLElement {
    const p = el('div', 'pack-row');
    for (let i = 0; i < MAX_ITEMS; i++) {
      const id = run.items[i]; if (!id) { const e = el('i', 'potion empty', icon('gift')); e.dataset.tip = tip('빈 칸', `소모 아이템은 ${MAX_ITEMS}개까지 가진다.`); p.append(e); continue; }
      const b = el('button', `potion item sticker t${ITEMS[id].tier}`, icon(id)); b.type = 'button'; b.dataset.slot = String(i); b.setAttribute('aria-label', ITEMS[id].name);
      b.dataset.tip = tip(ITEMS[id].name, ITEMS[id].text, itemTag(ITEMS[id].tier));
      b.addEventListener('click', () => this.onItem?.(i)); p.append(b);
    }
    return p;
  }
  /** 아이템 칸의 한가운데(무대 좌표). 고르는 화살표가 여기서 나간다 */
  slotAt(i: number): { x: number; y: number } { const e = this.bar.querySelector(`[data-slot="${i}"]`), r = this.root.getBoundingClientRect(), k = r.width / 1280; if (!e) return { x: 150, y: 40 }; const b = e.getBoundingClientRect(); return { x: (b.left + b.width / 2 - r.left) / k, y: (b.bottom - r.top) / k }; }
  /** 고르는 중인 아이템 칸에 표시한다. 없으면 -1 */
  pickSlot(i: number): void { this.bar.querySelectorAll<HTMLElement>('.potion').forEach((e, n) => e.classList.toggle('picked', n === i)); }
  /** 하수인 카드 한 장을 크게 띄운다. 아무 데나 누르면 닫힌다 */
  private show(id: string): void {
    const o = el('div', 'overlay solo'), e = peekEl(makeCard(id)), close = () => { o.remove(); removeEventListener('keydown', key); }, key = (k: KeyboardEvent) => { if (k.key === 'Escape') close(); };
    if (CARDS[id].kind !== 'sheep') e.querySelector('.c-cost')?.remove(); // 아이템으로만 나오는 하수인은 값이 없다
    o.append(e); o.addEventListener('click', close); addEventListener('keydown', key); this.root.append(o); fitPeek(e); void anim(e, [{ transform: 'scale(.9)' }, { transform: 'scale(1.7)' }, { transform: 'scale(1.6)' }], 240);
  }
  /** 지금 장면의 배경을 창 뒤에 깐다. 어둡게 하는 것은 창의 스타일이 맡는다 */
  backdrop(o: HTMLElement): void { if (this.now) o.prepend(scenery(this.now)); else o.style.backgroundImage = this.field.style.backgroundImage; }
  /** 울타리 안에 모인 양 떼. 왼쪽 판에서 정렬하고 등급으로 거른다 */
  deckView(deck: readonly Card[], name = '내 양'): void {
    const o = el('div', 'overlay pen'), g = herd(deck.length, 990, 500, 0.92, [204, 226]), close = () => { o.remove(); removeEventListener('keydown', key); }, key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    const all = deck.map((c, i) => ({ i, tier: CARDS[c.id].tier ?? 0, power: c.power, hp: c.hp, e: this.explain(cardEl(c), c) }));
    const rail = (cls: string) => { const r = el('div', 'rail ' + cls); for (let i = 0; i < 10; i++) r.append(piece('p_fence', 150)); return r; };
    const side = el('div', 'sift'); let by: 'i' | 'tier' | 'power' | 'hp' = 'i', back = false, only = -1;
    /** 고른 정렬과 등급대로 다시 놓는다. 같은 값이면 얻은 순서 */
    const lay = (): void => {
      const list = all.filter(x => only < 0 || x.tier === only).sort((a, b) => (by === 'i' ? a.i - b.i : b[by] - a[by]) * (back ? -1 : 1) || a.i - b.i);
      g.replaceChildren(...list.map(x => x.e));
      side.querySelectorAll<HTMLElement>('button').forEach(b => { const on = b.dataset.by ? b.dataset.by === by : Number(b.dataset.only) === only; b.classList.toggle('on', on); b.classList.toggle('back', on && back); b.setAttribute('aria-pressed', String(on)); });
    };
    side.append(el('h3', '', '정렬'));
    for (const [k, label] of [['i', '획득 순'], ['tier', '등급'], ['power', `${icon('power')}공격력`], ['hp', `${icon('hp')}체력`]] as const) {
      // 고른 것을 또 누르면 거꾸로
      const b = button(label, 'sift-b', () => { back = by === k && !back; by = k; lay(); }); b.dataset.by = k; side.append(b);
    }
    side.append(el('h3', '', '필터'));
    for (const t of [-1, 0, 1, 2]) {
      const n = all.filter(x => t < 0 || x.tier === t).length, b = button(`${t < 0 ? '전체' : tierTag(t as 0 | 1 | 2)}<b>${n}</b>`, 'sift-b', () => { only = only === t ? -1 : t; lay(); }); b.dataset.only = String(t); b.disabled = !n; side.append(b);
    }
    lay(); this.backdrop(o);
    o.append(el('h2', '', `${name} ${deck.length}마리`), rail('back'), side, g, rail('front'), button('닫기', 'shut', close)); addEventListener('keydown', key); this.root.append(o);
  }
  /** 지역에 들어설 때 뜨는 장 제목. 누르면 바로 넘어간다. */
  async chapter(small: string, big: string): Promise<void> {
    if (!clock.speed) return;
    const o = el('div', 'chapter', `<p>${small}</p><h2>${big}</h2>`); this.root.append(o);
    await new Promise<void>(done => { o.addEventListener('click', () => done()); setTimeout(done, 1900 / clock.speed); });
    await anim(o, [{ opacity: 1 }, { opacity: 0 }], 300, { easing: 'linear', fill: 'forwards' }); o.remove();
  }
  /** 장면을 갈아 끼운다. */
  async swap(cls: string): Promise<HTMLElement> {
    this.procs.replaceChildren();
    this.hint(''); this.veil.classList.add('on'); await anim(this.veil, [{ opacity: 0 }, { opacity: 1 }], 200, { easing: 'linear' });
    this.scene.className = 'scene ' + cls; this.scene.replaceChildren(); this.root.dataset.scene = cls.split(' ')[0] === 'battle' ? 'battle' : cls; if (cls === 'battle') this.say('');
    void anim(this.veil, [{ opacity: 1 }, { opacity: 0 }], 260, { easing: 'linear' }); this.veil.classList.remove('on');
    return this.scene;
  }
}
