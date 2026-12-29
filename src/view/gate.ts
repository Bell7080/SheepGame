// 내 양 떼(덱)의 문. 기둥은 서 있고 문짝 둘만 기둥을 축으로 열린다. 그림은 tools/gate.py가 자른 같은 크기(320×300)의 조각 다섯 장이다.
import { ui } from '../art/ui';
import { anim, el } from './dom';

const OPEN = 72;
const turn = (side: 'l' | 'r', deg: number): string => `perspective(420px) rotateY(${side === 'l' ? -deg : deg}deg)`;

export class Gate {
  readonly el = el('div', 'gate'); private readonly count = el('b'); private isOpen = false;
  private readonly leaf: Record<'l' | 'r', HTMLImageElement>;
  constructor() {
    const part = (n: string): HTMLImageElement => { const i = new Image(); i.src = ui('gate-' + n); i.alt = ''; i.draggable = false; i.className = n; return i; };
    this.leaf = { l: part('leaf-l'), r: part('leaf-r') }; this.el.append(part('hole'), this.leaf.l, this.leaf.r, part('post-l'), part('post-r'), this.count, el('small', '', '양 떼'));
  }
  set(n: number): void { this.count.textContent = String(n); }
  private async swing(to: number[], ms: number): Promise<void> {
    await Promise.all((['l', 'r'] as const).map(s => { this.leaf[s].style.transform = turn(s, to[to.length - 1]); return anim(this.leaf[s], to.map(d => ({ transform: turn(s, d) })), ms, { easing: 'ease-out' }); }));
  }
  /** 활짝 열린다. 살짝 더 열렸다가 돌아온다. 이미 열려 있으면 그대로 */
  async open(): Promise<void> { if (this.isOpen) return; this.isOpen = true; await this.swing([0, OPEN + 14, OPEN], 210); }
  /** 쾅 닫히며 한 번 튄다 */
  async close(): Promise<void> { if (!this.isOpen) return; this.isOpen = false; await this.swing([OPEN, 0, 13, 0], 340); }
  /** 양이 나오는 순간 문 전체가 들썩인다 */
  bump(): void { void anim(this.el, [{ transform: 'none' }, { transform: 'scale(1.07,.94)' }, { transform: 'none' }], 200); }
}
