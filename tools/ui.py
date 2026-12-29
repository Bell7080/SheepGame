# UI 그림 나누기: python3 tools/ui.py (numpy, pillow, scipy)
# art-src/ui/src의 시트를 낱개로 잘라 art-src/ui/parts/에 담는다. 늘려 쓰는 틀은 아래 FRAMES의 네 값(왼, 위, 오른, 아래, 낱개 그림의 px)만큼 모서리를 지킨다.
# 같은 그림과 테두리 값(ui.json)을 유니티 폴더(unity/ui)에도 복사한다. 웹에서 어느 칸에 어느 틀을 쓰는지는 art-src/ui/skin.json([고를 자리, 틀, 배율, 밖으로 넘치는 px])이고, 이 도구가 src/styles/70-skin.css로 써 준다.
import json, os, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from sheet import load, parts, pad
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(ROOT, 'art-src/ui'); U = os.path.join(ROOT, 'unity/ui')
SHEETS = {'buttons': (3, 3, 'btn-gold btn-cream round btn-turn btn-turn-off btn-wool tray chip chip-dark'),
          'panels': (3, 2, 'window card-window note board notebook settings'),
          'bubbles': (2, 4, 'bubble bubble-wool talk name-tag row banner toast tails'),
          'card': (4, 3, 'name-0 name-1 name-2 tier-0 tier-1 tier-2 burst slot wall wool gear sound'),
          'play': (4, 3, 'die-0 die-1 die-2 die-plain push-open push-shut push-grin push-stand rail sweet runner rail-fill'),
          'props': (4, 3, 'bento fence flower-0 flower-1 aura-0 aura-1 aura-2 arrow star heart fire underline'),
          'bits': (4, 3, 'dot-light dot-dark tag tri pic-0 pic-1 pic-2 pic-3 ring-box ring-round shadow scrap')}
FRAMES = json.load(open(f'{D}/frames.json')) if os.path.exists(f'{D}/frames.json') else {}
def skin():
    css = ['/* tools/ui.py가 art-src/ui/skin.json과 frames.json으로 만든다. 직접 고치지 않는다 */']
    for at, name, k, out in json.load(open(f'{D}/skin.json')):
        l, t, r, b = FRAMES[name]; w = ' '.join(f'{round(v * k)}px' for v in (t, r, b, l))
        css.append(f'{at}{{border-image:url(ui/{name}.png) {t} {r} {b} {l} fill/{w}/{out}px stretch;background:none!important;box-shadow:none!important;border-radius:0}}')
    open(os.path.join(ROOT, 'src/styles/70-skin.css'), 'w').write('\n'.join(css) + '\n')
def arch(src, name, more, ends=(0, 1)):
    """곧은 띠를 게이지 모양으로 휜다. 자리는 src/art/gauge.ts와 같다(480×300, 가운데 240·300, 반지름 214, 한쪽 62도, 두께는 끝으로 갈수록 굵다)"""
    a = np.asarray(src).astype(float); h, w = a.shape[:2]; S = 2; yy, xx = np.mgrid[0:300 * S, 0:480 * S] / S; dx, dy = xx - 240, 300 - yy; rad = np.hypot(dx, dy); ang = np.degrees(np.arctan2(dx, dy)); k = (ang / 62 + 1) / 2
    half = 8 + 7 * np.clip(k, 0, 1) + more; v = (rad - 214) / half; along = np.radians(62) * 214 * 2 * k; total = np.radians(124) * 214; cap = 8 + more; q = h / 2 / half  # 그림 px / 화면 px
    left, right = (along + cap) * q, w - (total + 15 + more - along) * q; mid = h * .6 + np.clip(k, 0, 1) * (w - h * 1.2); u = np.where(along < total * .1, np.minimum(left, mid), np.where(along > total * .9, np.maximum(right, mid), mid))
    y = (1 - v) / 2 * (h - 1); ok = (np.abs(v) <= 1) & (u >= 0) & (u <= w - 1); pre = a.copy(); pre[..., :3] *= pre[..., 3:] / 255
    out = np.dstack([nd.map_coordinates(pre[..., c], [y.clip(0, h - 1), u.clip(0, w - 1)], order=1) for c in range(4)]) * ok[..., None]; al = np.maximum(out[..., 3:], 1); out[..., :3] = out[..., :3] / al * 255
    return Image.fromarray(out.clip(0, 255).astype(np.uint8))
