// 대사. 글자가 하나씩 찍히고(typeOut), 큰 대사 상자(TalkBox)는 눌러서 넘긴다.
import { bust } from '../art/portraits';
import { calm, clock, el, tween } from './dom';

/** 소리 내어 읽는 글자인지. 띄어쓰기와 문장부호는 조용하다 */
export const spoken = (ch: string): boolean => /[가-힣a-z0-9]/i.test(ch);
/** 문장부호 뒤에 쉬는 시간 */
const rest = (ch: string): number => (/[.!?…]/.test(ch) ? 260 : ch === ',' ? 170 : 0);
/** 글자가 찍힐 때마다 부른다. rise는 문장 끝에서 올리는 정도 0~1 */
export type Say = (ch: string, rise: number) => void;
export interface Typing { done: Promise<void>; skip(): void; stop(): void }

/** 글자를 하나씩 찍는다. 자리는 처음부터 잡아 두어 줄이 밀리지 않는다. *별표* 사이는 힘준 말 */
export function typeOut(box: HTMLElement, text: string, ms: number, say: Say): Typing {
  box.replaceChildren(); const all: HTMLElement[] = [];
  text.split('*').forEach((part, k) => { const into = k % 2 ? el('em') : box; if (k % 2) box.append(into); for (const ch of part) { const s = el('i'); s.textContent = ch; into.append(s); all.push(s); } });
  let i = 0, timer = 0, end!: () => void; const done = new Promise<void>(r => (end = r));
  const finish = () => { clearTimeout(timer); for (; i < all.length; i++) all[i].classList.add('on'); end(); };
  const step = () => {
    if (i >= all.length) return end();
    const ch = all[i].textContent!, left = all.slice(i + 1, i + 4).findIndex(s => /[?!~]/.test(s.textContent!)); all[i++].classList.add('on');
    if (spoken(ch)) say(ch, left < 0 ? 0 : 1 - left / 3);
    // 말줄임표나 "?!"처럼 이어진 부호는 마지막에 한 번만 쉰다
    const next = all[i]?.textContent ?? ''; timer = window.setTimeout(step, ms + (rest(next) ? 0 : rest(ch)));
  };
  if (clock.speed) step(); else finish();
  return { done, skip: finish, stop: () => { clearTimeout(timer); end(); } };
}

/** 말하는 박자에 맞춰 그림이 아래를 붙인 채 통통 튄다. big은 말을 꺼낼 때 한 번 */
export function hop(e: Element | null, big = false): void {
  if (!e || calm()) return;
  if (big) tween(e, [{ transform: 'none' }, { transform: 'scale(1.09,.88)' }, { transform: 'translateY(-7%) scale(.94,1.1)' }, { transform: 'scale(1.04,.95)' }, { transform: 'none' }], 420);
  else tween(e, [{ transform: 'none' }, { transform: 'translateY(-2.5%) scale(.975,1.045)' }, { transform: 'none' }], 120);
}

export interface Speaker { id: string; name: string; pace: number; voice: Say }
/** 화면 아래의 큰 대사 상자. 한 번 누르면 문장이 다 나오고, 또 누르면 다음으로 넘어간다 */
export async function talkBox(scene: HTMLElement, who: Speaker, lines: readonly string[]): Promise<void> {
  if (!clock.speed || !lines.length) return;
  const veil = el('div', 'talk'), box = el('div', 'talk-box'), text = el('p'), face = bust(who.id), next = el('span', 'talk-next');
  box.append(el('b', 'talk-name', who.name), text, next); veil.append(face, box); veil.setAttribute('role', 'dialog'); scene.append(veil);
  let press: () => void = () => {}; const key = (e: KeyboardEvent) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); press(); } };
  veil.addEventListener('pointerdown', e => { e.stopPropagation(); press(); }); addEventListener('keydown', key);
  tween(box, [{ transform: 'translateY(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 200);
  for (const line of lines) {
    veil.classList.remove('wait'); hop(face, true); let n = 0;
    const t = typeOut(text, line, who.pace, (ch, rise) => { who.voice(ch, rise); if (n++ % 2 === 0) hop(face); });
    press = t.skip; await t.done; veil.classList.add('wait'); await new Promise<void>(r => (press = r));
  }
  removeEventListener('keydown', key); veil.remove();
}
