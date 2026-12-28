# 낙서 하수인, 원화, 리더 시트와 시안1 파츠를 한 장(src/art/atlas.ts)으로 묶는다: python3 tools/atlas.py
import base64, io, json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = os.path.join(ROOT, 'art-src')
# 시안1에서 가져오는 조각(이야기꾼, 지도 소품)
PARTS = 'p_tree1 p_tree2 p_tree2_far p_bush p_rock0 p_rock1 p_flower p_grass p_shroom p_fence p_hay h_lantern x_star'.split()
# 원화 화풍: '-rough'는 삐뚤빼뚤 낙서풍(B, 지금 쓰는 것), ''는 매끈한 풍(A). 두 벌 모두 art-src에 있다
STYLE = '-rough'
# 시트: 파일 → (열, 행, 앞글자, 담을 크기, 이름들). 그림은 칸 안에서 가장 많이 걸친 칸의 것으로 본다
SHEETS = {
  'minions-sheep.png': (4, 4, 'c_', (264, 228), 'lamb dazed sulky longneck flipped yam potato corn ram pot bomber cloud black nanny giant longleg'.split()),
  'minions-beasts.png': (4, 3, 'c_', (264, 228), 'kit crow weasel hedgehog snake fox toad boar owl wolf bear cat'.split()),
  'minion-extra.png': (1, 1, 'c_', (264, 228), ['scarecrow']),
  'dice-tray.png': (1, 1, 'b_', (900, 620), ['tray']),
  'title-logo.png': (1, 1, 'q_', (1000, 420), ['logo']),
  'delivery.png': (2, 2, 'q_', (420, 400), 'ride open box head'.split()),
  'icons.png': (4, 2, 'i_', (150, 150), 'yam potato corn hay horn heart send mystery'.split()),
  'icons-map.png': (4, 2, 'n_', (190, 190), 'battle elite boss fire shop mystery send power'.split()),
  f'art-sheep-1{STYLE}.png': (4, 2, 'g_', (300, 360), 'lamb dazed sulky longneck flipped yam potato corn'.split()),
  f'art-sheep-2{STYLE}.png': (4, 2, 'g_', (300, 360), 'ram pot bomber cloud black nanny giant longleg'.split()),
  f'art-leaders-1{STYLE}.png': (3, 2, 'l_', (340, 340), 'boy crow weasel cat fox snake'.split()),
  f'art-leaders-2{STYLE}.png': (3, 2, 'l_', (340, 340), 'boar mary bear gate manager king'.split()),
}
# 이미 배경이 투명한 한 장짜리 그림: 파일 → (이름, 잘라 낼 네모, 담을 크기). 대사 상자에서 크게 쓰므로 시트보다 크게 담는다
SOLO = {  # 팀원 그림. 가슴 위만. 시트에 같은 이름이 있으면 이 그림이 이긴다
  'leader-rookie.png': ('l_rookie', (90, 0, 650, 640), (560, 560)), 'leader-crow.png': ('l_crow', (0, 0, 882, 640), (640, 560)), 'leader-weasel.png': ('l_weasel', (0, 0, 674, 690), (560, 560)),
  'leader-cat.png': ('l_cat', (0, 0, 677, 700), (560, 560)), 'leader-fox.png': ('l_fox', (0, 0, 552, 640), (560, 560)), 'leader-tiger.png': ('l_tiger', (0, 0, 656, 650), (560, 560)),
}
# 배경은 화면 크기로 줄여 src/art/backdrops.ts에 따로 넣는다
BACKDROPS = {'meadow': 'bg-meadow.png', 'forest': 'bg-forest.png', 'snow': 'bg-snow.png', 'board-meadow': 'board-meadow.png', 'board-forest': 'board-forest.png', 'board-snow': 'board-snow.png', 'shop': 'shop-rug.png', 'title': 'title-bg.png'}
def key(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32); g = a[..., 1] - np.maximum(a[..., 0], a[..., 2])
    bg = g > 90; near = ndimage.binary_dilation(bg, iterations=2)
    al = np.where(bg, 0, np.where(near, np.clip(1 - (g + 5) / 95, 0, 1), 1))
    a[..., 1] = np.where(near, np.minimum(a[..., 1], np.maximum(a[..., 0], a[..., 2])), a[..., 1])
    return np.dstack([a, al * 255]).clip(0, 255).astype(np.uint8)
