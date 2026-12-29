// 손으로 그린 듯한 효과 그림: 특식을 먹은 양의 불꽃 오라와, 그 앞에서 떠오르는 작은 낙서.
// 번지는 빛은 쓰지 않는다. 새까만 선과 단색 면으로 그리고, 같은 그림을 조금씩 다르게 세 장 그려 번갈아 보이면 선이 꼬물거린다.
const INK = '#141014';
const rng = (s: number) => (): number => { s = (s * 16807) % 2147483647; return s / 2147483647; };

/** 말랑한 불꽃. 아래는 둥글고 위쪽 혀만 조금 솟는다. k는 크기, tall은 혀의 길이 */
function flame(r: () => number, k: number, tall: number): string {
  const N = 9, at = (a: number, m: number): [number, number] => [Math.cos(a) * 76 * m * k, 20 + Math.sin(a) * 66 * m * k], f = (p: [number, number]): string => p.map(v => v.toFixed(1)).join(' ');
  let d = 'M' + f(at(Math.PI / 2, 1));
  for (let i = 0; i < N; i++) {
    const a0 = Math.PI / 2 + (i / N) * 6.283, a1 = a0 + 6.283 / N, am = (a0 + a1) / 2, up = Math.max(0, -Math.sin(am));
    const tip = at(am + (r() - 0.5) * 0.14, 1.07); tip[1] -= up * tall * (0.7 + r() * 0.5);
    d += `Q${f(at(a0 + 0.12, 1.12))} ${f(tip)}Q${f(at(a1 - 0.12, 1.1))} ${f(at(a1, 0.97 + r() * 0.05))}`;
  }
  return d + 'z';
}
const svg = (box: string, cls: string, inner: string): string => `<svg class="${cls}" viewBox="${box}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">${inner}</svg>`;

/** 먹은 특식 색의 불꽃. 같은 길을 굵게 덧그어 혀끝을 둥글린다. 바깥은 첫 색, 안쪽은 둘째 색(하나만 먹었으면 옅은 색) */
export function flames(n: number, a: string, b: string): string {
  const frame = (s: number): string => { const r = rng(977 + s * 5231); const d = flame(r, 0.94, 10 + n * 4); return `<g><path d="${d}" stroke-width="21"/><path d="${d}" fill="${a}" stroke="${a}" stroke-width="12"/><path d="${flame(r, 0.86, 6 + n * 3)}" fill="${b}" stroke="${b}" stroke-width="8"/></g>`; };
  return svg('-98 -92 196 196', 'boil', [1, 2, 3].map(frame).join(''));
}
/** 떠오르는 낙서. 매운맛은 별, 든든한 맛은 하트, 불맛은 작은 불 */
const BITS = ['M12 2l3 6.500 7 .8-5.200 4.800 1.500 7L12 17.600 5.700 21.100l1.500-7L2 9.300l7-.8z', 'M12 21C5 16 2 12.500 2.300 8.500 2.700 3.500 9.500 2.300 12 7c2.500-4.700 9.300-3.500 9.700 1.500C22 12.500 19 16 12 21z', 'M12 2c1 5 7 7 7 13 0 4-3 7-7 7s-7-3-7-7c0-3 2-4 2.500-7 1.500 1 2 2 2.500 3.500C12 9 12.500 6 12 2z'];
export const bit = (meal: number, color: string): string => `<svg viewBox="-2 -2 28 28"><path d="${BITS[meal]}" fill="${color}" stroke="${INK}" stroke-width="3.400" stroke-linejoin="round"/></svg>`;
