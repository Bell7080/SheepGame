// 진행: 시작 → 지도 → 칸 → 지도 … → 끝. 통합 스레드가 맡는다.
import { loadAtlas } from './art/portraits';
import { Sound } from './audio/sound';
import { Run } from './sim/run';
import { BattleView } from './view/battle';
import { clock } from './view/dom';
import { playEvent } from './view/events';
import { showMap } from './view/map';
import { announce, loadOpen } from './view/notebook';
import { rewards } from './view/reward';
import { Stage } from './view/stage';
import { ending, rules, title } from './view/title';

async function main(): Promise<void> {
  await loadAtlas();
  const st = new Stage(), snd = new Sound(); st.ready(); st.onSay = (ch, rise) => snd.murmur('sheep', ch, rise);
  for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, () => snd.unlock());
  st.root.append(snd.panel());
  const dbg: Record<string, unknown> = { st, snd, clock, Run, BattleView, playEvent, rewards, showMap }; (window as unknown as Record<string, unknown>).__game = dbg;
  let first = true, trip = 1; const known = loadOpen();
  for (;;) {
    snd.scene('title'); await title(st, trip, known); if (first) { await rules(st); first = false; }
    const run = new Run((dbg.seed as number) ?? (Date.now() & 0x7fffffff), known); dbg.run = run; run.trip = trip;
    // 나서기 전에 유물 셋 중 하나를 고른다
    snd.scene('gift', run.region); await playEvent(st, run, 'gift', snd, true);
    while (!run.done) {
      snd.scene('map', run.region);
      const n = run.enter(await showMap(st, run)); snd.ui('step'); snd.scene(n.kind, run.region);
      if (n.kind === 'battle' || n.kind === 'elite' || n.kind === 'boss') {
        const v = new BattleView(st, run, run.fight(n.kind), snd); dbg.battle = v; await v.play(); const loot = run.finish(v.b, n.kind); announce(st, run);
        // 이기면 보상 창에서 짚, 먹이 주기, 아이템을 고른다. 사나운 리더는 유물도 준다
        if (loot && !run.done) { snd.scene('feast', run.region); await rewards(st, run, loot, snd); }
      } else await playEvent(st, run, n.kind, snd);
      announce(st, run);
    }
    snd.scene(run.done === 'win' ? 'win' : 'lose'); await ending(st, run); trip = run.done === 'win' ? 1 : trip + 1;
  }
}
void main();
