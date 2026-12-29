// 시작 화면의 대결(응태). 양치기와 호랑이왕의 원화가 양쪽에서 달려들어 가운데서 한 번 부딪히고, 멀어져 노려보며 대기한다.
// 시작 컷씬의 마지막 장면처럼 화면이 부딪힌 자리에서 갈라져 오른쪽은 호랑이왕의 붉은 땅이 된다.
// 배경 층 사이에 끼운다: 뒤 배경 → 붉은 땅 → 두 사람(캔버스) → 앞 덤불.
import { clamp, lerp, type Act, type Rig } from '../rig/engine.js';
import { drawFx, ink, star } from '../rig/fx.js';
import { drop, holding, paint, puppet, type Puppet } from '../rig/live';
import { piece } from '../art/portraits';
import { calm, clock, el } from './dom';

const W = 1280, H = 720, INK = '#0d0b12';
/** 달려드는 시간(초) */
export const RUSH = 0.42;
/** 부딪힌 뒤의 때(초): 밀고 버티다가, 떨어져 대기 */
const T = { lock: 1.5, part: 2.2 };
/** 부딪히는 자리와, 화면을 가르는 금(위에서 아래로) */
const HIT = { x: 648, y: 426 }, CRACK: readonly [number, number][] = [[792, -30], [716, 118], [752, 146], [672, 300], [712, 330], [618, 486], [654, 512], [566, 750]];
/** 금이 사라지는 높이: 위 값보다 위는 안 보이고 아래 값부터 또렷하다 */
const FADE = [350, 440] as const;
/** 두 원화 모두 왼쪽을 보고 있어 양치기만 뒤집어 마주 세운다. 동작의 x와 각도는 원화 기준이라 음수가 앞(상대 쪽)이다 */
interface Spec { id: string; flip: 1 | -1; /** 머리 가운데: 노려볼 때, 맞붙을 때 */ rest: [number, number]; lock: [number, number]; s: number; acts: Record<string, Act> }
const BOY: Spec = { id: 'l_boy', flip: -1, rest: [246, 408], lock: [436, 424], s: 0.62, acts: {
  glare: { look: 0.6, keys: [{ t: 0, x: 'sulk' }, { t: 0.5, x: 'sulk', p: { 'chest.r': -3, 'head.r': -3, ax: -0.35 } }], hold: true },
  smash: { look: 0, keys: [{ t: 0, x: 'rage' }, { t: 0.13, e: 'in', x: 'rage', p: { 'chest.r': -10, 'head.r': -4, 'staff.r': -15, 'staff.x': -58, 'staff.y': -26, ax: -0.9 } }, { t: 0.5, p: { 'chest.r': -8, 'head.r': -5, 'staff.r': -7, 'staff.x': -44, 'staff.y': -14, ax: -0.8 } }], hold: true } } };
const KING: Spec = { id: 'l_king', flip: 1, rest: [1026, 402], lock: [864, 416], s: 0.66, acts: {
  glare: { look: 0.6, keys: [{ t: 0, x: 'sly' }, { t: 0.5, x: 'sly', p: { 'chest.r': -2, 'head.r': -6, 'head.y': -2, ax: -0.4, ay: 0.2 } }], hold: true },
  smash: { look: 0, keys: [{ t: 0, x: 'rage' }, { t: 0.13, e: 'in', x: 'rage', p: { 'chest.r': -11, 'head.r': -6, 'arms.y': -10, 'arms.sx': 1.1, 'arms.sy': 1.1, ax: -0.9 } }, { t: 0.5, p: { 'chest.r': -9, 'head.r': -6, 'arms.sx': 1.08, 'arms.sy': 1.08, ax: -0.8 } }], hold: true } } };

