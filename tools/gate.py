# 덱의 문, 농장 울타리 팻말, 칼, 하트. 팀 그림 한 장(칼, 하트, 문, 등불)을 나눈다: python3 tools/gate.py (numpy, pillow, scipy)
# 문은 기둥 둘과 문짝 둘로 잘라 문짝만 기둥 쪽을 축으로 돌린다. 낱개 문 조각은 모두 같은 캔버스(320×300)라 겹쳐 놓기만 하면 원래 자리다.
# 칼과 하트는 art-src/gate/power.png, hp.png로 나와 tools/atlas.py가 힘과 체력 아이콘으로 넣는다. 등불은 아직 쓰지 않는다.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from sheet import bleed, load
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(ROOT, 'art-src/gate'); UI = os.path.join(ROOT, 'art-src/ui/parts')
a = np.asarray(Image.open(f'{D}/sheet.png').convert('RGBA')); lab, _ = nd.label(a[..., 3] > 40); INK = (30, 11, 2)
def lump(x, y):
    """(x, y)를 품은 덩어리만 남긴 그림과 그 네모"""
    i = lab[y, x]; b = a.copy(); b[~nd.binary_dilation(lab == i, iterations=2)] = 0; s = nd.find_objects((lab == i).astype(int))[0]; return b, (s[1].start - 1, s[0].start - 1, s[1].stop + 1, s[0].stop + 1)
for name, at in (('power', (50, 60)), ('hp', (50, 180))): b, box = lump(*at); bleed(Image.fromarray(b).crop(box)).save(f'{D}/{name}.png')
door, _ = lump(220, 150); BOX = (125, 2, 445, 302)
def cut(name, x0, x1, edge=None):
    b = door.copy(); b[:, :x0] = 0; b[:, x1:] = 0
    if edge:  # 문짝의 기둥 쪽 테두리. 기둥과 함께 쓰는 선이라 문짝 높이만큼만 남긴다
        l, r, top = edge; b[:top, l:r] = 0; b[top:289, l:r] = (*INK, 255); b[289:, l:r] = 0
    im = Image.fromarray(b).crop(BOX); bleed(im).save(f'{UI}/{name}.png', optimize=True); return b
cut('gate-post-l', 0, 162); cut('gate-post-r', 408, 707)
l = cut('gate-leaf-l', 155, 289, (155, 162, 98)); r = cut('gate-leaf-r', 282, 415, (408, 415, 92))
# 문이 열렸을 때 보이는 안쪽. 문짝 둘을 합친 모양의 어둠
m = np.maximum(l[..., 3], r[..., 3]); h = np.zeros_like(door); h[..., :3] = INK; h[..., 3] = m; inner = nd.binary_erosion(m > 200, iterations=6); yy = np.arange(m.shape[0])[:, None] / 290
for c, (t, b) in enumerate(((52, 92), (34, 62), (44, 58))): h[..., c] = np.where(inner, (t + (b - t) * yy.clip(0, 1)), h[..., c])
bleed(Image.fromarray(h).crop(BOX)).save(f'{UI}/gate-hole.png', optimize=True)
# 오른쪽 위의 농장 울타리 팻말("내 양 10"). 글자는 게임이 판자 한가운데(가로 50%, 세로 66%)에 쓴다
f = load(f'{D}/farm.png'); f = f.crop(f.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox()); f = bleed(f).resize((480, round(480 * f.height / f.width)), Image.LANCZOS); f.save(f'{UI}/farm.png', optimize=True)
