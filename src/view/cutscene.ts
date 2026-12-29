// 컷씬 영상. 무대를 검게 덮고 틀며, 오른쪽 아래 단추나 Esc로 건너뛴다. 영상은 art-src/cut/에서 빌드할 때 dist/cut/으로 옮긴다.
import type { Sound } from '../audio/sound';
import { anim, button, clock, el } from './dom';
import type { Stage } from './stage';

export type CutName = 'intro' | 'ending';
/** 이만큼 기다려도 첫 화면이 안 나오면 건너뛴다(ms) */
const PATIENCE = 9000;
const ready = new Map<CutName, HTMLVideoElement>();

/** 미리 받아 둔다. 여러 번 불러도 된다 */
export function loadCut(name: CutName): HTMLVideoElement {
  let v = ready.get(name); if (v) return v;
  v = document.createElement('video'); v.src = `cut/${name}.mp4`; v.preload = 'auto'; v.playsInline = true; v.load(); ready.set(name, v); return v;
}

/** 끝까지 보거나 건너뛰면 끝난다. 그 뒤 잠깐 검은 화면이 남아 있다가, 다음 장면이 스르륵 드러난다 */
export async function playCut(st: Stage, snd: Sound, name: CutName): Promise<void> {
  if (!clock.speed) return;
  const v = loadCut(name), box = el('div', 'cutscene'); ready.delete(name);
  let end = (): void => {}; const over = new Promise<void>(r => (end = r));
  const skip = button('건너뛰기', 'small cut-skip', () => end()), key = (e: KeyboardEvent) => { if (e.key === 'Escape') end(); };
  const loud = () => { v.volume = snd.mix.mute ? 0 : Math.min(1, (snd.mix.music + snd.mix.sfx) / 1.4); }, away = () => { if (document.hidden) v.pause(); else void v.play().catch(() => {}); };
  let late = window.setTimeout(end, PATIENCE); v.addEventListener('playing', () => clearTimeout(late), { once: true });
  v.addEventListener('ended', end); v.addEventListener('error', end); if (v.error) end();
  addEventListener('keydown', key); document.addEventListener('visibilitychange', away);
  loud(); snd.away(true); box.append(v, skip); st.root.append(box); void anim(box, [{ opacity: 0 }, { opacity: 1 }], 250, { easing: 'linear' });
  // 소리 있는 재생을 막는 브라우저에서는 소리 없이라도 튼다
  v.play().catch(() => { v.muted = true; v.play().catch(end); });
  await over;
  clearTimeout(late); removeEventListener('keydown', key); document.removeEventListener('visibilitychange', away); skip.remove();
  if (!v.ended && !v.error) { const from = v.volume; for (let i = 7; i >= 0; i--) { v.volume = (from * i) / 8; v.style.opacity = String(i / 8); await new Promise(r => setTimeout(r, 45)); } }
  v.pause(); v.remove(); v.removeAttribute('src'); v.load(); box.classList.add('gone');
  void (async () => { await new Promise(r => setTimeout(r, 420)); snd.away(false); await anim(box, [{ opacity: 1 }, { opacity: 0 }], 800, { easing: 'ease-in-out', fill: 'forwards' }); box.remove(); })();
}
