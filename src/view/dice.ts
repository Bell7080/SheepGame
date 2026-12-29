// 주사위 판. 평소에는 왼쪽 아래에 작게 놓여 있고, 굴릴 때는 가운데로 나와 크게 보인다. 판에 놓여 있던 주사위가 한꺼번에 탁 튀어올랐다가 하나씩 떨어져 깔리고, 위로 나온 눈만큼 받는다.
// 어떤 면이 나올지는 규칙이 정하고 여기서는 그 면이 위로 오게 굴린다.
import { LAMB, RAINBOW, type Die, type Rolled } from '../sim/dice';
import type { Ev } from '../sim/types';
import type { Sound } from '../audio/sound';
import { dieFace } from '../art/dice';
import { gauge, sheepButton } from '../art/gauge';
import { icon } from '../art/icons';
import { piece } from '../art/portraits';
import { SNACKS, type SnackId } from '../sim/cards';
import { button, anim, clock, el, wait, tip } from './dom';

/** 면 번호 → 그 면을 위로 올리는 회전(앞, 뒤, 오른쪽, 왼쪽, 위, 아래) */
const TURN = [[0, 0], [0, 180], [0, -90], [0, 90], [-90, 0], [90, 0]] as const;
/** 주사위 한 변의 절반, 판의 크기. 스타일의 --d, .board와 맞춘다 */
const HALF = 29, W = 560, H = 377;
/** 주사위 하나가 떨어지고 다음 것이 떨어질 때까지의 사이, 떨어진 뒤 잔걸음으로 튀는 시간 */
const BEAT = 300, SETTLE = 260;
/** 게이지의 노란 칸(0~1), 가득 차는 데 걸리는 시간. 덤이 너무 쉬우면 칸을 줄인다. TAP보다 짧게 누르면 던지지 않는다 */
const PERFECT = [0.86, 0.95] as const, SWEEP = 1200, TAP = 140;
/** 누른 지 ms가 지났을 때 게이지. 찼다 줄었다 하고, 가득 찰수록 빨라진다 */
const level = (ms: number): number => { const k = (ms / SWEEP) % 2; return (k < 1 ? k : 2 - k) ** 1.3; };
const NAMES = [...SNACKS, '무지개', '양'];
/** 주사위 수마다 멈추는 자리(판 가운데가 0, 0) */
const SPOTS: Record<number, readonly (readonly [number, number])[]> = {
  3: [[-150, 16], [2, -34], [150, 22]], 4: [[-164, -26], [-54, 46], [58, -44], [164, 30]], 5: [[-168, -24], [-84, 58], [0, -56], [86, 56], [168, -26]],
};
interface Spot { x: number; y: number; angle: number }

const IDLE = '간식 주사위';
export class DiceView {
  readonly el = el('div', 'tray');
  private readonly label = el('div', 'tray-label'); private readonly board = el('div', 'board');
  /** 작게 놓여 있을 때만 뜨는 설명 */
  private about = '';
  private open = false; private rush = false; private dice: { e: HTMLElement; spot: Spot }[] = [];
  /** 판 아래에 뜨는 게이지. 노란 칸(PERFECT)에서 떼면 덤이 있고, 셀수록 주사위가 높이 튄다 */
  private readonly meter = el('button', 'meter', gauge(PERFECT, piece('c_lamb', 264).toDataURL()) + sheepButton() + '<b></b>');
  private force = 0.5; private cut: (() => void) | null = null;
  /** 하나 더 굴릴 주사위를 고르는 중일 때, 고른 것을 받는다 */
  private pick: ((kind: SnackId | null) => void) | null = null;
  private readonly skip = button('건너뛰기', 'shut dice-skip', () => this.pick?.(null));

