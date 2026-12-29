// 시작과 결과.
import type { Run } from '../sim/run';
import { piece, plump, portrait, shadow, stand, fatness } from '../art/portraits';
import { CARDS } from '../sim/cards';
import { UNLOCKS } from '../sim/unlock';
import { button, el } from './dom';
import { pick, review, DONE, LOSE, REDO } from './lines';
import { notebook, openCount } from './notebook';
import { preload, scenery } from './scenery';
import type { Stage } from './stage';

/** 시작 화면에 서 있는 양과 들짐승: 이름, 발 자리 x·y, 폭, 좌우 뒤집기 */
const CAST: readonly [string, number, number, number, boolean][] = [['dazed', 300, 610, 190, false], ['lamb', 180, 560, 130, false], ['crow', 900, 470, 110, true], ['wolf', 1130, 620, 210, true], ['fox', 930, 650, 170, true]];

/** trip: 몇 번째 배달인지. 한 번 꺾였다면 바로 다시 나설 수 있게 말을 바꾼다. 튜토리얼을 고르면 'lesson' */
export async function title(st: Stage, trip = 1, known: ReadonlySet<string> = new Set()): Promise<'go' | 'lesson'> {
  const s = await st.swap('title'); st.region(0); st.mood('calm'); st.hud(null); st.say('');
  return new Promise(done => {
    preload('night', 'shop'); const yard = el('div', 'yard'); yard.append(scenery('title'), ...CAST.map(([id, x, y, w, flip]) => { const e = el('div', 'actor'); e.style.cssText = `left:${x}px;top:${y}px;scale:${flip ? -w / 126 : w / 126} ${w / 126}`; e.append(shadow(id), portrait(id)); return e; }));
    const row = el('div', 'menu'); row.append(button(trip > 1 ? `${trip}번째 배달 나가기` : '배달 나가기', 'start', () => done('go')), button('튜토리얼', '', () => done('lesson')), button(`양 수첩 ${openCount(known)}`, '', () => notebook(st, known)));
    const logo = el('div', 'logo', `<h1 class="sr">중꺾양</h1><p>${trip > 1 ? pick(REDO) : '중요한 건 꺾이지 않는 양 배달'}</p>`); logo.prepend(piece('q_logo', 640)); s.append(yard, logo, row);
  });
}
export async function ending(st: Stage, run: Run): Promise<void> {
  const win = run.done === 'win', s = await st.swap(win ? 'ending dawn' : 'ending dark'); st.hud(null); st.mood(win ? 'kind' : 'sad'); if (win) st.sky('dawn');
  const fed = run.deck.reduce((n, c) => n + c.fed[0] + c.fed[1] + c.fed[2], 0), stars = Math.max(3, Math.min(5, 3 + Math.round((run.hp / run.maxHp) * 2)));
  st.say(pick(win ? DONE : LOSE));
  const herd = el('div', 'herd'); run.deck.slice(0, 12).forEach((c, i) => { const p = plump(c.id, c.fed); p.style.setProperty('--d', `${(i % 4) * 0.17}s`); herd.append(stand(c.id, p, fatness(c.fed))); });
  const stat = (v: number | string, k: string) => `<span><b>${v}</b>${k}</span>`;
  const board = el('div', 'stats', stat(run.deck.length + '마리', win ? '배달한 양' : '기다리는 양') + stat(fed + '번', '먹인 특식') + stat(run.trip + '번째', win ? '만에 도착' : '배달에서 꺾임'));
  const note = win ? [el('p', 'review', `<b>${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}</b> ${review(fed)}`)] : [];
  const left = UNLOCKS.filter(u => !run.known.has(u.id)), hint = left[run.trip % Math.max(1, left.length)];
  const news = run.opened.length ? el('p', 'review', `새로 열린 양: ${run.opened.map(id => CARDS[id].name).join(', ')}`) : hint ? el('p', 'aside', `아직 못 만난 양이 있다: ${hint.text}`) : '';
  return new Promise(done => s.append(el('div', 'logo', `<h1>${win ? '배달 완료' : '꺾였다'}</h1>`), herd, ...note, news, board, button(win ? '다음 배달' : '그래도 다시 일어난다', 'start', done)));
}
