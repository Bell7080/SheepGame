// 시작 화면의 대결(응태). 양치기와 호랑이왕의 원화가 양쪽에서 달려들어 가운데서 부딪히고, 밀려나 노려보다가 다시 부딪힌다.
// 시작 컷씬의 마지막 장면처럼 화면이 부딪힌 자리에서 갈라져 오른쪽은 호랑이왕의 붉은 땅이 된다.
// 배경 층 사이에 끼운다: 뒤 배경 → 붉은 땅 → 두 사람(캔버스) → 앞 덤불.
import { clamp, lerp, type Act, type Rig } from '../rig/engine.js';
import { drawFx, ink, star } from '../rig/fx.js';
import { drop, holding, paint, puppet, type Puppet } from '../rig/live';
import { piece } from '../art/portraits';
import { calm, clock, el } from './dom';

const W = 1280, H = 720, K = 1.5, INK = '#0d0b12';
/** 처음 달려드는 시간, 한 번 부딪히고 다음에 부딪히기까지(초) */
export const RUSH = 0.42, CYCLE = 7;
/** 한 바퀴 안의 때: 밀고 버티기, 떨어지기, 힘 모으기, 달려들기 */
const T = { lock: 1.5, part: 2.05, wind: 5.75, dash: 6.6 };
/** 부딪히는 자리와, 화면을 가르는 금(위에서 아래로) */
const HIT = { x: 648, y: 426 }, CRACK: readonly [number, number][] = [[792, -30], [716, 118], [752, 146], [672, 300], [712, 330], [618, 486], [654, 512], [566, 750]];
/** 두 원화 모두 왼쪽을 보고 있어 양치기만 뒤집어 마주 세운다. 동작의 x와 각도는 원화 기준이라 음수가 앞(상대 쪽)이다 */
interface Spec { id: string; flip: 1 | -1; /** 머리 가운데: 노려볼 때, 맞붙을 때 */ rest: [number, number]; lock: [number, number]; s: number; acts: Record<string, Act> }
const BOY: Spec = { id: 'l_boy', flip: -1, rest: [246, 408], lock: [436, 424], s: 0.62, acts: {
  glare: { look: 0.6, keys: [{ t: 0, x: 'sulk' }, { t: 0.5, x: 'sulk', p: { 'chest.r': -3, 'head.r': -3, ax: -0.35 } }], hold: true },
  wind: { look: 0, keys: [{ t: 0, x: 'sulk' }, { t: 0.5, e: 'out', p: { 'chest.r': 7, 'head.r': 3, 'head.y': 8, 'staff.r': 16, 'staff.x': 26, 'staff.y': 10, ax: 0.2 } }], hold: true },
  smash: { look: 0, keys: [{ t: 0, x: 'rage' }, { t: 0.13, e: 'in', x: 'rage', p: { 'chest.r': -10, 'head.r': -4, 'staff.r': -15, 'staff.x': -58, 'staff.y': -26, ax: -0.9 } }, { t: 0.5, p: { 'chest.r': -8, 'head.r': -5, 'staff.r': -7, 'staff.x': -44, 'staff.y': -14, ax: -0.8 } }], hold: true } } };
const KING: Spec = { id: 'l_king', flip: 1, rest: [1026, 402], lock: [864, 416], s: 0.66, acts: {
  glare: { look: 0.6, keys: [{ t: 0, x: 'sly' }, { t: 0.5, x: 'sly', p: { 'chest.r': -2, 'head.r': -6, 'head.y': -2, ax: -0.4, ay: 0.2 } }], hold: true },
  wind: { look: 0, keys: [{ t: 0, x: 'sulk' }, { t: 0.5, e: 'out', p: { 'chest.r': 6, 'head.r': 5, 'head.y': 8, 'arms.y': 8, ax: 0.2 } }], hold: true },
  smash: { look: 0, keys: [{ t: 0, x: 'rage' }, { t: 0.13, e: 'in', x: 'rage', p: { 'chest.r': -11, 'head.r': -6, 'arms.y': -10, 'arms.sx': 1.1, 'arms.sy': 1.1, ax: -0.9 } }, { t: 0.5, p: { 'chest.r': -9, 'head.r': -6, 'arms.sx': 1.08, 'arms.sy': 1.08, ax: -0.8 } }], hold: true } } };

