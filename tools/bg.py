# 낙서 배경 레이어 만들기: python3 tools/bg.py (numpy, pillow, scipy)
# art-src/bg/src의 원본(1536×1024, 빈 곳은 자홍 #ff00ff)을 16:9로 자르고 자홍을 뺀 뒤 art-src/bg/<장면>/<레이어>.png로 담는다.
# 팀 그림이 오면 이 도구를 거치지 않고 art-src/bg/<장면>/의 PNG를 같은 이름으로 바로 바꾸면 된다. 바꾼 레이어는 아래 목록에서 지운다.
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); BG = os.path.join(ROOT, 'art-src/bg'); LAWN = os.path.join(ROOT, 'art-src/board/meadow')
SIZE = (1920, 1080)
# (장면, 레이어): (원본, 위에서 자를 자리, 자홍을 빼는지). 들판의 풀 선은 배차 담당 양의 울타리 발치(720 기준 y 231)에 맞춘다
CUT = {('night', 'back'): ('field-back', 80, 0), ('night', 'ground'): ('field-ground', 150, 1), ('dawn', 'back'): ('dawn-back', 80, 0), ('dawn', 'ground'): ('field-ground', 150, 1),
       ('title', 'back'): ('title-back', 100, 0), ('title', 'ground'): ('title-ground', 100, 1)}
# 달은 따로 떼어 글자와 단추를 피한 자리에 놓는다: 원본의 네모, 놓을 가운데(1280×720), 크기
MOON = {'night': ((822, 16, 1076, 270), (400, 122), 108), 'title': ((1370, 95, 1500, 235), (1090, 74), 78)}
def lift(im, box):
    """하늘에서 달을 떼어 내고 그 자리를 하늘색으로 메운다"""
    a = np.asarray(im).astype(float).copy(); x0, y0, x1, y1 = box; part = a[y0:y1, x0:x1]; sky = np.median(np.concatenate([part[0], part[-1], part[:, 0], part[:, -1]]), 0)
    m = nd.binary_fill_holes(np.abs(part - sky).sum(-1) > 60); lab, n = nd.label(m); m = lab == 1 + np.argmax(nd.sum(m, lab, range(1, n + 1)))
    cut = np.dstack([part, nd.gaussian_filter(m.astype(float), .7) * 255]); wide = nd.gaussian_filter(nd.binary_dilation(m, iterations=6).astype(float), 1.5)[..., None]; part[:] = part * (1 - wide) + sky * wide
    return Image.fromarray(a.round().astype(np.uint8)), Image.fromarray(cut.round().astype(np.uint8), 'RGBA')
def stars(im):
    """밤하늘의 검은 별을 크림색으로 바꾼다"""
    a = np.asarray(im).copy(); lab, n = nd.label(a[:300].max(-1) < 62, np.ones((3, 3)))
    for i, s in enumerate(nd.find_objects(lab), 1):
        h, w = s[0].stop - s[0].start, s[1].stop - s[1].start
        if not (14 < h < 50 and 14 < w < 50 and abs(h - w) < 12): continue
        ring = a[:300][nd.binary_dilation(lab == i, iterations=8) & ~nd.binary_dilation(lab == i, iterations=5)]; sky = np.median(ring, 0)
        if sky[0] > 130: continue  # 구름 속 곡선은 그대로 둔다
        cut = s[0].start < 100; a[:300][nd.binary_dilation(lab == i, iterations=5 if cut else 2)] = sky if cut else (246, 230, 190)  # 화면 위로 잘리는 별은 지운다
    return Image.fromarray(a)
def key(a):
    """자홍 바탕을 빼고 가장자리에 밴 자홍도 덜어 낸다"""
    a = a.astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]; m = np.minimum(r, b) - g; bg = m > 110; near = nd.binary_dilation(bg, iterations=3)
    al = np.where(bg, 0, np.where(near, np.clip(1 - (m - 8) / 150, 0, 1), 1)); spill = np.where(near, np.maximum(m, 0), 0); a[..., 0] -= spill; a[..., 2] -= spill
    return np.dstack([a, al * 255]).clip(0, 255).astype(np.uint8)
def put(im, scene, layer):
    os.makedirs(os.path.join(BG, scene), exist_ok=True); im.save(os.path.join(BG, scene, layer + '.png'), optimize=True); print(scene, layer, im.size, os.path.getsize(os.path.join(BG, scene, layer + '.png')) // 1024, 'KB')
if __name__ == '__main__':
    for (scene, layer), (src, top, cut) in CUT.items():
        im = Image.open(os.path.join(BG, 'src', src + '.png')).convert('RGB'); h = round(im.width * 9 / 16); y = min(top, im.height - h)
        if layer == 'back' and scene in MOON:
            box, (cx, cy), d = MOON[scene]; im, moon = lift(im, box); k = d * 1.5 / max(moon.size); moon = moon.resize((round(moon.width * k), round(moon.height * k)), Image.LANCZOS)
            sky = Image.new('RGBA', SIZE); sky.paste(moon, (round(cx * 1.5 - moon.width / 2), round(cy * 1.5 - moon.height / 2))); put(sky, scene, 'moon')
        if (scene, layer) == ('night', 'back'): im = stars(im)
        a = np.asarray(im); a = key(a) if cut else a
        if (scene, layer) == ('dawn', 'ground'): a = a.astype(float); a[..., :3] = a[..., :3] * [1.34, 1.24, 1.3]; a = a.clip(0, 255).astype(np.uint8)
        put(Image.fromarray(a).crop((0, y, im.width, y + h)).resize(SIZE, Image.LANCZOS), scene, layer)
    # 보자기는 네 매듭이 다 보이게 자르지 않고 눌러 담고, 짧은 그림자를 깐다
    mat = Image.fromarray(key(np.asarray(Image.open(os.path.join(BG, 'src/shop-mat.png')).convert('RGB')))).resize(SIZE, Image.LANCZOS); sh = np.zeros((SIZE[1], SIZE[0], 4)); sh[..., :3] = (24, 18, 44)
    sh[..., 3] = nd.gaussian_filter(nd.shift(np.asarray(mat)[..., 3].astype(float), (14, 6), order=0), 2) * .6; under = Image.fromarray(sh.clip(0, 255).astype(np.uint8)); under.alpha_composite(mat); put(under, 'shop', 'cloth')
    # 앞쪽 덤불은 전투판의 팀 그림을 그대로 쓴다
    front = Image.new('RGBA', SIZE)
    for side in ('left', 'right'):
        for n in (f'frame-{side}-shadow', f'frame-{side}'): p = Image.open(os.path.join(LAWN, n + '.webp')).convert('RGBA'); front.alpha_composite(p, (0 if side == 'left' else SIZE[0] - p.width, 0))
    for scene in ('night', 'dawn', 'title'): put(front, scene, 'front')
    tile = Image.open(os.path.join(LAWN, 'ground.webp')).convert('RGB'); lawn = Image.new('RGBA', SIZE)
    for x in range(0, SIZE[0], 480):
        for y in range(0, SIZE[1], 270): lawn.paste(tile, (x, y))
    lawn.alpha_composite(front); put(lawn.convert('RGB'), 'shop', 'back')
