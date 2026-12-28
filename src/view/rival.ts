// 적 리더의 손. 살아 있는 상대처럼 패를 뽑고, 앞발로 한 장씩 집어 내려놓고, 겨냥한다. 무엇을 낼지는 규칙이 이미 정했고 여기서는 보여 주기만 한다.
import { icon } from '../art/icons';
import { anim, clock, el, tip, wait } from './dom';

interface Pt { x: number; y: number }
/** 패를 부채꼴로 쥔 자리의 한가운데 */
const FAN: Pt = { x: 930, y: 14 };
/** 리더마다 다른 앞발 색: [털, 발바닥] */
const FUR: Record<string, readonly [string, string]> = { rookie: ['#9f918c', '#ffd9cf'], crow: ['#4a4250', '#8d8396'], weasel: ['#948b82', '#f0b9a8'], cat: ['#d3cbbf', '#eea9a4'], king: ['#fff', '#ffcf5a'], snake: ['#fff', '#c9b3ee'], boar: ['#fff', '#e8a08c'], mary: ['#fff', '#f5b3c0'], gate: ['#fff', '#8fa3c9'], manager: ['#fff', '#b9a0b4'], bear: ['#fff', '#9fb2ee'], fox: ['#ffa45c', '#3a2a2a'], tiger: ['#ffdf9f', '#e8a08c'] };
const paw = ([fur, pad]: readonly [string, string]): string => `<svg viewBox="0 0 90 300" stroke="#1c1418" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path fill="${fur}" d="M29 0c1 80-2 150 0 206-14 8-22 26-18 44 2 12 12 17 21 13 2 13 20 15 26 3 9 5 20 0 22-12 4-18-3-38-18-47-3-60 1-130-1-207"/><path fill="none" d="M32 263c-1-6 0-11 2-16M58 266c0-6-1-12-3-17"/><path fill="${pad}" stroke-width="3.500" d="M34 226c5-8 18-8 23 0 4 8-2 12-11 11-10 1-16-4-12-11z"/></svg>`;
const back = (): HTMLElement => el('div', 'foe-card', '<i></i>');
/** 사람처럼 들쭉날쭉한 틈 */
const about = (ms: number): number => ms * (0.75 + Math.random() * 0.5);

export class Rival {
  readonly fan = el('div', 'foe-fan'); readonly bones = el('div', 'purse g-e');
  /** 지금 쥔 패와 먹이. 화면에 보이는 수 */
  cards = 0; food = 0;
  /** 이번 차례에 한 일의 수. 많아질수록 손이 빨라진다 */
  private did = 0;
  constructor(private readonly scene: () => HTMLElement, private readonly id: string, private readonly tick: () => void) {}
  private get haste(): number { return 1 / (1 + Math.max(0, this.did - 1) * 0.45); }
  fresh(): void { this.did = 0; }

  /** 패와 먹이를 이 수로 맞춘다 */
  set(cards: number, food: number): void {
    if (cards !== this.cards || this.fan.childElementCount !== cards) {
      this.cards = cards; this.fan.replaceChildren(...Array.from({ length: cards }, back)); const gap = Math.min(30, 150 / Math.max(1, cards));
      [...this.fan.children].forEach((c, i) => { const o = i - (cards - 1) / 2; (c as HTMLElement).style.transform = `translate(${o * gap}px,${-Math.abs(o) * 3}px) rotate(${-o * 5}deg)`; });
      this.fan.dataset.tip = tip(`상대의 패 ${cards}장`);
    }
    this.food = food; this.bones.innerHTML = `${icon('food')}<b>${food}</b>`; this.bones.dataset.tip = tip('상대의 먹이', '패를 낼 때 쓴다.');
  }
  /** 먹이를 하나씩 받는다 */
  async earn(n: number): Promise<void> { for (let i = 0; i < n; i++) { this.set(this.cards, this.food + 1); this.tick(); await anim(this.bones, [{ translate: '0 -14px', scale: '1.3' }, { translate: '0 0', scale: '1' }], n > 4 ? 70 : 110); } }
  /** 더미에서 n장을 뽑는다 */
  async draw(n: number): Promise<void> {
    for (let i = 0; i < n; i++) { this.set(this.cards + 1, this.food); this.tick(); await anim(this.fan.lastElementChild!, [{ translate: '210px -40px', rotate: '40deg', opacity: 0 }, { translate: '0 0', rotate: '0deg', opacity: 1 }], about(150)); }
  }
  /** 앞발로 패를 하나 집어 to에 내려놓는다. face는 뒤집었을 때의 앞면, big이면 더 뜸을 들인다 */
  async put(to: Pt, face: HTMLElement, cost: number, big = false): Promise<void> {
    const first = !this.did++, k = this.haste; this.set(Math.max(0, this.cards - 1), this.food); if (!clock.speed) { this.set(this.cards, Math.max(0, this.food - cost)); return; }
    const hold = el('div', 'foe-hold', paw(FUR[this.id] ?? ['#fff', '#f0b9a8'])), card = back(); hold.append(card); this.scene().append(hold);
    const at = (p: Pt, s = 1) => ({ transform: `translate(${p.x}px,${p.y}px) scale(${s})` }), over = { x: to.x + (Math.random() - 0.5) * 24, y: to.y - 34 };
    // 어느 패를 낼지 고르는 척한다
    if (first) { const pick = { x: FAN.x - 40, y: FAN.y + 26 }; await anim(hold, [at({ x: FAN.x + 40, y: -120 }), at(pick)], about(200)); await anim(hold, [at(pick), at({ x: FAN.x + 24, y: pick.y }), at({ x: FAN.x, y: pick.y + 6 })], about(240), { easing: 'ease-in-out' }); }
    await anim(hold, [at({ x: FAN.x, y: FAN.y + 26 }), at(over, 1.12)], about(230) * k, { easing: 'ease-in-out', fill: 'forwards' });
    await wait(about(big ? 280 : 90) * k);
    await anim(card, [{ transform: 'none' }, { transform: 'scaleX(0)' }], 70, { easing: 'ease-in' }); card.classList.add('up'); card.replaceChildren(face); await anim(card, [{ transform: 'scaleX(0)' }, { transform: 'none' }], 80, { easing: 'ease-out' });
    this.set(this.cards, Math.max(0, this.food - cost)); void anim(this.bones, [{ scale: '1' }, { scale: '.7' }, { scale: '1' }], 180); await wait((big ? 220 : 110) * k);
    await anim(hold, [at(over, 1.12), at({ x: over.x, y: over.y - 16 }, 1.18), at(to, 0.95)], 150, { easing: 'ease-in', fill: 'forwards' });
    card.remove(); void anim(hold, [at(to), at({ x: to.x + 50, y: -160 })], 260, { easing: 'ease-in', fill: 'forwards' }).then(() => hold.remove());
  }
  /** 때리기 전에 뜸 들이는 시간 */
  async think(ms: number): Promise<void> { this.did++; await wait(about(ms) * this.haste); }
}
