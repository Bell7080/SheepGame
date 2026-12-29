"""말소리 음절 샘플을 만든다: python3 tools/voice.py  (numpy, ffmpeg 필요)
art-src/voice/의 녹음(높은 목소리 high, 낮은 목소리 low)을 음절마다 자르고, 음높이와 크기를 고르게 맞춘 뒤
4비트로 줄여 src/audio/syllables.ts에 적는다. 음높이를 평평하게 맞춰 두어야 게임에서 억양을 마음대로 입힐 수 있다."""
import base64, json, subprocess
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'art-src/voice', ROOT / 'src/audio/syllables.ts'
RATE = 12000            # 게임에 넣는 샘플의 초당 표본 수. 게임에서 올려 읽어 더 또렷해진다
WORK = 48000
LONGEST = 0.24          # 음절 하나의 최대 길이(초, 읽기 전)
SHORTEST = 0.2          # 이보다 짧게 읽힌 음절은 모음을 늘인다
PITCH = {'high': 225.0, 'low': 118.0}

STEP = [7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767]
MOVE = [-1, -1, -1, -1, 2, 4, 6, 8]


def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-ac', '1', '-ar', str(WORK), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)


def energy(x, w=WORK // 200):
    return np.sqrt(np.convolve(x * x, np.ones(w) / w, 'same'))


def pitch(x, lo, hi):
    """가운데 토막들의 자기상관으로 잰 음높이의 가운뎃값"""
    n, found = int(WORK * 0.04), []
    for s in range(0, len(x) - n, n // 4):
        f = x[s:s + n] * np.hanning(n)
        if np.sqrt((f * f).mean()) < 0.25 * np.sqrt((x * x).mean()): continue
        z = np.fft.irfft(abs(np.fft.rfft(f, 4 * n)) ** 2)[:n]; z /= z[0] + 1e-9
        a, b = int(WORK / hi), int(WORK / lo); k = a + int(np.argmax(z[a:b]))
        if z[k] > 0.35: found.append(WORK / k)
    return float(np.median(found)) if found else 0.0


def warp(x, ratio):
    """ratio배 높게(짧게) 다시 읽는다. 먼저 저역만 남겨 겹침을 막는다"""
    cut = min(1, 1 / ratio); spec = np.fft.rfft(x); spec[int(len(spec) * cut):] = 0; y = np.fft.irfft(spec, len(x))
    return np.interp(np.arange(0, len(x) - 1, ratio), np.arange(len(x)), y)


def adpcm(x):
    """IMA ADPCM. 표본 하나가 4비트"""
    pred, idx, out = 0, 0, []
    for v in np.clip(x * 32767, -32768, 32767).astype(int):
        step, d, code = STEP[idx], int(v) - pred, 0
        if d < 0: code, d = 8, -d
        diff = step >> 3
        for bit, s in ((4, step), (2, step >> 1), (1, step >> 2)):
            if d >= s: code |= bit; d -= s; diff += s
        pred = max(-32768, min(32767, pred + (-diff if code & 8 else diff))); idx = max(0, min(88, idx + MOVE[code & 7])); out.append(code)
    if len(out) % 2: out.append(0)
    return bytes(out[i] | out[i + 1] << 4 for i in range(0, len(out), 2))


def cut(x, a, b):
    seg = x[a:b]; e = energy(seg); on = np.flatnonzero(e > 0.05 * e.max())
    return seg[max(0, on[0] - WORK // 250):on[-1]]


def stretch(x, n, hz):
    """모음 가운데의 몇 떨림을 되풀이해 n까지 늘인다. 가장 닮은 자리끼리 겹쳐 이음매가 안 들린다"""
    while len(x) < n:
        end, w = int(len(x) * 0.72), int(RATE / hz); fade = w
        if end < 5 * w: return x
        tail = x[end - fade:end]; best = max(range(2 * w, min(4 * w, end - 2 * fade)), key=lambda k: float(tail @ x[end - k - fade:end - k]))
        up = np.linspace(0, 1, fade); join = tail * (1 - up) + x[end - best - fade:end - best] * up
        x = np.concatenate([x[:end - fade], join, x[end - best:]])
    return x


def even(seg, target, usual, name):
    """음높이를 target으로, 크기를 고르게 맞춘다. usual은 그 줄의 보통 음높이로, 한 옥타브 틀리게 재는 것을 막는다"""
    f = pitch(seg, usual * 0.72, usual * 1.45)
    if not f: print('  음높이를 못 쟀음', name); f = usual
    seg = warp(seg, WORK / RATE * min(1.5, max(0.67, target / f)))
    seg = stretch(seg, int(RATE * SHORTEST), target)[:int(RATE * LONGEST)]
    seg = seg - seg.mean(); n = len(seg); tail = min(n // 3, int(RATE * 0.04)); seg[-tail:] *= np.linspace(1, 0, tail); seg[:12] *= np.linspace(0, 1, 12)
    loud = np.sort(energy(seg, RATE // 50))[-n // 3:].mean(); seg = np.tanh(seg * (0.24 / loud))
    return seg, f


def main():
    times = json.loads((SRC / 'times.json').read_text()); out = []
    for bank, target in PITCH.items():
        names, sizes, data = '', [], b''
        for row in ('a', 'eo', 'o', 'u', 'eu', 'i', 'e', 'y'):
            x, w = load(SRC / f'{bank}-{row}.mp3'), times[f'{bank}-{row}']
            segs = []
            for i, (_, s, _) in enumerate(w):
                a = max(0, int((s - 0.04) * WORK)); b = int((w[i + 1][1] - 0.04) * WORK) if i + 1 < len(w) else len(x)
                segs.append(cut(x, a, b))
            usual = float(np.median([f for f in (pitch(g, target * 0.6, target * 1.9) for g in segs) if f]))
            for (ch, _, _), seg in zip(w, segs):
                seg, f = even(seg, target, usual, bank + ch); d = adpcm(seg); names += ch; sizes.append(len(d)); data += d
                print(f'{bank} {ch} {len(seg) / RATE:.2f}s {f:.0f}Hz', end=' | ')
        print(f'\n{bank}: {len(names)}음절 {len(data) // 1024}KB')
        out.append(f"  {bank}: {{ names: '{names}', sizes: {json.dumps(sizes, separators=(',', ':'))}, data: '{base64.b64encode(data).decode()}' }},")
    OUT.write_text(f"// tools/voice.py가 만든 파일. 직접 고치지 않는다. 사람이 읽은 한글 음절을 4비트 ADPCM으로 줄인 것\nexport const RATE = {RATE};\nexport const PITCH = {json.dumps(PITCH)};\nexport const BANKS = {{\n" + '\n'.join(out) + '\n} as const;\n')


if __name__ == '__main__': main()
