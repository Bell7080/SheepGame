// 지역별 들판 배경.
import { REGIONS } from '../sim/leaders';
import { BACKDROPS } from './backdrops';

/** 화면을 꽉 채우는 들판(1280×720 원화). tint는 REGIONS[i].tint. 밝기는 20-card.css의 .backdrop에서 맞춘다. */
export function backdrop(tint: string): HTMLElement {
  const e = document.createElement('div'); e.className = 'backdrop b-' + tint;
  e.style.backgroundImage = `url(${BACKDROPS[tint]})`; return e;
}
/** 위에서 내려다본 전투판 */
export function board(region: number): HTMLElement {
  const t = REGIONS[region].tint, e = document.createElement('div'), art = BACKDROPS['board-' + t]; e.className = 'boardbg t-' + t; if (art) e.style.backgroundImage = `url(${art})`; return e;
}
