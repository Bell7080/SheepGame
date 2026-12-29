# UI 그림 나누기: python3 tools/ui.py (numpy, pillow, scipy)
# art-src/ui/src의 시트를 낱개로 잘라 art-src/ui/parts/에 담는다. 늘려 쓰는 틀은 아래 FRAMES의 네 값(왼, 위, 오른, 아래, 낱개 그림의 px)만큼 모서리를 지킨다.
# 같은 그림과 테두리 값(ui.json)을 유니티 폴더(unity/ui)에도 복사한다. 웹의 테두리는 src/styles/70-ui.css가 이 도구의 출력(70-ui.css)으로 다시 써진다.
import json, os, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from sheet import load, parts, pad
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(ROOT, 'art-src/ui'); U = os.path.join(ROOT, 'unity/ui')
SHEETS = {'buttons': (3, 3, 'btn-gold btn-cream round btn-turn btn-turn-off btn-wool tray chip chip-dark'),
          'panels': (3, 2, 'window card-window note board notebook settings'),
          'bubbles': (2, 4, 'bubble bubble-wool talk name-tag row banner toast tails'),
          'card': (4, 3, 'name-0 name-1 name-2 tier-0 tier-1 tier-2 burst slot wall wool gear sound'),
          'play': (4, 3, 'die-0 die-1 die-2 die-plain push-open push-shut push-grin push-stand rail sweet runner rail-fill'),
          'props': (4, 3, 'bento fence flower-0 flower-1 aura-1 aura-0 aura-2 arrow star heart fire underline')}
FRAMES = json.load(open(f'{D}/frames.json')) if os.path.exists(f'{D}/frames.json') else {}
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
    for n, im in made.items():
        im = pad(im); im.save(f'{D}/parts/{n}.png', optimize=True); shutil.copy(f'{D}/parts/{n}.png', f'{U}/Sprites/{n}.png'); made[n] = im
    json.dump({'sprites': [{'name': n, 'w': im.width, 'h': im.height, 'border': FRAMES.get(n, [0, 0, 0, 0])} for n, im in made.items()]}, open(f'{U}/ui.json', 'w'), indent=1)
    print(' '.join(f'{n}:{im.width}x{im.height}' for n, im in made.items()))
