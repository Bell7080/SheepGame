// 여러 장을 겹친 배경. art-src/bg/<장면>/<레이어>.png를 scenes.json에 적은 차례로 뒤에서부터 쌓는다.
// 모든 레이어는 화면 전체(16:9) 크기라 같은 이름의 PNG로 바꾸기만 하면 된다. 풀은 따로 놓아 바람에 흔들린다.
import S from '../../art-src/bg/scenes.json';
import { el } from './dom';

export type Sky = keyof typeof S;
interface Tuft { art: string; x: number; y: number; w: number; flip?: boolean }
export function scenery(name: Sky): HTMLElement {
  const o = el('div', 'scenery sky-' + name), { layers, sprites } = S[name] as { layers: string[]; sprites: Tuft[] };
  for (const l of layers) { const i = new Image(); i.src = `bg/${name}/${l}.png`; i.alt = ''; i.draggable = false; i.className = 'l-' + l; o.append(i); if (l === 'ground') o.append(...sprites.map(tuft)); }
  return o;
}
function tuft(t: Tuft, i: number): HTMLElement { const e = new Image(); e.src = `board/${t.art}.webp`; e.alt = ''; e.draggable = false; e.className = 'tuft'; e.style.cssText = `left:${t.x}px;top:${t.y}px;width:${t.w * 1.35}px;--f:${t.flip ? -1 : 1};animation-delay:${-i * 0.7}s;animation-duration:${2.6 + (i % 3) * 0.5}s`; return e; }
/** 곧 쓸 배경을 미리 받아 둔다 */
export const preload = (...names: Sky[]): void => { for (const n of names) for (const l of S[n].layers) new Image().src = `bg/${n}/${l}.png`; };
