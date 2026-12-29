// 막타 컷씬(응태). 리더를 쓰러뜨리는 한 방에 화면을 덮고 만화 세 칸으로 보여 준다: 때리는 얼굴 → 부딪히는 순간 → 맞은 얼굴.
// 내가 이기면 막타를 친 양이 적 리더를, 지면 적 리더가 양치기를 때린다. 누르면 건너뛴다.
import { has, piece } from '../art/portraits';
import type { Sound } from '../audio/sound';
import { clamp, lerp, type Rig } from '../rig/engine.js';
import { drawFx, ink, star } from '../rig/fx.js';
import { hold, paint, puppet, type Puppet } from '../rig/live';
import { calm, clock, el } from './dom';

const W = 1280, H = 720, K = 1.5, INK = '#0d0b12';
/** 장면이 바뀌는 때(초): 때리는 얼굴, 달려들기, 부딪힘, 맞은 얼굴, 끝 */
const T = { dash: 0.85, hit: 1.08, face: 1.5, out: 2.6, end: 2.85 };
export interface Blow { by: string; name: string; to: string; win: boolean }
interface Actor { pup: Puppet | null; still: HTMLCanvasElement | null; hr: number; hx: number; hy: number; tall: number; wide: number; way: number }

async function actor(id: string): Promise<Actor> {
  const pup = await puppet(id); if (!pup) { const s = piece(has(id) ? id : 'c_' + id.slice(2), 450), h = s.height, w = s.width; return { pup, still: s, hr: h * 0.27, hx: w / 2, hy: h * 0.36, tall: h, wide: w, way: 1 }; }
  const { head, face } = pup.rig.d; pup.rig.reach = 0.6; return { pup, still: null, hr: head!.r, hx: head!.x, hy: head!.y, tall: pup.meta.h, wide: pup.meta.w, way: face ?? (id === 'g_sulky' ? 1 : -1) };
}
const ease = (k: number): number => 1 - (1 - clamp(k, 0, 1)) ** 3;
/** 낙서처럼 조금씩 떨리는 값. 초당 여덟 번 바뀐다 */
const wob = (t: number, i: number, a: number): number => (((Math.sin(Math.floor(t * 8) * 91.7 + i * 47.3) * 43758.5) % 1) + 1) % 1 * a * 2 - a;

class Scene {
  readonly cv = el('canvas', 'finisher'); private readonly g = this.cv.getContext('2d')!; private beat = 0; private readonly dir: number;
  constructor(private readonly a: Actor, private readonly b: Actor, private readonly o: Blow, private readonly snd: Sound) { this.cv.width = W * K; this.cv.height = H * K; this.dir = o.win ? 1 : -1; }

