// 살아 움직이는 그림. portraits.ts가 만든 정지 그림(아틀라스 조각) 위에, 준비되는 대로 관절 그림을 같은 자리에 겹쳐 그린다.
// 관절 그림은 rig/ 폴더에서 필요할 때 받는다. 못 받으면 정지 그림이 그대로 남는다.
// 그래픽 메모리를 아끼려고 그림은 줄여서 올리고(SHRINK), 초당 서른 번까지만 그린다. 그래픽이 끊기거나 가속이 없으면 soft.ts가 가속 없이 그린다.
// WebGL 캔버스 한 장에 모두 모아 그린 뒤 각 캔버스로 옮긴다(캔버스마다 WebGL을 두면 브라우저가 개수를 막는다).
import { calm, clock } from '../view/dom';
import { rigOf } from './defs.js';
import { Rig, clamp, type Meta } from './engine.js';
import { drawFx } from './fx.js';
import { Soft } from './soft';

interface Book { fit: Record<string, [key: string, s: number, x: number, y: number]>; meta: Record<string, Meta> }
/** 아틀라스 조각이 캔버스에 놓인 자리: 배율과 왼쪽 위 */
export interface Spot { s: number; x: number; y: number }
/** 몸에 밴 색과 진하기 */
type Wash = [CanvasGradient, number];
interface Live { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; box: HTMLElement; id: string; spot: Spot; rig: Rig | null; img: ImageBitmap | null; owe: number; asked: boolean; wash: Wash | null; rate: number; seen: number; at: DOMRect | null; atT: number; todo: [act: string, ms: number] | null; /** 되풀이하는 동작을 그만둘 시각 */ until: number; stop: number }

let book: Promise<Book | null> | null = null;
const open = (): Promise<Book | null> => (book ??= fetch('rig/meta.json').then(r => (r.ok ? (r.json() as Promise<Book>) : null)).catch(() => null));
/** 모아 그리는 캔버스 크기. 막타 컷씬(1920×1080)이 들어가야 한다 */
const SIDE = 2048, TALL = 1152, SHRINK = 0.6, KEEP = 16;
const pics = new Map<string, Promise<ImageBitmap | null>>(), molds = new Map<string, Rig>();
const load = (key: string, z: number): Promise<ImageBitmap | null> => { const i = new Image(); i.src = `rig/${key}.webp`; return i.decode().then(() => createImageBitmap(i, { resizeWidth: Math.round(i.width * z), resizeHeight: Math.round(i.height * z), resizeQuality: 'high', premultiplyAlpha: 'premultiply' })).catch(() => null); };
const picture = (key: string): Promise<ImageBitmap | null> => { let p = pics.get(key); if (!p) { p = load(key, SHRINK); pics.set(key, p); } return p; };
/** 크게 보여 줄 때(시작 화면)는 선을 다시 세운 두 배 그림 `<이름>@2.webp`를 쓴다(tools/fine.py). 화면을 떠날 때 drop으로 바로 내린다 */
export interface Puppet { rig: Rig; img: ImageBitmap; meta: Meta; fit: Spot }
/** 아틀라스 이름(c_, g_, l_)의 관절 그림을 새로 하나 세운다. 없으면 null. fine이면 또렷한 큰 그림을 따로 받는다(다 쓰면 drop) */
export async function puppet(id: string, fine = false): Promise<Puppet | null> {
  pen(); const b = await open(), f = b?.fit[id]; if (!b || !f) return null; const img = await (fine ? load(f[0] + '@2', 1) : picture(f[0])); if (!img) return null;
  const meta = b.meta[f[0]], def = rigOf(f[0], meta); let mold = molds.get(f[0]); if (!mold) { mold = new Rig(def, meta); molds.set(f[0], mold); }
  const rig = new Rig(def, meta, mold); rig.planted = id[0] !== 'c'; return { rig, img, meta, fit: { s: f[1], x: f[2], y: f[3] } };
}
/** 곧 쓸 그림을 미리 받아 둔다 */
export const warm = (id: string): void => { if (!calm()) void open().then(b => { const f = b?.fit[id]; if (f) void picture(f[0]); }); };

