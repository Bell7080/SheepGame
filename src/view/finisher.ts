// 막타 컷씬(응태). 리더를 쓰러뜨리는 한 방에 가운데 만화 칸이 열린다: 때리는 얼굴 → 부딪히는 순간 → 맞은 얼굴.
// 상체는 칸 위로 튀어나오고, 그림이 잘린 아래쪽은 칸의 아래 테두리가 덮는다.
// 내가 이기면 막타를 친 양이 적 리더를, 지면 적 리더가 양치기를 때린다. 누르면 건너뛴다.
import { has, piece } from '../art/portraits';
import type { Sound } from '../audio/sound';
import { clamp, lerp, type Rig } from '../rig/engine.js';
import { drawFx, ink } from '../rig/fx.js';
import { drawHit, hitBit, hitFrame, warmHit } from '../rig/hit.js';
import { hold, paint, puppet, type Puppet } from '../rig/live';
import { calm, clock, el } from './dom';

const W = 1280, H = 720, K = 1.5, INK = '#0d0b12';
/** 장면이 바뀌는 때(초): 때리는 얼굴, 달려들기, 부딪힘, 맞은 얼굴, 끝 */
const T = { dash: 0.85, hit: 1.1, face: 1.6, out: 2.6, end: 2.85 };
/** 가운데 칸의 위와 아래. 사람은 칸 아래에 밑동이 숨고 위로만 튀어나온다 */
const TOP = 226, FOOT = 548;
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

  /** 칸 안에 세운다. (x, y)는 머리 가운데, r은 머리 반지름, way는 바라볼 쪽, tilt는 밑동을 축으로 기울기. 밑동은 늘 칸 아래에 숨을 만큼 크게 그린다 */
  private stand(who: Actor, x: number, y: number, r: number, way: number, dt: number, tilt = 0, flash = 0): void {
    const g = this.g, s = Math.max(r / who.hr, (FOOT + 70 - y) / (who.tall - who.hy)), flip = who.way === way ? 1 : -1, foot = y + (who.tall - who.hy) * s;
    g.save(); g.translate(x, foot); g.rotate(tilt); g.translate(-x, -foot);
    if (who.pup) { const { rig, img } = who.pup; g.scale(1 / K, 1 / K); rig.scale = s * K; rig.flip = flip; rig.pos = [(x - who.hx * s * flip) * K, (y - who.hy * s) * K]; rig.tint = flash; rig.update(dt); paint(g, rig, img, W * K, H * K); this.marks(rig); }
    else { g.translate(x, y); g.scale(flip, 1); g.filter = flash > 0.3 ? 'brightness(3)' : 'none'; g.drawImage(who.still!, -who.hx * s, -who.hy * s, who.wide * s, who.tall * s); }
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
  /** 가운데 칸. half는 가로 반너비, open은 열린 정도. back은 칸 안에만, folk는 칸 위로 튀어나오게 그리고, 아래 테두리가 그 위를 덮는다 */
  private panel(t: number, half: number, slant: number, open: number, col: string, back: () => void, folk: () => void): void {
    const g = this.g, mid = W / 2, cy = (TOP + FOOT) / 2, h = ((FOOT - TOP) / 2) * open, p = [[mid - half + slant, cy - h - 6], [mid + half + slant, cy - h + 6], [mid + half - slant, cy + h - 4], [mid - half - slant, cy + h + 8]].map(([x, y], i) => [x + wob(t, i, 4), y + wob(t, i + 9, 3)]);
    const bend = (i: number): void => { const [x, y] = p[i], [u, v] = p[(i + 1) % 4]; g.quadraticCurveTo((x + u) / 2 + wob(t, i + 20, 5), (y + v) / 2 + wob(t, i + 30, 5), u, v); }, path = (): void => { g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (let i = 0; i < 4; i++) bend(i); g.closePath(); };
    g.lineJoin = g.lineCap = 'round'; path(); g.lineWidth = 30; g.strokeStyle = '#fff'; g.stroke(); g.save(); g.clip(); g.fillStyle = col; g.fillRect(0, 0, W, H); back(); g.restore(); path(); ink(g, 11);
    // 옆은 칸의 옆선을 위로 이어서 자르고, 칸 위로 나온 머리는 넉넉히 풀어 준다
    const at = (a: number[], b: number[], k: number): [number, number] => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)], l = at(p[3], p[0], 3), r = at(p[2], p[1], 3), lt = at(p[3], p[0], 1), rt = at(p[2], p[1], 1), lm = at(p[3], p[0], 0.94), rm = at(p[2], p[1], 0.94);
    g.save(); g.beginPath(); g.moveTo(l[0] - 130, l[1]); g.lineTo(r[0] + 130, r[1]); g.lineTo(rt[0] + 130, rt[1]); g.lineTo(...rt); g.lineTo(p[2][0], p[2][1]); bend(2); g.lineTo(...lt); g.lineTo(lt[0] - 130, lt[1]); g.closePath(); g.clip(); folk(); g.restore();
    const lip = (): void => { g.beginPath(); g.moveTo(...rm); g.lineTo(p[2][0], p[2][1]); bend(2); g.lineTo(...lm); }; g.save(); g.beginPath(); g.rect(-W, -H, W * 3, H * 3); g.moveTo(p[0][0], p[0][1]); for (let i = 0; i < 4; i++) bend(i); g.clip('evenodd'); lip(); g.lineWidth = 30; g.strokeStyle = '#fff'; g.stroke(); g.restore(); lip(); ink(g, 11);
  }

  draw(t: number, dt: number): void {
    const g = this.g, { dir, a, b, o } = this, k = T, hot = o.win ? '#ffd23e' : '#8f7fd6', cold = o.win ? '#ff9f7d' : '#7f93b8', mid = W / 2;
    g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, W, H); const open = ease(t / 0.18), shut = clamp((t - k.out) / (k.end - k.out), 0, 1) ** 2; g.fillStyle = `rgba(20,11,26,${0.55 * open * (1 - shut)})`; g.fillRect(0, 0, W, H);
    if (t < k.dash) { // 때리는 얼굴이 칸 위로 솟는다
      if (this.beat < 1) { this.beat = 1; this.act(a, 'attack'); this.snd.hit('dash', 0.7, undefined, 0.8); this.snd.ui('charge'); }
      // 힘을 모은 자세(0.44초)에서 멈춰 기다린다
      const rate = a.pup && a.pup.rig.at > 0.42 ? 0.06 : 0.9, up = ease((t - 0.06) / 0.24), w = ease((t - 0.18) / 0.16);
      this.panel(t, 370, 26 * dir, open, hot, () => this.speed(t, '#ffffffb0'), () => this.stand(a, mid + dir * (-60 + t * 40), 262 + (1 - up) * 330, 122 + t * 8, dir, dt * rate));
      g.font = '84px JungGyang, sans-serif'; const nx = mid + dir * (380 - g.measureText(o.name).width / 2 + (1 - w) * 160); this.word(o.name, nx, 556, 84, -0.05 * dir, '#fff', w); this.word('마지막 한 방!', mid + dir * (270 + (1 - w) * 220), 486, 42, -0.05 * dir, o.win ? '#ffe45c' : '#d9ccff', w);
    } else if (t < k.face) { // 달려들어 부딪히는 순간. 맞은 쪽이 칸 밖으로 밀려난다
      if (this.beat < 2) { this.beat = 2; this.act(b, 'fear'); const r = a.pup?.rig; if (r) { r.play('attack', true); r.update(0.05); r.at = 0.42; r.warm = false; } this.snd.hit('scramble', 0.8); }
      const hit = t >= k.hit, q = clamp((t - k.dash) / (k.hit - k.dash), 0, 1), s = hit ? t - k.hit : 0, step = hit && s < 0.09 ? 0 : dt, cx = mid + dir * 30;
      if (hit && this.beat < 3) { this.beat = 3; this.act(b, 'hit'); const r = b.pup?.rig; if (r) r.fx = []; this.snd.hit('big', 1, undefined, 0.75); this.snd.hit('thump', 1, undefined, 0.7); this.snd.hit('spring', 0.5, undefined, 0.8, 0.1); }
      const j = hit && !calm() ? (1 - clamp(s / 0.35, 0, 1)) * 18 : 0, up = ease(q / 0.6), fly = ease(s / 0.28); g.save(); g.translate(Math.sin(t * 95) * j, Math.cos(t * 80) * j);
      this.panel(t, lerp(370, 530, ease(q * 2)), 26 * dir, 1, hit && s < 0.05 ? '#fff' : hot, () => this.rays(cx, 400, hit ? 200 : 380, 46, t, hit ? '#fff' : '#ffffff90'), () => {
        this.stand(b, mid + dir * (215 + fly * 80) + Math.sin(t * 95) * j, 276 + (1 - up) * 340 - fly * 34, 112, -dir, step, dir * fly * 0.2, hit && s < 0.07 ? 1 : 0);
        this.stand(a, mid - dir * lerp(270, 140, q * q * q), 270, 112, dir, step, dir * (q * q * 0.13 - 0.05));
      });
      if (hit) { const x = cx + dir * 40; if (s < 0.32) hitFrame(g, s < 0.04 ? 1 : 2, x, 430, 170 * (1 + ease(s / 0.2) * 0.2), wob(t, 1, 0.05), dir < 0); else drawHit(g, x, 430, 200, 0.36 + (s - 0.32) * 3.4, 0, dir < 0); this.word('퍽!', x, 428, 124, -0.12 * dir + wob(t, 3, 0.03), '#fff', Math.min(1.12, 0.5 + s * 8)); }
      g.restore();
    } else { // 맞은 얼굴
      if (this.beat < 4) { this.beat = 4; const r = b.pup?.rig; if (r) { r.play('hit', true); r.setExpr('hit'); r.update(0.04); r.warm = false; r.fx = []; } this.snd.hit('squeak', 0.7, undefined, 0.7); }
      const s = t - k.face, slow = b.pup && b.pup.rig.at > 0.5 ? 0.25 : 1, x = mid + dir * (30 + s * 24), y = 268 + Math.sin(s * 40) * 8 * (1 - clamp(s / 0.4, 0, 1)) + shut * 380, w = clamp((s - 0.2) / 0.12, 0, 1);
      this.panel(t, lerp(530, 370, ease(s / 0.16)), -26 * dir, 1 - shut, cold, () => this.rays(x, 380, 260, 40, t, '#ffffff80'), () => this.stand(b, x, y, 128 - s * 6, -dir, dt * slow, dir * (0.05 + s * 0.05)));
      if (shut < 0.4) for (let i = 0; i < 5; i++) { const an = i * 1.2566 + s * 2.6; hitBit(g, 'star', x + Math.cos(an) * 215, 130 + Math.sin(an) * 44, 30 + (i % 2) * 8, an * 2); }
      this.word(o.win ? '막타!' : '으악!', mid - dir * 285, 540 + wob(t, 5, 3), 112, 0.08 * dir, o.win ? '#ffe45c' : '#fff', w * (1 - shut) * (1.3 - 0.3 * ease((s - 0.28) / 0.15)));
    }
  }
}

/** 막타 컷씬을 끝까지 보여 준다 */
export async function finisher(root: HTMLElement, snd: Sound, blow: Blow): Promise<void> {
  warmHit();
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
