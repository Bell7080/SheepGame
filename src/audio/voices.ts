// 카드마다 다른 목소리. 없는 id는 양이면 보통 울음, 짐승이면 으르렁으로 낸다.
import type { Cry, Spot, Synth } from './synth';

/** 양: [음높이, 길이] */
const SHEEP: Record<string, [number, number]> = {
  lamb: [1.5, 0.3], dazed: [0.95, 0.8], sulky: [0.82, 0.3], longneck: [1.25, 0.7], flipped: [0.78, 0.6], yam: [0.86, 0.4], potato: [0.72, 0.34], corn: [1.34, 0.26], pot: [0.9, 0.34], longleg: [1.16, 0.55], sheep: [1, 0.42], goat: [1.12, 0.5], cloud: [1.3, 0.5], thornwool: [1.05, 0.36], lookout: [1.2, 0.3], kidram: [1.32, 0.3], ram: [0.8, 0.45], armor: [0.86, 0.4], chief: [0.92, 0.5],
  twinhorn: [0.84, 0.36], shorn: [1.42, 0.24], bomber: [1.15, 0.28], black: [0.7, 0.55], sleepy: [0.9, 0.85], golden: [1.1, 0.5], viper: [0.95, 0.6], giant: [0.52, 0.8],
  ringer: [1.1, 0.36], nanny: [0.88, 0.6], lullaby: [1.02, 0.95], buddy: [1.18, 0.34], butter: [0.9, 0.26], brave: [1.36, 0.42], star: [1.45, 0.55], granny: [0.74, 0.8],
};
const BEAST: Record<string, Cry[]> = {
  kit: [{ type: 'triangle', f: [820, 1250, 760], dur: 0.13, vol: 0.3, mouth: 1300 }],
  fox: [{ type: 'sawtooth', f: [520, 940, 560], dur: 0.17, vol: 0.26, rough: 45, depth: 0.4, mouth: 1300 }, { type: 'sawtooth', f: [560, 1000, 520], dur: 0.2, vol: 0.24, rough: 45, depth: 0.4, mouth: 1400 }],
  crow: [{ type: 'sawtooth', f: [560, 640, 470], dur: 0.2, vol: 0.34, rough: 72, depth: 0.9, mouth: 1500, q: 2 }, { type: 'sawtooth', f: [540, 610, 430], dur: 0.26, vol: 0.32, rough: 72, depth: 0.9, mouth: 1400, q: 2 }],
  weasel: [{ type: 'square', f: [1500, 1900, 1300], dur: 0.07, vol: 0.09, mouth: 1700 }, { type: 'square', f: [1600, 2100, 1400], dur: 0.07, vol: 0.09, mouth: 1700 }],
  hedgehog: [{ type: 'sawtooth', f: [300, 220], dur: 0.08, vol: 0.22, rough: 40, depth: 0.7 }, { type: 'sawtooth', f: [330, 230], dur: 0.09, vol: 0.22, rough: 40, depth: 0.7 }],
  boar: [{ type: 'sawtooth', f: [125, 80], dur: 0.16, vol: 0.6, rough: 38, depth: 0.9, mouth: 420 }, { type: 'sawtooth', f: [150, 78], dur: 0.28, vol: 0.6, rough: 34, depth: 0.9, mouth: 480 }],
  owl: [{ type: 'sine', f: [400, 370], dur: 0.18, vol: 0.4, mouth: 400, wet: true }, { type: 'sine', f: [380, 390, 330], dur: 0.45, vol: 0.42, mouth: 380, wet: true }],
  wolf: [{ type: 'sawtooth', f: [130, 175, 95], dur: 0.42, vol: 0.5, rough: 30, depth: 0.8, mouth: 520 }],
  alpha: [{ type: 'triangle', f: [230, 480, 520, 505, 330], dur: 1.15, vol: 0.38, mouth: 600, wet: true }],
  toad: [{ type: 'square', f: [92, 118, 86], dur: 0.34, vol: 0.42, rough: 31, depth: 0.95, mouth: 520, q: 1.6 }],
  bat: [0, 1, 2].map((i): Cry => ({ type: 'sine', f: [3100 + i * 260, 3900, 2700], dur: 0.05, vol: 0.13, mouth: 3400 })),
  cat: [{ type: 'sawtooth', f: [420, 760, 640, 380], dur: 0.6, vol: 0.26, rough: 12, depth: 0.2, mouth: 1100, q: 1.4 }],
  lynx: [{ type: 'sawtooth', f: [260, 540, 470, 230], dur: 0.5, vol: 0.34, rough: 36, depth: 0.55, mouth: 1000, q: 1.2 }],
  bear: [{ type: 'sawtooth', f: [85, 125, 100, 58], dur: 0.8, vol: 0.9, rough: 24, depth: 0.85, mouth: 330 }],
};
/** 꼬마들은 어른 목소리를 작게 낸다 */
const SMALL: Record<string, string> = { chick: 'crow', ferret: 'weasel', kitten: 'cat', hoglet: 'hedgehog', pup: 'kit', piglet: 'boar' };
export function speak(s: Synth, id: string, beast: boolean, vol: number, at: Spot): void {
  if (SMALL[id]) return speak(s, SMALL[id], beast, vol * 0.6, at);
  const v = { pan: at.pan, gain: at.gain * vol * (beast ? 1.7 : 1) };
  if (id === 'rock') { s.blip('sine', 110, 45, 0.16, 0.5, v); s.puff(500, 160, 0.14, 0.4, v); return; }
  if (id === 'scarecrow') { s.blip('triangle', 330, 190, 0.09, 0.4, v); s.blip('triangle', 260, 150, 0.1, 0.35, v, 0.1); s.puff(3600, 1800, 0.2, 0.25, v, 0.06); return; }
  if (id === 'sack') { s.puff(900, 380, 0.2, 0.4, v); s.chime(1700, 0.06, v, 0.08); return; }
  // 수상한 양: 어설픈 매애 뒤로 으르렁이 샌다
  if (id === 'fake') { s.baa(0.6, 0.45, 0.2, v); s.cry(BEAST.wolf[0], { pan: v.pan, gain: v.gain * 0.55 }, 0.42); return; }
  if (id === 'snake') { s.puff(6500, 4800, 0.42, 0.24, v, 0, 1.4); s.puff(6800, 5200, 0.12, 0.2, v, 0.46, 1.4); return; }
  if (!SHEEP[id] && beast) { let w = 0; for (const c of BEAST[id] ?? BEAST.wolf) { s.cry(c, v, w); w += c.dur + 0.05; } return; }
  const [p, d] = SHEEP[id] ?? SHEEP.sheep; s.baa(p * (0.96 + Math.random() * 0.08), d, 0.22, v);
  const bell: Record<string, number> = { golden: 1760, chief: 1175, ringer: 1480, star: 2093 }; if (bell[id]) s.chime(bell[id], 0.08, v, 0.1);
}