  constructor(dice: readonly Die[], private readonly snd: Sound) {
    const scene = el('div', 'dice-scene'); this.board.append(piece('b_tray', W)); scene.append(this.board); this.meter.type = 'button'; this.meter.hidden = true; this.skip.hidden = true; this.el.append(scene, this.label, this.meter, this.skip);
    this.lay(dice.map(d => ({ ...d, face: 0, value: d.faces[0] }))); this.label.textContent = IDLE;
    // 구르는 동안 누르면 빨리 멈춘다
    this.el.addEventListener('pointerdown', () => { if (!this.open || this.cut) return; this.rush = true; for (const a of this.el.getAnimations({ subtree: true })) a.playbackRate = 4; for (const t of document.querySelectorAll('.morsel')) for (const a of t.getAnimations()) a.playbackRate = 4; });
  }
  /** 주사위 밑에 붙은 '+2' 쪽지. 간식이 여기서 튀어나온다 */
  tag(id: number): Element | null { return this.board.querySelector(`.die[data-kind="${id}"] small`); }
/** 굴러 나온 주사위들이 놓인 그대로, 하나를 골라 더 굴릴 기회를 준다. 넘기면 null */
  async choose(): Promise<SnackId | null> {
    if (!clock.speed) return null; await this.show(); this.label.textContent = '하나 골라 더 굴려요!'; this.el.classList.remove('jack'); this.el.classList.add('choose', 'dusk'); this.skip.hidden = false; this.snd.ui('up');
    const kind = await new Promise<SnackId | null>(done => { this.pick = done; this.cut = () => done(null); });
    this.pick = this.cut = null; this.skip.hidden = true; this.el.classList.remove('choose', 'dusk'); this.snd.ui('tick'); return kind;
  }
  ms(t: number): number { return this.rush ? t * 0.3 : t; }

