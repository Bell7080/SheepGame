// 소리의 앞문. 첫 입력 뒤에 켜진다.
// scene(장면, 지역)은 배경음, play(ev)는 전투 사건, ui(이름)는 단추와 이벤트, panel()은 음량 조절 단추.
import { CARDS } from '../sim/cards';
import { LEADER, type Ev, type NodeKind } from '../sim/types';
import { Music, hz } from './music';
import type { SongId } from './score';
import { Synth, type Spot } from './synth';
import { HITS, HIT_RATE, type HitName } from './hits';
import { speak } from './voices';
import { Mouth, unpack } from './speech';
import type { Beat } from './reading';
import { soundPanel } from './panel';

export type UiSound = 'tick' | 'charge' | 'pop' | 'pick' | 'snip' | 'no' | 'up' | 'coin' | 'baa' | 'bell' | 'step' | 'munch' | 'flame' | 'lose' | 'ting';
export type SceneName = 'title' | 'map' | 'win' | 'lose' | NodeKind;
export interface Mix { music: number; sfx: number; mute: boolean }

const REGION: readonly SongId[] = ['meadow', 'forest', 'snow'], BOSS: readonly SongId[] = ['alpha', 'bear', 'fox'];
const SAVE = 'sheep-night-sound';
const MID: Spot = { pan: 0, gain: 1 };
/** 리더 번호. 적은 그 리더의 목소리로 운다 */
const VOICE: Record<string, string> = { mary: 'nanny', gate: 'wolf', manager: 'wolf', king: 'alpha', rookie: 'wolf' };
export class Sound {
  private s: Synth | null = null;
  private m: Music | null = null;
  private mouth: Mouth | null = null;
  private place: [SceneName, number] = ['title', 0];
  /** 판 위 하수인의 id와 울음 종류, 소리가 나는 쪽 */
  private who = new Map<number, { id: string; beast: boolean; at: Spot }>();
  /** 지금 싸우는 적 리더 */
  foe = 'fox';
  mix: Mix = { music: 0.6, sfx: 0.8, mute: false };

  /** 컷씬 영상이 나오는 동안 게임 소리를 모두 재운다 */
  private asleep = false;
  away(on: boolean): void { this.asleep = on; this.level(on ? 0.08 : 0.4); }

  constructor() {
    try { const o = JSON.parse(localStorage.getItem(SAVE) ?? '{}') as Partial<Mix>; for (const k of ['music', 'sfx'] as const) if (typeof o[k] === 'number') this.mix[k] = Math.min(1, Math.max(0, o[k])); this.mix.mute = o.mute === true; } catch { /* 저장을 막은 브라우저 */ }
  }
  /** 사용자가 누른 순간에 부른다. 여러 번 불러도 된다. */
  unlock(): void {
    if (!this.s) {
      this.wire(new Synth(new AudioContext()));
      setInterval(() => { if (!document.hidden) this.m!.schedule(this.s!.now + 0.35); }, 90);
      document.addEventListener('visibilitychange', () => { const a = this.s!.ac as AudioContext; void (document.hidden ? a.suspend() : a.resume()); });
    }
    if (!document.hidden) void (this.s!.ac as AudioContext).resume();
  }
  /** 소리판을 붙인다. 파일로 뽑아 점검할 때는 OfflineAudioContext로 만든 판을 넣는다. */
  wire(s: Synth): Music { this.hits.clear(); this.s = s; this.mouth = null; this.m = new Music(s); this.level(0); this.scene(...this.place); return this.m; }
  setMix(p: Partial<Mix>): void { Object.assign(this.mix, p); this.level(0.05); try { localStorage.setItem(SAVE, JSON.stringify(this.mix)); } catch { /* 저장을 막은 브라우저 */ } }
  /** 음량 단추. 무대 오른쪽 위에 붙는다. */
  panel(): HTMLElement { return soundPanel(this); }
  private level(sec: number): void {
    const s = this.s; if (!s) return;
    const set = (g: GainNode, v: number) => { if (sec) g.gain.setTargetAtTime(v, s.now, sec); else g.gain.value = v; };
    set(s.music, 1.5 * this.mix.music ** 1.6); set(s.sfx, 1.2 * this.mix.sfx ** 1.6); set(s.mute, this.mix.mute || this.asleep ? 0 : 1);
  }

