// 화면 공용 도구.
import { PAINTED, icon, type IconId } from '../art/icons';
export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
/** 점검할 때 0으로 두면 연출을 건너뛴다. */
export const clock = { speed: 1 };
export const wait = (ms: number): Promise<void> => (clock.speed ? new Promise(r => setTimeout(r, ms / clock.speed)) : Promise.resolve());
export function button(label: string, cls = '', on?: () => void): HTMLButtonElement { const b = el('button', 'btn ' + cls, label); if (on) b.addEventListener('click', on); return b; }
export async function anim(e: Element, frames: Keyframe[], ms: number, o: KeyframeAnimationOptions = {}): Promise<void> {
  if (!clock.speed) return;
  await e.animate(frames, { duration: ms / clock.speed, easing: 'cubic-bezier(.3,1.4,.5,1)', ...o }).finished.catch(() => undefined);
}
/** 멈췄다 이을 수 있는 움직임. 연출을 건너뛸 때(speed 0)는 null. */
export function tween(e: Element, frames: Keyframe[], ms: number, o: KeyframeAnimationOptions = {}): Animation | null {
  return clock.speed ? e.animate(frames, { duration: ms / clock.speed, easing: 'ease-out', ...o }) : null;
}
export const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Bit { k: 'puff' | 'star' | 'boom' | 'slash' | 'line'; x: number; y: number; vx: number; vy: number; g: number; r: number; t: number; max: number; a: number; va: number; col: string }
const INK = '#141014';
/** 무대 위 파티클. 팀 그림처럼 새까만 굵은 선과 단색으로 그리고, 각도를 뚝뚝 끊어 손으로 넘긴 낙서처럼 보이며, 조각이 없으면 멈춘다. */
export class Fx {
  readonly el = el('canvas', 'fx');
  private readonly g: CanvasRenderingContext2D;
  private bits: Bit[] = []; private last = 0;
  constructor() { this.el.width = 1280; this.el.height = 720; this.g = this.el.getContext('2d')!; }
  private add(b: Partial<Bit> & Pick<Bit, 'k' | 'x' | 'y' | 'r' | 'max' | 'col'>): void {
    if (!clock.speed) return;
    if (!this.bits.length) { this.last = performance.now(); requestAnimationFrame(this.step); }
    this.bits.push({ vx: 0, vy: 0, g: 0, t: 0, a: 0, va: 0, ...b });
  }
  /** 털 뭉치나 먼지가 사방으로 흩어진다. */
  puff(x: number, y: number, n: number, col: string, o: { speed?: number; r?: number; up?: number; g?: number; flat?: number } = {}): void {
    if (calm()) n = Math.min(n, 4);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + Math.random() * 0.7, v = (o.speed ?? 220) * (0.45 + Math.random() * 0.75);
      this.add({ k: 'puff', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * (o.flat ?? 1) - (o.up ?? 40), g: o.g ?? 160, r: (o.r ?? 13) * (0.55 + Math.random() * 0.7), max: 0.42 + Math.random() * 0.3, col });
    }
  }
  stars(x: number, y: number, n: number, col = '#ffcf66', speed = 330): void {
    if (calm()) n = Math.min(n, 3);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = speed * (0.4 + Math.random() * 0.8); this.add({ k: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, g: 620, r: 9 + Math.random() * 8, max: 0.5 + Math.random() * 0.35, a, va: 6 - Math.random() * 12, col }); }
  }
  /** 맞는 순간의 뾰족한 폭발 */
  boom(x: number, y: number, r: number, col = '#fff3e2'): void { this.add({ k: 'boom', x, y, r, max: 0.28, a: Math.random() * 6, col }); }
  /** 달린 자리에 남는 만화 속도선. from에서 to 쪽으로 */
  streak(from: { x: number; y: number }, to: { x: number; y: number }, n: number): void {
    if (calm()) return; const a = Math.atan2(to.y - from.y, to.x - from.x), d = Math.hypot(to.x - from.x, to.y - from.y);
    for (let i = 0; i < n; i++) { const s = (i - (n - 1) / 2) * 26, k = Math.random() * 0.22 - 0.06; this.add({ k: 'line', x: from.x + Math.cos(a) * d * k - Math.sin(a) * s, y: from.y + Math.sin(a) * d * k + Math.cos(a) * s, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, r: 26 + Math.random() * 26, max: 0.24 + Math.random() * 0.1, a, col: '#fff' }); }
  }
  /** 부딪힌 자리에서 사방으로 뻗는 짧은 선 */
  clash(x: number, y: number, r: number, n: number): void {
    if (calm()) return; const o = Math.random();
    for (let i = 0; i < n; i++) { const a = ((i + o) / n) * 6.283; this.add({ k: 'line', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, r: 11 + (i % 2) * 8, max: 0.26, a, col: '#ffe45c' }); }
  }
  /** 들짐승의 발톱 자국 세 줄 */
  slash(x: number, y: number, r: number): void { this.add({ k: 'slash', x, y, r, max: 0.3, a: -0.5 + Math.random() * 0.3, col: '#fff3e2' }); }
  private readonly step = (now: number): void => {
    const g = this.g, dt = Math.max(0, Math.min(0.05, (now - this.last) / 1000)) * (clock.speed || 1); this.last = now; g.clearRect(0, 0, 1280, 720);
    this.bits = this.bits.filter(b => (b.t += dt) < b.max);
    for (const b of this.bits) {
      const k = b.t / b.max; b.vy += b.g * dt; b.vx *= 1 - 2.4 * dt; b.vy *= 1 - 1.2 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
      g.save(); g.translate(b.x, b.y); g.rotate(b.k === 'line' ? b.a : Math.round(b.a * 5) / 5); g.fillStyle = b.col; g.strokeStyle = INK; g.lineWidth = 3.5; g.lineJoin = 'round'; g.beginPath();
      if (b.k === 'puff') { const r = b.r * (k < 0.25 ? 0.6 + k * 1.6 : (1 - k) * 1.33); for (let i = 0; i < 5; i++) { const q = i * 1.2566; g.arc(Math.cos(q) * r * 0.62, Math.sin(q) * r * 0.62, r * 0.52, q - 1.05, q + 1.05); } g.closePath(); }
      else if (b.k === 'star') { const r = b.r * (1 - k * k); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.48 : r; g.lineTo(Math.cos(i * 0.6283) * q, Math.sin(i * 0.6283) * q); } g.closePath(); }
      else if (b.k === 'line') { const l = b.r * (1 - k * 0.7), w = 5 * (1 - k); g.moveTo(-l, 0); g.quadraticCurveTo(0, -w, l, 0); g.quadraticCurveTo(0, w, -l, 0); }
      else if (b.k === 'boom') { const r = b.r * (0.55 + 0.6 * Math.sqrt(k)); g.globalAlpha = k > 0.6 ? (1 - k) * 2.5 : 1; g.lineWidth = 5; for (let i = 0; i < 18; i++) { const q = i % 2 ? r * 0.58 : r * (i % 4 ? 0.84 : 1.1); g.lineTo(Math.cos(i * 0.349) * q, Math.sin(i * 0.349) * q); } g.closePath(); }
      else { const l = Math.min(1, k * 3.2), w = 11 * (1 - k); g.lineWidth = 4; for (const s of [-1, 0, 1]) { const x = s * b.r * 0.42, a = -b.r * (s ? 0.8 : 1), z = a + 2 * -a * l; g.moveTo(x, a); g.quadraticCurveTo(x + w + 7, (a + z) / 2, x, z); g.quadraticCurveTo(x + 7 - w, (a + z) / 2, x, a); } }
      g.stroke(); g.fill(); if (b.k === 'boom') { g.scale(0.55, 0.55); g.fillStyle = '#fff'; g.fill(); } g.restore();
    }
    if (this.bits.length && this.el.isConnected) requestAnimationFrame(this.step); else { this.bits = []; g.clearRect(0, 0, 1280, 720); }
  };
}

