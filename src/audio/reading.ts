// 대사를 소리 내어 읽는 법. 글을 받아 글자마다 발음(음절), 높낮이, 세기, 길이를 정한다. 소리도 화면도 모른다.

/** 받침이 소리에 남기는 것: 콧소리(ㄴㅁㅇ)와 ㄹ은 울리고, ㄱㄷㅂ 쪽은 뚝 끊긴다 */
export type Coda = '' | 'hum' | 'stop';
export interface Beat { /** 녹음해 둔 음절 이름 */ syl: string; coda: Coda; /** 보통 높이에서 몇 반음 */ tone: number; /** 소리 내는 동안 몇 반음 미끄러지는지 */ slide: number; /** 세기. 1이 보통 */ loud: number; /** 머무는 길이. 1이 보통 */ long: number }

const BASE = 0xac00, SILENT = 11;
/** 가운뎃소리 21개를 녹음한 일곱 모음(ㅏㅓㅗㅜㅡㅣㅔ)으로 모은다 */
const PLAIN = [0, 5, 0, 5, 4, 5, 4, 5, 8, 0, 5, 5, 8, 13, 4, 5, 20, 13, 18, 20, 20];
/** 첫소리가 없으면 겹모음도 녹음해 둔 그대로 읽는다 */
const GLIDE: Record<number, string> = { 2: '야', 3: '예', 6: '여', 7: '예', 9: '와', 10: '왜', 11: '왜', 12: '요', 14: '워', 15: '왜', 16: '위', 17: '유', 19: '의' };
/** 받침이 뒤의 빈 첫소리로 넘어갈 때의 첫소리 번호(먹어 → 머거). ㅇ과 ㅎ은 넘어가지 않는다 */
const CARRY: Record<number, number> = { 1: 0, 2: 1, 3: 9, 4: 2, 5: 12, 6: 2, 7: 3, 8: 5, 9: 0, 10: 6, 11: 7, 12: 9, 13: 16, 14: 17, 15: 5, 16: 6, 17: 7, 18: 9, 19: 9, 20: 10, 22: 12, 23: 14, 24: 15, 25: 16, 26: 17 };
/** 겹받침은 뒤엣것만 넘어가고 앞엣것은 남는다(앉아 → 안자) */
const PAIR: Record<number, Coda> = { 3: 'stop', 5: 'hum', 9: 'hum', 10: 'hum', 11: 'hum', 12: 'hum', 13: 'hum', 14: 'hum', 18: 'stop' };
const HUM = new Set([4, 5, 6, 8, 11, 12, 13, 15, 16, 21, 10]);
/** 거센소리와 된소리, ㅅㅎ으로 시작하는 말은 첫 글자부터 높다(서울말 억양) */
const STRONG = new Set([1, 4, 8, 9, 10, 13, 14, 15, 16, 17, 18]);
const DIGIT = '영일이삼사오육칠팔구', ALPHA = '에비시디이에지에아제케에에에오피큐아에티유비더에와제';

/** 글자마다 읽는 법. 띄어쓰기와 문장부호 자리는 null. *별표*는 힘준 말이고 결과에서 자리를 차지하지 않는다 */
export function read(line: string): (Beat | null)[] {
  const chars: string[] = [], strong: boolean[] = []; let em = false;
  for (const ch of line) { if (ch === '*') em = !em; else { chars.push(ch); strong.push(em); } }
  const han = chars.map(ch => (/[가-힣]/.test(ch) ? ch : /\d/.test(ch) ? DIGIT[+ch] : /[a-z]/i.test(ch) ? ALPHA[ch.toLowerCase().charCodeAt(0) - 97] : '')).map(ch => { if (!ch) return null; const c = ch.charCodeAt(0) - BASE; return { on: Math.floor(c / 588), mid: Math.floor((c % 588) / 28), end: c % 28 }; });
  const out: (Beat | null)[] = han.map(() => null);
  for (let from = 0; from < han.length;) {
    // 문장 하나: 끝을 맺는 부호까지
    let to = from; while (to < han.length && !/[.!?…~]/.test(chars[to])) to++;
    let stop = to; while (stop < han.length && /[.!?…~]/.test(chars[stop])) stop++;
    const mark = chars.slice(to, stop).join(''), said = han.slice(from, to).filter(Boolean).length, ask = mark.includes('?'), shout = mark.includes('!'), fade = mark.includes('…'); let n = 0;
    for (let i = from; i < to; i++) {
      const h = han[i]; if (!h) continue;
      let start = i; while (start > from && han[start - 1]) start--; let end = i; while (end + 1 < to && han[end + 1]) end++;
      const at = i - start, last = i === end, final = n === said - 1, k = said > 1 ? n / (said - 1) : 1, lead = han[start]!; n++;
      // 말토막마다 낮게 들어가 둘째 글자에서 오르고, 문장이 갈수록 조금씩 내려온다
      let tone = (at === 0 ? (STRONG.has(lead.on) ? 1.5 : -1.5) : at === 1 ? 2 : 1 - (at - 2) * 0.7) - k * 2.5, slide = 0, loud = at === 0 ? 1.08 : 1, long = 1;
      if (last && !final) { tone += 1; slide = 0.8; long = 1.12; }
      if (ask) { tone += k * 2; if (final) { tone += 3.5; slide = 5; long = 1.45; } }
      else if (shout) { tone += 1.8; loud *= 1.18; if (final) { slide = -2.5; long = 1.3; } }
      else if (fade) { tone -= k * 1.5; loud *= 1 - k * 0.3; long += k * 0.3; if (final) { slide = -3; long = 1.6; } }
      else if (final) { tone -= 2; slide = -3; long = 1.35; }
      if (strong[i]) { tone += 2; loud *= 1.2; long *= 1.12; }
      // 앞 글자의 받침이 빈 첫소리로 넘어온다
      const prev = i > start ? han[i - 1]! : null, next = !last ? han[i + 1]! : null, on = h.on === SILENT && prev && prev.end in CARRY ? CARRY[prev.end] : h.on;
      const gone = next?.on === SILENT && h.end in CARRY, coda: Coda = !h.end || h.end === 27 ? '' : gone ? PAIR[h.end] ?? '' : HUM.has(h.end) ? 'hum' : 'stop';
      out[i] = { syl: on === SILENT && GLIDE[h.mid] ? GLIDE[h.mid] : String.fromCharCode(BASE + (on * 21 + PLAIN[h.mid]) * 28), coda, tone, slide, loud, long };
    }
    from = Math.max(stop, from + 1);
  }
  return out;
}
