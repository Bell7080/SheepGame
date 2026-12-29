// 휴식처 모닥불. 파츠 그림(art-src/campfire/parts)을 관절처럼 휘고, 글로우를 셰이더로 얹는다. 같은 계산이 unity/campfire에 있다.
// 자리와 세기는 art-src/campfire/campfire.json 한 곳에서 고친다. WebGL이 없거나 '움직임 줄이기'면 정지 그림(campfire/still.webp)이 보인다.
import C from '../../art-src/campfire/campfire.json';
import { holding } from '../rig/live';
import { calm, clock, el } from './dom';

interface Part { art: string; x: number; y: number; w: number; bend?: number; speed?: number; phase?: number; stretch?: number }
const [BX, BY, BW, BH] = C.box, PARTS = C.parts as Part[], JOINTS = 4, ROWS = 32, COLS = 4;
const VERT = `#version 300 es
in vec2 pos; in vec2 st; out vec2 uv; out vec2 p; void main(){ uv = st; p = pos; vec2 q = (pos - vec2(${BX}., ${BY}.)) / vec2(${BW}., ${BH}.); gl_Position = vec4(q.x * 2. - 1., 1. - q.y * 2., 0, 1); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 uv; in vec2 p; out vec4 o; uniform sampler2D art; uniform float glow, alpha, t, flick, grain; uniform vec4 pool; uniform vec3 poolC, halo, haloC;
float hash(vec2 v){ v = fract(v * vec2(123.34, 456.21)); v += dot(v, v + 45.32); return fract(v.x * v.y); }
float noise(vec2 v){ vec2 i = floor(v), f = fract(v); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
void main(){
  if (glow < .5) { o = texture(art, uv) * alpha; return; }
  vec2 v = (p - pool.xy) / pool.zw; float d = length(v) / flick; vec2 dir = v / max(length(v), .001);
  d += (noise(dir * 2.2 + vec2(0, t * .35)) - .5) * .16 * smoothstep(.1, .8, d);           // 손으로 칠한 듯 가장자리가 천천히 일렁인다
  float a = max(0., 1. - d), soft = a * a * (3. - 2. * a), k = soft * 4., band = (floor(k) + smoothstep(.35, .65, fract(k))) / 4.;
  float h = max(0., 1. - length(p - halo.xy) / (halo.z * flick)); h = h * h * (3. - 2. * h);
  vec3 c = poolC * mix(soft, band, .45) + haloC * h * h; c *= flick; c += (hash(p + fract(t)) - .5) * grain * min(1., (a + h) * 3.);
  o = vec4(max(c, 0.), 0);                                                               // 알파 0: 아래 그림에 더하기만 한다
}`;
/** 밝기와 크기의 은은한 흔들림. 1 안팎 */
export const flicker = (t: number): number => 1 + C.glow.flicker * (0.5 * Math.sin(t * 1.7) + 0.3 * Math.sin(t * 4.3 + 1.3) + 0.2 * Math.sin(t * 7.9 + 0.4));
/** 관절 k의 꺾임. 위로 갈수록 늦게, 크게 따라온다 */
const joint = (e: Part, k: number, t: number): number => { const a = t * 2.1 * (e.speed ?? 1) + (e.phase ?? 0) - k * 0.75; return (e.bend ?? 0) * C.sway.bend * ((k + 1) / JOINTS) * (Math.sin(a) * 0.65 + Math.sin(a * 1.9 + 1.1) * 0.35); };

