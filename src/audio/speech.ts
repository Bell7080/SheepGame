// 말소리. 사람이 읽은 음절(syllables.ts)을 캐릭터마다 다른 높이로 빠르게 이어 붙여, 알아들을 듯 말 듯한 대사로 만든다.
import type { Beat } from './reading';
import { BANKS, RATE } from './syllables';
import type { Synth } from './synth';

/** 목소리 생김새 */
export interface Voice {
  /** 어느 녹음을 쓰는지. low는 굵고 단단한 음색 */ bank: keyof typeof BANKS;
  /** 몇 배 높게 읽는지. 1.5를 넘으면 꼬마 같다 */ rate: number;
  /** 억양의 폭. 0이면 국어책 읽기 */ swing: number;
  vol?: number; /** 떨림 [빠르기 Hz, 깊이 0~1] */ shake?: [number, number]; /** 이 위의 소리를 깎는다(Hz). 낮을수록 웅얼거린다 */ soft?: number; /** 글자 끝을 끊는 정도 0~1 */ clip?: number;
}
export const VOICES: Record<string, Voice> = {
  // 배차 담당 양: 매애 떨리는 목소리
  sheep: { bank: 'high', rate: 1.5, swing: 1, shake: [13, 0.45] },
  rookie: { bank: 'high', rate: 1.8, swing: 1.5 },
  crow: { bank: 'low', rate: 1.95, swing: 0.4, clip: 0.45 },
  weasel: { bank: 'high', rate: 1.62, swing: 1.8 },
  cat: { bank: 'high', rate: 1.24, swing: 0.8, soft: 2600, vol: 1.1 },
  fox: { bank: 'high', rate: 1.12, swing: 0.9 },
  king: { bank: 'low', rate: 1.42, swing: 0.8, vol: 1.15 },
  snake: { bank: 'high', rate: 1.34, swing: 1.2, shake: [6, 0.35] },
  boar: { bank: 'low', rate: 1.75, swing: 1.5, vol: 1.2, shake: [34, 0.3] },
  mary: { bank: 'high', rate: 1.42, swing: 1.1, shake: [11, 0.25] },
  gate: { bank: 'low', rate: 1.62, swing: 0.25, clip: 0.35 },
  manager: { bank: 'low', rate: 1.3, swing: 0.55, soft: 3000 },
  bear: { bank: 'low', rate: 1.52, swing: 0.6, soft: 2000, vol: 1.2 },
};
const PLAIN: Voice = { bank: 'high', rate: 1.45, swing: 1 };
const LOUD = 0.42;

const STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
const MOVE = [-1, -1, -1, -1, 2, 4, 6, 8];
/** 4비트로 줄인 음절을 편다(IMA ADPCM). tools/voice.py의 adpcm과 짝 */
export function unpack(d: string, from: number, size: number, out: Float32Array<ArrayBuffer>): void {
  let pred = 0, idx = 0;
  for (let i = 0; i < size * 2; i++) {
    const code = (d.charCodeAt(from + (i >> 1)) >> (i & 1 ? 4 : 0)) & 15, s = STEP[idx], diff = (s >> 3) + (code & 4 ? s : 0) + (code & 2 ? s >> 1 : 0) + (code & 1 ? s >> 2 : 0);
    pred = Math.max(-32768, Math.min(32767, pred + (code & 8 ? -diff : diff))); idx = Math.max(0, Math.min(88, idx + MOVE[code & 7])); out[i] = pred / 32768;
  }
}

export class Mouth {
  private readonly heard = new Map<string, Map<string, AudioBuffer>>();
  /** 지금 울리는 음절. 입은 하나라서 다음 음절이 나오면 닫는다 */
  private last: { g: GainNode; end: number } | null = null;
  constructor(private readonly s: Synth) {}

  private bank(id: keyof typeof BANKS): Map<string, AudioBuffer> {
    let m = this.heard.get(id); if (m) return m;
    m = new Map(); const b = BANKS[id], d = atob(b.data); let at = 0;
    [...b.names].forEach((ch, i) => { const n = b.sizes[i], buf = this.s.ac.createBuffer(1, n * 2, RATE); unpack(d, at, n, buf.getChannelData(0)); at += n; m!.set(ch, buf); });
    this.heard.set(id, m); return m;
  }

  say(id: string, beat: Beat, wait = 0): void {
    const v = VOICES[id] ?? PLAIN, buf = this.bank(v.bank).get(beat.syl); if (!buf) return;
    const ac = this.s.ac, t = this.s.now + 0.004 + wait, semi = (x: number) => v.rate * 2 ** (x / 12), r0 = semi((beat.tone + (Math.random() - 0.5) * 0.9) * v.swing), r1 = r0 * 2 ** ((beat.slide * v.swing) / 12);
    const full = buf.duration / ((r0 + r1) / 2), cut = 1 - (v.clip ?? 0) - (beat.coda === 'stop' ? 0.25 : 0), dur = Math.max(0.05, full * Math.max(0.4, cut)), vol = LOUD * (v.vol ?? 1) * beat.loud;
    // 앞 음절을 12밀리초에 걸쳐 닫아 두 소리가 겹쳐 웅웅거리지 않게 한다
    if (this.last && this.last.end > t) { const p = this.last.g.gain; p.setValueAtTime(1, t); p.linearRampToValueAtTime(0, t + 0.012); }
    const src = ac.createBufferSource(), tone = ac.createBiquadFilter(), env = ac.createGain(), gate = ac.createGain(); let out: AudioNode = env;
    src.buffer = buf; src.playbackRate.setValueAtTime(r0, t); src.playbackRate.linearRampToValueAtTime(r1, t + full);
    const top = v.soft ?? 7500; tone.type = 'lowpass'; tone.Q.value = 0.5; tone.frequency.setValueAtTime(top, t);
    // 콧소리 받침: 입을 다물듯 뒤쪽이 먹먹해진다
    if (beat.coda === 'hum') { tone.frequency.setValueAtTime(top, t + dur * 0.35); tone.frequency.exponentialRampToValueAtTime(650, t + dur * 0.7); }
    env.gain.setValueAtTime(vol, t); env.gain.setValueAtTime(vol, t + dur * 0.75); env.gain.linearRampToValueAtTime(0, t + dur);
    if (v.shake) { const [f, k] = v.shake, am = ac.createGain(), o = ac.createOscillator(), d = ac.createGain(); am.gain.value = 1 - k / 2; d.gain.value = k / 2; o.frequency.value = f; o.connect(d).connect(am.gain); o.start(t); o.stop(t + dur); env.connect(am); out = am; }
    src.connect(tone).connect(env); out.connect(gate); this.s.voice(gate); src.start(t); src.stop(t + dur + 0.02); this.last = { g: gate, end: t + dur };
  }
}
