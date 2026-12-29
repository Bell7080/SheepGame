// 그래픽 가속(WebGL)이 꺼진 컴퓨터에서 관절 그림을 그리는 붓. live.ts의 Pen과 쓰는 법이 같다.
// 그물의 세모를 줄마다 채워 넣는다. 그림은 화면 크기에 맞는 축소본을 골라 읽어 빠르고 매끈하다.
import type { Part, Rig } from './engine.js';

interface Level { w: number; h: number; d: Uint8Array }
interface Pic { levels: Level[]; /** 파츠마다 투명한 칸을 뺀 세모 */ tris: Map<ArrayLike<number>, Uint16Array> }

export class Soft {
  readonly cv = document.createElement('canvas'); readonly lost = false;
  private readonly g = this.cv.getContext('2d', { willReadFrequently: true })!; private readonly pics = new WeakMap<ImageBitmap, Pic>();
  private buf = new Uint8Array(0); private out: ImageData | null = null;
  constructor(w: number, h: number) { this.cv.width = w; this.cv.height = h; }
  /** 큰 그림일수록 작게 그려 두고 옮길 때 늘린다. 칸의 이만큼만 채운다 */
  zoom(w: number, h: number): number { return w * h > 250000 ? 0.5 : 0.7; }
  clear(): void { this.g.clearRect(0, 0, this.cv.width, this.cv.height); }

