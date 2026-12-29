// 주사위 판. 평소에는 왼쪽 아래에 작게 놓여 있고, 굴릴 때는 가운데로 나와 크게 보인다. 주사위는 판 위에 던져져 튀고 구르다 흩어져 멈추고, 위로 나온 눈만큼 받는다.
// 어떤 면이 나올지는 규칙이 정하고 여기서는 그 면이 위로 오게 굴린다.
import { LAMB, RAINBOW, type Die, type Rolled } from '../sim/dice';
import type { Ev } from '../sim/types';
import type { Sound } from '../audio/sound';
import { dieFace } from '../art/dice';
import { icon } from '../art/icons';
import { piece } from '../art/portraits';
import { SNACKS, type SnackId } from '../sim/cards';
import { anim, clock, el, wait, tip } from './dom';

/** 면 번호 → 그 면을 위로 올리는 회전(앞, 뒤, 오른쪽, 왼쪽, 위, 아래) */
const TURN = [[0, 0], [0, 180], [0, -90], [0, 90], [-90, 0], [90, 0]] as const;
/** 주사위 한 변의 절반, 판의 크기. 스타일의 --d, .board와 맞춘다 */
const HALF = 29, W = 560, H = 377;
/** 주사위 하나가 멈추고 다음 것이 멈출 때까지의 사이 */
const BEAT = 560;
/** 게이지의 노란 칸(0~1), 가득 차는 데 걸리는 시간. 덤이 너무 쉬우면 칸을 줄인다. TAP보다 짧게 누르면 던지지 않는다 */
const PERFECT = [0.86, 0.95] as const, SWEEP = 1200, TAP = 140;
/** 누른 지 ms가 지났을 때 게이지. 찼다 줄었다 하고, 가득 찰수록 빨라진다 */
const level = (ms: number): number => { const k = (ms / SWEEP) % 2; return (k < 1 ? k : 2 - k) ** 1.3; };
/** 게이지 그림. n 모양으로 휘고 셀수록 굵어진다. 얼마나 찼는지는 스타일의 --at(0~1)이 정한다 */
function arch(): string {
  const X = 240, Y = 306, R = 226, SPREAD = 62, at = (k: number, r: number): string => { const a = ((k * 2 - 1) * SPREAD * Math.PI) / 180; return `${(X + r * Math.sin(a)).toFixed(1)} ${(Y - r * Math.cos(a)).toFixed(1)}`; };
  const wide = (k: number): number => 13 + 13 * k, N = 24, ks = Array.from({ length: N + 1 }, (_, i) => i / N), end = (k: number, sweep: number): string => `A${wide(k)} ${wide(k)} 0 0 ${sweep} `;
  const band = `M${ks.map(k => at(k, R + wide(k))).join('L')}${end(1, 1)}${at(1, R - wide(1))}L${[...ks].reverse().map(k => at(k, R - wide(k))).join('L')}${end(0, 1)}${at(0, R + wide(0))}Z`;
  const line = `M${at(0, R)}A${R} ${R} 0 0 1 ${at(1, R)}`, [from, to] = PERFECT, cut = (k: number): string => `M${at(k, R - 40)}L${at(k, R + 40)}`, mark = at((from + to) / 2, R + 54).split(' ');
  return `<svg viewBox="0 0 480 300" aria-hidden="true"><defs><clipPath id="arch"><path d="${band}"/></clipPath><linearGradient id="heat"><stop stop-color="#ffd0e6"/><stop offset=".55" stop-color="#ff7fc0"/><stop offset="1" stop-color="#ee4f55"/></linearGradient></defs>
    <path d="${band}" fill="#3a2a3c"/><g clip-path="url(#arch)" fill="none"><path class="fill" d="${line}" pathLength="100" stroke="url(#heat)" stroke-width="70"/><path d="${line}" pathLength="100" stroke="#ffe22e" class="sweet" stroke-width="70" stroke-dasharray="0 ${from * 100} ${(to - from) * 100} 200"/><path d="${cut(from)}${cut(to)}" stroke="#1c1418" stroke-width="5"/></g>
    <path d="${band}" fill="none" stroke="#1c1418" stroke-width="8" stroke-linejoin="round"/><g class="tip-star" style="transform-origin:${X}px ${Y}px;--spread:${SPREAD}deg"><path transform="translate(${X} ${Y - R})" d="M0-25L7-8 25-7 11 5 16 23 0 13-16 23-11 5-25-7-7-8Z" fill="#fff" stroke="#1c1418" stroke-width="6" stroke-linejoin="round"/></g>
    <text x="${mark[0]}" y="${mark[1]}">+1</text></svg>`;
}
const NAMES = [...SNACKS, '무지개', '양'];
/** 주사위 수마다 멈추는 자리(판 가운데가 0, 0) */
const SPOTS: Record<number, readonly (readonly [number, number])[]> = {
  3: [[-150, 16], [2, -34], [150, 22]], 4: [[-164, -26], [-54, 46], [58, -44], [164, 30]], 5: [[-168, -24], [-84, 58], [0, -56], [86, 56], [168, -26]],
};
interface Spot { x: number; y: number; angle: number }

