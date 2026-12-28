// 첫 전투 길잡이. 아기 양이 옆에서 속삭인다. 전투 화면의 DOM만 읽고, 규칙이나 입력은 건드리지 않는다.
// 기대는 이름: .hcard.can, .unit.s-p/.ready/.picked, .target, .leader.s-e, .endturn, .more
import { portrait } from '../art/portraits';
import { DRAW_PRICE } from '../sim/cards';
import { button, el } from './dom';

const KEY = 'sheep-night.guide';
const seen = (): boolean => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
const remember = (v: boolean): void => { try { if (v) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* 저장이 막혀도 게임은 된다 */ } };
/** 규칙 화면에서 길잡이를 다시 켤 때 쓴다. */
export const resetGuide = (): void => { finished = false; remember(false); };
let finished = seen(), stop: () => void = () => {};

type Q = (s: string) => HTMLElement | null;
interface Step {
  text: string | ((q: Q) => string);
  at: (q: Q) => HTMLElement | null;
  /** 이 조건이 되면 다음으로 */
  done?: (q: Q) => boolean;
  /** 해당 없으면 건너뛴다 */
  skip?: (q: Q) => boolean;
  side: 'up' | 'left' | 'right' | 'down';
}
const free = (q: Q): boolean => !(q('.endturn') as HTMLButtonElement | null)?.disabled;
const STEPS: Step[] = [
  { side: 'up', text: '주사위 눈만큼 간식을 받아!', at: q => q('.tray') },
  { side: 'up', text: '빛나는 양을 판으로 끌어 봐!', at: q => q('.hcard.can'), skip: q => !q('.hcard.can'), done: q => !!q('.unit.s-p') },
  { side: 'down', text: '왼쪽부터 돌격해. 끌면 순서가 바뀌어!', at: q => q('.unit.mine') },
  { side: 'left', text: '저 숫자를 0으로 만들면 이겨!', at: q => q('.leader.s-e') },
  { side: 'right', text: `남는 간식 ${DRAW_PRICE.any}개로 한 장 더 뽑아!`, at: q => q('.more') },
  { side: 'left', text: '다 됐으면 종을 쳐. 돌격!', at: q => q('.endturn'), done: q => !free(q) },
];

export function guideBattle(root: HTMLElement): void {
  stop(); if (finished) return;
  const box = el('div', 'guide'), text = el('p'), ring = el('div', 'guide-ring'), next = button('알겠어', 'small', () => go());
  const off = button('길잡이 끄기', 'quiet', () => end());
  const row = el('div', 'guide-row'); row.append(next, off); box.append(portrait('lamb'), text, row); box.hidden = ring.hidden = true; root.append(ring, box);
  const q: Q = s => root.querySelector('.scene ' + s);
  let i = 0, shown = '';
  const quit = () => { clearInterval(timer); box.remove(); ring.remove(); stop = () => {}; };
  const end = () => { finished = true; remember(true); quit(); };
  const go = () => { i++; shown = ''; if (i >= STEPS.length) end(); };
  const tick = () => {
    if (root.dataset.scene !== 'battle') { if (i >= 4) end(); else quit(); return; }
    const s = STEPS[i], t = s.at(q);
    if (s.done?.(q) && (i !== 3 || shown)) return go();
    if (!free(q) || root.querySelector('.overlay')) { box.hidden = ring.hidden = true; return; }
    if (s.skip?.(q)) return go();
    if (!t) { box.hidden = ring.hidden = true; return; }
    const say = typeof s.text === 'string' ? s.text : s.text(q);
    if (say !== shown) { shown = say; text.textContent = say; next.hidden = !!s.done; }
    box.hidden = ring.hidden = false; place(root, t, s.side, box, ring);
  };
  const timer = setInterval(tick, 120); stop = quit;
}
function place(root: HTMLElement, t: HTMLElement, side: Step['side'], box: HTMLElement, ring: HTMLElement): void {
  const r = root.getBoundingClientRect(), k = r.width / 1280, b = t.getBoundingClientRect();
  const x = (b.left - r.left) / k, y = (b.top - r.top) / k, w = b.width / k, h = Math.min(b.height / k, 720 - y), bw = box.offsetWidth, bh = box.offsetHeight, gap = 26;
  const px = side === 'left' ? x - bw - gap : side === 'right' ? x + w + gap : x + w / 2 - bw / 2, py = side === 'up' ? y - bh - gap : side === 'down' ? y + h + gap : y + h / 2 - bh / 2;
  Object.assign(ring.style, { left: x - 9 + 'px', top: y - 9 + 'px', width: w + 18 + 'px', height: h + 18 + 'px' });
  Object.assign(box.style, { left: Math.max(12, Math.min(1268 - bw, px)) + 'px', top: Math.max(12, Math.min(708 - bh, py)) + 'px' }); box.dataset.side = side;
}