/** 한 사람을 그리는 칸. 머리가 칸 가운데에 온다. 화면 전체를 옮기지 않아 가볍다 */
const BOX = { w: 860, y: 170 };
const out = (k: number): number => 1 - (1 - clamp(k, 0, 1)) ** 3, io = (k: number): number => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const rnd = (i: number): number => { const v = Math.sin(i * 47.3 + 11.7) * 43758.5; return v - Math.floor(v); };
/** 낙서처럼 초당 여덟 번 바뀌는 떨림 */
const wob = (t: number, i: number, a: number): number => (rnd(Math.floor(t * 8) * 1.93 + i) * 2 - 1) * a;

export class Duel {
  readonly cv = el('canvas', 'duel'); readonly land = el('div', 'rival-land');
  /** 부딪히는 순간마다 불린다 */
  onHit: (first: boolean) => void = () => {};
  private readonly g = this.cv.getContext('2d')!; private folk: { o: Spec; p: Puppet | null }[] = []; private round = -2; private mark = ''; private stopped = false;
  constructor() { this.cv.width = W * K; this.cv.height = H * K; this.land.style.clipPath = 'polygon(100% 0,100% 0,100% 100%,100% 100%)'; }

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
  jolt(t: number): string { const c = t < RUSH ? 9 : (t - RUSH) % CYCLE; if (c > 0.6) return ''; const j = (1 - c / 0.6) ** 2; return `translate(${(Math.sin(c * 92) * 11 * j).toFixed(1)}px,${(Math.cos(c * 78) * 9 * j).toFixed(1)}px) scale(${(1 + 0.06 * j).toFixed(4)})`; }

  private act(i: number, name: string): void { const r = this.folk[i]?.p?.rig; if (r) r.play(name, true); }
  /** 때가 바뀔 때 한 번씩 동작을 시킨다 */
  private cue(c: number, n: number): void {
    const m = c < 0 ? 'rush' : c < T.lock ? 'lock' : c < T.part ? 'part' : c < 3.1 ? 'glare' : c < T.wind ? 'show' : c < T.dash ? 'wind' : 'dash'; if (this.mark === m + n) return; this.mark = m + n;
    if (m === 'rush' || m === 'dash') for (const i of [0, 1]) this.act(i, 'smash');
    if (m === 'lock' && this.round !== n) { this.round = n; this.onHit(n === 0); }
    if (m === 'part' || m === 'glare') for (const i of [0, 1]) this.act(i, 'glare');
    // 노려보는 동안 한 바퀴씩 번갈아 비웃고, 약이 오른다
    if (m === 'show') { if (n % 2) this.act(1, 'rage'); else this.act(0, 'joy'); }
    if (m === 'wind') for (const i of [0, 1]) this.act(i, 'wind');
  }

