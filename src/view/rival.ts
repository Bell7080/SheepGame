// 적 리더의 손. 카드는 없다(응태): 손이 위에서 내려와 하수인을 판에 하나씩 척척 놓고, 때릴 때는 겨냥하며 뜸을 들인다. 무엇을 놓을지는 규칙이 이미 정했고 여기서는 보여 주기만 한다.
import { icon } from '../art/icons';
import { arm } from '../art/portraits';
import { anim, clock, el, tip, wait } from './dom';

interface Pt { x: number; y: number }
/** 팔 그림의 높이. 판까지 내려와도 위가 끊겨 보이지 않는 길이 */
const ARM = 285;
/** 손이 화면 밖으로 나가 있는 높이 */
const AWAY = -95;
/** 사람처럼 들쭉날쭉한 틈 */
const about = (ms: number): number => ms * (0.8 + Math.random() * 0.4);

export class Rival {
  readonly bones = el('div', 'purse g-e');
  /** 화면에 보이는 먹이 */
  food = 0;
  /** 이번 차례에 한 일의 수. 많아질수록 손이 빨라진다 */
  private did = 0;
  /** 화면 위로 돌아가는 중인 손 */
  private back: Promise<void> = Promise.resolve();
  constructor(private readonly scene: () => HTMLElement, private readonly id: string, private readonly tick: () => void) {}
  private get haste(): number { return 1 / (1 + Math.max(0, this.did - 1) * 0.35); }
  fresh(): void { this.did = 0; }

  set(food: number): void { this.food = food; this.bones.innerHTML = `${icon('food')}<b>${food}</b>`; this.bones.dataset.tip = tip('상대의 먹이', '하수인을 데려올 때 쓴다.'); }
  /** 먹이를 하나씩 받는다 */
  async earn(n: number): Promise<void> { for (let i = 0; i < n; i++) { this.set(this.food + 1); this.tick(); await anim(this.bones, [{ translate: '0 -14px', scale: '1.3' }, { translate: '0 0', scale: '1' }], n > 4 ? 70 : 110); } }
  private pay(cost: number): void { this.set(Math.max(0, this.food - cost)); if (cost) void anim(this.bones, [{ scale: '1' }, { scale: '.7' }, { scale: '1' }], 180); }
  /** 손이 내려와 to에 하수인(what)을 척 내려놓는다. what이 없으면 판을 두 번 두드린다. big이면 더 뜸을 들인다 */
  async put(to: Pt, what: HTMLElement | null, cost: number, big = false): Promise<void> {
    this.did++; const k = this.haste; if (!clock.speed) return this.pay(cost); await this.back;
    const hold = el('div', 'foe-hold'); if (what) hold.append(what); hold.append(arm(this.id, ARM)); this.scene().append(hold);
    const at = (p: Pt, more = ''): Keyframe => ({ transform: `translate(${p.x}px,${p.y}px) ${more}` }), from = { x: to.x + (640 - to.x) * 0.25, y: AWAY }, over = { x: to.x + (Math.random() - 0.5) * 16, y: to.y - 52 };
    const go = (f: Keyframe[], ms: number, easing: string): Promise<void> => anim(hold, f, ms, { easing, fill: 'forwards' });
    await go([at(from, 'rotate(-5deg)'), at(over, 'rotate(3deg)')], about(210) * k, 'cubic-bezier(.2,.7,.3,1)'); await wait((big ? 200 : 40) * k);
    await go([at(over, 'rotate(3deg)'), at(to)], 85, 'ease-in'); this.tick(); this.pay(cost);
    if (!what) { await go([at(to), at({ x: to.x, y: to.y - 26 }), at(to)], 190, 'ease-in-out'); this.tick(); }
    what?.remove(); this.back = go([at(to), at({ x: to.x, y: to.y + 5 }), at({ x: to.x + 20, y: AWAY })], 190, 'ease-in').then(() => hold.remove());
  }
  /** 때리기 전에 뜸 들이는 시간 */
  async think(ms: number): Promise<void> { this.did++; await wait(about(ms) * this.haste); }
}
