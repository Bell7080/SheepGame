// 연주기. 악보를 조금 앞서 예약하고, 장면과 긴장에 따라 악기를 더하거나 뺀다.
import { SONGS, type Song, type SongId } from './score';
import type { Synth, Timbre } from './synth';

const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function midi(s: string): number { const m = /^([A-G])([#b]?)(\d)$/.exec(s)!; return 12 * (Number(m[3]) + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); }
export const hz = (n: number): number => 440 * 2 ** ((n - 69) / 12);

/** 가락 한 음: 몇 번째 칸에서 몇 칸 동안 */
type Line = Map<number, { n: number; len: number }>;
interface Ready { song: Song; chords: number[][][]; tunes: Line[] }
function read(song: Song): Ready {
  const line = (bars: readonly string[]): Line => {
    const m: Line = new Map(); let last: { n: number; len: number } | null = null;
    bars.join(' ').split(' ').forEach((k, i) => { if (k === '-') { if (last) last.len++; } else if (k === '.') last = null; else m.set(i, (last = { n: midi(k), len: 1 })); });
    return m;
  };
  const chords = (c: readonly string[]) => c.map(x => x.split(' ').map(midi));
  return { song, chords: [chords(song.a), chords(song.b)], tunes: [line(song.tuneA), line(song.tuneB)] };
}
const LOUD: Record<Timbre, number> = { bass: 1, pizz: 0.13, mallet: 0.17, reed: 0.055, box: 0.15, harp: 0.2, flute: 0.12, glass: 0.13, horn: 0.15 };

export class Music {
  /** 0 지도와 야영지, 1 전투, 2 사나운 무리와 보스 */
  level = 0;
  /** 저울이 위태로운 정도 0~1. 북과 떨리는 현이 더해진다 */
  fear = 0;
  /** 보스 두 번째 국면: 한 음 올리고 빨라진다 */
  rage = false;
  /** 모닥불 앞이면 불티 소리 */
  fire = false;
  id: SongId | null = null;
  private now!: Ready;
  private step = 0;
  private next = 0;
  constructor(private readonly s: Synth) {}

  get key(): number { return (this.id ? this.now.song.key : 60) + (this.rage ? 2 : 0); }
  get minor(): boolean { return this.id ? this.now.song.minor : false; }
  /** 곡을 바꾼다. 같은 곡이면 이어서 연주한다. */
  set(id: SongId, fade = 0.7): void {
    if (this.id === id) return;
    if (this.id) this.s.newSong(fade);
    this.next = this.s.now + (this.id ? fade * 0.75 : 0.05); this.id = id; this.now = read(SONGS[id]); this.step = 0; this.rage = false;
  }
  /** until 시각까지의 음을 예약한다. */
  schedule(until: number): void {
    if (!this.id) return;
    if (this.next < this.s.now - 0.2) this.next = this.s.now + 0.03;
    while (this.next < until) {
      const { song } = this.now, slow = this.id === 'lose' ? 1 + Math.min(0.5, this.step / 400) : 1;
      const len = (60 / song.speed / (this.rage ? 1.1 : 1)) * slow;
      this.play(this.next + (this.step % 2 ? len * (song.swing ?? 0) : 0), len);
      this.next += len; this.step++;
    }
  }

  private play(t: number, len: number): void {
    const s = this.s, { song, chords, tunes } = this.now, g = song.grid, i = this.step % g, at = Math.floor(this.step / g), bar = at % 8;
    // 네 바퀴가 한 묶음: 가락 A, 악기 바꾼 A, 반주만, 가락 B
    const loop = Math.floor(at / 8) % 4, part = loop === 3 ? 1 : 0, up = this.rage ? 2 : 0;
    const chord = chords[part][bar].map(n => n + up), root = chord[0], tri = chord.slice(1);
    const lv = this.level, calm = lv === 0, whole = g * len;

    // 화음 깔개
    if (i === 0) {
      const v = song.groove === 'hunt' || song.groove === 'sneak' ? 0.008 : calm ? 0.017 : 0.012;
      for (const n of tri) s.pad(hz(n), t, whole, v, song.air === 'wind' ? 1300 : 800);
      if (this.fear > 0.3) s.pad(hz(root + 12), t, whole, 0.02 * this.fear, 420);
    }
    // 가락. 지도에서는 한 바퀴 걸러 쉬어 귀를 비운다
    const lone = song.groove === 'lullaby', note = tunes[part].get(bar * g + i), rest = loop === 2 || (calm && !lone && loop === 1);
    if (note && !rest) {
      const kind = song.lead[loop === 1 || (loop === 3 && !calm) ? 1 : 0], long = kind === 'flute' || kind === 'horn' || kind === 'reed';
      const d = long ? note.len * len * 0.94 : Math.max(0.35, Math.min(2.2, note.len * len * 1.5));
      s.pluck(hz(note.n + up), t, d, LOUD[kind] * (calm && !lone ? 0.75 : 1), kind);
      // 보스의 분노: 한 옥타브 아래에서 따라 부른다
      if (this.rage) s.pluck(hz(note.n + up - 12), t, note.len * len * 0.9, 0.07, 'horn');
    }
    this.backing(song, t, len, i, bar, root, tri);
    this.nature(song, t, whole, i, at);
  }

  private backing(song: Song, t: number, len: number, i: number, bar: number, root: number, tri: number[]): void {
    const s = this.s, lv = this.level, calm = lv === 0, last = bar % 4 === 3, bass = (n: number, d: number, v: number) => s.pluck(hz(n < 34 ? n + 12 : n), t, d, v, 'bass');
    const strum = (kind: Timbre, v: number, d: number) => { for (const n of tri) s.pluck(hz(n), t, d, v, kind); };
    switch (song.groove) {
      case 'lullaby': if (i === 0) bass(root, 1.2, 0.24); if (i % 2 === 0) s.pluck(hz(tri[i / 2]), t, 1.1, 0.09, 'harp'); break;
      case 'jig':
        if (i === 0) bass(root, calm ? 0.9 : 0.4, calm ? 0.24 : 0.34); s.pluck(hz([tri[0], tri[1], tri[2], tri[1], tri[2], tri[1]][i] + 12), t, 0.6, calm ? 0.055 : 0.045, 'harp');
        if (calm) break;
        if (i === 3) bass(root + 7, 0.3, 0.26); if (i === 2 || i === 5) { strum('pizz', 0.045, 0.12); s.hat(t, 0.035); } if (i === 0) s.kick(t, 0.3); if (i === 3) s.snap(t, 0.13); break;
      case 'creep':
        if (i === 0) bass(root, 1.1, 0.32); if (calm) { if (i === 4) s.pluck(hz(tri[bar % 3] + 12), t, 1.4, 0.05, 'glass'); break; }
        if (i === 3) bass(root, 0.2, 0.2); if (i === 4) bass(root + 12, 0.2, 0.24); if (i === 6) strum('pizz', 0.05, 0.14);
        if (i === 0) s.kick(t, 0.28); if (i === 2 || i === 5 || (last && i === 7)) s.block(t, i === 5 ? 620 : 830, 0.08); if (i % 2) s.hat(t, 0.022); break;
      case 'sleigh':
        if (i === 0) bass(root, 0.9, 0.3); if (i === 2 || i === 4) s.pluck(hz(tri[i / 2] + 12), t, 0.9, 0.075, 'box'); if (calm) break;
        s.hat(t, i % 2 ? 0.02 : 0.045); if (i === 0) s.kick(t, 0.34); if (i === 2 || i === 4) { strum('pizz', 0.045, 0.12); s.snap(t, i === 4 ? 0.13 : 0.06); } if (i === 5) bass(root + 7, 0.2, 0.2); break;
      case 'sneak': {
        const walk = [root, root + 7, root + 12, last ? root + 1 : root + 10]; if (i % 2 === 0) bass(walk[i / 2], 0.24, 0.36);
        if (i === 2 || i === 6) { s.snap(t, 0.16); strum('pizz', 0.05, 0.1); } s.hat(t, i % 2 ? 0.04 : 0.02); if (i === 3 && bar % 2) s.block(t, 1040, 0.07); if (i === 0) s.kick(t, 0.32); break;
      }
      case 'stomp':
        if (i === 0) { bass(root, 0.6, 0.28); s.boom(t, 0.26); } if (i === 2 || i === 4) { strum('reed', 0.018, 0.16); s.snap(t, 0.1); } if (i === 4 && last) s.boom(t, 0.2); if (i === 5) bass(root + (last ? 1 : 7), 0.2, 0.18); break;
      case 'hunt':
        bass(root + (i % 4 === 3 ? 12 : 0), 0.16, i % 2 ? 0.22 : 0.34); if (i === 0 || i === 3 || i === 6) s.kick(t, i ? 0.32 : 0.46); if (i === 2 || i === 6) s.snare(t, 0.12); s.hat(t, 0.026); if (i === 4) strum('pizz', 0.05, 0.12); if (last && i > 5) s.boom(t, 0.3); break;
    }
    if (lv < 2 && this.fear < 0.55) return;
    // 위태로우면 심장 소리와 떨리는 현
    if (i === 0 || i === 1) s.boom(t, i ? 0.16 : 0.26);
    if (this.rage || this.fear > 0.55) for (const k of [0, 0.5]) s.pluck(hz(tri[2] + 12), t + k * len, 0.09, 0.03, 'pizz');
  }

  private nature(song: Song, t: number, whole: number, i: number, bar: number): void {
    const s = this.s, v = this.level ? 0.75 : 1.2;
    if (this.fire && Math.random() < 0.6) s.crack(t + Math.random() * 0.2, 0.05 + Math.random() * 0.12);
    if (i !== 0) return;
    // 밤 들판의 옅은 바람은 어디에나 분다. 고개에서는 세다
    if (song.air !== 'none' && song.air !== 'wind' && bar % 4 === 0) s.wind(t, whole * 4.4, 0.022 * v, 300, 520 + Math.random() * 200);
    if (song.air === 'crickets' && bar % 2 === 0) for (let k = 0; k < 9; k++) s.speck(t + 0.3 + Math.floor(k / 3) * 0.22 + (k % 3) * 0.045, 4300, 4250, 0.035, 0.012 * v, 0.2);
    if (song.air === 'drops' && Math.random() < 0.7) { const f = 900 + Math.random() * 900; s.speck(t + Math.random() * whole, f, f * 1.7, 0.07, 0.04 * v, 0.9); }
    if (song.air === 'wind' && bar % 3 === 0) s.wind(t, whole * 3.2, 0.07 * v, 380, 760 + Math.random() * 400);
  }
}
