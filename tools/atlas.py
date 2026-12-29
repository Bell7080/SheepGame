# 낙서 하수인, 원화, 리더 시트와 시안1 파츠를 한 장(src/art/atlas.ts)으로 묶는다: python3 tools/atlas.py
import base64, io, json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = os.path.join(ROOT, 'art-src')
# 시안1에서 가져오는 조각(이야기꾼, 지도 소품)
PARTS = 'p_tree2_far p_shroom p_fence h_lantern x_star'.split()
# 원화 화풍: '-rough'는 삐뚤빼뚤 낙서풍(B, 지금 쓰는 것), ''는 매끈한 풍(A). 두 벌 모두 art-src에 있다
STYLE = '-rough'
# 시트: 파일 → (열, 행, 앞글자, 담을 크기, 이름들). 그림은 칸 안에서 가장 많이 걸친 칸의 것으로 본다
SHEETS = {
  'dice-tray.png': (1, 1, 'b_', (900, 620), ['tray']),
  'title-logo.png': (1, 1, 'q_', (1000, 420), ['logo']),
  'delivery.png': (2, 2, 'q_', (420, 400), 'ride open box head'.split()),
  'icons-map.png': (4, 2, 'n_', (190, 190), 'battle elite boss fire shop mystery send feast'.split()),
  'icons-basic.png': (5, 2, 'o_', (120, 120), 'hay recruit feast hp power snack0 snack1 snack2 snack food'.split()),
  'icons-marks.png': (5, 4, 'o_', (100, 100), 'watch pierce charge fly thick thorn venom fork grow lead brave chime call lull flock poke bomb split quake dream'.split()),
  f'art-leaders-1{STYLE}.png': (3, 2, 'l_', (340, 340), 'boy crow weasel cat fox snake'.split()),
  f'art-leaders-2{STYLE}.png': (3, 2, 'l_', (340, 340), 'boar mary bear gate manager king'.split()),
  'props.png': (4, 2, 'p_', (300, 300), 'tree1 tree2 bush hay rock0 rock1 logs sign'.split()),  # 들판과 지도의 낙서 소품. 바탕은 자홍
  'items.png': (6, 3, 'o_', (200, 200), 'shears pebble whistle pouch hourglass scarecrow salt yarn yams spuds cobs token lunch lid coffee pepper parcel bandage'.split()),
  'relics.png': (5, 4, 'o_', (200, 200), 'spoon sticks honey marker clover boot crook coin patch popgun rainbow woolly stroller rope cracker basket twins comb blanket gift'.split()),
  # 적 리더의 손(위에서 내려오는 팔. 리더 원화의 손을 그대로 따른다)과 적 손패의 뒷면, 앞면. 프롬프트는 art-src/hands/in
  'hands/real-1.png': (4, 1, 'a_', (300, 620), 'rookie crow weasel cat'.split()),
  'hands/real-2.png': (4, 1, 'a_', (300, 620), 'fox snake boar gate'.split()),
  'hands/real-3.png': (5, 1, 'a_', (300, 620), 'bear manager king scarecrow mary'.split()),
}
BLUE = {'items.png', 'relics.png', 'icons-map.png', 'icons-basic.png', 'icons-marks.png', 'hands/real-1.png', 'hands/real-2.png', 'hands/real-3.png'}  # 초록 물건이 있어 배경이 파란 시트. 배낭(gift)은 장면에 크게 놓여 줄이지 않는다
# 이미 배경이 투명한 한 장짜리 그림: 파일 → (이름, 잘라 낼 네모, 담을 크기). 대사 상자에서 크게 쓰므로 시트보다 크게 담는다
SOLO = {  # 팀원 그림. 가슴 위만. 시트에 같은 이름이 있으면 이 그림이 이긴다
  'leader-rookie.png': ('l_rookie', (90, 0, 650, 640), (560, 560)), 'leader-weasel.png': ('l_weasel', (0, 0, 674, 690), (560, 560)),
  'leader-cat.png': ('l_cat', (0, 0, 677, 700), (560, 560)), 'leader-fox.png': ('l_fox', (0, 0, 552, 640), (560, 560)), 'leader-tiger.png': ('l_king', (0, 0, 656, 650), (560, 560)),
  'gate/power.png': ('o_power', (0, 0, 96, 127), (120, 160)), 'gate/hp.png': ('o_hp', (0, 0, 107, 89), (120, 120)),  # 힘은 칼, 체력은 심장(팀 그림, tools/gate.py)
  'team/guide.png': ('q_guide', (0, 0, 482, 441), (520, 520)),  # 안내 양(배차 담당)
  'team/courier.png': ('q_ride', (0, 0, 482, 441), (520, 520)), 'team/scarecrow.png': ('l_scarecrow', (0, 0, 482, 441), (520, 520)),  # 퀵 양, 튜토리얼 상대 허수아비
  'fence.png': ('p_fence', (0, 0, 452, 304), (452, 304)), 'hedge.png': ('p_hedge', (0, 0, 1280, 304), (1280, 304)),  # tools/ui.py
}
# 팀원이 그린 양, 적의 동물, 새 리더(art-src/team, 배경 투명).
# 판 위의 하수인: 시트에서 한 마리가 한 덩어리다. 왼쪽 위부터 적은 이름의 가운데 좌표로 찾아 모두 같은 칸(MINI)에 꽉 차게, 발을 바닥에 맞춰 담는다
MINI = (264, 228)
TEAM_MINI = {
  'mini-1.png': dict(dazed=(240, 220), longleg=(630, 230), bomber=(1018, 240), yam=(1490, 210), ram=(1990, 210), lamb=(168, 620), giant=(857, 626), flipped=(1376, 616), longneck=(1933, 540)),
  'mini-2.png': dict(pot=(256, 190), potato=(733, 210), corn=(1177, 237), west=(1618, 218), ocean=(2077, 210), pacific=(242, 622), black=(666, 580), nanny=(1126, 625), sulky=(1624, 620)),
  'scarecrow.png': dict(scarecrow=(245, 225)),
  # 적의 동물. foe-0의 윗줄은 꼬마들
  'foe-0.png': dict(chick=(160, 163), ferret=(482, 156), kitten=(828, 154), hoglet=(1220, 140), piglet=(1563, 145), pup=(1956, 153), kit=(155, 507), crow=(610, 518), weasel=(1019, 541), hedgehog=(1476, 533), snake=(1921, 558)),
  'foe-1.png': dict(fox=(224, 193), toad=(666, 235), boar=(1100, 201), owl=(1626, 224), wolf=(287, 594), cat=(743, 608), bear=(1343, 554)),
}
# 원화: 모두 같은 칸(ART)으로 자른다. 숫자는 (가운데 x, 위 y, 자를 높이). 높이를 줄이면 얼굴이 커진다. 얼굴 크기가 서로 비슷하게 맞춰 두었다
ART = (456, 380)
TEAM_ART = {'dazed': (202, 0, 640), 'lamb': (291, -40, 690), 'bomber': (290, 0, 570), 'flipped': (346, 10, 690), 'ocean': (271, 0, 470), 'pacific': (306, 0, 570), 'sulky': (280, 0, 490), 'yam': (265, 0, 640), 'corn': (220, 0, 640), 'black': (239, 0, 490), 'west': (276, 0, 465), 'longleg': (276, 0, 500), 'potato': (317, 0, 545), 'ram': (339, 0, 570), 'nanny': (299, 0, 505), 'giant': (318, 0, 640), 'pot': (306, 0, 650), 'longneck': (338, 0, 567)}
# 리더: 양 원화와 같은 방법. 까마귀처럼 옆으로 넓은 그림도 얼굴이 작아지지 않는다
LEAD = (700, 560)
TEAM_LEAD = {'team/l_boy.png': ('l_boy', 376, 0, 640), 'leader-crow.png': ('l_crow', 441, 2, 700), 'team/leader-boar.png': ('l_boar', 340, 0, 600), 'team/leader-snake.png': ('l_snake', 343, 0, 660), 'team/leader-bear.png': ('l_bear', 302, 0, 660), 'team/leader-hyena.png': ('l_manager', 303, 0, 660)}
# 배경은 화면 크기로 줄여 src/art/backdrops.ts에 따로 넣는다
BACKDROPS = {'forest': 'bg-forest.png', 'snow': 'bg-snow.png', 'board-meadow': 'board-meadow.png', 'board-forest': 'board-forest.png', 'board-snow': 'board-snow.png'}
def key(im, blue=False):
    if blue == 'pink':
        from bg import key as pink; return pink(np.asarray(im.convert('RGB')))
    if blue:  # 파랑과 초록을 바꿔 뺀 다음 되돌린다
        r, g, b = im.convert('RGB').split(); c = key(Image.merge('RGB', (r, b, g))); return c[..., [0, 2, 1, 3]]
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
def foot(c):
    """밑이 자로 자른 듯 끊긴 소품에 손으로 그은 땅 선을 그어 준다"""
    o = Image.new('RGBA', (c.width + 24, c.height + 12)); o.paste(c, (12, 0)); xs = np.where(np.asarray(c)[-10:, :, 3].max(0) > 40)[0]; x0, x1 = xs.min() + 4, xs.max() + 20
    pts = [(x, c.height - 1 + 2.2 * np.sin((x - x0) / 17) + 1.4 * np.sin((x - x0) / 7.3)) for x in np.linspace(x0, x1, 60)]; d = ImageDraw.Draw(o)
    for x, y in pts: d.ellipse((x - 3.2, y - 3.2, x + 3.2, y + 3.2), fill=(28, 20, 24, 255))
    d.line(pts, fill=(28, 20, 24, 255), width=6); return o