  /** 멈춘 자리에 주사위를 놓는 변환. lift는 판에서 뜬 높이, spin은 아직 남은 회전 */
  private static pose(face: number, s: Spot, lift = 0, spin: readonly [number, number, number] = [0, 0, 0]): string {
    const turn = `rotateZ(${(s.angle + spin[2]).toFixed(1)}deg) rotateX(${spin[0].toFixed(1)}deg) rotateY(${spin[1].toFixed(1)}deg) rotateX(${TURN[face][0]}deg) rotateY(${TURN[face][1]}deg)`;
    // 비스듬할 때는 가장 낮은 모서리가 판에 닿는 만큼 중심을 올린다
    const m = new DOMMatrix(turn), z = HALF * (Math.abs(m.m13) + Math.abs(m.m23) + Math.abs(m.m33));
    return `translate3d(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px,${(z + lift).toFixed(1)}px) ${turn}`;
  }
  /** 멈춘 주사위의 바깥 윤곽. 눈에서 여덟 꼭짓점을 지나는 선이 판에 닿는 자리를 이어, 어느 쪽으로 누웠든 같은 굵기의 테가 된다(응태). 눈의 자리는 .dice-scene의 perspective와 .board의 기울기에서 온다 */
  private static outline(face: number, s: Spot): string {
    const m = new DOMMatrix(DiceView.pose(face, s)), tilt = 20 * Math.PI / 180, ey = (0.38 - 0.5) * 377, ez = 1150, E = { x: 0, y: ey * Math.cos(tilt) + ez * Math.sin(tilt), z: ez * Math.cos(tilt) - ey * Math.sin(tilt) }, pts: [number, number][] = [];
    for (const x of [-HALF, HALF]) for (const y of [-HALF, HALF]) for (const z of [-HALF, HALF]) { const p = m.transformPoint(new DOMPoint(x, y, z)), t = (1 - E.z) / (p.z - E.z); pts.push([E.x + t * (p.x - E.x), E.y + t * (p.y - E.y)]); }
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const half = (list: [number, number][]): [number, number][] => { const h: [number, number][] = []; for (const p of list) { while (h.length > 1) { const [a, b] = h.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; h.pop(); } h.push(p); } h.pop(); return h; };
    return 'M' + [...half(pts), ...half([...pts].reverse())].map(p => p.map(n => n.toFixed(1)).join(' ')).join('L') + 'Z';
  }
  /** 주사위 하나를 만든다 */
  private make(d: Rolled, spot: Spot): HTMLElement {
    const b = el('div', `die k${d.id}`, `<span class="shade"></span><svg class="ring"><path d="${DiceView.outline(d.face, spot)}"/></svg><span class="cube">${d.faces.map((v, i) => `<i class="f${i}${i === d.face ? ' top' : ''}">${dieFace(v, d.id * 6 + i + 1, d.id, d.id === LAMB && v ? icon('recruit') : '')}</i>`).join('')}</span>`);
    b.dataset.kind = String(d.id); b.setAttribute('role', 'button'); b.setAttribute('aria-label', `${NAMES[d.id]} 주사위 ${d.value}`);
    b.querySelector<HTMLElement>('.cube')!.style.transform = DiceView.pose(d.face, spot); b.querySelector<HTMLElement>('.shade')!.style.transform = `translate3d(${spot.x + 4}px,${spot.y + 6}px,1px) rotateZ(${spot.angle}deg)`;
    const tag = el('small', '', d.id === LAMB ? (d.value ? '아기 양!' : '꽝') : `${d.id === RAINBOW ? '' : icon(`snack${d.id as SnackId}`)}+${d.value}`); tag.style.translate = `${spot.x}px ${spot.y + 46}px 72px`; b.append(tag);
    b.addEventListener('click', e => { if (this.pick && d.id < 3) { e.stopPropagation(); this.pick(d.id as SnackId); } }); return b;
  }
  private spot(i: number, count: number): Spot { const [x, y] = SPOTS[count][i], r = (n: number) => (Math.random() - 0.5) * n; return { x: x + r(34), y: y + r(44), angle: r(76) }; }
  private lay(dice: readonly Rolled[]): void {
    this.about = tip('간식 주사위', `턴마다 1번 굴린다. 게이지를 꾹 누르다 노란 칸에서 떼면 간식을 1개 더 받는다.${dice.map(d => `</p><p>${NAMES[d.id]} ${d.id === LAMB ? '아기 양이 나온다' : [...d.faces].sort((a, b) => a - b).map(v => `[${v}]`).join('')}`).join('')}`);
    for (const x of this.dice) x.e.remove(); this.dice = dice.map((d, i) => { const spot = this.spot(i, dice.length); return { spot, e: this.make(d, spot) }; }); this.board.append(...this.dice.map(x => x.e)); if (!this.open) this.el.dataset.tip = this.about;
  }
  private async show(): Promise<void> { if (this.open) return; this.open = true; delete this.el.dataset.tip; this.rush = false; this.el.classList.add('big'); await wait(180); }
  /** 게이지를 띄우고 꾹 눌렀다 뗄 때까지 기다린다. 누르는 동안 찼다 줄었다 한다. 나올 눈은 바뀌지 않고, 노란 칸에서 뗐으면 true */
  async aim(): Promise<boolean> {
    this.force = 0.5; if (!clock.speed) return false; this.el.classList.add('aim', 'dusk'); for (const x of this.dice) x.e.querySelector('small')!.style.opacity = '0'; await this.show();
    const m = this.meter, say = this.label, idle = '꾹 눌렀다 떼면 던져요!'; let t0 = 0, notch = 0;
    const paint = (at: number) => this.el.style.setProperty('--at', at.toFixed(3)); paint(0); say.textContent = idle; m.querySelector('b')!.textContent = '꾹!'; m.setAttribute('aria-label', idle); m.hidden = false; m.disabled = false; m.className = 'meter';
    const at = await new Promise<number>(done => {
      const off = new AbortController(), on = { signal: off.signal }, end = (v: number) => { t0 = 0; this.cut = null; off.abort(); done(v); };
      const tick = () => { if (!t0 || !this.el.isConnected) return; const v = level(performance.now() - t0), n = Math.floor(v * 10); paint(v); if (n !== notch) { notch = n; this.snd.ui('charge', n); } requestAnimationFrame(tick); };
      const press = () => { if (t0) return; t0 = performance.now(); notch = 0; m.classList.add('held'); this.el.classList.add('charge'); this.snd.ui('tick'); for (const x of this.dice) void anim(x.e, [{ translate: '0 0' }, { translate: '0 -10px 26px' }, { translate: '0 0' }], 170, { easing: 'ease-out' }); say.textContent = '지금 떼면 던져요!'; requestAnimationFrame(tick); };
      const rest = (text: string) => { t0 = 0; paint(0); m.classList.remove('held'); this.el.classList.remove('charge'); say.textContent = text; };
      // 톡 누르기만 하면 던지지 않고 다시 알려 준다
      const free = () => { if (!t0) return; const ms = performance.now() - t0; if (ms < TAP) { rest('꾹 누르고 있어 봐요!'); void anim(m, [{ rotate: '0deg' }, { rotate: '-2deg' }, { rotate: '2deg' }, { rotate: '0deg' }], 220); } else { paint(level(ms)); end(level(ms)); } };
      const fire = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter';
      this.el.addEventListener('pointerdown', e => { e.stopPropagation(); if (e.button || !e.isPrimary) return; this.el.setPointerCapture(e.pointerId); press(); }, on);
      this.el.addEventListener('pointerup', e => { if (e.isPrimary) free(); }, on); this.el.addEventListener('pointercancel', () => rest(idle), on); this.el.addEventListener('contextmenu', e => e.preventDefault(), on);
      addEventListener('keydown', e => { if (!fire(e)) return; e.preventDefault(); if (!e.repeat) press(); }, on); addEventListener('keyup', e => { if (!fire(e)) return; e.preventDefault(); free(); }, on); addEventListener('blur', () => rest(idle), on);
      this.cut = () => end(-1);
    });
    m.disabled = true; m.classList.remove('held'); this.el.classList.remove('charge'); if (at < 0) { m.hidden = true; return false; }
    const good = at >= PERFECT[0] && at <= PERFECT[1]; this.force = at; m.classList.add(good ? 'good' : 'done'); say.textContent = good ? '딱 좋아!' : at > PERFECT[1] ? '너무 셌다!' : at > 0.5 ? '세게!' : at > 0.2 ? '살살!' : '톡…'; this.snd.ui(good ? 'up' : 'tick');
    void anim(this.label, [{ transform: 'scale(1.35)' }, { transform: 'none' }], 260); await wait(good ? 240 : 60); return good;
  }
  /** 기다리던 게이지를 치운다 */
  drop(): void { this.cut?.(); }
  async close(): Promise<void> { if (!this.open) return; await wait(this.ms(300)); this.open = false; this.el.dataset.tip = this.about; this.meter.hidden = true; this.el.classList.remove('big', 'aim', 'dusk', 'jack'); for (const x of this.dice) x.e.classList.remove('ding'); this.label.textContent = IDLE; await wait(160); }