export class DiceView {
  readonly el = el('div', 'tray');
  private readonly label = el('div', 'tray-label'); private readonly board = el('div', 'board');
  /** 작게 놓여 있을 때만 뜨는 설명 */
  private about = '';
  private open = false; private rush = false; private dice: { e: HTMLElement; spot: Spot }[] = [];
  /** 게이지. 노란 칸(PERFECT)에서 떼면 덤이 있고, 셀수록 주사위가 높이 튀고 오래 구른다 */
  private readonly meter = el('button', 'meter', arch() + '<b></b>');
  private force = 0.5; private cut: (() => void) | null = null;
  onHook: (kind: SnackId) => void = () => {};

  constructor(dice: readonly Die[], private readonly snd: Sound) {
    const scene = el('div', 'dice-scene'); this.board.append(piece('b_tray', W)); scene.append(this.board); this.meter.type = 'button'; this.meter.hidden = true; this.el.append(scene, this.label, this.meter);
    this.lay(dice.map(d => ({ ...d, face: 0, value: d.faces[0] }))); this.hookable(false);
    // 구르는 동안 누르면 빨리 멈춘다
    this.el.addEventListener('pointerdown', () => { if (!this.open || this.cut) return; this.rush = true; for (const a of this.el.getAnimations({ subtree: true })) a.playbackRate = 4; });
  }
  hookable(on: boolean): void { this.el.classList.toggle('hookable', on); this.label.textContent = on ? '하나 더 굴리기!' : '간식 주사위'; }
  private ms(t: number): number { return this.rush ? t * 0.3 : t; }

