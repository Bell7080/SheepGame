// 주사위 게이지. 크림색 띠가 분홍 크레용으로 차오르고, 그 위를 아기 양이 달려간다. 버튼은 나무 받침에 앉은 양 얼굴. 그림은 모두 art-src/ui.
// 얼마나 찼는지는 스타일의 --at(0~1)이 정한다. 움직임과 표정은 styles/30-battle.css의 .meter
import { ui } from './ui';
/** 휜 중심, 반지름, 가운데에서 한쪽 끝까지의 각도. tools/ui.py의 arch()가 같은 값으로 띠를 휘어 둔다 */
const X = 240, Y = 300, R = 214, SPREAD = 62;
const spot = (k: number, r: number): [number, number] => { const a = ((k * 2 - 1) * SPREAD * Math.PI) / 180; return [X + r * Math.sin(a), Y - r * Math.cos(a)]; };
const at = (k: number): string => spot(k, R).map(v => v.toFixed(1)).join(' ');

/** 휜 게이지. from~to가 노란 칸, runner는 달리는 양 그림의 주소 */
export function gauge([from, to]: readonly [number, number], runner: string): string {
  const mid = (from + to) / 2, mark = spot(mid, R + 70), [sx, sy] = spot(mid, R), w = (to - from) * 2 * SPREAD * Math.PI / 180 * R + 10, h = 2 * (8 + 7 * mid) + 20;
  return `<svg class="arch" viewBox="0 0 480 300" aria-hidden="true"><mask id="filled" maskUnits="userSpaceOnUse" x="0" y="0" width="480" height="300"><path class="fill" d="M${at(0)}A${R} ${R} 0 0 1 ${at(1)}" pathLength="100" fill="none" stroke="#fff" stroke-width="60"/></mask>
    <image href="${ui('arch')}" width="480" height="300"/><image href="${ui('arch-fill')}" width="480" height="300" mask="url(#filled)"/>
    <g transform="rotate(${((mid * 2 - 1) * SPREAD).toFixed(1)} ${sx.toFixed(1)} ${sy.toFixed(1)})"><image class="sweet" href="${ui('sweet')}" x="${(sx - w / 2).toFixed(1)}" y="${(sy - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" preserveAspectRatio="none"/></g>
    <text x="${mark[0].toFixed(1)}" y="${mark[1].toFixed(1)}">+1</text>
    <g class="runner" style="transform-origin:${X}px ${Y}px;--spread:${SPREAD}deg"><g class="hop"><image href="${runner}" x="${X - 33}" y="${Y - R - 58}" width="66" height="50"/></g></g></svg>`;
}

/** 누르는 버튼. 나무 받침 위의 양 얼굴. 누르면 눈을 질끈 감고(.shut), 딱 맞추면 웃는다(.grin) */
export const sheepButton = (): string => `<svg class="push" viewBox="0 0 200 180" aria-hidden="true"><image href="${ui('push-stand')}" x="8" y="96" width="184" height="85"/>
  <g class="head">${[['open', 'push-open', 0], ['shut', 'push-shut', 10], ['grin', 'push-grin', 0]].map(([c, n, y]) => `<image class="${c}" href="${ui(n as string)}" x="20" y="${y}" width="160" height="${142 - (y as number)}"/>`).join('')}</g></svg>`;