  /** 놓여 있던 자리에서 탁 튀어올라 돌다가 새 자리에 떨어진다. 뒤 주사위일수록 오래 떠 있어 하나씩 떨어진다 */
  private async leap(e: HTMLElement, face: number, from: Spot, to: Spot, i: number): Promise<void> {
    const cube = e.querySelector<HTMLElement>('.cube')!, shade = e.querySelector<HTMLElement>('.shade')!, f = this.force, fly = this.ms(520 + 200 * f + i * BEAT), ms = fly + this.ms(SETTLE), land = fly / ms;
    const high = 110 + 150 * f + i * 18, laps = [360 * (1 + (i % 2)) + 90, -(360 + 180 * (i % 3)), (Math.random() - 0.5) * 240] as const, steps = 36, move: Keyframe[] = [], drop: Keyframe[] = [];
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, u = Math.min(1, t / land), v = t > land ? (t - land) / (1 - land) : 0, hump = (x: number) => 4 * x * (1 - x);
      // 떨어진 뒤에는 낮게 두 번 튄다. 떠 있는 동안은 화면 위쪽으로도 밀어 높이가 보이게 한다
      const lift = u < 1 ? high * hump(u) : v < 0.6 ? 20 * hump(v / 0.6) : 6 * hump((v - 0.6) / 0.4), glide = u * u * (3 - 2 * u), left = (1 - u) ** 1.2;
      const x = from.x + (to.x - from.x) * glide, y = from.y + (to.y - from.y) * glide, angle = from.angle + (to.angle - from.angle) * glide;
      move.push({ transform: DiceView.pose(face, { x, y: y - lift * 0.45, angle }, lift, [laps[0] * left, laps[1] * left, laps[2] * left]) });
      drop.push({ transform: `translate3d(${(x + 4 + lift * 0.12).toFixed(1)}px,${(y + 6 + lift * 0.12).toFixed(1)}px,1px) rotateZ(${(angle + laps[2] * left).toFixed(1)}deg)`, opacity: (0.9 - lift / 420).toFixed(2) });
    }
    void wait(fly).then(() => this.snd.ui('tick'));
    void anim(shade, drop, ms, { easing: 'linear' }); await anim(cube, move, ms, { easing: 'linear' });
  }
  /** 유물을 깨운 짝의 주사위들이 하나씩 딩, 딩, 딩 튀어 오르고 금빛 테를 두른다(응태). 같은 눈이 먼저, 이어진 눈은 작은 것부터 */
  private async ding(e: Extract<Ev, { t: 'roll' }>): Promise<void> {
    const all = e.dice.filter(d => d.id !== LAMB), count = (v: number): number => all.filter(d => d.value === v).length, hit: Rolled[] = [];
    if (e.combo.triple || e.combo.double) { const most = Math.max(...all.map(d => count(d.value))), v = all.find(d => count(d.value) === most)!.value; hit.push(...all.filter(d => d.value === v)); }
    if (e.combo.run) { const low = Math.min(...all.map(d => d.value).filter(v => count(v + 1) && count(v + 2))); for (const v of [low, low + 1, low + 2]) if (!hit.some(d => d.value === v)) hit.push(all.find(d => d.value === v)!); }
    this.meter.hidden = true; this.label.textContent = '';
    for (const [i, d] of hit.entries()) {
      const die = this.dice.find(x => x.e.dataset.kind === String(d.id))?.e; if (!die) continue; die.classList.add('ding'); this.snd.ui('ting', i);
      void anim(die, [{ translate: '0 0 0' }, { translate: '0 -30px 44px', offset: 0.35 }, { translate: '0 0 0', offset: 0.75 }, { translate: '0 -6px 8px', offset: 0.87 }, { translate: '0 0 0' }], 380, { easing: 'ease-out' });
      await wait(this.ms(210));
    }
    await wait(this.ms(130));
  }
  /** 한 번 굴린다. e.only면 e.dice에 든 주사위만 구르고 나머지는 그대로 있다. gain은 간식이 주머니로 들어가는 순간에 불린다 */
  async roll(e: Extract<Ev, { t: 'roll' }>, gain: () => Promise<void>): Promise<void> {
    await this.show(); if (this.meter.hidden) this.label.textContent = '데구루루…'; this.el.classList.remove('jack', 'match'); for (const x of this.dice) x.e.classList.remove('ding'); let list: typeof this.dice; const was = new Map(this.dice.map(x => [x.e.dataset.kind, x.spot]));
    if (e.only) { const d = e.dice[0], i = this.dice.findIndex(x => x.e.dataset.kind === String(d.id)), old = this.dice[i], spot = this.spot(i, this.dice.length); this.dice[i] = { spot, e: this.make(d, spot) }; old.e.replaceWith(this.dice[i].e); list = [this.dice[i]]; }
    else { this.lay(e.dice); list = this.dice; }
    // 한꺼번에 탁 튀어올라 하나씩 떨어진다: 틱, 틱, 틱
    if (clock.speed) {
      this.snd.ui('pop'); for (const x of list) { x.e.querySelector('small')!.style.opacity = '0'; }
      await Promise.all(list.map(async (x, i) => {
        const tag = x.e.querySelector('small')!, d = e.dice[i]; await this.leap(x.e, d.face, was.get(x.e.dataset.kind) ?? x.spot, x.spot, i);
        this.snd.ui('ting', i); tag.style.opacity = ''; void anim(tag, [{ scale: '.4' }, { scale: '1.6', offset: 0.35 }, { scale: '1' }], 320); void anim(x.e, [{ translate: '0 0' }, { translate: '0 -13px 16px' }, { translate: '0 0' }], 230, { easing: 'ease-out' });
      }));
      await wait(this.ms(420));
    }
    const sum = e.dice.reduce((s, d) => s + (d.id === LAMB ? 0 : d.value), 0) * (e.double ? 2 : 1);
    const name = e.combo.triple ? '트리플!' : e.combo.run ? '줄줄이!' : e.combo.double ? '더블!' : '';
    if (name && clock.speed) await this.ding(e);
    this.label.textContent = name; // 얻은 수는 주사위마다, 2배는 유물 알림에 있어 여기에는 이름만 쓴다(응태)
    this.el.classList.toggle('match', !!name); this.el.classList.toggle('jack', e.combo.triple || (!e.only && sum >= 9));
    this.meter.hidden = true; this.el.classList.remove('dusk'); this.snd.ui('coin'); void anim(this.label, [{ transform: 'none' }, { transform: 'scale(1.18)' }, { transform: 'none' }], 240); await gain(); await wait(this.ms(e.double ? 460 : 300));
  }
}