def fences(im):
    """말뚝 셋짜리 토막에서 가운데 칸을 되풀이해 이어지는 조각(fence.png)과 안내 양 앞 한 폭(hedge.png)을 만든다"""
    k = 304 / im.height; im = im.resize((round(im.width * k), 304), Image.LANCZOS); w = im.width; a, b = round(w * .357), round(w * .632); mid = im.crop((a, 0, b, 304)); flip = mid.transpose(Image.FLIP_LEFT_RIGHT)
    def row(ps): o = Image.new('RGBA', (sum(p.width for p in ps), 304)); x = 0; [(o.paste(p, (sum(q.width for q in ps[:i]), 0))) for i, p in enumerate(ps)]; return o
    row([mid, mid, mid]).resize((452, 304), Image.LANCZOS).save(os.path.join(ROOT, 'art-src/fence.png')); row([im.crop((0, 0, a, 304))] + [mid] * 7 + [im.crop((b, 0, w, 304))]).resize((1280, 304), Image.LANCZOS).save(os.path.join(ROOT, 'art-src/hedge.png'))
SCALE = {n: k for _, n, k, _ in reversed(json.load(open(f'{D}/skin.json')))}
def biggest(im):
    """둘레의 짧은 장식 선을 떼고 가장 큰 덩어리만 남긴다"""
    a = np.asarray(im).copy(); lab, n = nd.label(a[..., 3] > 40); m = lab == 1 + np.argmax(nd.sum(lab > 0, lab, range(1, n + 1))); a[~nd.binary_dilation(m, iterations=3)] = 0; return trim(Image.fromarray(a))
def thick(im, r=9):
    """소용돌이 점의 선을 굵혀 작게 줄여도 꽉 차 보이게 한다. 틈은 조금 남아 손맛이 난다"""
    a = np.asarray(im); al = nd.gaussian_filter(nd.grey_dilation(a[..., 3].astype(float), footprint=np.hypot(*np.mgrid[-r:r + 1, -r:r + 1]) <= r), .8); out = np.zeros(a.shape, np.uint8); out[..., :3] = np.median(a[a[..., 3] > 240][:, :3], 0); out[..., 3] = al.clip(0, 255); return Image.fromarray(out)
def land():
    """지도 바탕. 강물에 잘못 그려진 꽃을 물빛으로 지우고 지도 종이 비율로 늘린다"""
    a = np.asarray(Image.open(f'{D}/src/map.png').convert('RGB')).copy(); a[350:392, 346:394] = np.median(a[355:385, 400:440].reshape(-1, 3), 0); im = Image.fromarray(a); im.resize((1280, 2184), Image.LANCZOS).save(f'{D}/parts/map.webp', quality=86); im.resize((1920, 3276), Image.LANCZOS).save(f'{U}/map.png', optimize=True)
def flat(im):
    """늘어나는 틀의 바탕색 얼룩을 고르게 편다. 안 그러면 조각 경계에 옅은 줄이 선다"""
    a = np.asarray(im).copy(); h, w = a.shape[:2]; c = np.median(a[int(h * .4):int(h * .6), int(w * .4):int(w * .6), :3].reshape(-1, 3), 0); near = (np.abs(a[..., :3] - c).max(-1) < 16) & (a[..., 3] > 250); a[near, :3] = c; return Image.fromarray(a)
def red(im):
    """돌격 단추(응태: 붉은색으로). 노란 칠만 붉게 바꾸고 양털과 선은 그대로 둔다"""
    a = np.asarray(im).astype(float).copy(); hi, lo = a[..., :3].max(-1), a[..., :3].min(-1); k = np.clip((hi - lo) / np.maximum(hi, 1) * 1.6, 0, 1)[..., None]; a[..., :3] = a[..., :3] * (1 - k) + np.array([229, 68, 77]) * (hi / 253)[..., None] * k; return Image.fromarray(a.clip(0, 255).astype(np.uint8))
