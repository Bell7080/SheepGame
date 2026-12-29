# 모닥불 파츠 나누기: python3 tools/campfire.py (numpy, pillow, scipy)
# art-src/campfire/src의 시트를 낱개로 잘라 parts/에 담고, 유니티 폴더(unity/campfire)에도 같은 그림과 값을 복사한다.
import os, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sheet import load, parts, pad
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(ROOT, 'art-src/campfire'); U = os.path.join(ROOT, 'unity/campfire')
os.makedirs(D + '/parts', exist_ok=True); os.makedirs(U + '/Textures', exist_ok=True)
for sheet, cols, names in (('flames', 3, 'body left right middle core tip'), ('base', 4, 'log0 log1 log2 embers rock0 rock1 rock2 rocks3 spark0 spark1 spark2 smoke')):
    for n, im in zip(names.split(), parts(load(f'{D}/src/{sheet}.png'), cols, len(names.split()) // cols, 30 if 'log' in names else 9)):
        im = pad(im); im.save(f'{D}/parts/{n}.png', optimize=True); shutil.copy(f'{D}/parts/{n}.png', f'{U}/Textures/{n}.png'); print(n, im.size)
shutil.copy(f'{D}/campfire.json', f'{U}/campfire.json')
if os.path.exists(f'{D}/src/still.png'): Image.open(f'{D}/src/still.png').save(f'{D}/parts/still.webp', quality=88)