// ───── WebGL ─────
/** 관절 그림을 그리는 붓. 여러 캐릭터를 한 캔버스의 다른 자리에 그린다 */
class Pen {
  private readonly tex = new Map<ImageBitmap, { t: WebGLTexture; used: number }>();
  private readonly res: WebGLUniformLocation; private readonly tint: WebGLUniformLocation; dead = false;
  constructor(private readonly g: WebGL2RenderingContext, readonly cv: HTMLCanvasElement) {
    const make = (t: number, s: string): WebGLShader => { const o = g.createShader(t)!; g.shaderSource(o, s); g.compileShader(o); return o; }, p = g.createProgram()!;
    g.attachShader(p, make(g.VERTEX_SHADER, '#version 300 es\nin vec2 a;in vec2 b;out vec2 v;uniform vec2 r;void main(){v=b;gl_Position=vec4(a.x/r.x*2.-1.,1.-a.y/r.y*2.,0,1);}'));
    g.attachShader(p, make(g.FRAGMENT_SHADER, '#version 300 es\nprecision mediump float;in vec2 v;out vec4 o;uniform sampler2D s;uniform float f;void main(){vec4 c=texture(s,v);o=mix(c,vec4(c.a),f);}')); g.linkProgram(p); g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer());
    for (const [n, o] of [['a', 0], ['b', 8]] as const) { const l = g.getAttribLocation(p, n); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 16, o); }
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); this.res = g.getUniformLocation(p, 'r')!; this.tint = g.getUniformLocation(p, 'f')!;
    cv.addEventListener('webglcontextlost', () => { this.dead = true; });
  }
  private texture(img: ImageBitmap): WebGLTexture {
    const now = performance.now(), had = this.tex.get(img); if (had) { had.used = now; return had.t; } const g = this.g, t = g.createTexture()!;
    // 오래 안 쓴 그림은 비디오 메모리에서 내린다
    if (this.tex.size >= KEEP) { const [i, o] = [...this.tex].reduce((a, b) => (a[1].used < b[1].used ? a : b)); if (now - o.used > 1000) { g.deleteTexture(o.t); this.tex.delete(i); } }
    g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img); g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameterf(g.TEXTURE_2D, g.TEXTURE_MAX_LOD, 1); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    this.tex.set(img, { t, used: now }); return t;
  }
  forget(img: ImageBitmap): void { const o = this.tex.get(img); if (o) { this.g.deleteTexture(o.t); this.tex.delete(img); } }
  zoom(_w: number, _h: number): number { return 1; }
  /** 그리는 도중에 끊겼으면 빈 그림을 옮기지 않게 확인한다 */
  get lost(): boolean { return this.dead || this.g.isContextLost(); }
  clear(): void { const g = this.g; g.viewport(0, 0, SIDE, TALL); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); }
  /** 캔버스의 (x, y)에서 w×h 칸에 그린다. 칸을 넘는 곳은 잘린다 */
  draw(rig: Rig, img: ImageBitmap, x: number, y: number, w: number, h: number): void {
    const g = this.g, L = rig.list(); let nv = 0, ni = 0; for (const p of L) { nv += p.n; ni += p.ix.length; } const v = new Float32Array(nv * 4), ix = new Uint16Array(ni); let a = 0, b = 0;
    for (const p of L) { for (const i of p.ix) ix[b++] = i + a; for (let i = 0; i < p.n; i++) { const o = (a + i) * 4; v[o] = p.out[i * 2]; v[o + 1] = p.out[i * 2 + 1]; v[o + 2] = p.uv[i * 2]; v[o + 3] = p.uv[i * 2 + 1]; } a += p.n; }
    g.viewport(x, TALL - y - h, w, h); g.uniform2f(this.res, w, h); g.bindTexture(g.TEXTURE_2D, this.texture(img)); g.uniform1f(this.tint, rig.tint);
    g.bufferData(g.ARRAY_BUFFER, v, g.DYNAMIC_DRAW); g.bufferData(g.ELEMENT_ARRAY_BUFFER, ix, g.DYNAMIC_DRAW); g.drawElements(g.TRIANGLES, ni, g.UNSIGNED_SHORT, 0);
  }
}
let thePen: Pen | Soft | null = null;
/** 이 탭에서 그래픽이 끊긴 적이 있으면 새로고침해도 가속 없이 그린다. 다시 끊기는 것을 막는다 */
const SOFT = 'sheep-night.soft', wasSoft = (): boolean => { try { return !!sessionStorage.getItem(SOFT); } catch { return false; } };
function pen(): Pen | Soft {
  if (thePen?.lost) { try { sessionStorage.setItem(SOFT, '1'); } catch { /* 저장을 막은 브라우저 */ } thePen = null; pics.clear(); for (const l of all) { l.rig = l.img = null; l.asked = false; l.box.classList.remove('alive'); } }
  if (thePen) return thePen; let g: WebGL2RenderingContext | null = null; const cv = document.createElement('canvas');
  if (!wasSoft()) { cv.width = SIDE; cv.height = TALL; g = cv.getContext('webgl2', { premultipliedAlpha: true, antialias: false, alpha: true }); } return (thePen = g ? new Pen(g, cv) : new Soft(SIDE, TALL));
}
/** 캐릭터 하나를 2D 캔버스에 바로 그린다. rig의 자리는 캔버스 픽셀 */
export function paint(g: CanvasRenderingContext2D, rig: Rig, img: ImageBitmap, w: number, h: number): void {
  const p = pen(); p.clear(); p.draw(rig, img, 0, 0, w, h); const z = p.zoom(w, h); if (!p.lost) g.drawImage(p.cv, 0, 0, w * z, h * z, 0, 0, w, h);
}

