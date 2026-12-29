// 웹 오디오로 소리를 빚는 가장 아래층. 타격음과 말소리만 녹음을 쓴다.
export type Timbre = 'bass' | 'pizz' | 'mallet' | 'reed' | 'box' | 'harp' | 'flute' | 'glass' | 'horn';
/** 울음소리 한 번의 생김새 */
export interface Cry { type: OscillatorType; /** 이어 갈 음높이들 */ f: number[]; dur: number; vol: number; /** 떨림 빠르기(Hz)와 깊이(0~1) */ rough?: number; depth?: number; /** 목청 필터 */ mouth?: number; q?: number; wet?: boolean }
/** 효과음이 나는 위치: 좌우(-1~1)와 크기 */
export interface Spot { pan: number; gain: number }
const HERE: Spot = { pan: 0, gain: 1 };

export class Synth {
  readonly sfx: GainNode;
  readonly music: GainNode;
  readonly mute: GainNode;
  /** 메뉴가 열리면 배경음을 먹먹하게 만드는 필터 */
  readonly tone: BiquadFilterNode;
  readonly duck: GainNode;
  private readonly echo: DelayNode;
  private readonly hiss: AudioBuffer;
  /** 넓은 방 울림. 곡의 젖은 소리가 이리로 간다 */
  private readonly hall: ConvolverNode;
  /** 지금 곡이 나가는 길(마른 소리, 젖은 소리). 곡을 바꾸면 앞 곡의 길만 서서히 닫는다 */
  private dry: GainNode;
  private wet: GainNode;