def cells(rgba, cols, rows):
    """칸을 살짝 넘는 그림도 잘리지 않게, 이어진 덩어리를 통째로 한 칸에 준다."""
    h, w = rgba.shape[:2]; lab, n = ndimage.label(rgba[..., 3] > 40, np.ones((3, 3)))
    own = np.zeros(n + 1, int) - 1
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        m = lab[sl] == i
        if m.sum() < 30: continue
        cy, cx = ndimage.center_of_mass(m); own[i] = int((cy + sl[0].start) * rows / h) * cols + int((cx + sl[1].start) * cols / w)
    who = own[lab]
    for k in range(cols * rows):
        m = who == k
        if not m.any(): yield None; continue
        m2 = ndimage.binary_dilation(m, iterations=2) & ((who == k) | (lab == 0) | (own[lab] < 0)); c = rgba.copy(); c[..., 3] = np.where(m2, c[..., 3], 0)
        ys, xs = np.where(m2 & (c[..., 3] > 20)); yield Image.fromarray(c[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 'RGBA')
out = {}
base = Image.open(os.path.join(SRC, 'parts.webp')).convert('RGBA'); rects = json.load(open(os.path.join(SRC, 'parts.json')))
for n in PARTS: x, y, w, h = rects[n]; out[n] = base.crop((x, y, x + w, y + h))
for f, (cols, rows, pre, box, names) in SHEETS.items():
    p = os.path.join(SRC, f)
    if not os.path.exists(p): print('없음', f); continue
    art = Image.open(p).convert('RGB')
    if f == 'title-logo.png': ImageDraw.Draw(art).ellipse((1122, 438, 1171, 475), fill=(58, 24, 36))  # 양 얼굴의 입은 뚫지 않는다
    for n, c in zip(names, cells(key(art), cols, rows)):
        if c is None: print('빈 칸', f, n); continue
        k = min(1, box[0] / c.width, box[1] / c.height); out[pre + n] = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS)
for f, (n, area, box) in SOLO.items():
    c = Image.open(os.path.join(SRC, f)).convert('RGBA').crop(area); c = c.crop(c.getbbox()); k = min(1, box[0] / c.width, box[1] / c.height); out[n] = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS)
W, x, y, rowh, pos = 2000, 2, 2, 0, {}
for n, im in sorted(out.items(), key=lambda t: -t[1].height):
    if x + im.width + 2 > W: x, y, rowh = 2, y + rowh + 3, 0
    pos[n] = [x, y, im.width, im.height]; x += im.width + 3; rowh = max(rowh, im.height)
sheet = Image.new('RGBA', (W, y + rowh + 2))
for n, (px, py, *_) in pos.items(): sheet.paste(out[n], (px, py))
b = io.BytesIO(); sheet.save(b, 'WEBP', quality=88, method=6)
with open(os.path.join(ROOT, 'src/art/atlas.ts'), 'w') as f:
    f.write('// tools/atlas.py가 만든 파일. 직접 고치지 않는다.\nexport const RECTS: Record<string, readonly [number, number, number, number]> = ' + json.dumps(pos) + ";\nexport const ATLAS = 'data:image/webp;base64," + base64.b64encode(b.getvalue()).decode() + "';\n")
print(len(pos), sheet.size, len(b.getvalue()) // 1024, 'KB')
b = {}
for n, f in BACKDROPS.items():
    p = os.path.join(SRC, f)
    if not os.path.exists(p): print('없음', f); continue
    im = Image.open(p).convert('RGB'); r = 1280 / 720
    if n.startswith('board'): k = round(im.width / r); y0 = min(im.height - k, round(im.height * .497 - k * 297 / 720)); im = im.crop((0, y0, im.width, y0 + k))  # 가운데 길이 두 줄 사이(y 297)에 오게
    elif n == 'shop': pass  # 네 귀퉁이 매듭이 다 보이게 자르지 않고 줄인다
    elif im.width / im.height > r: k = round(im.height * r); im = im.crop(((im.width - k) // 2, 0, (im.width + k) // 2, im.height))
    im = im.resize((1280, 720), Image.LANCZOS); t = io.BytesIO(); im.save(t, 'WEBP', quality=88, method=6); b[n] = 'data:image/webp;base64,' + base64.b64encode(t.getvalue()).decode(); print(n, len(t.getvalue()) // 1024, 'KB')
with open(os.path.join(ROOT, 'src/art/backdrops.ts'), 'w') as f:
    f.write('// tools/atlas.py가 만든 파일. 직접 고치지 않는다. 지역 배경과 전투판 1280×720.\nexport const BACKDROPS: Record<string, string> = ' + json.dumps(b) + ';\n')
