// 배차 담당 양. 팀원이 그린 그림(art-src/team/guide.png) 하나를 놓고, 몸 전체를 늘리고 기울여 표정을 낸다.
import { stamp } from '../art/portraits';
import { el } from './dom';

export type Mood = 'calm' | 'grin' | 'mad' | 'shock' | 'bored' | 'kind' | 'sad';
/** tall: 위아래로 늘어난 정도, lean: 기울기, shake: 떨림 */
interface Pose { tall: number; lean: number; shake: number }
const POSES: Record<Mood, Pose> = {
  calm: { tall: 1, lean: 0, shake: 0 }, grin: { tall: 1.04, lean: 0.07, shake: 0 }, mad: { tall: 1.1, lean: 0.1, shake: 2 }, shock: { tall: 1.24, lean: -0.05, shake: 5 },
  bored: { tall: 0.86, lean: -0.05, shake: 0 }, kind: { tall: 1.07, lean: 0.03, shake: 0 }, sad: { tall: 0.78, lean: -0.08, shake: 0 },
};
const W = 720, H = 600, FOOT = 585, /** 얼굴이 울타리 위로 보이게 올려 세운다 */ LIFT = 80;

export class Teller {
  readonly canvas = el('canvas', 'teller');
  private readonly now: Pose = { ...POSES.calm };
  private to: Pose = POSES.calm;
  private talkUntil = 0; private last = 0;

  constructor() {
    this.canvas.width = W; this.canvas.height = H;
    const loop = (t: number) => { if (t - this.last > 30) { this.draw(t); this.last = t; } requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  mood(m: Mood): void { this.to = POSES[m]; }
  talk(ms: number): void { this.talkUntil = performance.now() + ms; }

  private draw(t: number): void {
    const p = this.now, k = Math.min(1, (t - this.last) / 110), g = this.canvas.getContext('2d')!;
    for (const key of Object.keys(p) as (keyof Pose)[]) p[key] += (this.to[key] - p[key]) * k;
    const talk = t < this.talkUntil ? Math.abs(Math.sin(t / 75)) * 0.05 : 0, tall = p.tall + Math.sin(t / 900) * 0.012 + talk;
    g.clearRect(0, 0, W, H); g.save();
    g.translate(W / 2 + Math.sin(t / 23) * p.shake, FOOT - LIFT); g.rotate(p.lean); g.scale(1 / Math.sqrt(tall), tall);
    stamp(g, 'q_guide', 0, -202, 500); g.restore();
  }
}
