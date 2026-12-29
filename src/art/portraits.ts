// 그림 꺼내기. portrait는 판 위의 낙서 하수인(c_), artwork는 원화(g_), face는 리더(l_).
import { total } from '../sim/cards';
import type { Snacks } from '../sim/types';
import { wake, type Spot } from '../rig/live';
import { ATLAS, RECTS } from './atlas';
import { PAINTED } from './icons';
import { keep } from './keep';

let sheet: HTMLImageElement | null = null;
export async function loadAtlas(): Promise<void> { const i = new Image(); i.src = ATLAS; await i.decode(); sheet = i; paintIcons(); }
/** 물건 그림(o_)을 icon()이 쓸 정사각 그림으로 오려 둔다 */
function paintIcons(): void {
  for (const n in RECTS) if (n.startsWith('o_')) { const c = document.createElement('canvas'); c.width = c.height = OBJ; const [, , w, h] = RECTS[n]; stamp(c.getContext('2d')!, n, OBJ / 2, OBJ / 2, w * Math.min(OBJ / w, OBJ / h)); PAINTED.set(n.slice(2), c.toDataURL()); }
  // 설명문에서 이름 앞에 서는 하수인(view/dom.ts의 who)
  for (const id of ['lamb', 'dazed', 'scarecrow']) { const c = document.createElement('canvas'), [, , w, h] = RECTS['c_' + id]; c.width = c.height = 96; stamp(c.getContext('2d')!, 'c_' + id, 48, 48, w * Math.min(96 / w, 96 / h)); PAINTED.set('u_' + id, c.toDataURL()); }
  // 카드와 리더의 숫자 뒤에 깔리는 칼과 심장
  for (const id of ['power', 'hp']) document.documentElement.style.setProperty(`--i-${id}`, `url(${PAINTED.get(id)})`);
}
const OBJ = 200;
/** 정사각 아이콘에서 물건 아래에 남는 빈틈의 비율. 물건을 설명판에 딱 붙여 세울 때 쓴다 */
export const air = (id: string): number => { const r = RECTS['o_' + id]; return r ? (1 - r[3] / Math.max(r[2], r[3])) / 2 : 0; };