/** 크게 받은 그림을 메모리에서 내린다 */
export const drop = (img: ImageBitmap): void => { if (thePen instanceof Pen) thePen.forget(img); img.close(); };

// ───── 화면의 그림들 ─────
const all = new Set<Live>(), byBox = new WeakMap<Element, Live>(), eye = { x: 0, y: 0, t: -1e9 };
let running = false, last = 0, cost = 0, held = false;
/** 컷씬이 화면을 덮는 동안 멈춘다 */
export const hold = (on: boolean): void => { held = on; };
export const holding = (): boolean => held;

/** 정지 그림이 그려진 캔버스를 살린다. id는 아틀라스 이름, spot은 조각이 놓인 자리 */
export function wake(box: HTMLElement, cv: HTMLCanvasElement, id: string, spot: Spot, wash: Wash | null = null): void {
  if (calm()) return; const l: Live = { cv, g: cv.getContext('2d')!, box, id, spot, rig: null, img: null, owe: 0, asked: false, wash, rate: 1, seen: performance.now(), at: null, atT: 0, todo: null, until: 0, stop: 0 }; all.add(l); byBox.set(box, l);
  if (!running) { running = true; addEventListener('pointermove', e => { eye.x = e.clientX; eye.y = e.clientY; eye.t = performance.now(); }, { passive: true }); requestAnimationFrame(tick); }
}
const find = (e: Element | null | undefined): Live | undefined => (e ? byBox.get(e) ?? byBox.get(e.querySelector('.live:not(.mate)') ?? e) : undefined);
/** act의 ms 자리에 넣으면 되풀이하는 표정을 몇 번만 하고 대기로 돌아간다. 세 번까지, 그 전에 5초를 넘기면 거기까지(적어도 한 번) */
export const FEW = -1;
const few = (A: { loop?: [number, number] }, at: number): number => { const [a, b] = A.loop!, d = b - a, n = Math.max(1, Math.min(3, Math.floor((5 - a) / d))); return a + d * (Math.max(0, Math.floor((at - a) / d)) + n); };
/** 동작을 시킨다. ms를 주면 때리는 순간(hitAt)이 그때 오도록 빠르기를 맞춘다. 되풀이하는 표정(joy, rage, fear)은 그만큼 이어진다 */
export function act(e: Element | null | undefined, name: string, ms = 0): void {
  const l = find(e); if (!l) return; if (!l.rig) { l.todo = [name, ms]; return; } const A = l.rig.d.acts[name]; if (!A) return;
  l.stop = 0; l.until = A.loop ? performance.now() + (ms || 2400) : 0; if (A.loop) { l.rate = 1; if (l.rig.act !== name) l.rig.play(name, true); if (ms === FEW) { l.stop = few(A, l.rig.at); l.until = performance.now() + (l.stop - l.rig.at) * 1300; } return; }
  const hit = A.keys.find(k => k.hitAt)?.t ?? 0.5; l.rate = ms ? hit / (ms / 1000) : 1; l.rig.play(name, true);
}

