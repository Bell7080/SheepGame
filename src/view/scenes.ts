// 이벤트마다 다른 소품. 들판에 바로 놓는 소품들이다. 아틀라스 조각과 굵은 외곽선 SVG로 만든다.
import type { NodeKind } from '../sim/types';
import { BACKDROPS } from '../art/backdrops';
import { icon } from '../art/icons';
import { piece, portrait } from '../art/portraits';
import { el } from './dom';

const I = 'stroke="#4b1d33" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"';
const svg = (cls: string, w: number, h: number, body: string): string => `<svg class="prop ${cls}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${body}</svg>`;

export const FIRE = svg('fire', 220, 230, `
  <g class="flame"><path d="M110 22c10 44 62 62 62 116a62 62 0 0 1-124 0c0-34 22-46 26-76 16 8 22 20 24 32 10-22 16-44 12-72z" fill="#f58a4b" ${I}/></g>
  <g class="flame b"><path d="M112 88c6 26 34 36 34 64a35 35 0 0 1-70 0c0-18 12-26 16-42 8 6 12 12 12 20 6-14 10-26 8-42z" fill="#ffcf66"/></g>
  <g class="flame c"><path d="M111 138c3 14 16 18 16 32a16 16 0 0 1-32 0c0-12 12-16 16-32z" fill="#fff3d0"/></g>
  <path d="M36 190l148 26M184 190L36 216" ${I} stroke-width="30"/><path d="M36 190l148 26M184 190L36 216" stroke="#a9654e" stroke-width="16" stroke-linecap="round"/>`);
/** 버려진 도시락 */
const K = 'stroke="#1c1418" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"';
const BENTO = svg('bento', 230, 130, `<path d="M14 46l200-8 6 70-14 14H26l-14-12z" fill="#ee4f55" ${K}/><path d="M26 54l84-4v48H30zM124 50l78-3 4 48-82 2z" fill="#fff6e6" ${K}/><circle cx="68" cy="74" r="9" fill="#ee4f55" ${K} stroke-width="5"/><path d="M136 82c8-22 22-20 26-2 6-20 24-18 30-2" fill="none" ${K}/><path d="M150 22l66-14M152 34l68-8" fill="none" ${K}/>`);
const PACK = svg('pack', 250, 210, `<path d="M58 70c-40 16-46 112-18 124h170c28-12 22-108-18-124z" fill="#c98a5a" ${I}/><path d="M92 56c0-46 66-46 66 0" fill="none" ${I} stroke-width="13"/><path d="M50 74c10-38 140-38 150 0 6 34-4 48-75 48s-81-14-75-48z" fill="#e0a873" ${I}/><rect x="80" y="132" width="90" height="54" rx="14" fill="#e0a873" ${I}/><rect x="110" y="108" width="30" height="34" rx="7" fill="#ffcf66" ${I}/>`);

/** 들판 위 소품. 좌표는 무대(1280×720) 그대로, y는 소품이 땅에 닿는 선이다. 양이 서는 가운데(발치 y 500 안팎)는 비워 둔다. */
export function diorama(kind: NodeKind, region: number): HTMLElement {
  const d = el('div', 'diorama d-' + kind);
  const at = (e: HTMLElement, x: number, y: number, cls = '') => { e.style.left = x + 'px'; e.style.top = y + 'px'; if (cls) e.classList.add(...cls.split(' ')); return e; };
  const put = (name: string, w: number, x: number, y: number, cls = '', flip = false) => d.append(at(piece(name, w, flip), x, y, cls));
  const html = (h: string, x: number, y: number) => { d.insertAdjacentHTML('beforeend', h); at(d.lastElementChild as HTMLElement, x, y); };
  const tree = ['p_tree1', 'p_tree2', 'p_tree2_far'][region] ?? 'p_tree1', low = ['p_bush', 'p_shroom', 'p_rock0'][region] ?? 'p_bush', small = ['p_flower', 'p_shroom', 'p_rock1'][region] ?? 'p_flower', S = region === 1 ? 0.5 : 1;
  switch (kind) {
    case 'fire':
      d.append(el('div', 'firelight')); html(FIRE, 640, 530); put('p_rock0', 92, 520, 548); put('p_rock0', 80, 762, 552, '', true); put(tree, 180, 140, 410, 'tree away'); put(low, 130 * S, 1150, 420, 'away');
      for (let i = 0; i < 9; i++) { const s = el('i', 'spark'); s.style.left = 590 + ((i * 47) % 100) + 'px'; s.style.animationDelay = -i * 0.37 + 's'; d.append(s); } break;
    case 'feast': put(tree, 180, 150, 420, 'tree'); put(low, 130 * S, 1120, 440); put('p_hay', 120, 1090, 640); html(BENTO, 180, 640); break;
    case 'shop': { const rug = el('div', 'rug'); rug.style.backgroundImage = `url(${BACKDROPS.shop})`; d.append(rug); put('q_ride', 330, 186, 672, 'courier', true); break; }
    case 'gift': put(tree, 200, 1080, 420, 'tree'); put(tree, 160, 220, 400, 'tree', true); html(PACK, 640, 478); put(low, 110 * S, 850, 440); put('p_grass', 66, 470, 470); put(small, 46 * S + 8, 800, 480); break;
    default: put(low, 120 * S, 200, 420);
  }
  return d;
}
/** 결과 순간의 반짝임. 무대 위 한 점에서 별이 퍼진다. */
export function burst(at: HTMLElement, name = 'x_star', n = 9): void {
  for (let i = 0; i < n; i++) { const p = piece(name, 26), a = (i / n) * 6.28 + 0.3, r = 110 + (i % 3) * 30; p.classList.add('burst'); at.append(p);
    void p.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * r}px),calc(-50% + ${Math.sin(a) * r}px)) scale(1) rotate(${a}rad)`, opacity: 1, offset: 0.6 }, { transform: `translate(calc(-50% + ${Math.cos(a) * r * 1.15}px),calc(-50% + ${Math.sin(a) * r * 1.15 + 20}px)) scale(.2)`, opacity: 0 }], { duration: 750, easing: 'ease-out' }).finished.then(() => p.remove(), () => p.remove()); }
}