  /** 머리 가운데가 (x, y)에 오게 세운다. r은 머리 반지름, way는 바라볼 쪽 */
  private stand(who: Actor, x: number, y: number, r: number, way: number, dt: number, tilt = 0, flash = 0): void {
    const g = this.g, s = (r / who.hr) * K, flip = who.way === way ? 1 : -1;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.translate(x * K, y * K); g.rotate(tilt); g.translate(-x * K, -y * K);
    if (who.pup) { const { rig, img } = who.pup; rig.scale = s; rig.flip = flip; rig.pos = [x * K - who.hx * s * flip, y * K - who.hy * s]; rig.tint = flash; rig.update(dt); paint(g, rig, img, W * K, H * K); this.marks(rig); }
    else { g.translate(x * K, y * K); g.scale(flip, 1); g.filter = flash > 0.3 ? 'brightness(3)' : 'none'; g.drawImage(who.still!, -who.hx * s, -who.hy * s, who.wide * s, who.tall * s); }
    g.restore();
  }
  private marks(rig: Rig): void { for (const f of rig.fx) if (f.k === 'sweat' || f.k === 'vein' || f.k === 'steam') drawFx(this.g, rig, f, rig.d.head!); }
  private act(who: Actor, name: string): void { const r = who.pup?.rig; if (r) { r.warm = false; r.play(name, true); } }
  /** 삐뚤빼뚤한 굵은 글자 */
  private word(text: string, x: number, y: number, size: number, rot: number, fill: string, k = 1): void {
    const g = this.g; if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); g.font = `${size}px JungGyang, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = size * (size > 150 ? 0.17 : 0.24); g.strokeText(text, 0, 0); g.fillStyle = fill; g.fillText(text, 0, 0); g.restore();
  }
  /** 집중선. (x, y)를 향해 바깥에서 뻗는 쐐기 */
  private rays(x: number, y: number, r: number, n: number, t: number, col: string): void {
    const g = this.g; g.fillStyle = col; g.beginPath(); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + wob(t, i, 0.05), w = 0.018 + Math.abs(wob(t, i + 90, 0.03)), q = r * (1 + wob(t, i + 40, 0.25)); g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.lineTo(x + Math.cos(a - w) * 1500, y + Math.sin(a - w) * 1500); g.lineTo(x + Math.cos(a + w) * 1500, y + Math.sin(a + w) * 1500); } g.fill();
  }
  /** 옆으로 흐르는 속도선 */
  private speed(t: number, col: string): void {
    const g = this.g; g.fillStyle = col; for (let i = 0; i < 22; i++) { const y = (i / 22) * H + wob(t, i, 14), l = 260 + Math.abs(wob(t, i + 7, 420)), x = ((((i * 397 - t * 2600 * this.dir) % 1900) + 1900) % 1900) - 300, h = 3 + (i % 4) * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - h / 2); g.lineTo(x + l, y + h / 2); g.fill(); }
  }
  /** 비스듬한 칸. 안쪽만 그리고 굵은 테두리를 두른다 */
  private panel(t: number, x0: number, x1: number, slant: number, col: string, inside: () => void): void {
    const g = this.g, p = [[x0 + slant, 26], [x1 + slant, 38], [x1 - slant, H - 30], [x0 - slant, H - 42]].map(([x, y], i) => [x + wob(t, i, 5), y + wob(t, i + 9, 4)]);
    const path = (): void => { g.beginPath(); p.forEach(([x, y], i) => { const [u, v] = p[(i + 1) % 4]; if (!i) g.moveTo(x, y); g.quadraticCurveTo((x + u) / 2 + wob(t, i + 20, 7), (y + v) / 2 + wob(t, i + 30, 7), u, v); }); g.closePath(); };
    g.save(); path(); g.lineWidth = 34; g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.stroke(); g.clip(); g.fillStyle = col; g.fillRect(-200, 0, W + 400, H); inside(); g.restore(); path(); ink(g, 13);
  }

  draw(t: number, dt: number): void {
    const g = this.g, { dir, a, b, o } = this, k = T, hot = o.win ? '#ffd23e' : '#8f7fd6', cold = o.win ? '#ff9f7d' : '#7f93b8';
    g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, W, H); const mid = W / 2;
    if (t < k.dash) { // 때리는 얼굴
      if (this.beat < 1) { this.beat = 1; this.act(a, 'attack'); this.snd.hit('dash', 0.7, undefined, 0.8); this.snd.ui('charge'); }
      const q = ease(t / 0.2), off = (1 - q) * -1300 * dir; g.fillStyle = `rgba(20,11,26,${0.72 * q})`; g.fillRect(0, 0, W, H); g.save(); g.translate(off, 0);
      // 힘을 모은 자세(0.44초)에서 멈춰 기다린다
      const rate = a.pup && a.pup.rig.at > 0.42 ? 0.06 : 0.9;
      this.panel(t, 70, W - 70, 46 * dir, hot, () => { this.speed(t, '#ffffffb0'); g.restore(); g.save(); g.translate(off, 0); this.clipPanel(t, 70, W - 70, 46 * dir); this.stand(a, mid + dir * (-70 + t * 70) + off, 330, 205 + t * 26, dir, dt * rate); });
      g.restore(); const w = ease((t - 0.16) / 0.16); g.font = '116px JungGyang, sans-serif'; const nx = Math.min(330, 525 - g.measureText(o.name).width / 2); this.word(o.name, mid + dir * (nx - (1 - w) * 500), 600, 116, -0.06 * dir, '#fff', w); this.word('마지막 한 방!', mid + dir * (nx - (1 - w) * 700), 500, 56, -0.06 * dir, o.win ? '#ffe45c' : '#d9ccff', w);
    } else if (t < k.face) { // 달려들어 부딪히는 순간
      if (this.beat < 2) { this.beat = 2; this.act(b, 'fear'); const r = a.pup?.rig; if (r) { r.play('attack', true); r.update(0.05); r.at = 0.42; r.warm = false; } this.snd.hit('scramble', 0.8); }
      const hit = t >= k.hit, q = clamp((t - k.dash) / (k.hit - k.dash), 0, 1), s = hit ? t - k.hit : 0, cx = mid + dir * 70, stop = hit && s < 0.09;
      if (hit && this.beat < 3) { this.beat = 3; this.act(b, 'hit'); const r = b.pup?.rig; if (r) r.fx = []; this.snd.hit('big', 1, undefined, 0.75); this.snd.hit('thump', 1, undefined, 0.7); this.snd.hit('spring', 0.5, undefined, 0.8, 0.1); }
      const j = hit && !calm() ? (1 - clamp(s / 0.35, 0, 1)) * 22 : 0; g.save(); g.translate(Math.sin(t * 95) * j, Math.cos(t * 80) * j);
      g.fillStyle = hit && s < 0.05 ? '#fff' : hot; g.fillRect(-60, -60, W + 120, H + 120); this.rays(cx, hit ? 440 : 330, hit ? 330 : 470, 46, t, hit ? '#fff' : '#ffffff90');
      const sa = Math.max(150, (a.hr * 620) / (a.tall - a.hy)), sb = Math.max(150, (b.hr * 620) / (b.tall - b.hy)), step = stop ? 0 : dt;
      this.stand(b, cx + dir * (250 + ease(s / 0.4) * 130) + Math.sin(t * 95) * j, 300 - ease(s / 0.3) * 24, sb, -dir, step, dir * ease(s / 0.35) * 0.16, hit && s < 0.07 ? 1 : 0);
      this.stand(a, cx - dir * lerp(1150, 300, q * q), 285, sa, dir, step, dir * (0.05 + q * 0.07));
      if (hit) { const z = 195 * (1 + ease(s / 0.2) * 0.35) * (s > 0.3 ? 1 - (s - 0.3) / 0.5 : 1); star(g, cx + dir * 55, 470, z, 13, 0.6, 0.2 + wob(t, 1, 0.1), '#fff', 12); star(g, cx + dir * 55, 470, z * 0.62, 10, 0.55, wob(t, 2, 0.2), o.win ? '#ffb03a' : '#ff5a50', 9); this.word('퍽!', cx + dir * 55, 468, 176, -0.12 * dir + wob(t, 3, 0.03), '#fff', Math.min(1.12, 0.5 + s * 8)); }
      g.restore();
    } else { // 맞은 얼굴
      if (this.beat < 4) { this.beat = 4; const r = b.pup?.rig; if (r) { r.play('hit', true); r.setExpr('hit'); r.update(0.04); r.warm = false; r.fx = []; } this.snd.hit('squeak', 0.7, undefined, 0.7); }
      const s = t - k.face, q = ease(s / 0.18), out = clamp((t - k.out) / (k.end - k.out), 0, 1) ** 2, off = (1 - q) * 1300 * dir + out * 1500 * dir; g.fillStyle = `rgba(20,11,26,${0.8 * (1 - out)})`; g.fillRect(0, 0, W, H);
      const slow = b.pup && b.pup.rig.at > 0.5 ? 0.25 : 1, y = 335 + Math.sin(s * 40) * 9 * (1 - clamp(s / 0.4, 0, 1)); g.save(); g.translate(off, 0);
      this.panel(t, 90, W - 90, -46 * dir, cold, () => { this.rays(mid + dir * 60, 340, 330, 40, t, '#ffffff80'); g.restore(); g.save(); g.translate(off, 0); this.clipPanel(t, 90, W - 90, -46 * dir); this.stand(b, mid + dir * (60 + s * 34) + off, y, 215 - s * 12, -dir, dt * slow, dir * (0.05 + s * 0.05)); });
      for (let i = 0; i < 5; i++) { const an = i * 1.2566 + s * 2.6, x = mid + dir * (60 + s * 34) + Math.cos(an) * 300, yy = 170 + Math.sin(an) * 62; star(g, x, yy, 30 + (i % 2) * 8, 5, 0.48, an * 2, '#ffe45c', 7); }
      g.restore(); const w = clamp((s - 0.22) / 0.12, 0, 1); this.word(o.win ? '막타!' : '으악!', mid - dir * 330 + off, 590 + wob(t, 5, 3), 130, 0.08 * dir, o.win ? '#ffe45c' : '#fff', w * (1.3 - 0.3 * ease((s - 0.3) / 0.15)));
    }
  }
  private clipPanel(t: number, x0: number, x1: number, slant: number): void { const g = this.g; g.beginPath(); [[x0 + slant, 26], [x1 + slant, 38], [x1 - slant, H - 30], [x0 - slant, H - 42]].forEach(([x, y], i) => g.lineTo(x + wob(t, i, 5), y + wob(t, i + 9, 4))); g.closePath(); g.clip(); }
}

/** 막타 컷씬을 끝까지 보여 준다 */
export async function finisher(root: HTMLElement, snd: Sound, blow: Blow): Promise<void> {
  if (!clock.speed) return; const speed = clock.speed; clock.speed = 1;
  // 그림을 오래 기다리지는 않는다
  const both = await Promise.race([Promise.all([actor(blow.by), actor(blow.to)]), new Promise<null>(r => setTimeout(r, 2500, null))]); if (!both) { clock.speed = speed; return; }
  const s = new Scene(both[0], both[1], blow, snd); let t = 0, last = performance.now(); root.append(s.cv); hold(true);
  await new Promise<void>(done => {
    const skip = (e: Event): void => { e.stopPropagation(); if (t > 0.25) t = Math.max(t, T.out); }, key = (e: KeyboardEvent): void => { if (['Escape', ' ', 'Enter'].includes(e.key)) skip(e); }; s.cv.addEventListener('pointerdown', skip); addEventListener('keydown', key);
    const step = (now: number): void => { const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; if (t >= T.end || !s.cv.isConnected) { removeEventListener('keydown', key); return done(); } s.draw(t, dt); requestAnimationFrame(step); };
    s.draw(0, 0); requestAnimationFrame(step);
  });
  s.cv.remove(); hold(false); if (clock.speed) clock.speed = speed > 1 ? 1 : speed;
}
/** 점검용: 정해진 시각의 그림 한 장 */
export async function still(snd: Sound, blow: Blow, at: number): Promise<HTMLCanvasElement> { const s = new Scene(await actor(blow.by), await actor(blow.to), blow, snd); hold(true); for (let t = at % 0.05; t <= at; t += 0.05) s.draw(t, 0.05); hold(false); return s.cv; }