/** 한 사람을 그리는 칸. 머리가 칸 가운데에 온다. 화면 전체를 옮기지 않아 가볍다 */
const BOX = { w: 860, y: 170 };
const out = (k: number): number => 1 - (1 - clamp(k, 0, 1)) ** 3, io = (k: number): number => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const rnd = (i: number): number => { const v = Math.sin(i * 47.3 + 11.7) * 43758.5; return v - Math.floor(v); };
/** 낙서처럼 초당 여덟 번 바뀌는 떨림 */
const wob = (t: number, i: number, a: number): number => (rnd(Math.floor(t * 8) * 1.93 + i) * 2 - 1) * a;

export class Duel {
  readonly cv = el('canvas', 'duel'); readonly land = el('div', 'rival-land');
  /** 부딪히는 순간 불린다 */
  onHit: () => void = () => {};
  private readonly g = this.cv.getContext('2d')!; /** 화면이 크면 더 촘촘히 그린다. 위쪽 한계는 live.ts의 모아 그리는 캔버스 높이 */ private readonly k = clamp(Math.min(innerWidth / W, innerHeight / H) * devicePixelRatio, 1.5, 2); private folk: { o: Spec; p: Puppet | null }[] = []; private mark = ''; private stopped = false;
  constructor() { this.cv.width = W * this.k; this.cv.height = H * this.k; this.land.style.clipPath = 'polygon(100% 0,100% 0,100% 100%,100% 100%)'; }

  async load(): Promise<void> {
    this.folk = await Promise.all([KING, BOY].map(async o => { const p = await puppet(o.id, true); if (p) { Object.assign(p.rig.d.acts, o.acts); p.rig.flip = o.flip; p.rig.reach = 0.6; } return { o, p }; }));
  }
  /** 배경 층 사이에 끼우고 움직이기 시작한다 */
  async start(yard: HTMLElement): Promise<void> {
    await this.load(); if (!yard.isConnected || this.stopped) return this.stop();
    if (calm()) { this.play(RUSH + 3.2); return; }
    let t = 0, last = performance.now(), cost = 0;
    const step = (now: number): void => {
      if (!yard.isConnected || this.stopped) return this.stop(); requestAnimationFrame(step); if (document.hidden || holding() || document.querySelector('.cutscene')) { last = now; return; }
      // 초당 서른 번까지, 무거운 컴퓨터에서는 더 드물게. 부딪히는 동안은 조금 더 촘촘히
      if (now - last < Math.max(15, Math.min(90, cost * 1.8), t > RUSH + 1 && cost > 4 ? 30 : 0)) return; const dt = Math.min(0.06, (now - last) / 1000) * (clock.speed || 1); last = now; t += dt;
      const a = performance.now(); this.draw(t, dt); yard.style.transform = this.jolt(t); cost += (performance.now() - a - cost) * 0.1;
    };
    requestAnimationFrame(step);
  }
  stop(): void { this.stopped = true; for (const { p } of this.folk) if (p) drop(p.img); this.folk = []; }
  /** 처음부터 그 시각까지 돌려 한 장을 만든다 */
  play(at: number): void { for (let t = 1 / 30; t < at + 1e-6; t += 1 / 30) this.draw(t, 1 / 30, t < at - 1 / 30); }
  /** 화면이 받는 충격: 흔들림과 확 다가오는 배율 */
  jolt(t: number): string { const c = t < RUSH ? 9 : t - RUSH; if (c > 0.6) return ''; const j = (1 - c / 0.6) ** 2; return `translate(${(Math.sin(c * 92) * 11 * j).toFixed(1)}px,${(Math.cos(c * 78) * 9 * j).toFixed(1)}px) scale(${(1 + 0.06 * j).toFixed(4)})`; }

  private act(i: number, name: string): void { const r = this.folk[i]?.p?.rig; if (r) r.play(name, true); }
  /** 때가 바뀔 때 한 번씩 동작을 시킨다 */
  private cue(c: number): void {
    const m = c < 0 ? 'rush' : c < T.lock ? 'lock' : 'idle'; if (this.mark === m) return; this.mark = m;
    if (m === 'lock') this.onHit(); else for (const i of [0, 1]) this.act(i, m === 'rush' ? 'smash' : 'glare');
  }

