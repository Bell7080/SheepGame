# 오른쪽 위의 "내 양 10" 팻말: python3 tools/farm.py (numpy, pillow, scipy)
# 팀 그림의 일반 양과 아기 양(판 위 모습)이 울타리 뒤에 서 있다. 울타리는 팀 그림에 맞춰 굵기가 고른 검은 선과 단색으로 그린다.
# 글자는 게임이 판자 한가운데(가로 50%, 세로 68%)에 쓴다.
import math, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); K = 3; W, H = 480, 270; INK = (12, 10, 12, 255); rng = np.random.default_rng(4)
out = Image.new('RGBA', (W * K, H * K))
def shape(pts, fill, w=6.5, close=True):
    """손으로 그은 듯 살짝 휜 테두리의 단색 도형"""
    p = []; n = len(pts)
    for i in range(n if close else n - 1):
        (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % n]; l = math.hypot(x1 - x0, y1 - y0) or 1; b = rng.uniform(-1.1, 1.1) if l > 30 else 0; m = max(2, int(l / 4))
        for j in range(m): t = j / m; s = math.sin(t * math.pi) * b; p.append(((x0 + (x1 - x0) * t - (y1 - y0) / l * s) * K, (y0 + (y1 - y0) * t + (x1 - x0) / l * s) * K))
    if not close: p.append((pts[-1][0] * K, pts[-1][1] * K))
    d = ImageDraw.Draw(out); r = w * K / 2
    if fill: d.polygon(p, fill=fill)
    d.line(p + (p[:2] if close else []), fill=INK, width=round(w * K), joint='curve')
    for q in (p[0], p[-1]): d.ellipse((q[0] - r, q[1] - r, q[0] + r, q[1] + r), fill=INK)
def mini(sheet, x, y, cx, foot, w, flip=False):
    """시트에서 (x, y)에 있는 한 마리를 떼어 폭 w로 세운다"""
    im = Image.open(os.path.join(ROOT, 'art-src/team', sheet)).convert('RGBA'); a = np.asarray(im).copy(); lab, _ = nd.label(a[..., 3] > 40); i = lab[y, x]
    a[~nd.binary_dilation(lab == i, iterations=2)] = 0; s = nd.find_objects((lab == i).astype(int))[0]; c = Image.fromarray(a).crop((s[1].start, s[0].start, s[1].stop, s[0].stop))
    if flip: c = c.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    c = c.resize((w * K, round(w * K * c.height / c.width)), Image.LANCZOS); out.alpha_composite(c, (round(cx * K - c.width / 2), round(foot * K - c.height)))
WOOD, DARK, PALE = (222, 160, 92, 255), (139, 74, 0, 255), (255, 250, 238, 255)
mini('mini-1.png', 240, 220, 164, 172, 200); mini('mini-1.png', 168, 620, 346, 148, 142, True)
for y in (142, 214): shape([(26, y), (454, y), (454, y + 20), (26, y + 20)], DARK)
for i in range(7):
    x = 73 + i * 49; t = 116 + rng.uniform(-3, 3); shape([(x, t + 17), (x + 19, t), (x + 38, t + 17), (x + 38, 262), (x, 262)], WOOD)
for x in (12, 432): shape([(x, 104), (x + 6, 97), (x + 30, 97), (x + 36, 104), (x + 36, 264), (x, 264)], WOOD); shape([(x + 13, 122), (x + 12, 142)], None, 4, False); shape([(x + 24, 226), (x + 23, 244)], None, 4, False)
shape([(70, 146), (410, 143), (413, 224), (68, 226)], PALE)
for x, y in ((84, 160), (397, 158), (83, 211), (399, 209)): ImageDraw.Draw(out).ellipse([(v) * K for v in (x - 3.5, y - 3.5, x + 3.5, y + 3.5)], fill=INK)
out = out.resize((W, H), Image.LANCZOS); out.save(os.path.join(ROOT, 'art-src/ui/parts/farm.png'), optimize=True); print(out.size)
