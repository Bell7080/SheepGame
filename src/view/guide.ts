// 튜토리얼의 아기 양. 한 번에 한 가지만 말하고, 지금 말한 것 말고는 할 수 없게 막는다. 판은 sim/lesson.ts, 화면은 battle.ts가 맡는다.
// 기대는 이름: .purse.g-p, .hcard.can, .unit.s-p, .unit.s-e, .endturn, .more, .potion.item(위쪽 줄)
import { portrait } from '../art/portraits';
import { DRAW_PRICE, priceOf } from '../sim/cards';
import { button, el } from './dom';

const KEY = 'sheep-night.tutorial';
let done = false;
export const learned = (): boolean => { try { return done || localStorage.getItem(KEY) === '1'; } catch { return done; } };
export const learn = (): void => { done = true; try { localStorage.setItem(KEY, '1'); } catch { /* 저장이 막혀도 게임은 된다 */ } };

/** 전투 화면에서 할 수 있는 일 */
export type Deed = 'play' | 'stack' | 'merge' | 'move' | 'fetch' | 'item' | 'target' | 'end';
interface Step { text: string; at: string; side: 'up' | 'left' | 'right' | 'down';
  /** 이 일을 하면 다음으로 넘어간다. 없으면 '알겠어'를 누른다 */
  want?: Deed; card?: string;
  /** 함께 짚어 줄 곳 */
  also?: string }
const STEPS: readonly Step[] = [
  { side: 'up', at: '.purse.g-p', text: '주사위로 받은 간식이야. 이걸로 양을 불러!' },
  { side: 'up', at: '.hcard.can', want: 'play', card: 'dazed', text: '양은 고구마 2개. 판으로 끌어 봐!' },
  { side: 'left', at: '.endturn', want: 'end', text: '돌격을 눌러! 앞을 막은 까마귀부터 들이받아.' },
  { side: 'up', at: '.hcard.can', also: '.unit.s-p', want: 'stack', card: 'dazed', text: '똑같은 양이 왔어! 위에 포개 봐.' },
  { side: 'right', at: '.unit.s-p', text: '합체! 힘은 더하고, 체력은 큰 쪽만 남아.' },
  { side: 'right', at: '.more', want: 'fetch', text: `간식이 남았네? ${DRAW_PRICE.any}개로 한 장 더 뽑아!` },
  { side: 'up', at: '.hcard.can', want: 'play', card: 'lamb', text: `난 아무 간식 ${priceOf({ id: 'lamb' }).any}개면 돼. 나도 내보내 줘!` },
  { side: 'down', at: '.potion.item', want: 'item', text: '두꺼비가 막아서네? 이럴 땐 소모 아이템! 큰 가위를 눌러.' },
  { side: 'right', at: '.unit.s-e', want: 'target', text: '두꺼비를 싹둑! 소모 아이템은 한 번 쓰면 사라져.' },
  { side: 'left', at: '.endturn', want: 'end', text: '앞이 비었어! 리더 하트를 0으로 만들면 이겨. 돌격!' },
];

export class Coach {
  private i = 0; private timer = 0;
  private readonly box = el('div', 'guide'); private readonly text = el('p'); private readonly rings = [el('div', 'guide-ring'), el('div', 'guide-ring')];
  private readonly next = button('알겠어', 'small', () => { this.i++; this.point(); this.onNext(); });
  /** 말만 듣고 넘어갔을 때. 전투 화면이 빛을 다시 켠다 */
  onNext: () => void = () => {};
  constructor() { this.box.append(portrait('lamb'), this.text, this.next); this.hide(); }
  /** 지금 이 일을 해도 되는가 */
  may(k: Deed, card?: string): boolean { const s = STEPS[this.i]; return s?.want === k && (!s.card || s.card === card); }
  did(k: Deed): void { if (STEPS[this.i]?.want === k) this.i++; }
  /** 고르던 소모 아이템을 내려놓았다. 다시 누르는 것부터 */
  back(): void { if (STEPS[this.i]?.want === 'target') { this.i--; this.point(); } }
  hide(): void { clearInterval(this.timer); for (const e of [this.box, ...this.rings]) e.hidden = true; }
  /** 지금 할 일을 짚는다. 카드가 자리를 잡는 동안 따라 움직인다 */
  point(): void {
    this.hide(); const s = STEPS[this.i], root = document.getElementById('stage')!, scene = root.querySelector('.scene'); if (!s || !scene) return;
    scene.append(...this.rings, this.box); this.text.textContent = s.text; this.next.hidden = !!s.want;
    const tick = () => {
      if (!this.box.isConnected) return this.hide(); const at = root.querySelector<HTMLElement>(s.at), also = s.also ? scene.querySelector<HTMLElement>(s.also) : null; this.box.hidden = !at;
      [at, also].forEach((t, i) => { this.rings[i].hidden = !t; if (t) ring(root, t, this.rings[i]); }); if (at) place(root, at, s.side, this.box);
    };
    tick(); this.timer = window.setInterval(tick, 80);
  }
}
/** 무대(1280×720) 좌표로 잰 자리 */
function area(root: HTMLElement, t: HTMLElement): { x: number; y: number; w: number; h: number } { const r = root.getBoundingClientRect(), k = r.width / 1280, b = t.getBoundingClientRect(), y = (b.top - r.top) / k; return { x: (b.left - r.left) / k, y, w: b.width / k, h: Math.min(b.height / k, 720 - y) }; }
function ring(root: HTMLElement, t: HTMLElement, e: HTMLElement): void { const { x, y, w, h } = area(root, t); Object.assign(e.style, { left: x - 9 + 'px', top: y - 9 + 'px', width: w + 18 + 'px', height: h + 18 + 'px' }); }
function place(root: HTMLElement, t: HTMLElement, side: Step['side'], box: HTMLElement): void {
  const { x, y, w, h } = area(root, t), bw = box.offsetWidth, bh = box.offsetHeight, gap = 26;
  const px = side === 'left' ? x - bw - gap : side === 'right' ? x + w + gap : x + w / 2 - bw / 2, py = side === 'up' ? y - bh - gap : side === 'down' ? y + h + gap : y + h / 2 - bh / 2;
  Object.assign(box.style, { left: Math.max(12, Math.min(1268 - bw, px)) + 'px', top: Math.max(12, Math.min(708 - bh, py)) + 'px' });
}
