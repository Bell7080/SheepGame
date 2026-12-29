// 초원 전투판. 팀 그림(art-src/board)을 WebGL 한 장에 그리고 바람, 구름 그림자를 셰이더로 얹는다.
// 같은 계산이 유니티용 unity/meadow의 셰이더에 있다. 자리와 세기는 art-src/board/layout.json 한 곳에서 고친다.
// WebGL이 없거나 그림을 못 받거나 '움직임 줄이기'를 켰으면 정지 그림(BACKDROPS)이 그대로 보인다.
import L from '../../art-src/board/layout.json';
import { holding } from '../rig/live';
import { calm, clock } from './dom';

const W = 1280, H = 720;
/** 그림 원본의 배율: 무대 1픽셀에 원본 몇 픽셀인지, 발이 닿는 높이(0 위, 1 아래) */
const ART: Record<string, { k: number; foot: number }> = { tuft: { k: 4.5, foot: 0.84 }, flower: { k: 4.5, foot: 0.8 } };
const NAMES = ['ground', 'stitch', 'cloth', 'cloth-shadow', 'frame-left', 'frame-left-shadow', 'frame-right', 'frame-right-shadow', ...[0, 1, 2].flatMap(i => [`tuft-${i}`, `tuft-${i}-shadow`]), ...[0, 1].flatMap(i => [`flower-${i}`, `flower-${i}-shadow`])];

const VERT = `#version 300 es
in vec2 q; out vec2 uv; out vec2 p; uniform vec4 box; uniform float flip;
void main(){ uv = vec2(flip > .5 ? 1. - q.x : q.x, q.y); p = box.xy + q * box.zw; gl_Position = vec4(p.x / ${W}. * 2. - 1., 1. - p.y / ${H}. * 2., 0, 1); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 uv; in vec2 p; out vec4 o;
uniform sampler2D art; uniform vec4 box; uniform float flip, t, kind, amp, phase, gust, cloudSpeed; uniform vec2 tile; uniform vec3 light, dark, cloud, fold;
float hash(vec2 v){ v = fract(v * vec2(123.34, 456.21)); v += dot(v, v + 45.32); return fract(v.x * v.y); }
float noise(vec2 v){ vec2 i = floor(v), f = fract(v); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float fbm(vec2 v){ return noise(v) * .6 + noise(v * 2.1 + 7.3) * .28 + noise(v * 4.3 + 3.1) * .12; }
// 왼쪽에서 오른쪽으로 지나가는 바람. 잔잔한 흔들림에 이따금 돌풍이 얹힌다
float wind(float x, float ph){ return sin(t * 1.5 + x * .012 + ph) * .45 + sin(t * 2.9 + x * .031 + ph * 2.) * .2 + gust * pow(max(0., sin(t * .45 - x * .0035)), 4.); }
float shade(vec2 v){ return smoothstep(.50, .62, fbm((v + vec2(-t * cloudSpeed, t * cloudSpeed * .35)) / 330.)); }
void main(){
  if (kind < .5) {                                              // 잔디 바닥
    vec3 c = texture(art, p / tile).rgb; float n = fbm(p / 210. + 11.);
    c *= mix(dark, vec3(1), smoothstep(.36, .40, n)); c *= mix(vec3(1), light, smoothstep(.56, .60, n));   // 단색으로 나뉜 얼룩
    c *= mix(vec3(1), cloud, shade(p)); o = vec4(c, 1); return;
  }
  vec2 d = vec2(0);
  if (kind < 1.5) { float up = max(0., 1. - uv.y); d.x = amp * wind(p.x, phase) * up * up * 1.6; }     // 풀: 발은 붙어 있고 끝이 휜다
  else if (kind < 2.5) {                                        // 덤불 프레임: 화면 가장자리는 붙어 있고 안쪽 잎이 일렁인다
    vec2 b = min(p, vec2(${W}, ${H}) - p); float w = smoothstep(0., 80., min(b.x, b.y));
    d = amp * w * vec2(wind(p.x, p.y * .02) + .3 * sin(p.y * .11 + p.x * .06 + t * 2.3), .45 * sin(p.x * .07 + p.y * .03 + t * 1.8));
  }
  else if (kind > 3.5) {                                        // 보자기: 가운데는 가만히 있고 가장자리와 매듭이 나부낀다
    vec2 e = abs(uv - .5); float w = smoothstep(.34, .5, max(e.x, e.y));
    d = amp * w * vec2(wind(p.x, p.y * .015), .6 * wind(p.y, p.x * .012 + 1.7));
  }
  vec4 c = texture(art, uv - d / box.zw * vec2(flip > .5 ? -1. : 1., 1));
  if (kind > 3.5) {                                             // 바람에 천천히 밀리는 주름과 옅은 올
    vec2 f = vec2(p.x + p.y * .55, (p.y - p.x * .35) * .42) / 190.; f.x += .12 * sin(t * .35) - t * .012;
    c.rgb *= mix(vec3(1), fold, smoothstep(.54, .585, fbm(f + 4.))); c.rgb *= 1. + .018 * sin(p.x * 2.1) * sin(p.y * 2.1);
  }
  c.rgb *= mix(vec3(1), cloud, shade(p) * .8); o = c;
}`;

