# 시트 한 장을 낱개 그림으로 나누는 공용 도구(campfire.py, ui.py). 칸을 넘는 그림이 있어 격자가 아니라 덩어리로 자른다.
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from bg import key
def load(path, blue=False):
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    if not blue: return Image.fromarray(key(a))
    m = a[..., 2] - np.maximum(a[..., 0], a[..., 1]); bg = m > 110; near = nd.binary_dilation(bg, iterations=3); al = np.where(bg, 0, np.where(near, np.clip(1 - (m - 8) / 150, 0, 1), 1)); a[..., 2] -= np.where(near, np.maximum(m, 0), 0)
    return Image.fromarray(np.dstack([a, al * 255]).clip(0, 255).astype(np.uint8))
def parts(im, cols, rows, gap=9):
    """칸 순서대로 자른 그림. 가까운 조각(gap px 안)은 한 덩어리로 보고, 덩어리는 가운데가 든 칸에 넣는다"""
    a = np.asarray(im); solid = a[..., 3] > 40; lab, n = nd.label(nd.binary_dilation(solid, iterations=gap)); lab = lab * solid; out = [None] * (cols * rows); own = {}
    for i, s in enumerate(nd.find_objects(lab), 1):
        if s is None or (lab[s] == i).sum() < 60: continue
        cy, cx = (s[0].start + s[0].stop) / 2, (s[1].start + s[1].stop) / 2; own.setdefault(min(rows - 1, int(cy * rows / im.height)) * cols + min(cols - 1, int(cx * cols / im.width)), []).append(i)
    for c, ids in own.items():
        m = nd.binary_dilation(np.isin(lab, ids), iterations=3); b = a.copy(); b[~m] = 0; ys, xs = np.nonzero(b[..., 3] > 8); out[c] = Image.fromarray(b[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
    return out
def pad(im, n=4):
    o = Image.new('RGBA', (im.width + n * 2, im.height + n * 2)); o.paste(im, (n, n)); return bleed(o)
def bleed(im):
    """투명한 자리에 가장 가까운 색을 깔아 늘리거나 줄여도 가장자리에 검은 테가 끼지 않게 한다"""
    a = np.asarray(im).copy(); i = nd.distance_transform_edt(a[..., 3] < 200, return_distances=False, return_indices=True); a[..., :3] = a[i[0], i[1], :3]; return Image.fromarray(a)
