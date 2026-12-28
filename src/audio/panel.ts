// 음량 단추와 조절판. 모양도 여기서 정한다.
import type { Sound } from './sound';

const CSS = `
.snd{position:absolute;right:24px;top:66px;z-index:46;font-size:18px;color:var(--ink)}
.snd-b{display:grid;place-items:center;width:44px;height:44px;margin-left:auto;padding:0;border-radius:50%;border:4px solid var(--ink);background:var(--paper2);box-shadow:0 4px 0 #2a1020;cursor:pointer}
.snd-b:hover{filter:brightness(1.08)}
.snd-b svg{width:26px;height:26px;fill:var(--ink);stroke:var(--ink);stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}.snd-b .w{fill:none}
.snd-b .x{display:none;fill:none}.snd.off .x{display:block}.snd.off .w{display:none}
.snd-p{display:none;margin-top:10px;width:250px;padding:16px 18px;border-radius:18px;border:4px solid var(--ink);background:var(--paper);box-shadow:0 6px 0 #2a1020}
.snd.on .snd-p{display:grid;gap:14px}
.snd-p label{display:grid;grid-template-columns:62px 1fr;align-items:center;gap:10px}
.snd-p input[type=range]{width:100%;height:24px;margin:0;accent-color:#d98a1d;cursor:pointer}
.snd-p button{font:inherit;color:var(--ink);background:var(--gold);border:3px solid var(--ink);border-radius:12px;padding:5px 12px;cursor:pointer}`;

export function soundPanel(snd: Sound): HTMLElement {
  if (!document.getElementById('snd-css')) { const c = document.createElement('style'); c.id = 'snd-css'; c.textContent = CSS; document.head.append(c); }
  const e = document.createElement('div'); e.className = 'snd';
  e.innerHTML = `<button class="snd-b" aria-label="소리 조절" aria-expanded="false"><svg viewBox="0 0 24 24"><path d="M3 9.5h4l5-4v13l-5-4H3z"/><path class="w" d="M15.5 9c1.4 1.8 1.4 4.2 0 6M18.3 6.5c2.9 3.2 2.9 7.8 0 11"/><path class="x" d="M16 9.5l5 5M21 9.5l-5 5"/></svg></button>
<div class="snd-p"><label>배경음<input type="range" min="0" max="100" data-k="music"></label><label>효과음<input type="range" min="0" max="100" data-k="sfx"></label><button class="snd-m"></button></div>`;
  const open = e.querySelector<HTMLButtonElement>('.snd-b')!, mute = e.querySelector<HTMLButtonElement>('.snd-m')!, bars = [...e.querySelectorAll<HTMLInputElement>('input')];
  const show = () => {
    const x = snd.mix; e.classList.toggle('off', x.mute || (!x.music && !x.sfx)); mute.textContent = x.mute ? '소리 켜기' : '모두 끄기';
    for (const b of bars) b.value = String(Math.round(x[b.dataset.k as 'music' | 'sfx'] * 100));
  };
  const toggle = (on: boolean) => { e.classList.toggle('on', on); open.setAttribute('aria-expanded', String(on)); };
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