  /** 멈춘 자리에 주사위를 놓는 변환. lift는 판에서 뜬 높이, spin은 아직 남은 회전 */
  private static pose(face: number, s: Spot, lift = 0, spin: readonly [number, number, number] = [0, 0, 0]): string {
    const turn = `rotateZ(${(s.angle + spin[2]).toFixed(1)}deg) rotateX(${spin[0].toFixed(1)}deg) rotateY(${spin[1].toFixed(1)}deg) rotateX(${TURN[face][0]}deg) rotateY(${TURN[face][1]}deg)`;
    // 비스듬할 때는 가장 낮은 모서리가 판에 닿는 만큼 중심을 올린다
    const m = new DOMMatrix(turn), z = HALF * (Math.abs(m.m13) + Math.abs(m.m23) + Math.abs(m.m33));
    return `translate3d(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px,${(z + lift).toFixed(1)}px) ${turn}`;
  }
  /** 주사위 하나를 만든다 */
  private make(d: Rolled, spot: Spot): HTMLElement {
    const b = el('div', `die k${d.id}`, `<span class="shade"></span><span class="cube">${d.faces.map((v, i) => `<i class="f${i}${i === d.face ? ' top' : ''}">${dieFace(v, d.id * 6 + i + 1, d.id === LAMB && v ? icon('recruit') : '')}</i>`).join('')}</span>`);
    b.dataset.kind = String(d.id); b.setAttribute('role', 'button'); b.setAttribute('aria-label', `${NAMES[d.id]} 주사위 ${d.value}`);
    b.querySelector<HTMLElement>('.cube')!.style.transform = DiceView.pose(d.face, spot); b.querySelector<HTMLElement>('.shade')!.style.transform = `translate3d(${spot.x + 4}px,${spot.y + 6}px,1px) rotateZ(${spot.angle}deg)`;
    const tag = el('small', '', d.id === LAMB ? (d.value ? '아기 양!' : '꽝') : `${d.id === RAINBOW ? '' : icon(`snack${d.id as SnackId}`)}+${d.value}`); tag.style.translate = `${spot.x}px ${spot.y + 46}px 72px`; b.append(tag);
    b.addEventListener('click', e => { if (!this.open && d.id < 3 && this.el.classList.contains('hookable')) { e.stopPropagation(); this.onHook(d.id as SnackId); } }); return b;
  }
  private spot(i: number, count: number): Spot { const [x, y] = SPOTS[count][i], r = (n: number) => (Math.random() - 0.5) * n; return { x: x + r(34), y: y + r(44), angle: r(76) }; }
  private lay(dice: readonly Rolled[]): void {
    this.about = tip('간식 주사위', `차례마다 한 번 던진다. 게이지를 꾹 누르다 노란 칸에서 떼면 간식 하나 더.${dice.map(d => `</p><p>${NAMES[d.id]} ${d.id === LAMB ? '아기 양이 나온다' : [...d.faces].sort((a, b) => a - b).join(' ')}`).join('')}`);
    for (const x of this.dice) x.e.remove(); this.dice = dice.map((d, i) => { const spot = this.spot(i, dice.length); return { spot, e: this.make(d, spot) }; }); this.board.append(...this.dice.map(x => x.e)); if (!this.open) this.el.dataset.tip = this.about;
  }
  private async show(): Promise<void> { if (this.open) return; this.open = true; delete this.el.dataset.tip; this.rush = false; this.hookable(false); this.el.classList.add('big'); await wait(180); }
  /** 게이지를 띄우고 꾹 눌렀다 뗄 때까지 기다린다. 누르는 동안 찼다 줄었다 한다. 나올 눈은 바뀌지 않고, 노란 칸에서 뗐으면 true */
  async aim(): Promise<boolean> {
    this.force = 0.5; if (!clock.speed) return false; await this.show(); for (const x of this.dice) x.e.style.opacity = '0';
    const m = this.meter, say = this.label, idle = '꾹 눌렀다 떼면 던져요!'; let t0 = 0, notch = 0;
    const paint = (at: number) => m.style.setProperty('--at', at.toFixed(3)); paint(0); say.textContent = idle; m.querySelector('b')!.textContent = '꾹!'; m.setAttribute('aria-label', idle); m.hidden = false; m.disabled = false; m.className = 'meter';
    const at = await new Promise<number>(done => {
      const off = new AbortController(), on = { signal: off.signal }, end = (v: number) => { t0 = 0; this.cut = null; off.abort(); done(v); };
      const tick = () => { if (!t0 || !this.el.isConnected) return; const v = level(performance.now() - t0), n = Math.floor(v * 10); paint(v); if (n !== notch) { notch = n; this.snd.ui('charge', n); } requestAnimationFrame(tick); };
      const press = () => { if (t0) return; t0 = performance.now(); notch = 0; m.classList.add('held'); say.textContent = '지금 떼면 던져요!'; requestAnimationFrame(tick); };
      const rest = (text: string) => { t0 = 0; paint(0); m.classList.remove('held'); say.textContent = text; };
      // 톡 누르기만 하면 던지지 않고 다시 알려 준다
      const free = () => { if (!t0) return; const ms = performance.now() - t0; if (ms < TAP) { rest('꾹 누르고 있어 봐요!'); void anim(m, [{ rotate: '0deg' }, { rotate: '-2deg' }, { rotate: '2deg' }, { rotate: '0deg' }], 220); } else { paint(level(ms)); end(level(ms)); } };
      const fire = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter';
      this.el.addEventListener('pointerdown', e => { e.stopPropagation(); if (e.button || !e.isPrimary) return; this.el.setPointerCapture(e.pointerId); press(); }, on);
      this.el.addEventListener('pointerup', e => { if (e.isPrimary) free(); }, on); this.el.addEventListener('pointercancel', () => rest(idle), on); this.el.addEventListener('contextmenu', e => e.preventDefault(), on);
      addEventListener('keydown', e => { if (!fire(e)) return; e.preventDefault(); if (!e.repeat) press(); }, on); addEventListener('keyup', e => { if (!fire(e)) return; e.preventDefault(); free(); }, on); addEventListener('blur', () => rest(idle), on);
      this.cut = () => end(-1);
    });
    m.disabled = true; m.classList.remove('held'); if (at < 0) { m.hidden = true; return false; }
    const good = at >= PERFECT[0] && at <= PERFECT[1]; this.force = at; m.classList.add(good ? 'good' : 'done'); say.textContent = good ? '딱 좋아!' : at > PERFECT[1] ? '너무 셌다!' : at > 0.5 ? '세게!' : at > 0.2 ? '살살!' : '톡…'; this.snd.ui(good ? 'up' : 'tick');
    void anim(this.label, [{ transform: 'scale(1.35)' }, { transform: 'none' }], 260); await wait(good ? 460 : 300); m.hidden = true; return good;
  }
  /** 기다리던 게이지를 치운다 */
  drop(): void { this.cut?.(); }
  async close(): Promise<void> { if (!this.open) return; await wait(this.ms(300)); this.open = false; this.el.dataset.tip = this.about; this.el.classList.remove('big', 'jack'); this.hookable(false); await wait(160); }

