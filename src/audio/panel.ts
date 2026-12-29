// 음량 단추와 조절판. 모양도 여기서 정한다.
import type { Sound } from './sound';

const CSS = `
.snd{position:absolute;right:24px;top:66px;z-index:46;font-size:18px;color:var(--ink)}
.snd-b{position:relative;display:grid;place-items:center;width:48px;height:48px;margin-left:auto;padding:0;border:0;background:url(ui/round.png) center/100% 100% no-repeat;cursor:pointer}
.snd-b:hover{filter:brightness(1.08)}
.snd-b i{width:33px;height:27px;background:url(ui/sound.png) center/contain no-repeat}.snd.off .snd-b i{opacity:.45}
.snd.off .snd-b::after{content:"";position:absolute;left:8px;right:8px;top:22px;height:5px;border-radius:3px;background:#d8432f;rotate:-42deg}
.snd-p{display:none;margin-top:10px;width:250px;padding:32px 20px 18px;border-style:solid;border-width:4px}
.snd.on .snd-p{display:grid;gap:14px}
.snd-p label{display:grid;grid-template-columns:62px 1fr;align-items:center;gap:10px}
.snd-p input[type=range]{width:100%;height:24px;margin:0;accent-color:#d98a1d;cursor:pointer}
.snd-p button{font:inherit;color:var(--ink);border-style:solid;border-width:3px;padding:5px 12px;cursor:pointer}`;

export function soundPanel(snd: Sound): HTMLElement {
  if (!document.getElementById('snd-css')) { const c = document.createElement('style'); c.id = 'snd-css'; c.textContent = CSS; document.head.append(c); }
  const e = document.createElement('div'); e.className = 'snd';
  e.innerHTML = `<button class="snd-b" aria-label="소리 조절" aria-expanded="false"><i></i></button>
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