def shade(im, d, c):
    """말풍선 안쪽 아래에 손그림처럼 음영을 한 겹 깐다. d는 두께, c는 음영 색"""
    a = np.asarray(im).copy(); m = (a[..., 3] > 200) & (a[..., :3].min(-1) > 170); m = nd.binary_closing(m, iterations=2); h, w = m.shape; x = np.arange(w)
    up = np.round(d + 2.5 * np.sin(x / 47) + 1.5 * np.sin(x / 19 + 1)).astype(int); yy = np.arange(h)[:, None] + up; low = m & ~(m[np.minimum(yy, h - 1), x] & (yy < h)); k = nd.gaussian_filter(low.astype(float), .9)[..., None] * (m[..., None]); a[..., :3] = a[..., :3] * (1 - k) + np.array(c) * k; return Image.fromarray(a)
CREAM, WOOL = (238, 217, 190), (217, 222, 235)
def plain(im):
    """양털을 뗀 단추(응태: 심플하게 버튼만). 깨끗한 아래 절반을 위로 뒤집어 붙인다"""
    im = trim(im); low = im.crop((0, im.height - round(im.height * .39), im.width, im.height)); o = Image.new('RGBA', (im.width, low.height * 2)); o.paste(low.transpose(Image.FLIP_TOP_BOTTOM), (0, 0)); o.paste(low, (0, low.height)); return o
def trim(im): return im.crop(im.getchannel('A').point(lambda v: 255 * (v > 8)).getbbox())
if __name__ == '__main__':
    for d in (D + '/parts', U + '/Sprites'): os.makedirs(d, exist_ok=True)
    made = {}
    for sheet, (cols, rows, names) in SHEETS.items():
        if not os.path.exists(f'{D}/src/{sheet}.png'): print('없음', sheet); continue
        for n, im in zip(names.split(), parts(load(f'{D}/src/{sheet}.png'), cols, rows, 9)):
            if im is None: print('빈 칸', sheet, n); continue
            if n == 'tails': made['tail'], made['tail-white'] = trim(im.crop((0, 0, im.width // 2, im.height))), trim(im.crop((im.width // 2, 0, im.width, im.height)))
            else: made[n] = im
    fences(made['fence']); made['arch'], made['arch-fill'] = arch(made['rail'], 'arch', 4), arch(trim(made['rail-fill']), 'arch-fill', -3)
    for n in ('tag', 'tri'): made[n] = biggest(made[n])
    made['btn-red'] = plain(red(made['btn-turn']))
    made['tail-low'] = shade(made['tail'], 400, CREAM)  # 아래로 난 꼬리는 음영과 같은 색이라야 몸통과 이어져 보인다
    for n in ('dot-light', 'dot-dark'): made[n] = thick(pad(made[n], 12))
    a = np.asarray(made['die-plain']).astype(float); a[..., :3] *= np.array([160, 220, 240]) / [255, 242, 224]; made['die-3'] = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    for n, im in made.items():
        im = im if n.startswith('arch') else pad(im); im = flat(im) if n in FRAMES and n != 'ring-box' else im; im = shade(im, 20, CREAM) if n == 'bubble' else shade(im, 20, WOOL) if n == 'bubble-wool' else im; im.save(f'{D}/parts/{n}.png', optimize=True); shutil.copy(f'{D}/parts/{n}.png', f'{U}/Sprites/{n}.png'); made[n] = im
    json.dump({'sprites': [{'name': n, 'w': im.width, 'h': im.height, 'border': FRAMES.get(n, [0, 0, 0, 0]), 'scale': SCALE.get(n, .5)} for n, im in made.items()]}, open(f'{U}/ui.json', 'w'), indent=1)
    print(' '.join(f'{n}:{im.width}x{im.height}' for n, im in made.items()))
    skin(); land()
