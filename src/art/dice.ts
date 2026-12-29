// 낙서풍 주사위 면. 빈 면은 그림(art-src/ui)이고, 그 위에 크레용 점 그림을 눈의 자리에 놓는다.
import { ui } from './ui';
/** 눈의 자리. 한 변은 100 */
const SPOTS: Record<number, readonly (readonly [number, number])[]> = { 0: [], 1: [[50, 50]], 2: [[30, 30], [70, 70]], 3: [[27, 73], [50, 50], [73, 27]], 4: [[30, 30], [70, 30], [30, 70], [70, 70]], 5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]], 6: [[31, 25], [69, 25], [31, 50], [69, 50], [31, 75], [69, 75]] };
/** 간식 셋(고구마, 감자, 옥수수), 아기 양, 나머지 */
const FACE = ['die-0', 'die-1', 'die-2', 'die-3'];
/** 면 하나. seed는 점마다 조금씩 다르게 돌려 놓는 데 쓴다. art가 있으면 눈 대신 그 그림을 놓는다 */
export function dieFace(value: number, seed: number, kind: number, art = ''): string {
  const size = value === 1 ? 44 : value > 4 ? 23 : 28, dot = ui(kind === 0 ? 'dot-light' : 'dot-dark');
  return `<svg viewBox="0 0 100 100"><image href="${ui(FACE[kind] ?? 'die-plain')}" x="-1" y="-1" width="102" height="102" preserveAspectRatio="none"/>${SPOTS[art ? 0 : value].map(([x, y], i) => `<image href="${dot}" x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}" transform="rotate(${(seed * 67 + i * 101) % 360} ${x} ${y})"/>`).join('')}</svg>${art}`;
}
