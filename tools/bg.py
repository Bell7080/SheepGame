# 낙서 배경 레이어 만들기: python3 tools/bg.py (numpy, pillow, scipy)
# art-src/bg/src의 원본(1536×1024, 빈 곳은 자홍 #ff00ff)을 16:9로 자르고 자홍을 뺀 뒤 art-src/bg/<장면>/<레이어>.png로 담는다.
# 팀 그림이 오면 이 도구를 거치지 않고 art-src/bg/<장면>/의 PNG를 같은 이름으로 바로 바꾸면 된다. 바꾼 레이어는 아래 목록에서 지운다.
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); BG = os.path.join(ROOT, 'art-src/bg'); LAWN = os.path.join(ROOT, 'art-src/board/meadow')
SIZE = (1920, 1080)
# (장면, 레이어): (원본, 위에서 자를 자리, 자홍을 빼는지)
CUT = {('night', 'back'): ('field-back', 80, 0), ('night', 'ground'): ('field-ground', 80, 1), ('dawn', 'back'): ('dawn-back', 80, 0), ('dawn', 'ground'): ('field-ground', 80, 1),
       ('title', 'back'): ('title-back', 80, 0), ('title', 'ground'): ('title-ground', 160, 1), ('shop', 'cloth'): ('shop-mat', 80, 1)}
def key(a):
    """자홍 바탕을 빼고 가장자리에 밴 자홍도 덜어 낸다"""
    a = a.astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]; m = np.minimum(r, b) - g; bg = m > 110; near = nd.binary_dilation(bg, iterations=3)
    al = np.where(bg, 0, np.where(near, np.clip(1 - (m - 8) / 150, 0, 1), 1)); spill = np.where(near, np.maximum(m, 0), 0); a[..., 0] -= spill; a[..., 2] -= spill
    return np.dstack([a, al * 255]).clip(0, 255).astype(np.uint8)
def put(im, scene, layer):
    os.makedirs(os.path.join(BG, scene), exist_ok=True); im.save(os.path.join(BG, scene, layer + '.png'), optimize=True); print(scene, layer, im.size, os.path.getsize(os.path.join(BG, scene, layer + '.png')) // 1024, 'KB')
if __name__ == '__main__':
    for (scene, layer), (src, top, cut) in CUT.items():
        im = Image.open(os.path.join(BG, 'src', src + '.png')).convert('RGB'); h = round(im.width * 9 / 16); y = min(top * im.width // 1536, im.height - h)
        if cut: im = Image.fromarray(key(np.asarray(im)), 'RGBA')
        put(im.crop((0, y, im.width, y + h)).resize(SIZE, Image.LANCZOS), scene, layer)
    # 앞쪽 덤불은 전투판의 팀 그림을 그대로 쓴다
    front = Image.new('RGBA', SIZE)
    for side in ('left', 'right'):
        for n in (f'frame-{side}-shadow', f'frame-{side}'): p = Image.open(os.path.join(LAWN, n + '.webp')).convert('RGBA'); front.alpha_composite(p, (0 if side == 'left' else SIZE[0] - p.width, 0))
    for scene in ('night', 'dawn', 'title'): put(front, scene, 'front')
    tile = Image.open(os.path.join(LAWN, 'ground.webp')).convert('RGB'); lawn = Image.new('RGBA', SIZE)
    for x in range(0, SIZE[0], 480):
        for y in range(0, SIZE[1], 270): lawn.paste(tile, (x, y))
    lawn.alpha_composite(front); put(lawn.convert('RGB'), 'shop', 'back')