class Meadow {
  readonly cv = document.createElement('canvas');
  private readonly g: WebGL2RenderingContext; private readonly u: Record<string, WebGLUniformLocation | null> = {};
  private readonly tex = new Map<string, { t: WebGLTexture; w: number; h: number }>(); private time = 0; private last = 0; private drawn = 0; private lag = 16; dead = false;
  constructor() {
    const cv = this.cv, g = cv.getContext('webgl2', { alpha: false, antialias: false }); if (!g) throw new Error('WebGL2 없음'); this.g = g; cv.className = 'meadow'; cv.width = 1920; cv.height = 1080;
    const p = g.createProgram()!; for (const [k, s] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) { const o = g.createShader(k)!; g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(o) ?? ''); g.attachShader(p, o); }
    g.linkProgram(p); g.useProgram(p); for (const n of ['box', 'flip', 't', 'kind', 'amp', 'phase', 'gust', 'cloudSpeed', 'tile', 'light', 'dark', 'cloud', 'fold']) this.u[n] = g.getUniformLocation(p, n);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW); const q = g.getAttribLocation(p, 'q'); g.enableVertexAttribArray(q); g.vertexAttribPointer(q, 2, g.FLOAT, false, 0, 0);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.uniform1f(this.u.gust, L.wind.gust); g.uniform1f(this.u.cloudSpeed, L.ground.cloudSpeed); g.uniform2fv(this.u.tile, L.ground.tile); for (const n of ['light', 'dark', 'cloud'] as const) g.uniform3fv(this.u[n], L.ground[n]);
    g.uniform3fv(this.u.fold, L.shop.fold); cv.addEventListener('webglcontextlost', () => { this.dead = true; cv.remove(); });
  }
  async load(): Promise<void> {
    await Promise.all(NAMES.map(async n => {
      const i = new Image(); i.src = `board/${n}.webp`; await i.decode(); const g = this.g, t = g.createTexture()!, ground = n === 'ground';
      g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, i); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
      for (const a of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, a, ground ? g.REPEAT : g.CLAMP_TO_EDGE); this.tex.set(n, { t, w: i.width, h: i.height });
    }));
  }
  private quad(n: string, kind: number, x: number, y: number, w: number, h: number, amp = 0, phase = 0, flip = false): void {
    const g = this.g, u = this.u; g.bindTexture(g.TEXTURE_2D, this.tex.get(n)!.t); g.uniform4f(u.box, x, y, w, h); g.uniform1f(u.kind, kind); g.uniform1f(u.amp, amp); g.uniform1f(u.phase, phase); g.uniform1f(u.flip, flip ? 1 : 0); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  }
  shop = false;
  draw(t: number): void {
    const g = this.g; g.viewport(0, 0, this.cv.width, this.cv.height); g.uniform1f(this.u.t, t); this.quad('ground', 0, 0, 0, W, H);
    const S = L.shop, B = S.cloth; if (this.shop) { this.quad('cloth-shadow', 4, B.x, B.y, B.w, B.h, S.flutter); this.quad('cloth', 4, B.x, B.y, B.w, B.h, S.flutter); }
    else { const s = this.tex.get('stitch')!; this.quad('stitch', 3, L.stitch.x - s.w / 3, L.stitch.y - s.h / 3, s.w / 1.5, s.h / 1.5); }
    for (const e of this.shop ? S.sprites : L.sprites) {
      const kind = e.art.split('-')[0], { k, foot } = ART[kind], { w, h } = this.tex.get(e.art)!, dw = w / k * e.scale, dh = h / k * e.scale, x = e.x - dw / 2, y = e.y - dh * foot;
      this.quad(e.art + '-shadow', 3, x, y, dw, dh, 0, 0, e.flip); this.quad(e.art, 1, x, y, dw, dh, kind === 'tuft' ? L.wind.tuft : L.wind.flower, e.phase, e.flip);
    }
    for (const side of ['left', 'right']) for (const n of [`frame-${side}-shadow`, `frame-${side}`]) { const { w, h } = this.tex.get(n)!, dw = w / 1.5; this.quad(n, 2, side === 'left' ? 0 : W - dw, 0, dw, h / 1.5, this.shop ? S.frame : L.wind.frame); }
  }
  /** 화면에 붙어 있는 동안만, 모니터가 빨라도 초당 서른 번까지 그린다. 버거운 컴퓨터에서는 작게 그려 늘린다 */
  private on = false; run(): void { if (!this.on) { this.on = true; requestAnimationFrame(this.tick); } }
  private readonly tick = (now: number): void => {
    if (this.dead || !this.cv.isConnected) { this.last = 0; this.on = false; return; } requestAnimationFrame(this.tick);
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0; this.last = now; if (document.hidden || holding() || !clock.speed) return; this.time += dt * L.wind.speed; if (dt && dt < 0.1) this.lag += (dt * 1000 - this.lag) * 0.02; if (this.lag > 30 && this.cv.width > W) { this.cv.width = W; this.cv.height = H; } if (now - this.drawn < (document.querySelector('.tray.big') ? 62 : 30)) return; this.drawn = now; this.draw(this.time);
  };
}
let one: Promise<Meadow | null> | null = null;
const open = (): Promise<Meadow | null> => (one ??= (async () => { try { const m = new Meadow(); await m.load(); return m; } catch { return null; } })());
/** 전투판이나 보따리상 바닥(shop)에 움직이는 초원을 깐다. 준비될 때까지는 정지 그림이 보인다 */
export function grow(board: HTMLElement, shop = false): void {
  if (calm()) return; void open().then(m => { if (!m) return; if (m.dead) return; // 한 번 끊긴 컴퓨터에서는 이번 접속 동안 정지 그림으로 둔다
    m.shop = shop; m.draw(20); board.append(m.cv); m.run(); });
}
/** 정지 그림 만들기(tools/meadow-still.mjs) */
export const meadowStill = async (shop = false): Promise<string> => { const m = await open(); if (!m) return ''; m.shop = shop; m.draw(20); return m.cv.toDataURL('image/png'); };
