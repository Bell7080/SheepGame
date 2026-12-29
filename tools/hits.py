"""타격음 샘플을 만든다: python3 tools/hits.py  (numpy, ffmpeg 필요)
art-src/sfx/<이름>-<번호>.mp3(일레븐랩스로 만든 효과음)의 앞 침묵을 잘라 누르자마자 울리게 하고, 크기를 고르게 맞춘 뒤
4비트로 줄여 src/audio/hits.ts에 적는다. 같은 이름의 파일이 여럿이면 게임이 번갈아 고른다. 프롬프트는 art-src/sfx/prompts.md."""
import base64, json, subprocess
from pathlib import Path
import numpy as np
from voice import adpcm

ROOT = Path(__file__).resolve().parent.parent
RATE = 24000
# 남길 길이(초). 적지 않으면 0.35
LONG = {'big': 0.5, 'scramble': 0.34, 'spring': 0.45, 'herd': 1.0, 'soft': 0.22}

names = {}
for p in sorted((ROOT / 'art-src/sfx').glob('*.mp3')):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(float); e = np.sqrt(np.convolve(x * x, np.ones(96) / 96, 'same')); n = p.stem.rsplit('-', 1)[0]
    a = max(0, int(np.argmax(e > e.max() * 0.12)) - 40); x = x[a:a + int(RATE * LONG.get(n, 0.35))].copy()
    x -= x.mean(); x[:24] *= np.linspace(0, 1, 24); k = len(x) // 3; x[-k:] *= np.linspace(1, 0, k) ** 1.5
    # 가장 큰 50밀리초의 크기를 맞추고 튀는 끝만 부드럽게 누른다
    loud = np.sqrt(np.convolve(x * x, np.ones(1200) / 1200, 'same')).max(); x = np.tanh(x * 0.3 / loud)
    names.setdefault(n, []).append(adpcm(x)); print(p.stem, f'{len(x) / RATE:.2f}s {len(names[n][-1]) / 1024:.1f}KB')
rows = [f"  {n}: {{ sizes: {json.dumps([len(d) for d in ds])}, data: '{base64.b64encode(b''.join(ds)).decode()}' }}," for n, ds in names.items()]
(ROOT / 'src/audio/hits.ts').write_text('// tools/hits.py가 만든 파일. 직접 고치지 않는다. 일레븐랩스로 만든 만화풍 타격음을 4비트 ADPCM으로 줄인 것\nexport const HIT_RATE = ' + str(RATE) + ';\nexport const HITS = {\n' + '\n'.join(rows) + '\n};\nexport type HitName = keyof typeof HITS;\n')