export const has = (name: string): boolean => name in RECTS;
export function stamp(g: CanvasRenderingContext2D, name: string, cx: number, cy: number, w: number, o: { rot?: number; flip?: boolean; filter?: string } = {}): void {
  if (!sheet || !has(name)) return;
  const [x, y, pw, ph] = RECTS[name], h = (w * ph) / pw;
  g.save(); g.translate(cx, cy); g.rotate(o.rot ?? 0); if (o.flip) g.scale(-1, 1); g.filter = o.filter ?? 'none';
  g.drawImage(sheet, x, y, pw, ph, -w / 2, -h / 2, w, h); g.restore();
}
/** 아틀라스 조각 하나를 캔버스로 */
export function piece(name: string, w: number, flip = false): HTMLCanvasElement {
  const [, , pw, ph] = RECTS[name], c = document.createElement('canvas');
  c.width = w * 2; c.height = Math.round((w * 2 * ph) / pw); c.className = 'piece';
  c.style.width = w + 'px'; c.style.height = c.height / 2 + 'px';
  keep(c, () => stamp(c.getContext('2d')!, name, c.width / 2, c.height / 2, c.width, { flip }));
  return c;
}
/** 리더의 손(a_). 위에서 내려오는 팔이라 높이를 맞춘다 */
export const arm = (id: string, h: number): HTMLCanvasElement => { const n = has('a_' + id) ? 'a_' + id : 'a_rookie', [, , pw, ph] = RECTS[n]; return piece(n, Math.round((h * pw) / ph)); };
/** 몸집 차이. 적지 않으면 0.92 */
const SIZE: Record<string, number> = { lamb: 0.7, giant: 1, bear: 1, wolf: 1, kit: 0.8, chick: 0.7, ferret: 0.7, kitten: 0.7, hoglet: 0.7, pup: 0.7, piglet: 0.7 };
/** 그림 상자. 캔버스는 상자보다 양옆과 위로(낙서는 아래로도) 조금 넓어서 크게 움직여도 잘리지 않는다. side, top, foot은 상자 크기에 대한 비율. sink는 그림을 상자 아래로 내려 잘린 밑동을 숨기는 비율 */
interface Frame { w: number; h: number; k: number; pad: number; side: number; top: number; foot: number; sink?: number }
function draw(name: string, cls: string, f: Frame, fed?: Snacks): HTMLElement {
  const ox = Math.round(f.w * f.side), oy = Math.round(f.h * f.top), W = f.w + ox * 2, H = f.h + oy + Math.round(f.h * f.foot), spot = place(name, f, ox, oy);
  const box = document.createElement('span'), c = document.createElement('canvas'), g = c.getContext('2d')!; box.className = cls + ' live'; c.width = W; c.height = H; let wash: CanvasGradient | null = null;
  keep(c, () => { g.clearRect(0, 0, W, H); if (spot) { const [, , pw, ph] = RECTS[name]; stamp(g, name, spot.x + (pw * spot.s) / 2, spot.y + (ph * spot.s) / 2, pw * spot.s); } wash = fed ? stain(g, W, H, fed) : null; });
  Object.assign(c.style, { left: (-ox / f.w) * 100 + '%', top: (-oy / f.h) * 100 + '%', width: (W / f.w) * 100 + '%', height: (H / f.h) * 100 + '%' }); box.append(c);
  if (spot) wake(box, c, name, spot, wash && [wash, washOf(fed!)]); return box;
}
/** 조각을 상자 안에 아래 가장자리에 맞춰 넣는 자리 */
function place(name: string, f: Frame, ox: number, oy: number): Spot | null {
  if (!has(name)) return null; const [, , pw, ph] = RECTS[name], s = Math.min((f.w - f.pad) / pw, (f.h - f.pad) / ph) * f.k; return { s, x: ox + (f.w - pw * s) / 2, y: oy + f.h * (1 + (f.sink ?? 0)) - f.pad / 2 - ph * s };
}
/** 먹은 특식의 색이 몸에 옅게 밴다 */
function stain(g: CanvasRenderingContext2D, w: number, h: number, fed: Snacks): CanvasGradient {
  const l = g.createLinearGradient(0, h, w, 0), ate = MEAL_COLOR.filter((_, i) => fed[i]); ate.forEach((color, i) => l.addColorStop(ate.length > 1 ? i / (ate.length - 1) : 0, color));
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = washOf(fed); g.fillStyle = l; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; return l;
}
const washOf = (fed: Snacks): number => Math.min(0.26, 0.1 + total(fed) * 0.035);
const mini = (id: string): Frame => ({ w: 280, h: 240, k: SIZE[id] ?? 0.92, pad: 8, side: 0.3, top: 0.35, foot: 0.12 });
/** 판 위의 낙서 하수인. 280×240, 발바닥이 아래 가장자리 근처에 온다. */
export const portrait = (id: string): HTMLElement => draw('c_' + id, 'portrait', mini(id));
/** 발밑의 낙서풍 그림자. 몸집에 맞춰 넓이가 다르다 */
export function shadow(id: string, fat = 1): HTMLElement { const e = document.createElement('i'); e.className = 'floor'; e.style.setProperty('--sz', String((SIZE[id] ?? 0.92) * fat)); return e; }
/** 그림자를 깔고 선 하수인. 그림이 폴짝거려도 그림자는 바닥에 남는다 */
export function stand(id: string, p: HTMLElement = portrait(id), fat = 1): HTMLElement { const e = document.createElement('div'); e.className = 'stand'; e.append(shadow(id, fat), p); return e; }
/** 간식을 먹은 만큼 통째로 커진 낙서 */
export function plump(id: string, fed: Snacks): HTMLElement {
  if (!total(fed)) return portrait(id); const e = draw('c_' + id, 'portrait', mini(id), fed); e.style.setProperty('--fat', String(fatness(fed))); return e;
}
/** 특식의 색: 매운맛(힘)은 별의 노랑, 든든한 맛(체력)은 심장의 빨강, 불맛은 주황 */
export const MEAL_COLOR = ['#ffc23d', '#ff5a66', '#ff7a1c'] as const;
/** 커지는 배율. 가로세로가 함께 는다(응태). 옆 칸을 가리지 않게 1.24에서 멈춘다 */
export const fatness = (fed: Snacks): number => Math.min(1.24, 1 + total(fed) * 0.06);
/** 원화. 456×380으로 모두 같은 칸. 원화가 없는 하수인(들짐승, 허수아비)은 낙서를 그대로 쓴다. */
export const artwork = (id: string): HTMLElement => { const e = original(id); if (LEAN[id]) e.style.setProperty('--lean', String(LEAN[id])); return e; };
/** 손패에서 얼굴을 가운데로 데려오는 옆 밀기(칸 너비의 %, 오른쪽이 +). 새 원화의 얼굴이 가운데에서 9% 넘게 벗어나면 적는다 */
const LEAN: Record<string, number> = { ocean: 23, lamb: 7, giant: 5, potato: -7, longneck: -7 };
const original = (id: string): HTMLElement => has('g_' + id) ? draw('g_' + id, 'artwork', { w: 456, h: 380, k: 1, pad: 0, side: 0, top: 0, foot: 0 }) : draw('c_' + id, 'artwork plain', { w: 456, h: 380, k: 0.92, pad: 0, side: 0, top: 0, foot: 0 });
/** 대사 상자에 크게 서는 리더 */
export const bust = (id: string): HTMLElement => draw('l_' + id, 'bust', { w: 800, h: 640, k: 1, pad: 0, side: 0.06, top: 0.12, foot: 0, sink: id === 'rookie' ? 0.04 : 0.13 });
/** 리더 얼굴. 450×360, 허리 위. 원화가 없으면(튜토리얼의 허수아비) 낙서를 쓴다 */
export const face = (id: string): HTMLElement => has('l_' + id) ? draw('l_' + id, 'face', { w: 450, h: 360, k: 1, pad: 0, side: 0.1, top: 0.15, foot: 0, sink: 0.05 }) : draw('c_' + id, 'face', { w: 450, h: 360, k: 0.86, pad: 8, side: 0, top: 0, foot: 0 });
