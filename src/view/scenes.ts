// 이벤트마다 다른 소품. 들판에 바로 놓는 소품들이다. 아틀라스 조각과 굵은 외곽선 SVG로 만든다.
import type { NodeKind } from '../sim/types';
import { icon } from '../art/icons';
import { piece, portrait } from '../art/portraits';
import { el } from './dom';
import { scenery } from './scenery';

const svg = (cls: string, w: number, h: number, body: string): string => `<svg class="prop ${cls}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${body}</svg>`;

const K = 'stroke="#1c1418" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"';
/** 낙서 불꽃. 장작은 따로 놓는다 */
export const FIRE = svg('fire', 200, 210, `
  <g class="flame"><path d="M97 8c-4 26 26 44 38 62 3-10 2-20-3-29 30 24 50 62 42 98-8 38-40 60-77 59-41-1-72-28-74-66-1-26 14-43 25-60 1 12 5 20 13 26C64 66 74 32 97 8z" fill="#ee7a3a" ${K}/></g>
  <g class="flame b"><path d="M102 84c-2 20 16 30 26 46 14 24 2 56-30 58-30 1-46-20-40-44 4-13 13-20 17-32 5 6 7 11 8 17 9-12 14-28 19-45z" fill="#ffd23f" ${K} stroke-width="5"/></g>
  <g class="flame c"><path d="M99 146c1 10 12 14 11 25-1 9-8 14-15 13-9-1-13-9-10-17 3-8 11-11 14-21z" fill="#fff6e6"/></g>
  <path d="M28 40l-8-14M172 34l10-13M186 78l15-5M12 88L-2 82" ${K} stroke-width="5"/>`);
/** 버려진 도시락 */
const BENTO = svg('bento', 230, 130, `<path d="M14 46l200-8 6 70-14 14H26l-14-12z" fill="#ee4f55" ${K}/><path d="M26 54l84-4v48H30zM124 50l78-3 4 48-82 2z" fill="#fff6e6" ${K}/><circle cx="68" cy="74" r="9" fill="#ee4f55" ${K} stroke-width="5"/><path d="M136 82c8-22 22-20 26-2 6-20 24-18 30-2" fill="none" ${K}/><path d="M150 22l66-14M152 34l68-8" fill="none" ${K}/>`);

/** 들판 위 소품. 좌표는 무대(1280×720) 그대로, y는 소품이 땅에 닿는 선이다. 양이 서는 가운데(발치 y 500 안팎)는 비워 둔다. */
export function diorama(kind: NodeKind, region: number): HTMLElement {
  const d = el('div', 'diorama d-' + kind);
  const at = (e: HTMLElement, x: number, y: number, cls = '') => { e.style.left = x + 'px'; e.style.top = y + 'px'; if (cls) e.classList.add(...cls.split(' ')); return e; };
  const put = (name: string, w: number, x: number, y: number, cls = '', flip = false) => d.append(at(piece(name, w, flip), x, y, cls));
  const html = (h: string, x: number, y: number) => { d.insertAdjacentHTML('beforeend', h); at(d.lastElementChild as HTMLElement, x, y); };
  const tree = ['p_tree1', 'p_tree2', 'p_tree2_far'][region] ?? 'p_tree1', low = ['p_bush', 'p_shroom', 'p_rock0'][region] ?? 'p_bush', small = ['p_flower', 'p_shroom', 'p_rock1'][region] ?? 'p_flower', S = region === 1 ? 0.5 : 1;
  switch (kind) {
    case 'fire':
      d.append(el('div', 'firelight')); put('p_logs', 230, 640, 560); html(FIRE, 640, 508); put('p_rock0', 92, 512, 556); put('p_rock1', 96, 772, 560, '', true); put(tree, 180, 140, 410, 'tree away'); put(low, 130 * S, 1150, 420, 'away');
      for (let i = 0; i < 9; i++) { const s = el('i', 'spark'); s.style.left = 590 + ((i * 47) % 100) + 'px'; s.style.animationDelay = -i * 0.37 + 's'; d.append(s); } break;
    case 'feast': put(tree, 180, 150, 420, 'tree'); put(low, 130 * S, 1120, 440); put('p_hay', 120, 1090, 640); html(BENTO, 180, 640); break;
    case 'shop': { const rug = el('div', 'rug'); rug.append(scenery('shop')); d.append(rug); put('q_ride', 330, 186, 672, 'courier', true); break; }
    case 'gift': put(tree, 200, 1080, 420, 'tree'); put(tree, 160, 220, 400, 'tree', true); put('o_gift', 200, 640, 470); put(low, 110 * S, 850, 440); put('p_grass', 66, 470, 470); put(small, 46 * S + 8, 800, 480); break;
    default: put(low, 120 * S, 200, 420);
  }
  return d;
}
/** 결과 순간의 반짝임. 무대 위 한 점에서 별이 퍼진다. */
export function burst(at: HTMLElement, name = 'x_star', n = 9): void {
  for (let i = 0; i < n; i++) { const p = piece(name, 26), a = (i / n) * 6.28 + 0.3, r = 110 + (i % 3) * 30; p.classList.add('burst'); at.append(p);
    void p.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * r}px),calc(-50% + ${Math.sin(a) * r}px)) scale(1) rotate(${a}rad)`, opacity: 1, offset: 0.6 }, { transform: `translate(calc(-50% + ${Math.cos(a) * r * 1.15}px),calc(-50% + ${Math.sin(a) * r * 1.15 + 20}px)) scale(.2)`, opacity: 0 }], { duration: 750, easing: 'ease-out' }).finished.then(() => p.remove(), () => p.remove()); }
}
