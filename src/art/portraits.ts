// 그림 꺼내기. portrait는 판 위의 낙서 하수인(c_), artwork는 원화(g_), face는 리더(l_).
import { total } from '../sim/cards';
import type { Snacks } from '../sim/types';
import { ATLAS, RECTS } from './atlas';

let sheet: HTMLImageElement | null = null;
export async function loadAtlas(): Promise<void> { const i = new Image(); i.src = ATLAS; await i.decode(); sheet = i; }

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
  stamp(c.getContext('2d')!, name, c.width / 2, c.height / 2, c.width, { flip });
  return c;
}
/** 몸집 차이. 적지 않으면 0.92 */
const SIZE: Record<string, number> = { lamb: 0.66, kit: 0.72, giant: 1, bear: 1, longleg: 1, cat: 1, weasel: 0.84, hedgehog: 0.8, chick: 0.74, ferret: 0.7, kitten: 0.86, hoglet: 0.68, pup: 0.76, piglet: 0.72 };
/** 꼬마들은 어른 그림을 줄여 쓴다 */
const SMALL: Record<string, string> = { chick: 'crow', ferret: 'weasel', kitten: 'cat', hoglet: 'hedgehog', pup: 'wolf', piglet: 'boar' };
const cache = new Map<string, HTMLCanvasElement>();
function draw(key: string, cls: string, w: number, h: number, paint: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  let src = cache.get(key);
  if (!src) { src = document.createElement('canvas'); src.width = w; src.height = h; paint(src.getContext('2d')!); cache.set(key, src); }
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.className = cls; c.getContext('2d')!.drawImage(src, 0, 0); return c;
}
/** 조각을 w×h 안에 아래 가장자리에 맞춰 넣는다 */
function fit(g: CanvasRenderingContext2D, name: string, w: number, h: number, k: number, pad = 8): void {
  if (!has(name)) return;
  const [, , pw, ph] = RECTS[name], s = Math.min((w - pad) / pw, (h - pad) / ph) * k; stamp(g, name, w / 2, h - pad / 2 - (ph * s) / 2, pw * s);
}
/** 판 위의 낙서 하수인. 280×240, 발바닥이 아래 가장자리 근처에 온다. */
export const portrait = (id: string): HTMLCanvasElement => draw('c_' + id, 'portrait', 280, 240, g => fit(g, 'c_' + (SMALL[id] ?? id), 280, 240, SIZE[id] ?? 0.92));
/** 간식을 먹은 만큼 옆으로 늘어난 낙서. 먹은 간식의 색이 몸에 옅게 밴다 */
export function plump(id: string, fed: Snacks): HTMLCanvasElement {
  const c = portrait(id), n = total(fed); if (!n) return c;
  const g = c.getContext('2d')!, w = c.width, h = c.height; g.globalCompositeOperation = 'source-atop'; g.globalAlpha = Math.min(0.26, 0.1 + n * 0.035);
  const l = g.createLinearGradient(0, h, w, 0); const ate = MEAL_COLOR.filter((_, i) => fed[i]); ate.forEach((color, i) => l.addColorStop(ate.length > 1 ? i / (ate.length - 1) : 0, color));
  g.fillStyle = l; g.fillRect(0, 0, w, h); c.style.setProperty('--fat', String(fatness(fed))); return c;
}
/** 특식의 색: 매운맛(힘)은 별의 노랑, 든든한 맛(체력)은 심장의 빨강, 불맛은 주황 */
export const MEAL_COLOR = ['#ffc23d', '#ff5a66', '#ff7a1c'] as const;
/** 옆으로 늘어나는 배율. 한 번 먹을 때마다 늘고 1.6에서 멈춘다 */
export const fatness = (fed: Snacks): number => Math.min(1.6, 1 + total(fed) * 0.13);
/** 원화. 300×360. 원화가 없는 하수인(들짐승, 허수아비)은 낙서를 그대로 쓴다. */
export const artwork = (id: string): HTMLCanvasElement => (SMALL[id] ? draw('a_' + id, 'artwork plain', 300, 360, g => fit(g, 'c_' + SMALL[id], 300, 330, 0.75)) : has('g_' + id) ? draw('g_' + id, 'artwork', 300, 360, g => fit(g, 'g_' + id, 300, 360, 1, 0)) : draw('a_' + id, 'artwork plain', 300, 360, g => fit(g, 'c_' + id, 300, 330, 1)));
/** 대사 상자에 크게 서는 리더 */
export const bust = (id: string): HTMLCanvasElement => draw('t_' + id, 'bust', 640, 640, g => fit(g, 'l_' + id, 640, 640, 1, 0));
/** 리더 얼굴. 360×360, 허리 위. 원화가 없으면(튜토리얼의 허수아비) 낙서를 쓴다 */
export const face = (id: string): HTMLCanvasElement => draw('l_' + id, 'face', 360, 360, g => (has('l_' + id) ? fit(g, 'l_' + id, 360, 360, 1, 0) : fit(g, 'c_' + id, 360, 360, 0.86)));
/** 지도 칸에 서는 리더. 그림마다 폭이 달라도 키를 똑같이 맞춘다 */
export const head = (id: string, h: number): HTMLCanvasElement => { const [, , pw, ph] = RECTS['l_' + id], c = piece('l_' + id, Math.round((h * pw) / ph)); c.className = 'head'; return c; };
