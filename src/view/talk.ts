// 대사. 글자가 하나씩 찍히고(typeOut), 큰 대사 상자(TalkBox)는 눌러서 넘긴다.
import { bust } from '../art/portraits';
import { act, FEW } from '../rig/live';
import { read, type Beat } from '../audio/reading';
import { calm, clock, el, tween } from './dom';

/** 문장부호 뒤에 쉬는 시간 */
const rest = (ch: string): number => (/[.!?…]/.test(ch) ? 260 : ch === ',' ? 170 : 0);
/** 소리 나는 글자가 찍힐 때마다 부른다. beat는 그 글자를 읽는 법(발음, 높낮이, 세기) */
export type Say = (beat: Beat) => void;
export interface Typing { done: Promise<void>; skip(): void; stop(): void }

/** 글을 문단으로 나눠 놓는다(응태: 줄이 어중간하게 바뀌지 않게). 문장마다 새 줄이고, 길어서 접힐 때는 쉼표에서 먼저 접힌다. 문장이 max보다 많으면 짧은 이웃끼리 한 줄에 둔다. 글자마다 i 하나 */
export function lay(box: HTMLElement, text: string, max = 3): HTMLElement[] {
  box.replaceChildren(); const all: HTMLElement[] = []; let strong = false; const lines = text.split(/(?<=[.!?]\*?) /);
  while (lines.length > max) { let at = 0; for (let i = 1; i < lines.length - 1; i++) if (lines[i].length + lines[i + 1].length < lines[at].length + lines[at + 1].length) at = i; lines.splice(at, 2, lines[at] + ' ' + lines[at + 1]); }
  for (const line of lines) {
    const row = el('span', 'say'); box.append(row);
    line.split(/(?<=,) /).forEach((part, k) => {
      if (k) { const gap = el('i', '', ' '); row.append(gap); all.push(gap); }
      const clause = el('span', 'clause'); row.append(clause); let into: HTMLElement = clause; const mark = () => { into = strong ? el('em') : clause; if (strong) clause.append(into); }; mark();
      for (const ch of part) { if (ch === '*') { strong = !strong; mark(); continue; } const s = el('i'); s.textContent = ch; into.append(s); all.push(s); }
    });
    // 읽는 법(read)은 문장 사이의 빈칸도 센다
    const end = el('i', '', ' '); row.append(end); all.push(end);
  }
  all.pop()!.remove(); return all;
}

/** 글자를 하나씩 찍는다. 자리는 처음부터 잡아 두어 줄이 밀리지 않는다. *별표* 사이는 힘준 말 */
export function typeOut(box: HTMLElement, text: string, ms: number, say: Say, max?: number): Typing {
  const all = lay(box, text, max);
  const beats = read(text);
  let i = 0, timer = 0, end!: () => void; const done = new Promise<void>(r => (end = r));
  const finish = () => { clearTimeout(timer); for (; i < all.length; i++) all[i].classList.add('on'); end(); };
  const step = () => {
    if (i >= all.length) return end();
    const ch = all[i].textContent!, beat = beats[i]; all[i++].classList.add('on');
    if (beat) say(beat);
    // 말줄임표나 "?!"처럼 이어진 부호는 마지막에 한 번만 쉰다
    const next = all[i]?.textContent ?? ''; timer = window.setTimeout(step, ms * (beat ? beat.long : 0.3) + (rest(next) ? 0 : rest(ch)));
  };
  if (clock.speed) step(); else finish();
  return { done, skip: finish, stop: () => { clearTimeout(timer); end(); } };
}

/** 말하는 박자에 맞춰 그림이 아래를 붙인 채 통통 늘었다 줄어든다(위로 띄우면 잘린 밑동이 보인다). big은 말을 꺼낼 때 한 번 */
export function hop(e: Element | null, big = false): void {
  if (!e || calm()) return;
  if (big) tween(e, [{ transform: 'none' }, { transform: 'scale(1.09,.88)' }, { transform: 'scale(.94,1.13)' }, { transform: 'scale(1.04,.95)' }, { transform: 'none' }], 420);
  else tween(e, [{ transform: 'none' }, { transform: 'scale(.975,1.055)' }, { transform: 'none' }], 120);
}

export interface Speaker { id: string; name: string; pace: number; voice: Say }
/** 화면 아래의 큰 대사 상자. 한 번 누르면 문장이 다 나오고, 또 누르면 다음으로 넘어간다. mood는 말을 꺼낼 때의 표정이고, 넘기지 않고 두면 몇 번 하다가 대기로 돌아간다(응태) */
export async function talkBox(scene: HTMLElement, who: Speaker, lines: readonly string[], mood = 'joy'): Promise<void> {
  if (!clock.speed || !lines.length) return;
  const veil = el('div', 'talk'), box = el('div', 'talk-box'), text = el('p'), face = bust(who.id), next = el('span', 'talk-next');
  box.append(el('b', 'talk-name', who.name), text, next); veil.append(face, box); veil.setAttribute('role', 'dialog'); scene.append(veil);
  let press: () => void = () => {}; const key = (e: KeyboardEvent) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); press(); } };
  veil.addEventListener('pointerdown', e => { e.stopPropagation(); press(); }); addEventListener('keydown', key);
  tween(box, [{ transform: 'translateY(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 200);
  for (const line of lines) {
    veil.classList.remove('wait'); hop(face, true); act(face, mood, FEW); let n = 0;
    const t = typeOut(text, line, who.pace, beat => { who.voice(beat); if (n++ % 2 === 0) hop(face); }, 2);
    press = t.skip; await t.done; veil.classList.add('wait'); await new Promise<void>(r => (press = r));
  }
  removeEventListener('keydown', key); veil.remove();
}