/** 설명 상자의 글: 큰 이름과 짧은 한 줄. tag는 이름 옆의 작은 표식 */
/** 점이 찍힌 하얀 주사위 그림 */
const PIPS: readonly (readonly [number, number][])[] = [[], [[12, 12]], [[8, 16], [16, 8]], [[7.2, 16.8], [12, 12], [16.8, 7.2]], [[8, 8], [16, 8], [8, 16], [16, 16]], [[7.4, 7.4], [16.6, 7.4], [12, 12], [7.4, 16.6], [16.6, 16.6]], [[8, 7], [16, 7], [8, 12], [16, 12], [8, 17], [16, 17]]];
const dots = (n: number): string => PIPS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${n === 1 ? 3.2 : n > 4 ? 2.1 : 2.5}"/>`).join('');
const pipDie = (n: number, kind: string, same = 0): string => `<svg class="pd${kind}" viewBox="0 0 24 24" role="img" aria-label="${same ? '같은 눈' : n}"${same ? ` data-same="${same}"` : ''}><rect x="2" y="2" width="20" height="20" rx="5.5"/><g>${dots(n)}</g></svg>`;
/** '같은 눈' 그림이 차례로 보여 줄 면. 2와 3은 짝이 되는 주사위 수. 가진 주사위로 실제로 맞출 수 있는 면만 든다 */
const pairs: Record<number, readonly number[]> = { 2: [1, 2, 3], 3: [1, 2, 3] };
export function knowDice(dice: readonly (readonly number[])[]): void { for (const k of [2, 3]) { const can = [1, 2, 3, 4, 5, 6].filter(n => dice.filter(f => f.includes(n)).length >= k); pairs[k] = can.length ? can : [1, 2, 3]; } }
let beat = 0; const sameNow = (k: number): number => pairs[k][beat % pairs[k].length];
setInterval(() => { beat++; document.querySelectorAll<SVGElement>('.pd[data-same]').forEach(e => { e.querySelector('g')!.innerHTML = dots(sameNow(+e.dataset.same!)); }); }, 900);
const DYE: Record<string, string> = { 고구마: ' d0', 감자: ' d1', 옥수수: ' d2' };
/** 글 속에서 아이콘으로 바뀌는 말 */
const SIGN: Record<string, IconId> = { 공격력: 'power', 체력: 'hp', 고구마: 'snack0', 감자: 'snack1', 옥수수: 'snack2' };
/** 누르면 카드가 뜨는 이름과 그 하수인. '양'은 무엇이 나올지 몰라 뽑을 수 있는 양을 모두 보여 준다(ANY). 그림은 portraits의 paintIcons가 오려 둔다 */
export const ANY = '*';
const WHO: Record<string, { id: string; face: string }> = { 양: { id: ANY, face: 'dazed' }, '아기 양': { id: 'lamb', face: 'lamb' }, 허수아비: { id: 'scarecrow', face: 'scarecrow' } };
const who = (name: string): string => { const w = WHO[name]; return `<span class="who" data-show="${w.id}" role="button"><img src="${PAINTED.get('u_' + w.face) ?? ''}" alt="" draggable="false">${name}</span>`; };
/** 글 속의 [3]을 주사위 그림으로 바꾼다. 같은 문단에서 앞서 어느 간식 주사위인지 말했으면 그 주사위 색으로, 아니면 하얗게. 붙어 있는 주사위와 조사는 줄이 갈리지 않게 묶는다 */
export function rich(text: string): string {
  let kind = ''; return text.replace(/\{([^}]+)\}((?: ?[+-]?\d+)?[^\s<{]*)|(피해를 \d+(?: 더)? 준다\.?)|(\d+)(?=마리|개|번|장|배|씩|,<br>)|<\/p>|\[[1-6=]\][^\s<]*/g, (w, name?: string, rest?: string, hit?: string, n?: string) => {
    if (hit) return `<span class="wi">${hit.replace(/\d+/, x => `<span class="n">${x}</span>`)}</span>`; if (n) return `<span class="n">${n}</span>`; if (w === '</p>') { kind = ''; return w; }
    if (name) { kind = DYE[name] ?? kind; const tail = rest!.replace(/[+-]?\d+/, x => `<span class="n">${x}</span>`); return `<span class="wi">${WHO[name] ? who(name) : `<i class="sg" role="img" aria-label="${name}">${icon(SIGN[name])}</i>`}${tail}</span>`; }
    return `<span class="pds">${w.replace(/\[([1-6=])\]/g, (_, n) => { const k = n === '=' ? w.split('[=]').length - 1 : 0; return pipDie(k ? sameNow(k) : +n, kind, k); })}</span>`;
  });
}
/** 그림을 넣을 수 없는 자리에 쓰는 글 */
export const plain = (text: string): string => text.replace(/[{}[\]]/g, '');
export const tip = (name: string, text = '', tag = ''): string => `<b>${name}</b>${tag}${text ? `<p>${rich(text)}</p>` : ''}`;
