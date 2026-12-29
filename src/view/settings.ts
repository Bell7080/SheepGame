// 오른쪽 위 톱니바퀴와 설정 창: 음량, 전체 화면, 튜토리얼 다시 하기, 게임 초기화, 타이틀로 나가기. 모양도 여기서 정한다.
import type { Sound } from '../audio/sound';
import { unlearn } from './guide';
import { saveOpen } from './notebook';
import type { Stage } from './stage';

const REDO = 'sheep-night.redo';
/** 설정에서 튜토리얼 다시 하기를 골라 새로 연 페이지인가. 한 번만 참이다 */
export const again = (): boolean => { try { const y = sessionStorage.getItem(REDO) === '1'; sessionStorage.removeItem(REDO); return y; } catch { return false; } };

const CSS = `
.snd{position:absolute;right:22px;top:24px;z-index:46;font-size:18px;color:var(--ink)}
.snd-b{position:relative;display:grid;place-items:center;width:48px;height:48px;margin-left:auto;padding:0;border:0;background:url(ui/round.png) center/100% 100% no-repeat;cursor:pointer}
.snd-b:hover{filter:brightness(1.08)}
.snd-b i{width:32px;height:32px;background:url(ui/gear.png) center/contain no-repeat;transition:rotate .25s}.snd-b:hover i,.snd.on .snd-b i{rotate:45deg}
.snd-p{display:none;margin-top:10px;width:264px;padding:27px 20px 18px;border-style:solid;border-width:4px}
.snd.on .snd-p{display:grid;gap:11px}
.snd-p h3{margin:0;font-weight:400;font-size:20px;line-height:26px;text-align:center}.snd-p button.sure{color:#c3272f}.snd-p button[data-do=home]{margin-top:6px;padding:12px 12px 3px;color:#fff;-webkit-text-stroke:5px #1c1418;paint-order:stroke fill}.snd-p button[data-do=home].sure{color:#ffe27a}.snd-p [hidden]{display:none}
.snd-p label{display:grid;grid-template-columns:62px 1fr;align-items:center;gap:10px}
.snd-p input[type=range]{width:100%;height:24px;margin:0;accent-color:#d98a1d;cursor:pointer}
.snd-p button{font:inherit;color:var(--ink);border-style:solid;border-width:3px;padding:2px 12px 9px;cursor:pointer}`;

export function settings(st: Stage, snd: Sound): HTMLElement {
  if (!document.getElementById('snd-css')) { const c = document.createElement('style'); c.id = 'snd-css'; c.textContent = CSS; document.head.append(c); }
  const e = document.createElement('div'); e.className = 'snd';
  e.innerHTML = `<button class="snd-b" aria-label="설정" aria-expanded="false"><i></i></button>
<div class="snd-p"><h3>설정</h3><label>배경음<input type="range" min="0" max="100" data-k="music"></label><label>효과음<input type="range" min="0" max="100" data-k="sfx"></label><button class="snd-m"></button><button data-do="full"></button><button data-do="redo"></button><button data-do="wipe"></button><button data-do="home"></button></div>`;
  const open = e.querySelector<HTMLButtonElement>('.snd-b')!, mute = e.querySelector<HTMLButtonElement>('.snd-m')!, bars = [...e.querySelectorAll<HTMLInputElement>('input')];
  const show = () => {
    const x = snd.mix; mute.textContent = x.mute ? '소리 켜기' : '소리 끄기';
    for (const b of bars) b.value = String(Math.round(x[b.dataset.k as 'music' | 'sfx'] * 100));
  };
  const root = document.documentElement, all = [...e.querySelectorAll<HTMLButtonElement>('[data-do]')];
  const NAMES: Record<string, string> = { redo: '튜토리얼 다시 하기', wipe: '게임 초기화', home: '타이틀로 나가기' };
  /** 단추를 처음 모습으로. 타이틀에서는 타이틀로 나가기를, 전체 화면이 안 되는 기기에서는 전체 화면을 감춘다 */
  const reset = () => { for (const b of all) { const k = b.dataset.do!; b.classList.remove('sure'); b.textContent = NAMES[k] ?? (document.fullscreenElement ? '창으로 보기' : '전체 화면'); b.hidden = k === 'home' ? st.root.dataset.scene === 'title' : k === 'full' && !document.fullscreenEnabled; } };
  const act: Record<string, () => void> = {
    full: () => { void (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen()).catch(() => {}); },
    redo: () => { try { sessionStorage.setItem(REDO, '1'); } catch { unlearn(); } location.reload(); },
    wipe: () => { unlearn(); saveOpen(new Set()); location.reload(); },
    home: () => location.reload(),
  };
  // 하던 판이 사라지는 일은 한 번 더 눌러야 한다
  for (const b of all) b.addEventListener('click', () => { const k = b.dataset.do!; if (k === 'full' || b.classList.contains('sure') || (k === 'redo' && st.root.dataset.scene === 'title')) { act[k](); return; } reset(); b.classList.add('sure'); b.textContent = k === 'wipe' ? '기록이 지워져요. 한 번 더!' : '이 판이 사라져요. 한 번 더!'; });
  document.addEventListener('fullscreenchange', reset);
  const toggle = (on: boolean) => { if (on) reset(); e.classList.toggle('on', on); open.setAttribute('aria-expanded', String(on)); };
  open.addEventListener('click', () => toggle(!e.classList.contains('on')));
  mute.addEventListener('click', () => { snd.setMix({ mute: !snd.mix.mute }); show(); });
  for (const b of bars) {
    b.addEventListener('input', () => { snd.setMix({ [b.dataset.k!]: Number(b.value) / 100, mute: false }); show(); });
    b.addEventListener('change', () => { if (b.dataset.k === 'sfx') snd.ui('baa'); });
  }
  // 바깥을 누르거나 Esc를 누르면 닫힌다
  addEventListener('pointerdown', ev => { if (!e.contains(ev.target as Node)) toggle(false); });
  addEventListener('keydown', ev => { if (ev.key === 'Escape') toggle(false); });
  show(); return e;
}
