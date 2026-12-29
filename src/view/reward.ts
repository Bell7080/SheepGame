// 이긴 뒤 보상 창. 목록에서 하나씩 눌러 받는다. 새 양, 먹이, 아이템은 고르는 창이 이어서 열리고, 고르지 않고 돌아오거나 남겨 두고 떠날 수도 있다.
import { CARDS, ITEMS, RELICS } from '../sim/cards';
import { MAX_ITEMS, type Run } from '../sim/run';
import type { ItemId, Loot } from '../sim/types';
import type { Sound } from '../audio/sound';
import { icon, type IconId } from '../art/icons';
import { anim, button, el, wait, plain, rich } from './dom';
import { feed, itemFace, pickCard, options, relicFace, type Option } from './events';
import type { Stage } from './stage';

interface Row { id: IconId; name: string; text: string; got?: string; take: () => Promise<string> }

export function rewards(st: Stage, run: Run, loot: Loot, snd: Sound): Promise<void> {
  return new Promise(done => {
    st.drawable = () => run.deck; const veil = el('div', 'spoils'), sheet = el('div', 'sheet'), list = el('div', 'spoil-list'), over = el('div', 'spoil-pick'), box = el('div', 'box'), title = el('h2'); let busy = false;
    over.append(title, box); over.hidden = true;
    /** 고르는 창을 열고, 끝나면 목록으로 돌아온다 */
    const open = async <T>(text: string, fn: () => Promise<T>): Promise<T> => { title.textContent = text; sheet.hidden = true; over.hidden = false; const r = await fn(); over.hidden = true; sheet.hidden = false; box.replaceChildren(); st.hint(''); return r; };
    /** 하나를 고르거나 back을 누른다. back이면 -1 */
    const choose = (face: Option[], back: string): Promise<number> => new Promise(pick => box.replaceChildren(options(face, 'row deal', pick), button(back, 'small', () => pick(-1))));
    const pack = async (id: ItemId): Promise<boolean> => {
      if (run.addItem(id)) return true; title.textContent = `배낭이 가득 찼다. ${ITEMS[id].name} 대신 버릴 아이템을 고르세요.`;
      const i = await choose(run.items.map(x => itemFace(x)), '취소'); if (i < 0) return false; run.swapItem(i, id); return true;
    };
    const rows: Row[] = [
      { id: 'hay', name: `짚 ${loot.hay}개`, text: '상점에서 쓰는 재화', take: async () => { run.hay += loot.hay; snd.ui('coin'); return '획득'; } },
      { id: 'recruit', name: '새 양', text: '3마리 중 1마리 영입', take: () => open('영입할 양을 고르세요', async () => { const c = await pickCard(st, box, loot.sheep, '건너뛰기'); if (!c) return ''; run.recruit(c); snd.ui('baa'); return CARDS[c.id].name; }) },
      { id: 'feast', name: '먹이 주기', text: '양 1마리를 강화한다', take: () => open('강화할 양을 고르세요', async () => ((await feed(st, run, box, snd, false, '건너뛰기')) ? '강화 완료' : '')) },
      { id: 'gift', name: '소모 아이템', text: `3개 중 1개 선택 (${run.items.length}/${MAX_ITEMS})`, take: () => open('하나만 고르세요', async () => { const i = await choose(loot.items.map(x => itemFace(x)), '건너뛰기'); if (i < 0 || !(await pack(loot.items[i]))) return ''; snd.ui('coin'); return ITEMS[loot.items[i]].name; }) },
    ];
    if (loot.relics.length) rows.push({ id: 'elite', name: '유물', text: '3개 중 1개 선택', take: () => open('하나만 고르세요', async () => { const i = await choose(loot.relics.map(x => relicFace(x)), '건너뛰기'); if (i < 0) return ''; const drew = run.addRelic(loot.relics[i]); snd.ui('coin'); return `${RELICS[loot.relics[i]].name}. ${plain(drew)}`; }) });
    // 짚은 안 눌러도 챙겨 간다. 깜빡해서 잃으면 억울하다
    const go = button('', 'leave', () => { if (busy) return; if (!rows[0].got) run.hay += loot.hay; veil.remove(); done(); });
    const draw = (): void => { const left = rows.slice(1).filter(r => !r.got).length; go.textContent = left ? '건너뛰고 지도로' : '지도로'; go.classList.toggle('quietly', left > 0); };
    rows.forEach((r, i) => {
      const b = button(`<i>${icon(r.id)}</i><span><b>${r.name}</b><small>${r.text}</small></span>`, 'spoil', () => void (async () => {
        if (busy || r.got) return; busy = true; const got = await r.take(); busy = false; st.hud(run); if (!got) return;
        r.got = got; b.disabled = true; b.querySelector('small')!.textContent = got; draw(); void anim(b, [{ transform: 'none' }, { transform: 'scale(1.04)' }, { transform: 'none' }], 220);
      })()); b.style.setProperty('--i', String(i)); list.append(b);
    });
    sheet.append(el('h2', '', '승리!')); if (loot.drew) sheet.append(el('p', 'drew', `${icon('marker')}${rich(loot.drew)}`)); sheet.append(list, go); veil.append(sheet, over); draw(); void wait(0).then(() => { st.hud(run); st.scene.append(veil); for (const r of ['marker', 'blanket'] as const) if (run.relics.includes(r)) st.proc(r); });
  });
}
