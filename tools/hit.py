# 피격 이펙트 그림 묶기: python3 tools/hit.py (numpy, pillow, scipy)
# art-src/fx/hit-sheet.png(4×2 프레임, 투명)를 단색으로 다시 또렷하게 세워 art-src/rig/hit.webp로 묶는다. 480px 칸 4×3: 프레임 0~7, 그 아래 조각(별, 구름, 방울).
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); CELL, K, UP = 480, 1.5, 6
MID = [(159, 206), (453, 203), (764, 201), (1108, 201), (164, 530), (478, 536), (779, 541), (1124, 544)]  # 프레임마다 터지는 한가운데(시트 px)
BITS = [(5, (485, 450, 540, 507)), (5, (388, 432, 466, 518)), (4, (260, 487, 303, 524))]
INK = np.array([[13, 11, 18], [255, 255, 255], [255, 210, 62], [255, 138, 60]], float)
im = np.asarray(Image.open(f'{ROOT}/art-src/fx/hit-sheet.png').convert('RGBA')).astype(float); im[..., :3] *= im[..., 3:] / 255
solid = im[..., 3] > 60; lab, n = nd.label(nd.binary_dilation(solid, iterations=2)); at = nd.center_of_mass(solid, lab, range(1, n + 1)); size = nd.sum(solid, lab, range(1, n + 1))
own = [min(range(8), key=lambda i: np.hypot(MID[i][0] - x, MID[i][1] - y)) if s > 20 else -1 for (y, x), s in zip(at, size)]
def redraw(a, k):
    """크게 늘려 매끈하게 다듬고 가장 가까운 단색으로 칠한 뒤 줄인다"""
    pil = Image.fromarray(a.clip(0, 255).astype(np.uint8)); w, h = round(a.shape[1] * UP), round(a.shape[0] * UP); b = nd.gaussian_filter(np.asarray(pil.resize((w, h), Image.BICUBIC)).astype(float), (UP * .45, UP * .45, 0))
    # 진하기와 색을 따로 본다. 섞인 자리(노랑과 검정 사이)가 다른 색으로 튀지 않는다
    al = b[..., 3] > 127; rgb = b[..., :3] / np.maximum(b[..., 3:], 1) * 255; top = rgb.max(-1, keepdims=True); hue = rgb / np.maximum(top, 1) * 255
    flat = INK[1:][((hue[..., None, :] - INK[1:]) ** 2).sum(-1).argmin(-1)]; flat[top[..., 0] < 128] = INK[0]
    o = np.dstack([flat * al[..., None], al * 255.]); z = (round(a.shape[1] * k), round(a.shape[0] * k)); o = np.dstack([np.asarray(Image.fromarray(o[..., c].astype(np.float32)).resize(z, Image.BOX)) for c in range(4)])
    o[..., :3] /= np.maximum(o[..., 3:], 1) / 255; return Image.fromarray(o.clip(0, 255).round().astype(np.uint8))
sheet = Image.new('RGBA', (CELL * 4, CELL * 3)); half = int(CELL / 2 / K)
big = np.pad(im, ((half, half), (half, half), (0, 0))); labs = np.pad(lab, half)
for i, (x, y) in enumerate(MID):
    a = big[y:y + 2 * half, x:x + 2 * half].copy(); a[~np.isin(labs[y:y + 2 * half, x:x + 2 * half], [j + 1 for j, o in enumerate(own) if o == i])] = 0; sheet.paste(redraw(a, K), (i % 4 * CELL, i // 4 * CELL))
for i, (_, (x0, y0, x1, y1)) in enumerate(BITS):
    p = redraw(im[y0:y1, x0:x1], 2.4); sheet.paste(p, (i * CELL + (CELL - p.width) // 2, 2 * CELL + (CELL - p.height) // 2))
sheet.save(f'{ROOT}/art-src/rig/hit.webp', lossless=True, method=6); print(sheet.size, os.path.getsize(f'{ROOT}/art-src/rig/hit.webp') // 1024, 'KB')
bg = Image.new('RGBA', sheet.size, (110, 160, 90, 255)); bg.alpha_composite(sheet); bg.save('/tmp/hit/check.png')