  draw(t: number, dt: number, blind = false): void {
    const c0 = t - RUSH, n = Math.max(0, Math.floor(c0 / CYCLE)), c = c0 < 0 ? c0 : c0 - n * CYCLE, g = this.g; this.cue(c, n);
    // near: 0은 노려보는 자리, 1은 맞붙은 자리
    const lock = c >= 0 && c < T.part, dash = c0 < 0 ? clamp(t / RUSH, 0, 1) ** 2.4 : clamp((c - T.dash) / (CYCLE - T.dash), 0, 1) ** 2.4;
    const back = c0 >= 0 ? io((c - T.wind) / 0.55) : 0, near = c0 < 0 ? lerp(-1.9, 1.06, dash) : lock ? lerp(1.06 - 0.3 * out(c / 0.16) + 0.22 * io((c - 0.18) / 0.4), 0, out((c - T.lock) / 0.6)) : lerp(-0.2 * back, 1.06, dash);
    if (blind) { for (const f of this.folk) if (f.p) this.move(f.p, f.o, near, c, t, dt); return; }
    g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, W, H); this.split(t, c0);
    const burst = c >= 0 && c < 0.75 ? 1 - c / 0.75 : 0; if (burst || c0 < 0 || dash > 0) this.rays(t, burst ? 90 + (1 - burst) * 260 : 420, 64, Math.max(burst, c0 < 0 ? 0.8 : dash));
    if (c > 2.5 && c < T.wind) this.stare(t, Math.min(1, (c - 2.5) * 4, (T.wind - c) * 4));
    for (const f of this.folk) this.person(f, near, c, t, dt);
    if (c >= 0 && c < T.lock + 0.1) this.clash(t, c, n);
    if (c >= 0 && c < 0.07) { g.fillStyle = `rgba(255,255,255,${0.85 * (1 - c / 0.07)})`; g.fillRect(0, 0, W, H); }
  }
  /** 뼈대를 그 시각의 자리와 자세로 옮긴다. left는 눈 번개가 쓰는, 칸의 왼쪽 자리 */
  private move(p: Puppet, o: Spec, near: number, c: number, t: number, dt: number): [number, number] {
    const r = p.rig, H0 = r.d.head!, push = c > 0.3 && c < T.lock ? Math.sin(t * 46 + o.flip) * 1.6 + Math.sin(t * 5.2) * 7 : 0, x = lerp(o.rest[0], o.lock[0], near) + push, y = lerp(o.rest[1], o.lock[1], clamp(near, 0, 1)), s = o.s * (1 + 0.04 * clamp(near, 0, 1));
    r.scale = s * K; r.pos = [(BOX.w / 2 - H0.x * s * r.flip) * K, (y - BOX.y - H0.y * s) * K]; r.tint = c >= 0 && c < 0.06 ? 0.9 : 0;
    // 부딪힌 순간은 잠깐 멈춘다
    r.update(c >= 0 && c < 0.09 ? 0.001 : dt); this.left.set(o, x - BOX.w / 2); return [x, y];
  }
  private person(f: { o: Spec; p: Puppet | null }, near: number, c: number, t: number, dt: number): void {
    const g = this.g, { o, p } = f; if (!p) { const h = 560, q = this.still(o.id), w = (h * q.width) / q.height, x = lerp(o.rest[0], o.lock[0], near); g.save(); g.translate(x, H + 20); g.scale(o.flip, 1); g.drawImage(q, -w / 2, -h, w, h); g.restore(); return; }
    const at = this.move(p, o, near, c, t, dt); g.save(); g.setTransform(1, 0, 0, 1, Math.round((at[0] - BOX.w / 2) * K), BOX.y * K); paint(g, p.rig, p.img, BOX.w * K, (H - BOX.y) * K); this.marks(p.rig); g.restore();
  }
  private readonly left = new Map<Spec, number>();
  private readonly stills = new Map<string, HTMLCanvasElement>();
  private still(id: string): HTMLCanvasElement { let s = this.stills.get(id); if (!s) this.stills.set(id, (s = piece(id, 450))); return s; }
  private marks(r: Rig): void { for (const f of r.fx) if (['sweat', 'vein', 'steam', 'laugh'].includes(f.k)) drawFx(this.g, r, f, r.d.head!); }

  /** 화면을 가르는 금과 붉은 땅. 부딪히는 순간 가운데서 위아래로 쩍 갈라진다 */
  private split(t: number, c0: number): void {
    const g = this.g; if (c0 < 0) return; const k = out(c0 / 0.22), mid = HIT.y, p = CRACK.map(([x, y], i) => [x + wob(t, i, 2), lerp(mid, y, k) + wob(t, i + 20, 2)]);
    if (!this.land.dataset.on || c0 < 0.4) { const w = (x: number): string => ((lerp(W + 20, x, k) / W) * 100).toFixed(2) + '%'; this.land.style.clipPath = `polygon(${CRACK.map(([x, y]) => `${w(x)} ${((y / H) * 100).toFixed(2)}%`).join()},101% 105%,101% -5%)`; if (c0 >= 0.22) this.land.dataset.on = '1'; }
    g.save(); g.lineJoin = 'miter'; g.miterLimit = 6; const beat = Math.max(0, 1 - ((c0 % CYCLE) / 0.5)); const path = (): void => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
    path(); g.strokeStyle = INK; g.lineWidth = 19 + beat * 16; g.stroke(); path(); g.strokeStyle = '#fff6e6'; g.lineWidth = 8 + beat * 12; g.stroke(); g.restore();
  }
  private rays(t: number, r: number, n: number, a: number): void {
    const g = this.g; g.fillStyle = `rgba(255,255,255,${(0.92 * Math.min(1, a * 1.6)).toFixed(3)})`; g.beginPath();
    for (let i = 0; i < n; i++) { const q = (i / n) * 6.2832 + wob(t, i, 0.045), w = 0.008 + Math.abs(wob(t, i + 90, 0.024)), d = r * (1 + wob(t, i + 40, 0.3)), { x, y } = HIT; g.moveTo(x + Math.cos(q) * d, y + Math.sin(q) * d); g.lineTo(x + Math.cos(q - w) * 1500, y + Math.sin(q - w) * 1500); g.lineTo(x + Math.cos(q + w) * 1500, y + Math.sin(q + w) * 1500); } g.fill();
  }
  /** 눈싸움. 두 사람의 눈에서 나온 번개가 금 위에서 맞부딪힌다 */
  private stare(t: number, k: number): void {
    const g = this.g, [king, boy] = this.folk.map(f => f.p?.rig); if (!king?.M || !boy?.M) return; const sway = Math.sin(t * 3.1) * 26 + Math.sin(t * 7.3) * 9, m: [number, number] = [HIT.x + 34 + sway, 398];
    for (const [r, o, col, i] of [[boy, BOY, '#ffd23e', 0], [king, KING, '#ff5a4d', 50]] as const) {
      const [ex, ey] = r.point('head', r.d.head!.x - r.d.head!.r * 0.5, r.d.head!.y + 40).map(v => v / K), x0 = ex + (this.left.get(o) ?? 0), y0 = ey + BOX.y, N = 7; g.save(); g.lineJoin = 'miter'; g.lineCap = 'round';
      const pts = Array.from({ length: N + 1 }, (_, j) => { const q = (j / N) * k, z = j && j < N ? (j % 2 ? 1 : -1) * (9 + Math.abs(wob(t, i + j, 13))) : 0; return [lerp(x0, m[0], q) + wob(t, i + j + 9, 5), lerp(y0, m[1], q) + z]; });
      for (const [w, s] of [[13, INK], [6, col]] as const) { g.beginPath(); pts.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = w; g.strokeStyle = s; g.stroke(); } g.restore();
    }
    if (k > 0.9) { star(g, m[0], m[1], 38 + wob(t, 3, 7), 9, 0.5, wob(t, 4, 0.5), '#fff', 6); star(g, m[0], m[1], 19 + wob(t, 5, 4), 7, 0.5, wob(t, 6, 0.5), '#ffd23e', 4); }
  }
  /** 부딪힌 자리의 폭발, 버티는 동안 튀는 불꽃, 흩어지는 별과 양털 */
  private clash(t: number, c: number, n: number): void {
    const g = this.g, { x, y } = HIT, pop = c < 0.5 ? 1 + 0.35 * out(c / 0.16) : lerp(1.35, 0.62, out((c - 0.5) / 0.25)), end = clamp((T.lock + 0.1 - c) / 0.16, 0, 1), r = 106 * pop * end;
    for (let i = 0; i < 20; i++) { // 튀어 나가는 조각
      const life = 0.7 + rnd(i + n * 31) * 0.5; if (c > life) continue; const a = (i / 20) * 6.283 + rnd(i * 3 + n), v = 520 + rnd(i + 7) * 520, q = c / life, px = x + Math.cos(a) * v * c * (1 - q * 0.35), py = y + Math.sin(a) * v * c * 0.8 * (1 - q * 0.35) + 520 * c * c, z = (13 + rnd(i + 3) * 15) * (1 - q * q);
      if (i % 3) star(g, px, py, z, 5, 0.48, a + c * 7, i % 3 === 1 ? '#ffd23e' : '#ff7a5c', Math.min(5, z * 0.3)); else { g.beginPath(); for (let j = 0; j < 5; j++) { const u = j * 1.2566; g.arc(px + Math.cos(u) * z * 0.55, py + Math.sin(u) * z * 0.55, z * 0.55, u - 1.05, u + 1.05); } g.closePath(); ink(g, Math.min(5, z * 0.35), '#fff'); }
    }
    if (r < 2) return; const s = c > 0.5 ? wob(t, 8, 9) : 0; star(g, x, y, r + s, 13, 0.6, 0.2 + wob(t, 1, 0.1), '#fff', Math.min(10, r * 0.09)); star(g, x, y, (r + s) * 0.66, 10, 0.55, wob(t, 2, 0.2), '#ffb03a', Math.min(7, r * 0.065)); star(g, x, y, (r + s) * 0.32, 8, 0.55, wob(t, 3, 0.3), '#fff6d8', Math.min(4, r * 0.04));
  }
}