out = {}
base = Image.open(os.path.join(SRC, 'parts.webp')).convert('RGBA'); rects = json.load(open(os.path.join(SRC, 'parts.json')))
for n in PARTS: x, y, w, h = rects[n]; out[n] = base.crop((x, y, x + w, y + h))
for f, (cols, rows, pre, box, names) in SHEETS.items():
    p = os.path.join(SRC, f)
    if not os.path.exists(p): print('없음', f); continue
    art = Image.open(p).convert('RGB')
    if f == 'title-logo.png': ImageDraw.Draw(art).ellipse((1122, 438, 1171, 475), fill=(58, 24, 36))  # 양 얼굴의 입은 뚫지 않는다
    for n, c in zip(names, cells(key(art, 'pink' if f == 'props.png' else f in BLUE), cols, rows)):
        if c is None: print('빈 칸', f, n); continue
        if n in ('tree1', 'tree2', 'rock0', 'rock1', 'sign'): c = foot(c)
        k = 1 if n == 'gift' else min(1, box[0] / c.width, box[1] / c.height); out[pre + n] = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS)
for n, f in (('p_grass', 'tuft-1'), ('p_flower', 'flower-0')): c = Image.open(os.path.join(SRC, 'board/meadow', f + '.webp')).convert('RGBA'); out[n] = c.crop(c.getbbox())
for f, (n, area, box) in SOLO.items():
    c = Image.open(os.path.join(SRC, f)).convert('RGBA').crop(area); c = c.crop(c.getbbox()); k = min(1, box[0] / c.width, box[1] / c.height); out[n] = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS)
