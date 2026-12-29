"""art-src/font/junggyang.woff2(중꺾양체, 팀이 직접 만든 폰트)를 src/styles/00-font.css에 넣는다. 폰트 파일을 바꾸면 다시 돌린다."""
import base64, os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
b = base64.b64encode(open(os.path.join(ROOT, 'art-src/font/junggyang.woff2'), 'rb').read()).decode()
open(os.path.join(ROOT, 'src/styles/00-font.css'), 'w').write('/* tools/font.py가 만든 파일. 중꺾양체: 완성형 한글 2350자, 영어, 숫자 */\n@font-face{font-family:JungGyang;src:url(data:font/woff2;base64,' + b + ') format("woff2")}\n')
