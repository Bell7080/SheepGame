// 시작, 결과, 규칙 안내.
import type { Run } from '../sim/run';
import { BACKDROPS } from '../art/backdrops';
import { icon } from '../art/icons';
import { face, piece, plump, portrait } from '../art/portraits';
import { CARDS } from '../sim/cards';
import { UNLOCKS } from '../sim/unlock';
import { button, el } from './dom';
import { resetGuide } from './guide';
import { pick, review, DONE, LOSE, REDO } from './lines';
import { notebook, openCount } from './notebook';
import type { Stage } from './stage';

/** 배달 수칙: 그림 넷이 한 차례의 흐름이다. 자세한 것은 첫 전투에서 아기 양이 알려 준다 */
const RULES: [() => HTMLElement, string, string][] = [
  [() => { const e = el('i'); for (const id of ['i_yam', 'i_corn', 'i_potato']) e.append(piece(id, 92)); return e; }, '굴린다', '주사위로 간식 받기'],
  [() => portrait('lamb'), '부른다', '간식 주고 양 세우기'],
  [() => el('i', '', icon('bell')), '종 친다', '왼쪽 양부터 돌격!'],
  [() => face('king'), '이긴다', '적 리더 체력을 0으로'],
];
export function rules(st: Stage): Promise<void> {
  return new Promise(done => {
    const o = el('div', 'overlay rules', '<h2>한 차례는 이렇게</h2>'), row = el('div', 'steps');
    RULES.forEach(([art, name, text], i) => { const e = el('div', 'step'); e.style.setProperty('--i', String(i)); const pic = el('div', 'step-pic'); pic.append(art()); e.append(pic, el('b', '', name), el('p', '', text)); row.append(e); });
    o.append(row, button('배달 시작', '', () => { o.remove(); done(); })); st.root.append(o);
  });
}
/** trip: 몇 번째 배달인지. 한 번 꺾였다면 바로 다시 나설 수 있게 말을 바꾼다 */
export async function title(st: Stage, trip = 1, known: ReadonlySet<string> = new Set()): Promise<void> {
  const s = await st.swap('title'); st.region(0); st.mood('calm'); st.hud(null); st.say('');
  return new Promise(done => {
    const yard = el('div', 'yard'); yard.style.backgroundImage = `url(${BACKDROPS.title})`;
    const row = el('div', 'menu'); row.append(button(trip > 1 ? `${trip}번째 배달 나가기` : '배달 나가기', 'start', done), button('규칙 보기', '', () => { resetGuide(); void rules(st); }), button(`양 수첩 ${openCount(known)}`, '', () => notebook(st, known)));
    const logo = el('div', 'logo', `<h1 class="sr">중꺾양</h1><p>${trip > 1 ? pick(REDO) : '중요한 건 꺾이지 않는 양 배달'}</p>`); logo.prepend(piece('q_logo', 640)); s.append(yard, logo, row);
  });
}
export async function ending(st: Stage, run: Run): Promise<void> {
  const win = run.done === 'win', s = await st.swap(win ? 'ending dawn' : 'ending dark'); st.hud(null); st.mood(win ? 'kind' : 'sad');
  const fed = run.deck.reduce((n, c) => n + c.fed[0] + c.fed[1] + c.fed[2], 0), stars = Math.max(3, Math.min(5, 3 + Math.round((run.hp / run.maxHp) * 2)));
  st.say(pick(win ? DONE : LOSE));
  const herd = el('div', 'herd'); run.deck.slice(0, 12).forEach((c, i) => { const p = plump(c.id, c.fed); p.style.setProperty('--d', `${(i % 4) * 0.17}s`); herd.append(p); });
  const stat = (v: number | string, k: string) => `<span><b>${v}</b>${k}</span>`;
  const board = el('div', 'stats', stat(run.deck.length + '마리', win ? '배달한 양' : '기다리는 양') + stat(fed + '번', '먹인 특식') + stat(run.trip + '번째', win ? '만에 도착' : '배달에서 꺾임'));
  const note = win ? [el('p', 'review', `<b>${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}</b> ${review(fed)}`)] : [];
  const left = UNLOCKS.filter(u => !run.known.has(u.id)), hint = left[run.trip % Math.max(1, left.length)];
  const news = run.opened.length ? el('p', 'review', `새로 열린 양: ${run.opened.map(id => CARDS[id].name).join(', ')}`) : hint ? el('p', 'aside', `아직 못 만난 양이 있다: ${hint.text}`) : '';
  return new Promise(done => s.append(el('div', 'logo', `<h1>${win ? '배달 완료' : '꺾였다'}</h1>`), herd, ...note, news, board, button(win ? '다음 배달' : '그래도 다시 일어난다', 'start', done)));
}
