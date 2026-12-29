// 주사위 게이지 그림. 다른 단추와 같은 크림색 띠가 분홍으로 차오르고, 그 위를 아기 양이 달려간다. 버튼은 나무 받침에 앉은 양 얼굴.
// 얼마나 찼는지는 스타일의 --at(0~1)이 정한다. 움직임과 표정은 styles/30-battle.css의 .meter
const INK = '#1c1418', WOOD = '#d5825f', SHADE = '#a95a43', CREAM = '#fff3e0', PINK = '#ff8a9c', GOLD = '#ffcf3f';
/** 휜 중심, 반지름, 가운데에서 한쪽 끝까지의 각도 */
const X = 240, Y = 300, R = 214, SPREAD = 62, N = 24;
const spot = (k: number, r: number): [number, number] => { const a = ((k * 2 - 1) * SPREAD * Math.PI) / 180; return [X + r * Math.sin(a), Y - r * Math.cos(a)]; };
const at = (k: number, r: number): string => spot(k, r).map(v => v.toFixed(1)).join(' ');
/** 홈의 두께 절반. 셀수록 굵어진다 */
const wide = (k: number): number => 8 + 7 * k;
const ks = Array.from({ length: N + 1 }, (_, i) => i / N);

/** 끝이 둥근 휜 띠. more만큼 더 두껍다 */
function band(more: number): string {
  const w = (k: number) => wide(k) + more, cap = (k: number) => `A${w(k)} ${w(k)} 0 0 1 `;
  return `M${ks.map(k => at(k, R + w(k))).join('L')}${cap(1)}${at(1, R - w(1))}L${[...ks].reverse().map(k => at(k, R - w(k))).join('L')}${cap(0)}${at(0, R + w(0))}Z`;
}
/** 노란 칸. 띠를 from~to만큼 자른 조각 */
function slice(from: number, to: number, more: number): string {
  const part = Array.from({ length: 7 }, (_, i) => from + ((to - from) * i) / 6), side = (s: 1 | -1) => part.map(k => at(k, R + s * (wide(k) + more)));
  return `M${side(1).join('L')}L${side(-1).reverse().join('L')}Z`;
}

/** 휜 게이지. from~to가 노란 칸, runner는 달리는 양 그림의 주소 */
export function gauge([from, to]: readonly [number, number], runner: string): string {
  const line = `M${at(0, R)}A${R} ${R} 0 0 1 ${at(1, R)}`, mark = spot((from + to) / 2, R + 70), shine = `M${ks.map(k => at(k, R + wide(k) * 0.42)).join('L')}`;
  return `<svg class="arch" viewBox="0 0 480 300" aria-hidden="true"><defs><clipPath id="rail"><path d="${band(0)}"/></clipPath></defs>
    <path d="${band(0)}" transform="translate(0 7)" fill="${INK}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><path d="${band(0)}" fill="${CREAM}"/>
    <g clip-path="url(#rail)" fill="none"><path class="fill" d="${line}" pathLength="100" stroke="${PINK}" stroke-width="60"/><path class="fill" d="${shine}" pathLength="100" stroke="#fff" stroke-opacity=".55" stroke-width="4"/></g>
    <path d="${band(0)}" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path class="sweet" d="${slice(from, to, 4)}" fill="${GOLD}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
    <text x="${mark[0].toFixed(1)}" y="${mark[1].toFixed(1)}">+1</text>
    <g class="runner" style="transform-origin:${X}px ${Y}px;--spread:${SPREAD}deg"><g class="hop"><image href="${runner}" x="${X - 31}" y="${Y - R - 58}" width="62" height="53.500"/></g></g></svg>`;
}

/** 누르는 버튼. 나무 받침 위의 양 얼굴. 누르면 눈을 질끈 감고(.shut), 딱 맞추면 웃는다(.grin) */
export const sheepButton = (): string => `<svg class="push" viewBox="0 0 200 180" aria-hidden="true" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">
  <path d="M22 132C22 116 178 116 178 132V150C178 178 22 178 22 150Z" fill="${SHADE}" stroke-width="7"/><ellipse cx="100" cy="133" rx="78" ry="19" fill="${WOOD}" stroke-width="7"/><path d="M44 160l1 6M74 165v5M128 165v5M157 159l-1 6" stroke-width="3" fill="none"/>
  <g class="head"><path d="M46 122C28 122 22 106 32 96C16 88 18 66 34 62C28 42 46 28 62 34C68 14 92 10 102 22C114 8 138 14 142 34C160 28 174 44 167 62C184 68 184 88 169 96C178 108 170 122 154 122C146 138 126 140 116 132C106 142 90 142 82 132C70 140 52 136 46 122Z" fill="#fff" stroke-width="7"/>
    <path d="M60 80C58 70 142 70 140 80C146 112 126 128 100 128C74 128 54 112 60 80Z" fill="#fff3e6" stroke-width="6"/>
    <path d="M58 78C40 74 26 90 30 106C34 120 54 118 60 104C64 94 64 84 58 78ZM142 78C160 74 174 90 170 106C166 120 146 118 140 104C136 94 136 84 142 78Z" fill="#7d4a08" stroke-width="6"/>
    <path d="M60 82C56 72 66 64 76 70C82 62 94 62 100 69C108 61 120 63 125 70C136 64 145 74 140 83C132 89 124 86 121 80C114 88 104 87 100 80C95 88 84 87 79 80C74 88 66 88 60 82Z" fill="#fff" stroke="none"/><path d="M62 84C68 88 75 87 79 80C84 87 95 88 100 80C104 87 114 88 121 80C124 86 132 88 138 84" fill="none" stroke-width="5"/>
    <g class="open" fill="${INK}" stroke="none"><ellipse cx="82" cy="100" rx="5" ry="6.500"/><ellipse cx="118" cy="100" rx="5" ry="6.500"/></g><path class="shut" d="M76 94l10 6-10 6M124 94l-10 6 10 6" fill="none" stroke-width="5"/><path class="grin" d="M75 103q7-10 14 0M111 103q7-10 14 0" fill="none" stroke-width="5"/>
    <path d="M95 107h10l-5 5zM100 112v3M92 116q4 4 8-1q4 5 8 1" fill="${INK}" fill-opacity="0" stroke-width="4"/></g></svg>`;