  /** 판 왼쪽 아래에서 던져 오른쪽 벽에 부딪히고 제자리에 멈출 때까지 */
  private async throw(e: HTMLElement, face: number, to: Spot, i: number): Promise<void> {
    const cube = e.querySelector<HTMLElement>('.cube')!, shade = e.querySelector<HTMLElement>('.shade')!, f = this.force, ms = this.ms(760 + 440 * f), r = (n: number) => (Math.random() - 0.5) * n;
    const from = { x: -W / 2 - 150, y: H / 2 + 60 + r(60) }, wall = { x: Math.min(W / 2 - 66, to.x + 20 + 200 * f + r(40)), y: Math.max(-70, Math.min(70, to.y * 0.4 + r(80))) }, spin = 0.5 + f, laps = [(360 * (2 + (i % 2)) + 90) * spin, -(360 + 180 * (i % 3)) * spin, (220 + r(200)) * spin] as const, steps = 34;
    const move: Keyframe[] = [], drop: Keyframe[] = [];
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, hit = 0.5, u = t < hit ? t / hit : (t - hit) / (1 - hit), ease = t < hit ? 1 - (1 - u) ** 1.35 : 1 - (1 - u) ** 2.4;
      const a = t < hit ? from : wall, b = t < hit ? wall : to, x = a.x + (b.x - a.x) * ease, y = a.y + (b.y - a.y) * ease;
      // 튀는 높이: 던짐, 두 번 튀기, 잔걸음
      const arc = (s: number, end: number, h: number) => (t >= s && t <= end ? h * 4 * ((t - s) / (end - s)) * (1 - (t - s) / (end - s)) : 0), lift = (t < 0.24 ? 150 * (1 - (t / 0.24) ** 2) : 0) + (arc(0.24, 0.52, 66) + arc(0.52, 0.74, 30) + arc(0.74, 0.88, 9)) * (0.35 + 1.3 * f);
      const left = t >= 0.9 ? 0 : (1 - t / 0.9) ** 1.7, s = { x, y, angle: to.angle };
      move.push({ transform: DiceView.pose(face, s, lift, [laps[0] * left, laps[1] * left, laps[2] * left]) });
      drop.push({ transform: `translate3d(${(x + 4 + lift * 0.35).toFixed(1)}px,${(y + 6 + lift * 0.3).toFixed(1)}px,1px) rotateZ(${(to.angle + laps[2] * left).toFixed(1)}deg)`, opacity: String((0.9 - lift / 260).toFixed(2)) });
    }
    void wait(ms * 0.24).then(() => this.snd.ui('tick'));
    void anim(shade, drop, ms, { easing: 'linear' }); await anim(cube, move, ms, { easing: 'linear' });
  }
  /** 한 번 굴린다. e.only면 e.dice에 든 주사위만 구르고 나머지는 그대로 있다. gain은 간식이 주머니로 들어가는 순간에 불린다 */
  async roll(e: Extract<Ev, { t: 'roll' }>, gain: () => Promise<void>): Promise<void> {
    await this.show(); this.label.textContent = '데구루루…'; this.el.classList.remove('jack'); let list: typeof this.dice;
    if (e.only) { const d = e.dice[0], i = this.dice.findIndex(x => x.e.dataset.kind === String(d.id)), old = this.dice[i], spot = this.spot(i, this.dice.length); this.dice[i] = { spot, e: this.make(d, spot) }; old.e.replaceWith(this.dice[i].e); list = [this.dice[i]]; }
    else { this.lay(e.dice); list = this.dice; }
    // 하나씩 던져 하나씩 결정된다: 팅, 팅, 팅. 앞 주사위가 멈추고 한 박자 뒤에 다음 주사위가 멈춘다
    if (clock.speed) {
      let got = 0; for (const x of list) { x.e.style.opacity = '0'; x.e.querySelector('small')!.style.opacity = '0'; }
      await Promise.all(list.map(async (x, i) => {
        for (let t = 0; t < i * BEAT && !this.rush; t += 40) await wait(40);
        const tag = x.e.querySelector('small')!, d = e.dice[i]; x.e.style.opacity = ''; await this.throw(x.e, d.face, x.spot, i);
        this.snd.ui('ting', i); tag.style.opacity = ''; void anim(tag, [{ scale: '.4' }, { scale: '1.6', offset: 0.35 }, { scale: '1' }], 320); void anim(x.e, [{ translate: '0 0' }, { translate: '0 -13px 16px' }, { translate: '0 0' }], 230, { easing: 'ease-out' });
        if (d.id !== LAMB) { got += d.value; this.label.textContent = `+${got}`; void anim(this.label, [{ transform: 'scale(1.25)' }, { transform: 'none' }], 200); }
      }));
      await wait(this.ms(420));
    }
    const sum = e.dice.reduce((s, d) => s + (d.id === LAMB ? 0 : d.value), 0) * (e.double ? 2 : 1), full = e.got.length < sum;
    const name = e.combo.triple ? '트리플!' : e.combo.run ? '줄줄이!' : e.combo.double ? '더블!' : '';
    this.label.textContent = full ? `주머니 가득! +${e.got.length}` : `${name || '간식'}${e.double ? ' 2배' : ''} +${sum}`; this.el.classList.toggle('jack', e.combo.triple || (!e.only && sum >= 9));
    this.snd.ui('coin'); void anim(this.label, [{ transform: 'none' }, { transform: 'scale(1.18)' }, { transform: 'none' }], 240); await gain(); await wait(this.ms(e.double || full ? 460 : 300));
  }
}