  constructor(readonly ac: BaseAudioContext) {
    const gain = (v: number): GainNode => { const g = ac.createGain(); g.gain.value = v; return g; };
    this.sfx = gain(1); this.music = gain(1); this.mute = gain(1); this.duck = gain(1);
    this.tone = ac.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 9000;
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 8; lim.attack.value = 0.003; lim.release.value = 0.16;
    this.music.connect(this.tone).connect(this.duck).connect(this.mute); this.sfx.connect(this.mute); this.mute.connect(lim).connect(ac.destination);
    this.echo = ac.createDelay(0.6); this.echo.delayTime.value = 0.21;
    const back = gain(0.34), damp = ac.createBiquadFilter(); damp.type = 'lowpass'; damp.frequency.value = 2400;
    this.echo.connect(damp).connect(back).connect(this.echo); damp.connect(this.sfx);
    this.hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = this.hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const len = Math.floor(ac.sampleRate * 2.2), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const w = ir.getChannelData(c); let y = 0; for (let i = 0; i < len; i++) { const k = i / len; y += (Math.random() * 2 - 1 - y) * (0.55 - 0.45 * k); w[i] = y * (1 - k) ** 3.2; } }
    this.hall = ac.createConvolver(); this.hall.buffer = ir; this.hall.connect(this.music);
    this.dry = gain(1); this.wet = gain(1); this.dry.connect(this.music); this.wet.connect(this.hall);
  }
  get now(): number { return this.ac.currentTime; }

  /** 앞 곡을 sec 동안 지우고 새 곡이 나갈 길을 연다 */
  newSong(sec: number): void {
    for (const g of [this.dry, this.wet]) { g.gain.setValueAtTime(1, this.now); g.gain.linearRampToValueAtTime(0, this.now + sec); }
    const old = [this.dry, this.wet]; setTimeout(() => old.forEach(g => g.disconnect()), sec * 1000 + 3000);
    this.dry = this.ac.createGain(); this.wet = this.ac.createGain(); this.dry.connect(this.music); this.wet.connect(this.hall);
  }
  /** 곡의 소리를 마른 길과 젖은 길로 나눠 보낸다 */
  private toSong(g: AudioNode, send = 0): void {
    g.connect(this.dry);
    if (send) { const v = this.ac.createGain(); v.gain.value = send; g.connect(v).connect(this.wet); }
  }

  /** 0 → vol → 0 으로 부드럽게 */
  private env(t: number, dur: number, vol: number, attack = 0.008): GainNode {
    const g = this.ac.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack + 0.01, dur));
    return g;
  }
  private out(g: AudioNode, at: Spot, wet = false): void {
    let n = g;
    if (at.pan) { const p = this.ac.createStereoPanner(); p.pan.value = at.pan; g.connect(p); n = p; }
    n.connect(this.sfx); if (wet) n.connect(this.echo);
  }
  /** 녹음한 소리 하나를 튼다 */
  sample(buf: AudioBuffer, vol: number, rate: number, at: Spot = HERE, wait = 0): void {
    const src = this.ac.createBufferSource(), g = this.ac.createGain(), t = this.now + wait; src.buffer = buf; src.playbackRate.value = rate; g.gain.value = vol * at.gain; src.connect(g); this.out(g, at); src.start(t);
  }
  /** 말소리가 나가는 길 */
  voice(g: AudioNode): void { this.out(g, HERE); }
  private osc(type: OscillatorType, f: number, t: number, dur: number): OscillatorNode {
    const o = this.ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(t + dur + 0.03); return o;
  }

  // ───── 악기 ─────
  pluck(f: number, t: number, dur: number, vol: number, kind: Timbre): void {
    if (kind === 'flute' || kind === 'horn') { this.blow(f, t, dur, vol, kind); return; }
    const g = this.env(t, dur, vol, kind === 'reed' ? 0.02 : 0.005); this.toSong(g, kind === 'bass' ? 0 : kind === 'box' || kind === 'glass' ? 0.5 : 0.22);
    if (kind === 'box' || kind === 'glass') {
      // 오르골과 유리종: 기음 위에 어긋난 배음이 먼저 사라진다
      this.osc('sine', f, t, dur).connect(g);
      const [r, k] = kind === 'box' ? [3.01, 0.3] : [2.74, 0.45], e = this.env(t, dur * 0.4, vol * k, 0.003); this.osc('sine', f * r, t, dur * 0.4).connect(e); this.toSong(e, 0.4);
      return;
    }
    if (kind === 'harp') {
      const lp = this.ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(500, t + dur);
      this.osc('triangle', f, t, dur).connect(lp).connect(g); return;
    }
    if (kind === 'mallet') {
      // 마림바: 기음 + 금방 사라지는 4배음
      this.osc('sine', f, t, dur).connect(g);
      const k = this.env(t, 0.07, vol * 0.5, 0.003); this.osc('sine', f * 4, t, 0.07).connect(k); this.toSong(k);
      return;
    }
    const lp = this.ac.createBiquadFilter(); lp.type = 'lowpass';
    const top = kind === 'bass' ? 1100 : kind === 'pizz' ? 2600 : 1700;
    lp.frequency.setValueAtTime(top, t); lp.frequency.exponentialRampToValueAtTime(kind === 'reed' ? 1200 : 240, t + dur);
    this.osc(kind === 'reed' ? 'square' : kind === 'bass' ? 'triangle' : 'sawtooth', f, t, dur).connect(lp).connect(g);
  }
  private hit(t: number, dur: number, vol: number, type: BiquadFilterType, f: number, q = 1): void {
    const s = this.ac.createBufferSource(), b = this.ac.createBiquadFilter(), g = this.env(t, dur, vol, 0.002);
    s.buffer = this.hiss; b.type = type; b.frequency.value = f; b.Q.value = q;
    s.connect(b).connect(g); this.toSong(g, 0.12); s.start(t, Math.random() * 0.5, dur + 0.03);
  }
  /** 입으로 부는 소리. flute는 숨이 섞인 오카리나, horn은 낮고 둥근 뿔피리 */
  private blow(f: number, t: number, dur: number, vol: number, kind: 'flute' | 'horn'): void {
    const g = this.ac.createGain(), o = this.osc(kind === 'horn' ? 'sawtooth' : 'triangle', f, t, dur + 0.12), lp = this.ac.createBiquadFilter(), att = kind === 'horn' ? 0.09 : 0.05;
    lp.type = 'lowpass'; lp.frequency.value = kind === 'horn' ? Math.min(900, f * 3.2) : f * 3;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(att, dur * 0.4)); g.gain.linearRampToValueAtTime(vol * 0.72, t + dur * 0.8); g.gain.linearRampToValueAtTime(0, t + dur + 0.1);
    if (dur > 0.35) { const v = this.osc('sine', 5.1, t, dur + 0.1), d = this.ac.createGain(); d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(f * 0.009, t + dur * 0.8); v.connect(d).connect(o.frequency); }
    o.connect(lp).connect(g); this.toSong(g, 0.45);
    if (kind === 'flute') { const s = this.ac.createBufferSource(), b = this.ac.createBiquadFilter(), n = this.env(t, 0.12, vol * 0.35, 0.02); s.buffer = this.hiss; b.type = 'bandpass'; b.frequency.value = f * 2; b.Q.value = 1.5; s.connect(b).connect(n); this.toSong(n, 0.3); s.start(t, Math.random() * 0.5, 0.15); }
  }
  /** 길게 깔리는 화음 한 음. 살짝 어긋난 두 줄 */
  pad(f: number, t: number, dur: number, vol: number, bright = 900): void {
    const g = this.ac.createGain(), lp = this.ac.createBiquadFilter(), a = Math.min(0.7, dur * 0.35); lp.type = 'lowpass'; lp.frequency.value = bright;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setValueAtTime(vol, t + dur - a * 0.5); g.gain.linearRampToValueAtTime(0, t + dur + 0.5);
    for (const c of [0.9965, 1.0035]) this.osc('sawtooth', f * c, t, dur + 0.5).connect(lp); lp.connect(g); this.toSong(g, 0.5);
  }
  /** 곡 뒤에 깔리는 바람. 필터가 천천히 오르내린다 */
  wind(t: number, dur: number, vol: number, f0: number, f1: number): void {
    const s = this.ac.createBufferSource(), b = this.ac.createBiquadFilter(), g = this.ac.createGain(); s.buffer = this.hiss; s.loop = true; b.type = 'bandpass'; b.Q.value = 2.2;
    b.frequency.setValueAtTime(f0, t); b.frequency.linearRampToValueAtTime(f1, t + dur * 0.45); b.frequency.linearRampToValueAtTime(f0 * 0.9, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.45); g.gain.linearRampToValueAtTime(0, t + dur); s.connect(b).connect(g); this.toSong(g, 0.2); s.start(t); s.stop(t + dur);
  }
  /** 배경에 섞이는 작은 소리(풀벌레, 물방울, 불티). f0에서 f1로 */
  speck(t: number, f0: number, f1: number, dur: number, vol: number, send = 0.4): void {
    const g = this.env(t, dur, vol, 0.004), o = this.osc('sine', f0, t, dur); o.frequency.exponentialRampToValueAtTime(f1, t + dur); o.connect(g); this.toSong(g, send);
  }
  crack(t: number, v: number): void { this.hit(t, 0.025, v, 'bandpass', 1800 + Math.random() * 2600, 3); }
  /** 큰북. 멀리서 울린다 */
  boom(t: number, v: number): void { const g = this.env(t, 0.5, v, 0.004), o = this.osc('sine', 96, t, 0.5); o.frequency.exponentialRampToValueAtTime(42, t + 0.3); o.connect(g); this.toSong(g, 0.3); }
  hat(t: number, v: number): void { this.hit(t, 0.035, v, 'highpass', 7200); }
  snap(t: number, v: number): void { this.hit(t, 0.06, v, 'bandpass', 2100, 2.4); }
  snare(t: number, v: number): void { this.hit(t, 0.12, v, 'bandpass', 1500, 0.6); }
  block(t: number, f: number, v: number): void { const g = this.env(t, 0.06, v, 0.002); this.osc('sine', f, t, 0.06).connect(g); this.toSong(g, 0.3); }
  kick(t: number, v: number): void {
    const g = this.env(t, 0.16, v, 0.003), o = this.osc('sine', 140, t, 0.16); o.frequency.exponentialRampToValueAtTime(46, t + 0.11); o.connect(g); this.toSong(g);
  }

  // ───── 효과음 재료 ─────
  /** f0에서 f1로 미끄러지는 음 */
  blip(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, at: Spot = HERE, wait = 0, wet = false): void {
    if (at.gain < 0.03) return;
    const t = this.now + wait, o = this.osc(type, f0, t, dur), g = this.env(t, dur, vol * at.gain);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); o.connect(g); this.out(g, at, wet);
  }
  /** 바람, 천, 씹는 소리. 필터가 f0에서 f1로 움직인다 */
  puff(f0: number, f1: number, dur: number, vol: number, at: Spot = HERE, wait = 0, q = 0.9): void {
    if (at.gain < 0.03) return;
    const t = this.now + wait, s = this.ac.createBufferSource(), b = this.ac.createBiquadFilter(), g = this.env(t, dur, vol * at.gain, Math.min(0.03, dur * 0.25));
    s.buffer = this.hiss; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
    s.connect(b).connect(g); s.start(t, Math.random() * 0.4, dur + 0.03); this.out(g, at);
  }
  /** 뚱~땅: 고무줄처럼 흔들리는 음 */
  boing(f: number, dur: number, vol: number, at: Spot = HERE, wait = 0, wob = 0.45): void {
    if (at.gain < 0.03) return;
    const t = this.now + wait, n = 48, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const k = i / (n - 1); c[i] = f * (1 + wob * Math.exp(-3.2 * k) * Math.sin(k * dur * 78) + 0.35 * k); }
    const o = this.ac.createOscillator(), g = this.env(t, dur, vol * at.gain); o.type = 'triangle';
    o.frequency.setValueCurveAtTime(c, t, dur); o.start(t); o.stop(t + dur + 0.02); o.connect(g); this.out(g, at);
  }
  /** 매애애: 톱니파를 입 모양 필터 두 개에 통과시키고 떤다 */
  baa(pitch: number, dur: number, vol: number, at: Spot = HERE, wait = 0): void {
    if (at.gain < 0.03) return;
    const t = this.now + wait, o = this.osc('sawtooth', 330 * pitch, t, dur), g = this.env(t, dur, vol * at.gain, 0.04), trem = this.ac.createGain();
    o.frequency.linearRampToValueAtTime(395 * pitch, t + dur * 0.2); o.frequency.linearRampToValueAtTime(300 * pitch, t + dur);
    trem.gain.value = 0.62; const l = this.osc('sine', 13, t, dur), d = this.ac.createGain(); d.gain.value = 0.38; l.connect(d).connect(trem.gain);
    for (const [f, k] of [[820 * pitch, 1], [1750 * pitch, 0.7]]) { const b = this.ac.createBiquadFilter(), v = this.ac.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 3.5; v.gain.value = k * 1.6; o.connect(b).connect(v).connect(trem); }
    trem.connect(g); this.out(g, at);
  }
  /** 짐승 울음. 음높이를 따라 미끄러지고, 떨림으로 거칠게 만든다 */
  cry(c: Cry, at: Spot = HERE, wait = 0): void {
    if (at.gain < 0.03) return;
    const t = this.now + wait, o = this.ac.createOscillator(), g = this.env(t, c.dur, c.vol * at.gain, Math.min(0.05, c.dur * 0.2)), b = this.ac.createBiquadFilter(), am = this.ac.createGain();
    o.type = c.type; o.frequency.setValueAtTime(c.f[0], t); c.f.slice(1).forEach((f, i) => o.frequency.exponentialRampToValueAtTime(f, t + (c.dur * (i + 1)) / (c.f.length - 1)));
    b.type = 'bandpass'; b.frequency.value = c.mouth ?? 900; b.Q.value = c.q ?? 0.8; am.gain.value = 1 - (c.depth ?? 0) / 2;
    if (c.rough) { const l = this.osc('triangle', c.rough, t, c.dur), d = this.ac.createGain(); d.gain.value = (c.depth ?? 0.5) / 2; l.connect(d).connect(am.gain); }
    o.start(t); o.stop(t + c.dur + 0.03); o.connect(b).connect(am).connect(g); this.out(g, at, c.wet);
  }
  chime(f: number, vol: number, at: Spot = HERE, wait = 0): void {
    this.blip('sine', f, f * 0.998, 0.55, vol, at, wait, true); this.blip('sine', f * 2.76, f * 2.75, 0.22, vol * 0.45, at, wait);
  }
}