  draw(t: number, dt: number, blind = false): void {
    const c = t - RUSH, g = this.g, K = this.k; this.cue(c);
    // near: 0은 대기하는 자리, 1은 맞붙은 자리
    const near = c < 0 ? lerp(-1.9, 1.06, clamp(t / RUSH, 0, 1) ** 2.4) : lerp(1.06 - 0.3 * out(c / 0.16) + 0.22 * io((c - 0.18) / 0.4), 0, out((c - T.lock) / (T.part - T.lock)));
    if (blind) { for (const f of this.folk) if (f.p) this.move(f.p, f.o, near, c, t, dt); return; }
    g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, W, H); this.split(t, c);
    const burst = c >= 0 ? clamp(1 - c / 0.75, 0, 1) : 0; if (burst || c < 0) this.rays(t, burst ? 90 + (1 - burst) * 260 : 420, 64, burst || 0.8);
    for (const f of this.folk) this.person(f, near, c, t, dt);
    if (c >= 0 && c < T.lock + 0.1) this.clash(t, c);
    if (c >= 0 && c < 0.07) { g.fillStyle = `rgba(255,255,255,${0.85 * (1 - c / 0.07)})`; g.fillRect(0, 0, W, H); }
  }
  private move(p: Puppet, o: Spec, near: number, c: number, t: number, dt: number): [number, number] {
    const K = this.k, r = p.rig, H0 = r.d.head!, push = c > 0.3 && c < T.lock ? Math.sin(t * 46 + o.flip) * 1.6 + Math.sin(t * 5.2) * 7 : 0, x = lerp(o.rest[0], o.lock[0], near) + push, y = lerp(o.rest[1], o.lock[1], clamp(near, 0, 1)), s = o.s * (1 + 0.04 * clamp(near, 0, 1));
    r.scale = s * K; r.pos = [(BOX.w / 2 - H0.x * s * r.flip) * K, (y - BOX.y - H0.y * s) * K]; r.tint = c >= 0 && c < 0.06 ? 0.9 : 0;
    // 부딪힌 순간은 잠깐 멈춘다
    r.update(c >= 0 && c < 0.09 ? 0.001 : dt); return [x, y];
  }
  private person(f: { o: Spec; p: Puppet | null }, near: number, c: number, t: number, dt: number): void {
    const g = this.g, K = this.k, { o, p } = f; if (!p) { const h = 560, q = this.still(o.id), w = (h * q.width) / q.height, x = lerp(o.rest[0], o.lock[0], near); g.save(); g.translate(x, H + 20); g.scale(o.flip, 1); g.drawImage(q, -w / 2, -h, w, h); g.restore(); return; }
    const at = this.move(p, o, near, c, t, dt); g.save(); g.setTransform(1, 0, 0, 1, Math.round((at[0] - BOX.w / 2) * K), BOX.y * K); paint(g, p.rig, p.img, BOX.w * K, (H - BOX.y) * K); this.marks(p.rig); g.restore();
  }
  private readonly stills = new Map<string, HTMLCanvasElement>();
  private still(id: string): HTMLCanvasElement { let s = this.stills.get(id); if (!s) this.stills.set(id, (s = piece(id, 450))); return s; }
  private marks(r: Rig): void { for (const f of r.fx) if (['sweat', 'vein', 'steam', 'laugh'].includes(f.k)) drawFx(this.g, r, f, r.d.head!); }

  /** 화면을 가르는 금과 붉은 땅. 부딪히는 순간 가운데서 위아래로 쩍 갈라진다 */
  private split(t: number, c0: number): void {
    const g = this.g; if (c0 < 0) return; const k = out(c0 / 0.22), mid = HIT.y, p = CRACK.map(([x, y], i) => [x + wob(t, i, 2), lerp(mid, y, k) + wob(t, i + 20, 2)]);
    if (!this.land.dataset.on || c0 < 0.4) { const w = (x: number): string => ((lerp(W + 20, x, k) / W) * 100).toFixed(2) + '%'; this.land.style.clipPath = `polygon(${CRACK.map(([x, y]) => `${w(x)} ${((y / H) * 100).toFixed(2)}%`).join()},101% 105%,101% -5%)`; if (c0 >= 0.22) this.land.dataset.on = '1'; }
    g.save(); g.lineJoin = 'miter'; g.miterLimit = 6; const beat = Math.max(0, 1 - c0 / 0.5); const path = (): void => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
    // 부딪힌 뒤에는 가늘어지고, 제목과 부제 뒤(위쪽)에서는 사라진다
    const fade = (rgb: string): CanvasGradient => { const q = g.createLinearGradient(0, FADE[0], 0, FADE[1]); q.addColorStop(0, `rgba(${rgb},${beat.toFixed(3)})`); q.addColorStop(1, `rgba(${rgb},1)`); return q; };
    path(); g.strokeStyle = fade('13,11,18'); g.lineWidth = 8 + beat * 27; g.stroke(); path(); g.strokeStyle = fade('255,246,230'); g.lineWidth = 3 + beat * 17; g.stroke(); g.restore();
  }
  private rays(t: number, r: number, n: number, a: number): void {
    const g = this.g; g.fillStyle = `rgba(255,255,255,${(0.92 * Math.min(1, a * 1.6)).toFixed(3)})`; g.beginPath();
    for (let i = 0; i < n; i++) { const q = (i / n) * 6.2832 + wob(t, i, 0.045), w = 0.008 + Math.abs(wob(t, i + 90, 0.024)), d = r * (1 + wob(t, i + 40, 0.3)), { x, y } = HIT; g.moveTo(x + Math.cos(q) * d, y + Math.sin(q) * d); g.lineTo(x + Math.cos(q - w) * 1500, y + Math.sin(q - w) * 1500); g.lineTo(x + Math.cos(q + w) * 1500, y + Math.sin(q + w) * 1500); } g.fill();
  }
  /** 부딪힌 자리의 폭발, 버티는 동안 튀는 불꽃, 흩어지는 별과 양털 */
  private clash(t: number, c: number): void {
    const g = this.g, { x, y } = HIT, pop = c < 0.5 ? 1 + 0.35 * out(c / 0.16) : lerp(1.35, 0.62, out((c - 0.5) / 0.25)), end = clamp((T.lock + 0.1 - c) / 0.16, 0, 1), r = 106 * pop * end;
    for (let i = 0; i < 20; i++) { // 튀어 나가는 조각
      const life = 0.7 + rnd(i) * 0.5; if (c > life) continue; const a = (i / 20) * 6.283 + rnd(i * 3), v = 520 + rnd(i + 7) * 520, q = c / life, px = x + Math.cos(a) * v * c * (1 - q * 0.35), py = y + Math.sin(a) * v * c * 0.8 * (1 - q * 0.35) + 520 * c * c, z = (13 + rnd(i + 3) * 15) * (1 - q * q);
      if (i % 3) star(g, px, py, z, 5, 0.48, a + c * 7, i % 3 === 1 ? '#ffd23e' : '#ff7a5c', Math.min(5, z * 0.3)); else { g.beginPath(); for (let j = 0; j < 5; j++) { const u = j * 1.2566; g.arc(px + Math.cos(u) * z * 0.55, py + Math.sin(u) * z * 0.55, z * 0.55, u - 1.05, u + 1.05); } g.closePath(); ink(g, Math.min(5, z * 0.35), '#fff'); }
    }
    if (r < 2) return; const s = c > 0.5 ? wob(t, 8, 9) : 0; star(g, x, y, r + s, 13, 0.6, 0.2 + wob(t, 1, 0.1), '#fff', Math.min(10, r * 0.09)); star(g, x, y, (r + s) * 0.66, 10, 0.55, wob(t, 2, 0.2), '#ffb03a', Math.min(7, r * 0.065)); star(g, x, y, (r + s) * 0.32, 8, 0.55, wob(t, 3, 0.3), '#fff6d8', Math.min(4, r * 0.04));
  }
}
