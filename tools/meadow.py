# 초원 전투판 그림 후가공: python3 tools/meadow.py (numpy, pillow, scipy)
# 원본(art-src/board/src, 1920×1080 기준)에 두꺼운 외곽선, 단색 두 단계 명암, 윗면 빛, 그림자를 입혀 art-src/board/meadow에 담는다.
# 바람과 구름 그림자는 여기서 굽지 않는다. 화면(src/view/meadow.ts)과 유니티(unity/meadow)의 셰이더가 그린다.
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = os.path.join(ROOT, 'art-src/board/src'); OUT = os.path.join(ROOT, 'art-src/board/meadow')
INK = np.array([30, 20, 32.]); SHADE = np.array([24, 18, 44.])  # 게임의 외곽선 색, 그림자 색
def load(n): return np.asarray(Image.open(os.path.join(SRC, n)).convert('RGBA')).astype(float)
def save(n, rgb, al):
    a = np.dstack([rgb, al * 255]).clip(0, 255); a[al <= 0, :3] = SHADE
    im = Image.fromarray(a.round().astype(np.uint8), 'RGBA'); im.save(os.path.join(OUT, n + '.webp'), 'WEBP', quality=90, method=6, exact=True); im.save(os.path.join(PNG, n + '.png'), optimize=True); print(n, im.size)
PNG = os.path.join(ROOT, 'unity/meadow/Textures'); os.makedirs(PNG, exist_ok=True); os.makedirs(OUT, exist_ok=True)
blur = nd.gaussian_filter
def mix(a, b, t): t = np.asarray(t)[..., None]; return a * (1 - t) + b * t
def step(d, at, soft=1.2): return np.clip((d - at) / soft + .5, 0, 1)
def outline(al, w, soft=1.0):
    """바깥으로 w만큼 두꺼워진 알파"""
    return np.clip(w + .5 - nd.distance_transform_edt(al < .5), 0, 1) if w else al
def shadow(al, dx, dy, spread, dark=.62):
    """짧고 또렷한 그림자 하나와 넓게 번진 그림자 하나"""
    hard = blur(nd.shift(al, (dy, dx), order=1, mode='nearest'), 1.2) * dark; wide = blur(nd.shift(al, (dy * 1.6, dx * 1.6), order=1, mode='nearest'), spread) * .5
    return 1 - (1 - hard) * (1 - wide)