def window(f, cx, top, h, cell):
    c = Image.open(os.path.join(SRC, f)).convert('RGBA'); w = h * cell[0] / cell[1]; return c.crop((round(cx - w / 2), top, round(cx + w / 2), top + h)).resize(cell, Image.LANCZOS)
for f, who in TEAM_MINI.items():
    a = np.asarray(Image.open(os.path.join(SRC, 'team', f)).convert('RGBA')); lab, _ = ndimage.label(a[..., 3] > 40, np.ones((3, 3))); boxes = ndimage.find_objects(lab)
    for n, (cx, cy) in who.items():
        i = min((i for i, s in enumerate(boxes, 1) if s[0].stop - s[0].start > 100), key=lambda i: abs((boxes[i - 1][1].start + boxes[i - 1][1].stop) / 2 - cx) + abs((boxes[i - 1][0].start + boxes[i - 1][0].stop) / 2 - cy))
        s = boxes[i - 1]; c = a[s].copy(); c[..., 3] = np.where(ndimage.binary_dilation(lab[s] == i, iterations=2), c[..., 3], 0); c = Image.fromarray(c, 'RGBA')
        if n == 'longneck':  # 그림 속 반투명 그림자는 뺀다. 게임이 그림자를 따로 깔고, 남겨 두면 테두리 색이 비친다
            al = np.asarray(c)[..., 3]; sh = ndimage.binary_dilation(ndimage.binary_opening((al > 25) & (al < 160), iterations=4), iterations=6) & (al < 160); b = np.asarray(c).copy(); b[..., 3] = np.where(sh, 0, al); c = Image.fromarray(b, 'RGBA')
        k = min(MINI[0] / c.width, MINI[1] / c.height); c = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS)
        out['c_' + n] = Image.new('RGBA', MINI); out['c_' + n].paste(c, ((MINI[0] - c.width) // 2, MINI[1] - c.height))
for n, w in TEAM_ART.items(): out['g_' + n] = window(f'team/g_{n}.png', *w, ART)
for f, (n, *w) in TEAM_LEAD.items(): out[n] = window(f, *w, LEAD)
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
    elif im.width / im.height > r: k = round(im.height * r); im = im.crop(((im.width - k) // 2, 0, (im.width + k) // 2, im.height))
    im = im.resize((1280, 720), Image.LANCZOS); t = io.BytesIO(); im.save(t, 'WEBP', quality=88, method=6); b[n] = 'data:image/webp;base64,' + base64.b64encode(t.getvalue()).decode(); print(n, len(t.getvalue()) // 1024, 'KB')
with open(os.path.join(ROOT, 'src/art/backdrops.ts'), 'w') as f:
    f.write('// tools/atlas.py가 만든 파일. 직접 고치지 않는다. 지역 배경과 전투판 1280×720.\nexport const BACKDROPS: Record<string, string> = ' + json.dumps(b) + ';\n')