async function rise(l: Live): Promise<void> {
  const p = await puppet(l.id); if (!p) { all.delete(l); return; }
  const r = p.rig, { s, x, y } = l.spot; r.scale = p.fit.s * s; r.pos = [x + p.fit.x * s, y + p.fit.y * s]; r.reach = l.id[0] === 'c' ? 0.12 : 0.5; r.jump = l.id[0] === 'c' ? 0.25 : 1; l.rig = r; l.img = p.img;
  if (l.todo) { act(l.box, ...l.todo); l.todo = null; }
}
function tick(now: number): void {
  requestAnimationFrame(tick); if (held || !clock.speed || document.hidden) { last = now; return; }
  // 모니터가 아무리 빨라도 초당 서른 번까지. 무거운 컴퓨터나 주사위가 화면을 덮은 동안은 더 드물게
  if (now - last < Math.max(document.querySelector('.tray.big') ? 62 : cost > 9 ? 46 : 30, cost * 2.2)) return; const p = pen(); const t0 = performance.now(), dt = Math.min(0.06, (now - last) / 1000) * clock.speed; last = now;
  let x = 0, y = 0, row = 0; let batch: [Live, number, number][] = [];
  const flush = (): void => {
    if (p.lost) { batch = []; return; }
    for (const [l, bx, by] of batch) {
      const { g, cv, rig, wash } = l, { width: w, height: h } = cv; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, w, h); const z = p.zoom(w, h); g.drawImage(p.cv, bx, by, w * z, h * z, 0, 0, w, h);
      if (wash) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = wash[1]; g.fillStyle = wash[0]; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
      const head = rig!.d.head; if (head) for (const f of rig!.fx) if (f.k === 'sweat' || f.k === 'vein' || f.k === 'steam' || f.k === 'laugh') drawFx(g, rig!, f, head);
      if (!l.box.classList.contains('alive')) l.box.classList.add('alive');
    }
    batch = []; x = y = row = 0;
  };
  p.clear();
  for (const l of all) {
    if (!l.box.isConnected) { if (now - l.seen > 6000) all.delete(l); continue; } l.seen = now;
    if (!l.rig) { if (!l.asked) { l.asked = true; void rise(l); } continue; }
    // 가만히 숨 쉬는 소환물과 손패는 두 번에 한 번
    l.owe += dt; if (l.rig.act === 'idle' && l.owe < 0.055 && (l.id[0] === 'c' || l.box.classList.contains('artwork')) && l.box.classList.contains('alive')) continue; const step = l.owe; l.owe = 0;
    const r = l.rig, { width: w, height: h } = l.cv;
    // 원화는 마우스를 따라 고개를 돌린다
    if (l.id[0] !== 'c') {
      if (now - l.atT > 500) { l.at = l.box.getBoundingClientRect(); l.atT = now; } const b = l.at!;
      r.lookT = now - eye.t < 4000 && b.width ? [clamp((eye.x - b.left - b.width / 2) / (b.width * 1.6), -1, 1) * 0.85, clamp((eye.y - b.top - b.height * 0.35) / (b.height * 1.6), -1, 1) * 0.85] : [0, 0];
    }
    if ((l.until && now > l.until) || (l.stop && r.at >= l.stop)) { l.until = l.stop = 0; r.play('idle', true); }
    r.update(Math.min(0.05, step * l.rate)); if (step * l.rate > 0.05) r.update(Math.min(0.05, step * l.rate - 0.05)); if (r.act === 'idle') l.rate = 1; if (x + w > SIDE) { x = 0; y += row; row = 0; } if (y + h > TALL) { flush(); p.clear(); }
    p.draw(r, l.img!, x, y, w, h); batch.push([l, x, y]); x += w; row = Math.max(row, h);
  }
  flush(); cost += (performance.now() - t0 - cost) * 0.05;
}