# ── 덤불 프레임 ──
for side, flip in (('left', False), ('right', True)):
    a = load(f'frame-{side}.png'); a = a[:, ::-1] if flip else a
    a = np.pad(a, ((0, 0), (0, 40), (0, 0)))  # 바람에 밀리고 그림자가 번질 자리
    al = a[..., 3] / 255; lab, n = nd.label(al > .15, np.ones((3, 3))); size = nd.sum(al > .15, lab, range(n + 1))
    al = al * np.isin(lab, np.where(size > 400)[0])  # 떨어진 점은 뺀다
    rgb = a[..., :3]; lum = rgb.mean(-1); sat = rgb.max(-1) - rgb.min(-1)
    line = np.clip((62 - lum) / 26, 0, 1) * al; flower = nd.binary_opening((sat > 45) & (al > .9)); flower = nd.binary_dilation(flower, iterations=2) & (lum > 62)
    vine = nd.binary_opening((lum > 105) & (sat < 30) & (al > .9), iterations=2); vine = nd.binary_dilation(vine, iterations=2) & (lum > 80)
    # 덤불 덩어리: 덩굴손처럼 가는 것은 빼고 잰다
    body = nd.binary_opening(np.pad(al > .5, ((60, 60), (60, 0)), mode='edge'), iterations=5, border_value=0); body[:6] = body[6]; body[-6:] = body[-7]; body[:, :6] = body[:, 6:7]; depth = nd.distance_transform_edt(body)
    yy, xx = np.mgrid[:body.shape[0], :body.shape[1]]; wob = 7 * np.sin(xx / 23 + np.sin(yy / 31) * 2) + 6 * np.sin(yy / 19 + xx / 47)  # 손으로 칠한 듯 울퉁불퉁한 경계
    depth = blur(depth, 5) + wob; depth = depth[60:-60, 60:]
    up = np.clip(nd.shift(al, (9, 5), order=1, mode='nearest'), 0, 1)  # 오른쪽 위에서 오는 빛이 닿는 가장자리
    rim = np.clip(al - up, 0, 1) * (al > .9)
    leaf = rgb * [.94, 1.18, .98] + [4, 9, 4]                      # 회색 덤불을 조금 푸르게
    leaf = mix(leaf, leaf * [.88, .91, .97], step(depth, 34))        # 안쪽 한 단계
    leaf = mix(leaf, leaf * [.84, .87, .98], step(depth, 78))        # 더 안쪽 한 단계
    leaf = mix(leaf, leaf * [1.32, 1.34, 1.12] + [6, 8, 0], blur(rim, .8) * .85)
    stem = rgb * [.98, 1.10, .88]; stem = mix(stem, stem * [.76, .80, .86], np.clip(al - 0, 0, 1) * blur(nd.shift(line, (-6, -5), order=1), 1.5).clip(0, .9))
    bloom = (rgb - 110) * 1.25 + [138, 122, 118]
    out = np.where(flower[..., None], bloom, np.where(vine[..., None], stem, leaf)); out = mix(out, INK, line)
    fat = outline(al, 1.6); out = mix(np.broadcast_to(INK, out.shape), out, al)
    # 덩굴과 꽃이 덤불에 얹힌 그림자
    top = blur(nd.shift(((vine | flower)).astype(float), (9, 3), order=1), 1.4) * ~(vine | flower) * (al > .9) * (1 - line); out = mix(out, out * [.62, .62, .74], top * .9)
    sh = shadow(al, 7, 12, 16)
    if flip: out, fat = out[:, ::-1], fat[:, ::-1]; sh = shadow(al[:, ::-1], -7 + 0, 12, 16)
    save(f'frame-{side}', out, fat); save(f'frame-{side}-shadow', np.broadcast_to(SHADE, out.shape), sh)

# ── 풀 덩이 ── 원본은 작아서 네 배로 키워 다시 딴다. 아래쪽은 땅으로 스며든다
for i in range(3):
    im = Image.open(os.path.join(SRC, f'tuft-{i}.png')).convert('RGBA'); k = 3; a = np.asarray(im.resize((im.width * k, im.height * k), Image.BICUBIC)).astype(float); a = np.pad(a, ((24, 24), (36, 36), (0, 0)))
    al = a[..., 3] / 255; lum = a[..., :3].mean(-1); h, w = al.shape; line = blur(np.clip((48 - lum) / 22, 0, 1) * al, .8); line = np.clip((line - .35) * 3, 0, 1); fill = nd.binary_fill_holes(al > .5).astype(float)
    y = np.linspace(0, 1, h)[:, None] * np.ones((1, w)); base = nd.binary_opening(fill > .5, iterations=2); ys = np.where(base.any(1))[0]; t = np.clip((np.arange(h) - ys[0]) / (ys[-1] - ys[0]), 0, 1)[:, None] * np.ones((1, w))
    rgb = mix(np.broadcast_to([128, 160, 104.], a[..., :3].shape), np.broadcast_to([86, 118, 78.], a[..., :3].shape), step(t + .06 * np.sin(np.arange(w) / 9), .42, .05))
    rim = np.clip(fill - nd.shift(fill, (13, 5), order=1), 0, 1); rgb = mix(rgb, np.broadcast_to([164, 190, 122.], rgb.shape), blur(rim, 1) * .8)
    rgb = mix(rgb, INK, line); alp = np.maximum(blur(fill, .8) * np.clip((1 - t) / .3, 0, 1), line * np.clip((1.12 - t) / .25, 0, 1))
    save(f'tuft-{i}', rgb, alp); foot = np.zeros((h, w)); cx = w / 2; yy, xx = np.mgrid[:h, :w]; r = ((xx - cx - 5) / (w * .40)) ** 2 + ((yy - ys[-1] + 3) / 11.) ** 2
    save(f'tuft-{i}-shadow', np.broadcast_to(SHADE, rgb.shape), blur((r < 1).astype(float), 5) * .5)

