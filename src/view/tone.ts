// 화면 전체의 톤: 가장자리를 보랏빛으로 누르는 비네트, 크림색 하이라이트, 살짝 들린 그림자, 종이 결.
// 최종 색 = 1 - (1 - 화면 × 곱하기) × (1 - 더하기). 유니티의 unity/meadow/ScreenTone.shader와 같은 식이고, 값은 art-src/board/layout.json의 tone에 있다.
import { keep } from '../art/keep';
import L from '../../art-src/board/layout.json';

const W = 1280, H = 720, T = L.tone;
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
/** 가운데 0, 모서리 1 */
export const vignette = (x: number, y: number): number => { const t = Math.max(0, Math.min(1, (Math.hypot((x - T.center[0]) * 1.5, (y - T.center[1]) * 1.25) - T.inner) / (T.outer - T.inner))); return t * t * (3 - 2 * t); };

function layer(name: string, a: number[], b: number[], grain: number): HTMLCanvasElement {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, im = g.createImageData(W, H), d = im.data; c.width = W; c.height = H; c.className = 'tone ' + name; let s = 9;
  for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 4) {
    s = (s * 1664525 + 1013904223) >>> 0; const v = vignette((x + .5) / W, (y + .5) / H), n = s / 4294967296 - .5;
    // 곱하기 층에만 종이 결을 넣고, 두 층 모두 색 띠가 지지 않게 한 단계 안에서 흩뜨린다
    for (let i = 0; i < 3; i++) d[o + i] = mix(a[i], b[i], v) * (1 + n * grain) * 255 + n + .5; d[o + 3] = 255;
  }
  keep(c, () => g.putImageData(im, 0, 0)); return c;
}
/** 무대 위에 얹을 두 장: 곱하기, 더하기(스크린) */
export const toneLayers = (): HTMLCanvasElement[] => [layer('mul', T.mulCenter, T.mulEdge, T.grain), layer('add', T.addCenter, T.addEdge, 0)];
