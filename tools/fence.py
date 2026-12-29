"""울타리 그림을 만든다: python3 tools/fence.py → art-src/fence.svg(옆으로 잇는 조각), hedge.svg(안내 양 앞의 한 폭)
팀 그림처럼 새까만 굵은 선에 단색. 브라우저로 열어 배경 투명한 같은 이름의 png로 저장하면 tools/atlas.py가 묶는다."""
import random
from pathlib import Path
SRC = Path(__file__).resolve().parent.parent / 'art-src'
WOOD, RAIL, INK = '#d9984f', '#a8662c', '#050505'


def rail(r, x0, x1, y, h, cap):
    """가로대. 양 끝은 늘 같은 높이라 조각끼리 이어진다. cap이면 끝을 막는다"""
    n = max(3, round((x1 - x0) / 150)); xs = [x0 + (x1 - x0) * i / n for i in range(n + 1)]
    top = [y] + [y + r.uniform(-5, 5) for _ in xs[1:-1]] + [y]; bot = [y + h] + [y + h + r.uniform(-5, 5) for _ in xs[1:-1]] + [y + h]
    def go(px, py): return ''.join(f' Q{(px[i] + px[i + 1]) / 2:.0f} {(py[i] + py[i + 1]) / 2 + r.uniform(-4, 4):.0f} {px[i + 1]:.0f} {py[i + 1]:.0f}' for i in range(len(px) - 1))
    end = f' Q{x1 + 14} {y + h / 2} {x1} {y + h}' if cap else f' L{x1} {y + h}'
    back = f' Q{x0 - 14} {y + h / 2} {x0} {y}Z' if cap else 'Z'
    return f'<path fill="{RAIL}" d="M{x0} {y}{go(xs, top)}{end}{go(xs[::-1], bot[::-1])}{back}"/>'


def post(r, x, w, top, bottom):
    a, b, lean = x - w / 2, x + w / 2, r.uniform(-7, 7); j = lambda: r.uniform(-4, 4); m = (top + bottom) / 2; peak = a + w * r.uniform(0.4, 0.6) + lean
    s = f'<path fill="{WOOD}" d="M{a + j():.0f} {bottom} Q{a - 4 + j():.0f} {m:.0f} {a + lean:.0f} {top + 30 + j():.0f} Q{a + lean + 3:.0f} {top + 18:.0f} {peak - 8:.0f} {top + 3:.0f} Q{peak:.0f} {top - 4:.0f} {peak + 8:.0f} {top + 3:.0f} Q{b + lean - 3:.0f} {top + 18:.0f} {b + lean:.0f} {top + 30 + j():.0f} Q{b + 4 + j():.0f} {m:.0f} {b + j():.0f} {bottom} Q{x:.0f} {bottom + 7} {a:.0f} {bottom}Z"/>'
    y = top + r.uniform(52, 66); tick = f'M{x - 9 + j():.0f} {y:.0f}q{j():.0f} 14 2 {r.uniform(20, 30):.0f}'
    if r.random() < 0.6: tick += f'M{x + 11 + j():.0f} {y + 12:.0f}l1 9'
    y = bottom - r.uniform(50, 62); tick += f'M{x + 8 + j():.0f} {y:.0f}q{j():.0f} 10 -1 {r.uniform(16, 24):.0f}'
    return s + f'<path fill="none" stroke-width="9" d="{tick}"/>'


def fence(name, w, xs, cap, seed):
    r = random.Random(seed); h = 304; e = 26 if cap else -20
    s = ''.join(rail(r, e, w - e, y, 46, cap) for y in (104, 204)) + ''.join(post(r, x, r.uniform(62, 74), r.uniform(12, 40), 292) for x in xs)
    (SRC / name).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><g stroke="{INK}" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">{s}</g></svg>\n')


fence('fence.svg', 452, [104, 330], False, 5)
fence('hedge.svg', 1280, [104, 318, 536, 748, 962, 1176], True, 11)