# 자리와 바람, 톤 값은 layout.json 한 곳에 두고 유니티 쪽에 사본을 둔다
import shutil; shutil.copy(os.path.join(ROOT, 'art-src/board/layout.json'), os.path.join(ROOT, 'unity/meadow/layout.json'))

# ── 꽃 ── 프레임의 꽃을 떼어 잔디에도 몇 송이 놓는다
for i, (x, y) in enumerate(((29, 918), (295, 1045))):
    a = load('frame-left.png')[y - 26:y + 26, x - 26:x + 26]; k = 3; im = Image.fromarray(a.astype(np.uint8), 'RGBA').resize((156, 156), Image.BICUBIC); a = np.asarray(im).astype(float)[..., :3]; sat = a.max(-1) - a.min(-1); lum = a.mean(-1)
    core = nd.binary_fill_holes(nd.binary_opening(sat > 45, iterations=2)); al = blur(nd.binary_dilation(core, iterations=9).astype(float), 1); line = np.clip((70 - lum) / 30, 0, 1); line = np.maximum(line, 1 - blur(core.astype(float), 1))
    rgb = mix((a - 110) * 1.25 + [138, 122, 118], INK, line); save(f'flower-{i}', rgb, al); save(f'flower-{i}-shadow', np.broadcast_to(SHADE, rgb.shape), blur(nd.shift(al, (14, 5)), 2) * .5)

# ── 가운데 바느질 선 ── 시안의 점선. 조금씩 삐뚤고 아래에 그림자가 진다
W, H, k = 1260, 40, 3; rng = np.random.default_rng(7); im = Image.new('L', (W * k, H * k)); d = ImageDraw.Draw(im); x = 8
while x < W - 34:
    n = 30 + rng.integers(-3, 4); y0, y1 = 17 + rng.uniform(-1.4, 1.4, 2); r = 3.4 + rng.uniform(-.4, .5)
    d.line([(x * k, y0 * k), ((x + n) * k, y1 * k)], fill=255, width=round(2 * r * k)); [d.ellipse([(px - r) * k, (py - r) * k, (px + r) * k, (py + r) * k], fill=255) for px, py in ((x, y0), (x + n, y1))]; x += n + 15
al = np.asarray(im.resize((W, H), Image.LANCZOS)) / 255.; edge = np.clip(outline(al, 2.2), 0, 1); drop = nd.shift(edge, (4, 0), order=1); rgb = mix(np.broadcast_to([58, 62, 54.], al.shape + (3,)), np.broadcast_to([246, 236, 208.], al.shape + (3,)), al)
save('stitch', rgb, np.maximum(al, np.maximum(edge * .75, drop * .5)))

# 바닥은 이어 붙이는 타일. 네 변의 이음매를 반 칸 옮긴 같은 그림으로, 들쭉날쭉한 경계로 덮는다
a = np.asarray(Image.open(os.path.join(SRC, 'ground.png')).convert('RGB')).astype(float); h, w = a.shape[:2]; yy, xx = np.mgrid[:h, :w]
for ax, n, c in ((0, h, yy), (1, w, xx)):
    e = np.minimum(c, n - 1 - c) + blur(rng.uniform(-1, 1, (h, w)), 2, mode='wrap') * 45; a = mix(a, np.roll(a, n // 2, ax), np.clip((14 - e) / 3, 0, 1))
g = Image.fromarray(a.round().astype(np.uint8)); g.save(os.path.join(OUT, 'ground.webp'), 'WEBP', quality=92, method=6); g.save(os.path.join(PNG, 'ground.png'))