  private pic(img: ImageBitmap): Pic {
    const had = this.pics.get(img); if (had) return had; const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0);
    const s = g.getImageData(0, 0, c.width, c.height).data, d = new Uint8Array(s.length); for (let i = 0; i < s.length; i += 4) { const a = s[i + 3]; d[i] = (s[i] * a + 127) / 255; d[i + 1] = (s[i + 1] * a + 127) / 255; d[i + 2] = (s[i + 2] * a + 127) / 255; d[i + 3] = a; }
    const levels: Level[] = [{ w: c.width, h: c.height, d }]; for (let k = 0; k < 2; k++) levels.push(half(levels[k])); const p = { levels, tris: new Map() }; this.pics.set(img, p); return p;
  }
  /** 투명한 칸은 그리지 않게 미리 솎는다 */
  private tris(pic: Pic, p: Part): Uint16Array {
    const had = pic.tris.get(p.ix); if (had) return had; const { w, h, d } = pic.levels[2], keep: number[] = [];
    for (let i = 0; i < p.ix.length; i += 6) { const a = p.ix[i], b = p.ix[i + 4], x0 = Math.max(0, Math.floor(p.uv[a * 2] * w) - 1), y0 = Math.max(0, Math.floor(p.uv[a * 2 + 1] * h) - 1), x1 = Math.min(w - 1, Math.ceil(p.uv[b * 2] * w)), y1 = Math.min(h - 1, Math.ceil(p.uv[b * 2 + 1] * h)); let on = false; for (let y = y0; y <= y1 && !on; y++) for (let x = x0; x <= x1; x++) if (d[(y * w + x) * 4 + 3]) { on = true; break; } if (on) for (let k = 0; k < 6; k++) keep.push(p.ix[i + k]); }
    const t = Uint16Array.from(keep); pic.tris.set(p.ix, t); return t;
  }
  draw(rig: Rig, img: ImageBitmap, x: number, y: number, fw: number, fh: number): void {
    const z = this.zoom(fw, fh), w = Math.ceil(fw * z), h = Math.ceil(fh * z), n = w * h * 4; if (this.buf.length < n) this.buf = new Uint8Array(n); const B = this.buf; B.fill(0, 0, n); const pic = this.pic(img); let lv: Level | null = null, top = h, bot = 0;
    for (const p of rig.list()) {
      const T = this.tris(pic, p), O = p.out.map(v => v * z), U = p.uv; if (!T.length) continue;
      if (!lv) { const L0 = pic.levels[0], a = T[0], b = T[1], c = T[2], area = Math.abs((O[b * 2] - O[a * 2]) * (O[c * 2 + 1] - O[a * 2 + 1]) - (O[c * 2] - O[a * 2]) * (O[b * 2 + 1] - O[a * 2 + 1])), tex = Math.abs((U[b * 2] - U[a * 2]) * (U[c * 2 + 1] - U[a * 2 + 1]) - (U[c * 2] - U[a * 2]) * (U[b * 2 + 1] - U[a * 2 + 1])) * L0.w * L0.h, r = Math.sqrt(tex / (area || 1)); lv = pic.levels[r > 3 ? 2 : r > 1.5 ? 1 : 0]; }
      const { w: tw, h: th, d: D } = lv;
      for (let i = 0; i < T.length; i += 3) {
        let a = T[i], b = T[i + 1], c = T[i + 2], q; if (O[a * 2 + 1] > O[b * 2 + 1]) { q = a; a = b; b = q; } if (O[b * 2 + 1] > O[c * 2 + 1]) { q = b; b = c; c = q; } if (O[a * 2 + 1] > O[b * 2 + 1]) { q = a; a = b; b = q; }
        const ax = O[a * 2], ay = O[a * 2 + 1], bx = O[b * 2], by = O[b * 2 + 1], cx = O[c * 2], cy = O[c * 2 + 1], ya = Math.max(0, Math.ceil(ay - 0.5)), yb = Math.min(h, Math.ceil(cy - 0.5)); if (ya >= yb) continue;
        const det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(det) < 1e-6) continue; const au = U[a * 2] * tw, av = U[a * 2 + 1] * th, bu = U[b * 2] * tw - au, bv = U[b * 2 + 1] * th - av, cu = U[c * 2] * tw - au, cv = U[c * 2 + 1] * th - av;
        const ux = (bu * (cy - ay) - cu * (by - ay)) / det, uy = (cu * (bx - ax) - bu * (cx - ax)) / det, vx = (bv * (cy - ay) - cv * (by - ay)) / det, vy = (cv * (bx - ax) - bv * (cx - ax)) / det; if (ya < top) top = ya; if (yb > bot) bot = yb;
        for (let yy = ya; yy < yb; yy++) {
          const Y = yy + 0.5, e = ax + ((cx - ax) * (Y - ay)) / (cy - ay), f = Y < by ? ax + ((bx - ax) * (Y - ay)) / (by - ay) : by === cy ? bx : bx + ((cx - bx) * (Y - by)) / (cy - by), x0 = Math.max(0, Math.ceil(Math.min(e, f) - 0.5)), x1 = Math.min(w, Math.ceil(Math.max(e, f) - 0.5));
          let u = au + (x0 + 0.5 - ax) * ux + (Y - ay) * uy - 0.5, v = av + (x0 + 0.5 - ax) * vx + (Y - ay) * vy - 0.5, o = (yy * w + x0) * 4;
          for (let xx = x0; xx < x1; xx++, u += ux, v += vx, o += 4) {
            let iu = u | 0, iv = v | 0; if (iu > tw - 2) iu = tw - 2; if (iv > th - 2) iv = th - 2; const t = (iv * tw + iu) * 4, s = t + tw * 4, A = D[t + 3], A1 = D[t + 7], A2 = D[s + 3], A3 = D[s + 7]; if (!(A | A1 | A2 | A3)) continue;
            const fu = Math.min(256, Math.max(0, ((u - iu) * 256) | 0)), fv = Math.min(256, Math.max(0, ((v - iv) * 256) | 0)), k3 = (fu * fv) >> 8, k2 = fv - k3, k1 = fu - k3, k0 = 256 - fu - k2, al = (A * k0 + A1 * k1 + A2 * k2 + A3 * k3) >> 8, m = 255 - al;
            const r = (D[t] * k0 + D[t + 4] * k1 + D[s] * k2 + D[s + 4] * k3) >> 8, g = (D[t + 1] * k0 + D[t + 5] * k1 + D[s + 1] * k2 + D[s + 5] * k3) >> 8, l = (D[t + 2] * k0 + D[t + 6] * k1 + D[s + 2] * k2 + D[s + 6] * k3) >> 8;
            if (m < 2) { B[o] = r; B[o + 1] = g; B[o + 2] = l; B[o + 3] = 255; } else { B[o] = r + ((B[o] * m + 127) / 255 | 0); B[o + 1] = g + ((B[o + 1] * m + 127) / 255 | 0); B[o + 2] = l + ((B[o + 2] * m + 127) / 255 | 0); B[o + 3] = al + ((B[o + 3] * m + 127) / 255 | 0); }
          }
        }
      }
    }
    if (bot <= top) return; const H = bot - top; if (!this.out || this.out.width !== w || this.out.height < H) this.out = new ImageData(w, Math.max(H, h)); const S = this.out.data, k = rig.tint;
    for (let o = top * w * 4, i = 0, e = bot * w * 4; o < e; o += 4, i += 4) { const a = B[o + 3]; if (!a) { S[i + 3] = 0; continue; } const f = 255 / a, t = 255 * k, j = 1 - k; S[i] = B[o] * f * j + t; S[i + 1] = B[o + 1] * f * j + t; S[i + 2] = B[o + 2] * f * j + t; S[i + 3] = a; }
    this.g.putImageData(this.out, x, y + top, 0, 0, w, H);
  }
}
function half(l: Level): Level {
  const w = l.w >> 1, h = l.h >> 1, d = new Uint8Array(w * h * 4), s = l.d, r = l.w * 4; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * 2 * r + x * 8, o = (y * w + x) * 4; for (let k = 0; k < 4; k++) d[o + k] = (s[i + k] + s[i + k + 4] + s[i + r + k] + s[i + r + k + 4] + 2) >> 2; } return { w, h, d };
}
