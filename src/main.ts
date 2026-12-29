// 진행: 시작 → 지도 → 칸 → 지도 … → 끝. 통합 스레드가 맡는다.
import { loadAtlas } from './art/portraits';
import { preloadUi } from './art/ui';
import { Sound } from './audio/sound';
import { makeCard } from './sim/cards';
import { Run } from './sim/run';
import { BattleView } from './view/battle';
import { LESSON_ITEMS, lesson } from './sim/lesson';
import { loadCut, playCut } from './view/cutscene';
import { clock } from './view/dom';
import { Duel } from './view/duel';
import { cardEl, handEl, peekEl, unitEl } from './view/card';
import { playEvent } from './view/events';
import { still } from './view/finisher';
import { talkBox } from './view/talk';
import { Coach, learn, learned } from './view/guide';
import { showMap } from './view/map';
import { campfireStill } from './view/campfire';
import { meadowStill } from './view/meadow';
import { announce, loadOpen } from './view/notebook';
import { rewards } from './view/reward';
import { again, settings } from './view/settings';
import { Stage } from './view/stage';
import { ending, title } from './view/title';

async function main(): Promise<void> {
  await loadAtlas();
  preloadUi(); const st = new Stage(), snd = new Sound(); st.ready(); st.onSay = beat => snd.murmur('sheep', beat);
  for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, () => snd.unlock());
  st.root.append(settings(st, snd));
  const dbg: Record<string, unknown> = { st, snd, clock, Run, BattleView, playEvent, rewards, showMap, still, talkBox, meadowStill, campfireStill, ending, Duel, card: makeCard, forms: { cardEl, handEl, peekEl, unitEl } }; (window as unknown as Record<string, unknown>).__game = dbg;
  let told = false; loadCut('intro');
  let trip = 1; const known = loadOpen();
  // 튜토리얼 판. 처음 나설 때 한 번 거치고, 시작 화면에서 다시 할 수 있다. 모험과는 이어지지 않는다
  const practice = async (): Promise<void> => { snd.scene('battle', 0); const run = new Run(1); run.items = [...LESSON_ITEMS]; const v = new BattleView(st, run, lesson(), snd, new Coach()); dbg.battle = v; await v.play(); learn(); };
  if (again()) await practice();
  for (;;) {
    snd.scene('title'); while (await title(st, trip, known) === 'lesson') { await practice(); snd.scene('title'); }
    // 시작 이야기는 페이지를 열고 처음 나설 때 한 번
    if (!told) { told = true; await playCut(st, snd, 'intro'); }
    if (!learned()) await practice();
    const run = new Run((dbg.seed as number) ?? (Date.now() & 0x7fffffff), known); dbg.run = run; run.trip = trip;
    // 나서기 전에 유물 셋 중 하나를 고른다
    snd.scene('gift', run.region); await playEvent(st, run, 'gift', snd, true);
    while (!run.done) {
      snd.scene('map', run.region);
      const n = run.enter(await showMap(st, run)); snd.ui('step'); snd.scene(n.kind, run.region);
      if (n.kind === 'boss') loadCut('ending');
      if (n.kind === 'battle' || n.kind === 'elite' || n.kind === 'boss') {
        const v = new BattleView(st, run, run.fight(n.kind), snd); dbg.battle = v; await v.play(); const loot = run.finish(v.b, n.kind); announce(st, run);
        // 이기면 보상 창에서 짚, 먹이 주기, 아이템을 고른다. 사나운 리더는 유물도 준다
        if (loot && !run.done) { snd.scene('feast', run.region); await rewards(st, run, loot, snd); }
      } else await playEvent(st, run, n.kind, snd);
      announce(st, run);
    }
    if (run.done === 'win') await playCut(st, snd, 'ending');
    snd.scene(run.done === 'win' ? 'win' : 'lose'); await ending(st, run); trip = run.done === 'win' ? 1 : trip + 1;
  }
}
void main();