class Fire {
  readonly cv = el('canvas', 'campfire'); private readonly g: WebGL2RenderingContext; private readonly u: Record<string, WebGLUniformLocation | null> = {};
  private readonly tex = new Map<string, { t: WebGLTexture; k: number }>(); private time = 20; private last = 0; private drawn = 0; dead = false;
  constructor() {
    const g = this.cv.getContext('webgl2', { antialias: false, premultipliedAlpha: true }); if (!g) throw new Error('WebGL2 없음'); this.g = g; this.cv.width = BW * 1.5; this.cv.height = BH * 1.5; this.cv.style.cssText = `left:${BX}px;top:${BY}px;width:${BW}px;height:${BH}px`;
    const p = g.createProgram()!; for (const [k, s] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) { const o = g.createShader(k)!; g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(o) ?? ''); g.attachShader(p, o); }
    g.linkProgram(p); g.useProgram(p); for (const n of ['glow', 'alpha', 't', 'flick', 'grain', 'pool', 'poolC', 'halo', 'haloC']) this.u[n] = g.getUniformLocation(p, n);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); for (const [n, o] of [['pos', 0], ['st', 8]] as const) { const a = g.getAttribLocation(p, n); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 16, o); }
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); const G = C.glow; g.uniform1f(this.u.grain, G.grain); g.uniform4f(this.u.pool, G.x, G.y, G.rx, G.ry); g.uniform3f(this.u.halo, G.x, G.haloY, G.halo);
    g.uniform3fv(this.u.poolC, G.pool.map(c => c * G.poolPower)); g.uniform3fv(this.u.haloC, G.haloColor.map(c => c * G.haloPower)); this.cv.addEventListener('webglcontextlost', () => { this.dead = true; this.cv.remove(); });
  }
  async load(): Promise<void> {
    await Promise.all([...new Set([...PARTS, ...C.rise].map(e => e.art))].map(async n => {
      const i = new Image(); i.src = `campfire/${n}.png`; await i.decode(); const g = this.g, t = g.createTexture()!; g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, i); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); for (const a of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, a, g.CLAMP_TO_EDGE); this.tex.set(n, { t, k: i.height / i.width });
    }));
  }
  private strip(v: number[], art?: string, alpha = 1): void {
    const g = this.g; g.uniform1f(this.u.glow, art ? 0 : 1); g.uniform1f(this.u.alpha, alpha); if (art) g.bindTexture(g.TEXTURE_2D, this.tex.get(art)!.t);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.STREAM_DRAW); g.drawArrays(g.TRIANGLE_STRIP, 0, v.length / 4);
  }
  /** 뿌리(x, y)에서 위로 관절을 이어 간다. 각도를 관절 둘레에서 부드럽게 더해 꺾인 자국이 없다 */
  private part(e: Part, t: number): void {
    const s = 1 + (e.stretch ?? 0) * Math.sin(t * 3.1 * (e.speed ?? 1) + (e.phase ?? 0) * 2), w = e.w / Math.sqrt(s), h = e.w * this.tex.get(e.art)!.k * s, rows = e.bend ? ROWS : 1, th = Array.from({ length: JOINTS }, (_, k) => joint(e, k, t)), v: number[] = [];
    let x = e.x, y = e.y; for (let i = 0; i <= rows; i++) {
      const q = i / rows; let a = 0; if (e.bend) for (let k = 0; k < JOINTS; k++) { const z = Math.min(1, Math.max(0, q * JOINTS - k)); a += th[k] * z * z * (3 - 2 * z); }
      if (i) { x += Math.sin(a) * h / rows; y -= Math.cos(a) * h / rows; } const nx = Math.cos(a) * w, ny = Math.sin(a) * w; for (let c = 0; c <= COLS; c++) { const m = c / COLS; v.push(x + nx * (m - 0.5), y + ny * (m - 0.5), m, 1 - q); }
    }
    for (let c = 0; c < COLS; c++) { const s: number[] = []; for (let i = 0; i <= rows; i++) { const o = (i * (COLS + 1) + c) * 4; s.push(...v.slice(o, o + 8)); } this.strip(s, e.art); }
  }
  draw(t: number): void {
    const g = this.g; g.viewport(0, 0, this.cv.width, this.cv.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.uniform1f(this.u.t, t); g.uniform1f(this.u.flick, flicker(t));
    this.strip([BX, BY, 0, 0, BX + BW, BY, 1, 0, BX, BY + BH, 0, 1, BX + BW, BY + BH, 1, 1]); for (const e of PARTS) this.part(e, t);
    for (const e of C.rise) {
      const q = (t / e.life + e.phase) % 1, r = e.art === 'smoke' ? q * 0.8 : Math.sin(t * 2 + e.phase * 9) * 0.4, size = e.w / 2 * (e.art === 'smoke' ? 0.6 + q * 0.7 : 1 - q * 0.55), hh = size * this.tex.get(e.art)!.k, x = e.x + e.drift * q + Math.sin(q * 9 + e.phase * 20) * 6, y = e.y - e.up * q, c = Math.cos(r), n = Math.sin(r);
      const P = (a: number, b: number) => [x + a * size * c - b * hh * n, y + a * size * n + b * hh * c, (a + 1) / 2, (b + 1) / 2]; this.strip([...P(-1, -1), ...P(1, -1), ...P(-1, 1), ...P(1, 1)], e.art, e.alpha * Math.min(1, q * 6, (1 - q) * 3));
    }
  }
  readonly tick = (now: number): void => {
    if (this.dead || !this.cv.isConnected) { this.last = 0; return; } requestAnimationFrame(this.tick);
    if (document.hidden || holding() || !clock.speed || now - this.drawn < 1000 / C.sway.fps - 4) return; this.time += this.last ? Math.min(0.1, (now - this.last) / 1000) * C.sway.speed : 0; this.last = this.drawn = now; this.draw(this.time);
  };
}
let one: Promise<Fire | null> | null = null;
const open = (): Promise<Fire | null> => (one ??= (async () => { try { const f = new Fire(); await f.load(); return f; } catch { return null; } })());
/** 모닥불을 놓는다. 준비될 때까지, 또는 움직이지 못할 때는 정지 그림이 보인다 */
export function campfire(): HTMLElement {
  const box = el('div', 'campfire-box'), still = new Image(); still.src = 'campfire/still.webp'; still.alt = ''; still.className = 'campfire'; still.style.cssText = `left:${BX}px;top:${BY}px;width:${BW}px;height:${BH}px`; box.append(still);
  if (!calm()) void open().then(f => { if (!f || f.dead) return; f.draw(20); box.replaceChildren(f.cv); requestAnimationFrame(f.tick); }); return box;
}
/** 정지 그림 만들기(tools/campfire-still.mjs) */
export const campfireStill = async (): Promise<string> => { const f = await open(); if (!f) return ''; f.draw(20); return f.cv.toDataURL('image/png'); };
