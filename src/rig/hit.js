// 피격 이펙트(응태). 타이틀, 전투, 막타 컷씬, 관절 그림이 모두 이 그림 한 벌을 쓴다. 그림은 art-src/rig/hit.webp(tools/hit.py): 480px 칸 4×3, 프레임 0~7과 조각(별, 구름, 방울).
const CELL = 480, /** 칸 안에서 가장 크게 터진 그림의 반지름 */ R = 215;
/** 프레임이 끝나는 때(전체를 1로). 다 터진 그림(2)을 가장 오래 보여 준다 */
const END = [.06, .14, .36, .48, .62, .77, .89, 1];
/** 뒤로 갈수록 바깥으로 퍼진다 */
const GROW = [1, 1, 1, 1.06, 1.1, 1.15, 1.3, 1.45];
/** 권하는 길이(초) */
export const HIT_TIME = .46;
let img = null;
/** 그림을 미리 받는다. 어디서 받을지 바꿀 수도 있다 */
export const warmHit = (src = 'rig/hit.webp') => { if (!img) { img = new Image(); img.src = src; } return img; };
const cell = (c, i, x, y, k, rot, flip) => {
  const m = warmHit(); if (!m.complete || !m.naturalWidth) return; const z = CELL * k;
  c.save(); c.translate(x, y); c.rotate(rot); if (flip) c.scale(-1, 1); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(m, i % 4 * CELL, (i >> 2) * CELL, CELL, CELL, -z / 2, -z / 2, z, z); c.restore();
};
/** 프레임 하나. r은 다 터졌을 때 뾰족한 끝까지의 반지름 */
export const hitFrame = (c, i, x, y, r, rot = 0, flip = false) => cell(c, i, x, y, r / R * GROW[i], rot, flip);
/** k(0~1)에 맞는 프레임. 터진 그림은 확 커졌다가 살짝 줄어 눌린 맛을 낸다 */
export const drawHit = (c, x, y, r, k, rot = 0, flip = false) => {
  if (k < 0 || k >= 1) return; const i = END.findIndex(e => k < e), u = (k - (END[i - 1] ?? 0)) / (END[i] - (END[i - 1] ?? 0));
  hitFrame(c, i, x, y, r * (i === 2 ? 1.12 - .12 * Math.min(1, u * 2.5) : 1 + u * .05), rot, flip);
};
/** 튀는 조각. r은 조각의 반지름 */
const BIT = { star: [8, 60], puff: [9, 88], drop: [10, 46] };
export const hitBit = (c, name, x, y, r, rot = 0) => cell(c, BIT[name][0], x, y, r / BIT[name][1], rot, false);
