// 낙서풍 주사위 면. 자를 대고 그은 네모가 아니라 손으로 두 번 그은 선, 색연필로 문지른 결, 돌돌 말아 칠한 점으로 그린다.
const INK = '#1c1418';
/** 같은 씨앗이면 늘 같은 흔들림. 다시 그려도 선이 떨리지 않는다 */
const wobble = (seed: number): (() => number) => { let s = (seed * 7919 + 13) % 233280; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280 - 0.5; }; };
const n = (v: number): string => v.toFixed(1);

/** 눈의 자리. 한 변은 100 */
const SPOTS: Record<number, readonly (readonly [number, number])[]> = { 0: [], 1: [[50, 50]], 2: [[29, 29], [71, 71]], 3: [[25, 75], [50, 50], [75, 25]], 4: [[29, 29], [71, 29], [29, 71], [71, 71]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]], 6: [[29, 23], [71, 23], [29, 50], [71, 50], [29, 77], [71, 77]] };

/** 삐뚤빼뚤한 네모 한 바퀴 */
function box(r: () => number, inset: number, shake: number): string {
  const c = [[inset, inset], [100 - inset, inset], [100 - inset, 100 - inset], [inset, 100 - inset]].map(([x, y]) => [x + r() * shake, y + r() * shake]);
  return `M${n(c[0][0])} ${n(c[0][1])}` + [1, 2, 3, 0].map(i => { const a = c[(i + 3) % 4], b = c[i]; return `Q${n((a[0] + b[0]) / 2 + r() * shake)} ${n((a[1] + b[1]) / 2 + r() * shake)} ${n(b[0])} ${n(b[1])}`; }).join('') + 'Z';
}
/** 연필을 돌돌 굴려 칠한 점 */
function dot(r: () => number, x: number, y: number, size: number): string {
  let d = ''; for (let i = 0; i <= 44; i++) { const a = i * 0.43, k = size * (0.32 + 0.68 * (i / 44)) * (1 + r() * 0.1); d += `${i ? 'L' : 'M'}${n(x + Math.cos(a) * k)} ${n(y + Math.sin(a) * k)}`; } return d;
}
/** 면 하나. art가 있으면 눈 대신 그 그림을 놓는다 */
export function dieFace(value: number, seed: number, art = ''): string {
  const r = wobble(seed), rub: string[] = [];
  for (let i = 0; i < 6; i++) { const x = 14 + i * 13 + r() * 6; rub.push(`M${n(x)} ${n(94 + r() * 4)}L${n(x + 20 + r() * 8)} ${n(66 + r() * 16)}`); }
  const size = value === 1 ? 17 : value > 4 ? 9.5 : 11.5;
  return `<svg viewBox="0 0 100 100"><rect class="paint" x="1" y="1" width="98" height="98"/><path class="rub" d="${rub.join('')}"/><path class="shine" d="M13 ${n(34 + r() * 8)}L${n(34 + r() * 6)} 13M13 ${n(50 + r() * 6)}L${n(24 + r() * 5)} ${n(38 + r() * 4)}"/><path d="${box(r, 3.5, 4)}" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="miter"/><path d="${box(r, 7, 8)}" fill="none" stroke="${INK}" stroke-width="2"/>${SPOTS[art ? 0 : value].map(([x, y]) => `<path class="pip" d="${dot(r, x + r() * 4, y + r() * 4, size)}" stroke-width="${n(size * 0.56)}"/>`).join('')}</svg>${art}`;
}
