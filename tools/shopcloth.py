# 퀵 보따리상의 보자기 후가공: python3 tools/shopcloth.py (numpy, pillow, scipy)
# 팀 그림(art-src/board/src/shop, 1920×1080 기준)의 위쪽 두 조각을 아래로 뒤집어 한 장으로 잇고, 얼룩을 완성본 자리에 얹은 뒤
# 전투판(tools/meadow.py)과 같은 외곽선, 두 단계 명암, 윗면 빛, 그림자를 입힌다. 바람과 천 주름은 셰이더가 그린다.
import os, shutil
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = os.path.join(ROOT, 'art-src/board/src/shop'); OUT = os.path.join(ROOT, 'art-src/board/meadow'); PNG = os.path.join(ROOT, 'unity/meadow/Textures')
INK = np.array([30, 20, 32.]); SHADE = np.array([24, 18, 44.]); PAD = 30; blur = nd.gaussian_filter
def mix(a, b, t): t = np.asarray(t)[..., None]; return a * (1 - t) + b * t
def step(d, at, soft=1.4): return np.clip((d - at) / soft + .5, 0, 1)
def save(n, rgb, al):
    a = np.dstack([rgb, al * 255]).clip(0, 255); a[al <= 0, :3] = SHADE; im = Image.fromarray(a.round().astype(np.uint8), 'RGBA')
    im.save(os.path.join(OUT, n + '.webp'), 'WEBP', quality=90, method=6, exact=True); im.save(os.path.join(PNG, n + '.png'), optimize=True); print(n, im.size)

left, right = (Image.open(os.path.join(SRC, f'cloth-{s}.png')).convert('RGBA') for s in ('left', 'right')); T = Image.Transpose
c = Image.new('RGBA', (1920, 1080)); c.paste(left, (0, 0)); c.paste(right, (960, 0)); c.paste(left.transpose(T.FLIP_TOP_BOTTOM), (0, 540)); c.paste(left.transpose(T.ROTATE_180), (960, 540))
c = np.pad(np.asarray(c).astype(float), ((PAD, PAD), (PAD, PAD), (0, 0))); full = np.pad(np.asarray(Image.open(os.path.join(SRC, 'full.png')).convert('RGB')).astype(float), ((PAD, PAD), (PAD, PAD), (0, 0)))
rgb = c[..., :3]; al = np.clip((c[..., 3] / 255 - .12) / .88, 0, 1)                      # 원본 둘레의 옅은 얼룩은 지운다
lab, n = nd.label(al > .3); al = al * nd.binary_dilation(lab == 1 + np.argmax(nd.sum(al > .3, lab, range(1, n + 1))), iterations=3)
inside = nd.binary_erosion(al > .95, iterations=8); spot = blur((inside & (np.abs(full - rgb).max(-1) > 6)).astype(float), .6)
lum = rgb.mean(-1); line = np.clip((120 - lum) / 70, 0, 1); d = nd.distance_transform_edt(al > .5)
yy, xx = np.mgrid[:al.shape[0], :al.shape[1]]; wob = 9 * np.sin(xx / 41 + np.sin(yy / 57) * 2) + 7 * np.sin(yy / 33 + xx / 83)
tan = rgb * [1.0, .965, .90]                                                          # 밤 풀밭에서 뜨지 않게 살짝 따뜻하게
tan = mix(tan, tan * [.93, .90, .88], 1 - step(blur(d, 4) + wob, 62)); tan = mix(tan, tan * [.90, .86, .86], 1 - step(blur(d, 3) + wob * .6, 26))
rim = np.clip(al - nd.shift(al, (10, 4), order=1), 0, 1); tan = mix(tan, np.minimum(tan * 1.22 + 8, 255), blur(rim, 1) * .7)
tan = mix(tan, tan * [.83, .78, .80], spot)
soft = blur(nd.shift(nd.binary_dilation(line > .6, iterations=1).astype(float), (6, 3), order=1), 2.2); tan = mix(tan, tan * [.72, .66, .72], soft * .55)   # 선 아래로 지는 짧은 그늘
ink = np.clip(nd.grey_dilation(line, size=(3, 3)) * .55 + line, 0, 1); out = mix(tan, INK, ink)
fat = np.clip(3.4 - nd.distance_transform_edt(al < .5), 0, 1); out = mix(np.broadcast_to(INK, out.shape), out, al)
save('cloth', out, fat)
hard = blur(nd.shift(fat, (13, 6), order=1), 1.4) * .6; wide = blur(nd.shift(fat, (20, 9), order=1), 14) * .5; save('cloth-shadow', np.broadcast_to(SHADE, out.shape), 1 - (1 - hard) * (1 - wide))
shutil.copy(os.path.join(ROOT, 'art-src/board/layout.json'), os.path.join(ROOT, 'unity/meadow/layout.json'))

# ── 물건을 묶는 덧천 ── 보자기에 덧댄 옅은 천. 가장자리는 손으로 자른 듯 삐뚤고 안쪽에 바느질 선이 지난다. 이름: (폭, 높이) 무대 px
for name, (w, h) in {'patch-sheep': (658, 280), 'patch-goods': (338, 216)}.items():
    k = 2; W, H = w * k, h * k; yy, xx = np.mgrid[:H, :W].astype(float); rng = np.random.default_rng(len(name) + w)
    wob = lambda t, p: 3.2 * np.sin(t / 47 + p) + 2.2 * np.sin(t / 19 + p * 2.3) + 1.2 * np.sin(t / 8.3 + p)
    m, r = 14, 34; l, rr, t, b = m + wob(yy, 1), W - m + wob(yy, 4), m + wob(xx, 2), H - m + wob(xx, 6); qx = np.maximum(np.maximum(l + r - xx, xx - rr + r), 0); qy = np.maximum(np.maximum(t + r - yy, yy - b + r), 0)
    ins = np.minimum(np.minimum(xx - l, rr - xx), np.minimum(yy - t, b - yy)); dist = np.where((qx > 0) & (qy > 0), r - np.hypot(qx, qy), ins)   # 안쪽이 양수인 거리
    fill = np.clip(dist + .5, 0, 1); edge = np.clip(1.6 - np.abs(dist - 1.5), 0, 1); ang = np.where(np.minimum(xx - l, rr - xx) < np.minimum(yy - t, b - yy), yy, xx)
    stitch = np.clip(1.9 - np.abs(dist - 17), 0, 1) * (np.mod(ang, 34) < 20)
    a = fill * .15; col = np.broadcast_to([92, 56, 38.], (H, W, 3)); a = np.maximum(a, edge * .42); a = np.maximum(a, stitch * .34); save(name, col, a)