  // ───── 배경음 ─────
  /** 장면이 바뀔 때 부른다. 같은 지역의 지도와 전투는 한 곡으로 이어진다. */
  scene(name: SceneName, region = 0): void {
    this.place = [name, region]; this.who.clear();
    const m = this.m; if (!m) return;
    const r = Math.min(2, Math.max(0, region)), boss = name === 'boss';
    m.set(name === 'title' || name === 'win' || name === 'lose' ? name : (boss ? BOSS : REGION)[r]);
    m.level = boss || name === 'elite' ? 2 : name === 'battle' ? 1 : 0; m.fear = 0; m.rage = false; m.fire = name === 'fire';
  }
  /** 잠깐 배경음을 낮춰 큰 소리에 자리를 내준다. */
  private hush(to: number, sec: number): void { const s = this.s!, g = s.duck.gain, t = s.now; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.05); g.setTargetAtTime(1, t + sec, 0.5); }
  /** 지금 곡의 조에 맞는 음. 도수는 0부터 */
  private tone(deg: number, oct = 1): number { const five = this.m?.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9], k = ((this.m?.key ?? 60) % 12) + 60 + 12 * (oct - 1); return hz(k + five[((deg % 5) + 5) % 5] + 12 * Math.floor(deg / 5)); }

  // ───── 단추와 이벤트 ─────
  /** n은 ting에서 몇 번째 주사위인지. 뒤로 갈수록 높게 울린다 */
  ui(k: UiSound, n = 0): void {
    const s = this.s; if (!s) return;
    switch (k) {
      case 'tick': s.blip('sine', 700, 500, 0.05, 0.12); break;
      // 게이지가 차오르고 내려가는 소리. n은 0~10
      // 주사위가 판에서 탁 튀어오르는 소리
      case 'pop': s.puff(1400, 2600, 0.05, 0.22); s.blip('triangle', 190, 620, 0.1, 0.3); break;
      case 'charge': s.blip('triangle', 260 + n * 62, 300 + n * 66, 0.05, 0.09 + n * 0.006); break;
      case 'ting': { const f = 1320 * 2 ** ([0, 4, 7, 9, 12][n % 5] / 12); s.puff(1800, 700, 0.03, 0.3); s.chime(f, 0.2); s.chime(f * 2.01, 0.07); break; }
      case 'pick': this.rustle({ pan: 0, gain: 0.8 }, 0.2); s.baa(1.25 + Math.random() * 0.2, 0.14, 0.13); break;
      case 'snip': s.puff(5000, 2500, 0.06, 0.25); s.puff(5000, 2500, 0.06, 0.25, undefined, 0.08); break;
      case 'no': s.blip('triangle', 190, 140, 0.1, 0.24); s.blip('triangle', 150, 105, 0.14, 0.24, undefined, 0.11); break;
      case 'up': [0, 2, 4, 5].forEach((d, i) => s.chime(this.tone(d), 0.13, undefined, i * 0.08)); break;
      case 'coin': s.chime(1180, 0.12); s.chime(1570, 0.1, undefined, 0.07); break;
      case 'baa': s.baa(0.95 + Math.random() * 0.2, 0.6, 0.3); break;
      // 탁자에 놓인 큰 종
      case 'bell': s.blip('sine', 2100, 1500, 0.03, 0.2); for (const [r, v, d] of [[1, 0.3, 1.6], [2.02, 0.16, 1.1], [2.76, 0.13, 0.7], [5.4, 0.06, 0.3]]) s.blip('sine', 587 * r, 586 * r, d, v, undefined, 0, r === 1); break;
      case 'step': for (let i = 0; i < 4; i++) this.tread({ pan: i % 2 ? 0.15 : -0.15, gain: 1 }, i * 0.17, 0.4); break;
      case 'munch': for (let i = 0; i < 5; i++) { s.puff(2600 - i * 180, 900, 0.05, 0.26, undefined, i * 0.13); s.blip('triangle', 210 + (i % 2) * 40, 120, 0.05, 0.14, undefined, i * 0.13); } break;
      case 'flame': s.puff(300, 1900, 0.5, 0.35); for (let i = 0; i < 6; i++) s.puff(3800, 2200, 0.03, 0.22, undefined, 0.15 + Math.random() * 0.5, 2); break;
      case 'lose': s.baa(1.35, 0.35, 0.25); for (let i = 0; i < 5; i++) s.puff(800, 300, 0.06, 0.2 - i * 0.03, { pan: i * 0.18, gain: 1 }, 0.25 + i * 0.1); break;
    }
  }
  /** 대사의 글자 하나를 그 캐릭터 목소리로 읽는다 */
  murmur(id: string, beat: Beat): void { if (this.s) (this.mouth ??= new Mouth(this.s)).say(id, beat); }

  // ───── 들판 소리 재료 ─────
  /** 풀을 한 번 밟는다. heavy가 크면 무거운 발 */
  private tread(at: Spot, wait = 0, heavy = 0.4): void { const s = this.s!; s.puff(3200 - heavy * 900, 1300, 0.07, 0.2 + heavy * 0.1, at, wait, 0.7); s.blip('sine', 135 - heavy * 45, 52, 0.07 + heavy * 0.06, 0.12 + heavy * 0.4, at, wait); }
  /** 총총 뛰어간다. from에서 to로 자리를 옮기며 n번 */
  private trot(from: Spot, to: Spot, n: number, gap: number, wait = 0, heavy = 0.2): void { for (let i = 0; i < n; i++) this.tread({ pan: from.pan + ((to.pan - from.pan) * i) / Math.max(1, n - 1), gain: to.gain * (0.75 + 0.25 * (i % 2)) }, wait + i * gap * (i % 2 ? 0.88 : 1), heavy); }
  /** 수풀이 바스락거린다 */
  private rustle(at: Spot, vol: number, wait = 0): void { for (let i = 0; i < 6; i++) this.s!.puff(2600 + Math.random() * 2600, 1700 + Math.random() * 900, 0.05 + Math.random() * 0.07, vol * (0.5 + Math.random() * 0.5), at, wait + i * 0.055 + Math.random() * 0.03, 0.8); }

  // ───── 타격음 ─────
  private readonly hits = new Map<HitName, AudioBuffer[]>();
  /** 잇달아 들이받은 횟수. 이어질수록 음이 조금씩 올라간다 */
  private combo = 0;
  /** 만화풍 타격음 하나. 같은 소리가 되풀이되지 않게 녹음과 높이를 조금씩 바꾼다 */
  hit(name: HitName, vol = 1, at: Spot = MID, rate = 1, wait = 0): void {
    const s = this.s; if (!s) return; let all = this.hits.get(name);
    if (!all) { const d = atob(HITS[name].data); let from = 0; all = HITS[name].sizes.map(n => { const b = s.ac.createBuffer(1, n * 2, HIT_RATE); unpack(d, from, n, b.getChannelData(0)); from += n; return b; }); this.hits.set(name, all); }
    s.sample(all[Math.floor(Math.random() * all.length)], vol * 0.85, rate * (0.95 + Math.random() * 0.1), at, wait);
  }
  /** 달려 나가는 소리. 화면에서 발을 떼는 순간에 부른다 */
  dash(uid: number, power: number): void { this.hit('dash', 0.3, this.who.get(uid)?.at ?? MID, power > 5 ? 0.8 : power < 3 ? 1.2 : 1); }

  // ───── 전투 ─────
  play(e: Ev): void {
    const s = this.s; if (!s) return;
    const m = this.m!, u = 'uid' in e ? this.who.get(e.uid) : undefined, at = u?.at ?? MID, foe = (vol: number) => speak(s, VOICE[this.foe] ?? this.foe, this.foe !== 'mary', vol, MID);
    switch (e.t) {
      case 'turn': this.combo = 0; if (e.side === 'p') { s.chime(this.tone(2), 0.1); s.chime(this.tone(4), 0.1, undefined, 0.09); } else s.blip('triangle', 220, 150, 0.16, 0.14); break;
      case 'draw': if (e.side === 'p') { this.trot({ pan: 0.5, gain: 0.6 }, { pan: 0.1, gain: 0.8 }, 3, 0.075, 0, 0.1); if (Math.random() < 0.4) s.baa(1.4, 0.16, 0.08, undefined, 0.04); } break;
      case 'recycle': if (e.side === 'p') this.ui('step'); break;
      case 'play': case 'summon': {
        const p: Spot = { pan: (e.at - 2.5) * 0.18, gain: 1 }, big = e.unit.power >= 4, beast = CARDS[e.unit.id].kind === 'beast'; this.who.set(e.unit.uid, { id: e.unit.id, beast, at: p });
        this.hit('plop', big ? 0.7 : 0.5, p, big ? 0.75 : 1.1, 0.2); if (big) this.hit('thump', 0.6, p, 0.8, 0.2); speak(s, e.unit.id, beast, e.t === 'play' ? 1 : 0.6, p); break;
      }
      case 'attack': this.hit('scramble', 0.4, at, 1.1); if (u) speak(s, u.id, u.beast, 0.55, at); break;
      case 'rush': this.hit('herd', 0.7); if (e.side === 'p') s.baa(1.1, 0.35, 0.22); break;
      case 'poke': s.puff(3000, 900, 0.09, 0.3, at); s.blip('sine', 900, 320, 0.22, 0.12, at, 0.05); break;
      case 'quake': case 'burst': this.hit('big', 1, at, 0.8); this.hit('thump', 0.9, at, 0.7); break;
      case 'hurt': {
        // 약하면 콩, 보통이면 퍽, 세면 쾅 하고 튕긴다. 잇달아 맞히면 음이 올라간다
        const lead = e.uid < 0, up = 2 ** (Math.min(5, this.combo++) / 12), kind = e.dmg <= 2 ? 'soft' : e.dmg <= 5 ? 'mid' : 'big';
        this.hit(kind, kind === 'soft' ? 0.6 : 1, at, up); if (kind !== 'soft') this.hit('thump', kind === 'big' ? 1 : 0.6, at, kind === 'big' ? 0.8 : 1);
        if (kind === 'big') this.hit('spring', 0.45, at, 0.9, 0.09); if (lead) this.hit('squeak', 0.3, at, e.uid === LEADER.p ? 1.1 : 0.9, 0.03);
        if (e.uid === LEADER.p) m.fear = Math.min(1, Math.max(0, (9 - e.hp) / 9)); break; }
      case 'heal': [0, 2, 4].forEach((d, i) => s.chime(this.tone(d, 2), 0.08, undefined, i * 0.07)); if (e.uid === LEADER.p) m.fear = Math.min(1, Math.max(0, (9 - e.hp) / 9)); break;
      case 'shield': this.hit('spring', 0.55, at, 1.25); break;
      case 'buff': s.chime(this.tone(4, 2), 0.07, at); s.chime(this.tone(5, 2), 0.06, at, 0.06); break;
      case 'die': this.hit('poof', 0.7, at, u && !u.beast ? 1.15 : 0.95); if (u && !u.beast) s.baa(1.5, 0.3, 0.12, at); this.who.delete(e.uid); break;
      case 'item': s.puff(1600, 3200, 0.12, 0.2); if (e.id === 'whistle') for (const w of [0, 0.16]) s.cry({ type: 'sine', f: [2200, 2500, 2350], dur: 0.13, vol: 0.2, rough: 28, depth: 0.7, mouth: 2300 }, undefined, w); else if (e.id === 'shears') this.ui('snip'); else this.ui('up'); break;
      case 'turncoat': s.cry({ type: 'sine', f: [300, 900, 420, 700], dur: 0.6, vol: 0.22, mouth: 700, wet: true }, at); break;
      case 'freeze': case 'cold': s.blip('sine', 70, 38, 0.8, 0.5); s.puff(260, 120, 0.7, 0.4); break;
      case 'phase': this.hush(0.15, 1.6); s.blip('sawtooth', 90, 38, 1.1, 0.24); s.puff(200, 2600, 0.7, 0.3); foe(1.1); m.rage = true; break;
      case 'over': {
        this.hush(0.12, e.win ? 2.2 : 2.8); m.fear = 0;
        if (e.win) { [0, 2, 4, 5, 7].forEach((d, i) => s.chime(this.tone(d), 0.17, undefined, i * 0.11)); s.baa(1.1, 0.5, 0.16, { pan: -0.3, gain: 1 }, 0.6); s.baa(1.4, 0.4, 0.14, { pan: 0.3, gain: 1 }, 0.78); }
        else { [5, 4, 2, 0].forEach((d, i) => s.chime(this.tone(d), 0.17, undefined, i * 0.24)); s.blip('sine', 75, 36, 1.4, 0.4, undefined, 0.7); }
      }
    }
  }
}
