// 배차 담당 양. 판 위의 낙서와 같은 그림에 헤드셋만 씌우고, 몸 전체를 늘리고 기울여 표정을 낸다.
import { stamp } from '../art/portraits';
import { el } from './dom';

export type Mood = 'calm' | 'grin' | 'mad' | 'shock' | 'bored' | 'kind' | 'sad';
/** tall: 위아래로 늘어난 정도, lean: 기울기, shake: 떨림 */
interface Pose { tall: number; lean: number; shake: number }
const POSES: Record<Mood, Pose> = {
  calm: { tall: 1, lean: 0, shake: 0 }, grin: { tall: 1.04, lean: 0.07, shake: 0 }, mad: { tall: 1.1, lean: 0.1, shake: 2 }, shock: { tall: 1.24, lean: -0.05, shake: 5 },
  bored: { tall: 0.86, lean: -0.05, shake: 0 }, kind: { tall: 1.07, lean: 0.03, shake: 0 }, sad: { tall: 0.78, lean: -0.08, shake: 0 },
};
const INK = '#141014', W = 720, H = 600, FOOT = 585, /** 얼굴이 울타리 위로 보이게 올려 세운다 */ LIFT = 88;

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
    g.translate(W / 2 + Math.sin(t / 23) * p.shake, FOOT); g.rotate(p.lean); g.scale(1 / Math.sqrt(tall), tall); g.translate(0, -230 - LIFT);
    stamp(g, 'c_sulky', 0, 0, 560); this.headset(g); g.restore();
  }
  /** 좌표는 '앙?' 그림의 머리에 맞춘 것. 그 그림이 바뀌면 여기도 다시 맞춘다 */
  private headset(g: CanvasRenderingContext2D): void {
    g.lineCap = g.lineJoin = 'round';
    const line = (w: number, c: string, d: string) => { g.lineWidth = w; g.strokeStyle = c; g.stroke(new Path2D(d)); };
    const band = 'M40 45 C35 -75 190 -70 186 50', mic = 'M38 80 C40 138 80 142 112 122';
    line(30, INK, band); line(12, '#ffd02e', band); line(18, INK, mic);
    g.fillStyle = '#ffd02e'; g.strokeStyle = INK; g.lineWidth = 11;
    for (const [x, y, rx, ry] of [[36, 58, 27, 38], [116, 120, 16, 12]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.stroke(); }
  }
}
